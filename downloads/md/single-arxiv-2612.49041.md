# Recalibrated Routing for LLM Judges: Optimizing Classification Metrics On A Budget

> 单篇精读 · SINGLE

**核心主张：**ReCal-Route 在预算约束下直接优化 Fβ，并用调用后重校准提升 LLM 裁判路由。

- 作者：Viet Vu、Lihua Lei、Zhenyu Zhao、Xiaoman Luo、Sui Huang
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.AI
- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.AI
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49041v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

LLM-as-a-judge 在内容审核等场景中需要快速评估大量条目，但不同 LLM 裁判在推理成本、推理能力和与人类评估的一致性上差异很大。论文指出，这种异质性导致一个路由问题：在调用任何裁判之前，根据可用信息决定由哪个裁判评估条目，以及是否咨询第二个裁判，目标是在预算内提升分类性能。

论文强调，实践中路由器的性能常用 precision、recall、F1 等可解释分类指标衡量，但现有方法通常优化平均代理质量，这些目标不一定与部署指标对齐。在安全筛查中，大多数内容是安全的（负标签），高准确率可能同时伴随高假阴性率和较差的违规检测；反过来，过多假阳性也可能抑制合法内容的生产或使用。因此，直接优化用户指定的分类指标具有现实意义。

这篇论文值得读的地方在于，它把“预算约束下的 LLM 裁判路由”形式化为一个直接优化 Fβ 的约束非线性策略学习问题，并额外引入调用后重校准层，在不增加模型调用的情况下利用裁判返回的置信度、上下文等信息改进最终二分类决策。论文还在真实科技公司的 VLM 安全筛查任务上进行了应用。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

论文属于 Agentic AI / LLM-as-a-judge 研究线中的“LLM 裁判路由”方向。问题签名指出，路由之所以重要，是因为它能以成本有效的方式组合具有不同比较优势的模型。具体任务设定是：给定一个静态标注数据集，每个条目有二元标签 Y 和调用前可观测的上下文 Z；有一个由 J 个 LLM 裁判组成的池，每个裁判有调用成本 c_j，并返回二元标签 y_j、数值置信度 q_j 等信息；目标是学习一个路由器 π: Z → A，在期望成本不超过预算 B 的条件下，优化用户指定的分类指标 Fβ。

输入包括训练数据 {(Y_i, Z_i, (X_ia, c_ia)_{a∈A})}、损失函数与预测模型选择、分区数 K、折数 V、β、预算 B 和停止规则。输出是一个路由策略 g = (π, p, t)，其中 π 根据上下文选择调用计划，p 是各计划的条件概率估计集合，t 是阈值；部署时对上下文 z 调用计划 a = π(z)，得到预测 x_a，返回决策 1{p_a(z, x_a) > t}。成功标准是在预算约束下最大化 Fβ，并在真实 VLM 安全筛查任务上以 held-out F1 衡量。

> **任务边界**
>
> 论文的理论分析假设训练与部署之间没有分布偏移；应用实验使用 40 个分层 70/30 训练/测试划分，预算 B 以每 1,000 个条目的名义成本单位衡量。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有 LLM 路由方法虽然不少，但论文识别出两个主要局限。第一，现有方法大多优化平均每查询质量，例如最小化 0–1 损失或最大化代理质量分数，这些目标往往不能纳入假阴性与假阳性的差异，也不能直接对齐 precision、recall、F1 等常用分类指标。从数学上看，precision 和 F1 是聚合分类率的非线性函数，通常不能写成固定每查询分数的平均或期望。第二，使用所选裁判的原始标签作为最终决策，会丢弃 LLM 返回的置信度等有用信息；置信度不一定是校准概率，但仍可能包含关于真实标签的信息。

**前作/既有路线及其局限**

- Chen et al. (2020, 2024)、Hu et al. (2024)、Ong et al. (2025)、Dekoninck et al. (2025)、Zhang et al. (2025)、Li et al. (2026) 等路由方法：主要优化平均每查询质量或代理目标，不直接对齐 Fβ 等部署分类指标。
- 原始路由（raw routing）：直接使用所选裁判的原始标签作为最终输出，是 LLM 路由文献中的常见做法，但会丢弃置信度、上下文等调用后可用信息。
- 级联裁判（如 AND/OR 组合）：论文将其纳入计划空间，但现有路由目标仍未必直接优化 Fβ。
- 调用后重校准：论文指出，通过另一个模型改进原始 LLM 输出的想法已用于聚合多个裁判的决策，但论文展示即使对单个裁判也有优势。

> **缺口一句话**
>
> 现有 LLM 裁判路由要么优化与部署指标不对齐的平均代理质量，要么丢弃调用后返回的置信度等信息；论文要补的是“在预算约束下直接优化 Fβ，并用调用后重校准改进最终二分类决策”。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改两个环节，而不是改裁判模型本身或只改路由目标。第一个环节是路由目标：把 Fβ 直接作为优化对象，因为 Fβ 是 TP 与预测正例率、真实正例率之比，是矩的比值，属于非线性目标；论文利用其线性分式结构，通过 Dinkelbach 型线性化把问题转化为一系列混合整数线性规划（MILP）。第二个环节是调用后决策：在路由器选定计划并拿到裁判预测后，不直接使用原始标签，而是用上下文 Z 和预测 X_a 拟合条件概率 p_a(z, x) = P(Y=1 | Z=z, X_a=x)，再用阈值 t 得到最终标签。

> **改动逻辑**
>
> 为什么改这两个环节？因为路由决策发生在调用前，受预算约束；而调用后重校准不增加模型调用，只利用已经返回的标签、置信度和上下文，因此可以在不改变路由成本的前提下改进最终分类决策。论文还证明，在总体最优处，重校准的决策类包含“只用原始标签”的规则，因此不会伤害性能，并且在原始标签未完美校准时可以严格改进。

> **借力点、代价与适用边界**
>
> 借力点是 Fβ 的线性分式结构使 MILP 可行，以及调用后信息（置信度、上下文）无需额外调用即可利用。代价是需要训练数据上对每个计划拟合条件概率模型，并求解 MILP；论文使用交叉拟合、分区和迭代更新 φ 来控制复杂度。适用边界包括：理论假设训练与部署无分布偏移、预算约束可行、ρ = P(Y=1) > 0；应用实验是 VLM 安全筛查，且数据集大幅过采样不安全内容。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

ReCal-Route 是一个两阶段、六步的过程。训练数据包含每个条目的真实标签 Y、调用前上下文 Z，以及每个候选调用计划 a 的预测 X_a 和成本 c_a。调用计划可以是单个 LLM 裁判，也可以是由 ∧/∨ 构成的级联裁判；级联计划按调用顺序可能提前停止，因此实际成本可能远小于所有组成模型的总成本。方法先学习上下文分区，再交叉拟合条件概率，然后通过 MILP 选择路由器和阈值，最后在全量训练数据上重新拟合概率模型和阈值。

*输入与输出*

| 项目 | 内容 |
| --- | --- |
| 输入 | 训练数据 {(Y_i, Z_i, (X_ia, c_ia)_{a∈A})}；损失 ℓ、预测模型与正则化选择；分区数 K；折数 V；β>0；预算 B；停止规则 |
| 输出 | 路由策略 g = (π, p, t)：π 根据上下文选择计划，p 是各计划条件概率估计，t 是阈值 |
| 部署决策 | 对上下文 z 调用 a = π(z)，得到 x_a，返回 1{p_a(z, x_a) > t} |

**ReCal-Route 操作步骤**

1. **步骤 1：上下文分区**：学习一个粗分区 χ，把上下文 Z 分成 K 个单元，每个单元分配一个计划：π(z) = π_{χ(z)}。论文使用学习到的 Z 标量摘要的分位数箱，以控制路由复杂度并提高可解释性。
2. **步骤 2：交叉拟合条件概率**：把训练数据分成 V 折。对每个留出折 v，只用折外数据为每个计划 a 拟合预测模型，得到 p̂_a^{(-v)}(z, x_a) = ψ(Φ_a(z, x_a)^T θ̂_a^{(-v)})，其中 ψ 是非递减链接函数。论文示例包括带平方损失的线性回归和带逻辑损失的逻辑回归，均使用岭正则化。对级联计划，使用被激活组件的条件概率估计。
3. **步骤 3：给定 φ 求最优阈值**：设 ρ = P(Y=1) > 0。对试验水平 φ，固定计划特定的二元决策规则 h = {h_{a,t}}，变换目标为 Q_φ(π) = E[((1+β²)Y - φ) h_{π(Z),t}(Z, X_{π(Z)})] - φβ²ρ。由 Dinkelbach 线性化，最优阈值满足 t = φ/(1+β²)，贝叶斯决策规则为 h*_{a,t}(z,x) = 1{p*_a(z,x) > φ/(1+β²)}。
4. **步骤 4：用 MILP 优化路由器**：固定交叉拟合概率、分区 χ 和试验 φ，令 t = φ/(1+β²)，d_ia = 1{p̂_ia^{(-v)} > t}。用二元变量 x_ka 为每个占用单元分配一个计划，求解混合整数线性规划：最大化 (1/n) Σ_{i,a} d_ia{(1+β²)Y_i - φ} x_{k_i a} - φβ²ρ̂，约束为 (1/n) Σ_{i,a} c_ia x_{k_i a} ≤ B、Σ_a x_ka = 1、x_ka ∈ {0,1}。解给出路由器。
5. **步骤 5：选择试验水平 φ**：理论上可对每个 φ 求解 (8) 并寻找满足样本版 (5) 的值；实践中为避免昂贵网格搜索，从 φ=0 开始，更新 φ 为 F̂(g)，重新计算决策，重复直到满足停止条件。
6. **步骤 6：全量数据重拟合**：固定步骤 5 保留的路由器 π̂，用全部训练数据拟合同样的预测模型得到 p̂ = {p̂_a}。固定 π̂ 和 p̂，选择最终阈值 t̂ 以最大化训练 Fβ。最终策略为 ĝ = (π̂, p̂, t̂)。

**公式**

```text
F_β(g) = (1+β²) TP(g) / (P(Ŷ_g=1) + β² P(Y=1))
```

**白话：**白话解释：Fβ 是精确率与召回率的加权调和平均。TP(g) 是真实正例且预测为正的期望；分母是预测正例率加上 β² 倍真实正例率。β→0 时趋近 precision，β→∞ 时趋近 recall，β=1 时为 F1。

**公式**

```text
h_{a,t}(z,x) = 1{p_a(z,x) > t}
```

**白话：**白话解释：给定计划 a、上下文 z 和该计划返回的预测 x，如果估计的条件概率 p_a(z,x) 超过阈值 t，就预测为正类（例如违规），否则预测为负类。

> **贯穿例子：一个 VLM 安全筛查条目的路由与重校准**
>
> 假设有一个待审核的 AI 生成 3D 内容条目，调用前上下文 Z 包含 6 个内容标签（例如是否出现暴力相关物体）。训练数据上已经为 20 个候选计划（单个 VLM 裁判或两裁判 ∧/∨ 级联）收集了标签、置信度和成本。步骤 1 把 Z 映射到 8 个分位数箱之一，假设该条目落入第 k 箱。步骤 2 用交叉拟合模型估计每个计划的条件概率 p̂_a(z, x_a)。步骤 3 对当前 φ 设阈值 t = φ/(1+β²)。步骤 4 的 MILP 为第 k 箱选择一个计划，例如选择计划 a = j1 ∧ j2：先调用裁判 j1；如果 j1 输出负标签，则提前停止，成本仅为 c_j1；如果 j1 输出正标签，再调用 j2，成本为 c_j1 + c_j2。步骤 5 根据交叉拟合 F1 更新 φ 并重复。步骤 6 在全量训练数据上重新拟合 p̂ 和 t̂。部署时，该条目调用 π̂(z) 得到预测 x_a，最终返回 1{p̂_a(z, x_a) > t̂}，而不是直接使用裁判的原始标签。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

应用实验是科技公司的 VLM 安全筛查：识别违反审核政策的 AI 生成 3D 内容，以人工审核标签为真实标签（Y=1 表示违规）。研究使用 3,788 个条目和 6 个 VLM 裁判，评估三种输入设置（render-only、render–mesh grid、multimodal）与两种上下文（6 个内容标签或 CLIP 嵌入）的组合，在 40 个分层 70/30 训练/测试划分上报告平均测试 F1。预算 B 以每 1,000 个条目的名义成本单位衡量；两裁判计划只在调用第二个裁判时计费。论文从 66 个候选计划中选出 20 个计划，所有方法在每个预算和每个划分上使用相同的 20 个计划。

*表 1：B=5.5 时 20 个 VLM 调用计划的平均 held-out F1（%）；括号内为成功划分数量（少于 40 时）*

| 方法 | 6 tags Render-only | 6 tags Mesh grid | 6 tags Multimodal | CLIP Render-only | CLIP Mesh grid | CLIP Multimodal |
| --- | --- | --- | --- | --- | --- | --- |
| Raw | 65.14 | 71.96 | 68.49 | 66.80 | 72.93 | 69.28 |
| ReCal-Route | 83.83 | 84.18 | 77.38 | 85.60 | 85.12 | 77.08 |
| RouterBench-kNN | 57.41 | 63.26 | 61.72 (35) | 61.69 | 67.01 | 71.58 |
| Avengers-Pro | 61.07 | 66.01 | 67.38 (39) | 66.30 | 72.74 | 70.04 |
| Unified Router | 59.40 | 66.11 | 67.48 (39) | 61.65 | 68.27 | 68.66 |
| WISERouter | – | – | 67.50 (2) | – | – | – |

解读：在表 1 的六个设置中，有五个设置 ReCal-Route 在全部 40 个成功划分上优于最佳竞争者，领先 5.50–22.76 个百分点。在 multimodal 输入加 tags 的设置中，没有竞争者在全部 40 个划分上找到可行策略。即使不加重校准、只优化 F1（Raw），在 render-only 和 render–mesh grid 输入、两种上下文下仍优于最佳此类竞争者。当某方法在少于 40 个划分上找到可行策略时，表中报告其在这些划分上的平均测试 F1，并在括号中给出数量。

> **证据：**[证据 S1] [证据 S2] S1 支持“ReCal-Route 在五个设置中优于最佳竞争者 5.50–22.76 pp”的结论；S2 支持表 1 中 ReCal-Route 与 Raw 及竞争者的具体 F1 数值。

> **读数字前先看条件**
>
> 表 1 的数字是在 B=5.5、20 个选定计划、40 个分层 70/30 划分上平均得到的 held-out F1；数据集大幅过采样不安全内容，且是为模型改进而策划的。竞争方法使用其原始路由目标（不同于 F1），超参数按折外准确率在相同预算下选择。WISERouter 在多数设置中只在极少数划分上成功，其均值可能受选择偏差影响。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **调用后重校准消融（表 2）** ｜ 状态：已报告
  - 设置：在 B=5.5、相同 20 个计划下，为四个竞争方法配备重校准（+R_acc），重校准模型从与 ReCal-Route 相同的候选模型集中按 OOF 准确率选择，并固定各方法原有优化过程，为其自身准确率目标选择最优阈值。
  - 结果：在全部 15 个有 40 个划分结果的比较中，调用后重校准都提升了 F1。ReCal-Route 在三个 tags 设置和 CLIP render-only 输入上仍最好；CLIP render–mesh grid 上比重校准 Unified Router 低 0.40 pp，但成本低 5.7%（5.219 vs 5.537）；multimodal CLIP 上与重校准 Unified Router 在 F1 和成本上相当。
  - 判断：重校准本身对竞争方法也有普遍收益；ReCal-Route 的优势不仅来自重校准，也来自直接优化 F1 的路由策略和选择标准。
- **Raw 路由 vs ReCal-Route（表 1）** ｜ 状态：已报告
  - 设置：比较不加重校准、直接优化 F1 的 Raw 路由器与完整 ReCal-Route，在相同 20 个计划和 B=5.5 下。
  - 结果：表 1 中 ReCal-Route 在六个设置上均高于 Raw；例如 6 tags render-only 为 83.83 vs 65.14，CLIP render-only 为 85.60 vs 66.80。
  - 判断：在论文实验条件下，调用后重校准与直接 F1 路由结合带来明显提升；但该比较同时改变了路由目标和是否重校准，不能单独归因于重校准。
- **不同预算下的结果（附录 C 表 5、表 6）** ｜ 状态：已报告
  - 设置：在 B=5.25、5.5、5.75、6 四个预算下重复实验，报告重校准前后的 F1、实际成本和成功划分数。
  - 结果：论文称其他预算下总体结果大致相似；在 24 个设置与预算组合中，ReCal-Route 在 22 个组合中返回成功过程，失败的两个组合（B=5.25，tags 和 embeddings）中所有其他方法也失败。ReCal-Route 比最佳此类竞争者高 3.82–29.03 pp。
  - 判断：预算变化下结论总体稳健，但 B=5.25 的 multimodal 设置中所有方法都只在少数划分上成功，需谨慎解读。
- **分区方向与重校准模型选择（附录 B.2）** ｜ 状态：材料缺失
  - 设置：使用 K=8 的分位数分区，候选方向包括一个逻辑回归方向和三个 RRR 方向；重校准候选包括线性回归和逻辑回归，各八个惩罚水平，按交叉拟合 F1 选择。
  - 结果：材料报告了实现细节和选择流程，但未给出逐项消融的数值结果。
  - 判断：材料不足以判断每个分区方向或每个重校准模型族对最终性能的单独贡献；论文未报告逐项消融数值。
- **级联计划 vs 单裁判计划** ｜ 状态：未报告
  - 设置：20 个选定计划包含单裁判和两裁判 ∧/∨ 级联；论文未报告仅用单裁判或仅用级联的消融。
  - 结果：材料未提供该消融结果。
  - 判断：无法从材料判断级联计划对 ReCal-Route 性能的单独贡献。

分析：表 2 的消融说明，调用后重校准是一个简单但普遍有用的技术，能提升所有竞争方法的 F1；但 ReCal-Route 在多数设置中仍领先，说明直接优化 F1 的路由策略和选择标准也有贡献。论文在附录 C 中报告，在 22/24 个设置与预算组合中 ReCal-Route 返回成功过程，且失败时所有其他方法也失败；其相对最佳竞争者的提升为 3.82–29.03 pp。需要注意的是，WISERouter 在多数设置中只在极少数划分上成功，其报告均值可能受选择偏差影响。

**论文自述局限**

- 理论分析假设训练与部署之间没有分布偏移。
- 理论保证依赖若干假设，包括预算约束可行、ρ = P(Y=1) ≥ ρ0 > 0、成本有界，以及 Tsybakov 型 margin 条件和 Assumption 4 的间隔条件。
- 应用实验的数据集大幅过采样不安全内容，且是为模型改进而策划的，可能不代表自然分布。
- 论文在结论中未明确列出其他局限；材料未提供更多自述局限。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- ReCal-Route 是一个预算感知框架，直接优化用户指定的分类指标 Fβ，而不是平均代理质量。
- 方法使用准线性表示把路由形式化为带 nuisance 参数的混合整数线性规划，并引入调用后重校准，在不增加模型调用的情况下改进决策。
- 理论上给出以概率和阈值估计误差表示的 regret bound，并证明总体重校准的“no-harm”性质：最优重校准不会降低性能，且在原始决策未完美校准时可严格改进。
- 在科技公司的 VLM 安全筛查应用中，ReCal-Route 在 B=5.5 的五个设置中优于最佳竞争者 5.50–22.76 pp；在 22/24 个设置与预算组合中返回成功过程，比最佳此类竞争者高 3.82–29.03 pp。
- 调用后重校准在全部 15 个有 40 个划分结果的比较中提升了竞争方法的 F1。

**结论成立的条件**

- 训练与部署之间无分布偏移；预算约束可行；ρ = P(Y=1) > 0；成本有界。
- 理论 regret 界依赖 Assumption 2（阈值化极限分数可恢复 oracle 决策）和 Assumption 3（margin 条件）；快速率还依赖 Assumption 4。
- 应用结果是在 40 个分层 70/30 划分、20 个选定计划、特定预算（主表 B=5.5）和大幅过采样不安全内容的数据集上得到的。
- 竞争方法使用其原始路由目标，超参数按折外准确率在相同预算下选择；比较反映路由策略和选择标准的差异。

**仍不确定或未覆盖的部分**

- 材料未报告分区方向、重校准模型族、级联计划 vs 单裁判计划的逐项消融数值，无法判断各组件单独贡献。
- 理论假设在真实部署中是否成立（尤其无分布偏移和 margin 条件）未在材料中验证。
- WISERouter 在多数设置中成功划分极少，其均值可能受选择偏差影响；材料未提供无偏估计。
- 材料未报告其他领域（非 VLM 安全筛查）或自然分布数据上的结果。
- 论文未明确列出除上述假设和数据集特征之外的自述局限。

> **带走一句话**
>
> 在预算约束下做 LLM 裁判路由时，直接优化部署分类指标 Fβ 并利用调用后返回的置信度与上下文做重校准，是在不增加模型调用的情况下提升 F1 的有效组合；但其收益依赖无分布偏移、预算可行和 margin 条件，且应用证据来自过采样不安全内容的 VLM 安全筛查数据。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5 Comparison results 第 1 段 — “In five of the six settings in Table 1, ReCal-Route outperforms the best competitor with all 40 successful splits by $5.50$ – $22.76$ percentage points (pp).” 支持：ReCal-Route 在五个设置中优于最佳竞争者 5.50–22.76 pp。
- **[S2]** §5 表 1 — “ReCal-Route | 83.83 | 84.18 | 77.38 | 85.60 | 85.12 | 77.08” 支持：表 1 中 ReCal-Route 在 B=5.5 的六个设置上的平均 held-out F1 数值。
- **[S3]** §5 表 1 — “Raw | 65.14 | 71.96 | 68.49 | 66.80 | 72.93 | 69.28” 支持：表 1 中 Raw 路由在六个设置上的平均 held-out F1 数值，用于与 ReCal-Route 对比。
- **[S4]** §5 How much do competing methods benefit from recalibration? 第 2 段 — “Post-call recalibration improves $F_{1}$ in all 15 comparisons with results on all 40 splits.” 支持：调用后重校准在全部 15 个有 40 个划分结果的比较中提升了竞争方法的 F1。
- **[S5]** §5 How much do competing methods benefit from recalibration? 第 2 段 — “With CLIP on the render–mesh grid, we lose $0.40$ pp to recalibrated Unified Router but spend $5.7\%$ less ( $5.219$ versus $5.537$ ).” 支持：在 CLIP render–mesh grid 设置上，ReCal-Route 比重校准 Unified Router 低 0.40 pp，但成本低 5.7%。
- **[S6]** §5 表 2 — “ReCal-Route | 83.83 | 5.219 | 40/40 | 84.18 | 5.312 | 40/40 | 77.38 | 5.477 | 40/40” 支持：表 2 中 ReCal-Route 在 6 tags 三个设置上的 F1、成本和成功划分数。
- **[S7]** §5 表 2 — “Unified Router ( $+R_{\rm acc}$ ) | 85.40 | 5.546 | 40/40 | 85.52 | 5.537 | 40/40 | 77.18 | 5.464 | 40/40” 支持：表 2 中重校准 Unified Router 在 CLIP 三个设置上的 F1、成本和成功划分数，用于与 ReCal-Route 对比。
- **[S8]** §1 Introduction 第 2 段 — “First, existing methods largely optimize average per-query quality, for example by minimizing 0–1 loss or maximizing a proxy quality score.” 支持：现有方法主要优化平均每查询质量或代理质量分数，而非直接优化部署分类指标。
- **[S9]** §1 Introduction 第 3 段 — “Instead of using the selected judge’s raw label as the final decision, we add a post-routing layer that recalibrates the LLM judgment by training a simple prediction model for the ground-truth label using the LLM label, pre-call context, confidence scores, and any other auxiliary information available after the LLM call.” 支持：论文引入调用后重校准层，利用 LLM 标签、调用前上下文、置信度等信息改进最终决策。
- **[S10]** §2.3 公式 (3) — “F_{\beta}(g)=\frac{(1+\beta^{2})\mathrm{TP}(g)}{\mathbb{P}(\widehat{Y}_{g}=1)+\beta^{2}\mathbb{P}(Y=1)}.” 支持：Fβ 的定义，是 TP 与预测正例率、真实正例率之比。
- **[S11]** §3 Step 3 公式 (6) — “h_{a,t}^{\star}(z,x)=\mathbf{1}\!\left\{p_{a}^{\star}(z,x)>\frac{\phi}{1+\beta^{2}}\right\}.” 支持：给定 φ 时的贝叶斯决策规则和阈值 t = φ/(1+β²)。
- **[S12]** §3 Step 4 公式 (8) — “\widehat{Q}^{\star}(\phi)=\max_{x}” 支持：MILP 目标函数的开头，用于固定 φ 时优化路由器。
- **[S13]** §4.2 Theorem 1 公式 (14) — “C(\widehat{g})\leq B,\quad F_{\beta}(\widehat{g})\geq\max_{\pi\in\Pi(\widehat{\chi}):\,C_{\pi}\leq B-2b_{n}(\delta)}V_{\pi}^{\star}-C\{e_{n}(\delta)+a_{n}^{(1+\alpha)/\nu}\},” 支持：Theorem 1 的 regret bound：在预算 B-b_n(δ) 下运行，以高概率满足成本约束并接近最优 Fβ。
- **[S14]** §4.4 Theorem 3 — “\mathbb{P}\{F_{\beta}(\widehat{g})-F_{\beta}(\widehat{g}_{\rm raw})\geq\Delta_{0}/2\}\to 1.” 支持：在 Theorem 2 条件下，若总体重校准增益 Δ^raw ≥ Δ0 的概率趋于 1，则重校准路由器以高概率优于原始路由器。
- **[S15]** §5 实验设置第 1 段 — “We study 3,788 items and 6 VLM judges.” 支持：应用实验使用 3,788 个条目和 6 个 VLM 裁判。
- **[S16]** §5 实验设置第 1 段 — “We evaluate each of the six combinations of input setting and context on 40 stratified 70/30 training/test splits.” 支持：实验在 40 个分层 70/30 训练/测试划分上评估六种输入设置与上下文组合。
- **[S17]** §5 实验设置第 1 段 — “The dataset substantially oversamples unsafe content and was curated for model improvement.” 支持：数据集大幅过采样不安全内容，且是为模型改进而策划的。
- **[S18]** §5 实验设置第 1 段 — “The budget $B$ is measured in nominal cost units (e.g., dollars) per 1,000 items.” 支持：预算 B 以每 1,000 个条目的名义成本单位衡量。
- **[S19]** §5 Judges and plans 第 1 段 — “The six judges yield 66 candidate plans, including the six singleton judges and all two-judge cascades formed using $\wedge$ or $\vee$ in both calling orders.” 支持：六个裁判产生 66 个候选计划，包括单裁判和两裁判 ∧/∨ 级联。
- **[S20]** §5 Judges and plans 第 1 段 — “The constant is chosen such that 20 plans are included. All methods use the same 20 plans at every budget across every split.” 支持：所有方法在每个预算和每个划分上使用相同的 20 个选定计划。
- **[S21]** §5 Competing methods — “The four competing methods use their original routing objectives, which are different from $F_{1}$ , with hyperparameters selected by out-of-fold accuracy subject to the same budget (Appendix B).” 支持：竞争方法使用其原始路由目标（不同于 F1），超参数按折外准确率在相同预算下选择。
- **[S22]** §6 Conclusion and Limitations — “We formulate routing for LLM judges as constrained nonlinear policy learning that directly optimizes $F_{\beta}$ under a budget.” 支持：论文将 LLM 裁判路由形式化为预算约束下直接优化 Fβ 的约束非线性策略学习问题。
- **[S23]** §2.2 Raw and recalibrated routing 第 1 段 — “Our theoretical analysis assumes no distribution shift between training and deployment.” 支持：理论分析假设训练与部署之间没有分布偏移。
- **[S24]** §4.1 Assumption 1 — “with $\rho=\mathbb{P}(Y=1)\geq\rho_{0}>0$ and costs bounded by $c_{\max}$ .” 支持：理论假设 ρ = P(Y=1) ≥ ρ0 > 0 且成本有界。
- **[S25]** §4.2 Assumption 3 — “For all $\pi\in\Pi_{\mathfrak{X}}$ , common fixed constants $L,r_{0},\alpha,\nu>0$ and $p>1$ satisfy, for all $0<r\leq r_{0}$ and $v\geq 1$ ,” 支持：Assumption 3 的 margin 条件，控制决策边界附近概率质量。
- **[S26]** §4.3 Assumption 4 — “With probability tending to one, there is a nonempty $\Pi_{0}\subseteq\Pi(\widehat{\chi})$ satisfying the following conditions with common constants $\kappa,\gamma,c,c_{\Delta},C_{\Delta}>0$ independent of the sample and $n$ .” 支持：Assumption 4 限制次优路由策略的间隔，用于快速率。
- **[S27]** 附录 C 第 3 段 — “The results show that in $22/24$ combinations of setting and budget, ReCal-Route returns a successful procedure, and where it fails to do so all the other methods also fail to return a successful procedure ( $B=5.25$ , both tags and embeddings).” 支持：在 22/24 个设置与预算组合中 ReCal-Route 返回成功过程，失败时所有其他方法也失败。
- **[S28]** 附录 C 第 3 段 — “Our method improves upon the best such competitor by $3.82$ – $29.03$ pp.” 支持：ReCal-Route 比最佳此类竞争者高 3.82–29.03 pp。
- **[S29]** 附录 C 第 3 段 — “WISERouter finds a feasible policy on most splits only for multimodal inputs with tags at $B\geq 5.75$ or with CLIP at $B=6$ . In all other settings and budgets, it succeeds on at most 14 of 40 splits.” 支持：WISERouter 在多数设置中成功划分极少，其均值可能受选择偏差影响。
- **[S30]** §5 表 2 第 1 段 — “In this ablation study, we isolate the value of routing in our scarce high-value actions design by equipping the competing methods with recalibration as well.” 支持：表 2 的消融设计：为竞争方法配备重校准，以隔离路由策略和选择标准的差异。
- **[S31]** §5 表 2 第 1 段 — “For each method, we choose the best recalibration model from the same set of possible models as our method by OOF accuracy.” 支持：竞争方法的重校准模型从与 ReCal-Route 相同的候选模型集中按 OOF 准确率选择。
- **[S32]** §5 表 2 第 1 段 — “Then, fixing the optimized procedure of these methods, we select the optimal threshold for their own accuracy objectives.” 支持：竞争方法固定其优化过程，并为其自身准确率目标选择最优阈值。
- **[S33]** §3 Step 1 — “To control routing complexity and improve interpretability, we learn a coarse partition $\chi$ of context $Z$ into $K$ cells, assigning one plan per cell: $\pi(z)=\pi_{\chi(z)}$ .” 支持：步骤 1 学习上下文粗分区，每个单元分配一个计划。
- **[S34]** §3 Step 2 — “To reduce bias in estimating $p_{a}^{\star}(z,x)$ , we split the data into $V$ folds, where $V=O(1)$ is a constant.” 支持：步骤 2 使用 V 折交叉拟合估计条件概率。
- **[S35]** §3 Step 5 — “Starting from $\phi=0$ , update $\phi$ to $\widehat{F}(g)$ , recompute decisions, and repeat until a stopping criterion is met.” 支持：步骤 5 从 φ=0 开始迭代更新 φ 为 F̂(g)，直到满足停止条件。
- **[S36]** §3 Step 6 — “With $\widehat{\pi}$ and $\widehat{p}$ fixed, we choose the final threshold $\widehat{t}$ to maximize training $F_{\beta}$ using $\widehat{p}_{\widehat{\pi}(Z_{i})}(Z_{i},X_{i,\widehat{\pi}(Z_{i})})$ directly.” 支持：步骤 6 固定 π̂ 和 p̂，选择最终阈值 t̂ 以最大化训练 Fβ。
- **[S37]** §2.1 Training data 第 3 段 — “For example, with two LLMs $j_{1}$ and $j_{2}$ , we can construct two additional judges, $j_{1}\wedge j_{2}$ and $j_{1}\vee j_{2}$ , where $\wedge$ denotes AND and $\vee$ denotes OR.” 支持：级联裁判的构造方式：AND/OR 组合。
- **[S38]** §2.1 Training data 第 3 段 — “Although AND and OR are commutative, $j_{1}\wedge j_{2}$ and $j_{2}\wedge j_{1}$ are distinct plans because they query the judges in different orders and potentially stop after the first call.” 支持：级联计划的调用顺序不同，可能提前停止，因此是不同计划。
- **[S39]** §2.2 Raw and recalibrated routing 第 2 段 — “Using the training data described in Section 2.1, we can recalibrate the label $y_{a}$ by fitting a prediction model for the ground truth $Y$ using the context $Z$ and the prediction $X_{a}$ returned by each plan $a\in\mathcal{A}$ .” 支持：重校准通过拟合真实标签 Y 的预测模型实现，使用上下文 Z 和计划返回的预测 X_a。
- **[S40]** §1 Introduction 第 3 段 — “Its decision class includes the common practical rule of using only the LLM’s raw label. Thus, at the population optimum, recalibration never hurts the final performance and can strictly improve upon the uncalibrated version when the raw labels yield suboptimal decisions for the deployment metric.” 支持：重校准的决策类包含只用原始标签的规则，因此总体最优处不会伤害性能，且可严格改进。

**论文自述局限**

- 理论分析假设训练与部署之间没有分布偏移（§2.2）。
- 理论保证依赖 Assumption 1–4，包括预算约束可行、ρ = P(Y=1) ≥ ρ0 > 0、成本有界、Tsybakov 型 margin 条件和 Assumption 4 的间隔条件。
- 应用实验的数据集大幅过采样不安全内容，且是为模型改进而策划的（§5）。
- 论文在 §6 结论中未明确列出其他自述局限；材料未提供更多自述局限。

**建议后续验证**

- 在存在分布偏移的部署数据上验证 ReCal-Route 的 regret 界和 F1 优势是否保持。
- 在自然分布（非过采样不安全内容）的安全筛查数据上复现实验，检验结论是否受数据集策划影响。
- 补充逐项消融：分别报告分区方向、重校准模型族、级联计划 vs 单裁判计划对最终 F1 的单独贡献。
- 对 WISERouter 等成功划分极少的方法，使用无偏评估协议或更多划分，检验其均值是否受选择偏差影响。
- 在非 VLM 安全筛查的 LLM-as-a-judge 任务（如文本审核、事实核查）上验证方法的可迁移性。
- 检验理论假设（尤其 margin 条件和 Assumption 4）在真实数据上的经验满足程度。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
