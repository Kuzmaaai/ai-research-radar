import fs from 'node:fs/promises';
import path from 'node:path';
import { loadConfig, runtimeWithEnv } from '../lib/config.mjs';
import {
  addDays,
  dedupeKey,
  isValidDate,
  readJson,
  todayInTimeZone,
  writeJsonAtomic,
} from '../lib/util.mjs';
import { collectSources, summarizeSourceRuns } from './adapters.mjs';
import { clusterPapersForSeries, defaultSeriesTitle, resolveSeriesOptions } from './series.mjs';
import { getReader } from './reader.mjs';
import { validateGenerated } from './validate.mjs';
import { enrichIntelItems } from './intel-enrich.mjs';
import { saveGenerated } from './store.mjs';
import { buildSite } from '../render/site.mjs';

function unresolvedFromPaper(paper, override = {}) {
  const status =
    override.status ||
    (['materials_missing', 'failed'].includes(paper.readingStatus) ? paper.readingStatus : 'materials_missing');
  return {
    paperId: paper.id,
    title: paper.title,
    status,
    reason:
      override.reason ||
      paper.unresolvedReason ||
      '现有材料不足以完成正式解读，按协议保留状态，不生成正式阅读稿。',
    authors: paper.authors || [],
    publishedAt: paper.publishedAt,
    sourceId: paper.sourceId || null,
    directionIds: paper.directionIds || [],
    links: paper.links || {},
    isFixture: Boolean(paper.isFixture),
  };
}

function topPicksFor(formal, preferred, limit) {
  const formalIds = new Set(formal.map((paper) => paper.id));
  const picked = [];
  for (const id of preferred || []) {
    if (formalIds.has(id) && !picked.includes(id)) picked.push(id);
  }
  for (const paper of formal) {
    if (picked.length >= limit) break;
    if (!picked.includes(paper.id)) picked.push(paper.id);
  }
  return picked.slice(0, Math.max(0, limit));
}

function defaultReaderAdapter(runtime, dataMode) {
  if (runtime.readerAdapter && runtime.readerAdapter !== 'auto') return runtime.readerAdapter;
  return dataMode === 'demo' ? runtime.demoReaderAdapter || 'template' : 'llm';
}

function summarizeFailure(error, extra = {}) {
  return {
    status: error?.code || 'READER_ERROR',
    message: error?.message || String(error),
    errors: Array.isArray(error?.errors) ? error.errors.slice(0, 10) : [],
    attempts: Number.isInteger(error?.attempts) ? error.attempts : null,
    ...extra,
  };
}

/**
 * 情报单源当期上限：默认取 runtime.maxIntelPerSourcePerIssue（默认 3）；
 * 来源可用 source.maxIntelPerSource 单独覆盖（例如中文媒体读入更深、当期保留更多条）。
 */
export function resolveIntelSourceCaps(config, runtime = {}) {
  const globalCap = Math.max(1, Math.floor(Number(runtime?.maxIntelPerSourcePerIssue) || 3));
  const overrides = {};
  for (const source of config?.sources || []) {
    const raw = Number(source?.maxIntelPerSource);
    if (Number.isFinite(raw) && raw >= 1) overrides[source.id] = Math.min(50, Math.floor(raw));
  }
  return { globalCap, overrides, capFor: (sourceId) => overrides[sourceId] ?? globalCap };
}

/** 统计本期 LLM 阅读稿：命中缓存的篇数与新生成的篇数（single + radar + series） */function summarizeReadingCache(readings) {
  let hits = 0;
  let generated = 0;
  const visit = (reading) => {
    const generation = reading?.generation;
    if (!generation || generation.readerKind !== 'llm') return;
    if (generation.cached === true) hits += 1;
    else generated += 1;
  };
  for (const record of Object.values(readings.single || {})) visit(record);
  for (const record of Object.values(readings.radar || {})) visit(record);
  for (const group of Object.values(readings.series || {})) {
    for (const record of Object.values(group || {})) visit(record);
  }
  return { hits, generated };
}

/**
 * 跨期去重：读取最近 lookbackDays 天内、早于本期日期的往期 issue，
 * 汇总已正式解读的论文 id 与已发布的情报 id：
 * - 论文在候选挑选前剔除（由 arxiv 适配器按 excludePaperIds 处理），淡日不会重复解读同一篇；
 * - 情报入库前按 intelId 剔除，避免 5 天窗口把往期已发布的情报再次算作“今日情报”。
 */
async function loadPriorIssueCoverage(root, { issueDate, lookbackDays }) {
  const coverage = { lookbackDays, issueDates: [], paperIds: new Set(), intelIds: new Set() };
  if (!(lookbackDays > 0)) return coverage;
  const issuesDir = path.join(root, 'content', 'issues');
  let files = [];
  try {
    files = await fs.readdir(issuesDir);
  } catch {
    return coverage;
  }
  const floorDate = addDays(issueDate, -lookbackDays);
  for (const file of files) {
    const match = /^(\d{4}-\d{2}-\d{2})\.json$/.exec(file);
    if (!match) continue;
    const date = match[1];
    if (date >= issueDate || date < floorDate) continue;
    let issue;
    try {
      issue = await readJson(path.join(issuesDir, file));
    } catch {
      continue;
    }
    coverage.issueDates.push(date);
    for (const id of issue.paperIds || []) coverage.paperIds.add(id);
    for (const item of issue.intel || []) {
      if (item && item.id) coverage.intelIds.add(item.id);
    }
  }
  coverage.issueDates.sort((a, b) => b.localeCompare(a));
  return coverage;
}

export async function runDaily({
  root = process.cwd(),
  date = null,
  demo = false,
  live = false,
  build = true,
  outDir = null,
  readerAdapter = null,
} = {}) {
  const config = await loadConfig(root);
  const runtime = runtimeWithEnv(config);
  const issueDate = date || todayInTimeZone(runtime.timezone);
  if (!isValidDate(issueDate)) throw new Error(`日期格式非法：${issueDate}（应为 YYYY-MM-DD）`);

  const dataMode = live ? 'live' : demo ? 'demo' : runtime.dataMode || 'demo';
  // 论文窗口与情报窗口分离：论文默认 3 天（紧跟最新投稿），情报默认沿用 windowDays（5 天）；
  // 两者都会叠加跨期去重，往期已收录的论文/情报不会重复进入本期。
  const paperWindowDays = Math.abs(Number(runtime.paperWindowDays ?? runtime.windowDays ?? 5)) || 5;
  const intelWindowDays = Math.abs(Number(runtime.intelWindowDays ?? runtime.windowDays ?? 5)) || 5;
  const lookbackDays = dataMode === 'live'
    ? Math.max(0, Math.floor(Number(runtime.crossIssueLookbackDays ?? 0) || 0))
    : 0;
  const coverage = await loadPriorIssueCoverage(root, { issueDate, lookbackDays });
  const collection = await collectSources(config, {
    root,
    issueDate,
    dataMode,
    timezone: runtime.timezone,
    windowDays: paperWindowDays,
    intelWindowDays,
    excludePaperIds: coverage.paperIds,
  });
  const fromDate = addDays(issueDate, -paperWindowDays);
  const intelFromDate = addDays(issueDate, -intelWindowDays);

  // 1) 日期窗口
  const inWindow = [];
  const excludedOutsideWindow = [];
  for (const paper of collection.papers) {
    if (paper.publishedAt >= fromDate && paper.publishedAt <= issueDate) inWindow.push(paper);
    else excludedOutsideWindow.push({ paperId: paper.id, publishedAt: paper.publishedAt, reason: 'outside_date_window' });
  }

  // 1b) 情报：日期窗口 → 跨期去重（往期已发布）→ 单来源当期上限（防止单一媒体刷屏）
  const intelInWindow = collection.intel.filter((item) => item.publishedAt >= intelFromDate && item.publishedAt <= issueDate);
  const excludedPriorIntel = [];
  const freshIntel = [];
  for (const item of intelInWindow) {
    if (coverage.intelIds.has(item.id)) {
      excludedPriorIntel.push({
        intelId: item.id,
        title: item.title,
        publishedAt: item.publishedAt,
        sourceId: item.sources?.[0]?.sourceId || null,
        reason: 'already_published_in_previous_issue',
      });
      continue;
    }
    freshIntel.push(item);
  }
  const intelCaps = resolveIntelSourceCaps(config, runtime);
  const maxIntelPerSource = intelCaps.globalCap;
  const keptIntelBySource = new Map();
  const intel = [];
  const intelCappedBySource = [];
  for (const item of freshIntel) {
    const sourceId = item.sources?.[0]?.sourceId || 'unknown';
    const used = keptIntelBySource.get(sourceId) || 0;
    if (used >= intelCaps.capFor(sourceId)) {
      intelCappedBySource.push({ intelId: item.id, title: item.title, publishedAt: item.publishedAt, sourceId });
      continue;
    }
    keptIntelBySource.set(sourceId, used + 1);
    intel.push(item);
  }

  // 1c) 情报详情增强：抓取原始页面正文并用 LLM 生成结构化解读（发生了什么 / 关键要点 / 为什么值得关注 / 材料边界）；
  //     方向归类保持不变，抓取或校验失败时回退原有模板文案并留痕，不阻断整期。
  const intelEnrichment = await enrichIntelItems({ intel, config, root, env: process.env, dataMode, runtime });
  if (intelEnrichment.items !== intel) intel.splice(0, intel.length, ...intelEnrichment.items);
  const intelEnrichmentSummary = intelEnrichment.summary;

  // 2) 去重：保持候选顺序，重复项只保留第一条
  const seen = new Map();
  const candidates = [];
  const dedupedPaperIds = [];
  for (const paper of inWindow) {
    const key = dedupeKey(paper);
    if (seen.has(key)) {
      dedupedPaperIds.push({ paperId: paper.id, duplicateOf: seen.get(key), key });
      continue;
    }
    seen.set(key, paper.id);
    candidates.push(paper);
  }
  const candidatePaperIds = candidates.map((paper) => paper.id);

  // 3) 形成候选集合（strict：后续不得加入候选之外的论文）
  // 阅读器适配器：CLI/参数 > TRACKER_READER > runtime.readerAdapter；
  // runtime.readerAdapter 为 "auto" 时，demo 用 demoReaderAdapter（默认 template），live 用 llm。
  const adapterId = readerAdapter || process.env.TRACKER_READER || defaultReaderAdapter(runtime, dataMode);
  const reader = getReader(adapterId, { config, root, env: process.env });
  const readerInfo = typeof reader.describe === 'function' ? reader.describe() : { id: reader.id, kind: reader.kind || 'unknown' };

  const readablePapers = [];
  const unresolvedNotes = new Map();
  for (const paper of candidates) {
    let readable = false;
    try {
      readable = Boolean(await reader.canRead(paper));
    } catch (error) {
      unresolvedNotes.set(paper.id, { status: 'failed', reason: `读取论文材料失败：${error.message}` });
    }
    if (readable) readablePapers.push(paper);
  }

  // strict 候选模式下不靠丢弃候选来满足软上限；若超限只记录告警
  const softCap = Number(runtime.maxPapersPerIssue) || 8;

  // 4) 生成三种阅读稿（信息底线相同，展开方式不同）
  // 单篇阅读失败只影响该篇（进入未完成候选，status=failed），不阻断整期。
  const readings = { single: {}, radar: {}, series: {} };
  const readerFailures = [];
  const formal = [];
  for (const paper of readablePapers) {
    try {
      const single = await reader.read({ paper, mode: 'single', issueDate });
      const radar = await reader.read({ paper, mode: 'radar', issueDate });
      readings.single[paper.id] = single;
      readings.radar[paper.id] = radar;
      formal.push(paper);
    } catch (error) {
      delete readings.single[paper.id];
      delete readings.radar[paper.id];
      const reason = `阅读生成失败：${error.message}`;
      unresolvedNotes.set(paper.id, { status: 'failed', reason });
      readerFailures.push({ paperId: paper.id, title: paper.title, mode: 'single+radar', ...summarizeFailure(error) });
    }
  }

  const formalById = new Map(formal.map((paper) => [paper.id, paper]));
  const unresolvedCandidates = candidates
    .filter((paper) => !formalById.has(paper.id))
    .map((paper) => unresolvedFromPaper(paper, unresolvedNotes.get(paper.id) || {}));

  const series = [];
  const fixtureSeries = collection.fixture?.series || [];
  const skippedSeries = [];
  let seriesClustering = null;

  if (collection.isFixture) {
    // 演示 fixture：串讲条目由 fixture 提供（人工整理的元数据），这里只补每篇的 series 阅读稿
    for (const entry of fixtureSeries) {
      const paperIds = (entry.paperIds || []).filter((id) => formalById.has(id));
      if (paperIds.length < 2) {
        skippedSeries.push({ seriesId: entry.id, reason: '入选论文少于两篇，本期不生成串讲' });
        continue;
      }
      const seriesReadings = {};
      let currentPaperId = null;
      try {
        for (const paperId of paperIds) {
          currentPaperId = paperId;
          seriesReadings[paperId] = await reader.read({
            paper: formalById.get(paperId),
            mode: 'series',
            issueDate,
            seriesId: entry.id,
          });
        }
        currentPaperId = null;
      } catch (error) {
        const failedPaper = formalById.get(currentPaperId);
        skippedSeries.push({ seriesId: entry.id, reason: `串讲阅读生成失败：${error.message}` });
        readerFailures.push({
          paperId: currentPaperId,
          title: failedPaper?.title || '',
          mode: 'series',
          seriesId: entry.id,
          ...summarizeFailure(error),
        });
        continue;
      }
      readings.series[entry.id] = seriesReadings;
      series.push({
        id: entry.id,
        title: entry.title,
        sharedProblem: entry.sharedProblem,
        paperIds,
        comparisonRows: entry.comparisonRows,
        synthesis: entry.synthesis,
        chooseGuide: entry.chooseGuide || [],
        openQuestions: entry.openQuestions || [],
        evidenceBoundary: entry.evidenceBoundary,
      });
    }
  } else {
    // live 模式：按论文主方向自动聚类，同一主方向至少 minClusterSize 篇才生成一组串讲；
    // 串讲综合由阅读器 synthesizeSeries 基于各篇单篇阅读稿与材料生成，失败只跳过该组并留痕，不阻断整期。
    const seriesOptions = resolveSeriesOptions(runtime);
    const clustering = clusterPapersForSeries(formal, {
      issueDate,
      directions: config.directions,
      options: seriesOptions,
    });
    seriesClustering = {
      enabled: seriesOptions.enabled,
      strategy: clustering.options.strategy,
      minClusterSize: seriesOptions.minClusterSize,
      maxSeriesPerIssue: seriesOptions.maxSeriesPerIssue,
      maxPapersPerSeries: seriesOptions.maxPapersPerSeries,
      clusters: [],
      skippedClusters: clustering.skippedClusters,
      smallClusters: clustering.smallClusters,
      ungrouped: clustering.ungrouped,
    };
    for (const cluster of clustering.clusters) {
      const record = {
        seriesId: cluster.id,
        directionId: cluster.directionId,
        directionName: cluster.directionName,
        paperIds: cluster.paperIds,
        status: 'skipped',
        reason: '',
        ...(cluster.skippedPaperIds.length > 0
          ? { skippedPaperIds: cluster.skippedPaperIds, overflowReason: cluster.overflowReason }
          : {}),
      };
      seriesClustering.clusters.push(record);
      if (typeof reader.synthesizeSeries !== 'function') {
        record.reason = '当前阅读器不支持串讲综合生成（缺少 synthesizeSeries）';
        skippedSeries.push({ seriesId: cluster.id, reason: record.reason });
        continue;
      }
      let meta;
      try {
        meta = await reader.synthesizeSeries({
          seriesId: cluster.id,
          issueDate,
          directionId: cluster.directionId,
          directionName: cluster.directionName,
          papers: cluster.papers,
          singleReadings: Object.fromEntries(cluster.paperIds.map((id) => [id, readings.single[id]])),
        });
      } catch (error) {
        record.reason = `串讲综合生成失败：${error.message}`;
        skippedSeries.push({ seriesId: cluster.id, reason: record.reason });
        readerFailures.push({
          paperId: null,
          title: defaultSeriesTitle(cluster.directionName, cluster.paperIds.length),
          mode: 'series-synthesis',
          seriesId: cluster.id,
          ...summarizeFailure(error),
        });
        continue;
      }
      const seriesReadings = {};
      let currentPaperId = null;
      try {
        for (const paperId of cluster.paperIds) {
          currentPaperId = paperId;
          seriesReadings[paperId] = await reader.read({
            paper: formalById.get(paperId),
            mode: 'series',
            issueDate,
            seriesId: cluster.id,
          });
        }
        currentPaperId = null;
      } catch (error) {
        const failedPaper = formalById.get(currentPaperId);
        record.reason = `串讲阅读生成失败：${error.message}`;
        skippedSeries.push({ seriesId: cluster.id, reason: record.reason });
        readerFailures.push({
          paperId: currentPaperId,
          title: failedPaper?.title || '',
          mode: 'series',
          seriesId: cluster.id,
          ...summarizeFailure(error),
        });
        continue;
      }
      readings.series[cluster.id] = seriesReadings;
      record.status = 'generated';
      delete record.reason;
      series.push({
        id: cluster.id,
        title: meta.title,
        sharedProblem: meta.sharedProblem,
        paperIds: cluster.paperIds,
        comparisonRows: meta.comparisonRows,
        synthesis: meta.synthesis,
        chooseGuide: meta.chooseGuide || [],
        openQuestions: meta.openQuestions || [],
        evidenceBoundary: meta.evidenceBoundary,
        directionId: cluster.directionId,
        generation: meta.generation,
      });
    }
  }

  const topPicks = topPicksFor(formal, collection.fixture?.topPicks, Number(runtime.topPicksLimit) || 2);
  if (topPicks.length === 0 && formal.length > 0) topPicks.push(formal[0].id);

  const topPicksNote = formal.length > 0
    ? `Top picks 只表示建议阅读顺序；全部 ${formal.length} 篇入选论文均按同一信息底线完整解读，未进入 Top picks 不代表覆盖减少或质量更低。`
    : '本期没有生成正式解读的论文，Top picks 为空（Top picks 仅表示建议阅读顺序）。';

  const sourceSummary = summarizeSourceRuns(collection.sourceRuns);
  const directionIds = [...new Set([...formal.flatMap((paper) => paper.directionIds), ...intel.flatMap((item) => item.directionIds)])];
  const generatedAt = new Date().toISOString();
  const summaryParts = [
    `本期覆盖 ${config.directions.map((direction) => direction.name).join('、')}。`,
    `在 ${fromDate} 至 ${issueDate} 的窗口内收到 ${candidatePaperIds.length} 篇候选论文：${formal.length} 篇生成正式雷达解读，${unresolvedCandidates.length} 篇因材料或生成问题保留明确状态。`,
    `另有 ${intel.length} 条研究进展、动态与重大事件，逐条标注来源与核实状态。`,
  ];
  if (collection.isFixture) summaryParts.push('全部内容为演示 fixture（虚构数据），仅用于验证站点结构与阅读协议。');
  else {
    const enrichNote =
      intelEnrichmentSummary && intelEnrichmentSummary.enabled && !intelEnrichmentSummary.skipped
        ? '，并由 LLM 基于抓取的原始页面正文（不可用时回退 feed 摘要）自动摘要为「发生了什么 / 关键要点 / 为什么值得关注 / 材料边界」'
        : '';
    summaryParts.push(`本期论文来自真实来源采集（当前接入 arXiv API），动态情报来自已启用的 RSS/Atom feed 与 OpenReview 会议投稿公共检索（只含标题、摘要等元数据，未抓全文）${enrichNote}；方向归类由关键词规则自动完成，同方向串讲按论文主方向自动聚类，均未做人工筛选或标注。`);
  }

  const readerKind = readerInfo.kind || 'unknown';
  const knownLimitations = [];
  if (collection.isFixture) {
    knownLimitations.push('演示 fixture 中的论文、作者、实验数字、引文与外部链接均为虚构。');
    knownLimitations.push('来源失败状态由 fixture 模拟，不代表真实网络结果。');
    knownLimitations.push(
      readerKind === 'template'
        ? '本期阅读稿由模板阅读器（template）重排 fixture 种子生成，未调用真实 LLM；配置 LLM_* 并用 --reader llm 可切换为真实论文阅读器。'
        : '本期阅读稿由真实 LLM 阅读器基于 fixture 种子材料生成，材料本身仍为虚构演示数据。',
    );
  } else {
    knownLimitations.push('live 模式论文来自真实来源采集（当前接入 arXiv API），动态情报来自已启用的 RSS/Atom feed 与 OpenReview 公共检索（只含标题、链接与摘要等元数据，未抓正文；OpenReview 条目是投稿/更新记录，不代表录用或同行评审结论）；方向归类与同方向串讲聚类由关键词规则和论文主方向自动完成，未做人工标注，正式阅读稿中的方向与任务判断以论文全文为准。');
    knownLimitations.push('全文优先取 arXiv LaTeXML HTML，缺失时回退到 PDF 文本层提取；PDF 提取不还原公式版面，可能丢失部分符号与表格结构；HTML 论文的 <figure> 图表会下载到 content/figures/ 并内嵌到自包含页面（保留图注与出处），PDF 论文不提取图表。');
    knownLimitations.push('同方向串讲（series）只按论文主方向聚类：同一主方向本期至少入选两篇才生成一组，次要方向不参与聚类；串讲综合依据各篇单篇阅读稿生成，比较单元格中的数字须与对应论文材料一致，但比较维度由模型选择，可能仍有漏项；不排统一榜、没有证据不画继承箭头；综合或串讲阅读稿生成失败时该组不发布并在 manifest.skippedSeries 留痕。');
    if (readerKind === 'template') {
      knownLimitations.push('本期使用模板阅读器（template）；它只适用于 fixture 演示数据，不适用于真实论文，真实论文会被保留为未完成候选。');
    }
    if (intelEnrichmentSummary && intelEnrichmentSummary.enabled && !intelEnrichmentSummary.skipped) {
      knownLimitations.push(`动态情报详情由 LLM（${intelEnrichmentSummary.model || 'unknown'}，提示词 ${intelEnrichmentSummary.promptVersion || ''}）基于本站抓取的原始页面正文与 feed / OpenReview 元数据自动摘要：生成文本中的数字须能在材料中溯源，原始页面抓取失败或校验耗尽时回退为 feed 标题与摘要的模板文案；部分站点有付费墙、反爬或依赖 JS 渲染，可能取不到正文，摘要与要点仍需回到原文核对，不替代原文。`);
    }
  }

  const manifest = {
    runId: `run-${issueDate}`,
    issueDate,
    generatedAt,
    dataMode,
    candidatePolicy: runtime.candidatePolicy || 'strict',
    givenCandidates: Boolean(collection.fixture?.papers),
    candidatePaperIds,
    candidatesIn: candidatePaperIds.length,
    included: formal.length,
    unresolved: unresolvedCandidates.length,
    window: {
      from: fromDate,
      to: issueDate,
      days: paperWindowDays,
      intelFrom: intelFromDate,
      intelDays: intelWindowDays,
    },
    crossIssueDedupe: {
      lookbackDays: coverage.lookbackDays,
      priorIssueDates: coverage.issueDates,
      priorPaperIds: coverage.paperIds.size,
      priorIntelIds: coverage.intelIds.size,
      excludedCoveredPaperIds: collection.sourceRuns.flatMap((run) =>
        Array.isArray(run.excludedAlreadyCovered) ? run.excludedAlreadyCovered : [],
      ),
      excludedPriorIntel,
    },
    intelSourceCap: {
      maxPerSource: maxIntelPerSource,
      capsBySource: intelCaps.overrides,
      keptBySource: Object.fromEntries(keptIntelBySource),
      cappedOut: intelCappedBySource,
    },
    excludedOutsideWindow,
    dedupedPaperIds,
    reader: reader.id,
    readerAdapter: adapterId,
    readerInfo,
    readerFailures,
    readingCache: summarizeReadingCache(readings),
    topPicksOrderOnly: true,
    softCap,
    softCapExceeded: formal.length > softCap,
    seriesIds: series.map((entry) => entry.id),
    skippedSeries,
    ...(seriesClustering ? { seriesClustering } : {}),
    intelEnrichment: intelEnrichmentSummary,
    directions: config.directions.map((direction) => direction.id),
    knownLimitations,
  };

  const issue = {
    schemaVersion: 1,
    issueId: `issue-${issueDate}`,
    date: issueDate,
    generatedAt,
    dataMode,
    isFixture: Boolean(collection.isFixture),
    notice: collection.notice || '',
    title: `${issueDate} 研究方向雷达`,
    summary: summaryParts.join(''),
    directionIds,
    paperIds: formal.map((paper) => paper.id),
    unresolvedCandidates,
    seriesIds: series.map((entry) => entry.id),
    intel,
    topPicks,
    topPicksNote,
    sources: collection.sourceRuns,
    sourceSummary,
    manifest,
    validation: null,
  };

  const generated = {
    issueDate,
    dataMode,
    isFixture: Boolean(collection.isFixture),
    notice: collection.notice || '',
    papers: formal,
    unresolvedCandidates,
    series,
    intel,
    topPicks,
    topPicksNote,
    sources: collection.sourceRuns,
    sourceSummary,
    manifest,
    readings,
    issue,
  };

  const validation = validateGenerated(generated);
  for (const failure of readerFailures) {
    const where = failure.seriesId
      ? failure.paperId
        ? `${failure.paperId}（series ${failure.seriesId}）`
        : `series ${failure.seriesId}`
      : failure.paperId;
    validation.warnings.push(`阅读生成失败：${where} —— ${String(failure.message).slice(0, 200)}`);
  }
  generated.validation = validation;
  issue.validation = validation;

  if (!validation.ok) {
    const failurePath = path.join(root, 'content', 'runs', `${issueDate}-failed-${Date.now()}.json`);
    await writeJsonAtomic(failurePath, {
      issueDate,
      generatedAt,
      status: 'validation_failed',
      errors: validation.errors,
      warnings: validation.warnings,
      manifest,
    });
    throw new Error(`内容校验失败，未发布本期内容（详见 ${failurePath}）：\n- ${validation.errors.join('\n- ')}`);
  }

  await saveGenerated(root, generated);

  let site = null;
  if (build) {
    try {
      site = await buildSite({
        root,
        outDir: outDir || path.resolve(root, runtime.siteOutputDir || 'dist'),
      });
    } catch (error) {
      const failurePath = path.join(root, 'content', 'runs', `${issueDate}-build-failed-${Date.now()}.json`);
      await writeJsonAtomic(failurePath, {
        issueDate,
        generatedAt: new Date().toISOString(),
        status: 'site_build_failed',
        error: error.message,
        manifest,
      });
      throw error;
    }
  }

  return { generated, validation, site, warnings: [...validation.warnings] };
}
