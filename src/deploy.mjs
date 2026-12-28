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
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
  return { dest, files: files.length, bytes };
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const [sourceDir, destDir] = process.argv.slice(2);
  if (!sourceDir || !destDir) {
    console.error('用法：node src/deploy.mjs <dist 源目录> <空的暂存目录>');
    process.exit(2);
  }
  try {
    const result = stageDist(sourceDir, destDir);
    console.log(`[deploy] 已暂存 ${result.files} 个文件（${result.bytes} 字节）到 ${result.dest}，并写入 .nojekyll`);
  } catch (error) {
    console.error(`[deploy] 暂存失败：${error.message}`);
    process.exit(1);
  }
}
