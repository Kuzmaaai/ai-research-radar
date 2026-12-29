import fs from 'node:fs/promises';
import path from 'node:path';
import {
  ABLATION_STATUS,
  FLOOR_KEYS,
  INTEL_KIND,
  READING_MODES,
  READING_STATUS,
  SOURCE_STATUS,
  VERIFICATION,
  isNonEmptyString,
} from '../lib/schema.mjs';
import { escapeHtml, inlineHtml } from '../lib/util.mjs';

const BLOCK_TYPES = new Set([
  'p',
  'callout',
  'list',
  'steps',
  'formula',
  'example',
  'table',
  'evidence',
  'ablation',
]);

export function checkReading(reading, { paperId, mode, seriesId = null } = {}) {
  const errors = [];
  const where = `${mode} 阅读稿 ${paperId}`;
  if (!reading || typeof reading !== 'object') return [`${where} 缺失`];
  if (reading.paperId !== paperId) errors.push(`${where} 的 paperId 不一致`);
  if (reading.mode !== mode) errors.push(`${where} 的 mode 不一致`);
  if (reading.readingStatus !== 'full') errors.push(`${where} 状态不是 full，不能作为正式解读`);
  if (seriesId !== null && reading.seriesId !== seriesId) errors.push(`${where} 的 seriesId 不一致`);
  if (!Array.isArray(reading.sections) || reading.sections.length === 0) {
    errors.push(`${where} 没有章节`);
    return errors;
  }

  const seenFloors = new Set();
  const seenIds = new Set();
  const evidenceIds = new Set((reading.evidence || []).map((item) => item.id));
  for (const section of reading.sections) {
    if (!isNonEmptyString(section.id) || seenIds.has(section.id)) errors.push(`${where} 章节 id 缺失或重复`);
    seenIds.add(section.id);
    if (!isNonEmptyString(section.title)) errors.push(`${where} 章节缺标题`);
    if (!Array.isArray(section.floor) || section.floor.length === 0) errors.push(`${where} 章节 ${section.id} 缺信息底线标记`);
    for (const key of section.floor || []) {
      if (!FLOOR_KEYS.includes(key)) errors.push(`${where} 章节 ${section.id} 含未知底线 ${key}`);
      seenFloors.add(key);
    }
    if (!Array.isArray(section.blocks) || section.blocks.length === 0) {
      errors.push(`${where} 章节 ${section.id} 没有内容块`);
      continue;
    }
    for (const block of section.blocks) {
      if (!BLOCK_TYPES.has(block.type)) errors.push(`${where} 章节 ${section.id} 含未知内容块 ${block.type}`);
      if (block.type === 'p' && !isNonEmptyString(block.text)) errors.push(`${where} 章节 ${section.id} 有空段落`);
      if (block.type === 'callout' && (!isNonEmptyString(block.title) || !isNonEmptyString(block.text))) {
        errors.push(`${where} 章节 ${section.id} 有空 callout`);
      }
      if (block.type === 'list' && (!Array.isArray(block.items) || block.items.length === 0)) {
        errors.push(`${where} 章节 ${section.id} 有空列表`);
      }
      if (block.type === 'steps' && (!Array.isArray(block.items) || block.items.length === 0)) {
        errors.push(`${where} 章节 ${section.id} 没有步骤`);
      }
      if (block.type === 'formula' && (!isNonEmptyString(block.expression) || !isNonEmptyString(block.plain))) {
        errors.push(`${where} 章节 ${section.id} 公式缺少白话解释`);
      }
      if (block.type === 'table') {
        if (!Array.isArray(block.headers) || block.headers.length === 0) errors.push(`${where} 章节 ${section.id} 表格缺表头`);
        for (const row of block.rows || []) {
          if (!Array.isArray(row) || row.length !== block.headers.length) {
            errors.push(`${where} 章节 ${section.id} 表格列数不一致`);
          }
        }
      }
      if (block.type === 'evidence') {
        if (!Array.isArray(block.refs) || block.refs.length === 0) errors.push(`${where} 章节 ${section.id} 证据块没有引用`);
        for (const ref of block.refs || []) {
          if (!evidenceIds.has(ref)) errors.push(`${where} 章节 ${section.id} 引用了不存在的证据 ${ref}`);
        }
      }
      if (block.type === 'ablation') {
        if (!Array.isArray(block.items) || block.items.length === 0) errors.push(`${where} 章节 ${section.id} 没有消融条目`);
        for (const item of block.items || []) {
          if (!Object.hasOwn(ABLATION_STATUS, item.status)) errors.push(`${where} 消融 ${item.name} 状态非法`);
          for (const field of ['name', 'setup', 'result', 'conclusion']) {
            if (!isNonEmptyString(item[field])) errors.push(`${where} 消融条目缺字段 ${field}`);
          }
        }
      }
    }
  }

  for (const key of FLOOR_KEYS) {
    if (!seenFloors.has(key)) errors.push(`${where} 缺少信息底线：${key}`);
  }

  if (mode === 'radar') {
    const ablationSections = reading.sections.filter((section) => section.floor.includes('ablation_analysis'));
    if (ablationSections.length !== 1) errors.push(`${where} 必须恰好有一个独立的关键消融章节`);
    else if (!ablationSections[0].title.includes('关键消融')) errors.push(`${where} 关键消融章节标题不明确`);
  }

  const summarySections = reading.sections.filter((section) => section.floor.includes('conditional_summary'));
  if (summarySections.length !== 1) {
    errors.push(`${where} 必须且只能有一个本篇总结章节`);
  } else {
    const blocks = summarySections[0].blocks || [];
    if (!blocks.some((block) => block.type === 'list')) errors.push(`${where} 总结缺少主张/条件列表`);
    if (!blocks.some((block) => block.type === 'callout')) errors.push(`${where} 总结缺少结论性说明`);
  }

  if (!Array.isArray(reading.evidence) || reading.evidence.length === 0) {
    errors.push(`${where} 没有证据定位列表`);
  } else {
    for (const item of reading.evidence) {
      for (const field of ['id', 'locator', 'quote', 'supports']) {
        if (!isNonEmptyString(item[field])) errors.push(`${where} 证据 ${item.id || '?'} 缺字段 ${field}`);
      }
    }
  }
  if (!Array.isArray(reading.limits) || reading.limits.length === 0) errors.push(`${where} 缺限制说明`);
  if (!Array.isArray(reading.suggestedValidation)) errors.push(`${where} 缺建议后续验证`);
  return errors;
}

export function validateGenerated(generated) {
  const errors = [];
  const warnings = [];
  const add = (prefix, list) => {
    for (const item of list) errors.push(`${prefix}：${item}`);
  };

  if (!Array.isArray(generated.papers)) errors.push('generated.papers 缺失');
  if (!Array.isArray(generated.series)) errors.push('generated.series 缺失');
  if (!Array.isArray(generated.intel)) errors.push('generated.intel 缺失');
  if (errors.length) return { ok: false, errors, warnings };

  const includedIds = new Set();
  for (const paper of generated.papers) {
    if (!isNonEmptyString(paper.id)) {
      errors.push('存在没有 id 的论文');
      continue;
    }
    if (includedIds.has(paper.id)) errors.push(`论文重复：${paper.id}`);
    includedIds.add(paper.id);
    for (const field of ['title', 'abstract', 'task', 'problemSignature']) {
      if (!isNonEmptyString(paper[field])) errors.push(`论文 ${paper.id} 缺字段 ${field}`);
    }
    if (!Object.hasOwn(READING_STATUS, paper.readingStatus)) errors.push(`论文 ${paper.id} readingStatus 非法`);
    if (!Array.isArray(paper.directionIds) || paper.directionIds.length === 0) errors.push(`论文 ${paper.id} 缺方向`);
    if (!paper.links?.paper) errors.push(`论文 ${paper.id} 缺原文链接`);
    if (paper.figures !== undefined) {
      if (!Array.isArray(paper.figures)) {
        errors.push(`论文 ${paper.id} figures 必须是数组`);
      } else {
        const seenFigureIds = new Set();
        for (const fig of paper.figures) {
          const figId = fig?.id || '?';
          if (!isNonEmptyString(fig?.id) || seenFigureIds.has(fig.id)) errors.push(`论文 ${paper.id} 图表 id 缺失或重复`);
          seenFigureIds.add(fig?.id);
          if (!isNonEmptyString(fig?.sourceUrl) || !/^https?:\/\//.test(fig.sourceUrl)) {
            errors.push(`论文 ${paper.id} 图表 ${figId} 缺原始出处链接`);
          }
          if (fig?.status === 'saved') {
            if (!isNonEmptyString(fig.savedPath) || !/^content\/figures\//.test(String(fig.savedPath).replace(/\\/g, '/'))) {
              errors.push(`论文 ${paper.id} 图表 ${figId} 的 savedPath 非法`);
            }
            if (!isNonEmptyString(fig.contentType) || !/^image\//.test(fig.contentType)) {
              errors.push(`论文 ${paper.id} 图表 ${figId} contentType 非法`);
            }
            if (!Number.isFinite(fig.bytes) || fig.bytes <= 0) errors.push(`论文 ${paper.id} 图表 ${figId} 缺字节数`);
          } else if (fig?.status === 'failed') {
            if (!isNonEmptyString(fig.error)) errors.push(`论文 ${paper.id} 图表 ${figId} 失败缺原因`);
          } else {
            errors.push(`论文 ${paper.id} 图表 ${figId} 状态非法`);
          }
        }
      }
    }
    const single = generated.readings?.single?.[paper.id];
    add(`single ${paper.id}`, checkReading(single, { paperId: paper.id, mode: 'single' }));
    const radar = generated.readings?.radar?.[paper.id];
    add(`radar ${paper.id}`, checkReading(radar, { paperId: paper.id, mode: 'radar' }));
  }

  const unresolvedIds = new Set();
  for (const item of generated.unresolvedCandidates || []) {
    if (!isNonEmptyString(item.paperId) || unresolvedIds.has(item.paperId)) {
      errors.push('待处理候选缺 paperId 或重复');
      continue;
    }
    unresolvedIds.add(item.paperId);
    if (includedIds.has(item.paperId)) errors.push(`候选 ${item.paperId} 同时出现在正式解读与待处理列表`);
    if (!['materials_missing', 'failed'].includes(item.status)) errors.push(`待处理候选 ${item.paperId} 状态非法`);
    if (!isNonEmptyString(item.reason)) errors.push(`待处理候选 ${item.paperId} 缺原因`);
    if (generated.readings?.single?.[item.paperId] || generated.readings?.radar?.[item.paperId]) {
      errors.push(`待处理候选 ${item.paperId} 不得生成正式解读`);
    }
  }

  for (const series of generated.series) {
    if (!isNonEmptyString(series.title)) errors.push(`串讲 ${series.id} 缺标题`);
    if (!isNonEmptyString(series.sharedProblem)) errors.push(`串讲 ${series.id} 缺共同问题`);
    if (!Array.isArray(series.paperIds) || series.paperIds.length < 2) {
      errors.push(`串讲 ${series.id} 少于两篇论文`);
      continue;
    }
    for (const paperId of series.paperIds) {
      if (!includedIds.has(paperId)) errors.push(`串讲 ${series.id} 引用了未正式解读的论文 ${paperId}`);
      const reading = generated.readings?.series?.[series.id]?.[paperId];
      add(`series ${series.id}/${paperId}`, checkReading(reading, { paperId, mode: 'series', seriesId: series.id }));
    }
    if (new Set(series.paperIds).size !== series.paperIds.length) errors.push(`串讲 ${series.id} 论文重复`);
    if (!Array.isArray(series.comparisonRows) || series.comparisonRows.length === 0) {
      errors.push(`串讲 ${series.id} 缺比较维度`);
    } else {
      for (const row of series.comparisonRows) {
        if (!isNonEmptyString(row.dimension)) errors.push(`串讲 ${series.id} 比较维度缺名称`);
        for (const paperId of series.paperIds) {
          if (!isNonEmptyString(row.values?.[paperId])) errors.push(`串讲 ${series.id} 维度 ${row.dimension} 缺 ${paperId} 的值`);
        }
      }
    }
    const boundary = series.evidenceBoundary;
    if (!boundary) {
      errors.push(`串讲 ${series.id} 缺证据边界说明`);
    } else {
      if (boundary.rankingPolicy !== 'no_unified_leaderboard') {
        errors.push(`串讲 ${series.id} 必须声明不排统一榜`);
      }
      if (!isNonEmptyString(boundary.note)) errors.push(`串讲 ${series.id} 缺证据边界文字`);
      for (const edge of boundary.inheritanceEdges || []) {
        if (!isNonEmptyString(edge?.evidenceRef)) {
          errors.push(`串讲 ${series.id} 存在没有证据的继承箭头`);
        }
      }
    }
    if (!Array.isArray(series.synthesis) || series.synthesis.length === 0) {
      errors.push(`串讲 ${series.id} 缺综合判断`);
    } else {
      for (const paragraph of series.synthesis) {
        if (!isNonEmptyString(paragraph)) errors.push(`串讲 ${series.id} 的综合判断含空段落`);
      }
    }
  }

  const sourceStatusById = new Map();
  for (const run of generated.sources || []) {
    if (!Object.hasOwn(SOURCE_STATUS, run.status)) errors.push(`来源 ${run.sourceId} 状态非法`);
    sourceStatusById.set(run.sourceId, run.status);
    if (run.status === 'failed' && !isNonEmptyString(run.error)) errors.push(`失败来源 ${run.sourceId} 缺错误信息`);
  }

  for (const item of generated.intel) {
    if (!Object.hasOwn(INTEL_KIND, item.kind)) errors.push(`情报 ${item.id} 类型非法`);
    if (!isNonEmptyString(item.id) || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(item.id)) {
      errors.push(`情报 id 非法（将用于详情页目录名）：${item.id}`);
    }
    if (!Object.hasOwn(VERIFICATION, item.verification)) errors.push(`情报 ${item.id} 核实状态非法`);
    if (!isNonEmptyString(item.title)) errors.push(`情报 ${item.id} 缺标题`);
    for (const field of ['whatHappened', 'whyItMatters', 'evidenceNote']) {
      if (!isNonEmptyString(item[field])) errors.push(`情报 ${item.id} 缺字段 ${field}`);
    }
    if (item.keyPoints !== undefined) {
      if (!Array.isArray(item.keyPoints) || item.keyPoints.some((point) => !isNonEmptyString(point))) {
        errors.push(`情报 ${item.id} 的 keyPoints 必须是非空字符串数组`);
      }
    }
    if (item.limitations !== undefined && !isNonEmptyString(item.limitations)) {
      errors.push(`情报 ${item.id} 的 limitations 必须是非空字符串`);
    }
    if (item.intelEnrichment !== undefined && (!item.intelEnrichment || typeof item.intelEnrichment !== 'object')) {
      errors.push(`情报 ${item.id} 的 intelEnrichment 必须是对象`);
    }
    if (item.watchlist !== undefined) {
      const groups = item.watchlist?.groups;
      if (!Array.isArray(groups)) {
        errors.push(`情报 ${item.id} 的 watchlist.groups 必须是数组`);
      } else {
        for (const group of groups) {
          const validGroup =
            group &&
            typeof group === 'object' &&
            isNonEmptyString(group.label) &&
            Array.isArray(group.terms) &&
            group.terms.length > 0 &&
            group.terms.every((term) => isNonEmptyString(term));
          if (!validGroup) errors.push(`情报 ${item.id} 的 watchlist 分组必须含非空 label 与非空 terms 数组`);
        }
      }
    }
    if (!Array.isArray(item.sources) || item.sources.length === 0) {
      errors.push(`情报 ${item.id} 没有来源`);
    } else {
      for (const source of item.sources) {
        if (!isNonEmptyString(source.name) || !/^https?:\/\//.test(source.url || '')) {
          errors.push(`情报 ${item.id} 来源缺名称或链接`);
        }
        if (isNonEmptyString(source.sourceId)) {
          if (!sourceStatusById.has(source.sourceId)) errors.push(`情报 ${item.id} 引用了未注册来源 ${source.sourceId}`);
          else if (sourceStatusById.get(source.sourceId) !== 'success') {
            errors.push(`情报 ${item.id} 引用了非成功来源 ${source.sourceId}`);
          }
        }
      }
      if (item.verification === 'corroborated' && item.sources.length < 2) {
        errors.push(`情报 ${item.id} 声称多来源交叉但只有 ${item.sources.length} 个来源`);
      }
    }
    if (!Array.isArray(item.directionIds) || item.directionIds.length === 0) errors.push(`情报 ${item.id} 缺方向`);
  }

  if (!Array.isArray(generated.topPicks)) {
    errors.push('topPicks 必须是数组');
  } else {
    if (new Set(generated.topPicks).size !== generated.topPicks.length) errors.push('topPicks 重复');
    for (const id of generated.topPicks) {
      if (!includedIds.has(id)) errors.push(`topPicks 含未正式解读论文 ${id}`);
    }
    if (!isNonEmptyString(generated.topPicksNote) || !generated.topPicksNote.includes('阅读顺序')) {
      errors.push('topPicksNote 必须说明只表示阅读顺序');
    }
  }

  const manifest = generated.manifest || {};
  const candidates = manifest.candidatePaperIds || [];
  if (manifest.candidatePolicy !== 'strict') errors.push('manifest.candidatePolicy 必须为 strict');
  if (new Set(candidates).size !== candidates.length) errors.push('候选清单有重复');
  const candidateSet = new Set(candidates);
  for (const id of includedIds) {
    if (!candidateSet.has(id)) errors.push(`严格候选模式：正式解读 ${id} 不在候选集合中（不允许额外加篇）`);
  }
  for (const id of unresolvedIds) {
    if (!candidateSet.has(id)) errors.push(`严格候选模式：待处理候选 ${id} 不在候选集合中`);
  }
  if (manifest.candidatesIn !== candidates.length) errors.push('manifest.candidatesIn 与候选 id 数量不一致');
  if (manifest.included !== includedIds.size) errors.push('manifest.included 与正式解读数量不一致');
  if (manifest.unresolved !== unresolvedIds.size) errors.push('manifest.unresolved 与待处理数量不一致');
  if (manifest.topPicksOrderOnly !== true) errors.push('manifest.topPicksOrderOnly 必须为 true');

  const ablationStatuses = new Set();
  for (const reading of Object.values(generated.readings?.radar || {})) {
    for (const section of reading.sections || []) {
      for (const block of section.blocks || []) {
        if (block.type === 'ablation') {
          for (const item of block.items || []) ablationStatuses.add(item.status);
        }
      }
    }
  }
  for (const status of Object.keys(ABLATION_STATUS)) {
    if (!ablationStatuses.has(status)) warnings.push(`本期没有任何“${ABLATION_STATUS[status].label}”消融条目；请确认是否确无此类情况`);
  }

  return { ok: errors.length === 0, errors, warnings };
}

async function pathExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

function figurePolicyFromOptions(options = {}) {
  const cfg = options.config?.site?.figures || options.figures || {};
  const mode = String(cfg.delivery || 'external').trim().toLowerCase() === 'inline' ? 'inline' : 'external';
  const baseUrl = mode === 'external' ? String(cfg.baseUrl || '').trim().replace(/\/+$/, '') : '';
  return { mode, baseUrl };
}

function isAllowedImageSrc(src, policy) {
  if (/^data:/i.test(src)) return true;
  if (policy.mode !== 'external' || !src) return false;
  if (src.startsWith('../../downloads/figures/')) return true;
  if (policy.baseUrl && src.startsWith(`${policy.baseUrl}/`)) return true;
  return false;
}

function assertSelfContained(html, label, errors, policy) {
  if (!html.includes('<style>')) errors.push(`${label} 未内联样式`);
  if (/<link[^>]+rel=["']stylesheet["']/i.test(html)) errors.push(`${label} 引用了外部样式表`);
  if (/<script[^>]+\bsrc=/i.test(html)) errors.push(`${label} 引用了外部脚本`);
  if (/@import\s+/i.test(html)) errors.push(`${label} 含 CSS @import`);
  if (/url\(\s*["']?https?:\/\//i.test(html)) errors.push(`${label} 含远程 CSS 资源`);
  if (/<(?:script|iframe)[^>]+src=["']https?:\/\//i.test(html)) errors.push(`${label} 含远程运行时资源`);
  for (const match of html.matchAll(/<img\b[^>]*\bsrc=["']([^"']*)["']/gi)) {
    if (!isAllowedImageSrc(match[1], policy)) {
      errors.push(`${label} 含不允许的图片地址（应为 data URI 或外链图表文件）：${match[1].slice(0, 80)}`);
    }
  }
}

export async function validateSite(outDir, generated, options = {}) {
  const errors = [];
  const warnings = [];
  const figurePolicy = figurePolicyFromOptions(options);
  const issue = generated.issue;
  if (!issue) return { ok: false, errors: ['validateSite 需要 generated.issue'], warnings };
  const read = async (relative) => {
    const file = path.join(outDir, relative);
    if (!(await pathExists(file))) {
      errors.push(`缺少站点文件：${relative}`);
      return null;
    }
    return fs.readFile(file, 'utf8');
  };

  for (const relative of ['index.html', 'assets/site.css', 'assets/site.js', 'sources/index.html', 'sources/health/index.html', 'radar/index.html', 'single/index.html', 'series/index.html']) {
    await read(relative);
  }
  for (const relative of ['favicon.svg', 'robots.txt', 'sitemap.xml', 'feed.xml', '404.html', 'assets/og-card.png']) {
    const file = path.join(outDir, relative);
    if (!(await pathExists(file))) errors.push(`缺少站点基础文件：${relative}`);
    else if ((await fs.stat(file)).size === 0) errors.push(`站点基础文件为空：${relative}`);
  }
  const healthHtml = await read('sources/health/index.html');
  if (healthHtml) {
    if (!healthHtml.includes('来源健康状态')) errors.push('sources/health 缺标题');
    for (const run of generated.sources) {
      if (!healthHtml.includes(`id="source-${run.sourceId}"`)) errors.push(`sources/health 缺来源 ${run.sourceId} 的健康行`);
    }
  }
  const home = await read('index.html');
  if (home) {
    for (const href of ['./radar/', './series/', './single/']) {
      if (!home.includes(`href="${href}"`)) errors.push(`首页缺少入口链接 ${href}`);
    }
    for (const needle of [
      'property="og:title"',
      'property="og:description"',
      'property="og:image"',
      'name="twitter:card"',
      'rel="canonical"',
      'rel="icon"',
      'type="application/rss+xml"',
    ]) {
      if (!home.includes(needle)) errors.push(`首页 head 缺少 SEO 元信息：${needle}`);
    }
  }
  const sitemap = await read('sitemap.xml');
  if (sitemap) {
    if (!sitemap.includes('<urlset')) errors.push('sitemap.xml 不是合法 urlset');
    if (!sitemap.includes(`/radar/${issue.date}/`)) errors.push(`sitemap.xml 缺少本期雷达页 radar/${issue.date}/`);
  }
  const robots = await read('robots.txt');
  if (robots) {
    if (!robots.includes('Sitemap:')) errors.push('robots.txt 缺少 Sitemap 声明');
    if (!robots.includes('/sitemap.xml')) errors.push('robots.txt 的 Sitemap 地址不指向 /sitemap.xml');
  }
  const feed = await read('feed.xml');
  if (feed) {
    if (!feed.includes('<rss version="2.0"')) errors.push('feed.xml 不是 RSS 2.0');
    if (!feed.includes(`/radar/${issue.date}/`)) errors.push('feed.xml 缺少本期雷达条目');
  }
  const notFound = await read('404.html');
  if (notFound) {
    if (!notFound.includes('noindex')) errors.push('404.html 缺少 noindex');
    if (!notFound.includes('<style>')) errors.push('404.html 未内联样式');
  }

  for (const paper of generated.papers) {
    const singleHtml = await read(`single/${paper.id}/index.html`);
    const radarHtml = await read(`radar/${issue.date}/index.html`);
    if (singleHtml) {
      assertSelfContained(singleHtml, `single/${paper.id}`, errors, figurePolicy);
      for (const section of generated.readings.single[paper.id].sections) {
        if (!singleHtml.includes(escapeHtml(section.title))) errors.push(`single/${paper.id} 缺章节：${section.title}`);
      }
      if (!singleHtml.includes('证据与限制')) errors.push(`single/${paper.id} 缺证据与限制区`);
      const htmlLabel = figurePolicy.mode === 'inline' ? '下载自包含 HTML' : '下载 HTML';
      if (!singleHtml.includes(htmlLabel)) errors.push(`single/${paper.id} 缺 HTML 下载按钮`);
    }
    const downloadHtml = await read(`downloads/html/single-${paper.id}.html`);
    if (downloadHtml) {
      assertSelfContained(downloadHtml, `下载 single-${paper.id}.html`, errors, figurePolicy);
      if (!downloadHtml.includes(escapeHtml(paper.title))) errors.push(`下载 single-${paper.id}.html 未覆盖论文标题`);
    }
    const singleMd = await read(`downloads/md/single-${paper.id}.md`);
    if (singleMd) {
      for (const section of generated.readings.single[paper.id].sections) {
        if (!singleMd.includes(section.title)) errors.push(`single-${paper.id}.md 缺章节：${section.title}`);
      }
      for (const item of generated.readings.single[paper.id].evidence) {
        if (!singleMd.includes(`[${item.id}]`)) errors.push(`single-${paper.id}.md 缺证据 ${item.id}`);
      }
    }
    const savedFigures = (paper.figures || []).filter((fig) => fig?.status === 'saved' && fig.savedPath);
    for (const fig of savedFigures) {
      const base = path.basename(fig.savedPath);
      const rel = `downloads/figures/${paper.id}/${base}`;
      if (!(await pathExists(path.join(outDir, rel)))) errors.push(`缺少论文图表文件：${rel}`);
    }
    if (savedFigures.length > 0) {
      if (singleHtml) {
        const externalSrc = (fig) => {
          const base = path.basename(fig.savedPath);
          return escapeHtml(figurePolicy.baseUrl ? `${figurePolicy.baseUrl}/${paper.id}/${base}` : `../../downloads/figures/${paper.id}/${base}`);
        };
        if (figurePolicy.mode === 'inline') {
          if (!singleHtml.includes('data:image/')) errors.push(`single/${paper.id} 未内嵌论文图表`);
        } else {
          for (const fig of savedFigures) {
            const src = externalSrc(fig);
            const needle = `src="${src}"`;
            if (!singleHtml.includes(needle)) errors.push(`single/${paper.id} 图表 ${fig.id} 未外链引用 ${src}`);
            if (radarHtml && !radarHtml.includes(needle)) errors.push(`radar/${issue.date} 图表 ${fig.id} 未外链引用 ${src}`);
            if (downloadHtml && !downloadHtml.includes(needle)) errors.push(`下载 single-${paper.id}.html 图表 ${fig.id} 未外链引用 ${src}`);
          }
        }
        for (const fig of savedFigures) {
          if (fig.caption && !singleHtml.includes(escapeHtml(fig.caption))) {
            errors.push(`single/${paper.id} 图表 ${fig.id} 缺图注`);
          }
          if (fig.sourceUrl && !singleHtml.includes(escapeHtml(fig.sourceUrl))) {
            errors.push(`single/${paper.id} 图表 ${fig.id} 缺原始出处`);
          }
        }
      }
      if (singleMd) {
        for (const fig of savedFigures) {
          const base = path.basename(fig.savedPath);
          const expectedRef =
            figurePolicy.mode !== 'inline' && figurePolicy.baseUrl
              ? `${figurePolicy.baseUrl}/${paper.id}/${base}`
              : `../figures/${paper.id}/${base}`;
          if (!singleMd.includes(expectedRef)) {
            errors.push(`single-${paper.id}.md 缺图表引用 ${expectedRef}`);
          }
        }
      }
    }
    if (radarHtml) {
      // 在循环里重复检查一次即可，这里只保证每个论文都出现
      if (!radarHtml.includes(escapeHtml(paper.title))) errors.push(`radar 页面缺论文 ${paper.id}`);
    }
  }

  const radarHtml = await read(`radar/${issue.date}/index.html`);
  if (radarHtml) {
    assertSelfContained(radarHtml, `radar/${issue.date}`, errors, figurePolicy);
    for (const candidate of generated.unresolvedCandidates) {
      if (!radarHtml.includes(escapeHtml(candidate.title))) errors.push(`radar 页面未展示材料不足候选 ${candidate.paperId}`);
    }
    for (const item of generated.intel) {
      if (!radarHtml.includes(escapeHtml(item.title))) errors.push(`radar 页面缺情报 ${item.id}`);
    }
    for (const run of generated.sources) {
      if (!radarHtml.includes(escapeHtml(run.name))) errors.push(`radar 页面缺来源状态 ${run.sourceId}`);
      if (!radarHtml.includes(SOURCE_STATUS[run.status].label)) errors.push(`radar 页面缺来源状态标签 ${run.status}`);
    }
  }
  const radarMd = await read(`downloads/md/radar-${issue.date}.md`);
  if (radarMd) {
    for (const paper of generated.papers) {
      if (!radarMd.includes(paper.title)) errors.push(`radar Markdown 缺论文 ${paper.id}`);
    }
    for (const item of generated.intel) {
      if (!radarMd.includes(item.title)) errors.push(`radar Markdown 缺情报 ${item.id}`);
    }
    for (const candidate of generated.unresolvedCandidates) {
      if (!radarMd.includes(candidate.title)) errors.push(`radar Markdown 缺材料不足候选 ${candidate.paperId}`);
    }
  }
  const radarDownload = await read(`downloads/html/radar-${issue.date}.html`);
  if (radarDownload) assertSelfContained(radarDownload, `radar-${issue.date}.html`, errors, figurePolicy);

  // 进展、动态与重大事件详情页：每条情报都有独立页面，雷达页与首页的卡片都要能点进去
  for (const item of generated.intel) {
    const detailHtml = await read(`intel/${item.id}/index.html`);
    if (detailHtml) {
      if (!detailHtml.includes(inlineHtml(item.title))) errors.push(`intel/${item.id} 缺标题`);
      if (!detailHtml.includes(escapeHtml(INTEL_KIND[item.kind].label))) errors.push(`intel/${item.id} 缺类型标签`);
      if (!detailHtml.includes(escapeHtml(VERIFICATION[item.verification].label))) {
        errors.push(`intel/${item.id} 缺核实状态标签`);
      }
      for (const field of ['whatHappened', 'whyItMatters', 'evidenceNote']) {
        if (!detailHtml.includes(inlineHtml(item[field]))) errors.push(`intel/${item.id} 缺字段 ${field}`);
      }
      if (item.limitations && !detailHtml.includes(inlineHtml(item.limitations))) {
        errors.push(`intel/${item.id} 缺字段 limitations`);
      }
      if (Array.isArray(item.keyPoints)) {
        for (const [index, point] of item.keyPoints.entries()) {
          if (!detailHtml.includes(inlineHtml(point))) errors.push(`intel/${item.id} 缺 keyPoints 第 ${index + 1} 条`);
        }
      }
      if (Array.isArray(item.watchlist?.groups)) {
        for (const group of item.watchlist.groups) {
          for (const term of group.terms || []) {
            if (!detailHtml.includes(escapeHtml(term))) errors.push(`intel/${item.id} 缺关注实体/动态词 ${term}`);
          }
        }
      }
      for (const source of item.sources) {
        if (!detailHtml.includes(escapeHtml(source.url))) errors.push(`intel/${item.id} 缺来源链接 ${source.name}`);
      }
      if (!detailHtml.includes(`../../radar/${issue.date}/#${escapeHtml(item.id)}`)) {
        errors.push(`intel/${item.id} 缺返回本期雷达链接`);
      }
      for (const source of item.sources) {
        if (source.sourceId && !detailHtml.includes(`../../sources/health/#source-${escapeHtml(source.sourceId)}`)) {
          errors.push(`intel/${item.id} 缺来源 ${source.sourceId} 的健康状态链接`);
        }
      }
      for (const source of item.sources) {
        if (source.sourceId && !detailHtml.includes(`../../sources/health/#source-${escapeHtml(source.sourceId)}`)) {
          errors.push(`intel/${item.id} 缺来源 ${source.sourceId} 的健康状态链接`);
        }
      }
    }
    if (radarHtml && !radarHtml.includes(`href="../../intel/${item.id}/"`)) {
      errors.push(`radar 页面缺情报 ${item.id} 的详情链接`);
    }
    if (home && home.includes(`id="${item.id}"`) && !home.includes(`href="./intel/${item.id}/"`)) {
      errors.push(`首页缺情报 ${item.id} 的详情链接`);
    }
  }

  for (const series of generated.series) {
    const html = await read(`series/${series.id}/index.html`);
    if (html) {
      assertSelfContained(html, `series/${series.id}`, errors, figurePolicy);
      if (!html.includes(escapeHtml(series.title))) errors.push(`series/${series.id} 缺标题`);
      for (const paperId of series.paperIds) {
        const paper = generated.papers.find((entry) => entry.id === paperId);
        if (paper && !html.includes(escapeHtml(paper.title))) errors.push(`series/${series.id} 缺论文 ${paperId}`);
        for (const section of generated.readings.series[series.id][paperId].sections) {
          if (!html.includes(escapeHtml(section.title))) errors.push(`series/${series.id}/${paperId} 缺章节 ${section.title}`);
        }
      }
      if (!html.includes('证据边界')) errors.push(`series/${series.id} 缺证据边界说明`);
    }
    const md = await read(`downloads/md/series-${series.id}.md`);
    if (md) {
      for (const paperId of series.paperIds) {
        const paper = generated.papers.find((entry) => entry.id === paperId);
        if (paper && !md.includes(paper.title)) errors.push(`series-${series.id}.md 缺论文 ${paperId}`);
      }
    }
    const download = await read(`downloads/html/series-${series.id}.html`);
    if (download) assertSelfContained(download, `series-${series.id}.html`, errors, figurePolicy);
  }

  if (options.library) {
    const libHome = await read('library/index.html');
    if (libHome) {
      for (const needle of ['学习资料库', 'href="./vla/"', 'href="./wam/"', 'data-filter-scope', '具身星图', 'id="lib-directions"', '按研究方向浏览', '资料库导航', 'class="sidebar lib-side"']) {
        if (!libHome.includes(needle)) errors.push(`资料库首页缺少内容：${needle}`);
      }
      if (libHome.includes('zhuyun97.github.io')) errors.push('资料库首页仍含指向参考站的外链');
    }
    if (home && !home.includes('href="./library/"')) errors.push('首页缺少学习资料库入口链接 href="./library/"');
    const llms = await read('llms.txt');
    if (llms) {
      for (const needle of ['# ', '学习资料库', 'library/', '具身星图']) {
        if (!llms.includes(needle)) errors.push(`llms.txt 缺少内容：${needle}`);
      }
    }
    for (const trackId of ['vla', 'wam']) {
      const overview = await read(`library/${trackId}/index.html`);
      if (overview) {
        for (const needle of ['<style>', '--accent: #125e9e', 'radar-library-read', 'data-cred-scope', 'data-cred-lens', 'md-body', '具身星图']) {
          if (!overview.includes(needle)) errors.push(`资料库 ${trackId} 总览页缺少内容：${needle}`);
        }
        if (overview.includes('<link rel="stylesheet"')) errors.push(`资料库 ${trackId} 总览页仍引用外链样式表（应内联样式，避免子资源加载失败时掉样式）`);
        if (overview.includes('zhuyun97.github.io')) errors.push(`资料库 ${trackId} 总览页仍含指向参考站的外链`);
      }
    }
    const libraryDir = path.join(outDir, 'library');
    if (await pathExists(libraryDir)) {
      const entries = await fs.readdir(libraryDir, { withFileTypes: true });
      let detailPages = 0;
      let archivePages = 0;
      for (const entry of entries) {
        if (!entry.isDirectory() || entry.name === 'assets') continue;
        const trackDir = path.join(libraryDir, entry.name);
        // 非主线 track 的 library/<direction>/index.html 是按内容归档的研究方向页（llm-foundations / agentic-ai / embodied-dynamics ...）
        if (!['vla', 'wam'].includes(entry.name)) {
          const archiveRelative = `library/${entry.name}/index.html`;
          const archiveHtml = await fs.readFile(path.join(outDir, archiveRelative), 'utf8').catch(() => null);
          if (archiveHtml !== null) {
            archivePages += 1;
            for (const needle of ['<style>', '--accent: #125e9e', 'radar-library-read', '研究方向归档', 'data-filter-scope', 'data-filter-card']) {
              if (!archiveHtml.includes(needle)) errors.push(`${archiveRelative} 缺少内容：${needle}`);
            }
            if (!archiveHtml.includes('href="../vla/') && !archiveHtml.includes('href="../wam/')) {
              errors.push(`${archiveRelative} 缺少资料库文档链接`);
            }
            if (archiveHtml.includes('<link rel="stylesheet"')) errors.push(`${archiveRelative} 仍引用外链样式表（应内联样式）`);
            if (archiveHtml.includes('zhuyun97.github.io')) errors.push(`${archiveRelative} 仍含指向参考站的外链`);
          }
        }
        for (const sub of await fs.readdir(trackDir, { withFileTypes: true })) {
          if (!sub.isDirectory()) continue;
          const relative = `library/${entry.name}/${sub.name}/index.html`;
          const html = await fs.readFile(path.join(outDir, relative), 'utf8').catch(() => null);
          if (html === null) continue;
          detailPages += 1;
          for (const needle of ['<style>', '--accent: #125e9e', 'md-body', 'lib-doc-foot', '回到页首', '具身星图']) {
            if (!html.includes(needle)) errors.push(`${relative} 缺少内容：${needle}`);
          }
          if (html.includes('内容来源与归属') || html.includes('参考仓库未附 LICENSE')) {
            errors.push(`${relative} 仍含已移除的来源与归属说明块`);
          }
          if (html.includes('打开参考站原文') || html.includes('打开参考站原页') || html.includes('>来源：<a ')) {
            errors.push(`${relative} 仍含跳转参考站的外链按钮`);
          }
          if (html.includes('zhuyun97.github.io')) errors.push(`${relative} 仍含指向参考站的外链（正文引用应降级为纯文本）`);
          if (html.includes('<link rel="stylesheet"')) errors.push(`${relative} 仍引用外链样式表（应内联样式）`);
          if (html.includes('<div class="md-mermaid-wrap"')) errors.push(`${relative} 含未渲染为图示的 Mermaid 源码块`);
          if (relative === 'library/vla/models-spec/index.html') {
            for (const needle of ['data-mmd-kind="flow"', 'data-mmd-static="1"', 'class="mmd-edges"', '<path class="mmd-edge', 'data-mmd-hint', 'mmd-group', 'mmd-node', '查看 Mermaid 源码']) {
              if (!html.includes(needle)) errors.push(`${relative} 图示缺少内容：${needle}`);
            }
            if (!/<div class="mmd-node [^"]*" data-node="[^"]+"[^>]*style="[^"]*left:\d/.test(html)) {
              errors.push(`${relative} 图示节点缺少构建期静态坐标（style 中应含 left/top/width/height）`);
            }
          }
          if (relative === 'library/vla/pi07/index.html' && !html.includes('mmd-seq-fig')) errors.push(`${relative} 缺少时序图步骤视图 mmd-seq-fig`);
          if (relative === 'library/vla/roadmap/index.html') {
            for (const needle of ['lib-road-board', 'lib-road-col', 'lib-road-legend', '前置：', 'lib-road-node--plain']) {
              if (!html.includes(needle)) errors.push(`${relative} 路线图缺少内容：${needle}`);
            }
            if (html.includes('data-read-key="library//"')) errors.push(`${relative} 路线图存在未解析的节点链接 data-read-key="library//"`);
            if (html.includes('↗ 参考站')) errors.push(`${relative} 路线图仍含指向参考站的节点标记`);
          }
        }
      }
      if (detailPages === 0) errors.push('资料库没有任何细读 / 专题详情页');
      if (archivePages === 0) errors.push('资料库缺少按研究方向归档页（library/<方向>/index.html）');
    }
    const siteJs = await read('assets/site.js');
    if (siteJs && (!siteJs.includes('function layoutLayers') || !siteJs.includes('data-mmd-static') || !siteJs.includes('setupScaling'))) {
      errors.push('assets/site.js 缺少 Mermaid 图示运行期布局 / 静态图示缩放代码');
    }
    const siteCss = await read('assets/site.css');
    if (siteCss && (!siteCss.includes('.mmd-toolbar') || !siteCss.includes('.lib-road-board') || !siteCss.includes('[data-mmd-static="1"]'))) {
      errors.push('assets/site.css 缺少图示 / 路线图样式');
    }
    const assetsDir = path.join(outDir, 'library', 'assets');
    if (!(await pathExists(assetsDir)) || (await fs.readdir(assetsDir)).length === 0) {
      errors.push('资料库缺少 library/assets 静态资源');
    }
  }

  return { ok: errors.length === 0, errors, warnings };
}
