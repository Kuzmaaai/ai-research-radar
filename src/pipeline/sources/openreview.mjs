import { addDays, shortHash } from '../../lib/util.mjs';
import { classifyArxivPaper } from './arxiv.mjs';
import { HttpClient } from './http.mjs';
import { resolveClassification, truncateText } from './feeds.mjs';
import { matchWatchlist } from '../watchlist.mjs';

/**
 * 真实会议情报来源适配器：OpenReview 公共检索接口（api2.openreview.net/notes/search）。
 *
 * 设计原则（与站点的证据要求一致）：
 * 1) 只做「抓取 → 按更新时间落入窗口 → 方向归类 → 如实标注」，不冒充论文精读或评审结论；
 * 2) OpenReview 的 notes 查询接口（/notes?invitation=...）与 PDF/全文下载在本环境会被
 *    ChallengeRequiredError 拦截（403），只有 /notes/search?term=... 可用，且检索结果只有
 *    标题、摘要、会议、关键词与时间等元数据（通常没有作者字段、没有全文）；
 *    因此本适配器只产出情报条目（kind=progress/update），不产出需要全文的论文候选；
 * 3) whatHappened 只来自标题、摘要与记录时间；摘要缺失时明确写「未附带摘要正文」，不补写；
 * 4) whyItMatters 只说明方向归类依据（命中的关键词），并明确「只是会议投稿/更新记录，
 *    不代表录用或同行评审结论」；
 * 5) evidenceNote 如实写 single_source 与元数据来源；
 * 6) 同一个 note / forum 在多个会议 term 重复出现时按 forum 去重（保留更新时间最新的一条）；
 * 7) 单个 term 请求失败时记录在 details 中；全部 term 失败时抛异常，由调用方记为 failed；
 * 8) 来源名按会议 term（或记录自带的 venue）标注成具体会议（如「ICLR 2027（OpenReview）」），
 *    方便读者在情报列表里一眼看出这条记录来自哪个会议。
 *
 * 环境变量：
 *   OPENREVIEW_API_URL              覆盖 source.apiUrl（默认 https://api2.openreview.net）
 *   OPENREVIEW_VENUE_TERMS          逗号分隔的会议 term 列表，覆盖 source.venueTerms
 *   OPENREVIEW_TIMEOUT_MS / OPENREVIEW_MAX_RETRIES / OPENREVIEW_RETRY_BASE_DELAY_MS  HTTP 行为
 *   OPENREVIEW_MAX_BYTES            响应大小上限（默认 8MB）
 *   OPENREVIEW_USER_AGENT           User-Agent
 */

const INTEL_KINDS = new Set(['progress', 'update', 'event']);
const OPENREVIEW_FORUM_URL = 'https://openreview.net/forum?id=';

// OpenReview 会议 term 的主机名/路径别名 → 会议简称（如 ICLR.cc/2027/Conference → ICLR 2027）
const CONFERENCE_ALIASES = [
  { pattern: /iclr/i, label: 'ICLR' },
  { pattern: /icml/i, label: 'ICML' },
  { pattern: /neurips|nips/i, label: 'NeurIPS' },
  { pattern: /robot-learning|corl/i, label: 'CoRL' },
  { pattern: /cvpr/i, label: 'CVPR' },
  { pattern: /iccv/i, label: 'ICCV' },
  { pattern: /eccv/i, label: 'ECCV' },
  { pattern: /aaai/i, label: 'AAAI' },
  { pattern: /ijcai/i, label: 'IJCAI' },
  { pattern: /icra/i, label: 'ICRA' },
  { pattern: /iros/i, label: 'IROS' },
];

/**
 * 从 OpenReview 会议 term / venueId 提取会议标签（如 "ICLR.cc/2027/Conference" → "ICLR 2027"）。
 * 识别不出会议简称时返回空字符串。
 */
export function conferenceLabelFromTerm(term) {
  const raw = String(term || '').trim();
  if (!raw) return '';
  const yearMatch = /(?:^|\/)(20\d{2})(?:\/|$)/.exec(raw);
  const year = yearMatch ? yearMatch[1] : '';
  const alias = CONFERENCE_ALIASES.find((entry) => entry.pattern.test(raw));
  if (!alias) return '';
  return year ? `${alias.label} ${year}` : alias.label;
}

const CONFERENCE_SHORT_LABELS = {
  iclr: 'ICLR',
  icml: 'ICML',
  neurips: 'NeurIPS',
  nips: 'NeurIPS',
  corl: 'CoRL',
  cvpr: 'CVPR',
  iccv: 'ICCV',
  eccv: 'ECCV',
  aaai: 'AAAI',
  ijcai: 'IJCAI',
  icra: 'ICRA',
  iros: 'IROS',
};

/**
 * 从 OpenReview 记录自带的 venue 文案提取会议标签（如 "ICML 2026 spotlight" → "ICML 2026"）。
 */
export function conferenceLabelFromVenue(venue) {
  const raw = String(venue || '').trim();
  if (!raw) return '';
  const match = /\b(iclr|icml|neurips|nips|corl|cvpr|iccv|eccv|aaai|ijcai|icra|iros)\b(?:\s*['’]?(\d{2,4}))?/i.exec(raw);
  if (!match) return '';
  const label = CONFERENCE_SHORT_LABELS[match[1].toLowerCase()];
  if (!label) return '';
  if (!match[2]) return label;
  const year = match[2].length === 2 ? `20${match[2]}` : match[2];
  return `${label} ${year}`;
}

/**
 * 解析一条 OpenReview 记录对应的会议标签：term → venueId → venue 文案，逐级回退。
 */
export function resolveOpenReviewConference({ term, venueId, venue } = {}) {
  return (
    conferenceLabelFromTerm(term) ||
    conferenceLabelFromTerm(venueId) ||
    conferenceLabelFromVenue(venue) ||
    ''
  );
}

function numberOr(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function envNumber(env, key, fallback) {
  return numberOr(env?.[key], fallback);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function epochMsToDateString(ms, timeZone = 'Asia/Shanghai') {
  const value = Number(ms);
  if (!Number.isFinite(value) || value <= 0) return null;
  try {
    const dtf = new Intl.DateTimeFormat('en-US', {
      timeZone: timeZone || 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const map = Object.fromEntries(dtf.formatToParts(new Date(value)).map((part) => [part.type, part.value]));
    if (!map.year || !map.month || !map.day) return null;
    return `${map.year}-${map.month}-${map.day}`;
  } catch {
    return new Date(value).toISOString().slice(0, 10);
  }
}

function timestampOf(value) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null;
  if (typeof value === 'string') {
    const asNumber = Number(value);
    if (Number.isFinite(asNumber) && asNumber > 0) return asNumber;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }
  if (typeof value === 'object') {
    if (Object.hasOwn(value, 'value')) return timestampOf(value.value);
    if (Object.hasOwn(value, 'seconds')) {
      const seconds = Number(value.seconds);
      return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : null;
    }
  }
  return null;
}

/** OpenReview API v2 的 content 字段通常是 { value: ... }，也兼容纯字符串/数组 */
function contentValue(content, key) {
  if (!content || typeof content !== 'object') return '';
  const raw = content[key];
  if (raw === undefined || raw === null) return '';
  let value = raw;
  if (typeof raw === 'object' && !Array.isArray(raw) && Object.hasOwn(raw, 'value')) value = raw.value;
  if (Array.isArray(value)) {
    return value
      .map((entry) => {
        if (typeof entry === 'string') return entry;
        if (entry && typeof entry === 'object' && Object.hasOwn(entry, 'value')) return String(entry.value ?? '');
        return '';
      })
      .filter(Boolean)
      .join(', ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  if (typeof value === 'string') return value.replace(/\s+/g, ' ').trim();
  if (typeof value === 'number') return String(value);
  return '';
}

function contentList(content, key) {
  if (!content || typeof content !== 'object') return [];
  const raw = content[key];
  if (raw === undefined || raw === null) return [];
  let value = raw;
  if (typeof raw === 'object' && !Array.isArray(raw) && Object.hasOwn(raw, 'value')) value = raw.value;
  if (Array.isArray(value)) {
    return value
      .map((entry) => {
        if (typeof entry === 'string') return entry.trim();
        if (entry && typeof entry === 'object' && Object.hasOwn(entry, 'value')) return String(entry.value ?? '').trim();
        return '';
      })
      .filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(/[,;，；]/)
      .map((entry) => entry.trim())
      .filter(Boolean);
  }
  return [];
}

export function resolveOpenReviewSettings(source = {}, env = process.env) {
  const request = source.request || {};
  const rawTerms = Array.isArray(source.venueTerms)
    ? source.venueTerms
    : source.venueTerm
      ? [source.venueTerm]
      : [];
  const envTerms = typeof env?.OPENREVIEW_VENUE_TERMS === 'string'
    ? env.OPENREVIEW_VENUE_TERMS.split(',').map((entry) => entry.trim()).filter(Boolean)
    : [];
  const venueTerms = [...new Set((envTerms.length > 0 ? envTerms : rawTerms).map((entry) => String(entry || '').trim()).filter(Boolean))];
  const rawKind = String(source.intelKind || '').trim();
  const rawWindow = numberOr(source.windowDays, null);
  const windowDays = rawWindow !== null && Number.isFinite(rawWindow) && rawWindow > 0 ? Math.min(30, Math.abs(rawWindow)) : null;
  const baseUrl = String((env && env.OPENREVIEW_API_URL) || source.apiUrl || 'https://api2.openreview.net')
    .trim()
    .replace(/\/+$/, '');
  return {
    baseUrl,
    venueTerms,
    searchLimit: clamp(Math.round(numberOr(source.searchLimit, 500)), 1, 1000),
    maxItems: clamp(Math.round(numberOr(source.maxItems, 6)), 1, 50),
    maxSummaryChars: clamp(Math.round(numberOr(source.maxSummaryChars, 500)), 80, 4000),
    intelKind: INTEL_KINDS.has(rawKind) ? rawKind : 'progress',
    defaultDirection: String(source.defaultDirection || 'ai-dynamics').trim() || 'ai-dynamics',
    requireDirectionMatch: source.requireDirectionMatch !== false,
    windowDays,
    timeoutMs: Math.max(1000, envNumber(env, 'OPENREVIEW_TIMEOUT_MS', numberOr(request.timeoutMs, 25000))),
    maxRetries: Math.max(0, envNumber(env, 'OPENREVIEW_MAX_RETRIES', numberOr(request.maxRetries, 2))),
    retryBaseDelayMs: Math.max(0, envNumber(env, 'OPENREVIEW_RETRY_BASE_DELAY_MS', numberOr(request.retryBaseDelayMs, 800))),
    maxBytes: Math.max(65536, envNumber(env, 'OPENREVIEW_MAX_BYTES', numberOr(request.maxBytes, 8 * 1024 * 1024))),
    userAgent: (env && env.OPENREVIEW_USER_AGENT) || request.userAgent || 'Mozilla/5.0 (compatible; research-radar/1.0; daily research tracker; OpenReview notes search)',
  };
}

/**
 * 解析 /notes/search 响应：返回 { notes, totalCount }（notes 为已归一化的记录，跳过缺 id/标题的无效记录）。
 */
export function parseOpenReviewSearch(payload, { term = '' } = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('OpenReview 响应不是 JSON 对象');
  }
  if (!Array.isArray(payload.notes)) {
    throw new Error('OpenReview 响应缺少 notes 数组');
  }
  const notes = [];
  for (const raw of payload.notes) {
    if (!raw || typeof raw !== 'object') continue;
    const id = String(raw.id || raw.forum || '').trim();
    if (!id) continue;
    const content = raw.content && typeof raw.content === 'object' ? raw.content : {};
    const title = contentValue(content, 'title') || contentValue(content, 'TLDR');
    if (!title) continue;
    const forum = String(raw.forum || id).trim();
    const forumUrl = `${OPENREVIEW_FORUM_URL}${encodeURIComponent(forum)}`;
    const updatedMs =
      timestampOf(raw.mdate) ??
      timestampOf(raw.tmdate) ??
      timestampOf(raw.tcdate) ??
      timestampOf(raw.cdate) ??
      timestampOf(raw.odate) ??
      timestampOf(raw.pdate);
    const createdMs = timestampOf(raw.cdate) ?? timestampOf(raw.tcdate) ?? timestampOf(raw.pdate);
    notes.push({
      id,
      forum,
      forumUrl,
      title,
      abstract: contentValue(content, 'abstract'),
      tldr: contentValue(content, 'TLDR') || contentValue(content, 'tldr'),
      venue: contentValue(content, 'venue'),
      venueId: contentValue(content, 'venueid'),
      keywords: contentList(content, 'keywords'),
      primaryArea: contentValue(content, 'primary_area'),
      updatedMs,
      createdMs,
      term,
    });
  }
  const totalCount = Number.isFinite(Number(payload.count)) ? Number(payload.count) : null;
  return { notes, totalCount };
}

function directionLabel(config, id) {
  const map = config?.directionById;
  if (map && typeof map.get === 'function') return map.get(id)?.name || id;
  const found = (config?.directions || []).find((direction) => direction.id === id);
  return found?.name || id;
}

function buildWhyItMatters({ classification, config, sourceName, defaultDirection, venue, term }) {
  const label = directionLabel(config, classification.primaryDirection);
  const matched = (classification.matchedKeywords || []).slice(0, 6);
  const where = venue || term || 'OpenReview 会议记录';
  if (classification.method === 'keyword-rules' && matched.length > 0) {
    return `关键词规则将其归入「${label}」（命中：${matched.join('、')}）；这只是 OpenReview 上「${where}」的投稿/更新记录（仅标题与摘要元数据，来源：${sourceName}），不代表录用或同行评审结论，实际影响需打开 OpenReview 页面阅读原文判断。`;
  }
  return `标题与摘要未命中方向关键词，按来源默认方向归入「${label}」（默认方向：${directionLabel(config, defaultDirection)}）；这只是 OpenReview 上「${where}」的投稿/更新记录（来源：${sourceName}），不代表录用或同行评审结论，是否与本站方向实质相关需人工复核。`;
}

function buildOpenReviewEvidenceNote({ sourceName, publishedAt, rawUpdatedAt, timezone }) {
  return `仅来自 ${sourceName} 的会议公共检索记录单来源（single_source），尚未经其他来源交叉核实；本条目由 OpenReview 返回的标题、摘要与更新时间等元数据自动整理，未做人工编辑或论文精读，也不代表录用或同行评审结论（PDF/全文需挑战验证，本站未抓取全文）。时间以 OpenReview 记录更新时间为准（${rawUpdatedAt || publishedAt}），按 ${timezone} 归入 ${publishedAt}。`;
}

/**
 * 把一条 OpenReview 记录映射为情报对象；不满足条件时返回 { skip: '原因' }。
 */
export function openReviewNoteToIntel({ note, source, config, timezone = 'Asia/Shanghai', settings }) {
  if (!note || !note.title) return { skip: '缺少标题' };
  if (!/^https?:\/\//i.test(note.forumUrl || '')) return { skip: '缺少 forum 链接' };
  const publishedAt = epochMsToDateString(note.updatedMs, timezone);
  if (!publishedAt) return { skip: '记录更新时间缺失或无法解析' };

  const abstract = note.abstract || note.tldr || '';
  const classification = classifyArxivPaper({
    title: note.title,
    abstract: [abstract, (note.keywords || []).join(' ')].filter(Boolean).join(' '),
    categories: [],
    primaryCategory: '',
    queryDirection: settings.defaultDirection,
    source: { classification: resolveClassification(source, config) },
    config,
  });
  const matchedKeywords = classification.matchedKeywords || [];
  if (settings.requireDirectionMatch && matchedKeywords.length === 0) {
    return { skip: '未命中方向关键词' };
  }

  const summary = truncateText(abstract, settings.maxSummaryChars);
  const watchlistGroups = matchWatchlist({
    text: `${note.title}\n${abstract}\n${(note.keywords || []).join(' ')}`,
    config,
  });
  const id = `intel-${source.id}-${shortHash(note.forumUrl, 10)}`;
  const rawUpdatedAt = new Date(note.updatedMs).toISOString();
  const venue = note.venue || note.venueId || note.term || 'OpenReview';
  const conference = resolveOpenReviewConference({ term: note.term, venueId: note.venueId, venue });
  const baseName = source.name || source.id;
  // 能识别出会议时把来源名标注成具体会议（如「ICLR 2027（OpenReview）」），否则回退来源配置名
  const sourceName = conference ? `${conference}（OpenReview）` : baseName;
  const whatHappened = summary
    ? `OpenReview 会议记录更新（${venue}）：《${note.title}》。摘要：${summary}`
    : `OpenReview 会议记录更新（${venue}）：《${note.title}》。该记录未附带摘要正文，需打开 OpenReview forum 页面查看。`;
  const sourceRef = {
    sourceId: source.id,
    name: sourceName,
    url: note.forumUrl,
    publishedAt,
  };
  return {
    intel: {
      id,
      kind: settings.intelKind,
      title: note.title,
      directionIds: classification.directionIds,
      primaryDirection: classification.primaryDirection,
      publishedAt,
      importance: 'medium',
      verification: 'single_source',
      whatHappened,
      whyItMatters: buildWhyItMatters({
        classification,
        config,
        sourceName,
        defaultDirection: settings.defaultDirection,
        venue,
        term: note.term,
      }),
      evidenceNote: buildOpenReviewEvidenceNote({
        sourceName,
        publishedAt,
        rawUpdatedAt,
        timezone,
      }),
      sources: [sourceRef],
      openReview: {
        noteId: note.id,
        forum: note.forum,
        forumUrl: note.forumUrl,
        venue,
        venueId: note.venueId || '',
        conference,
        keywords: (note.keywords || []).slice(0, 12),
        primaryArea: note.primaryArea || '',
        updatedAt: rawUpdatedAt,
        createdAt: Number.isFinite(note.createdMs) ? new Date(note.createdMs).toISOString() : null,
        term: note.term || '',
        timezone,
      },
      classification: {
        method: classification.method,
        scores: classification.scores,
        matchedKeywords,
      },
      ...(watchlistGroups.length > 0 ? { watchlist: { groups: watchlistGroups } } : {}),
    },
  };
}

/**
 * 运行 OpenReview 来源适配器。
 * 返回 { papers: [], intel, status: 'success', details }；全部 term 请求失败时抛异常。
 */
export async function collectOpenReviewSource({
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
  const settings = resolveOpenReviewSettings(source, env);
  if (settings.venueTerms.length === 0) {
    throw new Error(`来源 ${source.id} 未配置 venueTerms（可用环境变量 OPENREVIEW_VENUE_TERMS 指定，逗号分隔）`);
  }
  const client =
    http ||
    new HttpClient({
      timeoutMs: settings.timeoutMs,
      maxRetries: settings.maxRetries,
      retryBaseDelayMs: settings.retryBaseDelayMs,
      userAgent: settings.userAgent,
      ...(sleepImpl ? { sleepImpl } : {}),
      ...(fetchImpl ? { fetchImpl } : {}),
    });
  const effectiveWindowDays = settings.windowDays ?? Math.abs(windowDays);
  const fromDate = addDays(issueDate, -effectiveWindowDays);

  const termStats = [];
  const failedTerms = [];
  const notesByForum = new Map();
  let fetched = 0;

  for (const term of settings.venueTerms) {
    const url = `${settings.baseUrl}/notes/search?term=${encodeURIComponent(term)}&limit=${settings.searchLimit}`;
    try {
      const res = await client.request(url, { accept: 'application/json', maxBytes: settings.maxBytes });
      let payload;
      try {
        payload = JSON.parse(res.text());
      } catch {
        throw new Error(
          `OpenReview 返回的不是 JSON（HTTP ${res.status}，Content-Type ${res.contentType || '未提供'}），可能被挑战验证或限流拦截（term=${term}）`,
        );
      }
      const parsed = parseOpenReviewSearch(payload, { term });
      fetched += parsed.notes.length;
      termStats.push({
        term,
        fetched: parsed.notes.length,
        totalCount: parsed.totalCount,
        status: 'success',
      });
      for (const note of parsed.notes) {
        const key = note.forum || note.id;
        const existing = notesByForum.get(key);
        // 同一 forum 只保留更新时间最新的一条（多个 term 命中同一记录时不重复产出）
        if (!existing || (note.updatedMs || 0) > (existing.updatedMs || 0)) {
          notesByForum.set(key, note);
        }
      }
    } catch (error) {
      const message = error?.message || String(error);
      failedTerms.push({ term, error: message });
      termStats.push({ term, fetched: 0, status: 'failed', error: message });
    }
  }

  if (termStats.every((stat) => stat.status !== 'success')) {
    const reason = failedTerms.map((entry) => `${entry.term}：${entry.error}`).join('；');
    throw new Error(`OpenReview 全部会议 term 请求失败：${reason}`);
  }

  const uniqueNotes = [...notesByForum.values()];
  const skippedCounts = {};
  const addSkip = (reason) => {
    skippedCounts[reason] = (skippedCounts[reason] || 0) + 1;
  };
  let outsideWindow = 0;
  const inWindow = [];
  for (const note of uniqueNotes) {
    const mapped = openReviewNoteToIntel({ note, source, config, timezone, settings });
    if (mapped.skip) {
      addSkip(mapped.skip);
      continue;
    }
    const intel = mapped.intel;
    if (intel.publishedAt < fromDate || intel.publishedAt > issueDate) {
      outsideWindow += 1;
      continue;
    }
    inWindow.push({ note, intel });
  }

  inWindow.sort(
    (a, b) =>
      String(b.intel.publishedAt).localeCompare(String(a.intel.publishedAt)) ||
      (b.note.updatedMs || 0) - (a.note.updatedMs || 0) ||
      String(a.intel.id).localeCompare(String(b.intel.id)),
  );
  const selected = inWindow.slice(0, settings.maxItems).map((entry) => entry.intel);
  const cappedOut = inWindow
    .slice(settings.maxItems)
    .map((entry) => ({ intelId: entry.intel.id, title: entry.intel.title, publishedAt: entry.intel.publishedAt }));

  const noteParts = [
    `OpenReview 检索 ${termStats.filter((stat) => stat.status === 'success').length}/${termStats.length} 个会议 term 返回 ${fetched} 条记录（按 forum 去重后 ${uniqueNotes.length} 条）`,
    `日期窗口 ${fromDate} 至 ${issueDate} 内 ${inWindow.length} 条（未命中方向关键词等跳过 ${Object.values(skippedCounts).reduce((sum, n) => sum + n, 0)} 条，窗口外 ${outsideWindow} 条未纳入）`,
    `取最新 ${selected.length} 条进入情报列表${cappedOut.length ? `（其余 ${cappedOut.length} 条受上限 ${settings.maxItems} 限制未进入）` : ''}`,
    '仅含标题、摘要与更新时间等会议元数据，均为单来源自动整理（single_source），不代表录用或同行评审结论，未抓取全文',
  ];
  if (failedTerms.length > 0) noteParts.push(`${failedTerms.length} 个 term 请求失败（${failedTerms.map((entry) => entry.term).join('、')}）`);

  let baseLabel = settings.baseUrl;
  try {
    const parsedBase = new URL(settings.baseUrl);
    baseLabel = `${parsedBase.origin}${parsedBase.pathname.replace(/\/+$/, '')}`;
  } catch {
    /* 保留原值 */
  }

  return {
    papers: [],
    intel: selected,
    status: 'success',
    details: {
      itemCount: selected.length,
      paperCount: 0,
      intelCount: selected.length,
      note: `${noteParts.join('；')}。方向归类由配置中的关键词规则自动完成，未做人工标注。`,
      fetched,
      uniqueNotes: uniqueNotes.length,
      inWindow: inWindow.length,
      selected: selected.length,
      outsideWindow,
      skippedCounts,
      cappedOut,
      failedTerms,
      window: { from: fromDate, to: issueDate, days: effectiveWindowDays },
      openReview: {
        api: baseLabel,
        terms: termStats,
        searchLimit: settings.searchLimit,
      },
      settings: {
        intelKind: settings.intelKind,
        defaultDirection: settings.defaultDirection,
        requireDirectionMatch: settings.requireDirectionMatch,
        windowDays: effectiveWindowDays,
        maxItems: settings.maxItems,
        maxSummaryChars: settings.maxSummaryChars,
      },
    },
  };
}
