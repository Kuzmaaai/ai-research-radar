# AnthroVLA: Towards Human-Like Whole-Body Intelligence

> 单篇精读 · SINGLE

**核心主张：**AnthroVLA用腕踝四端接口、人类运动先验与锚定实时分块，实现类人全身移动操作。

- 作者：Xuchuan Chen、Zekun Qi、Yintianrun Zhang、Ruixi Yu、Dairu Liu、Luyang Niu、Yuxuan Wan、Weiheng Liu、Zekai Li、Chenghuai Lin、Yingsheng Zhang、Zhuo Cao、He Wang、Li Yi
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.RO
- 方向：VLA
- 任务：VLA · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49157v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

人形机器人移动操作（loco-manipulation）系统的任务成功率在持续提升，但论文开篇指出一个被忽视的现实问题：在真实机器人上，动作仍然抖动、在动作块（action chunk）之间停顿，并在行走过程中偏离规划轨迹。这不是外观问题——论文强调，突然的动作、不协调的肢体或不连续的轨迹可能在任务完成前就破坏稳定性，因此运动质量直接关系到任务执行的可靠性。

论文把人类作为参照：人类表现出“全身智能”（whole-body intelligence, WBI），空间上协调全身完成任务，时间上运动平滑连续。AnthroVLA 的目标就是让机器人接近这种类人 WBI。值得读的地方在于，它没有把问题归结为“模型不够大”或“数据不够多”，而是把问题拆成两个具体的设计问题：高层策略应该预测什么（空间），以及身体在移动时动作块应该如何执行（时间）。

这两个问题分别对应论文的两个核心组件：S1 只预测手腕和脚踝的位姿，S0 用人类运动先验生成其余身体的动作；A-RTC 让每个动作块在其被预测时的身体坐标系中执行，从而在行走中连续切换。论文在 Unitree G1 上验证了四个移动操作任务，平均成功率 82.5%，并报告其运动比人类遥操作同一台机器人更平滑。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 VLA（vision-language-action）与人形机器人全身控制交叉的方向，具体任务是真实人形机器人上的移动操作：机器人需要先走到物体附近，再完成抓取、搬运、开门、拉窗帘等操作。论文的定位不是提出一个新的 VLA 骨干网络，而是重新设计高层策略与全身控制器之间的接口，以及动作块在移动身体上的执行方式。

*任务设定：输入、输出与成功标准（据材料 §4.1 与 §3.1）*

| 项目 | 内容 |
| --- | --- |
| 输入 | 头部与双腕相机图像、语言指令、最近四个关键帧时刻的末端执行器位姿与手部状态历史 |
| 高层输出（S1） | 动作块：20 个关键帧，间隔 3 个控制步，跨 1.2 秒；每帧含四个末端执行器位姿、手部指令、平面骨盆位姿 σ |
| 低层输出（S0） | 每个控制步的 PD 关节目标，驱动全身到达腕踝目标并保持平衡 |
| 成功标准 | 按顺序达成全部子目标；摔倒计为失败；无时间限制 |
| 任务 | Rubbish（3 子目标）、Curtain（2）、Wardrobe（3）、Chair（2），以及 Chain（四任务串联，10 子目标） |

实验硬件是 29 自由度的 Unitree G1，配 BrainCo Revo2 手、头部 OAK-D Pro W 相机和双腕 OAK-1 W 相机；S1 与 S0 运行在机外 RTX 5090 工作站上。每个任务用 200 条机器人遥操作演示和 1,000 条人类演示微调，真实实验每个方法每任务跑 20 次。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

论文指出现有人形移动操作系统通常采用分层架构：高层策略 S1（VLA 或世界动作模型）命令全身控制器 S0。问题出在两个环节。第一，S1 往往预测关节目标、基座速度或运动跟踪器的潜变量，但论文观察到：任务只通过手-物接触和脚落点约束身体，很少决定每个关节该怎么动；人类可以用相似的手部轨迹、不同的关节构型完成同一个伸手动作。让高层去学全部关节轨迹，既浪费监督，也把“怎么动”这个本应由运动先验解决的问题塞给了任务策略。

第二，动作分块在固定基座机械臂上成立的前提是相邻块共享同一参考系；但行走的人形机器人在预测时身体在动，每个块都相对于不同时刻的身体坐标系预测，执行时身体已经移动，继续时又换了坐标系。论文指出，这个问题与策略输出什么无关——关节、速度、潜变量命令同样相对于某一时刻的身体预测，只是它们不指明世界中的位置，错配被隐式地留给看不到任务的低层控制器；而末端执行器目标让这个问题显式化，从而可解。

**既有路线及其局限（据材料 §2）**

- 关节/基座速度命令的 VLA（如 GR00T N1.7、Ψ0）：命令不指明世界位置，移动坐标系错配被隐式留给低层控制器，低层看不到任务。
- 潜变量命令的 VLA（如 λ0、OpenHLM、Zero-HLM）：同样不显式处理移动预测坐标系；OpenHLM 还发现三点接口不如全身关节空间接口。
- 世界动作模型与运动生成器路线（如 MotionWAM、SP-HLM）：SP-HLM 在跟踪器前插入运动生成器，增加一层；Workhorse 虽处理移动坐标系，但用外部基站定位训练、卡尔曼滤波部署，并需为每个任务重训跟踪器以容忍漂移。
- 实时分块（RTC）及其变体：在固定基座上补偿推理延迟，但没有显式处理块间预测坐标系移动的问题；人形系统多直接沿用。
- 人类数据利用路线（如 λ0）：先在手部数据预训练，再在全身人体捕捉上中训，需要全身重定向；AnthroVLA 的 S1 只学末端可测量量，不做重定向。

> **缺口一句话**
>
> 现有系统要么让高层策略学它不该学的全身关节、要么让移动坐标系错配隐式地留给看不到任务的低层控制器；论文的缺口判断是：高层应只决定“身体在哪里与世界交互”，低层决定“身体怎么动”，并且动作块必须在被预测的坐标系中执行。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的解决思路建立在一个观察上：移动操作任务只通过手-物接触和脚落点约束身体。因此它把两层之间的接口压缩为四个末端执行器的位姿——双腕和双脚踝。S1 只预测这四个位姿加手部指令，S0 负责用类人运动解决剩余的 kinematic redundancy。这样改而不是去扩大 VLA 或加运动生成器，理由有三：接口在人类数据上可直接测量（第一视角视频记录手腕，动作捕捉记录四个末端），无需重定向；接口与任务无关，S0 只需训练一次；任务级动作只需要末端位姿，使约 50,000 小时第一视角人类视频可以直接用于预训练。

> **改动逻辑**
>
> 把“预测什么”从全身关节收缩到腕踝四点，等于把任务相关自由度与运动协调自由度解耦：S1 专注任务，S0 专注类人运动。把“怎么执行”从固定基座 RTC 推广到移动坐标系，等于承认预测帧在动，并用固定锚点加承诺前缀让相邻块在移动中衔接。两个改动分别对应 WBI 的空间与时间两面。

第二个改动是 A-RTC。它借力于实时分块（RTC）的“边执行边预测”和“承诺前缀”思想，但做了两处关键推广：每个块在其被预测时的身体坐标系（锚点）中解码，直到被替换；新块以即将执行的旧块关键帧重新表达在新锚点中作为前缀。论文进一步论证，这样做只需要训练与部署使用同一个里程计（一致性），而不需要全局精确的定位——因为所有观测量和标签都是同一里程计下的相对位姿，累积漂移在锚点固定时抵消，只剩一个块内的相对漂移，而它在训练和部署中由同一估计器产生。

> **借力点、代价与适用边界**
>
> 借力点：人类运动先验（S0 在 4,000+ 小时人类运动上训练一次后冻结）、第一视角人类视频（S1 预训练）、轻量腿部里程计（仅 IMU 与关节编码器，无需 SLAM 或外部定位）。代价：S0 只近似跟踪腕部目标，需要任务空间 PI 补偿；A-RTC 的承诺前缀长度 P 限制了可精确吸收的推理延迟（P=5 覆盖约 300 ms）；接口依赖腕踝目标可测量，人类数据中脚部估计不准的数据只能用手部。适用边界：论文的论证针对“预测时身体在动”的机器人；固定基座机械臂不存在此问题；若部署里程计与训练标签不一致，即使更精确也会破坏抵消。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

AnthroVLA 由三层组成：S1 是语言条件 VLA，从图像、指令和状态历史预测腕踝目标动作块；A-RTC 是执行器，负责在移动身体上解码和切换动作块；S0 是稀疏关键点运动跟踪器，把四个末端目标转成全身关节目标。下面按数据流从输入到输出展开。

*输入与输出（据材料 §3.1–§3.4）*

| 层 | 输入 | 输出 |
| --- | --- | --- |
| S1 | 头部与双腕相机图像 I_n、语言指令 ℓ、最近四个关键帧时刻的末端位姿与手部状态历史 Z_n | 动作块 a_{0:H}：H=20 个关键帧，间隔 s=3 控制步（Δt=20 ms），跨 1.2 s；每帧含四个末端位姿 X_e、手部指令 h、平面骨盆位姿 σ |
| A-RTC | S1 动作块、腿部里程计给出的骨盆位姿 T_n、当前块进度 | 每个控制步送给 S0 的未来目标 X*_{n+δ}，δ∈{0,1,2,3,4,25} |
| S0 | 四个末端目标、本体感知 | PD 关节目标 q*_n；腕部另有任务空间 PI 补偿 |

**从输入到输出的操作步骤**

1. **S1 预测动作块**：视觉语言骨干（Qwen3.5-2B 初始化）编码图像与指令，流匹配扩散 Transformer 动作头（GR00T N1.7 架构）在状态历史条件下生成 20 个关键帧。预训练用约 50,000 小时第一视角人类视频，动作是手部（手腕位姿、指尖位置、闭合标签），表达在头部相机的偏航对齐坐标系中；微调时加入脚踝目标和 σ，机器人数据与人类数据按 1:5 混合。
2. **A-RTC 锚定与切换**：每个块在其观测时刻的身体坐标系 A_k=ν(T_{n_k}) 中解码，直到被替换。当前块执行到 T_exec−d·s 控制步时触发下一块预测：把当前块即将执行的 P 个关键帧用 A_{k+1}^{-1}A_k 重新表达为新块前缀，S1 在硬约束下生成新块；新块在观测后 d 个关键帧接管，入口索引由公式 (6) 计算，保证不重复也不丢失运动。
3. **S0 跟踪与腕部补偿**：S0 是行为基础模型，在 4,000+ 小时重定向到 G1 的人类运动上训练一次后冻结，部署时运行四末端跟踪模式。每个控制步接收未来偏移 Δ={0,1,2,3,4,25} 的目标，输出 PD 关节目标。腕部另加任务空间 PI 控制器：积分项 k_I=2 s⁻¹（限幅 8 cm、0.35 rad）加比例项 k_P=0.3，经阻尼最小二乘逆雅可比映射到七个臂关节，叠加到 PD 目标上，不改变 S0 输出。

**公式**

```text
$a=\bigl(\{X_{e}\}_{e\in\mathcal{E}},\;h,\;\sigma\bigr)$
```

**白话：**白话解释：一个关键帧动作 a 由三部分组成——四个末端执行器（双腕双踝）的位姿 X_e（旋转用连续 6-D 表示）、手部指令 h、以及相对锚点的平面骨盆位姿 σ。S0 只跟踪 X_e；σ 不执行，只在 A-RTC 的前缀中使用。

**公式**

```text
$\tilde{a}^{k+1}_{i}=\bigl(A_{k+1}^{-1}A_{k}\bigr)\cdot a^{k}_{i_{0}+i},\qquad i=0,\dots,P-1,$
```

**白话：**白话解释：新块 k+1 的前 P 个关键帧，是把旧块 k 中即将执行的那段关键帧，从旧锚点 A_k 变换到新锚点 A_{k+1} 得到的。这样两个块在重叠区间给出相同的世界目标，切换看起来就像普通关键帧。

> **贯穿例子：机器人走向垃圾桶并投放瓶子**
>
> 假设机器人在控制步 n_k 观测到垃圾桶，S1 预测一个 20 关键帧的块，锚点 A_k 是此刻的身体坐标系：前几个关键帧是走向垃圾桶的脚踝落点和伸向瓶子的手腕位姿。执行到第 37 个控制步（T_exec=40，d=3）时触发下一块预测：此时身体已走了约两步，新锚点 A_{k+1} 与 A_k 不同。执行器把旧块即将执行的 5 个关键帧（P=5）用 A_{k+1}^{-1}A_k 变换成新块前缀，S1 在此基础上生成新块——例如把“抓瓶”改为“抬瓶并转向踏板”。新块在观测后 3 个关键帧（约 140 ms 实测到达）接管，入口索引 j_0 跳过已经过去的点，机器人不停顿地继续。S0 每步收到未来偏移的目标，用类人运动驱动全身；腕部 PI 补偿修正抓取时的稳态偏差。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：真实 Unitree G1（29 DoF），四个移动操作任务加一个串联任务 Chain；每个方法每任务 20 次真实试验，物体与起始位置在 ±20 cm 内变化，所有方法共享同一随机列表并交错运行；操作员判定成功，摔倒计失败，无时间限制。所有策略共享相同的微调数据、训练步数和归一化，并都运行 A-RTC 与 S0。

*表 1：真实机器人成功率（每任务 20 次试验，据材料 §4.2）*

| 方法 | Rubbish | Curtain | Wardrobe | Chair | Mean | Chain |
| --- | --- | --- | --- | --- | --- | --- |
| GR00T N1.7 | 70% | 85% | 60% | 75% | 72.5% | 10% |
| Qwen3.5, random head | 35% | 80% | 20% | 55% | 47.5% | 0% |
| AnthroVLA (ours) | 75% | 90% | 70% | 95% | 82.5% | 40% |

数字解读：AnthroVLA 各任务成功率 70–95%，平均 82.5%。与“Qwen3.5 骨干加随机动作头”相比，第一视角预训练把平均成功率从 47.5% 提到 82.5%，这是论文归因于手腕目标在大量日常物体上被第一视角视频示范的增益。Chain 任务上，AnthroVLA 在 20 次中完成 8 次（40%），接近四任务独立失败时的期望 45%，说明串联几乎不增加额外失败；GR00T N1.7 的 10% 则低于其独立期望 27%。论文还报告，在数字孪生中，无预训练的策略在 34 个回合中 26 次碰到瓶子但从未抬起，有预训练时 18 次抬起、16 次搬到桶边、4 次投入。

> **读数字前先看条件**
>
> 这些成功率是在特定条件下测得的：每任务仅 20 次真实试验；物体与起始位置只在 ±20 cm 内变化；所有方法共享同一微调数据与训练步数；S1 与 S0 运行在机外 RTX 5090 上；Chain 的 40% 是 20 次中的 8 次，样本量小。数字孪生中的对比（表 3）用的是更早、更小的数据采集微调的策略，论文明确说该表只比较方法、不预测真实机器人成功率。

> **证据：**[证据 S1] [证据 S2] 表 1 与摘要共同支持：AnthroVLA 在四个真实任务上平均成功率 82.5%，高于 GR00T N1.7 的 72.5% 和无预训练的 47.5%，并能在单个回合中串联四个任务。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **第一视角人类视频预训练（S1）** ｜ 状态：已报告
  - 设置：同一微调数据、训练步数与归一化，比较有/无第一视角预训练，以及 GR00T N1.7 自带预训练
  - 结果：真实机器人平均成功率 47.5% → 82.5%；Chain 0% → 40%；数字孪生中无预训练从未抬起瓶子，有预训练 18 次抬起
  - 判断：预训练对任务成功有显著贡献，论文归因于手腕目标在大量日常物体上的示范
- **A-RTC 共享里程计（一致性）** ｜ 状态：已报告
  - 设置：部署里程计缩放 0.6 倍、丢弃支撑脚切换增量、或改用模拟器真值，与训练标签里程计交叉
  - 结果：缩放 0.6 倍时停止偏差 +344 mm、停止误差 416 mm；丢弃切换增量时过冲中位 19 mm；用真值时停止误差 54→47 mm；数字孪生抬瓶 7/102（缩放）对 49/102（共享）对 42/102（真值）
  - 判断：训练与部署里程计的一致性比精度更重要；不一致即使部署更精确也会破坏抵消
- **A-RTC 固定锚点** ｜ 状态：已报告
  - 设置：锚点在每个切换处重新对齐到测量位姿，或每一步在当前身体坐标系中解码
  - 结果：重新对齐使切换跳变增至 105 mm（比值 9.7）；当前身体坐标系解码跳变 475 mm（比值 37.2），65 回合中 39 次未停稳（A-RTC 为 2 次）
  - 判断：固定锚点是连续性的关键；看似合理的漂移修正反而破坏块与观测的对应
- **A-RTC 承诺前缀** ｜ 状态：已报告
  - 设置：去掉前缀，或复制前缀但不做 SE(2) 重新锚定
  - 结果：无前缀跳变 116 mm（比值 11.1）；不重新锚定过冲 443 mm，航向误差增至 52°（A-RTC 为 19°）
  - 判断：前缀保证块间一致，重新锚定保证前缀在新坐标系中正确
- **A-RTC 同步切换** ｜ 状态：已报告
  - 设置：按关键帧对齐进入新块；一半块延迟 3–10 步
  - 结果：正常延迟下跳变比值仅升至 1.19；一半块延迟时跳变从 55 mm 增至 116 mm，65 回合中 60 次跳变更大
  - 判断：同步切换在块延迟时起作用；正常延迟下影响小
- **关键帧线性插值** ｜ 状态：已报告
  - 设置：用逐步保持代替线性插值
  - 结果：关节 jerk 从 81 升至 238 rad/s³（表 4 中为 65.6 m/s³ 腕 jerk）
  - 判断：线性插值是必要的，逐步保持产生约 17 Hz 阶梯
- **腕踝四端接口 vs 关节命令（IK）** ｜ 状态：已报告
  - 设置：同一计划经阻尼最小二乘 IK 转为全身关节目标，由 S0 全身模式跟踪
  - 结果：93 回合中 8 次摔倒；腕跟踪误差 112 mm（四端为 39 mm）；关节 jerk 升 79%；数字孪生中从未抬起瓶子或开门
  - 判断：IK 不知道身体如何平衡，全身关节接口代价大
- **腕踝四端接口 vs 仅手腕** ｜ 状态：已报告
  - 设置：只把腕部位姿送给 S0，脚由 S0 自行放置
  - 结果：停止误差 48→65 mm，超过 100 mm 的回合从 6% 升至 21%；数字孪生抬瓶 28/102（四端为 49/102）
  - 判断：脚踝目标承载规划落点，去掉会损失行走精度与任务成功
- **S0 跟踪器精度对比** ｜ 状态：已报告
  - 设置：与 ScaleBFM 发布检查点在官方测试集（93,184 运动-模式对）和 82 条留出 G1 演示上比较
  - 结果：官方测试集所有指标显著改善；留出演示末端误差降 8.1 mm 和 2.6°，95 分位降 17.8 mm，关节 jerk 降 5%
  - 判断：S0 在稀疏关键点跟踪上优于对比检查点
- **S1 视觉语言骨干规模/架构消融** ｜ 状态：未报告
  - 设置：材料未提供不同骨干规模或架构的对比实验
  - 结果：材料未报告
  - 判断：无法判断骨干选择对结果的影响
- **S0 训练数据量消融** ｜ 状态：未报告
  - 设置：材料未提供 S0 训练数据规模或组成（如 2,000 小时内部数据）的消融
  - 结果：材料未报告
  - 判断：无法判断 S0 数据规模对类人运动质量的影响
- **腕部 PI 补偿消融** ｜ 状态：材料缺失
  - 设置：材料给出闭环仿真中补偿使腕位置误差 40→21 mm、姿态误差 5.3°→3.0°，但未给出任务成功率层面的消融
  - 结果：仅报告误差改善，未报告任务成功影响
  - 判断：补偿对跟踪误差有效，对任务成功的影响未报告

分析：消融结果与论文 §3.4 的预测一一对应。共享里程计、固定锚点、承诺前缀、同步切换四者各自移除都会产生论文预言的失败模式，且失败模式不同——共享里程计破坏的是停止位置（过冲），固定锚点破坏的是切换连续性（跳变），承诺前缀破坏的是块间一致与航向，同步切换只在延迟时起作用。接口消融则说明腕踝四点不是随意选的：关节命令让 IK 决定平衡，导致摔倒和任务失败；仅手腕丢失规划落点。值得注意的是，论文报告所有 780 个消融回合中机器人均未摔倒，说明这些失败是精度与连续性层面的，而非稳定性层面的。

**论文自述局限（据材料）**

- 材料未明确列出独立的“局限”章节；以下为论文正文中自述的边界与代价。
- S0 只近似跟踪腕部目标，需要任务空间 PI 补偿；补偿限幅 8 cm 与 0.35 rad。
- 人类数据中脚部多由视频估计、不够准确，因此第一视角预训练只用手部，脚踝目标只能在微调阶段从直接测量脚部的数据学习。
- A-RTC 的承诺前缀长度 P 限制了可精确吸收的推理延迟：P=5 覆盖约 300 ms，P=6 覆盖更长；超出后行走仍准确但切换不再精确。
- 真实机器人实验每任务仅 20 次试验，Chain 为 20 次中的 8 次。
- 数字孪生中的执行器与接口对比使用更早、更小的数据采集微调的策略，论文明确说该表不预测真实机器人成功率。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 任务只通过手-物接触和脚落点约束身体，因此高层策略只需预测腕踝四个末端位姿，其余身体运动由人类运动先验的跟踪器 S0 生成。
- 第一视角人类视频预训练把真实机器人平均成功率从 47.5% 提到 82.5%，并支持四任务串联（40%）。
- A-RTC 让动作块在被预测的身体坐标系中执行，使块间切换与块内运动一样平滑（仿真比值 0.96，真实机器人 0.92），而常见执行方案跳变约十倍。
- A-RTC 需要训练与部署里程计一致而非精确：共享的 0.6 倍缩放里程计停止误差 49–97 mm，而精确但不同的里程计误差 267–363 mm。
- 真实机器人上 AnthroVLA 的运动比人类遥操作同一台机器人更平滑（腕 jerk 155 vs 621 m/s³，停顿 1.5 vs 3.3 次/分钟）。

**结论成立的条件**

- 训练标签与部署使用同一个腿部里程计（仅 IMU 与关节编码器），且每个块在其固定锚点中解码。
- S0 在人类运动上训练一次后冻结，部署时运行四末端跟踪模式，并配合腕部 PI 补偿。
- 推理延迟在承诺前缀覆盖范围内（P=5 约 300 ms；实测块到达 139 ms）。
- 任务属于“走到物体再操作”的移动操作，且腕踝目标可从人类数据直接测量或经一次刚性标定映射。
- 真实成功率结论基于每任务 20 次试验、±20 cm 位置变化、机外 RTX 5090 运行。

**仍不确定或未覆盖的部分**

- 材料未报告 S1 骨干规模或架构的消融，无法判断 Qwen3.5-2B 选择的影响。
- 材料未报告 S0 训练数据规模或组成的消融。
- 腕部 PI 补偿对任务成功率的影响未报告，仅报告跟踪误差改善。
- 真实机器人实验样本量小（每任务 20 次），Chain 仅 8/20；更长时程、更多物体与场景的泛化未覆盖。
- 材料未报告不同机器人平台或不同手型的验证；人类数据映射依赖一次刚性标定（残差 0.3–0.5 cm）。
- 材料未报告失败案例的详细分类或安全恢复机制。

> **带走一句话**
>
> AnthroVLA 的启示是：人形机器人的类人全身智能不必靠高层策略学全身关节，而靠“只预测身体与世界交互的四个点 + 人类运动先验 + 在预测坐标系中执行动作块”，并且定位只需一致、不需精确。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 1 段 — “On a Unitree G1, AnthroVLA completes four loco-manipulation tasks, learned from 200 robot and 1,000 human demonstrations each, with a mean success rate of 82.5% and chains all four in one episode.” 支持：主结果：真实机器人四任务平均成功率 82.5%，并能在单回合串联四任务。
- **[S2]** §4.2 表 1 — “AnthroVLA (ours) | 75% | 90% | 70% | 95% | 82.5% | 40%” 支持：表 1 中 AnthroVLA 各任务成功率与 Chain 成功率。
- **[S3]** §4.3 第 2 段 — “Egocentric pretraining raises the mean success rate from 47.5% to 82.5%, above the 72.5% of GR00T N1.7, and only AnthroVLA completes the chain regularly, in 40% of the trials against 0% and 10%.” 支持：第一视角预训练的增益：47.5%→82.5%，Chain 40% 对 0% 和 10%。
- **[S4]** §4.4 第 2 段 — “Its transitions are as smooth as the rest of the motion, with a ratio of 0.96 in simulation and 0.92 on the real robot, whereas every other executor jumps about ten times more at a transition than within a chunk, with ratios of 9.7–11.1.” 支持：A-RTC 切换平滑性：仿真比值 0.96、真实机器人 0.92，其他执行器 9.7–11.1。
- **[S5]** §4.4 “Consistent, not accurate” 段 — “With a shared odometry, the robot stops 49 and 97 mm from the demonstrator, although the odometry error of $0.6\,$ L is 40–47% against at most 1.3% for L. With different odometries, it misses by 267–363 mm, even when it is deployed with the accurate L.” 支持：一致性而非精度：共享的 0.6 倍里程计停止误差 49–97 mm，不同里程计 267–363 mm。
- **[S6]** §4.4 表 4 第 1 行 — “– | Full A-RTC | +2 | 54 | -0.5 | 10.6 | 0.96 | 1.6 | 44.6” 支持：A-RTC 完整配置的消融基线：停止偏差 +2 mm、停止误差 54 mm、切换比值 0.96。
- **[S7]** §4.4 表 4 “Fixed anchor” 第 1 行 — “Fixed anchor | Anchor re-aligned to measured pose | +46 | 68 | -0.5 | 105 | 9.7 | 2.4 | 59.7” 支持：固定锚点消融：重新对齐锚点使切换跳变增至 105 mm、比值 9.7。
- **[S8]** §4.4 表 4 “Committed prefix” 第 1 行 — “Committed prefix | No prefix | -35 | 48 | -1.3 | 116 | 11.1 | 1.3 | 67.6” 支持：承诺前缀消融：无前缀时切换跳变 116 mm、比值 11.1。
- **[S9]** §4.5 第 3 段 — “On the real robot, AnthroVLA is smoother than human teleoperation on every metric. It lowers the wrist jerk from 621 to 155 m/s3 and the joint jerk from 544 to 373 rad/s3, pauses 1.5 instead of 3.3 times per minute, and has a higher SPARC and LDLJ.” 支持：真实机器人平滑性：腕 jerk 621→155 m/s³，关节 jerk 544→373 rad/s³，停顿 3.3→1.5 次/分钟。
- **[S10]** §3.1 第 1 段 — “A loco-manipulation task constrains the body only through hand–object contact and foot placement. The interface between the two layers therefore consists of the poses of four end effectors $\mathcal{E}$ , the two wrists and the two ankles.” 支持：接口设计原则：任务只通过手-物接触和脚落点约束身体，接口为腕踝四个末端。
- **[S11]** §3.4 “Consistency instead of accuracy” 段 — “The localization therefore needs to be consistent, not globally accurate.” 支持：A-RTC 的核心论证：定位只需一致，不需全局精确。
- **[S12]** §4.4 表 3 “Other interfaces” 第 1 行 — “Joint command (IK) | 0/34 | 0/34 | 0/34 | 0/23 | 0/23” 支持：接口消融：关节命令（IK）在数字孪生中从未抬起瓶子或开门。
- **[S13]** §4.4 表 3 “Other interfaces” 第 2 行 — “Wrists only | 28/102 | 26/102 | 8/102 | 43/69 | 3/69” 支持：接口消融：仅手腕时抬瓶 28/102，低于四端接口的 49/102。
- **[S14]** §4.1 “Protocol” 段 — “Each method runs 20 real trials per task. Object and start positions vary within $\pm 20$ cm along one randomized list shared by all methods, and the methods are interleaved in blocks so that battery and floor wear favor none.” 支持：真实实验条件：每任务 20 次、±20 cm 位置变化、交错运行。
- **[S15]** §3.3 “Wrist compensation” 段 — “In closed-loop simulation, this compensation reduces the mean wrist position error from 40 to 21 mm and the mean orientation error from 5.3∘ to 3.0∘, without affecting the feet.” 支持：腕部 PI 补偿的跟踪误差改善：位置 40→21 mm，姿态 5.3°→3.0°。
- **[S16]** §3.4 “Continuity” 段 — “On the robot, a chunk arrives about 140 ms after its observation, within $d=3$ keyframes; we use $P=5$ , and each chunk executes for about $0.8$ s.” 支持：A-RTC 部署参数：块到达约 140 ms、d=3、P=5、每块约 0.8 s。
- **[S17]** §4.2 第 2 段 — “It completes the chain of ten sub-goals in 8 of 20 trials, close to the 45% expected if the four tasks failed independently, so chaining adds almost no failure.” 支持：Chain 结果解读：8/20 接近独立失败期望 45%，串联几乎不增加失败。
- **[S18]** §4.4 “Effect on task success” 段 — “These policies are fine-tuned on an earlier, smaller data collection (App. 9.1), so the table compares methods and does not predict real-robot rates.” 支持：表 3 的条件限制：数字孪生对比不预测真实机器人成功率。
- **[S19]** §4.4 “Ablations of A-RTC” 段 — “Decoding each step in the current body frame lets the plan move with the body; the jump reaches 475 mm, and the robot does not come to rest in 39 of 65 episodes, against 2 with A-RTC.” 支持：固定锚点消融：当前身体坐标系解码跳变 475 mm，39/65 未停稳。
- **[S20]** §4.4 “Ablations of A-RTC” 段 — “Synchronized transition: it matters once chunks arrive late. When half of them do, entering each chunk at a keyframe doubles the jump from 55 to 116 mm.” 支持：同步切换消融：一半块延迟时跳变从 55 增至 116 mm。
- **[S21]** §4.5 第 2 段 — “In simulation, A-RTC adds no roughness to the plans: its wrist jerk, SPARC, LDLJ and pauses equal those without chunks, and its transitions are smoother than the motion within a chunk, with a ratio of 0.85.” 支持：仿真开环平滑性：A-RTC 不给计划增加粗糙度，切换比值 0.85。
- **[S22]** §4.5 第 4 段 — “Executing the same plans as whole-body joint targets from inverse kinematics, which chooses elbows, knees and pelvis without knowing how a body balances while it walks, makes 8 of 93 episodes fall and raises the joint jerk by 79%;” 支持：接口消融：IK 关节目标导致 8/93 摔倒、关节 jerk 升 79%。
- **[S23]** §4.5 第 4 段 — “Sending only the wrists keeps the robot standing but loses the planned foot placement, and S1 lifts the bottle in 28 instead of 49 of 102 episodes.” 支持：接口消融：仅手腕丢失规划落点，抬瓶 28/102 对 49/102。
- **[S24]** §3.2 “Pretraining” 段 — “Pretraining uses about 50,000 hours of egocentric human video, with the hand components of Eq. (1) as actions, expressed in the yaw-only frame of the head camera, the human counterpart of $\nu(T_{n})$ .” 支持：S1 预训练设置：约 50,000 小时第一视角视频，手部动作为标签。
- **[S25]** §3.3 第 1 段 — “It is trained once, on over 4,000 hours of human motion retargeted to the G1, and never sees task data.” 支持：S0 训练设置：4,000+ 小时人类运动，训练一次，不见任务数据。
- **[S26]** §4.4 “Consistent, not accurate” 段 — “S1 behaves the same way: it stops 54 mm from the demonstrator with L and 416 mm with $0.6\,$ L, and in the digital twin it lifts the bottle in 7 instead of 49 of 102 episodes.” 支持：一致性对 S1 任务成功的影响：缩放里程计下抬瓶 7/102 对 49/102。
- **[S27]** §4.4 表 4 “Shared odometry” 第 1 行 — “Shared odometry | Leg odometry scaled by $0.6$ at deployment | +344 | 416 | -41.5 | 10.7 | 0.96 | 1.6 | 58.2” 支持：共享里程计消融：缩放 0.6 倍时停止偏差 +344 mm、停止误差 416 mm。
- **[S28]** §4.4 表 4 “Committed prefix” 第 2 行 — “Committed prefix | Prefix not re-anchored in SE(2) | +443 | 519 | -30.6 | 336 | 23.7 | 1.5 | 151” 支持：承诺前缀消融：不重新锚定时过冲 443 mm、跳变 336 mm。
- **[S29]** §4.4 表 4 “Half of the chunks late” 第 1 行 — “– | Full A-RTC | -4 | 57 | -0.7 | 54.9 | 5.1 | 1.7 | 46.7” 支持：延迟条件下 A-RTC 的基线：一半块延迟时跳变 54.9 mm、比值 5.1。
- **[S30]** §4.4 表 4 “Half of the chunks late” 第 2 行 — “Synchronized transition | Keyframe-aligned entry | -12 | 46 | -1.0 | 116 | 10.7 | 1.7 | 52.0” 支持：延迟条件下同步切换消融：关键帧对齐入口跳变 116 mm、比值 10.7。
- **[S31]** §4.4 表 4 最后一行 — “– | Step-wise hold instead of interpolation | +2 | 51 | -0.6 | 71.3 | 0.95 | 1.3 | 65.6” 支持：插值消融：逐步保持使腕 jerk 升至 65.6 m/s³。
- **[S32]** §4.4 表 4 “Fixed anchor” 第 2 行 — “Fixed anchor | Decoded in the current body frame | -180 | 251 | -7.3 | 475 | 37.2 | 0.7 | 214” 支持：固定锚点消融：当前身体坐标系解码跳变 475 mm、比值 37.2。
- **[S33]** §4.4 表 4 “Shared odometry” 第 3 行 — “Shared odometry | Simulator ground truth at deployment | -17 | 47 | 0.0 | 10.6 | 0.98 | 1.5 | 43.5” 支持：共享里程计消融：用模拟器真值部署时停止误差 47 mm，与共享里程计的 54 mm 接近。
- **[S34]** §4.4 表 4 “Shared odometry” 第 2 行 — “Shared odometry | Stance-switch increment dropped | +21 | 56 | -3.7 | 10.6 | 0.99 | 2.0 | 45.7” 支持：共享里程计消融：丢弃支撑脚切换增量时停止偏差 +21 mm、里程计误差 -3.7%。
- **[S35]** §4.4 表 3 第 1 行 — “AnthroVLA (ours) | 49/102 | 48/102 | 8/102 | 45/69 | 5/69” 支持：数字孪生中 AnthroVLA 各阶段成功数：抬瓶 49/102、搬至桶边 48/102、投入 8/102。
- **[S36]** §4.4 表 3 “Other executors” 第 1 行 — “Synchronous | 18/102 | 18/102 | 0/102 | 39/69 | 0/69” 支持：数字孪生中同步执行器各阶段成功数：抬瓶 18/102、投入 0/102。
- **[S37]** §4.4 表 3 “Other executors” 第 2 行 — “Asynchronous | 27/102 | 24/102 | 0/102 | 26/69 | 0/69” 支持：数字孪生中异步执行器各阶段成功数：抬瓶 27/102、投入 0/102。
- **[S38]** §4.4 表 3 “Other executors” 第 3 行 — “Re-anchored RTC | 30/102 | 30/102 | 7/102 | 48/69 | 3/69” 支持：数字孪生中重新锚定 RTC 各阶段成功数：抬瓶 30/102、投入 7/102。
- **[S39]** §4.4 表 2 仿真 A-RTC 行 — “A-RTC (ours) | ✓ | ✓ | 1.6 | 10.6 | 0.96 | 81 | -2.48” 支持：表 2 仿真中 A-RTC 的停顿、切换跳变、比值、关节 jerk 与 SPARC。
- **[S40]** §4.4 表 2 仿真 Synchronous 行 — “Synchronous | ✓ | – | 2.1 | 123 | 10.8 | 197 | -2.85” 支持：表 2 仿真中同步执行器的切换跳变 123 mm、比值 10.8。
- **[S41]** §4.4 表 2 真实机器人 A-RTC 行 — “A-RTC (ours) | ✓ | ✓ | 1.5 | 9.2 | 0.92 | 373 | -2.75” 支持：表 2 真实机器人 A-RTC 的停顿 1.5、切换跳变 9.2 mm、比值 0.92。
- **[S42]** §4.5 表 5 真实世界 A-RTC 行 — “A-RTC (ours) | 373 | 155 | 0.92 | -2.75 | -17.05 | 1.5” 支持：表 5 真实世界 A-RTC 的关节 jerk 373、腕 jerk 155、比值 0.92、SPARC -2.75、LDLJ -17.05、停顿 1.5。
- **[S43]** §4.5 表 5 真实世界 Human teleoperation 行 — “Human teleoperation | 544 | 621 | – | -3.22 | -19.00 | 3.3” 支持：表 5 真实世界人类遥操作的关节 jerk 544、腕 jerk 621、停顿 3.3。
- **[S44]** §4.5 表 5 仿真 Plans without chunks 行 — “Plans without chunks | – | 245 | – | -2.69 | -17.45 | 3.8” 支持：表 5 仿真无分块计划的腕 jerk 245、SPARC -2.69、LDLJ -17.45、停顿 3.8。
- **[S45]** §4.5 表 5 仿真 A-RTC 行 — “A-RTC (ours) | 72 | 245 | 0.85 | -2.67 | -17.46 | 3.8” 支持：表 5 仿真 A-RTC 的关节 jerk 72、腕 jerk 245、切换比值 0.85。
- **[S46]** §4.5 表 5 仿真 Synchronous 行 — “Synchronous | 194 | 854 | 6.4 | -3.55 | -17.99 | 3.5” 支持：表 5 仿真同步执行器的腕 jerk 854、切换比值 6.4。
- **[S47]** §4.5 表 5 仿真 Re-anchored RTC 行 — “Re-anchored RTC | 173 | 245 | 9.4 | -2.67 | -17.46 | 4.2” 支持：表 5 仿真重新锚定 RTC 的关节 jerk 173、切换比值 9.4。
- **[S48]** §4.5 表 5 真实世界 Human, motion capture 行 — “Human, motion capture | – | 426 | – | -5.36 | -18.06 | –” 支持：表 5 真实世界动作捕捉人类的腕 jerk 426、SPARC -5.36、LDLJ -18.06。
- **[S49]** §4.3 第 3 段 — “Without it, the policy touches the bottle in 26 of 34 episodes but never lifts it, and it never opens the wardrobe door or the curtain. With it, the policy lifts the bottle in 18 episodes, carries it to the bin in 16 and drops it in 4, and opens the curtain in 4 of 24.” 支持：数字孪生中预训练效果的阶段级证据：无预训练从未抬起，有预训练 18 次抬起。
- **[S50]** §4.4 “Consistent, not accurate” 段 — “deploying S1 with the simulator’s ground truth, from which L deviates by a median of 0.5%, changes the stop error only from 54 to 47 mm.” 支持：一致性论证：用模拟器真值部署只把停止误差从 54 改为 47 mm。
- **[S51]** §3.4 “Localization” 段 — “The error of this odometry accumulates over a long walk but remains small over one chunk of about two steps; its median in simulation is 0.5% of the distance.” 支持：腿部里程计特性：长距离累积误差，但一个块内很小，仿真中位 0.5%。
- **[S52]** §3.4 “Continuity” 段 — “Together, shared odometry, fixed anchors, the committed prefix and the synchronized transition keep execution continuous using only the IMU and joint encoders of the robot.” 支持：A-RTC 四要素总结：共享里程计、固定锚点、承诺前缀、同步切换。
- **[S53]** §4.1 “Tasks” 段 — “Each task starts with a walk to the object, and a trial succeeds when all sub-goals are reached in order.” 支持：任务成功标准：先走到物体，按顺序达成全部子目标。
- **[S54]** §4.1 “Hardware” 段 — “We use a Unitree G1 (29 DoF) with BrainCo Revo2 hands, an OAK-D Pro W camera on the head and an OAK-1 W on each wrist.” 支持：硬件设置：Unitree G1 29 DoF、BrainCo Revo2 手、头部与双腕相机。
- **[S55]** §4.1 “Simulation” 段 — “On each of 65 held-out demonstrations, the robot starts from the demonstration’s first state, the policy sees the recorded images at the robot’s current progress, and chunks arrive with the delays measured on the robot.” 支持：仿真设置：65 条留出演示、块延迟按机器人实测。
- **[S56]** §4.1 “Metrics” 段 — “The transition jump is the second difference of the commanded wrist and ankle positions when a new chunk takes over; we report its 95th percentile in mm and its ratio to all other control steps, so that a ratio near 1 means a smooth transition.” 支持：切换跳变指标定义：新块接管时腕踝命令位置的二阶差分，95 分位及与其余控制步的比值。
- **[S57]** §4.1 “Metrics” 段 — “Pauses counts, per minute, the intervals of at least 0.2 s in which the wrist speed stays below 20% of its median over 4 s.” 支持：停顿指标定义：每分钟腕速低于 4 秒中位数 20% 且持续至少 0.2 秒的区间数。
- **[S58]** §4.1 “Metrics” 段 — “For smoothness, following the minimum-jerk model [14], we report the RMS joint jerk of the arms, the wrist jerk relative to the pelvis and, to compare robots with humans, the SPARC [1] and LDLJ [20] of the wrist speed.” 支持：平滑性指标：手臂关节 jerk、相对骨盆的腕 jerk、SPARC 与 LDLJ。
- **[S59]** §3.2 “Fine-tuning” 段 — “For the robot data, $T_{n}$ is obtained from the same leg odometry that runs at deployment, as A-RTC requires, and a chunk starting at control step $n_{0}$ is labeled in its anchor $A=\nu(T_{n_{0}})$ as” 支持：训练标签使用与部署相同的腿部里程计，块在锚点中标注。
- **[S60]** §3.2 “Policy” 段 — “The policy consists of a vision-language backbone initialized from Qwen3.5-2B [45], which encodes $I_{n}$ and $\ell$ , and a flow-matching diffusion-transformer action head with the architecture of GR00T N1.7 [41], conditioned on the backbone features and on $Z_{n}$ .” 支持：S1 架构：Qwen3.5-2B 骨干加 GR00T N1.7 架构的流匹配动作头。
- **[S61]** §3.2 “Pretraining” 段 — “Human data that record the feet, such as Nymeria [37], are used for their hands only, because in most human datasets the feet are estimated from video and are too inaccurate to serve as action labels, and the few that capture them make up a small share of the hours.” 支持：预训练数据边界：人类数据脚部估计不准，只用手部；脚踝目标在微调阶段学习。
- **[S62]** §3.3 “Wrist compensation” 段 — “We therefore apply a task-space proportional-integral controller to the error of each wrist, map its output to the arm joints, and add it to their PD targets, leaving the output of S0 unchanged.” 支持：腕部补偿机制：任务空间 PI 控制器，输出映射到臂关节并叠加到 PD 目标。
- **[S63]** §3.4 “Continuity” 段 — “Chunk $k{+}1$ starts with a committed prefix, the $P$ keyframes of chunk $k$ about to run, re-expressed in its own anchor,” 支持：承诺前缀定义：新块以旧块即将执行的 P 个关键帧重新表达在新锚点中作为前缀。
- **[S64]** §3.4 “Consistency instead of accuracy” 段 — “Decoding in the current body frame counts the motion of the body twice, so the targets move with the body and the robot does not come to rest. Re-aligning an arriving chunk to the latest pose appears to correct drift, but it makes the chunk inconsistent with its observation.” 支持：两种自然替代方案为何失败：当前身体坐标系解码与重新对齐锚点。
- **[S65]** §3.4 “Localization” 段 — “To keep deployment lightweight, we use no SLAM or other external localization and localize the pelvis with a stance-foot leg odometry that uses only the IMU and the joint encoders.” 支持：定位方案：无 SLAM，仅 IMU 与关节编码器的支撑脚腿部里程计。
- **[S66]** §4.4 “Ablations of A-RTC” 段 — “Shared odometry: scaling the deployment odometry leaves every transition intact, but the robot overshoots by 344 mm.” 支持：共享里程计消融解读：缩放部署里程计不破坏切换，但导致 344 mm 过冲。
- **[S67]** §4.4 “Ablations of A-RTC” 段 — “Fixed anchor: re-aligning the anchor to the pose measured at the transition looks like a drift correction and is the most natural fix, yet it breaks the correspondence between a chunk and its observation, and the transition jump grows tenfold, to 105 mm.” 支持：固定锚点消融解读：重新对齐锚点使跳变增至 105 mm。
- **[S68]** §4.4 “Ablations of A-RTC” 段 — “Committed prefix: without it, the jump grows to 116 mm, and copying it without re-anchoring accumulates heading error, so that the robot overshoots by 443 mm.” 支持：承诺前缀消融解读：无前缀跳变 116 mm；不重新锚定过冲 443 mm。
- **[S69]** §4.4 “Ablations of A-RTC” 段 — “Synchronized transition: it matters once chunks arrive late. When half of them do, entering each chunk at a keyframe doubles the jump from 55 to 116 mm.” 支持：同步切换消融解读：一半块延迟时跳变从 55 增至 116 mm。
- **[S70]** §4.4 “Effect on task success” 段 — “With A-RTC, S1 lifts the bottle in 49 of 102 episodes, against 18–30 with the other executors, and most often in each of the three runs (App. 9.4).” 支持：执行器对任务成功的影响：A-RTC 抬瓶 49/102，其他执行器 18–30。
- **[S71]** §4.4 “Effect on task success” 段 — “A jump at a transition moves the hand just as it closes on the bottle or carries it, and a synchronous executor stops the body before each new chunk, so the grasp is missed or the bottle slips.” 支持：执行器影响任务成功的机制解释：切换跳变与同步停顿导致抓取失败或滑落。
- **[S72]** §4.5 第 2 段 — “Re-anchored RTC also follows the plans within each chunk, but it shifts the whole body at every transition, with a ratio of 9.4, and raises the joint jerk from 72 to 173 rad/s3.” 支持：重新锚定 RTC 的平滑性代价：切换比值 9.4，关节 jerk 72→173 rad/s³。
- **[S73]** §4.5 第 2 段 — “Synchronous execution stops at every transition, raising wrist jerk from 245 to 854 m/s3.” 支持：同步执行的平滑性代价：腕 jerk 245→854 m/s³。
- **[S74]** §4.5 第 3 段 — “Motion capture, at 426 m/s3, is only a reference.” 支持：动作捕捉人类仅作参考，腕 jerk 426 m/s³。
- **[S75]** §4.5 第 4 段 — “Letting S1 place the hands and feet and S0 move the body keeps the motion stable and smooth.” 支持：接口结论：让 S1 放置手脚、S0 移动身体，保持稳定与平滑。
- **[S76]** §5 Conclusion 第 1 段 — “On a Unitree G1, AnthroVLA succeeds in 82.5% of the trials, against 47.5% without egocentric pretraining, and moves more smoothly than under teleoperation.” 支持：结论段总结：82.5% 对 47.5%，运动比遥操作更平滑。
- **[S77]** §1 Introduction 第 1 段 — “Abrupt motions, poorly coordinated limbs, or discontinuous trajectories can destabilize the robot before it completes the task.” 支持：背景：运动质量对人形机器人任务可靠性的重要性。
- **[S78]** §1 Introduction 第 2 段 — “For the first, we observe that a task specifies where the hands should interact with objects and where the feet should step, but rarely determines how every joint should move.” 支持：核心观察：任务只指定手与脚的位置，很少决定每个关节如何运动。
- **[S79]** §1 Introduction 第 4 段 — “A robot that moves while it predicts, such as a walking humanoid, predicts each chunk relative to its body at one instant, executes it with a body that has since moved, and continues it with a chunk predicted relative to yet another pose, so naively executing or stitching the chunks can shift targets, introduce discontinuities, or cause the robot to miss its destination.” 支持：问题描述：移动预测坐标系导致目标偏移、不连续或错过目的地。
- **[S80]** §1 Introduction 第 4 段 — “This problem does not depend on what the policy outputs. Joint, velocity and latent commands are also predicted relative to the body at one instant, but since they do not name a place in the world, the mismatch stays implicit and is left to a low-level controller that does not see the task. End-effector targets make it explicit, and thereby solvable.” 支持：问题与前作缺口：移动坐标系错配与策略输出无关，末端目标使其显式可解。
- **[S81]** §1 Introduction 第 5 段 — “Moreover, by using the same lightweight leg odometry for training labels and deployment, A-RTC requires consistent rather than globally accurate localization, eliminating the need for SLAM or external tracking.” 支持：A-RTC 的定位要求：一致而非全局精确，无需 SLAM 或外部跟踪。
- **[S82]** §1 Introduction 第 6 段 — “It achieves an average success rate of 82.5%, compared with 47.5% without egocentric pretraining, while producing smoother motion than human teleoperation of the same robot.” 支持：主结果概述：82.5% 对 47.5%，比人类遥操作更平滑。
- **[S83]** §1 Introduction 第 6 段 — “Consistency also matters more than accuracy: in simulated replay, an odometry that is off by at least 40% but shared by labels and deployment stops the robot 97 mm from the demonstrator, whereas an accurate one that differs from the labels misses by 267 mm.” 支持：一致性论证：共享的 40% 误差里程计停止误差 97 mm，精确但不同的里程计 267 mm。
- **[S84]** §2.1 第 3 段 — “How sparse the targets can be is still an open design question: SP-HLM [60] inserts a motion generator before the tracker, and OpenHLM [23] finds a three-point interface inferior to a whole-body joint-space interface.” 支持：前作缺口：稀疏目标接口的稀疏程度仍是开放设计问题。
- **[S85]** §2.1 第 3 段 — “AnthroVLA uses four end-effector targets, the wrists and the ankles, since the task is defined where the body interacts with the world, and executes them with an executor designed for a moving body.” 支持：接口选择理由：四个末端目标，因为任务定义在身体与世界交互处。
- **[S86]** §2.2 第 1 段 — “In AnthroVLA, S1 instead learns only what is measured at the end effectors, the hands in egocentric video and the wrists and ankles in motion capture, without retargeting, while S0, trained on human motion, generates human-like motion for the rest of the body [43].” 支持：与 λ0 的区别：S1 只学末端可测量量，不做重定向。
- **[S87]** §2.3 第 1 段 — “However, these methods do not explicitly handle a prediction frame that moves between chunks. On a robot that moves while it predicts, such as a walking humanoid, each chunk is predicted in a different body frame, whatever the policy outputs, yet humanoid systems adopt these methods with little change, for joint and velocity commands [55, 50], latent commands [57], or references spliced with a fixed overlap [54].” 支持：前作缺口：现有 RTC 方法未显式处理块间移动预测坐标系。
- **[S88]** §2.3 第 1 段 — “Workhorse [22] does account for the moving frame. It predicts each chunk in the torso frame of its observation, re-expresses it in the current torso frame, and trains both models to tolerate the remaining drift. Our anchored real-time chunking (A-RTC) instead measures the drift with the same odometry in training and deployment, so neither model has to tolerate it.” 支持：与 Workhorse 的区别：A-RTC 用同一里程计测量漂移，无需模型容忍。
- **[S89]** §3.1 “Action representation” 段 — “S1 predicts chunks $a_{0:H}$ of $H=20$ keyframes spaced $s=3$ control steps apart, which span $1.2$ s.” 支持：动作块参数：H=20 关键帧、间隔 3 控制步、跨 1.2 秒。
- **[S90]** §3.1 “Action representation” 段 — “Predicting sparse keyframes instead of a target at every control step yields a smoother trajectory, and since the keyframes are interpolated linearly, S0 still receives a target at every control step.” 支持：稀疏关键帧加线性插值的设计理由。
- **[S91]** §3.1 “Action representation” 段 — “A chunk whose first keyframe is at control step $n_{0}$ is expressed in its anchor $A=\nu(T_{n_{0}})$ , the body frame at that control step.” 支持：锚点定义：块在其首个关键帧控制步的身体坐标系中表达。
- **[S92]** §3.2 “Policy” 段 — “Each state is expressed in the body frame $\nu(T_{n})$ of its own control step, so the history requires no re-projection at deployment.” 支持：状态历史设计：每个状态在其自身控制步的身体坐标系中表达，部署时无需重投影。
- **[S93]** §3.2 “Policy” 段 — “S1 is trained with flow matching, and keyframes without supervision, including the prefix keyframes of A-RTC, are masked from the loss.” 支持：训练目标：流匹配，无监督关键帧（含 A-RTC 前缀）从损失中掩码。
- **[S94]** §3.2 “Fine-tuning” 段 — “For the human data, motion capture tracks the four end effectors. Since the trackers on the human body are not located at the end-effector frames of the robot, each trajectory is mapped into the same action space by a rigid transform, calibrated once per end effector so that the grasp points of the human and robot hands coincide.” 支持：人类数据映射：每个末端一次刚性标定，使抓取点重合。
- **[S95]** §3.3 第 1 段 — “S0 is a behavior foundation model [63], a general motion tracker driven by sparse keypoints, which, given target poses for a few body parts, moves the whole body to reach them with human-like motion while keeping the robot balanced.” 支持：S0 定义：稀疏关键点驱动的行为基础模型运动跟踪器。
- **[S96]** §3.3 第 1 段 — “At every control step, it receives their targets $X^{\star}_{n+\delta}$ at a few future control steps. From these and proprioception, it outputs PD joint targets $q^{\star}_{n}$ .” 支持：S0 输入输出：未来若干控制步的目标与本体感知，输出 PD 关节目标。
- **[S97]** §3.4 “Continuity” 段 — “Since inference takes up to $d$ keyframes, chunk $k{+}1$ takes over $d$ keyframes after its observation, and in a synchronized transition it replaces chunk $k$ at the point that chunk $k$ has then reached.” 支持：同步切换机制：新块在观测后 d 个关键帧接管，在旧块已到达的点替换。
- **[S98]** §3.4 “Continuity” 段 — “The robot thus never waits for inference, and since consecutive chunks agree over the prefix, a transition looks like any other keyframe.” 支持：连续性结论：机器人不等推理，切换看起来像普通关键帧。
- **[S99]** §4.1 “Data and training” 段 — “S1 is pretrained on five egocentric datasets, Mecka [38], EgoStandard [30], EgoPro [29], EgoDex [21] and Nymeria [37], and fine-tuned on G1 teleoperation and human motion capture; see App. 6.” 支持：预训练数据来源：五个第一视角数据集。
- **[S100]** §4.1 “Tasks” 段 — “Rubbish and Wardrobe have three sub-goals each, Curtain and Chair two. Chain combines all four tasks, ten sub-goals in total, in one episode.” 支持：任务子目标数：Rubbish 与 Wardrobe 各 3，Curtain 与 Chair 各 2，Chain 共 10。
- **[S101]** §4.1 “Protocol” 段 — “The operator judges success; a fall counts as a failure, and there is no time limit.” 支持：成功判定：操作员判定，摔倒计失败，无时间限制。
- **[S102]** §4.1 “Simulation” 段 — “Replaying the demonstrations themselves as plans, instead of running S1, isolates the executor.” 支持：仿真中回放演示作为计划以隔离执行器。
- **[S103]** §4.1 “Metrics” 段 — “The stop error is the distance between the final stances of the robot and the demonstrator, and the odometry error is the signed error of the walked distance relative to the truth.” 支持：停止误差与里程计误差定义。
- **[S104]** §4.2 第 2 段 — “As Table 1 shows, AnthroVLA succeeds in 70–95% of the trials of each task and in 82.5% on average.” 支持：表 1 解读：各任务 70–95%，平均 82.5%。
- **[S105]** §4.2 第 2 段 — “GR00T N1.7, in contrast, completes the chain in 10% of the trials, below the 27% expected.” 支持：GR00T N1.7 的 Chain 10% 低于独立期望 27%。
- **[S106]** §4.3 第 1 段 — “The three policies of Table 1 share the fine-tuning data of Sec. 3.2, the training steps and the normalization, and differ in what precedes fine-tuning.” 支持：表 1 三策略的对照条件：共享微调数据、训练步数与归一化，仅预训练不同。
- **[S107]** §4.3 第 1 段 — “GR00T N1.7 [41] has its own vision-language backbone, is pretrained on robot data and about 20,000 hours of egocentric human video, and shares the action-head architecture of S1.” 支持：GR00T N1.7 的预训练条件：机器人数据加约 20,000 小时第一视角视频。
- **[S108]** §4.3 第 1 段 — “The second policy is the Qwen3.5 backbone of S1 with a randomly initialized action head, and AnthroVLA adds egocentric pretraining to it, so the last two isolate its effect.” 支持：对照设计：随机动作头策略与 AnthroVLA 隔离预训练效果。
- **[S109]** §4.3 第 2 段 — “We attribute this gain to the wrist targets, which egocentric video demonstrates on many everyday objects.” 支持：论文对预训练增益的归因：手腕目标在大量日常物体上被示范。
- **[S110]** §4.4 第 1 段 — “While the robot walks, each new chunk must take over from the running one without a jump. We compare A-RTC with three common executors in closed-loop simulation and run A-RTC on the real robot.” 支持：Q3 实验设置：仿真比较三种常见执行器，真实机器人运行 A-RTC。
- **[S111]** §4.4 第 2 段 — “As Table 2 shows, only A-RTC transitions without a jump.” 支持：表 2 结论：只有 A-RTC 无跳变切换。
- **[S112]** §4.4 第 2 段 — “These jumps raise the joint jerk of the whole motion from 81 to 174–222 rad/s3.” 支持：跳变对整体关节 jerk 的影响：81→174–222 rad/s³。
- **[S113]** §4.4 第 2 段 — “As App. 9.5 shows, a slower policy does not bring the jumps back as long as the committed prefix covers its delay, up to 300 ms with $P=6$ .” 支持：延迟鲁棒性：承诺前缀覆盖延迟时，较慢策略不恢复跳变，P=6 覆盖至 300 ms。
- **[S114]** §4.4 “Effect on task success” 段 — “At the wardrobe, the two executors with a committed prefix open the door most often, and A-RTC takes the clothes out most often.” 支持：衣柜任务中带前缀的执行器开门最多，A-RTC 取衣最多。
- **[S115]** §4.4 “Consistent, not accurate” 段 — “Transitions stay smooth in every case. What matters is thus the agreement between the two odometries, not the accuracy of the deployed one:” 支持：一致性论证总结：切换在所有情况下保持平滑，关键是两个里程计的一致性。
- **[S116]** §4.4 “Ablations of A-RTC” 段 — “Table 4 removes one part of A-RTC at a time, with the same checkpoints, and finds the failures predicted in Sec. 3.4; see also App. 9.3.” 支持：表 4 消融设置：每次移除 A-RTC 一部分，同一检查点，验证 §3.4 的预测。
- **[S117]** §4.5 第 1 段 — “In simulation, open loop, each executor runs the held-out demonstrations as plans, so that any difference comes from the executor, and a reference runs the same plans without chunks.” 支持：表 5 仿真开环设置：执行器运行留出演示作为计划，参考为无分块计划。
- **[S118]** §4.5 第 1 段 — “On the real robot, S1 with A-RTC is compared with teleoperation and with motion-capture demonstrators.” 支持：表 5 真实世界设置：S1+A-RTC 对比遥操作与动作捕捉示范者。
- **[S119]** §4.5 第 3 段 — “On the real robot, AnthroVLA is smoother than human teleoperation on every metric.” 支持：真实机器人平滑性结论：每个指标都优于人类遥操作。
- **[S120]** §4.5 第 4 段 — “The end-effector interface contributes to this smoothness and to stability, as App. 9.6 shows.” 支持：接口对平滑性与稳定性的贡献。
- **[S121]** §5 Conclusion 第 1 段 — “We presented AnthroVLA, a humanoid loco-manipulation system aimed at human-like WBI and built on the principle that a task is defined only where the body interacts with the world.” 支持：结论：系统基于“任务只定义在身体与世界交互处”的原则。
- **[S122]** §5 Conclusion 第 1 段 — “S1, pretrained on egocentric human video, predicts only the wrists and ankles; S0 generates human-like motion for the rest of the body; and A-RTC lets the robot predict while it moves by executing each chunk in the frame in which it was predicted, so that localization needs to be consistent, not accurate.” 支持：结论总结三个组件与定位要求。
- **[S123]** §1 Introduction 第 3 段 — “This observation motivates the principle that the high-level policy should decide where the body interacts with the world, while the low-level controller decides how the body moves.” 支持：核心原则：高层决定在哪里与世界交互，低层决定身体怎么动。
- **[S124]** §1 Introduction 第 3 段 — “Trained once with reinforcement learning on over 4,000 hours of human motion, S0 provides a reusable motion prior without task-specific retraining.” 支持：S0 可复用运动先验：4,000+ 小时人类运动训练一次，无需任务特定重训。
- **[S125]** §1 Introduction 第 3 段 — “Rather than learning every joint trajectory, S1 focuses on the actions that matter for the task, while S0 handles the remaining degrees of freedom.” 支持：分工：S1 专注任务相关动作，S0 处理剩余自由度。
- **[S126]** §1 Introduction 第 4 段 — “This separation also simplifies the use of human data, since task-level actions require only end-effector poses rather than full-body motion labels or retargeting.” 支持：分离简化人类数据使用：只需末端位姿，无需全身标签或重定向。
- **[S127]** §1 Introduction 第 4 段 — “We therefore pretrain S1 on about 50,000 hours of egocentric human video, using hand poses as actions, without whole-body retargeting.” 支持：预训练设置：约 50,000 小时第一视角视频，手部位姿为动作，无全身重定向。
- **[S128]** §1 Introduction 第 4 段 — “During fine-tuning on robot and human demonstrations, it additionally learns the ankle targets needed for locomotion.” 支持：脚踝目标在微调阶段学习。
- **[S129]** §1 Introduction 第 4 段 — “In this way, egocentric video teaches the policy how humans interact with objects, while the motion prior in S0 teaches the robot how to coordinate its body. The two sources of human data are thus complementary.” 支持：两类人类数据互补：第一视角视频教交互，S0 运动先验教身体协调。
- **[S130]** §1 Introduction 第 5 段 — “To address it, we propose anchored real-time chunking (A-RTC). Each chunk remains anchored to the body frame in which it was predicted, while consecutive chunks are connected through a committed prefix re-expressed in the frame of the new chunk.” 支持：A-RTC 定义：块锚定在预测时的身体坐标系，相邻块通过重新表达在新坐标系中的承诺前缀连接。
- **[S131]** §1 Introduction 第 5 段 — “This allows the robot to plan while moving and transition between chunks without stopping.” 支持：A-RTC 效果：边移动边规划，块间不停顿切换。
- **[S132]** §1 Introduction 第 6 段 — “In closed-loop simulation, A-RTC makes transitions between action chunks as smooth as the motion within them, whereas conventional execution schemes introduce roughly ten times larger discontinuities.” 支持：仿真中 A-RTC 切换与块内一样平滑，常规方案不连续约十倍。
- **[S133]** §1 Introduction 第 7 段 — “We introduce AnthroVLA, which separates task-level end-effector planning from whole-body motor coordination in humanoid loco-manipulation, enabling human-like WBI with a reusable controller and scalable egocentric pretraining.” 支持：贡献一：分离任务级末端规划与全身运动协调。
- **[S134]** §1 Introduction 第 7 段 — “We propose A-RTC, which makes chunk transitions as smooth as the motion within chunks on a robot that predicts while it moves, and show that it needs consistent, not accurate, localization.” 支持：贡献二：A-RTC 使切换与块内一样平滑，且只需一致定位。
- **[S135]** §1 Introduction 第 7 段 — “We demonstrate reliable loco-manipulation on a real Unitree G1, achieving 82.5% average success with smoother motion than human teleoperation.” 支持：贡献三：真实 G1 上 82.5% 平均成功率，运动比人类遥操作更平滑。
- **[S136]** §2.1 第 2 段 — “High-level policies differ in what they command. Humanoid VLAs command joints, arm joints with base velocity [41, 55], or the latent command of a specific tracker [26, 23, 57, 32].” 支持：前作路线：人形 VLA 命令关节、臂关节加基座速度或跟踪器潜变量。
- **[S137]** §2.1 第 2 段 — “The concurrent ALV [6] builds the motion prior into the high-level policy, which learns to generate whole-body motion first from language and then from vision, whereas AnthroVLA keeps this prior in S0, so that S1 predicts only end-effector targets.” 支持：与 ALV 的区别：AnthroVLA 把运动先验放在 S0。
- **[S138]** §2.1 第 2 段 — “Policies that output sparse task-space targets, such as end-effector poses, instead leave whole-body control to the tracker.” 支持：稀疏任务空间目标路线：把全身控制留给跟踪器。
- **[S139]** §2.2 第 1 段 — “Robot policies learn from human data collected through teleoperation [15, 18, 62], robot-free capture rigs [9, 40, 51, 22], and egocentric datasets used for pretraining [69, 48, 7, 26, 59, 42, 32, 71, 58], usually after retargeting to robot joints or encoding into a tracker latent.” 支持：人类数据利用路线：通常需重定向到机器人关节或编码为跟踪器潜变量。
- **[S140]** §2.2 第 1 段 — “$\lambda_{0}$ [26], closest to our S1, pretrains on egocentric hand data and then mid-trains on whole-body human capture so that its VLA learns whole-body motion.” 支持：与 λ0 的区别：λ0 在全身人体捕捉上中训以学习全身运动。
- **[S141]** §2.3 第 1 段 — “Action chunking [66, 10] makes motion temporally consistent, but slow inference causes pauses or jumps between chunks.” 支持：动作分块的问题：慢推理导致块间停顿或跳变。
- **[S142]** §2.3 第 1 段 — “Real-time chunking (RTC) [3] predicts the next chunk while the current one executes and inpaints the actions that are certain to be executed.” 支持：RTC 机制：边执行边预测，修补确定会执行的动作。
- **[S143]** §2.3 第 1 段 — “Training-time RTC conditions the policy on this prefix during training [4], and other work compensates for inference latency by conditioning on the predicted future state [49, 24], by faster sampling [34], or by correcting [47] or natively continuing chunks [33, 52].” 支持：RTC 变体：训练时条件化前缀、未来状态条件化、更快采样、修正或原生延续。
- **[S144]** §3.4 “Localization” 段 — “The yaw is taken from the IMU, the height from the stance ankle, and the horizontal position from the kinematic chain to the stance foot, which is assumed to be fixed.” 支持：腿部里程计构成：IMU 偏航、支撑踝高度、支撑脚运动链水平位置。
- **[S145]** §3.4 “Consistency instead of accuracy” 段 — “First, the training labels and the deployment use the same, shared odometry. Second, every keyframe of chunk $k$ is decoded in its fixed anchor $A_{k}$ until the chunk is replaced; equivalently, each chunk is mapped once into $\mathcal{W}$ with the pose at its observation.” 支持：一致性保障的两条措施：共享里程计与固定锚点解码。
- **[S146]** §3.4 “Consistency instead of accuracy” 段 — “The targets then depend only on the pose of the body relative to $A_{k}$ , so the drift accumulated before the chunk cancels, and only the drift within the chunk remains, which the same odometry produces in training and deployment, as Proposition 1 in App. 8 shows.” 支持：漂移抵消机制：块前累积漂移抵消，只剩块内漂移。
- **[S147]** §3.4 “Consistency instead of accuracy” 段 — “Conversely, deploying with an estimator other than the one that produced the labels breaks the cancellation even if it is more accurate, as Sec. 4.4 confirms.” 支持：反向论证：部署估计器与标签不同会破坏抵消，即使更精确。
- **[S148]** §3.4 “Continuity” 段 — “To make consecutive chunks agree, A-RTC follows real-time chunking [3, 4] and extends it to moving frames.” 支持：A-RTC 对 RTC 的推广：扩展到移动坐标系。
- **[S149]** §3.4 “Continuity” 段 — “where $i_{0}$ is the keyframe that chunk $k$ has reached when chunk $k{+}1$ is observed.” 支持：前缀起始索引定义：新块观测时旧块已到达的关键帧。
- **[S150]** §3.4 “Continuity” 段 — “On the robot, a chunk arrives about 140 ms after its observation, within $d=3$ keyframes; we use $P=5$ , and each chunk executes for about $0.8$ s.” 支持：部署参数：块到达约 140 ms、d=3、P=5、每块约 0.8 s。
- **[S151]** §3.4 “Continuity” 段 — “Together, shared odometry, fixed anchors, the committed prefix and the synchronized transition keep execution continuous using only the IMU and joint encoders of the robot.” 支持：A-RTC 四要素总结。
- **[S152]** §4.1 “Simulation” 段 — “Executors and odometries are compared in closed-loop MuJoCo simulation with the same S0, where the walk can be measured exactly.” 支持：仿真环境：MuJoCo 闭环，同一 S0。
- **[S153]** §4.1 “Simulation” 段 — “This setting scores where the robot stops; the digital twin of App. 9.1, a model of the room with the task objects, additionally scores the stages of the tasks.” 支持：仿真评分：停止位置；数字孪生额外评分任务阶段。
- **[S154]** §4.1 “Metrics” 段 — “The transition jump is the second difference of the commanded wrist and ankle positions when a new chunk takes over; we report its 95th percentile in mm and its ratio to all other control steps, so that a ratio near 1 means a smooth transition.” 支持：切换跳变指标定义。
- **[S155]** §4.1 “Metrics” 段 — “Pauses counts, per minute, the intervals of at least 0.2 s in which the wrist speed stays below 20% of its median over 4 s.” 支持：停顿指标定义。
- **[S156]** §4.1 “Metrics” 段 — “For smoothness, following the minimum-jerk model [14], we report the RMS joint jerk of the arms, the wrist jerk relative to the pelvis and, to compare robots with humans, the SPARC [1] and LDLJ [20] of the wrist speed.” 支持：平滑性指标定义。
- **[S157]** §4.2 第 2 段 — “As Table 1 shows, AnthroVLA succeeds in 70–95% of the trials of each task and in 82.5% on average.” 支持：表 1 解读。
- **[S158]** §4.2 第 2 段 — “It completes the chain of ten sub-goals in 8 of 20 trials, close to the 45% expected if the four tasks failed independently, so chaining adds almost no failure.” 支持：Chain 结果解读。
- **[S159]** §4.2 第 2 段 — “GR00T N1.7, in contrast, completes the chain in 10% of the trials, below the 27% expected.” 支持：GR00T N1.7 Chain 结果。
- **[S160]** §4.3 第 1 段 — “The three policies of Table 1 share the fine-tuning data of Sec. 3.2, the training steps and the normalization, and differ in what precedes fine-tuning.” 支持：表 1 对照条件。
- **[S161]** §4.3 第 1 段 — “GR00T N1.7 [41] has its own vision-language backbone, is pretrained on robot data and about 20,000 hours of egocentric human video, and shares the action-head architecture of S1.” 支持：GR00T N1.7 预训练条件。
- **[S162]** §4.3 第 1 段 — “The second policy is the Qwen3.5 backbone of S1 with a randomly initialized action head, and AnthroVLA adds egocentric pretraining to it, so the last two isolate its effect.” 支持：对照设计。
- **[S163]** §4.3 第 2 段 — “We attribute this gain to the wrist targets, which egocentric video demonstrates on many everyday objects.” 支持：预训练增益归因。
- **[S164]** §4.3 第 3 段 — “Without it, the policy touches the bottle in 26 of 34 episodes but never lifts it, and it never opens the wardrobe door or the curtain. With it, the policy lifts the bottle in 18 episodes, carries it to the bin in 16 and drops it in 4, and opens the curtain in 4 of 24.” 支持：数字孪生阶段级证据。
- **[S165]** §4.4 第 1 段 — “While the robot walks, each new chunk must take over from the running one without a jump. We compare A-RTC with three common executors in closed-loop simulation and run A-RTC on the real robot.” 支持：Q3 实验设置。
- **[S166]** §4.4 第 2 段 — “As Table 2 shows, only A-RTC transitions without a jump.” 支持：表 2 结论。
- **[S167]** §4.4 第 2 段 — “These jumps raise the joint jerk of the whole motion from 81 to 174–222 rad/s3.” 支持：跳变对关节 jerk 的影响。
- **[S168]** §4.4 第 2 段 — “As App. 9.5 shows, a slower policy does not bring the jumps back as long as the committed prefix covers its delay, up to 300 ms with $P=6$ .” 支持：延迟鲁棒性。
- **[S169]** §4.4 “Effect on task success” 段 — “At the wardrobe, the two executors with a committed prefix open the door most often, and A-RTC takes the clothes out most often.” 支持：衣柜任务执行器对比。
- **[S170]** §4.4 “Consistent, not accurate” 段 — “Transitions stay smooth in every case. What matters is thus the agreement between the two odometries, not the accuracy of the deployed one:” 支持：一致性论证总结。
- **[S171]** §4.4 “Ablations of A-RTC” 段 — “Table 4 removes one part of A-RTC at a time, with the same checkpoints, and finds the failures predicted in Sec. 3.4; see also App. 9.3.” 支持：表 4 消融设置。
- **[S172]** §4.5 第 1 段 — “In simulation, open loop, each executor runs the held-out demonstrations as plans, so that any difference comes from the executor, and a reference runs the same plans without chunks.” 支持：表 5 仿真开环设置。
- **[S173]** §4.5 第 1 段 — “On the real robot, S1 with A-RTC is compared with teleoperation and with motion-capture demonstrators.” 支持：表 5 真实世界设置。
- **[S174]** §4.5 第 3 段 — “On the real robot, AnthroVLA is smoother than human teleoperation on every metric.” 支持：真实机器人平滑性结论。
- **[S175]** §4.5 第 4 段 — “The end-effector interface contributes to this smoothness and to stability, as App. 9.6 shows.” 支持：接口对平滑性与稳定性的贡献。
- **[S176]** §5 Conclusion 第 1 段 — “We presented AnthroVLA, a humanoid loco-manipulation system aimed at human-like WBI and built on the principle that a task is defined only where the body interacts with the world.” 支持：结论原则。
- **[S177]** §5 Conclusion 第 1 段 — “S1, pretrained on egocentric human video, predicts only the wrists and ankles; S0 generates human-like motion for the rest of the body; and A-RTC lets the robot predict while it moves by executing each chunk in the frame in which it was predicted, so that localization needs to be consistent, not accurate.” 支持：结论三组件总结。
- **[S178]** §5 Conclusion 第 1 段 — “On a Unitree G1, AnthroVLA succeeds in 82.5% of the trials, against 47.5% without egocentric pretraining, and moves more smoothly than under teleoperation.” 支持：结论数字总结。

**论文自述局限**

- 材料未明确列出独立的“局限”章节；以下为论文正文中自述的边界与代价。
- S0 只近似跟踪腕部目标，需要任务空间 PI 补偿；补偿限幅 8 cm 与 0.35 rad。
- 人类数据中脚部多由视频估计、不够准确，因此第一视角预训练只用手部，脚踝目标只能在微调阶段从直接测量脚部的数据学习。
- A-RTC 的承诺前缀长度 P 限制了可精确吸收的推理延迟：P=5 覆盖约 300 ms，P=6 覆盖更长；超出后行走仍准确但切换不再精确。
- 真实机器人实验每任务仅 20 次试验，Chain 为 20 次中的 8 次。
- 数字孪生中的执行器与接口对比使用更早、更小的数据采集微调的策略，论文明确说该表不预测真实机器人成功率。

**建议后续验证**

- 在更多任务、更多物体与更长时程上验证真实机器人成功率，扩大每任务试验次数以缩小置信区间。
- 在不同人形机器人平台与不同手型上验证腕踝四端接口与 S0 运动先验的可迁移性。
- 系统测试训练与部署里程计不一致的多种形式（尺度、偏航、切换增量）对任务成功的影响，量化一致性容差。
- 在真实机器人上测试超出承诺前缀覆盖范围的推理延迟，验证行走精度与切换平滑性的退化边界。
- 对 S1 骨干规模与 S0 训练数据规模做消融，判断当前配置是否接近饱和。
- 报告失败案例分类与安全恢复机制，评估摔倒风险与任务中断后的可恢复性。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49157/fig-01.png)

*图 1：Figure 1 : AnthroVLA produces human-like whole-body loco-manipulation by learning only where the body interacts with the world. The policy, pretrained on egocentric human video, predicts only wrist and ankle poses, while a tracker trained on human motion moves the whole body. A-RTC executes each chunk in the frame in which it was predicted, keeping the motion continuous while walking. ｜ 出处：https://arxiv.org/html/2612.49157v1/fig_teaser.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49157/fig-02.png)

*图 2：Figure 2 : Overview of AnthroVLA. S1 predicts a chunk of end-effector targets from the images, the instruction and the state. A-RTC executes each chunk in the body frame in which it was predicted, its anchor, and passes the targets of the wrists and ankles to S0, whose policy moves the whole body while a proportional-integral term corrects each wrist. The leg odometry, which reads only the IMU and the joint encoders, provides the body pose and the state. S1 is pretrained on egocentric human video and fine-tuned on teleoperation and motion capture, whereas S0 is trained once on human motion and then frozen. Dashed lines denote training data. ｜ 出处：https://arxiv.org/html/2612.49157v1/fig_pipeline.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49157/fig-03.png)

*图 3：Figure 4 : AnthroVLA on a real Unitree G1. Key stages of three tasks, each starting with a walk to the object. Rubbish: the robot grasps the bottle, steps on the pedal to open the bin and drops the bottle in. Curtain: it opens the right side, then the left. Wardrobe: it grasps the handle, opens the door, takes out the clothes and closes the door. ｜ 出处：https://arxiv.org/html/2612.49157v1/fig_real_robot.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
