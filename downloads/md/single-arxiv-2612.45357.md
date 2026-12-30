# RISTO and Intraday Context: Factored Order Book Tokenization and Session Memory for Predicting Limit Order Book Mid-Price Direction

> 单篇精读 · SINGLE

**核心主张：**RISTO 因子化订单簿分词与日内状态记忆：表示与记忆的受控消融

- 作者：Jeremias Shadbolt、Henri Hansen、Juho Kanniainen
- 机构：未注明
- 发布时间：2026-12-29
- 来源：arXiv preprint · cs.CE
- 方向：Agentic AI / LLM 基础
- 任务：Agentic AI · arXiv cs.CE
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.45357v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

限价订单簿（LOB）中间价方向预测是市场微观结构的经典问题：信号噪声比低、非平稳、事件到达时间不规则。论文把问题拆成两个可独立检验的环节——输入表示（怎么把一条事件和它前后的订单簿变成模型输入）和时间建模（模型能不能记住同一交易日内更早的窗口）。这两个环节在既有工作里常被混在一起比较，导致“提升来自哪里”说不清。

论文值得读的地方在于它用受控消融把两件事分开：固定下游分类器（LSTM 或 Transformer）只换输入，回答表示问题；固定 RISTO 只换下游模型，回答记忆问题。同时它把校准（ECE、MCE、Brier、NLL）、选择性预测和推理延迟与判别力（macro-F1、MCC）一起报告——对按置信度决定仓位或过滤信号的交易系统，这些指标和准确率同等重要。

数据是 LOBSTER 事件级数据，覆盖 AAPL、TSLA、NVDA 共 94 个交易日（2025-10-01 至 2026-02-13），按时间顺序划分为 75 训练 / 9 验证 / 10 测试天。预测视野以事件数计，h∈{10,20,50,100}。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于“金融时序表示学习 + 序列记忆机制”这条线，挂在 Agentic AI / arXiv cs.CE 下，但方法本身是标准的监督分类与受控消融，不涉及智能体决策循环。它要完成的具体任务是：给定一条 LOB 事件及其事件前订单簿，预测 h 个事件之后中间价相对当前中间价的方向（涨/跌/平）。

*任务设定：输入、输出与成功标准*

| 要素 | 设定 |
| --- | --- |
| 输入 | 事件流 e_i=(τ_i, m_i, B_i)：纳秒时间戳、消息(type, side, price, size)、事件前 10 档订单簿；窗口 T=512 事件，每个窗口对最后一个事件做一次预测 |
| 输出 | 三分类标签 y_{i,h}：相对收益 r_{i,h}=(p_{i+h}-p_i)/p_i 超过对称死区 θ_h 为 up/down，否则 neutral；p_i 取事件后中间价 |
| 成功标准 | 判别力 macro-F1 与 MCC；校准 ECE/MCE/Brier/NLL；选择性预测的覆盖率与保留集 macro-F1；单序列推理延迟 |
| 评估单元 | 12 个资产×视野单元（3 资产 × 4 视野），每配置 8 个随机种子取均值 |

标签阈值 θ_h 在训练天上按“三类等分”标定；但中间价以半跳步长变动，短视野下大量样本不变，因此当超过三分之一训练样本中间价不变时（所有资产 h∈{10,20}，AAPL 与 NVDA 的 h=50），取 θ_h=0，此时 neutral 仅表示中间价未动。实际 neutral 占比在 h=10 时为 68.5%–79.1%，只有 h=100 以及 TSLA 的 h=50 达到三等分。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有 LOB 预测方法大多把订单簿当作标准化张量喂给网络（DeepLOB 式），或把整条消息映射到联合词表的一个 token（LOBERT 式）。论文指出，这些做法没有同时处理 LOB 事件的三条统计性质：事件是 type/side/price/size 的复合体，联合词表必须枚举组合而非分别学习各字段效应；订单量和距中间价的距离重尾，均匀分箱把分辨率浪费在稀疏区，而任何离散化都丢精度；价格的意义主要在相对当前中间价，而中间价水平跨日漂移。

时间建模方面，这些模型对每个固定窗口独立分类，丢弃同一交易日内更早的一切信息。但波动率在日内和跨日聚集，订单流与流动性在事件时间上是长记忆过程，当前状态的信息可能超出单个窗口。已有记忆增强架构在长上下文语言建模、增量文档/对话、视频理解中有效，但尚未在事件级 LOB 预测上做受控比较，尤其是测试时训练（TTT）神经记忆——推理时用梯度下降更新部分权重——在 LOB 上是否值得其代价，没有答案。

**既有路线及其局限**

- DeepLOB 式原始张量：只喂标准化 10 档订单簿，完全省略消息流——看到簿的状态却看不到改变它的那条事件。
- LOBERT 式联合词表：每条消息一个 token，固定价格/成交量网格，价格从对手方最优报价量起，时间只作为位置（连续时间 RoPE）——组合枚举、离散化丢精度、时间信息弱。
- 固定窗口独立分类：每个 512 事件窗口单独预测，不携带跨窗口状态——日内更早的 regime 信息被丢弃。
- 记忆增强/测试时训练：在语言与视频任务上有效，但在 LOB 事件级预测上缺少与廉价跨窗口状态（循环状态、检索缓存）的受控对比。

> **缺口一句话**
>
> 既有工作没有在固定下游模型的条件下，把“输入表示”和“日内记忆”分开检验，也没有同时报告校准、选择性预测与推理成本——因此不知道提升来自信息、编码还是记忆，也不知道更贵的记忆机制是否值得。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“输入表示”和“跨窗口状态”这两个环节，而不是换更大的下游模型或做端到端预训练。理由来自消融设计本身：如果固定 LSTM/Transformer 只换输入，表示差异就能被干净归因；如果固定 RISTO 只换下游模型，记忆差异就能被干净归因。反过来，如果同时改模型和输入，任何提升都无法拆解。

> **改动逻辑**
>
> RISTO 把每条事件拆成三股流：五个离散字段各自查表后相加（22 个字段向量替代 768 行联合词表）、六个连续特征（含分箱内残差与对数压缩的事件间隔）、以及 10 档订单簿经共享逐层 MLP + 以事件为 query 的交叉注意力编码。核心思路是“把结构先验写进输入，让下游模型不必自己学”：字段可加、价格相对中间价、重尾量做 PLGS 压缩、簿档位可交换。记忆方面，最便宜的方案——把 LSTM 隐状态跨窗口携带——被作为主假设，检索缓存和 TTT 作为更贵的对照。

> **借力点、代价与适用边界**
>
> 借力点：字段因子化借用词嵌入/因子分解机的可加组合思想；分箱+残差借用表格深度学习的数值特征编码；逐层共享 MLP 借用 DeepSets 的置换先验；PLGS 借用 LOBERT 的分段缩放并改为对数尾；TTT 记忆借用 Titans 的写规则与 titans-pytorch 实现。代价：RISTO 嵌入每 512 事件窗口 2.94 ms，是 LOBERT 的 1.16 ms 的约 2.5 倍，批处理下 LSTM 吞吐降约三分之一、峰值显存翻倍以上；TTT 模型慢 7–25 倍。适用边界：事件时间短视野（h≤100）、三个流动性好的美股、单一数据商；论文明确把固定墙钟视野排除在范围外。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分两层。第一层是 RISTO 分词器：把事件 e_i 和事件前订单簿 B_{i-1} 映射成 [B,T,D] 的嵌入序列。第二层是八个下游模型：两个无状态基线（Transformer、LSTM）、两个携带跨窗口状态的基线（Stateful LSTM、Memory-bank LSTM）、四个测试时训练神经记忆变体（PMT-Pure、PMT、PMT-Stacked、PMT-Recall）。所有模型共享 RISTO 嵌入、线性三分类头和加权交叉熵损失。

*输入与输出*

| 环节 | 内容 |
| --- | --- |
| 输入 | 事件 e_i=(τ_i, m_i, B_i)：消息(type, side, price, size) + 事件前 10 档簿；窗口 T=512 事件 |
| RISTO 输出 | 三股流：5 个离散字段嵌入之和 z_i；连续向量 c_t∈R^6；逐层簿张量 B_t∈R^{L×4}；融合后事件嵌入 h_t∈R^D |
| 下游输出 | 每个窗口最后一个事件的三类概率（up/down/neutral） |
| 状态（有状态模型） | LSTM 隐/细胞状态；记忆库 ≤N 个窗口摘要；TTT 记忆 MLP 权重、动量与旋转时钟；每日开盘重置 |

**RISTO 分词流程**

1. **字段因子化**：五个离散字段 side、type、price bin、volume bin、round-lot flag，基数 (2,4,6,8,2)。每个字段一张嵌入表，事件 token 为五表查得向量之和 z_i。22 个字段向量替代 768 行联合词表（d=256 时 5,632 对 196,608 参数）。
2. **分位数分箱 + 有界残差**：价格与成交量分箱边界取各标的训练数据的经验分位数（价格 6 箱、成交量 8 箱），并额外输出值在箱内的位置残差 u^p、u^v，截断到 [-1,1]。粗箱省参数，残差保留箱内分辨率。
3. **中间价相对化与压缩**：消息价格以相对事件前中间价的有符号跳数度量，簿报价以距同一中间价的跳数度量；跳数距离经 PLGS 压缩（ν_s=10, ν_max=20），成交量经 log(1+v) 压缩。
4. **逐层簿编码**：10 档订单簿每档是四维向量（ask/bid 距中间价的 PLGS 跳数 + 各自 log 量），经共享权重的逐层 MLP，再以事件嵌入为 query、各档为 key/value 做交叉注意力，输出残差加到融合嵌入上。
5. **连续通道与融合**：连续通道六维：价格残差、成交量残差、对数压缩事件间隔、PLGS 价差、超出最优买卖价的带符号距离。离散与连续嵌入各自 RMS 归一化后拼接、经 MLP 融合，再加簿编码残差并 RMS 归一化，得到下游输入。

**公式**

```text
$z_{i}=e^{\text{side}}_{\kappa^{\text{side}}_{i}}+e^{\text{type}}_{\kappa^{\text{type}}_{i}}+e^{\text{pb}}_{\kappa^{\text{pb}}_{i}}+e^{\text{vb}}_{\kappa^{\text{vb}}_{i}}+e^{\text{rd}}_{\kappa^{\text{rd}}_{i}}$
```

**白话：**一条事件的离散 token 是五个字段各自查表得到的向量之和。κ^f_i 是事件 i 在字段 f 上的编码。可加意味着每个字段的效应不随其他字段变化——大成交量在最优价和五跳之外都加同一个向量；跨字段交互只能靠后面的非线性融合 MLP 和簿注意力去学。

**公式**

```text
$u^{\text{p}}=\operatorname{sign}(\Delta)\,\operatorname{clip}\!\left(\frac{|x|-c_{k}}{w_{k}},\,-1,\,1\right)$
```

**白话：**价格残差 u^p 表示值 x=PLGS(Δ) 在其所在箱（中心 c_k、半宽 w_k）内的位置，幅度是距箱中心的半宽数，符号是“中间价侧 × 箱中心侧”的乘积。它单独不能确定在中间价哪一侧，需要配合 side 字段和 BBO 相对特征。成交量残差在对数空间做同样计算。

**公式**

```text
$\operatorname{PLGS}(x)=\frac{\operatorname{sign}(x)}{\nu_{\max}}\begin{cases}|x|,&|x|\leq\nu_{s},\\ \nu_{s}+\log(1+|x|-\nu_{s}),&|x|>\nu_{s},\end{cases}$
```

**白话：**跳数距离在 ν_s=10 跳以内线性，超过后转为对数增长，整体除以 ν_max=20。与 LOBERT 的几何尾不同，对数尾不饱和，因此远尾仍保留区分度；这是对重尾信号的非线性压扩。

> **贯穿例子：一条 AAPL 限价单事件**
>
> 假设事件是 AAPL 在中间价上方 2.5 跳处提交 300 股限价单，距上一条事件 40 μs，事件前簿最优卖价在中间价上方 1 跳、最优买价下方 1 跳。RISTO 处理：side=买、type=提交、价格落在第 3 个价格箱（中心 2 跳、半宽 1 跳），残差 u^p=clip((2.5-2)/1,-1,1)=+0.5；成交量 300 股落在某量箱，对数残差给出箱内位置；事件间隔 log 压缩后进连续通道；价差=2 跳经 PLGS 压缩；消息价超出最优卖价 1.5 跳作为带符号距离。10 档簿每档四维向量经共享 MLP，事件嵌入作 query 做交叉注意力，把“当前事件最关心哪几档”编码进来。五字段嵌入相加 + 连续向量 + 簿编码残差 → 事件嵌入 h_t。512 条这样的事件组成一个窗口，窗口最后一个事件的嵌入经 LSTM 或 Transformer 后接线性头，输出 up/down/neutral 概率。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：两个消融共享同一时间顺序划分与训练协议（加权交叉熵、AdamW、混合精度、one-cycle 学习率、epoch 内权重平均、按验证 macro-F1 早停），每配置 8 个种子取均值。分词器消融固定下游模型配置（每模型每视野一套，所有资产共用），只换输入；记忆消融固定 RISTO，八个模型各自在每单元做 16 次 TPE 调参后以 8 种子重训。延迟在单张 NVIDIA GH200 上测单序列前向。

*记忆消融主结果（12 单元 × 8 种子均值；macro-F1/MCC 越高越好，其余越低越好）*

| 模型 | macro-F1 | MCC | ECE | MCE | Brier | NLL | ms/seq |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Transformer | 0.487 | 0.257 | 0.032 | 0.085 | 0.566 | 0.937 | 6.9 |
| LSTM | 0.484 | 0.257 | 0.037 | 0.076 | 0.569 | 0.942 | 8.2 |
| Stateful LSTM | 0.495 | 0.269 | 0.025 | 0.062 | 0.557 | 0.920 | 8.3 |
| Memory-bank LSTM | 0.493 | 0.264 | 0.031 | 0.075 | 0.556 | 0.919 | 9.4 |
| PMT-Pure | 0.423 | 0.210 | 0.062 | 0.130 | 0.579 | 0.970 | 60.5 |
| PMT | 0.442 | 0.232 | 0.065 | 0.114 | 0.570 | 0.949 | 62.5 |
| PMT-Recall | 0.449 | 0.247 | 0.046 | 0.095 | 0.555 | 0.915 | 208.1 |
| PMT-Stacked | 0.442 | 0.231 | 0.045 | 0.078 | 0.551 | 0.912 | 195.6 |

*分词器消融校准结果（LSTM / Transformer，均值；越低越好）*

| 表示 | LSTM ECE | LSTM MCE | LSTM Brier | LSTM NLL | Transf. ECE | Transf. MCE | Transf. Brier | Transf. NLL |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| RISTO (full) | 0.039 | 0.081 | 0.576 | 0.952 | 0.037 | 0.089 | 0.572 | 0.949 |
| LOBERT | 0.049 | 0.101 | 0.592 | 0.972 | 0.048 | 0.098 | 0.589 | 0.991 |
| raw (linear) | 0.072 | 0.245 | 0.641 | 1.055 | 0.070 | 0.207 | 0.605 | 1.004 |
| raw (MLP) | 0.099 | 0.228 | 0.646 | 1.062 | – | – | – | – |
| raw + msg | 0.072 | 0.144 | 0.635 | 1.032 | – | – | – | – |
| RISTO − PLGS | 0.052 | 0.124 | 0.601 | 0.992 | – | – | – | – |
| RISTO raw-continuous | 0.053 | 0.112 | 0.597 | 0.986 | – | – | – | – |
| RISTO − book | 0.050 | 0.100 | 0.594 | 0.982 | – | – | – | – |

数字解读：记忆方面，Stateful LSTM 相对无状态 LSTM 把 macro-F1 从 0.484 提到 0.495、MCC 从 0.257 提到 0.269、ECE 从 0.037 降到 0.025，延迟只从 8.2 ms 增到 8.3 ms（1.01×）；它在全部 12 个资产×视野单元上 macro-F1 都超过无状态 LSTM。Memory-bank LSTM 在 macro-F1/Brier/NLL 上与 Stateful LSTM 持平，但 MCC、ECE、MCE 更差。四个 TTT 模型 macro-F1 仅 0.423–0.449、ECE 0.045–0.065（高于所有基线）、延迟 60.5–208.1 ms（7–25×），比 Stateful LSTM 低 0.046–0.072 macro-F1。表示方面，RISTO 的 ECE 在 LSTM 上 0.039 对 LOBERT 0.049、raw 0.072；在 Transformer 上 0.037 对 0.048、0.070。raw+msg 把消息字段加回原始簿后，ECE 仍停在 0.072，说明判别力提升主要来自“暴露消息流”，校准提升主要来自“编码方式”。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“携带循环状态在全部 12 单元提升 macro-F1 且延迟仅 1.01×”；S2 支持“TTT 模型 ECE 高于所有基线、慢 7–25×、落后 0.046–0.072 macro-F1”；S3 支持“RISTO 相对 LOBERT 的 ECE 更低（0.039 vs 0.049）”。

> **读数字前先看条件**
>
> 这些数字是 12 个资产×视野单元、8 个种子的均值，不是跨 10 个测试日的显著性检验；论文自述“报告的不确定性仅为种子变异，不捕捉测试日间变异”，因此 0.011 的 macro-F1 增益未做跨日显著性检验。分词器消融用固定配置（无调参），记忆消融用 16 次 TPE 调参，两套 RISTO 行不可直接对比。校准未做温度缩放，且类别加权损失会把概率推向少数类，绝对 ECE 部分反映加权；所有模型共享该损失，模型间比较方向不受影响。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **RISTO − PLGS（线性缩放替代 PLGS）** ｜ 状态：已报告
  - 设置：LSTM 固定配置，仅把 PLGS 压扩换成线性缩放，其余不变
  - 结果：ECE 0.039→0.052，MCE 0.081→0.124（+53.1%），Brier 0.576→0.601，NLL 0.952→0.992；置信度≥0.7 的预测占比 13.1%→8.7–9.4%
  - 判断：PLGS 压扩对校准（尤其 MCE）贡献最大，去掉后置信尾部收缩
- **RISTO raw-continuous（工程化连续特征换成原始 z-score 对应量）** ｜ 状态：已报告
  - 设置：LSTM 固定配置，等参数量，连续通道六维换成未缩放对应量并 z-score
  - 结果：ECE 0.039→0.053（+35.9%），MCE 0.081→0.112，Brier 0.576→0.597，NLL 0.952→0.986
  - 判断：连续通道的特征工程对 ECE 贡献最大；三个留一消融的 ECE 差距仅 0.003
- **RISTO − book（去掉逐层簿编码器）** ｜ 状态：已报告
  - 设置：LSTM 固定配置，不输入订单簿快照，簿编码器不运行
  - 结果：ECE 0.039→0.050，MCE 0.081→0.100，Brier 0.576→0.594，NLL 0.952→0.982；置信度 0.6–0.9 三箱内 macro-F1 降 0.090–0.125
  - 判断：簿编码器在置信度 0.6–0.9 区间贡献最大，去掉后该区间判别力低于 raw+msg
- **raw (MLP) 容量对照** ｜ 状态：已报告
  - 设置：LSTM，原始 40 维簿向量经两层 MLP（隐宽 2d，152,576 参数）替代线性投影
  - 结果：ECE 0.099 对 raw(linear) 0.072；置信度≥0.7 占比 2.6% 对 3.5%；各箱 macro-F1 不高于 raw(linear) 超过 0.004
  - 判断：投影容量不能替代分词；但论文自述其参数量仍约为 RISTO 嵌入的三分之一，容量未完全匹配
- **raw + msg 信息匹配对照** ｜ 状态：已报告
  - 设置：LSTM，原始簿向量加回 RISTO 摄入的消息字段（z-score 价格/量/间隔、side、one-hot type）
  - 结果：恢复 RISTO 相对 raw(linear) 在置信度≥0.6 各箱领先的 52–62%；ECE 仍为 0.072（未缩小）；置信度≥0.7 占比 10.2% 对 RISTO 13.1%
  - 判断：判别力提升主要来自暴露消息流，校准提升主要来自编码方式
- **LOBERT 表示在 Transformer 上的留一/对照** ｜ 状态：材料缺失
  - 设置：论文仅在 LSTM 上运行 raw(MLP)、raw+msg 与三个 RISTO 留一消融；Transformer 只跑 RISTO、LOBERT、raw(linear) 三个端点
  - 结果：材料未提供 Transformer 上的留一消融结果
  - 判断：归因结论（PLGS/连续特征/簿编码器各自贡献）只在 LSTM 上得到验证
- **会话记忆与 LOBERT 表示的组合** ｜ 状态：未报告
  - 设置：记忆消融固定 RISTO；论文自述“session memory is not tested with the LOBERT representation”
  - 结果：未报告
  - 判断：记忆增益是否依赖 RISTO 表示，材料无法判断
- **墙钟视野下的 TTT 记忆** ｜ 状态：未报告
  - 设置：论文只研究事件时间短视野 h∈{10,20,50,100}，明确把固定墙钟视野列为范围外
  - 结果：未报告
  - 判断：TTT 在墙钟视野是否改善仍是开放问题

分析：记忆消融的结论是“最简单的跨窗口状态捕获了全部收益”。Stateful LSTM 在全部 12 单元提升 macro-F1，在 4 个两者同为单层同架构的单元中仍全部领先（均值 0.007 macro-F1），说明增益不是调参差异；校准增益集中在 h≤50，h=100 时两者 ECE 均为 0.016。检索缓存（Memory-bank LSTM）在 macro-F1/Brier/NLL 上与 Stateful LSTM 持平，但 MCC、ECE、MCE 更差，且延迟多 14%——检索没有带来可测的判别力增量。TTT 模型在 h=10 时 PMT-Stacked 与 PMT-Recall 的 MCC（0.326、0.323）超过 Stateful LSTM 的 0.309，但这是唯一例外；从 h=20 起所有 TTT 变体在两个判别指标上都落后所有基线。论文推测（明确标注“we do not test”）10–100 事件的移动主要由订单簿即时状态驱动，日内长历史解释力有限。

**论文自述局限**

- 记忆消融在架构上受控但调参不受控：16 次试验对 TTT 模型更大的搜索空间覆盖最少，小差异可能部分反映调参投入。
- 分词器对照与留一消融只在 LSTM 上运行；会话记忆未与 LOBERT 表示组合测试。
- 研究使用事件时间与短视野，墙钟视野未探索；只覆盖单一数据商的三个流动性好的美股。
- 校准未做温度缩放，覆盖率比较（T1–T3、M2）特定于未校准输出。
- 类别加权损失把概率推向少数类，绝对校准误差部分反映加权，短视野不平衡时最明显；所有模型共享该损失，模型间比较方向不受影响。
- 报告的不确定性仅为种子变异，不捕捉 10 个测试日间的变异；0.011 的 macro-F1 增益未做跨日显著性检验，测试期只覆盖单一市场 regime。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在固定 LSTM/Transformer 下，RISTO 的校准优于 LOBERT 式编码（ECE 0.039 vs 0.049；0.037 vs 0.048）和原始簿（0.072/0.070），且在置信度≥0.6 的各箱内 macro-F1 更高。
- 相对原始簿的判别力提升主要来自暴露消息流（raw+msg 恢复 52–62% 的箱内领先），校准提升主要来自编码方式（raw+msg 的 ECE 仍为 0.072）。
- 把 LSTM 隐状态跨交易日内窗口携带，在全部 12 个资产×视野单元提升 macro-F1，聚合 ECE 从 0.037 降到 0.025，延迟仅 1.01×。
- 检索缓存不增加判别力；四个 TTT 神经记忆模型 ECE 高于所有基线、慢 7–25×、落后 Stateful LSTM 0.046–0.072 macro-F1。
- RISTO 的嵌入更贵：2.94 ms/窗口对 LOBERT 1.16 ms，批处理 LSTM 吞吐降约三分之一、峰值显存翻倍以上。

**结论成立的条件**

- 事件时间短视野 h∈{10,20,50,100}，窗口 T=512 事件，每日开盘重置状态。
- 三个流动性好的美股（AAPL、TSLA、NVDA），单一数据商 LOBSTER，94 天中 10 天测试，单一市场 regime。
- 校准指标基于未做温度缩放的原始置信度，且所有模型共享类别加权交叉熵。
- 分词器消融用固定配置（无调参），记忆消融用 16 次 TPE 调参；两套结果不可直接对比。
- 不确定性只报告种子变异，未做跨测试日显著性检验。

**仍不确定或未覆盖的部分**

- 墙钟视野下 TTT 记忆是否值得其 7–25× 延迟代价——论文明确列为开放问题。
- 记忆增益是否依赖 RISTO 表示（未与 LOBERT 组合测试）。
- Transformer 上的 RISTO 留一消融（PLGS、连续特征、簿编码器各自贡献）未报告。
- 0.011 的聚合 macro-F1 增益在跨测试日意义下是否显著。
- 因子化相对无约束联合嵌入损失了多少跨字段交互表达力——论文自述“We do not measure how much is lost”。
- 跨资产联合训练（论文指出表示已资产无关，但留作未来工作）。

> **带走一句话**
>
> 在事件时间短视野的 LOB 预测里，把结构写进输入（RISTO）和把循环状态跨窗口携带，是两笔便宜且一致的收益；更贵的检索与测试时训练记忆在这个设定下没有兑现，是否在墙钟视野兑现仍是开放问题。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §VII-C Finding M1 第 1 段 — “The stateful LSTM improves every aggregate measure over the stateless LSTM (Table V): macro-F1 $0.495$ against $0.484$ , MCC $0.269$ against $0.257$ , and the lowest ECE ( $0.025$ against $0.037$ ) and MCE of any model.” 支持：携带循环状态在聚合指标上全面优于无状态 LSTM，且 ECE 最低
- **[S2]** §VII-C Finding M1 第 3 段 — “Each has a higher ECE than every baseline ( $0.045$ – $0.065$ against $0.025$ – $0.037$ ).” 支持：四个 TTT 模型的 ECE 高于所有基线
- **[S3]** §VII-A Finding T1 第 2 段 — “and has $20$ – $23\%$ lower ECE, with lower MCE, Brier score, and NLL on both models (Table III).” 支持：RISTO 相对 LOBERT 式编码的 ECE 低 20–23%，且 MCE/Brier/NLL 均更低
- **[S4]** §VII-A Finding T2 第 2 段 — “Raw $+$ msg recovers $52$ – $62\%$ of RISTO’s in-bin lead over raw (linear) from $0.6$ upward and raises the share at or above $0.7$ to $10.2\%$ , but closes none of the ECE gap ( $0.072$ )” 支持：判别力提升主要来自暴露消息流，校准提升主要来自编码方式
- **[S5]** §VII-B Finding T3 第 1 段 — “Removing any one mechanism raises ECE from $0.039$ to $0.050$ – $0.053$ and worsens MCE, Brier score, and NLL (Table III).” 支持：RISTO 三个机制各自对校准有贡献（留一消融）
- **[S6]** §VII-E Finding M3 第 1 段 — “The stateful LSTM takes $8.27$ ms per $512$ -event sequence, $1.01\times$ the LSTM, and the retrieval cache adds $14\%$ ; the TTT models take $7.3$ – $25\times$ as long as the stateful LSTM (Table V).” 支持：携带状态几乎免费，检索加 14%，TTT 慢 7.3–25 倍
- **[S7]** §VII-A Finding T1 第 3 段 — “RISTO’s advantage costs inference time (Table IV): its embedding takes $2.94$ ms per window against LOBERT’s $1.16$ ms, and under batching, it cuts LSTM throughput by about a third and more than doubles peak memory.” 支持：RISTO 嵌入的推理成本：2.94 ms 对 1.16 ms，吞吐降约三分之一、峰值显存翻倍以上
- **[S8]** §IX Limitations 第 1 段 — “The memory ablation is controlled in architecture but not in tuning: 16 trials cover the TTT models’ larger search spaces least, so small differences may partly reflect tuning effort.” 支持：论文自述调参不受控的局限
- **[S9]** §IX Limitations 第 1 段 — “Reported uncertainty is seed variation only and does not capture variation across the 10 test days.” 支持：不确定性仅为种子变异，未做跨测试日显著性检验
- **[S10]** §VII-C Finding M1 第 3 段 — “only at $h=10$ do PMT-Stacked and PMT-Recall reach the highest MCC of any model ( $0.326$ and $0.323$ against $0.309$ ).” 支持：TTT 模型唯一例外：h=10 时 PMT-Stacked/PMT-Recall 的 MCC 最高
- **[S11]** §VII-D Finding M2 第 1 段 — “The stateful LSTM retains at least as many predictions as the LSTM at every threshold and is more discriminative at every threshold, by $0.016$ macro-F1 at $0.5$ rising to $0.042$ at $0.9$” 支持：Stateful LSTM 在每个置信度阈值上覆盖率不降且判别力更高
- **[S12]** §VIII Discussion 第 2 段 — “A plausible reason, which we do not test, is that a move over $10$ – $100$ events is driven mostly by the immediate state of the book, so day-long history has little to explain.” 支持：论文对 TTT 未兑现的推测（明确标注未检验）

**论文自述局限**

- 记忆消融在架构上受控但调参不受控：16 次试验对 TTT 模型更大的搜索空间覆盖最少，小差异可能部分反映调参投入。
- 分词器对照与留一消融只在 LSTM 上运行；会话记忆未与 LOBERT 表示组合测试。
- 研究使用事件时间与短视野，墙钟视野未探索；只覆盖单一数据商的三个流动性好的美股。
- 校准未做温度缩放，覆盖率比较特定于未校准输出。
- 类别加权损失把概率推向少数类，绝对校准误差部分反映加权；所有模型共享该损失，模型间比较方向不受影响。
- 报告的不确定性仅为种子变异，不捕捉 10 个测试日间的变异；0.011 的 macro-F1 增益未做跨日显著性检验，测试期只覆盖单一市场 regime。

**建议后续验证**

- 在墙钟视野（固定时钟间隔而非固定事件数）下重跑记忆消融，检验 TTT 记忆是否在更长目标跨度上兑现其 7–25× 延迟代价。
- 在 Transformer 上补跑 RISTO 的留一消融（PLGS、连续特征、簿编码器），检验归因结论是否依赖 LSTM。
- 把会话记忆与 LOBERT 表示组合，检验记忆增益是否依赖 RISTO 表示。
- 对 0.011 的聚合 macro-F1 增益做跨测试日（而非仅跨种子）的显著性检验，并扩展到更多市场 regime 与更多标的。
- 在温度缩放后的置信度上重做覆盖率与选择性预测比较，分离校准与排序效应。
- 测试跨资产联合训练（论文指出表示已资产无关但留作未来工作），检验因子化表示的可迁移性。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45357/fig-01.png)

*图 1：Fig. 5: Selective prediction: macro-F1 over the predictions retained at each confidence threshold, mean over 12 cells and eight seeds. Marker and segment color give coverage on a logarithmic scale; marker shape and line style identify the model (solid: baselines; dashed: TTT variants), with the stateful LSTM drawn heavier. The stateful LSTM has the highest retained macro-F1 at every threshold while retaining at least as many predictions as the LSTM. ｜ 出处：https://arxiv.org/html/2612.45357v1/memory_selective_prediction.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
