import fs from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { applyRetention, loadSiteData, buildIssueView } from '../pipeline/store.mjs';
import { validateSite } from '../pipeline/validate.mjs';
import {
  INTEL_KIND,
  READING_MODES,
  READING_STATUS,
  SOURCE_STATUS,
  VERIFICATION,
} from '../lib/schema.mjs';
import {
  ensureDir,
  escapeHtml,
  inlineHtml,
  naturalCompare,
  writeFileAtomic,
} from '../lib/util.mjs';
import { renderBlocksMd } from './blocks.mjs';
import { sanitizeWechatMarkdown } from './wechat-md.mjs';
import {
  directionBadge,
  fixtureBadge,
  formatAuthors,
  modeBadge,
  pad2,
  renderEvidencePanelHtml,
  renderFiguresHtml,
  renderFiguresMarkdown,
  renderInlineReadingHtml,
  renderIntelCardHtml,
  renderReadingMarkdown,
  renderReadingSectionsHtml,
  renderSiteDocument,
  renderSourceChipHtml,
  renderStandaloneDocument,
  renderTocHtml,
  siteBasePath,
  siteBaseUrl,
  statusBadge,
} from './reading.mjs';
import { OG_CARD_PNG_BASE64 } from './og-card-data.mjs';
import { SITE_CSS, SITE_JS } from './theme.mjs';
import { loadLibrary, renderLibraryEmbedHtml, renderLibraryFolderHtml, renderLibrarySite } from './library.mjs';
import { libraryDirectionCatalog, libraryDirectionPath, libraryDocsForDirection } from './library-dirs.mjs';

const INTEL_ORDER = ['progress', 'update', 'event'];
const IMPORTANCE_LABEL = { high: '高', medium: '中', low: '低' };
const VERIFICATION_NOTE = {
  corroborated: '至少两个独立来源对同一事实做了交叉支持；即便如此，仍建议打开外链原文自行核对，本站不代替原文下结论。',
  single_source: '目前只有单一来源，尚未经其他来源交叉核实；本条只陈述“该来源发布了这条内容”，不作为定论，需等待更多来源确认。',
  unverified: '尚未证实，仅作线索保留；在获得可靠来源之前，不要据此下判断。',
};

function fixtureBanner(view) {
  if (!view.isFixture) return '';
  return `<div class="fixture-banner"><strong>演示 fixture：</strong>${escapeHtml(
    view.notice || '本期全部内容为虚构演示数据，仅用于验证站点结构、阅读协议与校验链路。',
  )}</div>`;
}

function fixtureLine(view) {
  return view.isFixture ? ' ｜ 演示 fixture · 全部内容为虚构' : '';
}

function paperLetter(index) {
  return String.fromCharCode(65 + index);
}

function directionNames(config, ids) {
  return (ids || []).map((id) => config.directionById.get(id)?.name || id).join(' / ');
}

const DIRECTION_ICONS = {
  'llm-foundations': '🧠',
  vlm: '👁',
  vla: '🤖',
  wam: '🌍',
  'agentic-ai': '🧩',
  'embodied-dynamics': '🦾',
  'ai-dynamics': '📰',
};

function directionIcon(id) {
  return DIRECTION_ICONS[id] || '📄';
}

function dirItem({ href, icon, title, en = '', desc = '', count = '', attrs = '' }) {
  const countHtml = count === '' || count === null || count === undefined ? '' : `<span class="dir-count">${escapeHtml(String(count))}</span>`;
  const enHtml = en ? `<small>${escapeHtml(en)}</small>` : '';
  const descHtml = desc ? `<span class="dir-desc">${escapeHtml(desc)}</span>` : '';
  const attrsHtml = attrs ? ` ${attrs}` : '';
  return `<a class="dir-item" href="${href}"${attrsHtml}><span class="dir-icon" aria-hidden="true">${icon}</span><span class="dir-body"><span class="dir-title">${escapeHtml(title)}${enHtml}</span>${descHtml}</span>${countHtml}</a>`;
}

function shortTitle(title, max = 18) {
  const text = String(title || '');
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

function clipText(text, max = 96) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

function customToc(items) {
  return `<nav class="toc" aria-label="本页目录"><p class="toc-title">本页目录</p>${items
    .map(
      ([href, label, num]) =>
        `<a href="${escapeHtml(href)}"><span class="toc-num">${escapeHtml(num || '·')}</span>${escapeHtml(label)}</a>`,
    )
    .join('')}</nav>`;
}

function markdownTable(headers, rows) {
  return renderBlocksMd([{ type: 'table', headers, rows }]);
}

function papersMetaLine(paper) {
  const parts = [
    `作者：${formatAuthors(paper.authors)}`,
    paper.organizations?.length ? `机构：${paper.organizations.join('、')}` : '',
    paper.publishedAt ? `发布：${paper.publishedAt}` : '',
    paper.venue ? `来源：${paper.venue}` : '',
  ].filter(Boolean);
  return parts.join(' · ');
}

function deckText(reading) {
  return String(reading.deck || '').replace(/^(核心主张|本篇主线|这项工作改了什么)：/, '');
}

function readerLabel(manifest = {}) {
  const info = manifest.readerInfo || {};
  const details = [info.kind, info.model ? `模型 ${info.model}` : ''].filter(Boolean).join(' · ');
  return `${manifest.reader || 'template'}${details ? `（${details}）` : ''}`;
}

function writeFile(outDir, relative, content) {
  return writeFileAtomic(path.join(outDir, relative), content);
}

/** 图表交付策略：external=独立图片 URL 外链（默认，减小体积）；inline=data URI 内嵌（自包含离线） */
function figureOptionsFromConfig(config) {
  const cfg = config?.site?.figures || {};
  const mode = String(cfg.delivery || 'external').trim().toLowerCase() === 'inline' ? 'inline' : 'external';
  const baseUrl = mode === 'external' ? String(cfg.baseUrl || '').trim().replace(/\/+$/, '') : '';
  return { mode, baseUrl };
}

function htmlDownloadLabel(config) {
  return figureOptionsFromConfig(config).mode === 'inline' ? '下载自包含 HTML' : '下载 HTML';
}

/** 读取已本地化的论文图表（仅取 status='saved' 且文件可读的）；仅 inline 模式生成 data URI */
async function loadPaperFigures(root, data, options = {}) {
  const map = new Map();
  if (!root) return map;
  const inline = options.mode === 'inline';
  for (const paper of data.papersById.values()) {
    const saved = Array.isArray(paper.figures)
      ? paper.figures.filter((fig) => fig && fig.status === 'saved' && fig.savedPath)
      : [];
    if (saved.length === 0) continue;
    const list = [];
    for (const fig of saved) {
      try {
        const buffer = await fs.readFile(path.join(root, fig.savedPath));
        const file = path.basename(fig.savedPath);
        list.push({
          ...fig,
          file,
          buffer,
          ...(inline
            ? { dataUri: `data:${fig.contentType || 'image/png'};base64,${buffer.toString('base64')}` }
            : {}),
        });
      } catch {
        // 图片文件缺失时不渲染这张图（不写坏链接）
      }
    }
    if (list.length > 0) map.set(paper.id, list);
  }
  return map;
}

/* ------------------------------------------------------------------ */
/* 单篇精读                                                             */
/* ------------------------------------------------------------------ */

function singleMarkdown({ paper, reading, config, issueDate, figures = [] }) {
  const meta = READING_MODES.single;
  const seriesLine = reading.seriesId ? ` · 关联串讲 ${reading.seriesId}` : '';
  const lines = [
    `# ${paper.title}`,
    '',
    `> ${meta.name} · ${meta.en}${paper.isFixture ? ' ｜ 演示 fixture · 虚构内容' : ''}${seriesLine}`,
    '',
    `**核心主张：**${deckText(reading)}`,
    '',
    `- 作者：${formatAuthors(paper.authors)}`,
    `- 机构：${paper.organizations?.length ? paper.organizations.join('、') : '未注明'}`,
    `- 发布时间：${paper.publishedAt}`,
    `- 来源：${paper.venue || '未注明'}`,
    `- 方向：${directionNames(config, paper.directionIds)}`,
    `- 任务：${paper.task}`,
    `- 阅读状态：${READING_STATUS[reading.readingStatus]?.label || reading.readingStatus}`,
    `- 原文链接：${paper.links?.paper || '未提供'}`,
    '',
    '---',
    '',
    renderReadingMarkdown(reading, { headingLevel: 2 }),
    ...(figures.length ? ['', renderFiguresMarkdown(figures, { headingLevel: 2, paperId: paper.id, baseUrl: figureOptionsFromConfig(config).baseUrl })] : []),
    '',
    '---',
    '',
    `> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的${figureOptionsFromConfig(config).mode === 'inline' ? '自包含 HTML' : '独立 HTML'} 与适配公众号编辑器的 Markdown。`,
    '',
  ];
  return lines.join('\n');
}

function singlePageHtml({ paper, reading, config, issueDate, relatedSeries, figures = [] }) {
  const root = '../../';
  const meta = READING_MODES.single;
  const figureOptions = figureOptionsFromConfig(config);
  const seriesButtons = relatedSeries
    .map(
      (series) =>
        `<a class="btn" href="../../series/${escapeHtml(series.id)}/">同方向串讲：${escapeHtml(series.title)}</a>`,
    )
    .join('');
  const body = `<main class="article-shell">
${paper.isFixture ? '<div class="fixture-banner"><strong>演示 fixture：</strong>本篇论文、作者、实验数字、引文与外链均为虚构演示内容，仅用于验证阅读协议与页面结构。</div>' : ''}
<header class="article-hero" id="top">
<p class="kicker">${meta.name} · ${meta.en}</p>
<h1>${escapeHtml(paper.title)}</h1>
<p class="deck">${inlineHtml(reading.deck)}</p>
<div class="article-meta">${modeBadge('single')}${paper.isFixture ? fixtureBadge() : ''}${statusBadge(reading.readingStatus)}${paper.directionIds.map((id) => directionBadge(config, id)).join('')}</div>
<p class="article-meta">${escapeHtml(papersMetaLine(paper))}</p>
<div class="btn-row">
<a class="btn btn-primary" href="../../downloads/html/single-${escapeHtml(paper.id)}.html" download="single-${escapeHtml(paper.id)}.html">${escapeHtml(htmlDownloadLabel(config))}</a>
<a class="btn" href="../../downloads/md/single-${escapeHtml(paper.id)}.md" download="single-${escapeHtml(paper.id)}.md">下载公众号 Markdown</a>
<a class="btn" href="../../radar/${escapeHtml(issueDate)}/">返回本期雷达</a>
<a class="btn" href="${escapeHtml(paper.links?.paper || '#')}" target="_blank" rel="noopener noreferrer">原文链接</a>
${paper.links?.code ? `<a class="btn" href="${escapeHtml(paper.links.code)}" target="_blank" rel="noopener noreferrer">代码链接</a>` : ''}
${seriesButtons}
</div>
</header>
<div class="reading-layout">
${renderTocHtml(reading, {
  prefix: paper.id,
  extraLinks: figures.length ? [{ href: `#figures-${paper.id}`, label: '论文图表' }] : [],
})}
<div class="reading-body">
${renderReadingSectionsHtml(reading, { prefix: paper.id, backAnchor: '#top' })}
${renderFiguresHtml(paper.id, figures, figureOptions)}
${renderEvidencePanelHtml(reading, { prefix: paper.id })}
</div>
</div>
</main>`;
  return renderStandaloneDocument({
    title: `${paper.title}｜单篇精读`,
    description: `${paper.task}：${reading.deck}`,
    root,
    active: 'single',
    body,
    config,
    canonicalPath: `single/${paper.id}/`,
  });
}

/* ------------------------------------------------------------------ */
/* 同方向串讲                                                           */
/* ------------------------------------------------------------------ */

const LIB_KIND_LABEL = { paper: '论文细读', topic: '专题 · 速查' };

/** 串讲所属方向：优先 series.directionId，缺失时回落到首篇论文主方向 / 方向列表首项 */
function seriesDirectionId(series, papersById, config) {
  const known = config?.directionById;
  if (series.directionId && (!known || known.has(series.directionId))) return series.directionId;
  const papers = series.paperIds.map((paperId) => papersById.get(paperId)).filter(Boolean);
  const primary = papers.map((paper) => paper.primaryDirection).find((id) => id && (!known || known.has(id)));
  const all = [...new Set(papers.flatMap((paper) => paper.directionIds || []))];
  return primary || all[0] || '';
}

/** 串讲页「同方向延伸阅读 · 学习资料库」区块（仅使用 BASE_CSS 已有类 + 串讲专用小样式） */
function seriesLibrarySection({ dirId, config, library }) {
  if (!dirId || !library || !config) return { html: '', count: 0 };
  const docs = libraryDocsForDirection(library, config, dirId);
  if (!docs.length) return { html: '', count: 0 };
  const dirName = config.directionById?.get?.(dirId)?.name || dirId;
  const archiveHref = `../../${libraryDirectionPath(dirId)}`;
  const featured = docs.slice(0, 8);
  const paperCount = docs.filter((doc) => doc.kind === 'paper').length;
  const topicCount = docs.filter((doc) => doc.kind === 'topic').length;
  const cards = featured
    .map((doc) => {
      const href = `../../library/${doc.track}/${doc.slug}/`;
      const groupBadge = doc.group ? `<span class="badge badge-neutral">${escapeHtml(doc.group)}</span>` : '';
      return `<a class="card series-lib-card" href="${escapeHtml(href)}">
<div class="card-topline"><span class="badge badge-neutral">${escapeHtml(LIB_KIND_LABEL[doc.kind] || doc.kind)}</span>${groupBadge}</div>
<h3>${escapeHtml(doc.title)}</h3>
<p>${escapeHtml(clipText(doc.description || '', 140))}</p>
</a>`;
    })
    .join('\n');
  const kindBreakdown = [paperCount ? `论文细读 ${paperCount} 篇` : '', topicCount ? `专题速查 ${topicCount} 篇` : ''].filter(Boolean).join(' · ');
  const html = `<section class="reading-section" id="library-series">
<h2><span class="sec-num">L</span><span>同方向延伸阅读：学习资料库</span></h2>
<p>「${escapeHtml(dirName)}」方向在<a href="${escapeHtml(archiveHref)}">学习资料库</a>中按内容归档了 ${docs.length} 篇（${kindBreakdown}）。以下列出其中 ${featured.length} 篇，作为本组串讲的背景阅读与方法对照；它们不参与上表的横向比较。</p>
<div class="series-lib-actions"><a class="btn" href="${escapeHtml(archiveHref)}">查看全部 ${docs.length} 篇归档 →</a><a class="btn" href="../../single/?dir=${encodeURIComponent(dirId)}">该方向单篇精读 →</a><a class="btn" href="../../radar/#dir-${escapeHtml(dirId)}">该方向各期雷达 →</a><a class="btn" href="../../series/?dir=${encodeURIComponent(dirId)}">同方向全部串讲 →</a></div>
<div class="series-lib-grid">${cards}</div>
${docs.length > featured.length ? `<a class="series-lib-more" href="${escapeHtml(archiveHref)}">还有 ${docs.length - featured.length} 篇 → 进入「${escapeHtml(dirName)}」资料库归档</a>` : ''}
</section>`;
  return { html, count: docs.length };
}

function seriesMarkdown({ series, papersById, readings, config, figuresByPaper = new Map() }) {
  const figureOptions = figureOptionsFromConfig(config);
  const lines = [
    `# ${series.title}`,
    '',
    `> 同方向串讲 · SERIES${series.papersFixture ? ' ｜ 演示 fixture · 虚构内容' : ''}`,
    '',
    `**共同问题：**${series.sharedProblem}`,
    '',
    `**包含论文（${series.paperIds.length} 篇）：**`,
    '',
  ];
  series.paperIds.forEach((paperId, index) => {
    const paper = papersById.get(paperId);
    lines.push(`${index + 1}. **论文 ${paperLetter(index)}：${paper.title}** — ${paper.task}`);
  });
  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push('## 比较速览');
  lines.push('');
  lines.push(
    markdownTable(
      ['比较维度', ...series.paperIds.map((paperId, index) => `论文 ${paperLetter(index)}｜${papersById.get(paperId).title}`)],
      series.comparisonRows.map((row) => [row.dimension, ...series.paperIds.map((paperId) => row.values[paperId])]),
    ),
  );
  lines.push('');
  lines.push('## 证据边界');
  lines.push('');
  lines.push(series.evidenceBoundary.note);
  lines.push('');
  lines.push(`- 继承箭头：${series.evidenceBoundary.inheritanceEdges.length === 0 ? '不绘制（没有证据支持继承/引用关系）' : series.evidenceBoundary.inheritanceEdges.length + ' 条（均附证据）'}`);
  lines.push('- 排名政策：不排统一榜；不同协议、数据集与预算下的数字不直接横向比较。');
  lines.push('');
  for (let index = 0; index < series.paperIds.length; index += 1) {
    const paperId = series.paperIds[index];
    const paper = papersById.get(paperId);
    const reading = readings[paperId];
    lines.push('---');
    lines.push('');
    lines.push(`## 论文 ${paperLetter(index)}｜${paper.title}`);
    lines.push('');
    lines.push(`> **本篇主线：**${deckText(reading)}`);
    lines.push('');
    lines.push(`- 方向：${directionNames(config, paper.directionIds)}`);
    lines.push(`- 任务：${paper.task}`);
    lines.push(`- 原文链接：${paper.links?.paper || '未提供'}`);
    lines.push('');
    lines.push(renderReadingMarkdown(reading, { headingLevel: 3 }));
    const figures = figuresByPaper.get(paperId) || [];
    if (figures.length) {
      lines.push('');
      lines.push(renderFiguresMarkdown(figures, { headingLevel: 4, paperId, baseUrl: figureOptions.baseUrl }));
    }
  }
  lines.push('---');
  lines.push('');
  lines.push('## 综合判断');
  lines.push('');
  for (const paragraph of series.synthesis) {
    lines.push(paragraph);
    lines.push('');
  }
  if (series.chooseGuide?.length) {
    lines.push('### 按约束选择，而不是按名次选择');
    lines.push('');
    for (const item of series.chooseGuide) lines.push(`- ${item}`);
    lines.push('');
  }
  if (series.openQuestions?.length) {
    lines.push('### 仍待回答的问题');
    lines.push('');
    for (const item of series.openQuestions) lines.push(`- ${item}`);
    lines.push('');
  }
  lines.push('---');
  lines.push('');
  lines.push('> 本文由「研究方向雷达」同方向串讲模式生成：每篇保留完整主线，比较只基于同一问题结构，不画无证据的继承箭头，不排统一榜。');
  lines.push('');
  return lines.join('\n');
}

function seriesRelatedSection({ dirId, dirName, relatedSeries = [], config }) {
  if (!relatedSeries.length) return '';
  const cards = relatedSeries
    .map((other) => {
      const count = other.paperIds?.length || 0;
      return `<article class="card card-pad series-lib-card">
<div class="card-topline"><span class="badge badge-ok">同方向串讲</span>${dirId ? directionBadge(config, dirId) : ''}<span class="badge badge-neutral">${count} 篇工作</span></div>
<h3><a href="../../series/${escapeHtml(other.id)}/">${escapeHtml(other.title)}</a></h3>
<p>${inlineHtml(other.sharedProblem || '')}</p>
<div class="subnav"><a class="pill-link" href="../../series/${escapeHtml(other.id)}/">进入串讲 →</a></div>
</article>`;
    })
    .join('\n');
  return `<section class="reading-section" id="related-series">
<h2><span class="sec-num">↔</span><span>同方向其他串讲</span></h2>
<p>${escapeHtml(dirName || dirId || '同方向')}方向下的其他多篇工作比较：</p>
<div class="paper-grid">${cards}</div>
</section>`;
}

function seriesPageHtml({ series, papersById, readings, config, issueDate, figuresByPaper = new Map(), library = null, relatedSeries = [] }) {
  const root = '../../';
  const figureOptions = figureOptionsFromConfig(config);
  const members = series.paperIds.map((paperId, index) => ({
    paper: papersById.get(paperId),
    reading: readings[paperId],
    letter: paperLetter(index),
  }));
  const dirId = seriesDirectionId(series, papersById, config);
  const dirName = dirId ? config.directionById?.get?.(dirId)?.name || dirId : '';
  const libSection = seriesLibrarySection({ dirId, config, library });
  const relatedSection = seriesRelatedSection({ dirId, dirName, relatedSeries, config });
  const tocItems = [
    ['#comparison-series', '比较速览', '01'],
    ['#boundary-series', '证据边界', '02'],
    ...members.map((member) => [`#paper-${member.paper.id}`, `论文 ${member.letter}｜${member.paper.title}`, member.letter]),
    ['#synthesis-series', '综合判断', '§'],
    ...(libSection.html ? [['#library-series', `同方向延伸阅读 · 学习资料库`, 'L']] : []),
    ...(relatedSection ? [['#related-series', '同方向其他串讲', '↔']] : []),
  ];

  const headerRows = members
    .map(
      (member) =>
        `<th scope="col"><a class="badge badge-neutral" href="#paper-${escapeHtml(member.paper.id)}">论文 ${escapeHtml(member.letter)}</a><div style="margin-top:5px;white-space:normal;min-width:190px">${inlineHtml(member.paper.title)}</div></th>`,
    )
    .join('');
  const bodyRows = series.comparisonRows
    .map(
      (row) =>
        `<tr><td><strong>${inlineHtml(row.dimension)}</strong></td>${series.paperIds
          .map((paperId) => `<td>${inlineHtml(row.values[paperId])}</td>`)
          .join('')}</tr>`,
    )
    .join('');

  const paperBlocks = members
    .map((member, index) => {
      const prefix = `${series.id}-${member.paper.id}`;
      return `<article class="paper-block" id="paper-${escapeHtml(member.paper.id)}">
<div class="paper-block-head">
<span class="paper-index">论文 ${escapeHtml(member.letter)}</span>
<h2>${escapeHtml(member.paper.title)}</h2>
</div>
<div class="card-topline">${modeBadge('series')}${statusBadge(member.reading.readingStatus)}${member.paper.directionIds.map((id) => directionBadge(config, id)).join('')}</div>
<p class="paper-block-lead">${inlineHtml(member.reading.deck)}</p>
<p class="article-meta">${escapeHtml(papersMetaLine(member.paper))}</p>
<div class="subnav"><a class="pill-link" href="../../single/${escapeHtml(member.paper.id)}/">打开单篇精读</a><a class="pill-link" href="../../radar/${escapeHtml(issueDate)}/#paper-${escapeHtml(member.paper.id)}">在雷达中查看</a><a class="pill-link" href="${escapeHtml(member.paper.links?.paper || '#')}" target="_blank" rel="noopener noreferrer">原文链接</a></div>
<div style="height:14px"></div>
${renderFiguresHtml(member.paper.id, figuresByPaper.get(member.paper.id) || [], figureOptions)}
${renderInlineReadingHtml(member.reading, { prefix, backAnchor: `#paper-${member.paper.id}` })}
</article>`;
    })
    .join('\n');

  const synthesisSection = `<section class="reading-section" id="synthesis-series">
<h2><span class="sec-num">§</span><span>综合判断：共同点、差异与选择条件</span></h2>
${series.synthesis.map((text) => `<p>${inlineHtml(text)}</p>`).join('\n')}
${series.chooseGuide?.length ? `<p class="block-title">按约束选择，而不是按名次选择</p><ul>${series.chooseGuide.map((item) => `<li>${inlineHtml(item)}</li>`).join('')}</ul>` : ''}
${series.openQuestions?.length ? `<p class="block-title">仍待回答的问题</p><ul>${series.openQuestions.map((item) => `<li>${inlineHtml(item)}</li>`).join('')}</ul>` : ''}
<div class="callout note"><p class="callout-title">阅读顺序不是排名</p><p class="callout-text">本页按主题组织论文顺序；所有篇目同等覆盖，不设“最佳论文”或统一榜单。</p></div>
</section>`;

  const body = `<main class="article-shell">
${series.papersFixture ? '<div class="fixture-banner"><strong>演示 fixture：</strong>本组串讲中的论文、实验数字、引文与链接均为虚构演示内容，仅用于验证串讲协议与页面结构。</div>' : ''}
<header class="article-hero">
<p class="kicker">${READING_MODES.series.name} · ${READING_MODES.series.en}</p>
<h1>${escapeHtml(series.title)}</h1>
<p class="deck">${inlineHtml(series.sharedProblem)}</p>
<div class="article-meta">${modeBadge('series')}${dirId ? directionBadge(config, dirId) : ''}${series.papersFixture ? fixtureBadge() : ''}<span class="badge badge-neutral">${series.paperIds.length} 篇工作</span><span class="badge badge-neutral">不画无证据继承箭头</span><span class="badge badge-neutral">不排统一榜</span>${libSection.count ? `<span class="badge badge-blue">同方向资料库 ${libSection.count} 篇</span>` : ''}</div>
<div class="btn-row">
<a class="btn btn-primary" href="../../downloads/html/series-${escapeHtml(series.id)}.html" download="series-${escapeHtml(series.id)}.html">${escapeHtml(htmlDownloadLabel(config))}</a>
<a class="btn" href="../../downloads/md/series-${escapeHtml(series.id)}.md" download="series-${escapeHtml(series.id)}.md">下载公众号 Markdown</a>
<a class="btn" href="../../radar/${escapeHtml(issueDate)}/">返回本期雷达</a>
${libSection.count ? `<a class="btn" href="#library-series">同方向延伸阅读 ↓</a>` : ''}
</div>
</header>
<div class="reading-layout">
${customToc(tocItems)}
<div class="reading-body">
<section class="reading-section" id="comparison-series">
<h2><span class="sec-num">01</span><span>比较速览：同一问题下的不同选择</span></h2>
<p>下表按共同问题结构并列比较，不把不同演示协议下的数字当作统一榜单。每篇论文的完整主线见下方，各自都覆盖八项信息底线。</p>
<div class="table-wrap comparison-block"><table class="data-table comparison-table"><thead><tr><th scope="col">比较维度</th>${headerRows}</tr></thead><tbody>${bodyRows}</tbody></table></div>
</section>
<section class="reading-section" id="boundary-series">
<h2><span class="sec-num">02</span><span>证据边界：不造继承箭头，不排统一榜</span></h2>
<div class="evidence-boundary"><strong>为什么没有继承箭头</strong>${inlineHtml(series.evidenceBoundary.note)}</div>
<div class="callout warn"><p class="callout-title">比较协议不同，数字不直接横比</p><p class="callout-text">各论文的指标名称、数据集、预算与演示设定可能不同。表格中的数字只用于说明机制差异，不能据此判定谁更优。继承或引用关系只有在提供明确证据时才允许画出，本页当前证据边数：${series.evidenceBoundary.inheritanceEdges.length}。</p></div>
</section>
${paperBlocks}
${synthesisSection}
${libSection.html}
${relatedSection}
</div>
</div>
</main>`;

  return renderStandaloneDocument({
    title: `${series.title}｜同方向串讲`,
    description: series.sharedProblem,
    root,
    active: 'series',
    body,
    config,
    canonicalPath: `series/${series.id}/`,
  });
}

/* ------------------------------------------------------------------ */
/* 雷达发现                                                             */
/* ------------------------------------------------------------------ */

function radarMarkdown({ view, config, data, figuresByPaper = new Map() }) {
  const issue = view.issue;
  const figureOptions = figureOptionsFromConfig(config);
  const lines = [
    `# ${issue.title}`,
    '',
    `> 雷达发现 · RADAR ｜ ${issue.date}${view.isFixture ? ' ｜ 演示 fixture · 全部内容为虚构' : ''}`,
    '',
    `**本期摘要：**${issue.summary}`,
    '',
    '## 来源状态与候选政策',
    '',
  ];
  for (const run of view.sources) {
    const meta = SOURCE_STATUS[run.status];
    lines.push(
      `- **${run.name}**：${meta.label}${run.status === 'success' ? `（${run.paperCount} 篇候选论文 / ${run.intelCount} 条情报）` : ''}${run.error ? ` — ${run.error}` : ''}${run.note ? ` — ${run.note}` : ''}`,
    );
  }
  lines.push('');
  lines.push(
    `**候选记录：**候选 ${view.manifest.candidatesIn ?? 0} 篇；正式解读 ${view.papers.length} 篇；保留状态 ${view.unresolvedCandidates.length} 篇。候选政策：${view.manifest.candidatePolicy || 'strict'}（给定候选不额外加篇）。窗口：${view.manifest.window?.from || '?'} 至 ${view.manifest.window?.to || issue.date}。`,
  );
  lines.push('');
  lines.push('## Top picks（只表示阅读顺序）');
  lines.push('');
  if (view.topPicks.length > 0) {
    view.topPicks.forEach((paperId, index) => {
      const paper = data.papersById.get(paperId);
      lines.push(`${index + 1}. **${paper.title}**（论文 ${paperId}）`);
    });
  } else {
    lines.push('本期没有 Top picks。');
  }
  lines.push('');
  lines.push(`> ${view.topPicksNote}`);
  lines.push('');

  view.papers.forEach((paper, index) => {
    const reading = view.readings.radar[paper.id];
    lines.push('---');
    lines.push('');
    lines.push(`## 论文 ${paperLetter(index)}｜${paper.title}`);
    lines.push('');
    lines.push(
      `> **雷达解读：**${reading.deck}${view.topPicks.includes(paper.id) ? ` ｜ 建议先读 ${view.topPicks.indexOf(paper.id) + 1}` : ''}`,
    );
    lines.push('');
    lines.push(`- 作者：${formatAuthors(paper.authors)}`);
    lines.push(`- 发布时间：${paper.publishedAt}`);
    lines.push(`- 方向：${directionNames(config, paper.directionIds)}`);
    lines.push(`- 任务：${paper.task}`);
    lines.push(`- 原文链接：${paper.links?.paper || '未提供'}`);
    lines.push('');
    lines.push(renderReadingMarkdown(reading, { headingLevel: 3 }));
    const figures = figuresByPaper.get(paper.id) || [];
    if (figures.length) {
      lines.push('');
      lines.push(renderFiguresMarkdown(figures, { headingLevel: 4, paperId: paper.id, baseUrl: figureOptions.baseUrl }));
    }
  });

  if (view.unresolvedCandidates.length > 0) {
    lines.push('---');
    lines.push('');
    lines.push('## 未完成候选：保留明确状态，不冒充精读');
    lines.push('');
    for (const candidate of view.unresolvedCandidates) {
      const meta = READING_STATUS[candidate.status] || { label: candidate.status };
      lines.push(`### ${candidate.title}`);
      lines.push('');
      lines.push(`- 状态：${meta.label}（${candidate.status}）`);
      lines.push(`- 方向：${directionNames(config, candidate.directionIds)}`);
      lines.push(`- 原文链接：${candidate.links?.paper || '未提供'}`);
      lines.push(`- 原因：${candidate.reason}`);
      lines.push('');
    }
  }

  lines.push('---');
  lines.push('');
  lines.push('## 进展、动态与重大事件');
  lines.push('');
  if (view.intel.length === 0) {
    lines.push('本期没有符合条件的非论文情报。');
    lines.push('');
  }
  for (const kind of INTEL_ORDER) {
    const items = view.intel.filter((item) => item.kind === kind);
    if (items.length === 0) continue;
    lines.push(`### ${INTEL_KIND[kind].label}`);
    lines.push('');
    for (const item of items) {
      const verify = VERIFICATION[item.verification] || { label: item.verification };
      lines.push(`#### ${item.title}`);
      lines.push('');
      lines.push(`- 核实状态：${verify.label} ｜ 方向：${directionNames(config, item.directionIds)} ｜ 发布：${item.publishedAt}`);
      lines.push(`- **发生了什么：**${item.whatHappened}`);
      if (Array.isArray(item.keyPoints) && item.keyPoints.length > 0) {
        for (const point of item.keyPoints) lines.push(`  - ${point}`);
      }
      lines.push(`- **为什么值得关注：**${item.whyItMatters}`);
      if (item.limitations) lines.push(`- **材料边界与不确定点：**${item.limitations}`);
      lines.push(`- **证据与不确定性：**${item.evidenceNote}`);
      for (const source of item.sources) {
        lines.push(`- 来源：[${source.name}](${source.url})${source.publishedAt ? `（${source.publishedAt}）` : ''}`);
      }
      lines.push('');
    }
  }

  lines.push('---');
  lines.push('');
  lines.push('## 运行与版本');
  lines.push('');
  lines.push(`- 生成时间：${issue.generatedAt}`);
  lines.push(`- 阅读模式：radar（每篇默认 背景介绍 → 问题及解决思路 → 方法 → 实验及结果 → 关键消融 → 总结）`);
  lines.push(`- 阅读器：${readerLabel(view.manifest)}`);
  lines.push(`- 所有篇目同等覆盖；Top picks 只表示阅读顺序；每篇论文保留独立总结。`);
  lines.push('');
  return lines.join('\n');
}

function sourceTableHtml(view) {
  const rows = view.sources
    .map((run) => {
      const meta = SOURCE_STATUS[run.status];
      const detail = [run.note, run.error].filter(Boolean).map(escapeHtml).join('；');
      return `<tr><td><strong>${escapeHtml(run.name)}</strong><div class="article-meta"><code>${escapeHtml(run.sourceId)}</code>${run.adapter ? ` · ${escapeHtml(run.adapter)}` : ''}</div></td><td>${statusBadge(run.status, SOURCE_STATUS)}</td><td>${run.paperCount} 篇 / ${run.intelCount} 条</td><td>${detail || '—'}</td></tr>`;
    })
    .join('');
  return `<div class="table-wrap"><table class="data-table"><thead><tr><th scope="col">来源</th><th scope="col">状态</th><th scope="col">返回</th><th scope="col">说明</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

/* ------------------------------------------------------------------ */
/* 进展、动态与重大事件详情页                                            */
/* ------------------------------------------------------------------ */

function describeIntelEnrichment(meta) {
  if (!meta) return '未提供';
  const model = meta.model ? `，模型 ${meta.model}` : '';
  const version = meta.promptVersion ? `，提示词 ${meta.promptVersion}` : '';
  if (meta.status === 'generated') return `LLM 基于原始材料自动摘要（发生了什么 / 关键要点 / 为什么值得关注 / 材料边界）${model}${version}`;
  if (meta.status === 'cached') return `LLM 自动摘要（命中本地缓存，未重复调用模型）${model}${version}`;
  if (meta.status === 'skipped') return `未增强：${meta.reason || '材料不足'}（保留原有模板文案）`;
  return `未增强：${meta.reason || '生成失败'}（保留原有模板文案）`;
}

function describeIntelArticleFetch(meta) {
  if (!meta) return '未提供';
  if (meta.materialSource === 'openreview_metadata') return '未抓取全文（OpenReview 页面需挑战验证，只使用标题、摘要、更新时间等元数据）';
  if (meta.articleFetched) return `成功（提取正文约 ${meta.articleChars || 0} 字符）`;
  return `未成功${meta.articleError ? `：${meta.articleError}` : ''}`;
}

function intelPageHtml({ item, issue, config, relatedIntel = [] }) {
  const root = '../../';
  const kind = INTEL_KIND[item.kind] || { label: item.kind, tone: 'neutral' };
  const verify = VERIFICATION[item.verification] || { label: item.verification, tone: 'neutral' };
  const directions = item.directionIds || [];
  const primaryDirection = item.primaryDirection || directions[0] || '';
  const direction = config.directionById.get(primaryDirection);
  const radarHref = `../../radar/${escapeHtml(issue.date)}/#${escapeHtml(item.id)}`;
  const sourceItems = (item.sources || [])
    .map(
      (source) =>
        `<li><a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.name)}</a><span>${escapeHtml(source.publishedAt || '标注发布时间未提供')}</span><span class="source-kind"><a href="../../sources/health/#source-${escapeHtml(source.sourceId || 'source')}">${escapeHtml(source.sourceId || 'source')} · 来源健康 ↗</a></span></li>`,
    )
    .join('');
  const metaRows = [
    ['条目 ID', `<code>${escapeHtml(item.id)}</code>`],
    ['类型', escapeHtml(kind.label)],
    ['核实状态', escapeHtml(verify.label)],
    ['所属方向', escapeHtml(directions.map((id) => config.directionById.get(id)?.name || id).join(' / ') || '未分类')],
    ...(item.importance
      ? [['重要程度', escapeHtml(`${IMPORTANCE_LABEL[item.importance] || item.importance}（${item.importance}）`)]]
      : []),
    ['标注发布时间', escapeHtml(item.publishedAt || '未提供')],
    ['收录期号', `<a href="../../radar/${escapeHtml(issue.date)}/">${escapeHtml(issue.date)} 期雷达</a>`],
    ...(item.feed?.url
      ? [
          ['原始 Feed', `<a href="${escapeHtml(item.feed.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.feed.url)}</a>`],
          ['Feed 格式', escapeHtml(String(item.feed.format || '未提供').toUpperCase())],
          ...(item.feed.rawPublishedAt ? [['Feed 原始时间', escapeHtml(item.feed.rawPublishedAt)]] : []),
          ...(item.feed.timezone ? [['归档时区', escapeHtml(item.feed.timezone)]] : []),
          ...(item.feed.canonicalUrl
            ? [
                [
                  'Canonical URL',
                  `<a href="${escapeHtml(item.feed.canonicalUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.feed.canonicalUrl)}</a>`,
                ],
              ]
            : []),
        ]
      : []),
    ...(item.openReview
      ? [
          ...(item.openReview.venue ? [['OpenReview 会议/venue', escapeHtml(item.openReview.venue)]] : []),
          ...(item.openReview.updatedAt ? [['OpenReview 记录更新时间', escapeHtml(item.openReview.updatedAt)]] : []),
          ...(item.openReview.keywords?.length ? [['OpenReview 关键词', escapeHtml(item.openReview.keywords.join('、'))]] : []),
          [
            'OpenReview 链接',
            `<a href="${escapeHtml(item.openReview.forumUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.openReview.forumUrl)}</a>`,
          ],
        ]
      : []),
    ...(item.watchlist?.groups?.length
      ? [
          [
            '关注实体/动态词',
            escapeHtml(item.watchlist.groups.map((group) => `${group.label || group.id}：${(group.terms || []).join('、')}`).join('；')),
          ],
        ]
      : []),
    ...(item.classification
      ? [
          ['分类方法', escapeHtml(item.classification.method || '未提供')],
          ['命中关键词', escapeHtml((item.classification.matchedKeywords || []).join('、') || '无（按来源默认方向归档）')],
          [
            '方向得分',
            escapeHtml(
              Object.keys(item.classification.scores || {}).length
                ? JSON.stringify(item.classification.scores)
                : '无',
            ),
          ],
        ]
      : []),
    ...(item.intelEnrichment
      ? [
          ['解读方式', escapeHtml(describeIntelEnrichment(item.intelEnrichment))],
          ['原始页面抓取', escapeHtml(describeIntelArticleFetch(item.intelEnrichment))],
        ]
      : []),
  ]
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)
    .join('');

  const tocItems = [
    ['#intel-what', '发生了什么', '01'],
    ['#intel-why', '为什么值得关注', '02'],
    ['#intel-evidence', '证据与不确定性', '03'],
    ['#intel-meta', '来源与元数据', '04'],
    ...(relatedIntel.length ? [['#intel-related', '本期同方向情报', '05']] : []),
  ];

  const relatedHtml = relatedIntel.length
    ? `<section class="reading-section" id="intel-related">
<h2><span class="sec-num">05</span><span>本期同方向的其他情报</span></h2>
<p>同一方向下本期还收录了以下条目，按本期列表顺序排列，不表示重要程度排名；每条同样逐条标注来源与核实状态。</p>
<ul class="intel-related-list">${relatedIntel
        .map((other) => {
          const otherKind = INTEL_KIND[other.kind] || { label: other.kind, tone: 'neutral' };
          const otherVerify = VERIFICATION[other.verification] || { label: other.verification, tone: 'neutral' };
          return `<li><a href="../${escapeHtml(other.id)}/">${inlineHtml(other.title)}</a><span class="badge badge-${escapeHtml(otherKind.tone)}">${escapeHtml(otherKind.label)}</span><span class="badge badge-${escapeHtml(otherVerify.tone)}">${escapeHtml(otherVerify.label)}</span><span class="intel-related-meta">${escapeHtml(other.publishedAt || '')}</span></li>`;
        })
        .join('')}</ul>
</section>`
    : '';

  const directionLinks = primaryDirection
    ? `<a class="btn" href="../../single/?dir=${escapeHtml(primaryDirection)}">${escapeHtml(direction?.name || primaryDirection)}单篇精读</a><a class="btn" href="../../radar/#dir-${escapeHtml(primaryDirection)}">${escapeHtml(direction?.name || primaryDirection)}各期雷达</a>`
    : '';

  const body = `<main class="article-shell intel-detail" id="top">
${issue.isFixture ? '<div class="fixture-banner"><strong>演示 fixture：</strong>本条情报为虚构演示数据，仅用于验证站点结构、阅读协议与校验链路。</div>' : ''}
<header class="article-hero">
<p class="kicker">进展、动态与重大事件 · INTEL · ${escapeHtml(kind.label)}</p>
<h1>${inlineHtml(item.title)}</h1>
<div class="article-meta"><span class="badge badge-${escapeHtml(kind.tone)}">${escapeHtml(kind.label)}</span><span class="badge badge-${escapeHtml(verify.tone)}">${escapeHtml(verify.label)}</span>${directions.map((id) => directionBadge(config, id)).join('')}<span class="badge badge-neutral">发布 ${escapeHtml(item.publishedAt || '未提供')}</span><span class="badge badge-neutral">收录于 ${escapeHtml(issue.date)} 期</span></div>
<div class="btn-row">
<a class="btn btn-primary" href="${radarHref}">返回 ${escapeHtml(issue.date)} 期雷达</a>
${item.sources?.[0]?.url ? `<a class="btn" href="${escapeHtml(item.sources[0].url)}" target="_blank" rel="noopener noreferrer">打开原始来源</a>` : ''}
<a class="btn" href="../../index.html#home-intel">首页进展与事件</a>
${directionLinks}
</div>
</header>
<div class="reading-layout">
${customToc(tocItems)}
<div class="reading-body intel-detail-body">
<section class="reading-section" id="intel-what">
<h2><span class="sec-num">01</span><span>发生了什么</span></h2>
<p>${inlineHtml(item.whatHappened)}</p>
${Array.isArray(item.keyPoints) && item.keyPoints.length > 0 ? `<div class="intel-keypoints"><p class="intel-keypoints-title">关键要点</p><ul class="intel-points">${item.keyPoints.map((point) => `<li>${inlineHtml(point)}</li>`).join('')}</ul></div>` : ''}
</section>
<section class="reading-section" id="intel-why">
<h2><span class="sec-num">02</span><span>为什么值得关注</span></h2>
<p>${inlineHtml(item.whyItMatters)}</p>
</section>
<section class="reading-section" id="intel-evidence">
<h2><span class="sec-num">03</span><span>证据与不确定性</span></h2>
<p>${inlineHtml(item.evidenceNote)}</p>
${item.limitations ? `<div class="callout warn"><p class="callout-title">材料边界与不确定点</p><p class="callout-text">${inlineHtml(item.limitations)}</p></div>` : ''}
<div class="callout note"><p class="callout-title">核实状态：${escapeHtml(verify.label)}（${escapeHtml(item.verification)}）</p><p class="callout-text">${escapeHtml(VERIFICATION_NOTE[item.verification] || '请以外链原文为准，本条不构成结论。')}</p></div>
</section>
<section class="reading-section" id="intel-meta">
<h2><span class="sec-num">04</span><span>来源与元数据</span></h2>
<p>本条情报的来源、发布时间与归档元数据如下；所有外链均指向原始发布页面，便于自行核对。</p>
<ul class="intel-sources intel-detail-sources">${sourceItems}</ul>
<dl class="intel-meta-grid">${metaRows}</dl>
</section>
${relatedHtml}
<div class="btn-row">
<a class="btn" href="${radarHref}">返回 ${escapeHtml(issue.date)} 期雷达</a>
<a class="btn" href="../../radar/">全部期数</a>
<a class="btn" href="#top">回到篇首</a>
</div>
</div>
</div>
</main>`;

  return renderSiteDocument({
    title: `${item.title}｜${kind.label}`,
    description: item.whatHappened,
    root,
    active: 'radar',
    body,
    config,
    canonicalPath: `intel/${item.id}/`,
    pageType: 'article',
  });
}

function radarPageHtml({ view, config, data, figuresByPaper = new Map() }) {
  const root = '../../';
  const issue = view.issue;
  const figureOptions = figureOptionsFromConfig(config);
  const tocItems = [
    ['#reading-nav', '阅读导航', '→'],
    ['#sources-issue', '来源与候选记录', '01'],
    ['#papers-issue', '本期论文与 Top picks', '02'],
    ...view.papers.map((paper, index) => [`#paper-${paper.id}`, `论文 ${paperLetter(index)}｜${paper.title}`, paperLetter(index)]),
  ];
  if (view.unresolvedCandidates.length > 0) tocItems.push(['#unresolved-issue', '未完成候选', '!']);
  tocItems.push(['#intel-issue', '进展、动态与事件', '03']);

  const directionGroups = [];
  const directionGroupMap = new Map();
  view.papers.forEach((paper, index) => {
    for (const dirId of paper.directionIds || []) {
      if (!directionGroupMap.has(dirId)) {
        const group = { id: dirId, name: config.directionById.get(dirId)?.name || dirId, items: [] };
        directionGroupMap.set(dirId, group);
        directionGroups.push(group);
      }
      directionGroupMap.get(dirId).items.push({ index, id: paper.id, title: paper.title });
    }
  });
  const directionIndexHtml = directionGroups.length
    ? `<div class="direction-index">${directionGroups
        .map(
          (group) =>
            `<div><strong>${escapeHtml(group.name)}</strong>${group.items
              .map(
                (item) =>
                  `<a href="#paper-${escapeHtml(item.id)}" title="${escapeHtml(item.title)}">${pad2(item.index + 1)} ${escapeHtml(shortTitle(item.title))}</a>`,
              )
              .join(' ')}</div>`,
        )
        .join('')}</div>`
    : '<p class="note-line">本期论文未标注方向。</p>';
  const readingNavHtml = `<section class="reading-section" id="reading-nav">
<h2><span class="sec-num">→</span><span>阅读导航：本期怎么读</span></h2>
<ul class="mini-nav">${
    view.papers.length > 0 ? `<li><a href="#paper-${escapeHtml(view.papers[0].id)}">开始逐篇阅读</a></li>` : ''
  }<li><a href="#papers-issue">先看 Top picks</a></li><li><a href="#intel-issue">进展、动态与重大事件</a></li><li><a href="#sources-issue">来源与覆盖边界</a></li></ul>
<p class="note-line">正文默认展开，每篇论文顶部提供段落直达，各节标题右侧可回到篇首；全部 ${view.papers.length} 篇同等覆盖，Top picks 只表示阅读顺序。</p>
${directionIndexHtml}
<p class="note-line">方向只作索引，排列按本期论文顺序，不表示技术继承关系。</p>
</section>`;

  const topPicksList = view.topPicks.length > 0
    ? `<ol class="top-picks">${view.topPicks
        .map((paperId, index) => {
          const paper = data.papersById.get(paperId);
          return `<li><span class="rank">${pad2(index + 1)}</span><a href="#paper-${escapeHtml(paperId)}">${escapeHtml(paper?.title || paperId)}</a></li>`;
        })
        .join('')}</ol>`
    : '<p class="note-line">本期没有正式解读论文，因此没有 Top picks。</p>';

  const paperBlocks = view.papers
    .map((paper, index) => {
      const reading = view.readings.radar[paper.id];
      const pickIndex = view.topPicks.indexOf(paper.id);
      return `<article class="paper-block" id="paper-${escapeHtml(paper.id)}">
<div class="paper-block-head">
<span class="paper-index">论文 ${escapeHtml(paperLetter(index))}</span>
<h2>${escapeHtml(paper.title)}</h2>
${pickIndex >= 0 ? `<span class="badge badge-warn">建议先读 ${pad2(pickIndex + 1)}</span>` : ''}
</div>
<div class="card-topline">${modeBadge('radar')}${statusBadge(reading.readingStatus)}${paper.isFixture ? fixtureBadge() : ''}${paper.directionIds.map((id) => directionBadge(config, id)).join('')}</div>
<p class="paper-block-lead">${inlineHtml(reading.deck)}</p>
<p class="article-meta">${escapeHtml(papersMetaLine(paper))}</p>
<div class="subnav"><a class="pill-link" href="../../single/${escapeHtml(paper.id)}/">打开单篇精读</a><a class="pill-link" href="${escapeHtml(paper.links?.paper || '#')}" target="_blank" rel="noopener noreferrer">原文链接</a>${paper.links?.code ? `<a class="pill-link" href="${escapeHtml(paper.links.code)}" target="_blank" rel="noopener noreferrer">代码链接</a>` : ''}</div>
<nav class="paper-nav" aria-label="本篇段落直达">直达：${reading.sections.map((section) => `<a href="#sec-${escapeHtml(paper.id)}-${escapeHtml(section.id)}">${escapeHtml(section.title.split('：')[0])}</a>`).join('')}</nav>
${renderFiguresHtml(paper.id, figuresByPaper.get(paper.id) || [], figureOptions)}
${renderInlineReadingHtml(reading, { prefix: paper.id, backAnchor: `#paper-${paper.id}` })}
</article>`;
    })
    .join('\n');

  const unresolvedSection = view.unresolvedCandidates.length > 0
    ? `<section class="reading-section" id="unresolved-issue">
<h2><span class="sec-num">!</span><span>未完成候选：保留明确状态，不冒充精读</span></h2>
<p>以下候选在用户给定或本次发现的集合中，但现有材料不足以生成正式阅读稿。它们不计入正式解读、不进入 Top picks，也不额外补篇。</p>
${view.unresolvedCandidates
  .map((candidate) => {
    const meta = READING_STATUS[candidate.status] || { label: candidate.status };
    return `<div class="unresolved-card"><h3>${escapeHtml(candidate.title)}</h3><div class="card-topline"><span class="badge badge-missing">${escapeHtml(meta.label)}</span>${candidate.directionIds.map((id) => directionBadge(config, id)).join('')}</div><p><strong>原因：</strong>${inlineHtml(candidate.reason)}</p><p><strong>来源：</strong>${escapeHtml(candidate.authors?.join('、') || '未注明')} · ${escapeHtml(candidate.publishedAt || '日期未知')} · <a href="${escapeHtml(candidate.links?.paper || '#')}" target="_blank" rel="noopener noreferrer">候选原文</a></p></div>`;
  })
  .join('\n')}
</section>`
    : '';

  const intelGroups = INTEL_ORDER.map((kind) => {
    const items = view.intel.filter((item) => item.kind === kind);
    if (items.length === 0) return '';
    return `<h3 style="font-family:var(--serif);font-size:22px;margin:24px 0 10px">${escapeHtml(INTEL_KIND[kind].label)}</h3><div class="intel-list">${items
      .map((item) => renderIntelCardHtml(item, config, { detailHref: `../../intel/${item.id}/` }))
      .join('')}</div>`;
  }).join('\n');

  const body = `<main class="article-shell">
${fixtureBanner(view)}
<header class="article-hero">
<p class="kicker">${READING_MODES.radar.name} · ${READING_MODES.radar.en}</p>
<h1>${escapeHtml(issue.title)}</h1>
<p class="deck">${inlineHtml(issue.summary)}</p>
<div class="article-meta">${modeBadge('radar')}${view.isFixture ? fixtureBadge() : ''}<span class="badge badge-neutral">候选 ${view.manifest.candidatesIn ?? 0}</span><span class="badge badge-ok">正式解读 ${view.papers.length}</span><span class="badge badge-missing">待处理 ${view.unresolvedCandidates.length}</span><span class="badge badge-neutral">情报 ${view.intel.length}</span></div>
<div class="btn-row">
<a class="btn btn-primary" href="../../downloads/html/radar-${escapeHtml(issue.date)}.html" download="radar-${escapeHtml(issue.date)}.html">${escapeHtml(htmlDownloadLabel(config))}</a>
<a class="btn" href="../../downloads/md/radar-${escapeHtml(issue.date)}.md" download="radar-${escapeHtml(issue.date)}.md">下载公众号 Markdown</a>
<a class="btn" href="../../sources/">来源与运行状态</a>
</div>
</header>
<div class="reading-layout">
${customToc(tocItems)}
<div class="reading-body">
${readingNavHtml}
<section class="reading-section" id="sources-issue">
<h2><span class="sec-num">01</span><span>来源状态与候选记录</span></h2>
<p>来源状态分为“成功 / 失败 / 未配置”，这是本期实际运行记录，不因结果不好看而隐藏。${view.isFixture ? '演示 fixture 中的失败状态为模拟结果，并非真实网络故障。' : ''}</p>
<div class="source-strip">${view.sources.map((run) => renderSourceChipHtml(run)).join('')}</div>
${sourceTableHtml(view)}
<div class="callout note"><p class="callout-title">候选政策：${escapeHtml(view.manifest.candidatePolicy || 'strict')}（给定候选不额外加篇）</p><p class="callout-text">候选 ${view.manifest.candidatesIn ?? 0} 篇；正式解读 ${view.papers.length} 篇；保留明确状态 ${view.unresolvedCandidates.length} 篇。日期窗口：${escapeHtml(view.manifest.window?.from || '?')} 至 ${escapeHtml(view.manifest.window?.to || issue.date)}；全部来源中成功 ${view.sourceSummary.success ?? '—'} 个、失败 ${view.sourceSummary.failed ?? '—'} 个、未配置 ${view.sourceSummary.unconfigured ?? '—'} 个。</p></div>
</section>
<section class="reading-section" id="papers-issue">
<h2><span class="sec-num">02</span><span>本期论文与 Top picks</span></h2>
<p>每篇论文均按“背景介绍 → 问题及解决思路 → 方法 → 实验及结果 → 关键消融 → 总结”展开，关键消融单独成节，每篇都有自己的总结，不由全报告 recap 代替。全部 ${view.papers.length} 篇同等覆盖。</p>
<p class="block-title">Top picks（只表示阅读顺序）</p>
${topPicksList}
<p class="note-line">${escapeHtml(view.topPicksNote)}</p>
</section>
${paperBlocks}
${unresolvedSection}
<section class="reading-section" id="intel-issue">
<h2><span class="sec-num">03</span><span>进展、动态与重大事件</span></h2>
<p>非论文情报统一放在雷达内容区，不新增阅读模式。每条均标注来源、发布时间与核实状态；“多来源交叉”要求至少两个独立来源，“单来源”和“未证实”不会被写成定论。</p>
${intelGroups || '<div class="empty-state">本期没有符合条件的非论文情报。</div>'}
</section>
</div>
</div>
</main>`;

  return renderStandaloneDocument({
    title: `${issue.title}｜雷达发现`,
    description: issue.summary,
    root,
    active: 'radar',
    body,
    config,
    canonicalPath: `radar/${issue.date}/`,
  });
}

/* ------------------------------------------------------------------ */
/* 首页与索引页                                                         */
/* ------------------------------------------------------------------ */

function paperCardHtml({ paper, issueDate, config, root = './' }) {
  return `<article class="card paper-card" data-filter-card data-search-item data-directions="${escapeHtml(paper.directionIds.join(' '))}" data-search="${escapeHtml([paper.title, paper.task, paper.problemSignature, (paper.keywords || []).join(' '), formatAuthors(paper.authors)].join(' ').toLowerCase())}">
<div class="card-topline">${paper.directionIds.map((id) => directionBadge(config, id)).join('')}${statusBadge(paper.readingStatus)}${paper.isFixture ? fixtureBadge() : ''}</div>
<h3><a href="${root}single/${escapeHtml(paper.id)}/">${escapeHtml(paper.title)}</a></h3>
<p>${inlineHtml(paper.task)} · ${inlineHtml(paper.problemSignature)}</p>
<div class="meta-row"><span>${escapeHtml(formatAuthors(paper.authors))}</span><span>${escapeHtml(paper.publishedAt)}</span><span>${escapeHtml(paper.venue || '')}</span></div>
<div class="card-actions"><a class="btn btn-primary" href="${root}single/${escapeHtml(paper.id)}/">进入单篇精读</a><a class="btn" href="${root}radar/${escapeHtml(issueDate)}/#paper-${escapeHtml(paper.id)}">查看雷达解读</a><a class="btn" href="${root}downloads/md/single-${escapeHtml(paper.id)}.md">Markdown</a></div>
</article>`;
}

function homePageHtml({ latest, data, config, library = null }) {
  const root = './';
  const inlineFigures = figureOptionsFromConfig(config).mode === 'inline';
  const formal = latest.papers;
  const stats = [
    ['候选论文', latest.manifest.candidatesIn ?? formal.length],
    ['正式解读', formal.length],
    ['待处理候选', latest.unresolvedCandidates.length],
    ['同方向串讲', latest.series.length],
    ['进展 / 动态 / 事件', latest.intel.length],
    ['成功 / 失败 / 未配置来源', `${latest.sourceSummary.success ?? 0} / ${latest.sourceSummary.failed ?? 0} / ${latest.sourceSummary.unconfigured ?? 0}`],
  ];
  const issuedPaperIds = new Set(data.issues.flatMap((issue) => issue.paperIds || []));
  const issuedSeriesIds = new Set(data.issues.flatMap((issue) => issue.seriesIds || []));
  const singleDocs = [...data.papersById.values()].filter((paper) => issuedPaperIds.has(paper.id) && data.readings.single[paper.id]);
  const seriesDocs = [...data.seriesById.values()].filter(
    (series) =>
      issuedSeriesIds.has(series.id) &&
      series.paperIds.length >= 2 &&
      series.paperIds.every((paperId) => series.readings?.[paperId] && data.papersById.has(paperId)),
  );
  const totalSearchable = 3 + latest.topPicks.length + formal.length + latest.series.length + latest.intel.length;

  // 方向计数与首页「方向筛选」实际会命中的条目保持一致：
  // 本期正式论文卡片 + Top picks + 同方向串讲 + 带方向标签的进展/动态卡片。
  const directionCounts = new Map();
  const countDirs = (ids) => {
    for (const dirId of new Set(ids || [])) directionCounts.set(dirId, (directionCounts.get(dirId) || 0) + 1);
  };
  for (const paper of formal) countDirs(paper.directionIds);
  for (const paperId of latest.topPicks) countDirs(data.papersById.get(paperId)?.directionIds);
  for (const series of latest.series) {
    countDirs([
      ...(series.directionId ? [series.directionId] : []),
      ...(series.paperIds || []).flatMap((paperId) => data.papersById.get(paperId)?.directionIds || []),
    ]);
  }
  for (const item of latest.intel) countDirs(item.directionIds);
  const directionItems = (config.directions || [])
    .filter((direction) => (directionCounts.get(direction.id) || 0) > 0)
    .map((direction) => ({
      id: direction.id,
      name: direction.name,
      short: direction.short || '',
      desc: direction.description || '',
      count: directionCounts.get(direction.id) || 0,
      icon: directionIcon(direction.id),
    }));

  const issueLinks = [
    dirItem({ href: '#home-overview', icon: '🧭', title: '本期导览', en: 'Overview', count: latest.date }),
    dirItem({ href: '#home-modes', icon: '🚪', title: '三个内容入口', en: 'Modes', count: '3' }),
    dirItem({ href: '#home-picks', icon: '⭐', title: '本期 Top picks', en: 'Picks', count: latest.topPicks.length }),
    dirItem({ href: '#home-papers', icon: '📚', title: '本期论文', en: 'Papers', count: formal.length }),
    ...(latest.series.length > 0 ? [dirItem({ href: '#home-series', icon: '🧵', title: '本期串讲', en: 'Threads', count: latest.series.length })] : []),
    dirItem({ href: '#home-intel', icon: '📰', title: '进展与事件', en: 'Intel', desc: '进展、动态与重大事件', count: latest.intel.length }),
    dirItem({ href: '#home-downloads', icon: '⬇️', title: '下载与归档', en: 'Download' }),
    dirItem({ href: '#home-protocol', icon: '📐', title: '阅读协议', en: 'Protocol', desc: '模式变展开，不变底线' }),
  ].join('\n');
  const topicLinks = directionItems
    .map((direction) =>
      dirItem({
        href: '#home-papers',
        icon: direction.icon,
        title: direction.name,
        en: direction.short && direction.short !== direction.name ? direction.short : '',
        desc: direction.desc,
        count: direction.count,
        attrs: `data-topic-filter="${escapeHtml(direction.id)}" data-topic-name="${escapeHtml(direction.name)}" aria-controls="home-content"`,
      }),
    )
    .join('\n');
  const toolLinks = [
    ...(library
      ? [
          dirItem({
            href: './library/',
            icon: '📚',
            title: '学习资料库',
            en: 'Library',
            desc: 'VLA / WAM 调研与速查（独立长期阅读区）',
            count: library.docs.length,
          }),
        ]
      : []),
    dirItem({ href: './sources/', icon: '🛠', title: '来源与运行状态', en: 'Sources', desc: '来源状态、候选记录与校验' }),
  ].join('\n');
  const sidebarHtml = `<aside class="sidebar">
<div class="directory-heading"><h2>阅读目录</h2><span>EXPLORE</span></div>
<nav class="directory-links" aria-label="站点阅读目录">
<p class="directory-divider">本期导览 · This Issue</p>
${issueLinks}
${topicLinks ? `<p class="directory-divider">研究方向 · Topics</p>\n${topicLinks}` : ''}
<p class="directory-divider">工具 · Tools</p>
${toolLinks}
</nav>
<div class="sidebar-note"><b>少一些堆积，多一些理解。</b><br>从研究雷达到专题精读，让每一次阅读留下线索。<p>每日 08:17（北京时间）自动更新 · 全部篇目同等覆盖</p></div>
</aside>`;

  const topPicksSection = latest.topPicks.length
    ? `<ol class="top-picks">${latest.topPicks
        .map((paperId, index) => {
          const paper = data.papersById.get(paperId);
          const title = paper?.title || paperId;
          return `<li data-search-item data-directions="${escapeHtml((paper?.directionIds || []).join(' '))}" data-search="${escapeHtml([title, paper?.task || '', paperId].join(' ').toLowerCase())}"><span class="rank">${pad2(index + 1)}</span><a href="./radar/${escapeHtml(latest.date)}/#paper-${escapeHtml(paperId)}">${escapeHtml(title)}</a></li>`;
        })
        .join('')}</ol>
<p class="note-line">${escapeHtml(latest.topPicksNote)}</p>`
    : '<p class="note-line">本期没有正式解读论文。</p>';

  const modeCards = `<div class="mode-grid">
<a class="mode-card" href="./radar/" data-search-item data-search="${escapeHtml(`雷达发现 radar 主动发现 整理候选 研究进展 动态 重大事件 来源状态 ${data.issues.length} 期 ${latest.manifest.candidatesIn ?? 0} 篇候选`).toLowerCase()}"><span class="mode-eyebrow">RADAR · 雷达发现</span><h3>主动发现 / 整理候选</h3><p>每篇按“背景介绍 → 问题及解决思路 → 方法 → 实验及结果 → 关键消融 → 总结”讲通；研究进展、动态与重大事件统一在本期雷达里，逐条标注来源与核实状态。</p><span class="mode-foot"><span>${data.issues.length} 期 · 本期 ${latest.manifest.candidatesIn ?? 0} 篇候选</span><span>进入 →</span></span></a>
<a class="mode-card" href="./series/" data-search-item data-search="${escapeHtml(`同方向串讲 series 同一问题 多篇比较 演进 竞争 互补 约束 ${latest.series.length} 组串讲 ${seriesDocs.length} 组`).toLowerCase()}"><span class="mode-eyebrow">SERIES · 同方向串讲</span><h3>同一问题下的多篇比较</h3><p>每篇保留完整主线，再加演进、竞争、互补或不同约束的比较；共同问题下的并行方案也可比较，没有证据不画继承箭头，不同协议不排统一榜。</p><span class="mode-foot"><span>${latest.series.length} 组串讲</span><span>进入 →</span></span></a>
<a class="mode-card" href="./single/" data-search-item data-search="${escapeHtml(`单篇精读 single 一篇论文 完整理解 贯穿例子 公式白话 ${formal.length} 篇 完整精读 ${singleDocs.length} 篇`).toLowerCase()}"><span class="mode-eyebrow">SINGLE · 单篇精读</span><h3>一篇论文的完整理解</h3><p>结构化记录与原创教学融合：具体输入输出、贯穿例子、逐步操作、公式白话与带条件总结；不设默认字数配额，不冒充李沐本人或编造其评价。</p><span class="mode-foot"><span>${formal.length} 篇完整精读</span><span>进入 →</span></span></a>
</div>`;

  const paperCards = formal.map((paper) => paperCardHtml({ paper, issueDate: latest.date, config })).join('\n');

  const intelSection = latest.intel.length > 0
    ? `<div class="intel-list">${latest.intel.map((item) => renderIntelCardHtml(item, config, { detailHref: `./intel/${item.id}/` })).join('')}</div>`
    : '<div class="empty-state">本期没有符合条件的非论文情报。</div>';

  const seriesQuick = latest.series.length > 0
    ? `<div class="paper-grid">${latest.series
        .map(
          (series) => {
            const dirs = [...new Set([...(series.directionId ? [series.directionId] : []), ...(series.paperIds || []).flatMap((paperId) => data.papersById.get(paperId)?.directionIds || [])])];
            return `<article class="card paper-card" data-search-item data-directions="${escapeHtml(dirs.join(' '))}" data-search="${escapeHtml([series.title, series.sharedProblem, '同方向串讲'].join(' ').toLowerCase())}"><div class="card-topline"><span class="badge badge-ok">同方向串讲</span>${dirs.map((id) => directionBadge(config, id)).join('')}<span class="badge badge-neutral">${series.paperIds.length} 篇工作</span><span class="badge badge-neutral">不排统一榜</span></div><h3><a href="./series/${escapeHtml(series.id)}/">${escapeHtml(series.title)}</a></h3><p>${inlineHtml(series.sharedProblem)}</p><div class="card-actions"><a class="btn" href="./series/${escapeHtml(series.id)}/">进入串讲</a></div></article>`;
          },
        )
        .join('')}</div>`
    : '';

  const body = `<div class="home-layout">
${sidebarHtml}
<div class="home-main" data-site-search>
<section class="hero" id="home-overview">
<p class="kicker">DAILY RESEARCH RADAR · ${escapeHtml(latest.date)}</p>
<h1 class="page-title">${escapeHtml(config.site.name)}</h1>
<p class="page-lead">${escapeHtml(config.site.description)}</p>
<div class="btn-row"><a class="btn btn-primary" href="./radar/${escapeHtml(latest.date)}/">阅读本期雷达</a><a class="btn" href="./sources/">来源与运行状态</a><a class="btn" href="./downloads/md/radar-${escapeHtml(latest.date)}.md">本期 Markdown</a></div>
<ul class="hero-stats">${stats.map(([label, value]) => `<li><strong>${escapeHtml(value)}</strong>${escapeHtml(label)}</li>`).join('')}</ul>
</section>
${fixtureBanner(latest)}
<div class="search-panel">
<div class="search-box">
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>
<input type="search" data-site-input placeholder="搜索本期论文、串讲、情报或关键词…" aria-label="站内搜索">
<button type="button" class="clear-search" data-site-clear hidden>清除</button>
</div>
<p class="search-meta" data-site-status data-default-text="本期共 ${totalSearchable} 条可搜索内容：支持论文标题、任务、方向、关键词，以及串讲与情报正文。">本期共 ${totalSearchable} 条可搜索内容：支持论文标题、任务、方向、关键词，以及串讲与情报正文。</p>
</div>
<div class="topic-filter-bar" data-topic-bar hidden>
<span class="topic-filter-label">正在查看方向</span>
<strong data-topic-name></strong>
<span class="topic-filter-count" data-topic-count></span>
<a class="btn" data-topic-single href="./single/">该方向单篇精读 →</a>
<a class="btn" data-topic-radar href="./radar/">该方向各期雷达 →</a>
<a class="btn" data-topic-library data-library-topics="${escapeHtml(library ? libraryDirectionCatalog(library, config).map((entry) => entry.id).join(' ') : '')}" href="./library/" hidden>该方向学习资料库 →</a>
<button type="button" class="clear-search" data-topic-clear>查看全部</button>
</div>
<div class="home-content" id="home-content">
<section class="content-section" id="home-modes" data-search-section data-topic-hide>
<div class="section-heading"><h2>仅三个内容入口</h2><p>首页只做导览，不新增第四种阅读模式；动态与事件收在雷达里</p></div>
${modeCards}
</section>
<details class="fold-section" id="home-picks" open data-search-section>
<summary><h2 class="fold-heading">本期 Top picks</h2><span class="fold-sub">只表示建议阅读顺序，全部 ${formal.length} 篇同等覆盖</span><span class="fold-chevron" aria-hidden="true"></span></summary>
<div class="fold-body">
${topPicksSection}
</div>
</details>
<section class="content-section" id="home-papers" data-search-section>
<div class="section-heading"><h2>本期论文</h2><p>${escapeHtml(latest.date)} · 候选 ${latest.manifest.candidatesIn ?? 0} 篇 / 正式解读 ${formal.length} 篇</p></div>
<div class="paper-grid">${paperCards || '<div class="empty-state">本期没有正式解读论文。</div>'}</div>
</section>
${latest.series.length > 0 ? `<details class="fold-section" id="home-series" open data-search-section>
<summary><h2 class="fold-heading">本期串讲</h2><span class="fold-sub">共同问题下的多篇工作比较</span><span class="fold-chevron" aria-hidden="true"></span></summary>
<div class="fold-body">
${seriesQuick}
</div>
</details>` : ''}
<details class="fold-section" id="home-intel" open data-search-section>
<summary><h2 class="fold-heading">进展、动态与重大事件</h2><span class="fold-sub">统一收在雷达内容区，逐条标注来源与核实状态</span><span class="fold-chevron" aria-hidden="true"></span></summary>
<div class="fold-body">
${intelSection}
</div>
</details>
<section class="content-section" id="home-downloads">
<div class="section-heading"><h2>下载与归档</h2><p>${inlineFigures ? '自包含 HTML 可断网长期阅读；Markdown 适配公众号编辑器' : 'HTML 可长期保存（论文图表以独立文件外链，按需加载）；Markdown 适配公众号编辑器'}</p></div>
<div class="download-grid">
<div class="card download-card"><h3>本期雷达</h3><p>完整覆盖本期全部正式论文、未完成候选与情报，附带来源状态和候选记录。</p><div class="card-actions"><a class="btn btn-primary" href="./downloads/html/radar-${escapeHtml(latest.date)}.html" download>${inlineFigures ? '自包含 HTML' : 'HTML'}</a><a class="btn" href="./downloads/md/radar-${escapeHtml(latest.date)}.md" download>公众号 Markdown</a></div></div>
<div class="card download-card"><h3>单篇与串讲</h3><p>每篇单篇精读和每组同方向串讲都各有独立 HTML 与 Markdown 下载入口，版本与站点一致。</p><div class="card-actions"><a class="btn" href="./single/">浏览单篇精读</a><a class="btn" href="./series/">浏览同方向串讲</a></div></div>
</div>
</section>
<details class="fold-section protocol-card" id="home-protocol">
<summary><h2 class="fold-heading">阅读协议：模式变展开，不变底线</h2><span class="fold-sub">所有正式解读统一覆盖八项信息底线</span><span class="fold-chevron" aria-hidden="true"></span></summary>
<div class="fold-body">
<p>所有正式解读统一覆盖八项信息底线：背景 → 方向/任务 → 问题与前作缺口 → 解决思路 → 具体方法 → 主结果 → 消融/分析结论 → 带条件总结。</p>
<p>导航卡可以短，正文必须能独立读懂。所有篇目同等覆盖，Top picks 只表示阅读顺序。观察与推测、训练与推理、实测与建议验证分别交代。材料缺失 / 未报告 / 不适用严格区分，不冒充完整精读。</p>
</div>
</details>
</div>
<div class="empty-state search-empty" data-site-empty hidden>没有找到相关内容，试试更短的关键词，或点击搜索框右侧的“清除”恢复全部内容。</div>
</div>
</div>`;

  return renderSiteDocument({
    title: '首页',
    description: config.site.description,
    root,
    active: '',
    body,
    config,
    canonicalPath: '',
  });
}

function radarIndexHtml({ data, config, library = null }) {
  const root = '../';
  const issueEntries = data.issues.map((issue) => ({ issue, view: buildIssueView(data, issue) }));
  const cards = issueEntries
    .map(({ issue, view }) => `<article class="card paper-card">
<div class="card-topline">${view.isFixture ? fixtureBadge() : ''}<span class="badge badge-neutral">${escapeHtml(issue.date)}</span><span class="badge badge-ok">正式解读 ${view.papers.length}</span>${view.unresolvedCandidates.length ? `<span class="badge badge-missing">待处理 ${view.unresolvedCandidates.length}</span>` : ''}<span class="badge badge-neutral">情报 ${view.intel.length}</span></div>
<h3><a href="./${escapeHtml(issue.date)}/">${escapeHtml(issue.title)}</a></h3>
<p>${inlineHtml(issue.summary)}</p>
<div class="card-actions"><a class="btn btn-primary" href="./${escapeHtml(issue.date)}/">阅读本期雷达</a><a class="btn" href="../downloads/md/radar-${escapeHtml(issue.date)}.md">公众号 Markdown</a></div>
</article>`)
    .join('\n');

  // 按方向分组各期雷达：一个方向 → 出现过该方向论文或情报的各期（含该期该方向论文/情报直达）
  const directionFolders = (config.directions || [])
    .map((direction) => {
      const entries = issueEntries
        .map(({ issue, view }) => {
          const papers = view.papers
            .map((paper, index) => ({ paper, index }))
            .filter(({ paper }) => (paper.directionIds || []).includes(direction.id));
          const intelCount = (view.intel || []).filter((item) => (item.directionIds || []).includes(direction.id)).length;
          if (!papers.length && !intelCount) return null;
          return { date: issue.date, title: issue.title, papers, intelCount };
        })
        .filter(Boolean);
      const libDocs = library ? libraryDocsForDirection(library, config, direction.id) : [];
      if (entries.length === 0 && libDocs.length === 0) return null;
      const libHref = `../${libraryDirectionPath(direction.id)}`;
      const issueCount = entries.length;
      const paperCount = entries.reduce((sum, entry) => sum + entry.papers.length, 0);
      const intelCount = entries.reduce((sum, entry) => sum + entry.intelCount, 0);
      const issueLinks = entries
        .map((entry) => {
          const links = [
            ...entry.papers.map(
              ({ paper, index }) =>
                `<a href="./${escapeHtml(entry.date)}/#paper-${escapeHtml(paper.id)}" title="${escapeHtml(paper.title)}">${pad2(index + 1)} ${escapeHtml(shortTitle(paper.title, 16))}</a>`,
            ),
            ...(entry.intelCount
              ? [`<a href="./${escapeHtml(entry.date)}/#intel-issue" title="本期该方向的进展、动态与事件">📰 情报 ${entry.intelCount} 条</a>`]
              : []),
          ].join('');
          return `<li><a class="issue-date" href="./${escapeHtml(entry.date)}/" title="${escapeHtml(entry.title)}">${escapeHtml(entry.date)} 期</a><span class="issue-paper-links">${links}</span></li>`;
        })
        .join('\n');
      const folderActions = `<span class="folder-actions"><a class="btn" href="../single/?dir=${encodeURIComponent(direction.id)}">该方向单篇精读 →</a>${libDocs.length ? `<a class="btn" href="${escapeHtml(libHref)}">该方向学习资料库 →</a>` : ''}</span>`;
      const emptyHint = libDocs.length ? '本期归档中暂无该方向论文，可先阅读同方向学习资料库。' : '本期归档中暂无该方向内容。';
      const folderIssues = issueLinks
        ? `<ul class="issue-links">\n${issueLinks}\n</ul>`
        : `<p class="note-line">${emptyHint}</p>`;
      const metaParts = [`${issueCount} 期`, `${paperCount} 篇`];
      if (intelCount) metaParts.push(`情报 ${intelCount} 条`);
      if (libDocs.length) metaParts.push(`资料库 ${libDocs.length} 篇`);
      return `<article class="card direction-folder" id="dir-${escapeHtml(direction.id)}">
<div class="folder-head"><span class="dir-icon" aria-hidden="true">${directionIcon(direction.id)}</span><div><h3>${escapeHtml(direction.name)}<small>${metaParts.join(' · ')}</small></h3><p>${escapeHtml(direction.description || '')}</p></div>${folderActions}</div>
${folderIssues}
${libDocs.length ? renderLibraryFolderHtml(library, direction.id, config) : ''}
</article>`;
    })
    .filter(Boolean);
  const directionSection = directionFolders.length
    ? `<section class="content-section" id="radar-by-direction">
<div class="section-heading"><h2>按方向浏览 · 各期雷达</h2><p>${directionFolders.length} 个方向 · ${data.issues.length} 期</p></div>
<p class="note-line">期数增多后可按方向查找：下面按方向列出出现过该方向论文的各期，点击论文直达该期对应段落；同一个方向可在同一期出现多篇，各篇同等覆盖。</p>
<div class="direction-folders">
${directionFolders.join('\n')}
</div>
</section>`
    : '';

  const quickNav = `<ul class="mini-nav"><li><a href="#issues-chronicle">按时间看全部 ${data.issues.length} 期</a></li>${directionSection ? '<li><a href="#radar-by-direction">按方向浏览各期雷达</a></li>' : ''}</ul>`;

  const body = `<main class="page-main"><div class="container">
<section class="archive-hero">
<p class="kicker">RADAR · 雷达发现</p>
<h1 class="page-title">每日雷达归档</h1>
<p class="page-lead">主动发现，或整理给定候选集合。每期记录来源成功/失败/未配置状态；给定候选不额外加篇；证据不足保留明确状态，不冒充完整精读。</p>
</section>
${quickNav}
${data.retention?.droppedIssues > 0 ? `<p class="note-line">站点按体积保留策略只展示最近 ${data.retention.maxIssues} 期（当前最早 ${escapeHtml(data.retention.oldestKept || '')}），更早的 ${data.retention.droppedIssues} 期已从站点下线；历史内容仍保存在仓库 content/ 中。</p>` : ''}
<section class="content-section" id="issues-chronicle">
<div class="section-heading"><h2>按时间 · 全部期数</h2><p>最近在前 · 共 ${data.issues.length} 期</p></div>
<div class="paper-grid">${cards || '<div class="empty-state">还没有雷达期数。</div>'}</div>
</section>
${directionSection}
</div></main>`;
  return renderSiteDocument({
    title: '雷达发现',
    description: '每日研究方向雷达归档：论文雷达解读、进展、动态与重大事件，附来源状态。',
    root,
    active: 'radar',
    body,
    config,
    canonicalPath: 'radar/',
  });
}

function singleIndexHtml({ data, config, paperIssueDate, paperSeries, library = null }) {
  const root = '../';
  const papers = [...data.papersById.values()]
    .filter((paper) => data.readings.single[paper.id] && paperIssueDate.has(paper.id))
    .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)) || naturalCompare(a.id, b.id));
  const presentDirections = [...new Set(papers.flatMap((paper) => paper.directionIds))];
  const libraryCatalog = library ? libraryDirectionCatalog(library, config) : [];
  const chipDirections = [...new Set([...presentDirections, ...libraryCatalog.map((entry) => entry.id)])];
  const chips = chipDirections
    .map((id) => {
      const name = config.directionById.get(id)?.name || id;
      return `<button type="button" class="filter-chip" data-filter-chip="${escapeHtml(id)}" aria-pressed="false">${escapeHtml(name)}</button>`;
    })
    .join('');
  const embedHtml = library ? renderLibraryEmbedHtml(library, config) : '';
  const embeddedKeys = new Set();
  for (const track of library?.tracks || []) {
    if (!libraryCatalog.some((entry) => entry.id === track.id)) continue;
    for (const doc of track.docs) {
      if (doc.kind !== 'overview') embeddedKeys.add(doc.key);
    }
  }
  const embedCount = embeddedKeys.size;
  const totalCards = papers.length + embedCount;
  const cards = papers
    .map((paper) => {
      const issueDate = paperIssueDate.get(paper.id) || data.issues[0].date;
      const seriesLinks = (paperSeries.get(paper.id) || [])
        .map((series) => `<a class="pill-link" href="./../series/${escapeHtml(series.id)}/">串讲：${escapeHtml(series.title)}</a>`)
        .join('');
      const card = paperCardHtml({ paper, issueDate, config, root: '../' });
      return seriesLinks ? card.replace('</article>', `<div class="subnav">${seriesLinks}</div>\n</article>`) : card;
    })
    .join('\n');
  const body = `<main class="page-main"><div class="container">
<section class="archive-hero">
<p class="kicker">SINGLE · 单篇精读</p>
<h1 class="page-title">单篇精读</h1>
<p class="page-lead">一篇论文的完整理解：结构化记录与原创教学融合，给出具体输入输出、贯穿例子、逐步操作、公式白话、关键论证与带条件的实验判断。不设默认字数配额，不冒充李沐本人或编造其评价。</p>
</section>
<div data-filter-scope>
<div class="filter-bar">
<input class="search-input" type="search" data-filter-input placeholder="搜索标题、任务、问题签名或关键词${embedHtml ? '（含同方向资料库篇目）' : ''}" aria-label="搜索单篇精读">
<button type="button" class="filter-chip is-active" data-filter-chip="all" aria-pressed="true">全部方向</button>
${chips}
<button type="button" class="clear-search" data-filter-clear hidden>清除</button>
<span class="filter-count"><span data-filter-count>${totalCards}</span> / ${totalCards} 篇</span>
</div>
<div class="paper-grid">${cards || '<div class="empty-state">还没有单篇精读。</div>'}</div>
${embedHtml}
<div class="empty-state" data-empty hidden>没有匹配的论文，试试清空搜索词或切换方向。</div>
</div>
</div></main>`;
  return renderSiteDocument({
    title: '单篇精读',
    description: '一篇论文的完整理解：八项信息底线、贯穿例子、公式白话与条件化总结。',
    root,
    active: 'single',
    body,
    config,
    canonicalPath: 'single/',
  });
}

function seriesIndexHtml({ data, config, library = null }) {
  const root = '../';
  const issuedSeriesIds = new Set(data.issues.flatMap((issue) => issue.seriesIds || []));
  const allSeries = [...data.seriesById.values()]
    .filter((series) => issuedSeriesIds.has(series.id) && series.paperIds.every((paperId) => data.papersById.has(paperId) && series.readings?.[paperId]))
    .sort((a, b) => naturalCompare(a.id, b.id));
  const catalog = library ? libraryDirectionCatalog(library, config) : [];
  const libCountFor = (directionId) => (library ? libraryDocsForDirection(library, config, directionId).length : 0);
  const seriesDirsOf = (series) => {
    const papers = series.paperIds.map((paperId) => data.papersById.get(paperId));
    const dirId = seriesDirectionId(series, data.papersById, config);
    return [...new Set([...(dirId ? [dirId] : []), ...papers.flatMap((paper) => paper.directionIds)])];
  };
  const presentDirections = [...new Set(allSeries.flatMap((series) => seriesDirsOf(series)))];
  const chipDirections = [...new Set([...presentDirections, ...catalog.map((entry) => entry.id)])];
  const chips = chipDirections
    .map((id) => {
      const name = config.directionById.get(id)?.name || id;
      return `<button type="button" class="filter-chip" data-filter-chip="${escapeHtml(id)}" aria-pressed="false">${escapeHtml(name)}</button>`;
    })
    .join('');
  const cards = allSeries
    .map((series) => {
      const papers = series.paperIds.map((id) => data.papersById.get(id));
      const dirs = seriesDirsOf(series);
      const dirId = seriesDirectionId(series, data.papersById, config);
      const libCount = dirId ? libCountFor(dirId) : 0;
      const firstIssue = data.issues.find((issue) => issue.seriesIds.includes(series.id));
      return `<article class="card paper-card" data-filter-card data-search-item data-directions="${escapeHtml(dirs.join(' '))}" data-search="${escapeHtml([series.title, series.sharedProblem, ...papers.map((paper) => paper.title)].join(' ').toLowerCase())}">
<div class="card-topline"><span class="badge badge-ok">同方向串讲</span>${dirs.map((id) => directionBadge(config, id)).join('')}<span class="badge badge-neutral">${papers.length} 篇工作</span>${libCount ? `<span class="badge badge-blue">同方向资料库 ${libCount} 篇</span>` : ''}${papers.some((paper) => paper.isFixture) ? fixtureBadge() : ''}</div>
<h3><a href="./${escapeHtml(series.id)}/">${escapeHtml(series.title)}</a></h3>
<p>${inlineHtml(series.sharedProblem)}</p>
<p class="meta-row">${papers.map((paper) => escapeHtml(paper.title)).join(' ｜ ')}</p>
<div class="card-actions"><a class="btn btn-primary" href="./${escapeHtml(series.id)}/">进入串讲</a>${firstIssue ? `<a class="btn" href="../radar/${escapeHtml(firstIssue.date)}/">本期雷达</a>` : ''}${libCount ? `<a class="btn" href="../${escapeHtml(libraryDirectionPath(dirId))}">同方向资料库</a>` : ''}<a class="btn" href="../downloads/md/series-${escapeHtml(series.id)}.md">Markdown</a></div>
</article>`;
    })
    .join('\n');
  const body = `<main class="page-main"><div class="container">
<section class="archive-hero">
<p class="kicker">SERIES · 同方向串讲</p>
<h1 class="page-title">同方向串讲</h1>
<p class="page-lead">同一任务/方向下的多篇工作：每篇保留完整主线，再补充演进、竞争、互补或不同约束的比较。不局限于同一作者、产品或代际系列；没有证据不画继承箭头，不同比较协议不排统一榜，共同问题下的并行方案可以并列比较。</p>
</section>
<div data-filter-scope>
<div class="filter-bar">
<input class="search-input" type="search" data-filter-input placeholder="搜索串讲标题、共同问题或论文" aria-label="搜索同方向串讲">
<button type="button" class="filter-chip is-active" data-filter-chip="all" aria-pressed="true">全部方向</button>
${chips}
<button type="button" class="clear-search" data-filter-clear hidden>清除</button>
<span class="filter-count"><span data-filter-count>${allSeries.length}</span> / ${allSeries.length} 组</span>
</div>
<div class="paper-grid">${cards || '<div class="empty-state">还没有同方向串讲。</div>'}</div>
<div class="empty-state" data-empty hidden>没有匹配的串讲，试试清空搜索词或切换方向；该方向暂无串讲时可先查看同方向学习资料库。</div>
</div>
</div></main>`;
  return renderSiteDocument({
    title: '同方向串讲',
    description: '同一任务/方向下多篇工作的完整主线与条件化比较。',
    root,
    active: 'series',
    body,
    config,
    canonicalPath: 'series/',
  });
}

/** 汇总近 N 期各来源运行记录，得出健康状态（最近状态、最近成功、连续失败、成功/失败/未配置次数、累计条目） */
export function buildSourceHealth({ data, windowIssues = 14 }) {
  const issues = data.issues.slice(0, windowIssues);
  const map = new Map();
  for (const issue of issues) {
    for (const run of issue.sources || []) {
      const key = run.sourceId || run.name;
      let entry = map.get(key);
      if (!entry) {
        entry = {
          sourceId: key,
          name: run.name || key,
          kind: run.kind || '',
          adapter: run.adapter || '',
          attempts: 0,
          successes: 0,
          failures: 0,
          unconfigured: 0,
          totalIntel: 0,
          totalPapers: 0,
          lastDate: issue.date,
          lastStatus: run.status,
          lastSuccessDate: '',
          lastError: '',
          lastErrorDate: '',
          recent: [],
        };
        map.set(key, entry);
      }
      entry.attempts += 1;
      if (run.status === 'success') {
        entry.successes += 1;
        if (!entry.lastSuccessDate) entry.lastSuccessDate = issue.date;
      } else if (run.status === 'unconfigured') {
        entry.unconfigured += 1;
      } else {
        entry.failures += 1;
        if (!entry.lastError) {
          entry.lastError = run.error || '未知错误';
          entry.lastErrorDate = issue.date;
        }
      }
      entry.totalIntel += run.intelCount || 0;
      entry.totalPapers += run.paperCount || 0;
      entry.recent.push({
        date: issue.date,
        status: run.status,
        intelCount: run.intelCount || 0,
        paperCount: run.paperCount || 0,
        error: run.error || '',
      });
    }
  }
  return [...map.values()]
    .map((entry) => {
      let consecutiveFailures = 0;
      for (const item of entry.recent) {
        if (item.status === 'success') break;
        if (item.status === 'failed') consecutiveFailures += 1;
      }
      const successRate = entry.attempts ? Math.round((entry.successes / entry.attempts) * 100) : 0;
      return { ...entry, consecutiveFailures, successRate, issuesCount: issues.length };
    })
    .sort((a, b) => b.consecutiveFailures - a.consecutiveFailures || b.failures - a.failures || a.name.localeCompare(b.name, 'zh-CN'));
}

function sourceHealthRows(health, { anchorBase = '' } = {}) {
  return health
    .map((entry) => {
      const meta = SOURCE_STATUS[entry.lastStatus] || { label: entry.lastStatus, tone: 'neutral' };
      const tone = entry.consecutiveFailures > 0 ? 'danger' : entry.lastStatus === 'success' ? 'ok' : entry.failures > 0 ? 'warn' : 'neutral';
      const recentDots = entry.recent
        .map((item) => {
          const statusMeta = SOURCE_STATUS[item.status] || { label: item.status, tone: 'neutral' };
          return `<span class="badge badge-${escapeHtml(statusMeta.tone)}" title="${escapeHtml(item.date)} · ${escapeHtml(statusMeta.label)}${item.error ? ` · ${escapeHtml(item.error.slice(0, 120))}` : ''}">${escapeHtml(item.date.slice(5))}</span>`;
        })
        .join(' ');
      const anchor = anchorBase ? ` id="source-${escapeHtml(entry.sourceId)}"` : '';
      return `<tr${anchor}><td><strong>${escapeHtml(entry.name)}</strong><div class="article-meta"><code>${escapeHtml(entry.sourceId)}</code>${entry.adapter ? ` · adapter: ${escapeHtml(entry.adapter)}` : ''}${entry.kind ? ` · ${escapeHtml(entry.kind)}` : ''}</div></td><td>${statusBadge(entry.lastStatus, SOURCE_STATUS)}<div class="article-meta">${escapeHtml(entry.lastDate || '—')}</div></td><td>${entry.lastSuccessDate ? escapeHtml(entry.lastSuccessDate) : '<span class="badge badge-danger">从未成功</span>'}<div class="article-meta">近 ${entry.issuesCount} 期成功 ${entry.successes} / 失败 ${entry.failures} / 未配置 ${entry.unconfigured}</div></td><td>${entry.consecutiveFailures > 0 ? `<span class="badge badge-danger">连续 ${entry.consecutiveFailures} 期失败</span>` : `<span class="badge badge-${tone}">正常</span>`}<div class="article-meta">累计情报 ${entry.totalIntel} 条 / 论文 ${entry.totalPapers} 篇</div></td><td><div class="source-health-dots">${recentDots}</div>${entry.lastError ? `<div style="color:var(--red);margin-top:6px">${escapeHtml(entry.lastErrorDate)}：${escapeHtml(entry.lastError)}</div>` : ''}</td></tr>`;
    })
    .join('');
}

function sourceHealthPageHtml({ data, config }) {
  const root = '../../';
  const health = buildSourceHealth({ data });
  const failing = health.filter((entry) => entry.consecutiveFailures > 0);
  const body = `<main class="page-main"><div class="container">
<section class="archive-hero">
<p class="kicker">SOURCE HEALTH</p>
<h1 class="page-title">来源健康状态</h1>
<p class="page-lead">按最近 ${health[0]?.issuesCount ?? 0} 期运行记录汇总每个来源的健康状况：最近状态、最近成功日期、连续失败期数、近几期逐期结果与最近一次错误。健康页只展示实际运行记录，失败与未配置不会被隐藏。</p>
<div class="btn-row"><a class="btn" href="../">返回来源与运行状态</a><a class="btn" href="../../radar/">最新一期雷达</a></div>
</section>
<div class="kv-grid">
<div class="kv"><span class="kv-num">${health.length}</span><span class="kv-label">纳入统计的来源</span></div>
<div class="kv"><span class="kv-num">${health.filter((entry) => entry.lastStatus === 'success').length}</span><span class="kv-label">最近一期成功</span></div>
<div class="kv"><span class="kv-num">${failing.length}</span><span class="kv-label">存在连续失败</span></div>
<div class="kv"><span class="kv-num">${health.reduce((sum, entry) => sum + entry.attempts, 0)}</span><span class="kv-label">近 ${health[0]?.issuesCount ?? 0} 期运行次数</span></div>
</div>
<section>
<div class="section-heading"><h2>逐来源健康</h2><p>连续失败优先排序；逐期徽章从新到旧排列，悬停可看当日错误</p></div>
<div class="table-wrap"><table class="data-table"><thead><tr><th scope="col">来源</th><th scope="col">最近状态</th><th scope="col">最近成功</th><th scope="col">连续失败 / 累计</th><th scope="col">近几期逐期结果与最近错误</th></tr></thead><tbody>${sourceHealthRows(health, { anchorBase: 'health' })}</tbody></table></div>
</section>
</div></main>`;
  return renderSiteDocument({
    title: '来源健康状态',
    description: '按最近若干期运行记录汇总每个来源的健康状况：最近状态、最近成功日期、连续失败期数与最近错误。',
    root,
    active: '',
    body,
    config,
    canonicalPath: 'sources/health/',
  });
}

function sourcesPageHtml({ data, latest, config }) {
  const root = '../';
  const run = data.runs.find((entry) => !entry.status && entry.manifest) || data.runs[0] || { manifest: latest.manifest, validation: latest.validation };
  const manifest = run.manifest || latest.manifest;
  const validation = run.validation || latest.validation || { ok: true, warnings: [] };
  const latestIssue = latest.issue;
  const sourceRows = latest.sources
    .map((source) => {
      const meta = SOURCE_STATUS[source.status];
      return `<tr><td><strong>${escapeHtml(source.name)}</strong><div class="article-meta"><code>${escapeHtml(source.sourceId)}</code>${source.adapter ? ` · adapter: ${escapeHtml(source.adapter)}` : ''}</div></td><td>${statusBadge(source.status, SOURCE_STATUS)}</td><td>${source.paperCount} 篇论文 / ${source.intelCount} 条情报</td><td>${escapeHtml(source.note || '—')}${source.error ? `<div style="color:var(--red)">${escapeHtml(source.error)}</div>` : ''}</td></tr>`;
    })
    .join('');
  const unresolvedRows = latest.unresolvedCandidates
    .map(
      (candidate) =>
        `<tr><td>${escapeHtml(candidate.title)}</td><td>${statusBadge(candidate.status)}</td><td>${escapeHtml(candidate.reason)}</td></tr>`,
    )
    .join('');
  const readingRows = latest.papers
    .map(
      (paper) =>
        `<tr><td><a href="../single/${escapeHtml(paper.id)}/">${escapeHtml(paper.title)}</a></td><td>${statusBadge('full')}</td><td>${statusBadge('full')}</td><td>${latest.series
          .filter((series) => series.paperIds.includes(paper.id))
          .map((series) => escapeHtml(series.title))
          .join('、') || '—'}</td></tr>`,
    )
    .join('');
  const warnings = (validation.warnings || []).length
    ? `<ul class="limit-list">${validation.warnings.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
    : '<p class="note-line">没有告警。</p>';

  const body = `<main class="page-main"><div class="container">
<section class="archive-hero">
<p class="kicker">SOURCES &amp; RUN STATUS</p>
<h1 class="page-title">来源与运行状态</h1>
<p class="page-lead">工具页，不属于内容入口。这里展示最近一次每日任务的来源状态、候选记录、阅读覆盖与校验结果；失败与未配置不会被隐藏。</p>
</section>
${fixtureBanner(latest)}
<div class="kv-grid">
<div class="kv"><span class="kv-num">${manifest.candidatesIn ?? latest.papers.length}</span><span class="kv-label">候选论文（严格候选集合）</span></div>
<div class="kv"><span class="kv-num">${latest.papers.length}</span><span class="kv-label">正式解读论文</span></div>
<div class="kv"><span class="kv-num">${latest.unresolvedCandidates.length}</span><span class="kv-label">保留状态、未生成精读</span></div>
<div class="kv"><span class="kv-num">${latest.sourceSummary.success ?? 0} / ${latest.sourceSummary.failed ?? 0} / ${latest.sourceSummary.unconfigured ?? 0}</span><span class="kv-label">来源 成功 / 失败 / 未配置</span></div>
<div class="kv"><span class="kv-num">${latest.series.length}</span><span class="kv-label">同方向串讲</span></div>
<div class="kv"><span class="kv-num">${latest.intel.length}</span><span class="kv-label">进展 / 动态 / 重大事件</span></div>
</div>

<section>
<div class="section-heading"><h2>最近一次运行</h2><p>${escapeHtml(latest.date)}</p></div>
<div class="card card-pad">
<ul class="run-meta">
<li><strong>Run ID：</strong><code>${escapeHtml(manifest.runId || '—')}</code></li>
<li><strong>生成时间：</strong>${escapeHtml(latest.generatedAt || '—')}</li>
<li><strong>数据模式：</strong>${escapeHtml(latest.dataMode || '—')}${latest.isFixture ? '（演示 fixture，全部内容为虚构）' : ''}</li>
<li><strong>候选政策：</strong>${escapeHtml(manifest.candidatePolicy || 'strict')} ｜ 给定候选：${manifest.givenCandidates ? '是（不额外加篇）' : '否（主动发现）'}</li>
<li><strong>日期窗口：</strong>${escapeHtml(manifest.window?.from || '?')} 至 ${escapeHtml(manifest.window?.to || '?')}（${manifest.window?.days ?? '?'} 天）</li>
<li><strong>阅读器：</strong><code>${escapeHtml(readerLabel(manifest))}</code></li>
${(manifest.readerFailures || []).length ? `<li><strong>阅读生成失败：</strong>${manifest.readerFailures.map((failure) => `<code>${escapeHtml(failure.paperId || '—')}</code>${failure.mode ? `（${escapeHtml(failure.mode)}）` : ''}`).join(' ')}；已保留为 <code>failed</code> 未完成候选，不发布半成品</li>` : ''}
<li><strong>Top picks 仅表示阅读顺序：</strong>${manifest.topPicksOrderOnly ? '是' : '否'} ｜ Top picks：${latest.topPicks.map((id) => `<code>${escapeHtml(id)}</code>`).join(' ') || '无'}</li>
<li><strong>候选去重：</strong>${(manifest.dedupedPaperIds || []).length === 0 ? '本次无重复' : `${manifest.dedupedPaperIds.length} 条重复已合并`} ｜ <strong>窗口外排除：</strong>${(manifest.excludedOutsideWindow || []).length} 篇</li>
<li><strong>软上限：</strong>${manifest.softCap ?? '—'} 篇；${manifest.softCapExceeded ? '已超过软上限，但严格候选模式不丢候选' : '未超过'}</li>
<li><strong>内容校验：</strong>${validation.ok ? '<span class="badge badge-ok">通过</span>' : '<span class="badge badge-danger">未通过</span>'} ｜ <strong>站点校验：</strong>${validation.ok ? '<span class="badge badge-ok">通过</span>' : '<span class="badge badge-danger">未通过</span>'}</li>
</ul>
${warnings}
<div class="btn-row"><a class="btn btn-primary" href="../radar/${escapeHtml(latest.date)}/">查看本期雷达</a><a class="btn" href="../radar/">全部归档</a></div>
</div>
</section>

<section>
<div class="section-heading"><h2>来源状态</h2><p>成功 / 失败 / 未配置；失败来源不参与情报引用</p></div>
<div class="table-wrap"><table class="data-table"><thead><tr><th scope="col">来源</th><th scope="col">状态</th><th scope="col">返回</th><th scope="col">说明与错误</th></tr></thead><tbody>${sourceRows}</tbody></table></div>
</section>

<section>
<div class="section-heading"><h2>来源健康（近 14 期）</h2><p><a href="./health/">查看来源健康状态页 →</a> · 逐来源记录最近状态、最近成功、连续失败与错误</p></div>
<div class="table-wrap"><table class="data-table"><thead><tr><th scope="col">来源</th><th scope="col">最近状态</th><th scope="col">最近成功</th><th scope="col">连续失败 / 累计</th><th scope="col">近几期逐期结果与最近错误</th></tr></thead><tbody>${sourceHealthRows(buildSourceHealth({ data }))}</tbody></table></div>
</section>

<section>
<div class="section-heading"><h2>阅读覆盖与信息底线</h2><p>全部正式论文同等覆盖；未完成候选不生成正式解读</p></div>
<div class="table-wrap"><table class="data-table"><thead><tr><th scope="col">论文</th><th scope="col">单篇精读</th><th scope="col">雷达解读</th><th scope="col">收录串讲</th></tr></thead><tbody>${readingRows}</tbody></table></div>
${unresolvedRows ? `<h3 style="font-family:var(--serif);font-size:20px;margin:22px 0 8px">未完成候选</h3><div class="table-wrap"><table class="data-table"><thead><tr><th scope="col">候选</th><th scope="col">状态</th><th scope="col">原因</th></tr></thead><tbody>${unresolvedRows}</tbody></table></div>` : ''}
</section>

<section>
<div class="section-heading"><h2>运行历史</h2><p>每日任务每次运行都会留下清单</p></div>
<div class="table-wrap"><table class="data-table"><thead><tr><th scope="col">期号</th><th scope="col">生成时间</th><th scope="col">模式</th><th scope="col">候选 / 正式 / 待处理</th><th scope="col">校验</th></tr></thead><tbody>${data.runs
    .map(
      (entry) =>
        `<tr><td><a href="../radar/${escapeHtml(entry.issueDate)}/">${escapeHtml(entry.issueDate)}</a></td><td>${escapeHtml(entry.generatedAt || '—')}</td><td>${escapeHtml(entry.dataMode || '—')}</td><td>${entry.manifest?.candidatesIn ?? '—'} / ${entry.manifest?.included ?? '—'} / ${entry.manifest?.unresolved ?? '—'}</td><td>${entry.validation?.ok ? '<span class="badge badge-ok">通过</span>' : '<span class="badge badge-danger">未通过</span>'}</td></tr>`,
    )
    .join('')}</tbody></table></div>
</section>
</div></main>`;

  return renderSiteDocument({
    title: '来源与运行状态',
    description: '最近一次每日任务的来源状态、候选记录、阅读覆盖与校验结果。',
    root,
    active: '',
    body,
    config,
    canonicalPath: 'sources/',
  });
}

/* ------------------------------------------------------------------ */
/* 站点基础文件：favicon / 404 / robots / sitemap / RSS                 */
/* ------------------------------------------------------------------ */

const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0e3a6b"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient></defs>
<rect width="64" height="64" rx="14" fill="url(#g)"/>
<text x="32" y="45" font-size="38" text-anchor="middle" fill="#f4f7fb" font-family="'Songti SC','SimSun','Noto Serif SC',serif" font-weight="700">研</text>
</svg>
`;

function xmlEscape(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function rfc822Date(value) {
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime()) ? new Date(0).toUTCString() : date.toUTCString();
}

function notFoundPageHtml(config) {
  const root = siteBasePath(config);
  const links = [
    [root, '回到首页'],
    [`${root}radar/`, '雷达发现'],
    [`${root}series/`, '同方向串讲'],
    [`${root}single/`, '单篇精读'],
    [`${root}sources/`, '来源与运行状态'],
  ]
    .map(([href, label], index) => `<a class="btn${index === 0 ? ' btn-primary' : ''}" href="${escapeHtml(href)}">${escapeHtml(label)}</a>`)
    .join('');
  const body = `<main class="page-main"><div class="container">
<section class="archive-hero">
<p class="kicker">404 · PAGE NOT FOUND</p>
<h1 class="page-title">页面不存在</h1>
<p class="page-lead">这个地址没有对应页面：可能是链接写错了，或者该往期页面已按保留策略下线。可以回到首页，或从下面的入口继续浏览。</p>
<div class="btn-row">${links}</div>
</section>
</div></main>`;
  return renderSiteDocument({
    title: '页面不存在',
    description: '页面不存在或已下线。',
    root,
    active: '',
    body,
    config,
    noindex: true,
  });
}

function rssFeedXml({ data, viewsByDate, config }) {
  const base = siteBaseUrl(config);
  const latest = data.issues[0];
  const latestView = latest ? viewsByDate.get(latest.date) : null;
  const items = [];
  for (const issue of data.issues.slice(0, 10)) {
    items.push({
      title: `雷达发现 · ${issue.title}`,
      link: `${base}/radar/${issue.date}/`,
      category: '雷达发现',
      pubDate: issue.generatedAt || `${issue.date}T00:00:00Z`,
      description: issue.summary || '',
    });
  }
  if (latestView) {
    const issueTime = latestView.generatedAt || `${latest.date}T00:00:00Z`;
    for (const series of latestView.series || []) {
      items.push({
        title: `同方向串讲 · ${series.title}`,
        link: `${base}/series/${series.id}/`,
        category: '同方向串讲',
        pubDate: issueTime,
        description: series.sharedProblem || '',
      });
    }
    for (const paper of latestView.papers || []) {
      const reading = latestView.readings.radar[paper.id];
      items.push({
        title: `单篇精读 · ${paper.title}`,
        link: `${base}/single/${paper.id}/`,
        category: '单篇精读',
        pubDate: issueTime,
        description: reading?.deck || paper.abstract || '',
      });
    }
    for (const item of latestView.intel || []) {
      items.push({
        title: `${INTEL_KIND[item.kind]?.label || '动态'} · ${item.title}`,
        link: `${base}/intel/${item.id}/`,
        category: INTEL_KIND[item.kind]?.label || '情报',
        pubDate: item.publishedAt || issueTime,
        description: item.whatHappened || item.summary || '',
      });
    }
  }
  items.sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());
  const feedItems = items
    .slice(0, 60)
    .map(
      (item) => `    <item>
      <title>${xmlEscape(item.title)}</title>
      <link>${xmlEscape(item.link)}</link>
      <guid isPermaLink="true">${xmlEscape(item.link)}</guid>
      <category>${xmlEscape(item.category)}</category>
      <pubDate>${rfc822Date(item.pubDate)}</pubDate>
      <description>${xmlEscape(String(item.description).slice(0, 400))}</description>
    </item>`,
    )
    .join('\n');
  const buildDate = latestView?.generatedAt || (latest ? `${latest.date}T00:00:00Z` : new Date(0).toISOString());
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xmlEscape(config.site.name)}</title>
    <link>${xmlEscape(`${base}/`)}</link>
    <atom:link href="${xmlEscape(`${base}/feed.xml`)}" rel="self" type="application/rss+xml" />
    <description>${xmlEscape(config.site.description || config.site.tagline || '')}</description>
    <language>zh-cn</language>
    <lastBuildDate>${rfc822Date(buildDate)}</lastBuildDate>
    <ttl>60</ttl>
${feedItems}
  </channel>
</rss>
`;
}

async function collectIndexPages(dir, base = dir, out = []) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    if (entry.name === 'downloads' || entry.name === 'assets') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await collectIndexPages(full, base, out);
    } else if (entry.name === 'index.html') {
      const relative = path.relative(base, path.dirname(full)).split(path.sep).join('/');
      out.push(relative ? `${relative}/` : '');
    }
  }
  return out;
}

async function sitemapXml({ outDir, data, config }) {
  const base = siteBaseUrl(config);
  const pages = (await collectIndexPages(outDir)).sort(naturalCompare);
  const issueDateByPage = new Map(data.issues.map((issue) => [`radar/${issue.date}/`, issue.date]));
  const latestDate = data.issues[0]?.date || '';
  const rows = pages.map((page) => {
    const normalized = page ? `${base}/${page}` : `${base}/`;
    const lastmod = issueDateByPage.get(page) || latestDate;
    let changefreq = 'weekly';
    let priority = '0.5';
    if (page === '') [changefreq, priority] = ['daily', '1.0'];
    else if (page === 'radar/' || /^radar\//.test(page)) [changefreq, priority] = ['daily', '0.8'];
    else if (/^(series|single)\//.test(page)) [changefreq, priority] = ['weekly', '0.7'];
    else if (page === 'sources/') [changefreq, priority] = ['daily', '0.3'];
    else if (/^library\//.test(page)) [changefreq, priority] = ['monthly', '0.6'];
    return `  <url><loc>${xmlEscape(normalized)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}<changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rows.join('\n')}
</urlset>
`;
}

function robotsTxt(config) {
  const base = siteBaseUrl(config);
  return `User-agent: *
Allow: /

Sitemap: ${base}/sitemap.xml
`;
}

/* ------------------------------------------------------------------ */
/* 构建与原子发布                                                       */
/* ------------------------------------------------------------------ */

async function renderAll(outDir, data, root = null) {
  const config = data.config;
  const library = await loadLibrary(root);
  await writeFile(outDir, 'assets/site.css', SITE_CSS);
  await writeFile(outDir, 'assets/site.js', SITE_JS);
  await writeFile(outDir, 'assets/og-card.png', Buffer.from(OG_CARD_PNG_BASE64, 'base64'));
  await writeFile(outDir, 'favicon.svg', FAVICON_SVG);
  const figureOptions = figureOptionsFromConfig(config);
  const figuresByPaper = await loadPaperFigures(root, data, figureOptions);
  for (const [paperId, figures] of figuresByPaper) {
    for (const fig of figures) {
      await writeFile(outDir, `downloads/figures/${paperId}/${fig.file}`, fig.buffer);
    }
  }

  const viewsByDate = new Map();
  for (const issue of data.issues) viewsByDate.set(issue.date, buildIssueView(data, issue));
  const latest = viewsByDate.get(data.issues[0].date);

  const paperIssueDate = new Map();
  const paperSeries = new Map();
  const issuedSeriesIds = new Set(data.issues.flatMap((issue) => issue.seriesIds || []));
  for (const issue of data.issues) {
    for (const paperId of issue.paperIds) {
      if (!paperIssueDate.has(paperId)) paperIssueDate.set(paperId, issue.date);
    }
  }
  for (const series of data.seriesById.values()) {
    if (!issuedSeriesIds.has(series.id)) continue;
    if (!series.paperIds.every((paperId) => series.readings?.[paperId] && data.papersById.has(paperId))) continue;
    for (const paperId of series.paperIds) {
      if (!paperSeries.has(paperId)) paperSeries.set(paperId, []);
      paperSeries.get(paperId).push(series);
    }
  }

  // 雷达各期
  for (const issue of data.issues) {
    const view = viewsByDate.get(issue.date);
    const html = radarPageHtml({ view, config, data, figuresByPaper });
    await writeFile(outDir, `radar/${issue.date}/index.html`, html);
    await writeFile(outDir, `downloads/html/radar-${issue.date}.html`, html);
    await writeFile(outDir, `downloads/md/radar-${issue.date}.md`, sanitizeWechatMarkdown(radarMarkdown({ view, config, data, figuresByPaper })));
  }
  await writeFile(outDir, 'radar/index.html', radarIndexHtml({ data, config, library }));

  // 进展、动态与重大事件详情页（同一 id 若跨期出现，取最新一期）
  const seenIntelIds = new Set();
  for (const issue of data.issues) {
    const view = viewsByDate.get(issue.date);
    const items = view.intel || [];
    for (const item of items) {
      if (seenIntelIds.has(item.id)) continue;
      seenIntelIds.add(item.id);
      const itemDirections = item.directionIds || [];
      const relatedIntel = items.filter(
        (other) => other.id !== item.id && (other.directionIds || []).some((id) => itemDirections.includes(id)),
      );
      const html = intelPageHtml({ item, issue: view.issue, config, relatedIntel });
      await writeFile(outDir, `intel/${item.id}/index.html`, html);
    }
  }

  // 单篇精读
  // 只发布归属某一期 issue 的论文：同日重跑后旧论文/旧串讲仍可能留在 content/ 缓存里，不能泄漏到站点
  const papers = [...data.papersById.values()]
    .filter((paper) => paperIssueDate.has(paper.id) && data.readings.single[paper.id] && data.readings.radar[paper.id])
    .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)) || naturalCompare(a.id, b.id));
  for (const paper of papers) {
    const reading = data.readings.single[paper.id];
    const issueDate = paperIssueDate.get(paper.id) || data.issues[0].date;
    const relatedSeries = (paperSeries.get(paper.id) || []).map((entry) => ({
      id: entry.id,
      title: entry.title,
      paperIds: entry.paperIds,
      sharedProblem: entry.sharedProblem,
      comparisonRows: entry.comparisonRows,
      synthesis: entry.synthesis,
      chooseGuide: entry.chooseGuide,
      openQuestions: entry.openQuestions,
      evidenceBoundary: entry.evidenceBoundary,
      papersFixture: entry.paperIds.some((id) => data.papersById.get(id)?.isFixture),
    }));
    const figures = figuresByPaper.get(paper.id) || [];
    const html = singlePageHtml({ paper, reading, config, issueDate, relatedSeries, figures });
    await writeFile(outDir, `single/${paper.id}/index.html`, html);
    await writeFile(outDir, `downloads/html/single-${paper.id}.html`, html);
    await writeFile(
      outDir,
      `downloads/md/single-${paper.id}.md`,
      sanitizeWechatMarkdown(singleMarkdown({ paper, reading, config, issueDate, figures })),
    );
  }
  await writeFile(outDir, 'single/index.html', singleIndexHtml({ data, config, paperIssueDate, paperSeries, library }));

  // 同方向串讲
  const allSeries = [...data.seriesById.values()]
    .filter((series) => issuedSeriesIds.has(series.id) && series.paperIds.length >= 2 && series.paperIds.every((paperId) => series.readings?.[paperId] && data.papersById.has(paperId)))
    .sort((a, b) => naturalCompare(a.id, b.id));
  const seriesEntries = allSeries.map((raw) => {
    const series = {
      id: raw.id,
      title: raw.title,
      directionId: seriesDirectionId(raw, data.papersById, config),
      sharedProblem: raw.sharedProblem,
      paperIds: raw.paperIds,
      comparisonRows: raw.comparisonRows,
      synthesis: raw.synthesis,
      chooseGuide: raw.chooseGuide || [],
      openQuestions: raw.openQuestions || [],
      evidenceBoundary: raw.evidenceBoundary,
      papersFixture: raw.paperIds.some((paperId) => data.papersById.get(paperId)?.isFixture),
    };
    const containingIssue = data.issues.find((issue) => (issue.seriesIds || []).includes(series.id)) || data.issues[0];
    const readings = Object.fromEntries(series.paperIds.map((paperId) => [paperId, raw.readings[paperId]]));
    return { series, containingIssue, readings };
  });
  for (const entry of seriesEntries) {
    const { series, containingIssue, readings } = entry;
    const relatedSeries = seriesEntries
      .filter((other) => other.series.id !== series.id)
      .filter((other) => (series.directionId ? other.series.directionId === series.directionId : other.series.paperIds.some((paperId) => series.paperIds.includes(paperId))))
      .map((other) => other.series);
    const html = seriesPageHtml({ series, papersById: data.papersById, readings, config, issueDate: containingIssue.date, figuresByPaper, library, relatedSeries });
    await writeFile(outDir, `series/${series.id}/index.html`, html);
    await writeFile(outDir, `downloads/html/series-${series.id}.html`, html);
    await writeFile(
      outDir,
      `downloads/md/series-${series.id}.md`,
      sanitizeWechatMarkdown(seriesMarkdown({ series, papersById: data.papersById, readings, config, figuresByPaper })),
    );
  }
  await writeFile(outDir, 'series/index.html', seriesIndexHtml({ data, config, library }));

  await writeFile(outDir, 'index.html', homePageHtml({ latest, data, config, library }));
  await writeFile(outDir, 'sources/index.html', sourcesPageHtml({ data, latest, config }));
  await writeFile(outDir, 'sources/health/index.html', sourceHealthPageHtml({ data, config }));
  if (library) {
    await renderLibrarySite({
      write: (relative, content) => writeFile(outDir, relative, content),
      library,
      config,
      root,
    });
  }

  // 站点基础文件：404 / robots / sitemap / RSS
  await writeFile(outDir, '404.html', notFoundPageHtml(config));
  await writeFile(outDir, 'robots.txt', robotsTxt(config));
  await writeFile(outDir, 'feed.xml', rssFeedXml({ data, viewsByDate, config }));
  await writeFile(outDir, 'sitemap.xml', await sitemapXml({ outDir, data, config }));
}

async function pathExists(target) {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

const TRANSIENT_RENAME_CODES = new Set(['EPERM', 'EBUSY', 'EACCES']);

async function renameWithRetry(from, to, attempts = 8) {
  let lastError;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      await fs.rename(from, to);
      return;
    } catch (error) {
      lastError = error;
      if (!TRANSIENT_RENAME_CODES.has(error.code)) throw error;
      // Windows 上浏览器预览、杀毒或索引服务可能短暂占用目录或文件句柄
      await delay(120 * (attempt + 1));
    }
  }
  throw lastError;
}

/** 逐项删除目录内容再删空目录：避免一次性递归删除大量文件（大站点 dist 备份可能上百个文件）
 * 受运行环境批量删除保护拦截，单文件删除失败也不影响站点发布结果。 */
async function removeDirectoryEntries(dir) {
  if (!(await pathExists(dir))) return;
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await removeDirectoryEntries(full);
    } else {
      try {
        await fs.unlink(full);
      } catch {
        // 被占用/权限不足的文件保留即可，不影响已发布的新版 dist
      }
    }
  }
  try {
    await fs.rmdir(dir);
  } catch {
    // 目录非空或仍被占用时保留
  }
}

async function listRelativeFiles(dir, base = dir, out = []) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await listRelativeFiles(full, base, out);
    else if (entry.isFile()) out.push(path.relative(base, full));
  }
  return out;
}

async function filesHaveSameContent(a, b) {
  const [statA, statB] = await Promise.all([fs.stat(a), fs.stat(b)]);
  if (statA.size !== statB.size) return false;
  const [bufA, bufB] = await Promise.all([fs.readFile(a), fs.readFile(b)]);
  return bufA.equals(bufB);
}

async function pruneEmptyDirectories(dir) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const full = path.join(dir, entry.name);
    await pruneEmptyDirectories(full);
    try {
      await fs.rmdir(full);
    } catch {
      // 目录非空或仍被占用时保留
    }
  }
}

/** 目标目录本身被预览、索引等进程持有句柄时无法整体 rename（目录内文件仍可读写），
 * 此时退化为逐文件同步：覆盖新增与变更文件、删除目标中多余文件，保证发布目录与新构建一致。 */
export async function syncDirectoryContents(source, target) {
  await ensureDir(target);
  const sourceFiles = await listRelativeFiles(source);
  const targetFiles = await listRelativeFiles(target);
  const sourceSet = new Set(sourceFiles);
  const targetSet = new Set(targetFiles);
  let copied = 0;
  let removed = 0;
  const failed = [];
  for (const rel of sourceFiles) {
    const from = path.join(source, rel);
    const to = path.join(target, rel);
    try {
      if (targetSet.has(rel) && (await filesHaveSameContent(from, to))) continue;
      await ensureDir(path.dirname(to));
      await fs.copyFile(from, to);
      copied += 1;
    } catch (error) {
      failed.push(`${rel}（${error.code || error.message}）`);
    }
  }
  for (const rel of targetFiles) {
    if (sourceSet.has(rel)) continue;
    try {
      await fs.unlink(path.join(target, rel));
      removed += 1;
    } catch {
      // 单个多余文件删不掉时保留，不影响新内容发布
    }
  }
  await pruneEmptyDirectories(target);
  if (failed.length) {
    throw new Error(
      `逐文件同步发布失败：${failed.length} 个文件未能写入目标目录，发布目录可能新旧混杂（${failed.slice(0, 5).join('、')}${failed.length > 5 ? ' 等' : ''}）。`,
    );
  }
  return { copied, removed };
}

async function swapDirectory(staged, target) {
  const parent = path.dirname(target);
  await ensureDir(parent);
  const backup = `${target}.bak-${process.pid}-${Date.now()}`;
  const hadTarget = await pathExists(target);
  let movedOld = false;
  try {
    if (hadTarget) {
      await renameWithRetry(target, backup);
      movedOld = true;
    }
    await renameWithRetry(staged, target);
  } catch (error) {
    if (hadTarget && !movedOld && TRANSIENT_RENAME_CODES.has(error.code)) {
      // 目录句柄被占用、整体替换不可用：不重命名目标目录，改为逐文件同步发布
      await syncDirectoryContents(staged, target);
      return 'sync';
    }
    if (movedOld) {
      try {
        await renameWithRetry(backup, target);
      } catch {
        // 保留 backup 以便人工恢复
      }
    }
    if (TRANSIENT_RENAME_CODES.has(error.code)) {
      throw new Error(
        `站点目录替换失败（${error.code}）：${target} 可能正被预览浏览器、静态服务器或系统索引短暂占用。旧版 dist 已保留；请关闭占用后重试，或使用 --out 输出到其他目录。原始错误：${error.message}`,
      );
    }
    throw error;
  }
  if (hadTarget) {
    try {
      await fs.rm(backup, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
    } catch {
      // 备份目录被占用时留待下次构建清理
    }
  }
  return 'swap';
}

/** 清理上次构建残留的 dist.bak-* 备份目录（原子替换失败或被占用时留下），避免工作区膨胀 */
async function cleanupStaleDistBackups(target) {
  const parent = path.dirname(target);
  const prefix = `${path.basename(target)}.bak-`;
  let entries = [];
  try {
    entries = await fs.readdir(parent, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith(prefix)) continue;
    try {
      await fs.rm(path.join(parent, entry.name), { recursive: true, force: true, maxRetries: 2, retryDelay: 200 });
    } catch {
      // 仍被占用则留待下次
    }
  }
}

export async function buildSite({ root = process.cwd(), outDir = null } = {}) {
  const rawData = await loadSiteData(root);
  const data = applyRetention(rawData, rawData.config);
  const latestIssue = data.issues[0];
  const latestView = buildIssueView(data, latestIssue);
  const target = path.resolve(outDir || path.join(root, data.config.runtime.siteOutputDir || 'dist'));
  const staging = path.join(root, '.cache', `dist-staging-${process.pid}-${Date.now()}`);

  await removeDirectoryEntries(staging);
  await ensureDir(staging);

  try {
    await renderAll(staging, data, root);
    const hasLibrary = await pathExists(path.join(root, 'library-data', 'library.json'));
    const validation = await validateSite(staging, latestView, { config: data.config, library: hasLibrary });
    if (!validation.ok) {
      throw new Error(`站点校验失败，已放弃发布并保留旧版 dist：\n- ${validation.errors.join('\n- ')}`);
    }
    const mode = await swapDirectory(staging, target);
    await removeDirectoryEntries(staging);
    await cleanupStaleDistBackups(target);
    return { outDir: target, validation, mode };
  } catch (error) {
    await removeDirectoryEntries(staging);
    throw error;
  }
}
