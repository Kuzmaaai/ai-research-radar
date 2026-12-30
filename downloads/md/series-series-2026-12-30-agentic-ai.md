# Agentic AI 中的表示、评测与预算分配：三篇并行工作的约束比较

> 同方向串讲 · SERIES

**共同问题：**本期三篇论文都处在 Agentic AI 方向下，但各自处理的是同一大类问题中的不同环节：在有限信息、有限预算或有限可观测性的条件下，如何让系统在“输入表示—中间计划—最终输出”或“改进—部署”的链条上做出可归因、可检验的决策。论文 A 研究限价订单簿事件预测中“输入表示”与“日内记忆”两个环节的受控分离；论文 B 研究代码到视频流水线中“编码智能体写场景程序—渲染 guide—视频合成”三段的错误追踪与评测；论文 C 研究递归自改进循环中“花多少调用改进、何时停止并转向部署”的预算分配。三者共同面对的问题是：当系统由多个阶段或多种机制串联而成时，如何把增益或失败归因到具体环节，并在给定约束下判断某种更复杂机制是否值得其代价。

**包含论文（3 篇）：**

1. **论文 A：RISTO and Intraday Context: Factored Order Book Tokenization and Session Memory for Predicting Limit Order Book Mid-Price Direction** — Agentic AI · arXiv cs.CE
2. **论文 B：CodeWorld-Bench: Evaluating Code-to-Video Pipelines from Scene Construction to Video Synthesis** — Agentic AI · arXiv cs.CL
3. **论文 C：Constant Share: Compute-Optimal Recursive Self-Improvement** — Agentic AI · arXiv cs.LG

---

## 比较速览

| 比较维度 | 论文 A｜RISTO and Intraday Context: Factored Order Book Tokenization and Session Memory for Predicting Limit Order Book Mid-Price Direction | 论文 B｜CodeWorld-Bench: Evaluating Code-to-Video Pipelines from Scene Construction to Video Synthesis | 论文 C｜Constant Share: Compute-Optimal Recursive Self-Improvement |
| --- | --- | --- | --- |
| 任务与设定 | 限价订单簿（LOB）中间价方向三分类预测：输入为事件流 e_i=(τ_i, m_i, B_i)（纳秒时间戳、消息 type/side/price/size、事件前 10 档订单簿），窗口 T=512 事件，对窗口最后一个事件预测 h∈{10,20,50,100} 个事件后的中间价方向（up/down/neutral）；数据为 LOBSTER 的 AAPL、TSLA、NVDA 共 94 个交易日，按时间顺序划分为 75 训练 / 9 验证 / 10 测试天。 | 代码到视频（code-to-video）全流水线评测：输入为自然语言请求与开场图像，编码智能体写 Three.js 场景程序，独立回放产生无纹理与带纹理 guide，视频生成器以 guide 为条件合成 5–15 秒连续镜头；覆盖 49 个设定、48 个场景、六个任务族，涉及 12 个编码智能体配置与 10 个视频生成器。 | 递归自改进循环的停止与预算分配：输入为一个自改进循环的日志（每轮候选选择分数、已花检查数 C_t、当前版本在留出问题上的准确率 q_t）与固定总预算 B（模型调用次数），输出为停止规则——在第 t 轮后停止改进，把剩余 B−C_t 次调用用于部署当前版本；成功标准为最大化总正确回答数 V_t=(B−C_t)·q_t。 |
| 关键改动与机制 | 提出 RISTO 因子化分词器：五个离散字段各自查表后相加（22 个字段向量替代 768 行联合词表）、分位数分箱加有界残差、价格相对中间价的跳数经 PLGS 压扩、10 档簿经共享逐层 MLP 与以事件为 query 的交叉注意力编码；记忆方面把 LSTM 隐状态跨窗口携带（Stateful LSTM）作为主假设，并与记忆库检索、四个测试时训练（TTT）神经记忆对照。 | 把参考程序做成可编辑、可回放的公共计划：程序回放给出执行分 W 与投影分 P，视频分别评 Task（对请求的满足度）与 Fidelity（对 guide 的保真度）；并用单事件编辑（在十个参考程序中各改一个事件、保持请求与相机路径不变）检验 guide 中的错误是否被生成器复制。 | 提出不看运行内分数的常数份额停止规则：累计检查数 C_t 首次达到 0.04B 时停止改进，剩余调用全部用于部署；理论侧给出最优份额 n*/B=ε(n*)/(1+ε(n*))（ε 为准确率弹性），并证明版本随机到达时观察改进顺序不能超过最佳固定候选数、只知弹性范围时常数份额有极小极大保证。 |
| 实验协议与证据 | 两个受控消融共享同一时间顺序划分与训练协议，每配置 8 个种子取均值：分词器消融固定 LSTM/Transformer 只换输入，比较 RISTO、LOBERT 式联合词表、DeepLOB 式原始张量及留一对照；记忆消融固定 RISTO 比较八个模型（含 16 次 TPE 调参）。报告 macro-F1、MCC、ECE/MCE/Brier/NLL、选择性预测与单序列推理延迟（NVIDIA GH200）。 | 端到端 Task 增益为同一批 421 个智能体程序下的配对比较，按设定等权，95% 区间为整场景配对 bootstrap；Task 由 GPT-6.2 Astra 自动评，部分项 unresolved 记 50 分；单事件编辑覆盖十个参考程序、四个生成器，匹配种子复现只在 LynnReal-Omni 上做三个种子；另有纹理有无、场景动态 vs 相机运动、几何细节、guide 来源、程序选择等分析。 | 四个测试集共 466 条运行（333 条公开测试、32 条作者贪心、37 条 GEPA、64 条 HyperAgents），主平均覆盖 32,768 至 262,144 次调用的四个总预算，另有 40 条长运行（160 轮，两个新模型）；4% 份额只在 317 条设计运行上选出，测试运行未参与调参；与 no-improvement、full-run 及 14 个竞争规则比较，报告每 1,000 次调用的正确回答数与 95% CI。 |
| 成立条件与局限 | 结论限定在事件时间短视野（h≤100）、三个流动性好的美股、单一数据商；论文明确把固定墙钟视野排除在范围外。报告的不确定性仅为种子变异，不捕捉测试日间变异，0.011 的 macro-F1 增益未做跨日显著性检验；校准未做温度缩放，类别加权损失会把概率推向少数类；Transformer 上的留一消融与会话记忆与 LOBERT 表示的组合未报告。 | 聚焦短连续镜头与可观察事件依赖，更长序列和多视角未覆盖，无法测试物体状态是否跨镜头保持；十个干预只隔离参考程序中的特定错误，智能体程序中的错误可能相互作用；程序选择提升 Task 是回顾性分析且使用私有检查，未验证为可部署方法；自动评判存在 unresolved 项，单事件编辑的人类多数检出率（29/40）低于自动评判（31/40）。 | 结论成立的关键条件是改进与部署共享固定总预算且所有调用同价；按提示 token 计价时 4% 规则仍胜过 full-run 但失去对 no-improvement 的领先（GEPA 上 no-improvement 是 4% 的两倍多）。高弹性循环（如 SWE-bench 编码智能体，弹性 14%）上 4% 会过早停止；零弹性循环上会浪费调用；总预算极大时最优份额趋于零，4% 最终会超支；定理假设版本随机顺序且日志不预测未来增益。 |
| 不能说明什么 | 不能说明 TTT 记忆在墙钟视野下是否改善，也不能说明记忆增益是否依赖 RISTO 表示（会话记忆与 LOBERT 表示的组合未报告）；不能说明 PLGS、连续特征、簿编码器各自的贡献在 Transformer 上是否同样成立；不能说明跨测试日的统计显著性。 | 不能说明更长序列、多视角或跨镜头状态保持下的流水线表现；不能说明智能体程序中多个错误相互作用时的归因；不能说明程序选择作为可部署方法的有效性；不能说明纹理或中等几何细节有稳定收益（纹理平均变化 +0.45 分 [−0.78,1.69]，方向不一致）。 | 不能说明按 token 计价或 HyperAgents 的 token 成本下 4% 规则是否仍优于 no-improvement；不能说明候选起草调用计入后的具体影响幅度（材料被截断）；不能说明若日志能预测未来增益时自适应停止是否可胜过常数份额；不能说明弹性跨任务–模型迁移。 |

## 证据边界

本材料只依据用户消息提供的论文元数据、全文材料与单篇阅读稿。三篇论文是同一方向（Agentic AI）下的并行方案，处理不同任务与不同环节，没有证据表明存在继承或引用关系。三篇的数据集、指标、预算与比较协议各不相同（论文 A 为 LOBSTER 事件级分类与受控消融，论文 B 为代码到视频流水线评测，论文 C 为自改进循环的调用预算分配），因此不排统一榜、不给综合评分，也不做跨篇名次比较。文中出现的数字均来自对应论文的材料或阅读稿，仅用于说明各自机制与条件，不能跨论文直接对比或外推。

- 继承箭头：不绘制（没有证据支持继承/引用关系）
- 排名政策：不排统一榜；不同协议、数据集与预算下的数字不直接横向比较。

---

## 论文 A｜RISTO and Intraday Context: Factored Order Book Tokenization and Session Memory for Predicting Limit Order Book Mid-Price Direction

> **本篇主线：**RISTO 分解式订单簿分词与日内状态记忆：表示与时间建模的受控消融

- 方向：Agentic AI / LLM 基础
- 任务：Agentic AI · arXiv cs.CE
- 原文链接：https://arxiv.org/abs/2612.45357v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

限价订单簿（LOB）中价方向预测是市场微观结构的经典问题，但信号噪声比低、非平稳、事件到达时间不规则。论文把问题拆成两个可独立检验的环节：输入表示（如何把一条订单簿事件编码成模型输入）和时间建模（如何利用同一交易日内跨窗口的历史）。

为什么值得读：作者用受控消融把“模型看到了什么”和“模型怎么编码”分开——固定下游 LSTM/Transformer 只换输入，固定 RISTO 只换记忆机制——并在区分度之外同时报告校准（ECE、MCE、Brier、NLL）、选择性预测和推理延迟。对交易系统而言，按置信度过滤或定仓位依赖校准，而论文指出校准在 LOB 预测中很少被报告。

实验基于 LOBSTER 数据，覆盖 AAPL、TSLA、NVDA 三个美股标的、94 个交易日（75 训练 / 9 验证 / 10 测试），事件时间视野 h∈{10,20,50,100}。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

论文属于“订单簿事件级中价方向预测”这条线，同时触及 agentic-ai / llm-foundations 方向下的 tokenizer 与 test-time 记忆主题。它要回答两个研究问题：RQ1，固定下游模型时，利用订单簿事件结构的分词器是否比扁平联合词表编码和原始订单簿张量在区分度与校准上更好；RQ2，日内上下文是否比定长序列模型更好，以及测试时训练（TTT）是否比更便宜的跨窗口状态带来额外收益。

*任务设定（输入、输出、成功标准）*

| 维度 | 设定 |
| --- | --- |
| 输入 | 事件流 e_i=(τ_i, m_i, B_i)：纳秒时间戳、LOBSTER 类型 1–4 的消息（type/side/price/size）、事件前 10 档订单簿 |
| 输出 | 三分类标签 y_{i,h}：up / down / neutral，基于事件后中价 p_i 到 h 个事件后 p_{i+h} 的相对收益与对称死区 θ_h |
| 成功标准 | 区分度（macro-F1、MCC）、校准（ECE、MCE、Brier、NLL）、选择性预测（各置信阈值下的覆盖率与保留 macro-F1）、推理延迟 |
| 窗口 | 不重叠的 T=512 事件窗口，每个窗口对最后一个事件做一次预测；一个交易日约 10^4 个窗口 |

标签阈值 θ_h 在训练日上按标的和视野校准，目标是三类等分；但中价以半跳步变动，短视野下大量样本中价不变，因此 h∈{10,20}（全部标的）以及 AAPL、NVDA 的 h=50 使用 θ_h=0，此时 neutral 仅表示中价未动，实际 neutral 占比在 h=10 达 68.5–79.1%。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在两处。表示侧：DeepLOB 类方法把订单簿当作标准化张量输入，完全丢弃消息流；LOBERT 把每条消息映射到扁平联合词表的一个 token，必须枚举字段组合而不是分别学习每个字段的效应；订单簿事件同时具有三个性质——事件是 type/side/price/size 的复合体、价格距离与订单量重尾、价格只有相对当前中价才有意义——现有方法没有同时处理这三者。时间侧：这些模型对每个固定窗口独立分类，丢弃同一交易日内更早的一切信息，而波动率聚集、订单流与流动性的长记忆意味着当前状态可能超出窗口。

**前作/既有路线及其局限**

- DeepLOB 类原始张量（[17]）：输入标准化 10 档订单簿 40 维向量，省略消息流，模型只看到订单簿状态而看不到改变它的事件。
- LOBERT 联合词表（[9]）：每条消息一个 token，固定价格/成交量网格，价格从对手方最优报价度量，时间仅通过位置（连续时间 RoPE）进入；联合词表需枚举字段组合，且其词表在 2015 年其他股票数据上拟合。
- 注意力/卷积后继（[6][7][25]）：结构化 patch、掩码自注意力、双注意力 Transformer 等，多数只报告独立固定窗口上的 accuracy/F1，很少报告校准。
- 记忆增强序列模型（[26]–[37]）：外部记忆、快权重、线性递归、状态空间、测试时训练等，但尚未在 LOB 事件级预测上做受控比较。

> **缺口一句话**
>
> 现有 LOB 预测既没有一种同时处理字段复合性、重尾分布和中价相对性的表示，也没有在相同保留范围下比较“固定形式状态”与“测试时参数适应”对日内上下文的贡献，且校准与推理成本很少被同时报告。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改两个环节而不是换更大的模型：输入表示和跨窗口记忆。理由来自受控消融的设计逻辑——固定下游模型只换输入，可以把表示差异归因于表示；固定 RISTO 只换记忆机制，可以把上下文差异归因于记忆。这样每个改动都有可检验的对照。

> **改动逻辑**
>
> RISTO 把每条事件拆成五个离散字段的独立嵌入表之和（22 个字段向量替代 768 行联合词表），价格和成交量用分位数分箱加有界箱内残差保留亚箱分辨率，价格以相对中价的带符号 tick 距离表示并用 PLGS 压缩，订单簿用共享逐档 MLP 加事件条件交叉注意力编码，事件间隔作为内容特征显式给出。记忆侧则把“跨窗口携带固定形式状态”（递归状态或窗口摘要缓存）与“推理时更新神经记忆参数”（TTT）分开比较。

> **借力点、代价与适用边界**
>
> 借力点：字段分解让罕见组合由各字段表共享训练样本；分位数分箱让每个嵌入行训练样本数相近；中价相对化让“+2.5 tick”在不同标的间同义。代价：RISTO 嵌入每 512 事件窗口 2.94 ms（LOBERT 1.16 ms），批量 LSTM 吞吐降约三分之一，峰值显存 2,394 MiB 对 986 MiB。适用边界：论文只研究事件时间短视野（h≤100），固定墙钟视野明确不在范围内；TTT 是否在墙钟视野下有用被留作开放问题。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

整体管线是 embedding → model → 线性三分类头。RISTO 负责把每条事件和事件前订单簿映射成 [B,T,D] 输入；下游模型在表示消融中是固定配置的 LSTM 或 Transformer，在记忆消融中是八种跨窗口机制之一。

*RISTO 输入输出*

| 流 | 内容 |
| --- | --- |
| 离散字段 | side、message type、price bin、volume bin、round-lot flag，基数 (2,4,6,8,2)，各一张嵌入表求和 |
| 连续通道 | 6 维：价格与成交量箱内残差、log 压缩事件间隔、PLGS 价差、超出最优买卖价的带符号距离 |
| 订单簿 | 10 档 × 4 维（PLGS 后的买卖报价距中价 tick 距离与 log 量），共享逐档 MLP 后以事件为 query 做交叉注意力 |
| 输出 | 事件嵌入 h_t ∈ R^D，经 RMS 归一化与残差相加后送入下游模型 |

**RISTO 编码步骤**

1. **字段分解**：把事件拆成五个离散字段，各查一张嵌入表并相加得到 z_i；22 个字段向量替代 768 行联合词表，每个样本更新每张表的一行。
2. **分位数分箱与箱内残差**：价格和成交量箱边界取各标的训练数据分位数；再计算有界残差 u^p、u^v 表示值在箱内的位置，使粗箱仍保留亚箱分辨率。
3. **中价相对化与压缩**：消息价格和订单簿报价都以相对事件前中价的带符号 tick 距离表示，tick 距离用 PLGS 压缩（ν_s=10，ν_max=20），成交量用 log(1+v)。
4. **订单簿编码与融合**：10 档订单簿经共享逐档 MLP 后，以事件嵌入为 query、各档为 key/value 做交叉注意力；离散与连续嵌入 RMS 归一化后拼接、MLP 融合，再加订单簿编码残差并 RMS 归一化。

**公式**

```text
z_i = e^{side}_{κ^{side}_i} + e^{type}_{κ^{type}_i} + e^{pb}_{κ^{pb}_i} + e^{vb}_{κ^{vb}_i} + e^{rd}_{κ^{rd}_i}
```

**白话：**白话解释：每条事件的离散 token 是五个字段各自嵌入向量的和；κ^f_i 是字段 f 的离散码。因为相加，每个字段的效应不随其他字段改变，字段间交互留给后续非线性融合和注意力。

**公式**

```text
u^{p} = sign(Δ) · clip((|x| − c_k)/w_k, −1, 1)，其中 x = PLGS(Δ)
```

**白话：**白话解释：Δ 是消息价格相对中价的带符号 tick 偏移，c_k 和 w_k 是所在价格箱的中心和半宽；残差幅度是值距箱中心的半宽数，符号是“中价侧 × 箱中心侧”的乘积，因此残差单独不能确定方向，需配合 side 字段和 BBO 相对特征。

**公式**

```text
PLGS(x) = sign(x)/ν_max · { |x|, |x|≤ν_s ; ν_s + log(1+|x|−ν_s), |x|>ν_s }，ν_s=10，ν_max=20
```

**白话：**白话解释：对 tick 距离做分段压缩——10 tick 以内线性，超过后对数增长；与 LOBERT 的几何尾部不同，对数尾部不饱和，保留重尾信息。

> **贯穿例子：一条 TSLA 限价卖单事件**
>
> 假设事件是 side=sell、type=1（提交）、价格在中价上方 3 tick、量 250 股、整手标志为真。RISTO 查五张表相加得离散嵌入；价格落在某个分位数箱内，残差给出它在箱内的相对位置；量在 log 空间算残差；事件间隔取 log 压缩；订单簿 10 档经共享 MLP 和以该事件为 query 的交叉注意力得到订单簿编码；三路融合成 h_t。下游 LSTM 在窗口内递归处理 512 条这样的事件，对最后一条输出三分类概率。若用状态 LSTM，窗口边界处隐藏/细胞状态被 detach 后带到下一窗口，但每个交易日开盘重置。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：表示消融固定 LSTM 或 Transformer 配置（d=256，Transformer 4 层，LSTM 2 层），只换输入；记忆消融固定 RISTO，比较八种模型，每个资产-视野单元用 16 次 TPE 调参后以 8 个种子重训。所有结果均为 12 个资产×视野单元、8 个种子的均值。

*记忆消融主结果（表 V，均值）*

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

*表示消融校准结果（表 III，均值）*

| 表示 | LSTM ECE | LSTM Brier | LSTM NLL | Transformer ECE | Transformer Brier | Transformer NLL |
| --- | --- | --- | --- | --- | --- | --- |
| RISTO (full) | 0.039 | 0.576 | 0.952 | 0.037 | 0.572 | 0.949 |
| LOBERT | 0.049 | 0.592 | 0.972 | 0.048 | 0.589 | 0.991 |
| raw (linear) | 0.072 | 0.641 | 1.055 | 0.070 | 0.605 | 1.004 |
| raw + msg | 0.072 | 0.635 | 1.032 | – | – | – |

数字解读：记忆侧，状态 LSTM 把 macro-F1 从 0.484 提到 0.495、MCC 从 0.257 提到 0.269、ECE 从 0.037 降到 0.025，延迟 8.3 ms 对 8.2 ms（1.01×）；记忆库 LSTM 在 macro-F1/Brier/NLL 上与状态 LSTM 持平但 MCC/ECE/MCE 更差；四个 TTT 模型 macro-F1 0.423–0.449、ECE 0.045–0.065，均差于所有基线，延迟 60.5–208.1 ms（7–25×）。表示侧，RISTO 在 LSTM 上 ECE 0.039 对 LOBERT 0.049、raw 0.072；在置信度 0.6 以上各箱 macro-F1 领先 LOBERT 0.032–0.060（LSTM）和 0.035–0.052（Transformer）；raw+msg 恢复了 52–62% 的区分度领先但 ECE 仍为 0.072。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持“状态 LSTM 在区分度与校准上同时改善、TTT 模型更慢且校准更差”以及“RISTO 校准优于 LOBERT 和原始订单簿”的结论。

> **读数字前先看条件**
>
> 所有数字是 12 个资产×视野单元、8 个种子的均值；表示消融用固定配置，其 RISTO 行与记忆消融的调参模型不同；校准未做温度缩放，且类别加权损失会把概率推向少数类，绝对 ECE 部分反映加权；不确定性只报告种子方差，未跨 10 个测试日做显著性检验；测试期只覆盖单一市场状态。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **RISTO − PLGS（线性缩放替代 PLGS）** ｜ 状态：已报告
  - 设置：LSTM 固定配置，其余 RISTO 组件不变
  - 结果：ECE 0.039→0.052，MCE 0.081→0.124，Brier 0.576→0.601，NLL 0.952→0.992；置信度≥0.7 占比 13.1%→约 8.9%
  - 判断：PLGS 压缩对校准（尤其 MCE）和自信尾部有贡献
- **RISTO raw-continuous（工程化连续特征换为原始 z-score 对应量）** ｜ 状态：已报告
  - 设置：LSTM 固定配置，参数量与 RISTO 相同
  - 结果：ECE 0.039→0.053，MCE 0.081→0.112，Brier 0.576→0.597，NLL 0.952→0.986
  - 判断：连续通道的特征工程对校准有贡献，ECE 升幅最大
- **RISTO − book（去掉订单簿编码器）** ｜ 状态：已报告
  - 设置：LSTM 固定配置，保留价差和 BBO 距离特征
  - 结果：ECE 0.039→0.050，MCE 0.081→0.100，Brier 0.576→0.594，NLL 0.952→0.982；置信度 0.6–0.9 各箱 macro-F1 降 0.090–0.125
  - 判断：订单簿编码器对中高置信区间的区分度贡献最大
- **raw (MLP) 容量对照** ｜ 状态：已报告
  - 设置：原始 40 维订单簿输入，两层 MLP 投影（152,576 参数）
  - 结果：ECE 0.099 对 raw (linear) 0.072；置信度≥0.7 占比 2.6% 对 3.5%
  - 判断：投影容量不能替代分词
- **raw + msg 信息匹配对照** ｜ 状态：已报告
  - 设置：原始订单簿加消息字段（z-score 价格、量、间隔、side、one-hot type）
  - 结果：恢复 52–62% 的区分度领先，ECE 仍 0.072，Brier 0.635，NLL 1.032
  - 判断：区分度增益主要来自暴露消息流，校准增益主要来自编码方式
- **记忆库 LSTM（检索缓存）** ｜ 状态：已报告
  - 设置：状态 LSTM 加最多 N∈{64,128,256} 个窗口摘要的 FIFO 缓存，交叉注意力读取
  - 结果：macro-F1 0.493 对状态 LSTM 0.495，ECE 0.031 对 0.025，延迟 9.4 对 8.3 ms
  - 判断：显式检索增加延迟但不增加区分度，校准更差
- **四个 TTT 神经记忆变体（PMT-Pure/PMT/PMT-Stacked/PMT-Recall）** ｜ 状态：已报告
  - 设置：RISTO 固定，推理时用自监督重建损失更新记忆 MLP 权重
  - 结果：macro-F1 0.423–0.449，ECE 0.045–0.065，延迟 60.5–208.1 ms；仅 h=10 时 PMT-Stacked/PMT-Recall 的 MCC 0.326/0.323 高于状态 LSTM 0.309
  - 判断：短事件时间视野下 TTT 不划算；墙钟视野是否改善未定
- **LOBERT 表示与日内记忆的组合** ｜ 状态：未报告
  - 设置：论文未做
  - 结果：材料未报告
  - 判断：论文自述局限：session memory 未与 LOBERT 表示一起测试
- **Transformer 上的 RISTO 留一消融与 raw 对照** ｜ 状态：未报告
  - 设置：论文只在 LSTM 上运行
  - 结果：材料未报告
  - 判断：论文自述局限：tokenizer 对照和留一消融只在 LSTM 上运行
- **墙钟视野下的 TTT 评估** ｜ 状态：未报告
  - 设置：论文明确将固定墙钟视野排除在范围外
  - 结果：材料未报告
  - 判断：论文自述：墙钟视野是后续工作

分析：表示侧，留一消融显示三个机制各自在其余两者存在时都有贡献——去掉任一个 ECE 从 0.039 升到 0.050–0.053，置信度≥0.7 占比从 13.1% 降到 8.7–9.4%，且每个单独移除的损失都超过 RISTO 相对 raw+msg 的全部领先，说明三者互补而非冗余。raw+msg 对照把“看到什么”和“怎么编码”分开：区分度增益主要来自暴露消息流，校准增益主要来自编码。记忆侧，状态 LSTM 在全部 12 个单元上 macro-F1 超过无状态 LSTM，在四个架构相同的单元上平均领先 0.007；检索缓存和 TTT 都没有在携带状态之上增加区分度。TTT 在 h=10 的 MCC 例外（0.326/0.323 对 0.309）和 PMT-Stacked/PMT-Recall 在 Brier/NLL 上的微弱领先（最多 0.006/0.008）主要来自 AAPL h=50 单元，去掉该单元后与记忆库 LSTM 持平。

**论文自述局限**

- 记忆消融在架构上受控但调参不受控：16 次试验对 TTT 更大的搜索空间覆盖最少，小差异可能部分反映调参努力。
- tokenizer 对照和留一消融只在 LSTM 上运行，session memory 未与 LOBERT 表示一起测试。
- 研究使用事件时间和短视野，墙钟视野未探索；只覆盖三个流动性好的美股标的、单一数据提供方。
- 校准未做温度缩放，覆盖率比较针对未校准输出；类别加权损失使绝对校准误差部分反映加权，短视野不平衡时最明显。
- 报告的不确定性只有种子方差，不包含 10 个测试日间的变化；0.011 的 macro-F1 增益未做跨日显著性检验；测试期只覆盖单一市场状态。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- RISTO 在 LSTM 和 Transformer 下都是校准最好的表示：ECE 0.039/0.037，低于 LOBERT 的 0.049/0.048 和原始订单簿的 0.072/0.070。
- RISTO 在置信度 0.6 以上比 LOBERT 更具区分度（LSTM 0.032–0.060，Transformer 0.035–0.052），在低置信度持平；代价是嵌入每窗口 2.94 ms 对 1.16 ms，批量吞吐降约三分之一。
- 暴露消息流贡献了相对原始订单簿的大部分区分度增益（raw+msg 恢复 52–62%），而校准增益主要来自编码方式（raw+msg 的 ECE 仍为 0.072）。
- 跨窗口携带递归状态使 LSTM 在全部 12 个资产-视野单元上 macro-F1 更高，聚合 ECE 从 0.037 降到 0.025，延迟仅 1.01×。
- 四个 TTT 神经记忆模型在短事件时间视野下 macro-F1 低 0.046–0.072、ECE 高于所有基线、延迟 7–25×；显式检索缓存不增加区分度。

**结论成立的条件**

- 事件时间短视野 h∈{10,20,50,100}，窗口 T=512 事件，每个交易日重置状态。
- 三个流动性好的美股标的（AAPL、TSLA、NVDA），94 个交易日，单一数据提供方，单一市场状态。
- 校准指标基于未做温度缩放的原始置信度，且所有模型共享类别加权交叉熵损失。
- 表示消融使用固定配置而非逐单元调参；记忆消融每个单元 16 次调参、8 个种子。

**仍不确定或未覆盖的部分**

- 墙钟视野下 TTT 是否改善、状态记忆是否仍有价值——论文明确留作开放问题。
- LOBERT 表示与日内记忆的组合效果未测试。
- Transformer 上的 RISTO 留一消融和 raw 对照未运行。
- 0.011 的聚合 macro-F1 增益未做跨测试日显著性检验；测试期只覆盖单一市场状态。
- 与同方向其他工作的比较需与其他篇的证据对照后再比较，本篇材料不足以给出统一排名。

> **带走一句话**
>
> 在事件时间短视野的 LOB 中价方向预测里，把事件结构编码进输入（RISTO）和把递归状态带过交易日（状态 LSTM）是便宜且一致的收益；推理时更新神经记忆参数（TTT）在 7–25× 延迟下没有换来区分度或校准，是否在墙钟视野下值得是开放问题。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §VII-C Finding M1 第 1 段 — “The stateful LSTM improves every aggregate measure over the stateless LSTM (Table V): macro-F1 $0.495$ against $0.484$ , MCC $0.269$ against $0.257$ , and the lowest ECE ( $0.025$ against $0.037$ ) and MCE of any model.” 支持：状态 LSTM 在区分度与校准上同时优于无状态 LSTM
- **[S2]** §VII-C Finding M1 第 2 段 — “The TTT models reach aggregate macro-F1 $0.423$ – $0.449$ and MCC $0.210$ – $0.247$ , below every baseline; only at $h=10$ do PMT-Stacked and PMT-Recall reach the highest MCC of any model ( $0.326$ and $0.323$ against $0.309$ ).” 支持：TTT 模型聚合区分度低于所有基线，仅 h=10 的 MCC 例外
- **[S3]** §VII-A Finding T1 第 1 段 — “RISTO places more predictions at or above confidence $0.7$ ( $13.1\%$ vs. $11.7\%$ on the LSTM, $14.0\%$ vs. $12.9\%$ on the Transformer) and has $20$ – $23\%$ lower ECE” 支持：RISTO 比 LOBERT 更自信且 ECE 低 20–23%
- **[S4]** §VII-A Finding T2 第 2 段 — “Raw $+$ msg recovers $52$ – $62\%$ of RISTO’s in-bin lead over raw (linear) from $0.6$ upward and raises the share at or above $0.7$ to $10.2\%$ , but closes none of the ECE gap ( $0.072$ )” 支持：区分度增益主要来自暴露消息流，校准增益主要来自编码
- **[S5]** §VII-B Finding T3 第 1 段 — “Removing any one mechanism raises ECE from $0.039$ to $0.050$ – $0.053$ and worsens MCE, Brier score, and NLL (Table III).” 支持：RISTO 三个机制各自对校准有贡献
- **[S6]** §VII-E Finding M3 第 1 段 — “The stateful LSTM takes $8.27$ ms per $512$ -event sequence, $1.01\times$ the LSTM, and the retrieval cache adds $14\%$ ; the TTT models take $7.3$ – $25\times$ as long as the stateful LSTM (Table V).” 支持：携带状态几乎免费，TTT 慢 7–25 倍
- **[S7]** §VII-A Finding T1 第 3 段 — “RISTO’s advantage costs inference time (Table IV): its embedding takes $2.94$ ms per window against LOBERT’s $1.16$ ms, and under batching, it cuts LSTM throughput by about a third and more than doubles peak memory.” 支持：RISTO 的推理成本代价
- **[S8]** §IX Limitations 第 1 段 — “The memory ablation is controlled in architecture but not in tuning: 16 trials cover the TTT models’ larger search spaces least, so small differences may partly reflect tuning effort.” 支持：论文自述调参预算不均的局限
- **[S9]** §IX Limitations 第 1 段 — “The tokenizer controls and leave-one-out run on the LSTM only, and session memory is not tested with the LOBERT representation.” 支持：论文自述表示消融只在 LSTM 上、记忆未与 LOBERT 组合
- **[S10]** §IX Limitations 第 1 段 — “Reported uncertainty is seed variation only and does not capture variation across the 10 test days.” 支持：不确定性只报告种子方差，未跨测试日检验
- **[S11]** §VII-D Finding M2 第 1 段 — “The stateful LSTM retains at least as many predictions as the LSTM at every threshold and is more discriminative at every threshold, by $0.016$ macro-F1 at $0.5$ rising to $0.042$ at $0.9$” 支持：状态 LSTM 在选择性预测各阈值上覆盖率不降且区分度更高
- **[S12]** §VII-C Finding M1 第 1 段 — “The memory-bank LSTM matches the stateful LSTM on macro-F1, Brier score, and NLL and trails it on MCC, ECE, and MCE.” 支持：检索缓存不增加区分度且校准更差
- **[S13]** §VIII Discussion 第 2 段 — “A plausible reason, which we do not test, is that a move over $10$ – $100$ events is driven mostly by the immediate state of the book, so day-long history has little to explain.” 支持：作者对 TTT 在短视野下无收益的推测（明确未检验）
- **[S14]** §X Conclusion 第 1 段 — “Whether test-time learning becomes worthwhile at wall-clock horizons remains an open question.” 支持：墙钟视野下 TTT 是否有用是开放问题

**论文自述局限**

- 记忆消融在架构上受控但调参不受控：16 次试验对 TTT 更大的搜索空间覆盖最少，小差异可能部分反映调参努力。
- tokenizer 对照和留一消融只在 LSTM 上运行，session memory 未与 LOBERT 表示一起测试。
- 研究使用事件时间和短视野，墙钟视野未探索；只覆盖三个流动性好的美股标的、单一数据提供方。
- 校准未做温度缩放，覆盖率比较针对未校准输出；类别加权损失使绝对校准误差部分反映加权，短视野不平衡时最明显。
- 报告的不确定性只有种子方差，不包含 10 个测试日间的变化；0.011 的 macro-F1 增益未做跨日显著性检验；测试期只覆盖单一市场状态。

**建议后续验证**

- 在固定墙钟视野（如 1 秒、5 秒）下重跑记忆消融，检验 TTT 是否在更长目标跨度上带来区分度或校准收益。
- 在 Transformer 上运行 RISTO 留一消融和 raw 对照，检验表示结论是否依赖下游模型。
- 将 LOBERT 表示与状态 LSTM/记忆库 LSTM 组合，检验表示与记忆的交互。
- 对状态 LSTM 相对无状态 LSTM 的 macro-F1 增益做跨测试日的显著性检验，并扩展到更多市场状态和更多标的。
- 在温度缩放后重新评估校准与选择性预测覆盖率，分离校准方法与表示/记忆的贡献。
- 为 TTT 模型分配与基线相当的调参预算，排除调参不足对结论的影响。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45357/fig-01.png)

*图 1：Fig. 5: Selective prediction: macro-F1 over the predictions retained at each confidence threshold, mean over 12 cells and eight seeds. Marker and segment color give coverage on a logarithmic scale; marker shape and line style identify the model (solid: baselines; dashed: TTT variants), with the stateful LSTM drawn heavier. The stateful LSTM has the highest retained macro-F1 at every threshold while retaining at least as many predictions as the LSTM. ｜ 出处：https://arxiv.org/html/2612.45357v1/memory_selective_prediction.png*

---

## 论文 B｜CodeWorld-Bench: Evaluating Code-to-Video Pipelines from Scene Construction to Video Synthesis

> **本篇主线：**CodeWorld-Bench用可编辑场景程序与事件级回放，评测代码到视频全流程并追踪错误传播。

- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.CL
- 原文链接：https://arxiv.org/abs/2612.45348v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

视频生成模型已经能从短提示和参考图合成细节丰富的镜头，但“导演”一个镜头——精确控制动作何时发生、主体如何交互、相机拍到什么——仍然困难。论文指出，几个词可以指定哪些动作必须同时发生或什么应触发一次运动，但规划每个主体和相机如何运动以满足这些约束要难得多。

代码到视频（code-to-video）生成把这种规划交给编码智能体：给定请求和开场图，智能体写一个协调动作与相机的场景程序，渲染器把它变成简化动画（guide），视频生成器再跟随这个 guide 合成视频。问题在于，如果只给生成器一个参考动画，可以测试它“跟随计划”的能力，但“制定计划”本身就是任务的一部分。论文因此要评测完整流水线：场景构建、在共同计划下的合成、以及端到端生成。

这篇论文值得读的地方在于它把同一个请求事件沿“程序执行→渲染→视频合成”三段追踪，并用单事件编辑做因果干预。它不只问“最终视频好不好”，还问“错误发生在哪一段、生成器会不会照抄 guide 里的错误”。这对判断编码智能体与视频生成器各自该改什么，提供了可操作的诊断信号。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇工作属于 agentic AI 方向下的“代码到视频生成”评测线：编码智能体作为规划者写场景程序，视频生成器作为执行者跟随渲染出的 guide。论文的定位是基准与评测协议，而不是提出新的生成模型。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 自然语言请求 + 开场图像；场景构建阶段另给 Three.js 实现说明（可寻址时钟、注册实体、可查询相机） |
| 输出（场景构建） | 可执行场景程序，独立回放产生无纹理 guide 与带纹理 guide |
| 输出（视频生成） | 按请求时长生成的视频；固定 guide 轨道下所有生成器接收同一参考程序渲染 |
| 成功标准（Task） | 视频对照完整 rubric 满足请求；rubric 覆盖取景、相机运动、交互的时序与顺序 |
| 成功标准（Fidelity） | 视频对照所给 guide 的内容保真与时序保真（时序容差 1/12 s） |
| 规模 | 49 个设定、48 个场景、六个任务族；284 条 rubric 项；12 个编码智能体配置、10 个视频生成器 |

六个任务族是：UE 导航与编辑（17 个设定）、定时局部编辑（10）、体育交互（8）、运动与相机（4）、物理与支撑（6）、多物体状态（4）。每个设定要求一段 5–15 秒的连续镜头，平均时长 9.3 秒。论文还设计了两个访问控制请求，要求对授权卡与未授权卡在同一办公室走廊做出相反响应，以隔离“请求条件”的作用。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有评测各自只覆盖流水线的一段。有的基准检查渲染预览中的场景属性，有的用带时间戳的引擎事件作为视频评测参考，有的研究生成器如何利用视觉 guide。论文在表 1 中把自身与这些工作逐项对照：CodeWorld-Bench 是唯一在“场景构建、生成视频、流水线比较”三块都打勾、且同时具备跨阶段链接（状态→guide→视频）、Direct 基线和事件编辑的工作。

更具体地说，如果只看 guide 与最终视频的对比，可以揭示合成阶段何时丢失了可见线索；但如果接触顺序在 guide 本身就不清楚，要判断智能体的计划错在哪，就需要来自运行中程序的证据。论文举的例子是：一个 agent 引导的视频里落地顺序不清，可能是程序里顺序写反了，可能是相机角度让两次接触看起来同时，也可能是生成器丢失了 guide 中可见的区分。

**既有路线及其局限（据论文表 1 与相关工作）**

- 纯视频基准（视觉质量、提示遵循、运动、物理合理性）：不涉及场景程序与 guide，无法定位错误发生在规划还是合成。
- 场景预览类基准（如检查 Blender 场景属性及其在渲染预览中的可见性）：覆盖构建与 guide，但不做端到端视频比较，也没有事件编辑。
- 引擎事件参考类基准（用带时间戳的引擎事件评测视频）：有日志到视频的链接，但缺少 Direct 基线与事件编辑。
- 视觉 guide 利用研究（如研究生成器如何保留 guide 结构并补全细节）：聚焦 guide→视频一段，不评测智能体构建。
- 并发工作（同时评测 agent 构建的预览与其引导的视频）：有 guide→视频与 Direct 基线，但论文表 1 标注其无事件编辑。

> **缺口一句话**
>
> 现有评测要么只看场景构建、要么只看 guide 到视频，缺少把同一请求事件沿“程序执行→渲染→合成”全程追踪、并用单事件编辑检验 guide 错误是否传播到视频的统一协议。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“评测协议”而不是改生成模型。理由来自问题结构：代码到视频流水线有两个可出错的规划者（编码智能体）和一个执行者（视频生成器），如果只测最终视频，无法区分错误来源。因此它把每个请求事件定义成可观测事件（参与者、观察窗口、容差），然后在三个阶段分别取证：回放程序得到执行分 W，检查相机在采样时刻拍到什么得到投影分 P，最后对视频分别评 Task（对照请求）和 Fidelity（对照 guide）。

> **改动逻辑**
>
> 关键不是加更多指标，而是让同一事件在三段都有证据，并制造可控的冲突：用作者参考程序固定相机路径，只改一个事件，看生成器是跟随请求还是跟随 guide。这样“生成器会不会照抄错误计划”从猜测变成可测的因果问题。

借力点有两个。第一，程序是可回放的：即使相机遮挡让渲染画面看不清，回放仍能读出物体与相机的变换，论文报告在 12 条要求上回放区分了通过程序与失败程序，而两者的投影检查都不确定。第二，参考程序可编辑：保持请求、开场图和相机路径不变，只改一个事件，就能把“guide 与请求冲突”作为干预变量。

> **代价与适用边界**
>
> 代价是评测依赖可执行场景程序（Three.js）和大量人工定义的 rubric 与容差，且部分判断由自动评估器完成，论文用人工评估做了校准。边界是：基准聚焦短连续镜头与可观测事件依赖；更长的序列和多视角、以及 agent 程序中相互作用的错误，论文明确列为局限。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法可以理解为一条“三段取证 + 一次干预”的评测流水线。对每个设定，作者先准备一段参考录像说明预期动作或视角，并为每个请求写一个可执行参考程序，渲染出带纹理与无纹理两种 guide。评测时，编码智能体在看不到未来帧、参考代码和私有检查的条件下写程序；程序被独立回放，产生无纹理 guide（中性材质）和带纹理 guide；视频生成器通过各自原生接口接收 guide 合成视频。

*三条评测轨道*

| 轨道 | 输入 | 测什么 |
| --- | --- | --- |
| 场景构建 | 请求 + 开场图 + Three.js 实现说明 | 程序回放的执行分 W、投影分 P、guide 外观 |
| 固定 guide 视频生成 | 作者参考程序渲染的 guide | 不同生成器在同一计划下的 Task 与 Fidelity |
| 端到端生成 | 请求 + 开场图 | Direct（无 guide）对比 agent 引导流水线 |

**从输入到输出的操作步骤**

1. **定义可观测事件**：每个事件指定参与者、观察窗口和可接受变化。例如访问控制任务中，接近角度可以变化，但门只能在绿灯后打开；卡片轨迹、信号、门响应和最终状态分开检查，即使最终状态正确也能发现提前开门。
2. **回放程序取执行证据**：独立回放提交的程序，读取物体与相机随时间的变换。执行分 W 检查状态、几何关系和运动；对快速接触，若回放复现了存档轨迹，则在视频帧之间采样。
3. **检查相机投影**：投影分 P（视频侧为 P_task）按每条准则的采样规则检查相机在采样时刻拍到什么。物体可能在多数采样帧可见，却在穿越边界时被遮挡，因此投影检查可能不确定。
4. **渲染 guide 并合成视频**：程序渲染出无纹理 guide（中性材质）与带纹理 guide。视频生成器接收 guide 合成视频；固定 guide 轨道下所有生成器接收同一参考程序渲染，端到端轨道下接收 agent 程序渲染。
5. **分别评 Task 与 Fidelity**：Task 用完整 rubric 对照请求评视频，评估器看不到 guide、程序和条件标签；Fidelity 对照所给 guide 评内容保真（对象/关系及其顺序或方向）与时序保真（允许 1/12 s 偏移）。
6. **做单事件编辑干预**：在十个参考程序中各改一个事件，保持请求、开场图和相机路径不变，比较编辑 guide 与对照 guide 生成的视频，检测指定违规是否被复现。

**公式**

```text
$S_{s}=\frac{\sum_{i\in I_{s}}w_{i}v_{i}}{\sum_{i\in I_{s}}w_{i}}$
```

**白话：**白话解释：对设定 s 的所有适用检查项 I_s 做加权平均。通过得 v_i=100，失败得 0，无法判定的观测得 50（半信用）；每项权重为 1，只有视频 Task 中的开场项权重为 1/2。W、P、Task 都用这个公式聚合。

**公式**

```text
$\mathrm{Overall}_{\rm scene}=C=0.50\,W+0.30\,P_{\rm task}+0.20\,P_{\rm look}$；$\mathrm{Overall}_{\rm video}=0.70\,\mathrm{Task}+0.20\,F+0.10\,Q$
```

**白话：**白话解释：场景构建总分 C 由执行分 W（50%）、投影分 P_task（30%）和 guide 外观 P_look（20%）组成；视频总分由 Task（70%）、guide 保真 F（20%）和视觉质量 Q（10%）组成。Q 是六项视觉测量的组合，视频总分只用于固定无纹理参考 guide 的条件。

> **贯穿例子：访问控制任务**
>
> 同一段 12 秒办公室走廊场景有两个请求：授权卡要求第二次接近时绿灯、门在绿灯后打开；未授权卡要求第二次接近时琥珀灯、门保持关闭。检查分四行：卡片路径（2.7–6.7 s 接近、撤回、再更近地返回）、信号（2.7–7.5 s 第一次待机、第二次绿或琥珀）、门响应（0–9.5 s 绿灯后才开或拒绝）、最终状态（9.5–12 s 绿灯开门持续或琥珀关门持续）。论文图 4 的例子中，卡片轨迹满足执行、投影和视频 Task 标准，但与给 Wan 的 guide 不同：6 s 时只有 guide 里是绿灯。含开场和相机路径后，W=100（6/6），P≈83.33（5/6，来自四个通过和两个未解决），Task≈81.82（4.5/5.5，相机路径失败、开场半权重）。这个例子说明内容与时序可以分离，也说明未解决项按半信用计入。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：12 个编码智能体配置在 49 个设定上构建场景（588 个程序）；9 个智能体的 421 个程序用于端到端合成；6 个支持 Direct 的生成器参与主比较（Kling v4、Seedance 2.5、Wan 3.0、MiniMax H3 为主比较四家，扩展加入 LynnReal-Omni 和 Cosmos 3 Super）；10 个生成器都接收无纹理参考 guide。所有区间用 10,000 次整场景配对 bootstrap。

*端到端 Task 增益（表 8，49 个设定，同一批 421 个程序）*

| 生成器 | Direct | 无纹理 agent guide | 带纹理 agent guide | 增益 [95% CI] |
| --- | --- | --- | --- | --- |
| Kling v4 | 50.99 | 81.81 | 84.60 | +30.83 [24.45,37.08] |
| Seedance 2.5 | 51.10 | 81.02 | 79.17 | +29.93 [23.88,36.37] |
| Wan 3.0 | 55.00 | 77.17 | 77.84 | +22.17 [16.42,27.83] |
| MiniMax H3 | 47.55 | 66.83 | 67.27 | +19.28 [13.57,25.25] |
| LynnReal-Omni | 46.16 | 69.52 | 67.45 | +23.36 [17.37,29.31] |
| Cosmos 3 Super | 28.93 | 54.39 | 57.09 | +25.45 [17.65,32.62] |
| 主比较四家 | 51.16 | 76.71 | 77.22 | +25.55 [21.55,29.60] |
| 全部六家 | 46.62 | 71.79 | 72.24 | +25.17 [21.46,28.80] |

数字解读：六家生成器平均 Task 从 Direct 的 46.62 升到无纹理 agent guide 的 71.79，增益 25.17 分，约为无纹理参考 guide 增益（83.6−46.62）的 68%。论文报告 agent 引导流水线在每个生成器、每个任务族都优于 Direct。事件完成率（所有非开场主事件全部通过）从 7.41% 升到 32.55%（agent guide）和 45.37%（参考 guide），agent guide 的增益 25.15 个百分点约为参考增益的 66%。场景构建方面，GPT-6.3 Astra 总分 85.37 最高，GPT-6.2 Astra 84.51 次之；432 个程序中 211 个（48.8%）满足所有事件。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持六家生成器平均 Task 与约三分之二增益的结论；S2 支持主比较四家的增益区间；S3 支持事件完成率的提升幅度。

> **读数字前先看条件**
>
> 这些增益是在“agent 程序 + 无纹理 guide”条件下、用 GPT-6.2 Astra 自动评 Task 得到的；Task 评估器看不到 guide 和条件标签。带纹理 guide 的平均变化只有 0.45 分（95% CI [−0.78,1.69]），且 Kling 与 Seedance 方向相反。人工评估在 588 个视频上测得 25.4 分增益，与自动的 25.6 分相差 −0.2 分（95% CI [−3.5,3.1]），说明主结论在人工口径下成立，但具体到单个生成器或单个任务族时区间更宽。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **场景动态 vs 仅相机运动（固定相机路径）** ｜ 状态：已报告
  - 设置：每个设定回放一个 Opus 5.5 程序，共 36 个设定；Camera-only 保留原相机轨迹但冻结初始场景，Full 恢复程序化场景变化（含光照与可见性），Static 重复开场帧；同一生成器内三者共享提示、开场图、接口和种子。
  - 结果：恢复场景动态使主事件分提高 34.95 分 [23.60,46.53]（LynnReal-Omni）和 26.34 分 [16.57,35.95]（MiniMax H3）；仅相机运动相对 Static 只加 1.25 和 6.90 分。
  - 判断：在相机路径固定时，场景动态是主要增益来源；相机运动本身贡献小。
- **纹理** ｜ 状态：已报告
  - 设置：同一批 agent 程序渲染无纹理与带纹理 guide，六家生成器比较 Task。
  - 结果：六家平均变化 0.45 分（95% CI [−0.78,1.69]）；Kling +2.79，Seedance −1.85，增益差 4.64 分 [0.53,8.75]。
  - 判断：纹理对平均 Task 影响很小且方向因生成器而异，不是主要增益来源。
- **几何细节（Coarse / Medium / Fine）** ｜ 状态：已报告
  - 设置：三个智能体的 36 个程序、12 个设定；运动、相机、光照、材质固定，每个物体一个盒子（Coarse）换成最多六个盒子（Medium）；四家商业生成器再恢复原始无纹理渲染（Fine）。
  - 结果：五家生成器 Medium 更高、五家 Coarse 更高，十个配对 95% 区间都包含零；Fine 相对 Medium 提高 5.04 分 [0.87,9.33]（探索性，混合了几何与外观变化）。
  - 判断：中等几何细节没有稳定收益；恢复原始渲染有小幅提升，但该比较混合了多个因素。
- **guide 来源敏感性（参考 vs agent）** ｜ 状态：已报告
  - 设置：39 个共享场景，九家智能体与十家生成器，无纹理 guide。
  - 结果：每家生成器用参考 guide 的平均 Task 都高于 agent guide，差距从 8.93（LynnReal-Omni）到 27.88（Cosmos 3 Super）；生成器对九个智能体的排序高度一致（Kendall 系数 0.920 [0.785,0.921]）。
  - 判断：agent 计划与参考计划之间仍有稳定差距，但不同生成器对智能体优劣的判断基本一致。
- **合成前程序选择（回顾性）** ｜ 状态：已报告
  - 设置：四家生成器、无纹理 guide；按执行分选择程序，或按开场与相机路径检查选择，或组合执行、投影、外观，或按其他场景的平均 Task 选择智能体。
  - 结果：均匀采样 76.71；按执行分 83.73；仅开场与相机路径 83.11；组合三项 85.52；按其他场景 Task 选智能体 86.95。最高执行分在 49 个设定中有 42 个并列。
  - 判断：在合成前用程序检查筛选计划能提高下游 Task，但这是回顾性分析，且执行分经常并列。
- **单事件编辑的错误传播** ｜ 状态：已报告
  - 设置：十个参考程序各改一个事件，保持请求、开场图、相机路径不变；四家生成器，编辑与对照各 40 个视频。
  - 结果：编辑 guide 生成的 40 个视频中 31 个检测到指定违规，40 个对照中 0 个（+77.5 个百分点，95% CI [57.5,92.5]）；主事件 19/24，校准事件 12/16。
  - 判断：生成器会复现 guide 中的错误，即使请求指定了正确动作。
- **匹配种子复现（LynnReal-Omni）** ｜ 状态：已报告
  - 设置：LynnReal-Omni 在十个干预对上用三个匹配种子。
  - 结果：编辑 guide 视频 22/30 检测到违规，对照 5/30（+56.67 个百分点 [26.67,83.33]）。
  - 判断：错误传播在匹配种子下仍然存在，但对照中也有少量违规。
- **完整 rubric 对单事件编辑的敏感性** ｜ 状态：已报告
  - 设置：事后用 GPT-6.3 Astra 对 80 个视频（424 项）应用原始 Task rubric，48 帧均匀采样。
  - 结果：六个主事件 24 对：关联准则 −39.58 分，完整 Task −12.50 分；三个校准事件 12 对：关联准则 −91.67 分，完整 Task −24.16 分；全部 40 对 Task 从 83.46 降到 69.55。落叶任务八个视频 Task 都是 100，但专门问重启时间时两个评估器都检测到 1 秒延迟。
  - 判断：完整 rubric 对单事件违规的敏感度低于针对性评估，且隐含时序约束可能不被 rubric 捕获。
- **人工评估校准** ｜ 状态：已报告
  - 设置：七名外部评估者对 80 个干预视频回答与 GPT-6.2 Astra 相同的四选一问题；五名外部评估者对 588 个视频评 Task。
  - 结果：违规票比例从对照 6.8% 升到编辑 71.4%；人类多数在 1/40 对照和 29/40 编辑视频中识别违规，GPT-6.2 Astra 为 0/40 和 31/40。端到端人工增益 25.4 分，自动 25.6 分，差 −0.2 [−3.5,3.1]。
  - 判断：自动评估与人工在关键结论上一致，但违规检测的具体计数有差异。
- **编码智能体配置消融（如去掉某组件）** ｜ 状态：未报告
  - 设置：材料未提供对编码智能体内部组件（如提示结构、工具、迭代次数）的消融实验。
  - 结果：材料未报告此类实验。
  - 判断：无法判断智能体内部哪些设计贡献了构建分数。
- **视频生成器内部组件消融** ｜ 状态：不适用
  - 设置：论文评测的是现成生成器，不涉及修改其内部组件。
  - 结果：不适用。
  - 判断：该基准不评测生成器内部设计。

分析段落：消融结果指向一个清晰的分工。在相机路径固定时，恢复场景动态带来 26–35 分的主事件提升，而仅相机运动只带来 1–7 分，说明 guide 的价值主要在“场景里发生了什么”而不是“相机怎么动”。纹理和中等几何细节没有稳定收益，提示 guide 的简化程度不是瓶颈。另一方面，参考 guide 与 agent guide 之间仍有 9–28 分的差距，且按执行分筛选程序能提高下游 Task，说明智能体的计划质量是当前流水线的主要短板之一。单事件编辑则从反面证明：生成器对 guide 的跟随很强，强到会复现错误，因此“先检查计划再合成”是有依据的干预点。

**论文自述局限**

- 基准聚焦短连续镜头与可观测事件依赖；更长序列和多视角才能测试物体状态是否跨镜头保持。
- 十个干预只在参考程序中隔离特定错误；agent 程序中的错误可能相互作用，例如错误运动同时把主体移出视野。
- 论文在讨论中提出自适应细节层次（LOD）作为未来方向，说明当前未测试按动作调整 guide 细节。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在六个任务族、49 个设定上，agent 引导的代码到视频流水线对六家支持 Direct 的生成器都优于 Direct，平均 Task 增益 25.17 分，约为参考 guide 增益的 68%。
- 事件完成率从 7.41% 升到 32.55%（agent guide）和 45.37%（参考 guide）。
- 程序回放能在渲染画面不确定时区分通过程序与失败程序；在 12 条要求上回放区分了两者。
- 生成器会复现 guide 中的错误：十个单事件编辑中，编辑 guide 视频 31/40 检测到指定违规，对照 0/40。
- 在相机路径固定时，恢复场景动态比仅相机运动带来大得多的主事件提升（26.34 与 34.95 分 vs 1.25 与 6.90 分）。
- 纹理对平均 Task 影响很小（0.45 分），中等几何细节没有稳定收益。

**结论成立的条件**

- 结论基于 49 个设定、48 个场景的短连续镜头（5–15 秒），平均 9.3 秒。
- 主比较依赖 GPT-6.2 Astra 自动评 Task，评估器看不到 guide 和条件标签；人工评估在 588 个视频上校准了端到端增益，但违规检测计数与自动评估有差异。
- 增益区间是整场景配对 bootstrap 的条件区间，条件于观测到的程序、视频和判断。
- 带纹理 guide 的结果因生成器而异，平均效应不显著。
- 单事件编辑的结论来自十个参考程序、四家生成器，且评估协议在看过三家生成器的汇总结果后定稿、再评 MiniMax H3。

**仍不确定或未覆盖的部分**

- 更长序列、多视角、跨镜头状态保持未测试。
- agent 程序中相互作用的错误如何传播未系统研究。
- 编码智能体内部哪些设计贡献了构建分数，材料未报告消融。
- 自适应细节层次（LOD）是否能减少编码时间与 token 用量同时保持事件完成，论文只作为未来方向提出。
- 与同方向其他工作的相对位置，需与其他篇的证据对照后再比较。

> **带走一句话**
>
> 代码到视频的瓶颈不只在生成器：agent 写的计划本身会出错，而生成器会忠实复现这些错误；因此评测必须沿“程序→guide→视频”追踪同一事件，并在合成前检查计划。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §6.1 第 1 段 — “Across six generators, mean Task is 46.62 for Direct, 71.79 with untextured agent guides, and 83.6 with untextured reference guides (Tables 5 and 8).” 支持：六家生成器平均 Task 从 Direct 到 agent guide 的增益，以及相对参考 guide 的比例。
- **[S2]** §6.1 表 7 第 1 行 — “All 49 settings | 421 | 51.16 | 76.71 | 77.22 | $+25.55\ [21.55,29.60]$ | $+26.06\ [22.31,29.87]$” 支持：主比较四家生成器在 49 个设定上的 Task 增益及区间。
- **[S3]** §6.1 事件完成率段 — “the mean all-event pass rate rises from 7.41% to 32.55% with untextured agent guides and to 45.37% with untextured reference guides” 支持：事件完成率在 agent guide 与参考 guide 下的提升。
- **[S4]** §7.2 第 1 段 — “The event evaluator detects the specified violation in 31 of 40 videos generated from edited guides and in none of the 40 controls” 支持：单事件编辑中生成器复现 guide 错误的结论。
- **[S5]** §6.2 场景动态段 — “Restoring scene dynamics increases mean primary-event scores by 34.95 points $[23.60,46.53]$ for LynnReal-Omni and 26.34 points $[16.57,35.95]$ for MiniMax H3” 支持：固定相机路径时恢复场景动态的主事件增益。
- **[S6]** §6.2 纹理段 — “Adding texture changes mean Task by only 0.45 points across six generators (95% CI $[-0.78,1.69]$, Table 8).” 支持：纹理对平均 Task 影响很小。
- **[S7]** §5.1 What replay reveals 段 — “On 12 requirements, replay distinguished a passing program from a failing one even though both projection checks were inconclusive.” 支持：程序回放在投影不确定时仍能区分程序好坏。
- **[S8]** §7.4 端到端增益段 — “With untextured guides from these programs, human evaluators measured a mean Task gain of 25.4 points over Direct. On the same videos, GPT-6.2 Astra measured a gain of 25.6 points (Table 13).” 支持：人工评估与自动评估在端到端增益上的一致性。
- **[S9]** §6.3 第 1 段 — “The mean Task gap ranges from 8.93 points for LynnReal-Omni to 27.88 for Cosmos 3 Super (Table 10).” 支持：参考 guide 与 agent guide 之间的差距范围。
- **[S10]** §6.4 第 1 段 — “selecting programs by execution score raises mean Task from 76.71 under uniform sampling to 83.73 (Table 52).” 支持：合成前按执行分筛选程序能提高下游 Task。
- **[S11]** §4.1 Aggregation 公式 — “$S_{s}=\frac{\sum_{i\in I_{s}}w_{i}v_{i}}{\sum_{i\in I_{s}}w_{i}}.$” 支持：评分聚合公式：通过 100、失败 0、未解决 50，开场半权重。
- **[S12]** §4.1 Overall scores 公式 — “$\mathrm{Overall}_{\rm scene}=C=0.50\,W+0.30\,P_{\rm task}+0.20\,P_{\rm look},$” 支持：场景构建总分的权重构成。
- **[S13]** §3.2 访问控制例子 — “With the opening and camera path included, $W=100$ (6/6), $P\approx 83.33$ (5/6 from four passes and two unresolved), and Task $\approx 81.82$ (4.5/5.5, with a failed camera path and half weight for the opening).” 支持：贯穿例子中 W、P、Task 的具体计算与未解决项半信用。
- **[S14]** §5.1 第 1 段 — “Of these, 211 (48.8%) satisfy every event.” 支持：432 个程序中满足所有事件的比例。
- **[S15]** §7.3 落叶任务段 — “All eight leaf videos score 100 on Task.” 支持：完整 rubric 对隐含时序约束不敏感的例子。
- **[S16]** §7.4 事件违规段 — “A human majority identified the violation in one of 40 controls and 29 of 40 videos generated from edited guides. GPT-6.2 Astra flagged 31 of those 40 videos and no controls” 支持：人工与自动评估在违规检测计数上的差异。
- **[S17]** §8 Limitations 段 — “CodeWorld-Bench focuses on short, continuous shots with observable event dependencies.” 支持：论文自述的适用范围局限。
- **[S18]** §8 Limitations 段 — “Errors in agent-built programs can interact, as when an incorrect movement also takes the subject out of view.” 支持：agent 程序错误相互作用的局限。

**论文自述局限**

- 基准聚焦短连续镜头与可观测事件依赖；更长序列和多视角才能测试物体状态是否跨镜头保持。
- 十个干预只在参考程序中隔离特定错误；agent 程序中的错误可能相互作用，例如错误运动同时把主体移出视野。
- 自适应细节层次（LOD）只作为未来方向提出，当前未测试按动作调整 guide 细节。

**建议后续验证**

- 在更长序列和多视角设定上复现“程序→guide→视频”追踪协议，检验物体状态跨镜头保持的评测是否可行。
- 对 agent 程序中相互作用的错误做系统研究，例如错误运动导致主体出画时如何归因。
- 测试自适应 LOD 是否能减少编码时间与 token 用量，同时保持事件完成率与 guide 保真。
- 在更多生成器和更多单事件编辑上复现错误传播实验，并检验匹配种子下对照违规率的来源。
- 用独立人工评估在更多任务族上校准自动 Task 评估器，特别是隐含时序约束的检测。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45348/fig-01.jpg)

*图 1：Figure 2 : Holding a pose as the camera moves. With only the request and opening image (Direct), Kling v4 misses the midair hold. Given an animation from our reference program (Ref. guide), the same generator preserves the hold (Guided). The order in which the athlete’s feet touch down remains unclear in the generated video. ｜ 出处：https://arxiv.org/html/2612.45348v1/cw075-klingdirect-032.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45348/fig-02.png)

*图 2：Figure 4 : Event-level evaluation of an access request. The dashed path denotes Direct generation. The card trajectory satisfies execution, projection, and video Task criteria but differs from the guide supplied to Wan. At 6 s the signal is green only in the guide. The four displayed events illustrate how content and timing can diverge. With the opening and camera path included, $W=100$ (6/6), $P\approx 83.33$ (5/6 from four passes and two unresolved), and Task $\approx 81.82$ (4.5/5.5, with a failed camera path and half weight for the opening). ｜ 出处：https://arxiv.org/html/2612.45348v1/cw057-pipeline-paper.png*

![（Uncaptioned image）](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45348/fig-03.png)

*图 3：Table 4 : Scene construction by coding agent. The overall score $C$ combines execution (50%), projection (30%), and mean guide appearance (20%). Bold and underline mark the two highest distinct scores per metric. ｜ 出处：https://arxiv.org/html/2612.45348v1/cw035-gpt.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45348/fig-04.png)

*图 4：Figure 5 : Scene construction across all 12 coding agents. Each panel pairs the supplied opening image with the first textured frame rendered from each program. Agents appear in the order of Table 4 , read from left to right across the two rows. ｜ 出处：https://arxiv.org/html/2612.45348v1/cw061-agents2-main.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45348/fig-05.png)

*图 5：Figure 6 : Selective edits under common guidance. Each panel shows the opening image, an untextured guide from a human-authored program and the outputs of ten video generators. The guide and outputs are aligned to the indicated time. ｜ 出处：https://arxiv.org/html/2612.45348v1/cw067-video1-main.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45348/fig-06.png)

*图 6：Figure 8: Synchronized lighting under a shared power failure. At 8 s, the left (1) and rear (2) buildings must lose power together while the front building (3) remains lit. The three generators receive the same untextured reference guide. The frames illustrate the second outage within the full 2.5–9 s assessment window (frames 188, 192, and 196 at 24 Hz, or 235, 240, and 245 at 30 Hz for Wan). ｜ 出处：https://arxiv.org/html/2612.45348v1/cw020-guide-188.png*

---

## 论文 C｜Constant Share: Compute-Optimal Recursive Self-Improvement

> **本篇主线：**固定总预算下，自我改进只花4%调用即停，比跑完或不停更优。

- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.LG
- 原文链接：https://arxiv.org/abs/2612.45343v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

自我改进的 AI 系统会重写自己的提示词、代码和智能体，但一个基本问题没有原则性答案：什么时候该停止改进、开始部署？论文指出，改进（在带标签问题上测试候选版本，每次测试算一次 check）和部署（用当前版本回答新问题）共享同一个固定的模型调用总预算。花太少，部署时系统弱；花太多，留给部署的调用不够。

论文把这个问题类比为预训练的 compute-optimal scaling：给定固定总预算 B，目标是最大化总正确回答数。它重放了 466 条已记录的运行（总预算 16,384 次调用），发现把自我改进跑到日志结束（full-run baseline）平均花掉 27% 的调用在 check 上，正确回答数反而比完全不改进（no-improvement baseline）少 13%；而一旦在总预算的 4% 处停止改进，同样的运行从亏损变成 13% 的增益。循环本身没变，变的只是停止点。

这篇论文值得读的地方在于：它不只给一个经验规则，而是先检验“等进展停滞再停”这一常见直觉是否成立，再用五个定理说明为什么观察单次运行的进展信号帮助很小、什么量决定最优改进份额，最后给出一个不看分数、只按总预算比例停止的规则，并在设计集、测试集、新模型长运行和按 token 计价的设定下分别检验其边界。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于 agentic AI 中“递归自我改进 / 计算分配”这条线：研究一个自我改进循环在固定总调用预算下，应该把多少调用花在改进上、多少留给部署。具体任务设定是：输入一个初始版本 v0（提示词或智能体代码）、一个带标签的选择集（大小 L）、一个总预算 B；循环每轮提出候选改写并在选择集上打分，接受满足接受准则的候选；输出是停止改进的轮次 t 以及用当时持有的版本部署得到的正确回答数。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 初始版本 v0；选择集 L 个带标签问题；总预算 B 次模型调用；循环的接受准则 |
| 循环动作 | 每轮提出候选改写，在选择集上打分（每次打分算一次 check），按准则接受候选 |
| 输出 | 停止轮次 t；用第 t 轮持有的版本回答 B−C_t 个新问题 |
| 成功标准 | 最大化 V_t=(B−C_t)q_t，即部署阶段正确回答数；报告为每 1,000 次调用的正确数 1000V_t/B |
| 对比基线 | no-improvement（从不改进，得 Bq0）与 full-run（跑到日志最后一轮） |

材料明确说明，check 只计任务模型在选择集上的尝试，不计写候选的调用（附录 D.10 说计入后变化很小）；部署阶段回答新问题的调用计入总预算。论文还说明，这个目标沿用临床试验和 A/B 测试的固定时域视角，并假设改进阶段和部署阶段的每次调用同价（按 token 计价的变体在 §D.11 单独讨论）。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有自我改进循环的停止方式主要有两类。一类是固定改进上限（固定轮数或固定 check 数），它完全不看后面还有多少部署调用，因此总预算一变就可能严重偏离最优。另一类是停滞规则（连续若干轮没有接受候选，或最高分若干轮不变），它依赖一个未经检验的前提：停滞的运行在下一轮收益会很小。论文在 823 条记录运行上检验这个前提，发现它不成立：在同一轮次、同一选择集大小下，停滞时间翻倍对下一轮准确率增益的影响是 0.00 点（CI −0.02 到 0.02）；刚接受候选后的轮次平均加 0.13 点，停滞十六轮以上的轮次反而加 0.16 点。

**既有路线及其局限**

- 固定改进上限（固定轮数或 check 数）：忽略总预算大小，总预算变化时损失可达 20.0%（固定 check 数在 8,192 调用处）。
- 停滞规则（连续五轮无接受候选、最高分五轮不变、自适应耐心等）：依赖“停滞意味着接近完成”的前提，但数据显示停滞时间不预测下一轮增益；且观察单次运行并不比在未观察的重复运行上停在同一轮更好（五轮停滞规则差 −1.1，CI −2.7 到 0.7）。
- 秘书问题式规则（先跑固定比例再接受第一个改进）：同样只看分数相对顺序，在随机顺序下不优于最佳固定候选数。
- 使用总预算但依赖运行内进展信号的规则（首次回本、平均速度、学习曲线）：在表 2 中仍落后 4% 规则，最坏损失 5.9% 到 17.0%。
- 论文指出，近期停止规则（自演化循环、技能演化、提示优化、单答案精炼、进化搜索等）都没有建模“后面还有多少部署”。

> **缺口一句话**
>
> 现有停止规则要么不看总预算，要么依赖“停滞预示收益递减”这一在数据中不成立的信号；缺少一个把改进份额与总预算绑定、且不依赖运行内分数观察的原则性规则。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的改动点不是改进算法本身，而是“何时停止改进”这个决策环节。推演逻辑是：如果版本（包括初始版本）以随机顺序到达，且每个候选的成本事先固定，那么循环持有的版本准确率只取决于测过哪些版本，不取决于它们到达的顺序；而只看分数相对顺序的规则（包括数停滞轮数的规则）能看到的只有顺序。因此这类规则在平均意义上不可能超过最佳固定候选数（定理 1）。即使规则能看到每一步的精确准确率，在收益递减或独立抽样下，它能比最佳固定数多拿的也很有限（定理 2：在 4% 份额处至多 4.3%）。

> **改动逻辑**
>
> 既然观察单次运行帮助很小，真正要决定的就只是“事先分配多少 check”。定理 3 给出：最优份额 n*/B = ε/(1+ε)，其中 ε 是准确率对 check 数的弹性（多 1% check 带来的准确率百分比增益）。当只知道弹性范围时，定理 5 证明一个常数份额在所有只看自身运行的规则中具有最好的最坏情况保证。于是规则退化为：不看分数，按总预算的固定比例停止。

> **借力点、代价与适用边界**
>
> 借力点：把问题从“运行内何时停”转成“总预算的固定份额”，规则不需要读选择分数，适用于任何能计数的循环；代价：4% 这个具体数值是在设计运行上选的，不是理论推出的，且弹性不跨任务–模型迁移，高弹性循环上会停得太早（如 SWE-bench Verified 编码智能体弹性 14%，4% 规则 319 对 full-run 347）。适用边界：定理假设版本随机顺序、日志不预测未来增益或收益递减；若日志能预测未来增益，自适应停止仍可能优于常数份额；若按 token 计价且提示词变长，改进只在准确率增长快于调用价格增长时才划算。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分两层：理论层给出最优份额由弹性决定、常数份额在弹性范围未知时最坏情况最优；规则层把理论落成一个默认值。规则本身极简：当总预算 B 已知时，改进到第一个满足 C_t ≥ 0.04B 的轮次 t 就停，整轮不截断，剩余 B−C_t 次调用全部用于部署。4% 是在 317 条设计运行上从 0.5% 到 20% 的 11 个份额中选出的最佳值（表 7），测试运行未参与选择。

*输入输出与规则参数*

| 项目 | 内容 |
| --- | --- |
| 输入 | 总预算 B（粗略估计即可）；循环每轮的 check 消耗 C_t；初始版本 v0 |
| 规则 | 停止于第一个 C_t ≥ 0.04B 的轮次；不读选择分数；整轮不截断 |
| 输出 | 停止轮次 t 与持有版本；部署用 B−C_t 次调用 |
| 可选变体 | 若已知同任务–模型对的弹性 ε，用 ε/(1+ε) 替代 4%；准确率不增长时用 0 |

**操作步骤**

1. **估计总预算 B**：把改进阶段的 check 和部署阶段回答新问题的调用加总；若多个任务共享预算则求和。论文说粗略估计即可：B 偏差两倍时，实际份额 2% 或 8% 分别给 445.3 或 440.6 正确数/千次调用，对比 4% 的 444.3。
2. **运行改进循环并累计 check**：每轮提出候选并在选择集上打分，按循环原有接受准则接受候选；累计 C_t。check 只计任务模型在选择集上的尝试，不计写候选的调用。
3. **在阈值处停止**：当 C_t ≥ 0.04B 时停止改进，不截断当前轮；保留当时持有的版本。
4. **部署**：用剩余 B−C_t 次调用回答新问题，统计正确回答数 V_t=(B−C_t)q_t。
5. **可选：用弹性替换 4%**：若有同任务–模型对的已完成运行，估计弹性 ε，用 ε/(1+ε) 作为份额；若准确率不增长则份额为 0。论文提醒：已完成运行本身已留下可复用版本。

**公式**

```text
V_t = (B − C_t) q_t，最优份额 n*/B = ε(n*)/(1+ε(n*))，其中 ε(n) = n q'(n)/q(n)
```

**白话：**白话解释：V_t 是停止在第 t 轮后的总正确回答数，等于剩余调用数乘以持有版本的准确率 q_t。ε 是弹性：check 数增加 1% 时准确率增加的百分比。定理 3 说最优 check 数 n* 满足 n*/(B−n*) = ε，即最优份额是 ε/(1+ε)。弹性越大，越值得多花调用改进。

> **贯穿例子：总预算 262,144 次调用的长运行**
>
> 取论文的 40 条长运行之一：总预算 B=262,144 次调用，每轮花 64+256t 次 check（选择集 64 题、每轮最多 4 个候选）。4% 阈值是 10,485.76 次 check，在 t=41 轮后达到（C_41=64+256×41=10,560）。此时停止改进，剩余约 251,584 次调用用于部署。对比：full-run 跑满 160 轮，花 41,024 次 check（约 16%），只剩约 221,120 次部署调用。论文报告在 262,144 调用处，4% 规则比 full-run 平均多 28.4 个正确回答/千次调用（CI 21.5 到 34.6），即 10% 增益。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：四个测试集共 466 条运行（333 条公开测试运行、32 条作者生成的贪心运行、37 条 GEPA 运行、64 条 HyperAgents 运行），主平均覆盖总预算 32,768、65,536、131,072、262,144 次调用，四个测试集等权；另有 40 条新模型长运行（Ministral 3 14B 与 SmolLM2 1.7B，各 160 轮）单独报告。4% 规则只在 317 条设计运行上设定，测试运行未参与。所有调用同价。

*表 1：4% 规则在四个测试集与长运行上超过两个基线（每 1,000 次调用的正确回答数）*

| 运行集 | 运行数 | 不改进 | 跑完 | 4% 规则 | 对跑完的领先（95% CI） |
| --- | --- | --- | --- | --- | --- |
| 公开测试 | 333 | 369.7 | 405.3 | 428.4 | +23.1 [17.0, 30.3] |
| 作者贪心 | 32 | 260.8 | 322.2 | 327.1 | +4.9 [−0.4, 9.5] |
| GEPA | 37 | 614.0 | 650.7 | 664.3 | +13.7 [11.6, 15.6] |
| HyperAgents | 64 | 260.0 | 343.0 | 357.4 | +14.4 [4.8, 24.9] |
| 长运行 | 40 | 280.3 | 287.8 | 316.2 | +28.4 [21.5, 34.6] |

数字解读：在四个测试集等权平均（表 2）下，4% 规则平均 444.3 正确数/千次调用，比不改进基线（376.1）多 68.2（18%），比跑完基线（430.3）多 14.0（3%），比常见的“五轮停滞即停”规则（427.4）多 16.9（4%）。它相对事后最优份额的损失在 8,192 到 262,144 六个总预算上最多 0.8%，而表 2 中所有忽略总预算的规则在某个总预算上至少损失 3.5%。按 17 个任务–模型对等权，4% 规则平均损失 3.9%，16 个基线/竞争规则损失 5.4% 到 19.7%。对跑完基线的领先在调用稀缺时最大（32,768 调用处 +40.5，CI 33.2 到 48.6）。

> **读数字前先看条件**
>
> 第一，4% 规则在 13/17 个任务–模型对上领先跑完基线，另 4 个持平（区间含零）；作者贪心运行集上对跑完的领先区间含零。第二，公开测试运行较短，262,144 调用处只有 56/466 条运行长到能花掉 4%，这有利于跑完基线；长运行去掉了这个限制，领先扩大到 10%。第三，按 token 计价时 4% 规则仍胜跑完基线，但对不改进基线的领先消失，GEPA 上不改进基线给出两倍以上正确回答。第四，弹性不跨任务–模型迁移：Ministral 在 MMLU-Pro 上不改进基线领先 4% 规则 35.8（CI 25.3 到 47.5）；SWE-bench Verified 编码智能体上 full-run 347 对 4% 规则 319。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 表 1 与表 2 支持“4% 规则在四个测试集和长运行上超过两个基线及 14 个竞争规则”的结论；表 2 的损失列支持“忽略总预算的规则在某个总预算上至少损失 3.5%”。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **份额取值（0.5% 到 20% 共 11 个）** ｜ 状态：已报告
  - 设置：在 317 条设计运行上选份额，再在测试运行上重放
  - 结果：设计运行上 4% 最佳（412.3）；测试集平均上 1.0% 到 7.1% 的份额都在事后最优份额的 1% 以内，4% 为 444.3，3% 为 445.6
  - 判断：最优份额附近很平坦，4% 是设计集选出的合理默认值，但具体数值不是理论推出的
- **停滞时间对下一轮增益的预测力** ｜ 状态：已报告
  - 设置：650 条公开运行，比较同轮次同选择集大小下不同停滞时间的下一轮准确率增益
  - 结果：停滞时间翻倍改变增益 0.00 点（CI −0.02 到 0.02）；刚接受后 +0.13，停滞 16 轮以上 +0.16
  - 判断：停滞不预示收益递减，停滞规则的前提不成立
- **观察单次运行 vs 未观察的重复运行** ｜ 状态：已报告
  - 设置：在一条运行上选停止轮次，同时应用到该运行和同配置不同种子的重复运行
  - 结果：五轮停滞规则：观察运行 412.2，重复运行 413.4，差 −1.1（CI −2.7 到 0.7）；六个等待改进的规则在公开运行上差 −2.3 到 1.2
  - 判断：观察单次运行不带来额外信号，与定理 1 一致
- **弹性预测最优份额** ｜ 状态：已报告
  - 设置：17 个任务–模型对，用测得的弹性排序最佳份额
  - 结果：秩相关 0.91（CI 0.81 到 0.95）；弹性预测份额平均损失 0.9%（最多 4.4%），4% 规则平均损失 3.9%（最多 18.8%）
  - 判断：弹性是决定最优份额的正确量，但需要同任务–模型对的已完成运行
- **弹性跨任务–模型迁移** ｜ 状态：已报告
  - 设置：用其他任务–模型的弹性估计份额
  - 结果：相对 4% 规则只多 0.9（CI −1.3 到 3.2）
  - 判断：弹性不迁移，4% 是未见任务–模型对的合适默认
- **按 token 计价（提示词变长）** ｜ 状态：已报告
  - 设置：382 条有保存提示词的运行，按提示词 token 计价，共享部分全价或十分之一价
  - 结果：两种价格下 4% 规则仍胜跑完基线，但对不改进基线的领先消失；GEPA 提示词从 1,213 增到 3,040 token，不改进基线给出两倍以上正确回答
  - 判断：同价假设是规则成立的关键条件；改进只在准确率增长快于调用价格增长时划算
- **总预算估计误差** ｜ 状态：已报告
  - 设置：B 偏差两倍时实际份额为 2% 或 8%
  - 结果：445.3 或 440.6 正确数/千次调用，对比 4% 的 444.3
  - 判断：粗略估计 B 即可，代价有界
- **写候选的调用计入预算** ｜ 状态：材料缺失
  - 设置：把起草候选的调用也计入总预算
  - 结果：材料称“变化很小”（§D.10），具体数字在截断部分未给出
  - 判断：check 计数口径对主结论影响小，但具体幅度需查附录
- **HyperAgents 的 token 成本（更长尝试、工具调用、评判调用）** ｜ 状态：未报告
  - 设置：HyperAgents 数据未记录 token
  - 结果：论文明确说这些成本未检验
  - 判断：智能体类循环的按 token 计价边界未覆盖

分析段落：消融与分析共同支持一条主线——决定停止点的是总预算而不是运行内进展信号。份额曲线在 1% 到 7% 之间很平坦（定理 3c 的零拟合预测在 850 个份额×预算组合上平均误差 2.4 点），说明规则对份额误差不敏感；停滞时间不预测增益、观察单次运行不优于重复运行，说明停滞规则和秘书问题式规则的信息基础不成立；弹性排序最佳份额的秩相关 0.91 说明理论量选对了，但弹性不跨任务–模型迁移，所以 4% 只能作为默认而非全局最优。按 token 计价的实验则划出了适用边界：同价假设一旦破坏，规则相对不改进基线的优势消失。

**论文自述局限（§Limitations）**

- 弹性不跨任务–模型迁移，4% 规则不是全局最优，在高弹性循环上会停得太早。
- 准确率有上界 1，最优份额随总预算增大趋向零，4% 在更大的总预算上最终会超支；若准确率在循环中从不下降，4% 份额仍至多损失 4% 的正确回答（定理 4c）。
- B 未知或偏差很大时规则可能超支。
- 定理假设版本随机顺序、日志不预测未来增益或收益递减；若日志能预测未来增益，自适应停止仍可能优于常数份额。
- 假设固定时域运行中改进阶段和部署阶段的模型调用同价。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在固定总预算下，把自我改进跑到结束可能比完全不改进更差（466 条运行、16,384 调用处：跑完花 27% 调用，正确回答少 13%）。
- 停滞时间不预测下一轮增益；观察单次运行的停止规则不优于在未观察的重复运行上停在同一轮。
- 最优改进份额由准确率弹性决定：n*/B = ε/(1+ε)；弹性范围未知时，一个常数份额在所有只看自身运行的规则中具有最好的最坏情况保证。
- 4% 规则（不看分数，花到总预算 4% 即停）在四个测试集和长运行上超过不改进、跑完两个基线和 14 个竞争规则；在 8,192 到 262,144 六个总预算上相对事后最优份额损失最多 0.8%。
- 同一 4% 份额在新模型长运行上仍接近最优：262,144 调用处比跑完基线多 10%（CI 7 到 12）。

**结论成立的条件**

- 改进和部署共享一个固定总预算，且每次调用同价（按 token 计价时对不改进基线的优势消失）。
- 循环的日志不预测未来增益，或收益递减、版本随机顺序（定理 1、2、5 的假设）。
- 4% 是未见任务–模型对的默认值；若已知同任务–模型对的弹性，应改用 ε/(1+ε)，准确率不增长时用 0。
- 总预算 B 大致已知（偏差两倍时代价有界）。
- 总预算不是极大：准确率有上界，最优份额随 B 增大趋向零，4% 最终会超支。

**仍不确定或未覆盖的部分**

- 4% 的具体数值由设计运行选出，理论只支持“一个常数份额”，不支持 4% 本身；在弹性范围 0 到 24.2% 时极小极大份额是 7.9%，4% 最多可损失 18.7%。
- 高弹性循环（如 SWE-bench Verified 编码智能体弹性 14%）上 4% 规则落后 full-run（319 对 347）；低弹性循环（Ministral 在 MMLU-Pro）上落后不改进基线 35.8。
- HyperAgents 的 token 成本（更长尝试、工具调用、评判调用）未记录、未检验。
- 写候选的调用计入预算的具体影响在截断材料中未给出数字（§D.10）。
- 若日志能预测未来增益，自适应停止能否超过常数份额，论文未做实验。
- 与其他同方向工作的比较需对照各自证据后再判断，本篇材料不足以给出统一排名。

> **带走一句话**
>
> 在固定总预算、同价调用的自我改进循环里，别等进展停滞——按总预算的固定小份额（默认 4%）停止改进，把剩下的调用留给部署；若知道该任务–模型对的弹性，就用 ε/(1+ε) 替换它。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §6 表 1 — “Public test | 333 | 369.7 | 405.3 | 428.4 | $+$ 23.1 [17.0, 30.3]” 支持：4% 规则在公开测试运行上超过不改进和跑完两个基线
- **[S2]** §6 表 2 — “4% rule | this paper | 444.3 | 0.8 | 3.9” 支持：4% 规则平均 444.3 正确数/千次调用，最坏损失 0.8%，按任务–模型对平均损失 3.9%
- **[S3]** §6 表 2 — “Rules that ignore the total budget spend the same number of checks whatever its size, so at their worst total budget they lose 6.6% to 30.2% against the hindsight-optimal share.” 支持：忽略总预算的规则在某个总预算上损失 6.6% 到 30.2%
- **[S4]** §3 第 2 段 — “A round adds 0.14 points of held-out accuracy on average, and this gain hardly depends on the stall time (rounds since the last accepted candidate): doubling it changes the gain by 0.00 points (CI $-$ 0.02 to 0.02).” 支持：停滞时间不预测下一轮准确率增益
- **[S5]** §3 第 3 段 — “Stopping after five stalled rounds gives 412.2 correct answers per 1,000 calls on observed runs and 413.4 on replicate runs, a difference of $-$ 1.1 (CI $-$ 2.7 to 0.7).” 支持：观察单次运行不优于在未观察的重复运行上停在同一轮
- **[S6]** §4 定理 3 — “\frac{n^{*}}{B}=\frac{\varepsilon(n^{*})}{1+\varepsilon(n^{*})}.” 支持：最优改进份额由弹性决定
- **[S7]** §4 定理 5 前段 — “When only a range of elasticities is known, Theorem 5 shows that a single constant share has the best worst-case guarantee among all rules that see only their own run.” 支持：弹性范围未知时常数份额具有最好的最坏情况保证
- **[S8]** §5 第 1 段 — “We set 4% on the design runs alone, where it is the best of eleven improvement shares from 0.5% to 20% (Table 7).” 支持：4% 是在设计运行上选出的，不是理论推出的
- **[S9]** §6 第 4 段 — “At 262,144 calls, the 4% rule beats the full-run baseline of 160 rounds by 28.4 correct answers per 1,000 calls (CI 21.5 to 34.6), a 10% gain (Tables 1 and 5).” 支持：新模型长运行上 4% 规则比跑完基线多 10%
- **[S10]** §6 第 5 段 — “The elasticity is specific to its task–model pair. Taken from runs with other task models, it adds nothing over the 4% rule (0.9, CI $-$ 1.3 to 3.2).” 支持：弹性不跨任务–模型迁移，4% 是未见任务–模型对的默认
- **[S11]** §6 第 6 段 — “At both prices, the 4% rule still beats the full-run baseline on every set, but it loses its lead over the no-improvement baseline.” 支持：按 token 计价时 4% 规则对不改进基线的优势消失
- **[S12]** §6 第 6 段 — “For Ministral on MMLU-Pro, the no-improvement baseline leads the 4% rule by 35.8 correct answers per 1,000 calls at 262,144 calls (CI 25.3 to 47.5).” 支持：低弹性循环上 4% 规则会停得太早
- **[S13]** §6 第 6 段 — “As the elasticity predicts, they solve 347 issues per 1,000 calls with the full-run baseline and only 319 with the 4% rule (Section D.13).” 支持：高弹性循环上 4% 规则落后跑完基线
- **[S14]** §1 第 2 段 — “When we replay 466 logged runs under a shared total budget of 16,384 calls each, running them to their logged end (the full-run baseline) spends 27% of all calls on checks and yields 13% fewer correct answers than the no-improvement baseline.” 支持：跑完自我改进可能比完全不改进更差
- **[S15]** §4 定理 2 后段 — “For small shares $x$ , the factor in part (a) is close to $1+x$ , so at a 4% share even an oracle rule adds at most 4.3%.” 支持：即使能看到精确准确率，规则在 4% 份额处至多多拿 4.3%
- **[S16]** §5 第 2 段 — “If $B$ is off by a factor of two, the realized share is 2% or 8%, which gives 445.3 or 440.6 correct answers per 1,000 calls, against 444.3 at 4%.” 支持：总预算粗略估计即可，代价有界
- **[S17]** §4 定理 3 后段 — “Across 17 task–model pairs (Figure 6), measured elasticities span $-$ 2.9% to 24.2% and order the best shares in the replay with rank correlation 0.91 (CI 0.81 to 0.95)” 支持：弹性是决定最优份额的正确量
- **[S18]** §Limitations — “Because elasticity does not transfer across task models, the 4% rule is not globally optimal and can stop too early on high-elasticity loops.” 支持：论文自述局限：4% 规则不是全局最优
- **[S19]** §Limitations — “Furthermore, because accuracy is bounded by 1, the best share shrinks toward zero as the total budget $B$ grows, so 4% will eventually overspend at much larger total budgets.” 支持：论文自述局限：总预算极大时 4% 会超支
- **[S20]** §Limitations — “If a loop’s past logs predict future gains, adaptive stopping could still beat a constant share.” 支持：论文自述局限：日志可预测未来增益时自适应停止可能更优
- **[S21]** §6 第 6 段 — “The HyperAgents data record no tokens, so the costs of agents (longer attempts, tool calls and judge calls) remain untested.” 支持：智能体类循环的 token 成本未检验
- **[S22]** §6 第 3 段 — “The 4% rule loses 3.9%, while the 16 baselines and competing rules lose 5.4% to 19.7% (Table 2).” 支持：按任务–模型对等权时 4% 规则损失小于所有竞争规则
- **[S23]** §6 第 2 段 — “The lead over the full-run baseline peaks when calls are scarce (40.5 at 32,768 calls, CI 33.2 to 48.6, Table 4).” 支持：调用稀缺时 4% 规则对跑完基线的领先最大
- **[S24]** §6 第 4 段 — “At 262,144 calls, only 56 of the 466 test runs last long enough to spend 4% of the calls, which favors the full-run baseline.” 支持：公开测试运行较短，有利于跑完基线，需看长运行结果

**论文自述局限**

- 弹性不跨任务–模型迁移，4% 规则不是全局最优，在高弹性循环上会停得太早。
- 准确率有上界 1，最优份额随总预算增大趋向零，4% 在更大的总预算上最终会超支；若准确率在循环中从不下降，4% 份额仍至多损失 4% 的正确回答（定理 4c）。
- 总预算 B 未知或偏差很大时规则可能超支。
- 定理假设版本随机顺序、日志不预测未来增益或收益递减；若日志能预测未来增益，自适应停止仍可能优于常数份额。
- 假设固定时域运行中改进阶段和部署阶段的模型调用同价。

**建议后续验证**

- 在更多任务–模型对和更长总预算（超过 262,144 调用）上验证 4% 规则相对事后最优份额的损失是否仍保持在 1% 以内，以及最优份额是否如定理 4 预测随 B 增大而下降。
- 在按 token 计价且提示词持续变长的循环上，验证“准确率增长快于调用价格增长才值得改进”这一判据的预测力，并补充 HyperAgents 类智能体的 token 成本记录。
- 检验日志可预测未来增益的循环（如带学习曲线外推或元学习信号的循环）上，自适应停止能否超过常数份额，以界定定理 1、5 假设的现实边界。
- 在更多高弹性（如编码智能体）和零弹性（准确率不增长）循环上验证弹性估计的跨运行稳定性，以及用 ε/(1+ε) 替代 4% 的收益。
- 验证写候选的调用计入总预算后 4% 规则与基线的相对排序是否改变（材料称变化很小但未给出完整数字）。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45343/fig-01.png)

*图 1：Figure 1: When to stop improving. Under a fixed total budget of 16,384 model calls shared between testing candidates and answering new questions, the curve shows correct answers per 1,000 calls against the share of calls after which improvement stops (log scale; the vertical axis does not start at zero), averaged with equal weight over the four test sets (466 runs). The full-run baseline trails the no-improvement baseline (dashed line), whereas the 4% rule (set on separate runs) yields 49 more correct answers than the no-improvement baseline (95% CI 27 to 70) and 99 more than the full-run baseline (CI 87 to 113; plotted values are rounded). Pies show the calls actually spent; because rounds are never cut short, the 4% rule spends 4.6% on checks on average, and the full-run baseline stops after 27%. Over the four larger total budgets of our main averages, the rule’s lead over the full-run baseline is 14.0 ( Section 6 ). ｜ 出处：https://arxiv.org/html/2612.45343v1/law_idea_v6.png*

---

## 综合判断

三篇工作共享一个方法论姿态：把“系统由多环节串联”这一事实变成可检验的归因设计。论文 A 用固定下游模型只换输入、固定 RISTO 只换下游模型的两套受控消融，把表示与记忆的贡献分开；论文 B 用可回放、可编辑的参考程序把“程序执行—渲染 guide—视频合成”三段串成同一事件的追踪链，并用单事件编辑检验错误是否被下游复制；论文 C 则把“改进—部署”两阶段的调用分配压缩成一个只看总预算的停止规则，并用弹性理论解释最优份额。三者的共同点是：不把提升笼统归给“更大的模型”或“更强的优化器”，而是先问增益或失败发生在链条的哪一环。

关键差异在机制、约束与代价。论文 A 的代价是表示工程带来的推理开销（RISTO 嵌入每 512 事件窗口 2.94 ms，约为 LOBERT 的 1.16 ms 的 2.5 倍；TTT 模型慢 7–25 倍），其结论是“最便宜的跨窗口循环状态捕获了全部收益”，而更贵的 TTT 记忆在事件时间短视野下落后 Stateful LSTM 0.046–0.072 macro-F1 且 ECE 更高。论文 B 的代价是人工构建参考程序与私有检查、依赖自动评判器，其结论是智能体 guide 恢复约三分之二参考增益（六生成器平均 Task 从 46.62 升到 71.79，增益 25.17 分），且生成器会忠实复制 guide 错误（编辑 guide 视频 31/40 检出指定违规，对照 0/40），因此高 Fidelity 不等于任务正确。论文 C 的代价是放弃运行内自适应，其结论是在同价调用、固定总预算下，不看分数的 4% 份额在六个总预算上距事后最优份额最多 0.8%，但高弹性循环与按 token 计价场景需要另算。

从并列中能读出的判断是：三篇工作都在各自条件下支持“更复杂或更贵的机制未必带来相应收益”这一方向性观察，但成立条件各不相同——论文 A 的结论限于事件时间短视野与三个流动性好的美股，论文 B 的结论限于短连续镜头与可观察事件依赖，论文 C 的结论限于同价调用与固定总预算。这些观察不能互相外推，也不能合并成统一结论。

### 按约束选择，而不是按名次选择

- 若关注限价订单簿事件级预测且下游分类器固定，可优先参考论文 A 的受控消融设计：在事件时间短视野（h≤100）下，先检验表示（RISTO 相对 LOBERT 式与原始张量）再检验记忆（Stateful LSTM 相对 TTT），并同时看校准与延迟；若部署场景是墙钟视野或跨资产迁移，论文 A 明确未覆盖，需另行验证。
- 若关注代码到视频或“智能体写程序—渲染—生成”类流水线的错误定位，可参考论文 B 的三段追踪与单事件编辑协议：它适合回答“错误出在程序、guide 还是合成”，但需接受人工构建参考程序与自动评判 unresolved 项的代价；若目标是更长序列或多视角，论文 B 自述未覆盖。
- 若关注自改进循环或按调用计费的 agentic 流水线，可把论文 C 的 4% 常数份额作为默认基线对照：在调用同价、总预算大致已知时，它不看分数即可接近事后最优份额；若循环弹性已知（如高弹性编码智能体）或按 token 计价，应改用 ε/(1+ε) 或重新评估，不能直接套用 4%。

### 仍待回答的问题

- 论文 A：测试时训练（TTT）记忆在墙钟视野下是否改善？记忆增益是否依赖 RISTO 表示（会话记忆与 LOBERT 表示的组合未报告）？PLGS、连续特征、簿编码器的贡献在 Transformer 上是否同样成立？
- 论文 B：更长序列、多视角与跨镜头状态保持下，三段追踪协议是否仍能定位错误？智能体程序中多个错误相互作用时如何归因？程序选择能否从回顾性分析变为可部署方法？
- 论文 C：按 token 计价或 HyperAgents 的 token 成本下，4% 规则相对 no-improvement 的劣势有多大？候选起草调用计入后的具体影响幅度是多少？若日志能预测未来增益，自适应停止能否胜过常数份额？
- 跨篇层面：三篇工作分别处理表示、评测与预算分配，但都没有在同一系统内同时检验“表示选择—中间计划质量—预算分配”的联合效应；这种联合归因是否可行、需要什么协议，材料未给出答案。

---

> 本文由「研究方向雷达」同方向串讲模式生成：每篇保留完整主线，比较只基于同一问题结构，不画无证据的继承箭头，不排统一榜。
