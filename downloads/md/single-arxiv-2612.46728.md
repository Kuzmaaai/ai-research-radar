# Interpretable and Efficient Equivariant State Representations for Locomotion Policies

> 单篇精读 · SINGLE

**核心主张：**用固定等变随机傅里叶特征与闭式Koopman近似，为足式机器人RL提供可解释、省样本的对称状态表示。

- 作者：Evelyn D'Elia、Luc Brogat-Motte、Edoardo Caldarelli、Giulio Turrisi、Claudio Semini、Lorenzo Rosasco
- 机构：未注明
- 发布时间：2026-12-29
- 来源：arXiv preprint · cs.RO
- 方向：VLA
- 任务：VLA · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.46728v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

足式机器人运动控制长期面临一个两难：基于模型的方法需要精确动力学模型，但完整模型手工设计成本高、计算重；简化模型（如质心或质心动力学）虽然可用，却牺牲了物理保真度。无模型强化学习（RL）绕开了建模问题，但论文指出它依赖特权评论家观测或运动先验等额外策略，带来计算开销，并且需要大量数据、对任务变化泛化差、可能次优。

一个自然的补救是把模型先验重新引入RL：用Koopman算子学习为非线性系统找一个全局线性表示，再把该表示作为特权信息喂给策略。但现有Koopman-RL工作要么只在小规模仿真基准上验证，要么用数据增强或自编码器在线学习，计算昂贵。与此同时，机器人本身具有形态对称性（如矢状面左右反射），把对称性作为约束嵌入网络可以缩小搜索空间而不增加数据量。这篇论文值得读的地方在于：它试图同时利用“Koopman线性结构”和“形态对称性”这两个先验，并且用固定随机特征加闭式回归替代昂贵的自编码器训练，从而在保持可解释性的同时降低训练成本。

论文还给出了有限样本理论，说明等变性如何通过降低“等变容量”来改善Koopman估计的样本效率。这使该工作不只是工程拼装，而是把“对称性带来数据效率”这一直觉在受控Koopman估计的设定下形式化。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于“基于模型先验的强化学习”与“几何/对称性先验”交叉的机器人控制研究线，具体落在足式机器人运动策略学习（locomotion policies）上。它不提出新的RL算法，而是在PPO actor-critic框架内，改变状态表示和网络约束：用等变Koopman模型预测作为评论家的特权观测，并强制actor等变、critic不变。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 机器人状态向量 $x$（如投影重力、期望速度、关节位置/速度、上一动作、相位时钟等，维度随任务为43/47/60）与动作 $u$（期望关节位置 $q^{\text{des}}\in\mathbb{R}^{12}$） |
| 输出 | 策略 $\pi_\theta(u\|x)$ 输出动作；评论家 $V_\xi(x,\hat{z}^{+})$ 输出价值估计；Koopman模型输出提升状态的一步预测 $\hat{z}^{+}$ |
| 成功标准 | 训练回报收敛到阈值、达到阈值所需迭代数、推理时对称任务成功率（SR）与对称指数（SI）、真实机器人部署完成地形穿越 |

实验覆盖两个四足机器人（Xiaomi CyberDog 2 与 Unitree Go2）和四个任务：stand dance、walk slope、push door（CyberDog 2，双足站立/行走类）以及 motor failure（Go2，一条或多条腿失效下走崎岖地形）。其中 motor failure 任务在真实 Go2 上部署。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在几个相互纠缠的地方。第一，无模型RL本身数据效率低、泛化差，而常见的补救（特权观测、运动先验）增加计算开销。第二，把Koopman模型引入RL的已有工作（如把Koopman预测嵌入价值函数、作为世界模型、或在提升空间直接学策略）只在低维仿真基准上验证，没有在足式机器人这种复杂非线性系统上验证。第三，把对称性与Koopman结合的工作要么用群变换状态做数据增强（增加训练时间），要么在线学习等变Koopman自编码器（编码器/解码器与Koopman模型都要持续更新，计算昂贵）。第四，理论上，等变对Koopman估计样本复杂度的有限样本影响此前没有被刻画：已有结果分别覆盖标量不变KRR、等变线性回归、不变随机特征等，但缺少输出空间带非平凡群作用的Hilbert值KRR的有限样本理论。

**前作/既有路线及其局限**

- 基于模型的控制（完整模型/简化质心模型）：完整模型手工设计重、计算大；简化模型牺牲物理保真度。
- 无模型RL + 特权观测/运动先验：有效但增加计算开销，且数据需求大、泛化有限。
- 对称性数据增强：增加训练时间。
- 对称性架构约束（如PPOeqic）：不增加数据但限制策略搜索空间；单独使用未必带来Koopman式的状态预测信息。
- Koopman-RL（嵌入价值函数/世界模型/提升空间学策略）：仅在低维仿真基准验证，未在足式机器人上验证。
- 等变Koopman + 数据增强或等变Koopman自编码器（如SKooP）：计算昂贵，自编码器需持续训练。
- 理论侧：等变对Koopman估计的有限样本影响未被刻画，现有Hilbert值KRR结果不直接适用于输出空间非平凡群作用。

> **缺口一句话**
>
> 缺少一种既计算轻量、又能把形态对称性同时注入Koopman状态表示和RL策略、并在足式机器人上验证其数据效率与可解释性的方法，以及相应的有限样本理论。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“状态表示与先验注入方式”这个环节，而不是改RL算法本身。理由有三：其一，Koopman算子的线性结构使等变性可以写成对矩阵的约束，因此对称性先验可以同时作用于Koopman估计和策略网络，而不必改动PPO的优化流程；其二，Koopman预测作为评论家的特权观测，只在训练时使用，部署时不需要，因此不会增加推理负担；其三，用固定随机傅里叶特征（RFF）替代可训练编码器，把“提升函数”从需要持续更新的网络变成一次采样后固定的映射，从而省掉自编码器的训练成本。

> **改动逻辑**
>
> 把“对称性”和“Koopman线性预测”都放在表示层：RFF提升函数按构造等变（只需评估一次），Koopman算子通过群平均投影到等变子空间，actor等变、critic不变，Koopman预测作为特权观测喂给critic。这样既借了Koopman的线性结构来施加对称约束，又借了RFF的固定性来避免在线训练编码器。

> **借力点、代价与适用边界**
>
> 借力点：Koopman线性结构让等变成为矩阵约束；RFF固定提升函数省去编码器训练；EDMD闭式解避免梯度训练；群平均后处理比直接在等变子空间做EDMD更便宜。代价：RFF是固定特征，表达能力受特征数和带宽影响；单步Koopman预测；理论分析假设i.i.d.转移样本，而RL实际是轨迹数据。适用边界：依赖系统具有已知形态对称性（本文为矢状面反射 $\mathbb{C}_2$）；对称性先验需要正确的群表示；方法在actor-critic框架内通用，但实验限于四足机器人任务。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

eRFFKooP 的整体流程是：在PPO训练循环中，用当前策略收集的转移数据在线更新一个等变Koopman模型；该模型对“当前状态+策略均值动作”给出一提升状态的一步预测 $\hat{z}^{+}$，作为评论家的特权输入；同时actor被约束为等变、critic被约束为不变。下面按输入输出、步骤、公式和贯穿例子展开。

*方法输入与输出*

| 环节 | 输入 | 输出 |
| --- | --- | --- |
| RFF提升 | 状态 $x\in\mathbb{R}^{d}$ | 提升特征 $\psi_{\text{eq}}(x)\in\mathbb{R}^{m}$ |
| Koopman预测 | 提升状态 $\psi_{\text{eq}}(x)$ 与动作 $u$ | 一步提升状态预测 $\hat{z}^{+}=\widehat{\mathcal{K}}_{\text{eq}}\phi(x,u)$ |
| Actor | 状态 $x$ | 动作分布 $\pi_\theta(u\|x)$（等变） |
| Critic | 状态 $x$ 与 $\hat{z}^{+}$ | 价值 $V_\xi(x,\hat{z}^{+})$（不变） |

**操作步骤**

1. **构造等变RFF提升函数**：将提升空间设计为包含 $m/|\mathbb{G}|$ 份正则表示，使 $\rho_{\mathcal{H}}(g)$ 为置换矩阵；从等变基采样频率 $\omega$ 使 $\omega^{\top}\rho_{\mathcal{X}}(g)=\rho_{\mathcal{H}}(g)\omega^{\top}$；每个正则场分配一个共享偏置 $\tilde{b}_j\sim\mathcal{U}[0,2\pi]$，偏置向量 $b=\tilde{b}\otimes\mathbf{1}_{|\mathbb{G}|}$ 群不变。这样 $\psi_{\text{eq}}$ 按构造等变，每个输入只需评估一次。
2. **在线EDMD估计Koopman算子**：用初始策略的rollout初始化Gram矩阵 $G_X,G_{XY}$；每个训练迭代用当前on-policy批次的非终止转移构造 $\Phi_{X,i},\Psi_{Y,i}$，增量更新 $G_X\leftarrow G_X+\Phi_{X,i}\Phi_{X,i}^{\top}$、$G_{XY}\leftarrow G_{XY}+\Psi_{Y,i}\Phi_{X,i}^{\top}$，并令 $\lambda=\mu\lambda_{\max}(G_X)$ 保持正则强度恒定，解 $\widehat{\mathcal{K}}=G_{XY}(G_X+\lambda I)^{-1}$。
3. **群平均投影到等变子空间**：用 $\widehat{\mathcal{K}}_{\text{eq}}=\frac{1}{|\mathbb{G}|}\sum_{g\in\mathbb{G}}\rho_{\mathcal{H}}(g)\widehat{\mathcal{K}}\operatorname{diag}(\rho_{\mathcal{H}}(g),\rho_{\mathcal{U}}(g))^{-1}$ 做后处理群平均，得到等变Koopman算子。
4. **生成特权观测并更新策略**：用策略均值动作计算 $\hat{z}^{+}=\widehat{\mathcal{K}}_{\text{eq}}\phi(x,\mu_\theta(x))$，存入rollout；用 $V_\xi(x,\hat{z}^{+})$ 计算GAE优势，用PPO更新等变actor和不变critic。

**公式**

```text
$\psi_{\text{eq}}(\rho_{\mathcal{X}}(g)x)=\rho_{\mathcal{H}}(g)\psi_{\text{eq}}(x)$
```

**白话：**白话解释：对输入做群变换再提升，等于先提升再对提升空间做对应的群变换。这保证提升函数本身是等变的，因此Koopman预测可以继承等变性，且每个输入只需评估一次RFF。

**公式**

```text
$\widehat{\mathcal{K}}_{\text{eq}}=\frac{1}{|\mathbb{G}|}\sum_{g\in\mathbb{G}}\rho_{\mathcal{H}}(g)\widehat{\mathcal{K}}\operatorname{diag}(\rho_{\mathcal{H}}(g),\rho_{\mathcal{U}}(g))^{-1}$
```

**白话：**白话解释：把无约束的Koopman解在所有群元素上做平均，投影到等变子空间。$\rho_{\mathcal{H}}$ 和 $\rho_{\mathcal{U}}$ 分别是提升状态空间和动作空间的群表示。

> **贯穿例子：push door 任务中的一次预测**
>
> 设当前状态 $x$ 包含基座位置、门的位置与法向量、左右镜像指示 $v_{\text{LR}}$ 等（维度43）。RFF提升函数把 $x$ 映射为 $m$ 维特征 $\psi_{\text{eq}}(x)$；策略给出均值动作 $\mu_\theta(x)$（12维期望关节位置）。把 $[\psi_{\text{eq}}(x);\mu_\theta(x)]$ 送入 $\widehat{\mathcal{K}}_{\text{eq}}$，得到一步提升状态预测 $\hat{z}^{+}$。该预测与 $x$ 一起送入critic计算价值，用于GAE和PPO更新。若把 $x$ 做左右反射，由于 $\psi_{\text{eq}}$ 和 $\widehat{\mathcal{K}}_{\text{eq}}$ 都等变，预测会相应变换，critic价值不变，actor输出动作也相应镜像——这就是零样本迁移到镜像任务的结构性来源。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：四个任务（stand dance、walk slope、push door 在 CyberDog 2；motor failure 在 Go2），使用 RSL-RL 的 PPO 实现，Isaac Gym（A100）与 Isaac Lab（L40S）。每个消融方法5个种子。RFF特征数 $m=3n_x$（等变方法取 $m/|\mathbb{G}|=\text{round}(3n_x/2)$），Koopman初始化用100000条转移。评估指标包括训练回报、达到回报阈值所需迭代数、推理成功率（SR）与对称指数（SI）、以及真实机器人部署的时长/距离/速度/功率/CoT等。

*push door 任务策略等变性定量分析（5 seeds，均值±标准差）*

| 方法 | Right SR ↑ | Left SR ↑ | SI ↓ | OOD Right SR ↑ | OOD Left SR ↑ | OOD SI ↓ |
| --- | --- | --- | --- | --- | --- | --- |
| PPO | 87.86 ± 2.81 | 0.04 ± 0.04 | 199.81 ± 0.20 | 54.61 ± 7.94 | 0.03 ± 0.04 | 199.78 ± 0.21 |
| PPOeqic | 42.07 ± 19.33 | 42.42 ± 19.12 | 1.52 ± 1.49 | 26.82 ± 7.73 | 27.21 ± 7.59 | 3.46 ± 1.49 |
| SKooP | 66.47 ± 6.37 | 65.48 ± 6.46 | 2.88 ± 2.17 | 43.35 ± 3.48 | 42.26 ± 4.24 | 4.21 ± 2.32 |
| RFF | 86.66 ± 1.47 | 0.03 ± 0.02 | 199.85 ± 0.10 | 49.37 ± 5.92 | 0.03 ± 0.02 | 199.74 ± 0.19 |
| RFFKooP | 84.34 ± 4.96 | 0.02 ± 0.01 | 199.91 ± 0.07 | 45.59 ± 4.82 | 0.02 ± 0.01 | 199.84 ± 0.14 |
| eRFF | 83.38 ± 2.53 | 83.23 ± 1.88 | 1.22 ± 0.36 | 50.83 ± 4.67 | 49.59 ± 4.44 | 3.93 ± 2.05 |
| eRFFKooP (Ours) | 85.97 ± 2.44 | 84.04 ± 2.82 | 2.33 ± 1.27 | 47.57 ± 3.62 | 45.62 ± 4.44 | 4.36 ± 2.51 |

数字解读：在训练任务（Right）上，eRFFKooP 的 SR 为 85.97±2.44，与标准 PPO 的 87.86±2.81 和 eRFF 的 83.38±2.53 处于同一水平；但在镜像任务（Left）上，非等变方法 PPO、RFF、RFFKooP 的 SR 几乎为0（0.04、0.03、0.02），而 eRFFKooP 为 84.04±2.82，与 eRFF 的 83.23±1.88 相当，并高于 PPOeqic 的 42.42±19.12 和 SKooP 的 65.48±6.46。对称指数 SI 上，eRFFKooP 为 2.33±1.27，远低于非等变方法的约199.8，与 PPOeqic（1.52）和 SKooP（2.88）同量级。OOD 初始状态下趋势一致：eRFFKooP 的 OOD Left SR 为 45.62±4.44，非等变方法接近0。这说明等变约束是镜像任务零样本迁移的关键，而Koopman预测本身不破坏对称性。

*达到回报阈值所需迭代数（×10^3）与最终回报（CyberDog 2 任务，5 seeds）*

| 任务/方法 | 阈值1 | 阈值2 | 阈值3 | 阈值4 | Final Return ↑ |
| --- | --- | --- | --- | --- | --- |
| stand dance: PPOeqic | 2.25 ± 0.12 (to 5) | 4.98 ± 0.18 (to 10) | 8.69 ± 0.49 (to 15) | 13.41 ± 0.69 (to 17.5) | 20.49 ± 0.46 |
| stand dance: SKooP | 2.65 ± 0.31 | 5.00 ± 0.40 | 9.32 ± 0.57 | 13.13 ± 0.58 | 19.30 ± 1.08 |
| stand dance: eRFFKooP | 1.97 ± 0.22 | 5.15 ± 0.51 | 8.43 ± 0.74 | 12.42 ± 1.35 | 20.45 ± 0.20 |
| walk slope: PPOeqic | 1.72 ± 0.11 (to 5) | 3.80 ± 0.80 (to 10) | 10.42 ± 0.61 (to 12.5) | 15.54 ± 0.95 (to 15) | 16.22 ± 0.38 |
| walk slope: SKooP | 1.52 ± 0.21 | 3.22 ± 0.75 | 7.33 ± 0.94 | 12.45 ± 1.26 | 19.62 ± 0.50 |
| walk slope: eRFFKooP | 1.26 ± 0.09 | 3.41 ± 0.62 | 6.96 ± 0.56 | 11.62 ± 0.69 | 18.20 ± 0.21 |
| push door: PPOeqic | 1.35 ± 0.27 (to 1) | 3.00 ± 0.16 (to 2) | 5.15 ± 0.44 (to 3) | 9.93 ± 0.35 (to 4) | 4.44 ± 0.40 |
| push door: SKooP | 1.03 ± 0.02 | 2.15 ± 0.24 | 7.82 ± 1.00 | 11.82 ± 1.02 | 5.13 ± 0.21 |
| push door: eRFFKooP | 1.03 ± 0.03 | 2.29 ± 0.22 | 4.50 ± 0.86 | 6.43 ± 0.85 | 6.89 ± 0.88 |

数字解读：在多数阈值上，eRFFKooP 比 PPOeqic 和 SKooP 更早达到。例如 push door 达到阈值4（回报4）需要 6.43±0.85（×10^3）次迭代，而 PPOeqic 为 9.93±0.35、SKooP 为 11.82±1.02；最终回报 6.89±0.88 也高于两者。stand dance 上 eRFFKooP 最终回报 20.45±0.20 与 PPOeqic 的 20.49±0.46 相当，但方差更小；walk slope 上 SKooP 最终回报 19.62±0.50 略高于 eRFFKooP 的 18.20±0.21。训练时间方面，论文报告 stand dance 上 PPOeqic 比 SKooP 快约3.5小时（约18.2%），eRFFKooP 快约2小时（约10.7%）；摘要与结论称 eRFFKooP 比 Koopman 自编码器方法（SKooP）少约11%训练时间。

> **读数字前先看条件**
>
> 这些数字来自特定仿真设置：CyberDog 2 的 stand dance/walk slope 训练30000次迭代、push door 18000次，每方法5个种子；RFF特征数 $m=3n_x$，带宽 $\sigma$ 与正则缩放 $\mu$ 按任务离线调参；Koopman初始化用100000条转移。训练时间比较是在各自专用A100 GPU上进行的。真实机器人部署（Table V）是每种方法一次遥操作运行，不是多次统计。因此“11%更少训练时间”和“更早达到阈值”应理解为该设置下的观察，不能直接外推到其他机器人、任务或超参。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持镜像任务零样本迁移的结论；S2 支持达到阈值迭代数更少的结论；S3 支持训练时间节省约11%的结论。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **等变约束（actor等变+critic不变）** ｜ 状态：已报告
  - 设置：对比 eRFFKooP 与 RFFKooP（后者无对称约束），以及 PPOeqic、SKooP 等
  - 结果：push door 上 RFFKooP 镜像任务 SR 为 0.02±0.01，eRFFKooP 为 84.04±2.82；SI 从 199.91±0.07 降到 2.33±1.27
  - 判断：等变约束是镜像任务零样本迁移和对称行为的关键
- **Koopman预测作为特权critic输入** ｜ 状态：已报告
  - 设置：对比 eRFFKooP 与 eRFF（无Koopman预测），以及 RFFKooP 与 RFF
  - 结果：训练曲线显示加入预测在critic尚差时带来更快初始回报收敛；但最终回报与策略等变性上，论文结论指出等变提升表示（eRFF）比Koopman预测带来更显著收益
  - 判断：Koopman预测主要加速早期收敛，最终性能提升有限；等变表示本身贡献更大
- **RFF提升 vs Koopman自编码器（SKooP）** ｜ 状态：已报告
  - 设置：对比 eRFFKooP 与 SKooP 的训练时间、迭代数和谱性质
  - 结果：stand dance 上 eRFFKooP 比 SKooP 少约11%训练时间；SKooP 迭代数有竞争力但训练时间最长；eRFFKooP 的Koopman模态衰减更慢（26.4%模态时间常数>0.04s，SKooP为0.8%）
  - 判断：固定RFF+闭式EDMD在保持性能的同时显著降低训练成本，并得到更可解释的谱
- **多步Koopman预测** ｜ 状态：未报告
  - 设置：论文实现使用单步Koopman预测
  - 结果：材料未报告多步预测的实验
  - 判断：多步预测被列为未来工作，当前结论仅限单步
- **直接在等变子空间做EDMD vs 后处理群平均** ｜ 状态：未报告
  - 设置：论文采用后处理群平均（式13），并指出其比直接在等变子空间做EDMD更便宜
  - 结果：材料只给出复杂度论证，未报告两者精度对比实验
  - 判断：计算优势有论证，但精度等价性未在实验中单独验证
- **RFF特征数/带宽/正则的敏感性分析** ｜ 状态：未报告
  - 设置：论文设定 $m=3n_x$，$\sigma$ 与 $\mu$ 按任务离线调参
  - 结果：材料未报告系统的超参敏感性消融
  - 判断：超参选择对性能的影响未被量化

分析段落：消融的核心信息是“等变表示比Koopman预测更关键”。在 push door 上，去掉等变约束的 RFFKooP 在训练任务上 SR 与 eRFFKooP 接近（84.34 vs 85.97），但镜像任务几乎完全失败（0.02 vs 84.04），说明对称性约束直接决定了泛化到镜像任务的能力。Koopman预测的作用更多体现在训练早期：当critic还差时，一步提升状态预测提供了额外信息，使初始回报收敛更快；但到收敛后，eRFF（只有等变RFF、无Koopman预测）的最终回报和对称性与 eRFFKooP 相当甚至略好，论文也明确承认这一点。谱分析方面，eRFFKooP 的模态严格对称或反对称（与SKooP一样），而 RFFKooP 只有约2%的模态达到纯奇偶性；eRFFKooP 的模态衰减更慢、分布更均衡，这被论文作为可解释性的证据。

**论文自述局限**

- 理论分析假设i.i.d.转移样本，扩展到轨迹数据需要额外的混合或遍历性假设与相依样本集中界，论文将其留作未来工作。
- 当前实现使用单步Koopman预测，多步预测留作未来工作。
- 论文观察到等变提升表示（eRFF）比Koopman预测带来更显著的收益（最终回报与策略等变性），并计划未来研究直接用Koopman预测学习actor。
- 真实机器人部署每种方法仅一次遥操作运行，统计证据有限（材料中Table V注明 one teleoperated run per method）。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- eRFFKooP 用固定等变RFF和闭式EDMD在线估计Koopman模型，作为特权critic输入，并约束actor等变、critic不变。
- 在 push door 任务上，eRFFKooP 对镜像任务的零样本迁移 SR 为 84.04±2.82，而非等变方法接近0；SI 为 2.33±1.27。
- 在多数回报阈值上，eRFFKooP 比 PPOeqic 和 SKooP 用更少迭代达到；stand dance 上比 SKooP 少约11%训练时间。
- 学到的Koopman模态严格对称或反对称，且比SKooP的模态衰减更慢（26.4% vs 0.8% 的模态时间常数>0.04s）。
- 理论给出等变受控Koopman估计的有限样本界，表明等变不会恶化容量项，且可通过更小常数或更好指数改善样本效率。

**结论成立的条件**

- 系统具有已知形态对称性（本文为矢状面反射 $\mathbb{C}_2$），且群表示正确构造。
- 实验条件：CyberDog 2 三个任务与 Go2 motor failure 任务，5 seeds，特定 $m=3n_x$、$\sigma$、$\mu$ 设置，Isaac Gym/Lab 仿真。
- Koopman预测仅用于训练期critic，部署时不使用；真实部署结果基于每种方法一次遥操作运行。
- 理论结论针对i.i.d.转移样本和受控Koopman的线性结构假设。

**仍不确定或未覆盖的部分**

- 多步Koopman预测的效果未报告。
- RFF特征数、带宽、正则系数的敏感性未系统消融。
- 后处理群平均与直接在等变子空间做EDMD的精度对比未报告。
- 轨迹数据（非i.i.d.）下的理论保证未覆盖。
- 真实机器人部署的统计显著性未建立（每种方法一次运行）。
- 论文未报告在更多机器人形态或更复杂对称群上的验证。

> **带走一句话**
>
> 在具有形态对称性的足式机器人RL中，把等变性同时注入固定RFF提升函数、Koopman算子和actor-critic网络，能以较低训练成本获得镜像任务零样本迁移和可解释的对称/反对称模态；但Koopman预测本身主要加速早期收敛，等变表示才是泛化收益的主要来源。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §VI-A3 表 III 及正文 — “Compared to the same approach without symmetry constraints, RFFKooP, our method achieves a similar SR for the trained task and maintains it for the mirrored task, whereas RFFKooP has a SR of almost 0 when the task is mirrored.” 支持：等变约束使策略能零样本迁移到镜像任务，而非等变方法在镜像任务上几乎失败。
- **[S2]** §VI-A2 表 IV 及正文 — “The table shows that for the majority of the reward thresholds considered, eRFFKooP reaches them before PPOeqic and SKooP.” 支持：eRFFKooP 在多数回报阈值上比等变基线用更少迭代达到。
- **[S3]** 摘要 — “11% less training time on a bipedal balancing task than a Koopman autoencoder method” 支持：eRFFKooP 比Koopman自编码器方法（SKooP）少约11%训练时间。
- **[S4]** §VI-A5 正文 — “26.4% of eRFFKooP’s modes have time constant $\tau>0.04$ s, or 2 control timesteps ( $|\lambda_{i}|>0.61$ ), compared to 0.8% for SKooP.” 支持：eRFFKooP 学到的Koopman模态比SKooP衰减更慢，支持可解释性主张。
- **[S5]** §VII Conclusion — “we find that the equivariant lifted representation used by eRFF provides more significant benefits than the Koopman prediction, in terms of final returns and policy equivariance.” 支持：论文自述：等变提升表示比Koopman预测带来更显著的最终回报与策略等变性收益。
- **[S6]** §IV 正文 — “Extending the analysis to trajectory data would require additional mixing or ergodicity assumptions [50] and concentration bounds for dependent samples, typically involving a reduced effective sample size. We leave this dependence aspect for future work” 支持：理论分析假设i.i.d.样本，轨迹数据扩展留作未来工作，是论文自述局限。
- **[S7]** §VI-B 表 V 及正文 — “One teleoperated run per method; each run is split into a no-failure phase, a rear-left (RL) failure and a rear-right (RR) failure.” 支持：真实机器人部署每种方法仅一次遥操作运行，统计证据有限。
- **[S8]** §III-B 正文 — “We note that this post-hoc group averaging strategy is computationally cheaper than performing EDMD over the equivariant subspace directly.” 支持：后处理群平均比直接在等变子空间做EDMD计算更便宜，是方法效率论证的一部分。

**论文自述局限**

- 理论分析假设i.i.d.转移样本，扩展到轨迹数据需要额外的混合或遍历性假设与相依样本集中界，论文将其留作未来工作。
- 当前实现使用单步Koopman预测，多步预测留作未来工作。
- 论文观察到等变提升表示（eRFF）比Koopman预测带来更显著的收益（最终回报与策略等变性），并计划未来研究直接用Koopman预测学习actor。
- 真实机器人部署每种方法仅一次遥操作运行，统计证据有限。

**建议后续验证**

- 在更多机器人形态（如双足、六足）和更复杂对称群（如旋转对称）上验证等变RFF-Koopman框架的泛化性。
- 系统消融RFF特征数 $m$、带宽 $\sigma$、正则缩放 $\mu$ 对训练效率与最终性能的影响。
- 对比后处理群平均与直接在等变子空间做EDMD的精度与计算成本，验证两者在有限样本下的差异。
- 在轨迹数据（非i.i.d.）条件下检验理论界与实际样本效率的差距，并尝试多步Koopman预测。
- 对真实机器人部署进行多次重复实验并报告统计量，以评估部署性能的稳定性。
- 检验直接用Koopman预测学习actor（而非仅作为critic特权输入）是否能进一步提升性能。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46728/fig-01.png)

*图 1：Fig. 2: Ablation of training reward for stand dance , walk slope , and push door tasks, each averaged over 5 seeds per ablation. ｜ 出处：https://arxiv.org/html/2612.46728v1/combined_all_metrics_no_inlay_ax_labels_no_skoop_ablation_sem_stand_dance_eff_runs.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46728/fig-02.png)

*图 2：Fig. 4: Eigenvalue landscape of $A$ for RFFKooP, eRFFKooP and SKooP on push door (all 5 seeds per method), colored by parity $p_{i}\in[-1,1]$ of the eigenfunction $\xi_{i}$ under the reflection $\rho_{\mathcal{X}}(g_{s})$ ( 18 ): $p_{i}=+1$ symmetric, $p_{i}=-1$ antisymmetric, near 0 mixed. Pure parity is the percentage of eigenvalues with $|p_{i}|>0.9$ . ｜ 出处：https://arxiv.org/html/2612.46728v1/unit_circle_parity_paper_push_door.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
