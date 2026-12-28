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
 * 输出：<figure class="mmd" data-mmd-static="1">，坐标与 SVG 连线在构建期直接烘焙进 HTML
 * （不依赖浏览器 JS 也能看到完整图示排版）；运行期 mermaid-runtime.js 只负责缩放适配与按钮交互。
 */
import { escapeHtml } from '../lib/util.mjs';
// 运行期脚本无 DOM 时只注册 globalThis.__MMD_RUNTIME__（layoutLayers / edgePath），构建期直接复用同一套布局算法
import './mermaid-runtime.js';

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

function styleAttr(style, extra) {
  const parts = [];
  if (extra && extra.length) parts.push(...extra);
  if (style.fill) parts.push(`--mmd-fill:${escapeHtml(style.fill)}`);
  if (style.stroke) parts.push(`--mmd-stroke:${escapeHtml(style.stroke)}`);
  if (style.strokeWidth) parts.push(`--mmd-stroke-w:${escapeHtml(style.strokeWidth)}`);
  if (style.dash) parts.push(`--mmd-dash:${escapeHtml(style.dash)}`);
  if (style.color) parts.push(`--mmd-color:${escapeHtml(style.color)}`);
  else if (style.fill) parts.push('--mmd-color:#0e1d30');
  return parts.length ? ` style="${parts.join(';')}"` : '';
}

function nodeHtml(node, pos) {
  const lines = node.lines.map((line) => `<span class="mmd-line">${escapeHtml(line)}</span>`).join('');
  const cls = `mmd-node mmd-shape-${escapeHtml(node.shape)}${node.href ? ' mmd-link' : ''}`;
  const attrs = `${node.href ? ` href="${escapeHtml(node.href)}" target="_blank" rel="noopener noreferrer"` : ''}${node.title ? ` title="${escapeHtml(node.title)}"` : ''}`;
  const tag = node.href ? 'a' : 'div';
  const box = pos ? boxStyle(pos.left, pos.top, pos.w, pos.h) : null;
  return `<${tag} class="${cls}" data-node="${escapeHtml(node.id)}"${attrs}${styleAttr(node.style, box)}>${lines}</${tag}>`;
}

function groupHtml(group, nodeById) {
  const members = group.nodes.map((id) => nodeById.get(id)).filter(Boolean).map((node) => nodeHtml(node)).join('');
  const title = group.titleLines.map((line) => escapeHtml(line)).join('<br>');
  return `<div class="mmd-group" data-group="${escapeHtml(group.id)}"${group.dir ? ` data-dir="${escapeHtml(group.dir)}"` : ''}${styleAttr(group.style)}><div class="mmd-group-title"><span>${title}</span></div><div class="mmd-group-body">${members}</div></div>`;
}

function safeJson(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

function flowFallbackHtml(model, source, nodeById, dirLabel) {
  const grouped = new Set();
  for (const group of model.groups) for (const id of group.nodes) grouped.add(id);
  const topNodes = model.nodes.filter((node) => !grouped.has(node.id));
  const markup = [
    ...model.groups.map((group) => groupHtml(group, nodeById)),
    ...topNodes.map((node) => nodeHtml(node)),
  ].join('');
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

function renderFlow(model, source) {
  const nodeById = new Map(model.nodes.map((node) => [node.id, node]));
  const dirLabel = model.dir === 'LR' ? '横向' : '纵向';
  const data = {
    dir: model.dir,
    nodes: model.nodes.map((node) => node.id),
    groups: model.groups.map((group) => ({ id: group.id, nodes: group.nodes })),
    edges: model.edges,
  };
  if (!MMD_RUNTIME) return flowFallbackHtml(model, source, nodeById, dirLabel);
  const layout = layoutFlowStatic(model);
  if (!layout.canvasW || !layout.canvasH) return flowFallbackHtml(model, source, nodeById, dirLabel);
  figureSeq += 1;
  const uid = `mmd${figureSeq}`;
  const groupMarkup = layout.groups
    .map((item) => {
      const title = item.group.titleLines.map((line) => escapeHtml(line)).join('<br>');
      const members = item.nodes.map((entry) => nodeHtml(entry.node, entry)).join('');
      return `<div class="mmd-group" data-group="${escapeHtml(item.group.id)}"${item.group.dir ? ` data-dir="${escapeHtml(item.group.dir)}"` : ''}${styleAttr(item.group.style, boxStyle(item.left, item.top, item.w, item.h))}><div class="mmd-group-title"><span>${title}</span></div><div class="mmd-group-body">${members}</div></div>`;
    })
    .join('');
  const freeMarkup = layout.freeNodes.map((entry) => nodeHtml(entry.node, entry)).join('');
  const labelMarkup = layout.labels
    .map((label) => `<span class="mmd-edge-label" style="left:${label.left}px;top:${label.top}px">${escapeHtml(label.text)}</span>`)
    .join('');
  const stageInner = `${edgeSvgHtml(layout, uid)}${groupMarkup}${freeMarkup}${labelMarkup}`;
  const width = layout.canvasW;
  const height = layout.canvasH;
  return `<figure class="mmd" data-mmd-kind="flow" data-mmd-dir="${model.dir}" data-mmd-static="1" data-mmd-w="${width}" data-mmd-h="${height}" aria-label="Mermaid 流程图（${dirLabel}）">
<div class="mmd-toolbar"><span class="mmd-title">流程图 · ${dirLabel} · ${model.nodes.length} 个节点${model.groups.length ? ` · ${model.groups.length} 个分组` : ''}</span><span class="mmd-hint" data-mmd-hint${width > 1040 ? '' : ' hidden'}>可横向滚动查看 →</span><span class="mmd-tools"><button type="button" class="mmd-zoom" data-mmd-zoom="out" aria-label="缩小">−</button><button type="button" class="mmd-zoom" data-mmd-zoom="reset">重置缩放</button><button type="button" class="mmd-zoom" data-mmd-zoom="in" aria-label="放大">＋</button></span></div>
<div class="mmd-viewport"><div class="mmd-sizer" style="width:${width}px;height:${height}px"><div class="mmd-stage" data-mmd-canvas style="width:${width}px;height:${height}px">${stageInner}</div></div></div>
${sourceDetails(source)}
<script type="application/json" class="mmd-data">${safeJson(data)}</script>
</figure>`;
}

function sourceDetails(source) {
  return `<details class="mmd-src"><summary>查看 Mermaid 源码</summary><pre class="md-code" data-lang="mermaid"><code>${escapeHtml(source)}</code></pre></details>`;
}

/* ------------------------------ 构建期静态布局 ------------------------------ */

const MMD_RUNTIME = globalThis.__MMD_RUNTIME__ || null;
const MMD_PAD = 16;
const NODE_FONT = 12.5;
const NODE_LINE_H = 19;
const NODE_PAD_Y = 7;
const NODE_PAD_X = 11;
const NODE_MAX_W = 210;
const GROUP_PAD_L = 14;
const GROUP_PAD_R = 14;
const GROUP_PAD_T = 34;
const GROUP_PAD_B = 16;
let figureSeq = 0;

function round1(value) {
  return Math.round(value * 10) / 10;
}

/** 单个字符的估算宽度（相对字号倍率）：全角/宽字符 1em，希腊字母与符号 0.68em，拉丁字母与数字 0.58em */
function glyphRatio(code) {
  if (code >= 0x1100 && code <= 0x115f) return 1;
  if (code >= 0x2e80 && code <= 0xa4cf) return 1;
  if (code >= 0xac00 && code <= 0xd7a3) return 1;
  if (code >= 0xf900 && code <= 0xfaff) return 1;
  if (code >= 0xfe30 && code <= 0xfe6f) return 1;
  if (code >= 0xff00 && code <= 0xff60) return 1;
  if (code >= 0xffe0 && code <= 0xffe6) return 1;
  if (code >= 0x1f000 && code <= 0x1faff) return 1;
  if (code === 0x20) return 0.32;
  if (code >= 0x0370 && code <= 0x2e7f) return 0.68;
  if (code > 0x7f) return 0.62;
  return 0.58;
}

function textWidth(text, size) {
  let sum = 0;
  for (const ch of String(text)) sum += glyphRatio(ch.codePointAt(0)) * size;
  return sum;
}

/** 估算节点盒尺寸（与 library-ui.mjs 中 .mmd-node 的字号 / 内边距 / max-width 对齐；盒子尺寸会写死进内联样式，所以估算结果自洽） */
function nodeBox(node) {
  const lines = (node.lines && node.lines.length ? node.lines : ['—']).map(String);
  let extra = 0;
  if (node.shape === 'diamond') extra = 18;
  else if (node.shape === 'cyl') extra = 12;
  else if (node.shape === 'round') extra = 8;
  const padX = NODE_PAD_X + extra;
  const limit = NODE_MAX_W - padX * 2 - 2;
  let visual = 0;
  let widest = 0;
  for (const line of lines) {
    const w = textWidth(line, NODE_FONT) * 1.05 + 2;
    if (w <= limit) {
      visual += 1;
      if (w > widest) widest = w;
    } else {
      const parts = Math.ceil(w / limit);
      visual += parts;
      if (limit > widest) widest = limit;
    }
  }
  const w = Math.min(NODE_MAX_W, Math.max(56, Math.ceil(widest + padX * 2 + 2)));
  const h = Math.max(34, Math.ceil(visual * NODE_LINE_H + NODE_PAD_Y * 2 + 2));
  return { w, h };
}

/**
 * 用运行期同一套 layoutLayers / edgePath 在 Node 侧算好全部坐标，返回可直接拼装的静态几何数据。
 * 步骤与 mermaid-runtime.js 的 initFigure 一致：分组内布局 → 顶层（分组 + 未分组节点）布局 → 边路径与标签避让。
 */
export function layoutFlowStatic(model) {
  const { layoutLayers, edgePath } = MMD_RUNTIME;
  const dir = model.dir === 'LR' ? 'LR' : 'TD';
  const nodeById = new Map(model.nodes.map((node) => [node.id, node]));
  const size = new Map(model.nodes.map((node) => [node.id, nodeBox(node)]));
  const memberOf = new Map();
  const groupLayout = new Map();
  for (const group of model.groups) {
    const members = group.nodes.filter((id) => nodeById.has(id));
    for (const id of members) memberOf.set(id, group.id);
    const memberSet = new Set(members);
    const entities = members.map((id) => ({ id, w: size.get(id).w, h: size.get(id).h }));
    const innerEdges = model.edges
      .filter((edge) => memberSet.has(edge[0]) && memberSet.has(edge[1]) && edge[0] !== edge[1])
      .map((edge) => ({ from: edge[0], to: edge[1] }));
    const innerDir = group.dir === 'LR' ? 'LR' : group.dir === 'TD' ? 'TD' : dir;
    const res = layoutLayers(entities, innerEdges, innerDir, 30, 14);
    const titleW = Math.max(0, ...group.titleLines.map((line) => Math.ceil(textWidth(line, 11.5) * 1.05 + 2)));
    const contentW = res.width + GROUP_PAD_L + GROUP_PAD_R;
    const gw = Math.ceil(Math.max(contentW, titleW + 26, 140));
    const gh = Math.ceil(GROUP_PAD_T + res.height + GROUP_PAD_B);
    const offsetX = GROUP_PAD_L + Math.max(0, (gw - contentW) / 2);
    groupLayout.set(group.id, { pos: res.pos, offsetX, offsetY: GROUP_PAD_T, w: gw, h: gh });
  }

  const outerEntities = [];
  const entityOf = new Map();
  for (const group of model.groups) {
    const gl = groupLayout.get(group.id);
    if (!gl) continue;
    outerEntities.push({ id: group.id, w: gl.w, h: gl.h });
    entityOf.set(group.id, group.id);
  }
  for (const node of model.nodes) {
    const gid = memberOf.get(node.id);
    entityOf.set(node.id, gid || node.id);
    if (!gid) outerEntities.push({ id: node.id, w: size.get(node.id).w, h: size.get(node.id).h });
  }
  const outerEdges = [];
  for (const edge of model.edges) {
    const a = entityOf.get(edge[0]);
    const b = entityOf.get(edge[1]);
    if (a && b && a !== b) outerEdges.push({ from: a, to: b });
  }
  const outer = layoutLayers(outerEntities, outerEdges, dir, dir === 'LR' ? 48 : 34, dir === 'LR' ? 24 : 26);
  const canvasW = Math.ceil(outer.width + MMD_PAD * 2);
  const canvasH = Math.ceil(outer.height + MMD_PAD * 2);

  const rects = {};
  const groupsOut = [];
  for (const group of model.groups) {
    const gl = groupLayout.get(group.id);
    const rect = outer.pos[group.id];
    if (!gl || !rect) continue;
    const gx = round1(rect.x + MMD_PAD);
    const gy = round1(rect.y + MMD_PAD);
    rects[group.id] = { x: gx, y: gy, w: gl.w, h: gl.h };
    const nodesOut = [];
    for (const id of group.nodes) {
      const node = nodeById.get(id);
      const p = gl.pos[id];
      if (!node || !p) continue;
      const s = size.get(id);
      const lx = round1(gl.offsetX + p.x);
      const ly = round1(gl.offsetY + p.y);
      rects[id] = { x: round1(gx + lx), y: round1(gy + ly), w: s.w, h: s.h };
      nodesOut.push({ node, left: lx, top: ly, w: s.w, h: s.h });
    }
    groupsOut.push({ group, left: gx, top: gy, w: gl.w, h: gl.h, nodes: nodesOut });
  }
  const freeNodes = [];
  for (const node of model.nodes) {
    if (memberOf.has(node.id)) continue;
    const rect = outer.pos[node.id];
    if (!rect) continue;
    const s = size.get(node.id);
    const x = round1(rect.x + MMD_PAD);
    const y = round1(rect.y + MMD_PAD);
    rects[node.id] = { x, y, w: s.w, h: s.h };
    freeNodes.push({ node, left: x, top: y, w: s.w, h: s.h });
  }

  const paths = [];
  const labels = [];
  const placed = [];
  for (const edge of model.edges) {
    if (edge[6] === 1) continue;
    const from = rects[edge[0]];
    const to = rects[edge[1]];
    if (!from || !to) continue;
    const geo = edgePath(from, to, edge[0] === edge[1]);
    paths.push({ d: geo.d, kind: edge[3] || 0, start: edge[4] || 0, end: edge[5] || 0, title: `${edge[0]} → ${edge[1]}${edge[2] ? `：${edge[2]}` : ''}` });
    const labelText = edge[2];
    if (!labelText) continue;
    let lx = geo.labelX;
    let ly = geo.labelY;
    for (let attempt = 0; attempt < 6; attempt++) {
      let hit = false;
      for (const pl of placed) {
        if (Math.abs(pl.x - lx) < 54 && Math.abs(pl.y - ly) < 20) {
          ly += attempt % 2 === 0 ? 22 : -44;
          hit = true;
          break;
        }
      }
      if (!hit) break;
    }
    placed.push({ x: lx, y: ly });
    labels.push({ text: labelText, left: round1(lx), top: round1(ly) });
  }

  return { dir, canvasW, canvasH, groups: groupsOut, freeNodes, paths, labels };
}

const CAP_NAME = { 1: 'arrow', 2: 'cross', 3: 'circle' };

function edgeSvgHtml(layout, uid) {
  const markers = [
    `<marker id="${uid}-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0.5,1 L9,5 L0.5,9 z" class="mmd-mk-fill"></path></marker>`,
    `<marker id="${uid}-cross" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M1,1 L9,9 M9,1 L1,9" fill="none" stroke-width="1.8" class="mmd-mk-stroke"></path></marker>`,
    `<marker id="${uid}-circle" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><circle cx="5" cy="5" r="3.4" fill="none" stroke-width="1.8" class="mmd-mk-stroke"></circle></marker>`,
  ].join('');
  const paths = layout.paths
    .map((edge) => {
      const cls = `mmd-edge${edge.kind === 1 ? ' is-dotted' : edge.kind === 2 ? ' is-thick' : ''}`;
      const start = edge.start && CAP_NAME[edge.start] ? ` marker-start="url(#${uid}-${CAP_NAME[edge.start]})"` : '';
      const end = edge.end && CAP_NAME[edge.end] ? ` marker-end="url(#${uid}-${CAP_NAME[edge.end]})"` : '';
      return `<path class="${cls}"${start}${end} d="${edge.d}"><title>${escapeHtml(edge.title)}</title></path>`;
    })
    .join('');
  return `<svg class="mmd-edges" width="${layout.canvasW}" height="${layout.canvasH}" viewBox="0 0 ${layout.canvasW} ${layout.canvasH}" aria-hidden="true"><defs>${markers}</defs>${paths}</svg>`;
}

function boxStyle(left, top, w, h) {
  return [`left:${left}px`, `top:${top}px`, `width:${w}px`, `height:${h}px`];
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
