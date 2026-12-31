/**
 * 同方向串讲综合（series-synthesis）：
 *
 * live 模式下，同一主方向入选多篇论文时，由阅读器依据各篇「单篇阅读稿 + 论文元数据 + 全文材料」
 * 生成跨篇比较材料（共同问题、比较维度表、综合判断、选择建议、待回答问题、证据边界）。
 *
 * 代码层强制三条底线，模型无法绕过：
 *   1) rankingPolicy 固定为 no_unified_leaderboard（不排统一榜）；
 *   2) inheritanceEdges 固定为空数组（没有逐条证据就不画继承箭头）；
 *   3) 比较单元格里出现的数字必须能在该篇材料或单篇阅读稿中找到；综合文本里的数字必须能在任一篇中找到。
 * 同时拦截“第一名 / 综合排名 / 统一排行榜”等排名表述，校验失败进入修复循环，修复耗尽则该组不发布。
 */

export const SERIES_SYNTHESIS_PROMPT_VERSION = 'series-synthesis-v1';

export const DEFAULT_EVIDENCE_BOUNDARY_NOTE =
  '本组串讲按论文主方向自动聚类：这些工作是同一方向、共同问题下的并行方案，当前没有证据表明存在引用或继承关系，因此不画继承箭头；各篇的指标、数据集、预算与比较协议不同，不排统一榜，比较表中的数字只用于说明机制差异。';

const MAX_PER_PAPER_DIGEST_CHARS = 9000;

const FORBIDDEN_RANKING_RE =
  /(统一排行榜|综合排行榜|综合榜单|综合排名|总排名|排名第[一二三四五六七八九十\d]+|排第[一二三四五六七八九十\d]+|第一名|最佳论文|最强论文|谁最强)/;

const SERIES_SYNTHESIS_SYSTEM_PROMPT = `你是「研究方向雷达」的同方向串讲综合作者。同一主方向在本期入选了多篇论文，你需要只依据用户消息提供的论文元数据、全文材料与单篇阅读稿，写出跨篇比较与综合材料。

硬性规则：
1) 只使用用户消息中提供的论文信息、全文材料与单篇阅读稿。不得编造论文里没有的数字、实验、结论、引用或来源。comparisonRows 每个单元格里出现的数字都必须能在对应论文的材料或阅读稿中找到；综合文本里出现的数字必须能在任一篇论文的材料或阅读稿中找到。
2) 不得排统一榜：不同论文的数据集、指标、预算、比较协议可能不同，禁止给出名次、统一排行榜、综合评分，或“最好 / 第一名 / 最强”等表述。可以说明每篇工作各自在什么条件下成立。
3) 不得凭空画继承箭头或声称继承关系：没有明确证据时，只能把它们描述为同一方向、共同问题下的并行方案（可能互补、竞争或约束不同），并明确写出“没有证据表明存在继承或引用关系”。不要编造作者、机构或代际关系。
4) comparisonRows 至少给出 3 个有比较意义的维度（例如：任务与设定、关键改动、实验协议与证据、成立条件与局限、不能说明什么）。每个维度必须为每篇论文各写一条具体、可核对的单元格；单元格写事实与条件，不写排名。
5) sharedProblem 说明这些工作共同面对的问题（限定在本期论文与所给材料内）；synthesis 写出共同点、关键差异（机制 / 约束 / 代价）以及从并列中能读出的判断，至少 2 段；chooseGuide 按约束给出选择建议（不是按名次）；openQuestions 写仍待回答的问题；evidenceBoundaryNote 说明证据边界（并行方案、无继承证据、协议不同不排统一榜）。
6) 所有叙述使用简体中文（论文标题、模型名与术语可保留原文）。
7) 输出必须是纯 JSON 对象，不要 Markdown 代码块围栏，不要注释，不要多余解释。`;

function textOf(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function letterFor(index) {
  return String.fromCharCode(65 + (index % 26));
}

/** 把一篇阅读稿压成适合放进综合提示词的纯文本摘要（保留数字、证据引文、消融状态与局限） */
export function readingDigest(reading, maxChars = MAX_PER_PAPER_DIGEST_CHARS) {
  const lines = [];
  const text = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
  lines.push(`主线：${text(reading?.deck)}`);
  for (const section of reading?.sections || []) {
    const body = [];
    for (const block of section.blocks || []) {
      switch (block.type) {
        case 'p':
          if (text(block.text)) body.push(text(block.text));
          break;
        case 'callout':
          body.push(`[${block.tone || 'note'}] ${text(block.title)}：${text(block.text)}`);
          break;
        case 'list':
          body.push(`${text(block.title) || '列表'}：${(block.items || []).map(text).filter(Boolean).join('；')}`);
          break;
        case 'steps':
          body.push(
            `${text(block.title) || '步骤'}：${(block.items || [])
              .map((item) => `${text(item?.title)}（${text(item?.text)}）`)
              .join('；')}`,
          );
          break;
        case 'formula':
          body.push(`公式：${text(block.expression)}（白话：${text(block.plain)}）`);
          break;
        case 'example':
          body.push(`例子（${text(block.title)}）：${text(block.text)}`);
          break;
        case 'table': {
          const rows = [block.headers || [], ...(block.rows || [])].map((row) => (row || []).join(' | ')).join(' / ');
          body.push(`表格${block.caption ? `（${text(block.caption)}）` : ''}：${rows}`);
          break;
        }
        case 'evidence':
          body.push(`证据引用 ${(block.refs || []).join(',')}：${text(block.note)}`);
          break;
        case 'ablation':
          body.push(
            `消融：${(block.items || [])
              .map((item) => `${text(item?.name)}[${text(item?.status)}]：${text(item?.result)} → ${text(item?.conclusion)}`)
              .join('；')}`,
          );
          break;
        default:
          break;
      }
    }
    if (body.length > 0) lines.push(`【${text(section.title) || section.id}】\n${body.join('\n')}`);
  }
  if (Array.isArray(reading?.evidence) && reading.evidence.length > 0) {
    lines.push(
      `证据定位：\n${reading.evidence
        .map((item) => `${item.id} ${text(item.locator)}：“${text(item.quote)}”`)
        .join('\n')}`,
    );
  }
  if (Array.isArray(reading?.limits) && reading.limits.length > 0) {
    lines.push(`论文自述局限：${reading.limits.map(text).join('；')}`);
  }
  if (Array.isArray(reading?.suggestedValidation) && reading.suggestedValidation.length > 0) {
    lines.push(`建议后续验证：${reading.suggestedValidation.map(text).join('；')}`);
  }
  let out = lines.join('\n\n');
  if (maxChars > 0 && out.length > maxChars) out = `${out.slice(0, maxChars)}\n…（阅读稿摘要过长，已截断）`;
  return out;
}

export function buildSeriesSynthesisMessages({
  seriesId,
  issueDate,
  directionId,
  directionName = '',
  papers = [],
  readingsByPaperId = {},
  materialsByPaperId = {},
}) {
  const letters = papers.map((paper, index) => `${letterFor(index)}（${paper.id}）`).join('、');
  const paperBlocks = papers
    .map((paper, index) => {
      const reading = readingsByPaperId[paper.id];
      const material = String(materialsByPaperId[paper.id] || '');
      const metaLines = [
        `论文 ${letterFor(index)}｜${paper.id}`,
        `标题：${paper.title}`,
        `作者：${(paper.authors || []).join('、') || '未提供'}`,
        `方向：${(paper.directionIds || []).join('、') || '未注明'}`,
        `任务：${paper.task || '未注明'}`,
        `问题签名：${paper.problemSignature || '未注明'}`,
        `关键词：${(paper.keywords || []).join('、') || '未提供'}`,
        `摘要：${paper.abstract || '未提供'}`,
      ];
      const materialExcerpt =
        material.length > 4000 ? `${material.slice(0, 4000)}\n…（全文材料过长，此处只附前 4000 字，完整材料已在单篇阅读稿中体现）` : material;
      return `${metaLines.join('\n')}\n单篇阅读稿摘要：\n${readingDigest(reading)}\n原文材料摘录：\n${materialExcerpt}`;
    })
    .join('\n\n');

  const valueShape = papers
    .map((paper) => `        "${paper.id}": "该篇在维度下的具体事实与条件"`)
    .join(',\n');
  const shape = `{
  "title": "串讲标题（<=60字，概括共同问题，不含名次或最强等表述）",
  "sharedProblem": "共同问题（限定材料内，说明这些工作共同面对什么）",
  "comparisonRows": [
    {
      "dimension": "任务与设定",
      "values": {
${valueShape}
      }
    }
  ],
  "synthesis": ["综合判断第 1 段", "综合判断第 2 段"],
  "chooseGuide": ["按约束选择建议（不按名次）"],
  "openQuestions": ["仍待回答的问题"],
  "evidenceBoundaryNote": "证据边界：并行方案、没有证据表明存在继承或引用关系、协议不同不排统一榜、数字只用于说明机制差异"
}`;

  const userPrompt = `任务类型：series-synthesis（同方向串讲综合）
串讲 ID：${seriesId}
期号日期：${issueDate}
共同方向：${directionName || directionId}（${directionId}）
本期该方向入选论文：${letters || papers.map((paper) => paper.id).join('、')}

规则提醒：
- comparisonRows 的每个维度都必须覆盖全部 ${papers.length} 篇论文，values 的键必须且只能是上面的论文 ID；
- 禁止“第一名 / 综合排名 / 统一排行榜 / 最佳论文 / 最强”等排名表述；
- 不要声称某篇继承、引用或基于另一篇，除非材料里有逐字证据；本任务没有提供此类证据，应明确写“没有证据表明存在继承或引用关系”；
- 数字只能来自所提供的材料与单篇阅读稿，不得编造或换算。

${'<<<串讲材料开始>>>'}
${paperBlocks}
${'<<<串讲材料结束>>>'}

请严格按以下 JSON 结构输出完整结果（不要代码块围栏，不要只给差异）：
${shape}`;

  return [
    { role: 'system', content: SERIES_SYNTHESIS_SYSTEM_PROMPT },
    { role: 'user', content: userPrompt },
  ];
}

export function buildSeriesSynthesisRepairMessage(errors) {
  const list = (Array.isArray(errors) ? errors : [errors]).filter(Boolean).slice(0, 20);
  return `上一次输出未通过串讲综合校验，请修正以下问题，然后重新输出完整 JSON（不要只给差异，不要加代码块围栏）：
${list.map((error, index) => `${index + 1}. ${error}`).join('\n')}

提醒：
- comparisonRows 至少 3 个有效维度，每个维度都要为全部论文给出非空单元格；
- 单元格与综合文本中的数字必须来自对应论文的材料或单篇阅读稿，不得编造、换算或把不同数字拼成新数字；某个数字找不到出处时，删掉该数字或改用材料里确实出现的表述；
- 不得出现排名、统一排行榜或“最好 / 最强”等跨篇优劣判断；
- 不得声称继承或引用关系；evidenceBoundaryNote 应说明并行方案、无继承证据、协议不同不排统一榜。`;
}

// 数字只认小数点（连续点分序列如 0.36.0 整体视为一个版本号 token）；逗号先按千分位/LaTeX 排版处理，避免 (0,1]、{5,10} 被当成 01、510
const NUMBER_RE = /(?<![A-Za-z0-9])(\d+(?:\.\d+)+|\d+)(%?)/g;

export function normalizeNumberText(value) {
  return String(value ?? '')
    .toLowerCase()
    // 版本号前缀：v0.36.0 → 0.36.0，让整段点分版本号被完整识别，避免被切成 36.0 片段后误判为材料里找不到
    .replace(/\bv(?=\d+(?:\.\d+)+)/g, ' ')
    // 省略整数位的小数：.007 / -.5 → 0.007 / -0.5，与模型常写的 0.007 等价（2026-12-31 串讲因 .007↔0.007 误判失败）
    .replace(/(^|[^0-9A-Za-z])\.(\d+)/g, (_, prefix, digits) => `${prefix}0.${digits}`)
    // LaTeX 千分位与稀疏排版：256{,}000 与 256\,000 都还原为 256000
    .replace(/\{\s*,\s*\}/g, ',')
    .replace(/(\d)\\,(?=(\d{3})+(?!\d))/g, '$1')
    .replace(/(\d)\\ (?=(\d{3})+(?!\d))/g, '$1')
    // 千分位逗号：256,000 / 1,256,000 → 256000 / 1256000；小数点仍保留
    .replace(/(\d),(?=(\d{3})+(?!\d))/g, '$1');
}

export function numbersIn(value) {
  const found = [];
  const text = normalizeNumberText(value);
  NUMBER_RE.lastIndex = 0;
  let match;
  while ((match = NUMBER_RE.exec(text))) {
    const token = `${match[1]}${match[2] || ''}`;
    // 只核对两位以上或带小数的数字：避免把“2 篇”“3 个维度”这类结构计数误判为编造数据
    const core = token.replace('%', '');
    if (core.length >= 2 || core.includes('.')) found.push(token);
  }
  return [...new Set(found)];
}

/**
 * 数字是否在原文本中以独立数字出现（前后不能紧邻数字或小数点）。
 * 不能用“去掉所有标点再 includes”的办法：论文 ID（如 arxiv-2612.50011）里的连续数字
 * 会把 6.1 → 61 之类的片段误判为已找到。
 */
export function numberAppears(token, haystack) {
  const core = String(token || '').replace(/%$/, '');
  if (!core) return true;
  const escaped = core.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^0-9.])${escaped}(?![0-9])`, 'i').test(haystack);
}

function buildHaystacks(context) {
  const byPaper = new Map();
  const globalParts = [context.seriesId || '', context.issueDate || '', context.directionId || '', context.directionName || ''];
  for (const paper of context.papers || []) {
    const reading = context.readingsByPaperId?.[paper.id] || null;
    const material = context.materialsByPaperId?.[paper.id] || '';
    const metaText = [
      paper.id,
      paper.title,
      paper.abstract,
      paper.task,
      paper.problemSignature,
      paper.venue,
      paper.publishedAt,
      ...(paper.keywords || []),
      ...(paper.authors || []),
      ...(paper.organizations || []),
    ].join(' ');
    const readingJson = JSON.stringify(reading || {});
    const haystack = normalizeNumberText([metaText, material, readingJson].join('\n'));
    byPaper.set(paper.id, haystack);
    globalParts.push(metaText, material, readingJson);
  }
  return { byPaper, global: normalizeNumberText(globalParts.join('\n')) };
}

function numberGroundingErrors(value, haystack, where) {
  const errors = [];
  for (const token of numbersIn(value)) {
    if (!numberAppears(token, haystack)) {
      errors.push(`${where} 的数字 ${token} 未能在该篇材料或单篇阅读稿中找到（不得编造数字）`);
    }
  }
  return errors;
}

function rankingErrors(value, where) {
  const match = FORBIDDEN_RANKING_RE.exec(String(value ?? ''));
  if (!match) return [];
  return [`${where} 含排名/统一榜单表述“${match[0]}”（必须改为按条件与机制描述，不排统一榜）`];
}

/**
 * 校验并归一化模型输出的串讲综合 JSON。
 * @returns {{ errors: string[], normalized: object | null }}
 */
export function validateSeriesSynthesis(parsed, context = {}) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { errors: ['顶层必须是 JSON 对象'], normalized: null };
  }
  const paperIds = (context.papers || []).map((paper) => paper.id);
  const paperSet = new Set(paperIds);
  const hay = buildHaystacks(context);
  const errors = [];
  const text = (value) => (typeof value === 'string' ? value.trim() : '');

  const title = text(parsed.title);
  if (!title) errors.push('title 必须是非空字符串（串讲标题）');
  else if (title.length > 80) errors.push(`title 过长（${title.length} 字，最多 80 字）`);
  errors.push(...rankingErrors(title, 'title'));
  errors.push(...numberGroundingErrors(title, hay.global, 'title'));

  const sharedProblem = text(parsed.sharedProblem);
  if (!sharedProblem) errors.push('sharedProblem 必须是非空字符串（共同问题）');
  else if (sharedProblem.length > 1200) errors.push(`sharedProblem 过长（${sharedProblem.length} 字，最多 1200 字）`);
  errors.push(...rankingErrors(sharedProblem, 'sharedProblem'));
  errors.push(...numberGroundingErrors(sharedProblem, hay.global, 'sharedProblem'));

  const rowsRaw = parsed.comparisonRows;
  const comparisonRows = [];
  if (!Array.isArray(rowsRaw) || rowsRaw.length === 0) {
    errors.push('comparisonRows 必须是非空数组（至少 2 个比较维度）');
  } else {
    if (rowsRaw.length < 2) errors.push('comparisonRows 至少需要 2 个比较维度');
    if (rowsRaw.length > 8) errors.push(`comparisonRows 最多 8 个比较维度（当前 ${rowsRaw.length} 个）`);
    const seenDimensions = new Set();
    rowsRaw.slice(0, 8).forEach((row, index) => {
      if (!row || typeof row !== 'object' || Array.isArray(row)) {
        errors.push(`comparisonRows[${index}] 必须是对象`);
        return;
      }
      const dimension = text(row.dimension);
      if (!dimension) errors.push(`comparisonRows[${index}] 缺 dimension（比较维度名称）`);
      else if (dimension.length > 40) errors.push(`比较维度名称过长（${dimension.length} 字，最多 40 字）`);
      if (dimension && seenDimensions.has(dimension)) errors.push(`比较维度重复：${dimension}`);
      if (dimension) seenDimensions.add(dimension);
      const where = dimension || `comparisonRows[${index}]`;
      errors.push(...rankingErrors(dimension, `${where} 的维度名称`));

      const valuesRaw =
        row.values && typeof row.values === 'object' && !Array.isArray(row.values) ? row.values : {};
      for (const key of Object.keys(valuesRaw)) {
        if (!paperSet.has(key)) errors.push(`比较维度「${where}」含未知论文 ID：${key}`);
      }
      const values = {};
      for (const paperId of paperIds) {
        const value = text(valuesRaw[paperId]);
        if (!value) {
          errors.push(`比较维度「${where}」缺 ${paperId} 的值`);
          continue;
        }
        if (value.length > 600) errors.push(`比较维度「${where}」对 ${paperId} 的值过长（${value.length} 字，最多 600 字）`);
        errors.push(...rankingErrors(value, `比较维度「${where}」对 ${paperId}`));
        errors.push(...numberGroundingErrors(value, hay.byPaper.get(paperId) || '', `比较维度「${where}」对 ${paperId}`));
        values[paperId] = value;
      }
      if (dimension) comparisonRows.push({ dimension, values });
    });
  }

  const normalizeList = (value, field, { required = false, maxItems = 8, maxLen = 500 } = {}) => {
    if (value === undefined || value === null) {
      if (required) errors.push(`${field} 必须是非空字符串数组`);
      return [];
    }
    if (!Array.isArray(value)) {
      errors.push(`${field} 必须是字符串数组`);
      return [];
    }
    const items = [];
    value.forEach((item, index) => {
      const entry = text(item);
      if (!entry) {
        errors.push(`${field}[${index}] 必须是非空字符串`);
        return;
      }
      if (entry.length > maxLen) errors.push(`${field}[${index}] 过长（${entry.length} 字，最多 ${maxLen} 字）`);
      errors.push(...rankingErrors(entry, `${field}[${index}]`));
      errors.push(...numberGroundingErrors(entry, hay.global, `${field}[${index}]`));
      items.push(entry);
    });
    if (items.length > maxItems) errors.push(`${field} 最多 ${maxItems} 条（当前 ${items.length} 条）`);
    if (required && items.length === 0) errors.push(`${field} 不能为空`);
    return items.slice(0, maxItems);
  };

  const synthesis = normalizeList(parsed.synthesis, 'synthesis', { required: true, maxItems: 8, maxLen: 2000 });
  const chooseGuide = normalizeList(parsed.chooseGuide, 'chooseGuide', { required: false, maxItems: 8, maxLen: 500 });
  const openQuestions = normalizeList(parsed.openQuestions, 'openQuestions', { required: false, maxItems: 8, maxLen: 500 });

  let boundaryNote = '';
  if (parsed.evidenceBoundaryNote !== undefined && parsed.evidenceBoundaryNote !== null) {
    if (typeof parsed.evidenceBoundaryNote !== 'string') {
      errors.push('evidenceBoundaryNote 必须是字符串');
    } else {
      boundaryNote = parsed.evidenceBoundaryNote.trim();
      if (boundaryNote.length > 1200) errors.push(`evidenceBoundaryNote 过长（${boundaryNote.length} 字，最多 1200 字）`);
      errors.push(...numberGroundingErrors(boundaryNote, hay.global, 'evidenceBoundaryNote'));
    }
  }

  if (errors.length > 0) return { errors, normalized: null };

  return {
    errors: [],
    normalized: {
      title,
      sharedProblem,
      comparisonRows,
      synthesis,
      chooseGuide,
      openQuestions,
      // 证据边界由代码固定：没有逐条证据（当前输入不包含引用/继承证据）就不允许画继承箭头，也不允许排统一榜
      evidenceBoundary: {
        note: boundaryNote || DEFAULT_EVIDENCE_BOUNDARY_NOTE,
        inheritanceEdges: [],
        rankingPolicy: 'no_unified_leaderboard',
      },
    },
  };
}
