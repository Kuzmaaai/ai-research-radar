#!/usr/bin/env node
// 把参考项目「具身星图 Embodied AI Atlas」（ZhuYun97/embodied-ai-learning）的
// VLA / WAM 调研文档与数据层快照，导入为本站「学习资料库」的源数据：
//   library-data/library.json  元信息 + 参考站数据层快照（路线、榜单、数据集、路线图）
//   library-data/docs.json     逐篇文档的 Markdown 原文与元数据
//   library-data/media/**      文档引用的图片（按 library/assets/** 的同名结构存放）
//
// 用法：node scripts/import-library.mjs --ref <参考仓库 docs 目录>
// 缺省读取 <tmp>/embodied-ai-learning-ref/docs（本地克隆位置，见 README）。
//
// 导入是一次性快照：站点构建只读 library-data/，不依赖参考仓库是否在本机。
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assetRelFromSourceKey, imageSourceKey, estimateReadMinutes } from '../src/lib/library-refs.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

function argValue(name, fallback = '') {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

const refDocs = path.resolve(argValue('ref', 'C:/Users/LENOVO/AppData/Local/Temp/embodied-ai-learning-ref/docs'));
const outDir = path.resolve(argValue('out', path.join(projectRoot, 'library-data')));
const mediaDir = path.join(outDir, 'media');

// 资料库收录范围：参考站「VLA 调研」「WAM 调研」两条主线的总览、指南与全部细读/专题页。
// 未纳入的数据驱动页面（依赖参考站 Vue 组件与独立数据采集）：/papers/latest 每日雷达、
// /news/、/ecosystem/、/autoresearch/，以及 xiaohongshu（小红书 169 条快照）。
// 这些页面在正文里出现时会被解析为外部链接，指回参考站原页。
const TRACKS = [
  { id: 'vla', name: 'VLA 调研', en: 'Vision-Language-Action', icon: '🤖', overview: 'VLA（视觉-语言-动作）模型发展深度调研报告' },
  { id: 'wam', name: 'WAM 调研', en: 'World-Action Models', icon: '🌍', overview: '世界-行动模型 WAM：联合预测未来状态与动作' },
];

// 非细读页的分组（细读页按参考站路线分组，见 papers.byRoute）
const TOPIC_GROUPS = {
  vla: {
    '入门与导航': ['getting-started', 'roadmap', 'glossary', 'timeline', 'references', 'resources', 'publication-venues'],
    '专题综述': ['dual-system-architecture', 'predictive-vla', 'knowledge-insulation', 'failure-modes', 'embodied-data', 'embodied-data-papers', 'data-processing', 'training-pipeline'],
    '速查对照': ['models-spec', 'leaderboard', 'datasets-catalog', 'benchmarks', 'codebases', 'robots', 'motion-control', 'inference-deployment'],
  },
  wam: {
    '速查对照': ['models-spec'],
  },
};
const TOPIC_GROUP_LABEL = {
  vla: ['入门与导航', '专题综述', '速查对照'],
  wam: ['速查对照'],
};

function posix(...parts) {
  return parts.join('/').replace(/\/+/g, '/');
}

function splitFrontmatter(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { frontmatter: {}, body: source };
  const frontmatter = {};
  for (const line of match[1].split(/\r?\n/)) {
    const entry = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (entry) frontmatter[entry[1]] = entry[2].trim().replace(/^["']|["']$/g, '');
  }
  return { frontmatter, body: source.slice(match[0].length) };
}

/** 去掉正文里的 <script setup>…</script>，并去掉开头的 # 一级标题（页面模板会输出自己的 h1） */
function cleanBody(body) {
  let text = body.replace(/\r\n/g, '\n');
  text = text.replace(/<script[^>]*>[\s\S]*?<\/script>\s*/g, '');
  text = text.replace(/^\s*#\s+[^\n]+\n/, '');
  return text.replace(/^\n+/, '').trimEnd() + '\n';
}

function extractImageRefs(markdown) {
  const refs = new Set();
  for (const match of markdown.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) {
    if (!/^(https?:|data:)/i.test(match[1])) refs.add(match[1]);
  }
  for (const match of markdown.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)) {
    if (!/^(https?:|data:)/i.test(match[1])) refs.add(match[1]);
  }
  return [...refs];
}

async function collectDocs(libraryMeta) {
  const docs = [];
  const mediaMap = new Map(); // 源 key -> 目标相对路径（library-data/media 下）
  const missingImages = [];
  const routeOf = new Map(); // `vla:rt2` -> {track, route, display}
  for (const paper of libraryMeta.reference.papers.list) {
    routeOf.set(`${paper.track === 'WAM' ? 'wam' : 'vla'}:${paper.slug}`, paper);
  }
  for (const track of TRACKS) {
    const trackDir = path.join(refDocs, track.id);
    const topicGroupOf = new Map();
    for (const [group, slugs] of Object.entries(TOPIC_GROUPS[track.id] || {})) {
      for (const slug of slugs) topicGroupOf.set(slug, group);
    }
    const addDoc = async ({ slug, subdir, kind }) => {
      const sourcePath = path.join(trackDir, subdir, `${slug}.md`);
      if (!fs.existsSync(sourcePath)) return false;
      const raw = fs.readFileSync(sourcePath, 'utf8');
      const { frontmatter, body } = splitFrontmatter(raw);
      const markdown = cleanBody(body);
      const h1 = raw.match(/^#\s+(.+)$/m);
      const title = (frontmatter.title || (h1 ? h1[1].trim() : slug)).replace(/\s+/g, ' ');
      const key = `${track.id}/${slug}`;
      const origDir = posix(track.id, subdir);
      const routePaper = routeOf.get(`${track.id}:${slug}`);
      const doc = {
        key,
        track: track.id,
        slug,
        kind,
        group: kind === 'paper' ? routePaper?.route || '未归类细读' : topicGroupOf.get(slug) || '专题与速查',
        title,
        description: frontmatter.description || '',
        origDir,
        origPath: posix(origDir, `${slug}.md`),
        date: routePaper?.date || null,
        arxivId: routePaper?.arxivId || null,
        route: routePaper?.route || null,
        display: routePaper?.display || title,
        readMinutes: estimateReadMinutes(markdown),
        markdown,
      };
      for (const ref of extractImageRefs(markdown)) {
        const sourceKey = imageSourceKey(ref, origDir);
        if (!sourceKey) continue;
        const assetRel = assetRelFromSourceKey(sourceKey);
        if (!assetRel) continue;
        const rel = assetRel.replace(/^assets\//, '');
        if (!mediaMap.has(sourceKey)) {
          const from = path.join(refDocs, sourceKey);
          if (!fs.existsSync(from)) {
            missingImages.push(`${doc.key}: ${ref} -> ${sourceKey}`);
            continue;
          }
          mediaMap.set(sourceKey, rel);
        }
      }
      docs.push(doc);
      return true;
    };

    for (const name of ['index.md', 'guide.md']) {
      if (!fs.existsSync(path.join(trackDir, name))) continue;
      const slug = name.replace(/\.md$/, '');
      await addDoc({ slug, subdir: '', kind: slug === 'index' ? 'overview' : 'guide' });
    }
    const papersDir = path.join(trackDir, 'papers');
    for (const file of fs.readdirSync(papersDir).sort()) {
      if (!file.endsWith('.md')) continue;
      const slug = file.replace(/\.md$/, '');
      if (slug === 'xiaohongshu') continue; // 依赖参考站独立采集的 169 条小红书数据，未纳入
      const isPaper = routeOf.has(`${track.id}:${slug}`);
      await addDoc({ slug, subdir: 'papers', kind: isPaper ? 'paper' : 'topic' });
    }
  }
  return { docs, mediaMap, missingImages };
}

async function snapshotReferenceData() {
  const dataBase = path.join(refDocs, '.vitepress', 'data');
  const load = async (name) => {
    const mod = await import(`file:///${posix(dataBase, `${name}.data.mjs`).replace(/\\/g, '/')}`);
    return mod;
  };
  const papersMod = await load('papers');
  const papers = await papersMod.default.load();
  const leaderboardMod = await load('leaderboard');
  const datasetsMod = await load('datasets');
  const roadmapMod = await load('roadmap');
  return {
    papers: {
      routes: papers.routes,
      byRoute: papers.byRoute,
      list: papers.papers.map((paper) => ({
        slug: paper.slug,
        display: paper.display,
        track: paper.track,
        route: paper.route,
        arxivId: paper.arxivId,
        date: paper.date,
      })),
    },
    leaderboard: {
      entries: leaderboardMod.entries,
      catalog: leaderboardMod.catalog,
      stats: leaderboardMod.computeStats(leaderboardMod.entries),
    },
    datasets: {
      entries: datasetsMod.entries,
      stats: datasetsMod.computeStats(datasetsMod.entries),
    },
    roadmap: {
      nodes: roadmapMod.nodes,
      stats: roadmapMod.computeStats(roadmapMod.nodes),
    },
  };
}

function gitCommit(dir) {
  try {
    const head = fs.readFileSync(path.join(dir, '..', '.git', 'HEAD'), 'utf8').trim();
    const ref = head.startsWith('ref: ') ? head.slice(5) : '';
    if (!ref) return head.slice(0, 12);
    const refPath = path.join(dir, '..', '.git', ref);
    if (fs.existsSync(refPath)) return fs.readFileSync(refPath, 'utf8').trim().slice(0, 12);
    const packed = path.join(dir, '..', '.git', 'packed-refs');
    if (packed && fs.existsSync(packed)) {
      for (const line of fs.readFileSync(packed, 'utf8').split(/\r?\n/)) {
        const parts = line.split(' ');
        if (parts[1] === ref) return parts[0].slice(0, 12);
      }
    }
  } catch {
    /* 忽略：仅作溯源记录 */
  }
  return '';
}

async function main() {
  if (!fs.existsSync(refDocs)) {
    throw new Error(`找不到参考仓库 docs 目录：${refDocs}。请先克隆 ZhuYun97/embodied-ai-learning，并用 --ref 指定其 docs 路径。`);
  }
  const reference = await snapshotReferenceData();
  const libraryMeta = {
    source: {
      name: '具身星图 Embodied AI Atlas',
      author: 'ZhuYun97',
      site: 'https://zhuyun97.github.io/embodied-ai-learning/',
      repo: 'https://github.com/ZhuYun97/embodied-ai-learning',
      commit: gitCommit(refDocs),
      snapshotDate: new Date().toISOString().slice(0, 10),
      note: '参考仓库未附 LICENSE 文件；本站仅作学习索引与本地镜像，内容版权归原作者，引用请注明来源并回链原站。',
    },
    tracks: TRACKS,
    topicGroupOrder: { vla: TOPIC_GROUP_LABEL.vla, wam: TOPIC_GROUP_LABEL.wam },
    reference,
  };
  const { docs, mediaMap, missingImages } = await collectDocs(libraryMeta);
  libraryMeta.stats = {
    docs: docs.length,
    images: mediaMap.size,
    papers: docs.filter((doc) => doc.kind === 'paper').length,
    topics: docs.filter((doc) => doc.kind === 'topic').length,
    perTrack: Object.fromEntries(
      TRACKS.map((track) => {
        const own = docs.filter((doc) => doc.track === track.id);
        return [track.id, { docs: own.length, papers: own.filter((doc) => doc.kind === 'paper').length }];
      }),
    ),
  };

  await fsp.mkdir(outDir, { recursive: true });
  await fsp.mkdir(mediaDir, { recursive: true });
  let mediaBytes = 0;
  for (const [sourceKey, rel] of mediaMap) {
    const from = path.join(refDocs, sourceKey);
    const to = path.join(mediaDir, rel);
    await fsp.mkdir(path.dirname(to), { recursive: true });
    await fsp.copyFile(from, to);
    mediaBytes += (await fsp.stat(to)).size;
  }
  await fsp.writeFile(path.join(outDir, 'library.json'), `${JSON.stringify(libraryMeta, null, 1)}\n`, 'utf8');
  await fsp.writeFile(path.join(outDir, 'docs.json'), `${JSON.stringify({ docs }, null, 0)}\n`, 'utf8');
  console.log(`[import-library] 文档 ${docs.length} 篇（VLA ${libraryMeta.stats.perTrack.vla.docs} / WAM ${libraryMeta.stats.perTrack.wam.docs}，其中细读 ${libraryMeta.stats.papers} 篇、专题 ${libraryMeta.stats.topics} 篇）`);
  console.log(`[import-library] 图片 ${mediaMap.size} 张，${(mediaBytes / 1024 / 1024).toFixed(2)} MB`);
  if (missingImages.length) {
    console.log(`[import-library] [warn] 缺失图片 ${missingImages.length} 处：\n  ${missingImages.join('\n  ')}`);
  }
}

main().catch((error) => {
  console.error('[import-library] 失败：', error.message || error);
  process.exit(1);
});
