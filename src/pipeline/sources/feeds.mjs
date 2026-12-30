import { addDays, shortHash } from '../../lib/util.mjs';
import {
  classifyArxivPaper,
  decodeXmlEntities,
  isoToDateString,
  normalizeForMatch,
} from './arxiv.mjs';
import { HttpClient } from './http.mjs';
import { matchWatchlist, mergeWatchlistGroups } from '../watchlist.mjs';

/**
 * 真实情报来源适配器：通用 RSS 2.0 / RSS 1.0(RDF) / Atom feed（零依赖）。
 *
 * 设计原则（与站点的证据要求一致）：
 * 1) 只做「抓取 → 清洗 → 归类 → 如实标注」，不冒充人工编辑或论文精读；
 * 2) 每条情报的 whatHappened 只来自 feed 标题与摘要（清洗后的纯文本），
 *    摘要缺失时明确写「feed 未附带摘要正文」，不补写内容；
 * 3) whyItMatters 只说明方向归类的依据（命中的关键词），不编造影响与数字；
 * 4) evidenceNote 如实写出来源核实状态：单来源 single_source，
 *    多个独立来源出现同一链接/标题时合并为 corroborated，并说明这只是多源发布；
 * 5) 日期缺失、落在窗口外、缺少标题或链接的条目跳过并记录原因；
 * 6) 单个 feed 请求失败时抛出异常，由 collectLiveSources 记为 failed，不影响其他来源。
 *
 * 环境变量：
 *   FEED_URL_<SOURCE_ID>（大写、非字母数字转下划线）  覆盖 source.feedUrl（便于测试/镜像）
 *   FEED_TIMEOUT_MS / FEED_MAX_RETRIES / FEED_RETRY_BASE_DELAY_MS  HTTP 行为
 *   FEED_MAX_BYTES                                   响应大小上限（默认 4MB）
 *   FEED_USER_AGENT                                  User-Agent
 */

const FEED_ACCEPT = 'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5';

const INTEL_KINDS = new Set(['progress', 'update', 'event']);

function numberOr(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function envNumber(env, key, fallback) {
  return numberOr(env?.[key], fallback);
}

function stripXmlTags(xml) {
  const withCdata = String(xml || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  return decodeXmlEntities(withCdata.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 把 feed 摘要（可能是 CDATA 里的 HTML、字面 HTML 标签，或 Atom 的实体转义 HTML）转成纯文本。
 * 只解码一次，避免把正文里的字面实体二次解码。
 */
function htmlFragmentToText(raw) {
  const s = String(raw || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  if (!s.trim()) return '';
  const stripBlocks = (text) =>
    text
      .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<\/?(br|p|div|li|h[1-6]|blockquote|tr|section|article|ul|ol)\b[^>]*>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  return stripBlocks(decodeXmlEntities(s));
}

export function truncateText(text, maxLen = 500) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  const limit = Math.max(80, Math.floor(maxLen));
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit);
  const sentenceEnd = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('。'), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  const lastSpace = cut.lastIndexOf(' ');
  const base = sentenceEnd > limit * 0.5 ? cut.slice(0, sentenceEnd + 1) : lastSpace > limit * 0.6 ? cut.slice(0, lastSpace) : cut;
  return `${base.trim()}…`;
}

function pickRawTag(block, tag) {
  const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, 'i');
  const m = re.exec(block);
  return m ? m[1] : '';
}

function pickTag(block, tag) {
  const raw = pickRawTag(block, tag);
  return raw ? stripXmlTags(raw) : '';
}

function attrOf(attrs, name) {
  const re = new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i');
  const m = re.exec(attrs || '');
  if (!m) return '';
  return decodeXmlEntities(m[2] !== undefined ? m[2] : m[3] || '');
}

/** 把 feed 中的 HTML 摘要清洗为单行纯文本（去脚本/样式/标签，解码实体，整理空白） */
export function cleanFeedText(raw, maxLen = 500) {
  return truncateText(htmlFragmentToText(raw), maxLen);
}

function extractFeedLink(block, atom) {
  if (atom) {
    const linkRe = /<link\b([^>]*?)\/?>/gi;
    let fallback = '';
    let m;
    while ((m = linkRe.exec(block))) {
      const href = attrOf(m[1], 'href').trim();
      if (!href) continue;
      const rel = attrOf(m[1], 'rel');
      if (!rel || rel === 'alternate') return href;
      if (!fallback && rel !== 'self' && rel !== 'replies' && rel !== 'enclosure') fallback = href;
    }
    return fallback;
  }
  const inner = pickTag(block, 'link');
  if (/^https?:\/\//i.test(inner)) return inner;
  const linkTag = /<link\b([^>]*?)\/?>/i.exec(block);
  if (linkTag) {
    const href = attrOf(linkTag[1], 'href').trim();
    if (href) return href;
  }
  const guid = pickTag(block, 'guid');
  if (/^https?:\/\//i.test(guid)) return guid;
  return '';
}

/**
 * 解析 RSS 2.0 / RSS 1.0(RDF) / Atom feed。
 * 返回 { format: 'rss'|'atom', title, items: [{ id, title, link, summary, publishedAtRaw, author }] }。
 */
export function parseFeed(xml) {
  if (typeof xml !== 'string' || !xml.trim()) throw new Error('feed 返回内容为空');
  const isAtom = /<feed\b/i.test(xml) && /<entry\b/i.test(xml);
  const isRss = /<rss\b/i.test(xml) || /<rdf:RDF\b/i.test(xml) || /<channel\b/i.test(xml);
  if (!isAtom && !isRss) throw new Error('返回值不是 RSS/Atom feed（缺少 <rss>/<rdf:RDF>/<feed> 结构）');
  const format = isAtom ? 'atom' : 'rss';
  const container = isAtom ? /<entry\b[^>]*>([\s\S]*?)<\/entry>/gi : /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  const items = [];
  let m;
  while ((m = container.exec(xml))) {
    const block = m[1];
    const title = pickTag(block, 'title');
    const link = extractFeedLink(block, isAtom);
    const summaryRaw = isAtom
      ? pickRawTag(block, 'summary') || pickRawTag(block, 'content')
      : pickRawTag(block, 'description') || pickRawTag(block, 'content:encoded');
    const publishedAtRaw = isAtom
      ? pickTag(block, 'published') || pickTag(block, 'updated')
      : pickTag(block, 'pubDate') || pickTag(block, 'dc:date') || pickTag(block, 'published') || pickTag(block, 'updated');
    const id = pickTag(block, 'id') || pickTag(block, 'guid') || link || '';
    const sourceName = isAtom ? '' : pickTag(block, 'source');
    const author = isAtom
      ? pickTag(block, 'name') || pickTag(block, 'author')
      : pickTag(block, 'dc:creator') || pickTag(block, 'author');
    items.push({
      id,
      title,
      link,
      summary: htmlFragmentToText(summaryRaw),
      publishedAtRaw,
      author,
      sourceName,
      format,
    });
  }
  const feedTitle = pickTag(xml.replace(/<item\b[^>]*>[\s\S]*?<\/item>/gi, '').replace(/<entry\b[^>]*>[\s\S]*?<\/entry>/gi, ''), 'title');
  return { format, title: feedTitle, items };
}

export function canonicalFeedUrl(raw) {
  const text = String(raw || '').trim();
  if (!text) return '';
  try {
    const url = new URL(text);
    url.hash = '';
    url.hostname = url.hostname.toLowerCase();
    const drop = /^(utm_.*|fbclid|gclid|mc_cid|mc_eid|ref|ref_src|source)$/i;
    for (const key of [...url.searchParams.keys()]) {
      if (drop.test(key)) url.searchParams.delete(key);
    }
    url.searchParams.sort();
    if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, '');
    return url.toString().toLowerCase();
  } catch {
    return text.toLowerCase();
  }
}

function canonicalTitleKey(title) {
  const normalized = normalizeForMatch(title).replace(/ /g, '');
  return normalized.length >= 20 ? normalized : '';
}

function normalizeKeywordList(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const out = [];
  for (const entry of value) {
    const kw = String(entry ?? '').trim();
    if (!kw) continue;
    const key = kw.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(kw);
  }
  return out;
}

/**
 * 关键词匹配器（用于 feed 的 includeKeywords / excludeKeywords 过滤）：
 * 纯 ASCII 关键词按词边界匹配、不区分大小写（避免 AI 命中 said / email 等单词内部）；
 * 含中文等非 ASCII 字符的关键词按子串匹配。
 */
export function buildKeywordMatcher(keywords) {
  const list = normalizeKeywordList(keywords);
  const rules = list.map((kw) => {
    if (/^[\x20-\x7e]+$/.test(kw)) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
      const re = new RegExp(`(?<![A-Za-z0-9])${escaped}(?![A-Za-z0-9])`, 'i');
      return { kw, test: (text) => re.test(text) };
    }
    const needle = kw.toLowerCase();
    return { kw, test: (text) => text.toLowerCase().includes(needle) };
  });
  return {
    keywords: list,
    match(text) {
      const haystack = String(text || '');
      if (!haystack || rules.length === 0) return [];
      const hits = [];
      for (const rule of rules) {
        if (rule.test(haystack)) hits.push(rule.kw);
      }
      return hits;
    },
  };
}

export function maskFeedUrl(url) {
  try {
    const u = new URL(url);
    return `${u.origin}${u.pathname}`;
  } catch {
    return String(url);
  }
}

function inferIntelKind(sourceKind) {
  const kind = String(sourceKind || '').toLowerCase();
  if (kind === 'events' || kind === 'conference' || kind === 'event') return 'event';
  if (kind === 'blog' || kind === 'community' || kind === 'lab') return 'progress';
  return 'update';
}

function envUrlKeyFor(sourceId) {
  return `FEED_URL_${String(sourceId || '').toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`;
}

export function resolveFeedSettings(source = {}, env = process.env) {
  const request = source.request || {};
  const envUrlKey = envUrlKeyFor(source.id);
  const feedUrl = String((env && env[envUrlKey]) || source.feedUrl || '').trim();
  const rawKind = String(source.intelKind || '').trim();
  const intelKind = INTEL_KINDS.has(rawKind) ? rawKind : inferIntelKind(source.kind);
  // 可选关键词过滤：综合科技媒体用 includeKeywords 只收 AI/机器人相关条目，用 excludeKeywords 剔除行情、早报等噪音。
  // includeKeywordScope 默认 'title'（只看标题，精度高）；设为 'all' 时标题+摘要一起匹配。
  const includeKeywords = normalizeKeywordList(source.includeKeywords);
  const excludeKeywords = normalizeKeywordList(source.excludeKeywords);
  const includeKeywordScope = String(source.includeKeywordScope || 'title').trim().toLowerCase() === 'all' ? 'all' : 'title';
  // 单个来源可用 source.windowDays 覆盖全局情报窗口（例如高频媒体用更短窗口，官方博客用更长窗口）
  const rawWindow = numberOr(source.windowDays, null);
  const windowDays = rawWindow !== null && Number.isFinite(rawWindow) && rawWindow > 0 ? Math.min(30, Math.abs(rawWindow)) : null;
  return {
    feedUrl,
    envUrlKey,
    intelKind,
    defaultDirection: String(source.defaultDirection || 'ai-dynamics').trim() || 'ai-dynamics',
    windowDays,
    includeKeywords,
    excludeKeywords,
    includeKeywordScope,
    maxItems: Math.max(1, Math.min(50, numberOr(source.maxItems, 6))),
    maxSummaryChars: Math.max(80, Math.min(4000, numberOr(source.maxSummaryChars, 500))),
    timeoutMs: Math.max(1000, envNumber(env, 'FEED_TIMEOUT_MS', numberOr(request.timeoutMs, 30000))),
    maxRetries: Math.max(0, envNumber(env, 'FEED_MAX_RETRIES', numberOr(request.maxRetries, 3))),
    retryBaseDelayMs: Math.max(0, envNumber(env, 'FEED_RETRY_BASE_DELAY_MS', numberOr(request.retryBaseDelayMs, 1500))),
    maxBytes: Math.max(65536, envNumber(env, 'FEED_MAX_BYTES', numberOr(request.maxBytes, 4 * 1024 * 1024))),
    userAgent: (env && env.FEED_USER_AGENT) || request.userAgent || 'research-radar/1.0 (daily research tracker; feed reader)',
  };
}

export function resolveClassification(source, config) {
  if (source.classification && Array.isArray(source.classification.rules)) return source.classification;
  const shared = (config?.sources || []).find((entry) => entry && entry.classification && Array.isArray(entry.classification.rules));
  return shared?.classification || source.classification || {};
}

function directionLabel(config, id) {
  const map = config?.directionById;
  if (map && typeof map.get === 'function') return map.get(id)?.name || id;
  const found = (config?.directions || []).find((d) => d.id === id);
  return found?.name || id;
}

function buildWhyItMatters({ classification, config, sourceName, defaultDirection }) {
  const label = directionLabel(config, classification.primaryDirection);
  const matched = (classification.matchedKeywords || []).slice(0, 6);
  if (classification.method === 'keyword-rules' && matched.length > 0) {
    return `关键词规则将其归入「${label}」（命中：${matched.join('、')}），说明该条目与本站该方向直接相关；在未阅读原文与核实细节前，它只表示该方向出现了一条新的公开动态（来源：${sourceName}），实际影响需回到原始来源判断。`;
  }
  return `feed 标题与摘要未命中方向关键词，按来源默认方向归入「${label}」（默认方向：${directionLabel(config, defaultDirection)}）；在未阅读原文前，它只表示来源 ${sourceName} 发布了一条新内容，是否与本站方向实质相关需人工复核。`;
}

function sourcePublishedAtText(item) {
  const raw = String(item.publishedAtRaw || '').trim();
  return raw || 'feed 未标注发布时间';
}

/**
 * 生成情报的「证据与不确定性」说明。
 * materialNote 用于情报增强后说明解读所依据的材料（如抓取的原始页面正文）；
 * 不传时保持原有的「本条由 feed / OpenReview 元数据自动整理」文案。
 */
export function buildEvidenceNote({ sources, publishedAt, rawPublishedAt, timezone, channel = 'feed', materialNote = '' }) {
  const uniqueSourceIds = [...new Set(sources.map((s) => s.sourceId).filter(Boolean))];
  const names = [...new Set(sources.map((s) => s.name).filter(Boolean))].join('、') || '未知来源';
  const note = String(materialNote || '').trim();
  if (channel === 'openreview') {
    if (uniqueSourceIds.length >= 2) {
      return `由 ${uniqueSourceIds.length} 个独立来源出现相同链接/标题（${names}），仅说明多个来源发布了同一内容，不代表经过独立核实；${note || '本条目由 OpenReview 会议记录（标题、摘要、更新时间等元数据）自动整理，未做人工编辑或论文精读，也不代表录用或同行评审结论。'}时间以 OpenReview 记录更新时间为准（${rawPublishedAt || publishedAt}），按 ${timezone} 归入 ${publishedAt}。`;
    }
    return `仅来自 ${names} 的 OpenReview 公共检索记录单来源（single_source），尚未经其他来源交叉核实；${note || '本条目由 OpenReview 返回的标题、摘要与更新时间等元数据自动整理，未做人工编辑或论文精读，也不代表录用或同行评审结论（PDF/全文需挑战验证，本站未抓取全文）。'}时间以 OpenReview 记录更新时间为准（${rawPublishedAt || publishedAt}），按 ${timezone} 归入 ${publishedAt}。`;
  }
  if (uniqueSourceIds.length >= 2) {
    return `由 ${uniqueSourceIds.length} 个独立来源的 feed 先后出现相同链接/标题（${names}），仅说明多个来源发布了同一内容，不代表经过独立核实；${note || '本条目由 feed 标题与摘要自动整理，未做人工编辑或论文精读。'}时间以 feed 标注为准（${rawPublishedAt || publishedAt}），按 ${timezone} 归入 ${publishedAt}。`;
  }
  return `仅来自 ${names} 的 RSS/Atom feed 单来源（single_source），尚未经其他来源交叉核实；${note || '本条目由 feed 标题与摘要自动整理，未做人工编辑或论文精读。'}时间以 feed 标注为准（${rawPublishedAt || publishedAt}），按 ${timezone} 归入 ${publishedAt}。`;
}

/**
 * 把一条 feed 条目映射为站点情报对象；无法映射时返回 { skip: '原因' }。
 */
export function feedItemToIntel({ item, source, config, timezone = 'Asia/Shanghai', settings }) {
  const title = String(item.title || '').trim();
  if (!title) return { skip: '缺少标题' };
  const link = String(item.link || '').trim();
  if (!/^https?:\/\//i.test(link)) return { skip: '缺少 http(s) 链接' };
  const publishedAt = isoToDateString(item.publishedAtRaw, timezone);
  if (!publishedAt) return { skip: `发布时间缺失或无法解析（${item.publishedAtRaw || '空'}）` };

  const summary = truncateText(item.summary, settings.maxSummaryChars);
  const canonicalUrl = canonicalFeedUrl(link);
  const id = `intel-${source.id}-${shortHash(canonicalUrl || title, 10)}`;
  const classification = classifyArxivPaper({
    title,
    abstract: item.summary || '',
    categories: [],
    primaryCategory: '',
    queryDirection: settings.defaultDirection,
    source: { classification: resolveClassification(source, config) },
    config,
  });
  // 机构/模型族/产品/事件类型独立词表：只做标注，不影响方向归类
  const watchlistGroups = matchWatchlist({ text: `${title}\n${item.summary || ''}`, config });
  const sourceRef = {
    sourceId: source.id,
    name: source.name || source.id,
    url: link,
    publishedAt,
  };
  const whatHappened = summary
    ? summary
    : `来源「${source.name || source.id}」在 feed 中发布了《${title}》，feed 未附带摘要正文，具体内容需查看原始链接。`;
  const intel = {
    id,
    kind: settings.intelKind,
    title,
    directionIds: classification.directionIds,
    primaryDirection: classification.primaryDirection,
    publishedAt,
    importance: 'medium',
    verification: 'single_source',
    whatHappened,
    whyItMatters: buildWhyItMatters({
      classification,
      config,
      sourceName: source.name || source.id,
      defaultDirection: settings.defaultDirection,
    }),
    evidenceNote: buildEvidenceNote({
      sources: [sourceRef],
      publishedAt,
      rawPublishedAt: sourcePublishedAtText(item),
      timezone,
    }),
    sources: [sourceRef],
    feed: {
      url: maskFeedUrl(settings.feedUrl),
      format: item.format || null,
      rawPublishedAt: String(item.publishedAtRaw || ''),
      canonicalUrl,
      timezone,
    },
    classification: {
      method: classification.method,
      scores: classification.scores,
      matchedKeywords: classification.matchedKeywords,
    },
    ...(watchlistGroups.length > 0 ? { watchlist: { groups: watchlistGroups } } : {}),
  };
  return { intel };
}

/**
 * 跨来源合并：同一规范化链接（或长度足够的完全相同标题）出现在多个来源的 feed 中时，
 * 合并为一条情报并把 verification 标为 corroborated（至少 2 个独立 sourceId）；
 * 否则保持 single_source。仅表示「多来源发布了同一内容」，不表示内容经过独立验证。
 */
export function mergeIntelItems(items) {
  const groups = new Map();
  const order = [];
  for (const item of items || []) {
    if (!item || !Array.isArray(item.sources) || item.sources.length === 0) continue;
    const urlKey = canonicalFeedUrl(item.sources[0]?.url || '');
    const titleKey = canonicalTitleKey(item.title || '');
    const candidates = [urlKey ? `url:${urlKey}` : '', titleKey ? `title:${titleKey}` : ''].filter(Boolean);
    let group = candidates.map((k) => groups.get(k)).find(Boolean) || null;
    if (!group) {
      group = { item: { ...item, sources: item.sources.map((s) => ({ ...s })) } };
      order.push(group);
      if (candidates.length === 0) groups.set(`id:${item.id}`, group);
    } else {
      for (const source of item.sources) {
        const exists = group.item.sources.some(
          (s) => s.sourceId === source.sourceId && canonicalFeedUrl(s.url || '') === canonicalFeedUrl(source.url || ''),
        );
        if (!exists) group.item.sources.push({ ...source });
      }
      const mergedDirections = [...new Set([...(group.item.directionIds || []), ...(item.directionIds || [])])];
      group.item.directionIds = mergedDirections;
      const keywords = [...new Set([...(group.item.classification?.matchedKeywords || []), ...(item.classification?.matchedKeywords || [])])];
      if (group.item.classification) group.item.classification.matchedKeywords = keywords.slice(0, 8);
      const watchlistGroups = mergeWatchlistGroups(group.item.watchlist?.groups, item.watchlist?.groups);
      if (watchlistGroups.length > 0) group.item.watchlist = { groups: watchlistGroups };
      if (String(item.publishedAt || '') < String(group.item.publishedAt || '')) {
        group.item.publishedAt = item.publishedAt;
        if (group.item.openReview) {
          group.item.openReview = {
            ...group.item.openReview,
            updatedAt: item.openReview?.updatedAt || item.publishedAt,
          };
        } else {
          group.item.feed = {
            ...(group.item.feed || {}),
            rawPublishedAt: item.feed?.rawPublishedAt || item.publishedAt,
            ...(item.feed?.timezone ? { timezone: item.feed.timezone } : {}),
          };
        }
      }
    }
    for (const k of candidates) {
      if (!groups.has(k)) groups.set(k, group);
    }
  }

  return order.map((group) => {
    const item = group.item;
    const uniqueSourceIds = [...new Set(item.sources.map((s) => s.sourceId).filter(Boolean))];
    const corroborated = uniqueSourceIds.length >= 2;
    item.sources = [...item.sources].sort(
      (a, b) => String(a.publishedAt || '').localeCompare(String(b.publishedAt || '')) || String(a.sourceId || '').localeCompare(String(b.sourceId || '')),
    );
    item.verification = corroborated ? 'corroborated' : 'single_source';
    const timezone = item.feed?.timezone || item.openReview?.timezone || 'Asia/Shanghai';
    const channel = item.openReview || item.feed?.format === 'openreview' ? 'openreview' : 'feed';
    item.evidenceNote = buildEvidenceNote({
      sources: item.sources,
      publishedAt: item.publishedAt,
      rawPublishedAt: item.openReview?.updatedAt || item.feed?.rawPublishedAt || item.publishedAt,
      timezone,
      channel,
    });
    return item;
  });
}

/**
 * 运行一个 RSS/Atom feed 来源适配器。
 * 返回 { papers: [], intel, status: 'success', details }；请求/解析失败时抛出异常（由调用方记为 failed）。
 */
export async function collectFeedsSource({
  source,
  config,
  issueDate,
  windowDays = 5,
  timezone = 'Asia/Shanghai',
  env = process.env,
  http = null,
  sleepImpl = undefined,
  fetchImpl = undefined,
} = {}) {
  const settings = resolveFeedSettings(source, env);
  if (!settings.feedUrl) {
    throw new Error(`来源 ${source.id} 未配置 feedUrl（可用环境变量 ${settings.envUrlKey} 指定）`);
  }
  const client = http || new HttpClient({
    timeoutMs: settings.timeoutMs,
    maxRetries: settings.maxRetries,
    retryBaseDelayMs: settings.retryBaseDelayMs,
    userAgent: settings.userAgent,
    ...(sleepImpl ? { sleepImpl } : {}),
    ...(fetchImpl ? { fetchImpl } : {}),
  });
  const res = await client.request(settings.feedUrl, { accept: FEED_ACCEPT, maxBytes: settings.maxBytes });
  const parsed = parseFeed(res.text());
  const effectiveWindowDays = settings.windowDays ?? Math.abs(windowDays);
  const fromDate = addDays(issueDate, -effectiveWindowDays);

  const inWindow = [];
  const outsideWindow = [];
  const skipped = [];
  const filteredOut = [];
  const seenKeys = new Set();
  const includeMatcher = buildKeywordMatcher(settings.includeKeywords);
  const excludeMatcher = buildKeywordMatcher(settings.excludeKeywords);
  for (const item of parsed.items) {
    const mapped = feedItemToIntel({ item, source, config, timezone, settings });
    if (mapped.skip) {
      skipped.push({ title: String(item.title || '').slice(0, 120), reason: mapped.skip });
      continue;
    }
    if (includeMatcher.keywords.length > 0 || excludeMatcher.keywords.length > 0) {
      const titleText = String(item.title || '');
      const keywordText = settings.includeKeywordScope === 'all' ? `${titleText}\n${item.summary || ''}` : titleText;
      if (includeMatcher.keywords.length > 0 && includeMatcher.match(keywordText).length === 0) {
        filteredOut.push({ title: titleText.slice(0, 120), reason: '未命中 includeKeywords' });
        continue;
      }
      if (excludeMatcher.keywords.length > 0) {
        const hits = excludeMatcher.match(keywordText);
        if (hits.length > 0) {
          filteredOut.push({ title: titleText.slice(0, 120), reason: `命中 excludeKeywords：${hits.slice(0, 3).join('、')}` });
          continue;
        }
      }
    }
    const intel = mapped.intel;
    const key = intel.feed.canonicalUrl || canonicalTitleKey(intel.title) || intel.id;
    if (seenKeys.has(key)) {
      skipped.push({ title: intel.title.slice(0, 120), reason: 'feed 内重复条目（同一链接/标题）' });
      continue;
    }
    seenKeys.add(key);
    if (intel.publishedAt < fromDate || intel.publishedAt > issueDate) {
      outsideWindow.push({ title: intel.title.slice(0, 120), publishedAt: intel.publishedAt });
      continue;
    }
    inWindow.push({ item, intel });
  }

  inWindow.sort((a, b) =>
    String(b.intel.publishedAt).localeCompare(String(a.intel.publishedAt))
    || String(b.item.publishedAtRaw || '').localeCompare(String(a.item.publishedAtRaw || ''))
    || String(a.intel.id).localeCompare(String(b.intel.id)),
  );
  const selected = inWindow.slice(0, settings.maxItems).map((entry) => entry.intel);
  const cappedOut = inWindow.slice(settings.maxItems).map((entry) => ({ intelId: entry.intel.id, title: entry.intel.title, publishedAt: entry.intel.publishedAt }));

  const noteParts = [
    `feed 返回 ${parsed.items.length} 条（${parsed.format.toUpperCase()}${parsed.title ? `《${parsed.title}》` : ''}）`,
    `日期窗口 ${fromDate} 至 ${issueDate} 内 ${inWindow.length} 条`,
    `取最新 ${selected.length} 条进入情报列表${cappedOut.length ? `（其余 ${cappedOut.length} 条受上限 ${settings.maxItems} 限制未进入）` : ''}`,
    '均为单来源自动整理（single_source），未经人工编辑或论文精读',
  ];
  if (skipped.length > 0) noteParts.push(`跳过 ${skipped.length} 条（缺标题/链接/发布时间或 feed 内重复）`);
  if (filteredOut.length > 0) noteParts.push(`按关键词规则过滤 ${filteredOut.length} 条（includeKeywords / excludeKeywords）`);
  if (outsideWindow.length > 0) noteParts.push(`窗口外 ${outsideWindow.length} 条未纳入`);

  return {
    papers: [],
    intel: selected,
    status: 'success',
    details: {
      itemCount: selected.length,
      paperCount: 0,
      intelCount: selected.length,
      note: `${noteParts.join('；')}。方向归类由配置中的关键词规则自动完成，未做人工标注。`,
      fetched: parsed.items.length,
      inWindow: inWindow.length,
      selected: selected.length,
      skipped,
      filteredOut,
      cappedOut,
      window: { from: fromDate, to: issueDate, days: effectiveWindowDays },
      feed: {
        url: maskFeedUrl(res.url || settings.feedUrl),
        format: parsed.format,
        title: parsed.title || '',
        itemCount: parsed.items.length,
      },
      settings: {
        feedUrl: maskFeedUrl(settings.feedUrl),
        intelKind: settings.intelKind,
        defaultDirection: settings.defaultDirection,
        windowDays: effectiveWindowDays,
        maxItems: settings.maxItems,
        maxSummaryChars: settings.maxSummaryChars,
        includeKeywords: settings.includeKeywords,
        excludeKeywords: settings.excludeKeywords,
        includeKeywordScope: settings.includeKeywordScope,
      },
    },
  };
}
