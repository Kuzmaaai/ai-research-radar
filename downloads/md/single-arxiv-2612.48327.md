# Interject: Measuring the Value of Interrupting a Robot Policy

> 单篇精读 · SINGLE

**核心主张：**用同状态分支与配对回合，量化打断冻结VLA到底带来多少净增益。

- 作者：Ziying Song、Zejian Kang、Lei Yang、Lin Liu、Shaoqing Xu、Mingyu Ma、Helong Huang、Peiliang Wu、Caiyan Jia、Xiangru Huang、Chen Lv
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.RO
- 方向：VLA
- 任务：VLA · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48327v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

视觉-语言-动作（VLA）策略把相机图像和指令映射成机器人动作，但它们在扰动下的表现差异极大。论文给出的例子是：在 LIBERO-PRO 上，π0.5 在指令改写时成功率为 95.3%，而在物体位置互换时只有 29.0%。于是自然出现一种“慢系统监督快系统”的思路：在选定时刻让语言模型介入，请求重新抓取、改写指令或设置子目标。

问题在于，一次纠正之后回合成功了，并不能说明纠正帮了忙。机器人可能本来就会自己恢复；监督器也可能只是“认识这个任务”，而不是“看懂了眼前这个状态”。论文开篇的 moka pot 例子把这种歧义讲得很具体：同一个“把夹爪移到壶上方”的动作，在夹爪停在壶把手时会把原本能成功的尝试弄坏，在夹爪停在炉灶旋钮时却能把任务救回来。

这篇论文值得读的地方在于，它不提出新的监督器架构，而是提出一套测量协议 Interject，回答一个更基础的问题：一次打断相对于“让机器人继续跑”到底增加了多少成功概率。它把“成功翻转”拆成“救回”和“弄坏”，并加入任务查表、留出任务等对照，用来检验监督器到底贡献了什么。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于 VLA 运行时监督与失败恢复这条线：VLA 默认执行，监督器在选定检查点短暂介入，然后交还控制权。论文明确把自身定位为“测量协议”，而不是新的控制器。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 冻结 VLA 策略 π、任务指令、相机图像、机器人进度；在检查点处可选动作菜单 A(s)，始终包含 continue |
| 可选纠正 | retry（张开夹爪并回到起始位姿）、pregrasp（把张开的夹爪移到物体上方）、rephrase（改写指令）、subgoal（短指令限时窗口） |
| 输出 | 每个检查点选择 continue 或一个纠正动作；每个回合最多 3 次检查、1 次纠正 |
| 成功标准 | 在原始步数预算 H 内完成任务，纠正消耗的步数计入预算 |
| 评测基准 | LIBERO-PRO（π0.5）、RoboCasa365（Xiaomi-Robotics-1）、RoboTwin 2.0（LingBot-VLA） |

需要强调：所有实验都在仿真中进行，纠正动作是脚本化的。pregrasp 需要标定过的深度相机；语言模型先在图像中标出物体，再用深度反投影得到三维点。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，失败检测器只回答“会不会失败”，不回答“纠正是否比继续更好”；第二，很多工作用“纠正后成功”当作“纠正有效”，但没有同状态的反事实对照，机器人自己恢复会被记到纠正头上；第三，监督器可能只是记住了任务，而不是判断了当前状态，缺少任务查表和留出任务这类对照。

**既有路线及其局限**

- 失败检测与解释（REFLECT、DoReMi、AHA、SAFE 等）：检测或解释失败，但不量化纠正相对于继续的净价值。
- 语言监督与纠正（Inner Monologue、Hi Robot、Yell At Your Robot 等）：能改写指令或重规划，但“纠正后成功”不等于“纠正有帮助”。
- 同状态分支与重放（RESCUE、MAGMA-GEN、CheckVLA）：已经用恢复检查点或重执行来验证纠正，但论文指出它们没有同时给出多动作菜单的增益/代价、触发器所选状态上的检验，以及任务查表和留出任务对照。
- 结果翻转是否等于救回（Vasudev 等、Sheng 等、RoboIntervene）：已有工作指出需要同种子重跑作为安慰剂，但论文把这一思想扩展成三基准上的完整协议。

> **缺口一句话**
>
> 缺的不是“能不能检测失败”，而是“在同状态、同截止时间下，一次打断相对于继续到底净增多少成功，以及这个增益在闭环和留出任务上是否还在”。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“评测环节”而不是改“监督器架构”。理由很直接：如果评测本身把机器人自己恢复算成纠正的功劳，那么任何监督器看起来都会有效，架构比较就失去意义。所以它先建立一把尺子：从同一个仿真状态出发，分别执行每个候选动作和 continue，在相同截止时间下比较成功率。

借力点有两个。一是仿真器可以保存和恢复状态，因此能做同状态分支；二是策略的动作采样噪声可以按种子控制，因此重复运行之间的差异只来自噪声。代价是：所有结论都依赖仿真，且查询期间仿真暂停（学习型监督器中位 15 秒），成功率的含义不覆盖真实运动中的机器人。

> **改动逻辑**
>
> 把“纠正后成功”换成“纠正相对于一次新鲜 continue 的边际”，再用任务查表和留出任务剥离“认识任务”的贡献。这样监督器只被记功于它相对于“让机器人继续”和“知道任务”额外增加的部分。

> **适用边界**
>
> 协议假设触发器选中的状态与测量时的状态分布一致；论文自己指出这个假设可能不成立，因此把盈亏平衡精度当作“救回与破坏不对称性的摘要”，而不是决策规则，并直接在闭环中测试触发器。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

Interject 分两层：检查点层做同状态分支，估计每个动作相对于 continue 的价值；回合层做同起点配对，检验完整监督器在闭环中的净效果。下面按输入到输出走一遍。

*方法输入与输出*

| 层级 | 输入 | 输出 |
| --- | --- | --- |
| 检查点层 | 冻结 VLA π、状态 s、剩余预算、动作菜单 A(s) | 每个动作的 V^π(s,a) 与 Δ^π(s,a)；按可能失败/可能成功分组的增益 g_a 与代价 ℓ_a |
| 回合层 | 同一初始状态的两条完整回合（有/无纠正） | 配对结果翻转：救回数、弄坏数、净变化与置信区间 |

**操作步骤**

1. **选检查点**：每条 rollout 最多保留 3 个检查点：定时网格点（LIBERO-PRO 每 60 步）和停滞点（30 步内腕部位移小于 1.5 cm），停滞点优先。
2. **同状态分支**：对每个检查点的每个菜单动作（含 continue），恢复仿真状态，执行动作后交还 π，记录是否在原始截止时间 H 内成功；每个动作先跑 2 次，结果不一致时补到 4 次。
3. **分离选择与评估**：用一次运行选择动作或分组，用另一次运行打分，然后交换角色取平均，避免用同一结果既分组又打分。
4. **算增益与代价**：按分组 continue 的失败/成功，分别计算动作在“可能失败”上的增益 g_a 和在“可能成功”上的代价 ℓ_a，参考对象是另一次新鲜 continue。
5. **闭环配对**：从同一初始状态跑有纠正和无纠正两条完整回合，分别统计有干预和无干预时的结果翻转，净变化除以总起点数得到成功率变化。

**公式**

```text
$\Delta^{\pi}(s,a)=V^{\pi}(s,a)-V^{\pi}(s,\textsc{continue})$
```

**白话：**在状态 s 执行动作 a 再交还策略的成功概率，减去直接让策略继续的成功概率，就是这次打断的价值。

**公式**

```text
$D_a(q)=q\,g_a-(1-q)\,\ell_a$，盈亏平衡 $q_a^{\star}=\frac{\ell_a}{g_a+\ell_a}$
```

**白话：**如果触发器选中的检查点里有比例 q 是“可能失败”，那么每次打断的期望变化是 q 乘增益减去 (1-q) 乘代价；当 q 超过 ℓ/(g+ℓ) 时净值为正。论文强调这只是不对称性的摘要，不是决策规则。

> **贯穿例子：LIBERO-PRO 上的 pregrasp**
>
> 假设某个检查点，continue 的两次运行一次失败一次成功。用第一次运行把该点分到“可能失败”，用第二次运行打分：pregrasp 在“可能失败”组平均增益 9.0 点，在“可能成功”组平均代价 38.3 点。盈亏平衡精度为 38.3/(9.0+38.3)≈81%。也就是说，只有当触发器选中的检查点里至少约 81% 是真正会失败的，pregrasp 才划算。实际停滞点的失败率是 74%，低于 81%，所以论文观察到在 385 个执行了 pregrasp 的停滞点上净变化为 -2.4 点 [-8.3, 4.2]。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：三个冻结策略、三个基准。LIBERO-PRO 上 π0.5 分支 810 条 rollout 得到 1,739 个检查点（425 停滞、1,314 常规）；RoboCasa365 上 Xiaomi-Robotics-1 在 73 个任务的 456 个检查点；RoboTwin 2.0 上 LingBot-VLA 在 39 个任务的 915 个检查点。闭环部分在 LIBERO-PRO 上做了 1,408 对起点、2,048 个共享起点等配对实验。

*表 1（节选）：检查点层各动作相对于 continue 的成功率变化（百分点）*

| 基准/检查类型 | n | continue 成功率 | retry | rephrase | subgoal | pregrasp | Best |
| --- | --- | --- | --- | --- | --- | --- | --- |
| LIBERO-PRO 停滞 | 425 | 26.9 | -9.4 | +0.3 | +0.7 | -2.4 | +5.7 |
| LIBERO-PRO 常规 | 1,314 | 59.6 | -25.1 | +0.1 | -2.2 | -19.0 | +5.2 |
| RoboCasa365 停滞 | 148 | 52.1 | -4.2 | -8.8 | -9.0 | – | +1.9 |
| RoboCasa365 常规 | 308 | 68.3 | -23.0 | +0.3 | -9.0 | – | +0.9 |
| RoboTwin 停滞 | 392 | 3.7 | +15.2 | +0.8 | +2.2 | +46.6 | +30.5 |
| RoboTwin 无停滞 | 523 | 93.4 | -26.0 | +0.1 | -0.3 | -23.1 | +0.3 |

数字解读：在 LIBERO-PRO 和 RoboCasa365 上，脚本化动作在“可能成功”的检查点上造成的代价远大于在“可能失败”上的增益。LIBERO-PRO 上 pregrasp 在可能失败时增益 9.0 点 [4.7, 13.6]，在可能成功时代价 38.3 点 [31.9, 45.2]；retry 的增益只有 0.5 点，代价 41.8 点。RoboTwin 上 pregrasp 在停滞点增益 46.6 点，但论文指出 24 个任务中只有 7 个为正，其中两个贡献了 93% 的增益，且闭环中这个点估计被证明过大。

闭环结果：在 LIBERO-PRO 的 960 个匹配起点上，任务查表 +3.96 点 [0.81, 7.11]，历史门控 +4.48 点 [0.79, 8.17]，视觉门控 +4.90 点 [1.50, 8.30]，而只用运动的停滞规则 -2.81 点 [-4.91, -0.71]。在 RoboCasa365 和 RoboTwin 上没有任何控制器可靠地优于 VLA 本身，也没有任何控制器可靠地超过任务查表。学习型监督器在熟悉任务上 +6.25 点 [2.35, 10.15]，在留出任务上 -3.91 点 [-11.44, 3.62]。

> **读数字前先看条件**
>
> 这些数字有几个前提：所有实验在仿真中；LIBERO-PRO 上任务查表和两个门控被给了扰动类型标签，而学习型监督器和停滞规则没有；每个回合最多 3 次检查、1 次纠正；查询期间仿真暂停。另外，LIBERO-PRO 的离线语言候选文本使用了仿真器物体状态，闭环测试时没有，论文明确说这个差异的影响未测量。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持“脚本化动作在可能成功时代价远大于在可能失败时增益”以及“闭环中只有使用任务历史的控制器在 LIBERO-PRO 上可靠获益”这两个结论。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **新鲜 continue 对照（回归均值校正）** ｜ 状态：已报告
  - 设置：用一次 continue 分组、另一次 continue 打分，对比用同一次结果既分组又打分
  - 结果：RoboCasa365 上 reset 的盈亏平衡精度从 73.1% 变为 93.2%（两次一致运行下从 75.0% 变为 85.9%）；原始打分把 10.8% 的自行恢复记到 reset 头上
  - 判断：新鲜 continue 对照能剥离机器人自行恢复，改变救回与破坏的划分
- **任务查表对照** ｜ 状态：已报告
  - 设置：按任务和扰动类型查历史最佳动作，不判断图像
  - 结果：LIBERO-PRO 上 +5.86 点 [2.12, 9.60]，与学习型监督器 +6.25 点相差 0.39 点 [-1.77, 2.55]；去掉扰动类型后查表只 +2.25 点 [-0.84, 5.33]
  - 判断：监督器在熟悉任务上的增益与“认识任务变体”难以区分
- **留出任务对照** ｜ 状态：已报告
  - 设置：8 个留出任务上测试学习型监督器
  - 结果：留出任务 -3.91 点 [-11.44, 3.62]；三个训练种子重校准后熟悉任务平均 3.81 点 [0.83, 6.79]，留出任务 1.04 点 [-1.84, 3.92]，差距 2.77 点 [-1.13, 6.66]
  - 判断：熟悉与留出任务的差距在重训练后不确定
- **视觉门控 vs 历史门控** ｜ 状态：已报告
  - 设置：视觉门控额外用冻结 Qwen3.5-4B 判断接触，历史门控只用任务历史和运动
  - 结果：视觉减历史在 RoboCasa365 上 +0.44 点 [0.01, 0.88]，基于 6 个翻转起点（符号检验 p=0.22）；在 LIBERO-PRO 和 RoboTwin 上区间包含零
  - 判断：图像判断没有一致地超过历史信息
- **等仿真预算训练信号对比** ｜ 状态：已报告
  - 设置：A 在 N 个状态看单结果，B 在 N/2 个状态看两个动作的对比，B′ 同数据用标签损失
  - 结果：B 减 A 为 +0.57 点 [-0.99, 2.08]；B 减 B′ 为 -0.38 点 [-1.80, 1.11]
  - 判断：对比训练信号与标签训练信号没有可靠差异
- **步数预算敏感性** ｜ 状态：已报告
  - 设置：每条分支多给 150 步，或退还脚本动作消耗的步数
  - 结果：pregrasp 盈亏平衡精度从 81% 降到 66% [55, 77]；停滞点失败率 64%，净效果 +1.2 点 [-8.7, 11.3]
  - 判断：时间预算显著改变哪些失败值得干预
- **失败检测器选中的高风险状态** ｜ 状态：已报告
  - 设置：用逻辑回归失败检测器选最高风险十分位，检验公式 6 的预测
  - 结果：最高风险十分位失败率 88%，公式预测 +3.2 点，实测 -0.8 点 [-10.1, 5.7]；退还运动步数后差距消失
  - 判断：高失败风险本身不是行动理由，触发器选中的状态响应不同
- **RoboCasa365 上 pregrasp 的消融** ｜ 状态：材料缺失
  - 设置：pregrasp 在 RoboCasa365 上只在 34 个检查点执行
  - 结果：材料未给出该动作在 RoboCasa365 上的独立消融结果
  - 判断：无法判断 pregrasp 在 RoboCasa365 上的组件贡献
- **真实机器人部署消融** ｜ 状态：未报告
  - 设置：论文全部实验在仿真中
  - 结果：材料未报告真实机器人实验
  - 判断：真实部署下的效果未覆盖

分析：这些消融共同指向一个结论——在检查点层，脚本化动作的救回与破坏高度不对称，且这种不对称性对时间预算敏感；在闭环层，可靠增益主要来自任务历史或同任务训练，而不是来自对当前状态的图像判断。论文还发现，在 RoboTwin 上检查点效应会高估闭环增益：预先固定的规则预测 pregrasp +4.03 点，实测只有 +0.30 点 [-1.42, 2.02]。

**论文自述局限**

- 每个基准只有一个策略，策略与仿真器一起变化。
- 所有测试都在仿真中，纠正动作是脚本化的。
- pregrasp 需要标定过的深度相机。
- 查询期间仿真暂停（学习型监督器中位 15 秒），成功率不覆盖运动中的机器人。
- 旋转实验只覆盖四个共享训练数据的适配器，每个只训练一次，且一次换掉八个训练任务。
- 种子研究只有八个留出任务和一次 VLA 运行。
- 许多分析是在第一次试点之后做的，大多数区间没有针对比较次数做调整。
- 部署中的监督器不会有任务查表和两个门控在 LIBERO-PRO 上使用的扰动类型标签。
- 视觉门控在第一轮之后被修改，在 RoboTwin 上又改了两次，阈值手工设定；其判断器是一个冻结的 4B 模型，接触判断未经验证。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在 LIBERO-PRO 和 RoboCasa365 上，张开夹爪的脚本化动作在可能成功时的代价大于在可能失败时的增益。
- 在 LIBERO-PRO 上，使用任务历史的控制器（查表、历史门控、视觉门控）在闭环中可靠获益，而只用运动的停滞规则损失 2.81 点。
- 学习型监督器在熟悉任务上平均获益，但在留出任务上不可靠；三个训练种子后熟悉与留出的差距不确定。
- 在相同起点上，用任务训练的适配器比不用任务训练的适配器成功率高 6.4 点 [2.6, 10.2]。
- 没有任何控制器可靠地超过一个不判断图像、但知道扰动类型的任务查表。
- 在 RoboTwin 上，检查点效应高估了闭环增益。

**结论成立的条件**

- 所有结论基于仿真和脚本化纠正。
- LIBERO-PRO 上任务查表和两个门控被给了扰动类型标签；学习型监督器和停滞规则没有。
- 每个回合最多 3 次检查、1 次纠正；查询期间仿真暂停。
- LIBERO-PRO 离线语言候选使用了仿真器物体状态，闭环测试没有，这个差异的影响未测量。
- 许多分析是探索性的，区间未做多重比较调整。

**仍不确定或未覆盖的部分**

- 真实机器人上的效果和安全性（论文明确说成功度量不覆盖伤害风险、接触力或损坏）。
- 新任务上的监督器表现：所有先验都来自相同任务，新任务未测试。
- 视觉门控的图像判断是否真正贡献：当前图像与另一回合图像相比 -0.39 点 [-1.18, 0.40]，且判断器两次回答顺序在 227/501 次检查中不一致。
- pregrasp 在 RoboCasa365 上的独立效果（只在 34 个检查点执行）。
- 查询延迟对真实运动的影响。

> **带走一句话**
>
> 监督器只应被记功于它相对于“让机器人继续”和“知道任务”额外增加的部分；在仿真中，这部分增益目前主要来自任务熟悉度，而不是对当前状态的判断。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 正文第 1 段 — “On likely LIBERO-PRO failures, pregrasp gains 9.0 points [4.7, 13.6] over continuing and retry gains 0.5 [ $-1.4$ , 2.4] (Figure 6a). On likely successes they cost 38.3 [31.9, 45.2] and 41.8 [31.9, 50.6] points, respectively.” 支持：脚本化动作在可能成功时的代价远大于在可能失败时的增益。
- **[S2]** §5.3 正文第 1 段 — “In closed loop on 1,408 paired starts, the learned supervisor acts on 33.3% of familiar and 34.1% of held-out starts and changes success by $+6.25$ and $-3.91$ points (Table 2).” 支持：学习型监督器在熟悉任务上获益，在留出任务上不可靠。
- **[S3]** §6 正文第 3 段 — “On LIBERO-PRO the lookup, the history gate and the visual gate gain 3.96, 4.48 and 4.90 points. The motion-only stall rule loses 2.81 [ $-4.91$ , $-0.71$ ].” 支持：闭环中只有使用任务历史的控制器在 LIBERO-PRO 上可靠获益，只用运动的规则损失。
- **[S4]** §5.3 正文第 4 段 — “We then fixed this contrast and ran 2,048 other starts, where it leads by 6.40 points [2.61, 10.19].” 支持：用任务训练的适配器比不用任务训练的适配器成功率高 6.4 点。
- **[S5]** §6 正文第 3 段 — “No controller differs reliably from the VLA on RoboCasa365 or RoboTwin, and none reliably beats the task lookup on any benchmark (Table 68).” 支持：没有任何控制器可靠地超过任务查表，且在另外两个基准上没有可靠增益。
- **[S6]** §6 正文第 2 段 — “A rule fixed in advance multiplies the checkpoint effect by the share of episodes with an action. It forecasts $+4.03$ points for the 173 pregrasps and $+2.61$ for the 343 resets.” 支持：RoboTwin 上检查点效应高估闭环增益。
- **[S7]** §4.3 正文第 1 段 — “At the deadline it is 81% [72, 90] for pregrasp and 99% [94, 100] for retry (Figure 6b). A stall raises the failure share from 40% to 73%, inside the first interval.” 支持：盈亏平衡精度与停滞点失败率的关系，说明高失败率本身不足以证明干预划算。
- **[S8]** §8 Limitations 第 1 段 — “Each benchmark has one policy, so policy and simulator vary together. All tests are in simulation with scripted corrections.” 支持：论文自述局限：策略与仿真器耦合，全部为仿真实验。
- **[S9]** §8 Limitations 第 1 段 — “Simulation pauses during a query, a median of 15 s for the learned supervisor, so success rates do not cover a robot in motion (Table 38).” 支持：查询延迟使成功率不覆盖运动中的机器人。
- **[S10]** §8 Limitations 第 1 段 — “A deployed supervisor would not have the perturbation type that the lookup and both gates use on LIBERO-PRO.” 支持：任务查表和门控在 LIBERO-PRO 上使用了部署中不会有的扰动类型标签。
- **[S11]** §5.3 正文第 3 段 — “On the same 1,408 starts the gain averages 3.81 points [0.83, 6.79] on familiar and 1.04 [ $-1.84$ , 3.92] on held-out tasks. The gap, the pre-set primary estimate, averages 2.77 [ $-1.13$ , 6.66] and is $-0.13$ to 4.69 by seed.” 支持：三个训练种子后熟悉与留出任务的差距不确定。
- **[S12]** §6 正文第 4 段 — “Visual minus history excludes zero only on RoboCasa365, $+0.44$ points [0.01, 0.88] (Table 3), and rests on six flipped starts (sign test, $p=0.22$ ).” 支持：视觉门控没有一致地超过历史门控。
- **[S13]** §4.3 正文第 2 段 — “In its highest-risk tenth, 88% fail. The equation predicts $+3.2$ points for pregrasp and we measure $-0.8$ [ $-10.1$ , 5.7].” 支持：高失败风险本身不是行动理由，触发器选中的状态响应不同。
- **[S14]** §5.2 正文第 1 段 — “On the 102 LIBERO-PRO validation rollouts, the supervisor gains 19.2 points [8.7, 30.4] and the lookup gains 19.7 [8.6, 31.4].” 支持：监督器在验证集上的增益与任务查表几乎相同，难以区分是判断状态还是认识任务变体。
- **[S15]** §5.5 正文第 1 段 — “Offline, on 186 rollouts from 39 tasks, the average model changes success by $+1.26$ points [ $-1.21$ , 3.73] with the task in training and $-1.74$ [ $-3.81$ , 0.32] without it, when no task selects its own epoch or threshold.” 支持：等预算训练信号对比中，任务是否在训练集中造成 3.00 点差异，但绝对增益都不显著。

**论文自述局限**

- 每个基准只有一个策略，策略与仿真器一起变化。
- 所有测试都在仿真中，纠正动作是脚本化的。
- pregrasp 需要标定过的深度相机。
- 查询期间仿真暂停（学习型监督器中位 15 秒），成功率不覆盖运动中的机器人。
- 旋转实验只覆盖四个共享训练数据的适配器，每个只训练一次，且一次换掉八个训练任务。
- 种子研究只有八个留出任务和一次 VLA 运行。
- 许多分析是在第一次试点之后做的，大多数区间没有针对比较次数做调整。
- 部署中的监督器不会有任务查表和两个门控在 LIBERO-PRO 上使用的扰动类型标签。
- 视觉门控在第一轮之后被修改，在 RoboTwin 上又改了两次，阈值手工设定；其判断器是一个冻结的 4B 模型，接触判断未经验证。

**建议后续验证**

- 在真实机器人上验证 Interject 的配对协议，并单独评估接触力、伤害风险和延迟对成功率的影响。
- 在完全新的任务上测试学习型监督器和任务查表，检验“任务熟悉度”贡献是否仍然主导。
- 用多个策略和多个仿真器重复主实验，分离策略与仿真器的耦合效应。
- 在部署条件下（无扰动类型标签、无仿真器物体状态）重新校准视觉门控和历史门控的阈值，并报告查询延迟。
- 对视觉门控的图像判断做更严格的对照：固定触发器与动作，只改变判断器输入，并检查判断器回答顺序不一致的影响。
- 在 RoboCasa365 上增加 pregrasp 的执行机会，补足该动作的独立消融。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48327/fig-01.png)

*图 1：Figure 2 : Interject measures what an interruption is worth. Top: from one saved state, the frozen VLA runs with and without a correction. Repeated runs give the change in the chance of success by the same deadline ( Equation 2 ). Bottom: a supervisor trained on these comparisons watches the VLA and decides when to interrupt. We compare it with rules, gates and a task lookup in whole episodes. ｜ 出处：https://arxiv.org/html/2612.48327v1/protocol.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48327/fig-02.png)

*图 2：Figure 3 : A correction changes either how the robot moves or what it is told. retry opens the gripper and returns the arm to its starting pose, and pregrasp moves the open gripper above an object. rephrase replaces the instruction for the rest of the episode, and subgoal asks for one step of the task for a limited window (schematic). ｜ 出处：https://arxiv.org/html/2612.48327v1/corrections.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48327/fig-03.png)

*图 3：Figure 4 : A timer or a stalled hand decides when the supervisor looks. At each check it answers continue or interrupts with retry , pregrasp , rephrase or subgoal . After one correction or three checks, the VLA runs alone. Photos follow one uninterrupted LIBERO-PRO replay; checks and answers are illustrative (schematic). ｜ 出处：https://arxiv.org/html/2612.48327v1/triggers.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48327/fig-04.png)

*图 4：Figure 5 : One question across three benchmarks and three frozen policies. $\pi_{0.5}$ moves tabletop objects in LIBERO-PRO, Xiaomi-Robotics-1 works in the kitchens of RoboCasa365, and LingBot-VLA controls two arms in RoboTwin 2.0. In every scene, the question is whether to choose continue or a correction such as retry . ｜ 出处：https://arxiv.org/html/2612.48327v1/gallery.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48327/fig-05.png)

*图 5：Figure 7 : The learned supervisor, a controller under test ( Section 5 ). Right: repeated trials from a saved checkpoint give preference pairs, here one training example. We fit an adapter for Qwen3.5-4B to the pairs and choose $\tau$ on separate rollouts. Center: in the LIBERO-PRO control loop, a timer or a stall triggers a query if the budget allows. The supervisor interrupts only if the best correction outscores continue by more than $\tau$ , and otherwise the VLA continues. The prompted gates in Table 3 do not use this adapter. ｜ 出处：https://arxiv.org/html/2612.48327v1/pipeline.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48327/fig-06.png)

*图 6：Figure 8 : We hold the task and start fixed and rotate the adapters. Each adapter trains on three groups and sets its threshold on validation runs from those groups. Each start pairs the VLA alone with two adapters, one trained with the task and one without. Photos illustrate tasks in each group. ｜ 出处：https://arxiv.org/html/2612.48327v1/rotationmap.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
