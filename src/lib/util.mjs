import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

export function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

export function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * 仅支持 **加粗** 与 `行内代码`，其余内容全部转义，避免注入。
 */
export function inlineHtml(value = '') {
  return escapeHtml(value)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.+?)`/g, '<code>$1</code>');
}

export function asArray(value) {
  if (Array.isArray(value)) return value;
  if (value === undefined || value === null) return [];
  return [value];
}

export function isValidDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value)) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

export function addDays(date, offset) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

export function todayInTimeZone(timeZone = 'Asia/Shanghai') {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const pick = (type) => parts.find((part) => part.type === type)?.value;
  return `${pick('year')}-${pick('month')}-${pick('day')}`;
}

export function naturalCompare(a, b) {
  return String(a).localeCompare(String(b), 'zh-CN', { numeric: true });
}

export function normalizeText(value = '') {
  return String(value).toLowerCase().replace(/\s+/g, ' ').trim();
}

export function dedupeKey(item) {
  const arxiv = item?.links?.arxiv || item?.arxivId;
  if (arxiv) return `arxiv:${String(arxiv).toLowerCase()}`;
  const doi = item?.links?.doi || item?.doi;
  if (doi) return `doi:${String(doi).toLowerCase()}`;
  if (item?.links?.paper) return `url:${String(item.links.paper).toLowerCase().replace(/\/$/, '')}`;
  return `title:${normalizeText(item?.title)}`;
}

export function shortHash(value, length = 8) {
  return crypto.createHash('sha1').update(String(value)).digest('hex').slice(0, length);
}

export function timestampForFile() {
  return new Date().toISOString().replace(/[:.]/g, '-');
}

export async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

export async function writeFileAtomic(filePath, content) {
  await ensureDir(path.dirname(filePath));
  const temp = `${filePath}.tmp-${process.pid}-${shortHash(`${filePath}:${Date.now()}`)}`;
  await fs.writeFile(temp, content, 'utf8');
  try {
    await fs.rename(temp, filePath);
  } catch (error) {
    // Windows 在某些情况下不允许 rename 覆盖已有文件
    if (error.code === 'EEXIST' || error.code === 'EPERM') {
      await fs.rm(filePath, { force: true });
      await fs.rename(temp, filePath);
    } else {
      await fs.rm(temp, { force: true });
      throw error;
    }
  }
}

export async function writeJsonAtomic(filePath, data) {
  await writeFileAtomic(filePath, `${JSON.stringify(data, null, 2)}\n`);
}

export async function readJson(filePath) {
  return JSON.parse(await fs.readFile(filePath, 'utf8'));
}

export async function readJsonIfExists(filePath, fallback = null) {
  try {
    return await readJson(filePath);
  } catch (error) {
    if (error.code === 'ENOENT') return fallback;
    throw error;
  }
}

export async function listJsonFiles(dir) {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
      .map((entry) => path.join(dir, entry.name))
      .sort(naturalCompare);
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}
