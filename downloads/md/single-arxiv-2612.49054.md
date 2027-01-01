# Learning with empirical measures: practical transformers with universality guarantees

> 单篇精读 · SINGLE

**核心主张：**把经验测度编码为分位数令牌，让标准 Transformer 以 O(T²M) 复杂度学习测度序列并具普适逼近保证

- 作者：Maria-Luiza Vladarean、Pouria Fatemi、Suvrit Sra
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.LG
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49054v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

很多现实系统只能通过横截面样本观测，无法纵向追踪个体：论文举了细胞动力学（技术限制）和社会经济系统（隐私约束）的例子，此时动力学必须从“分布值”的序列中推断。更一般地，分布可以在不放弃组内变异信息的前提下概括大量观测，AlphaFold 用分布建模残基间距离就是一个突出例子。这类“以经验测度序列为输入、输出下一测度”的学习问题，是本文的现实出发点。

论文要回答的核心问题是：能否设计一种 Transformer 架构，既能像标准 Transformer 一样用欧氏损失训练、避免昂贵的计算，又能在理论上保证对测度空间上连续映射的普适逼近？现有做法要么把每个粒子当作 token（导致 M² 级交互），要么依赖最优传输子过程（训练时昂贵），要么只处理单测度或成对回归而非联合序列建模。这篇论文值得读，是因为它同时给出了架构（Quantile Transformer）、复杂度分析（前向 O(T²M) 而非 O(T²M²)）和普适性定理（一维任意紧类、高维椭圆分布紧类），并配有初步合成实验。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

本文属于 LLM 基础中的“Transformer 表达能力与架构设计”研究线，具体是“用 Transformer 学习概率测度序列之间的映射”。任务设定是：给定 T 个概率测度 {μ_t} 的 M 原子经验近似 {μ̂_{t,M}}，学习一个架构 T_{M,θ}: E_M(R^d)^T → E_M(R^d)^T，使其逼近某个连续映射 φ: K^T → K^T（K 是 W₂-紧的测度类），误差用最大 Wasserstein-2 距离衡量。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | T 个经验测度 {μ̂_{t,M}}，每个由 M 个原子组成（一维时为排序后的 M 个标量；高维时为 L_d 个投影方向上的排序统计量） |
| 输出 | T 个预测经验测度，每个仍是 M 原子测度 |
| 成功标准（理论） | 对任意 ε, δ > 0，存在 M₀ 使 M ≥ M₀ 时存在 θ 满足 sup_μ P(max_s W₂(T_{M,θ}(μ̂_M)_s, φ(μ)_s) > ε) < δ |
| 成功标准（实验） | 在合成下一测度预测任务上，经验测试 W₂ 误差接近分布感知的强基线 |

论文明确列出四个平衡目标：i) 控制前向复杂度随 M 的增长；ii) 训练时避免最优传输子问题；iii) 保证 M→∞ 时的一致性；iv) 对若干测度类给出高概率普适逼近。这四点构成了任务的成功标准。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有测度学习方法的核心矛盾是“表达力 vs 实用性”：它们通常把 token 等同于经验测度的原子，于是 M 个粒子之间需要两两交互，T 个测度联合进入注意力时成本达到 O(T²M²d)，对实际序列处理不可行。另一条路线研究连续深度（大深度）的粒子 Transformer，但输入在共享映射下各自演化，而不是被注意力联合耦合，且主要关注长期聚类行为。还有工作做测度到测度的回归，但只处理独立输入-输出对，用相邻测度对回归来间接处理时间性，而非联合建模。

**前作/既有路线及其局限**

- 早期 measure-to-measure 网络（De Bie et al., 2019）：基本单元是 E_{X'~μ}[f(x, X')]，对 M 原子经验测度是 O(M²) 两两交互；需要三个块加中间随机激励才得到 W₁ 普适性，且要求紧支撑。
- 自注意力的 mean-field / 测度值表述（Geshkovski et al., 2024; Biswal et al., 2024; Castin et al., 2025; Bach et al., 2025）：把 token 当粒子，有限样本下是二次交互。
- 连续深度粒子 Transformer（Geshkovski et al., 2024; Rigollet, 2026）：简化架构给出 S^{d-1} 上的置换等变测度流，主要研究大深度聚类；Geshkovski et al. (2026) 虽能插值有限测度对，但输入各自演化、未被注意力联合耦合。
- 实用 Transformer（Vandergrift et al., 2026）：做独立输入-输出对的测度回归，架构作用于单个测度的粒子，用相邻测度对回归处理时间性，而非联合序列建模。
- 核均值嵌入路线（Yang et al., 2026）：预测参数化边缘密度而非经验测度，且缺乏形式化保证；KME 解码涉及非凸优化或核 herding 迭代优化。

> **缺口一句话**
>
> 现有工作要么有理论但架构简化/不实用，要么实用但缺保证，要么把 token 当粒子导致 O(T²M²) 成本——缺少“有理论保证且仍实用”的序列到序列测度架构，这正是本文要填的中间地带。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的改动点不是注意力机制本身，而是“token 的定义”：不再让 token 等于粒子，而是让 token 等于整个测度的有限维表示。这样注意力在 T 个测度令牌之间进行（成本 O(T²M)），而不是在 T×M 个粒子之间进行（成本 O(T²M²)）。为什么改这个环节而不是别的？因为瓶颈的根源是“粒子级表示”导致 M 的二次方；只要把每个测度压缩成一个有限维向量，注意力成本就只随 T 二次增长，而 M 只线性进入 token 维度。

> **改动逻辑**
>
> 借力点是 (P₂(R), W₂) 与 L²(0,1) 之间的分位数等距同构：一维测度的 W₂ 距离恰好等于其分位数函数的 L² 距离。于是可以把测度嵌入到 L²，再用阶梯函数空间做有限维投影，得到“归一化顺序统计量”作为 token。这样欧氏空间 Transformer 的普适性定理可以直接“搬运”到测度空间，而无需为测度专门设计简化架构。

> **借力点、代价与适用边界**
>
> 借力点：标准 Transformer 的普适性（Alberti et al., 2023 的定理 4.3 加位置标签扩展）通过模块化的编码器-解码器框架转移到测度空间。代价：token 维度随 M 线性增长（论文自述局限之一）；高维情形需要椭圆分布假设和 L_d = d(d+1)/2 个投影方向，解码器复杂度为 O(M^{7/4} + Md² + d³)。适用边界：一维对任意 W₂-紧类成立；高维仅对椭圆分布紧类成立，非椭圆情形解码器会失配（实验显示误差主要来自解码器而非令牌预测）。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分两层：抽象框架（§2.1）和具体实例（§3 一维、§4 高维椭圆）。抽象框架要求三件事：一个可识别的总体表示 Φ（在紧类 K 上单射且连续，因紧性成为同胚）；一族一致收敛的有限维投影 Π_r 和稳定解码器 D_r；然后用标准 Transformer T_θ 在令牌空间做预测，整体架构为 T_{M,θ} = D_{r_M} ∘ T_θ ∘ E_{r_M}。一维实例取 Φ 为分位数函数嵌入 L²(0,1)，Π_M 为到 M 维阶梯函数空间的正交投影，E_M 就是排序后的归一化顺序统计量。

*输入与输出（一维情形）*

| 阶段 | 内容 |
| --- | --- |
| 输入 | M 个原子 {x_i} 组成的经验测度 μ̂_M |
| 编码 E_M | 排序得 x_{π↑(1)} ≤ … ≤ x_{π↑(M)}，输出 (1/√M)(x_{π↑(1)}, …, x_{π↑(M)})^T ∈ R^M |
| Transformer | 标准欧氏 Transformer 在 T 个令牌上做序列到序列预测 |
| 解码 D_M | D_M(z) = (1/M) Σ δ_{√M z_i}，即把令牌坐标还原为 M 原子测度 |
| 输出 | 预测的下一测度序列 |

**操作步骤（一维）**

1. **排序编码**：对每个经验测度的 M 个原子排序，得到顺序统计量，乘以 1/√M 作为令牌。这一步是置换不变的（只依赖经验测度本身），且与分位数函数的 L² 表示等距。
2. **标准 Transformer 预测**：把 T 个令牌送入标准（带位置标签的）softmax Transformer，用欧氏损失训练，预测下一时刻的令牌序列。训练时不需要解码，也不需要最优传输子问题。
3. **解码回测度**：推理时把预测令牌 z 通过 D_M(z) = (1/M) Σ δ_{√M z_i} 还原为 M 原子测度。D_M 是 1-Lipschitz 的（W₂²(D_M(z), D_M(w)) ≤ ‖z−w‖₂²），因此令牌空间的误差可控地转化为测度空间误差。
4. **（可选）裁剪保证期望普适性**：在解码前加一个欧氏投影 P_{B_K,M} 到半径 B_K = max_{ν∈K} W₂(ν, δ₀) 的球，可把高概率普适性加强为期望普适性（Corollary 3.1）。

**公式**

```text
W₂(μ, ν) = ‖Φ(μ) − Φ(ν)‖_{L²},  E_M(μ̂_M) = (1/√M)(x_{π↑(1)}, …, x_{π↑(M)})^T,  D_M(z) = (1/M) Σ_{i=1}^M δ_{√M z_i}
```

**白话：**白话解释：第一个等式说一维测度的 Wasserstein-2 距离等于它们分位数函数在 L² 中的距离（分位数等距）；第二个等式是编码：把排序后的原子除以 √M 变成欧氏向量；第三个等式是解码：把向量坐标乘以 √M 还原成原子位置，得到等权经验测度。√M 的缩放是为了让令牌的欧氏范数恰好等于解码测度的二阶矩半径。

> **贯穿例子：一维高斯序列的下一测度预测**
>
> 设 T=15，M=32。某时刻的经验测度由 32 个高斯样本组成，排序后得到 x_{π↑(1)} ≤ … ≤ x_{π↑(32)}。编码器输出 32 维令牌 (1/√32)(x_{π↑(1)}, …, x_{π↑(32)})。15 个这样的令牌送入标准 Transformer，预测第 16 个令牌 ẑ。解码器输出 (1/32) Σ δ_{√32 ẑ_i}，即 32 个预测原子。评估时计算预测测度与真实下一测度之间的 W₂ 距离。由于编码是等距的，令牌空间的预测误差直接对应分位数函数的 L² 误差，再经 1-Lipschitz 解码器转化为 W₂ 误差。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：合成下一测度预测任务，T=15，N_test=2048 条测试序列，损失为经验测试 W₂ 误差（对 T 个时刻和测试序列平均），结果对 3 个种子平均。基线包括：Persistence（预测 μ̂_{t+1,M} = μ̂_{t,M}，无参数）、Population oracle（用真实总体分位数，无参数）、因果 Moment Transformer（用样本均值和对数标准差/协方差做下一令牌预测）、True distribution oracle（用真实分布直接构造 M 粒子近似）。后两者被作者称为“最强”基线，因为它们拥有完整分布知识。

*主结果概览（材料中可核对的定性结论；具体数值见原文图 2、图 3）*

| 实验 | 设置 | 结果（材料原文表述） |
| --- | --- | --- |
| 一维高斯（稳定/临界/不稳定） | M ∈ {32, 128, 512}，3 种子平均 | QT 与高斯感知的 Moment Transformer 表现不可区分，两者都接近 Population oracle |
| 一维 Student-t | 重尾分布 | 与高斯情形类似的性能（App. H.5） |
| 五维高斯 / Student-t | 固定椭圆类，参数变化 | QT 再次几乎匹配分布感知预测器；QT 只假设椭圆性，Moment Transformer 假设高斯性 |
| 五维变椭圆类 | 初始高斯，经非线性映射变为非高斯椭圆 | QT 保持接近 Population oracle，高斯 Moment Transformer 误差显著更大 |
| 非椭圆混合（c=0.25 与 c=1） | 式 (18) 的混合分布 | 混合感知解码下 QT 几乎匹配 True distribution oracle；椭圆解码下 QT 误差退化与 Population oracle 令牌的椭圆解码退化相似 |
| 与 M2M-W₂ 对比 | 高斯保持的 McKean–Vlasov 动力学，d ∈ {3,6}，M ∈ {32,128,500} | QT 在所有设置下稳定占优且方差更小；M2M-W₂ 方差随维度急剧增大；M2M-W₂ 训练时间约为 QT 的 16 倍（10⁵ 次更新，NVIDIA L4） |

数字解读：材料没有给出图 2、图 3 的具体数值，只给出定性描述。可核对的定量信息是：M2M-W₂ 需要约 16 倍于 QT 的平均训练时间（10⁵ 次更新，含周期验证，NVIDIA L4）；QT 的复杂度从 O(T²M²) 降到 O(T²M)（一维）或 O(T²Md²)（高维，含 L_d 投影）；解码器复杂度 O(M^{7/4} + Md² + d³)。在非椭圆实验中，作者通过“用两种解码器分别解码 Population oracle 令牌和 QT 预测”来区分令牌预测误差与解码器失配误差，结论是解码器失配是额外误差的主要来源。

> **读数字前先看条件**
>
> 所有实验都是合成数据，不是真实世界任务（论文自述“in-the-wild”性能有待建立）。QT 在一维不需要分布类知识，在高维只假设椭圆性；Moment Transformer 需要预先指定参数分布族（如高斯）才能解码，因此它在非椭圆或变椭圆类实验中会失配。Population oracle 和 True distribution oracle 拥有完整分布知识，是“最大强度”基线，QT 接近它们说明令牌表示有效，但不等于 QT 在真实数据上同样有效。与 M2M-W₂ 的对比只用了一个训练种子、N_test=10 条序列。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“QT 与高斯感知 Moment Transformer 表现不可区分且接近 Population oracle”；S2 支持“非椭圆情形下解码器失配是主要误差来源”；S3 支持“M2M-W₂ 训练时间约为 QT 的 16 倍”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **粒子数 M 的影响（M ∈ {32, 128, 512}）** ｜ 状态：已报告
  - 设置：一维/五维高斯、Student-t 等序列，改变每测度粒子数
  - 结果：图 2 报告三种子平均经验测试 W₂ 误差随 M 变化；材料未给出具体数值
  - 判断：论文用此展示 QT 在不同 M 下的表现，但材料未提供可核对的数值趋势细节
- **椭圆解码器 vs 混合感知解码器（非椭圆实验）** ｜ 状态：已报告
  - 设置：式 (18) 的混合分布，c=0.25（轻度）与 c=1（较强）偏离椭圆性；分别用椭圆解码器和混合感知解码器解码 Population oracle 令牌与 QT 预测
  - 结果：混合感知解码下 Population oracle 令牌匹配 True distribution oracle；椭圆解码下误差随偏离增强而增大；QT 在混合感知解码下几乎匹配 True distribution oracle，椭圆解码下退化相似
  - 判断：令牌预测本身是准确的，额外误差主要来自解码器失配而非令牌表示
- **与粒子基线 M2M-W₂ 的对比** ｜ 状态：已报告
  - 设置：高斯保持的 McKean–Vlasov 动力学，d ∈ {3,6}，M ∈ {32,128,500}，W₂ 按 √d 归一化
  - 结果：QT 稳定占优且方差更小；M2M-W₂ 方差随维度急剧增大；M2M-W₂ 训练时间约 16 倍于 QT
  - 判断：令牌级训练避免粒子级误差累积，且计算更省
- **裁剪层对期望普适性的作用** ｜ 状态：已报告
  - 设置：Corollary 3.1：在解码前加欧氏投影 P_{B_K,M}
  - 结果：理论上证明裁剪不增加到 K 中任何目标的 W₂ 距离，并把输出限制在半径 B_K 的球内，从而把高概率普适性加强为期望普适性
  - 判断：裁剪层是期望普适性的充分条件；论文未报告裁剪层的实验消融
- **分箱（B(M) < M）降低令牌宽度的效果** ｜ 状态：未报告
  - 设置：§3 Discussion 提出把分位数域分成 B 个等概率箱、每箱存平均分位数值
  - 结果：论文只给出理论论证（分箱误差随 M→∞ 一致消失），未报告实验
  - 判断：这是理论上的存储/IO 优势，实验验证缺失
- **学习效率假设（QT 是否比粒子 Transformer 需要更多训练序列）** ｜ 状态：未报告
  - 设置：App. A.2 讨论：粒子 Transformer 的局部邻域注意力可能更易从有限数据学习局部动力学
  - 结果：论文明确说“We do not explicitly test this hypothesis in our experiments”
  - 判断：这是未验证的推测，不是实验结论
- **KME 编码器作为替代实例** ｜ 状态：未报告
  - 设置：§2.1 Discussion 讨论用核均值嵌入实例化抽象框架
  - 结果：论文只做定性讨论（解码涉及非凸优化或核 herding），未做实验对比
  - 判断：选择分位数嵌入而非 KME 是基于实用性的设计判断，无实验消融

分析：论文的“消融”主要是通过非椭圆实验的解码器对照来分离误差来源，以及通过与粒子基线的对比来展示计算和方差优势。材料没有报告对编码器选择（分位数 vs KME）、分箱宽度、裁剪层、训练序列数量等设计选择的系统性消融。因此，能得出的结论是：在合成任务上，令牌表示本身（分位数顺序统计量）是有效的，主要风险来自解码器对分布类的假设；而“为什么选分位数而不是其他嵌入”目前只有定性论证和理论保证，没有实验对照。

**论文自述局限（§6 Conclusion）**

- 测度-令牌对等导致令牌维度随 M 线性增长，需要更紧凑且保持一致性的表示。
- 把框架推广到更广泛的 R^d 测度类仍是开放问题（目前高维只覆盖椭圆分布紧类）。
- QT 在真实世界实验中的“in-the-wild”性能有待建立。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- Quantile Transformer 把经验测度编码为有限维令牌（一维为归一化顺序统计量，高维为 L_d 个投影方向上的顺序统计量），使标准 Transformer 可以用欧氏损失训练。
- 一维情形对任意 W₂-紧类给出高概率普适逼近（Theorem 3.1），加裁剪层后给出期望普适逼近（Corollary 3.1），并在三种正则性假设下给出显式粒子数阈值（Proposition 3.2）。
- 高维情形对椭圆分布紧类给出高概率普适逼近（Theorem 4.1），解码器满足一致稳定性（Proposition 4.2）。
- 前向复杂度从 O(T²M²) 降到 O(T²M)（一维）或 O(T²Md²)（高维），训练时避免最优传输子问题。
- 合成实验显示 QT 接近分布感知的强基线，并在与 M2M-W₂ 的对比中稳定占优、训练时间约省 16 倍。

**结论成立的条件**

- 测度类 K 必须是 W₂-紧的（Assumption 2.1：W₂-闭且尾部二阶矩一致可积）。
- 一维普适性对任意紧类成立；高维普适性要求测度是椭圆分布且协方差正定。
- 普适性是存在性结论：对每个 ε, δ 存在 M₀ 和 θ，不保证梯度训练能找到该 θ。
- 实验结论仅基于合成数据；与 M2M-W₂ 的对比用单训练种子、N_test=10 条序列。
- 解码器稳定性（式 4）是理论框架的必要条件；高维解码器依赖椭圆随机表示公式。

**仍不确定或未覆盖的部分**

- 真实世界任务上的性能未验证（论文自述）。
- 非椭圆高维测度类的普适性未覆盖；实验显示此时解码器失配是主要误差来源。
- 令牌维度随 M 线性增长的问题未解决；分箱降维只有理论论证，无实验。
- 学习效率假设（QT 是否比粒子 Transformer 需要更多训练序列）未测试（App. A.2 明确说明）。
- 材料未报告编码器选择（分位数 vs KME）、裁剪层、分箱宽度等设计选择的实验消融。
- 材料未给出图 2、图 3 的具体数值，只能核对定性结论和 16 倍训练时间等少量数字。

> **带走一句话**
>
> 把测度变成“分位数令牌”而不是“粒子令牌”，就能让标准 Transformer 以 O(T²M) 成本学习测度序列，并在紧类上获得普适逼近保证——但高维保证目前只覆盖椭圆分布，真实数据表现仍待验证。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5 One-dimensional measure sequences 第 2 段 — “QT performs indistinguishably from the Gaussianity-aware Moment Transformer, despite having no class knowledge.” 支持：主结果：一维高斯序列上 QT 与高斯感知 Moment Transformer 表现不可区分
- **[S2]** §5 High-dimensional non-elliptical measure sequences 末段 — “QT incurs a similar error degradation for elliptical decoding, suggesting that decoder misspecification, rather than token prediction, is the main source of excess error.” 支持：消融分析：非椭圆情形下额外误差主要来自解码器失配而非令牌预测
- **[S3]** §5 Comparison with the particle-based M2M-W₂ 末句 — “M2M- $W_{2}$ requires $\approx 16{\times}$ the mean training time of QT for $10^{5}$ updates on an NVIDIA L4, including periodic validation.” 支持：主结果：M2M-W₂ 训练时间约为 QT 的 16 倍
- **[S4]** §1 Contributions 第 2 段 — “Consequently, attention operates over measures rather than particles, yielding a forward-pass complexity of $\mathcal{O}\left(T^{2}Md^{2}\right)$ after a one-time offline preprocessing cost of $\mathcal{O}\left(TM\log(M)d^{2}\right)$ .” 支持：解决思路：注意力在测度令牌而非粒子上操作，前向复杂度为 O(T²Md²)
- **[S5]** §3 Empirical token encoding and decoding 式 (11) 前 — “the empirical embedding amounts to sorting coordinates” 支持：方法：一维经验令牌就是排序后的归一化顺序统计量
- **[S6]** §3 Computational complexity 第 1 段 — “forward-pass complexity is reduced from a potential $\mathcal{O}\left(T^{2}M^{2}\right)$ to $\mathcal{O}\left(T^{2}M\right)$ .” 支持：方法/主结果：一维前向复杂度从 O(T²M²) 降到 O(T²M)
- **[S7]** §6 Conclusion 第 2 段 — “First, measure-token parity incurs a linear-in- $M$ token dimension.” 支持：论文自述局限：令牌维度随 M 线性增长
- **[S8]** §6 Conclusion 第 2 段 — “Finally, QT’s “in-the-wild” performance remains to be established on real-world experiments.” 支持：论文自述局限：真实世界性能未验证
- **[S9]** §6 Conclusion 第 2 段 — “Second, studying our framework for broader $\mathbb{R}^{d}$ measure classes remains open.” 支持：论文自述局限：更广泛的 R^d 测度类仍是开放问题
- **[S10]** §5 Baselines 第 1 段 — “We use Persistence, which predicts $\widehat{\mu}_{t+1,M}=\widehat{\mu}_{t,M}$ and is parameterless; the Population oracle, also parameterless, which uses the true population quantiles, with experiment-specific reconstruction;” 支持：主结果实验设置：基线包括 Persistence 和 Population oracle
- **[S11]** §5 Evaluation metric 第 1 段 — “We use $T=15$ and evaluate $N_{\text{test}}=2048$ test sequences” 支持：主结果实验设置：T=15，N_test=2048
- **[S12]** §5 Evaluation metric 第 1 段 — “This error is averaged over $3$ seeds.” 支持：主结果实验设置：误差对 3 个种子平均
- **[S13]** §5 High-dimensional measure sequences with varying ellipticity class 末句 — “Fig. 2 (2) shows that the QT remains close to the population oracle, while the Gaussian Moment Transformer incurs substantially larger errors.” 支持：主结果：变椭圆类序列上 QT 接近 Population oracle，高斯 Moment Transformer 误差显著更大
- **[S14]** §5 Comparison with the particle-based M2M-W₂ 第 2 句 — “QT has a steady advantage and smaller variance across all settings.” 支持：主结果：与 M2M-W₂ 对比中 QT 稳定占优且方差更小
- **[S15]** App. A.2 末句 — “We do not explicitly test this hypothesis in our experiments.” 支持：消融状态：学习效率假设未做实验验证（not_reported）
- **[S16]** §3 Discussion 第 2 段 — “Thus, token width can grow sublinearly in $M$ while retaining the asymptotic guarantee.” 支持：消融/分析：分箱降维只有理论论证，未报告实验
- **[S17]** §2.1 Step 3 式 (5) — “$\mathcal{T}_{M,\theta}(\widehat{\bm{\mathbf{\mu}}}_{M})\;\coloneqq\;(D_{r_{M}}\circ\mathcal{T}_{\theta}\circ E_{r_{M}})(\widehat{\bm{\mathbf{\mu}}}_{M}),$” 支持：方法：整体架构是解码器 ∘ 标准 Transformer ∘ 编码器的复合
- **[S18]** §3 Empirical token encoding and decoding 式 (12) — “$\displaystyle D_{M}(z)\;\coloneqq\;(\Delta_{M}\circ C_{M}^{-1})(z)=\frac{1}{M}\sum_{i=1}^{M}\delta_{\sqrt{M}z_{i}}.$” 支持：方法：一维解码器把令牌坐标还原为 M 原子经验测度
- **[S19]** §3 Empirical token encoding and decoding 式 (13) 前 — “It straightforwardly follows from definitions that $D_{M}$ is stable, since it is $1$ -Lipschitz,” 支持：方法：解码器是 1-Lipschitz 的，令牌空间误差可控地转化为 W₂ 误差
- **[S20]** §1 Related work 第 1 段 — “At finite sample size, this particle-level representation entails quadratic interactions in $M$ , and joint exposure to attention of $T$ measures incurs an impractical $\mathcal{O}\left(T^{2}M^{2}d\right)$ cost.” 支持：缺口：粒子级表示导致 O(T²M²d) 成本
- **[S21]** §1 Related work 末段 — “Together, these works expose a vacant middle ground of theoretically backed yet still practical sequence-to-sequence architectures, which our paper addresses.” 支持：缺口：现有工作留下“有理论且实用”的中间地带空缺
- **[S22]** §3 Target function approximation and universality 式 (8) 前 — “It is well-known (see Villani (2003, Theorem 2.18)) that $\Phi$ is an isometry between $(\mathcal{P}_{2}(\mathbb{R}),W_{2})$ and $({L^{2}},\left\lVert\,\cdot\,\right\rVert_{{L^{2}}})$” 支持：解决思路：借力点是分位数函数等距同构
- **[S23]** §4.1 Proposition 4.1 前 — “the following finite Cramér–Wold-type result holds.” 支持：方法：高维椭圆分布用有限个一维投影识别（Fraiman et al., 2023）
- **[S24]** §4 Computational complexity 第 1 段 — “Attention thus acts over $T$ tokens, with forward-pass complexity $\mathcal{O}\left(T^{2}Md^{2}\right)$ .” 支持：方法：高维前向复杂度为 O(T²Md²)
- **[S25]** §4 Computational complexity 第 1 段 — “Our proposed three-step decoder has a complexity of $\mathcal{O}\left(M^{7/4}+Md^{2}+d^{3}\right)$” 支持：方法：高维解码器复杂度
- **[S26]** §5 High-dimensional non-elliptical measure sequences 第 1 段 — “To distinguish token prediction errors from decoder misspecification errors, we decode both Population oracle tokens and QT’s predictions with either our elliptical decoder or a mixture-aware decoder specialized to (18).” 支持：消融分析：通过双解码器对照分离令牌预测误差与解码器失配误差
- **[S27]** §5 High-dimensional measure sequences of a fixed elliptical class 末句 — “We emphasize that QT’s only assumption is ellipticity, whereas the Moment Transformer assumes gaussianity and the Population oracle uses the true quantile functions.” 支持：主结果条件：QT 只假设椭圆性，Moment Transformer 假设高斯性
- **[S28]** §5 Baselines 第 2 段 — “Comparatively, QT requires no class knowledge when $\mu_{t}\in\mathcal{P}_{2}(\mathbb{R})$ , and only knowledge of generic ellipticity when $\mu_{t}\in\mathcal{K}_{\mathrm{ell}}\subset\mathcal{P}_{2}(\mathbb{R}^{d})$ .” 支持：主结果条件：QT 一维无需分布类知识，高维只需椭圆性
- **[S29]** §5 Comparison with the particle-based M2M-W₂ 第 1 段 — “We compare QT with M2M- $W_{2}$ on Gaussian-preserving McKean–Vlasov dynamics, for $d\in\{3,6\}$ and $M\in\{32,128,500\}$” 支持：主结果实验设置：与 M2M-W₂ 对比的维度与粒子数
- **[S30]** §5 Evaluation metric 第 2 段 — “with results averaged over $N_{\text{test}}=10$ sequences.” 支持：主结果条件：与 M2M-W₂ 对比只用 N_test=10 条序列

**论文自述局限**

- 测度-令牌对等导致令牌维度随 M 线性增长，需要更紧凑且保持一致性的表示（§6）。
- 把框架推广到更广泛的 R^d 测度类仍是开放问题（§6）。
- QT 在真实世界实验中的“in-the-wild”性能有待建立（§6）。

**建议后续验证**

- 在真实世界分布序列任务（如细胞动力学、社会经济横截面数据）上验证 QT 的 W₂ 误差与训练成本，检验“in-the-wild”性能。
- 对分箱降维（B(M) < M）做实验消融，测量令牌宽度、存储/IO 成本与 W₂ 误差的权衡。
- 测试学习效率假设：在相同训练序列数下比较 QT 与粒子 Transformer（如 M2M-W₂）的测试 W₂ 误差，验证 App. A.2 的推测。
- 在非椭圆高维测度类上测试混合感知或其他通用解码器，量化解码器失配与令牌表示各自的贡献。
- 对编码器选择（分位数 vs KME/RFF）做受控对比，验证“分位数嵌入更实用”的设计判断。
- 用多个训练种子重复与 M2M-W₂ 的对比（当前只用单种子、N_test=10），并报告方差。
- 验证裁剪层（Corollary 3.1）在实际训练中是否改善期望误差，而不仅是理论保证。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49054/fig-01.png)

*图 1：Figure 1: Conceptual pipeline for mapping sequences of empirical measures to sequences of empirical measures. ｜ 出处：https://arxiv.org/html/2612.49054v1/figures/schema.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49054/fig-02.png)

*图 2：Figure 5: Left: ratio between $W_{2}$ distance of the decoded predicted quantile vs. the empirical measure, and the $\ell_{2}$ distance between the predicted quantile token and the target quantile token. Right: point cloud dynamics. ｜ 出处：https://arxiv.org/html/2612.49054v1/token_bound_scatter.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49054/fig-03.png)

*图 3：Figure 11: Left: the ratio between $W_{2}$ distance of the decoded predicted quantile vs. the empirical measure, and the $\ell_{2}$ distance between the predicted quantile token and the target quantile token. Right: a depiction of the point cloud dynamics. ｜ 出处：https://arxiv.org/html/2612.49054v1/x7.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49054/fig-04.png)

*图 4：Figure 15: Left: diagnostic comparing decoded empirical $W_{2}$ error with quantile-token error. Right: an example of evolving empirical measures with constant population mean and variance. ｜ 出处：https://arxiv.org/html/2612.49054v1/x14.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49054/fig-05.png)

*图 5：Figure 19: Left: diagnostic comparing decoded empirical $W_{2}$ error with quantile-token error. Right: an example empirical measure sequence under nonlinear Student- $t$ dynamics. ｜ 出处：https://arxiv.org/html/2612.49054v1/x20.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49054/fig-06.png)

*图 6：Figure 32: Visualization of a sequence of distributions based on $20,000$ samples/step. For $t\geq 1$ the support becomes compact, and distributions stop being Gaussian. ｜ 出处：https://arxiv.org/html/2612.49054v1/distribution_samples_t0_to_t15.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
