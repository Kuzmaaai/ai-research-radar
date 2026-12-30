# TickSSM 4: Bounded-Drive Oscillatory State Space Models for Full Limit Order Book Microstructure Forecasting

> 单篇精读 · SINGLE

**核心主张：**TickSSM 4 用有界驱动振荡 SSM 融合十档 L2 与成交流，在未见资产上保持稳定并提升净价差后收益。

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

电子限价订单簿（LOB）每秒产生数万到数十万条异步报价更新、撤单和成交。要在 1 秒到 300 秒的多个时间尺度上同时预测收益、波动率和跳跃，模型必须同时处理三件事：跨价格档位的空间流动性几何、带重尾间隔的不规则连续时间到达、以及必须跨过实时买卖价差才能实现的执行收益。论文把这三件事分别对应到空间编码、连续时间状态空间递推和执行感知预测头。

TickSSM 3 已经证明 O(1) 状态的零阶保持（ZOH）递推可以在多月样本外（OOT）上处理原始成交流，不需要二次复杂度的注意力缓存。但论文指出，只观察成交的实值 ZOH SSM 有四个结构性短板：看不到十档挂单深度和撤单补单；实特征值只能做单调指数平滑，无法表达买卖价差反弹、流动性补充周期这类欠阻尼振荡；无界线性驱动在遇到价差更宽、收益尾部更重的未见资产时会让隐状态幅值暴涨；用中间价到中间价收益训练，会奖励预测 0.2 bps 的微小变动，而跨过 0.8 bps 价差后这些交易是亏钱的。

这篇论文值得读的地方在于，它不是只换一个更大的模型，而是把上述四个短板逐一对应到四个可检验的架构改动，并在严格零重叠的样本外划分上给出净价差后收益、状态范数、消融和费用压力测试。对做高频微观结构建模的读者，它提供了一个“连续时间 SSM 如何从成交流扩展到完整 L2 订单簿”的完整工程样本。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

论文属于 q-fin.TR 与 cs.LG 交叉的限价订单簿微观结构预测方向，具体是连续时间状态空间模型在异步金融流上的流式预测。它要回答的任务是：给定每个交易所事件（L2 快照更新或成交）的时间戳、十档订单簿快照、快照差分和一组严格因果的微观结构特征，在线预测未来 1、5、15、30、60、300 秒的波动率、中间价收益、跳跃概率、订单流不平衡，以及按当前买一/卖一价进场后的可执行净收益。

*任务设定：输入、输出与成功标准*

| 维度 | 内容 |
| --- | --- |
| 输入 | 异步事件时间戳 $\tau_t$ 与间隔 $\Delta t_t$；10 档 L2 快照 $B_t\in\mathbb{R}^{10\times 4}$；瞬时簿差分 $\Delta B_t=B_t-B_{t-1}$；34 维事件描述与严格因果 $O(1)$ 微观结构特征 |
| 输出 | 6 个时间尺度（1/5/15/30/60/300 秒）的波动率、中间价收益、跳跃概率、OFI，以及做多/做空跨价差可执行净收益 |
| 交易规则 | 仅当 $\max(\hat{y}^{\text{long}}_{t,h},\hat{y}^{\text{short}}_{t,h})>\tau$（默认 $\tau=0$ bps）时按预测净收益更大的一侧进场，否则空仓 |
| 成功标准 | 60 秒净价差后 PnL（bps）、波动率 RankIC、Patton QLIKE、收益 RankIC、跳跃 AUROC；以及在未见资产和 4 到 6 个月样本外压力下是否仍为正 |

成功标准里最关键的是“净价差后”三个字。论文反复强调，中间价方向预测正确不等于能赚钱：如果预测的变动小于买卖价差，按卖一价买入、买一价卖出就会亏损。因此主结果表把 60 秒 Net（bps）作为主指标，而不是只看 RetIC 或 VolIC。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在四个相互关联的位置。第一，只吃成交的连续时间 SSM 看不到十档挂单深度、队列补充和多档订单流不平衡，论文引用 Cont 等和 Xu 等的工作说明这些量决定短时价格冲击。第二，实值对角 ZOH 的特征值 $a_t=e^{-\Delta_t A}\in(0,1)$ 只能做低通指数平滑，无法原生表达欠阻尼振荡。第三，无界线性驱动 $\omega_t u_t B_t$ 在未见资产上会让隐状态幅值放大近一个数量级，论文实测 DOGEUSDT 上 Layer-0 状态放大 9.63 倍。第四，用中间价收益训练与跨价差执行收益不匹配，冻结的 3.54M TickSSM 3 在完整 L2+成交测试流上按毛收益符号交易，Near-OOT 亏 554.7 bps，Far-OOT 亏 422.6 bps。

**前作与既有路线及其局限**

- TickSSM 3（仅成交、实值 ZOH）：O(1) 流式记忆，但看不到多档流动性，实特征值只能单调衰减，无界驱动在未见资产上状态漂移，且按毛收益符号交易跨价差后亏损。
- DeepLOB 等 CNN-LSTM/GRU 混合模型：能处理 L2 空间结构，但固定窗口、按离散事件索引，KV/隐状态随回看长度增长，不直接以物理到达间隔为条件。
- LOB Transformer（TransLOB、Axial-LOB、TLOB）：空间表达强，但 KV 缓存随回看长度 $W$ 增长，且通常在离散事件索引上操作。
- HAR、LightGBM、Ridge 等表格/计量基线：QLIKE 校准强，但不建模连续时间到达和振荡动态，在 4 到 6 个月 regime shift 下 60 秒净收益转负。
- 通用时间序列基础模型（Chronos、TimesFM、Moirai）：面向规则宏观/小时网格，不针对微秒级异步 LOB 流。

> **缺口一句话**
>
> 现有连续时间 SSM 只吃成交、只有实值单调衰减、驱动无界、训练目标与跨价差执行脱节；论文要补的正是“多档 L2 空间信息 + 振荡动态 + 有界稳定 + 可执行收益”这四件事，而不是单纯把模型做大。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改四个环节，而不是改注意力机制或换更大的骨干。理由来自问题签名：O(1) 流式记忆是连续时间 SSM 相对 Transformer 的核心优势，不能放弃；真正缺的是输入信息（只有成交）、动态表达（只有实值衰减）、跨资产稳定性（无界驱动）和训练目标（毛收益而非净收益）。因此改动集中在：把输入从成交扩展到十档 L2 加簿差分；在 ZOH 递推里加入 2×2 阻尼旋转复模态；用凸 tanh 驱动把状态限制在不变凸包内；把预测头改成直接预测跨价差可执行收益。

> **改动逻辑**
>
> 每个改动都对应一个可证伪的失败模式：看不到深度→加 L2 空间编码和簿差分；实值只能平滑→加复旋转模态表达振荡；未见资产状态爆炸→用 tanh 驱动给出 $|s_t^{(r)}|\leq 1$、$\|z_t^{(c)}\|_2\leq\sqrt{2}$ 的归纳证明；毛收益与执行脱节→直接预测 $y^{\text{long}}$、$y^{\text{short}}$ 并设净收益阈值门控。

> **借力点、代价与适用边界**
>
> 借力点：沿用 TickSSM 3 的 O(1) ZOH 流式框架和 Griffin 式“门控线性递推 + 局部非线性混合”思路，只替换输入、模态和驱动；用 Triton 融合核把实值+复值递推的 PyTorch 循环加速 21 到 52 倍。代价：复模态和融合核增加实现复杂度；单流 Python step() 在 CPU 上 645 到 1,039 微秒，受 Python 逐 tick 调度限制，不如 cuDNN 原生 GRU 的 276.2 微秒。适用边界：论文只在 Binance-Futures 永续合约的 1st-of-month Tardis 快照上验证；零售 taker 费率（≥2 到 4 bps）超过亚分钟 alpha，实盘需要机构 maker/VIP 费率或被动限价进场。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

TickSSM 4 是一个流式模型族：Nano 178.6K、Micro 389.0K、Base 1.43M 参数，分别需要 11.4、17.0、72.0 KB 的 O(1) FP32 状态。每个异步事件到来时，模型先做尺度不变的十档 L2 空间编码，再经过 $L$ 层有界驱动振荡 ZOH 块，接一层残差 GRU 做跨通道非线性混合，最后由执行感知多时间尺度头输出预测。下面按输入到输出拆开。

*输入与输出*

| 环节 | 内容 |
| --- | --- |
| 事件输入 | 时间戳 $\tau_t$、物理间隔 $\Delta t_t=\max(\tau_t-\tau_{t-1},10^{-6})$ 秒、10 档 L2 快照 $B_t\in\mathbb{R}^{10\times 4}$、簿差分 $\Delta B_t=B_t-B_{t-1}$、34 维事件与因果特征 |
| 空间编码输出 | 10 档 × 8 通道张量 $Z_t$ 经两层 1D 卷积、softmax 档位注意力和 L1 跳连，投影到 $d_{\text{model}}$ |
| 骨干输出 | $L$ 层 OscillatoryZOHBlock 的实值状态 $s_t^{(r)}$ 与复值状态 $z_t^{(c)}$，再经一层残差 GRU 得到 $h_t$ |
| 预测头输出 | 6 个时间尺度的 $\hat{\sigma}_{t,h}$、$\hat{r}_{t,h}$、$\hat{p}^{\text{jmp}}_{t,h}$、OFI，以及 $\hat{y}^{\text{long}}_{t,h}$、$\hat{y}^{\text{short}}_{t,h}$ |

**从输入到输出的操作步骤**

1. **步骤 1：尺度不变的十档 L2 编码**：对每一档 $k$，把卖价和买价相对中间价 $m_t$ 的偏离乘以 $10^4$ 后取 arcsinh，把买卖量取 $\log(1+v_k)$ 后减去当快照 20 个档位量的均值，得到 $B_t[k,:]$ 的 4 个通道；再与 $\Delta B_t$ 拼成 10×8 的 $Z_t$。arcsinh 让 BTC 的 $10^5$ 价位和 DOGE 的 $0.15$ 价位落在同一尺度，log-depth 中心化让不同资产的挂单量可比。
2. **步骤 2：空间卷积与特征融合**：SpatialLOBEncoder 沿 10 档深度轴做两层 kernel size 3 的 1D 卷积（第二层带残差），用学习的 softmax 档位注意力聚合，再拼接卷积后的 L1 嵌入，投影到 $d_{\text{lob}}$；与 34 维标量特征（多尺度已实现波动率、到达率、成交 OFI、L1/L3/L5/L10 的 Cont-Kukanov-Stoikov 簿 OFI、簿斜率、30 秒 EWMA 价差、因果预热比例）拼接后线性投影到 $d_{\text{model}}$。
3. **步骤 3：自适应物理/事件时钟**：每层先做 RMSNorm、输入扩展（$2d_{\text{model}}$）和门控 SiLU 分支、因果深度 Conv1D（$k=4$），再用公式 (2) 计算有效步长 $\Delta_t^{\text{eff}}$：学习到的门 $\sigma(g_t)$ 在物理墙钟时间 $\tilde{\Delta t}_t$ 和常数事件计数时钟 0.1 之间平滑插值。
4. **步骤 4：有界驱动实值 + 复值 ZOH 递推**：扩展表示 $u_t$ 驱动 $N_r$ 个实指数模态和 $N_c$ 对共轭复旋转模态。实值分支用公式 (3)，复值分支用公式 (4)：先按 $e^{-\Delta_t^{\text{eff}} A_c}$ 衰减，再乘正交旋转 $R(\theta_t)$，最后加上 $\omega_t^{(c)}\tanh(v_t)$ 的有界驱动。tanh 把驱动限制在 $(-1,1)$，旋转保持范数，因此状态被限制在不变凸包内。
5. **步骤 5：残差 GRU 与执行感知预测头**：在 $L$ 层 ZOH 块之上放一层预归一化残差 GRU，提供跨通道非线性混合。DecisionHeadV4 把骨干输出 $h_t$ 与 24 维因果特征的門控跳连融合，输出 6 个时间尺度的预测：波动率用 Log-HAR 残差锚定 $\log(1+\hat{\sigma}_{t,h})=\log(1+\sigma^{\text{HAR}}_{t,h})+2\tanh(\delta_{t,h}/2)$ 并在对数波动率空间做累积最大值保证跨尺度单调；收益、跳跃、OFI 和跨价差可执行净收益分别用对应损失训练。
6. **步骤 6：交易门控与可选 INT8 量化**：决策桶 $t$ 上仅当 $\max(\hat{y}^{\text{long}}_{t,h},\hat{y}^{\text{short}}_{t,h})>\tau$ 时按预测净收益更大的一侧进场，否则空仓。部署时可对全部线性层做 600 步 STE 逐通道 INT8 量化感知训练，ZOH 状态累加保持 FP32。

**公式**

```text
$s_{t}^{(r)}=\big(1-\omega_{t}^{(r)}\big)\,s_{t-1}^{(r)}+\omega_{t}^{(r)}\,\tanh(u_{t}B_{r,t})$
```

**白话：**白话解释：$s_t^{(r)}$ 是第 $t$ 步的实值隐状态；$\omega_t^{(r)}=-\operatorname{expm1}(-\Delta_t^{\text{eff}}A_r)\in(0,1)$ 是这一步的更新权重，间隔越长权重越大；$u_tB_{r,t}$ 是输入驱动，先过 tanh 压到 $(-1,1)$。整体是“旧状态按 $1-\omega$ 保留 + 新驱动按 $\omega$ 混入”的凸组合，所以只要初始为 0，状态永远落在 $[-1,1]$。

**公式**

```text
$z_{t}^{(c)}=e^{-\Delta_{t}^{\text{eff}}A_{c}}\,R(\theta_{t})\,z_{t-1}^{(c)}+\omega_{t}^{(c)}\,\tanh(v_{t}),\qquad R(\theta_{t})=\begin{pmatrix}\cos\theta_{t}&-\sin\theta_{t}\\ \sin\theta_{t}&\cos\theta_{t}\end{pmatrix}$
```

**白话：**白话解释：$z_t^{(c)}$ 是二维复值状态对；先按 $e^{-\Delta_t^{\text{eff}}A_c}$ 衰减，再乘旋转矩阵 $R(\theta_t)$（$\theta_t=\Delta_t^{\text{eff}}\Omega_c$，$\Omega_c$ 是正频率），旋转不改变范数；最后加上 $\omega_t^{(c)}\tanh(v_t)$ 的有界驱动，其中 $v_t=(u_tB_{c,\text{re},t},u_tB_{c,\text{im},t})^\top$。因为 $\|\tanh(v_t)\|_2<\sqrt{2}$ 且旋转保范，归纳可得 $\|z_t^{(c)}\|_2\leq\sqrt{2}$。

**公式**

```text
$y^{\text{long}}_{t,h}=\frac{p^{\text{bid}}_{t+h}-p^{\text{ask}}_{t}}{m_{t}}\cdot 10^{4},\qquad y^{\text{short}}_{t,h}=\frac{p^{\text{bid}}_{t}-p^{\text{ask}}_{t+h}}{m_{t}}\cdot 10^{4}$
```

**白话：**白话解释：$y^{\text{long}}$ 是现在按卖一价 $p^{\text{ask}}_t$ 买入、$h$ 秒后按买一价 $p^{\text{bid}}_{t+h}$ 卖出的净收益（bps）；$y^{\text{short}}$ 是现在按买一价卖出、$h$ 秒后按卖一价买回的净收益。两者都已经扣掉了买卖价差，所以预测它们直接对应可执行收益，而不是中间价变动。

> **贯穿例子：一笔 DOGEUSDT 事件如何走完 TickSSM 4**
>
> 假设在未见资产 DOGEUSDT 上，$t$ 时刻收到一条 L2 快照更新，时间戳与上一条间隔 $\Delta t_t=0.02$ 秒。十档快照 $B_t$ 的卖一价和买一价相对中间价 $m_t$ 的偏离经 arcsinh 压缩后进入 10×8 的 $Z_t$；与上一快照的差分 $\Delta B_t$ 暴露了某一档的撤单。空间编码器沿 10 档做卷积和 softmax 注意力，把 L1 嵌入与 34 维特征（例如 30 秒 EWMA 价差、L5 簿 OFI）拼成 $d_{\text{model}}$ 向量。进入第一层 OscillatoryZOHBlock 后，门 $\sigma(g_t)$ 决定这一步更接近物理时钟 0.02 秒还是事件时钟 0.1；实值分支用 $\omega_t^{(r)}$ 把 tanh 后的驱动混入 $s_{t-1}^{(r)}$，复值分支先旋转 $\theta_t=\Delta_t^{\text{eff}}\Omega_c$ 再混入有界驱动。即使 DOGE 的价差比训练时的 BTC/ETH/SOL 更宽，tanh 保证实值状态不超过 1、复值状态范数不超过 $\sqrt{2}$，不会出现 9.63 倍的状态爆炸。经过 $L$ 层和一层残差 GRU 后，预测头输出 60 秒的 $\hat{y}^{\text{long}}$ 和 $\hat{y}^{\text{short}}$；若两者最大值超过阈值 $\tau=0$，就按较大一侧进场，否则空仓。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：训练集是 2025 年 1 月 1 日、2 月 1 日、3 月 1 日、4 月 1 日的 BTCUSDT、ETHUSDT、SOLUSDT 共 12 个分片、9.4M 事件、35,972 个窗口；Near-OOT 测试是 2025 年 6 月 1 日的 5 个分片、3.53M 事件，包含已见的 BTC/ETH/SOL 和零样本未见 DOGEUSDT、XRPUSDT；4 到 6 个月 Far-OOT 压力测试是 2025 年 8 月 1 日和 10 月 1 日的 10 个分片、8.37M 事件，包含未见 SUIUSDT、AVAXUSDT。所有评估在 60 秒预热后使用不重叠的墙钟决策桶。基线包括 HAR-L2、74 特征 Ridge-L2、74 特征 LightGBM-L2、冻结的 3.54M TickSSM 3 和匹配的 DeepLOB-GRU（Fair）。

*Near-OOT（2025 年 6 月，3.53M 事件）60 秒主结果，数字来自材料表 1*

| 模型 | 参数 | 60s VolIC | 60s QLIKE↓ | 60s RetIC | 60s Net (bps) |
| --- | --- | --- | --- | --- | --- |
| HAR-L2 | 6 | .8177 | .424 | - | 0.0 |
| Ridge-L2 (74f) | 225 | - | - | - | +142.8 |
| LightGBM-L2 (74f) | 150K | .8176 | .358 | .1019 | +670.8 |
| TickSSM 3 (L1, frozen) | 3.54M | .6080 | 530. | -.0402 | -554.7 |
| DeepLOB-GRU (Fair) | 359K | .8210 | .428 | .1689 | +782.0 |
| TickSSM 4 Nano (F32) | 179K | .8182 | .378 | .2057 | +961.8 |
| TickSSM 4 Nano (I8) | 179K | .8176 | .380 | .2048 | +992.1 |
| TickSSM 4 Micro (F32) | 389K | .8060 | .421 | .1661 | +862.7 |
| TickSSM 4 Base (F32) | 1.43M | .8140 | .383 | .1734 | +1015.0 |
| TickSSM 4 Base (I8) | 1.43M | .8112 | .392 | .1735 | +810.3 |

数字解读：在 60 秒净价差后 PnL 上，Base FP32 达到 +1,015.0 bps，Nano INT8 达到 +992.1 bps，都高于 DeepLOB-GRU（Fair）的 +782.0 bps 和 LightGBM-L2 的 +670.8 bps；冻结的 TickSSM 3 为 -554.7 bps。Nano 的 60 秒中间价收益 IC 为 +0.2057（FP32），是 LightGBM-L2（+0.1019）的 2.01 倍，比 DeepLOB-GRU（+0.1689）高 21.8%。QLIKE 上 Nano（0.378 FP32 / 0.380 INT8）和 Base（0.383）优于 HAR-L2（0.424）和 DeepLOB-GRU（0.428），但 LightGBM-L2 的 0.358 更低，说明表格模型在波动率校准上仍有优势。3 种子 Nano FP32 的 60 秒 Net PnL 为 +766±252 bps，三个种子都为正（+961.8、+481.7、+855.3），但种子 123 收敛到较浅局部极小，把均值拉到单种子 DeepLOB-GRU（+782.0）之下；论文明确披露了这一点。

> **读数字前先看条件**
>
> 表 1 是单种子（seed 42）结果；3 种子均值只给了 Nano FP32，Base 和 DeepLOB-GRU 的 3 种子方差论文说留给未来计算。Near-OOT 的 3.53M 事件包含已见 BTC/ETH/SOL 和未见 DOGE/XRP，不是纯未见资产。净 PnL 已扣买卖价差，但未扣额外手续费；论文在 4.4 节另做费用压力测试。QLIKE 列中 TickSSM 3 的 530. 是材料原表数值，量级远高于其他模型。

Far-OOT 压力测试（2025 年 8 月和 10 月，8.37M 事件，未见 SUI/AVAX）显示：所有表格、L1 和 CNN-RNN 基线在 60 秒都转负，LightGBM-L2 为 -813.0 bps，Ridge-L2 为 -398.2 bps，DeepLOB-GRU（Fair）为 -403.9 bps，冻结 TickSSM 3 为 -422.6 bps；只有 TickSSM 4 Base 保持盈利，FP32 为 +129.0 bps，INT8 QAT 为 +344.4 bps，同时 60 秒 QLIKE 为 0.210，比 LightGBM-L2 低 35%、比 DeepLOB-GRU Fair 低 37%。Micro 在 5 秒/15 秒/60 秒 VolIC（+0.7439/+0.8352/+0.8950）和 5 秒/15 秒 Net PnL（+5,620/+2,444 bps）上领先，但 60 秒 Net 为 -91.2 bps（FP32）。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持 Near-OOT 上所有 TickSSM 4 档位在 60 秒净价差后 PnL 上超过全部基线；S2 支持 Far-OOT 下只有 Base 保持 60 秒盈利；S3 支持 21 个月 OOT 的 60 天 SUIUSDT 上 Base 的 VolIC 和 QLIKE 领先。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **移除 2×2 复旋转模态** ｜ 状态：已报告
  - 设置：Nano（d=64, L=2），Jun 2025，60 秒，4,500 步 EMA，seed 42，消融运行使用 $A_{\min}=10^{-3}$
  - 结果：60s QLIKE 从 0.378 升到 0.601（+59%），Net PnL 从 +961.8 降到 +604.7 bps（-357.1）
  - 判断：复旋转模态对波动率校准和净收益都有明显贡献，是振荡动态的主要来源
- **移除簿差分 $\Delta B_t$** ｜ 状态：已报告
  - 设置：同上
  - 结果：60s RetIC 从 0.2057 降到 0.1557（-24%），Net PnL 降到 +631.1 bps（-330.7）
  - 判断：瞬时簿差分提供的撤单/补单信息对方向 alpha 和净收益有实质贡献
- **移除残差混合 GRU** ｜ 状态：已报告
  - 设置：同上
  - 结果：60s RetIC 从 0.2057 降到 0.1400（-32%），Net PnL 降到 +637.4 bps（-324.4）
  - 判断：单层 GRU 的跨通道非线性混合对方向预测和净收益有实质贡献
- **移除 Log-HAR 锚定** ｜ 状态：已报告
  - 设置：同上
  - 结果：60s QLIKE 从 0.378 升到 0.419（+11%），RetIC 从 0.2057 降到 0.1713；Net PnL 为 +993.6 bps（+31.8）
  - 判断：Log-HAR 锚定主要改善波动率校准和收益 IC，对净 PnL 不是单调有利
- **移除有界 tanh 驱动（Nano, d=64）** ｜ 状态：已报告
  - 设置：同上
  - 结果：60s Net PnL 为 +1051.6 bps（+89.8），但 Jump AUROC 从 0.680 降到 0.666（-1.4 pp），VolIC 从 0.8182 降到 0.8055
  - 判断：在窄 Nano 上移除有界驱动略升原始 Jun PnL，但跳跃和波动率指标变差；不能据此说该组件无效
- **移除有界 tanh 驱动（Micro, d=96）** ｜ 状态：已报告
  - 设置：Micro（d=96, L=2），600K 连续未见 DOGEUSDT tick 状态跟踪 + Jun 2025 60 秒
  - 结果：Layer-0 峰值 $|h_{\text{real}}|$ 冲到 9.63；Jun 2025 Net PnL 从 +862.7 降到 +153.4 bps（-709.3）
  - 判断：在更宽模型上无界驱动触发未见资产状态爆炸并导致净收益崩塌，有界驱动是跨资产稳定的关键
- **移除空间 LOB 编码器（仅用 34 维标量特征）** ｜ 状态：未报告
  - 设置：材料未提供该消融
  - 结果：材料未报告
  - 判断：无法判断空间编码器相对标量特征的独立贡献；论文的消融集中在复模态、簿差分、GRU、Log-HAR 和有界驱动
- **移除执行感知跨价差预测头（改回毛收益训练）** ｜ 状态：未报告
  - 设置：材料未提供该消融
  - 结果：材料未报告
  - 判断：论文用冻结 TickSSM 3 的毛收益符号交易亏损（-554.7 bps Near-OOT）作为动机，但没有在 TickSSM 4 上做去掉执行感知头的 1 因子消融
- **移除 Triton 融合核（纯 PyTorch 循环）** ｜ 状态：未报告
  - 设置：材料未提供该消融
  - 结果：材料未报告
  - 判断：Triton 核是工程加速组件，论文报告了速度对比和数值一致性，但没有把它作为预测性能消融项
- **移除自适应物理/事件时钟（固定物理时钟或固定事件时钟）** ｜ 状态：未报告
  - 设置：材料未提供该消融
  - 结果：材料未报告
  - 判断：公式 (2) 的门控时钟没有单独的 1 因子消融，无法判断其独立贡献

分析：消融表显示，复旋转模态、簿差分和残差 GRU 三项各自移除都会让 60 秒净 PnL 下降 324 到 357 bps，是净收益的主要来源；Log-HAR 锚定主要改善 QLIKE（+11%）和 RetIC，但移除后净 PnL 反而略高（+31.8 bps），说明校准和交易收益不是同一个目标。有界 tanh 驱动的效果依赖模型宽度：在 d=64 的 Nano 上移除它略升 Jun PnL（+89.8 bps），但跳跃 AUROC 和 VolIC 变差；在 d=96 的 Micro 上移除它导致未见 DOGEUSDT 上 Layer-0 状态冲到 9.63、Jun PnL 崩塌 709.3 bps。因此不能把 Nano 上的 +89.8 bps 解读为“有界驱动无效”，它是在特定宽度和特定测试集上的权衡，而跨资产稳定性证据支持保留有界驱动。

**论文自述局限**

- L2+成交基准只评估 Binance-Futures 永续合约的 2025 年 1st-of-month Tardis 快照；跨股票（ITCH/LOBSTER）和多周连续 L2 流的验证留作未来工作。
- 虽然 TickSSM 4 在跨过完整买卖价差和最多 +1.0 bps 额外往返费用（Base）后仍盈利，但零售 taker 费率（≥2 到 4 bps）超过亚分钟 alpha；实盘部署需要机构 maker/VIP 费率或被动限价进场。
- 基准只测纯 PyTorch 和 Triton 执行；单流 Python step() 在 CPU 上 645 到 1,039 微秒，受调度限制，不如编译原生运行时；亚 10 微秒单流 CPU 延迟需要专门系统工程。
- 3 种子方差只报告了 Nano FP32；Base 和 DeepLOB-GRU（Fair）的 3 种子方差留给未来计算。
- L1 仅成交模式在 60 天 SUIUSDT 上产生负的毛收益符号直接多空 PnL（Nano -11.5k bps，Base -16.1k bps），且 VaR-95 尾部超限误差略高于 TickSSM 3。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在 3.53M Near-OOT 事件（2025 年 6 月，含未见 DOGE/XRP）上，三个 TickSSM 4 档位（FP32 和 INT8 QAT）在 60 秒净价差后 PnL 上都超过 HAR-L2、74 特征 LightGBM-L2、Ridge-L2、冻结 3.54M TickSSM 3 和匹配 DeepLOB-GRU（Fair）；Base FP32 达 +1,015.0 bps，Nano INT8 达 +992.1 bps。
- 在 4 到 6 个月 Far-OOT 压力测试（8.37M 事件，未见 SUI/AVAX）中，所有基线 60 秒净 PnL 转负（-398 到 -813 bps），只有 TickSSM 4 Base 保持盈利（INT8 +344.4 bps，QLIKE 0.210）。
- 有界 tanh 驱动在 600K 连续未见 DOGEUSDT tick 上把 Layer-0 峰值状态范数从 9.63 压到 0.96，验证 Proposition 3.1 的 $|s_t^{(r)}|\leq 1$、$\|z_t^{(c)}\|_2\leq\sqrt{2}$。
- 融合 FP32 Triton 实值+复值 ZOH 核相对 PyTorch 循环加速 21.0 到 51.9 倍，块边界状态携带误差 0.00。
- 在 21 个月 OOT 的 60 天连续 SUIUSDT 上，L1 仅成交 TickSSM 4 Base 达到 +0.816 pooled VolIC 和 0.346 QLIKE，QLIKE 比 TickSSM 3 低 3.42 倍。

**结论成立的条件**

- 数据条件：Binance-Futures 永续合约、Tardis 1st-of-month 十档快照与成交按微秒合并、严格零重叠时间划分、60 秒预热后不重叠墙钟决策桶。
- 执行条件：净 PnL 已扣完整买卖价差；额外往返费用最多 +1.0 bps 时 Base 仍为正（+48.0 bps），超过 1.0 bps 所有 taker 模型转负；零售 taker 费率下不成立。
- 模型条件：Near-OOT 主表是单种子（seed 42）；3 种子 Nano FP32 均值为 +766±252 bps，低于单种子 DeepLOB-GRU（+782.0），论文明确披露种子 123 收敛到较浅局部极小。
- 消融条件：消融运行使用 $A_{\min}=10^{-3}$，而旗舰 Nano 预设使用 $A_{\min}=10^{-4}$；有界驱动的收益依赖模型宽度（d=64 与 d=96 结论不同）。
- 任务条件：L2+成交模式的方向 alpha 结论不适用于 L1 仅成交模式；后者在 60 天 SUIUSDT 上直接多空 PnL 为负。

**仍不确定或未覆盖的部分**

- 跨股票市场（ITCH/LOBSTER）和多周连续 L2 流的泛化未验证。
- Base 和 DeepLOB-GRU（Fair）的 3 种子方差未报告。
- 空间 LOB 编码器、执行感知预测头、自适应物理/事件时钟、Triton 融合核都没有单独的 1 因子预测性能消融。
- 单流 CPU 延迟（645 到 1,039 微秒）受 Python 调度限制，亚 10 微秒部署需要编译原生运行时，论文未实现。
- Far-OOT 中 Micro 在 5 秒/15 秒领先但 60 秒转负，Nano 在 60 秒接近零（-10.9 bps），档位选择与时间尺度的交互没有进一步分析。
- INT8 QAT 在 Near-OOT 上 Base 从 +1,015.0 降到 +810.3 bps，而在 Far-OOT 上从 +129.0 升到 +344.4 bps，量化收益的方向依赖 regime，材料未给出解释。

> **带走一句话**
>
> TickSSM 4 的价值不在于某个单点数字，而在于把“多档 L2 空间信息 + 有界振荡连续时间递推 + 跨价差执行目标”组合成一个 O(1) 流式模型，并在未见资产和 4 到 6 个月 regime shift 下用净价差后收益和状态范数同时验证了稳定性；但它的盈利结论绑定在机构级费率和 Binance-Futures 数据条件上。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 表 1 图注 — “Every single-seed (seed 42) TickSSM 4 tier (FP32 and INT8 QAT) beats all baselines on 60s Net-of-Spread PnL.” 支持：Near-OOT 上所有 TickSSM 4 档位在 60 秒净价差后 PnL 上超过全部基线
- **[S2]** §4.3 表 2 图注 — “All tabular, L1, and CNN-RNN baselines turn deeply negative at 60s; TickSSM 4 Base is the sole profitable 60s model while Micro leads 5s/15s/60s VolIC and 5s/15s Net PnL.” 支持：Far-OOT 下只有 Base 保持 60 秒盈利，Micro 在 VolIC 和短尺度 Net PnL 上领先
- **[S3]** §4.5 表 4 图注 — “TickSSM 4 Base sets a new best on both pooled Vol-60s RankIC and QLIKE.” 支持：21 个月 OOT 的 60 天 SUIUSDT 上 Base 的 VolIC 和 QLIKE 领先
- **[S4]** §3.2 Proposition 3.1 公式 (5) — “|s_{t}^{(r)}|\leq 1\qquad\text{and}\qquad\|z_{t}^{(c)}\|_{2}\leq\sqrt{2}\qquad\forall t\geq 0.” 支持：有界驱动保证实值状态和复值状态范数的归纳上界
- **[S5]** §4.4 图 4a 段落 — “Removing the $\tanh$ drive bound causes Layer-0 states in Micro to spike to $9.63$ (collapsing its Jun 2025 PnL from $+862.7$ to $+153.4$ bps, a $-709.3$ bps loss), whereas Bounded-Drive ZOH caps peak $|h_{\text{real}}|$ at $0.958\leq 1.0$” 支持：无界驱动在 Micro 上导致未见资产状态爆炸和净收益崩塌，有界驱动把峰值压到 1 以下
- **[S6]** §4.4 表 3 段落 — “removing $2{\times}2$ Complex Rotary Modes degrades 60s QLIKE by $+59\%$ ( $0.378\to 0.601$ ) and drops Net PnL by $-357.1$ bps” 支持：复旋转模态对 QLIKE 和净 PnL 有实质贡献
- **[S7]** §4.4 表 3 段落 — “removing Book Deltas ( $\Delta B_{t}$ ) cuts 60s RetIC by $-24\%$ and Net PnL by $-330.7$ bps” 支持：簿差分对方向 alpha 和净收益有实质贡献
- **[S8]** §4.4 表 3 段落 — “removing the Residual Hybrid GRU cuts RetIC by $-32\%$ and Net PnL by $-324.4$ bps” 支持：残差 GRU 对方向预测和净收益有实质贡献
- **[S9]** §4.4 表 3 段落 — “removing the Log-HAR Anchor worsens QLIKE by $+11\%$ ( $0.378\to 0.419$ ) and RetIC ( $0.2057\to 0.1713$ )” 支持：Log-HAR 锚定主要改善波动率校准和收益 IC
- **[S10]** §4.4 表 3 段落 — “on 2-layer Nano ( $d{=}64$ ), removing bounded $\tanh$ slightly raises raw Jun PnL ( $+90$ bps) at the expense of a $-1.4$ pp Jump AUROC drop ( $0.680\to 0.666$ ) and lower VolIC ( $0.8182\to 0.8055$ )” 支持：有界驱动在窄 Nano 上是权衡而非单调有利，不能据此说组件无效
- **[S11]** §4.2 表 1 段落 — “Across three random seeds ( $\{42,123,456\}$ ), TickSSM 4 Nano FP32 achieves $60\text{s}$ VolIC $0.781\pm 0.066$ , QLIKE $0.394\pm 0.039$ , and Net PnL $+766\pm 252$ bps” 支持：3 种子 Nano FP32 的均值和方差，以及单种子主表的条件
- **[S12]** §4.4 费用压力测试段落 — “At $c=1.0$ bps extra round-trip cost, DeepLOB-GRU (4k) turns negative ( $-115.1$ bps) while TickSSM 4 Base remains strictly positive ( $+48.0$ bps)” 支持：额外往返费用 1.0 bps 时 Base 仍为正，超过后所有 taker 模型转负
- **[S13]** §5 Limitations 第一段 — “First, our L2+trade benchmarks evaluate Binance-Futures perpetuals using 1st-of-month Tardis snapshots across 2025; validating across equities (ITCH/LOBSTER) and multi-week continuous L2 feeds remains important future work.” 支持：论文自述的数据覆盖局限
- **[S14]** §5 Limitations 第二段 — “retail taker fees ( $\geq 2$ to $4$ bps) exceed sub-minute alpha; live deployment requires institutional maker/VIP fee tiers or passive limit-order execution.” 支持：论文自述的费率适用边界
- **[S15]** §4.6 计算基准段落 — “single-stream Python step() ( $645$ to $1{,}039\,\mu\text{s}$ on CPU) is dispatch-bound compared to compiled native runtimes.” 支持：论文自述的单流 CPU 延迟局限
- **[S16]** §4.5 表 4 段落 — “these L1 trade-only models produce negative gross-sign Direct L/S PnL ( $-11.5\text{k}$ bps on Nano, $-16.1\text{k}$ bps on Base, 15 to 16/60 winning days)” 支持：L1 仅成交模式在 60 天 SUIUSDT 上直接多空 PnL 为负
- **[S17]** §4.3 表 2 段落 — “TickSSM 4 Base is the only model across all families to remain strictly profitable at 60s ( $+129.0$ bps FP32; $+344.4$ bps INT8 QAT” 支持：Far-OOT 下 Base 是唯一 60 秒盈利模型
- **[S18]** §4.2 表 1 段落 — “TickSSM 4 Nano achieves $+0.2057$ (FP32) / $+0.2048$ (INT8) 60s Mid-Return IC ( $2.01\times$ higher than 74-feature LightGBM-L2 ( $+0.1019$ )” 支持：Nano 的 60 秒收益 IC 是 LightGBM-L2 的 2.01 倍
- **[S19]** §4.6 表 5 段落 — “Our fused FP32 Triton real-and-complex ZOH kernel delivers $21.0\times$ ( $T{=}128$ ) to $51.9\times$ ( $T{=}1024$ ) and $49.2\times$ ( $T{=}2048$ ) forward+backward speedups over PyTorch loops” 支持：Triton 融合核相对 PyTorch 循环的加速范围
- **[S20]** §4.4 表 3 图注 — “ablation runs use $A_{\min}{=}10^{-3}$” 支持：消融运行与旗舰 Nano 预设的 $A_{\min}$ 不同

**论文自述局限**

- L2+成交基准只评估 Binance-Futures 永续合约的 2025 年 1st-of-month Tardis 快照；跨股票（ITCH/LOBSTER）和多周连续 L2 流的验证留作未来工作。
- 虽然 TickSSM 4 在跨过完整买卖价差和最多 +1.0 bps 额外往返费用（Base）后仍盈利，但零售 taker 费率（≥2 到 4 bps）超过亚分钟 alpha；实盘部署需要机构 maker/VIP 费率或被动限价进场。
- 基准只测纯 PyTorch 和 Triton 执行；单流 Python step() 在 CPU 上 645 到 1,039 微秒，受调度限制，不如编译原生运行时；亚 10 微秒单流 CPU 延迟需要专门系统工程。
- 3 种子方差只报告了 Nano FP32；Base 和 DeepLOB-GRU（Fair）的 3 种子方差留给未来计算。
- L1 仅成交模式在 60 天 SUIUSDT 上产生负的毛收益符号直接多空 PnL（Nano -11.5k bps，Base -16.1k bps），且 VaR-95 尾部超限误差略高于 TickSSM 3。

**建议后续验证**

- 在股票市场（ITCH/LOBSTER）和多周连续 L2 流上复现 Near-OOT 与 Far-OOT 的净价差后 PnL 和状态范数稳定性。
- 补做 Base 和 DeepLOB-GRU（Fair）的 3 种子方差，确认 Near-OOT 上 Base 相对 DeepLOB-GRU 的优势是否稳健。
- 补做空间 LOB 编码器、执行感知预测头、自适应物理/事件时钟和 Triton 融合核的 1 因子预测性能消融，隔离各自贡献。
- 在真实交易所费率表（含 maker/VIP 和 taker 档位）下做回测，验证 +1.0 bps 额外费用边界和被动限价进场方案。
- 实现编译原生运行时，验证单流 CPU 延迟能否降到 10 微秒以下，并比较与 cuDNN GRU 的端到端吞吐。
- 分析 INT8 QAT 在 Near-OOT（Base 从 +1,015.0 降到 +810.3 bps）和 Far-OOT（从 +129.0 升到 +344.4 bps）上方向相反的机制。
- 在更多未见资产和更长样本外窗口上检验有界驱动在 d=64 与 d=96 之间的宽度依赖结论。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
