# Teaching Video Agents When and Where to Look with Counterfactual Information Gain

> 单篇精读 · SINGLE

**核心主张：**用反事实信息增益教视频智能体何时看、看哪里，避免冗余检索。

- 作者：Yijie Ding、Yuxiao Qu、Gunjan Dhanuka、Yonatan Bisk、Leena Mathur
- 机构：未注明
- 发布时间：2026-12-30
- 来源：ICLR 2027 · arXiv cs.CV
- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48290v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

长视频理解是视频智能体的核心场景：视频动辄几十分钟到数小时，模型不可能把全部帧塞进上下文，于是需要“按需检索”——先看一段概览帧，再决定是否调用工具去取更细的片段。论文指出，这类主动检索智能体已显示出强潜力，但每次检索会向上下文加入数千 token，且无关检索会引入噪声、干扰推理。

现实问题因此变成两个耦合决策：何时看（现有证据够不够，要不要再检索一次）与看哪里（检索哪个时间段最有用）。论文观察到现有视频智能体的检索行为往往不随问题所需证据量变化——无论概览是否已经足够，它们都倾向于以相近频率调用工具。这既浪费 token，也可能因冗余检索而降低准确率。

这篇论文值得读的地方在于：它不靠人工标注“该不该调用工具”的标签，也不靠教师蒸馏的长推理轨迹，而是用强化学习直接从“同一推理前缀下，调用工具 vs 直接回答”的反事实对比中学习边际收益。训练数据仅 4.8K 样本、无 SFT 阶段，却在六个基准上取得有竞争力的结果，并展示了可解释的自适应检索行为。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

本文属于 agentic-ai 方向下的“工具调用型视频智能体”研究线：模型在推理过程中交替进行文本推理与视觉证据检索（tool call），而不是一次性看固定采样帧后作答。

*任务设定：输入、输出与成功标准*

| 要素 | 设定 |
| --- | --- |
| 输入 | 文本问题 q + 均匀采样的初始帧 V_init（评估时 Video-MME 等给 1024 帧，Video-MMMU/Charades-STA 给 256 帧） |
| 动作空间 | 每轮先产生推理 R_t，再选择 STOP（直接给答案）或 LOOK（请求一个视频区间，工具返回该区间内均匀采样的帧） |
| 输出 | 多选题（MCQ）的选项字母，或时序定位（TG）的起止时间区间 |
| 预算约束 | 最多 K 次检索（训练 K=3，评估最多 3 次工具调用，每次最多返回 64 帧） |
| 成功标准 | MCQ 用准确率，TG 用 mIoU；同时关注工具调用次数与推理成本 |

成功标准不只是“答对”，还包括“用合适的检索次数答对”：论文明确把“在有限检索预算下获取必要信息”作为研究问题，并在分析中同时报告准确率、工具调用分布、检索证据质量与推理成本。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有训练视频智能体的方法，奖励信号通常来自答案正确性、标注匹配（如检索区间与真值证据窗口的 IoU）或裁判模型打分。论文指出这些奖励不能直接刻画“在智能体已知内容的基础上，多调用一次工具的边际收益”：当概览帧已经足够答题时，一次与真值完全匹配的检索仍可能拿到高奖励，尽管它是不必要的。

另一类方法用预计算标签、外部模型或单独训练的停止网络来判断工具调用是否必要，但它们没有与“从同一状态出发可以采取的替代动作”做对比。信息增益类方法（如 IGPO）沿自身轨迹度量增益，也不比较同一状态下的不同动作，因此无法回答“这次调用是否必要”或“换一个检索会不会更有信息”。

**既有路线及其局限**

- 结果奖励 RL（如 GRPO）：轨迹级奖励不直接指出哪次调用改善了答案；论文消融中 GRPO 在 94.1% 的评估轨迹上恰好调用一次工具。
- 标注匹配奖励（AR）：用检索区间与真值证据窗口的 IoU 做稠密奖励；当概览已足够时，不必要的检索仍可能拿高分。
- 信息增益奖励（IR/IGPO）：沿自身轨迹度量答案对数概率的提升，但不与同一前缀下的替代动作对比，无法判断调用是否必要。
- 必要性标签/停止网络：依赖预计算标签或外部模型，未与替代动作比较。

> **缺口一句话**
>
> 现有奖励无法回答“从当前状态出发，多调用一次工具是否比直接回答更有价值”，导致智能体学不会自适应地决定何时看、看哪里。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“奖励信号”这个环节，而不是改模型结构、检索工具或提示词。理由在于：问题被诊断为“训练信号没有刻画边际收益”，而不是“模型能力不足”或“工具不够好”。如果奖励本身不能区分“必要检索”与“冗余检索”，再强的模型也会学成固定调用模式。

具体做法是反事实 rollout：从同一个推理前缀 s_{t-1} 出发，采样 G 条续写，每条最多再做一次工具调用——要么直接回答（STOP），要么检索一次再回答（LOOK）。然后用一个冻结的参考模型计算每条续写在给出最终答案前的“信息势” Φ(s)=log π_ref(y*|s)，即参考模型对正确答案的置信度。同一前缀下所有续写共享的起始势在组内归一化时抵消，归一化后的奖励就是“反事实信息增益”：这条续写比同前缀的其他动作（直接回答或检索别处）多提升了多少对正确答案的置信度。

> **改动逻辑**
>
> 比较“检索 vs 直接回答”教模型何时看；比较“不同检索”教模型看哪里。因为所有续写从同一前缀分叉，组内归一化天然消去了共享起点，剩下的差异就是动作的边际价值。

> **借力点、代价与适用边界**
>
> 借力点：复用 GRPO 式的组内归一化与裁剪目标，不需要额外价值网络或人工必要性标签；冻结参考模型避免移动目标带来的不稳定。代价：每条前缀要采样 G 条续写（论文 G=8），训练成本高于单轨迹 RL；信息势依赖参考模型对正确答案的置信度，因此需要可计算的正确答案（MCQ 选项或 TG 区间）。适用边界：任务必须有明确的正确答案或真值区间；推理时不再采样反事实，只按学到的决策迭代执行，受工具预算 K 约束。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

CIGO 把视频推理建模为马尔可夫决策过程：输入是问题 q 与均匀采样的初始帧 V_init；每轮策略先产生推理 R_t，再选择动作 a_t=(c_t,u_t)，c_t∈{STOP, LOOK}。STOP 时 u_t 是最终答案并结束；LOOK 时 u_t 是请求的视频区间，工具返回该区间内均匀采样的帧 V_t，上下文更新为 s_t=s_{t-1}⊕(R_t,a_t,V_t)。训练时从同一前缀采样反事实续写并用信息势奖励；推理时不再采样反事实，而是按学到的决策迭代执行直到回答或预算耗尽。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 训练 | 问题 q、初始帧 V_init、正确答案 y*、冻结参考模型 π_ref | 每条续写的优势 Â_i = λ·Â_inf,i + Â_corr,i，用于策略更新 |
| 推理 | 问题 q、初始帧 V_init、工具预算 K | 最终答案（选项字母或时间区间），以及 0–K 次工具调用 |

**CIGO 训练与推理流程**

1. **采样反事实续写**：给定前缀 s_{t-1}（含 t-1 次检索），策略采样 G 条续写，每条最多一次额外工具调用：STOP 续写直接回答；LOOK 续写检索一个区间、收到帧后再回答。LOOK 分支第二轮通过提示词强制终止。
2. **计算信息势**：用冻结参考模型 π_ref 计算每条续写在给出最终答案前的信息势 Φ(s̃_i)=log π_ref(y*|s̃_i)。MCQ 对选项字母重归一化；TG 对起止时间的整秒数字位重归一化后取平均。
3. **组内归一化得到反事实信息增益**：对组内信息势做归一化，得到 Â_inf,i；由于共享起点抵消，它等价于归一化后的 ΔΦ_i=Φ(s̃_i)−Φ(s_{t-1})。
4. **加入正确性奖励并更新策略**：每条续写还有任务奖励 m_i（MCQ 准确率或 TG 的 IoU），格式错误给 −1；LOOK 续写的任务奖励按 γ 折扣（实践中 γ=1）。总优势 Â_i=λ·Â_inf,i+Â_corr,i，用带 token 级损失与 clip-higher 的 GRPO 变体更新策略。
5. **回放缓冲学习后续轮决策**：把 LOOK 续写的状态 s_t（去掉第二轮思考与答案）存入回放缓冲 B，训练批次中最多 ρ 比例来自回放前缀，以学习更深轮次的决策。
6. **多轮推理**：推理时不采样反事实；从 s_0=x 开始，每轮按学到的决策选择 STOP 或 LOOK，预算耗尽时必须回答。训练时附加的“是否还有预算”提示在推理时同样使用。

**公式**

```text
Â_inf,i = (r_inf,i − μ(r_inf)) / (σ(r_inf)+ε) = (ΔΦ_i − μ(ΔΦ)) / (σ(ΔΦ)+ε)，其中 Φ(s)=log π_ref(y*|s)，ΔΦ_i=Φ(s̃_i)−Φ(s_{t-1})
```

**白话：**白话解释：r_inf,i 是第 i 条续写在给出答案前的信息势，即冻结参考模型对正确答案的置信度；μ 和 σ 是同一前缀下 G 条续写的均值和标准差，ε 是稳定项。因为所有续写从同一前缀出发，共享的 Φ(s_{t-1}) 在减均值时抵消，所以归一化后的奖励就是“这条续写比同组其他动作多提升了多少置信度”。

**公式**

```text
r_corr,i = −1（格式错误）；m_i（STOP 续写）；γ·m_i（LOOK 续写）
```

**白话：**白话解释：m_i 是任务奖励（MCQ 准确率或 TG 的 IoU）。LOOK 续写因为多一轮才回答，按折扣 γ 打折；实践中设 γ=1 以避免扭曲动作间的价值比较。格式错误（如超预算仍调用工具）给 −1 惩罚。

> **贯穿例子：一道 LVBench 多选题**
>
> 问题：“安装轮胎后的安装流程是什么？”选项 A–D。初始概览帧（256 帧）中已经能看到装轮胎和加油的画面。训练时从同一前缀采样 8 条续写：若干条 STOP 直接答 A，若干条 LOOK 检索不同区间再答。冻结参考模型对“直接答 A”的续写给出较高信息势，对“检索了无关片段再答”的续写信息势较低；组内归一化后，STOP 续写获得正的信息增益优势，LOOK 续写获得负优势。策略因此学到：概览已足够时直接回答。推理时该题 CIGO 在 4/4 次 rollout 中不调用工具直接答对；而 Video-o3 先给出相同答案再调用工具，检索到的片段反而与答案无关。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：基座为 Qwen3-VL-8B-Thinking，无 SFT 阶段，用 4.8K 训练样本（来自 Video-R1、LongVideo-Reason、CG-Bench、Charades-STA，经两阶段过滤）做 1 个 epoch 的 RL。评估在六个基准上进行：五个 MCQ（Video-MME、MLVU、LVBench、LongVideoBench、Video-MMMU）和一个 TG（Charades-STA）。评估时 Video-MME 等给 1024 初始帧，Video-MMMU 和 Charades-STA 给 256 帧；最多 3 次工具调用，每次最多 64 帧。CIGO 结果取三次独立训练的平均。

*主结果（Table 1 节选，数字来自材料）*

| 方法 | Video-MME | MLVU | LVBench | LongVideoBench | Video-MMMU | Charades-STA |
| --- | --- | --- | --- | --- | --- | --- |
| Qwen3-VL-8B-Thinking（基座，0 工具） | 67.4 | 72.0 | 45.1 | 62.3 | 67.5 | 49.9 |
| Video-o3-7B（最多 8 次调用） | 66.5 | 72.1 | 47.6 | 60.5 | 51.7 | 60.7 |
| ParaVT-8B（最多 15 次调用） | 62.1 | 65.0 | 39.8 | 60.4 | – | 50.1 |
| VideoSEAL-8B（最多 16 次调用） | 62.9 | 68.2 | 55.1 | 62.0 | – | – |
| CIGO-8B（最多 3 次调用） | 68.1±1.1 | 72.7±1.1 | 47.9±1.1 | 63.8±1.2 | 68.4±1.3 | 57.5±1.3 |
| Δ vs 基座 | +0.7 | +0.7 | +2.8 | +1.5 | +0.9 | +7.6 |

数字解读：CIGO 在全部六个基准上超过基座，增益 +0.7 到 +7.6 点；在比较的开源方法中，Video-MME（68.1）、MLVU（72.7）、LongVideoBench（63.8）、Video-MMMU（68.4）四项最高，LVBench（47.9）第二高。值得注意的是，这些结果只用 4.8K 样本、无 SFT、最多 3 次工具调用，而 Video-o3 允许最多 8 次、VideoSEAL 最多 16 次。Charades-STA 的 +7.6 mIoU 是最大增益，说明时序定位任务从自适应检索中受益明显。

> **读数字前先看条件**
>
> 各方法的初始帧数、工具预算和训练数据并不相同：CIGO 评估时 1024 初始帧、最多 3 次调用；Video-o3 是 768 帧、最多 8 次；VideoSEAL 是 0 初始帧、最多 16 次。表中带 ∗ 的分数是作者按自己的评估协议复现的，带 † 的来自其他论文。因此“最高”只在“所比较的开源方法”和各自报告设置下成立，不能直接外推为跨预算的公平对比。

> **证据：**[证据 S1] [证据 S2] S1 支持“CIGO 在六个基准上超过基座 +0.7 到 +7.6 点、四项开源最高”的结论；S2 支持“仅用 4.8K 样本、无 SFT、最多 3 次调用”的实验条件描述。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **反事实 rollout（CF）** ｜ 状态：已报告
  - 设置：对比标准全轨迹 rollout 的 GRPO、GRPO+AR、GRPO+IR、IGPO 与 CIGO
  - 结果：CIGO 在六个基准上均优于 GRPO+IR 和 IGPO；标准 rollout 方法超过 90% 的评估轨迹恰好一次调用，CIGO 的调用分布为 0 次 65.6%、1 次 13.6%、2 次 17.3%、3 次 3.6%
  - 判断：反事实 rollout 与信息奖励共同帮助学出自适应停止策略，而非坍缩到固定一次调用
- **信息势奖励（IR）** ｜ 状态：已报告
  - 设置：对比 CF（有反事实 rollout 但无 IR）与 CIGO（CF+IR）
  - 结果：加 IR 在六个基准中的五个上提升，LVBench +2.7、Charades-STA +2.6 mIoU；但 GRPO+IR 在六个基准中的五个上不如 GRPO+AR
  - 判断：信息奖励在反事实对比下有效，跨不同前缀比较时效果较弱
- **折扣因子 γ** ｜ 状态：已报告
  - 设置：γ=1.0（CIGO）、0.95、0.85 对比
  - 结果：γ=0.95 和 0.85 时几乎不调用工具（平均调用 0.01 和 0.00），性能低于 γ=1.0
  - 判断：折扣会抑制检索，γ=1.0 是论文默认设置
- **信息势打分位置（post-rationale vs post-retrieval）** ｜ 状态：已报告
  - 设置：默认在续写推理后打分 vs 在检索帧后立即打分
  - 结果：post-retrieval 变体在六个基准上高 +0.4 到 +1.6 点，但只有 12.5% 的问题直接回答（默认 65.6%）
  - 判断：两种实例化都有效；默认选择 post-rationale 以换取更强的选择性工具使用
- **自由 vs 强制 STOP/LOOK 分支** ｜ 状态：已报告
  - 设置：每组 8 条续写中强制 2 条 STOP、2 条 LOOK，其余自由采样 vs 完全自由采样
  - 结果：强制分支在六个基准上降低 1.4–2.4 点
  - 判断：自由采样优于强制分支
- **工具调用行为分析（充分性分组）** ｜ 状态：已报告
  - 设置：在 LVBench 和 ReXTime 各 200 例上，按参考模型成功率把问题分为概览充分/证据有帮助/都不充分三组
  - 结果：CIGO 在信息不充分时调用更多（LVBench 1.33×，ReXTime 4.41×），基线方法在各组间调用率相近
  - 判断：CIGO 学会根据证据充分性调整工具使用
- **检索证据质量** ｜ 状态：已报告
  - 设置：强制每个智能体执行一次工具调用，测参考模型成功率提升 ΔSR 与检索区间和真值窗口的重叠
  - 结果：CIGO 在 LVBench（+1.7 ΔSR，8.6 mIoU）和 ReXTime（+2.3 ΔSR，29.4 mIoU）上均为最强
  - 判断：CIGO 检索到的证据更有用、定位更准
- **推理成本分析** ｜ 状态：已报告
  - 设置：对比 CIGO 与五个开源智能体的 token、延迟与轮数；CIGO 与基座在默认和缩减两种视觉预算下评估
  - 结果：CIGO 每题处理 21.5k token，ParaVT 为 37.1k；概览从 1024 帧减到 256 帧使 CIGO 的 token 减少 2.4×，但延迟只降 17%
  - 判断：CIGO 位于准确率–token 帕累托前沿；延迟主要由生成的推理文本而非视觉 token 主导
- **按调用次数分组的性能增益** ｜ 状态：已报告
  - 设置：按 CIGO 推理时的调用次数分组，与无工具的基座在同一组问题上比较
  - 结果：在至少一次调用的问題上，CIGO 在六个基准中的五个上超过基座（如 LVBench +10.4、Charades-STA +22.1 mIoU）；在直接回答的问题上，Video-MME 等四个基准低于基座
  - 判断：增益集中在 CIGO 选择使用工具的问题上；直接回答组存在一定代价

分析：消融的核心结论是“反事实对比”与“信息势奖励”缺一不可，但作用方式不同。没有反事实对比时（GRPO 系列），模型坍缩到几乎固定一次调用；没有信息奖励时（CF），调用分布更分散但准确率不如 CIGO。信息奖励单独用在标准 rollout 上（GRPO+IR）甚至不如标注奖励（GRPO+AR），说明信息增益只有在同一前缀下比较才有意义。折扣因子实验进一步显示，任何对检索的折扣都会让模型几乎不调用工具，这与“信息增益可能为负、折扣会诱发奖励黑客”的论文解释一致。

**论文自述局限（材料中明确提到的）**

- 推理延迟高于多数基线，因为 CIGO 继承自 Thinking 基座，每轮生成更多文本 token，而多数基线从 instruct 模型后训练。
- 在 Charades-STA 上 CIGO 平均发起更多轮次，相比现有智能体（如 Video-o3）。
- 在 Video-MMMU 上 CIGO 只在 17.6% 的问题上使用工具，且在这些问题上性能比基座低 2.0 点。
- 在直接回答的问题上，CIGO 在 Video-MME、MLVU、LVBench、LongVideoBench 上低于基座。
- 定性案例显示，当关键证据通过音频传达时，CIGO 因无法获取音频而答错（Figure 11）。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 从同一推理前缀采样 STOP/LOOK 反事实续写，并用冻结参考模型的信息势做组内归一化，可以得到刻画工具调用边际收益的奖励信号。
- CIGO-8B 仅用 4.8K 训练样本、无 SFT，在六个基准上超过基座 +0.7 到 +7.6 点，并在四个基准上取得所比较开源方法中的最高分。
- CIGO 学到的工具调用行为随证据充分性变化：信息不充分时调用更多（LVBench 1.33×，ReXTime 4.41×），而基线方法在各组间调用率相近。
- CIGO 检索到的证据在 ΔSR 和时间重叠指标上优于对比的开源智能体，并在准确率–token 权衡上位于帕累托前沿。

**结论成立的条件**

- 任务必须有可计算的正确答案或真值区间（MCQ 选项或 TG 区间），因为信息势依赖参考模型对 y* 的置信度。
- 评估设置是 1024 或 256 初始帧、最多 3 次工具调用、每次最多 64 帧；结论不能直接外推到其他预算。
- 对比对象是论文所列的开源方法，且各方法的初始帧数和工具预算不同；部分分数是作者复现或引自其他论文。
- 训练数据经过两阶段过滤（去除基座无视频全对的问题、去除八次 rollout 全对或全错的样本），结论依赖这一数据筛选。

**仍不确定或未覆盖的部分**

- 材料未报告 CIGO 在音频信息关键的问题上的表现（定性案例显示会失败），也未报告多模态（音频）扩展。
- 材料未报告训练成本与推理延迟的完整对比数字（只给出部分 token 与延迟结论），也未报告不同基座模型上的泛化。
- 材料未报告信息势参考模型选择（如换用其他参考模型）的敏感性分析。
- 材料未报告在超过 3 次工具调用预算下的行为，也未报告训练数据规模进一步扩大或缩小的影响。

> **带走一句话**
>
> 与其奖励“调用工具后答对”，不如奖励“这次调用比直接回答多带来了多少对正确答案的置信度”——反事实对比让边际收益变得可测量，也让智能体学会何时不调用工具。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 第 1 段 — “CIGO improves performance over its base model on all 6 benchmarks, with gains ranging from +0.7 to +7.6 points.” 支持：CIGO 在六个基准上均超过基座，增益 +0.7 到 +7.6 点。
- **[S2]** §4.2 第 1 段 — “CIGO’s performance gains are obtained by training directly from the base model with only 4,800 samples, without using an SFT training stage” 支持：CIGO 仅用 4.8K 样本、无 SFT 阶段。
- **[S3]** 摘要 — “CIGO achieves the highest performance on four of six benchmarks among compared open-source methods, using only 4.8K training samples and no supervised fine-tuning.” 支持：CIGO 在六个基准中的四个上取得所比较开源方法中的最高性能。
- **[S4]** §4.3 第 1 段 — “RL methods with standard rollouts (i.e., GRPO, GRPO + AR, GRPO + IR and IGPO) converge to an almost fixed one-call policy: over 90% of their evaluation trajectories contain exactly one call.” 支持：标准 rollout 方法坍缩到几乎固定一次调用。
- **[S5]** §4.3 第 1 段 — “CIGO spreads its tool calls across zero (65.6%), one (13.6%), two (17.3%) and three (3.6%) calls.” 支持：CIGO 的工具调用分布分散，学出自适应停止策略。
- **[S6]** §4.3 第 2 段 — “Adding IR improves five of six benchmarks, with the largest gains on LVBench (+2.7) and Charades-STA (+2.6 mIoU).” 支持：信息势奖励在反事实 rollout 下带来提升。
- **[S7]** §4.3 第 2 段 — “GRPO + IR underperforms GRPO + AR on five of six benchmarks, suggesting that information rewards may be less effective when tool calls are compared across different prefixes.” 支持：信息奖励跨不同前缀比较时效果较弱。
- **[S8]** §4.4 第 1 段 — “CIGO allocates more tool calls when information is insufficient (e.g., $1.33\times$ on LVBench, and $4.41\times$ on ReXTime).” 支持：CIGO 在信息不充分时调用更多工具。
- **[S9]** §4.4 第 2 段 — “CIGO results in video agents that achieve the strongest retrieval quality across all metrics on both LVBench (+1.7 $\Delta SR$, 8.6 mIoU) and ReXTime (+2.3 $\Delta SR$, 29.4 mIoU).” 支持：CIGO 检索到的证据更有用、定位更准。
- **[S10]** §4.5 第 1 段 — “Comparing with the 8B baseline ParaVT, CIGO processes 21.5k tokens, whereas ParaVT reaches 37.1k tokens per question.” 支持：CIGO 的 token 成本低于 ParaVT。
- **[S11]** §4.5 第 2 段 — “Reducing the overview from 1,024 to 256 frames cuts CIGO’s processed tokens by 2.4 $\times$ on Video-MME but its latency by only 17%.” 支持：延迟主要由生成的推理文本而非视觉 token 主导。
- **[S12]** §3.3 第 2 段 — “We call $\Phi(s)$ the information potential of $s$ as it is expected to increase when the context contains more relevant evidence for the correct answer” 支持：信息势的定义与直觉。
- **[S13]** §3.3 第 3 段 — “Comparing alternative retrievals teaches the agent where to look, and comparing retrieval with direct answering teaches it when to look.” 支持：反事实对比同时教何时看与看哪里。
- **[S14]** §3.4 第 1 段 — “In practice, we set $\gamma=1$ to allow the agent to learn undistorted values between actions (Section D.1).” 支持：实践中折扣因子设为 1。
- **[S15]** Appendix D.1 表 9 — “$\gamma=0.95$ | 67.6 | 46.8 | 55.7 | 99.1 | 0.9 | 0 | 0 | 0.01” 支持：折扣因子 0.95 时几乎不调用工具。
- **[S16]** Appendix D.2 第 2 段 — “the post-retrieval CIGO variant outperforms the default post-rationale variant on all six benchmarks (+0.4 to +1.6 points).” 支持：post-retrieval 变体准确率更高。
- **[S17]** Appendix D.2 第 2 段 — “the post-retrieval CIGO variant calls tools far more often, answering only 12.5% of questions directly compared with 65.6% of questions answered directly by the default variant.” 支持：post-retrieval 变体调用工具更频繁。
- **[S18]** Appendix D.3 第 1 段 — “We find that forced branching reduces performance by 1.4-2.4 points across all six benchmarks, relative to free sampling (Table 11).” 支持：强制 STOP/LOOK 分支降低性能。
- **[S19]** Appendix E 第 2 段 — “On questions with at least one tool call, CIGO outperforms the base model on five of six benchmarks, with gains of +6.6 points on Video-MME, +10.4 points on LVBench, +7.9 points on LongVideoBench, +22.1 mIoU on Charades-STA, and +1.9 points on MLVU.” 支持：增益集中在 CIGO 选择使用工具的问题上。
- **[S20]** Appendix E 第 2 段 — “On questions answered directly, CIGO outperforms the base model on Charades-STA (+3.5) and Video-MMMU (+1.5), but underperforms on Video-MME ( $-$ 1.7), MLVU ( $-$ 0.3), LVBench ( $-$ 7.1), and LongVideoBench ( $-$ 6.1).” 支持：直接回答组存在一定代价。
- **[S21]** §4.5 第 2 段 — “CIGO’s latency is higher than that of most baselines because it generates more text tokens per turn, which is inherited from the base Thinking model” 支持：论文自述延迟局限。
- **[S22]** §4.5 第 3 段 — “On Charades-STA, CIGO initiates more turns on average compared to existing agents (e.g., Video-o3).” 支持：论文自述 Charades-STA 上轮次更多的局限。
- **[S23]** Appendix G 图 11 说明 — “However, the evidence that the puppet speaks is conveyed through audio, which is unavailable to the agent.” 支持：定性案例显示音频信息缺失会导致失败。
- **[S24]** §4.1 第 1 段 — “The final training dataset mixture contains 4800 samples: 303 from Video-R1, 1449 from LongVideo-Reason, 1608 from CG-Bench, 1440 from Charades-STA.” 支持：训练数据构成与规模。
- **[S25]** §4.1 第 3 段 — “The agent is allowed at most three tool calls, each returning up to 64 frames.” 支持：评估时的工具预算设置。
- **[S26]** §4.2 第 1 段 — “CIGO achieves the highest performance on Video-MME (68.1), MLVU (72.7), LongVideoBench (63.8) and Video-MMMU (68.4), and the second-highest on LVBench (47.9).” 支持：CIGO 在四个基准上最高、LVBench 第二。
- **[S27]** §4.2 第 1 段 — “while permitting at most 3 tool calls, in contrast with up to 8 tool calls for Video-o3 and up to 16 tool calls for VideoSEAL.” 支持：CIGO 的工具预算低于对比方法。
- **[S28]** §3.2 第 2 段 — “the policy samples $G$ continuations, each taking one of two actions: (1) Direct-Answer ( $c_{t}=\texttt{STOP}$ ), which answers from the current context without further retrieval; or (2) Retrieve-then-Answer ( $c_{t}=\texttt{LOOK}$ )” 支持：反事实续写的两种动作定义。
- **[S29]** §3.3 第 3 段 — “Because all $G$ continuations branch from the same prefix $s_{t-1}$, their shared starting potential cancels in the normalization, so the normalized reward equals the normalized gain $\Delta\Phi_{i}=\Phi(\tilde{s}_{i})-\Phi(s_{t-1})$” 支持：组内归一化后奖励等于归一化增益。
- **[S30]** §3.4 第 1 段 — “The total advantage is $\hat{A}_{i}=\lambda\,\hat{A}_{\text{inf},i}+\hat{A}_{\text{corr},i}$” 支持：总优势由信息增益优势与正确性优势加权组成。

**论文自述局限**

- 推理延迟高于多数基线，因为 CIGO 继承自 Thinking 基座，每轮生成更多文本 token，而多数基线从 instruct 模型后训练（§4.5）。
- 在 Charades-STA 上 CIGO 平均发起更多轮次，相比现有智能体如 Video-o3（§4.5）。
- 在 Video-MMMU 上 CIGO 只在 17.6% 的问题上使用工具，且在这些问题上性能比基座低 2.0 点（Appendix E）。
- 在直接回答的问题上，CIGO 在 Video-MME、MLVU、LVBench、LongVideoBench 上低于基座（Appendix E）。
- 定性案例显示，当关键证据通过音频传达时，CIGO 因无法获取音频而答错（Appendix G 图 11）。

**建议后续验证**

- 在更多基座模型（不同规模、不同家族）上复现 CIGO，检验反事实信息增益奖励的泛化性。
- 在超过 3 次工具调用的预算下评估 CIGO，检验自适应停止策略是否随预算扩展。
- 加入音频模态或音视频联合检索，验证音频关键问题的失败案例能否被缓解。
- 对信息势参考模型的选择做敏感性分析（如换用不同参考模型或不同规模），检验奖励信号的稳健性。
- 在训练数据规模（小于或大于 4.8K）和过滤策略变化下做消融，检验数据效率结论的边界。
- 在统一初始帧数与工具预算的公平协议下，与 Video-o3、ParaVT、VideoSEAL 等做受控对比。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48290/fig-01.png)

*图 1：Figure 2: Overview of Counterfactual Information Gain Policy Optimization ( CIGO ). Given an agent state, CIGO samples $G$ counterfactual rollouts from the same reasoning prefix. STOP rollouts answer questions directly, while LOOK rollouts retrieve an additional video interval before answering. Each rollout is evaluated using its information potential and answer correctness to compute advantages for policy optimization. $K$ denotes the retrieval turn budget. ｜ 出处：https://arxiv.org/html/2612.48290v1/main.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48290/fig-02.jpg)

*图 2：Figure 6: Adaptive stopping. This example shows CIGO answering directly when the overview already contains the evidence. Its overview frames show the wheels being mounted and the car being refueled, and CIGO cites them without calling the tool. Video-o3 suggests the same answer before calling the tool, but then describes tires and fluids that are absent from the retrieved clip, which shows the car on the road. ｜ 出处：https://arxiv.org/html/2612.48290v1/qualitative/frames/stop_c0_20900.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48290/fig-03.jpg)

*图 3：Figure 7: Verification and self-correction. CIGO is initially uncertain about whether the vloggers take the stairs or an escalator. CIGO retrieves a clip that misses the relevant event and then retrieves a second clip, identifies the stairs, and revises its answer from C to D. Video-o3 makes a single call and describes an escalator that is absent from its retrieved clip. ｜ 出处：https://arxiv.org/html/2612.48290v1/qualitative/frames/correct_c1_05380.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48290/fig-04.jpg)

*图 4：Figure 8: Targeted retrieval. This example shows a single, well-placed call. From the overview, CIGO forms a hypothesis about the laureates’ clothing and spends one call on the award segment, 49 min into the video, whose frames confirm it. Video-o3 retrieves a 3-s clip of the ceremony’s opening and attributes the laureates’ clothing to it. ｜ 出处：https://arxiv.org/html/2612.48290v1/qualitative/frames/targeted_c1_29280.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48290/fig-05.jpg)

*图 5：Figure 9: Coarse-to-fine search (question answering). CIGO initially considers the question difficult to answer and retrieves a broad temporal window, followed by progressively narrower windows. Its final retrieval shows a fox in the cellar where the rabbits are caged, and CIGO correctly answers Yes . Video-o3 retrieves a clip of the opening scene and describes a fox and a cage that the clip does not show. ｜ 出处：https://arxiv.org/html/2612.48290v1/qualitative/frames/search_c1_25630.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48290/fig-06.jpg)

*图 6：Figure 10: Coarse-to-fine search (temporal grounding). This example shows the same narrowing in temporal grounding. CIGO’s windows shrink from 18 to 12 to 6 s around the moment the phone is taken out, and its predicted span improves from IoU 0.36 to 0.91. VideoTemp-o3 answers without a call and starts the event when the phone is already in hand. ｜ 出处：https://arxiv.org/html/2612.48290v1/qualitative/frames/grounding_c1_00300.jpg*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
