# ESD: Beyond Data and Model Scaling for Embodied Self-Driving

> 单篇精读 · SINGLE

**核心主张：**固定数据与在线预算下，用空间、时序、梯度三层监督提升端到端驾驶规划。

- 作者：Zixiang Ren、Dongxin Fu、Zhengzhi Yu、Xiaolei Chen、Haifeng Shi、Xucheng Guo、Jinhao Chai、Runxi Zhang、Yongbin Huang、Wenlong Liao、Hui Xue
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.RO
- 方向：WAM
- 任务：WAM · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48132v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

端到端自动驾驶把感知、预测、规划压进一个可微网络，直接从环境观测和导航意图输出未来轨迹。过去几年，这条路线的主要扩展方式是两条：扩大真实驾驶数据规模，或者扩大在线模型容量（多模态预训练、世界模型预训练等）。论文开篇就指出，这两条路都受现实约束：生产部署运行在固定的感知接口和严格的在线时延上限之下，数据采集和标注也有成本。

论文提出一个正交问题：在不增加数据集规模、不增加在线模型容量的前提下，能否从每一条已记录的观测里榨出更密集的、与决策相关的监督信号？作者把这一方向定义为“监督效率”（supervision efficiency），并给出一个可操作的表述：在固定记录库存、不变运行时输入接口、恒定在线推理预算下，通过把额外监督和计算集中到离线阶段来最大化规划能力。

为什么值得读：论文没有提出新的感知骨干或更大的规划器，而是在一个 64-token 场景瓶颈的紧凑 BEV-to-trajectory 规划器上，把三处“监督不足”分别用空间查询分配、训练期残差世界模型、后训练梯度协调来补。它给出的结果是在同一份 7.31M 帧语料、同一 64-token 在线预算下，五秒位移误差下降 21.85%/23.47%，无碰撞率提升 5.62 个百分点（至 96.74%），在线参数 10.21M、单张 A100 上 FP32 时延 18.23 ms。对关心“不扩数据不扩模型还能怎么涨点”的读者，这是一篇把改动点、代价和边界都交代得比较清楚的工程型论文。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

论文属于端到端自动驾驶规划这条线，具体是 BEV-to-trajectory 的紧凑规划器：输入是自车对齐的语义鸟瞰图（BEV）历史、路线导航先验和自车运动状态，输出是未来 5 秒的自车轨迹。它不训练感知检测头作为在线输出，也不做在线世界模型 rollout；所有额外监督都发生在离线训练阶段。

*任务设定：输入、输出与成功标准（均来自材料）*

| 项目 | 材料中的设定 |
| --- | --- |
| 输入 | 4 帧自车对齐语义 BEV 观测 $\mathcal{B}_{t}=\{B_{\tau}\}_{\tau\in\mathcal{H}_{t}},\qquad\|\mathcal{H}_{t}\|=4,$；路线导航先验 $r_{t}$；当前自车速度与加速度 $s_{t}=(v_{0},a_{0})\in\mathbb{R}^{2}\times\mathbb{R}^{2}$ |
| 输出 | 在 5 秒时域上以 0.2 秒间隔预测 $T=25$ 个自车坐标系位置 $\hat{P}_{t}=\{\hat{p}_{k}\}_{k=1}^{T}\in\mathbb{R}^{T\times 2}$，x 向前、y 向左 |
| 在线瓶颈 | 多尺度时空 BEV 特征压缩为 64 个宽度 $D=256$ 的场景 token；默认 32G+32N 分为 32 个全局查询和 32 个导航条件查询 |
| 成功标准 | 轨迹精度：$\text{ADE}_{3}$、$\text{ADE}_{5}$、$\text{FDE}_{3}$、$\text{FDE}_{5}$（米）；安全与合规：动态/静态/联合无碰撞率（Dyn. NC、Stat. NC、Total NC）、可行驶区域合规率（DAC）、碰撞时间安全（TTC）、归一化自车进度（EP），均为百分比 |
| 评估集 | clip-disjoint 的 7,510 帧验证基准（1,935 个 clip），训练集 7,311,223 帧（402,703 个 clip） |

任务的成功标准是双轴的：既要比轨迹位移误差小，也要比无碰撞率高。论文在实验设置里明确说，因为轨迹精度和障碍物间隙紧密耦合，所有比较都同时报告多时域位移误差和分解后的无碰撞率。这一点很重要：只看 ADE/FDE 会漏掉“轨迹更贴专家但更贴障碍物”的情况，只看 NC 会漏掉“为了避障把轨迹拉偏”的情况。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

论文把现有做法的缺口归结为“标准轨迹模仿下，每条记录场景主要由一条已执行的自车轨迹监督”，于是三类信息被浪费：空间上下文（BEV 画布上的交互几何）、短时域交通动态（周围车辆、行人未来半秒怎么动）、多目标行为约束（运动学、安全、舒适）。这三类信息不是数据里没有，而是监督信号没有把它们显式地压进规划器的紧凑瓶颈里。

**既有路线及其局限（按材料归纳）**

- 数据扩展路线：扩大真实驾驶语料（如 Pseudo-Simulation、Data Scaling Laws 等工作）。局限：受采集与标注成本约束，且论文的设定是固定语料库存。
- 模型容量扩展路线：多模态或世界模型预训练（如 EMMA、S4-Driver 等）。局限：在线容量和时延预算受限，论文的设定是固定在线预算。
- 在线生成/评分世界模型（BEVWorld、World4Drive、WoTE、DriveVLA-W0 等）：推理时 rollout 未来场景状态来给候选轨迹打分。局限：带来显著运行时延，与严格车载时延预算冲突。
- 自监督潜空间/掩码世界模型（MIM4D、LAW、WA-JEPA 等）：训练时预测未来骨干特征或完整观测帧。局限：把容量花在重建静态背景布局上，不保证动态物体运动被压进规划器的紧凑瓶颈 token。
- 导航条件注入方式：只在规划头注入路线命令会稀释固定场景瓶颈里的走廊细节；把所有场景 token 全局条件化在导航上又会诱发路线先验的因果捷径（材料引用 LEAD 的观察）。
- 行为后训练：在模仿损失上直接加碰撞、运动学、路缘、舒适等辅助损失并用标准优化器（如 AdamW）线性求和。局限：排斥性安全梯度会把更新方向拉离专家示范，造成轨迹漂移；通用多任务优化器（GradNorm、MGDA、PCGrad、CAGrad、FAMO 等）把所有损失当对等目标，没有特权示范锚点或领域功能角色。

> **缺口一句话**
>
> 在固定语料和固定在线预算下，标准轨迹模仿只用了每条记录的一条自车轨迹做监督，空间、短时动态和多目标行为三类决策相关信号没有被显式压进紧凑场景瓶颈；而现有补法要么加在线计算（世界模型 rollout），要么把辅助梯度直接加进模仿梯度（造成漂移）。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“监督的提取方式”，而不是改数据量、在线模型容量或感知接口。理由有三层：第一，生产部署的约束是固定的感知接口和在线时延上限，扩在线容量直接撞约束；第二，数据采集和标注成本高，扩语料不是短期可控变量；第三，标准模仿的监督信号确实稀疏——每条记录只有一条自车轨迹，但同一帧 BEV 里还有大量未被监督的空间几何、动态演化和行为约束。因此，把额外监督和计算集中到离线阶段，是在约束内最直接的杠杆。

> **改动逻辑：三处瓶颈，三种离线补法**
>
> 空间瓶颈：64 个 token 如果全是路线无关的全局查询，注意力会摊薄在整张 BEV 画布上，走廊内的高分辨率几何被稀释；但如果把所有 token 都条件化在导航上，又会诱发路线先验捷径。ESD 把 64 个 token 切成 32 个全局查询 + 32 个走廊锚定导航查询，用单向 G→N 注意力让导航查询读全局状态、但导航信号不回灌全局。时序瓶颈：自车轨迹模仿对周围交通动态监督很弱，在线世界模型又加时延；ESD 用一个只在训练期存在的残差世界模型，让全局查询预测 +0.5 秒动态前景的残差，静态布局直接拷贝当前几何，推理时整个模块丢弃。梯度瓶颈：辅助安全/舒适损失直接线性求和会把轨迹拉离专家示范；DriveOptimizer 把目标分成 MAIN（模仿锚点）、BOOST（沿锚点方向放大步长）、CORRECT（在信任域内有限修正）和 BYPASS（正则项不投影），用锚点引导的梯度分解替代线性求和。

> **借力点、代价与适用边界**
>
> 借力点：三处改动都复用同一份 7.31M 帧语料和同一个 64-token 在线瓶颈，不新增推理分支；世界模型和 DriveOptimizer 都只在训练期生效。代价：训练期多了一个 0.62M 参数的残差世界模型（未裁剪检查点里仍占 GPU 显存，带来 +2.6 MiB 峰值显存偏移），以及后训练阶段需要额外的梯度探测与投影计算；32G+32N 相对 64G 增加 0.14M 在线参数（+1.34%）和 +0.26% 核心 MACs，未编译 eager 模式下 p50 时延从 15.06 ms 升到 18.23 ms。适用边界：论文的结论建立在固定语料、固定感知接口、64-token 瓶颈、单张 A100 FP32 评测这些条件上；材料没有报告跨数据集规模、跨感知接口或闭环仿真的结果，作者在结论里把“监督效率随数据规模的缩放律”和“把锚点引导梯度协调扩展到闭环仿真”列为未来工作。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

ESD 是一个紧凑的 BEV-to-trajectory 规划器，在线部分由多尺度时空 BEV 记忆、三层 Q-Former 场景瓶颈、导航条件读出和六层稠密轨迹解码器组成；离线部分叠加两个只在训练期使用的机制：残差世界模型和 DriveOptimizer 后训练。下面按“输入→在线编码→瓶颈→解码→离线监督”的顺序讲。

*方法输入与输出（材料 §3.1）*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 在线推理 | 4 帧自车对齐语义 BEV 观测 $\mathcal{B}_{t}$、路线导航先验 $r_{t}$、自车速度与加速度 $s_{t}=(v_{0},a_{0})$ | 5 秒时域、0.2 秒间隔的 25 个自车坐标系位置 $\hat{P}_{t}\in\mathbb{R}^{T\times 2}$ |
| 训练期世界模型 | 当前帧 stride-4 全场景特征 $F_{t}^{4}$、全局查询 $Z_{G}$、对齐的未来 BEV 栅格（仅作监督目标，不作输入） | 当前语义几何 $C_{t}$ 与 +0.5 秒动态前景预测 $\hat{C}_{t+\Delta}$ |
| 训练期后训练 | 同一 7.31M 帧语料上的模仿损失与运动学/安全/舒适辅助损失 | 经 DriveOptimizer 协调后的单次反向传播更新 |

**从输入到输出的操作步骤**

1. **步骤 1：多尺度 BEV 编码与有效性感知时序融合**：每帧语义 BEV 用紧凑 ConvNeXt V2 Nano 骨干的 stem 和早期阶段编码，两个独立 1×1 投影把 stride-4 和 stride-8 特征映射到统一宽度 D=256。粗粒度 stride-8 覆盖全 BEV 感知范围保留远处交通上下文，细粒度 stride-4 裁剪到自车近场 ROI 保留路缘和交互主体几何。每个尺度上用时间感知可变形注意力把 4 帧历史聚合到当前自车对齐网格，历史观测分成近期和较远时域两个子集，有效性感知掩码屏蔽缺失帧、越界 warp 和 padding，学习门控把两个子集残差合并，得到融合后的粗/细时空记忆 $(M_{t}^{c},M_{t}^{f})$。
2. **步骤 2：三层 Q-Former 压缩为 64 个场景 token，并做非对称全局-导航交互**：三层 Q-Former 把 $(M_{t}^{c},M_{t}^{f})$ 压成 64 个宽度 D=256 的场景 token，每层做 pre-norm 查询自注意力、空间交叉注意力和 FFN；前两层同时交叉注意粗粒度全场景和细粒度 ROI 记忆，最后一层只注意细粒度 ROI 记忆。默认 32G+32N 把 64 个 token 分成 32 个全局查询 $Z_{G}$ 和 32 个导航条件查询 $Z_{N}$。全局查询用学习种子、无空间锚点、无导航条件；导航查询锚定在路线上的 32 个度量走廊位置，每个锚点带局部切向量和左法向量，并用有向高斯 logit 偏置限制在走廊窗口 $(R_{\parallel},R_{\perp})$ 内读取空间记忆。每层 Q-Former 用非对称自注意力掩码：导航查询可以注意 $[Z_{G};Z_{N}]$，全局查询只能注意 $Z_{G}$，导航信号不进入全局前向路径。路线缺失（$r_{t}=\mathbf{0}$）时空间偏置和局部残差读取置零，查询退回无约束空间注意力。
3. **步骤 3：导航与速度条件化的稠密轨迹解码**：8 个学习规划查询种子 $Q_{0}\in\mathbb{R}^{8\times D}$ 按样本用路线导航先验 $r_{t}$ 和速度归一化自车速度 $v_{0}$ 条件化，经过六层稠密解码器（每层 pre-norm 交叉注意 64 个场景 token + FFN），直接投影成未来自车轨迹 $\hat{P}_{t}=\{\hat{p}_{k}\}_{k=1}^{T}\in\mathbb{R}^{T\times 2}$。在连续 $\Delta t=0.2$ 秒步长上评估离散速度、加速度和加加速度剖面，使 $\hat{P}_{t}$ 成为位置、运动学和几何间隙损失的共同可微祖先。
4. **步骤 4：训练期残差世界模型（仅训练）**：当前几何解码器 G 从全分辨率当前帧 stride-4 特征 $F_{t}^{4}$ 解出三个因子化 BEV 语义头：静态（路缘和车道线）、大目标（全画布车辆）、小目标（近场 ROI 内的骑行者和行人）。对两个动态分支（大目标、小目标），世界模型转移头先 detach 当前特征图和当前 logits，在分支网格上构造坐标感知空间 token，用三层读出从这些 token 交叉注意全局规划查询 $Z_{G}$，再经残差 FFN，输出动态前景 log-odds 的状态转移残差 $R_{b,c}$。静态布局直接从 detach 的当前预测拷贝，不消耗查询容量。未来 BEV 栅格只作离线监督目标，从不作为模型输入。
5. **步骤 5：DriveOptimizer 行为后训练（仅训练）**：在同一 7.31M 帧语料上微调已收敛检查点，把目标分成四类角色：MAIN 是模仿锚点（有效性掩码 Smooth L1 位置回归 + 示范加加速度对齐）；BOOST 是方向性强化集（速度一致性、加速度一致性、朝向与转向时机对齐、SAT 包围盒碰撞避免），只通过正投影缩放锚点梯度步长，不注入原始梯度；CORRECT 是有界修正集（时间加权路缘间隙、乘坐舒适），在每任务相对偏移预算 $r_{j}$ 和全局信任域上限 C 内做 minimax 方向修正；BYPASS 是全局查询 SIGReg 正则，绕过梯度投影保留标准梯度。探测空间从 Motion（早期，按样本对预测轨迹张量求梯度）逐步过渡到 Head（中间，对解码器输出参数）和 Full（最终，对全部可训练参数），最终用 detached 标量系数在单次反向传播中应用。

**公式**

```text
$Z_{G}=F_{G}(\mathcal{B}_{t}),\qquad Z_{N}=F_{N}(\mathcal{B}_{t},r_{t};F_{G}),\qquad\hat{P}_{t}=\Pi([Z_{G};Z_{N}],r_{t},s_{t}),$
```

**白话：**白话解释：全局查询 $Z_{G}$ 只由 BEV 观测 $\mathcal{B}_{t}$ 经编码器 $F_{G}$ 产生，与导航无关；导航查询 $Z_{N}$ 由 BEV 和路线先验 $r_{t}$ 经 $F_{N}$ 产生，并且单向读取 $F_{G}$ 的中间状态（分号表示单向依赖）；轨迹解码器 $\Pi$ 把拼接后的 $[Z_{G};Z_{N}]$ 连同路线先验和自车状态 $s_{t}$ 解码成轨迹 $\hat{P}_{t}$。关键点是导航信号只进 $Z_{N}$，不回灌 $Z_{G}$。

**公式**

```text
$\hat{C}_{t+\Delta,b,c}=\operatorname{sg}(C_{t,b,c})-\operatorname{sg}(C_{t,b,0})+R_{b,c}(Z_{G},\operatorname{sg}(F_{t}^{4})),\qquad c>0,$
```

**白话：**白话解释：未来 +Δ 时刻动态分支 b 的前景类别 c 的 logit，等于当前时刻该类别 logit 减去当前背景 logit（两项都 stop-gradient，作为锚点），再加上由全局查询 $Z_{G}$ 和 detach 的当前特征预测出的状态转移残差 $R_{b,c}$。因为锚点和特征都 detach，未来预测损失只更新残差读出和上游全局查询 $Z_{G}$，不更新当前几何锚点。

**公式**

```text
$\alpha_{i}=\frac{\langle g_{i},g_{m}\rangle}{\|g_{m}\|_{2}^{2}+\varepsilon},\qquad w_{m}=\min\!\left(W_{\max},\;1+\sum_{i\in\mathcal{T}_{\mathrm{boost}}}\omega_{i}\bigl[\alpha_{i}\bigr]_{+}\right),$
```

**白话：**白话解释：$g_{i}$ 是 BOOST 任务 i 的梯度，$g_{m}$ 是模仿锚点梯度。$\alpha_{i}$ 是 $g_{i}$ 在锚点方向上的正投影系数；只有正投影 $[\alpha_{i}]_{+}$ 才被计入，负投影被忽略（不把锚点拉偏）。$w_{m}$ 是锚点步长的放大系数，被 $W_{\max}$ 封顶，且不小于 1。BOOST 任务不注入原始梯度，只通过 $w_{m}$ 调节沿锚点方向的步长大小。

> **贯穿例子：一次右车道变换的规划帧**
>
> 假设当前帧 $t$ 的自车在一条多车道城市道路上准备向右变道，路线先验 $r_{t}$ 给出向右前方延伸的走廊，自车速度 $v_{0}$ 和加速度 $a_{0}$ 已知，4 帧 BEV 历史里右后方有一辆接近的车辆。在线部分：多尺度编码得到粗粒度全场景记忆和细粒度近场 ROI 记忆，时序融合把 4 帧历史对齐到当前网格；三层 Q-Former 压成 32 个全局查询（概括整张 BEV 的交通上下文，不含路线信息）和 32 个导航查询（锚定在路线走廊的 32 个位置上，用有向高斯偏置只读走廊窗口内的记忆，并通过单向 G→N 注意力读取全局状态）。8 个规划查询在路线和速度条件下经六层解码器输出 25 个未来位置点。训练期：残差世界模型从当前帧 stride-4 特征解出静态路缘、大目标车辆、小目标骑行者三个头，detach 后让全局查询 $Z_{G}$ 预测 +0.5 秒时右后方车辆和走廊内动态前景的 log-odds 残差，静态路缘直接拷贝当前预测；未来 BEV 栅格只作监督目标。后训练：DriveOptimizer 把位置回归和示范加加速度作为 MAIN 锚点，把速度/加速度一致性、朝向对齐和 SAT 碰撞避免作为 BOOST 只放大锚点步长，把路缘间隙和舒适作为 CORRECT 在信任域内有限修正，SIGReg 正则作为 BYPASS 不投影。推理时世界模型和 DriveOptimizer 都不存在，只剩在线编码器、64-token 瓶颈和解码器。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：所有模型在 clip-disjoint 的 7,510 帧验证基准上以 FP32 评测，使用相同的 4 帧语义 BEV 历史、路线导航先验和自车状态。表示阶段在 7.31M 帧语料上按 87.5% Action / 12.5% Other 采样混合训练四个变体：Baseline（64G）、ESD-Nav（32G+32N）、ESD-Fut（64G + 残差世界模型）、ESD-Rep（32G+32N + 残差世界模型）。行为后训练阶段，已收敛的 Baseline 和 ESD-Rep 检查点在同一 7.31M 帧语料和同一采样器上微调 50 个 epoch，匹配 BF16 混合精度和余弦学习率（$10^{-4}\to 10^{-5}$），分别用标准线性标量化（+ AdamW）或锚点引导梯度协调（+ DriveOptimizer）。

*表 1（材料 Table 1）：固定 64-token 在线场景瓶颈下的表示阶段比较，全部 7,510 帧验证集*

| 配置 | ADE3 (m) | ADE5 (m) | FDE3 (m) | FDE5 (m) | Dyn. NC (%) | Stat. NC (%) | Total NC (%) | DAC (%) | TTC (%) | EP (%) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Baseline (64G) | 0.46 | 1.06 | 1.19 | 2.73 | 94.15 | 96.92 | 91.12 | 98.48 | 82.94 | 95.77 |
| ESD-Nav (32G+32N) | 0.42 | 0.95 | 1.07 | 2.41 | 96.21 | 97.86 | 94.09 | 98.58 | 85.65 | 96.18 |
| ESD-Fut (64G) | 0.44 | 1.02 | 1.14 | 2.61 | 95.18 | 97.40 | 92.60 | 98.27 | 83.38 | 95.56 |
| ESD-Rep (32G+32N) | 0.41 | 0.92 | 1.04 | 2.33 | 97.31 | 97.96 | 95.27 | 98.43 | 87.35 | 96.44 |

*表 2（材料 Table 2）：行为后训练比较，Baseline 与 ESD-Rep 骨干，全部 7,510 帧验证集*

| 检查点 | ADE3 (m) | ADE5 (m) | FDE3 (m) | FDE5 (m) | Dyn. NC (%) | Stat. NC (%) | Total NC (%) | DAC (%) | TTC (%) | EP (%) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Baseline (64G) | 0.46 | 1.06 | 1.19 | 2.73 | 94.15 | 96.92 | 91.12 | 98.48 | 82.94 | 95.77 |
| Baseline + AdamW | 0.46 | 1.05 | 1.18 | 2.67 | 95.98 | 97.60 | 93.60 | 98.06 | 84.46 | 96.36 |
| Baseline + DriveOptimizer | 0.44 | 1.01 | 1.13 | 2.58 | 95.86 | 97.46 | 93.32 | 98.55 | 85.31 | 95.91 |
| ESD-Rep (32G+32N) | 0.41 | 0.92 | 1.04 | 2.33 | 97.31 | 97.96 | 95.27 | 98.43 | 87.35 | 96.44 |
| ESD-Rep + AdamW | 0.38 | 0.84 | 0.95 | 2.10 | 98.85 | 98.32 | 97.18 | 98.58 | 90.07 | 96.50 |
| ESD-Rep + DriveOptimizer | 0.38 | 0.83 | 0.94 | 2.09 | 98.71 | 98.03 | 96.74 | 98.64 | 89.15 | 96.25 |

数字解读：先看表示阶段（表 1）。ESD-Nav 把一半 token 分给走廊锚定导航查询后，ADE5/FDE5 从 1.06/2.73 m 降到 0.95/2.41 m（论文报告相对降幅 10.64%/11.63%），Total NC 从 91.12% 升到 94.09%（+2.97 pp），TTC 升 2.71 pp。ESD-Fut 在 64G 上只加训练期残差世界模型，ADE5/FDE5 降 4.33%/4.18%，Total NC 升 1.48 pp（其中 Dyn. NC 升 1.03 pp），在线网络不变。ESD-Rep 合并两者，相对 Baseline 降 ADE5/FDE5 13.53%/14.47%（到 0.92/2.33 m），Total NC 升 4.15 pp（到 95.27%），DAC 98.43% 对 98.48% 基本持平。再看后训练（表 2）：在 64G Baseline 上，AdamW 把 Total NC 从 91.12% 提到 93.60%（+2.48 pp），但 ADE3 不变（0.46 m），DAC 降 0.42 pp 到 98.06%，ADE5/FDE5 只降 1.39%/2.06%；DriveOptimizer 在 NC 接近 AdamW（差 0.12–0.28 pp）的同时把 ADE5/FDE5 降 5.22%/5.39%（到 1.01/2.58 m），DAC 回到 98.55%，TTC 85.31% 对 84.46%。在 ESD-Rep 上，两种优化器都把 Dyn. NC 推到 98.7% 以上、Stat. NC 推到 98.0% 以上；DriveOptimizer 拿到最低位移误差（ADE3 0.38、ADE5 0.83、FDE3 0.94、FDE5 2.09 m）和最高 DAC 98.64%，代价是 Total NC 比 AdamW 低 0.44 pp（96.74% 对 97.18%）。从 Baseline 到 ESD-Rep + DriveOptimizer 的总账是 ADE5/FDE5 降 21.85%/23.47%，Total NC 升 5.62 pp 到 96.74%。

> **读数字前先看条件**
>
> 这些数字是在同一份 7.31M 帧训练语料、同一 64-token 在线瓶颈、同一 7,510 帧 clip-disjoint 验证集、FP32 评测下得到的；表 1–4 的位移误差四舍五入到 0.01 m，正文里的相对百分比变化是用未四舍五入的 FP32（非 TF32）评测输出算的。验证集没有最小速度或路线完整性过滤，静止、低速起步和缺失导航先验（$r_{t}=\mathbf{0}$）的帧都保留。后训练是 50 个 epoch、BF16、余弦学习率 $10^{-4}\to 10^{-5}$。论文没有报告跨数据集规模、跨感知接口或闭环仿真的结果，所以“监督效率”的结论只在上述条件下成立。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“固定 64-token 瓶颈下 ESD-Rep 相对 Baseline 的位移误差与无碰撞率改善”；S2 支持“DriveOptimizer 在 64G Baseline 上相对 AdamW 的精度-安全权衡”；S3 支持“从 Baseline 到 ESD-Rep + DriveOptimizer 的总账数字”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **空间走廊选择性：ESD-Nav（32G+32N）对 Baseline（64G）** ｜ 状态：已报告
  - 设置：固定 64-token 瓶颈，把 64 个路线无关全局查询改为 32 全局 + 32 走廊锚定导航查询，单向 G→N 注意力，其余编码器和解码器不变
  - 结果：ADE5/FDE5 从 1.06/2.73 m 降到 0.95/2.41 m（相对降 10.64%/11.63%），Total NC 从 91.12% 升到 94.09%（+2.97 pp），TTC 升 2.71 pp
  - 判断：在总 token 容量不变的前提下，走廊锚定查询同时改善轨迹精度和障碍物间隙，说明同质全局瓶颈把注意力摊得太薄
- **训练期残差世界模型：ESD-Fut（64G）对 Baseline（64G）** ｜ 状态：已报告
  - 设置：在 64G 瓶颈上加训练期残差世界模型（Δ=0.5 s），在线网络不变
  - 结果：ADE5/FDE5 降 4.33%/4.18%，Total NC 升 1.48 pp（Dyn. NC 升 1.03 pp）
  - 判断：仅靠训练期监督就能把短时动态前瞻蒸馏进全局查询，不增加在线计算
- **空间-时序协同：ESD-Rep（32G+32N + 残差世界模型）对 Baseline** ｜ 状态：已报告
  - 设置：合并 32G+32N 瓶颈与从 $Z_G$ 读出的残差世界模型
  - 结果：ADE5/FDE5 降 13.53%/14.47%（到 0.92/2.33 m），Total NC 升 4.15 pp（到 95.27%），DAC 98.43% 对 98.48% 基本持平
  - 判断：两个机制互补：世界模型只从 $Z_G$ 读出，迫使 32 个路线无关全局 token 捕捉短时动态，再由 $Z_N$ 通过 G→N 注意力与走廊几何整合
- **行为后训练：DriveOptimizer 对 AdamW（64G Baseline 与 ESD-Rep 两个骨干）** ｜ 状态：已报告
  - 设置：同一 7.31M 帧语料、50 epoch、BF16、余弦学习率 $10^{-4}\to 10^{-5}$，分别用线性标量化 + AdamW 或锚点引导梯度协调 + DriveOptimizer
  - 结果：64G Baseline 上 DriveOptimizer 的 NC 与 AdamW 差 0.12–0.28 pp，但 ADE5/FDE5 降 5.22%/5.39%（AdamW 为 1.39%/2.06%），DAC 98.55% 对 98.06%；ESD-Rep 上 DriveOptimizer 位移误差最低（ADE5 0.83、FDE5 2.09 m）、DAC 最高 98.64%，但 Total NC 比 AdamW 低 0.44 pp（96.74% 对 97.18%）
  - 判断：DriveOptimizer 缓解了线性标量化下安全梯度拉偏模仿轨迹的问题，但在高安全区间存在精度-安全的小幅权衡
- **在线推理复杂度：残差世界模型与 32G+32N 的在线代价** ｜ 状态：已报告
  - 设置：表 5 在单张 A100-SXM4-80GB、batch size=1、FP32 下测量在线参数、核心 MACs、峰值显存和时延
  - 结果：残差世界模型增加 0 在线参数和 0 核心 MACs（64G 为 10.07M/11.81G，32G+32N 为 10.21M/11.84G）；32G+32N 相对 64G 增加 0.14M 在线参数（+1.34%）和 +0.26% 核心 MACs；ESD-Rep p50 时延 18.23 ms、峰值显存 276.9 MiB
  - 判断：世界模型零在线计算，32G+32N 的在线代价很小，整体在 10 Hz（100 ms）控制预算内
- **动作分层分析：表示阶段与后训练阶段在 10 个类别上的表现** ｜ 状态：已报告
  - 设置：表 3 和表 4 在 7,510 帧验证集上按 9 个交互 Action 类别加 Other 分层报告 ADE5/FDE5/NC
  - 结果：表示阶段 ESD-Nav 在 9 个交互类别中的 7 个提升 NC，但在纵向制动（Stopping 96.59%→96.38%，Lead-vehicle stopping 93.60%→92.12%）略有回退；ESD-Rep 修复这两个纵向案例（97.87% 和 96.55%）并在全部 9 个交互类别提升 NC；后训练阶段 Baseline + AdamW 在 10 个类别中的 7 个使 ADE5/FDE5 相对后训练前变差；DriveOptimizer 在 64G 上 10 个类别全部改善或持平位移误差，在 ESD-Rep 上 8/10 类别单独改善或持平、7/10 类别联合改善
  - 判断：空间查询和时序世界模型在不同机动类型上有分工：空间查询擅长横向和转向，世界模型补纵向制动；DriveOptimizer 缓解了多任务轨迹漂移，但类别级 NC 仍有依赖类别的权衡
- **SIGReg 分组瓶颈正则的单独消融** ｜ 状态：未报告
  - 设置：材料 §3.3 说明对规划器可见 token 组分别施加无参数分组 SIGReg，但未给出单独去掉该正则的对比实验
  - 结果：材料未报告单独消融结果
  - 判断：无法从现有材料判断该正则的独立贡献
- **世界模型前瞻时域 Δ 的敏感性分析** ｜ 状态：未报告
  - 设置：材料只在 Δ=0.5 s 实例化残差世界模型，未报告其他 Δ 值的对比
  - 结果：材料未报告 Δ 的消融或敏感性分析
  - 判断：无法判断 0.5 s 是否最优或结论对 Δ 的敏感程度
- **DriveOptimizer 各角色（BOOST/CORRECT/BYPASS）与探测空间（Motion/Head/Full）的逐项消融** ｜ 状态：未报告
  - 设置：材料描述了角色分解和渐进探测空间，但未给出逐项去掉或替换的消融表
  - 结果：材料未报告逐项消融
  - 判断：无法从现有材料分离各角色和探测空间的独立贡献
- **闭环仿真或实车闭环评测** ｜ 状态：未报告
  - 设置：材料所有定量结果来自 7,510 帧开环验证基准，定性图来自真实道路前视相机叠加
  - 结果：材料未报告闭环仿真或实车闭环指标
  - 判断：开环指标改善不能直接等同于闭环驾驶性能改善；作者在结论中把闭环仿真列为未来工作

分析：消融的主线是“同一 64-token 瓶颈下，三种监督各自补哪块短板”。空间查询（ESD-Nav）在横向和转向机动上收益最大，例如右车道变换 NC 从 87.93% 升到 92.65%，但在纵向制动上略有回退，说明静态空间特征不足以约束前车减速。残差世界模型（ESD-Fut）在 64G 上单独就带来 4.33%/4.18% 的位移误差下降和 1.48 pp 的 Total NC 提升，且零在线计算；与 32G+32N 合并后（ESD-Rep）修复了纵向制动案例，并在全部 9 个交互类别提升 NC。后训练阶段，线性标量化（AdamW）在 64G 上把 NC 提上去但让 7/10 类别的位移误差变差，DriveOptimizer 在 64G 上把 10 个类别的位移误差全部改善或持平，在 ESD-Rep 上以 0.44 pp Total NC 的代价换取最低位移误差和最高 DAC。需要强调：材料没有报告 SIGReg 单独消融、Δ 敏感性、DriveOptimizer 各角色逐项消融，也没有闭环结果，这些不能从现有材料下结论。

**论文自述局限（材料中明确写出的）**

- 结论中的未来工作：研究监督效率随数据集规模的缩放律（supervision-efficiency scaling laws across dataset sizes）。
- 结论中的未来工作：把锚点引导梯度协调扩展到闭环仿真（extend anchor-guided gradient coordination to closed-loop simulation）。
- 材料未明确列出其他自述局限；上述两条是结论段中唯一明确写出的后续方向，其余边界（固定语料、固定感知接口、64-token 瓶颈、单张 A100 FP32 评测）来自实验设置而非“局限”自述。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在固定 7.31M 帧语料、固定感知接口和 64-token 在线场景瓶颈下，ESD 通过空间（32G+32N 非对称查询）、时序（训练期残差世界模型）、梯度（DriveOptimizer）三层监督，相对同质 64-token Baseline 把 ADE5/FDE5 降低 21.85%/23.47%，Total NC 提升 5.62 pp 到 96.74%。
- 残差世界模型只在训练期存在，增加 0 在线参数和 0 核心 MACs；32G+32N 相对 64G 只增加 0.14M 在线参数（+1.34%）和 +0.26% 核心 MACs；ESD-Rep 在线 10.21M 参数、18.23 ms p50 FP32 时延（单张 A100）。
- DriveOptimizer 在 64G Baseline 上相对 AdamW 把 ADE5/FDE5 降幅从 1.39%/2.06% 提高到 5.22%/5.39%，同时 NC 接近 AdamW；在 ESD-Rep 上取得最低位移误差和最高 DAC，但 Total NC 比 AdamW 低 0.44 pp。
- 空间查询和时序世界模型在不同机动类型上有分工：空间查询擅长横向和转向，世界模型补纵向制动；DriveOptimizer 缓解了线性标量化下的多任务轨迹漂移。

**结论成立的条件**

- 训练语料固定为 7.31M 帧（402,703 个 clip），按 87.5% Action / 12.5% Other 采样；验证集是 clip-disjoint 的 7,510 帧（1,935 个 clip），无最小速度或路线完整性过滤。
- 在线场景瓶颈固定为 64 个 token、宽度 D=256；所有比较共享同一感知接口、多尺度时空记忆和六层稠密轨迹解码器。
- 后训练是 50 个 epoch、BF16 混合精度、余弦学习率 $10^{-4}\to 10^{-5}$，在同一训练语料上微调已收敛检查点。
- 时延和显存数字来自单张 A100-SXM4-80GB、batch size=1、FP32、未编译 eager 模式；表 1–4 位移误差四舍五入到 0.01 m，正文相对百分比用未四舍五入的 FP32 输出计算。
- 所有定量结果都是开环验证基准上的指标，不是闭环仿真或实车闭环指标。

**仍不确定或未覆盖的部分**

- 监督效率随数据集规模的缩放行为：作者列为未来工作，材料没有报告不同语料规模下的结果。
- 闭环仿真或实车闭环性能：材料没有报告，开环指标改善不能直接外推。
- SIGReg 分组瓶颈正则的单独贡献、世界模型前瞻时域 Δ 的敏感性、DriveOptimizer 各角色和探测空间的逐项消融：材料未报告。
- 跨感知接口、跨传感器配置或跨城市/天气分布的泛化：材料没有报告。
- 训练期额外计算成本（0.62M 参数世界模型和 DriveOptimizer 梯度探测/投影的离线开销）：材料只报告了在线推理复杂度，没有给出训练时间或训练算力对比。

> **带走一句话**
>
> 当数据和在线模型容量都被锁死时，把额外监督集中到离线阶段——用非对称查询分配空间注意力、用训练期残差世界模型蒸馏短时动态、用锚点引导梯度协调约束行为后训练——可以在几乎不变的在线足迹下同时改善轨迹精度和无碰撞率；但这一结论目前只在固定语料、64-token 瓶颈和开环验证基准上成立。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 材料 §4.2 表 1 后第 2 段 — “relative to Baseline, ESD-Rep lowers $\text{ADE}_{5}$ / $\text{FDE}_{5}$ by $13.53\%/14.47\%$ (to $0.92/2.33\,\text{m}$ ) and elevates Total NC by $4.15\text{ pp}$ (to $95.27\%$ ).” 支持：固定 64-token 瓶颈下 ESD-Rep 相对 Baseline 的位移误差与无碰撞率改善
- **[S2]** 材料 §4.3 第 2 段第 1 条 — “On the 64G Baseline backbone: Baseline + DriveOptimizer maintains collision-free rates close to Baseline + AdamW (within $0.12\text{--}0.28\text{ pp}$ across Dyn., Stat., and Total NC), improves TTC ( $85.31\%$ vs. $84.46\%$ ), and restores DAC ( $98.55\%$ ).” 支持：DriveOptimizer 在 64G Baseline 上相对 AdamW 的精度-安全权衡
- **[S3]** 材料 §4.3 第 2 段第 2 条末句 — “Overall, progressing from Baseline to ESD-Rep + DriveOptimizer reduces $\text{ADE}_{5}$ / $\text{FDE}_{5}$ by $21.85\%/23.47\%$ and increases Total NC by $5.62\text{ pp}$ on the same training corpus and 64-token online budget.” 支持：从 Baseline 到 ESD-Rep + DriveOptimizer 的总账数字
- **[S4]** 材料 §4.2 第 1 段 — “reallocating half of the 64 scene tokens to corridor-anchored navigation queries (ESD-Nav) reduces $\text{ADE}_{5}$ / $\text{FDE}_{5}$ by $10.64\%/11.63\%$ ( $1.06/2.73\,\text{m}\to 0.95/2.41\,\text{m}$ ) while raising Total NC by $2.97\text{ pp}$ ( $91.12\%\to 94.09\%$ ) and TTC by $2.71\text{ pp}$ .” 支持：ESD-Nav 空间走廊选择性在固定 token 容量下的收益
- **[S5]** 材料 §4.2 第 2 段 — “On the global-only bottleneck, adding the training-only residual world model (ESD-Fut) reduces $\text{ADE}_{5}$ / $\text{FDE}_{5}$ by $4.33\%/4.18\%$ and improves Total NC by $1.48\text{ pp}$ (driven primarily by a $1.03\text{ pp}$ gain in Dyn. NC) without altering the online network.” 支持：训练期残差世界模型在 64G 上的单独收益且不改变在线网络
- **[S6]** 材料 §4.5 第 1 段 — “Comparing matched bottleneck pairs (ESD-Fut vs. Baseline; ESD-Rep vs. ESD-Nav) confirms that the residual world model adds zero online parameters ( $10.07\,\text{M}$ for 64G; $10.21\,\text{M}$ for 32G+32N) and zero core MACs ( $11.81\,\text{G}$ and $11.84\,\text{G}$ ).” 支持：残差世界模型零在线参数和零核心 MACs
- **[S7]** 材料 §4.5 第 1 段 — “Reallocating the 64-token Q-Former from 64G to 32G+32N adds only $0.14\,\text{M}$ ( $+1.34\%$ ) online parameters and $+0.26\%$ core MACs, yielding an uncompiled eager $p_{50}$ latency of $18.23\,\text{ms}$ ( $\sim 55\,\text{Hz}$ ) within $276.9\,\text{MiB}$ peak memory, comfortably inside standard $10\,\text{Hz}$ ( $100\,\text{ms}$ ) control budgets.” 支持：32G+32N 的在线参数、MACs、时延和显存代价
- **[S8]** 材料 §4.3 第 1 段 — “while Baseline + AdamW raises Total NC by $2.48\text{ pp}$ ( $91.12\%\to 93.60\%$ ), it leaves three-second precision unchanged ( $\text{ADE}_{3}=0.46\,\text{m}$ ), reduces drivable-area compliance (DAC drops by $0.42\text{ pp}$ to $98.06\%$ ), and yields only marginal five-second error reductions ( $1.39\%$ in $\text{ADE}_{5}$ and $2.06\%$ in $\text{FDE}_{5}$ ).” 支持：线性标量化下模仿-安全权衡的具体表现
- **[S9]** 材料 §4.3 第 2 段第 2 条 — “Within this high-safety regime, ESD-Rep + DriveOptimizer presents a modest precision–safety trade-off against ESD-Rep + AdamW: it achieves the lowest displacement errors across all four horizons ( $\text{ADE}_{3}=0.38\,\text{m}$ , $\text{ADE}_{5}=0.83\,\text{m}$ , $\text{FDE}_{3}=0.94\,\text{m}$ , $\text{FDE}_{5}=2.09\,\text{m}$ ) and the highest DAC ( $98.64\%$ ), at the cost of $0.44\text{ pp}$ lower Total NC ( $96.74\%$ vs. $97.18\%$ ).” 支持：ESD-Rep 上 DriveOptimizer 相对 AdamW 的精度-安全小幅权衡
- **[S10]** 材料 §4.4 第 1 段 — “ESD-Nav improves NC in 7 of the 9 interactive Action categories, showing the largest gains in lateral and turning maneuvers such as Right lane change ( $87.93\%\to 92.65\%$ ), but exhibits slight regressions in longitudinal braking (Stopping: $96.59\%\to 96.38\%$ ; Lead-vehicle stopping: $93.60\%\to 92.12\%$ ), where static spatial features alone under-constrain lead-vehicle deceleration.” 支持：空间查询在横向/转向机动上的收益与纵向制动上的回退
- **[S11]** 材料 §4.4 第 1 段 — “Adding the residual world model in ESD-Rep resolves both longitudinal cases ( $97.87\%$ and $96.55\%$ ) and improves NC across all nine interactive categories.” 支持：残差世界模型修复纵向制动案例并在全部交互类别提升 NC
- **[S12]** 材料 §4.4 第 2 段第 1 条 — “Fine-tuning with Baseline + AdamW degrades both $\text{ADE}_{5}$ and $\text{FDE}_{5}$ relative to the pre-post-trained Baseline in 7 of 10 categories (particularly turns, lane changes, and stopping transitions), as unconstrained repulsive obstacle and curb gradients deflect curved trajectories away from expert demonstrations.” 支持：线性标量化后训练在多数类别上造成轨迹漂移
- **[S13]** 材料 §4.4 第 2 段第 2 条 — “On the 64G backbone, Baseline + DriveOptimizer improves or matches $\text{ADE}_{5}$ and $\text{FDE}_{5}$ relative to Baseline + AdamW across all 10 categories while matching or improving NC in 6 of 10 categories, reversing AdamW’s degradation on braking and launch maneuvers such as Lead-vehicle stopping ( $26.8\%/28.7\%$ lower errors and $+1.97\text{ pp}$ NC).” 支持：DriveOptimizer 在 64G 上跨类别改善位移误差并部分改善 NC
- **[S14]** 材料 §4.4 第 2 段第 3 条 — “Relative to ESD-Rep + AdamW, ESD-Rep + DriveOptimizer improves or matches $\text{ADE}_{5}$ and $\text{FDE}_{5}$ individually in 8/10 categories and jointly in 7/10 categories, eliminating AdamW’s Left turn drift ( $0.72/1.88\,\text{m}$ vs. $0.75/1.98\,\text{m}$ ) while achieving top accuracy and safety on Stopping ( $100.00\%$ NC) and Lead-vehicle stopping ( $99.51\%$ NC), with modest category-dependent NC trade-offs in lane changes and heavy deceleration.” 支持：ESD-Rep 上 DriveOptimizer 的类别级精度-安全权衡
- **[S15]** 材料 §6 Conclusion 第 2 段 — “Future work will investigate supervision-efficiency scaling laws across dataset sizes and extend anchor-guided gradient coordination to closed-loop simulation.” 支持：论文自述的未来工作与未覆盖范围
- **[S16]** 材料 §4.1 第 1 段 — “All models are evaluated on the clip-disjoint 7,510-frame validation benchmark in FP32 precision using identical four-frame semantic BEV histories, route navigation priors, and ego states.” 支持：主结果的评测条件：clip-disjoint 7,510 帧、FP32、相同输入接口
- **[S17]** 材料 §4.1 第 1 段脚注 1 — “Tables 1–4 round displacement errors to $0.01\,\text{m}$ for readability, whereas relative percentage changes in the text are computed from unrounded FP32 (non-TF32) evaluation outputs.” 支持：表格数字与正文相对百分比的计算口径
- **[S18]** 材料 §2.3 第 1 段 — “To ensure aggregate metrics reflect the full deployment operating envelope, no minimum-speed or route-completeness filter is applied: stationary holds, low-speed launch transitions (Figure 2(c)), and unmapped route segments with absent navigation priors ( $r_{t}=\mathbf{0}$ ) are all retained in the benchmark.” 支持：验证集不做最小速度或路线完整性过滤
- **[S19]** 材料 §3.4 Deployment boundary 段 — “After training, the entire residual world model (the full-resolution $F_{t}^{4}$ auxiliary branch, current-geometry decoder $G$ , residual transition readout $R_{b,c}$ , future BEV targets, and auxiliary losses) is discarded.” 支持：残差世界模型只在训练期存在，推理时丢弃
- **[S20]** 材料 §3.5 第 1 段 — “To avoid this drift, DriveOptimizer enforces a geometric separation around the imitation anchor: BOOST tasks modulate only the step magnitude along the anchor direction without deflecting it, whereas CORRECT tasks apply strictly trust-region-bounded directional adjustments.” 支持：DriveOptimizer 的锚点几何分离设计：BOOST 只调步长、CORRECT 在信任域内修正
- **[S21]** 材料 §3.3 Asymmetric global–navigation interaction 段 — “In every Q-Former layer, an asymmetric self-attention mask allows navigation queries to attend to $[Z_{G};Z_{N}]$ while restricting global queries to $Z_{G}$ .” 支持：32G+32N 的非对称 G→N 注意力掩码
- **[S22]** 材料 §3.4 Query-conditioned dynamic residual transition 段 — “Because both the current-logit anchor and feature input are detached, the future transition objective updates only the residual readout and its upstream global scene queries $Z_{G}$ , not the current-geometry anchor.” 支持：残差世界模型的 stop-gradient 设计使未来预测只更新残差读出和全局查询
- **[S23]** 材料 §4.5 第 1 段 — “In the unpruned training checkpoints profiled here, the inactive $0.62\,\text{M}$ world-model weights remain resident in GPU memory (accounting for the $+2.6\,\text{MiB}$ peak-memory offset) while recording zero forward invocations, and the minor $0.27\text{--}0.38\,\text{ms}$ difference reflects uncompiled eager runtime variance; these modules are stripped prior to deployment, and DriveOptimizer likewise modifies only offline updates.” 支持：未裁剪检查点中世界模型权重仍占显存，部署前剥离；DriveOptimizer 只改离线更新
- **[S24]** 材料 §4.1 第 2 段 — “In the behavioral post-training stage, converged Baseline and ESD-Rep checkpoints are fine-tuned for 50 epochs on the same 7.31M-frame corpus and data sampler under matched mixed-precision (BF16) and cosine learning-rate ( $10^{-4}\to 10^{-5}$ ) schedules using either standard linear scalarization (+ AdamW) or anchor-guided gradient coordination (+ DriveOptimizer; Section 3.5).” 支持：后训练的实验条件：50 epoch、BF16、余弦学习率、同一语料和采样器

**论文自述局限**

- 论文结论段明确把“监督效率随数据集规模的缩放律”列为未来工作，材料未报告不同语料规模下的结果。
- 论文结论段明确把“把锚点引导梯度协调扩展到闭环仿真”列为未来工作，材料未报告闭环仿真或实车闭环指标。
- 材料未明确列出其他自述局限；固定语料、固定感知接口、64-token 瓶颈、单张 A100 FP32 评测等边界来自实验设置而非“局限”自述。

**建议后续验证**

- 在不同训练语料规模（例如缩小或扩大 7.31M 帧语料）下复现 ESD-Rep 与 Baseline 的对比，检验监督效率收益是否随数据规模变化。
- 在闭环仿真器中评测 ESD-Rep + DriveOptimizer，检验开环 ADE/FDE/NC 改善能否转化为闭环驾驶性能改善。
- 补充 SIGReg 分组瓶颈正则的单独消融，以及世界模型前瞻时域 Δ（如 0.25 s、0.5 s、1.0 s）的敏感性分析。
- 补充 DriveOptimizer 各角色（BOOST/CORRECT/BYPASS）和探测空间（Motion/Head/Full）的逐项消融，分离各组件贡献。
- 在跨城市、跨天气或不同感知接口配置下评测，检验结论的泛化边界。
- 报告训练期额外计算成本（残差世界模型和 DriveOptimizer 梯度探测/投影的离线开销），与在线收益做完整权衡。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48132/fig-01.png)

*图 1：Figure 1 : Supervision efficiency in ESD. (a) Compared with trajectory-centered imitation on a homogeneous 64-token bottleneck ( Baseline , 64G ), ESD extracts denser spatial ( ESD-Nav , 32G+32N ), temporal ( ESD-Rep , adding a lightweight training-only $+0.5\,\text{s}$ residual world model), and behavioral ( DriveOptimizer ) learning signals from the same recorded observations without adding inference branches. (b) Across 7,510 validation frames, progressive supervision reduces $\text{FDE}_{5}$ by $23.47\%$ and improves collision-free rates ( NC ) by $5.62\text{--}6.06$ percentage points while adding only $+0.26\%$ core MACs and $+1.34\%$ online parameters. ｜ 出处：https://arxiv.org/html/2612.48132v1/figures/esd_teaser_v1.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48132/fig-02.png)

*图 2：Figure 3 : Overview of ESD. (A) Online inference. BEV history is encoded and temporally fused into full-scene and near-field memories. A Q-Former compresses these memories into 32 global and 32 navigation-conditioned scene tokens, which support trajectory decoding conditioned on navigation and ego state. (B) Lightweight residual world model. A training-only decoder anchors current BEV geometry while global scene queries predict $+0.5\,\text{s}$ state-transition residuals for dynamic categories, supervised by aligned future rasters that are never used as predictor inputs. (C) Behavior post-training. DriveOptimizer coordinates imitation and auxiliary behavior objectives through directional boosting and bounded correction, while regularizers retain their ordinary gradients. The combined objective updates the planner through a single backward pass. Components in (B) and (C) are used only during training. ｜ 出处：https://arxiv.org/html/2612.48132v1/figures/esd_overview_v31.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48132/fig-03.png)

*图 3：Figure 5 : Qualitative bird’s-eye-view (BEV) comparison across four interactive traffic scenarios between Baseline ( 64G , top row) and ESD-Rep ( 32G+32N with the residual world model, bottom row; labeled ESD in the figure). The central coral rectangle denotes the ego vehicle footprint, and surrounding colored polygons represent neighboring traffic participants. Compared with Baseline , whose planned ego footprints overlap or nearly contact adjacent agent polygons in dense traffic, ESD-Rep maintains clearer geometric separation around neighboring participants. ｜ 出处：https://arxiv.org/html/2612.48132v1/figures/bev_baseline_full_grid.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48132/fig-04.jpg)

*图 4：Figure 6 : Visual comparison of five-second trajectories ( $0.2\,\text{s}$ step markers) predicted by Baseline (orange circles) and the full post-trained planner ESD-Rep + DriveOptimizer (labeled ESD , cyan diamonds), overlaid on front-camera images across four real-world driving scenes. Behind braking or queued lead vehicles (Scenes 1–2) and along multi-lane or wet corridors (Scenes 3–4), ESD plans shorter longitudinal horizons behind lead obstacles and stays closer to the lane center than Baseline . ｜ 出处：https://arxiv.org/html/2612.48132v1/figures/real_road_baseline_esd.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48132/fig-05.png)

*图 5：Figure 7 : Sequential five-second trajectory prediction snapshots from the full post-trained planner ( ESD-Rep + DriveOptimizer , denoted ESD ) across four real-world driving sequences (rows) over a $6\,\text{s}$ observation window sampled at $1\,\text{s}$ intervals (columns). Yellow curves depict the planned five-second ego trajectories projected onto the front-camera view across daytime, cluttered urban, and nighttime intersection scenes. ｜ 出处：https://arxiv.org/html/2612.48132v1/figures/real_road_predictions.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
