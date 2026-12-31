# Unlocking Precomputation for Temporal Link Prediction

> 单篇精读 · SINGLE

**核心主张：**把查询与历史的固定比较预计算，双视图树+CfC加轻量匹配，14图AP 89.68%且并行耗时降77.99倍。

- 作者：Xiaoteng Fan、Meng Liu
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.LG
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47049v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

时序图链接预测要回答：在时刻 t，给定源节点 u 和一个候选目标 v，系统能否把真正会与 u 交互的 v 排在采样出的负样本之前。现实场景里，这对应推荐系统判断“这个用户接下来会不会看这部电影”、社交网络判断“这两个人接下来会不会互动”。论文开篇用一个具体画面说明问题：一位观众刚看完几部电影，系统要排序一部新电影，可以问“其他观众在看完同样几部电影后多常看它”——这个答案只依赖查询时刻之前的历史，在训练的不同 epoch 之间不会变；而“这位观众历史里的哪部电影最能预示他下一步想看什么”则是随模型参数更新而变化的另一类问题。

论文的出发点是：很多时序图预测器把这两类比较都放进可训练模型里，通过更新事件记忆、聚合邻域或编码近期事件序列来完成。即使把检索到的事件缓存起来，神经计算仍然在每个 epoch 对同一批事件重复进行。作者做了一个受控检查：在 DBLP、Cora、Brain 三个图上，用 DyGFormer 跑五遍训练，缓存填充后的输入历史只把墙钟时间降低了 1.2–4.2%（例如 DBLP 从 68.13 秒到 66.50 秒，Cora 从 75.33 秒到 72.18 秒，Brain 从 76.63 秒到 75.73 秒），而准备缓存本身每图不到 0.05 秒。这说明“缓存输入”省下的只是查找开销，模型仍用当前参数反复处理这些序列。

因此这篇论文值得读的地方在于它把问题重新表述为：查询与历史之间哪些比较可以在拟合预测器之前一次性算好，哪些必须留给学习？它不追求更深的网络，而是把“固定关系统计”和“需要学习的细粒度匹配”拆开，并同时报告精度和完整运行时成本（包括特征构造、两次测试评估、以及验证阶段最终丢弃的分支）。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于时序图学习（temporal graph learning）中的时序链接预测（temporal link prediction）方向，具体落在“预计算 + 轻量预测器”这条线上，而不是继续堆叠循环网络、消息传递或序列编码器。它要完成的任务设定是：在时间 t，源节点 u 与候选目标 v 配对，目标是把真正与 u 交互的目标排在采样出的替代目标之前。

*任务输入、输出与成功标准*

| 要素 | 材料中的设定 |
| --- | --- |
| 输入 | 查询 (u, v, t) 与截止时间 c ≤ t 之前可用的真实事件历史 H_c；每个事件记录源、目标、时间戳和交互属性；正负候选共享同一截止时间，被查询事件自身的属性不可用，采样负样本不更新历史 |
| 输出 | 对每个候选的分数，用于在正样本与一个固定负样本之间排序 |
| 成功标准 | 平均精度 AP 与 ROC-AUC，按时间顺序每 32 个正负对为一组计算组内分数再平均，报告三个种子的百分比均值，所有图等权 |
| 评估协议 | 按时间 70%/15%/15% 划分训练/验证/测试；掩码 10% 节点并移除其训练事件；归纳集含测试期涉及被掩码节点的事件，直推集覆盖整个测试期 |
| 对比基线 | JODIE、TCL、EdgeBank、NAT、DyGFormer、GraphMixer、DyG-Mamba、LightDyG、TIDFormer、ModalTGL、MoMent、TCSD 等 |

需要特别注意的是，论文的成功标准不只是精度，还包括“在完整成本核算下的运行时间”。它把特征构造、两个基预测器拟合、验证选择、两次测试评估都计入，并给出理论并行关键路径时间和全串行上界。这决定了它的方法设计必须同时满足“预计算可复用”和“学习部分足够轻”。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在“历史编码与参数更新在每个 epoch 耦合在一起”。论文指出，近期架构已经沿两个方向简化时序建模：一条线用轻量混合或直接历史匹配替代重的循环/消息传递栈（GraphMixer、FreeDyG、CRAFT）；另一条线暴露显式的成对或多跳结构摘要（投影时序游走矩阵、时序共同邻居字典、基于字典的多模态特征）。但这些模型仍然在每个 epoch 把历史编码和参数更新绑在一起。作者进一步用 DyGFormer 的缓存实验说明：即使直接访问序列，模型仍要用当前参数处理它们，输入缓存只省 1.2–4.2%。

**既有路线及其局限**

- 记忆/邻域模型（JODIE、TCL、NAT、EdgeBank 等）：用事件记忆或邻域字典回答“这对节点是否交互过”“是否有共同邻居”，但记忆更新和邻域聚合仍在训练循环内反复进行。
- 序列与混合模型（DyGFormer、GraphMixer、DyG-Mamba、LightDyG 等）：用序列编码或轻量混合建模近期事件，缓存输入历史只减少查找开销，神经计算仍随 epoch 重复。
- 显式结构摘要路线（时序游走矩阵投影、时序共同邻居字典、字典多模态特征）：已经暴露成对/多跳摘要，但仍把历史编码与参数更新耦合在每个 epoch。
- 论文自己的受控检查：DyGFormer 五遍训练缓存填充历史，DBLP 68.13→66.50 秒、Cora 75.33→72.18 秒、Brain 76.63→75.73 秒，缓存准备每图不到 0.05 秒。

> **缺口一句话**
>
> 现有模型把“查询与历史之间不随参数变化的比较”也放进了训练循环，缓存输入只能省查找、省不了重复计算；论文要问的是：哪些比较可以在拟合之前一次性算好，哪些必须留给学习。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改“比较的计算时机”而不是改网络结构？论文的推演是：对固定训练查询，节点活跃度计数、间接路径、固定属性摘要这些量在参数更新时保持不变；而它们的相对权重、以及“哪个具体近期邻居/属性驱动了匹配”必须学习。把前者移出训练循环，就能在多个 epoch 间复用；把后者保留为轻量可训练分支，就能补上固定摘要丢失的细节。这个切分直接对应问题签名：模型可以只检索一次历史，却仍把大部分训练时间花在反复处理它。

> **改动逻辑**
>
> 不是“把模型做小”，而是“把不随参数变化的比较提前算完并复用”。预计算四族关系特征（节点活跃度、成对历史、间接链接、属性匹配）供树模型打分；再用一个紧凑视图的第二预测器保住特征扩张时被翻转的正确决策；最后用两个轻量神经分支学习固定摘要无法表达的细粒度匹配。

借力点有两个。第一，梯度提升树（LightGBM）擅长在大量预计算列上做轴对齐分裂，拟合快、可解释，适合作为“详细视图”的主预测器；第二，闭式连续时间网络（CfC）用时间门控平滑插值连续特征和经过时间信号，提供与树互补的归纳偏置，适合作为“紧凑视图”的第二预测器。两者都只读同一行预计算特征，计算不随历史长度增长。

> **代价与适用边界**
>
> 代价：需要为每个固定训练候选存储稠密特征行（O(Nd)），新候选或未来事件仍需重新构造比较；论文把构造和两次测试都计入成本。边界：在负样本动态变化或全目录检索场景下，为每个候选对存稠密行可能不实用；论文的采样负样本协议既不评估全目录检索质量，也不评估目录维护成本。此外，学习匹配的收益集中在少数属性丰富的图（Cora、Stack-E、Stack-U），纯结构图上收益为 0。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

LightTGL 的工作流分成“基预测”和“学习增强”两部分（论文 Figure 1）。对每个固定训练查询 (u, v, t)，两个基预测器读同一行预计算特征：详细视图（238–617 列，随可用属性变化）交给 LightGBM 得到分数 T；紧凑视图（固定 122 列子集）交给小型 CfC 得到分数 C；验证集选一个标量权重 ρ 把两者合成基分数 b。然后两个轻量神经分支从短原始历史中学习额外匹配：源偏好匹配给出 H，邻居属性匹配给出增量 Δ_A；最后按源/候选是否有历史分四组，用组权重 w_g 和系数 α 合成最终分数 s。所有分数在测试前都是可用历史的固定函数。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 特征构造 | 查询 (u, v, t) 与截止 c ≤ t 的历史 H_c | 详细特征行 x（238–617 列）与紧凑子集（122 列） |
| 基预测 | 同一行预计算特征 | 详细树分数 T、紧凑 CfC 分数 C、合成基分数 b = T + ρ(C − T) |
| 学习匹配 | 源节点最近 k ≤ 12 次交互的原始历史；双方各最多 12 个近期邻居及属性 | 源偏好分数 H；邻居属性增量 Δ_A = R(x_r, z) − R(x_r, 0) |
| 最终合成 | b、H、Δ_A、重复交互指示 r | 最终分数 s，再经重复交互调整和小型线性校正 |

**从输入到输出的操作步骤**

1. **按时间顺序构造四族预计算特征**：扫描 H_c 中的事件，在纳入下一块反馈之前输出特征。A 节点活跃度：区分源/目标角色，记录近期计数、距上次交互的经过时间、累计活跃度，缺失区间与实测零分开标记。B 成对历史：双向有向交互计数、距上次接触的经过时间、各自活跃度中涉及对方的比例。C 间接链接：在节点最近 32 条记录内统计出/入交互，计算 P(u,v)=Σ_j o_uj a_vj 与 Q(u,v)=Σ_j o_uj o_vj，并单独统计源历史内连续目标的有序对计数和近邻共现。D 属性匹配：用学习到的兼容函数 B 对近期伙伴求平均，正反两个方向各算一次；属性映射在可见训练数据上拟合，每个训练段先输出特征再纳入标签。
2. **双视图基预测**：详细视图（238–617 列）用 LightGBM 拟合得到 T；紧凑视图固定选 122 列（81 活跃度、24 成对、8 间接、9 属性），用小型 CfC 拟合得到 C。CfC 把标准化特征与缺失指示一起投影，从零状态做两次权重共享更新，时间门由距上次活跃的经过时间驱动。验证集选 ρ ∈ [0,1]，b = T + ρ(C − T)，同一 ρ 用于一次运行的所有候选，可退化为任一预测器。
3. **学习源偏好匹配**：取源节点最近 k ≤ 12 次交互，把伙伴与事件属性拼成 e_i（i=0 为最近）。计算两个指数衰减摘要 h_λ = Σ λ^i e_i / Σ λ^i，λ ∈ {0.50, 0.85}；学习门用投影摘要和距上次交互时间混合两者（空历史得零）。小网络把偏好向量、候选表示、逐元素乘积以及历史的年龄/跨度/大小打分得到 H；同一查询内候选共享源摘要。
4. **学习邻居属性匹配**：当节点属性可用时，双方各保留最多 12 个近期邻居，用条件于对方属性的两次门控更新得到表示 z，与紧凑比较特征 x_r 一起送入打分头 R。为只计净增量、避免与基特征中的属性统计重复计数，计算 Δ_A = R(x_r, z) − R(x_r, 0)。
5. **合成与校正**：按源和候选各自有无历史分四组 g，用组权重 w_g 和标量 α 合成 s = (1 − w_g)(b + αΔ_A) + w_g H；验证集选权重，不活跃贡献的权重置零。再用重复交互指示 r 做 z = s + γr，并用五个有符号贡献（T、b−T、αΔ_A、s−b−αΔ_A、z−s）的 tanh 变换与抵消度量拟合正则化线性校正，裁剪到 [−3,3]，乘子从 {0,0.25,0.5,1,2} 中选。校正仅在验证增益超过块标准误和 10^-5 AP 时保留。

**公式**

```text
P(u,v)=Σ_j o_uj a_vj,  Q(u,v)=Σ_j o_uj o_vj
```

**白话：**白话解释：o_ij 和 a_ij 分别是节点 i 最近 32 条记录中与 j 的出向和入向交互计数。P 统计 u 出向到 j、同时 j 入向来自 v 的两跳路径 u→j→v；Q 统计 u 和 v 都出向到同一 j 的共享目标。两个和都不强制两条边的时间顺序，所以论文另外统计有序连续目标对和近邻共现来补顺序信息。

**公式**

```text
b=T+ρ(C−T)
```

**白话：**白话解释：T 是详细视图 LightGBM 的分数，C 是紧凑视图 CfC 的分数，ρ 是验证集选出的 [0,1] 标量权重。ρ=0 时只用详细树，ρ=1 时只用紧凑 CfC，中间值是两者的线性插值；同一 ρ 用于一次运行的所有候选。

**公式**

```text
h_λ=Σ_{i=0}^{k-1} λ^i e_i / Σ_{i=0}^{k-1} λ^i,  λ∈{0.50,0.85},  k>0
```

**白话：**白话解释：e_i 是源节点第 i 近的交互（伙伴+事件属性）拼接向量，i=0 最近。λ 越小越看重最近几次，λ=0.85 更平滑地平均更早的接触。两个摘要经学习门按距上次交互时间混合，空历史时输出零。

**公式**

```text
Δ_A=R(x_r,z)−R(x_r,0)
```

**白话：**白话解释：R 是邻居属性打分头，x_r 是紧凑比较特征，z 是邻居属性匹配表示。把 z 置零再算一次，两者之差就是 z 带来的净增量，避免与基特征里已有的属性统计重复计数。

**公式**

```text
s=(1−w_g)(b+αΔ_A)+w_g H
```

**白话：**白话解释：g 是源和候选各自有无历史的四种组合之一，w_g 是验证集选的组权重，α 是属性增量的标量系数。w_g 控制偏好分数 H 与基分数加属性增量的混合比例；不活跃分支的权重置零。

> **贯穿例子：ML1M 上的一个查询**
>
> 设源用户 u 刚看完几部电影，候选 v 是一部新电影，负样本 v' 是另一部。特征构造阶段：A 族记录 u 和 v 的近期活跃计数与距上次交互时间；B 族记录 u 与 v 是否交互过、双向计数和占比——论文报告在 ML1M 上约 88.7% 的查询里正负候选在全部 27 个成对历史列上取值相同，所以 B 族单独只有 53.29% AP，但移除它仍损失 2.11 点，因为它能在剩余查询上打破平局；C 族计算 u 与 v 的间接路径 P、Q 和连续目标对，移除它损失 8.74 点，说明直接成对历史缺失时“与其他目标的早期接触”很关键；D 族用属性兼容函数对近期伙伴求平均。详细树读 423 列（140 活跃度+27 成对+16 间接+240 属性）得 T，紧凑 CfC 读 122 列得 C，验证集选 ρ 合成 b。学习匹配阶段：源偏好分支取 u 最近 k≤12 次交互，用 λ=0.50 和 0.85 两个衰减摘要经时间门混合，与 v 的表示打分得 H；邻居属性分支对 u、v 各最多 12 个近期邻居做门控更新得 z，算 Δ_A。最后按 u 有历史、v 无历史（新电影）选组权重 w_g，合成 s。论文报告 ML1M 上 Base 与 LightTGL 的归纳 AP 都是 91.57%，学习匹配增益为 0.000——因为基分数已经把未见候选分得很开，匹配分支在验证集上未被选中。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在 14 个图上分别训练：ML1M、Amazon、MOOC、Brain、TemFin、Cora、DBLP、Wikipedia、Enron、WeiboTech、两个 Stack 社区、GDELT、ICEWS1819，覆盖评分、评论、课程、神经影像、金融、引用、在线社区和事件流。遵循 DTGB 的时间划分和节点掩码协议：按时间 70%/15%/15% 划分，掩码 10% 节点并移除其训练事件；归纳集含测试期涉及被掩码节点的事件，直推集覆盖整个测试期。训练和验证分别读取 256 和 32 个查询窗口开始前的历史，测试时历史严格在查询时间戳之前结束。指标是 AP 和 ROC-AUC，按时间顺序每 32 个正负对为一组计算组内分数再平均，报告三个种子的百分比均值，所有图等权。超参数和组合权重在掩码节点验证集上选，两个测试评估复用不变。

*归纳 AP（%）节选：8 个代表图与 14 图均值（数字来自论文 Table 1）*

| 方法 | ML1M | MOOC | Amazon | Brain | DBLP | Cora | Stack-E | Stack-U | All 14 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DyGFormer | 71.04 | 87.70 | 68.57 | 65.23 | 82.29 | 86.56 | 86.04 | 82.63 | 85.28 |
| TCL | 73.11 | 83.02 | 68.33 | 64.58 | 74.64 | 88.32 | 84.65 | 82.77 | 83.62 |
| LightDyG | 75.22 | 84.08 | 71.04 | 59.24 | 81.52 | 68.80 | 85.39 | 80.09 | 83.38 |
| TIDFormer | 77.77 | 90.21 | 67.92 | 61.45 | 82.01 | 64.81 | 77.80 | 68.04 | 81.11 |
| Base | 91.57 | 95.46 | 77.90 | 69.89 | 88.01 | 87.31 | 84.31 | 82.37 | 89.22 |
| LightTGL | 91.57 | 95.51 | 77.90 | 69.89 | 87.86 | 89.64 | 86.44 | 84.27 | 89.68 |

读数字：两个基预测器单独就达到 89.22% 的 14 图平均归纳 AP，而覆盖全部 14 图的外部基线中最高的是 DyGFormer 的 85.28%；即使取每个图上最高的外部 AP 作为事后 oracle 参考，平均也只有 86.89%。完整模型 LightTGL 达到 89.68%，相对最佳外部基线的平均增益为 2.79 个百分点（在四舍五入前计算），并在全部 14 个图上取得最高的三种子均值归纳 AP 和 ROC-AUC。直推测试期上，LightTGL 平均 93.40% AP 和 92.99% ROC-AUC，在 13/14 个图上领先，只在 Stack-E 上落后于 LightDyG（97.41% 对 97.16% AP）。论文还指出，归纳与直推集合有重叠，两者的差距不能单独归因于未见节点。

运行时间：论文把两个 CPU 基学习器（详细树、紧凑 CfC）和两个 GPU 匹配分支（源偏好、邻居属性）视为特征构造后相互独立，两次测试评估在测试特征构造后也独立，因此用理论并行关键路径时间 t_feat,fit + max(t_tree, t_CfC, t_pref, t_attr) + t_val + t_feat,test + max(t_ind, t_trans) 衡量效率。14 图平均 216.67 秒（中位 216.12 秒），从 Amazon 的 17.37 秒到 GDELT 的 473.99 秒。与归档的 DyGFormer 首种子运行（平均 16,898.58 秒/图，覆盖训练、验证、测试，但不一致地包含预处理）相比，聚合缩减 77.99 倍，每图中位比 53.00 倍（Amazon 12.95 倍到 Brain 183.67 倍）。全串行上界中位 255.03 秒、均值 287.59 秒，其中共享工作占 69.4%，属性分支平均 40.41 秒，验证选择平均仅 1.34 秒。

> **读数字前先看条件**
>
> 第一，77.99 倍是 LightTGL 的完整理论并行关键路径时间与归档 DyGFormer 的部分时间之比，两者来自不同硬件环境和实现，论文明确说这反映的是实际端到端成本差异，不是同机微基准。第二，LightTGL 的总时间包含特征构造、两次测试评估，以及验证阶段最终丢弃的分支（例如 Brain 上 31.61 秒的属性分支）。第三，三个种子衡量的是基准内重采样的敏感性，不是基准外泛化，因为模型开发用了这些图。第四，归纳与直推集合重叠，差距不隔离未见节点效应。第五，TCSD 在 Cora 上因目标条件历史要求未满足而跳过所有训练批次，该条目和全图均值被省略。

> **证据：**[证据 S1] [证据 S2] [证据 S3] [证据 S4] S1 支持基预测器单独达到 89.22% 平均归纳 AP；S2 支持完整模型 89.68% 与 2.79 个百分点平均增益；S3 支持直推 93.40% AP 与 13/14 领先；S4 支持 77.99 倍聚合缩减及其跨环境比较的限定。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **四族预计算特征的单独与留一贡献** ｜ 状态：已报告
  - 设置：对每个图分别用单族特征拟合树、从全特征中移除一族后重拟合，比较归纳 AP（Figure 4、Appendix C）
  - 结果：节点活跃度单独 82.34% 平均 AP，高于间接链接的 78.39%，但移除活跃度只损失 0.47 点，移除间接链接损失 1.50 点；移除属性匹配在 Cora 损失 14.38 点、在 DBLP 反而提升 1.34 点，14 图平均损失 1.68 点、中位仅 0.08；ML1M 上移除间接链接损失 8.74 点、MOOC 损失 7.39 点
  - 判断：同一特征族在不同图上可以不可或缺也可以有害；单独表现强不等于留一贡献大，因为其他族能补偿
- **双视图决策翻转与紧凑视图恢复** ｜ 状态：已报告
  - 设置：固定学习器，在每组评估内比较每个正样本与每个负样本，统计严格翻转（Figure 5a）
  - 结果：树从紧凑视图扩到详细视图时，3.644% 的比较由错变对，2.678% 由对变错；CfC 对应 4.177% 和 3.872%；详细树配紧凑 CfC 从树丢失的 2.678% 中恢复 1.063%（约 40%），同时让回 0.665%
  - 判断：特征扩张在净收益的同时翻转了一部分正确决策，紧凑视图能保住其中相当一部分，但不能把每个翻转归因到单列
- **输入视图 × 学习器类型交叉（Table 2）** ｜ 状态：已报告
  - 设置：一次只变一个设计轴：详细/紧凑视图 × 树/CfC，等权或验证集选权重
  - 结果：固定详细树，配紧凑 CfC 比配紧凑树多 0.36 点平均归纳 AP；固定学习器类型，CfC 用紧凑视图比用详细视图多 0.31 点；详细树+紧凑 CfC 验证加权达 89.217%，等权仅 88.914%；Brain 上验证给紧凑 CfC 75% 权重，AP 从 68.11% 升到 69.89%
  - 判断：双视图收益依赖验证加权；等权时输入选择差距缩到 0.029 点，验证加权下紧凑变体在 6/14 图胜出，30/42 次运行组合两者、12 次单选一个
- **学习匹配分支的联合移除** ｜ 状态：已报告
  - 设置：保留全部显式特征，移除两个学习匹配分支并重拟合最终校正，比较完整模型与无匹配对照（Figure 6、Appendix C）
  - 结果：14 图平均归纳 AP 降 0.451 点、直推降 0.119 点；Cora 降 2.33 点、Stack-E 降 2.10 点、Stack-U 降 1.86 点；Amazon 和 Brain 上验证在任何种子都不选匹配分支；DBLP 上完整模型比无匹配对照低 0.15 点；四个无节点属性的图（MOOC、Amazon、TemFin、Wikipedia）学习匹配增益为 0.000
  - 判断：学习匹配的收益集中在属性丰富的少数图，纯结构图上预计算基预测器已足够；联合移除不能隔离单个分支的贡献
- **最终分数校正的贡献** ｜ 状态：已报告
  - 设置：比较有/无后验线性校正的完整模型（Appendix C 模型对比表）
  - 结果：归纳 AP 从 89.656% 到 89.676%，直推 AP 从 93.412% 到 93.404%；无匹配但有校正为 89.23% 归纳 AP，基预测器为 89.22%
  - 判断：几乎全部相对基预测器的提升来自学习匹配而非事后校准
- **源偏好分支与邻居属性分支的单独消融** ｜ 状态：未报告
  - 设置：论文只报告两个匹配分支的联合移除，未报告分别移除单个分支的独立消融
  - 结果：材料未提供单分支移除的数值
  - 判断：无法从现有材料判断两个分支各自的净贡献
- **紧凑视图 122 列中各组件的逐列消融** ｜ 状态：未报告
  - 设置：论文报告紧凑视图固定选 81 活跃度、24 成对、8 间接、9 属性列，但未报告逐列或逐组移除的消融
  - 结果：材料未提供
  - 判断：无法判断紧凑子集内部各列组的必要性
- **无节点属性图上的属性匹配分支消融** ｜ 状态：不适用
  - 设置：MOOC、Amazon、TemFin、Wikipedia 四个图没有节点属性，属性匹配分支在该设定下不存在
  - 结果：论文报告这四个图学习匹配增益为 0.000
  - 判断：该组件在这些图上不适用，谈不上组件消融

分析：消融结果给出的核心图景是“预计算基预测器承担大部分精度，学习匹配只在属性丰富的图上补足细粒度条件”。四族特征的留一贡献差异很大：间接链接在 ML1M 和 MOOC 上移除损失 8.74 和 7.39 点，说明直接成对历史缺失时早期接触其他目标的证据很关键；属性匹配在 Cora 上移除损失 14.38 点，在 DBLP 上移除反而提升 1.34 点，说明同一族特征在不同图上可以有害。双视图分析表明，特征扩张在净收益的同时翻转了 2.678% 的正确比较，紧凑 CfC 能恢复其中约 40%，但验证加权是必要条件——等权时输入选择差距缩到 0.029 点。学习匹配的联合移除平均损失 0.451 点归纳 AP，但集中在 Cora（2.33）、Stack-E（2.10）、Stack-U（1.86），而 Amazon 和 Brain 上验证从不选匹配分支，DBLP 上完整模型还低 0.15 点，说明验证增益不总能迁移。最终校正只把归纳 AP 从 89.656% 移到 89.676%，确认提升主要来自学习匹配。

**论文自述局限**

- 模型开发使用了这 14 个图，三个种子衡量的是基准内重采样敏感性，不是基准外泛化。
- 归纳与直推测试集合重叠，两者的差距不能单独隔离未见节点的影响。
- 在负样本动态变化或全目录检索场景下，为每个候选对存储稠密预计算行可能不实用；论文的采样负样本协议既不评估全目录检索质量，也不评估目录维护成本。
- 运行时间对比中，LightTGL 与归档 DyGFormer 来自不同硬件环境和实现，归档 DyGFormer 时间不一致地包含预处理，比率反映实际端到端成本差异而非同机微基准。
- 联合移除两个匹配分支不能把增益归因到单个分支；验证增益不总能迁移（DBLP 上完整模型低于无匹配对照 0.15 点）。
- 平均增益低估了在 Cora、Stack-E、Stack-U 上放弃学习匹配的代价。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 查询与历史之间不随参数变化的比较（节点活跃度、成对历史、间接链接、固定属性摘要）可以在拟合预测器之前一次性算好并在多个 epoch 间复用。
- 两个基预测器（详细视图 LightGBM + 紧凑视图 CfC）单独达到 89.22% 的 14 图平均归纳 AP，完整模型 89.68%，相对最佳外部基线平均高 2.79 个百分点，归纳 14/14 领先、直推 13/14 领先。
- 特征扩张在净收益的同时翻转一部分正确决策（树 2.678%），紧凑视图能恢复其中约 40%，但需要验证加权。
- 学习匹配的收益集中在属性丰富的少数图（Cora、Stack-E、Stack-U），纯结构图上增益为 0；最终校正贡献很小。
- 在理论并行关键路径下，14 图平均 216.67 秒/图，相对归档 DyGFormer 聚合缩减 77.99 倍，且总时间包含特征构造、两次测试和验证丢弃的分支。

**结论成立的条件**

- 采样负样本协议（每个正样本一个固定负样本），不是全目录检索；稠密预计算行在动态负样本或全目录场景下可能不实用。
- 时间划分 70%/15%/15%、掩码 10% 节点、归纳/直推双评估的 DTGB 协议；超参数和组合权重在掩码节点验证集上选并复用于两个测试。
- 14 个图覆盖评分、评论、课程、神经影像、金融、引用、在线社区和事件流，但模型开发用了这些图，结论不外推到基准外。
- 运行时间比率是跨硬件、跨实现的端到端比较，不是同机微基准；归档 DyGFormer 时间不一致地包含预处理。
- 学习匹配的收益依赖节点属性可用；四个无属性图上增益为 0。

**仍不确定或未覆盖的部分**

- 两个学习匹配分支各自的独立贡献（论文只报告联合移除）。
- 紧凑视图 122 列内部各列组的逐组必要性。
- 全目录检索质量与目录维护成本。
- 动态负样本场景下预计算行的存储与更新代价。
- 基准外泛化能力（模型开发用了这 14 个图）。
- 归纳与直推集合重叠导致未见节点效应的隔离。
- 同机、同实现下的严格运行时间对比。

> **带走一句话**
>
> 把不随参数变化的查询-历史比较提前算完并复用，用双视图保住特征扩张时翻转的正确决策，只在属性丰富的图上保留轻量学习匹配——这是 LightTGL 在 14 图上拿到 89.68% 归纳 AP 和 77.99 倍聚合时间缩减的完整逻辑，但它的收益边界和成本核算条件必须一起带走。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 Overall performance 第 1 段 — “The two base predictors alone achieve 89.22% mean inductive AP (Table 1 and Figure 2), compared with 85.28% for DyGFormer, the highest-scoring external baseline with full 14-graph coverage.” 支持：两个基预测器单独达到 89.22% 平均归纳 AP，高于覆盖全部 14 图的最佳外部基线 DyGFormer 的 85.28%。
- **[S2]** §4.2 Overall performance 第 1 段 — “LightTGL reaches 89.68%, a mean gain of 2.79 percentage points computed before rounding, and attains the highest three-seed mean inductive AP and ROC-AUC on all 14 graphs.” 支持：完整模型 89.68% 归纳 AP、平均增益 2.79 个百分点、14/14 图领先。
- **[S3]** §4.2 All test events 段 — “On the full transductive test period, LightTGL averages 93.40% AP and 92.99% ROC-AUC, leading on 13 of 14 graphs on both metrics and trailing only LightDyG on Stack-E (97.41% vs. 97.16% AP).” 支持：直推测试期 93.40% AP、92.99% ROC-AUC，13/14 图领先，仅 Stack-E 落后 LightDyG。
- **[S4]** §4.3 Runtime Breakdown and Stage-Level Cost 第 3 段 — “Comparing LightTGL’s complete theoretical parallel time against this partial archived DyGFormer time yields a $77.99\times$ aggregate reduction, with a median per-graph ratio of $53.00\times$” 支持：77.99 倍聚合缩减与 53.00 倍每图中位比，且是与部分归档 DyGFormer 时间的比较。
- **[S5]** §2 What caching saves 段 — “The original and cached runs took 68.13 and 66.50 seconds on DBLP, 75.33 and 72.18 on Cora, and 76.63 and 75.73 on Brain, while preparing the cache took less than 0.05 seconds per graph.” 支持：缓存输入历史只把 DyGFormer 五遍训练墙钟时间降低 1.2–4.2%，缓存准备每图不到 0.05 秒。
- **[S6]** §5.2 Following the same examples 段 — “Expanding a tree from the compact to the detailed view flips 3.644% of comparisons from incorrect to correct, but flips 2.678% in the reverse direction; for CfC the corresponding rates are 4.177% and 3.872%.” 支持：特征扩张在净收益的同时翻转 2.678% 的正确比较（树）和 3.872%（CfC）。
- **[S7]** §5.2 Recovering lost comparisons 段 — “Pairing the detailed tree with the compact CfC recovers 1.063% of all comparisons from the 2.678% lost by the tree (about 40% of that lost subset), while giving back 0.665% from the 3.644% that the tree gained.” 支持：紧凑 CfC 从树丢失的 2.678% 中恢复 1.063%（约 40%），同时让回 0.665%。
- **[S8]** §5.3 Contribution of Learned Matching Branches 第 1 段 — “Keeping all explicit features intact while removing both learned matching branches and refitting the final correction reduces mean AP by 0.451 points inductively and 0.119 points transductively (Figure 6).” 支持：联合移除两个学习匹配分支使归纳 AP 降 0.451 点、直推降 0.119 点。
- **[S9]** §5.3 Contribution of Learned Matching Branches 第 2 段 — “Cora highlights the difference between precomputed attribute statistics and learned matching: attribute matches alone give the tree 86.70% AP, yet even with both base predictors and explicit attributes present, removing learned matching costs another 2.33 points, alongside drops of 2.10 points on Stack-E and 1.86 points on Stack-U.” 支持：学习匹配收益集中在 Cora、Stack-E、Stack-U 三个属性丰富的图。
- **[S10]** §5.3 Contribution of Learned Matching Branches 第 3 段 — “Conversely, validation selects neither matching branch in any seed on Amazon and Brain, and on DBLP the complete model trails the no-matching control by 0.15 points, showing that validation gains do not always transfer.” 支持：验证增益不总能迁移：Amazon/Brain 不选匹配分支，DBLP 完整模型低 0.15 点。
- **[S11]** §5.3 Contribution of Learned Matching Branches 第 3 段 — “More broadly, across all four graphs without node attributes (MOOC, Amazon, TemFin, and Wikipedia), learned matching adds 0.000 inductive AP (Appendix C), indicating that purely structural temporal evidence is already captured by the precomputed base predictors without online node embeddings or GPU matching.” 支持：四个无节点属性图上学习匹配增益为 0.000，纯结构证据已被预计算基预测器捕获。
- **[S12]** §5.3 Contribution of Learned Matching Branches 第 3 段 — “Across all 14 graphs, the final score correction shifts inductive AP only from 89.656% to 89.676% and transductive AP from 93.412% to 93.404%, confirming that nearly all improvement over the base predictors comes from learned matching rather than post-hoc calibration.” 支持：最终校正贡献很小，提升主要来自学习匹配。
- **[S13]** §5.1 Standalone and Leave-One-Out Family Contributions 第 1 段 — “Node activity achieves 82.34% standalone inductive AP, ahead of 78.39% for indirect links, yet removing activity costs only 0.47 points compared with 1.50 points for indirect links, indicating that other families preserve much of what activity supplies.” 支持：节点活跃度单独 82.34% 高于间接链接 78.39%，但留一损失 0.47 小于 1.50，其他族能补偿。
- **[S14]** §5.1 When attributes carry the prediction 段 — “Removing attribute matches costs 14.38 points on Cora but improves AP by 1.34 points on DBLP, giving a 14-graph mean drop of 1.68 points and a median of only 0.08.” 支持：属性匹配在 Cora 移除损失 14.38 点、在 DBLP 移除反而提升 1.34 点，14 图平均损失 1.68、中位 0.08。
- **[S15]** §5.1 When the same pair has little history 段 — “On ML1M, positive and negative candidates share identical values across all 27 pair-history columns in about 88.7% of queries; pair history alone scores 53.29% AP, yet removing it still costs 2.11 points because it breaks ties on the remaining queries and separates scores across queries within each batch.” 支持：ML1M 上约 88.7% 查询正负候选在 27 个成对历史列上相同，成对历史单独 53.29% AP，移除仍损失 2.11 点。
- **[S16]** §5.1 When the same pair has little history 段 — “Removing indirect links costs 8.74 points on ML1M and 7.39 points on MOOC, showing that earlier contacts with other targets provide crucial evidence when direct pair history is absent.” 支持：移除间接链接在 ML1M 损失 8.74 点、MOOC 损失 7.39 点。
- **[S17]** §5.2 Separating the input from the learner 段 — “Fixing the detailed tree, pairing it with a compact CfC rather than a compact tree adds 0.36 points of mean inductive AP; fixing both learner types, giving CfC the compact view rather than the detailed one adds 0.31 points.” 支持：详细树配紧凑 CfC 比配紧凑树多 0.36 点；CfC 用紧凑视图比详细视图多 0.31 点。
- **[S18]** §5.2 Separating the input from the learner 段 — “On Brain, validation assigns 75% weight to the compact CfC across all three seeds, raising AP from 68.11% (both detailed) to 69.89%.” 支持：Brain 上验证给紧凑 CfC 75% 权重，AP 从 68.11% 升到 69.89%。
- **[S19]** §5.2 Separating the input from the learner 段 — “Validation weighting is essential to realize this gain: under equal weights the gap between input choices shrinks to 0.029 points, whereas with validation weighting the compact variant wins on six of 14 graphs, combining both predictors in 30 of 42 runs and selecting a single predictor in the remaining 12.” 支持：等权时输入选择差距缩到 0.029 点；验证加权下紧凑变体 6/14 图胜出，30/42 次运行组合两者。
- **[S20]** §4.3 Runtime Breakdown and Stage-Level Cost 第 2 段 — “Across the 14 graphs, this parallel minimum averages 216.67 seconds (median 216.12 seconds), ranging from 17.37 seconds on Amazon to 473.99 seconds on GDELT.” 支持：理论并行关键路径时间平均 216.67 秒、中位 216.12 秒，范围 17.37 到 473.99 秒。
- **[S21]** §4.3 Runtime Breakdown and Stage-Level Cost 第 4 段 — “Figure 3 further decomposes the recorded stage durations under a full-serial upper bound (summing every stage sequentially without parallelism): the median is 255.03 seconds and the mean is 287.59 seconds (19.68 seconds on Amazon to 631.98 seconds on Stack-U), where shared work accounts for 69.4%, the attribute branch averages 40.41 seconds, and validation selection averages only 1.34 seconds.” 支持：全串行上界中位 255.03 秒、均值 287.59 秒，共享工作占 69.4%，属性分支平均 40.41 秒，验证选择平均 1.34 秒。
- **[S22]** §4.1 Evaluation Protocol 第 2 段 — “Events are split chronologically into 70% training, 15% validation, and 15% testing. We sample nodes active in the latter two periods, mask 10% of the node population, and remove training events involving them.” 支持：时间划分 70%/15%/15%，掩码 10% 节点并移除其训练事件。
- **[S23]** §4.1 Evaluation Protocol 第 3 段 — “Because model development used these graphs, the three seeds measure sensitivity to resampling within the benchmark rather than out-of-benchmark generalization.” 支持：三个种子衡量基准内重采样敏感性，不是基准外泛化。
- **[S24]** §4.2 All test events 段 — “Because the transductive and inductive sets overlap, their gap does not isolate the effect of unseen nodes alone.” 支持：归纳与直推集合重叠，差距不隔离未见节点效应。
- **[S25]** §6 Discussion and Conclusion 第 2 段 — “Finally, in settings with dynamically changing negative samples or full-catalog retrieval, storing a dense precomputed row for every candidate pair may be impractical; our sampled-negative protocol evaluates neither full-catalog retrieval quality nor catalog maintenance cost.” 支持：动态负样本或全目录检索下稠密预计算行可能不实用，论文不评估全目录检索质量与目录维护成本。
- **[S26]** §4.3 Runtime Breakdown and Stage-Level Cost 第 3 段 — “Because the two sets of records come from different hardware environments and implementations, these ratios reflect practical end-to-end cost differences rather than a same-machine microbenchmark.” 支持：运行时间比率是跨硬件跨实现的端到端成本差异，不是同机微基准。
- **[S27]** §3.2 Learning from Two Views 第 2 段 — “The detailed vector contains 238–617 columns depending on available attributes, and a LightGBM predictor (Ke et al., 2017) learns combinations over all columns to return a score $T$.” 支持：详细视图 238–617 列，LightGBM 返回分数 T。
- **[S28]** §3.2 Learning from Two Views 第 2 段 — “A second predictor reads a compact 122-column subset of the same row (per-family column counts are listed in Appendix C), retaining summary measures such as transition probabilities while omitting many individual attribute coordinates” 支持：紧凑视图固定 122 列子集。
- **[S29]** §3.2 Learning from Two Views 第 4 段 — “To combine the detailed score $T$ and compact score $C$ into a single base score, we choose a scalar weight $\rho\in[0,1]$ on validation data and compute” 支持：验证集选 ρ ∈ [0,1] 合成 T 与 C。
- **[S30]** §3.3 Combining the scores 段 — “We select weights on validation data and set an inactive contribution’s weight to zero, then adjust for repeated interactions and apply a small linear correction using the signed contributions to the score (Appendix A).” 支持：验证集选权重、不活跃贡献置零、重复交互调整与小型线性校正。
- **[S31]** §3.1 Comparisons Computed Before Fitting 第 1 段 — “For each query $(u,v,t)$ , we construct a feature vector $\mathbf{x}$ from $\mathcal{H}_{c}$ by scanning events in chronological order and emitting features before admitting the next block of feedback.” 支持：按时间顺序扫描事件，在纳入下一块反馈之前输出特征。
- **[S32]** §3.1 C. Indirect links 段 — “Formally, let $o_{ij}$ and $a_{ij}$ count outgoing and incoming interactions with $j$ among the 32 most recent records of $i$ ; we summarize these two pathways as” 支持：间接链接在节点最近 32 条记录内统计出/入交互。
- **[S33]** §3.3 Recent source-preference matching 段 — “For the source’s last $k\leq 12$ interactions, let $\mathbf{e}_{i}$ concatenate the partner and event attributes, with $i=0$ denoting the most recent.” 支持：源偏好分支取最近 k ≤ 12 次交互，i=0 为最近。
- **[S34]** §3.3 Neighbor-attribute matching 段 — “When node attributes are available, we retain up to 12 recent neighbors on each side and apply two gated updates conditioned on the other node’s attributes to produce a neighbor-attribute matching representation $\mathbf{z}$” 支持：邻居属性分支双方各保留最多 12 个近期邻居，做两次门控更新。
- **[S35]** §3.4 Cost of Reuse 段 — “For $N$ fixed training candidates and $d$ features, storing dense rows requires $O(Nd)$ values, and the compact view selects columns without a second graph traversal.” 支持：稠密行存储 O(Nd)，紧凑视图选列不需第二次图遍历。
- **[S36]** Appendix A Validation choices 段 — “To decide whether each branch is active, we compare $b+\alpha\Delta_{A}$ and $b+w_{g}(H-b)$ separately against $b$ and retain a branch only when its gain exceeds 0.10 validation AP points under the same threshold on every graph.” 支持：分支保留阈值：验证 AP 增益超过 0.10 点，所有图同一阈值。
- **[S37]** Appendix A Baseline inputs 段 — “On Cora, TCSD skipped all training batches because its target-conditioned history requirement was unmet, so we omit that entry and its all-graph mean.” 支持：TCSD 在 Cora 上跳过所有训练批次，该条目和全图均值被省略。
- **[S38]** Appendix D Accounting for reuse 段 — “On Cora and the two Stack graphs we reuse earlier verified equivalent feature, validation, and inference timings, while the other eleven use reconstructed features and replayed predictions.” 支持：Cora 和两个 Stack 图复用早先验证过的等价计时，其余 11 图用重建特征和重放预测。
- **[S39]** Appendix D Accounting for reuse 段 — “Archived DyGFormer times were recorded under separate hardware environments and do not consistently include preprocessing, so the Ratio column compares our complete parallel critical-path time against partial archived DyGFormer time across recorded implementations rather than a single-machine microbenchmark” 支持：归档 DyGFormer 时间来自不同硬件环境且不一致包含预处理，比率不是同机微基准。
- **[S40]** §6 Discussion and Conclusion 第 1 段 — “Pairing a detailed tree with a compact view recovers a meaningful share of decisions lost during feature expansion, while the benefits of neural matching concentrate on a small subset of attribute-rich graphs” 支持：双视图恢复特征扩张丢失的决策，神经匹配收益集中在少数属性丰富的图。
- **[S41]** §6 Discussion and Conclusion 第 2 段 — “Because the base predictors alone reach within 0.46 points of full inductive AP and 0.11 points of full transductive AP on average, they provide a strong, low-overhead starting point under tight compute budgets, though averages understate the cost of dropping learned matching on Cora, Stack-E, and Stack-U.” 支持：基预测器平均距完整模型仅 0.46 点归纳 AP、0.11 点直推 AP，但平均值低估了在 Cora、Stack-E、Stack-U 上放弃匹配的代价。
- **[S42]** §4.2 Different sources of improvement 段 — “On Stack-E, by contrast, the base score trails DyGFormer by 1.73 points, whereas adding learned matching and score correction moves it 0.40 points ahead.” 支持：Stack-E 上基分数落后 DyGFormer 1.73 点，加学习匹配和校正后领先 0.40 点。
- **[S43]** §4.2 Overall performance 第 1 段 — “Even a post-hoc oracle reference taking the highest external AP separately on each graph averages 86.89%.” 支持：事后 oracle 参考（每图取最高外部 AP）平均 86.89%。
- **[S44]** §4.3 Runtime Breakdown and Stage-Level Cost 第 3 段 — “For reference against a strong neural sequence baseline, archived first-seed DyGFormer runs (covering training, validation, and testing, without consistently including preprocessing) average 16,898.58 seconds (281.64 minutes) per graph across the same 14 graphs.” 支持：归档 DyGFormer 首种子运行平均 16,898.58 秒/图，不一致包含预处理。
- **[S45]** §4.3 Runtime Breakdown and Stage-Level Cost 第 1 段 — “Our timing audit accounts for feature construction, model fitting, validation selection, and both test passes (including branches that validation ultimately excludes, such as the 31.61-second attribute branch on Brain).” 支持：计时审计包含特征构造、模型拟合、验证选择、两次测试，以及验证最终丢弃的分支（如 Brain 31.61 秒属性分支）。

**论文自述局限**

- 模型开发使用了这 14 个图，三个种子衡量的是基准内重采样敏感性，不是基准外泛化。
- 归纳与直推测试集合重叠，两者的差距不能单独隔离未见节点的影响。
- 在负样本动态变化或全目录检索场景下，为每个候选对存储稠密预计算行可能不实用；论文的采样负样本协议既不评估全目录检索质量，也不评估目录维护成本。
- 运行时间对比中，LightTGL 与归档 DyGFormer 来自不同硬件环境和实现，归档 DyGFormer 时间不一致地包含预处理，比率反映实际端到端成本差异而非同机微基准。
- 联合移除两个匹配分支不能把增益归因到单个分支；验证增益不总能迁移（DBLP 上完整模型低于无匹配对照 0.15 点）。
- 平均增益低估了在 Cora、Stack-E、Stack-U 上放弃学习匹配的代价。

**建议后续验证**

- 在动态负样本或全目录检索设定下验证稠密预计算行的存储与更新代价，以及检索质量是否保持。
- 在同一硬件、同一实现下做 LightTGL 与 DyGFormer 的严格同机运行时间对比，消除跨环境比较的混杂。
- 在未参与模型开发的基准外图上验证 89.68% 归纳 AP 与 77.99 倍时间缩减是否可复现。
- 分别移除源偏好分支和邻居属性分支，量化两个学习匹配分支各自的净贡献。
- 对紧凑视图 122 列做逐组或逐列消融，确认 81/24/8/9 的列组分配是否必要。
- 在归纳与直推集合不重叠的协议下重新评估，隔离未见节点效应。
- 在无节点属性但结构复杂的图上验证“纯结构证据已被预计算基预测器捕获”的结论是否普遍成立。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47049/fig-01.png)

*图 1：Figure 4: Four families of comparisons under the same tree learner. Left: inductive AP using one family alone. Right: full-tree AP minus AP after removing that family and refitting (negative entries indicate removal helped). The bottom row averages all 14 graphs. ｜ 出处：https://arxiv.org/html/2612.47049v1/families.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47049/fig-02.png)

*图 2：Figure 7: Complete 14-graph feature-removal atlas paired with learned matching gains. Left: inductive AP drop after removing each feature family (grouped into attribute-dominated, indirect-link-dominated, and activity/pair-dominated regimes). Right: corresponding inductive AP gain from learned matching (LightTGL minus no-matching control), showing that the three graphs with the largest attribute drop (Cora, Stack-E, Stack-U) are precisely the three graphs where learned matching yields its largest gains. ｜ 出处：https://arxiv.org/html/2612.47049v1/reversals_atlas.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
