# FARVLA: A Force-Aligned Real2Sim2Real Pipeline with Residual Reinforcement Learning for Force-Aware VLA Models

> 单篇精读 · SINGLE

**核心主张：**FARVLA用跨域力对齐与教师引导门控残差RL，在仿真中精修力感知VLA并迁移到真实接触任务。

- 作者：Jiawei Gu、Yao Li、Shikun Lyu、Yuxuan Xiao、Yanyong Zhang
- 机构：未注明
- 发布时间：2026-12-27
- 来源：arXiv preprint · cs.RO
- 方向：VLA
- 任务：VLA · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.43532v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

力感知的视觉-语言-动作（VLA）模型能从示教中学习接触丰富的操作，但示教数据有限，想通过交互反馈继续优化策略，就需要强化学习（RL）。问题在于：真实世界RL代价高、风险大，接触任务中不安全的探索可能产生过大接触力甚至损坏硬件。仿真RL提供了替代方案，但仿真与真实的力反馈存在差异，直接迁移会受阻。

这篇论文值得读的地方在于，它没有把“仿真RL”和“力感知VLA”简单拼接，而是同时处理两个卡点：一是仿真力与真实力在幅值和时序响应上不一致，二是传统残差RL在高维动作空间中探索低效、且残差修正可能过度干预预训练VLA。FARVLA把这两个问题分别落到“跨域力表征对齐”和“教师引导的门控残差策略”上，并声称整个残差训练完全在仿真中完成。

从材料看，论文的动机图（Figure 1）把常规方法的困难概括为三点：力反馈的sim-to-real差异、低效探索、以及不受控残差导致的过度动作修正。FARVLA的对应主张是学习可迁移的跨域力表征，并在后训练阶段用教师引导的门控残差RL精修预训练VLA动作。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于“力感知VLA + 仿真后训练/残差强化学习”这条线：在预训练VLA（材料中使用π0骨干）基础上，引入力反馈条件，并用仿真中的残差RL做后训练，最终部署到真实机器人做接触丰富操作。

*任务设定：输入、输出与成功标准（据材料§3、§4.1、附录A）*

| 项目 | 材料中的设定 |
| --- | --- |
| 输入 | 视觉观测（前视与腕部RGB）、机器人状态、语言指令、近期力潜变量；残差策略还使用几何估计、机器人状态和基础VLA动作 |
| 输出 | VLA输出50步动作块（绝对七关节目标与夹爪命令），每执行10步重规划；残差actor以10 Hz输出六维位姿修正和连续门控权重 |
| 成功标准 | 按任务定义：如单销插入要求平面距离与垂直偏移均低于3 mm；双销要求平面误差低于1.2 mm、高度误差低于2 mm、倾角低于3°并稳定0.5 s；USB要求插入深度至少11.3 mm、倾角低于3°并稳定0.5 s；板滑动要求连续通过开口且高度误差至多4 mm |
| 评估方式 | 每个任务每个域50次试验；四任务平均为等权平均；试验开始时物体已被抓取，评估聚焦抓取后的接触操作 |

需要强调：材料明确说评估从“物体已被抓取”开始，聚焦抓取后的接触丰富操作，而不是抓取过程本身。因此这里的“任务成功”不等于完整操作链成功。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有力感知VLA（如FoAR、ForceVLA、TA-VLA）已经把力或力矩信息引入动作预测，但材料指出它们主要依赖有限示教的模仿学习，难以通过交互反馈继续优化策略。另一方面，仿真RL可以避免真实探索的风险和成本，但把仿真中学到的接触知识迁移到真实力感知VLA时，面临两个具体缺口：仿真与真实力反馈在幅值和时序响应上不一致；传统残差RL在高维动作空间中探索低效，且残差方式可能引入不必要或过度的修正，破坏预训练VLA的行为。

**既有路线及其局限（据材料§1、§2）**

- 力感知VLA（FoAR、ForceVLA、TA-VLA、ForceVLA2、FAVLA）：把力/力矩或混合力位控制引入动作预测，但主要依赖示教模仿学习；跨域力测量与接触动力学差异使仿真训练的策略难以直接复用。
- 仿真接触操作（IndustReal、FORGE、TRANSIC）：展示了仿真与物理反馈用于接触丰富操作的潜力，但真实与仿真力测量在相似接触条件下也可能差异很大，直接力对应不可靠。
- 残差RL（ResiP、ResFiT、PLD、VLaRL）：在冻结的预训练策略周围学习修正，但材料指出常规残差RL在高维动作空间中探索低效，且缺乏对残差干预的显式控制。

> **缺口一句话**
>
> 仿真RL能避开真实探索的风险，但仿真力与真实力对不上、残差修正又不受控，导致仿真中学到的接触知识难以安全、有效地迁移到真实力感知VLA。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

FARVLA选择改两个环节，而不是改VLA骨干或直接做真实RL。第一个环节是“力表征”：不要求仿真力与真实力在数值上逐点一致，而是让两个域各自的编码器把力历史映射到共享表征空间，并用“预测未来真实力”作为共同监督目标，同时只对齐缓慢变化的趋势特征，保留瞬态响应的域特异性。第二个环节是“残差策略”：在冻结的力条件VLA之上，训练一个残差actor，它同时输出六维位姿修正和一个连续门控权重，由门控权重决定残差对基础VLA动作的干预强度；训练时用能访问仿真特权信息的教师策略提供修正先验，并用逐渐衰减的模仿损失引导PPO探索。

> **改动逻辑**
>
> 为什么改“力表征”和“残差干预”而不是别的？因为材料把迁移失败归因于两个可分离的环节：力反馈跨域不一致，以及残差RL探索低效/干预失控。前者用“共享未来真实力预测 + 趋势对齐”绕开逐点数值对齐；后者用“教师先验 + 可学习门控”把残差从“无条件叠加”变成“按需介入”。基础VLA在残差训练中保持冻结，避免后训练破坏预训练策略。

> **借力点、代价与适用边界**
>
> 借力点：仿真提供特权观测和可重复的接触条件，教师策略可生成修正标签；真实示教通过一对一重放进入仿真，形成配对轨迹。代价：需要重建仿真工作区、重放示教并训练域特定编码器与教师/残差策略；材料显示残差RL在仿真中完成，真实部署不再做RL。适用边界：材料中的任务都是抓取后的接触丰富操作（插入、滑动、装配），且依赖估计外力/力矩反馈；论文未报告对抓取阶段、无外力传感或更开放任务的适用性。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

FARVLA由三部分组成：跨域力动力学对齐、力条件VLA联合训练、教师引导的残差强化学习。整体流程是：先在仿真中重建真实工作区并重放真实示教，得到接触条件近似匹配的仿真轨迹；再训练域特定力编码器，把真实与仿真力历史映射到共享表征空间；然后把力表征接入预训练VLA，用真实和仿真示教联合训练出名义策略；最后冻结名义VLA，在仿真中用教师引导的门控残差RL训练残差策略。部署时，名义VLA与残差策略联合使用真实机器人观测，不再做真实RL。

*方法输入与输出（据材料§3.2–§3.4、附录B）*

| 模块 | 输入 | 输出 |
| --- | --- | --- |
| 力编码器 | 因果力历史（最多H=32个约10 Hz样本，三轴平移力） | 32维力潜变量（趋势分支16维+快变分支16维） |
| 力条件VLA | 视觉观测、机器人状态、语言指令、近期力潜变量序列 | 50步动作块（绝对七关节目标与夹爪命令），每10步重规划 |
| 残差actor | 几何估计与不确定性、力潜变量、机器人状态、基础VLA动作、修正历史等128维观测 | 六维位姿修正 + 连续门控权重α_t |
| 教师（仅训练） | 仿真特权几何与接触信息 | 六维局部位姿修正 + 二元干预标签 |

**从输入到输出的操作步骤**

1. **步骤1：真实到仿真重建与示教重放**：在Isaac Sim中重建桌面工作区、Franka机械臂、夹爪、销与夹具资产，校准前视与腕部相机；对每条真实示教做一对一重放，得到时间对齐的仿真轨迹。材料中四个主任务共150条真实示教和150条仿真重放，其中145条重放通过验证用于适配。
2. **步骤2：训练跨域力编码器**：每个域用双时间尺度因果TCN编码力历史：把归一化力分解为缓慢趋势和瞬态分量，分别编码后拼接成32维潜变量。共享预测头从任一域的潜变量预测未来K个真实力样本；损失包括未来力预测、域内重建、趋势对齐和辅助正则。先训练真实编码器和共享预测头，然后冻结二者，让仿真编码器从仿真历史学习并预测时间对齐的真实力目标。
3. **步骤3：力条件VLA联合训练**：把冻结的域特定力编码器输出的潜变量投影为条件token，接入预训练π0骨干的动作专家；用真实和仿真示教以等权流匹配损失联合训练VLA（材料中LoRA适配，批大小8，30000步）。训练后的力条件VLA作为名义策略，在后续残差RL中冻结。
4. **步骤4：教师引导的门控残差RL**：残差actor根据几何估计、力潜变量、机器人状态和基础VLA动作，联合预测六维位姿修正和门控权重；候选位姿由上一接受命令加修正得到，再与VLA目标按门控权重插值。先用任务特定教师（可访问仿真特权观测）的修正和干预标签做模仿初始化，再用PPO优化，模仿损失权重随训练迭代衰减。教师和特权critic只在训练中使用。
5. **步骤5：真实部署**：部署时，冻结的力条件VLA生成基础动作，残差actor用真实力潜变量、视觉估计几何和机器人状态输出修正与门控权重，经工作空间与逆运动学检查后执行；不做额外真实RL。

**公式**

```text
$z_{t}^{d}=E_{d}(\mathcal{H}_{t}^{d}),\quad \bar{A}_{t}=\pi_{\theta}(I_{t},q_{t},g_{t},Z_{t}^{d},\ell)$
```

**白话：**白话解释：第d个域（真实或仿真）的力编码器E_d把截至t时刻的因果力历史H_t^d压成力潜变量z_t^d；力条件VLA策略π_θ根据图像I_t、机器人状态(q_t,g_t)、近期力潜变量序列Z_t^d和语言指令ℓ，输出名义动作块Ā_t。

**公式**

```text
$(\Delta p_{t},\Delta\omega_{t},\beta_{t})=\pi_{\phi}(\hat{e}_{t}^{p},\hat{e}_{t}^{R},u_{t},Z_{t},q_{t},g_{t},\bar{A}_{t}),\quad \alpha_{t}=\sigma(\beta_{t})$
```

**白话：**白话解释：残差actor π_φ根据估计的平移误差ê_t^p、旋转误差ê_t^R、不确定性u_t、力潜变量Z_t、机器人状态和基础VLA动作Ā_t，输出平移修正Δp_t、旋转修正Δω_t和门控logit β_t；α_t是β_t经sigmoid得到的0到1之间的权重，控制残差修正对基础动作的干预强度。

**公式**

```text
$p_{t}^{\mathrm{cand}}=p_{t-1}^{\mathrm{acc}}+\Delta p_{t},\quad p_{t}^{\star}=(1-\alpha_{t})\bar{p}_{t}+\alpha_{t}p_{t}^{\mathrm{cand}}$
```

**白话：**白话解释：候选位置p_t^cand是上一次接受的命令p_{t-1}^acc加上本次平移修正Δp_t；最终位置p_t^⋆在基础VLA目标p̄_t和候选位置之间按门控权重α_t插值。α_t接近0时几乎不干预，接近1时几乎完全采用残差候选。旋转在SO(3)上类似处理。

> **贯穿例子：USB插入的一次控制步**
>
> 假设某一控制步，冻结的力条件VLA根据前视/腕部图像、机器人状态、语言指令“插入USB”和近期32维力潜变量，输出一个50步动作块，其中当前名义目标为p̄_t。同时，残差actor收到：视觉估计的插头相对端口平移误差ê_t^p、旋转误差ê_t^R及不确定性u_t，当前力潜变量Z_t，机器人状态，以及基础VLA动作Ā_t。它输出平移修正Δp_t、旋转修正Δω_t和门控logit β_t。若β_t经sigmoid得到α_t=0.3，则最终位置p_t^⋆=0.7·p̄_t+0.3·(p_{t-1}^acc+Δp_t)，即只采纳30%的残差候选；若接触力升高、教师标签指示需要干预，训练后的门控可把α_t调大。最终动作还要通过工作空间、关节、速度、加速度和跟踪间隙检查，逆运动学不可行时回退到名义目标。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：四个主任务为单销插入、双销插入、USB插入和板滑动；真实平台为Franka Research 3，配前视与腕部RGB相机和估计外力/力矩反馈；仿真环境为Isaac Sim。数据集含150条真实遥操作示教和150条一对一重放仿真轨迹，其中145条仿真重放通过验证用于适配。每个任务每个域评估50次试验，四任务平均为等权平均；试验开始时物体已被抓取。

*表1：四个主任务的成功率（%），每任务每域50次试验（据材料Table 1）*

| 方法 | 仿真单销 | 仿真双销 | 仿真USB | 仿真板滑 | 仿真平均 | 真实单销 | 真实双销 | 真实USB | 真实板滑 | 真实平均 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| π0 | 28 | 30 | 38 | 20 | 29.0 | 44 | 26 | 24 | 28 | 30.5 |
| π0.5 | 22 | 28 | 62 | 24 | 34.0 | 36 | 18 | 28 | 44 | 31.5 |
| ForceVLA | 56 | 50 | 72 | 34 | 53.0 | 50 | 50 | 70 | 72 | 60.5 |
| TA-VLA | 70 | 48 | 78 | 58 | 63.5 | 64 | 56 | 74 | 70 | 66.0 |
| FARVLA（完整） | 88 | 100 | 92 | 64 | 86.0 | 72 | 58 | 82 | 76 | 72.0 |
| 相对最佳基线Δ（百分点） | +18 | +50 | +14 | +6 | +22.5 | +8 | +2 | +8 | +4 | +6.0 |

数字解读：仿真平均86.0%，比最强基线TA-VLA的63.5%高22.5个百分点；真实平均72.0%，比TA-VLA的66.0%高6.0个百分点。仿真中最大单项提升在双销插入：FARVLA 50次全成功（100%），比最佳基线高50个百分点。真实机器人上，单销和USB各提升8个百分点，双销提升2个百分点，板滑动提升4个百分点。材料还报告：加入三个额外任务后，FARVLA在350次仿真试验中成功295次（84.3%），在350次真实试验中成功247次（70.6%）；TA-VLA对应为221/350（63.1%）和220/350（62.9%）。

> **读数字前先看条件**
>
> 这些数字是在“物体已被抓取”的初始条件下、每任务每域50次试验、四任务等权平均得到的；仿真与真实分别评分，真实试验使用估计外力/力矩反馈。仿真成功率明显高于真实（86.0%对72.0%），说明仿真中的提升不能直接等同于真实提升幅度。另外，表1中的Δ是相对各列最佳基线的百分点差，不是相对同一基线的统一比较。

> **证据：**[证据 S1] [证据 S2] S1支持四任务仿真与真实平均成功率及相对TA-VLA的提升；S2支持七任务汇总的成功次数与比例。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **力编码器与残差RL的单独/组合效果（TA-VLA与ForceVLA两种骨干）** ｜ 状态：已报告
  - 设置：在TA-VLA和ForceVLA两种VLA架构上分别比较基线、仅力编码器、仅残差RL、两者组合；四任务等权平均，每任务每域50次试验（Table 2）
  - 结果：TA-VLA：基线63.5/66.0，+力编码器65.0/67.5，+残差RL 75.0/69.5，组合86.0/72.0（仿真/真实）。ForceVLA：基线53.0/60.5，+力编码器60.0/58.5，+残差RL 79.0/61.5，组合81.5/67.5
  - 判断：两种骨干上组合配置均取得最高平均成功率；材料称力编码与残差RL提供互补收益。注意ForceVLA仅加力编码器时真实成功率从60.5降到58.5，说明组件收益依赖骨干与域。
- **门控权重：固定α与学习α_t** ｜ 状态：已报告
  - 设置：固定α=0.5或α=1在推理时替换学习门控，不重新训练运动策略；α=0恢复FH-VLA；每任务每域50次试验（Table 3）
  - 结果：FH-VLA（α=0）65.0/67.5；固定α=0.5 70.0/63.5；固定α=1 18.0/31.0；学习α_t 86.0/72.0（仿真/真实）
  - 判断：学习门控在仿真和真实均优于最佳固定设置（分别高16.0和4.5个百分点）；固定α=1严重损害性能，说明无控制地叠加残差会破坏基础策略。固定α=0.5在仿真略升但在真实下降，显示固定权重不能跨域稳定获益。
- **教师蒸馏对残差策略的作用** ｜ 状态：已报告
  - 设置：USB插入，25次仿真试验每方法（Table 9）；另在PPO验证曲线上比较12个验证案例（Figure 8）
  - 结果：FARVLA 17/25（68%），无教师蒸馏8/25（32%），FH-VLA 7/25（28%）；验证曲线上教师蒸馏初始化的策略在约0.45百万PPO转移时成功10/12（83.3%），无蒸馏运行在所有测量检查点均为0成功
  - 判断：教师蒸馏显著改善残差策略的探索与最终成功率；材料称该比较中蒸馏使留出成功率提高36个百分点。
- **力编码器内部组件消融（趋势对齐、共享预测、双时间尺度）** ｜ 状态：已报告
  - 设置：USB插入，50个留出仿真案例；真实机器人45个域内+5个域外试验（Table 8）
  - 结果：完整编码器仿真82%，去趋势对齐26%，去共享预测28%，单时间尺度12%；真实总体：完整38/50（76.0%），去趋势对齐35/50（70.0%），去共享预测21/50（42.0%），单时间尺度25/50（50.0%）；域外5例中完整成功2例，三个消融变体均为0
  - 判断：共享未来真实力预测和双时间尺度结构对仿真与真实成功率影响最大；趋势对齐在域内真实影响较小（36→35），但完整编码器是唯一在域外取得成功的变体。
- **USB接触行为与峰值力分析** ｜ 状态：已报告
  - 设置：USB插入，每方法每域25次试验（Table 5）；另做25对配对仿真试验（附录C.1）
  - 结果：仿真：ForceVLA 6/25（24%）峰值4.12±1.48 N，ForceVLA+Enc.+RL 14/25（56%）3.25±1.01 N，FH-VLA 7/25（28%）3.55±0.95 N，FARVLA 17/25（68%）1.99±1.19 N；真实：ForceVLA 15/25（60%）12.67±2.53 N，ForceVLA+Enc.+RL 19/25（76%）11.24±1.53 N，FH-VLA 17/25（68%）12.47±2.35 N，FARVLA 21/25（84%）10.58±1.95 N。配对分析中23对跨过0.15 N阈值，平均峰值力从3.51±0.94 N降到2.17±1.07 N（约38%）；25对中位终端XY误差从3.52降到0.48 mm，Z误差从12.23降到0.10 mm
  - 判断：FARVLA在提高USB插入成功率的同时降低峰值接触力；材料称相对FH-VLA仿真和真实峰值力分别降低43.9%和15.2%。配对分析固定名义策略和初始条件，支持接触负载与终端对齐的改善。
- **三个额外任务上的力编码与残差RL消融** ｜ 状态：已报告
  - 设置：L-slot滑动、异形销插入、套筒装配；TA-VLA与ForceVLA两种骨干；每任务每域50次试验（Table 11）
  - 结果：TA-VLA：基线62.7/58.7，+力编码器65.3/58.0，+残差RL 76.7/65.3，组合82.0/68.7；ForceVLA：基线52.0/43.3，+力编码器56.7/58.7，+残差RL 76.7/61.3，组合78.0/66.7（仿真/真实）
  - 判断：组合配置在两种骨干上均为最高；但力编码器的边际收益随骨干和是否已有RL而变：无RL时TA-VLA真实从58.7降到58.0，ForceVLA从43.3升到58.7；有RL时两者分别从65.3升到68.7、从61.3升到66.7。
- **真实世界RL对照** ｜ 状态：未报告
  - 设置：材料未报告在真实机器人上做RL训练或与真实RL方法的对照实验
  - 结果：材料未提供
  - 判断：论文主张避免真实RL，但没有报告真实RL基线，因此无法从材料判断FARVLA相对真实RL的收益或成本。
- **抓取阶段或完整操作链的消融** ｜ 状态：不适用
  - 设置：材料明确评估从物体已被抓取开始，聚焦抓取后的接触操作
  - 结果：材料未提供抓取阶段结果
  - 判断：抓取不在该任务设定内，谈不上抓取组件的消融；结论不能外推到完整抓取-操作链。

分析：消融结果支持两个设计判断。第一，力编码器和残差RL在两种VLA骨干上组合后都取得最高平均成功率，但单独加力编码器并不总是提升真实成功率（ForceVLA真实从60.5降到58.5；额外任务中TA-VLA真实从58.7降到58.0），说明力表征的收益依赖骨干和是否已有残差精修。第二，门控是关键：固定α=1把仿真成功率压到18.0%、真实压到31.0%，而学习α_t达到86.0%/72.0%，说明“残差按需介入”不是装饰，而是避免破坏预训练策略的必要条件。教师蒸馏的对比（68%对32%）和编码器组件消融（完整82%对去共享预测28%、单时间尺度12%）进一步表明，共享未来真实力预测和双时间尺度结构对跨域迁移贡献最大。

**论文自述局限**

- 材料未明确列出论文自述局限；正文与附录没有“Limitations”小节。
- 从材料可确认的边界：评估从物体已被抓取开始，聚焦抓取后的接触操作，不覆盖抓取过程。
- 材料未报告真实世界RL对照，也未报告在无外力/力矩传感或更开放任务上的结果；这些属于材料未覆盖，而非论文明确自述的局限。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- FARVLA是一个Real2Sim2Real残差RL框架，残差策略完全在仿真中训练，部署时不做额外真实RL。
- 跨域力动力学对齐通过共享未来真实力预测和趋势对齐学习可迁移力表征，而不要求仿真与真实力数值逐点一致。
- 教师引导的门控残差RL让残差actor同时预测位姿修正和连续门控权重，在冻结的力条件VLA之上做自适应精修。
- 四个主任务上，FARVLA仿真平均86.0%、真实平均72.0%，分别比TA-VLA高22.5和6.0个百分点；七个任务汇总为295/350（84.3%）和247/350（70.6%）。
- USB插入中，FARVLA相对FH-VLA提高成功率并降低平均峰值接触力；学习门控优于固定门控。

**结论成立的条件**

- 任务限定为抓取后的接触丰富操作（插入、滑动、装配），试验开始时物体已被抓取。
- 真实平台为Franka Research 3，配前视与腕部RGB相机和估计外力/力矩反馈；仿真环境为Isaac Sim。
- 每个任务每个域50次试验，四任务平均为等权平均；仿真与真实分别评分。
- 真实示教通过一对一重放进入仿真，且仿真重放需通过验证（150条中145条保留）。
- 残差RL在仿真中训练，教师和特权critic只在训练中使用；部署时依赖冻结的视觉几何估计器。

**仍不确定或未覆盖的部分**

- 材料未报告真实世界RL对照，无法判断相对真实RL的收益与成本。
- 材料未报告抓取阶段或完整抓取-操作链的结果。
- 材料未报告无外力/力矩传感、不同机器人平台或更开放任务上的泛化。
- 材料未明确列出论文自述局限；附录B的部分损失定义与权重在正文中只给概述，细节需查附录。
- 仿真成功率与真实成功率仍有明显差距（如四任务86.0%对72.0%），材料未给出缩小该差距的进一步分析。

> **带走一句话**
>
> FARVLA的要点不是“在仿真里做RL”，而是用共享未来真实力预测对齐跨域力表征，再用教师引导的可学习门控把残差修正限制在必要处，从而在冻结预训练VLA的前提下把仿真接触知识迁移到真实插入与滑动任务。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要 — “Across four primary tasks, FARVLA achieves mean success rates of 86.0% in simulation and 72.0% on a real robot, exceeding the strongest baseline, TA-VLA, by 22.5 and 6.0 percentage points, respectively.” 支持：四任务仿真与真实平均成功率及相对TA-VLA的提升。
- **[S2]** 摘要 — “When we include three additional tasks, FARVLA succeeds in 295 of 350 simulated trials (84.3%) and 247 of 350 real-robot trials (70.6%).” 支持：七任务汇总的成功次数与比例。
- **[S3]** §4.1 评估协议 — “all methods are evaluated under consistent initial conditions and success criteria for each task, with the object already grasped at the beginning of each trial.” 支持：评估从物体已被抓取开始，结论不覆盖抓取阶段。
- **[S4]** §3.2 跨域力对齐 — “A shared prediction head $P$ maps the force latent from either domain to a sequence of $K$ future real-world force samples:” 支持：共享未来真实力预测是跨域力对齐的核心监督目标。
- **[S5]** §3.4 自适应门控残差动作精修 — “the residual actor jointly predicts a six-dimensional pose correction and a continuous gating weight:” 支持：残差actor同时输出位姿修正和连续门控权重。
- **[S6]** §4.3 学习门控权重 — “Learned gating achieves 86.0% simulation and 72.0% real-world success, outperforming the best fixed setting in each domain by 16.0 and 4.5 percentage points, respectively.” 支持：学习门控优于固定门控。
- **[S7]** §4.5 USB接触评估 — “Compared with FH-VLA, FARVLA improves USB-insertion success by 40 and 16 percentage points in simulation and on the real robot, with mean peak-force reductions of 43.9% and 15.2%, respectively.” 支持：USB插入中FARVLA相对FH-VLA提高成功率并降低峰值接触力。
- **[S8]** 附录C.2 教师与门控消融 — “FARVLA succeeds in 17 trials, compared with eight for the policy trained without teacher distillation and seven for FH-VLA.” 支持：教师蒸馏对残差策略成功率的贡献。
- **[S9]** 附录C.1 编码器消融 — “The full encoder achieves 82% success, compared with 26% without trend alignment, 28% without shared future prediction, and 12% with a single-timescale architecture.” 支持：力编码器内部组件消融结果。
- **[S10]** §4.3 力编码与残差RL — “Under TA-VLA, combining both components improves simulation and real-world success by 11.0 and 2.5 percentage points over residual RL alone, respectively.” 支持：力编码器与残差RL组合在TA-VLA骨干上的互补收益。
- **[S11]** §4.1 示教与训练 — “Our dataset contains 150 real-world teleoperation demonstrations and 150 corresponding simulation trajectories obtained through one-to-one replay of the real demonstrations.” 支持：真实示教与仿真重放的一对一配对数据设置。
- **[S12]** §3.4 教师引导残差策略优化 — “The teacher and privileged critic are used only during training.” 支持：教师与特权critic只在训练中使用，部署时不依赖特权信息。

**论文自述局限**

- 材料未明确列出论文自述局限；正文与附录没有独立的Limitations小节。
- 从材料可确认的边界：评估从物体已被抓取开始，聚焦抓取后的接触操作，不覆盖抓取过程。
- 材料未报告真实世界RL对照，也未报告无外力/力矩传感或更开放任务上的结果；这些属于材料未覆盖，而非论文明确自述的局限。

**建议后续验证**

- 在相同任务与平台上加入真实世界RL基线，比较成功率、样本成本与安全性。
- 把评估扩展到抓取阶段和完整抓取-操作链，检验结论是否仍成立。
- 在无外力/力矩传感或不同机器人平台上验证力编码器与残差策略的迁移性。
- 报告更多随机种子与置信区间，检验四任务平均提升的稳定性。
- 对门控权重α_t的分布与失效模式做更细的时序分析，确认其在接触力升高时的行为。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43532/fig-01.png)

*图 1：Figure 1 : Motivation of FARVLA. Left: Conventional approaches face sim-to-real discrepancies in force feedback, inefficient exploration, and excessive action corrections caused by uncontrolled residuals. Right: FARVLA learns transferable cross-domain force representations and refines pretrained VLA actions in post-training through teacher-guided, gated residual reinforcement learning. ｜ 出处：https://arxiv.org/html/2612.43532v1/FARVLA_Introduction.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43532/fig-02.png)

*图 2：Figure 2 : Overview of FARVLA. (a) Cross-domain Force Dynamics Alignment: Real and simulated force signals are encoded into force latent features, with trend alignment and a shared future real-force predictor to learn transferable force representations. (b) Force-conditioned VLA Co-training: The aligned force representations are integrated into the VLA model, which is jointly trained on real-world and simulated data. (c) Teacher-guided Residual RL: A teacher policy guides residual actor learning through distillation and PPO, while a learnable refinement weight adaptively controls the magnitude of action refinement. (d) Real-robot Deployment: The VLA generates base actions, which are refined by a residual actor conditioned on real-time force feedback, visual information, and robot states before execution. ｜ 出处：https://arxiv.org/html/2612.43532v1/x1.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43532/fig-03.png)

*图 3：Figure 3 : Task configurations and real-robot execution. (a) High-precision manipulation tasks: single-peg insertion, dual-peg insertion, and USB insertion. (b) Plate sliding as a contact-rich task. For each task, the upper image shows the objects and fixture, and the lower strip shows three real-robot execution stages. ｜ 出处：https://arxiv.org/html/2612.43532v1/03_four_task_real_sim_examples.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43532/fig-04.png)

*图 4：Figure 6 : Franka Research 3 and its parallel gripper. The inset shows robot specifications and the 1 kHz control interface rate. ｜ 出处：https://arxiv.org/html/2612.43532v1/FARVLA-environment-paper.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43532/fig-05.png)

*图 5：Figure 9 : Task objects, fixtures, and successive execution stages for the seven real-robot tasks. Each column shows a different task. ｜ 出处：https://arxiv.org/html/2612.43532v1/seven_task_sequences.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
