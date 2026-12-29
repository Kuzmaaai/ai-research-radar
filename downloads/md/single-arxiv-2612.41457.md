# Rethinking Scene Graphs in the Foundation Model Era: From Visual Relations to World-State Abstractions

> 单篇精读 · SINGLE

**核心主张：**综述追问：基础模型时代，显式场景图何时值得建、何时状态充分

- 作者：Shengqiong Wu、Michael Ying Yang、Long Chen、Angela Dai、Ranjay Krishna、Hao Fei
- 机构：未注明
- 发布时间：2026-12-25
- 来源：arXiv preprint · cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.41457v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

场景图（scene graph, SG）最初用来描述一张图里的物体以及物体之间的关系。此后研究者把它扩展到多视角观察的环境、随时间变化的场景，以及具身智能体用来规划和行动的状态。与此同时，多模态基础模型（VLM、LLM、MLLM）已经能在不显式构建场景图的情况下回答关于物体、属性和关系的问题。于是出现一个现实问题：既然基础模型可以直接回答，显式写出来的场景图到底在什么时候还值得建？这篇综述（arXiv 2612.41457，2026-12-25）就是围绕这个问题展开的。

这篇论文值得读，是因为它没有停留在“场景图有没有用”的泛泛讨论，而是把问题拆成两个可检验的条件：第一，场景图对它所服务的任务是否“状态充分”（state sufficiency），即只读场景图做出的预测和决策，是否和读全部观测历史一样好；第二，显式场景图是否提供了基础模型隐式知识所没有的东西。论文还给出了一个四级证据分级（L0–L3），用来衡量已发表实验到底把证据推到了哪一步。

材料显示，这篇综述覆盖图像、文本、视频、3D 场景和 4D 序列五类场景图，时间范围是 2015 年到 2026 年 10 月，组织原则是三个不依赖输入模态的轴：空间范围、时间范围、功能角色。它既讨论测试时抽取的场景图，也讨论训练中使用的场景图。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

从方向上看，这篇论文属于 VLM / 多模态基础模型与结构化视觉表示交叉的综述线，具体任务是：系统梳理场景图从“单图描述”到“世界状态抽象”的发展，并回答“在基础模型时代，显式场景图何时值得维护”。它不是提出一个新模型，而是提出一套分析框架，并用这套框架给已有工作分级。

*任务设定：输入、输出与成功标准*

| 维度 | 内容 |
| --- | --- |
| 输入 | 2015 年至 2026 年 10 月间构建、维护或使用场景图的工作，覆盖图像、文本、视频、3D、4D 五类模态 |
| 输出 | 沿空间范围、时间范围、功能角色三轴的组织；状态充分性的定义与 L0–L3 证据分级；每类任务的建设进展与开放问题 |
| 成功标准 | 对每类场景图回答三个问题：基础模型解决了构建中的哪些问题、读取场景图的模型要求它保留什么、已发表实验是否证明它状态充分 |

论文明确把“状态充分”作为核心判据：一个场景图对某任务状态充分，是指仅从场景图做出的最佳预测和决策，与从系统全部观测历史做出的最佳预测和决策一样好。因此，状态充分的场景图必须能把任何两个需要不同预测或不同动作的观测历史区分开。这个判据是任务相关的，不是场景图本身的绝对属性。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在几个地方。第一，基础模型虽然能开放词汇地抽取物体和关系，但把多次观测中的实体关联起来、以及在新观测到来时更新状态，仍然没有解决。第二，已有综述要么按模态和方法族组织，要么只覆盖机器人或神经符号推理等单一用途，没有跨模态追踪“从图像描述到世界状态抽象”这条线，也没有逐类检查场景图是否对用途充分。第三，评估指标只衡量与稀疏标注的一致程度，没有标准协议检验跨视角一致性和更新正确性。

**前作/既有路线及其局限**

- Chang et al. [52] 与 Zhu et al. [53]：按模态和方法族组织图像、视频和早期 3D 场景图生成，均未覆盖基础模型。
- Rotondi et al. [27]：定义 3D 场景图并评估其构建、评测和机器人开放问题，但不涉及图像或文本场景图。
- Catalano et al. [54]：只关注机器人导航与人机交互中的场景图用途。
- Khan et al. [55]：只关注神经符号视觉推理中的场景图角色。
- Xie et al. [56]：3D 场景生成综述，场景图只是其中一种技术。
- 既有场景图生成方法：在闭集词表内预测，受长尾谓词分布和稀疏标注影响，指标无法判断预测关系是否真的在图中。
- 基础模型构建的场景图：继承 VLM/MLLM 在组合与空间关系上的系统性错误和关系幻觉，且 MLLM 在两次查询之间不保留场景记录。

> **缺口一句话**
>
> 现有工作缺少一个跨模态、以“状态充分性”为判据的框架，来回答显式场景图在基础模型时代到底何时值得建、已发表证据走到了哪一步。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改的环节不是“如何把场景图建得更好”，而是“如何判断场景图是否值得建”。为什么改这个环节？因为基础模型已经能直接回答物体、属性和关系问题，继续在构建精度上内卷，无法回答“显式结构是否还有必要”这个更根本的问题。论文把判断标准从“与标注一致”换成“状态充分性”：场景图保留的信息是否足以支撑任务的预测和决策。

> **改动逻辑**
>
> 把场景图看作对世界状态的估计和抽象：它保留一部分变量、丢掉其余。它的价值取决于是否保留了任务需要的变量。于是问题从“场景图准不准”变成“场景图丢的东西是否影响任务”，这正好对应基础模型时代“隐式知识 vs 显式结构”的取舍。

借力点有两个。第一，借用强化学习中状态抽象的思路（哪些状态聚合能保持最优行为、双模拟度量、预测状态表示），把“充分性”形式化为一个分布散度上界。第二，借用基础模型提供的开放词汇和常识知识来降低构建成本，同时指出基础模型在组合与空间关系上的系统性失败，说明显式场景图的价值在于每条关系可以单独检查、纠正和跨时间保留。

> **代价与适用边界**
>
> 代价是：状态充分性依赖任务和动作集，同一个环境可以有多个充分但不完整的场景图；公式中的分布无法从已发表工作中直接计算，只能用受控比较近似，因此论文给出的是证据分级而非充分性证明。适用边界是：论文只讨论写成数据结构、节点和边带词表标签的场景图，几何重建、学习到的隐状态、场景上的程序只作为对照提及。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

这篇综述的“方法”是一套分析框架，而不是一个模型。它先把场景图形式化，再用三个轴给已有工作定位，最后用状态充分性和 L0–L3 分级评估证据。下面按输入到输出讲清这套框架怎么运作。

*框架的输入与输出*

| 环节 | 内容 |
| --- | --- |
| 输入 | 一篇构建、维护或使用场景图的工作；其模态、节点接地方式、时间范围和用途 |
| 中间表示 | 场景图 G=(V,E)；节点 v=(c_v,q_v,g_v)；边 e=(u,r,w)；空间范围（观测中心/环境中心）；时间范围（快照/片段/持久）；功能角色（描述/工具/可行动状态/预测状态） |
| 输出 | 该工作所属的轴位置、其场景图对目标任务的充分性判断、以及 L0–L3 证据等级 |

**分析步骤**

1. **形式化场景图**：把场景图写成有向带标签图 G=(V,E)。每个节点是三元组 v=(c_v,q_v,g_v)：类别、属性集合、接地（图像中的框或掩码、文本中的词跨度、视频中的轨迹、3D 中的度量范围）。每条边是 e=(u,r,w)，表示主语-谓语-宾语三元组。接地为空表示场景图是在指定或预测场景，而不是描述输入。
2. **沿三轴定位**：空间范围看节点接地来自单次观测还是多次观测的合并：观测中心 vs 环境中心。时间范围看场景图描述一个时刻、一段已录制的区间，还是当前并持续更新：快照、片段、持久。功能角色看场景图是输出本身（描述）、被另一个模型读取（工具）、被规划器反复读取（可行动状态），还是能预测动作后的变化（预测状态）。
3. **判断状态充分性**：给定任务目标 Y 和动作集 A，比较仅从场景图预测 Y 的分布与从全部观测历史 h_t 预测 Y 的分布。若对每个动作 a，两个分布的期望散度不超过任务容忍的 ε，则场景图 ε-充分。用 KL 散度时，左边等于条件互信息 I(Y;h_t|G_t,a)，即场景图丢掉的历史中关于 Y 的信息。
4. **给证据分级**：由于完整历史分布未知，无法直接计算公式，论文用 L0–L3 给已发表证据分级：L0 模式不表示任务需要的变量；L1 表示但取值来自任务不允许的来源（标注、仿真、特权状态）；L2 取值来自任务允许的输入且在线估计，但没有隔离场景图贡献的实验；L3 在 L2 条件下用消融或受控比较把增益归因于场景图。

**公式**

```text
E_{h_t}[ D( P(Y | h_t, a) || P(Y | G_t, a) ) ] ≤ ε
```

**白话：**白话解释：h_t 是系统到时刻 t 为止的全部观测和动作历史，G_t 是场景图，Y 是任务要预测的目标（问答的答案、检索的排序、规划是否成功、下一步场景图等），a 是动作，D 是两个分布的散度，ε 是任务能容忍的偏差。整句意思是：对每个动作，只读场景图做出的预测分布，与读全部历史做出的预测分布，平均差距不超过 ε，场景图就算状态充分。用 KL 散度时，左边就是场景图丢掉的历史中关于 Y 的信息量。

> **贯穿例子：杯子能不能放进架子上的空隙**
>
> 两个场景里都有“杯子在桌上、盒子在架子上”，观测都显示盒子左边有空隙，但只有一个场景的空隙够宽。一个只记录类别和“在……上”关系的场景图，对两个场景给出完全相同的图，于是读图的 LLM 规划器无法判断杯子能否放进空隙。按公式，目标 Y 是“能否放入”，两个历史对应不同的 Y，但同一个 G_t，所以 P(Y|G_t,a) 无法区分，散度大于 0，场景图不充分。若场景图额外保留杯子尺寸和空隙宽度，两个场景被分开，散度降为 0，场景图对“能否放入”这个任务充分。这个例子也说明充分性是任务相关的：对“去哪里拿杯子”这个任务，只记录“杯子在桌上”就够。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

这篇综述没有传统意义上的主实验，它的“主结果”是对已发表证据的汇总判断。论文按任务和不足类型给证据分级，并给出几条总体结论。材料中可核对的结论包括：受控比较显示场景图对检索、问答、生成和仿真导航有贡献；在少数测试“只读场景图 vs 读原始输入”的研究中，只读场景图的模型得分更低；操作任务需要的物体状态大多来自标注或仿真器；尚无系统学会预测自己估计的场景图在自身动作下如何变化。

*论文汇总的总体判断（材料原文可核对项）*

| 维度 | 论文判断 |
| --- | --- |
| 构建 | 基础模型提供词汇和常识知识；跨观测实体关联与状态更新仍未解决 |
| 使用 | 受控比较显示场景图对检索、问答、生成、仿真导航有贡献；少数测试中只读场景图得分低于读原始输入 |
| 具身操作 | 所需物体状态大多来自标注或仿真器；尚无系统学习预测自身估计的场景图在自身动作下如何变化 |
| 评估 | 现有指标衡量与稀疏标注的一致；没有标准协议检验跨视角一致性和更新正确性 |
| 结论 | 显式场景图仍值得维护，用于需要独立于基础模型检查、跨时间查询、编辑或跨任务复用的内容 |

怎么读这些结论？第一，“场景图有贡献”的证据在检索、问答、生成上最强，因为这些任务中场景图描述或指定一个场景，有无场景图的实验能显示其贡献。第二，具身任务证据较弱：导航只在仿真中做过有无场景图的比较，操作所需状态多来自标注或仿真器。第三，只读场景图得分更低这一观察，说明场景图作为唯一输入会丢失信息，但这不等于场景图无用，而是说明它需要与原始输入配合，或需要保留任务相关变量。

> **读数字前先看条件**
>
> 材料没有给出具体数值结果表，所有判断都是定性汇总。读这些结论时要注意：证据等级是分任务、分不足类型给出的；L3 要求同一方法在同一任务设定下既满足 L2 又做受控比较，不同论文的在线构建和真值场景图消融不能相加；低等级可能反映缺少实验，而不一定反映方法本身不行。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“受控比较显示场景图对检索、问答、生成、仿真导航有贡献，且只读场景图得分更低”；S2 支持“操作所需状态多来自标注或仿真器，尚无系统预测自身动作下的场景图变化”；S3 支持“现有指标只衡量与稀疏标注的一致，缺少跨视角一致性和更新正确性的标准协议”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **状态充分性四级证据分级（L0–L3）** ｜ 状态：已报告
  - 设置：按任务和不足类型，对已发表方法族分级：L0 模式不表示所需变量；L1 表示但取值来自标注/仿真/特权状态；L2 取值来自允许输入且在线估计；L3 在 L2 条件下有消融或受控比较
  - 结果：检索、问答、生成证据最强；具身任务较弱；尚无系统达到“预测自身估计场景图在自身动作下变化”
  - 判断：分级框架本身是论文提出的分析工具，材料给出了定义和总体判断，但未给出逐方法族的完整分级表
- **只读场景图 vs 读原始输入的受控比较** ｜ 状态：已报告
  - 设置：固定读取场景图的模型，只改变输入为场景图或原始观测
  - 结果：在少数测试该比较的研究中，只读场景图的模型得分低于读原始输入的模型
  - 判断：说明场景图作为唯一输入会丢失任务相关信息，但不等于场景图无用
- **跨观测实体关联的单独评估** ｜ 状态：已报告
  - 设置：评估系统能否判断不同观测中的区域是否同一实体
  - 结果：材料指出很少有方法单独评估跨视角实体关联
  - 判断：这是构建环节的开放问题，证据不足
- **持久场景图更新正确性的标准评估协议** ｜ 状态：已报告
  - 设置：检验场景图在环境变化后更新是否正确、跨视角是否一致
  - 结果：材料指出没有标准协议检验跨视角一致性和更新正确性
  - 判断：评估环节的缺口，论文将其列为开放问题
- **具体数值消融表（各组件贡献的定量结果）** ｜ 状态：不适用
  - 设置：对某方法逐组件移除并报告数值
  - 结果：材料为综述，未提供具体数值消融表
  - 判断：不能从材料判断具体方法的组件级数值贡献
- **预测自身估计场景图在自身动作下变化的系统** ｜ 状态：未报告
  - 设置：系统估计场景图并学习动作后的场景图转移
  - 结果：材料指出尚无系统学会这一点
  - 判断：这是论文指出的开放问题，不是消融实验

分析这些条目：论文的“消融”不是对某个模型逐组件移除，而是对证据本身做分级审查。最有信息量的是“只读场景图 vs 读原始输入”的受控比较，它最接近公式 3 的信息损失，但材料指出只有少数研究做了这个比较。跨观测实体关联和更新正确性评估被明确列为开放问题，说明构建和评估两个环节的证据都不足。具体数值消融表在材料中不存在，因为这是综述而非实验论文，不能据此判断任何具体方法的组件贡献。

**论文自述局限（材料中明确指出的开放问题与证据不足）**

- 跨观测实体关联与状态更新仍未解决；很少有方法单独评估跨视角实体关联。
- 大多数持久场景图只处理一种变化，且各有自己的评估协议。
- 操作任务需要的物体状态大多来自标注或仿真器，而非在线估计。
- 尚无系统学会预测自己估计的场景图在自身动作下如何变化。
- 现有评估指标只衡量与稀疏标注的一致，没有标准协议检验跨视角一致性和更新正确性。
- 在少数测试中，只读场景图的模型得分低于读原始输入的模型。
- 证据等级低可能反映缺少实验，而不一定反映方法本身不行。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 场景图应从单图描述扩展到世界状态抽象，沿空间范围、时间范围、功能角色三轴组织。
- 显式场景图是否值得建，取决于两个条件：对任务状态充分，以及提供基础模型隐式知识没有的东西。
- 基础模型提供了开放词汇和常识知识，但跨观测实体关联和状态更新仍是开放问题。
- 受控比较显示场景图对检索、问答、生成和仿真导航有贡献；只读场景图在少数测试中得分低于读原始输入。
- 显式场景图仍值得维护，用于需要独立于基础模型检查、跨时间查询、编辑或跨任务复用的内容。

**结论成立的条件**

- 状态充分性是任务相关的：同一环境可以有多个充分但不完整的场景图，结论只对给定目标和动作集成立。
- 证据分级是分任务、分不足类型给出的；L3 要求同一方法在同一任务设定下既满足 L2 又做受控比较。
- 综述范围限定为写成数据结构、节点和边带词表标签的场景图；几何重建、学习隐状态、场景程序只作对照。
- 时间范围是 2015 年至 2026 年 10 月的工作；结论反映该时间点的已发表证据。

**仍不确定或未覆盖的部分**

- 材料未提供具体数值结果表，无法核对各任务的具体性能数字。
- 材料未给出逐方法族的完整 L0–L3 分级表，只给出总体判断。
- 跨观测实体关联和更新正确性缺少标准评估协议，相关结论只能定性。
- 具身任务证据主要来自仿真，真实机器人上的有无场景图比较材料未报告。
- 预测自身估计场景图在自身动作下变化的系统尚不存在，相关能力未覆盖。

> **带走一句话**
>
> 基础模型时代，显式场景图的价值不在于替代基础模型，而在于它把任务需要的状态变量写出来，让每条关系可检查、可纠正、可跨时间保留；是否值得建，先问它对任务是否状态充分。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 5 句 — “controlled comparisons show that scene graphs contribute to retrieval, question answering, generation, and simulated navigation, and in the few studies that test it, a model that reads the scene graph alone scores lower than one that reads the raw input.” 支持：主结果中“场景图对检索、问答、生成、仿真导航有贡献，且只读场景图得分低于读原始输入”的判断。
- **[S2]** 摘要第 6 句 — “The object states that manipulation needs come mostly from annotation or simulators, and no system yet learns to predict how a scene graph that it estimates itself changes under its own actions.” 支持：主结果与消融中“操作所需状态多来自标注或仿真器，尚无系统预测自身动作下的场景图变化”的判断。
- **[S3]** 摘要第 7 句 — “existing metrics measure agreement with sparse annotation, and no standard protocol tests consistency across views or the correctness of updates.” 支持：主结果与消融中“评估指标只衡量与稀疏标注的一致，缺少跨视角一致性和更新正确性的标准协议”的判断。
- **[S4]** §1.2 第 4 段 — “We call an SG state-sufficient for a task when the best predictions and decisions that a system can make from the SG alone are as good as those that it can make from everything that it has observed” 支持：方法节中状态充分性的定义。
- **[S5]** §2.3 公式 (3) — “where $D$ is a divergence between distributions, such as the Kullback-Leibler divergence, $\varepsilon$ is the deviation that the task tolerates, and the expectation runs over the histories that the system may receive.” 支持：方法节中状态充分性公式的符号含义：D 是分布散度，ε 是任务容忍的偏差，期望对系统可能收到的历史取。
- **[S6]** §2.3 Levels of evidence 列表 — “L0: the schema does not represent the variables that the task needs.” 支持：方法节与消融节中 L0–L3 证据分级的定义。
- **[S7]** §1.3 贡献列表第 3 条 — “At L0, the SG does not represent the variables that the task needs. At L1, it represents them, but their values come from sources that the task does not allow, such as annotation or simulation.” 支持：消融节中证据分级各等级的含义。
- **[S8]** §1.3 贡献列表第 2 条 — “Few methods evaluate the association of entities across views on its own [32, 33], and most persistent SGs handle one kind of change, each with an evaluation protocol of its own [13, 57, 58].” 支持：消融节中“跨观测实体关联缺少单独评估、持久场景图评估协议不统一”的判断。
- **[S9]** 摘要最后一句 — “We conclude that explicit scene graphs remain worth maintaining for content that has to be checked independently of a foundation model, queried over time, edited, or reused across tasks.” 支持：总结节中论文的最终结论。
- **[S10]** §1.2 第 3 段 — “VLMs fail systematically on compositional and spatial relations [45, 46, 47, 48, 49], MLLMs hallucinate relations as well as objects [50], in one benchmark more seriously than objects [51], and an MLLM keeps no record of a scene from one query to the next.” 支持：解决思路中“显式场景图提供基础模型隐式知识所没有的东西”的借力点。
- **[S11]** §2.3 Dependence on the task 段 — “Sufficiency holds only for a given target and set of actions, so one environment admits several sufficient SGs, and a sufficient SG need not be complete.” 支持：总结节中“状态充分性是任务相关的”这一成立条件。
- **[S12]** §1.3 贡献列表第 3 条 — “A family of methods reaches L3 only if one method meets the conditions of L2 and makes the controlled comparison in the same task setting, so online construction in one paper and an ablation on ground-truth SGs in another do not add up to L3.” 支持：主结果 callout 中“不同论文的在线构建和真值场景图消融不能相加”的读数字条件。

**论文自述局限**

- 材料未明确列出论文自述局限；依据是摘要与 §1.3 以开放问题形式指出的证据不足：跨观测实体关联与状态更新未解决、操作状态多来自标注或仿真器、尚无系统预测自身动作下的场景图变化、缺少跨视角一致性和更新正确性的标准评估协议。
- 论文自述证据等级低可能反映缺少实验，而不一定反映方法本身不行（§2.3 Levels of evidence）。
- 综述范围限定为写成数据结构、节点和边带词表标签的场景图；几何重建、学习隐状态、场景程序只作对照（§2.4）。

**建议后续验证**

- 在同一任务设定下，对同一方法同时做在线构建和“只读场景图 vs 读原始输入”的受控比较，检验能否达到 L3。
- 为跨观测实体关联设计单独评估协议，检验不同视角下同一实体是否被正确合并。
- 为持久场景图设计标准更新正确性协议，检验环境变化后场景图是否被正确纠正。
- 在真实机器人上重复仿真中的有无场景图导航比较，检验结论是否迁移到真实环境。
- 构建能预测自身估计场景图在自身动作下变化的系统，并检验多步 rollout 的准确性。
- 在具体任务上计算或近似公式 (3) 的条件互信息，检验状态充分性判据的实用性。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41457/fig-01.jpg)

*图 1：Figure 1 : Scene graphs, from visual relations to world-state abstractions. The same living room in four graphs, each object in one color throughout. (a) A graph of one photograph; (b) a graph of the room that agrees across two cameras; (c) the graph after a person enters and the mug moves to the shelf (dotted arrow), with the stale edge dashed and the new edges thick; (d) the graph $G_{t}$ at time $t$ as the state over which a robot plans. ｜ 出处：https://arxiv.org/html/2612.41457v1/figures/scenes/viewAc.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41457/fig-02.jpg)

*图 2：Figure 6 : One detailed scene graph (SG) of a room and two coarser SGs derived from it for different tasks. (a) The room at time $t$ ; (b) the detailed SG; (c) the SG for navigation, in which gray nodes are places and merged furniture; (d) the SG for picking up the mug. ｜ 出处：https://arxiv.org/html/2612.41457v1/figures/scenes/isoT2.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41457/fig-03.jpg)

*图 3：Figure 8 : Open-vocabulary and foundation-model-based scene graph generation, with each object in one color throughout. (a) Captions and LLMs as supervision; (b) synthetic graphs from a teacher; (c) text-embedding classifier; (d) hypothesize and verify. Blue boxes are trained modules and amber boxes pretrained models. Dashed blue edges in (b) mark relations that a model adds, and blue text and the dashed bar in (c) mark a predicate name added at inference. LLM, large language model; MLLM, multimodal large language model; sim, similarity. ｜ 出处：https://arxiv.org/html/2612.41457v1/figures/scenes/streetB.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41457/fig-04.jpg)

*图 4：Figure 9 : Textual scene graph parsing and alignment. (a) Rule-based parsing; (b) learned parsers and abstract meaning representation (AMR); (c) discourse-level parsing; (d) aligning textual and image scene graphs. Solid blue arcs are dependency relations with Universal Dependencies labels, dotted elements in (b) are dropped in the conversion to a scene graph, dashed gray lines in (d) join corresponding nodes, and amber marks a second node for one entity in (c) and a node or relation found in only one of the two graphs in (d). LM, language model. ｜ 出处：https://arxiv.org/html/2612.41457v1/figures/scenes/streetA.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41457/fig-05.jpg)

*图 5：Figure 10 : One living room observed from two positions. (a) View from the door; (b) the room from above, with the cameras of (a) and (c) and their fields of view; (c) view from the window; (d) one environment-centric scene graph for the room, with nodes placed as in (b). Boxes and graph nodes mark objects in their fixed colors. The highlighted predicates swap between (a) and (c), and the framed predicates in (d) state the same relations in the room frame, with the predicate of each view in gray above them. A letter at a node of (d) names a view that shows the object. N, north. ｜ 出处：https://arxiv.org/html/2612.41457v1/figures/scenes/vDoor.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41457/fig-06.png)

*图 6：Figure 11 : Scene graphs over a reconstructed 3D scene. (a) Geometry-first prediction from point-cloud segments; (b) distillation from 2D models; (c) a hierarchy of places, rooms, and a building. In (c), gray dots are places, and dashed lines link room nodes to their rooms. Blue boxes are trained modules, and amber boxes are pretrained models. RGB-D, color and depth. ｜ 出处：https://arxiv.org/html/2612.41457v1/figures/scenes/isoT1_points.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
