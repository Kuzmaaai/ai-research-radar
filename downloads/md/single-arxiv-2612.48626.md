# Toward Faithful Surgical World Models: Co-Evolving State and Video via Bidirectional Coupling

> 单篇精读 · SINGLE

**核心主张：**SurgDuo把手术世界模型拆成确定性状态回归与条件视频采样，双向耦合让状态与视频共同演化。

- 作者：Junhao Wu、Huahui Yi、Rui Wu、Guo Li、Haodong Cui、Runzhe Zhan、Hao Wu、Kun Wang、Qiankun Li、Linsey Pang、Ravid Shwartz-Ziv、Yang Liu、Yu Cheng
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.CV
- 方向：WAM
- 任务：WAM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48626v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

手术世界模型要回答一个很实际的问题：给定当前内窥镜画面和外科医生接下来的一串操作，未来几秒的画面会变成什么样。这件事在机器人手术里格外重要，因为手术训练、策略评估和术前演练都不能在病人身上试错，需要一个安全、可重复的虚拟环境来探索不同操作后果。论文开篇就把这个动机说得很直白：世界模型为探索不同手术动作的后果提供了安全可重复的环境。

但“画面看起来真实”和“画面忠实于动作”是两回事。论文指出，生成的视频可能看起来很逼真，器械却偏离了记录轨迹，或者组织形变与医生动作不一致（Fig. 1g 和 4a）。这背后是一个根本区分：场景动力学描述动作如何改变底层状态，观察过程描述这个状态如何以视觉形式呈现。同一个动作在不同场景状态下后果不同——器械夹着组织移动会牵拉周围组织，而在自由空间里做同样运动只改变器械位置。场景状态正是把动作和可观察后果连起来的那一环。

这篇论文值得读的地方在于，它没有继续堆视频生成规模，而是把“状态”重新放回世界模型的核心位置，并且用可控实验把三个纠缠在一起的问题拆开：动力学怎么建模、状态该保留什么信息、状态和视频如何保持一致。论文的结论也指向一个反直觉的判断：在它的临床测试集上，更大的手术世界模型（如 Cosmos3-H-Nano 和 Cosmos3-H-Dreams）并没有解决状态预测问题，瓶颈在状态及其转移，而不在生成规模。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于“动作条件视频生成 + 世界模型”这条线，具体落在手术机器人场景。它要完成的任务设定是：输入一帧初始内窥镜画面和后续的外科医生操作序列，输出未来 7.2 秒的视频，同时输出一个显式的场景状态。成功标准不是单一指标，而是同时看器械定位、组织运动响应和视觉保真度，并且要求生成视频对动作有响应、状态可被外部干预。

*任务输入与输出（据 §III-A 与 §IV-A）*

| 项目 | 内容 |
| --- | --- |
| 输入 | 初始内窥镜帧 $\mathbf{I}_{0}$；后续动作序列 $\mathbf{a}$（每帧 28 维控制台测量：双手控制器平移/旋转、夹爪、电刀按钮、内窥镜控制） |
| 输出 | 演化中的场景状态 $\hat{\mathbf{s}}$（器械掩码、场景深度、JEPA 隐特征）与对应视频 $\hat{\mathbf{V}}$ |
| 时间设定 | 6 个连续窗口，每窗 1.2 秒、12 帧、10 Hz，共 7.2 秒；分辨率 $288{\times}512$ |
| 不依赖的输入 | 不需要机器人关节角、器械位置、3D 机器人模型、相机标定或人工状态标注 |
| 成功标准 | 器械一致性 GATC、组织跟踪 AJ、感知误差 LPIPS 等九项指标；动作响应与状态可控性 |

任务设定里有一个关键约束：临床记录只提供动作和视频，底层物理状态 $\mathbf{x}_{k}$ 是不可观测的。论文用 $\mathbf{s}_{k}$ 表示模型可用的场景表示，它描述窗口 $k$ 的几何与运动，但不假设所有物理变量都可观测。这意味着模型必须从记录中自己学出“动作如何改变场景”的链接，而不是依赖外部提供的机器人模型或标定。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法在“状态怎么表示、怎么预测、怎么和视频保持一致”这三个环节上各有卡点。物理模拟器和数字孪生显式表示状态并按物理定律演化，物理一致、可解释、能精确控制机器人，但软组织力学难以测量，器械-组织交互难以实时精确模拟。潜空间世界模型（如 JEPA）在特征空间预测演化，能捕捉全局结构和动力学，但往往缺少显式空间约束来保住小结构。视频世界模型把状态留成隐式的，直接生成未来帧，视觉保真度高，但可控性差。

为了提升可控性，手术视频模型开始引入部分场景状态作为动作和视频之间的中间表示，比如器械轨迹、骨架或机器人几何。但这些状态要么由外部提供，要么在生成视频前预测，而且常常依赖临床记录里没有的先验，比如机器人模型或相机标定。另一些方法把状态和视频联合预测，但论文指出单流模型把两种很不同的信号塞进一个表示，级联模型在一个窗口内信息单向流动，状态误差会传播到视频。

**前作路线及其局限**

- 物理模拟器/数字孪生：显式状态、物理一致，但软组织力学难测、实时精确交互难模拟
- 潜空间世界模型（JEPA 等）：特征空间预测、捕捉全局动力学，但缺少显式空间约束保住小结构
- 视频世界模型：直接生成帧、视觉保真高，但状态隐式、可控性差
- 状态条件视频模型（外部提供或先预测状态）：可控性提升，但常依赖机器人模型或相机标定等临床缺失先验
- 单流联合建模：状态和视频一个网络，迫使两种不同信号共享表示
- 级联建模：先预测状态再生成视频，窗口内信息单向流动，状态误差传播到视频

> **缺口一句话**
>
> 现有手术世界模型要么把状态留成隐式、要么只保留部分状态、要么让状态和视频单向耦合，缺少一个既能显式预测状态、又能让状态与生成视频在连续窗口间共同演化并保持一致的设计。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的改动逻辑是：既然“预测场景怎么变”和“生成场景长什么样”对模型提出不同要求，就把联合分布因式分解成状态转移模型和条件观察模型。状态世界模型在给定当前状态和动作下回归未来状态，减少采样变异性；视频世界模型在预测状态条件下采样逼真帧。这个思路受感知-失真权衡启发：状态按失真评判，平方误差下条件均值最优，采样会额外引入后验方差；帧按真实感评判，需要采样。

为什么改这个环节而不是别处？论文用实验回答了这个问题。它先排除了“只是模型容量变大”的解释：保留双流但去掉状态，TCD 和 PSNR 与基线几乎一样（30.0 对 29.7 px，17.66 对 17.67 dB）。又把状态作为辅助输出头或额外视频通道塞进单流，TCD 反而从 30.7 升到 34.0 px。只有把掩码和深度放在独立流里预测，TCD 才从 29.7 降到 22.0 px。所以增益来自“把动力学和外观分开建模”，而不是容量或“有状态预测”本身。

> **改动逻辑**
>
> 把状态预测从视频生成里拆出来，并且在一个窗口内先回归状态、固定住再生成视频，跨窗口再用生成帧反馈更新状态。这样既避免了采样方差进入状态，又防止部分去噪的帧改写状态，同时让状态和视频在窗口间共同演化。

> **借力点、代价与适用边界**
>
> 借力点：冻结的 V-JEPA 2.1 编码器提供隐特征，Wan2.2-TI2V-5B 视频骨干提供生成能力，混合专家式的双流联合注意力让两个流交换特征。代价：状态流有 3.8B 参数，总模型 9.3B；需要训练自己的 rollout 来缓解暴露偏差；跨机器人需要拟合动作映射。适用边界：论文自述该方案可能适用于“动作在很大程度上决定转移但不决定外观”的场景；评估只覆盖 7.2 秒和一个临床机器人。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

SurgDuo 由两个世界模型组成：一个状态流回归器械掩码、场景深度和学习到的时空特征，一个视频流在这个混合状态条件下生成帧。两个流在每个 Transformer 块交换特征，并在窗口之间传递最终潜表示。下面按输入到输出拆开讲。

*输入与输出（据 §III-A、§III-C、§III-E）*

| 项目 | 内容 |
| --- | --- |
| 输入 | 初始帧 $\mathbf{I}_{0}$；动作序列 $\mathbf{a}_{k}\in\mathbb{R}^{12\times 28}$（每窗 12 帧） |
| 状态输出 | $\hat{\mathbf{s}}_{k}$：器械掩码 $\mathbf{M}$、场景深度 $\mathbf{D}$、JEPA 隐特征 $\boldsymbol{\Phi}$，对齐到 $T=3$、$(h,w)=(18,32)$ 的潜网格，共 160 通道 |
| 视频输出 | $\hat{\mathbf{V}}_{k}$：6 个窗口共 7.2 秒，$288{\times}512$，每窗 50 步去噪 |
| 训练数据 | 临床记录的动作和视频；不需要 3D 机器人模型、相机标定或人工状态标注 |

**从输入到输出的操作步骤**

1. **构造混合状态**：用分割器得到器械掩码并按控制手分配类别，用深度估计得到场景深度并把器械像素填成最近背景深度，用冻结的 V-JEPA 2.1 编码器取第 40 块最后一对帧的 token，标准化后投影到 64 个主成分。三者沿通道拼接成状态 $\mathbf{s}$。
2. **窗口内先回归状态**：每个窗口从高斯视频噪声和空白目标状态开始。第 0 步的同一次前向同时给出状态估计 $\hat{\mathbf{s}}_{k}$ 和视频速度的第一个更新。状态没有独立噪声轨迹，但可通过联合注意力依赖视频种子。
3. **固定状态条件生成视频**：第 0 步之后，目标状态输入固定为 $\hat{\mathbf{s}}_{k}$，进行 50 步 Euler 更新。中间特征仍通过门控联合注意力交互，但部分去噪的帧不能改写 $\hat{\mathbf{s}}_{k}$。
4. **跨窗口反馈**：每个窗口结束后，取视频潜表示和状态潜表示的最后一个时间步作为下一窗口的上下文。下一窗口的状态预测可以使用上一窗口生成帧中的视觉变化，而不需要额外记录帧。
5. **训练时混合监督与 rollout**：每个样本以 0.5 概率选择：要么空白状态输入并回归真值状态，要么提供真值状态并关闭直接状态监督。另有一半样本用模型自己的状态 rollout 训练转移，并暂时禁用状态流对视频特征的访问，让状态转移学会依赖动作。

**公式**

```text
$p_{\omega,\theta}(\mathbf{V}_{1:N},\mathbf{s}_{1:N}\mid\mathbf{I}_{0},\mathbf{a}_{1:N})=\prod_{k=1}^{N}p_{\omega}(\mathbf{s}_{k}\mid\mathbf{c}_{k},\mathbf{a}_{k})\,p_{\theta}(\mathbf{V}_{k}\mid\mathbf{c}_{k},\mathbf{a}_{k},\mathbf{s}_{k})$
```

**白话：**白话解释：整个视频和状态序列的联合分布被拆成两项乘积。第一项 $p_{\omega}$ 是状态世界模型，给定窗口 $k$ 开始时的上下文 $\mathbf{c}_{k}$ 和动作 $\mathbf{a}_{k}$，预测状态 $\mathbf{s}_{k}$；第二项 $p_{\theta}$ 是视频世界模型，在同样的上下文、动作和预测状态条件下生成视频 $\mathbf{V}_{k}$。因为 $\mathbf{s}_{k}$ 只捕捉物理状态的一部分，视频模型还直接接收 $\mathbf{c}_{k}$ 和 $\mathbf{a}_{k}$，以保留前一帧的外观线索和动作时序。

**公式**

```text
$\mathbb{E}_{\hat{\mathbf{s}}\sim q}\|\hat{\mathbf{s}}-\mathbf{s}^{\star}\|_{2}^{2}=\|\bar{\mathbf{s}}-\mathbf{s}^{\star}\|_{2}^{2}+\operatorname{tr}(\boldsymbol{\Sigma})$
```

**白话：**白话解释：如果状态是从一个预测分布 $q$（均值 $\bar{\mathbf{s}}$、协方差 $\boldsymbol{\Sigma}$）里随机采样，那么相对真值 $\mathbf{s}^{\star}$ 的期望平方误差等于均值预测的误差加上协方差矩阵的迹。随机采样比直接用均值多出一项 $\operatorname{tr}(\boldsymbol{\Sigma})$。这就是为什么状态用确定性回归而不是采样：回归一次给出点估计，避免采样方差。

> **贯穿例子：一个 7.2 秒的抓取牵拉片段**
>
> 假设输入是一帧内窥镜画面，接下来 7.2 秒医生右手夹住组织并向右牵拉。模型把记录切成 6 个 1.2 秒窗口。窗口 1：从初始帧和空白状态开始，第 0 步同时回归出器械掩码、深度和 JEPA 隐特征，并给出视频速度；随后 49 步固定这个状态生成 12 帧。窗口 2：上下文换成窗口 1 生成帧和状态的最后一个潜时间步，状态流看到上一窗口生成画面里组织被牵拉后的视觉变化，再结合动作预测新状态。如此滚动 6 个窗口。如果医生在窗口 3 停止右手平移，状态流通过动作输入和视频反馈预测器械不再移动，视频流跟随状态生成静止的器械；论文的干预实验正是这样检验动作响应和状态可控性的。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：在 Versius-500 临床记录上训练和测试。视频骨干在 27,142 个片段（448 小时）上预训练，SurgDuo 和基线随后在相同的 1,914 个片段（31 小时）上训练，排除所有测试手术。临床测试集是 64 个 7.2 秒片段，来自 30 台手术，覆盖前列腺切除、子宫切除、腹股沟疝修补和胆囊切除。对比方法包括三个公开手术世界模型（CHSS、Cosmos3-H-Nano、Cosmos3-H-Dreams）、两个通用机器人世界模型（Ctrl-World、IRASim，在 Versius 上重训）以及共享同一视频骨干的 Wan2.2 基线。结果取四个采样种子的均值，置信区间来自对 30 台手术的 10,000 次 bootstrap。

*表 Ia 临床测试集主结果（据材料 TABLE I(a)，部分列）*

| 模型 | GATC ↑ | TCD ↓ | AJ_tissue ↑ | LPIPS ↓ | PSNR ↑ |
| --- | --- | --- | --- | --- | --- |
| CHSS | 0.462 ±.009 | 31.9 ±4.8 | 34.9 ±1.6 | 0.272 ±.004 | 17.31 ±0.19 |
| Cosmos3-H-Nano | 0.483 ±.037 | 27.9 ±3.1 | 33.8 ±2.6 | 0.286 ±.012 | 17.11 ±0.28 |
| Cosmos3-H-Dreams | 0.463 ±.005 | 25.3 ±3.8 | 38.5 ±0.2 | 0.270 ±.003 | 17.78 ±0.09 |
| Wan2.2 baseline | 0.480 ±.008 | 29.7 ±1.2 | 34.1 ±0.9 | 0.271 ±.002 | 17.67 ±0.06 |
| SurgDuo (one-way) | 0.510 ±.004 | 22.2 ±1.4 | 40.0 ±0.4 | 0.254 ±.001 | 18.22 ±0.05 |
| SurgDuo (Ours) | 0.546 ±.003 | 18.8 ±2.2 | 42.7 ±0.3 | 0.236 ±.001 | 18.49 ±0.02 |

数字解读：SurgDuo 在九项指标上全部最好。相对同骨干基线，GATC 从 0.480 升到 0.546（+14%），组织 AJ 从 34.1 升到 42.7（+25%），LPIPS 从 0.271 降到 0.236（-13%），TCD 中位数从 29.7 降到 18.8 px（-37%），PSNR 提升 0.82 dB。相对公开手术模型，它超过了 Cosmos3-H-Nano 的最高 GATC（0.483）和 Cosmos3-H-Dreams 的最高组织 AJ（38.5）与最低 LPIPS（0.270）。组织位置精度从 61% 升到 73%，公开模型最高 66%。在 21 个抓取牵拉事件上，被牵拉组织的位移误差从 13.9 降到 11.6 px。

> **读数字前先看条件**
>
> 这些数字是在 Versius-500 临床测试集、7.2 秒、$288{\times}512$、四个采样种子下得到的。测试集划分按手术而非按片段，附录 B 说明 27,142 个骨干预训练片段中有 206 个来自 30 台测试手术中的两台；在其余 28 台手术的 60 个片段上，SurgDuo 仍在九项指标上领先三个公开手术模型。公开模型使用各自官方发布的输入和采样器，Cosmos3-H-Nano 不接收电刀按钮和内窥镜控制，Cosmos3-H-Dreams 的胆囊切除微调划分不公开。跨平台结果需要动作映射，且只评估了 7.2 秒。

> **证据：**[证据 S1] [证据 S2] 支持主结果：SurgDuo 在临床测试集九项指标上最好，相对同骨干基线 GATC +14%、组织 AJ +25%、LPIPS -13%。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **架构解耦：单流 vs 双流** ｜ 状态：已报告
  - 设置：在缩短训练日程下比较：无状态、状态作为辅助输出头、状态作为额外视频通道、状态放独立流
  - 结果：无状态 TCD 30.7 px；辅助输出 34.0 px；额外通道 34.0 px；独立流 22.0 px
  - 判断：增益来自把动力学和外观分开建模，不是容量或状态预测本身
- **确定性回归 vs 随机采样状态** ｜ 状态：已报告
  - 设置：掩码和深度作为状态，比较回归/采样、固定/每步更新四种组合
  - 结果：固定初始估计时回归 TCD 22.0 px、PSNR 18.34 dB 最好；每步更新时回归（28.3 px）差于采样（27.2 px）；采样方差占首窗掩码平方误差 0.477 中的 0.159
  - 判断：回归一次并固定状态最优；回归的好处依赖先固定状态
- **显式状态 vs 隐状态 vs 混合状态** ｜ 状态：已报告
  - 设置：在 rollout 训练前比较仅掩码+深度、仅隐特征、两者结合
  - 结果：仅显式 TCD 22.0 px、组织 AJ 40.8；仅隐式 TCD 23.1 px、AJ 43.0；混合 TCD 19.0 px、AJ 43.1；加显式后器械丢失率从 18.9% 降到 14.9%
  - 判断：显式几何保住器械，隐特征支持组织运动，两者互补
- **隐状态编码器选择** ｜ 状态：已报告
  - 设置：V-JEPA 2.1 vs 手术视频预训练的 OmniRAS，相同日程重训
  - 结果：V-JEPA 2.1 GATC 0.553、AJ 43.8、LPIPS 0.233；OmniRAS GATC 0.546、AJ 43.6、LPIPS 0.235
  - 判断：隐状态的好处不依赖编码器的手术预训练
- **视觉反馈方向** ｜ 状态：已报告
  - 设置：无视频输入、仅初始帧、每窗口反馈三种设置，权重固定
  - 结果：TCD 从 22.4 降到 20.0 再到 18.8 px；状态与视频器械 IoU 在最后窗口为 0.71，仅初始帧 0.47，单向变体 0.48
  - 判断：跨窗口视觉反馈让状态和视频保持一致
- **rollout 训练** ｜ 状态：已报告
  - 设置：有/无 rollout 训练，在无视频输入下测试动作响应
  - 结果：无 rollout 时 MRR 0.37（随机水平），错误动作不提高误差；有 rollout 时 MRR 0.92，停一只手时误差几乎只在该手器械上升
  - 判断：rollout 训练让状态转移本身依赖动作，而不只是通过视频特征
- **状态充分性：替换为真值状态** ｜ 状态：已报告
  - 设置：固定权重，把预测状态的分量替换为记录提取的真值
  - 结果：TCD 从 29.4（无状态）降到 18.8（预测状态）、5.6（真值几何+预测隐特征）、3.9（完整真值）；GATC 从 0.546 升到 0.673（真值几何）；组织位置精度从 61% 升到 94%（加真值隐特征）
  - 判断：大部分视频误差来自状态，状态是瓶颈
- **跨平台泛化** ｜ 状态：已报告
  - 设置：四个外部数据集（CRCD、NephFat、Óbuda、TUD），不额外训练
  - 结果：平均 GATC 从 0.310 升到 0.413，PSNR_r 从 16.99 升到 18.57 dB，LPIPS 从 0.367 降到 0.275，组织 AJ 从 19.4 升到 37.3
  - 判断：状态带来的增益在动作对齐后跨机器人保留
- **物理引擎掩码接口** ｜ 状态：已报告
  - 设置：GPT 和 Claude 各写一个物理引擎，引擎提供器械掩码，SurgDuo 预测深度和隐状态并生成视频
  - 结果：相对引擎自身渲染，GPT 引擎 TCD 从 24.0 降到 20.7 px，Claude 引擎从 31.1 降到 19.4 px；PSNR 分别提升 0.65 dB 和 0.26 dB
  - 判断：状态可作为接口，让模拟器进展进入生成视频
- **训练时始终提供干净状态（χ=0）** ｜ 状态：已报告
  - 设置：训练中视频模型从不接收干净状态
  - 结果：PSNR 17.68 dB、GATC 0.481，与基线 17.67 dB、0.480 几乎一样，远低于完整训练的 18.34 dB、0.522
  - 判断：视频模型需要学会利用状态条件，否则状态不再改善视频
- **动作通道消融（电刀按钮、内窥镜控制）** ｜ 状态：未报告
  - 设置：材料未提供单独去掉这些通道的消融实验
  - 结果：材料未报告
  - 判断：无法判断这些通道的单独贡献
- **损失权重 λ_e、λ_h、λ_roll 的敏感性** ｜ 状态：未报告
  - 设置：材料只给出取值（均为 1），未提供扫描实验
  - 结果：材料未报告
  - 判断：无法判断权重选择的敏感性

分析：这些消融共同支撑论文的核心论证。第一，架构解耦的对照排除了容量解释，说明“分开建模”本身是关键。第二，回归与采样的对照验证了公式 (6) 的预测：采样方差确实占首窗掩码平方误差的三分之一，而回归一次并固定状态同时取得最低 TCD 和最高 PSNR。第三，状态充分性实验把视频误差追溯到状态：给定真值状态，同一视频模型能把器械和组织放得很准，而更大的公开模型做不到，所以瓶颈在状态及其转移。第四，rollout 训练的作用在无视频输入时最明显：没有它，状态转移对动作的响应降到随机水平；有了它，状态流自己就能从动作预测转移。第五，跨平台和物理引擎接口实验说明状态表示的可迁移性和可干预性。

**论文自述局限（§V Limitations）**

- 转移的不确定性：条件均值最小化平方误差，但当一个动作有多个可能后果时，它会对这些后果取平均
- 持续性：上下文是马尔可夫的，只保留最后一帧和最后一个状态，状态不包含接触、力或抓取是否保持
- 因果可识别性：记录中每个状态只对应一个动作，所以对改变的动作或掩码，只能测量视频跟随变化的程度，不能验证组织是否真的会这样响应
- 评估覆盖有限：只覆盖 7.2 秒和一个临床机器人，其他机器人需要拟合动作映射

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 把场景动力学与视觉外观解耦，用确定性状态回归加条件视频采样，能同时提升器械定位、组织跟踪和视觉保真度
- 混合状态（显式器械掩码和深度 + 隐式 JEPA 特征）互补：显式几何保住器械，隐特征支持组织运动
- 双向耦合让状态和视频在连续窗口间共同演化并保持一致；rollout 训练让状态转移本身依赖动作
- 在临床测试集九项指标上超过三个公开手术世界模型；跨四个外部数据集零样本提升组织跟踪
- 状态可作为接口：支持可控生成，也能接收外部物理引擎的器械掩码而不需重训

**结论成立的条件**

- 评估在 Versius-500 临床测试集、7.2 秒、$288{\times}512$、四个采样种子下进行
- 跨平台结果需要先用未评估片段拟合动作的时间偏移和旋转映射
- 公开模型使用各自官方输入和采样器，部分模型不接收全部动作通道
- 状态充分性结论依赖真值状态由冻结的分割、深度和 JEPA 网络提取
- 物理引擎接口实验的引擎参数在训练记录上拟合后冻结

**仍不确定或未覆盖的部分**

- 一个动作有多个可能后果时的多模态不确定性，论文用条件均值会平均掉
- 接触、力、抓取是否保持、电刀效果、切口是否保持开放等语义状态未纳入
- 改变动作或掩码后的组织响应是否真实，记录数据无法验证因果
- 超过 7.2 秒的长时程和整个手术流程未评估
- 动作通道（电刀按钮、内窥镜控制）和损失权重的单独消融未报告
- 其他机器人上的动作映射需要拟合，映射误差的影响未单独量化

> **带走一句话**
>
> 手术世界模型的瓶颈不在生成规模，而在状态是否足够、状态转移是否准确依赖动作；把状态回归和视频采样解耦、再让两者双向耦合，是朝忠实手术模拟迈出的一步，但多模态后果、长时程和因果验证仍是开放问题。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §IV-C 第 1 段 — “SurgDuo achieves the best performance across all nine metrics on the clinical test set (Tab. Ia).” 支持：SurgDuo 在临床测试集九项指标上全部最好
- **[S2]** §IV-C 第 1 段 — “Compared with the baseline, it improves GATC by 14%, from 0.480 to 0.546, and tissue AJ by 25%, from 34.1 to 42.7, and lowers LPIPS by 13%, from 0.271 to 0.236.” 支持：相对同骨干基线，GATC +14%、组织 AJ +25%、LPIPS -13%
- **[S3]** §IV-D 第 1 段 — “The improvement thus comes from modeling the dynamics separately from the appearance, not from additional capacity or from state prediction as such.” 支持：增益来自动力学与外观分开建模，而非容量或状态预测本身
- **[S4]** §IV-D 第 2 段 — “Regression in a single pass, then kept fixed, achieves both the lowest TCD and the highest PSNR (18.34 dB).” 支持：回归一次并固定状态同时取得最低 TCD 和最高 PSNR
- **[S5]** §IV-E 第 1 段 — “Combining both further reduces the TCD to 19.0 px while maintaining a tissue AJ of 43.1.” 支持：显式几何与隐特征互补，混合状态 TCD 19.0 px、组织 AJ 43.1
- **[S6]** §IV-E 第 3 段 — “GATC increases from 0.546 to 0.673 with ground-truth geometry.” 支持：给定真值几何，GATC 从 0.546 升到 0.673，说明大部分视频误差来自状态
- **[S7]** §IV-F 第 1 段 — “SurgDuo reduces the TCD from 22.2 to 18.8 px, improves GATC from 0.510 to 0.546 and increases tissue AJ from 40.0 to 42.7” 支持：双向耦合相对单向变体降低 TCD、提升 GATC 和组织 AJ
- **[S8]** §IV-F 第 2 段 — “The instrument IoU between the predicted state and the generated video remains within 0.70 to 0.75 across all six windows and is 0.71 in the last one.” 支持：状态与生成视频的器械 IoU 在六个窗口保持 0.70–0.75，最后窗口 0.71
- **[S9]** §IV-G 第 2 段 — “With rollout training, the MRR remains at 0.92, and when one hand is stopped, the error rises almost only on the instrument of that hand.” 支持：rollout 训练让状态转移本身依赖动作，MRR 0.92
- **[S10]** §IV-H 第 1 段 — “Averaged over the four out-of-domain datasets, SurgDuo raises GATC from 0.310 to 0.413 and PSNR ${}_{\mathrm{r}}$ from 16.99 to 18.57 dB and lowers LPIPS from 0.367 to 0.275 relative to the baseline” 支持：跨四个外部数据集零样本提升 GATC、PSNR_r、LPIPS
- **[S11]** §V Limitations 第 1 段 — “The first is the uncertainty of the transition: the conditional mean minimizes the squared error of the state, but where one action has several possible outcomes, it averages over them.” 支持：论文自述局限：转移不确定性被条件均值平均掉
- **[S12]** §V Limitations 第 1 段 — “The second is persistence: the context is Markovian, holding only the last frame and the last state, and the state does not include contact, force or whether a grasp holds.” 支持：论文自述局限：上下文马尔可夫，状态不含接触、力或抓取保持
- **[S13]** §V Limitations 第 1 段 — “The third is causal identifiability: recordings show one action for each state, so for altered actions or masks we measure how closely the video follows the change, not whether the tissue would respond in this way.” 支持：论文自述局限：因果可识别性不足，无法验证组织是否真会这样响应
- **[S14]** §IV-G 第 3 段 — “Compared with the engines’ own renderings, SurgDuo reduces the TCD from 24.0 to 20.7 px for GPT and from 31.1 to 19.4 px for Claude” 支持：物理引擎提供掩码时，SurgDuo 生成视频的 TCD 低于引擎自身渲染
- **[S15]** §IV-E 第 2 段 — “Adding explicit geometry to the hidden state reduces the miss rate of the instruments from 18.9% to 14.9% and improves the instrument IoU from 0.500 to 0.521” 支持：显式几何降低器械丢失率、提升器械 IoU

**论文自述局限**

- 转移的不确定性：条件均值最小化平方误差，但当一个动作有多个可能后果时，它会对这些后果取平均（§V Limitations）
- 持续性：上下文是马尔可夫的，只保留最后一帧和最后一个状态，状态不包含接触、力或抓取是否保持（§V Limitations）
- 因果可识别性：记录中每个状态只对应一个动作，对改变的动作或掩码只能测量视频跟随变化的程度，不能验证组织是否真的会这样响应（§V Limitations）
- 评估覆盖有限：只覆盖 7.2 秒和一个临床机器人，其他机器人需要拟合动作映射（§V Limitations）

**建议后续验证**

- 在多个动作对应同一初始状态的反事实数据（体模或离体组织）上验证状态转移的多模态后果，检验条件均值是否平均掉不同结果
- 把接触、力、抓取是否保持、电刀效果、切口是否保持开放等语义状态纳入状态表示，并在长时程（超过 7.2 秒、整个手术流程）上评估
- 在更多机器人平台和更多手术类型上验证跨平台泛化，并单独量化动作映射拟合误差的影响
- 补充动作通道（电刀按钮、内窥镜控制）和损失权重（λ_e、λ_h、λ_roll）的单独消融实验
- 在独立于训练和测试的手术上做前瞻性验证，检查状态预测误差与视频误差的因果关系是否在分布外仍成立


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48626/fig-01.png)

*图 1：Fig. 1: Pairing a state world model and a video world model. (a) Physics simulators [ 12 , 13 ] and digital twins [ 14 ] (scene rendered with SurRoL ). (b) Latent world models [ 17 , 18 ] . (c) Video world models [ 20 , 21 , 22 ] . (d) State-conditioned video models, with the state supplied [ 23 , 9 , 24 , 25 ] or predicted [ 26 , 27 ] . (e) Ours predicts an explicit state (illustrated in 3D) and a hidden state, and generates the video from them. (f) Ground-truth anchored tool consistency (GATC), average Jaccard (AJ) of tracked tissue points, and perceptual error (LPIPS); axes start at the printed values. (g) The clip of (e). Dashed: ground-truth outlines of the two controlled instruments; from 4.2 s on, boxes mark them as in place (green) or displaced (yellow). CHSS : Cosmos-H-Surgical-Simulator . ｜ 出处：https://arxiv.org/html/2612.48626v1/fig1_teaser.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48626/fig-02.png)

*图 2：Fig. 2: Overview: one world model predicts the state, the other generates the video. (a) The state and video world models exchange features in every block. The actions comprise the hand controllers, jaws, electrosurgery buttons and endoscope (orange: left hand, teal: right). (b) In each window, the state is predicted once and held fixed during video generation. (c) Each state token corresponds to the video token at the same position. (d) In each paired block, joint attention connects the two streams, and the gate $\mathbf{g}$ controls how much state information enters the video (KV: keys and values; FFN: feed-forward network). (e) Training combines two tasks: regressing the state (left) and generating the video from the ground-truth state (right). Stacked cards: state rollouts, in which the model continues from its own predictions. ｜ 出处：https://arxiv.org/html/2612.48626v1/fig2_overview.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48626/fig-03.png)

*图 3：Fig. 4: The tissue is more accurate with Ours. (a) Case study. Tissue within 8 px of the ground truth on average keeps its colors; displaced tissue is gray. White lines: paths of the tracked points. (b) All clips. Accuracy: share of points within 8 px of the ground truth; ADE: mean distance from it. ｜ 出处：https://arxiv.org/html/2612.48626v1/fig4_tissue.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48626/fig-04.png)

*图 4：Fig. 5: Regressing the state once and keeping it fixed yields the most accurate video. Median TCD (right is better) and PSNR of the four options of Sec. IV-D . Large markers: means over seeds; small dots: single seeds; arrows: from updating to fixing the state, and on to Ours. Frames: case study; dashed: ground-truth instrument. ｜ 出处：https://arxiv.org/html/2612.48626v1/fig5_state_variants.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48626/fig-05.png)

*图 5：Fig. 7: The state follows the actions, and the generated video follows the state. (a) Rollouts from the same initial frame and noise under three action sequences; lines: paths of the hands (left) and of the instrument tips (right). (b) Videos generated from the ground-truth masks, from the same masks after an intervention, from the state of another clip or without a state (w/o). Darker: better. Dashed: ground truth; colored outlines: masks of the state; thin and dotted outlines: initial positions. Complete results: App. . ｜ 出处：https://arxiv.org/html/2612.48626v1/fig7_control.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48626/fig-06.png)

*图 6：Fig. 8: A physics engine provides the instrument masks, and Ours generates the video. (a) The engine, here the one coded by Claude, simulates and renders the scene (RCM: remote center of motion). (b) Ours takes only the instrument masks from the engine, predicts the rest of the state and generates the video. ｜ 出处：https://arxiv.org/html/2612.48626v1/fig8_physics_engine.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
