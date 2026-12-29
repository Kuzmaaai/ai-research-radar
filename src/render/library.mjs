/**
 * 学习资料库（library）：把「具身星图 Embodied AI Atlas」（ZhuYun97/embodied-ai-learning）的
 * VLA / WAM 调研文档与数据层快照，渲染成本站的一个独立阅读区：
 *
 *   library/index.html            资料库首页（搜索 + 筛选 + 全部篇目）
 *   library/<track>/              主线总览（原报告页）
 *   library/<track>/<slug>/       论文细读 / 专题 / 速查页
 *   library/assets/**             文档引用的图片
 *   llms.txt                      站点与资料库的纯文本索引
 *
 * 设计约束：
 *  · 站点零依赖：Markdown 由 markdown-lite.mjs 渲染，参考站的 Vue 组件（谱系图 / 基准榜 /
 *    数据集图鉴 / 学习路线图）用其数据层快照渲染为静态 HTML。
 *  · 归属明确：每页页头页脚都只以纯文本标注来源与快照日期；正文链接全部在主站内互链，
 *    未收录页面与站外引用一律降级为纯文本，不产生指向参考站的外链。
 *  · 诚实呈现：⚠️ 自评 / ✅ 已核 / 待核 标记保留，并提供「可信度透镜」弱化或隐藏存疑内容；
 *    Mermaid 图因零依赖约束以源码块展示。
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { escapeHtml } from '../lib/util.mjs';
import {
  REF_SITE_BASE,
  assetRelFromSourceKey,
  imageSourceKey,
  relativeUrl,
  resolveRefTarget,
} from '../lib/library-refs.mjs';
import { normalizeAnchor, renderMarkdown } from './markdown-lite.mjs';
import { renderSiteDocument } from './reading.mjs';
import {
  LIBRARY_DIRECTION_ICONS,
  libraryDirectionPath,
  libraryDirectionCatalog,
  libraryDocDirections,
  libraryDocsForDirection,
} from './library-dirs.mjs';

const KIND_LABEL = {
  overview: '主线总览',
  guide: '阅读指南',
  paper: '论文细读',
  topic: '专题 · 速查',
};
const KIND_TOKEN = {
  overview: 'overview',
  guide: 'guide',
  paper: 'paper',
  topic: 'topic',
};
const TRACK_BADGE = { vla: 'badge-blue', wam: 'badge-ok' };
const TRACK_TOKEN = { vla: 'VLA', wam: 'WAM' };
const CRED_META = {
  verified: { label: '已核', cls: 'badge-ok' },
  self_reported: { label: '自评 ⚠️', cls: 'badge-warn' },
  sourced: { label: '转引来源', cls: 'badge-neutral' },
  unverified: { label: '待核', cls: 'badge-danger' },
};
const DATASET_TYPE_ORDER = ['真机', '人类视频', '仿真环境', '合成工具'];

function truncate(text, max = 96) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

async function listFilesRecursive(dir, base = dir, out = []) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT') return out;
    throw error;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await listFilesRecursive(full, base, out);
    else if (entry.isFile()) out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out.sort();
}

/** 读取 library-data/（由 scripts/import-library.mjs 生成的快照），无数据时返回 null */
export async function loadLibrary(root) {
  if (!root) return null;
  const dir = path.join(root, 'library-data');
  let metaText;
  let docsText;
  try {
    [metaText, docsText] = await Promise.all([
      fs.readFile(path.join(dir, 'library.json'), 'utf8'),
      fs.readFile(path.join(dir, 'docs.json'), 'utf8'),
    ]);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
  const meta = JSON.parse(metaText);
  const docs = JSON.parse(docsText).docs;
  const mediaFiles = new Set(await listFilesRecursive(path.join(dir, 'media')));

  const docByKey = new Map(docs.map((doc) => [doc.key, doc]));
  const docKeys = new Set(docByKey.keys());
  const trackIds = meta.tracks.map((track) => track.id);
  const origPathMap = new Map();
  for (const doc of docs) {
    origPathMap.set(
      doc.origPath,
      doc.kind === 'overview' ? { kind: 'track', track: doc.track } : { kind: 'doc', key: doc.key },
    );
  }

  const tracks = meta.tracks.map((track) => {
    const own = docs.filter((doc) => doc.track === track.id);
    const overview = own.find((doc) => doc.kind === 'overview') || null;
    const guide = own.find((doc) => doc.kind === 'guide') || null;
    const routeOrder = [...meta.reference.papers.routes];
    const paperDocs = own.filter((doc) => doc.kind === 'paper');
    const paperGroups = [];
    for (const route of routeOrder) {
      const items = paperDocs
        .filter((doc) => doc.route === route)
        .sort((a, b) => {
          if (a.date && b.date) return a.date.localeCompare(b.date) || a.display.localeCompare(b.display);
          if (a.date) return -1;
          if (b.date) return 1;
          return a.display.localeCompare(b.display);
        });
      if (items.length) paperGroups.push({ name: route, docs: items });
    }
    const loose = paperDocs.filter((doc) => !routeOrder.includes(doc.route));
    if (loose.length) paperGroups.push({ name: '未归类细读', docs: loose });
    const topicDocs = own.filter((doc) => doc.kind === 'topic');
    const topicOrder = meta.topicGroupOrder?.[track.id] || [];
    const groupNames = [...new Set([...topicOrder, ...topicDocs.map((doc) => doc.group)])];
    const topicGroups = groupNames
      .map((name) => ({ name, docs: topicDocs.filter((doc) => doc.group === name) }))
      .filter((group) => group.docs.length > 0);
    const orderedDocs = [overview, guide, ...paperGroups.flatMap((group) => group.docs), ...topicGroups.flatMap((group) => group.docs)].filter(Boolean);
    return { ...track, overview, guide, paperGroups, topicGroups, docs: orderedDocs, docCount: own.length };
  });

  return { meta, docs, docByKey, docKeys, trackIds, origPathMap, mediaFiles, tracks, trackById: new Map(tracks.map((track) => [track.id, track])) };
}

function joinExternalUrl(base, query, anchor) {
  const hashIndex = base.indexOf('#');
  let out = hashIndex >= 0 ? base.slice(0, hashIndex) : base;
  const existingHash = hashIndex >= 0 ? base.slice(hashIndex) : '';
  if (query && !out.includes('?')) out += query;
  out += existingHash;
  if (anchor && !out.includes('#')) out += anchor;
  return out;
}

function createDocTools(library, doc, pageUrl) {
  const trackSet = new Set(library.trackIds);
  // 指向参考站的地址：先尝试映射到本地已镜像的图片资源，否则降级为纯文本（不输出 <a>）
  const refSiteFallback = (rawUrl) => {
    const clean = String(rawUrl || '').split(/[?#]/)[0];
    if (clean.startsWith(REF_SITE_BASE)) {
      const rest = clean.slice(REF_SITE_BASE.length).replace(/^\/+/, '');
      const mediaRel = rest.replace(/^public\//, '');
      if (mediaRel && library.mediaFiles.has(mediaRel)) {
        const assetRel = assetRelFromSourceKey(`public/${mediaRel}`) || `assets/${mediaRel}`;
        return { href: relativeUrl(pageUrl, `library/${assetRel}`) };
      }
    }
    return { href: '#', plain: true };
  };
  const resolveLink = (rawHref) => {
    const target = resolveRefTarget(rawHref, {
      origDir: doc.origDir,
      origPathMap: library.origPathMap,
      docKeys: library.docKeys,
      trackIds: library.trackIds,
    });
    if (!target) {
      const fallback = refSiteFallback(rawHref);
      if (fallback.plain) return fallback;
      return { href: rawHref, external: /^https?:/i.test(rawHref) };
    }
    if (target.kind === 'anchor') return { href: target.anchor || '#' };
    if (target.kind === 'doc') {
      let anchor = target.anchor || '';
      if (anchor.startsWith('#')) {
        const index = docAnchorIndex(library, target.key);
        let decoded = anchor.slice(1);
        try {
          decoded = decodeURIComponent(decoded);
        } catch {
          /* 保留原样 */
        }
        if (index && !index.ids.has(decoded)) {
          const hit = index.alias.get(normalizeAnchor(decoded));
          if (hit) anchor = `#${hit}`;
        }
      }
      const suffix = `${target.query || ''}${anchor}`;
      return { href: relativeUrl(pageUrl, `library/${target.key}/`) + suffix };
    }
    if (target.kind === 'track') {
      if (!trackSet.has(target.track)) {
        return refSiteFallback(`${REF_SITE_BASE}/${target.track}/`);
      }
      let anchor = target.anchor || '';
      if (anchor.startsWith('#')) {
        const overview = library.trackById?.get(target.track)?.overview;
        const index = overview ? docAnchorIndex(library, overview.key) : null;
        let decoded = anchor.slice(1);
        try {
          decoded = decodeURIComponent(decoded);
        } catch {
          /* 保留原样 */
        }
        if (index && !index.ids.has(decoded)) {
          const hit = index.alias.get(normalizeAnchor(decoded));
          if (hit) anchor = `#${hit}`;
        }
      }
      return { href: relativeUrl(pageUrl, `library/${target.track}/`) + anchor };
    }
    if (target.kind === 'home') return { href: relativeUrl(pageUrl, 'library/') + (target.anchor || '') };
    let url = target.url || '';
    if (url.startsWith(REF_SITE_BASE)) {
      let rest = url.slice(REF_SITE_BASE.length);
      rest = rest.replace(/\.md(?=$|[#?])/i, '').replace(/\/index(?=$|[#?])/i, '/');
      url = `${REF_SITE_BASE}${rest}`;
      return refSiteFallback(url);
    }
    return { href: joinExternalUrl(url, target.query, target.anchor), external: true };
  };

  const resolveImage = (rawSrc) => {
    if (/^(https?:|data:)/i.test(rawSrc)) return null;
    const key = imageSourceKey(rawSrc, doc.origDir);
    if (key) {
      const assetRel = assetRelFromSourceKey(key);
      const mediaRel = assetRel ? assetRel.replace(/^assets\//, '') : null;
      if (mediaRel && library.mediaFiles.has(mediaRel)) {
        return { src: relativeUrl(pageUrl, `library/${assetRel}`) };
      }
      return { src: `${REF_SITE_BASE}/${key.replace(/^public\//, '')}` };
    }
    return { src: `${REF_SITE_BASE}/${String(rawSrc).replace(/^\/+/, '')}` };
  };

  const resolveWikiLink = (slug) => {
    const clean = String(slug).toLowerCase();
    const key = [`${doc.track}/${clean}`, `vla/${clean}`, `wam/${clean}`].find((candidate) => library.docKeys.has(candidate));
    if (!key) return null;
    const target = library.docByKey.get(key);
    return { href: relativeUrl(pageUrl, `library/${key}/`), label: target?.display || slug };
  };

  return { resolveLink, resolveImage, resolveWikiLink };
}

/* ----------------------------- 参考站组件 → 静态 HTML ----------------------------- */

function lineageHtml(library, trackId, pageUrl) {
  const track = library.trackById.get(trackId);
  if (!track) return '';
  const upper = TRACK_TOKEN[trackId];
  const rows = [];
  for (const route of library.meta.reference.papers.routes) {
    const papers = (library.meta.reference.papers.byRoute[route] || []).filter(
      (paper) => paper.track === upper && library.docByKey.has(`${trackId}/${paper.slug}`),
    );
    if (!papers.length) continue;
    const nodes = papers
      .map((paper) => {
        const href = relativeUrl(pageUrl, `library/${trackId}/${paper.slug}/`);
        return `<a class="lib-line-node" href="${escapeHtml(href)}" data-read-key="library/${trackId}/${paper.slug}/"><span class="lib-line-date">${paper.date ? escapeHtml(paper.date) : '日期待核'}</span><span class="lib-line-name">${escapeHtml(paper.display)}</span></a>`;
      })
      .join('');
    rows.push(`<div class="lib-line-row"><span class="lib-line-route">${escapeHtml(route)}</span><div class="lib-line-track">${nodes}</div></div>`);
  }
  return `<div class="lib-chart" role="group" aria-label="${upper} 论文谱系总览">
<p class="lib-chart-title">${upper} 论文谱系总览 · 按技术路线分行，线内按 arXiv 提交时间排列；点击节点进入细读</p>
${rows.join('\n')}
</div>`;
}

function leaderboardHtml(library, pageUrl) {
  const board = library.meta.reference.leaderboard;
  const byBenchmark = new Map();
  for (const entry of board.entries) {
    if (!byBenchmark.has(entry.benchmark)) byBenchmark.set(entry.benchmark, []);
    byBenchmark.get(entry.benchmark).push(entry);
  }
  const stat = board.stats || {};
  const tableFor = (benchmark, entries) => {
    const rows = [...entries]
      .sort((a, b) => String(a.split).localeCompare(String(b.split)) || String(a.protocol).localeCompare(String(b.protocol)) || Number(b.score) - Number(a.score))
      .map((entry) => {
        const key = `vla/${String(entry.modelSlug || '').toLowerCase()}`;
        const modelCell = library.docByKey.has(key)
          ? `<a href="${escapeHtml(relativeUrl(pageUrl, `library/${key}/`))}">${escapeHtml(entry.model)}</a>`
          : escapeHtml(entry.model);
        const cred = CRED_META[entry.credibility] || { label: entry.credibility || '—', cls: 'badge-neutral' };
        return `<tr><td><strong>${modelCell}</strong></td><td>${escapeHtml(entry.split || '—')}</td><td>${escapeHtml(entry.protocol || '—')}</td><td><strong>${escapeHtml(String(entry.score))}${escapeHtml(entry.unit || '')}</strong></td><td><span class="badge ${cred.cls}">${escapeHtml(cred.label)}</span></td><td>${escapeHtml(entry.source || '—')}${entry.note ? `<div class="lib-table-note">${escapeHtml(entry.note)}</div>` : ''}</td></tr>`;
      })
      .join('');
    return `<h3 class="lib-comp-h3">${escapeHtml(benchmark)}（${entries.length} 条）</h3><div class="table-wrap"><table class="md-table"><thead><tr><th>模型</th><th>Split</th><th>协议</th><th>成绩</th><th>可信度</th><th>来源 / 备注</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  };
  const catalogRows = (board.catalog || [])
    .map((item) => `<tr><td><strong>${escapeHtml(item.name)}</strong></td><td>${escapeHtml(item.category || '—')}</td><td>${escapeHtml(item.year || '—')}</td><td>${escapeHtml(item.scope || '—')}</td><td>${escapeHtml(item.metric || '—')}</td><td>${escapeHtml(item.readiness || '—')}</td></tr>`)
    .join('');
  const tables = [...byBenchmark].map(([benchmark, entries]) => tableFor(benchmark, entries)).join('\n');
  return `<div class="lib-comp lib-comp-leaderboard">
<p class="lib-chart-title">VLA 基准成绩榜 · 共 ${stat.total ?? board.entries.length} 条成绩、${stat.benchmarks ?? byBenchmark.size} 个基准、${stat.models ?? '—'} 个模型；严格按 split 展示，跨行不可直接比较</p>
${tables}
<h3 class="lib-comp-h3">基准目录（${(board.catalog || []).length} 个评测入口）</h3>
<div class="table-wrap"><table class="md-table"><thead><tr><th>基准</th><th>类别</th><th>年份</th><th>覆盖规模</th><th>指标</th><th>成熟度</th></tr></thead><tbody>${catalogRows}</tbody></table></div>
</div>`;
}

function datasetsHtml(library) {
  const dataset = library.meta.reference.datasets;
  const byType = new Map();
  for (const entry of dataset.entries) {
    if (!byType.has(entry.type)) byType.set(entry.type, []);
    byType.get(entry.type).push(entry);
  }
  const types = [...new Set([...DATASET_TYPE_ORDER, ...byType.keys()])].filter((type) => byType.has(type));
  const sections = types
    .map((type) => {
      const rows = byType
        .get(type)
        .map((entry) => {
          const cred = CRED_META[entry.credibility] || { label: entry.credibility || '—', cls: 'badge-neutral' };
          const name = entry.link
            ? `<a class="md-link-ext" href="${escapeHtml(entry.link)}" target="_blank" rel="noopener noreferrer">${escapeHtml(entry.name)}</a>`
            : escapeHtml(entry.name);
          return `<tr><td><strong>${name}</strong></td><td>${escapeHtml(entry.year || '—')}</td><td>${escapeHtml(entry.institution || '—')}</td><td>${escapeHtml(entry.embodiment || '—')}</td><td>${escapeHtml(entry.scale || '—')}</td><td>${escapeHtml(entry.modality || '—')}</td><td>${escapeHtml(entry.license || '—')}</td><td>${escapeHtml((entry.usedBy || []).join('、') || '—')}</td><td><span class="badge ${cred.cls}">${escapeHtml(cred.label)}</span></td><td>${escapeHtml(entry.source || '—')}</td></tr>`;
        })
        .join('');
      return `<h3 class="lib-comp-h3">${escapeHtml(type)}（${byType.get(type).length} 条）</h3><div class="table-wrap"><table class="md-table"><thead><tr><th>名称</th><th>年份</th><th>机构</th><th>本体 / 形态</th><th>规模</th><th>模态</th><th>许可</th><th>被谁使用</th><th>可信度</th><th>来源</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    })
    .join('\n');
  return `<div class="lib-comp lib-comp-datasets"><p class="lib-chart-title">具身数据集与仿真环境图鉴 · 共 ${dataset.entries.length} 条（真机 ${byType.get('真机')?.length || 0} / 人类视频 ${byType.get('人类视频')?.length || 0} / 仿真环境 ${byType.get('仿真环境')?.length || 0} / 合成工具 ${byType.get('合成工具')?.length || 0}）；静态表按类型分组</p>${sections}</div>`;
}

const ROADMAP_TRACK_KEY = { 通用: 'general', VLA: 'vla', WAM: 'wam', 数据: 'data', 训练评测: 'eval', 工程: 'eng' };
const ROADMAP_TRACKS = ['通用', 'VLA', 'WAM', '数据', '训练评测', '工程'];

function roadmapHtml(library, pageUrl) {
  const roadmap = library.meta.reference.roadmap;
  const stages = ['基础', '核心', '进阶', '前沿'];
  const resolveNode = (node) => {
    const link = String(node.link || '');
    const plain = () => ({ plain: true, readKey: '', external: false });
    let m;
    let key = null;
    if ((m = /^\/(vla|wam)\/papers\/([\w.-]+)/.exec(link))) key = `${m[1]}/${m[2]}`;
    else if ((m = /^\/(vla|wam)\/guide\/?$/.exec(link))) key = `${m[1]}/guide`;
    else if ((m = /^\/(vla|wam)\/?$/.exec(link))) key = `${m[1]}/index`;
    if (!key || !library.docByKey.has(key)) return plain();
    const route = key.endsWith('/index') ? `library/${key.split('/')[0]}/` : `library/${key}/`;
    return { href: relativeUrl(pageUrl, route), readKey: `library/${key}/`, external: false };
  };
  const labelById = new Map(roadmap.nodes.map((node) => [node.id, node.label]));
  const legend = ROADMAP_TRACKS.map((track) => `<span class="lib-road-legend-item lib-road-track--${ROADMAP_TRACK_KEY[track]}">${escapeHtml(track)}</span>`).join('');
  const columns = stages
    .map((stage, stageIndex) => {
      const nodes = roadmap.nodes.filter((node) => node.stage === stage);
      if (!nodes.length) return '';
      const cards = nodes
        .map((node) => {
          const target = resolveNode(node);
          const prereq = (node.prereq || []).map((id) => labelById.get(id) || id).join('、');
          const trackKey = ROADMAP_TRACK_KEY[node.track] || 'general';
          const readKey = target.readKey ? ` data-read-key="${escapeHtml(target.readKey)}"` : '';
          const inner = `<span class="lib-road-node-top"><span class="lib-road-stage">${escapeHtml(node.track)}</span></span>
<strong>${escapeHtml(node.label)}</strong>
<span class="lib-road-desc">${escapeHtml(node.description || '')}</span>
${prereq ? `<span class="lib-road-prereq">← 前置：${escapeHtml(prereq)}</span>` : ''}`;
          if (target.plain) {
            return `<div class="lib-road-node lib-road-node--plain lib-road-track--${trackKey}">${inner}</div>`;
          }
          return `<a class="lib-road-node lib-road-track--${trackKey}" href="${escapeHtml(target.href)}"${readKey}>
${inner}
</a>`;
        })
        .join('');
      return `<section class="lib-road-col">
<header class="lib-road-col-head"><span class="lib-road-col-step">阶段 ${stageIndex + 1}</span><h3 class="lib-road-col-title">${escapeHtml(stage)}</h3><small class="lib-road-col-count">${nodes.length} 个节点</small></header>
<div class="lib-road-col-body">${cards}</div>
</section>`;
    })
    .filter(Boolean)
    .join('\n');
  return `<div class="lib-comp lib-comp-roadmap"><p class="lib-chart-title">具身智能学习路线图 · 共 ${roadmap.nodes.length} 个节点，按 4 个阶段（基础 → 核心 → 进阶 → 前沿）分列、按 6 条轨道着色，箭头为学习推进方向，节点标注前置依赖并指向站内资料库页面；未收录在本资料库内的节点不再外链，以纯文本卡片展示</p>
<div class="lib-road-legend">${legend}</div>
<div class="lib-road-board">${columns}</div>
</div>`;
}

/* --------------------------------- 页面模板 --------------------------------- */

function renderToc(toc, { title = '本页目录' } = {}) {
  if (!toc.length) return '';
  const links = toc
    .map((item) => `<a class="lib-toc-l${item.level}" href="#${escapeHtml(item.id)}">${escapeHtml(item.text)}</a>`)
    .join('');
  return `<nav class="toc lib-toc" aria-label="${escapeHtml(title)}"><p class="toc-title">${escapeHtml(title)}</p>${links}</nav>`;
}

function renderLibrarySidebar(library, { pageUrl, currentKey, config = null }) {
  const rel = (url) => relativeUrl(pageUrl, url);
  const parts = [];
  parts.push(`<div class="directory-heading"><h2>资料库导航</h2><span>LIBRARY</span></div>`);
  parts.push(`<nav class="directory-links lib-nav" aria-label="学习资料库导航">`);
  parts.push(`<p class="directory-divider">总览 · Overview</p>`);
  parts.push(
    `<a class="dir-item${currentKey === 'library' ? ' is-active' : ''}" href="${escapeHtml(rel('library/'))}"><span class="dir-icon" aria-hidden="true">📚</span><span class="dir-body"><span class="dir-title">资料库首页<small>Library</small></span><span class="dir-desc">全部篇目与速查入口</span></span></a>`,
  );
  if (config) {
    const catalog = libraryDirectionCatalog(library, config);
    if (catalog.length) {
      parts.push(`<p class="directory-divider">研究方向 · Directions</p>`);
      for (const entry of catalog) {
        const active = entry.isTrack ? currentKey === `${entry.id}/index` : currentKey === `dir:${entry.id}`;
        const readKey = entry.isTrack ? ` data-read-key="library/${entry.id}/"` : '';
        const scopeLabel = entry.isTrack ? '主线总览' : '按内容归档';
        parts.push(
          `<a class="dir-item${active ? ' is-active' : ''}" href="${escapeHtml(rel(libraryDirectionPath(entry.id)))}"${readKey}><span class="dir-icon" aria-hidden="true">${entry.icon}</span><span class="dir-body"><span class="dir-title">${escapeHtml(entry.name)}<small>${escapeHtml(entry.id)}</small></span><span class="dir-desc">${scopeLabel} · ${entry.docs.length} 篇</span></span><span class="dir-count">${entry.docs.length}</span></a>`,
        );
      }
    }
  }
  for (const track of library.tracks) {
    parts.push(`<p class="directory-divider">${escapeHtml(TRACK_TOKEN[track.id])} 调研 · ${escapeHtml(track.name)}</p>`);
    const groupHtml = (label, groups) =>
      groups
        .map((group) => {
          const containsCurrent = group.docs.some((doc) => doc.key === currentKey);
          const items = group.docs
            .map((doc) => {
              const href = rel(`library/${doc.track}/${doc.slug}/`);
              return `<a class="lib-nav-item${doc.key === currentKey ? ' is-current' : ''}" href="${escapeHtml(href)}" data-read-key="library/${doc.key}/">${escapeHtml(truncate(doc.display || doc.title, 26))}</a>`;
            })
            .join('');
          return `<details class="lib-nav-group"${containsCurrent ? ' open' : ''}><summary><span>${escapeHtml(label(group))}</span><span class="lib-nav-count">${group.docs.length}</span></summary><div class="lib-nav-group-body">${items}</div></details>`;
        })
        .join('');
    parts.push(groupHtml((group) => `细读 · ${group.name}`, track.paperGroups));
    if (track.topicGroups.length) parts.push(groupHtml((group) => `专题 · ${group.name}`, track.topicGroups));
  }
  parts.push(`<p class="directory-divider">关联入口 · Elsewhere</p>`);
  parts.push(`<a class="dir-item" href="${escapeHtml(rel('radar/'))}"><span class="dir-icon" aria-hidden="true">📡</span><span class="dir-body"><span class="dir-title">每日雷达<small>Radar</small></span><span class="dir-desc">回到本站每日更新</span></span></a>`);
  const currentTrack = library.tracks.find((track) => currentKey.startsWith(`${track.id}/`));
  if (currentTrack) {
    parts.push(
      `<a class="lib-nav-item lib-nav-cross" href="${escapeHtml(rel('single/'))}?dir=${encodeURIComponent(currentTrack.id)}">↔ 该方向单篇精读（每日更新）</a>`,
      `<a class="lib-nav-item lib-nav-cross" href="${escapeHtml(rel('radar/'))}#dir-${escapeHtml(currentTrack.id)}">↔ 该方向各期雷达</a>`,
    );
  }
  parts.push(`</nav>`);
  return `<aside class="sidebar lib-side">${parts.join('\n')}</aside>`;
}

function renderCredStat(html) {
  const self = (html.match(/cred cred-self/g) || []).length;
  const pending = (html.match(/cred cred-pending/g) || []).length;
  const ok = (html.match(/cred cred-ok/g) || []).length;
  return `本页 ⚠️ 自评 ${self} 处 · 待核 ${pending} 处 · ✅ 已核 ${ok} 处`;
}

/** 目标文档的标题 id 索引（按去标点归一化匹配跨文档锚点，修复手写锚点与标题标点/编号差异） */
function docAnchorIndex(library, key) {
  const target = library.docByKey.get(key);
  if (!target) return null;
  if (!target.__anchorIndex) {
    const rendered = renderMarkdown(target.markdown || '', {});
    const ids = new Set(rendered.headings.map((h) => h.id));
    const alias = new Map(rendered.headings.map((h) => [normalizeAnchor(h.id), h.id]));
    target.__anchorIndex = { ids, alias };
  }
  return target.__anchorIndex;
}

function renderLibraryDocPage({ library, doc, config }) {
  const isOverview = doc.kind === 'overview';
  // 文档详情页位于 library/<track>/<slug>/（深度 3），总览页位于 library/<track>/（深度 2）
  const root = isOverview ? '../../' : '../../../';
  const pageUrl = isOverview ? `library/${doc.track}/` : `library/${doc.track}/${doc.slug}/`;
  const track = library.trackById.get(doc.track);
  const tools = createDocTools(library, doc, pageUrl);
  const componentHtml = (tag, attrs) => {
    if (tag === 'LineageMap') return lineageHtml(library, attrs.track || doc.track, pageUrl);
    if (tag === 'BenchmarkBoard') return leaderboardHtml(library, pageUrl);
    if (tag === 'DatasetCatalog') return datasetsHtml(library);
    if (tag === 'RoadmapGraph') return roadmapHtml(library, pageUrl);
    return '';
  };
  const rendered = renderMarkdown(doc.markdown, {
    ...tools,
    renderComponent: componentHtml,
  });

  const rel = (url) => relativeUrl(pageUrl, url);
  const ordered = track.docs.filter((entry) => entry.kind !== 'overview');
  const index = ordered.findIndex((entry) => entry.key === doc.key);
  const prevDoc = index > 0 ? ordered[index - 1] : null;
  const nextDoc = index >= 0 && index < ordered.length - 1 ? ordered[index + 1] : index === -1 && ordered.length ? ordered[0] : null;
  const pagerLink = (entry, direction) =>
    entry
      ? `<a class="lib-pager-link lib-pager-${direction}" href="${escapeHtml(rel(`library/${entry.track}/${entry.slug}/`))}"><span class="lib-pager-label">${direction === 'prev' ? '← 上一篇' : '下一篇 →'}</span><strong>${escapeHtml(truncate(entry.title, 40))}</strong></a>`
      : '<span></span>';

  const crumbs = [
    `<a href="${escapeHtml(root)}index.html">首页</a>`,
    `<a href="${escapeHtml(rel('library/'))}">学习资料库</a>`,
    `<a href="${escapeHtml(rel(`library/${track.id}/`))}">${escapeHtml(track.name)}</a>`,
    isOverview ? '<span>总览</span>' : `<span>${escapeHtml(truncate(doc.title, 42))}</span>`,
  ].join('<span class="lib-crumb-sep">/</span>');

  const archiveDirs = libraryDocDirections(doc, config).filter((id) => id !== doc.track);
  const archiveBadges = archiveDirs
    .map((id) => {
      const direction = config.directionById?.get(id);
      return `<a class="badge badge-blue lib-dir-link" href="${escapeHtml(rel(libraryDirectionPath(id)))}" title="按内容归档的研究方向">${LIBRARY_DIRECTION_ICONS[id] || '📄'} ${escapeHtml(direction?.name || id)} · 归档方向</a>`;
    })
    .join('');
  const metaBadges = [
    `<span class="badge ${TRACK_BADGE[doc.track] || 'badge-neutral'}">${TRACK_TOKEN[doc.track]}</span>`,
    archiveBadges,
    `<span class="badge badge-neutral">${escapeHtml(KIND_LABEL[doc.kind] || doc.kind)}</span>`,
    doc.group ? `<span class="badge badge-neutral">${escapeHtml(doc.group)}</span>` : '',
    doc.date ? `<span class="badge badge-neutral">${escapeHtml(doc.date)}</span>` : '',
    doc.arxivId
      ? `<a class="badge badge-blue" href="https://arxiv.org/abs/${escapeHtml(doc.arxivId)}" target="_blank" rel="noopener noreferrer">arXiv:${escapeHtml(doc.arxivId)}</a>`
      : '',
  ]
    .filter(Boolean)
    .join('');

  const hero = isOverview
    ? `<section class="hero lib-hero lib-hero-track">
<p class="kicker">LIBRARY TRACK · ${escapeHtml(track.en)}</p>
<h1 class="page-title">${escapeHtml(track.name)}</h1>
<p class="page-lead">${escapeHtml(doc.description || '')}</p>
<ul class="hero-stats"><li><strong>${track.docCount}</strong>收录篇目</li><li><strong>${track.paperGroups.reduce((sum, group) => sum + group.docs.length, 0)}</strong>论文细读</li><li><strong>${track.paperGroups.length}</strong>技术路线</li></ul>
<div class="btn-row"><a class="btn" href="${escapeHtml(rel('library/'))}">返回资料库首页</a><a class="btn" href="${escapeHtml(rel(`library/${track.id === 'vla' ? 'wam' : 'vla'}/`))}">${track.id === 'vla' ? '转到 WAM 调研' : '转到 VLA 调研'}</a><a class="btn" href="${escapeHtml(rel('single/'))}?dir=${encodeURIComponent(track.id)}">该方向单篇精读 →</a><a class="btn" href="${escapeHtml(rel('radar/'))}#dir-${escapeHtml(track.id)}">该方向各期雷达 →</a></div>
</section>`
    : '';

  const header = `<header class="lib-doc-head${isOverview ? ' lib-doc-head--embedded' : ''}">
${isOverview ? '' : `<p class="kicker">${escapeHtml(track.en)} · ${escapeHtml(KIND_LABEL[doc.kind] || '')}</p>`}
${isOverview ? '' : `<h1 class="lib-doc-title">${escapeHtml(doc.title)}</h1>`}
${!isOverview && doc.description ? `<p class="lib-doc-desc">${escapeHtml(doc.description)}</p>` : ''}
<div class="lib-doc-meta">
${metaBadges}
<span class="lib-doc-meta-text">来源：${escapeHtml(library.meta.source.name)}（${escapeHtml(library.meta.source.author)}）</span>
<span class="lib-doc-meta-text">约 ${doc.readMinutes} 分钟</span>
<span class="lib-doc-meta-text">导入快照 ${escapeHtml(library.meta.source.snapshotDate)}</span>
</div>
<div class="lib-tools">
<div class="lib-lens" role="group" aria-label="可信度透镜">
<span class="lib-tool-label">可信度透镜</span>
<button type="button" data-cred-lens="all" aria-pressed="true">全部</button>
<button type="button" data-cred-lens="dim" aria-pressed="false">弱化存疑</button>
<button type="button" data-cred-lens="verified" aria-pressed="false">仅看已核</button>
<span class="lib-lens-stat" data-cred-stat>${escapeHtml(renderCredStat(rendered.html))}</span>
</div>
<div class="lib-tool-actions">
<button type="button" data-focus-toggle aria-pressed="false">专注阅读</button>
<button type="button" data-read-toggle data-read-key="library/${escapeHtml(doc.key)}/" aria-pressed="false">标记已读</button>
</div>
</div>
</header>`;

  const body = `<div class="home-layout lib-layout" data-cred-scope data-cred-lens="all">
${renderLibrarySidebar(library, { pageUrl, currentKey: doc.key, config })}
<main class="home-main lib-main">
${hero}
<nav class="lib-crumbs" aria-label="面包屑">${crumbs}</nav>
<article class="lib-doc" id="top">
${header}
<div class="md-body vp-doc" data-cred-body>
${rendered.html}
</div>
<footer class="lib-doc-foot">
<div class="lib-pager">${pagerLink(prevDoc, 'prev')}${pagerLink(nextDoc, 'next')}</div>
<div class="lib-doc-links"><a href="${escapeHtml(rel('library/'))}">返回资料库首页</a><span>·</span><a href="#top">回到页首</a></div>
</footer>
</article>
</main>
<aside class="lib-toc-col">
${renderToc(rendered.toc)}
<button type="button" class="lib-back-top-inline" data-back-top>回到页首 ↑</button>
</aside>
</div>
<div class="md-lightbox" data-lightbox hidden><button type="button" class="md-lightbox-close" data-lightbox-close aria-label="关闭大图">✕ 关闭</button><img alt=""><p class="md-lightbox-caption"></p></div>`;

  return renderSiteDocument({
    title: isOverview ? `${track.name} · 学习资料库` : doc.title,
    description: doc.description || `学习资料库：${doc.title}`,
    root,
    active: 'library',
    body,
    config,
    canonicalPath: pageUrl,
  });
}

function renderLibraryHome({ library, config }) {
  const root = '../';
  const stats = library.meta.stats;
  const tokenOfDoc = (doc) => {
    const tokens = [doc.track, KIND_TOKEN[doc.kind] || doc.kind];
    if (doc.kind === 'overview') tokens.push('guide');
    if (doc.kind === 'topic') tokens.push('topic');
    if (doc.kind === 'paper') tokens.push('paper');
    return [...new Set(tokens)].join(' ');
  };
  const cardOfDoc = (doc) => {
    const href = `./${doc.track}/${doc.slug}/`;
    const searchText = [doc.title, doc.display, doc.description, doc.group, TRACK_TOKEN[doc.track], KIND_LABEL[doc.kind]]
      .join(' ')
      .toLowerCase();
    const metaParts = [
      doc.date ? escapeHtml(doc.date) : '',
      doc.arxivId ? `arXiv:${escapeHtml(doc.arxivId)}` : '',
      `约 ${doc.readMinutes} 分钟`,
    ].filter(Boolean);
    return `<a class="card lib-card" href="${escapeHtml(href)}" data-filter-card data-directions="${escapeHtml(tokenOfDoc(doc))}" data-search="${escapeHtml(searchText)}" data-read-key="library/${escapeHtml(doc.key)}/">
<div class="card-topline"><span class="badge ${TRACK_BADGE[doc.track] || 'badge-neutral'}">${TRACK_TOKEN[doc.track]}</span><span class="badge badge-neutral">${escapeHtml(doc.kind === 'paper' ? doc.group : KIND_LABEL[doc.kind] || doc.kind)}</span>${doc.kind === 'topic' ? `<span class="badge badge-neutral">${escapeHtml(doc.group)}</span>` : ''}<span class="lib-read-badge">已读</span></div>
<h3>${escapeHtml(doc.title)}</h3>
<p>${escapeHtml(truncate(doc.description || ''))}</p>
<div class="meta-row"><span>${metaParts.join(' · ')}</span></div>
</a>`;
  };
  const trackSections = library.tracks
    .map((track) => {
      const groupBlock = (heading, groups) =>
        groups
          .map(
            (group) => `<h3 class="lib-group-title">${escapeHtml(heading(group))}<span>${group.docs.length}</span></h3><div class="lib-cards">${group.docs.map(cardOfDoc).join('\n')}</div>`,
          )
          .join('\n');
      return `<section class="content-section lib-track-section" id="lib-${track.id}">
<div class="section-heading"><h2>${track.icon} ${escapeHtml(track.name)}</h2><p>${escapeHtml(track.en)} · ${track.docCount} 篇（细读 ${track.paperGroups.reduce((sum, group) => sum + group.docs.length, 0)} 篇 / 专题 ${track.topicGroups.reduce((sum, group) => sum + group.docs.length, 0)} 篇）· <a href="./${track.id}/">进入总览报告 →</a></p></div>
${groupBlock((group) => `论文细读 · ${group.name}`, track.paperGroups)}
${groupBlock((group) => `专题与速查 · ${group.name}`, track.topicGroups)}
</section>`;
    })
    .join('\n');

  const quickLinks = [
    ['library/vla/', '🤖', 'VLA 调研总览', '视觉-语言-动作模型发展深度调研报告（55 篇细读 + 25 篇专题）'],
    ['library/wam/', '🌍', 'WAM 调研总览', '世界-行动模型：联合预测未来状态与动作（33 篇细读 + 模型规格对比）'],
  ];
  const findDocHref = (trackId, slug) => (library.docByKey.has(`${trackId}/${slug}`) ? `./${trackId}/${slug}/` : '');
  const shortcuts = [
    [findDocHref('vla', 'getting-started'), '🚀', '具身入门', '5 分钟上手：什么是具身智能 / VLA / WAM'],
    [findDocHref('vla', 'roadmap'), '🗺️', '学习路线图', '多轨、带前置依赖的图形化学习地图'],
    [findDocHref('vla', 'glossary'), '📖', '术语速查表', 'VLA / WAM 常见术语一句话解释'],
    [findDocHref('vla', 'models-spec'), '📊', 'VLA 全模型规格对比', '横向对比大表：机构、范式、主干、数据、结果'],
    [findDocHref('vla', 'leaderboard'), '🏆', 'VLA 基准成绩榜', 'SimplerEnv / LIBERO / CALVIN / RoboCasa 按 split 展示'],
    [findDocHref('vla', 'datasets-catalog'), '🗂️', '数据集与仿真图鉴', '真机 / 人类视频 / 仿真环境 / 合成工具'],
    [findDocHref('vla', 'benchmarks'), '🧪', 'VLA 评测基准全景', '仿真、真机竞技场、具身推理与 VLN 评测'],
    [findDocHref('vla', 'timeline'), '📅', '发展时间线', '2022 → 2026 双主线里程碑速查'],
  ].filter((entry) => entry[0]);
  const shortcutHtml = shortcuts
    .map(
      ([href, icon, title, desc]) => `<a class="card lib-shortcut" href="${escapeHtml(href)}"><span class="lib-shortcut-icon" aria-hidden="true">${icon}</span><span class="lib-shortcut-title">${escapeHtml(title)}</span><span class="lib-shortcut-desc">${escapeHtml(desc)}</span></a>`,
    )
    .join('\n');

  const directionCatalog = libraryDirectionCatalog(library, config);
  const trackDirectionNames = directionCatalog.filter((entry) => entry.isTrack).map((entry) => entry.name);
  const archiveDirectionNames = directionCatalog.filter((entry) => !entry.isTrack).map((entry) => entry.name);
  const directionSection = directionCatalog.length
    ? `<section class="content-section" id="lib-directions">
<div class="section-heading"><h2>按研究方向浏览</h2><p>按内容归档到站点已有研究方向 · 共 ${directionCatalog.length} 个方向</p></div>
<p class="note-line">资料库文档按主题归档到站点已有的研究方向（主线 ${escapeHtml(trackDirectionNames.join(' / ') || 'VLA / WAM')}${archiveDirectionNames.length ? `；按内容补充归档 ${escapeHtml(archiveDirectionNames.join(' / '))}` : ''}）。每篇文档页头标出归档方向，各方向页同时汇总该方向的单篇精读、各期雷达与同方向串讲入口。</p>
<div class="lib-shortcuts">${directionCatalog
      .map(
        (entry) =>
          `<a class="card lib-shortcut" href="./${escapeHtml(entry.id)}/"><span class="lib-shortcut-icon" aria-hidden="true">${entry.icon}</span><span class="lib-shortcut-title">${escapeHtml(entry.name)}</span><span class="lib-shortcut-desc">${entry.isTrack ? '主线总览' : '方向归档'} · ${entry.docs.length} 篇${entry.description ? ` · ${escapeHtml(truncate(entry.description, 34))}` : ''}</span></a>`,
      )
      .join('\n')}</div>
</section>`
    : '';

  const body = `<div class="home-layout lib-layout lib-layout--wide lib-home" id="top">
${renderLibrarySidebar(library, { pageUrl: 'library/', currentKey: 'library', config })}
<main class="home-main lib-main" data-filter-scope>
<section class="hero lib-hero">
<p class="kicker">LEARNING LIBRARY · 学习资料库</p>
<h1 class="page-title">学习资料库</h1>
<p class="page-lead">具身智能（VLA 视觉-语言-动作模型 / WAM 世界-行动模型）的系统化调研镜像：${stats.papers} 篇论文细读 + ${stats.topics} 篇专题速查，含路线图谱、全模型规格对比、基准榜、数据集图鉴与学习路线图。内容导入自开源项目「${escapeHtml(library.meta.source.name)}」，静态镜像、站内互链、保留原作者的 ⚠️ 自评 / ✅ 已核 / 待核 可信度标注。</p>
<div class="btn-row"><a class="btn btn-primary" href="./vla/">进入 VLA 调研</a><a class="btn" href="./wam/">进入 WAM 调研</a><a class="btn" href="${escapeHtml(findDocHref('vla', 'getting-started') || './vla/')}">新手入门</a><a class="btn" href="${escapeHtml(findDocHref('vla', 'roadmap') || './vla/')}">学习路线图</a></div>
<ul class="hero-stats"><li><strong>${stats.docs}</strong>收录篇目</li><li><strong>${stats.papers}</strong>论文细读</li><li><strong>${stats.topics}</strong>专题与速查</li><li><strong>${stats.images}</strong>张插图</li></ul>
</section>
<div class="search-panel">
<div class="search-box">
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg>
<input type="search" data-filter-input placeholder="搜索篇目、模型名、专题或关键词…（如 RT-2、π0、扩散、数据）" aria-label="在资料库中搜索">
<button type="button" class="clear-search" data-filter-clear hidden>清除</button>
</div>
<p class="search-meta">共 ${stats.docs} 篇可搜索内容：支持标题、摘要、模型名、技术路线与主题关键词。</p>
</div>
<div class="filter-bar lib-filter-bar" role="group" aria-label="按类别筛选">
<button type="button" class="filter-chip is-active" data-filter-chip="all" aria-pressed="true">全部 <span class="filter-count">${stats.docs}</span></button>
<button type="button" class="filter-chip" data-filter-chip="vla" aria-pressed="false">VLA 调研 <span class="filter-count">${stats.perTrack.vla?.docs ?? library.tracks[0].docCount}</span></button>
<button type="button" class="filter-chip" data-filter-chip="wam" aria-pressed="false">WAM 调研 <span class="filter-count">${stats.perTrack.wam?.docs ?? library.tracks[1]?.docCount ?? 0}</span></button>
<button type="button" class="filter-chip" data-filter-chip="paper" aria-pressed="false">论文细读 <span class="filter-count">${stats.papers}</span></button>
<button type="button" class="filter-chip" data-filter-chip="topic" aria-pressed="false">专题 · 速查 <span class="filter-count">${stats.topics}</span></button>
<button type="button" class="filter-chip" data-filter-chip="guide" aria-pressed="false">入门 · 路线</button>
<span class="lib-filter-status">当前显示 <strong data-filter-count>${stats.docs}</strong> / ${stats.docs} 篇</span>
</div>
<div class="empty-state" data-empty hidden>没有找到匹配的篇目，试试更短的关键词，或点击“清除”恢复全部内容。</div>
<section class="content-section" id="lib-shortcuts">
<div class="section-heading"><h2>速查与入门</h2><p>不知道从哪读起？先从这几页进入</p></div>
<div class="lib-shortcuts">${shortcutHtml}</div>
</section>
${directionSection}
${trackSections}
<section class="content-section" id="lib-about">
<div class="section-heading"><h2>关于资料库</h2><p>与每日雷达的关系、内容范围与局限</p></div>
<div class="card card-pad lib-about">
<ul class="rule-list">
<li><strong>与每日更新的关系</strong>：资料库是独立的长期阅读区（学习资料 + 速查对照），不参与每日 08:17 的雷达抓取与生成；雷达发现 / 同方向串讲 / 单篇精读仍由每日流程产出。</li>
<li><strong>收录范围</strong>：参考站「VLA 调研」「WAM 调研」两条主线的总览、阅读指南与全部细读 / 专题页，共 ${stats.docs} 篇；参考站的每日论文雷达（/papers/latest）、新闻动态、生态地图、自动调研与小红书内容快照依赖其独立采集数据，未纳入本资料库，正文中指向这些页面的引用已降级为纯文本。</li>
<li><strong>呈现差异</strong>：参考站的交互式组件（谱系图、基准榜筛选、数据集图鉴、学习路线图）在本站以静态表格 / 分组列表呈现；Mermaid 图渲染为静态图示并保留可展开源码。功能取舍是为了坚持本站零依赖、无外部脚本的静态构建。</li>
<li><strong>可信度</strong>：正文保留参考站 ⚠️（提出方/厂商自评）、✅（经核查）、待核（一手来源未给出）三级标注，页头「可信度透镜」可弱化或仅显示已核内容——镜片只作用于展示，不改变原文。</li>
</ul>
</div>
</section>
</main>
</div>`;

  return renderSiteDocument({
    title: '学习资料库',
    description: '具身智能 VLA / WAM 系统化调研镜像：论文细读、专题速查、基准榜、数据集图鉴与学习路线图。',
    root,
    active: 'library',
    body,
    config,
    canonicalPath: 'library/',
  });
}

/** 与站点研究方向同名的资料库主线（如 vla / wam），用于把同方向内容并入站点对应方向 */
export function libraryDirectionTracks(library, config) {
  if (!library) return [];
  const ids = new Set((config?.directions || []).map((direction) => direction.id));
  return library.tracks.filter((track) => ids.has(track.id));
}

function directionNameOf(config, id) {
  return config?.directionById?.get?.(id)?.name || config?.directions?.find((direction) => direction.id === id)?.name || id;
}

/** 单篇精读索引页内嵌的资料库卡片：直接归入对应研究方向（含按内容归档的方向），参与同一方向筛选与搜索 */
export function renderLibraryEmbedHtml(library, config) {
  const catalog = libraryDirectionCatalog(library, config);
  const tracks = library.tracks.filter((track) => catalog.some((entry) => entry.id === track.id));
  if (!tracks.length) return '';
  const blocks = tracks
    .map((track) => {
      const cards = track.docs
        .filter((doc) => doc.kind !== 'overview')
        .map((doc) => {
          const href = `../library/${doc.track}/${doc.slug}/`;
          const dirs = libraryDocDirections(doc, config);
          const archiveDirs = dirs.filter((id) => id !== doc.track);
          const searchText = [
            doc.title,
            doc.display,
            doc.description,
            doc.group,
            TRACK_TOKEN[doc.track],
            KIND_LABEL[doc.kind],
            ...dirs.map((id) => directionNameOf(config, id)),
            '资料库 学习资料库 具身星图',
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          const metaParts = [doc.date || '', doc.arxivId ? `arXiv:${doc.arxivId}` : '', `约 ${doc.readMinutes} 分钟`].filter(Boolean);
          const groupBadge = doc.group ? `<span class="badge badge-neutral">${escapeHtml(doc.group)}</span>` : '';
          const archiveBadges = archiveDirs
            .map(
              (id) =>
                `<a class="badge badge-blue lib-dir-link" href="../${escapeHtml(libraryDirectionPath(id))}" title="按内容归档的研究方向">${LIBRARY_DIRECTION_ICONS[id] || '📄'} ${escapeHtml(directionNameOf(config, id))}</a>`,
            )
            .join('');
          return `<article class="card paper-card lib-embed-card" data-filter-card data-directions="${escapeHtml(dirs.join(' '))}" data-search="${escapeHtml(searchText)}">
<div class="card-topline"><span class="badge ${TRACK_BADGE[doc.track] || 'badge-neutral'}">${TRACK_TOKEN[doc.track]} · 资料库</span><span class="badge badge-neutral">${escapeHtml(KIND_LABEL[doc.kind] || doc.kind)}</span>${groupBadge}${archiveBadges}</div>
<h3><a class="lib-embed-main" href="${escapeHtml(href)}">${escapeHtml(doc.title)}</a></h3>
<p>${escapeHtml(truncate(doc.description || '', 110))}</p>
<div class="meta-row"><span>${escapeHtml(metaParts.join(' · '))}</span></div>
</article>`;
        })
        .join('\n');
      return `<div class="lib-embed-block" data-embed-block><div class="lib-embed-head"><h3>${track.icon} ${escapeHtml(track.name)}</h3><small>${track.docCount} 篇 · 论文细读 ${track.paperGroups.reduce((sum, group) => sum + group.docs.length, 0)} · 专题速查 ${track.topicGroups.reduce((sum, group) => sum + group.docs.length, 0)}</small><a class="lib-embed-more" href="../library/${escapeHtml(track.id)}/">进入 ${escapeHtml(track.name)} 资料库 →</a></div>
<div class="paper-grid">${cards}</div></div>`;
    })
    .join('\n');
  const directionNames = catalog.map((entry) => entry.name).join(' / ');
  const archiveLinks = catalog
    .filter((entry) => !entry.isTrack)
    .map((entry) => `<a class="pill-link" href="../${escapeHtml(libraryDirectionPath(entry.id))}">${entry.icon} ${escapeHtml(entry.name)}（${entry.docs.length} 篇）</a>`)
    .join('');
  return `<section class="content-section lib-embed" id="lib-embed" data-embed-section>
<div class="section-heading"><h2>同方向延伸阅读 · 学习资料库</h2><p>${escapeHtml(directionNames)} 方向的系统化调研（来自「具身星图」），按内容归档到对应研究方向，参与上方方向筛选与搜索</p></div>
${archiveLinks ? `<div class="subnav"><span class="dir-folder-lib-label">按研究方向查看资料库：</span>${archiveLinks}</div>` : ''}
${blocks}
</section>`;
}

/** 雷达归档方向文件夹里的“同方向延伸阅读”链接块（支持主线 track 与按内容归档的方向） */
export function renderLibraryFolderHtml(library, directionId, config = null) {
  if (!library) return '';
  const track = library.trackById.get(directionId) || null;
  let docs;
  if (config) {
    docs = libraryDocsForDirection(library, config, directionId);
  } else if (track) {
    docs = track.docs.filter((doc) => doc.kind === 'paper' || doc.kind === 'topic');
  } else {
    docs = [];
  }
  if (!docs.length) return '';
  const quickSlugs = [
    ['getting-started', '入门'],
    ['roadmap', '学习路线图'],
    ['models-spec', '全模型对比'],
    ['leaderboard', '基准成绩榜'],
    ['datasets-catalog', '数据集图鉴'],
  ];
  const bySlug = new Map(docs.map((doc) => [doc.slug, doc]));
  const quickLinks = quickSlugs
    .map(([slug, label]) => {
      const doc = bySlug.get(slug) || track?.docs.find((entry) => entry.slug === slug);
      return doc ? `<a class="pill-link" href="../library/${escapeHtml(doc.track)}/${escapeHtml(doc.slug)}/">${escapeHtml(label)}</a>` : '';
    })
    .filter(Boolean);
  if (quickLinks.length < 3) {
    for (const doc of docs) {
      if (quickLinks.length >= 3) break;
      const href = `../library/${escapeHtml(doc.track)}/${escapeHtml(doc.slug)}/`;
      if (quickLinks.some((link) => link.includes(`href="${href}"`))) continue;
      quickLinks.push(`<a class="pill-link" href="${href}">${escapeHtml(truncate(doc.display || doc.title, 18))}</a>`);
    }
  }
  const name = track ? track.name : directionNameOf(config, directionId);
  const icon = track ? track.icon : LIBRARY_DIRECTION_ICONS[directionId] || '📄';
  const linkLabel = track
    ? `${icon} ${escapeHtml(track.name)}总览（${track.docCount} 篇）→`
    : `${icon} ${escapeHtml(name)} · 资料库归档（${docs.length} 篇）→`;
  return `<div class="dir-folder-lib"><span class="dir-folder-lib-label">同方向延伸阅读 · 学习资料库</span><a class="pill-link" href="../${escapeHtml(libraryDirectionPath(directionId))}">${linkLabel}</a>${quickLinks.join('')}</div>`;
}

/** 研究方向资料库归档页：把按内容归档到某个站点方向的资料库文档汇总成一页（library/<directionId>/） */
function renderLibraryDirectionPage({ library, config, entry }) {
  const root = '../../';
  const pageUrl = `library/${entry.id}/`;
  const rel = (url) => relativeUrl(pageUrl, url);
  const direction = config.directionById?.get?.(entry.id) || null;
  const docs = entry.docs;
  const papers = docs.filter((doc) => doc.kind === 'paper');
  const topics = docs.filter((doc) => doc.kind === 'topic');
  const track = library.trackById.get(entry.id) || null;
  const cardOfDoc = (doc) => {
    const dirs = libraryDocDirections(doc, config);
    const searchText = [
      doc.title,
      doc.display,
      doc.description,
      doc.group,
      TRACK_TOKEN[doc.track],
      KIND_LABEL[doc.kind],
      ...dirs.map((id) => directionNameOf(config, id)),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    const metaParts = [doc.date || '', doc.arxivId ? `arXiv:${doc.arxivId}` : '', `约 ${doc.readMinutes} 分钟`].filter(Boolean);
    return `<a class="card lib-card lib-embed-card" href="${escapeHtml(rel(`library/${doc.track}/${doc.slug}/`))}" data-filter-card data-directions="${escapeHtml(dirs.join(' '))}" data-search="${escapeHtml(searchText)}" data-read-key="library/${escapeHtml(doc.key)}/">
<div class="card-topline"><span class="badge ${TRACK_BADGE[doc.track] || 'badge-neutral'}">${TRACK_TOKEN[doc.track]}</span><span class="badge badge-neutral">${escapeHtml(KIND_LABEL[doc.kind] || doc.kind)}</span>${doc.group ? `<span class="badge badge-neutral">${escapeHtml(doc.group)}</span>` : ''}</div>
<h3>${escapeHtml(doc.title)}</h3>
<p>${escapeHtml(truncate(doc.description || '', 130))}</p>
<div class="meta-row"><span>${escapeHtml(metaParts.join(' · '))}</span></div>
</a>`;
  };
  const groupHtml = (label, list) =>
    list.length
      ? `<h3 class="lib-group-title">${escapeHtml(label)}<span>${list.length}</span></h3>\n<div class="lib-cards">${list.map(cardOfDoc).join('\n')}</div>`
      : '';
  const crumbs = [
    `<a href="${escapeHtml(rel('index.html'))}">首页</a>`,
    `<a href="${escapeHtml(rel('library/'))}">学习资料库</a>`,
    `<span>${escapeHtml(entry.name)}</span>`,
  ].join('<span class="lib-crumb-sep">/</span>');
  const hero = `<section class="hero lib-hero lib-hero-track">
<p class="kicker">DIRECTION ARCHIVE · 研究方向归档</p>
<h1 class="page-title">${entry.icon} ${escapeHtml(entry.name)}</h1>
<p class="page-lead">${escapeHtml(direction?.description || entry.description || '')} —— 按内容从学习资料库（VLA / WAM 两条主线）归档到「${escapeHtml(entry.name)}」方向的论文细读与专题速查。</p>
<ul class="hero-stats"><li><strong>${docs.length}</strong>收录篇目</li><li><strong>${papers.length}</strong>论文细读</li><li><strong>${topics.length}</strong>专题速查</li></ul>
<div class="btn-row"><a class="btn" href="${escapeHtml(rel('library/'))}">返回资料库首页</a>${track ? `<a class="btn" href="${escapeHtml(rel(`library/${track.id}/`))}">进入 ${escapeHtml(track.name)} 总览 →</a>` : ''}<a class="btn" href="${escapeHtml(rel('single/'))}?dir=${encodeURIComponent(entry.id)}">该方向单篇精读 →</a><a class="btn" href="${escapeHtml(rel('radar/'))}#dir-${escapeHtml(entry.id)}">该方向各期雷达 →</a><a class="btn" href="${escapeHtml(rel('series/'))}?dir=${encodeURIComponent(entry.id)}">同方向串讲 →</a></div>
</section>`;
  const body = `<div class="home-layout lib-layout lib-layout--wide">
${renderLibrarySidebar(library, { pageUrl, currentKey: `dir:${entry.id}`, config })}
<main class="home-main lib-main">
${hero}
<nav class="lib-crumbs" aria-label="面包屑">${crumbs}</nav>
<div data-filter-scope>
<div class="filter-bar">
<input class="search-input" type="search" data-filter-input placeholder="在「${escapeHtml(entry.name)}」归档中搜索标题、模型名或关键词…" aria-label="搜索归档文档">
<button type="button" class="clear-search" data-filter-clear hidden>清除</button>
<span class="filter-count"><span data-filter-count>${docs.length}</span> / ${docs.length} 篇</span>
</div>
${groupHtml('论文细读', papers)}
${groupHtml('专题 · 速查', topics)}
<div class="empty-state" data-empty hidden>没有匹配的文档，试试更短的关键词或点击“清除”恢复全部内容。</div>
</div>
</main>
</div>`;
  return renderSiteDocument({
    title: `${entry.name} · 研究方向资料库归档`,
    description: `学习资料库中按内容归档到 ${entry.name} 研究方向的 ${docs.length} 篇文档。`,
    root,
    active: 'library',
    body,
    config,
    canonicalPath: `library/${entry.id}/`,
  });
}

/** 站点与资料库的纯文本索引（llms.txt 约定） */
export function renderLlmsTxt(library, config) {
  let base = '';
  try {
    base = String(config?.site?.figures?.baseUrl || '').replace(/\/downloads\/figures\/?$/, '');
  } catch {
    base = '';
  }
  const url = (relPath) => (base ? `${base}/${relPath.replace(/^\/+/, '')}` : `./${relPath.replace(/^\/+/, '')}`);
  const lines = [];
  lines.push(`# ${config.site.name} · llms.txt`);
  lines.push('');
  lines.push(`> ${config.site.description}`);
  lines.push('');
  lines.push('## 站点入口');
  lines.push(`- 首页: ${url('')}`);
  lines.push(`- 每日雷达归档: ${url('radar/')}`);
  lines.push(`- 同方向串讲: ${url('series/')}`);
  lines.push(`- 单篇精读: ${url('single/')}`);
  lines.push(`- 来源与运行状态: ${url('sources/')}`);
  lines.push(`- 学习资料库: ${url('library/')}`);
  lines.push('');
  lines.push('## 学习资料库（Learning Library）');
  lines.push(`> 内容导入自「${library.meta.source.name}」（作者 ${library.meta.source.author}，${library.meta.source.site}），快照 ${library.meta.source.snapshotDate}。版权归原作者，引用请注明来源。`);
  for (const track of library.tracks) {
    lines.push('');
    lines.push(`### ${TRACK_TOKEN[track.id]} 调研 · ${track.name}（${track.docCount} 篇）`);
    lines.push(`- 总览: ${url(`library/${track.id}/`)} — ${track.overview?.description || ''}`);
    if (track.guide) lines.push(`- 阅读指南: ${url(`library/${track.id}/guide/`)}`);
    for (const group of track.paperGroups) {
      lines.push('');
      lines.push(`#### ${TRACK_TOKEN[track.id]} 论文细读 · ${group.name}`);
      for (const doc of group.docs) {
        lines.push(`- ${doc.title}${doc.date ? `（${doc.date}）` : ''}: ${url(`library/${track.id}/${doc.slug}/`)}${doc.description ? ` — ${truncate(doc.description, 120)}` : ''}`);
      }
    }
    for (const group of track.topicGroups) {
      lines.push('');
      lines.push(`#### ${TRACK_TOKEN[track.id]} 专题 · ${group.name}`);
      for (const doc of group.docs) {
        lines.push(`- ${doc.title}: ${url(`library/${track.id}/${doc.slug}/`)}${doc.description ? ` — ${truncate(doc.description, 120)}` : ''}`);
      }
    }
  }
  lines.push('');
  return `${lines.join('\n')}\n`;
}

/** 把资料库页面、资源与 llms.txt 写入输出目录 */
export async function renderLibrarySite({ write, library, config, root }) {
  for (const rel of library.mediaFiles) {
    const buffer = await fs.readFile(path.join(root, 'library-data', 'media', rel));
    await write(`library/assets/${rel}`, buffer);
  }
  await write('library/index.html', renderLibraryHome({ library, config }));
  for (const doc of library.docs) {
    const relative = doc.kind === 'overview' ? `library/${doc.track}/index.html` : `library/${doc.track}/${doc.slug}/index.html`;
    await write(relative, renderLibraryDocPage({ library, doc, config }));
  }
  for (const entry of libraryDirectionCatalog(library, config)) {
    if (entry.isTrack) continue;
    await write(`library/${entry.id}/index.html`, renderLibraryDirectionPage({ library, config, entry }));
  }
  await write('llms.txt', renderLlmsTxt(library, config));
}
