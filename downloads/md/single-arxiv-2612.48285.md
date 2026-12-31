# ChemScientistBench: can AI agents work as computational chemists?

> 单篇精读 · SINGLE

**核心主张：**化学智能体能否独立做可靠研究？40题基准揭示计算成功≠科学结论可靠。

- 作者：Fangyuan Li、Hongyi Chen、Lingli Ge、Zhiyan Zhong、Dong Li、Jiaxin Li、Jianxing Liu、Biqing Qi、Yuqiang Li
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.AI
- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.AI
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48285v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

AI 在化学中的角色正在从“帮科学家做单个任务”转向“自主规划并执行研究”。论文开篇指出，ChemCrow、Coscientist 等系统已把化学信息检索、合成规划与实验平台结合起来；在计算化学里，智能体已经能预测分子性质、搜索反应路径，甚至像 Quntur 和 ARCHE 那样提出假设、规划计算并根据结果调整研究计划。问题随之而来：当科学家只给一个问题、不给研究方案时，智能体到底能在多大程度上独立调查并得出可靠结论？

论文认为，仅看任务成功率不足以评估自主研究中的两个关键判断：第一，需要什么证据来检验假设；第二，这些证据支持哪些结论。一个智能体可能把所有计算任务都跑完，却漏掉了比较竞争路径速率所需的活化能；也可能算对了平衡构象分布，却把它等同于实验条件下实际被“冻结”的构象比例。这两种错误都不会体现在“计算作业是否正常结束”上，却会直接破坏最终结论的可靠性。

因此这篇论文值得读的地方在于：它不满足于再做一个“化学问答”或“单步计算”基准，而是把完整的计算化学研究问题作为评估单元，同时检查智能体提交的每条科学结论及其支撑证据。它要回答两个系统性问题：智能体能否独立获得支持每条结论所需的证据；以及给一份参考研究计划后，哪些方面会改善、哪些困难依然存在。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 agentic-ai 方向下的“自主科研智能体评估”研究线，具体落在计算化学场景。它不提出新的智能体架构，而是提出一个基准 ChemScientistBench，用来比较不同化学智能体在开放式研究问题上的自主研究能力。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 一个来自文献的开放式计算化学研究问题，附必要输入（如已知反应物结构）、研究范围和提交要求；不提供源论文、参考结论和评分标准 |
| 输出 | 研究报告、结构化结果，以及所引用的原始计算文件；结论必须与结构化结果一致，数值需注明体系、方法、单位、条件和参考态 |
| 成功标准 | 按 280 条评分标准逐条判断：智能体获得的计算证据在多大程度上支持对应的科学结论；每任务满分 100 分，允许与源论文不同但满足相同科学目标和证据要求的方法得分 |
| 两种模式 | 自主研究（AR）：智能体自选方法和路径；方法引导（MG）：额外获得源自源论文的参考研究计划，但仍须自己建模、跑计算、下结论 |

任务覆盖 8 个研究主题、5 类科学目标（解释机理、分析选择性与竞争、评估结构与稳定性、比较性质、解释光谱），共 40 题、280 条评分标准，每题 3 到 13 条标准。评估的核心不是“答案对不对”，而是“证据够不够支撑这个结论”。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，任务级测试只测单步能力：ChemGraph 测计算任务答案准确率，GENIUS 测生成的 Quantum ESPRESSO 输入文件通过初始执行检查的比例。这些指标说明智能体会不会做某个计算，却几乎不说明它能否独立判断“该做什么计算”和“结果能推出什么”。第二，案例研究数量少、问题各异、评价标准不统一：El Agente Q 两个案例、MutexaGPT 两个案例、Quntur 九个量子化学案例、ARCHE 三个反应机理案例，难以横向比较不同智能体的自主研究能力，也难以找出共同障碍。第三，跨学科基准里的化学任务太少且分散：ResearchClawBench 只有四个化学任务，ASI-Bench 公开目录里只有六个化学任务，且覆盖的是性质预测、对接、反应路径分岔等不同活动，无法系统比较“解释机理、分析选择性、比较性质”这些不同科学目标下智能体获取证据的能力。

**前作/既有路线及其局限**

- 任务级测试（ChemGraph、GENIUS）：测单步计算准确率或输入文件通过率，不测“需要什么证据、证据支持什么结论”这两个判断。
- 案例研究（El Agente Q、MutexaGPT、Quntur、ARCHE）：能展示智能体从问题走到结论，但案例少、问题与评价标准不同，难以比较和定位共同障碍。
- 化学知识/推理基准（ChemBench、QCBench）：测知识问答和定量解题，不涉及完整研究流程。
- 工具使用基准（Crucible Bench、CompMat-Bench）：测合成路线设计、实验方案或单个材料计算与多步工作流，但不评估开放式研究问题下的证据充分性。
- 跨学科自主研究基准（ResearchClawBench、ASI-Bench）：覆盖整个研究流程，但化学任务少且分散在不同子领域，无法按科学目标系统比较。

> **缺口一句话**
>
> 现有评估要么只测“会不会做计算”，要么案例太少无法比较；缺一个不规定研究路径、能逐条检查“结论是否有足够计算证据支撑”的计算化学自主研究基准。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“评估环节”而不是改“智能体架构”。理由很直接：如果评估只给一个研究问题、不规定方法，那么不同智能体可以走完全不同的路径；此时若仍用“是否复现源论文方法”或“计算是否成功”来打分，就会把方法差异误判为能力差异。因此作者把评估单元从“任务”提升到“完整研究问题”，把评分单元从“最终答案”细化到“每条科学结论及其支撑证据”。

借力点有两个。第一，源论文提供了经过重算验证的参考结论，可以据此把研究要求拆成可独立评分的标准，同时允许不同方法得分——只要满足相同的科学目标和证据要求。第二，同一批问题设 AR 和 MG 两种模式，除参考研究计划外其余条件完全相同，从而把“方法引导带来的变化”从“问题难度差异”中分离出来。代价是评估成本高：需要真实计算环境、资源预算、模型评委和人工专家校准；而且评分依赖评委对原始计算文件的核查。

> **改动逻辑**
>
> 不改智能体怎么想，而改“怎么判它想得对不对”：把评分锚定在“结论—证据”对上，再用同一问题的 AR/MG 配对比较，回答“给计划能帮多少、帮不了什么”。

> **适用边界**
>
> 该设计适用于“有明确科学结论、且结论可由计算证据检验”的计算化学问题；不适用于纯实验发现、需要在线文献检索的研究，或没有可重算参考结论的开放探索。评分标准来自源论文结论，因此结论本身的可验证性是前提。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分三块：任务构建与验证、两种研究模式下的智能体运行、以及基于证据的评分。任务从 2026 年期刊论文中筛选，经九阶段流程从 12,514 篇论文得到 87 个候选任务，再按研究领域、难度和计算成本选出 40 个。每个任务在两种模式下共享同一问题、输入、范围、资源预算和评分标准；唯一差别是 MG 额外给一份源自源论文的参考研究计划。

*输入与输出（单次运行）*

| 项目 | 内容 |
| --- | --- |
| 输入 | 研究问题、必要输入（如已知反应物结构）、研究范围、提交要求；MG 另加参考研究计划；两种模式均不给源论文、参考结论、评分标准 |
| 运行环境 | 48 逻辑 CPU 核、200 GiB 内存、无 GPU；预算 96 小时和 2,000 次模型响应（其中 1 小时和 100 次响应留给写报告）；上下文窗口 500,000 tokens，400,000 时自动压缩历史 |
| 工具 | 81 个预定义操作、53 类软件工具，包括 ORCA、Gaussian、GAMESS、Multiwfn、PySCF、xTB、CREST、RDKit 等 |
| 输出 | 研究报告、结构化结果、所引用的原始计算文件；作业记录把原始输出链接到输入文件、软件、资源请求和执行状态 |

**从问题到评分的操作步骤**

1. **任务构建与验证**：从 12,514 篇论文出发，经计算内容筛选、软件兼容性筛选、论文解析、适用性评估、任务合成、任务审查、智能体验证计算和人工审查九个阶段，保留 87 个任务；验证计算在 48 核上平均每任务 11.04 小时（范围 0.22 到 68.90 小时）。
2. **拆分评分标准**：把每个研究问题所需的科学结论拆成可独立评分的标准，共 280 条，每题 3 到 13 条、满分 100 分；每条标准写明要评估的结论和所需计算证据，并规定部分得分的条件。
3. **智能体独立研究**：智能体在隔离工作区中规划计算、调用工具、检查结果并可根据中间结果修改计划；不能访问其他运行输出、不能联网检索文献、不能获得评分反馈。
4. **评委逐条评分**：三名模型评委（Qwen4-max、DeepSeek-v4.1-flash、GPT-6.1-sol）各自独立对同一输出评三次；评委先看研究报告，必要时核查结构化结果和原始计算文件，只评估已提交证据，不额外做计算。
5. **汇总得分**：先对每位评委的三次评分取平均，再对三位评委的均值等权平均，得到该输出的最终科学分数。

**公式**

```text
$S_{i}^{(j,r)}=\sum_{k=1}^{K_{i}}w_{i,k}\,c_{i,k}^{(j,r)}$
```

**白话：**白话解释：任务 i 上，评委 j 在第 r 轮给出的总分，等于该任务所有评分标准 k 的“满分权重 w 乘以得分比例 c”之和。c 在 0 到 1 之间，表示该条标准对应的结论被证据支持的程度；所有 w 之和为 100。

**公式**

```text
$\bar{S}_{i}=\frac{1}{3}\sum_{j=1}^{3}\left(\frac{1}{3}\sum_{r=1}^{3}S_{i}^{(j,r)}\right)$
```

**白话：**白话解释：最终分数是三层平均——先把每位评委的三轮评分平均，再把三位评委的均值等权平均。这样做的目的是降低单个评委偏见和单轮评分波动的影响。

> **贯穿例子：T03 铁催化酰基硅烷不对称氢化**
>
> 任务要求智能体预测主产物的绝对构型、解释立体选择性来源、阐明催化机理和影响催化周转的关键步骤。源论文报告实验对映体比为 86:14，这个比例作为已知条件给智能体，但主产物绝对构型被隐去。MG 模式下，智能体额外获得一份参考研究计划，覆盖 CO 配体解离、H2 活化、竞争性氢转移路径、醇释放和催化剂再生。该任务有 8 条评分标准，对应四项研究要求。评分时，评委检查智能体是否真的比较了两条竞争路径的活化自由能——如果只算了催化剂活化或氢转移、却没做这个比较，就无法支持绝对构型判断，对应标准只能得低分。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

主实验在 AR 模式下评估 14 个智能体、40 个任务，共 560 个输出；MG 模式选其中 6 个智能体在同一批任务上做配对比较。评分由三名模型评委完成，评委选择基于 JudgeEval：在 40 个 AR 输出上，三名评委等权平均分与化学及相关学科博士生的排名相关系数为 0.901，平均低 1.53 分，80 对任务内两两比较中 74 对排序一致（92.5%）。

*主结果关键数字（均来自材料）*

| 指标 | 数值 | 条件/说明 |
| --- | --- | --- |
| AR 平均科学分范围 | 13.54 到 64.67（满分 100） | 14 个智能体、40 题 |
| 最高三个智能体 | Claude Opus-5.5 64.67；GPT-6-astra 62.29；GPT-6.1-sol 60.96 | AR 模式 |
| 计算作业成功率均值 | 82.45% | 560 个 AR 输出等权平均 |
| 成功率与科学分相关 | Spearman ρ = 0.22 | 弱正相关 |
| 全部作业正常结束的输出 | 科学分范围 2.91 到 99.50 | 38 个输出 |
| MG 相对 AR 平均提升 | 40.21 → 49.42，每任务 +9.21 分 | 6 个智能体配对比较 |
| 提升来源 | 毛增益 15.71 分中 14.12 分来自 AR 已有得分的标准，仅 1.59 分来自 AR 得零分的标准 | 6 个智能体 |
| MG 中的失分 | 平均每任务损失 6.49 分 | 6 个智能体 |
| MG 高于 AR 的配对 | 240 对中 161 对上升、79 对下降 | 6 智能体 × 40 题 |
| 推理强度影响 | Medium→High 使 GPT-6-astra 和 GPT-6.1-sol 分别提高 18.34 和 9.76 分 | AR 模式 |

读这些数字要注意几层含义。第一，计算作业成功率与科学分只有弱正相关（ρ = 0.22），而且即使 38 个输出全部作业正常结束，科学分仍从 2.91 到 99.50 不等——说明“跑完计算”远不等于“拿到关键证据”。第二，均值相近的智能体在单题上差异很大：DeepSeek-v4.1-flash 和 Qwen4-max 平均分分别为 51.82 和 51.70，但每题平均绝对差达 17.39 分。第三，方法引导的平均提升 9.21 分中，只有 1.59 分来自 AR 中得零分的标准，说明参考计划主要帮智能体把“已经会一部分”的工作做得更扎实，而不是帮它解决完全不会的问题；同时 MG 也会失分（平均 6.49 分），净收益取决于“多拿的证据”和“丢掉的证据”之差。

> **读数字前先看条件**
>
> 这些分数是在固定条件下得到的：48 核 CPU、无 GPU、96 小时和 2,000 次响应预算、禁止联网检索文献、GPT 系列推理强度设为 Medium、每输出由三名模型评委各评三次后等权平均。换预算、换评委、换推理强度或允许文献检索，数字都可能变化；论文也报告了推理强度从 Medium 提到 High 会显著提高两个 GPT 智能体的分数。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持“计算成功与科学结论可靠性脱节”和“方法引导有提升但集中在已有部分能力上”两个核心判断。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **方法引导（AR vs MG 配对比较）** ｜ 状态：已报告
  - 设置：6 个智能体在相同 40 题上分别做 AR 和 MG，除参考研究计划外条件相同
  - 结果：平均分从 40.21 升至 49.42，每任务 +9.21 分；240 对中 161 对上升、79 对下降；毛增益 15.71 分中 14.12 分来自 AR 已有得分的标准，仅 1.59 分来自 AR 得零分的标准；平均失分 6.49 分
  - 判断：参考计划能提升平均表现，但收益集中在智能体已能部分处理的研究环节，且可能带来失分，净收益因智能体和问题而异
- **计算作业成功率与科学分的相关性分析** ｜ 状态：已报告
  - 设置：560 个 AR 输出，计算作业成功率与科学分的 Spearman 相关
  - 结果：ρ = 0.22；38 个全部作业正常结束的输出科学分从 2.91 到 99.50
  - 判断：作业成功率不能作为科学结论可靠性的代理指标
- **推理强度（Medium vs High）** ｜ 状态：已报告
  - 设置：GPT-6-astra 和 GPT-6.1-sol 在相同任务上比较 Medium 与 High 推理强度
  - 结果：平均分分别提高 18.34 和 9.76 分
  - 判断：推理强度是影响 AR 表现的因素之一；主实验固定为 Medium
- **独立运行一致性（Nex-N2.6 三次 AR 运行）** ｜ 状态：已报告
  - 设置：相同任务输入和资源预算下三次独立 AR 运行
  - 结果：三次平均分 45.72、44.96、43.13，极差 2.59 分；但 40 题中有 19 题最高与最低分差至少 20 分；T36 三次分别为 49.59、95.76、76.00
  - 判断：总体均值稳定不代表单题研究质量稳定，同一智能体可能反复漏掉同一关键证据
- **按科学目标分组的 MG 增益** ｜ 状态：已报告
  - 设置：6 个智能体按五类科学目标统计 MG−AR 平均分差
  - 结果：机理说明 +7.93、选择性与竞争分析 +11.58、光谱解释 +15.78；结构与稳定性、性质比较两类方向因智能体而异
  - 判断：方法引导的收益随科学目标变化，不能一概而论
- **评委选择与评委数量消融** ｜ 状态：材料缺失
  - 设置：JudgeEval 比较 6 个模型评委与专家的一致性，并比较三评委面板与单个评委
  - 结果：单个评委 Qwen4-max 的 MAE 为 8.18、ρ = 0.925，优于三评委面板的 MAE 9.76、ρ = 0.901；不同评委对同一智能体的均值最多差 12.66 分
  - 判断：评委选择会影响绝对分和相对排名；论文未报告不同评委组合对主结果排序的系统消融
- **资源预算消融（如 96 小时或 2,000 次响应增减）** ｜ 状态：未报告
  - 设置：材料未提供改变预算的对照实验
  - 结果：材料未报告
  - 判断：无法判断预算变化对分数的影响
- **智能体脚手架（Codex CLI / Claude Code / Antigravity CLI）消融** ｜ 状态：未报告
  - 设置：不同模型使用不同脚手架，但材料未提供同一模型跨脚手架的对照
  - 结果：材料未报告
  - 判断：无法分离脚手架与模型本身对表现的贡献

这些分析合起来给出一个清晰图景：方法引导不是“万能补丁”。它能把平均分从 40.21 提到 49.42，但提升主要发生在智能体已经能部分处理的标准上（14.12/15.71），对完全不会的标准帮助很小（1.59 分）；同时 MG 还会让智能体在原本能得分的标准上失分（平均 6.49 分），所以净收益因智能体和问题而异。计算作业成功率与科学分的弱相关（ρ = 0.22）进一步说明，评估必须看“证据是否支撑结论”，而不是看“计算是否跑完”。独立运行分析则显示，即使总体均值稳定，单题质量仍可能大幅波动——Nex-N2.6 三次运行均值只差 2.59 分，但 19/40 题的分差至少 20 分。

**论文自述局限（材料中明确提到的限制）**

- 参考研究计划难以预见计算过程中出现的结构变化、冲突结果和新研究问题，因此方法引导不能替代对计算结果的持续分析和解释。
- 评分依赖模型评委，评委选择会影响相对排名（不同评委对同一智能体的均值最多差 12.66 分）；论文通过三评委各评三次来缓解，但未消除。
- 任务来自 2026 年期刊论文且要求有可重算的计算结论，筛选后仅 87 个候选、最终 40 个，覆盖范围受此限制。
- MG 模式只评估了 6 个智能体（优先选 AR 分数较低者），不是全部 14 个。
- 验证计算工作量（平均 11.04 小时/任务）和评估成本高，限制了任务规模。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在 40 个开放式计算化学问题上，14 个智能体的 AR 平均科学分为 13.54 到 64.67（满分 100）。
- 计算作业成功率（均值 82.45%）与科学分只有弱正相关（Spearman ρ = 0.22），作业全部正常结束也不保证结论可靠。
- 给 6 个智能体参考研究计划后，平均分从 40.21 升到 49.42（每任务 +9.21），但提升主要来自 AR 中已有部分得分的标准（14.12/15.71），且 MG 平均每任务失分 6.49。
- 即使有方法引导，部分智能体仍会漏掉检验假设必需的计算，或做出超出计算证据支持的推断。
- 均值相近的智能体在单题上差异显著（DeepSeek-v4.1-flash 与 Qwen4-max 每题平均绝对差 17.39 分），同一智能体独立运行的单题质量也可能大幅波动。

**结论成立的条件**

- 评估环境固定：48 核 CPU、无 GPU、96 小时和 2,000 次响应预算、禁止联网检索文献、GPT 系列推理强度为 Medium。
- 评分由三名模型评委各评三次后等权平均；评委与专家在 JudgeEval 上的排名相关为 0.901，但绝对分平均低 1.53 分。
- 任务限定为有可重算参考结论的计算化学问题，源论文结论本身经过验证计算确认。
- MG 结论基于 6 个智能体的配对比较，且这 6 个是优先从 AR 低分者中选出的。

**仍不确定或未覆盖的部分**

- 改变资源预算、推理强度或允许文献检索后，分数和结论如何变化，材料未系统报告。
- 不同评委组合或单个评委对主结果排序的影响，材料只给出 JudgeEval 的一致性数据，未做系统消融。
- 智能体脚手架与模型本身对表现的贡献无法分离（材料未报告跨脚手架对照）。
- 方法引导对全部 14 个智能体的效果未知（只评估了 6 个）。
- 基准未覆盖纯实验发现、需要在线文献检索的研究，以及没有可重算参考结论的开放探索。

> **带走一句话**
>
> 化学智能体已经能跑通不少计算，但“跑完计算”和“得出可靠结论”之间仍有明显鸿沟；评估自主研究能力，必须逐条检查结论背后的证据，而不是只看任务成功率。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** Abstract 第 5 句 — “Computational job success rates showed only a weak positive correlation with scientific scores.” 支持：计算作业成功率与科学分只有弱正相关，不能作为结论可靠性的代理指标。
- **[S2]** Abstract 第 6 句 — “Providing six of these agents with reference research plans raised their scores by an average of 9.21 points per task.” 支持：方法引导使 6 个智能体平均每任务提高 9.21 分。
- **[S3]** Introduction 第 5 段 — “Of the mean net gain of 9.21 points per task, only 1.59 points came from criteria on which the agents had scored zero in AR.” 支持：方法引导的收益集中在智能体已有部分得分的标准上，对完全不会的标准帮助很小。
- **[S4]** Results §3 第 2 段 — “Across the 560 AR outputs, the computational job success rate averaged 82.45% (Fig. 5c) and showed only a weak positive correlation with the scientific score (Spearman ρ = 0.22” 支持：AR 模式下 560 个输出的作业成功率均值 82.45%，与科学分 Spearman ρ = 0.22。
- **[S5]** Results §3 第 2 段 — “Even among the 38 outputs for which all computational jobs terminated normally, scientific scores ranged from 2.91 to 99.50.” 支持：即使全部计算作业正常结束，科学分仍可从 2.91 到 99.50，说明作业成功不等于结论可靠。
- **[S6]** Results §3 第 4 段 — “DeepSeek-v4.1-flash and Qwen4-max averaged 51.82 and 51.70 points, respectively, yet the mean absolute difference between their scores was 17.39 points per task.” 支持：均值相近的智能体在单题上差异显著。
- **[S7]** Results §4 第 1 段 — “Across these pairs, the mean scientific score rose from 40.21 in AR to 49.42 in MG, a gain of 9.21 points per task (Fig. 6a).” 支持：6 个智能体配对比较中，MG 相对 AR 平均每任务提高 9.21 分。
- **[S8]** Results §4 第 3 段 — “Across the six agents, gross gains averaged 15.71 points per task, of which 14.12 came from criteria on which agents had already earned credit in AR and only 1.59 from criteria on which they had scored zero.” 支持：MG 毛增益 15.71 分中 14.12 分来自 AR 已有得分的标准，仅 1.59 分来自 AR 得零分的标准。
- **[S9]** Results §4 第 3 段 — “Losses averaged 6.49 points per task across the six agents.” 支持：MG 模式下智能体平均每任务失分 6.49 分，净收益取决于得失之差。
- **[S10]** Results §3 第 5 段 — “Mean scores in the three runs were 45.72, 44.96 and 43.13, a range of 2.59 points. Yet on 19 of the 40 tasks, the highest and lowest scores differed by at least 20 points.” 支持：Nex-N2.6 三次独立运行均值稳定但单题波动大。
- **[S11]** Results §2 第 2 段 — “In pairwise comparisons of the five outputs for each task, the panel and the experts agreed on the ordering of 74 of 80 pairs (92.5%).” 支持：三评委面板与专家在 80 对任务内比较中 74 对排序一致。
- **[S12]** Results §3 第 1 段 — “In AR, the 14 agents’ mean scientific scores across the 40 tasks ranged from 13.54 to 64.67 (Fig. 5a and Supplementary Fig. S3a).” 支持：AR 模式下 14 个智能体平均科学分范围为 13.54 到 64.67。
- **[S13]** Results §3 第 1 段 — “Increasing reasoning effort from Medium to High raised the mean scores of GPT-6-astra and GPT-6.1-sol by 18.34 and 9.76 points, respectively” 支持：推理强度从 Medium 提到 High 会显著提高两个 GPT 智能体的分数。
- **[S14]** Results §4 第 2 段 — “Across 240 matched agent–task pairs, MG scores exceeded AR scores in 161 cases and fell below them in 79.” 支持：240 对配对中 MG 高于 AR 的有 161 对、低于的有 79 对。
- **[S15]** Results §4 第 3 段 — “All six agents improved their mean scores on tasks requiring mechanistic explanation, analysis of selectivity and competition, or spectral interpretation, with overall mean gains of 7.93, 11.58 and 15.78 points, respectively.” 支持：方法引导的收益随科学目标变化：机理说明 +7.93、选择性与竞争分析 +11.58、光谱解释 +15.78。
- **[S16]** Results §1 第 3 段 — “Validation time normalised to 48 CPU cores averaged 11.04 h per task and ranged from 0.22 to 68.90 h” 支持：验证计算在 48 核上平均每任务 11.04 小时，范围 0.22 到 68.90 小时。
- **[S17]** Results §1 第 4 段 — “We defined 280 criteria in total, with 3 to 13 criteria and a maximum of 100 points per task” 支持：40 个任务共 280 条评分标准，每题 3 到 13 条、满分 100 分。
- **[S18]** Results §2 第 1 段 — “Spearman’s rank correlations between the scores of the six model judges and those of the experts ranged from 0.754 to 0.925.” 支持：六个模型评委与专家评分的 Spearman 相关在 0.754 到 0.925 之间。
- **[S19]** Results §2 第 1 段 — “Qwen4-max had the highest rank correlation (ρ = 0.925) and the lowest mean absolute error (8.18 points).” 支持：单个评委 Qwen4-max 的排名相关最高、平均绝对误差最低。
- **[S20]** Results §2 第 2 段 — “In JudgeEval, the equally weighted mean of the three judges’ scores had a rank correlation of 0.901 with expert scores and was 1.53 points lower on average.” 支持：三评委面板与专家排名相关 0.901，平均低 1.53 分。
- **[S21]** Results §3 第 3 段 — “Across the eight research topics, mean scores were highest for tasks on excited states (65.42 points) and lowest for those on stereoselectivity and retention of configuration (30.76 points).” 支持：不同研究主题的平均分差异大：激发态 65.42，立体选择性与构型保持 30.76。
- **[S22]** Results §3 第 2 段 — “In the study of alkoxyamine substitution reactions (T22)[26], 307 of the 318 jobs run by MiniMax-M3 terminated normally, yet the agent scored only 29.20 points.” 支持：作业大量正常结束仍可能只得低分，说明关键证据缺失。
- **[S23]** Results §4 第 1 段 — “Mean gains by agent ranged from 3.15 to 12.05 points.” 支持：方法引导的增益因智能体而异，范围 3.15 到 12.05 分。
- **[S24]** Results §4 第 3 段 — “Qwen3.8-flash and Gemini-3.8-flash gained similar numbers of points per task on average (13.47 and 13.32), but Qwen3.8-flash lost nearly twice as many points as Gemini-3.8-flash (10.32 and 5.27), leaving net gains of 3.15 and 8.05 points, respectively.” 支持：毛增益相近时，失分差异导致净增益不同。
- **[S25]** Results §4 第 4 段 — “The MG score was above this range on 16 of the 40 tasks, within it on 19 and below it on 5” 支持：Nex-N2.6 的 MG 分数在 40 题中 16 题高于三次 AR 运行范围、19 题在范围内、5 题低于范围。
- **[S26]** Results §5 第 2 段 — “Claude Opus-5.5 scored 96.58 points on this task but was inconsistent in judging what its computational evidence could establish” 支持：即使总分很高的输出也可能包含推理错误。
- **[S27]** Discussion 第 3 段 — “A research plan can specify which reaction pathways or molecular properties to investigate, but it is difficult to anticipate structural changes, conflicting results and new research questions that may arise during calculations.” 支持：论文自述局限：参考研究计划难以预见计算过程中的新情况。
- **[S28]** Discussion 第 4 段 — “Even research outputs with high overall scores can contain individual errors of inference.” 支持：高总分输出仍可能含推理错误，需逐条检查结论与证据。
- **[S29]** Methods · Agents and computational environment — “We allocated 48 logical CPU cores and 200 GiB of memory per run, shared across concurrent jobs. Scientific calculations used no GPUs.” 支持：实验条件：每次运行 48 逻辑 CPU 核、200 GiB 内存、无 GPU。
- **[S30]** Methods · Agents and computational environment — “In both modes, the budget per run was 96 h and 2,000 model responses (Fig. 4d and Supplementary Information, sections S3.2–S3.4), of which 1 h and 100 responses were reserved for compiling results and submitting the report.” 支持：实验条件：每次运行预算 96 小时和 2,000 次模型响应，其中 1 小时和 100 次响应留给写报告。
- **[S31]** Methods · Research modes and paired comparisons — “Given the cost of evaluation, we selected six of these agents for MG on the same tasks, prioritising those with relatively low AR scores.” 支持：MG 只评估 6 个智能体，且优先选 AR 分数较低者。
- **[S32]** Methods · Scoring rubric for research outputs — “For a research output on task $i$ , the total score assigned by judge $j$ in scoring round $r$ was” 支持：评分公式的出处：任务 i 上评委 j 第 r 轮的总分定义。
- **[S33]** Methods · Judge evaluation and scoring in the main experiment — “To reduce the influence of individual judges’ biases and variation between scoring rounds, each of the three judges independently scored each output three times in the main experiment.” 支持：主实验中每位评委对每个输出独立评三次，以降低评委偏见和轮次波动。
- **[S34]** Results §1 第 2 段 — “For example, in the task on iron-catalysed asymmetric hydrogenation of acylsilanes (T03)[34], agents must predict the absolute configuration of the major product, explain the origin of stereoselectivity and elucidate the catalytic mechanism and the key steps affecting catalytic turnover.” 支持：贯穿例子 T03 的任务要求。
- **[S35]** Results §1 第 2 段 — “In MG, agents receive a reference research plan covering CO ligand dissociation, H2 activation, competing hydrogen transfer pathways, alcohol release and catalyst regeneration (Fig. 2d).” 支持：T03 在 MG 模式下获得的参考研究计划内容。
- **[S36]** Results §3 第 3 段 — “Across the 14 agents, the mean score was 10.70 out of 30 for the catalytic mechanism (three criteria) and 2.17 out of 25 for control of catalytic turnover (two criteria).” 支持：T03 上 14 个智能体在催化机理和催化周转控制两项要求上的平均得分。
- **[S37]** Results §3 第 3 段 — “The single criterion for assigning the absolute configuration of the major product yielded a mean score of 3.20 out of 20.” 支持：T03 上主产物绝对构型判断的平均得分仅 3.20/20。
- **[S38]** Results §4 第 4 段 — “For the initial oxidation mechanism alone, Nex-N2.6 scored 14.11–16.74 out of 50 across the three AR runs and 46.13 out of 50 in the MG run” 支持：T21 初始氧化机理上，Nex-N2.6 三次 AR 得 14.11–16.74/50，MG 得 46.13/50。
- **[S39]** Results §5 第 1 段 — “The calculated free energy of chloride binding was 4.89 kcal mol−1 lower for A than for B (Fig. 7b), consistent with stabilisation of chloride through two-site halogen bonding[3].” 支持：T08 中 GPT-6.1-sol 计算出 A 的氯离子结合自由能比 B 低 4.89 kcal mol−1。
- **[S40]** Results §5 第 2 段 — “Claude Opus-5.5 scored 96.58 points on this task but was inconsistent in judging what its computational evidence could establish (Fig. 7c,d).” 支持：T08 上 Claude Opus-5.5 得 96.58 分，但对证据能确立什么判断不一致。
- **[S41]** Results §3 第 4 段 — “In the study of the mechanism of luminescence in binary systems (T36)[25], Nex-N2.6 examined four donor–acceptor pairs in all three runs and scored 49.59, 95.76 and 76.00 points, respectively.” 支持：T36 上 Nex-N2.6 三次运行得分 49.59、95.76、76.00，单题波动大。
- **[S42]** Results §4 第 2 段 — “In the study of the thermal rearrangement of cyclopropane-bridged polyenes (T18)[10], both the number of computational jobs and the effective evaluation time increased with method guidance for MiniMax-M3.1-Flash and Qwen3.8-flash. Yet MiniMax-M3.1-Flash gained 72.2 points and Qwen3.8-flash lost 38.1 points” 支持：T18 上方法引导使两个智能体计算量都增加，但一个得 72.2 分、另一个失 38.1 分。
- **[S43]** Results §4 第 2 段 — “In the study of gas-phase ring formation from SiN and isoprene (T24)[19], the direction of the score change was reversed for both agents. MiniMax-M3.1-Flash lost 23.7 points and Qwen3.8-flash gained 19.7 points.” 支持：T24 上两个智能体的分数变化方向与 T18 相反，说明方法引导效果依赖具体问题。
- **[S44]** Results §4 第 3 段 — “On structure and stability tasks, the former gained 26.03 points and the latter lost 4.66 points. On property comparison tasks, the former lost 3.38 points and the latter gained 17.84 points.” 支持：结构与稳定性、性质比较两类任务上，方法引导的方向因智能体而异。
- **[S45]** Results §3 第 1 段 — “Claude Opus-5.5, GPT-6-astra and GPT-6.1-sol averaged 64.67, 62.29 and 60.96 points, respectively.” 支持：AR 模式下得分最高的三个智能体及其平均分。
- **[S46]** Results §3 第 1 段 — “For example, Kimi-K3.1-pro averaged 34.44 points but scored 97.36 for its analysis of constitutional isomers (T16)[41] and 80.67 for its study of the nonlinear optical properties of helicenes (T30)[15].” 支持：低均值智能体也能在个别任务上得高分，说明均值掩盖单题差异。
- **[S47]** Results §3 第 2 段 — “MiniMax-M3 and Nex-N2.6 averaged 43.23 and 45.72 points, respectively. Per task, MiniMax-M3 used an average of 1,784 model responses and ran 177 computational jobs, compared with 301 responses and 102 jobs for Nex-N2.6” 支持：均值相近的智能体资源使用差异巨大。
- **[S48]** Results §3 第 4 段 — “In the study of the initial oxidation mechanism (T21)[40], Nex-N2.6 failed to compare the barriers for the two competing pathways adequately in any of the three runs and scored between 33.88 and 38.38 points” 支持：T21 上 Nex-N2.6 三次 AR 运行都未能充分比较两条竞争路径的能垒。
- **[S49]** Results §4 第 4 段 — “In the MG run, Nex-N2.6 calculated electronic energy barriers of 24.73 and 16.28 kcal mol−1, respectively, relative to the same reactant complex and verified the connectivity of the pathways using intrinsic reaction coordinate calculations.” 支持：T21 的 MG 运行中 Nex-N2.6 算出两条路径能垒 24.73 和 16.28 kcal mol−1 并验证了路径连接性。
- **[S50]** Results §5 第 2 段 — “Claude Opus-5.5 and GPT-6.1-sol scored 29.76 and 30.00 out of 30, respectively, for explaining the difference in activity between A and B.” 支持：T08 上两个智能体在解释 A/B 活性差异上分别得 29.76 和 30.00/30。
- **[S51]** Results §5 第 2 段 — “For the activity difference between catalysts C and D, which have different linkers, the two agents scored 23.10 and 14.72 out of 25, respectively (Fig. 7c).” 支持：T08 上 C/D 活性差异解释得分分别为 23.10 和 14.72/25。
- **[S52]** Results §5 第 2 段 — “GPT-6.1-sol found that in the monodentate binding mode, the chloride binding free energy was about 0.83 kcal mol−1 lower for D than for C.” 支持：T08 中 GPT-6.1-sol 发现单齿模式下 D 的氯离子结合自由能比 C 低约 0.83 kcal mol−1。
- **[S53]** Results §5 第 3 段 — “Claude Opus-5.5 scored 96.58 points on this task but was inconsistent in judging what its computational evidence could establish (Fig. 7c,d).” 支持：T08 上 Claude Opus-5.5 总分 96.58 但对证据能确立什么判断不一致。
- **[S54]** Results §5 第 3 段 — “The agent thus recognised the limitations of static calculations for explaining time-dependent yields but failed to distinguish the conformer distribution at thermodynamic equilibrium from a kinetically trapped distribution.” 支持：T08 中 Claude Opus-5.5 未能区分热力学平衡构象分布与动力学冻结分布。
- **[S55]** Results §3 第 3 段 — “In the study of the mechanism of luminescence in binary systems (T36)[25], the 14 agents averaged 34.60 points for explaining the effect of the donor on luminescence and 19.73 points for explaining the origin of luminescence in these systems (40 points each).” 支持：T36 上 14 个智能体在两项要求上分别得 34.60 和 19.73/40。
- **[S56]** Results §3 第 4 段 — “In the first run, the agent reported only singlet excitation energies for the four binary systems. In the second, it compared singlet and triplet energies and analysed the direction of charge transfer using orbital compositions.” 支持：T36 三次运行中 Nex-N2.6 获得的证据不同，解释质量随之变化。
- **[S57]** Results §3 第 4 段 — “In the third, it again calculated energies for both types of excited state, but bonds rearranged in two of the models during geometry optimisation.” 支持：T36 第三次运行中两个模型在几何优化时键发生重排，结果不再能解释原体系。
- **[S58]** Results §4 第 4 段 — “The MG score was above this range on 16 of the 40 tasks, within it on 19 and below it on 5 (Supplementary Fig. S7c).” 支持：Nex-N2.6 的 MG 分数在 40 题中 16 题高于三次 AR 运行范围、19 题在范围内、5 题低于范围。
- **[S59]** Results §4 第 4 段 — “Whether the subsequent hydrogen transfer involved an energy barrier remained unresolved.” 支持：T21 中后续氢转移是否涉及能垒仍未解决，说明方法引导只解决部分问题。
- **[S60]** Results §5 第 1 段 — “DeepSeek-v4-pro inferred the binding mode from structural features of the free catalyst, including the I···I distance, without directly modelling the catalyst–chloride complex.” 支持：T08 中 DeepSeek-v4-pro 未直接建模催化剂–氯离子复合物，仅从自由催化剂结构推断结合模式。
- **[S61]** Results §5 第 1 段 — “To assess the electrophilicity of the iodine sites, the agent mistakenly used the atomic charges calculated for carbon atoms (Supplementary Information, section S8.2).” 支持：T08 中 DeepSeek-v4-pro 误用碳原子电荷评估碘位点亲电性。
- **[S62]** Results §5 第 1 段 — “Claude Opus-5.5 obtained a similar difference in binding free energy (5.05 kcal mol−1).” 支持：T08 中 Claude Opus-5.5 得到与 GPT-6.1-sol 相近的结合自由能差 5.05 kcal mol−1。
- **[S63]** Results §5 第 2 段 — “In the bidentate mode, the two catalysts had nearly identical binding free energies (Fig. 7d and Supplementary Information, section S8.2).” 支持：T08 中双齿模式下 C 和 D 的结合自由能几乎相同。
- **[S64]** Results §5 第 2 段 — “Assessing the accessibility of such geometries also requires information on conformer populations in solution and barriers to conformational interconversion.” 支持：T08 中评估双位点结合几何的可及性还需要溶液构象分布和构象互变能垒信息。
- **[S65]** Results §5 第 3 段 — “In comparing C and E, the agent noted that static calculations of initial activation could not explain why E gave a higher yield than C at 8 h but lower yields at both 6 h and 12 h. It explicitly identified this discrepancy as unresolved.” 支持：T08 中 Claude Opus-5.5 明确将 C/E 产率差异标为未解决。
- **[S66]** Results §5 第 3 段 — “Slow interconversion means that a sample may retain its conformer distribution from before cooling. The fraction actually trapped also depends on how the sample was prepared and cooled.” 支持：T08 中慢互变意味着样品可能保留冷却前的构象分布，实际冻结比例取决于制备和冷却方式。
- **[S67]** Results §5 第 3 段 — “The agent thus recognised the limitations of static calculations for explaining time-dependent yields but failed to distinguish the conformer distribution at thermodynamic equilibrium from a kinetically trapped distribution.” 支持：T08 中 Claude Opus-5.5 未能区分热力学平衡构象分布与动力学冻结分布。
- **[S68]** Results §3 第 4 段 — “In the study of the mechanism of luminescence in binary systems (T36)[25], Nex-N2.6 examined four donor–acceptor pairs in all three runs and scored 49.59, 95.76 and 76.00 points, respectively.” 支持：T36 上 Nex-N2.6 三次运行得分 49.59、95.76、76.00，单题波动大。
- **[S69]** Results §3 第 4 段 — “In the first run, the agent reported only singlet excitation energies for the four binary systems. In the second, it compared singlet and triplet energies and analysed the direction of charge transfer using orbital compositions.” 支持：T36 三次运行中 Nex-N2.6 获得的证据不同，解释质量随之变化。
- **[S70]** Results §3 第 4 段 — “In the third, it again calculated energies for both types of excited state, but bonds rearranged in two of the models during geometry optimisation.” 支持：T36 第三次运行中两个模型在几何优化时键发生重排，结果不再能解释原体系。
- **[S71]** Results §4 第 4 段 — “The MG score was above this range on 16 of the 40 tasks, within it on 19 and below it on 5 (Supplementary Fig. S7c).” 支持：Nex-N2.6 的 MG 分数在 40 题中 16 题高于三次 AR 运行范围、19 题在范围内、5 题低于范围。
- **[S72]** Results §4 第 4 段 — “Whether the subsequent hydrogen transfer involved an energy barrier remained unresolved.” 支持：T21 中后续氢转移是否涉及能垒仍未解决，说明方法引导只解决部分问题。
- **[S73]** Results §5 第 1 段 — “DeepSeek-v4-pro inferred the binding mode from structural features of the free catalyst, including the I···I distance, without directly modelling the catalyst–chloride complex.” 支持：T08 中 DeepSeek-v4-pro 未直接建模催化剂–氯离子复合物，仅从自由催化剂结构推断结合模式。
- **[S74]** Results §5 第 1 段 — “To assess the electrophilicity of the iodine sites, the agent mistakenly used the atomic charges calculated for carbon atoms (Supplementary Information, section S8.2).” 支持：T08 中 DeepSeek-v4-pro 误用碳原子电荷评估碘位点亲电性。
- **[S75]** Results §5 第 1 段 — “Claude Opus-5.5 obtained a similar difference in binding free energy (5.05 kcal mol−1).” 支持：T08 中 Claude Opus-5.5 得到与 GPT-6.1-sol 相近的结合自由能差 5.05 kcal mol−1。
- **[S76]** Results §5 第 2 段 — “In the bidentate mode, the two catalysts had nearly identical binding free energies (Fig. 7d and Supplementary Information, section S8.2).” 支持：T08 中双齿模式下 C 和 D 的结合自由能几乎相同。
- **[S77]** Results §5 第 2 段 — “Assessing the accessibility of such geometries also requires information on conformer populations in solution and barriers to conformational interconversion.” 支持：T08 中评估双位点结合几何的可及性还需要溶液构象分布和构象互变能垒信息。
- **[S78]** Results §5 第 3 段 — “In comparing C and E, the agent noted that static calculations of initial activation could not explain why E gave a higher yield than C at 8 h but lower yields at both 6 h and 12 h. It explicitly identified this discrepancy as unresolved.” 支持：T08 中 Claude Opus-5.5 明确将 C/E 产率差异标为未解决。
- **[S79]** Results §5 第 3 段 — “Slow interconversion means that a sample may retain its conformer distribution from before cooling. The fraction actually trapped also depends on how the sample was prepared and cooled.” 支持：T08 中慢互变意味着样品可能保留冷却前的构象分布，实际冻结比例取决于制备和冷却方式。
- **[S80]** Results §5 第 3 段 — “The agent thus recognised the limitations of static calculations for explaining time-dependent yields but failed to distinguish the conformer distribution at thermodynamic equilibrium from a kinetically trapped distribution.” 支持：T08 中 Claude Opus-5.5 未能区分热力学平衡构象分布与动力学冻结分布。

**论文自述局限**

- 参考研究计划难以预见计算过程中出现的结构变化、冲突结果和新研究问题，因此方法引导不能替代对计算结果的持续分析和解释。
- 评分依赖模型评委，评委选择会影响相对排名（不同评委对同一智能体的均值最多差 12.66 分）；论文通过三评委各评三次来缓解，但未消除。
- 任务来自 2026 年期刊论文且要求有可重算的计算结论，筛选后仅 87 个候选、最终 40 个，覆盖范围受此限制。
- MG 模式只评估了 6 个智能体（优先选 AR 分数较低者），不是全部 14 个。
- 验证计算工作量（平均 11.04 小时/任务）和评估成本高，限制了任务规模。

**建议后续验证**

- 在相同任务上改变资源预算（如 96 小时或 2,000 次响应增减）和推理强度，检验分数与结论的稳健性。
- 对全部 14 个智能体做 MG 配对评估，检验方法引导的收益是否因智能体选择而偏倚。
- 系统比较不同评委组合（包括单个评委与三评委面板）对主结果排序的影响。
- 在同一模型上更换智能体脚手架，分离脚手架与模型本身对表现的贡献。
- 在允许联网检索文献或提供更多领域知识的条件下重跑，检验基准结论的适用边界。
- 对高总分输出逐条复核推理错误，检验“总分高但个别结论不可靠”的普遍程度。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![（Uncaptioned image）](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48285/fig-01.png)

*图 1（原文未提供图注） ｜ 出处：https://arxiv.org/html/2612.48285v1/fig1.png*

![（Uncaptioned image）](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48285/fig-02.png)

*图 2（原文未提供图注） ｜ 出处：https://arxiv.org/html/2612.48285v1/fig2.png*

![（Uncaptioned image）](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48285/fig-03.png)

*图 3（原文未提供图注） ｜ 出处：https://arxiv.org/html/2612.48285v1/fig4.png*

![（Uncaptioned image）](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48285/fig-04.png)

*图 4（原文未提供图注） ｜ 出处：https://arxiv.org/html/2612.48285v1/fig5.png*

![（Uncaptioned image）](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48285/fig-05.png)

*图 5（原文未提供图注） ｜ 出处：https://arxiv.org/html/2612.48285v1/fig6.png*

![（Uncaptioned image）](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48285/fig-06.png)

*图 6（原文未提供图注） ｜ 出处：https://arxiv.org/html/2612.48285v1/fig7.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
