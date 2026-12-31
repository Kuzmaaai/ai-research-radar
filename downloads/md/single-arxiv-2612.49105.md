# When a Load-Balancing Loss Rewards Dead Experts: Sharp Global Geometry of Switch Routing

> 单篇精读 · SINGLE

**核心主张：**Switch辅助损失的最小值不是1：它可被约半数专家闲置的“半死”路由逼近，且损失下降不等于负载均衡。

- 作者：Kehan Liu、Zhaoyun Chen、Jingxi Wu、Xinqi Chen、Xianquan Yan
- 机构：未注明
- 发布时间：2026-12-31
- 来源：ICLR 2027 · arXiv cs.LG
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49105v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

混合专家（MoE）层通过把每个 token 路由到少数专家来扩大容量而保持每 token 计算量不变，但效率取决于路由负载：过载专家成为计算瓶颈，未被使用的专家停止学习。Switch Transformer 因此引入了如今标准的 top-1 辅助损失 $L_{\rm sw}=N\sum_i f_iP_i$，把硬分配频率 $f$ 与平均软路由概率 $P$ 耦合起来。

论文指出，原论文及后续工作（ReMoE、CLIP-MoE、近期理论工作）普遍声称该损失在均匀路由下取得最小值 1；实践中也把接近 1 的值当作路由均衡的证据，把损失下降解读为负载更均衡。这篇论文值得读，是因为它直接推翻了这个被反复引用的下界，并给出精确的全局下确界与所有极值硬负载的结构，还说明优化该损失本身可能把 $f$ 与 $P$ 推离。

论文的结论不是“Switch 损失没用”，而是“损失值本身不能证明调度均衡”：在公开检查点与受控训练中，损失低于 1 与闲置专家、硬-软负相关同时出现。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 LLM 基础中的 MoE 路由与负载均衡理论线，具体任务是：在 top-1（以及 top-$k$）路由设定下，精确刻画 Switch 辅助损失 $L_{\rm sw}=N\sum_i f_iP_i$ 的全局下确界、达到或逼近下确界的硬负载结构，并检验该损失作为“均衡指标”的可靠性。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 概率空间上的可测路由器 $p:\mathcal{X}\to\Delta_N$；硬分配 $a(x)=\arg\max_i p_i(x)$；硬负载 $f_i=\mu\{x:a(x)=i\}$ 与软边际 $P_i=\int p_i(x)d\mu(x)$ |
| 输出 | 精确下确界 $\inf L_{\rm sw}$、所有极值硬负载 $f$ 的刻画、近最优稳定性、损失下降方向，以及公开模型与受控训练中的实测统计 |
| 成功标准 | 证明下界并构造逼近它的路由器；在真实检查点与训练中观察到低于 1 的损失与闲置专家共存；给出可操作的均衡判据建议 |

论文明确区分两类结论：理论部分在非原子 token 空间与无限制可测路由器下给出下确界（有限 logits 的 softmax 路由器只能逼近、未必达到）；实验部分在公开检查点与一个 150M 参数因果 MoE 的受控训练中测量 $L_k$、Pearson 相关与闲置专家数。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法的核心缺口在于：Switch 损失的下界 1 被当作定理使用，但其证明依赖近似 $f\approx P$，把损失替换为 $N\lVert P\rVert_2^2$，而后者才在均匀分布处取最小值 1。论文指出，优化 Switch 损失本身可以把 $f$ 与 $P$ 推离，因此这个近似在训练中并不成立。

**前作/既有路线及其局限**

- Switch Transformer 及后续引用（ReMoE、CLIP-MoE 等）：声称均匀路由使 $L_{\rm sw}$ 取最小值 1；论文证明该声明为假，$N\ge3$ 时下确界为 $N/\lfloor(N+1)^2/4\rfloor$。
- 近似 $f\approx P$ 的理论路线（Su and Liu, 2026）：把损失替换为 $N\lVert P\rVert_2^2$ 并联系碰撞熵；论文的受控训练显示 Switch 正则化可使硬-软相关变负，破坏该近似。
- $\phi$-balancing 框架（Chen et al., 2026）：直接平衡平均软分布、避免交叉项；但论文指出软均衡本身不保证硬调度均匀，近乎并列的门可把全部 token 送给同一专家。
- 把 1 视为理想最小值的实践解读（Hu et al., 2025 等）：观察到 $P$ 接近均匀而最少负载专家几乎无 token；论文给出 96 专家时下确界约 0.041，说明接近 1 并非理论极限。

> **缺口一句话**
>
> Switch 损失被当作“均衡度量”使用，但它的真实下确界远低于 1，且逼近下确界的路由恰恰让约一半专家闲置——损失下降与负载均衡可以背道而驰。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改这个环节而不是别的：论文不去改路由器结构或训练目标，而是先把 $L_{\rm sw}$ 的几何彻底算清楚。关键观察是 $L_{\rm sw}-1=N\langle f-u,P-u\rangle$（$u$ 为均匀向量），所以损失低于 1 等价于硬-软负对齐：软质量倾向于落在硬负载更低的专家上。既然 $f_i=0$ 的专家其软质量对损失贡献为零，把软质量从高负载专家移向闲置专家就能降低损失。

> **改动逻辑**
>
> 把“固定硬负载 $f$ 下优化软路由”作为第一步：每个 token 的门向量被限制在 top-1 单元 $C_i$ 内，线性目标 $\langle f,q\rangle$ 的最小值在顶点 $u_S$ 处取得，即把软质量均匀分给获胜专家和一组低负载专家。第二步再对所有硬负载 $f$ 最小化这个包络，得到全局下确界与极值结构。

> **借力点、代价与适用边界**
>
> 借力点是线性规划在单纯形顶点取最小值的几何事实，以及 $L_{\rm sw}$ 对 $f$ 的置换不变性。代价是：下确界只在非原子 token 空间与无限制路由器下可达（有限 logits 只能逼近）；逼近下确界要求获胜专家的 softmax 权重降到约 $2/N$，这可能被预测目标抵抗，因为该权重缩放专家输出。适用边界：理论针对容量截断前的原始 top-1 统计；top-$k$ 与容量后调度有不同的可行几何。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分三层：先在固定硬负载 $f$ 下求软路由的最优值（定理 3.1），再对所有 $f$ 求全局下确界并刻画极值（定理 4.1），最后分析近最优稳定性与路由单元内的梯度方向（第 5 节）。下面按输入到输出展开。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 固定负载问题 | 硬负载 $f\in\Delta_N$，top-1 单元 $C_i$ | $m_i(f)=\min_{S\ni i}\frac{1}{\|S\|}\sum_{j\in S}f_j$，包络 $F_N(f)=\sum_i f_i m_i(f)$ |
| 全局几何 | 所有 $f\in\Delta_N$ | $\inf L_{\rm sw}=N/M_N$（$N\ge3$），极值负载 $v^{(k)}$ |
| 稳定性与梯度 | 近最优 $f$、有限 batch logits | 增量稳定性界；路由单元内梯度方向 |

**操作步骤**

1. **固定硬负载，求每个获胜专家的最小软贡献**：对路由到专家 $i$ 的 token，其门向量 $q$ 满足 $q_i\ge q_j$（即 $q\in C_i$）。$C_i$ 的顶点是 $u_S=|S|^{-1}\mathbf{1}_S$（$i\in S$），线性函数 $\langle f,q\rangle$ 在顶点取最小，因此 $m_i(f)=\min_{S\ni i}\frac{1}{|S|}\sum_{j\in S}f_j$。
2. **对硬负载求全局下确界**：把 $F_N(f)=\sum_i f_i m_i(f)$ 在单纯形上最小化。令 $M_N=\lfloor(N+1)^2/4\rfloor=\max_k k(N-k+1)$，证明 $F_N(f)\ge 1/M_N$，等号在排序后的阶梯向量 $v^{(k)}=(1/k,\ldots,1/k,0,\ldots,0)$（$k(N-k+1)=M_N$）处取得。
3. **构造逼近下确界的路由器**：取 $k$ 个活跃专家与 $N-k$ 个闲置专家，把 token 均分给活跃专家；对路由到 $i$ 的 token，门向量逼近在 $D\cup\{i\}$ 上的均匀分布，同时保持 $i$ 为唯一获胜者。此时 $P_i\to 1/(k(N-k+1))$（活跃），$P_j\to 1/(N-k+1)$（闲置），$L_{\rm sw}\to N/M_N$。
4. **分析路由单元内的梯度与 top-$k$ 扩展**：在固定分配的路由单元内，$\partial L_{\rm sw}/\partial z_{t,i}=\frac{N}{T}p_{t,i}(f_i-\langle f,p_t\rangle)$：零负载专家在每个 token 上都有严格负导数，抬高其 logit 可严格降损而不改分配。对带后选择重归一化的 top-$k$ 路由，同样可构造分配与路由输出都不变而损失下降的情形。

**公式**

```text
$\inf L_{\rm sw}=\frac{N}{\lfloor(N+1)^2/4\rfloor}=\frac{4+o(1)}{N}\quad(N\ge3)$
```

**白话：**白话解释：$N$ 是专家数。下确界不是 1，而是约 $4/N$。例如 $N=64$ 时约为 0.0606，远低于 1。达到它的方式是让约一半专家闲置，把软质量均匀分给获胜专家和所有闲置专家。

> **贯穿例子：$N=3$ 的两 token 构造**
>
> 取两个 token，门向量分别逼近 $(1/2,1/2,0)$ 与 $(1/2,0,1/2)$，专家 2 和 3 分别是唯一获胜者。则硬负载 $f=(0,1/2,1/2)$，软边际 $P\to(1/2,1/4,1/4)$，于是 $L_{\rm sw}=3\langle f,P\rangle\to 3/4$。专家 1 的 $f_1=0$，它的软质量对损失贡献为零；这正是“把软质量移向低负载专家”的机制。$N=3$ 时 $M_3=\lfloor16/4\rfloor=4$，下确界 $3/4$ 与此一致。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：公开检查点评估使用 C4 英文验证集；Qwen 与 DeepSeek 使用相同的 4,096 篇文档、每篇取前 256 个 token（$T=1{,}048{,}576$ 个 token，top-8 为 $8T=8{,}388{,}608$ 个调度位置）。Switch-Base-256 使用 2,300 个 span-corrupted C4 样本（编码器 512 token、解码器 114 token）。top-$k$ 检查点使用 $L_k=N\sum_i f_i^{(k)}P_i$，均匀路由时参考值为 1。受控训练是一个四层、150M 参数、两个 MoE 层（每层 256 专家）的因果语言模型，在 16.8M C4 token 上从零训练，比较 $\alpha\in\{0,0.01,0.03\}$，在 1,048,576 个留出 token 上评估。

*公开 MoE 检查点在留出 C4 上的路由统计（节选，数字来自材料表 1）*

| 检查点 | 层 | $k$ | $L_k$ | Pearson $r$ |
| --- | --- | --- | --- | --- |
| Switch-Base-256 | Encoder 11 | 1 | 0.86936 | $-0.401$ |
| Switch-Base-256 | Decoder 1 | 1 | 0.97347 | $-0.050$ |
| Qwen2-57B-A14B | 11–16 | 8 | 0.96604–0.99761 | $[-0.282,-0.017]$ |
| DeepSeek-V3 | 3 | 8 | 0.97665 | $-0.158$ |
| DeepSeek-V3.1 | 3 | 8 | 0.98082 | $-0.131$ |
| LLM-jp-4-32B-A3B | 0, 2, 20, 22, 30, 31 | 8 | 0.94061–0.99391 | $[-0.744,-0.221]$ |
| Marco-Nano | 0 | 8 | 0.98798 | $-0.059$ |

数字解读：所有列出的层 $L_k$ 都低于 1，且硬-软 Pearson 相关为负。Switch-Base-256 编码器第 11 层 $L_{\rm sw}=0.86936$，专家 37 没有任何硬分配，但平均软质量为 0.00830，是均匀参考值的 2.12 倍。Qwen2-57B-A14B 第 11 层专家 49 零分配而软质量 0.016759，高于均匀值 $1/64=0.015625$。DeepSeek-V3 第 3 层 $L_8=0.97665$、相关 $-0.158$；去掉修正偏置后 $L_8$ 升到 0.98127，说明偏置辅助选择贡献了部分分离但未完全解释。Marco-Nano 第 0 层专家 203 在 8,388,608 个 top-8 分配中一次未中，软质量却是均匀值的 2.14 倍。

受控训练结果：$\alpha=0.01$ 时两个 MoE 层训练中均达到低于 1 的 Switch 损失，结束时第 1 层 0.993、第 3 层 0.984，同时留出 NLL 下降；第 1 层初始化时 256 个专家都有分配，最终检查点在独立评估集上有 3 个专家零分配。第 3 层硬-软相关在 $\alpha=0$ 时超过 0.999（但调度集中在极少数专家），$\alpha=0.01$ 时端点相关 $-0.035$，$\alpha=0.03$ 时达到 $-0.461$。对两个正则化端点做 token 级标签置换对照，10,000 次随机化的相关均为正，均值分别为 0.531 和 0.452。

> **读数字前先看条件**
>
> 这些 $L_k$ 是容量截断前的原始统计；top-$k$ 检查点的 $P$ 是完整 softmax 概率（DeepSeek/Trinity 用无偏 sigmoid 归一化），而硬负载包含修正偏置。层是在初步集上选出的（例如要求 $L_k$ 的 95% bootstrap 上界低于 1），再在独立评估集上测量。受控训练只有 4,096 步、16.8M token、三个种子，且评估用的 $f,P$ 是全集聚合，与训练时的 minibatch 损失不同。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持“公开检查点中损失低于 1 与闲置专家、负硬-软相关共存”以及“受控训练中 Switch 正则化可诱导负硬-软相关”的结论。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **Switch 系数 $\alpha$ 对比（受控训练）** ｜ 状态：已报告
  - 设置：四层 150M 因果 MoE，两个 256 专家 MoE 层，$\alpha\in\{0,0.01,0.03\}$，三个种子，4,096 步，16.8M C4 token
  - 结果：$\alpha=0$ 时第 3 层 $L_{\rm sw}$ 为 120.391–179.930、相关 0.999–1.000、TV 0.988–0.991、零分配专家 235–247；$\alpha=0.01$ 时 $L_{\rm sw}$ 0.882–0.993、相关 $-0.303$ 至 $-0.027$、TV 0.304–0.500；$\alpha=0.03$ 时 $L_{\rm sw}$ 0.842–0.889、相关 $-0.461$ 至 $-0.334$、TV 0.244–0.257、零分配专家 0
  - 判断：Switch 正则化确实改善硬负载均衡（TV 下降、零分配专家减少），但同时把硬-软相关推向负值；损失低于 1 与闲置专家可以共存。
- **token 级标签置换对照** ｜ 状态：已报告
  - 设置：对六个第 3 层端点（$\alpha=0.01,0.03$，三个种子）独立置换每个 token 的概率向量标签，重算 top-1 分配，10,000 次随机化
  - 结果：所有随机化相关均为正，均值 0.399–0.531；观测相关为 $-0.461$ 至 $-0.035$；期望随机化损失 $1+5.9\times10^{-6}$ 至 $1+1.4\times10^{-5}$，而观测 $L_{\rm sw}=0.842$–$0.984$
  - 判断：观测到的负硬-软相关不是概率分布本身的统计假象，而是 Switch 训练诱导的。
- **DeepSeek 修正偏置消融** ｜ 状态：已报告
  - 设置：将 DeepSeek-V3/V3.1 第 3 层路由器的修正偏置置零，在同一输入上重算分组 top-8 分配，软质量计算不变
  - 结果：V3 的 $L_8$ 从 0.97665 升到 0.98127，相关从 $-0.158$ 变为 $-0.128$；V3.1 从 0.98082 升到 0.98536，相关从 $-0.131$ 变为 $-0.101$
  - 判断：偏置辅助选择贡献了部分硬-软分离，但去掉偏置后 $L_8$ 仍低于 1、相关仍为负，分离不能完全由偏置解释。
- **冻结 Pythia 的输出不变干预** ｜ 状态：已报告
  - 设置：EleutherAI/pythia-410m-deduped 冻结，最终 MLP 替换为 8 个专家（4 对），top-2 选择完整一对；按 $z^{(s)}_{t,i}=z_{t,i}-s\Delta_t\mathbf{1}\{i\in A\}$ 降低活跃 logit，$s\in\{0,0.25,0.5,0.75,0.9,0.99\}$，五个随机投影种子
  - 结果：五个种子的 $L_2$ 从 1.1603–1.4138 降到 0.9278–1.0407，降幅 20.04%–26.39%，硬负载 TV 固定（0.5000–0.6152），NLL 变化为零
  - 判断：在 top-$k$ 后选择重归一化下，损失可以严格下降而分配与路由输出完全不变。
- **top-2 半死构造的有限 logits 验证** ｜ 状态：已报告
  - 设置：$N\in\{8,16,32,64\}$，$m=(N+2)/2$，$M=30$，$\varepsilon=10^{-5}$
  - 结果：所有选中对保持不变，损失在极限值 $10^{-4}$ 以内
  - 判断：top-2 下确界上界 $(8+o(1))/N$ 可由有限 logits 路由器逼近。
- **有限 batch 修正与 IID minibatch 期望损失** ｜ 状态：已报告
  - 设置：固定 $T$-token batch 的格点硬负载；以及固定总体路由器在 IID minibatch 上的期望损失
  - 结果：固定 batch 下确界与 $N/M_N$ 的差不超过 $N/(4T^2)$，当 $k^\star$ 整除 $T$ 时相等；IID minibatch 在 $T=1$ 时全局下确界为 1，$T\to\infty$ 时趋于定理 3.1
  - 判断：有限 batch 与 IID 采样会改变下确界，micro-batch 与 global-batch 均衡的差异与此相关。
- **容量截断后调度与 top-$k$ 的完整可行几何** ｜ 状态：材料缺失
  - 设置：论文声明研究容量截断前的原始 top-1 统计，top-$k$ 与容量后调度有不同可行几何
  - 结果：材料只给出 top-2 的构造与上界，未给出一般 top-$k$ 的完整下确界刻画
  - 判断：一般 top-$k$ 的精确全局几何在现有材料中未完整给出。
- **替换损失的设计与训练验证** ｜ 状态：未报告
  - 设置：论文建议替换损失不应奖励零分配专家的软质量，但未提出并训练具体替换损失
  - 结果：材料未报告替换损失的训练实验
  - 判断：替换损失的有效性尚未验证。

分析：消融与对照共同支持一个分层结论。第一层是理论：下确界 $N/M_N$ 由约半数专家闲置的阶梯负载逼近，近最优负载必须接近这一族（命题 4.3 的增量稳定性）。第二层是机制：路由单元内零负载专家在每个 token 上都有严格负梯度，因此损失下降可以只靠软质量重分配实现；top-$k$ 后选择重归一化下甚至路由输出都不变。第三层是实测：公开检查点与受控训练中，低于 1 的损失与闲置专家、负硬-软相关共存；$\alpha$ 对比显示 Switch 正则化确实改善硬负载均衡，但同时诱导负相关。需要强调，论文测量的 top-1 损失仍远高于下确界，逼近下确界要求获胜专家 softmax 权重降到约 $2/N$，这可能被预测目标抵抗。

**论文自述局限**

- 下确界刻画的是辅助损失“允许”什么，而不是语言模型实际会学到哪种路由器；预测损失、共享参数与分配变化都影响训练，它们对可达路由模式的影响仍未解决。
- 理论下界在非原子 token 空间与无限制可测路由器下成立；有限 logits 的 softmax 路由器只能逼近、未必达到，固定有限数据集上硬负载位于格点，需要有限 batch 修正。
- 研究针对容量截断前的原始 top-1 统计；top-$k$ 与容量后调度有不同的可行几何。
- 受控训练规模有限（四层、150M 参数、16.8M token、4,096 步、三个种子），且评估统计是全集聚合，与训练 minibatch 损失不同。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- Switch 损失在均匀路由下取最小值 1 的声明为假；$N\ge3$ 时精确下确界为 $N/\lfloor(N+1)^2/4\rfloor=(4+o(1))/N$，$N=2$ 时为 $7/8$。
- 所有极值硬负载是阶梯向量 $v^{(k)}$：约一半专家闲置，其余均分负载；近最优负载必须接近这一族。
- 存在严格降损方向保持硬分配不变；在 top-$k$ 后选择重归一化下，甚至路由输出也不变。
- 公开检查点（Switch、Qwen、DeepSeek、LLM-jp、Trinity、Marco）与受控训练中观察到低于 1 的损失与闲置专家、负硬-软相关共存；Switch 正则化可诱导负硬-软相关。
- 所有定理在 Lean 4 中形式化验证。

**结论成立的条件**

- 理论下确界针对容量截断前的原始 top-1 统计，在非原子 token 空间与无限制可测路由器下；有限 logits 只能逼近。
- top-$k$ 检查点的 $L_k$ 使用完整 softmax 概率与归一化硬负载；DeepSeek/Trinity 的硬负载包含修正偏置，软质量用无偏分数。
- 公开检查点的层是在初步集上按 $L_k$ 上界低于 1 等条件选出的，再在独立评估集上测量。
- 受控训练结论限于该 150M 模型、16.8M token、4,096 步与三个种子；评估统计为全集聚合。

**仍不确定或未覆盖的部分**

- 下确界只说明损失允许什么，不说明训练中的路由器会到达哪里；预测损失与共享参数对可达路由模式的影响未解决。
- 一般 top-$k$ 的完整全局下确界与极值刻画未在材料中给出（只给出 top-2 构造与上界）。
- 替换损失的具体设计与训练效果未报告；论文只给出“不应奖励零分配专家软质量”的原则。
- 容量截断后调度与容量截断前统计之间的关系未刻画。
- 更大规模、更长训练下负硬-软相关是否持续、是否影响下游性能，材料未覆盖。

> **带走一句话**
>
> Switch 损失低于 1 不是均衡的证据，而是需要检查硬负载的信号；判断均衡应看 $f$ 本身（如 $\operatorname{TV}(f,u)$ 或 MaxVio），替换损失不应奖励零分配专家的软质量。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §6.1 第 1 段 — “On a 1.18M-token evaluation block, encoder layer 11 has $L_{\rm sw}=0.86936$ and a Pearson correlation of $-0.401$ between hard load and soft mass across its 256 experts” 支持：公开检查点 Switch-Base-256 中损失低于 1 且硬-软相关为负。
- **[S2]** §6.1 第 1 段 — “Expert 37 receives no hard assignment but retains mean soft mass $0.00830$ , or $2.12$ times the uniform reference.” 支持：闲置专家保留高于均匀值的软质量，与低于 1 的损失共存。
- **[S3]** §6.3 第 3 段 — “With Switch regularization, the endpoint correlation is $-0.035$ at $\alpha=0.01$ and becomes more negative at $\alpha=0.03$ , reaching $-0.461$” 支持：受控训练中 Switch 正则化可诱导负硬-软相关，且随系数增大更负。
- **[S4]** 摘要 — “We prove the sharp infimum $\inf L_{\rm sw}=\frac{N}{\lfloor(N+1)^{2}/4\rfloor}=\frac{4+o(1)}{N}\quad(N\geq3)$.” 支持：Switch 损失的精确全局下确界不是 1。
- **[S5]** §1 第 2 段 — “We disprove the claim that the Switch loss attains its minimum value of 1 under uniform routing.” 支持：论文的核心否定性主张。
- **[S6]** §4.1 第 1 段 — “For $N=64$ , the sharp value is $64/1056\approx 0.0606$ , versus one for every perfectly balanced hard load.” 支持：下确界远低于 1 的具体数值示例。
- **[S7]** §5 第 1 段 — “In particular, every zero-load expert has a strictly negative derivative on every token.” 支持：路由单元内零负载专家有严格负梯度，损失可仅靠软重分配下降。
- **[S8]** §6.2 第 2 段 — “Its mean soft mass is $0.016759$ , above the uniform value $1/64=0.015625$ .” 支持：Qwen2-57B-A14B 中零分配专家保留高于均匀值的软质量。
- **[S9]** §6.2 第 3 段 — “Removing the correction bias raises $L_{8}$ to $0.98127$ and $0.98536$ , respectively.” 支持：DeepSeek 偏置消融后损失仍低于 1，分离不能完全由偏置解释。
- **[S10]** §6.3 第 4 段 — “All 10,000 randomizations of each endpoint yield positive correlations, with means of $0.531$ and $0.452$ , respectively.” 支持：token 级标签置换对照支持负相关是训练诱导的。
- **[S11]** §6.3 第 2 段 — “At $\alpha=0.01$ , both MoE layers reach Switch losses below one during training, ending at $0.993$ in layer 1 and $0.984$ in layer 3, while held-out C4 NLL decreases.” 支持：受控训练中损失低于 1 与 NLL 下降同时出现。
- **[S12]** §6.3 第 2 段 — “In layer 1, all 256 experts receive assignments at initialization, but three receive none on the independent evaluation set at the final checkpoint.” 支持：受控训练中低于 1 的损失与闲置专家共存。
- **[S13]** §6.2 第 4 段 — “In Marco-Nano layer 0, expert 203 receives none of the 8,388,608 top-8 assignments, yet its mean soft mass is 2.14 times the uniform value.” 支持：Marco-Nano 中零分配专家保留高于均匀值的软质量。
- **[S14]** §8 第 3 段 — “In practice, balance should be judged from the hard loads, for example with the total variation $\operatorname{TV}(f,u)$ or MaxVio (Wang et al., 2024), and a Switch value below one should prompt this check instead of being read as balance.” 支持：论文的实践建议：用硬负载判断均衡。
- **[S15]** §8 第 4 段 — “The sharp infimum tells us what the auxiliary loss permits, not which router a language model will learn.” 支持：论文自述局限：下确界不决定训练实际学到的路由器。
- **[S16]** §6.3 第 5 段 — “Approaching the infimum requires the selected expert’s softmax weight to fall to roughly $2/N$ , which can be resisted by the prediction objective as this weight scales the expert’s output.” 支持：逼近下确界的代价与预测目标的抵抗。
- **[S17]** §5 第 2 段 — “With expert outputs fixed, the routed outputs are therefore unchanged. Yet every other expert’s full-softmax probability decreases, so $L_{k}=N\sum_{i}f_{i}^{(k)}P_{i}$ strictly decreases because $f_{j}^{(k)}=0$.” 支持：top-$k$ 后选择重归一化下损失可下降而路由输出不变。
- **[S18]** §4.3 第 1 段 — “By Eq. (14), increments outside $A^{\star}$ vanish as $\epsilon\to 0$ .” 支持：近最优硬负载必须接近阶梯极值族。
- **[S19]** §2 第 2 段 — “Unless stated otherwise, we study the raw pre-capacity top-1 statistic in the Switch definition; post-capacity dispatch and top- $k$ routing have different feasible geometry.” 支持：理论结论的适用边界：容量截断前 top-1 统计。
- **[S20]** §6.2 第 1 段 — “Qwen2-57B-A14B has 64 routed experts and uses standard full-softmax top-8 routing, with router auxiliary coefficient $0.001$ (Yang et al., 2024).” 支持：Qwen 检查点的路由设定与辅助系数。

**论文自述局限**

- 下确界刻画的是辅助损失“允许”什么，而不是语言模型实际会学到哪种路由器；预测损失、共享参数与分配变化对可达路由模式的影响仍未解决。
- 理论下界在非原子 token 空间与无限制可测路由器下成立；有限 logits 的 softmax 路由器只能逼近、未必达到，固定有限数据集上硬负载位于格点，需要有限 batch 修正。
- 研究针对容量截断前的原始 top-1 统计；top-$k$ 与容量后调度有不同的可行几何。
- 受控训练规模有限（四层、150M 参数、16.8M token、4,096 步、三个种子），且评估统计是全集聚合，与训练 minibatch 损失不同。

**建议后续验证**

- 在更大规模、更长训练与更多种子的 MoE 训练中检验负硬-软相关是否持续，以及它与下游任务性能的关系。
- 设计并训练不奖励零分配专家软质量的替换损失，与 Switch 损失在硬负载均衡（TV、MaxVio）和 NLL 上做对照。
- 对一般 top-$k$ 路由（含容量截断后调度）推导精确下确界与极值结构，验证 top-2 构造的推广。
- 在容量截断开启的实际训练中测量截断前统计与截断后调度之间的差异，检验理论结论的实践相关性。
- 用独立评估集与多种数据分布复核公开检查点中低于 1 的损失与闲置专家共存现象。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
