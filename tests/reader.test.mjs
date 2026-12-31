import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runDaily } from '../src/pipeline/daily.mjs';
import {
  getReader,
  assertReader,
  ReaderConfigError,
  ReaderOutputError,
} from '../src/pipeline/reader.mjs';
import {
  groundingErrors,
  nearestMaterialSnippet,
  normalizeForGrounding,
  tableQuoteGrounded,
} from '../src/pipeline/readers/protocol.mjs';
import { buildRepairMessage, buildSystemPrompt } from '../src/pipeline/readers/prompts.mjs';
import { resolveLlmConfig } from '../src/pipeline/readers/chat-client.mjs';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATE = '2026-12-28';

const FULL_TEXT = [
  '本文研究在长文档问答中如何显式选择互补证据，并在证据不足时拒答。',
  '现有流水线按相关性召回段落，但相关性并不等于足以支撑答案，多个段落可能重复同一信息。',
  '方法在检索器与生成器之间加入证据选择器：对候选句计算相对已选证据集合的边际增益，贪心地选择互补证据。',
  '如果覆盖分低于阈值，系统先补充检索一次；仍不足则输出证据不足的拒答状态，而不是继续猜测。',
  '实验在两个平均 3.2 万词的长文档问答数据集上进行，对比 top-k 检索增强与长上下文直接输入。',
  '主结果显示答案准确率从 61.4% 提升到 68.9%，引用支持率从 72.1% 提升到 84.6%，拒答 F1 从 54.0% 提升到 71.3%。',
  '消融实验表明：去掉边际增益只按相关性选句后准确率降到 65.2%，引用支持率降到 79.0%。',
  '去掉拒答阈值后，可回答问题准确率与完整方法接近，但证据不足集的误答率升到 31.8%。',
  '论文没有报告端到端联合训练生成器的实验，因此无法判断联合训练是否更好。',
  '论文自述局限：句级边际增益假设证据可以逐句比较，对需要跨段隐式推理的任务未必成立。',
].join('\n');

const REAL_PAPER = {
  id: 'real-paper-1',
  title: '面向长文档问答的证据选择：先找证据，再写答案',
  authors: ['Test Author'],
  organizations: ['Test Lab'],
  venue: 'Test Venue',
  publishedAt: DATE,
  directionIds: ['llm-foundations'],
  task: '长文档问答中的证据选择与可验证生成',
  problemSignature: '证据覆盖不足与缺少选择性拒答',
  keywords: ['证据选择'],
  abstract: '本文研究长文档问答中的证据选择与拒答。',
  links: { paper: 'https://example.org/real-paper-1' },
  isFixture: false,
  readingStatus: 'full',
  fullText: FULL_TEXT,
};

/* ------------------------- 假 OpenAI 兼容服务 ------------------------- */

function createFakeLlm(handler) {
  const calls = [];
  const server = http.createServer(async (req, res) => {
    if (req.method !== 'POST' || !/\/chat\/completions$/.test(req.url || '')) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { message: 'not found' } }));
      return;
    }
    let raw = '';
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw);
    calls.push({ url: req.url, headers: req.headers, body });
    let result;
    try {
      result = await handler({ body, callIndex: calls.length - 1 });
    } catch (error) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { message: error.message } }));
      return;
    }
    if (result?.httpStatus && result.httpStatus !== 200) {
      res.writeHead(result.httpStatus, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { message: result.errorMessage || 'fake error' } }));
      return;
    }
    const content = typeof result === 'string' ? result : result?.content;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        id: `fake-${calls.length}`,
        object: 'chat.completion',
        model: body.model,
        choices: [
          {
            index: 0,
            message: { role: 'assistant', content },
            finish_reason: result?.finishReason || 'stop',
          },
        ],
        usage: { prompt_tokens: 120, completion_tokens: 80, total_tokens: 200 },
      }),
    );
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        url: `http://127.0.0.1:${port}/v1`,
        calls,
        close: () =>
          new Promise((done) => {
            server.closeAllConnections?.();
            server.close(() => done());
          }),
      });
    });
  });
}

function promptInfo(messages) {
  const firstUser = messages.find((message) => message.role === 'user')?.content || '';
  const mode = /阅读模式：(\w+)/.exec(firstUser)?.[1] || '';
  const paperId = /论文 ID：([^\n]+)/.exec(firstUser)?.[1]?.trim() || '';
  const begin = firstUser.indexOf('<<<论文材料开始>>>');
  const end = firstUser.indexOf('<<<论文材料结束>>>');
  const material =
    begin >= 0 && end > begin ? firstUser.slice(begin + '<<<论文材料开始>>>'.length, end).trim() : '';
  return { mode, paperId, material };
}

function quoteFromMaterial(material, offset = 0) {
  const lines = material
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length >= 16 && !line.startsWith('【') && !line.startsWith('标题：'));
  const line = lines[offset % Math.max(1, lines.length)] || material.slice(0, 30).trim();
  return line.slice(0, Math.min(line.length, 30)).trim();
}

/** 构造一份能通过全部协议检查的模型输出（内容为测试占位，但结构、状态、证据均合规） */
function validPayload(mode, material) {
  const q1 = quoteFromMaterial(material, 0);
  const q2 = quoteFromMaterial(material, 3);
  const method = [
    { type: 'p', text: '方法从输入到输出分三步完成，这里给出整体说明。' },
    {
      type: 'table',
      caption: '输入与输出',
      headers: ['项目', '内容'],
      rows: [
        ['输入', '问题与材料'],
        ['输出', '带证据的结论'],
      ],
    },
    {
      type: 'steps',
      title: '操作步骤',
      items: [
        { title: '第一步', text: '读取输入与候选材料。' },
        { title: '第二步', text: '计算中间量并筛选证据。' },
        { title: '第三步', text: '基于证据输出结果或拒答。' },
      ],
    },
    { type: 'formula', expression: 'y = f(x)', plain: '输出是输入经过函数变换后的结果。' },
    { type: 'example', title: '贯穿例子：一个具体输入', text: '把具体输入代入上述步骤，可以看到每一步的结果。' },
    { type: 'evidence', refs: ['S1'], note: '上述流程来自材料描述。' },
  ];
  const ablation = [
    {
      type: 'ablation',
      items: [
        { name: '去掉组件 A', setup: '保留其余部分', result: '指标下降', conclusion: '组件 A 有贡献', status: 'reported' },
        { name: '附录中的额外实验', setup: '材料未提供附录', result: '无法判断', conclusion: '材料缺失', status: 'missing_material' },
        { name: '端到端联合训练', setup: '论文未做', result: '未报告', conclusion: '不能判断', status: 'not_reported' },
        { name: '该设定下不存在的组件', setup: '组件不存在', result: '不适用', conclusion: '谈不上消融', status: 'not_applicable' },
      ],
    },
    { type: 'p', text: '消融分析段落：逐条说明状态与判断依据，材料缺失与未报告严格区分。' },
    { type: 'list', title: '论文自述局限', items: ['论文自述局限一', '论文自述局限二'] },
  ];
  const summary = [
    { type: 'list', title: '论文主张（限定在材料证据内）', items: ['主张一'] },
    { type: 'list', title: '结论成立的条件', items: ['条件一'] },
    { type: 'list', title: '仍不确定或未覆盖的部分', items: ['不确定一'] },
    { type: 'callout', tone: 'insight', title: '带走一句话', text: '带条件带走一句话。' },
  ];
  const mainResult = [
    { type: 'p', text: '实验设置说明。' },
    {
      type: 'table',
      caption: '主结果',
      headers: ['方法', '指标'],
      rows: [
        ['基线', '60%'],
        ['本方法', '70%'],
      ],
    },
    { type: 'p', text: '数字解读：在主结果条件下本方法优于基线。' },
    { type: 'evidence', refs: ['S2'], note: '主结果证据。' },
    { type: 'callout', tone: 'warn', title: '读数字前先看条件', text: '条件说明。' },
  ];
  const sections =
    mode === 'radar'
      ? {
          background: [
            { type: 'p', text: '背景介绍段落。' },
            { type: 'callout', tone: 'note', title: '任务卡片', text: '方向任务说明。' },
          ],
          'problem-solution': [
            { type: 'p', text: '问题段落。' },
            { type: 'list', title: '前作与既有路线', items: ['前作一：局限'] },
            { type: 'callout', tone: 'warn', title: '缺口一句话', text: '缺口。' },
            { type: 'p', text: '解决思路段落。' },
            { type: 'callout', tone: 'insight', title: '为什么改这个环节', text: '理由。' },
            { type: 'callout', tone: 'warn', title: '适用边界', text: '边界。' },
          ],
          method,
          results: mainResult,
          ablation,
          summary,
        }
      : {
          background: [
            { type: 'p', text: '背景段落一。' },
            { type: 'p', text: '背景段落二。' },
          ],
          'direction-task': [
            { type: 'p', text: '方向与任务说明。' },
            { type: 'callout', tone: 'note', title: '任务卡片', text: '输入与输出。' },
          ],
          gap: [
            { type: 'p', text: '前作缺口段落。' },
            { type: 'list', title: '前作与既有路线', items: ['前作一：局限'] },
            { type: 'callout', tone: 'warn', title: '缺口一句话', text: '缺口。' },
          ],
          solution: [
            { type: 'p', text: '解决思路段落。' },
            { type: 'callout', tone: 'insight', title: '为什么改这个环节', text: '理由。' },
            { type: 'callout', tone: 'warn', title: '适用边界', text: '边界。' },
          ],
          method,
          'main-result': mainResult,
          ablation,
          summary,
        };
  return {
    deck: `测试 ${mode} 阅读稿的一句话主旨。`,
    sections,
    evidence: [
      { id: 'S1', locator: '材料【具体方法】', quote: q1, supports: '方法流程' },
      { id: 'S2', locator: '材料【主结果】', quote: q2, supports: '主结果' },
    ],
    limits: ['论文自述局限一'],
    suggestedValidation: ['建议后续验证一'],
  };
}

function withEnv(overrides, fn) {
  const saved = {};
  for (const key of Object.keys(overrides)) {
    saved[key] = process.env[key];
    if (overrides[key] === undefined) delete process.env[key];
    else process.env[key] = overrides[key];
  }
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      for (const key of Object.keys(overrides)) {
        if (saved[key] === undefined) delete process.env[key];
        else process.env[key] = saved[key];
      }
    });
}

/* ------------------------------- 测试 ------------------------------- */

test('阅读器接口契约：llm 与 template 实现同一组方法，未知适配器报错并列出可选项', async () => {
  const template = getReader('template');
  assert.equal(template.kind, 'template');
  assert.equal(typeof template.canRead, 'function');
  assert.equal(typeof template.read, 'function');
  assert.equal(template.describe().kind, 'template');

  const llm = getReader('llm', {
    env: { LLM_BASE_URL: 'http://127.0.0.1:9/v1', LLM_API_KEY: 'k', LLM_MODEL: 'fake-model' },
  });
  assert.equal(llm.kind, 'llm');
  assert.equal(llm.describe().kind, 'llm');
  assert.equal(llm.describe().model, 'fake-model');
  assert.equal(await llm.canRead({ id: 'x', title: 'x', abstract: '只有摘要' }), false);

  assert.throws(() => assertReader({ id: 'x', canRead() {} }), /缺少 read/);
  assert.throws(() => assertReader(null), /必须是一个对象/);
  assert.throws(() => getReader('does-not-exist'), (error) => /未知阅读器适配器/.test(error.message) && error.message.includes('llm') && error.message.includes('template'));
});

test('llm 阅读器缺少配置时抛出明确的中文配置错误', () => {
  assert.throws(
    () => getReader('llm', { env: {} }),
    (error) => error instanceof ReaderConfigError && /LLM_MODEL/.test(error.message),
  );
  assert.throws(
    () => getReader('llm', { env: { LLM_MODEL: 'fake-model' } }),
    (error) => error instanceof ReaderConfigError && /LLM_API_KEY/.test(error.message),
  );
  assert.throws(
    () => getReader('llm', { env: { LLM_MODEL: 'fake-model', LLM_API_KEY: 'k', LLM_BASE_URL: 'not-a-url' } }),
    (error) => error instanceof ReaderConfigError && /LLM_BASE_URL/.test(error.message),
  );
  // 本地免鉴权服务允许不配 key
  const local = getReader('llm', {
    env: { LLM_MODEL: 'local-model', LLM_BASE_URL: 'http://127.0.0.1:11434/v1', LLM_ALLOW_NO_KEY: '1' },
  });
  assert.equal(local.describe().model, 'local-model');
  // 网关专属附加参数：LLM_EXTRA_BODY 必须是 JSON 对象
  const withExtra = getReader('llm', {
    env: { LLM_MODEL: 'm', LLM_API_KEY: 'k', LLM_EXTRA_BODY: '{"reasoning_effort":"none"}' },
  });
  assert.deepEqual(withExtra.settings.extraBody, { reasoning_effort: 'none' });
  assert.throws(
    () => getReader('llm', { env: { LLM_MODEL: 'm', LLM_API_KEY: 'k', LLM_EXTRA_BODY: 'not-json' } }),
    (error) => error instanceof ReaderConfigError && /LLM_EXTRA_BODY/.test(error.message),
  );
  assert.throws(
    () => getReader('llm', { env: { LLM_MODEL: 'm', LLM_API_KEY: 'k', LLM_EXTRA_BODY: '[1,2]' } }),
    (error) => error instanceof ReaderConfigError && /LLM_EXTRA_BODY/.test(error.message),
  );
});

test('LLM_EXTRA_BODY 附加到请求体但不覆盖 model/messages/max_tokens 等核心字段', async () => {
  const { ChatClient } = await import('../src/pipeline/readers/chat-client.mjs');
  const calls = [];
  const client = new ChatClient({
    endpoint: 'http://127.0.0.1:1/v1/chat/completions',
    model: 'core-model',
    apiKey: 'k',
    extraBody: { reasoning_effort: 'none', model: 'hacked', max_tokens: 1, messages: [] },
    fetchImpl: async (url, init) => {
      calls.push(JSON.parse(init.body));
      return {
        ok: true,
        status: 200,
        headers: { get: () => null },
        text: async () =>
          JSON.stringify({
            model: 'core-model',
            choices: [{ message: { content: '{"ok":true}' }, finish_reason: 'stop' }],
            usage: { total_tokens: 10 },
          }),
      };
    },
  });
  const result = await client.complete([{ role: 'user', content: 'hi' }]);
  assert.equal(result.content, '{"ok":true}');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].reasoning_effort, 'none');
  assert.equal(calls[0].model, 'core-model');
  assert.equal(calls[0].max_tokens, 4096);
  assert.deepEqual(calls[0].messages, [{ role: 'user', content: 'hi' }]);
});

test('llm 阅读器通过 OpenAI 兼容接口生成完整阅读稿，并记录模型、用量与材料信息', async () => {
  const fake = await createFakeLlm(({ body }) => {
    const info = promptInfo(body.messages);
    return { content: JSON.stringify(validPayload(info.mode, info.material)) };
  });
  try {
    const reader = getReader('llm', {
      env: { LLM_BASE_URL: fake.url, LLM_API_KEY: 'test-key', LLM_MODEL: 'fake-model', LLM_MAX_REPAIRS: '0' },
    });
    assert.equal(reader.settings.extraBody, null);
    assert.equal(await reader.canRead(REAL_PAPER), true);
    assert.equal(await reader.canRead({ ...REAL_PAPER, fullText: '', abstract: '只有摘要' }), false);

    const reading = await reader.read({ paper: REAL_PAPER, mode: 'single', issueDate: DATE });
    assert.equal(reading.paperId, REAL_PAPER.id);
    assert.equal(reading.reader, reader.id);
    assert.equal(reading.readingStatus, 'full');
    assert.equal(reading.sections.length, 8);
    assert.ok(reading.deck.startsWith('核心主张：'));
    assert.equal(reading.generation.readerKind, 'llm');
    assert.equal(reading.generation.model, 'fake-model');
    assert.equal(reading.generation.materialKind, 'fulltext');
    assert.equal(reading.generation.attempts, 1);
    assert.equal(reading.generation.usage.total_tokens, 200);
    assert.equal(reading.evidence.length, 2);

    assert.equal(fake.calls.length, 1);
    const request = fake.calls[0];
    assert.equal(request.body.model, 'fake-model');
    assert.deepEqual(request.body.response_format, { type: 'json_object' });
    assert.equal(request.headers.authorization, 'Bearer test-key');
    const systemPrompt = request.body.messages[0].content;
    assert.match(systemPrompt, /李沐/);
    assert.match(systemPrompt, /不得冒充/);
    assert.match(systemPrompt, /missing_material/);
    assert.match(systemPrompt, /not_reported/);
    const userPrompt = request.body.messages[1].content;
    assert.match(userPrompt, /阅读模式：single/);
    assert.ok(userPrompt.includes(REAL_PAPER.id));
    assert.ok(userPrompt.includes('本文研究在长文档问答中如何显式选择互补证据'));

    await assert.rejects(
      reader.read({
        paper: { id: 'no-material', title: '只有摘要', abstract: '只有摘要', isFixture: false },
        mode: 'single',
        issueDate: DATE,
      }),
      /不足以生成正式解读/,
    );
  } finally {
    await fake.close();
  }
});

test('协议校验不通过时自动修复；证据引文编造在重试耗尽后抛 ReaderOutputError', async () => {
  const fake = await createFakeLlm(({ body, callIndex }) => {
    const info = promptInfo(body.messages);
    const payload = validPayload(info.mode, info.material);
    if (callIndex === 0) delete payload.sections.gap;
    return { content: JSON.stringify(payload) };
  });
  const reader = getReader('llm', {
    env: { LLM_BASE_URL: fake.url, LLM_API_KEY: 'k', LLM_MODEL: 'fake-model', LLM_MAX_REPAIRS: '2' },
  });
  let repaired;
  try {
    repaired = await reader.read({ paper: REAL_PAPER, mode: 'single', issueDate: DATE });
    assert.equal(repaired.generation.attempts, 2);
    assert.equal(fake.calls.length, 2);
    const repairPrompt = fake.calls[1].body.messages.at(-1).content;
    assert.match(repairPrompt, /未通过阅读协议校验/);
    assert.match(repairPrompt, /sections\.gap/);
    assert.equal(fake.calls[1].body.messages.at(-2).role, 'assistant');
  } finally {
    await fake.close();
  }

  const liar = await createFakeLlm(({ body }) => {
    const info = promptInfo(body.messages);
    const payload = validPayload(info.mode, info.material);
    payload.evidence[0].quote = '这是模型编造的材料中不存在的句子';
    return { content: JSON.stringify(payload) };
  });
  try {
    const strictReader = getReader('llm', {
      env: { LLM_BASE_URL: liar.url, LLM_API_KEY: 'k', LLM_MODEL: 'fake-model', LLM_MAX_REPAIRS: '1' },
    });
    await assert.rejects(
      strictReader.read({ paper: REAL_PAPER, mode: 'radar', issueDate: DATE }),
      (error) =>
        error instanceof ReaderOutputError &&
        error.attempts === 2 &&
        /引文未在论文材料中找到原文/.test(error.message),
    );
    assert.equal(liar.calls.length, 2);
    const secondRepair = liar.calls[1].body.messages.at(-1).content;
    assert.match(secondRepair, /引文未在论文材料中找到原文/);
  } finally {
    await liar.close();
  }
});

test('LLM 客户端对 5xx 退避重试，并在服务不支持 response_format 时自动回退', async () => {
  // 1) 5xx 后重试成功
  const flaky = await createFakeLlm(({ body, callIndex }) => {
    if (callIndex === 0) return { httpStatus: 502, errorMessage: 'bad gateway' };
    const info = promptInfo(body.messages);
    return { content: JSON.stringify(validPayload(info.mode, info.material)) };
  });
  try {
    const reader = getReader('llm', {
      env: {
        LLM_BASE_URL: flaky.url,
        LLM_API_KEY: 'k',
        LLM_MODEL: 'fake-model',
        LLM_MAX_RETRIES: '2',
        LLM_RETRY_BASE_DELAY_MS: '1',
        LLM_MAX_REPAIRS: '0',
      },
    });
    const reading = await reader.read({ paper: REAL_PAPER, mode: 'radar', issueDate: DATE });
    assert.equal(flaky.calls.length, 2);
    assert.equal(reading.generation.attempts, 1);
    assert.equal(reading.sections.length, 6);
  } finally {
    await flaky.close();
  }

  // 2) 服务拒绝 response_format → 去掉后成功，且不消耗修复次数
  const noJsonMode = await createFakeLlm(({ body }) => {
    if (body.response_format) return { httpStatus: 400, errorMessage: 'response_format is not supported by this model' };
    const info = promptInfo(body.messages);
    return { content: JSON.stringify(validPayload(info.mode, info.material)) };
  });
  try {
    const reader = getReader('llm', {
      env: { LLM_BASE_URL: noJsonMode.url, LLM_API_KEY: 'k', LLM_MODEL: 'fake-model', LLM_MAX_REPAIRS: '0' },
    });
    const reading = await reader.read({ paper: REAL_PAPER, mode: 'radar', issueDate: DATE });
    assert.equal(noJsonMode.calls.length, 2);
    assert.equal(noJsonMode.calls[0].body.response_format?.type, 'json_object');
    assert.equal(noJsonMode.calls[1].body.response_format, undefined);
    assert.equal(reading.generation.attempts, 1);
  } finally {
    await noJsonMode.close();
  }
});

test('真实阅读器接入流水线：单篇失败保留 failed 状态，不阻断整期，其余论文正常产稿', async () => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'research-radar-reader-'));
  await fs.cp(path.join(PROJECT_ROOT, 'config'), path.join(tempRoot, 'config'), { recursive: true });
  await fs.cp(path.join(PROJECT_ROOT, 'fixtures'), path.join(tempRoot, 'fixtures'), { recursive: true });

  const fake = await createFakeLlm(({ body }) => {
    const info = promptInfo(body.messages);
    if (info.paperId === 'demo-tool-planning') {
      return { httpStatus: 400, errorMessage: `fake bad request for ${info.paperId}` };
    }
    return { content: JSON.stringify(validPayload(info.mode, info.material)) };
  });

  try {
    const result = await withEnv(
      {
        LLM_BASE_URL: fake.url,
        LLM_API_KEY: 'test-key',
        LLM_MODEL: 'fake-model',
        LLM_MAX_REPAIRS: '0',
        LLM_MAX_RETRIES: '0',
      },
      () => runDaily({ root: tempRoot, date: DATE, demo: true, readerAdapter: 'llm', build: false }),
    );
    const { generated, validation } = result;

    assert.equal(generated.manifest.readerInfo.kind, 'llm');
    assert.equal(generated.manifest.readerInfo.model, 'fake-model');
    assert.equal(generated.manifest.readerAdapter, 'llm');
    assert.equal(generated.papers.length, 3);
    assert.equal(generated.unresolvedCandidates.length, 2);

    const failed = generated.unresolvedCandidates.find((item) => item.paperId === 'demo-tool-planning');
    assert.equal(failed.status, 'failed');
    assert.match(failed.reason, /阅读生成失败/);
    const pending = generated.unresolvedCandidates.find((item) => item.paperId === 'demo-pending-world-model');
    assert.equal(pending.status, 'materials_missing');

    assert.equal(generated.readings.single['demo-tool-planning'], undefined);
    assert.equal(generated.readings.radar['demo-tool-planning'], undefined);
    assert.ok(!generated.papers.some((paper) => paper.id === 'demo-tool-planning'));
    assert.ok(!generated.series.some((entry) => entry.id === 'evidence-to-action'));
    assert.ok(generated.series.some((entry) => entry.id === 'seeing-to-acting'));
    assert.ok(generated.manifest.skippedSeries.some((entry) => entry.seriesId === 'evidence-to-action'));
    assert.equal(generated.manifest.readerFailures.length, 1);
    assert.equal(generated.manifest.readerFailures[0].paperId, 'demo-tool-planning');

    assert.equal(validation.ok, true, validation.errors.join('\n'));
    assert.ok(validation.warnings.some((warning) => warning.includes('阅读生成失败')));

    const reading = generated.readings.single['demo-vla-chunking'];
    assert.equal(reading.generation.readerKind, 'llm');
    assert.equal(reading.generation.materialKind, 'seed');
    assert.equal(generated.readings.series['seeing-to-acting']['demo-vla-chunking'].mode, 'series');
    assert.ok(generated.topPicks.every((id) => generated.papers.some((paper) => paper.id === id)));

    // 落盘文件：失败论文不应留下单篇阅读稿；其余论文与 run 报告应存在
    const singleReadingFiles = await fs.readdir(path.join(tempRoot, 'content', 'readings'));
    assert.ok(!singleReadingFiles.some((name) => name.startsWith('demo-tool-planning')));
    assert.ok(singleReadingFiles.some((name) => name === 'demo-vla-chunking__single.json'));
    const runReport = JSON.parse(await fs.readFile(path.join(tempRoot, 'content', 'runs', `${DATE}.json`), 'utf8'));
    assert.equal(runReport.manifest.readerInfo.kind, 'llm');
    assert.equal(runReport.manifest.readerFailures.length, 1);
  } finally {
    await fake.close();
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

test('LLM 阅读稿缓存：写入 .meta.json 原始生成记录，命中时复用并保留模型/用量/时间/材料来源', async () => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'research-radar-reading-cache-'));
  const materialRel = 'content/fulltext/cache-paper-1.txt';
  const materialAbs = path.join(tempRoot, materialRel);
  await fs.mkdir(path.dirname(materialAbs), { recursive: true });
  await fs.writeFile(materialAbs, `${FULL_TEXT}\n`, 'utf8');

  const { fullText: _fixtureFullText, ...realRest } = REAL_PAPER;
  const livePaper = {
    ...realRest,
    id: 'cache-paper-1',
    fullTextPath: materialRel,
    fulltext: {
      source: 'arxiv-html',
      url: 'https://arxiv.org/html/2612.50001v1',
      chars: FULL_TEXT.length,
      savedPath: materialRel,
      fetchedAt: '2026-12-28T03:00:00.000Z',
      cached: true,
    },
  };
  const fake = await createFakeLlm(({ body }) => {
    const info = promptInfo(body.messages);
    return { content: JSON.stringify(validPayload(info.mode, info.material)) };
  });
  const baseEnv = { LLM_BASE_URL: fake.url, LLM_API_KEY: 'test-key', LLM_MODEL: 'cache-model', LLM_MAX_REPAIRS: '0' };
  try {
    const cacheDir = path.join(tempRoot, 'content', 'llm-cache');
    const payloadPath = path.join(cacheDir, 'cache-paper-1__single.json');
    const metaPath = path.join(cacheDir, 'cache-paper-1__single.meta.json');
    const readMeta = async () => JSON.parse(await fs.readFile(metaPath, 'utf8'));
    const makeReader = (envOverrides = {}) =>
      getReader('llm', { root: tempRoot, env: { ...baseEnv, ...envOverrides } });

    // 1) 首次生成：调用一次模型，写入阅读稿与 .meta.json 原始元数据（不含 cached 标记）
    const reader = makeReader();
    const first = await reader.read({ paper: livePaper, mode: 'single', issueDate: DATE });
    assert.equal(fake.calls.length, 1);
    assert.equal(first.generation.cached, undefined);
    assert.equal(first.generation.model, 'cache-model');
    assert.equal(first.generation.attempts, 1);
    assert.equal(first.generation.usage.total_tokens, 200);

    const meta = await readMeta();
    assert.equal(meta.schemaVersion, 1);
    assert.equal(meta.paperId, 'cache-paper-1');
    assert.equal(meta.mode, 'single');
    assert.equal(meta.seriesId, null);
    assert.equal(meta.issueDate, DATE);
    assert.equal(meta.readerKind, 'llm');
    assert.equal(meta.readerId, reader.id);
    assert.equal(meta.model, 'cache-model');
    assert.equal(meta.promptVersion, first.generation.promptVersion);
    assert.equal(meta.attempts, 1);
    assert.deepEqual(meta.usage, first.generation.usage);
    assert.equal(meta.generatedAt, first.generation.generatedAt);
    assert.equal(meta.materialKind, 'fulltext');
    assert.equal(meta.materialSource, `file:${materialRel}`);
    assert.equal(meta.materialChars, first.generation.materialChars);
    assert.equal(meta.savedPath, 'content/llm-cache/cache-paper-1__single.json');
    assert.match(meta.cacheKey, /^[0-9a-f]{64}$/);
    assert.deepEqual(meta.materialOrigin, {
      source: 'arxiv-html',
      url: 'https://arxiv.org/html/2612.50001v1',
      fetchedAt: '2026-12-28T03:00:00.000Z',
      cached: true,
      path: materialRel,
    });
    const payload = JSON.parse(await fs.readFile(payloadPath, 'utf8'));
    assert.equal(payload.deck, first.deck);

    // 2) 复跑命中缓存：不再调用模型，原始模型/用量/时间/材料信息全部保留，并标明来自缓存
    const beforeHit = new Date().toISOString();
    const second = await makeReader().read({ paper: livePaper, mode: 'single', issueDate: DATE });
    assert.equal(fake.calls.length, 1, '命中缓存不应再调用 LLM');
    assert.equal(second.generation.cached, true);
    assert.equal(second.generation.cacheKey, meta.cacheKey);
    assert.equal(second.generation.cacheSavedPath, 'content/llm-cache/cache-paper-1__single.json');
    assert.equal(second.generation.model, 'cache-model');
    assert.equal(second.generation.promptVersion, first.generation.promptVersion);
    assert.equal(second.generation.attempts, 1);
    assert.deepEqual(second.generation.usage, first.generation.usage);
    assert.equal(second.generation.generatedAt, first.generation.generatedAt);
    assert.equal(second.generation.materialSource, first.generation.materialSource);
    assert.equal(second.generation.materialChars, first.generation.materialChars);
    assert.equal(second.generation.materialOrigin.source, 'arxiv-html');
    assert.equal(second.generation.materialOrigin.url, 'https://arxiv.org/html/2612.50001v1');
    assert.ok(second.generation.cachedAt >= beforeHit);
    assert.equal(second.generation.cacheAttempts[0].kind, 'cache');
    assert.ok(second.generation.cacheAttempts[0].message.includes('cache-model'));
    assert.ok(second.generation.cacheAttempts[0].message.includes(first.generation.generatedAt));
    assert.equal(second.deck, first.deck);
    assert.deepEqual(second.sections, first.sections);
    assert.deepEqual(await readMeta(), meta, '命中缓存不应改写原始 .meta.json');

    // 3) 材料变化 → 指纹失配，重新生成并覆盖缓存元数据
    await fs.writeFile(materialAbs, `${FULL_TEXT}\n补充一段新的材料内容，用于触发缓存失效。\n`, 'utf8');
    const third = await makeReader().read({ paper: livePaper, mode: 'single', issueDate: DATE });
    assert.equal(fake.calls.length, 2);
    assert.equal(third.generation.cached, undefined);
    const metaAfterChange = await readMeta();
    assert.notEqual(metaAfterChange.cacheKey, meta.cacheKey);
    assert.equal(metaAfterChange.materialChars, third.generation.materialChars);

    // 4) 模型变化 → 指纹失配，重新生成
    const fourth = await makeReader({ LLM_MODEL: 'other-model' }).read({ paper: livePaper, mode: 'single', issueDate: DATE });
    assert.equal(fake.calls.length, 3);
    assert.equal(fourth.generation.model, 'other-model');
    assert.equal(fourth.generation.cached, undefined);

    // 5) 缺少 .meta.json 的缓存不当作有效命中：重新生成并补写元数据
    await fs.rm(metaPath);
    const fifth = await makeReader().read({ paper: livePaper, mode: 'single', issueDate: DATE });
    assert.equal(fake.calls.length, 4);
    assert.equal(fifth.generation.cached, undefined);
    assert.equal((await readMeta()).model, 'cache-model');

    // 6) LLM_CACHE_FORCE=1 强制重新生成；LLM_CACHE=0 关闭缓存（既不读也不写）
    const forced = await makeReader({ LLM_CACHE_FORCE: '1' }).read({ paper: livePaper, mode: 'single', issueDate: DATE });
    assert.equal(fake.calls.length, 5);
    assert.equal(forced.generation.cached, undefined);

    const noCache = await makeReader({ LLM_CACHE: '0' });
    await noCache.read({ paper: livePaper, mode: 'radar', issueDate: DATE });
    await noCache.read({ paper: livePaper, mode: 'radar', issueDate: DATE });
    assert.equal(fake.calls.length, 7);
    await assert.rejects(() => fs.stat(path.join(cacheDir, 'cache-paper-1__radar.json')), /ENOENT/);
    await assert.rejects(() => fs.stat(path.join(cacheDir, 'cache-paper-1__radar.meta.json')), /ENOENT/);
  } finally {
    await fake.close();
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

test('LLM 串讲综合：基于各篇阅读稿生成比较材料、固定证据边界、数字核对修复与缓存', async () => {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'research-radar-series-synthesis-'));
  const SERIES_ID = 'series-2026-12-28-llm-foundations';
  const PAPER_A = {
    ...REAL_PAPER,
    id: 'series-paper-a',
    title: '面向长文档问答的证据选择',
    directionIds: ['llm-foundations'],
    primaryDirection: 'llm-foundations',
    fullText: `${FULL_TEXT}\n补充说明：答案准确率从 61.4% 提升到 68.9%，拒答 F1 从 54.0 提升到 71.3%。`,
  };
  const PAPER_B = {
    ...REAL_PAPER,
    id: 'series-paper-b',
    title: '长文档问答的拒答阈值校准',
    directionIds: ['llm-foundations'],
    primaryDirection: 'llm-foundations',
    fullText: `${FULL_TEXT}\n另一项设置下答案准确率从 60.1% 提升到 66.3%，说明阈值校准影响误答。`,
  };
  const readings = {
    'series-paper-a': {
      deck: '核心主张：先选证据再写答案',
      sections: [{ id: 'background', title: '背景', blocks: [{ type: 'p', text: '证据选择可减少证据不足时的误答。' }] }],
      evidence: [{ id: 'S1', locator: '§1', quote: '反复', supports: '方法' }],
      limits: ['句级假设'],
    },
    'series-paper-b': { deck: '核心主张：校准拒答阈值', sections: [], evidence: [], limits: [] },
  };
  const payload = () => ({
    title: '长文档问答：证据选择与拒答校准的并行路线',
    sharedProblem: '两篇工作都面向长文档问答中的证据不足与误答问题，分别从证据选择和拒答阈值切入。',
    comparisonRows: [
      {
        dimension: '任务与设定',
        values: {
          'series-paper-a': '先在长文档中选互补证据再生成答案，证据不足时拒答。',
          'series-paper-b': '聚焦拒答阈值校准，控制证据不足集的误答。',
        },
      },
      {
        dimension: '证据与协议',
        values: {
          'series-paper-a': '报告答案准确率从 61.4% 提升到 68.9%，拒答 F1 从 54.0 提升到 71.3%。',
          'series-paper-b': '报告答案准确率从 60.1% 提升到 66.3%，协议与前者不同。',
        },
      },
      {
        dimension: '不能说明什么',
        values: {
          'series-paper-a': '不能说明联合训练生成器会更好。',
          'series-paper-b': '不能说明阈值校准能替代证据选择。',
        },
      },
    ],
    synthesis: [
      '两篇工作都围绕“证据不足时是否继续作答”展开，但干预点不同：一篇改证据选择，一篇改拒答阈值。',
      '两篇报告的提升来自不同实验协议，只能并列比较机制差异，不能排统一榜。',
    ],
    chooseGuide: ['主要风险是答案缺证据时优先借鉴证据选择；主要风险是硬答时优先借鉴拒答阈值校准。'],
    openQuestions: ['两类改动能否在同一数据与协议下同时生效？'],
    evidenceBoundaryNote: '两篇是同一方向的并行方案，没有证据表明存在继承或引用关系；协议不同，不排统一榜。',
  });
  const isSynthesisPrompt = (messages) =>
    messages.some((message) => typeof message.content === 'string' && message.content.includes('任务类型：series-synthesis'));

  const fake = await createFakeLlm(({ body }) => {
    if (!isSynthesisPrompt(body.messages)) throw new Error('unexpected non-synthesis call');
    return { content: JSON.stringify(payload()) };
  });
  const baseEnv = { LLM_BASE_URL: fake.url, LLM_API_KEY: 'test-key', LLM_MODEL: 'series-model', LLM_MAX_REPAIRS: '0' };
  try {
    const reader = getReader('llm', { root: tempRoot, env: baseEnv });
    const cacheDir = path.join(tempRoot, 'content', 'llm-cache');
    const payloadPath = path.join(cacheDir, `${SERIES_ID}__synthesis.json`);
    const metaPath = path.join(cacheDir, `${SERIES_ID}__synthesis.meta.json`);
    const readMeta = async () => JSON.parse(await fs.readFile(metaPath, 'utf8'));

    // 1) 首次生成：写入串讲综合与 .meta.json 原始记录，证据边界由代码固定
    const first = await reader.synthesizeSeries({
      seriesId: SERIES_ID,
      issueDate: DATE,
      directionId: 'llm-foundations',
      directionName: 'LLM 基础',
      papers: [PAPER_A, PAPER_B],
      singleReadings: readings,
    });
    assert.equal(fake.calls.length, 1);
    assert.equal(first.seriesId, SERIES_ID);
    assert.equal(first.directionId, 'llm-foundations');
    assert.deepEqual(first.paperIds, ['series-paper-a', 'series-paper-b']);
    assert.equal(first.title, payload().title);
    assert.equal(first.comparisonRows.length, 3);
    assert.equal(first.synthesis.length, 2);
    assert.deepEqual(first.chooseGuide, payload().chooseGuide);
    assert.deepEqual(first.openQuestions, payload().openQuestions);
    assert.equal(first.evidenceBoundary.rankingPolicy, 'no_unified_leaderboard');
    assert.deepEqual(first.evidenceBoundary.inheritanceEdges, []);
    assert.equal(first.generation.readerKind, 'llm');
    assert.equal(first.generation.seriesSynthesis, true);
    assert.equal(first.generation.model, 'series-model');
    assert.equal(first.generation.promptVersion, 'series-synthesis-v1');
    assert.equal(first.generation.attempts, 1);
    assert.equal(first.generation.usage.total_tokens, 200);
    assert.equal(first.generation.cached, undefined);
    const requestUser = fake.calls[0].body.messages.find((message) => message.role === 'user').content;
    assert.ok(requestUser.includes('任务类型：series-synthesis'));
    assert.ok(requestUser.includes('共同方向：LLM 基础（llm-foundations）'));
    assert.ok(requestUser.includes('论文 A｜series-paper-a'));
    assert.ok(requestUser.includes('论文 B｜series-paper-b'));

    const meta = await readMeta();
    assert.equal(meta.schemaVersion, 1);
    assert.equal(meta.seriesId, SERIES_ID);
    assert.deepEqual(meta.paperIds, ['series-paper-a', 'series-paper-b']);
    assert.equal(meta.issueDate, DATE);
    assert.equal(meta.model, 'series-model');
    assert.equal(meta.promptVersion, 'series-synthesis-v1');
    assert.equal(meta.attempts, 1);
    assert.deepEqual(meta.usage, first.generation.usage);
    assert.equal(meta.generatedAt, first.generation.generatedAt);
    assert.match(meta.cacheKey, /^[0-9a-f]{64}$/);
    assert.equal(meta.savedPath, `content/llm-cache/${SERIES_ID}__synthesis.json`);
    const cachedPayload = JSON.parse(await fs.readFile(payloadPath, 'utf8'));
    assert.equal(cachedPayload.title, first.title);

    // 2) 复跑命中缓存：不再调用模型，保留原始元数据并标记 cached
    const second = await getReader('llm', { root: tempRoot, env: baseEnv }).synthesizeSeries({
      seriesId: SERIES_ID,
      issueDate: DATE,
      directionId: 'llm-foundations',
      directionName: 'LLM 基础',
      papers: [PAPER_A, PAPER_B],
      singleReadings: readings,
    });
    assert.equal(fake.calls.length, 1, '命中缓存不应再调用 LLM');
    assert.equal(second.generation.cached, true);
    assert.equal(second.generation.model, 'series-model');
    assert.equal(second.generation.attempts, 1);
    assert.equal(second.generation.generatedAt, first.generation.generatedAt);
    assert.equal(second.generation.usage.total_tokens, 200);
    assert.equal(second.generation.cacheSavedPath, `content/llm-cache/${SERIES_ID}__synthesis.json`);
    assert.equal(second.evidenceBoundary.rankingPolicy, 'no_unified_leaderboard');
    assert.deepEqual(await readMeta(), meta, '命中缓存不应改写原始 .meta.json');

    // 3) 缺少单篇阅读稿：明确报错，不编造综合
    await assert.rejects(
      () =>
        getReader('llm', { root: tempRoot, env: baseEnv }).synthesizeSeries({
          seriesId: SERIES_ID,
          issueDate: DATE,
          directionId: 'llm-foundations',
          papers: [PAPER_A, PAPER_B],
          singleReadings: {},
        }),
      /缺少单篇阅读稿/,
    );
  } finally {
    await fake.close();
  }

  // 4) 单元格编造数字：触发修复；修正后通过，修复提示里指明数字问题
  const repairing = await createFakeLlm(({ body, callIndex }) => {
    if (!isSynthesisPrompt(body.messages)) throw new Error('unexpected non-synthesis call');
    if (callIndex === 0) {
      const bad = payload();
      bad.comparisonRows[1].values['series-paper-a'] = '报告准确率提升 9.9 分。';
      return { content: JSON.stringify(bad) };
    }
    return { content: JSON.stringify(payload()) };
  });
  try {
    const reader = getReader('llm', {
      root: tempRoot,
      env: {
        LLM_BASE_URL: repairing.url,
        LLM_API_KEY: 'test-key',
        LLM_MODEL: 'series-model',
        LLM_MAX_REPAIRS: '1',
        LLM_CACHE: '0',
      },
    });
    const repaired = await reader.synthesizeSeries({
      seriesId: 'series-2026-12-28-repair',
      issueDate: DATE,
      directionId: 'llm-foundations',
      directionName: 'LLM 基础',
      papers: [PAPER_A, PAPER_B],
      singleReadings: readings,
    });
    assert.equal(repairing.calls.length, 2);
    assert.equal(repaired.generation.attempts, 2);
    const repairPrompt = repairing.calls[1].body.messages.at(-1).content;
    assert.match(repairPrompt, /未通过串讲综合校验/);
    assert.match(repairPrompt, /9\.9/);
    assert.match(repairPrompt, /不得编造数字/);
  } finally {
    await repairing.close();
  }

  // 5) 修复耗尽：抛 ReaderOutputError（mode=series-synthesis），错误列出排名/统一榜单问题
  const rankingLover = await createFakeLlm(({ body }) => {
    if (!isSynthesisPrompt(body.messages)) throw new Error('unexpected non-synthesis call');
    const bad = payload();
    bad.synthesis = ['综合排名第一的是系列论文 A。'];
    return { content: JSON.stringify(bad) };
  });
  try {
    const reader = getReader('llm', {
      root: tempRoot,
      env: { LLM_BASE_URL: rankingLover.url, LLM_API_KEY: 'k', LLM_MODEL: 'series-model', LLM_MAX_REPAIRS: '1' },
    });
    await assert.rejects(
      () =>
        reader.synthesizeSeries({
          seriesId: 'series-2026-12-28-ranking',
          issueDate: DATE,
          directionId: 'llm-foundations',
          papers: [PAPER_A, PAPER_B],
          singleReadings: readings,
        }),
      (error) =>
        error instanceof ReaderOutputError &&
        error.mode === 'series-synthesis' &&
        error.attempts === 2 &&
        /未通过校验/.test(error.message) &&
        /排名\/统一榜单/.test(error.message),
    );
    assert.equal(rankingLover.calls.length, 2);
  } finally {
    await rankingLover.close();
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

test('引文归一化：忽略 LaTeX 数学/表格排版符号，改写引文仍被拦下并回填最接近的原文片段', async () => {
  // 1) 排版差异：LaTeX 公式/表格符号与纯文本写法等价
  assert.equal(normalizeForGrounding('$\\mathbf{C}_{t}$'), normalizeForGrounding('C_t'));
  assert.equal(normalizeForGrounding('$+37$'), normalizeForGrounding('+37'));
  assert.equal(normalizeForGrounding('92.30 $\\pm$ 0.87'), normalizeForGrounding('92.30 ± 0.87'));
  assert.notEqual(normalizeForGrounding('raises inclusive coverage by 5.7 points'), normalizeForGrounding('raises inclusive coverage by 6.1 points'));

  const material = [
    'Temporary exceptions remain in $\\mathbf{C}_{t}$ , while lasting corrections revise the corresponding records in $\\mathbf{M}_{t}$ .',
    'All pairs, feedback | 290/253 | $+37$ | 92.30 $\\pm$ 0.87',
    'The fourth report still raises inclusive coverage by 5.7 percentage points across benchmark years.',
  ].join('\n');
  assert.deepEqual(
    groundingErrors(
      {
        evidence: [
          { id: 'S1', quote: 'Temporary exceptions remain in C_t, while lasting corrections revise the corresponding records in M_t.' },
          { id: 'S2', quote: 'All pairs, feedback | 290/253 | +37 | 92.30 ± 0.87' },
          { id: 'S3', quote: 'still raises inclusive coverage by 5.7 percentage points' },
        ],
      },
      material,
    ),
    [],
  );

  // 2) 内容改写：仍然失败，并把材料中最接近的原文片段回填给修复提示
  const errors = groundingErrors(
    { evidence: [{ id: 'S3', quote: 'still raises inclusive coverage by 6.1 percentage points' }] },
    material,
  );
  assert.equal(errors.length, 1);
  assert.match(errors[0], /引文未在论文材料中找到原文/);
  assert.match(errors[0], /材料中最接近的原文片段是：“(?:The fourth report )?still raises inclusive coverage by 5\.7 percentage points/);

  // 3) 只差开头排版符号时，定位片段仍能对齐到原文
  const snippet = nearestMaterialSnippet(material, normalizeForGrounding('$\\mathbf{C}_{t}$, while lasting corrections revise'));
  assert.ok(snippet.startsWith('Temporary exceptions remain in $\\mathbf{C}_{t}$'));

  // 4) 修复提示包含逐字复制与公式原样保留的要求
  const system = buildSystemPrompt();
  assert.match(system, /逐字复制/);
  assert.match(system, /公式、表格与 LaTeX 符号要原样保留/);
  const repair = buildRepairMessage(errors);
  assert.match(repair, /材料中最接近的原文片段/);
  assert.match(repair, /不要把 LaTeX 改写成纯文本/);
  assert.ok(!repair.includes('压缩篇幅'), '普通校验失败不附加截断压缩提示');
  const truncatedRepair = buildRepairMessage(['输出不是合法 JSON 对象（输出可能因长度上限被截断，finish_reason=length）']);
  assert.match(truncatedRepair, /压缩篇幅/);
  assert.match(truncatedRepair, /确保 JSON 完整闭合/);
});

test('表格引文容错：PDF 提取把表格拆成多行时按单元格局部顺序核对，编造数字仍被拦下并回填正确表格块', async () => {
  const material = [
    'Predictor | Start | limit | motor | error',
    '',
    'Timing alone | Gentle ramp | 0.523 | 0.518 | 0.526',
    '',
    '| Fast ramp | 0.774 | 0.738 | 0.767',
    '',
    '| Step | 0.882 | 0.889 | 0.893',
    '',
    'Full model | Gentle ramp | 0.662 | 0.646 | 0.678',
    '',
    'Appendix table: Timing alone, step $-$ 2.0 | $+0.108$ | $+0.151$',
    'On unseen robots an ordinary step to 0.5 m/s ranked conditions at 0.884, 0.895 and 0.890.',
  ].join('\n');

  // 1) 模型把拆行表格的两行拼成一行：单元格都在原表局部窗口内按顺序出现 → 视为有原文依据
  const merged = '| Timing alone | Step | 0.882 | 0.889 | 0.893 |';
  assert.deepEqual(groundingErrors({ evidence: [{ id: 'S1', quote: merged }] }, material), []);

  // 2) 改掉其中一个数字：临时编造，严格拦截并回填正确的表格块（而不是附录里相似的表格）
  const fabricated = '| Timing alone | Step | 0.999 | 0.889 | 0.893 |';
  assert.equal(tableQuoteGrounded(normalizeForGrounding(material), fabricated), false);
  const errors = groundingErrors({ evidence: [{ id: 'S2', quote: fabricated }] }, material);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /表格原文如下/);
  assert.match(errors[0], /Timing alone \| Gentle ramp \| 0\.523/);
  assert.match(errors[0], /\| Step \| 0\.882 \| 0\.889 \| 0\.893/);
  assert.ok(!errors[0].includes('Appendix table'));

  // 3) 正文句子仍按严格子串核对
  const bodyQuote = 'an ordinary step to 0.5 m/s ranked conditions at 0.884, 0.895 and 0.890';
  assert.deepEqual(groundingErrors({ evidence: [{ id: 'S3', quote: bodyQuote }] }, material), []);

  // 4) 提示词明确说明表格引文只能照抄连续一段
  const repair = buildRepairMessage(errors);
  assert.match(repair, /表格类引文/);
  assert.match(repair, /不要自己加竖线或合并两行/);
  assert.match(buildSystemPrompt(), /不要把相邻两行拼成一行/);

  // 5) 数学公式里的竖线（集合势/绝对值）不当作表格行，不应给出“表格原文”提示
  const mathQuote = 'A concrete node ( $|\\mathcal{S}|=l$ ) cannot shrink at its level';
  const mathMaterial = 'Only a plain sentence without the claimed node.';
  assert.equal(tableQuoteGrounded(normalizeForGrounding(mathMaterial), mathQuote), false);
  const mathErrors = groundingErrors({ evidence: [{ id: 'S4', quote: mathQuote }] }, mathMaterial);
  assert.equal(mathErrors.length, 1);
  assert.ok(!mathErrors[0].includes('表格原文如下'));
});

test('阅读器默认参数：修复轮次 3 轮、材料截断上限 150000 字符（代码默认与配置一致）', async () => {
  const resolved = resolveLlmConfig({ config: null, env: { LLM_API_KEY: 'k', LLM_MODEL: 'm' } });
  assert.equal(resolved.maxRepairAttempts, 3);
  assert.equal(resolved.maxMaterialChars, 150000);
  const cfg = JSON.parse(await fs.readFile(path.join(PROJECT_ROOT, 'config', 'config.json'), 'utf8'));
  assert.equal(cfg.runtime.readerOptions.maxRepairAttempts, 3);
  assert.equal(cfg.runtime.readerOptions.maxMaterialChars, 150000);
});
