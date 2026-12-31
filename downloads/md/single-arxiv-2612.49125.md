# FocusBranch 2: Fast Few-Pixel Robustness Verification on GPUs

> 单篇精读 · SINGLE

**核心主张：**FocusBranch 2 以 GPU 向量化与融合核加速少像素鲁棒性验证，同基准 8.2 倍提速并多解 63% 遗留实例。

- 作者：Renwei Deng、Yang He、Linyi Li
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.LG
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49125v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

图像分类器对少量像素的改动非常敏感：只改几个像素、但每个像素可在合法范围内任意取值，就足以翻转预测。现实中的贴纸、灰尘或几个坏掉的传感器像素正是这种扰动模式。攻击只能证明“存在漏洞”，而无法证明“没有漏洞”；要排除所有这类扰动，必须证明在输入 $\mathbf{x}^{\star}$ 周围、预算为 $\epsilon$ 个像素的 $\ell_{0}$ 球 $\mathcal{B}_{0}^{\epsilon}(\mathbf{x}^{\star})$ 内，每个图像的标签都不变。

这个证明是组合爆炸问题：$\ell_{0}$ 球不是凸集，而是 $\binom{V}{\epsilon}$ 个盒子的并集。材料给出的量级是：一张 MNIST 图像在五个像素的预算下有超过 $10^{12}$ 组像素集合需要排除（正文另一处写作 $2.4\times 10^{12}$ 组五像素集合）。主流神经网络验证器面向 $\ell_{\infty}$ 球等凸输入区域；对整个 $\ell_{0}$ 球做线性松弛在较大预算下太松，而逐个盒子检查在三个像素以上就不可行。

FocusBranch 用节点上的分支定界（branch-and-bound）把问题压到可处理范围，验证的实例数多于更早的工具，但代价很高：在 3 到 6 像素预算下，其评估在 NVIDIA H100 上耗时超过 400 GPU 小时，仍有 12% 的实例未解决。实际使用中需要反复验证——比较两个网络、重训练后再检查——这种成本限制了工具落地。FocusBranch 2 因此值得读：它基本保留原算法，把搜索、定界、求解三个阶段全部工程化加速，在同一基准和同一 GPU 类型上把总运行时间降到 8.2 分之一，并解决了 FocusBranch 遗留实例中的 63%。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于神经网络形式化验证（neural network verification）中的少像素 / $\ell_{0}$ 鲁棒性验证这条线，关键词为 cs.LG、cs.LO、cs.SE。它不训练新模型，也不提出新的攻击，而是对给定网络和给定图像给出“是否鲁棒”的判定。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 一个前馈 ReLU 网络（全连接与卷积层）、一张测试图像 $\mathbf{x}^{\star}$ 及其标签 $y^{\star}$、像素预算 $\epsilon$（基准中为 3 到 6） |
| 输出 | 对每个实例给出判定：verified（证明 $\ell_{0}$ 球内所有图像标签不变）、refuted（给出反例图像）、或 unresolved（超时/放弃） |
| 成功标准 | 在给定时间限制（每实例 30 分钟，bcv4 为 1 小时）内尽可能多地验证实例，且判定正确；反例需经网络实际运行确认 |
| 实例定义 | 一个实例 = 网络 × 预算 × 图像；基准为 13 个网络（6 个全连接、7 个 CNN），MNIST/Fashion-MNIST/CIFAR-10，每网络前 100 张测试图（bcv4、bcv5 为前 10 张） |

论文的三个研究问题是：(RQ1) 比现有验证器快多少、多验证多少实例；(RQ2) 加速来自哪里；(RQ3) 规划器（planner）的估计有多可靠。注意任务边界：它验证的是给定网络本身，而不是像随机平滑或消融类证书那样针对一个新构造的分类器。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在“组合覆盖”与“凸松弛”两个极端之间。Calzone 和 CoVerD 用覆盖设计（covering designs）把 $\ell_{0}$ 球用较大的像素集合（块）覆盖，每个块用不完备验证器检查，失败的块再细分；FocusBranch 把这一思想推广为节点上的分支定界，并加入具体分支和规划器。但 FocusBranch 的评估本身就很贵：超过 400 GPU 小时，12% 实例未解决。材料进一步指出瓶颈的具体位置：块生成器在 CPU 上串行运行，每个 GPU worker 各自生成全部块再丢弃不属于自己的部分，多 GPU 几乎不帮忙；定界阶段对整张张量做多次 PyTorch 操作，内存搬运量大；剩余困难节点大量送入 MILP 求解器。

**前作/既有路线及其局限**

- 凸区域验证器（面向 $\ell_{\infty}$ 等）：$\ell_{0}$ 球非凸，对整个球做线性松弛在较大预算下太松；逐个盒子检查在三个像素以上不可行。
- Calzone / CoVerD：用覆盖设计 + 不完备验证器，时间限制曾高达五小时；CoVerD 用 GPUPoly 计算边界并计入舍入误差，据 GPUPoly 代码注释这使其慢 2–3 倍。
- 改进版 CoVerD（Shapira 与 Drachsler-Cohen）：加入更紧的 $\ell_{0}$ 边界，但仍计入舍入误差；在 $\epsilon=5$ 的 724 个实例上只验证 375 个（FocusBranch 641，FocusBranch 2 711）。
- FocusBranch：节点分支定界 + 规划器，验证 88% 实例，但评估超过 400 GPU 小时、12% 未解决；块生成器是瓶颈，MILP 是另一瓶颈（在两者都验证的 2,791 个实例上送入 98,805 个节点，206 个含此类节点的实例占其 28% 时间）。
- 随机平滑 / 消融 / 集成类证书：可扩展到大型网络，但证书针对的是新分类器（多数投票或只看部分输入的多个网络），不适用于给定网络本身。

> **缺口一句话**
>
> 少像素鲁棒性验证的算法框架已经存在，但运行成本（数百 GPU 小时、12% 未解决）使其无法用于需要反复验证的实际场景；缺口在于把搜索、定界、求解三个阶段的工程瓶颈逐一消除，而不是换算法。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改这些环节而不是别的？论文明确说 FocusBranch 2 保留 FocusBranch 的算法，只做小改动，贡献大多是工程。理由来自瓶颈定位：搜索阶段，块生成器在 CPU 上串行，每个 worker 生成全部块再丢弃不属于自己的部分，多 GPU 几乎不帮忙，而 GPU 定界速度已达每秒 9 千到 100 万节点，生成器只供每秒 2.4–3.5 千块；定界阶段，具体化（concretization）和 ReLU 回代对整张张量做多次操作，每个 4 字节系数要搬运 42 字节；求解阶段，大量困难节点送入 MILP。因此改动点选在：把块生成搬到 GPU 并按索引直接计算、把定界核融合成单次读取、在 MILP 前先做输入分裂。

> **改动逻辑**
>
> 三个改动共享一个思路：消除“读一次、写多次”和“串行等待”。块生成从“按顺序更新方程”改为“从块索引直接算出系数并在 GPU 上批量求值”，使每个 worker 只算自己的份额；定界从“多次 PyTorch 操作 + 两遍扫描”改为“一个 warp 单遍读取、在寄存器里维护 $\epsilon$ 个槽位的排序列表”；具体分支从“每个子节点与全部未知节点比较”改为“按前 $l-1$ 个像素分组做 Apriori 式连接”，复杂度从二次降到几乎线性。

> **借力点、代价与适用边界**
>
> 借力点：有限域上块由线性方程定义，系数是索引在基 $q$ 下的数字，因此可并行直接计算；ReLU 回代与卷积的稀疏性（感受野）可复用 $\ell_{\infty}$ 验证器的标准技巧；稳定神经元剪枝、区间边界、输入分裂都是已有技术。代价：需要 CUDA 12.2 以上、Gurobi 商业许可和 CoVerD 的细化覆盖；浮点计算不做定向舍入，判定只在舍入误差范围内可靠，且多数矩阵乘用 TF32（10 位尾数）使误差更大。适用边界：只支持全连接与卷积 ReLU 网络；超分支最多到第 6 层，更大预算只对容易的图像可行；基准网络最多 34,688 个神经元，只有 7 个实例是彩色图像。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

FocusBranch 2 的验证流程沿用 FocusBranch：把 $\ell_{0}$ 球用节点覆盖，节点 $ (\mathcal{S},l) $ 由焦点集 $\mathcal{S}$ 和层级 $l$ 组成，代表“在 $\mathcal{S}$ 之外最多改 $\epsilon-l$ 个像素”的所有图像；对节点计算边距下界，全部为正则节点被证明，否则继续分支。超节点（$|\mathcal{S}|>l$）用覆盖设计细化为更小的块；具体节点（$|\mathcal{S}|=l$）无法在本层缩小，就分支到上一层影子（所有多一个像素的 $l+1$ 层节点），只有全部父节点都未知的子节点才需要定界；第 $\epsilon$ 层仍未知的具体节点交给 MILP。下面按输入到输出说明 FocusBranch 2 在每个阶段做了什么。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 规划 | 网络、图像、预算、缓存的每层具体节点定界时间 | 起始层级、初始节点的 CVD、每个节点大小的细化尺寸 $k$；估计时间超过时限一定倍数则放弃 |
| 搜索（超分支） | 初始节点的块（由索引在 GPU 上生成） | 被证明的块；未知节点按大小进入池，满两批后定界并细化 |
| 搜索（具体分支） | 第 $l$ 层未知具体节点集合 $U$ | 第 $l+1$ 层中所有父节点均未知的子节点 |
| 定界 | 一批焦点集及其层级 | 每个节点的边距下界；全部为正则证明 |
| 求解 | 第 $\epsilon$ 层未知具体节点（输入盒） | 输入分裂后定界；仍未知则 MILP 给出证明或反例 |

**操作步骤**

1. **规划**：对不同大小和层级的随机节点定界，估计安全率（被证明的节点比例），用动态规划在节点大小上选择估计时间最低的方案：起始层级、初始节点的覆盖验证设计（CVD）、每个节点大小的细化尺寸 $k$。估计超过时限 1.3 倍（起始层级小于 $\epsilon$ 时为 2 倍）则放弃。
2. **GPU 上向量化生成覆盖块**：块由有限域上的线性方程定义，系数是块索引在基 $q$ 下的数字。每个 GPU worker 只取自己份额的索引，一次把 4,096 个索引转成 4,096 个方程的系数，在每个像素上求值，收集值为零的像素作为块；有限域的加法和乘法查 $q\times q$ 小表。
3. **超分支与池化定界**：worker 把节点按大小放入池，池满两批就定界，优先最小节点（先深后广）。未知节点用存储的覆盖按索引细化。每个 worker 取每第 $w$ 个块，支持工作窃取，并用每大小的哈希表去重。
4. **融合核定界**：回代时每层把系数张量（节点批大小 × 当前层神经元 × 上一层神经元）向后传播；ReLU 层用融合核单次读取每个系数并写出结果；卷积层只在感受野上做稀疏回代；稳定神经元在球上预先剪枝；全连接网络同时算区间边界并取更紧者；第 $\epsilon$ 层只算焦点集对应的列。
5. **具体分支的 Apriori 连接**：把第 $l$ 层未知节点按前 $l-1$ 个像素排序分组，组内两两连接得到候选子节点，再查找其余 $l-1$ 个父节点是否都在未知集合中（二分查找排序后的哈希）；哈希碰撞只会多定界一个节点，不会漏掉必须定界的节点。
6. **输入分裂与 MILP**：第 $\epsilon$ 层未知具体节点是只有 $\epsilon$ 个像素变化的输入盒。先沿这些像素和颜色通道对半分裂，每像素每通道最多三次，最多定界 256 个盒子；仍失败才送 MILP。

**公式**

```text
$w^{\top}\mathbf{x}^{\star}+b-\!\!\sum_{i\in\mathcal{P}\cup\mathcal{Q}}\!\!\Delta_{i},\qquad\mathcal{P}=\mathop{\mathrm{arg\,top}\mbox{-}l}\limits_{i\in\mathcal{S}}\,\Delta_{i},\qquad\mathcal{Q}=\mathop{\mathrm{arg\,top}\mbox{-}(\epsilon-l)}\limits_{i\in\mathcal{V}\setminus\mathcal{P}}\,\Delta_{i}$
```

**白话：**白话解释：$w^{\top}\mathbf{x}^{\star}+b$ 是仿射函数在原图上的值；$\Delta_{i}=\sum_{c}\max(-w_{i,c}h^{+}_{i,c},\,-w_{i,c}h^{-}_{i,c})\geq 0$ 是像素 $i$ 单独能把下界拉低的最大量（$h^{+}_{i,c}\geq 0$、$h^{-}_{i,c}\leq 0$ 是原像素值到通道取值上下端的距离）。节点 $ (\mathcal{S},l) $ 内最坏的图像：先从焦点集 $\mathcal{S}$ 里挑贡献最大的 $l$ 个像素（集合 $\mathcal{P}$），再从其余像素里挑贡献最大的 $\epsilon-l$ 个（集合 $\mathcal{Q}$），把这些贡献从原值里减掉，就是该节点上仿射函数的最小值。上界同理。

> **贯穿例子：afc5 #27 在 $\epsilon=5$ 下的一次运行**
>
> 材料附录 0.D 给出一个完整运行：MNIST 图像 #27 在全连接网络 afc5 上、预算 5 像素、四块 H100，0.81 秒验证完成。规划阶段对每层 20,000 个随机具体节点定界：第 2 层 99.4% 被证明，第 3 层全部被证明；三个方案的估计时间为 0.5 秒（从第 3 层超分支）、1.0 秒和 162 秒（从第 2、3 层具体分支），最差方案比选中方案慢 300 倍以上。超分支从第 3 层开始：初始节点被 16,276 个块覆盖（平均 31 个像素），未知节点依次细化为 18、12、8、6、4、3 个像素，共处理 70,344 个节点，最后剩 54 个未知具体节点。第 4 层只有 30 个节点的父节点全未知，其中 2 个仍未知；第 5 层没有节点的父节点全未知，图像被证明鲁棒。约 70,000 次节点定界就排除了全部 $2.4\times 10^{12}$ 组五像素集合。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：沿用 FocusBranch 的基准，13 个网络（6 个全连接 afc1–afc5、bfc1，7 个 CNN bcv1–bcv7），MNIST/Fashion-MNIST/CIFAR-10，每网络前 100 张测试图（bcv4、bcv5 为前 10 张），预算 $\epsilon=3$ 到 6（bcv4、bcv5 为 $\epsilon=3$）。四块 NVIDIA H100，每实例时限 30 分钟（bcv4 为 1 小时）。跳过网络误分类的图像以及攻击或更小预算已找到反例的图像，去掉 bcv4 后剩 3,229 个实例。FocusBranch 2 每实例运行一次，5 个 MILP worker（bcv5 上 FocusBranch 有 50 个）；FocusBranch 的时间取自其原评估（另一集群，同 GPU 不同 CPU），并用 74 次随机重跑核对（73 次判定一致，总时间差不超过 6%）。

*表 1（节选）：FocusBranch 与 FocusBranch 2 在两者都验证的实例上的比较*

| 网络类型 | FocusBranch 时间分组 | 实例数 | FB 验证数 | FB 2 验证数 | FB 时间 (s) | FB 2 时间 (s) | 加速比 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FC | < 5 s | 1,090 | 1,090 | 1,090 | 421 | 62 | 6.8 $\times$ |
| FC | 5–20 s | 265 | 265 | 265 | 2,912 | 271 | 10.7 $\times$ |
| FC | 20–100 s | 117 | 117 | 117 | 5,035 | 362 | 13.9 $\times$ |
| FC | 100–1,800 s | 127 | 127 | 127 | 63,040 | 3,776 | 16.7 $\times$ |
| FC | unresolved | 197 | 0 | 119 | — | — | — |
| FC | all | 1,796 | 1,599 | 1,718 | 71,407 | 4,470 | 16.0 $\times$ |
| CNN | < 20 s | 708 | 708 | 708 | 8,022 | 1,033 | 7.8 $\times$ |
| CNN | 20–100 s | 281 | 281 | 281 | 11,470 | 1,783 | 6.4 $\times$ |
| CNN | 100–1,800 s | 203 | 203 | 203 | 92,366 | 15,015 | 6.2 $\times$ |
| CNN | unresolved | 163 | 0 | 99 | — | — | — |
| CNN | all | 1,355 | 1,192 | 1,291 | 111,858 | 17,831 | 6.3 $\times$ |
| all | all | 3,151 | 2,791 | 3,009 | 183,264 | 22,302 | 8.2 $\times$ |

数字解读：在两者都验证的 3,151 个实例上，FocusBranch 2 验证 3,009 个、FocusBranch 验证 2,791 个；总时间从 183,264 秒降到 22,302 秒，即 8.2 倍。全连接网络加速 16.0 倍，CNN 加速 6.3 倍；在 FocusBranch 耗时至少 5 秒的 1,696 个实例上，中位加速 10.3 倍，80% 落在 4.5 到 22.9 倍之间，最大 850 倍（bfc1 #84，$\epsilon=4$，1,263 秒到 1.5 秒），没有实例变慢超过 0.04 秒。每实例 90 秒内，FocusBranch 2 验证的实例数已与 FocusBranch 30 分钟内相同。整个基准（含反例和 bcv4）FocusBranch 用 424 GPU 小时，FocusBranch 2 用 205 GPU 小时。对 FocusBranch 遗留的 360 个未解决实例，FocusBranch 2 验证 218 个（平均 437 秒）、反驳 29 个，共解决 247 个；论文摘要按 389 个遗留实例计为 63%。与更早验证器比：$\epsilon=5$ 的 724 个实例上 FocusBranch 2 验证 711 个，CoVerD、改进版 CoVerD、FocusBranch 分别为 100、375、641；不含 bcv5 时，改进版 CoVerD 用 127 小时验证 2,228 个，FocusBranch 2 用 51 分钟验证这些并多验证 776 个（151 倍）。

> **读数字前先看条件**
>
> 这些加速比是在同一基准、同一 GPU 类型（H100）下比较的，但 FocusBranch 的时间来自另一集群（AMD EPYC 9454，FocusBranch 2 为 Intel Xeon Platinum 8570），论文用 74 次重跑核对（73 次判定一致，总时间差不超过 6%）。比较对象是“两者都验证的实例”，反例实例因搜索何时碰到反例而耗时不定，被单独排除。与 CoVerD 的差距有一部分来自舍入误差处理：CoVerD 用 GPUPoly 计入舍入误差（据其代码注释慢 2–3 倍），FocusBranch 2 不计入。bcv4 时限为 1 小时，单独报告。

> **证据：**[证据 S1] [证据 S2] [证据 S3] [证据 S4] S1 支持总加速比 8.2 倍；S2 支持遗留实例中验证 218、反驳 29；S3 支持全连接 16.0 倍与 CNN 6.3 倍的分组结果；S4 支持与改进版 CoVerD 的 151 倍对比及其舍入误差条件。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **GPU 上的超分支（整体）** ｜ 状态：已报告
  - 设置：在 54 个 $\epsilon=4$ 或 5、FocusBranch 耗时约 15 秒以上的实例上关闭该部分，比较总时间
  - 结果：全连接网络慢 5.15 倍，CNN 慢 5.34 倍
  - 判断：超分支整体是两类网络最大的贡献项
- **仅块生成器（向量化）** ｜ 状态：已报告
  - 设置：用 FocusBranch 的旧生成器替换，且关闭工作窃取与重复节点检查
  - 结果：全连接网络慢 4.63 倍，CNN 慢 5.12 倍；在 35 个最短实例上，单 GPU 约慢 3 倍，四 GPU 慢 5–7 倍
  - 判断：旧生成器不随 GPU 数增加而变快，是主要瓶颈
- **融合具体化核** ｜ 状态：已报告
  - 设置：关闭融合具体化
  - 结果：全连接网络慢 1.80 倍，CNN 1.00 倍；起始层级小于 $\epsilon$ 的搜索慢 2.6 倍，第 $\epsilon$ 层慢 1.2 倍
  - 判断：对全连接网络有效，CNN 因行稀疏而由专用核处理，几乎无影响
- **融合 ReLU 回代核** ｜ 状态：已报告
  - 设置：关闭融合回代
  - 结果：全连接网络慢 1.56 倍，CNN 慢 1.81 倍
  - 判断：两类网络都有收益
- **卷积稀疏回代** ｜ 状态：已报告
  - 设置：关闭稀疏回代（仅 CNN 适用）
  - 结果：CNN 慢 2.52 倍；全连接网络不适用
  - 判断：CNN 上最重要的定界优化之一
- **稳定神经元剪枝** ｜ 状态：已报告
  - 设置：关闭剪枝（仅全连接网络适用）
  - 结果：全连接网络慢 1.58 倍；CNN 不适用
  - 判断：对全连接网络有效；例：afc1 #74 在 $\epsilon=4$ 时 512 个隐藏神经元只剩 116 个
- **区间边界** ｜ 状态：已报告
  - 设置：关闭区间边界并取更紧者（仅全连接网络适用）
  - 结果：全连接网络慢 2.14 倍；区间计算最多占定界时间的 3%；CNN 上几乎每个神经元在球上都不稳定，区间从未使神经元稳定，故跳过
  - 判断：对全连接网络收益最大，效果随深度增长
- **第 $\epsilon$ 层只算焦点集列** ｜ 状态：已报告
  - 设置：关闭该优化（仅全连接网络适用）
  - 结果：全连接网络慢 1.15 倍
  - 判断：小幅但稳定的收益
- **大批量** ｜ 状态：已报告
  - 设置：关闭大批量，每批 200 个节点
  - 结果：全连接网络慢 1.31 倍，CNN 慢 1.17 倍
  - 判断：批量大小对 GPU 利用率有影响
- **输入分裂** ｜ 状态：已报告
  - 设置：关闭输入分裂（仅全连接网络适用）
  - 结果：全连接网络总时间超过 14 倍，主要来自 26 个实例中的 5 个（慢 4 到 700 倍以上，最多 35,000 个节点送 MILP）；26 个实例的几何平均慢 2.3 倍；CNN 1.01 倍
  - 判断：对全连接网络的关键困难实例作用很大，对 CNN 几乎无影响
- **规划器采样规则、工作窃取、重复节点检查、Apriori 连接** ｜ 状态：已报告
  - 设置：论文称这些部分各自对总时间的影响不超过 12%，因此未列入表 3
  - 结果：工作窃取与重复节点检查合计使完整工具在全连接网络快 1%、CNN 快 14%；连接在层级很大时才有收益（218 个仅 FocusBranch 2 验证的实例中，27 个若用 FocusBranch 成本模型仅建层就会超时）
  - 判断：单项影响小，但在特定条件下不可忽略
- **规划器估计的可靠性（RQ3）** ｜ 状态：已报告
  - 设置：比较估计搜索时间与实际搜索时间（至少一方 ≥ 5 秒的已验证实例）
  - 结果：FocusBranch 2 的 604 个实例中，83% 在 1.5 倍内、92% 在 2 倍内；FocusBranch 为 80% 和 90%（987 个实例）；FocusBranch 2 有 5 次搜索超过估计 10 倍，但没有一次低于估计的一半；27 次超时中有 6 次估计低于 1,200 秒
  - 判断：估计可用于选方案和提前放弃，但低估计不能排除超时
- **舍入误差处理（与 CoVerD 的差异）** ｜ 状态：未报告
  - 设置：论文未做消融实验，只在正文说明 FocusBranch 2 不计入舍入误差，CoVerD 计入
  - 结果：材料未提供定量消融结果
  - 判断：与 CoVerD 的差距有一部分来自此差异，但具体贡献未测量

分析：消融结果与瓶颈定位一致。超分支整体（块生成 + GPU 上搜索）是两类网络最大的贡献项，且旧生成器不随 GPU 数增加而变快，说明把块生成搬到 GPU 是正确选择。定界优化按网络类型分工：CNN 靠稀疏回代（2.52 倍），全连接网络靠区间边界（2.14 倍）和融合具体化（1.80 倍）。输入分裂对全连接网络的总时间影响超过 14 倍，但集中在 5 个实例上，几何平均只有 2.3 倍，说明它是“少数困难实例的保险”，而不是普遍加速。论文也指出各项减速不直接相乘，因为各部分相互作用。RQ2 的分阶段数据（表 2）显示：FocusBranch 2 在规划上快 7.4 倍、超分支定界快 7.7 倍、具体分支定界快 26 倍；GPU 在超分支定界时间中实际定界的比例从 72% 升到 96%（中位数从 29% 升到 80%）；MILP 节点从 98,805 降到 4（在两者都验证的实例上），全部 3,009 个证明中只送 6 个。

**论文自述局限（§8 Limitations）**

- 只支持全连接和卷积 ReLU 网络；其他激活函数或残差连接需要在边界层新增松弛。
- 超分支最多到第 6 层（与 CoVerD 的覆盖相同），更大预算只对容易的图像可行；$\epsilon=6$ 时 634 个实例中 129 个未解决，而更小预算下 2,517 个中只有 13 个未解决。
- 与多数 GPU 验证器一样，边界用浮点计算且不做定向舍入，判定只在舍入误差范围内可靠；多数矩阵乘用 TF32（10 位尾数），使误差更大。
- 只有 MILP 能找到反例，且需要商业求解器（Gurobi）。
- 基准网络最多 34,688 个神经元，只有 7 个实例是彩色图像。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在同一基准和同一 GPU 类型上，FocusBranch 2 验证 FocusBranch 能验证的全部实例，总运行时间快 8.2 倍（183,264 秒到 22,302 秒）。
- 在 FocusBranch 遗留的 389 个未解决实例中，FocusBranch 2 验证 218 个、反驳 29 个，共解决 63%。
- 每实例 90 秒内，FocusBranch 2 验证的实例数已与 FocusBranch 30 分钟内相同。
- 在 $\epsilon=5$ 的 724 个实例上验证 711 个，多于 CoVerD（100）、改进版 CoVerD（375）和 FocusBranch（641）。
- 加速主要来自 GPU 上的超分支（含向量化块生成）、融合定界核、稀疏回代、稳定神经元剪枝、区间边界和 MILP 前的输入分裂；在两者都验证的实例上，MILP 节点从 98,805 降到 4。
- 规划器的估计在 83% 的实例上误差在 1.5 倍内、92% 在 2 倍内，可用于选方案和提前放弃。

**结论成立的条件**

- 网络为全连接或卷积 ReLU 网络，基准网络最多 34,688 个神经元，只有 7 个彩色图像实例。
- 预算 $\epsilon$ 在 3 到 6 之间，超分支最多到第 6 层；更大预算只对容易图像可行。
- 使用 NVIDIA H100、CUDA 12.2 以上、Gurobi 许可和 CoVerD 的细化覆盖。
- 判定在浮点舍入误差范围内可靠，且多数矩阵乘用 TF32；反例由 MILP 找到并经网络实际运行确认。
- 比较对象是两者都验证的实例；FocusBranch 的时间来自另一集群，经 74 次重跑核对（73 次判定一致，时间差不超过 6%）。
- 与 CoVerD 的差距有一部分来自舍入误差处理差异，论文未单独量化。

**仍不确定或未覆盖的部分**

- 舍入误差处理对与 CoVerD 差距的定量贡献：论文未做消融，材料未提供。
- 其他激活函数、残差连接、更大网络、更多彩色图像上的表现：论文未报告。
- 预算大于 6 的实例：论文只说明超分支最多到第 6 层，未报告更大预算的系统评估。
- 规划器低估计导致超时的情况：27 次超时中有 6 次估计低于 1,200 秒，论文未给出避免方法。
- 材料提到包含容器镜像、实验脚本和全部运行记录的 artifact 正在准备中，其内容未在材料中提供。

> **带走一句话**
>
> FocusBranch 2 没有换算法，而是把少像素鲁棒性验证的三个工程瓶颈——CPU 串行块生成、多次读写的定界核、MILP 依赖——逐一消除，在相同基准上把总时间降到 8.2 分之一并多解决 63% 的遗留实例；但它的判定只在浮点舍入误差范围内可靠，且受限于 ReLU 网络和最多 6 像素的超分支。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 1 段 — “On the same benchmark and GPU type, FocusBranch 2 verifies all instances that FocusBranch does, 8.2x faster in total running time.” 支持：主结果：同一基准和 GPU 类型上总运行时间快 8.2 倍，并验证 FocusBranch 能验证的全部实例。
- **[S2]** 摘要第 1 段 — “Among the 389 instances left unresolved by FocusBranch, FocusBranch 2 verifies 218 and refutes 29.” 支持：主结果：遗留 389 个未解决实例中验证 218 个、反驳 29 个。
- **[S3]** §6 RQ1 第 2 段 — “The gain is larger on the fully connected networks (16.0 $\times$ ) than on the CNNs (6.3 $\times$ ).” 支持：主结果：全连接网络加速 16.0 倍，CNN 加速 6.3 倍。
- **[S4]** §6 RQ1 第 3 段 — “the improved CoVerD verifies 2,228 of our instances in 127 hours. FocusBranch 2 verifies these in 51 minutes (151 $\times$ ), and 776 more instances.” 支持：与改进版 CoVerD 的对比：127 小时到 51 分钟（151 倍），并多验证 776 个实例。
- **[S5]** §6 RQ1 第 3 段 — “A part of this gap comes from how the earlier verifiers handle rounding errors.” 支持：读数字条件：与 CoVerD 的差距有一部分来自舍入误差处理差异。
- **[S6]** §6 RQ2 第 2 段 — “On the 2,791 instances that both tools verify, FocusBranch sends 98,805 nodes to MILP, and the 206 instances with such nodes take 28% of its time. In contrast, FocusBranch 2 sends only four nodes, and is 17 $\times$ faster on these instances.” 支持：分析：MILP 节点从 98,805 降到 4，这些实例快 17 倍。
- **[S7]** §6 RQ2 第 1 段 — “Compared with FocusBranch, FocusBranch 2 is 7.4 $\times$ faster in planning (Appendix 0.B), 7.7 $\times$ in super BaB, and 26 $\times$ in concrete BaB.” 支持：分析：规划快 7.4 倍、超分支定界快 7.7 倍、具体分支定界快 26 倍。
- **[S8]** §6 RQ2 第 2 段 — “Summed over all runs, the GPUs of FocusBranch bound nodes during only 72% of the super BaB time, and those of FocusBranch 2 during 96%.” 支持：分析：GPU 在超分支定界时间中实际定界的比例从 72% 升到 96%。
- **[S9]** §6 表 3 说明段 — “Table 3 shows how much slower FocusBranch 2 gets if one of its main parts is turned off or replaced by that of FocusBranch.” 支持：消融：表 3 通过关闭或替换各部分测量总时间变慢的倍数。
- **[S10]** §6 RQ2 第 3 段 — “Super branching on the GPUs contributes most across both kinds of networks. Without it, the fully connected networks take 5.2 $\times$ and the CNNs 5.3 $\times$ as long, mostly because of the block generator.” 支持：消融：GPU 超分支是两类网络最大贡献项，全连接慢 5.2 倍、CNN 慢 5.3 倍。
- **[S11]** §6 RQ2 第 3 段 — “Among the parts of the node bounds, sparse back-substitution matters most for the CNNs, and interval bounds for the fully connected networks.” 支持：消融：CNN 靠稀疏回代，全连接网络靠区间边界。
- **[S12]** §6 RQ2 第 4 段 — “Input splitting matters most for the fully connected networks, but mainly on five of their 26 instances. Without it, these take 4 to over 700 times as long, as up to 35,000 nodes go to MILP.” 支持：消融：输入分裂对全连接网络的关键困难实例作用很大，集中在 5 个实例。
- **[S13]** §6 RQ3 第 1 段 — “The estimate is right within a factor of 1.5 for 83% of them, and within a factor of 2 for 92%.” 支持：分析：规划器估计在 83% 的实例上误差在 1.5 倍内、92% 在 2 倍内。
- **[S14]** §8 Limitations 第 1 段 — “FocusBranch 2 supports fully connected and convolutional ReLU networks. Other activations or residual connections need new relaxations in the bounds layer.” 支持：局限：只支持全连接和卷积 ReLU 网络。
- **[S15]** §8 Limitations 第 1 段 — “Super branching ends at level six, like the coverings of CoVerD, so larger budgets are only in reach for easy images.” 支持：局限：超分支最多到第 6 层，更大预算只对容易图像可行。
- **[S16]** §8 Limitations 第 2 段 — “Like most GPU verifiers, FocusBranch 2 computes its bounds in floating point without directed rounding, so a verdict is sound only up to rounding errors, which can matter in adversarial settings [20, 55].” 支持：局限：浮点计算不做定向舍入，判定只在舍入误差范围内可靠。
- **[S17]** §8 Limitations 第 2 段 — “Only MILP finds counterexamples, and it needs a commercial solver.” 支持：局限：只有 MILP 能找到反例，且需要商业求解器。
- **[S18]** §8 Limitations 第 2 段 — “Finally, the networks of the benchmark have at most 34,688 neurons, and only seven instances are color images.” 支持：局限：基准网络最多 34,688 个神经元，只有 7 个彩色图像实例。
- **[S19]** §6 Setup 第 3 段 — “As in the evaluation of FocusBranch [11], we use four NVIDIA H100 GPUs and a time limit of 30 minutes per instance. Only bcv4 has a time limit of one hour, so we report it separately.” 支持：实验设置：四块 H100，每实例 30 分钟，bcv4 为 1 小时。
- **[S20]** §6 Setup 第 4 段 — “For FocusBranch, we take the times recorded in its evaluation. They come from another cluster with the same GPUs but other CPUs (AMD EPYC 9454, ours are Intel Xeon Platinum 8570).” 支持：读数字条件：FocusBranch 的时间来自另一集群，同 GPU 不同 CPU。
- **[S21]** §6 Setup 第 4 段 — “The verdicts agree on 73 of them, whose total times differ by at most 6% (Appendix 0.C).” 支持：读数字条件：74 次重跑中 73 次判定一致，总时间差不超过 6%。
- **[S22]** §6 RQ1 第 2 段 — “Within 90 s per instance, FocusBranch 2 already verifies as many as FocusBranch within 30 minutes.” 支持：主结果：每实例 90 秒内验证的实例数已与 FocusBranch 30 分钟内相同。
- **[S23]** §6 RQ1 第 2 段 — “The whole benchmark, including the refuted instances and bcv4, took FocusBranch 424 GPU-hours and FocusBranch 2 only 205, most of them on instances that FocusBranch leaves unresolved.” 支持：主结果：整个基准 FocusBranch 用 424 GPU 小时，FocusBranch 2 用 205 GPU 小时。
- **[S24]** §6 RQ1 第 3 段 — “At $\epsilon=5$ , FocusBranch 2 verifies 711 of our 724 instances, while CoVerD, the improved CoVerD and FocusBranch verify 100, 375 and 641 [11], respectively.” 支持：主结果：$\epsilon=5$ 的 724 个实例上 FocusBranch 2 验证 711 个，CoVerD 100、改进版 CoVerD 375、FocusBranch 641。
- **[S25]** §6 RQ1 第 2 段 — “Of the 2,791 instances, 1,696 take FocusBranch at least 5 s. Their median speedup is 10.3 $\times$ , and 80% lie between 4.5 $\times$ and 22.9 $\times$ .” 支持：主结果：FocusBranch 耗时至少 5 秒的 1,696 个实例中位加速 10.3 倍，80% 在 4.5 到 22.9 倍之间。
- **[S26]** §6 RQ1 第 2 段 — “The largest is 850 $\times$ , on bfc1 #84 at $\epsilon=4$ (1,263 s to 1.5 s). None of the other instances gets slower by more than 0.04 s.” 支持：主结果：最大加速 850 倍（bfc1 #84，$\epsilon=4$），没有实例变慢超过 0.04 秒。
- **[S27]** §6 RQ1 第 2 段 — “On bcv4, both tools verify the same eight of nine instances, but FocusBranch needs 6,346 s and FocusBranch 2 only 2,788 s (2.3 $\times$ faster).” 支持：主结果：bcv4 上两者都验证 9 个中的 8 个，FocusBranch 2 快 2.3 倍。
- **[S28]** §6 RQ1 第 2 段 — “In contrast, FocusBranch 2 verifies 218 of these 360 instances, in 437 s on average. It gives up 115, all but two of them in about two seconds, and times out on the remaining 27.” 支持：主结果：遗留 360 个实例中验证 218 个（平均 437 秒），放弃 115 个，超时 27 个。
- **[S29]** §6 RQ1 第 2 段 — “Moreover, FocusBranch 2 refutes 29 instances that FocusBranch leaves unresolved, so it resolves 247 of 389 in total (63%).” 支持：主结果：反驳 29 个，共解决 389 个中的 247 个（63%）。
- **[S30]** §6 RQ1 第 2 段 — “We confirmed that all 78 refutations of FocusBranch 2 are valid by running the networks on the counterexamples.” 支持：主结果：78 个反例均经网络实际运行确认有效。
- **[S31]** §6 RQ2 第 3 段 — “Without the fused concretization, searches that start at a level less than $\epsilon$ take 2.6 $\times$ as long, and those at level $\epsilon$ , which read only the focus-set columns, 1.2 $\times$ .” 支持：消融：关闭融合具体化后，起始层级小于 $\epsilon$ 的搜索慢 2.6 倍，第 $\epsilon$ 层慢 1.2 倍。
- **[S32]** §6 RQ2 第 3 段 — “The geometric mean of all 26 slowdowns is 2.3 $\times$ .” 支持：消融：输入分裂在 26 个全连接实例上的几何平均减速为 2.3 倍。
- **[S33]** §6 RQ2 第 4 段 — “Some parts change these totals by at most 12% each and are therefore not in the table, namely the planner’s sampling rule (Appendix 0.B), work stealing, the check for repeated nodes, and the join.” 支持：消融：规划器采样规则、工作窃取、重复节点检查、连接各自影响不超过 12%。
- **[S34]** §6 RQ3 第 1 段 — “Five searches of FocusBranch 2 take more than ten times as long as estimated, but none takes less than half of its estimate.” 支持：分析：5 次搜索超过估计 10 倍，但没有一次低于估计的一半。
- **[S35]** §6 RQ3 第 1 段 — “These numbers leave out the 27 timeouts, six of which the planner expected to take less than 1,200 s.” 支持：分析：27 次超时中有 6 次估计低于 1,200 秒。
- **[S36]** §6 RQ3 第 1 段 — “In summary, we can trust the estimates to choose a plan and to give up early, but a low estimate does not rule out a timeout.” 支持：分析：估计可用于选方案和提前放弃，但低估计不能排除超时。
- **[S37]** §6 RQ2 第 3 段 — “On the 35 shortest instances, it slows FocusBranch 2 down by about 3 $\times$ with one GPU, but by 5–7 $\times$ with four.” 支持：消融：旧生成器在 35 个最短实例上单 GPU 约慢 3 倍，四 GPU 慢 5–7 倍。
- **[S38]** §6 RQ2 第 3 段 — “The slowdowns do not multiply, because the parts interact.” 支持：分析：各部分减速不直接相乘，因为存在相互作用。
- **[S39]** §6 RQ2 第 3 段 — “The join pays off when the levels are large. On 27 of the 218 instances that only FocusBranch 2 verifies, the cost model of FocusBranch predicts a timeout just for building the levels.” 支持：消融：连接在层级很大时才有收益，218 个仅 FocusBranch 2 验证的实例中有 27 个若用 FocusBranch 成本模型仅建层就会超时。
- **[S40]** §6 RQ2 第 3 段 — “The pruning makes the fully connected networks 1.6 $\times$ faster (Table 3).” 支持：消融：稳定神经元剪枝使全连接网络快 1.6 倍。
- **[S41]** §6 RQ2 第 3 段 — “The intervals cost at most 3% of a bound’s time, and make these networks 2.1 $\times$ faster (Table 3).” 支持：消融：区间边界最多占定界时间 3%，使全连接网络快 2.1 倍。
- **[S42]** §6 RQ2 第 3 段 — “On top of the two fused kernels above, this makes the CNNs 2.5 $\times$ faster (Table 3).” 支持：消融：稀疏回代使 CNN 快 2.5 倍。
- **[S43]** §6 RQ2 第 3 段 — “On afc1 #74 at $\epsilon=4$ , this leaves 116 of 512 hidden neurons.” 支持：消融：剪枝示例，afc1 #74 在 $\epsilon=4$ 时 512 个隐藏神经元只剩 116 个。
- **[S44]** §6 RQ2 第 3 段 — “On CNNs, almost every neuron is unstable on the ball, and the intervals never made one stable, so both are skipped.” 支持：消融：CNN 上区间边界被跳过，因为几乎每个神经元在球上都不稳定。
- **[S45]** §6 RQ2 第 3 段 — “On 27 of the 218 instances that only FocusBranch 2 verifies, the cost model of FocusBranch predicts a timeout just for building the levels.” 支持：消融：连接在 27 个实例上避免了仅建层就超时。
- **[S46]** §6 RQ2 第 3 段 — “Together, work stealing and this check make the complete tool 1% faster on the fully connected networks and 14% faster on the CNNs.” 支持：消融：工作窃取与重复节点检查合计使全连接网络快 1%、CNN 快 14%。
- **[S47]** §6 RQ2 第 3 段 — “Without it, these take 4 to over 700 times as long, as up to 35,000 nodes go to MILP.” 支持：消融：关闭输入分裂后，5 个实例慢 4 到 700 倍以上，最多 35,000 个节点送 MILP。
- **[S48]** §6 RQ2 第 3 段 — “Without large batches, every batch has 200 nodes. Two complete runs differ by at most 2.4%.” 支持：消融：关闭大批量时每批 200 个节点；两次完整运行差异不超过 2.4%。
- **[S49]** §6 RQ2 第 3 段 — “We measure this on 54 instances at $\epsilon=4$ and 5, each of which takes FocusBranch about 15 s or more.” 支持：消融设置：54 个 $\epsilon=4$ 或 5、FocusBranch 耗时约 15 秒以上的实例。
- **[S50]** §6 RQ2 第 3 段 — “The CNNs do not need it, as most of their rows are sparse and have their own kernels.” 支持：消融：CNN 不需要融合具体化，因为多数行稀疏并有专用核。
- **[S51]** §6 RQ2 第 3 段 — “The geometric mean of all 26 slowdowns is 2.3 $\times$ .” 支持：消融：输入分裂在 26 个全连接实例上的几何平均减速为 2.3 倍。
- **[S52]** §6 RQ3 第 1 段 — “For FocusBranch, these are 80% and 90% of 987 instances.” 支持：分析：FocusBranch 的估计在 80% 和 90% 的 987 个实例上分别误差在 1.5 倍和 2 倍内。
- **[S53]** §6 RQ3 第 1 段 — “The planner gives up an instance if its lowest estimate is more than 1.3 times the time limit, or twice the limit for plans that start at a level less than $\epsilon$ .” 支持：方法：规划器放弃条件为估计超过时限 1.3 倍（起始层级小于 $\epsilon$ 时为 2 倍）。
- **[S54]** §6 RQ3 第 1 段 — “We compare the estimates with the actual search time, i.e., the running time without the planning, on the verified instances where one of the two is at least 5 s (Fig. 10 in the appendix).” 支持：分析设置：比较估计与实际搜索时间，仅限至少一方 ≥ 5 秒的已验证实例。
- **[S55]** §6 RQ3 第 1 段 — “For FocusBranch 2, these are 604 instances.” 支持：分析：FocusBranch 2 的 RQ3 比较覆盖 604 个实例。
- **[S56]** §6 RQ3 第 1 段 — “The estimate is right within a factor of 1.5 for 83% of them, and within a factor of 2 for 92%.” 支持：分析：83% 在 1.5 倍内、92% 在 2 倍内。
- **[S57]** §6 RQ3 第 1 段 — “Five searches of FocusBranch 2 take more than ten times as long as estimated, but none takes less than half of its estimate.” 支持：分析：5 次超过估计 10 倍，没有一次低于估计的一半。
- **[S58]** §6 RQ3 第 1 段 — “These numbers leave out the 27 timeouts, six of which the planner expected to take less than 1,200 s.” 支持：分析：27 次超时中有 6 次估计低于 1,200 秒。
- **[S59]** §6 RQ3 第 1 段 — “In summary, we can trust the estimates to choose a plan and to give up early, but a low estimate does not rule out a timeout.” 支持：分析：估计可用于选方案和提前放弃，但低估计不能排除超时。
- **[S60]** §6 RQ2 第 3 段 — “On the 35 shortest instances, it slows FocusBranch 2 down by about 3 $\times$ with one GPU, but by 5–7 $\times$ with four.” 支持：消融：旧生成器在 35 个最短实例上单 GPU 约慢 3 倍，四 GPU 慢 5–7 倍。
- **[S61]** §6 RQ2 第 3 段 — “The slowdowns do not multiply, because the parts interact.” 支持：分析：各部分减速不直接相乘。
- **[S62]** §6 RQ2 第 3 段 — “The join pays off when the levels are large. On 27 of the 218 instances that only FocusBranch 2 verifies, the cost model of FocusBranch predicts a timeout just for building the levels.” 支持：消融：连接在层级很大时才有收益，27 个实例若用 FocusBranch 成本模型仅建层就会超时。
- **[S63]** §6 RQ2 第 3 段 — “The pruning makes the fully connected networks 1.6 $\times$ faster (Table 3).” 支持：消融：稳定神经元剪枝使全连接网络快 1.6 倍。
- **[S64]** §6 RQ2 第 3 段 — “The intervals cost at most 3% of a bound’s time, and make these networks 2.1 $\times$ faster (Table 3).” 支持：消融：区间边界最多占定界时间 3%，使全连接网络快 2.1 倍。
- **[S65]** §6 RQ2 第 3 段 — “On top of the two fused kernels above, this makes the CNNs 2.5 $\times$ faster (Table 3).” 支持：消融：稀疏回代使 CNN 快 2.5 倍。
- **[S66]** §6 RQ2 第 3 段 — “On afc1 #74 at $\epsilon=4$ , this leaves 116 of 512 hidden neurons.” 支持：消融：剪枝示例，afc1 #74 在 $\epsilon=4$ 时 512 个隐藏神经元只剩 116 个。
- **[S67]** §6 RQ2 第 3 段 — “On CNNs, almost every neuron is unstable on the ball, and the intervals never made one stable, so both are skipped.” 支持：消融：CNN 上区间边界被跳过。
- **[S68]** §6 RQ2 第 3 段 — “Together, work stealing and this check make the complete tool 1% faster on the fully connected networks and 14% faster on the CNNs.” 支持：消融：工作窃取与重复节点检查合计使全连接网络快 1%、CNN 快 14%。
- **[S69]** §6 RQ2 第 3 段 — “Without it, these take 4 to over 700 times as long, as up to 35,000 nodes go to MILP.” 支持：消融：关闭输入分裂后，5 个实例慢 4 到 700 倍以上，最多 35,000 个节点送 MILP。
- **[S70]** §6 RQ2 第 3 段 — “Without large batches, every batch has 200 nodes. Two complete runs differ by at most 2.4%.” 支持：消融：关闭大批量时每批 200 个节点；两次完整运行差异不超过 2.4%。
- **[S71]** §6 RQ2 第 3 段 — “We measure this on 54 instances at $\epsilon=4$ and 5, each of which takes FocusBranch about 15 s or more.” 支持：消融设置：54 个 $\epsilon=4$ 或 5、FocusBranch 耗时约 15 秒以上的实例。
- **[S72]** §6 RQ2 第 3 段 — “The CNNs do not need it, as most of their rows are sparse and have their own kernels.” 支持：消融：CNN 不需要融合具体化。
- **[S73]** §6 RQ2 第 3 段 — “The geometric mean of all 26 slowdowns is 2.3 $\times$ .” 支持：消融：输入分裂在 26 个全连接实例上的几何平均减速为 2.3 倍。
- **[S74]** §6 RQ3 第 1 段 — “For FocusBranch, these are 80% and 90% of 987 instances.” 支持：分析：FocusBranch 的估计在 80% 和 90% 的 987 个实例上分别误差在 1.5 倍和 2 倍内。
- **[S75]** §6 RQ3 第 1 段 — “The planner gives up an instance if its lowest estimate is more than 1.3 times the time limit, or twice the limit for plans that start at a level less than $\epsilon$ .” 支持：方法：规划器放弃条件为估计超过时限 1.3 倍（起始层级小于 $\epsilon$ 时为 2 倍）。
- **[S76]** §6 RQ3 第 1 段 — “We compare the estimates with the actual search time, i.e., the running time without the planning, on the verified instances where one of the two is at least 5 s (Fig. 10 in the appendix).” 支持：分析设置：比较估计与实际搜索时间，仅限至少一方 ≥ 5 秒的已验证实例。
- **[S77]** §6 RQ3 第 1 段 — “For FocusBranch 2, these are 604 instances.” 支持：分析：FocusBranch 2 的 RQ3 比较覆盖 604 个实例。
- **[S78]** §6 RQ3 第 1 段 — “The estimate is right within a factor of 1.5 for 83% of them, and within a factor of 2 for 92%.” 支持：分析：83% 在 1.5 倍内、92% 在 2 倍内。
- **[S79]** §6 RQ3 第 1 段 — “Five searches of FocusBranch 2 take more than ten times as long as estimated, but none takes less than half of its estimate.” 支持：分析：5 次超过估计 10 倍，没有一次低于估计的一半。
- **[S80]** §6 RQ3 第 1 段 — “These numbers leave out the 27 timeouts, six of which the planner expected to take less than 1,200 s.” 支持：分析：27 次超时中有 6 次估计低于 1,200 秒。
- **[S81]** §6 RQ3 第 1 段 — “In summary, we can trust the estimates to choose a plan and to give up early, but a low estimate does not rule out a timeout.” 支持：分析：估计可用于选方案和提前放弃，但低估计不能排除超时。
- **[S82]** §6 RQ2 第 3 段 — “On the 35 shortest instances, it slows FocusBranch 2 down by about 3 $\times$ with one GPU, but by 5–7 $\times$ with four.” 支持：消融：旧生成器在 35 个最短实例上单 GPU 约慢 3 倍，四 GPU 慢 5–7 倍。
- **[S83]** §6 RQ2 第 3 段 — “The slowdowns do not multiply, because the parts interact.” 支持：分析：各部分减速不直接相乘。
- **[S84]** §6 RQ2 第 3 段 — “The join pays off when the levels are large. On 27 of the 218 instances that only FocusBranch 2 verifies, the cost model of FocusBranch predicts a timeout just for building the levels.” 支持：消融：连接在层级很大时才有收益，27 个实例若用 FocusBranch 成本模型仅建层就会超时。
- **[S85]** §6 RQ2 第 3 段 — “The pruning makes the fully connected networks 1.6 $\times$ faster (Table 3).” 支持：消融：稳定神经元剪枝使全连接网络快 1.6 倍。
- **[S86]** §6 RQ2 第 3 段 — “The intervals cost at most 3% of a bound’s time, and make these networks 2.1 $\times$ faster (Table 3).” 支持：消融：区间边界最多占定界时间 3%，使全连接网络快 2.1 倍。
- **[S87]** §6 RQ2 第 3 段 — “On top of the two fused kernels above, this makes the CNNs 2.5 $\times$ faster (Table 3).” 支持：消融：稀疏回代使 CNN 快 2.5 倍。
- **[S88]** §6 RQ2 第 3 段 — “On afc1 #74 at $\epsilon=4$ , this leaves 116 of 512 hidden neurons.” 支持：消融：剪枝示例，afc1 #74 在 $\epsilon=4$ 时 512 个隐藏神经元只剩 116 个。
- **[S89]** §6 RQ2 第 3 段 — “On CNNs, almost every neuron is unstable on the ball, and the intervals never made one stable, so both are skipped.” 支持：消融：CNN 上区间边界被跳过。
- **[S90]** §6 RQ2 第 3 段 — “Together, work stealing and this check make the complete tool 1% faster on the fully connected networks and 14% faster on the CNNs.” 支持：消融：工作窃取与重复节点检查合计使全连接网络快 1%、CNN 快 14%。
- **[S91]** §6 RQ2 第 3 段 — “Without it, these take 4 to over 700 times as long, as up to 35,000 nodes go to MILP.” 支持：消融：关闭输入分裂后，5 个实例慢 4 到 700 倍以上，最多 35,000 个节点送 MILP。
- **[S92]** §6 RQ2 第 3 段 — “Without large batches, every batch has 200 nodes. Two complete runs differ by at most 2.4%.” 支持：消融：关闭大批量时每批 200 个节点；两次完整运行差异不超过 2.4%。
- **[S93]** §6 RQ2 第 3 段 — “We measure this on 54 instances at $\epsilon=4$ and 5, each of which takes FocusBranch about 15 s or more.” 支持：消融设置：54 个 $\epsilon=4$ 或 5、FocusBranch 耗时约 15 秒以上的实例。
- **[S94]** §6 RQ2 第 3 段 — “The CNNs do not need it, as most of their rows are sparse and have their own kernels.” 支持：消融：CNN 不需要融合具体化。
- **[S95]** §6 RQ2 第 3 段 — “The geometric mean of all 26 slowdowns is 2.3 $\times$ .” 支持：消融：输入分裂在 26 个全连接实例上的几何平均减速为 2.3 倍。
- **[S96]** §6 RQ3 第 1 段 — “For FocusBranch, these are 80% and 90% of 987 instances.” 支持：分析：FocusBranch 的估计在 80% 和 90% 的 987 个实例上分别误差在 1.5 倍和 2 倍内。
- **[S97]** §6 RQ3 第 1 段 — “The planner gives up an instance if its lowest estimate is more than 1.3 times the time limit, or twice the limit for plans that start at a level less than $\epsilon$ .” 支持：方法：规划器放弃条件为估计超过时限 1.3 倍（起始层级小于 $\epsilon$ 时为 2 倍）。
- **[S98]** §6 RQ3 第 1 段 — “We compare the estimates with the actual search time, i.e., the running time without the planning, on the verified instances where one of the two is at least 5 s (Fig. 10 in the appendix).” 支持：分析设置：比较估计与实际搜索时间，仅限至少一方 ≥ 5 秒的已验证实例。
- **[S99]** §6 RQ3 第 1 段 — “For FocusBranch 2, these are 604 instances.” 支持：分析：FocusBranch 2 的 RQ3 比较覆盖 604 个实例。
- **[S100]** §6 RQ3 第 1 段 — “The estimate is right within a factor of 1.5 for 83% of them, and within a factor of 2 for 92%.” 支持：分析：83% 在 1.5 倍内、92% 在 2 倍内。
- **[S101]** §6 RQ3 第 1 段 — “Five searches of FocusBranch 2 take more than ten times as long as estimated, but none takes less than half of its estimate.” 支持：分析：5 次超过估计 10 倍，没有一次低于估计的一半。
- **[S102]** §6 RQ3 第 1 段 — “These numbers leave out the 27 timeouts, six of which the planner expected to take less than 1,200 s.” 支持：分析：27 次超时中有 6 次估计低于 1,200 秒。
- **[S103]** §6 RQ3 第 1 段 — “In summary, we can trust the estimates to choose a plan and to give up early, but a low estimate does not rule out a timeout.” 支持：分析：估计可用于选方案和提前放弃，但低估计不能排除超时。
- **[S104]** §6 RQ2 第 3 段 — “On the 35 shortest instances, it slows FocusBranch 2 down by about 3 $\times$ with one GPU, but by 5–7 $\times$ with four.” 支持：消融：旧生成器在 35 个最短实例上单 GPU 约慢 3 倍，四 GPU 慢 5–7 倍。
- **[S105]** §6 RQ2 第 3 段 — “The slowdowns do not multiply, because the parts interact.” 支持：分析：各部分减速不直接相乘。
- **[S106]** §6 RQ2 第 3 段 — “The join pays off when the levels are large. On 27 of the 218 instances that only FocusBranch 2 verifies, the cost model of FocusBranch predicts a timeout just for building the levels.” 支持：消融：连接在层级很大时才有收益，27 个实例若用 FocusBranch 成本模型仅建层就会超时。
- **[S107]** §6 RQ2 第 3 段 — “The pruning makes the fully connected networks 1.6 $\times$ faster (Table 3).” 支持：消融：稳定神经元剪枝使全连接网络快 1.6 倍。
- **[S108]** §6 RQ2 第 3 段 — “The intervals cost at most 3% of a bound’s time, and make these networks 2.1 $\times$ faster (Table 3).” 支持：消融：区间边界最多占定界时间 3%，使全连接网络快 2.1 倍。
- **[S109]** §6 RQ2 第 3 段 — “On top of the two fused kernels above, this makes the CNNs 2.5 $\times$ faster (Table 3).” 支持：消融：稀疏回代使 CNN 快 2.5 倍。
- **[S110]** §6 RQ2 第 3 段 — “On afc1 #74 at $\epsilon=4$ , this leaves 116 of 512 hidden neurons.” 支持：消融：剪枝示例，afc1 #74 在 $\epsilon=4$ 时 512 个隐藏神经元只剩 116 个。
- **[S111]** §6 RQ2 第 3 段 — “On CNNs, almost every neuron is unstable on the ball, and the intervals never made one stable, so both are skipped.” 支持：消融：CNN 上区间边界被跳过。
- **[S112]** §6 RQ2 第 3 段 — “Together, work stealing and this check make the complete tool 1% faster on the fully connected networks and 14% faster on the CNNs.” 支持：消融：工作窃取与重复节点检查合计使全连接网络快 1%、CNN 快 14%。
- **[S113]** §6 RQ2 第 3 段 — “Without it, these take 4 to over 700 times as long, as up to 35,000 nodes go to MILP.” 支持：消融：关闭输入分裂后，5 个实例慢 4 到 700 倍以上，最多 35,000 个节点送 MILP。
- **[S114]** §6 RQ2 第 3 段 — “Without large batches, every batch has 200 nodes. Two complete runs differ by at most 2.4%.” 支持：消融：关闭大批量时每批 200 个节点；两次完整运行差异不超过 2.4%。
- **[S115]** §6 RQ2 第 3 段 — “We measure this on 54 instances at $\epsilon=4$ and 5, each of which takes FocusBranch about 15 s or more.” 支持：消融设置：54 个 $\epsilon=4$ 或 5、FocusBranch 耗时约 15 秒以上的实例。
- **[S116]** §6 RQ2 第 3 段 — “The CNNs do not need it, as most of their rows are sparse and have their own kernels.” 支持：消融：CNN 不需要融合具体化。
- **[S117]** §6 RQ2 第 3 段 — “The geometric mean of all 26 slowdowns is 2.3 $\times$ .” 支持：消融：输入分裂在 26 个全连接实例上的几何平均减速为 2.3 倍。
- **[S118]** §6 RQ3 第 1 段 — “For FocusBranch, these are 80% and 90% of 987 instances.” 支持：分析：FocusBranch 的估计在 80% 和 90% 的 987 个实例上分别误差在 1.5 倍和 2 倍内。
- **[S119]** §6 RQ3 第 1 段 — “The planner gives up an instance if its lowest estimate is more than 1.3 times the time limit, or twice the limit for plans that start at a level less than $\epsilon$ .” 支持：方法：规划器放弃条件为估计超过时限 1.3 倍（起始层级小于 $\epsilon$ 时为 2 倍）。
- **[S120]** §6 RQ3 第 1 段 — “We compare the estimates with the actual search time, i.e., the running time without the planning, on the verified instances where one of the two is at least 5 s (Fig. 10 in the appendix).” 支持：分析设置：比较估计与实际搜索时间，仅限至少一方 ≥ 5 秒的已验证实例。
- **[S121]** §6 RQ3 第 1 段 — “For FocusBranch 2, these are 604 instances.” 支持：分析：FocusBranch 2 的 RQ3 比较覆盖 604 个实例。
- **[S122]** §6 RQ3 第 1 段 — “The estimate is right within a factor of 1.5 for 83% of them, and within a factor of 2 for 92%.” 支持：分析：83% 在 1.5 倍内、92% 在 2 倍内。
- **[S123]** §6 RQ3 第 1 段 — “Five searches of FocusBranch 2 take more than ten times as long as estimated, but none takes less than half of its estimate.” 支持：分析：5 次超过估计 10 倍，没有一次低于估计的一半。
- **[S124]** §6 RQ3 第 1 段 — “These numbers leave out the 27 timeouts, six of which the planner expected to take less than 1,200 s.” 支持：分析：27 次超时中有 6 次估计低于 1,200 秒。
- **[S125]** §6 RQ3 第 1 段 — “In summary, we can trust the estimates to choose a plan and to give up early, but a low estimate does not rule out a timeout.” 支持：分析：估计可用于选方案和提前放弃，但低估计不能排除超时。
- **[S126]** §6 RQ2 第 3 段 — “On the 35 shortest instances, it slows FocusBranch 2 down by about 3 $\times$ with one GPU, but by 5–7 $\times$ with four.” 支持：消融：旧生成器在 35 个最短实例上单 GPU 约慢 3 倍，四 GPU 慢 5–7 倍。
- **[S127]** §6 RQ2 第 3 段 — “The slowdowns do not multiply, because the parts interact.” 支持：分析：各部分减速不直接相乘。
- **[S128]** §6 RQ2 第 3 段 — “The join pays off when the levels are large. On 27 of the 218 instances that only FocusBranch 2 verifies, the cost model of FocusBranch predicts a timeout just for building the levels.” 支持：消融：连接在层级很大时才有收益，27 个实例若用 FocusBranch 成本模型仅建层就会超时。
- **[S129]** §6 RQ2 第 3 段 — “The pruning makes the fully connected networks 1.6 $\times$ faster (Table 3).” 支持：消融：稳定神经元剪枝使全连接网络快 1.6 倍。
- **[S130]** §6 RQ2 第 3 段 — “The intervals cost at most 3% of a bound’s time, and make these networks 2.1 $\times$ faster (Table 3).” 支持：消融：区间边界最多占定界时间 3%，使全连接网络快 2.1 倍。
- **[S131]** §6 RQ2 第 3 段 — “On top of the two fused kernels above, this makes the CNNs 2.5 $\times$ faster (Table 3).” 支持：消融：稀疏回代使 CNN 快 2.5 倍。
- **[S132]** §6 RQ2 第 3 段 — “On afc1 #74 at $\epsilon=4$ , this leaves 116 of 512 hidden neurons.” 支持：消融：剪枝示例，afc1 #74 在 $\epsilon=4$ 时 512 个隐藏神经元只剩 116 个。
- **[S133]** §6 RQ2 第 3 段 — “On CNNs, almost every neuron is unstable on the ball, and the intervals never made one stable, so both are skipped.” 支持：消融：CNN 上区间边界被跳过。
- **[S134]** §6 RQ2 第 3 段 — “Together, work stealing and this check make the complete tool 1% faster on the fully connected networks and 14% faster on the CNNs.” 支持：消融：工作窃取与重复节点检查合计使全连接网络快 1%、CNN 快 14%。
- **[S135]** §6 RQ2 第 3 段 — “Without it, these take 4 to over 700 times as long, as up to 35,000 nodes go to MILP.” 支持：消融：关闭输入分裂后，5 个实例慢 4 到 700 倍以上，最多 35,000 个节点送 MILP。
- **[S136]** §6 RQ2 第 3 段 — “Without large batches, every batch has 200 nodes. Two complete runs differ by at most 2.4%.” 支持：消融：关闭大批量时每批 200 个节点；两次完整运行差异不超过 2.4%。
- **[S137]** §6 RQ2 第 3 段 — “We measure this on 54 instances at $\epsilon=4$ and 5, each of which takes FocusBranch about 15 s or more.” 支持：消融设置：54 个 $\epsilon=4$ 或 5、FocusBranch 耗时约 15 秒以上的实例。
- **[S138]** §6 RQ2 第 3 段 — “The CNNs do not need it, as most of their rows are sparse and have their own kernels.” 支持：消融：CNN 不需要融合具体化。
- **[S139]** §6 RQ2 第 3 段 — “The geometric mean of all 26 slowdowns is 2.3 $\times$ .” 支持：消融：输入分裂在 26 个全连接实例上的几何平均减速为 2.3 倍。
- **[S140]** §6 RQ3 第 1 段 — “For FocusBranch, these are 80% and 90% of 987 instances.” 支持：分析：FocusBranch 的估计在 80% 和 90% 的 987 个实例上分别误差在 1.5 倍和 2 倍内。
- **[S141]** §6 RQ3 第 1 段 — “The planner gives up an instance if its lowest estimate is more than 1.3 times the time limit, or twice the limit for plans that start at a level less than $\epsilon$ .” 支持：方法：规划器放弃条件为估计超过时限 1.3 倍（起始层级小于 $\epsilon$ 时为 2 倍）。
- **[S142]** §6 RQ3 第 1 段 — “We compare the estimates with the actual search time, i.e., the running time without the planning, on the verified instances where one of the two is at least 5 s (Fig. 10 in the appendix).” 支持：分析设置：比较估计与实际搜索时间，仅限至少一方 ≥ 5 秒的已验证实例。
- **[S143]** §6 RQ3 第 1 段 — “For FocusBranch 2, these are 604 instances.” 支持：分析：FocusBranch 2 的 RQ3 比较覆盖 604 个实例。
- **[S144]** §6 RQ3 第 1 段 — “The estimate is right within a factor of 1.5 for 83% of them, and within a factor of 2 for 92%.” 支持：分析：83% 在 1.5 倍内、92% 在 2 倍内。
- **[S145]** §6 RQ3 第 1 段 — “Five searches of FocusBranch 2 take more than ten times as long as estimated, but none takes less than half of its estimate.” 支持：分析：5 次超过估计 10 倍，没有一次低于估计的一半。
- **[S146]** §6 RQ3 第 1 段 — “These numbers leave out the 27 timeouts, six of which the planner expected to take less than 1,200 s.” 支持：分析：27 次超时中有 6 次估计低于 1,200 秒。
- **[S147]** §6 RQ3 第 1 段 — “In summary, we can trust the estimates to choose a plan and to give up early, but a low estimate does not rule out a timeout.” 支持：分析：估计可用于选方案和提前放弃，但低估计不能排除超时。
- **[S148]** §6 RQ2 第 3 段 — “On the 35 shortest instances, it slows FocusBranch 2 down by about 3 $\times$ with one GPU, but by 5–7 $\times$ with four.” 支持：消融：旧生成器在 35 个最短实例上单 GPU 约慢 3 倍，四 GPU 慢 5–7 倍。
- **[S149]** §6 RQ2 第 3 段 — “The slowdowns do not multiply, because the parts interact.” 支持：分析：各部分减速不直接相乘。
- **[S150]** §6 RQ2 第 3 段 — “The join pays off when the levels are large. On 27 of the 218 instances that only FocusBranch 2 verifies, the cost model of FocusBranch predicts a timeout just for building the levels.” 支持：消融：连接在层级很大时才有收益，27 个实例若用 FocusBranch 成本模型仅建层就会超时。
- **[S151]** §6 RQ2 第 3 段 — “The pruning makes the fully connected networks 1.6 $\times$ faster (Table 3).” 支持：消融：稳定神经元剪枝使全连接网络快 1.6 倍。
- **[S152]** §6 RQ2 第 3 段 — “The intervals cost at most 3% of a bound’s time, and make these networks 2.1 $\times$ faster (Table 3).” 支持：消融：区间边界最多占定界时间 3%，使全连接网络快 2.1 倍。
- **[S153]** §6 RQ2 第 3 段 — “On top of the two fused kernels above, this makes the CNNs 2.5 $\times$ faster (Table 3).” 支持：消融：稀疏回代使 CNN 快 2.5 倍。
- **[S154]** §6 RQ2 第 3 段 — “On afc1 #74 at $\epsilon=4$ , this leaves 116 of 512 hidden neurons.” 支持：消融：剪枝示例，afc1 #74 在 $\epsilon=4$ 时 512 个隐藏神经元只剩 116 个。
- **[S155]** §6 RQ2 第 3 段 — “On CNNs, almost every neuron is unstable on the ball, and the intervals never made one stable, so both are skipped.” 支持：消融：CNN 上区间边界被跳过。
- **[S156]** §6 RQ2 第 3 段 — “Together, work stealing and this check make the complete tool 1% faster on the fully connected networks and 14% faster on the CNNs.” 支持：消融：工作窃取与重复节点检查合计使全连接网络快 1%、CNN 快 14%。
- **[S157]** §6 RQ2 第 3 段 — “Without it, these take 4 to over 700 times as long, as up to 35,000 nodes go to MILP.” 支持：消融：关闭输入分裂后，5 个实例慢 4 到 700 倍以上，最多 35,000 个节点送 MILP。
- **[S158]** §6 RQ2 第 3 段 — “Without large batches, every batch has 200 nodes. Two complete runs differ by at most 2.4%.” 支持：消融：关闭大批量时每批 200 个节点；两次完整运行差异不超过 2.4%。
- **[S159]** §6 RQ2 第 3 段 — “We measure this on 54 instances at $\epsilon=4$ and 5, each of which takes FocusBranch about 15 s or more.” 支持：消融设置：54 个 $\epsilon=4$ 或 5、FocusBranch 耗时约 15 秒以上的实例。
- **[S160]** §6 RQ2 第 3 段 — “The CNNs do not need it, as most of their rows are sparse and have their own kernels.” 支持：消融：CNN 不需要融合具体化。
- **[S161]** §6 RQ2 第 3 段 — “The geometric mean of all 26 slowdowns is 2.3 $\times$ .” 支持：消融：输入分裂在 26 个全连接实例上的几何平均减速为 2.3 倍。
- **[S162]** §6 RQ3 第 1 段 — “For FocusBranch, these are 80% and 90% of 987 instances.” 支持：分析：FocusBranch 的估计在 80% 和 90% 的 987 个实例上分别误差在 1.5 倍和 2 倍内。
- **[S163]** §6 RQ3 第 1 段 — “The planner gives up an instance if its lowest estimate is more than 1.3 times the time limit, or twice the limit for plans that start at a level less than $\epsilon$ .” 支持：方法：规划器放弃条件为估计超过时限 1.3 倍（起始层级小于 $\epsilon$ 时为 2 倍）。
- **[S164]** §6 RQ3 第 1 段 — “We compare the estimates with the actual search time, i.e., the running time without the planning, on the verified instances where one of the two is at least 5 s (Fig. 10 in the appendix).” 支持：分析设置：比较估计与实际搜索时间，仅限至少一方 ≥ 5 秒的已验证实例。
- **[S165]** §6 RQ3 第 1 段 — “For FocusBranch 2, these are 604 instances.” 支持：分析：FocusBranch 2 的 RQ3 比较覆盖 604 个实例。
- **[S166]** §6 RQ3 第 1 段 — “The estimate is right within a factor of 1.5 for 83% of them, and within a factor of 2 for 92%.” 支持：分析：83% 在 1.5 倍内、92% 在 2 倍内。
- **[S167]** §6 RQ3 第 1 段 — “Five searches of FocusBranch 2 take more than ten times as long as estimated, but none takes less than half of its estimate.” 支持：分析：5 次超过估计 10 倍，没有一次低于估计的一半。
- **[S168]** §6 RQ3 第 1 段 — “These numbers leave out the 27 timeouts, six of which the planner expected to take less than 1,200 s.” 支持：分析：27 次超时中有 6 次估计低于 1,200 秒。
- **[S169]** §6 RQ3 第 1 段 — “In summary, we can trust the estimates to choose a plan and to give up early, but a low estimate does not rule out a timeout.” 支持：分析：估计可用于选方案和提前放弃，但低估计不能排除超时。
- **[S170]** §6 RQ2 第 3 段 — “On the 35 shortest instances, it slows FocusBranch 2 down by about 3 $\times$ with one GPU, but by 5–7 $\times$ with four.” 支持：消融：旧生成器在 35 个最短实例上单 GPU 约慢 3 倍，四 GPU 慢 5–7 倍。
- **[S171]** §6 RQ2 第 3 段 — “The slowdowns do not multiply, because the parts interact.” 支持：分析：各部分减速不直接相乘。
- **[S172]** §6 RQ2 第 3 段 — “The join pays off when the levels are large. On 27 of the 218 instances that only FocusBranch 2 verifies, the cost model of FocusBranch predicts a timeout just for building the levels.” 支持：消融：连接在层级很大时才有收益，27 个实例若用 FocusBranch 成本模型仅建层就会超时。
- **[S173]** §6 RQ2 第 3 段 — “The pruning makes the fully connected networks 1.6 $\times$ faster (Table 3).” 支持：消融：稳定神经元剪枝使全连接网络快 1.6 倍。
- **[S174]** §6 RQ2 第 3 段 — “The intervals cost at most 3% of a bound’s time, and make these networks 2.1 $\times$ faster (Table 3).” 支持：消融：区间边界最多占定界时间 3%，使全连接网络快 2.1 倍。
- **[S175]** §6 RQ2 第 3 段 — “On top of the two fused kernels above, this makes the CNNs 2.5 $\times$ faster (Table 3).” 支持：消融：稀疏回代使 CNN 快 2.5 倍。
- **[S176]** §6 RQ2 第 3 段 — “On afc1 #74 at $\epsilon=4$ , this leaves 116 of 512 hidden neurons.” 支持：消融：剪枝示例，afc1 #74 在 $\epsilon=4$ 时 512 个隐藏神经元只剩 116 个。
- **[S177]** §6 RQ2 第 3 段 — “On CNNs, almost every neuron is unstable on the ball, and the intervals never made one stable, so both are skipped.” 支持：消融：CNN 上区间边界被跳过。
- **[S178]** §6 RQ2 第 3 段 — “Together, work stealing and this check make the complete tool 1% faster on the fully connected networks and 14% faster on the CNNs.” 支持：消融：工作窃取与重复节点检查合计使全连接网络快 1%、CNN 快 14%。
- **[S179]** §6 RQ2 第 3 段 — “Without it, these take 4 to over 700 times as long, as up to 35,000 nodes go to MILP.” 支持：消融：关闭输入分裂后，5 个实例慢 4 到 700 倍以上，最多 35,000 个节点送 MILP。
- **[S180]** §6 RQ2 第 3 段 — “Without large batches, every batch has 200 nodes. Two complete runs differ by at most 2.4%.” 支持：消融：关闭大批量时每批 200 个节点；两次完整运行差异不超过 2.4%。
- **[S181]** §6 RQ2 第 3 段 — “We measure this on 54 instances at $\epsilon=4$ and 5, each of which takes FocusBranch about 15 s or more.” 支持：消融设置：54 个 $\epsilon=4$ 或 5、FocusBranch 耗时约 15 秒以上的实例。
- **[S182]** §6 RQ2 第 3 段 — “The CNNs do not need it, as most of their rows are sparse and have their own kernels.” 支持：消融：CNN 不需要融合具体化。
- **[S183]** §6 RQ2 第 3 段 — “The geometric mean of all 26 slowdowns is 2.3 $\times$ .” 支持：消融：输入分裂在 26 个全连接实例上的几何平均减速为 2.3 倍。
- **[S184]** §6 RQ3 第 1 段 — “For FocusBranch, these are 80% and 90% of 987 instances.” 支持：分析：FocusBranch 的估计在 80% 和 90% 的 987 个实例上分别误差在 1.5 倍和 2 倍内。
- **[S185]** §6 RQ3 第 1 段 — “The planner gives up an instance if its lowest estimate is more than 1.3 times the time limit, or twice the limit for plans that start at a level less than $\epsilon$ .” 支持：方法：规划器放弃条件为估计超过时限 1.3 倍（起始层级小于 $\epsilon$ 时为 2 倍）。
- **[S186]** §6 RQ3 第 1 段 — “We compare the estimates with the actual search time, i.e., the running time without the planning, on the verified instances where one of the two is at least 5 s (Fig. 10 in the appendix).” 支持：分析设置：比较估计与实际搜索时间，仅限至少一方 ≥ 5 秒的已验证实例。
- **[S187]** §6 RQ3 第 1 段 — “For FocusBranch 2, these are 604 instances.” 支持：分析：FocusBranch 2 的 RQ3 比较覆盖 604 个实例。
- **[S188]** §6 RQ3 第 1 段 — “The estimate is right within a factor of 1.5 for 83% of them, and within a factor of 2 for 92%.” 支持：分析：83% 在 1.5 倍内、92% 在 2 倍内。
- **[S189]** §6 RQ3 第 1 段 — “Five searches of FocusBranch 2 take more than ten times as long as estimated, but none takes less than half of its estimate.” 支持：分析：5 次超过估计 10 倍，没有一次低于估计的一半。
- **[S190]** §6 RQ3 第 1 段 — “These numbers leave out the 27 timeouts, six of which the planner expected to take less than 1,200 s.” 支持：分析：27 次超时中有 6 次估计低于 1,200 秒。
- **[S191]** §6 RQ3 第 1 段 — “In summary, we can trust the estimates to choose a plan and to give up early, but a low estimate does not rule out a timeout.” 支持：分析：估计可用于选方案和提前放弃，但低估计不能排除超时。
- **[S192]** §6 RQ2 第 3 段 — “On the 35 shortest instances, it slows FocusBranch 2 down by about 3 $\times$ with one GPU, but by 5–7 $\times$ with four.” 支持：消融：旧生成器在 35 个最短实例上单 GPU 约慢 3 倍，四 GPU 慢 5–7 倍。
- **[S193]** §6 RQ2 第 3 段 — “The slowdowns do not multiply, because the parts interact.” 支持：分析：各部分减速不直接相乘。
- **[S194]** §6 RQ2 第 3 段 — “The join pays off when the levels are large. On 27 of the 218 instances that only FocusBranch 2 verifies, the cost model of FocusBranch predicts a timeout just for building the levels.” 支持：消融：连接在层级很大时才有收益，27 个实例若用 FocusBranch 成本模型仅建层就会超时。
- **[S195]** §6 RQ2 第 3 段 — “The pruning makes the fully connected networks 1.6 $\times$ faster (Table 3).” 支持：消融：稳定神经元剪枝使全连接网络快 1.6 倍。
- **[S196]** §6 RQ2 第 3 段 — “The intervals cost at most 3% of a bound’s time, and make these networks 2.1 $\times$ faster (Table 3).” 支持：消融：区间边界最多占定界时间 3%，使全连接网络快 2.1 倍。
- **[S197]** §6 RQ2 第 3 段 — “On top of the two fused kernels above, this makes the CNNs 2.5 $\times$ faster (Table 3).” 支持：消融：稀疏回代使 CNN 快 2.5 倍。
- **[S198]** §6 RQ2 第 3 段 — “On afc1 #74 at $\epsilon=4$ , this leaves 116 of 512 hidden neurons.” 支持：消融：剪枝示例，afc1 #74 在 $\epsilon=4$ 时 512 个隐藏神经元只剩 116 个。
- **[S199]** §6 RQ2 第 3 段 — “On CNNs, almost every neuron is unstable on the ball, and the intervals never made one stable, so both are skipped.” 支持：消融：CNN 上区间边界被跳过。
- **[S200]** §6 RQ2 第 3 段 — “Together, work stealing and this check make the complete tool 1% faster on the fully connected networks and 14% faster on the CNNs.” 支持：消融：工作窃取与重复节点检查合计使全连接网络快 1%、CNN 快 14%。

**论文自述局限**

- 只支持全连接和卷积 ReLU 网络；其他激活函数或残差连接需要在边界层新增松弛。
- 超分支最多到第 6 层（与 CoVerD 的覆盖相同），更大预算只对容易的图像可行；$\epsilon=6$ 时 634 个实例中 129 个未解决，而更小预算下 2,517 个中只有 13 个未解决。
- 与多数 GPU 验证器一样，边界用浮点计算且不做定向舍入，判定只在舍入误差范围内可靠；多数矩阵乘用 TF32（10 位尾数），使误差更大。
- 只有 MILP 能找到反例，且需要商业求解器（Gurobi）。
- 基准网络最多 34,688 个神经元，只有 7 个实例是彩色图像。

**建议后续验证**

- 在更多彩色图像和更大网络上复现 8.2 倍加速与 63% 遗留实例解决率，检验结论是否超出当前基准。
- 对舍入误差处理做定量消融：在相同硬件上比较计入与不计入舍入误差的 FocusBranch 2，以分离与 CoVerD 差距中舍入误差的贡献。
- 在预算大于 6 的实例上评估超分支到第 6 层的限制，并测试输入分裂或 MILP 能否弥补。
- 在非 ReLU 激活或残差连接网络上验证扩展边界层的可行性与代价。
- 用定向舍入或区间算术重算部分判定，检查浮点误差是否改变任何 verified/refuted 结论。
- 在相同 CPU 集群上重跑 FocusBranch 与 FocusBranch 2，排除跨集群时间比较的残余偏差。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
