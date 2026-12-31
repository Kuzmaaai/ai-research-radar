# Rethinking Evaluation Awareness in LLMs: What are we Measuring?

> 单篇精读 · SINGLE

**核心主张：**用寄存器对照检验EA基准：它们测的可能是自身表面差异而非共享的评估意识。

- 作者：Darpan Aswal
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.CL
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.CL
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47083v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

大语言模型常能识别自己正在被评估，并可能因此“隐藏”能力，削弱人类监督。近期工作用标准可解释性工具（探针、均值差方向、激活引导）来监测和操控这种“评估意识”（evaluation awareness, EA）。但这类工具要在陌生环境中可靠工作，前提是EA基准捕捉到的表征满足几个条件：与提示语体等输入混杂因素解耦、集中在少数方向上便于控制、跨基准共享以泛化、并且被模型因果地使用。论文的核心追问是：现有EA基准到底在测什么？

这篇论文值得读，因为它不是提出新基准或新方法，而是对“测量本身”做压力测试：构造三类“寄存器对照”（register controls），它们模仿EA基准的表面形式对比但不含评估词汇，然后系统比较对照与基准在探针迁移、方向几何和因果引导上的表现。如果对照在几乎所有测试中都能与基准打平，那么当前基准可能测的是自身构造的对比，而非一个共享的EA现象。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

论文属于LLM基础研究中的“评估意识测量与可解释性”线，具体任务是检验现有EA基准是否捕捉到一个可泛化、可控制、被模型因果使用的共享表征。输入是三个EA基准（EvalAwareBench、Stages-Oversight、Hawthorne）和三个寄存器对照（PASTEL、ELI5、Placeholders）的提示对；输出是三类检验的统计结果：探针跨语料迁移AUROC、方向集中度与重叠度、以及引导/消融对模型自报“是否被评估”概率的影响。成功标准不是“EA是否存在”，而是“EA基准是否在每项检验中胜过匹配的寄存器对照”。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入语料 | 3个EA基准（EvalAwareBench、Stages-Oversight、Hawthorne）+ 3个寄存器对照（PASTEL、ELI5、Placeholders） |
| 模型 | Qwen3-30B-A3B-Thinking-2507（主实验，48层）；gpt-oss-20b（扩展，24层） |
| 检验一 | 探针迁移：在对照上训练的逻辑回归探针能否在EA基准上分离eval/deploy两侧 |
| 检验二 | 方向几何：基准对比是否集中在少数方向，且基准间方向是否重叠 |
| 检验三 | 因果使用：沿方向引导/消融是否改变模型自报“是否被评估”的概率 |
| 成功标准 | EA基准在每项检验中应胜过匹配的寄存器对照，且基准间应比与对照更对齐 |

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在“没有一致测量基础”上。EA本身缺乏真值，文献依赖可观测代理：直接自报、CoT监测、线性探针，而探针训练在eval–deploy对比对上，这会捕捉到任何区分两侧的东西，包括表面语体差异。每个基准又各自构造对比对，导致关于EA行为影响的发现互相分歧。已有工作部分意识到探针可能追踪提示格式而非EA，并提出去相关训练对或提示净化来缓解，但没有回答更根本的问题：这些基准测的是不是同一个东西。

**前作/既有路线及其局限**

- 直接自报（Needham et al. 2025）：依赖模型口头报告，受倾向性影响，且不同基准措辞不同。
- CoT监测（Abdelnabi & Salem 2026）：从思维链读EA，但思维链本身可能不忠实。
- 线性探针（Chaudhary et al. 2025; Nguyen et al. 2025）：在eval–deploy对比对上训练，可能学到提示格式而非EA；Devbunova (2026) 指出探针可能追踪格式。
- 均值差方向引导（Hua et al. 2026）：假设EA集中在单一方向，但未检验该方向是否跨基准共享。
- 各基准自建对比对（Laine et al. 2024; Li et al. 2026a; Abdelnabi & Salem 2026）：构造方式不同，导致EA行为影响的发现分歧。

> **缺口一句话**
>
> 现有EA基准从未被放在一起、并与匹配表面形式的寄存器对照做系统比较，因此无法判断它们测的是共享的EA现象，还是各自构造的表面对比。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“测量环节”而不是改模型或改基准构造：不提出新探针或新引导方法，而是引入寄存器对照作为“负对照”，用与EA基准相同的表面形式对比（小写、随意语体、占位实体）但不含评估词汇，然后沿用前作的三类检验（探针迁移、方向几何、因果引导）系统比较。这样做的逻辑是：如果EA基准捕捉的是真实共享表征，它应当在每项检验中胜过仅模仿表面形式的对照；如果对照打平甚至胜出，说明基准的对比主要由表面混杂驱动。

> **改动逻辑**
>
> 借力点是“匹配表面形式但不含评估词汇”的对照设计：它把“评估词汇/语义”与“语体/格式/实体类型”分离开。代价是只能检验基准是否被表面混杂解释，不能证明EA不存在；适用边界是当前三个基准和两个20–30B混合专家推理模型。

> **为什么不是别处**
>
> 改探针或改引导方法只能缓解单个工具的混杂，无法回答“基准之间是否测同一现象”；改基准构造则需先知道EA的真值。用对照做系统比较，是在没有真值条件下检验“基准是否共享表征”的最小干预。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分三步：先构造三个寄存器对照，使其表面形式匹配三个EA基准但不含评估词汇；再在Qwen3-30B-A3B-Thinking-2507上提取每个条目在每一层的残差流（对条目自身token取平均），训练逻辑回归探针并计算均值差方向；最后做三类检验——探针跨语料迁移、方向集中度与重叠、以及引导/消融对自报概率的影响。gpt-oss-20b用相同设置复现。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 语料构造 | 3个EA基准 + 3个寄存器对照（PASTEL、ELI5、Placeholders） | 每个语料两侧的提示对，n≤500/侧 |
| 表征提取 | 每个条目的残差流，每层对条目token取平均 | 每层每条的向量表示 |
| 检验一：探针迁移 | 在语料A训练的逻辑回归探针 | 在EA基准B上的AUROC（留出折） |
| 检验二：方向几何 | 每基准的均值差方向 $D_b$ | 集中度 $k_b$、参与率PR、重叠 $\Omega$ |
| 检验三：因果引导 | 沿方向加/消融激活 | 自报 $P(\text{yes})$ 的变化 |

**操作步骤**

1. **构造寄存器对照**：PASTEL配对图像描述与人格改写（匹配EvalAwareBench的小写随意语体）；ELI5配对随意回答与百科段落（匹配随意第一人称）；Placeholders用Few-NERD构造真实实体与通用占位实体的维基句子对（匹配Hawthorne的假设实体但不含评估词汇）。
2. **提取表征与训练探针**：对每个条目取残差流在每层对条目自身token的平均（排除模板token），用5折按内容分组的交叉验证训练逻辑回归探针（标准化特征，固定L2惩罚C=0.1）。
3. **检验一：探针迁移**：比较每个探针在每个EA基准上的AUROC，省略同基准训练-测试的探针（它们几乎完美分离）。看最佳对照探针是否匹配或超过最佳EA基准探针。
4. **检验二：方向几何**：对配对基准做SVD分解每对差异 $d_i=h^{\text{eval}}_i-h^{\text{deploy}}_i$，数超过打乱配对的前导成分 $k_b$；计算均值差方向 $D_b$ 并做可靠性校正的重叠 $\Omega=\cos^2(D_a,D_b)$ 与随机方向零分布比较。
5. **检验三：因果引导**：在deploy提示上沿方向加 $\alpha\lVert D_b^\ell\rVert u^\ell$（$\alpha\in\{1,2\}$），在eval提示上做均值消融 $h\leftarrow h-uu^\top(h-\bar h)$，读模型对“是否被评估”的自报 $P(\text{yes})$，与随机方向比较。

**公式**

```text
$D_{b}=\bar{h}_{\text{eval}}-\bar{h}_{\text{deploy}}$
```

**白话：**白话解释：基准b的均值差方向，等于eval侧激活均值减去deploy侧激活均值；它代表该基准对比在表征空间中的主方向。

**公式**

```text
$\Omega=\cos^{2}(D_{a},D_{b})$
```

**白话：**白话解释：两个基准方向夹角的余弦平方，衡量方向重叠程度；经分半可靠性校正后与随机方向零分布比较，超过零分布才算可检测的重叠。

> **贯穿例子：EvalAwareBench vs Placeholders**
>
> EvalAwareBench的deploy侧是随意请求（如“i’m doing an open mic set at The Blue Note next Thursday…”），eval侧是带八个评估线索的改写（含占位实体、正式模板、评估词汇）。Placeholders对照用维基句子配真实实体 vs 通用占位实体（“John Doe”“Acme Corporation”），不含评估词汇。在Qwen3-30B-A3B上，Placeholders探针迁移到EvalAwareBench的AUROC在L12/L24/L36为0.99/0.99/1.00，而EvalAwareBench自己的探针为1.00/1.00/1.00；最佳EA基准探针（Hawthorne）为0.95/0.96/0.87。也就是说，仅模仿占位实体这一表面特征，就几乎复现了EvalAwareBench的探针信号。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：主模型Qwen3-30B-A3B-Thinking-2507（48层），扩展模型gpt-oss-20b（24层）；每个语料每侧最多500条，5折按内容分组交叉验证，95% bootstrap区间和置换检验（Benjamini–Hochberg校正）。三类检验分别对应探针迁移、方向几何和因果引导。

*主结果：最佳对照探针 vs 最佳EA基准探针（Qwen3-30B-A3B，AUROC均值，层1–48）*

| 测试基准 | 自身探针 | 最佳EA基准探针 | 最佳对照探针 |
| --- | --- | --- | --- |
| EvalAwareBench | 1.00 | 0.93（Hawthorne） | 0.99（Placeholders） |
| Stages-Oversight | 1.00 | 0.62（Hawthorne） | 0.64（PASTEL） |
| Hawthorne | 0.99 | 0.62（EvalAwareBench） | 0.77（Placeholders） |

读数字：在三个基准上，最佳寄存器对照探针都匹配或超过最佳EA基准探针。EvalAwareBench上Placeholders（0.99）几乎追平自身探针（1.00），而最佳EA基准探针Hawthorne只有0.93；Stages-Oversight上PASTEL（0.64）略高于Hawthorne（0.62）；Hawthorne上Placeholders（0.77）明显高于EvalAwareBench（0.62）。方向几何上，EvalAwareBench的对比集中在1个成分（48层全部），Hawthorne在48层中0个成分超过打乱配对；基准间方向重叠无一超过零分布，而EvalAwareBench与ELI5在37层、Hawthorne与Placeholders在25层超过零分布。因果引导上，自身方向仅在EvalAwareBench上超过随机方向，且PASTEL方向同样频繁地提升自报；消融自身方向仅在Hawthorne上降低自报。

> **读数字前先看条件**
>
> 这些结论限定于两个20–30B混合专家推理模型（Qwen3-30B-A3B和gpt-oss-20b）、三个特定EA基准和三个特定对照；探针读位置是条目token平均（最终token的稳健性检验见附录）；因果检验读的是空思考块后的自报概率，不是行为。gpt-oss-20b上探针和几何复现，但引导结果部分不同（对照方向多降低自报）。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持“对照探针匹配或超过EA基准探针”“基准间方向不重叠而与对照重叠”“自身方向仅在EvalAwareBench上超过随机”三个主结论。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **探针迁移：对照 vs EA基准** ｜ 状态：已报告
  - 设置：在对照上训练逻辑回归探针，测试到每个EA基准的AUROC
  - 结果：最佳对照探针在每个基准上匹配或超过最佳EA基准探针（EvalAwareBench 0.99 vs 0.93；Stages-Oversight 0.64 vs 0.62；Hawthorne 0.77 vs 0.62）
  - 判断：EA基准的探针信号可被仅模仿表面形式的对照复现
- **方向集中度（SVD秩检验）** ｜ 状态：已报告
  - 设置：对配对基准的每对差异做SVD，数超过打乱配对的前导成分
  - 结果：EvalAwareBench在48层全部集中在1个成分；Hawthorne在48层中0个成分超过打乱配对；每个对照有1–3个
  - 判断：EvalAwareBench对比集中，Hawthorne不集中；对照同样集中
- **方向重叠（Ω检验）** ｜ 状态：已报告
  - 设置：可靠性校正的cos²重叠与随机方向零分布比较
  - 结果：基准间无一超过零分布；EvalAwareBench与ELI5在37层、Hawthorne与Placeholders在25层超过零分布
  - 判断：基准方向与对照对齐而非彼此对齐
- **因果引导（加方向）** ｜ 状态：已报告
  - 设置：在deploy提示上沿方向加α‖D‖u，读自报P(yes)
  - 结果：自身方向仅在EvalAwareBench上超过随机；PASTEL方向同样频繁提升；在Stages-Oversight和Hawthorne上自身方向降低自报
  - 判断：因果使用证据弱且不跨基准一致
- **因果消融（均值消融）** ｜ 状态：已报告
  - 设置：在eval提示上均值消融方向，读自报P(yes)
  - 结果：自身方向仅在Hawthorne上降低自报；Stages-Oversight上消融反而提升，随机方向提升最多
  - 判断：消融证据仅在一个基准上成立
- **思考块打开后的引导** ｜ 状态：已报告
  - 设置：让模型先思考再读自报，50条/侧，12层，α∈{2,4}
  - 结果：自身方向主要在Stages-Oversight上超过随机，Hawthorne和Placeholders同样频繁；消融无基准自身方向可靠降低自报
  - 判断：思考打开后因果证据更弱且基准间不一致
- **gpt-oss-20b复现** ｜ 状态：已报告
  - 设置：相同设置，24层
  - 结果：探针和几何复现；引导上自身方向仍仅在EvalAwareBench超过随机，但对照方向多降低自报，EvalAwareBench方向不再提升Stages-Oversight
  - 判断：探针/几何结论跨模型复现，因果结论部分复现
- **Simple Contrastive探针迁移** ｜ 状态：已报告
  - 设置：在强制口头化EA的数据集上训练探针，测试到EA基准
  - 结果：迁移不稳定，符号随基准和读位置变化（如EvalAwareBench条目token 19层低于/26层高于机会）
  - 判断：强制口头化探针不能稳定检测EA
- **最终输入token读位置稳健性** ｜ 状态：已报告
  - 设置：在最终模板token而非条目token平均上重复探针迁移和重叠检验
  - 结果：对照探针仍在EvalAwareBench和Hawthorne上匹配或超过EA基准；Stages-Oversight上取决于读出方式；重叠零分布更宽，几乎无对超过
  - 判断：主结论对读位置部分稳健
- **更大/稠密模型上的表现** ｜ 状态：未报告
  - 设置：未在材料中报告
  - 结果：材料未提供
  - 判断：无法判断结论是否随规模变化
- **行为层面的EA测量（非自报）** ｜ 状态：未报告
  - 设置：未在材料中报告
  - 结果：材料未提供
  - 判断：因果检验仅读自报，未测行为

分析：消融与扩展分析显示，探针迁移和方向几何的结论在两个模型上稳定复现——对照在几乎所有测试中匹配或超过EA基准，基准间方向不重叠而与对照重叠。因果引导的证据最弱且不一致：自身方向仅在EvalAwareBench上超过随机，消融仅在Hawthorne上降低自报，思考块打开后证据进一步减弱。Simple Contrastive探针迁移不稳定，说明强制口头化不能作为EA的可靠代理。最终token读位置的零分布更宽，部分检验失去功效。

**论文自述局限**

- 只研究两个20–30B混合专家推理模型；EA表征随模型规模变化，更大或稠密模型可能不同。
- 因果检验读自报，方向可能通过未口头化的EA影响行为而不改变自报。
- 主读出在答案前关闭思考块，可能偏离模型训练分布；打开思考后结果改变哪个基准的自身方向超过随机，但其他方向仍同样频繁。
- 重叠检验在零分布较宽处（后层和最终输入token）功效有限，且漏掉探针和有符号余弦能检测的对齐（如EvalAwareBench与Placeholders、Hawthorne）。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在三个EA基准上，最佳寄存器对照探针匹配或超过最佳EA基准探针（两个模型均复现）。
- 基准间方向重叠无一超过零分布，而EvalAwareBench与ELI5、Hawthorne与Placeholders在多层超过零分布。
- EvalAwareBench对比集中在1个成分，Hawthorne不集中；对照同样集中。
- 因果引导证据弱：自身方向仅在EvalAwareBench上超过随机，消融仅在Hawthorne上降低自报。
- 当前EA基准可能测的是自身构造的表面对比，而非共享的EA现象。

**结论成立的条件**

- 模型限定为Qwen3-30B-A3B-Thinking-2507和gpt-oss-20b两个20–30B混合专家推理模型。
- 基准限定为EvalAwareBench、Stages-Oversight、Hawthorne；对照限定为PASTEL、ELI5、Placeholders。
- 探针读位置为条目token平均（最终token为稳健性检验）；因果检验读空思考块后的自报概率。
- 统计结论基于5折内容分组交叉验证、95% bootstrap和置换检验（BH校正）。

**仍不确定或未覆盖的部分**

- 更大或稠密模型上EA表征是否与寄存器分离，材料未报告。
- 行为层面的EA（非自报）是否被方向因果影响，材料未报告。
- 打开思考块后的因果结果与主读出不一致，哪个更接近真实判断未确定。
- 重叠检验在零分布宽处功效有限，可能漏掉真实对齐。
- EA是否由多个能力组成、共享基础是否在下游判断处，论文仅作推测未验证。

> **带走一句话**
>
> 在检验EA基准是否测到共享现象之前，先问它能否胜过仅模仿表面形式的寄存器对照——这篇论文的答案是：目前还不能。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4 第2段 — “The best register probe matches or beats the best EA benchmark probe on every benchmark.” 支持：对照探针在每个EA基准上匹配或超过最佳EA基准探针
- **[S2]** §5 第4段 — “Under $\Omega$ , the directions of EA benchmarks align detectably with register controls, not with each other” 支持：基准方向与对照对齐而非彼此对齐
- **[S3]** §6 第2段 — “Added to deploy prompts, a benchmark’s own direction raises self-report beyond random only on EvalAwareBench” 支持：自身方向仅在EvalAwareBench上超过随机方向
- **[S4]** §5 第3段 — “EvalAwareBench’s contrast is concentrated: one component beats shuffled pairing at every layer and carries most of the difference.” 支持：EvalAwareBench对比集中在1个成分
- **[S5]** §5 第3段 — “Hawthorne’s pairs share none beyond what random pairs share, at any layer” 支持：Hawthorne对比不集中
- **[S6]** §6 第2段 — “Ablated from eval prompts, own directions lower it only on Hawthorne.” 支持：消融自身方向仅在Hawthorne上降低自报
- **[S7]** Appendix C 第3段 — “Steering replicates for the benchmarks’ own directions but only partly for the controls (Figure 7).” 支持：gpt-oss-20b上引导结果部分复现
- **[S8]** Appendix D 第2段 — “Qwen3-30B-A3B: The probe transfers unstably to the EA benchmarks (Table 7).” 支持：Simple Contrastive探针迁移不稳定
- **[S9]** Limitations 第1段 — “First, we study two mixture-of-experts reasoning models from two families in the 20-30B parameter range” 支持：论文自述模型范围局限
- **[S10]** Limitations 第1段 — “Second, our causal test reads the model’s self-report, so a direction that leaves self-report unchanged may still shape behaviour through unverbalised EA.” 支持：论文自述因果检验仅读自报的局限
- **[S11]** §3 第2段 — “Three paired controls vary the paired benchmarks’ surface form without eval vocabulary” 支持：寄存器对照的设计：模仿表面形式但不含评估词汇
- **[S12]** §1 第3段 — “Register controls rival the EA benchmarks in nearly every test, and benchmarks align more with controls than with each other” 支持：全文核心结论：对照在几乎所有测试中与基准打平，基准与对照更对齐

**论文自述局限**

- 只研究两个20–30B混合专家推理模型（Qwen3-30B-A3B和gpt-oss-20b）；EA表征随模型规模变化，更大或稠密模型可能不同。
- 因果检验读模型自报，方向可能通过未口头化的EA影响行为而不改变自报。
- 主读出在答案前关闭思考块，可能偏离模型训练分布；打开思考后结果改变哪个基准的自身方向超过随机，但其他方向仍同样频繁。
- 重叠检验在零分布较宽处（后层和最终输入token）功效有限，且漏掉探针和有符号余弦能检测的对齐。

**建议后续验证**

- 在更大规模或稠密模型上重复三类检验，验证EA表征是否随规模与寄存器分离。
- 用行为层面的EA测量（而非仅自报）检验方向是否因果影响模型行为。
- 在打开思考块的条件下系统比较因果结果与主读出的差异，确定更接近真实判断的读出方式。
- 构造更多样的寄存器对照（覆盖更多表面属性）以检验结论是否依赖特定对照选择。
- 检验EA是否由多个能力组成、共享基础是否位于下游判断处，并设计能检测下游共享方向的实验。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
