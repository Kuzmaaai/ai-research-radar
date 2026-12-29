# CroTab: Cross-Rendering Self-Distillation for Robust Table Reasoning

> 单篇精读 · SINGLE

**核心主张：**跨渲染自蒸馏：只对齐答案与证据，让推理路径自由，提升表格推理鲁棒性。

- 作者：Shenghao Ye、Wang Luo、Yue Yu、Yu Guo、Shuangwu Chen、Xiaobin Tan、Jian Yang
- 机构：未注明
- 发布时间：2026-12-27
- 来源：arXiv preprint · cs.CL
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.CL
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.43552v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

表格推理是 LLM 在数据分析、金融决策、科研等场景中的基础能力。但表格是二维行列结构，必须先序列化成一维 token 序列才能被文本 LLM 处理。问题在于：同一张表可以写成 Markdown、HTML、JSON、LaTeX 等不同格式，行列顺序也可以重排而不改变内容。论文把这些表面形式统称为 table rendering。

论文的实证分析给出三个观察：第一，先进 LLM 在不同渲染下准确率差距明显，HiTab 上四个模型差距在 7.6 到 12.6 个点之间；第二，差距源于严重的跨渲染不一致，平均 58.2% 的样本属于 inconsistent，即模型既不是全对也不是全错；第三，oracle accuracy（至少一种渲染答对的比例）远高于平均准确率，说明能力存在但被渲染差异压制。

更关键的是，不同渲染下的能力是互补的：一个渲染答错的样本，另一个渲染往往能答对。这自然引出一个想法：让模型在不同渲染之间向自己学习。这篇论文值得读，是因为它把“渲染敏感性”从现象分析推进到一个训练时自蒸馏框架，并且只对齐跨渲染不变的部分，而不是强行统一推理路径。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 LLM 基础能力中的表格推理鲁棒性研究线，具体是跨渲染（cross-rendering）设定下的表格问答。它不改变输入格式，也不在推理时做集成投票，而是在训练阶段让模型学会对同一张表的多种表面形式给出一致且正确的答案。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 一个渲染 x = ρ_{f,π}(T) 加自然语言问题 q；渲染由格式 f ∈ {Markdown, HTML, JSON, LaTeX} 与答案行位置 π ∈ {top, middle, bottom} 组合，共 12 种 |
| 输出 | 答案 ŷ，以及训练时要求模型在  thinking 内给出 anchor（证据行列）和推理路径 |
| 成功标准 | mean：12 种渲染上的平均准确率；flip：12 种渲染下答案不一致的问题比例，越低越好 |
| 理想性质 | 无论读到 T 的哪种渲染，都应返回同一个正确答案 |

论文在四个基准（HiTab、WikiTQ、SQA、Open-WikiTable）和四个 8B/9B 级指令微调骨干（Qwen3-8B、Llama-3.1-8B、Gemma-2-9B、Ministral-8B）上评估，所有方法共享同一套训练配方和同一套 number-aware 答案匹配器。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有工作已经系统测量了渲染偏差，但大多停留在“发现偏差”层面。论文在 Related Work 中把既有路线归为几类：基准与分析类工作测量偏差但不消除；方法类工作要么挑选有利格式、要么从固定位置迁移、要么做跨格式蒸馏处理知识冲突、要么用图结构或结构感知编码器替代线性化。这些做法要么依赖固定教师，要么改变输入表示，要么没有区分响应中哪些部分可跨渲染迁移。

**前作路线与局限**

- 基准与分析类（Table Meets LLM、TAP4LLM、TabVerse 等）：系统测量格式与证据位置敏感性，但只测量偏差，不消除偏差。
- 固定格式/固定位置迁移类：挑选一个有利格式或从固定位置蒸馏，但论文发现 favorable renderings 在样本间分布均匀（每种占 5.4%–11.8%，均匀份额为 8.3%），固定教师对大多数样本都不合适。
- 跨格式蒸馏类（如 Multi-format KD）：把两个渲染的答案绑在一起，但没有把监督锚定到表格证据上，论文主表中其 flip 仍高于 CroTab。
- 结构感知/图表示类：用图或结构编码器替代线性化，改变了输入表示或模型结构，而 CroTab 保持输入格式和解码流程不变。
- 通用自蒸馏类（STaR、rationale distillation 等）：迁移整个响应或策略，但论文发现推理路径跨渲染一致性最多只有 4.5%，直接迁移会注入位置混淆。

> **缺口一句话**
>
> 现有方法要么只测量渲染偏差、要么用固定教师或整段响应迁移，没有回答“响应中哪部分能跨渲染安全迁移、每个样本该由哪个渲染来教”这两个问题。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的改动逻辑是：先拆解一个正确响应，看哪些部分在渲染变化下保持不变。答案不变；证据单元格在坐标翻译后不变（73%–87% 的响应对识别出相同证据单元格）；推理路径最多只有 4.5% 一致，因为它依赖渲染特定的行列位置。因此，跨渲染可迁移的是答案和证据，不可迁移的是推理路径。

> **为什么改这个环节**
>
> 与其强行让所有渲染共享同一条推理链（会注入位置混淆），不如只对齐跨渲染不变的部分——答案分布和规范化证据集合——而让每个渲染保留自己的推理路径。这样既传递了能力，又不破坏渲染特定的布局理解。

第二个改动是教师选择。论文发现 favorable renderings 在样本间分散，没有固定渲染能稳定当教师，因此对每个样本动态地从它答对的渲染中选教师，并用锚点一致性过滤掉“答对但指错单元格”的教师。

> **借力点、代价与适用边界**
>
> 借力点是模型自身在有利渲染下的正确输出，不需要外部大教师；代价是训练时要对每个样本跑 12 种渲染并做锚点重写，推理时则只读一种渲染、成本不变。适用边界：需要模型在至少一种渲染下答对（K+ 为空的样本被丢弃），且依赖答案匹配器判断正确性；论文未报告在无金标答案场景下的表现。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

CroTab 是一个跨渲染自蒸馏框架，分四个阶段：知识分解、动态教师选择、目标构造、跨渲染蒸馏。核心思想是：一个渲染改变表格布局，从而改变推理路径，但不改变答案和答案所依赖的证据。因此只对齐答案和证据，推理路径自由。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 知识分解 | 渲染 x_k 与问题 q | 响应 o_k = (c_k, g_k, ŷ_k)：推理路径、表格锚点、答案 |
| 动态教师选择 | 冻结的 warm-up 模型 p_{θ0} 在 12 种渲染上的输出 | 教师集合 S+（答对且锚点一致的渲染） |
| 目标构造 | S+ 中各教师的答案分布与锚点 | 共享答案目标 ȳ、软锚点 ā、共识锚点 a*、各渲染重写后的推理目标 c_k* |
| 跨渲染蒸馏 | 学生模型 p_θ 与上述目标 | 在 12 种渲染上同时优化锚点、答案、推理三项损失 |

**操作步骤**

1. **知识分解与格式预热**：要求模型在  thinking 内用 &lt;anchor&gt; 标签列出推理依赖的行列，输出 o_k = (c_k, g_k, ŷ_k)。由于基座模型不会自发遵循该协议，先在训练数据子集上提示，保留答案正确且锚点有效的响应作为种子集 D_seed，做短 SFT 得到 warm-up 模型 p_{θ0}。预热只固定输出格式，不做跨渲染蒸馏。
2. **动态教师选择**：冻结 p_{θ0}，让它回答样本的全部 K=12 种渲染，按答案匹配器分成 K+（答对）和 K-（答错）。K+ 为空的样本丢弃。再过滤：只保留锚点非空、属于 Ω(T) 且与至少一个其他教师锚点有交集的渲染，得到 S+。
3. **目标构造**：答案目标：对 S+ 中各教师在归一化答案 y 上的分布 z_k 取平均，得到 ȳ。锚点目标：把各教师锚点映射到规范标识符 Ω(T) 后取平均得到软锚点 ā，阈值 τ=1/2 得到共识锚点 a*。推理目标：选长度归一化答案似然最高的教师 k* 作为参考，把 a* 映射到每个渲染的布局得到 g_k*；已遵循 g_k* 的教师轨迹保留，其余由冻结模型重写，并通过三项检查（只引用可见单元格、锚定共识证据、答案匹配金标）才接受。
4. **跨渲染蒸馏**：学生从 p_{θ0} 初始化，在 12 种渲染上同时优化三项损失：锚点用 BCE（在规范标识符坐标系中比较），答案用 KL（教师分布 ȳ 对学生分布），推理用 token 级 CE（只算推理段）。三项在具有完整目标的渲染 V 上平均，λ=β=0.3。

**公式**

```text
L = (1/|V|) Σ_{k∈V} (λ L_anchor^k + β L_answer^k + L_reason^k)
```

**白话：**白话解释：对每个有完整目标的渲染 k，把锚点损失（BCE，比较软锚点 ā 与学生锚点概率）、答案损失（KL，比较教师平均分布 ȳ 与学生答案分布）、推理损失（CE，比较该渲染自己的重写轨迹 c_k* 与学生推理分布）加权求和，再在渲染间平均。λ 和 β 是锚点与答案项的权重，推理项权重为 1。只有锚点和答案跨渲染绑定，推理路径每个渲染各自自由。

> **贯穿例子：一张 3 行 2 列表的跨渲染蒸馏**
>
> 假设表 T 有列“城市/人口”，行是北京、上海、广州，问题是“上海的人口是多少？”。在 Markdown 格式且答案行在顶部时，模型答对，锚点指向“上海”行和“人口”列；在 HTML 格式且答案行在底部时，模型答错。CroTab 的做法：冻结模型在 12 种渲染上跑一遍，发现 Markdown-top、JSON-middle 等若干渲染答对，它们的锚点经 μ_k 映射到规范标识符后都包含“上海”行和“人口”列，于是进入 S+。答案分布取平均得到 ȳ；锚点平均后阈值化得到 a* = {上海行, 人口列}。对 HTML-bottom 这个答错渲染，把 a* 映射回它的可见坐标得到 g_k*，让冻结模型基于参考轨迹重写一条适配 HTML-bottom 布局的推理路径，检查通过后作为该渲染的推理目标。训练时，学生在 HTML-bottom 下被要求锚点指向同一组规范标识符、答案分布接近 ȳ，但推理路径按 HTML-bottom 的布局自己写。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：四个指令微调骨干（Qwen3-8B、Llama-3.1-8B、Gemma-2-9B、Ministral-8B），四个表格问答基准（HiTab、WikiTQ、SQA、Open-WikiTable），每个问题构造 12 种渲染。所有训练方法全量微调 2 个 epoch，λ=β=0.3，所有骨干和基准共享同一配方。基线包括 Base、SeqKD、SFT、Multi-format KD。指标为 mean（12 种渲染平均准确率）和 flip（12 种渲染下答案不一致的问题比例）。每个模型训练一次、解码三次，flip 在每次解码内计算后取三次平均。

*主结果（Table 1 摘录：四个骨干的平均列，mean ↑ / flip ↓）*

| 骨干 | 方法 | Average mean ↑ | Average flip ↓ |
| --- | --- | --- | --- |
| Qwen3-8B | Base | 67.5 | 54.8 |
| Qwen3-8B | SeqKD | 73.0 | 45.6 |
| Qwen3-8B | SFT | 76.4 | 42.2 |
| Qwen3-8B | Multi-fmt KD | 75.3 | 37.0 |
| Qwen3-8B | CroTab | 78.4 | 33.1 |
| Llama-3.1-8B | Base | 55.2 | 69.5 |
| Llama-3.1-8B | SFT | 69.1 | 53.3 |
| Llama-3.1-8B | Multi-fmt KD | 68.4 | 46.7 |
| Llama-3.1-8B | CroTab | 73.8 | 43.1 |
| Gemma-2-9B | Base | 62.7 | 58.7 |
| Gemma-2-9B | SFT | 73.3 | 44.7 |
| Gemma-2-9B | Multi-fmt KD | 71.9 | 40.0 |
| Gemma-2-9B | CroTab | 76.9 | 35.9 |
| Ministral-8B | Base | 60.7 | 61.5 |
| Ministral-8B | SFT | 72.9 | 47.6 |
| Ministral-8B | Multi-fmt KD | 71.9 | 42.6 |
| Ministral-8B | CroTab | 76.1 | 37.6 |

数字解读：在四个骨干上，CroTab 的平均准确率都高于最强基线，平均提升 2.0 到 4.7 个点；flip 降低 3.6 到 5.0 个点。以 Qwen3-8B 为例，CroTab 的 mean 78.4 高于 SFT 的 76.4 和 Multi-fmt KD 的 75.3，flip 33.1 低于 Multi-fmt KD 的 37.0。论文指出，32 个逐基准单元格中有 4 个落在最佳基线一个标准差以内，但没有一个改变两个平均列上的领先方法或领先幅度。

> **读数字前先看条件**
>
> 这些数字是在 12 种受控渲染（4 格式 × 3 位置）上、用同一套 number-aware 答案匹配器、每个模型解码三次后取平均得到的。mean 是 12 种渲染的平均，不是单一格式上的准确率；flip 衡量的是同一问题在 12 种渲染下答案不一致的比例。论文未报告在训练未见的渲染组合上的主表数字（泛化实验单独在 Llama-3.1-8B 上做）。

> **证据：**[证据 S1] [证据 S2] S1 支持“CroTab 在四个骨干上平均提升 2.0 到 4.7 个点、flip 降低 3.6 到 5.0 个点”的结论；S2 支持主表中 Qwen3-8B 上 CroTab 与最强基线的具体对比。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **w/o anchor alignment（去掉锚点对齐）** ｜ 状态：已报告
  - 设置：Qwen3-8B，HiTab 与 Open-WikiTable，去掉锚点对齐项
  - 结果：HiTab mean 74.0 / flip 40.2；OpenWT mean 84.1 / flip 26.3（完整版为 75.5 / 33.3 与 85.9 / 24.1）
  - 判断：去掉锚点对齐损失最多的一致性（flip 上升最多），准确率损失相对较小
- **w/o answer alignment（去掉答案对齐）** ｜ 状态：已报告
  - 设置：Qwen3-8B，去掉答案对齐项
  - 结果：HiTab mean 73.5 / flip 38.5；OpenWT mean 83.7 / flip 24.9
  - 判断：答案对齐对准确率和一致性都有贡献
- **w/o reasoning supervision（去掉推理监督）** ｜ 状态：已报告
  - 设置：Qwen3-8B，去掉推理监督项
  - 结果：HiTab mean 71.2 / flip 37.1；OpenWT mean 80.5 / flip 25.8
  - 判断：去掉推理监督损失最多准确率
- **w/o dynamic teacher（去掉动态教师，改用单一固定渲染）** ｜ 状态：已报告
  - 设置：Qwen3-8B，把每样本教师集合替换为单一固定渲染
  - 结果：HiTab mean 72.9 / flip 38.0；OpenWT mean 81.9 / flip 26.2
  - 判断：固定教师同时损失准确率和一致性，说明动态选择有必要
- **anchor → random（随机锚点替换）** ｜ 状态：已报告
  - 设置：Qwen3-8B，保留所有组件，只把锚点目标替换为同尺寸随机锚点
  - 结果：HiTab mean 71.9 / flip 37.4；OpenWT mean 82.9 / flip 25.6
  - 判断：随机锚点比完全去掉锚点项损失更多准确率（HiTab 3.6 点、OpenWT 3.0 点），说明锚点内容本身重要，不只是施加一致性压力
- **reasoning → copied（复制参考轨迹而非按布局重写）** ｜ 状态：已报告
  - 设置：Qwen3-8B，保留所有组件，把每个渲染的推理目标替换为直接复制参考轨迹
  - 结果：HiTab mean 72.4 / flip 37.8；OpenWT mean 82.1 / flip 26.9
  - 判断：直接复制轨迹损失 3.1 和 3.8 点 mean、4.5 和 2.8 点 flip，说明按布局重写推理路径是必要的
- **格式预热（Format Warm-Up）的独立消融** ｜ 状态：未报告
  - 设置：材料未提供单独去掉 warm-up 的消融实验
  - 结果：材料未报告
  - 判断：无法判断 warm-up 对最终结果的独立贡献
- **λ、β 权重的敏感性分析** ｜ 状态：未报告
  - 设置：材料只给出 λ=β=0.3 的固定设置，未报告权重扫描
  - 结果：材料未报告
  - 判断：无法判断结果对损失权重的敏感程度

分析：消融显示三个组件贡献方向不同——锚点对齐主要保一致性，推理监督主要保准确率，动态教师选择同时影响两者。目标替换实验进一步说明，锚点必须指向真实证据单元格（随机锚点比去掉锚点更差），推理路径必须按渲染布局重写（复制轨迹会注入位置混淆）。这些结果与论文的动机分析一致：可迁移的是答案和证据，不可迁移的是推理路径。

**论文自述局限**

- 材料未明确列出论文自述局限。依据：Conclusion 与各节均未出现“limitation”或“局限”段落；材料中可推断的边界包括 K+ 为空的样本被丢弃、依赖答案匹配器判断正确性、训练需对每样本跑 12 种渲染，但这些是方法描述而非论文自述局限。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 先进 LLM 在表格不同渲染下存在明显性能差距，差距源于跨渲染不一致，且 oracle accuracy 远高于实际准确率。
- 跨渲染可迁移的是答案和证据单元格，推理路径不可直接迁移（跨渲染一致性最多 4.5%）。
- CroTab 在四个骨干、四个基准上平均提升 2.0 到 4.7 个点准确率、降低 3.6 到 5.0 个点 flip，优于 SeqKD、SFT、Multi-format KD。
- 消融显示锚点对齐、答案对齐、推理监督、动态教师选择各自有贡献，且锚点内容和推理重写方式都重要。
- 在 Llama-3.1-8B 上留出一整个格式轴或位置轴时，模型仍保持接近全量训练的水平和远高于 Base 的表现。

**结论成立的条件**

- 评估限定在 12 种受控渲染（4 格式 × 3 位置）和四个表格问答基准上，使用同一 number-aware 答案匹配器。
- 训练时每个样本至少有一种渲染答对（K+ 非空），否则样本被丢弃。
- 所有骨干和基准共享同一训练配方（2 epoch，λ=β=0.3），未做逐设置调参。
- 推理时只读一种渲染、运行一次，训练时的 12 种渲染和教师选择不进入推理。

**仍不确定或未覆盖的部分**

- 材料未报告格式预热（warm-up）的独立消融，无法判断其贡献大小。
- 材料未报告 λ、β 权重的敏感性分析。
- 材料未报告在无金标答案或答案匹配器不可靠场景下的表现。
- 材料未报告更大规模模型或非指令微调基座上的结果。
- 材料未报告训练成本（12 种渲染的推理与重写开销）的具体数字。
- 材料未明确列出论文自述局限。

> **带走一句话**
>
> CroTab 的洞见是：跨渲染蒸馏不该迁移整段推理，而应只对齐跨渲染不变的答案与证据，让每个渲染保留自己的推理路径——这样既传递能力，又不注入位置混淆。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** Abstract 第 1 段 — “Averaged over four benchmarks, CroTab improves accuracy by $2.0$ to $4.7$ points and reduces answer inconsistency by $3.6$ to $5.0$ points over the strongest baseline on every backbone.” 支持：CroTab 在四个骨干上平均提升 2.0 到 4.7 个点准确率、降低 3.6 到 5.0 个点不一致性。
- **[S2]** §5.2 主结果段落 — “On every backbone average CroTab gains $2.0$ to $4.7$ points of mean and $3.6$ to $5.0$ of flip over the strongest baseline, against standard deviations of at most $0.3$ in that column.” 支持：主结果的平均提升幅度及标准差条件。
- **[S3]** §3 Gap Analysis 段落 — “inconsistent samples account for $58.2\%$ on average across the four models.” 支持：跨渲染不一致样本占比 58.2%，支持问题动机。
- **[S4]** §3 Challenges of Self-Distillation 段落 — “at most $4.5\%$ follow the same reasoning trace, since such traces often rely on rendering-specific positions.” 支持：推理路径跨渲染一致性最多 4.5%，支持“推理路径不可直接迁移”的设计依据。
- **[S5]** §4.4 Cross-Rendering Distillation 段落 — “Only the anchor and the answer are tied across renderings, which leaves every rendering free to explain the table it was given.” 支持：方法核心：只绑定锚点和答案，推理路径自由。
- **[S6]** §5.3 Ablation Study 段落 — “Removing the anchor alignment costs the most consistency and the least accuracy on both benchmarks, removing the reasoning supervision costs the most accuracy, and replacing the per-sample teacher set with a single fixed rendering costs both metrics at once, on both benchmarks.” 支持：消融结论：各组件贡献方向不同，动态教师选择同时影响两个指标。
- **[S7]** §5.3 第二段 — “A random anchor of the same size costs $3.6$ points of mean on HiTab and $3.0$ on Open-WikiTable, more than removing the anchor term altogether, so what the anchor names matters and not only its pressure to be consistent.” 支持：随机锚点比去掉锚点更差，说明锚点内容本身重要。
- **[S8]** §5.4 Generalization to Unseen Renderings 段落 — “The held-out models stay within three points of the model trained on all twelve renderings and remain far above Base on every cell, on the unseen format and on the unseen position alike.” 支持：留出一整个格式轴或位置轴时，模型仍保持接近全量训练的水平。
- **[S9]** §5.1 Experimental Setup 段落 — “Every trained method is fully fine-tuned for two epochs with $\lambda{=}\beta{=}0.3$ , under one recipe shared by all backbones and benchmarks, so nothing is tuned per setting.” 支持：实验条件：统一配方、2 epoch、λ=β=0.3，未逐设置调参。
- **[S10]** §4.2 Dynamic Teacher Selection 段落 — “A sample with $\mathcal{K}^{+}=\emptyset$ is dropped.” 支持：方法边界：至少一种渲染答对的样本才参与训练。

**论文自述局限**

- 材料未明确列出论文自述局限。依据：Conclusion 与各节均未出现“limitation”或“局限”段落；材料中可推断的边界包括 K+ 为空的样本被丢弃、依赖答案匹配器判断正确性、训练需对每样本跑 12 种渲染，但这些是方法描述而非论文自述局限。

**建议后续验证**

- 在无金标答案或答案匹配器不可靠的场景下验证 CroTab 的教师选择与目标构造是否仍然有效。
- 补充格式预热（warm-up）的独立消融，确认其对最终结果的贡献。
- 报告 λ、β 权重的敏感性分析，确认 λ=β=0.3 不是偶然最优。
- 在更大规模模型或非指令微调基座上验证结论是否成立。
- 报告训练成本（12 种渲染的推理与重写开销）的具体数字，评估实际部署代价。
- 在训练未见的渲染组合（如新格式或新位置）上报告主表级别的 mean/flip 数字，而不仅是 Llama-3.1-8B 的留一轴实验。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43552/fig-01.png)

*图 1：Figure 1: (Left) Accuracy of each model under the twelve renderings of HiTab, normalized within each panel. (Right) Share of all-correct, inconsistent and all-incorrect samples on HiTab, averaged over the four models. ｜ 出处：https://arxiv.org/html/2612.43552v1/fig_effect.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43552/fig-02.png)

*图 2：Figure 4: Overview of CroTab. A response is decomposed into a reasoning trace, an anchor and an answer. The renderings a sample answers correctly supply the target for its answer and anchor, while each rendering keeps its own trace. ｜ 出处：https://arxiv.org/html/2612.43552v1/fig_method.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
