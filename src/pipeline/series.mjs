/**
 * live 模式同方向串讲（series）聚类：
 *
 * - 只按论文的主方向（primaryDirection，缺失时回落 directionIds[0]）聚类，
 *   不依赖作者、机构、产品或代际关系——没有证据就不暗示继承/谱系；
 * - 同一主方向在本期正式解读中至少入选 minClusterSize（默认 2）篇，才生成一组串讲；
 * - 每组 seriesId 按「期号 + 方向」固定（series-<issueDate>-<directionId>），
 *   避免不同期号互相覆盖 content/series/<id>.json 与串讲阅读稿缓存；
 * - 聚类结果（成组、跳过原因、未成组论文）全部返回，由流水线写入 manifest.seriesClustering 供审计；
 * - 串讲的内容（共同问题、比较维度、综合判断）不在这里生成，而是由阅读器的 synthesizeSeries
 *   基于各篇单篇阅读稿与材料生成，并经证据边界与数字核对校验。
 */

export const DEFAULT_SERIES_OPTIONS = {
  enabled: true,
  strategy: 'primary-direction',
  minClusterSize: 2,
  maxSeriesPerIssue: 3,
  maxPapersPerSeries: 5,
};

function parseBool(value, fallback) {
  if (typeof value === 'boolean') return value;
  if (value === undefined || value === null || value === '') return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
  return fallback;
}

function parseIntClamped(value, fallback, min, max) {
  if (value === undefined || value === null || value === '') return fallback;
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

export function resolveSeriesOptions(runtime = {}) {
  const raw = runtime?.seriesOptions && typeof runtime.seriesOptions === 'object' ? runtime.seriesOptions : {};
  return {
    enabled: parseBool(raw.enabled, DEFAULT_SERIES_OPTIONS.enabled),
    strategy: DEFAULT_SERIES_OPTIONS.strategy,
    minClusterSize: parseIntClamped(raw.minClusterSize, DEFAULT_SERIES_OPTIONS.minClusterSize, 2, 5),
    maxSeriesPerIssue: parseIntClamped(raw.maxSeriesPerIssue, DEFAULT_SERIES_OPTIONS.maxSeriesPerIssue, 1, 6),
    maxPapersPerSeries: parseIntClamped(raw.maxPapersPerSeries, DEFAULT_SERIES_OPTIONS.maxPapersPerSeries, 2, 12),
  };
}

export function primaryDirectionOf(paper) {
  const value = paper?.primaryDirection || paper?.directionIds?.[0] || '';
  return typeof value === 'string' ? value.trim() : '';
}

/** 每期固定的串讲 ID：series-<issueDate>-<directionId> */
export function seriesIdFor(issueDate, directionId) {
  const date = String(issueDate || '').replace(/[^0-9-]+/g, '');
  const direction = String(directionId || '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `series-${date}-${direction || 'direction'}`;
}

export function defaultSeriesTitle(directionName, paperCount) {
  const name = directionName || '同方向';
  return `${name}同方向串讲：${paperCount} 篇并行工作`;
}

/**
 * 按主方向对正式解读论文聚类。
 * @param {Array<object>} papers 正式生成阅读稿的论文（顺序决定组内顺序）
 * @param {{ issueDate?: string, directions?: Array<{id:string,name?:string}>, options?: object }} params
 */
export function clusterPapersForSeries(papers = [], { issueDate = '', directions = [], options = {} } = {}) {
  const resolved = { ...DEFAULT_SERIES_OPTIONS, ...(options || {}) };
  const directionOrder = new Map((directions || []).map((direction, index) => [direction.id, index]));
  const directionName = new Map((directions || []).map((direction) => [direction.id, direction.name || direction.id]));

  if (!resolved.enabled) {
    return {
      options: resolved,
      clusters: [],
      skippedClusters: [],
      smallClusters: [],
      ungrouped: (papers || []).map((paper) => ({
        paperId: paper.id,
        reason: 'seriesOptions.enabled=false，本期未生成串讲',
      })),
    };
  }

  const groups = new Map();
  const ungrouped = [];
  for (const paper of papers || []) {
    const directionId = primaryDirectionOf(paper);
    if (!directionId) {
      ungrouped.push({ paperId: paper.id, reason: '论文缺少主方向，无法归入同方向串讲' });
      continue;
    }
    if (!groups.has(directionId)) groups.set(directionId, []);
    groups.get(directionId).push(paper);
  }

  const orderedGroups = [...groups.entries()].sort((a, b) => {
    const sizeDiff = b[1].length - a[1].length;
    if (sizeDiff !== 0) return sizeDiff;
    const orderA = directionOrder.has(a[0]) ? directionOrder.get(a[0]) : Number.MAX_SAFE_INTEGER;
    const orderB = directionOrder.has(b[0]) ? directionOrder.get(b[0]) : Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return String(a[0]).localeCompare(String(b[0]));
  });

  const clusters = [];
  const skippedClusters = [];
  const smallClusters = [];
  for (const [directionId, members] of orderedGroups) {
    const name = directionName.get(directionId) || directionId;
    if (members.length < resolved.minClusterSize) {
      smallClusters.push({
        directionId,
        directionName: name,
        paperIds: members.map((paper) => paper.id),
        reason: `该主方向本期只有 ${members.length} 篇正式解读，少于 ${resolved.minClusterSize} 篇，不生成串讲`,
      });
      continue;
    }
    if (clusters.length >= resolved.maxSeriesPerIssue) {
      skippedClusters.push({
        directionId,
        directionName: name,
        paperIds: members.map((paper) => paper.id),
        reason: `本期串讲数量已达上限 ${resolved.maxSeriesPerIssue} 组，该方向未生成串讲`,
      });
      continue;
    }
    const included = members.length > resolved.maxPapersPerSeries ? members.slice(0, resolved.maxPapersPerSeries) : members;
    const overflow = members.length > resolved.maxPapersPerSeries ? members.slice(resolved.maxPapersPerSeries) : [];
    clusters.push({
      id: seriesIdFor(issueDate, directionId),
      directionId,
      directionName: name,
      title: defaultSeriesTitle(name, included.length),
      paperIds: included.map((paper) => paper.id),
      papers: included,
      skippedPaperIds: overflow.map((paper) => paper.id),
      overflowReason: overflow.length
        ? `该方向还有 ${overflow.length} 篇论文超出每组上限 ${resolved.maxPapersPerSeries} 篇，未纳入本组串讲`
        : '',
    });
  }

  return { options: resolved, clusters, skippedClusters, smallClusters, ungrouped };
}
