import { addDays } from '../../lib/util.mjs';
import { isoToDateString } from './arxiv.mjs';
import {
  buildKeywordMatcher,
  canonicalFeedUrl,
  feedItemToIntel,
  maskFeedUrl,
  parseFeed,
} from './feeds.mjs';
import { HttpClient } from './http.mjs';

/**
 * 定向检索来源适配器：按配置的多组关键词查询 Google News RSS，聚合「具身智能 / 机器人重点公司」动态。
 *
 * 设计原则（与站点证据要求一致）：
 * 1) 查询组、关键词、排除词全部写在 config/config.json 的 source.queries / excludeKeywords 里，
 *    适配器只负责「检索 → 窗口过滤 → 去噪 → 解析原文链接 → 归类 → 如实标注」；
 * 2) Google News RSS 的条目链接是 news.google.com/rss/articles/... 聚合跳转链接：
 *    - 默认尝试解析为媒体原文链接（读取文章页 data-n-a-id / data-n-a-ts / data-n-a-sg 后调用
 *      Google 的 batchexecute 解码接口），解析成功后 sources[].url 与 canonicalUrl 为媒体原文地址，
 *      后续 intel-enrich 可正常抓取原文正文；
 *    - 解析失败时保留聚合链接并在 intel.feed 标记 skipArticleFetch=true，由 intel-enrich 跳过原文抓取，
 *      不把聚合页面当正文；
 * 3) 单组查询失败只记入 queryErrors（note 中写「部分查询失败：…」），全部查询失败才抛出异常；
 * 4) 每条情报仍为 single_source，只来自检索标题与发布媒体，未做人工编辑或论文精读。
 *
 * 环境变量：
 *   COMPANY_WATCH_API_BASE                   覆盖 Google News RSS 检索入口（测试/镜像）
 *   COMPANY_WATCH_DECODE_URL                 覆盖 batchexecute 解码入口
 *   COMPANY_WATCH_TIMEOUT_MS / COMPANY_WATCH_MAX_RETRIES / COMPANY_WATCH_RETRY_BASE_DELAY_MS
 */

const DEFAULT_API_BASE = 'https://news.google.com/rss/search';
const DEFAULT_DECODE_URL = 'https://news.google.com/_/DotsSplashUi/data/batchexecute';
const DEFAULT_LOCALE = { hl: 'zh-CN', gl: 'CN', ceid: 'CN:zh-Hans' };
// batchexecute 的 garturlreq 只接受 "US:en" 这类区域:语言组合（传 "zh-CN" 会返回错误码 3）
const DECODE_LOCALE = 'US:en';
const FEED_ACCEPT = 'application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5';
const HTML_ACCEPT = 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5';
const INTEL_KINDS = new Set(['progress', 'update', 'event']);

function numberOr(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function clampInt(value, fallback, min, max) {
  const n = Math.floor(numberOr(value, fallback));
  return Math.min(max, Math.max(min, Number.isFinite(n) ? n : fallback));
}

export function normalizeCompanyWatchQueries(queries) {
  const out = [];
  const seen = new Set();
  for (const [index, entry] of (Array.isArray(queries) ? queries : []).entries()) {
    const raw = typeof entry === 'string' ? { q: entry } : entry;
    if (!raw || typeof raw !== 'object') continue;
    const q = String(raw.q || raw.query || '').trim();
    if (!q) continue;
    let id = String(raw.id || `query-${index + 1}`).trim() || `query-${index + 1}`;
    if (seen.has(id)) id = `${id}-${index + 1}`;
    seen.add(id);
    const rawMax = numberOr(raw.maxItems, null);
    out.push({
      id,
      label: String(raw.label || id).trim() || id,
      q,
      hl: String(raw.hl || DEFAULT_LOCALE.hl).trim() || DEFAULT_LOCALE.hl,
      gl: String(raw.gl || DEFAULT_LOCALE.gl).trim() || DEFAULT_LOCALE.gl,
      ceid: String(raw.ceid || DEFAULT_LOCALE.ceid).trim() || DEFAULT_LOCALE.ceid,
      maxItems: rawMax !== null && rawMax >= 1 ? Math.min(20, Math.floor(rawMax)) : 0,
    });
  }
  return out;
}

export function resolveCompanyWatchSettings(source = {}, env = process.env) {
  const request = source.request || {};
  const rawKind = String(source.intelKind || '').trim();
  const intelKind = INTEL_KINDS.has(rawKind) ? rawKind : 'update';
  const rawWindow = numberOr(source.windowDays, null);
  const windowDays = rawWindow !== null && Number.isFinite(rawWindow) && rawWindow > 0 ? Math.min(30, Math.abs(rawWindow)) : null;
  const perQueryMaxItems = clampInt(request.perQueryMaxItems ?? source.perQueryMaxItems, 2, 1, 10);
  const queries = normalizeCompanyWatchQueries(source.queries).map((query) => ({
    ...query,
    maxItems: query.maxItems || perQueryMaxItems,
  }));
  return {
    apiBase: String((env && env.COMPANY_WATCH_API_BASE) || source.apiBase || DEFAULT_API_BASE).trim(),
    decodeUrl: String((env && env.COMPANY_WATCH_DECODE_URL) || source.decodeUrl || DEFAULT_DECODE_URL).trim(),
    intelKind,
    defaultDirection: String(source.defaultDirection || 'embodied-dynamics').trim() || 'embodied-dynamics',
    windowDays,
    maxItems: clampInt(source.maxItems, 8, 1, 50),
    perQueryMaxItems,
    queries,
    resolveLinks: source.resolveLinks !== false,
    excludeKeywords: Array.isArray(source.excludeKeywords) ? source.excludeKeywords : [],
    excludePublishers: Array.isArray(source.excludePublishers)
      ? source.excludePublishers.map((name) => String(name || '').trim()).filter(Boolean)
      : [],
    maxSummaryChars: Math.max(80, Math.min(4000, numberOr(source.maxSummaryChars, 300))),
    timeoutMs: Math.max(1000, numberOr(env?.COMPANY_WATCH_TIMEOUT_MS, numberOr(request.timeoutMs, 30000))),
    maxRetries: Math.max(0, numberOr(env?.COMPANY_WATCH_MAX_RETRIES, numberOr(request.maxRetries, 2))),
    retryBaseDelayMs: Math.max(0, numberOr(env?.COMPANY_WATCH_RETRY_BASE_DELAY_MS, numberOr(request.retryBaseDelayMs, 1000))),
    userAgent: (env && env.COMPANY_WATCH_USER_AGENT) || request.userAgent || 'Mozilla/5.0 (compatible; research-radar/1.0; company news search)',
    linkTimeoutMs: Math.max(1000, numberOr(request.linkTimeoutMs, 20000)),
    linkConcurrency: clampInt(request.linkConcurrency, 4, 1, 8),
  };
}

export function buildCompanyWatchUrl(apiBase, query) {
  const base = String(apiBase || DEFAULT_API_BASE).trim();
  const params = [
    `q=${encodeURIComponent(query.q)}`,
    `hl=${encodeURIComponent(query.hl || DEFAULT_LOCALE.hl)}`,
    `gl=${encodeURIComponent(query.gl || DEFAULT_LOCALE.gl)}`,
    `ceid=${encodeURIComponent(query.ceid || DEFAULT_LOCALE.ceid)}`,
  ];
  return `${base}${base.includes('?') ? '&' : '?'}${params.join('&')}`;
}

export function parseGoogleNewsArticlePage(html) {
  const text = String(html || '');
  return {
    id: /data-n-a-id="([^"]+)"/.exec(text)?.[1] || '',
    ts: /data-n-a-ts="([^"]+)"/.exec(text)?.[1] || '',
    sg: /data-n-a-sg="([^"]+)"/.exec(text)?.[1] || '',
  };
}

export function buildGoogleNewsDecodeBody({ id, ts, sg }) {
  const inner = [
    'garturlreq',
    [
      ['X', 'X', ['X', 'X'], null, null, 1, 1, DECODE_LOCALE, null, 1, null, null, null, null, null, 0, 1],
      'X', 'X', 1, [1, 1, 1], 1, 1, null, 0, 0, null, 0,
    ],
    id,
    Number(ts),
    sg,
  ];
  return `f.req=${encodeURIComponent(JSON.stringify([[['Fbv4je', JSON.stringify(inner)]]]))}`;
}

export function parseGoogleNewsDecodeResponse(text) {
  const raw = String(text || '');
  const index = raw.indexOf('garturlres');
  if (index < 0) return '';
  const match = /"(https?:\/\/[^"]+)"/.exec(raw.slice(index));
  if (!match) return '';
  let url = match[1];
  // 解码接口返回的 JSON 里 URL 可能被多层转义（\\u003d 等），逐层还原并去掉尾部残留的反斜杠
  for (let depth = 0; depth < 3; depth += 1) {
    url = url
      .replace(/\\+u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
      .replace(/\\+\//g, '/');
  }
  url = url.replace(/\\+$/, '').trim();
  return /^https?:\/\//i.test(url) ? url : '';
}

/**
 * 把 Google News 聚合链接（news.google.com/rss/articles/...）解析为媒体原文链接。
 * 任一步失败都返回 { ok: false, error }，由调用方保留聚合链接并跳过原文抓取。
 */
export async function resolveGoogleNewsLink({ client, url, decodeUrl, timeoutMs = 20000, maxBytes = 2 * 1024 * 1024 } = {}) {
  if (!/news\.google\.com\/rss\/articles/i.test(String(url || ''))) {
    return { ok: false, error: '不是 Google News 聚合链接' };
  }
  try {
    const page = await client.request(url, { accept: HTML_ACCEPT, timeoutMs, maxBytes, maxRetries: 0 });
    const parsed = parseGoogleNewsArticlePage(page.text());
    if (!parsed.id || !parsed.ts || !parsed.sg) {
      return { ok: false, error: '文章页缺少解码参数（data-n-a-id / data-n-a-ts / data-n-a-sg）' };
    }
    const body = buildGoogleNewsDecodeBody(parsed);
    const res = await client.request(decodeUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      accept: '*/*',
      body,
      timeoutMs,
      maxBytes: 65536,
      maxRetries: 0,
    });
    const resolved = parseGoogleNewsDecodeResponse(res.text());
    if (!resolved) return { ok: false, error: '解码接口未返回原文链接' };
    return { ok: true, url: resolved };
  } catch (error) {
    return { ok: false, error: String(error?.message || error) };
  }
}

function cleanGoogleNewsTitle(title, sourceName) {
  const raw = String(title || '').trim();
  const publisher = String(sourceName || '').trim();
  if (publisher) {
    const suffix = ` - ${publisher}`;
    if (raw.toLowerCase().endsWith(suffix.toLowerCase())) {
      const base = raw.slice(0, raw.length - suffix.length).trim();
      if (base) return { title: `${base}（${publisher}）`, publisher };
    }
  }
  return { title: raw, publisher };
}

async function mapLimit(list, limit, mapper) {
  const results = new Array(list.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(Math.max(1, limit), list.length || 1) }, async () => {
    for (;;) {
      const index = next;
      next += 1;
      if (index >= list.length) return;
      results[index] = await mapper(list[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}

/**
 * 运行一个定向检索来源适配器。
 * 返回 { papers: [], intel, status: 'success', details }；全部查询失败时抛出异常。
 */
export async function collectCompanyWatchSource({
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
  const settings = resolveCompanyWatchSettings(source, env);
  if (settings.queries.length === 0) {
    throw new Error(`来源 ${source.id} 未配置 queries（Google News 定向检索查询组）`);
  }
  const client = http || new HttpClient({
    timeoutMs: settings.timeoutMs,
    maxRetries: settings.maxRetries,
    retryBaseDelayMs: settings.retryBaseDelayMs,
    userAgent: settings.userAgent,
    ...(sleepImpl ? { sleepImpl } : {}),
    ...(fetchImpl ? { fetchImpl } : {}),
  });
  const effectiveWindowDays = settings.windowDays ?? Math.abs(windowDays);
  const fromDate = addDays(issueDate, -effectiveWindowDays);
  const excludeMatcher = buildKeywordMatcher(settings.excludeKeywords);

  const queriesOut = [];
  const queryErrors = [];
  const skipped = [];
  const filteredOut = [];
  const seenKeys = new Set();
  const selectedEntries = [];
  let fetchedTotal = 0;
  let inWindowTotal = 0;

  for (const query of settings.queries) {
    const url = buildCompanyWatchUrl(settings.apiBase, query);
    const record = {
      id: query.id,
      label: query.label,
      query: query.q,
      status: 'success',
      returned: 0,
      inWindow: 0,
      filtered: 0,
      selected: 0,
      error: null,
    };
    let parsed;
    try {
      const res = await client.request(url, { accept: FEED_ACCEPT, maxBytes: 4 * 1024 * 1024 });
      parsed = parseFeed(res.text());
    } catch (error) {
      record.status = 'failed';
      record.error = String(error?.message || error);
      queryErrors.push({ id: query.id, label: query.label, error: record.error });
      queriesOut.push(record);
      continue;
    }
    record.returned = parsed.items.length;
    fetchedTotal += parsed.items.length;

    const inWindowItems = [];
    for (const item of parsed.items) {
      const title = String(item.title || '').trim();
      if (!title) {
        skipped.push({ queryId: query.id, title: '', reason: '缺少标题' });
        continue;
      }
      if (!/^https?:\/\//i.test(String(item.link || ''))) {
        skipped.push({ queryId: query.id, title: title.slice(0, 120), reason: '缺少 http(s) 链接' });
        continue;
      }
      const date = isoToDateString(item.publishedAtRaw, timezone);
      if (!date) {
        skipped.push({ queryId: query.id, title: title.slice(0, 120), reason: `发布时间缺失或无法解析（${item.publishedAtRaw || '空'}）` });
        continue;
      }
      if (date < fromDate || date > issueDate) continue;
      record.inWindow += 1;
      inWindowTotal += 1;
      const publisherName = String(item.sourceName || '').trim();
      if (settings.excludePublishers.length > 0 && publisherName && settings.excludePublishers.some((name) => publisherName.includes(name))) {
        record.filtered += 1;
        filteredOut.push({ queryId: query.id, title: title.slice(0, 120), reason: `命中 excludePublishers：${publisherName}` });
        continue;
      }
      if (excludeMatcher.keywords.length > 0) {
        const hits = excludeMatcher.match(`${title}\n${item.summary || ''}`);
        if (hits.length > 0) {
          record.filtered += 1;
          filteredOut.push({ queryId: query.id, title: title.slice(0, 120), reason: `命中 excludeKeywords：${hits.slice(0, 3).join('、')}` });
          continue;
        }
      }
      inWindowItems.push(item);
    }
    // 保留 Google News 的检索相关性顺序（不再按时间重排）：日期窗口已过滤，
    // 窗口内按相关性取前 query.maxItems 条，重点报道不会被"最新但边缘"的条目挤掉。
    const picked = [];
    for (const item of inWindowItems) {
      if (picked.length >= query.maxItems) break;
      const key = canonicalFeedUrl(item.link);
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      picked.push(item);
    }

    const resolvedItems = await mapLimit(picked, settings.resolveLinks ? settings.linkConcurrency : 1, async (item) => {
      if (!settings.resolveLinks) return { item, resolvedUrl: '', resolveError: 'resolveLinks=false' };
      const resolved = await resolveGoogleNewsLink({
        client,
        url: item.link,
        decodeUrl: settings.decodeUrl,
        timeoutMs: settings.linkTimeoutMs,
      });
      return { item, resolvedUrl: resolved.ok ? resolved.url : '', resolveError: resolved.ok ? '' : resolved.error };
    });

    for (const { item, resolvedUrl } of resolvedItems) {
      const cleaned = cleanGoogleNewsTitle(item.title, item.sourceName);
      const link = resolvedUrl || item.link;
      const mapped = feedItemToIntel({
        item: { ...item, title: cleaned.title, link },
        source,
        config,
        timezone,
        settings: { ...settings, feedUrl: url },
      });
      if (mapped.skip) {
        skipped.push({ queryId: query.id, title: cleaned.title.slice(0, 120), reason: mapped.skip });
        continue;
      }
      const intel = mapped.intel;
      intel.feed = {
        ...intel.feed,
        queryId: query.id,
        queryLabel: query.label,
        publisher: cleaned.publisher || '',
        aggregatedUrl: canonicalFeedUrl(item.link),
        ...(resolvedUrl
          ? { resolvedFromAggregator: true }
          : {
              skipArticleFetch: true,
              skipArticleFetchReason: 'Google News 聚合链接未解析到原始文章地址，未抓取原文（仅使用检索标题与发布媒体）',
            }),
      };
      selectedEntries.push({ intel, queryId: query.id });
      record.selected += 1;
    }
    queriesOut.push(record);
  }

  if (queriesOut.length > 0 && queriesOut.every((entry) => entry.status !== 'success')) {
    const reasons = queryErrors.map((entry) => `${entry.label}：${entry.error}`).join('；');
    throw new Error(`来源 ${source.id} 的 Google News 定向检索全部查询失败：${reasons}`);
  }

  const selected = selectedEntries.slice(0, settings.maxItems).map((entry) => entry.intel);
  const cappedOut = selectedEntries.slice(settings.maxItems).map((entry) => ({
    intelId: entry.intel.id,
    title: entry.intel.title,
    publishedAt: entry.intel.publishedAt,
    queryId: entry.queryId,
  }));
  const resolvedCount = selected.filter((item) => item.feed?.resolvedFromAggregator).length;

  const noteParts = [
    `Google News RSS 定向检索 ${settings.queries.length} 组查询（成功 ${queriesOut.filter((entry) => entry.status === 'success').length} 组）：返回 ${fetchedTotal} 条`,
    `日期窗口 ${fromDate} 至 ${issueDate} 内 ${inWindowTotal} 条`,
    excludeMatcher.keywords.length > 0 ? `按 excludeKeywords 过滤 ${filteredOut.length} 条行情/无关噪音` : '',
    `每组按 Google News 检索相关性顺序取窗口内前若干条、跨组按链接去重后取 ${selected.length} 条进入情报列表${cappedOut.length ? `（其余 ${cappedOut.length} 条受上限 ${settings.maxItems} 限制未进入）` : ''}`,
    `其中 ${resolvedCount} 条已解析为媒体原文链接、${selected.length - resolvedCount} 条保留 Google News 聚合链接（未解析到原文地址，不抓取正文）`,
    '均为单来源自动整理（single_source），未经人工编辑或论文精读',
  ].filter(Boolean);
  if (skipped.length > 0) noteParts.push(`跳过 ${skipped.length} 条（缺标题/链接/发布时间）`);
  if (queryErrors.length > 0) noteParts.push(`部分查询失败：${queryErrors.map((entry) => `${entry.label}（${entry.error}）`).join('；')}`);

  return {
    papers: [],
    intel: selected,
    status: 'success',
    details: {
      itemCount: selected.length,
      paperCount: 0,
      intelCount: selected.length,
      note: `${noteParts.join('；')}。方向归类由配置中的关键词规则自动完成，未做人工标注。`,
      fetched: fetchedTotal,
      inWindow: inWindowTotal,
      selected: selected.length,
      resolvedLinks: resolvedCount,
      skipped,
      filteredOut,
      cappedOut,
      queryErrors,
      queries: queriesOut,
      window: { from: fromDate, to: issueDate, days: effectiveWindowDays },
      settings: {
        apiBase: maskFeedUrl(settings.apiBase),
        intelKind: settings.intelKind,
        defaultDirection: settings.defaultDirection,
        windowDays: effectiveWindowDays,
        maxItems: settings.maxItems,
        maxSummaryChars: settings.maxSummaryChars,
        resolveLinks: settings.resolveLinks,
        queries: settings.queries.map((query) => ({ id: query.id, label: query.label, query: query.q, maxItems: query.maxItems })),
      },
    },
  };
}
