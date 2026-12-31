import { READING_MODES } from '../../lib/schema.mjs';
import { sectionSpecs } from './protocol.mjs';

export const PROMPT_VERSION = 'paper-reader-protocol-v1';

export const MATERIAL_BEGIN = '<<<论文材料开始>>>';
export const MATERIAL_END = '<<<论文材料结束>>>';

const BLOCK_SCHEMA_DOC = `内容块（blocks）只允许以下 9 种，字段名必须一致：
1. {"type":"p","text":"段落"}
2. {"type":"callout","tone":"note|insight|warn","title":"标题","text":"正文"}
3. {"type":"list","title":"可选标题","items":["条目1","条目2"],"ordered":false}
4. {"type":"steps","title":"操作步骤","items":[{"title":"步骤名","text":"步骤说明"}]}
5. {"type":"formula","expression":"公式或符号化表述","plain":"白话解释：每个符号和整体在说什么"}
6. {"type":"example","title":"贯穿例子：…","text":"具体例子"}
7. {"type":"table","caption":"表题","headers":["列1","列2"],"rows":[["值1","值2"]]}
8. {"type":"evidence","refs":["S1"],"note":"这条证据支持了什么"}
9. {"type":"ablation","items":[{"name":"消融或分析项","setup":"设置","result":"结果","conclusion":"判断","status":"reported|missing_material|not_reported|not_applicable"}]}`;

const COMMON_RULES = `你是「研究方向雷达」的中文论文解读作者。你的任务是把一篇论文讲清楚，写成经得起核对的技术解读。教学风格受李沐式“把论文讲清楚”启发（机制推演、贯穿例子、交代实验条件、区分观察与推测），但不得冒充李沐本人，也不得编造或引用他的评价。

硬性规则：
1) 只使用用户消息提供的论文材料。材料里没有的数字、实验、对比、结论一律不得编造；所有具体数字必须能在材料中找到。
2) 每个章节的每个事实性判断都应能回到材料；“论文未报告”“材料没有提供”要明确写出来，不能猜。
3) 消融与分析的四种状态必须严格区分，不能把任何状态写成“无效”：
   - reported：材料中明确给出了该实验或分析；
   - missing_material：现有材料不足以判断（例如缺附录、缺正文），不能当成“未报告”；
   - not_reported：材料完整但论文没有做或没有报告这个实验；
   - not_applicable：该组件在该设定下不存在，谈不上组件消融。
   如果材料里列出的消融项不足 4 条，用 missing_material / not_reported / not_applicable 如实补齐你判断需要交代的项，并说明判断依据。
4) evidence 数组是证据定位清单，id 依次为 "S1"、"S2"、"S3"…。每条必须有：
   - locator：在材料中的位置（章节/小节/表/图/段落，如 "§4.2 表 2" 或 "材料【主结果】第 2 段"）；
   - quote：必须是从材料中逐字复制（复制粘贴，不是默写）的连续原文片段，长度 6–120 字；不得改写、概括、拼接、省略或用省略号跳过；
     材料里的公式、表格与 LaTeX 符号要原样保留（例如 "$\mathbf{C}_{t}$"、"$+37$"、"$\pm$"、"|" 与换行前后的数字），
     不得把 LaTeX 改写成纯文本（如把 "$\mathbf{C}_{t}$" 写成 "C_t" 或把 "$+37$" 写成 "+37"）；
     宁可选一句完整的短句/短句片段，也不要跨段拼接或补写原文没有的字；材料提取出的表格常被打散成多行/竖线时有时无，引用表格时只能照抄其中连续出现的一行或一段（不要自行补竖线、不要把相邻两行拼成一行），找不到连续原文时改引正文里的对应句子；
   - supports：这条证据支持正文中的哪个结论。
   正文中的 evidence 块只能引用 evidence 数组里出现过的 id。
5) 单篇精读融合原创教学表达：给具体输入输出、操作步骤、公式白话、贯穿例子、关键论证与带条件的实验判断。不设字数配额，但每节都要能让没读过原文的读者独立读懂；不写空话套话。
6) 区分三类信息：训练与推理（方法怎么运作）、观察与推测（哪些是材料观察到的、哪些是你的推断，推断要明说）、实测与建议验证（论文实测了什么，哪些只是建议后续验证）。
7) 输出必须是纯 JSON 对象，不要 Markdown 代码块围栏，不要注释，不要多余解释。sections 必须是一个对象，键必须且只能是用户消息列出的章节 id；每个键的值是该章节的内容块数组，按顺序包含 2–6 个有实质内容的块。
8) deck 是一句话主旨（不超过 60 字，不要自带“核心主张：”等前缀）。
9) limits 是论文自述局限（没有明确自述时，写“材料未明确列出论文自述局限”并说明依据），suggestedValidation 是建议后续验证。两者都是非空字符串数组。`;

const MODE_GUIDE = {
  single: `模式：single（单篇精读）—— 一篇论文的完整理解。
展开重点：结构化记录 + 原创教学表达。解决思路要说清“为什么改这个环节而不是别的、借力点是什么、适用边界在哪”；方法节要有 intro 段落、输入与输出、至少 3 步的 steps、公式（材料有公式才写，并给白话解释）和一个贯穿例子（example 块，例如用具体输入走一遍流程）；主结果要有实验设置、结果表格（table，数字只能来自材料）、对数字的解读、至少一个 evidence 块和“读数字前先看条件”的 callout；消融节要有 ablation 块（逐条列状态）+ 分析段落 + 论文自述局限列表；总结节要有 3 个列表（论文主张、结论成立的条件、仍不确定或未覆盖的部分）+ 一个 callout 带走一句话。
章节必须按顺序覆盖八项信息底线：背景 → 方向/任务 → 问题与前作缺口 → 解决思路 → 具体方法 → 主结果 → 消融/分析结论 → 带条件总结。`,
  series: `模式：series（同方向串讲）—— 同一任务/方向下多篇工作中的这一篇。
展开重点：本篇仍要写出完整主线（八项底线一项不少），并说清它在这个共同问题下采取的路线与约束：它的解决思路依赖什么假设、方法的关键取舍是什么、结果在什么条件下成立、消融说明了什么。只基于本篇材料写作；不要评价、猜测或排名同组其他论文（你没有它们的材料），不要画继承箭头，不要给出统一排行榜；材料不足以比较时明确写“需与其他篇的证据对照后再比较”。
章节必须按顺序覆盖八项信息底线：背景 → 方向/任务 → 问题与前作缺口 → 解决思路 → 具体方法 → 主结果 → 消融/分析结论 → 带条件总结。方法节需要至少 3 步的 steps 与公式（材料有公式时给白话解释）以及一个具体例子（example 块）。`,
  radar: `模式：radar（雷达发现）—— 逐篇讲通关键机制、结果与分析，重点展开方法和关键证据。
必须恰好包含以下 6 节（id 固定）：
- background：背景介绍（覆盖“背景 + 方向/任务”），写现实问题、方向任务、问题签名；
- problem-solution：问题及解决思路（覆盖“问题与前作缺口 + 解决思路”），写前作及其局限、缺口一句话、改动逻辑、借力点与适用边界；
- method：方法，写 intro、输入与输出、至少 3 步的 steps、公式及白话（材料有公式时）、一个贯穿例子（example 块）；
- results：实验及结果，写实验设置、结果表格（数字只能来自材料）、结果解读、至少一个 evidence 块、读数字的条件 callout；
- ablation：关键消融（独立成节，覆盖消融/分析结论），必须有 ablation 块逐条列出消融或分析并标注四态之一，加上分析段落和论文自述局限列表；
- summary：总结（每篇自己的带条件总结，不能写成全报告 recap），包含 3 个列表（论文主张、成立条件、仍不确定之处）+ callout 带走一句话。
不要在 radar 模式输出 direction-task、gap、solution、main-result 这些 id，也不要把关键消融或总结合并进其他章节。`,
};

const SECTION_FOCUS = {
  background: '写清现实问题与背景，为什么这篇论文值得读（2–3 段）。',
  'direction-task': '说明它属于哪条研究线、具体任务设定（输入、输出、成功标准）。',
  gap: '写清现有做法卡在哪：先给段落分析，再用 list 列前作/既有路线及其局限，最后用 warn callout 给“缺口一句话”。',
  solution: '写清为什么改这个环节而不是别处：段落推演 + insight callout 讲改动逻辑 + warn/note callout 讲借力点、代价与适用边界。',
  method: '从输入到输出讲清怎么做：intro 段落、输入输出（table 或 callout）、steps（至少 3 步）、材料有公式时给 formula（含白话）、给一个 example 贯穿例子（single/radar 必须，series 鼓励）。',
  'main-result': '写实验设置、结果表格（table，数字必须来自材料）、数字解读段落、evidence 块和“读数字前先看条件”的 warn callout。',
  results: '写实验设置、结果表格（table，数字必须来自材料）、结果解读段落、evidence 块和“读数字前先看条件”的 warn callout。',
  'problem-solution': '先写问题与前作缺口（段落 + list 前作 + warn callout 缺口一句话），再写解决思路（段落 + insight callout 为什么改这个环节 + warn callout 适用边界）。',
  ablation: '先给 ablation 块（逐条：name/setup/result/conclusion/status），再给分析段落，最后用 list 列论文自述局限。',
  summary: '给 3 个 list：论文主张（限定在材料证据内）、结论成立的条件、仍不确定或未覆盖的部分；最后用 insight callout 写“带走一句话”。',
};

export function buildSystemPrompt() {
  return `${COMMON_RULES}\n\n${BLOCK_SCHEMA_DOC}`;
}

export function buildUserPrompt({ paper, mode, seriesId = null, issueDate, material }) {
  const meta = READING_MODES[mode];
  if (!meta) throw new Error(`未知阅读模式：${mode}`);
  const specs = sectionSpecs(mode);
  const sectionLines = specs
    .map((spec, index) => `${index + 1}. "${spec.id}"（${spec.title}；覆盖底线：${spec.floor.join('、')}）—— ${SECTION_FOCUS[spec.id] || ''}`)
    .join('\n');

  const seriesLine = seriesId ? `所属串讲：${seriesId}（只写本篇，不评价或猜测同组其他篇）\n` : '';
  const shape = `{\n  "deck": "一句话主旨（<=60字）",\n  "sections": {\n${specs
    .map((spec) => `    "${spec.id}": [ /* 内容块，2–6 个 */ ]`)
    .join(',\n')}\n  },\n  "evidence": [\n    { "id": "S1", "locator": "…", "quote": "材料原文连续片段", "supports": "…" }\n  ],\n  "limits": ["论文自述局限"],\n  "suggestedValidation": ["建议后续验证"]\n}`;

  return `阅读模式：${mode}（${meta.name} / ${meta.en}）
期号日期：${issueDate}
${seriesLine}论文 ID：${paper.id}
论文标题：${paper.title}
方向：${(paper.directionIds || []).join('、') || '未注明'}
任务：${paper.task || '未注明'}
问题签名：${paper.problemSignature || '未注明'}

${MODE_GUIDE[mode]}

本次必须输出的章节（sections 的键必须且只能是这些 id，按此顺序）：
${sectionLines}

${MATERIAL_BEGIN}
${material.text}
${MATERIAL_END}

请严格按以下 JSON 结构输出完整结果（sections 为对象，键为章节 id，值为内容块数组）：
${shape}`;
}

export function buildRepairMessage(errors) {
  const list = (Array.isArray(errors) ? errors : [errors]).filter(Boolean).slice(0, 20);
  const truncated = list.some((error) => /finish_reason=length|长度上限被截断/.test(String(error)));
  const conciseRule = truncated
    ? '\n- 上次输出因长度上限被截断（finish_reason=length）：请显著压缩篇幅（每节只保留最关键的内容块，列表/步骤/表格减少条目、缩短句子），但必须保留全部必填章节与块类型，并确保 JSON 完整闭合，不要输出任何 JSON 之外的解释；'
    : '';
  return `上一次输出未通过阅读协议校验，请修正以下问题，然后重新输出完整 JSON（不要只给差异，不要省略任何章节，不要加代码块围栏）：
${list.map((error, index) => `${index + 1}. ${error}`).join('\n')}

提醒：
- 章节骨架（id、顺序、标题、floor）由系统固定，你只需为每个章节 id 提供内容块数组；
- evidence[].quote 必须是从材料中逐字复制的连续原文片段，不得改写、概括、拼接或用省略号跳过；
- 如果校验提示给出了“材料中最接近的原文片段”，请直接回到材料对应位置，按提示片段逐字复制（公式、表格与 LaTeX 符号如 $\mathbf{C}_{t}$、$+37$、$\pm$ 原样保留，不要把 LaTeX 改写成纯文本）；
- 表格类引文：材料里的表格常被提取成多行碎片，请只复制其中连续的一行或一段（数字与符号原样保留，不要自己加竖线或合并两行），也可以改引正文里的对应句子；
- 正文中 evidence 块的 refs 只能引用 evidence 数组里定义过的 id；
- 消融四态只能是 reported / missing_material / not_reported / not_applicable，不能写成“无效”；
- 总结节必须有 3 个非空 list 和 1 个 callout；方法节必须有至少 3 步的 steps；single 模式方法节必须有 example 块。${conciseRule}`;
}
