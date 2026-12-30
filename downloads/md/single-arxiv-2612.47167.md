# Poisson Limits of Bernoulli Bandits

> 单篇精读 · SINGLE

**核心主张：**小成功率伯努利老虎机在硬运气极限下收敛为泊松老虎机，梯度方差降两到三个数量级。

- 作者：Wenjia Ba、Lin Fan、Peter W. Glynn、J. Michael Harrison
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · stat.ML
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv stat.ML
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47167v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

多臂老虎机（multi-armed bandit）是序贯决策的基础模型：每轮选一个动作，观察二元“成功/失败”奖励，目标是在学习各动作成功率的同时最大化累计成功次数。在线广告点击率、电商转化率、移动推送响应率等真实场景中，成功率往往很低——论文引用数据称广告点击率通常在 0.05% 到 10%，电商转化率常在 1% 到 4%，移动通知响应率约 10% 或更低。

论文把“所有动作与上下文的成功率都很小、且时间跨度与成功率成反比”的参数区间称为“hard luck”（硬运气）区间。在这个区间里，离散时间伯努利老虎机的每一步都注入大量随机性：算法随机选动作带来一层噪声，上下文随机出现再带来一层噪声，而真正的成功事件却极其稀疏。论文要回答的核心问题是：当成功率趋于零、时间跨度按 1/成功率 放大时，这类系统的过程级动态能否被一个更简单的连续时间模型精确刻画？

这篇论文值得读的原因有两层。第一层是理论：它给出弱收敛定理，说明一大类随机化策略（包括多种 Thompson sampling 变体）的离散动态收敛到由独立泊松过程驱动的随机常微分方程，从而把“算法随机性 + 上下文随机性”在极限中平均掉，只留下成功到达的随机性。第二层是应用：这个更简单的极限模型天然带有似然函数，可以构造方差低两到三个数量级的策略梯度估计器，使离线调参在计算上便宜得多，并且调出的参数迁移回原伯努利老虎机后遗憾更低。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

从研究方向看，这篇论文属于“序贯实验的过程级极限理论 + 离线策略优化”这条线，与 Kuang and Wager (2024)、Fan and Glynn (2021) 的扩散极限工作同属一个谱系，但换了一个渐近区间：他们研究“小间隙”区间（臂均值次优间隙为 $\sqrt{\gamma}$ 量级、时间跨度为 $1/\gamma$ 量级），本文研究“硬运气”区间（成功率与次优间隙均为 $\gamma$ 量级、时间跨度为 $1/\gamma$ 量级）。

具体任务设定可以拆成输入、输出和成功标准三部分。输入是一个离散时间伯努利老虎机序列：$K$ 个试验类型（动作或上下文-动作对），成功率 $p_k^\gamma$ 满足 $p_k^\gamma/\gamma \to \lambda_k$，采样函数 $\Psi^\gamma$ 依赖压缩历史 $(n,s)$，时间跨度按 $1/\gamma$ 缩放。输出是极限连续时间泊松老虎机的过程 $(\widehat{U},\widehat{S})$：累计分配过程 $\widehat{U}$ 与成功计数过程 $\widehat{S}$，由独立泊松过程 $Z_k$ 以速率 $\lambda_k$ 驱动。

成功标准分两个层次。理论上，要证明重标度后的离散过程 $(\widehat{U}^\gamma,\widehat{S}^\gamma)$ 在 $D_{2K}[0,\infty)$ 的 $J_1$ 拓扑下弱收敛到随机 ODE 的唯一解（Theorem 3.5），并给出可验证的采样函数正则条件（Assumption A 与 Proposition 1）。应用上，要证明用泊松类比做策略梯度离线调参，其梯度估计器方差和计算时间显著低于离散伯努利版本，且迁移回原伯努利老虎机后遗憾更低。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有伯努利老虎机分析大多假设成功率“远离零”（有正下界），其理论保证在成功率很小时会变得没有信息量。硬运气区间受到的关注相对有限。另一方面，已有的过程级极限理论（扩散极限）针对的是小间隙区间，那里臂均值间隙是 $\sqrt{\gamma}$ 量级；而在硬运气区间，成功率与间隙都是 $\gamma$ 量级，扩散极限要出现在长得多的 $1/\gamma^2$ 时间跨度上，不能直接套用。

**前作/既有路线及其局限**

- 经典伯努利老虎机理论（Lai and Robbins 1985、Auer et al. 2002、Agrawal and Goyal 2012/2017 等）：主要给出最优或近最优策略的遗憾界，但分析通常假设成功率有正下界，在成功率趋于零时保证不具信息量。
- Bhattacharjee et al. (2023)：在稀有事件区间用复合泊松近似简化 KL 散度与 max-min 分配问题，但目标是固定置信度的最佳臂识别，且泊松近似主要用于简化分配问题，不是过程级动态刻画。
- 连续时间泊松老虎机直接研究（Presman 1991、Keller et al. 2005、Keller and Rady 2010）：把泊松老虎机当作原生模型分析两臂折扣或策略实验博弈，而不是作为离散伯努利老虎机的极限近似。
- 扩散极限路线（Kuang and Wager 2024、Fan and Glynn 2021、Kalvit and Zeevi 2021）：刻画小间隙区间下随机化策略的过程级动态，但渐近区间与硬运气区间不同，不能直接覆盖成功率与间隙同为 $\gamma$ 量级的情形。
- 离线策略梯度调参（Min et al. 2020、Boutilier et al. 2020a/b 等）：在奖励稀疏、时间跨度长时，标准似然比梯度估计器会累积每轮动作选择与上下文的噪声，方差很高。

> **缺口一句话**
>
> 硬运气区间缺少一个过程级极限理论：既没有说明离散伯努利老虎机的动态在成功率趋于零时收敛到什么更简单的连续时间对象，也没有利用这种简化来降低稀疏奖励下离线策略梯度调参的方差与计算成本。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改的环节是“模型表示”，而不是改算法或改优化器。具体做法是：在成功率 $p_k^\gamma \sim \gamma\lambda_k$、时间跨度 $\sim 1/\gamma$ 的联合重标度下，把离散时间伯努利老虎机替换为其连续时间泊松类比。为什么改这里而不是别处？因为硬运气区间的根本困难是“随机性来源过多而成功事件太少”：每轮的动作选择随机性和上下文随机性都在注入噪声，但真正携带奖励信息的成功事件极其稀疏。如果直接在离散模型上做策略梯度，梯度估计器会累积所有轮次的噪声，方差随时间跨度增长。

借力点是：在极限中，动作选择与上下文的随机性被“平均掉”，动态只由成功到达驱动。两次成功之间，累计分配按一个常微分方程确定性地演化；每次成功到达时，压缩历史跳变并可能改变后续分配。这个结构既更简单，又天然带有条件强度点过程（CIPP）的似然函数，从而可以构造只随成功次数增长的似然比梯度估计器。

> **改动逻辑**
>
> 不改算法、不改优化器，而是换一个在硬运气区间里与离散模型过程级等价、但随机性来源更少的连续时间表示。等价性由弱收敛定理保证，简化性来自“只保留成功到达随机性”，可用性来自 CIPP 似然。

> **代价与适用边界**
>
> 代价是：极限理论是渐近的（$\gamma\downarrow 0$），需要采样函数满足 Assumption A 的正则条件（重标度后一致收敛、极限函数 Lipschitz 连续且取值在 $(0,1)$），并且策略需要按成功率尺度做校准（如先验参数取 $b/\gamma$）。适用边界是：成功率越小近似越准；论文数值实验显示成功率约 10% 时仍相当准确，但到 $(0.2,0.3)$ 时偏差明显。此外，离线调参假设调参与部署实例同分布，分布偏移不在论文范围内。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分三层：第一层是离散伯努利老虎机与连续泊松老虎机的模型定义；第二层是硬运气重标度下的弱收敛定理（Theorem 3.5）及其可验证条件（Assumption A、Proposition 1）；第三层是把单个给定伯努利老虎机近似为“泊松类比”，并用 CIPP 似然构造策略梯度估计器做离线调参。下面按输入到输出讲清流程。

*输入与输出*

| 环节 | 输入 | 输出 |
| --- | --- | --- |
| 离散模型 | $K$ 个试验类型、成功率 $p_k$、采样函数 $\Psi(n,s)$、时间跨度 $R$ | 压缩历史 $(N(r),S(r))$ 与累计成功 |
| 硬运气序列 | $p_k^\gamma/\gamma \to \lambda_k$、$\Psi^\gamma$ 依赖 $\gamma$、时间跨度 $\lfloor t/\gamma\rfloor$ | 重标度过程 $(\widehat{U}^\gamma,\widehat{S}^\gamma)$ |
| 极限定理 | Assumption A：$\widehat{\Psi}^\gamma$ 一致收敛、极限 $\widehat{\Psi}$ Lipschitz 且取值 $(0,1)$ | 弱收敛到随机 ODE 唯一解 $(\widehat{U},\widehat{S})$ |
| 泊松类比 | 单个实例 $p$、采样函数 $\Psi(n,s,\beta)$、时间跨度 $R$、任选 $\gamma^*>0$ | 到达率 $\lambda_k^*=p_k/\gamma^*$、极限采样函数 $\widehat{\Psi}(u,s,\beta\gamma^*)$、连续时间跨度 $R\gamma^*$ |
| 策略梯度 | 离线调参分布 $\nu$、参数化采样函数、$L$ 个实例、$M$ 条轨迹 | 梯度估计 $G_{\text{Poi}}$ 与优化后的参数 $\sigma$ |

**操作步骤**

1. **步骤 1：重标度离散过程**：对离散伯努利老虎机序列，定义 $\widehat{U}_k^\gamma(t)=\gamma N_k^\gamma(\lfloor t/\gamma\rfloor)$ 与 $\widehat{S}_k^\gamma(t)=S_k^\gamma(\lfloor t/\gamma\rfloor)$，并把采样函数重标度为 $\widehat{\Psi}_k^\gamma(u,s)=\Psi_k^\gamma(\lfloor u/\gamma\rfloor,s)$。这样时间、分配和成功计数都落在同一尺度上。
2. **步骤 2：验证 Assumption A**：检查重标度采样函数在紧集上一致收敛到 $\widehat{\Psi}$，且 $\widehat{\Psi}$ 对 $u$ Lipschitz 连续、取值在 $(0,1)$。论文给出可验证的充分条件（Proposition 1）：逐点收敛加等 Lipschitz 条件 $|\Psi_k^\gamma(n,s)-\Psi_k^\gamma(n',s)|\leq L\gamma\|n-n'\|_2$。
3. **步骤 3：应用弱收敛定理**：在 Assumption A 下，$(\widehat{U}^\gamma,\widehat{S}^\gamma)$ 弱收敛到随机 ODE 的唯一解：$\widehat{U}(t)=\int_0^t \widehat{\Psi}(\widehat{U}(v),\widehat{S}(v-))dv$，$\widehat{S}(t)=Z(\widehat{U}(t))$，其中 $Z_k$ 是速率 $\lambda_k$ 的独立泊松过程。等价地，$\widehat{S}$ 是条件强度为 $\lambda_k\widehat{\Psi}_k(\widehat{U}(t),\widehat{S}(t-))$ 的 CIPP。
4. **步骤 4：构造泊松类比**：对单个给定伯努利老虎机，任选 $\gamma^*>0$，令到达率 $\lambda_k^*=p_k/\gamma^*$，极限采样函数取 $\widehat{\Psi}(u,s,\beta\gamma^*)$，连续时间跨度取 $R\gamma^*$。论文证明不同 $\gamma^*$ 选择下遗憾的分布近似不变（Proposition 5 与尺度不变性）。
5. **步骤 5：用 CIPP 似然做策略梯度**：利用 Proposition 1 给出的似然 $\mathcal{L}_T$，构造连续时间似然比梯度估计器 $G_{\text{Poi}}$（式 44），其中需要求解 $\nabla_\sigma\widehat{U}_k(t)$ 的积分方程（式 46）。在离线调参分布上采样 $L$ 个实例、每个实例 $M$ 条轨迹，平均梯度并做梯度上升。

**公式**

```text
$\widehat{U}(t)=\int_0^t \widehat{\Psi}(\widehat{U}(v),\widehat{S}(v-))dv,\quad \widehat{S}(t)=Z(\widehat{U}(t))$
```

**白话：**白话解释：$\widehat{U}_k(t)$ 是到时刻 $t$ 为止分配给类型 $k$ 的累计采样努力，它的瞬时分配比例由采样函数 $\widehat{\Psi}$ 根据当前累计分配 $\widehat{U}$ 和成功计数 $\widehat{S}$ 决定；$\widehat{S}_k(t)$ 是类型 $k$ 的成功次数，等于速率 $\lambda_k$ 的泊松过程 $Z_k$ 在“采样努力时间” $\widehat{U}_k(t)$ 处的取值。两次成功之间 $\widehat{S}$ 不变，$\widehat{U}$ 按确定性 ODE 演化；每次成功到达时 $\widehat{S}$ 跳变，可能改变后续分配。

> **贯穿例子：两臂 Beta-Bernoulli 老虎机的泊松类比**
>
> 设两臂成功率 $p=(0.004,0.006)$，先验 Beta$(1,1)$，时间跨度 $R=10{,}000$。取 $\gamma^*=0.01$，则泊松类比到达率 $\lambda^*=(0.4,0.6)$，连续时间跨度 $T=100$。离散采样函数是“从各臂后验 Beta 抽样、选后验抽样值最大的臂”；极限采样函数变为“从各臂后验 Gamma 抽样、选抽样值最大的臂”，即 $\widehat{\Psi}_k(u,s)=\mathbb{P}(\text{Gamma}(\alpha_0+s_k,b+u_k)>\max_{k'\neq k}\text{Gamma}(\alpha_0+s_{k'},b+u_{k'}))$，其中 $b=\beta_0\gamma^*$。在泊松类比里，两次成功之间分配按 ODE 确定性演化，成功到达时更新 Gamma 后验。论文图 1 显示，在这个成功率下离散与泊松类比的累计遗憾直方图几乎重合，且不同 $\gamma^*\in\{0.1,0.01,0.001\}$ 的结果一致。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

论文的主结果有两部分。理论部分是 Theorem 3.5：在 Assumption A 下，重标度离散过程弱收敛到泊松老虎机的随机 ODE 唯一解，且该解等价于 CIPP。论文对三类 Thompson sampling 变体验证了 Assumption A：Beta-Bernoulli 到 Gamma-Poisson（Proposition 1）、logistic 到 Poisson 回归（Proposition 3）、logistic 上下文到泊松上下文（Corollary 4）。应用部分是第 5 节的离线策略梯度实验：在 10 臂 logistic 老虎机上，用泊松类比做 ATS 调参，梯度估计器方差降低约 2324 倍，每次更新的累计模拟时间从 146.7 分钟降到 3.56 分钟（约 41.2 倍），迁移回伯努利老虎机后平均遗憾从初始水平降到 12.54。

*表 2：梯度估计器方差与每次更新的累计模拟时间（50 次策略梯度迭代、20 个独立随机种子的平均）*

| 指标 | Bernoulli | Poisson 类比 | Bernoulli/Poisson |
| --- | --- | --- | --- |
| 平均轨迹梯度方差 $V$ | 537,206.9 | 231.19 | 2323.7 |
| 每次更新累计模拟时间（分钟） | 146.7 | 3.56 | 41.2 |

数字解读：方差比 2323.7 与摘要中“两到三个数量级”的说法一致，说明泊松类比的梯度估计器噪声小得多；时间比 41.2 说明每次梯度更新的模拟成本大幅下降。遗憾方面，论文报告泊松类比在 50 次迭代后平均遗憾降到 12.23（降低 37.9%），而伯努利方法升到 22.81（增加 18.4%）；泊松类比在前 10 次迭代内就取得大部分遗憾下降。把泊松类比学到的参数迁移到伯努利老虎机，平均遗憾为 12.54。论文把这种更有效的学习归因于梯度估计器方差更低（表 2），从而减少策略梯度更新中的噪声。

> **读数字前先看条件**
>
> 这些数字来自特定实验设置：10 臂 logistic 老虎机、$d=4$ 共享特征、离散时间跨度 $R=10{,}000$、泊松类比取 $\gamma^*=10^{-3}$、连续时间跨度 $T=10$；ATS 参数 $\alpha_0=1$、$\beta_0=1000$、ridge 惩罚 $c=0.01$；$N_{\text{PG}}=50$ 次迭代、每次 $L=50$ 个实例、$M=1$ 条轨迹、Adam 学习率 0.07、20 个随机种子；每次采样概率评估用 $M_{\text{MC}}=20{,}000$ 次高斯抽样。成功率由 $p^\star\sim\text{Unif}[0.005,0.01]$ 生成，属于小成功率区间。换成功率尺度、臂数、特征维度或时间跨度，数字不能直接外推。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持方差与时间比的具体数字；S2 支持遗憾下降与迁移结果；S3 支持近似精度随成功率增大而下降的观察。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **不同 $\gamma^*$ 选择下的近似不变性** ｜ 状态：已报告
  - 设置：两臂 Beta-Bernoulli 老虎机，$p=(0.004,0.006)$ 等四组成功率，$\gamma^*\in\{0.1,0.01,0.001\}$，$R=10{,}000$，10,000 条样本路径
  - 结果：小成功率下不同 $\gamma^*$ 的累计遗憾直方图高度一致；论文称近似质量由成功率大小决定，而非 $\gamma^*$ 选择
  - 判断：支持 Proposition 5 与尺度不变性给出的遗憾不变性；$\gamma^*$ 只是重索引，不影响近似质量
- **成功率大小对近似精度的影响** ｜ 状态：已报告
  - 设置：同上，四组成功率 $(0.004,0.006)$、$(0.04,0.06)$、$(0.08,0.12)$、$(0.2,0.3)$
  - 结果：前两组直方图几乎重合；$(0.08,0.12)$ 仍准确；$(0.2,0.3)$ 出现明显差异
  - 判断：近似在成功率约 10% 时仍相当准确，但随成功率增大逐渐退化，符合渐近理论预期
- **泊松类比 vs 离散伯努利策略梯度调参** ｜ 状态：已报告
  - 设置：10 臂 logistic ATS，$R=10{,}000$，$\gamma^*=10^{-3}$，$N_{\text{PG}}=50$，$L=50$，$M=1$，20 个种子
  - 结果：方差 231.19 vs 537,206.9（约 2324 倍）；时间 3.56 vs 146.7 分钟（约 41.2 倍）；遗憾 12.23 vs 22.81；迁移后 12.54
  - 判断：泊松类比在方差、计算时间和遗憾三方面均优于离散伯努利调参
- **批量更新（batched updating）的极限行为** ｜ 状态：已报告
  - 设置：每 $b$ 次成功后更新一次策略，见 Remark 3.6 与附录 D
  - 结果：材料称在 $\gamma\downarrow 0$ 下得到随机 ODE 的 Euler 离散化，采样函数在更新之间保持固定；未给出数值实验
  - 判断：理论上有扩展，但材料未报告批量更新的数值对比
- **策略梯度估计器中的方差缩减组件（如 reward-to-go baseline）单独消融** ｜ 状态：未报告
  - 设置：论文在实验中使用了 reward-to-go baseline，但未报告去掉该组件的对比
  - 结果：材料未提供
  - 判断：无法判断 baseline 对最终数字的单独贡献
- **不同策略族（如 UCB 等确定性策略）的极限适用性** ｜ 状态：不适用
  - 设置：论文的 Assumption A 要求采样函数连续且取值在 $(0,1)$，UCB 是确定性不连续分配规则
  - 结果：材料未做该实验；论文在相关工作里指出 UCB 需要不同分析路径
  - 判断：该组件在当前设定下不适用，不能从本文定理推出

分析段落：从已报告的分析看，论文的核心设计——用泊松类比替代离散伯努利模型做策略梯度——在方差、计算时间和遗憾三个维度上都得到支持。$\gamma^*$ 不变性分析说明近似不依赖人为选择的缩放参数，这是把极限理论用于单个实例的关键前提。成功率扫描则划出了适用边界：成功率约 10% 时近似仍准确，到 20%–30% 时明显退化。需要说明的是，材料没有报告对梯度估计器中各个方差缩减组件（如 reward-to-go baseline）的单独消融，也没有报告批量更新策略的数值对比，因此这些组件的独立贡献无法从现有材料判断。

**论文自述局限**

- 离线调参与部署假设实例同分布；论文明确写“robustness to distribution shift is outside the scope of this paper”。
- 极限理论是渐近的（$\gamma\downarrow 0$）；论文承认近似精度随成功率增大而下降，数值上在 $(0.2,0.3)$ 时出现明显差异。
- Assumption A 要求极限采样函数严格为正且 Lipschitz 连续；论文称这对第 4 节例子非限制，但并非对所有策略自动成立。
- 策略梯度公式（式 41、44）使用精确采样概率与导数；论文 Remark 5.1 指出用蒙特卡洛近似会引入额外数值误差。
- 论文的数值验证集中在两臂 Beta-Bernoulli 近似精度和 10 臂 logistic ATS 调参，未覆盖上下文老虎机的数值实验。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在硬运气区间（成功率 $p_k^\gamma/\gamma\to\lambda_k$、时间跨度按 $1/\gamma$ 缩放）且 Assumption A 成立时，离散伯努利老虎机的重标度过程弱收敛到连续时间泊松老虎机的随机 ODE 唯一解，等价于 CIPP（Theorem 3.5）。
- 该极限理论适用于 Beta-Bernoulli、logistic、logistic 上下文三类 Thompson sampling 变体，分别对应 Gamma-Poisson、Poisson 回归、泊松上下文老虎机（Proposition 1、3、Corollary 4）。
- 单个给定伯努利老虎机可用泊松类比近似，且遗憾近似对缩放参数 $\gamma^*$ 的选择不变（Proposition 5 与式 37）。
- 在 10 臂 logistic ATS 离线调参实验中，泊松类比梯度估计器方差降低约 2324 倍、每次更新模拟时间降低约 41.2 倍，遗憾从 22.81 降到 12.23，迁移后为 12.54。
- 数值上，成功率约 10% 时泊松类比近似仍准确，成功率增大到 $(0.2,0.3)$ 时精度明显下降。

**结论成立的条件**

- 成功率与 $\gamma$ 同阶且趋于零，时间跨度与 $1/\gamma$ 同阶（硬运气区间）。
- 采样函数重标度后在紧集上一致收敛，极限采样函数对累计分配 Lipschitz 连续且取值在 $(0,1)$（Assumption A）。
- 策略需按成功率尺度校准（如先验参数取 $b/\gamma$），以保证极限采样函数在 $u=0$ 附近 Lipschitz。
- 离线调参与部署实例服从同一分布；策略梯度估计使用精确采样概率与导数（或接受蒙特卡洛近似带来的额外误差）。
- 数值结论限于论文实验设置：10 臂、$d=4$、$R=10{,}000$、$\gamma^*=10^{-3}$、小成功率分布。

**仍不确定或未覆盖的部分**

- 分布偏移下的鲁棒性：论文明确不在范围内。
- 上下文老虎机（logistic 上下文）的数值验证：材料只给出理论收敛，未报告数值实验。
- 批量更新策略的数值效果：Remark 3.6 与附录 D 给出理论扩展，但材料未报告数值对比。
- 梯度估计器中各方差缩减组件（如 reward-to-go baseline）的单独消融：材料未报告。
- 确定性或不连续策略（如 UCB）在硬运气区间的极限：Assumption A 不覆盖，论文指出需要不同分析路径。
- 成功率较大时的定量误差界：论文只给出直方图层面的观察，未给出误差随成功率变化的显式界。

> **带走一句话**
>
> 在成功率很小、时间跨度与成功率成反比的硬运气区间，把离散伯努利老虎机换成其连续时间泊松类比，既得到更简单的过程级动态描述，又能把离线策略梯度调参的方差和计算成本降低一到两个数量级，且调出的参数迁移回原模型后遗憾更低——前提是采样函数满足正则条件、策略按成功率尺度校准，且成功率确实足够小。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.4.3 表 2 — “The average variance $V$ is $537{,}206.9$ for the Bernoulli method and $231.19$ for the Poisson analog, a reduction by a factor of approximately $2{,}324$ . At the same time, cumulative simulation time per update decreases from $146.7$ minutes to $3.56$ minutes, a factor of $41.2$ .” 支持：泊松类比梯度估计器方差降低约 2324 倍、每次更新模拟时间降低约 41.2 倍的具体数字。
- **[S2]** §5.4.3 第 3–4 段 — “After $50$ policy gradient iterations, the Poisson mean falls to $12.23$ (a $37.9\%$ reduction), whereas the Bernoulli mean rises to $22.81$ (an $18.4\%$ increase).” 支持：泊松类比调参后遗憾下降、伯努利方法遗憾上升的对比结果。
- **[S3]** §4.4 数值验证段落 — “However, as the success probabilities increase, accuracy degrades gradually, and noticeable differences emerge for larger $p$ values like $p=(0.2,0.3)$ .” 支持：近似精度随成功率增大而下降，适用边界在成功率较大时失效。
- **[S4]** §3.2 Theorem 3.5 — “Under Assumption A, one has the following:” 支持：主定理的成立以 Assumption A 为前提。
- **[S5]** §5.4.3 第 4 段 — “Furthermore, applying the parameters learned by the Poisson analog after $50$ policy-gradient iterations to the Bernoulli bandit yields low mean regret of 12.54, shown by the dashed black line in Figure 2.” 支持：泊松类比学到的参数迁移回伯努利老虎机后平均遗憾为 12.54。
- **[S6]** §5 第 3 段 — “(We assume that offline tuning and deployment instances follow the same distribution; robustness to distribution shift is outside the scope of this paper.)” 支持：论文自述局限：分布偏移不在范围内。
- **[S7]** §4.4 Remark 4.3 — “The choice of index $\gamma^{*}$ does not affect the approximation quality of the Poisson analog; a different choice is just a reindexing of the sequence of discrete-time Bernoulli bandit systems.” 支持：缩放参数 $\gamma^*$ 的选择不影响近似质量，支持不变性分析。
- **[S8]** §1 Introduction 第 3 段 — “In numerical experiments, we observe a 40-times reduction in standard deviation and computation time for the continuous-time Poisson analog gradient estimators relative to their discrete-time Bernoulli counterparts.” 支持：摘要与引言中关于标准差和计算时间降低约 40 倍的总体主张。

**论文自述局限**

- 离线调参与部署假设实例同分布；论文明确写“robustness to distribution shift is outside the scope of this paper”。
- 极限理论是渐近的（$\gamma\downarrow 0$）；论文承认近似精度随成功率增大而下降，数值上在 $(0.2,0.3)$ 时出现明显差异。
- Assumption A 要求极限采样函数严格为正且 Lipschitz 连续；论文称这对第 4 节例子非限制，但并非对所有策略自动成立。
- 策略梯度公式使用精确采样概率与导数；论文 Remark 5.1 指出用蒙特卡洛近似会引入额外数值误差。
- 数值验证集中在两臂 Beta-Bernoulli 近似精度和 10 臂 logistic ATS 调参，未覆盖上下文老虎机的数值实验。

**建议后续验证**

- 在成功率更大的区间（如 0.1–0.3）系统扫描泊松类比的遗憾分布误差，给出误差随成功率变化的定量曲线，而不只是直方图观察。
- 在 logistic 上下文老虎机上重复 ATS 调参实验，验证 Corollary 4 的理论收敛在数值上是否同样带来方差与遗憾优势。
- 对梯度估计器中的 reward-to-go baseline 等方差缩减组件做单独消融，量化各组件对 2324 倍方差降低的贡献。
- 在批量更新策略（每 $b$ 次成功后更新）下做数值对比，检验 Remark 3.6 的 Euler 离散化极限在实际调参中的表现。
- 测试离线调参分布与部署分布存在偏移时的参数迁移表现，评估论文范围外风险的量级。
- 在更多臂数、更高特征维度和更长/更短时间跨度下重复实验，检验 41.2 倍时间加速与遗憾改善是否稳定。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47167/fig-01.png)

*图 1：(a) $(p_{1},p_{2})=(0.004,0.006)$ ｜ 出处：https://arxiv.org/html/2612.47167v1/fig/poisson_analog_new/hist_regret_log_comparison_legend.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47167/fig-02.png)

*图 2：(b) $(p_{1},p_{2})=(0.04,0.06)$ ｜ 出处：https://arxiv.org/html/2612.47167v1/fig/poisson_analog_new/hist_regret_comparison_poissonAnalogue_p_0.040_0.060_nolegend.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47167/fig-03.png)

*图 3：(c) $(p_{1},p_{2})=(0.08,0.12)$ ｜ 出处：https://arxiv.org/html/2612.47167v1/fig/poisson_analog_new/hist_regret_comparison_poissonAnalogue_p_0.080_0.120_nolegend.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47167/fig-04.png)

*图 4：(d) $(p_{1},p_{2})=(0.2,0.3)$ ｜ 出处：https://arxiv.org/html/2612.47167v1/fig/poisson_analog_new/hist_regret_comparison_poissonAnalogue_p_0.200_0.300_nolegend.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
