# HyPhAICC v1.0: A Hybrid Physics-AI approach for probability fields advection, application to cloud cover nowcasting

> 单篇精读 · SINGLE

**核心主张：**用可微平流方程硬约束U-Net，以三分之一数据在云量临近预报上超越U-Net与EXIM。

- 作者：Rachid El Montassir、Olivier Pannekoucke、Corentin Lapeyre
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.LG
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48250v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

气象服务需要准确、及时的天气预报与预警。传统数值天气预报（NWP）能给出温度、湿度、风速等大气变量的预测，但在捕捉雷暴、龙卷、局地强降水等小尺度天气现象上存在固有局限。临近预报（nowcasting）因此成为重要补充：它利用最近获得的高分辨率观测（雷达、卫星、闪电、地面观测等），在分钟到数小时的短时效上生成预报，并能在短时效上显著优于NWP。

云量临近预报是天气预报的关键组成部分，用于预测降水、雷暴等灾害性天气的可能性，对航空、农业、可再生能源生产等天气敏感应用尤为重要。传统上云量预报依赖物理方法（云运动矢量、光流、基于NWP的数据同化），而近年来数据驱动方法（LSTM、卷积LSTM、U-Net等）越来越流行。但论文指出，机器学习模型在科学领域应用时面临挑战：数据需求大、难以生成物理一致的结果、泛化能力有限、可解释性问题。

这篇论文值得读的地方在于：它不满足于“再训练一个更大的网络”，而是把已知的物理定律（平流方程）作为硬约束嵌入网络结构，让神经网络只负责估计未知量（速度场），从而在数据效率、训练时间和物理一致性上同时获益。论文还处理了一个额外的现实要求——云类型分类，这迫使作者采用概率场（probability maps）的建模方式，作者称这在物理学领域此前未被探索。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

从研究线看，这篇论文属于“物理与AI混合建模”（hybrid Physics-AI）方向，具体落在气象临近预报的云量预报任务上。它不属于纯深度学习架构创新，也不属于纯数值方法改进，而是把两者组合：神经网络估计物理方程中的未知量，物理方程负责时间演化。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 最近4帧卫星云图观测（堆叠在通道轴上），每帧256×256，空间分辨率约4.5 km，时间步15分钟 |
| 输出 | 未来2小时、每15分钟一帧的云类型概率场（12个云相关类别，每类一张概率图） |
| 成功标准 | 在F1、Precision、Recall、Accuracy、CSI等分类指标以及受限Hausdorff距离（rHD）上优于U-Net、EXIM和Persistence基线 |
| 数据条件 | 训练集约3年数据（2017–2019），清洗后8224条训练序列、432条验证序列；测试集为2021年同区域独立数据 |

需要特别说明的是，任务不是简单的“预测下一帧图像”，而是预测每个像素属于12种云类型的概率分布。这带来一个建模难题：平流方程描述的是连续物理量的输运，而云类型是离散类别。论文的解法是把离散分类转化为12张概率图的平流，每张图对应一个云类型的概率，从而让连续物理方程可以作用于离散分类任务。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在几个地方。纯数据驱动方法（如U-Net）虽然统计指标不错，但论文指出U-Net倾向于给主导类别更多权重、牺牲其他类别，导致更高的假阳性率；而且它没有显式记忆建模，预测容易模糊、丢失细节。纯物理方法（如EXIM的运动学外推）能保持细节，但依赖外部运动矢量场，且推理耗时长达20分钟。更根本的是，传统深度学习方法难以生成物理一致、可泛化到未见数据的结果。

**前作/既有路线及其局限**

- 纯物理方法（云运动矢量、光流、NWP数据同化）：依赖外部风场或运动矢量，EXIM推理需约20分钟，难以实时；且假设位移场恒定。
- 纯数据驱动方法（LSTM、卷积LSTM、U-Net）：数据需求大、难以保证物理一致性、泛化能力有限、可解释性差；U-Net预测偏模糊、丢失小尺度细节。
- 损失函数嵌入物理约束：需要调超参数权衡物理项与监督项，调参困难。
- 迁移学习/物理模拟数据预训练：要求模拟数据的底层物理与真实数据一致，这一假设未必成立。
- 误差建模（物理模型+ML预测残差）：只修正物理模型的偏差，不解决物理模型中未知量（如速度场）的估计问题。
- de Bezenac等用神经网络估计运动场：使用方程的理论解而非在神经网络内求解PDE系统，灵活性受限。

> **缺口一句话**
>
> 现有方法要么把物理当黑箱外挂（损失项、残差修正），要么完全放弃物理；缺的是一个把已知物理方程作为可微硬约束嵌入网络、让网络只学未知量、同时能处理离散分类概率场的混合架构。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改的环节是“物理模型与神经网络的耦合方式”，而不是改网络结构或改损失函数。具体来说，它采用联合求解（joint resolution）的复合形式：y = φ ∘ f_θ(x)，其中f_θ是神经网络，φ是物理模型。物理模型φ接收神经网络的输出（速度场），在神经网络内部数值积分PDE，生成预测。这样φ对输出施加了硬约束，而不是像损失函数那样软约束。

为什么改这个环节而不是别处？如果只在损失函数里加物理项，需要调超参数权衡两项，且物理约束是软的、可能被监督项压过；如果把物理模型输出作为网络输入（y = f_θ(x, φ(x_Phy))），则要求物理模型自包含、所有分量已知，但云运动场恰恰是未知的。联合求解让物理模型主动使用网络估计的未知量，网络只学它该学的部分（速度场），物理方程负责它擅长的部分（时间演化），分工明确。

> **改动逻辑**
>
> 把“已知的”交给物理方程（平流输运），把“未知的”交给神经网络（速度场估计），用可微数值积分把两者串成一条端到端可训练的计算图。物理方程成为网络结构的一部分，而不是训练目标的一部分。

> **借力点、代价与适用边界**
>
> 借力点：物理硬约束加速收敛（HyPhAICC-1约10–15轮收敛，U-Net需约200轮）、数据效率高（30%数据即可接近全量性能）、速度场仅从云图估计无需外部风数据。代价：PDE求解器必须可微（用卷积近似空间导数、RK4做时间积分），实现有挑战；一阶迎风格式引入数值扩散，导致小云团被抹平；CFL条件要求时间步足够小，但云的最大速度未知，存在稳定性风险。适用边界：仅适用于标量场平流（论文Appendix C指出矢量/张量场的协变输运需要额外项，会破坏该不变性）；概率守恒在加入源项后不再保证。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

HyPhAICC是一个双组件系统。第一组件是一个U-Net Xception风格网络，输入最近4帧观测，输出速度场（两个分量u、v）；第二组件是物理模型，接收速度场和初始条件，用RK4时间积分平流方程，生成下一状态。第一组件参数可训练，第二组件参数冻结（因为它代表已知的物理操作）。空间导数用卷积层近似（有限差分核），时间积分用RK4，整个计算图可微，梯度可以反传。

*输入与输出*

| 项目 | 说明 |
| --- | --- |
| 输入 | 最近4帧云图（256×256，12类概率图），堆叠在通道轴 |
| 网络输出 | 速度场V=(u,v)，经高斯滤波平滑 |
| 物理模型输出 | 未来2小时每15分钟一帧的12类概率图 |
| 时间积分 | RK4，Δt=1（15分钟）细分为δt=0.1以满足CFL条件 |
| 空间离散 | 一阶迎风差分（可微卷积实现） |

**从输入到输出的操作步骤**

1. **步骤1：估计速度场**：U-Net Xception风格网络读取最近4帧观测，输出每个像素的速度场(u,v)。该速度场随后用高斯滤波器平滑。
2. **步骤2：数值积分平流方程**：以当前概率场为初始条件，用RK4对12个平流方程∂_t P_j + V·∇P_j = 0做时间积分。空间导数用一阶迎风差分（卷积核实现），时间步Δt=1细分为δt=0.1。
3. **步骤3：更新初始条件并迭代**：每个时间步后，把当前状态更新为新的初始条件f_0，继续积分到下一个时间步，直到覆盖2小时预报窗口。
4. **步骤4：训练**：用交叉熵损失（式5）在训练集上优化U-Net参数，物理模型参数冻结。Adam优化器，学习率10^-3，batch size 4配16步梯度累积（等效64），单张A100训练30轮。

**公式**

```text
∂_t P_j + V·∇P_j = 0,  ∀j∈{1,...,C}
```

**白话：**白话解释：P_j是第j种云类型的概率图，V=(u,v)是速度场，∇是梯度算子。方程说：某点某类云的概率随时间的变化，完全由它被风平流输运决定——概率“跟着风走”，没有产生或消失。C=12是云类型总数。

**公式**

```text
y = φ ∘ f_θ(x)
```

**白话：**白话解释：x是输入观测，f_θ是神经网络（估计速度场），φ是物理模型（数值积分平流方程），y是最终预测。复合意味着物理模型直接作用于网络输出，形成硬约束。

> **贯穿例子：一帧云图的2小时预报**
>
> 假设输入是法国上空2021年某时刻最近4帧卫星云图（每帧256×256，12类概率图）。U-Net Xception读取这4帧，输出一张速度场图：比如某区域u=10像素/步、v=5像素/步。高斯滤波平滑后，物理模型以当前帧的概率场为初始条件，用RK4积分平流方程：每个δt=0.1步，用迎风差分计算V·∇P_j，更新P_j；积分10个δt完成一个15分钟步长，更新初始条件，重复8次得到2小时后的12张概率图。训练时，交叉熵损失比较预测概率与真实云类型标签，梯度穿过RK4和迎风差分卷积核反传到U-Net参数。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：训练集约3年数据（2017–2019），清洗后8224条训练序列、432条验证序列；测试集为2021年1月至10月法国上空的1000个随机样本。对比模型包括经典U-Net（迭代预测下一状态）、EUMETSAT的EXIM（运动学外推）和Persistence基线（用最后观测作为预测）。预报时效为2小时、每15分钟一帧。评价指标包括F1、Precision、Recall、Accuracy、CSI（均为macro平均）和受限Hausdorff距离（rHD，半径r=10像素，约45–50 km）。

*120分钟预报时效的分数对比（↑越高越好，↓越低越好；数字来自材料Table 1）*

| Model | ↑ F1 score | ↑ Precision | ↑ Recall | ↑ Accuracy | ↑ CSI | ↓ Hausdorff distance (H) |
| --- | --- | --- | --- | --- | --- | --- |
| HyPhAICC-1 | 26.6 % | 27.5 % | 25.9 % | 55.4 % | 17.2 % | 6.23 |
| HyPhAICC-2 | 26.5 % | 27.6 % | 25.7 % | 57.3 % | 17.1 % | 6.54 |
| U-Net | 24.9 % | 25.6 % | 24.5 % | 56.0 % | 16.1 % | 6.90 |
| EXIM | 23.5 % | 23.5 % | 23.6 % | 49.4 % | 14.9 % | 5.08 |
| Persistence | 21.8 % | 21.9 % | 21.8 % | 47.9 % | 13.8 % | 5.53 |

数字解读：在分类指标上，HyPhAICC-1的F1（26.6%）高于U-Net（24.9%）和EXIM（23.5%），CSI（17.2%）也最高；HyPhAICC-2的Accuracy（57.3%）最高，Precision（27.6%）略高于HyPhAICC-1。但Hausdorff距离上，EXIM（5.08）和Persistence（5.53）优于两个混合模型（6.23、6.54），说明混合模型在云边界锐度上不如运动学外推——论文解释这是因为一阶迎风格式引入数值扩散，抹平了小云团。另外，论文报告HyPhAICC-1仅用30%训练数据就达到与全量数据相近的性能，而U-Net性能下降更明显。

> **读数字前先看条件**
>
> 这些分数是在特定条件下得到的：测试集是2021年法国区域1000个样本，预报时效120分钟，指标是macro平均（因标签高度不平衡）。Hausdorff距离是受限版本（r=10像素），不是标准Hausdorff。分类指标高不代表云结构锐度高——EXIM在Hausdorff上更好但分类指标更低，两者衡量的是不同侧面。此外，置信区间用bootstrap（99%阈值）估计，材料Figure 14给出了区间，但正文未逐项列出数值。

> **证据：**[证据 S1] [证据 S2] [证据 S3] Table 1的完整数字支持“HyPhAICC-1在F1/CSI上优于U-Net和EXIM，但Hausdorff距离不如EXIM/Persistence”的结论；摘要中“one-third of the data”支持数据效率主张。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **HyPhAICC-1 vs HyPhAICC-2（是否加源项）** ｜ 状态：已报告
  - 设置：HyPhAICC-1仅平流方程；HyPhAICC-2在平流方程上加tanh(S_j)源项，S_j由第二个U-Net估计
  - 结果：HyPhAICC-2的Accuracy（57.3%）和Precision（27.6%）略高于HyPhAICC-1（55.4%、27.5%），但F1（26.5% vs 26.6%）、CSI（17.1% vs 17.2%）略低，Hausdorff距离更差（6.54 vs 6.23）；论文称源项“impaired the visual rendering”
  - 判断：加源项提升了Accuracy但损害了视觉渲染和边界锐度，且破坏了概率守恒性质
- **HyPhAICC-3（马尔可夫类间转移源项）** ｜ 状态：已报告
  - 设置：用C×C转移矩阵Λ（由Softmax保证随机性）作为源项，保持概率性质
  - 结果：训练中Λ矩阵始终被估计为零，未捕捉到类间转移；论文称未获得期望变量，且内存使用增加
  - 判断：该建模变体未带来性能提升，作者建议惩罚主导类别可能改善
- **HyPhAICC-4（有限转移机制源项）** ｜ 状态：已报告
  - 设置：假设有限个转移机制（如2个），用α因子选择机制，Λ作为模型参数学习
  - 结果：训练中Λ矩阵同样被估计为零，未捕捉到类间转移
  - 判断：与HyPhAICC-3类似，未获得期望效果
- **训练数据量消融（70%/50%/30%/10%）** ｜ 状态：已报告
  - 设置：HyPhAICC-1和U-Net分别用不同比例训练数据训练
  - 结果：U-Net性能下降更显著；HyPhAICC-1用30%数据达到与全量相近的性能
  - 判断：混合模型数据效率显著更高
- **数值格式消融（中心差分 vs 一阶迎风 vs 半拉格朗日 vs 二阶迎风）** ｜ 状态：已报告
  - 设置：在Appendix D.2/E中比较四种空间离散格式对概率性质的影响
  - 结果：只有半拉格朗日和一阶迎风满足非负性和有界性；中心差分和二阶迎风有频散效应；一阶迎风有数值扩散
  - 判断：选择一阶迎风是稳定性与概率性质保持的折中，代价是数值扩散
- **全盘（full disk）泛化测试** ｜ 状态：已报告
  - 设置：用仅在法国区域训练的HyPhAICC-1直接测试3712×3712全盘数据，无额外训练
  - 结果：视觉上云运动估计一致，定性预报良好；论文仅做视觉分析
  - 判断：模型具有一定跨域泛化能力，但未做定量评估

分析：消融结果揭示了一个核心权衡——物理约束越“硬”（纯平流），概率性质和视觉锐度保持得越好，但无法建模云的生消和类间转换；加入源项能提升Accuracy，但破坏概率守恒且损害视觉渲染。HyPhAICC-3/4试图用马尔可夫框架恢复概率性质，但训练中转移矩阵坍缩为零，说明当前架构下网络难以学到类间转移。数据效率消融则支持了“物理约束加速收敛、降低数据需求”的核心主张。数值格式消融解释了为什么混合模型在Hausdorff距离上不如EXIM：一阶迎风的数值扩散是结构性代价，不是训练不足。

**论文自述局限**

- 模型仍存在扩散性，HyPhAICC-1的扩散仅归因于一阶迎风格式；探索更低扩散的格式可能缓解，尤其在推理模式（无微分约束）下。
- CFL条件要求时间步相对于最大速度足够小，但云的最大速度未知，时间步设置困难；若预测速度意外偏高，可能导致稳定性问题。
- HyPhAICC-3和HyPhAICC-4未获得期望变量（转移矩阵估计为零），作者建议修改方法（如惩罚主导类别）可能改善。
- HyPhAICC-2的源项不满足概率守恒性质。
- 全盘泛化测试仅做视觉分析，未做定量评估。
- 训练数据为EUMETSAT专有数据，未公开提供。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- HyPhAICC-1（平流方程硬约束U-Net）在F1、Precision、CSI等分类指标上优于U-Net和EXIM，在Hausdorff距离上优于U-Net但不如EXIM和Persistence。
- HyPhAICC-1仅用30%训练数据即可达到与全量数据相近的性能，数据效率显著高于U-Net。
- HyPhAICC-1收敛更快（约10–15轮 vs U-Net约200轮），训练时间更短（27小时 vs 约3天）。
- HyPhAICC-2加源项后Accuracy最高（57.3%），但视觉渲染受损、Hausdorff距离变差。
- 估计的速度场与观测云位移高度一致，且仅从云图估计、无需外部风数据。
- HyPhAICC-1在未训练的全盘数据上视觉预报良好，显示一定跨域泛化能力。

**结论成立的条件**

- 测试区域为法国上空，测试集为2021年1000个样本，预报时效2小时、15分钟间隔。
- 指标为macro平均（因标签高度不平衡），Hausdorff距离为受限版本（r=10像素）。
- 物理约束仅适用于标量场平流；矢量/张量场的协变输运需要额外项，会破坏坐标不变性。
- 概率守恒性质在纯平流（HyPhAICC-1）下成立，但加入源项（HyPhAICC-2）后不再保证。
- 数值稳定性依赖CFL条件，而云的最大速度未知，时间步设置存在不确定性。

**仍不确定或未覆盖的部分**

- 全盘泛化仅做视觉分析，缺乏定量指标。
- HyPhAICC-3/4的转移矩阵坍缩为零的原因未深入分析，仅建议惩罚主导类别。
- 源项建模云的生消和类间转换的效果有限，如何有效学习这些过程仍开放。
- 更低扩散的数值格式在推理模式下的效果未验证。
- CFL稳定性风险在实际业务中的影响未量化。
- 训练数据为专有数据，复现需向EUMETSAT申请。

> **带走一句话**
>
> 把已知物理方程做成可微硬约束、让网络只学未知量，能在数据效率和收敛速度上换来实打实的收益，但数值格式的扩散代价和源项建模的困难提醒我们：物理约束不是免费的午餐，它划定了模型能做什么、不能做什么的边界。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §3.1 Table 1 — “HyPhAICC-1 | 26.6 % | 27.5 % | 25.9 % | 55.4 % | 17.2 % | 6.23” 支持：HyPhAICC-1在120分钟时效的F1、Precision、Recall、Accuracy、CSI和Hausdorff距离上的具体数值
- **[S2]** §3.1 Table 1 — “U-Net | 24.9 % | 25.6 % | 24.5 % | 56.0 % | 16.1 % | 6.90” 支持：U-Net的对比数值，支持HyPhAICC-1在F1/CSI上优于U-Net、Hausdorff距离优于U-Net的结论
- **[S3]** 摘要 — “Remarkably, these improvements are achieved while using only one-third of the data required by the other models.” 支持：数据效率主张：混合模型仅用三分之一数据即取得改进
- **[S4]** §2.2.1 — “we use a U-Net Xception-style model (Tamvakis et al., 2022) inspired by the Xception architecture (Chollet, 2017). It takes the last four observations stacked on the channel axis and estimates the velocity field” 支持：方法输入与网络角色：U-Net Xception读取最近4帧观测并估计速度场
- **[S5]** §2.2.1 — “we opt for the first-order upwind diffusive discretisation scheme (see Appendix E.2 for details about the equivalent equation) along with the RK4 for time integration.” 支持：数值格式选择：一阶迎风差分+RK4时间积分
- **[S6]** §2.2.2 — “While the previous modelling describes the missing physical process in the advection, it does not satisfy the probability conservation property.” 支持：HyPhAICC-2源项建模破坏概率守恒性质
- **[S7]** §3.3 — “HyPhAICC-1 converges faster than the U-Net, indeed, its convergence occurs after just about 10–15 epochs.” 支持：收敛速度对比：HyPhAICC-1约10–15轮收敛
- **[S8]** §3.4 — “Interestingly, the hybrid model exhibited similar performance with only 30 % of the training data as it did with the entire dataset” 支持：数据效率消融：30%数据即可接近全量性能
- **[S9]** Appendix A.2 — “during training, the $\Lambda$ matrices in Eq. (10) and Eq. (11) are consistently estimated as zeros. In other words, no inter-class transitions were captured.” 支持：HyPhAICC-3/4的转移矩阵坍缩为零，未捕捉类间转移
- **[S10]** §4 Conclusions — “Despite these successes, the models still exhibit some diffusiveness. However, in the case of HyPhAICC-1, it is only attributed to the use of the first-order upwind discretisation scheme.” 支持：论文自述局限：模型仍有扩散性，归因于一阶迎风格式
- **[S11]** §4 Conclusions — “The CFL condition is designed to guarantee stability by imposing a restriction on the time-step size relative to the maximum velocity in the system. However, in our scenario, where the maximum velocity of the cloud is unknown, setting the time step becomes challenging.” 支持：论文自述局限：CFL条件与未知最大速度导致时间步设置困难
- **[S12]** §3.2 — “EXIM and the Persistence baseline exhibit superior results in terms of the Hausdorff metric, and the gap between them and the other models increases with the lead time” 支持：Hausdorff距离上EXIM和Persistence优于混合模型，且差距随时效增大
- **[S13]** §2.1 — “The parameters of the first component are trainable; they are optimised during training to estimate the unknown variables. However, we froze the parameters of the second block, as it represents already-known operations.” 支持：架构设计：第一组件可训练，第二组件（物理模型）参数冻结
- **[S14]** §2.2.1 — “During the time integration process, we perform the integration by subdividing the time step $\Delta t=1$ (representing 15 minutes) into smaller steps $\delta t=0.1$ to satisfy the Courant-Friedrichs-Lewy (CFL) condition” 支持：时间积分细节：Δt=1细分为δt=0.1以满足CFL条件
- **[S15]** §3.5 — “Despite the significant differences between the training domain and the full disk, we observed good qualitative forecasts of the HyPhAICC-1 model on this new domain without any specific training on it” 支持：全盘泛化：未训练的全盘数据上视觉预报良好

**论文自述局限**

- 模型仍存在扩散性，HyPhAICC-1的扩散仅归因于一阶迎风格式；探索更低扩散的格式可能缓解，尤其在推理模式下。
- CFL条件要求时间步相对于最大速度足够小，但云的最大速度未知，时间步设置困难；若预测速度意外偏高，可能导致稳定性问题。
- HyPhAICC-3和HyPhAICC-4未获得期望变量（转移矩阵估计为零），作者建议修改方法（如惩罚主导类别）可能改善。
- HyPhAICC-2的源项不满足概率守恒性质。
- 全盘泛化测试仅做视觉分析，未做定量评估。
- 训练数据为EUMETSAT专有数据，未公开提供。

**建议后续验证**

- 在推理模式下测试更低扩散的数值格式（如半拉格朗日或高阶迎风），验证能否在不影响训练的前提下改善Hausdorff距离。
- 对全盘泛化做定量评估（分类指标和Hausdorff距离），而不仅是视觉检查。
- 尝试惩罚主导类别的损失设计，验证能否让HyPhAICC-3/4的转移矩阵不再坍缩为零。
- 在业务条件下量化CFL稳定性风险：用预测速度的分布检查时间步是否足够小。
- 在更多区域和年份上重复主结果，检验结论是否依赖2021年法国测试集。
- 比较不同源项建模（如HyPhAICC-2的tanh源项与马尔可夫框架）在概率守恒与Accuracy之间的权衡。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48250/fig-01.png)

*图 1：Figure 2: HyPhAICC -1: The proposed hybrid model consists of a U-Net Xception-style model to estimate the velocity field from the last observations, the estimated velocity field is smoothed using a Gaussian filter. The equation is numerically integrated using the $4^{\text{th}}$ -order Runge–Kutta method over multiple time steps. The initial condition ( $f_{0}$ ) is updated, after each time step, to the current state, allowing the computation of the next state. ｜ 出处：https://arxiv.org/html/2612.48250v1/fig02.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48250/fig-02.png)

*图 2：Figure 3: HyPhAICC -2: The second version of the proposed hybrid model. It consists of a U-Net Xception-style to estimate the velocity field and a second U-Net to estimate the source term from the last observations. We highlighted the additional parts compared to Fig. 2 and faded the unchanged ones. ｜ 出处：https://arxiv.org/html/2612.48250v1/fig03.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48250/fig-03.png)

*图 3：Figure 5: The U-Net architecture considered in the comparison. The U-Net is iteratively used to predict the next state given the previous ones. ｜ 出处：https://arxiv.org/html/2612.48250v1/fig05.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48250/fig-04.png)

*图 4：Figure 7: Case study of different models’ forecasts . Left column: ground truth at different time steps; middle columns: HyPhAICC-1, HyPhAICC-2 and the U-Net’s predictions, respectively; right column: EXIM’s predictions. The light beige colour corresponds to the land areas, and ’ST’ abbreviation in the legend stands for ’semi transparent’. ｜ 出处：https://arxiv.org/html/2612.48250v1/fig07.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48250/fig-05.png)

*图 5：Figure 8: Estimated velocity field by the U-Net Xception-style used in the HyPhAICC-1 model ｜ 出处：https://arxiv.org/html/2612.48250v1/fig08.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48250/fig-06.png)

*图 6：Figure 11: Full disk cloud cover nowcasting predictions . Zoomed-in views of the 120-minute observation and prediction. ｜ 出处：https://arxiv.org/html/2612.48250v1/fig11.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
