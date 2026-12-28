#!/usr/bin/env node
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadLocalEnv } from './lib/config.mjs';
import { runDaily } from './pipeline/daily.mjs';
import { buildSite } from './render/site.mjs';
import { loadLibrary } from './render/library.mjs';
import { loadLatestView } from './pipeline/store.mjs';
import { validateGenerated, validateSite } from './pipeline/validate.mjs';
import { startStaticServer } from './serve.mjs';
import { SOURCE_STATUS } from './lib/schema.mjs';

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
      } else if (['demo', 'live', 'no-build', 'help'].includes(key)) {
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

说明：
  daily     采集 → 严格候选筛选 → 三种阅读稿 → 校验 → 写入 content/ → 构建并原子发布 dist/
  demo      daily --demo 的快捷方式（使用 fixtures/demo 中的虚构演示数据）
  --reader  阅读器适配器：llm（真实 LLM 阅读器，需要 LLM_BASE_URL/LLM_API_KEY/LLM_MODEL）
            或 template（演示/测试替身）。不指定时 demo 模式用 template，live 模式用 llm。
  build     只从 content/ 重新构建静态站点，并执行站点自包含/覆盖校验
  validate  校验当前 content/ 最新一期与 dist/ 产物
  serve     本地预览 dist/（默认 http://127.0.0.1:4321）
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
  throw new Error(`未知命令：${command}。运行 node src/cli.mjs --help 查看用法。`);
}

main().catch((error) => {
  console.error(`\n[error] ${error.message}`);
  process.exitCode = 1;
});
