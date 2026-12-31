# Dispatch Early, Keep Reviewing: Persistent False Alarms in Drone Search and Rescue

> 单篇精读 · SINGLE

**核心主张：**重复检测有证据上限，早派队与持续复核应分开决策。

- 作者：Nicholas Cheng
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.RO
- 方向：VLA
- 任务：VLA · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49120v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

这篇论文讨论的是无人机搜救中的一个具体现实问题：热成像检测器会把暖树顶、阳光照到的枝梢、树桩、雪地里的泉眼等固定物体反复判成人。无人机每次飞过都“看到”同一个人，于是按“累计命中次数达到阈值就派地面队”的规则，地面队会被同一个假目标反复叫走。论文开篇的图 1 场景是：第一支队伍被一个暖树顶叫走，第二支队伍又被另一个暖树顶叫走，等另一架无人机真正找到失踪者时，已经没有队伍可派。

为什么值得读：它把“重复检测”从“多看几帧就能降误报”的直觉里拉出来，指出对固定物体的错误，重复看并不会消除，因为错误属于物体本身而不是帧间噪声。更关键的是，它把“是否派队”和“是否继续人工复核”拆成两个独立决策，并用公开热成像数据测出假警报的复发率，再把这些率带进配对仿真，比较不同策略的到达时间与浪费。

需要先交代材料边界：论文明确说假警报复发率来自公开影像，而人员检测率、无线电链路、假警报密度、复核者行为和队伍移动都是假设值；作者没有飞无人机，也没有真实复核者或地面队参与。因此这篇论文的贡献是“测量一个环节 + 在模型内比较策略”，不是一次实地搜救演练。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于 VLA / cs.RO 方向下“无人机搜救中的检测—决策—调度”这条线，更准确地说，是把视觉检测器的输出接到地面队调度策略上的系统级研究。论文不提出新的检测网络，也不训练新的 VLA 模型；它固定一个现成的人员检测器（YOLO11s，训练于第三个数据集），研究检测器反复报警之后，调度层应该怎么处理。

*任务设定：输入、输出与成功标准*

| 要素 | 材料中的设定 |
| --- | --- |
| 输入 | 无人机在森林上空飞行，检测器分数超过宽松阈值（0.25）即报警，并记录该地点后续 24 帧；后续帧分数超过更严格阈值（0.6）记为一次 hit |
| 候选与计数 | 至少有一次 hit 的物体成为候选；hit 计数取任一序列中收集到的最大 hit 数 |
| 输出 | 调度策略决定：是否派地面队、何时派、是否继续人工复核、复核拒绝后是否撤回等待中的候选 |
| 成功标准 | 主结果是到达时间（120 分钟内无队到达记为 120 分钟），同时报告到达概率；浪费定义为队伍花在“最终到达人的那次行走”之外的时间 |

任务的时间尺度是 120 分钟、17 架无人机、0.44 km² 森林、1 到 5 支地面队。论文比较 14 种策略，核心对照是：Review-gated（只有复核接受才派队）、Bypass（达到 m 次 hit 就不经复核直接派队）、Provisional（达到 m 次 hit 可先派队，但复核继续，拒绝可撤回等待中的候选）、Secondary review（复核拒绝由第二人复查）以及 Combined（两 hit 临时派队 + 按裁决和 hit 数排序 + 二次复核 + 行走中队伍改派）。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在两点。第一，搜救理论早就把假接触的时间损失计入搜索模型，但多数模型假设每次假警报只造成固定延迟，或者假设后备队伍总是可用；当队伍很少时，一次假警报不仅浪费一次行走，还会推迟后面所有候选的处理，这个交互正是本文要处理的。第二，已有无人机搜索规则让无人机在若干次阳性后宣布目标，但假设各次错误相互独立；对固定物体的复发错误，这个假设不成立，重复命中会被当成独立证据累加。

**前作/既有路线及其局限**

- 经典搜索理论（Stone & Stanshine、Dobbie、Kress 等）：把假接触的时间损失计入搜索，或让传感器特异性决定下一步看哪里；但没有处理“同一假目标反复产生证据”与“队伍被占用后推迟后续候选”的耦合。
- Kriheli 等：让无人机在若干次阳性后宣布目标，但假设错误独立；对固定物体的复发错误，重复命中不是独立证据。
- Khosravi 等：给每次假警报记一个固定延迟，并假设后备队伍总是可用；队伍少时，假警报会推迟后续任务，固定延迟不够。
- Politser 与移动传感器规划：指出重复检测的价值取决于结果的可重复性，或建模相关视角；但本文测量的是视角变化很小的场景，并把复发率一直带到地面队调度。
- 应急服务中的“先核实还是先派队”：是成熟问题，队列理论也有“最强信号优先”“预留服务器”“优先级可能错时派队”等结果；但作者称在其检索范围内，没有工作把“会重复证据的假任务”和“在途中到达的裁决”放进同一个队列。

> **缺口一句话**
>
> 现有规则把“累计命中次数”同时当作“可以派队”和“不必再看图”的依据，但固定假目标的重复命中不是独立证据，计数只能排序、不能确认；而“早派队”和“继续复核”本应是两个可以分开的决策。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改这个环节而不是别的：检测器本身在论文里是固定的，作者没有训练新模型，也没有改阈值来“根治”复发——材料明确说更高阈值本身不是补救，因为模拟中树下的人一个序列达到两次 hit 的概率是 80%，达到六次只有 6%。真正可改的是调度层：把“队伍可以出发”和“人工复核是否继续”拆开。这样，计数仍然可以用来排序和触发一个可撤回的动作，而确认交给一个不重复检测器错误的证据源。

> **改动逻辑**
>
> 重复检测的证据有上限：如果假警报中有比例 w 与人的命中率一样持久，那么无论看多少帧，似然比最多到 1/w（本文约 14）。一次人工复核的似然比是 0.90/0.07=12.9，几乎等于无限次观看能加的全部。因此“两 hit 先派队”是合理的可逆步骤，而“确认”必须靠复核。

> **借力点、代价与适用边界**
>
> 借力点：复核继续运行，所以错误出发只损失已经在路上的行程，拒绝还能撤回等待中的候选；早派队还能救回复核者误拒的人。代价：假警报多时，早派队会浪费队伍时间；论文在 450 个/km² 的经验率下，临时派队比等待慢 1.6 分钟。适用边界：当假警报占满队伍时间、复核短且有独立第二复核者时，等待反而一样快；当队伍有富余或事先无法判断时，组合策略更合适。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分三层：第一层在公开热成像影像上做物体级测量，得到假警报的复发率；第二层用一个简短的统计论证说明重复检测的证据上限；第三层把测得的率带进配对搜索仿真，在相同命中记录上重放不同调度策略。论文强调所有策略看到相同的 hit、相同时间、同一物体得到相同裁决，因此策略差异只来自对候选的处理方式。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 物体级测量 | 两套公开 nadir 热成像飞行（第一套 4 个森林地点 + 1 个开阔地；BAMBI 29 次飞行、18 个地点），YOLO11s 检测器 | 154 个森林物体的 hit 分布；10 个物体贡献 55/88 次 hit；Beta(0.140, 4.868) 拟合 |
| 证据上限论证 | 人的每帧命中率 p、与 p 同率的假警报比例 w | 似然比上限 1/w；经验率下 w=0.072、上限 13.9 |
| 配对仿真 | 17 架无人机、120 分钟、0.44 km² 森林、1–5 支队伍、复核时间与错误率等假设 | 到达时间、到达概率、95 分位 regret、无人失踪时的队伍分钟浪费 |

**操作步骤**

1. **测量复发率**：在每帧上运行人员检测器，物体首次分数 ≥0.25 记为报警，随后约 1 米间隔的 24 帧中分数 ≥0.6 记为 hit；按物体统计 hit 数，并用 Beta 分布拟合 154 个物体的 hit 率。
2. **推导证据上限**：假设假警报中比例 w 与人的命中率相同，且固定物体率后各帧独立；对任意 hit/miss 记录 h，证明似然比不超过 1/w，说明更多帧只能逼近上限。
3. **把率带进仿真**：用 Beta 拟合的率生成假警报复发；人员检测率、密度、复核错误等用假设值。经验率机制直接使用测量率；比率缩放机制把假警报率缩到与人的对比为 0.10（检查过的物体为 0.07）；合成压力机制给每个物体 0.44 倍人的命中率。
4. **配对重放策略**：同一份 hit 记录上重放 14 种策略：Review-gated、Bypass、Provisional、Secondary review、Combined，以及 m=2,4,6 的阈值和组合策略的部分版本；比较到达时间、到达概率、regret 和浪费。

**公式**

```text
$P_{j}(m)=1-\bigl(1-\Pr\{\mathrm{Bin}(24,r)\geq m\}\bigr)^{j}$
```

**白话：**一个固定假目标每帧触发 hit 的概率是 r，无人机反复回访 j 个序列，每个序列看 24 帧；只要有一个序列里 hit 数达到 m，这个物体就会被当成候选。r>0 时，随着回访次数 j 增加，P_j(m) 趋近 1——只要没有裁决把它移出列表，它迟早会攒够 hit。

**公式**

```text
$\Lambda(h)=\frac{\Pr(h\mid\text{person})}{\Pr(h\mid\text{false alarm})}\leq\frac{1}{w}.$
```

**白话：**Λ(h) 是记录 h 把“这是人”的赔率放大的倍数。因为有一部分比例 w 的假警报与人的命中率完全相同，它们产生记录 h 的频率至少是人的 w 倍，所以分母至少是分子的 w 倍，Λ 永远不超过 1/w。经验率下 w=0.072，上限约 13.9；24 帧里两次 hit 只放大 4.3 倍，六次 10.6 倍。

> **贯穿例子：一个暖树顶如何被处理**
>
> 假设一个暖树顶在 BAMBI 影像里每帧有 0.121 的 hit 概率（与假设的人相同）。无人机第一次飞过，报警后 24 帧里出现 2 次 hit，成为候选。按 Provisional 策略，队伍可以先出发；同时复核者看这张图，以 0.07 的概率误接受、0.10 的概率误拒人。如果复核拒绝这个树顶，它从等待列表移除，但已经在路上的队伍不会停——这就是“错误出发只损失已在路上的行程”。如果复核者误拒的是一个真人，队伍已经出发，仍可能找到他；论文说临时派队相对等待的 1.7 分钟优势，主要来自这类被误拒的人。反过来，如果采用 Bypass，树顶不经复核直接派队，且没有裁决能撤回它，队伍会一次次走向它。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：主结果来自 600 个设计设定，每个设定 300 次任务，随机抽取事件模型输入：1–5 支队伍、每 km² 最多 500 个假警报、每次复核 5–300 秒、假拒绝率最高 35%、图像平均延迟最高 30 分钟。另有 900 个森林世界 × 4 次任务的固定场景，以及经验率、比率缩放、合成压力三种机制。基准情形是 2 支队伍、1 名复核者、每张图 10 秒、误拒人 0.10、误受持久假警报 0.07。

*表 1：600 个设计设定上的结果（时间单位分钟）*

| Policy | Time | Arrival | Regret | Waste |
| --- | --- | --- | --- | --- |
| Review-gated | 89.5 | 48 % | 21.1 | 33 |
| Secondary review | 87.4 | 52 % | 18.1 | 40 |
| Bypass, $m=2$ | 83.8 | 54 % | 13.9 | 117 |
| Provisional, $m=2$ | 82.1 | 57 % | 5.3 | 106 |
| Combined | 80.7 | 59 % | 1.1 | 123 |

数字解读：Combined 平均 80.7 分钟、到达率 59%，比 Review-gated 的 89.5 分钟、48% 快 8.8 分钟；论文说大部分领先来自 Review-gated 从未到达的人。速度主要来自早派队：Provisional 单独就是 82.1 分钟，排序、改派和二次复核各只加 0.3 到 0.7 分钟，但它们把 95 分位 regret 从 5.3 降到 1.1 分钟。代价是浪费：无人失踪时 Combined 每任务 123 队伍分钟，Review-gated 33；复核 42 次对 23 次。Bypass 在两次 hit 时既比 Provisional 慢又更浪费。

复核值多少：两次 hit、150 个/km² 的经验率下，Bypass 比 Provisional 晚到 4.3 [3.6, 5.0] 分钟；450 个/km² 时晚 16.4 [15.2, 17.7] 分钟，主要因为到达概率从 72% 降到 56%。但小数字依赖假设：重采样成像地点后区间变为 [1.5, 6.9] 分钟；重叠帧权重 0.3 时降到 1.6 [0.9, 2.2] 分钟；比率缩放机制下是 0.6 [0.3, 1.0] 分钟。450 个/km² 时各变体都在 4 到 16 分钟之间。要求六次 hit 会让 Bypass 在测量率机制下几乎免费，但经验率 150 个/km² 时每任务 14.8 张图中有 13.8 张低于该阈值，丢掉它们会把平均到达时间从 55.1 分钟推到 88.4 分钟。

早派队值多少：10 秒复核者下，经验率 150 个/km² 时 Provisional 比 Review-gated 快 1.7 [1.0, 2.4] 分钟；如果复核者从不误拒人，它反而慢 2.1 [1.8, 2.4] 分钟。设计设定中 7.4 分钟收益里有 5.5 分钟来自复核者误拒人的任务。450 个/km² 时代价超过收益，Provisional 比等待慢 1.6 [0.9, 2.2] 分钟。

> **读数字前先看条件**
>
> 表 1 的 600 个设定是随机抽取的，论文明确说“每个条件在真实搜救中出现的频率未知”，且人员检测率、复核错误率、密度都是假设值。经验率机制下 Bypass 的 4.3 分钟延迟在重采样地点后区间是 [1.5, 6.9]，在重叠帧权重 0.3 时降到 1.6 分钟；比率缩放机制下只有 0.6 分钟。因此“复核值多少”高度依赖你信哪个复发率机制。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“少数物体贡献多数重复命中”；S2 支持“计数只能排序不能确认”；S3 支持“复核与早派队应分开，且复核价值随密度上升”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **Bypass vs Provisional（隔离复核价值）** ｜ 状态：已报告
  - 设置：同为两次 hit，唯一差别是是否继续复核；经验率机制，150 与 450 个/km²
  - 结果：150 个/km² 时 Bypass 晚 4.3 [3.6, 5.0] 分钟；450 个/km² 时晚 16.4 [15.2, 17.7] 分钟，到达概率 72%→56%
  - 判断：复核在假警报密集时价值大；在稀疏时价值小且依赖复发率机制
- **Provisional vs Review-gated（隔离早派队价值）** ｜ 状态：已报告
  - 设置：经验率 150 个/km²，10 秒复核者；另设“复核者从不误拒人”对照
  - 结果：Provisional 快 1.7 [1.0, 2.4] 分钟；若复核者从不误拒人则慢 2.1 [1.8, 2.4] 分钟；设计设定中 7.4 分钟收益的 5.5 分钟来自误拒任务
  - 判断：早派队的主要收益是救回被误拒的人，而非省下裁决时间
- **Combined 的排序、改派与二次复核** ｜ 状态：已报告
  - 设置：在 Provisional 基础上逐项加入排序、改派、二次复核；600 个设计设定
  - 结果：各项只加 0.3 到 0.7 分钟平均时间，但把 95 分位 regret 从 5.3 降到 1.1 分钟
  - 判断：这些组件主要改善恶劣设定的一致性，而非平均速度
- **占用份额分析（何时等待追平）** ｜ 状态：已报告
  - 设置：按“无人失踪时假警报占队伍时间比例”分组；343 个设定 <30%，91 个 ≥90%
  - 结果：<30% 时保留复核无收益、早派队省 10.2 [9.5, 10.9] 分钟；≥90% 时复核值 8.3 [6.9, 9.9] 分钟、早派队无可测收益；38 个 ≥90% 且复核 <30 秒的设定中 Combined 与 Secondary review 持平（0.3 [−0.7, 1.3] 分钟），浪费 299 对 153 队伍分钟
  - 判断：假警报占用队伍时间的比例决定两个决策的相对价值；论文注明该分析是事后做的，只定位收益不隔离原因
- **第二复核者是否独立** ｜ 状态：已报告
  - 设置：合成压力机制 150 个/km²，立即二次复核；两复核者独立出错 vs 第二人重复第一人
  - 结果：独立时比 Review-gated 快 4.2 分钟；重复时只快 0.4 分钟
  - 判断：二次复核必须增加信息，否则几乎无效
- **重叠帧权重 0.3 的稳健性检查** ｜ 状态：已报告
  - 设置：把连续帧的权重设为 0.3，重跑预先固定的五个假设
  - 结果：H5（经验率 150 个/km² 下 Bypass 代价超过 1.5 分钟）在权重 0.3 时未成立（p=0.40，未校正）；其余四个假设成立
  - 判断：低密度下“复核有价值”的结论对帧重叠假设敏感
- **真实复核者错误率与独立性** ｜ 状态：未报告
  - 设置：论文假设复核者误拒 0.10、误受 0.07，且错误不依赖 hit 数；未做真实复核者实验
  - 结果：材料未报告真实复核者数据
  - 判断：复核价值与二次复核价值的核心输入是假设值
- **不同传感器或视角的验证机器人** ｜ 状态：未报告
  - 设置：论文在讨论中提出“不同传感器或视角的验证机器人应比仅仅更快的机器人更有价值”，但明确说没有仿真
  - 结果：材料未报告该实验
  - 判断：这是建议方向，不是已验证结论

分析：这些消融的共同结论是，两个决策的价值随“假警报占用队伍时间的比例”反向移动。队伍有富余时，保留复核几乎不带来收益，早派队省下约 10 分钟；假警报占满队伍时间时，复核值约 8 分钟，早派队无可测收益。排序、改派和二次复核不主要提升平均速度，而是把最坏设定的 regret 从 5.3 压到 1.1 分钟。二次复核只有在两个复核者独立出错时才有效（4.2 分钟对 0.4 分钟）。需要强调：占用份额分析是事后做的，论文自己说它“定位收益而不隔离原因”；H5 在重叠帧权重 0.3 时未成立，说明低密度下复核价值的结论对帧相关性假设敏感。

**论文自述局限**

- 复核者是假设的：没有找到同时给出两种错误率的真实复核者数据；复核者是否会被欺骗检测器的物体欺骗、两人多常犯同样的错，未知；比较一次复核与多次观看时假设复核错误不依赖 hit 数。
- 人员检测是假设的：模拟中人的报警率和 hit 率没有在飞行中测量；每种树冠只用一个值，只有第 6 节的论证做了范围检查。
- 复发率只是一个测量案例：来自 14 个地点、一个视角、一个训练外检测器；两种率迁移方式在低密度下对“Bypass 是否有代价”意见不一致。
- 仿真简化：队伍走直线、每次观测都匹配到正确物体、队伍到达“人首次被看到的地方”就算到达，而四个人中有一个会走动；模拟器可以整场隐藏一个人，但从不隐藏持久假警报。
- 空闲队伍等待没有成本；如果它们本应在搜索，每一分钟浪费都有代价。
- 因此论文明确说：这些分钟数是在模型内比较策略，不预测真实行动。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在 14 个森林地点的公开热成像数据上，10 个假警报物体贡献了 88 次 hit 中的 55 次；计数可以排序候选，但不能确认人。
- 若比例 w 的假警报与人的命中率相同，任何长度的观看记录把“是人”的赔率放大的倍数不超过 1/w；经验率下 w=0.072、上限约 13.9，而一次假设复核的似然比是 12.9。
- 在 600 个设计设定中，早派队 + 持续复核 + 改派的组合策略到达率 59%、平均 80.7 分钟，对比等待每个裁决的 48%、89.5 分钟；代价是无人失踪时 123 对 33 队伍分钟。
- 早派队的主要收益来自救回复核者误拒的人；去掉复核的代价在测量复发率下从 0 到 16 分钟不等。
- 当假警报占满队伍时间、复核短且有独立第二复核者时，等待可以一样快且浪费约一半。

**结论成立的条件**

- 假警报复发率采用 BAMBI 测量值或比率缩放值；在合成压力机制或重叠帧权重 0.3 下，低密度结论会变弱。
- 复核者误拒率约 0.10、误受率约 0.07，且错误不依赖 hit 数；复核者更差时复核价值下降。
- 二次复核者必须独立出错；若重复第一人的判断，收益从 4.2 分钟降到 0.4 分钟。
- 人员检测率、密度、队伍数等假设值在论文设定的范围内；论文明确说这些条件在真实搜救中的出现频率未知。
- 队伍空闲等待无成本；若空闲队伍本应搜索，浪费的代价会改变比较。

**仍不确定或未覆盖的部分**

- 真实复核者在复发假警报上的两种错误率，以及两名复核者犯同样错误的频率。
- 真实飞行中人的检测率与假警报密度；论文只测量了复发率。
- 不同传感器或视角的验证机器人是否真的比“仅仅更快”的机器人更有价值——论文明确说没有仿真。
- 队伍在空闲时本应搜索的成本；论文假设等待无成本。
- 真实队伍演练的日志；论文结论部分把“带真实队伍的记录演练”列为下一步最需要的测量。

> **带走一句话**
>
> 重复命中只能让队伍先出发，不能替代人看一眼；是否值得早派队，取决于假警报占掉队伍多少时间。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 3 句 — “10 of 154 false-alarm objects produced 55 of the 88 repeat detections” 支持：少数假警报物体贡献多数重复命中，计数只能排序不能确认
- **[S2]** §4 第 4 段 — “Counts rank but do not confirm.” 支持：计数可以排序候选但不能确认人
- **[S3]** 摘要第 4 句 — “no number of looks can raise the odds of a person by more than $1/w$ , here about 14, and one human review carries almost as much.” 支持：重复检测的证据上限与一次复核的近似等价性
- **[S4]** §7.1 第 1 段 — “At two hits and 150 objects per km2, a team arrives 4.3 [3.6, 5.0] min later under bypass than under provisional dispatch in the empirical-rate regime” 支持：经验率低密度下去掉复核的代价
- **[S5]** §7.1 第 1 段 — “At 450 objects the delay is 16.4 [15.2, 17.7] min, mostly because no team arrives at all: arrival probability falls from 72 to 56 %.” 支持：高密度下去掉复核的代价主要来自到达概率下降
- **[S6]** §7.2 第 1 段 — “Over the designed settings, 5.5 of the 7.4 min gained come from missions in which the reviewer rejects the person.” 支持：早派队收益主要来自救回被误拒的人
- **[S7]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：假警报占用份额低时早派队价值大、复核无收益
- **[S8]** §7.3 第 1 段 — “In the 91 settings at 90 % or more, the review is worth 8.3 [6.9, 9.9] min and leaving early nothing measurable.” 支持：假警报占用份额高时复核价值大、早派队无可测收益
- **[S9]** §7.4 表 1 — “Combined | 80.7 | 59 % | 1.1 | 123” 支持：组合策略的平均时间、到达率、regret 与浪费
- **[S10]** §7.4 表 1 — “Review-gated | 89.5 | 48 % | 21.1 | 33” 支持：等待每个裁决的基线结果
- **[S11]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：组合策略的浪费与复核次数代价
- **[S12]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min), although secondary review wastes 153 team-minutes against 299.” 支持：高占用、短复核时等待可追平且浪费约一半
- **[S13]** §7.4 第 4 段 — “immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核必须独立出错才有效
- **[S14]** §6 第 2 段 — “$\Lambda(h)=\frac{\Pr(h\mid\text{person})}{\Pr(h\mid\text{false alarm})}\leq\frac{1}{w}.$” 支持：重复检测似然比上限的公式
- **[S15]** §6 第 3 段 — “In the empirical-rate regime, $w=0.072$ and the ceiling is 13.9.” 支持：经验率下的上限数值
- **[S16]** §6 第 3 段 — “One verdict from the assumed reviewer multiplies the odds by $0.90/0.07=12.9$ , nearly the most that unlimited looking could add.” 支持：一次复核的似然比接近无限观看的上限
- **[S17]** §3 第 2 段 — “$P_{j}(m)=1-\bigl(1-\Pr\{\mathrm{Bin}(24,r)\geq m\}\bigr)^{j},$” 支持：固定假目标随回访次数增加而迟早达到 hit 阈值的公式
- **[S18]** §5 第 2 段 — “The empirical-rate regime uses them as measured. The ratio-scaled regime shrinks them to keep the measured contrast with a person: 0.10 for all false alarms in the planned runs, and 0.07 for the inspected objects in a later rerun.” 支持：两种率迁移机制的定义
- **[S19]** §5 第 4 段 — “The designed settings are 600 random draws of the event model’s inputs, with 300 missions each: one to five teams, up to 500 false alarms per km2, 5 to 300 s per review, up to 35 % false rejections, and mean image delays of up to 30 min.” 支持：600 个设计设定的实验条件
- **[S20]** §5 第 4 段 — “They span a range that includes many slow verdicts; how often each condition arises in real searches is unknown.” 支持：设计设定的条件在真实搜救中的频率未知
- **[S21]** §7.1 第 2 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min. Giving overlapping frames a weight of 0.3 reduces it to 1.6 [0.9, 2.2] min.” 支持：低密度复核代价对地点重采样与帧重叠假设敏感
- **[S22]** §7.1 第 3 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold. Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高 hit 阈值不能替代复核
- **[S23]** §7.2 第 1 段 — “If the reviewer never rejected a person, it would be slower, by 2.1 [1.8, 2.4] min.” 支持：早派队收益依赖复核者会误拒人
- **[S24]** §7.2 第 2 段 — “At 450 objects in the empirical-rate regime the price exceeds the gain, and provisional dispatch is 1.6 [0.9, 2.2] min slower than waiting.” 支持：高密度下早派队代价超过收益
- **[S25]** §7.4 第 2 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：速度主要来自早派队，其他组件平均贡献小
- **[S26]** §7.4 第 2 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：排序、改派与二次复核主要改善恶劣设定的一致性
- **[S27]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：合成压力下二次复核在联系行走队伍受限时领先
- **[S28]** §8 Limitations 第 1 条 — “The reviewer is assumed. We found no source for both error rates of people who judge crops from a person detector.” 支持：复核者错误率是假设值
- **[S29]** §8 Limitations 第 2 条 — “Person detection is assumed. The simulated person’s alarm and hit rates were not measured in flight.” 支持：人员检测率是假设值
- **[S30]** §8 Limitations 第 3 条 — “Recurrence is one measured case. The rates come from 14 sites, one viewing direction and one detector outside its training data.” 支持：复发率只来自一个测量案例
- **[S31]** §8 Limitations 第 5 条 — “Idle teams wait at no cost. Where they would be searching, every wasted minute has a price.” 支持：空闲队伍等待无成本的假设
- **[S32]** §8 Limitations 末段 — “The minutes therefore compare policies within a model and do not forecast an operation.” 支持：结果只在模型内比较，不预测真实行动
- **[S33]** Appendix B 第 1 段 — “H5 is not demonstrated at a weight of 0.3 ( $p=0.40$ , uncorrected).” 支持：低密度复核代价假设在帧重叠权重 0.3 时未成立
- **[S34]** Appendix B 第 1 段 — “The analyses by occupied share were made after these tests on the recorded runs, so they locate a gain without isolating its cause.” 支持：占用份额分析是事后做的，只定位收益不隔离原因
- **[S35]** §8 第 2 段 — “By the same reasoning, a verifying robot with a different sensor or viewpoint should be worth more than one that is merely faster, although we have not simulated one.” 支持：不同传感器/视角的验证机器人是未仿真的建议方向
- **[S36]** §4 第 1 段 — “The BAMBI analysis rests on 154 forest objects at 14 sites, all inspected by eye and found to be neither people nor animals.” 支持：BAMBI 测量样本的构成
- **[S37]** §4 第 2 段 — “If frames were independent with the same mean rate, 0.7 % of objects would collect three or more hits in 12 frames; 4.5 % did.” 支持：复发命中远超独立帧假设的预期
- **[S38]** §4 第 4 段 — “In the first collection, ordering people and false alarms by hits in 12 frames was wrong in 14 [4, 25] % of pairs, against 50 % at random.” 支持：计数排序优于随机但仍会出错
- **[S39]** §4 第 4 段 — “at the alarm score, 5 of 78 BAMBI forest objects seen in 24 later frames fired in every one, as did 6 of 15 labeled people. No threshold on the count separates those objects from a person.” 支持：任何计数阈值都无法把最持久的假警报与人分开
- **[S40]** §6 第 4 段 — “At 150 objects per km2, a search area of 0.44 km2 holds on average 4.8 false alarms as persistent as the person (Fig. 3b).” 支持：搜索区域内与人的持久性相同的假警报数量
- **[S41]** §6 第 4 段 — “The number is 10.2 for a rate of 0.05 and still 1.0 for 0.30. It falls to 0.2 at 0.454, the value assumed for open ground, where a count could come close to confirming a person.” 支持：证据上限论证适用于部分被遮挡的人，开阔地例外
- **[S42]** §6 第 4 段 — “We derived this section after the simulations; it explains their results and was not a prediction.” 支持：第 6 节论证是事后推导，不是预测
- **[S43]** §7.1 第 3 段 — “The review is worth less when the reviewer is worse. One who accepts three false alarms in five, instead of 7 %, removes most of the benefit.” 支持：复核者更差时复核价值下降
- **[S44]** §7.4 第 2 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下组合策略家族仍排第一
- **[S45]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势在图像延迟或复核慢时消失
- **[S46]** §5 第 1 段 — “In the base case, two teams serve one reviewer who needs 10 s per image, rejects a person with probability 0.10 and accepts a persistent false alarm with probability 0.07.” 支持：基准情形的复核者参数
- **[S47]** §5 第 1 段 — “All policies see the same hits at the same times and would receive the same verdict on the same object.” 支持：配对仿真设计：策略差异只来自候选处理方式
- **[S48]** §5 第 3 段 — “A third regime, synthetic stress, gives every object 0.44 times a person’s hit rate, which is harsher than our imagery suggests.” 支持：合成压力机制的定义
- **[S49]** §5 第 4 段 — “Fixed scenarios change one or two inputs at a time and use 900 forest worlds with four missions each.” 支持：固定场景的规模
- **[S50]** §5 第 5 段 — “The policies, five hypotheses with their limits, and the scoring were fixed before any mission on the three test forests was simulated.” 支持：策略、假设与评分预先固定
- **[S51]** §5 第 5 段 — “All five held in the main runs, and one did not hold under the frame-overlap check (Appendix B).” 支持：五个预先假设在主运行中成立，一个在帧重叠检查中未成立
- **[S52]** §7.4 第 2 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：组合策略领先主要来自等待策略从未到达的人
- **[S53]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：同为两次 hit，Bypass 比 Provisional 既慢又浪费
- **[S54]** §7.1 第 2 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下复核代价在各变体中稳定在 4 到 16 分钟
- **[S55]** §7.1 第 2 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放机制下低密度复核代价很小
- **[S56]** §7.1 第 3 段 — “Requiring six hits makes bypass nearly free in the regimes with measured rates (Fig. 4b), but it does not replace the reviewer.” 支持：提高阈值使 Bypass 几乎免费但不能替代复核
- **[S57]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：早派队收益不是来自省下裁决时间
- **[S58]** §7.3 第 1 段 — “In the fixed scenarios, neither density nor hit rate alone produces this ordering.” 支持：占用份额而非单一密度或命中率决定两个决策的相对价值
- **[S59]** §8 第 1 段 — “The count should release a team, not replace the review.” 支持：论文的核心设计主张
- **[S60]** §8 第 2 段 — “If false alarms leave the teams slack, or nobody can say beforehand, and speed comes first, the combined policy is the choice.” 支持：组合策略的适用条件
- **[S61]** §8 第 2 段 — “If false alarms take nearly all team time, reviews are short and an independent second reviewer is available, secondary review is as fast at about half the waste.” 支持：二次复核策略的适用条件
- **[S62]** §8 第 2 段 — “Where effort must stay low, secondary review wastes little more than waiting for a single verdict and is faster on average.” 支持：低浪费需求下二次复核的定位
- **[S63]** §9 Conclusion — “The measurements most needed next are the error rates of real reviewers on recurring false alarms, the density of such objects across forests, and a logged exercise with real teams.” 支持：论文指出的下一步最需要的测量
- **[S64]** §1 Introduction 第 4 段 — “The false-alarm recurrence rates come from public imagery. The rates at which a person is detected, the radio link, false-alarm density, reviewer behavior and team movement are assumptions. We flew no drones, and no reviewer or ground team took part.” 支持：测量与假设的边界
- **[S65]** §3 第 2 段 — “A higher threshold is no remedy by itself: under trees, one sequence of the simulated person reaches two hits in 80 % of cases and six in only 6 %.” 支持：提高阈值不能根治复发问题
- **[S66]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：合成压力下二次复核在联系行走队伍受限时领先
- **[S67]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势在图像延迟或复核慢时消失
- **[S68]** §7.4 第 2 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下组合策略家族仍排第一
- **[S69]** §7.4 第 2 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：组合策略领先主要来自等待策略从未到达的人
- **[S70]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：同为两次 hit，Bypass 比 Provisional 既慢又浪费
- **[S71]** §7.1 第 2 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下复核代价在各变体中稳定在 4 到 16 分钟
- **[S72]** §7.1 第 2 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放机制下低密度复核代价很小
- **[S73]** §7.1 第 3 段 — “Requiring six hits makes bypass nearly free in the regimes with measured rates (Fig. 4b), but it does not replace the reviewer.” 支持：提高阈值使 Bypass 几乎免费但不能替代复核
- **[S74]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：早派队收益不是来自省下裁决时间
- **[S75]** §7.3 第 1 段 — “In the fixed scenarios, neither density nor hit rate alone produces this ordering.” 支持：占用份额而非单一密度或命中率决定两个决策的相对价值
- **[S76]** §8 第 1 段 — “The count should release a team, not replace the review.” 支持：论文的核心设计主张
- **[S77]** §8 第 2 段 — “If false alarms leave the teams slack, or nobody can say beforehand, and speed comes first, the combined policy is the choice.” 支持：组合策略的适用条件
- **[S78]** §8 第 2 段 — “If false alarms take nearly all team time, reviews are short and an independent second reviewer is available, secondary review is as fast at about half the waste.” 支持：二次复核策略的适用条件
- **[S79]** §8 第 2 段 — “Where effort must stay low, secondary review wastes little more than waiting for a single verdict and is faster on average.” 支持：低浪费需求下二次复核的定位
- **[S80]** §9 Conclusion — “The measurements most needed next are the error rates of real reviewers on recurring false alarms, the density of such objects across forests, and a logged exercise with real teams.” 支持：论文指出的下一步最需要的测量
- **[S81]** §1 Introduction 第 4 段 — “The false-alarm recurrence rates come from public imagery. The rates at which a person is detected, the radio link, false-alarm density, reviewer behavior and team movement are assumptions. We flew no drones, and no reviewer or ground team took part.” 支持：测量与假设的边界
- **[S82]** §3 第 2 段 — “A higher threshold is no remedy by itself: under trees, one sequence of the simulated person reaches two hits in 80 % of cases and six in only 6 %.” 支持：提高阈值不能根治复发问题

**论文自述局限**

- 复核者是假设的：没有找到同时给出两种错误率的真实复核者数据；复核者是否会被欺骗检测器的物体欺骗、两人多常犯同样的错，未知；比较一次复核与多次观看时假设复核错误不依赖 hit 数。
- 人员检测是假设的：模拟中人的报警率和 hit 率没有在飞行中测量；每种树冠只用一个值，只有第 6 节的论证做了范围检查。
- 复发率只是一个测量案例：来自 14 个地点、一个视角、一个训练外检测器；两种率迁移方式在低密度下对“Bypass 是否有代价”意见不一致。
- 仿真简化：队伍走直线、每次观测都匹配到正确物体、队伍到达“人首次被看到的地方”就算到达，而四个人中有一个会走动；模拟器可以整场隐藏一个人，但从不隐藏持久假警报。
- 空闲队伍等待没有成本；如果它们本应在搜索，每一分钟浪费都有代价。
- 论文明确说：这些分钟数是在模型内比较策略，不预测真实行动。

**建议后续验证**

- 在真实复核者身上测量对复发假警报的误拒率与误受率，并检验两名复核者犯同样错误的频率。
- 在真实飞行中测量人员检测率、假警报密度与无线电链路，替代当前的假设值。
- 用带真实地面队的记录演练验证“早派队 + 持续复核”与“等待裁决”的到达时间与浪费差异。
- 仿真一个使用不同传感器或视角的验证机器人，检验“增加信息”是否比“仅仅更快”更有价值。
- 在空闲队伍本应搜索的成本模型下重跑策略比较，检验等待无成本假设的影响。
- 在更多森林、更多视角与更多检测器上重复复发率测量，检验 BAMBI 单一案例的外推性。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49120/fig-01.png)

*图 1：Figure 1: Without review, teams walk from one false alarm to the next while the person waits. One example from the synthetic stress regime, not an average. (a) Thermal crops from two BAMBI flights [ 3 ] , chosen because all 24 later frames score 0.25 or more. (b) One simulated search with two teams that may leave on two hits, with review omitted (bypass) or continued (provisional). Numbers give the order of trips to false alarms; three walks are drawn bent to pass a mark, and unfinished ones are omitted. (c) Candidates waiting when team A becomes free. (d) A team arrives after 86 min with bypass and 37 with provisional dispatch; waiting for each verdict would have taken 34. Pale ends are unfinished walks. ｜ 出处：https://arxiv.org/html/2612.49120v1/fig1.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
