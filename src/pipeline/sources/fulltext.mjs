import fs from 'node:fs/promises';
import path from 'node:path';
import { htmlToText } from './html-text.mjs';
import { pdfToText, isPdfBuffer, PdfError } from './pdf-text.mjs';
import { acquireFigures, loadCachedFigures, resolveFigureSettings, summarizeFigureExtraction } from './figures.mjs';

/**
 * 论文全文获取与文本化。
 *
 * 获取顺序（默认）：arXiv LaTeXML HTML → 文本；不存在或不可用时回退 arXiv PDF → 文本。
 * 文本保存到 content/fulltext/<paperId>.txt（相对项目根目录），并把路径写入
 * paper.fullTextPath；随后 LlmReader 的 paperMaterial 会读取它作为阅读材料。
 * 同时在旁边写 <paperId>.meta.json 缓存元数据（原始来源、URL、抓取时间、页数、警告、尝试记录），
 * 命中缓存时据此还原原始来源，避免复跑后 source 退化成 "cache"、url 丢失。
 * 失败时如实写入 paper.readingStatus='materials_missing' 与 unresolvedReason，不伪造全文。
 */

export const DEFAULT_FULLTEXT_DIR = 'content/fulltext';
export const DEFAULT_MIN_FULLTEXT_CHARS = 300;
export const DEFAULT_FULLTEXT_MAX_CHARS = 200000;

function numberOr(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function boolOr(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  if (value === true || value === false) return value;
  const s = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(s)) return true;
  if (['0', 'false', 'no', 'off'].includes(s)) return false;
  return fallback;
}

export function sanitizePaperId(id) {
  return String(id || 'paper')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120) || 'paper';
}

export function resolveFulltextSettings(source = {}, env = process.env) {
  const cfg = source.fulltext || {};
  const preferRaw = String(cfg.prefer || 'html-first').toLowerCase();
  const prefer = ['html-first', 'pdf-first', 'html-only', 'pdf-only'].includes(preferRaw) ? preferRaw : 'html-first';
  return {
    enabled: env.TRACKER_FULLTEXT === undefined ? cfg.enabled !== false : boolOr(env.TRACKER_FULLTEXT, true),
    prefer,
    dir: (cfg.dir || DEFAULT_FULLTEXT_DIR).replace(/\\/g, '/').replace(/\/+$/, ''),
    cache: cfg.cache !== false,
    minChars: Math.max(50, numberOr(env.TRACKER_FULLTEXT_MIN_CHARS, numberOr(cfg.minChars, DEFAULT_MIN_FULLTEXT_CHARS))),
    maxChars: Math.max(1000, numberOr(env.TRACKER_FULLTEXT_MAX_CHARS, numberOr(cfg.maxChars, DEFAULT_FULLTEXT_MAX_CHARS))),
    htmlMaxBytes: Math.max(64 * 1024, numberOr(cfg.htmlMaxBytes, 4 * 1024 * 1024)),
    pdfMaxBytes: Math.max(256 * 1024, numberOr(cfg.pdfMaxBytes, 25 * 1024 * 1024)),
    htmlTimeoutMs: Math.max(1000, numberOr(cfg.htmlTimeoutMs, 30000)),
    pdfTimeoutMs: Math.max(1000, numberOr(cfg.pdfTimeoutMs, 90000)),
    maxPages: Math.max(1, numberOr(cfg.maxPages, 200)),
    maxPapers: Math.max(1, numberOr(cfg.maxPapers, 8)),
    figures: resolveFigureSettings(source, env),
  };
}

export function deriveHtmlUrl(paper) {
  if (paper?.links?.html) return paper.links.html;
  const abs = paper?.links?.arxiv || paper?.links?.paper || paper?.absUrl || '';
  if (/\/abs\//.test(abs)) return abs.replace(/\/abs\//, '/html/');
  return null;
}

export function derivePdfUrl(paper) {
  if (paper?.links?.pdf) return paper.links.pdf;
  const abs = paper?.links?.arxiv || paper?.links?.paper || paper?.absUrl || '';
  if (/\/abs\//.test(abs)) return abs.replace(/\/abs\//, '/pdf/');
  return null;
}

function mentionsTitle(text, title) {
  const stop = new Set(['with', 'from', 'that', 'this', 'using', 'based', 'towards', 'toward', 'into', 'over', 'under', 'between', 'through', 'their', 'these', 'those', 'have', 'been', 'will', 'more', 'than', 'when', 'what', 'which', 'where', 'while', 'about', 'against', 'without', 'across', 'among']);
  const words = String(title || '').toLowerCase().match(/[a-z0-9]{3,}/g) || [];
  const meaningful = [...new Set(words.filter((w) => w.length >= 4 && !stop.has(w)))];
  if (meaningful.length === 0) return true;
  const haystack = String(text || '').toLowerCase();
  let hits = 0;
  for (const word of meaningful) if (haystack.includes(word)) hits++;
  const need = meaningful.length <= 2 ? 1 : 2;
  return hits >= need;
}

function looksLikeLatexmlHtml(html) {
  return /ltx_document|ltx_page_content|class="[^"]*\bltx_/i.test(html);
}

function describeAttempts(attempts) {
  return attempts
    .map((a) => `${a.kind.toUpperCase()}（${a.status === 'success' ? '成功' : a.status === 'unavailable' ? '不可用' : '失败'}）`)
    .join('、');
}

async function readCached(root, relPath, minChars) {
  try {
    const abs = path.join(root, relPath);
    const text = await fs.readFile(abs, 'utf8');
    const trimmed = text.trim();
    if (trimmed.length >= minChars) return trimmed;
  } catch {
    /* 无缓存 */
  }
  return null;
}

async function saveText(root, relPath, text) {
  const abs = path.join(root, relPath);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  // 统一使用 LF，去掉行尾空白
  const normalized = `${String(text || '')
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()}\n`;
  await fs.writeFile(abs, normalized, 'utf8');
  return { abs, chars: normalized.trim().length };
}

/** 全文文本旁的缓存元数据文件路径：content/fulltext/<id>.txt → content/fulltext/<id>.meta.json */
export function cacheMetaPath(relPath) {
  return String(relPath || '').replace(/\.txt$/i, '.meta.json');
}

async function writeCacheMeta(root, relPath, meta) {
  try {
    const abs = path.join(root, cacheMetaPath(relPath));
    await fs.mkdir(path.dirname(abs), { recursive: true });
    await fs.writeFile(abs, `${JSON.stringify({ schemaVersion: 1, ...meta }, null, 2)}\n`, 'utf8');
  } catch {
    /* 元数据写失败不影响全文获取本身；下次命中缓存会按“来源未知”处理 */
  }
}

async function readCacheMeta(root, relPath) {
  try {
    const raw = await fs.readFile(path.join(root, cacheMetaPath(relPath)), 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const source = typeof parsed.source === 'string' ? parsed.source.trim() : '';
    if (!source || source === 'cache') return null;
    return parsed;
  } catch {
    return null;
  }
}

/** 下载成功后写入的缓存元数据（不含 cached 标记，保留原始抓取信息） */
async function rememberOrigin(root, relPath, { paper, meta, attempts, warnings, pages }) {
  const origin = {
    paperId: paper?.id || null,
    source: meta.source,
    url: meta.url || null,
    chars: meta.chars,
    ...(pages !== undefined && pages !== null ? { pages } : {}),
    savedPath: relPath,
    fetchedAt: meta.fetchedAt,
    warnings: Array.isArray(warnings) ? warnings : [],
    attempts: Array.isArray(attempts) ? attempts : [],
  };
  await writeCacheMeta(root, relPath, origin);
  return origin;
}

async function tryHtml({ url, paper, http, settings }) {
  const record = { kind: 'html', url, status: 'failed', message: '' };
  let res;
  try {
    res = await http.request(url, {
      accept: 'text/html,application/xhtml+xml',
      timeoutMs: settings.htmlTimeoutMs,
      maxRetries: 1,
      maxBytes: settings.htmlMaxBytes,
    });
  } catch (error) {
    if (error?.code === 'HTTP_NOT_FOUND') {
      record.status = 'unavailable';
      record.message = `arXiv 没有该论文的 HTML 版本（HTTP 404）：${url}`;
    } else {
      record.message = `HTML 获取失败：${error?.message || error}`;
    }
    return { ok: false, record };
  }
  if (res.contentType && !/html|xml/.test(res.contentType)) {
    record.message = `HTML 响应类型不符（${res.contentType}）：${url}`;
    return { ok: false, record };
  }
  const html = res.text();
  const hasLtx = looksLikeLatexmlHtml(html);
  if (!hasLtx && !/<article\b/i.test(html)) {
    record.status = 'unavailable';
    record.message = `页面不含论文正文（可能是无 HTML 版本的占位页）：${url}`;
    return { ok: false, record };
  }
  let text = '';
  try {
    text = htmlToText(html, { maxChars: settings.maxChars });
  } catch (error) {
    record.message = `HTML 转文本失败：${error?.message || error}`;
    return { ok: false, record };
  }
  if (text.length < settings.minChars) {
    record.message = `HTML 正文太短（${text.length} 字符 < ${settings.minChars}）：${url}`;
    return { ok: false, record };
  }
  if (!mentionsTitle(text, paper.title)) {
    record.status = 'unavailable';
    record.message = `HTML 正文与论文标题不匹配（可能返回了导航页或错误页）：${url}`;
    return { ok: false, record };
  }
  record.status = 'success';
  record.chars = text.length;
  return { ok: true, record, text, html, pages: null, warnings: [] };
}

async function tryPdf({ url, paper, http, settings }) {
  const record = { kind: 'pdf', url, status: 'failed', message: '' };
  let res;
  try {
    res = await http.request(url, {
      accept: 'application/pdf,*/*',
      timeoutMs: settings.pdfTimeoutMs,
      maxRetries: 1,
      maxBytes: settings.pdfMaxBytes,
    });
  } catch (error) {
    if (error?.code === 'HTTP_NOT_FOUND') {
      record.status = 'unavailable';
      record.message = `没有该论文的 PDF（HTTP 404）：${url}`;
    } else if (error?.code === 'HTTP_TOO_LARGE') {
      record.message = `PDF 超过大小上限（${settings.pdfMaxBytes} 字节）：${url}`;
    } else {
      record.message = `PDF 获取失败：${error?.message || error}`;
    }
    return { ok: false, record };
  }
  const buf = res.body;
  if (!isPdfBuffer(buf)) {
    record.status = 'unavailable';
    record.message = `响应不是 PDF（content-type=${res.contentType || '未知'}，开头=${JSON.stringify(buf.subarray(0, 8).toString('latin1'))}）：${url}`;
    return { ok: false, record };
  }
  let parsed;
  try {
    parsed = pdfToText(buf, { maxPages: settings.maxPages });
  } catch (error) {
    if (error instanceof PdfError) record.message = `PDF 文本提取失败[${error.code}]：${error.message}`;
    else record.message = `PDF 文本提取异常：${error?.message || error}`;
    return { ok: false, record };
  }
  let text = parsed.text;
  if (settings.maxChars > 0 && text.length > settings.maxChars) {
    text = `${text.slice(0, settings.maxChars)}\n…（正文过长，已截断，仅保留前 ${settings.maxChars} 字符）`;
  }
  if (text.length < settings.minChars) {
    record.message = `PDF 提取文本太短（${text.length} 字符 < ${settings.minChars}）：${url}`;
    return { ok: false, record };
  }
  if (!mentionsTitle(text, paper.title)) {
    record.status = 'unavailable';
    record.message = `PDF 文本与论文标题不匹配（可能返回了错误页）：${url}`;
    return { ok: false, record };
  }
  record.status = 'success';
  record.chars = text.length;
  record.pages = parsed.pages;
  return { ok: true, record, text, pages: parsed.pages, warnings: parsed.warnings || [] };
}

function applySuccess(paper, meta) {
  paper.fullTextPath = meta.savedPath;
  paper.readingStatus = 'full';
  delete paper.unresolvedReason;
  paper.fulltext = meta;
}

function applyFigures(paper, result) {
  paper.figures = Array.isArray(result?.figures) ? result.figures : [];
  paper.figureExtraction = summarizeFigureExtraction(result || {});
}

function applyFailure(paper, { attempts, reason }) {
  paper.readingStatus = 'materials_missing';
  paper.unresolvedReason = `论文全文获取失败（已尝试：${describeAttempts(attempts) || '无可用来源'}）：${reason}。现有材料只有标题与摘要，不足以按协议生成正式解读，保留为未完成候选。`;
  paper.fulltext = { source: null, failed: true, attempts, fetchedAt: new Date().toISOString() };
}

/**
 * 为单篇论文获取全文并落盘。
 * @returns {{ok:boolean, source?:string, url?:string|null, chars?:number, savedPath?:string, cached?:boolean, attempts:Array, reason?:string}}
 */
export async function acquireFulltext({ paper, source = {}, root, http, settings = null, env = process.env, force = false } = {}) {
  const opts = settings || resolveFulltextSettings(source, env);
  const attempts = [];
  if (!paper || !paper.id) return { ok: false, attempts, reason: '缺少论文标识' };
  const relPath = path.posix.join(opts.dir, `${sanitizePaperId(paper.id)}.txt`);

  if (opts.cache && !force) {
    const cached = await readCached(root, relPath, opts.minChars);
    if (cached) {
      const origin = await readCacheMeta(root, relPath);
      const nowIso = new Date().toISOString();
      let meta;
      if (origin) {
        const fetchedAt = origin.fetchedAt || nowIso;
        meta = {
          source: origin.source,
          url: origin.url || null,
          chars: cached.length,
          ...(origin.pages !== undefined && origin.pages !== null ? { pages: origin.pages } : {}),
          savedPath: relPath,
          fetchedAt,
          cached: true,
          cachedAt: nowIso,
          attempts: [
            {
              kind: 'cache',
              url: relPath,
              status: 'success',
              message: `复用已保存的全文文本（原始来源：${origin.source}${origin.url ? ` ${origin.url}` : ''}，抓取于 ${fetchedAt}）`,
            },
          ],
          ...(Array.isArray(origin.attempts) && origin.attempts.length ? { originAttempts: origin.attempts } : {}),
          warnings: Array.isArray(origin.warnings) ? origin.warnings : [],
        };
      } else {
        // 兼容旧缓存（没有 .meta.json）：无法还原原始来源，如实标记为 cache 并说明原因
        const knownSource = typeof paper.fulltext?.source === 'string' && paper.fulltext.source !== 'cache' ? paper.fulltext.source : null;
        meta = {
          source: knownSource || 'cache',
          url: paper.fulltext?.url || null,
          chars: cached.length,
          savedPath: relPath,
          fetchedAt: nowIso,
          cached: true,
          cachedAt: nowIso,
          attempts: [
            {
              kind: 'cache',
              url: relPath,
              status: 'success',
              message: '复用已保存的全文文本（缺少 .meta.json 缓存元数据，原始来源未知）',
            },
          ],
        };
      }
      applySuccess(paper, meta);
      let cachedFigures = await loadCachedFigures({ root, paperId: paper.id, settings: opts.figures });
      if (opts.figures.force && cachedFigures.status !== 'disabled') {
        // 强制重下图表：全文命中缓存时没有 HTML，需要按需重取一次 HTML（仅用于提取图表）
        const htmlUrl = deriveHtmlUrl(paper);
        if (htmlUrl) {
          const result = await tryHtml({ url: htmlUrl, paper, http, settings: opts });
          if (result.ok) {
            cachedFigures = await acquireFigures({
              paper,
              html: result.html,
              htmlUrl,
              root,
              http,
              settings: opts.figures,
              force: true,
            });
          }
        }
      }
      applyFigures(paper, cachedFigures);
      return { ok: true, ...meta };
    }
  }

  if (!opts.enabled) {
    const reason = '未启用全文获取（source.fulltext.enabled=false 或 TRACKER_FULLTEXT=0）';
    applyFailure(paper, { attempts, reason });
    return { ok: false, attempts, reason };
  }

  const order = opts.prefer === 'pdf-first' ? ['pdf', 'html'] : opts.prefer === 'pdf-only' ? ['pdf'] : opts.prefer === 'html-only' ? ['html'] : ['html', 'pdf'];
  let lastReason = '没有可用的全文地址';

  for (const kind of order) {
    if (kind === 'html') {
      const htmlUrl = deriveHtmlUrl(paper);
      if (!htmlUrl) {
        attempts.push({ kind: 'html', url: null, status: 'unavailable', message: '没有可用的 HTML 地址' });
        continue;
      }
      const result = await tryHtml({ url: htmlUrl, paper, http, settings: opts });
      attempts.push(result.record);
      if (result.ok) {
        const saved = await saveText(root, relPath, result.text);
        const meta = {
          source: 'arxiv-html',
          url: htmlUrl,
          chars: saved.chars,
          savedPath: relPath,
          fetchedAt: new Date().toISOString(),
          attempts,
          warnings: result.warnings,
        };
        await rememberOrigin(root, relPath, { paper, meta, attempts, warnings: result.warnings, pages: null });
        applySuccess(paper, meta);
        const figureResult = await acquireFigures({
          paper,
          html: result.html,
          htmlUrl,
          root,
          http,
          settings: opts.figures,
          force,
        });
        applyFigures(paper, figureResult);
        return { ok: true, ...meta };
      }
      lastReason = result.record.message;
    } else {
      const pdfUrl = derivePdfUrl(paper);
      if (!pdfUrl) {
        attempts.push({ kind: 'pdf', url: null, status: 'unavailable', message: '没有可用的 PDF 地址' });
        continue;
      }
      const result = await tryPdf({ url: pdfUrl, paper, http, settings: opts });
      attempts.push(result.record);
      if (result.ok) {
        const saved = await saveText(root, relPath, result.text);
        const meta = {
          source: 'arxiv-pdf',
          url: pdfUrl,
          chars: saved.chars,
          pages: result.pages,
          savedPath: relPath,
          fetchedAt: new Date().toISOString(),
          attempts,
          warnings: result.warnings,
        };
        await rememberOrigin(root, relPath, { paper, meta, attempts, warnings: result.warnings, pages: result.pages });
        applySuccess(paper, meta);
        applyFigures(paper, {
          status: 'not_supported_pdf',
          cached: false,
          figures: [],
          savedCount: 0,
          failedCount: 0,
          metaRelPath: null,
          dir: opts.figures.dir,
          note: 'PDF 版论文不提取图表（零依赖解析器只提取文本层），页面不展示论文图表。',
        });
        return { ok: true, ...meta };
      }
      lastReason = result.record.message;
    }
  }

  applyFailure(paper, { attempts, reason: lastReason });
  return { ok: false, attempts, reason: lastReason };
}
