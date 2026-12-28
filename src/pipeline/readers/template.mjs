import { ABLATION_STATUS, READING_MODES } from '../../lib/schema.mjs';
import { PaperReader } from './contract.mjs';
import { buildReading } from './protocol.mjs';

const p = (text) => ({ type: 'p', text });
const callout = (tone, title, text) => ({ type: 'callout', tone, title, text });
const list = (title, items, ordered = false) => ({ type: 'list', title, items, ordered });
const steps = (title, items) => ({ type: 'steps', title, items });
const formula = (data) => ({ type: 'formula', expression: data.expression, plain: data.plain });
const example = (data) => ({ type: 'example', title: data.title, text: data.text });
const table = (data) => ({
  type: 'table',
  caption: data.caption || '',
  headers: data.headers,
  rows: data.rows,
});
const evidenceBlock = (refs, note) => ({ type: 'evidence', refs, note });
const ablation = (items) => ({ type: 'ablation', items });

function taskCallout(paper) {
  return callout(
    'note',
    '任务卡片',
    `方向任务：${paper.task}。问题签名：${paper.problemSignature}。`,
  );
}

function priorList(seed) {
  return list(
    '前作与既有路线',
    seed.gap.prior.map((item) => `**${item.name}**：${item.approach} 局限：${item.limitation}`),
  );
}

function solutionBlocks(seed, { includeWhyLeverage = true } = {}) {
  const blocks = [
    ...seed.idea.paragraphs.map((text) => p(text)),
    callout('insight', '为什么改这个环节', seed.idea.why),
  ];
  if (includeWhyLeverage) {
    blocks.push(callout('note', '借力点与代价', `${seed.idea.leverage} 边界：${seed.idea.boundary}`));
  } else {
    blocks.push(callout('warn', '适用边界', seed.idea.boundary));
  }
  return blocks;
}

function mainResultBlocks(seed) {
  return [
    p(seed.results.setup),
    table(seed.results.table),
    ...seed.results.reading.map((text) => p(text)),
    evidenceBlock(['S2'], '主结果对应的证据位置；数字成立的条件见下方提示。'),
    callout('warn', '读数字前先看条件', seed.results.caveat),
  ];
}

function ablationBlocks(seed, { includeAllAnalysis = true } = {}) {
  const blocks = [
    ablation(seed.ablations),
    callout(
      'note',
      '四种状态不能混用',
      `${Object.entries(ABLATION_STATUS)
        .map(([, value]) => `${value.label}（${value.hint}）`)
        .join('；')}。材料缺失、未报告、不适用都不能被写成“无效”。`,
    ),
  ];
  const analysis = includeAllAnalysis ? seed.ablationAnalysis : seed.ablationAnalysis.slice(0, 1);
  blocks.push(...analysis.map((text) => p(text)));
  blocks.push(list('论文自述局限', seed.limitations));
  return blocks;
}

function summaryBlocks(seed) {
  return [
    list('论文主张（限定在演示证据内）', seed.summary.claims),
    list('结论成立的条件', seed.summary.conditions),
    list('仍不确定或未覆盖的部分', seed.summary.uncertainties),
    callout('insight', '带走一句话', seed.summary.verdict),
  ];
}

function singleLikeBlocks(paper, seed, mode) {
  const methodBlocks = [
    p(seed.method.intro),
    ...(mode === 'series'
      ? [callout('note', '输入与输出', `输入：${seed.method.input} 输出：${seed.method.output}`)]
      : [
          table({
            caption: '输入与输出',
            headers: ['项目', '内容'],
            rows: [
              ['输入', seed.method.input],
              ['输出', seed.method.output],
            ],
          }),
        ]),
    steps('操作步骤', seed.method.steps),
    formula(seed.method.formula),
    ...(mode === 'single' ? [example(seed.method.example)] : []),
  ];
  return {
    background: seed.background.map((text) => p(text)),
    'direction-task': [...seed.directionTask.map((text) => p(text)), taskCallout(paper)],
    gap: [
      ...seed.gap.paragraphs.map((text) => p(text)),
      priorList(seed),
      callout('warn', '缺口一句话', seed.gap.oneLine),
    ],
    solution: solutionBlocks(seed),
    method: methodBlocks,
    'main-result': mainResultBlocks(seed),
    ablation: ablationBlocks(seed),
    summary: summaryBlocks(seed),
  };
}

function radarBlocks(paper, seed) {
  return {
    background: [...seed.background.map((text) => p(text)), p(seed.directionTask[0]), taskCallout(paper)],
    'problem-solution': [
      ...seed.gap.paragraphs.map((text) => p(text)),
      priorList(seed),
      callout('warn', '缺口一句话', seed.gap.oneLine),
      ...seed.idea.paragraphs.map((text) => p(text)),
      callout('insight', '为什么改这个环节', `${seed.idea.why} 借力点：${seed.idea.leverage}`),
      callout('warn', '适用边界', seed.idea.boundary),
    ],
    method: [
      p(seed.method.intro),
      callout('note', '输入与输出', `输入：${seed.method.input} 输出：${seed.method.output}`),
      steps('操作步骤', seed.method.steps),
      formula(seed.method.formula),
    ],
    results: mainResultBlocks(seed),
    ablation: ablationBlocks(seed),
    summary: summaryBlocks(seed),
  };
}

function deckTextFor(mode, seed) {
  if (mode === 'single') return seed.idea.why;
  if (mode === 'series') return seed.gap.oneLine;
  return seed.idea.leverage;
}

/**
 * 模板阅读器（演示 / 测试替身）：不调用 LLM，只把 fixture 中已结构化的 seed 按三种模式组织成符合信息底线的阅读稿。
 * 它实现了与其他阅读器相同的接口，但只适用于带 seed 的 fixture 演示数据；
 * 真实论文请使用 llm 阅读器（src/pipeline/readers/llm.mjs）。
 */
export class TemplateReader extends PaperReader {
  constructor({ id = 'template-fixture-reader-v1' } = {}) {
    super({ id, kind: 'template' });
  }

  describe() {
    return {
      id: this.id,
      kind: 'template',
      model: null,
      note: '演示/测试替身：只重排 fixture seed，不调用 LLM，不适用于真实论文。',
    };
  }

  async canRead(paper) {
    return Boolean(paper?.readingStatus === 'full' && paper?.seed);
  }

  async read({ paper, mode, issueDate, seriesId = null }) {
    if (!Object.hasOwn(READING_MODES, mode)) throw new Error(`未知阅读模式：${mode}`);
    if (!paper?.seed || paper?.readingStatus !== 'full') {
      throw new Error(`论文 ${paper?.id || '(unknown)'} 状态为 ${paper?.readingStatus}，不得生成正式解读`);
    }
    const seed = paper.seed;
    let sectionBlocks;
    if (mode === 'radar') sectionBlocks = radarBlocks(paper, seed);
    else sectionBlocks = singleLikeBlocks(paper, seed, mode);

    return buildReading({
      paper,
      mode,
      seriesId,
      issueDate,
      readerId: this.id,
      deck: deckTextFor(mode, seed),
      sectionBlocks,
      evidence: seed.evidence,
      limits: seed.limitations,
      suggestedValidation: seed.validation,
      generation: {
        readerKind: 'template',
        model: null,
        attempts: 0,
        materialKind: 'seed',
      },
    });
  }
}
