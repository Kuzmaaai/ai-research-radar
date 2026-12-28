/**
 * 资料库 → 站点研究方向的内容归档。
 *
 * 资料库的文档原本只按主 track（VLA / WAM）挂在两个同名方向上；但很多篇目内容上
 * 同时属于站点的其他研究方向（VLM、LLM 基础、Agentic AI、具身智能动态，或相反：
 * 预测式 VLA 属于 WAM）。这里用「精确 slug 白名单」维护归档关系：
 *  · 规则只按文档 key（`<track>/<slug>`）匹配，不做全文正则，避免噪声；
 *  · 主 track 永远排在第一位（若站点存在同名方向），归档方向按 config.directions 顺序追加；
 *  · 新增/调整归档只需改下面的白名单，页面（详情页徽章、单篇精读内嵌卡片、雷达方向文件夹、
 *    资料库方向归档页、同方向串讲延伸阅读）全部自动跟随。
 */

export const LIBRARY_DIRECTION_ICONS = {
  'llm-foundations': '🧠',
  vlm: '👁',
  vla: '🤖',
  wam: '🌍',
  'agentic-ai': '🧩',
  'embodied-dynamics': '🦾',
  'ai-dynamics': '📰',
};

/** 方向 id → 归档规则：why 说明归档口径，slugs 为文档 key（track/slug）白名单 */
export const LIBRARY_DIRECTION_ARCHIVE = {
  vlm: {
    why: '以 VLM 主干、视觉-语言表征、空间/几何接地为贡献的篇目',
    slugs: [
      'vla/robovlms',
      'vla/gemini-robotics',
      'vla/openvla',
      'vla/cogact',
      'vla/spatialvla',
      'vla/g3vla',
      'vla/pointact',
      'vla/affordancevla',
      'vla/svp-il',
      'vla/steerable-policies',
      'vla/steervla',
      'vla/qwen-vla',
    ],
  },
  'llm-foundations': {
    why: '预训练、后训练 / 强化微调、推理加速、量化部署与动作分词等通用训练推理主题',
    slugs: [
      'vla/force-vla',
      'vla/simplevla-rl',
      'vla/road-vla',
      'vla/omnivla-rl',
      'vla/rl-token',
      'vla/faster',
      'vla/knowledge-insulation',
      'vla/training-pipeline',
      'vla/inference-deployment',
      'vla/x-tokenizer',
      'wam/lapa',
      'wam/uwm',
      'wam/gr-1',
    ],
  },
  'agentic-ai': {
    why: '记忆、规划 / 反思、推理链与自主发现等 agentic 能力篇目',
    slugs: [
      'vla/memoryvla',
      'vla/memoryvla-plusplus',
      'wam/himem-wam',
      'wam/dexworldmodel',
      'wam/wav',
      'wam/omega-eva',
      'wam/navwm',
      'vla/qwen-robotnav',
      'vla/reflective-vla',
      'vla/ecot',
      'vla/insight',
      'vla/rynnbrain',
      'vla/seetraceact',
    ],
  },
  'embodied-dynamics': {
    why: '机器人本体、数据集、基准 / 成绩榜、规格表、代码库、运控、投稿与导航类速查篇目',
    slugs: [
      'vla/benchmarks',
      'vla/leaderboard',
      'vla/datasets-catalog',
      'vla/robots',
      'vla/motion-control',
      'vla/codebases',
      'vla/models-spec',
      'vla/publication-venues',
      'vla/roadmap',
      'vla/timeline',
      'vla/getting-started',
      'vla/glossary',
      'vla/references',
      'vla/resources',
      'vla/data-processing',
      'vla/embodied-data',
      'vla/embodied-data-papers',
      'vla/failure-modes',
      'wam/models-spec',
    ],
  },
  wam: {
    why: '以视频 / 世界模型预测驱动策略的篇目（虽在 VLA 主线细读，内容属于世界-动作模型）',
    slugs: ['vla/predictive-vla', 'vla/supervise-what-survives'],
  },
};

/** archive 页不算 overview/guide 这类导航页 */
const ARCHIVE_KINDS = new Set(['paper', 'topic']);

function docKey(doc) {
  return doc.key || `${doc.track}/${doc.slug}`;
}

function knownDirectionIds(config) {
  return new Set((config?.directions || []).map((direction) => direction.id));
}

/**
 * 一篇资料库文档归档到哪些站点研究方向（主 track 在前，归档方向按 config 顺序）。
 * @param {object} doc libraryData 文档
 * @param {object} config 站点配置（含 directions）
 * @returns {string[]}
 */
export function libraryDocDirections(doc, config) {
  const known = knownDirectionIds(config);
  const key = docKey(doc);
  const out = [];
  if (known.has(doc.track)) out.push(doc.track);
  for (const direction of config?.directions || []) {
    if (out.includes(direction.id)) continue;
    const rule = LIBRARY_DIRECTION_ARCHIVE[direction.id];
    if (rule && rule.slugs.includes(key)) out.push(direction.id);
  }
  return out;
}

function orderedLibraryDocs(library) {
  const out = [];
  const seen = new Set();
  for (const track of library.tracks) {
    for (const doc of track.docs) {
      const key = docKey(doc);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(doc);
    }
  }
  return out;
}

/** 某个研究方向归档的资料库文档（论文细读 + 专题速查，保持资料库原有顺序） */
export function libraryDocsForDirection(library, config, directionId) {
  if (!library || !config) return [];
  return orderedLibraryDocs(library).filter(
    (doc) => ARCHIVE_KINDS.has(doc.kind) && libraryDocDirections(doc, config).includes(directionId),
  );
}

/**
 * 有资料库归档文档的研究方向目录（按 config.directions 顺序）。
 * 每项：{ id, name, description, icon, isTrack, docs, tracks: [trackId...] }
 */
export function libraryDirectionCatalog(library, config) {
  if (!library || !config) return [];
  const docs = orderedLibraryDocs(library).filter((doc) => ARCHIVE_KINDS.has(doc.kind));
  const buckets = new Map();
  for (const doc of docs) {
    for (const id of libraryDocDirections(doc, config)) {
      if (!buckets.has(id)) buckets.set(id, []);
      buckets.get(id).push(doc);
    }
  }
  const out = [];
  for (const direction of config.directions || []) {
    const own = buckets.get(direction.id) || [];
    if (!own.length) continue;
    out.push({
      id: direction.id,
      name: direction.name,
      description: direction.description || '',
      icon: LIBRARY_DIRECTION_ICONS[direction.id] || '📄',
      isTrack: library.trackById.has(direction.id),
      docs: own,
      tracks: [...new Set(own.map((doc) => doc.track))],
    });
  }
  return out;
}

/** 方向资料库入口路径（相对站点根）：track 方向复用主线总览页，其余方向为归档页 */
export function libraryDirectionPath(directionId) {
  return `library/${directionId}/`;
}

/** 校验：白名单里的每个 slug 都必须在资料库快照中存在（构建前自检，防止规则与快照脱节） */
export function unknownArchiveSlugs(library) {
  if (!library) return [];
  const missing = [];
  for (const [directionId, rule] of Object.entries(LIBRARY_DIRECTION_ARCHIVE)) {
    for (const key of rule.slugs) {
      if (!library.docKeys.has(key)) missing.push(`${directionId}:${key}`);
    }
  }
  return missing;
}
