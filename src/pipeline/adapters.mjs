import path from 'node:path';
import { readJson, addDays, deepClone } from '../lib/util.mjs';
import { collectArxivSource } from './sources/arxiv.mjs';
import { collectFeedsSource, mergeIntelItems } from './sources/feeds.mjs';
import { collectOpenReviewSource } from './sources/openreview.mjs';
import { collectCompanyWatchSource } from './sources/company-watch.mjs';

function resolveDates(items, issueDate) {
  return (items || []).map((item) => {
    const copy = deepClone(item);
    const offset = Number.isInteger(copy.publishedAtOffset) ? copy.publishedAtOffset : 0;
    delete copy.publishedAtOffset;
    copy.publishedAt = copy.publishedAt || addDays(issueDate, offset);
    if (Array.isArray(copy.sources)) {
      copy.sources = copy.sources.map((source) => {
        const resolved = { ...source };
        const sourceOffset = Number.isInteger(resolved.publishedAtOffset) ? resolved.publishedAtOffset : offset;
        delete resolved.publishedAtOffset;
        resolved.publishedAt = resolved.publishedAt || addDays(issueDate, sourceOffset);
        return resolved;
      });
    }
    return copy;
  });
}

/**
 * 真实来源适配器注册表：adapter 名称 → 运行函数。
 * 运行函数签名：({ source, config, root, issueDate, windowDays, timezone, env })
 * 返回 { papers, intel, status, details }；抛出异常表示该来源失败。
 */
export const LIVE_ADAPTERS = {
  arxiv: collectArxivSource,
  feeds: collectFeedsSource,
  openreview: collectOpenReviewSource,
  'company-watch': collectCompanyWatchSource,
};

/** 只产情报的来源适配器：使用情报窗口（runtime.intelWindowDays）而不是论文窗口 */
const INTEL_ONLY_ADAPTERS = new Set(['feeds', 'openreview', 'company-watch']);

function sourceAppliesToMode(source, dataMode) {
  const modes = Array.isArray(source.modes) && source.modes.length > 0 ? source.modes : ['demo', 'live'];
  return modes.includes(dataMode);
}

/**
 * 采集适配器统一返回 { status, items, error, note }。
 * 接入真实来源时，在这里新增 adapter，不要修改后续筛选/阅读/发布逻辑。
 */
export async function loadFixtureDataset(root, fixturePath, issueDate) {
  const dataset = await readJson(path.resolve(root, fixturePath));
  return {
    ...dataset,
    papers: resolveDates(dataset.papers, issueDate),
    intel: resolveDates(dataset.intel, issueDate),
  };
}

async function collectDemoSources(config, { root, issueDate }) {
  const runtime = config.runtime;
  const fixture = await loadFixtureDataset(root, runtime.fixturePath, issueDate);
  const papers = fixture.papers || [];
  const intel = fixture.intel || [];
  const sourceRuns = [];

  for (const source of config.sources.filter((entry) => sourceAppliesToMode(entry, 'demo'))) {
    const base = {
      sourceId: source.id,
      name: source.name,
      kind: source.kind,
      adapter: source.adapter || null,
      itemCount: 0,
      paperCount: 0,
      intelCount: 0,
      error: null,
      note: '',
    };

    if (!source.enabled || !source.adapter) {
      sourceRuns.push({
        ...base,
        status: 'unconfigured',
        note: source.note || '未启用或未配置适配器',
      });
      continue;
    }

    if (source.adapter !== 'fixture') {
      sourceRuns.push({
        ...base,
        status: 'failed',
        error: `来源 ${source.id} 配置为 ${source.adapter} 适配器，但 demo 模式只读取 fixture。`,
      });
      continue;
    }

    const simulated = fixture.sourceRuns?.[source.id];
    if (simulated?.status === 'failed') {
      sourceRuns.push({
        ...base,
        status: 'failed',
        error: simulated.error || 'fixture 模拟来源失败',
        note: '来源失败状态来自 fixture，并非真实网络结果。',
      });
      continue;
    }

    const sourcePapers = papers.filter((paper) => paper.sourceId === source.id);
    const sourceIntel = intel.filter((item) =>
      (item.sources || []).some((entry) => entry.sourceId === source.id),
    );
    sourceRuns.push({
      ...base,
      status: 'success',
      itemCount: sourcePapers.length + sourceIntel.length,
      paperCount: sourcePapers.length,
      intelCount: sourceIntel.length,
      note: `fixture 返回 ${sourcePapers.length} 篇候选论文、${sourceIntel.length} 条情报（演示数据）`,
    });
  }

  return {
    dataMode: 'demo',
    isFixture: true,
    notice: fixture.notice,
    fixture,
    sourceRuns,
    papers,
    intel,
  };
}

async function collectLiveSources(config, { root, issueDate, dataMode, timezone, windowDays, intelWindowDays = windowDays, excludePaperIds = [], env }) {
  const sources = config.sources.filter((source) => sourceAppliesToMode(source, 'live'));
  if (sources.length === 0) {
    throw new Error('live 模式没有可用来源：请在 config/config.json 的 sources 中启用至少一个 modes 含 live 的真实来源适配器（例如 arxiv）。');
  }
  const papers = [];
  const intel = [];
  const sourceRuns = [];

  for (const source of sources) {
    const base = {
      sourceId: source.id,
      name: source.name,
      kind: source.kind,
      adapter: source.adapter || null,
      itemCount: 0,
      paperCount: 0,
      intelCount: 0,
      error: null,
      note: '',
    };
    if (!source.enabled || !source.adapter) {
      sourceRuns.push({
        ...base,
        status: 'unconfigured',
        note: source.note || '未启用或未配置适配器',
      });
      continue;
    }
    const runner = LIVE_ADAPTERS[source.adapter];
    if (!runner) {
      sourceRuns.push({
        ...base,
        status: 'failed',
        error: `适配器 ${source.adapter} 尚未实现（live 模式当前可用：${Object.keys(LIVE_ADAPTERS).join(' / ')}）`,
      });
      continue;
    }
    try {
      // 论文来源使用论文窗口（runtime.paperWindowDays），情报来源使用情报窗口（runtime.intelWindowDays）；
      // 往期已收录论文 id 只传给论文来源，在候选挑选前剔除。
      const runnerWindowDays = INTEL_ONLY_ADAPTERS.has(source.adapter) ? intelWindowDays : windowDays;
      const result = await runner({
        source,
        config,
        root,
        issueDate,
        windowDays: runnerWindowDays,
        timezone,
        env,
        ...(source.adapter === 'arxiv' ? { excludePaperIds } : {}),
      });
      const details = result.details || {};
      const resultPapers = Array.isArray(result.papers) ? result.papers : [];
      const resultIntel = Array.isArray(result.intel) ? result.intel : [];
      sourceRuns.push({
        ...base,
        ...details,
        sourceId: source.id,
        name: source.name,
        kind: source.kind,
        adapter: source.adapter,
        status: result.status || 'success',
        itemCount: Number.isFinite(details.itemCount) ? details.itemCount : resultPapers.length,
        paperCount: Number.isFinite(details.paperCount) ? details.paperCount : resultPapers.length,
        intelCount: Number.isFinite(details.intelCount) ? details.intelCount : resultIntel.length,
        error: null,
      });
      papers.push(...resultPapers);
      intel.push(...resultIntel);
    } catch (error) {
      sourceRuns.push({
        ...base,
        status: 'failed',
        error: error?.message || String(error),
        note: '真实来源请求失败；失败状态如实记录，不伪造条目，也不影响其他来源。',
      });
    }
  }

  if (sourceRuns.length > 0 && sourceRuns.every((run) => run.status !== 'success')) {
    const reasons = sourceRuns.map((run) => `${run.name}：${run.error || run.note}`).join('；');
    throw new Error(`live 模式全部真实来源均失败：${reasons}`);
  }

  // 跨来源合并：不同来源的 feed 出现同一内容时合并为一条情报并标 corroborated，
  // 其余保持 single_source；合并后按最终情报列表回算各来源的 intelCount。
  const mergedIntel = mergeIntelItems(intel);
  if (mergedIntel.length !== intel.length) {
    for (const run of sourceRuns) {
      if (run.status !== 'success') continue;
      const count = mergedIntel.filter((item) => (item.sources || []).some((entry) => entry.sourceId === run.sourceId)).length;
      run.intelCount = count;
      run.itemCount = (Number.isFinite(run.paperCount) ? run.paperCount : 0) + count;
    }
  }

  return {
    dataMode,
    isFixture: false,
    notice: '',
    fixture: null,
    sourceRuns,
    papers,
    intel: mergedIntel,
  };
}

export async function collectSources(
  config,
  { root, issueDate, dataMode, timezone = config.runtime?.timezone || 'Asia/Shanghai', windowDays = config.runtime?.windowDays ?? 5, intelWindowDays = windowDays, excludePaperIds = [], env = process.env } = {},
) {
  if (dataMode === 'demo') return collectDemoSources(config, { root, issueDate });
  return collectLiveSources(config, { root, issueDate, dataMode, timezone, windowDays, intelWindowDays, excludePaperIds, env });
}

export function summarizeSourceRuns(sourceRuns) {
  return {
    total: sourceRuns.length,
    success: sourceRuns.filter((run) => run.status === 'success').length,
    failed: sourceRuns.filter((run) => run.status === 'failed').length,
    unconfigured: sourceRuns.filter((run) => run.status === 'unconfigured').length,
  };
}
