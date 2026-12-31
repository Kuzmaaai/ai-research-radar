# Synthetic Corpus Callosum: Generative Affine Relays Beyond Plato's Key and the Rank of the World Conjecture

> 单篇精读 · SINGLE

**核心主张：**一个静态仿射矩阵把两个冻结LLM拼成可自主生成的模型，并据此提出世界秩猜想。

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

这篇论文要回答一个很具体的问题：能不能只用一个静态仿射映射 $z_t=Wx_t+b$，把一个冻结语言模型的早期层接到另一个冻结语言模型的上层，让拼出来的系统像完整模型一样逐 token 自主生成，而不是只在给定文本上打分？作者把这种接口称为 Synthetic Corpus Callosum（合成胼胝体），并把它同时当作解释工具：如果这样一个矩阵能撑住闭环生成，它就能直接干预、删除、截断，用来研究两个模型共享的潜在空间到底有多宽。

为什么值得读：论文把三件事放在同一条证据链上——(1) 跨家族、跨 tokenizer、跨注意力架构、最高 31B 的冻结模型拼接；(2) 用这个接口检验 Platonic Representation Hypothesis（PRH）和 Linear Representation Hypothesis（LRH），并把 Plato's Key 作为单位置特例纳入；(3) 通过方向删除、任务分层和低秩重嵌入，提出可证伪的 Rank of the World 猜想。材料明确说，这些结论是“operational evidence”和“open, falsifiable research program”，不是已证明的定律。

现实背景是：多数可解释性方法要么用被动相似度指标和辅助探针看表示，要么只对单个行为、单个 token 做窄干预，很难检验“整个潜在空间是否在支撑持续计算”。模型拼接（model stitching）本来是功能检验的直接手段，但材料指出，近期跨模型 LLM 拼接大多退回闭式隐藏态 MSE、ridge 或 Procrustes 对齐，主要在给定文本、困惑度或选择题上评估，自由生成会明显退化。论文的切入点正是把评估从“打分”推进到“闭环自主生成”。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

研究线属于 LLM 基础与可解释性交叉：模型拼接 / 跨模型表示对齐 / PRH 与 LRH 的功能检验。任务设定是：给定两个完全冻结的语言模型——供体 $\mathcal{D}$ 的早期层和读者 $\mathcal{R}$ 的上层——只训练一个静态仿射映射 $(W,b)$，让复合系统在读者词表下自主生成完整答案。

*任务输入、输出与成功标准（依据材料 §3 与 §3.1）*

| 要素 | 设定 |
| --- | --- |
| 输入 | 读者 tokenizer $\tau_R$ 切分的 prompt；供体 tokenizer $\tau_D$ 仅用于内部前缀 |
| 可训练参数 | 仅 $W\in\mathbb{R}^{d_R\times d_D}$ 与 $b\in\mathbb{R}^{d_R}$；两个骨干完全冻结 |
| 输出 | 读者词表下的完整生成答案；不可解析的回答计为错误 |
| 成功标准 | 在阅读与多步数学等基准上，用严格答案抽取评估自主生成准确率，并与完整供体/读者比较 |
| 关键约束 | 严格因果：$x_t$ 不能依赖 $r_t$ 之后的字节；训练与推理走同一因果轨迹 |

材料把“autonomous generation”定义为：两个冻结模型片段加一个固定仿射映射，从 prompt 和自身输出产生每一个 next token，不需要任一完整模型提供或纠正 token。这个定义很重要，因为它排除了“读者自己解码、只在 prefill 注入”的混合方案，也排除了只在给定文本上算困惑度的评估。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，被动指标和局部探针只能看表示像不像，不能验证表示是否在支撑多步计算。第二，跨模型拼接为了避开对上层解码器反传，常用闭式隐藏态 MSE、ridge 或 Procrustes，但材料指出这类目标在冻结双骨干下会把容量花在高方差、不可对齐的表面 nuisance 上，并且违背读者非欧几里得的因果几何。第三，已有拼接主要在给定文本、困惑度或选择题上评估；材料明确说，维持闭环自回归生成要难得多，因为每个生成 token 都反馈回供体，小接口误差会迅速累积成崩溃。

**前作/既有路线及其局限（均据材料 §1、§2、§3.2、§D.4）**

- 被动相似度与辅助探针（CKA、SAE 对齐统计等）：不验证实时多步计算，且受高维度量混杂影响。
- 闭式隐藏态 MSE / ridge / Procrustes 拼接：材料在 Llawen 同一切口下报告，这些配方在严格抽取的自主生成 SQuAD、GSM8K、MATH-500 上均为 0.0%，尽管 MSE 在 HellaSwag 选择题上保留 65.4%。
- 硬标签输出交叉熵拼接（如 StitchLLM）：同样在严格抽取自主生成上为 0.0%。
- 并发 ridge 链（Sentovara）：材料称其在 MMLU 上 54.2% vs 供体 61.9–67.8%，且未报告自主多步生成基准。
- Plato's Key：只在单个 subject token 上做缩放旋转，重定向单跳事实回忆，不覆盖全序列生成。
- 其他跨模型组合（Ventriloquist、PLatour、BTS）：结构上不同——有的保留读者下层或经供体 tokenizer 反馈文本，不是“移除读者下层、每个生成 token 都经 $(W,b)$”的闭环中段继电器。

> **缺口一句话**
>
> 现有跨模型拼接要么只看被动相似度/局部单 token 干预，要么用隐藏态回归做接口却撑不住闭环自主生成；缺的是一个能在完全冻结双骨干下、跨 tokenizer 与架构、用单一静态仿射映射维持多步自主生成的接口，以及用它做因果解剖的方法。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文改的不是“接哪一层”或“加什么非线性连接器”，而是接口的监督目标：不回归原始隐藏态，而是让 $(W,b)$ 通过冻结读者后缀，去匹配完整读者在下一个 token 上的全词表分布，用前向 KL 蒸馏。为什么改这个环节？因为两个骨干都冻结时，单个静态仿射映射无法把供体流形变形到欧氏对齐；隐藏态里又混有大量不可对齐的表面 nuisance。材料用 JEPA 的类比说明：像素空间 MSE 失败是因为原始观测含不可预测的高方差细节；在潜在空间里回归原始隐藏态，等于在二阶重复同样的失败。

> **改动逻辑**
>
> 把监督从“隐藏态像不像”换成“读者输出分布对不对”，等于把对齐目标投影到读者输出敏感的 behavioral quotient 上。这样即使映射后的状态与原生读者激活的余弦相似度只有 0.559，仍能维持多步自主生成——功能兼容与欧氏接近被解耦了。

借力点有两个。第一，冻结读者后缀本身就是一个可微的“下游目标”，可以对它反传梯度到 $(W,b)$，不需要更新任何骨干；材料引用视觉拼接、模型内探针和端到端稀疏字典学习中“优化冻结后缀下游目标”的先例。第二，严格因果的跨 tokenizer 对齐规则让训练和推理走同一条供体轨迹，从而支持全位置 KL 监督，不需要 KV 回滚。

> **代价与适用边界**
>
> 代价：需要能对冻结读者后缀反传，且跨 tokenizer 时要处理字节级因果对齐；纯 KL 在小规模跨家族对上可能留下格式缺口，材料说可选 GRPO 改善抽取，但在更大桥上 GRPO 会过拟合格式并损害数学（例如 27B→4B 上 GSM8K 从 51.18% 降到 12.89%），所以论文把纯 KL 作为主范式。边界：材料明确说，旗舰继电器连接的是共享 next-token 目标和网络文本语料的模型；跨模态视觉结果依赖多模态供体，尚未检验独立单模态视觉–语言收敛；朴素多模型共享空间在留出对上失败。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法可以概括为：在读者词表下运行，供体只处理内部前缀；对每个读者 token，取供体在对应字节边界上的最终状态 $x_t$，经同一个仿射层 $z_t=Wx_t+b$ 送入冻结读者后缀，读者输出下一个 token 分布；训练时只更新 $(W,b)$，用完整读者分布做前向 KL。下面按输入输出、步骤、公式和贯穿例子展开。

*接口输入输出（据 §3.1）*

| 环节 | 内容 |
| --- | --- |
| 外部词表 | 读者 tokenizer $\tau_R$ 切分 prompt 并生成每个输出 token |
| 供体内部 | $\tau_D$ 只用于供体前缀；$x_t$ 是供体在读者 token $r_t$ 对应字节边界上的状态 |
| 桥 | $z_t=Wx_t+b$，$W\in\mathbb{R}^{d_R\times d_D}$，$b\in\mathbb{R}^{d_R}$ |
| 读者后缀 | $\mathcal{R}_{>j}$ 接收 $z_{1:t}$，含最终归一化与输出头，给出 $q_t$ |
| 训练信号 | 完整读者在 $p_t$ 上的前向 KL；只反传到 $(W,b)$ |

**操作步骤**

1. **选切口 $(i,j)$**：在 $(i,j)$ 网格上用轻量桥在留出验证 KL 上筛选候选切口，偏好供体早期到读者中期的强切口；材料说切口要让供体有足够层形成丰富表示，同时给读者留足够上层继续计算。
2. **严格因果跨 tokenizer 对齐**：统一方案（Eq. 1）：把每个读者 token 的原始字节 $s_t$ 独立用 $\tau_D$ 分词，禁止跨读者 token 边界合并，部分 UTF-8 字符用字节回退；把供体片段拼成一条连续因果序列 $U$，供体一次前向、连续注意力和 KV 缓存，只把每组最终状态 $x_t$ 送过桥。较早的小规模方案（Eq. 2）是因果前缀重分词，保留供体原生 BPE 合并，但需要树掩码和 KV 裁剪。
3. **初始化与校准**：可从配对激活初始化 $(W,b)$；材料报告初始化校准时排除 token 位置 0，避免首 token 极端离群值主导初始奇异谱。
4. **用前向 KL 蒸馏 $(W,b)$**：对位置集合 $C$ 上的完整读者分布 $p_t$ 与继电器分布 $q_t$ 计算前向 KL，反传穿过冻结读者后缀到 $(W,b)$  alone。聊天模板读者要匹配特殊 token 处理，并在 KL 蒸馏中加入聊天格式数据。
5. **可选 GRPO 与推理**：小规模跨家族对可加 GRPO 改善抽取，但论文主范式是纯 KL。推理时读者词表生成，每个新 token 追加到供体因果序列，无需 KV 回滚（Eq. 1 方案）。

**公式**

```text
$z_t=Wx_t+b,\quad q_t=\operatorname{softmax}(\mathcal{R}_{>j}(z_{1:t})_t),\quad \mathcal{L}_{\rm KL}=|C|^{-1}\sum_{t\in C}D_{\mathrm{KL}}(p_t\|q_t)$
```

**白话：**$x_t$ 是供体在读者第 $t$ 个 token 字节边界上的隐藏态；$W,b$ 是唯一可训练的桥；$z_t$ 是送进冻结读者上层的状态；读者后缀输出下一个 token 的分布 $q_t$；训练时让 $q_t$ 去逼近完整读者自己的分布 $p_t$，用前向 KL 在位置集合 $C$ 上平均。

**公式**

```text
$k_t=\sum_{\ell=1}^{t}|u_\ell|,\qquad x_t=\mathcal{D}_{\leq i}(U)_{k_t}$
```

**白话：**Eq. 1 的因果对齐。$u_t=\tau_D(s_t)$ 是第 $t$ 个读者 token 的字节被供体 tokenizer 独立切出的片段；$U=u_1\|\cdots\|u_T$ 是拼起来的连续供体序列；$k_t$ 是到第 $t$ 组为止的累计片段数；$x_t$ 取供体前 $i$ 层在位置 $k_t$ 的状态。只有每组最后一个状态过桥，中间片段留在供体 KV 缓存里。

> **贯穿例子：读者 token “1”“0”“_days” 如何过桥**
>
> 材料 Figure 1 的例子：读者 token 1、0、_days 分别被供体 tokenizer 独立切成 1、0、_da、ys。数字 1 和 0 保持不合并，以保留供体轨迹连续性；中间片段 _da 留在供体 KV 缓存但不送过桥；只有每组最终状态 $x_1,x_2,x_3$ 经 $z_t=Wx_t+b$ 送入冻结读者后缀。因为追加新读者 token 不会修改更早的供体 token，训练和推理走完全相同的因果轨迹，零 KV 回滚，并自然支持全位置 KL 监督 $C=\{1,\dots,T\}$。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：旗舰结果是 30B 跨家族、跨 tokenizer、稠密 Base ↔ 混合注意力 Chat 的纯 KL 继电器（零 RL），以及 4B ↔ 27B 跨规模纯 KL 桥在匹配的非思考聊天协议下的数学、LiveCodeBench（64 题）和 IFEval（541 题，prompt-strict）。GPQA Diamond 用 198 题 × 4 种循环选项顺序的 raw-text 似然评估。材料强调，完整生成答案按严格答案抽取计分，不可解析计错。

*Table 1 摘录：30B 跨家族纯 KL 继电器与原生端点（准确率 %）*

| 系统 | ARC | Hella | Wino | LAMB. | SQuAD | GSM8K | SVAMP | MATH |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Gemma-4 31B (Base, native) | 69.3 | 85.6 | 79.6 | 78.2 | 84.8 | 87.3 | 85.1 | 41.2 |
| Gemma-4 31B → Qwen3.8 27B (30→32, KL) | 60.1 | 80.8 | 74.3 | 69.8 | 80.8 | 82.2 | 82.8 | 35.0 |
| Qwen3.8 27B → Gemma-4 31B (32→30, KL) | 54.7 | 80.1 | 72.4 | 63.9 | 74.2 | 58.2 | 61.4 | 15.6 |

*Table 1 摘录：4B ↔ 27B 匹配聊天协议与 GPQA Diamond*

| 系统 | GSM | SVAMP | MATH | LCB | IFEval |
| --- | --- | --- | --- | --- | --- |
| Qwen3.5 4B (Base) | 87.3 | 88.1 | 77.0 | 21.9 | – |
| Qwen3.8 27B (Chat) | 97.0 | 95.5 | 84.8 | 51.6 | 83.2 |
| 4B → 27B (16→32, response-KL) | 93.8 | 94.1 | 75.8 | 31.3 | 59.3 |
| 27B → 4B (32→16, base KL) | 50.6 | 64.3 | 36.6 | – | – |

*Table 1 摘录：GPQA Diamond（198 题 × 4 顺序）*

| 系统 | 1-O | 4-O | Cons. |
| --- | --- | --- | --- |
| Gemma-4 31B | 42.9 | 38.8 | 19.7 |
| Qwen3.8 27B | 44.4 | 47.1 | 33.3 |
| Gemma-4 → 27B (KL) | 42.9 | 38.4 | 14.1 |
| 27B → Gemma-4 (KL) | 36.9 | 36.1 | 10.6 |

数字解读：Gemma-4 31B → Qwen3.8 27B 在 SQuAD、GSM8K、SVAMP 上保留供体生成准确率的 94–97%（80.8/84.8、82.2/87.3、82.8/85.1），MATH-500 保留约 85%（35.0/41.2）；GPQA Diamond 单顺序似然准确率与原生 Gemma-4 持平（42.9%），但四顺序一致性更低（14.1% vs 19.7%）。反向 27B → Gemma-4 明显更弱（GSM8K 58.2、MATH 15.6），说明方向不对称。4B → 27B 在匹配聊天协议下 GSM8K 93.8% 高于 4B 供体 87.3%，SVAMP 94.1% 高于 88.1%，MATH-500 75.8% 接近 77.0%，LiveCodeBench 31.3% 高于 21.9%（材料说配对 95% CI 包含零），但 IFEval 59.3% 明显低于原生 27B 的 83.2%。

> **读数字前先看条件**
>
> 这些数字不是“继电器全面超过原生模型”。材料明确说：旗舰 30B 是纯 KL、零 RL；4B→27B 用 response-KL 且匹配非思考聊天协议；GPQA 是 raw-text 似然而非生成；LiveCodeBench 只有 64 题且配对 CI 包含零；IFEval 有 23.84 pp 的 prompt-level strict 差距；材料还报告 RULER 风格长上下文上 raw-text 协议会反转相对排名。跨规模、跨协议、跨抽取规则的数字不能直接横比。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持 30B 跨家族纯 KL 继电器在 SQuAD/GSM8K/SVAMP 上保留 94–97% 供体准确率；S2 支持 4B→27B 在匹配聊天协议下 GSM8K/SVAMP 超过 4B 供体；S3 支持 GPQA 单顺序持平但跨顺序一致性更低。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **输出 KL vs 隐藏态 MSE / ridge / 正交 / 硬标签 CE（Llawen 14→8）** ｜ 状态：已报告
  - 设置：同一切口，两个原生基线加八个桥条件；严格答案抽取评估生成 SQuAD(480)、GSM8K(1319)、MATH-500(500)
  - 结果：隐藏态 MSE、ridge、正交、输出 CE 在三个生成基准上均为 0.0%；输出 KL(5k) 为 11.7/29.9/7.8；输出 KL+GRPO 为 81.0/48.4/14.8。MSE 在 HellaSwag 选择题上保留 65.4%
  - 判断：在严格抽取的自主生成上，输出 KL 是解锁有效生成的关键；但材料注明各配方监督密度和优化预算不同，只作经验配方比较
- **加零初始化残差 MLP 非线性连接器** ｜ 状态：已报告
  - 设置：在仿射父桥上加零初始化残差 MLP，Llama→Qwen 18→18 上 1,000 匹配批次；另有 Qwen3 8B→4B 比较
  - 结果：验证 KL 无增益（0.256497/0.257875 仿射 vs 0.256998/0.257922 MLP）；Qwen3 8B→4B 上仿射测试 KL 0.0548 vs 0.0752，GSM8K 1,100 vs 1,073/1,319
  - 判断：材料报告仿射已足够，未观察到非线性连接器带来增益
- **初始化校准时排除 token 位置 0** ｜ 状态：已报告
  - 设置：Qwen3.5-4B→Llama-3.2-3B 18→18；比较排除位置 0、删除随机内部位置、只替换位置 0 目标
  - 结果：初始第一奇异轴能量从 99.145% 降到 1.662%（随机内部位置仍 99.188%，只替换位置 0 目标为 1.824%）；重训后 SQuAD 精确匹配从 5→129/480（+25.83 pp），Qwen3.5→SmolLM3 从 6→271/480（+55.21 pp）
  - 判断：位置 0 校准离群值会主导初始谱；排除它是有效的校准缓解，材料明确说这不是证明特定 attention-sink 机制
- **GRPO 第二阶段** ｜ 状态：已报告
  - 设置：小规模 Llawen 与大规模 Qwen3.8-27B→Qwen3.5-4B 上 1,024 步 GRPO
  - 结果：Llawen 上严格抽取 SQuAD/GSM8K 提升，但放宽抽取后 KL 桥已 60.4% vs GRPO 81.0%，加 480 SQuAD 训练项到 1,000 KL 更新已达 67.3%；27B→4B 上 GSM8K 从 51.18% 降到 12.89%，SVAMP 64.20%→56.30%，MATH-500 35.40%→38.60%
  - 判断：GRPO 的收益部分来自格式；在大桥上会过拟合或任务权衡，因此纯 KL 是主范式
- **跨 tokenizer 对齐规则：逐片因果 vs 因果前缀重分词** ｜ 状态：材料缺失
  - 设置：Eq. 1 用于 30B 跨 tokenizer 继电器；Eq. 2 用于较早的小规模跨 tokenizer 继电器
  - 结果：材料描述两种规则的设计与 KV 行为，但未给出同一模型对上两种规则的直接对照数字
  - 判断：材料不足以判断两种对齐规则在相同条件下的定量差异
- **切口层 $(i,j)$ 选择** ｜ 状态：已报告
  - 设置：22 个有向模型对的跨架构切口筛选（Table 4），以及 Llawen 3×3 切口扫描（Table 8）
  - 结果：Table 4 用验证 KL 选切口；Llawen 上 14→8 等早期到中期读者切口较强，极端浅供体/深读者 7→24 在四个生成任务上 0.0%
  - 判断：切口选择重要，材料用轻量筛选而非穷举生成评估；Table 4 明确说筛选不建立自主生成
- **聊天特殊 token 处理与聊天数据混合** ｜ 状态：已报告
  - 设置：Qwen3.8-27B 非思考聊天协议；比较 raw base KL、10% chat prefixes、10% chat responses、单固定  状态补丁
  - 结果：raw base KL 立即终止 0.00%/0.00%/0.00%；10% chat prefixes 91.43/93.60/63.80；10% chat responses 93.78/94.10/75.80；单固定  补丁 92.95/94.00/73.60
  - 判断：聊天分布暴露和特殊 token 匹配是必要的；response 蒸馏比 prefix 蒸馏在 MATH-500 上高 12.00 pp

分析：这组消融的核心信息不是“某个组件无效”，而是“监督目标决定成败”。在冻结双骨干下，隐藏态回归类配方在严格抽取的自主生成上全部 0.0%，而输出 KL 能解锁生成；但材料同时提醒，这些历史配方在监督密度和优化预算上并不匹配，所以只能作为经验配方比较，不能当作严格受控的因果结论。非线性连接器没有带来增益，支持“仿射已足够”的功能线性图景；位置 0 校准排除是一个具体、可复现的工程修复；GRPO 则展示了格式收益与任务退化的边界。跨 tokenizer 两种对齐规则的直接定量对照在现有材料中缺失，不能判断哪一种在相同条件下更好。

**论文自述局限（据 §6 Limitations and outlook 与 §E）**

- 把 30B 继电器扩展到更多未见模型家族、无约束长文写作和 gauge 正则化的多伙伴训练仍是重要技术挑战。
- 旗舰继电器连接的是共享 next-token 目标和网络文本语料的自回归 LLM；跨模态视觉结果依赖多模态供体，尚未检验独立单模态视觉–语言收敛。
- 若干早期纯 KL 跨家族配对在没有格式对齐时仍然脆弱；朴素多模型共享空间在留出对上零样本失败。
- 仿射桥的存在不证明稀疏、非负、单义原子特征的 LRH，也不能排除被线性嵌入低维子空间的多维非线性特征。
- Rank of the World 被明确表述为开放、可证伪的研究纲领，不是已证明定律；若重嵌入秩随宽度线性增长（γ≈1），两种形式都被证伪。
- 材料还指出，许多剩余格式、领域和指令跟随边界反映蒸馏语料覆盖有限，而非硬容量上限。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 一个静态仿射映射 $z_t=Wx_t+b$ 可以在两个完全冻结的 LLM 之间维持闭环自主生成，跨家族、tokenizer、注意力架构，最高 31B。
- 在严格抽取的自主生成上，全词表前向 KL 蒸馏是关键使能原则；隐藏态 MSE/ridge/正交/硬标签 CE 在 Llawen 同切口下均为 0.0%。
- 30B 跨家族纯 KL 继电器在 SQuAD/GSM8K/SVAMP 上保留供体 94–97% 生成准确率，GPQA 单顺序似然持平但跨顺序一致性更低。
- Plato's Key 是仿射接口家族加单位置掩码的特例；生成桥零样本重定向事实回忆，30B 上 42.6% vs 专用旋转 44.2%。
- 方向删除显示 64 个几何对齐方向对事实转移有选择性因果作用；端到端 rank-64 重嵌入（2.5% 宽度）在 Qwenlet 上达到 66.4% SQuAD 和 58.6% GSM8K。
- 这些结果支持功能仿射互操作性，并motivate 可证伪的 Rank of the World 猜想，而非证明最强 PRH/LRH。

**结论成立的条件**

- 两个骨干必须完全冻结，只训练 $(W,b)$；一旦允许更新骨干，结论不适用。
- 跨 tokenizer 时必须使用严格因果对齐，训练与推理走同一供体轨迹；聊天读者必须匹配特殊 token 并暴露聊天分布。
- 主结果是纯 KL、零 RL；GRPO 只在小规模上改善抽取，在大桥上会退化。
- 数字依赖协议：匹配聊天协议、严格答案抽取、raw-text 似然、题目子集大小都会改变结论；跨协议不能直接横比。
- Rank of the World 的实证支持主要来自特定切口、特定模型对和 post-hoc 截断/重嵌入设置；材料明确说 post-hoc 截断给的是上界而非下界。

**仍不确定或未覆盖的部分**

- 30B 规模的重嵌入秩扫描尚未完成；材料说系统映射不同深度和 30B 规模的重嵌入秩是下一步。
- 跨 tokenizer 两种因果对齐规则（Eq. 1 vs Eq. 2）缺少同条件直接对照。
- 多模型共享空间和闭环路径在留出对上失败；gauge 正则化多伙伴训练未解决。
- 长文写作、代码/指令跟随、选择顺序一致性仍有明显边界；IFEval 和 LiveCodeBench 与原生 27B 有差距。
- 独立单模态视觉–语言收敛、具身/音频/生物神经记录等更广 PRH 检验未覆盖。
- LRH 的稀疏单义字典解释未被证明；非线性特征被线性嵌入子空间的可能性未被排除。

> **带走一句话**
>
> 这篇论文最可带走的不是“一个矩阵能拼两个模型”这个口号，而是：在冻结双骨干下，把接口监督从隐藏态回归换成读者输出分布的前向 KL，才能让单一静态仿射映射撑住闭环自主生成；而一旦它能撑住，这个矩阵就成了可删除、可截断、可重嵌入的因果解剖工具——但所有结论都绑定在纯 KL、严格因果对齐和特定评估协议上。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §3.3 第 1 条 bullet — “Joining dense Gemma-4-31B (Base) to hybrid-attention Qwen3.8-27B (Chat) with a single affine map and zero RL preserves 94–97% of the donor’s generated accuracy across SQuAD, GSM8K, and SVAMP” 支持：30B 跨家族纯 KL 继电器在 SQuAD/GSM8K/SVAMP 上保留供体 94–97% 生成准确率
- **[S2]** §3.3 第 2 条 bullet — “the response-KL 4B $\to$ 27B relay outperforms the 4B donor on GSM8K (93.8% vs. 87.3%) and SVAMP (94.1% vs. 88.1%)” 支持：4B→27B 在匹配聊天协议下 GSM8K/SVAMP 超过 4B 供体
- **[S3]** §3.3 第 1 条 bullet — “matching native Gemma-4’s single-order likelihood accuracy on GPQA Diamond (42.9%, with lower cross-order consistency)” 支持：GPQA 单顺序似然持平但跨顺序一致性更低
- **[S4]** §3.2 输出 KL vs 隐藏态回归段 — “our historical hidden-state MSE, ridge, orthogonal alignment, and hard-label output cross-entropy recipes (cf. StitchLLM[Hu et al., 2025]) all score 0.0% under strict extraction on generated SQuAD, GSM8K, and MATH-500” 支持：隐藏态回归类配方在严格抽取自主生成上为 0.0%，输出 KL 是关键
- **[S5]** §3.2 输出 KL vs 隐藏态回归段 — “Llawen’s mapped states average only 0.559 cosine similarity (1.066 mean relative error) to native Qwen3.5 activations yet sustain multi-step autonomous generation” 支持：功能兼容与欧氏接近解耦
- **[S6]** §3.1 逐片因果对齐段 — “only tokenization is independent; the donor runs one unbroken causal forward pass with continuous attention and KV caching across all pieces” 支持：Eq. 1 的严格因果对齐机制
- **[S7]** §4.2 第 2 段 — “our 30B Gemma-4 $\to$ 27B pure-KL bridge redirects factual recall in 42.6% of exchanges—nearly matching a dedicated rotation fitted specifically on training subjects (44.2%)” 支持：生成桥零样本包含 Plato's Key 的单位置事实重定向
- **[S8]** §5.1 第 2 段 — “a rank-64 bottleneck—just 2.5% of hidden width—already sustains autonomous multi-step generation, recovering 81.7% of full-rank SQuAD reading and 67.9% of GSM8K math on within-family Qwenlet” 支持：端到端 rank-64 重嵌入在 Qwenlet 上达到 66.4% SQuAD 和 58.6% GSM8K
- **[S9]** §5.1 第 1 段 — “at 30B scale, deleting just 1.2% of donor dimensions collapses factual swaps from 42.6% to 1.8%, while all dual-energy-matched random deletions stay near full accuracy” 支持：64 个几何对齐方向对事实转移有选择性因果作用
- **[S10]** §A.2 GRPO attribution 段 — “running 1,024 GRPO steps on Qwen3.8-27B $\to$ Qwen3.5-4B drops full-dataset GSM8K from 51.18% to 12.89%” 支持：GRPO 在大桥上会退化，纯 KL 是主范式
- **[S11]** §A.1 First-position calibration exclusion 段 — “Simply excluding token position 0 from initialization calibration—while keeping position 0 and normal BOS rules unchanged during KL training, GRPO, and inference—drops initial first-axis energy from 99.145% to 1.662%” 支持：位置 0 校准排除是有效的工程修复
- **[S12]** §4.3 第 1 段 — “Cross-model convergence takes the form of functional affine interoperability, not global linear isomorphism.” 支持：PRH 的功能仿射互操作性解释，而非全局线性同构
- **[S13]** §5.3 Rank of the World conjecture 段 — “We state this explicitly as an open, falsifiable research program rather than a proven law” 支持：Rank of the World 是开放可证伪纲领，不是已证明定律
- **[S14]** §6 Limitations and outlook 段 — “Extending 30B relays to additional unseen model families, unconstrained long-form writing, and gauge-regularized multi-partner training (§D.3) remain important technical challenges.” 支持：论文自述局限：更多未见家族、长文写作、多伙伴训练
- **[S15]** §E.1 LRH scope boundaries 段 — “existence of an affine bridge $W$ shows that cross-model representations differ by a linear map, not that activations decompose into sparse, non-negative, monosemantic atomic features” 支持：仿射桥不证明最强稀疏字典 LRH
- **[S16]** §3.2 输出 KL vs 隐藏态回归段 — “because GRPO can also overfit formatting markers and degrade math accuracy on larger bridges (§A.2), pure KL distillation is our primary paradigm” 支持：纯 KL 是主范式，GRPO 有格式过拟合风险
- **[S17]** §B.4 IFEval 段 — “the 4B $\to$ 27B response-KL bridge vs. native 27B achieves 59.33% vs. 83.18% prompt-level strict” 支持：IFEval 上继电器与原生 27B 有明显差距
- **[S18]** §B.4 LiveCodeBench 段 — “native Qwen3.5-4B, the response-KL 4B $\to$ 27B bridge, and native Qwen3.8-27B achieve 21.88%, 31.25%, and 51.56% Pass@1” 支持：LiveCodeBench 上继电器高于 4B 但低于 27B，且配对 CI 包含零

**论文自述局限**

- 把 30B 继电器扩展到更多未见模型家族、无约束长文写作和 gauge 正则化多伙伴训练仍是重要技术挑战（§6）。
- 旗舰继电器连接的是共享 next-token 目标和网络文本语料的自回归 LLM；跨模态视觉结果依赖多模态供体，尚未检验独立单模态视觉–语言收敛（§E.1）。
- 若干早期纯 KL 跨家族配对在没有格式对齐时仍然脆弱；朴素多模型共享空间在留出对上零样本失败（§E.1、§D.3）。
- 仿射桥的存在不证明稀疏、非负、单义原子特征的 LRH，也不能排除被线性嵌入低维子空间的多维非线性特征（§E.1）。
- Rank of the World 被明确表述为开放、可证伪的研究纲领，不是已证明定律；若重嵌入秩随宽度线性增长（γ≈1），两种形式都被证伪（§5.3）。
- 材料指出，许多剩余格式、领域和指令跟随边界反映蒸馏语料覆盖有限，而非硬容量上限（§D.2）。

**建议后续验证**

- 在相同模型对、相同切口和相同预算下，直接对照 Eq. 1 逐片因果对齐与 Eq. 2 因果前缀重分词，补齐现有材料缺失的定量比较。
- 在 30B 规模、不同切口深度上系统扫描端到端重嵌入秩，检验 Rank of the World 的弱形式（次线性）与强形式（饱和）是否成立。
- 在更多未见模型家族和更多跨 tokenizer 对上复现纯 KL 旗舰结果，并报告配对置信区间与严格抽取/放宽抽取两套指标。
- 对 GRPO 做匹配预算的格式收益与推理收益分解，验证其在小规模上的提升是否主要来自格式而非能力。
- 在独立单模态视觉–语言模型对上检验文本训练仿射桥的零样本视觉迁移，排除多模态供体监督的混杂。
- 对多伙伴共享空间加入 gauge 正则化或显式多伙伴训练目标，检验留出方向是否仍为零样本失败。
- 在长文写作、代码和指令跟随上增加针对性 KL 样本或任务对齐 RL，检验材料所说的“语料覆盖有限”解释是否成立。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
