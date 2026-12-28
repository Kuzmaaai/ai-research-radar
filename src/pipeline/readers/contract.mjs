/**
 * 阅读器统一接口（Reader Interface）
 *
 * 任何阅读器（真实 LLM、外部论文阅读 skill、fixture 模板测试替身）都实现同一组能力：
 *   - id: string                    稳定的适配器标识，会写入 manifest.reader 与 reading.reader
 *   - kind: 'llm' | 'template' | …  类型（模板阅读器只用于演示/测试）
 *   - canRead(paper): boolean|Promise<boolean>   该论文是否具备可读材料
 *   - read({ paper, mode, issueDate, seriesId }): Promise<Reading>  产出符合阅读协议的阅读稿
 *   - describe(): { id, kind, model, … }         写入 manifest 供审计与页面展示
 *
 * 流水线（daily.mjs）只依赖这个接口，不关心阅读器内部是调用 LLM、外部命令还是模板。
 */

export class ReaderError extends Error {
  constructor(message, { code = 'READER_ERROR', cause = undefined, ...extra } = {}) {
    super(message, cause ? { cause } : undefined);
    this.name = this.constructor.name;
    this.code = code;
    Object.assign(this, extra);
  }
}

/** 阅读器配置缺失或非法（例如没有配置 LLM_MODEL / LLM_API_KEY） */
export class ReaderConfigError extends ReaderError {
  constructor(message, options = {}) {
    super(message, { code: 'READER_CONFIG', ...options });
  }
}

/** 论文材料不足，不能生成正式解读 */
export class ReaderMaterialError extends ReaderError {
  constructor(message, options = {}) {
    super(message, { code: 'READER_MATERIAL', ...options });
  }
}

/** 阅读稿未通过协议校验（结构、底线、证据核对、修复次数用尽） */
export class ReaderOutputError extends ReaderError {
  constructor(message, { errors = [], attempts = 0, ...options } = {}) {
    super(message, { code: 'READER_OUTPUT', errors, attempts, ...options });
  }
}

export class PaperReader {
  constructor({ id, kind = 'custom' } = {}) {
    if (typeof id !== 'string' || id.trim().length === 0) {
      throw new ReaderConfigError('阅读器必须有非空的 id');
    }
    this.id = id.trim();
    this.kind = kind;
  }

  describe() {
    return { id: this.id, kind: this.kind };
  }

  // eslint-disable-next-line no-unused-vars
  canRead(_paper) {
    throw new ReaderError(`阅读器 ${this.id} 未实现 canRead(paper)`);
  }

  // eslint-disable-next-line no-unused-vars
  async read(_context) {
    throw new ReaderError(`阅读器 ${this.id} 未实现 read(context)`);
  }
}

/** 校验一个对象是否满足阅读器接口，不满足时抛出带具体原因的 ReaderConfigError */
export function assertReader(reader) {
  if (!reader || typeof reader !== 'object') {
    throw new ReaderConfigError('阅读器必须是一个对象');
  }
  if (typeof reader.id !== 'string' || reader.id.trim().length === 0) {
    throw new ReaderConfigError('阅读器缺少非空 id');
  }
  if (typeof reader.canRead !== 'function') {
    throw new ReaderConfigError(`阅读器 ${reader.id} 缺少 canRead(paper) 方法`);
  }
  if (typeof reader.read !== 'function') {
    throw new ReaderConfigError(`阅读器 ${reader.id} 缺少 read(context) 方法`);
  }
  if (typeof reader.describe !== 'function') {
    throw new ReaderConfigError(`阅读器 ${reader.id} 缺少 describe() 方法`);
  }
  return reader;
}

export function isReaderError(error) {
  return error instanceof ReaderError || (Boolean(error) && typeof error.code === 'string' && error.code.startsWith('READER_'));
}
