import fs from 'node:fs/promises';
import path from 'node:path';
import { ABLATION_STATUS, READING_STATUS } from '../../lib/schema.mjs';

const DEFAULT_MIN_MATERIAL_CHARS = 200;

function textOf(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function joinBlocks(parts) {
  return parts.filter((part) => typeof part === 'string' && part.trim().length > 0).join('\n\n');
}

function headerText(paper) {
  const lines = [];
  lines.push(`标题：${paper.title || '未提供'}`);
  if (paper.authors?.length) lines.push(`作者：${paper.authors.join('、')}`);
  if (paper.organizations?.length) lines.push(`机构：${paper.organizations.join('、')}`);
  if (paper.venue) lines.push(`来源：${paper.venue}`);
  if (paper.publishedAt) lines.push(`发布日期：${paper.publishedAt}`);
  if (paper.task) lines.push(`任务：${paper.task}`);
  if (paper.problemSignature) lines.push(`问题签名：${paper.problemSignature}`);
  if (paper.keywords?.length) lines.push(`关键词：${paper.keywords.join('、')}`);
  if (paper.abstract) lines.push(`摘要：${paper.abstract}`);
  return lines.join('\n');
}

/** 把 fixture 的结构化 seed 序列化成可供 LLM 阅读的材料文本（含原文引文，可用于证据核对） */
export function seedToMaterialText(seed) {
  if (!seed || typeof seed !== 'object') return '';
  const parts = [];

  const pushSection = (title, content) => {
    const body = Array.isArray(content) ? joinBlocks(content) : textOf(content);
    if (body) parts.push(`【${title}】\n${body}`);
  };
  const pushParagraphs = (title, paragraphs) => {
    if (Array.isArray(paragraphs) && paragraphs.length) pushSection(title, paragraphs);
  };

  pushParagraphs('背景', seed.background);
  pushParagraphs('方向与任务', seed.directionTask);

  if (seed.gap && typeof seed.gap === 'object') {
    const gapParts = [...(seed.gap.paragraphs || [])];
    if (Array.isArray(seed.gap.prior) && seed.gap.prior.length) {
      gapParts.push(
        `前作与既有路线：\n${seed.gap.prior
          .map((item) => `- ${item.name}：${item.approach} 局限：${item.limitation}`)
          .join('\n')}`,
      );
    }
    if (seed.gap.oneLine) gapParts.push(`缺口一句话：${seed.gap.oneLine}`);
    pushSection('问题与前作缺口', gapParts);
  }

  if (seed.idea && typeof seed.idea === 'object') {
    const ideaParts = [...(seed.idea.paragraphs || [])];
    if (seed.idea.why) ideaParts.push(`为什么改这个环节：${seed.idea.why}`);
    if (seed.idea.leverage) ideaParts.push(`借力点：${seed.idea.leverage}`);
    if (seed.idea.boundary) ideaParts.push(`适用边界：${seed.idea.boundary}`);
    pushSection('解决思路', ideaParts);
  }

  if (seed.method && typeof seed.method === 'object') {
    const methodParts = [];
    if (seed.method.intro) methodParts.push(seed.method.intro);
    if (seed.method.input) methodParts.push(`输入：${seed.method.input}`);
    if (seed.method.output) methodParts.push(`输出：${seed.method.output}`);
    if (Array.isArray(seed.method.steps) && seed.method.steps.length) {
      methodParts.push(
        `操作步骤：\n${seed.method.steps
          .map((step, index) => `${index + 1}. ${step.title}：${step.text}`)
          .join('\n')}`,
      );
    }
    if (seed.method.formula) {
      methodParts.push(`公式：${seed.method.formula.expression}\n白话解释：${seed.method.formula.plain}`);
    }
    if (seed.method.example) {
      methodParts.push(`贯穿例子（${seed.method.example.title}）：${seed.method.example.text}`);
    }
    pushSection('具体方法', methodParts);
  }

  if (seed.results && typeof seed.results === 'object') {
    const resultParts = [];
    if (seed.results.setup) resultParts.push(`实验设置：${seed.results.setup}`);
    if (seed.results.table) {
      const { caption, headers = [], rows = [] } = seed.results.table;
      const tableLines = [];
      if (caption) tableLines.push(`表格：${caption}`);
      if (headers.length) tableLines.push(headers.join(' | '));
      for (const row of rows) tableLines.push((row || []).join(' | '));
      if (tableLines.length) resultParts.push(tableLines.join('\n'));
    }
    if (Array.isArray(seed.results.reading)) resultParts.push(...seed.results.reading);
    if (seed.results.caveat) resultParts.push(`读数字前先看条件：${seed.results.caveat}`);
    pushSection('主结果', resultParts);
  }

  if (Array.isArray(seed.ablations) && seed.ablations.length) {
    parts.push(
      `【消融与分析】\n${seed.ablations
        .map((item) => {
          const meta = ABLATION_STATUS[item.status] || { label: item.status, hint: '' };
          return `- ${item.name}（状态：${meta.label} / ${item.status}）\n  设置：${item.setup}\n  结果：${item.result}\n  判断：${item.conclusion}`;
        })
        .join('\n')}`,
    );
  }
  pushParagraphs('消融分析', seed.ablationAnalysis);
  if (Array.isArray(seed.limitations) && seed.limitations.length) {
    pushSection('论文自述局限', `- ${seed.limitations.join('\n- ')}`);
  }

  if (seed.summary && typeof seed.summary === 'object') {
    const summaryParts = [];
    if (Array.isArray(seed.summary.claims)) summaryParts.push(`论文主张：\n- ${seed.summary.claims.join('\n- ')}`);
    if (Array.isArray(seed.summary.conditions)) {
      summaryParts.push(`结论成立的条件：\n- ${seed.summary.conditions.join('\n- ')}`);
    }
    if (Array.isArray(seed.summary.uncertainties)) {
      summaryParts.push(`仍不确定或未覆盖的部分：\n- ${seed.summary.uncertainties.join('\n- ')}`);
    }
    if (seed.summary.verdict) summaryParts.push(`带走一句话：${seed.summary.verdict}`);
    pushSection('带条件总结', summaryParts);
  }

  if (Array.isArray(seed.evidence) && seed.evidence.length) {
    parts.push(
      `【证据定位】\n${seed.evidence
        .map((item) => `${item.id} ${item.locator} 原文引文：“${item.quote}” 支持：${item.supports}`)
        .join('\n')}`,
    );
  }
  if (Array.isArray(seed.validation) && seed.validation.length) {
    pushSection('建议后续验证', `- ${seed.validation.join('\n- ')}`);
  }

  return joinBlocks(parts);
}

/**
 * 解析论文的可用材料。优先级：
 *   1) paper.fullText / paper.material.fullText（内存中的正文）
 *   2) paper.fullTextPath / paper.material.path（本地文本文件，相对 root 或绝对路径）
 *   3) paper.seed（仅 fixture 演示数据）
 *   4) paper.abstract（只能算摘要级材料，不满足正式解读）
 * 返回 { kind: 'fulltext' | 'seed' | 'abstract' | 'none', source, text, chars, truncated }
 */
export async function paperMaterial(paper, { root = null, minChars = DEFAULT_MIN_MATERIAL_CHARS, maxChars = 60000 } = {}) {
  if (!paper || typeof paper !== 'object') return { kind: 'none', source: null, text: '', chars: 0, truncated: false };

  const header = headerText(paper);
  const finish = (kind, source, body, extraHeader = '') => {
    const raw = joinBlocks([header, extraHeader, body]);
    let text = raw;
    let truncated = false;
    if (maxChars > 0 && text.length > maxChars) {
      text = `${text.slice(0, maxChars)}\n\n…（材料过长，已截断，仅保留前 ${maxChars} 字符）`;
      truncated = true;
    }
    return { kind, source, text, chars: raw.length, truncated };
  };

  const direct = textOf(paper.fullText) || textOf(paper.material?.fullText) || textOf(paper.content?.fullText);
  if (direct) return finish('fulltext', 'fullText', direct);

  const filePath = textOf(paper.fullTextPath) || textOf(paper.material?.path);
  if (filePath) {
    const resolved = path.isAbsolute(filePath) ? filePath : path.resolve(root || process.cwd(), filePath);
    try {
      const fileText = await fs.readFile(resolved, 'utf8');
      if (fileText.trim().length > 0) {
        return finish('fulltext', `file:${filePath}`, fileText, `全文来源：${filePath}`);
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }

  if (paper.seed && typeof paper.seed === 'object') {
    const seedText = seedToMaterialText(paper.seed);
    if (seedText) return finish('seed', 'seed', seedText);
  }

  const abstract = textOf(paper.abstract);
  if (abstract) return finish('abstract', 'abstract', abstract);

  return { kind: 'none', source: null, text: '', chars: 0, truncated: false };
}

/**
 * 是否具备生成正式解读的材料：
 * - 真实论文：需要 fulltext 且不少于 minChars 个字符；
 * - fixture 演示论文：允许使用结构化 seed（仅限 paper.isFixture === true）；
 * - 只有摘要（abstract_only）不满足八项底线的材料要求。
 */
export function isReadableMaterial(material, paper, minChars = DEFAULT_MIN_MATERIAL_CHARS) {
  if (!material) return false;
  if (material.kind === 'fulltext') return material.chars >= minChars;
  if (material.kind === 'seed') return Boolean(paper?.isFixture);
  return false;
}

export function materialStatusLabel(material) {
  if (!material) return READING_STATUS.materials_missing.label;
  if (material.kind === 'fulltext') return '全文材料';
  if (material.kind === 'seed') return 'fixture 种子材料';
  if (material.kind === 'abstract') return '仅摘要';
  return READING_STATUS.materials_missing.label;
}
