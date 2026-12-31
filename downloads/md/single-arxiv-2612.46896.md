# When and How to Apply Visual Instructions for Vision-Language-Action Models

> 单篇精读 · SINGLE

**核心主张：**视觉指令的关键是时间对齐与视觉设计，而非改架构。

- 作者：Aleksander Wojsz、Franciszek Sobota、Marek Cygan、Markus Wulfmeier、Mateusz Wyszyński
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.RO
- 方向：VLA / VLM
- 任务：VLA · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.46896v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

视觉-语言-动作（VLA）模型把相机观测和语言指令映射成机器人动作，被视为通向通用机器人策略的一条路径。但论文开篇指出，这类模型的可用性取决于能否准确说明“机器人该做什么”：近期评测发现，当场景本身暗示一个熟悉任务时，VLA 经常忽略或走捷径绕过指令；在窄任务分布上微调会进一步降低对新指令的响应；即使对当前模型，在 rollout 中途切换指令也不可靠。语言本身还有固有歧义——当多个物体都符合描述时，即使描述精确，也不能保证策略正确解析指代。

视觉引导可以把任务相关物体和位置直接标在相机图像上，从而降低语言输入的歧义、提高可操控性。由于 VLA 本来就消费多路图像流，视觉信号可以通过策略已有的图像输入送入，不需要改架构。但论文强调，视觉指令是否有效取决于“何时”和“如何”标记目标：标记是只在第一帧算一次，还是每一步都更新？标记形状、叠加方式、放在哪些相机视角，都会影响效果。这篇论文值得读的地方在于，它把视觉指令本身当作一个设计空间，系统消融时间、形状、交付格式和视角覆盖，并在真实机器人上验证。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 VLA 模型的可操控性（steerability）与视觉提示（visual prompting）研究线，具体任务是在不修改策略架构的前提下，研究如何通过相机图像上的视觉指令让预训练 VLA 更可靠地执行操作任务。它不提出新的 VLA 架构，也不训练新的视觉编码器，而是把“视觉信号”作为实验变量：信号何时计算、长什么样、以什么格式送入、覆盖哪些相机视角。

*任务设定：输入、输出与成功标准*

| 项目 | 内容 |
| --- | --- |
| 输入 | 三路相机图像、语言指令、末端执行器与夹爪状态；视觉指令合成到 RGB 图像上或作为额外图像输入 |
| 输出 | 末端执行器位姿与夹爪命令；仿真中 20 Hz，真实机器人控制频率 50 Hz |
| 仿真成功标准 | 目标物体在 bin 中且没有其他物体在 bin 中；其他物体进入 bin 或超过 35 s 即失败 |
| 真实机器人成功标准 | Scattered Objects 与 ISO 在 110 次策略推理内完成；Chess 抓错棋子、放错格子或破坏棋盘状态即失败 |
| 评估协议 | 真实机器人采用盲法、随机区组协议：同一环境实例、随机顺序、操作员不知道模型身份 |

任务覆盖三个仿真环境和三个真实环境。仿真环境都是 pick-and-place：Scattered Objects（五个物体无遮挡）、Cluttered Objects（随机堆叠，目标总在堆顶）、Irregular Objects（程序生成的不规则形状，需要长文本描述才能识别）。真实环境是 Scattered Objects、Item Sticking Out（ISO，一个物体突出于 bin 边缘，目标可由场景本身唯一确定，作为视觉信号的控制任务）和 Chess（把棋子从源格移到目标格，视觉指令同时标出源格和目标格）。除 Chess 外，测试目标都是训练中未见过的物体。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，视觉标记往往和专用架构捆绑在一起：MOO 把单像素标记追加到 RT-1 观测；RoboGround 把目标与放置掩码通过通道拼接和 mask-guided perceiver 送入从零训练的 GR-1 复现；MaskWAM 用首帧 SAM 3 掩码锚定 world-action model 并训练其向前传播；PixelVLA 给基础 VLA 加 prompt encoder、多尺度像素感知编码器和新动作解码器。信号属性从未与架构独立变化，因此无法判断收益来自信号本身还是来自架构。

第二，信号的时间性被固定为方法的一部分，且从未被比较。MOO、RoboGround、MaskWAM、Point-VLA 只在第一帧计算一次信号；Li et al. (2025a) 在整个 episode 跟踪目标；VP-VLA 在夹爪状态变化时重算提示；PEEK 以固定间隔查询 VLM，每次查询耗时数秒；Wu et al. (2026b) 每步画框并额外给首帧带框图像；Wu et al. (2025) 显示每帧画框的策略在丢帧时急剧退化。但没有工作比较 live 信号与 static 信号，也没有测量策略对信号延迟的敏感度。

第三，形状与格式的消融各自在自己的设定里做，结论互相矛盾：Lee et al. (2025b) 对冻结 VLA 发现 mask 远好于 box 或 point；Tsai et al. (2026) 报告画在图像上的点远不如注入动作头的点；Point-VLA 发现画框好于框外全黑；PEEK 黑掉任务无关区域能提升策略，但 Wu et al. (2026a) 在两个任务上发现它比无视觉提示更差。减法干预（BYOVLA、OBEYED-VLA）也从不变化信号本身：干预永远是移除，视角覆盖固定，新鲜度从不作为因素；而且移除后策略没有完整 RGB 可回退，OBEYED-VLA 自己的失败分析报告当遮挡破坏基础视角选择时，即使腕部视角干净策略也无计可施。

**前作/既有路线及其局限**

- 架构捆绑型视觉标记（MOO、RoboGround、MaskWAM、PixelVLA）：信号与专用集成机制绑定，属性无法独立变化，结论难以迁移。
- 固定时间性的信号（首帧静态、全程跟踪、状态触发、固定间隔查询）：从未比较 live 与 static，也未测量延迟敏感度。
- 各自设定下的形状/格式消融（Lee et al.、Tsai et al.、Point-VLA、PEEK、Wu et al.）：结论互相矛盾，缺少跨骨干、跨任务的统一比较。
- 减法干预（BYOVLA、OBEYED-VLA）：只做移除，不变化信号本身，视角覆盖固定，新鲜度不作为因素；移除后无完整 RGB 可回退。
- 其他视觉指令通道（RT-Trajectory、MolmoAct、goal-image、Interleave-VLA、Set-of-Mark、MOKA、CrayonRobo）：指定“达成什么/怎么动”或供 VLM 规划器使用，与本文每步直接送入低层策略的参考信号互补而非替代。

> **缺口一句话**
>
> 视觉指令的“何时更新”和“如何标记”从未被独立、系统地比较过，导致实践者不知道收益来自信号本身还是来自架构，也不知道信号可以容忍多大延迟、该放在哪些视角。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“视觉信号本身”这个环节，而不是改策略架构或训练目标。理由有三层。第一，VLA 已经消费多路图像流，视觉信号可以走现有图像输入，不需要辅助损失或专用融合模块，因此可以干净地把信号属性作为实验变量。第二，前作把信号和架构捆绑，导致无法回答“信号质量重要还是架构重要”；把架构固定住，才能测出时间对齐、形状、格式、视角覆盖各自的贡献。第三，论文把信号拆成“格式”（形状 × 交付方式）和“质量”（延迟 × 视角覆盖）两类特征，先做格式扫描，再固定 mask overlay 做质量实验，最后把最重要的发现带到真实机器人。

> **改动逻辑**
>
> 不改策略，只改策略“看到什么”：把目标标记合成到 RGB 输入上，让预训练 VLA 在原有图像通道里直接看到目标。这样每个条件都是单独微调的策略，信号在训练和评估时一致施加，收益可以归因到信号设计而非架构。

> **借力点、代价与适用边界**
>
> 借力点是预训练 VLA 已有的图像输入和视觉分布：叠加（overlay）和模糊（blur）保留预训练视觉分布，因此通常优于黑屏（blackout）和单独图像（separate image）。代价是每个条件都要单独微调，计算成本限制了设计空间扫描只能在 π0.5 上做，其他骨干只做针对性检查；仿真中的延迟和视角实验使用真值掩码，真实分割误差下的退化未测。适用边界：结论建立在“信号在训练和评估时一致施加”的设定上；延迟实验中的延迟条件是用 live 训练的策略在推理时喂旧信号，测的是推理期容忍度，不是训练期延迟。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法的核心流程是：给定相机观测，生成一个标记目标的引导信号，把它合成到 RGB 输入上，再通过策略已有的图像输入送入预训练 VLA。策略架构不改，没有辅助损失，也没有专用融合模块。策略在带信号的演示上端到端微调；除非特别说明，每个比较条件都是单独微调的策略，信号在训练和评估时一致施加。研究分两阶段：先在仿真中做大规模扫描（掩码质量、覆盖、时间可精确控制，评估成本允许扫设计空间），主要用 π0.5 作为基础策略，再在 π0、GR00T N1.7、SmolVLA 上做较小规模的针对性比较；最后把最重要的发现带到真实硬件，用盲法随机区组协议评估。

*视觉信号设计空间：格式与质量*

| 维度 | 取值 | 说明 |
| --- | --- | --- |
| 形状 | point、bounding box、segmentation mask | 框为 2 像素轮廓，点为半径 7 像素的圆盘 |
| 交付格式 | overlay（α=0.75）、separate image、blackout、blur | overlay 把形状涂红；blackout 背景置黑；blur 对背景做高斯模糊；separate image 增加一路图像输入，三通道分别携带三路相机的信号 |
| 延迟 | live（每步重算）、0.05/0.25/0.5 s、5 s 以上、static（首帧算一次） | 延迟条件用 live 训练的策略在推理时喂旧信号；static 是单独训练的策略 |
| 视角覆盖 | 全部相机、仅腕部相机、仅侧视相机 | 未覆盖的视角保留普通 RGB |

**操作步骤**

1. **生成引导信号**：从相机观测生成标记目标的信号。仿真中用模拟器真值渲染所有变体；真实机器人用 SAM 3 在线生成掩码，不做人工修正。形状可选点、框、掩码。
2. **合成到策略输入**：按选定交付格式把信号合成到 RGB：overlay 以 α=0.75 把形状涂红；blackout 把背景置黑；blur 对背景做高斯模糊；separate image 增加一路图像输入，三通道分别携带三路相机的信号。未覆盖的视角保留普通 RGB。
3. **送入预训练 VLA 并微调**：合成后的图像通过策略已有图像输入送入，架构不改。每个条件单独微调基础预训练检查点，batch size 16，单种子；仿真预测 30 个动作执行前 10 个，真实机器人预测 50 个执行前 20 个。
4. **评估与延迟扫描**：仿真中每个条件在 400 个 episode 上评估，误差棒为 95% Wilson 区间；延迟扫描用 live 训练的策略在推理时喂来自过去观测的信号，测推理期容忍度。真实机器人用盲法随机区组协议，每个候选在同一环境实例上以随机顺序评估。

**公式**

```text
I_cond = Composite(I_RGB, S_t, format, α=0.75)
```

**白话：**白话解释：I_RGB 是原始相机图像，S_t 是时刻 t 的目标信号（点/框/掩码），format 决定叠加、黑屏、模糊还是单独图像，α=0.75 是叠加不透明度。合成后的 I_cond 替代原图送入策略，策略本身不变。

> **贯穿例子：Cluttered Objects 里的一步**
>
> 场景是一个碗里堆着 10 个物体，目标在堆顶，语言指令是“Pick the target and place it into the box”。live 条件下，每一步用 SAM 3 对三路相机图像生成目标掩码，以 α=0.75 红色叠加到 RGB 上，送入 π0.5；策略输出末端位姿和夹爪命令。static 条件下，掩码只在第一帧算一次并固定，场景变化后掩码不再对齐目标。延迟条件下，live 训练的策略在推理时收到 0.5 s 前的掩码：表 1 显示 Cluttered Objects 成功率从 68% 降到 65%，只降 3 个百分点；而 static 策略只有 39%。如果延迟到 5 s 以上，live 训练的策略甚至低于 static 策略，在 Cluttered Objects 上还低于纯语言基线。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

仿真实验设置：除非特别说明，每个结果是 π0.5 策略训练 60k 步后在 400 个 episode 上评估，误差棒和阴影区域是 95% Wilson 区间。所有条件和检查点在同一批场景上评估，仿真中用相同种子，因此起始位姿、物体等完全一致。真实机器人实验在三个环境上进行，所有真实策略使用仿真中选定的 mask overlay 格式，掩码由 SAM 3 在线生成，评估采用盲法随机区组协议。

*表 1：live 训练的 π0.5 在短延迟下的成功率（%），以及 static 策略*

| 信号延迟 | Scattered Objects | Cluttered Objects | Irregular Objects |
| --- | --- | --- | --- |
| 0 s (live) | 71 | 68 | 32 |
| 0.05 s | 72 | 66 | 38 |
| 0.25 s | 71 | 66 | 36 |
| 0.5 s | 68 | 65 | 34 |
| static (∞) | 57 | 39 | 32 |

读表 1：static 信号造成明显下降——Scattered Objects 从 71% 降到 57%，Cluttered Objects 从 68% 降到 39%，而 Irregular Objects 两者相当（32% vs 32%）。短延迟（0.05–0.5 s）几乎恢复 live 条件的全部性能，最多降 3 个百分点。SAM 3 在 RTX 5090 上每张图约 75 ms，三路相机异步计算掩码约滞后 0.1–0.25 s，正好落在性能保持的区间内，因此 live 信号的好处可以在不增加推理延迟的情况下获得。论文还报告：延迟 5 s 以上时，live 训练的策略低于 static 策略，在 Cluttered Objects 上甚至低于纯语言基线；作者归因于训练–评估不匹配——static 策略在陈旧信号上训练，学会了把它当粗略提示，而 live 训练的策略从未见过陈旧信号，信号与场景不一致时会被误导。episode 长度与之一致：live 训练的策略在信号延迟时完成任务更慢，Cluttered Objects 在 10 s 延迟下成功 episode 长约多 50%，而 static 策略不会这样变慢。GR00T 上同样模式：live 比 static 好 5 到 9 个百分点，延迟增大时退化，5 s 以上低于 static。

格式扫描（图 5）：Scattered Objects 中形状影响很小，点、框、掩码表现相当；Cluttered Objects 中掩码在每种格式下都是最佳形状；格式影响更大，保留预训练视觉分布的格式（overlay、blur）倾向于优于剧烈改变分布的格式（blackout、separate image）；Irregular Objects 中抓取重要，blur 倾向于优于其他格式。所有条件都大幅优于无视觉引导基线。跨骨干（图 6，格式固定为 overlay）：视觉引导对每个策略在每个环境都优于纯语言基线，多数情况差距很大；但形状比较不一致——GR00T 和 SmolVLA 上点始终最弱，掩码或框最强；对 π0.5、π0、GR00T，最好与最差形状最多差 10 个百分点，SmolVLA 最多差 16 个百分点。视角覆盖（图 7）：腕部视角提供引导优于仅侧视；仅腕部接近全视角性能；Irregular Objects 没有一致的视角覆盖优势。

真实机器人（图 8）：视觉引导在三个任务上都优于纯语言基线，Scattered Objects 差距最大，ISO 最小。论文的解读是：收益随任务对指代解析的需求而缩放——ISO 中目标可由场景本身唯一确定，视觉信号只在目标难以感知的实例上有帮助。Chess 中，语言+视觉最好，视觉单独次之，语言单独明显最差，两个策略（π0.5 和 π0）都保持这个顺序；每个条件 72 次 rollout，组合对视觉单独的领先在置信区间内，但一致顺序符合“视觉引导补充语言而非替代语言”的预期。论文同时指出，仿真中没有看到这种互补性：Cluttered Objects 上，用空指令或无关指令训练的策略与同时给正确语言和视觉信号的策略表现相同。

> **读数字前先看条件**
>
> 表 1 的延迟条件不是单独训练的策略，而是 live 训练的策略在推理时喂旧信号，测的是推理期容忍度；static 是单独训练的策略。仿真延迟和视角实验使用真值掩码，真实机器人用 SAM 3 在线掩码且不做人工修正。真实机器人每个模型 n 不同（Scattered Objects 275、ISO 280、Chess 72），Chess 组合对视觉单独的领先在置信区间内。仿真结果基于单种子、60k 步、400 episode。

> **证据：**[证据 S1] [证据 S2] [证据 S3] [证据 S4] S1 支持 static 信号导致性能下降、短延迟几乎无损；S2 支持 5 s 以上延迟使 live 训练策略低于 static；S3 支持真实机器人上视觉引导在三个任务都优于纯语言；S4 支持 Chess 中语言+视觉最好、视觉单独次之、语言单独最差。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **信号延迟（live vs static vs 短延迟 vs 长延迟）** ｜ 状态：已报告
  - 设置：π0.5，mask overlay，三路相机；static 是单独训练的策略，延迟条件用 live 训练的策略在推理时喂旧信号；GR00T 上重复
  - 结果：static 使 Scattered Objects 从 71% 降到 57%、Cluttered Objects 从 68% 降到 39%，Irregular Objects 不变；0.05–0.5 s 延迟最多降 3 个百分点；5 s 以上 live 训练策略低于 static，Cluttered Objects 上低于纯语言基线；GR00T 上 live 比 static 好 5–9 个百分点，5 s 以上低于 static
  - 判断：时间对齐是关键因素；短延迟可容忍，支持异步计算；长延迟造成训练–评估不匹配
- **信号形状（点/框/掩码）** ｜ 状态：已报告
  - 设置：π0.5 上跨四种交付格式；π0、GR00T、SmolVLA 上固定 overlay
  - 结果：Scattered Objects 形状影响小；Cluttered Objects 掩码最佳；GR00T 和 SmolVLA 上点最弱、掩码或框最强；π0.5、π0、GR00T 最好与最差最多差 10 个百分点，SmolVLA 最多 16
  - 判断：形状效果依赖骨干和任务，掩码和框是可靠的叠加选择
- **交付格式（overlay/blur/blackout/separate image）** ｜ 状态：已报告
  - 设置：π0.5，三种形状（点未测 blur 和 blackout）
  - 结果：保留预训练视觉分布的 overlay、blur 倾向于优于 blackout、separate image；Irregular Objects 中 blur 倾向于最好；所有条件大幅优于无视觉引导基线
  - 判断：格式影响大于形状；保留预训练视觉分布的格式更可靠
- **视角覆盖（全部/仅腕部/仅侧视）** ｜ 状态：已报告
  - 设置：π0.5，mask overlay，live 信号；未覆盖视角保留普通 RGB
  - 结果：腕部引导优于仅侧视；仅腕部接近全视角；Irregular Objects 无一致优势；仅侧视的 static 信号成功率变化最多 3 个百分点
  - 判断：策略主要依赖腕部视角，侧视单独不足以捕获全部收益
- **语言指令消融（空指令/无关指令）** ｜ 状态：已报告
  - 设置：Cluttered Objects，mask overlay，训练和评估都用空指令或无关指令“Fold the t-shirt”
  - 结果：两者与同时给正确语言指令和视觉信号的策略表现相同
  - 判断：仿真中视觉信号可以替代语言指令；但真实 Chess 中语言+视觉最好，互补性未在仿真中复现
- **真实分割误差下的鲁棒性** ｜ 状态：未报告
  - 设置：论文未在仿真中注入真实分割误差；真实机器人用 SAM 3 在线掩码但不做人工修正
  - 结果：材料未报告系统性的分割误差退化实验
  - 判断：论文自述这是最直接的后续工作，当前材料不足以判断
- **训练期延迟/陈旧信号训练** ｜ 状态：未报告
  - 设置：延迟实验只测推理期容忍度，未训练对陈旧信号鲁棒的策略
  - 结果：材料未报告训练期延迟消融
  - 判断：论文在结论中提出 latency-aware training 作为未来方向，当前未做
- **架构组件消融** ｜ 状态：不适用
  - 设置：本文不修改策略架构，没有新增组件
  - 结果：不适用
  - 判断：该设定下不存在架构组件消融

分析：论文的核心结论是“信号质量往往最重要”。在格式扫描中，所有条件都优于纯语言基线，说明视觉引导本身有效；但格式影响大于形状，保留预训练视觉分布的叠加和模糊更可靠。在质量实验中，static 信号造成大幅下降，而短延迟几乎无损，说明时间对齐是主要因素；长延迟下 live 训练策略低于 static，作者归因于训练–评估不匹配，episode 长度数据支持这一解释。视角覆盖显示策略主要依赖腕部视角。跨骨干检查表明视觉引导的收益不限于 π0.5，但形状偏好因骨干而异。真实机器人上视觉引导在三个任务都优于纯语言，Chess 中语言+视觉最好，但仿真中空指令/无关指令与正确指令表现相同，说明互补性依赖任务设定。

**论文自述局限**

- 出于计算原因，设计空间扫描只在 π0.5 上进行，其他骨干只做针对性检查。
- 延迟和视角覆盖实验在仿真中使用真值掩码。
- 策略在真实分割误差下如何退化、如何训练对分割误差和陈旧信号的鲁棒性，是最直接的后续工作，本文未做。
- 真实机器人评估中，同一场景的 rollout 之间物体位姿和环境光照无法精确控制，残余差异通过顺序随机化在期望上共享。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 视觉指令可以通过策略已有图像输入送入预训练 VLA，无需架构修改；仿真中四个骨干都优于同演示训练的纯语言基线。
- 时间对齐是关键：live 信号大幅优于 static 信号；0.5 s 以内延迟最多降 3 个百分点，支持异步计算；5 s 以上延迟使 live 训练策略低于 static，Cluttered Objects 上低于纯语言基线。
- 形状效果依赖骨干和任务，掩码和框是可靠的叠加选择；格式影响大于形状，保留预训练视觉分布的叠加和模糊更可靠。
- 策略主要依赖腕部视角，仅腕部引导接近全视角性能。
- 真实机器人三个任务上视觉引导都优于纯语言；Chess 中语言+视觉最好，视觉单独次之，语言单独最差。

**结论成立的条件**

- 信号在训练和评估时一致施加；每个比较条件单独微调。
- 延迟实验测的是 live 训练策略的推理期容忍度，不是训练期延迟。
- 仿真延迟和视角实验使用真值掩码；真实机器人用 SAM 3 在线掩码且不做人工修正。
- 仿真结果基于 π0.5 单种子、60k 步、400 episode；其他骨干只做针对性检查。
- 真实机器人采用盲法随机区组协议，每个模型 n 不同（275/280/72），Chess 组合对视觉单独的领先在置信区间内。

**仍不确定或未覆盖的部分**

- 真实分割误差下策略如何退化、如何训练鲁棒性，论文未报告。
- 训练期延迟或陈旧信号训练的效果，论文未报告，只作为未来方向提出。
- 仿真中视觉信号可替代语言指令（空指令/无关指令与正确指令表现相同），但真实 Chess 中语言+视觉最好；互补性在何种任务条件下成立仍不清楚。
- 设计空间扫描只在 π0.5 上完整进行，其他骨干的形状偏好只做了 overlay 下的检查。
- 真实机器人评估中物体位姿和环境光照的残余差异无法精确控制。

> **带走一句话**
>
> 给 VLA 加视觉指令，先保证信号与观测时间对齐（短延迟可容忍，静态或数秒延迟会反噬），再选保留预训练视觉分布的叠加格式和掩码/框形状，并优先覆盖腕部视角；架构不用改。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2.2 表 1 及正文 — “We see that a static signal causes a drop in performance: from 71% to 57% on Scattered Objects and from 68% to 39% on Cluttered Objects, while on Irregular Objects the two signals perform alike.” 支持：static 信号导致性能下降，短延迟几乎无损
- **[S2]** §4.2.2 信号延迟段落 — “At delays of 5 s and more, the live-trained policy falls below the static policy, even though a static signal is the limit of infinite delay. On Cluttered Objects, it falls even below the language-only baseline.” 支持：5 s 以上延迟使 live 训练策略低于 static，Cluttered Objects 上低于纯语言基线
- **[S3]** §4.3 真实世界实验 — “Visual guidance outperforms the baseline in every environment, with the largest margin on Scattered Objects and the smallest on ISO.” 支持：真实机器人三个任务上视觉引导都优于纯语言
- **[S4]** §4.3 图 8(b) 讨论 — “Combining the visual signal with language performs best, followed by the visual signal alone, with language alone clearly worst. This ordering holds for both policies.” 支持：Chess 中语言+视觉最好、视觉单独次之、语言单独最差
- **[S5]** §4.2.1 格式扫描 — “In Cluttered Objects, the mask is the best shape in every format. Format matters more, as formats that preserve the policy’s pretrained visual distribution (overlaying, blur) tend to outperform formats that alter that distribution more drastically (blackout, separate image).” 支持：掩码在 Cluttered Objects 最佳，格式影响大于形状，保留预训练视觉分布的格式更可靠
- **[S6]** §4.2.2 视角覆盖 — “Wrist-only guidance approaches all-view performance, while Irregular Objects shows no consistent advantage from broader view coverage.” 支持：仅腕部引导接近全视角性能，策略主要依赖腕部视角
- **[S7]** §4.2.1 跨骨干比较 — “For GR00T and SmolVLA, a point is consistently the weakest signal and a mask or box the strongest.” 支持：形状效果依赖骨干，GR00T 和 SmolVLA 上点最弱、掩码或框最强
- **[S8]** §4.2.2 信号延迟段落 — “Since a moderate delay can be absorbed by computing the mask ahead of the observation, the benefit of an up-to-date signal is available without adding inference-time latency.” 支持：短延迟可容忍，支持异步计算掩码而不增加推理延迟
- **[S9]** §5 Limitations and Future Work — “For computational reasons, the design-space sweep is conducted on $\pi_{0.5}$ , with only a targeted check on other backbones, and the delay and view-coverage experiments use ground-truth masks in simulation.” 支持：论文自述局限：扫描只在 π0.5 上完整进行，延迟和视角实验用真值掩码
- **[S10]** 附录 B.2 指令消融 — “Figure 15 shows that both perform the same as the policy that receives the correct language instruction.” 支持：仿真中空指令/无关指令与正确语言指令表现相同，互补性未在仿真中复现
- **[S11]** §4.2.2 信号延迟段落 — “We attribute this to the training–evaluation mismatch noted above: the static policy was trained on a stale signal and has learned to treat it as a coarse hint, whereas the live-trained policy was never exposed to staleness and is misled when the signal disagrees with the scene.” 支持：长延迟下 live 训练策略低于 static 的解释是训练–评估不匹配
- **[S12]** 附录 B.3 episode 长度 — “in Cluttered Objects at a 10 s delay, its successful episodes take about 50% longer than without delay.” 支持：live 训练策略在信号延迟时完成任务更慢，支持训练–评估不匹配解释

**论文自述局限**

- 出于计算原因，设计空间扫描只在 π0.5 上进行，其他骨干只做针对性检查。
- 延迟和视角覆盖实验在仿真中使用真值掩码。
- 策略在真实分割误差下如何退化、如何训练对分割误差和陈旧信号的鲁棒性，是最直接的后续工作，本文未做。
- 真实机器人评估中，同一场景的 rollout 之间物体位姿和环境光照无法精确控制，残余差异通过顺序随机化在期望上共享。

**建议后续验证**

- 在仿真中注入真实分割误差（如 SAM 3 的漏检、错检、掩码漂移），测量策略退化曲线，并验证训练期对分割误差的鲁棒性训练是否有效。
- 训练期引入延迟或陈旧信号（latency-aware training），验证能否缓解长延迟下的训练–评估不匹配，并比较推理期容忍度。
- 在更多骨干（π0、GR00T、SmolVLA）上完整重复格式与质量扫描，确认形状偏好和格式结论是否跨骨干稳定。
- 在更多真实任务和 embodiment 上验证视觉引导收益与任务指代解析需求的关系，特别是语言+视觉互补性在何种任务条件下成立。
- 验证异步计算掩码的端到端延迟预算：在真实机器人上测量 SAM 3 多相机掩码流水线的实际滞后，确认落在 0.5 s 容忍区间内。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46896/fig-01.png)

*图 1：Figure 1: Timing of the visual signal. Success rate of $\pi_{0.5}$ with 95% Wilson confidence intervals in three simulated environments when the policy trained with the live signal receives a signal delayed by up to 10 s (non-uniform scale). A delay of zero is the live signal, updated at every observation. The dotted line is a policy trained and evaluated with a static signal, computed once on the first observation, and the dashed line is the language-only baseline. The blue region marks the latency of SAM 3 when it generates masks for three cameras. The live signal outperforms the static one in two of the three environments, and short delays have little effect. ｜ 出处：https://arxiv.org/html/2612.46896v1/images/figure-1.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46896/fig-02.png)

*图 2：Figure 2: Overview of our study. A visual instruction is produced from the camera views as a guidance signal and passed to the policy through its existing image inputs. The policy architecture is unmodified. In simulation, we control both the format (e.g., point, bbox, mask) of the signal and its quality (e.g., delay). In the icons, the apple is the target and the mug is another object in the scene. We find that the signal quality often matters most. We then validate the resulting configuration on real robots. ｜ 出处：https://arxiv.org/html/2612.46896v1/images/method_v2.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46896/fig-03.png)

*图 3：Figure 3: What the policy sees under the two extremes of the signal-delay axis. Top: a live signal, recomputed at every observation. Bottom: a static signal, computed once from the first observation and held fixed while the scene changes. The delayed condition lies between the two. ｜ 出处：https://arxiv.org/html/2612.46896v1/images/static-vs-live.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46896/fig-04.png)

*图 4：Figure 4: Environments. Top: the three real-world environments, Scattered Objects, Item Sticking Out, and Chess. Bottom: the three simulated environments, Scattered Objects, Cluttered Objects, and Irregular Objects. In all environments except Chess, test objects were unseen during training. ｜ 出处：https://arxiv.org/html/2612.46896v1/images/envs.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46896/fig-05.png)

*图 5：Figure 5: Signal format sweep. Success rate of $\pi_{0.5}$ for signal shape and delivery format in each simulated environment. The language-only baseline is shown at the top and marked by the dashed line. ｜ 出处：https://arxiv.org/html/2612.46896v1/images/signal_format.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46896/fig-06.png)

*图 6：Figure 6: Visual guidance across policies. Success rate across visual signal shapes in each simulated environment for four VLA backbones. The format is held fixed at overlay. ｜ 出处：https://arxiv.org/html/2612.46896v1/images/other_policies.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
