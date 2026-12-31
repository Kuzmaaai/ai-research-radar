import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clusterPapersForSeries,
  defaultSeriesTitle,
  primaryDirectionOf,
  resolveSeriesOptions,
  seriesIdFor,
} from '../src/pipeline/series.mjs';
import {
  DEFAULT_EVIDENCE_BOUNDARY_NOTE,
  SERIES_SYNTHESIS_PROMPT_VERSION,
  buildSeriesSynthesisMessages,
  normalizeNumberText,
  numberAppears,
  numbersIn,
  readingDigest,
  validateSeriesSynthesis,
} from '../src/pipeline/readers/series-synthesis.mjs';

/* ------------------------------- 聚类 ------------------------------- */

test('同方向串讲聚类：按主方向分组、最小规模与上限、按期号固定 ID、跳过原因留痕', () => {
  assert.equal(primaryDirectionOf({ primaryDirection: 'vlm', directionIds: ['wam'] }), 'vlm');
  assert.equal(primaryDirectionOf({ directionIds: ['vla', 'wam'] }), 'vla');
  assert.equal(primaryDirectionOf({}), '');
  assert.equal(seriesIdFor('2026-12-28', 'llm-foundations'), 'series-2026-12-28-llm-foundations');
  assert.equal(defaultSeriesTitle('VLM', 3), 'VLM同方向串讲：3 篇并行工作');

  const directions = [
    { id: 'vlm', name: 'VLM' },
    { id: 'vla', name: 'VLA' },
    { id: 'wam', name: 'WAM' },
  ];
  const papers = [
    { id: 'p1', primaryDirection: 'vlm', directionIds: ['vlm'] },
    { id: 'p2', directionIds: ['vlm', 'wam'] }, // 无 primaryDirection，回落 directionIds[0]
    { id: 'p3', primaryDirection: 'vlm', directionIds: ['vlm'] },
    { id: 'p4', primaryDirection: 'wam', directionIds: ['wam'] },
    { id: 'p5', primaryDirection: 'vla', directionIds: ['vla', 'wam'] }, // 次要方向 wam 不参与聚类
    { id: 'p6', directionIds: [] },
  ];

  // 1) 门槛、组内上限、超限论文留痕、单篇方向跳过、缺主方向不入组
  const result = clusterPapersForSeries(papers, {
    issueDate: '2026-12-28',
    directions,
    options: { minClusterSize: 2, maxPapersPerSeries: 2, maxSeriesPerIssue: 3 },
  });
  assert.equal(result.clusters.length, 1);
  const cluster = result.clusters[0];
  assert.equal(cluster.id, 'series-2026-12-28-vlm');
  assert.equal(cluster.directionId, 'vlm');
  assert.equal(cluster.directionName, 'VLM');
  assert.deepEqual(cluster.paperIds, ['p1', 'p2']);
  assert.deepEqual(cluster.skippedPaperIds, ['p3']);
  assert.ok(cluster.overflowReason.includes('超出每组上限 2 篇'));
  assert.equal(cluster.title, 'VLM同方向串讲：2 篇并行工作');
  assert.deepEqual(
    result.smallClusters.map((entry) => entry.directionId).sort(),
    ['vla', 'wam'],
    '只有一篇正式解读的方向不生成串讲，并记录原因',
  );
  assert.ok(result.smallClusters.every((entry) => entry.reason.includes('少于 2 篇')));
  assert.deepEqual(result.ungrouped, [{ paperId: 'p6', reason: '论文缺少主方向，无法归入同方向串讲' }]);

  // 2) 同等规模方向按配置顺序排；超出 maxSeriesPerIssue 的方向记录跳过
  const twoClusters = clusterPapersForSeries(
    [
      { id: 'w1', primaryDirection: 'wam' },
      { id: 'w2', primaryDirection: 'wam' },
      { id: 'v1', primaryDirection: 'vlm' },
      { id: 'v2', primaryDirection: 'vlm' },
    ],
    { issueDate: '2026-12-28', directions, options: { maxSeriesPerIssue: 1 } },
  );
  assert.deepEqual(twoClusters.clusters.map((entry) => entry.directionId), ['vlm'], 'VLM 在配置顺序中更靠前');
  assert.equal(twoClusters.skippedClusters.length, 1);
  assert.equal(twoClusters.skippedClusters[0].directionId, 'wam');
  assert.ok(twoClusters.skippedClusters[0].reason.includes('上限 1 组'));

  // 3) 关闭串讲时所有论文留痕为未成组
  const disabled = clusterPapersForSeries(papers, { issueDate: '2026-12-28', directions, options: { enabled: false } });
  assert.equal(disabled.clusters.length, 0);
  assert.equal(disabled.ungrouped.length, papers.length);
  assert.ok(disabled.ungrouped[0].reason.includes('enabled=false'));

  // 4) 配置解析与范围收敛
  const resolved = resolveSeriesOptions({ seriesOptions: { enabled: 'false', minClusterSize: 1, maxSeriesPerIssue: 99, maxPapersPerSeries: '3' } });
  assert.equal(resolved.enabled, false);
  assert.equal(resolved.minClusterSize, 2);
  assert.equal(resolved.maxSeriesPerIssue, 6);
  assert.equal(resolved.maxPapersPerSeries, 3);
  assert.deepEqual(resolveSeriesOptions({}), {
    enabled: true,
    strategy: 'primary-direction',
    minClusterSize: 2,
    maxSeriesPerIssue: 3,
    maxPapersPerSeries: 5,
  });
});

/* --------------------------- 串讲综合校验 --------------------------- */

const PAPER_A = {
  id: 'arxiv-2612.50011',
  title: 'Grounded Vision-Language Models for Dense Charts',
  abstract: 'We improve chart question answering accuracy by 4.2 points on ChartQA.',
  task: 'VLM · arXiv cs.CV',
  problemSignature: '视觉语言模型在密集图表上难以定位证据区域',
  keywords: ['chart grounding', 'vision-language model'],
  directionIds: ['vlm'],
  primaryDirection: 'vlm',
};
const PAPER_B = {
  id: 'arxiv-2612.50012',
  title: 'Spatial Reasoning in Vision-Language Models with Scene Graphs',
  abstract: 'We improve spatial question answering accuracy by 6.1 points over baselines.',
  task: 'VLM · arXiv cs.CV',
  problemSignature: '视觉语言模型缺少显式空间关系表示',
  keywords: ['scene graph', 'spatial reasoning'],
  directionIds: ['vlm'],
  primaryDirection: 'vlm',
};

function makeContext() {
  return {
    seriesId: 'series-2026-12-28-vlm',
    issueDate: '2026-12-28',
    directionId: 'vlm',
    directionName: 'VLM',
    papers: [PAPER_A, PAPER_B],
    materialsByPaperId: {
      [PAPER_A.id]: 'Grounded Vision-Language Models for Dense Charts ... improves chart question answering accuracy by 4.2 points on ChartQA.',
      [PAPER_B.id]: 'Spatial Reasoning ... using scene graphs ... improves spatial question answering accuracy by 6.1 points over baselines.',
    },
    readingsByPaperId: {
      [PAPER_A.id]: {
        deck: '核心主张：区域视觉定位监督提升图表问答',
        sections: [{ id: 'summary', title: '带条件的总结', blocks: [{ type: 'p', text: '图表问答提升 4.2 分。' }] }],
        evidence: [{ id: 'S1', locator: '§4 表 1', quote: 'improves ... by 4.2 points', supports: '主结果' }],
        limits: ['只在图表问答上评估'],
      },
      [PAPER_B.id]: { deck: '核心主张：场景图中间表示提升空间推理', sections: [], evidence: [], limits: [] },
    },
  };
}

function validSeriesPayload() {
  return {
    title: 'VLM 图表定位与空间推理：同一方向下的并行方案',
    sharedProblem: '两篇工作都针对视觉语言模型在细粒度视觉理解上的不足：一篇关注图表区域定位，一篇关注对象间空间关系。',
    comparisonRows: [
      {
        dimension: '任务与设定',
        values: {
          [PAPER_A.id]: '图表问答中的区域视觉定位，使用区域监督训练视觉语言模型。',
          [PAPER_B.id]: '空间问答中的关系推理，使用场景图作为中间表示。',
        },
      },
      {
        dimension: '证据与协议',
        values: {
          [PAPER_A.id]: '报告图表问答提升 4.2 分，评估集中在图表任务。',
          [PAPER_B.id]: '报告空间问答提升 6.1 分，任务与指标和前者不同，不能直接横比。',
        },
      },
      {
        dimension: '不能说明什么',
        values: {
          [PAPER_A.id]: '不能说明该方法能迁移到开放域场景理解。',
          [PAPER_B.id]: '不能说明场景图表示能直接改善图表定位。',
        },
      },
    ],
    synthesis: [
      '两篇工作都在补视觉语言模型的细粒度视觉理解短板，但切入点不同：一篇从区域定位监督入手，另一篇从场景图结构入手。',
      '两者报告的提升来自不同任务与协议，只能并列比较机制差异，不能排统一榜。',
    ],
    chooseGuide: ['目标是图表细粒度定位时可参考第一篇，目标是空间关系推理时可参考第二篇。'],
    openQuestions: ['两条路线能否在同一模型与同一协议下互补叠加？'],
    evidenceBoundaryNote: '两篇是同一方向下的并行方案，没有证据表明存在继承或引用关系；协议不同，不排统一榜。',
  };
}

test('串讲综合校验：覆盖每篇、数字可溯源、禁止排名表述，证据边界由代码固定', () => {
  assert.equal(SERIES_SYNTHESIS_PROMPT_VERSION, 'series-synthesis-v1');
  const context = makeContext();

  // 1) 合法输出通过并归一化；模型试图塞入继承箭头/统一排行也被代码覆盖
  const parsed = validSeriesPayload();
  parsed.evidenceBoundary = {
    note: '模型自己的边界说明',
    inheritanceEdges: [{ from: PAPER_A.id, to: PAPER_B.id, evidenceRef: '编造证据' }],
    rankingPolicy: 'unified_leaderboard',
  };
  parsed.paperIds = [PAPER_A.id, PAPER_B.id];
  const ok = validateSeriesSynthesis(parsed, context);
  assert.deepEqual(ok.errors, []);
  assert.equal(ok.normalized.evidenceBoundary.rankingPolicy, 'no_unified_leaderboard');
  assert.deepEqual(ok.normalized.evidenceBoundary.inheritanceEdges, []);
  assert.equal(ok.normalized.evidenceBoundary.note, parsed.evidenceBoundaryNote);
  assert.equal(ok.normalized.comparisonRows.length, 3);
  assert.ok(ok.normalized.comparisonRows.every((row) => row.values[PAPER_A.id] && row.values[PAPER_B.id]));

  // 缺少 evidenceBoundaryNote 时使用默认边界说明
  const noNote = validSeriesPayload();
  delete noNote.evidenceBoundaryNote;
  const withDefault = validateSeriesSynthesis(noNote, context);
  assert.deepEqual(withDefault.errors, []);
  assert.equal(withDefault.normalized.evidenceBoundary.note, DEFAULT_EVIDENCE_BOUNDARY_NOTE);
  assert.deepEqual(withDefault.normalized.chooseGuide, parsed.chooseGuide);
  assert.deepEqual(withDefault.normalized.openQuestions, parsed.openQuestions);

  // 2) 缺某篇取值 / 含未知论文 ID / 维度重复
  const missingCell = validSeriesPayload();
  missingCell.comparisonRows[1].values = { [PAPER_A.id]: '只有一篇的值' };
  const missingResult = validateSeriesSynthesis(missingCell, context);
  assert.ok(missingResult.errors.some((error) => error.includes('缺') && error.includes(PAPER_B.id) && error.includes('的值')));
  assert.equal(missingResult.normalized, null);

  const unknownPaper = validSeriesPayload();
  unknownPaper.comparisonRows[0].values['arxiv-9999.99999'] = '未知论文的值';
  assert.ok(validateSeriesSynthesis(unknownPaper, context).errors.some((error) => error.includes('未知论文 ID：arxiv-9999.99999')));

  const duplicateDimension = validSeriesPayload();
  duplicateDimension.comparisonRows[2].dimension = duplicateDimension.comparisonRows[1].dimension;
  assert.ok(validateSeriesSynthesis(duplicateDimension, context).errors.some((error) => error.includes('比较维度重复')));

  // 3) 编造数字：单元格里的数字必须在该篇材料/阅读稿里；综合文本的数字必须在任一篇里
  const fabricatedCell = validSeriesPayload();
  fabricatedCell.comparisonRows[1].values[PAPER_A.id] = '报告图表问答提升 9.9 分。';
  const fabricatedCellResult = validateSeriesSynthesis(fabricatedCell, context);
  assert.ok(
    fabricatedCellResult.errors.some((error) => error.includes('9.9') && error.includes(PAPER_A.id) && error.includes('不得编造数字')),
    fabricatedCellResult.errors.join('；'),
  );

  const crossPaperNumber = validSeriesPayload();
  crossPaperNumber.comparisonRows[1].values[PAPER_A.id] = '报告提升 6.1 分。';
  assert.ok(
    validateSeriesSynthesis(crossPaperNumber, context).errors.some(
      (error) => error.includes('6.1') && error.includes(PAPER_A.id) && error.includes('未能在该篇材料'),
    ),
    '数字出现在另一篇材料里不能算作本篇证据',
  );

  const fabricatedSynthesis = validSeriesPayload();
  fabricatedSynthesis.synthesis[1] = '两者平均提升 12.7 分，综合排名第一。';
  const fabricatedSynthesisErrors = validateSeriesSynthesis(fabricatedSynthesis, context).errors;
  assert.ok(fabricatedSynthesisErrors.some((error) => error.includes('12.7') && error.includes('synthesis[1]')));
  assert.ok(fabricatedSynthesisErrors.some((error) => error.includes('synthesis[1]') && error.includes('排名/统一榜单')));

  // 4) 排名表述在标题 / 单元格 / 选择建议里都会拦截（“不排统一榜”这类否定表述不误伤）
  const rankedTitle = validSeriesPayload();
  rankedTitle.title = '本期最强论文与最佳论文对比';
  assert.ok(validateSeriesSynthesis(rankedTitle, context).errors.some((error) => error.includes('title') && error.includes('排名/统一榜单')));

  const rankedCell = validSeriesPayload();
  rankedCell.comparisonRows[0].values[PAPER_B.id] = '综合排名第一，明显优于另一篇。';
  assert.ok(
    validateSeriesSynthesis(rankedCell, context).errors.some((error) => error.includes('排名/统一榜单')),
  );

  const negativeBoundary = validSeriesPayload();
  negativeBoundary.evidenceBoundaryNote = '两篇为并行方案，不排统一榜，没有证据表明存在继承关系。';
  assert.deepEqual(validateSeriesSynthesis(negativeBoundary, context).errors, [], '否定式边界说明不应被误判为排名');

  // 5) 空输出、维度不足、综合为空
  assert.ok(validateSeriesSynthesis(null, context).errors.some((error) => error.includes('顶层必须是 JSON 对象')));
  const oneRow = validSeriesPayload();
  oneRow.comparisonRows = oneRow.comparisonRows.slice(0, 1);
  assert.ok(validateSeriesSynthesis(oneRow, context).errors.some((error) => error.includes('至少需要 2 个比较维度')));
  const noSynthesis = validSeriesPayload();
  noSynthesis.synthesis = [];
  assert.ok(validateSeriesSynthesis(noSynthesis, context).errors.some((error) => error.includes('synthesis 不能为空')));
});

test('串讲综合提示词与阅读稿摘要：包含共同方向、每篇材料、禁止排名与继承箭头约束', () => {
  const context = makeContext();
  const digest = readingDigest(context.readingsByPaperId[PAPER_A.id]);
  assert.ok(digest.includes('核心主张：区域视觉定位监督提升图表问答'));
  assert.ok(digest.includes('4.2 分'));
  assert.ok(digest.includes('S1'));
  assert.ok(digest.includes('只在图表问答上评估'));
  assert.ok(readingDigest(context.readingsByPaperId[PAPER_A.id], 80).includes('已截断'));

  const messages = buildSeriesSynthesisMessages(context);
  assert.equal(messages.length, 2);
  assert.equal(messages[0].role, 'system');
  const system = messages[0].content;
  assert.match(system, /不得排统一榜/);
  assert.match(system, /不得凭空画继承箭头/);
  assert.match(system, /不得编造/);
  const user = messages[1].content;
  assert.ok(user.includes('任务类型：series-synthesis'));
  assert.ok(user.includes('series-2026-12-28-vlm'));
  assert.ok(user.includes('共同方向：VLM（vlm）'));
  assert.ok(user.includes(`论文 A｜${PAPER_A.id}`));
  assert.ok(user.includes(`论文 B｜${PAPER_B.id}`));
  assert.ok(user.includes('<<<串讲材料开始>>>'));
  assert.ok(user.includes('4.2 points on ChartQA'));
  assert.ok(!user.includes('VLM 图表定位与空间推理'), '提示词不应包含示例输出标题');
});

test('串讲综合数字校验：LaTeX 千分位与区间/集合标点不误判，编造数字仍被拦截', () => {
  const context = makeContext();
  context.materialsByPaperId[PAPER_A.id] = [
    'Grounded Vision-Language Models for Dense Charts ... improves chart question answering accuracy by 4.2 points on ChartQA.',
    'Experiments use horizon $T=256{,}000$, action set $K\\in\\{5,10\\}$, tolerance $0.1$ with $\\alpha\\in(0,1]$, and coverage $92.30 \\pm 0.87\\%$.',
  ].join('\n');
  context.readingsByPaperId[PAPER_A.id] = {
    deck: '核心主张：区域视觉定位监督提升图表问答',
    sections: [
      {
        id: 'setup',
        title: '实验设定',
        blocks: [
          {
            type: 'p',
            text: '有限动作线性实验取 $T=256\\,000$，动作数 $K\\in\\{5,10\\}$，$\\alpha\\in(0,1]$，覆盖率 92.30 ± 0.87%。',
          },
        ],
      },
    ],
    evidence: [{ id: 'S1', locator: '§4 表 1', quote: 'improves ... by 4.2 points', supports: '主结果' }],
    limits: [],
  };

  // 综合里用普通写法引用材料中的 LaTeX 数字：256{,}000 / 256\,000 → 256,000，{5,10} 不是 510，(0,1] 不是 01
  const payload = validSeriesPayload();
  payload.comparisonRows[0].values[PAPER_A.id] = '时间步写成 256,000 与 256000 两种形式，动作集 {5,10}，区间 (0,1]，容差 0.1。';
  payload.comparisonRows[1].values[PAPER_A.id] = '报告图表问答提升 4.2 分，覆盖率 92.30%（±0.87）。';
  const ok = validateSeriesSynthesis(payload, context);
  assert.deepEqual(ok.errors, []);
  assert.ok(ok.normalized.comparisonRows[0].values[PAPER_A.id].includes('256,000'));

  // 真正编造的数字仍然被拦截
  const fabricated = validSeriesPayload();
  fabricated.comparisonRows[0].values[PAPER_A.id] = '时间步 999999，提升 9.9 分。';
  const errors = validateSeriesSynthesis(fabricated, context).errors;
  assert.ok(errors.some((error) => error.includes('999999') && error.includes('不得编造数字')), errors.join('；'));
  assert.ok(errors.some((error) => error.includes('9.9') && error.includes('不得编造数字')), errors.join('；'));
});

test('数字溯源：省略整数位的小数 .007 与 0.007 等价，且不误改已有数字与网址', () => {
  const normalized = normalizeNumberText('AbsRel 变化最多 .007，另一处 - .5');
  assert.ok(normalized.includes('0.007'));
  assert.ok(normalized.includes('- 0.5'));
  assert.equal(numberAppears('0.007', normalizeNumberText('AbsRel 变化最多 .007')), true);
  assert.ok(numbersIn('0.007').includes('0.007'));
  assert.equal(normalizeNumberText('2612.47022 / github.com / v0.36.0'), '2612.47022 / github.com /  0.36.0');
  assert.equal(numberAppears('0.008', normalizeNumberText('AbsRel 变化最多 .007')), false);
});
