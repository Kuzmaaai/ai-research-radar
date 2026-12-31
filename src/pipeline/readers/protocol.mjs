import { READING_MODES } from '../../lib/schema.mjs';

/**
 * 三种模式的章节规范：id、标题、覆盖的信息底线。
 * 章节 id、顺序、标题与 floor 映射由代码固定，阅读器只负责提供每个章节的内容块，
 * 从而保证无论模板阅读器还是真实 LLM 阅读器产出，八项底线都不会因为模型自由发挥而漏项。
 */
const SINGLE_SECTIONS = [
  { id: 'background', floor: ['background'], title: '背景：这篇论文在回答什么现实问题' },
  { id: 'direction-task', floor: ['direction_task'], title: '方向与任务：它属于哪条线，具体要完成什么' },
  { id: 'gap', floor: ['gap'], title: '问题与前作缺口：现有做法卡在哪' },
  { id: 'solution', floor: ['solution'], title: '解决思路：为什么改这个环节，而不是别的' },
  { id: 'method', floor: ['method'], title: '具体方法：从输入到输出怎么做' },
  { id: 'main-result', floor: ['main_result'], title: '主结果：整体取得了什么，在什么条件下' },
  { id: 'ablation', floor: ['ablation_analysis'], title: '消融与分析结论：哪些设计有效、无效、饱和或有代价' },
  { id: 'summary', floor: ['conditional_summary'], title: '带条件的总结：能带走什么，不能带走什么' },
];

const SERIES_SECTIONS = SINGLE_SECTIONS.map((section) => ({ ...section, floor: [...section.floor] }));

const RADAR_SECTIONS = [
  { id: 'background', floor: ['background', 'direction_task'], title: '背景介绍：方向、任务与问题签名' },
  { id: 'problem-solution', floor: ['gap', 'solution'], title: '问题及解决思路：前作缺口与改动逻辑' },
  { id: 'method', floor: ['method'], title: '方法：从输入到输出如何操作' },
  { id: 'results', floor: ['main_result'], title: '实验及结果：整体表现与成立条件' },
  { id: 'ablation', floor: ['ablation_analysis'], title: '关键消融：哪些设计有效、无效、饱和或有代价' },
  { id: 'summary', floor: ['conditional_summary'], title: '总结：这篇论文的带条件结论' },
];

const SECTION_SPECS = {
  single: SINGLE_SECTIONS,
  series: SERIES_SECTIONS,
  radar: RADAR_SECTIONS,
};

export const DECK_PREFIX = {
  single: '核心主张：',
  series: '本篇主线：',
  radar: '这项工作改了什么：',
};

const DECK_PREFIX_RE = /^(?:核心主张|本篇主线|这项工作改了什么|雷达解读)[：:]\s*/;
const CALLOUT_TONES = new Set(['note', 'insight', 'warn']);
const BLOCK_TYPES = new Set(['p', 'callout', 'example', 'list', 'steps', 'formula', 'table', 'evidence', 'ablation']);

export function sectionSpecs(mode) {
  const specs = SECTION_SPECS[mode];
  if (!specs) throw new Error(`未知阅读模式：${mode}`);
  return specs.map((spec) => ({ ...spec, floor: [...spec.floor] }));
}

export function sectionIds(mode) {
  return sectionSpecs(mode).map((spec) => spec.id);
}

export function stripDeckPrefix(deck) {
  return String(deck ?? '').trim().replace(DECK_PREFIX_RE, '').trim();
}

function str(value) {
  if (value === undefined || value === null) return '';
  return String(value).trim();
}

function strList(value) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => str(item)).filter((item) => item.length > 0);
}

/**
 * 把阅读器（尤其是 LLM）返回的原始内容块归一化为站点/校验器认可的形态。
 * 未知类型保留 type 字段，交给 validate 报告，而不是在这里静默丢弃。
 */
export function normalizeBlocks(rawBlocks) {
  if (!Array.isArray(rawBlocks)) return [];
  return rawBlocks.map((raw) => {
    if (!raw || typeof raw !== 'object' || typeof raw.type !== 'string') {
      return { type: 'p', text: '' };
    }
    switch (raw.type) {
      case 'p':
        return { type: 'p', text: str(raw.text) };
      case 'callout':
        return {
          type: 'callout',
          tone: CALLOUT_TONES.has(raw.tone) ? raw.tone : 'note',
          title: str(raw.title),
          text: str(raw.text),
        };
      case 'example':
        return { type: 'example', title: str(raw.title), text: str(raw.text) };
      case 'list':
        return { type: 'list', title: str(raw.title), items: strList(raw.items), ordered: Boolean(raw.ordered) };
      case 'steps':
        return {
          type: 'steps',
          title: str(raw.title) || '操作步骤',
          items: (Array.isArray(raw.items) ? raw.items : []).map((item) => {
            if (item && typeof item === 'object') return { title: str(item.title), text: str(item.text) };
            return { title: '', text: str(item) };
          }),
        };
      case 'formula':
        return { type: 'formula', expression: str(raw.expression), plain: str(raw.plain) };
      case 'table':
        return {
          type: 'table',
          caption: str(raw.caption),
          headers: strList(raw.headers),
          rows: (Array.isArray(raw.rows) ? raw.rows : []).map((row) =>
            Array.isArray(row) ? row.map((cell) => str(cell)) : [str(row)],
          ),
        };
      case 'evidence':
        return { type: 'evidence', refs: strList(raw.refs), note: str(raw.note) };
      case 'ablation':
        return {
          type: 'ablation',
          items: (Array.isArray(raw.items) ? raw.items : []).map((item) => ({
            name: str(item?.name),
            setup: str(item?.setup),
            result: str(item?.result),
            conclusion: str(item?.conclusion),
            status: str(item?.status),
          })),
        };
      default:
        return { type: raw.type };
    }
  });
}

function normalizeEvidence(evidence) {
  if (!Array.isArray(evidence)) return [];
  return evidence.map((item) => {
    if (!item || typeof item !== 'object') return { id: '', locator: '', quote: '', supports: '' };
    return {
      id: str(item.id),
      locator: str(item.locator),
      quote: str(item.quote),
      supports: str(item.supports),
    };
  });
}

/**
 * 组装最终阅读稿：章节骨架（id/标题/floor）来自代码，内容块/证据/限制来自阅读器。
 */
export function buildReading({
  paper,
  mode,
  seriesId = null,
  issueDate,
  readerId,
  deck = '',
  sectionBlocks = {},
  evidence = [],
  limits = [],
  suggestedValidation = [],
  generation = null,
  generatedAt = null,
}) {
  if (!Object.hasOwn(READING_MODES, mode)) throw new Error(`未知阅读模式：${mode}`);
  if (!paper?.id) throw new Error('buildReading 需要 paper.id');
  const specs = sectionSpecs(mode);
  const sections = specs.map((spec) => ({
    id: spec.id,
    floor: [...spec.floor],
    title: spec.title,
    blocks: normalizeBlocks(Array.isArray(sectionBlocks?.[spec.id]) ? sectionBlocks[spec.id] : []),
  }));

  const reading = {
    paperId: paper.id,
    mode,
    seriesId,
    reader: readerId,
    readingStatus: 'full',
    generatedAt: generatedAt || generation?.generatedAt || `${issueDate}T00:00:00+08:00`,
    deck: `${DECK_PREFIX[mode] || ''}${stripDeckPrefix(deck)}`,
    sections,
    evidence: normalizeEvidence(evidence),
    limits: strList(limits),
    suggestedValidation: strList(suggestedValidation),
  };
  if (generation) reading.generation = generation;
  return reading;
}

/**
 * 深度检查：在 validate 的结构底线之外，检查几种模式要求的“讲清楚”要素。
 * 返回错误列表（空数组表示通过），供阅读器的修复循环使用。
 */
export function checkProtocolDepth(reading, mode) {
  const errors = [];
  const byId = new Map((reading.sections || []).map((section) => [section.id, section]));
  const blocksOf = (id) => byId.get(id)?.blocks || [];

  const methodBlocks = blocksOf('method');
  const stepsBlock = methodBlocks.find((block) => block.type === 'steps');
  const stepCount = (stepsBlock?.items || []).filter((item) => str(item?.title) || str(item?.text)).length;
  if (!stepsBlock || stepCount < 3) {
    errors.push(`方法节需要 steps 块且至少 3 个有内容的步骤（当前 ${stepCount} 步）`);
  }

  const ablationItems = blocksOf('ablation')
    .filter((block) => block.type === 'ablation')
    .flatMap((block) => block.items || []);
  if (ablationItems.length === 0) {
    errors.push('消融节缺少 ablation 条目块（需要逐条列出消融/分析及其状态）');
  }

  const summaryBlocks = blocksOf('summary');
  const summaryLists = summaryBlocks.filter(
    (block) => block.type === 'list' && (block.items || []).length > 0,
  );
  if (summaryLists.length < 3) {
    errors.push(`总结节需要 3 个非空列表（论文主张、成立条件、仍不确定之处；当前 ${summaryLists.length} 个）`);
  }
  if (!summaryBlocks.some((block) => block.type === 'callout')) {
    errors.push('总结节缺少结论性 callout（带走一句话）');
  }

  const hasEvidenceBlock = (reading.sections || []).some((section) =>
    (section.blocks || []).some((block) => block.type === 'evidence' && (block.refs || []).length > 0),
  );
  if (!hasEvidenceBlock) errors.push('正文至少需要一个 evidence 块，把论述指向证据定位（S1、S2…）');

  if (mode === 'single' && !methodBlocks.some((block) => block.type === 'example')) {
    errors.push('单篇精读的方法节需要一个 example（贯穿例子）块');
  }

  const evidenceIds = (reading.evidence || []).map((item) => item.id);
  if (new Set(evidenceIds).size !== evidenceIds.length) errors.push('证据 id 重复');
  return errors;
}

/**
 * 证据原文核对：evidence[].quote 必须是材料中的连续原文片段。
 * 归一化只抹平“排版差异”，不抹平“内容改写”：
 * - 忽略空白与常见中英文标点、Markdown 强调符号；
 * - 忽略 LaTeX 数学/表格排版符号（$ \ { } _ ^ ~ | 等）并把常见命令还原为对应符号
 *   （例如 $\mathbf{C}_{t}$ 与 C_t 等价、$+37$ 与 +37 等价、$\pm$ 与 ± 等价）；
 * - 但字母/数字/词语本身的差异一律不放过，模型顺手改写引文仍会被拦下。
 */
const LATEX_SYMBOL_MAP = {
  alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η',
  theta: 'θ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ',
  sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω',
  pm: '±', mp: '∓', times: '×', div: '÷', cdot: '·', le: '≤', leq: '≤', ge: '≥', geq: '≥',
  ne: '≠', neq: '≠', approx: '≈', sim: '∼', propto: '∝', to: '→', rightarrow: '→', leftarrow: '←',
  Rightarrow: '⇒', infty: '∞', sum: '∑', prod: '∏', sqrt: '√', partial: '∂', nabla: '∇',
  in: '∈', notin: '∉', subset: '⊂', cup: '∪', cap: '∩', forall: '∀', exists: '∃',
  ldots: '…', cdots: '…', dots: '…', quad: ' ', qquad: ' ', '%': '%', '$': '$', '&': '&', '#': '#',
  '{': '{', '}': '}', _: '_',
  // 纯排版命令：只影响字体/样式，直接丢弃命令名（保留花括号里的内容）
  mathbf: '', mathrm: '', mathcal: '', mathit: '', mathbb: '', mathsf: '', mathtt: '',
  boldsymbol: '', bm: '', text: '', textbf: '', textit: '', textrm: '', operatorname: '',
  left: '', right: '', big: '', bigl: '', bigr: '', Big: '', Bigl: '', Bigr: '',
  displaystyle: '', textstyle: '', limits: '', nolimits: '',
};

const GROUNDING_DROP_CHAR_RE = /[\s\u3000，。；：、！？,.;:!?"'“”‘’（）()【】\[\]「」《》〈〉…|*`~_{}^$]/;
const DASH_CHARS = new Set(['-', '–', '—', '−', '‐', '‑', '‒', '﹣', '－']);

function normalizeForGroundingWithMap(value) {
  const source = String(value ?? '');
  let text = '';
  const map = [];
  const push = (str, origIndex) => {
    for (const ch of str) {
      text += ch;
      map.push(origIndex);
    }
  };
  let i = 0;
  while (i < source.length) {
    const ch = source[i];
    if (ch === '\\') {
      const next = source[i + 1] ?? '';
      if (/[A-Za-z]/.test(next)) {
        let j = i + 1;
        while (j < source.length && /[A-Za-z]/.test(source[j])) j += 1;
        const command = source.slice(i + 1, j);
        const mapped = Object.hasOwn(LATEX_SYMBOL_MAP, command)
          ? LATEX_SYMBOL_MAP[command]
          : (LATEX_SYMBOL_MAP[command.toLowerCase()] ?? '');
        if (mapped) push(mapped.toLowerCase(), i);
        i = j;
        continue;
      }
      // 控制符号（\, \; \! \ 等）直接丢弃；\% \{ \} \_ \^ \& \# \$ 等转义字符交给下一轮按普通字符处理
      if (next && '%$&#_{}'.includes(next)) {
        i += 1;
        continue;
      }
      i += next ? 2 : 1;
      continue;
    }
    if (DASH_CHARS.has(ch)) {
      push('-', i);
      i += 1;
      continue;
    }
    if (GROUNDING_DROP_CHAR_RE.test(ch)) {
      i += 1;
      continue;
    }
    push(ch.toLowerCase(), i);
    i += 1;
  }
  return { text, map };
}

export function normalizeForGrounding(value) {
  return normalizeForGroundingWithMap(value).text;
}

function commonPrefixLengthAt(haystack, quote, pos) {
  const max = Math.min(quote.length, haystack.length - pos);
  let k = 0;
  while (k < max && haystack[pos + k] === quote[k]) k += 1;
  return k;
}

/**
 * 表格型引文拆出的单元格（已归一化）。
 * PDF/HTML 提取出的表格经常被拆成多行碎片（表头与各行之间夹空行、竖线时有时无），
 * 模型很容易把相邻两行拼成一行，导致严格子串匹配失败。
 */
function tableQuoteCells(rawQuote) {
  const raw = String(rawQuote ?? '');
  if (!raw.includes('|')) return [];
  // 只去掉数学公式（$...$ / $$...$$）内部的竖线，避免把 |\mathcal{S}| 这类绝对值/集合势误判成表格行
  const safe = raw.replace(/\$\$[\s\S]*?\$\$|\$[^$\n]*?\$/g, (span) => span.replace(/\|/g, ' '));
  if (!safe.includes('|')) return [];
  const cells = safe
    .split('|')
    .map((cell) => normalizeForGrounding(cell))
    .filter((cell) => cell.length > 0);
  return cells.length >= 3 ? cells : [];
}

/** 所有单元格是否都在 anchor 附近的窗口内按原顺序出现（容许表格被拆行，但不容许凭空造词） */
function cellsAppearInOrderNear(text, cells, anchorPos, anchorLen, radius = 320) {
  const windowStart = Math.max(0, anchorPos - radius);
  const windowEnd = Math.min(text.length, anchorPos + anchorLen + radius);
  let cursor = windowStart;
  let firstPos = -1;
  let lastEnd = -1;
  for (const cell of cells) {
    const idx = text.indexOf(cell, cursor);
    if (idx < 0 || idx + cell.length > windowEnd) return false;
    if (firstPos < 0) firstPos = idx;
    lastEnd = idx + cell.length;
    cursor = lastEnd;
  }
  // 要求所有单元格在局部窗口内，避免把整篇论文里分散出现的词拼成一条"引文"
  return lastEnd - firstPos <= radius * 2;
}

/** anchor 附近窗口里出现了多少个引文单元格（用于给候选表格位置打分） */
function cellsPresentNear(text, cells, anchorPos, anchorLen, radius = 320) {
  const windowStart = Math.max(0, anchorPos - radius);
  const windowEnd = Math.min(text.length, anchorPos + anchorLen + radius);
  const windowText = text.slice(windowStart, windowEnd);
  let count = 0;
  for (const cell of cells) {
    if (windowText.includes(cell)) count += 1;
  }
  return count;
}

/**
 * 表格行容错核对：引文是带竖线的表格行时，允许单元格在材料表格局部窗口内按顺序出现，
 * 以兼容 PDF 提取造成的行错位/缺竖线。至少要有 1 个数字单元格，且所有单元格都必须命中。
 */
export function tableQuoteGrounded(haystackText, rawQuote) {
  const cells = tableQuoteCells(rawQuote);
  if (cells.length < 3) return false;
  if (!cells.some((cell) => /\d/.test(cell))) return false;
  const anchor = cells.reduce((a, b) => (b.length > a.length ? b : a));
  if (anchor.length < 2) return false;
  let from = 0;
  for (let count = 0; count < 80; count += 1) {
    const pos = haystackText.indexOf(anchor, from);
    if (pos < 0) break;
    if (cellsAppearInOrderNear(haystackText, cells, pos, anchor.length)) return true;
    from = pos + 1;
  }
  return false;
}

/** 从材料里截出 anchor 所在的表格块（前后各取若干非空行，保留换行），给模型一个可逐行照抄的片段 */
function tableSnippetAround(source, origPos) {
  const lineStart = Math.max(0, source.lastIndexOf('\n', origPos) + 1);
  const lineEndIdx = source.indexOf('\n', origPos);
  const lineEnd = lineEndIdx < 0 ? source.length : lineEndIdx;
  const lines = [];
  // 向上取 2 个非空行（表头/前一行），向下取 2 个非空行
  const beforeStart = Math.max(0, lineStart - 320);
  const before = source.slice(beforeStart, lineStart).split('\n');
  let taken = 0;
  for (let k = before.length - 1; k >= 0 && taken < 2; k -= 1) {
    const line = before[k].replace(/\s+/g, ' ').trim();
    if (!line) continue;
    lines.unshift(line);
    taken += 1;
  }
  const anchorLine = source.slice(lineStart, lineEnd).replace(/\s+/g, ' ').trim();
  if (anchorLine) lines.push(anchorLine);
  const afterEnd = Math.min(source.length, lineEnd + 420);
  const after = source.slice(lineEnd, afterEnd).split('\n');
  taken = 0;
  for (let k = 0; k < after.length && taken < 2; k += 1) {
    const line = after[k].replace(/\s+/g, ' ').trim();
    if (!line) continue;
    lines.push(line);
    taken += 1;
  }
  const snippet = lines.join('\n');
  return snippet.length > 480 ? snippet.slice(0, 480).trim() : snippet;
}

/**
 * 引文核对失败时，从材料原文里找出与引文最接近的连续片段（按最长公共前缀定位），
 * 回填到修复提示里，帮助模型按原文逐字复制，而不是继续猜。
 */
export function nearestMaterialSnippet(materialText, normalizedQuote, haystack = null, rawQuote = '') {
  const source = String(materialText ?? '');
  const norm = haystack || normalizeForGroundingWithMap(source);
  const { text, map } = norm;
  const quote = String(normalizedQuote ?? '');
  if (!quote || text.length === 0 || map.length !== text.length) return '';

  // 表格型引文：用最长单元格（通常是数字）定位，返回原文里的表格块，避免被附录里相似的表格带偏
  const cells = tableQuoteCells(rawQuote);
  if (cells.length >= 3) {
    const anchor = cells.reduce((a, b) => (b.length > a.length ? b : a));
    if (anchor.length >= 2) {
      let bestPos = -1;
      let bestPresent = 0;
      let from = 0;
      for (let count = 0; count < 80; count += 1) {
        const pos = text.indexOf(anchor, from);
        if (pos < 0) break;
        let present = cellsPresentNear(text, cells, pos, anchor.length);
        if (cellsAppearInOrderNear(text, cells, pos, anchor.length)) present = cells.length;
        if (present > bestPresent) {
          bestPresent = present;
          bestPos = pos;
        }
        from = pos + 1;
      }
      // 即便引文里有编造/错位的单元格，也选“命中单元格最多”的那处表格回填，而不是退回到别处的相似表
      if (bestPos >= 0 && bestPresent >= 2) return tableSnippetAround(source, map[bestPos]);
    }
  }

  let lo = 0;
  let hi = quote.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (text.includes(quote.slice(0, mid))) lo = mid;
    else hi = mid - 1;
  }
  if (lo < 4) return '';

  // 用较短种子列出候选位置，选与引文连续匹配最长的位置，避免命中材料里另一处相似表述
  const seed = quote.slice(0, Math.min(lo, 16));
  let bestPos = -1;
  let bestLen = -1;
  let from = 0;
  for (let count = 0; count < 40; count += 1) {
    const found = text.indexOf(seed, from);
    if (found < 0) break;
    const len = commonPrefixLengthAt(text, quote, found);
    if (len > bestLen) {
      bestLen = len;
      bestPos = found;
    }
    from = found + 1;
  }
  if (bestPos < 0 || bestLen < 4) return '';

  const origStart = map[bestPos];
  const origEnd = map[bestPos + bestLen - 1] + 1;
  // 尽量把片段前缀扩到最近的句首/换行（最多往前 80 字符），方便模型对照原文定位
  let start = origStart;
  const backLimit = Math.max(0, origStart - 80);
  const before = source.slice(backLimit, origStart);
  const boundary = Math.max(
    before.lastIndexOf('\n'),
    before.lastIndexOf('. '),
    before.lastIndexOf('。'),
    before.lastIndexOf('! '),
    before.lastIndexOf('? '),
  );
  if (boundary >= 0) {
    start = backLimit + boundary + (before[boundary] === '\n' ? 1 : 2);
    if (start > origStart) start = origStart;
  } else if (backLimit > 0) {
    const space = before.lastIndexOf(' ');
    if (space >= 0) start = Math.max(origStart, backLimit + space + 1);
  } else {
    start = 0;
  }
  let end = Math.min(source.length, Math.max(origEnd + 60, start + 120));
  if (end < source.length) {
    const prevBreak = source.lastIndexOf(' ', end);
    const nextBreak = source.indexOf(' ', end);
    if (prevBreak > origEnd && end - prevBreak < 30) end = prevBreak;
    else if (nextBreak > 0 && nextBreak - end < 20) end = nextBreak;
  }
  let snippet = source.slice(start, end).replace(/\s+/g, ' ').trim();
  if (snippet.length > 220) snippet = snippet.slice(0, 220).trim();
  return snippet;
}

export function groundingErrors(reading, materialText) {
  const haystack = normalizeForGroundingWithMap(materialText);
  const errors = [];
  for (const item of reading.evidence || []) {
    const quote = normalizeForGrounding(item.quote);
    if (quote.length < 4) {
      errors.push(`证据 ${item.id || '?'} 的引文（quote）太短或为空，必须是从材料中逐字摘录的原文片段`);
      continue;
    }
    if (!haystack.text.includes(quote) && !tableQuoteGrounded(haystack.text, item.quote)) {
      const snippet = nearestMaterialSnippet(materialText, quote, haystack, item.quote);
      const isTable = snippet.includes('\n');
      const hint = snippet
        ? isTable
          ? `；材料中对应的表格原文如下（被提取成多行）：“${snippet}”，请只照抄其中连续的一行或一段，不要自行合并两行或补竖线`
          : `；材料中最接近的原文片段是：“${snippet}”，请按原文逐字复制（公式与表格符号保持原样）`
        : '';
      errors.push(
        `证据 ${item.id || '?'} 的引文未在论文材料中找到原文（不得改写或编造）：“${String(item.quote).slice(0, 48)}”${hint}`,
      );
    }
  }
  return errors;
}
