/**
 * 零依赖 Mermaid 图示渲染（构建期）：把资料库文档里的 mermaid 源码解析为结构化图示 HTML。
 *
 * 支持范围（按实际语料 69 个 mermaid 块统计得到，不做 Mermaid 全集）：
 *  - flowchart / graph（TD/TB/LR）：subgraph 分组、节点 [矩形] {菱形} ((圆柱)) (圆角) 与裸 id、
 *    <br/> 与 \n 换行、边 --> --- -. .-> -. label .-> -->|label| <--> --x --o ==>、链式边、A & B 多源/多目标、
 *    ~~~ 隐形链（参与分层、不绘制）、classDef / class / style / click / direction；
 *  - sequenceDiagram：participant / 消息 / Note over → 静态时序步骤视图；
 *  - 解析失败或嵌套 subgraph 等超出子集的写法 → 返回空串，由调用方降级为源码块。
 *
 * 输出：<figure class="mmd">（含语义化的分组/节点 DOM 作为无 JS 降级与运行期测量来源）+ JSON 边数据。
 * 真正的分层坐标、SVG 连线与缩放由运行期 mermaid-runtime.js 完成；无 JS 时仍按分组盒子 + 卡片流式排布。
 */
import { escapeHtml } from '../lib/util.mjs';

const EDGE_KIND = { solid: 0, dotted: 1, thick: 2 };
const EDGE_CAP = { none: 0, arrow: 1, cross: 2, circle: 3 };

/* --------------------------------- 词法辅助 --------------------------------- */

function unquote(raw) {
  const text = String(raw ?? '').trim();
  if (text.length >= 2) {
    const first = text[0];
    const last = text[text.length - 1];
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) return text.slice(1, -1);
  }
  return text;
}

function labelLines(raw) {
  const text = unquote(String(raw ?? '')).replace(/\\n/g, '\n');
  const lines = text
    .split(/<br\s*\/?>|\r?\n/gi)
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.length ? lines : ['—'];
}

function parseStyleTokens(raw) {
  const style = {};
  for (const part of String(raw).split(',')) {
    const idx = part.indexOf(':');
    if (idx < 0) continue;
    const key = part.slice(0, idx).trim().toLowerCase();
    const value = part.slice(idx + 1).trim();
    if (!value || !/^[#\w(),.%\s-]+$/.test(value)) continue;
    if (key === 'fill') style.fill = value;
    else if (key === 'stroke') style.stroke = value;
    else if (key === 'color') style.color = value;
    else if (key === 'stroke-width' && /^[\d.]+(px)?$/.test(value)) style.strokeWidth = /px$/.test(value) ? value : `${value}px`;
    else if (key === 'stroke-dasharray' && /^[\d.,\s]+$/.test(value)) style.dash = value;
  }
  return style;
}

/** 把一行语句按 `;` 切成多条（忽略引号与方括号内部） */
function splitStatements(line) {
  const parts = [];
  let current = '';
  let quote = '';
  let depth = 0;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      current += ch;
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '[' || ch === '{' || ch === '(') depth += 1;
    else if (ch === ']' || ch === '}' || ch === ')') depth = Math.max(0, depth - 1);
    if (ch === ';' && depth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

/* ------------------------------- 边操作符解析 ------------------------------- */

/**
 * 从 position 读取边操作符，返回 { len, line, start, end, label, consumed } 或 null。
 * 处理顺序：双向 > 虚线（含标签）> 实线/粗线 > 无箭头线。
 */
function readEdgeOp(src, pos) {
  const rest = src.slice(pos);
  let m;
  // 隐形链 `~~~`（参与分层、不绘制）
  if ((m = /^~{3,}/.exec(rest))) return { len: m[0].length, line: 'hidden', end: 'none', label: null };
  // 虚线：-.-> / -. label .-> / -. label .-x / -. label .-o / -. label .- / -.-
  if (rest.startsWith('-.')) {
    if (rest.startsWith('-.->')) return { len: 4, line: 'dotted', end: 'arrow', label: null };
    const dm = /^-\.([\s\S]*?)\.\s*(->|-x|-o|--(?!>)|-(?![-<>xo]))/.exec(rest);
    if (dm) {
      const end = dm[2] === '->' ? 'arrow' : dm[2] === '-x' ? 'cross' : dm[2] === '-o' ? 'circle' : 'none';
      return { len: dm[0].length, line: 'dotted', end, label: unquote(dm[1]) };
    }
    m = /^-\.-+/.exec(rest);
    if (m) return { len: m[0].length, line: 'dotted', end: 'none', label: null };
    return null;
  }
  // 带文字实线：`A -- "文字" --> B` / `A -- 文字 --- B`
  if ((m = /^--\s+([\s\S]*?)\s+-{2,}>/.exec(rest))) return { len: m[0].length, line: 'solid', end: 'arrow', label: unquote(m[1]) };
  if ((m = /^--\s+([\s\S]*?)\s+-{2,}(?!>)/.exec(rest))) return { len: m[0].length, line: 'solid', end: 'none', label: unquote(m[1]) };
  // 双向
  if ((m = /^<-{2,}>/.exec(rest))) return { len: m[0].length, line: 'solid', start: 'arrow', end: 'arrow', label: null };
  if ((m = /^<={2,}>/.exec(rest))) return { len: m[0].length, line: 'thick', start: 'arrow', end: 'arrow', label: null };
  // 粗线
  if ((m = /^={2,}>/.exec(rest))) return { len: m[0].length, line: 'thick', end: 'arrow', label: null };
  if ((m = /^={3,}/.exec(rest))) return { len: m[0].length, line: 'thick', end: 'none', label: null };
  // 实线带端点
  if ((m = /^-{2,}>/.exec(rest))) return { len: m[0].length, line: 'solid', end: 'arrow', label: null };
  if ((m = /^-{2,}([xo])(?![A-Za-z0-9_])/.exec(rest))) {
    return { len: m[0].length, line: 'solid', end: m[1] === 'x' ? 'cross' : 'circle', label: null };
  }
  if ((m = /^-{3,}/.exec(rest))) return { len: m[0].length, line: 'solid', end: 'none', label: null };
  return null;
}

function readPipeLabel(src, pos) {
  let i = pos;
  while (i < src.length && /\s/.test(src[i])) i += 1;
  if (src[i] !== '|') return { label: null, next: pos };
  const end = src.indexOf('|', i + 1);
  if (end < 0) return { label: null, next: pos };
  return { label: unquote(src.slice(i + 1, end)), next: end + 1 };
}

/* ------------------------------- 节点引用解析 ------------------------------- */

function readNodeRef(src, pos, ctx) {
  const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(pos));
  if (!m) return null;
  const id = m[0];
  let j = pos + id.length;
  let shape = null;
  let label = null;
  const tail = src.slice(j);
  let mm;
  if ((mm = /^\[\s*"([\s\S]*?)"\s*\]/.exec(tail))) {
    shape = 'rect';
    label = mm[1];
  } else if ((mm = /^\[\s*([^\]]*?)\s*\]/.exec(tail))) {
    shape = 'rect';
    label = mm[1];
  } else if ((mm = /^\{\s*"([\s\S]*?)"\s*\}/.exec(tail))) {
    shape = 'diamond';
    label = mm[1];
  } else if ((mm = /^\{\s*([^}]*?)\s*\}/.exec(tail))) {
    shape = 'diamond';
    label = mm[1];
  } else if ((mm = /^\(\(\s*"([\s\S]*?)"\s*\)\)/.exec(tail))) {
    shape = 'cyl';
    label = mm[1];
  } else if ((mm = /^\(\(\s*([^)]*?)\s*\)\)/.exec(tail))) {
    shape = 'cyl';
    label = mm[1];
  } else if ((mm = /^\(\s*"([\s\S]*?)"\s*\)/.exec(tail))) {
    shape = 'round';
    label = mm[1];
  } else if ((mm = /^\(\s*([^)]*?)\s*\)/.exec(tail))) {
    shape = 'round';
    label = mm[1];
  }
  if (mm) j += mm[0].length;
  let extraClass = null;
  const cls = /^:::\s*([\w-]+)/.exec(src.slice(j));
  if (cls) {
    extraClass = cls[1];
    j += cls[0].length;
  }
  const node = ctx.touchNode(id);
  if (extraClass) node.classes.push(extraClass);
  if (shape) {
    node.shape = shape;
    node.lines = labelLines(label);
  }
  return { id, next: j };
}

function readNodeGroup(src, pos, ctx) {
  const ids = [];
  let i = pos;
  while (i < src.length) {
    while (i < src.length && /\s/.test(src[i])) i += 1;
    if (src[i] === '&') {
      i += 1;
      continue;
    }
    const ref = readNodeRef(src, i, ctx);
    if (!ref) break;
    ids.push(ref.id);
    i = ref.next;
    while (i < src.length && /\s/.test(src[i])) i += 1;
    if (src[i] !== '&') break;
  }
  return { ids, next: i };
}

/* --------------------------------- 主解析器 --------------------------------- */

function parseFlowchart(lines, headerDir) {
  const nodes = new Map();
  const groups = [];
  const groupStack = [];
  const classDefs = new Map();
  const styles = new Map();
  const edges = [];
  let dir = headerDir;
  let groupSeq = 0;
  const warnings = [];

  const topGroup = () => (groupStack.length ? groupStack[groupStack.length - 1] : null);

  const ctx = {
    touchNode(id) {
      let node = nodes.get(id);
      if (!node) {
        node = { id, lines: [id], shape: 'rect', classes: [], href: null, title: '' };
        nodes.set(id, node);
      }
      const current = topGroup();
      if (current && !node.placed) {
        if (!current.nodes.includes(id)) current.nodes.push(id);
        node.placed = true;
      }
      return node;
    },
    touchGroup(id) {
      let group = groups.find((g) => g.id === id);
      if (!group) {
        group = { id, title: id, titleLines: [id], nodes: [], dir: null, style: {}, parent: topGroup() ? topGroup().id : null, order: groups.length };
        groups.push(group);
      }
      return group;
    },
  };

  const parseStatement = (stmt) => {
    if (!stmt) return;
    let m;
    if ((m = /^subgraph\s+([\s\S]+)$/.exec(stmt))) {
      const rest = m[1].trim();
      let id = '';
      let title = rest;
      const bracket = /^([A-Za-z0-9_][\w-]*)\s*\[\s*(?:"([\s\S]*?)"|([^\]]*?))\s*\]$/.exec(rest);
      if (bracket) {
        id = bracket[1];
        title = bracket[2] !== undefined ? bracket[2] : bracket[3];
      } else if (/^"[^"]*"$/.test(rest)) {
        title = unquote(rest);
        id = `sg${(groupSeq += 1)}`;
      } else {
        const token = /^([A-Za-z0-9_][\w-]*)$/.exec(rest);
        id = token ? token[1] : `sg${(groupSeq += 1)}`;
        title = rest;
      }
      const group = ctx.touchGroup(id);
      group.title = unquote(title).trim() || id;
      group.titleLines = labelLines(group.title);
      groupStack.push(group);
      return;
    }
    if (stmt === 'end') {
      groupStack.pop();
      return;
    }
    if ((m = /^direction\s+(TB|TD|LR|RL|BT)\s*$/i.exec(stmt))) {
      const value = m[1].toUpperCase();
      const current = topGroup();
      if (current) current.dir = value === 'TB' || value === 'BT' ? 'TD' : 'LR';
      else dir = value === 'TB' || value === 'BT' ? 'TD' : 'LR';
      return;
    }
    if ((m = /^classDef\s+([\w-]+)\s+([\s\S]+)$/.exec(stmt))) {
      classDefs.set(m[1], parseStyleTokens(m[2]));
      return;
    }
    if ((m = /^class\s+([\w,\s-]+?)\s+([\w-]+)$/.exec(stmt))) {
      const names = m[1].split(',').map((s) => s.trim()).filter(Boolean);
      for (const name of names) {
        const node = ctx.touchNode(name);
        node.classes.push(m[2]);
      }
      return;
    }
    if ((m = /^style\s+([\w-]+)\s+([\s\S]+)$/.exec(stmt))) {
      styles.set(m[1], parseStyleTokens(m[2]));
      return;
    }
    if ((m = /^click\s+([\w-]+)\s+"([^"]*)"(?:\s+"([^"]*)")?(?:\s+(\S+))?/.exec(stmt))) {
      const node = ctx.touchNode(m[1]);
      const url = m[2].trim();
      if (/^(https?:\/\/|#|\/|\.\/)/i.test(url)) {
        node.href = url;
        node.title = m[3] || '';
      }
      return;
    }
    if (/^linkStyle\b/.test(stmt) || /^autonumber\b/.test(stmt)) return;

    // 边 / 节点声明：group (edge [|label|] group)*
    let i = 0;
    let group = readNodeGroup(stmt, i, ctx);
    if (!group.ids.length) {
      warnings.push(stmt);
      return;
    }
    i = group.next;
    let guard = 0;
    while (i < stmt.length && guard++ < 64) {
      while (i < stmt.length && /\s/.test(stmt[i])) i += 1;
      const op = readEdgeOp(stmt, i);
      if (!op) break;
      i += op.len;
      let label = op.label;
      if (label === null) {
        const pipe = readPipeLabel(stmt, i);
        if (pipe.label !== null) {
          label = pipe.label;
          i = pipe.next;
        }
      }
      const target = readNodeGroup(stmt, i, ctx);
      if (!target.ids.length) {
        warnings.push(stmt);
        break;
      }
      i = target.next;
      const hidden = op.line === 'hidden';
      for (const from of group.ids) {
        for (const to of target.ids) {
          edges.push({
            from,
            to,
            label: label ? labelLines(label).join('\n') : '',
            kind: op.line === 'hidden' ? 0 : EDGE_KIND[op.line] ?? 0,
            start: EDGE_CAP[op.start || 'none'] ?? 0,
            end: EDGE_CAP[op.end || 'none'] ?? 0,
            hidden,
          });
        }
      }
      group = target;
    }
    if (i < stmt.length) {
      const rest = stmt.slice(i).trim();
      if (rest && !/^[;]+$/.test(rest)) warnings.push(stmt);
    }
  };

  for (const raw of lines) {
    const line = raw.replace(/%%.*$/, '').trim();
    if (!line) continue;
    for (const stmt of splitStatements(line)) parseStatement(stmt);
  }

  // 应用 classDef / style
  for (const node of nodes.values()) {
    const merged = {};
    for (const name of node.classes) Object.assign(merged, classDefs.get(name) || {});
    Object.assign(merged, styles.get(node.id) || {});
    node.style = merged;
  }
  for (const group of groups) {
    const groupStyle = styles.get(group.id);
    if (groupStyle) group.style = groupStyle;
    for (const name of [...classDefs.keys()]) {
      // subgraph 也可能被 `class SG name` 命中：解析 class 语句时已把未知 id 建成了节点，这里兜底删掉占位节点
    }
  }

  // 边可以指向 subgraph 分组（如 `VLA --> ACT`）：分组 id 不是独立节点，清理同名占位节点
  const groupIds = new Set(groups.map((group) => group.id));
  for (const groupId of groupIds) nodes.delete(groupId);
  // 删除仅被 class/style 语句创建、从未在边或文档中出现的占位节点
  const referenced = new Set();
  for (const edge of edges) {
    referenced.add(edge.from);
    referenced.add(edge.to);
  }
  for (const group of groups) for (const id of group.nodes) referenced.add(id);
  for (const id of [...nodes.keys()]) {
    const node = nodes.get(id);
    if (!referenced.has(id) && node.lines.length === 1 && node.lines[0] === id && !node.href) nodes.delete(id);
  }

  // 嵌套 subgraph 超出当前运行期布局能力 → 交给调用方降级
  if (groups.some((g) => g.parent)) return { type: 'fallback', reason: 'nested-subgraph' };

  const nodeList = [...nodes.values()];
  return {
    type: 'flow',
    dir: dir === 'LR' ? 'LR' : 'TD',
    nodes: nodeList.map((node) => ({
      id: node.id,
      lines: node.lines,
      shape: node.shape,
      style: node.style,
      href: node.href || null,
      title: node.title || '',
    })),
    groups: groups.map((group) => ({
      id: group.id,
      titleLines: group.titleLines,
      nodes: group.nodes,
      dir: group.dir,
      style: group.style,
    })),
    edges: edges.map((edge) => [edge.from, edge.to, edge.label, edge.kind, edge.start, edge.end, edge.hidden ? 1 : 0]),
    warnings,
  };
}

function parseSequence(lines) {
  const participants = [];
  const steps = [];
  const ensure = (id) => {
    let participant = participants.find((p) => p.id === id);
    if (!participant) {
      participant = { id, lines: [id] };
      participants.push(participant);
    }
    return participant;
  };
  for (const raw of lines) {
    const line = raw.replace(/%%.*$/, '').trim();
    if (!line || line === 'sequenceDiagram' || line === 'autonumber') continue;
    let m;
    if ((m = /^participant\s+([\w.-]+)(?:\s+as\s+([\s\S]+))?$/.exec(line))) {
      const participant = ensure(m[1]);
      if (m[2]) participant.lines = labelLines(m[2]);
      continue;
    }
    if ((m = /^Note\s+(?:over|right of|left of)\s+([\w.-]+)(?:\s*,\s*[\w.-]+)?\s*:\s*([\s\S]+)$/i.exec(line))) {
      steps.push({ type: 'note', who: m[1], text: m[2].trim() });
      continue;
    }
    if ((m = /^([\w.-]+)\s*(-->>|->>|-->|->|--x|-x|--\)|-\))\s*([\w.-]+)\s*:\s*([\s\S]*)$/.exec(line))) {
      ensure(m[1]);
      ensure(m[3]);
      steps.push({ type: 'msg', from: m[1], to: m[3], dotted: m[2].startsWith('--'), text: m[4].trim() });
      continue;
    }
    // 其他语句（loop/alt/end 等）忽略但不报错
  }
  return { type: 'sequence', participants, steps };
}

export function parseMermaid(source) {
  const lines = String(source ?? '').replace(/\r\n?/g, '\n').split('\n');
  let headerIndex = -1;
  let header = '';
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].replace(/%%.*$/, '').trim();
    if (!line) continue;
    headerIndex = i;
    header = line;
    break;
  }
  if (headerIndex < 0) return { type: 'fallback', reason: 'empty' };
  const rest = lines.slice(headerIndex + 1);
  if (/^sequenceDiagram\b/.test(header)) return parseSequence(rest);
  const fm = /^(flowchart|graph)\s+(TB|TD|LR|RL|BT)?/i.exec(header);
  if (fm) {
    const rawDir = (fm[2] || 'TD').toUpperCase();
    const dir = rawDir === 'LR' ? 'LR' : 'TD';
    return parseFlowchart(rest, dir);
  }
  return { type: 'fallback', reason: `unsupported:${header.split(/\s+/)[0]}` };
}

/* --------------------------------- HTML 输出 --------------------------------- */

function styleAttr(style) {
  const parts = [];
  if (style.fill) parts.push(`--mmd-fill:${escapeHtml(style.fill)}`);
  if (style.stroke) parts.push(`--mmd-stroke:${escapeHtml(style.stroke)}`);
  if (style.strokeWidth) parts.push(`--mmd-stroke-w:${escapeHtml(style.strokeWidth)}`);
  if (style.dash) parts.push(`--mmd-dash:${escapeHtml(style.dash)}`);
  if (style.color) parts.push(`--mmd-color:${escapeHtml(style.color)}`);
  else if (style.fill) parts.push('--mmd-color:#0e1d30');
  return parts.length ? ` style="${parts.join(';')}"` : '';
}

function nodeHtml(node) {
  const lines = node.lines.map((line) => `<span class="mmd-line">${escapeHtml(line)}</span>`).join('');
  const cls = `mmd-node mmd-shape-${escapeHtml(node.shape)}${node.href ? ' mmd-link' : ''}`;
  const attrs = `${node.href ? ` href="${escapeHtml(node.href)}" target="_blank" rel="noopener noreferrer"` : ''}${node.title ? ` title="${escapeHtml(node.title)}"` : ''}`;
  const tag = node.href ? 'a' : 'div';
  return `<${tag} class="${cls}" data-node="${escapeHtml(node.id)}"${attrs}${styleAttr(node.style)}>${lines}</${tag}>`;
}

function groupHtml(group, nodeById) {
  const members = group.nodes.map((id) => nodeById.get(id)).filter(Boolean).map(nodeHtml).join('');
  const title = group.titleLines.map((line) => escapeHtml(line)).join('<br>');
  return `<div class="mmd-group" data-group="${escapeHtml(group.id)}"${group.dir ? ` data-dir="${escapeHtml(group.dir)}"` : ''}${styleAttr(group.style)}><div class="mmd-group-title"><span>${title}</span></div><div class="mmd-group-body">${members}</div></div>`;
}

function sourceDetails(source) {
  return `<details class="mmd-src"><summary>查看 Mermaid 源码</summary><pre class="md-code" data-lang="mermaid"><code>${escapeHtml(source)}</code></pre></details>`;
}

function safeJson(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

function renderFlow(model, source) {
  const nodeById = new Map(model.nodes.map((node) => [node.id, node]));
  const grouped = new Set();
  for (const group of model.groups) for (const id of group.nodes) grouped.add(id);
  const topNodes = model.nodes.filter((node) => !grouped.has(node.id));
  const markup = [
    ...model.groups.map((group) => groupHtml(group, nodeById)),
    ...topNodes.map((node) => nodeHtml(node)),
  ].join('');
  const dirLabel = model.dir === 'LR' ? '横向' : '纵向';
  const data = {
    dir: model.dir,
    nodes: model.nodes.map((node) => node.id),
    groups: model.groups.map((group) => ({ id: group.id, nodes: group.nodes })),
    edges: model.edges,
  };
  return `<figure class="mmd" data-mmd-kind="flow" data-mmd-dir="${model.dir}" aria-label="Mermaid 流程图（${dirLabel}）">
<div class="mmd-toolbar"><span class="mmd-title">流程图 · ${dirLabel} · ${model.nodes.length} 个节点${model.groups.length ? ` · ${model.groups.length} 个分组` : ''}</span><span class="mmd-hint" data-mmd-hint hidden>可横向滚动查看 →</span><span class="mmd-tools"><button type="button" class="mmd-zoom" data-mmd-zoom="out" aria-label="缩小">−</button><button type="button" class="mmd-zoom" data-mmd-zoom="reset">重置缩放</button><button type="button" class="mmd-zoom" data-mmd-zoom="in" aria-label="放大">＋</button></span></div>
<div class="mmd-viewport"><div class="mmd-sizer"><div class="mmd-stage" data-mmd-canvas>${markup}</div></div></div>
${sourceDetails(source)}
<script type="application/json" class="mmd-data">${safeJson(data)}</script>
</figure>`;
}

function renderSequence(model, source) {
  const parts = model.participants
    .map((participant) => {
      const label = participant.lines.map((line) => escapeHtml(line)).join('<br>');
      const short = participant.id !== label ? `<span class="mmd-seq-part-id">${escapeHtml(participant.id)}</span>` : '';
      return `<div class="mmd-seq-part">${short}<span class="mmd-seq-part-label">${label}</span></div>`;
    })
    .join('');
  const labelOf = (id) => {
    const participant = model.participants.find((p) => p.id === id);
    return participant ? participant.lines.join(' / ') : id;
  };
  const steps = model.steps
    .map((step) => {
      if (step.type === 'note') {
        const text = labelLines(step.text).map((line) => escapeHtml(line)).join('<br>');
        return `<li class="mmd-seq-step mmd-seq-note"><span class="mmd-seq-badge">Note · ${escapeHtml(labelOf(step.who))}</span><div class="mmd-seq-text">${text}</div></li>`;
      }
      const text = labelLines(step.text).map((line) => escapeHtml(line)).join('<br>');
      return `<li class="mmd-seq-step mmd-seq-msg${step.dotted ? ' is-dotted' : ''}"><div class="mmd-seq-arrow"><span class="mmd-seq-from">${escapeHtml(labelOf(step.from))}</span><span class="mmd-seq-glyph" aria-hidden="true">${step.dotted ? '⇢' : '→'}</span><span class="mmd-seq-to">${escapeHtml(labelOf(step.to))}</span></div><div class="mmd-seq-text">${text}</div></li>`;
    })
    .join('');
  return `<figure class="mmd mmd-seq-fig" data-mmd-kind="sequence" aria-label="Mermaid 时序图">
<div class="mmd-toolbar"><span class="mmd-title">时序图 · ${model.participants.length} 个参与方 · ${model.steps.length} 步</span></div>
<div class="mmd-seq"><div class="mmd-seq-parts">${parts}</div><ol class="mmd-seq-steps">${steps}</ol></div>
${sourceDetails(source)}
</figure>`;
}

/**
 * 把 mermaid 源码渲染为图示 HTML；超出支持子集时返回 ''，由调用方降级为源码块。
 */
export function renderMermaidFigure(source) {
  const model = parseMermaid(source);
  if (model.type === 'flow') {
    if (!model.nodes.length) return '';
    return renderFlow(model, source);
  }
  if (model.type === 'sequence') {
    if (!model.steps.length) return '';
    return renderSequence(model, source);
  }
  return '';
}
