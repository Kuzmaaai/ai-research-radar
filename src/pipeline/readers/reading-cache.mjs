import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * LLM 阅读稿缓存（与全文缓存 content/fulltext/<id>.txt + .meta.json 同一套思路）。
 *
 * - 阅读稿存 content/llm-cache/<paperId>__<mode>.json（series 为 <seriesId>__<paperId>__series.json）；
 * - 旁边写 <name>.meta.json 作为“原始生成记录”：模型、prompt 版本、温度、材料信息、
 *   尝试次数、token 用量、原始生成时间、材料来源（全文 source/url/fetchedAt）与缓存指纹；
 * - 命中缓存时按元数据里的字段还原 generation（模型、用量、generatedAt、material* 全部保留），
 *   并标记 cached:true / cachedAt / cacheKey / cacheAttempts；原始 .meta.json 不被改写；
 * - 缓存指纹由 promptVersion、模型、温度、模式、期号日期、材料全文哈希等共同决定：
 *   任何一项变化都会自动失效并重新生成；
 * - 缺少 .meta.json、元数据不合法或指纹不一致的缓存一律视为未命中（重新生成并覆盖），
 *   不拿来历不明的缓存冒充当前结果。
 */

export const DEFAULT_READING_CACHE_DIR = 'content/llm-cache';

function sha256(value) {
  return crypto.createHash('sha256').update(String(value ?? '')).digest('hex');
}

export function sanitizeSegment(value) {
  return (
    String(value || 'paper')
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 120) || 'paper'
  );
}

export function normalizeCacheDir(dir) {
  return String(dir || DEFAULT_READING_CACHE_DIR)
    .replace(/\\/g, '/')
    .replace(/\/+$/, '') || DEFAULT_READING_CACHE_DIR;
}

/** 阅读稿缓存文件相对路径：content/llm-cache/<paperId>__single.json 等 */
export function readingCacheRelPath({ dir = DEFAULT_READING_CACHE_DIR, paperId, mode, seriesId = null }) {
  const base =
    mode === 'series' || seriesId
      ? `${sanitizeSegment(seriesId)}__${sanitizeSegment(paperId)}__series`
      : `${sanitizeSegment(paperId)}__${sanitizeSegment(mode)}`;
  return path.posix.join(normalizeCacheDir(dir), `${base}.json`);
}

/** 缓存元数据文件路径：<name>.json → <name>.meta.json */
export function readingCacheMetaPath(relPath) {
  return String(relPath || '').replace(/\.json$/i, '.meta.json');
}

/** 缓存指纹：模型、prompt 版本、温度、输出上限、模式、期号、论文 id 与材料全文任意一项变化都会失配 */
export function computeReadingCacheKey({
  mode,
  paperId,
  seriesId = null,
  issueDate,
  readerId = null,
  model,
  promptVersion,
  temperature,
  maxOutputTokens,
  materialText = '',
}) {
  const material = String(materialText ?? '');
  return sha256(
    JSON.stringify({
      schema: 'reading-cache-key-v1',
      mode,
      paperId,
      seriesId: seriesId || null,
      issueDate,
      readerId,
      model,
      promptVersion,
      temperature,
      maxOutputTokens,
      materialHash: sha256(material),
      materialChars: material.length,
    }),
  );
}

function isReadingLike(value, { paperId, mode, seriesId }) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  if (value.paperId !== paperId || value.mode !== mode) return false;
  if ((value.seriesId || null) !== (seriesId || null)) return false;
  if (!Array.isArray(value.sections) || value.sections.length === 0) return false;
  if (typeof value.deck !== 'string' || !value.deck.trim()) return false;
  return true;
}

function isValidMeta(meta) {
  if (!meta || typeof meta !== 'object' || Array.isArray(meta)) return false;
  if (meta.schemaVersion !== 1) return false;
  if (typeof meta.model !== 'string' || !meta.model.trim()) return false;
  if (typeof meta.promptVersion !== 'string' || !meta.promptVersion.trim()) return false;
  if (typeof meta.cacheKey !== 'string' || !meta.cacheKey.trim()) return false;
  return true;
}

/**
 * 读取并校验缓存。
 * @returns {{ok:true, reading:object, meta:object} | {ok:false, reason:string, meta?:object}}
 * reason: missing_root / missing_meta / invalid_meta / stale / missing_payload / invalid_payload
 */
export async function readReadingCache({ root, relPath, expectedKey, paperId, mode, seriesId = null }) {
  if (!root) return { ok: false, reason: 'missing_root' };
  let meta;
  try {
    const raw = await fs.readFile(path.join(root, readingCacheMetaPath(relPath)), 'utf8');
    meta = JSON.parse(raw);
  } catch (error) {
    return { ok: false, reason: error?.code === 'ENOENT' ? 'missing_meta' : 'invalid_meta' };
  }
  if (!isValidMeta(meta)) return { ok: false, reason: 'invalid_meta' };
  if (meta.cacheKey !== expectedKey) return { ok: false, reason: 'stale', meta };

  let reading;
  try {
    reading = JSON.parse(await fs.readFile(path.join(root, relPath), 'utf8'));
  } catch (error) {
    return { ok: false, reason: error?.code === 'ENOENT' ? 'missing_payload' : 'invalid_payload', meta };
  }
  if (!isReadingLike(reading, { paperId, mode, seriesId })) {
    return { ok: false, reason: 'invalid_payload', meta };
  }
  return { ok: true, reading, meta };
}

/**
 * 命中缓存：返回阅读稿副本，generation 保留原始模型 / prompt / 用量 / 时间 / 材料信息，
 * 并追加 cached、cachedAt、cacheKey、cacheSavedPath 与 cacheAttempts 说明。
 */
export function applyReadingCacheHit(reading, meta, { relPath = null, cachedAt = new Date().toISOString() } = {}) {
  const originGeneration = reading?.generation && typeof reading.generation === 'object' ? reading.generation : {};
  const generation = {
    readerKind: 'llm',
    model: meta.model,
    promptVersion: meta.promptVersion,
    attempts: meta.attempts,
    materialKind: meta.materialKind,
    materialSource: meta.materialSource,
    materialChars: meta.materialChars,
    materialTruncated: meta.materialTruncated,
    usage: meta.usage ? { ...meta.usage } : { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
    generatedAt: meta.generatedAt,
    ...originGeneration,
    cached: true,
    cachedAt,
    cacheKey: meta.cacheKey,
    ...(relPath ? { cacheSavedPath: relPath } : {}),
    cacheAttempts: [
      {
        kind: 'cache',
        url: relPath,
        status: 'success',
        message: `复用已保存的 LLM 阅读稿（原始来源：模型 ${meta.model} / ${meta.promptVersion}，生成于 ${meta.generatedAt}）`,
      },
    ],
  };
  if (meta.materialOrigin) generation.materialOrigin = meta.materialOrigin;
  return { ...reading, generation };
}

/** 从论文对象提取材料来源信息（全文 source/url/fetchedAt 等），写入缓存元数据备查 */
export function materialOriginOf(paper) {
  const ft = paper?.fulltext;
  if (!ft || typeof ft !== 'object') return null;
  const origin = {};
  if (typeof ft.source === 'string' && ft.source) origin.source = ft.source;
  if (typeof ft.url === 'string' && ft.url) origin.url = ft.url;
  if (Number.isFinite(ft.pages)) origin.pages = ft.pages;
  if (typeof ft.fetchedAt === 'string' && ft.fetchedAt) origin.fetchedAt = ft.fetchedAt;
  if (ft.cached === true) origin.cached = true;
  if (typeof paper.fullTextPath === 'string' && paper.fullTextPath) origin.path = paper.fullTextPath;
  return Object.keys(origin).length > 0 ? origin : null;
}

/** 写入阅读稿与元数据；写失败不影响阅读稿返回（下次会视为未命中重新生成） */
export async function writeReadingCache({ root, relPath, reading, meta }) {
  if (!root) return false;
  try {
    const payloadAbs = path.join(root, relPath);
    const metaAbs = path.join(root, readingCacheMetaPath(relPath));
    await fs.mkdir(path.dirname(payloadAbs), { recursive: true });
    await fs.writeFile(payloadAbs, `${JSON.stringify(reading, null, 2)}\n`, 'utf8');
    await fs.writeFile(
      metaAbs,
      `${JSON.stringify({ schemaVersion: 1, ...meta, savedPath: relPath }, null, 2)}\n`,
      'utf8',
    );
    return true;
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------------ */
/* 串讲综合缓存：content/llm-cache/<seriesId>__synthesis.json + .meta.json */
/* ------------------------------------------------------------------ */

export function seriesSynthesisCacheRelPath({ dir = DEFAULT_READING_CACHE_DIR, seriesId }) {
  return path.posix.join(normalizeCacheDir(dir), `${sanitizeSegment(seriesId)}__synthesis.json`);
}

/** 串讲综合指纹：期号、模型、prompt 版本、温度、各篇材料与单篇阅读稿内容任一变化都会失配 */
export function computeSeriesSynthesisCacheKey({
  seriesId,
  issueDate,
  readerId = null,
  model,
  promptVersion,
  temperature,
  maxOutputTokens,
  papers = [],
}) {
  return sha256(
    JSON.stringify({
      schema: 'series-synthesis-cache-key-v1',
      seriesId,
      issueDate,
      readerId,
      model,
      promptVersion,
      temperature,
      maxOutputTokens,
      papers: papers.map((paper) => {
        const material = String(paper.materialText ?? '');
        const reading = String(paper.readingText ?? '');
        return {
          paperId: paper.paperId,
          materialChars: material.length,
          materialHash: sha256(material),
          readingHash: sha256(reading),
        };
      }),
    }),
  );
}

function isSeriesSynthesisLike(value, { seriesId, paperIds = [] }) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  if (value.seriesId !== seriesId) return false;
  if (!Array.isArray(value.paperIds) || value.paperIds.length !== paperIds.length) return false;
  if (!paperIds.every((id) => value.paperIds.includes(id))) return false;
  if (typeof value.title !== 'string' || !value.title.trim()) return false;
  if (typeof value.sharedProblem !== 'string' || !value.sharedProblem.trim()) return false;
  if (!Array.isArray(value.comparisonRows) || value.comparisonRows.length === 0) return false;
  if (!Array.isArray(value.synthesis) || value.synthesis.length === 0) return false;
  if (!value.evidenceBoundary || typeof value.evidenceBoundary !== 'object') return false;
  return true;
}

/**
 * 读取并校验串讲综合缓存。
 * @returns {{ok:true, payload:object, meta:object} | {ok:false, reason:string, meta?:object}}
 */
export async function readSeriesSynthesisCache({ root, relPath, expectedKey, seriesId, paperIds = [] }) {
  if (!root) return { ok: false, reason: 'missing_root' };
  let meta;
  try {
    const raw = await fs.readFile(path.join(root, readingCacheMetaPath(relPath)), 'utf8');
    meta = JSON.parse(raw);
  } catch (error) {
    return { ok: false, reason: error?.code === 'ENOENT' ? 'missing_meta' : 'invalid_meta' };
  }
  if (!isValidMeta(meta)) return { ok: false, reason: 'invalid_meta' };
  if (meta.seriesId !== seriesId) return { ok: false, reason: 'invalid_meta' };
  if (meta.cacheKey !== expectedKey) return { ok: false, reason: 'stale', meta };

  let payload;
  try {
    payload = JSON.parse(await fs.readFile(path.join(root, relPath), 'utf8'));
  } catch (error) {
    return { ok: false, reason: error?.code === 'ENOENT' ? 'missing_payload' : 'invalid_payload', meta };
  }
  if (!isSeriesSynthesisLike(payload, { seriesId, paperIds })) {
    return { ok: false, reason: 'invalid_payload', meta };
  }
  return { ok: true, payload, meta };
}

/** 命中串讲综合缓存：保留原始模型 / prompt / 用量 / 生成时间，并标记 cached 与缓存来源 */
export function applySeriesSynthesisCacheHit(payload, meta, { relPath = null, cachedAt = new Date().toISOString() } = {}) {
  const generation = {
    readerKind: 'llm',
    seriesSynthesis: true,
    model: meta.model,
    promptVersion: meta.promptVersion,
    attempts: meta.attempts,
    usage: meta.usage ? { ...meta.usage } : { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
    generatedAt: meta.generatedAt,
    cached: true,
    cachedAt,
    cacheKey: meta.cacheKey,
    ...(relPath ? { cacheSavedPath: relPath } : {}),
    cacheAttempts: [
      {
        kind: 'cache',
        url: relPath,
        status: 'success',
        message: `复用已保存的串讲综合（原始来源：模型 ${meta.model} / ${meta.promptVersion}，生成于 ${meta.generatedAt}）`,
      },
    ],
  };
  return { ...payload, generation };
}

export async function writeSeriesSynthesisCache({ root, relPath, payload, meta }) {
  if (!root) return false;
  try {
    const payloadAbs = path.join(root, relPath);
    const metaAbs = path.join(root, readingCacheMetaPath(relPath));
    await fs.mkdir(path.dirname(payloadAbs), { recursive: true });
    await fs.writeFile(payloadAbs, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    await fs.writeFile(
      metaAbs,
      `${JSON.stringify({ schemaVersion: 1, ...meta, savedPath: relPath }, null, 2)}\n`,
      'utf8',
    );
    return true;
  } catch {
    return false;
  }
}
