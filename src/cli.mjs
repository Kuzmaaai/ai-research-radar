#!/usr/bin/env node
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig, loadLocalEnv } from './lib/config.mjs';
import { runDaily } from './pipeline/daily.mjs';
import { buildSite } from './render/site.mjs';
import { loadLibrary } from './render/library.mjs';
import { loadLatestView } from './pipeline/store.mjs';
import { validateGenerated, validateSite } from './pipeline/validate.mjs';
import { startStaticServer } from './serve.mjs';
import { SOURCE_STATUS } from './lib/schema.mjs';
import { todayInTimeZone } from './lib/util.mjs';
import { sendNotification, buildRadarPdf, loadNotifyView } from './notify/report.mjs';
import { evaluateWatchdog } from './notify/watchdog.mjs';
import { createBackup, resolveBackupDir } from './backup.mjs';
import fs from 'node:fs';
import {
  auditTermConfig,
  analyzeTermUsage,
  formatCalibrationReport,
  loadRecentIssues,
  DEFAULT_CALIBRATE_WINDOW,
} from './pipeline/calibrate.mjs';
import { checkWechatMarkdownDir, formatWechatCheckReport } from './render/wechat-md.mjs';

const __filename = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(__filename), '..');

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const [key, inlineValue] = token.slice(2).split('=');
      if (inlineValue !== undefined) {
        args[key] = inlineValue;
      } else if (['demo', 'live', 'no-build', 'help', 'dry-run', 'include-caches', 'no-pdf', 'include-images', 'force', 'strict', 'write', 'json', 'no-size-limit'].includes(key)) {
        args[key] = true;
      } else if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) {
        args[key] = argv[i + 1];
        i += 1;
      } else {
        args[key] = true;
      }
    } else {
      args._.push(token);
    }
  }
  return args;
}

function printHelp() {
  console.log(`研究方向雷达 CLI

用法：
  node src/cli.mjs daily [--date YYYY-MM-DD] [--demo|--live] [--reader llm|template] [--no-build] [--out 目录]
  node src/cli.mjs build [--out 目录]
  node src/cli.mjs validate
  node src/cli.mjs serve [--port 4321]
  node src/cli.mjs notify [--kind success|failure|watchdog] [--date YYYY-MM-DD] [--reason 文本]
                           [--step 步骤名] [--run-url URL] [--event 事件] [--dry-run] [--no-pdf] [--include-images]
  node src/cli.mjs pdf [--date YYYY-MM-DD] [--out 文件] [--include-images]
  node src/cli.mjs watchdog [--dry-run] [--force] [--run-url URL]
  node src/cli.mjs backup [--out 目录] [--keep N] [--include-caches] [--dry-run]
  node src/cli.mjs calibrate [--issues N] [--write] [--json] [--strict]
  node src/cli.mjs wechat-check [--dir 目录] [--json] [--write] [--strict]

说明：
  daily     采集 → 严格候选筛选 → 三种阅读稿 → 校验 → 写入 content/ → 构建并原子发布 dist/
  demo      daily --demo 的快捷方式（使用 fixtures/demo 中的虚构演示数据）
  --reader  阅读器适配器：llm（真实 LLM 阅读器，需要 LLM_BASE_URL/LLM_API_KEY/LLM_MODEL）
            或 template（演示/测试替身）。不指定时 demo 模式用 template，live 模式用 llm。
  build     只从 content/ 重新构建静态站点，并执行站点自包含/覆盖校验
  validate  校验当前 content/ 最新一期与 dist/ 产物
  serve     本地预览 dist/（默认 http://127.0.0.1:4321）
  notify    发送每日邮件：成功（附整期雷达页 PDF）/ 失败告警 / 漏跑告警；凭据见 SMTP_HOST 等环境变量
  pdf       只生成整期雷达页 PDF（默认写到 .cache/notify/radar-<date>.pdf）
  watchdog  漏跑检测：今天还没有期号且已过宽限时间时发告警邮件（供独立定时工作流调用）
  backup    把 config/ content/ library-data/ 打包为 .tar.gz 快照到仓库外目录并保留最近 N 份
  calibrate 体检方向关键词表 / watchlist 词表并统计最近 N 期命中，输出可校准信号（--strict 有错误即非零退出）
  wechat-check 检查 downloads/md 下公众号 Markdown 的兼容性（伪标签、外链图片、公式、代码块、表格等），--strict 有错误即非零退出
`);
}

async function cmdDaily(args) {
  const result = await runDaily({
    root: ROOT,
    date: typeof args.date === 'string' ? args.date : null,
    demo: Boolean(args.demo),
    live: Boolean(args.live),
    build: !args['no-build'],
    outDir: typeof args.out === 'string' ? path.resolve(ROOT, args.out) : null,
    readerAdapter: typeof args.reader === 'string' ? args.reader : null,
  });
  const { generated, validation, site, warnings } = result;
  const { issue, manifest, sourceSummary } = generated;
  const readerLabel = `${manifest.reader}${manifest.readerInfo?.kind ? `（${manifest.readerInfo.kind}${manifest.readerInfo.model ? ` · 模型 ${manifest.readerInfo.model}` : ''}）` : ''}`;
  console.log(`[daily] ${issue.date} · 模式 ${issue.dataMode}${issue.isFixture ? '（演示 fixture：全部内容为虚构）' : ''}`);
  console.log(`[daily] 阅读器：${readerLabel}`);
  if (manifest.readingCache && (manifest.readingCache.hits > 0 || manifest.readingCache.generated > 0)) {
    console.log(`[daily] 阅读稿缓存：复用 ${manifest.readingCache.hits} 篇 · 新生成 ${manifest.readingCache.generated} 篇`);
  }
  console.log(`[daily] 候选 ${manifest.candidatesIn} 篇 → 正式解读 ${manifest.included} 篇；保留状态 ${manifest.unresolved} 篇；串讲 ${generated.series.length} 组；情报 ${generated.intel.length} 条`);
  console.log(`[daily] 来源：成功 ${sourceSummary.success} / 失败 ${sourceSummary.failed} / 未配置 ${sourceSummary.unconfigured}`);
  for (const run of generated.sources) {
    console.log(`  - ${run.name} [${SOURCE_STATUS[run.status].label}]${run.error ? `：${run.error}` : ''}`);
  }
  if (manifest.readerFailures?.length) {
    console.log(`[daily] 阅读生成失败 ${manifest.readerFailures.length} 项（已保留为未完成候选，不发布半成品）：`);
    for (const failure of manifest.readerFailures) {
      console.log(`  - ${failure.paperId}${failure.mode ? `（${failure.mode}）` : ''}：${String(failure.message).slice(0, 160)}`);
    }
  }
  if (generated.topPicks.length) console.log(`[daily] Top picks（仅阅读顺序）：${generated.topPicks.join(' → ')}`);
  console.log(`[daily] 内容校验：通过${warnings.length ? `（${warnings.length} 条告警）` : ''}`);
  for (const warning of warnings) console.log(`  ! ${warning}`);
  if (site) {
    const relative = path.relative(ROOT, site.outDir) || '.';
    console.log(`[daily] 站点已发布：${relative}/（站内页面、HTML 下载、公众号 Markdown、来源状态页）`);
    if (site.mode === 'sync') {
      console.log('[daily] 目标目录正被其他进程占用、无法整体替换，已改为逐文件同步发布（目录内容与新构建一致）。');
    }
  } else {
    console.log('[daily] 已跳过站点构建（--no-build）');
  }
}

async function cmdBuild(args) {
  const result = await buildSite({
    root: ROOT,
    outDir: typeof args.out === 'string' ? path.resolve(ROOT, args.out) : null,
  });
  console.log(`[build] 站点已构建并校验通过：${path.relative(ROOT, result.outDir) || '.'}/`);
  if (result.mode === 'sync') {
    console.log('[build] 目标目录正被其他进程占用、无法整体替换，已改为逐文件同步发布（目录内容与新构建一致）。');
  }
}

async function cmdValidate() {
  const { data, view } = await loadLatestView(ROOT);
  const contentResult = validateGenerated(view);
  const outDir = path.join(ROOT, data.config.runtime.siteOutputDir || 'dist');
  const siteResult = await validateSite(outDir, view, { config: data.config, library: Boolean(await loadLibrary(ROOT)) });
  const all = [...contentResult.errors, ...siteResult.errors];
  const warnings = [...contentResult.warnings, ...siteResult.warnings];
  console.log(`[validate] 期号 ${view.date} · 论文 ${view.papers.length} 篇 · 串讲 ${view.series.length} 组 · 情报 ${view.intel.length} 条`);
  console.log(`[validate] 内容校验：${contentResult.ok ? '通过' : '未通过'}；站点校验：${siteResult.ok ? '通过' : '未通过'}`);
  for (const warning of warnings) console.log(`  ! ${warning}`);
  for (const error of all) console.log(`  ✗ ${error}`);
  if (all.length > 0) {
    process.exitCode = 1;
    return;
  }
  console.log('[validate] 通过：信息底线、严格候选、来源状态、HTML 与 Markdown 覆盖均满足。');
}

async function cmdServe(args) {
  const port = Number(args.port) || 4321;
  const dist = path.join(ROOT, 'dist');
  const server = await startStaticServer({ root: dist, port });
  console.log(`[serve] http://127.0.0.1:${port}/  （Ctrl+C 停止）`);
  const stop = () => server.close(() => process.exit(0));
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

async function cmdNotify(args) {
  const kind = typeof args.kind === 'string' ? args.kind : 'success';
  const result = await sendNotification({
    root: ROOT,
    kind,
    date: typeof args.date === 'string' ? args.date : null,
    reason: typeof args.reason === 'string' ? args.reason : '',
    step: typeof args.step === 'string' ? args.step : '',
    runUrl: typeof args['run-url'] === 'string' ? args['run-url'] : '',
    eventName: typeof args.event === 'string' ? args.event : '',
    dryRun: Boolean(args['dry-run']),
    withPdf: !args['no-pdf'] && kind === 'success',
    includeImages: args['include-images'] ? true : undefined,
  });
  if (result.skipped) {
    console.log(`[notify] ${result.reason}`);
    return;
  }
  if (!result.dryRun) console.log(`[notify] 完成：${result.subject}`);
}

async function cmdPdf(args) {
  const { view, config } = await loadNotifyView(ROOT);
  const date = typeof args.date === 'string' ? args.date : view.issue.date;
  const outArg = typeof args.out === 'string' ? path.resolve(ROOT, args.out) : null;
  const result = await buildRadarPdf({
    root: ROOT,
    date,
    config,
    includeImages: args['include-images'] ? true : undefined,
    maxAttachmentBytes: args['no-size-limit'] ? Number.MAX_SAFE_INTEGER : undefined,
    outDir: outArg ? path.dirname(outArg) : undefined,
  });
  let finalPath = result.path;
  if (outArg && path.resolve(outArg) !== path.resolve(result.path)) {
    await fs.rename(result.path, outArg);
    finalPath = outArg;
  }
  console.log(`[pdf] ${date} 整期雷达页 PDF：${path.relative(ROOT, finalPath)}（${(result.bytes / 1024 / 1024).toFixed(1)} MB）`);
}

async function cmdWatchdog(args) {
  const config = await loadConfig(ROOT);
  const cfg = config.watchdog || {};
  const state = evaluateWatchdog({
    root: ROOT,
    timeZone: cfg.timeZone || process.env.TRACKER_TZ || config.runtime?.timezone || 'Asia/Shanghai',
    graceHour: Number.isInteger(cfg.graceHour) ? cfg.graceHour : 9,
    graceMinute: Number.isInteger(cfg.graceMinute) ? cfg.graceMinute : 30,
  });
  console.log(
    `[watchdog] 现在 ${state.nowLabel}（${state.timeZone}）· 今天 ${state.today} · 最新期号 ${state.lastIssueDate || '无'} · 已有今天期号：${state.hasToday ? '是' : '否'} · 已过宽限：${state.afterGrace ? '是' : '否'}`,
  );
  if (!state.stale) {
    console.log('[watchdog] 正常：今天已有期号，无需告警');
    return;
  }
  if (!state.afterGrace && !args.force) {
    console.log('[watchdog] 今天期号尚未生成，但还没到宽限时间，暂不告警');
    return;
  }
  const result = await sendNotification({
    root: ROOT,
    kind: 'watchdog',
    date: state.today,
    runUrl: typeof args['run-url'] === 'string' ? args['run-url'] : '',
    dryRun: Boolean(args['dry-run']),
    withPdf: false,
  });
  if (result.skipped) {
    console.log(`[watchdog] 漏跑告警未能发送：${result.reason}`);
    if (args.strict) process.exitCode = 1;
    return;
  }
  console.log(`[watchdog] 漏跑告警${result.dryRun ? '（dry-run）' : '已发送'}：${result.subject}`);
}

async function cmdBackup(args) {
  const outDir = typeof args.out === 'string' ? path.resolve(ROOT, args.out) : resolveBackupDir(ROOT);
  const keep = typeof args.keep === 'string' ? Number(args.keep) || 14 : 14;
  if (args['dry-run']) {
    console.log(`[backup] dry-run：将把 config/ content/ library-data/（${args['include-caches'] ? '含' : '不含'} fulltext/llm-cache/figures）打包到 ${outDir}，保留最近 ${keep} 份`);
    return;
  }
  const result = await createBackup({ root: ROOT, outDir, keep, includeCaches: Boolean(args['include-caches']) });
  console.log(
    `[backup] 已生成 ${result.file}（${result.files} 个文件，${(result.bytes / 1024 / 1024).toFixed(2)} MB 压缩包；原始 ${(result.rawBytes / 1024 / 1024).toFixed(2)} MB）`,
  );
  if (result.pruned.length) console.log(`[backup] 按保留份数 ${keep} 清理旧备份：${result.pruned.join('、')}`);
}

async function cmdCalibrate(args) {
  const config = await loadConfig(ROOT);
  const windowIssues = typeof args.issues === 'string' ? Math.max(1, Number(args.issues) || DEFAULT_CALIBRATE_WINDOW) : DEFAULT_CALIBRATE_WINDOW;
  const audit = auditTermConfig(config);
  const issues = loadRecentIssues(ROOT, windowIssues);
  const analysis = analyzeTermUsage({ config, issues, windowIssues });
  const payload = { generatedAt: new Date().toISOString(), windowIssues, audit, analysis };
  if (args.json) console.log(JSON.stringify(payload, null, 2));
  else console.log(formatCalibrationReport(analysis, audit));
  if (args.write) {
    const dir = path.join(ROOT, '.cache', 'reports');
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, `calibration-${todayInTimeZone(config.runtime?.timezone || 'Asia/Shanghai')}.json`);
    fs.writeFileSync(file, `${JSON.stringify(payload, null, 2)}\n`);
    console.log(`[calibrate] 报告已写入 ${path.relative(ROOT, file)}`);
  }
  if (args.strict && audit.errors.length > 0) {
    console.log(`[calibrate] --strict：词表存在 ${audit.errors.length} 个错误，请先修复`);
    process.exitCode = 1;
  }
}

async function cmdWechatCheck(args) {
  const dir = typeof args.dir === 'string' ? path.resolve(ROOT, args.dir) : path.join(ROOT, 'dist', 'downloads', 'md');
  if (!fs.existsSync(dir)) throw new Error(`目录不存在：${dir}（先运行 node src/cli.mjs build）`);
  const report = checkWechatMarkdownDir(dir, { fs });
  if (args.json) console.log(JSON.stringify(report, null, 2));
  else console.log(formatWechatCheckReport(report));
  if (args.write) {
    const outDir = path.join(ROOT, '.cache', 'reports');
    fs.mkdirSync(outDir, { recursive: true });
    const file = path.join(outDir, `wechat-md-check-${todayInTimeZone('Asia/Shanghai')}.json`);
    fs.writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`);
    console.log(`[wechat-check] 报告已写入 ${path.relative(ROOT, file)}`);
  }
  if (args.strict && report.totals.errors > 0) {
    console.log(`[wechat-check] --strict：存在 ${report.totals.errors} 个错误`);
    process.exitCode = 1;
  }
}

async function main() {
  loadLocalEnv(ROOT);
  const args = parseArgs(process.argv.slice(2));
  const command = args._[0] || (args.help ? 'help' : 'help');
  if (args.help || command === 'help') {
    printHelp();
    return;
  }
  if (command === 'daily' || command === 'demo') {
    if (command === 'demo') args.demo = true;
    await cmdDaily(args);
    return;
  }
  if (command === 'build') {
    await cmdBuild(args);
    return;
  }
  if (command === 'validate') {
    await cmdValidate();
    return;
  }
  if (command === 'serve') {
    await cmdServe(args);
    return;
  }
  if (command === 'notify') {
    await cmdNotify(args);
    return;
  }
  if (command === 'pdf') {
    await cmdPdf(args);
    return;
  }
  if (command === 'watchdog') {
    await cmdWatchdog(args);
    return;
  }
  if (command === 'backup') {
    await cmdBackup(args);
    return;
  }
  if (command === 'calibrate') {
    await cmdCalibrate(args);
    return;
  }
  if (command === 'wechat-check') {
    await cmdWechatCheck(args);
    return;
  }
  throw new Error(`未知命令：${command}。运行 node src/cli.mjs --help 查看用法。`);
}

main().catch((error) => {
  console.error(`\n[error] ${error.message}`);
  process.exitCode = 1;
});
