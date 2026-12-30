import { addDays } from '../../lib/util.mjs';
import { HttpClient } from './http.mjs';
import { acquireFulltext, resolveFulltextSettings } from './fulltext.mjs';

/**
 * arXiv 真实来源适配器（零依赖）。
 *
 * 1) 按 config/config.json 里 arxiv source 的 queries（类目 + 日期范围）调用 arXiv Atom API；
 * 2) 解析 Atom feed，按关键词规则把论文归入站点方向（record 分类依据，便于审计）；
 * 3) 对日期窗口内、按发布时间最新的至多 N 篇获取全文（HTML → 文本，回退 PDF → 文本）；
 * 4) 返回与 fixture 同形的 paper 对象，以及来源运行信息（查询、成功/失败、全文统计等）。
 *
 * 环境变量：
 *   ARXIV_API_URL              覆盖 API 地址（默认取 source.apiUrl 或 https://export.arxiv.org/api/query）
 *   ARXIV_MAX_CANDIDATES       本期候选上限（默认取 source.maxCandidates 或 fulltext.maxPapers 或 8）
 *   ARXIV_API_DELAY_MS         API 请求最小间隔（默认 source.request.apiDelayMs 或 3000，遵循 arXiv 礼貌抓取）
 *   ARXIV_DOWNLOAD_DELAY_MS    全文下载最小间隔（默认 source.request.downloadDelayMs 或 1200）
 *   ARXIV_TIMEOUT_MS / ARXIV_MAX_RETRIES / ARXIV_RETRY_BASE_DELAY_MS  HTTP 行为
 *   TRACKER_FULLTEXT=0         关闭全文下载（全部候选保留 materials_missing）
 */

function numberOr(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function envNumber(env, key, fallback) {
  return numberOr(env?.[key], fallback);
}

export function decodeXmlEntities(text) {
  return String(text || '')
    .replace(/&#x([0-9a-fA-F]+);/g, (m, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
    })
    .replace(/&#(\d+);/g, (m, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
    })
    .replace(/&(amp|lt|gt|quot|apos);/g, (m, name) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[name] || m);
}

function stripXmlTags(xml) {
  const withCdata = String(xml || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  return decodeXmlEntities(withCdata.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function pickTag(block, tag) {
  const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i');
  const m = re.exec(block);
  return m ? stripXmlTags(m[1]) : '';
}

function attrOf(attrs, name) {
  const re = new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i');
  const m = re.exec(attrs || '');
  if (!m) return '';
  return decodeXmlEntities(m[2] !== undefined ? m[2] : m[3] || '');
}

function htmlUrlFromLinks(absUrl, pdfUrl) {
  if (/\/abs\//.test(absUrl)) return absUrl.replace(/\/abs\//, '/html/');
  if (/\/pdf\//.test(pdfUrl)) return pdfUrl.replace(/\/pdf\//, '/html/');
  return '';
}

/**
 * 解析 arXiv Atom feed。
 */
export function parseArxivFeed(xml) {
  if (typeof xml !== 'string' || !/<feed\b/i.test(xml)) {
    throw new Error('arXiv 返回内容不是 Atom feed（缺少 <feed>）');
  }
  const entries = [];
  const entryRe = /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi;
  let m;
  while ((m = entryRe.exec(xml))) {
    const block = m[1];
    const rawId = pickTag(block, 'id');
    if (!rawId) continue;
    const idMatch = /arxiv\.org\/abs\/([^\s<]+?)(?:v(\d+))?$/i.exec(rawId);
    const arxivId = idMatch ? idMatch[1] : rawId.replace(/^.*\/abs\//, '');
    if (!arxivId) continue;
    const version = idMatch && idMatch[2] ? Number(idMatch[2]) : null;
    const title = pickTag(block, 'title');
    const abstract = pickTag(block, 'summary');
    const publishedAtRaw = pickTag(block, 'published') || pickTag(block, 'updated');
    const updatedAtRaw = pickTag(block, 'updated');
    const authors = [];
    const authorRe = /<author\b[^>]*>([\s\S]*?)<\/author>/gi;
    let am;
    while ((am = authorRe.exec(block))) {
      const name = pickTag(am[1], 'name');
      if (name && !authors.includes(name)) authors.push(name);
    }
    const categories = [];
    const catRe = /<category\b([^>]*?)\/?>/gi;
    let cm;
    while ((cm = catRe.exec(block))) {
      const term = attrOf(cm[1], 'term');
      if (term && !categories.includes(term)) categories.push(term);
    }
    let primaryCategory = '';
    const primaryRe = /<arxiv:primary_category\b([^>]*?)\/?>/i.exec(block);
    if (primaryRe) primaryCategory = attrOf(primaryRe[1], 'term');
    if (!primaryCategory) primaryCategory = categories[0] || '';

    let absUrl = '';
    let pdfUrl = '';
    const linkRe = /<link\b([^>]*?)\/?>/gi;
    let lm;
    while ((lm = linkRe.exec(block))) {
      const attrs = lm[1];
      const href = attrOf(attrs, 'href');
      if (!href) continue;
      const rel = attrOf(attrs, 'rel');
      const type = attrOf(attrs, 'type');
      const titleAttr = attrOf(attrs, 'title');
      if (!absUrl && (rel === 'alternate' || !rel)) absUrl = href;
      if (!pdfUrl && (type === 'application/pdf' || titleAttr === 'pdf' || /\/pdf\//.test(href))) pdfUrl = href;
    }
    const suffix = version ? `v${version}` : '';
    if (!absUrl) absUrl = `https://arxiv.org/abs/${arxivId}${suffix}`;
    if (!pdfUrl) pdfUrl = `https://arxiv.org/pdf/${arxivId}${suffix}`;
    const htmlUrl = htmlUrlFromLinks(absUrl, pdfUrl);
    entries.push({
      arxivId,
      version,
      rawId,
      title,
      abstract,
      publishedAtRaw,
      updatedAtRaw,
      authors,
      categories,
      primaryCategory,
      absUrl,
      pdfUrl,
      htmlUrl,
      comment: pickTag(block, 'arxiv:comment'),
      journalRef: pickTag(block, 'arxiv:journal_ref'),
      doi: pickTag(block, 'arxiv:doi'),
    });
  }
  return entries;
}

/**
 * 从 arXiv 条目 comment / journal_ref 中识别已声明录用的会议（如 "Accepted to CVPR 2026"）。
 * 返回规范化会议标签（带年份，如 "CVPR 2026"），未识别或处于投稿/被拒语境时返回 ''。
 * 用于把已中稿论文的 venue 标成会议名（CVPR / ICCV / ECCV 等主会不在 OpenReview 上，只能靠 arXiv 元数据识别）。
 */
const DECLARED_VENUE_RULES = [
  { id: 'CVPR', pattern: /\b(?:cvpr|ieee\s*\/\s*cvf\s+conf(?:erence)?\s+on\s+computer\s+vision\s+and\s+pattern\s+recognition|conference\s+on\s+computer\s+vision\s+and\s+pattern\s+recognition)\b/i },
  { id: 'ICCV', pattern: /\b(?:iccv|international\s+conference\s+on\s+computer\s+vision)\b/i },
  { id: 'ECCV', pattern: /\b(?:eccv|european\s+conference\s+on\s+computer\s+vision)\b/i },
  { id: 'ICML', pattern: /\b(?:icml|international\s+conference\s+on\s+machine\s+learning)\b/i },
  { id: 'ICLR', pattern: /\b(?:iclr|international\s+conference\s+on\s+learning\s+representations)\b/i },
  { id: 'NeurIPS', pattern: /\b(?:neurips|nips|neural\s+information\s+processing\s+systems)\b/i },
  { id: 'CoRL', pattern: /\b(?:corl|conference\s+on\s+robot\s+learning)\b/i },
  { id: 'ICRA', pattern: /\b(?:icra|international\s+conference\s+on\s+robotics\s+and\s+automation)\b/i },
  { id: 'IROS', pattern: /\b(?:iros|international\s+conference\s+on\s+intelligent\s+robots\s+and\s+systems)\b/i },
  { id: 'RSS', pattern: /\b(?:robotics:\s*science\s+and\s+systems|rss\s+20\d{2})\b/i },
  { id: 'AAAI', pattern: /\baaai\b/i },
  { id: 'IJCAI', pattern: /\bijcai\b/i },
  { id: 'Humanoids', pattern: /\b(?:ieee-ras\s+international\s+conference\s+on\s+humanoid\s+robots|humanoids)\b/i },
];
const NEGATIVE_VENUE_CONTEXT = /\b(?:under\s+review|under\s+submission|in\s+submission|submitted\s+to|rejected(?:\s+from)?|withdrawn(?:\s+from)?|not\s+accepted|extended\s+version\s+of)\b/i;

export function extractDeclaredVenue(comment, journalRef) {
  const text = [comment, journalRef].map((value) => String(value || '').trim()).filter(Boolean).join('; ');
  if (!text) return '';
  const segments = text.split(/[;\n]+|\s{2,}/).map((segment) => segment.trim()).filter(Boolean);
  for (const segment of segments) {
    if (NEGATIVE_VENUE_CONTEXT.test(segment)) continue;
    for (const rule of DECLARED_VENUE_RULES) {
      const match = rule.pattern.exec(segment);
      if (!match) continue;
      const tail = segment.slice(match.index);
      const yearMatch = /\b(20\d{2})\b/.exec(tail) || /\b(20\d{2})\b/.exec(segment);
      return yearMatch ? `${rule.id} ${yearMatch[1]}` : rule.id;
    }
  }
  return '';
}

export function isoToDateString(iso, timeZone = 'Asia/Shanghai') {
  const ms = Date.parse(String(iso || ''));
  if (!Number.isFinite(ms)) return null;
  try {
    const dtf = new Intl.DateTimeFormat('en-US', {
      timeZone: timeZone || 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = dtf.formatToParts(new Date(ms));
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    if (!map.year || !map.month || !map.day) return null;
    return `${map.year}-${map.month}-${map.day}`;
  } catch {
    return new Date(ms).toISOString().slice(0, 10);
  }
}

export function resolveArxivSettings(source = {}, env = process.env) {
  const request = source.request || {};
  const fulltext = resolveFulltextSettings(source, env);
  const rawQueries = Array.isArray(source.queries) && source.queries.length
    ? source.queries
    : [
        {
          name: source.name || 'arXiv',
          search: (source.categories || ['cs.CL']).map((c) => `cat:${c}`).join(' OR '),
          maxResults: numberOr(source.maxResults, 40),
        },
      ];
  const queries = rawQueries
    .filter((q) => q && typeof q.search === 'string' && q.search.trim())
    .map((q) => ({
      name: q.name || q.search,
      direction: q.direction || null,
      search: q.search.trim(),
      maxResults: Math.max(1, Math.min(200, numberOr(q.maxResults, 25))),
    }));
  const maxCandidates = Math.max(
    1,
    Math.min(50, envNumber(env, 'ARXIV_MAX_CANDIDATES', numberOr(source.maxCandidates, fulltext.maxPapers || 8))),
  );
  // 每个方向至少进入候选的篇数（按论文主方向 primaryDirection 计算；该方向窗口内无稿时自然跳过）
  const rawMinimums = source.directionMinimums && typeof source.directionMinimums === 'object' ? source.directionMinimums : {};
  const directionMinimums = Object.fromEntries(
    Object.entries(rawMinimums)
      .map(([direction, value]) => [String(direction), Math.max(0, Math.min(5, Math.floor(numberOr(value, 0))))])
      .filter(([, value]) => value > 0),
  );
  return {
    apiUrl: String(env?.ARXIV_API_URL || source.apiUrl || 'https://export.arxiv.org/api/query').trim(),
    queries,
    maxCandidates,
    directionMinimums,
    timeoutMs: Math.max(1000, envNumber(env, 'ARXIV_TIMEOUT_MS', numberOr(request.timeoutMs, 30000))),
    maxRetries: Math.max(0, envNumber(env, 'ARXIV_MAX_RETRIES', numberOr(request.maxRetries, 2))),
    retryBaseDelayMs: Math.max(0, envNumber(env, 'ARXIV_RETRY_BASE_DELAY_MS', numberOr(request.retryBaseDelayMs, 800))),
    apiDelayMs: Math.max(0, envNumber(env, 'ARXIV_API_DELAY_MS', numberOr(request.apiDelayMs, 3000))),
    downloadDelayMs: Math.max(0, envNumber(env, 'ARXIV_DOWNLOAD_DELAY_MS', numberOr(request.downloadDelayMs, 1200))),
    userAgent: env?.ARXIV_USER_AGENT || request.userAgent || 'research-radar/1.0 (daily research tracker; polite crawler)',
    fulltext,
  };
}

function arxivDateStamp(dateStr, hhmm) {
  return `${String(dateStr).replace(/-/g, '')}${hhmm}`;
}

export function buildArxivQueryUrl({ apiUrl, search, maxResults, fromDate, issueDate }) {
  const rangeStart = addDays(fromDate, -1);
  const rangeEnd = addDays(issueDate, 1);
  const dateFilter = `submittedDate:[${arxivDateStamp(rangeStart, '0000')} TO ${arxivDateStamp(rangeEnd, '2359')}]`;
  const url = new URL(apiUrl);
  url.searchParams.set('search_query', `(${search}) AND ${dateFilter}`);
  url.searchParams.set('start', '0');
  url.searchParams.set('max_results', String(maxResults));
  url.searchParams.set('sortBy', 'submittedDate');
  url.searchParams.set('sortOrder', 'descending');
  return url.toString();
}

export function normalizeForMatch(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[\u2010-\u2015_/]+/g, ' ')
    .replace(/[^a-z0-9\u00c0-\u024f\u4e00-\u9fff]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function firstSentence(text, maxLen = 140) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const m = /^(.{20,}?[.!?。！？])(?:\s|$)/.exec(clean);
  let sentence = m ? m[1] : clean;
  if (sentence.length > maxLen) {
    const cut = sentence.slice(0, maxLen);
    const lastSpace = cut.lastIndexOf(' ');
    sentence = `${(lastSpace > maxLen * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`;
  }
  return sentence;
}

/**
 * 关键词规则分类：标题命中权重 3，摘要命中权重 1（每种关键词最多计 3/4 次）。
 * 若关键词列在 classification.genericKeywords 中（如 "foundation model"、"transformer"、"test-time"、
 * "alignment" 等跨方向泛词，以及 renderer/simulator/planner/adapter 这类通用词与易与其它含义冲突的
 * 短缩写），则降权为标题命中权重 1（最多 1 次）、摘要命中最多 2 次，
 * 避免泛词靠标题重复压过具体方向词。
 * 若最高分方向只命中了泛词，而论文 arXiv 主分类有 categoryDefaults 默认方向，则以分类默认方向为主
 * （method: 'category-prior'），泛词方向仅在达到阈值时保留为次要方向。
 * 没有命中任何关键词时退回 query.direction → 主分类默认方向 → 第一个方向。
 */
export function classifyArxivPaper({ title = '', abstract = '', categories = [], primaryCategory = '', queryDirection = null, source = {}, config = null }) {
  const classification = source.classification || {};
  const validDirections = new Set((config?.directions || []).map((d) => d.id));
  const genericKeywords = new Set((classification.genericKeywords || []).map((kw) => normalizeForMatch(kw)).filter(Boolean));
  const titleNorm = normalizeForMatch(title);
  const abstractNorm = normalizeForMatch(abstract);
  const scores = new Map();
  const matchedByDirection = new Map();
  const specificByDirection = new Map();

  for (const rule of classification.rules || []) {
    if (!rule || !rule.direction) continue;
    if (validDirections.size > 0 && !validDirections.has(rule.direction)) continue;
    let score = 0;
    const hits = [];
    let hasSpecific = false;
    for (const rawKeyword of rule.keywords || []) {
      const kw = normalizeForMatch(rawKeyword);
      if (!kw) continue;
      const generic = genericKeywords.has(kw);
      const pattern = new RegExp(`(?<![a-z0-9])${kw.replace(/ /g, ' +')}(?:s|es)?(?![a-z0-9])`, 'g');
      const titleHits = Math.min(generic ? 1 : 3, (titleNorm.match(pattern) || []).length);
      const abstractHits = Math.min(generic ? 2 : 4, (abstractNorm.match(pattern) || []).length);
      if (titleHits > 0 || abstractHits > 0) {
        hits.push(rawKeyword);
        if (!generic) hasSpecific = true;
        score += titleHits * (generic ? 1 : 3) + abstractHits;
      }
    }
    if (score > 0) {
      scores.set(rule.direction, (scores.get(rule.direction) || 0) + score);
      matchedByDirection.set(rule.direction, hits);
      if (hasSpecific || !specificByDirection.has(rule.direction)) specificByDirection.set(rule.direction, Boolean(hasSpecific));
    }
  }

  const categoryDefaults = classification.categoryDefaults || {};
  const categoryDefault = [primaryCategory, ...(categories || [])]
    .map((c) => categoryDefaults[c])
    .find((id) => id && (validDirections.size === 0 || validDirections.has(id))) || null;
  const scored = [...scores.entries()].sort((a, b) => b[1] - a[1]);
  let primaryDirection = scored.length > 0 ? scored[0][0] : '';
  let method = scored.length > 0 ? 'keyword-rules' : 'fallback';
  // 最高分方向只命中了泛词时，不让泛词压过 arXiv 主分类先验
  if (primaryDirection && categoryDefault && categoryDefault !== primaryDirection && !specificByDirection.get(primaryDirection)) {
    primaryDirection = categoryDefault;
    method = 'category-prior';
  }
  if (!primaryDirection) {
    const candidates = [
      categoryDefault,
      queryDirection,
      validDirections.has('llm-foundations') ? 'llm-foundations' : null,
      config?.directions?.[0]?.id || null,
    ];
    primaryDirection = candidates.find((id) => id && (validDirections.size === 0 || validDirections.has(id))) || null;
  }
  if (!primaryDirection) throw new Error('无法为论文确定方向：请检查 config.directions 与 arxiv source 的 classification 配置');

  const directionIds = [primaryDirection];
  if (scored.length > 0) {
    const top = scored[0][1];
    for (const [dir, score] of scored) {
      if (dir === primaryDirection) continue;
      if (directionIds.length >= 3) break;
      if (score >= Math.max(2, top * 0.4)) directionIds.push(dir);
    }
  }
  const matchedKeywords = [...new Set([...matchedByDirection.values()].flat())].slice(0, 8);
  return {
    primaryDirection,
    directionIds,
    scores: Object.fromEntries(scores),
    matchedKeywords,
    method,
  };
}

function directionLabel(config, id) {
  const map = config?.directionById;
  if (map && typeof map.get === 'function') return map.get(id)?.name || id;
  const found = (config?.directions || []).find((d) => d.id === id);
  return found?.name || id;
}

export function arxivEntryToPaper({ entry, queryDirection = null, queryDirections = [], source, config, timezone = 'Asia/Shanghai' }) {
  const publishedAt = isoToDateString(entry.publishedAtRaw, timezone);
  if (!publishedAt) return null;
  const classification = classifyArxivPaper({
    title: entry.title,
    abstract: entry.abstract,
    categories: entry.categories,
    primaryCategory: entry.primaryCategory,
    queryDirection,
    source,
    config,
  });
  const bareId = entry.arxivId.replace(/\//g, '-');
  const id = `arxiv-${bareId}`;
  const versionlessAbs = entry.absUrl.replace(/v\d+$/, '');
  const primaryLabel = directionLabel(config, classification.primaryDirection);
  const declaredVenue = extractDeclaredVenue(entry.comment, entry.journalRef);
  const keywords = [...new Set([...entry.categories, ...classification.matchedKeywords])].slice(0, 10);
  const task = `${primaryLabel} · arXiv ${entry.primaryCategory || 'unknown'}`;
  const problemSignature = firstSentence(entry.abstract) || entry.title;
  const links = {
    paper: entry.absUrl,
    arxiv: versionlessAbs,
    pdf: entry.pdfUrl,
  };
  if (entry.htmlUrl) links.html = entry.htmlUrl;
  if (entry.doi) links.doi = `https://doi.org/${entry.doi}`;
  return {
    id,
    type: 'paper',
    title: entry.title || `（arXiv ${entry.arxivId} 未提供标题）`,
    authors: entry.authors,
    publishedAt,
    venue: declaredVenue ? `${declaredVenue} · arXiv ${entry.primaryCategory || 'arXiv'}` : `arXiv preprint · ${entry.primaryCategory || 'arXiv'}`,
    declaredVenue,
    primaryDirection: classification.primaryDirection,
    directionIds: classification.directionIds,
    task,
    problemSignature,
    keywords,
    abstract: entry.abstract || '（arXiv 未提供摘要）',
    links,
    isFixture: false,
    sourceId: source.id,
    readingStatus: 'materials_missing',
    arxivId: entry.arxivId,
    arxivVersion: entry.version,
    publishedAtRaw: entry.publishedAtRaw,
    updatedAtRaw: entry.updatedAtRaw,
    categories: entry.categories,
    primaryCategory: entry.primaryCategory,
    comment: entry.comment || '',
    journalRef: entry.journalRef || '',
    doi: entry.doi || '',
    queryDirections,
    classification: {
      method: classification.method,
      scores: classification.scores,
      matchedKeywords: classification.matchedKeywords,
    },
  };
}

function maskUrl(url) {
  try {
    const u = new URL(url);
    return `${u.origin}${u.pathname}?${u.searchParams.toString()}`;
  } catch {
    return String(url);
  }
}

/**
 * 运行 arXiv 适配器：查询 → 解析 → 分类 → 窗口内取前 N 篇 → 获取全文。
 * 返回 { papers, intel, status:'success', details }；全部查询失败时抛出 Error（由调用方记为 failed）。
 */
export async function collectArxivSource({
  source,
  config,
  root,
  issueDate,
  windowDays = 5,
  timezone = 'Asia/Shanghai',
  env = process.env,
  excludePaperIds = [],
  http = null,
  downloadHttp = null,
  sleepImpl = undefined,
  fetchImpl = undefined,
} = {}) {
  const settings = resolveArxivSettings(source, env);
  if (settings.queries.length === 0) throw new Error('arXiv 来源未配置任何查询（queries / categories）');
  const fromDate = addDays(issueDate, -Math.abs(windowDays));
  const apiHttp = http || new HttpClient({
    timeoutMs: settings.timeoutMs,
    maxRetries: settings.maxRetries,
    retryBaseDelayMs: settings.retryBaseDelayMs,
    userAgent: settings.userAgent,
    minIntervalMs: settings.apiDelayMs,
    ...(sleepImpl ? { sleepImpl } : {}),
    ...(fetchImpl ? { fetchImpl } : {}),
  });
  const fileHttp = downloadHttp || new HttpClient({
    timeoutMs: settings.fulltext.pdfTimeoutMs,
    maxRetries: 1,
    retryBaseDelayMs: settings.retryBaseDelayMs,
    userAgent: settings.userAgent,
    minIntervalMs: settings.downloadDelayMs,
    ...(sleepImpl ? { sleepImpl } : {}),
    ...(fetchImpl ? { fetchImpl } : {}),
  });

  const queryLog = [];
  const queryErrors = [];
  const uniqueByArxivId = new Map();

  for (const query of settings.queries) {
    const url = buildArxivQueryUrl({
      apiUrl: settings.apiUrl,
      search: query.search,
      maxResults: query.maxResults,
      fromDate,
      issueDate,
    });
    try {
      const res = await apiHttp.request(url, { accept: 'application/atom+xml,application/xml;q=0.9,*/*;q=0.5' });
      const entries = parseArxivFeed(res.text());
      queryLog.push({ name: query.name, direction: query.direction, maxResults: query.maxResults, returned: entries.length, status: 'success', url: maskUrl(url) });
      for (const entry of entries) {
        const existing = uniqueByArxivId.get(entry.arxivId);
        if (existing) {
          if (query.direction && !existing.queryDirections.includes(query.direction)) existing.queryDirections.push(query.direction);
          if (!existing.queryDirection && query.direction) existing.queryDirection = query.direction;
          if ((entry.version || 0) > (existing.entry.version || 0)) existing.entry = entry;
          continue;
        }
        uniqueByArxivId.set(entry.arxivId, {
          entry,
          queryDirection: query.direction || null,
          queryDirections: query.direction ? [query.direction] : [],
        });
      }
    } catch (error) {
      queryLog.push({ name: query.name, direction: query.direction, maxResults: query.maxResults, returned: 0, status: 'failed', error: error?.message || String(error), url: maskUrl(url) });
      queryErrors.push(`${query.name}：${error?.message || error}`);
    }
  }

  if (queryLog.length > 0 && queryLog.every((q) => q.status === 'failed')) {
    throw new Error(`arXiv API 查询全部失败（${queryLog.length} 个查询）：${queryErrors.join('；')}`);
  }

  const mapped = [];
  const skipped = [];
  for (const record of uniqueByArxivId.values()) {
    try {
      const paper = arxivEntryToPaper({
        entry: record.entry,
        queryDirection: record.queryDirection,
        queryDirections: record.queryDirections,
        source,
        config,
        timezone,
      });
      if (paper) mapped.push(paper);
      else skipped.push({ arxivId: record.entry.arxivId, reason: '发布时间缺失或格式非法' });
    } catch (error) {
      skipped.push({ arxivId: record.entry.arxivId, reason: error?.message || String(error) });
    }
  }

  const inWindow = mapped
    .filter((paper) => paper.publishedAt >= fromDate && paper.publishedAt <= issueDate)
    .sort((a, b) =>
      String(b.publishedAt).localeCompare(String(a.publishedAt))
      || String(b.publishedAtRaw || '').localeCompare(String(a.publishedAtRaw || ''))
      || String(a.id).localeCompare(String(b.id)),
    );
  const outsideWindow = mapped.filter((paper) => paper.publishedAt < fromDate || paper.publishedAt > issueDate);
  // 跨期去重：往期已正式解读的论文在候选挑选前剔除，避免在投稿淡日重复解读同一篇；
  // 候选上限（12 篇）在剔除之后仍然按“每方向保底 + 其余按发布时间”选满。
  const excludeSet = new Set((excludePaperIds instanceof Set ? [...excludePaperIds] : Array.isArray(excludePaperIds) ? excludePaperIds : []).map(String));
  const alreadyCovered = excludeSet.size > 0 ? inWindow.filter((paper) => excludeSet.has(paper.id)) : [];
  const fresh = excludeSet.size > 0 ? inWindow.filter((paper) => !excludeSet.has(paper.id)) : inWindow;
  const selectLimit = Math.min(settings.maxCandidates, settings.fulltext.maxPapers);
  const selected = [];
  const selectedIds = new Set();
  const floorPicked = {};
  for (const [direction, minimum] of Object.entries(settings.directionMinimums || {})) {
    let count = 0;
    for (const paper of fresh) {
      if (count >= minimum || selected.length >= selectLimit) break;
      if (paper.primaryDirection !== direction || selectedIds.has(paper.id)) continue;
      selected.push(paper);
      selectedIds.add(paper.id);
      count += 1;
    }
    if (count > 0) floorPicked[direction] = count;
  }
  for (const paper of fresh) {
    if (selected.length >= selectLimit) break;
    if (selectedIds.has(paper.id)) continue;
    selected.push(paper);
    selectedIds.add(paper.id);
  }
  selected.sort((a, b) =>
    String(b.publishedAt).localeCompare(String(a.publishedAt))
    || String(b.publishedAtRaw || '').localeCompare(String(a.publishedAtRaw || ''))
    || String(a.id).localeCompare(String(b.id)),
  );
  const cappedOut = fresh
    .filter((paper) => !selectedIds.has(paper.id))
    .map((paper) => ({ paperId: paper.id, title: paper.title, publishedAt: paper.publishedAt }));

  const fulltextStats = { requested: selected.length, html: 0, pdf: 0, cached: 0, failed: 0, failures: [] };
  for (const paper of selected) {
    try {
      const result = await acquireFulltext({ paper, source, root, http: fileHttp, settings: settings.fulltext, env });
      if (result.ok) {
        if (result.cached) fulltextStats.cached++;
        else if (result.source === 'arxiv-html') fulltextStats.html++;
        else fulltextStats.pdf++;
      } else {
        fulltextStats.failed++;
        fulltextStats.failures.push({ paperId: paper.id, reason: result.reason });
      }
    } catch (error) {
      fulltextStats.failed++;
      const reason = `全文获取异常：${error?.message || error}`;
      paper.readingStatus = 'materials_missing';
      paper.unresolvedReason = `${reason}。现有材料只有标题与摘要，不足以按协议生成正式解读，保留为未完成候选。`;
      fulltextStats.failures.push({ paperId: paper.id, reason });
    }
  }

  const noteParts = [
    `arXiv 返回 ${uniqueByArxivId.size} 条（${queryLog.filter((q) => q.status === 'success').length}/${queryLog.length} 个查询成功）`,
    `日期窗口 ${fromDate} 至 ${issueDate} 内 ${inWindow.length} 篇`,
    ...(alreadyCovered.length > 0 ? [`其中 ${alreadyCovered.length} 篇已在往期正式解读，候选挑选前已剔除`] : []),
    `按发布时间取 ${selected.length} 篇进入候选${Object.keys(floorPicked).length > 0 ? `（含每方向保底：${Object.entries(floorPicked).map(([dir, n]) => `${dir} ${n} 篇`).join('、')}）` : ''}${cappedOut.length ? `（其余 ${cappedOut.length} 篇受候选上限 ${selectLimit} 限制未进入候选）` : ''}`,
    `全文获取成功 ${fulltextStats.html + fulltextStats.pdf + fulltextStats.cached} 篇（HTML ${fulltextStats.html} / PDF ${fulltextStats.pdf}${fulltextStats.cached ? ` / 复用缓存 ${fulltextStats.cached}` : ''}），失败 ${fulltextStats.failed} 篇`,
  ];
  if (fulltextStats.failed > 0) {
    const reasons = fulltextStats.failures.slice(0, 3).map((f) => `${f.paperId}：${f.reason}`).join('；');
    noteParts.push(`失败原因（前 ${Math.min(3, fulltextStats.failed)} 项）：${reasons}`);
  }
  if (queryErrors.length > 0) noteParts.push(`部分查询失败：${queryErrors.join('；')}`);
  if (skipped.length > 0) noteParts.push(`跳过 ${skipped.length} 条无法映射的条目`);

  return {
    papers: [...selected, ...outsideWindow],
    intel: [],
    status: 'success',
    details: {
      itemCount: selected.length,
      paperCount: selected.length,
      intelCount: 0,
      note: `${noteParts.join('；')}。方向归类由配置中的关键词规则自动完成，未做人工标注。`,
      fetched: uniqueByArxivId.size,
      inWindow: inWindow.length,
      selected: selected.length,
      window: { from: fromDate, to: issueDate },
      queries: queryLog,
      queryErrors,
      cappedOut,
      excludedAlreadyCovered: alreadyCovered.map((paper) => ({ paperId: paper.id, title: paper.title, publishedAt: paper.publishedAt })),
      floorPicked,
      skipped,
      fulltext: fulltextStats,
      settings: {
        apiUrl: settings.apiUrl,
        maxCandidates: settings.maxCandidates,
        directionMinimums: settings.directionMinimums,
        apiDelayMs: settings.apiDelayMs,
        downloadDelayMs: settings.downloadDelayMs,
        fulltextEnabled: settings.fulltext.enabled,
      },
    },
  };
}
