# TickSSM 4: Bounded-Drive Oscillatory State Space Models for Full Limit Order Book Microstructure Forecasting

> 单篇精读 · SINGLE

**核心主张：**TickSSM 4 用有界驱动振荡 SSM 融合 L2 深度与执行感知头，在未见资产上保持稳定盈利。

- 作者：Anubhav Pandey
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · q-fin.TR
- 方向：Agentic AI
- 任务：Agentic AI · arXiv q-fin.TR
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47039v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

电子限价订单簿（LOB）每秒产生数万到数十万条异步报价更新、撤单和成交。要在 1 秒到 300 秒的多个时间尺度上同时预测波动率、方向、跳跃和可执行收益，模型必须同时处理三件事：跨价格档位的空间流动性几何、带重尾间隔的不规则连续时间到达、以及必须跨越买卖价差才能实现的执行现实。

TickSSM 3 已经证明，O(1) 状态的零阶保持（ZOH）连续时间 SSM 可以在多月样本外（OOT）上处理原始成交带，而不需要二次复杂度的注意力缓存。但论文指出，仅用成交数据的实数 ZOH SSM 存在四个结构性局限：看不到 10 档挂单深度与多档订单流失衡；实数指数衰减只能做低通平滑，无法表达买卖价差反弹、流动性补充周期等欠阻尼振荡；无界线性驱动在未见资产上会导致隐状态幅值暴涨近一个数量级；用中间价到中间价收益训练，会奖励那些跨过价差后亏钱的微小预测。

这篇论文值得读的地方在于，它没有只换一个更大的模型，而是针对上述四个缺口分别改了数据表示、状态递推的驱动方式、混合非线性层和执行目标，并给出了可证明的状态有界性、受控单因素消融、跨资产零样本迁移和费用压力测试。对做高频微观结构或流式金融建模的读者，它提供了一套“紧凑 O(1) 状态 + 执行感知”的完整工程范式。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于“连续时间状态空间模型 + 限价订单簿微观结构预测”这条线，落在 q-fin.TR 与 cs.LG 的交叉处。与固定窗口 LOB Transformer 不同，它按交易所事件流逐条推进，用物理到达间隔 Δt 驱动状态更新，并保持 O(1) 的流式内存。

*任务设定：输入、输出与成功标准*

| 维度 | 设定 |
| --- | --- |
| 输入 | 每个异步事件 t：10 档 L2 快照 B_t∈R^{10×4}、瞬时簿变化 ΔB_t=B_t−B_{t−1}、34 维事件与严格因果 O(1) 微观结构特征、物理间隔 Δt_t |
| 输出 | 6 个时间尺度 h∈{1,5,15,30,60,300}s 的中间价收益、对数波动率、跳跃概率、OFI，以及做多/做空跨价差可执行净收益 |
| 交易规则 | 仅当 max(ŷ_long, ŷ_short)>τ（默认 τ=0 bps）时按预测净收益更大的一侧入场，否则空仓 |
| 成功标准 | 60s 跨价差净收益（bps）为主指标；辅以 VolIC、RetIC、Patton QLIKE、Jump AUROC，并在未见资产与 4–6 个月远期 OOT 上检验稳定性 |

任务的核心难点不是样本内拟合，而是零样本跨资产迁移和长期制度漂移下的可执行盈利。论文把“在未见 DOGE/XRP/SUI/AVAX 上、跨越完整买卖价差后仍为正的 60s 净收益”作为主要成功标准，这比单纯报告中间价 IC 更接近实盘约束。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在四个相互关联的环节。第一，仅用成交数据的连续时间 SSM 看不到 10 档挂单深度、队列补充和多档订单流失衡，因此在短周期收益和波动率预测上落后于现代 LOB 架构和表格 GBDT。第二，实数对角 ZOH 的特征值 a_t=e^{−Δt A}∈(0,1) 只能做指数低通平滑，无法原生表达欠阻尼振荡现象。第三，无界线性驱动 ω_t u_t B_t 遇到价差更宽、收益尾部更重的未见资产时，隐状态幅值会暴涨，论文实测 DOGEUSDT 上 Layer-0 状态放大 9.63 倍。第四，用中间价收益训练会奖励 0.2 bps 的预测，但跨过 0.8 bps 价差后实际亏钱；冻结的 3.54M TickSSM 3 在完整 L2+成交测试流上按毛收益符号交易，Near-OOT 亏 554.7 bps，Far-OOT 亏 422.6 bps。

**前作/既有路线及其局限**

- TickSSM 3（仅成交、实数 ZOH）：O(1) 流式内存，但看不到 L2 深度，无法表达振荡，无界驱动在未见资产上状态漂移，且用毛收益训练导致跨价差亏损。
- HAR-L2 / LightGBM-L2 / Ridge-L2：表格与计量基线，能利用 74 维 L2+OFI 特征，但缺少连续时间状态记忆和跨资产尺度不变表示，在 4–6 个月制度漂移下 60s 净收益转负。
- DeepLOB-GRU：CNN-LSTM/GRU 混合架构，空间编码强，但固定窗口、离散事件索引，且没有有界驱动和跨价差执行头；匹配基线在 Far-OOT 60s 净收益为 −403.9 bps。
- LOB Transformer（TransLOB、Axial-LOB、TLOB 等）：KV 缓存随回看长度增长，按离散事件索引操作，不直接以物理 Δt 为条件，也不联合优化多尺度波动率与跨价差净收益。

> **缺口一句话**
>
> 现有连续时间 SSM 要么只看成交、要么状态无界、要么用毛收益训练；缺少一个同时具备 L2 空间编码、有界振荡状态、跨资产尺度不变性和跨价差执行目标的 O(1) 流式模型。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的改动逻辑是：先补信息源，再改状态递推的动力学，最后改训练目标。补信息源对应 10 档 L2 快照加簿变化 ΔB_t 的尺度不变空间编码器；改动力学对应把实数指数 ZOH 与 2×2 阻尼旋转复数 ZOH 并联，并用凸 tanh 驱动把状态限制在不变凸包内；改目标对应直接预测跨价差可执行净收益，并用 Log-HAR 锚定波动率。

> **为什么改这个环节而不是别的**
>
> 作者没有去堆更大的 Transformer 或更多特征，而是抓住三个“结构性错配”：信息错配（只看成交 vs 需要 L2 深度）、动力学错配（单调衰减 vs 需要振荡与有界）、目标错配（毛收益 vs 可执行净收益）。这三个环节分别对应表示、状态递推和损失函数，改动后仍保持 O(1) 流式内存，这是它相对固定窗口架构的核心借力点。

> **借力点、代价与适用边界**
>
> 借力点：ZOH 离散化天然处理不规则 Δt；tanh 驱动给出可证明的 BIBO 不变性；Log-HAR 锚定消除未见资产冷启动校准尖峰；Triton 融合核把实数与复数递推的序列吞吐提高 21–52 倍。代价：单流 Python step() 在 CPU 上为 645–1,039 μs，受 Python 逐 tick 调度限制，不如编译原生运行时；零售 taker 费率（≥2–4 bps）超过亚分钟 alpha，实盘需要机构 maker/VIP 费率或被动限价入场。适用边界：Binance-Futures 永续合约的 1st-of-month Tardis 快照；跨股票 ITCH/LOBSTER 和连续多周 L2 流尚未验证。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

TickSSM 4 是一个紧凑的 L2+成交模型族：Nano 178.6K、Micro 389.0K、Base 1.43M 参数，对应 11.4 到 72.0 KB 的 O(1) FP32 状态。整体流水线是：尺度不变 10 档 L2 快照与簿变化 ΔB_t 加 34 维因果特征 → 空间 LOB 编码器 → L 层有界驱动振荡 ZOH 块 → 一个残差混合 GRU → 执行感知多尺度头（带 Log-HAR 锚定和因果跳跃连接）。

*输入与输出*

| 阶段 | 内容 |
| --- | --- |
| 输入 | B_t∈R^{10×4}（10 档买卖价相对中间价的对数变换与中心化对数深度）、ΔB_t=B_t−B_{t−1}、34 维事件与因果微观结构特征、Δt_t=max(τ_t−τ_{t−1},10^{−6})s |
| 空间编码 | B_t 与 ΔB_t 堆成 10×8 张量 Z_t，经两层 1D 卷积（kernel 3、SiLU、第二层残差）、softmax 档位注意力、L1 嵌入拼接后投影到 d_model |
| 状态递推 | L 层 OscillatoryZOHBlock：RMSNorm、输入扩展与门控 SiLU、因果深度 Conv1D(k=4)、自适应物理/事件时钟、实数指数 ZOH 与 2×2 阻尼旋转复数 ZOH 并联 |
| 混合与输出 | 单层预归一化残差 GRU 做跨通道非线性混合；DecisionHeadV4 输出 6 个尺度的收益、波动率、跳跃、OFI 和跨价差净收益 |

**操作步骤**

1. **尺度不变 L2 表示**：对每个 10 档快照，把买卖价相对中间价 m_t 的偏离乘以 10^4 后取 arcsinh，把深度取 log(1+v) 后减去当快照 20 个档位深度的均值，得到 B_t∈R^{10×4}；再与 ΔB_t 堆叠成 10×8 的 Z_t。这样 BTC 的 $10^5 和 DOGE 的 $0.15 被映射到同一尺度。
2. **空间编码与特征融合**：SpatialLOBEncoder 沿 10 个档位做两层 kernel=3 的 1D 卷积，第二层带残差，再用学习的 softmax 档位注意力聚合，并拼接第一档卷积后的 L1 嵌入；与 34 维标量特征（多尺度已实现波动率、到达率、成交 OFI、L1/L3/L5/L10 的 Cont-Kukanov-Stoikov 簿 OFI、簿斜率、30s EWMA 价差、因果预热比例）拼接后线性投影到 d_model。
3. **自适应时钟与有界振荡 ZOH**：每层先算有效步长 Δ_t^eff=softplus(Δ_raw,t)·(σ(g_t)·clip(Δt_t,10^{−6},60)+(1−σ(g_t))·0.1)，在物理墙钟时间和常数事件计数时钟之间平滑插值。实数分支用 s_t=(1−ω_t)s_{t−1}+ω_t tanh(u_t B_r,t)；复数分支用 z_t=e^{−Δ_t^eff A_c}R(θ_t)z_{t−1}+ω_t tanh(v_t)，其中 R(θ_t) 是正交旋转，θ_t=Δ_t^eff Ω_c。
4. **残差 GRU 与执行感知头**：在 L 层 ZOH 块之上放一个预归一化残差 GRU 做跨通道非线性混合。DecisionHeadV4 把骨干输出与 24 维因果特征的門控跳跃连接融合，输出 6 个尺度的预测；波动率用 log(1+σ̂)=log(1+σ^HAR)+2tanh(δ/2) 锚定到因果 HAR 基线，并在对数波动率空间做 cummax 保证跨尺度单调。
5. **跨价差净收益目标与交易规则**：直接预测 y_long=(p^bid_{t+h}−p^ask_t)/m_t·10^4 和 y_short=(p^bid_t−p^ask_{t+h})/m_t·10^4；当 max(ŷ_long,ŷ_short)>τ 时按预测净收益更大的一侧入场，否则空仓。损失是多任务组合：截断 Patton QLIKE（cap=20）、Huber 对数波动率、arcsinh 变换后的 Smooth-L1 收益与净收益、批 Pearson 相关损失、OFI MSE、类别加权 BCE（pos_weight=6.0）跳跃损失。

**公式**

```text
s_t^{(r)}=(1−ω_t^{(r)})s_{t−1}^{(r)}+ω_t^{(r)} tanh(u_t B_{r,t}),  z_t^{(c)}=e^{−Δ_t^{eff} A_c}R(θ_t)z_{t−1}^{(c)}+ω_t^{(c)} tanh(v_t)
```

**白话：**白话解释：实数状态 s 是“旧状态按 (1−ω) 衰减 + 新驱动按 ω 注入”的凸组合，驱动先过 tanh 压到 (−1,1)，所以 |s|≤1。复数状态 z 是二维向量，旧状态先按 e^{−ΔA} 衰减再乘正交旋转 R(θ)（保持长度），新驱动 tanh(v) 的每个坐标在 (−1,1)，所以 ‖z‖₂≤√2。ω=−expm1(−ΔA)∈(0,1) 是避免数值抵消的步长权重。

> **贯穿例子：一条 DOGEUSDT 的 L2 更新如何走完流水线**
>
> 假设 t 时刻收到一条 DOGEUSDT 的 L2 快照更新，中间价 m_t=$0.1500，买一 $0.1499、卖一 $0.1501，10 档深度已知，Δt_t=0.8s。第一步：把买卖价偏离乘以 10^4 后取 arcsinh，深度取 log(1+v) 后减去 20 档均值，得到 B_t；与上一快照相减得 ΔB_t，堆成 10×8 的 Z_t。第二步：空间编码器沿 10 档做卷积和 softmax 注意力，输出 d_lob 维嵌入，与 34 维特征（含 1/5/30/300s 已实现波动率、L1/L3/L5/L10 簿 OFI、30s EWMA 价差）拼接投影到 d_model。第三步：在每层 ZOH 块中，门控 σ(g_t) 决定这次更新更多按 0.8s 物理时间还是按事件计数推进；实数分支把驱动压到 tanh 内更新 s，复数分支按 θ_t=Δ_t^eff Ω_c 旋转并衰减 z。第四步：残差 GRU 混合通道，DecisionHeadV4 输出 60s 的 ŷ_long 和 ŷ_short；若 ŷ_long=+1.2 bps、ŷ_short=−0.3 bps 且 τ=0，则按做多入场，预期跨价差净收益 +1.2 bps。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：用 Tardis 1st-of-month Binance-Futures book_snapshot_25（前 10 档）与成交按微秒合并，构造三个严格零重叠时间划分。训练集 12 个分片、9.4M 事件、35,972 窗口，覆盖 BTC/ETH/SOL 的 2025 年 1/2/3/4 月 1 日；Near-OOT 测试 5 个分片、3.53M 事件，为 2025 年 6 月 1 日，含已见 BTC/ETH/SOL 和零样本未见 DOGE*/XRP*；4–6 个月 Far-OOT 压力测试 10 个分片、8.37M 事件，为 2025 年 8 月和 10 月 1 日，含未见 SUI*/AVAX*。所有评估在 60s 预热后使用不重叠的墙钟决策桶；Near-OOT 用 1 小时连续块自助法 95% 置信区间（1,000 次重采样）和 3 个随机种子（42/123/456）的 Nano 运行量化不确定性。

*Near-OOT Jun 2025 60s 主结果（3.53M 事件，seed 42；数字来自材料表 1）*

| 模型 | 参数量 | 60s VolIC | 60s QLIKE↓ | 60s RetIC | 60s Net (bps) |
| --- | --- | --- | --- | --- | --- |
| HAR-L2 | 6 | .8177 | .424 | - | 0.0 |
| Ridge-L2 (74f) | 225 | - | - | - | +142.8 |
| LightGBM-L2 (74f) | 150K | .8176 | .358 | .1019 | +670.8 |
| TickSSM 3 (L1, frozen) | 3.54M | .6080 | 530. | -.0402 | −554.7 |
| DeepLOB-GRU (Fair) | 359K | .8210 | .428 | .1689 | +782.0 |
| TickSSM 4 Nano (F32) | 179K | .8182 | .378 | .2057 | +961.8 |
| TickSSM 4 Nano (I8) | 179K | .8176 | .380 | .2048 | +992.1 |
| TickSSM 4 Micro (F32) | 389K | .8060 | .421 | .1661 | +862.7 |
| TickSSM 4 Base (F32) | 1.43M | .8140 | .383 | .1734 | +1015.0 |
| TickSSM 4 Base (I8) | 1.43M | .8112 | .392 | .1735 | +810.3 |
| Nano F32 3-seed 均值±sd | - | .781±.07 | .394±.04 | .152±.06 | +766±252 |

数字解读：在 Near-OOT 上，所有 TickSSM 4 档位（FP32 和 INT8）的 60s 跨价差净收益都超过所有基线。Nano INT8 达到 +992.1 bps（+0.99 bps/笔，1 小时块自助法 95% CI [+669.3,+1,262.3] bps），Base FP32 最高 +1,015.0 bps（+1.05 bps/笔，95% CI [+670.2,+1,377.1] bps）。Nano 的 60s Mid-Return IC 为 +0.2057（FP32），是 74 特征 LightGBM-L2（+0.1019）的 2.01 倍，比 DeepLOB-GRU（+0.1689）高 21.8%。冻结的 3.54M TickSSM 3 按毛收益符号交易亏 554.7 bps，而小 20 倍的 Nano 赚 992.1 bps，差距 +1,546.8 bps。3 种子 Nano FP32 的 60s 净收益为 +766±252 bps，三个种子都为正（+961.8、+481.7、+855.3），但种子 123 收敛到较浅局部极小，把均值拉到单种子 DeepLOB-GRU（+782.0）略下方。

> **读数字前先看条件**
>
> 表 1 的主结果是单种子（seed 42）；3 种子均值只对 Nano FP32 报告，Base 和 DeepLOB-GRU 的 3 种子方差论文明确留作未来计算。Near-OOT 的 3.53M 事件来自 2025 年 6 月 1 日单日分片，含已见 BTC/ETH/SOL 和未见 DOGE*/XRP*；Far-OOT 才是 4–6 个月后的 8.37M 事件压力测试。所有净收益都已扣除完整买卖价差，但未扣额外交易所费率，费用压力测试单独在 §4.4 报告。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持 Near-OOT 所有 TickSSM 4 档位在 60s 净收益上超过全部基线；S2 支持 Nano 的 60s RetIC 是 LightGBM 的 2.01 倍；S3 支持 3 种子方差披露和种子 123 拉低均值的说明。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **移除 2×2 复数旋转模式** ｜ 状态：已报告
  - 设置：Nano（d=64, L=2），Jun 2025，60s，4,500 步 EMA，seed 42，A_min=10^{-3}
  - 结果：60s QLIKE 从 0.378 升到 0.601（+59%），Net PnL 从 +961.8 降到 +604.7（−357.1 bps），RetIC 从 0.2057 降到 0.1664
  - 判断：复数旋转模式对波动率校准和净收益都有实质贡献，是振荡动力学的关键组件
- **移除簿变化 ΔB_t** ｜ 状态：已报告
  - 设置：同上
  - 结果：60s RetIC 从 0.2057 降到 0.1557（−24%），Net PnL 从 +961.8 降到 +631.1（−330.7 bps），QLIKE 从 0.378 升到 0.409
  - 判断：瞬时簿变化提供队列增减和档位扫单信息，对方向预测和净收益重要
- **移除残差混合 GRU** ｜ 状态：已报告
  - 设置：同上
  - 结果：60s RetIC 从 0.2057 降到 0.1400（−32%），Net PnL 从 +961.8 降到 +637.4（−324.4 bps），QLIKE 基本不变（0.377）
  - 判断：GRU 主要贡献跨通道非线性混合和方向 alpha，对波动率校准影响小
- **移除 Log-HAR 锚定** ｜ 状态：已报告
  - 设置：同上
  - 结果：60s QLIKE 从 0.378 升到 0.419（+11%），RetIC 从 0.2057 降到 0.1713，Net PnL 反而从 +961.8 升到 +993.6（+31.8 bps）
  - 判断：Log-HAR 锚定主要改善波动率校准和方向 IC，对净收益有小幅负作用，属于校准与收益的权衡
- **移除有界 tanh 驱动（Nano d=64）** ｜ 状态：已报告
  - 设置：同上，Nano d=64
  - 结果：60s Net PnL 从 +961.8 升到 +1051.6（+89.8 bps），但 Jump AUROC 从 0.680 降到 0.666，VolIC 从 0.8182 降到 0.8055，QLIKE 从 0.378 升到 0.389
  - 判断：在窄 Nano 上移除有界驱动对原始 Jun 净收益略有利，但损害跳跃识别和波动率 IC；有界性的主要价值在更宽模型和未见资产稳定性
- **移除有界 tanh 驱动（Micro d=96）** ｜ 状态：已报告
  - 设置：Micro（d=96, L=2），600K 连续未见 DOGEUSDT tick 状态跟踪 + Jun 2025 60s
  - 结果：Layer-0 峰值 |h_real| 冲到 9.63，Jun 2025 Net PnL 从 +862.7 崩到 +153.4（−709.3 bps）；有界驱动把峰值压在 0.958≤1.0
  - 判断：有界驱动在更宽模型和未见资产上是防止状态爆炸和收益崩溃的关键，验证 Proposition 3.1
- **3 种子方差（Base 与 DeepLOB-GRU）** ｜ 状态：未报告
  - 设置：论文只报告 Nano FP32 的 3 种子结果
  - 结果：材料未提供 Base 和 DeepLOB-GRU 的 3 种子方差
  - 判断：无法判断 Base 相对 DeepLOB-GRU 的优势是否在多种子下稳定
- **跨股票 ITCH/LOBSTER 与连续多周 L2 流验证** ｜ 状态：未报告
  - 设置：论文自述为未来工作
  - 结果：材料未提供
  - 判断：当前结论仅限 Binance-Futures 永续合约的 1st-of-month Tardis 快照

分析段落：消融显示每个组件都有可测量的角色，但角色不同。复数旋转模式和簿变化 ΔB_t 同时影响波动率校准和净收益；残差 GRU 主要贡献方向 alpha；Log-HAR 锚定主要改善 QLIKE 和 RetIC，却让净收益略降，说明校准与交易收益并不完全同向。有界 tanh 驱动的价值具有条件性：在窄 Nano 上移除它反而提高原始 Jun 净收益 89.8 bps，但损害跳跃 AUROC 和 VolIC；在更宽的 Micro 上移除它导致未见 DOGEUSDT 状态冲到 9.63、净收益崩 709.3 bps。这提示有界性不是免费午餐，而是用少量样本内收益换取跨资产和长期稳定性。

**论文自述局限**

- L2+成交基准只评估 Binance-Futures 永续合约的 2025 年 1st-of-month Tardis 快照；跨股票（ITCH/LOBSTER）和连续多周 L2 流验证留作未来工作。
- 虽然 TickSSM 4 在跨越完整买卖价差和最高 +1.0 bps 额外往返费用（Base）后仍盈利，但零售 taker 费率（≥2–4 bps）超过亚分钟 alpha；实盘需要机构 maker/VIP 费率或被动限价入场。
- 基准只测纯 PyTorch 和 Triton 执行；单流 Python step() 在 CPU 上为 645–1,039 μs，受调度限制，不如编译原生运行时；亚 10 μs 单流 CPU 延迟需要专门系统工作。
- 3 种子方差只对 Nano FP32 报告，Base 和 DeepLOB-GRU 的 3 种子方差留作未来计算。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在 3.53M Near-OOT 事件（2025 年 6 月，含未见 DOGE*/XRP*）上，所有 TickSSM 4 档位（FP32 和 INT8）的 60s 跨价差净收益都超过 HAR-L2、74 特征 LightGBM-L2、Ridge-L2、冻结 3.54M TickSSM 3 和匹配 DeepLOB-GRU；Base 达 +1,015.0 bps，Nano INT8 达 +992.1 bps。
- 在 4–6 个月 Far-OOT 压力测试（8.37M 事件，未见 SUI*/AVAX*）上，所有基线 60s 净收益转负（−398 到 −813 bps），只有 TickSSM 4 Base INT8 保持盈利（+344.4 bps，QLIKE 0.210）。
- 有界驱动 tanh 在 600K 连续未见 DOGEUSDT tick 上把 Layer-0 峰值状态从 9.63 压到 0.958，验证 Proposition 3.1 的 |s|≤1 和 ‖z‖₂≤√2。
- 融合 FP32 Triton 实数+复数 ZOH 核相对 PyTorch 循环取得 21.0× 到 51.9× 加速，块边界状态携带误差 0.00。
- 在 21 个月 OOT 的 60 天连续 SUIUSDT 基准上，L1 仅成交 TickSSM 4 Base 取得 +0.816 汇总 VolIC 和 0.346 QLIKE，QLIKE 比 TickSSM 3 低 3.42 倍。

**结论成立的条件**

- 数据条件：Binance-Futures 永续合约，Tardis 1st-of-month book_snapshot_25 前 10 档与成交按微秒合并；训练为 2025 年 1–4 月 BTC/ETH/SOL，测试为 6 月 Near-OOT 和 8/10 月 Far-OOT。
- 执行条件：净收益已扣除完整买卖价差；额外往返费用最高 +1.0 bps 时 Base 仍为正（+48.0 bps），超过 1.0 bps 所有 taker 模型转负；零售费率 ≥2–4 bps 不适用。
- 统计条件：主表为单种子（seed 42）；3 种子均值只对 Nano FP32 报告（+766±252 bps），Base 和 DeepLOB-GRU 的多种子方差未报告。
- 模型条件：有界驱动的稳定性优势在更宽 Micro（d=96）和未见资产上最明显；窄 Nano 上移除有界驱动反而略提高样本内净收益。

**仍不确定或未覆盖的部分**

- 跨股票 ITCH/LOBSTER 和连续多周 L2 流尚未验证，结论不能直接外推到股票市场。
- Base 和 DeepLOB-GRU 的 3 种子方差未报告，无法判断 Base 相对 DeepLOB-GRU 的优势在多种子下是否稳定。
- 单流 Python step() 在 CPU 上为 645–1,039 μs，亚 10 μs 单流 CPU 延迟需要编译原生运行时，论文未实现。
- L1 仅成交 TickSSM 4 在 60 天 SUIUSDT 上毛收益符号直接多空为负（Nano −11.5k bps，Base −16.1k bps），说明 L2 深度和执行头对方向 alpha 是必要的；纯成交场景下的方向交易能力未覆盖。
- 费用压力测试只到 c=2.0 bps 的扫描，未报告不同交易所费率结构和 maker 返佣下的完整盈亏。

> **带走一句话**
>
> TickSSM 4 的贡献不是某个单点技巧，而是把“L2 空间编码 + 有界振荡 ZOH + 残差 GRU + Log-HAR 锚定 + 跨价差执行头”组合成一个 O(1) 流式模型，并在未见资产和 4–6 个月制度漂移下证明其 60s 净收益仍为正；但这一结论绑定于 Binance-Futures 快照、机构级费率和单种子主表，跨市场与多种子稳定性仍需验证。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 表 1 图注 — “Every single-seed (seed 42) TickSSM 4 tier (FP32 and INT8 QAT) beats all baselines on 60s Net-of-Spread PnL.” 支持：Near-OOT 上所有 TickSSM 4 档位在 60s 净收益上超过全部基线
- **[S2]** §4.2 第 1 条要点 — “TickSSM 4 Nano achieves $+0.2057$ (FP32) / $+0.2048$ (INT8) 60s Mid-Return IC ( $2.01\times$ higher than 74-feature LightGBM-L2 ( $+0.1019$ )” 支持：Nano 的 60s RetIC 是 LightGBM 的 2.01 倍
- **[S3]** §4.2 第 4 条要点 — “We note candidly that one seed ( $123$ ) converged to a shallower local minimum, pulling the 3-seed mean slightly below single-seed DeepLOB-GRU (Fair) ( $+782.0$ bps); 3-seed variance for Base and DeepLOB-GRU (Fair) is left to future compute.” 支持：3 种子方差披露和种子 123 拉低均值的说明
- **[S4]** §4.3 第 2 条要点 — “TickSSM 4 Base is the only model across all families to remain strictly profitable at 60s ( $+129.0$ bps FP32; $+344.4$ bps INT8 QAT” 支持：Far-OOT 上只有 Base 在 60s 保持盈利
- **[S5]** §4.4 第 1 段 — “Removing the $\tanh$ drive bound causes Layer-0 states in Micro to spike to $9.63$ (collapsing its Jun 2025 PnL from $+862.7$ to $+153.4$ bps, a $-709.3$ bps loss), whereas Bounded-Drive ZOH caps peak $|h_{\text{real}}|$ at $0.958\leq 1.0$” 支持：有界驱动在 Micro 和未见 DOGEUSDT 上防止状态爆炸和收益崩溃
- **[S6]** §4.4 第 2 段 — “removing $2{\times}2$ Complex Rotary Modes degrades 60s QLIKE by $+59\%$ ( $0.378\to 0.601$ ) and drops Net PnL by $-357.1$ bps” 支持：复数旋转模式对波动率校准和净收益有实质贡献
- **[S7]** §4.4 第 2 段 — “removing Book Deltas ( $\Delta B_{t}$ ) cuts 60s RetIC by $-24\%$ and Net PnL by $-330.7$ bps” 支持：簿变化 ΔB_t 对方向预测和净收益重要
- **[S8]** §4.4 第 2 段 — “removing the Residual Hybrid GRU cuts RetIC by $-32\%$ and Net PnL by $-324.4$ bps” 支持：残差 GRU 主要贡献方向 alpha
- **[S9]** §4.4 第 2 段 — “removing the Log-HAR Anchor worsens QLIKE by $+11\%$ ( $0.378\to 0.419$ ) and RetIC ( $0.2057\to 0.1713$ )” 支持：Log-HAR 锚定主要改善波动率校准和方向 IC
- **[S10]** §4.4 第 2 段 — “on 2-layer Nano ( $d{=}64$ ), removing bounded $\tanh$ slightly raises raw Jun PnL ( $+90$ bps) at the expense of a $-1.4$ pp Jump AUROC drop ( $0.680\to 0.666$ ) and lower VolIC ( $0.8182\to 0.8055$ )” 支持：窄 Nano 上移除有界驱动对原始净收益略有利但损害跳跃识别和波动率 IC
- **[S11]** §4.4 执行费用压力测试段 — “At $c=1.0$ bps extra round-trip cost, DeepLOB-GRU (4k) turns negative ( $-115.1$ bps) while TickSSM 4 Base remains strictly positive ( $+48.0$ bps); above $1.0$ bps extra fee, all taker models turn negative” 支持：额外费用超过 1.0 bps 后所有 taker 模型转负，实盘需要机构费率或被动入场
- **[S12]** §4.5 第 1 段 — “TickSSM 4 Base achieves the highest pooled Volatility RankIC ( $+0.816$ , mean daily $+0.707$ ) and cuts mean daily QLIKE to $0.346$ , which is $3.42\times$ lower than TickSSM 3 ( $1.182$ )” 支持：21 个月 OOT 60 天 SUIUSDT 上 Base 的 VolIC 和 QLIKE 优势
- **[S13]** §4.5 第 2 段 — “these L1 trade-only models produce negative gross-sign Direct L/S PnL ( $-11.5\text{k}$ bps on Nano, $-16.1\text{k}$ bps on Base, 15 to 16/60 winning days)” 支持：L1 仅成交模型在方向交易上为负，说明 L2 深度和执行头对方向 alpha 必要
- **[S14]** §4.6 第 1 段 — “Our fused FP32 Triton real-and-complex ZOH kernel delivers $21.0\times$ ( $T{=}128$ ) to $51.9\times$ ( $T{=}1024$ ) and $49.2\times$ ( $T{=}2048$ ) forward+backward speedups over PyTorch loops” 支持：Triton 融合核相对 PyTorch 循环的加速比
- **[S15]** §5 Limitations 第 1 条 — “our L2+trade benchmarks evaluate Binance-Futures perpetuals using 1st-of-month Tardis snapshots across 2025; validating across equities (ITCH/LOBSTER) and multi-week continuous L2 feeds remains important future work.” 支持：论文自述跨股票和连续多周 L2 流验证是未来工作
- **[S16]** §5 Limitations 第 2 条 — “retail taker fees ( $\geq 2$ to $4$ bps) exceed sub-minute alpha; live deployment requires institutional maker/VIP fee tiers or passive limit-order execution.” 支持：零售 taker 费率超过亚分钟 alpha，实盘需要机构费率或被动入场
- **[S17]** §5 Limitations 第 3 条 — “single-stream Python step() ( $645$ to $1{,}039\,\mu\text{s}$ on CPU) is dispatch-bound compared to compiled native runtimes.” 支持：单流 Python step() 在 CPU 上受调度限制
- **[S18]** §3.2 Proposition 3.1 — “|s_{t}^{(r)}|\leq 1\qquad\text{and}\qquad\|z_{t}^{(c)}\|_{2}\leq\sqrt{2}\qquad\forall t\geq 0.” 支持：有界驱动 ZOH 的状态不变性保证
- **[S19]** §4.1 数据集段 — “Near-OOT Test (5 shards, 3.53M events): Jun 1, 2025 across seen BTC/ETH/SOL and unseen zero-shot DOGEUSDT* and XRPUSDT*.” 支持：Near-OOT 测试集构成和未见资产
- **[S20]** §4.1 数据集段 — “4 to 6 Month Far-OOT Stress Test (10 shards, 8.37M events): Aug 1 and Oct 1, 2025 across BTC/ETH/SOL and unseen zero-shot SUIUSDT* and AVAXUSDT*.” 支持：Far-OOT 压力测试集构成和未见资产

**论文自述局限**

- L2+成交基准只评估 Binance-Futures 永续合约的 2025 年 1st-of-month Tardis 快照；跨股票（ITCH/LOBSTER）和连续多周 L2 流验证留作未来工作。
- 虽然 TickSSM 4 在跨越完整买卖价差和最高 +1.0 bps 额外往返费用（Base）后仍盈利，但零售 taker 费率（≥2–4 bps）超过亚分钟 alpha；实盘需要机构 maker/VIP 费率或被动限价入场。
- 基准只测纯 PyTorch 和 Triton 执行；单流 Python step() 在 CPU 上为 645–1,039 μs，受调度限制，不如编译原生运行时；亚 10 μs 单流 CPU 延迟需要专门系统工作。
- 3 种子方差只对 Nano FP32 报告，Base 和 DeepLOB-GRU 的 3 种子方差留作未来计算。

**建议后续验证**

- 在股票市场 ITCH/LOBSTER 数据和连续多周 L2 流上复现 Near-OOT 与 Far-OOT 实验，检验尺度不变编码和有界驱动的跨市场泛化。
- 对 Base 和 DeepLOB-GRU 补跑 3 个以上随机种子，报告 60s 净收益和 QLIKE 的均值与方差，确认 Base 优势的统计稳定性。
- 在不同交易所费率结构（maker 返佣、VIP 阶梯、taker 费率）下做完整盈亏回测，并测试被动限价入场策略的实际成交率和滑点。
- 将 ZOH 递推下沉到编译原生运行时（如 C++/CUDA 单流 kernel），验证亚 10 μs 单流 CPU 延迟和实盘部署可行性。
- 在更多未见资产和更长 OOT 窗口（超过 6 个月）上检验有界驱动的状态稳定性和净收益衰减曲线。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
