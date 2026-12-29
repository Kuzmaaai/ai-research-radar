# LexA: Scaling Language Model Adaptation Beyond GPU Memory

> 单篇精读 · SINGLE

**核心主张：**LexA把可训练词法嵌入库放到CPU内存，用可预测寻址与稀疏更新突破GPU显存限制。

- 作者：Woomin Song、JB Kim、Daewon Choi、Saket Dingliwal、Jinwoo Shin、Aram Galstyan
- 机构：未注明
- 发布时间：2026-12-29
- 来源：arXiv preprint · cs.CL
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.CL
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.45385v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

参数高效微调（PEFT）让预训练语言模型只需训练很小的适配器模块，主干保持冻结。但当任务需要更强的适配能力时，一个直接办法是扩大适配器规模，而这会同步推高GPU显存与计算成本。论文提出的核心问题是：能否利用充裕的CPU内存来扩展适配容量，同时把GPU开销压到最低。

这个问题值得读，是因为它把“容量扩展”从GPU显存这一瓶颈上挪开。论文在合成传记基准上展示：把CPU端的词法嵌入库从4K扩到128K条目，QA准确率从26.65%升到88.76%，而GPU端适配器参数固定为10.10M；相比之下，最强的被评估基线LoRA（r=128）用80.74M GPU参数只达到72.28%。

同时，论文也把代价摆出来：CPU驻留意味着每次访问要跨CPU-GPU传输，训练时还要避免每步更新整个大库。LexA的整套设计——可预测寻址、细粒度访问、稀疏优化器更新——都是围绕这两个代价展开的。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于LLM基础研究中的后训练/参数高效微调（PEFT）方向，具体是“稀疏适配器 + CPU卸载”这条线。它要完成的任务是：在冻结主干的前提下，用CPU内存中的大规模词法嵌入库提供额外可训练容量，并通过一个紧凑的GPU端门控模块把检索到的嵌入整合进主干。

*任务设定：输入、输出与成功标准*

| 维度 | 内容 |
| --- | --- |
| 输入 | 适配语料（训练文本/QA对）与冻结的预训练主干；推理时是输入token序列 |
| 输出 | 经门控整合词法嵌入后的主干输出（如QA答案、分类标签、翻译、代码） |
| 成功标准 | 在知识获取（Bio32K、WikiDYK）与通用下游任务上准确率/分数不低于或优于PEFT基线，同时GPU驻留参数与显存开销可控、训练吞吐随库扩大基本不降 |

论文把“适配容量”和“GPU驻留参数”拆成两个独立指标来报告：Active Params统计每token最多访问的适配器参数（含路由器），GPU Params统计常驻GPU的适配器参数（不含CPU词法库）。这个拆分是理解全文结果的前提。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有PEFT路线在“扩大容量”这件事上卡在同一个地方：容量和GPU显存绑在一起。稠密适配器（LoRA、BoRA）扩大秩就直接扩大GPU参数；稀疏适配器（SMoRA、LoRA-MoE）虽然每token只激活一部分参数，但参数池本身仍驻留GPU，池子越大显存越高。CPU卸载能省显存，却引入传输与计算开销，而如果参数选择依赖中间隐藏状态，预取时间窗口就很有限。

**既有路线及其局限**

- LoRA / BoRA：低秩或分块系数提升表达力，但容量扩展直接体现为GPU参数增长（材料中LoRA r=128需80.74M GPU参数）。
- SMoRA / LoRA-MoE：稀疏激活降低每token计算，但参数池仍在GPU，GPU Params高于Active Params（如LoRA-MoE 38.97M active vs 75.89M GPU）。
- Engram Adapter：把条件词法记忆用于冻结模型，但词法嵌入仍放在GPU上。
- MEFT：把适配器权重放CPU、用中间隐藏状态选专家，但每次访问传输量大（材料报告927.5 KB/tok），训练吞吐低。
- 预训练中的词法记忆（Engram、STEM）：证明稀疏查找可扩展容量，但面向大规模预训练，后训练语料少、需整合进冻结主干，不能直接照搬。

> **缺口一句话**
>
> 现有方法要么把容量堆在GPU显存里，要么把参数放CPU却因寻址不可预测、访问粒度粗而付出高昂传输与训练代价；缺少一种“地址可由输入token提前确定、每次只取少量向量、优化器只更新被访问行”的CPU驻留适配方案。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

LexA选择改“参数放在哪、怎么被访问”这个环节，而不是继续在GPU上设计更省参数的适配器。理由是：GPU显存是硬瓶颈，而CPU内存充裕；但要把CPU内存变成可用容量，必须同时解决三件事——地址要能提前知道以便预取、每次传输要小、训练时不能每步更新整个库。论文把这三条写成设计原则：可预测寻址、细粒度访问、大规模下高效训练。

> **改动逻辑**
>
> 借力点是“词法寻址可由输入token直接决定”：unigram/bigram/trigram匹配只依赖输入文本，不依赖中间隐藏状态，因此所需行号可以在对应投影执行前就算出来，留出CPU预取时间；每次最多取3个r维向量，传输量与库总大小M无关；训练时只对被访问的行做延迟AdamW更新。这样容量扩展落在CPU，GPU端只保留固定大小的门控模块。

> **代价与适用边界**
>
> 代价有三：一是路由依赖输入，无法折叠进固定主干权重，推理时适配器不能合并；二是CPU访问带来少量延迟（材料报告batch=1时解码延迟从52.68ms增至53.82ms）；三是后训练语料有限，词法模式选择变得关键，选错模式会显著掉点（频率选择仅24.43%）。适用边界是：需要大量实体/事实型知识注入、且GPU显存受限的后训练场景；对纯通用能力提升，论文只报告“可比或更好”。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

LexA由两部分组成：CPU内存中的词法嵌入库E（M行、每行r维），以及每个投影位置上紧凑的GPU端门控模块（门控投影G、输出投影P、共享嵌入s）。对冻结权重W的每个投影，适配输出为 Wx + P[SiLU(Gx) ⊙ (s + e_t)]，其中e_t是当前位置匹配到的词法嵌入之和。库越大，容量越大，而G、P、s大小不变。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 建库 | 适配语料（训练记录） | 按TF-IDF式打分选出的top-M词法模式（unigram/bigram/trigram）及其专属嵌入行 |
| 训练/推理前向 | token序列 + 隐藏状态x_t | 匹配行号集合R_t → 取回嵌入求和得e_t → 经门控与P映射后加到Wx_t |
| 训练更新 | 当前步被访问的行及其梯度 | 仅更新被访问行；未访问行的AdamW更新延迟到下次被访问时重放 |

**操作步骤**

1. **语料感知的模式选择**：对候选unigram/bigram/trigram按 score(u)=log(1+c(u))·log(N/df(u)) 打分，选top-M作为词法键，每个键在CPU库中占一行嵌入。选择只用训练语料，不跨记录或排除token边界。
2. **精确多阶查找**：在每个token位置t，检查以该位置结尾的unigram、bigram、trigram是否命中词法键，得到行号集合R_t（|R_t|≤3），取回对应嵌入并求和得e_t；无命中则e_t=0，由共享嵌入s兜底。
3. **门控整合进冻结主干**：用当前隐藏状态x_t计算门控SiLU(Gx_t)，与(s+e_t)逐元素相乘，再经P映射后加到冻结投影输出Wx_t上。每个投影位置有独立的G、P、s、E，但共享同一套词法键。
4. **稀疏CPU访问与延迟优化器更新**：库和优化器状态常驻CPU；每步只把被访问的行传到GPU。未访问行的AdamW更新在下次被访问时按零梯度重放（含动量衰减与权重衰减），在精确算术下保持稠密AdamW递推。

**公式**

```text
y_t = W x_t + P[ SiLU(G x_t) ⊙ (s + e_t) ],  e_t = Σ_{j∈R_t} v_j, |R_t| ≤ 3
```

**白话：**白话解释：W是冻结的主干投影，x_t是当前位置隐藏状态；G把x_t压成r维门控信号，SiLU做非线性；s是每个位置都贡献的共享嵌入，e_t是当前位置命中的最多3个词法嵌入之和；两者相加后被门控逐元素调制，再经P映射回输出维度，加到主干输出上。库扩大只增加E的行数，不改变G、P、s的尺寸。

> **贯穿例子：一条传记问答**
>
> 假设训练语料里有一条传记提到“Alice Zhang”，词法选择阶段把“Alice Zhang”这个bigram选入库，分配一行嵌入v_j。推理时问题为“What is Alice Zhang's job?”：在“Zhang”这个位置，以它结尾的bigram“Alice Zhang”命中，R_t={j}，取回v_j作为e_t；门控Gx_t根据上下文决定放大或抑制这部分信息，经P映射后加到该层投影输出。若问题里出现的是未入库的普通词，R_t为空，e_t=0，只剩共享嵌入s提供通用适配。训练时，只有被命中的行会被传回CPU更新，其余行保持不动，等下次被访问时再重放错过的AdamW步。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验覆盖三类设定：合成传记（Bio8K/16K/32K，Qwen3-0.6B-Base）、真实知识获取WikiDYK（Qwen2.5-1.5B-Base）、以及七个通用下游任务（Qwen3-1.7B-Base）。基线包括稠密适配器LoRA、BoRA和稀疏适配器SMoRA、LoRA-MoE，配置按“每token激活参数大致匹配”而非名义秩来选。

*WikiDYK知识获取（Qwen2.5-1.5B-Base，较低激活预算组，准确率%）*

| 方法 | Active Params (M) | GPU Params (M) | Average |
| --- | --- | --- | --- |
| LoRA (r=16) | 18.46 | 18.46 | 25.64 |
| BoRA (r=16,b=16) | 19.27 | 19.27 | 26.83 |
| SMoRA (R=16,k=9) | 18.53 | 26.61 | 24.93 |
| LoRA-MoE (E=4,r=8,k=2) | 20.50 | 38.97 | 27.36 |
| LexA (r=16,M=256K) | 18.48 | 18.47 | 33.63 |

读数字：在激活参数几乎相同（约18.5M）的条件下，LexA的GPU参数只有18.47M，却把WikiDYK平均分做到33.63%，比LoRA高7.99个百分点，也高于所有稀疏基线。较高预算组（约37–39M）LexA为36.19%，同样领先。合成传记上，词法库从4K扩到128K使QA准确率从26.65%升到88.76%，GPU模块固定10.10M；LoRA r=128用80.74M GPU参数达到72.28%。通用任务上LexA平均58.2，基线在57.0–57.5之间。

> **读数字前先看条件**
>
> 这些数字是在特定主干（Qwen3-0.6B/1.7B、Qwen2.5-1.5B）、特定训练步数（传记5,210步；WikiDYK十轮、每轮3.45M监督token）和“激活参数匹配”的基线配置下得到的；WikiDYK训练数据还经过LLM生成的改写与解释增强。通用任务只报告单种子结果。因此“LexA更好”应理解为在这些设定与预算匹配下的观察，不能直接外推到更大模型或不同数据配比。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持容量扩展与准确率提升的对应关系；S2支持WikiDYK上LexA相对LoRA的领先；S3支持训练吞吐随库扩大基本不变、GPU显存仅小幅增长。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **词法模式选择策略** ｜ 状态：已报告
  - 设置：Bio8K，32K库条目，比较TF-IDF、频率、随机、哈希四种选择
  - 结果：TF-IDF 72.25%，哈希51.71%，频率24.43%，随机4.53%；TF-IDF token覆盖率仅27.95%但实体专属覆盖率98.67%
  - 判断：选择“信息量高”的模式比追求覆盖率更重要
- **词法嵌入整体贡献** ｜ 状态：已报告
  - 设置：推理时屏蔽全部词法嵌入，不重训
  - 结果：WikiDYK从33.63%降到3.17%，Bio32K从85.78%降到0.47%
  - 判断：模型的事实获取高度依赖词法嵌入
- **n-gram阶数贡献** ｜ 状态：已报告
  - 设置：只保留unigram，或屏蔽unigram保留bigram/trigram
  - 结果：只留unigram：WikiDYK 5.85%、Bio32K 1.04%；屏蔽unigram：28.01%、79.86%
  - 判断：高阶词法模式（bigram/trigram）贡献远大于unigram
- **层位置贡献** ｜ 状态：已报告
  - 设置：分别屏蔽早/中/晚层的词法嵌入
  - 结果：屏蔽早层：32.92%/83.65%；中层：31.77%/44.53%；晚层：4.97%/16.97%
  - 判断：后训练中词法记忆主要在较晚层起作用，与预训练架构偏好早层不同
- **投影类型贡献** ｜ 状态：已报告
  - 设置：分别屏蔽attention与MLP投影上的词法嵌入
  - 结果：屏蔽attention：10.89%/6.93%；屏蔽MLP：18.04%/60.62%
  - 判断：两类投影都参与，attention屏蔽影响更大
- **CPU库 vs GPU库的训练效率** ｜ 状态：已报告
  - 设置：256K库，Qwen2.5-1.5B，H100，比较库放CPU与放GPU
  - 结果：吞吐25.628K vs 25.810K supervised tokens/s，峰值GPU显存63.8 vs 72.0 GiB
  - 判断：CPU放置以极小吞吐代价换取显著显存节省
- **延迟AdamW数值正确性** ｜ 状态：已报告
  - 设置：与稠密FP64 AdamW对比，240步，三种配置
  - 结果：FP32稠密与延迟实现的最大相对ℓ2误差同量级（权重6.96 vs 6.92，×10^-7）
  - 判断：延迟更新在数值上与稠密更新一致
- **词法变体鲁棒性** ｜ 状态：已报告
  - 设置：Bio32K上重分词、拼写错误、代词指代；WikiDYK上别名替换
  - 结果：LexA四项均最高：8.67/22.46/84.85/36.12，基线最高分别为2.75/3.53/21.52/28.83
  - 判断：LexA对词法变化更鲁棒，但重分词与拼写错误下绝对准确率仍低
- **词法引导干预** ｜ 状态：已报告
  - 设置：把A名字内部的词法路由替换为B的嵌入，输入token与权重不变
  - 结果：24对实体中24次主属性干预、22次第二属性干预输出与供体一致
  - 判断：学到的词法嵌入可直接引导实体事实预测
- **更大模型上的组件消融** ｜ 状态：材料缺失
  - 设置：材料未提供在7B等更大主干上对门控、共享嵌入等组件的逐项消融
  - 结果：材料未报告
  - 判断：无法判断各组件在更大模型上的相对贡献
- **门控模块G/P与共享嵌入s的单独消融** ｜ 状态：未报告
  - 设置：材料未给出去掉G、P或s的对照实验
  - 结果：材料未报告
  - 判断：无法量化门控与共享嵌入各自的必要性

分析段落：消融结果指向一个一致的故事——LexA的收益来自“选对词法模式 + 在较晚层通过attention/MLP注入 + 高阶n-gram”。TF-IDF选择虽然只覆盖27.95%的token位置，却让98.67%的个体拥有专属词法键，这解释了为什么它远胜覆盖率94%的频率选择。屏蔽实验显示晚层词法嵌入被屏蔽后准确率崩塌（WikiDYK 4.97%），说明后训练中的词法记忆承担的是“把新事实接到冻结主干已有表示上”的角色，而非预训练式的局部模式重建。效率方面，CPU库在256K规模下与GPU库吞吐几乎相同（25.628K vs 25.810K），显存省8.2 GiB，说明可预测寻址与细粒度访问确实把CPU访问代价压到了可接受范围。

**论文自述局限**

- 研究聚焦于建立CPU词法适配作为扩展后训练容量的实用方法，探索更大语言模型和大规模训练设置留待未来工作。
- 词法路由如何适配更多样的训练设置、以及大型外部参数存储如何支持持续适配，仍是开放方向。
- 路由步骤依赖输入，无法折叠进固定主干权重；所有适配器未合并时LexA吞吐与LoRA相当，但优于被评估的稀疏路由基线。
- 伦理方面：扩大可训练容量可能增加对敏感、专有或错误信息的记忆，词法路由本身不提供隐私保护或选择性遗忘保证。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 把词法嵌入库放在CPU内存、GPU端只保留固定大小的门控模块，可以在GPU参数不增长的情况下扩展适配容量：4K→128K库使传记QA从26.65%升到88.76%，GPU模块固定10.10M。
- 在WikiDYK知识获取上，LexA以约18.5M激活参数达到33.63%，高于LoRA的25.64%和所有被评估基线。
- 训练吞吐随CPU库从16K扩到256K基本不变（约25.6K supervised tokens/s），峰值GPU显存仅从61.2增至63.8 GiB；256K时CPU库比GPU库省8.2 GiB显存而吞吐相近。
- 词法模式选择、层位置与n-gram阶数对效果影响显著；学到的词法嵌入可通过路由替换直接引导实体事实预测。

**结论成立的条件**

- 主干为Qwen3-0.6B/1.7B或Qwen2.5-1.5B等中小规模模型；更大模型上的效果材料未提供。
- 基线按“每token激活参数大致匹配”配置，而非名义秩匹配；换一种匹配口径结论可能不同。
- 任务以知识/事实获取为主；通用下游任务上LexA只是“可比或更好”（平均58.2 vs 57.0–57.5）。
- 训练语料经过特定增强（WikiDYK的改写与解释由LLM生成），且通用任务为单种子结果。
- 推理时适配器未合并；若允许合并或使用CUDA graphs，效率对比可能变化。

**仍不确定或未覆盖的部分**

- 更大语言模型（如7B以上）与大规模训练设置下的表现，论文明确列为未来工作。
- 门控投影G、输出投影P、共享嵌入s的单独消融未报告，无法判断各组件必要性。
- 库规模并非越大越好：Bio32K上1M库比128K掉16.9个百分点，材料只给出“38%条目出现≤4次”的解释，未给出通用选库准则。
- 重分词与拼写错误下LexA绝对准确率仍低（8.67%、22.46%），词法寻址对表面形式变化的脆弱性未解决。
- 隐私、选择性遗忘与事实正确性无保证，论文在伦理部分明确说明未建立这些保证。

> **带走一句话**
>
> LexA的启示是：当容量瓶颈在GPU显存时，把“可预测寻址的稀疏参数”放到CPU，并用细粒度访问与延迟优化器更新控制代价，就能在不扩大GPU模块的前提下扩展后训练容量——但前提是词法模式选得准、任务以知识注入为主、且接受路由不可合并的推理约束。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第3句 — “expanding the lexical bank from 4K to 128K entries improves QA accuracy from 26.65% to 88.76% while keeping GPU-resident adapter parameters fixed at 10.10M” 支持：容量扩展落在CPU库、GPU模块固定时准确率大幅提升
- **[S2]** 摘要第4句 — “LexA also improves knowledge acquisition on WikiDYK (33.63% vs. 25.64% for LoRA)” 支持：WikiDYK上LexA相对LoRA的知识获取优势
- **[S3]** 摘要第5句 — “Scaling the CPU-resident bank from 16K to 256K entries maintains nearly constant training throughput with modest GPU memory growth.” 支持：训练吞吐随库扩大基本不变、GPU显存仅小幅增长
- **[S4]** §3.2 公式(1) — “\mathbf{y}_{t}=\mathbf{W}\mathbf{x}_{t}+\mathbf{P}\left[\operatorname{SiLU}(\mathbf{G}\mathbf{x}_{t})\odot(\mathbf{s}+\mathbf{e}_{t})\right].” 支持：门控整合词法嵌入的具体公式
- **[S5]** §3.3 公式(2) — “\operatorname{score}(u)=\log\left(1+c(u)\right)\log\frac{N}{\operatorname{df}(u)},” 支持：TF-IDF式词法模式打分函数
- **[S6]** §3.3 公式(3) — “\mathbf{e}_{t}=\sum_{j\in\mathcal{R}_{t}}\mathbf{v}_{j},\qquad|\mathcal{R}_{t}|\leq 3.” 支持：多阶查找最多取3个嵌入求和
- **[S7]** §4.1 第2段 — “As the lexical bank grows from 4K to 128K entries, accuracy increases by 62.11 pp, from 26.65% to 88.76%, while the GPU-resident module remains fixed at 10.10M parameters.” 支持：容量扩展的准确率增益与GPU模块固定
- **[S8]** §4.1 第2段 — “The strongest evaluated baseline, LoRA with $r=128$ , reaches 72.28% accuracy with 80.74M GPU-resident adapter parameters.” 支持：最强基线LoRA r=128的准确率与GPU参数
- **[S9]** §4.2 第2段 — “As shown in Table 1, LexA achieves 33.63% acquisition accuracy, outperforming LoRA (25.64%) by 7.99 pp and surpassing all other evaluated baselines.” 支持：WikiDYK上LexA领先LoRA 7.99个百分点
- **[S10]** §4.3 第2段 — “As shown in Table 2, LexA achieves an average score of 58.2, compared with 57.0 to 57.5 across the evaluated baselines, consistently achieving comparable or better performance on all tasks.” 支持：通用下游任务上LexA平均分58.2，基线57.0–57.5
- **[S11]** §4.5 第2段 — “At 256K entries, CPU-bank training achieves similar throughput to GPU-bank training (25.628K versus 25.810K supervised tokens/s), while reducing peak GPU memory from 72.0 to 63.8 GiB.” 支持：CPU库与GPU库吞吐相近、显存节省8.2 GiB
- **[S12]** §5.1 表5段 — “As shown in Table 5, TF-IDF achieves 72.25% accuracy, compared with 51.71% for hashing and 24.43% for frequency-based selection.” 支持：TF-IDF模式选择优于哈希与频率选择
- **[S13]** §5.1 第2段 — “Masking lexical embeddings at inference reduces WikiDYK acquisition from 33.63% (Table 1) to 3.17% and Bio32K accuracy from 85.78% to 0.47% (Table 6).” 支持：屏蔽词法嵌入后准确率崩塌，说明其关键作用
- **[S14]** §5.2 第2段 — “masking early-layer lexical embeddings has little effect on factual acquisition, whereas masking late-layer embeddings causes substantial performance degradation on both benchmarks.” 支持：词法记忆主要在较晚层起作用
- **[S15]** §5.3 第2段 — “For pronouns, LexA scores 84.85% vs. 21.52% for BoRA.” 支持：代词指代场景下LexA鲁棒性优势
- **[S16]** §5.4 第3段 — “Across 24 selected entity pairs, the resulting answers match the donor’s facts in all 24 primary-attribute interventions.” 支持：词法路由替换可引导实体事实预测
- **[S17]** §4.4 第2段 — “With its CPU-resident bank, LexA uses 42.7% less peak GPU memory than Engram Adapter.” 支持：相对Engram Adapter的显存优势
- **[S18]** §4.4 第2段 — “By retrieving compact embeddings, LexA transfers $1/37$ as many bytes per token and achieves $4.9\times$ the training throughput of MEFT.” 支持：相对MEFT的传输量与吞吐优势
- **[S19]** §4.1 第3段 — “Table 10 shows that further increasing the bank to 1M entries improves accuracy on Bio100K but lowers it on Bio32K.” 支持：库并非越大越好，Bio32K上1M库掉点
- **[S20]** Limitations 第1段 — “exploring substantially larger language models and large-scale training setup remains an important direction for future work.” 支持：论文自述局限：更大模型与大规模训练留待未来
- **[S21]** Limitations 第2段 — “As with other input-dependent sparse adapters, the routing step cannot be folded into fixed backbone weights.” 支持：路由不可折叠进主干权重，推理时适配器不能合并
- **[S22]** §4.5 第3段 — “At 256K entries and batch size 32, peak usage falls from 15.15 to 12.44 GiB while generation throughput drops 2.8%.” 支持：推理时CPU放置省显存、吞吐小幅下降

**论文自述局限**

- 论文自述：研究聚焦于建立CPU词法适配作为扩展后训练容量的实用方法，探索更大语言模型和大规模训练设置留待未来工作。
- 论文自述：词法路由如何适配更多样的训练设置、以及大型外部参数存储如何支持持续适配，仍是开放方向。
- 论文自述：路由步骤依赖输入，无法折叠进固定主干权重；所有适配器未合并时LexA吞吐与LoRA相当，但优于被评估的稀疏路由基线。
- 论文自述（伦理）：扩大可训练容量可能增加对敏感、专有或错误信息的记忆，词法路由不提供隐私保护或选择性遗忘保证。

**建议后续验证**

- 在7B及以上规模主干上复现Bio32K/WikiDYK与通用任务结果，检验容量扩展收益是否随模型规模保持。
- 补充门控投影G、输出投影P、共享嵌入s的单独消融，量化各组件必要性。
- 系统研究库规模与语料规模的匹配准则，解释Bio32K上1M库掉点而Bio100K上提升的现象。
- 在重分词、拼写错误等表面形式变化下测试词法寻址的鲁棒性改进方案（如规范化或模糊匹配）。
- 评估词法路由带来的记忆与隐私风险，测试改写或别名提问下是否泄露敏感事实。
- 在允许适配器合并或使用CUDA graphs的推理设置下重新测量延迟与吞吐。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45385/fig-01.png)

*图 1：Figure 2: Overview of LexA. At each projection site, token-derived addresses retrieve lexical vectors from a CPU-resident bank. A shared vector $\mathbf{s}$ and the retrieved vectors are modulated by the context-dependent gate $\mathbf{G}$ and mapped through the output projection $\mathbf{P}$ . Blue denotes shared trainable computation, orange denotes lexical memory access, and $\mathbf{W}$ is frozen. ｜ 出处：https://arxiv.org/html/2612.45385v1/lexa.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
