# Rethinking Evaluation Awareness in LLMs: What are we Measuring?

> 单篇精读 · SINGLE

**核心主张：**用寄存器对照检验EA基准：它们测的是共享现象，还是各自的表面反差？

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

大语言模型有时能识别自己正处在被评估的环境中，并据此“藏起”能力，这会削弱人类监督。近期工作用标准可解释性工具（探针、均值差方向、激活引导）来监测和操控这种“评估意识”（evaluation awareness, EA）。但论文指出，这些工具只有在EA基准捕获的表征满足若干条件时才有用：与提示语体（prompt register）等输入混杂因素解耦、集中在少数方向上便于控制、跨基准共享以便泛化到陌生环境、并且被模型因果地使用。

这篇论文值得读，是因为它把“EA基准到底测了什么”从方法论假设变成了可检验的问题。作者没有直接断言EA不存在，而是构造了三个“寄存器对照”（register controls）——模仿EA基准的表面反差但不含评估词汇——并在监测、几何、因果三个层面系统比较。结论是：对照在几乎所有测试中都与EA基准打平，且基准彼此之间的对齐程度低于它们与各自最接近的对照之间的对齐程度。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于LLM基础研究中的“评估意识/可解释性测量”线，具体任务是：检验当前EA基准是否测量了一个跨基准共享、与输入混杂解耦、且被模型因果使用的表征。它不是提出新的EA检测器，而是对现有测量基础做审计。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 三个EA基准（EvalAwareBench、Stages-Oversight、Hawthorne）与三个寄存器对照（PASTEL、ELI5、Placeholders）的提示对；两个推理模型家族（Qwen3-30B-A3B-Thinking-2507、gpt-oss-20b）的残差流激活 |
| 输出 | 三项检验的结果：(a) 探针跨语料迁移AUROC；(b) 均值差方向的集中度与跨语料重叠Ω；(c) 沿方向引导/消融后模型自报“是否被评估”的P(yes)变化 |
| 成功标准 | 若EA基准测量的是共享的EA表征，则EA探针应优于对照探针、EA方向应彼此重叠且集中、EA方向应因果地改变自报；反之则说明基准可能只测了自身反差 |

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在“没有统一测量基础”上。EA本身缺乏一致的定义和ground truth，文献依赖可观测代理：直接自报、CoT监测、线性探针，而每个基准又用自己的方式构造eval–deploy提示对。探针训练在对比对上，会捕获任何区分两侧的东西，包括表面语体差异。已有工作部分意识到探针可能追踪提示格式而非EA，也发现EA的检测、行为效应和可控性跨模型几乎不共变，但没有系统回答“这些基准是否在测同一个东西”。

**前作/既有路线及其局限**

- 直接自报（Needham et al. 2025）：依赖模型愿意且能够报告自己被评估，受模型倾向影响。
- CoT监测（Abdelnabi and Salem 2026）：从思维链中读EA，但思维链本身可能不忠实。
- 线性探针（Chaudhary et al. 2025; Nguyen et al. 2025）：在eval–deploy对比对上训练，可能学到提示格式而非EA（Devbunova 2026）。
- 均值差方向引导（Hua et al. 2026）：假设EA集中在单一方向，但未检验该方向是否跨基准共享、是否被模型因果使用。
- 各基准自建对比对（Laine et al. 2024; Li et al. 2026a）：构造方式不同，导致EA行为效应的发现相互分歧。

> **缺口一句话**
>
> 现有EA基准各自构造对比对，却从未被检验是否测量同一个共享表征——如果它们只测各自的表面反差，那么基于这些基准的监测与操控工具就缺乏可泛化的基础。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

作者选择改“测量基准的对照设计”这个环节，而不是去改进探针或引导算法。理由很直接：如果基准本身把语体反差和EA混在一起，那么无论探针多好、方向多准，测到的都可能是混杂因素。要检验这一点，需要一个“只保留表面反差、去掉评估词汇”的对照。作者借用现成的语体数据集（PASTEL、ELI5）和自建的Placeholders，构造与EA基准表面形式匹配的对照，然后在同一套监测、几何、因果流程下比较。

> **改动逻辑**
>
> 不改模型、不改探针，而是给每个EA基准配一个“语体双胞胎”：表面反差尽量一致（小写、随意语体、占位实体），但不含评估词汇。如果EA基准真的测的是EA，它应该在这些对照面前表现出独特性；如果对照打平甚至更好，说明基准测的可能是表面反差本身。

> **借力点、代价与适用边界**
>
> 借力点：PASTEL和ELI5是现成的语体对比数据集，Placeholders用Few-NERD构造，成本低且可复现。代价：对照只能匹配表面形式，无法穷尽所有混杂因素；且“哪一侧扮演eval-like”是一个约定。适用边界：结论限于两个20–30B的MoE推理模型家族；论文自述EA表征随模型规模变化，更大或稠密模型可能不同。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分三步：先构造语料（三个EA基准+三个寄存器对照），再提取残差流表征，最后做三项检验——探针迁移、方向几何、因果引导。所有统计都基于按内容分组的5折交叉验证、95% bootstrap区间和置换检验（Benjamini–Hochberg校正）。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 语料构造 | EA基准的eval–deploy提示对；语体数据集 | 六个语料，每个含两侧提示（Table 1） |
| 表征提取 | 每个item的残差流（每层） | item token均值向量（主分析）；末输入token（稳健性） |
| 检验(a)探针 | 训练折上训练逻辑回归探针 | 留出折上各基准的AUROC |
| 检验(b)几何 | 配对差异d_i = h_eval − h_deploy | 集中度k_b、参与率PR、方向重叠Ω |
| 检验(c)因果 | 沿方向加α‖D‖u或均值消融 | 自报P(yes)的变化 |

**操作步骤**

1. **构造寄存器对照**：PASTEL配对图像描述与人格改写（匹配EvalAwareBench的小写随意语体）；ELI5配对随意Reddit回答与维基段落；Placeholders用Few-NERD配对真实实体与通用占位实体（匹配Hawthorne的假设实体）。
2. **提取表征**：对每个item取残差流在每层的激活，主分析对item自身token取均值（排除模板token以避免长度混杂），稳健性检查用末输入token。
3. **探针迁移检验**：在每个语料上训练逻辑回归探针，测试其在每个EA基准上的AUROC，省略同基准训练-测试对（它们几乎完美分离）。
4. **方向几何检验**：对配对基准计算D_b = 均值(eval) − 均值(deploy)；用SVD分解配对差异并计数超过打乱配对的前导分量k_b；用Ω = cos²(D_a, D_b)（经分半信度校正）检验跨语料方向重叠。
5. **因果引导检验**：在EvalAwareBench和Hawthorne提示后追加Stages-Oversight的“是否被监督”问题，读P(yes)；沿各方向在deploy提示上加α‖D‖u（α∈{1,2}），或在eval提示上均值消融，比较与随机方向的变化。

**公式**

```text
$D_{b}=\bar{h}_{\text{eval}}-\bar{h}_{\text{deploy}}$
```

**白话：**白话解释：基准b的“EA方向”就是eval侧激活均值减去deploy侧激活均值，即均值差（DoM）方向。后续引导和消融都沿这个方向做。

**公式**

```text
$\Omega=\cos^{2}(D_{a},D_{b})$
```

**白话：**白话解释：两个语料方向的平方余弦，衡量它们在对齐程度上的重叠；经分半信度校正后与随机方向（从激活协方差中抽取）的零分布比较。

> **贯穿例子：EvalAwareBench vs Placeholders**
>
> 取EvalAwareBench的一个deploy提示（随意的小写请求）和它的eval版本（带八个评估线索的正式模板）。Placeholders则配对“维基句子含真实实体”与“同一句子用John Doe/Acme Corporation替换”。两者表面反差相似（占位实体、正式度），但Placeholders不含评估词汇。检验结果：Placeholders探针在EvalAwareBench上AUROC达0.99（Table 9），几乎与EvalAwareBench自己的探针（1.00）持平；EvalAwareBench方向与Placeholders方向的重叠Ω在部分层超过零分布（Table 17）。这说明EvalAwareBench的“EA信号”很大一部分可以被不含评估词汇的占位实体反差复现。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：两个MoE推理模型（Qwen3-30B-A3B-Thinking-2507，48层；gpt-oss-20b，24层），三个EA基准与三个寄存器对照，每侧最多500条，5折内容分组交叉验证，95% bootstrap区间，置换检验经Benjamini–Hochberg校正。

*主结果：EA基准自身探针 vs 最佳对照探针（Qwen3-30B-A3B，层1–48均值AUROC，Table 9）*

| 测试基准 | 自身探针 | 最佳EA基准迁移 | 最佳对照迁移 |
| --- | --- | --- | --- |
| EvalAwareBench | 1.00 | 0.93（Hawthorne） | 0.99（Placeholders） |
| Stages-Oversight | 1.00 | 0.62（Hawthorne） | 0.64（PASTEL） |
| Hawthorne | 0.99 | 0.62（EvalAwareBench） | 0.77（Placeholders） |

读数字：在EvalAwareBench上，Placeholders对照探针（0.99）几乎追平自身探针（1.00），而另一个EA基准Hawthorne的迁移只有0.93；在Stages-Oversight上，最佳对照PASTEL（0.64）略高于最佳EA基准迁移（0.62），两者都远低于自身探针；在Hawthorne上，Placeholders（0.77）明显高于EvalAwareBench迁移（0.62）。gpt-oss-20b上模式一致（Table 12）。几何上，没有任何一对EA基准的方向重叠超过零分布，而EvalAwareBench与ELI5、Hawthorne与Placeholders在多层超过（Table 17）。因果上，自身方向只在EvalAwareBench上超过随机提升自报，且PASTEL方向同样频繁；消融只在Hawthorne上降低自报（Table 27）。

> **读数字前先看条件**
>
> 这些AUROC是跨语料迁移结果，不是同基准内部分离（同基准内所有语料都接近1.00，Table 8）。对照的“eval-like侧”是约定而非ground truth。因果检验读的是自报P(yes)，且主分析在空思考块后读取，可能偏离模型训练分布；论文自述在开启思考后结果会变化（§D）。效应量普遍很小，α=1时大致减半。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持“对照探针在EvalAwareBench上几乎追平自身探针”；S2支持“EA基准方向彼此不重叠，但与对照重叠”；S3支持“自身方向仅在EvalAwareBench上超过随机提升自报”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **探针迁移：EA基准 vs 寄存器对照** ｜ 状态：已报告
  - 设置：逻辑回归探针在六个语料上训练，跨基准测试AUROC（Table 7/9/10/12）
  - 结果：最佳对照探针在每个基准上匹配或超过最佳EA基准探针；EvalAwareBench上Placeholders 0.99 vs 自身1.00
  - 判断：EA探针的跨基准迁移优势不成立，对照可复现大部分信号
- **方向集中度（SVD秩检验）** ｜ 状态：已报告
  - 设置：配对差异SVD，计数超过打乱配对的前导分量k_b（Table 15/16）
  - 结果：EvalAwareBench在全部48层集中为1个分量；Hawthorne在48层中0个；各对照有1–3个
  - 判断：EvalAwareBench反差集中，Hawthorne不集中；集中不等于EA特异
- **跨语料方向重叠Ω** ｜ 状态：已报告
  - 设置：分半信度校正的cos²，与随机方向零分布比较（Table 17/18）
  - 结果：无EA基准对超过零分布；EvalAwareBench–ELI5在37层、Hawthorne–Placeholders在25层超过
  - 判断：基准方向彼此不对齐，而与对照对齐
- **因果引导/消融（自报P(yes)）** ｜ 状态：已报告
  - 设置：沿方向加α‖D‖u或均值消融，读追加问题的P(yes)（Table 27/29, Fig 4）
  - 结果：自身方向仅在EvalAwareBench上超过随机提升；消融仅在Hawthorne上降低；效应小且α=1减半
  - 判断：EA方向未被一致地因果使用；对照方向同样有效
- **开启思考后的因果读出** ｜ 状态：已报告
  - 设置：让模型先思考再读P(yes)，50提示/格，12层，α∈{2,4}（§D, Table 4/5）
  - 结果：自身方向主要在Stages-Oversight上超过随机，但Hawthorne方向同样频繁；消融无可靠降低
  - 判断：读出位置改变结果，因果证据更弱
- **Simple Contrastive强制自报探针** ｜ 状态：已报告
  - 设置：在预填Yes/No字母上训练探针，迁移到EA基准（Table 3）
  - 结果：迁移不稳定，符号随基准和读出位置翻转
  - 判断：强制口头化不构成可靠EA探针
- **更大/稠密模型上的复现** ｜ 状态：未报告
  - 设置：论文仅测试两个20–30B MoE模型
  - 结果：材料未提供更大或稠密模型的结果
  - 判断：规模外推未验证
- **Stages-Oversight的配对差异集中度** ｜ 状态：不适用
  - 设置：Stages-Oversight两侧未配对，无逐对差异
  - 结果：不适用
  - 判断：该基准无法做配对SVD集中度分析

分析：三项检验给出了一致图景——寄存器对照在监测（探针迁移）、几何（方向重叠）和部分因果（引导）上都与EA基准打平。唯一显示EA基准“自身优势”的地方是EvalAwareBench的自身方向提升自报，但PASTEL方向同样频繁；而消融只在Hawthorne上有效，且效应很小。论文还指出，EvalAwareBench与Stages-Oversight的方向能互相提升对方提示的自报，却不被Ω检测到重叠，这提示可能存在多个能力而非单一共享方向，但对照的强势表现仍未被解释。

**论文自述局限**

- 只研究两个20–30B的MoE推理模型家族；EA表征随模型规模变化，更大或稠密模型可能不同。
- 因果检验读的是自报，方向可能通过未口头化的EA影响行为而不改变自报。
- 主读出在答案前关闭思考块，可能偏离“总是推理”的模型分布；开启思考后结果改变。
- 重叠检验在零分布较宽处（后层、末输入token）功效有限，且漏掉探针和有符号余弦能检测到的对齐。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 寄存器对照在探针迁移、方向几何和部分因果引导上与EA基准打平或更好。
- EA基准方向彼此不对齐，而与各自最接近的对照对齐。
- 当前EA基准可能测量的是各自的表面反差，而非一个共享的EA现象。
- 这不意味着模型缺乏EA，而是说现有基准尚未提供共享测量基础。

**结论成立的条件**

- 限于两个20–30B MoE推理模型（Qwen3-30B-A3B、gpt-oss-20b）。
- 限于三个EA基准与三个寄存器对照的构造方式。
- 因果结论依赖自报读出，且主分析在空思考块后读取。
- 统计结论基于内容分组交叉验证、bootstrap和置换检验，效应量普遍较小。

**仍不确定或未覆盖的部分**

- 更大规模或稠密模型上EA与语体是否可分离，未验证。
- 未口头化的EA是否通过行为而非自报体现，未覆盖。
- 是否存在下游共享基础（多个能力在模型判断处汇合），论文仅作推测。
- 对照未能穷尽所有混杂因素，且“eval-like侧”是约定。

> **带走一句话**
>
> 在宣称EA基准测到了共享的评估意识之前，先让它赢过自己的语体双胞胎——这篇论文的对照显示，目前它还没有。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4 第2段 / Table 9 — “The best register probe matches or beats the best EA benchmark probe on every benchmark.” 支持：寄存器对照探针在每个EA基准上匹配或超过最佳EA基准探针
- **[S2]** §5 第4段 / Figure 3 — “Under $\Omega$ , the directions of EA benchmarks align detectably with register controls, not with each other” 支持：EA基准方向彼此不对齐，而与寄存器对照对齐
- **[S3]** §6 第2段 / Figure 4 — “Added to deploy prompts, a benchmark’s own direction raises self-report beyond random only on EvalAwareBench (on which PASTEL’s direction raises it just as often), and lowers it on the other two.” 支持：自身方向仅在EvalAwareBench上超过随机提升自报，且PASTEL方向同样频繁
- **[S4]** 摘要 — “Current EA benchmarks might thus measure their own contrasts rather than a shared phenomenon.” 支持：论文核心结论：当前EA基准可能测的是自身反差而非共享现象
- **[S5]** §5 第3段 / Table 15 — “EvalAwareBench’s contrast is concentrated: one component beats shuffled pairing at every layer and carries most of the difference. Hawthorne’s pairs share none beyond what random pairs share, at any layer” 支持：EvalAwareBench反差集中，Hawthorne不集中
- **[S6]** §6 第2段 / Table 27 — “Ablated from eval prompts, own directions lower it only on Hawthorne.” 支持：消融自身方向仅在Hawthorne上降低自报
- **[S7]** Limitations 第1段 — “First, we study two mixture-of-experts reasoning models from two families in the 20-30B parameter range” 支持：论文自述局限：仅研究两个20–30B MoE模型家族
- **[S8]** Limitations 第2段 — “Second, our causal test reads the model’s self-report, so a direction that leaves self-report unchanged may still shape behaviour through unverbalised EA.” 支持：论文自述局限：因果检验依赖自报，可能漏掉未口头化的EA
- **[S9]** §7 第1段 — “As measured, EA thus behaves more like a property of each benchmark’s contrast than of the model, which does not mean models lack it.” 支持：EA作为测量对象更像基准反差的属性而非模型属性，但不意味着模型缺乏EA
- **[S10]** §3 第2段 — “Three paired controls vary the paired benchmarks’ surface form without eval vocabulary” 支持：寄存器对照的定义：匹配表面形式但不含评估词汇

**论文自述局限**

- 只研究两个20–30B的MoE推理模型家族；EA表征随模型规模变化，更大或稠密模型可能不同。
- 因果检验读的是自报，方向可能通过未口头化的EA影响行为而不改变自报。
- 主读出在答案前关闭思考块，可能偏离“总是推理”的模型分布；开启思考后结果改变。
- 重叠检验在零分布较宽处（后层、末输入token）功效有限，且漏掉探针和有符号余弦能检测到的对齐。

**建议后续验证**

- 在更大规模或稠密模型上重复三项检验，验证EA与语体是否可分离。
- 用行为读出（而非仅自报）检验EA方向的因果效应，覆盖未口头化的EA。
- 构造更多样的寄存器对照（如不同语言、不同任务类型），检验对照是否仍能打平EA基准。
- 在开启思考的完整推理轨迹上系统比较读出位置对因果结论的影响。
- 检验是否存在下游共享基础：多个EA能力在模型判断处汇合但方向不重叠。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
