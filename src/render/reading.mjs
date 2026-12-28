import { ABLATION_STATUS, FLOORS, INTEL_KIND, READING_MODES, READING_STATUS, SOURCE_STATUS, VERIFICATION, floorLabel } from '../lib/schema.mjs';
import { escapeHtml, inlineHtml } from '../lib/util.mjs';
import { BASE_CSS, SITE_JS } from './theme.mjs';
import { evidenceAnchorId, renderBlocksHtml, renderBlocksMd } from './blocks.mjs';

export function renderHeaderHtml(root, active, config) {
  const links = [
    ['radar', `${root}radar/`, '雷达发现'],
    ['series', `${root}series/`, '同方向串讲'],
    ['single', `${root}single/`, '单篇精读'],
  ];
  return `<header class="site-header"><div class="header-inner"><a class="brand" href="${root}index.html"><span class="brand-mark" aria-hidden="true">研</span><span>${escapeHtml(config.site.name)}<small>${escapeHtml(config.site.tagline)}</small></span></a><nav class="nav" aria-label="内容入口"><a class="nav-link${active === 'radar' ? ' active' : ''}" href="${root}radar/">雷达发现</a><a class="nav-link${active === 'series' ? ' active' : ''}" href="${root}series/">同方向串讲</a><a class="nav-link${active === 'single' ? ' active' : ''}" href="${root}single/">单篇精读</a></nav></div></header>`;
}

export function renderFooterHtml(root, config) {
  return `<footer class="site-footer"><div class="footer-inner"><span>${escapeHtml(config.site.name)} · ${escapeHtml(config.site.tagline)}</span><span><a href="${root}sources/">来源与运行状态</a> · 仅三个内容入口：雷达发现 / 同方向串讲 / 单篇精读</span></div></footer>`;
}

export function renderSiteDocument({ title, description, root, active, body, config, bodyClass = '' }) {
  return `<!DOCTYPE html>
<html lang="${escapeHtml(config.site.language || 'zh-CN')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} · ${escapeHtml(config.site.name)}</title>
<meta name="description" content="${escapeHtml(description || config.site.description)}">
<link rel="stylesheet" href="${root}assets/site.css">
<script src="${root}assets/site.js" defer></script>
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
${renderHeaderHtml(root, active, config)}
${body}
${renderFooterHtml(root, config)}
</body>
</html>
`;
}

/**
 * 自包含文章页：内联全部样式与脚本，不引用任何外部样式/脚本/字体，断网也能阅读。
 */
export function renderStandaloneDocument({ title, description, root, active, body, config }) {
  return `<!DOCTYPE html>
<html lang="${escapeHtml(config.site.language || 'zh-CN')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} · ${escapeHtml(config.site.name)}</title>
<meta name="description" content="${escapeHtml(description || config.site.description)}">
<style>${BASE_CSS}</style>
</head>
<body>
<div id="reading-progress" aria-hidden="true"></div>
${renderHeaderHtml(root, active, config)}
${body}
${renderFooterHtml(root, config)}
<script>${SITE_JS}</script>
</body>
</html>
`;
}

export function pad2(number) {
  return String(number).padStart(2, '0');
}

export function modeBadge(mode) {
  const meta = READING_MODES[mode] || { name: mode, en: '' };
  return `<span class="badge badge-ok">${escapeHtml(meta.name)} · ${escapeHtml(meta.en)}</span>`;
}

export function fixtureBadge() {
  return '<span class="badge badge-fixture">演示 fixture · 虚构内容</span>';
}

export function statusBadge(status, map = READING_STATUS) {
  const meta = map[status] || { label: status, tone: 'neutral' };
  return `<span class="badge badge-${escapeHtml(meta.tone)}">${escapeHtml(meta.label)}</span>`;
}

export function directionBadge(config, id) {
  const direction = config.directionById.get(id);
  return `<span class="badge badge-neutral">${escapeHtml(direction?.name || id)}</span>`;
}

export function formatAuthors(authors = []) {
  return authors.length > 0 ? authors.join('、') : '作者未注明';
}

export function sectionAnchor(prefix, sectionId) {
  return `sec-${prefix}-${sectionId}`;
}

export function renderReadingSectionsHtml(reading, { prefix }) {
  return reading.sections
    .map((section, index) => {
      const floors = (section.floor || [])
        .map((key) => `<span class="badge badge-neutral">${escapeHtml(floorLabel(key))}</span>`)
        .join('');
      return `<section class="reading-section" id="${escapeHtml(sectionAnchor(prefix, section.id))}">
<h2><span class="sec-num">${pad2(index + 1)}</span><span>${inlineHtml(section.title)}</span></h2>
<div class="sec-floor" aria-label="覆盖的信息底线">${floors}</div>
${renderBlocksHtml(section.blocks, { evidencePrefix: prefix })}
</section>`;
    })
    .join('\n');
}

export function renderTocHtml(reading, { prefix, extraLinks = [] }) {
  const items = reading.sections
    .map(
      (section, index) =>
        `<a href="#${escapeHtml(sectionAnchor(prefix, section.id))}"><span class="toc-num">${pad2(index + 1)}</span>${escapeHtml(section.title.split('：')[0])}</a>`,
    )
    .join('');
  const extra = extraLinks
    .map((link) => `<a href="${escapeHtml(link.href)}"><span class="toc-num">·</span>${escapeHtml(link.label)}</a>`)
    .join('');
  return `<nav class="toc" aria-label="本篇目录"><p class="toc-title">本篇目录</p>${items}<div class="toc-extra"><a href="#evidence-panel-${escapeHtml(prefix)}"><span class="toc-num">§</span>证据与限制</a>${extra}</div></nav>`;
}

export function renderEvidencePanelHtml(reading, { prefix, title = '证据与限制' }) {
  const items = reading.evidence
    .map(
      (item) => `<div class="evidence-item" id="${escapeHtml(evidenceAnchorId(prefix, item.id))}">
<div><span class="evidence-id">${escapeHtml(item.id)}</span><span class="evidence-locator">${inlineHtml(item.locator)}</span></div>
<blockquote class="evidence-quote">${inlineHtml(item.quote)}</blockquote>
<p class="evidence-supports"><strong>支持：</strong>${inlineHtml(item.supports)}</p>
</div>`,
    )
    .join('\n');
  return `<section class="evidence-panel" id="evidence-panel-${escapeHtml(prefix)}" aria-label="证据与限制">
<h2>${escapeHtml(title)}</h2>
<p>关键结论应能回到原文位置核对。下列短引与位置来自本页使用的阅读材料；演示 fixture 中的数字和引文均为虚构示例。</p>
<h3>证据定位</h3>
${items}
<h3>论文自述局限</h3>
<ul class="limit-list">${reading.limits.map((item) => `<li>${inlineHtml(item)}</li>`).join('')}</ul>
<h3>建议后续验证</h3>
<ul class="limit-list">${(reading.suggestedValidation || []).map((item) => `<li>${inlineHtml(item)}</li>`).join('')}</ul>
</section>`;
}

export function renderInlineReadingHtml(reading, { prefix }) {
  return `${renderReadingSectionsHtml(reading, { prefix })}
${renderEvidencePanelHtml(reading, { prefix })}`;
}

export function renderReadingMarkdown(reading, { headingLevel = 2, prefixNote = '' } = {}) {
  const h = '#'.repeat(headingLevel);
  const lines = [];
  if (prefixNote) {
    lines.push(`> ${prefixNote}`);
    lines.push('');
  }
  reading.sections.forEach((section, index) => {
    lines.push(`${h} ${pad2(index + 1)} ${section.title}`);
    lines.push('');
    lines.push(`*信息底线：${(section.floor || []).map(floorLabel).join(' / ')}*`);
    lines.push('');
    lines.push(renderBlocksMd(section.blocks));
    lines.push('');
  });
  lines.push(`${h} 证据与限制`);
  lines.push('');
  lines.push('关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。');
  lines.push('');
  for (const item of reading.evidence) {
    lines.push(`- **[${item.id}]** ${item.locator} — “${item.quote}” 支持：${item.supports}`);
  }
  lines.push('');
  lines.push('**论文自述局限**');
  lines.push('');
  for (const limit of reading.limits) lines.push(`- ${limit}`);
  lines.push('');
  lines.push('**建议后续验证**');
  lines.push('');
  for (const validation of reading.suggestedValidation || []) lines.push(`- ${validation}`);
  lines.push('');
  return lines.join('\n');
}


function mdImageText(value = '') {
  return String(value).replace(/\r?\n+/g, ' ').replace(/\[/g, '（').replace(/\]/g, '）').trim();
}

/** 论文图表（本地化）：只渲染已保存且成功内嵌的图表；自包含 HTML 用 data URI，不引用远程图片 */
export function renderFiguresHtml(paperId, figures = []) {
  if (!Array.isArray(figures) || figures.length === 0) return '';
  const items = figures
    .map(
      (fig) => `<figure class="paper-figure" id="figure-${escapeHtml(paperId)}-${escapeHtml(fig.id || '')}">
<img src="${escapeHtml(fig.dataUri)}" alt="${escapeHtml(fig.alt || fig.caption || fig.label || '论文图表')}" loading="lazy"${fig.width ? ` width="${Number(fig.width)}"` : ''}${fig.height ? ` height="${Number(fig.height)}"` : ''}>
<figcaption><strong>${escapeHtml(fig.label || '图')}</strong>${fig.caption ? `：${inlineHtml(fig.caption)}` : '（原文未提供图注）'}<span class="figure-source">出处：<a href="${escapeHtml(fig.sourceUrl || fig.pageUrl || '#')}" target="_blank" rel="noopener noreferrer">原图地址</a>${fig.pageUrl ? ` · <a href="${escapeHtml(fig.pageUrl)}" target="_blank" rel="noopener noreferrer">论文 HTML</a>` : ''} · 本地副本已内嵌</span></figcaption>
</figure>`,
    )
    .join('\n');
  return `<section class="reading-section figures-section" id="figures-${escapeHtml(paperId)}">
<h2><span class="sec-num">图</span><span>论文图表：原文图表本地化</span></h2>
<p class="figures-note">以下图表从论文公开 HTML 版下载到本地，并以 data URI 内嵌在本页（自包含 HTML 断网可读、不依赖远程图片）；每张图保留原始图注与出处链接，未做重绘或修改。</p>
${items}
</section>`;
}

export function renderFiguresMarkdown(figures = [], { headingLevel = 2, paperId = '' } = {}) {
  if (!Array.isArray(figures) || figures.length === 0) return '';
  const h = '#'.repeat(headingLevel);
  const lines = [
    `${h} 论文图表`,
    '',
    '> 下列图表已从论文 HTML 版下载为本地副本（下载包内相对路径）。发布到公众号等平台前，请按目标编辑器要求上传或替换图片；出处见每张图下方链接。',
    '',
  ];
  for (const fig of figures) {
    const label = mdImageText(fig.label || '图');
    const alt = mdImageText(fig.alt || fig.caption || label);
    const rel = fig.file ? `../figures/${paperId}/${fig.file}` : '';
    lines.push(`![${alt}](${rel})`);
    lines.push('');
    lines.push(`*${label}${fig.caption ? `：${fig.caption}` : '（原文未提供图注）'} ｜ 出处：${fig.sourceUrl || fig.pageUrl || '论文原文'}*`);
    lines.push('');
  }
  return lines.join('\n');
}

export function renderIntelCardHtml(item, config) {
  const kind = INTEL_KIND[item.kind] || { label: item.kind, tone: 'neutral' };
  const verify = VERIFICATION[item.verification] || { label: item.verification, tone: 'neutral' };
  const sources = item.sources
    .map(
      (source) =>
        `<li><a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.name)}</a><span>${escapeHtml(source.publishedAt || '')}</span><span class="source-kind">${escapeHtml(source.sourceId || 'source')}</span></li>`,
    )
    .join('');
  return `<article class="card intel-card" id="${escapeHtml(item.id)}">
<div class="card-topline"><span class="badge badge-${escapeHtml(kind.tone)}">${escapeHtml(kind.label)}</span><span class="badge badge-${escapeHtml(verify.tone)}">${escapeHtml(verify.label)}</span>${item.directionIds.map((id) => directionBadge(config, id)).join('')}</div>
<h3>${inlineHtml(item.title)}</h3>
<p><span class="intel-label">发生了什么：</span>${inlineHtml(item.whatHappened)}</p>
<p><span class="intel-label">为什么值得关注：</span>${inlineHtml(item.whyItMatters)}</p>
<p><span class="intel-label">证据与不确定性：</span>${inlineHtml(item.evidenceNote)}</p>
<ul class="intel-sources">${sources}</ul>
</article>`;
}

export function renderSourceChipHtml(run) {
  const meta = SOURCE_STATUS[run.status] || { label: run.status, tone: 'neutral' };
  return `<span class="source-chip" title="${escapeHtml(run.error || run.note || '')}"><span class="status-dot ${escapeHtml(meta.tone)}"></span><strong>${escapeHtml(run.name)}</strong><span class="badge badge-${escapeHtml(meta.tone)}">${escapeHtml(meta.label)}</span></span>`;
}

export { ABLATION_STATUS, FLOORS };
