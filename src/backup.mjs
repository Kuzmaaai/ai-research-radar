// 内容与配置快照备份：零依赖生成 .tar.gz（自实现 ustar + node:zlib），带保留份数。
// 默认备份 config/、content/（跳过可再生缓存 fulltext / llm-cache / figures）与 library-data/，
// 默认输出到仓库外目录（RADAR_BACKUP_DIR 或 ~/.radar-backups），避免被 git reset / 清理误删。
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import os from 'node:os';

export const DEFAULT_BACKUP_TARGETS = ['config', 'content', 'library-data'];
export const DEFAULT_BACKUP_EXCLUDES = ['content/fulltext', 'content/llm-cache', 'content/figures'];
const ARCHIVE_MANIFEST_NAME = '_backup-manifest.json';

function toPosix(value) {
  return value.split(path.sep).join('/');
}

function collectEntries(root, targets, excludes) {
  const excluded = excludes.map((item) => item.replace(/\/+$/, ''));
  const entries = [];
  const walk = (relative) => {
    const absolute = path.join(root, relative);
    let stat;
    try {
      stat = fs.statSync(absolute);
    } catch {
      return;
    }
    if (stat.isDirectory()) {
      if (excluded.some((item) => relative === item || relative.startsWith(`${item}/`))) return;
      const children = fs.readdirSync(absolute).filter((name) => name !== '.git').sort();
      if (children.length === 0) {
        entries.push({ relative, absolute, type: 'dir', mtime: stat.mtime });
        return;
      }
      for (const child of children) walk(relative ? `${relative}/${child}` : child);
    } else if (stat.isFile()) {
      if (excluded.some((item) => relative === item || relative.startsWith(`${item}/`))) return;
      entries.push({ relative, absolute, type: 'file', size: stat.size, mtime: stat.mtime });
    }
  };
  for (const target of targets) walk(target.replace(/\/+$/, ''));
  return entries;
}

function writeOctal(buffer, offset, length, value) {
  const text = value.toString(8).padStart(length - 1, '0');
  buffer.write(`${text}\0`, offset, length, 'ascii');
}

/** 构造一个 512 字节 tar 头（ustar） */
export function buildTarHeader({ name, size = 0, mtime = new Date(), type = 'file', mode = null }) {
  const header = Buffer.alloc(512, 0);
  const nameBytes = Buffer.from(name, 'utf8');
  let prefix = '';
  let shortName = name;
  if (nameBytes.length > 100) {
    const slash = name.lastIndexOf('/');
    if (slash <= 0) throw new Error(`tar 路径过长：${name}`);
    prefix = name.slice(0, slash);
    shortName = name.slice(slash + 1);
    if (Buffer.byteLength(prefix, 'utf8') > 155 || Buffer.byteLength(shortName, 'utf8') > 100) {
      throw new Error(`tar 路径过长：${name}`);
    }
  }
  header.write(shortName, 0, 100, 'utf8');
  const fileMode = mode ?? (type === 'dir' ? 0o755 : 0o644);
  writeOctal(header, 100, 8, fileMode);
  writeOctal(header, 108, 8, 0);
  writeOctal(header, 116, 8, 0);
  writeOctal(header, 124, 12, size);
  writeOctal(header, 136, 12, Math.floor(mtime.getTime() / 1000));
  header.fill(0x20, 148, 156); // 计算校验和时把这 8 字节当作空格
  header.write(type === 'dir' ? '5' : '0', 156, 1, 'ascii');
  header.write('ustar\0', 257, 6, 'ascii');
  header.write('00', 263, 2, 'ascii');
  header.write('radar', 265, 32, 'ascii');
  header.write('radar', 297, 32, 'ascii');
  writeOctal(header, 329, 8, 0);
  writeOctal(header, 337, 8, 0);
  if (prefix) header.write(prefix, 345, 155, 'utf8');
  let checksum = 0;
  for (const byte of header) checksum += byte;
  header.write(`${checksum.toString(8).padStart(6, '0')}\0 `, 148, 8, 'ascii');
  return header;
}

function padTo512(length) {
  const remainder = length % 512;
  return remainder === 0 ? Buffer.alloc(0) : Buffer.alloc(512 - remainder, 0);
}

function beijingStamp(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type) => parts.find((part) => part.type === type)?.value;
  return `${pick('year')}${pick('month')}${pick('day')}-${pick('hour')}${pick('minute')}${pick('second')}`;
}

export function resolveBackupDir(root, env = process.env) {
  const configured = String(env.RADAR_BACKUP_DIR || '').trim();
  if (configured) return path.resolve(root, configured);
  return path.join(os.homedir(), '.radar-backups');
}

/**
 * 创建一个备份文件并按保留策略清理旧备份。
 * 返回 { file, bytes, files, entries, pruned }
 */
export async function createBackup({
  root,
  outDir = null,
  keep = 14,
  includeCaches = false,
  targets = DEFAULT_BACKUP_TARGETS,
  excludes = null,
  now = new Date(),
  prefix = 'radar-backup',
}) {
  const resolvedRoot = path.resolve(root);
  const targetDir = path.resolve(outDir || resolveBackupDir(resolvedRoot));
  fs.mkdirSync(targetDir, { recursive: true });
  const excludeList = excludes || (includeCaches ? [] : DEFAULT_BACKUP_EXCLUDES);
  const availableTargets = targets.filter((target) => fs.existsSync(path.join(resolvedRoot, target)));
  if (availableTargets.length === 0) throw new Error('createBackup：备份目标都不存在（config/、content/ 等）');
  const entries = collectEntries(resolvedRoot, availableTargets, excludeList);
  if (entries.length === 0) throw new Error('createBackup：没有可备份的文件');

  const fileCount = entries.filter((entry) => entry.type === 'file').length;
  const totalBytes = entries.reduce((sum, entry) => sum + (entry.size || 0), 0);
  const manifestBuffer = Buffer.from(
    `${JSON.stringify({ createdAt: now.toISOString(), targets: availableTargets, excludes: excludeList, files: fileCount, bytes: totalBytes }, null, 2)}\n`,
    'utf8',
  );

  const stamp = beijingStamp(now);
  const fileName = `${prefix}-${stamp}.tar.gz`;
  const filePath = path.join(targetDir, fileName);
  const gzip = zlib.createGzip({ level: 6 });
  const output = fs.createWriteStream(filePath);
  gzip.pipe(output);
  const finished = new Promise((resolve, reject) => {
    output.on('finish', resolve);
    output.on('error', reject);
    gzip.on('error', reject);
  });
  const writeChunk = (chunk) =>
    new Promise((resolve) => {
      if (chunk.length === 0) return resolve();
      if (gzip.write(chunk)) resolve();
      else gzip.once('drain', resolve);
    });
  const pushEntry = async (name, buffer, meta) => {
    const header = buildTarHeader({ name, size: buffer.length, mtime: meta.mtime, type: meta.type });
    await writeChunk(header);
    await writeChunk(buffer);
    await writeChunk(padTo512(buffer.length));
  };

  await pushEntry(ARCHIVE_MANIFEST_NAME, manifestBuffer, { type: 'file', mtime: now });
  for (const entry of entries) {
    if (entry.type === 'dir') {
      await pushEntry(`${entry.relative}/`, Buffer.alloc(0), { type: 'dir', mtime: entry.mtime });
    } else {
      const content = fs.readFileSync(entry.absolute);
      await pushEntry(entry.relative, content, { type: 'file', mtime: entry.mtime });
    }
  }
  // 两个全零 512 字节块表示归档结束
  await writeChunk(Buffer.alloc(1024, 0));
  gzip.end();
  await finished;

  const stat = fs.statSync(filePath);
  const header = Buffer.alloc(2);
  const fd = fs.openSync(filePath, 'r');
  try {
    fs.readSync(fd, header, 0, 2, 0);
  } finally {
    fs.closeSync(fd);
  }
  if (header.toString('hex') !== '1f8b') {
    fs.rmSync(filePath, { force: true });
    throw new Error('createBackup：生成的备份文件不是合法 gzip');
  }

  // 保留最近 keep 份
  const pruned = [];
  if (keep > 0) {
    const existing = fs
      .readdirSync(targetDir)
      .filter((name) => new RegExp(`^${prefix}-\\d{8}-\\d{6}\\.tar\\.gz$`).test(name))
      .sort()
      .reverse();
    for (const name of existing.slice(keep)) {
      fs.rmSync(path.join(targetDir, name), { force: true });
      pruned.push(name);
    }
  }

  return { file: filePath, bytes: stat.size, files: fileCount, entries: entries.length, rawBytes: totalBytes, pruned };
}
