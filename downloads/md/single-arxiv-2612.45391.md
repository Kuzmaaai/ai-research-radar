# Reelvolve: Recursively Self-Evolving Code-Video Agents

> 单篇精读 · SINGLE

**核心主张：**让代码-视频智能体通过受控实验递归进化生产程序，动态划分代码与视频模型的控制权。

- 作者：Merrick Lei、Yujia Zhang、Longbin Ji、Kaifei Wang、Xiaodi Li、Le Wang、Quande Liu、Xi Chen
- 机构：未注明
- 发布时间：2026-12-29
- 来源：arXiv preprint · cs.AI
- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.AI
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.45391v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

视频基础模型已经能从文本或参考图生成视觉上吸引人的视频，但仅靠这些输入很难实现精确的时空控制，尤其是多主体交互、复杂相机运动和事件序列等创意任务。为此，一类“代码-视频智能体”先用 3D 程序搭建场景、渲染代理视频（proxy video），再把代理视频作为细粒度时空引导交给视频基础模型。这个范式把程序化建模的精确控制与视频模型的生成先验结合起来，看起来很有前景。

但代理视频本身带来一个根本性的表征张力：代理视频往往描绘了远超创作者意图要约束的内容。为了传达特定的时空关系，智能体不得不对物体几何、表面材质和运动细节做出具体选择；一旦渲染出来，视频模型很难区分哪些是“有意约束”、哪些是“附带建模近似”。于是出现两种失败模式：欠跟随（under-following）——生成视频偏离代码指定的轨迹、交互或事件时序；过跟随（over-following）——生成视频忠实复制了代理视频粗糙的几何、简陋的材质和僵硬的动作。

这篇论文值得读的地方在于：它没有手工设计一套“代码该控制什么、控制到什么程度、如何把这种控制传达给视频模型”的通用策略，而是让智能体通过自主实验去发现并持续进化这套策略。论文把代码的角色从“表达单个场景的创意意图”扩展为“支持对视频生成的受控实验，并编码可跨任务共享、可进化的生产策略”，并提出了 CVRSI-Bench 来系统评估代码-视频智能体的递归自我改进。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 agentic-ai 方向下的“代码-视频智能体 + 递归自我改进（RSI）”研究线。它要完成的任务不是单次生成一个视频，而是让一个生产程序在多个视频创作任务上通过自主实验递归进化，从而学会代码与视频模型之间的控制权划分。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 任务输入 | 视频创作任务 $x=(p,\mathcal{I},T,\rho)$：文本提示 $p$、参考图序列 $\mathcal{I}$、视频时长 $T$、宽高比 $\rho$ |
| 中间产物 | 3D 场景程序 $s$、场景笔记 $h$、代理视频 $v$、生成请求 $r=(u,\mathcal{I}',\tilde{v},T,\rho)$ |
| 最终输出 | 视频基础模型 $G$ 生成的最终视频 $y$ |
| 成功标准 | 在 CVRSI-Bench 评估集上，TC、MF、AR、VQ 四个维度的加权总分 $D(F)$ 提升，且各维度下降不超过 $\epsilon_d$、严重失败任务数不增加 |
| 进化目标 | 在基础模型参数固定的前提下，最大化跨任务期望总分 $\mathbb{E}_{x\sim\mathcal{P}}[\mathbf{w}^{\top}\mathbf{q}_x(F)]$ |

需要强调：这里的“学习”不是训练视频模型或 LLM 的权重，而是进化一个可执行的生产程序 $F=(F_{\mathrm{code}},F_{\mathrm{video}})$。论文明确说明所有基础模型参数在整个进化过程中保持固定。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有代码-视频智能体大多遵循一套固定的生产程序：写 3D 场景代码、渲染代理视频、把代理视频和文本指令一起交给视频模型。问题在于，代理视频的保真度与可控性之间存在权衡——ProxyGenBench 报告更详细的代理能提升结构遵循度，但会限制视频模型填充自然细节的能力。论文用接力赛交接棒的例子说明：只指定跑者轨迹能确定他们何时相遇，但交接瞬间可能模糊；而为了澄清交接时序而加入的手部动作，又可能把简化动画的僵硬感带进最终视频。

**前作/既有路线及其局限**

- 直接生成（Proxy-free）：视频模型直接从文本和参考图生成，缺乏精确时空控制，难以处理多主体交互、复杂相机运动和事件序列。
- 固定生产程序的代码-视频智能体（VideoCoCo、Code World Model、Code Video Model 等）：用 3D 程序渲染代理视频引导生成，但生产策略是手工固定的，无法适应不同任务、视觉风格和视频模型。
- 限制代理条件注入阶段（Code Video Model）：只在扩散采样早期使用代理条件，缓解外观迁移，但仍是手工设计的固定策略。
- 实体级策略实验（Coda-DaVinci）：从系统实验中推导实体特定的建模与生成策略，但论文指出即使对同一类型实体，也很难用固定策略规定控制权划分。
- 代理保真度基准（ProxyGenBench、PrevisWorld）：揭示可控性依赖代理保真度、条件输入兼容性和各视频模型特性，但没有给出自动进化策略的方法。
- 视频生成的 RSI（CineEvolve、CineForge）：主要进化叙事规划、镜头设计和长视频生产工作流，而非代码-视频智能体中场景构建与视频条件化的跨阶段协同。
- 代码驱动视频生成的组件级改进（Video-Coder、VideoRSI、AuraWorld）：分别训练编码智能体、用 4D 验证指导微调、为每个世界训练专用渲染器，但孤立优化单个阶段可能因阶段间不兼容而损害整体性能。

> **缺口一句话**
>
> 现有代码-视频智能体要么用手工固定的生产策略，要么只孤立优化单个阶段；缺少一个能让智能体通过受控实验自主发现并跨任务进化“代码与视频模型控制权划分”的框架。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改“生产程序本身”这个环节，而不是改视频模型、改提示词或改代理渲染器？论文的推演是：欠跟随和过跟随的根源在于代理视频同时承载了“有意约束”和“附带建模近似”，而视频模型无法区分二者。手工设计一套通用策略之所以困难，是因为“代码该控制什么、控制到什么程度、如何传达”依赖任务、视觉风格和具体视频模型。既然单次生成无法判断某个生产决策的效果，那就把生产程序变成可实验、可进化的对象：让智能体在受控实验中隔离单个因素的影响，再把实验证据转化为跨任务共享的程序修订。

> **改动逻辑**
>
> Reelvolve 把代码的角色从“表达单个场景的创意意图”扩展为三重角色：表达创意意图、支持对视频生成的受控实验、编码可跨任务共享且持续进化的生产策略。核心借力点是生产程序的可执行性和中间结果的可复用性——通过轨迹回放（trace replay），智能体可以复用中间状态或只修改单个条件输入，从而把单个改动的影响从场景代码、代理外观、文本条件和生成随机性中隔离出来。

> **代价与适用边界**
>
> 代价是离线进化需要额外的视频生成调用和 LLM 调用（论文在实验中每轮采样 8 个开发任务、允许最多 24 次视频模型调用），但进化完成后部署的 $F^{\star}$ 每个任务只需一次视频生成，且不需要改进器 $M$、评判器 $J$ 或知识库 $K_t$。适用边界：论文的实验限定在 Three.js 渲染环境、两个视频骨干（MiniMax H3、Seedance 2.5）和 720p 分辨率；论文在第 6 节也指出，为单一骨干学到的具体生产策略可能随底层模型进步而改变，更持久的是外层自我改进框架的设计。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

Reelvolve 的整体流程是一个递归循环：给定初始生产程序 $F_0$，每一轮由改进器 $M$ 利用累积知识 $K_t$ 和评判器 $J$ 对生成视频的反馈，自主设计并执行受控实验；在分层程序进化空间中选择修订粒度，联合改进场景构建 $F_{\mathrm{code}}$ 和视频条件化 $F_{\mathrm{video}}$；候选程序 $C_t$ 在评估集上通过选择标准则替换现任程序 $F_t$，无论是否被接受，实验证据、假设和分析工具都会保留到下一轮。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 单任务生产 | 任务 $x=(p,\mathcal{I},T,\rho)$ | 场景程序 $s$、场景笔记 $h$、代理视频 $v$、生成请求 $r$、最终视频 $y$ |
| 自主实验 | 生产轨迹 $\tau=(x,s,h,v,r,y)$、工具调用、评判器反馈 | 假设、实验证据、分析工具 |
| 程序修订 | 实验证据、累积知识 $K_t$ | 候选生产程序 $C_t$ |
| 跨任务选择 | 候选 $C_t$ 与现任 $F_t$ 在评估集 $\mathcal{S}_{\mathrm{eval}}$ 上的分数 | 接受/拒绝决策、下一轮现任程序 $F_{t+1}$ |
| 部署推理 | 新任务 $x$、最终现任程序 $F^{\star}$ | 单次生成请求与最终视频 $y$ |

**操作步骤**

1. **步骤 1：执行现任程序并记录轨迹**：每轮以现任程序 $F_t$ 为父程序 $P_t$（也可选一个在特定评估维度上表现好的保留程序），从开发集 $\mathcal{S}_{\mathrm{dev}}$ 采样任务并执行，记录生产轨迹 $\tau=(x,s,h,v,r,y)$、工具调用和评判器 $J$ 的反馈。改进器 $M$ 对比代理视频与生成视频的时间对齐帧，检查场景代码和生成请求，形成假设。
2. **步骤 2：通过轨迹回放做受控实验**：根据假设决定从哪个阶段恢复执行、复用哪些中间结果：只执行 $F_{\mathrm{code}}$ 检查渲染帧而不调用 $G$；或复用 $(s,h,v)$ 只重跑 $F_{\mathrm{video}}$ 和 $G$。进一步可对保存的生成请求做单字段干预：对选定字段子集 $\Omega$ 施加变换 $\phi$，其余字段 $\bar{\Omega}$ 保持不变，生成 $r'$ 和 $y'$ 进行对比。为应对生成随机性，可重复实验或在其他开发任务上验证同一假设。
3. **步骤 3：在分层进化空间中选择修订粒度**：根据实验证据，$M$ 自主选择修订粒度：行为指令层（修改建模场景、表达动态关系、组织条件输入的原则）、工具与代码库层（开发或改进可复用的场景构建、几何计算、渲染、自动验证组件）、工作流层（重组任务分解与执行方式、调整职责划分、执行顺序、工具分配和信息流）。可在一次修订中组合多层修改；两个生产阶段的顺序、外部接口和资源预算保持固定。
4. **步骤 4：跨阶段协同修订并端到端验证**：当 $F_{\mathrm{code}}$ 改变代理视频或场景笔记中表达约束的线索时，$F_{\mathrm{video}}$ 相应调整生成指令和参考图使用方式，把相互依赖的修订放进同一个程序评估联合效果。随后从原始任务输入重跑整个生产工作流，在相同开发任务上对 $F'$ 与父程序 $P_t$ 做配对比较，判断观察到的变化能否归因于程序修订，再决定继续实验、继续修订还是提交候选 $C_t$。
5. **步骤 5：多维评判与跨任务选择**：评判器 $J$ 从 TC、MF、AR、VQ 四个维度评估最终视频，并给出逐条任务要求的反馈；有代理视频时对比代理与最终视频以定位可能源自代理的运动、外观或物理伪影。候选 $C_t$ 在固定评估集 $\mathcal{S}_{\mathrm{eval}}$ 上与现任 $F_t$ 比较，满足总分提升、各维度下降不超过 $\epsilon_d$、严重失败任务数不增加才被接受。改进器只收到选择决策和相对表现摘要，看不到评估任务、生成视频或逐任务分数。
6. **步骤 6：双继承与部署**：程序继承：$a_t=1$ 时 $F_{t+1}=C_t$，否则 $F_{t+1}=F_t$。知识继承：每轮以新会话开始，可访问累积知识 $K_t=(E_t,H_t,A_t)$——实验记录、假设集（含状态、支持证据和样本量）、分析工具；即使候选被拒或未提交，新证据、修订后的假设和验证过的工具也并入 $K_{t+1}$。进化结束后只部署最终现任程序 $F^{\star}$，推理时不需要 $M$、$J$ 或 $K_t$。

**公式**

```text
$(s,h)=F_{\mathrm{code}}(x;R),\quad v=R(s),\quad r=F_{\mathrm{video}}(x,s,v,h),\quad y\sim G(\cdot\mid r)$
```

**白话：**白话解释：$F_{\mathrm{code}}$ 根据任务 $x$ 和渲染器 $R$ 写出 3D 场景程序 $s$ 和场景笔记 $h$；渲染器把 $s$ 渲染成代理视频 $v$；$F_{\mathrm{video}}$ 结合任务、场景程序、代理视频和笔记构造生成请求 $r=(u,\mathcal{I}',\tilde{v},T,\rho)$；视频基础模型 $G$ 根据 $r$ 采样出最终视频 $y$。其中 $\tilde{v}\in\{v,\varnothing\}$ 表示是否把代理视频放进请求。

**公式**

```text
$r'_{\Omega}=\phi(r_{\Omega}),\quad r'_{\bar{\Omega}}=r_{\bar{\Omega}},\quad y'\sim G(\cdot\mid r')$
```

**白话：**白话解释：这是单因素干预公式。$\Omega$ 是选中的字段子集，$\phi$ 是对这些字段施加的变换（例如把代理视频去饱和），$\bar{\Omega}$ 是其余字段，保持不变。这样 $y$ 与 $y'$ 的差异就更容易归因到被改动的那个条件输入上。

**公式**

```text
$D(F)=\sum_{d\in\mathcal{D}}w_d Q_d(F),\quad w_d\geq 0,\quad\sum_{d\in\mathcal{D}}w_d=1$
```

**白话：**白话解释：$Q_d(F)$ 是程序 $F$ 在评估集上维度 $d$ 的平均分，$w_d$ 是预设权重，$D(F)$ 是加权总分。论文中 TC 占 50%（其中逐条要求遵循占 70%、物理合理性占 30%），MF 和 AR 各占 20%，VQ 占 10%。

> **贯穿例子：接力赛交接棒**
>
> 任务：生成一段接力赛交接棒视频。初始程序 $F_0$ 渲染的代理视频里，跑者服装与参考图匹配，但接棒者的马尾保留了简化代理的块状外观。改进器 $M$ 对比代理与生成视频后提出假设：彩色代理鼓励视频模型过跟随其外观。于是 $M$ 做单因素干预：只把代理视频去饱和，其余条件输入不变，比较 $y$ 与 $y'$，看去饱和是否缓解过跟随同时保留运动轨迹和交接时序。但去饱和也删除了区分两名跑者的颜色线索；如果生成指令仍用球衣颜色识别跑者，视频模型可能难以把每个跑者对应到正确的参考图。因此 $M$ 做跨阶段协同修订：给 $F_{\mathrm{code}}$ 增加一个选择性降低占位材质饱和度的渲染工具，并在场景笔记 $h$ 中记录每名跑者的起始位置、运动方向和对应参考图；$F_{\mathrm{video}}$ 则改为用位置和运动方向区分跑者，并各自关联外观参考。最后从原始任务输入端到端重跑，与父程序做配对比较。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：两个视频骨干 MiniMax H3 和 Seedance 2.5，各自独立进行七轮程序进化；生产智能体分别用 GPT-6.2 Sol 和 GPT-6 Astra，改进器 $M$ 默认用 Claude Opus 5.5；场景用 Three.js 构建，最终视频 720p。初始程序 $F_0$ 只提供必要工具和简短通用指令，不包含手工设计的生产先验。每轮从开发集采样 8 个任务，允许 $M$ 最多调用视频模型 24 次；程序选择时每个评估维度和 $\mathrm{TC}_{\mathrm{items}}$ 的最大允许下降为 3 分。评判器 $J$ 用 Gemini 4 Argon。CVRSI-Bench 共 122 个任务、1,653 条控制要求（平均每任务 13.5 条），划分为 92 个开发任务和 30 个评估任务。

*表 1（节选）：CVRSI-Bench 上不同视频骨干的主结果*

| 骨干 | 方法 | TC | MF | AR | VQ | Overall | LLM Cost ($) | #Video Gens |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MiniMax H3 | Proxy-free (MiniMax H3) | 70.6 | 61.8 | 65.0 | 64.7 | 67.1 | 0.0 | 1.0 |
| MiniMax H3 | VideoCoCo | 84.4 | 61.1 | 58.6 | 65.3 | 72.7 | 0.6 | 1.0 |
| MiniMax H3 | Code Video Model | 84.7 | 56.7 | 42.1 | 65.6 | 68.6 | 4.9 | 1.0 |
| MiniMax H3 | Coda-DaVinci | 87.3 | 63.9 | 65.0 | 67.8 | 76.2 | 34.7 | 6.0 |
| MiniMax H3 | Reelvolve-$F_0$ | 87.5 | 60.1 | 46.4 | 65.7 | 71.7 | 0.7 | 1.0 |
| MiniMax H3 | Reelvolve-$F^{\star}$ | 88.1 | 62.9 | 66.4 | 68.6 | 76.8 | 1.4 | 1.0 |
| Seedance 2.5 | Proxy-free (Seedance 2.5) | 76.3 | 64.2 | 69.8 | 68.1 | 71.7 | 0.0 | 1.0 |
| Seedance 2.5 | VideoCoCo | 86.4 | 60.8 | 65.3 | 66.7 | 75.1 | 2.8 | 1.0 |
| Seedance 2.5 | Code Video Model | 86.6 | 60.3 | 50.6 | 66.7 | 72.2 | 4.9 | 1.0 |
| Seedance 2.5 | Coda-DaVinci | 88.8 | 66.1 | 71.9 | 69.2 | 78.9 | 52.6 | 3.8 |
| Seedance 2.5 | Reelvolve-$F_0$ | 89.0 | 63.1 | 62.9 | 68.9 | 76.6 | 2.1 | 1.0 |
| Seedance 2.5 | Reelvolve-$F^{\star}$ | 93.3 | 66.4 | 70.8 | 70.8 | 81.2 | 5.9 | 1.0 |

> **读数字前先看条件**
>
> 这些数字是在特定条件下得到的：两个视频骨干、特定生产智能体 LLM、Three.js 渲染环境、720p 分辨率、Gemini 4 Argon 作为评判器、30 个评估任务。LLM Cost 和 #Video Gens 只统计推理时每任务的平均值，不含离线进化开销和外部评估开销。$F_0$ 与 $F^{\star}$ 在同一设置内比较，生产智能体 LLM 和视频骨干固定。

数字解读：Reelvolve 在两个骨干上都取得最高总分，并在 TC 和 VQ 上超过所有基线。摘要报告 $F^{\star}$ 的总分比初始智能体高 7.1%（MiniMax H3）和 6.0%（Seedance 2.5）。更值得注意的是 $F_0$ 到 $F^{\star}$ 的变化模式：以 MiniMax H3 为例，$F_0$ 相对直接生成把 TC 从 70.6 提到 87.5，但 AR 从 65.0 掉到 46.4，这正是过跟随的典型表现；进化后 $F^{\star}$ 把 TC 进一步提到 88.1，并把 AR 恢复到 66.4，超过直接生成基线。在两个骨干上，$F^{\star}$ 在四个维度上都优于 $F_0$ 和直接生成。与最强基线 Coda-DaVinci 相比，$F^{\star}$ 在 MiniMax H3 上总分 76.8 对 76.2，在 Seedance 2.5 上 81.2 对 78.9；但 Coda-DaVinci 在推理时做任务内精修，每任务平均生成 6.0 和 3.8 个视频，而 $F^{\star}$ 每任务只生成 1 个视频，LLM 调用成本分别降低 96.0% 和 88.8%。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“Reelvolve 在两个骨干上取得最高总分并超过所有基线”；S2 支持“$F_0$ 提升 TC 但 AR 大幅下降，$F^{\star}$ 恢复 AR 并超过直接生成”；S3 支持“$F^{\star}$ 每任务只需一次视频生成，LLM 成本相对 Coda-DaVinci 大幅降低”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **进化动态（七轮程序修订与知识继承）** ｜ 状态：已报告
  - 设置：MiniMax H3，七轮进化，跟踪每轮修订、性能变化和知识积累（表 2、图 5）
  - 结果：现任程序被更新五次，总分从 71.7 升到 76.8；R3 未提交候选、R5 候选被拒，但两轮都贡献了新假设和实验证据并被后续轮次继承；接受修订的累计变化为 $\Delta\mathrm{TC}=+0.55$、$\Delta\mathrm{MF}=+2.78$、$\Delta\mathrm{AR}=+19.98$、$\Delta\mathrm{VQ}=+2.91$、$\Delta\mathrm{Overall}=+5.12$
  - 判断：递归进化确实逐步提升生产能力和总分；即使候选未被接受，知识继承仍能让后续轮次受益
- **跨阶段协同进化（$F_{\mathrm{code}}$ 与 $F_{\mathrm{video}}$ 的四种组合）** ｜ 状态：已报告
  - 设置：MiniMax H3，用 $F_0$ 和 $F^{\star}$ 的 $F_{\mathrm{code}}$、$F_{\mathrm{video}}$ 组成四种组合（表 3）
  - 结果：只替换场景构建模块时 AR 升 19.2 分但 TC 降 0.6 分；初始 $F_{\mathrm{code}}$ 配进化 $F_{\mathrm{video}}$ 总分降 1.5 分；进化 $F_{\mathrm{code}}$ 配进化 $F_{\mathrm{video}}$ 总分升 1.4 分并在四个维度上最高
  - 判断：进化策略的有效性依赖与其他阶段的兼容性，孤立优化单个阶段可能适得其反，支持跨阶段联合进化
- **跨 LLM 可迁移性** ｜ 状态：已报告
  - 设置：MiniMax H3 固定，把生产智能体 LLM 从 GPT-6.2 Sol 换成 Claude Opus 5.5 或 DeepSeek V4.1 Flash (1214)，不做进一步进化（表 4）
  - 结果：$F^{\star}$ 总分始终高于 $F_0$：Opus 增益 3.1 分，DeepSeek 增益 7.0 分；AR 分别提升 19.4 和 20.1 分，与 GPT-6.2 Sol 的 20.0 分接近；但 Opus 的 TC 下降 3.2 分
  - 判断：进化出的生产策略以可执行程序形式编码，能被不同 LLM 直接受益；但时空控制维度的变化因 LLM 而异
- **首轮进化案例研究（雪地救援任务）** ｜ 状态：已报告
  - 设置：MiniMax H3，回放 8 个开发任务的生成请求，只把代理视频改为灰度（图 6）
  - 结果：AR 在 5 个任务上提升、2 个不变、1 个需要 2D 平面色彩动画的任务下降；据此 $M$ 联合修订两个阶段：$F_{\mathrm{code}}$ 引入风格相关的渲染策略、灰度黏土渲染工具、自动饱和度检查和条件色彩校正；$F_{\mathrm{video}}$ 明确分配不同条件输入的控制职责
  - 判断：代理中颜色线索的价值取决于目标视觉风格；单轮实验即可把发现转化为可复用的跨阶段生产策略
- **改进器模型选择对探索轨迹的影响** ｜ 状态：材料缺失
  - 设置：论文第 6 节提到在不同改进器模型上的探索经验，但未给出系统消融实验
  - 结果：材料只描述观察：当生成视频保留代理粗糙纹理时，GPT-6.2 Sol 倾向丰富 3D 细节和材质真实感，Claude Opus 5.5 倾向剥离颜色和表面线索
  - 判断：不同改进器有不同先验偏好，需要设计鼓励对立假设和反证的探索机制；但材料没有提供量化消融
- **各修订层级（指令/工具/工作流）的独立贡献消融** ｜ 状态：未报告
  - 设置：论文描述了分层程序进化空间，但材料中没有按层级拆分贡献的消融实验
  - 结果：材料未报告
  - 判断：无法从现有材料判断哪一层级贡献最大
- **评判器维度或权重的敏感性分析** ｜ 状态：未报告
  - 设置：论文固定了 TC/MF/AR/VQ 的权重和 $\epsilon_d=3$ 的选择阈值，但材料中没有权重或阈值敏感性实验
  - 结果：材料未报告
  - 判断：无法从现有材料判断结果对评判器权重和选择阈值的敏感程度

分析：消融中最有说服力的是跨阶段协同进化实验。表 3 显示，只替换 $F_{\mathrm{code}}$ 能把 AR 拉高 19.2 分，但 TC 反而降 0.6 分；而把进化的 $F_{\mathrm{video}}$ 配到初始 $F_{\mathrm{code}}$ 上，总分不升反降 1.5 分。同一个 $F_{\mathrm{video}}$ 改动，在初始 $F_{\mathrm{code}}$ 下是负收益，在进化 $F_{\mathrm{code}}$ 下是正收益（+1.4 分），这个符号反转直接说明阶段间存在兼容性依赖，孤立优化会误判。进化动态方面，表 2 的累计变化显示 AR 的增益（+19.98）远大于其他维度，这与 $F_0$ 的主要短板是过跟随（AR 只有 46.4）一致；而 R5“把代理播放速度加快 12%”被拒绝（总分 -1.27），说明并非所有看似合理的修订都能通过跨任务选择。跨 LLM 迁移实验显示 AR 增益稳定在 19.4–20.1 分，但 TC 变化在 -3.2 到 +3.0 之间波动，提示“外观去过跟随”的策略迁移性较强，而“时空控制”策略对生产智能体 LLM 更敏感。

**论文自述局限**

- 论文第 6 节指出，实验是在给定渲染环境和视频基础模型下进化生产策略；随着底层 LLM 和视频生成器进步，为单一骨干学到的具体生产策略可能随之改变，更持久的是外层自我改进框架的设计。
- 论文第 6 节指出，在自动指标层面实现真正全面的覆盖极其困难甚至不可能，持续开发更准确、覆盖更广、更符合人类偏好的评判器仍是长期研究方向。
- 论文第 6 节指出，视频合成方差往往与单轮改进幅度相当，过于严格或过于宽松的接受规则都可能扭曲进化轨迹。
- 论文第 6 节指出，不同改进器模型有不同先验偏好，若让智能体跟随自身默认倾向，可能过早收敛到单一轨迹。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- Reelvolve 是首个探索代码-视频智能体全生产工作流跨阶段协同进化的框架，把跨任务共享的生产策略表示为可进化程序。
- 通过基于轨迹回放的自主实验机制和分层程序进化空间，智能体可根据实验证据选择修订粒度，联合改进场景构建和视频条件化。
- 程序与知识的双继承能同时保留经验证的生产能力和探索中获得的洞见，即使候选被拒或未提交。
- 在 CVRSI-Bench 上，Reelvolve 在两个视频骨干下都提升了时空控制和视频质量，总分超过初始智能体 7.1%（MiniMax H3）和 6.0%（Seedance 2.5），且基础模型参数固定。
- 进化后的 $F^{\star}$ 每任务只需一次视频生成，相对 Coda-DaVinci 的 LLM 调用成本分别降低 96.0% 和 88.8%。
- 进化出的生产策略可迁移到不同生产智能体 LLM，总分增益分别为 3.1 分（Opus）和 7.0 分（DeepSeek）。

**结论成立的条件**

- 实验限定在 MiniMax H3 和 Seedance 2.5 两个视频骨干、Three.js 渲染环境、720p 分辨率。
- 生产智能体 LLM 为 GPT-6.2 Sol 或 GPT-6 Astra，改进器默认 Claude Opus 5.5，评判器为 Gemini 4 Argon。
- 评估在 CVRSI-Bench 的 30 个评估任务上进行，开发集 92 个任务用于实验和修订。
- 程序选择要求总分提升、各维度下降不超过 3 分、严重失败任务数不增加。
- 所有基础模型参数在进化过程中保持固定；LLM Cost 和 #Video Gens 只统计推理时每任务平均值，不含离线进化开销。

**仍不确定或未覆盖的部分**

- 材料没有提供各修订层级（行为指令、工具与代码库、工作流）的独立贡献消融。
- 材料没有提供评判器维度权重或选择阈值 $\epsilon_d$ 的敏感性分析。
- 材料没有提供改进器模型选择对进化轨迹影响的量化消融，只有第 6 节的定性观察。
- 材料没有报告离线进化的总成本（视频生成调用和 LLM 调用）与推理时节省之间的完整权衡。
- 材料没有报告在更多视频骨干、更多任务类型或更长进化轮次下的表现。
- 材料没有报告进化后策略在训练分布之外任务上的泛化边界。

> **带走一句话**
>
> Reelvolve 的核心不是手工设计“代码该控制什么”，而是把生产程序本身变成可实验、可进化的对象，让代码与视频模型之间的控制权划分通过受控实验和跨任务选择逐步演化——但这一结论目前只在两个视频骨干、特定评判器和 30 个评估任务的条件下得到验证。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.2 主结果第 1 段 — “Reelvolve achieves the highest overall score with both MiniMax H3 and Seedance 2.5, outperforming all baselines in Task and Control Compliance (TC) and Visual Quality (VQ).” 支持：Reelvolve 在两个骨干上取得最高总分，并在 TC 和 VQ 上超过所有基线
- **[S2]** §5.2 主结果第 2 段 — “With MiniMax H3, for example, $F_{0}$ increases TC from 70.6 to 87.5, while AR drops from 65.0 to 46.4.” 支持：$F_0$ 提升 TC 但 AR 大幅下降，体现过跟随；$F^{\star}$ 随后恢复 AR
- **[S3]** §5.2 主结果第 3 段 — “With MiniMax H3 and Seedance 2.5, Coda-DaVinci generates an average of 6.0 and 3.8 videos per task, respectively, whereas $F^{\star}$ requires only a single video generation per task in both settings.” 支持：$F^{\star}$ 每任务只需一次视频生成，而 Coda-DaVinci 需要多次
- **[S4]** 摘要 — “Its overall score exceeds that of the initial agent by 7.1% with MiniMax H3 and 6.0% with Seedance 2.5.” 支持：摘要报告的总分相对初始智能体的提升幅度
- **[S5]** §5.3 进化动态第 1 段 — “Reelvolve updated its incumbent program five times, raising its overall score from 71.7 to 76.8.” 支持：七轮进化中现任程序被更新五次，总分从 71.7 升到 76.8
- **[S6]** §5.3 跨阶段协同进化第 1 段 — “With the initial $F_{\mathrm{code}}$ , switching to the evolved $F_{\mathrm{video}}$ lowers the overall score by 1.5 points. With the evolved $F_{\mathrm{code}}$ , the same change raises the overall score by 1.4 points” 支持：同一 $F_{\mathrm{video}}$ 改动在不同 $F_{\mathrm{code}}$ 下符号反转，说明阶段间兼容性依赖
- **[S7]** §5.3 跨 LLM 可迁移性第 1 段 — “$F^{\star}$ consistently outperforms $F_{0}$ in overall score, with gains of 3.1 points for Opus and 7.0 points for DeepSeek.” 支持：进化策略可迁移到不同生产智能体 LLM
- **[S8]** §5.3 案例研究第 1 段 — “AR improved on five tasks, remained unchanged on two, and declined on a task requiring 2D animation with flat colors.” 支持：代理颜色线索的价值取决于目标视觉风格
- **[S9]** §3.2 自主实验第 3 段 — “To account for the stochasticity of video generation, $M$ may repeat the experiment or test the same hypothesis on other development tasks.” 支持：受控实验通过重复或跨任务测试应对生成随机性
- **[S10]** §3.5 推理第 1 段 — “The evolved production program can be directly deployed without the improver $M$ , the judge $J$ , or access to the accumulated knowledge $K_{t}$.” 支持：部署时只需最终现任程序，不需要改进器、评判器或知识库
- **[S11]** §5.1 实现细节第 1 段 — “For program selection, we set the maximum allowable drop to 3 points for each evaluation dimension and $\mathrm{TC}_{\mathrm{items}}$ .” 支持：程序选择时每个评估维度和 $\mathrm{TC}_{\mathrm{items}}$ 的最大允许下降为 3 分
- **[S12]** §4 任务构建第 1 段 — “The benchmark contains 1,653 control requirements in total, with an average of 13.5 per task.” 支持：CVRSI-Bench 共 1,653 条控制要求，平均每任务 13.5 条
- **[S13]** §6 设计原则 (3) 第 1 段 — “some models (such as GPT-6.2 Sol) tended to enrich 3D detail and material realism, whereas others (such as Claude Opus 5.5) favored stripping away color and surface cues.” 支持：不同改进器模型有不同先验偏好，需要鼓励对立假设的探索机制
- **[S14]** §6 设计原则 (4) 第 1 段 — “Although truly comprehensive coverage at the level of automated metrics is extremely difficult, if not impossible, to achieve, continually developing judges that are more accurate, broader in coverage, and better aligned with human preferences remains an essential long-term research direction for self-evolving code-video agents.” 支持：论文自述局限：自动指标全面覆盖极难，评判器仍需长期改进
- **[S15]** §6 设计原则 (1) 第 1 段 — “Evolving scene construction or video conditioning in isolation therefore oversimplifies the underlying problem: it misses improvements that require coordinated multi-stage changes and risks breaking cross-stage compatibility even when a single component appears to improve locally.” 支持：孤立优化单个阶段会遗漏需要跨阶段协同的改进，并可能破坏兼容性
- **[S16]** §5.3 跨阶段协同进化第 1 段 — “replacing only the scene construction module raises AR by 19.2 points but lowers TC by 0.6 points.” 支持：只替换场景构建模块时 AR 大幅提升但 TC 下降
- **[S17]** §5.2 主结果第 3 段 — “Compared with Coda-DaVinci, $F^{\star}$ reduces the average cost of LLM calls per task by 96.0% and 88.8%, respectively.” 支持：$F^{\star}$ 相对 Coda-DaVinci 的 LLM 调用成本降幅
- **[S18]** §5.1 实现细节第 1 段 — “In each round, we sample eight tasks from the development set and allow the improver $M$ to make up to 24 calls to the video model during autonomous experimentation.” 支持：每轮采样 8 个开发任务，允许改进器最多 24 次视频模型调用
- **[S19]** §5.1 评估指标第 1 段 — “Task and Control Compliance (TC) accounts for 50% of the overall score and combines adherence to individual task requirements (70%) with physical plausibility (30%).” 支持：TC 占总分 50%，其中逐条要求遵循占 70%、物理合理性占 30%
- **[S20]** §5.3 进化动态第 1 段 — “Notably, although no candidate was submitted in R3 and the candidate in R5 was rejected, both rounds contributed new hypotheses and experimental evidence that were inherited by subsequent rounds.” 支持：即使候选未提交或被拒，知识继承仍让后续轮次受益

**论文自述局限**

- 论文第 6 节指出，实验是在给定渲染环境和视频基础模型下进化生产策略；随着底层 LLM 和视频生成器进步，为单一骨干学到的具体生产策略可能随之改变，更持久的是外层自我改进框架的设计。
- 论文第 6 节指出，在自动指标层面实现真正全面的覆盖极其困难甚至不可能，持续开发更准确、覆盖更广、更符合人类偏好的评判器仍是长期研究方向。
- 论文第 6 节指出，视频合成方差往往与单轮改进幅度相当，过于严格或过于宽松的接受规则都可能扭曲进化轨迹。
- 论文第 6 节指出，不同改进器模型有不同先验偏好，若让智能体跟随自身默认倾向，可能过早收敛到单一轨迹。

**建议后续验证**

- 在更多视频骨干（如 Wan、Seedance 2.0 等）和更多渲染环境下复现七轮进化，检验策略迁移性和结论稳健性。
- 补充按修订层级（行为指令、工具与代码库、工作流）拆分的消融实验，量化各层级的独立贡献。
- 对评判器维度权重和选择阈值 $\epsilon_d$ 做敏感性分析，检验总分提升是否依赖特定权重设定。
- 报告离线进化的总成本（视频生成调用次数和 LLM 调用费用），与推理时节省做完整权衡分析。
- 在训练分布之外的任务类型和更长进化轮次下测试，明确进化策略的泛化边界和收敛行为。
- 系统比较不同改进器模型（如 GPT-6.2 Sol 与 Claude Opus 5.5）对进化轨迹和最终策略的影响，验证对立假设探索机制的必要性。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45391/fig-01.png)

*图 1：Figure 2 : Overview of the proposed Reelvolve. Top: At each round, the improver $M$ leverages video feedback from the judge $J$ and accumulated knowledge $K_{t}$ to revise the production program $F_{t}$ . Cross-task selection determines whether the candidate $C_{t}$ replaces the incumbent, while knowledge accumulated during exploration is inherited regardless of the selection outcome. Bottom: The improver autonomously conducts controlled experiments and uses the resulting evidence to choose the granularity of program revisions across instructions, tools, and workflows. ｜ 出处：https://arxiv.org/html/2612.45391v1/Reelvolve-framework-v4.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45391/fig-02.png)

*图 2：Figure 3 : Qualitative comparison on CVRSI-Bench. We compare proxy-free generation with the initial ( $F_{0}$ ) and evolved ( $F^{\star}$ ) production programs at matched timestamps. The timelines indicate the intended events and camera views. Red dashed boxes highlight violations of task requirements or visual artifacts inherited from the proxy videos. Through recursive evolution, Reelvolve better realizes visual details while maintaining precise spatiotemporal control. ｜ 出处：https://arxiv.org/html/2612.45391v1/qualitative-comp-v2.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45391/fig-03.png)

*图 3：Figure 4 : Evolution of proxy and final videos on a hedge maze task. Across rounds, Reelvolve progressively delegates appearance details to the video model while refining explicit control over camera framing, subject motion, and physical interactions. Each pair of rows shows time-aligned frames from the proxy and final videos. Red dashed boxes highlight representative generation errors. ｜ 出处：https://arxiv.org/html/2612.45391v1/Reelvolve-Evo-Maze.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45391/fig-04.png)

*图 4：Figure 6 : Cross-stage co-evolution in the first round with MiniMax H3. (a) Desaturating the proxy has opposite effects on AR in two development tasks. (b) Green plus signs mark new behavioral instructions in both stages. $M$ also adds rendering tools and a saturation check to $F_{\mathrm{code}}$ . (c) In the snow rescue, the newly rendered gray proxy passes the check, bypassing the dashed correction branch. (d) The revised program earns a higher overall score than $F_{0}$ across the evaluation tasks. ｜ 出处：https://arxiv.org/html/2612.45391v1/Reelvolve-R1-Case-Study.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
