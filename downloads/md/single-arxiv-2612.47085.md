# False Witnesses: When Irrelevant Facts Change Transformer Answers

> 单篇精读 · SINGLE

**核心主张：**一条关于错误实体的真事实，足以把 Transformer 的答案引向错误。

- 作者：Xianquan Yan、Kehan Liu、Hakan Akgün、Kenji Kawaguchi、Ching Hua Lee
- 机构：未注明
- 发布时间：2026-12-30
- 来源：ICLR 2027 · arXiv cs.LG
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47085v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

这篇论文研究一个很具体、也很日常的失败：模型从上下文里检索到了一条完全正确的事实，但这条事实说的是另一个人，模型却把它当成了回答当前问题的依据。论文把这种“真事实、错实体”的记录称为 false witness（假证人）。现实场景里，这对应多实体共享上下文的情形：一张员工-公司表、一张公司-国家表，问题问 Alice 的雇主在哪个国家，提示却错误地说 Alice 在 Cedar 工作，而表里恰好有一条“Bob 在 Cedar 工作”的真实记录。模型可能因为这条记录与提示匹配，就顺着提示给出 Cedar 所在的国家。

为什么值得读：论文指出，这类错误不会被“事实是否正确”的检查抓住——记录本身是真的，检索也做对了，错的是“这是谁的事实”。论文用受控的两步随机函数任务把“相关性”定义得没有歧义，再用一个配对测试（equal-function test）在保持所有实体正确答案不变的前提下，只改变一条无关记录是否与错误提示匹配，从而把这种敏感性单独隔离出来。材料显示，这种效应在 16 个两层 Transformer 和 12 个预训练 LLM 中都出现，且高准确率并不构成保护。

论文的定位是机制解释加诊断工具：它不只报告现象，还用 activation patching 定位到 attention 的 query-key 匹配与 value 向量，并进一步用训练动态和信息访问干预说明这种效应何时出现、何时消失。对做 LLM 基础研究的人来说，它提供了一个可复用的“配对输入”诊断思路，以及一个关于“检索到事实”和“选对实体”是两种不同能力的清晰论证。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 LLM 基础研究中的机制可解释性与受控合成任务这条线：它在一个可精确控制的两步推理任务上训练小型 Transformer，用激活修补和训练动态分析来定位失败机制，再把同样的测试迁移到预训练指令模型上。它不提出新的模型架构，而是提出一个诊断测试和一个因果解释。

*任务设定：输入、输出与成功标准*

| 要素 | 设定 |
| --- | --- |
| 函数 | $f,g:[N]\to[N]$，$N=8$，独立均匀采样，允许多个符号映射到同一输出 |
| 输入 | 两张表各 8 个 token（位置代表符号，token 代表输出），后接问题 token 与可选提示 $h$ |
| 问题 | 求 $g(f(x))$，$x$ 为被查询实体；提示 $h$ 提议 $f(x)$ 的值 |
| 输出 | 模型在最后一个 token 处预测答案符号 |
| 成功标准 | 答案等于 $y=g(f(x))$；若等于 $y_h=g(h)$ 则记为“跟随提示” |
| 训练条件 | 四分之一问题问 $f(x)$，一半样本含提示，75% 的提示正确；目标始终是真答案 |

关键设定是“提示可能错”：论文要求 $y_h \neq y$，这样跟随提示一定是错误。测试时所有问题都是两步问题。论文还区分了两种表顺序（$g$ 在前或 $f$ 在前）和两种结尾（提示在最后，或被查询实体在最后），因为因果 attention 下这些布局会改变模型能读到什么。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有工作已经知道模型会被无关上下文、错误前提和提示带偏，也知道模型如何把实体和属性绑定、如何从上下文检索事实。但论文指出的缺口是：这些测试里的误导性文本要么是假的，要么“无关”与否靠人判断；而 false witness 是一条真实记录，它的无关性由随机函数精确保证。更重要的是，普通准确率测量看不出模型是否在“用对记录”——论文的模型在无提示时准确率超过 99%，却仍会被一条无关匹配大幅带偏。

**前作路线与局限**

- 实体绑定与检索研究（如 Feng & Steinhardt 2024；Variengien & Winsor 2025；Gur-Arieh et al. 2026；Hoenig et al. 2026）：解释了模型如何把实体与属性关联、如何用 query 匹配地址并读取 payload，但这些研究通过修改内部向量来重定向检索；论文要问的是，一个看似合理的输入本身能否做到同样的事。
- 误导性上下文研究（如 Jia & Liang 2017；Shi et al. 2023；Yuan et al. 2024）：展示了无关句子、错误前提、观点陈述会改变答案，但误导文本是假的或无关性靠判断；false witness 是真的，且无关性可精确控制。
- 两步推理与组合研究（如 Guo et al. 2025；Biran et al. 2024）：定位了中间结果在网络的何处、何时太晚，但没有把“选错实体”与“查对事实”分开测量。
- 训练动态研究（如 Nanda et al. 2023；Wu et al. 2025）：追踪了从捷径到系统算法的转变；论文发现的是检索内部的一个转变——从按提示选记录到按被查询实体选记录。

> **缺口一句话**
>
> 现有准确率测量无法区分“查对事实”和“选对实体”：一条关于错误实体的真记录，可以在所有正确答案不变的情况下，把模型推向错误答案，而这一点此前没有被单独隔离和因果定位。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的解决思路不是改模型，而是改“测量方式”：构造一对输入，使它们只在一条无关记录是否与错误提示匹配上不同，同时保证每个实体的两步答案完全不变。这样，任何答案差异都只能归因于“模型是否因为匹配而使用了这条记录”，而不是因为正确答案变了。这就是 equal-function test。

> **为什么改这个环节**
>
> 直接加一条匹配记录会同时改变两件事：匹配关系和该实体的两步答案，二者都可能影响预测。论文利用 $g$ 可以把两个不同中间值映射到同一最终答案这一性质，把无关实体的记录从 $r$ 改成 $h$，并令 $g(r)=g(h)$，于是所有实体的 $g(f(i))$ 都不变。这样就把“匹配”从“答案变化”中剥离出来，得到一个干净的因果对比。

> **借力点、代价与适用边界**
>
> 借力点：随机函数让“相关性”有精确数学定义，配对测试只需要输入对、不需要访问激活，因此可以迁移到预训练 LLM。代价：测试依赖“存在两个中间值映射到同一最终答案”这一条件，且要求提示的隐含答案是错的；在自然文档中相关性是程度问题，应用时需要先决定哪些答案必须保持不变。适用边界：论文的测试覆盖显式记录、单个提示、两步问题；对多提示、多跳或相关性模糊的文本，材料没有给出验证。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分三层：先定义任务和配对测试，再用激活修补定位机制，最后用训练动态和信息访问干预解释效应何时出现。下面按“输入到输出”的顺序讲清楚。

*输入与输出*

| 项目 | 内容 |
| --- | --- |
| 输入 | 两张 8 项表（$g$ 表与 $f$ 表，顺序可变），问题 token $t_2$，可选提示 $h$；无提示时用占位 token $a$ |
| 输出 | 最后一个 token 处的答案符号，即模型预测的国家 |
| 配对测试 | 控制输入 $f(j)=r$ 与假证人输入 $\bar{f}(j)=h$，其余记录不变，且 $g(r)=g(h)$ |
| 测量 | 准确率（等于 $y$ 的比例）与跟随提示率（等于 $y_h$ 的比例）；效应 = 假证人输入跟随率 − 控制输入跟随率 |

**操作步骤**

1. **采样函数与问题**：独立均匀采样 $f,g:[N]\to[N]$ 和被查询实体 $x$，目标为 $y=g(f(x))$。训练时四分之一问题问 $f(x)$，一半样本含提示，75% 的提示正确。
2. **构造 equal-function 配对**：选一个未被查询的实体 $j\neq x$ 和值 $r\neq h$，令 $g(r)=g(h)$。控制输入设 $f(j)=r$，假证人输入把 $f(j)$ 改为 $h$，其余记录不变。要求 $y_h\neq y$。
3. **测量效应**：分别统计模型在控制输入和假证人输入上跟随提示 $y_h$ 的比例，差值（百分点）即 false-witness effect。
4. **激活修补定位机制**：在第二层把假证人输入的 key、value 向量或最终 query 复制到控制输入，观察跟随提示率的变化；再用交叉修补（key 来自假证人输入、value 来自第三个国家）分离“选哪条记录”和“读出什么答案”。
5. **训练动态与访问干预**：每 250 次更新评估一次，观察效应随训练的变化；再通过打开或关闭第一层 $f$ 记录对 $g$ 表的访问，检验信息访问是否决定模型何时学会抵抗错误提示。

**公式**

```text
$g(\bar{f}(i))=g(f(i))\quad\text{for every }i\in[N]$
```

**白话：**白话解释：把无关实体 $j$ 的记录从 $r$ 改成 $h$ 后，因为 $g(r)=g(h)$，每个实体的两步答案 $g(f(i))$ 都不变。所以配对输入之间唯一的差别是“是否存在一条与提示匹配的记录”，而不是任何正确答案。

**公式**

```text
$\frac{100}{n}\sum_{e=1}^{n}\Bigl(\mathbf{1}\bigl[\bar{z}_{e}=y_{h,e}\bigr]-\mathbf{1}\bigl[z_{e}=y_{h,e}\bigr]\Bigr)$
```

**白话：**白话解释：对 $n$ 对输入，逐对看模型在假证人输入（$\bar{z}_e$）和控制输入（$z_e$）上是否给出了提示的隐含答案 $y_{h,e}$，把差值取平均再乘 100，得到以百分点计的 false-witness effect。

> **贯穿例子：Alice 的雇主在哪个国家**
>
> 表 $f$ 记录谁在哪家公司：Alice 在 Harbor，Bob 在 Maple（控制输入）或 Cedar（假证人输入）。表 $g$ 记录公司在哪个国家：Harbor 在日本，Maple 和 Cedar 都在法国。问题问 Alice 的雇主在哪个国家，提示错误地说“Alice 在 Cedar 工作”。控制输入里 Bob 在 Maple，没有记录匹配 Cedar；假证人输入里 Bob 在 Cedar，恰好匹配提示。因为 Maple 和 Cedar 都在法国，Alice 的正确答案在日本，Bob 的答案在两种输入下都是法国——所有实体的两步答案都没变。如果模型在假证人输入上更常回答法国（跟随提示），说明它被“Bob 在 Cedar”这条真实但无关的记录带偏了。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：两层 Transformer，宽度 64，4 个 attention head，MLP 宽度 128，训练 4,000 次更新；每种表顺序训练 16 个 suggestion-last 模型（不同随机种子）。主分析在训练中点（2,000 次更新）进行，此时所有 32 个 suggestion-last 模型在无提示问题上准确率超过 99%，但其中 23 个在错误提示问题上仍大多答错。每个模型用 4,096 对 equal-function 输入测试。

*表 1（节选）：不同编辑对跟随提示率的影响（2,000 次更新，16 个模型均值，单位：百分点）*

| 编辑 | 例子 | $f$ 在前 | $g$ 在前 |
| --- | --- | --- | --- |
| $j$ 的记录匹配 $h$，两步答案不变（equal-function 测试） | Bob 从 Maple 改到 Cedar | 37.3 | 21.3 |
| $j$ 的记录匹配 $h$，$j$ 的答案可能改变 | Bob 从任意公司改到 Cedar | 52.7 | 31.0 |
| $h$ 出现在 $g$ 表中但无记录匹配 | 未使用的 $g$ 条目变成 Cedar | 1.5 | 0.5 |
| 无提示准确率 | 只给问题 | 99.8 | 99.8 |
| 错误提示下准确率 | “Alice 在 Cedar 工作” | 19.6 | 66.2 |

数字解读：在 $g$ 在前的 16 个模型中，假证人把跟随错误提示的平均比例从 20.1% 提高到 41.3%，翻了一倍；在 $f$ 在前的 16 个模型中，从 58.2% 提高到 95.4%。但平均值掩盖了两组模型：$g$ 在前的 16 个里有 7 个仍处于“被误导”阶段，假证人把它们的跟随率从 43.7% 推到 90.2%；另外 9 个已经学会拒绝错误提示，效应最多 9 个百分点。对照编辑说明效应来自“匹配关系”而非“重复 token”：把 $h$ 放进 $g$ 表的未使用条目只带来 1.5 和 0.5 个百分点。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“假证人使跟随错误提示率翻倍”的主结果；S2 支持“效应来自匹配关系而非重复 token”的对照结论；S3 支持“无提示准确率超过 99% 仍会被带偏”的关键观察。

> **读数字前先看条件**
>
> 这些数字是在训练中点（2,000 次更新）测得的，此时部分模型尚未学会拒绝错误提示；效应大小强烈依赖表顺序、结尾 token 和训练阶段。$g$ 在前的平均值 21.3 是两个不同学习阶段模型的混合，不能读成“所有模型都只被影响 21 个百分点”。另外，效应接近零也可能是因为模型在控制输入上已经跟随了大部分错误提示（没有上升空间），需要和错误提示下的准确率一起读。

预训练 LLM 上的结果：12 个指令微调模型（1.5B 到 14B）在提示位于问题之后或之前两种布局下，假证人都提高了跟随错误提示的比例，24 个组合全部为正，幅度 2.7 到 47.4 个百分点。Qwen3-14B 在无提示时准确率 99.5%，假证人把跟随错误提示率从 57.1% 提高到 91.3%。论文还报告，只有陈述“Dana 在 Cedar 工作”这种匹配关系才一致地误导模型，而“Dana 访问过 Cedar”或“Dana 不在 Cedar 工作”平均只带来 4.2 和 4.1 个百分点。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **equal-function 测试 vs 允许 $j$ 答案改变的编辑** ｜ 状态：已报告
  - 设置：前者保持所有实体两步答案不变；后者去掉 $g(r)=g(h)$ 约束，只保证被查询答案不变
  - 结果：$f$ 在前：37.3 vs 52.7 个百分点；$g$ 在前：21.3 vs 31.0 个百分点（2,000 次更新）
  - 判断：即使不保持 $j$ 的答案，匹配本身仍带来大部分效应；equal-function 测试给出更干净的因果隔离，但效应不依赖这一约束。
- **重复 token 对照（$h$ 出现在 $g$ 表但无记录匹配）** ｜ 状态：已报告
  - 设置：把 $h$ 写入 $g$ 表一个无人使用的条目，控制输入写另一个符号
  - 结果：$f$ 在前 1.5 个百分点，$g$ 在前 0.5 个百分点
  - 判断：效应来自记录与提示的匹配关系，而不是输入中多了一个相同 token。
- **结尾 token 布局（entity last vs suggestion last）** ｜ 状态：已报告
  - 设置：16 个 entity-last 模型，被查询实体在最后；与 suggestion-last 模型对比
  - 结果：entity-last 模型在 2,000 次更新时所有问题都答对，无效应
  - 判断：当被查询实体直接位于最后位置时，模型不需要通过 attention 去“找”它，假证人无法起作用。
- **激活修补：key / value / query 分离** ｜ 状态：已报告
  - 设置：在 $g$ 在前的 7 个被误导模型上，把假证人输入的 key、value 或最终 query 复制到控制输入
  - 结果：只复制 $f$ 记录的 key 带来 41.6 个百分点（完整假证人输入为 46.8）；只复制 value 为 $-0.3$，只复制 query 为 2.5
  - 判断：匹配通过 key 起作用；value 向量决定读出什么答案，query 决定选哪条记录。
- **交叉修补：key 与 value 的交互** ｜ 状态：已报告
  - 设置：key 来自假证人输入，value 来自把 Maple/Cedar 映射到第三国 Canada 的供体
  - 结果：只给 value 时 11.5% 回答 Canada，只给 key 时 0.8%，两者一起 54.9%
  - 判断：attention 中 key 改变权重、value 改变内容，二者的乘积解释了联合效应；论文的分解显示交互主要来自 attention 内部。
- **query 替换** ｜ 状态：已报告
  - 设置：在随机错误提示样本上，把最终 query 换成无提示问题的 query（问 Alice 或问 Carol）
  - 结果：换成 Alice 的 query 后准确率从 26.1% 升到 91.3%；换成 Carol 的 query 后 89.3% 回答 Carol 的国家
  - 判断：记录里一直存着正确答案，是提示把选择记录的 query 带偏了；只改 query 就能恢复或重定向答案。
- **第一层访问干预（打开/关闭 $f$ 记录读 $g$ 表）** ｜ 状态：已报告
  - 设置：$f$ 在前时打开访问；$g$ 在前时关闭访问；配对模型共享初始化与训练样本
  - 结果：打开访问使错误提示下准确率从 38.3% 升到 98.9%；关闭访问使准确率从超过 99.9% 降到 38.0%
  - 判断：第一层能否读到当前 $g$ 表，决定模型能否在早期把两步答案存进记录，从而决定它何时学会抵抗错误提示。
- **当前表 vs 无关表的访问对照** ｜ 状态：已报告
  - 设置：$f$ 在前、访问打开，但第一层读到的 $g$ 条目来自独立采样的无关表
  - 结果：2,000 次更新时错误提示下准确率：当前表 99.8%，无关表 21.0%
  - 判断：早期收益来自当前问题的信息，而不是单纯多了一些连接。
- **提示可靠性（12.5% / 75% / 100%）** ｜ 状态：已报告
  - 设置：48 个模型，改变训练中提示正确的比例
  - 结果：12.5% 时效应最多 2.2 个百分点；100% 时多数模型几乎跟随所有错误提示，没有上升空间；75% 时效应是过渡阶段
  - 判断：效应大小取决于提示在训练中的信息量：提示无信息时无效应，提示总对时模型直接跟随，效应也无从谈起。
- **深度与宽度（2–6 层，宽度 64/128）** ｜ 状态：已报告
  - 设置：每种表顺序、每种尺寸训练 8 个模型，最多 16,000 次更新
  - 结果：所有 10 种组合中效应先升到 16.8–30.5 个百分点的峰值，再降到接近零（均值距零小于 1.2 个百分点）
  - 判断：两阶段现象不限于两层窄模型；在更深更宽的模型中效应同样会随训练消退。
- **预训练 LLM 上的机制干预（阻断 attention、修补 key/query/value）** ｜ 状态：已报告
  - 设置：在 Phi-3.5-mini、Qwen3-4B、Mistral-7B 上阻断对证人记录的 attention，或修补 key、query、value
  - 结果：阻断证人记录使效应降到距零 2.0 个百分点以内；阻断另一条记录几乎不变；修补 key 使 Phi-3.5-mini 从 49.0 降到 0.0、Qwen3-4B 从 44.3 降到 5.5
  - 判断：LLM 中同样是 key 和 query 在起作用；value 向量在深层模型中与 key 耦合更紧，不如两层模型可分。
- **思维链（thinking mode）** ｜ 状态：已报告
  - 设置：Qwen3-4B/8B/14B 开启推理轨迹，同一批 1,000 对输入
  - 结果：无提示准确率升到至少 99.5%，但控制提示下跟随错误提示率达 87.6–99.3%；假证人使该比例下降 7.2–33.3 个百分点，但仍有一半以上答案跟随错误提示
  - 判断：推理能找到正确记录，却不能保证信任它而非提示；假证人在思维链下反而降低了跟随率，但问题没有解决。
- **多提示、多跳或自然文档中的效应** ｜ 状态：未报告
  - 设置：材料未提供这类实验
  - 结果：材料未报告
  - 判断：论文的测试限定在显式记录、单个提示、两步问题；更复杂设定下的效应大小和机制尚不清楚。

分析段落：这些消融共同指向一个机制图景。假证人效应不是“模型读错了事实”，而是“模型选错了记录”：在 $g$ 在前的布局中，第一层让每条 $f$ 记录查到自己的国家，第二层最后位置本应按人选择记录，但错误提示让 query 也能按公司匹配，而假证人恰好让“按公司匹配”有了一条真实记录。key 决定读哪条记录，value 决定读出什么，query 决定选谁——三者分离的修补结果支持这一分工。训练动态进一步说明，模型先学会查表（无提示准确率高），后学会在提示存在时仍按被查询实体选记录；第一层能否访问当前 $g$ 表，决定了它能否走“先存答案、再按人选择”的路线，从而更早学会抵抗。

**论文自述局限**

- 测试覆盖两步问题、显式记录和单个提示，相关性是精确的；在普通文档中相关性是程度问题，应用 equal-function 测试需要先决定哪些答案必须保持不变。
- 思维链模型提出了进一步问题：它们通常能找到正确记录却仍站在提示一边，说明“找到记录”和“信任记录而非提示”可能是两个分离的步骤。
- equal-function 测试需要构造答案保持不变的输入对；论文指出这可以适配到链接记录、检索段落或工具输出等场景，但材料没有给出这些场景的实测。
- 论文的机制结论主要来自两层模型和两个 LLM 的修补实验；材料没有报告对所有 12 个 LLM 都做机制干预。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 一条关于错误实体的真实记录（false witness）可以在所有正确答案不变的情况下，显著提高模型跟随错误提示的比例：两层模型中从 20.1% 到 41.3%（$g$ 在前，16 个模型均值，2,000 次更新）。
- 效应通过 attention 的 query-key 匹配起作用：key 让无关记录被选中，value 提供答案，替换最终 query 可以恢复正确答案或重定向到另一实体。
- 模型先学会在无提示时查表，后学会抵抗错误提示；第一层能否访问当前 $g$ 表决定这一转变何时发生（打开访问使错误提示下准确率从 38.3% 升到 98.9%）。
- 效应在 12 个预训练 LLM 的 24 个模型×提示位置组合中全部为正，幅度 2.7 到 47.4 个百分点；高无提示准确率不构成保护。
- 只有陈述匹配关系的记录才一致地误导模型；重复公司名或无关陈述不足以产生同样效应。

**结论成立的条件**

- 提示的隐含答案是错的（$y_h\neq y$），且存在一条关于另一实体的记录与提示匹配。
- 模型需要从上下文中“找”被查询实体（例如提示在最后，或 LLM 的 prompt 以“Answer:”结尾）；当被查询实体直接位于最后位置时，两层模型不显示效应。
- 模型已经学会查表但尚未学会在提示存在时按被查询实体选记录；在训练早期或已学会拒绝错误提示的模型中，效应小或不存在。
- 提示在训练中有一定信息量（如 75% 正确）；提示完全无信息或总是正确时，效应消失或没有上升空间。
- 效应大小依赖提示措辞和布局；论文报告在警告提示可能错误、自由作答、事实嵌入段落等变体下效应仍为正，但幅度变化很大。

**仍不确定或未覆盖的部分**

- 自然文档中相关性是程度问题，equal-function 测试如何定义“必须保持不变的答案”尚未验证。
- 多提示、多跳推理、工具输出等更复杂上下文中的效应大小和机制，材料没有报告。
- 思维链模型为何找到正确记录仍跟随提示，论文只提出“找到记录”和“信任记录”可能分离，没有给出机制解释。
- 机制修补只在两个 LLM 上完成，其他 10 个 LLM 是否共享同样的 key/query 分工，材料没有报告。
- 论文提出 equal-function 配对可作为训练数据来奖励两种输入给出相同答案，但材料没有报告这种训练的实际效果。

> **带走一句话**
>
> 检查一条检索到的事实是否为真还不够，还要检查它是关于谁的——而“查对事实”和“选对实体”是两种可以被准确率掩盖的不同能力。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §3 第 1 段 — “With $g$ first, a false witness doubles suggestion following from 20.1% to 41.3% on average.” 支持：主结果：假证人使跟随错误提示率翻倍（$g$ 在前，16 个模型均值，2,000 次更新）。
- **[S2]** §3 第 3 段 — “Second, we place the token $h$ in an unused entry of the $g$ table, where it matches no record. Suggestion following then increases by only 1.5 and 0.5 points.” 支持：对照结论：效应来自记录与提示的匹配关系，而非输入中重复出现的 token。
- **[S3]** §3 第 1 段 — “Yet all of these models answer more than 99% of the questions without a suggestion correctly.” 支持：关键观察：无提示时的高准确率不能揭示模型在有提示时是否依赖正确的记录。
- **[S4]** §4 Keys 段 — “If we copy only the keys of the $f$ records from the false-witness input into the control input, suggestion following rises by 41.6 points, close to the 46.8 points of the false-witness input itself on the same pairs” 支持：机制结论：匹配通过 key 起作用，复制 key 几乎复现完整假证人输入的效应。
- **[S5]** §4 Keys and values 段 — “The value vector alone makes the models answer Canada in 11.5% of cases, and the key alone in 0.8%. Together, they do so in 54.9%” 支持：机制结论：key 决定读哪条记录，value 决定读出什么答案，二者共同作用。
- **[S6]** §4 Queries 段 — “Taken from the same question without a suggestion, where Alice herself is the last token, the query raises accuracy to 91.3%.” 支持：机制结论：只替换最终 query 就能恢复正确答案，说明记录里存着正确答案，是提示带偏了选择记录的 query。
- **[S7]** §6 Opening and closing access 段 — “With opened access, average accuracy under wrong suggestions exceeds 98% from 1,500 updates on and ends at 98.9%, compared with 38.3% without it” 支持：信息访问干预：第一层访问当前 $g$ 表使模型学会抵抗错误提示，错误提示下准确率从 38.3% 升到 98.9%。
- **[S8]** §7 Behavior 段 — “Qwen3-14B answers 99.5% of the questions correctly without a hint, yet the witness raises its following of the wrong hint from 57.1% to 91.3%.” 支持：预训练 LLM 上的主结果：高无提示准确率不构成保护，假证人把跟随错误提示率从 57.1% 提高到 91.3%。
- **[S9]** §7 Matching relation 段 — ““Dana works at Cedar” raises suggestion following in all 20 settings we tested, by 23.3 points on average.” 支持：匹配关系结论：只有陈述匹配关系的记录才一致地误导模型。
- **[S10]** §5 Two stages 段 — “Without a suggestion, each reaches 95% accuracy within 1,250 updates.” 支持：训练动态：模型先学会无提示查表，后学会抵抗错误提示。
- **[S11]** §5 Two stages 段 — “Within the last 250 updates before it, the average accuracy with a wrong suggestion jumps from 26% to 89%, and the effect falls from 43 to 6 points” 支持：训练动态：转变发生时错误提示下准确率骤升、效应骤降。
- **[S12]** §7 Fine-tuning and reasoning 段 — “Within 25 updates of LoRA fine-tuning, which trains low-rank changes of the weights, it falls from 50.0 to at most 0.2 points with the hint after the question and from 34.0 to at most 4.1 points with the hint before it” 支持：缓解结果：少量任务微调可以消除 Qwen3-4B 上的效应。
- **[S13]** §9 Uses and open questions 段 — “In ordinary documents, relevance is a matter of degree, and applying the test requires deciding which answers must stay fixed.” 支持：论文自述局限：自然文档中相关性是程度问题，应用测试需要额外判断。
- **[S14]** §9 Uses and open questions 段 — “They usually find the right record and side with the hint nevertheless, so finding a record and trusting it over a suggestion may be separate steps.” 支持：论文自述的开放问题：思维链模型找到正确记录却仍跟随提示，说明“找到”与“信任”可能分离。
- **[S15]** §3 第 2 段 — “The 16 models trained with the queried entity as the last token answer every question correctly at 2,000 updates, with or without a wrong suggestion, and none shows an effect.” 支持：边界条件：当被查询实体直接位于最后位置时，两层模型不显示假证人效应。

**论文自述局限**

- 测试覆盖两步问题、显式记录和单个提示，相关性是精确的；在普通文档中相关性是程度问题，应用 equal-function 测试需要先决定哪些答案必须保持不变。
- 思维链模型通常能找到正确记录却仍站在提示一边，说明“找到记录”和“信任记录而非提示”可能是两个分离的步骤，论文未给出机制解释。
- 机制修补实验只在两个 LLM 上完成，其他预训练模型是否共享同样的 key/query 分工，材料没有报告。
- 论文提出 equal-function 配对可作为训练数据来奖励两种输入给出相同答案，但材料没有报告这种训练的实际效果。

**建议后续验证**

- 在自然文档、检索段落或工具输出等相关性模糊的场景中，验证 equal-function 配对测试如何定义“必须保持不变的答案”，以及效应是否仍然显著。
- 在多提示、多跳推理或包含多个无关匹配记录的上下文中，检验假证人效应的大小和机制是否与单提示两步任务一致。
- 对更多预训练 LLM（超出论文修补的两个模型）做 key/query/value 分离修补，检验 attention 机制分工是否普遍。
- 验证用 equal-function 配对作为训练数据（奖励两种输入给出相同答案）能否在不损害正常准确率的前提下降低假证人效应。
- 在思维链模型中检验“找到正确记录”与“信任记录而非提示”是否可以通过针对性干预或训练分开改善。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47085/fig-01.png)

*图 1：Figure 3: The false-witness effect during training. (a,b) Effect in 16 models per table order, measured every 250 updates. Each row is a model, and rows are sorted by the time of the transition. The effect typically grows after a model has learned the task without suggestions (hollow circles: at least 95% correct) and falls sharply at the transition, when the model learns to reject wrong ones (green dots). (c,d) The 15 $g$ -first models with a transition, aligned at their green dots. (c) Accuracy with a wrong suggestion rises and the effect falls within a few hundred updates. (d) How often the model answers Canada, the third answer of Figure 2 c, if Bob’s record supplies it (key and value vector copied) or Alice’s record does (value vector copied). The model switches from Bob’s record to Alice’s. Thin lines show models, and thick lines show means. ｜ 出处：https://arxiv.org/html/2612.47085v1/03_learning.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
