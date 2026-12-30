# Synthetic Corpus Callosum: Generative Affine Relays Beyond Plato's Key and the Rank of the World Conjecture

> 单篇精读 · SINGLE

**核心主张：**一个静态仿射矩阵把两个冻结LLM接成可自主推理的生成器，并据此提出“世界秩”猜想。

- 作者：Zida Liang、Wencai Ye、Wenjin Wu、Peng Jiang
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.LG
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47086v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

这篇论文关心一个很实际的问题：我们能不能在不改动任何一方权重的前提下，把两个独立训练、家族/分词器/注意力架构都不同的冻结语言模型“接”成一个能自己写答案的生成器？现有可解释性工具大多通过局部探针或单行为干预来观察模型，材料开篇即指出这类方法“making it difficult to study how a model's entire latent space supports ongoing computation”。如果只做单点事实替换，我们看到的只是某个 token 上的局部对齐；如果能让一个静态矩阵支撑整段自回归生成，那它就成了一个能直接检验“两个模型共享潜在空间”的因果工具。

为什么值得读：论文把“模型拼接（model stitching）”从“给文本打分/做选择题”推进到“闭环自主生成”，并在此过程中给出两个可检验的副产品。第一，它把 Plato's Key 的单点事实替换纳入自己的仿射族，作为单位置特例；第二，它把训练好的矩阵 $W$ 当作因果仪器，通过删方向、截秩、低秩重嵌入来探测跨模型共享子空间的维度，并提出一个可证伪的“Rank of the World”猜想。材料明确说，闭环生成比“给文本打分”苛刻得多，因为“every generated token feeds back into the donor, so small interface errors rapidly compound into collapse”。

需要先划清边界：论文的旗舰实验集中在 30B 级跨家族、跨分词器、稠密 Base 与混合注意力 Chat 的配对，以及 3–8B 的小规模配对；它没有声称在所有模型对上都能无损生成。材料在附录里也记录了若干早期纯 KL 跨家族配对仍然脆弱、长文写作与指令遵循存在差距、朴素三模型共享空间在留出方向上失败。读这篇论文时，应把“一个矩阵能撑起闭环生成”与“所有模型对都能这样接”分开看。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于 LLM 基础研究里的“跨模型表示对齐 / 模型拼接 / 可解释性因果干预”这条线，同时与 Platonic Representation Hypothesis（PRH）和 Linear Representation Hypothesis（LRH）的实证检验直接相关。任务设定可以概括为：给定一个冻结的供体模型 $\mathcal{D}$ 的前 $i$ 层和一个冻结的读者模型 $\mathcal{R}$ 的后 $j$ 层，只训练一个静态仿射映射 $(W,b)$，让复合系统在读者词表下完成从提示到答案的完整自回归生成。

*任务输入、输出与成功标准（据材料 §3 与 §3.3）*

| 要素 | 设定 |
| --- | --- |
| 输入 | 读者分词器 $\tau_R$ 切分的提示；供体分词器 $\tau_D$ 仅用于内部前缀 |
| 可训练参数 | 仅 $W\in\mathbb{R}^{d_R\times d_D}$ 与 $b\in\mathbb{R}^{d_R}$；两个骨干完全冻结 |
| 输出 | 读者词表上的逐 token 自回归生成；每个生成 token 再喂回供体 |
| 成功标准 | 在阅读与多步数学等基准上按完整生成答案评分，无法解析的响应计为错误 |
| 关键约束 | 严格因果：$x_t$ 不得依赖 $r_t$ 之后的字节；跨分词器时尤其如此 |

材料把“自主生成（autonomous generation）”定义为：两个冻结模型片段加一个固定仿射映射，仅凭提示和自身输出产生每一个下一个 token，不需要任一完整模型提供或纠正 token。这个定义很重要，因为它排除了“读者模型自己解码、只在某一步注入供体状态”的混合方案；论文在附录 E.3 里正是用这一点把自己与 PLatour、TransLatent 等“预填充注入、完整读者解码”的工作区分开。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在两处。第一处是“评估方式”：此前的仿射解码器拼接主要在给定文本、困惑度或多选题选择上评估，材料说它们“evaluated mainly on supplied text, perplexity, or multiple-choice selection”，或者“degraded sharply below their donors on free generation”。第二处是“训练目标”：近期的跨模型 LLM 拼接大多退回闭式隐状态 MSE、ridge 或 Procrustes 对齐，以避免通过上层解码块反传，或者依赖硬标签交叉熵。材料在 §3.2 给出同一切点（Llawen $14\to 8$）的对照：隐状态 MSE、ridge、正交对齐、硬标签输出交叉熵在严格答案抽取下，生成的 SQuAD、GSM8K、MATH-500 全部为 0.0%，尽管 MSE 在多选题 HellaSwag 上还能保留 65.4%。

**前作/既有路线及其局限（据材料 §1、§2、§3.2、§E.3）**

- 被动相似度与辅助探针（CKA、SAE 对齐统计等）：只比较激活空间，不验证实时多步计算；材料称其为“passive similarity metrics that do not verify live multi-step computation”。
- 单点因果干预（Patchscopes、DAS、Plato's Key）：只在单个实体 token 上做替换或读出，不覆盖整段序列的闭环生成。
- 闭式隐状态对齐拼接（MSE/ridge/Procrustes）：材料报告在严格抽取的自主生成上得 0.0%，且并发 ridge 链在多选题上低于单个供体、未报告生成答案基准。
- 硬标签交叉熵拼接（如 StitchLLM 路线）：材料在同一对照中同样得 0.0%。
- 预填充注入/完整读者解码（PLatour、TransLatent 等）：读者下层仍在，$(W,b)$ 不是每个生成 token 的唯一通道。
- 并发工作 Fung & Heidari：会微调供体与接收方权重，不是严格冻结的非侵入式工具；iKey 侧重无配对旋转恢复与短补全，未做 30B 多步推理基准。

> **缺口一句话**
>
> 现有跨模型拼接要么只做单点/打分评估，要么用隐状态回归训练，导致在“两个骨干都冻结、读者下层被移除、每个生成 token 都要穿过同一个静态矩阵”的闭环设定下无法维持自主多步生成；材料把这一缺口归因于监督目标选错，而不是矩阵表达能力不够。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的改动点非常集中：不改模型结构、不加非线性连接器、不微调骨干，只改“用什么目标来训练这个静态仿射矩阵”。为什么改这里而不是别处？材料给出的推理链是：两个骨干冻结时，单个静态仿射映射无法通过形变供体流形来消除欧氏失配；如果直接用各向同性 MSE/ridge/Procrustes 回归原始隐状态，映射会把容量花在高方差、不可对齐的表面 nuisance 方向上，同时违背读者模型的非欧因果几何。材料引用 JEPA 的类比：原始观测含不可预测的高方差细节，像素空间 MSE 会失败；下一 token 预测模型同样把不可对齐的表面 nuisance 装进激活，因此隐状态 MSE 是在潜在空间里重演同一失败。

> **改动逻辑：把监督从“坐标接近”换成“行为等价”**
>
> 论文用读者模型完整下一 token 分布的前向 KL 来监督 $(W,b)$，并让梯度穿过冻结的读者后缀回到 $(W,b)$。这样，映射只需要在“会影响读者预测的方向”上对齐，即材料所说的 output-sensitive behavioral quotient，而不必在原始欧氏坐标上接近。材料给出的直接证据是：在 64 条配对颜色提示上，Llawen 映射后的状态与原生 Qwen3.5 激活平均余弦相似度只有 0.559（平均相对误差 1.066），却仍能维持多步自主生成。换句话说，功能兼容与欧氏接近被解耦了。

> **借力点、代价与适用边界**
>
> 借力点有两个：一是冻结读者后缀本身提供了“输出诱导几何”，KL 梯度天然把映射拉向读者真正敏感的子空间；二是严格因果的跨分词器对齐规则让训练与推理走同一条因果轨迹，支持全位置 KL 监督且无需 KV 回滚。代价是：需要把梯度反传穿过读者上层块，计算开销高于闭式对齐；跨分词器时还要处理字节级对齐与聊天特殊 token 的匹配。适用边界：材料显示纯 KL 在若干早期跨家族配对上仍脆弱，聊天模板不匹配会导致提前终止，长文写作与指令遵循仍有明显差距；GRPO 在小规模上能改善抽取，但在大规模上可能过拟合格式并损害数学准确率，因此论文把纯 KL 作为主范式。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法可以拆成三件事：接口怎么定义、跨分词器怎么保持严格因果、$(W,b)$ 用什么目标训练。外部接口完全在读者词表下工作：读者分词器切分提示并生成每个输出 token，供体分词器只在前缀内部使用。对每个读者 token $r_t$，桥把供体的一个状态 $x_t$ 经共享仿射层 $z_t=Wx_t+b$ 映射后，把 $z_{1:t}$ 送入冻结的读者后缀（含最终归一化与输出头），得到下一 token 分布 $q_t$。只有 $W$ 和 $b$ 被训练。

*输入与输出（据材料 §3.1）*

| 环节 | 内容 |
| --- | --- |
| 输入 | 读者 token 序列 $r_1,\dots,r_T$ 及其原始 UTF-8 字节 $s_t$ |
| 供体侧 | 按严格因果规则得到每个读者 token 对应的供体状态 $x_t$ |
| 桥 | $z_t=Wx_t+b$，$W\in\mathbb{R}^{d_R\times d_D}$，$b\in\mathbb{R}^{d_R}$ |
| 读者侧 | 冻结后缀 $\mathcal{R}_{>j}$ 接收 $z_{1:t}$，输出 $q_t=\operatorname{softmax}(\mathcal{R}_{>j}(z_{1:t})_t)$ |
| 训练信号 | 与完整读者下一 token 分布 $p_t$ 的前向 KL |

**操作步骤**

1. **选切点 $(i,j)$**：在 $(i,j)$ 网格上用轻量桥在留出验证集上筛 KL，偏好“供体早到中段、读者早到中段”的切点；材料举例 30B 模型用 $30\to 32$（60/64 层），Llawen 用 $14\to 8$。
2. **严格因果跨分词器对齐**：统一方案（30B 跨分词器桥使用）：把每个读者 token 的原始字节 $s_t$ 独立用供体分词器切成片段 $u_t$，禁止跨读者 token 边界合并，部分 UTF-8 字符用字节回退；把所有片段拼成一个连续因果序列 $U$，供体跑一次不中断的前向并跨片段缓存 KV，只把每组最后一个状态 $x_t$ 送过桥。
3. **用输出 KL 蒸馏 $(W,b)$**：对位置集合 $C$ 上的每个位置，最小化 $D_{\mathrm{KL}}(p_t\|q_t)$，梯度穿过冻结读者后缀只更新 $(W,b)$。聊天模板读者需要训练与推理匹配特殊 token 处理，并在 KL 蒸馏中加入聊天格式数据。
4. **校准初始化与可选第二阶段**：从配对激活初始化时排除 token 位置 0，避免首 token 极端值主导初始奇异谱；小规模跨家族配对可选 GRPO 第二阶段改善抽取，但论文主范式是纯 KL。

**公式**

```text
$\mathcal{L}_{\rm KL}=|C|^{-1}\sum_{t\in C}D_{\mathrm{KL}}(p_t\|q_t)$
```

**白话：**白话解释：$p_t$ 是完整读者模型在位置 $t$ 的下一 token 分布，$q_t$ 是经桥接后读者后缀给出的分布，$C$ 是被监督的位置集合（统一对齐方案下为全部位置 $1,\dots,T$）。整体就是让桥接系统的输出分布尽量贴近完整读者，而不是让隐状态在欧氏空间里接近。

**公式**

```text
$k_t=\sum_{\ell=1}^{t}|u_\ell|,\qquad x_t=\mathcal{D}_{\leq i}(U)_{k_t}$
```

**白话：**白话解释：$u_\ell$ 是第 $\ell$ 个读者 token 的字节被供体分词器切出的片段序列，$|u_\ell|$ 是片段数；$k_t$ 是到第 $t$ 个读者 token 为止累计的供体片段数；$x_t$ 是供体前 $i$ 层在连续序列 $U$ 的第 $k_t$ 个位置上的状态。它保证 $x_t$ 只依赖 $r_t$ 及之前的字节，不泄漏未来字节。

> **贯穿例子：读者 token “1, 0, _days” 如何过桥**
>
> 材料 Figure 1 的例子：读者 token 1、0、_days 分别被供体分词器切成 1、0、_da、ys。数字保持不合并以维持轨迹连续；中间片段 _da 留在供体 KV 缓存里但不送过桥；只有每组最后一个状态 $x_1,x_2,x_3$ 穿过 $(W,b)$ 进入读者后缀。因为追加新读者 token 从不修改之前的供体 token，训练与推理走完全相同的因果轨迹，无需 KV 回滚，也自然支持全位置 KL 监督。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：旗舰结果是 30B 级跨家族、跨分词器、稠密 Base 与混合注意力 Chat 的纯 KL 桥（零 RL），以及 4B 与 27B 跨规模、匹配非思考聊天协议的纯 KL 桥。评估包括 ARC、HellaSwag、WinoGrande、LAMBADA、SQuAD、GSM8K、SVAMP、MATH-500 的生成答案准确率，以及 GPQA Diamond 的单序/四序/一致性。材料强调“无法解析的响应计为错误”。

*旗舰纯 KL 桥与原生端点（准确率 %，据材料 Table 1）*

| 系统 | SQuAD | GSM8K | SVAMP | MATH-500 |
| --- | --- | --- | --- | --- |
| Gemma-4 31B（原生 Base） | 84.8 | 87.3 | 85.1 | 41.2 |
| Gemma-4 31B → Qwen3.8 27B（30→32，KL） | 80.8 | 82.2 | 82.8 | 35.0 |
| Qwen3.8 27B → Gemma-4 31B（32→30，KL） | 74.2 | 58.2 | 61.4 | 15.6 |
| Qwen3.5 4B（原生 Base） | – | 87.3 | 88.1 | 77.0 |
| Qwen3.8 27B（原生 Chat） | – | 97.0 | 95.5 | 84.8 |
| 4B → 27B（16→32，response-KL） | – | 93.8 | 94.1 | 75.8 |
| 27B → 4B（32→16，base KL） | – | 50.6 | 64.3 | 36.6 |

数字解读：Gemma-4 31B → Qwen3.8 27B 在 SQuAD、GSM8K、SVAMP 上保留了供体生成准确率的 94–97%（材料原文“preserves 94–97% of the donor’s generated accuracy”），MATH-500 为 85%；在 GPQA Diamond 上单序准确率 42.9% 与原生 Gemma-4 的 42.9% 持平，但四序一致性更低（14.1% 对 19.7%）。反向 27B → Gemma-4 明显更弱（GSM8K 58.2% 对 87.3%），说明方向不对称。跨规模 4B → 27B 在匹配聊天协议下 GSM8K 93.8% 高于 4B 供体的 87.3%，SVAMP 94.1% 高于 88.1%，MATH-500 75.8% 接近 27B 的 84.8%；LiveCodeBench 为 31.3% 对 4B 的 21.9%（配对 95% CI 含零），IFEval 59.3% 明显低于 27B 的 83.2%。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“30B 跨家族纯 KL 桥在阅读与多步数学上接近供体”的结论；S2 支持“跨规模 4B→27B 在匹配聊天协议下超过 4B 供体”的结论；S3 支持“GPQA 单序持平但跨序一致性下降”的结论。

> **读数字前先看条件**
>
> 这些数字不是同一协议下的横向排名。Table 1 上半是 Base 原始文本协议，下半是 Qwen3.8-27B 的非思考聊天协议；GPQA 是原始文本似然评分，不是生成答案。材料还明确提示：在 60 条 RULER 风格长上下文检索上，原始文本评分给出原生 Qwen 31.67% 对 Gemma→Qwen 100%，而调整提示格式后翻转为 100% 对 50%，说明协议变化可以反转相对排名。此外，4B→27B 的 IFEval 与 LiveCodeBench 仍明显低于 27B，不能把“接近原生”推广到所有任务。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **训练目标对照（同一切点 Llawen 14→8）** ｜ 状态：已报告
  - 设置：两个原生基线加八种桥条件：随机正交、中心化 ridge、中心化正交、隐状态 MSE、输出 CE、输出 KL、输出 KL+GRPO 等
  - 结果：隐状态 MSE、ridge、正交、硬标签输出 CE 在严格抽取的生成 SQuAD/GSM8K/MATH-500 上均为 0.0%；输出 KL 为 11.7/29.9/7.8，KL+GRPO 为 81.0/48.4/14.8
  - 判断：输出分布 KL 是让闭环生成成立的关键；但材料注明各配方监督密度与优化预算不同，因此只作为经验配方对照
- **非线性连接器（零初始化残差 MLP）** ｜ 状态：已报告
  - 设置：在仿射父桥上叠加零初始化残差 MLP，Llama→Qwen 18→18 匹配 1,000 批；另有 Qwen3 8B→4B 对照
  - 结果：验证 KL 无增益（0.256497/0.257875 仿射 vs 0.256998/0.257922 MLP）；Qwen3 8B→4B 上仿射在测试 KL 与 GSM8K 上更优
  - 判断：在测试设定下，单个静态仿射映射已足够，非线性连接器没有带来可测收益
- **位置 0 校准排除** ｜ 状态：已报告
  - 设置：从配对激活初始化 $(W,b)$ 时排除 token 位置 0，其余训练与推理不变
  - 结果：初始第一奇异轴能量从 99.145% 降到 1.662%；重训后 Qwen3.5→Llama 的 SQuAD 精确匹配从 5 升到 129/480，Qwen3.5→SmolLM3 从 6 升到 271/480
  - 判断：首 token 极端值会主导初始奇异谱；排除它是有效的校准异常值缓解，但材料明确不声称证明了特定注意力汇机制
- **GRPO 第二阶段** ｜ 状态：已报告
  - 设置：在 KL 蒸馏后对同一 $(W,b)$ 做 GRPO 更新；小规模 Llawen 与大规模 Qwen3.8-27B→Qwen3.5-4B 对照
  - 结果：Llawen 上严格格式 SQuAD/GSM8K 提升，但放宽抽取后 KL 桥已能到 60.4% vs GRPO 81.0%；大规模 1,024 步 GRPO 使 GSM8K 从 51.18% 降到 12.89%
  - 判断：GRPO 的收益部分来自格式，且在大规模上可能过拟合或任务间权衡；论文因此以纯 KL 为主范式
- **聊天特殊 token 处理与聊天数据混合** ｜ 状态：已报告
  - 设置：Qwen3.8-27B 非思考聊天协议下，比较原始 base KL、混合 10% 聊天前缀、混合 10% 聊天响应，以及推理时修补单个固定结束状态
  - 结果：原始 base KL 立即终止于 0.00%；混合聊天响应达到 93.78% GSM8K、94.10% SVAMP、75.80% MATH-500，且无需运行时修补
  - 判断：训练与推理的特殊 token 处理匹配、以及聊天分布暴露，是跨聊天协议桥接的必要条件
- **切点层选择** ｜ 状态：已报告
  - 设置：在 $(i,j)$ 网格上用轻量桥筛验证 KL；Llawen 有 $3\times 3$ 切点扫描，30B 用 $30\to 32$
  - 结果：多个供体-读者层组合可桥接，但极端浅供体/深读者 $7\to 24$ 在四个生成任务上均为 0.0%；材料偏好早到中段读者切点
  - 判断：切点选择对生成能力影响很大，轻量 KL 筛选可作为候选切点的初筛，但不等于证明自主生成
- **跨分词器对齐规则（逐片段因果 vs 因果前缀重分词）** ｜ 状态：材料缺失
  - 设置：统一方案 Eq.1 用于 30B 跨分词器桥；早期小规模用 Eq.2 因果前缀重分词
  - 结果：材料描述了两种规则的机制差异与训练/推理轨迹差异，但未在同一模型对上给出两种规则的直接对照数字
  - 判断：现有材料不足以判断两种对齐规则在同等条件下的优劣
- **30B 规模端到端低秩重嵌入扫描** ｜ 状态：未报告
  - 设置：在 30B 桥上做端到端低秩重嵌入的完整秩扫描
  - 结果：材料明确说“full re-embedded sweeps at 30B scale are planned as compute becomes available”
  - 判断：论文未报告 30B 规模的端到端低秩重嵌入完整扫描

分析段落：这些消融共同指向一个结论——在这个闭环设定下，决定成败的不是矩阵的表达能力（加 MLP 无增益），而是监督信号是否对准读者的输出敏感方向（KL 成功、MSE/CE 在严格抽取下失败）。但材料对“为什么 MSE 失败”的归因保持谨慎：它承认历史 MSE/CE 臂与 KL 在监督密度和优化预算上不同，把 Table 5 当作经验配方对照，并把“匹配预算下的解析 vs 包含分解”留作后续工作。另一个值得注意的边界是：位置 0 校准排除被明确报告为“校准异常值缓解”，而不是对注意力汇机制的证明。

**论文自述局限（据材料 §6、§B.4、§D.2、§D.3、§E.1）**

- 把 30B 桥扩展到更多未见模型家族、无约束长文写作、以及带规范固定的多伙伴训练，仍是重要技术挑战。
- 若干早期纯 KL 跨家族配对在没有格式对齐时仍然脆弱；长文写作、代码/指令遵循差距、选择顺序一致性被记录为剩余生成边界。
- 朴素三模型共享空间在留出方向上失败（0/480 SQuAD EM），历史闭环路径组合在生成上急剧退化；论文未设计规范固定或多伙伴训练目标。
- PRH 范围边界：旗舰桥连接的是共享下一 token 目标与网络规模文本语料的模型；跨模态视觉桥依赖多模态监督的供体，尚未测试独立单模态视觉-语言收敛。
- LRH 范围边界：仿射桥的存在不证明稀疏、非负、单义原子特征分解，也不能排除被线性嵌入低维子空间的多维非线性特征。
- 后验截秩给出的是上界而非最小秩下界；30B 规模端到端低秩重嵌入完整扫描尚未完成。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 一个静态仿射映射 $z_t=Wx_t+b$ 可以在两个骨干完全冻结的前提下，跨家族、分词器、注意力架构和最高 31B 规模，支撑闭环自主生成。
- 在 30B 跨家族纯 KL 桥（Gemma-4 31B → Qwen3.8 27B）上，SQuAD、GSM8K、SVAMP 保留供体生成准确率的 94–97%，MATH-500 为 85%；GPQA Diamond 单序准确率与原生 Gemma-4 持平（42.9%），但四序一致性更低。
- 在匹配聊天协议下，4B → 27B 的 response-KL 桥在 GSM8K 与 SVAMP 上超过 4B 供体，MATH-500 接近 27B，但 LiveCodeBench 与 IFEval 仍明显低于 27B。
- 生成桥零样本泛化到未见语言与视觉输入，并在无交换监督下把 Plato's Key 的单点事实替换作为特例纳入；30B 桥上事实重定向 42.6%，接近专门拟合的旋转 44.2%。
- 把 $W$ 当因果仪器：删除 64 个几何对齐方向使 30B 事实交换从 42.6% 降到 1.8%，而能量匹配的随机删除保持 41.79%；端到端秩 64 重嵌入（2.5% 宽度）在 Qwenlet 上达到 66.4% SQuAD 与 58.6% GSM8K。
- 据此提出可证伪的 Rank of the World 猜想：共享世界表示即使本质非线性，也可线性嵌入紧凑、按任务分层的线性环境子空间；若重嵌入秩随宽度线性增长，则两种形式均被证伪。

**结论成立的条件**

- 两个骨干必须冻结，且读者下层被移除，$(W,b)$ 是每个生成 token 的唯一通道；这与“预填充注入、完整读者解码”的方案不同。
- 跨分词器时必须使用严格因果对齐，训练与推理走同一因果轨迹；聊天模板读者需要训练与推理的特殊 token 处理匹配，并暴露聊天分布。
- 主结果依赖纯 KL 蒸馏；GRPO 只在小规模上作为可选阶段，大规模上可能过拟合格式并损害数学准确率。
- 数字受评估协议影响很大：Base 原始文本协议与聊天协议不可直接横比；GPQA 是似然评分而非生成答案；提示格式变化可以反转相对排名。
- 低秩结论区分“后验截秩”（给出上界）与“端到端重嵌入”（可显著更强）；30B 规模端到端扫描尚未报告。

**仍不确定或未覆盖的部分**

- 30B 规模端到端低秩重嵌入的完整秩扫描尚未完成；最小可泛化秩随宽度的缩放规律（次线性还是饱和）仍是开放经验问题。
- 朴素多模型共享空间在留出方向上失败，闭环路径组合退化；如何做规范固定或多伙伴训练尚未解决。
- 长文写作、代码/指令遵循、选择顺序一致性等生成边界仍存在；材料认为部分可能源于蒸馏语料覆盖不足，但未验证。
- 独立单模态视觉-语言收敛、以及更广泛领域（具身、音频、生物神经记录）的 PRH 检验尚未进行。
- MSE/CE 与 KL 的对照在监督密度和优化预算上不匹配；“匹配预算下的解析 vs 包含分解”留作后续工作。

> **带走一句话**
>
> 这篇论文的核心不是“一个矩阵能接两个模型”，而是“在冻结骨干的闭环生成里，监督输出分布比回归隐状态更对路”；由此得到的矩阵既是可用的生成接口，也是探测跨模型共享子空间维度的因果仪器，但它的结论带着协议、切点、分词器对齐和规模扫描的明确条件。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §3.3 第 1 条要点 — “Joining dense Gemma-4-31B (Base) to hybrid-attention Qwen3.8-27B (Chat) with a single affine map and zero RL preserves 94–97% of the donor’s generated accuracy across SQuAD, GSM8K, and SVAMP (and 85% on MATH-500)” 支持：30B 跨家族纯 KL 桥在阅读与多步数学上接近供体生成准确率。
- **[S2]** §3.3 第 2 条要点 — “the response-KL 4B $\to$ 27B relay outperforms the 4B donor on GSM8K (93.8% vs. 87.3%) and SVAMP (94.1% vs. 88.1%), scores 75.8% vs. 77.0% on MATH-500” 支持：跨规模 4B→27B 在匹配聊天协议下超过 4B 供体并接近 27B 的算术表现。
- **[S3]** §3.3 第 1 条要点 — “while matching native Gemma-4’s single-order likelihood accuracy on GPQA Diamond (42.9%, with lower cross-order consistency)” 支持：GPQA 单序准确率持平但跨序一致性下降。
- **[S4]** §3.2 输出 KL 与隐状态回归段 — “our historical hidden-state MSE, ridge, orthogonal alignment, and hard-label output cross-entropy recipes (cf. StitchLLM[Hu et al., 2025]) all score 0.0% under strict extraction on generated SQuAD, GSM8K, and MATH-500” 支持：隐状态回归与硬标签交叉熵在严格抽取的自主生成上失败，输出 KL 是使闭环生成成立的关键。
- **[S5]** §3.2 输出 KL 与隐状态回归段 — “Llawen’s mapped states average only 0.559 cosine similarity (1.066 mean relative error) to native Qwen3.5 activations yet sustain multi-step autonomous generation” 支持：功能兼容与欧氏接近被解耦：映射状态不必在原始坐标上接近读者激活。
- **[S6]** §3.1 逐片段因果对齐段 — “only tokenization is independent; the donor runs one unbroken causal forward pass with continuous attention and KV caching across all pieces” 支持：统一跨分词器对齐规则保持严格因果且训练与推理轨迹一致。
- **[S7]** §4.2 包含 Plato's Key 段 — “our 30B Gemma-4 $\to$ 27B pure-KL bridge redirects factual recall in 42.6% of exchanges—nearly matching a dedicated rotation fitted specifically on training subjects (44.2%)” 支持：生成桥零样本包含 Plato's Key 的单点事实替换能力。
- **[S8]** §5.1 方向选择性段 — “at 30B scale, deleting just 1.2% of donor dimensions collapses factual swaps from 42.6% to 1.8%, while all dual-energy-matched random deletions stay near full accuracy” 支持：64 个几何对齐方向承载事实交换的因果杠杆，且不是能量混杂。
- **[S9]** §5.1 低秩重嵌入段 — “a rank-64 bottleneck—just 2.5% of hidden width—already sustains autonomous multi-step generation, recovering 81.7% of full-rank SQuAD reading and 67.9% of GSM8K math on within-family Qwenlet” 支持：端到端低秩重嵌入显示共享线性环境子空间可以远小于后验截秩暗示的维度。
- **[S10]** §A.1 首位置校准排除段 — “Simply excluding token position 0 from initialization calibration—while keeping position 0 and normal BOS rules unchanged during KL training, GRPO, and inference—drops initial first-axis energy from 99.145% to 1.662%” 支持：位置 0 校准排除是有效的初始化异常值缓解。
- **[S11]** §A.2 GRPO 归因与退化边界段 — “running 1,024 GRPO steps on Qwen3.8-27B $\to$ Qwen3.5-4B drops full-dataset GSM8K from 51.18% to 12.89%” 支持：GRPO 在大规模上可能严重过拟合或任务间权衡，支持以纯 KL 为主范式。
- **[S12]** §B.4 GPQA 与 RULER 协议敏感性段 — “raw-text scoring gives native Qwen 31.67% vs. Gemma $\to$ Qwen 100%, whereas adjusting prompt format flips this to 100% vs. 50%” 支持：评估协议变化可以反转相对排名，读数字前必须看条件。
- **[S13]** §6 Limitations and outlook — “Extending 30B relays to additional unseen model families, unconstrained long-form writing, and gauge-regularized multi-partner training (§D.3) remain important technical challenges.” 支持：论文自述局限：更多未见家族、长文写作、多伙伴训练仍是挑战。
- **[S14]** §5.3 Rank of the World 猜想段 — “if re-embedded rank instead scales linearly with width ($\gamma\approx 1$) across deeper cuts and wider models, both forms of the conjecture are falsified.” 支持：Rank of the World 猜想被明确表述为可证伪的开放研究纲领。

**论文自述局限**

- 把 30B 桥扩展到更多未见模型家族、无约束长文写作、以及带规范固定的多伙伴训练，仍是重要技术挑战（§6）。
- 若干早期纯 KL 跨家族配对在没有格式对齐时仍然脆弱；长文写作、代码/指令遵循差距、选择顺序一致性被记录为剩余生成边界（§B.4、§D.2）。
- 朴素三模型共享空间在留出方向上失败（0/480 SQuAD EM），历史闭环路径组合在生成上急剧退化；论文未设计规范固定或多伙伴训练目标（§D.3）。
- PRH 范围边界：旗舰桥连接的是共享下一 token 目标与网络规模文本语料的模型；跨模态视觉桥依赖多模态监督的供体，尚未测试独立单模态视觉-语言收敛（§E.1）。
- LRH 范围边界：仿射桥的存在不证明稀疏、非负、单义原子特征分解，也不能排除被线性嵌入低维子空间的多维非线性特征（§E.1）。
- 后验截秩给出的是上界而非最小秩下界；30B 规模端到端低秩重嵌入完整扫描尚未完成（§5.1、Figure 3 注）。

**建议后续验证**

- 在 30B 规模上完成端到端低秩重嵌入的完整秩扫描，检验最小可泛化秩随模型宽度是次线性增长还是趋于饱和，从而直接检验 Rank of the World 猜想的两种形式。
- 在更多未见模型家族与更深/更浅切点上复现纯 KL 桥，检验“输出 KL 优于隐状态回归”的结论是否跨配对稳健，并做监督密度与优化预算匹配的对照。
- 设计规范固定或多伙伴训练目标，检验三模型共享空间能否在留出方向上恢复，以及闭环路径组合能否维持生成。
- 在独立单模态视觉-语言模型对上测试文本训练的仿射桥，检验 PRH 的跨模态范围边界。
- 对长文写作、代码与指令遵循做针对性蒸馏数据或任务对齐 RL 的对照实验，区分“语料覆盖不足”与“接口容量上限”。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
