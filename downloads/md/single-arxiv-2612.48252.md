# Test-Time Morphology Adaptation for Shared Model-Based Control

> 单篇精读 · SINGLE

**核心主张：**冻结网络只调身体嵌入：用世界模型预测误差在测试时适配新机器人形态

- 作者：Bingsheng Wei、Ziqing Zhou、Yuning Chen、Yuanjun Zhou、Zhongxue Gan、Chun Ouyang
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.RO
- 方向：VLA / LLM 基础 / WAM
- 任务：VLA · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48252v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

这篇论文面对的是一个很具体的工程场景：一个已经学会控制多种机器人身体的共享控制器，迟早要在训练时没见过的身体上行动。论文开篇举的例子是，硬件改版让行走机器人比原设计重了 50%，新质量从设计图纸上已知，但控制器从未在这种身体上行动过。如果每次改版都重新采数据、训练、调参，成本很高；形态感知控制器试图用同一个网络加身体描述来避免这笔开销。

问题在于，这类控制器通常把身体描述直接喂给网络后零样本部署，而描述到条件输入的映射是在训练身体上学出来的，一旦新身体超出训练范围，即使描述完全正确，性能也可能骤降。论文给出的实测是：面对质量增加 50% 的 walker，共享控制器零样本只拿到 133/1000 的回报。这解释了为什么值得读：它不满足于“共享一个网络”，而是追问部署时还能不能在不改权重的前提下，用少量交互把身体条件调对。

论文的切入点是基于模型的智能体多了一个信息源：世界模型在给定身体嵌入时预测下一状态，预测误差本身就说明某个嵌入是否解释当前身体，而且不需要奖励。作者把这一点和 DC-MPC 的规划器结合，提出 AdaMorph-MPC 与测试时形态适配 TTMA，目标是在 1,000 个控制步的交互预算内，只改身体嵌入、冻结全部网络权重，让共享控制器在新身体上恢复可用性能。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

从研究线看，这篇论文属于基于模型的强化学习与形态感知控制的交叉：它沿用 DC-MPC 的离散潜空间世界模型和规划器，把“多身体共享一个智能体”的条件化问题做成身体嵌入，再在测试时适配这个嵌入。它不是 VLA 式的视觉语言动作模型，也不是纯模型无关的策略共享方法；关键词里的 world model、fine-tuning、test-time 对应的是部署阶段如何用少量交互调整条件输入。

*任务设定：输入、输出与成功标准*

| 要素 | 材料中的设定 |
| --- | --- |
| 身体族 | walker 与 humanoid 两个族，族内共享运动学树，仅物理参数（连杆质量、段长）不同 |
| 训练身体 | 每族 5 个：default、heavy（质量×1.2）、lean（×0.8）、long-leg（腿段×1.2）、short-leg（×0.8），共 10 个 |
| 测试身体 | 每族 9 个留出身体：heavy/lean（×1.5/×0.6）、shin±、thigh±、leg±、leg asym，共 18 个；另有 12 个双因素组合变化身体 |
| 输入 | 当前本体感知观测 o、标称身体描述 d_b（运动学树，节点含关节类型、轴、质量与转动惯量、偏移长度、深度）、任务类型 |
| 输出 | 关节力矩动作；模型方法在评估时用规划器输出动作 |
| 成功标准 | 1,000 个模拟器步的一回合未折扣回报，上限 1,000；每身体每种子平均 5 次确定性评估回合 |
| 部署预算 | 新身体上最多 1,000 个控制步交互（每动作重复 2 个模拟器步，即 2,000 个转移），之后测回报 |

需要强调任务边界：所有身体保持各自族的运动学树，只做 walk 任务，没有增删关节，也没有跨族迁移。论文在结论里明确把“增删关节、更多任务、新身体族”列为未验证的扩展方向。因此这里的“新身体”指的是同一运动学结构下物理参数超出训练范围的身体。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有形态感知控制器大多把身体描述当作条件输入，训练完就零样本部署。问题不在描述是否准确，而在“描述→条件输入”这个映射只在训练身体上学过；新身体超出训练范围时，图编码器可能产出网络从未见过的嵌入，规划器据此选出的动作就会失准。论文的实测把这一点摆得很清楚：质量×1.5 的 walker 上零样本回报 133，而固定使用默认身体嵌入反而有 883。

另一条路线是用近期转移推断潜上下文，或者用奖励微调权重。前者仍依赖训练时学到的编码器映射，后者虽然绕开映射，却要在少量数据上更新大量权重。论文在相同 1,000 控制步预算下比较了这些做法：默认身体专家的奖励微调在 walker 上能追平 TTMA，但在 humanoid 上停在 225，比 TTMA 低 170 分；对共享网络做微调则两个族都稳定低于 TTMA。

**既有路线及其局限（按材料归纳）**

- 零样本条件化（如 URMA、SMP、MetaMorph 一类）：把身体描述直接喂给策略，部署时不改任何东西；材料中 URMA 与 SMP 在留出身体上 walker 平均仅 191 和 68，humanoid 不超过 2。
- 潜上下文推断（RMA、PEARL、上下文感知动力学模型等）：用近期转移让训练好的编码器推断上下文；仍依赖训练身体上学到的映射，材料未在本文设定下直接对比这类方法。
- 奖励驱动权重微调（TD-MPC2 式）：在新身体上在线更新权重；材料显示 1,000 步预算下 humanoid 上不可靠，且更新大量权重。
- 模型无关形态感知策略（URMA、SMP）：共享策略但不含动力学模型，无法用预测误差判断嵌入好坏；在本文训练预算下 humanoid 上几乎不学。
- 硬件条件策略（Chen et al. 2018）：在微调策略的同时估计硬件码；本文改为冻结权重、只适配身体嵌入。

> **缺口一句话**
>
> 共享控制器在训练范围外的新身体上，零样本条件化会因“描述→嵌入”映射外推失败而骤降，而奖励微调在少量交互下既昂贵又不可靠；缺的是一个冻结网络、只用少量交互就能把身体条件调对的部署协议。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改“身体嵌入”而不是改权重或改策略？论文的推演是：基于模型的智能体有一个模型无关策略没有的信号——世界模型在给定嵌入时预测下一状态，预测误差直接衡量这个嵌入是否解释当前身体，而且不需要奖励。既然所有学习组件都被同一个嵌入条件化，那么只动这个低维嵌入，就能同时改变预测动力学、奖励头、价值集成和策略先验，进而改变规划器选出的动作。这比更新大量权重更省数据，也比零样本外推更可控。

> **改动逻辑**
>
> 把“新身体适配”从“重新学一个映射或一组权重”改写成“在冻结模型里找一个能解释新身体转移的嵌入”。预测误差提供无奖励的拟合信号，少量 rollout 的回报提供选择信号；两个起点（图编码器嵌入与默认身体嵌入）互补：前者携带新身体描述但可能外推失真，后者是网络训练过的嵌入但不知道新身体。

> **借力点、代价与适用边界**
>
> 借力点是 DC-MPC 的离散潜空间世界模型和可微规划目标，以及一个判别项让预测误差真正依赖嵌入。代价是部署时需要 1,000 个控制步的探索性交互，且 rollout 用带噪声的策略先验，真机上可能摔倒。适用边界：同族、同运动学树、同任务；论文未验证增删关节、多任务或新身体族。分析还显示大部分增益来自两个起点的选择，而非梯度精修本身。

这里要区分论文的观察与推测。观察是：TTMA 在 18 个留出身体上把 walker 平均从 557 提到 761、humanoid 从 319 提到 395；不做梯度精修、只按回报在两个起点间选择，几乎达到同样水平（764 和 397）。推测是作者认为图编码器在训练范围外可能产出网络没见过的嵌入，因此默认身体嵌入是更好的起点；这一解释与 heavy、lean、leg+、leg asym 四个 walker 上 m^def 优于零样本的现象一致，但论文没有给出嵌入空间的直接可视化证据。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分两层：训练时让一个智能体在十个身体上联合学习，所有学习组件都被身体嵌入条件化；部署时冻结全部网络，只在新身体上用 1,000 个控制步适配这个嵌入。下面先交代输入输出，再按训练、条件化、判别项、测试时适配四步展开。

*AdaMorph-MPC 与 TTMA 的输入输出*

| 阶段 | 输入 | 输出/动作 |
| --- | --- | --- |
| 训练 | 十个训练身体上的回合数据、身体描述图、任务类型 | 联合训练图编码器、任务表、FiLM 超网络、观测编码器、动力学、奖励头、价值集成、策略先验 |
| 评估/部署规划 | 当前观测 o、身体嵌入 m | 规划器用 3 步梯度上升优化 3 步动作序列，执行第一个动作 |
| TTMA 适配 | 新身体描述 d、1,000 控制步交互、冻结网络 | 适配后的身体嵌入 m*，交给规划器 |
| TTMA-Sel | 同样 1,000 控制步交互、六个候选嵌入 | 按预测误差最低选出的嵌入，不用奖励、不做梯度步 |

**从训练到部署的操作步骤**

1. **步骤 1：图编码器把身体描述变成嵌入**：每个被驱动关节是一个图节点，带 12 个特征（关节类型 3、轴 3、连杆质量与对角惯量 4、到父连杆的偏移长度 1、深度 1）；边连到最近的有驱动关节的祖先。节点经两层感知机后做两轮消息传递（自身、父节点、子节点均值），再平均池化并线性映射到 88 维身体部分；任务部分 8 维来自四类任务的查找表，拼接成 96 维嵌入 m。
2. **步骤 2：用 FiLM 条件化所有学习组件**：观测编码器、动力学模型、奖励头、策略先验各有一个两层超网络，把 m 映射成缩放 α(m) 和偏移 β(m)，作用于指定层：激活 u 变成 (1+α)⊙u+β。价值集成把 m 与 z、a 拼接。超网络输出层初始化为零，训练从无调制网络开始。
3. **步骤 3：联合训练并加判别项**：每轮在每个训练身体上采一个回合，批量 384 条 5 步序列（humanoid 双倍份额）。世界模型损失是未来 5 个观测离散码的交叉熵加奖励平方误差；价值用 TD 损失；策略先验最大化价值估计。判别项对每条序列的第一个转移，比较正确嵌入与十个训练嵌入加两个随机嵌入的预测误差，做 softmax 分类，权重 0.5 并在前 200 轮从零线性增长。
4. **步骤 4：部署时 TTMA 从两个起点精修并选择**：冻结全部网络。起点一 m^gnn 是新身体描述经图编码器的嵌入，起点二 m^def 是族默认身体的嵌入，两者都用 walk 任务项。每个起点跑 5 轮：每轮用带噪声的策略先验 rollout 50 个控制步，记录回报，再对嵌入做 20 步 Adam 下降最小化预测误差加锚定项；保存回报最高的嵌入，最后再 rollout 一次评分。两个起点的最佳嵌入各做 200 步 rollout，选回报高者交给规划器。总计 1,000 控制步、200 个梯度步。
5. **步骤 5（可选）：TTMA-Sel 只用预测误差选择**：同样 1,000 控制步：在 m^gnn 和 m^def 下各做 10 次 50 步 rollout，收集 2,000 个转移；对六个候选（m^gnn 加族内五个训练身体嵌入）计算预测误差，选最低者规划。不做梯度步，不用奖励。

**公式**

```text
$J=\sum_{h=0}^{H-1}\gamma^{h}R_{\xi}(z_{h},a_{h},m)+\gamma^{H}\bar{Q}_{\psi}\big(z_{H},\pi_{\eta}(z_{H},m),m\big)$
```

**白话：**规划器在 3 步视野内，把每一步的预测奖励按折扣累加，再加上第 3 步之后由价值集成均值估计的剩余回报；动作序列用 3 步 Adam（学习率 0.05）梯度上升优化，每步后裁剪到 [-1,1]。身体嵌入 m 出现在奖励头、策略先验和价值集成里，所以改 m 会同时改变预测动力学和规划器选的动作。

**公式**

```text
$\mathcal{L}_{\mathrm{disc}}=-\log\frac{\exp\bigl(-\ell(m_{b})\bigr)}{\sum_{m^{\prime}\in\mathcal{M}}\exp\bigl(-\ell(m^{\prime})\bigr)}$
```

**白话：**对一条来自身体 b 的转移，用正确嵌入 m_b 的预测误差 ℓ(m_b) 与候选集 M 中其他嵌入的误差做 softmax 分类，要求正确嵌入的误差最小。M 含十个训练嵌入和两个每批新抽的随机嵌入；随机嵌入按训练嵌入的均值和两倍标准差采样，目的是把远离训练身体的嵌入误差抬高，让误差在训练范围外仍有信息。

**公式**

```text
$S(m;\mathcal{D})=\frac{1}{|\mathcal{D}|}\sum_{(o_{t},a_{t},o_{t+1})\in\mathcal{D}}\Big\|\tilde{z}_{t+1}(m)-\mathrm{enc}(o_{t+1},m)\Big\|^{2}_{\mathrm{avg}}$
```

**白话：**给定一批转移，用嵌入 m 编码当前观测、让动力学模型预测下一离散码的期望值，再与用同一个 m 编码真实下一观测得到的码比较，取平方误差的平均。注意 m 同时进入预测和目标编码，因为观测编码器也被 m 条件化；每个候选嵌入在自己的潜空间里评分。

**公式**

```text
$\mathcal{L}_{\mathrm{TTMA}}(m)=S(m;\mathcal{D}_{g})+\lambda_{\mathrm{body}}\|m_{\mathrm{body}}-m_{0,\mathrm{body}}\|^{2}_{\mathrm{avg}}+\lambda_{\mathrm{task}}\|m_{\mathrm{task}}-m_{0,\mathrm{task}}\|^{2}_{\mathrm{avg}}$
```

**白话：**TTMA 每轮最小化当前批转移的预测误差，同时用锚定项把身体部分和任务部分拉回起点 m_0，防止嵌入跑太远。λ_body=1、λ_task=0.1，学习率分别为 0.01 和 0.05；目标码每步用当前 m 重新编码但不传梯度。

> **贯穿例子：质量×1.5 的 heavy walker**
>
> 新身体是 walker 族里质量放大 1.5 倍的 heavy，超出训练范围（训练只到 ×1.2）。图编码器读入它的运动学树，节点质量和惯量项变大，输出 m^gnn；默认身体嵌入是 m^def。零样本直接用 m^gnn 规划，回报只有 133。TTMA 冻结网络，从 m^gnn 和 m^def 各跑 5 轮：每轮 50 步带噪声 rollout，记录回报，再对嵌入做 20 步 Adam 下降预测误差加锚定项；两个起点的最佳嵌入各做 200 步 rollout 比较，最终选出的嵌入交给规划器，回报升到 887。TTMA-Sel 则不做梯度步，只在六个候选里按预测误差选，walker heavy 上多数种子选了 default 或 heavy 训练嵌入，回报 941。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：walker 与 humanoid 两个族，每族 5 个训练身体、9 个留出身体，共 18 个留出身体；另有 12 个双因素组合变化身体。AdaMorph-MPC、URMA、SMP 各用约 5M 模拟器步联合训练十个身体（每身体平均 500K），URMA 用 PPO、SMP 用 TD3；DC-MPC 专家每身体最多 500 回合。所有方法五个随机种子。回报是 1,000 模拟器步一回合的未折扣和，上限 1,000；每身体每种子平均 5 次确定性评估回合，部署 rollout 不计入回报。

*表 2（节选）：18 个留出身体上的族平均回报（五种子均值±标准差）*

| 方法 | Walker 平均 | Humanoid 平均 | 部署交互 |
| --- | --- | --- | --- |
| DC-MPC 默认身体专家 | 601±41 | 232±59 | 无 |
| 零样本条件化 | 557±74 | 319±61 | 无 |
| 固定 m^def | 664±18 | 344±97 | 无 |
| TTMA | 761±30 | 395±109 | 1,000 控制步 |
| URMA | 191±33 | 1.1±0.0 | 无 |
| SMP | 68±47 | 1.7±0.2 | 无 |

数字解读：TTMA 把 walker 族平均从零样本的 557 提到 761，humanoid 从 319 提到 395；相对固定 m^def 的增益是 walker +97（95% 区间 [57,137]）、humanoid +50（[28,73]），两个族五个种子方向一致。TTMA 在全部 18 个身体上均值高于零样本，在 15 个身体上均值最高。逐身体看，零样本在 walker 的 shin±、thigh± 上仍有竞争力，但在 heavy、lean、leg+、leg asym 上很差；TTMA 把 heavy walker 从 133 提到 887、leg+ 从 151 提到 559。humanoid 上零样本在 shin+ 略高于 TTMA（522 对 520），leg asym 上 DC-MPC 专家 178 高于 TTMA 156。

> **读数字前先看条件**
>
> 这些数字有三个前提：第一，所有身体保持各自族的运动学树、只做 walk 任务，没有增删关节或跨族；第二，TTMA 用了 1,000 个控制步的部署交互，零样本、固定 m^def、DC-MPC 专家和 URMA/SMP 都没有用交互，所以表 2 不是同预算比较；第三，回报是模拟器里的 1,000 步未折扣和，部署 rollout 不计入，且评估用确定性规划器。同预算比较要看表 3。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持 TTMA 相对零样本的族平均提升；S2 支持相对固定 m^def 的提升及逐身体最高均值计数；S3 支持同预算下与奖励微调、网络更新的对比结论。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **判别项（discriminative term）** ｜ 状态：已报告
  - 设置：训练时去掉判别项，其余相同；在 18 个留出身体上评估零样本、固定 m^def、TTMA、TTMA-Sel
  - 结果：有判别项时 TTMA 为 761/395，无判别项为 692/268；无判别项时 humanoid 上 TTMA 不再超过零样本（268 对 269），TTMA-Sel 仍比零样本高 167/23；humanoid 训练回报 484±120 对 399±291
  - 判断：判别项主要让训练身体嵌入（默认起点和 TTMA-Sel 的五个候选）在新身体上更有用；walker 训练回报不受影响
- **两个起点与回报选择（TTMA 无精修）** ｜ 状态：已报告
  - 设置：跳过梯度步，只按 200 步选择 rollout 的回报在 m^gnn 与 m^def 之间选
  - 结果：walker 764±30、humanoid 397±112，与完整 TTMA 的 761/395 几乎相同；TTMA 减该变体的 95% 区间为 [-38,31] 和 [-15,11]
  - 判断：大部分增益来自两个互补起点的选择，而非梯度精修本身
- **单起点精修（表 4）** ｜ 状态：已报告
  - 设置：只从一个起点精修，不做两起点选择；起点包括零身体部分、训练身体平均、m^gnn、m^def
  - 结果：walker：118、588、593、651；humanoid：309、109、329、342；两起点 TTMA 为 761/395
  - 判断：两个起点互补，单起点都明显低于两起点选择
- **TTMA-Sel 候选数（2 对 6）** ｜ 状态：已报告
  - 设置：只用预测误差选择，候选为 m^gnn 加 m^def（2 个）或加族内五个训练嵌入（6 个）
  - 结果：2 候选 763/381，6 候选 799/386；6 候选比 2 候选 walker +35（[17,53]），humanoid +5（[-33,44]）
  - 判断：增加训练嵌入候选对 walker 稳定有益，主要来自 leg±；humanoid 变化不大
- **权重微调与网络更新（表 3）** ｜ 状态：已报告
  - 设置：同样 1,000 控制步：DC-MPC 专家奖励微调、共享网络加 m^def 微调、TTMA 同时更新观测编码器和动力学
  - 结果：DC+FT 771/225；Ours+FT 691/286；TTMA+net 782/368；TTMA 761/395
  - 判断：walker 上微调可追平 TTMA，humanoid 上 TTMA 明显更好；同时更新网络在 walker +21、humanoid -26
- **组合变化身体（表 6）** ｜ 状态：已报告
  - 设置：12 个同时改变质量与腿长的留出身体
  - 结果：TTMA 711/350，TTMA-Sel 762/341，固定 m^def 686/347，DC-MPC 专家 694/242；TTMA 比固定 m^gnn 高 190/71
  - 判断：在双因素变化上 TTMA 与固定 m^def 接近，TTMA-Sel 在 walker 上稳定超过 m^def 76 分
- **规划器替换（MPPI 换梯度优化）** ｜ 状态：材料缺失
  - 设置：DC-MPC 原用 MPPI 采样规划，本文换成 3 步 Adam 梯度上升
  - 结果：材料未给出两种规划器的直接对比数字
  - 判断：材料不足以判断该替换的独立影响
- **任务表其他条目、跨族迁移、增删关节** ｜ 状态：不适用
  - 设置：论文只训练 walk 条目，只做同族同运动学树
  - 结果：论文未做这些实验，结论中列为未来工作
  - 判断：这些设定下不存在可报告的消融

分析段落：消融的主线很清楚——增益的大头不是“梯度精修嵌入”，而是“在两个互补起点之间做选择”。完整 TTMA 与不做精修的版本在族平均上几乎相同，单起点精修都明显更差；TTMA-Sel 用预测误差代替回报做选择，walker 上甚至更高（799 对 761），humanoid 略低（386 对 395），而且不用奖励。判别项的作用是让训练身体嵌入在新身体上更可用：去掉它，humanoid 上 TTMA 不再超过零样本，TTMA-Sel 的增益也缩小。权重微调在 walker 上能追平，但在 humanoid 上 1,000 步不够；同时更新网络在 walker 上略好、humanoid 上变差，作者推测是 humanoid 权重更新数据不足。

**论文自述局限（结论节）**

- 所有身体保持各自族的运动学树并执行 walk 任务；增删关节、更多任务、新身体族是否适用未验证。
- TTMA 的 1,000 个控制步用带噪声的策略先验采集，真机上这些探索性 rollout 可能导致摔倒，需要回退控制器或有界动作等安全机制。
- 大部分增益来自嵌入选择，更丰富的起点与候选嵌入集合可能对离训练范围更远的身体有帮助。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 一个被身体嵌入条件化的 DC-MPC 智能体可以在十个 walker/humanoid 身体上联合训练；训练身体上 walker 族平均 957 与专家持平，humanoid 542 高于专家 304。
- 在 18 个留出身体上，TTMA 把零样本族平均从 557/319 提到 761/395，并稳定超过固定默认身体嵌入（+97/+50）。
- 同 1,000 控制步预算下，TTMA 在 walker 上与默认专家奖励微调持平（-10，区间含 0），在 humanoid 上高 170 分；对共享网络微调则两个族都低于 TTMA。
- 增益主要来自两个互补起点的选择；只用预测误差选择的 TTMA-Sel 在 walker 上达到 799，不用奖励。
- 判别项让训练身体嵌入在新身体上更有用；去掉后 humanoid 上 TTMA 不再超过零样本。

**结论成立的条件**

- 新身体与训练身体同族、共享运动学树，只改变质量、惯量或段长等物理参数。
- 任务相同（walk），身体描述是设计给出的标称描述。
- 部署时有 1,000 个控制步的交互预算，且允许带噪声的策略先验 rollout。
- 评估在模拟器中进行，回报为 1,000 模拟器步未折扣和，部署 rollout 不计入。
- 比较对象是同一训练预算下的模型无关形态感知策略、默认身体专家和同交互预算的权重微调。

**仍不确定或未覆盖的部分**

- 增删关节、多任务、跨身体族迁移是否适用，论文未做实验。
- 真机部署的安全性与摔倒风险，论文只提出需要安全机制，未验证。
- 规划器从 MPPI 换成梯度优化的独立影响，材料未给出对比。
- 嵌入空间为何在训练范围外失真的直接证据，论文只给出行为层面的解释与推测。
- TTMA-Sel 在 humanoid 上略低于 TTMA、组合变化身体上 TTMA 与固定 m^def 接近的原因，材料未进一步分析。

> **带走一句话**
>
> 当共享控制器遇到训练范围外的新身体时，冻结网络、用世界模型预测误差和少量 rollout 在两个互补身体嵌入之间做选择，往往比精修嵌入或微调权重更划算——但前提是同族、同任务，且允许一段探索性交互。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 4 句 — “On eighteen held-out bodies, TTMA raises the average return of zero-shot conditioning from 557 to 761 for walkers and from 319 to 395 for humanoids” 支持：TTMA 相对零样本条件化的族平均提升
- **[S2]** §4.3 表 2 后第 1 段 — “The gains are 97 points for walkers (95% interval $[57,137]$ ) and 50 points for humanoids ( $[28,73]$ ), and TTMA has the higher mean on all eighteen bodies.” 支持：TTMA 相对固定 m^def 的提升及在全部 18 个身体上均值更高
- **[S3]** §4.4 表 3 后“Weight updates”段 — “Its humanoid average does not improve (225 versus 232) and ends 170 points below TTMA ( $[19,320]$ ; consistent).” 支持：同预算下 TTMA 在 humanoid 上明显优于默认专家奖励微调
- **[S4]** §4.4 “Refinement and choice”段 — “TTMA without refinement, which chooses between the two starts by the returns of the selection rollouts alone, reaches almost the same family averages, 764 and 397” 支持：大部分增益来自两个起点的选择而非梯度精修
- **[S5]** §4.4 “Selection by prediction error”段 — “Compared with TTMA, TTMA-Sel is 38 points higher for walkers and 9 points lower for humanoids, and it uses no reward.” 支持：TTMA-Sel 只用预测误差选择即可达到可比回报
- **[S6]** §4.4 “Discriminative term”段 — “Without the term, the fixed $m^{\mathrm{def}}$ is lower in both families, most on humanoid bodies, where it falls below zero-shot conditioning (225 versus 269).” 支持：判别项让训练身体嵌入在新身体上更有用
- **[S7]** §1 Introduction 第 2 段 — “Given the correct description of the walker with 50% more mass, our shared controller obtains a return of 133 out of 1,000 (Section 4.3).” 支持：零样本条件化在训练范围外即使描述正确也会骤降
- **[S8]** §3.4 “Refinement from two starts”段 — “In total, TTMA uses 1,000 control steps, 200 gradient steps on $m$, and the measured return, changing no network weights.” 支持：TTMA 的部署预算与冻结权重设定
- **[S9]** §5 Conclusion 第 2 段 — “All our bodies keep the kinematic tree of their family and perform the walk task; training on bodies with added or removed joints, on further tasks, and on new families would show whether the adaptation carries over to such changes.” 支持：论文自述的适用边界与未验证扩展
- **[S10]** §5 Conclusion 第 2 段 — “TTMA also collects its 1,000 control steps with the noisy policy prior, and on a real robot these exploratory rollouts could cause falls, so they would need a safety mechanism such as a fallback controller or bounded actions.” 支持：真机部署的安全局限
- **[S11]** §4.2 Training Bodies 第 1 段 — “After training, evaluation with the planner gives family averages of $957\pm 17$ for the shared controller and $957\pm 10$ for the specialists on the walker bodies, and $542\pm 134$ and $304\pm 159$ on the humanoid bodies” 支持：训练身体上共享控制器与专家持平或更好
- **[S12]** §4.4 “Combined changes”段 — “TTMA-Sel improves consistently on the fixed $m^{\mathrm{def}}$ for walkers, by 76 points ( $[17,136]$ ), mostly on the two walkers with shortened legs.” 支持：组合变化身体上 TTMA-Sel 在 walker 上稳定超过固定 m^def

**论文自述局限**

- 所有身体保持各自族的运动学树并执行 walk 任务；增删关节、更多任务、新身体族是否适用未验证。
- TTMA 的 1,000 个控制步用带噪声的策略先验采集，真机上这些探索性 rollout 可能导致摔倒，需要回退控制器或有界动作等安全机制。
- 大部分增益来自嵌入选择，更丰富的起点与候选嵌入集合可能对离训练范围更远的身体有帮助。

**建议后续验证**

- 在增删关节、多任务或新身体族上验证 TTMA 与 TTMA-Sel 是否仍有效。
- 在真机或带安全约束的仿真中验证带噪声 rollout 的摔倒风险与回退控制器效果。
- 补充 MPPI 与梯度规划器的直接对比，分离规划器替换的贡献。
- 对嵌入空间做可视化或距离分析，直接检验“训练范围外图编码器嵌入失真”的解释。
- 在更大交互预算下比较 TTMA 与权重微调，确认 humanoid 上微调劣势是否只是预算不足。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Two-panel block diagram. Top panel, a single agent trained jointly on the ten training bodies: pictures of a walker and a humanoid are parsed into a kinematic graph, drawn for the walker as two separate chains of three joint nodes. A graph encoder turns the graph into the body part of the embedding, and the task type walk gives a task vector. Their concatenation m feeds FiLM blocks of the observation encoder, the latent dynamics, the reward head and the policy prior, and a concatenation block of the value ensemble. These networks feed a gradient planner with horizon 3, which outputs the action. A note says that during training the policy prior with exploration noise collects episodes on all ten bodies and all networks are trained jointly, and that the planner acts only at evaluation and deployment. Bottom panel, deployment on an unseen body: the frozen graph encoder applied to the nominal graph of the new body gives m-gnn, and the embedding of the default body gives m-def; these are the two starts. For each start, a loop of five rounds runs a rollout of 50 control steps with the policy prior, computes the prediction error S(m) of the frozen world model on the transitions, and takes 20 Adam steps on m anchored to its start; a final rollout follows. A 200-step rollout from the best embedding of each start decides which one is kept, and the kept embedding m-star is passed to the gradient planner. A note says that all networks stay frozen and only m changes, and that S(m) is the one-step prediction error of the world model conditioned on m. A dashed box describes the selection variant TTMA-Sel, which, with the same budget of 1,000 control steps, scores m-gnn and the five training-body embeddings by S(m) and keeps the lowest error, without reward or gradient steps.](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48252/fig-01.png)

*图 1：Figure 1. Overview of AdaMorph-MPC and TTMA. (a) Joint training on ten bodies. A graph encoder maps each kinematic graph to the body part of $m$ , conditioning the networks via FiLM or, for the value ensemble, concatenation. The noisy policy prior collects training data; the planner acts only at evaluation and deployment. (b) On an unseen body with frozen networks, TTMA refines the graph-encoder embedding $m^{\mathrm{gnn}}$ and default-body embedding $m^{\mathrm{def}}$ by gradient steps on the world model’s one-step prediction error $S(m)$ over policy-prior rollouts, compares the highest-return embedding from each start in 200-step rollouts, and plans with the better one. TTMA-Sel instead selects the candidate of lowest $S(m)$ . Two-panel block diagram. Top panel, a single agent trained jointly on the ten training bodies: pictures of a walker and a humanoid are parsed into a kinematic graph, drawn for the walker as two separate chains of three joint nodes. A graph encoder turns the graph into the body part of the embedding, and the task type walk gives a task vector. Their concatenation m feeds FiLM blocks of the observation encoder, the latent dynamics, the reward head and the policy prior, and a concatenation block of the value ensemble. These networks feed a gradient planner with horizon 3, which outputs the action. A note says that during training the policy prior with exploration noise collects episodes on all ten bodies and all networks are trained jointly, and that the planner acts only at evaluation and deployment. Bottom panel, deployment on an unseen body: the frozen graph encoder applied to the nominal graph of the new body gives m-gnn, and the embedding of the default body gives m-def; these are the two starts. For each start, a loop of five rounds runs a rollout of 50 control steps with the policy prior, computes the prediction error S(m) of the frozen world model on the transitions, and takes 20 Adam steps on m anchored to its start; a final rollout follows. A 200-step rollout from the best embedding of each start decides which one is kept, and the kept embedding m-star is passed to the gradient planner. A note says that all networks stay frozen and only m changes, and that S(m) is the one-step prediction error of the world model conditioned on m. A dashed box describes the selection variant TTMA-Sel, which, with the same budget of 1,000 control steps, scores m-gnn and the five training-body embeddings by S(m) and keeps the lowest error, without reward or gradient steps. ｜ 出处：https://arxiv.org/html/2612.48252v1/architecture.png*

![Gallery of the eighteen held-out walker and humanoid bodies standing on the floor at a common scale within each family.](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48252/fig-02.png)

*图 2：Figure S1. The eighteen held-out bodies (top: walker; bottom: humanoid), drawn standing on the floor at a common scale within each family. Heavy and lean change only mass and inertia, not the geometry, and look identical to the default body. The leg $\pm$ bodies exceed the training leg variants ( $\times 1.2$ , $\times 0.8$ ) by a further factor of about 1.17 and 0.75. Gallery of the eighteen held-out walker and humanoid bodies standing on the floor at a common scale within each family. ｜ 出处：https://arxiv.org/html/2612.48252v1/morph_gallery.png*

![Gallery of the ten training walker and humanoid bodies standing on the floor at a common scale within each family.](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48252/fig-03.png)

*图 3：Figure S2. The ten training bodies (top: walker; bottom: humanoid), drawn standing on the floor at a common scale within each family. Gallery of the ten training walker and humanoid bodies standing on the floor at a common scale within each family. ｜ 出处：https://arxiv.org/html/2612.48252v1/train_morph_gallery.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
