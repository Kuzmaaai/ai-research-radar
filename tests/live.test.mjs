import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import zlib from 'node:zlib';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runDaily } from '../src/pipeline/daily.mjs';
import { collectSources } from '../src/pipeline/adapters.mjs';
import { loadConfig } from '../src/lib/config.mjs';
import { parseArxivFeed, arxivEntryToPaper, classifyArxivPaper, firstSentence } from '../src/pipeline/sources/arxiv.mjs';
import { parseFeed, cleanFeedText, canonicalFeedUrl, resolveFeedSettings, mergeIntelItems } from '../src/pipeline/sources/feeds.mjs';
import { collectOpenReviewSource, parseOpenReviewSearch, resolveOpenReviewSettings } from '../src/pipeline/sources/openreview.mjs';
import { htmlToText } from '../src/pipeline/sources/html-text.mjs';
import { pdfToText, PdfError } from '../src/pipeline/sources/pdf-text.mjs';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATE = '2026-12-28';
const TEST_PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=', 'base64');

/* ------------------------- 测试用论文条目 ------------------------- */

const ENTRIES = [
  {
    id: '2612.50001v1',
    title: 'ISAC: An Agent Harness Benchmark for Tool-Using LLM Agents',
    published: '2026-12-27T09:00:00Z',
    updated: '2026-12-27T09:00:00Z',
    primary: 'cs.CL',
    cats: ['cs.CL', 'cs.AI'],
    authors: ['Alice Zhang', 'Bob Li'],
    summary:
      'LLM agents rely on external harnesses for tool use and recovery. We introduce ISAC, a benchmark that measures how tool-using agents recover from harness failures across 120 tasks. Agents that inspect error traces before retrying improve task success by 18.5 points over naive retries. An agent harness ablation shows that structured retry memory accounts for most of the gain.',
  },
  {
    id: '2612.50002v1',
    title: 'Robotic World Models with Action Tokens',
    published: '2026-12-27T06:00:00Z',
    updated: '2026-12-27T06:00:00Z',
    primary: 'cs.RO',
    cats: ['cs.RO', 'cs.LG'],
    authors: ['Chen Wei'],
    summary:
      'World models let robot policies predict the consequences of their actions. We present a motion world model that predicts future video frames and discrete action tokens for robot manipulation. Across three benchmarks the model improves success rates over a strong imitation learning baseline. Ablations show that removing future video prediction causes a large drop in performance, and we discuss rollout error accumulation.',
  },
  {
    id: '2612.50003v1',
    title: 'A Vision-Language Model for Chart Understanding',
    published: '2026-12-26T05:00:00Z',
    updated: '2026-12-26T05:00:00Z',
    primary: 'cs.CV',
    cats: ['cs.CV'],
    authors: ['Dana Park'],
    summary:
      'Vision-language models still struggle to read dense charts. We build a vision-language model trained on synthetic charts with visual grounding supervision. On chart question answering it improves accuracy by 4.2 points. Ablations show visual grounding data is the key ingredient.',
  },
  {
    id: '2612.50004v1',
    title: 'Scaling Laws for Long-Context Retrieval',
    published: '2026-12-05T05:00:00Z',
    updated: '2026-12-05T05:05:00Z',
    primary: 'cs.CL',
    cats: ['cs.CL'],
    authors: ['Eve Stone'],
    summary:
      'We study scaling laws for long-context retrieval augmented generation and report how retrieval quality changes with context length.',
  },
];

/** 两篇主方向同为 VLM 的论文：用于验证 live 模式同方向串讲自动聚类与综合 */
const VLM_SERIES_ENTRIES = [
  {
    id: '2612.50011v1',
    title: 'Grounded Vision-Language Models for Dense Chart Question Answering',
    published: '2026-12-27T04:00:00Z',
    updated: '2026-12-27T04:00:00Z',
    primary: 'cs.CV',
    cats: ['cs.CV'],
    authors: ['Ivy Chen'],
    summary:
      'Vision-language models struggle to ground chart regions. We build a grounded vision-language model with region supervision and improve chart question answering accuracy by 4.2 points on ChartQA.',
  },
  {
    id: '2612.50012v1',
    title: 'Spatial Reasoning in Vision-Language Models with Scene Graphs',
    published: '2026-12-27T03:00:00Z',
    updated: '2026-12-27T03:00:00Z',
    primary: 'cs.CV',
    cats: ['cs.CV'],
    authors: ['Jack Wu'],
    summary:
      'We study spatial reasoning in vision-language models using scene graphs as intermediate representations, improving spatial question answering accuracy by 6.1 points over baselines.',
  },
];

function seriesSynthesisPayload(paperIds) {
  const [first, second] = paperIds;
  return {
    title: 'VLM 图表定位与空间推理：同一方向下的并行方案',
    sharedProblem:
      '两篇工作都关注视觉语言模型在细粒度视觉理解上的不足：一篇强调图表区域的视觉定位，一篇强调用场景图做空间推理。',
    comparisonRows: [
      {
        dimension: '任务与设定',
        values: {
          [first]: '图表问答中的区域视觉定位；用区域监督训练视觉语言模型。',
          [second]: '空间问答中的关系推理；用场景图作为中间表示。',
        },
      },
      {
        dimension: '关键改动',
        values: {
          [first]: '加入视觉定位监督，提升图表问答准确率。',
          [second]: '引入场景图中间表示，提升空间问答准确率。',
        },
      },
      {
        dimension: '证据与协议',
        values: {
          [first]: '报告图表问答提升 4.2 分，评估集中在图表任务。',
          [second]: '报告空间问答提升 6.1 分，数据集与指标和前者不同，不能直接横比。',
        },
      },
    ],
    synthesis: [
      '两篇工作都在补视觉语言模型的细粒度视觉理解短板，但切入点不同：一篇从区域定位监督入手，另一篇从场景图结构入手。',
      '两者报告的提升来自不同任务与协议，只能并列比较机制差异，不能排统一榜。',
    ],
    chooseGuide: ['若目标是图表类细粒度定位，可参考第一篇的视觉定位监督；若目标是对象间空间关系推理，可参考第二篇的场景图表示。'],
    openQuestions: ['两条路线能否在同一模型与同一协议下互补叠加？'],
    evidenceBoundaryNote:
      '两篇工作是同一方向下的并行方案，没有证据表明存在继承或引用关系；比较协议不同，不排统一榜，数字只用于说明机制差异。',
  };
}

function escapeXml(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function atomFeed(entries, base) {
  const items = entries
    .map(
      (e) => `  <entry>
    <id>http://arxiv.org/abs/${e.id}</id>
    <title>${escapeXml(e.title)}</title>
    <updated>${e.updated}</updated>
    <published>${e.published}</published>
    <summary>${escapeXml(e.summary)}</summary>
    ${e.authors.map((name) => `<author><name>${escapeXml(name)}</name></author>`).join('\n    ')}
    <link href="${base}/abs/${e.id}" rel="alternate" type="text/html"/>
    <link href="${base}/pdf/${e.id}" rel="related" type="application/pdf" title="pdf"/>
    ${e.cats.map((c) => `<category term="${c}" scheme="http://arxiv.org/schemas/atom"/>`).join('\n    ')}
    <arxiv:primary_category term="${e.primary}"/>
    <arxiv:comment>Code: https://example.org/code</arxiv:comment>
  </entry>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xmlns:arxiv="http://arxiv.org/schemas/atom">
  <id>http://127.0.0.1/api</id>
  <title>fake arXiv</title>
  <updated>2026-12-28T00:00:00Z</updated>
${items}
</feed>
`;
}

/* ------------------------- 测试用 HTML（LaTeXML 结构） ------------------------- */

function latexmlHtml(entry) {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${escapeXml(entry.title)}</title>
<script>window.SECRET_SCRIPT = "SHOULD_NOT_APPEAR";</script>
<style>.ltx_p { color: red; }</style></head>
<body>
<div class="arxiv-html-site-chrome"><nav class="ds-nav">arXiv navigation SHOULD_NOT_APPEAR</nav></div>
<article class="ltx_document ltx_authors_1line">
<div id="p1" class="ltx_para"><p class="ltx_p">[BoldFont=test.otf]</p></div>
<h1 class="ltx_title ltx_title_document">${escapeXml(entry.title)}</h1>
<div class="ltx_authors"><span class="ltx_personname">Alice Zhang</span></div>
<div id="abstract1" class="ltx_abstract"><h6 class="ltx_title ltx_title_abstract">Abstract</h6>
<p class="ltx_p">${escapeXml(entry.summary)}</p></div>
<section class="ltx_section" id="S1">
<h2 class="ltx_title ltx_title_section">1 Introduction</h2>
<p class="ltx_p">Tool-using agents rarely fail in a single clean step. We measure how an agent recovers from harness failures and define a recovery score for each task &amp; trace.</p>
<p class="ltx_p">The harness records every tool call, checks the returned status, and feeds a compact error summary back to the agent before the next attempt. When the agent reads that summary, it can revise its plan instead of repeating the same call.</p>
<figure class="ltx_figure" id="S1.F1"><img src="x1.png" alt="ISAC harness overview" class="ltx_graphics" width="640" height="360"><figcaption>Figure 1: Overview of the ISAC harness and its retry loop.</figcaption></figure>
</section>
<section class="ltx_section" id="S2">
<h2 class="ltx_title ltx_title_section">2 Method</h2>
<p class="ltx_p">The recovery probability is modeled as <math alttext="p = 1 - (1 - q)^{k}" display="inline"><semantics><mrow><mi>p</mi></mrow></semantics></math> where k is the number of inspected retries.</p>
<table class="ltx_tabular"><tr><th>Setting</th><th>Success</th></tr><tr><td>Naive retry</td><td>54.0</td></tr><tr><td>ISAC</td><td>72.5</td></tr></table>
<p class="ltx_p">The ablation removes the error summary from the context window, and success falls back to the naive retry level. A second ablation replaces structured retry memory with free-form chat history and recovers only part of the gain.</p>
</section>
</article>
</body></html>
`;
}

/* ------------------------- 测试用 PDF（ObjStm + Flate + ToUnicode + Type0） ------------------------- */

function utf16Hex(text) {
  let hex = '';
  for (let i = 0; i < text.length; i++) {
    let unit = text.charCodeAt(i);
    if (unit === 0x2014) unit = 0xe000; // 破折号经 ToUnicode bfchar 映射
    hex += unit.toString(16).padStart(4, '0');
  }
  return hex.toUpperCase();
}

function buildTestPdf(lines, extraOps = []) {
  const cmap = [
    '/CIDInit /ProcSet findresource begin',
    '12 dict begin',
    'begincmap',
    '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def',
    '/CMapName /Adobe-Identity-UCS def',
    '/CMapType 2 def',
    '1 begincodespacerange',
    '<0000> <FFFF>',
    'endcodespacerange',
    '1 beginbfrange',
    '<0020> <007E> <0020>',
    'endbfrange',
    '1 beginbfchar',
    '<E000> <2014>',
    'endbfchar',
    'endcmap',
    'CMapName currentdict /CMap defineresource pop',
    'end',
    'end',
  ].join('\n');

  const content = ['BT', '/F1 11 Tf'];
  let y = 740;
  for (const line of lines) {
    content.push(`1 0 0 1 72 ${y} Tm`, `<${utf16Hex(line)}> Tj`);
    y -= 16;
  }
  for (const op of extraOps) content.push(op);
  content.push('ET');
  const contentBuf = zlib.deflateSync(Buffer.from(content.join('\n'), 'latin1'));

  const inner = [
    [1, '<< /Type /Catalog /Pages 2 0 R >>'],
    [2, '<< /Type /Pages /Kids [3 0 R] /Count 1 /Resources << /Font << /F1 5 0 R >> >> >>'],
    [3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>'],
    [5, '<< /Type /Font /Subtype /Type0 /BaseFont /TestSerif /Encoding /Identity-H /DescendantFonts [6 0 R] /ToUnicode 7 0 R >>'],
    [6, '<< /Type /Font /Subtype /CIDFontType0 /BaseFont /TestSerif /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /DW 500 >>'],
  ];
  let offset = 0;
  const headerParts = [];
  const bodyParts = [];
  for (const [num, body] of inner) {
    headerParts.push(`${num} ${offset}`);
    bodyParts.push(body);
    offset += body.length + 1;
  }
  const header = `${headerParts.join(' ')} `;
  const objStmBuf = zlib.deflateSync(Buffer.from(`${header}${bodyParts.join('\n')}`, 'latin1'));

  const parts = [];
  const push = (s) => parts.push(Buffer.from(s, 'latin1'));
  const pushObj = (num, dict, streamBuf) => {
    push(`${num} 0 obj\n${dict}\n`);
    if (streamBuf) {
      push('stream\n');
      parts.push(streamBuf);
      push('\nendstream\n');
    }
    push('endobj\n');
  };
  push('%PDF-1.7\n%\xE2\xE3\xCF\xD3\n');
  pushObj(4, `<< /Length ${contentBuf.length} /Filter /FlateDecode >>`, contentBuf);
  pushObj(7, `<< /Length ${Buffer.byteLength(cmap, 'latin1')} >>`, Buffer.from(cmap, 'latin1'));
  pushObj(8, `<< /Type /ObjStm /N ${inner.length} /First ${header.length} /Filter /FlateDecode /Length ${objStmBuf.length} >>`, objStmBuf);
  push('trailer\n<< /Root 1 0 R /Size 9 >>\nstartxref\n0\n%%EOF\n');
  return Buffer.concat(parts);
}

function tjLine() {
  return `1 0 0 1 72 600 Tm [<${utf16Hex('This')}> -300 <${utf16Hex('is')}>] TJ`;
}

const PDF_LINES = [
  'Robotic World Models with Action Tokens',
  'We study robot manipulation policies that predict future video frames before acting.',
  'Our motion world model compresses observations into discrete action tokens and rolls out short horizons.',
  'Results show a clear gain \u2014 over ten points \u2014 on the hardest split.',
  'An ablation removing future video prediction reduces success by a wide margin.',
];

/* ------------------------- 测试用假 LLM ------------------------- */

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
    const result = await handler({ body, callIndex: calls.length - 1 });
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
        choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason: 'stop' }],
        usage: { prompt_tokens: 100, completion_tokens: 60, total_tokens: 160 },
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
    .filter((line) => line.length >= 16 && !line.startsWith('【') && !line.startsWith('标题：') && !line.startsWith('论文 ID：'));
  const line = lines[offset % Math.max(1, lines.length)] || material.slice(0, 30).trim();
  return line.slice(0, Math.min(line.length, 30)).trim();
}

function validPayload(mode, material) {
  const q1 = quoteFromMaterial(material, 0);
  const q2 = quoteFromMaterial(material, 3);
  const method = [
    { type: 'p', text: '方法从输入到输出分三步完成，这里给出整体说明。' },
    { type: 'table', caption: '输入与输出', headers: ['项目', '内容'], rows: [['输入', '问题与材料'], ['输出', '带证据的结论']] },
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
    { type: 'table', caption: '主结果', headers: ['方法', '指标'], rows: [['基线', '60%'], ['本方法', '70%']] },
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
      { id: 'S1', locator: '材料全文', quote: q1, supports: '方法流程' },
      { id: 'S2', locator: '材料全文', quote: q2, supports: '主结果' },
    ],
    limits: ['论文自述局限一'],
    suggestedValidation: ['建议后续验证一'],
  };
}

/* ------------------------- 假 arXiv / 全文 服务 ------------------------- */

function createFakeArxiv({ entries = ENTRIES, htmlIds = new Set(['2612.50001v1']) } = {}) {
  const state = { flaky: true, failCv: false, failAll: false, apiHits: 0, requests: [] };
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    state.requests.push(url.pathname);
    if (url.pathname === '/api/query') {
      state.apiHits += 1;
      if (state.failAll) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('upstream error');
        return;
      }
      if (state.flaky && state.apiHits === 1) {
        res.writeHead(503, { 'Content-Type': 'text/plain', 'Retry-After': '0' });
        res.end('temporary overloaded');
        return;
      }
      const search = url.searchParams.get('search_query') || '';
      if (state.failCv && search.includes('cs.CV')) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('query failed');
        return;
      }
      const base = `http://127.0.0.1:${server.address().port}`;
      res.writeHead(200, { 'Content-Type': 'application/atom+xml; charset=utf-8' });
      res.end(atomFeed(entries, base));
      return;
    }
    const imgMatch = /^\/html\/([^/]+)\/x1\.png$/.exec(url.pathname);
    if (imgMatch) {
      const entry = entries.find((e) => e.id === imgMatch[1]);
      if (entry && htmlIds.has(entry.id)) {
        res.writeHead(200, { 'Content-Type': 'image/png', 'Content-Length': String(TEST_PNG.length) });
        res.end(TEST_PNG);
        return;
      }
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('not found');
      return;
    }
    const htmlMatch = /^\/html\/(.+)$/.exec(url.pathname);
    if (htmlMatch) {
      const entry = entries.find((e) => e.id === htmlMatch[1]);
      if (entry && htmlIds.has(entry.id)) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(latexmlHtml(entry));
        return;
      }
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<html><body>No HTML available</body></html>');
      return;
    }
    const pdfMatch = /^\/pdf\/(.+)$/.exec(url.pathname);
    if (pdfMatch) {
      const id = pdfMatch[1];
      if (id === '2612.50002v1') {
        const pdf = buildTestPdf(PDF_LINES, [tjLine()]);
        res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Length': String(pdf.length) });
        res.end(pdf);
        return;
      }
      if (id === '2612.50003v1') {
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('No PDF available for this paper');
        return;
      }
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('not found');
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('not found');
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        base: `http://127.0.0.1:${port}`,
        state,
        close: () =>
          new Promise((done) => {
            server.closeAllConnections?.();
            server.close(() => done());
          }),
      });
    });
  });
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

async function makeTempRoot({ feedSources = null, feedOnly = false } = {}) {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'research-radar-live-'));
  await fs.cp(path.join(PROJECT_ROOT, 'config'), path.join(tempRoot, 'config'), { recursive: true });
  // 生产配置里启用了真实 RSS/Atom 来源；测试统一改为本地假服务或移除，避免访问外网
  const configPath = path.join(tempRoot, 'config', 'config.json');
  const cfg = JSON.parse(await fs.readFile(configPath, 'utf8'));
  const isLive = (s) => Array.isArray(s?.modes) && s.modes.includes('live');
  if (feedOnly) {
    // 只保留 feed 作为 live 来源；保留 arxiv 配置里的关键词规则（改为仅 demo 模式）供 feed 归类复用
    cfg.sources = cfg.sources.filter((s) => !isLive(s) || (s.adapter === 'arxiv' && s.classification));
    for (const s of cfg.sources) if (s.adapter === 'arxiv' && isLive(s)) s.modes = ['demo'];
  } else cfg.sources = cfg.sources.filter((s) => !(isLive(s) && s.adapter === 'feeds'));
  // company-watch 是真实网络来源（Google News 定向检索）：测试默认移除，避免访问外网
  cfg.sources = cfg.sources.filter((s) => !(isLive(s) && s.adapter === 'company-watch'));
  // OpenReview 是真实网络来源：测试默认停用（保留在清单中作为 unconfigured），
  // 避免访问外网；专门的用例会注入本地假服务并启用它。
  for (const s of cfg.sources) {
    if (isLive(s) && s.adapter === 'openreview') s.enabled = false;
  }
  if (Array.isArray(feedSources)) cfg.sources.push(...feedSources);
  // 生产配置把 site.figures.baseUrl 指向 GitHub Pages 绝对地址；测试默认用站内相对路径，
  // 避免断言依赖线上域名（图床绝对路径模式在图表本地化用例的复跑阶段单独覆盖）。
  cfg.site.figures = { delivery: 'external', baseUrl: '' };
  await fs.writeFile(configPath, JSON.stringify(cfg, null, 2), 'utf8');
  return tempRoot;
}

/* ------------------------- 假 RSS / Atom feed 服务 ------------------------- */

function fakeRssFeed() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel>
<title>Fake Lab Blog</title>
<item>
  <title>New Vision-Language Model Improves Chart Grounding</title>
  <link>https://example.org/news/vlm-chart?utm_source=rss&amp;utm_medium=feed</link>
  <pubDate>Sun, 27 Dec 2026 02:00:00 +0000</pubDate>
  <description><![CDATA[<p>Researchers released a <strong>vision-language model</strong> for chart grounding &amp; code.</p><script>window.bad = 1</script>]]></description>
</item>
<item>
  <title>Agentic Tool Use Report Released</title>
  <link>https://example.org/news/agent-report</link>
  <pubDate>Sun, 27 Dec 2026 05:00:00 +0000</pubDate>
</item>
<item>
  <title>Robotics Consortium Announces Open Robot Manipulation Benchmark</title>
  <link>https://example.org/news/robot-benchmark?utm_source=rss</link>
  <pubDate>Sat, 26 Dec 2026 08:00:00 +0000</pubDate>
  <description>The consortium published an open robot manipulation benchmark.</description>
</item>
<item>
  <title>Robot Grasping Dataset Released for Household Scenes</title>
  <link>https://example.org/news/grasp-dataset</link>
  <pubDate>Fri, 25 Dec 2026 08:00:00 +0000</pubDate>
  <description>A grasping dataset for household scenes.</description>
</item>
<item>
  <title>Old Scaling Law Retrospective</title>
  <link>https://example.org/news/old-scaling</link>
  <pubDate>Mon, 02 Nov 2026 08:00:00 +0000</pubDate>
  <description>Out of window item.</description>
</item>
<item>
  <title>Undated Announcement Without Date</title>
  <link>https://example.org/news/undated</link>
</item>
</channel>
</rss>`;
}

function fakeAtomFeed() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<title>Fake Events Atom</title>
<entry>
  <id>tag:example.org,2026:robot-benchmark</id>
  <title>Robotics Consortium Announces Open Robot Manipulation Benchmark</title>
  <link rel="alternate" href="https://example.org/news/robot-benchmark?utm_campaign=atom"/>
  <published>2026-12-26T10:00:00Z</published>
  <summary type="html">&lt;p&gt;The consortium published an open robot manipulation benchmark.&lt;/p&gt;</summary>
</entry>
<entry>
  <id>tag:example.org,2026:icra-workshop</id>
  <title>ICRA 2027 Workshop on Embodied World Models</title>
  <link rel="alternate" href="https://example.org/events/icra-2027-workshop"/>
  <published>2026-12-27T01:00:00Z</published>
  <summary>CALL FOR PAPERS: embodied world models for robot learning.</summary>
</entry>
<entry>
  <id>tag:example.org,2026:old</id>
  <title>Embodied World Models Workshop Recap</title>
  <link rel="alternate" href="https://example.org/events/old-recap"/>
  <published>2026-11-10T01:00:00Z</published>
  <summary>Recap of an earlier workshop.</summary>
</entry>
</feed>`;
}

function createFakeFeeds() {
  const requests = [];
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    requests.push(url.pathname);
    if (url.pathname === '/rss.xml') {
      res.writeHead(200, { 'Content-Type': 'application/rss+xml; charset=utf-8' });
      res.end(fakeRssFeed());
      return;
    }
    if (url.pathname === '/atom.xml') {
      res.writeHead(200, { 'Content-Type': 'application/atom+xml; charset=utf-8' });
      res.end(fakeAtomFeed());
      return;
    }
    if (url.pathname === '/fail.xml') {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('feed upstream error');
      return;
    }
    if (url.pathname === '/notfeed.xml') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<html><body>not a feed</body></html>');
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('not found');
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        base: `http://127.0.0.1:${port}`,
        requests,
        close: () =>
          new Promise((done) => {
            server.closeAllConnections?.();
            server.close(() => done());
          }),
      });
    });
  });
}

/* ------------------------------- 测试 ------------------------------- */

test('arXiv Atom 解析、方向归类与 paper 映射：字段、时区日期、链接与分类依据', async () => {
  const config = await loadConfig(PROJECT_ROOT);
  const source = config.sourceById.get('arxiv');
  const base = 'http://127.0.0.1:9';
  const entries = parseArxivFeed(atomFeed(ENTRIES, base));
  assert.equal(entries.length, 4);
  const first = entries[0];
  assert.equal(first.arxivId, '2612.50001');
  assert.equal(first.version, 1);
  assert.equal(first.primaryCategory, 'cs.CL');
  assert.deepEqual(first.authors, ['Alice Zhang', 'Bob Li']);
  assert.equal(first.htmlUrl, `${base}/html/2612.50001v1`);
  assert.equal(first.pdfUrl, `${base}/pdf/2612.50001v1`);
  assert.equal(first.comment, 'Code: https://example.org/code');

  const feed = await fs.readFile(path.join(PROJECT_ROOT, '.cache', 'feed.xml'), 'utf8').catch(() => '');
  if (feed) {
    const real = parseArxivFeed(feed);
    assert.ok(real.length >= 1);
    assert.match(real[0].arxivId, /^\d{4}\.\d{4,5}$/);
    assert.ok(real[0].absUrl.startsWith('http'));
  }

  const p1 = arxivEntryToPaper({ entry: entries[0], queryDirection: 'agentic-ai', queryDirections: ['agentic-ai'], source, config, timezone: 'Asia/Shanghai' });
  assert.equal(p1.id, 'arxiv-2612.50001');
  assert.equal(p1.isFixture, false);
  assert.equal(p1.sourceId, 'arxiv');
  assert.equal(p1.primaryDirection, 'agentic-ai');
  assert.deepEqual(p1.directionIds, ['agentic-ai']);
  assert.equal(p1.classification.method, 'keyword-rules');
  assert.ok(p1.classification.matchedKeywords.includes('agent harness'));
  assert.equal(p1.links.paper, `${base}/abs/2612.50001v1`);
  assert.equal(p1.links.arxiv, `${base}/abs/2612.50001`);
  assert.equal(p1.links.html, `${base}/html/2612.50001v1`);
  assert.equal(p1.publishedAt, '2026-12-27');
  assert.equal(p1.readingStatus, 'materials_missing');
  assert.match(p1.task, /^Agentic AI · arXiv cs\.CL$/);
  assert.ok(p1.problemSignature.startsWith('LLM agents rely on external harnesses'));

  // UTC 晚间发布的论文按 Asia/Shanghai 归入次日
  const late = { ...entries[0], id: '2612.50009v1', arxivId: '2612.50009', publishedAtRaw: '2026-12-24T18:59:52Z' };
  const pLate = arxivEntryToPaper({ entry: late, source, config, timezone: 'Asia/Shanghai' });
  assert.equal(pLate.publishedAt, '2026-12-25');
  assert.equal(arxivEntryToPaper({ entry: late, source, config, timezone: 'UTC' }).publishedAt, '2026-12-24');

  const p2 = arxivEntryToPaper({ entry: entries[1], queryDirection: 'vla', queryDirections: ['vla'], source, config });
  assert.equal(p2.primaryDirection, 'wam');
  assert.ok(p2.directionIds.includes('wam'));

  const p4 = arxivEntryToPaper({ entry: entries[3], queryDirection: 'llm-foundations', queryDirections: ['llm-foundations'], source, config });
  assert.equal(p4.primaryDirection, 'llm-foundations');

  // 没有任何关键词命中时按主分类默认方向兜底
  const fallback = classifyArxivPaper({ title: 'Depth Completion from Sparse LiDAR', abstract: 'We estimate dense depth from sparse LiDAR returns.', categories: ['cs.CV'], primaryCategory: 'cs.CV', source, config });
  assert.equal(fallback.primaryDirection, 'vlm');
  assert.equal(fallback.method, 'fallback');

  // 回归（真实论文 arxiv-2612.41457）：cs.CV 场景图综述曾被泛词 foundation model / test-time 归到 llm-foundations
  const sceneGraph = classifyArxivPaper({
    title: 'Rethinking Scene Graphs in the Foundation Model Era: From Visual Relations to World-State Abstractions',
    abstract:
      'Scene graphs were introduced to describe the objects in an image and the relations between them. Multimodal foundation models, in contrast, are trained to answer questions about objects, their attributes, and their relations without explicit scene graphs. This survey examines that question for scene graphs extracted at test time to reason or act, and for those used in training.',
    categories: ['cs.CV'],
    primaryCategory: 'cs.CV',
    queryDirection: 'vlm',
    source,
    config,
  });
  assert.equal(sceneGraph.primaryDirection, 'vlm');
  assert.deepEqual(sceneGraph.directionIds, ['vlm']);
  assert.equal(sceneGraph.method, 'keyword-rules');
  assert.ok(sceneGraph.matchedKeywords.includes('scene graph'));
  assert.ok(sceneGraph.matchedKeywords.includes('multimodal foundation model'));
  assert.ok(sceneGraph.scores.vlm > sceneGraph.scores['llm-foundations'], '具体方向词应压过泛词');

  // 泛词降权 + 分类先验：只命中泛词（foundation model / test-time / alignment）时不压过 arXiv 主分类默认方向
  const genericOnly = classifyArxivPaper({
    title: 'A Survey of Foundation Models for Test-Time Adaptation',
    abstract: 'We review foundation models and alignment methods.',
    categories: ['cs.CV'],
    primaryCategory: 'cs.CV',
    queryDirection: null,
    source,
    config,
  });
  assert.equal(genericOnly.primaryDirection, 'vlm');
  assert.equal(genericOnly.method, 'category-prior');
  assert.deepEqual(genericOnly.directionIds, ['vlm', 'llm-foundations']);
  assert.equal(genericOnly.scores['llm-foundations'], 4, '泛词标题命中按 1 计、摘要最多 2 计，不再 ×3 压过具体词');
  assert.ok(genericOnly.matchedKeywords.includes('foundation model'));

  assert.equal(firstSentence('Short.'), 'Short.');
  assert.equal(firstSentence('This is the first sentence. This is the second one.'), 'This is the first sentence.');
  assert.ok(firstSentence('word '.repeat(80), 60).length <= 61);
});

test('HTML 正文提取：取 article 正文、剥离脚本/导航、保留公式 alttext 并整理表格', () => {
  const html = latexmlHtml(ENTRIES[0]);
  const text = htmlToText(html);
  assert.ok(text.includes('ISAC: An Agent Harness Benchmark for Tool-Using LLM Agents'));
  assert.ok(text.includes('Tool-using agents rarely fail in a single clean step.'));
  assert.ok(text.includes('# 1 Introduction'));
  assert.ok(text.includes('$p = 1 - (1 - q)^{k}$'));
  assert.ok(text.includes('ISAC | 72.5'));
  assert.ok(text.includes('图注：Figure 1: Overview of the ISAC harness'));
  assert.ok(!text.includes('SHOULD_NOT_APPEAR'), '脚本与站点导航不应进入正文');
  assert.ok(!text.includes('color: red'));
  assert.ok(text.length > 300);

  // 数学 alttext 里的 < / > 先转义，去标签时不会把后文吞掉（2026-12-31 49125 正文缺句回归）
  const lessThanHtml =
    '<article><p>(where <math alttext="|\\mathcal{S}^{\\prime}|&lt;|\\mathcal{S}|"><semantics><annotation encoding="application/x-tex">|\\mathcal{S}^{\\prime}|&lt;|\\mathcal{S}|</annotation></semantics></math>), together cover the parent’s images and nothing else. A <em>concrete node</em> (<math alttext="|\\mathcal{S}|=l"><semantics></semantics></math>) cannot shrink at its level.</p></article>';
  const lessText = htmlToText(lessThanHtml);
  assert.ok(lessText.includes('$|\\mathcal{S}^{\\prime}|<|\\mathcal{S}|$'));
  assert.ok(
    lessText.includes('together cover the parent’s images and nothing else. A concrete node ( $|\\mathcal{S}|=l$ ) cannot shrink at its level.'),
  );
});

test('PDF 文本提取：ObjStm 压缩对象流、FlateDecode、ToUnicode bfrange/bfchar、Type0 双字节与 TJ 间距', () => {
  const pdf = buildTestPdf(PDF_LINES, [tjLine()]);
  const result = pdfToText(pdf);
  assert.equal(result.pages, 1);
  assert.ok(result.text.includes('Robotic World Models with Action Tokens'));
  assert.ok(result.text.includes('We study robot manipulation policies that predict future video frames before acting.'));
  assert.match(result.text, /before acting\.\nOur motion world model/);
  assert.ok(result.text.includes('a clear gain \u2014 over ten points \u2014 on the hardest split.'));
  assert.ok(result.text.includes('This is'), 'TJ 数字调整应产生空格');
  assert.ok(result.chars > 300);

  assert.throws(() => pdfToText(Buffer.from('hello world')), (error) => error instanceof PdfError && error.code === 'NOT_PDF');
  const encrypted = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.from('trailer << /Encrypt 1 0 R >>\n%%EOF\n')]);
  assert.throws(() => pdfToText(encrypted), (error) => error instanceof PdfError && error.code === 'PDF_ENCRYPTED');
  // 只有对象、没有可提取文本
  const emptyPdf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 10 10] >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n', 'latin1');
  assert.throws(() => pdfToText(emptyPdf), (error) => error instanceof PdfError && error.code === 'PDF_NO_TEXT');
});

test('live 来源采集：ArXiv 查询（5xx 重试）、HTML 优先、PDF 回退、失败留状态、候选上限与缓存', async () => {
  const fake = await createFakeArxiv();
  const tempRoot = await makeTempRoot();
  try {
    const config = await loadConfig(tempRoot);
    await withEnv(
      {
        ARXIV_API_URL: `${fake.base}/api/query`,
        ARXIV_API_DELAY_MS: '0',
        ARXIV_DOWNLOAD_DELAY_MS: '0',
        ARXIV_RETRY_BASE_DELAY_MS: '0',
        ARXIV_MAX_RETRIES: '2',
        ARXIV_MAX_CANDIDATES: '8',
        TRACKER_FULLTEXT: undefined,
      },
      async () => {
        const collection = await collectSources(config, { root: tempRoot, issueDate: DATE, dataMode: 'live', timezone: 'Asia/Shanghai', windowDays: 5 });
        assert.equal(collection.isFixture, false);
        assert.equal(collection.papers.length, 4, '选中 3 篇窗口内论文 + 1 篇窗口外论文');
        assert.equal(collection.sourceRuns.length, 2);
        const arxivRun = collection.sourceRuns.find((run) => run.sourceId === 'arxiv');
        assert.equal(arxivRun.status, 'success');
        assert.equal(arxivRun.fetched, 4);
        assert.equal(arxivRun.inWindow, 3);
        assert.equal(arxivRun.selected, 3);
        assert.equal(arxivRun.fulltext.html, 1);
        assert.equal(arxivRun.fulltext.pdf, 1);
        assert.equal(arxivRun.fulltext.failed, 1);
        assert.equal(arxivRun.queries.length, 4);
        assert.equal(arxivRun.queries[1].name, 'VLM（cs.CV）');
        assert.ok(arxivRun.queries[1].url.includes('submittedDate'));
        assert.ok(arxivRun.note.includes('全文获取成功 2 篇'));
        assert.equal(fake.state.apiHits, 5, '首次 503 重试 1 次 + 4 个查询各 1 次（查询为串行）');
        const unconfigured = collection.sourceRuns.find((run) => run.sourceId === 'openreview-live');
        assert.equal(unconfigured.status, 'unconfigured');

        const byId = new Map(collection.papers.map((paper) => [paper.id, paper]));
        const p1 = byId.get('arxiv-2612.50001');
        assert.equal(p1.readingStatus, 'full');
        assert.equal(p1.fullTextPath, 'content/fulltext/arxiv-2612.50001.txt');
        assert.equal(p1.fulltext.source, 'arxiv-html');
        const p1Text = await fs.readFile(path.join(tempRoot, p1.fullTextPath), 'utf8');
        assert.ok(p1Text.includes('The harness records every tool call'));
        assert.ok(!p1Text.includes('SHOULD_NOT_APPEAR'));

        const p2 = byId.get('arxiv-2612.50002');
        assert.equal(p2.readingStatus, 'full');
        assert.equal(p2.fulltext.source, 'arxiv-pdf');
        const p2Text = await fs.readFile(path.join(tempRoot, p2.fullTextPath), 'utf8');
        assert.ok(p2Text.includes('discrete action tokens'));
        assert.equal(p2.fulltext.pages, 1);

        // 缓存元数据：下载成功后旁边写入 .meta.json，记录原始来源与 URL
        const p1MetaPath = path.join(tempRoot, 'content', 'fulltext', 'arxiv-2612.50001.meta.json');
        const p2MetaPath = path.join(tempRoot, 'content', 'fulltext', 'arxiv-2612.50002.meta.json');
        const p1Meta = JSON.parse(await fs.readFile(p1MetaPath, 'utf8'));
        assert.equal(p1Meta.source, 'arxiv-html');
        assert.ok(p1Meta.url.endsWith('/html/2612.50001v1'));
        assert.equal(p1Meta.paperId, 'arxiv-2612.50001');
        assert.equal(p1Meta.schemaVersion, 1);
        const p2Meta = JSON.parse(await fs.readFile(p2MetaPath, 'utf8'));
        assert.equal(p2Meta.source, 'arxiv-pdf');
        assert.ok(p2Meta.url.endsWith('/pdf/2612.50002v1'));
        assert.equal(p2Meta.pages, 1);
        assert.ok(p2Meta.attempts.some((a) => a.kind === 'html' && a.status === 'unavailable'), '原始尝试记录应写入元数据');
        assert.ok(p2Meta.attempts.some((a) => a.kind === 'pdf' && a.status === 'success'));

        const p3 = byId.get('arxiv-2612.50003');
        assert.equal(p3.readingStatus, 'materials_missing');
        assert.match(p3.unresolvedReason, /论文全文获取失败/);
        assert.equal(p3.fulltext.failed, true);
        assert.ok(p3.fulltext.attempts.some((a) => a.kind === 'html' && a.status === 'unavailable'));
        assert.ok(p3.fulltext.attempts.some((a) => a.kind === 'pdf' && a.status === 'unavailable'));

        // 窗口外论文不下载全文
        assert.ok(!fake.state.requests.some((p) => p.includes('2612.50004')));

        // 候选上限：只保留最新 2 篇，其余记录在 cappedOut
        // （本段只验证按发布时间截取；临时关闭生产配置里的每方向保底，保底行为由后面的独立用例覆盖）
        fake.state.flaky = false;
        fake.state.requests.length = 0;
        config.sourceById.get('arxiv').directionMinimums = {};
        const strict = await withEnv({ ARXIV_MAX_CANDIDATES: '2' }, () =>
          collectSources(config, { root: tempRoot, issueDate: DATE, dataMode: 'live', timezone: 'Asia/Shanghai', windowDays: 5 }),
        );
        const strictRun = strict.sourceRuns.find((run) => run.sourceId === 'arxiv');
        assert.equal(strict.papers.filter((paper) => paper.publishedAt >= '2026-12-23').length, 2);
        assert.equal(strictRun.cappedOut.length, 1);
        assert.equal(strictRun.cappedOut[0].paperId, 'arxiv-2612.50003');
        assert.ok(strictRun.note.includes('受候选上限 2 限制'));
        assert.equal(strictRun.fulltext.cached, 2, '已保存的全文文本应复用缓存');
        assert.ok(!fake.state.requests.some((p) => p.startsWith('/html/')), '命中缓存时不应重新下载');

        // 复跑命中缓存后，原始来源（arxiv-html / arxiv-pdf）、URL、页数、抓取时间不能丢
        const strictById = new Map(strict.papers.map((paper) => [paper.id, paper]));
        const p1c = strictById.get('arxiv-2612.50001');
        assert.equal(p1c.fulltext.source, 'arxiv-html', '缓存命中后应保留原始来源');
        assert.equal(p1c.fulltext.url, p1.fulltext.url);
        assert.equal(p1c.fulltext.cached, true);
        assert.equal(p1c.fulltext.fetchedAt, p1.fulltext.fetchedAt);
        assert.ok(p1c.fulltext.cachedAt);
        assert.ok(p1c.fulltext.attempts.some((a) => a.kind === 'cache' && a.message.includes('arxiv-html')));
        const p2c = strictById.get('arxiv-2612.50002');
        assert.equal(p2c.fulltext.source, 'arxiv-pdf', 'PDF 回退获取的论文缓存后仍应是 arxiv-pdf');
        assert.equal(p2c.fulltext.url, p2.fulltext.url);
        assert.equal(p2c.fulltext.pages, 1);
        assert.equal(p2c.fulltext.cached, true);

        // 缺少 .meta.json 的旧缓存：如实退化为 source='cache'，不臆造来源
        await fs.rm(p1MetaPath);

        // 部分查询失败：仍算成功来源，但如实记录失败查询
        fake.state.failCv = true;
        const partial = await withEnv({}, () =>
          collectSources(config, { root: tempRoot, issueDate: DATE, dataMode: 'live', timezone: 'Asia/Shanghai', windowDays: 5 }),
        );
        const partialRun = partial.sourceRuns.find((run) => run.sourceId === 'arxiv');
        assert.equal(partialRun.status, 'success');
        assert.equal(partialRun.queries.filter((q) => q.status === 'failed').length, 1);
        assert.ok(partialRun.note.includes('部分查询失败'));
        const partialById = new Map(partial.papers.map((paper) => [paper.id, paper]));
        const p1Legacy = partialById.get('arxiv-2612.50001');
        assert.equal(p1Legacy.fulltext.cached, true);
        assert.equal(p1Legacy.fulltext.source, 'cache', '缺少元数据的旧缓存应如实标记为 cache');
        assert.ok(p1Legacy.fulltext.attempts[0].message.includes('缺少 .meta.json'));
        assert.equal(partialById.get('arxiv-2612.50002').fulltext.source, 'arxiv-pdf', '有元数据的缓存仍保留原始来源');
        fake.state.failCv = false;

        // 全部查询失败：唯一启用的 live 来源失败 → 抛错说明全部真实来源均失败，不返回空期
        fake.state.failAll = true;
        await withEnv({ ARXIV_MAX_RETRIES: '0' }, async () => {
          await assert.rejects(
            () => collectSources(config, { root: tempRoot, issueDate: DATE, dataMode: 'live', timezone: 'Asia/Shanghai', windowDays: 5 }),
            (error) => /全部真实来源均失败/.test(error.message) && /HTTP 500/.test(error.message),
          );
        });
      },
    );
  } finally {
    await fake.close();
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

test('RSS/Atom feed 解析、HTML 摘要清洗、URL 规范化与环境覆盖', () => {
  const rss = parseFeed(fakeRssFeed());
  assert.equal(rss.format, 'rss');
  assert.equal(rss.title, 'Fake Lab Blog');
  assert.equal(rss.items.length, 6);
  const first = rss.items[0];
  assert.equal(first.title, 'New Vision-Language Model Improves Chart Grounding');
  assert.equal(first.link, 'https://example.org/news/vlm-chart?utm_source=rss&utm_medium=feed');
  assert.ok(first.summary.includes('vision-language model'));
  assert.ok(first.summary.includes('chart grounding & code'));
  assert.ok(!first.summary.includes('window.bad'), '脚本内容不应进入摘要');
  assert.ok(!first.summary.includes('<'));
  assert.ok(first.publishedAtRaw.includes('27 Dec 2026'));
  assert.equal(rss.items[1].summary, '', '没有摘要的条目保持空字符串，由适配器如实说明');

  const atom = parseFeed(fakeAtomFeed());
  assert.equal(atom.format, 'atom');
  assert.equal(atom.title, 'Fake Events Atom');
  assert.equal(atom.items.length, 3);
  assert.equal(atom.items[0].link, 'https://example.org/news/robot-benchmark?utm_campaign=atom');
  assert.ok(atom.items[0].summary.includes('The consortium published an open robot manipulation benchmark.'));
  assert.ok(!atom.items[0].summary.includes('<p>'), 'Atom 实体转义 HTML 应清洗为纯文本');
  assert.equal(atom.items[1].publishedAtRaw, '2026-12-27T01:00:00Z');

  const rdf = parseFeed('<rdf:RDF><channel><title>RDF Feed</title></channel><item><title>RDF 条目标题示例</title><link>https://example.org/rdf-item</link><dc:date>2026-12-27T00:00:00Z</dc:date></item></rdf:RDF>');
  assert.equal(rdf.format, 'rss');
  assert.equal(rdf.items.length, 1);
  assert.equal(rdf.items[0].title, 'RDF 条目标题示例');

  assert.throws(() => parseFeed('<html><body>not a feed</body></html>'), /不是 RSS\/Atom feed/);
  assert.throws(() => parseFeed(''), /为空/);

  assert.equal(cleanFeedText('<p>Hello &amp; <b>world</b></p>', 200), 'Hello & world');
  assert.ok(cleanFeedText('word '.repeat(200), 120).endsWith('…'));

  assert.equal(canonicalFeedUrl('https://Example.org/a/b/?utm_source=x&id=2#frag'), 'https://example.org/a/b?id=2');
  assert.equal(canonicalFeedUrl('http://example.org/'), 'http://example.org/');

  const overridden = resolveFeedSettings(
    { id: 'my-feed', feedUrl: 'https://example.org/rss', kind: 'blog' },
    { FEED_URL_MY_FEED: 'https://mirror.example.org/rss' },
  );
  assert.equal(overridden.feedUrl, 'https://mirror.example.org/rss');
  assert.equal(overridden.intelKind, 'progress');
  assert.equal(resolveFeedSettings({ id: 'x', kind: 'events' }).intelKind, 'event');
  assert.equal(resolveFeedSettings({ id: 'y' }, {}).feedUrl, '');
  assert.equal(resolveFeedSettings({ id: 'y', windowDays: 2 }).windowDays, 2, '单个来源可用 source.windowDays 覆盖情报窗口');
  assert.equal(resolveFeedSettings({ id: 'y' }).windowDays, null, '未配置 source.windowDays 时沿用全局情报窗口');
});

test('live 情报来源：RSS/Atom feed 抓取、窗口过滤、摘要清洗、关键词归类、单来源与跨源合并、失败留状态', async () => {
  const fake = await createFakeFeeds();
  const feedSources = [
    {
      id: 'fake-rss',
      name: 'Fake RSS 博客',
      kind: 'blog',
      adapter: 'feeds',
      modes: ['live'],
      enabled: true,
      feedUrl: `${fake.base}/rss.xml`,
      intelKind: 'update',
      defaultDirection: 'ai-dynamics',
      maxItems: 3,
      maxSummaryChars: 200,
    },
    {
      id: 'fake-atom',
      name: 'Fake Atom 会议',
      kind: 'events',
      adapter: 'feeds',
      modes: ['live'],
      enabled: true,
      feedUrl: `${fake.base}/atom.xml`,
      intelKind: 'event',
      defaultDirection: 'embodied-dynamics',
      maxItems: 5,
    },
    {
      id: 'fake-fail',
      name: 'Fake 失败源',
      kind: 'news',
      adapter: 'feeds',
      modes: ['live'],
      enabled: true,
      feedUrl: `${fake.base}/fail.xml`,
      request: { maxRetries: 0, retryBaseDelayMs: 0, timeoutMs: 5000 },
    },
    {
      id: 'fake-bad',
      name: 'Fake 非 feed 源',
      kind: 'news',
      adapter: 'feeds',
      modes: ['live'],
      enabled: true,
      feedUrl: `${fake.base}/notfeed.xml`,
      request: { maxRetries: 0, retryBaseDelayMs: 0, timeoutMs: 5000 },
    },
    {
      id: 'fake-off',
      name: 'Fake 未启用源',
      kind: 'news',
      adapter: 'feeds',
      modes: ['live'],
      enabled: false,
      feedUrl: `${fake.base}/rss.xml`,
      note: '测试未配置状态',
    },
  ];
  const tempRoot = await makeTempRoot({ feedSources, feedOnly: true });
  try {
    const config = await loadConfig(tempRoot);
    await withEnv({ FEED_RETRY_BASE_DELAY_MS: '0' }, async () => {
      const collection = await collectSources(config, { root: tempRoot, issueDate: DATE, dataMode: 'live', timezone: 'Asia/Shanghai', windowDays: 5 });
      assert.equal(collection.isFixture, false);
      assert.equal(collection.papers.length, 0);
      assert.equal(collection.sourceRuns.length, 5);

      const rssRun = collection.sourceRuns.find((run) => run.sourceId === 'fake-rss');
      assert.equal(rssRun.status, 'success');
      assert.equal(rssRun.adapter, 'feeds');
      assert.equal(rssRun.paperCount, 0);
      assert.equal(rssRun.fetched, 6);
      assert.equal(rssRun.inWindow, 4);
      assert.equal(rssRun.selected, 3);
      assert.equal(rssRun.intelCount, 3);
      assert.equal(rssRun.feed.format, 'rss');
      assert.equal(rssRun.feed.title, 'Fake Lab Blog');
      assert.equal(rssRun.cappedOut.length, 1);
      assert.ok(rssRun.cappedOut[0].title.includes('Robot Grasping Dataset'));
      assert.ok(rssRun.skipped.some((s) => s.reason.includes('发布时间缺失')));
      assert.ok(rssRun.note.includes('受上限 3 限制'));
      assert.ok(rssRun.note.includes('single_source'));

      const atomRun = collection.sourceRuns.find((run) => run.sourceId === 'fake-atom');
      assert.equal(atomRun.status, 'success');
      assert.equal(atomRun.fetched, 3);
      assert.equal(atomRun.inWindow, 2);
      assert.equal(atomRun.selected, 2);
      assert.equal(atomRun.intelCount, 2, '合并后按最终情报回算：ICRA 条目 + 合并条目');

      const failRun = collection.sourceRuns.find((run) => run.sourceId === 'fake-fail');
      assert.equal(failRun.status, 'failed');
      assert.match(failRun.error, /HTTP 500/);
      const badRun = collection.sourceRuns.find((run) => run.sourceId === 'fake-bad');
      assert.equal(badRun.status, 'failed');
      assert.match(badRun.error, /不是 RSS\/Atom feed/);
      const offRun = collection.sourceRuns.find((run) => run.sourceId === 'fake-off');
      assert.equal(offRun.status, 'unconfigured');
      assert.equal(offRun.note, '测试未配置状态');
      assert.ok(!fake.requests.includes('/rss.xml') || fake.requests.filter((p) => p === '/rss.xml').length === 1, '未启用来源不应发起请求');

      // 5 条选中条目中，跨源同链接合并为 1 条 → 最终 4 条情报
      assert.equal(collection.intel.length, 4);
      const byTitle = new Map(collection.intel.map((item) => [item.title, item]));

      const vlmItem = byTitle.get('New Vision-Language Model Improves Chart Grounding');
      assert.ok(vlmItem, '窗口内条目应生成情报');
      assert.match(vlmItem.id, /^intel-fake-rss-[0-9a-f]{10}$/);
      assert.equal(vlmItem.kind, 'update');
      assert.equal(vlmItem.verification, 'single_source');
      assert.deepEqual(vlmItem.directionIds, ['vlm']);
      assert.equal(vlmItem.publishedAt, '2026-12-27');
      assert.equal(vlmItem.sources.length, 1);
      assert.equal(vlmItem.sources[0].sourceId, 'fake-rss');
      assert.equal(vlmItem.sources[0].name, 'Fake RSS 博客');
      assert.equal(vlmItem.sources[0].url, 'https://example.org/news/vlm-chart?utm_source=rss&utm_medium=feed');
      assert.ok(vlmItem.whatHappened.includes('vision-language model'));
      assert.ok(vlmItem.whatHappened.includes('chart grounding & code'));
      assert.ok(!vlmItem.whatHappened.includes('window.bad'));
      assert.ok(vlmItem.whyItMatters.includes('VLM'));
      assert.ok(vlmItem.whyItMatters.includes('vision-language model'));
      assert.ok(vlmItem.evidenceNote.includes('single_source'));
      assert.ok(vlmItem.evidenceNote.includes('2026-12-27'));
      assert.equal(vlmItem.classification.method, 'keyword-rules');

      const noSummaryItem = byTitle.get('Agentic Tool Use Report Released');
      assert.ok(noSummaryItem.whatHappened.includes('未附带摘要正文'), '无摘要条目应如实说明，不补写内容');
      assert.ok(noSummaryItem.whyItMatters.includes('Agentic AI'));
      assert.ok(noSummaryItem.whyItMatters.includes('tool use'));
      assert.equal(noSummaryItem.publishedAt, '2026-12-27');

      const merged = byTitle.get('Robotics Consortium Announces Open Robot Manipulation Benchmark');
      assert.ok(merged);
      assert.equal(merged.verification, 'corroborated', '两个来源出现同一链接应合并并标记多来源');
      assert.equal(merged.sources.length, 2);
      assert.deepEqual(merged.sources.map((s) => s.sourceId).sort(), ['fake-atom', 'fake-rss']);
      assert.ok(merged.sources.every((s) => s.publishedAt === '2026-12-26'));
      assert.ok(merged.evidenceNote.includes('2 个独立来源'));
      assert.ok(merged.evidenceNote.includes('Fake Atom 会议'));
      assert.ok(merged.evidenceNote.includes('Fake RSS 博客'));
      assert.ok(merged.directionIds.includes('vla'));
      assert.ok(merged.classification.matchedKeywords.includes('robot manipulation'));

      const eventItem = byTitle.get('ICRA 2027 Workshop on Embodied World Models');
      assert.ok(eventItem);
      assert.equal(eventItem.kind, 'event');
      assert.equal(eventItem.verification, 'single_source');
      assert.equal(eventItem.primaryDirection, 'wam');
      assert.equal(eventItem.publishedAt, '2026-12-27');
      assert.equal(eventItem.sources[0].sourceId, 'fake-atom');
      assert.ok(eventItem.whatHappened.includes('CALL FOR PAPERS: embodied world models for robot learning.'));
      assert.ok(!eventItem.whatHappened.includes('<'));

      const oldItem = collection.intel.find((item) => item.title.includes('Old Scaling Law'));
      assert.equal(oldItem, undefined, '窗口外条目不应返回');
      const undated = collection.intel.find((item) => item.title.includes('Undated'));
      assert.equal(undated, undefined, '缺少发布时间的条目应跳过并记录');
    });
  } finally {
    await fake.close();
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

test('live 模式全链路：真实来源采集 → 全文材料 → LLM 阅读 → 校验 → 发布站点', async () => {
  const fake = await createFakeArxiv();
  const feeds = await createFakeFeeds();
  const llm = await createFakeLlm(({ body }) => {
    const info = promptInfo(body.messages);
    return { content: JSON.stringify(validPayload(info.mode, info.material)) };
  });
  const feedSources = [
    {
      id: 'fake-news',
      name: 'Fake News Feed',
      kind: 'news',
      adapter: 'feeds',
      modes: ['live'],
      enabled: true,
      feedUrl: `${feeds.base}/rss.xml`,
      intelKind: 'update',
      defaultDirection: 'ai-dynamics',
      maxItems: 3,
    },
  ];
  const tempRoot = await makeTempRoot({ feedSources });
  try {
    await withEnv(
      {
        ARXIV_API_URL: `${fake.base}/api/query`,
        ARXIV_API_DELAY_MS: '0',
        ARXIV_DOWNLOAD_DELAY_MS: '0',
        ARXIV_RETRY_BASE_DELAY_MS: '0',
        ARXIV_MAX_RETRIES: '2',
        ARXIV_MAX_CANDIDATES: '8',
        TRACKER_FULLTEXT: undefined,
        FEED_RETRY_BASE_DELAY_MS: '0',
        LLM_BASE_URL: llm.url,
        LLM_API_KEY: 'test-key',
        LLM_MODEL: 'fake-live-model',
        LLM_MAX_REPAIRS: '0',
        TRACKER_READER: undefined,
      },
      async () => {
        const result = await runDaily({ root: tempRoot, date: DATE, live: true, build: true });
        const { generated, validation } = result;
        assert.equal(validation.ok, true, `校验应通过：${validation.errors.join('；')}`);
        assert.equal(generated.dataMode, 'live');
        assert.equal(generated.isFixture, false);
        assert.equal(generated.papers.length, 2);
        assert.deepEqual(generated.papers.map((paper) => paper.id).sort(), ['arxiv-2612.50001', 'arxiv-2612.50002']);
        assert.equal(generated.unresolvedCandidates.length, 1);
        const unresolved = generated.unresolvedCandidates[0];
        assert.equal(unresolved.paperId, 'arxiv-2612.50003');
        assert.equal(unresolved.status, 'materials_missing');
        assert.match(unresolved.reason, /论文全文获取失败/);
        assert.deepEqual(generated.manifest.candidatePaperIds, ['arxiv-2612.50001', 'arxiv-2612.50002', 'arxiv-2612.50003']);
        assert.ok(generated.manifest.excludedOutsideWindow.some((entry) => entry.paperId === 'arxiv-2612.50004'));
        assert.equal(generated.manifest.givenCandidates, false);
        assert.equal(generated.manifest.readerInfo.kind, 'llm');
        assert.equal(generated.manifest.readerInfo.model, 'fake-live-model');
        assert.equal(generated.manifest.readerFailures.length, 0);
        assert.equal(generated.series.length, 0);
        assert.equal(generated.intel.length, 3, 'feed 抓取到 3 条窗口内情报并通过校验');
        assert.deepEqual(
          generated.intel.map((item) => item.verification),
          ['single_source', 'single_source', 'single_source'],
        );
        assert.ok(generated.intel.some((item) => item.title === 'New Vision-Language Model Improves Chart Grounding'));
        assert.equal(generated.sourceSummary.total, 3);
        assert.equal(generated.sourceSummary.success, 2);
        assert.equal(generated.sourceSummary.failed, 0);
        assert.equal(generated.sourceSummary.unconfigured, 1);
        assert.equal(generated.sources.find((run) => run.sourceId === 'arxiv').status, 'success');
        assert.equal(generated.sources.find((run) => run.sourceId === 'fake-news').status, 'success');
        assert.equal(generated.sources.find((run) => run.sourceId === 'fake-news').intelCount, 3);
        assert.equal(generated.sources.find((run) => run.sourceId === 'openreview-live').status, 'unconfigured');
        assert.ok(generated.manifest.knownLimitations.some((line) => line.includes('关键词规则')));
        assert.ok(generated.issue.summary.includes('真实来源采集'));

        // 阅读材料来自下载并文本化后的全文（HTML 与 PDF 各自命中一次以上）
        const materials = llm.calls.map((call) => promptInfo(call.body.messages));
        assert.equal(materials.length, 4, '2 篇论文 × (single + radar)');
        const p1Material = materials.find((info) => info.paperId === 'arxiv-2612.50001' && info.mode === 'single')?.material || '';
        assert.ok(p1Material.includes('The harness records every tool call'), 'HTML 文本应进入阅读材料');
        assert.ok(p1Material.includes('全文来源：content/fulltext/arxiv-2612.50001.txt'));
        const p2Material = materials.find((info) => info.paperId === 'arxiv-2612.50002' && info.mode === 'radar')?.material || '';
        assert.ok(p2Material.includes('discrete action tokens'), 'PDF 文本应进入阅读材料');

        // 全文落盘与站点产物
        const p1File = await fs.readFile(path.join(tempRoot, 'content', 'fulltext', 'arxiv-2612.50001.txt'), 'utf8');
        assert.ok(p1File.length > 300);
        const radarHtml = await fs.readFile(path.join(tempRoot, 'dist', 'radar', '2026-12-28', 'index.html'), 'utf8');
        assert.ok(radarHtml.includes('ISAC: An Agent Harness Benchmark for Tool-Using LLM Agents'));
        assert.ok(radarHtml.includes('A Vision-Language Model for Chart Understanding'));
        assert.ok(radarHtml.includes('arXiv'));
        assert.ok(radarHtml.includes('New Vision-Language Model Improves Chart Grounding'), '情报条目应渲染到 radar 页面');
        assert.ok(radarHtml.includes('Fake News Feed'), '来源状态表应包含 feed 来源');
        const radarMd = await fs.readFile(path.join(tempRoot, 'dist', 'downloads', 'md', 'radar-2026-12-28.md'), 'utf8');
        assert.ok(radarMd.includes('New Vision-Language Model Improves Chart Grounding'));
        assert.ok(radarMd.includes('single_source'));
        const sourcesHtml = await fs.readFile(path.join(tempRoot, 'dist', 'sources', 'index.html'), 'utf8');
        assert.ok(sourcesHtml.includes('arXiv'));
        assert.ok(sourcesHtml.includes('llm:fake-live-model'));
        const runReport = JSON.parse(await fs.readFile(path.join(tempRoot, 'content', 'runs', '2026-12-28.json'), 'utf8'));
        assert.equal(runReport.dataMode, 'live');
        assert.equal(runReport.manifest.readerInfo.kind, 'llm');
        assert.deepEqual(runReport.manifest.readingCache, { hits: 0, generated: 4 });

        // 复跑同一期：LLM 阅读稿命中缓存，不再重复调用模型；原始生成元数据留在 .meta.json 与 generation 中
        const second = await runDaily({ root: tempRoot, date: DATE, live: true, build: true });
        assert.equal(second.validation.ok, true, `复跑校验应通过：${second.validation.errors.join('；')}`);
        assert.equal(llm.calls.length, 4, '复跑应复用缓存阅读稿，不重复调用模型');
        assert.deepEqual(second.generated.manifest.readingCache, { hits: 4, generated: 0 });
        const cachedSingle = second.generated.readings.single['arxiv-2612.50001'];
        assert.equal(cachedSingle.generation.cached, true);
        assert.equal(cachedSingle.generation.model, 'fake-live-model');
        assert.equal(cachedSingle.generation.usage.total_tokens, 160);
        assert.ok(cachedSingle.generation.generatedAt);
        assert.ok(cachedSingle.generation.cachedAt);
        assert.equal(cachedSingle.generation.materialSource, 'file:content/fulltext/arxiv-2612.50001.txt');
        const readingMeta = JSON.parse(
          await fs.readFile(path.join(tempRoot, 'content', 'llm-cache', 'arxiv-2612.50001__single.meta.json'), 'utf8'),
        );
        assert.equal(readingMeta.schemaVersion, 1);
        assert.equal(readingMeta.model, 'fake-live-model');
        assert.equal(readingMeta.materialSource, 'file:content/fulltext/arxiv-2612.50001.txt');
        assert.equal(readingMeta.materialOrigin.source, 'arxiv-html');
        assert.equal(readingMeta.materialOrigin.url, `${fake.base}/html/2612.50001v1`);
        assert.equal(readingMeta.usage.total_tokens, 160);
        assert.equal(readingMeta.attempts, 1);
        assert.ok(readingMeta.generatedAt);

        // 跨期去重：往期（2026-12-27）已收录 50001 与 1 条情报，再次运行同一期时两者都在进入本期前被剔除
        await fs.mkdir(path.join(tempRoot, 'content', 'issues'), { recursive: true });
        await fs.writeFile(
          path.join(tempRoot, 'content', 'issues', '2026-12-27.json'),
          JSON.stringify({ date: '2026-12-27', paperIds: ['arxiv-2612.50001'], intel: [{ id: generated.intel[0].id }] }, null, 2),
          'utf8',
        );
        const third = await runDaily({ root: tempRoot, date: DATE, live: true, build: true });
        assert.equal(third.validation.ok, true, `跨期去重后校验应通过：${third.validation.errors.join('；')}`);
        assert.deepEqual(third.generated.manifest.candidatePaperIds, ['arxiv-2612.50002', 'arxiv-2612.50003']);
        assert.deepEqual(third.generated.papers.map((paper) => paper.id), ['arxiv-2612.50002']);
        assert.deepEqual(third.generated.manifest.crossIssueDedupe.priorIssueDates, ['2026-12-27']);
        assert.equal(third.generated.manifest.crossIssueDedupe.excludedCoveredPaperIds[0].paperId, 'arxiv-2612.50001');
        assert.equal(third.generated.manifest.crossIssueDedupe.excludedPriorIntel.length, 1);
        assert.equal(third.generated.manifest.crossIssueDedupe.excludedPriorIntel[0].intelId, generated.intel[0].id);
        assert.equal(third.generated.intel.length, 2, '往期已发布的情报不再计入本期');
        assert.equal(third.generated.manifest.intelSourceCap.maxPerSource, 3);
        assert.equal(third.generated.manifest.window.days, 3, '论文窗口取 runtime.paperWindowDays');
        assert.equal(third.generated.manifest.window.intelDays, 5, '情报窗口取 runtime.intelWindowDays');
      },
    );
  } finally {
    await llm.close();
    await feeds.close();
    await fake.close();
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

test('arXiv 每方向保底与中文关键词：候选挑选先满足方向保底、中文标题可按中文关键词归类', async () => {
  const fake = await createFakeArxiv();
  const tempRoot = await makeTempRoot();
  try {
    const config = await loadConfig(tempRoot);
    const source = config.sourceById.get('arxiv');
    assert.deepEqual(source.directionMinimums, { 'llm-foundations': 3, vlm: 6, vla: 5, wam: 2, 'agentic-ai': 2 });
    assert.equal(config.runtime.maxPapersPerIssue, 26);
    assert.equal(source.maxCandidates, 26);
    assert.equal(source.fulltext.maxPapers, 26);
    assert.deepEqual(source.queries.map((q) => q.maxResults), [30, 40, 40, 30]);

    // 中文关键词归类（normalizeForMatch 保留 CJK 字符）
    const cjk = classifyArxivPaper({
      title: '新一代大模型推理框架开源发布',
      abstract: '该工作同时讨论具身智能与机械臂操作策略。',
      categories: [],
      primaryCategory: '',
      queryDirection: null,
      source,
      config,
    });
    assert.equal(cjk.method, 'keyword-rules');
    assert.equal(cjk.primaryDirection, 'llm-foundations');
    assert.ok(cjk.matchedKeywords.includes('大模型'));
    assert.ok(cjk.matchedKeywords.includes('具身智能'));

    await withEnv(
      {
        ARXIV_API_URL: `${fake.base}/api/query`,
        ARXIV_API_DELAY_MS: '0',
        ARXIV_DOWNLOAD_DELAY_MS: '0',
        ARXIV_RETRY_BASE_DELAY_MS: '0',
        ARXIV_MAX_RETRIES: '2',
        ARXIV_MAX_CANDIDATES: undefined,
        TRACKER_FULLTEXT: '0',
      },
      async () => {
        fake.state.flaky = false;
        // 候选上限 2、保底 agentic-ai 1 + vlm 1：按保底选中 50001 / 50003，纯按时间本应选中的 50002 被挤出
        source.maxCandidates = 2;
        source.fulltext.maxPapers = 2;
        source.directionMinimums = { 'agentic-ai': 1, vlm: 1 };
        const reserved = await collectSources(config, { root: tempRoot, issueDate: DATE, dataMode: 'live', timezone: 'Asia/Shanghai', windowDays: 5 });
        const run = reserved.sourceRuns.find((entry) => entry.sourceId === 'arxiv');
        assert.equal(run.status, 'success');
        assert.equal(run.selected, 2);
        assert.deepEqual(run.floorPicked, { vlm: 1, 'agentic-ai': 1 });
        assert.deepEqual(reserved.papers.filter((paper) => paper.publishedAt >= '2026-12-23').map((paper) => paper.id).sort(), ['arxiv-2612.50001', 'arxiv-2612.50003']);
        assert.equal(run.cappedOut.length, 1);
        assert.equal(run.cappedOut[0].paperId, 'arxiv-2612.50002');

        // 往期已收录的论文在候选挑选前剔除：剔除 50001 / 50003 后只剩 50002，保底方向无稿时自然跳过
        const excluded = await collectSources(config, {
          root: tempRoot,
          issueDate: DATE,
          dataMode: 'live',
          timezone: 'Asia/Shanghai',
          windowDays: 5,
          excludePaperIds: ['arxiv-2612.50001', 'arxiv-2612.50003'],
        });
        const excludedRun = excluded.sourceRuns.find((entry) => entry.sourceId === 'arxiv');
        assert.equal(excludedRun.status, 'success');
        assert.equal(excludedRun.excludedAlreadyCovered.length, 2);
        assert.ok(excludedRun.note.includes('候选挑选前已剔除'));
        assert.deepEqual(excluded.papers.filter((paper) => paper.publishedAt >= '2026-12-23').map((paper) => paper.id), ['arxiv-2612.50002']);
      },
    );
  } finally {
    await fake.close();
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

test('live 模式全部真实来源失败时抛出明确错误，不发布空期', async () => {
  const fake = await createFakeArxiv();
  fake.state.failAll = true;
  const tempRoot = await makeTempRoot();
  try {
    await withEnv(
      {
        ARXIV_API_URL: `${fake.base}/api/query`,
        ARXIV_API_DELAY_MS: '0',
        ARXIV_DOWNLOAD_DELAY_MS: '0',
        ARXIV_RETRY_BASE_DELAY_MS: '0',
        ARXIV_MAX_RETRIES: '0',
      },
      async () => {
        await assert.rejects(
          () => runDaily({ root: tempRoot, date: DATE, live: true, build: false }),
          (error) => /全部真实来源均失败/.test(error.message) && /HTTP 500/.test(error.message),
        );
      },
    );
    const files = await fs.readdir(path.join(tempRoot, 'content')).catch(() => []);
    assert.ok(!files.includes('issues'), '失败时不应写出期号内容');
  } finally {
    await fake.close();
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

test('live 模式同方向串讲：按主方向自动聚类、LLM 综合带证据边界、每篇生成 series 阅读稿、站点与复跑缓存', async () => {
  const seriesEntries = VLM_SERIES_ENTRIES;
  const fake = await createFakeArxiv({
    entries: seriesEntries,
    htmlIds: new Set(seriesEntries.map((entry) => entry.id)),
  });
  const paperIds = ['arxiv-2612.50011', 'arxiv-2612.50012'];
  const llm = await createFakeLlm(({ body }) => {
    const user = body.messages.find((message) => message.role === 'user')?.content || '';
    if (user.includes('任务类型：series-synthesis')) {
      return { content: JSON.stringify(seriesSynthesisPayload(paperIds)) };
    }
    const info = promptInfo(body.messages);
    return { content: JSON.stringify(validPayload(info.mode, info.material)) };
  });
  const tempRoot = await makeTempRoot();
  const SERIES_ID = 'series-2026-12-28-vlm';
  try {
    await withEnv(
      {
        ARXIV_API_URL: `${fake.base}/api/query`,
        ARXIV_API_DELAY_MS: '0',
        ARXIV_DOWNLOAD_DELAY_MS: '0',
        ARXIV_RETRY_BASE_DELAY_MS: '0',
        ARXIV_MAX_RETRIES: '2',
        ARXIV_MAX_CANDIDATES: '8',
        TRACKER_FULLTEXT: undefined,
        LLM_BASE_URL: llm.url,
        LLM_API_KEY: 'test-key',
        LLM_MODEL: 'fake-live-model',
        LLM_MAX_REPAIRS: '0',
        TRACKER_READER: undefined,
      },
      async () => {
        const result = await runDaily({ root: tempRoot, date: DATE, live: true, build: true });
        const { generated, validation } = result;
        assert.equal(validation.ok, true, `校验应通过：${validation.errors.join('；')}`);
        assert.equal(generated.papers.length, 2);
        assert.deepEqual(generated.papers.map((paper) => paper.id).sort(), paperIds);

        // 1) 同方向串讲：按主方向聚类，生成一份综合与每篇 series 阅读稿
        assert.equal(generated.series.length, 1);
        const series = generated.series[0];
        assert.equal(series.id, SERIES_ID);
        assert.equal(series.directionId, 'vlm');
        assert.deepEqual([...series.paperIds].sort(), paperIds);
        assert.equal(series.title, 'VLM 图表定位与空间推理：同一方向下的并行方案');
        assert.equal(series.comparisonRows.length, 3);
        for (const row of series.comparisonRows) {
          assert.ok(row.dimension);
          for (const id of paperIds) assert.ok(row.values[id], `比较维度 ${row.dimension} 缺 ${id}`);
        }
        assert.equal(series.synthesis.length, 2);
        assert.ok(series.synthesis[0].includes('细粒度视觉理解'));
        assert.equal(series.chooseGuide.length, 1);
        assert.equal(series.openQuestions.length, 1);
        assert.equal(series.evidenceBoundary.rankingPolicy, 'no_unified_leaderboard');
        assert.deepEqual(series.evidenceBoundary.inheritanceEdges, [], '没有证据不画继承箭头');
        assert.ok(series.evidenceBoundary.note.includes('没有证据表明存在继承或引用关系'));
        assert.equal(series.generation.model, 'fake-live-model');
        assert.equal(series.generation.cached, undefined);
        assert.equal(series.generation.attempts, 1);

        const seriesGroup = generated.readings.series[SERIES_ID];
        assert.ok(seriesGroup, '每篇论文都应有 series 阅读稿');
        for (const id of paperIds) {
          assert.equal(seriesGroup[id].mode, 'series');
          assert.equal(seriesGroup[id].seriesId, SERIES_ID);
          assert.equal(seriesGroup[id].sections.length, 8, 'series 仍覆盖八项信息底线');
        }

        assert.deepEqual(generated.manifest.seriesIds, [SERIES_ID]);
        assert.equal(generated.manifest.skippedSeries.length, 0);
        assert.deepEqual(generated.manifest.readingCache, { hits: 0, generated: 6 }, 'single + radar + series 各 2 篇');
        assert.equal(generated.manifest.seriesClustering.enabled, true);
        assert.equal(generated.manifest.seriesClustering.strategy, 'primary-direction');
        assert.equal(generated.manifest.seriesClustering.clusters.length, 1);
        assert.equal(generated.manifest.seriesClustering.clusters[0].seriesId, SERIES_ID);
        assert.equal(generated.manifest.seriesClustering.clusters[0].status, 'generated');
        assert.equal(generated.manifest.seriesClustering.clusters[0].reason, undefined);
        assert.equal(generated.manifest.seriesClustering.smallClusters.length, 0);
        assert.equal(generated.manifest.knownLimitations.some((line) => line.includes('尚未实现 live 模式自动聚类')), false);

        // 2) LLM 调用：2 篇 × (single + radar) + 1 次串讲综合 + 2 篇 series 阅读稿
        assert.equal(llm.calls.length, 7);
        const users = llm.calls.map((call) => call.body.messages.find((message) => message.role === 'user')?.content || '');
        const synthesisCalls = users.filter((user) => user.includes('任务类型：series-synthesis'));
        assert.equal(synthesisCalls.length, 1);
        assert.ok(synthesisCalls[0].includes(SERIES_ID));
        assert.ok(synthesisCalls[0].includes('共同方向：VLM（vlm）'));
        for (const id of paperIds) assert.ok(synthesisCalls[0].includes(id));
        assert.equal(users.filter((user) => user.includes('阅读模式：series')).length, 2);

        // 3) 串讲综合缓存与元数据
        const cachePath = path.join(tempRoot, 'content', 'llm-cache', `${SERIES_ID}__synthesis.json`);
        const metaPath = path.join(tempRoot, 'content', 'llm-cache', `${SERIES_ID}__synthesis.meta.json`);
        const synthesisMeta = JSON.parse(await fs.readFile(metaPath, 'utf8'));
        assert.equal(synthesisMeta.schemaVersion, 1);
        assert.equal(synthesisMeta.seriesId, SERIES_ID);
        assert.equal(synthesisMeta.model, 'fake-live-model');
        assert.equal(synthesisMeta.promptVersion, 'series-synthesis-v1');
        assert.equal(synthesisMeta.attempts, 1);
        assert.equal(synthesisMeta.usage.total_tokens, 160);
        assert.deepEqual([...synthesisMeta.paperIds].sort(), paperIds);
        assert.ok(synthesisMeta.generatedAt);
        assert.equal(synthesisMeta.savedPath, `content/llm-cache/${SERIES_ID}__synthesis.json`);
        const payloadJson = JSON.parse(await fs.readFile(cachePath, 'utf8'));
        assert.equal(payloadJson.seriesId, SERIES_ID);

        // 4) 站点与下载产物
        const seriesHtml = await fs.readFile(path.join(tempRoot, 'dist', 'series', SERIES_ID, 'index.html'), 'utf8');
        assert.ok(seriesHtml.includes(series.title));
        assert.ok(seriesHtml.includes(seriesSynthesisPayload(paperIds).synthesis[0]));
        assert.ok(seriesHtml.includes('证据边界'));
        assert.ok(seriesHtml.includes('不排统一榜'));
        for (const entry of seriesEntries) assert.ok(seriesHtml.includes(entry.title), `串讲页缺论文 ${entry.title}`);
        const seriesMd = await fs.readFile(path.join(tempRoot, 'dist', 'downloads', 'md', `series-${SERIES_ID}.md`), 'utf8');
        assert.ok(seriesMd.includes('# VLM 图表定位与空间推理：同一方向下的并行方案'));
        assert.ok(seriesMd.includes('## 综合判断'));
        assert.ok(seriesMd.includes('继承箭头：不绘制'));
        for (const entry of seriesEntries) assert.ok(seriesMd.includes(entry.title));
        const seriesIndex = await fs.readFile(path.join(tempRoot, 'dist', 'series', 'index.html'), 'utf8');
        assert.ok(seriesIndex.includes(series.title));

        // 5) 复跑同一期：LLM 阅读稿与串讲综合全部命中缓存，不重复调用模型；原始元数据不丢
        const metaBefore = await fs.readFile(metaPath, 'utf8');
        const second = await runDaily({ root: tempRoot, date: DATE, live: true, build: true });
        assert.equal(second.validation.ok, true, `复跑校验应通过：${second.validation.errors.join('；')}`);
        assert.equal(llm.calls.length, 7, '复跑应复用 6 篇阅读稿 + 1 份串讲综合缓存');
        assert.deepEqual(second.generated.manifest.readingCache, { hits: 6, generated: 0 });
        const cachedSeries = second.generated.series[0];
        assert.equal(cachedSeries.id, SERIES_ID);
        assert.equal(cachedSeries.comparisonRows.length, 3);
        assert.equal(cachedSeries.generation.cached, true);
        assert.equal(cachedSeries.generation.model, 'fake-live-model');
        assert.equal(cachedSeries.generation.attempts, 1);
        assert.equal(cachedSeries.generation.usage.total_tokens, 160);
        assert.equal(cachedSeries.generation.generatedAt, series.generation.generatedAt);
        assert.ok(cachedSeries.generation.cachedAt);
        assert.equal(cachedSeries.generation.cacheSavedPath, `content/llm-cache/${SERIES_ID}__synthesis.json`);
        assert.equal(await fs.readFile(metaPath, 'utf8'), metaBefore, '命中缓存不应改写综合 .meta.json');
      },
    );
  } finally {
    await llm.close();
    await fake.close();
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

test('live 模式串讲综合校验失败：跳过该组并留痕，不阻断整期发布与其余阅读稿', async () => {
  const seriesEntries = VLM_SERIES_ENTRIES;
  const fake = await createFakeArxiv({
    entries: seriesEntries,
    htmlIds: new Set(seriesEntries.map((entry) => entry.id)),
  });
  const paperIds = ['arxiv-2612.50011', 'arxiv-2612.50012'];
  const llm = await createFakeLlm(({ body }) => {
    const user = body.messages.find((message) => message.role === 'user')?.content || '';
    if (user.includes('任务类型：series-synthesis')) {
      const bad = seriesSynthesisPayload(paperIds);
      bad.comparisonRows[1].values['arxiv-2612.50011'] = '报告提升 99.9 分，综合排名第一。';
      return { content: JSON.stringify(bad) };
    }
    const info = promptInfo(body.messages);
    return { content: JSON.stringify(validPayload(info.mode, info.material)) };
  });
  const tempRoot = await makeTempRoot();
  const SERIES_ID = 'series-2026-12-28-vlm';
  try {
    await withEnv(
      {
        ARXIV_API_URL: `${fake.base}/api/query`,
        ARXIV_API_DELAY_MS: '0',
        ARXIV_DOWNLOAD_DELAY_MS: '0',
        ARXIV_RETRY_BASE_DELAY_MS: '0',
        ARXIV_MAX_RETRIES: '2',
        ARXIV_MAX_CANDIDATES: '8',
        TRACKER_FULLTEXT: undefined,
        LLM_BASE_URL: llm.url,
        LLM_API_KEY: 'test-key',
        LLM_MODEL: 'fake-live-model',
        LLM_MAX_REPAIRS: '0',
        TRACKER_READER: undefined,
      },
      async () => {
        const result = await runDaily({ root: tempRoot, date: DATE, live: true, build: false });
        const { generated, validation } = result;
        assert.equal(validation.ok, true, `串讲失败不应阻断整期：${validation.errors.join('；')}`);
        assert.equal(generated.papers.length, 2, `两篇论文的单篇与雷达阅读稿仍正常产出；未完成候选=${JSON.stringify(generated.unresolvedCandidates?.map((c) => [c.paperId, c.status, c.reason]))}；告警=${validation.warnings.join(' | ')}`);
        assert.equal(generated.series.length, 0, '校验失败的串讲不发布');
        assert.deepEqual(generated.readings.series, {});
        assert.equal(generated.readings.single['arxiv-2612.50011'].mode, 'single');
        assert.equal(generated.readings.radar['arxiv-2612.50012'].mode, 'radar');

        assert.deepEqual(generated.manifest.seriesIds, []);
        assert.equal(generated.manifest.skippedSeries.length, 1);
        assert.equal(generated.manifest.skippedSeries[0].seriesId, SERIES_ID);
        assert.ok(generated.manifest.skippedSeries[0].reason.includes('串讲综合生成失败'));
        assert.ok(generated.manifest.skippedSeries[0].reason.includes('未通过校验'));
        assert.equal(generated.manifest.seriesClustering.clusters.length, 1);
        assert.equal(generated.manifest.seriesClustering.clusters[0].status, 'skipped');
        assert.ok(generated.manifest.seriesClustering.clusters[0].reason.includes('串讲综合生成失败'));

        assert.equal(generated.manifest.readerFailures.length, 1);
        const failure = generated.manifest.readerFailures[0];
        assert.equal(failure.mode, 'series-synthesis');
        assert.equal(failure.seriesId, SERIES_ID);
        assert.equal(failure.paperId, null);
        assert.equal(failure.status, 'READER_OUTPUT');
        assert.ok(validation.warnings.some((warning) => warning.includes('阅读生成失败：series series-2026-12-28-vlm')));

        // 4 次阅读稿调用 + 1 次串讲综合（失败）后不再生成 series 阅读稿
        assert.equal(llm.calls.length, 5);
        const users = llm.calls.map((call) => call.body.messages.find((message) => message.role === 'user')?.content || '');
        assert.equal(users.filter((user) => user.includes('阅读模式：series')).length, 0);
        assert.deepEqual(generated.manifest.readingCache, { hits: 0, generated: 4 });
        assert.deepEqual(generated.manifest.knownLimitations.some((line) => line.includes('尚未实现 live 模式自动聚类')), false);

        const seriesFiles = await fs.readdir(path.join(tempRoot, 'content', 'series')).catch(() => []);
        assert.deepEqual(seriesFiles, [], '失败的串讲不应写出 series 元数据');
        const readingFiles = await fs.readdir(path.join(tempRoot, 'content', 'readings'));
        assert.ok(!readingFiles.some((name) => name.endsWith('__series.json')));
      },
    );
  } finally {
    await llm.close();
    await fake.close();
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

test('live 模式论文图表本地化：下载 LaTeXML HTML 图表、保留出处、外链引用独立图片、复制给 Markdown、复跑走缓存', async () => {
  const entries = [ENTRIES[0], ENTRIES[1]];
  const fake = await createFakeArxiv({ entries, htmlIds: new Set(['2612.50001v1']) });
  const llm = await createFakeLlm(({ body }) => {
    const info = promptInfo(body.messages);
    return { content: JSON.stringify(validPayload(info.mode, info.material)) };
  });
  const tempRoot = await makeTempRoot();
  const paperId = 'arxiv-2612.50001';
  try {
    await withEnv(
      {
        ARXIV_API_URL: `${fake.base}/api/query`,
        ARXIV_API_DELAY_MS: '0',
        ARXIV_DOWNLOAD_DELAY_MS: '0',
        ARXIV_RETRY_BASE_DELAY_MS: '0',
        ARXIV_MAX_RETRIES: '2',
        ARXIV_MAX_CANDIDATES: '8',
        TRACKER_FULLTEXT: undefined,
        TRACKER_FIGURES: undefined,
        TRACKER_FIGURES_FORCE: undefined,
        LLM_BASE_URL: llm.url,
        LLM_API_KEY: 'test-key',
        LLM_MODEL: 'fake-live-model',
        LLM_MAX_REPAIRS: '0',
        TRACKER_READER: undefined,
      },
      async () => {
        const result = await runDaily({ root: tempRoot, date: DATE, live: true, build: true });
        const { generated, validation } = result;
        assert.equal(validation.ok, true, `校验应通过：${validation.errors.join('；')}`);
        assert.equal(generated.papers.length, 2);

        // 1) HTML 论文：图注与图片下载到本地，记录原始出处
        const htmlPaper = generated.papers.find((paper) => paper.id === paperId);
        assert.equal(htmlPaper.fulltext.source, 'arxiv-html');
        assert.equal(htmlPaper.figures.length, 1);
        const figure = htmlPaper.figures[0];
        const figureSourceUrl = `${fake.base}/html/2612.50001v1/x1.png`;
        assert.equal(figure.status, 'saved');
        assert.equal(figure.id, 'fig-01');
        assert.equal(figure.label, '图 1');
        assert.equal(figure.caption, 'Figure 1: Overview of the ISAC harness and its retry loop.');
        assert.equal(figure.alt, 'ISAC harness overview');
        assert.equal(figure.pageUrl, `${fake.base}/html/2612.50001v1`);
        assert.equal(figure.sourceUrl, figureSourceUrl);
        assert.equal(figure.contentType, 'image/png');
        assert.equal(figure.ext, 'png');
        assert.equal(figure.bytes, TEST_PNG.length);
        assert.equal(figure.width, 640);
        assert.equal(figure.height, 360);
        assert.equal(figure.savedPath, `content/figures/${paperId}/fig-01.png`);
        assert.ok(figure.fetchedAt);
        assert.match(figure.sha256, /^[0-9a-f]{64}$/);
        assert.deepEqual(htmlPaper.figureExtraction, {
          status: 'saved',
          saved: 1,
          failed: 0,
          dir: 'content/figures',
          metaPath: `content/figures/${paperId}/figures.meta.json`,
        });

        const savedFile = path.join(tempRoot, 'content', 'figures', paperId, 'fig-01.png');
        assert.deepEqual(await fs.readFile(savedFile), TEST_PNG);
        const figuresMetaPath = path.join(tempRoot, 'content', 'figures', paperId, 'figures.meta.json');
        const figuresMeta = JSON.parse(await fs.readFile(figuresMetaPath, 'utf8'));
        assert.equal(figuresMeta.schemaVersion, 1);
        assert.equal(figuresMeta.paperId, paperId);
        assert.equal(figuresMeta.pageUrl, `${fake.base}/html/2612.50001v1`);
        assert.equal(figuresMeta.figures[0].sourceUrl, figureSourceUrl);
        assert.equal(figuresMeta.figures[0].caption, figure.caption);

        // 2) PDF 论文：如实说明不提取图表，不生成 figures
        const pdfPaper = generated.papers.find((paper) => paper.id === 'arxiv-2612.50002');
        assert.equal(pdfPaper.fulltext.source, 'arxiv-pdf');
        assert.deepEqual(pdfPaper.figures, []);
        assert.equal(pdfPaper.figureExtraction.status, 'not_supported_pdf');
        assert.match(pdfPaper.figureExtraction.note, /PDF 版论文不提取图表/);

        // 3) 图表外链：HTML 以独立图片 URL 引用（不再内嵌 base64）、带图注与出处、不引用远程图片
        const singleHtml = await fs.readFile(path.join(tempRoot, 'dist', 'single', paperId, 'index.html'), 'utf8');
        const figureSrcAttr = `src="../../downloads/figures/${paperId}/fig-01.png"`;
        assert.ok(singleHtml.includes('论文图表：原文图表本地化'));
        assert.ok(singleHtml.includes(figureSrcAttr));
        assert.ok(!singleHtml.includes('data:image/png;base64,'));
        assert.ok(singleHtml.includes(figure.caption));
        assert.ok(singleHtml.includes(figureSourceUrl));
        assert.ok(singleHtml.includes(`#figures-${paperId}`), '单篇页目录应包含论文图表入口');
        assert.ok(!/<img\b[^>]*\ssrc=["']https?:\/\//i.test(singleHtml));
        assert.ok(singleHtml.includes('下载 HTML'));
        const downloadHtml = await fs.readFile(path.join(tempRoot, 'dist', 'downloads', 'html', `single-${paperId}.html`), 'utf8');
        assert.ok(downloadHtml.includes(figureSrcAttr));
        assert.ok(!downloadHtml.includes('data:image/png;base64,'));
        const radarHtml = await fs.readFile(path.join(tempRoot, 'dist', 'radar', DATE, 'index.html'), 'utf8');
        assert.ok(radarHtml.includes('论文图表：原文图表本地化'));
        assert.ok(radarHtml.includes(figureSrcAttr));

        // 4) 下载包：图片本地副本供 Markdown 相对引用，图注保留出处链接
        const distFigure = path.join(tempRoot, 'dist', 'downloads', 'figures', paperId, 'fig-01.png');
        assert.deepEqual(await fs.readFile(distFigure), TEST_PNG);
        const singleMd = await fs.readFile(path.join(tempRoot, 'dist', 'downloads', 'md', `single-${paperId}.md`), 'utf8');
        assert.ok(singleMd.includes('## 论文图表'));
        assert.ok(singleMd.includes('![ISAC harness overview](../figures/arxiv-2612.50001/fig-01.png)'));
        assert.ok(singleMd.includes(`出处：${figureSourceUrl}`));
        assert.ok(singleMd.includes('上传或替换图片'));
        const radarMd = await fs.readFile(path.join(tempRoot, 'dist', 'downloads', 'md', `radar-${DATE}.md`), 'utf8');
        assert.ok(radarMd.includes('#### 论文图表'));
        assert.ok(radarMd.includes('../figures/arxiv-2612.50001/fig-01.png'));
        assert.equal(
          fake.state.requests.filter((p) => p === '/html/2612.50001v1/x1.png').length,
          1,
          '图片只应下载一次',
        );

        // 5) 复跑：全文与图表都命中本地缓存，不再请求图片，原始出处与抓取时间不丢；
        //    同时把 baseUrl 设为 GitHub Pages 图床绝对地址，验证 HTML / Markdown 外链与站点校验
        const metaBefore = await fs.readFile(figuresMetaPath, 'utf8');
        const figureHostConfigPath = path.join(tempRoot, 'config', 'config.json');
        const figureHostConfig = JSON.parse(await fs.readFile(figureHostConfigPath, 'utf8'));
        const PAGES_FIGURE_BASE = 'https://kuzmaaai.github.io/ai-research-radar/downloads/figures';
        figureHostConfig.site.figures = { delivery: 'external', baseUrl: PAGES_FIGURE_BASE };
        await fs.writeFile(figureHostConfigPath, JSON.stringify(figureHostConfig, null, 2), 'utf8');
        const second = await runDaily({ root: tempRoot, date: DATE, live: true, build: true });
        assert.equal(second.validation.ok, true, `复跑校验应通过：${second.validation.errors.join('；')}`);
        assert.equal(
          fake.state.requests.filter((p) => p === '/html/2612.50001v1/x1.png').length,
          1,
          '复跑命中图表缓存时不应重新下载图片',
        );
        const cachedPaper = second.generated.papers.find((paper) => paper.id === paperId);
        assert.equal(cachedPaper.figureExtraction.status, 'cached');
        assert.equal(cachedPaper.figureExtraction.cached, true);
        assert.equal(cachedPaper.figures.length, 1);
        assert.equal(cachedPaper.figures[0].cached, true);
        assert.ok(cachedPaper.figures[0].cachedAt);
        assert.equal(cachedPaper.figures[0].sourceUrl, figureSourceUrl);
        assert.equal(cachedPaper.figures[0].caption, figure.caption);
        assert.equal(cachedPaper.figures[0].fetchedAt, figure.fetchedAt);
        assert.equal(await fs.readFile(figuresMetaPath, 'utf8'), metaBefore, '命中缓存不应改写 figures.meta.json');
        const cachedHtml = await fs.readFile(path.join(tempRoot, 'dist', 'single', paperId, 'index.html'), 'utf8');
        const hostedFigureSrc = `src="${PAGES_FIGURE_BASE}/arxiv-2612.50001/fig-01.png"`;
        assert.ok(cachedHtml.includes(hostedFigureSrc), 'baseUrl 非空时 HTML 应以 GitHub Pages 图床绝对地址外链');
        assert.ok(!cachedHtml.includes('src="../../downloads/figures/'), 'baseUrl 非空时不应再输出站内相对路径');
        const cachedDownloadHtml = await fs.readFile(
          path.join(tempRoot, 'dist', 'downloads', 'html', `single-${paperId}.html`),
          'utf8',
        );
        assert.ok(cachedDownloadHtml.includes(hostedFigureSrc));
        const cachedMd = await fs.readFile(path.join(tempRoot, 'dist', 'downloads', 'md', `single-${paperId}.md`), 'utf8');
        assert.ok(
          cachedMd.includes(`![ISAC harness overview](${PAGES_FIGURE_BASE}/arxiv-2612.50001/fig-01.png)`),
          'baseUrl 非空时 Markdown 图片应使用绝对外链',
        );

        // 6) TRACKER_FIGURES_FORCE=1：全文仍走缓存，但按需重取 HTML 并重新下载图表
        await withEnv({ TRACKER_FIGURES_FORCE: '1' }, async () => {
          const third = await runDaily({ root: tempRoot, date: DATE, live: true, build: false });
          assert.equal(third.validation.ok, true, `强制重下图后校验应通过：${third.validation.errors.join('；')}`);
          assert.equal(
            fake.state.requests.filter((p) => p === '/html/2612.50001v1/x1.png').length,
            2,
            'TRACKER_FIGURES_FORCE=1 应重新下载图片',
          );
          const forcedPaper = third.generated.papers.find((paper) => paper.id === paperId);
          assert.equal(forcedPaper.fulltext.cached, true);
          assert.equal(forcedPaper.figureExtraction.status, 'saved');
          assert.equal(forcedPaper.figureExtraction.cached, undefined);
          assert.equal(forcedPaper.figures[0].cached, undefined);
          assert.equal(forcedPaper.figures[0].sourceUrl, figureSourceUrl);
          assert.equal(forcedPaper.figures[0].caption, figure.caption);
        });
      },
    );
  } finally {
    await llm.close();
    await fake.close();
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

/* ------------------------- OpenReview 适配器 ------------------------- */

function openReviewNote({ id, forum = id, title, abstract = '', venue = 'ICLR 2027 Poster', keywords = [], mdate }) {
  return {
    id,
    forum,
    content: {
      title: { value: title },
      abstract: { value: abstract },
      venue: { value: venue },
      venueid: { value: 'ICLR.cc/2027/Conference' },
      keywords: { value: keywords },
    },
    mdate,
    cdate: mdate - 86400000,
    ...(title === undefined ? { content: { abstract: { value: abstract } } } : {}),
  };
}

async function createFakeOpenReview({ challengeTerms = [], failAll = false, missingNotes = false } = {}) {
  const state = { requests: [], terms: [] };
  const DAY = (iso) => Date.parse(iso);
  const fixtures = {
    'ICLR.cc/2027/Conference': [
      openReviewNote({
        id: 'note-vlm',
        forum: 'forum-vlm',
        title: 'ChartGround: A Vision-Language Model for Chart Grounding',
        abstract: 'We present a vision-language model for chart grounding on synthetic documents.',
        keywords: ['vision-language model', 'chart grounding'],
        mdate: DAY('2026-12-28T00:30:00Z'),
      }),
      openReviewNote({
        id: 'note-vla-old',
        forum: 'forum-vla',
        title: 'Robust Robot Manipulation Policy with Imitation Learning',
        abstract: 'A robot manipulation policy trained with imitation learning on household tasks.',
        keywords: ['robot manipulation', 'imitation learning'],
        mdate: DAY('2026-12-20T01:00:00Z'),
      }),
      openReviewNote({
        id: 'note-old',
        forum: 'forum-old',
        title: 'Agentic Tool Use with LLM Agents in the Wild',
        abstract: 'An LLM agent harness for tool use.',
        keywords: ['llm agent', 'tool use'],
        mdate: DAY('2026-12-01T08:00:00Z'),
      }),
      openReviewNote({
        id: 'note-unmatched',
        forum: 'forum-poetry',
        title: 'A Study of Medieval Poetry and Manuscript Culture',
        abstract: 'We analyze medieval poetry manuscripts.',
        keywords: ['poetry'],
        mdate: DAY('2026-12-27T03:00:00Z'),
      }),
      { id: 'note-no-title', forum: 'forum-no-title', content: { abstract: { value: 'No title here.' } }, mdate: DAY('2026-12-27T03:00:00Z') },
    ],
    'NeurIPS.cc/2026/Conference': [
      openReviewNote({
        id: 'note-vla-new',
        forum: 'forum-vla',
        title: 'Robust Robot Manipulation Policy with Imitation Learning',
        abstract: 'A robot manipulation policy trained with imitation learning on household tasks, updated version.',
        keywords: ['robot manipulation'],
        mdate: DAY('2026-12-27T10:00:00Z'),
      }),
      openReviewNote({
        id: 'note-agent',
        forum: 'forum-agent',
        title: 'AgentBench-Live: Evaluating LLM Agents with Tool Calling',
        abstract: 'We evaluate LLM agents that perform tool calling and multi-agent planning.',
        keywords: ['llm agent', 'tool calling'],
        mdate: DAY('2026-12-28T01:00:00Z'),
      }),
      openReviewNote({
        id: 'note-llm-window',
        forum: 'forum-llm',
        title: 'Scaling Law Analysis for Long Context Transformers',
        abstract: 'We study scaling laws for long context transformers and attention mechanisms.',
        keywords: ['transformer', 'long context'],
        mdate: DAY('2026-12-24T02:00:00Z'),
      }),
    ],
  };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    state.requests.push(`${url.pathname}?${url.searchParams.toString()}`);
    if (url.pathname !== '/notes/search') {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('not found');
      return;
    }
    const term = url.searchParams.get('term') || '';
    state.terms.push({ term, limit: url.searchParams.get('limit') });
    if (failAll || challengeTerms.includes(term)) {
      res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><html><body>Challenge verification required</body></html>');
      return;
    }
    if (missingNotes) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ count: 0 }));
      return;
    }
    const notes = fixtures[term] || [];
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ notes, count: 10000 }));
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return {
    base: `http://127.0.0.1:${server.address().port}`,
    state,
    close: () =>
      new Promise((done) => {
        server.closeAllConnections?.();
        server.close(() => done());
      }),
  };
}

test('OpenReview 响应解析、设置覆盖与情报映射：{value} 包装、缺标题跳过、时间窗口与关键词归类', () => {
  const parsed = parseOpenReviewSearch(
    {
      count: 123,
      notes: [
        {
          id: 'n1',
          forum: 'f1',
          content: { title: { value: 'A Vision-Language Model' }, abstract: { value: '  vision language model   abstract ' }, keywords: { value: ['vlm', 'chart'] }, venue: { value: 'ICLR 2027' } },
          mdate: Date.parse('2026-12-27T08:00:00Z'),
        },
        { id: 'n2', forum: 'f2', content: { abstract: { value: 'missing title' } }, mdate: 1 },
        { forum: 'f3', content: { title: 'plain title fallback' }, cdate: Date.parse('2026-12-20T08:00:00Z') },
      ],
    },
    { term: 'ICLR.cc/2027/Conference' },
  );
  assert.equal(parsed.totalCount, 123);
  assert.equal(parsed.notes.length, 2, '缺标题的记录被跳过');
  assert.equal(parsed.notes[0].title, 'A Vision-Language Model');
  assert.equal(parsed.notes[0].abstract, 'vision language model abstract');
  assert.deepEqual(parsed.notes[0].keywords, ['vlm', 'chart']);
  assert.equal(parsed.notes[0].forumUrl, 'https://openreview.net/forum?id=f1');
  assert.equal(parsed.notes[1].title, 'plain title fallback');
  assert.equal(parsed.notes[1].id, 'f3');

  const settings = resolveOpenReviewSettings(
    { id: 'or', venueTerms: ['A'], maxItems: 99, searchLimit: 5000, intelKind: 'bogus' },
    { OPENREVIEW_API_URL: 'http://127.0.0.1:9999/prefix/', OPENREVIEW_VENUE_TERMS: 'X.cc/2027/Conference, Y.cc/2026/Conference' },
  );
  assert.equal(settings.baseUrl, 'http://127.0.0.1:9999/prefix');
  assert.deepEqual(settings.venueTerms, ['X.cc/2027/Conference', 'Y.cc/2026/Conference']);
  assert.equal(settings.maxItems, 50);
  assert.equal(settings.searchLimit, 1000);
  assert.equal(settings.intelKind, 'progress');
});

test('live 情报来源：OpenReview 适配器按情报窗口过滤、按 forum 去重、归类与失败留痕', async () => {
  const fake = await createFakeOpenReview();
  const tempRoot = await makeTempRoot();
  try {
    const config = await loadConfig(tempRoot);
    config.sources = [
      {
        id: 'fake-review',
        name: 'Fake OpenReview',
        kind: 'conference',
        adapter: 'openreview',
        modes: ['live'],
        enabled: true,
        apiUrl: fake.base,
        venueTerms: ['ICLR.cc/2027/Conference', 'NeurIPS.cc/2026/Conference'],
        searchLimit: 100,
        intelKind: 'progress',
        defaultDirection: 'ai-dynamics',
        maxItems: 3,
        requireDirectionMatch: true,
        request: { maxRetries: 0, retryBaseDelayMs: 0, timeoutMs: 5000 },
      },
      ...config.sources
        .filter((s) => s.id === 'arxiv')
        .map((s) => ({ ...s, modes: ['demo'] })),
    ];
    await withEnv({ OPENREVIEW_RETRY_BASE_DELAY_MS: '0' }, async () => {
      // 论文窗口 3 天、情报窗口 5 天：OpenReview 必须使用情报窗口（2026-12-23 至 2026-12-28）
      const collection = await collectSources(config, {
        root: tempRoot,
        issueDate: DATE,
        dataMode: 'live',
        timezone: 'Asia/Shanghai',
        windowDays: 3,
        intelWindowDays: 5,
        excludePaperIds: [],
      });
      const run = collection.sourceRuns.find((entry) => entry.sourceId === 'fake-review');
      assert.equal(run.status, 'success');
      assert.equal(run.adapter, 'openreview');
      assert.equal(run.paperCount, 0);
      assert.equal(run.fetched, 7, '两个 term 共解析 7 条含标题的记录（缺标题的 1 条被跳过）');
      assert.equal(run.uniqueNotes, 6, '按 forum 去重后剩 6 条');
      assert.equal(run.inWindow, 4, '窗口内 4 条（12-24 的条目只有在使用 5 天情报窗口时才在窗口内）');
      assert.equal(run.selected, 3);
      assert.equal(run.intelCount, 3);
      assert.equal(run.cappedOut.length, 1);
      assert.deepEqual(run.window, { from: '2026-12-23', to: '2026-12-28', days: 5 });
      assert.equal(run.skippedCounts['未命中方向关键词'], 1);
      assert.equal(run.outsideWindow, 1);
      assert.equal(run.failedTerms.length, 0);
      assert.equal(run.openReview.terms.length, 2);
      assert.ok(run.note.includes('按 forum 去重后 6 条'));
      assert.ok(run.note.includes('不代表录用或同行评审结论'));
      assert.ok(fake.state.terms.every((entry) => entry.term.startsWith('ICLR.cc') || entry.term.startsWith('NeurIPS.cc')));
      assert.ok(fake.state.terms.every((entry) => entry.limit === '100'));

      assert.equal(collection.intel.length, 3);
      const byTitle = new Map(collection.intel.map((item) => [item.title, item]));
      const agent = byTitle.get('AgentBench-Live: Evaluating LLM Agents with Tool Calling');
      assert.ok(agent);
      assert.match(agent.id, /^intel-fake-review-[0-9a-f]{10}$/);
      assert.equal(agent.kind, 'progress');
      assert.equal(agent.verification, 'single_source');
      assert.equal(agent.primaryDirection, 'agentic-ai');
      assert.equal(agent.publishedAt, '2026-12-28');
      assert.equal(agent.sources[0].sourceId, 'fake-review');
      assert.equal(agent.sources[0].url, 'https://openreview.net/forum?id=forum-agent');
      assert.ok(agent.whatHappened.includes('OpenReview 会议记录更新'));
      assert.ok(agent.whatHappened.includes('We evaluate LLM agents'));
      assert.ok(agent.whyItMatters.includes('Agentic AI'));
      assert.ok(agent.whyItMatters.includes('不代表录用或同行评审结论'));
      assert.ok(agent.evidenceNote.includes('single_source'));
      assert.ok(agent.evidenceNote.includes('OpenReview'));
      assert.ok(agent.evidenceNote.includes('2026-12-28T01:00:00.000Z'));
      assert.equal(agent.feed, undefined, 'OpenReview 条目不应伪装成 RSS/Atom feed');
      assert.equal(agent.openReview.forum, 'forum-agent');
      assert.equal(agent.openReview.venue, 'ICLR 2027 Poster');
      assert.equal(agent.classification.method, 'keyword-rules');
      assert.ok(agent.classification.matchedKeywords.includes('tool calling'));

      // 同一 forum 在两个 term 出现：合并为 1 条，采用更新时间较新的版本（12-27 → 12-27）
      const vla = byTitle.get('Robust Robot Manipulation Policy with Imitation Learning');
      assert.ok(vla);
      assert.equal(vla.publishedAt, '2026-12-27');
      assert.ok(vla.whatHappened.includes('updated version'), '应保留更新时间最新的记录内容');
      assert.equal(vla.primaryDirection, 'vla');

      const vlm = byTitle.get('ChartGround: A Vision-Language Model for Chart Grounding');
      assert.ok(vlm);
      assert.equal(vlm.publishedAt, '2026-12-28');
      assert.equal(vlm.primaryDirection, 'vlm');
      assert.ok(vlm.classification.matchedKeywords.includes('vision-language model'));

      // 12-24 的条目在窗口内（被 maxItems 上限挤出），窗口外的旧条目与未命中条目不会出现
      assert.equal(run.cappedOut[0].title, 'Scaling Law Analysis for Long Context Transformers');
      assert.equal(collection.intel.find((item) => item.title.includes('Medieval Poetry')), undefined);
      assert.equal(collection.intel.find((item) => item.title.includes('in the Wild')), undefined);

      // 合并跨源情报时保留 OpenReview 的证据说明，不被改写成 RSS/Atom feed 说明
      const merged = mergeIntelItems(collection.intel.map((item) => ({ ...item })));
      assert.ok(merged.every((item) => item.evidenceNote.includes('OpenReview') && !item.evidenceNote.includes('RSS/Atom')));
    });
  } finally {
    await fake.close();
    await fs.rm(tempRoot, { recursive: true, force: true });
  }
});

test('OpenReview 适配器失败留痕：部分 term 被挑战验证拦截时保留成功 term；全部失败抛出明确错误', async () => {
  const tempRoot = await makeTempRoot();
  const config = await loadConfig(tempRoot);
  const makeSource = (base) => ({
    id: 'fake-review',
    name: 'Fake OpenReview',
    kind: 'conference',
    adapter: 'openreview',
    modes: ['live'],
    enabled: true,
    apiUrl: base,
    venueTerms: ['ICLR.cc/2027/Conference', 'NeurIPS.cc/2026/Conference'],
    maxItems: 3,
    request: { maxRetries: 0, retryBaseDelayMs: 0, timeoutMs: 5000 },
  });

  const partial = await createFakeOpenReview({ challengeTerms: ['NeurIPS.cc/2026/Conference'] });
  try {
    await withEnv({ OPENREVIEW_RETRY_BASE_DELAY_MS: '0' }, async () => {
      const result = await collectOpenReviewSource({
        source: makeSource(partial.base),
        config,
        issueDate: DATE,
        windowDays: 5,
        timezone: 'Asia/Shanghai',
        env: { OPENREVIEW_RETRY_BASE_DELAY_MS: '0' },
      });
      assert.equal(result.status, 'success');
      assert.equal(result.intel.length, 1, '只剩 ICLR term 的 1 条窗口内命中记录');
      assert.equal(result.intel[0].openReview.term, 'ICLR.cc/2027/Conference');
      assert.equal(result.details.failedTerms.length, 1);
      assert.match(result.details.failedTerms[0].error, /HTTP 403/);
      assert.ok(result.details.note.includes('1 个 term 请求失败'));
    });
  } finally {
    await partial.close();
  }

  const down = await createFakeOpenReview({ failAll: true });
  try {
    await assert.rejects(
      collectOpenReviewSource({
        source: makeSource(down.base),
        config,
        issueDate: DATE,
        windowDays: 5,
        timezone: 'Asia/Shanghai',
        env: { OPENREVIEW_RETRY_BASE_DELAY_MS: '0' },
      }),
      (error) => /OpenReview 全部会议 term 请求失败/.test(error.message) && /HTTP 403/.test(error.message),
    );
  } finally {
    await down.close();
  }

  const badShape = await createFakeOpenReview({ missingNotes: true });
  try {
    await assert.rejects(
      collectOpenReviewSource({
        source: makeSource(badShape.base),
        config,
        issueDate: DATE,
        windowDays: 5,
        timezone: 'Asia/Shanghai',
        env: { OPENREVIEW_RETRY_BASE_DELAY_MS: '0' },
      }),
      (error) => /OpenReview 响应缺少 notes 数组/.test(error.message),
    );
  } finally {
    await badShape.close();
  }
  await fs.rm(tempRoot, { recursive: true, force: true });
});
