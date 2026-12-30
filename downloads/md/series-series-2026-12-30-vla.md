# VLA 方向下的运动结构量化与策略评估器决策审计

> 同方向串讲 · SERIES

**共同问题：**本期两篇论文同属 VLA 方向，但分别处理该方向中两个不同环节的“度量与验证”问题：论文 A 面对的是人类三维搬运轨迹的变异性常被当作噪声，缺少一套可解释、可统计检验的轨迹级指标来刻画方向结构与个体稳定性；论文 B 面对的是自动评估器被用来决定部署哪个机器人策略，但现有验证主要依赖与真实成功率的秩相关，无法回答评估器是否选对策略、错选代价多大以及人类参考本身有多确定。两篇工作共同指向一个方法论关切：在 VLA 相关流程中，如何用可核对、可解释的度量替代或补充粗粒度指标，并明确这些度量在什么条件下成立。

**包含论文（2 篇）：**

1. **论文 A：Revealing Structure in Movement Variability: A Multi-Domain Analysis of Human Upper-Limb 3D Transport Trajectories** — VLA · arXiv q-bio.NC
2. **论文 B：Selection Regret: Validating Automatic Evaluators for Robot Policies** — VLA · arXiv cs.RO

---

## 比较速览

| 比较维度 | 论文 A｜Revealing Structure in Movement Variability: A Multi-Domain Analysis of Human Upper-Limb 3D Transport Trajectories | 论文 B｜Selection Regret: Validating Automatic Evaluators for Robot Policies |
| --- | --- | --- |
| 任务与设定 | 分析人类三维手部搬运轨迹的变异性结构：31 名无已知运动障碍参与者、9 个半圆目标、每目标 10 次共 90 次试验，250 Hz 光学动作捕捉，仅分析搬运阶段，不含抓取；输出轨迹级可解释指标并用统计检验判断方向可分性。 | 审计自动评估器对机器人策略的部署选择：在 RoboArena（2,553 个双盲比较会话、5,106 个回合、七个策略）与 ArmnetBench（2,518 个操作员标注回合、七个策略、12 个任务）上，对八个开源评估器配置和一个 API 裁判计算冻结选择、选择遗憾及区间、胜者一致率与秩相关。 |
| 关键改动与机制 | 改“轨迹表示”环节：逐试验绕 z 轴旋转使起点到目标直线对齐 y 轴，用 lift/descend 速度极大值切分 initiation、travel、approach 三段，在 travel 阶段提取拟合平面角、路径幅度、速度偏度、最大速度等标量，再送入 participant × task 双因素 ANOVA、Levene 检验与 Tukey HSD。 | 改“验证对象”环节：把评估器分数与真实成功率的秩相关换成决策级审计，用 Bradley–Terry 模型从双盲成对比较构造冻结人类参考，在同一批重采样会话上配对计算评估器 top-1 选择、选择遗憾（参考赢家与被选策略的参考对数强度差）及胜者一致率，并做重加权、候选集变化、留出选择等稳健性检查。 |
| 实验协议与证据 | 以 Tukey HSD 两两比较中显著的比例作为可分性比例（每人每手 36 对目标，α=0.05）；报告单指标与组合指标的可分性比例及 ANOVA 效应量，例如拟合平面角右手 53.9%、左手 49.3%，平面角+偏度+持续时间右手 76.4%，替代组合最高 77.8%；论文明确未做分类或真实应用评估。 | 在 RoboArena 上报告冻结遗憾与 τ 区间，例如 RoboReward-4B 选 PG-diffusion 遗憾 0.182 [0.000,0.382]、τ=+0.619 [+0.143,+0.810]，SigLIP2-B/16 选 PG-binning 遗憾 3.125；在 ArmnetBench 上报告选错代价，例如 RoboReward-4B 选 π0 代价 12.5 [6.1,18.7] 点、Qwen2.5-VL-7B 选 SmolVLA 代价 32.6 [26.8,38.2] 点；并重建 36 个已发表相关系数，其中 25 个不能排除零相关。 |
| 成立条件与局限 | 结论限定于受控中心向外、半圆半径 25 cm、无遮挡的搬运任务；可分性比例是统计显著比例而非分类准确率，依赖 α=0.05、36 对比较与 30% 速度边界等设定；左手优势参与者仅 1 人，左右手数字不能直接当作左右利手对比；未在分类任务或真实应用中评估。 | 结论针对所运行的八个开源配置和一个 API 裁判，不延伸到整个模型家族；RoboArena 参考前两名拟合胜率仅 0.545，选第二名的代价小不能推广到赢家明显的基准；RoboArena 上的胜者一致率与遗憾是注册分析之后加入的探索性结果；每个发现只基于一个基准；参考赢家依赖评分者人群与加权方式，候选集变化后必须重跑审计。 |
| 不能说明什么 | 不能说明这些指标在参与者分类、运动障碍评估、康复或机器人生成中的实际性能；不能说明自然场景、有障碍或不同物体属性下的适用性；不能说明左手优势人群的统计结论；材料中没有生成模型实验结果。 | 不能说明世界模型或仿真器评估器的决策级表现（论文未评估世界模型，只对 SIMPLER 已发表结果做回顾性审计）；不能说明多相机视角的完整影响（具体数字在附录 O，现有材料未展开）；不能说明评估器在七个策略之外候选集上的选择稳定性；不能把 τ 高低直接读作部署安全性。 |

## 证据边界

两篇论文是同一 VLA 方向下处理不同环节的并行方案：论文 A 做人类三维搬运轨迹的变异性量化，论文 B 做机器人策略自动评估器的决策级审计。没有证据表明存在继承或引用关系。两篇的数据集、指标、预算与比较协议不同，不能排统一榜或给出综合评分；文中数字仅用于说明各自机制与成立条件，不构成跨论文排名。

- 继承箭头：不绘制（没有证据支持继承/引用关系）
- 排名政策：不排统一榜；不同协议、数据集与预算下的数字不直接横向比较。

---

## 论文 A｜Revealing Structure in Movement Variability: A Multi-Domain Analysis of Human Upper-Limb 3D Transport Trajectories

> **本篇主线：**用平面角、最大速度与偏度等可解释指标，量化三维搬运轨迹的方向可分性与个体稳定性。

- 方向：VLA
- 任务：VLA · arXiv q-bio.NC
- 原文链接：https://arxiv.org/abs/2612.47174v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

人类运动天然带有变异性：同一个动作重复两次不会完全相同。论文开篇即指出，这种变异性并非单纯误差，而是运动控制的基本属性，承载着运动系统的适应性与灵活性。问题在于，如何用一种既可解释又有信息量的方式量化三维任务中的运动变异性，学界尚无共识。

这一问题的现实意义在于：如果能把变异性压缩成少数可解释的轨迹级指标，就可能用于区分健康与病理运动、评估康复状态、刻画个体运动特征，并为生成式运动建模和机器人运动提供基础。论文明确把目标定位在“任务执行空间”而非神经或神经肌肉空间，希望找到能区分健康与病理运动的标记。

论文值得读的地方在于它没有停留在“轨迹是否笔直、速度是否钟形”这类定性描述，而是把静态几何量（拟合运动平面角、路径幅度）与动态量（最大速度、速度偏度）组合起来，用统计检验量化“不同方向的目标能否被显著区分”，并进一步考察个体内方差是否稳定。这为三维搬运任务中的变异性结构提供了一个可复用的分析框架。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 q-bio.NC（计算神经科学/运动控制）方向，同时标注 cs.RO 与 eess.SY，处在运动控制、生物力学与机器人学的交叉线上。它不训练策略网络，也不做机器人控制，而是对已有的人体运动捕捉数据做多域统计分析，回答“三维搬运轨迹的变异性有什么结构”。

具体任务设定是 center-out 搬运：31 名无已知运动障碍的参与者坐在标准化位置，把圆柱物体从中心起点搬到半圆上 9 个目标之一，半圆半径 25 cm，目标随机呈现，每个目标 10 次，共 90 次试验。分析只取搬运阶段（物体已被抓起之后），不考虑抓取动作；数据来自 250 Hz 光学运动捕捉系统，未使用 IMU 数据。

*任务设定与输入输出*

| 项目 | 内容 |
| --- | --- |
| 输入 | 31 名参与者的三维手部搬运轨迹（位置随时间变化），9 个目标 × 10 次重复 |
| 预处理 | 绕 z 轴旋转使起点到目标的直线对齐 y 轴；按升降分量速度极大值切分 initiation / travel / approach 三阶段 |
| 输出 | 每条轨迹的静态指标（拟合平面角、路径幅度）与动态指标（最大速度、travel 起始速度、偏度、时长） |
| 成功标准 | 指标能否在统计上显著区分不同目标方向（Tukey HSD 两两比较的可分性比例），以及个体内方差是否跨方向稳定 |

需要说明的是，论文的“成功标准”不是分类准确率，而是统计显著差异的比例（separability ratio）：对每个参与者、每只手、每个指标，在 9 个目标产生的 36 对两两比较中，统计显著的比例取平均。这一设定决定了后文所有数字的含义。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

论文在引言中梳理了既有路线：二维到达运动已有大量不变量研究（直线路径、钟形速度、Fitts 定律、三分之二幂律、等时性等），三维研究相对有限，且多聚焦于障碍物条件下的运动改变或随时间变化的精度/变异性。作者认为，缺少的是一种能把整条轨迹压缩成单个可解释数值、并能在不同方向之间做定量比较的变异性度量。

**既有路线及其局限**

- 二维不变量研究（Morasso 1981 等）：确立了直线路径与钟形速度，但主要停留在二维，三维方向变化下的变异性结构未被系统刻画。
- 三维障碍物研究（Grimme et al. 2012 等）：考察了等时性、平面性、运动基元分解，但重点是障碍物配置导致的运动改变，而非 center-out 方向依赖的变异性。
- 随时间变化的变异性/精度分析（Messier & Kalaska 1999 等）：关注最大速度、加速度出现位置的空间分布椭圆，而非把整条轨迹概括为少数轨迹级指标。
- 肌肉协同方法（Zhao et al. 2021）：用 EMG 非负矩阵分解量化变异，能捕捉个体内外效应，但依赖肌电数据，不在任务执行空间。
- 时间序列对齐方法（DTW、LCS）：论文在讨论中明确提到，这类方法只优化时间对齐，无法控制轨迹内在的位置与方向信息。

> **缺口一句话**
>
> 现有工作要么停留在二维、要么聚焦障碍物或随时间变化的精度，缺少一套在三维 center-out 搬运任务中、把整条轨迹压缩为可解释单值指标、并能定量比较不同方向变异性的框架。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的改动点不在数据采集，也不在分类器，而在“如何表示一条轨迹”。它选择把每条轨迹概括为少数几个有物理含义的标量：静态的拟合运动平面角与路径幅度，动态的最大速度、travel 起始速度与速度偏度。这样做的理由是：这些量分别对应路径几何与时间动力学，且不直接依赖目标位置本身（旋转归一化后），因此可以跨方向比较。

> **改动逻辑**
>
> 与其比较整条时间序列（需要对齐、难以解释），不如先旋转到共同参考系，再用“平面角 + 最大速度”这类静态与动态互补的标量刻画轨迹；然后用统计检验看这些标量能否区分目标方向。这样得到的不是黑箱相似度，而是可解释、可迁移到其他研究的运动特征。

> **借力点、代价与适用边界**
>
> 借力点：旋转归一化保留了目标方向信息之外的个体特征，避免了平均或归一化把个体特性抹掉；平面拟合与速度偏度都有明确的几何/统计含义。代价：把轨迹压成单值会丢失时间序列细节；偏度只用三个时间点（30% 最大速度、最大速度、再降到 30%）计算，是启发式选择；可分性依赖 Tukey HSD 的显著性，受样本量与多重比较影响。适用边界：简化、受约束的 center-out 实验设置，无预测性验证，未在分类任务或真实场景中评估。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法链条是：旋转归一化 → 阶段切分 → 计算静态与动态指标 → 统计检验（Levene、双因素 ANOVA、Tukey HSD）→ 组合指标的可分性。下面按步骤展开，并给出公式与贯穿例子。

**从原始轨迹到可分性比例**

1. **旋转归一化**：对每次试验，绕 z 轴旋转数据，使起点到该次目标的直线对齐 y 轴；z 值不变。旋转使用每次试验的精确目标位置，避免平均或归一化造成对齐误差。旋转后，y 方向是主搬运方向，x 方向是相对直线的偏转。
2. **阶段切分**：把旋转后的运动分解为 transport 基元（y 速度分量）与 lift/descend 基元（x 与 z 速度分量的斜边）。用升降分量速度的极大值（对应升降位置曲线的转折点）界定 initiation、travel、approach 三阶段。travel 阶段内曲线扭转最小，代表平面性最好。
3. **计算静态指标**：拟合平面角：对 travel 阶段（或速度超过 30% 最大速度到再次低于 30% 之间）的中心化轨迹点做 SVD，前两列张成拟合平面，第三列为法向量；零角定义为垂直平面，绕 y 轴向右为正、向左为负。路径幅度：曲线到 y 轴的最大欧氏距离。
4. **计算动态指标**：最大速度取 transport 分量；travel 起始速度取 travel 阶段开始时的速度；偏度对 transport 速度曲线计算 Fisher-Pearson 系数，但只用三个时间点：首次达到 30% 最大速度、达到最大速度、再次低于 30% 最大速度。30% 边界是启发式选定的，依据是最大化每人各目标间显著差异的比例。
5. **统计检验**：Levene 检验检查每个参与者不同目标间方差是否齐性；双因素 ANOVA（因素：participant、task 及交互）检验主效应与交互；Tukey HSD 对每个参与者、每只手、每个指标做 36 对目标两两比较，显著比例取平均得到可分性比例。显著性水平统一为 α=0.05。

**公式**

```text
$\tau_{t}=\frac{(\dot{p}\times\ddot{p})\times\dddot{p}}{ | \dot{p}\times\ddot{p} | ^{2}}$
```

**白话：**白话解释：τ_t 是时刻 t 的轨迹扭转（torsion），由位置曲线 p 的一阶导（速度）、二阶导（加速度）、三阶导（加加速度）的叉积组合而成，分母是速度与加速度叉积模的平方。它衡量曲线偏离平面的“扭转”程度；travel 阶段 τ 最小，说明运动近似在一个平面内。

> **贯穿例子：一次右手向目标 8 的搬运**
>
> 假设参与者 25 用右手把物体从中心搬到半圆右侧的目标 8。原始轨迹先绕 z 轴旋转，使起点到目标 8 的直线对齐 y 轴。旋转后，y 速度呈钟形，升降分量速度有两个极大值，据此切出 travel 阶段。对 travel 阶段的点做 SVD，得到拟合平面角（比如一个小的正角）和路径幅度（曲线到 y 轴的最大距离）。transport 速度曲线在 30% 最大速度处取三个时间点，算出偏度（右利手多为正值，表示加速快于减速）。最后，把这个参与者的目标 8 与其余 8 个目标做 Tukey HSD 两两比较，统计显著的对数计入可分性比例。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：31 名参与者、9 个目标、每目标 10 次，共 90 次试验；分析只用光学运动捕捉数据（250 Hz）。统计检验的显著性水平为 α=0.05。主结果围绕“哪些单指标和组合指标能显著区分目标方向”展开。

*单指标可分性比例（%，材料表 2）*

| 指标 | 左手 | 右手 |
| --- | --- | --- |
| 拟合平面角 | 49.3 | 53.9 |
| x 方向偏转 | 48.8 | 53.1 |
| 路径幅度 | 17.2 | 24.0 |
| 偏度 | 19.2 | 22.7 |
| travel 起始速度（transport） | 38.4 | 33.0 |
| travel 结束速度（transport） | 7.2 | 7.3 |
| 最大速度（transport） | 43.7 | 43.8 |
| 时长指标 | 44.7 | 45.2 |

*组合指标可分性比例（%，材料表 3 选摘）*

| 组合 | 左手 | 右手 |
| --- | --- | --- |
| 角度 + 最大速度（transport） | 68.7 | 71.0 |
| x 偏转 + 时长 | 71.2 | 74.0 |
| 角度 + 偏度 + 最大速度（transport） | 72.8 | 75.7 |
| x 偏转 + 偏度 + 最大速度（transport） | 74.2 | 76.9 |
| x 偏转 + 偏度 + 时长 | 74.9 | 77.8 |

数字解读：单指标中拟合平面角最强（右手 53.9%），最大速度次之（约 43.8%），travel 结束速度几乎无区分力（约 7%）。静态与动态组合把可分性推到 70% 以上；再加入偏度，最高达到 77.8%（x 偏转 + 偏度 + 时长，右手）。论文摘要给出的“从 72.6% 提升到 76.4%”对应的是加入偏度前后的平均可分性。ANOVA 显示所有指标都存在显著的 participant、task 及交互效应；最大速度与起始速度对 participant 的效应最大（ω²>0.73），拟合平面角对 task 的效应最大（ω²>0.60）。

> **读数字前先看条件**
>
> 这些可分性比例是 Tukey HSD 两两比较中显著对数的平均，不是分类准确率；它依赖样本量、多重比较和 α=0.05 的设定。论文自己提醒，p 值转成的二值结果“只应作为指导”，用于揭示潜在趋势。此外，可分性主要来自同侧目标与其余目标的区分，非同侧目标之间未必可分。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持单指标中拟合平面角最强；S2 支持组合指标可达 77.8%；S3 支持摘要中 72.6% 到 76.4% 的提升表述。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **单指标 vs 组合指标** ｜ 状态：已报告
  - 设置：比较拟合平面角、最大速度、偏度等单指标与两两/三三组合的 Tukey HSD 可分性比例
  - 结果：单指标最高为拟合平面角右手 53.9%；角度+最大速度平均 69.8%；加入偏度后主指标组合平均 74.3%，替代指标组合平均 76.4%，最高 77.8%
  - 判断：静态几何量与动态速度量互补，偏度提供额外区分信息
- **transport 分量 vs lift/descend 分量 vs 总速度** ｜ 状态：已报告
  - 设置：对起始速度、结束速度、最大速度分别用 transport、lift/descend、总速度计算可分性
  - 结果：transport 分量可分性最高（最大速度 43.7/43.8），lift/descend 很低（11.6/18.4），总速度低于纯 transport（42.7/43.3）
  - 判断：方向信息主要编码在 transport 分量；升降分量引入的随机因素会抵消部分方向信息
- **主指标 vs 替代指标（角度 vs x 偏转；最大速度 vs 时长）** ｜ 状态：已报告
  - 设置：比较拟合平面角与 x 方向偏转、最大速度与时长指标的单指标及组合可分性
  - 结果：单指标角度优于 x 偏转（53.9 vs 53.1），但组合中 x 偏转更优；时长在单指标和组合中都优于最大速度
  - 判断：替代指标在组合中编码了额外任务可分性信息，但 x 偏转的方差齐性较差（9 名参与者异方差）
- **方差齐性（Levene 检验）** ｜ 状态：已报告
  - 设置：对每个参与者、每只手、每个指标检验不同目标间方差是否齐性
  - 结果：多数指标多数参与者方差齐性；x 偏转有 9 名参与者（约 29%）异方差，其他指标仅少数例外且无系统模式
  - 判断：多数指标适合进一步随机分析；x 偏转用于简化建模时需谨慎
- **个体间分类/预测性验证** ｜ 状态：未报告
  - 设置：用这些指标做个体分类或真实场景预测
  - 结果：材料未报告此类实验；论文明确说“在缺乏预测性验证的情况下，所提指标未在分类任务或真实应用中评估”
  - 判断：指标的可分性只在统计检验层面成立，尚未验证其分类或预测性能
- **左利手群体的统计效力** ｜ 状态：已报告
  - 设置：按 EHI 划分左右利手，比较偏度等指标
  - 结果：仅 1 名强左利手参与者（EHI -70），3 名双手通用；左利手结论仅基于单人
  - 判断：左利手相关发现只能视为趋势，不能作为群体结论

分析段落：消融的核心信息是“互补性”。静态的平面角负责方向区分的主力，动态的最大速度补充时间信息，偏度再补上速度曲线不对称性；三者组合把可分性从单指标的约 54% 推到约 77%。同时，transport 分量明显优于 lift/descend 分量，说明升降动作在各目标间相似，方向信息主要在搬运分量里。替代指标（x 偏转、时长）在组合中表现更好，但 x 偏转的异方差问题限制了其用于简化建模。需要强调，这些“消融”是统计可分性的比较，不是模型组件移除实验；论文没有做分类器层面的消融。

**论文自述局限**

- EHI 分布中双手通用和弱右利手比例偏高，仅 1 名强左利手，左利手结论的表达力有限。
- 实验是简化、受约束的 center-out 设置，无预测性验证，指标未在分类任务或真实应用中评估，对自然运动的适用性不确定。
- 为减少误差，只用了光学运动捕捉数据而非 IMU 数据，并人工检查了旋转后轨迹的对齐。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 三维 center-out 搬运轨迹保留了钟形速度、局部等时性与平面性等经典特征，但中心与最外侧目标出现系统性偏离直线的“逃逸”模式。
- 拟合平面角是单指标中区分目标方向最强的量（右手 53.9%），最大速度次之；两者组合平均可达 69.8%。
- 加入速度偏度后，组合可分性平均从 72.6% 提升到 76.4%，最高达 77.8%（x 偏转 + 偏度 + 时长，右手）。
- 右利手参与者在双手上多呈正偏度（加速快于减速），唯一左利手参与者呈负偏度；个体内方差在多数指标和参与者上跨方向稳定。

**结论成立的条件**

- 31 名无已知运动障碍的参与者、9 个半圆目标、每目标 10 次、半径 25 cm 的简化 center-out 设置。
- 只分析搬运阶段，不含抓取；只使用 250 Hz 光学运动捕捉数据。
- 可分性比例基于 α=0.05 的 Tukey HSD 两两比较，是统计显著比例而非分类准确率。
- 左利手结论仅基于 1 名参与者，只能视为趋势。

**仍不确定或未覆盖的部分**

- 指标在分类任务、病理运动区分、康复评估或真实场景中的表现未验证。
- 偏度只用三个时间点计算，30% 边界是启发式选择，其稳健性未系统检验。
- 个体间差异是否能用这些指标做分类，论文留作未来工作。
- 与同方向其他工作的比较需与其他篇的证据对照后再比较，本篇材料不足以做跨论文排名。

> **带走一句话**
>
> 在三维搬运任务中，把轨迹压成“平面角 + 最大速度 + 偏度”这类可解释标量，就能在统计上显著区分大部分目标方向，并揭示个体内方差的稳定性；但这一结论目前只在受约束的实验设置和统计检验层面成立，尚未经过分类或真实场景验证。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.4 表 2 前段落 — “When choosing a single measure, the highest statistically significant differentiability between different tasks could be observed for the angles of the fitted planes.” 支持：单指标中拟合平面角区分目标方向最强
- **[S2]** §4.4 表 3 后段落 — “An additional increase of the separability ratio could be achieved when further including the velocity skewness. Then, up to 77.8% could be reached.” 支持：加入偏度后组合指标最高可达 77.8%
- **[S3]** 摘要 — “Incorporating the asymmetry of the velocity profile further increased average separability from 72.6% to 76.4%.” 支持：摘要中给出的平均可分性提升数字
- **[S4]** §2.1 第 2 段 — “The original measurement setup combined a state-of-the-art optical motion-capture system with a portable inertial measurement unit (IMU). In the present study, only the data from the stationary system are utilized, captured at a sampling rate of 250 Hz.” 支持：数据来源与采样率
- **[S5]** §2.1 第 3 段 — “They were instructed to three-dimensionally transport a cylindrical object from a central start position to one of nine predefined targets arranged on a semi-circle with a radius of 25 cm (center-out).” 支持：实验任务设置：9 个目标、半圆半径 25 cm
- **[S6]** §2.3 公式段 — “$\tau_{t}=\frac{(\dot{p}\times\ddot{p})\times\dddot{p}}{ | \dot{p}\times\ddot{p} | ^{2}}$” 支持：轨迹扭转（torsion）的定义公式
- **[S7]** §2.4.2 偏度段 — “The skewness is then calculated from the distribution of three time values: the one where 30% of the maximum is reached for the first time, the one where the maximum transport velocity is reached, and the one where it falls under 30% again.” 支持：偏度只用三个时间点计算
- **[S8]** §3.4.2 ANOVA 段 — “The largest overall effects have been found for maximum velocity as well as start velocity for the factor participant ( $\omega^{2}>0.73$ ), followed by the factor task ( $\omega^{2}>0.35$ ), and their interaction ( $\omega^{2}>0.22$ ).” 支持：ANOVA 中最大速度与起始速度对 participant 效应最大
- **[S9]** §4.4 表 2 后段落 — “For the velocity measures, the transport component carried the most differentiability information, except in the case of the travel phase end velocity, which in general showed the lowest extent of separability, possibly even attributed to random effects.” 支持：transport 分量区分力最强，travel 结束速度最弱
- **[S10]** §4.5 Limitations 第 1 段 — “Considering that there was only one strong left-handed participant, the expressiveness about left-handedness in this study is limited, although it might represent tendencies.” 支持：左利手结论表达力有限
- **[S11]** §4.5 Limitations 第 3 段 — “Under these experimental conditions, and in the absence of predictive validation, the proposed metric has not been evaluated in classification tasks or real-world applications.” 支持：指标未在分类任务或真实应用中评估
- **[S12]** §4.4 表 2 前段落 — “In general, the determined $p$ values, which were then translated to binary representations, should only be interpreted as guidelines that can support in exposing potential tendencies of the underlying motion principles.” 支持：p 值二值化结果只应作为趋势指导
- **[S13]** §3.4.1 第 1 段 — “While for most measures, this only concerns a small number of participants, the x deflection showed nine exceptional participants for each hand ( $\sim 29\%$ ).” 支持：x 偏转的异方差参与者比例约 29%
- **[S14]** §3.3.2 偏度段 — “The median of medians of all single trials from all right-handed participants was 0.086 for the left hand and 0.090 for the right hand, respectively.” 支持：右利手参与者偏度中位数多为正值
- **[S15]** §3.3.2 偏度段 — “Interestingly, the left-handed participant mainly showed negative skewness values for both hands.” 支持：唯一左利手参与者偏度主要为负
- **[S16]** §4.4 组合段 — “The highest separability for a combination of two main measures could be achieved when merging the (static) angle with a (dynamic) velocity property, particularly the maximum velocity, namely averaged 69.8%.” 支持：角度+最大速度组合平均可分性 69.8%
- **[S17]** §4.4 组合段 — “The combination of the alternative static and dynamic measures (x deflection and duration) could even slightly increase the separability, up to an average of 72.6%.” 支持：替代指标组合平均可达 72.6%
- **[S18]** §4.4 组合段 — “Examinations showed that the combination of the static property angle or x deflection with the dynamics property of maximum velocity or duration could be augmented by a dissimilar dynamics property, namely the skewness, for achieving separability ratios of averaged 74.3% for the main measures and averaged 76.4% for the alternative measures.” 支持：加入偏度后主指标组合平均 74.3%、替代指标组合平均 76.4%
- **[S19]** §4.4 表 2 后段落 — “This means that the duration seems to encode further task separability information than the velocity measures.” 支持：时长指标在组合中优于最大速度
- **[S20]** §4.4 方差齐性段 — “On the contrary, the alternative measure of x deflection exposed nine participants without homoscedasticity, so that the suitability of this measure for further stochastic analysis or simplified modelling is limited.” 支持：x 偏转异方差限制了其用于简化建模

**论文自述局限**

- EHI 分布中双手通用和弱右利手比例偏高，仅 1 名强左利手参与者，左利手结论的表达力有限。
- 实验是简化、受约束的 center-out 设置，无预测性验证，指标未在分类任务或真实应用中评估，对自然运动的适用性不确定。
- 为减少误差只使用光学运动捕捉数据而非 IMU 数据，并人工检查了旋转后轨迹的对齐。

**建议后续验证**

- 在独立数据集或更多参与者（尤其是左利手群体）上复现可分性比例，检验结论的泛化性。
- 用这些指标训练分类器，做目标方向分类或个体识别，检验统计可分性是否转化为预测性能。
- 在病理运动或康复场景中验证指标能否区分健康与异常变异性。
- 系统检验偏度计算中 30% 边界的选择对结果的影响，并比较不同边界或全曲线偏度的稳健性。
- 在含障碍物或更自然的搬运任务中检验指标是否仍然有效。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47174/fig-01.jpg)

*图 1：Figure 2: Experimental set-up and semi-circle composition of the targets for the center-out tasks. While seated, the participants were asked to perform 3D transportation tasks to one of nine randomized target locations (10 per target) after an acoustic start signal, visually announced in the projection. ｜ 出处：https://arxiv.org/html/2612.47174v1/DSC_7358.JPG*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47174/fig-02.png)

*图 2：Figure 3: Schematic representation of a typical velocity curve and the separation into motion phases. Based on the decomposition of rotated movements into primitives, the trajectories are split into an initiation, travel, and approach phase. In the travel phase, delimited by the maxima of the transport primitive velocity (after rotation, this corresponds to the Cartesian y velocity), curve torsion is minimal, representing planarity. ｜ 出处：https://arxiv.org/html/2612.47174v1/MovementPhases.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47174/fig-03.png)

*图 3：Figure 4: Histogram of EHI scores. The handedness laterality was determined for all participants by means of the 10-item EHI questionnaire. Cut-off scores for right- and left-handedness were set to $\pm 40$ . ｜ 出处：https://arxiv.org/html/2612.47174v1/handedness_histogram_10categories.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47174/fig-04.png)

*图 4：Figure 5: Distributions of all participants’ medians of x-y-plane linear regression coefficients over targets, quantifying straightness of transport paths (left hand and right hand); only right-handed participants (EHI $\geq$ 40). ｜ 出处：https://arxiv.org/html/2612.47174v1/y_over_x_Regression_allR.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47174/fig-05.png)

*图 5：Figure 6: Movement paths before rotation of a representative participant (participant 25), in 3D and in the x-y-plane, both hands. Trial paths belonging to the same task target have the same color. ｜ 出处：https://arxiv.org/html/2612.47174v1/palmTrial_P25.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47174/fig-06.png)

*图 6：Figure 7: Distributions of all participants’ torsion medians over targets. Trajectory torsions were first calculated for the travel phase of each trial and averaged by mean of trials. The left- and right-hand movement distributions of only right-handed participants (EHI $\geq$ 40) are depicted. A pattern from the left to the right targets is visible, which is mirrored between left and right-hand movements, and can be unified as a pattern from ipsi- to contralateral tasks. ｜ 出处：https://arxiv.org/html/2612.47174v1/allRsubjects.png*

---

## 论文 B｜Selection Regret: Validating Automatic Evaluators for Robot Policies

> **本篇主线：**用选择遗憾审计自动评估器：排名相关不等于选对策略。

- 方向：VLA
- 任务：VLA · arXiv cs.RO
- 原文链接：https://arxiv.org/abs/2612.47170v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

真实机器人上测试策略慢且贵，于是自动评估器被用来决定部署哪个策略。论文指出，十三个月内出现了十一种这类系统，它们用奖励模型、VLM 裁判、世界模型或 real-to-sim 模拟器给策略打分。问题在于：这些评估器通常只用与真实成功率的排名相关来验证，而排名相关并不回答“它选中的策略是不是最好的、选错要付多少代价”。

论文用 Kendall τ 说明这个缺口：七个策略有 21 对，交换前两名只错一对，τ=(20−1)/21=0.905；交换后两名得到同样的 τ，但选中的策略不变。也就是说，同样的排名相关可能对应完全不同的部署代价。论文还统计了九篇评估器论文中的 82 个相关系数，其中 36 个跨四个以上独立策略，25 个无法排除零相关。

因此这篇论文值得读的地方在于：它把验证对象从“评估器分数与真实结果的排名相关”改成“评估器支持的那个部署决策及其代价”，并在两个真实机器人基准上对八个开放权重评估器配置做统一输入下的审计。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 VLA/机器人策略评估这条线，具体任务是：给定一个自动评估器（奖励模型、VLM 裁判、相似度打分器等）和一组候选机器人策略，审计它“会部署哪个策略、这个选择比人类参考选出的最好策略差多少、这个差距有多不确定”。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 每个评估器对每个 episode 的分数；RoboArena 的 5,106 个 episode、七个策略；ArmnetBench 的 2,518 个 rollout、七个策略 |
| 输出 | 评估器的全数据选择（frozen pick）、选择遗憾及其 95% 区间、赢家一致率、留出遗憾、重加权参考下的结果 |
| 成功标准 | 选中的策略相对人类参考赢家的代价小且区间可解释；参考本身的不确定性被报告；选择在重采样、重加权和候选集变化下被检查 |

论文的参考不是单一“真值”：RoboArena 上用双盲人类成对比较拟合 Bradley–Terry 强度作为参考；ArmnetBench 上用现场操作员的严格成功率作为参考。论文明确说，与人类排名一致的主张必须说明是哪些评分者、如何加权。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，排名相关只说明整体排序的统计关联，不说明 top-1 选择是否正确，也不说明选错的代价。第二，已发表的相关系数大多建立在少量策略上，36 个跨四个以上独立策略的系数中有 25 个无法排除零相关。第三，即使排名相关高，参考本身也可能接近平局：RoboArena 参考中第一名对第二名的拟合胜率只有 0.544，且一个评分者贡献了 53.7% 的会话。

**既有路线及其局限**

- 奖励模型与 VLM 裁判：用与真实成功率的排名相关验证；相关高不保证 top-1 选对，也不给出选错代价。
- 世界模型与 real-to-sim 模拟器：生成自己的 episode，无法在本文的录制 trial 上直接打分；论文只在附录 J 用其已发表成功率做回顾性审计。
- SIMPLER 的 MMRV：按真实性能差距加权排名错误，但论文指出 MMRV 与部署者实际支付的 top-1 代价回答不同问题。
- R2S-Eval 等成对比较方法：用 Bradley–Terry 把偏好变成排名；本文沿用同一模型，但把审计推进到策略选择层面。
- 已发表验证的统计报告：多数论文不量化选择决策本身的不确定性，且部分系数只覆盖少量策略。

> **缺口一句话**
>
> 自动评估器被用来选策略，却只用排名相关验证；排名相关不告诉你它选中的策略是不是最好，也不告诉你选错要付多少代价。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“验证环节”而不是改评估器本身：不提出新的打分模型，而是把评估器的输出接到一个决策级审计上。理由是部署者真正关心的是 top-1 选择及其代价，而排名相关把 top-1 错误和底部错误混在一起。审计把三件事分开报告：选哪个策略、这个选择在人类参考下损失多少、这个选择在重采样下有多稳定。

> **改动逻辑**
>
> 如果评估器的用途是“选一个策略部署”，那么验证就应该在“选择”这个动作上做：报告 frozen pick、selection regret 及其区间、winner agreement，并检查参考人群和候选集变化。这样，排名相关高但 top-1 选错的评估器会被直接暴露。

> **借力点、代价与适用边界**
>
> 借力点：沿用 Bradley–Terry 把成对偏好变成策略强度，用配对 bootstrap 给遗憾和赢家一致率区间，并复用 RoboArena 的双盲人类比较作为参考。代价：需要人类参考标签和逐 episode 分数；参考人群的加权方式会改变赢家；审计结论依赖候选集，换候选集要重跑。适用边界：论文只覆盖两个基准、七个相关策略和一个机器人本体；世界模型和模拟器没有在录制 trial 上被直接审计。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法从输入到输出是一条固定流水线：每个评估器独立给每个 episode 打分；在同一 session 内，分数高的 episode 被视为评估器的偏好，同分算平局；用与人类参考相同的 Bradley–Terry 代码把偏好拟合成每个策略的 log-strength；然后计算选择、遗憾和稳定性。

*输入输出与关键量*

| 量 | 定义 | 读法 |
| --- | --- | --- |
| frozen pick | 评估器在全数据上排名第一的策略 | 部署者实际会选的策略 |
| selection regret | 参考赢家的 log-strength 减去评估器选择的 log-strength | 选错付出的参考强度差；0 表示选对 |
| winner agreement | bootstrap 抽样中评估器选择等于参考赢家的比例 | 选择过程的稳定性诊断 |
| held-out regret | 在一半 session 上选择、在另一半上拟合参考来评分 | 避免用选择数据本身评分 |
| 重加权参考 | 每个 site 或 rater 等权，或去掉主导贡献者 | 检查参考赢家是否依赖人群加权 |

**操作步骤**

1. **固定参考**：在 RoboArena 的 2,553 个 session（七个策略、5,106 个 episode）上拟合 Bradley–Terry 参考，并在任何评估器运行前冻结。ArmnetBench 上用 2,518 个 rollout 的严格成功率作为参考。
2. **统一打分**：八个开放权重评估器在相同 episode、相同相机（外置相机，缺失时用左相机）上逐 episode 打分；ArmnetBench 上用 top 相机。每个评估器看不到同一 session 的另一个 episode，也看不到评分者笔记。
3. **拟合成对偏好**：在每个 session 内，评估器分数高的 episode 记为偏好，同分算平局；用与参考相同的 Bradley–Terry 代码拟合每个策略的 log-strength，得到评估器排名。
4. **计算选择与遗憾**：取评估器全数据排名第一的策略作为 frozen pick；用 10,000 次配对 bootstrap 同时重采样评估器和参考，计算 winner agreement 与 selection regret 的分布和 95% 区间。
5. **检查参考与候选集**：在 session、rater、site 三种重采样单位下重复；再把参考改为每个 site 等权、每个 rater 等权、去掉主导贡献者；最后把候选集从七个策略扩到八个或十五个，重跑审计。

**公式**

```text
$\mathrm{WA}=\Pr\nolimits_{*}\big[\,i^{*}_{E}=i^{*}_{H}\,\big],\qquad R^{*}=\hat{\theta}^{*}_{H,i^{*}_{H}}-\hat{\theta}^{*}_{H,i^{*}_{E}}$
```

**白话：**白话解释：在一次 bootstrap 抽样中，$i^{*}_{E}$ 是评估器排名第一的策略，$i^{*}_{H}$ 是人类参考排名第一的策略；WA 是两者相同的抽样比例，即赢家一致率。$R^{*}$ 是参考赢家的 log-strength 减去评估器所选策略的 log-strength，即选择遗憾；两者相同则遗憾为 0。

> **贯穿例子：ArmnetBench 上的两个评估器**
>
> 在 ArmnetBench 上，参考赢家是 π0.5，严格成功率 47.6%，领先第二名 π0 12.5 个百分点。Qwen2.5-VL-72B 的 τ=+0.524，区间 [+0.143,+0.683]，它选中 π0.5，遗憾为 0。RoboReward-4B 的 τ=+0.429，区间 [+0.238,+0.714]，它选中 π0，遗憾 12.5 [6.1,18.7] 个百分点。两个 τ 区间重叠，精确置换检验都不显著（p=0.068 和 0.119），但一个选对、一个选错。审计把“排名相关差不多”翻译成了“部署代价差 12.5 个百分点”。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：RoboArena 上使用 5,106 个 episode、七个策略、2,553 个双盲人类比较 session；八个开放权重评估器配置加一个专有 API 裁判。ArmnetBench 上使用 2,518 个 rollout、七个策略、12 个任务。所有评估器在相同输入下打分，用同一套 Bradley–Terry 和 bootstrap 流程审计。

*主结果：ArmnetBench 上的选择与代价（严格参考）*

| 评估器 | τ [95% CI] | 选择 | 冻结遗憾（成功率点） | 备注 |
| --- | --- | --- | --- | --- |
| Qwen2.5-VL-72B | +0.524 [+0.143,+0.683] | π0.5（赢家） | 0.0 | 精确置换 p=0.068 |
| RoboReward-4B | +0.429 [+0.238,+0.714] | π0（第二名） | 12.5 [6.1,18.7] | 精确置换 p=0.119 |
| SigLIP2-B/16 | +0.333 | Diffusion | 21.0 [15.1,26.8] | 精确置换 p=0.191 |
| Qwen2.5-VL-7B | 区间含零 | SmolVLA（最后） | 32.6 [26.8,38.2] | τ 区间含零 |
| 偏好短片的打分器 | — | GR00T N1.7 | 18.2 [12.1,24.3] | AUROC 0.879，高于所有评估器 |

数字解读：ArmnetBench 上八个开放权重评估器中有五个选中赢家 π0.5，另外三个选中差 12.5 到 32.6 个成功点的策略。Qwen2.5-VL-72B 和 RoboReward-4B 的 τ 区间重叠，但只有后者选错并付出 12.5 点代价。一个偏好短片的打分器 AUROC 达到 0.879，高于所有评估器（0.453 到 0.823），但它的选择代价是 18.2 点。这说明逐 episode 的成功检测能力不等于策略选择能力。

RoboArena 上，外置相机下每个正 τ 评估器都选中参考赢家 π0-FAST 或亚军 PG-diffusion。由于参考前两名接近平局（拟合胜率 0.545 [0.497,0.594]），选亚军的冻结遗憾只有 0.182 [0.000,0.382] 参考 log-strength。SigLIP2-B/16 几乎反向排名（τ=-0.714），选中最后一名 PG-binning，遗憾 3.125 [2.794,3.493]。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持“排名相关不显示选择代价”和“ArmnetBench 上两个 τ 区间重叠的评估器一个选对、一个选错”的结论。

> **读数字前先看条件**
>
> ArmnetBench 的代价规则是在第一次读数后从“重选区间”改为“冻结选择区间”的；RoboArena 上的赢家一致率和遗憾是注册分析之后加入的，属于探索性分析。RoboArena 参考前两名接近平局，所以“选亚军代价小”是参考接近平局的结果，不是评估器普遍安全的证据。每个发现只基于一个基准。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **参考人群重加权** ｜ 状态：已报告
  - 设置：把 RoboArena 参考改为每个 site 等权、每个 rater 等权，或去掉贡献 53.7% 会话的主导评分者
  - 结果：参考赢家从 π0-FAST 变为 PG-FAST-DROID 或 PG-FSQ；没有替代赢家在超过 0.54 的抽样中保持第一；最佳评估器随目标变化
  - 判断：参考赢家依赖人群加权，与人类一致的主张必须说明评分者和加权方式
- **候选集扩大** ｜ 状态：已报告
  - 设置：把每个策略最少 episode 数从 600 降到 300，加入 π0.5；或加入全部十五个策略
  - 结果：加入 π0.5 后它成为参考赢家（0.838 抽样保持）；Qwen2.5-VL-72B 和 LLM-as-a-Verifier 仍选旧赢家 π0-FAST；LLM-as-a-Verifier 的赢家一致率从 0.827 降到 0.197
  - 判断：一个候选集上的赢家一致率不能外推到下一个候选集，换候选集要重跑审计
- **去掉远差策略** ｜ 状态：已报告
  - 设置：去掉 PG-binning，只在六个竞争策略上重拟合参考
  - 结果：七个正 τ 评估器的 τ 点估计为 +0.600 到 +0.733，但三个区间含零；没有选择改变
  - 判断：部分统计确定性来自最差策略；在竞争策略之间排名相关仍成立但区间变宽
- **读出方式与聚合规则** ｜ 状态：已报告
  - 设置：把离散答案改为期望值读出；把成对比较改为平均分聚合
  - 结果：期望值读出对三个裁判提高赢家一致率、对两个降低；平均分聚合降低多数评估器的 τ 但提高部分赢家一致率；所有差异区间含零
  - 判断：读出和聚合会改变选择与排名相关，且方向不一致；没有一种规则被确立为更好
- **实现噪声地板** ｜ 状态：已报告
  - 设置：在相同检查点、提示、解码器和像素下改变 torch 版本或注意力内核
  - 结果：Cosmos-Reason2-8B 在 torch 版本变化下 23.1% 的样本判定改变；InternVL3-8B 在内核变化下 17.2% 的分数改变，但全量重跑只反转 1.4% 的 session，选择不变
  - 判断：实现细节会改变分数和判定，但改变的选择远少于改变的分数；噪声地板应报告到选择层面
- **标签泄漏控制** ｜ 状态：已报告
  - 设置：在 RoboReward 训练数据之外的 1,839 个 session 上重拟合参考
  - 结果：Qwen2.5-VL-7B 的选择移到参考赢家；RoboReward 在三种重采样单位下超过 LLM-as-a-Verifier；但干净参考更集中于一个评分者（73.8% 对 53.7%）
  - 判断：训练数据重叠会泄漏参考标签；干净队列与全量队列的差异不能直接读作去污染效应
- **世界模型与模拟器的直接审计** ｜ 状态：未报告
  - 设置：在本文的录制 trial 上直接给世界模型或模拟器打分
  - 结果：论文未做；只在附录 J 用 SIMPLER 已发表成功率做回顾性审计
  - 判断：世界模型和模拟器不在本文的直接实验范围内
- **组件消融（评估器内部模块）** ｜ 状态：不适用
  - 设置：对评估器内部组件做逐项移除
  - 结果：本文审计的是评估器输出，不涉及评估器内部组件消融
  - 判断：该设定下不存在组件消融

分析结论：论文的消融和分析主要围绕“审计本身是否稳健”展开，而不是评估器内部模块。重加权参考和扩大候选集说明参考赢家和最佳评估器都不是固定的；去掉远差策略说明排名相关的统计确定性部分来自最差策略；读出和聚合规则会改变选择但方向不一致；实现噪声会改变分数但较少改变选择；标签泄漏会抬高 RoboReward 的表现。论文还报告，在 2,553 个 session 的样本量下，审计几乎无法检测一个把错误集中在最强两个策略上的评估器，其真实赢家一致率下降 0.1 到 0.2 时区间仍覆盖真值。

**论文自述局限**

- 只覆盖两个基准：一个接近平局（RoboArena），一个有明确赢家（ArmnetBench）。
- RoboArena 上只覆盖七个相关策略、一个机器人本体和一个人群评分者池；七个策略中五个共享 PaliGemma 骨干，使顶部接近平局更可能。
- RoboArena 的决策级分析是探索性的；ArmnetBench 标签来自现场操作员。
- 评分者、site 和任务组合在 RoboArena 上无法分离，rater 和 site 列只能作为敏感性分析。
- 没有评估世界模型，也没有在七个策略上运行模拟器。
- 只审计了一个 API 裁判，其版本和采样客户端无法控制。
- 结果只描述所运行的配置，不外推到整个模型家族。
- 每个评估器只看一个外置相机，而评分者看机器人；人类进度分数因此是与参考对齐的对照，拥有评估器没有的信息。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 排名相关不显示哪些选择安全、选错代价多少：ArmnetBench 上 τ 区间重叠的两个评估器一个选对、一个选错 12.5 点。
- 逐 episode 成功检测能力不等于选择能力：AUROC 0.879 的短片偏好打分器选择代价 18.2 点。
- 参考接近平局时，选亚军代价小：RoboArena 上正 τ 评估器选赢家或亚军，亚军代价 0.18 [0.00,0.38] 参考 log-strength。
- 反向排名代价大：SigLIP2-B/16 选最后一名，遗憾 3.125。
- 参考赢家依赖人群加权，候选集变化会改变选择；审计需要在命名的人群和候选集下重跑。

**结论成立的条件**

- 结论基于 RoboArena 的七个相关策略、一个机器人本体和一个人群评分者池；ArmnetBench 的七个策略和现场操作员标签。
- RoboArena 的决策级分析是探索性的；ArmnetBench 的代价规则在第一次读数后从重选区间改为冻结选择区间。
- 每个评估器只看一个外置相机；人类参考来自双盲成对比较，参考前两名接近平局。
- 审计的区间和结论依赖 10,000 次 bootstrap 和 Bradley–Terry 模型；参考人群的加权方式会改变赢家。

**仍不确定或未覆盖的部分**

- 世界模型和模拟器没有在本文的录制 trial 上被直接审计；只在附录 J 对 SIMPLER 已发表成功率做了回顾性审计。
- 只审计了一个专有 API 裁判，其版本和采样不可控。
- 评估器之间的赢家一致率差异在现有样本量下没有被确立；审计对把错误集中在最强两个策略上的评估器几乎无检测力。
- 评分者、site 和任务组合无法分离；干净队列与全量队列的差异不能直接读作去污染效应。
- 语言先验是否携带排名信号仍未确定；盲跑中同一 session 的两个提示完全相同，τ 无定义。

> **带走一句话**
>
> 验证自动评估器时，不要只报排名相关；要报它选哪个策略、这个选择在命名的人类参考下损失多少、以及这个损失和参考本身有多不确定。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 1 段 — “A rank correlation does not say whether the evaluator’s top pick is the best policy or what a wrong pick costs.” 支持：排名相关不回答 top-1 选择是否正确以及选错代价多少。
- **[S2]** §4.1 第 1 段 — “Qwen2.5-VL-72B ( $\tau=+0.524$ $[+0.143,+0.683]$ ) picks the winner, whereas RoboReward-4B ( $+0.429$ $[+0.238,+0.714]$ ) picks $\pi_{0}$ at a cost of 12.5 $[6.1,18.7]$ points.” 支持：ArmnetBench 上两个 τ 区间重叠的评估器一个选对、一个选错 12.5 点。
- **[S3]** §4.1 第 2 段 — “A scorer that prefers shorter clips reaches AUROC 0.879, above every evaluator (0.453 to 0.823). Its pick, GR00T N1.7, has a cost of 18.2 $[12.1,24.3]$ points” 支持：逐 episode 成功检测能力不等于策略选择能力。
- **[S4]** §3.2 公式 (1) — “$\mathrm{WA}=\Pr\nolimits_{*}\big[\,i^{*}_{E}=i^{*}_{H}\,\big],\qquad R^{*}=\hat{\theta}^{*}_{H,i^{*}_{H}}-\hat{\theta}^{*}_{H,i^{*}_{E}},$” 支持：赢家一致率和选择遗憾的定义。
- **[S5]** §4.2 表 2 第 1 行 — “RoboReward-4B | PG-diffusion (2) | 0.182 $[0.000,0.382]$ | 0.533 | $+0.619$ $[+0.143,+0.810]$ | 0.325 $[0.04,0.87]$” 支持：RoboArena 上选亚军的冻结遗憾为 0.182 [0.000,0.382]。
- **[S6]** §4.2 第 3 段 — “SigLIP2-B/16, the basic zero-shot reward of Rocamonde et al. (2024) applied to evaluation, behaves differently. It ranks the policies in reverse ( $\tau=-0.714$ ) and picks the reference’s last policy in every draw, a regret of 3.12.” 支持：反向排名导致大代价：SigLIP2-B/16 选最后一名，遗憾 3.12。
- **[S7]** §4.4 第 1 段 — “When each lab or each rater counts once, or when the dominant contributor is removed, the winner becomes PG-FAST-DROID or PG-FSQ (Figure 3b and Table 17, first rows). None of these alternative winners holds in more than 0.54 of draws.” 支持：参考赢家依赖人群加权。
- **[S8]** §4.5 第 1 段 — “Three evaluators pick the new winner, but Qwen2.5-VL-72B and LLM-as-a-Verifier, which picked the winner among seven policies, stay with $\pi_{0}$ -FAST, now the runner-up.” 支持：候选集扩大后，原先选对的评估器可能错过新赢家。
- **[S9]** §4.6 第 1 段 — “On the clean cohort, the 1,839 sessions with both episodes outside RoboReward’s training data and a refit reference, Qwen2.5-VL-7B’s pick moves to the reference winner.” 支持：训练数据重叠会泄漏参考标签，干净队列改变选择。
- **[S10]** §4.6 第 2 段 — “Under a torch-version change, Cosmos-Reason2-8B, which uses chain-of-thought, changes its verdict on 23.1% of a 1,024-episode sample.” 支持：实现细节会改变评估器判定。
- **[S11]** §5.2 第 1 段 — “The study covers two benchmarks, one near-tied and one with a clear winner.” 支持：论文自述局限：只覆盖两个基准。
- **[S12]** §5.2 第 2 段 — “We did not evaluate world models, and ran no simulator on our seven policies.” 支持：论文自述局限：没有评估世界模型，也没有在七个策略上运行模拟器。
- **[S13]** §4.3 第 1 段 — “Among the open-weight configurations with positive $\tau$ , winner agreement ranges from 0.159 for Cosmos-Reason2-8B to 0.795 for LLM-as-a-Verifier (Figure 3a), but no difference between them is established.” 支持：评估器之间的赢家一致率差异在现有样本量下没有被确立。
- **[S14]** §4.2 第 2 段 — “These evaluators often miss the exact winner but pick a near-tie, because the reference’s first policy is preferred to its second with probability 0.545 $[0.497,0.594]$ on the matched cohort.” 支持：RoboArena 参考前两名接近平局，选亚军代价小是参考接近平局的结果。
- **[S15]** §4.1 第 1 段 — “An exact permutation test does not separate either $\tau$ from a random ranking (one-sided $p=0.068$ for Qwen2.5-VL-72B and $0.119$ for RoboReward-4B).” 支持：两个 τ 在精确置换检验下都不显著。

**论文自述局限**

- 只覆盖两个基准：RoboArena 接近平局，ArmnetBench 有明确赢家。
- RoboArena 上只覆盖七个相关策略、一个机器人本体和一个人群评分者池；七个策略中五个共享 PaliGemma 骨干。
- RoboArena 的决策级分析是探索性的；ArmnetBench 标签来自现场操作员。
- 评分者、site 和任务组合在 RoboArena 上无法分离，rater 和 site 列只能作为敏感性分析。
- 没有评估世界模型，也没有在七个策略上运行模拟器。
- 只审计了一个 API 裁判，其版本和采样客户端无法控制。
- 结果只描述所运行的配置，不外推到整个模型家族。
- 每个评估器只看一个外置相机，而评分者看机器人；人类进度分数因此是与参考对齐的对照，拥有评估器没有的信息。

**建议后续验证**

- 在更多基准和更多机器人本体上重复决策级审计，检查结论是否依赖 RoboArena 的接近平局和 ArmnetBench 的明确赢家。
- 把世界模型和模拟器的逐策略输出接入同一报告卡，验证审计是否适用于生成式评估器。
- 在更大样本量下重新估计评估器之间的赢家一致率差异，并检验审计对“错误集中在最强两个策略”的评估器的检测力。
- 用与评估器相同输入的人类评分作为对照，分离“评估器准确率低”和“评估器判断标准不同”。
- 在更多候选集和人群加权方案下重跑审计，验证参考赢家和最佳评估器的稳定性。

---

## 综合判断

两篇论文都把“度量什么”当作核心问题，而不是提出新的策略模型或评估器模型。论文 A 认为人类运动变异性不应被当作噪声，主张用平面角、最大速度、速度偏度等少量可解释标量把整条三维轨迹压缩成可统计检验的结构化表示；论文 B 认为自动评估器的秩相关不能代表部署决策，主张用选择遗憾、胜者一致率和区间把“选谁、选错多贵、选得稳不稳”分开报告。共同点是都拒绝用单一粗粒度数字替代对目标属性的直接刻画，并都强调结论必须附带协议条件。

关键差异在机制与代价。论文 A 的代价是依赖逐试验旋转对齐、阶段切分和 30% 速度边界等启发式设定，且只覆盖受控搬运阶段，换来的是可解释的静态与动态指标及其方向可分性证据；论文 B 的代价是审计结果对参考人群、加权方式、候选集、读出与聚合规则、实现细节都敏感，换来的是把部署损失直接量化并给出不确定性区间。从并列中能读出的判断是：两篇工作各自在“轨迹表示”和“评估器验证”两个环节提供了可核对的度量框架，但都没有给出端到端任务性能或跨场景泛化证据；论文 A 的可分性比例不是分类准确率，论文 B 的低遗憾也不能脱离参考确定性来读。

### 按约束选择，而不是按名次选择

- 若目标是获得可解释的人类三维搬运轨迹指标、用于运动评估或作为生成模型先验，且数据是受控中心向外搬运任务，可参考论文 A 的旋转对齐、阶段切分与平面角/最大速度/偏度组合框架；若需要分类或真实应用性能，论文 A 的材料未提供此类验证。
- 若目标是在多个候选机器人策略之间审计自动评估器的部署选择，并需要报告错选代价与不确定性，可参考论文 B 的选择遗憾、胜者一致率与区间报告卡；使用时应点名参考人群、加权方式与候选集，并在候选集变化后重跑审计。
- 若关注的是“指标是否真的对应部署损失”，论文 B 的决策级审计思路更直接；若关注的是“轨迹变异性是否具有方向结构”，论文 A 的标量指标框架更直接。两者处理的是不同环节，不能互相替代。

### 仍待回答的问题

- 论文 A 提出的平面角、最大速度与偏度指标在参与者分类、运动障碍分级或机器人生成任务中的预测性能如何，材料未报告。
- 论文 A 的指标在自然场景、有障碍、不同物体属性或非半圆目标布局下是否仍保持方向可分性与个体稳定性，材料未覆盖。
- 论文 B 的决策级审计在世界模型或仿真器评估器上如何实施，材料未评估世界模型，只对 SIMPLER 已发表结果做了回顾性审计。
- 论文 B 的审计结果在候选集扩大、参考人群重加权或多相机视角下的稳定性边界如何，现有材料只给出部分敏感性分析与附录指向。
- 两篇工作都未回答：这些度量框架能否在同一个 VLA 流程中衔接，例如用论文 A 的轨迹结构指标作为论文 B 式评估器的输入或参考，材料中没有此类实验。

---

> 本文由「研究方向雷达」同方向串讲模式生成：每篇保留完整主线，比较只基于同一问题结构，不画无证据的继承箭头，不排统一榜。
