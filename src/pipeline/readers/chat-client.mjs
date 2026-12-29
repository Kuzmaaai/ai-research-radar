import { ReaderConfigError, ReaderError } from './contract.mjs';
import { DEFAULT_READING_CACHE_DIR, normalizeCacheDir } from './reading-cache.mjs';

const DEFAULT_BASE_URL = 'https://api.openai.com/v1';
const DEFAULT_OPTIONS = {
  temperature: 0.2,
  maxOutputTokens: 4096,
  timeoutMs: 120000,
  maxRetries: 2,
  maxRepairAttempts: 3,
  jsonMode: true,
  strictGrounding: true,
  minMaterialChars: 200,
  maxMaterialChars: 150000,
  allowNoKey: false,
  retryBaseDelayMs: 600,
};

function firstNonEmpty(...values) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim().length > 0) return value.trim();
  }
  return '';
}

function parseNumber(value, fallback, { min = -Infinity, max = Infinity, integer = false } = {}) {
  if (value === undefined || value === null || value === '') return fallback;
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  const clamped = Math.min(max, Math.max(min, num));
  return integer ? Math.round(clamped) : clamped;
}

function parseBool(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(normalized)) return true;
  if (['0', 'false', 'no', 'off'].includes(normalized)) return false;
  return fallback;
}

/**
 * 解析 LLM 请求附加字段（如网关专属的 reasoning_effort / thinking 开关）。
 * 必须是 JSON 对象；留空表示不附加。
 */
function parseExtraBody(raw) {
  if (raw === undefined || raw === null || raw === '') return null;
  let value = raw;
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw);
    } catch {
      throw new ReaderConfigError('LLM_EXTRA_BODY 不是合法 JSON：应为 {...} 形式的请求附加参数，例如 {"reasoning_effort":"none"}。');
    }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ReaderConfigError('LLM_EXTRA_BODY 必须是 JSON 对象（不能是数组或标量）。');
  }
  return value;
}

/** 把 baseUrl 归一化为 chat/completions 端点 */
export function chatEndpoint(baseUrl) {
  const trimmed = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (/\/chat\/completions$/i.test(trimmed)) return trimmed;
  return `${trimmed}/chat/completions`;
}

/**
 * 解析 LLM 阅读器配置：环境变量优先，其次 config.runtime.readerOptions，最后默认值。
 * 缺少必要配置时抛出带操作指引的 ReaderConfigError。
 */
export function resolveLlmConfig({ config = null, env = process.env, overrides = {} } = {}) {
  const options = { ...(config?.runtime?.readerOptions || {}), ...overrides };

  const baseUrl = firstNonEmpty(env.LLM_BASE_URL, options.baseUrl, DEFAULT_BASE_URL);
  try {
    const parsed = new URL(baseUrl);
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('protocol');
  } catch {
    throw new ReaderConfigError(`LLM_BASE_URL 非法：${baseUrl}（应为 http(s):// 开头的 OpenAI 兼容接口地址，例如 https://api.openai.com/v1）。`);
  }

  const model = firstNonEmpty(env.LLM_MODEL, options.model);
  if (!model) {
    throw new ReaderConfigError(
      '未配置 LLM 模型：请设置环境变量 LLM_MODEL（例如 deepseek-chat、qwen-plus、gpt-4o-mini），或在 config/config.json 的 runtime.readerOptions.model 中配置。',
    );
  }

  const apiKey = firstNonEmpty(env.LLM_API_KEY, options.apiKey);
  const allowNoKey = parseBool(env.LLM_ALLOW_NO_KEY ?? options.allowNoKey, DEFAULT_OPTIONS.allowNoKey);
  if (!apiKey && !allowNoKey) {
    throw new ReaderConfigError(
      '未配置 LLM 密钥：请设置环境变量 LLM_API_KEY；若使用本地免鉴权的 OpenAI 兼容服务（如 Ollama / vLLM），请同时设置 LLM_ALLOW_NO_KEY=1。',
    );
  }

  return {
    baseUrl,
    endpoint: chatEndpoint(baseUrl),
    apiKey,
    allowNoKey,
    model,
    temperature: parseNumber(env.LLM_TEMPERATURE ?? options.temperature, DEFAULT_OPTIONS.temperature, { min: 0, max: 2 }),
    maxOutputTokens: parseNumber(env.LLM_MAX_TOKENS ?? options.maxOutputTokens, DEFAULT_OPTIONS.maxOutputTokens, { min: 256, max: 65536, integer: true }),
    timeoutMs: parseNumber(env.LLM_TIMEOUT_MS ?? options.timeoutMs, DEFAULT_OPTIONS.timeoutMs, { min: 1000, max: 600000, integer: true }),
    maxRetries: parseNumber(env.LLM_MAX_RETRIES ?? options.maxRetries, DEFAULT_OPTIONS.maxRetries, { min: 0, max: 6, integer: true }),
    maxRepairAttempts: parseNumber(env.LLM_MAX_REPAIRS ?? options.maxRepairAttempts, DEFAULT_OPTIONS.maxRepairAttempts, { min: 0, max: 5, integer: true }),
    jsonMode: parseBool(env.LLM_JSON_MODE ?? options.jsonMode, DEFAULT_OPTIONS.jsonMode),
    strictGrounding: parseBool(env.LLM_STRICT_GROUNDING ?? options.strictGrounding, DEFAULT_OPTIONS.strictGrounding),
    minMaterialChars: parseNumber(env.LLM_MIN_MATERIAL_CHARS ?? options.minMaterialChars, DEFAULT_OPTIONS.minMaterialChars, { min: 0, max: 200000, integer: true }),
    maxMaterialChars: parseNumber(env.LLM_MAX_MATERIAL_CHARS ?? options.maxMaterialChars, DEFAULT_OPTIONS.maxMaterialChars, { min: 1000, max: 1000000, integer: true }),
    retryBaseDelayMs: parseNumber(env.LLM_RETRY_BASE_DELAY_MS ?? options.retryBaseDelayMs, DEFAULT_OPTIONS.retryBaseDelayMs, { min: 0, max: 30000, integer: true }),
    cache: parseBool(env.LLM_CACHE ?? options.cache, true),
    cacheDir: normalizeCacheDir(firstNonEmpty(env.LLM_CACHE_DIR, options.cacheDir) || DEFAULT_READING_CACHE_DIR),
    cacheForce: parseBool(env.LLM_CACHE_FORCE ?? options.cacheForce, false),
    extraBody: parseExtraBody(env.LLM_EXTRA_BODY ?? options.extraBody),
  };
}

const RETRYABLE_STATUS = new Set([408, 409, 425, 429, 500, 502, 503, 504, 520, 522, 524]);

function extractContent(message) {
  const content = message?.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === 'string' ? part : part?.text || part?.content || ''))
      .join('');
  }
  return '';
}

function parseRetryAfter(headerValue, fallbackMs) {
  if (!headerValue) return fallbackMs;
  const seconds = Number(headerValue);
  if (Number.isFinite(seconds) && seconds >= 0) return Math.min(30000, seconds * 1000);
  const date = Date.parse(headerValue);
  if (!Number.isNaN(date)) return Math.min(30000, Math.max(0, date - Date.now()));
  return fallbackMs;
}

/**
 * 最小 OpenAI 兼容 Chat Completions 客户端（零依赖，使用全局 fetch）。
 * 负责：超时、429/5xx 退避重试、response_format 兼容回退、清晰的中文错误信息。
 */
export class ChatClient {
  constructor({
    endpoint,
    apiKey = '',
    model,
    temperature = 0.2,
    maxOutputTokens = 4096,
    timeoutMs = 120000,
    maxRetries = 2,
    retryBaseDelayMs = 600,
    jsonMode = true,
    extraBody = null,
    fetchImpl = globalThis.fetch,
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  }) {
    this.endpoint = endpoint;
    this.apiKey = apiKey;
    this.model = model;
    this.temperature = temperature;
    this.maxOutputTokens = maxOutputTokens;
    this.timeoutMs = timeoutMs;
    this.maxRetries = maxRetries;
    this.retryBaseDelayMs = retryBaseDelayMs;
    this.jsonMode = jsonMode;
    this.extraBody = extraBody && typeof extraBody === 'object' && !Array.isArray(extraBody) ? extraBody : null;
    this.fetchImpl = fetchImpl;
    this.sleep = sleep;
  }

  headers() {
    const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
    if (this.apiKey) headers.Authorization = `Bearer ${this.apiKey}`;
    return headers;
  }

  async complete(messages) {
    let useJsonMode = this.jsonMode;
    let attempt = 0;
    let lastErrorMessage = '';

    for (;;) {
      attempt += 1;
      const body = {
        ...(this.extraBody || {}),
        model: this.model,
        messages,
        temperature: this.temperature,
        max_tokens: this.maxOutputTokens,
        stream: false,
      };
      if (useJsonMode) body.response_format = { type: 'json_object' };

      let response;
      let rawText = '';
      try {
        response = await this.fetchImpl(this.endpoint, {
          method: 'POST',
          headers: this.headers(),
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(this.timeoutMs),
        });
        rawText = await response.text();
      } catch (error) {
        const isTimeout = error?.name === 'TimeoutError' || error?.name === 'AbortError';
        lastErrorMessage = isTimeout
          ? `LLM 请求超时（${this.timeoutMs}ms，模型 ${this.model}）`
          : `LLM 网络请求失败（${this.endpoint}）：${error?.cause?.code || error?.message || error}`;
        if (attempt <= this.maxRetries) {
          await this.sleep(this.backoff(attempt));
          continue;
        }
        throw new ReaderError(`${lastErrorMessage}${this.retrySuffix(attempt)}`, { code: isTimeout ? 'LLM_TIMEOUT' : 'LLM_NETWORK' });
      }

      if (!response.ok) {
        const excerpt = rawText.replace(/\s+/g, ' ').trim().slice(0, 240);
        if (response.status === 400 && useJsonMode && /response_format|json_object/i.test(rawText)) {
          // 部分 OpenAI 兼容服务不支持 response_format，去掉后重试一次（不计入重试次数）
          useJsonMode = false;
          attempt -= 1;
          continue;
        }
        if (response.status === 401 || response.status === 403) {
          throw new ReaderError(
            `LLM 鉴权失败（HTTP ${response.status}）：请检查 LLM_API_KEY 是否有效、是否有该模型权限。服务端返回：${excerpt}`,
            { code: 'LLM_AUTH', status: response.status },
          );
        }
        if (response.status === 404) {
          throw new ReaderError(
            `LLM 接口不存在（HTTP 404）：请检查 LLM_BASE_URL（当前 ${this.endpoint}）与 LLM_MODEL（${this.model}）。服务端返回：${excerpt}`,
            { code: 'LLM_NOT_FOUND', status: response.status },
          );
        }
        lastErrorMessage = `LLM 请求失败（HTTP ${response.status}）：${excerpt}`;
        if (RETRYABLE_STATUS.has(response.status) && attempt <= this.maxRetries) {
          const retryAfter = parseRetryAfter(response.headers.get('retry-after'), this.backoff(attempt));
          await this.sleep(retryAfter);
          continue;
        }
        throw new ReaderError(`${lastErrorMessage}${this.retrySuffix(attempt)}`, { code: 'LLM_HTTP', status: response.status });
      }

      let payload;
      try {
        payload = JSON.parse(rawText);
      } catch {
        throw new ReaderError(`LLM 响应不是 JSON（${this.endpoint} 返回了非预期内容）：${rawText.slice(0, 200)}`, { code: 'LLM_BAD_RESPONSE' });
      }
      const choice = payload?.choices?.[0];
      const content = extractContent(choice?.message);
      if (!content || !content.trim()) {
        throw new ReaderError(`LLM 返回了空内容（模型 ${this.model}，finish_reason=${choice?.finish_reason || 'unknown'}）。`, { code: 'LLM_EMPTY_RESPONSE' });
      }
      return {
        content,
        finishReason: choice?.finish_reason || null,
        model: payload?.model || this.model,
        usage: payload?.usage || null,
        attempts: attempt,
      };
    }
  }

  backoff(attempt) {
    return Math.min(8000, this.retryBaseDelayMs * 2 ** Math.max(0, attempt - 1));
  }

  retrySuffix(attempt) {
    return attempt > 1 ? `（已尝试 ${attempt} 次）` : '';
  }
}

/**
 * 从模型输出中提取 JSON 对象：支持纯 JSON、```json 代码块、前后夹杂说明文字三种情况。
 */
export function extractJsonObject(text) {
  const source = String(text ?? '').trim();
  if (!source) throw new Error('模型返回为空');

  const tryParse = (candidate) => {
    const value = JSON.parse(candidate);
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('JSON 顶层必须是对象');
    return value;
  };

  try {
    return tryParse(source);
  } catch {
    // 继续尝试其余形态
  }

  const fence = /```(?:json|JSON)?\s*([\s\S]*?)```/.exec(source);
  if (fence) {
    try {
      return tryParse(fence[1].trim());
    } catch {
      // 继续尝试括号扫描
    }
  }

  const start = source.indexOf('{');
  if (start >= 0) {
    let depth = 0;
    let inString = false;
    let escaped = false;
    for (let i = start; i < source.length; i += 1) {
      const ch = source[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === '{') depth += 1;
      else if (ch === '}') {
        depth -= 1;
        if (depth === 0) {
          try {
            return tryParse(source.slice(start, i + 1));
          } catch {
            break;
          }
        }
      }
    }
  }
  throw new Error('输出不是合法 JSON 对象');
}
