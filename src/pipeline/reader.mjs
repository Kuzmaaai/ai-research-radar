/**
 * 阅读器模块入口：统一接口 + 适配器注册表。
 *
 * 流水线只通过 getReader(adapterId, options) 取得一个实现了阅读器接口的对象：
 *   - "llm"     真实论文阅读器（OpenAI 兼容 Chat Completions，默认用于 live 模式）
 *   - "template" 模板阅读器（只重排 fixture seed，用于演示与测试，不是真实论文理解）
 *
 * 接入新的阅读器（例如外部论文阅读 skill 的命令行封装）时：
 *   1. 在 src/pipeline/readers/ 下实现一个继承 PaperReader 的类；
 *   2. 在下面的 getReader() 中注册新的 adapterId，并用 assertReader() 校验。
 */
import { TemplateReader } from './readers/template.mjs';
import { LlmReader } from './readers/llm.mjs';
import { assertReader } from './readers/contract.mjs';

export {
  PaperReader,
  ReaderError,
  ReaderConfigError,
  ReaderMaterialError,
  ReaderOutputError,
  assertReader,
  isReaderError,
} from './readers/contract.mjs';
export { TemplateReader } from './readers/template.mjs';
export { LlmReader } from './readers/llm.mjs';
export { paperMaterial, seedToMaterialText, isReadableMaterial } from './readers/material.mjs';
export {
  buildReading,
  checkProtocolDepth,
  groundingErrors,
  normalizeBlocks,
  sectionIds,
  sectionSpecs,
} from './readers/protocol.mjs';

export const READER_ADAPTERS = ['llm', 'template'];

export function listReaders() {
  return [
    {
      id: 'llm',
      kind: 'llm',
      description: '真实论文阅读器：调用 OpenAI 兼容 Chat Completions 接口，按阅读协议生成三模式阅读稿，带证据原文核对与修复循环。需要 LLM_BASE_URL / LLM_API_KEY / LLM_MODEL。',
      requires: ['LLM_MODEL', 'LLM_API_KEY（本地免鉴权服务可用 LLM_ALLOW_NO_KEY=1）'],
    },
    {
      id: 'template',
      kind: 'template',
      description: '模板阅读器（演示/测试替身）：只重排 fixture 的结构化 seed，不调用 LLM，不适用于真实论文。',
      requires: ['paper.seed（仅 fixture 演示数据）'],
    },
  ];
}

function normalizeAdapterId(adapterId) {
  return String(adapterId ?? '').trim().toLowerCase();
}

/**
 * 根据适配器 id 创建阅读器。
 * @param {string} adapterId "llm" | "template"（也接受别名 openai / openai-compatible）
 * @param {{ config?: object, env?: object, root?: string, overrides?: object, client?: object, id?: string }} options
 */
export function getReader(adapterId = 'llm', options = {}) {
  const id = normalizeAdapterId(adapterId);
  if (id === 'llm' || id === 'openai' || id === 'openai-compatible') {
    return assertReader(new LlmReader({ root: options.root, config: options.config, env: options.env, overrides: options.overrides, client: options.client, id: options.id }));
  }
  if (id === 'template') {
    return assertReader(new TemplateReader({ id: options.id || undefined }));
  }
  throw new Error(
    `未知阅读器适配器 "${adapterId}"。可选：${READER_ADAPTERS.join(' / ')}（默认 live 模式用 llm，demo 模式用 template）。`,
  );
}

export function isTemplateReader(reader) {
  return reader?.kind === 'template' || reader?.describe?.().kind === 'template';
}
