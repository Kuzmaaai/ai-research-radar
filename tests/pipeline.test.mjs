import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runDaily } from '../src/pipeline/daily.mjs';
import { validateGenerated, validateSite } from '../src/pipeline/validate.mjs';
import { loadLatestView } from '../src/pipeline/store.mjs';
import { ABLATION_STATUS, FLOOR_KEYS, SOURCE_STATUS } from '../src/lib/schema.mjs';
import { escapeHtml } from '../src/lib/util.mjs';
import { startStaticServer } from '../src/serve.mjs';
import { buildSite, syncDirectoryContents } from '../src/render/site.mjs';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATE = '2026-12-28';

let tempRoot;
let firstRun;
let runCount = 0;

async function listFiles(dir, base = dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await listFiles(full, base)));
    else files.push(path.relative(base, full).replaceAll('\\', '/'));
  }
  return files.sort();
}

async function freshRun() {
  runCount += 1;
  return runDaily({ root: tempRoot, date: DATE, demo: true, build: true });
}

before(async () => {
  tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'research-radar-test-'));
  await fs.cp(path.join(PROJECT_ROOT, 'config'), path.join(tempRoot, 'config'), { recursive: true });
  await fs.cp(path.join(PROJECT_ROOT, 'fixtures'), path.join(tempRoot, 'fixtures'), { recursive: true });
  firstRun = await freshRun();
});

after(async () => {
  if (tempRoot) await fs.rm(tempRoot, { recursive: true, force: true });
});

test('三种模式都覆盖八项信息底线；雷达有独立关键消融与每篇自己的总结', () => {
  const { generated } = firstRun;
  assert.equal(generated.papers.length, 4);
  assert.equal(generated.series.length, 2);

  for (const paper of generated.papers) {
    for (const mode of ['single', 'radar']) {
      const reading = generated.readings[mode][paper.id];
      assert.equal(reading.readingStatus, 'full');
      const floors = new Set(reading.sections.flatMap((section) => section.floor));
      for (const key of FLOOR_KEYS) assert.ok(floors.has(key), `${mode}/${paper.id} 缺底线 ${key}`);
      const summary = reading.sections.filter((section) => section.floor.includes('conditional_summary'));
      assert.equal(summary.length, 1, `${mode}/${paper.id} 必须有且只有一个本篇总结`);
      assert.ok(reading.evidence.length >= 3);
    }
    const radar = generated.readings.radar[paper.id];
    assert.equal(radar.sections.length, 6);
    const ablationSections = radar.sections.filter((section) => section.floor.includes('ablation_analysis'));
    assert.equal(ablationSections.length, 1);
    assert.match(ablationSections[0].title, /关键消融/);
    assert.ok(radar.sections.every((section) => !section.title.includes('全报告') && section.blocks.length > 0));
  }

  for (const series of generated.series) {
    assert.ok(series.paperIds.length >= 2);
    for (const paperId of series.paperIds) {
      const reading = generated.readings.series[series.id][paperId];
      const floors = new Set(reading.sections.flatMap((section) => section.floor));
      for (const key of FLOOR_KEYS) assert.ok(floors.has(key), `series/${series.id}/${paperId} 缺底线 ${key}`);
    }
  }
});

test('严格候选：不额外加篇，材料不足不生成正式解读，Top picks 仅为阅读顺序', async () => {
  const { generated } = firstRun;
  const manifest = generated.manifest;
  assert.equal(manifest.candidatePolicy, 'strict');
  assert.equal(manifest.candidatesIn, 5);
  assert.equal(manifest.included, 4);
  assert.equal(manifest.unresolved, 1);
  assert.equal(manifest.topPicksOrderOnly, true);
  assert.equal(manifest.candidatePaperIds.length, 5);

  const included = new Set(generated.papers.map((paper) => paper.id));
  for (const id of included) assert.ok(manifest.candidatePaperIds.includes(id));
  const pending = generated.unresolvedCandidates[0];
  assert.equal(pending.paperId, 'demo-pending-world-model');
  assert.equal(pending.status, 'materials_missing');
  assert.ok(!included.has(pending.paperId));
  assert.equal(generated.readings.single[pending.paperId], undefined);
  assert.equal(generated.readings.radar[pending.paperId], undefined);
  assert.ok(generated.papers.every((paper) => paper.id !== 'demo-pending-world-model'));

  for (const id of generated.topPicks) assert.ok(included.has(id));
  assert.deepEqual(generated.topPicks, ['demo-vla-chunking', 'demo-evidence-selection']);
  assert.match(generated.topPicksNote, /阅读顺序/);
  assert.ok(!generated.topPicksNote.includes('排名'));

  const radarHtml = await fs.readFile(path.join(tempRoot, 'dist', 'radar', DATE, 'index.html'), 'utf8');
  assert.ok(radarHtml.includes(escapeHtml(pending.title)));
  assert.ok(radarHtml.includes('未完成候选'));
  await assert.rejects(fs.access(path.join(tempRoot, 'dist', 'single', pending.paperId, 'index.html')));
});

test('来源状态成功/失败/未配置如实记录并可在页面查看', async () => {
  const { generated } = firstRun;
  const summary = generated.sourceSummary;
  assert.deepEqual({ success: summary.success, failed: summary.failed, unconfigured: summary.unconfigured }, { success: 3, failed: 1, unconfigured: 1 });
  const failed = generated.sources.find((run) => run.status === 'failed');
  const unconfigured = generated.sources.find((run) => run.status === 'unconfigured');
  assert.ok(failed.error.includes('模拟'));
  assert.ok(unconfigured.note.length > 0);

  const radarHtml = await fs.readFile(path.join(tempRoot, 'dist', 'radar', DATE, 'index.html'), 'utf8');
  const sourcesHtml = await fs.readFile(path.join(tempRoot, 'dist', 'sources', 'index.html'), 'utf8');
  for (const run of generated.sources) {
    const label = SOURCE_STATUS[run.status].label;
    assert.ok(radarHtml.includes(escapeHtml(run.name)));
    assert.ok(radarHtml.includes(label));
    assert.ok(sourcesHtml.includes(escapeHtml(run.name)));
    assert.ok(sourcesHtml.includes(label));
  }
  assert.ok(radarHtml.includes('fixture 模拟来源请求超时'));
});

test('消融区分已报告/材料缺失/未报告/不适用，不把未报告写成无效', async () => {
  const { generated } = firstRun;
  const statuses = new Set();
  for (const paper of generated.papers) {
    for (const section of generated.readings.radar[paper.id].sections) {
      for (const block of section.blocks) {
        if (block.type === 'ablation') for (const item of block.items) statuses.add(item.status);
      }
    }
  }
  for (const status of Object.keys(ABLATION_STATUS)) assert.ok(statuses.has(status), `缺少消融状态 ${status}`);

  const radarHtml = await fs.readFile(path.join(tempRoot, 'dist', 'radar', DATE, 'index.html'), 'utf8');
  for (const status of Object.keys(ABLATION_STATUS)) {
    assert.ok(radarHtml.includes(ABLATION_STATUS[status].label), `雷达页缺消融状态标签 ${status}`);
  }
  // 材料缺失不能被渲染成“未报告”同一标签
  assert.ok(radarHtml.includes('oracle 候选下定位上限 81.2%'));
  assert.ok(radarHtml.includes('论文未报告该实验'));
});

test('串讲不画无证据继承箭头、不排统一榜，且每篇保留完整主线', async () => {
  const { generated } = firstRun;
  for (const series of generated.series) {
    assert.deepEqual(series.evidenceBoundary.inheritanceEdges, []);
    assert.equal(series.evidenceBoundary.rankingPolicy, 'no_unified_leaderboard');
    assert.ok(series.evidenceBoundary.note.includes('没有证据') || series.evidenceBoundary.note.includes('不绘制'));
    const html = await fs.readFile(path.join(tempRoot, 'dist', 'series', series.id, 'index.html'), 'utf8');
    assert.ok(html.includes('不排统一榜'));
    assert.ok(html.includes('不造继承箭头'));
    for (const paperId of series.paperIds) {
      const paper = generated.papers.find((entry) => entry.id === paperId);
      assert.ok(html.includes(escapeHtml(paper.title)));
      for (const section of generated.readings.series[series.id][paperId].sections) {
        assert.ok(html.includes(escapeHtml(section.title)));
      }
    }
  }
});

test('自包含 HTML 可离线阅读；公众号 Markdown 覆盖同一批论文与章节', async () => {
  const { generated } = firstRun;
  const dist = path.join(tempRoot, 'dist');
  for (const paper of generated.papers) {
    const htmlPath = path.join(dist, 'single', paper.id, 'index.html');
    const html = await fs.readFile(htmlPath, 'utf8');
    assert.ok(html.includes('<style>'));
    assert.ok(!/<link[^>]+stylesheet/i.test(html));
    assert.ok(!/<script[^>]+src=/i.test(html));
    assert.ok(!/@import\s+/i.test(html));
    assert.ok(!/url\(\s*["']?https?:\/\//i.test(html));
    assert.ok(html.includes('下载 HTML'));
    assert.ok(html.includes('证据与限制'));
    for (const section of generated.readings.single[paper.id].sections) {
      assert.ok(html.includes(escapeHtml(section.title)));
    }
    const download = await fs.readFile(path.join(dist, 'downloads', 'html', `single-${paper.id}.html`), 'utf8');
    assert.equal(download, html, '下载 HTML 与站内页面应完全一致');

    const md = await fs.readFile(path.join(dist, 'downloads', 'md', `single-${paper.id}.md`), 'utf8');
    assert.ok(md.includes(paper.title));
    for (const section of generated.readings.single[paper.id].sections) {
      assert.ok(md.includes(section.title), `single md 缺章节 ${section.title}`);
    }
    for (const item of generated.readings.single[paper.id].evidence) {
      assert.ok(md.includes(`[${item.id}]`));
    }
  }

  const radarHtml = await fs.readFile(path.join(dist, 'radar', DATE, 'index.html'), 'utf8');
  assert.ok(radarHtml.includes('<style>'));
  assert.ok(!/<link[^>]+stylesheet/i.test(radarHtml));
  assert.ok(!/<script[^>]+src=/i.test(radarHtml));
  assert.ok(!/url\(\s*["']?https?:\/\//i.test(radarHtml));

  const radarMd = await fs.readFile(path.join(dist, 'downloads', 'md', `radar-${DATE}.md`), 'utf8');
  for (const paper of generated.papers) {
    assert.ok(radarMd.includes(paper.title), `radar md 缺论文 ${paper.id}`);
    for (const section of generated.readings.radar[paper.id].sections) {
      assert.ok(radarMd.includes(section.title), `radar md 缺章节 ${section.title}`);
    }
  }
  for (const item of generated.intel) {
    assert.ok(radarMd.includes(item.title));
    for (const source of item.sources) assert.ok(radarMd.includes(source.url));
  }
  for (const candidate of generated.unresolvedCandidates) {
    assert.ok(radarMd.includes(candidate.title));
    assert.ok(radarMd.includes('材料不足'));
  }
  assert.ok(radarMd.includes('进展、动态与重大事件'));

  const homeHtml = await fs.readFile(path.join(dist, 'index.html'), 'utf8');
  for (const item of generated.intel) {
    const detailHtml = await fs.readFile(path.join(dist, 'intel', item.id, 'index.html'), 'utf8');
    assert.ok(detailHtml.includes(escapeHtml(item.title)), `intel 详情页缺标题 ${item.id}`);
    assert.ok(detailHtml.includes('发生了什么'));
    assert.ok(detailHtml.includes('为什么值得关注'));
    assert.ok(detailHtml.includes('证据与不确定性'));
    assert.ok(detailHtml.includes('来源与元数据'));
    assert.ok(detailHtml.includes('<style>') && detailHtml.includes('--accent: #125e9e'), '情报详情页应内联站点样式');
    assert.ok(!detailHtml.includes('<link rel="stylesheet"'), '情报详情页不应引用外链样式表');
    for (const source of item.sources) {
      assert.ok(detailHtml.includes(escapeHtml(source.url)), `intel 详情页缺来源 ${source.name}`);
    }
    assert.ok(detailHtml.includes(`../../radar/${DATE}/#${item.id}`), '详情页应有返回本期雷达的锚点链接');
    assert.ok(radarHtml.includes(`href="../../intel/${item.id}/"`), '雷达页应链接到情报详情页');
    assert.ok(homeHtml.includes(`href="./intel/${item.id}/"`), '首页应链接到情报详情页');
  }

  for (const series of generated.series) {
    const md = await fs.readFile(path.join(dist, 'downloads', 'md', `series-${series.id}.md`), 'utf8');
    for (const paperId of series.paperIds) {
      const paper = generated.papers.find((entry) => entry.id === paperId);
      assert.ok(md.includes(paper.title));
      for (const section of generated.readings.series[series.id][paperId].sections) {
        assert.ok(md.includes(section.title), `series md 缺 ${paperId} 的章节 ${section.title}`);
      }
    }
    assert.ok(md.includes('证据边界'));
    assert.ok(md.includes('不排统一榜'));
  }
});

test('幂等重跑不产生重复条目或重复文件，并保持校验通过', async () => {
  const beforeFiles = await listFiles(path.join(tempRoot, 'content'));
  const beforeIssue = JSON.parse(await fs.readFile(path.join(tempRoot, 'content', 'issues', `${DATE}.json`), 'utf8'));
  const second = await freshRun();
  const afterFiles = await listFiles(path.join(tempRoot, 'content'));
  const afterIssue = JSON.parse(await fs.readFile(path.join(tempRoot, 'content', 'issues', `${DATE}.json`), 'utf8'));

  assert.deepEqual(afterFiles, beforeFiles);
  assert.deepEqual(afterIssue.manifest.candidatePaperIds, beforeIssue.manifest.candidatePaperIds);
  assert.deepEqual(afterIssue.paperIds, beforeIssue.paperIds);
  assert.deepEqual(afterIssue.topPicks, beforeIssue.topPicks);
  assert.equal(afterIssue.paperIds.length, new Set(afterIssue.paperIds).size);
  assert.equal(afterIssue.unresolvedCandidates.length, 1);
  assert.equal(afterIssue.validation.ok, true);
  assert.equal(second.validation.ok, true);
  assert.equal(second.site.validation.ok, true);
  assert.equal(second.site.validation.warnings.length, 0);
});

test('同日重跑会清理旧 issue 中已不再保留的论文/串讲缓存', async () => {
  const content = path.join(tempRoot, 'content');
  const issueFile = path.join(content, 'issues', `${DATE}.json`);
  const issue = JSON.parse(await fs.readFile(issueFile, 'utf8'));
  const samplePaperId = issue.paperIds[0];
  const sampleSeriesId = issue.seriesIds[0];
  // 模拟上一次同日期重跑写入的旧清单：多出一篇旧论文与一组旧串讲
  const staleIssue = structuredClone(issue);
  staleIssue.paperIds = [...issue.paperIds, 'stale-paper'];
  staleIssue.seriesIds = [...issue.seriesIds, 'stale-series'];
  await fs.writeFile(issueFile, JSON.stringify(staleIssue, null, 2));
  const samplePaper = JSON.parse(await fs.readFile(path.join(content, 'papers', `${samplePaperId}.json`), 'utf8'));
  await fs.writeFile(path.join(content, 'papers', 'stale-paper.json'), JSON.stringify({ ...samplePaper, id: 'stale-paper', title: 'Stale Paper' }, null, 2));
  for (const mode of ['single', 'radar']) {
    await fs.writeFile(path.join(content, 'readings', `stale-paper__${mode}.json`), '{}');
  }
  await fs.mkdir(path.join(content, 'figures', 'stale-paper'), { recursive: true });
  await fs.writeFile(path.join(content, 'figures', 'stale-paper', 'fig-1.png'), 'fake-png');
  const sampleSeries = JSON.parse(await fs.readFile(path.join(content, 'series', `${sampleSeriesId}.json`), 'utf8'));
  const staleSeries = { ...sampleSeries, id: 'stale-series', title: 'Stale Series' };
  await fs.writeFile(path.join(content, 'series', 'stale-series.json'), JSON.stringify(staleSeries, null, 2));
  for (const paperId of staleSeries.paperIds) {
    await fs.writeFile(path.join(content, 'readings', `stale-series__${paperId}__series.json`), '{}');
  }

  const rerun = await freshRun();
  assert.equal(rerun.validation.ok, true, rerun.validation.errors.join('\n'));
  for (const rel of [
    'papers/stale-paper.json',
    'readings/stale-paper__single.json',
    'readings/stale-paper__radar.json',
    'series/stale-series.json',
    'figures/stale-paper',
  ]) {
    await assert.rejects(fs.access(path.join(content, rel)), `${rel} 应在重跑时被清理`);
  }
  for (const paperId of staleSeries.paperIds) {
    await assert.rejects(fs.access(path.join(content, 'readings', `stale-series__${paperId}__series.json`)), '旧串讲分篇解读应被清理');
  }
  await assert.rejects(fs.access(path.join(tempRoot, 'dist', 'single', 'stale-paper', 'index.html')));
  await assert.rejects(fs.access(path.join(tempRoot, 'dist', 'series', 'stale-series', 'index.html')));
});

test('孤儿论文/串讲不进入站点：索引、sitemap 与详情页均不泄漏；雷达方向分组包含情报专属方向', async () => {
  const content = path.join(tempRoot, 'content');
  const issueFile = path.join(content, 'issues', `${DATE}.json`);
  const issue = JSON.parse(await fs.readFile(issueFile, 'utf8'));
  const samplePaperId = issue.paperIds[0];
  const sampleSeriesId = issue.seriesIds[0];
  // 模拟历史上遗留、且不在任何一期 issue 清单中的孤儿论文与孤儿串讲
  const samplePaper = JSON.parse(await fs.readFile(path.join(content, 'papers', `${samplePaperId}.json`), 'utf8'));
  const ghostPaper = { ...samplePaper, id: 'ghost-paper', title: 'GHOST-PAPER-SHOULD-NOT-LEAK' };
  await fs.writeFile(path.join(content, 'papers', 'ghost-paper.json'), JSON.stringify(ghostPaper, null, 2));
  for (const mode of ['single', 'radar']) {
    const reading = await fs.readFile(path.join(content, 'readings', `${samplePaperId}__${mode}.json`), 'utf8');
    await fs.writeFile(path.join(content, 'readings', `ghost-paper__${mode}.json`), reading);
  }
  const sampleSeries = JSON.parse(await fs.readFile(path.join(content, 'series', `${sampleSeriesId}.json`), 'utf8'));
  const ghostSeries = { ...sampleSeries, id: 'ghost-series', title: 'GHOST-SERIES-SHOULD-NOT-LEAK' };
  await fs.writeFile(path.join(content, 'series', 'ghost-series.json'), JSON.stringify(ghostSeries, null, 2));
  for (const paperId of ghostSeries.paperIds) {
    const src = path.join(content, 'readings', `${sampleSeriesId}__${paperId}__series.json`);
    await fs.copyFile(src, path.join(content, 'readings', `ghost-series__${paperId}__series.json`)).catch(() => {});
  }

  const outDir = await fs.mkdtemp(path.join(os.tmpdir(), 'research-radar-orphan-'));
  // 模拟一条只归属 ai-dynamics 的情报（本期没有该方向论文），验证雷达方向分组也覆盖情报专属方向
  const intelAdjusted = structuredClone(issue);
  intelAdjusted.intel = intelAdjusted.intel.map((item, index) => (index === 0 ? { ...item, directionIds: ['ai-dynamics'] } : item));
  await fs.writeFile(issueFile, JSON.stringify(intelAdjusted, null, 2));
  try {
    const result = await buildSite({ root: tempRoot, outDir });
    assert.equal(result.validation.ok, true, result.validation.errors.join('\n'));
    for (const rel of ['single/ghost-paper/index.html', 'series/ghost-series/index.html']) {
      await assert.rejects(fs.access(path.join(outDir, rel)), `${rel} 不应生成`);
    }
    const pages = {
      home: await fs.readFile(path.join(outDir, 'index.html'), 'utf8'),
      single: await fs.readFile(path.join(outDir, 'single', 'index.html'), 'utf8'),
      series: await fs.readFile(path.join(outDir, 'series', 'index.html'), 'utf8'),
      radar: await fs.readFile(path.join(outDir, 'radar', DATE, 'index.html'), 'utf8'),
      sitemap: await fs.readFile(path.join(outDir, 'sitemap.xml'), 'utf8'),
    };
    for (const [name, text] of Object.entries(pages)) {
      assert.ok(!text.includes('GHOST-PAPER-SHOULD-NOT-LEAK') && !text.includes('ghost-paper'), `${name} 不应出现孤儿论文`);
      assert.ok(!text.includes('GHOST-SERIES-SHOULD-NOT-LEAK') && !text.includes('ghost-series'), `${name} 不应出现孤儿串讲`);
    }

    // 雷达方向索引：本期只有情报条目归属 ai-dynamics，方向分组仍应出现并给出情报直达锚点
    const radarIndex = await fs.readFile(path.join(outDir, 'radar', 'index.html'), 'utf8');
    assert.ok(radarIndex.includes('id="dir-ai-dynamics"'), '雷达方向索引应包含只有情报条目的 AI 动态方向');
    assert.ok(radarIndex.includes(`href="./${DATE}/#intel-issue"`), '雷达方向索引应给出情报区块直达链接');
    assert.ok(radarIndex.includes('id="dir-embodied-dynamics"'), '雷达方向索引应包含具身智能动态方向');
    assert.ok(pages.radar.includes('id="intel-issue"'), '雷达当期页应有情报区块锚点 id="intel-issue"');
  } finally {
    await fs.rm(outDir, { recursive: true, force: true });
    await fs.writeFile(issueFile, JSON.stringify(issue, null, 2));
    await fs.rm(path.join(content, 'papers', 'ghost-paper.json'), { force: true });
    await fs.rm(path.join(content, 'readings', 'ghost-paper__single.json'), { force: true });
    await fs.rm(path.join(content, 'readings', 'ghost-paper__radar.json'), { force: true });
    await fs.rm(path.join(content, 'series', 'ghost-series.json'), { force: true });
    for (const paperId of ghostSeries.paperIds) {
      await fs.rm(path.join(content, 'readings', `ghost-series__${paperId}__series.json`), { force: true });
    }
  }
});

test('校验器能够拦截：缺失信息底线、候选外加篇、无证据继承箭头、单来源冒充多来源', () => {
  const base = structuredClone(firstRun.generated);
  assert.equal(validateGenerated(base).ok, true);

  const missingFloor = structuredClone(base);
  const target = missingFloor.readings.single['demo-evidence-selection'];
  const gapSection = target.sections.find((section) => section.floor.includes('gap'));
  gapSection.floor = ['background'];
  assert.ok(validateGenerated(missingFloor).errors.some((error) => error.includes('缺少信息底线：gap')));

  const extraPaper = structuredClone(base);
  const clone = structuredClone(extraPaper.papers[0]);
  clone.id = 'demo-extra-not-in-candidates';
  extraPaper.papers.push(clone);
  extraPaper.readings.single[clone.id] = extraPaper.readings.single[extraPaper.papers[0].id];
  extraPaper.readings.radar[clone.id] = extraPaper.readings.radar[extraPaper.papers[0].id];
  assert.ok(validateGenerated(extraPaper).errors.some((error) => error.includes('不在候选集合中')));

  const badSeries = structuredClone(base);
  badSeries.series[0].evidenceBoundary.inheritanceEdges = [{ from: 'demo-evidence-selection', to: 'demo-tool-planning' }];
  assert.ok(validateGenerated(badSeries).errors.some((error) => error.includes('没有证据的继承箭头')));

  const fakeCorroborated = structuredClone(base);
  fakeCorroborated.intel.find((item) => item.verification === 'corroborated').sources = [
    fakeCorroborated.intel.find((item) => item.verification === 'corroborated').sources[0],
  ];
  assert.ok(validateGenerated(fakeCorroborated).errors.some((error) => error.includes('多来源交叉')));

  const badTopPicksNote = structuredClone(base);
  badTopPicksNote.topPicksNote = '先读这两篇。';
  assert.ok(validateGenerated(badTopPicksNote).errors.some((error) => error.includes('阅读顺序')));
});

test('读取已落盘内容与站点校验一致，本地预览服务可访问三类入口', async () => {
  const { data, view } = await loadLatestView(tempRoot);
  assert.equal(view.date, DATE);
  assert.equal(view.papers.length, 4);
  assert.equal(view.series.length, 2);
  assert.equal(view.readings.series['evidence-to-action']['demo-evidence-selection'].mode, 'series');
  const contentResult = validateGenerated(view);
  assert.equal(contentResult.ok, true, contentResult.errors.join('\n'));
  const siteResult = await validateSite(path.join(tempRoot, 'dist'), view);
  assert.equal(siteResult.ok, true, siteResult.errors.join('\n'));
  assert.equal(view.manifest.readerInfo.kind, 'template');
  const sourcesHtml = await fs.readFile(path.join(tempRoot, 'dist', 'sources', 'index.html'), 'utf8');
  assert.ok(sourcesHtml.includes('template-fixture-reader-v1（template）'), '来源页应展示阅读器 id 与类型');

  const server = await startStaticServer({ root: path.join(tempRoot, 'dist'), port: 0 });
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const routes = ['/', '/radar/2026-12-28/', '/series/evidence-to-action/', '/single/demo-vla-chunking/', '/sources/'];
    for (const item of view.intel.slice(0, 2)) routes.push(`/intel/${item.id}/`);
    for (const route of routes) {
      const response = await fetch(`${base}${route}`);
      assert.equal(response.status, 200, route);
      assert.match(response.headers.get('content-type') || '', /text\/html/);
    }
    const missing = await fetch(`${base}/no-such-page/`);
    assert.equal(missing.status, 404);
    const traversal = await fetch(`${base}/..%2F..%2Fpackage.json`);
    assert.notEqual(traversal.status, 200);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('目标目录被占用无法整体替换时，逐文件同步发布让目录内容与新构建一致', async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'tracker-sync-'));
  try {
    const source = path.join(base, 'staged');
    const target = path.join(base, 'dist');
    await fs.mkdir(path.join(source, 'single', 'a'), { recursive: true });
    await fs.mkdir(path.join(source, 'downloads'), { recursive: true });
    await fs.writeFile(path.join(source, 'index.html'), 'new-home');
    await fs.writeFile(path.join(source, 'single', 'a', 'index.html'), 'same-page');
    await fs.writeFile(path.join(source, 'downloads', 'fig.jpg'), Buffer.from([1, 2, 3, 4]));

    await fs.mkdir(path.join(target, 'single', 'a'), { recursive: true });
    await fs.mkdir(path.join(target, 'single', 'gone'), { recursive: true });
    await fs.mkdir(path.join(target, 'stale'), { recursive: true });
    await fs.writeFile(path.join(target, 'index.html'), 'old-home');
    await fs.writeFile(path.join(target, 'single', 'a', 'index.html'), 'same-page');
    await fs.writeFile(path.join(target, 'single', 'gone', 'index.html'), 'stale-page');
    await fs.writeFile(path.join(target, 'stale', 'old.txt'), 'old');
    const sameStatBefore = await fs.stat(path.join(target, 'single', 'a', 'index.html'));

    const result = await syncDirectoryContents(source, target);
    assert.equal(result.copied, 2, '应覆盖变更文件并新增缺失文件，跳过内容相同的文件');
    assert.equal(result.removed, 2, '应删除目标中多余的文件');

    assert.equal(await fs.readFile(path.join(target, 'index.html'), 'utf8'), 'new-home');
    assert.equal(await fs.readFile(path.join(target, 'downloads', 'fig.jpg')).then((b) => b.toString('hex')), '01020304');
    assert.equal(await fs.readFile(path.join(target, 'single', 'a', 'index.html'), 'utf8'), 'same-page');
    assert.equal((await fs.stat(path.join(target, 'single', 'a', 'index.html'))).mtimeMs, sameStatBefore.mtimeMs, '内容相同的文件不应重写');
    await assert.rejects(fs.access(path.join(target, 'stale', 'old.txt')));
    await assert.rejects(fs.access(path.join(target, 'single', 'gone', 'index.html')));
    await assert.rejects(fs.access(path.join(target, 'stale')));
    await assert.rejects(fs.access(path.join(target, 'single', 'gone')));
  } finally {
    await fs.rm(base, { recursive: true, force: true });
  }
});


test('图表外链与自包含两种交付：支持站内独立图片路径、外部图床 baseUrl 与 data URI 回退', async () => {
  const { renderFiguresHtml, renderFiguresMarkdown } = await import('../src/render/reading.mjs');
  const figures = [
    {
      id: 'fig-01',
      file: 'fig-01.png',
      dataUri: 'data:image/png;base64,AAAA',
      label: '图 1',
      caption: '示例图注',
      sourceUrl: 'https://arxiv.org/html/2612.50001v1/x1.png',
      pageUrl: 'https://arxiv.org/html/2612.50001v1',
    },
  ];
  const localHtml = renderFiguresHtml('arxiv-2612.50001', figures, { mode: 'external', baseUrl: '' });
  assert.ok(localHtml.includes('src="../../downloads/figures/arxiv-2612.50001/fig-01.png"'));
  assert.ok(!localHtml.includes('data:image/png;base64,AAAA'));
  assert.ok(localHtml.includes('独立文件外链'));

  const cdnHtml = renderFiguresHtml('arxiv-2612.50001', figures, { mode: 'external', baseUrl: 'https://cdn.example.com/radar/' });
  assert.ok(cdnHtml.includes('src="https://cdn.example.com/radar/arxiv-2612.50001/fig-01.png"'));
  assert.ok(!cdnHtml.includes('data:image/png;base64,AAAA'));

  const inlineHtml = renderFiguresHtml('arxiv-2612.50001', figures, { mode: 'inline' });
  assert.ok(inlineHtml.includes('src="data:image/png;base64,AAAA"'));
  assert.ok(inlineHtml.includes('data URI 内嵌'));

  const localMd = renderFiguresMarkdown(figures, { paperId: 'arxiv-2612.50001' });
  assert.ok(localMd.includes('![示例图注](../figures/arxiv-2612.50001/fig-01.png)'));
  const cdnMd = renderFiguresMarkdown(figures, { paperId: 'arxiv-2612.50001', baseUrl: 'https://cdn.example.com/radar' });
  assert.ok(cdnMd.includes('![示例图注](https://cdn.example.com/radar/arxiv-2612.50001/fig-01.png)'));
});

test('站点保留策略：超过 maxIssues 的旧期从站点下线，但 content/ 历史数据保留且可恢复', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'research-radar-retention-'));
  const exists = async (file) => {
    try {
      await fs.access(file);
      return true;
    } catch {
      return false;
    }
  };
  try {
    await fs.cp(path.join(PROJECT_ROOT, 'config'), path.join(root, 'config'), { recursive: true });
    await fs.cp(path.join(PROJECT_ROOT, 'fixtures'), path.join(root, 'fixtures'), { recursive: true });
    const configPath = path.join(root, 'config', 'config.json');
    const cfg = JSON.parse(await fs.readFile(configPath, 'utf8'));
    cfg.site.retention = { maxIssues: 2 };
    await fs.writeFile(configPath, JSON.stringify(cfg, null, 2), 'utf8');

    await runDaily({ root, date: DATE, demo: true, build: true });
    const issuePath = path.join(root, 'content', 'issues', `${DATE}.json`);
    const issue = JSON.parse(await fs.readFile(issuePath, 'utf8'));
    issue.date = '2026-12-20';
    issue.issueId = 'issue-2026-12-20';
    issue.title = '2026-12-20 研究方向雷达';
    await fs.writeFile(path.join(root, 'content', 'issues', '2026-12-20.json'), JSON.stringify(issue, null, 2), 'utf8');

    await buildSite({ root });
    const dist = path.join(root, 'dist');
    assert.equal(await exists(path.join(dist, 'radar', '2026-12-28', 'index.html')), true);
    assert.equal(await exists(path.join(dist, 'radar', '2026-12-20', 'index.html')), true);
    let archive = await fs.readFile(path.join(dist, 'radar', 'index.html'), 'utf8');
    assert.ok(archive.includes('2026-12-28') && archive.includes('2026-12-20'));

    cfg.site.retention = { maxIssues: 1 };
    await fs.writeFile(configPath, JSON.stringify(cfg, null, 2), 'utf8');
    const pruned = await buildSite({ root });
    assert.equal(pruned.validation.ok, true, pruned.validation.errors.join('\n'));
    assert.equal(await exists(path.join(dist, 'radar', '2026-12-28', 'index.html')), true);
    assert.equal(await exists(path.join(dist, 'radar', '2026-12-20', 'index.html')), false, '超出保留上限的旧期页面应已下线');
    archive = await fs.readFile(path.join(dist, 'radar', 'index.html'), 'utf8');
    assert.ok(archive.includes('2026-12-28'));
    assert.ok(!archive.includes('2026-12-20'));
    assert.ok(archive.includes('保留策略') && archive.includes('最近 1 期'));
    assert.equal(await exists(path.join(root, 'content', 'issues', '2026-12-20.json')), true, 'content/ 中的旧期数据不应被删除');

    cfg.site.retention = { maxIssues: 0 };
    await fs.writeFile(configPath, JSON.stringify(cfg, null, 2), 'utf8');
    await buildSite({ root });
    assert.equal(await exists(path.join(dist, 'radar', '2026-12-20', 'index.html')), true, '把 maxIssues 设为 0 应恢复发布全部往期');
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('学习资料库：导入快照完整、页面可访问、并归入同方向的研究方向入口', async () => {
  const { loadLibrary, renderLibraryEmbedHtml, renderLibraryFolderHtml } = await import('../src/render/library.mjs');
  const library = await loadLibrary(PROJECT_ROOT);
  assert.ok(library, '应能读取 library-data/ 快照');
  assert.equal(library.tracks.length, 2);
  const docCount = library.docs.length;
  assert.ok(docCount >= 100, `收录篇目应不少于 100，实际 ${docCount}`);
  assert.ok(library.mediaFiles.size >= 30, `应复制插图表，实际 ${library.mediaFiles.size}`);
  assert.ok(library.docByKey.has('vla/rt2') && library.docByKey.has('wam/index'), '应包含 VLA 细读与 WAM 总览');
  for (const doc of library.docs) {
    assert.ok(doc.title && doc.track && doc.slug, `条目字段缺失：${doc.key}`);
    assert.ok(!doc.markdown.includes('\r'), `条目正文不应含 CR：${doc.key}`);
  }

  const outDir = await fs.mkdtemp(path.join(os.tmpdir(), 'research-radar-library-'));
  try {
    const result = await buildSite({ root: PROJECT_ROOT, outDir });
    assert.equal(result.validation.ok, true, result.validation.errors.join('\n'));
    assert.ok(result.validation.errors.filter((error) => error.includes('资料库')).length === 0);

    const home = await fs.readFile(path.join(outDir, 'library', 'index.html'), 'utf8');
    for (const needle of ['学习资料库', 'href="./vla/"', 'href="./wam/"', '具身星图', '按研究方向浏览', 'href="./llm-foundations/"', 'href="./agentic-ai/"', 'href="./embodied-dynamics/"']) {
      assert.ok(home.includes(needle), `资料库首页缺 ${needle}`);
    }
    assert.ok(!home.includes('href="./vlm/"'), '资料库不再归档 VLM 方向（资料库只有 VLA / WAM 两条主线，没有 VLM 主线文档）');
    for (const needle of ['资料库导航', 'class="sidebar lib-side"', 'lib-layout--wide', 'class="dir-item is-active"']) {
      assert.ok(home.includes(needle), `资料库首页应保留左侧资料库导航：缺 ${needle}`);
    }
    assert.ok(!home.includes('来源与归属：') && !home.includes('lib-source-banner'), '资料库首页不再展示来源与归属横幅');
    assert.ok((home.match(/lib-card/g) || []).length >= 100, '资料库首页应列出全部卡片');
    assert.ok(home.includes('<style>') && home.includes('--accent: #125e9e'), '资料库首页应内联站点样式');
    assert.ok(!home.includes('<link rel="stylesheet"'), '资料库首页不应引用外链样式表');

    const overview = await fs.readFile(path.join(outDir, 'library', 'vla', 'index.html'), 'utf8');
    for (const needle of ['<style>', '--accent: #125e9e', 'radar-library-read', 'lib-chart', 'data-cred-scope', 'data-cred-lens', 'md-body', '具身星图']) {
      assert.ok(overview.includes(needle), `VLA 总览页缺 ${needle}`);
    }
    const detail = await fs.readFile(path.join(outDir, 'library', 'vla', 'rt2', 'index.html'), 'utf8');
    for (const needle of ['<style>', '--accent: #125e9e', 'radar-library-read', 'data-read-toggle', 'data-focus-toggle', 'data-lightbox', 'md-body', '回到页首', '单篇精读']) {
      assert.ok(detail.includes(needle), `VLA 细读页缺 ${needle}`);
    }
    assert.ok(!detail.includes('内容来源与归属') && !detail.includes('参考仓库未附 LICENSE'), '详情页不再展示来源与归属说明块');
    assert.ok(!detail.includes('打开参考站原文') && !detail.includes('>来源：<a '), '详情页不再有跳转参考站的外链');
    assert.ok(detail.includes('该方向各期雷达'), '资料库详情页应回链同方向雷达');
    // 详情页位于 library/<track>/<slug>/（深度 3）：header / footer 根链接必须是 ../../../；总览页（深度 2）是 ../../
    for (const needle of ['href="../../../index.html"', 'href="../../../radar/"', 'href="../../../series/"', 'href="../../../single/"', 'href="../../../library/"', 'href="../../../sources/"']) {
      assert.ok(detail.includes(needle), `资料库详情页应正确回链站点根：缺 ${needle}`);
    }
    assert.ok(!detail.includes('href="../../index.html"') && !detail.includes('href="../../radar/"'), '资料库详情页不应使用总览页的 ../../ 根前缀');
    assert.ok(overview.includes('href="../../index.html"') && overview.includes('href="../../radar/"'), '资料库总览页（深度 2）应使用 ../../ 前缀');
    // 跨文档锚点：按目标文档标题 id 归一化重写（手写锚点缺编号/标点差异时也能落到真实 id）
    const embodiedPapers = await fs.readFile(path.join(outDir, 'library', 'vla', 'embodied-data-papers', 'index.html'), 'utf8');
    const embodiedData = await fs.readFile(path.join(outDir, 'library', 'vla', 'embodied-data', 'index.html'), 'utf8');
    assert.ok(embodiedPapers.includes('href="../embodied-data/#六、数据配比、协同训练与-scaling"'), '手写锚点「六数据配比协同训练与scaling」应重写为目标标题真实 id');
    assert.ok(embodiedData.includes('id="六、数据配比、协同训练与-scaling"'), '目标文档应存在「六、数据配比、协同训练与-scaling」标题 id');
    assert.ok(embodiedPapers.includes('href="../embodied-data/#二、主流真机数据集横向对比"'), '缺编号的跨文档锚点应重写为带「、」的标题 id');
    assert.ok(embodiedPapers.includes('href="../data-processing/#2-6-标定一致性治理与事后重标定-droid"'), '标点差异的跨文档锚点应重写为真实标题 id');
    const dataProcessing = await fs.readFile(path.join(outDir, 'library', 'vla', 'data-processing', 'index.html'), 'utf8');
    assert.ok(dataProcessing.includes('id="2-6-标定一致性治理与事后重标定-droid"'), 'data-processing 应存在对应标题 id');
    // 串讲下载页位于 downloads/html/（深度 2），串讲互链不能沿用只在 series/<id>/ 下成立的 ../series/ 相对路径
    const dlHtmlDir = path.join(outDir, 'downloads', 'html');
    const seriesDownloads = (await fs.readdir(dlHtmlDir)).filter((file) => file.startsWith('series-'));
    assert.ok(seriesDownloads.length >= 2, '应生成串讲 HTML 下载页');
    for (const file of seriesDownloads) {
      const html = await fs.readFile(path.join(dlHtmlDir, file), 'utf8');
      assert.ok(!html.includes('href="../series/') && !html.includes('href="../?dir='), `${file} 不应使用只在 series/<id>/ 下成立的相对链接`);
      assert.ok(html.includes('href="../../series/'), `${file} 应使用 ../../series/ 链接`);
    }
    const robovlmsDetail = await fs.readFile(path.join(outDir, 'library', 'vla', 'robovlms', 'index.html'), 'utf8');
    assert.ok(!robovlmsDetail.includes('· 归档方向'), 'VLA 设计实证研究 robovlms 不应再归档到 VLM');
    const geminiDetail = await fs.readFile(path.join(outDir, 'library', 'vla', 'gemini-robotics', 'index.html'), 'utf8');
    assert.ok(!geminiDetail.includes('class="badge badge-blue lib-dir-link"') && !geminiDetail.includes('../../vlm/') && !geminiDetail.includes('VLM · 归档方向'), '具身推理 VLM 本身挂在 VLA 主线，不再归档到 VLM');
    const modelsSpecDetail = await fs.readFile(path.join(outDir, 'library', 'vla', 'models-spec', 'index.html'), 'utf8');
    assert.ok(modelsSpecDetail.includes('lib-dir-link') && modelsSpecDetail.includes('../../embodied-dynamics/'), 'models-spec 应归档到具身智能动态方向');

    // 正文里的参考站外链全部移除：未收录页面降级为纯文本，封面图链接改写为本地资源
    const cosmos3 = await fs.readFile(path.join(outDir, 'library', 'wam', 'cosmos3', 'index.html'), 'utf8');
    assert.ok(!cosmos3.includes('zhuyun97.github.io'), 'cosmos3 不应再有指向参考站的外链');
    assert.ok(cosmos3.includes('分档榜'), '未收录页面的引用文字应保留为纯文本');
    const gettingStarted = await fs.readFile(path.join(outDir, 'library', 'vla', 'getting-started', 'index.html'), 'utf8');
    assert.ok(!gettingStarted.includes('zhuyun97.github.io') && gettingStarted.includes('具身智能新闻'), 'getting-started 的未收录引用应降级为纯文本');
    const guidePage = await fs.readFile(path.join(outDir, 'library', 'vla', 'guide', 'index.html'), 'utf8');
    assert.ok(!guidePage.includes('zhuyun97.github.io') && guidePage.includes('../../assets/figures/guide-cover-gpt-image2.jpg'), 'guide 封面链接应指向本地资源且无参考站外链');
    const roadmapRefPage = await fs.readFile(path.join(outDir, 'library', 'vla', 'roadmap', 'index.html'), 'utf8');
    assert.ok(!roadmapRefPage.includes('zhuyun97.github.io') && !roadmapRefPage.includes('↗ 参考站') && roadmapRefPage.includes('lib-road-node--plain'), '路线图未收录节点应改为纯文本卡片');
    const benchmarksPage = await fs.readFile(path.join(outDir, 'library', 'vla', 'benchmarks', 'index.html'), 'utf8');
    assert.ok(benchmarksPage.includes('href="../../assets/figures/benchmarks-cover-gpt-image2.jpg"') && !benchmarksPage.includes('zhuyun97.github.io'), '封面图外链应改写为本地资源');
    const codebasesPage = await fs.readFile(path.join(outDir, 'library', 'vla', 'codebases', 'index.html'), 'utf8');
    assert.ok(!codebasesPage.includes('zhuyun97.github.io') && codebasesPage.includes('href="../../assets/figures/codebases-cover-gpt-image2.jpg"'), '原始 HTML 中的封面链接也应指向本地资源');

    // 研究方向归档页：按内容从资料库归档到 llm-foundations / agentic-ai / embodied-dynamics
    // VLM 不再归档：资料库只有 VLA / WAM 两条主线，VLM 归档页不应生成（避免 VLM 页里全是 VLA 徽章的篇目）
    const vlmArchiveExists = await fs
      .stat(path.join(outDir, 'library', 'vlm', 'index.html'))
      .then(() => true)
      .catch(() => false);
    assert.ok(!vlmArchiveExists, '资料库不应生成 VLM 方向归档页（没有以 VLM 为主线的文档）');
    for (const dirId of ['llm-foundations', 'agentic-ai', 'embodied-dynamics']) {
      const archive = await fs.readFile(path.join(outDir, 'library', dirId, 'index.html'), 'utf8');
      for (const needle of ['<style>', '--accent: #125e9e', 'radar-library-read', '研究方向归档', 'data-filter-card', 'data-filter-scope']) {
        assert.ok(archive.includes(needle), `${dirId} 方向归档页缺 ${needle}`);
      }
      assert.ok(!archive.includes('<link rel="stylesheet"'), `${dirId} 方向归档页应内联样式`);
    }
    const archiveCards = [...(await fs.readFile(path.join(outDir, 'library', 'embodied-dynamics', 'index.html'), 'utf8')).matchAll(/data-filter-card data-directions=/g)];
    assert.equal(archiveCards.length, 20, '具身智能动态归档页应列出 20 篇资料型文档');
    assert.ok(!library.tracks.some((track) => ['vlm', 'llm-foundations', 'agentic-ai', 'embodied-dynamics'].includes(track.id)), '归档方向不应新增主线 track 页面');

    // llms.txt 为 .txt：在受控目录之外可能被透明加密，这里只校验体积；内容由构建期 validateSite 在暂存目录校验
    const llmsStat = await fs.stat(path.join(outDir, 'llms.txt'));
    assert.ok(llmsStat.size > 10000, `llms.txt 应包含完整资料库索引，实际 ${llmsStat.size} 字节`);

    const single = await fs.readFile(path.join(outDir, 'single', 'index.html'), 'utf8');
    assert.ok(single.includes('同方向延伸阅读 · 学习资料库'), '单篇精读索引应内嵌资料库区块');
    assert.ok(single.includes('../library/vla/'), '单篇精读索引应链接资料库 VLA 页面');
    assert.ok(single.includes('data-directions="wam"'), '资料库卡片应参与方向筛选');
    assert.ok(single.includes('data-directions="vla embodied-dynamics"'), '按内容归档的资料库卡片应参与归档方向筛选');
    assert.ok(single.includes('../library/embodied-dynamics/') && single.includes('data-filter-chip="embodied-dynamics"'), '单篇精读索引应给出归档方向入口与筛选');
    const embedDirs = [...single.matchAll(/<article class="card paper-card lib-embed-card"[^>]*data-directions="([^"]*)"/g)].map((m) => m[1]);
    assert.ok(embedDirs.length >= 100, '同方向资料库卡片应直接列出');
    assert.ok(embedDirs.every((dirs) => !dirs.split(/\s+/).includes('vlm')), 'VLM 不再作为资料库归档方向出现在单篇精读内嵌卡片');
    assert.ok(!single.includes('../library/vlm/'), '单篇精读内嵌卡片不再链接 VLM 归档页');
    // 注意：单篇精读索引里的论文卡片 data-directions 来自论文自身方向，允许出现 vlm（例如一篇主方向 vla、次方向 vlm 的论文）
    assert.ok(!single.includes('<a class="card paper-card lib-embed-card"') && single.includes('class="lib-embed-main"'), '内嵌资料库卡片不应嵌套 <a>，改用 article + 主链接');

    const radar = await fs.readFile(path.join(outDir, 'radar', 'index.html'), 'utf8');
    assert.ok(radar.includes('../library/vla/') && radar.includes('该方向学习资料库'), '雷达方向文件夹应指向同方向资料库');
    assert.ok(radar.includes('同方向延伸阅读 · 学习资料库'), '雷达方向文件夹应包含延伸阅读链接');
    assert.ok(radar.includes('id="dir-vlm"') && !radar.includes('../library/vlm/'), '雷达方向文件夹不再为 VLM 提供资料库链接（资料库无 VLM 归档）');
    assert.ok(radar.includes('href="../library/llm-foundations/"') && radar.includes('href="../library/embodied-dynamics/"'), '雷达方向文件夹应覆盖 LLM 基础与具身智能动态归档');

    const siteHome = await fs.readFile(path.join(outDir, 'index.html'), 'utf8');
    assert.ok(siteHome.includes('href="./library/"'), '首页应包含资料库入口');
    const topicTokens = (/<a class="btn" data-topic-library data-library-topics="([^"]*)"/.exec(siteHome)?.[1] || '').split(/\s+/).filter(Boolean);
    for (const id of ['vla', 'wam', 'llm-foundations', 'agentic-ai', 'embodied-dynamics']) {
      assert.ok(topicTokens.includes(id), `首页方向筛选条应同步资料库入口：缺 ${id}`);
    }
    assert.ok(!topicTokens.includes('vlm'), 'VLM 没有资料库归档，不应出现在资料库入口中');
    assert.ok(!topicTokens.includes('ai-dynamics'), '没有资料库归档的方向不应出现在资料库入口中');

    // 回归：SITE_JS 是模板字符串，正则里的 \s 必须写成 \\s，否则内联后变成 /s+/（会把 llm-foundations 按字母 s 切开导致筛选 0 条）
    assert.ok(!siteHome.includes('.split(/s+/)'), '首页内联脚本不应出现被模板字符串吃掉反斜杠的 /s+/ 正则');
    assert.ok(siteHome.includes('.split(/\\s+/)'), '首页内联脚本应保留 /\\s+/ 正则');
    const homeDirs = [...siteHome.matchAll(/data-directions="([^"]*)"/g)].map((m) => m[1].split(/\s+/).filter(Boolean));
    const homeDirCount = new Map();
    for (const dirs of homeDirs) for (const id of new Set(dirs)) homeDirCount.set(id, (homeDirCount.get(id) || 0) + 1);
    const topicBadges = [...siteHome.matchAll(/data-topic-filter="([^"]+)"[^>]*>[\s\S]*?<span class="dir-count">(\d+)<\/span>/g)].map((m) => [m[1], Number(m[2])]);
    assert.ok(topicBadges.length > 0, '首页侧栏应列出研究方向');
    for (const [id, count] of topicBadges) {
      assert.equal(count, homeDirCount.get(id) || 0, `首页方向 ${id} 的侧栏计数应与首页可筛选条目数一致（避免点开显示 0 条）`);
    }
    assert.ok(siteHome.includes('<div class="topic-filter-bar" data-topic-bar hidden>\n<span class="topic-filter-label">正在查看方向</span>\n<strong data-topic-name></strong>'), '方向筛选条内应有独立的方向名占位');

    const seriesIndex = await fs.readFile(path.join(outDir, 'series', 'index.html'), 'utf8');
    for (const needle of ['data-filter-chip="vlm"', 'data-filter-chip="embodied-dynamics"', 'data-filter-chip="llm-foundations"']) {
      assert.ok(seriesIndex.includes(needle), `串讲索引应包含方向筛选：${needle}`);
    }
    assert.ok(!seriesIndex.includes('../library/vlm/'), '串讲索引不应再链接 VLM 资料库归档页');
    const vlmSeriesCard = /<article[^>]*>[\s\S]*?series-2026-12-28-vlm[\s\S]*?<\/article>/.exec(seriesIndex);
    assert.ok(vlmSeriesCard, '串讲索引应列出 VLM 串讲卡片');
    assert.ok(!vlmSeriesCard[0].includes('同方向资料库'), 'VLM 没有资料库归档，VLM 串讲卡片不再挂同方向资料库徽章');
    for (const needle of ['series-by-direction', '按方向浏览', 'class="card direction-folder"', 'id="dir-vlm"', '该方向学习资料库']) {
      assert.ok(!seriesIndex.includes(needle), `串讲索引不应再包含按方向浏览区块：${needle}`);
    }
    const vlmSeries = await fs.readFile(path.join(outDir, 'series', 'series-2026-12-28-vlm', 'index.html'), 'utf8');
    for (const needle of ['../../single/arxiv-2612.41449/', 'href="#paper-']) {
      assert.ok(vlmSeries.includes(needle), `VLM 串讲页应保留论文直达链接：${needle}`);
    }
    assert.ok(!vlmSeries.includes('id="library-series"') && !vlmSeries.includes('../library/vlm/') && !vlmSeries.includes('?dir=vlm'), 'VLM 没有资料库归档，串讲页不再给同方向资料库延伸阅读与 ?dir=vlm 深链');
    assert.ok(vlmSeries.includes('.series-lib-grid'), '串讲独立页应内联串讲延伸阅读样式（无资料库篇目时样式仍在）');
    assert.ok(vlmSeries.includes('href="#paper-'), '比较表头应可直达各论文段落');

    const sourcesPage = await fs.readFile(path.join(outDir, 'sources', 'index.html'), 'utf8');
    assert.ok(sourcesPage.includes('../library/'), '顶部导航应包含学习资料库入口');

    const embed = renderLibraryEmbedHtml(library, { directions: [{ id: 'vla', name: 'VLA' }, { id: 'wam', name: 'WAM' }], directionById: new Map([['vla', { name: 'VLA' }], ['wam', { name: 'WAM' }]]) });
    assert.ok(embed.includes('data-filter-card') && embed.includes('data-directions="vla"'));
    const folder = renderLibraryFolderHtml(library, 'vla');
    assert.ok(folder.includes('../library/vla/') && folder.includes('getting-started'));
    assert.equal(renderLibraryFolderHtml(library, 'not-a-track'), '');

    const rawConfig = JSON.parse(await fs.readFile(path.join(PROJECT_ROOT, 'config', 'config.json'), 'utf8'));
    const { libraryDirectionCatalog, libraryDocsForDirection, unknownArchiveSlugs } = await import('../src/render/library-dirs.mjs');
    assert.deepEqual(unknownArchiveSlugs(library), [], '归档规则白名单不应出现资料库中不存在的 slug');
    const catalog = libraryDirectionCatalog(library, rawConfig);
    const counts = Object.fromEntries(catalog.map((entry) => [entry.id, entry.docs.length]));
    assert.deepEqual(counts, { 'llm-foundations': 14, vla: 80, wam: 36, 'agentic-ai': 9, 'embodied-dynamics': 20 });
    assert.equal(libraryDocsForDirection(library, rawConfig, 'vlm').length, 0, 'VLM 没有资料库归档（资料库只有 VLA / WAM 主线，不再把 VLA 篇目归入 VLM）');
    const archiveEmbed = renderLibraryEmbedHtml(library, rawConfig);
    assert.ok(archiveEmbed.includes('data-directions="vla embodied-dynamics"') && archiveEmbed.includes('../library/embodied-dynamics/'), '内嵌卡片应标注并按归档方向筛选');
    assert.ok(!archiveEmbed.includes('data-directions="vla vlm"') && !archiveEmbed.includes('../library/vlm/'), '内嵌卡片不应再出现 VLM 归档');
    const folderEmbodied = renderLibraryFolderHtml(library, 'embodied-dynamics', rawConfig);
    assert.ok(folderEmbodied.includes('../library/embodied-dynamics/') && folderEmbodied.includes('../library/vla/') && folderEmbodied.includes('资料库归档（20 篇）'), '雷达方向文件夹应支持归档方向');
    assert.equal(renderLibraryFolderHtml(library, 'vlm', rawConfig), '', 'VLM 没有归档文档，不渲染延伸阅读块');
    assert.equal(renderLibraryFolderHtml(library, 'ai-dynamics', rawConfig), '', '没有归档文档的方向不渲染延伸阅读块');

    // Mermaid 图示：models-spec 渲染为构建期静态定位的分组 + 节点 + SVG 连线，pi07 含时序图步骤视图，roadmap 为阶段泳道
    const modelsSpec = await fs.readFile(path.join(outDir, 'library', 'vla', 'models-spec', 'index.html'), 'utf8');
    for (const needle of ['data-mmd-kind="flow"', 'data-mmd-static="1"', 'class="mmd-edges"', '<path class="mmd-edge', 'data-mmd-hint', 'mmd-group', 'data-node="RT1b"', '查看 Mermaid 源码']) {
      assert.ok(modelsSpec.includes(needle), `models-spec 页应含图示内容 ${needle}`);
    }
    assert.ok((modelsSpec.match(/class="mmd-group"/g) || []).length === 6, 'models-spec 图应含 6 个分组');
    assert.ok((modelsSpec.match(/<path class="mmd-edge/g) || []).length >= 6, 'models-spec 图应烘焙静态 SVG 连线');
    assert.ok(/<div class="mmd-node [^"]*" data-node="RT1b"[^>]*style="[^"]*left:\d+(\.\d+)?px;top:\d+(\.\d+)?px;width:\d+px;height:\d+px/.test(modelsSpec), '图示节点应带构建期静态坐标');
    assert.ok(/<div class="mmd-group" data-group="A" style="left:\d+(\.\d+)?px;top:\d+(\.\d+)?px;width:\d+px;height:\d+px/.test(modelsSpec), '图示分组应带构建期静态坐标');
    assert.ok(!modelsSpec.includes('<div class="md-mermaid-wrap"'), 'models-spec 不应再展示纯文本 Mermaid 源码');
    assert.ok(modelsSpec.includes('<style>') && modelsSpec.includes('--accent: #125e9e') && modelsSpec.includes('radar-library-read'), '资料库页应内联完整样式与脚本（不依赖子资源）');
    assert.ok(!modelsSpec.includes('<link rel="stylesheet"'), '资料库页不应引用外链样式表');
    const pi07Page = await fs.readFile(path.join(outDir, 'library', 'vla', 'pi07', 'index.html'), 'utf8');
    assert.ok(pi07Page.includes('mmd-seq-fig') && pi07Page.includes('mmd-seq-note'), 'pi07 时序图应渲染为步骤视图');
    const robovlmsPage = await fs.readFile(path.join(outDir, 'library', 'vla', 'robovlms', 'index.html'), 'utf8');
    assert.ok(robovlmsPage.includes('<figure class="mmd"'), 'robovlms 的引用前缀图块应还原为正常图示');
    assert.ok(!/<blockquote[^>]*>\s*<figure class="mmd"/.test(robovlmsPage), '图示不应被包在引用块内');

    const roadmapPage = await fs.readFile(path.join(outDir, 'library', 'vla', 'roadmap', 'index.html'), 'utf8');
    for (const needle of ['lib-road-board', 'lib-road-col', 'lib-road-legend', 'lib-road-track--vla', '../guide/']) {
      assert.ok(roadmapPage.includes(needle), `roadmap 页应含路线图内容 ${needle}`);
    }
    assert.ok((roadmapPage.match(/class="lib-road-col"/g) || []).length === 4, 'roadmap 应为 4 个阶段泳道');
    assert.ok(!roadmapPage.includes('data-read-key="library//"'), 'roadmap 节点链接应全部解析为有效文档');

    const siteJs = await fs.readFile(path.join(outDir, 'assets', 'site.js'), 'utf8');
    assert.ok(siteJs.includes('function layoutLayers'), 'site.js 应内置 Mermaid 图示运行期布局');
    assert.doesNotThrow(() => new Function(siteJs), 'site.js 应能通过语法解析');
  } finally {
    await fs.rm(outDir, { recursive: true, force: true });
  }
});

test('Mermaid 图示：资料库全部图块解析为结构化图示，运行期分层布局可用', async () => {
  const { loadLibrary } = await import('../src/render/library.mjs');
  const { renderMarkdown } = await import('../src/render/markdown-lite.mjs');
  const { parseMermaid, renderMermaidFigure } = await import('../src/render/mermaid.mjs');
  const library = await loadLibrary(PROJECT_ROOT);

  let blocks = 0;
  let fallbacks = 0;
  for (const doc of library.docs) {
    const fences = (doc.markdown.match(/```mermaid/g) || []).length;
    if (!fences) continue;
    blocks += fences;
    const html = renderMarkdown(doc.markdown).html;
    if (html.includes('md-mermaid-wrap')) fallbacks += 1;
  }
  assert.ok(blocks >= 69, `资料库 Mermaid 图块应不少于 69 个，实际 ${blocks}`);
  assert.equal(fallbacks, 0, '所有 Mermaid 图块都应渲染为图示，而不是退化为源码块');

  const source = [
    'flowchart TD',
    '  subgraph G["分组 标题"]',
    '    A["起点<br/>第二行"]',
    '  end',
    '  B{"判断"}',
    '  C(("记忆库"))',
    '  D(["链式1"]) --> E["链式2"]',
    '  A -->|"带标签"| B',
    '  B -. 虚线标签 .-> C',
    '  C -.-> D',
    '  D ~~~ E',
    '  F & H --> I["汇合"]',
    '  classDef hot fill:#ffe9a8,stroke:#d4a017,stroke-width:2px;',
    '  class B hot;',
    '  click A "https://example.com/a" "标题" _blank',
  ].join('\n');
  const model = parseMermaid(source);
  assert.equal(model.type, 'flow');
  assert.equal(model.warnings.length, 0, `解析不应有告警：${JSON.stringify(model.warnings)}`);
  assert.equal(model.groups.length, 1);
  assert.ok(model.nodes.some((node) => node.id === 'A' && node.href === 'https://example.com/a'), 'click 语句应生成链接');
  assert.ok(model.nodes.some((node) => node.id === 'B' && node.style.fill === '#ffe9a8'), 'classDef 应生效');
  const hiddenEdge = model.edges.find((edge) => edge[0] === 'D' && edge[1] === 'E' && edge[6] === 1);
  assert.ok(hiddenEdge, '~~~ 应解析为隐形链');
  const labeledDotted = model.edges.find((edge) => edge[0] === 'B' && edge[1] === 'C');
  assert.ok(labeledDotted && labeledDotted[2] === '虚线标签' && labeledDotted[3] === 1, '虚线标签边应正确解析');

  const figure = renderMermaidFigure(source);
  for (const needle of ['<figure class="mmd"', 'data-mmd-kind="flow"', 'data-mmd-static="1"', 'class="mmd-edges"', 'mmd-group', 'mmd-shape-diamond', 'mmd-shape-cyl', '--mmd-fill:#ffe9a8', 'href="https://example.com/a"', 'mmd-data', '查看 Mermaid 源码', 'mmd-edge-label']) {
    assert.ok(figure.includes(needle), `图示输出缺 ${needle}`);
  }
  // 静态图示不依赖浏览器 JS：坐标与 SVG 连线全部烘焙在 HTML 中
  assert.ok(/<path class="mmd-edge[^"]*" marker-end="url\(#mmd\d+-arrow\)" d="M[\d.]+,[\d.]+ C/.test(figure), '应烘焙带箭头的 SVG 边路径');
  assert.ok(/<(?:div|a) class="mmd-node [^"]*" data-node="A"[^>]*style="[^"]*left:[\d.]+px;top:[\d.]+px;width:[\d.]+px;height:[\d.]+px/.test(figure), '节点应带静态坐标与尺寸');
  assert.ok(/<div class="mmd-group" data-group="G" style="left:[\d.]+px;top:[\d.]+px;width:[\d.]+px;height:[\d.]+px/.test(figure), '分组应带静态坐标与尺寸');
  assert.equal((figure.match(/data-node="D"/g) || []).length, 1, '被 ~~~ 隐形链连接的节点也应出现且仅出现一次');
  assert.ok(figure.includes('data-mmd-w=') && figure.includes('data-mmd-h='), '图示应携带画布尺寸供运行期缩放');
  assert.ok(figure.includes('<span class="mmd-edge-label" style="left:'), '边标签应静态定位');
  const seq = renderMermaidFigure('sequenceDiagram\n  participant A as 甲方\n  participant B as 乙方\n  A->>B: 请求\n  B-->>A: 响应\n  Note over A: 备注说明');
  for (const needle of ['mmd-seq-fig', 'mmd-seq-part', 'mmd-seq-msg', 'mmd-seq-note', '请求']) {
    assert.ok(seq.includes(needle), `时序图输出缺 ${needle}`);
  }
  assert.equal(renderMermaidFigure('gantt\n  title 不支持的类型'), '', '超出支持子集的图类型应返回空串以回退为源码块');

  // 运行期布局函数（纯逻辑，无 DOM）
  const runtimeCode = await fs.readFile(path.join(PROJECT_ROOT, 'src', 'render', 'mermaid-runtime.js'), 'utf8');
  new Function(runtimeCode)();
  const { layoutLayers } = globalThis.__MMD_RUNTIME__;
  assert.equal(typeof layoutLayers, 'function');
  const entities = [
    { id: 'a', w: 100, h: 40 },
    { id: 'b', w: 100, h: 40 },
    { id: 'c', w: 100, h: 40 },
    { id: 'd', w: 100, h: 40 },
  ];
  const edges = [{ from: 'a', to: 'b' }, { from: 'a', to: 'c' }, { from: 'b', to: 'd' }, { from: 'c', to: 'd' }];
  const td = layoutLayers(entities, edges, 'TD', 34, 24);
  assert.ok(td.width > 0 && td.height > 0);
  assert.ok(td.pos.a.y < td.pos.b.y && td.pos.b.y < td.pos.d.y, 'TD 布局应按层自上而下');
  assert.equal(td.pos.b.y, td.pos.c.y, '同层节点应位于同一行');
  const lr = layoutLayers(entities, edges, 'LR', 48, 24);
  assert.ok(lr.pos.a.x < lr.pos.b.x && lr.pos.b.x < lr.pos.d.x, 'LR 布局应按层自左向右');
  assert.ok(lr.width > lr.height, 'LR 布局应横向展开');
  // 环状依赖不应死循环或丢节点
  const cyclic = layoutLayers(entities.slice(0, 3), [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'c', to: 'a' }], 'LR', 40, 20);
  assert.equal(Object.keys(cyclic.pos).length, 3);
});
