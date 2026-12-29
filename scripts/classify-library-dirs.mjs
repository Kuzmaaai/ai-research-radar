/**
 * 用 LLM 对学习资料库的全部文档做「研究方向归档」分类分析。
 *
 * 只读 library-data/docs.json 与 config/config.json，不修改任何内容；把逐篇判定结果写到
 * content/library-direction-analysis.json（含模型名、时间、每篇的归档方向与理由），供人工复核
 * 后回填到 src/render/library-dirs.mjs 的白名单。
 *
 * 用法：node scripts/classify-library-dirs.mjs [--limit=8] [--concurrency=6] [--out=...]
 * 凭据读取项目根目录 .env 的 LLM_BASE_URL / LLM_API_KEY / LLM_MODEL（与阅读器同一套变量）。
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function parseArgs(argv) {
  const out = {};
  for (const arg of argv.slice(2)) {
    const m = /^--([^=]+)=(.*)$/.exec(arg);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

function parseEnvFile(text) {
  const env = {};
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith("'") && value.endsWith("'")) || (value.startsWith('"') && value.endsWith('"'))) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
  return env;
}

function docSnippet(doc, { maxChars = 1600 } = {}) {
  const md = String(doc.markdown || '');
  const headings = md
    .split('\n')
    .filter((line) => /^#{2,3}\s/.test(line))
    .slice(0, 14)
    .map((line) => line.replace(/^#+\s*/, '').trim());
  const plain = md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^[>\-*|\s]+/gm, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim()
    .slice(0, maxChars);
  return `标题：${doc.title}\n简介：${doc.description || ''}\n章节：${headings.join(' / ')}\n正文摘录：\n${plain}`;
}

function buildMessages(doc, config, candidates) {
  const directions = (config.directions || [])
    .filter((d) => d.id !== doc.track && d.id !== 'vla' && d.id !== 'ai-dynamics')
    .map((d) => `- ${d.id}（${d.name}）：${d.description || ''}`)
    .join('\n');
  const system = `你是「AI 研究方向追踪站」的资料库归档助手。资料库绝大多数文档都是 VLA 或 WAM 模型的方法论文，主 track 已经归好（vla / wam）；你的任务只是判断：除主 track 外，这篇文档是否还明确属于下面某一个研究方向。默认没有，只有明确符合某条定义才追加，平均每篇追加不超过 1 个方向。

站点研究方向与收录口径：
- vlm（视觉语言模型、多模态理解与区域定位）：只收「研究对象是 VLM 本身」的篇目——VLM 主干选型与对照、多模态理解/表征、区域定位 pointing / grounding、具身推理 VLM（如 Gemini Robotics-ER）。反例：任何最终输出机器人动作的 VLA 策略模型都不归 vlm——哪怕它用 Qwen-VL/Gemini 当主干、加入 3D/空间编码、affordance grounding、点云或动作分词。
- llm-foundations（预训练、后训练、推理、检索增强与可验证生成）：只收核心贡献是「通用训练 / 推理方法」的篇目——预训练配方、强化微调/RL 后训练方法、知识隔离或协同训练配方、推理加速、量化部署、动作分词器、训练全流程。反例：某个具体 VLA 模型的细读（哪怕用到 LoRA、量化、动作 token）不归。
- agentic-ai（工具调用、规划、记忆、多智能体与评测）：只收核心机制是记忆库、规划/反思、推理链（如 ECoT）、自主发现、多智能体协作的篇目。
- embodied-dynamics（机器人、仿真、数据集、赛事与产业进展）：只收「资料型 / 速查型 / 动态型」篇目——基准成绩榜、数据集图鉴、模型规格对比表、本体梳理、代码库对照、运控基础、投稿指南、术语表、参考文献、入门与学习路线图，或明确以机器人本体/数据集/厂商发布为报道对象的动态。反例：单个方法论文的细读页不归（哪怕论文开源了代码、发布了模型）。
- wam（世界-动作模型、环境动力学与长时程预测）：只收以世界模型 / 未来视频或状态预测为核心的篇目，或以预测式未来/价值引导动作的预测式策略（如预测式 VLA、世界-动作联合建模）。
- vla 方向不再作为归档候选（主 track 已是 vla 的文档无需重复）。

候选归档方向 id（只能从中选；主 track「${doc.track}」与 vla 不在其中）：${candidates.join('、')}

判定要求：
1. 先问：这篇文档的核心贡献是「某个机器人策略/世界模型的方法论文」吗？如果是，通常唯一合适的归档是空数组（或仅当核心是通用训练推理方法 / agentic 机制 / 世界模型预测时归对应方向）。
2. 只在文档内容确实能帮「按该方向找内容」的读者时才追加；模棱两可一律不选。
3. 最多 1 个方向（同时显著跨两个方向时才允许 2 个）。

只输出一个 JSON 对象，不要解释：{"directions":["方向id",...],"why":"不超过 40 字的中文理由"}`;
  const user = `主 track：${doc.track}（${doc.track === 'vla' ? 'VLA 视觉-语言-动作模型与机器人策略' : 'WAM 世界-动作模型、环境动力学与长时程预测'}）\n文档类型：${doc.kind}\n分组：${doc.group || ''}\n\n${docSnippet(doc)}`;
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}

async function callModel({ baseUrl, apiKey, model, extraBody, messages, timeoutMs }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model, temperature: 0, max_tokens: 400, messages, ...extraBody }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    const data = await res.json();
    return data?.choices?.[0]?.message?.content ?? '';
  } finally {
    clearTimeout(timer);
  }
}

function parseAnswer(text, candidates) {
  const raw = String(text || '')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end < start) return null;
  let parsed;
  try {
    parsed = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return null;
  }
  const list = Array.isArray(parsed.directions) ? parsed.directions : [];
  const directions = [...new Set(list.map((id) => String(id).trim()))].filter((id) => candidates.includes(id)).slice(0, 2);
  return { directions, why: String(parsed.why || '').slice(0, 80) };
}

async function main() {
  const args = parseArgs(process.argv);
  const limit = args.limit ? Number(args.limit) : 0;
  const concurrency = Math.max(1, Number(args.concurrency || 6));
  const outPath = path.resolve(PROJECT_ROOT, args.out || 'content/library-direction-analysis.json');
  const env = parseEnvFile(await fs.readFile(path.join(PROJECT_ROOT, '.env'), 'utf8').catch(() => ''));
  const baseUrl = env.LLM_BASE_URL;
  const apiKey = env.LLM_API_KEY;
  const model = env.LLM_MODEL;
  if (!baseUrl || !apiKey || !model) throw new Error('缺少 .env 中的 LLM_BASE_URL / LLM_API_KEY / LLM_MODEL');
  const extraBody = env.LLM_EXTRA_BODY ? JSON.parse(env.LLM_EXTRA_BODY) : {};
  const timeoutMs = Number(env.LLM_TIMEOUT_MS || 120000);

  const config = JSON.parse(await fs.readFile(path.join(PROJECT_ROOT, 'config', 'config.json'), 'utf8'));
  const docsAll = JSON.parse(await fs.readFile(path.join(PROJECT_ROOT, 'library-data', 'docs.json'), 'utf8')).docs;
  const docs = docsAll.filter((doc) => doc.kind === 'paper' || doc.kind === 'topic').slice(0, limit || undefined);
  console.log(`[classify] ${docs.length} 篇 paper/topic · model=${model}`);

  const results = new Array(docs.length);
  let cursor = 0;
  let done = 0;
  const worker = async () => {
    while (cursor < docs.length) {
      const index = cursor;
      cursor += 1;
      const doc = docs[index];
      const candidates = (config.directions || []).map((d) => d.id).filter((id) => id !== doc.track && id !== 'vla' && id !== 'ai-dynamics');
      const messages = buildMessages(doc, config, candidates);
      let answer = null;
      let lastErr = null;
      for (let attempt = 0; attempt < 3 && !answer; attempt += 1) {
        try {
          const content = await callModel({ baseUrl, apiKey, model, extraBody, messages, timeoutMs });
          answer = parseAnswer(content, candidates);
          if (!answer) lastErr = new Error(`无法解析输出：${String(content).slice(0, 120)}`);
        } catch (error) {
          lastErr = error;
        }
      }
      results[index] = {
        key: doc.key,
        title: doc.title,
        kind: doc.kind,
        track: doc.track,
        group: doc.group || '',
        directions: answer ? answer.directions : [],
        why: answer ? answer.why : '',
        ...(answer ? {} : { error: String(lastErr?.message || 'unknown') }),
      };
      done += 1;
      if (done % 10 === 0 || done === docs.length) console.log(`[classify] ${done}/${docs.length}`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, docs.length) }, () => worker()));

  const payload = {
    generatedAt: new Date().toISOString(),
    model,
    taxonomy: (config.directions || []).map((d) => ({ id: d.id, name: d.name, description: d.description || '' })),
    results,
  };
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, `${JSON.stringify(payload, null, 2)}\n`);
  const failed = results.filter((r) => r.error);
  console.log(`[classify] 写入 ${path.relative(PROJECT_ROOT, outPath)}（失败 ${failed.length} 篇）`);
}

main().catch((error) => {
  console.error('[classify] 失败：', error.message);
  process.exitCode = 1;
});
