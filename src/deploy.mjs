#!/usr/bin/env node
// 将构建好的 dist/ 重新落盘到独立临时目录，供 gh-pages 部署使用。
//
// 背景：部分办公/文档加密软件（如 IANDSEC 透明加密）会对 node.exe 写入受控目录的
// .css / .md / .txt 等文件做透明加密：node 自己读回时自动解密（所以构建、校验、测试
// 全部正常），但 git 读到的是磁盘上的密文，结果把密文推上 gh-pages，线上页面丢失样式、
// Markdown 下载变成乱码。
//
// 这里用 Node 读取 dist（能拿到解密后的明文），写入不受控的临时目录，并逐个文件校验
// “磁盘实际大小 == 写入字节数且读回内容一致”，一旦目标目录仍在透明加密就直接报错，
// 避免任何密文进入 gh-pages。
//
// 注意：透明加密是按「写入进程 + 扩展名」生效的（实测 node.exe 写 .css/.xml/.txt 会被加密，
// 且 node 自己读回仍是明文，所以只靠 fs 校验发现不了）。因此这里额外用非 node 子进程
// （bash 的 find/head/od 与 cat）读取磁盘原始字节、发现密文就改用子进程重写，再校验一次；
// 若仍无法写成明文则直接抛错，绝不把密文推上 gh-pages。
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/** 透明加密密文头的 16 进制（首字节 0x18 后跟 ASCII "DRM"）。 */
const DRM_HEAD_HEX = '1844524d';

/**
 * 扫描目录里实际落盘为密文的文件（跳过 .git），返回相对路径数组。
 * 优先用 PowerShell 单进程读取原始字节（比 bash 循环快两个数量级）；失败时退回 bash 循环。
 * 非 Windows 平台无此加密问题，直接返回 []。
 */
export function findEncryptedFiles(dir) {
  if (process.platform !== 'win32') return [];
  const psScript = [
    '$root = $env:RADAR_SCAN_DIR',
    'Get-ChildItem -LiteralPath $root -Recurse -File -Force -ErrorAction SilentlyContinue | Where-Object { $_.FullName -notlike "*\\.git\\*" } | ForEach-Object {',
    '  try {',
    '    $fs = [System.IO.File]::Open($_.FullName, "Open", "Read", "ReadWrite")',
    '    $b = New-Object byte[] 4',
    '    $n = $fs.Read($b, 0, 4)',
    '    $fs.Close()',
    '    if ($n -ge 4 -and $b[0] -eq 0x18 -and $b[1] -eq 0x44 -and $b[2] -eq 0x52 -and $b[3] -eq 0x4D) { Write-Output $_.FullName }',
    '  } catch {}',
    '}',
  ].join('\n');
  const ps = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psScript], {
    encoding: 'utf8',
    env: { ...process.env, RADAR_SCAN_DIR: dir },
    maxBuffer: 32 * 1024 * 1024,
  });
  if (!ps.error && ps.status === 0) {
    const base = path.resolve(dir);
    return ps.stdout
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((full) => path.relative(base, full).split(path.sep).join('/'));
  }
  const script = 'cd "$1" && find . -type f ! -path "./.git/*" -print0 | while IFS= read -r -d "" f; do h=$(head -c 4 "$f" | od -An -tx1 | tr -d " \\n"); if [ "$h" = "$2" ]; then printf "%s\\n" "$f"; fi; done';
  const result = spawnSync('bash', ['-c', script, '_', dir, DRM_HEAD_HEX], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (result.error || result.status !== 0) return null;
  return result.stdout
    .split('\n')
    .map((line) => line.trim().replace(/^\.\//, ''))
    .filter(Boolean);
}

/** 用非 node 子进程（bash cat）把明文写入磁盘，绕开按进程生效的透明加密。 */
function writeViaChildProcess(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const result = spawnSync('bash', ['-c', 'cat > "$1"', '_', file], { input: content, maxBuffer: 1024 * 1024 });
  if (result.error || result.status !== 0) return false;
  return true;
}

/**
 * 确保目录内所有文件都以明文落盘：发现密文就用子进程从明文来源（contentRoot，默认同目录）重写，
 * 并复检。仍无法修复则抛错。
 */
function ensurePlaintextOnDisk(dir, { label, contentRoot = dir }) {
  const before = findEncryptedFiles(dir);
  if (before === null) return { checked: false, rewritten: [] };
  if (before.length === 0) return { checked: true, rewritten: [] };
  const rewritten = [];
  for (const relative of before) {
    const file = path.join(dir, relative);
    const source = path.join(contentRoot, relative);
    const content = fs.readFileSync(fs.existsSync(source) ? source : file); // node 读取受控文件时自动解密，拿到明文
    if (writeViaChildProcess(file, content)) rewritten.push(relative);
  }
  const after = findEncryptedFiles(dir);
  if (after === null) return { checked: false, rewritten };
  if (after.length > 0) {
    throw new Error(
      `${label}：以下文件落盘仍为透明加密密文（${after.slice(0, 8).join('、')}${after.length > 8 ? ' 等' : ''}），` +
        '无法用子进程写成明文。请确认本机文档加密策略，或改为在 GitHub 托管 runner 上部署。'
    );
  }
  return { checked: true, rewritten };
}

function pruneEmptyDirs(dir, isRoot = true) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    pruneEmptyDirs(full, false);
    if (fs.readdirSync(full).length === 0) fs.rmdirSync(full);
  }
}

function listRelativeFiles(dir, base = dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) listRelativeFiles(full, base, out);
    else if (entry.isFile()) out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out.sort();
}

export function stageDist(sourceDir, destDir) {
  const src = path.resolve(sourceDir);
  const dest = path.resolve(destDir);
  if (!fs.existsSync(src) || !fs.statSync(src).isDirectory()) {
    throw new Error(`stageDist：源目录不存在或不是目录：${src}`);
  }
  if (fs.existsSync(dest)) {
    if (!fs.statSync(dest).isDirectory()) throw new Error(`stageDist：目标路径已存在且不是目录：${dest}`);
    if (fs.readdirSync(dest).length > 0) throw new Error(`stageDist：目标目录必须为空：${dest}`);
  } else {
    fs.mkdirSync(dest, { recursive: true });
  }

  const files = listRelativeFiles(src);
  if (files.length === 0) throw new Error(`stageDist：源目录为空：${src}`);

  let bytes = 0;
  for (const relative of files) {
    const from = path.join(src, relative);
    const to = path.join(dest, relative);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    const content = fs.readFileSync(from);
    fs.writeFileSync(to, content);
    const onDisk = fs.statSync(to).size;
    if (onDisk !== content.length) {
      throw new Error(
        `stageDist：暂存文件被改写，疑似本机透明加密仍在生效：${relative}（写入 ${content.length} 字节，磁盘为 ${onDisk} 字节）。请改用不受文档加密策略影响的临时目录。`
      );
    }
    if (!fs.readFileSync(to).equals(content)) {
      throw new Error(`stageDist：暂存文件读回校验不一致：${relative}`);
    }
    bytes += content.length;
  }

  fs.writeFileSync(path.join(dest, '.nojekyll'), '', 'utf8');
  const plain = ensurePlaintextOnDisk(dest, { label: 'stageDist', contentRoot: src });
  return { dest, files: files.length, bytes, plaintextChecked: plain.checked, rewritten: plain.rewritten.length };
}


/**
 * 增量同步：把已暂存的 dist 明文树同步进一个已检出的 gh-pages 仓库目录。
 * - 只写入内容有变化的文件（逐字节比较），同步更新 .nojekyll；
 * - 删除 staged 中已不存在、但旧树里仍存在的文件（往期下线页、旧资产）；
 * - 跳过 .git，便于随后 git add/commit/push（无变化时调用方无需提交）。
 */
export function syncStagedToRepo(stagedDir, repoDir) {
  const staged = path.resolve(stagedDir);
  const target = path.resolve(repoDir);
  if (!fs.existsSync(staged) || !fs.statSync(staged).isDirectory()) {
    throw new Error(`syncStagedToRepo：暂存目录不存在：${staged}`);
  }
  if (!fs.existsSync(target)) fs.mkdirSync(target, { recursive: true });
  const stagedFiles = listRelativeFiles(staged);
  if (stagedFiles.length === 0) throw new Error(`syncStagedToRepo：暂存目录为空：${staged}`);
  if (!stagedFiles.includes('.nojekyll')) throw new Error('syncStagedToRepo：暂存目录缺少 .nojekyll');

  const targetFiles = listRelativeFiles(target).filter((rel) => rel !== '.git' && !rel.startsWith('.git/'));
  const stagedSet = new Set(stagedFiles);
  // 旧工作树里可能残留历史提交带入的密文文件（例如上一次部署被透明加密改写过的 css/xml），
  // 这类文件即使字节相同也必须强制重写为明文。
  const encryptedInTarget = new Set(findEncryptedFiles(target) || []);
  const writtenFiles = [];
  const deletedFiles = [];
  let unchanged = 0;
  let bytes = 0;

  for (const relative of stagedFiles) {
    const from = path.join(staged, relative);
    const to = path.join(target, relative);
    const content = fs.readFileSync(from);
    if (!encryptedInTarget.has(relative) && fs.existsSync(to) && fs.statSync(to).isFile() && fs.readFileSync(to).equals(content)) {
      unchanged += 1;
      continue;
    }
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, content);
    const onDisk = fs.statSync(to).size;
    if (onDisk !== content.length || !fs.readFileSync(to).equals(content)) {
      throw new Error(`syncStagedToRepo：写入校验失败（疑似透明加密生效）：${relative}`);
    }
    writtenFiles.push(relative);
    bytes += content.length;
  }

  for (const relative of targetFiles) {
    if (stagedSet.has(relative)) continue;
    fs.rmSync(path.join(target, relative), { force: true });
    deletedFiles.push(relative);
  }
  pruneEmptyDirs(target);
  const plain = ensurePlaintextOnDisk(target, { label: 'syncStagedToRepo', contentRoot: staged });

  return {
    written: writtenFiles.length,
    deleted: deletedFiles.length,
    unchanged,
    bytes,
    writtenFiles,
    deletedFiles,
    plaintextChecked: plain.checked,
    rewritten: plain.rewritten,
  };
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const argv = process.argv.slice(2);
  try {
    if (argv[0] === '--sync') {
      const [, syncSource, syncTarget] = argv;
      if (!syncSource || !syncTarget) {
        console.error('用法：node src/deploy.mjs --sync <已暂存的 dist 目录> <gh-pages 仓库目录>');
        process.exit(2);
      }
      const result = syncStagedToRepo(syncSource, syncTarget);
      console.log(
        `[deploy] 增量同步完成：写入 ${result.written} 个（${result.bytes} 字节）· 删除 ${result.deleted} 个 · 未变化 ${result.unchanged} 个` +
          (result.rewritten.length ? ` · 用子进程重写明文 ${result.rewritten.length} 个（${result.rewritten.join('、')}）` : ''),
      );
      if (!result.plaintextChecked) console.log('[deploy] 提示：本机无 bash，未能校验磁盘原始字节是否为明文');
      if (result.written === 0 && result.deleted === 0) console.log('[deploy] 站点无变化');
    } else {
      const [sourceDir, destDir] = argv;
      if (!sourceDir || !destDir) {
        console.error('用法：node src/deploy.mjs <dist 源目录> <空的暂存目录>');
        console.error('      node src/deploy.mjs --sync <已暂存的 dist 目录> <gh-pages 仓库目录>');
        process.exit(2);
      }
      const result = stageDist(sourceDir, destDir);
      console.log(
        `[deploy] 已暂存 ${result.files} 个文件（${result.bytes} 字节）到 ${result.dest}，并写入 .nojekyll` +
          (result.rewritten ? `（其中 ${result.rewritten} 个文件以子进程重写为明文）` : ''),
      );
      if (!result.plaintextChecked) console.log('[deploy] 提示：本机无 bash，未能校验磁盘原始字节是否为明文');
    }
  } catch (error) {
    console.error(`[deploy] 失败：${error.message}`);
    process.exit(1);
  }
}
