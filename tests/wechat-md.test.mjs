import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeWechatMarkdown,
  checkWechatMarkdown,
} from '../src/render/wechat-md.mjs';
import { renderBlockMd, renderBlockHtml } from '../src/render/blocks.mjs';

test('公众号清洗：转义正文伪标签但保留比较符号与行内代码', () => {
  const input = [
    '每帧后附 <camera> 查询，状态有 <silence> 与 <response>。',
    '',
    '公式 a < b 且 x > y 不应被改写。',
    '',
    '代码里的 `<keep>` 保持原样：',
    '',
    '```text',
    '<raw-in-fence> 不变',
    '```',
  ].join('\n');
  const output = sanitizeWechatMarkdown(input);
  assert.ok(output.includes('&lt;camera&gt; 查询'));
  assert.ok(output.includes('&lt;silence&gt;'));
  assert.ok(output.includes('&lt;response&gt;'));
  assert.ok(output.includes('a < b 且 x > y'));
  assert.ok(output.includes('`<keep>`'));
  assert.ok(output.includes('<raw-in-fence> 不变'));
  assert.equal(sanitizeWechatMarkdown(output), output, '重复清洗应幂等');
});

test('公众号清洗：去掉公式白话里重复的「白话：」前缀', () => {
  const md = sanitizeWechatMarkdown('**公式**\n\n```text\nH = G + S\n```\n\n**白话：**白话：H 是事后 oracle。');
  assert.ok(md.includes('**白话：**H 是事后 oracle。'));
  assert.ok(!md.includes('白话：白话：'));
});

test('公式块渲染：HTML 与 Markdown 都不会出现「白话：白话：」', () => {
  const block = { type: 'formula', expression: 'H = G + S', plain: '白话：H 是事后 oracle 优势。' };
  const html = renderBlockHtml(block);
  const md = renderBlockMd(block);
  assert.ok(html.includes('<strong>白话：</strong>H 是事后 oracle 优势。'));
  assert.ok(!html.includes('白话：</strong>白话'));
  assert.ok(md.includes('**白话：**H 是事后 oracle 优势。'));
  assert.ok(!md.includes('白话：**白话'));
  const plain2 = renderBlockHtml({ ...block, plain: 'H 是事后 oracle 优势。' });
  assert.ok(plain2.includes('<strong>白话：</strong>H 是事后 oracle 优势。'));
});

test('公众号检查：识别错误、警告与提示', () => {
  const bad = [
    '# 标题',
    '',
    '正文 <camera> 未转义。',
    '',
    '> **白话：**白话：重复前缀。',
    '',
    '![图](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/x.png)',
    '',
    '见 [arXiv](https://arxiv.org/abs/2612.41448)。',
    '',
    '公式 $h_t$ 与 $G_t$ 都在。',
    '',
    '| A | B |',
    '| --- | --- |',
    '| 1 | 2 |',
    '',
    '脚注[^1]。',
    '',
    '```text',
    'code $not-math$ <not-tag>',
    '```',
  ].join('\n');
  const result = checkWechatMarkdown(bad, { name: 'bad.md' });
  assert.ok(result.errors.some((e) => e.includes('未转义的 HTML/伪标签')));
  assert.ok(result.errors.some((e) => e.includes('白话：白话：')));
  assert.ok(result.errors.some((e) => e.includes('脚注')));
  assert.ok(result.warnings.some((w) => w.includes('外链')));
  assert.ok(result.warnings.some((w) => w.includes('外部超链接')));
  assert.ok(result.warnings.some((w) => w.includes('行内公式')));
  assert.ok(result.infos.some((i) => i.includes('表格')));
  assert.equal(result.stats.codeFences, 1);
  // 代码块里的 $ 与 < 不应被计入
  assert.equal(result.stats.formulas, 2);

  const clean = checkWechatMarkdown('# 标题\n\n普通段落，没有任何特殊语法。\n', { name: 'clean.md' });
  assert.deepEqual(clean.errors, []);
  assert.deepEqual(clean.warnings, []);
});

test('公众号检查：清洗后的文本不再报伪标签错误', () => {
  const raw = '# 标题\n\n状态 token：<silence> <standby> <response>。\n';
  assert.ok(checkWechatMarkdown(raw, { name: 'raw.md' }).errors.length > 0);
  const cleaned = sanitizeWechatMarkdown(raw);
  assert.deepEqual(checkWechatMarkdown(cleaned, { name: 'cleaned.md' }).errors, []);
});
