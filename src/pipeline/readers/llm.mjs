import { READING_MODES } from '../../lib/schema.mjs';
import { checkReading } from '../validate.mjs';
import {
  PaperReader,
  ReaderMaterialError,
  ReaderOutputError,
} from './contract.mjs';
import {
  buildReading,
  checkProtocolDepth,
  groundingErrors,
  sectionIds,
} from './protocol.mjs';
import { isReadableMaterial, materialStatusLabel, paperMaterial } from './material.mjs';
import { buildRepairMessage, buildSystemPrompt, buildUserPrompt, PROMPT_VERSION } from './prompts.mjs';
import {
  buildSeriesSynthesisMessages,
  buildSeriesSynthesisRepairMessage,
  SERIES_SYNTHESIS_PROMPT_VERSION,
  validateSeriesSynthesis,
} from './series-synthesis.mjs';
import { ChatClient, extractJsonObject, resolveLlmConfig } from './chat-client.mjs';
import {
  applyReadingCacheHit,
  applySeriesSynthesisCacheHit,
  computeReadingCacheKey,
  computeSeriesSynthesisCacheKey,
  materialOriginOf,
  readReadingCache,
  readSeriesSynthesisCache,
  readingCacheRelPath,
  seriesSynthesisCacheRelPath,
  writeReadingCache,
  writeSeriesSynthesisCache,
} from './reading-cache.mjs';

function accumulateUsage(total, usage) {
  if (!usage || typeof usage !== 'object') return;
  for (const key of ['prompt_tokens', 'completion_tokens', 'total_tokens']) {
    const value = Number(usage[key]);
    if (Number.isFinite(value)) total[key] += value;
  }
}

/** 串讲综合缓存键里的阅读稿部分：去掉 generation 运行时字段（cached/attempts/generatedAt 等），
 * 否则同一份单篇阅读稿在复跑命中缓存后指纹会变化，导致串讲综合缓存永远无法复用。 */
function readingContentForCacheKey(reading) {
  if (!reading || typeof reading !== 'object') return JSON.stringify(reading ?? null);
  const { generation: _generation, ...content } = reading;
  return JSON.stringify(content);
}

/** 写入 .meta.json 的原始生成记录（不含 cached 标记；命中缓存时不改写） */
function buildCacheMeta({ paper, mode, seriesId, issueDate, reader, material, reading, cacheKey }) {
  const generation = reading.generation || {};
  const materialOrigin = materialOriginOf(paper);
  return {
    paperId: paper.id,
    mode,
    seriesId: seriesId || null,
    issueDate,
    readerId: reader.id,
    readerKind: 'llm',
    model: reader.model,
    promptVersion: PROMPT_VERSION,
    temperature: reader.settings.temperature,
    maxOutputTokens: reader.settings.maxOutputTokens,
    cacheKey,
    materialKind: generation.materialKind ?? material.kind,
    materialSource: generation.materialSource ?? material.source,
    materialChars: generation.materialChars ?? material.chars,
    materialTruncated: Boolean(generation.materialTruncated ?? material.truncated),
    ...(materialOrigin ? { materialOrigin } : {}),
    attempts: generation.attempts ?? 0,
    usage: generation.usage ? { ...generation.usage } : null,
    generatedAt: generation.generatedAt || reading.generatedAt || new Date().toISOString(),
  };
}

/**
 * 真实论文阅读器：调用 OpenAI 兼容的 Chat Completions 接口，把论文材料写成符合阅读协议的三种模式阅读稿。
 *
 * 关键约束：
 * - 章节骨架（id/标题/八项底线 floor）由代码固定，模型只填内容块，结构不会缺底线；
 * - 产出先经过 checkReading（结构/底线/消融状态/证据引用）+ checkProtocolDepth（步骤/例子/总结列表）
 *   + groundingErrors（evidence.quote 必须逐字出现在材料中）三重校验；
 * - 校验不通过时把错误列表发回模型修复，最多 LLM_MAX_REPAIRS 轮；仍不通过则抛 ReaderOutputError，
 *   由流水线把该论文保留为“生成失败”的未完成候选，不发布半成品。
 */
export class LlmReader extends PaperReader {
  constructor({ config = null, env = process.env, root = null, overrides = {}, client = null, id = null } = {}) {
    const settings = resolveLlmConfig({ config, env, overrides });
    super({ id: id || `llm:${settings.model}`, kind: 'llm' });
    this.settings = settings;
    this.model = settings.model;
    this.root = root;
    this.client =
      client ||
      new ChatClient({
        endpoint: settings.endpoint,
        apiKey: settings.apiKey,
        model: settings.model,
        temperature: settings.temperature,
        maxOutputTokens: settings.maxOutputTokens,
        timeoutMs: settings.timeoutMs,
        maxRetries: settings.maxRetries,
        retryBaseDelayMs: settings.retryBaseDelayMs,
        jsonMode: settings.jsonMode,
        extraBody: settings.extraBody,
      });
  }

  describe() {
    return {
      id: this.id,
      kind: 'llm',
      model: this.settings.model,
      endpoint: this.settings.endpoint,
      temperature: this.settings.temperature,
      maxOutputTokens: this.settings.maxOutputTokens,
      maxRetries: this.settings.maxRetries,
      maxRepairAttempts: this.settings.maxRepairAttempts,
      strictGrounding: this.settings.strictGrounding,
      promptVersion: PROMPT_VERSION,
      cache: this.settings.cache,
      cacheDir: this.settings.cacheDir,
    };
  }

  async loadMaterial(paper) {
    return paperMaterial(paper, {
      root: this.root,
      minChars: this.settings.minMaterialChars,
      maxChars: this.settings.maxMaterialChars,
    });
  }

  async canRead(paper) {
    const material = await this.loadMaterial(paper);
    return isReadableMaterial(material, paper, this.settings.minMaterialChars);
  }

  composeReading({ paper, mode, seriesId, issueDate, parsed, material, attempts, usage }) {
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('顶层必须是 JSON 对象');
    }
    const sectionsRaw = parsed.sections;
    if (!sectionsRaw || typeof sectionsRaw !== 'object' || Array.isArray(sectionsRaw)) {
      throw new Error('sections 必须是对象（键为章节 id，值为内容块数组）');
    }
    const allowed = sectionIds(mode);
    const problems = [];
    for (const id of allowed) {
      if (!Array.isArray(sectionsRaw[id])) problems.push(`sections.${id} 缺失或不是数组`);
    }
    const extras = Object.keys(sectionsRaw).filter((key) => !allowed.includes(key));
    if (extras.length > 0) problems.push(`sections 含未知章节 id：${extras.join('、')}`);
    if (typeof parsed.deck !== 'string' || !parsed.deck.trim()) problems.push('deck 必须是非空字符串');
    if (!Array.isArray(parsed.evidence)) problems.push('evidence 必须是数组');
    if (!Array.isArray(parsed.limits)) problems.push('limits 必须是字符串数组');
    if (!Array.isArray(parsed.suggestedValidation)) problems.push('suggestedValidation 必须是字符串数组');
    if (problems.length > 0) throw new Error(problems.join('；'));

    const generation = {
      readerKind: 'llm',
      model: this.settings.model,
      promptVersion: PROMPT_VERSION,
      attempts,
      materialKind: material.kind,
      materialSource: material.source,
      materialChars: material.chars,
      materialTruncated: material.truncated,
      usage: { ...usage },
      generatedAt: new Date().toISOString(),
    };

    return buildReading({
      paper,
      mode,
      seriesId,
      issueDate,
      readerId: this.id,
      deck: parsed.deck,
      sectionBlocks: sectionsRaw,
      evidence: parsed.evidence,
      limits: parsed.limits,
      suggestedValidation: parsed.suggestedValidation,
      generation,
    });
  }

  validateReading(reading, { paperId, mode, seriesId, material }) {
    const errors = [
      ...checkReading(reading, { paperId, mode, seriesId: mode === 'series' ? seriesId : null }),
      ...checkProtocolDepth(reading, mode),
    ];
    if (this.settings.strictGrounding) errors.push(...groundingErrors(reading, material.text));
    return errors;
  }

  async read({ paper, mode, issueDate, seriesId = null, force = false }) {
    if (!Object.hasOwn(READING_MODES, mode)) throw new Error(`未知阅读模式：${mode}`);
    if (!paper?.id) throw new Error('阅读器需要 paper.id');

    const material = await this.loadMaterial(paper);
    if (!isReadableMaterial(material, paper, this.settings.minMaterialChars)) {
      throw new ReaderMaterialError(
        `论文 ${paper.id} 只有「${materialStatusLabel(material)}」，不足以生成正式解读（需要全文文本或 fixture 种子材料，且不少于 ${this.settings.minMaterialChars} 字符）。`,
        { materialKind: material.kind },
      );
    }

    // 阅读稿缓存：未提供 root（例如直接 new LlmReader 的单元测试）时不启用，避免写到不确定的目录
    const cacheEnabled = Boolean(this.settings.cache && this.root);
    const cacheForce = Boolean(force || this.settings.cacheForce);
    const cacheRelPath = readingCacheRelPath({ dir: this.settings.cacheDir, paperId: paper.id, mode, seriesId });
    const cacheKey = computeReadingCacheKey({
      mode,
      paperId: paper.id,
      seriesId,
      issueDate,
      readerId: this.id,
      model: this.settings.model,
      promptVersion: PROMPT_VERSION,
      temperature: this.settings.temperature,
      maxOutputTokens: this.settings.maxOutputTokens,
      materialText: material.text,
    });

    if (cacheEnabled && !cacheForce) {
      const hit = await readReadingCache({
        root: this.root,
        relPath: cacheRelPath,
        expectedKey: cacheKey,
        paperId: paper.id,
        mode,
        seriesId,
      });
      if (hit.ok) {
        const cachedReading = applyReadingCacheHit(hit.reading, hit.meta, { relPath: cacheRelPath });
        // 再走一遍协议校验：缓存损坏或与当前协议不符时不采用，照常重新生成
        const cacheErrors = this.validateReading(cachedReading, { paperId: paper.id, mode, seriesId, material });
        if (cacheErrors.length === 0) return cachedReading;
      }
    }

    const messages = [
      { role: 'system', content: buildSystemPrompt() },
      { role: 'user', content: buildUserPrompt({ paper, mode, seriesId, issueDate, material }) },
    ];

    const maxRounds = this.settings.maxRepairAttempts + 1;
    const usage = { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 };
    let attempts = 0;
    let lastContent = '';
    let lastErrors = [];

    for (let round = 0; round < maxRounds; round += 1) {
      const conversation =
        round === 0
          ? messages
          : [
              ...messages,
              { role: 'assistant', content: lastContent },
              { role: 'user', content: buildRepairMessage(lastErrors) },
            ];

      const response = await this.client.complete(conversation);
      attempts += 1;
      accumulateUsage(usage, response.usage);
      lastContent = response.content;

      let parsed;
      try {
        parsed = extractJsonObject(response.content);
      } catch (error) {
        const truncated = response.finishReason === 'length' ? '（输出可能因长度上限被截断，finish_reason=length）' : '';
        const detail = error.message && error.message !== '输出不是合法 JSON 对象' ? `：${error.message}` : '';
        lastErrors = [`输出不是合法 JSON 对象${detail}${truncated}`];
        continue;
      }

      let reading;
      try {
        reading = this.composeReading({
          paper,
          mode,
          seriesId,
          issueDate,
          parsed,
          material,
          attempts,
          usage,
        });
      } catch (error) {
        lastErrors = [`输出结构不符合协议：${error.message}`];
        continue;
      }

      const errors = this.validateReading(reading, { paperId: paper.id, mode, seriesId, material });
      if (errors.length === 0) {
        if (cacheEnabled) {
          await writeReadingCache({
            root: this.root,
            relPath: cacheRelPath,
            reading,
            meta: buildCacheMeta({ paper, mode, seriesId, issueDate, reader: this, material, reading, cacheKey }),
          });
        }
        return reading;
      }
      lastErrors = errors;
    }

    const summary = lastErrors.slice(0, 4).join('；');
    const more = lastErrors.length > 4 ? ` 等 ${lastErrors.length} 项` : '';
    throw new ReaderOutputError(
      `论文 ${paper.id} 的 ${mode} 阅读稿在 ${attempts} 次尝试后仍未通过协议校验：${summary}${more}`,
      { errors: lastErrors, attempts, mode },
    );
  }

  /**
   * 同方向串讲综合：依据同一主方向下各篇论文的单篇阅读稿与材料，生成 sharedProblem、
   * comparisonRows、synthesis、chooseGuide、openQuestions 与 evidenceBoundary。
   *
   * - 校验与修复循环同 read()：结构/覆盖率/数字核对/禁止排名表述，修复耗尽抛 ReaderOutputError；
   * - evidenceBoundary 由校验器固定（不排统一榜、无逐条证据不画继承箭头），模型无法改写；
   * - 结果带缓存（<seriesId>__synthesis.json + .meta.json），指纹覆盖各篇材料与单篇阅读稿哈希。
   */
  async synthesizeSeries({
    seriesId,
    issueDate,
    directionId = '',
    directionName = '',
    papers = [],
    singleReadings = {},
    force = false,
  }) {
    if (!seriesId) throw new Error('synthesizeSeries 需要 seriesId');
    if (!Array.isArray(papers) || papers.length < 2) {
      throw new ReaderMaterialError('synthesizeSeries 至少需要两篇论文才能生成串讲综合');
    }

    const materialsByPaperId = {};
    const readingsByPaperId = {};
    for (const paper of papers) {
      const material = await this.loadMaterial(paper);
      if (!isReadableMaterial(material, paper, this.settings.minMaterialChars)) {
        throw new ReaderMaterialError(
          `论文 ${paper.id} 只有「${materialStatusLabel(material)}」，不足以参与串讲综合（需要全文文本或 fixture 种子材料）。`,
          { materialKind: material.kind },
        );
      }
      materialsByPaperId[paper.id] = material.text;
      const reading = singleReadings?.[paper.id];
      if (!reading) {
        throw new ReaderMaterialError(`论文 ${paper.id} 缺少单篇阅读稿，无法生成串讲综合。`);
      }
      readingsByPaperId[paper.id] = reading;
    }

    const context = {
      seriesId,
      issueDate,
      directionId,
      directionName,
      papers,
      materialsByPaperId,
      readingsByPaperId,
    };
    const paperIds = papers.map((paper) => paper.id);

    const cacheEnabled = Boolean(this.settings.cache && this.root);
    const cacheForce = Boolean(force || this.settings.cacheForce);
    const cacheRelPath = seriesSynthesisCacheRelPath({ dir: this.settings.cacheDir, seriesId });
    const cacheKey = computeSeriesSynthesisCacheKey({
      seriesId,
      issueDate,
      readerId: this.id,
      model: this.settings.model,
      promptVersion: SERIES_SYNTHESIS_PROMPT_VERSION,
      temperature: this.settings.temperature,
      maxOutputTokens: this.settings.maxOutputTokens,
      papers: papers.map((paper) => ({
        paperId: paper.id,
        materialText: materialsByPaperId[paper.id],
        readingText: readingContentForCacheKey(readingsByPaperId[paper.id]),
      })),
    });

    if (cacheEnabled && !cacheForce) {
      const hit = await readSeriesSynthesisCache({
        root: this.root,
        relPath: cacheRelPath,
        expectedKey: cacheKey,
        seriesId,
        paperIds,
      });
      if (hit.ok) {
        // 再走一遍当前校验：缓存损坏、数字不再有材料支撑或与协议不符时不采用，照常重新生成
        const cachedCheck = validateSeriesSynthesis(hit.payload, context);
        if (cachedCheck.errors.length === 0) {
          return applySeriesSynthesisCacheHit(hit.payload, hit.meta, { relPath: cacheRelPath });
        }
      }
    }

    const messages = buildSeriesSynthesisMessages(context);
    const maxRounds = this.settings.maxRepairAttempts + 1;
    const usage = { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 };
    let attempts = 0;
    let lastContent = '';
    let lastErrors = [];

    for (let round = 0; round < maxRounds; round += 1) {
      const conversation =
        round === 0
          ? messages
          : [
              ...messages,
              { role: 'assistant', content: lastContent },
              { role: 'user', content: buildSeriesSynthesisRepairMessage(lastErrors) },
            ];

      const response = await this.client.complete(conversation);
      attempts += 1;
      accumulateUsage(usage, response.usage);
      lastContent = response.content;

      let parsed;
      try {
        parsed = extractJsonObject(response.content);
      } catch (error) {
        const truncated = response.finishReason === 'length' ? '（输出可能因长度上限被截断，finish_reason=length）' : '';
        const detail = error.message && error.message !== '输出不是合法 JSON 对象' ? `：${error.message}` : '';
        lastErrors = [`输出不是合法 JSON 对象${detail}${truncated}`];
        continue;
      }

      const { errors, normalized } = validateSeriesSynthesis(parsed, context);
      if (errors.length > 0) {
        lastErrors = errors;
        continue;
      }

      const generatedAt = new Date().toISOString();
      const generation = {
        readerKind: 'llm',
        seriesSynthesis: true,
        model: this.settings.model,
        promptVersion: SERIES_SYNTHESIS_PROMPT_VERSION,
        attempts,
        usage: { ...usage },
        generatedAt,
      };
      const result = { seriesId, directionId, paperIds, ...normalized, generation };
      if (cacheEnabled) {
        const materialOrigins = {};
        for (const paper of papers) {
          const origin = materialOriginOf(paper);
          if (origin) materialOrigins[paper.id] = origin;
        }
        await writeSeriesSynthesisCache({
          root: this.root,
          relPath: cacheRelPath,
          payload: result,
          meta: {
            seriesId,
            paperIds,
            issueDate,
            directionId,
            readerId: this.id,
            readerKind: 'llm',
            seriesSynthesis: true,
            model: this.settings.model,
            promptVersion: SERIES_SYNTHESIS_PROMPT_VERSION,
            temperature: this.settings.temperature,
            maxOutputTokens: this.settings.maxOutputTokens,
            cacheKey,
            attempts,
            usage: { ...usage },
            generatedAt,
            ...(Object.keys(materialOrigins).length > 0 ? { materialOrigins } : {}),
          },
        });
      }
      return result;
    }

    const summary = lastErrors.slice(0, 4).join('；');
    const more = lastErrors.length > 4 ? ` 等 ${lastErrors.length} 项` : '';
    throw new ReaderOutputError(
      `串讲 ${seriesId} 的综合在 ${attempts} 次尝试后仍未通过校验：${summary}${more}`,
      { errors: lastErrors, attempts, mode: 'series-synthesis' },
    );
  }
}
