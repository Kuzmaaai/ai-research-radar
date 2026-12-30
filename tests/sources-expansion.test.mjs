import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildKeywordMatcher,
  collectFeedsSource,
  maskFeedUrl,
  parseFeed,
  resolveFeedSettings,
} from '../src/pipeline/sources/feeds.mjs';
import {
  buildCompanyWatchUrl,
  buildGoogleNewsDecodeBody,
  collectCompanyWatchSource,
  normalizeCompanyWatchQueries,
  parseGoogleNewsArticlePage,
  parseGoogleNewsDecodeResponse,
  resolveCompanyWatchSettings,
  resolveGoogleNewsLink,
} from '../src/pipeline/sources/company-watch.mjs';
import { canonicalFeedUrl } from '../src/pipeline/sources/feeds.mjs';
import { resolveIntelSourceCaps } from '../src/pipeline/daily.mjs';
import { loadConfig } from '../src/lib/config.mjs';
import { arxivEntryToPaper, extractDeclaredVenue } from '../src/pipeline/sources/arxiv.mjs';
import {
  conferenceLabelFromTerm,
  conferenceLabelFromVenue,
  openReviewNoteToIntel,
  resolveOpenReviewConference,
  resolveOpenReviewSettings,
} from '../src/pipeline/sources/openreview.mjs';
import { enrichIntelItem, resolveIntelEnrichSettings } from '../src/pipeline/intel-enrich.mjs';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function loadPlainConfig() {
  return JSON.parse(await fs.readFile(path.join(PROJECT_ROOT, 'config/config.json'), 'utf8'));
}

function fakeResponse(body, { status = 200, contentType = 'application/rss+xml' } = {}) {
  const buf = Buffer.from(body, 'utf8');
  return {
    ok: status >= 200 && status < 300,
    status,
    url: '',
    headers: new Headers({ 'content-type': contentType }),
    body: null,
    arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
    text: async () => body,
  };
}

/* ------------------------- 关键词过滤 ------------------------- */

test('关键词匹配：ASCII 词按词边界（AI 不命中 said/email），中文按子串，大小写不敏感', () => {
  const matcher = buildKeywordMatcher(['AI', '大模型', 'OpenAI', 'AI Agent', '具身智能']);
  assert.deepEqual(matcher.keywords, ['AI', '大模型', 'OpenAI', 'AI Agent', '具身智能']);
  assert.deepEqual(matcher.match('OpenAI ships new model'), ['OpenAI'], 'AI 不应命中 OpenAI 内部');
  assert.deepEqual(matcher.match('said in an email'), [], 'said/email 不应命中 AI');
  assert.deepEqual(matcher.match('各家大模型进展'), ['大模型']);
  assert.deepEqual(matcher.match('具身智能新进展'), ['具身智能']);
  assert.deepEqual(matcher.match('an AI  agent framework'), ['AI', 'AI Agent'], '多个空格仍匹配短语');
  assert.deepEqual(matcher.match(''), []);
  // 去空、去重、保序
  const deduped = buildKeywordMatcher([' AI ', 'ai', '', null, '机器人', '机器人']);
  assert.deepEqual(deduped.keywords, ['AI', '机器人']);
});

test('parseFeed 提取 RSS <source> 媒体名，Atom 条目 sourceName 为空', () => {
  const rss = `<?xml version="1.0"?><rss version="2.0"><channel><title>Google News</title>
    <item><title>智元发布“具身偶像” - 21财经</title><link>https://news.google.com/rss/articles/CBMiTest</link>
    <pubDate>Wed, 30 Dec 2026 08:00:00 GMT</pubDate><description>&lt;a href="x"&gt;智元发布&lt;/a&gt;</description>
    <source url="https://www.21jingji.com">21财经</source></item>
  </channel></rss>`;
  const parsed = parseFeed(rss);
  assert.equal(parsed.items.length, 1);
  assert.equal(parsed.items[0].sourceName, '21财经');
  assert.equal(parsed.items[0].title, '智元发布“具身偶像” - 21财经');

  const atom = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>Blog</title>
    <entry><title>Hello</title><link href="https://example.com/hello"/><updated>2026-12-29T00:00:00Z</updated></entry></feed>`;
  const atomParsed = parseFeed(atom);
  assert.equal(atomParsed.items.length, 1);
  assert.equal(atomParsed.items[0].sourceName, '');
});

test('resolveFeedSettings：includeKeywords/excludeKeywords 规范化，includeKeywordScope 默认 title', () => {
  const settings = resolveFeedSettings(
    {
      id: 'zh-test',
      feedUrl: 'https://example.com/feed.xml',
      includeKeywords: ['AI', ' AI ', '机器人'],
      excludeKeywords: ['ETF', ''],
      includeKeywordScope: 'ALL',
    },
    {},
  );
  assert.deepEqual(settings.includeKeywords, ['AI', '机器人']);
  assert.deepEqual(settings.excludeKeywords, ['ETF']);
  assert.equal(settings.includeKeywordScope, 'all');
  assert.equal(resolveFeedSettings({ id: 'x', feedUrl: 'https://example.com/f' }, {}).includeKeywordScope, 'title');
  assert.equal(maskFeedUrl('https://example.com/feed?token=secret123'), 'https://example.com/feed', '查询参数整体去掉，避免泄露凭据');
});

test('collectFeedsSource：关键词过滤只保留命中条目，filteredOut 留痕并写入 note', async () => {
  const config = await loadPlainConfig();
  const rss = `<?xml version="1.0"?><rss version="2.0"><channel><title>科技媒体</title>
    <item><title>AI 新品发布：机器人亮相</title><link>https://example.com/a</link><pubDate>Tue, 29 Dec 2026 10:00:00 GMT</pubDate><description>正文 A</description></item>
    <item><title>said email details worth reading</title><link>https://example.com/b</link><pubDate>Tue, 29 Dec 2026 09:00:00 GMT</pubDate><description>正文 B</description></item>
    <item><title>AI 主题 ETF 资金流入</title><link>https://example.com/c</link><pubDate>Tue, 29 Dec 2026 08:00:00 GMT</pubDate><description>正文 C</description></item>
    <item><title>人工智能监管新规发布</title><link>https://example.com/d</link><pubDate>Tue, 29 Dec 2026 07:00:00 GMT</pubDate><description>正文 D</description></item>
  </channel></rss>`;
  const source = {
    id: 'zh-test',
    name: '测试中文科技媒体',
    adapter: 'feeds',
    kind: 'news',
    feedUrl: 'https://example.com/feed.xml',
    intelKind: 'update',
    defaultDirection: 'ai-dynamics',
    maxItems: 5,
    includeKeywords: ['AI', '机器人', '人工智能'],
    excludeKeywords: ['ETF'],
  };
  const result = await collectFeedsSource({
    source,
    config,
    issueDate: '2026-12-30',
    windowDays: 5,
    timezone: 'Asia/Shanghai',
    env: {},
    fetchImpl: async () => fakeResponse(rss),
  });
  const titles = result.intel.map((item) => item.title);
  assert.deepEqual(titles.sort(), ['AI 新品发布：机器人亮相', '人工智能监管新规发布'].sort());
  assert.equal(result.details.fetched, 4);
  assert.equal(result.details.selected, 2);
  assert.equal(result.details.filteredOut.length, 2);
  assert.ok(result.details.filteredOut.some((entry) => /未命中 includeKeywords/.test(entry.reason)));
  assert.ok(result.details.filteredOut.some((entry) => /命中 excludeKeywords：ETF/.test(entry.reason)));
  assert.match(result.details.note, /按关键词规则过滤 2 条/);
  assert.deepEqual(result.details.settings.includeKeywords, ['AI', '机器人', '人工智能']);
  assert.equal(result.details.settings.includeKeywordScope, 'title');
});

test('collectFeedsSource：includeKeywordScope=all 时摘要命中也可保留', async () => {
  const config = await loadPlainConfig();
  const rss = `<?xml version="1.0"?><rss version="2.0"><channel><title>媒体</title>
    <item><title>本周值得关注的硬件新品</title><link>https://example.com/e</link><pubDate>Tue, 29 Dec 2026 10:00:00 GMT</pubDate><description>其中包含具身智能机器人相关进展</description></item>
  </channel></rss>`;
  const base = {
    id: 'zh-scope',
    name: '测试',
    adapter: 'feeds',
    kind: 'news',
    feedUrl: 'https://example.com/feed.xml',
    intelKind: 'update',
    defaultDirection: 'ai-dynamics',
    maxItems: 5,
    includeKeywords: ['具身智能'],
  };
  const titleOnly = await collectFeedsSource({
    source: { ...base },
    config,
    issueDate: '2026-12-30',
    windowDays: 5,
    fetchImpl: async () => fakeResponse(rss),
  });
  assert.equal(titleOnly.intel.length, 0);
  const withSummary = await collectFeedsSource({
    source: { ...base, includeKeywordScope: 'all' },
    config,
    issueDate: '2026-12-30',
    windowDays: 5,
    fetchImpl: async () => fakeResponse(rss),
  });
  assert.equal(withSummary.intel.length, 1);
});

/* ------------------------- 单源当期上限 ------------------------- */

test('resolveIntelSourceCaps：全局上限 3，source.maxIntelPerSource 覆盖生效，非法值忽略', () => {
  const config = {
    sources: [
      { id: 'qbitai', maxIntelPerSource: 5 },
      { id: 'leiphone', maxIntelPerSource: 99 },
      { id: 'bad-zero', maxIntelPerSource: 0 },
      { id: 'bad-text', maxIntelPerSource: 'many' },
      { id: 'plain' },
    ],
  };
  const caps = resolveIntelSourceCaps(config, { maxIntelPerSourcePerIssue: 3 });
  assert.equal(caps.globalCap, 3);
  assert.equal(caps.capFor('qbitai'), 5);
  assert.equal(caps.capFor('leiphone'), 50, '覆盖上限 clamp 到 50');
  assert.equal(caps.capFor('bad-zero'), 3);
  assert.equal(caps.capFor('bad-text'), 3);
  assert.equal(caps.capFor('plain'), 3);
  assert.equal(caps.capFor('unknown-source'), 3);
  assert.deepEqual(Object.keys(caps.overrides).sort(), ['leiphone', 'qbitai']);
});

/* ------------------------- company-watch 适配器 ------------------------- */

test('normalizeCompanyWatchQueries / resolveCompanyWatchSettings：默认值、去重与上限', () => {
  const queries = normalizeCompanyWatchQueries([
    '具身智能 OR 人形机器人',
    { id: 'en', label: '海外', q: '"Figure AI" OR AgiBot', hl: 'en-US', gl: 'US', ceid: 'US:en', maxItems: 3 },
    { id: 'en', q: 'duplicate id' },
    { q: '   ' },
    null,
  ]);
  assert.equal(queries.length, 3);
  assert.equal(queries[0].id, 'query-1');
  assert.equal(queries[0].q, '具身智能 OR 人形机器人');
  assert.equal(queries[0].hl, 'zh-CN');
  assert.equal(queries[0].ceid, 'CN:zh-Hans');
  assert.equal(queries[0].maxItems, 0);
  assert.equal(queries[1].id, 'en');
  assert.equal(queries[1].hl, 'en-US');
  assert.equal(queries[1].maxItems, 3);
  assert.equal(queries[2].id, 'en-3', '重复 id 自动加后缀');

  const settings = resolveCompanyWatchSettings({
    queries: [{ q: 'A' }, { q: 'B', maxItems: 4 }],
    maxItems: 999,
    perQueryMaxItems: 2,
    request: { perQueryMaxItems: 3, linkConcurrency: 99 },
  });
  assert.equal(settings.maxItems, 50);
  assert.equal(settings.perQueryMaxItems, 3);
  assert.equal(settings.queries[0].maxItems, 3, '未指定时使用 perQueryMaxItems');
  assert.equal(settings.queries[1].maxItems, 4, '查询自身 maxItems 优先');
  assert.equal(settings.linkConcurrency, 8);
  assert.equal(settings.resolveLinks, true);
  assert.equal(settings.intelKind, 'update');
});

test('buildCompanyWatchUrl 对查询词与区域参数做 URL 编码', () => {
  const url = buildCompanyWatchUrl('https://news.google.com/rss/search', {
    q: '智元 OR "Figure AI"',
    hl: 'zh-CN',
    gl: 'CN',
    ceid: 'CN:zh-Hans',
  });
  assert.match(url, /^https:\/\/news\.google\.com\/rss\/search\?q=/);
  assert.ok(url.includes('q=%E6%99%BA%E5%85%83%20OR%20%22Figure%20AI%22'));
  assert.ok(url.includes('hl=zh-CN'));
  assert.ok(url.includes('gl=CN'));
  assert.ok(url.includes('ceid=CN%3Azh-Hans'));
});

test('Google News 页面参数提取、解码请求体与转义 URL 还原', () => {
  const html = `<html><body><c-wiz data-n-a-id="CBMiTestArticle" data-n-a-ts="1798600000" data-n-a-sg="AbCdEf123=="></c-wiz></body></html>`;
  const parsed = parseGoogleNewsArticlePage(html);
  assert.deepEqual(parsed, { id: 'CBMiTestArticle', ts: '1798600000', sg: 'AbCdEf123==' });
  assert.deepEqual(parseGoogleNewsArticlePage('<html></html>'), { id: '', ts: '', sg: '' });

  const body = buildGoogleNewsDecodeBody(parsed);
  assert.ok(body.startsWith('f.req='));
  const decoded = decodeURIComponent(body.slice('f.req='.length));
  assert.ok(decoded.includes('Fbv4je'));
  assert.ok(decoded.includes('CBMiTestArticle'));
  assert.ok(decoded.includes('US:en'), '解码请求必须使用 US:en locale'); assert.ok(!decoded.includes('zh-CN'));
  assert.ok(decoded.includes('1798600000'));

  const escaped = `[["wrb.fr","Fbv4je","[\\"garturlres\\",\\"https://user.guancha.cn/main/content?id\\\\u003d1799721\\\\/\\"]"]]`;
  assert.equal(parseGoogleNewsDecodeResponse(escaped), 'https://user.guancha.cn/main/content?id=1799721/');
  assert.equal(parseGoogleNewsDecodeResponse('["wrb.fr","Fbv4je",null,null,null,[3],""]'), '');
  assert.equal(parseGoogleNewsDecodeResponse(''), '');
});

test('resolveGoogleNewsLink：非聚合链接直接拒绝；成功解码返回媒体原文；缺参数或接口报错时返回 ok:false', async () => {
  const rejected = await resolveGoogleNewsLink({ client: {}, url: 'https://example.com/news' });
  assert.equal(rejected.ok, false);
  assert.match(rejected.error, /不是 Google News 聚合链接/);

  const calls = [];
  const client = {
    async request(url, options = {}) {
      calls.push({ url, options });
      if (options.method === 'POST') {
        return {
          text: () => '[["wrb.fr","Fbv4je","[\\"garturlres\\",\\"https://www.jfdaily.com/news/detail?id\\\\u003d1239057\\"]"]]',
        };
      }
      return { text: () => '<c-wiz data-n-a-id="ID1" data-n-a-ts="1798600000" data-n-a-sg="SG1"></c-wiz>' };
    },
  };
  const ok = await resolveGoogleNewsLink({
    client,
    url: 'https://news.google.com/rss/articles/CBMiTest?oc=5',
    decodeUrl: 'https://news.google.com/_/DotsSplashUi/data/batchexecute',
  });
  assert.deepEqual(ok, { ok: true, url: 'https://www.jfdaily.com/news/detail?id=1239057' });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].options.method, 'POST');
  assert.equal(calls[1].options.headers['content-type'], 'application/x-www-form-urlencoded;charset=UTF-8');
  assert.ok(String(calls[1].options.body).startsWith('f.req='));

  const missingParams = await resolveGoogleNewsLink({
    client: { async request() { return { text: () => '<html></html>' }; } },
    url: 'https://news.google.com/rss/articles/CBMiTest',
  });
  assert.equal(missingParams.ok, false);
  assert.match(missingParams.error, /缺少解码参数/);

  const failing = await resolveGoogleNewsLink({
    client: { async request() { throw new Error('网络请求失败：HTTP 500'); } },
    url: 'https://news.google.com/rss/articles/CBMiTest',
  });
  assert.equal(failing.ok, false);
  assert.match(failing.error, /HTTP 500/);
});

function gnewsRss(items) {
  const body = items
    .map(
      (item) => `<item><title>${item.title} - ${item.publisher}</title>
      <link>${item.link}</link><pubDate>${item.pubDate}</pubDate>
      <description>&lt;a href="${item.link}"&gt;${item.title}&lt;/a&gt;</description>
      <source url="https://publisher.example.com">${item.publisher}</source></item>`,
    )
    .join('\n');
  return `<?xml version="1.0"?><rss version="2.0"><channel><title>Google News</title>${body}</channel></rss>`;
}

test('collectCompanyWatchSource：窗口过滤、行情/噪音过滤、相关性顺序保留、跨组去重与部分失败留痕', async () => {
  const config = await loadPlainConfig();
  const zhFeed = gnewsRss([
    { title: '机器人也要赚idol的钱？智元发布“全球首个具身偶像”', publisher: '21财经', link: 'https://news.google.com/rss/articles/CBMiZh1', pubDate: 'Wed, 30 Dec 2026 01:00:00 GMT' },
    { title: '智元发布全球首款具身偶像', publisher: '上观', link: 'https://news.google.com/rss/articles/CBMiZh2', pubDate: 'Tue, 29 Dec 2026 01:00:00 GMT' },
    { title: '智元概念股涨停，主力资金流入', publisher: '证券时报', link: 'https://news.google.com/rss/articles/CBMiZh3', pubDate: 'Wed, 30 Dec 2026 03:00:00 GMT' },
    { title: '智元旧闻回顾', publisher: '旧闻网', link: 'https://news.google.com/rss/articles/CBMiZh4', pubDate: 'Mon, 20 Dec 2026 01:00:00 GMT' },
    { title: '智元机器人热舞视频', publisher: 'Instagram', link: 'https://news.google.com/rss/articles/CBMiZh5', pubDate: 'Wed, 30 Dec 2026 04:00:00 GMT' },
  ]);
  const enFeed = gnewsRss([
    { title: 'AgiBot unveils humanoid robot NORA', publisher: 'TechNode', link: 'https://news.google.com/rss/articles/CBMiEn1', pubDate: 'Wed, 30 Dec 2026 02:00:00 GMT' },
  ]);
  const requested = [];
  const fetchImpl = async (url) => {
    requested.push(url);
    if (url.includes('q=fail')) return fakeResponse('boom', { status: 500, contentType: 'text/plain' });
    if (url.includes('hl=en-US')) return fakeResponse(enFeed);
    return fakeResponse(zhFeed);
  };
  const source = {
    id: 'embodied-company-watch',
    name: '具身智能重点公司动态（定向检索）',
    adapter: 'company-watch',
    kind: 'news',
    intelKind: 'update',
    defaultDirection: 'embodied-dynamics',
    maxItems: 8,
    perQueryMaxItems: 2,
    resolveLinks: false,
    excludeKeywords: ['涨停', '主力资金', 'AGLT'],
    excludePublishers: ['Instagram'],
    queries: [
      { id: 'zh', label: '中文', q: '智元 OR 宇树' },
      { id: 'en', label: '英文', q: 'AgiBot OR "Figure AI"', hl: 'en-US', gl: 'US', ceid: 'US:en' },
      { id: 'fail', label: '失败组', q: 'fail' },
    ],
  };
  const result = await collectCompanyWatchSource({
    source,
    config,
    issueDate: '2026-12-30',
    windowDays: 3,
    timezone: 'Asia/Shanghai',
    env: { COMPANY_WATCH_MAX_RETRIES: '0' },
    sleepImpl: async () => {},
    fetchImpl,
  });
  assert.equal(requested.length, 3);
  const titles = result.intel.map((item) => item.title);
  assert.equal(titles.length, 3);
  // 保持 Google News 相关性顺序：日期较旧的「上观」排在「21财经」之后但仍在窗口内被选中，未被按时间挤掉
  assert.ok(titles[0].includes('21财经') && titles[0].includes('具身偶像'));
  assert.ok(titles[1].includes('上观') && titles[1].includes('具身偶像'));
  assert.ok(titles[2].includes('AgiBot unveils humanoid robot NORA'));
  // 行情噪音、窗口外、发布者排除都被过滤，且未计入
  assert.ok(!titles.some((title) => title.includes('涨停')));
  assert.ok(!titles.some((title) => title.includes('旧闻')));
  assert.ok(!titles.some((title) => title.includes('Instagram')));
  assert.equal(result.details.inWindow, 5, '窗口内 6 条（含被排除发布者 1 条）→ inWindow 先计数后过滤');
  assert.equal(result.details.filteredOut.length, 2, '涨停 + Instagram');
  // 聚合链接未解析：保留聚合链接并标记跳过原文抓取
  for (const item of result.intel) {
    assert.equal(item.feed.skipArticleFetch, true);
    assert.match(item.feed.skipArticleFetchReason, /未解析到原始文章地址/);
    assert.equal(item.feed.resolvedFromAggregator, undefined);
    assert.equal(item.feed.aggregatedUrl, canonicalFeedUrl(item.sources[0].url), '未解析时聚合链接经规范化后作为来源链接');
    assert.equal(item.verification, 'single_source');
  }
  assert.equal(result.details.resolvedLinks, 0);
  assert.equal(result.details.queryErrors.length, 1);
  assert.equal(result.details.queryErrors[0].id, 'fail');
  assert.match(result.details.note, /部分查询失败/);
  assert.match(result.details.note, /其中 0 条已解析为媒体原文链接、3 条保留 Google News 聚合链接/);
  assert.equal(result.details.queries.find((entry) => entry.id === 'fail').status, 'failed');
  assert.equal(result.details.queries.find((entry) => entry.id === 'zh').selected, 2);
});

test('collectCompanyWatchSource：解析原文链接成功时 sources[].url 指向媒体原文，并跳过重复链接', async () => {
  const config = await loadPlainConfig();
  const sharedLink = 'https://news.google.com/rss/articles/CBMiDup1';
  const zhFeed = gnewsRss([
    { title: '智元发布具身偶像', publisher: '上观', link: sharedLink, pubDate: 'Wed, 30 Dec 2026 01:00:00 GMT' },
  ]);
  const enFeed = gnewsRss([
    { title: 'AgiBot NORA launch', publisher: 'TechNode', link: sharedLink, pubDate: 'Wed, 30 Dec 2026 02:00:00 GMT' },
  ]);
  const fetchImpl = async (url, init = {}) => {
    if (init.method === 'POST') {
      const body = String(init.body || '');
      assert.ok(body.startsWith('f.req='));
      return fakeResponse(
        '[["wrb.fr","Fbv4je","[\\"garturlres\\",\\"https://www.jfdaily.com/news/detail?id\\\\u003d1239057\\"]"]]',
        { contentType: 'application/json' },
      );
    }
    if (/news\.google\.com\/rss\/search/.test(url)) {
      return fakeResponse(url.includes('hl=en-US') ? enFeed : zhFeed);
    }
    return fakeResponse(
      '<c-wiz data-n-a-id="ID1" data-n-a-ts="1798600000" data-n-a-sg="SG1"></c-wiz>',
      { contentType: 'text/html' },
    );
  };
  const source = {
    id: 'embodied-company-watch',
    name: '定向检索',
    adapter: 'company-watch',
    kind: 'news',
    intelKind: 'update',
    defaultDirection: 'embodied-dynamics',
    maxItems: 8,
    perQueryMaxItems: 2,
    queries: [
      { id: 'zh', label: '中文', q: '智元' },
      { id: 'en', label: '英文', q: 'AgiBot', hl: 'en-US', gl: 'US', ceid: 'US:en' },
    ],
  };
  const result = await collectCompanyWatchSource({
    source,
    config,
    issueDate: '2026-12-30',
    windowDays: 3,
    timezone: 'Asia/Shanghai',
    env: {},
    sleepImpl: async () => {},
    fetchImpl,
  });
  assert.equal(result.intel.length, 1, '跨组相同聚合链接去重后仅保留 1 条');
  const item = result.intel[0];
  assert.equal(item.feed.resolvedFromAggregator, true);
  assert.equal(item.feed.skipArticleFetch, undefined);
  assert.equal(item.sources[0].url, 'https://www.jfdaily.com/news/detail?id=1239057');
  assert.equal(item.feed.aggregatedUrl, canonicalFeedUrl(sharedLink));
  assert.equal(result.details.resolvedLinks, 1);
  assert.match(result.details.note, /其中 1 条已解析为媒体原文链接、0 条保留 Google News 聚合链接/);
});

test('collectCompanyWatchSource：全部查询失败时抛出异常；未配置 queries 也抛错', async () => {
  const config = await loadPlainConfig();
  const source = {
    id: 'embodied-company-watch',
    name: '定向检索',
    adapter: 'company-watch',
    kind: 'news',
    queries: [{ id: 'a', q: 'a' }, { id: 'b', q: 'b' }],
    maxItems: 4,
    resolveLinks: false,
  };
  await assert.rejects(
    () =>
      collectCompanyWatchSource({
        source,
        config,
        issueDate: '2026-12-30',
        windowDays: 3,
        env: { COMPANY_WATCH_MAX_RETRIES: '0' },
        sleepImpl: async () => {},
        fetchImpl: async () => fakeResponse('error', { status: 500, contentType: 'text/plain' }),
      }),
    /全部查询失败/,
  );
  await assert.rejects(
    () =>
      collectCompanyWatchSource({
        source: { ...source, queries: [] },
        config,
        issueDate: '2026-12-30',
      }),
    /未配置 queries/,
  );
});

/* ------------------------- intel-enrich 跳过聚合链接抓取 ------------------------- */

test('intel-enrich：feed.skipArticleFetch=true 时不请求原文，materialSource 记为 feed', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'intel-skip-fetch-'));
  try {
    let httpCalls = 0;
    const item = {
      id: 'intel-embodied-company-watch-abc123',
      kind: 'update',
      title: '智元发布具身偶像（上观）',
      verification: 'single_source',
      publishedAt: '2026-12-30',
      directionIds: ['embodied-dynamics'],
      sources: [{ sourceId: 'embodied-company-watch', name: '定向检索', url: 'https://news.google.com/rss/articles/CBMiTest', publishedAt: '2026-12-30' }],
      feed: {
        rawPublishedAt: 'Wed, 30 Dec 2026 01:00:00 GMT',
        timezone: 'Asia/Shanghai',
        summary: '上观报道，智元推出超拟人高阶智能机器人 NORA，身高 174 厘米、体重 49 公斤、103 个自由度，商用版预计 2027 年推出。',
        skipArticleFetch: true,
        skipArticleFetchReason: 'Google News 聚合链接未解析到原始文章地址，未抓取原文（仅使用检索标题与发布媒体）',
      },
      whatHappened:
        '上观报道，智元推出超拟人高阶智能机器人 NORA，身高 174 厘米、体重 49 公斤、103 个自由度，商用版预计 2027 年推出。报道称该机器人能唱能跳、弹琴、打拳并走 T 台，定位为“具身偶像”，是智元在超拟人交互方向的新产品，发布后引发媒体对“机器人偶像”场景的讨论。',
      whyItMatters: '关键词规则将其归入「具身智能」方向。',
      evidenceNote: '仅来自定向检索的单来源整理（single_source）。',
    };
    const enriched = {
      whatHappened:
        '智元推出超拟人高阶智能机器人 NORA，身高 174 厘米、体重 49 公斤，全身具有 103 个自由度，商用版预计 2027 年推出。',
      keyPoints: [
        'NORA 身高 174 厘米、体重 49 公斤，全身共有 103 个自由度。',
        '该机器人被媒体称为“具身偶像”，商用版预计 2027 年推出。',
      ],
      whyItMatters: '该条目属于具身智能方向，呈现了人形机器人产品化与商业化节奏，可作为具身智能方向的产业参考。',
      limitations: '仅使用检索标题与发布媒体信息，未抓取聚合链接原文，细节以原报道为准。',
    };
    const chat = {
      model: 'fake-model',
      calls: [],
      async complete(messages) {
        this.calls.push(messages);
        return { content: JSON.stringify(enriched), finishReason: 'stop', model: 'fake-model', usage: { total_tokens: 10 } };
      },
    };
    const result = await enrichIntelItem({
      item,
      config: { directions: [{ id: 'embodied-dynamics', name: '具身智能' }] },
      root,
      llmConfig: { model: 'fake-model', cache: false, cacheForce: false, cacheDir: 'cache' },
      chat,
      http: {
        async request() {
          httpCalls += 1;
          throw new Error('不应发起原文请求');
        },
      },
      settings: resolveIntelEnrichSettings({}, {}),
      env: {},
    });
    assert.equal(httpCalls, 0, 'skipArticleFetch 时不得抓取聚合页面');
    assert.equal(result.outcome, 'generated');
    assert.equal(chat.calls.length, 1, '仍会调用模型做增强，只是不抓原文');
    const meta = result.item.intelEnrichment;
    assert.equal(meta.materialSource, 'feed');
    assert.equal(meta.articleFetched, false);
    assert.match(meta.articleError, /未解析到原始文章地址/);
    assert.match(result.item.evidenceNote, /原始页面抓取未成功/);
    assert.doesNotMatch(result.item.evidenceNote, /原始页面正文/);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

/* ------------------------- 会议来源标注（arXiv 声明会议 + OpenReview 会议来源名） ------------------------- */

test('arXiv 声明会议识别：comment / journal_ref 中的录用会议与年份', () => {
  assert.equal(extractDeclaredVenue('Accepted to CVPR 2026', ''), 'CVPR 2026');
  assert.equal(extractDeclaredVenue('Accepted by ECCV 2026 (Oral)', ''), 'ECCV 2026');
  assert.equal(extractDeclaredVenue('ICML 2026 spotlight', ''), 'ICML 2026');
  assert.equal(extractDeclaredVenue('12 pages, 5 figures; Accepted to ICCV 2025', ''), 'ICCV 2025');
  assert.equal(
    extractDeclaredVenue('', 'IEEE Conference on Computer Vision and Pattern Recognition (CVPR) 2026'),
    'CVPR 2026',
  );
  assert.equal(extractDeclaredVenue('Accepted at ICRA 2027', ''), 'ICRA 2027');
  assert.equal(extractDeclaredVenue('NeurIPS 2026 poster; camera-ready version', ''), 'NeurIPS 2026');
});

test('arXiv 声明会议识别：未录用、投稿中与缺年份时不误标', () => {
  assert.equal(extractDeclaredVenue('Under review at CVPR 2026', ''), '');
  assert.equal(extractDeclaredVenue('Submitted to CoRL 2026; code available', ''), '');
  assert.equal(extractDeclaredVenue('Rejected from ICML 2026', ''), '');
  assert.equal(extractDeclaredVenue('Extended version of our CVPR 2025 paper', ''), '');
  assert.equal(extractDeclaredVenue('', ''), '');
  assert.equal(extractDeclaredVenue('14 pages, 8 figures, 3 tables', ''), '');
  assert.equal(extractDeclaredVenue('Accepted at CVPR', ''), 'CVPR', '缺年份时保留会议简称');
});

test('arXiv 论文 venue：声明会议写入 venue 与 declaredVenue 字段，未声明时保持 arXiv preprint', async () => {
  const baseEntry = {
    arxivId: '2612.99999',
    title: 'A Robot Policy',
    abstract: 'We study robot manipulation with vision-language-action models.',
    authors: ['A'],
    categories: ['cs.RO'],
    primaryCategory: 'cs.RO',
    publishedAtRaw: '2026-12-29T10:00:00Z',
    comment: 'Accepted to CVPR 2026',
    journalRef: '',
    version: 1,
    rawId: 'http://arxiv.org/abs/2612.99999v1',
    updatedAtRaw: '2026-12-29T10:00:00Z',
    htmlUrl: '',
    pdfUrl: 'https://arxiv.org/pdf/2612.99999',
    absUrl: 'https://arxiv.org/abs/2612.99999',
    doi: '',
  };
  const config = await loadConfig(PROJECT_ROOT);
  const source = config.sources.find((s) => s.id === 'arxiv');
  const declared = arxivEntryToPaper({ entry: baseEntry, queryDirection: 'vla', source, config, timezone: 'Asia/Shanghai' });
  assert.equal(declared.declaredVenue, 'CVPR 2026');
  assert.equal(declared.venue, 'CVPR 2026 · arXiv cs.RO');
  const plain = arxivEntryToPaper({
    entry: { ...baseEntry, comment: 'Under review at CVPR 2026' },
    queryDirection: 'vla',
    source,
    config,
    timezone: 'Asia/Shanghai',
  });
  assert.equal(plain.declaredVenue, '');
  assert.equal(plain.venue, 'arXiv preprint · cs.RO');
});

test('OpenReview 会议标签：term 与 venue 文案解析，配置覆盖 ICLR/NeurIPS/ICML/CoRL', async () => {
  assert.equal(conferenceLabelFromTerm('ICLR.cc/2027/Conference'), 'ICLR 2027');
  assert.equal(conferenceLabelFromTerm('NeurIPS.cc/2026/Conference'), 'NeurIPS 2026');
  assert.equal(conferenceLabelFromTerm('ICML.cc/2026/Conference'), 'ICML 2026');
  assert.equal(conferenceLabelFromTerm('robot-learning.org/CoRL/2026/Conference'), 'CoRL 2026');
  assert.equal(conferenceLabelFromTerm('unknown.org/X/2026/Conference'), '');
  assert.equal(conferenceLabelFromVenue('ICML 2026 spotlight'), 'ICML 2026');
  assert.equal(conferenceLabelFromVenue('ICLR 2027 Conference Withdrawn Submission'), 'ICLR 2027');
  assert.equal(conferenceLabelFromVenue('CoRR 2026'), '');
  assert.equal(
    resolveOpenReviewConference({ term: 'X.cc/2027/Conference', venue: 'NeurIPS 2026 poster' }),
    'NeurIPS 2026',
    'term 无法识别时回退到记录自带 venue',
  );
  const plain = await loadConfig(PROJECT_ROOT);
  const source = plain.sources.find((s) => s.id === 'openreview-live');
  assert.deepEqual(source.venueTerms, [
    'ICLR.cc/2027/Conference',
    'NeurIPS.cc/2026/Conference',
    'ICML.cc/2026/Conference',
    'robot-learning.org/CoRL/2026/Conference',
  ]);
});

test('OpenReview 情报条目：来源名标注具体会议（如 ICML 2026（OpenReview））并保留原元信息', () => {
  const config = {
    directions: [{ id: 'ai-dynamics', name: 'AI 动态' }],
    directionById: new Map(),
  };
  const settings = resolveOpenReviewSettings(
    { venueTerms: ['ICML.cc/2026/Conference'], requireDirectionMatch: false, defaultDirection: 'ai-dynamics' },
    {},
  );
  const note = {
    id: 'note-1',
    forum: 'forum-1',
    forumUrl: 'https://openreview.net/forum?id=forum-1',
    title: 'A Robot Policy',
    abstract: 'We study robot manipulation.',
    tldr: '',
    venue: 'ICML 2026 spotlight',
    venueId: 'ICML.cc/2026/Conference',
    keywords: [],
    primaryArea: '',
    updatedMs: Date.parse('2026-12-29T03:00:00Z'),
    createdMs: Date.parse('2026-12-28T03:00:00Z'),
    term: 'ICML.cc/2026/Conference',
  };
  const result = openReviewNoteToIntel({
    note,
    source: { id: 'openreview-live', name: 'OpenReview 会议投稿' },
    config,
    timezone: 'Asia/Shanghai',
    settings,
  });
  assert.ok(!result.skip, result.skip || '应产出情报条目');
  const intel = result.intel;
  assert.equal(intel.sources[0].name, 'ICML 2026（OpenReview）');
  assert.equal(intel.sources[0].sourceId, 'openreview-live');
  assert.equal(intel.openReview.conference, 'ICML 2026');
  assert.equal(intel.openReview.venue, 'ICML 2026 spotlight');
  assert.match(intel.whatHappened, /OpenReview 会议记录更新（ICML 2026 spotlight）/);
  assert.match(intel.evidenceNote, /ICML 2026（OpenReview）/);
  assert.match(intel.whyItMatters, /ICML 2026 spotlight/);
});
