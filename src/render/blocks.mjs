import { ABLATION_STATUS } from '../lib/schema.mjs';
import { escapeHtml, inlineHtml } from '../lib/util.mjs';

export function evidenceAnchorId(prefix, ref) {
  return `evidence-${prefix || 'paper'}-${ref}`;
}

/** 去掉 LLM 偶发自带的「白话：」前缀（模板会再加 **白话：**，避免出现「白话：白话：」）。 */
function plainExplanation(text) {
  return String(text ?? '').replace(/^\s*白话[：:]\s*/, '');
}

export function renderBlockHtml(block, { evidencePrefix = 'paper' } = {}) {
  switch (block.type) {
    case 'p':
      return `<p>${inlineHtml(block.text)}</p>`;
    case 'callout':
      return `<div class="callout ${escapeHtml(block.tone || 'note')}"><p class="callout-title">${inlineHtml(block.title)}</p><p class="callout-text">${inlineHtml(block.text)}</p></div>`;
    case 'example':
      return `<div class="callout example"><p class="callout-title">${inlineHtml(block.title)}</p><p class="callout-text">${inlineHtml(block.text)}</p></div>`;
    case 'list': {
      const tag = block.ordered ? 'ol' : 'ul';
      const title = block.title ? `<p class="block-title">${inlineHtml(block.title)}</p>` : '';
      return `${title}<${tag}>${block.items.map((item) => `<li>${inlineHtml(item)}</li>`).join('')}</${tag}>`;
    }
    case 'steps':
      return `<p class="block-title">${inlineHtml(block.title || '操作步骤')}</p><ol class="steps">${block.items
        .map((item) => `<li><span class="step-title">${inlineHtml(item.title)}</span><span class="step-text">${inlineHtml(item.text)}</span></li>`)
        .join('')}</ol>`;
    case 'formula':
      return `<div class="formula"><div class="formula-expr">${escapeHtml(block.expression)}</div><div class="formula-plain"><strong>白话：</strong>${inlineHtml(plainExplanation(block.plain))}</div></div>`;
    case 'table': {
      const caption = block.caption ? `<caption>${inlineHtml(block.caption)}</caption>` : '';
      const head = block.headers.map((cell) => `<th scope="col">${inlineHtml(cell)}</th>`).join('');
      const rows = block.rows
        .map((row) => `<tr>${row.map((cell) => `<td>${inlineHtml(cell)}</td>`).join('')}</tr>`)
        .join('');
      return `<div class="table-wrap"><table class="data-table">${caption}<thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
    }
    case 'evidence': {
      const refs = block.refs
        .map((ref) => `<a href="#${evidenceAnchorId(evidencePrefix, ref)}" aria-label="查看证据 ${escapeHtml(ref)}">${escapeHtml(ref)}</a>`)
        .join('');
      return `<div class="evidence-ref"><span>${refs}</span><span>${inlineHtml(block.note)}</span></div>`;
    }
    case 'ablation':
      return `<div class="ablation-list">${block.items
        .map((item) => {
          const meta = ABLATION_STATUS[item.status] || { label: item.status, tone: 'neutral', hint: '' };
          return `<div class="ablation-item"><div class="ablation-head"><span class="ablation-name">${inlineHtml(item.name)}</span><span class="badge badge-${escapeHtml(meta.tone)}" title="${escapeHtml(meta.hint)}">${escapeHtml(meta.label)}</span></div><div class="ablation-row"><b>设置：</b>${inlineHtml(item.setup)}</div><div class="ablation-row"><b>结果：</b>${inlineHtml(item.result)}</div><div class="ablation-row"><b>判断：</b>${inlineHtml(item.conclusion)}</div></div>`;
        })
        .join('')}</div>`;
    default:
      throw new Error(`未知内容块类型：${block.type}`);
  }
}

export function renderBlocksHtml(blocks, options = {}) {
  return blocks.map((block) => renderBlockHtml(block, options)).join('\n');
}

function quote(text) {
  return String(text)
    .split(/\r?\n/)
    .map((line) => `> ${line}`)
    .join('\n');
}

function mdCell(value) {
  return String(value).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

export function renderBlockMd(block) {
  switch (block.type) {
    case 'p':
      return block.text;
    case 'callout': {
      const title = block.title.replace(/^[#>\-*]+/, '').trim();
      return `${quote(`**${title}**`)}\n>\n${quote(block.text)}`;
    }
    case 'example':
      return `${quote(`**${block.title}**`)}\n>\n${quote(block.text)}`;
    case 'list': {
      const title = block.title ? `**${block.title}**\n\n` : '';
      const lines = block.items.map((item, index) => (block.ordered ? `${index + 1}. ${item}` : `- ${item}`));
      return `${title}${lines.join('\n')}`;
    }
    case 'steps': {
      const title = block.title || '操作步骤';
      return `**${title}**\n\n${block.items.map((item, index) => `${index + 1}. **${item.title}**：${item.text}`).join('\n')}`;
    }
    case 'formula': {
      const fence = String.fromCharCode(96).repeat(3);
      return `**公式**\n\n${fence}text\n${block.expression}\n${fence}\n\n**白话：**${plainExplanation(block.plain)}`;
    }
    case 'table': {
      const caption = block.caption ? `*${block.caption}*\n\n` : '';
      const head = `| ${block.headers.map(mdCell).join(' | ')} |`;
      const sep = `| ${block.headers.map(() => '---').join(' | ')} |`;
      const rows = block.rows.map((row) => `| ${row.map(mdCell).join(' | ')} |`).join('\n');
      return `${caption}${head}\n${sep}\n${rows}`;
    }
    case 'evidence':
      return `> **证据：**${block.refs.map((ref) => `[证据 ${ref}]`).join(' ')} ${block.note}`;
    case 'ablation':
      return block.items
        .map((item) => {
          const meta = ABLATION_STATUS[item.status] || { label: item.status };
          return `- **${item.name}** ｜ 状态：${meta.label}\n  - 设置：${item.setup}\n  - 结果：${item.result}\n  - 判断：${item.conclusion}`;
        })
        .join('\n');
    default:
      throw new Error(`未知内容块类型：${block.type}`);
  }
}

export function renderBlocksMd(blocks) {
  return blocks.map((block) => renderBlockMd(block)).join('\n\n');
}
