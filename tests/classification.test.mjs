import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../src/lib/config.mjs';
import { classifyArxivPaper } from '../src/pipeline/sources/arxiv.mjs';
import { feedItemToIntel, mergeIntelItems } from '../src/pipeline/sources/feeds.mjs';
import { matchWatchlist, mergeWatchlistGroups, resolveWatchlistGroups } from '../src/pipeline/watchlist.mjs';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function ruleKeywords(source, direction) {
  const rule = source.classification.rules.find((entry) => entry.direction === direction);
  assert.ok(rule, `缺少方向规则 ${direction}`);
  return rule.keywords;
}

test('最终版关键词表补全：各方向新增词条已配置且能命中对应方向', async () => {
  const config = await loadConfig(PROJECT_ROOT);
  const source = config.sourceById.get('arxiv');
  assert.ok(source?.classification);

  const required = {
    wam: [
      'jepa',
      'joint-embedding predictive architecture',
      'latent-space prediction',
      'v-jepa',
      'v-jepa 2',
      'v-jepa 2-ac',
      'causal-jepa',
      'actjepa',
      'lejepa',
      'world foundation model',
      'wfm',
      'predictive infrastructure',
      'synthetic experience generation',
      'next-state prediction',
      'latent mdp',
      'neural renderer',
      'physics simulator',
      'model-based planner',
    ],
    vla: [
      'loco-manipulation',
      'whole-body control',
      'whole-body vla',
      'latent action',
      'latent action model',
      'egocentric video',
      'humanoid-vla',
      'humanoid whole-body vla',
      'foundation policy',
      'large behavior model',
      'diffusion policy',
      'action chunking',
    ],
    'agentic-ai': [
      'agent harness',
      'ai harness',
      'agent runtime',
      'agent execution framework',
      'harness engineering',
      '驾驭工程',
      'a2a',
      'acp',
      'anp',
      'agent card',
      'agent discovery',
      'orchestrator agent',
      'orchestrator-worker',
      'supervisor pattern',
      'context isolation',
      'loop engineering',
      'agentic rag',
      'self-rag',
      'corrective rag',
      'recursive self-improvement',
      'tactical recursion',
      'strategic recursion',
      'jev',
      'system one model',
      'decision model',
      'agent economy',
      'x402',
    ],
    vlm: [
      'spatial intelligence',
      'occlusion reasoning',
      'mental rotation',
      'perspective-taking reasoning',
      'spatial situated reasoning',
      'gui agent',
      'visual gui agent',
      'embodied vision-language navigation',
      'metric reasoning',
      'directional reasoning',
      'multi-view spatial reasoning',
      'agentic multimodal system',
      'multimodal agent',
      'native multimodal model',
    ],
    'llm-foundations': [
      'dpo',
      'rlaif',
      'constitutional ai',
      'grpo',
      'rlvr',
      'dapo',
      'peft',
      'lora',
      'qlora',
      'adapter',
      'machine unlearning',
      'knowledge editing',
      'catastrophic forgetting',
      'intruder dimension',
      'reward hacking',
      'sycophancy',
      'red teaming',
      'jailbreak',
      'guardrail',
      'thinking budget',
      'self-consistency',
      'self-correction',
      'reflexion',
      'inference-time search',
      'overthinking',
      'inference scaling curve',
      'data wall',
      'synthetic data',
      'emergent ability',
      'emergent abilities',
    ],
  };
  for (const [direction, terms] of Object.entries(required)) {
    const keywords = ruleKeywords(source, direction);
    for (const term of terms) {
      assert.ok(keywords.includes(term), `${direction} 缺少关键词 ${term}`);
    }
  }
  for (const generic of ['adapter', 'decision model', 'failure mode', 'cai', 'rsi', 'acp', 'anp', 'nsp', 'lam', 'lbm', 'crag', 'jev', 'vln']) {
    assert.ok(source.classification.genericKeywords.includes(generic), `genericKeywords 缺少 ${generic}`);
  }

  const cases = [
    {
      direction: 'wam',
      title: 'V-JEPA 2: Latent-Space Prediction with a World Foundation Model',
      abstract: 'We train a joint-embedding predictive architecture for next-state prediction and synthetic experience generation.',
    },
    {
      direction: 'vla',
      title: 'Loco-Manipulation with Whole-Body VLA and Latent Action',
      abstract: 'We propose a foundation policy trained with diffusion policy and action chunking from egocentric video.',
    },
    {
      direction: 'agentic-ai',
      title: 'A2A and ACP: Agent Card Discovery with an Agent Harness',
      abstract: 'We study orchestrator-worker context isolation and loop engineering for agentic RAG.',
    },
    {
      direction: 'vlm',
      title: 'Spatial Intelligence in GUI Agents',
      abstract: 'We evaluate occlusion reasoning, mental rotation and multi-view spatial reasoning for a native multimodal model.',
    },
    {
      direction: 'llm-foundations',
      title: 'GRPO, RLVR and DAPO: Stable RL with LoRA',
      abstract: 'We analyze catastrophic forgetting and reward hacking under DPO and RLAIF.',
    },
  ];
  for (const entry of cases) {
    const result = classifyArxivPaper({
      title: entry.title,
      abstract: entry.abstract,
      categories: [],
      primaryCategory: '',
      queryDirection: null,
      source,
      config,
    });
    assert.equal(result.primaryDirection, entry.direction, `「${entry.title}」应归入 ${entry.direction}`);
    assert.equal(result.method, 'keyword-rules');
    assert.ok(result.matchedKeywords.length > 0);
  }
});

test('genericKeywords 降权：adapter/decision model/failure mode 等通用词不压过 arXiv 主分类先验', async () => {
  const config = await loadConfig(PROJECT_ROOT);
  const source = config.sourceById.get('arxiv');
  const result = classifyArxivPaper({
    title: 'A General Adapter for Visual Tasks',
    abstract: 'We analyze failure modes and decision model calibration.',
    categories: ['cs.CV'],
    primaryCategory: 'cs.CV',
    queryDirection: null,
    source,
    config,
  });
  assert.equal(result.primaryDirection, 'vlm', '只命中通用词时应按主分类 cs.CV 归到 vlm');
  assert.equal(result.method, 'category-prior');
  assert.ok(result.scores['llm-foundations'] > 0, '通用词仍保留低权重得分用于次要方向判断');
  assert.ok(source.classification.genericKeywords.includes('adapter'));
});

test('watchlist 独立词表：机构/模型族/产品/事件类型按边界匹配，不依赖方向关键词', async () => {
  const config = await loadConfig(PROJECT_ROOT);
  const groups = resolveWatchlistGroups(config);
  assert.deepEqual(groups.map((g) => g.id), ['institution', 'embodied-company', 'model-family', 'product', 'event']);

  const matched = matchWatchlist({
    text: 'OpenAI ships GPT-6 Sol; Anthropic previews Claude Code and Claude Opus 5.5 with Google DeepMind in an open weights model release.',
    config,
  });
  const byId = new Map(matched.map((g) => [g.id, g.terms]));
  assert.ok(byId.get('institution').includes('OpenAI'));
  assert.ok(byId.get('institution').includes('Anthropic'));
  assert.ok(byId.get('institution').includes('Google DeepMind'));
  assert.ok(byId.get('model-family').includes('GPT'));
  assert.ok(byId.get('model-family').includes('Claude'));
  assert.ok(byId.get('product').includes('Claude Code'));
  assert.ok(byId.get('event').includes('open weights'));
  assert.ok(byId.get('event').includes('model release'));

  const deepseek = matchWatchlist({ text: 'DeepSeek-V4.1-Flash 发布，DeepSeek 同步公开技术报告', config });
  assert.ok(deepseek.find((g) => g.id === 'institution')?.terms.includes('DeepSeek'));
  assert.ok(deepseek.find((g) => g.id === 'model-family')?.terms.includes('DeepSeek-V'), '版本后缀不应阻断 DeepSeek-V 匹配');

  const cjk = matchWatchlist({ text: '智谱与月之暗面发布新模型，Qwen 与 Kimi 同步开源', config });
  assert.ok(cjk.find((g) => g.id === 'institution')?.terms.includes('智谱'));
  assert.ok(cjk.find((g) => g.id === 'institution')?.terms.includes('月之暗面'));
  assert.ok(cjk.find((g) => g.id === 'institution')?.terms.includes('Qwen'));
  assert.ok(cjk.find((g) => g.id === 'institution')?.terms.includes('Kimi'));

  // 词边界：GPTQ / OpenAIX 不应误命中 GPT / OpenAI
  const boundary = matchWatchlist({ text: 'GPTQ quantization and OpenAIX tokenizer notes.', config });
  assert.equal(boundary.length, 0);
  assert.equal(matchWatchlist({ text: 'A paper about sparse LiDAR depth completion.', config }).length, 0);

  const merged = mergeWatchlistGroups(
    [{ id: 'institution', label: '机构', terms: ['OpenAI'] }],
    [{ id: 'institution', label: '机构', terms: ['Anthropic'] }, { id: 'product', label: '产品/智能体', terms: ['ChatGPT'] }],
  );
  assert.deepEqual(merged.find((g) => g.id === 'institution').terms, ['OpenAI', 'Anthropic']);
  assert.deepEqual(merged.find((g) => g.id === 'product').terms, ['ChatGPT']);
});

test('情报条目附加 watchlist 标注但不改变方向归类；跨来源合并保留双方词表命中', async () => {
  const config = await loadConfig(PROJECT_ROOT);
  const source = { id: 'fake-watch', name: 'Fake Watch', defaultDirection: 'ai-dynamics' };
  const settings = {
    intelKind: 'update',
    defaultDirection: 'ai-dynamics',
    maxSummaryChars: 500,
    feedUrl: 'https://example.org/feed.xml',
  };
  const first = feedItemToIntel({
    item: {
      title: 'OpenAI releases GPT-6 Sol',
      link: 'https://example.org/news/gpt6?utm_source=feed',
      publishedAtRaw: 'Mon, 28 Dec 2026 01:00:00 +0000',
      summary: 'OpenAI announced a model release for GPT-6 Sol.',
    },
    source,
    config,
    timezone: 'Asia/Shanghai',
    settings,
  });
  assert.ok(first.intel);
  assert.equal(first.intel.primaryDirection, 'ai-dynamics', '实体词不参与方向归类，仍走来源默认方向');
  assert.equal(first.intel.classification.method, 'fallback');
  assert.deepEqual(Object.keys(first.intel.classification.scores), []);
  const firstWatch = new Map(first.intel.watchlist.groups.map((g) => [g.id, g.terms]));
  assert.ok(firstWatch.get('institution').includes('OpenAI'));
  assert.ok(firstWatch.get('model-family').includes('GPT'));
  assert.ok(firstWatch.get('event').includes('model release'));

  const source2 = { id: 'fake-watch-2', name: 'Fake Watch 2', defaultDirection: 'ai-dynamics' };
  const second = feedItemToIntel({
    item: {
      title: 'Anthropic updates Claude Code',
      link: 'https://example.org/news/gpt6',
      publishedAtRaw: 'Mon, 28 Dec 2026 02:00:00 +0000',
      summary: 'Anthropic updates Claude Code with a new agent runtime.',
    },
    source: source2,
    config,
    timezone: 'Asia/Shanghai',
    settings,
  });
  assert.ok(second.intel);
  const merged = mergeIntelItems([first.intel, second.intel]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].verification, 'corroborated');
  const mergedWatch = new Map(merged[0].watchlist.groups.map((g) => [g.id, g.terms]));
  assert.ok(mergedWatch.get('institution').includes('OpenAI'));
  assert.ok(mergedWatch.get('institution').includes('Anthropic'));
  assert.ok(mergedWatch.get('product').includes('Claude Code'));
});
