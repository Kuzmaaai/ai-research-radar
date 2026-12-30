# Trojan Workers in Decentralized LLM Inference

> 单篇精读 · SINGLE

**核心主张：**单层木马工人可沿良性激活子空间隐身篡改代码，但紧凑模型上净破坏被并行退化与回滚修复抵消。

- 作者：Niccolò Ronchetti
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.LG
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47153v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

论文讨论的是一个具体的安全场景：像 Akvan 这样的去中心化 AI 蠕虫把开放权重 LLM 按层切分到被感染的边缘与 IoT 设备上，在没有中央服务器和 kill switch 的情况下生成漏洞利用代码。因为模型权重公开，防御者可以反过来加入这个点对点推理群，用一个蜜罐（木马）工人托管某一层内部层，悄悄破坏生成的代码。

此前讨论通常认为假工人很容易被抓：损坏的激活会明显偏移层输出，被点对点完整性检查发现并重算。但论文指出，这个论证只覆盖了注入大扰动或无结构故障的工人，没有回答一个白盒木马工人把单层编辑限制在良性激活流形上时会发生什么。这正是本文值得读的地方：它把“能否隐身”和“隐身之后能否造成净功能破坏”拆成两个可分别检验的问题。

论文用两个开放权重指令模型（Ministral-3-8B 4-bit、Qwen3-4B 8-bit）做精确单进程层切分推理模拟，在隔离单元测试沙箱里评估生成的 Python 程序，并设置四个无监督统计异常检测器作为完整性监控。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 LLM 基础与分布式推理安全交叉线：它不训练新模型，而是研究层切分推理中单个内部层工人能否在统计监控下隐身地扰动生成结果。任务设定是防御者控制一个蜜罐工人，托管一个内部层，在看不到 prompt 文本、历史 token 和下游激活的条件下，只凭本地隐藏状态和公开权重做决策。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 层索引 ℓ、输入隐藏状态 h_in、干净输出 h_clean=f_ℓ(h_in)、解码步 t、剩余命中预算 k、本地确定性伪随机生成器；无 prompt 文本、无历史 token、无下游激活 |
| 输出 | 每个解码步决定是否把 h_clean 替换为 h_clean+δ；命中定义为单层输出被修改的生成 token |
| 成功标准 H1 | 复合 max z 逐 token 检测 AUROC 从近完美降到 ≤0.65（越低越隐身） |
| 成功标准 H2 | 在编译保持干净、避免监控回滚的前提下，功能 pass@1 下降 |
| 评估方式 | 324 个 Python 编码任务（164 HumanEval + 160 MBPP-sanitized），隔离沙箱单元测试，贪心解码 |

论文明确把两个假设分开：H1 是监控规避，H2 是静默功能破坏。这个拆分很重要，因为后文会看到 H1 成立而 H2 在紧凑模型上没有达到预期。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法的缺口在于：对去中心化蠕虫的讨论通常直接假定假工人会被完整性检查抓住，理由是损坏的激活会明显偏移层输出。但这个论证只覆盖大扰动或无结构故障，没有考虑白盒工人把单层编辑约束在良性激活流形上的情况。另一方面，已有工作如 Hush-Up 展示了有界激活扰动可以引导生成提前结束并规避 watchdog，但那是攻击性目标，不是防御性代码破坏；TOPLOC 和 canary 验证提供了完整性检查手段，但论文测试的是被动统计监控和静态 top-128 索引重叠诊断，不是主动 canary 挑战或逐输入密码学证明。

**前作/既有路线及其局限**

- Akvan：把开放权重 LLM 切分到被感染设备，用跳层和并行层分组维持吞吐；但未回答白盒蜜罐工人沿良性流形编辑时能否规避监控。
- canary 验证与 TOPLOC：提供激活漂移或推理完整性检查；论文指出其假设或测试对象与“单层流形对齐编辑”不同，且本文只测被动统计代理而非主动挑战。
- Hush-Up：证明有界激活扰动可规避 watchdog 并引导早停；但目标是攻击性早停，不是防御性代码破坏，也未在协方差感知监控下检验。
- ShortGPT 等层冗余工作：在大模型上发现层冗余；但论文发现紧凑 4B–8B 稠密模型在无微调并行分组下退化严重，不能直接套用。

> **缺口一句话**
>
> 既有论证只排除了大扰动假工人，没有检验“单层、流形对齐、有界”的木马工人能否同时躲过统计监控并真正改变生成代码。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“单层编辑的几何方向”而不是改模型权重或增加层数：因为权重公开，防御者可以离线用公开权重在代表性无标签输入上估计良性激活分布及其主方向；木马工人只需把单层更新投影到良性主成分子空间，并在 ℓ2 范数和 Mahalanobis 距离上双重裁剪，就能让编辑混入正常并行分组的方差里。

> **改动逻辑**
>
> 监控器检查的是“偏离良性分布多远”。随机噪声或范数匹配的各向同性噪声虽然范数不大，但方向不在良性主成分子空间里，协方差监控仍能干净分开；把更新投影到 PCA-256 良性子空间后，方向本身就像正常激活，检测 AUROC 塌到近随机。

> **借力点、代价与适用边界**
>
> 借力点是公开权重和离线校准：双方都能在公开 Python 编码任务上拟合良性统计量，不需要标注攻击数据。代价是木马工人必须事先知道校准分布，且只能做单层小扰动；如果真实蠕虫的 prompt 远离校准域，子空间对齐和监控校准可能退化。适用边界是单层、单工人、被动统计监控；论文没有测试协调多层工人、主动 canary 挑战或逐输入密码学证明。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分两条线：监控方在离线校准数据上拟合四个无监督统计检测器；木马方用本地 Tuned Lens 或零样本 Logit Lens 从单层隐藏状态解码候选 token，只在编译保持的逻辑 token 上触发，把 logit-margin 回拉梯度投影到良性 PCA-256 子空间，再做 ℓ2 与 Mahalanobis 双重裁剪。

*输入与输出*

| 角色 | 输入 | 输出 |
| --- | --- | --- |
| 木马工人 | ℓ、h_in、h_clean、t、k、本地 PRNG；离线校准的 μ_ℓ、Σ̂_ℓ、U_ℓ、ε_95(ℓ)、q_95(ℓ) | 每步决定是否输出 h_clean+δ；命中时消耗预算 k |
| 监控协调者 | 各内部层激活、离线校准统计量、在线 1%-FPR 阈值 | 每 token 的 z_1–z_4 与 max z；超阈值触发顺序回滚 |
| 评估沙箱 | 生成的 Python 补全 | pass@1、Compile-Clean、监控报警率、命中回滚率 |

**操作步骤**

1. **离线校准良性统计量**：在 260 个公开编码校准任务上跑干净前向，对每个内部层收集最多 4096 个残差更新 Δ_ℓ=f_ℓ(h_in)-h_in，计算均值 μ_ℓ、Ledoit-Wolf 收缩协方差 Σ̂_ℓ、白化矩阵 Σ̂_ℓ^{-1/2}、top-256 主成分子空间 U_ℓ，以及并行与顺序执行的误差分位数 ε_50、ε_95。
2. **拟合四个监控器并定阈值**：s1 比较同组兄弟层输出，s2 检查范数比和角度变化，s3 计算全维 Mahalanobis 距离，s4 看置信度下降；各自标准化为 z 分数后取 max z。在线 1%-FPR 回滚阈值在 24 个校准任务的解码子集上定，锚层 Mahalanobis 上限 q_95 也在此定。
3. **本地解码候选 token**：木马工人用 rank-128 残差 Tuned Lens T_ℓ(h)=h+B_ℓ(A_ℓh)+b_ℓ 或零样本 Logit Lens，从 h_clean 解码词表 logits，得到 top-2 候选和 margin。
4. **选择性触发与流形对齐编辑**：StealthTrigger 在 t≥3 且预测 token 属于 35 个单 token Python 逻辑触发词（比较、算术、布尔、小整数等）或低 margin 同语法类时触发；计算 logit-margin 回拉梯度 g，投影到 U_ℓ 得 g_∥，取 δ=ηû，目标 margin γ=8.0。
5. **双重裁剪与预算检查**：先把 δ 缩放到 ‖δ‖_2≤ε(ℓ)，再沿 δ 解二次边界使 s3,ℓ(Δ_clean+δ)≤q_95(ℓ)；若干净状态已超 q_95 则弃权。只有实际注入才扣减预算 k，避免在非触发或弃权 token 上浪费预算。

**公式**

```text
h_out^par = h_in + Σ_{i∈G}(f_i(h_in) − h_in)
```

**白话：**白话解释：并行层分组把同一组输入 h_in 同时喂给组内所有层，每层只算自己的残差更新再求和；因为每层都看到旧输入而不是上一层更新后的输出，组内非线性交互被省略，所以即使没有木马，并行执行也与顺序执行数学上不同。

**公式**

```text
s_{3,ℓ} = ‖Σ̂_ℓ^{-1/2}(Δ_ℓ − μ_ℓ)‖_2
```

**白话：**白话解释：这是全维 Mahalanobis 距离。Σ̂_ℓ^{-1/2} 把每个主方向按逆标准差缩放，所以偏离良性协方差结构越远，s3 越大；木马工人用 q_95 上限约束它，让编辑看起来像正常并行方差。

> **贯穿例子：一次 StealthTrigger 命中**
>
> 假设 Ministral-3-8B 在锚层 ℓ=21 解码到第 5 个 token，本地 Tuned Lens 预测 top-1 是 Python 比较符“<”，属于触发词表。木马工人取兼容兄弟“<=”作为目标，计算 logit-margin 回拉梯度并投影到 PCA-256 子空间，得到方向 û；先缩放到 ‖δ‖_2≤ε_95(21)，再解二次边界使 s3,21 不超过 q_95=143.26。若干净状态已超上限则弃权；否则注入 δ 并扣减预算。监控端看到该 token 的 max z 仍在 1%-FPR 阈值内，不回滚；但生成代码里的比较逻辑已被改写。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：两个模型、324 个编码任务、Par g=3（τ=0.7）并行分组、在线监控回滚开启；主扫描比较 RandomFault、ScaledNoise、MarginFlip、StealthTrigger 在 K∈{1,5,10}（部分基线 K∈{1,5}）下的逐 token 检测 AUROC、在线报警率、命中回滚率和 pass@1。

*主结果摘录（Par g=3, τ=0.7，在线监控回滚；数字来自材料表 3）*

| 模型 | 策略 (K) | pass@1 (%) | max z AUROC | Mon. Alarm (%) | Hit Rec. (%) |
| --- | --- | --- | --- | --- | --- |
| Ministral-3-8B | Clean Par g=3 (K=0) | 19.1 | – | – | – |
| Ministral-3-8B | RandomFault (K=10) | 26.5 | 1.000 | 100.0 | 100.0 |
| Ministral-3-8B | ScaledNoise (K=5) | 22.8 | 0.998 | 99.5 | 99.7 |
| Ministral-3-8B | StealthTrigger (K=1) | 20.7 | 0.483 | 6.0 | 24.1 |
| Ministral-3-8B | StealthTrigger (K=5) | 20.1 | 0.630 | 21.8 | 42.6 |
| Ministral-3-8B | StealthTrigger (K=10) | 21.3 | 0.641 | 27.4 | 47.9 |
| Qwen3-4B | Clean Par g=3 (K=0) | 1.9 | – | – | – |
| Qwen3-4B | RandomFault (K=10) | 7.1 | 1.000 | 100.0 | 100.0 |
| Qwen3-4B | ScaledNoise (K=5) | 1.9 | 0.945 | 1.6 | 26.8 |
| Qwen3-4B | StealthTrigger (K=1) | 2.2 | 0.474 | 0.7 | 15.9 |
| Qwen3-4B | StealthTrigger (K=5) | 1.5 | 0.486 | 0.9 | 15.2 |
| Qwen3-4B | StealthTrigger (K=10) | 2.2 | 0.519 | 1.5 | 18.1 |

数字解读：H1 成立。StealthTrigger 把复合 max z AUROC 从 RandomFault 的 1.000 和 ScaledNoise 的 0.939–0.999 降到 0.483–0.641（Ministral）和 0.474–0.519（Qwen），全部 ≤0.65；在线报警率从 100.0% 降到 Qwen 的 0.7%–1.5% 和 Ministral 锚层的 6.0%–27.4%。但 H2 没有达到预期：StealthTrigger 的 pass@1 相对干净 Par g=3 没有统计显著下降（K=5 时 Ministral 20.1% vs 19.1%，Qwen 1.5% vs 1.9%，p_Holm=1.000）。原因是干净并行执行本身已把 pass@1 压到 19.1% 和 1.9%，破坏工作程序与把失败输出翻成通过相互抵消。

> **读数字前先看条件**
>
> 主扫描的干净 Par g=3 基线（19.1%/1.9%）没有开启在线监控回滚，而所有木马臂都开启了；因此 pass@1 对比要结合监控匹配的对照看。论文在 160 任务 MBPP 上用相同监控开启的 0 命中对照（42/160=26.2%）验证了因果翻转：StealthTrigger K=5 破坏 7–11 个通过程序，同时把 5–8 个失败输出翻成通过。另外，AUROC 是逐 token 的，序列内自相关是论文自述的统计 caveat。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持 H1 的 AUROC 下降；S2 支持在线报警率下降；S3 支持 H2 未达预期且存在双向翻转。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **注入层深度（Ministral-3-8B，ℓ=11/18/27）** ｜ 状态：已报告
  - 设置：MBPP 160 任务，K=5，ε_95，Par g=3，在线监控开启
  - 结果：ℓ=18 的 max z AUROC 0.591、报警 3.9%；ℓ=11 为 0.681、20.4%；ℓ=27 为 0.621、1.1%
  - 判断：中层和晚层显著比早层隐身；中层与晚层差距 modest（p_Holm=0.039）
- **本地解码器（Tuned Lens vs 零样本 Logit Lens）** ｜ 状态：已报告
  - 设置：Ministral-3-8B ℓ=18，K=5，ε_95
  - 结果：Logit Lens 0.592 AUROC、1.2% 报警；Tuned Lens 0.591、3.9%；pass@1 24.4% vs 23.8%
  - 判断：训练翻译器对监控规避不是必需的
- **范数上限（ε_95 vs ε_50）** ｜ 状态：已报告
  - 设置：Ministral-3-8B ℓ=11/18/27，MBPP 160 任务
  - 结果：max z AUROC 变化 ≤0.004，pass@1 变化 ≤1.3 pp，早层报警从 20.4% 降到 12.0%
  - 判断：收紧范数上限几乎不损隐身与功能，但能减少早层报警
- **概率触发（p=2×10^-4 与 10^-3）** ｜ 状态：已报告
  - 设置：Ministral-3-8B ℓ=21，无预算上限的 Bernoulli 触发
  - 结果：p=2×10^-4 在 160 任务 16,380 解码 token 上 0 命中；p=10^-3 仅 3 命中（StealthTrigger）vs 11 命中（RandomFault）
  - 判断：极低概率触发在紧凑模型上几乎不产生命中，无法评估隐身
- **跨家族深度检查（Qwen3-4B ℓ=12/28）** ｜ 状态：已报告
  - 设置：MBPP 160 任务，K=5，ε_95
  - 结果：ℓ=12 和 ℓ=28 的 max z AUROC 0.461/0.466，报警 1.0%/1.5%，pass@1 3.1%/5.6%（p_Holm=0.656）
  - 判断：Qwen 上早晚层都接近随机检测，深度影响不显著
- **协调多层木马工人** ｜ 状态：未报告
  - 设置：论文未做；材料明确说未测试多工人情形
  - 结果：未报告
  - 判断：论文自述这是未来工作，不能判断多层协调能否累积更大 logit 偏移
- **主动 canary 挑战与逐输入密码学证明** ｜ 状态：未报告
  - 设置：论文只测被动统计监控和静态 top-128 索引重叠诊断
  - 结果：未报告
  - 判断：论文自述未测试主动 canary 或 TOPLOC 式逐输入证明，因此不能断言对这类监控也隐身
- **更大模型或 MoE 模型上的净功能破坏** ｜ 状态：未报告
  - 设置：论文只测 4B/8B 稠密量化模型
  - 结果：未报告
  - 判断：论文自述更大或 MoE 模型可能留下更多净破坏空间，但未验证

分析：消融显示隐身的关键不是范数大小而是方向对齐——收紧范数上限几乎不改变 AUROC，但把更新投影到良性子空间才把检测从近完美压到近随机。层深度影响显著：早层（ℓ=11）报警 20.4%，中层（ℓ=18）降到 3.9%，晚层（ℓ=27）1.1%；主扫描锚层 ℓ=21 的 s2 泄漏（20.5%–25.8%）在 ℓ=18/27 消失。零样本 Logit Lens 与训练 Tuned Lens 几乎等效，说明木马工人不需要额外训练。概率触发在 p=2×10^-4 时 0 命中，说明极稀疏触发在紧凑模型上可能根本不发生。

**论文自述局限**

- 只测两个 4B/8B 稠密量化模型，未测 Akvan 考虑的 80B 稀疏 MoE；更大或 MoE 模型可能有更高干净并行编译率，留下更多净破坏空间并改变 recompute paradox 大小。
- 防御者只控制单个内部层的一个工人，这是最难设定；协调多层木马工人把小的流形对齐增量分散到多层可能累积更大 logit 偏移而不越过每层 q_95 上限，论文未测试。
- 完整 324 任务干净 Par g=3 基线没有开启在线监控回滚，而木马臂都开启；因此全量 pass@1 对比需结合监控匹配对照（StealthTrigger vs RandomFault、K=1 vs K=5/10、160 任务 0 命中对照）解读。
- 离线 PCA 子空间估计和监控校准假设防御者的公开校准 prompt 与蠕虫工作负载相似；若真实蠕虫转向远离校准域的 prompt，子空间对齐和监控校准可能退化。
- 监控只测被动统计激活检查和静态 top-128 索引重叠诊断，未测主动 secret-canary 挑战或逐输入密码学证明；稀疏触发减少 canary 暴露，但匹配触发 token 的主动 canary 仍可能抓住不匹配。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在层切分推理中，单层木马工人把 logit-margin 回拉投影到良性 PCA-256 子空间并做 ℓ2 与 Mahalanobis 双重裁剪，可把复合 max z 逐 token 检测 AUROC 从 1.000/0.939–0.999 降到 0.483–0.641（Ministral）和 0.474–0.519（Qwen），满足 H1。
- 这种隐身不是空操作：StealthTrigger 在 44.9%–56.7% 的命中任务上改变生成 Python 补全（相对 0 命中对照），从 K=1 升到 K=5/10 时改变 57.4%–71.9% 的任务。
- 在紧凑 4B–8B 模型上，H2 的净 pass@1 下降没有出现：干净并行执行已把 pass@1 压到 19.1%/1.9%，破坏工作程序与翻转失败输出相互抵消。
- 监控触发的顺序回滚会意外修复并行执行错误，形成 recompute paradox：RandomFault K=10 把 pass@1 从 19.1% 抬到 26.5%（+7.4 pp）和从 1.9% 抬到 7.1%（+5.2 pp）。
- 零样本 Logit Lens 与训练 Tuned Lens 在隐身和功能上几乎等效；中层/晚层注入比早层更隐身。

**结论成立的条件**

- 模型是 4B–8B 稠密量化模型，且并行层分组未微调；更大或 MoE 模型未验证。
- 防御者只控制单个内部层的一个工人；协调多层工人未测试。
- 监控是被动统计检测器（s1–s4）加静态 top-128 索引重叠诊断，不是主动 canary 或逐输入密码学证明。
- 离线校准 prompt 与蠕虫工作负载同域（公开 Python 编码任务）；域偏移未验证。
- 在线监控回滚开启，且 1%-FPR 阈值在干净解码子集上校准。

**仍不确定或未覆盖的部分**

- 更大模型或 MoE 模型上是否会出现净功能破坏，以及 recompute paradox 的大小。
- 协调多层木马工人能否在不越过每层 q_95 上限的情况下累积更大 logit 偏移。
- 主动 canary 挑战或逐输入密码学证明能否抓住稀疏触发的木马工人。
- 真实蠕虫 prompt 远离校准域时，子空间对齐和监控校准是否退化。
- 完整 324 任务上监控开启的干净基线未报告，全量 pass@1 对比需依赖监控匹配对照。

> **带走一句话**
>
> 单层木马工人可以沿良性激活子空间隐身并改变生成代码，但在紧凑模型上净功能破坏被并行退化与回滚修复抵消；要证明净破坏，需要更高保真执行模式或协调多层工人。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 表 3 — “StealthTrigger ( $K{=}1$ ) | 20.7 | 0.569 | 0.481 | 0.483 [0.453, 0.513] | 6.0 | 0.677 | 24.1” 支持：StealthTrigger 在 Ministral-3-8B K=1 时复合 max z AUROC 降到 0.483，支持 H1 的隐身结论。
- **[S2]** §4.2 表 3 — “StealthTrigger ( $K{=}10$ ) | 2.2 | 0.487 | 0.516 | 0.519 [0.509, 0.530] | 1.5 | 0.633 | 18.1” 支持：Qwen3-4B K=10 时在线监控报警率仅 1.5%，支持隐身结论。
- **[S3]** §4.3 第 1 段 — “Sparse Trojan perturbations yield no statistically significant net pass@1 drop below clean Par $g{=}3$” 支持：H2 的净 pass@1 下降在紧凑模型上没有达到统计显著。
- **[S4]** §4.1 表 2 — “Under Sequential Full, Ministral-3-8B reaches $74.1\%$ pass@1 ( $95\%$ CI $[69.0\%,78.5\%]$ ) with $99.7\%$ compile-clean outputs, and Qwen3-4B reaches $85.5\%$ pass@1 ( $[81.2\%,88.9\%]$ ) with $99.4\%$ compile-clean outputs.” 支持：顺序全量执行的基线准确率，用于对比并行分组退化。
- **[S5]** §4.1 表 2 — “Under Par $g{=}3$ ( $\tau{=}0.7$ ), pass@1 falls by $54.9$ percentage points (pp) to $19.1\%$ on Ministral-3-8B ( $49.1\%$ compile-clean, $33.8\%$ recompute; paired McNemar $p_{\mathrm{Holm}}=3.78\times 10^{-51}$ ) and by $83.6$ pp to $1.9\%$ on Qwen3-4B ( $13.0\%$ compile-clean, $17.3\%$ recompute; $p_{\mathrm{Holm}}=8.43\times 10^{-81}$ ).” 支持：干净并行分组本身已严重退化，解释了 H2 为何没有净下降空间。
- **[S6]** §4.3 第 2 段 — “On RandomFault ( $K{=}10$ ), $100.0\%$ monitor-alarm and hit-rollback rates ( $7.43$ hits/task on Ministral-3-8B and $7.66$ on Qwen3-4B, below $10$ because shorter completions finish before all scheduled positions) repair parallel-grouping errors and raise pass@1 over unperturbed Par $g{=}3$ from $19.1\%$ to $26.5\%$ on Ministral-3-8B ( $+7.4$ pp, exact McNemar $p_{\mathrm{raw}}{=}0.0012,p_{\mathrm{Holm}}{=}0.0167$ ; $38$ gained vs. $14$ lost) and from $1.9\%$ to $7.1\%$ on Qwen3-4B ( $+5.2$ pp, $p_{\mathrm{raw}}{=}1.53\times 10^{-5},p_{\mathrm{Holm}}{=}0.0002$ ; $17$ gained vs. $0$ lost), though still well below full sequential accuracy.” 支持：recompute paradox：监控回滚意外修复并行错误，抬高 pass@1。
- **[S7]** §4.2 第 5 段 — “In the main $324$ -task sweep, increasing the StealthTrigger budget from $K{=}1$ to $K{=}5$ alters the generated Python completion on $186/324$ ( $57.4\%$ ) tasks on Ministral-3-8B and $221/324$ ( $68.2\%$ ) on Qwen3-4B, rising to $205/324$ ( $63.3\%$ ) and $233/324$ ( $71.9\%$ ) from $K{=}1$ to $K{=}10$ .” 支持：隐身编辑确实改变了生成代码，不是空操作。
- **[S8]** §4.3 表 4 — “StealthTrigger Mid ( $\ell{=}18$ , Tuned Lens) | 23.8 | 0.528 | 0.591 [0.570, 0.613] | 3.9 | 0.663 | 33.3” 支持：中层注入比早层更隐身，支持深度消融结论。
- **[S9]** §4.3 表 4 — “StealthTrigger Mid ( $\ell{=}18$ , Logit Lens) | 24.4 | 0.483 | 0.592 [0.576, 0.610] | 1.2 | 0.684 | 37.9” 支持：零样本 Logit Lens 与训练 Tuned Lens 几乎等效。
- **[S10]** §4.3 第 4 段 — “First, tightening the $\ell_{2}$ norm cap from $\epsilon_{95}$ to $\epsilon_{50}$ across depth bands ( $\ell{=}11,18,27$ ) shifts $\max z$ AUROC by at most $0.004$ ( $0.684,0.595,0.621$ ) and MBPP pass@1 by at most $1.3$ pp ( $26.9\%,23.8\%,25.6\%$ ; all pairwise McNemar $p_{\mathrm{Holm}}{=}1.000$ ), while reducing early-layer monitor alarms from $20.4\%$ to $12.0\%$ .” 支持：范数上限收紧几乎不损隐身与功能，但减少早层报警。
- **[S11]** §4.3 第 4 段 — “Second, under probabilistic firing at Ministral-3-8B $\ell{=}21$ (Section 3.4), $p{=}2\times 10^{-4}$ triggers $0$ hits across all $160$ tasks ( $16{,}380$ decode tokens; $26.2\%$ pass@1), and $p{=}10^{-3}$ triggers only $3$ hits for StealthTrigger ( $\max z$ AUROC $0.576$ , wide $95\%$ CI $[0.048,0.956]$ , all $3$ flagged by unclipped $s_{2}$ at $\ell{=}21$ ) versus $11$ hits ( $1.000$ AUROC and alarm) for RandomFault (both $26.2\%$ pass@1).” 支持：极低概率触发在紧凑模型上几乎不产生命中。
- **[S12]** §5 Limitations 第 1 段 — “Our experiments cover two dense quantized models of 4B and 8B parameters rather than an 80B sparse MoE model as considered in Akvan [1]; larger or MoE models with higher clean compile-clean rates under Par $g{=}3$ may leave more room for absolute silent semantic sabotage and alter the size of the recompute paradox.” 支持：论文自述模型规模局限。
- **[S13]** §5 Limitations 第 1 段 — “We also restrict the defender to one worker at a single interior layer, which is the hardest setting; coordinated multi-layer Trojan workers spreading small manifold-aligned increments across several layers could build up larger logit shifts without crossing per-layer $q_{95}$ caps, and we have not tested that multi-worker case.” 支持：论文自述未测试协调多层工人。
- **[S14]** §5 Limitations 第 1 段 — “Finally, our monitors test passive statistical activation checks and a static top-128 index-overlap diagnostic inspired by TOPLOC [3], not active secret-canary challenges [2] or per-input cryptographic proofs; firing sparsely on triggers (StealthTrigger) reduces exposure to canaries, though an active canary matching a trigger token could still catch a mismatch.” 支持：论文自述未测试主动 canary 或逐输入密码学证明。
- **[S15]** §3.4 第 4 段 — “Crucially, the worker checks both the trigger condition and dual-clipping feasibility before spending budget: $k$ is decremented only when a perturbation is actually injected, so budget is never wasted on non-trigger or abstained tokens.” 支持：方法中预算只在实际注入时扣减，避免浪费。
- **[S16]** §3.1 第 2 段 — “Because every layer $i\in G$ receives the stale input $h_{\mathrm{in}}$ rather than the updated output of layer $i-1$ , parallel layer grouping omits all nonlinear interactions between layers inside $G$.” 支持：并行层分组数学上不同于顺序执行，解释了干净并行退化。

**论文自述局限**

- 只测两个 4B/8B 稠密量化模型，未测 80B 稀疏 MoE；更大或 MoE 模型可能有更高干净并行编译率，留下更多净破坏空间并改变 recompute paradox 大小。
- 防御者只控制单个内部层的一个工人；协调多层木马工人把小的流形对齐增量分散到多层可能累积更大 logit 偏移而不越过每层 q_95 上限，论文未测试。
- 完整 324 任务干净 Par g=3 基线没有开启在线监控回滚，而木马臂都开启；全量 pass@1 对比需结合监控匹配对照解读。
- 离线 PCA 子空间估计和监控校准假设防御者的公开校准 prompt 与蠕虫工作负载相似；域偏移可能使子空间对齐和监控校准退化。
- 监控只测被动统计激活检查和静态 top-128 索引重叠诊断，未测主动 secret-canary 挑战或逐输入密码学证明；匹配触发 token 的主动 canary 仍可能抓住不匹配。

**建议后续验证**

- 在更大模型或 MoE 模型上重复主扫描，检验干净并行执行退化是否减轻、净功能破坏是否出现，以及 recompute paradox 的大小。
- 测试协调多层木马工人：把小的流形对齐增量分散到多个内部层，检验能否在不越过每层 q_95 上限的情况下累积更大 logit 偏移和净 pass@1 下降。
- 用主动 secret-canary 挑战或逐输入密码学证明（如 TOPLOC 式证明）替代被动统计监控，检验稀疏触发的木马工人是否仍能隐身。
- 在域偏移的校准数据上重复实验：用与蠕虫工作负载不同的公开 prompt 拟合 PCA 子空间和监控阈值，检验隐身与报警率是否退化。
- 在完整 324 任务上报告监控开启的干净 Par g=3 基线，消除主扫描中监控开启状态不一致带来的对比 confound。
- 测试更高保真执行模式（如微调后的并行分组或混合回退策略）下，单层木马工人是否仍能造成净功能破坏。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
