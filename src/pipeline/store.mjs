import fs from 'node:fs/promises';
import path from 'node:path';
import { loadConfig } from '../lib/config.mjs';
import { listJsonFiles, naturalCompare, readJson, readJsonIfExists, writeJsonAtomic } from '../lib/util.mjs';

function contentPaths(root) {
  const base = path.join(root, 'content');
  return {
    base,
    papers: path.join(base, 'papers'),
    readings: path.join(base, 'readings'),
    series: path.join(base, 'series'),
    issues: path.join(base, 'issues'),
    runs: path.join(base, 'runs'),
  };
}

/**
 * 清理同一期号重跑后遗留的旧论文 / 旧串讲缓存。
 *
 * 场景：daily 对同一日期重跑时，生成器会写出一套新的 issue.paperIds / seriesIds，
 * 但旧的 content/papers、content/readings、content/series、content/figures 不会自动消失。
 * 这些孤儿条目会让「单篇精读 / 同方向串讲」索引列出已不属于任何一期的内容，并产生指向
 * 不存在雷达锚点的断链。这里在写新内容前按上一次同日期 issue.json 的清单反向清理，
 * 只删除不再被任何一期引用的条目，避免误删其他期共用的论文/串讲。
 */
async function cleanupSuperseded(root, paths, issue, previousIssue, previousSeries, generated) {
  if (!previousIssue) return;
  const referencedPapers = new Set();
  const referencedSeries = new Set();
  for (const file of await listJsonFiles(paths.issues)) {
    const other = await readJson(file);
    if (other.date === issue.date) continue;
    for (const id of other.paperIds || []) referencedPapers.add(id);
    for (const id of other.seriesIds || []) referencedSeries.add(id);
  }
  const newPaperIds = new Set(issue.paperIds || []);
  const newSeriesPapers = new Map((generated.series || []).map((series) => [series.id, new Set(series.paperIds || [])]));
  for (const paperId of previousIssue.paperIds || []) {
    if (newPaperIds.has(paperId) || referencedPapers.has(paperId)) continue;
    await fs.rm(path.join(paths.papers, `${paperId}.json`), { force: true });
    await fs.rm(path.join(paths.readings, `${paperId}__single.json`), { force: true });
    await fs.rm(path.join(paths.readings, `${paperId}__radar.json`), { force: true });
    await fs.rm(path.join(root, 'content', 'figures', paperId), { recursive: true, force: true });
  }
  const newSeriesIds = new Set(issue.seriesIds || []);
  for (const entry of previousSeries) {
    const keptPapers = newSeriesPapers.get(entry.id);
    for (const paperId of entry.paperIds) {
      if (keptPapers && keptPapers.has(paperId)) continue;
      await fs.rm(path.join(paths.readings, `${entry.id}__${paperId}__series.json`), { force: true });
    }
    if (!newSeriesIds.has(entry.id) && !referencedSeries.has(entry.id)) {
      await fs.rm(path.join(paths.series, `${entry.id}.json`), { force: true });
    }
  }
}

export async function saveGenerated(root, generated) {
  const paths = contentPaths(root);
  const issue = generated.issue || generated;
  const previousIssue = await readJsonIfExists(path.join(paths.issues, `${issue.date}.json`));
  const previousSeries = [];
  if (previousIssue) {
    for (const seriesId of previousIssue.seriesIds || []) {
      const meta = await readJsonIfExists(path.join(paths.series, `${seriesId}.json`));
      previousSeries.push({ id: seriesId, paperIds: meta?.paperIds || [] });
    }
  }
  await cleanupSuperseded(root, paths, issue, previousIssue, previousSeries, generated);

  for (const paper of generated.papers) {
    await writeJsonAtomic(path.join(paths.papers, `${paper.id}.json`), paper);
  }

  for (const paper of generated.papers) {
    await writeJsonAtomic(
      path.join(paths.readings, `${paper.id}__single.json`),
      generated.readings.single[paper.id],
    );
    await writeJsonAtomic(
      path.join(paths.readings, `${paper.id}__radar.json`),
      generated.readings.radar[paper.id],
    );
  }

  for (const series of generated.series) {
    const { readings: _ignored, ...meta } = series;
    await writeJsonAtomic(path.join(paths.series, `${series.id}.json`), meta);
    for (const paperId of series.paperIds) {
      await writeJsonAtomic(
        path.join(paths.readings, `${series.id}__${paperId}__series.json`),
        generated.readings.series[series.id][paperId],
      );
    }
  }

  await writeJsonAtomic(path.join(paths.issues, `${issue.date}.json`), issue);

  const runReport = {
    runId: generated.manifest?.runId || `run-${issue.date}`,
    issueDate: issue.date,
    generatedAt: issue.generatedAt,
    dataMode: issue.dataMode,
    isFixture: issue.isFixture,
    manifest: generated.manifest,
    sourceSummary: generated.sourceSummary,
    validation: generated.issue?.validation || issue.validation,
    unresolvedCandidates: (generated.unresolvedCandidates || []).map((item) => ({
      paperId: item.paperId,
      title: item.title,
      status: item.status,
      reason: item.reason,
    })),
    readingStatuses: Object.fromEntries(
      (generated.papers || []).map((paper) => [
        paper.id,
        { single: 'full', radar: 'full', series: 'full' },
      ]),
    ),
  };
  await writeJsonAtomic(path.join(paths.runs, `${issue.date}.json`), runReport);
}

export async function loadSiteData(root) {
  const config = await loadConfig(root);
  const paths = contentPaths(root);

  const issues = [];
  for (const file of await listJsonFiles(paths.issues)) {
    issues.push(await readJson(file));
  }
  issues.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  if (issues.length === 0) {
    throw new Error('content/issues 为空：请先运行 npm run demo（或 npm run daily）生成内容。');
  }

  const papersById = new Map();
  for (const file of await listJsonFiles(paths.papers)) {
    const paper = await readJson(file);
    papersById.set(paper.id, paper);
  }

  const readings = { single: {}, radar: {} };
  const seriesReadings = new Map();
  for (const file of await listJsonFiles(paths.readings)) {
    const base = path.basename(file, '.json');
    const reading = await readJson(file);
    if (base.endsWith('__single')) {
      readings.single[base.slice(0, -'__single'.length)] = reading;
    } else if (base.endsWith('__radar')) {
      readings.radar[base.slice(0, -'__radar'.length)] = reading;
    } else if (base.endsWith('__series')) {
      const parts = base.split('__');
      if (parts.length === 3) {
        const [seriesId, paperId] = parts;
        if (!seriesReadings.has(seriesId)) seriesReadings.set(seriesId, {});
        seriesReadings.get(seriesId)[paperId] = reading;
      }
    }
  }

  const seriesById = new Map();
  for (const file of await listJsonFiles(paths.series)) {
    const meta = await readJson(file);
    seriesById.set(meta.id, { ...meta, readings: seriesReadings.get(meta.id) || {} });
  }

  const runs = [];
  for (const file of await listJsonFiles(paths.runs)) {
    // 失败记录（<date>-failed-*.json / <date>-build-failed-*.json）仅作审计留痕，不当作正常一期参与站点展示
    if (path.basename(file).includes('-failed-')) continue;
    runs.push(await readJson(file));
  }
  runs.sort((a, b) => {
    const byDate = String(b.issueDate).localeCompare(String(a.issueDate));
    if (byDate !== 0) return byDate;
    return String(b.generatedAt || '').localeCompare(String(a.generatedAt || ''));
  });

  return { config, issues, papersById, seriesById, readings, runs };
}

/**
 * 站点保留策略：只把最近 site.retention.maxIssues 期构建进站点（控制 Pages 体积）。
 * 只影响 dist 渲染，不删除 content/ 中的历史数据；把上限调大或设为 0 即可重新发布旧期。
 */
export function applyRetention(data, config) {
  const raw = config?.site?.retention?.maxIssues;
  const parsed = Number(raw);
  const maxIssues = Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  const totalIssues = data.issues.length;
  const baseRetention = {
    maxIssues,
    totalIssues,
    keptIssues: totalIssues,
    droppedIssues: 0,
    oldestKept: data.issues[totalIssues - 1]?.date || null,
    droppedDates: [],
  };
  if (!maxIssues || totalIssues <= maxIssues) {
    return { ...data, retention: baseRetention };
  }
  const keptIssues = data.issues.slice(0, maxIssues);
  const droppedIssues = data.issues.slice(maxIssues);
  const keptPaperIds = new Set(keptIssues.flatMap((issue) => issue.paperIds || []));
  const keptSeriesIds = new Set(keptIssues.flatMap((issue) => issue.seriesIds || []));
  const keptDates = new Set(keptIssues.map((issue) => issue.date));
  const papersById = new Map([...data.papersById].filter(([id]) => keptPaperIds.has(id)));
  const seriesById = new Map([...data.seriesById].filter(([id]) => keptSeriesIds.has(id)));
  const readings = {
    single: Object.fromEntries(Object.entries(data.readings.single).filter(([id]) => keptPaperIds.has(id))),
    radar: Object.fromEntries(Object.entries(data.readings.radar).filter(([id]) => keptPaperIds.has(id))),
  };
  return {
    ...data,
    issues: keptIssues,
    papersById,
    seriesById,
    readings,
    runs: data.runs.filter((run) => keptDates.has(run.issueDate)),
    retention: {
      ...baseRetention,
      keptIssues: keptIssues.length,
      droppedIssues: droppedIssues.length,
      oldestKept: keptIssues[keptIssues.length - 1]?.date || null,
      droppedDates: droppedIssues.map((issue) => issue.date),
    },
  };
}

export function buildIssueView(data, issue) {
  const papers = issue.paperIds.map((id) => data.papersById.get(id)).filter(Boolean);
  const series = [];
  for (const seriesId of issue.seriesIds || []) {
    const entry = data.seriesById.get(seriesId);
    if (!entry) continue;
    const validMembers = entry.paperIds.filter(
      (paperId) => data.readings.single[paperId] && data.readings.radar[paperId] && entry.readings?.[paperId],
    );
    if (validMembers.length === entry.paperIds.length) series.push(entry);
  }

  return {
    issue,
    date: issue.date,
    issueDate: issue.date,
    generatedAt: issue.generatedAt,
    dataMode: issue.dataMode,
    isFixture: issue.isFixture,
    notice: issue.notice,
    papers,
    unresolvedCandidates: issue.unresolvedCandidates || [],
    series: series.map((entry) => ({
      id: entry.id,
      title: entry.title,
      directionId: entry.directionId || null,
      sharedProblem: entry.sharedProblem,
      paperIds: entry.paperIds,
      comparisonRows: entry.comparisonRows,
      synthesis: entry.synthesis,
      chooseGuide: entry.chooseGuide || [],
      openQuestions: entry.openQuestions || [],
      evidenceBoundary: entry.evidenceBoundary,
    })),
    intel: issue.intel || [],
    topPicks: issue.topPicks || [],
    topPicksNote: issue.topPicksNote || '',
    sources: issue.sources || [],
    sourceSummary: issue.sourceSummary || { total: (issue.sources || []).length },
    manifest: issue.manifest || {},
    validation: issue.validation || null,
    readings: {
      single: Object.fromEntries(papers.map((paper) => [paper.id, data.readings.single[paper.id]])),
      radar: Object.fromEntries(papers.map((paper) => [paper.id, data.readings.radar[paper.id]])),
      series: Object.fromEntries(
        series.map((entry) => [
          entry.id,
          Object.fromEntries(entry.paperIds.map((paperId) => [paperId, entry.readings[paperId]])),
        ]),
      ),
    },
  };
}

export async function loadLatestView(root) {
  const rawData = await loadSiteData(root);
  const data = applyRetention(rawData, rawData.config);
  return { data, view: buildIssueView(data, data.issues[0]) };
}

export async function readRunReport(root, issueDate) {
  return readJsonIfExists(path.join(contentPaths(root).runs, `${issueDate}.json`), null);
}

export { contentPaths, naturalCompare };
