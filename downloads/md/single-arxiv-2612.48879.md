# HE-FastSAC: Heterogeneous Training Objectives for Massively Parallel Off-Policy Reinforcement Learning

> 单篇精读 · SINGLE

**核心主张：**把并行环境拆成多组、每组一套训练目标，共享网络与数据，一次训练得到多个策略。

- 作者：Thomas Bi、Carmelo Sferrazza、Raffaello D'Andrea
- 机构：未注明
- 发布时间：2026-12-31
- 来源：ICLR 2027 · arXiv cs.LG
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48879v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

在大规模并行 GPU 模拟器上，PPO 这类 on-policy 方法长期是标准做法，能在几分钟内训练出可迁移到真实硬件的运动控制器。近来的 off-policy 方法（PQL、FastTD3、FastSAC、FlashSAC）通过复用 replay buffer 中的数据进一步提高样本效率，成为这一设定下的替代路线。

但现有 off-policy 配方只优化一个 actor 和一个 critic、只用一个训练目标，于是所有并行环境都被同一个策略驱动、收集到相似的经验；而目标熵、折扣因子这类目标超参数通常按任务或按 benchmark 套件调，且往往没有先验的选取规则。这篇论文值得读的地方在于：它不换算法骨架，而是把“并行环境”这份算力重新分配——一次运行里同时训练多个训练目标不同的策略，并让它们共享网络与数据。

> **为什么这个问题现实**
>
> 并行环境数量是这类训练里最贵的资源。如果几千个环境只服务一个训练目标，那么目标超参数选错一次，整次运行就浪费了；HE-FastSAC 的出发点是让一次运行覆盖多个目标取值，并让它们互相受益。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于“大规模并行模拟下的 off-policy 强化学习”这条线，具体是在 FastSAC 之上做扩展：把 N 个并行环境分成 K 组，每组有自己的目标熵和折扣因子，所有组共享一个 actor、一个 critic 和一个 replay buffer，每个组都在所有组收集的数据上训练。

*任务设定：输入、输出与成功标准*

| 维度 | 内容 |
| --- | --- |
| 输入 | 并行环境（N=4096，HumanoidBench 为 128）、每组的目标熵与折扣因子网格、共享 replay buffer |
| 输出 | 一次运行得到 K=9 个策略（共享网络、以目标熵与折扣因子为条件），默认部署组为 $\bar{H}=0$、$\gamma=0.99$ |
| 成功标准 | 在 56 个连续控制任务上，用一套固定超参数、同一个组部署到所有任务，样本效率（AUC）与最终分数超过 FastSAC、FlashSAC、FastTD3 |
| 额外目标 | 与按任务调参的单策略持平；可选地按任务选择部署组再获得增益 |

注意这里的“任务”是连续控制 benchmark（MuJoCo Playground 的 DMC 与 joystick、IsaacLab、HumanoidBench、ManiSkill），不是语言模型任务；论文标题挂在 cs.LG 下，但实验对象是机器人控制类模拟环境。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法的卡点有两层。第一层是“单一目标”：FastSAC、FlashSAC、FastTD3 都只优化一个训练目标，所有并行环境被同一策略驱动，收集的经验高度相似；而目标熵和折扣因子对任务很敏感——固定目标熵在稀疏奖励下探索慢、在稠密奖励下收敛到较低回报，折扣因子决定有效视野。第二层是“调参成本”：这些超参数按任务或按套件设定，没有原则性的先验规则，换一个任务就要重新扫。

**既有路线及其局限**

- 单目标 off-policy 配方（FastSAC、FlashSAC、FastTD3）：一个 actor/critic、一个训练目标，超参数按任务或按套件调，无法在一次运行里覆盖多个目标取值。
- 给每个环境不同探索噪声（如 PQL、FastTD3 的做法）：只扰动动作，不改变策略被训练去重视什么；论文的对照显示单策略三档噪声不优于基线。
- 独立训练多个策略再共享数据（如 CERL 式独立网络、超参数扫描）：参数与更新计算随成员数增长，且共享数据可能让成员落后于单独训练。
- leader-follower 群体（SAPG 等）：只有 leader 用其他成员的数据训练，不是所有组互相学习。
- NGU/Agent57 式共享网络群体：成员按各自 episode 训练，共享经验在困难探索游戏上反而可能有害；MEME 则让每个样本更新所有成员。
- 在线调整单个策略的目标熵或折扣因子（退火、meta-gradient、多视野辅助价值函数）：改变的是一个策略的训练过程，而不是同时训练多个策略。

> **缺口一句话**
>
> 并行环境被浪费在同一个训练目标上：既没有在一次运行里覆盖多个目标取值，也没有让不同目标的策略互相借用经验与网络，而按任务调参又缺乏先验规则。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“训练目标的数量与分配”这个环节，而不是改网络结构、改优化器或改探索噪声。理由来自并行设定本身：环境数、网络数、batch size 都已经固定，把环境分成 K 组并不增加环境数，共享一个 actor/critic 也不增加网络数，每个更新仍用同样大小的 batch，所以额外开销只来自条件输入和每组一个温度，论文实测每轮只多 2% 到 11%。

> **改动逻辑**
>
> 把“一个目标服务所有环境”改成“多个目标分摊环境”：更探索的组会到达保守组很少访问的状态，更长视野的组会追求短视野组折现掉的奖励；由于是 off-policy，每个组都能在所有组的数据上训练，于是每个组同时得到两样东西——更丰富的经验，以及一个在所有目标上联合训练的网络。

> **借力点、代价与适用边界**
>
> 借力点：FastSAC 的 off-policy 特性让跨组数据复用天然成立；条件化输入让一个网络表示多个策略；交叉混合重标注让每个样本只更新一个随机抽到的组，避免 MEME 式“每个样本更新所有成员”的开销。代价：n-step 目标中奖励仍来自采集该转移的策略，带来轻微偏差（论文附录 H 实测约 1.2% 标准差量级）；组数 K 与网格范围需要折中。适用边界：依赖大规模并行环境与 replay buffer；论文未在非并行、小环境数或语言模型任务上验证。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

HE-FastSAC 是 FastSAC 的扩展。它先给 FastSAC 加上从 FlashSAC 借来的两个组件——奖励归一化（RN，把 critic 支撑固定为 [−5, 5]）和噪声重复（NR，把探索噪声保持 k 步），得到基线 FastSAC+RN+NR；然后在此基础上把环境分组、条件化共享网络、做交叉混合重标注。K=1 时它退化为 FastSAC+RN+NR。

*输入与输出*

| 项 | 内容 |
| --- | --- |
| 输入 | N 个并行环境；K=9 个组，每组给定 $(\bar{H}_g, \gamma_g)$，网格为 $\bar{H}_g \in \{0.25, 0, -1\}\cdot\|A\|$、$\gamma_g \in \{0.97, 0.99, 0.995\}$ |
| 中间量 | 条件向量 $c_g$：标准化后的 $(\bar{H}_g/\|A\|, \log \frac{1}{1-\gamma_g})$；每组一个温度 $\alpha_g$；每个折扣因子一个奖励归一化器 |
| 输出 | 共享 actor 与 critic 表示的 9 个策略；默认部署组为 $\bar{H}=0, \gamma=0.99$ |

**一次训练迭代怎么做**

1. **分组与采集**：环境 i 固定属于组 $i \bmod K$。每个环境用自己组的策略 $\pi_\theta(\cdot|s_i, c_{g(i)})$ 采样动作（带噪声重复），步进环境，把转移存入共享 replay buffer，并更新每个 $\gamma_g$ 对应的奖励归一化器。
2. **采样与随机重标注**：每次梯度更新从 buffer 采样 B 条 n-step 转移，为每条转移独立均匀随机抽一个目标组 $g'$，与采集它的组无关。
3. **用目标组重算目标**：用 $\gamma_{g'}$ 和该折扣因子的归一化器重算 n-step 回报 $R_{g'}$，下一动作 $a'$ 从 $g'$ 的策略采样，critic 目标、actor 损失和温度损失都只用 $g'$ 的量，因此只更新 $g'$ 的 actor、critic 和温度。
4. **共享网络更新**：两个 critic 头分别对各自目标头的分布投影做交叉熵回归；actor 每两次更新一次（policy delay 2）；温度按双损失调整到 $\bar{H}_g$；目标网络软更新。

**公式**

```text
$y = \tilde{r} + \gamma_{g'}\left(Q_{\bar{\phi}}(s', a', c_{g'}) - \alpha_{g'}\log \pi_\theta(a'|s', c_{g'})\right),\ a' \sim \pi_\theta(\cdot|s', c_{g'})$
```

**白话：**一条转移被重标注给组 g' 后，它的 critic 目标用 g' 的折扣因子、g' 的温度、g' 的奖励归一化器，下一动作也从 g' 的策略采样。所以这个目标估计的是 g' 自己策略的价值，不管这条转移是哪个组采集的。

> **贯穿例子：一条被重标注的转移**
>
> 假设环境 3 属于组 3（$\bar{H}=0, \gamma=0.99$），它采集到转移 $(s, a, r, s')$ 存入 buffer。某次更新采样到这条转移，随机抽到目标组 $g'=8$（$\bar{H}=-|A|, \gamma=0.995$）。于是：用 $\gamma=0.995$ 和该折扣因子的归一化器重算 3 步回报 $R_{g'}$；从 $\pi_\theta(\cdot|s', c_8)$ 采样 $a'$；目标 $y = R_{g'} + \gamma_{g'}^m(\cdots)$ 中所有组相关量都取组 8 的；这次更新只改组 8 对应的 actor、critic 和温度 $\alpha_8$。组 3 的策略没有直接更新，但它采集的状态和奖励被组 8 用上了。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在 56 个连续控制任务上进行，来自四个 benchmark 套件：MuJoCo Playground（拆成 DMC 25 个任务和 joystick 4 个任务）、IsaacLab 12 个、HumanoidBench 11 个、ManiSkill 4 个。每个套件上所有方法用相同的并行环境数和梯度更新数；回报按已发表的参考分数归一化；报告最后三次评估的均值（final score）和学习曲线下面积（AUC），在任务和 5 个种子上聚合为均值与 IQM，并给 95% 分层 bootstrap 置信区间。

*56 个任务上的汇总结果（表 5，均值 [95% CI]）*

| 方法 | Mean AUC | Mean final score |
| --- | --- | --- |
| FastTD3 | 0.541 [0.530, 0.553] | 0.700 [0.688, 0.711] |
| FlashSAC | 0.638 [0.629, 0.646] | 0.811 [0.797, 0.825] |
| FastSAC | 0.642 [0.632, 0.652] | 0.778 [0.764, 0.791] |
| FastSAC+RN+NR | 0.711 [0.705, 0.717] | 0.837 [0.827, 0.846] |
| HE-FastSAC（默认组） | 0.758 [0.754, 0.763] | 0.887 [0.882, 0.892] |
| HE-FastSAC + 部署组选择 | 0.772 [0.767, 0.776] | 0.901 [0.896, 0.905] |

解读：HE-FastSAC 的均值最终分数 0.89，高于三个已发表方法中最好的 FlashSAC 的 0.81；AUC 也最高。关键在于它用一套固定超参数、同一个组部署到所有任务，而 FlashSAC 按套件设超参数、FastTD3 按任务设。按套件看，HE-FastSAC 在每个套件上 AUC 最高，最终分数除 joystick 外都最高（joystick 上 FlashSAC 更高）。消融阶梯显示，从 FastSAC 到 +RN+NR 再到 +entropy groups（K=3）再到 +discount groups（K=9），均值最终分数依次为 0.778、0.837、0.875、0.887，部署组选择再加到 0.901。

> **读数字前先看条件**
>
> 这些数字是 56 个固定任务上 5 个种子的 bootstrap 区间，描述的是种子不确定性，不是对未见任务的泛化；归一化分数在 0 处截断，影响 2.2% 的评估点，且该截断把 FlashSAC 的均值 AUC 抬高 0.104、其他行变动不超过 0.002，所以它偏向 FlashSAC 而非 HE-FastSAC。HumanoidBench 只有 128 个并行环境、2 次更新，与其他套件的 4096 环境、8 次更新不同。部署组选择规则只用前三次评估，不看被评分的那次评估。

> **证据：**[证据 S1] [证据 S2] S1 支持“HE-FastSAC 在 56 个任务上均值最终分数 0.89、高于 FlashSAC 的 0.81”；S2 支持“用一套固定超参数和同一个组部署到所有任务”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **奖励归一化（RN）** ｜ 状态：已报告
  - 设置：在 FastSAC 上加 RN，把 critic 支撑固定为 [−5, 5] 并在线归一化奖励
  - 结果：均值最终分数 0.778→0.770，均值 AUC 0.642→0.650；论文称其作用是替代按任务的 critic 支撑
  - 判断：单独看对汇总分数影响很小，主要价值是去掉按任务设支撑
- **噪声重复（NR）** ｜ 状态：已报告
  - 设置：在 +RN 上加噪声重复，重复长度从 Zeta 分布抽取
  - 结果：均值最终分数 0.770→0.837，均值 AUC 0.650→0.711
  - 判断：带来明显增益，与 FlashSAC 报告一致
- **目标熵分组（K=3）** ｜ 状态：已报告
  - 设置：在 +RN+NR 上加三个只差目标熵的组
  - 结果：均值最终分数 0.837→0.875，均值 AUC 0.711→0.740；最终分数增益主要来自 HumanoidBench 和 ManiSkill
  - 判断：目标熵分组有效，且在不同套件上作用不同
- **折扣因子分组（K=9，即 HE-FastSAC）** ｜ 状态：已报告
  - 设置：把三组扩展到 3×3 九组
  - 结果：均值最终分数 0.875→0.887，均值 AUC 0.740→0.758；最终分数增益主要在 joystick 和 IsaacLab，HumanoidBench 有代价
  - 判断：折扣因子分组有效，与目标熵分组互补
- **部署组选择** ｜ 状态：已报告
  - 设置：按任务从同一次运行的 9 个组中选部署组，规则只用前三次评估
  - 结果：均值最终分数 0.887→0.901，均值 AUC 0.758→0.772；增益在 DMC 最大，HumanoidBench 上没有
  - 判断：可选增益，默认组已提供大部分收益
- **独立网络（共享数据）** ｜ 状态：已报告
  - 设置：每组有自己的 actor/critic，在共享 buffer 上训练，参数与更新计算为 9 倍
  - 结果：12 任务子集上均值最终分数 0.904，低于 HE-FastSAC 的 0.942；在 HumanoidBench 两个任务上回落到基线或更低
  - 判断：共享网络优于独立网络，且更省计算
- **同质行为（只保留联合训练）** ｜ 状态：已报告
  - 设置：默认组策略驱动所有环境，但仍做交叉混合重标注
  - 结果：12 任务子集上均值最终分数 0.912，低于 HE-FastSAC 的 0.942
  - 判断：异质采集与联合训练各贡献约一半增益
- **关闭重标注（每组只用自己数据）** ｜ 状态：已报告
  - 设置：每条转移只重标注给采集它的组
  - 结果：12 任务子集上均值最终分数 0.807，低于 FastSAC+RN+NR 的 0.870；论文称默认组比基线低 0.06
  - 判断：默认组需要其他组的经验，共享经验在此有益
- **仅变化探索噪声尺度** ｜ 状态：已报告
  - 设置：单策略在训练 rollout 中按环境循环使用三档噪声尺度，对应三个目标熵
  - 结果：12 任务子集上均值最终分数 0.858，不优于 FastSAC+RN+NR 的 0.870
  - 判断：调噪声不能替代多目标群体
- **网格敏感性** ｜ 状态：已报告
  - 设置：2×2、5×5、半范围、双范围四种网格
  - 结果：默认组在所有网格上都优于 FastSAC+RN+NR；组数影响小，范围影响大，双范围保留约 60% 增益
  - 判断：增益对网格选择稳健，但范围需要折中
- **换基学习器（HE-FlashSAC）** ｜ 状态：已报告
  - 设置：把九组群体加到 FlashSAC 上
  - 结果：12 任务子集上均值最终分数 0.949，高于 FlashSAC 的 0.932；但两个 joystick 任务上 FlashSAC 更高
  - 判断：增益不限于 FastSAC，但并非所有任务都占优
- **1-step 回报对照** ｜ 状态：已报告
  - 设置：在 12 任务子集上用 1-step 回报训练两个方法
  - 结果：两者都变差，但 HE-FastSAC 的增益至少与 3-step 时一样大
  - 判断：增益不依赖未校正的 n-step 回报
- **梯度对齐分析** ｜ 状态：已报告
  - 设置：估计组间期望梯度的余弦，并记录一次优化步是否对某组不利
  - 结果：critic 平均余弦 0.38、actor 0.50，所有组对平均为正；优化步对某组不利的比例略高于参考
  - 判断：目标不同但梯度不系统性冲突，支持共享网络
- **非并行或小环境数设定下的消融** ｜ 状态：未报告
  - 设置：论文未报告
  - 结果：材料未提供
  - 判断：无法判断方法在非大规模并行设定下的表现
- **语言模型任务上的消融** ｜ 状态：未报告
  - 设置：论文未报告
  - 结果：材料未提供
  - 判断：论文实验对象是连续控制模拟环境，未涉及语言模型任务

分析：消融阶梯说明增益不是来自某一个组件，而是来自“异质采集”和“联合训练”两半。独立网络保留异质采集但失去共享网络，同质行为保留联合训练但失去异质采集，两者都只拿到约一半增益；关闭重标注后默认组甚至低于基线，说明共享经验在这里是有益的，与 NGU 和集成方法中共享可能有害的观察相反。逐组分析显示九个组在群体内都比单独训练时好，长视野组提升最大（例如 $(-1, 0.995)$ 组最终分数从 0.641 升到 0.934），论文归因于共享 critic 把长视野价值与短视野价值一起学。梯度对齐分析给出机制上的旁证：组间梯度方向部分不同但平均不冲突。

**论文自述局限**

- n-step 目标中奖励仍来自采集转移的策略，带来轻微偏差；论文附录 H 实测未校正目标比 Retrace 目标低约 1.2%（HE-FastSAC）和 0.8%（FastSAC+RN+NR）个标准差。
- 网格范围需要折中：范围太小则各组目标相似、经验多样性不足，范围太大则组间共同训练收益变小；双范围只保留约 60% 增益。
- 条件向量 $c_g$ 原则上可取网格点之间的值，但论文未评估。
- 部署组选择是可选步骤，默认组已提供大部分增益；选择规则按套件不同，没有统一最优组。
- 在 joystick 套件上最终分数低于 FlashSAC；HumanoidBench 的 stair 和 DMC 的 HopperHop 上低于 FastSAC+RN+NR。
- 论文未明确列出其他自述局限；材料未提供非并行设定或语言模型任务上的验证。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在 56 个连续控制任务上，HE-FastSAC 用一套固定超参数和同一个组部署，均值最终分数 0.89、AUC 0.758，超过 FastSAC、FlashSAC、FastTD3。
- 每个组在群体内都比单独训练时表现更好，长视野组提升最大。
- 增益约一半来自异质采集、一半来自联合训练；关闭重标注会让默认组低于基线。
- 训练九个策略只比训练一个多 2% 到 11% 的时间。
- 默认组在 12 任务子集上与按任务扫描九种配置的最佳结果持平，且只需一次运行。

**结论成立的条件**

- 大规模并行模拟器与 replay buffer 的 off-policy 设定（4096 环境，HumanoidBench 128）。
- 连续控制 benchmark，56 个任务、5 个种子，归一化分数在 0 处截断。
- 网格为 $\bar{H}_g \in \{0.25, 0, -1\}\cdot|A|$、$\gamma_g \in \{0.97, 0.99, 0.995\}$，默认部署组为 $(0, 0.99)$。
- 基学习器为 FastSAC+RN+NR；换到 FlashSAC 也有增益，但 joystick 上不占优。

**仍不确定或未覆盖的部分**

- 非并行、小环境数或语言模型任务上的表现，论文未报告。
- 条件向量取网格点之间值的效果，论文未评估。
- 部署组选择规则在未见任务上的泛化，论文只给了固定任务上的结果。
- n-step 未校正回报的偏差在更大范围网格或更长视野下的影响，材料只给了 12 任务子集上的测量。
- HumanoidBench 的 stair 和 DMC 的 HopperHop 上性能下降的原因，论文未给出机制解释。

> **带走一句话**
>
> 在并行环境足够多时，把环境分给多个训练目标、共享网络与数据，比把所有环境押在一个目标上更划算——一次运行得到多个策略，且每个策略都比单独训练时更好。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.1 第 1 段 — “Its mean final score is 0.89, compared to 0.81 for FlashSAC, the best of the three published methods.” 支持：HE-FastSAC 在 56 个任务上均值最终分数 0.89，高于 FlashSAC 的 0.81
- **[S2]** 摘要 — “with one fixed hyperparameter set and the same group's policy deployed on every task” 支持：用一套固定超参数和同一个组部署到所有任务
- **[S3]** §3 Groups 段 — “We use K = 9 groups on the grid ¯Hg ∈ {0.25, 0, −1} · |A|, γg ∈ {0.97, 0.99, 0.995}” 支持：九组网格的具体取值
- **[S4]** §3 Cross-mixture relabeling 段 — “each sampled transition is assigned a group g′ drawn uniformly at random, independent of the group that collected it.” 支持：交叉混合重标注：每条转移随机分配给一个目标组
- **[S5]** §3 公式 (1) — “y = ˜r + γg′” 支持：critic 目标使用目标组 g' 的折扣因子与归一化奖励
- **[S6]** §4.4 第 1 段 — “HE-FastSAC trains nine policies in only 2 to 11% more time than FastSAC+RN+NR needs for one (Table 10).” 支持：训练九个策略只多 2% 到 11% 的时间
- **[S7]** §5.3 第 2 段 — “Both factors matter, as each of them alone gives about half of the gain in final score.” 支持：异质采集与联合训练各贡献约一半增益
- **[S8]** §5.3 第 3 段 — “the default group falls below FastSAC+RN+NR on average, although both factors are still present (Figure 6).” 支持：关闭重标注后默认组低于基线，说明需要其他组的经验
- **[S9]** §5.2 第 1 段 — “Every one of the nine groups reaches a higher final score inside the population than when it is trained alone (Figure 5b to d).” 支持：每个组在群体内都比单独训练时更好
- **[S10]** §5.1 第 1 段 — “HE-FastSAC matches both with the same default group on every task (Figure 5a), and it needs one run per task instead of nine.” 支持：默认组与按任务扫描九种配置的最佳结果持平，且只需一次运行
- **[S11]** §5.4 第 1 段 — “The number of groups, and with it the number of environments per group, has little influence, as four and 25 groups perform on par with our nine.” 支持：组数对结果影响小
- **[S12]** §5.4 第 1 段 — “the default group retains most of the gain with halved ranges and about 60% of it with doubled ranges.” 支持：网格范围影响较大，双范围只保留约 60% 增益
- **[S13]** §5.5 第 1 段 — “adding a population of nine groups to FlashSAC (Kim et al., 2026) also improves its AUC and final score (HE-FlashSAC in Table 11).” 支持：增益不限于 FastSAC，换基学习器也有效
- **[S14]** §5.5 第 1 段 — “On the two joystick tasks, however, FlashSAC with its own discount factor scores higher.” 支持：joystick 上 FlashSAC 更高，方法并非所有任务占优
- **[S15]** §5.3 第 4 段 — “A single policy that explores at three noise levels, matched to our three target entropies, performs no better than FastSAC+RN+NR (noise scales only in Figure 6).” 支持：仅变化探索噪声不能替代多目标群体
- **[S16]** 附录 H 第 1 段 — “The gain does not rely on the uncorrected return.” 支持：增益不依赖未校正的 n-step 回报
- **[S17]** 附录 H 第 2 段 — “The uncorrected target is lower than the Retrace target by 1.2% of this standard deviation for HE-FastSAC and by 0.8% for FastSAC+RN+NR.” 支持：未校正 n-step 回报的偏差量级
- **[S18]** 附录 G 第 2 段 — “The gradients of the groups of HE-FastSAC point in partly different directions, in the critic more than in the actor (Table 14).” 支持：组间梯度方向部分不同
- **[S19]** 附录 G 第 2 段 — “Nevertheless, no pair of groups conflicts, as ρgh is positive on average for every pair.” 支持：组间梯度平均不冲突，支持共享网络
- **[S20]** 附录 C 第 1 段 — “HE-FastSAC scores below FastSAC+RN+NR on HumanoidBench stair and on DMC HopperHop.” 支持：存在性能下降的任务
- **[S21]** 附录 C 第 3 段 — “The floor raises FlashSAC’s pooled mean AUC by 0.104 and moves no other row by more than 0.002, so it favors FlashSAC rather than HE-FastSAC.” 支持：归一化分数在 0 处截断偏向 FlashSAC
- **[S22]** §4.3 第 1 段 — “Picking the group that scored best in the evaluations before the one being scored (Appendix D) gives a small additional gain over the default group (Figure 4).” 支持：部署组选择带来小幅额外增益
- **[S23]** §4.2 第 2 段 — “In final score, the target entropies help most on HumanoidBench and ManiSkill, and the discount factors on joystick and IsaacLab, so we vary both.” 支持：目标熵与折扣因子分组在不同套件上作用不同
- **[S24]** §3 第 1 段 — “With a single group, it reduces to FastSAC+RN+NR.” 支持：K=1 时退化为基线，便于消融

**论文自述局限**

- n-step 目标中奖励仍来自采集转移的策略，带来轻微偏差；论文附录 H 实测未校正目标比 Retrace 目标低约 1.2%（HE-FastSAC）和 0.8%（FastSAC+RN+NR）个标准差。
- 网格范围需要折中：范围太小则各组目标相似、经验多样性不足，范围太大则组间共同训练收益变小；双范围只保留约 60% 增益。
- 条件向量 c_g 原则上可取网格点之间的值，但论文未评估。
- 部署组选择是可选步骤，默认组已提供大部分增益；选择规则按套件不同，没有统一最优组。
- 在 joystick 套件上最终分数低于 FlashSAC；HumanoidBench 的 stair 和 DMC 的 HopperHop 上低于 FastSAC+RN+NR。
- 论文未明确列出其他自述局限；材料未提供非并行设定或语言模型任务上的验证。

**建议后续验证**

- 在非大规模并行或小环境数设定下验证分组是否仍有增益。
- 在语言模型或其他非连续控制任务上验证方法是否适用。
- 评估条件向量取网格点之间值的效果。
- 在未见任务上验证部署组选择规则的泛化。
- 在更大范围网格或更长视野下测量未校正 n-step 回报偏差的影响。
- 调查 HumanoidBench stair 和 DMC HopperHop 上性能下降的原因。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
