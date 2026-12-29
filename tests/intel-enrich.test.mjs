import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  INTEL_ENRICH_PROMPT_VERSION,
  buildIntelMaterial,
  buildNumberHaystack,
  enrichIntelItem,
  enrichIntelItems,
  expandNumberPhrases,
  extractIntelArticle,
  extractMetaTags,
  resolveIntelEnrichSettings,
  validateIntelEnrichment,
} from '../src/pipeline/intel-enrich.mjs';

const HTML = `<!doctype html><html><head>
<title>Example release v0.36.0 | Test Blog</title>
<meta property="og:title" content="Example release v0.36.0">
<meta name="description" content="Release notes for the v0.36.0 engine update">
</head><body><nav>home about</nav><article>
<h1>Example release v0.36.0</h1>
<p>The team shipped 1,055 commits from 427 contributors in November, serving around 1.1 million users across three regions.</p>
<p>Highlights include a new attention backend, quantized KV cache, speculative decoding improvements, and an API renderer for tool calling. Performance numbers are self-reported by the project and have not been independently reproduced.</p>
<p>Breaking changes are listed at the end of the release note, together with upgrade instructions for existing deployments and links to the issue tracker.</p>
</article><footer>copyright</footer></body></html>`;

const VALID_OUTPUT = {
  whatHappened:
    '该项目发布 v0.36.0 引擎更新，包含 427 位贡献者提交的 1,055 次提交，11 月服务约 110 万用户，新增注意力后端、量化 KV cache 与投机解码改进。',
  keyPoints: [
    '版本包含 427 位贡献者提交的 1,055 次提交，覆盖三个地区约 110 万用户。',
    '更新包括新的注意力后端、量化 KV cache 与投机解码改进，以及面向工具调用的 API 渲染器。',
    '性能数字由项目方自报，材料称尚未被独立复现。',
  ],
  whyItMatters:
    '该条目属于 LLM 基础方向的推理引擎更新，涉及 KV cache 量化、投机解码与工具调用接口，可作为推理效率与 Agent 工具调用的工程参考。',
  limitations: '材料为项目官方发布说明，性能数据未独立复现，且页面仅抓取前面部分。',
};

function makeItem(overrides = {}) {
  return {
    id: 'intel-test-0001',
    kind: 'update',
    title: 'Example release v0.36.0',
    verification: 'single_source',
    publishedAt: '2026-12-28',
    directionIds: ['llm-foundations'],
    sources: [
      { sourceId: 'test-feed', name: 'Test Feed', url: 'https://example.com/release', publishedAt: '2026-12-28' },
    ],
    feed: { rawPublishedAt: 'Sun, 27 Dec 2026 14:50:31 +0000', timezone: 'Asia/Shanghai' },
    whatHappened:
      'Test Feed published "Example release v0.36.0": the team shipped 1,055 commits from 427 contributors in November.',
    whyItMatters: '关键词规则将其归入「LLM 基础」（命中：kv cache、speculative decoding）。',
    evidenceNote: '仅来自 Test Feed 的 RSS/Atom feed 单来源（single_source）；本条目由 feed 标题与摘要自动整理，未做人工编辑或论文精读。',
    ...overrides,
  };
}

function okHttp() {
  return {
    calls: [],
    async request(url) {
      this.calls.push(url);
      return { status: 200, contentType: 'text/html; charset=utf-8', url, text: () => HTML };
    },
  };
}

function failHttp(message = '请求失败：HTTP 403') {
  return {
    calls: [],
    async request(url) {
      this.calls.push(url);
      throw new Error(message);
    },
  };
}

function scriptedChat(responses, model = 'fake-model') {
  const calls = [];
  return {
    model,
    calls,
    async complete(messages) {
      calls.push(JSON.parse(JSON.stringify(messages)));
      const next = responses[Math.min(calls.length - 1, responses.length - 1)];
      if (next instanceof Error) throw next;
      return {
        content: typeof next === 'string' ? next : JSON.stringify(next),
        finishReason: 'stop',
        model,
        usage: { prompt_tokens: 100, completion_tokens: 80, total_tokens: 180 },
        attempts: 1,
      };
    },
  };
}

const SETTINGS = resolveIntelEnrichSettings(
  {
    intelEnrich: {
      enabled: true,
      concurrency: 2,
      maxArticleChars: 6000,
      minMaterialChars: 120,
      maxRepairAttempts: 1,
      maxOutputTokens: 1800,
      articleCache: true,
    },
  },
  {},
);

test('情报增强：HTML 元信息与正文提取（优先 article、剥离导航页脚、支持截断）', () => {
  const meta = extractMetaTags(HTML);
  assert.equal(meta.title, 'Example release v0.36.0');
  assert.equal(meta.description, 'Release notes for the v0.36.0 engine update');
  const article = extractIntelArticle(HTML, { maxChars: 0 });
  assert.match(article.text, /1,055 commits/);
  assert.match(article.text, /speculative decoding/);
  assert.doesNotMatch(article.text, /copyright/);
  const short = extractIntelArticle(HTML, { maxChars: 120 });
  assert.ok(short.text.length <= 140);
  assert.match(short.text, /正文已截取前 120 字符/);
});

test('情报增强数字溯源：数量级、月份与版本号的等价表述不误判，编造数字仍被拦截', () => {
  const material = buildIntelMaterial({
    item: makeItem(),
    article: { ok: true, title: 'Example', description: '', text: extractIntelArticle(HTML).text },
  });
  const haystack = buildNumberHaystack(material);
  // 输出侧中文数量级/月份换算：110 万 ↔ 1.1 million、11 月 ↔ November
  assert.match(expandNumberPhrases('约 110 万用户'), /^约 1100000\s?用户$/);
  const ok = validateIntelEnrichment(VALID_OUTPUT, { material });
  assert.deepEqual(ok.errors, []);
  assert.equal(ok.normalized.keyPoints.length, 3);

  // 版本号 v0.36.0 不应被切成 36.0 片段导致失败
  const versionCheck = validateIntelEnrichment(
    { ...VALID_OUTPUT, whatHappened: `${VALID_OUTPUT.whatHappened} 对应版本 v0.36.0。` },
    { material },
  );
  assert.deepEqual(versionCheck.errors, []);

  // 编造数字（材料里没有 9,999）必须拦截
  const fabricated = validateIntelEnrichment(
    { ...VALID_OUTPUT, keyPoints: [...VALID_OUTPUT.keyPoints.slice(0, 2), '该版本带来 9,999 项改进。'] },
    { material },
  );
  assert.ok(fabricated.errors.some((e) => e.includes('9,999') || e.includes('9999')));
  // 中文数量级换算后仍不在材料里（材料只有 1.1 million，不是 123 万）
  const fakeWan = validateIntelEnrichment(
    { ...VALID_OUTPUT, limitations: `${VALID_OUTPUT.limitations} 涉及约 123 万人。` },
    { material },
  );
  assert.ok(fakeWan.errors.some((e) => e.includes('1230000')));
  assert.ok(haystack.includes('1100000'));
});

test('情报增强校验：模板照抄、字段缺失、长度与 JSON 结构问题被拦截', () => {
  const material = buildIntelMaterial({ item: makeItem(), article: null });
  const template = validateIntelEnrichment(
    {
      ...VALID_OUTPUT,
      whatHappened: '来源「Test Feed」在 feed 中发布了《Example release v0.36.0》，feed 未附带摘要正文，具体内容需查看原始链接。',
      whyItMatters: 'feed 标题与摘要未命中方向关键词，按来源默认方向归入「AI 动态」（默认方向：AI 动态）。',
    },
    { material },
  );
  assert.ok(template.errors.some((e) => e.includes('feed 未附带摘要正文')));
  assert.ok(template.errors.some((e) => e.includes('归类模板')));

  const broken = validateIntelEnrichment({ whatHappened: '太短', keyPoints: ['只有一条'], whyItMatters: '短', limitations: '' }, { material });
  assert.ok(broken.errors.length >= 5);
  assert.equal(broken.normalized, null);
  assert.deepEqual(validateIntelEnrichment([], { material }).errors, ['顶层必须是 JSON 对象']);
});

test('情报增强：抓取原文 + LLM 生成成功，evidenceNote 标注原文正文与模型，原对象不被修改', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'intel-enrich-ok-'));
  try {
    const item = makeItem();
    const snapshot = JSON.stringify(item);
    const chat = scriptedChat([VALID_OUTPUT]);
    const http = okHttp();
    const result = await enrichIntelItem({
      item,
      config: { directions: [{ id: 'llm-foundations', name: 'LLM 基础' }] },
      root,
      llmConfig: { model: 'fake-model', cache: true, cacheForce: false, cacheDir: 'cache' },
      chat,
      http,
      settings: SETTINGS,
      env: {},
    });
    assert.equal(result.outcome, 'generated');
    assert.equal(JSON.stringify(item), snapshot, '入参条目不得被原地修改');
    assert.equal(http.calls.length, 1);
    assert.equal(chat.calls.length, 1);
    const out = result.item;
    assert.equal(out.whatHappened, VALID_OUTPUT.whatHappened);
    assert.deepEqual(out.keyPoints, VALID_OUTPUT.keyPoints);
    assert.equal(out.limitations, VALID_OUTPUT.limitations);
    assert.match(out.evidenceNote, /LLM（fake-model）/);
    assert.match(out.evidenceNote, /原始页面正文/);
    assert.match(out.evidenceNote, /single_source/);
    assert.equal(out.intelEnrichment.status, 'generated');
    assert.equal(out.intelEnrichment.materialSource, 'article');
    assert.equal(out.intelEnrichment.articleFetched, true);
    assert.equal(out.intelEnrichment.attempts, 1);
    assert.equal(out.intelEnrichment.promptVersion, INTEL_ENRICH_PROMPT_VERSION);
    // 用户消息应包含提示词构建的材料与方向信息
    assert.match(chat.calls[0][1].content, /原始页面正文摘录/);
    assert.match(chat.calls[0][1].content, /LLM 基础（llm-foundations）/);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('情报增强：命中本地缓存时不重复抓取与调用模型', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'intel-enrich-cache-'));
  try {
    const item = makeItem();
    const llmConfig = { model: 'fake-model', cache: true, cacheForce: false, cacheDir: 'cache' };
    const first = await enrichIntelItem({
      item,
      config: { directions: [] },
      root,
      llmConfig,
      chat: scriptedChat([VALID_OUTPUT]),
      http: okHttp(),
      settings: SETTINGS,
      env: {},
    });
    assert.equal(first.outcome, 'generated');

    const chat = scriptedChat([new Error('不应调用模型')]);
    const http = { calls: 0, async request() { this.calls += 1; throw new Error('不应再次抓取'); } };
    const second = await enrichIntelItem({
      item,
      config: { directions: [] },
      root,
      llmConfig,
      chat,
      http,
      settings: SETTINGS,
      env: {},
    });
    assert.equal(second.outcome, 'cached');
    assert.equal(chat.calls.length, 0);
    assert.equal(http.calls, 0, '原文抓取也应命中缓存');
    assert.equal(second.item.intelEnrichment.status, 'cached');
    assert.equal(second.item.whatHappened, VALID_OUTPUT.whatHappened);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('情报增强：首次输出校验失败进入修复，第二次通过后记录 attempts=2', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'intel-enrich-repair-'));
  try {
    const bad = { ...VALID_OUTPUT, whatHappened: '材料称该版本包含 8,888 个修复，其余内容暂缺。' };
    const chat = scriptedChat([bad, VALID_OUTPUT]);
    const result = await enrichIntelItem({
      item: makeItem(),
      config: { directions: [] },
      root,
      llmConfig: { model: 'fake-model', cache: false, cacheForce: false, cacheDir: 'cache' },
      chat,
      http: okHttp(),
      settings: SETTINGS,
      env: {},
    });
    assert.equal(result.outcome, 'generated');
    assert.equal(chat.calls.length, 2);
    assert.equal(result.item.intelEnrichment.attempts, 2);
    const repairMessages = chat.calls[1];
    assert.equal(repairMessages.length, 4);
    assert.equal(repairMessages[2].role, 'assistant');
    assert.match(repairMessages[3].content, /上次输出未通过校验/);
    assert.match(repairMessages[3].content, /8,888|8888/);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('情报增强：非法 JSON 先触发修复，修复耗尽回退原模板并保留失败原因', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'intel-enrich-fail-'));
  try {
    const item = makeItem();
    const exhausted = await enrichIntelItem({
      item,
      config: { directions: [] },
      root,
      llmConfig: { model: 'fake-model', cache: false, cacheForce: false, cacheDir: 'cache' },
      chat: scriptedChat(['这不是 JSON', '仍然不是 JSON']),
      http: okHttp(),
      settings: SETTINGS,
      env: {},
    });
    assert.equal(exhausted.outcome, 'failed');
    assert.equal(exhausted.item.whatHappened, item.whatHappened, '回退保留原模板文案');
    assert.equal(exhausted.item.keyPoints, undefined);
    assert.equal(exhausted.item.intelEnrichment.status, 'failed');
    assert.match(exhausted.item.intelEnrichment.reason, /合法 JSON/);
    assert.equal(exhausted.item.intelEnrichment.attempts, 2);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('情报增强：原文抓取失败时基于 feed 摘要生成，并如实标注抓取未成功', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'intel-enrich-feed-'));
  try {
    const result = await enrichIntelItem({
      item: makeItem({
        whatHappened:
          'Test Feed published "Example release v0.36.0": the team shipped 1,055 commits from 427 contributors in November, adding a new attention backend and quantized KV cache for around 1.1 million users.',
      }),
      config: { directions: [] },
      root,
      llmConfig: { model: 'fake-model', cache: false, cacheForce: false, cacheDir: 'cache' },
      chat: scriptedChat([
        {
          whatHappened: 'Test Feed 报道该项目发布 v0.36.0，包含 1,055 次提交与 427 位贡献者，涉及 KV cache 与投机解码改进。',
          keyPoints: ['包含 1,055 次提交、427 位贡献者。', '更新涉及 KV cache 与投机解码。', '原始页面不可访问，仅依据 feed 摘要。'],
          whyItMatters: '该条目属于 LLM 基础方向的推理引擎更新，可作为推理效率改进的参考，但材料细节有限。',
          limitations: '原始页面抓取失败，仅依据 feed 标题与摘要，缺少版本细节与评测数据。',
        },
      ]),
      http: failHttp('请求失败：HTTP 403'),
      settings: SETTINGS,
      env: {},
    });
    assert.equal(result.outcome, 'generated');
    assert.equal(result.item.intelEnrichment.materialSource, 'feed');
    assert.equal(result.item.intelEnrichment.articleFetched, false);
    assert.match(result.item.intelEnrichment.articleError, /HTTP 403/);
    assert.match(result.item.evidenceNote, /基于 feed 标题与摘要/);
    assert.match(result.item.evidenceNote, /抓取未成功/);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('情报增强：OpenReview 条目不抓页面，只用标题/摘要元数据并保留“不代表录用”说明', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'intel-enrich-or-'));
  try {
    const item = makeItem({
      id: 'intel-openreview-test',
      kind: 'event',
      title: 'ControlFlow3D: Point Cloud Upsampling',
      whatHappened:
        'ControlFlow3D distills multi-view knowledge from a pretrained foundation model into a lightweight latent flow matching network for point cloud upsampling; at test time no multi-view images are required.',
      openReview: { venue: 'NeurIPS 2026 poster', updatedAt: '2026-12-29T05:43:04.399Z', keywords: ['point cloud'] },
      feed: { format: 'openreview', timezone: 'Asia/Shanghai' },
    });
    const http = failHttp('不应抓取 OpenReview 页面');
    const result = await enrichIntelItem({
      item,
      config: { directions: [] },
      root,
      llmConfig: { model: 'fake-model', cache: false, cacheForce: false, cacheDir: 'cache' },
      chat: scriptedChat([
        {
          whatHappened:
            'OpenReview 出现一条 NeurIPS 2026 poster 记录，提出 ControlFlow3D：训练时把预训练 foundation model 的多视图知识蒸馏进轻量 latent flow matching 网络，用于点云上采样，测试时不需要多视图图像。',
          keyPoints: [
            '方法在训练阶段蒸馏预训练基础模型的多视图知识，生成网络采用 latent flow matching。',
            '测试阶段无需多视图图像输入，强调部署时的轻量条件。',
            '记录仅含标题、摘要与更新时间等元数据，未给出实验数据或评测细节。',
          ],
          whyItMatters: '该工作属于点云上采样方向，与本站各论文方向没有直接机制关联，但其训练时蒸馏、测试时去掉多模态输入的思路可作为对照参考。',
          limitations: '材料仅为 OpenReview 元数据与摘要，未提供方法细节或定量结果，记录不代表录用或同行评审结论。',
        },
      ]),
      http,
      settings: SETTINGS,
      env: {},
    });
    assert.equal(result.outcome, 'generated');
    assert.equal(http.calls.length, 0);
    assert.equal(result.item.intelEnrichment.materialSource, 'openreview_metadata');
    assert.match(result.item.evidenceNote, /OpenReview 返回的标题、摘要与更新时间等元数据/);
    assert.match(result.item.evidenceNote, /不代表录用或同行评审结论/);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('情报增强：材料不足时跳过（保留原模板），不调用模型', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'intel-enrich-skip-'));
  try {
    const item = makeItem({
      whatHappened: '来源「Test Feed」在 feed 中发布了《短讯》，feed 未附带摘要正文，具体内容需查看原始链接。',
    });
    const chat = scriptedChat([new Error('不应调用模型')]);
    const result = await enrichIntelItem({
      item,
      config: { directions: [] },
      root,
      llmConfig: { model: 'fake-model', cache: false, cacheForce: false, cacheDir: 'cache' },
      chat,
      http: failHttp(),
      settings: SETTINGS,
      env: {},
    });
    assert.equal(result.outcome, 'skipped');
    assert.equal(chat.calls.length, 0);
    assert.equal(result.item.whatHappened, item.whatHappened);
    assert.equal(result.item.intelEnrichment.status, 'skipped');
    assert.match(result.item.intelEnrichment.reason, /材料不足/);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('情报增强批处理：demo/禁用时跳过并说明原因；live 模式汇总计数并隔离失败条目', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'intel-enrich-batch-'));
  try {
    const item = makeItem();
    const demo = await enrichIntelItems({
      intel: [item],
      config: { directions: [] },
      root,
      env: {},
      dataMode: 'demo',
      runtime: {},
    });
    assert.equal(demo.summary.skipped, true);
    assert.match(demo.summary.reason, /demo/);
    assert.equal(demo.items[0], item);

    const disabled = await enrichIntelItems({
      intel: [item],
      config: { directions: [] },
      root,
      env: {},
      dataMode: 'live',
      runtime: { intelEnrich: { enabled: false } },
    });
    assert.equal(disabled.summary.skipped, true);
    assert.match(disabled.summary.reason, /enabled=false/);

    const second = makeItem({
      id: 'intel-test-0002',
      title: 'Second item',
      sources: [{ sourceId: 'test-feed', name: 'Test Feed', url: 'https://example.com/second', publishedAt: '2026-12-28' }],
    });
    const chat = scriptedChat([VALID_OUTPUT]);
    const http = okHttp();
    const live = await enrichIntelItems({
      intel: [item, second],
      config: { directions: [] },
      root,
      env: {},
      dataMode: 'live',
      runtime: {},
      chatClient: chat,
      httpClient: http,
      settingsOverride: { ...SETTINGS, concurrency: 2 },
    });
    assert.equal(live.summary.enabled, true);
    assert.equal(live.summary.total, 2);
    assert.equal(live.summary.enriched, 2);
    assert.equal(live.summary.failed, 0);
    assert.equal(live.summary.articleFetched, 2);
    assert.deepEqual(live.summary.failures, []);
    assert.equal(live.items.length, 2);
    assert.ok(live.items.every((i) => i.intelEnrichment?.status === 'generated'));
    assert.equal(http.calls.length, 2);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});
