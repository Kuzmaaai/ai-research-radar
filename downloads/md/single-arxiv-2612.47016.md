# Bounded Visual-Token Memory for Streaming VLMs: Structural Priors, Granularity, and Readout Dilution

> 单篇精读 · SINGLE

**核心主张：**流式VLM视觉记忆受双预算约束：结构先验、粒度与读出稀释决定成败。

- 作者：Haomin Luo、Ersha Li
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47016v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

把视觉语言模型（VLM）部署到连续视频流上——可穿戴助手、移动机器人、实时工作场所监控——会遇到一个硬性的系统约束：视觉帧 $\mathbf{x}_{1},\mathbf{x}_{2},\dots,\mathbf{x}_{t}$ 按顺序无限到达，而用户查询 $q$ 直到一个事先不知道的查询时刻 $T_{q}$ 才出现。如果保留每个视觉 token，内存随 $t$ 线性增长、prefill 注意力随 $t$ 二次增长，很快耗尽边缘加速器内存。因此实用的流式 VLM 必须遵守一个“双预算契约”：整个流期间持久内存占用 $|\mathcal{M}_{t}|_{\mathrm{bytes}}\leq S_{\mathrm{bytes}}$，查询时刻暴露给多模态语言解码器的活跃 token 上下文 $B\leq B_{\max}$。

这篇论文值得读的地方在于它不满足于再提一个缓存启发式，而是把流式视觉记忆拆成四个常被混在一起的机制：在线写入规则（结构先验 vs. 学习到的终端信用分配）、固定字节预算在每帧空间细节与历史槽位数之间的时空分配、查询时刻把记忆映射进有界上下文的读出接口、以及冻结 VLM 解码器本身的推理天花板。作者在严格因果与字节记账控制下逐一隔离这些因素，并给出三条可复用的经验规律。

论文的实验规模是：在 Qwen2.5-VL-3B-Instruct 上做了超过 280,000 次评估，覆盖四个诊断压力面板（Main-96、Needle-48、T1-952）、EgoSchema-500 和 StreamingBench-1375。硬预算设定为持久状态 $\leq 2.00\text{ MiB}$（在 1,112 帧 $224\times 224$ 流上相当于 139:1 压缩）和活跃读出 $B\leq 512$ token。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于“流式视频理解 / 有界视觉记忆”这条线，具体位置是 post-projector 视觉 token 接口——在冻结 VLM 的视觉编码器与空间合并器之后、语言解码器 prefill 之前。作者明确说，这样做的目的是隔离出“支配任何下游 VLM 上下文预算的通用表示层规律”，而不修改解码器内部的注意力核。

*任务设定：输入、输出与成功标准*

| 要素 | 设定 |
| --- | --- |
| 输入 | 因果视频流 $\mathcal{V}=(\mathbf{x}_{1},\dots,\mathbf{x}_{T})$，每步一帧；查询 $q$ 在未知时刻 $T_{q}$ 才出现；流式阶段严格零访问 $q$、答案 $y^{*}$ 和总长度 $T$ |
| 中间表示 | 冻结 Qwen2.5-VL-3B-Instruct 的 post-projector token $\mathbf{X}_{t}=g_{\phi}(\mathbf{x}_{t})\in\mathbb{R}^{m_{\mathrm{raw}}\times d}$，float16，$d=2048$；$56\times 56$ 时 $m_{\mathrm{raw}}=4$，$224\times 224$ 时 $m_{\mathrm{raw}}=64$ |
| 输出 | 查询时刻由读出算子 $\mathcal{R}$ 把持久状态 $\mathcal{M}_{T_{q}}$ 格式化为多模态上下文 $\mathcal{C}_{T_{q}}$，冻结解码器生成 $\hat{y}=\arg\max_{y}f_{\mathrm{dec}}(y\mid\mathcal{C}_{T_{q}},q)$ |
| 硬约束 | 所有 $t\leq T_{q}$ 满足 $\|\mathcal{M}_{t}\|_{\mathrm{bytes}}\leq 2\text{ MiB}$（2,097,152 B）且 $\|\mathcal{C}_{T_{q}}\|_{\mathrm{mem}}\leq B=512$ token |
| 成功标准 | 在双预算下，对延迟到达的查询仍能正确回答需要早期视觉证据的问题（如计数、状态反转、长偏移线索），同时在线写入延迟可控 |

注意成功标准不是单一基准分数，而是“在严格字节与活跃 token 双重上限下，保留的视觉证据能否转化为正确答案”。论文用四个诊断制度（R1 新颖性-效用交叉、R2 重复脉冲与顺序、R3 成对状态反转、R4 即时近因）加两个真实基准来分别检验记忆的不同能力。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法大多从自回归语言缓存和离线视频压缩借启发式：滑动窗口和 attention-sink 缓存保住近期流畅性，但早期线索一旦离开局部视野就永久遗忘；累积注意力 heavy-hitter 和 core-set 聚类保留全局显著 token，但容易被高对比度背景干扰物带偏；基于相似度的原型合并把重复帧压成混合向量，可能抹掉离散出现次数和状态反转锚点。更关键的是，这些设计在孤立基准上端到端评估时，四个不同机制被混在一起，导致“学习策略或元数据提示带来的增益”可能实际来自低索引截断偏差、未来时间戳泄漏、活跃 token 数变化或选项顺序先验。

**既有路线及其局限**

- 滑动窗口 / attention-sink 缓存（Xiao et al., 2024; Ge et al., 2024）：保住近期流畅性，但早期线索离开局部视野后永久遗忘。
- 累积注意力 heavy-hitter（H2O, Zhang et al., 2023）与 core-set 聚类（InfiniPot-V, Kim et al., 2025）：保留全局显著 token，但易受高对比度背景干扰物影响。
- 相似度原型合并（MovieChat/ToMe, Song et al., 2024）、surprise 图（SelectStream, Ge et al., 2026）、新颖性门控缓存（KeyRec, Chen et al., 2026b）：把重复帧压成混合向量，有抹掉离散出现次数与状态反转锚点的风险。
- 情景强化学习与反事实信用分配（Williams, 1992; Han et al., 2019）：承诺从下游 QA 奖励直接学长期保留策略，但终端标量监督在超过 1,000 步写入决策之后才到达。
- 流式视频 KV 架构（ReKV、StreamMem、StreamingVLM、LiveVLM、RetentiveKV、DELTAS 等）：压缩层间 KV 状态或在线检索缓存块，但论文指出它们没有在严格字节对等下系统交叉“写入规则 × 时空粒度 × 读出格式”。

> **缺口一句话**
>
> 现有流式视觉记忆把写入规则、时空粒度、读出格式和冻结解码器天花板混在一起评估，缺少在严格因果与字节记账控制下逐一隔离这些因素的机制性研究。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

作者的推演是：既然四个机制常被混淆，那就先选一个能同时控制字节、活跃 token 和因果性的接口——post-projector 视觉 token 层。在这个接口上，写入规则、粒度、读出格式都可以显式定义和记账，而冻结解码器保持不变，于是任何准确率变化都能归因到记忆状态、粒度或读出格式，而不是骨干权重。这就是为什么改这个环节而不是改解码器注意力核或换更大模型。

在这个接口上，作者提出 Set-Conditioned Event-Evidence Utility Memory（SEU-Mem）：把记忆分成一个不压缩的近期 FIFO 缓冲和一个离散历史事件库；每个历史槽位配一个 16 字节四标量时间头（起始时间、最近重现时间、离散重现次数、边界转移距离）；在线写入竞争在一个位置对称的 $K+1$ 集合上进行，并额外加一个不混合向量的 BoundaryKeep 链接动作；打分用有界 $[0,1]^{8}$ 的查询无关集合特征。

> **改动逻辑**
>
> 关键不是“记得更多”，而是把“写什么、写多细、怎么读”三件事拆开并各自可控：离散槽位保留出现次数与边界锚点（对抗原型混合的抹除），位置对称竞争消除低索引截断偏差，$[0,1]^{8}$ 归一化消除 tanh 饱和，读出端再单独研究 softmax 稀释与文本位移。

> **借力点、代价与适用边界**
>
> 借力点：冻结 VLM 的 post-projector token 已经足够表达视觉证据，不需要改解码器；解析结构先验（零参数）在稀疏终端信用分配下就能匹配 10 种子学习策略。代价：需要精确的字节记账和因果特征设计；BoundaryKeep 链接阈值（余弦 $\geq 0.90$）在自然视频的平滑事件边界上可能过分割或误链重复背景（论文自述局限）。适用边界：结论在冻结 Qwen2.5-VL-3B-Instruct、$\leq 2.00\text{ MiB}$、$B\leq 512$ 下成立；更大解码器或 LoRA 读出适配器是否改变结论是开放问题。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

SEU-Mem 分三个严格分离的阶段：在线因果流式（写入）、查询时刻读出、离线训练（仅用于对照学习策略）。在线阶段每来一帧，冻结 ViT-merger 产出 post-projector token，进入不压缩的近期 FIFO；溢出的最旧帧经可选的空间池化和新颖性门控后成为候选槽位，与历史库中 $K$ 个槽位组成位置对称的 $K+1$ 集合，用有界特征打分，执行 Replace、Discard 或非混合的 BoundaryKeep Link。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 在线写入 | 当前帧 post-projector token $\mathbf{X}_{t}\in\mathbb{R}^{m_{\mathrm{raw}}\times d}$、时间步 $t$、上一帧均值 $\mathbf{p}_{\mathrm{prev}}$ | 更新后的持久状态 $\mathcal{M}_{t}=(\mathcal{R}_{t},\mathcal{E}_{t},\mathbf{p}_{\mathrm{prev}})$，满足 $\|\mathcal{M}_{t}\|_{\mathrm{bytes}}\leq 2\text{ MiB}$ |
| 查询读出 | 查询时刻的 $\mathcal{M}_{T_{q}}$ 与查询 $q$ | 多模态上下文 $\mathcal{C}_{T_{q}}=\mathcal{R}(\mathcal{M}_{T_{q}},q)$，$\|\mathcal{C}_{T_{q}}\|_{\mathrm{mem}}\leq 512$ token |
| 离线训练（对照） | 合成训练流上的 $(q,y^{*})$ 与终端金标答案对数似然 | 更新 $g_{\psi}$ 与 $\alpha_{\mathrm{age}}$（2,603 个可训练参数），不更新 VLM 权重 |

**在线写入与读出的操作步骤**

1. **步骤 1：近期 FIFO 与候选生成**：新帧 $\mathbf{X}_{t}$ 进入 $K_{\mathrm{rec}}$ 帧的不压缩近期 FIFO $\mathcal{R}_{t}$。溢出时最旧帧 $\mathbf{X}_{\mathrm{old}}$ 成为候选槽位 $\mathbf{E}_{\mathrm{cand}}$。在 $224\times 224$ 下可选 salience-plus-mean 池化：选时间显著性 $s_{u}=\|\mathbf{X}_{\mathrm{old}}[u]-\mathbf{p}_{\mathrm{prev}}\|_{2}$ 最大的 15 个 patch，再追加帧均值 $\bar{\mathbf{x}}$ 作为第 16 个 token。
2. **步骤 2：新颖性门控**：候选槽位通过轻量分段新颖性门 $1-\cos(\bar{\mathbf{e}}_{\mathrm{cand}},\mathbf{p}_{\mathrm{prev}})>\tau_{\mathrm{seg}}$（$\tau_{\mathrm{seg}}=0.005$，在不相交开发集上选定），并更新 $\mathbf{p}_{\mathrm{prev}}\leftarrow\bar{\mathbf{e}}_{\mathrm{cand}}$。库未满时直接入槽；库满时进入竞争。
3. **步骤 3：位置对称集合竞争与打分**：形成 $\mathcal{S}_{t}=\{0,\dots,K\}$（$K$ 个驻留槽位 + 索引 $K$ 的候选）。每个槽位映射到 $[0,1]^{8}$ 特征 $\mathbf{f}_{i}$（余弦新颖性、集合中心距离、patch 范数、重现次数对数、转移距离、归一化年龄、最大余弦冗余、时间分离的局部 patch 差异）。效用 $U_{\theta}(i\mid\mathcal{S}_{t})$ 由解析结构先验、轻量 DeepSets 残差打分器 $g_{\psi}$（2 层 tanh MLP，2,442 个在线参数）和非负年龄衰减组成。
4. **步骤 4：动作选择（Replace / Discard / Link）**：驱逐竞争给驻留槽位 $i$ 和候选索引 $K$ 分配 logits $\ell_{i}=-U_{\theta}(i\mid\mathcal{S}_{t})/\tau_{\mathrm{act}}$（$\tau_{\mathrm{act}}=0.5$）。另设 $k^{*}=\arg\max_{k}U_{\theta}(k\mid\mathcal{S}_{t})$ 的 BoundaryKeep Link 动作，logit 为 $\ell_{K+1}=(U_{\theta}(k^{*}\mid\mathcal{S}_{t})+U_{\theta}(K\mid\mathcal{S}_{t}))/(2\tau_{\mathrm{act}})$。评估时确定性取 $\arg\max_{a}\ell_{a}$，训练时从 softmax 采样。
5. **步骤 5：BoundaryKeep 非混合链接**：执行 Link$(k^{*})$ 时，槽位 $k^{*}$ 的前半 patch 保留旧槽位、后半 patch 换成候选槽位的后半，不做向量平均；更新 $\tau_{\mathrm{last},k^{*}}\leftarrow t_{\mathrm{cand}}$、$c_{\mathrm{rec},k^{*}}\leftarrow c_{\mathrm{rec},k^{*}}+1$，并重算边界转移距离 $d_{\mathrm{trans},k^{*}}$。
6. **步骤 6：查询时刻读出**：在 $T_{q}$，$\mathcal{R}_{\mathrm{dir}}$ 把事件库按 $\tau_{\mathrm{start}}$ 排序后与近期 FIFO 拼接（$B\leq 512$ 视觉 token）直接喂给冻结 VLM。论文还对比纯视觉 MMR 读出 $\mathcal{R}_{\mathrm{mmr}}$（128 token）和关系型读出 $\mathcal{R}_{\mathrm{rel}}$。

**公式**

```text
$\mathcal{M}_{t}=\bigl(\mathcal{R}_{t},\,\mathcal{E}_{t},\,\mathbf{p}_{\mathrm{prev}}\bigr),\qquad\mathbf{h}_{k}=\bigl[\tau_{\mathrm{start},k},\,\tau_{\mathrm{last},k},\,c_{\mathrm{rec},k},\,d_{\mathrm{trans},k}\bigr]\in\mathbb{R}^{4}\;\;(16\text{ B/slot})$
```

**白话：**白话解释：持久状态由三部分组成——近期不压缩帧缓冲 $\mathcal{R}_{t}$、历史事件库 $\mathcal{E}_{t}$、以及上一帧均值向量 $\mathbf{p}_{\mathrm{prev}}$。每个历史槽位带一个 16 字节的四标量头：第一次进入的帧号、最近一次链接的帧号、离散重现次数、内部边界转移的余弦距离。

**公式**

```text
$U_{\theta}(i\mid\mathcal{S}_{t})=\beta_{\mathrm{prior}}\bigl(f_{i,0}f_{i,1}+0.5f_{i,2}+0.5f_{i,3}+f_{i,7}-f_{i,6}\bigr)+g_{\psi}(\tilde{\mathbf{f}}_{i}\mid\tilde{\mathbf{F}}_{\mathcal{S}})-\operatorname{softplus}(\alpha_{\mathrm{age}})\,f_{i,5}$
```

**白话：**白话解释：槽位 $i$ 的保留效用 = 解析结构先验（新颖且非冗余 $f_{i,0}f_{i,1}-f_{i,6}$、信息量 patch 范数 $f_{i,2}$、重现脉冲 $f_{i,3}$、时间分离的局部状态变化 $f_{i,7}$）+ 轻量集合打分器残差 $g_{\psi}$ − 非负年龄衰减。令 $g_{\psi}\equiv 0$ 就是零参数 SEU-Prior。

> **贯穿例子：蓝色三角形三次闪现**
>
> 考虑一条 1,112 帧的流，蓝色三角形在 $t\in\{140,410,790\}$ 闪现三次，中间夹杂高对比度干扰环爆发，查询在 $T_{q}=1,112$。步骤：(1) $t=172$ 时 $t=140$ 的脉冲离开近期 FIFO，通过 $\tau_{\mathrm{seg}}$ 门，作为槽位 $k_{0}$ 进入事件库，头为 $[140,140,1,0]$。(2) 后续干扰爆发两两余弦冗余 $f_{i,6}\approx 0.96$，先验效用低于 $U_{\theta}(k_{0})$，被丢弃或覆盖更旧的干扰槽位。(3) 第二、三次脉冲离开 FIFO 时（$t_{\mathrm{cand}}\in\{410,790\}$），$\cos(\bar{\mathbf{e}}_{k_{0}},\bar{\mathbf{e}}_{K})\geq 0.90$ 且 $t_{\mathrm{cand}}-\tau_{\mathrm{last},k_{0}}\geq 15$，触发 Link$(k_{0})$，$c_{\mathrm{rec},k_{0}}$ 从 1 增到 2 再到 3，同时用 BoundaryKeep 保留初始（$t=140$）和最新（$t=790$）半槽视觉 token。(4) $T_{q}=1,112$ 时，$\mathcal{R}_{\mathrm{dir}}$ 把事件库按 $\tau_{\mathrm{start}}$ 排序后与近期 FIFO 拼接（$B\leq 512$），直接喂给冻结 VLM。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：冻结 Qwen2.5-VL-3B-Instruct，硬预算 $|\mathcal{M}_{t}|_{\mathrm{bytes}}\leq 2.00\text{ MiB}$、$B\leq 512$。$56\times 56$ 诊断套件包括 Main-96（96 条测试流、120 道多选题，四个制度 R1–R4）和 Needle-48（48 条流，早期数字线索，开放式数字生成）。$224\times 224$ 套件包括 T1-952（952 条四制度压力流，1,112 帧）、EgoSchema-500（500 条三分钟自我中心视频，5 选 1）和 StreamingBench-1375（355 条真实视频、1,375 个实时查询）。学习臂跑 10 个独立种子，报告 10,000 次分层视频级 bootstrap 95% 置信区间和种子标准差。

*主结果摘录（数字均来自材料表 1、表 3）*

| 设定 | 方法 | 结果 |
| --- | --- | --- |
| Main-96（$56\times 56$） | SEU-Prior（$[0,1]^{8}$ 归一化，0 参数） | 43.75% [35.42, 51.56] |
| Main-96 | SEU-Unnorm Prior（无界 $L_{2}$） | 38.02% [30.73, 45.31]，tanh 饱和 93.8% |
| Main-96 | KeyRec（b1 fresh / b8 cache） | 43.23% / 39.58% |
| Main-96 | SEU-OR BestDev（10 种子） | 40.36% [32.71, 47.86]（SD 2.23） |
| Needle-48 | SEU-Prior | 79.17% |
| Needle-48 | Truncated-Executor（0 次库写入） | 10.42% |
| EgoSchema-500（$224\times 224$） | SEU-Prior Full / Pool | 44.80% / 47.20% |
| EgoSchema-500 | SEU-Trained Pool（10 种子） | 47.38% ± 0.58% |
| EgoSchema-500 | H2O Full / Pool | 43.40% / 47.00%（+3.60 pp） |
| T1-952（$224\times 224$） | SEU-Prior Full / Pool | 33.19% / 33.72% |
| T1-952 | KeyRec Full / Pool | 33.72% / 31.67%（−2.05 pp） |
| T1-952 | SelectStream Full / Pool | 34.14% / 29.73%（−4.41 pp） |
| StreamingBench-1375 | SlidingWindow Full / Pool | 68.51% / 67.49% |
| StreamingBench-1375 | KeyRec Pool-448 | 68.36% |

数字解读：第一，在 $56\times 56$ 上，消除无界 $L_{2}$ 特征导致的 tanh 饱和（93.75% → 0.00%）后，零参数 SEU-Prior 达到 43.75%，与 10 种子学习策略 SEU-OR BestDev 的 40.36% 相比不落下风，且与匹配缓存的 KeyRec（39.58%）相比高 4.17 pp，与 fresh-b1 KeyRec（43.23%）基本持平。第二，在 $224\times 224$ 上，等字节池化（64 → 16 token/槽，7 → 25 时间点）在 EgoSchema-500 上提升全部六个策略族（+1.40 到 +3.60 pp），精确 448 token 对等检查仍 +3.00 pp；但在 T1-952 上分裂：离散槽位策略获益（Uniform-Stream +10.77 pp），原型合并策略退化（KeyRec −2.05 pp，SelectStream −4.41 pp）。第三，存储从 $S=512$ 翻倍到 1,024 使线索保留从 30.94% 升到 40.83%，但直接读出 QA 下降 7.61 pp（39.69% → 32.08%），而纯视觉 MMR 读出（128 token）带来 +3.12 到 +7.81 pp 的增益。

> **读数字前先看条件**
>
> 所有数字都在冻结 Qwen2.5-VL-3B-Instruct、$\leq 2.00\text{ MiB}$ 持久状态、$B\leq 512$ 活跃读出、严格因果（流式阶段零访问查询与总长度）下取得。Main-96、Needle-48、T1-952 是程序化渲染流，EgoSchema-500 和 StreamingBench-1375 是真实视频。学习臂是 10 种子均值，零参数 SEU-Prior 是确定性结果。不要把 43.75% 与 40.36% 的差距直接读成“学习无效”——论文的结论是终端信用分配在冻结 3B 解码器下没有转化为 QA 增益，而不是学习本身没有改变内部状态。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“归一化消除饱和后零参数先验达到 43.75%”；S2 支持“等字节池化在 EgoSchema-500 上提升全部六个策略族”；S3 支持“存储翻倍提升线索保留但直接读出 QA 下降 7.61 pp”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **特征尺度归一化（SEU-Unnorm vs. SEU-Prior）** ｜ 状态：已报告
  - 设置：无界 $L_{2}$ 槽位距离 vs. $[0,1]^{8}$ 归一化特征，相同驻留状态
  - 结果：tanh 饱和 93.75% → 0.00%；SEU-Prior Main-96 43.75%，SEU-Unnorm Prior 38.02%；线索保留 29.90% → 65.28%
  - 判断：特征尺度饱和是学习打分器失效的主因，归一化是必要前提
- **终端信用分配（Step-0 vs. SEU-OR / SEU-Möbius BestDev）** ｜ 状态：已报告
  - 设置：10 种子，归一化架构内比较随机初始化与开发集选定训练
  - 结果：内部重现计数精确度 44.17% → 65.83%（SEU-OR），MAE 1.400 → 0.813；但 Main-96 变化 −0.42 pp（p=0.6172），Needle-48 −0.21 pp（p=1.0）
  - 判断：终端信用分配显著改善内部记忆状态，但在冻结 3B 解码器下不转化为 QA 增益
- **顺序索引截断偏差（Truncated-Executor）** ｜ 状态：已报告
  - 设置：顺序截断候选竞争，评估时执行零次历史库写入
  - 结果：25.35% 写入集中在最低四分之一槽位；Main-96 42.19%（R4 91.67%）但 Needle-48 10.42%
  - 判断：顺序截断制造“高聚合分”假象，位置对称竞争消除该病理
- **非因果未来视野泄漏（Uniform-Prefix vs. Uniform-Stream）** ｜ 状态：已报告
  - 设置：非因果均匀前缀 vs. 严格因果水库采样
  - 结果：Main-96 27.08% → 31.25%（+4.17 pp），Needle-48 35.42% → 58.33%（+22.91 pp）
  - 判断：知道终端帧号会显著虚增分数，所有因果方法必须只用当前步 $t$ 归一化时间特征
- **等字节时空粒度（Full-Frame vs. Pool-496 / Pool-448）** ｜ 状态：已报告
  - 设置：$224\times 224$，$\leq 2.00\text{ MiB}$，六个策略族交叉
  - 结果：EgoSchema-500 全部六族提升 +1.40 到 +3.60 pp，Pool-448 精确对等仍 +3.00 pp；T1-952 离散槽位获益、原型合并退化（KeyRec −2.05 pp，SelectStream −4.41 pp）
  - 判断：空间换时间不是均匀加法技巧，与策略写入机制强交互
- **读出稀释与存储解耦（$S=512$ → 1,024；$\mathcal{R}_{\mathrm{mmr}}$ 128 token）** ｜ 状态：已报告
  - 设置：Main-96 上变化持久与活跃视觉容量；查询条件 MMR 压缩
  - 结果：线索保留 30.94% → 40.83%，直接读出 QA −7.61 pp；MMR 读出 KeyRec +3.12 pp、InfiniPot-V +7.81 pp
  - 判断：存储保留与读出利用解耦，softmax 稀释由有界容量引理形式化
- **预算内关系型文本读出（四步加性分解 $\mathcal{R}_{\mathrm{rel}}-\mathcal{R}_{\mathrm{dir}}$）** ｜ 状态：已报告
  - 设置：4,032 个存档快照，$B\leq 512$，Main-96 与 Needle-48
  - 结果：Main-96 KeyRec 总损失 −14.58 pp，主要来自视觉截断 $\Delta_{\mathrm{trunc}}=-9.38$ pp 与填充 $\Delta_{\mathrm{pad}}=-4.17$ pp；Needle-48 数字生成 $\Delta_{\mathrm{sem}}=-62.50$ pp
  - 判断：花活跃预算在关系文本上主要通过视觉位移和数字词汇干扰伤害 QA
- **冻结 3B 解码器天花板（离线真值 oracle 审计）** ｜ 状态：已报告
  - 设置：直接喂真值事件帧（Oracle-Center / Oracle-FullSpan）与零帧 NoVideo 对照，原序与交换选项序
  - 结果：R3 所有模式均 50.00%，语义“same”预测 100%；R2 计数 Oracle-FullSpan 仅 28.99%（$224\times 224$），仅比 NoVideo 20.17% 高 8.82 pp；R1 Oracle-FullSpan 43.70%（交换 55.46%）
  - 判断：R3 的 50% 地板是冻结解码器语义确认偏差，R2 计数受多帧视觉计数天花板限制，R1 存在真实保留空间
- **更大冻结解码器（7B–72B）或 LoRA 读出适配器** ｜ 状态：未报告
  - 设置：论文未做，作者在局限中列为开放问题
  - 结果：材料未报告
  - 判断：无法判断更大解码器或适配器是否解决 R3 语义偏差、R2 计数瓶颈并释放 SEU-OR 的内部重现精度
- **自然视频平滑事件边界下的链接阈值鲁棒性** ｜ 状态：未报告
  - 设置：论文自述固定余弦链接阈值（$\geq 0.90$）在程序化渲染流上设定，自然视频未系统测试
  - 结果：材料未报告
  - 判断：自然视频中可能过分割渐进镜头运动或误链重复背景，需后续验证
- **四步读出分解的正交主效应** ｜ 状态：未报告
  - 设置：论文自述 $\Delta_{\mathrm{trunc}},\Delta_{\mathrm{order}},\Delta_{\mathrm{pad}},\Delta_{\mathrm{sem}}$ 是精确顺序望远镜恒等式而非正交主效应
  - 结果：材料未报告正交分解
  - 判断：各分量存在顺序依赖，$\Delta_{\mathrm{sem}}$ 捆绑了关系提示文本与四个头向量

分析：消融的主线是“先排除混淆，再谈设计”。三个混淆——非因果视野泄漏、顺序索引截断、特征尺度饱和——如果不消除，任何学习策略的增益都无法解释。消除后，论文得到一个反直觉但机制清晰的结论：终端信用分配确实教会了写入策略更好地保留和链接重复事件（匹配槽位重现计数精确度 44.17% → 65.83%），但下游 QA 在 $[-1.20,+0.30]$ pp 内不动。作者给出三个机制解释：信用信号噪声（47.11%–47.46% 的单槽删除产生负 $\Delta_{i}$）、干扰物过度链接（99.4% 的库槽位最近端点落在目标窗口外，全局最大 $c_{\mathrm{rec}}$ MAE 从 8.91 升到 14.72–16.03）、以及冻结 3B 解码器的视觉计数与状态比较天花板。粒度消融则显示池化不是普适增益：它扩大时间覆盖，但 salience 排序打乱 patch 索引，破坏原型合并依赖的索引对齐指数移动平均。

**论文自述局限（§7）**

- 骨干固定为冻结 Qwen2.5-VL-3B-Instruct；更大冻结解码器（7B–72B）或轻量 LoRA 读出适配器能否解决 R3 语义“same”塌缩、缩小 R2 多帧计数瓶颈、释放 SEU-OR 的更高内部重现精度（65.83%），是开放问题。
- Main-96、Needle-48、T1-952 使用程序化渲染流以提供精确真值帧区间和重现计数；自然视频事件边界更平滑，固定余弦链接阈值（$\geq 0.90$）可能过分割渐进镜头运动或链接重复背景。
- 四步读出审计中 $\Delta_{\mathrm{trunc}},\Delta_{\mathrm{order}},\Delta_{\mathrm{pad}},\Delta_{\mathrm{sem}}$ 是精确顺序望远镜恒等式而非正交主效应；拼接聊天分词在 $\mathcal{R}_{\mathrm{pad}}$ 与 $\mathcal{R}_{\mathrm{rel}}$ 之间引入至多 1 token 的长度残差，$\Delta_{\mathrm{sem}}$ 捆绑了关系提示文本与四个头向量。
- 反事实信用分配中 $J_{\mathrm{AND}}$ 与 $I_{\mathrm{OR}}$ 在冗余备份对上共享正支撑，top-8 对优先级保留未归一化载荷差异；SEU-Unnorm Prior 与归一化 SEU-Prior 的对比同时反映开发集校准的 $\tau_{\mathrm{seg}}$（0.01 → 0.005）和 $\beta_{\mathrm{prior}}$（0.35 → 0.50）变化，纯学习效应只在相同归一化架构内（BestDev vs. Step-0）隔离。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在严格双预算（$\leq 2.00\text{ MiB}$ 持久状态、$B\leq 512$ 活跃读出）和冻结 Qwen2.5-VL-3B-Instruct 下，消除非因果视野泄漏、顺序索引截断和 tanh 特征饱和后，零参数解析集合先验 SEU-Prior 在 Main-96 达 43.75%、Needle-48 达 79.17%、T1-952 达 33.72%、EgoSchema-500 达 47.20%，与 10 种子终端信用分配学习策略的下游 QA 差距在 $|\Delta|\leq 1.20$ pp 内。
- 等字节空间到时间池化（64 → 16 token/槽，7 → 25 时间点，写入延迟 3.09 ms/帧）在 EgoSchema-500 上提升全部六个策略族（+1.40 到 +3.60 pp），精确 448 token 对等检查仍 +3.00 pp；但在 T1-952 上离散槽位策略获益而原型合并策略退化（KeyRec −2.05 pp，SelectStream −4.41 pp）。
- 存储从 $S=512$ 翻倍到 1,024 提升线索保留（30.94% → 40.83%）但直接读出 QA 下降 7.61 pp；纯视觉 MMR 读出（128 token）带来 +3.12 到 +7.81 pp 增益；预算内关系文本主要通过视觉位移（$\Delta_{\mathrm{trunc}}=-9.38$ pp）和数字词汇干扰（$\Delta_{\mathrm{sem}}=-62.50$ pp）伤害 QA。
- 离线真值 oracle 审计显示冻结 3B 解码器在 R3 状态反转上有 100% 语义“same”确认偏差（所有模式 50.00%），在 R2 多帧计数上 Oracle-FullSpan 仅 28.99%（$224\times 224$），而 R1 单线索识别存在真实保留空间（Oracle-FullSpan 43.70%，交换 55.46%）。

**结论成立的条件**

- 骨干固定为冻结 Qwen2.5-VL-3B-Instruct，不更新 VLM 权重；结论针对 post-projector 视觉 token 接口。
- 硬预算 $|\mathcal{M}_{t}|_{\mathrm{bytes}}\leq 2.00\text{ MiB}$、$B\leq 512$，严格因果（流式阶段零访问查询、答案和总长度）。
- Main-96、Needle-48、T1-952 是程序化渲染流，事件边界清晰；EgoSchema-500 和 StreamingBench-1375 是真实视频，但 StreamingBench-1375 中 71.0%（976/1,375）问题探测查询时刻附近的即时感知。
- 学习臂结论基于 10 个独立种子、开发集选定 BestDev；纯学习效应只在相同归一化架构内（BestDev vs. Step-0）隔离。

**仍不确定或未覆盖的部分**

- 更大冻结解码器（7B–72B）或 LoRA 读出适配器是否解决 R3 语义偏差、R2 计数瓶颈并释放 SEU-OR 的内部重现精度（65.83%），论文未做。
- 自然视频平滑事件边界下固定余弦链接阈值（$\geq 0.90$）的鲁棒性，论文未系统测试。
- 四步读出分解是顺序望远镜恒等式而非正交主效应，各分量的独立贡献未分离。
- 反事实信用分配中 $J_{\mathrm{AND}}$ 与 $I_{\mathrm{OR}}$ 的支撑重叠、top-8 对优先级的未归一化载荷差异，以及 $\tau_{\mathrm{seg}}$ 与 $\beta_{\mathrm{prior}}$ 的联合校准，使部分对比不是单因素。
- 论文未报告在更大规模真实流式部署（如长时间连续监控）上的端到端延迟与内存实测。

> **带走一句话**
>
> 在冻结 3B 解码器和严格双预算下，流式视觉记忆的瓶颈不在“学不学得会写”，而在结构先验是否被正确归一化、时空粒度是否匹配策略机制、以及读出端是否被 softmax 稀释和文本位移拖累——先把这三件事隔离清楚，再谈学习。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 第 3 点（Feature-Scale Saturation） — “Mapping all eight features into $[0,1]^{8}$ via Eq. (4) reduces hidden $\tanh$ saturation to $0.00\%$ on identical resident states” 支持：归一化消除 tanh 饱和，是零参数 SEU-Prior 达到 43.75% 的前提
- **[S2]** §5.2 第 1 点（Universal Horizon Gain on EgoSchema-500） — “Expanding memory coverage from $7$ full frames to $25$ pooled timepoints improves every policy family on three-minute egocentric reasoning” 支持：等字节池化在 EgoSchema-500 上提升全部六个策略族
- **[S3]** §6.1 第 1 段 — “as $S$ doubles from $512$ to $1{,}024$ , SEU-Mem’s ground-truth cue retention rises from $30.94\%$ to $40.83\%$ ( $25.00\%$ at $S=128$ ), yet direct-readout accuracy falls by $-7.61\text{ pp}$” 支持：存储翻倍提升线索保留但直接读出 QA 下降 7.61 pp，存储与读出解耦
- **[S4]** §4.3 第 2 点（Flat Downstream QA） — “SEU-OR BestDev differs from Step-0 on Main-96 by $-0.42\text{ pp}$ ( $95\%$ seed CI $[-1.77,+0.89]$ , exact sign-flip $p=0.6172$ , $91.75\%$ per-question prediction agreement)” 支持：终端信用分配在冻结 3B 解码器下不转化为下游 QA 增益
- **[S5]** §4.2 第 2 点（Sequential Action-Truncation Bias） — “sequential index truncation concentrates $25.35\%$ of all writes into the lowest quarter of slots versus $5.95\%$ under random slot permutation” 支持：顺序索引截断偏差的存在及其量化
- **[S6]** §4.2 第 1 点（Non-Causal Future-Horizon Leakage） — “merely knowing the terminal frame index $T_{q}$ in advance inflates Main-96 accuracy from $27.08\%$ to $31.25\%$ ( $+4.17\text{ pp}$ ) and Needle-48 accuracy from $35.42\%$ to $58.33\%$ ( $+22.91\text{ pp}$ )” 支持：非因果未来视野泄漏会显著虚增分数
- **[S7]** §5.2 第 3 点（Discrete Slots vs. Prototype Merging on T1-952） — “KeyRec drops $-2.05\text{ pp}$ ( $95\%$ CI $[-3.62,-0.47]$ , cue retention $75.6\%\to 58.5\%$ , $1{,}000$ -frame offset retention $98.3\%\to 45.6\%$ ) and SelectStream drops $-4.41\text{ pp}$” 支持：池化在 T1-952 上使原型合并策略退化
- **[S8]** §6.2 第 2 点（Lexical Number Interference Dominates Digit Generation） — “substituting relational frame numbers and recurrence counts triggers a massive $\Delta_{\mathrm{sem}}=-62.50\text{ pp}$ collapse on KeyRec” 支持：预算内关系文本在数字生成上造成灾难性词汇干扰
- **[S9]** §6.3 第 1 点（Semantic Confirmation Bias on State Reversal） — “Under original option ordering (A: same, B: flipped), the decoder outputs ‘A’ on $100.00\%$ of streams; when options are swapped (A: flipped, B: same), ‘A’ predictions drop to $0.00\%$ and ‘B’ rises to $100.00\%$ , keeping semantic ‘same’ predictions at $100.00\%$” 支持：R3 的 50% 地板是冻结 3B 解码器的语义确认偏差
- **[S10]** §6.3 第 2 点（Multi-Frame Visual Counting Ceiling） — “Even when given only ground-truth target pulses with zero distractors (Oracle-FullSpan), frozen $3\text{B}$ count accuracy reaches only $16.67\%$ ( $\mathrm{MAE}=1.333$ ) at $56\times 56$ and $28.99\%$ ( $\mathrm{MAE}=0.992$ ) at $224\times 224$” 支持：冻结 3B 解码器存在多帧视觉计数天花板
- **[S11]** §3.1 公式 (1) — “$|\mathcal{M}_{t}|_{\mathrm{bytes}}\leq S_{\mathrm{bytes}}=2\text{ MiB}\;\;(2{,}097{,}152\text{ B}),\qquad|\mathcal{C}_{T_{q}}|_{\mathrm{mem}}\leq B=512\text{ tokens},$” 支持：双预算契约的硬约束定义
- **[S12]** §3.2 公式 (2) — “$\mathcal{M}_{t}=\bigl(\mathcal{R}_{t},\,\mathcal{E}_{t},\,\mathbf{p}_{\mathrm{prev}}\bigr),\qquad\mathbf{h}_{k}=\bigl[\tau_{\mathrm{start},k},\,\tau_{\mathrm{last},k},\,c_{\mathrm{rec},k},\,d_{\mathrm{trans},k}\bigr]\in\mathbb{R}^{4}\;\;(16\text{ B/slot}),$” 支持：两层记忆布局与 16 字节四标量头
- **[S13]** §3.3 公式 (5) — “$U_{\theta}(i\mid\mathcal{S}_{t})=\beta_{\mathrm{prior}}\bigl(f_{i,0}f_{i,1}+0.5f_{i,2}+0.5f_{i,3}+f_{i,7}-f_{i,6}\bigr)+g_{\psi}(\tilde{\mathbf{f}}_{i}\mid\tilde{\mathbf{F}}_{\mathcal{S}})-\operatorname{softplus}(\alpha_{\mathrm{age}})\,f_{i,5},$” 支持：集合条件效用打分公式
- **[S14]** §3.3 公式 (6) — “$\displaystyle\mathbf{E}_{k^{*}}$ | $\displaystyle\leftarrow\bigl[\mathbf{E}_{k^{*}}[:m/2]\;;\;\mathbf{E}_{K}[m/2:]\bigr],\qquad\tau_{\mathrm{last},k^{*}}\leftarrow t_{\mathrm{cand}},\qquad c_{\mathrm{rec},k^{*}}\leftarrow c_{\mathrm{rec},k^{*}}+1,$” 支持：BoundaryKeep 非混合链接操作
- **[S15]** §5.2 第 4 点（Decoupled Online Write Latency） — “SEU-Mem requires only $2.76$ – $3.09\text{ ms/frame}$ ( $\mathrm{P95}=3.74\text{ ms}$ , $KeyRec ( $7.93\text{ ms}$ , $\mathrm{P95}=15.32\text{ ms}$ ) by $2.6\times$ and attention-accumulating H2O ( $72.49\text{ ms}$ , $\mathrm{P95}=109.52\text{ ms}$ ) by $23\times$” 支持：SEU-Mem 在线写入延迟与效率对比
- **[S16]** §6.1 公式 (8) — “$\alpha(\mathcal{C}_{\mathrm{cue}})\leq\frac{m_{c}e^{\Delta}}{m_{c}e^{\Delta}+(B_{\mathrm{vis}}-m_{c})}.$” 支持：有界容量 softmax 稀释引理
- **[S17]** §6.2 第 1 点（Visual Displacement Dominates Multi-Choice QA） — “On Main-96, KeyRec’s $-14.58\text{ pp}$ total loss ( $95\%$ CI $[-22.40,-7.29]$ , $4$ recovered vs. $19$ new errors across $120$ questions) stems primarily from dropping visual slots to pay for text ( $\Delta_{\mathrm{trunc}}=-9.38\text{ pp}$ , $[-16.15,-3.12]$ ) and neutral sequence padding ( $\Delta_{\mathrm{pad}}=-4.17\text{ pp}$ )” 支持：多选 QA 上视觉位移主导关系文本损失
- **[S18]** §4.3 第 1 点（Substantial Internal State Gains） — “exact recurrence-count accuracy ( $c_{\mathrm{rec},k}=c^{*}$ ) surges from $44.17\%$ (Step-0) to $65.83\%$ (SEU-OR, MAE $1.400\to 0.813$ )” 支持：终端信用分配显著改善内部重现计数精度
- **[S19]** §7 Limitations 第 1 段 — “whether larger frozen decoders ( $7\text{B}$ – $72\text{B}$ ) or lightweight LoRA readout adapters resolve the semantic ‘same’ collapse on R3, narrow the multi-frame visual counting bottleneck on R2, and unlock the higher internal recurrence accuracy ( $65.83\%$ ) produced by SEU-OR remains an important open question” 支持：论文自述局限：更大解码器或适配器的影响是开放问题
- **[S20]** §7 Limitations 第 2 段 — “natural video streams contain smoother event boundaries where fixed cosine link thresholds ( $\geq 0.90$ ) may over-segment gradual camera pans or link repetitive backgrounds” 支持：论文自述局限：自然视频平滑边界下链接阈值鲁棒性未验证

**论文自述局限**

- 骨干固定为冻结 Qwen2.5-VL-3B-Instruct；更大冻结解码器（7B–72B）或轻量 LoRA 读出适配器能否解决 R3 语义“same”塌缩、缩小 R2 多帧计数瓶颈、释放 SEU-OR 的更高内部重现精度（65.83%），是开放问题。
- Main-96、Needle-48、T1-952 使用程序化渲染流以提供精确真值帧区间和重现计数；自然视频事件边界更平滑，固定余弦链接阈值（≥0.90）可能过分割渐进镜头运动或链接重复背景。
- 四步读出审计中 Δ_trunc、Δ_order、Δ_pad、Δ_sem 是精确顺序望远镜恒等式而非正交主效应；拼接聊天分词在 R_pad 与 R_rel 之间引入至多 1 token 的长度残差，Δ_sem 捆绑了关系提示文本与四个头向量。
- 反事实信用分配中 J_AND 与 I_OR 在冗余备份对上共享正支撑，top-8 对优先级保留未归一化载荷差异；SEU-Unnorm Prior 与归一化 SEU-Prior 的对比同时反映开发集校准的 τ_seg（0.01→0.005）和 β_prior（0.35→0.50）变化，纯学习效应只在相同归一化架构内（BestDev vs. Step-0）隔离。

**建议后续验证**

- 在更大冻结解码器（7B–72B）或 LoRA 读出适配器上复现 R3 状态反转与 R2 多帧计数审计，检验语义确认偏差和计数天花板是否随解码器规模缓解。
- 在自然视频流（非程序化渲染）上测试固定余弦链接阈值（≥0.90）的鲁棒性，特别是渐进镜头运动与重复背景场景。
- 对四步读出分解做正交化设计（如随机化分量顺序或独立消融），分离视觉截断、排序、填充与语义文本的独立贡献。
- 在真实流式部署（长时间连续监控、可穿戴设备）上实测端到端延迟与持久内存占用，验证 2.00 MiB 与 3 ms/帧写入延迟在边缘硬件上的可行性。
- 检验 SEU-Mem 与更大规模真实基准（超出 EgoSchema-500 和 StreamingBench-1375）的泛化，以及不同查询延迟分布下的表现。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
