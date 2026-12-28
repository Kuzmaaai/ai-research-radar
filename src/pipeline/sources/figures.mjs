import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { decodeEntities } from './html-text.mjs';

/**
 * 论文图表本地化（零依赖）。
 *
 * 从 arXiv LaTeXML HTML 中提取 <figure> 里的 <img> 与 <figcaption>，把图片下载到
 * content/figures/<paperId>/ 并写 figures.meta.json（保留原始出处 URL、图注、抓取时间、大小与 sha256）。
 * 渲染层再把图片以 data URI 内嵌进自包含 HTML、把本地副本复制到 dist/downloads/figures/ 供 Markdown 引用。
 *
 * 边界：
 * - PDF 版论文不提取图表（零依赖 PDF 解析器只提取文本层），如实记 figureExtraction.status = 'not_supported_pdf'；
 * - 只接受位图（png/jpg/gif/webp）与不含脚本/外链的 SVG，逐张失败只记入记录，不影响全文获取；
 * - 图片请求与全文一样遵守超时、大小上限与重试；来源是抓取内容，仅作为静态图片内嵌，不执行其中任何内容。
 */

export const DEFAULT_FIGURES_DIR = 'content/figures';
export const DEFAULT_FIGURES_MAX = 6;
export const DEFAULT_FIGURES_MAX_BYTES = 2 * 1024 * 1024;
export const DEFAULT_FIGURES_TIMEOUT_MS = 30000;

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

export function sanitizeFigurePaperId(id) {
  return (
    String(id || 'paper')
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/\.{2,}/g, '.')
      .replace(/^[.-]+|[.-]+$/g, '')
      .slice(0, 120) || 'paper'
  );
}

export function resolveFigureSettings(source = {}, env = process.env) {
  const cfg = source?.fulltext?.figures || {};
  return {
    enabled: env.TRACKER_FIGURES === undefined ? boolOr(cfg.enabled, true) : boolOr(env.TRACKER_FIGURES, true),
    dir: String(env.TRACKER_FIGURES_DIR || cfg.dir || DEFAULT_FIGURES_DIR)
      .replace(/\\/g, '/')
      .replace(/\/+$/, ''),
    maxFigures: Math.max(1, Math.min(12, numberOr(env.TRACKER_FIGURES_MAX, numberOr(cfg.maxFigures, DEFAULT_FIGURES_MAX)))),
    maxBytes: Math.max(16 * 1024, numberOr(env.TRACKER_FIGURES_MAX_BYTES, numberOr(cfg.maxBytes, DEFAULT_FIGURES_MAX_BYTES))),
    timeoutMs: Math.max(1000, numberOr(cfg.timeoutMs, DEFAULT_FIGURES_TIMEOUT_MS)),
    cache: cfg.cache !== false,
    force: boolOr(env.TRACKER_FIGURES_FORCE, false),
  };
}

/** 把 <img src> 解析为绝对 http(s) 地址；拒绝 data:/javascript:/file: 等 */
export function resolveFigureUrl(src, pageUrl) {
  const raw = String(src || '').trim();
  if (!raw || /^(data|javascript|file|blob):/i.test(raw)) return null;
  let base;
  let basePathDir = '';
  try {
    const u = new URL(String(pageUrl || ''));
    // LaTeXML 论文页形如 https://arxiv.org/html/2612.50001v1（没有扩展名），相对图片路径要按目录解析
    if (!/\.[a-z0-9]{2,5}$/i.test(u.pathname)) u.pathname = u.pathname.replace(/\/?$/, '/');
    basePathDir = u.pathname.split('/').filter(Boolean).pop() || '';
    base = u.href;
  } catch {
    return null;
  }
  let abs;
  try {
    // arXiv LaTeXML HTML 的 <img src> 常带冗余的论文目录前缀（如页面 /html/2612.41448v1 下写
    // src="2612.41448v1/teaser.png" 或 "2612.41448v1/figures/x.jpg"），实际资源地址不带这个重复段。
    let rel = raw;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(raw) && !raw.startsWith('//')) {
      const pageDir = basePathDir;
      if (pageDir && rel.startsWith(`${pageDir}/`)) rel = rel.slice(pageDir.length + 1);
    }
    abs = new URL(rel, base);
  } catch {
    return null;
  }
  if (!/^https?:$/i.test(abs.protocol)) return null;
  return abs.href;
}

function parseAttrs(tag) {
  const attrs = {};
  const re = /([A-Za-z_:][-A-Za-z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let m;
  while ((m = re.exec(tag))) {
    const name = m[1].toLowerCase();
    if (Object.hasOwn(attrs, name)) continue;
    attrs[name] = decodeEntities(m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4]);
  }
  return attrs;
}

function cleanFigureText(fragment) {
  if (!fragment) return '';
  let s = String(fragment).replace(/<math\b([^>]*)>([\s\S]*?)<\/math>/gi, (match, attrs) => {
    const attrMatch = /\balttext\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs);
    if (attrMatch) {
      const tex = decodeEntities(attrMatch[2] !== undefined ? attrMatch[2] : attrMatch[3]).trim();
      if (tex) return ` $${tex}$ `;
    }
    return ' ';
  });
  s = s.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ');
  s = s.replace(/<[^>]+>/g, ' ');
  return decodeEntities(s).replace(/\s+/g, ' ').trim();
}

function toDimension(value) {
  const n = Number.parseInt(String(value ?? '').replace(/[^0-9]/g, ''), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * 从论文 HTML 中提取带图片的图表候选（不下载）。
 * @returns {Array<{index:number,label:string,caption:string,alt:string,pageUrl:string,sourceUrl:string,width:number|null,height:number|null}>}
 */
export function extractHtmlFigures(html, pageUrl, { maxFigures = DEFAULT_FIGURES_MAX } = {}) {
  if (typeof html !== 'string' || !html.trim()) return [];
  const limit = Math.max(1, Number.isFinite(maxFigures) ? maxFigures : DEFAULT_FIGURES_MAX);
  const seen = new Set();
  const figures = [];
  const figureRe = /<figure\b[^>]*>([\s\S]*?)<\/figure>/gi;
  let m;
  while ((m = figureRe.exec(html))) {
    const inner = m[1];
    const imgMatch = /<img\b[^>]*>/i.exec(inner);
    if (!imgMatch) continue;
    const attrs = parseAttrs(imgMatch[0]);
    const sourceUrl = resolveFigureUrl(attrs.src, pageUrl);
    if (!sourceUrl || seen.has(sourceUrl)) continue;
    seen.add(sourceUrl);
    const captionMatch = /<figcaption\b[^>]*>([\s\S]*?)<\/figcaption>/i.exec(inner);
    const caption = cleanFigureText(captionMatch ? captionMatch[1] : '');
    const index = figures.length + 1;
    figures.push({
      index,
      id: `fig-${String(index).padStart(2, '0')}`,
      label: `图 ${index}`,
      caption,
      alt: String(attrs.alt || '').trim() || caption || `论文图表 ${index}`,
      pageUrl: String(pageUrl || ''),
      sourceUrl,
      width: toDimension(attrs.width),
      height: toDimension(attrs.height),
    });
    if (figures.length >= limit) break;
  }
  return figures;
}

function sniffImage(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0x89 && buf.toString('latin1', 1, 4) === 'PNG') return { ext: 'png', contentType: 'image/png' };
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: 'jpg', contentType: 'image/jpeg' };
  if (buf.toString('latin1', 0, 4) === 'GIF8') return { ext: 'gif', contentType: 'image/gif' };
  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') {
    return { ext: 'webp', contentType: 'image/webp' };
  }
  const head = buf.toString('utf8', 0, Math.min(buf.length, 4096)).trimStart().toLowerCase();
  if (head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'))) {
    return { ext: 'svg', contentType: 'image/svg+xml' };
  }
  return null;
}

function svgUnsafe(buf) {
  const text = buf.toString('utf8');
  return /<script\b|<foreignObject\b|javascript:|\son[a-z]+\s*=|xlink:href\s*=\s*["']https?:|href\s*=\s*["']https?:/i.test(text);
}

export function figureMetaRelPath(dir, paperId) {
  return path.posix.join(dir, sanitizeFigurePaperId(paperId), 'figures.meta.json');
}

export function figureFileRelPath(dir, paperId, index, ext) {
  return path.posix.join(dir, sanitizeFigurePaperId(paperId), `fig-${String(index).padStart(2, '0')}.${ext}`);
}

async function writeFiguresMeta(root, relPath, meta) {
  try {
    const abs = path.join(root, relPath);
    await fs.mkdir(path.dirname(abs), { recursive: true });
    await fs.writeFile(abs, `${JSON.stringify({ schemaVersion: 1, ...meta }, null, 2)}\n`, 'utf8');
  } catch {
    /* 元数据写失败不影响图片本身；下次命中缓存按“缺少元数据”处理 */
  }
}

async function readFiguresMeta(root, relPath) {
  try {
    const raw = await fs.readFile(path.join(root, relPath), 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    if (!Array.isArray(parsed.figures)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function restoreFigure(record, nowIso) {
  return { ...record, cached: true, cachedAt: nowIso };
}

async function restoreCachedFigures({ root, paperId, metaRel, meta, dir }) {
  const nowIso = new Date().toISOString();
  const figures = [];
  for (const record of meta.figures) {
    if (!record || typeof record !== 'object') continue;
    if (record.status !== 'saved' || !record.savedPath) {
      figures.push({ ...record });
      continue;
    }
    try {
      await fs.access(path.join(root, record.savedPath));
      figures.push(restoreFigure(record, nowIso));
    } catch {
      figures.push({
        ...record,
        status: 'failed',
        error: '本地图表文件缺失（缓存不完整，可设置 TRACKER_FIGURES_FORCE=1 重新下载）',
        cached: true,
        cachedAt: nowIso,
      });
    }
  }
  const savedCount = figures.filter((f) => f.status === 'saved').length;
  const failedCount = figures.length - savedCount;
  return {
    status: savedCount > 0 ? 'cached' : failedCount > 0 ? 'failed' : 'none',
    cached: true,
    figures,
    savedCount,
    failedCount,
    metaRelPath: metaRel,
    dir,
    pageUrl: meta.pageUrl || null,
    fetchedAt: meta.fetchedAt || null,
  };
}

/**
 * 读取本地已保存的图表元数据（全文命中缓存时调用，不发起网络请求）。
 * 缺少元数据时返回空列表并如实说明。
 */
export async function loadCachedFigures({ root, paperId, settings }) {
  if (!settings?.enabled) {
    return { status: 'disabled', cached: false, figures: [], savedCount: 0, failedCount: 0, metaRelPath: null, note: '未启用图表本地化' };
  }
  const metaRel = figureMetaRelPath(settings.dir, paperId);
  const meta = await readFiguresMeta(root, metaRel);
  if (!meta) {
    return {
      status: 'none',
      cached: false,
      figures: [],
      savedCount: 0,
      failedCount: 0,
      metaRelPath: metaRel,
      note: '没有已保存的图表元数据（可能全文来自 PDF 或旧缓存）',
    };
  }
  return restoreCachedFigures({ root, paperId, metaRel, meta, dir: settings.dir });
}

/**
 * 下载 HTML 中发现的论文图表并落盘；逐张失败只记入记录，不抛出。
 * @returns {{status:string, cached:boolean, figures:Array, savedCount:number, failedCount:number, metaRelPath:string|null, note?:string}}
 */
export async function acquireFigures({
  paper,
  html = null,
  htmlUrl = null,
  root,
  http,
  settings,
  force = false,
} = {}) {
  if (!paper?.id) {
    return { status: 'none', cached: false, figures: [], savedCount: 0, failedCount: 0, metaRelPath: null, note: '缺少论文标识' };
  }
  if (!settings?.enabled) {
    return {
      status: 'disabled',
      cached: false,
      figures: [],
      savedCount: 0,
      failedCount: 0,
      metaRelPath: null,
      note: '未启用图表本地化（source.fulltext.figures.enabled=false 或 TRACKER_FIGURES=0）',
    };
  }
  const metaRel = figureMetaRelPath(settings.dir, paper.id);

  const forceDownload = Boolean(force || settings.force);
  if (settings.cache !== false && !forceDownload) {
    const meta = await readFiguresMeta(root, metaRel);
    if (meta) {
      const restored = await restoreCachedFigures({ root, paperId: paper.id, metaRel, meta, dir: settings.dir });
      return restored;
    }
  }

  if (typeof html !== 'string' || !html.trim() || !htmlUrl) {
    return {
      status: 'none',
      cached: false,
      figures: [],
      savedCount: 0,
      failedCount: 0,
      metaRelPath: metaRel,
      note: '没有可提取图表的论文 HTML（可能全文来自 PDF）',
    };
  }

  const candidates = extractHtmlFigures(html, htmlUrl, { maxFigures: settings.maxFigures });
  const fetchedAt = new Date().toISOString();
  const records = [];

  for (const candidate of candidates) {
    const base = {
      id: candidate.id,
      index: candidate.index,
      label: candidate.label,
      caption: candidate.caption,
      alt: candidate.alt,
      pageUrl: candidate.pageUrl,
      sourceUrl: candidate.sourceUrl,
      width: candidate.width,
      height: candidate.height,
    };
    try {
      const res = await http.request(candidate.sourceUrl, {
        accept: 'image/png,image/jpeg,image/gif,image/webp,image/svg+xml,image/*;q=0.8,*/*;q=0.5',
        timeoutMs: settings.timeoutMs,
        maxRetries: 1,
        maxBytes: settings.maxBytes,
      });
      const buf = res.body;
      const kind = sniffImage(buf);
      if (!kind) {
        records.push({ ...base, status: 'failed', error: `响应不是受支持的图片（content-type=${res.contentType || '未知'}）` });
        continue;
      }
      if (kind.ext === 'svg' && svgUnsafe(buf)) {
        records.push({ ...base, status: 'failed', error: 'SVG 含脚本或外部引用，出于安全考虑未保存' });
        continue;
      }
      const relPath = figureFileRelPath(settings.dir, paper.id, candidate.index, kind.ext);
      const abs = path.join(root, relPath);
      await fs.mkdir(path.dirname(abs), { recursive: true });
      await fs.writeFile(abs, buf);
      records.push({
        ...base,
        status: 'saved',
        contentType: kind.contentType,
        ext: kind.ext,
        bytes: buf.length,
        sha256: crypto.createHash('sha256').update(buf).digest('hex'),
        savedPath: relPath,
        fetchedAt,
      });
    } catch (error) {
      records.push({ ...base, status: 'failed', error: `图表下载失败：${error?.message || error}` });
    }
  }

  const meta = {
    paperId: paper.id,
    pageUrl: htmlUrl,
    fetchedAt,
    figures: records.map((record) => ({ ...record })),
  };
  await writeFiguresMeta(root, metaRel, meta);

  const savedCount = records.filter((record) => record.status === 'saved').length;
  const failedCount = records.length - savedCount;
  return {
    status: savedCount > 0 ? 'saved' : failedCount > 0 ? 'failed' : 'none',
    cached: false,
    figures: records,
    savedCount,
    failedCount,
    metaRelPath: metaRel,
    dir: settings.dir,
    pageUrl: htmlUrl,
    fetchedAt,
    note: candidates.length === 0 ? 'HTML 中未找到带图片的 <figure> 图表' : undefined,
  };
}

/** 把图表获取结果收敛成写入 paper 的字段（保持 paper JSON 紧凑且可审计） */
export function summarizeFigureExtraction(result) {
  return {
    status: result.status,
    saved: result.savedCount || 0,
    failed: result.failedCount || 0,
    ...(result.cached ? { cached: true, cachedAt: new Date().toISOString() } : {}),
    ...(result.dir ? { dir: result.dir } : {}),
    ...(result.metaRelPath ? { metaPath: result.metaRelPath } : {}),
    ...(result.note ? { note: result.note } : {}),
  };
}
