/**
 * 零依赖轻量 Markdown 渲染器：专门服务「学习资料库」里从参考站导入的 VLA/WAM 调研文档。
 *
 * 支持范围（按实际语料统计得来，不做通用 Markdown 全集）：
 *  标题与锚点（贴近 VitePress slug 规则）、段落、强调/删除线、行内代码、代码块（含 mermaid 源码块）、
 *  引用、有序/无序/嵌套列表与任务列表、表格（GFM，支持 \| 转义与行内代码内竖线）、分隔线、
 *  `::: tip|warning|details` 容器、原始 HTML 片段（含站内组件占位 `<LineageMap/>` 等由调用方渲染）、
 *  `$$` 公式块、图片与链接（交给调用方重写为本站路由/资源路径）、可信度标记（⚠️ / ✅ / 待核）包裹。
 *
 * 输入是可信的第一方/参考站内容（不是用户输入），因此原始 HTML 片段按原样保留并重写链接属性。
 */
import { escapeHtml } from '../lib/util.mjs';
import { renderMermaidFigure } from './mermaid.mjs';

const SPECIAL_RUN = /[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'“”‘’<>,.?/]+/g;
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const COMPONENT_TAGS = new Set(['LineageMap', 'BenchmarkBoard', 'DatasetCatalog', 'RoadmapGraph']);
const LIST_RE = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const FENCE_RE = /^\s*(```+|~~~+)\s*([\w+-]*)\s*$/;
const HEADING_RE = /^(#{1,6})\s+(.*?)\s*$/;
const CONTAINER_OPEN_RE = /^:::\s*([A-Za-z]+)\s*(.*)$/;
const CONTAINER_CLOSE_RE = /^:::\s*$/;
const HR_RE = /^\s*(-{3,}|\*{3,}|_{3,})\s*$/;
const DELIM_ROW_RE = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/;
const CJK_RE = /[\u3400-\u9fff\uff00-\uffef]/;

/** 贴近 VitePress 的标题 id：保留中英文与标点（`、` 等全角标点保留），把 ASCII 特殊符号与空白压成 '-' */
export function headingId(text) {
  return String(text)
    .replace(/<[^>]+>/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~]/g, '')
    .toLowerCase()
    .replace(SPECIAL_RUN, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function normalizeAnchor(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
}

/** 纯文本化（用于 TOC 文本、alt 文本、标题纯文本） */
export function plainText(markdown = '') {
  return String(markdown)
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/[`*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapCred(text) {
  return text
    .replace(/⚠️?/g, '<span class="cred cred-self" title="提出方/厂商自评，未经独立核验">⚠️</span>')
    .replace(/✅/g, '<span class="cred cred-ok" title="经核查">✅</span>')
    .replace(/待核/g, '<span class="cred cred-pending" title="一手来源未给出，未核实">待核</span>');
}

/** 若块内含存疑标记，给块本身打上 data-cred="check"，供「可信度透镜」弱化/隐藏 */
function markCredBlock(html) {
  if (!/cred-(self|pending)/.test(html)) return html;
  if (/^<(p|li|tr)\b/.test(html)) return html.replace(/^<(p|li|tr)\b/, '<$1 data-cred="check"');
  return html;
}

function parseLinkSyntax(src, start) {
  if (src[start] !== '[') return null;
  let depth = 0;
  let i = start;
  for (; i < src.length; i++) {
    const c = src[i];
    if (c === '\\') {
      i += 1;
      continue;
    }
    if (c === '[') depth += 1;
    else if (c === ']') {
      depth -= 1;
      if (depth === 0) break;
    }
  }
  if (depth !== 0) return null;
  const text = src.slice(start + 1, i);
  if (src[i + 1] !== '(') return null;
  let j = i + 2;
  let pdepth = 1;
  for (; j < src.length; j++) {
    const c = src[j];
    if (c === '\\') {
      j += 1;
      continue;
    }
    if (c === '(') pdepth += 1;
    else if (c === ')') {
      pdepth -= 1;
      if (pdepth === 0) break;
    }
  }
  if (pdepth !== 0) return null;
  const inside = src.slice(i + 2, j).trim();
  const m = inside.match(/^<?([^\s>]*)>?(?:\s+["']([^"']*)["'])?$/);
  if (!m) return null;
  return { text, href: m[1] || '', title: m[2] || '', end: j + 1 };
}

function rewriteRawHtml(html, options) {
  return html.replace(/\b(href|src)="([^"]*)"/g, (full, attr, value) => {
    if (!value || /^(#|javascript:|mailto:|data:)/i.test(value)) return full;
    if (attr === 'src') {
      const image = options.resolveImage ? options.resolveImage(value) : null;
      return image ? `src="${escapeHtml(image.src)}"` : full;
    }
    const target = options.resolveLink ? options.resolveLink(value) : null;
    if (!target) return full;
    if (target.plain) return '';
    const extra = target.external ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `href="${escapeHtml(target.href)}"${extra}`;
  });
}

function createInline(options, state) {
  return function renderInline(text) {
    const tokens = [];
    const push = (html) => {
      tokens.push(html);
      return `\u0000${tokens.length - 1}\u0000`;
    };
    const src = String(text ?? '');
    let out = '';
    let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (ch === '\\' && i + 1 < src.length && /[\\`*_{}[\]()#+\-.!|~<>]/.test(src[i + 1])) {
        out += push(escapeHtml(src[i + 1]));
        i += 2;
        continue;
      }
      if (ch === '`') {
        let run = 1;
        while (src[i + run] === '`') run += 1;
        const fence = '`'.repeat(run);
        const end = src.indexOf(fence, i + run);
        if (end !== -1) {
          const code = src.slice(i + run, end).replace(/^ | $/g, '');
          out += push(`<code>${escapeHtml(code)}</code>`);
          i = end + run;
          continue;
        }
        out += '`';
        i += 1;
        continue;
      }
      if (ch === '!' && src[i + 1] === '[') {
        const parsed = parseLinkSyntax(src, i + 1);
        if (parsed) {
          const image = options.resolveImage ? options.resolveImage(parsed.href) : null;
          const resolved = image || { src: parsed.href };
          const titleAttr = parsed.title ? ` title="${escapeHtml(parsed.title)}"` : '';
          out += push(`<img class="md-img" src="${escapeHtml(resolved.src)}" alt="${escapeHtml(plainText(parsed.text))}"${titleAttr} loading="lazy" decoding="async">`);
          i = parsed.end;
          continue;
        }
      }
      if (ch === '[' && src[i + 1] === '[') {
        const wiki = src.slice(i).match(/^\[\[([A-Za-z0-9][\w.-]*)\]\](?:\(([^)\n]*)\))?/);
        if (wiki) {
          const target = options.resolveWikiLink ? options.resolveWikiLink(wiki[1]) : null;
          const suffix = wiki[2] ? `（${escapeHtml(wiki[2])}）` : '';
          if (target && target.href) {
            out += push(`<a href="${escapeHtml(target.href)}">${escapeHtml(target.label || wiki[1])}</a>${suffix}`);
          } else {
            out += push(escapeHtml(`[[${wiki[1]}]]`) + suffix);
          }
          i += wiki[0].length;
          continue;
        }
      }
      if (ch === '[') {
        const parsed = parseLinkSyntax(src, i);
        if (parsed) {
          const resolvedTarget = options.resolveLink ? options.resolveLink(parsed.href) : null;
          const label = renderInline(parsed.text);
          if (resolvedTarget && resolvedTarget.plain) {
            // 未收录/站外引用降级为纯文本：保留文字（或嵌套图片），不输出 <a>
            out += push(label);
            i = parsed.end;
            continue;
          }
          const target = resolvedTarget || {
            href: parsed.href,
            external: /^[a-z][a-z0-9+.-]*:/i.test(parsed.href),
          };
          const href = target.href || '#';
          const titleAttr = parsed.title ? ` title="${escapeHtml(parsed.title)}"` : '';
          const isExternal = Boolean(target.external) && !href.startsWith('#');
          const extra = isExternal ? ' class="md-link-ext" target="_blank" rel="noopener noreferrer"' : '';
          out += push(`<a href="${escapeHtml(href)}"${titleAttr}${extra}>${label}</a>`);
          i = parsed.end;
          continue;
        }
      }
      if (ch === '<') {
        const rest = src.slice(i);
        const auto = rest.match(/^<(https?:\/\/[^\s>]+)>/);
        if (auto) {
          out += push(`<a class="md-link-ext" href="${escapeHtml(auto[1])}" target="_blank" rel="noopener noreferrer">${escapeHtml(auto[1])}</a>`);
          i += auto[0].length;
          continue;
        }
        const tag = rest.match(/^<\/?[A-Za-z][^>]*>/);
        if (tag) {
          out += push(rewriteRawHtml(tag[0], options));
          i += tag[0].length;
          continue;
        }
        const comment = rest.match(/^<!--[\s\S]*?-->/);
        if (comment) {
          out += push(comment[0]);
          i += comment[0].length;
          continue;
        }
      }
      if (ch === '&') {
        const entity = src.slice(i).match(/^&(?:#\d+|#x[0-9a-fA-F]+|[A-Za-z][A-Za-z0-9]*);/);
        if (entity) {
          out += push(entity[0]);
          i += entity[0].length;
          continue;
        }
      }
      out += ch;
      i += 1;
    }

    let html = escapeHtml(out);
    html = html
      .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^\w])__(?!\s)(.+?)(?<!\s)__(?=[^\w]|$)/g, '$1<strong>$2</strong>')
      .replace(/\*(?!\s)([^*]+?)(?<!\s)\*/g, '<em>$1</em>')
      .replace(/(^|[^\w])_(?!\s)([^_]+?)(?<!\s)_(?=[^\w]|$)/g, '$1<em>$2</em>')
      .replace(/~~(.+?)~~/g, '<del>$1</del>');
    html = wrapCred(html);
    return html.replace(/\u0000(\d+)\u0000/g, (_, index) => tokens[Number(index)]);
  };
}

function splitTableRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const cells = [];
  let current = '';
  let inCode = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '\\' && s[i + 1] === '|') {
      current += '|';
      i += 1;
      continue;
    }
    if (c === '`') {
      inCode = !inCode;
      current += c;
      continue;
    }
    if (c === '|' && !inCode) {
      cells.push(current.trim());
      current = '';
      continue;
    }
    current += c;
  }
  cells.push(current.trim());
  return cells;
}

function isTableStart(lines, index) {
  const line = lines[index];
  const next = lines[index + 1];
  if (!line || !next) return false;
  if (!line.includes('|')) return false;
  if (!DELIM_ROW_RE.test(next)) return false;
  return next.includes('-');
}

function isBlockStart(lines, index) {
  const line = lines[index];
  if (!line || !line.trim()) return true;
  if (FENCE_RE.test(line)) return true;
  if (HEADING_RE.test(line)) return true;
  if (CONTAINER_OPEN_RE.test(line)) return true;
  if (HR_RE.test(line)) return true;
  if (LIST_RE.test(line)) return true;
  if (/^\s*>\s?/.test(line)) return true;
  if (/^\s*\$\$\s*$/.test(line)) return true;
  if (/^\s*<[A-Za-z]/.test(line)) return true;
  if (isTableStart(lines, index)) return true;
  return false;
}

function joinParagraphLines(rawLines) {
  let result = '';
  for (let i = 0; i < rawLines.length; i++) {
    let line = rawLines[i].replace(/\s+$/, '');
    const hardBreak = / {2,}$/.test(rawLines[i]) || /\\$/.test(line);
    if (hardBreak) line = line.replace(/\\$/, '');
    if (i === 0) {
      result = line;
    } else if (CJK_RE.test(result.slice(-1)) || CJK_RE.test(line.slice(0, 1))) {
      result += hardBreak ? '\n' : line;
    } else {
      result += (hardBreak ? '\n' : ' ') + line;
    }
  }
  return result;
}

export function renderMarkdown(source, options = {}) {
  const state = {
    headings: [],
    toc: [],
    idSet: new Set(),
    aliasMap: new Map(),
    unresolvedAnchors: new Set(),
    options,
  };
  const inline = createInline(options, state);
  const lines = String(source ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n');

  const registerHeading = (level, rawText) => {
    let text = rawText;
    let customId = '';
    const custom = rawText.match(/^(.*?)\s*\{#([\w-]+)\}\s*$/);
    if (custom) {
      text = custom[1];
      customId = custom[2];
    }
    let id = customId || headingId(plainText(text)) || `section-${state.headings.length + 1}`;
    const base = id;
    let suffix = 1;
    while (state.idSet.has(id)) {
      id = `${base}-${suffix}`;
      suffix += 1;
    }
    state.idSet.add(id);
    state.aliasMap.set(normalizeAnchor(base), id);
    state.aliasMap.set(normalizeAnchor(id), id);
    const label = plainText(text);
    state.headings.push({ id, level, text: label });
    if (level >= 2 && level <= 3) state.toc.push({ id, level, text: label });
    return { id, text };
  };

  const renderComponentTag = (line) => {
    const m = line.trim().match(/^<([A-Za-z][\w-]*)([\s\S]*?)\/?>$/);
    if (!m || !COMPONENT_TAGS.has(m[1])) return null;
    const attrs = {};
    for (const attr of m[2].matchAll(/([A-Za-z][\w-]*)="([^"]*)"/g)) attrs[attr[1]] = attr[2];
    if (typeof options.renderComponent !== 'function') return '';
    const componentHtml = options.renderComponent(m[1], attrs);
    if (componentHtml) return `\n${componentHtml}\n`;
    return `\n<div class="md-comp-fallback"><p>该交互组件在本站以静态形式提供受限展示。</p></div>\n`;
  };

  const parseBlocks = (blockLines) => {
    const out = [];
    let i = 0;
    while (i < blockLines.length) {
      const line = blockLines[i];
      if (!line.trim()) {
        i += 1;
        continue;
      }
      // 容器 ::: tip / warning / details
      const container = line.match(CONTAINER_OPEN_RE);
      if (container) {
        const type = container[1].toLowerCase();
        const title = container[2].trim();
        const innerLines = [];
        let depth = 1;
        i += 1;
        while (i < blockLines.length) {
          const current = blockLines[i];
          if (CONTAINER_OPEN_RE.test(current)) depth += 1;
          else if (CONTAINER_CLOSE_RE.test(current)) {
            depth -= 1;
            if (depth === 0) {
              i += 1;
              break;
            }
          }
          innerLines.push(current);
          i += 1;
        }
        const inner = parseBlocks(innerLines);
        if (type === 'details') {
          out.push(`<details class="md-container md-details"><summary>${inline(title || '展开查看')}</summary><div class="md-container-body">${inner}</div></details>`);
        } else {
          const titleHtml = title ? `<p class="md-container-title">${inline(title)}</p>` : '';
          out.push(`<div class="md-container md-${type}">${titleHtml}<div class="md-container-body">${inner}</div></div>`);
        }
        continue;
      }
      // 代码块
      const fence = line.match(FENCE_RE);
      if (fence) {
        const marker = fence[1][0];
        const lang = String(fence[2] || '').toLowerCase();
        const codeLines = [];
        i += 1;
        while (i < blockLines.length && !new RegExp(`^\\s*${marker}{${fence[1].length},}\\s*$`).test(blockLines[i])) {
          codeLines.push(blockLines[i]);
          i += 1;
        }
        i += 1;
        const code = escapeHtml(codeLines.join('\n'));
        if (lang === 'mermaid') {
          const figure = renderMermaidFigure(codeLines.join('\n'));
          if (figure) {
            out.push(figure);
          } else {
            out.push(`<div class="md-mermaid-wrap"><p class="md-mermaid-label">Mermaid 图源码（此图超出本站轻量图示渲染范围，保留源码）</p><pre class="md-code md-mermaid" data-lang="mermaid"><code>${code}</code></pre></div>`);
          }
        } else {
          out.push(`<pre class="md-code"${lang ? ` data-lang="${escapeHtml(lang)}"` : ''}><code>${code}</code></pre>`);
        }
        continue;
      }
      // 独立公式块 $$ ... $$
      if (/^\s*\$\$\s*$/.test(line) || /^\s*\$\$.+\$\$\s*$/.test(line)) {
        if (/^\s*\$\$.+\$\$\s*$/.test(line)) {
          const formula = line.trim().replace(/^\$\$/, '').replace(/\$\$$/, '');
          out.push(`<div class="md-math"><pre><code>${escapeHtml(formula)}</code></pre></div>`);
          i += 1;
          continue;
        }
        const mathLines = [];
        i += 1;
        while (i < blockLines.length && !/^\s*\$\$\s*$/.test(blockLines[i])) {
          mathLines.push(blockLines[i]);
          i += 1;
        }
        i += 1;
        out.push(`<div class="md-math"><pre><code>${escapeHtml(mathLines.join('\n').trim())}</code></pre></div>`);
        continue;
      }
      // 标题
      const heading = line.match(HEADING_RE);
      if (heading) {
        const level = heading[1].length;
        const { id, text } = registerHeading(level, heading[2]);
        out.push(`<h${level} id="${escapeHtml(id)}">${inline(text)}</h${level}>`);
        i += 1;
        continue;
      }
      // 分隔线
      if (HR_RE.test(line)) {
        out.push('<hr class="md-hr">');
        i += 1;
        continue;
      }
      // 引用块
      if (/^\s*>\s?/.test(line)) {
        const quoteLines = [];
        while (i < blockLines.length && /^\s*>\s?/.test(blockLines[i])) {
          quoteLines.push(blockLines[i].replace(/^\s*>\s?/, ''));
          i += 1;
        }
        const quoteHtml = parseBlocks(quoteLines).trim();
        // 引用块以单张图示/组件开头时（如某些文档的 `> ```mermaid` + 图注），把图示还原为块级元素，其余仍留在引用块内
        const leadFigure = quoteHtml.match(/^<figure class="mmd[\s\S]*<\/figure>/);
        if (leadFigure && (leadFigure[0].match(/<figure class="mmd/g) || []).length === 1) {
          out.push(leadFigure[0]);
          const quoteRest = quoteHtml.slice(leadFigure[0].length).trim();
          if (quoteRest) out.push(`<blockquote class="md-quote">${quoteRest}</blockquote>`);
        } else {
          out.push(`<blockquote class="md-quote">${parseBlocks(quoteLines)}</blockquote>`);
        }
        continue;
      }
      // 原始 HTML 块 / 站内组件标签
      if (/^\s*<[A-Za-z]/.test(line) || /^\s*<\/[A-Za-z]/.test(line)) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('</')) {
          const component = renderComponentTag(trimmed);
          if (component !== null) {
            out.push(component);
            i += 1;
            continue;
          }
        }
        // 逐行原样输出 HTML 标签行；块内若混排 Markdown（如 <div class="gs-path"> 包着有序列表），
        // 后续行仍交给块解析器处理，避免整块 HTML 吞掉内部 Markdown。
        out.push(rewriteRawHtml(line, options));
        i += 1;
        continue;
      }
      // 表格
      if (isTableStart(blockLines, i)) {
        const header = splitTableRow(blockLines[i]);
        const aligns = splitTableRow(blockLines[i + 1]).map((cell) => {
          const left = cell.startsWith(':');
          const right = cell.endsWith(':');
          if (left && right) return 'center';
          if (right) return 'right';
          return '';
        });
        i += 2;
        const rows = [];
        while (i < blockLines.length && blockLines[i].trim() && blockLines[i].includes('|') && !isBlockStart(blockLines, i)) {
          rows.push(splitTableRow(blockLines[i]));
          i += 1;
        }
        const alignAttr = (index) => (aligns[index] ? ` style="text-align:${aligns[index]}"` : '');
        const headHtml = `<thead><tr>${header.map((cell, index) => `<th${alignAttr(index)}>${inline(cell)}</th>`).join('')}</tr></thead>`;
        const bodyHtml = `<tbody>${rows
          .map((row) => {
            const cells = header.map((_, index) => `<td${alignAttr(index)}>${inline(row[index] ?? '')}</td>`).join('');
            return markCredBlock(`<tr>${cells}</tr>`);
          })
          .join('')}</tbody>`;
        out.push(`<div class="table-wrap md-table-wrap"><table class="md-table">${headHtml}${bodyHtml}</table></div>`);
        continue;
      }
      // 列表
      const listMatch = line.match(LIST_RE);
      if (listMatch) {
        const baseIndent = listMatch[1].length;
        const ordered = /\d/.test(listMatch[2]);
        const startNumber = ordered ? parseInt(listMatch[2], 10) : 1;
        const items = [];
        while (i < blockLines.length) {
          const current = blockLines[i];
          const itemMatch = current.match(LIST_RE);
          if (itemMatch && itemMatch[1].length === baseIndent && /\d/.test(itemMatch[2]) === ordered) {
            const markerWidth = itemMatch[2].length + 1;
            const contentColumn = baseIndent + markerWidth;
            const contentLines = [itemMatch[3]];
            i += 1;
            while (i < blockLines.length) {
              const nextLine = blockLines[i];
              const nextMatch = nextLine.match(LIST_RE);
              if (nextMatch && nextMatch[1].length === baseIndent) break;
              if (nextMatch && nextMatch[1].length < baseIndent) break;
              if (!nextLine.trim()) {
                let j = i + 1;
                while (j < blockLines.length && !blockLines[j].trim()) j += 1;
                if (j >= blockLines.length) break;
                const afterMatch = blockLines[j].match(LIST_RE);
                const afterIndent = blockLines[j].match(/^\s*/)[0].length;
                const continues = afterMatch ? afterMatch[1].length > baseIndent || (afterMatch[1].length === baseIndent && /\d/.test(afterMatch[2]) === ordered) : afterIndent > baseIndent;
                if (!continues) break;
                contentLines.push('');
                i = j;
                continue;
              }
              const leading = nextLine.match(/^\s*/)[0].length;
              if (leading > baseIndent) {
                contentLines.push(nextLine.slice(Math.min(leading, contentColumn)));
                i += 1;
                continue;
              }
              if (nextMatch) break;
              // 懒惰续行：非块起始的普通文本行归入当前项
              if (!isBlockStart(blockLines, i)) {
                contentLines.push(nextLine.trim());
                i += 1;
                continue;
              }
              break;
            }
            items.push(contentLines);
            continue;
          }
          if (itemMatch && itemMatch[1].length <= baseIndent) break;
          break;
        }
        const tag = ordered ? 'ol' : 'ul';
        const itemsHtml = items
          .map((contentLines) => {
            let first = contentLines[0] || '';
            let taskBox = '';
            const task = first.match(/^\[([ xX])\]\s+(.*)$/);
            if (task) {
              taskBox = `<input type="checkbox" disabled${task[1].toLowerCase() === 'x' ? ' checked' : ''}> `;
              first = task[2];
            }
            const content = parseBlocks([first, ...contentLines.slice(1)]);
            const trimmed = content.trim();
            const singleParagraph = trimmed.match(/^<p>([\s\S]*)<\/p>$/);
            const inner = singleParagraph && !/\n<p>/.test(trimmed) ? singleParagraph[1] : trimmed;
            return markCredBlock(`<li>${taskBox}${inner}</li>`);
          })
          .join('');
        out.push(`<${tag} class="md-list"${ordered && startNumber !== 1 ? ` start="${startNumber}"` : ''}>${itemsHtml}</${tag}>`);
        continue;
      }
      // 段落
      const paragraphLines = [];
      while (i < blockLines.length && blockLines[i].trim() && !isBlockStart(blockLines, i)) {
        paragraphLines.push(blockLines[i]);
        i += 1;
      }
      if (paragraphLines.length === 0) {
        // 兜底：避免死循环（理论上不会走到）
        paragraphLines.push(blockLines[i] || '');
        i += 1;
      }
      const joined = joinParagraphLines(paragraphLines);
      const parts = joined.split('\n').map((part) => inline(part));
      out.push(markCredBlock(`<p>${parts.join('<br>')}</p>`));
    }
    return out.join('\n');
  };

  let html = parseBlocks(lines);

  // 锚点解析：先直连 id，再按「去标点归一化」别名匹配（补上参考文档手写锚点的差异）
  html = html.replace(/href="#([^"]+)"/g, (full, raw) => {
    let anchor = raw;
    try {
      anchor = decodeURIComponent(raw);
    } catch {
      /* 保留原样 */
    }
    if (state.idSet.has(anchor)) return `href="#${raw}"`;
    const hit = state.aliasMap.get(normalizeAnchor(anchor));
    if (hit) return `href="#${escapeHtml(hit)}"`;
    state.unresolvedAnchors.add(anchor);
    return `href="#${raw}"`;
  });

  return {
    html,
    toc: state.toc,
    headings: state.headings,
    unresolvedAnchors: [...state.unresolvedAnchors],
  };
}
