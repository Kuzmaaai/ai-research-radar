# Bounded Visual-Token Memory for Streaming VLMs: Structural Priors, Granularity, and Readout Dilution

> 单篇精读 · SINGLE

**核心主张：**流式VLM视觉记忆受双预算约束：结构先验胜过终端信用分配，粒度与读出稀释决定收益。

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

把视觉语言模型（VLM）部署到连续视频流上——可穿戴助手、移动机器人、实时工作场所监控——会撞上一个硬系统约束：帧 $\mathbf{x}_{1},\mathbf{x}_{2},\dots,\mathbf{x}_{t}$ 按顺序到达，而用户查询 $q$ 直到某个未预告的查询步 $T_{q}$ 才出现。如果保留每个视觉 token，内存随 $t$ 线性增长、prefill 注意力随 $t$ 二次增长，很快耗尽边缘加速器内存。因此实用的流式 VLM 必须遵守一个双预算契约：整个流期间持久内存占用 $|\mathcal{M}_{t}|_{\mathrm{bytes}}\leq S_{\mathrm{bytes}}$，查询时暴露给多模态语言解码器的活跃 token 上下文 $B\leq B_{\max}$。

这篇论文值得读的地方不在于又提出一个缓存策略，而在于它把“在线写规则、时空粒度分配、查询时读出格式、冻结解码器上限”这四个常被混在一起的因素拆开做受控实验。作者在冻结的 Qwen2.5-VL-3B-Instruct 上，以 $2.00\text{ MiB}$ 持久状态上限和 $B\leq 512$ 活跃读出上限为硬约束，跑了超过 $280{,}000$ 次流式 QA 与诊断评估，得到三条经验规律：结构先验在在线保留上胜过稀疏终端信用分配；等字节的时空池化与策略机制强烈交互；存储保留与读出利用在有界上下文下解耦。

对读者而言，这篇论文的价值在于它给出了可审计的字节账本、可复现的混淆因素排查（非因果未来视野泄漏、顺序索引截断偏差、隐藏 $\tanh$ 饱和），以及一个明确的负面结论：在冻结 3B 解码器下，终端 QA 监督能显著改善内部记忆状态，却几乎不改变下游 QA 准确率。这些结论对任何做流式 VLM 记忆设计的人都有直接的工程含义。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于“流式视频理解中的有界视觉 token 记忆”这条线，具体位置在 post-projector 视觉 token 接口、LLM prefill 之前。它不修改解码器内部的注意力核，而是在视觉编码器与语言解码器之间设计一个显式、可审计的记忆架构 SEU-Mem，并把它与七条因果/非因果基线放在同一字节预算下对比。

*任务设定：输入、输出与成功标准*

| 要素 | 设定 |
| --- | --- |
| 输入 | 因果视频流 $\mathcal{V}=(\mathbf{x}_{1},\dots,\mathbf{x}_{T})$，每步一帧；冻结视觉编码器与空间合并器 $g_{\phi}$ 输出 post-projector token $\mathbf{X}_{t}\in\mathbb{R}^{m_{\mathrm{raw}}\times d}$（float16，$d=2048$；$56\times 56$ 时 $m_{\mathrm{raw}}=4$，$224\times 224$ 时 $m_{\mathrm{raw}}=64$） |
| 在线约束 | 流式阶段只能看到 $(\mathbf{X}_{t},t)$，严格零访问未揭示的查询 $q$、答案 $y^{*}$ 或总长度 $T$ |
| 输出 | 在未预告的查询步 $T_{q}$，读出算子 $\mathcal{R}$ 把 $\mathcal{M}_{T_{q}}$ 格式化为多模态上下文 $\mathcal{C}_{T_{q}}=\mathcal{R}(\mathcal{M}_{T_{q}},q)$，冻结解码器生成 $\hat{y}=\arg\max_{y}f_{\mathrm{dec}}(y\mid\mathcal{C}_{T_{q}},q)$ |
| 硬预算 | $\|\mathcal{M}_{t}\|_{\mathrm{bytes}}\leq S_{\mathrm{bytes}}=2\text{ MiB}\;(2{,}097{,}152\text{ B})$，$\|\mathcal{C}_{T_{q}}\|_{\mathrm{mem}}\leq B=512$ tokens |
| 成功标准 | 在四个诊断压力区（R1–R4）、EgoSchema-500、StreamingBench-1375、T1-952 上的多选/开放问答准确率，同时满足字节与活跃 token 上限 |

任务的核心张力是：在 $1{,}112$ 帧 $224\times 224$ 的流上，未压缩存储 post-projector token 需要 $1{,}112\times 64\times 2048\times 2=291{,}504{,}128\text{ B}$（$278.0\text{ MiB}$），而 $2.00\text{ MiB}$ 上限强制 $139{:}1$ 的压缩比。论文要回答的是：在这个压缩比下，什么样的在线写规则、时空粒度和读出格式能让保留下来的视觉证据真正转化为答案。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法大多从自回归语言缓存和离线视频压缩借启发式：滑动窗口与 attention-sink 缓存保住近期流畅性，但早期线索一旦离开局部视野就永久遗忘；累积注意力 heavy-hitter 规则和 core-set 聚类保留全局显著 token，却容易被高对比度背景干扰物吸引；基于相似度的原型合并、surprise 图和 novelty 门控缓存把重复帧压成混合向量，可能抹掉离散出现次数和状态反转锚点。同时，episodic 强化学习和反事实信用分配承诺直接从下游 QA 奖励学习长程保留策略。

更关键的是，这些设计在孤立基准上端到端评估时，四个不同机制被 routinely 混在一起：在线写规则（结构先验 vs 学习到的终端信用分配）、固定字节预算在每帧空间细节与历史槽数之间的时空分配、查询时把存储记忆映射到有界上下文窗口的读出接口、以及冻结 VLM 解码器本身的推理上限。如果不做严格的因果与字节记账控制，学习策略或元数据提示带来的表面增益可能来自低索引截断偏差、未来视野时间戳泄漏、活跃 token 数变化或选项顺序先验。

**前作/既有路线及其局限**

- 滑动窗口与 attention-sink 缓存（Xiao et al., 2024; Ge et al., 2024）：保住近期流畅性，但早期线索离开局部视野后永久遗忘。
- 累积注意力 heavy-hitter 规则（H2O, Zhang et al., 2023）与 core-set 聚类（InfiniPot-V, Kim et al., 2025）：保留全局显著 token，但易受高对比度背景干扰物影响。
- 相似度原型合并（MovieChat, Song et al., 2024）、surprise 图（SelectStream, Ge et al., 2026）、novelty 门控缓存（KeyRec, Chen et al., 2026b）：把重复帧压成混合向量，可能擦除离散出现次数与状态反转锚点。
- episodic RL 与反事实信用分配（Williams, 1992; Han et al., 2019）：承诺从下游 QA 奖励直接学长程保留策略，但终端监督只在数百上千次查询无关写决策之后才到达。
- 流式视频 KV 架构（ReKV、StreamMem、StreamingVLM、LiveVLM、RetentiveKV、DELTAS 等）：压缩层间 KV 状态或在线检索缓存块，但很少在严格字节对等下系统交叉策略机制与时空粒度。

> **缺口一句话**
>
> 现有流式 VLM 记忆研究把写规则、时空粒度、读出格式和冻结解码器上限混在一起评估，缺少在严格双预算与因果控制下逐因素隔离的机制性研究。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改的环节是 post-projector 视觉 token 接口，而不是解码器内部注意力核或视觉编码器。理由有三：第一，这个接口是任何下游 VLM 上下文预算都必须经过的公共瓶颈，在这里隔离出的规律具有跨架构的普适性；第二，冻结骨干让每一次准确率变化都只能归因于记忆状态、粒度或读出格式，而不是骨干权重；第三，字节账本可以精确到每个张量和标量，使“双预算契约”可审计。

具体做法是引入 Set-Conditioned Event-Evidence Utility Memory（SEU-Mem）：把记忆分成未压缩的近期 FIFO 缓冲区和离散历史事件库。每个历史槽把视觉 patch 嵌入与一个 $16$ 字节四标量时间头配对，记录起始时间、最近重现时间、离散重现次数和边界转移距离。在线写竞争在一个位置对称的 $K+1$ 集合上进行，并增加一个条件性的 BoundaryKeep 链接动作，保留初始和终端半槽 token 而不做有损向量平均，打分用有界 $[0,1]^{8}$ 查询无关集合特征。

> **改动逻辑**
>
> 论文不是去发明更复杂的写策略，而是先把评估环境里的三个混淆因素拆掉——非因果未来视野泄漏、顺序索引截断偏差、隐藏 $\tanh$ 特征饱和——然后发现一个零参数的结构先验就能匹配 10 种子反事实策略学习。换句话说，它改的是“如何隔离并度量写规则”这个环节，而不是“如何把写规则做得更花哨”。

> **借力点、代价与适用边界**
>
> 借力点：位置对称集合竞争消除了低索引槽的过度换出；$[0,1]^{8}$ 归一化把隐藏 $\tanh$ 饱和从 $93.75\%$ 降到 $0.00\%$；BoundaryKeep 用非混合拼接保留离散出现次数。代价：SEU-Mem 写延迟 $2.76$–$3.09\text{ ms/frame}$，高于 SlidingWindow 的 $0.39\text{ ms}$ 和 Uniform-Stream 的 $0.46\text{ ms}$，但远低于 H2O 的 $72.49\text{ ms}$。适用边界：结论建立在冻结 Qwen2.5-VL-3B-Instruct 和 $2.00\text{ MiB}$/$B\leq 512$ 双预算上；更大解码器或 LoRA 读出适配器能否解锁内部重现准确率，论文明确留作开放问题。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

SEU-Mem 把持久状态 $\mathcal{M}_{t}$ 分成三部分：滚动近期 FIFO 缓冲区 $\mathcal{R}_{t}$（$K_{\mathrm{rec}}$ 个未压缩帧，保证对即时场景的无损感知）、历史事件库 $\mathcal{E}_{t}=\{(\mathbf{E}_{k},\mathbf{h}_{k})\}_{k=0}^{K-1}$（$K$ 个离散事件槽，$\mathbf{E}_{k}\in\mathbb{R}^{m\times d}$），以及缓存最近一个溢出帧均值 token 的 $\mathbf{p}_{\mathrm{prev}}\in\mathbb{R}^{d}$（float16，$4{,}096\text{ B}$）。每个槽的四标量头 $\mathbf{h}_{k}=[\tau_{\mathrm{start},k},\tau_{\mathrm{last},k},c_{\mathrm{rec},k},d_{\mathrm{trans},k}]\in\mathbb{R}^{4}$ 占 $16\text{ B}$。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 在线流式 | 当前帧 post-projector token $\mathbf{X}_{t}\in\mathbb{R}^{m_{\mathrm{raw}}\times d}$ 与步数 $t$（零查询访问） | 更新后的持久状态 $\mathcal{M}_{t}=(\mathcal{R}_{t},\mathcal{E}_{t},\mathbf{p}_{\mathrm{prev}})$，满足 $\|\mathcal{M}_{t}\|_{\mathrm{bytes}}\leq 2\text{ MiB}$ |
| 查询时读出 | 查询 $q$ 与 $\mathcal{M}_{T_{q}}$ | 多模态上下文 $\mathcal{C}_{T_{q}}=\mathcal{R}(\mathcal{M}_{T_{q}},q)$，满足 $\|\mathcal{C}_{T_{q}}\|_{\mathrm{mem}}\leq 512$ tokens |
| 离线训练（仅训练流） | 训练对 $(q,y^{*})$ 与冻结 VLM 的金标答案对数似然 | 更新 $(\psi,\alpha_{\mathrm{age}})$ 与状态值基线 $V_{\omega}$（共 $2{,}603$ 可训练参数），不更新 VLM 权重 |

**从输入到输出的操作步骤**

1. **步骤 1：近期 FIFO 与溢出候选**：新帧 $\mathbf{X}_{t}$ 进入 $\mathcal{R}_{t}$；当 $\mathcal{R}_{t}$ 溢出时，最旧的近期帧 $\mathbf{X}_{\mathrm{old}}$（来自步 $t_{\mathrm{cand}}$）被转成候选槽 $\mathbf{E}_{\mathrm{cand}}\in\mathbb{R}^{m\times d}$。在 $224\times 224$ 下可选两种等字节历史表示：Full-Frame（$m=64$，$K=5$，共 $7$ 个时间点，$448$ 活跃 token，$\approx 1.85\text{ MiB}$）或 Salience-Plus-Mean Pooled（$m=16$，$K=23$ 得 Pool-496 共 $25$ 时间点 $496$ token $2{,}048{,}124\text{ B}$；$K=20$ 得 Pool-448 共 $22$ 时间点 $448$ token $1{,}850{,}952\text{ B}$）。
2. **步骤 2：显著性加均值池化与新颖性门**：池化时，给定 $\mathbf{X}_{\mathrm{old}}\in\mathbb{R}^{64\times d}$ 与帧均值 $\bar{\mathbf{x}}=\frac{1}{64}\sum_{u=1}^{64}\mathbf{X}_{\mathrm{old}}[u]$，选时间显著性 $s_{u}=\|\mathbf{X}_{\mathrm{old}}[u]-\mathbf{p}_{\mathrm{prev}}\|_{2}$ 最大的 $m-1=15$ 个空间 patch（并列按 patch 索引确定性打破），再把 $\bar{\mathbf{x}}$ 作为第 $16$ 个 token 追加。候选槽先过轻量段新颖性门 $1-\cos(\bar{\mathbf{e}}_{\mathrm{cand}},\mathbf{p}_{\mathrm{prev}})>\tau_{\mathrm{seg}}$（$\tau_{\mathrm{seg}}=0.005$，在不相交开发集上选），并更新 $\mathbf{p}_{\mathrm{prev}}\leftarrow\bar{\mathbf{e}}_{\mathrm{cand}}$。
3. **步骤 3：位置对称集合竞争与有界特征**：库满（$|\mathcal{E}_{t}|=K$）时，形成位置对称候选集 $\mathcal{S}_{t}=\{0,\dots,K\}$，含 $K$ 个驻留槽与索引 $K$ 的新候选。每个槽 $i$ 映射到严格因果、查询无关的单位区间特征 $\mathbf{f}_{i}\in[0,1]^{8}$：与 $\mathbf{p}_{\mathrm{prev}}$ 的余弦新颖性 $f_{i,0}$、与集合质心 $\bar{\boldsymbol{\mu}}_{\mathcal{S}}$ 的余弦新颖性 $f_{i,1}$、patch 范数 $f_{i,2}$、重现次数对数 $f_{i,3}$、边界转移距离 $f_{i,4}$、按当前步 $t$ 归一化的槽龄 $f_{i,5}$、最大成对余弦冗余 $f_{i,6}$、以及时间分离的局部 patch 分歧 $f_{i,7}$。
4. **步骤 4：集合条件效用与三种动作**：每个槽得到集合条件保留效用 $U_{\theta}(i\mid\mathcal{S}_{t})$，由解析结构先验、轻量残差 DeepSets 打分器 $g_{\psi}$（$2$ 层 $\tanh$ MLP，输入 $[\mathbf{f}_{i};\frac{1}{K+1}\sum_{j}\mathbf{f}_{j};\max_{j}\mathbf{f}_{j}]\in\mathbb{R}^{21}$，$2{,}442$ 在线参数）和非负年龄衰减组成。驱逐竞争给驻留槽 $i$ 与索引 $K$ 本身分配 logits $\ell_{i}=-U_{\theta}(i\mid\mathcal{S}_{t})/\tau_{\mathrm{act}}$（$\tau_{\mathrm{act}}=0.5$），对应 Replace$(i)$ 或 Discard$(K)$；另设 $k^{*}=\arg\max_{k}U_{\theta}(k\mid\mathcal{S}_{t})$ 的 Link$(k^{*})$ 动作，logit 为 $(U_{\theta}(k^{*}\mid\mathcal{S}_{t})+U_{\theta}(K\mid\mathcal{S}_{t}))/(2\tau_{\mathrm{act}})$。
5. **步骤 5：BoundaryKeep 非混合链接**：执行 Link$(k^{*})$ 时不做向量混合：$\mathbf{E}_{k^{*}}\leftarrow[\mathbf{E}_{k^{*}}[:m/2];\;\mathbf{E}_{K}[m/2:]]$，$\tau_{\mathrm{last},k^{*}}\leftarrow t_{\mathrm{cand}}$，$c_{\mathrm{rec},k^{*}}\leftarrow c_{\mathrm{rec},k^{*}}+1$，$d_{\mathrm{trans},k^{*}}\leftarrow\frac{1}{2}(1-\cos(\overline{\mathbf{E}_{k^{*}}[:m/2]},\overline{\mathbf{E}_{k^{*}}[m/2:]}))$。评估时确定性执行 $\arg\max_{a}\ell_{a}$；训练时从 $\pi_{\theta}(a\mid\mathcal{S}_{t})=\operatorname{softmax}(\boldsymbol{\ell})$ 采样。
6. **步骤 6：查询时读出**：在 $T_{q}$，$\mathcal{R}_{\mathrm{dir}}$ 把 $\mathcal{E}_{T_{q}}$ 按 $\tau_{\mathrm{start}}$ 排序后与 $\mathcal{R}_{T_{q}}$ 拼接（$B\leq 512$ 视觉 token），直接喂给冻结 VLM。论文还对比纯视觉 MMR 读出 $\mathcal{R}_{\mathrm{mmr}}$（$128$ token）和关系型读出 $\mathcal{R}_{\mathrm{rel}}$。

**公式**

```text
$U_{\theta}(i\mid\mathcal{S}_{t})=\beta_{\mathrm{prior}}\bigl(f_{i,0}f_{i,1}+0.5f_{i,2}+0.5f_{i,3}+f_{i,7}-f_{i,6}\bigr)+g_{\psi}(\tilde{\mathbf{f}}_{i}\mid\tilde{\mathbf{F}}_{\mathcal{S}})-\operatorname{softplus}(\alpha_{\mathrm{age}})\,f_{i,5}$
```

**白话：**白话解释：一个槽的保留效用 = 结构先验（新颖且非冗余的事件 $f_{i,0}f_{i,1}-f_{i,6}$、信息量 patch 范数 $f_{i,2}$、重现脉冲 $f_{i,3}$、时间分离的局部状态变化 $f_{i,7}$，权重 $\beta_{\mathrm{prior}}=0.5$）+ 轻量残差打分器 $g_{\psi}$ 的修正 − 非负年龄衰减（初始 $\alpha_{\mathrm{age}}=-4.0$）。令 $g_{\psi}\equiv 0$ 就得到零参数的确定性 SEU-Prior。

> **贯穿例子：蓝色三角形闪三次的 1,112 帧流**
>
> 考虑一个 $1{,}112$ 帧流，蓝色三角形在 $t\in\{140,410,790\}$ 闪三次，中间夹杂高对比度干扰环爆发，查询在 $T_{q}=1{,}112$。(1) $t=172$ 时，$t=140$ 的脉冲离开 $\mathcal{R}_{t}$，通过 $\tau_{\mathrm{seg}}$，作为槽 $k_{0}$ 进入 $\mathcal{E}_{t}$，头为 $\mathbf{h}_{k_{0}}=[140,140,1,0]$。(2) 后续干扰爆发成对余弦冗余 $f_{i,6}\approx 0.96$，把它们的先验效用压到 $U_{\theta}(k_{0})$ 以下，于是被丢弃或覆盖更旧的干扰槽。(3) 第二、三次脉冲离开 $\mathcal{R}_{t}$（$t_{\mathrm{cand}}\in\{410,790\}$）时，$\cos(\bar{\mathbf{e}}_{k_{0}},\bar{\mathbf{e}}_{K})\geq 0.90$ 且 $t_{\mathrm{cand}}-\tau_{\mathrm{last},k_{0}}\geq 15$ 激活 Link$(k_{0})$，$c_{\mathrm{rec},k_{0}}:1\to 2\to 3$，同时用 BoundaryKeep 保留初始（$t=140$）和最新（$t=790$）半槽视觉 token。(4) $T_{q}=1{,}112$ 时，$\mathcal{R}_{\mathrm{dir}}$ 把按 $\tau_{\mathrm{start}}$ 排序的 $\mathcal{E}_{T_{q}}$ 与 $\mathcal{R}_{T_{q}}$ 拼接（$B\leq 512$），直接喂给冻结 VLM。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：冻结 Qwen2.5-VL-3B-Instruct，硬约束 $|\mathcal{M}_{t}|_{\mathrm{bytes}}\leq 2.00\text{ MiB}$、$B\leq 512$。诊断套件在 $56\times 56$（$m_{\mathrm{raw}}=4$，$T=1{,}112$ 帧）上包括 Main-96（$96$ 条测试流，$120$ 道多选，覆盖 R1–R4 四个压力区）和 Needle-48（$48$ 条流，早期数字线索，开放数字生成）；$224\times 224$（$m_{\mathrm{raw}}=64$）上包括 EgoSchema-500、StreamingBench-1375 和 T1-952（$952$ 条四区压力流，$1{,}190$ 道题）。对比六条严格因果基线（Uniform-Stream、SlidingWindow、H2O、InfiniPot-V、SelectStream、KeyRec）加一条非因果 oracle-horizon 参考 Uniform-Prefix。学习臂跑 $10$ 个独立种子，报告 $10{,}000$ 次分层视频级 bootstrap $95\%$ 置信区间和种子间标准差。

*主结果摘录：$56\times 56$ Main-96 与 Needle-48（$\mathcal{R}_{\mathrm{dir}}$，$\leq 2.00\text{ MiB}$，$B\leq 512$）*

| 策略/机制臂 | Main-96 [95% CI] | Needle-48 | 参数/饱和 |
| --- | --- | --- | --- |
| Uniform-Stream | 27.08 [19.27, 35.42] | 35.42 | 0 / — |
| Uniform-Prefix（非因果 $T_{q}$） | 31.25 [22.92, 40.10] | 58.33 | 0 / — |
| SlidingWindow | 39.58 [30.73, 48.44] | 35.42 | 0 / — |
| H2O | 38.54 [30.73, 46.88] | 77.08 | 0 / — |
| InfiniPot-V | 30.21 [21.88, 38.54] | 79.17 | 0 / — |
| SelectStream | 42.19 [33.85, 50.52] | 79.17 | 0 / — |
| KeyRec（b1 fresh / b8 cache） | 43.23 / 39.58 | 81.25 | 0 / — |
| Truncated-Executor（0 bank writes） | 42.19 [34.38, 50.00] | 10.42 | 2,603 / — |
| SEU-Unnorm Prior（无界 $L_{2}$） | 38.02 [30.73, 45.31] | 35.42 | 0 / 93.8% |
| SEU-Prior（$[0,1]^{8}$ 归一化，0 参数） | 43.75 [35.42, 51.56] | 79.17 | 0 / 0.0% |
| SEU Step-0（$[0,1]^{8}$ 随机初始化，10s） | 40.78 [33.18, 48.23] (1.30) | 78.54 (3.68) | 2,603 / 0.0% |
| SEU-OR BestDev（10s） | 40.36 [32.71, 47.86] (2.23) | 78.33 (4.41) | 2,603 / 0.0% |
| SEU-Möbius BestDev（10s） | 39.58 [32.03, 47.08] (1.72) | 77.29 (4.55) | 2,603 / 0.0% |

数字解读：第一，零参数的 SEU-Prior 在 Main-96 上达到 $43.75\%$，比匹配缓存的 KeyRec（$39.58\%$）高 $+4.17\text{ pp}$，与 fresh-b1 KeyRec（$43.23\%$）持平，Needle-48 为 $79.17\%$。第二，Truncated-Executor 的 $42.19\%$ 是假象：它执行零次历史库写入，R4 近期区高达 $91.67\%$，但 Needle-48 崩到 $10.42\%$。第三，SEU-Unnorm 的 $38.02\%$ 与 $93.8\%$ 饱和说明特征尺度不归一化会让所有学习臂塌缩到不可区分的窄带。第四，10 种子终端信用分配（SEU-OR BestDev $40.36\%$、SEU-Möbius $39.58\%$）没有超过零参数 SEU-Prior，与 Step-0 的差在 $[-1.20,+0.30]\text{ pp}$ 内。

在 $224\times 224$ 上，等字节池化（$64\to 16$ token/槽，$7\to 25$ 时间点，写延迟 $3.09\text{ ms/frame}$）在 EgoSchema-500 上提升全部六个策略族（$+1.40$ 到 $+3.60\text{ pp}$；精确 $448$-token 对照 SEU-Pool-448 仍 $+3.00\text{ pp}$），在 T1-952 上提升离散槽策略（$+1.00$ 到 $+10.77\text{ pp}$）却降低原型合并策略（KeyRec $-2.05\text{ pp}$，SelectStream $-4.41\text{ pp}$）。存储从 $S=512$ 翻倍到 $1{,}024$ 使线索保留从 $30.94\%$ 升到 $40.83\%$，但直接读出 QA 因 softmax 稀释下降 $-7.61\text{ pp}$；纯视觉 MMR 读出（$128$ token）反而提升 $+3.12$ 到 $+7.81\text{ pp}$。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“零参数 SEU-Prior 在 Main-96 上达到 43.75% 并匹配 fresh-b1 KeyRec”；S2 支持“消除 $\tanh$ 饱和后零参数先验匹配 10 种子反事实学习”；S3 支持“存储翻倍提升线索保留但直接读出 QA 下降”。

> **读数字前先看条件**
>
> 所有主结果都在冻结 Qwen2.5-VL-3B-Instruct、$2.00\text{ MiB}$ 持久上限、$B\leq 512$ 活跃读出上限下取得；Main-96/Needle-48/T1-952 是程序化渲染流，EgoSchema-500 与 StreamingBench-1375 才是真实视频。KeyRec 同时报告 fresh-b1 与共享 b8 float16 缓存两种编码，比较时必须对齐缓存条件。Truncated-Executor 的高 Main-96 分数来自零历史写入的读出稀释规避，不是记忆能力。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **特征尺度归一化（$[0,1]^{8}$ vs 无界 $L_{2}$）** ｜ 状态：已报告
  - 设置：SEU-Unnorm 用原始成对欧氏槽距离替代有界 patch 分歧 $f_{i,7}$；SEU-Prior 用 Eq. (4) 把八个特征映射到 $[0,1]^{8}$
  - 结果：隐藏 $\tanh$ 饱和从 $93.75\%$ 降到 $0.00\%$；零参数 SEU-Prior 从 $38.02\%$ 升到 $43.75\%$（Main-96），Needle-48 从 $35.42\%$ 升到 $79.17\%$；线索保留从 $29.90\%$ 升到 $65.28\%$
  - 判断：特征尺度归一化是消除学习臂塌缩、释放结构先验的关键设计
- **终端信用分配（SEU-OR / SEU-Möbius vs Step-0）** ｜ 状态：已报告
  - 设置：10 种子离线策略梯度与反事实效用学习，比较 LOO 一阶与 OR/Möbius 二阶项
  - 结果：内部重现计数精确率从 $44.17\%$ 升到 $65.83\%$（SEU-OR），MAE $1.400\to 0.813$；配对线索保留 $21.25\%\to 35.00\%$；但下游 QA 变化在 $[-1.20,+0.30]\text{ pp}$ 内（SEU-OR $-0.42\text{ pp}$，$p=0.6172$）
  - 判断：终端 QA 监督显著改善内部记忆状态，但被冻结 3B 解码器瓶颈和干扰物过度链接抵消，未转化为下游 QA 增益
- **顺序索引截断偏差（Truncated-Executor）** ｜ 状态：已报告
  - 设置：动作头按库索引顺序截断候选竞争或打破平局
  - 结果：顺序索引截断把 $25.35\%$ 的写入集中到最低四分之一槽（随机置换下 $5.95\%$，TVD $=0.479$）；评估时执行零次历史库写入，Main-96 $42.19\%$ 但 Needle-48 $10.42\%$
  - 判断：位置对称 $(K+1)$ 集合竞争是消除该病理的必要设计
- **非因果未来视野泄漏（Uniform-Prefix vs Uniform-Stream）** ｜ 状态：已报告
  - 设置：Uniform-Prefix 用未来知识 $T_{q}$ 均匀划分 $[1,T_{q}]$；Uniform-Stream 严格因果
  - 结果：Main-96 从 $27.08\%$ 升到 $31.25\%$（$+4.17\text{ pp}$），Needle-48 从 $35.42\%$ 升到 $58.33\%$（$+22.91\text{ pp}$）
  - 判断：时间特征必须只用当前步 $t$ 归一化，否则产生非因果泄漏
- **BoundaryKeep 链接动作（NoLink 消融）** ｜ 状态：材料缺失
  - 设置：在无界特征饱和条件下比较含/不含 Link 动作的臂
  - 结果：NoLink 与 Full 在 Main-96 上同为 $38.02\%$/$37.81\%$ 窄带，Needle-48 同为 $35.42\%$–$35.83\%$；在归一化条件下 Table 4 报告 SEU-NoLink（10s）$\mathcal{R}_{\mathrm{dir}}$ 为 $38.02\%$
  - 判断：在饱和条件下 Link 动作的独立贡献被掩盖；归一化条件下的完整 Link 消融结果材料未单独给出
- **读出格式消融（$\mathcal{R}_{\mathrm{dir}}$ / $\mathcal{R}_{\mathrm{snap}}$ / $\mathcal{R}_{\mathrm{mmr}}$ / $\mathcal{R}_{\mathrm{rel}}$）** ｜ 状态：已报告
  - 设置：在 $4{,}032$ 个存档快照上比较四种读出算子，并用四步望远镜分解 $\mathcal{R}_{\mathrm{rel}}-\mathcal{R}_{\mathrm{dir}}=\Delta_{\mathrm{trunc}}+\Delta_{\mathrm{order}}+\Delta_{\mathrm{pad}}+\Delta_{\mathrm{sem}}$
  - 结果：Main-96 上 KeyRec 的 $-14.58\text{ pp}$ 主要来自视觉槽截断 $\Delta_{\mathrm{trunc}}=-9.38\text{ pp}$ 和填充 $\Delta_{\mathrm{pad}}=-4.17\text{ pp}$；Needle-48 上 $\Delta_{\mathrm{sem}}=-62.50\text{ pp}$ 来自数字词法干扰；$\mathcal{R}_{\mathrm{mmr}}$ 使 KeyRec 升到 $46.35\%$（$+3.12\text{ pp}$）
  - 判断：在预算内花 token 在关系文本和头向量上会通过视觉位移和数字干扰伤害 QA；纯视觉 MMR 读出更优
- **冻结 3B 解码器上限（离线 oracle 审计）** ｜ 状态：已报告
  - 设置：直接喂入 ground-truth 事件帧（Oracle-Center / Oracle-FullSpan）与零帧 NoVideo 对照，并交换选项顺序
  - 结果：R3 状态反转在所有模式下均为 $50.00\%$，交换选项后 'A' 预测从 $100\%$ 降到 $0\%$ 而语义 'same' 保持 $100\%$；R2 计数在 Oracle-FullSpan 下仅 $28.99\%$（$224\times 224$），比 NoVideo $20.17\%$ 高 $8.82\text{ pp}$
  - 判断：R3 的 $50\%$ 地板是冻结 3B 解码器的语义确认偏差，R2 计数受多帧视觉计数上限约束，不是流式驱逐失败
- **更大解码器或 LoRA 读出适配器** ｜ 状态：不适用
  - 设置：论文固定冻结 Qwen2.5-VL-3B-Instruct，未测试 $7\text{B}$–$72\text{B}$ 或 LoRA 适配器
  - 结果：论文明确将其列为开放问题
  - 判断：该组件在本文设定下不存在，谈不上消融

分析：消融结果呈现清晰的分层结构。最底层是评估卫生——非因果泄漏、顺序截断、特征饱和——不消除它们，任何策略比较都不可信；论文用 $93.75\%\to 0.00\%$ 的饱和消除和 $25.35\%$ 的写入集中度量化了这些混淆。中间层是写规则：零参数结构先验已经足够好，10 种子终端信用分配虽然把内部重现计数精确率从 $44.17\%$ 提到 $65.83\%$，但下游 QA 变化不超过 $1.20\text{ pp}$，原因是单次延迟终端标量跨过 $>1{,}000$ 次写步无法克服冻结解码器瓶颈，且鼓励 Link 会同时链接重复背景干扰物（$99.4\%$ 的库槽最新端点落在目标窗口外，全局 $\max_{k}c_{\mathrm{rec},k}$ MAE 从 $8.91$ 膨胀到 $14.72$–$16.03$）。最上层是读出与解码器：存储保留与读出利用解耦，softmax 稀释和文本诱导的视觉/词法干扰决定保留的证据能否变成答案。

**论文自述局限（§7 Limitations）**

- 骨干固定为冻结 Qwen2.5-VL-3B-Instruct；更大冻结解码器（$7\text{B}$–$72\text{B}$）或轻量 LoRA 读出适配器能否解决 R3 语义 'same' 塌缩、缩小 R2 多帧计数瓶颈、解锁 SEU-OR 的更高内部重现准确率（$65.83\%$），仍是开放问题。
- Main-96、Needle-48、T1-952 使用程序化渲染流以提供精确 ground-truth 帧区间和重现计数；自然视频流事件边界更平滑，固定余弦链接阈值（$\geq 0.90$）可能对渐进镜头平移过度分段或链接重复背景。
- 四步读出审计中 $\Delta_{\mathrm{trunc}},\Delta_{\mathrm{order}},\Delta_{\mathrm{pad}},\Delta_{\mathrm{sem}}$ 构成精确顺序望远镜恒等式而非正交主效应；拼接聊天分词在 $\mathcal{R}_{\mathrm{pad}}$ 与 $\mathcal{R}_{\mathrm{rel}}$ 之间引入至多 $1$ token 序列长度残差，且 $\Delta_{\mathrm{sem}}$ 把关系提示文本与四个头向量捆绑在一起。
- 反事实信用分配中 $J_{\mathrm{AND}}$ 与 $I_{\mathrm{OR}}$ 在冗余备份对上共享正支撑，top-$8$ 对优先级保留未归一化载荷差异；SEU-Unnorm Prior 与归一化 SEU-Prior 的比较同时反映开发集校准的 $\tau_{\mathrm{seg}}$（$0.01\to 0.005$）和 $\beta_{\mathrm{prior}}$（$0.35\to 0.50$）变化，纯学习效应只在相同归一化架构内（BestDev vs Step-0）隔离。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在 $2.00\text{ MiB}$ 持久上限与 $B\leq 512$ 活跃读出上限下，消除非因果视野泄漏、顺序索引截断和隐藏 $\tanh$ 饱和（$93.75\%\to 0.00\%$）后，零参数 SEU-Prior 在 Main-96 达 $43.75\%$、T1-952 达 $33.72\%$、EgoSchema-500 达 $47.20\%$，匹配或超过 10 种子离线反事实策略学习。
- 10 种子终端信用分配把内部重现计数精确率从 $44.17\%$ 提到 $65.83\%$，但下游 QA 变化在 $[-1.20,+0.30]\text{ pp}$ 内，被冻结 3B 解码器瓶颈和干扰物过度链接抵消。
- 等字节空间到时间池化（$64\to 16$ token/槽，$7\to 25$ 时间点，$3.09\text{ ms/frame}$）在 EgoSchema-500 上提升全部六个策略族（$+1.40$ 到 $+3.60\text{ pp}$，精确 $448$-token 对照 $+3.00\text{ pp}$），在 T1-952 上提升离散槽策略（$+1.00$ 到 $+10.77\text{ pp}$）却降低原型合并策略（KeyRec $-2.05\text{ pp}$，SelectStream $-4.41\text{ pp}$）。
- 存储从 $S=512$ 翻倍到 $1{,}024$ 使线索保留从 $30.94\%$ 升到 $40.83\%$，但直接读出 QA 因 softmax 稀释下降 $-7.61\text{ pp}$；纯视觉 MMR 读出（$128$ token）提升 $+3.12$ 到 $+7.81\text{ pp}$；预算内关系文本通过视觉位移（$\Delta_{\mathrm{trunc}}=-9.38\text{ pp}$）和数字词法干扰（$\Delta_{\mathrm{sem}}=-62.50\text{ pp}$）伤害 QA。
- 离线 oracle 审计表明 R3 的 $50\%$ 地板是冻结 3B 解码器的语义确认偏差（交换选项后语义 'same' 保持 $100\%$），R2 多帧计数在 Oracle-FullSpan 下仅 $28.99\%$（$224\times 224$）。

**结论成立的条件**

- 骨干固定为冻结 Qwen2.5-VL-3B-Instruct，不更新 VLM 权重。
- 硬双预算：$|\mathcal{M}_{t}|_{\mathrm{bytes}}\leq 2.00\text{ MiB}$，$B\leq 512$ 活跃读出 token。
- 在线阶段严格因果，零访问查询 $q$、答案 $y^{*}$ 或总长度 $T$。
- Main-96、Needle-48、T1-952 是程序化渲染流，提供精确 ground-truth 帧区间和重现计数；EgoSchema-500 与 StreamingBench-1375 是真实视频。
- 学习臂结果基于 10 个独立种子（$\{1001,\dots,1010\}$）和 $10{,}000$ 次分层视频级 bootstrap 置信区间。

**仍不确定或未覆盖的部分**

- 更大冻结解码器（$7\text{B}$–$72\text{B}$）或 LoRA 读出适配器能否解决 R3 语义 'same' 塌缩、缩小 R2 计数瓶颈、解锁 SEU-OR 的 $65.83\%$ 内部重现准确率，论文未测试。
- 自然视频流中固定余弦链接阈值（$\geq 0.90$）对渐进镜头平移和重复背景的行为，论文未报告。
- 四步读出分解是顺序望远镜恒等式而非正交主效应，$\Delta_{\mathrm{sem}}$ 捆绑了关系提示文本与四个头向量，各因素的独立贡献未完全分离。
- SEU-Unnorm Prior 与归一化 SEU-Prior 的比较同时改变了 $\tau_{\mathrm{seg}}$ 和 $\beta_{\mathrm{prior}}$，纯归一化效应与超参校准效应未完全解耦。
- BoundaryKeep Link 动作在归一化条件下的完整独立消融结果，材料未单独给出。

> **带走一句话**
>
> 在冻结 3B 解码器和严格双预算下，流式 VLM 视觉记忆的收益主要来自消除评估混淆、用零参数结构先验替代稀疏终端信用分配、以及把存储保留与读出利用解耦——而不是把写策略学得更复杂。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.1 表 1 — “SEU-Prior ( $[0,1]^{8}$ norm, 0-param) | 43.75 [35.42, 51.56] | 37.50 | 16.67 | 50.00 | 70.83 | 79.17 | 0 / 0.0%” 支持：零参数 SEU-Prior 在 Main-96 上达到 43.75%、Needle-48 达到 79.17%，且隐藏 tanh 饱和为 0.0%
- **[S2]** §1 Introduction 第 5 段 — “10-seed counterfactual learning raises internal recurrence exactness (44.17% -> 65.83%) yet shifts QA by <= 1.20 pp” 支持：10 种子反事实学习显著提升内部重现计数精确率，但下游 QA 变化不超过 1.20 pp
- **[S3]** §1 Introduction 第 5 段 — “doubling storage (S=512 -> 1,024) raises cue retention (30.94% -> 40.83%) but drops QA by -7.61 pp via softmax dilution” 支持：存储翻倍提升线索保留但直接读出 QA 因 softmax 稀释下降 7.61 pp
- **[S4]** §4.2 第 2 小节 — “sequential index truncation concentrates $25.35\%$ of all writes into the lowest quarter of slots versus $5.95\%$ under random slot permutation” 支持：顺序索引截断把 25.35% 的写入集中到最低四分之一槽，随机置换下仅 5.95%
- **[S5]** §4.2 第 3 小节 — “Mapping all eight features into $[0,1]^{8}$ via Eq. (4) reduces hidden $\tanh$ saturation to $0.00\%$ on identical resident states” 支持：把八个特征映射到 [0,1]^8 把隐藏 tanh 饱和从 93.75% 降到 0.00%
- **[S6]** §5.2 第 1 小节 — “at exact $448$ -token readout parity across all $500/500$ videos, SEU-Pool-448 gains $+3.00\text{ pp}$ over Full-Frame ( $46.80\%$ vs. $43.80\%$” 支持：精确 448-token 读出对等下，池化仍带来 +3.00 pp 增益，证明收益来自时间视野扩展而非额外读出 token
- **[S7]** §5.2 第 3 小节 — “KeyRec drops $-2.05\text{ pp}$ ( $95\%$ CI $[-3.62,-0.47]$ , cue retention $75.6\%\to 58.5\%$ , $1{,}000$ -frame offset retention $98.3\%\to 45.6\%$ ) and SelectStream drops $-4.41\text{ pp}$” 支持：T1-952 上原型合并策略在池化下退化：KeyRec -2.05 pp，SelectStream -4.41 pp
- **[S8]** §6.2 表 4 — “Main-96: KeyRec | 43.23 | 38.02 | 46.35 | $-$ 9.38 | +0.52 | $-$ 4.17 | $-$ 1.56” 支持：KeyRec 在关系型读出下的损失主要来自视觉槽截断（-9.38 pp）和填充（-4.17 pp），而非语义替换（-1.56 pp）
- **[S9]** §6.2 表 4 — “Needle-48: KeyRec | 81.25 | 81.25 | 81.25 | 0.00 | 0.00 | 0.00 | $-$ 62.50” 支持：Needle-48 上关系型读出触发 -62.50 pp 的数字词法干扰，而截断/顺序/填充均为 0.00
- **[S10]** §6.3 表 5 — “Oracle-FullSpan (all GT event frames) | 43.70 / 55.46 | 28.99 / 31.51 | 0.992 | 50.00 / 50.00 | 100 $\to$ 0 (100%)” 支持：即使喂入全部 ground-truth 事件帧，R2 计数仅 28.99%，R3 状态反转仍为 50.00% 且语义 'same' 保持 100%
- **[S11]** §4.2 第 1 小节 — “merely knowing the terminal frame index $T_{q}$ in advance inflates Main-96 accuracy from $27.08\%$ to $31.25\%$ ( $+4.17\text{ pp}$ ) and Needle-48 accuracy from $35.42\%$ to $58.33\%$ ( $+22.91\text{ pp}$ )” 支持：非因果未来视野泄漏可把 Needle-48 准确率抬高 22.91 pp，必须用当前步 t 归一化时间特征
- **[S12]** §5.2 第 4 小节 — “SEU-Mem requires only $2.76$ – $3.09\text{ ms/frame}$ ( $\mathrm{P95}=3.74\text{ ms}$” 支持：SEU-Mem 写延迟 2.76–3.09 ms/frame，远低于 H2O 的 72.49 ms/frame
- **[S13]** §4.3 第 1 小节 — “exact recurrence-count accuracy ( $c_{\mathrm{rec},k}=c^{*}$ ) surges from $44.17\%$ (Step-0) to $65.83\%$ (SEU-OR, MAE $1.400\to 0.813$ )” 支持：终端信用分配把内部重现计数精确率从 44.17% 提升到 65.83%，MAE 从 1.400 降到 0.813
- **[S14]** §4.3 第 2 小节 — “SEU-OR BestDev differs from Step-0 on Main-96 by $-0.42\text{ pp}$ ( $95\%$ seed CI $[-1.77,+0.89]$ , exact sign-flip $p=0.6172$ , $91.75\%$ per-question prediction agreement)” 支持：SEU-OR BestDev 与 Step-0 在 Main-96 上仅差 -0.42 pp，统计不显著
- **[S15]** §3.1 公式 (1) — “$|\mathcal{M}_{t}|_{\mathrm{bytes}}\leq S_{\mathrm{bytes}}=2\text{ MiB}\;\;(2{,}097{,}152\text{ B}),\qquad|\mathcal{C}_{T_{q}}|_{\mathrm{mem}}\leq B=512\text{ tokens},$” 支持：双预算契约：持久状态不超过 2 MiB，活跃读出不超过 512 token

**论文自述局限**

- 骨干固定为冻结 Qwen2.5-VL-3B-Instruct；更大冻结解码器（7B–72B）或轻量 LoRA 读出适配器能否解决 R3 语义 'same' 塌缩、缩小 R2 多帧计数瓶颈、解锁 SEU-OR 的更高内部重现准确率（65.83%），仍是开放问题。
- Main-96、Needle-48、T1-952 使用程序化渲染流以提供精确 ground-truth 帧区间和重现计数；自然视频流事件边界更平滑，固定余弦链接阈值（>= 0.90）可能对渐进镜头平移过度分段或链接重复背景。
- 四步读出审计中 Δ_trunc、Δ_order、Δ_pad、Δ_sem 构成精确顺序望远镜恒等式而非正交主效应；拼接聊天分词在 R_pad 与 R_rel 之间引入至多 1 token 序列长度残差，且 Δ_sem 把关系提示文本与四个头向量捆绑在一起。
- 反事实信用分配中 J_AND 与 I_OR 在冗余备份对上共享正支撑，top-8 对优先级保留未归一化载荷差异；SEU-Unnorm Prior 与归一化 SEU-Prior 的比较同时反映开发集校准的 τ_seg（0.01->0.005）和 β_prior（0.35->0.50）变化，纯学习效应只在相同归一化架构内（BestDev vs Step-0）隔离。

**建议后续验证**

- 在更大冻结解码器（如 7B–72B）或 LoRA 读出适配器上复现 R2 计数与 R3 状态反转审计，检验语义确认偏差和多帧计数上限是否随解码器规模缓解。
- 在自然视频流（非程序化渲染）上测试固定余弦链接阈值（>= 0.90）对渐进镜头平移和重复背景的行为，必要时引入自适应阈值。
- 设计正交化的读出消融（而非顺序望远镜恒等式），把关系提示文本与头向量、序列填充与视觉截断的独立贡献分开度量。
- 在归一化特征条件下单独消融 BoundaryKeep Link 动作，量化其对离散重现计数和下游 QA 的独立贡献。
- 在相同归一化架构和相同超参（τ_seg、β_prior）下重新比较 SEU-Unnorm 与 SEU-Prior，把特征尺度效应与超参校准效应解耦。
- 在更多真实流式基准和更长视频流（超过 1,112 帧）上验证 2.00 MiB / B<=512 双预算下的结论是否外推。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
