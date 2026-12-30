import { setTimeout as delay } from 'node:timers/promises';

/**
 * 采集适配器共用的 HTTP 客户端（零依赖，使用 Node 内置 fetch）。
 * 提供：超时、5xx/429/网络错误退避重试、Retry-After 支持、响应大小上限、按来源限速。
 * 不自动使用系统代理（Node fetch 默认行为）；如需代理请在运行环境中配置。
 */

export class HttpError extends Error {
  constructor(message, { code = 'HTTP_ERROR', status = null, url = null, retryable = false, cause = null } = {}) {
    super(message);
    this.name = 'HttpError';
    this.code = code;
    this.status = status;
    this.url = url;
    this.retryable = retryable;
    if (cause) this.cause = cause;
  }
}

export function sleep(ms) {
  return delay(Math.max(0, ms));
}

/**
 * 按固定最小间隔限速：并发调用会各自预留时间槽，避免对来源突发请求。
 */
export function createRateLimiter(minIntervalMs, { sleepImpl = sleep, now = () => Date.now() } = {}) {
  const interval = Number.isFinite(minIntervalMs) ? Math.max(0, minIntervalMs) : 0;
  let nextAllowed = 0;
  return async function rateLimit() {
    if (interval <= 0) return;
    const current = now();
    const slot = Math.max(current, nextAllowed);
    nextAllowed = slot + interval;
    const wait = slot - current;
    if (wait > 0) await sleepImpl(wait);
  };
}

function parseRetryAfter(value) {
  if (!value) return null;
  const trimmed = String(value).trim();
  if (/^\d+(\.\d+)?$/.test(trimmed)) return Math.min(30000, Number(trimmed) * 1000);
  const at = Date.parse(trimmed);
  if (Number.isFinite(at)) return Math.min(30000, Math.max(0, at - Date.now()));
  return null;
}

async function readBodyLimited(res, limit, url) {
  const maxBytes = Number.isFinite(limit) && limit > 0 ? limit : 32 * 1024 * 1024;
  if (!res.body || typeof res.body.getReader !== 'function') {
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > maxBytes) {
      throw new HttpError(`响应超过大小上限（${maxBytes} 字节）：${url}`, { code: 'HTTP_TOO_LARGE', url });
    }
    return buf;
  }
  const reader = res.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = Buffer.from(value);
      total += chunk.length;
      if (total > maxBytes) {
        try {
          await reader.cancel();
        } catch {
          /* ignore */
        }
        throw new HttpError(`响应超过大小上限（${maxBytes} 字节）：${url}`, { code: 'HTTP_TOO_LARGE', url });
      }
      chunks.push(chunk);
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {
      /* ignore */
    }
  }
  return Buffer.concat(chunks, total);
}

const DEFAULT_USER_AGENT = 'research-radar/1.0 (daily research tracker; low-rate polite crawler)';

export class HttpClient {
  constructor({
    timeoutMs = 30000,
    maxRetries = 2,
    retryBaseDelayMs = 800,
    retryMaxDelayMs = 8000,
    userAgent = DEFAULT_USER_AGENT,
    fetchImpl = globalThis.fetch,
    sleepImpl = sleep,
    minIntervalMs = 0,
  } = {}) {
    this.timeoutMs = timeoutMs;
    this.maxRetries = maxRetries;
    this.retryBaseDelayMs = retryBaseDelayMs;
    this.retryMaxDelayMs = retryMaxDelayMs;
    this.userAgent = userAgent;
    this.fetchImpl = fetchImpl;
    this.sleepImpl = sleepImpl;
    this.rateLimit = createRateLimiter(minIntervalMs, { sleepImpl });
  }

  async backoff(attempt, retryAfterMs) {
    const base = Math.min(this.retryMaxDelayMs, this.retryBaseDelayMs * 2 ** Math.max(0, attempt - 1));
    const wait = Math.min(30000, retryAfterMs ?? base);
    if (wait > 0) await this.sleepImpl(wait);
  }

  async request(url, { headers = {}, accept = '*/*', timeoutMs = null, maxRetries = null, maxBytes = null, method = 'GET', body: requestBody = null } = {}) {
    if (typeof this.fetchImpl !== 'function') {
      throw new HttpError('当前运行环境没有可用的 fetch 实现', { code: 'HTTP_NO_FETCH', url });
    }
    const allowed = Math.max(0, maxRetries ?? this.maxRetries) + 1;
    const timeout = timeoutMs ?? this.timeoutMs;
    const limit = maxBytes ?? 32 * 1024 * 1024;
    let lastError = null;

    for (let attempt = 1; attempt <= allowed; attempt++) {
      await this.rateLimit();
      const controller = new AbortController();
      let timedOut = false;
      const timer = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeout);
      try {
        const res = await this.fetchImpl(url, {
          method,
          redirect: 'follow',
          headers: { 'user-agent': this.userAgent, accept, ...headers },
          ...(requestBody !== null && requestBody !== undefined ? { body: requestBody } : {}),
          signal: controller.signal,
        });
        const status = res.status;
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (status === 429 || status >= 500) {
          const body = Buffer.from(await res.arrayBuffer().catch(() => new ArrayBuffer(0)));
          const retryAfter = parseRetryAfter(res.headers.get('retry-after'));
          const error = new HttpError(`请求失败：HTTP ${status}（${url}）`, {
            code: 'HTTP_STATUS',
            status,
            url,
            retryable: true,
          });
          if (attempt < allowed) {
            clearTimeout(timer);
            await this.backoff(attempt, retryAfter);
            lastError = error;
            continue;
          }
          void body;
          throw error;
        }
        if (status === 404) {
          await res.arrayBuffer().catch(() => new ArrayBuffer(0));
          throw new HttpError(`资源不存在：HTTP 404（${url}）`, { code: 'HTTP_NOT_FOUND', status: 404, url });
        }
        if (status < 200 || status >= 300) {
          await res.arrayBuffer().catch(() => new ArrayBuffer(0));
          throw new HttpError(`请求失败：HTTP ${status}（${url}）`, { code: 'HTTP_STATUS', status, url });
        }
        const body = await readBodyLimited(res, limit, url);
        clearTimeout(timer);
        return {
          status,
          contentType,
          body,
          text: () => body.toString('utf8'),
          url: res.url || url,
          attempts: attempt,
          headers: res.headers,
        };
      } catch (error) {
        clearTimeout(timer);
        if (error instanceof HttpError) {
          if (error.retryable && attempt < allowed) {
            lastError = error;
            await this.backoff(attempt, null);
            continue;
          }
          throw error;
        }
        const networkMessage = timedOut
          ? `请求超时（${timeout}ms）：${url}`
          : `网络请求失败：${error?.cause?.code || error?.code || error?.message || error}（${url}）`;
        const wrapped = new HttpError(networkMessage, {
          code: timedOut ? 'HTTP_TIMEOUT' : 'HTTP_NETWORK',
          url,
          retryable: true,
          cause: error,
        });
        if (attempt < allowed) {
          lastError = wrapped;
          await this.backoff(attempt, null);
          continue;
        }
        throw wrapped;
      }
    }
    throw lastError || new HttpError(`请求失败：${url}`, { code: 'HTTP_ERROR', url });
  }
}
