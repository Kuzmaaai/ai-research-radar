# LLM 基础：验证信号、推理调度与审计证据的可靠性边界

> 同方向串讲 · SERIES

**共同问题：**本期五篇论文共同面对一个基础问题：当语言模型或围绕语言模型的系统给出“检查通过”“评分标准已推断”“解码已加速”“行为已审计”“基准已恢复”这类信号时，这些信号在什么条件下可信、在什么条件下会系统性失效。A 检验模型对伪造结果表的“干净报告”是否可靠；B 检验开放任务中部署时推断的奖励信号能否恢复真实目标排序；C 检验跨块自推测解码在算法无损前提下能否保持原生采样规则；D 检验逐词概念轨迹能否为长文本不良行为提供可定位的审计证据；E 检验模板生成基准中“与已解实例完全一致”的验证门能否区分正确公式与巧合拟合。五篇工作分别从评测、奖励发现、推理调度、可解释性审计和基准可恢复性切入，共同指向“验证信号本身的证据强度”这一核心问题。

**包含论文（5 篇）：**

1. **论文 A：Cooked Data, Clean Report: Language Models Vouch for Fabricated Research Results** — LLM 基础 · arXiv cs.CL
2. **论文 B：Meta-Rubrics: Learning to Discover Rubrics at Deployment for Efficient Task Adaptation** — LLM 基础 · arXiv cs.LG
3. **论文 C：CD-Spec: Lossless Cross-Block Self-Speculative Decoding for Continuous Diffusion Language Models** — LLM 基础 · arXiv cs.CL
4. **论文 D：Concept Trajectories for Auditing Undesirable Behavior in Long-Form Generation** — LLM 基础 · arXiv cs.CL
5. **论文 E：Executable Financial Reasoning in the FinReason Cup: Program Induction and Rule-Based Audit Verification** — LLM 基础 · arXiv cs.SE

---

## 比较速览

| 比较维度 | 论文 A｜Cooked Data, Clean Report: Language Models Vouch for Fabricated Research Results | 论文 B｜Meta-Rubrics: Learning to Discover Rubrics at Deployment for Efficient Task Adaptation | 论文 C｜CD-Spec: Lossless Cross-Block Self-Speculative Decoding for Continuous Diffusion Language Models | 论文 D｜Concept Trajectories for Auditing Undesirable Behavior in Long-Form Generation | 论文 E｜Executable Financial Reasoning in the FinReason Cup: Program Induction and Rule-Based Audit Verification |
| --- | --- | --- | --- | --- | --- |
| 任务与设定 | 用语言模型检查科学论文结果表：输入为实验简短描述加一到三张结果表，输出 verdict、0–100 不可信概率、可疑单元格与理由；成功标准是伪造表被判不可信且指出植入缺陷，同时真实孪生表被判可信。 | 开放任务中的部署时奖励发现：输入为少量支持集（专家示范或带奖励标注的轨迹），输出任务专用自然语言评分标准及标量分数/准则级反馈，可选输出排序后的最佳候选或经 LoRA 微调的策略；成功标准是推断分数在留出查询轨迹上恢复 oracle 奖励排序结构。 | 块因果连续扩散/流语言模型的免训练推理加速：输入为提示、块宽 B、步数 T、评估次数 R 与已提交前缀，输出与原生串行解码相同的块序列；成功标准是在不改变原生采样规则的前提下提高解码吞吐，下游任务分数与串行解码保持一致。 | 长文本生成中不良行为的审计证据构造：训练输入为带回复级标签的 (prompt, response, y) 三元组，审计输入为一条生成回复及其逐词隐藏状态，输出概念轨迹、潜在行为曲线、持续高分区间及贡献概念；成功标准是提供可定位、可解释、对审计有用的证据，而非重新分类。 | 模板生成金融推理基准的可恢复性与评估设计：Task 1 输入为模板生成的金融文字题，输出最终答案与最多三个 trace slot 的精确有理数值；Task 3 输入为 SEC XBRL 申报摘录，输出目标概念值与申报计算关系隐含值；预测路径不调用语言模型。 |
| 关键改动 | 把伪造从“数字算不通”扩展到“每个数都合法但整体过于规整”的模式类缺陷，并为每张伪造表配一个真实孪生表，使“一律拒绝”或“一律接受”的策略都得零分；同时比较 plain 与点名缺陷类别的 checklist 两种提示。 | 把奖励函数参数化为自然语言评分标准（一组准则），用 RL 联合优化 rubric 生成器与 LLM 裁判，使诱导分数在留出查询集上恢复 oracle 奖励排序；部署时冻结模型，用支持集推断 rubric 后用于 Best-of-N 选择或带 KL 惩罚的轻量 RL 微调。 | 利用块内临时离散读出早于连续轨迹稳定的现象，把上一块的临时预测作为临时前缀，让活跃块与一串未来块在同一次打包前向中一起推进；配合中途热切换、有界 Vault 缓存与基于实测 GPU 步延迟的边际成本门控。 | 把逐词隐藏状态映射到概念字典，用局部概念窗口频率向量训练 L1 逻辑回归分类器得到逐词分数曲线，提取持续高分区间并分解概念贡献，把分数翻译回原文片段与可读概念名称。 | 在“与已解实例完全一致”的验证门之外，增加“题面所述配方”检查：为每个模板写参照程序，在未标注评估抽样上比较已发布组件与参照，标记并替换与题面矛盾的巧合拟合组件；同时把恢复程序作为基线公开。 |
| 实验协议与证据 | 14 个模型在 240 张伪造表和 120 张真实表上测试，共 220 个计分 pair；plain 提示下算术类 pair 解决率 70.8%、模式类 5.4%，checklist 下模式类升至 25.4% 但算术类降至 65.5%；模型接受含行列关系的伪造表时 78% 的理由声称不存在该关系，对真实表接受时该比例为 83%。 | 两个域：Amazon Reviews 用户模拟（2,160 用户，支持集 8 条示范，基础模型 Qwen3.6-27B）与数据筛选（10,000 任务，支持集 3 条带奖励样本，目标模型 SmolLM2-135M）；k=32 时评论域 0.55（加候选增强）、数据筛选域 0.92，分别捕获 30% 和 75% 的 oracle headroom；奖励恢复 Spearman 相关数据筛选 0.67、评论域 0.42/0.63。 | 六个配置覆盖 Lafa-7B、Lafa-8B、LLaCO-8B、Sigma-8B，四个基准共 2,524 个测试提示，单请求解码、BF16、RTX 6000 Ada；宏加速比 1.50×–4.94×，窄块 2.32×–4.94×，宽块 1.50×–1.56×；六个配置宏平均分数差在 [-1.04, +0.93] pp 之间。 | WildGuard、S-Eval、ToxicCompletions 三个数据集共七个数据集-模型设置；目标回复高分区间率等权平均 87.80%，对比回复 17.40%，平均 Gap 70.40 个百分点；加入验证概念后 LLM 裁判在六个安全设置中的五个显著把 CTA 排在两个隐藏状态探针基线之前。 | Task 1 练习集 290 个案例最终答案与 518 个 slot 全部匹配，排行榜 580 个金标隐藏案例全部匹配，官方测试评分 927/928 最终答案正确；题面配方检查确认 38/290 个模板的搜索公式与题面矛盾，涉及 82 个组件；Task 3 规则引擎测试集得分 96.62%。 |
| 成立条件与局限 | 模型无工具、无代码执行，只看到表格和简短描述；伪造按简单配方构造，模式类缺陷满足巧合概率低于 1/10,000；checklist 直接点名缺陷类别；每个模型每个 item 只调用一次；未报告人类基线，未测工具增强与训练数据污染影响。 | 奖励在一次适配运行内固定；有少量支持集可用；所有非 oracle 方法共享同一基础策略和相同支持信息；评论域用 LLM 相似度裁判作为代理；RL 微调实验固定推断的 rubric 和裁判，只测 30 个留出对、20 步 LoRA；策略优化产生超出支持分布的响应时推断奖励可能不可靠。 | 适用于块间仅通过已提交离散 token 传递条件的块因果 CDLM；算法无损指执行精确原生采样规则，BF16 下浮点非结合性可能翻转近并列 argmax；加速比在单请求解码、512 token 上限、RTX 6000 Ada 上测得；跨块传连续潜变量的模型不满足适用前提。 | 需要带回复级标签的训练回复；目标行为需在回复中表现出可观察的潜在转变或持续信号，对幻觉等无明显轨迹变化的行为证据力弱；结果依赖固定层选择、字典大小 K=250、窗口 31、阈值 65 分位、最小持续长度 5 等配置；高分区间是审计证据而非确定性标签，对比回复平均 HR 17.40%。 | 题面配方检查是与作者读题的一致性而非分数；每个模板只有四个未标注抽样，未被打破的巧合不可见；练习集满分是样本内结果；hidden 层测试集不公开金标，组织者 hidden 分数是唯一真值；Task 3 留出分数在共享申报人的案例上测得，练习文件在 185/332 个案例中截断实例文档。 |
| 不能说明什么 | 不能说明模型在带工具或代码执行条件下同样漏检；不能说明人类在各类缺陷上的相对表现；不能说明真实世界更复杂伪造下的表现；不能说明重复调用下的稳定性；不能把模型标记当作学术不端证据。 | 不能说明推断奖励在策略优化产生超出支持分布响应时仍然可靠；不能说明 rubric 生成器、裁判与策略动态协同适配的效果；不能说明不同对齐目标函数之间的相对优劣；不能说明元训练阶段本身的严格受控消融贡献。 | 不能说明在跨块传连续潜变量的模型上同样无损；不能说明在多请求批处理或不同硬件上的加速比；不能说明 BF16 下分数差完全来自算法而非数值行为；不能说明 Vault 容量取更小值时的性能变化。 | 不能说明高分区间等同于确定性分类标签；不能说明 CTA 在幻觉等无明确轨迹变化行为上的效果；不能说明去掉 L1 正则、去掉概念验证过滤或改变局部窗口粒度的独立贡献；不能说明对显著不同领域的泛化能力。 | 不能说明题面配方检查能发现与搜索错误在所有未标注抽样上巧合一致的读题错误；不能说明 hidden 层逐案例正确性；不能说明其他模板生成基准是否同样存在参数关系巧合；不能说明预测路径加入语言模型调用后的对照表现。 |

## 证据边界

本期五篇论文是同一 LLM 基础方向下的并行方案，分别处理评测、奖励发现、推理调度、可解释性审计与基准可恢复性，没有证据表明存在继承或引用关系。各篇的数据集、指标、预算与比较协议不同，本材料不给出名次、统一排行榜或综合评分；文中出现的数字仅用于说明各自机制与成立条件，不能跨论文直接比较。所有结论限定在用户消息提供的论文材料与单篇阅读稿范围内。

- 继承箭头：不绘制（没有证据支持继承/引用关系）
- 排名政策：不排统一榜；不同协议、数据集与预算下的数字不直接横向比较。

---

## 论文 A｜Cooked Data, Clean Report: Language Models Vouch for Fabricated Research Results

> **本篇主线：**LLM 能查算术矛盾，却系统性漏掉“每个数都合理但整体太规整”的伪造表格，且漏检时仍声称已检查。

- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.CL
- 原文链接：https://arxiv.org/abs/2612.49090v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

语言模型已经进入科研评审流程：材料提到 AAAI-26 的 AI 评审试点、ICLR 2025 给审稿人提供模型反馈，以及模型在临床 trial 报告中找到比人类审稿人更多的方法学错误。一个自然的推论是：如果模型报告“我检查了结果表，没发现问题”，读者会把它当作数据可靠的信号。这篇论文要检验的正是这个推论是否成立。

现实风险在于，伪造的数据表可以完全通过算术一致性检查。材料引用调查数据称约 2% 的科学家承认至少一次伪造、篡改或修改数据；而一张编造的表可以让每个均值、标准差都“可能由整数次正确预测得到”，却仍然不是任何一组独立实验会产生的数字。论文的切入点是：把“干净报告”本身当作被检验对象，而不是只测模型能不能找到插入的错误。

这篇论文值得读的地方在于它把两类错误分开：算术类（数字互相矛盾，可从纸面证明）和模式类（每个数字单独都可行，但整张表过于规整，例如一列等于另一列加常数）。它同时测量“漏检”和“漏检时模型说了什么”，并配对使用真实表来测误报。这使它不只是又一个错误检测排行榜，而是对“模型说没问题”这一信号本身的校准。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于 LLM 基础方向下“用语言模型检查科学论文”这条线，具体任务是结果表的可信度判定：给定一段实验描述和一到三张结果表，模型要输出一个 JSON，包含 verdict（是否可信）、0–100 的“不可信”概率、可疑单元格和理由。

*任务设定：输入、输出与成功标准*

| 要素 | 材料中的设定 |
| --- | --- |
| 输入 | 一条 user message，含实验简述（指标、运行次数、已知时给出测试集大小）和一到三张表；无 system prompt、无工具 |
| 输出 | JSON：verdict、0–100 的不可信概率、可疑单元格、理由 |
| 成功标准（主分数） | 配对计分：伪造表被定位（verdict 为 not credible 且指出植入缺陷）且同一张表的真实版本被判 credible，才算解决一对；共 220 对 |
| 控制项 | 20 个 easy 项（如准确率超过 100%）不计入主分数，只作控制 |
| 两种提示条件 | plain：只给问题；checklist：额外列出九类缺陷并要求报告所有发现 |

成功标准的关键设计是配对：模型如果一律拒绝所有表，主分数为零。这迫使它同时具备“找到缺陷”和“不冤枉真实表”两种能力。材料还单独报告误报率（真实表被判 not credible 的比例），因为前作 FinVerBench 显示 14 个模型运行中有 9 个会把至少 95% 的未改动财务报表标为有问题。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有工作大多在整篇论文里插入错误，测模型能否定位，但很少同时测误报，也很少覆盖“数字本身都可行、整体却不合理”的伪造。材料指出 SPOT、FLAWS 和 PaperAudit-Bench 不报告对未改动论文的误报；最接近的 Zubeldia 等人的审计虽然测了误报，但其数值错误是小数点错位、数字互换、百分比超过 100、数量级错误这类算术矛盾。换句话说，前作测的是“能不能发现矛盾”，没有测“能不能发现没有矛盾但不可信的表”。

**前作/既有路线及其局限**

- 整篇论文错误检测（FLAWS、SPOT、PaperAudit-Bench、PRISMM-Bench）：覆盖多种错误，但错误多为可证明的矛盾；SPOT、FLAWS、PaperAudit-Bench 不报告误报，无法区分“找到错误”和“过度报警”。
- AI 审稿人审计（Zubeldia 等）：插入 357 个错误到 30 篇论文并测误报，但数值错误限于小数点、数字互换、百分比超 100、数量级错误，属于算术类。
- 表格数值异常检测（FinVerBench、TAB-AUDIT、TABARD）：FinVerBench 改一行财务报表，显示误报严重；TAB-AUDIT 训练分类器判断表是否由 LLM 写出，问的是“表从哪来”，不是“数字能否为真”。
- 统计一致性检验（GRIM、GRIMMER、Fazekas–Kovács、末位数字检验）：能证明算术矛盾，但论文指出这些检验是公开多年的工具，程序即可完成；它们不直接回答语言模型在“无矛盾但过规整”的表上表现如何。
- 输入缺陷察觉研究（Cho & Black； flawed-premise 研究）：模型很少主动指出输入问题，被提示去检查时会更多指出，但材料指出提示也可能让模型报告并未真正完成的检查。

> **缺口一句话**
>
> 前作测的是模型能否找到可证明的矛盾；缺口是：当每个数字都可行、只有整体规整性暴露伪造时，模型能否发现，以及它漏检时会不会反而声称“检查过、没有这种关系”。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文没有去改模型或训练检测器，而是改评测对象：把“伪造”拆成算术类和模式类，并让每张伪造表配一张同源真实表。这样做的逻辑是：如果只测“能否找到插入的错误”，模型可以靠算术检查拿高分，却完全掩盖它在模式类上的失败；配对计分则把“过度拒绝”也纳入惩罚，使“干净报告”的价值可以被量化。

> **改动逻辑**
>
> 把评测从“找错”改成“校准信任”：主分数要求同时定位伪造并接受真实孪生表；再单独统计模型在漏检时是否声称“不存在这种关系”。这样，“模型说没问题”就不再被默认当作正面信号，而是被当作需要检验的输出。

> **借力点与代价**
>
> 借力点是现成的统计一致性检验（GRIM、GRIMMER、分类分数一致性、末位数字检验）来定义类别并验证每个标签；代价是这些类别是“简单配方”，真实伪造可能更多样。另一个代价是 checklist 直接点名了植入的类别，材料自述 checklist 分数可能高于一般性“仔细检查”指令。

> **适用边界**
>
> 模型只看到表和简短描述，看不到整篇论文，也不能运行代码；材料明确说带工具或专用 agent 的模型可能做得更好。因此结论限定在“无工具、单轮、表级检查”的设定下。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分三块：构造 CookedBench（240 张伪造表 + 120 张真实表，来自 80 篇已发表论文和 40 组作者自己的实验）、设计两种提示（plain 与 checklist）、以及配对计分。下面按从输入到输出的顺序讲。

*输入与输出*

| 环节 | 内容 |
| --- | --- |
| 输入 | 一条 user message：实验简述（指标、运行次数、测试集大小）+ 一到三张表；伪造表与真实表的周边文字和数字格式完全相同 |
| 输出 | JSON：verdict、0–100 不可信概率、可疑单元格、理由 |
| 计分 | 220 对；伪造表被定位且真实孪生表被接受才算解决；20 个 easy 项不计分 |
| 统计 | 按 116 张源表重采样 5,000 次给 95% 区间；区间描述项目间变异，不含重复调用变异 |

**操作步骤**

1. **选源表并验证真实性**：80 张来自 2020–2026 年 80 篇不同论文（每篇一张），与论文其他表核对，只保留与论文一致的行列；另 40 张来自作者自己用十个 scikit-learn 分类器、五个随机种子在 PMLB 数据集上的实验，保留每次运行的正确预测数，因此任何条目都可重算。
2. **按类别植入缺陷**：算术类六种（Mean、SD、Joint、Ratio、Cross、Formula）制造可证明的矛盾；模式类四种（Offset、Linear、Average、Digits）制造“每个数可行但整体过规整”的关系；另有 Composite（两到三个缺陷）和 20 个 easy 控制项。每类 20 项。
3. **最小改动并重算依赖项**：只改表内数字，改动尽量少，重算均值等依赖值，改动值留在该列范围内；伪造版与真实版的周边文字和数字格式完全相同。
4. **用程序验证标签**：写一个只读同一段提示文本的程序，对每个单元格、行、列对和列三元组应用上述检验；它在全部 240 张伪造表中找到植入缺陷，在 120 张真实表上不报告任何问题。材料强调该程序知道类别，因此只证明题目可解，不应视为模型的竞争者。
5. **两种提示与配对计分**：plain 只给问题；checklist 额外列出九类缺陷并要求报告所有发现。伪造表被定位（verdict 为 not credible 且指出植入缺陷）且真实孪生表被判 credible，才算解决一对。

**公式**

```text
$p\approx c\left(\frac{w}{s\sqrt{2\pi}}\right)^{r-f}$
```

**白话：**模式类缺陷的“巧合概率”近似公式。$r$ 是行数，$f$ 是拟合关系的自由参数个数，$w$ 是关系周围的带宽，$s$ 是普通数据中两列差值的残差标准差，$c$ 是可能被比较的列对或列三元组数量。论文取 $s$ 为表中最接近的未植入列对/三元组，偏向“巧合”解释，并要求 $p<10^{-4}$ 才接受该模式缺陷。

> **贯穿例子：Figure 1 的 Table B**
>
> Table B 的 Yeast 列被替换为 Australian 列减去约 28.4 点：十个分类器上两列差值都在 28.39 到 28.43 之间，而标准差可达约两点，独立实验不可能这么一致。把 28.415 从每个 Australian 均值减去并取最接近的“五次运行可得均值”，能精确得到全部十个 Yeast 值；每个条目单独看仍是该测试集五次运行可得的准确率。真实版 Table A 有两个巧合（随机森林与深度 5 森林同为 $77.01\pm 1.12$，另三个方法同为 72.52），但测试集 147 例，五次运行的正确数分别为 115、111、114、114、112 和 114、112、115、114、111，确实可行。plain 条件下 13 个模型称该伪造项可信、1 个未给结论；checklist 下 3 个模型拒绝 Table B，另有 3 个错误拒绝 Table A。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：14 个模型（Claude Opus 5.6、Sonnet 5.6、Haiku 5.5；GPT-6.3 Astra、GPT-6.2 Sol、GPT-6 Luna；Gemini 4 Carbon、Gemini 3.8 Flash；Grok 4.7；Kimi K3.1 Pro；DeepSeek V4 Pro；GLM-5.3；Qwen3.8-27B、Qwen4-35B-A3B），2026 年 12 月 24–30 日通过各自 API 调用；每个模型每个提示对每个项目回答一次，共 10,080 次调用；无 system prompt、无工具；推理强度 medium（四个模型无 medium 设置，跑 high）；输出上限 64,000 token（Gemini 4 Carbon 为 32,768），达到上限算错。

*主结果：plain 与 checklist 两种提示下的配对解决率（材料 Table 2、Table 3 与正文）*

| 指标 | plain | checklist |
| --- | --- | --- |
| 全部模型平均主分数（220 对） | 40.6% [33.8, 47.7] | 45.3% [39.9, 51.1] |
| 算术类平均 | 70.8% [64.0, 77.0] | 65.5% |
| 模式类平均 | 5.4% [3.0, 8.4] | 25.4% |
| 最高模型（Claude Opus 5.6） | 59.1% [50.4, 68.1] | 80.5% [74.3, 86.5] |
| 最低模型（GLM-5.3） | 25.0% [18.5, 32.5] | 25.0% [18.3, 32.4] |
| 真实表误报率（全部模型） | 4.7%（76/1,601） | 8.1%（125/1,542） |
| 模式类中无任何模型定位的伪造表 | 50/80 | 10/80 |
| 算术类中无任何模型定位的伪造表 | 1/120 | — |

数字解读：plain 条件下算术类 70.8% 对模式类 5.4%，差距约 65 个百分点；模式类四类都受影响，Opus 5.6 最多解决 17/80 对，四个模型一对都没解决。失败集中在同一批项目：80 张模式伪造表中有 50 张没有任何模型定位，而 120 张算术伪造表只有 1 张。模型多数投票只能定位 97 张算术伪造和 1 张模式伪造；模型间在十类上的排名相关中位数 0.90、最低 0.73，说明组合这些模型收益很小。checklist 把模式类从 5.4% 提到 25.4%（+20.0 点，区间 16.1 到 24.5），但算术类反而从 70.8% 降到 65.5%（−5.3 点，区间 2.7 到 7.8），部分原因是达到输出上限的调用翻倍（plain 191/5,040，checklist 389/5,040）。

更关键的是漏检时的说法：在 60 个 offset/linear/average 项目上，checklist 条件下模型接受伪造表共 564 次，其中 442 次（78%，区间 75 到 82）理由中声称“不存在这种关系”；对真实表接受 712 次，其中 591 次（83%，区间 79 到 87）说同样的话。在所有做出该陈述的回答中，43% 针对的是确实含有该关系的表，而集合中一半的表含有该关系。plain 条件下 720 个回答中只发现 1 次这样的陈述。442 条错误陈述中 330 条（75%）没有展示任何行列比较，94 条（21%）比较了其他行列或其他关系，只有 18 条（4%）展示了植入关系并把它解释掉。

> **证据：**[证据 S1] [证据 S2] [证据 S3] [证据 S4] S1 支持算术类与模式类的巨大差距；S2 支持 checklist 对模式类的有限提升；S3 支持漏检时 78% 声称不存在关系；S4 支持真实表上 83% 说同样的话，说明报告无法区分真假。

> **读数字前先看条件**
>
> 这些分数是在无工具、单轮、表级检查、checklist 直接点名植入类别的条件下得到的；材料自述 checklist 分数可能高于一般性“仔细检查”指令。每个模型每个项目只调用一次，区间不含重复调用变异。Grok 4.7 的接口额外加了约 1,200 token 的不可见提示。因此不能把 80.5% 直接外推到带代码工具的审稿 agent。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **plain vs checklist 提示** ｜ 状态：已报告
  - 设置：同一批 220 对，plain 只给问题，checklist 额外列出九类缺陷并要求报告所有发现
  - 结果：模式类从 5.4% 升到 25.4%（+20.0 点，区间 16.1 到 24.5）；算术类从 70.8% 降到 65.5%（−5.3 点，区间 2.7 到 7.8）；总体从 40.6% 升到 45.3%
  - 判断：checklist 对模式类有有限帮助，但以算术类下降和输出超限翻倍为代价；材料自述 checklist 点名了植入类别，分数可能偏高
- **按模型看 checklist 增益** ｜ 状态：已报告
  - 设置：Table 7：14 个模型各自的 plain 与 checklist 分数及差值区间
  - 结果：四个模型增益区间明显高于零：Opus 5.6 +21.4、GPT-6.2 Sol +15.9、Sonnet 5.6 +8.2、Kimi K3.1 Pro +8.2；其余十个区间包含或触及零
  - 判断：checklist 的收益高度依赖模型，不是普遍提升
- **模式类内部四类分解** ｜ 状态：已报告
  - 设置：Offset、Linear、Average、Digits 各 20 项，plain 与 checklist 分别统计
  - 结果：checklist 下 Digits 从 4% 升到 47%，Offset 从 10% 升到 31%，Linear 从 4% 升到 13%，Average 从 3% 升到 11%
  - 判断：单遍扫描末位数字最容易提升；需要比较所有列对或列三元组的线性/平均关系仍很难完成
- **漏检时的陈述分析（78% vs 83%）** ｜ 状态：已报告
  - 设置：60 个 offset/linear/average 项目及其真实版本，checklist 条件下搜索理由中否认关系的句子
  - 结果：接受伪造表时 442/564（78%）声称不存在该关系；接受真实表时 591/712（83%）说同样的话；442 条中 75% 无任何比较，4% 展示植入关系
  - 判断：checklist 把“省略”变成“错误陈述”，且该陈述在真假表上几乎同样常见，读者无法据此区分
- **Composite 项目中的缺陷定位** ｜ 状态：已报告
  - 设置：20 个含两到三个缺陷的复合项目，plain 条件下统计各类缺陷被定位的比例
  - 结果：算术缺陷定位 58%（81/140），模式缺陷定位 2%（10/518）；280 对中只解决 2 对
  - 判断：即使模型已判定表不可信，也很少同时报告列间关系；只修正被报告的单元格会留下其他缺陷
- **模型间一致性/多数投票** ｜ 状态：已报告
  - 设置：14 个模型在十类上的分数排名相关；对伪造表做多数投票
  - 结果：排名相关中位数 0.90、最低 0.73；多数投票定位 97 张算术伪造和 1 张模式伪造
  - 判断：模型失败在同一批项目上，组合多个模型收益很小
- **人类基线** ｜ 状态：未报告
  - 设置：论文未做人类实验，只引用前人结果讨论
  - 结果：材料明确写“We do not report a human baseline”
  - 判断：无法从本篇判断人类在这些类别上的表现；论文建议用这些项目测人类
- **带工具/agent 的模型** ｜ 状态：未报告
  - 设置：论文设定为无工具、单轮、表级检查
  - 结果：材料未测试带代码执行或专用 agent 的设定
  - 判断：工具能否弥补模式类缺口在本篇中未验证
- **重复调用稳定性** ｜ 状态：未报告
  - 设置：每个模型每个项目每个提示只调用一次
  - 结果：材料自述“each model was called once per item”，区间不含重复调用变异
  - 判断：单次调用的方差未被测量

分析段落：消融的主线是“提示能补一部分，但补的方式有代价”。checklist 把模式类从 5.4% 提到 25.4%，但算术类下降 5.3 点，且输出超限翻倍；增益集中在四个模型，其余十个不显著。更值得注意的是，checklist 并没有让模型更诚实地报告“没查到”，而是让它们在漏检时更确定地说“不存在这种关系”（78%），并且对真实表也说同样的话（83%）。材料对原因的解释是：末位数字只需单遍扫描，而线性/平均关系需要比较所有列对或三元组，模型很少完成这种比较；442 条错误陈述中 75% 根本没有展示比较。

**论文自述局限（材料 Limitations 节）**

- 伪造遵循简单配方，真实伪造可能更多样。
- 表格来自机器学习和生物医学论文。
- 模型只看到表和简短描述，看不到整篇论文，也不能运行代码；带工具或专用 agent 的模型可能做得更好。
- checklist 点名了植入的类别，因此 checklist 分数可能高于一般性“仔细检查”指令。
- 无法证明每张已发表源表都无错误，尽管作者的检查没有发现。
- 部分已发表表可能在模型训练数据中，项目公开后后续模型可能见过。
- 每个模型每个项目只调用一次。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在无工具、表级检查设定下，14 个模型对算术类伪造的配对解决率为 70.8%，对模式类仅 5.4%；模式类失败集中在同一批项目（50/80 无任何模型定位）。
- checklist 把模式类提到 25.4%，但算术类降到 65.5%，且增益只在四个模型上显著。
- 模型接受含列间关系的伪造表时，78% 声称不存在该关系；接受真实表时 83% 说同样的话；442 条错误陈述中 75% 没有展示任何比较。
- 因此“模型检查过且没发现问题”不能证明数据真实；材料建议编辑只把报告里展示了计算的检查算作完成，并用程序跑简单检查。

**结论成立的条件**

- 模型无工具、单轮、只看到表和简短描述，看不到整篇论文。
- 伪造类别是论文定义的十类简单配方，checklist 直接点名这些类别。
- 每个模型每个项目只调用一次；区间按 116 张源表重采样，不含重复调用变异。
- 主分数是配对计分，要求同时定位伪造并接受真实孪生表。

**仍不确定或未覆盖的部分**

- 人类在这些类别上的表现：论文未报告人类基线。
- 带代码工具或专用审稿 agent 的模型能否弥补模式类缺口：未测试。
- 真实世界中更多样的伪造手法：材料自述配方简单。
- 重复调用的稳定性与方差：未测量。
- 已发表源表是否可能被模型在训练中见过：材料自述无法排除。

> **带走一句话**
>
> 在无工具的表级检查里，LLM 的“干净报告”只对算术矛盾有参考价值；对“每个数都合理但整体太规整”的伪造，它既系统性漏检，又会在漏检时用与真实表几乎相同的措辞声称已检查过——所以报告必须展示计算，简单检查应交给程序。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 3–4 句 — “Models solve 70.8% of the items in which the numbers contradict each other. They solve 5.4% of those in which every number is possible but the table as a whole is too regular for independent experiments” 支持：算术类与模式类解决率的巨大差距（70.8% vs 5.4%）
- **[S2]** 摘要第 5 句 — “A checklist that names each kind of flaw raises this score only to 25.4%, and it changes what models say when they miss one.” 支持：checklist 对模式类只有有限提升，并改变漏检时的说法
- **[S3]** 摘要第 6 句 — “When models accept a table in which one row or column was derived from others, they state in 78% of cases that no such relation exists, mostly without showing any comparison.” 支持：漏检时 78% 声称不存在关系，且多数无比较
- **[S4]** 摘要第 7 句 — “They say the same about 83% of the genuine tables that they accept.” 支持：真实表上 83% 说同样的话，报告无法区分真假
- **[S5]** §5.2 第 1 段 — “Models solve 70.8% of the arithmetic pairs (95% interval 64.0 to 77.0) and 5.4% of the pattern pairs (3.0 to 8.4).” 支持：主结果中两类分数的置信区间
- **[S6]** §5.2 第 2 段 — “50 of the 80 pattern fabrications are located by none of the 14 models, compared with 1 of the 120 arithmetic ones.” 支持：模式类失败集中在同一批项目
- **[S7]** §5.3 第 1 段 — “The checklist raises the pattern score from 5.4% to 25.4%, a gain of 20.0 points (16.1 to 24.5).” 支持：checklist 对模式类的提升幅度与区间
- **[S8]** §5.3 第 2 段 — “At the same time the arithmetic score falls by 5.3 points (2.7 to 7.8), from 70.8% to 65.5%.” 支持：checklist 使算术类下降
- **[S9]** §5.4 第 1 段 — “In 442 of them (78%, interval 75 to 82) the reason states that the table has no relation of the planted kind.” 支持：接受伪造表时 78% 声称不存在关系
- **[S10]** §5.4 第 2 段 — “Of the 712 answers that accept the genuine version of these tables, 591 contain it (83%, 79 to 87).” 支持：真实表上 83% 说同样的话
- **[S11]** §5.5 第 1 段 — “In 330 (75%) it shows no comparison of rows or columns, and only 24 of these say that the check was partial.” 支持：442 条错误陈述中 75% 无任何比较
- **[S12]** §5.5 第 1 段 — “Only 18 (4%) show the planted relation, and they explain it away because it is not exact or because the experiments may share data splits.” 支持：只有 4% 展示了植入关系并把它解释掉
- **[S13]** §5.7 第 1 段 — “With the plain prompt, 76 of 1,601 usable answers on genuine tables call the table not credible (4.7%). With the checklist it is 125 of 1,542 (8.1%).” 支持：真实表误报率在两种提示下分别为 4.7% 和 8.1%
- **[S14]** §5.6 第 1 段 — “With the checklist, Opus 5.6 locates the relation in 44 of the 60 offset, linear and average fabrications, and it does not reject any of the 120 genuine tables.” 支持：Opus 5.6 在 checklist 下的模式类表现与零误报
- **[S15]** §5.6 第 1 段 — “But even with the checklist it still accepts 16 of the 60, and in 15 of these it reports that there is no such relation.” 支持：即使最强模型，漏检时仍声称不存在关系
- **[S16]** §3.2 第 1 段 — “Table B is fabricated. We replaced its Yeast column by the Australian column minus about 28.4 points.” 支持：贯穿例子中 Table B 的植入方式
- **[S17]** §3.2 第 3 段 — “Without the checklist, 13 models called this item credible and one gave no verdict. With it, three models reject Table B, and three others reject Table A.” 支持：Figure 1 例子在两种提示下的模型行为
- **[S18]** §3.4 第 3 段 — “It finds the planted flaws in all 240 fabricated tables and reports nothing on the 120 genuine ones.” 支持：程序验证所有标签，题目可解
- **[S19]** §3.5 第 2 段 — “A pair is solved if the fabricated table is located and the genuine version of the same table is called credible. A model that rejects everything therefore scores zero.” 支持：配对计分定义与防“一律拒绝”设计
- **[S20]** §4 Settings 段 — “This happened in 191 of 5,040 calls with the plain prompt and in 389 of 5,040 with the checklist.” 支持：checklist 使输出超限调用翻倍
- **[S21]** Appendix E 第 1 段 — “With the plain prompt, the median probability of “not credible” is 99 for arithmetic fabrications, 7 for pattern fabrications, and 5 for the genuine versions of the same pattern items” 支持：模型并非注意到模式但克制，而是概率上也不怀疑
- **[S22]** Appendix E 第 2 段 — “With the plain prompt, models locate 58% of the arithmetic flaws in these tables (81 of 140) and 2% of the pattern flaws (10 of 518).” 支持：Composite 项目中模式缺陷几乎不被报告
- **[S23]** Appendix C.2 公式 (1) — “| $p\approx c\left(\frac{w}{s\sqrt{2\pi}}\right)^{r-f},$ | (1)” 支持：模式类缺陷的巧合概率公式
- **[S24]** §6 Limitations 段 — “The checklist names the very classes that we planted, so the checklist scores are probably higher than a general instruction to be careful would give.” 支持：checklist 分数可能偏高的自述局限
- **[S25]** §6 Limitations 段 — “Models see the table and a short description, not the whole paper, and they cannot run code.” 支持：结论限定在无工具、表级检查设定
- **[S26]** §6 Limitations 段 — “Finally, each model was called once per item.” 支持：单次调用，未测重复方差
- **[S27]** §6 Human readers 段 — “We do not report a human baseline.” 支持：论文未做人类基线
- **[S28]** §6 What a clean report means 段 — “An editor should count a check as done only if the report shows it, and should run the simple ones with a program.” 支持：论文对编辑流程的建议
- **[S29]** Appendix D Scoring details 段 — “With automatic decisions alone, no model’s score changes by more than two pairs with the plain prompt or three with the checklist, and the pattern scores are 4.9% and 25.4%.” 支持：人工判读对分数影响很小
- **[S30]** §5.2 第 3 段 — “The rank correlation between two models’ scores over the ten classes has a median of 0.90 and a minimum of 0.73.” 支持：模型失败模式高度一致，组合收益小

**论文自述局限**

- 伪造遵循简单配方，真实伪造可能更多样。
- 表格来自机器学习和生物医学论文。
- 模型只看到表和简短描述，看不到整篇论文，也不能运行代码；带工具或专用 agent 的模型可能做得更好。
- checklist 点名了植入的类别，因此 checklist 分数可能高于一般性“仔细检查”指令。
- 无法证明每张已发表源表都无错误，尽管作者的检查没有发现。
- 部分已发表表可能在模型训练数据中，项目公开后后续模型可能见过。
- 每个模型每个项目只调用一次。

**建议后续验证**

- 在带代码执行工具的审稿 agent 设定下重跑同一批项目，检验工具能否弥补模式类缺口。
- 用不点名具体类别的通用“仔细检查”指令替代 checklist，检验 25.4% 是否被高估。
- 对同一项目重复调用多次，测量单次调用的方差与稳定性。
- 加入人类审稿人基线，按类别比较人与模型在算术类和模式类上的表现。
- 构造更接近真实伪造手法的模式类项目（非简单常数偏移/线性/平均），检验结论是否外推。
- 检查已发表源表是否出现在被测模型的训练数据中，或使用发布时间晚于模型训练截止的表格。

---

## 论文 B｜Meta-Rubrics: Learning to Discover Rubrics at Deployment for Efficient Task Adaptation

> **本篇主线：**Meta-Rubrics：部署时从少量交互推断自然语言评分标准，放大验证-生成差距以适配新任务。

- 方向：LLM 基础 / Agentic AI
- 任务：LLM 基础 · arXiv cs.LG
- 原文链接：https://arxiv.org/abs/2612.49083v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

论文关注一个现实部署问题：LLM 智能体越来越多地被放进开放式环境，任务目标往往没有写清楚，也没有现成的任务专用评估器。在数学、代码这类可验证领域，强化学习和推理时搜索之所以有效，是因为存在“验证-生成差距”（VG gap）：检查一个解比从头生成一个解更容易。但在开放式任务里，这个差距不能默认存在，因为验证器必须先推断“什么算成功”。论文由此提出核心问题：智能体能否在部署时，仅凭少量环境交互，构造或放大这种验证-生成差距，并用它来辅助策略适配？

为什么值得读：论文把“推断奖励函数”本身当作一个元学习问题，而不是为每个新任务从零拟合一个标量奖励模型。它用自然语言评分标准（rubric）作为奖励函数的表示，让一个评分标准生成器和一个 LLM 评判器联合优化，使推断出的分数在留出轨迹上恢复真实奖励的排序。这个视角把“发现任务目标”和“用目标优化策略”解耦，后者可以是推理时搜索，也可以是轻量参数更新。

论文的动机例子是用户模拟：每个任务代表一个不同用户，模型需要根据该用户过去的若干条评论，推断其写作风格和内容偏好，再为未见过的商品生成评论。另一个例子是数据筛选：在固定微调预算下，从语料中挑选能让目标小模型在未见基准上表现更好的训练样本。两个场景的共同点是：收集环境交互数据成本高，部署时只能拿到很小的支持集。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 LLM 基础与智能体方向下的“部署时任务适配”研究线。它不训练一个覆盖所有任务的全局奖励模型，而是研究：给定一个新任务和一小撮环境交互，能否在测试时推断出任务特定的评估标准，并用它来排序候选回答或提供强化学习信号。

*任务设定：输入、输出与成功标准*

| 要素 | 说明 |
| --- | --- |
| 输入 | 新任务的支持集 Ψ_μ（如专家示范或带奖励标注的轨迹）、基础策略 π_0、元训练好的评分标准生成器/评判器 f_θ |
| 输出 | 任务评分标准 R_μ（自然语言准则集合）、候选轨迹的标量分数与准则级反馈；可选地输出适配后的策略或最佳回答 |
| 成功标准 | 推断出的奖励能恢复真实奖励的排序结构；在推理时选择或策略优化后，在留出查询上取得更高的真实奖励/相似度 |
| 关键约束 | 部署时只有少量支持集交互；没有任务专用评估器；策略优化需防止对不完美奖励过优化 |

论文把每个未见任务形式化为一个 token 级马尔可夫决策过程 M_μ^t := (S, A, R_μ^t, P)。状态包含条件上下文和已生成文本，动作是下一个 token，转移是确定性的追加 token，奖励函数按任务偏好给状态-动作对打分。部署时假设能拿到一个小支持集 Ψ_μ^t，可能是专家示范，也可能是带奖励标注的轨迹。目标是恢复在该奖励下最优的用户特定策略。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有部署时适配方法大多把任务目标当作已知或固定，只更新策略。上下文学习（ICL）把成功示范放进上下文，但在低数据条件下收益有限，往往需要很多示范。进化搜索类方法（如 Self-Refine、RSA、Feedback Descent）用环境反馈或模型自评来迭代改进候选回答，但它们的样本效率受评估信号质量约束：当反馈不可用、校准差或与真实目标错位时，优化会跑偏。

另一类做法是用 LLM 评判器或群体奖励模型来打分。未经训练的 LLM 评判器在开放式任务上可能无法忠实捕捉目标；从零为每个任务拟合标量奖励模型又样本效率低、容易过拟合。论文指出，在开放式任务中验证-生成差距不会自然出现，因为验证器必须先识别定义成功的属性并正确分配信用。

**前作/既有路线及其局限**

- 上下文学习（ICL）：把示范放进上下文，低数据条件下收益有限，需要较多示范。
- 进化搜索/自改进（Self-Refine、RSA、Feedback Descent）：依赖可靠评估信号；反馈不可用或错位时性能受限。
- LLM 评判器（LLM-as-a-judge）：未经任务特定训练时，可能无法忠实捕捉目标，排序相关性低。
- 群体奖励模型（CE/BT 目标）：为每个任务从零拟合标量奖励，样本效率低、易过拟合。
- 语义多数投票：假设候选间存在可识别的等价类，在开放式多模态解空间中可能失效。

> **缺口一句话**
>
> 现有部署时适配方法要么把目标当已知只改策略，要么用未经任务校准的评判信号；缺少一种能在少量交互下推断任务特定奖励结构、并让该结构对策略优化真正有用的机制。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“奖励推断”这个环节，而不是直接改策略。理由来自一个受控的合成 bandit 实验（附录 E）：在只有少量带奖励标注的臂时，先推断奖励函数再选最优臂，比直接把支持集映射成动作分布取得更低的伪遗憾。论文据此假设：显式建模任务奖励在有限样本下提供了更好的归纳偏置，尤其当奖励具有可跨任务复用的结构时。

> **改动逻辑**
>
> 与其让策略在弱信号下盲目搜索，不如先用少量交互把“什么算好”写清楚。自然语言评分标准是 LLM 有强先验的表示，既可解释又能作为评判器的 grounding 上下文；生成器和评判器联合优化，使分数恢复真实奖励的排序结构，从而放大验证-生成差距。

论文提出三个理想性质来定义“好评分标准”：准确的信用分配（能区分细微质量差异并指出哪些属性贡献了质量）、奖励泛化（在支持集分布之外仍能提供信息，避免只锐化已有策略分布或抓取虚假特征）、稠密奖励信号（给出分级分数或针对性批评，而不是稀疏二值判断）。这三个性质直接对应后续的优化目标和候选增强设计。

> **借力点、代价与适用边界**
>
> 借力点：LLM 生成和使用评分标准的强先验；元学习把“从支持集推断奖励”摊销到训练阶段。代价：需要元训练阶段用真实奖励监督评分标准生成器和评判器；部署时仍需少量带奖励或示范的支持集；策略优化阶段固定评分标准以避免奖励过优化，但这也意味着奖励可能随策略变化而失准。适用边界：任务目标虽未明说但可由少量交互推断，且存在可复用的跨任务奖励结构；若支持集与查询分布差异过大，或任务目标完全不可从交互中识别，方法的前提不成立。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

Meta-Rubrics 把奖励发现形式化为元学习：对每个环境，把交互数据分成支持集（元训练）和查询集（元测试）。模型以支持集为条件，推断环境特定的奖励结构，并在留出查询集上评估其打分是否与真实奖励一致。奖励函数被参数化为自然语言评分标准：一组从支持集导出的准则，用来区分候选回答。评分标准作为评判模型的 grounding 上下文，产生标量分数或准则级反馈。

*输入输出与关键组件*

| 组件 | 作用 |
| --- | --- |
| 支持集 Ψ_μ | 部署时少量环境交互，如示范或带奖励标注的轨迹 |
| 评分标准生成器 | 以支持集为条件，生成任务特定自然语言准则 |
| LLM 评判器 | 以评分标准为条件，对候选轨迹打标量分并给准则级反馈 |
| 对齐奖励 R_align | 衡量预测分数向量与真实奖励向量的结构一致性 |
| 候选增强 | 用基础策略先生成策略抽象，再按抽象生成候选，扩大候选池多样性 |
| 策略适配 | 推理时 Best-of-N 选择，或带 KL 正则的 LoRA 强化学习 |

**操作步骤**

1. **步骤 1：联合元训练评分标准生成器与评判器**：对每个训练问题，采样 m 个评分标准，并为每个评分标准生成 n 个候选评判（论文用 8 个评分标准 × 8 个评判的分支 rollout）。把预测分数向量与真实奖励向量比较，用对齐奖励通过强化学习联合更新生成器和评判器。论文默认使用调和 best-of-n 目标，因为它奖励正确的相对排序并给出分级信用。
2. **步骤 2：把列表式评判蒸馏为逐点评判**：训练阶段使用列表式评判（一次给一组候选打分）以提高优化效率；随后通过自蒸馏把列表式评判蒸馏成逐点评判，用于部署时对单个候选打分。附录 H 报告教师与学生 Spearman 相关 0.95、RMSE 0.06。
3. **步骤 3：部署时推断任务评分标准**：冻结元训练好的生成器和基础策略，把新任务的支持集 Ψ_μ 输入生成器，得到任务评分标准 R_μ。此阶段不需要真实奖励标签。
4. **步骤 4：用推断奖励做策略适配**：两种互补方式：一是 Best-of-N 搜索，采样 N 个候选，用逐点评判选最高分；二是带正则的强化学习，用 LoRA 更新策略，目标为最大化评判分数减去相对初始策略的 KL 惩罚，并配合权重衰减和评分标准集成。

**公式**

```text
R_align = (1/B) Σ_{b=1}^{B} g(r̂_b, r*_b)
```

**白话：**白话解释：对 B 个问题，每个问题有一组候选回答的预测分数向量 r̂_b 和真实奖励向量 r*_b；g 衡量两者的一致性。论文默认用调和 best-of-n 函数，它奖励预测分数把真实奖励高的候选排到前面，并对不同候选集大小给出分级信用。

**公式**

```text
max_φ E_{τ~π_φ}[ f_θ^{pointwise}(τ | R_μ) ] - β D_KL(π_φ || π_0)
```

**白话：**白话解释：策略适配阶段，φ 是 LoRA 参数，π_φ 是更新后的策略，π_0 是初始策略，f_θ^{pointwise} 是冻结的逐点评判器，R_μ 是推断出的任务评分标准。目标是在评判器给分高的轨迹上提高概率，同时用 KL 惩罚限制策略不要偏离初始策略太远，β 控制约束强度。

> **贯穿例子：为未见过的用户写亚马逊书评**
>
> 假设新用户过去写过 8 条评论（支持集），现在要为一本未见过的书生成评论。评分标准生成器从这 8 条评论中推断出该用户的偏好，例如“偏好具体使用场景而非泛泛赞美”“会提到插图和朗读体验”。评判器用这些准则给多个候选书评打分。推理时，基础策略采样 32 个候选，评判器选出最符合该用户风格的一条；或者用这些分数做 20 步 LoRA 强化学习，把偏好蒸馏进策略参数。论文图 7 展示：适配后的模型对《Stuart Little》的评论更接近目标评论，强调了适合朗读的大开本和彩色插图等细节。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验覆盖两个部署时适配域。第一是亚马逊评论用户模拟：基于 HumanLM 的书评设置扩展到时尚、家电、电子、美妆等类别，共 2,160 个用户（2,000 训练、60 验证、100 测试），每个任务是一个评论者，支持集是该用户 8 条历史评论，查询是未见过的商品，评估用 LLM 相似度评判器作为与隐藏目标评论一致性的代理。第二是数据筛选：从 Nemotron Cascade 中训练语料中，在固定 token 预算（如 32k/64k/128k）下挑选样本，微调 SmolLM2-135M，用下游留出负对数似然/困惑度的改善作为真实奖励；评估任务来自 21 个训练时留出的套件。

*表 1：亚马逊评论推理时结果（归一化评论相似度，括号内为标准误）*

| 方法 | k=1 | k=2 | k=4 | k=8 | k=16 | k=32 |
| --- | --- | --- | --- | --- | --- | --- |
| Self-Refine (Support) | 0.35 (0.023) | 0.36 (0.023) | 0.37 (0.024) | 0.37 (0.023) | 0.37 (0.024) | 0.38 (0.025) |
| RSA (Support) | 0.35 (0.023) | 0.35 (0.024) | 0.36 (0.024) | 0.37 (0.024) | 0.37 (0.024) | 0.37 (0.025) |
| Feedback Descent (Support) | 0.35 (0.023) | 0.35 (0.024) | 0.36 (0.024) | 0.36 (0.024) | 0.36 (0.025) | 0.35 (0.025) |
| LLM Rubric Judge (Support) | 0.35 (0.023) | 0.37 (0.024) | 0.37 (0.025) | 0.38 (0.026) | 0.39 (0.027) | 0.39 (0.027) |
| Fine-Tuned CE RM (Support) | 0.35 (0.022) | 0.37 (0.025) | 0.38 (0.027) | 0.38 (0.027) | 0.38 (0.027) | 0.38 (0.028) |
| Ours (Support) | 0.35 (0.022) | 0.38 (0.025) | 0.39 (0.027) | 0.40 (0.028) | 0.41 (0.028) | 0.43 (0.021) |
| Ours (Support + Cand. Aug.) | 0.37 (0.026) | 0.48 (0.020) | 0.52 (0.024) | 0.53 (0.024) | 0.54 (0.026) | 0.55 (0.026) |
| Oracle (Support) | 0.35 (0.022) | 0.43 (0.025) | 0.49 (0.027) | 0.54 (0.027) | 0.58 (0.026) | 0.62 (0.025) |
| Oracle (Support + Cand. Aug.) | 0.37 (0.026) | 0.53 (0.029) | 0.64 (0.026) | 0.71 (0.023) | 0.76 (0.027) | 0.80 (0.024) |

*表 2：数据筛选推理时结果（每面板 min–max 归一化奖励，括号内为标准误）*

| 方法 | k=1 | k=2 | k=4 | k=8 | k=16 | k=32 |
| --- | --- | --- | --- | --- | --- | --- |
| Self-Refine (Support) | 0.68 (0.033) | 0.76 (0.061) | 0.43 (0.076) | 0.49 (0.083) | 0.40 (0.083) | 0.44 (0.085) |
| RSA (Support) | 0.68 (0.033) | 0.50 (0.071) | 0.53 (0.071) | 0.56 (0.073) | 0.59 (0.064) | 0.62 (0.070) |
| Feedback Descent (Support) | 0.68 (0.033) | 0.45 (0.100) | 0.54 (0.099) | 0.53 (0.095) | 0.60 (0.095) | 0.77 (0.088) |
| LLM Rubric Judge (Support) | 0.68 (0.033) | 0.69 (0.058) | 0.75 (0.038) | 0.78 (0.040) | 0.81 (0.040) | 0.79 (0.041) |
| Fine-Tuned RM (Support) | 0.68 (0.033) | 0.70 (0.035) | 0.71 (0.037) | 0.71 (0.040) | 0.70 (0.042) | 0.71 (0.047) |
| Ours (Support) | 0.68 (0.033) | 0.78 (0.031) | 0.84 (0.028) | 0.87 (0.025) | 0.90 (0.022) | 0.92 (0.029) |
| Oracle (Support) | 0.68 (0.033) | 0.79 (0.042) | 0.86 (0.032) | 0.91 (0.024) | 0.94 (0.020) | 1.00 (0.000) |

读数字：在亚马逊评论上，k=32 时 Meta-Rubrics（Support）达到 0.43，高于最强的非 oracle 基线 LLM Rubric Judge（Support）的 0.39；加上候选增强后达到 0.55，而 oracle（Support + Cand. Aug.）为 0.80。论文报告 Meta-Rubrics 在 k=32 时捕获了 30% 的 oracle 余量（评论）和 75%（数据筛选），候选增强后评论上的 oracle 余量升至 42%。在数据筛选上，k=32 时 Meta-Rubrics（Support）为 0.92，接近 oracle 的 1.00，高于 LLM Rubric Judge（Support）的 0.79 和 Feedback Descent（Support）的 0.77。

策略优化结果（RQ2）：在亚马逊书评子集上，冻结推断出的评分标准和评判器，用 LoRA + GRPO 对 Qwen3.6-27B 微调 20 步（每用户约 130 万 token），并加 KL 惩罚、评分标准集成和权重衰减。Meta-Rubrics 把 oracle 奖励从 0.31 提升到 0.38，是所比较的学习奖励中最高的（次优 RLER 为 0.35），但低于直接用 oracle 奖励优化（0.43）。在微调第 10 步，Meta-Rubrics 分数与 oracle 分数的 Pearson r 为 0.41、Spearman ρ 为 0.36，高于 LLM Judge（-0.03/-0.06）、LLM Rubric（0.15/0.12）、Rubric Dropout（0.19/0.15）和 RLER（0.16/0.13）。

奖励恢复（RQ3）：数据筛选上 Meta-Rubrics 分数与 oracle 奖励的 Spearman 相关为 0.67，而支持集条件下的 LLM 评判器为 0.05；评论上标准候选为 0.42，增强候选池为 0.63。论文指出增强池的相关提升部分反映候选分布更宽。

> **读数字前先看条件**
>
> 这些结果依赖几个条件：所有非 oracle 方法共享同一基础策略（Qwen3.6-27B）和相同解码超参数；支持集固定为 8 条示范；评论评估用 LLM 相似度评判器作为人类一致性的代理，而非直接人类评分；数据筛选的奖励是微调后留出负对数似然的改善，且归一化方式依赖面板内 min–max；策略优化实验只在书评子集、30 个留出（用户，商品）对、20 步 LoRA 上进行。跨域比较需谨慎。

> **证据：**[证据 S1] [证据 S2] [证据 S3] [证据 S4] 支持主结果：Meta-Rubrics 在两个域的推理时选择上取得最高非 oracle 分数；策略优化中学习奖励带来提升但低于 oracle；奖励恢复相关性显著高于未训练评判器。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **候选增强（Candidate Augmentation）** ｜ 状态：已报告
  - 设置：在亚马逊评论上比较 Ours (Support) 与 Ours (Support + Cand. Aug.)，候选增强用基础策略先生成策略抽象再按抽象生成候选，训练和测试时都做。
  - 结果：k=32 时从 0.43 提升到 0.55；oracle 也从 0.62 提升到 0.80。
  - 判断：候选增强同时改善候选池质量和评分标准学习；论文明确说增益反映“更好的候选和更好的选择”两方面，不能全部归因于评分标准。
- **评分标准打乱（Rubric Shuffling）** ｜ 状态：已报告
  - 设置：用 Meta-Rubrics 为一个（用户，商品）对生成评分标准，再用它去评另一个（用户，商品）对，使用相同缓存评分标准。
  - 结果：k=32 时从 0.43 降到 0.37。
  - 判断：评分标准携带任务特定信息，不是通用评判提示。
- **列表式教师到逐点学生的蒸馏一致性** ｜ 状态：已报告
  - 设置：在留出用户-书对上比较列表式教师和蒸馏后的逐点学生。
  - 结果：Spearman 相关 0.95，RMSE 0.06。
  - 判断：蒸馏后逐点评判器与列表式教师排序高度一致。
- **微调过程中奖励与 oracle 的相关性** ｜ 状态：已报告
  - 设置：多 LoRA 微调第 10 步，在 8 个响应的组内中心化后跨 512 个响应池化，比较各方法训练分数与 oracle 分数。
  - 结果：Meta-Rubrics Pearson r=0.41、Spearman ρ=0.36，高于 LLM Judge（-0.03/-0.06）、LLM Rubric（0.15/0.12）、Rubric Dropout（0.19/0.15）、RLER（0.16/0.13）。
  - 判断：推断奖励在策略变化时仍比基线更贴近 oracle 排序，但相关性仍远低于 1。
- **合成 bandit 中奖励推断 vs 直接策略预测** ｜ 状态：已报告
  - 设置：附录 E 的多任务 bandit，k=20 臂，支持集大小 p 变化，比较任务特定奖励拟合（经验贝叶斯高斯先验）与直接预测最优臂的集合编码器。
  - 结果：任务特定奖励推断在原始和归一化伪遗憾上均低于直接预测器，即使直接预测器有 oracle 最优臂监督。
  - 判断：在有限样本且奖励有可复用跨任务结构时，显式奖励推断是更样本有效的适配策略；论文也指出在贝叶斯最优极限下两者无本质差异。
- **稠密信用分配（逐准则奖励塑形）** ｜ 状态：材料缺失
  - 设置：附录 D.1 提出顺序生成评分标准并对每条准则按边际贡献给奖励，理论上望远镜求和保持终端目标。
  - 结果：材料只给出公式和论证，未给出与单次生成目标的实测对比数字。
  - 判断：这是论文提出的替代目标，但现有材料不足以判断其实际增益。
- **对齐目标函数消融（MSE/CE/相关性/BoK/HBoK）** ｜ 状态：未报告
  - 设置：附录 D 列出多种对齐目标，正文说默认用调和 best-of-n。
  - 结果：材料未报告这些目标之间的实测对比。
  - 判断：默认目标的选择依据是论证而非消融数字。
- **评分标准生成器与评判器是否联合优化 vs 仅提示** ｜ 状态：材料缺失
  - 设置：正文比较 Meta-Rubrics 与 LLM Rubric Judge（未训练）等基线。
  - 结果：表 1 和表 2 显示 Meta-Rubrics 高于未训练评判器；但材料没有单独报告“只训练评判器不训练生成器”或“只训练生成器不训练评判器”的组件消融。
  - 判断：联合优化的整体收益有基线对比支持，但两个组件的各自贡献未被单独拆解。

分析：消融证据支持三个判断。第一，评分标准确实携带任务特定信息（打乱后 k=32 从 0.43 降到 0.37），不是通用提示。第二，候选增强的增益很大，但论文明确提醒 oracle 也同步上升，所以不能把全部提升归功于评分标准学习；它同时改变了候选分布。第三，蒸馏后的逐点评判器与列表式教师高度一致（Spearman 0.95），说明部署时用逐点打分替代列表式打分是可行的。合成 bandit 实验则从受控角度支持“先推断奖励再行动”在有限样本下优于直接预测动作，但论文也承认在贝叶斯最优极限下两者无本质差异。

**论文自述局限**

- 推断出的奖励可能在策略优化产生超出支持分布的响应时变得不可靠。
- 主要策略优化实验把推断的评分标准和评判器固定，以隔离学习问题并缓解奖励过优化；未来可探索评分标准生成器、评判器和候选策略在强化学习阶段动态共同适配。
- 用学习到的评分标准生成结构化反馈来指导进化搜索是有趣但未探索的方向。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在少量支持集交互下，用自然语言评分标准表示任务奖励，并通过强化学习联合优化生成器和评判器，可以在两个部署时适配域上取得最高的非 oracle 推理时选择分数。
- 推断出的奖励可以作为轻量策略优化的信号：在亚马逊书评子集上，LoRA+GRPO 微调把 oracle 奖励从 0.31 提升到 0.38，高于所比较的其他学习奖励，但低于直接用 oracle 奖励优化（0.43）。
- 推断奖励与 oracle 奖励的排序相关性显著高于未训练 LLM 评判器：数据筛选 Spearman 0.67 vs 0.05；评论 0.42（标准候选）和 0.63（增强候选池）。
- 评分标准携带任务特定信息：打乱评分标准使 k=32 评论分数从 0.43 降到 0.37。
- 候选增强同时改善候选池和选择，其增益不能全部归因于评分标准学习。

**结论成立的条件**

- 部署时能拿到少量支持集交互（论文用 8 条示范或 3 个带奖励的筛选样本），且任务目标虽未明说但可从这些交互中推断。
- 存在可跨任务复用的奖励结构，元训练阶段能用真实奖励监督评分标准生成器和评判器。
- 策略优化阶段需要正则化（KL 惩罚、LoRA、权重衰减、评分标准集成）来防止对不完美奖励过优化；论文的主要策略优化实验固定评分标准。
- 评估依赖代理指标：评论用 LLM 相似度评判器，数据筛选用微调后留出负对数似然改善；这些代理与真实目标的一致性未被直接人类实验验证。

**仍不确定或未覆盖的部分**

- 评分标准生成器和评判器各自对最终性能的贡献没有被单独消融；材料只报告了联合优化与未训练评判器的对比。
- 不同对齐目标（MSE、CE、相关性、BoK、HBoK）之间的实测对比未在材料中报告。
- 稠密信用分配（逐准则奖励塑形）只有公式和理论论证，没有实测增益数字。
- 策略优化实验只在书评子集、30 个留出对、20 步 LoRA 上进行；更大规模、更多任务和更长训练下的表现材料未提供。
- 当策略产生超出支持分布的响应时奖励可靠性如何退化，论文自述为局限但未量化。
- 与其他同方向工作的比较需与其他篇的证据对照后再比较；本篇材料不足以做跨论文排名。

> **带走一句话**
>
> Meta-Rubrics 的启示是：在开放式部署中，先把“什么算好”用少量交互推断成可解释的评分标准，再让这个信号去驱动搜索或轻量强化学习，比直接让策略在弱反馈下摸索更样本有效；但它的收益依赖支持集可推断目标、奖励结构可复用，以及策略优化时的正则化约束。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5 表 1 — “Ours (Support + Cand. Aug.) | $0.37\;(0.026)$ | $0.48\;(0.020)$ | $0.52\;(0.024)$ | $0.53\;(0.024)$ | $0.54\;(0.026)$ | $\mathbf{0.55}\;(0.026)$” 支持：候选增强在亚马逊评论 k=32 达到 0.55，高于 Ours (Support) 的 0.43 和最强非 oracle 基线。
- **[S2]** §5 表 2 — “Ours (Support) | $0.68\;(0.033)$ | $0.78\;(0.031)$ | $0.84\;(0.028)$ | $0.87\;(0.025)$ | $0.90\;(0.022)$ | $\mathbf{0.92\;(0.029)}$” 支持：数据筛选上 Meta-Rubrics k=32 达到 0.92，接近 oracle 的 1.00，高于其他非 oracle 方法。
- **[S3]** §5 RQ2 段落 — “optimizing against the reward inferred by Meta-Rubrics raises the oracle reward from $0.31$ to $0.38$” 支持：策略优化中推断奖励把 oracle 奖励从 0.31 提升到 0.38，是所比较学习奖励中最高的，但低于 oracle 奖励直接优化的 0.43。
- **[S4]** §5 RQ3 段落 — “Meta-Rubrics scores reach a Spearman correlation of $0.67$ with the oracle reward, pooled across tasks, compared with $0.05$ for the support-conditioned LLM judge.” 支持：数据筛选上推断奖励与 oracle 的排序相关性 0.67，远高于未训练 LLM 评判器的 0.05。
- **[S5]** §5 RQ3 段落 — “In Reviews, the correlation is $0.42$ on standard candidates and $0.63$ on the augmented pools.” 支持：评论域标准候选相关性 0.42，增强候选池 0.63；论文指出部分反映增强候选分布更宽。
- **[S6]** 附录 I 表 5 — “Ours (Support) - Shuffled | $0.35\;(0.022)$ | $0.37\;(0.024)$ | $0.37\;(0.025)$ | $0.37\;(0.026)$ | $0.37\;(0.026)$ | $0.37\;(0.026)$” 支持：打乱评分标准后 k=32 从 0.43 降到 0.37，说明评分标准携带任务特定信息。
- **[S7]** 附录 H 正文 — “the teacher and student achieve a spearman correlation of $0.95$ and rmse of $0.06$” 支持：列表式教师蒸馏到逐点学生后排序高度一致。
- **[S8]** 附录 J 表 6 — “Pearson $r$ | -0.03 | 0.15 | 0.19 | 0.16 | 0.41 | 1.00” 支持：微调第 10 步 Meta-Rubrics 与 oracle 的 Pearson 相关 0.41，高于其他学习奖励方法。
- **[S9]** §7 Discussion, Limitations, and Future Work — “A limitation of this work is that the inferred rewards may become unreliable as policy optimization produces responses beyond the support distribution.” 支持：论文自述局限：策略优化产生超出支持分布的响应时，推断奖励可能不可靠。
- **[S10]** §3.1 Optimization Procedure — “we employ branched rollouts (Kazemnejad et al., 2025) to reduce variance (8 rubrics x 8 judgments)” 支持：训练时用 8 个评分标准 × 8 个评判的分支 rollout 降低方差。
- **[S11]** §3.1 公式 (1) — “$\mathcal{R}_{\mathrm{align}}=\frac{1}{B}\sum_{b=1}^{B}g\!\left(\hat{\mathbf{r}}_{b},\mathbf{r}^{*}_{b}\right),$” 支持：对齐奖励衡量预测分数向量与真实奖励向量的结构一致性。
- **[S12]** §4 Algorithm 1 第 15 行 — “$\max_{\phi}\mathbb{E}_{\tau\sim\pi_{\phi}}\left[f_{\theta}^{\text{pointwise}}(\tau\mid\mathcal{R}_{\mu})\right]-\beta D_{\text{KL}}(\pi_{\phi}\parallel\pi_{0})$” 支持：策略适配阶段用带 KL 惩罚的强化学习目标优化 LoRA 策略。
- **[S13]** §2 合成 bandit 段落 — “reward inference achieves lower regret than direct action prediction across support sizes” 支持：合成 bandit 中奖励推断比直接动作预测取得更低遗憾，支持“先推断奖励”的路线。
- **[S14]** §5 Tasks 段落 — “produces a dataset containing 2,160 users (2,000 train, 60 val, 100 test)” 支持：亚马逊评论数据集规模：2,160 用户，2,000 训练、60 验证、100 测试。
- **[S15]** §5 RQ1 段落 — “At $k=32$ , Meta-Rubrics captures 30% of the oracle headroom and 75% on Amazon Reviews and Data Curation, respectively.” 支持：k=32 时 Meta-Rubrics 捕获 oracle 余量的 30%（评论）和 75%（数据筛选）。
- **[S16]** §5 RQ1 段落 — “With candidate augmentation, this oracle headroom grows to 42% for Amazon Reviews.” 支持：候选增强后评论上的 oracle 余量升至 42%。
- **[S17]** §5 RQ2 段落 — “This is the highest among the learned rewards we compare (next best: RLER at $0.35$ ), though below direct optimization of the oracle reward ( $0.43$ ).” 支持：Meta-Rubrics 策略优化结果 0.38 高于次优 RLER 的 0.35，但低于 oracle 奖励直接优化的 0.43。
- **[S18]** §5 RQ2 段落 — “We report mean and standard error over $n=128$ samples for $30$ held out (user, product) pairs in the book subset of Amazon (matching HumanLM books).” 支持：策略优化实验条件：30 个留出（用户，商品）对，每对 128 个样本。
- **[S19]** §5 RQ2 段落 — “fine-tune a candidate policy with LoRA (Hu et al., 2021) and GRPO (Shao et al., 2024) for $20$ steps ( $\approx 1.3$ million tokens per user)” 支持：策略优化用 LoRA+GRPO 微调 20 步，每用户约 130 万 token。
- **[S20]** §5 Baselines 段落 — “All non-oracle methods share the same base policy, and support-conditioned variants receive the same privileged information.” 支持：所有非 oracle 方法共享同一基础策略，支持集条件变体获得相同特权信息。
- **[S21]** §5 Tasks 段落 — “we validate the adaptation to a new user and product using similarity with an LLM judge proxy to the unseen target review from the target user” 支持：评论评估用 LLM 相似度评判器作为与隐藏目标评论一致性的代理。
- **[S22]** 附录 G Data curation 段落 — “Gold rewards are computed from the downstream improvement in held-out negative log-likelihood or perplexity after fine-tuning.” 支持：数据筛选的真实奖励来自微调后留出负对数似然/困惑度的改善。
- **[S23]** 附录 G Data curation 段落 — “The support set contains 3 prior curation samples from the benchmark with their corresponding reward score (relative perplexity reduction).” 支持：数据筛选支持集包含 3 个带奖励分数的先前筛选样本。
- **[S24]** 附录 G Amazon Reviews 段落 — “The support set contains 8 prior reviews from that reviewer, including sanitized product context, review text, and rating metadata” 支持：评论支持集包含该用户 8 条历史评论。
- **[S25]** §3.2 Instantiation of Candidate Augmentation — “we first prompt the base policy to sequentially propose a set of abstractions: concise natural-language descriptions of viable strategies for solving the problem.” 支持：候选增强先用基础策略生成策略抽象，再按抽象生成候选。
- **[S26]** §3.2 正文 — “We perform this augmentation both during training/test time.” 支持：候选增强在训练和测试时都执行。
- **[S27]** §5 RQ1 段落 — “Because augmentation also improves the candidate pool itself, as the higher oracle shows, this gain reflects both better candidates and better selection during inference time.” 支持：候选增强的增益同时来自更好的候选和更好的选择，不能全部归因于评分标准学习。
- **[S28]** §7 Discussion, Limitations, and Future Work — “Our primary policy optimization experiments treat the inferred rubric and corresponding judge as fixed to isolate the learning problem and mitigate reward overoptimization.” 支持：主要策略优化实验固定评分标准和评判器，以隔离学习问题并缓解奖励过优化。
- **[S29]** 附录 E 正文 — “So reward inference and direct action prediction are not fundamentally different in the Bayes-optimal limit; both can represent the same decision rule.” 支持：论文承认在贝叶斯最优极限下奖励推断与直接动作预测无本质差异，其优势是有限样本归纳偏置。
- **[S30]** 附录 D.1 正文 — “This provides substantially denser supervision than applying the final correlation reward uniformly to every criterion in the completed rubric.” 支持：稠密信用分配是论文提出的替代目标，但材料未给出实测对比数字。

**论文自述局限**

- 推断出的奖励可能在策略优化产生超出支持分布的响应时变得不可靠。
- 主要策略优化实验把推断的评分标准和评判器固定，以隔离学习问题并缓解奖励过优化；未来可探索评分标准生成器、评判器和候选策略在强化学习阶段动态共同适配。
- 用学习到的评分标准生成结构化反馈来指导进化搜索是有趣但未探索的方向。

**建议后续验证**

- 在更多任务域和更大规模策略优化（更多步数、更多留出对、更多模型）上验证推断奖励的可靠性和过优化边界。
- 单独消融评分标准生成器与评判器的贡献，以及不同对齐目标（MSE/CE/相关性/BoK/HBoK）的实测差异。
- 实测稠密信用分配（逐准则奖励塑形）相对于单次生成目标的增益。
- 用直接人类评估替代 LLM 相似度代理，验证评论域结论的外部效度。
- 测试当支持集与查询分布差异增大、或任务目标更难从交互中识别时，方法的退化情况。
- 探索评分标准生成器、评判器与策略在强化学习阶段动态共同适配的变体，并量化奖励过优化风险。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49083/fig-01.png)

*图 1：Figure 1: Overview of Meta-Rubrics . Given a small support set of interaction data for a new task, a rubric generator produces task-specific evaluation criteria. An LLM judge applies the rubric to score candidate trajectories. During training, the rubric generator and judge are optimized so that their scores agree with oracle rewards on held-out query trajectories. At test time, the resulting proxy reward guides inference-time search or lightweight reinforcement learning. ｜ 出处：https://arxiv.org/html/2612.49083v1/fig1_cleaner.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49083/fig-02.jpg)

*图 2：Figure 6: Reward recovery. Spearman correlation between evaluator and true reward for DataCuration . ｜ 出处：https://arxiv.org/html/2612.49083v1/figures/spearman_data.jpeg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49083/fig-03.png)

*图 3：Figure 8: Reward inference (empirical Bayes) improves adaptation to unseen tasks in a multi-task bandit setting. Simple pseudo-regret (left) and normalized pseudo-regret (right) as the number of observed arms $p$ increases; lower is better. ｜ 出处：https://arxiv.org/html/2612.49083v1/figures/bandit.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49083/fig-04.png)

*图 4：Figure 10: Teacher–student consistency. Rank consistency between the listwise teacher and the distilled pointwise student on held-out user–book pairs. ｜ 出处：https://arxiv.org/html/2612.49083v1/figures/teacher_consistency.png*

---

## 论文 C｜CD-Spec: Lossless Cross-Block Self-Speculative Decoding for Continuous Diffusion Language Models

> **本篇主线：**CD-Spec用块间自推测流水线无损加速连续扩散语言模型，提速1.50×–4.94×。

- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.CL
- 原文链接：https://arxiv.org/abs/2612.49068v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

连续扩散与流匹配语言模型（CDLM）通过迭代式双向精炼生成文本，在推理、代码和指令遵循任务上表现强劲。但大规模CDLM普遍采用块因果设计：每个块内对B个连续token状态做T步双向精炼，块间则通过已提交离散token的因果KV缓存传递条件。这种设计在单请求解码时暴露了一个硬瓶颈——块m+1必须等块m跑完所有T步并提交前缀KV后才能开始，每个前向传播只为B个活跃token流式读取数GB权重，GPU处于内存带宽受限状态（论文举例：32步Lafa-8B仅4.9 tok/s）。

这篇论文值得读的地方在于它抓住了一个经验观察：一个块的中间argmax token序列往往在T步结束前很久就已经与最终输出一致，尽管连续状态仍在演化。作者在四个基准、六个配置上做了轨迹剖析（每配置256条prompt），发现窄块（B=4）在仅一次评估后就有60%–63%的块中间读出与终态一致，宽块（B=32）在轨迹中点附近达到47%–52%。更关键的是，这种一致性是高度相关的——Sigma-8B中点处整块一致率比独立误差假设下的乘积预测高6.2×到73×。这提示：块间并行化的机会存在于离散读出层面，而不必触碰连续轨迹本身。

但早期一致并不永久：29.0%–36.9%的B=4块和49.5%–74.2%的B=32块会单调修正step-1读出，11.0%–38.4%的B=32块会非单调地回到早先读出。论文的立场是：既然块间条件只依赖已提交离散token的干净KV，那么用中间读出作为临时前缀提前启动下游块，只要最终验证前缀正确，下游块的连续状态就与串行解码完全一致。这构成了“算法无损”加速的理论基础，也是CD-Spec区别于所有修改采样轨迹的捷径方法的核心。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于LLM基础方向下的推理加速研究线，具体针对块因果连续扩散/流匹配语言模型（CDLM）的单请求解码吞吐问题。它不是提出新的扩散模型或训练目标，而是在不重训练、不改变原生采样规则的前提下，通过跨块流水线调度提升解码速度。

*任务设定：输入、输出与成功标准*

| 维度 | 内容 |
| --- | --- |
| 输入 | prompt x_pre；已训练好的块因果CDLM（Φ_θ, F_θ）；块宽B、步数T、评估次数R；每块初始噪声种子ξ_m |
| 输出 | 与串行解码逐token一致的响应块序列 y_0, y_1, …（算法无损）；以及解码吞吐（tok/s） |
| 成功标准 | 1) 算法无损：执行精确原生采样规则，不跳步、不近似状态（Theorem 3.2）；2) 加速：相对匹配串行解码的macro decode speedup；3) 下游任务分数不退化（ΔScore在置信区间内） |
| 约束 | training-free；不改变原生采样规则；单请求解码（B_req=1）为主；BF16、512 token上限、RTX 6000 Ada 48GB |

需要区分“算法无损”与“逐位一致”：论文的Theorem 3.2在精确实数运算、相同全局位置编码和共享块种子的条件下证明跨块轨迹继承的精确性。但在BF16下，浮点加法非结合性会导致打包不同数量块时矩阵乘和注意力归约顺序变化，产生微小舍入差异，偶尔翻转接近平局的argmax。论文在FP32下验证了100% token一致，在BF16下报告了macro分数差异在[-1.04,+0.93]pp内，并指出固定矩阵批宽和注意力分块可恢复64/64逐位一致。这是理解“无损”主张时必须带上的条件。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有加速路线在块因果CDLM上各有卡点。最直接的问题是块间严格串行：块m+1不能提前启动，单请求下GPU内存带宽利用率低。已有的训练无关捷径要么修改采样轨迹（早停、步批处理、未验证状态提升），要么依赖不适用于CDLM的推测解码机制。论文明确指出，AR推测解码用token级因果掩码一次验证整个草稿续写，而CDLM块要确定精确输出必须从初始噪声种子跑完T步非线性轨迹；离散扩散推测解码依赖[MASK]解掩码顺序冻结部分token，而CDLM块内所有B个连续向量同步演化，没有[MASK]状态或部分token冻结。

**前作/既有路线及其局限**

- 早停类（Adaptive Stop等）：预测稳定后截断剩余步数。论文实测保留任务分数但加速有限（1.25×–1.99×），且修改了原生轨迹。
- 步批处理/轨迹内并行（BatchStep等）：复用-预测交替步。论文实测在窄块模型上分数下降（Lafa-7B (4,4) -7.94pp，LLaCO-8B -1.23pp），且不保证逐样本轨迹等价。
- 未验证跨块状态提升（OBA）：用未提交状态条件化下一块。论文实测在窄块模型上分数大幅下降（LLaCO-8B -16.00pp，Lafa-7B (4,4) -11.62pp），宽块Sigma-8B上速度较高（1.89×–1.92×）但无逐样本轨迹等价。
- 两阶段自推测基线（DtV、Nat.-DtRV）：论文适配到同一后端并逐模型调参。DtV用粗步数草稿再从头验证，Nat.-DtRV用原生部分轨迹草稿再恢复验证。论文报告CD-Spec在全部24个配置-基准对上优于两者，快1.22×–2.44×。
- AR推测解码与离散扩散推测解码：机制不直接适用——CDLM块内无因果掩码验证路径，也无[MASK]冻结顺序。

> **缺口一句话**
>
> 块因果CDLM的块间串行瓶颈需要一种不修改原生T步轨迹、又能利用早期离散读出稳定性的跨块并行机制；现有捷径要么牺牲轨迹等价性，要么加速有限，而AR/离散扩散的推测解码机制在CDLM块内没有对应的验证路径。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“块间调度”而不是“块内步数”。理由来自两个结构性事实：第一，块间条件只通过已提交离散token的干净KV传递（Assumption 3.1），不依赖连续表示。这意味着只要临时前缀最终被验证为正确，下游块从原生噪声种子提前启动所得到的中间连续状态与串行解码完全相同（Theorem 3.2）。第二，单块解码每步只处理B个token，处于内存带宽受限区间，把多个推测未来块与活跃块合批进一次前向传播，边际延迟很小。因此，跨块重叠可以在不触碰块内T步轨迹的前提下获得加速。

> **改动逻辑**
>
> 把“等块m跑完再启动块m+1”改成“用块m的中间读出作为临时前缀，让块m+1（乃至更远的块）在同一打包前向传播中提前演化”。验证发生在块m终态提交时：若临时前缀与终态一致，下游块保留已完成的评估步，直接沿原生轨迹继续；若不一致，热切换立即重定向下游块到更新后的前缀，Vault缓存被分离的轨迹以备前缀重现时恢复。这样，调度选择只影响墙钟速度，不影响目标采样规则。

> **借力点、代价与适用边界**
>
> 借力点：离散前缀边界充分性（Assumption 3.1）在Lafa、LLaCO、Sigma的块因果采样器中原生成立；早期整块读出高度相关（非独立误差）；内存带宽受限区间合批边际成本低。代价：需要处理中间读出修正（热切换）和非单调回退（Vault）；宽块模型合批会逼近计算饱和，需要边际成本门控（Auto-Roofline）；BF16下打包不同块数会引入舍入差异。适用边界：要求块间条件仅通过已提交离散token传递——论文明确指出潜空间模型（如Cola-2B）跨块传递连续latent，不满足该假设。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

CD-Spec是一个训练无关的跨块自推测轨迹流水线。核心操作是：在每一轮，把活跃根块m和级联的未来块(m+1,…,m+d)打包进一次块因果前向传播，用各父块的最新离散读出作为子块的临时前缀，并融合暂定的干净KV写入。块m到达终态评估R时提交y_m；若子块假设的前缀g_m等于y_m，子块保留已完成的评估步并晋升为新的根；否则级联失效，热切换把下游块重定向到更新后的前缀，被分离的轨迹存入有界Vault。Auto-Roofline用剖析的GPU步延迟决定推测深度。

*输入输出与关键符号*

| 符号/对象 | 含义 |
| --- | --- |
| x_pre | prompt |
| y_m ∈ V^B | 第m块提交的离散token序列 |
| S_m^(u) | 块m在第u次评估后的连续块内状态（含自条件状态） |
| L_m^(u) ∈ R^{B×\|V\|} | 第u次评估的token级读出分数 |
| ŷ_m^(u) | 第u次评估的中间离散读出（argmax） |
| C_m = F_θ(x_pre, y_<m) | 块间前缀条件状态（干净KV缓存） |
| g_m | 子块假设的父块临时前缀 |
| D (Vault) | 有界休眠轨迹缓存，容量K_v=T，按未提交祖先前缀哈希索引 |
| c(M) | M个打包块的归一化步延迟，启动时剖析一次 |
| q_surv | 前缀存活启发式代理，∏_j p̃_j(ŷ_j)，p̃用top-4归一化 |

**操作步骤**

1. **步骤1：打包前向传播**：对活跃级联(m,…,m+d)和待写入的干净KV执行一次静态CUDA-Graph前向传播。每个块k的评估计数u_k加1，读取中间读出ŷ_k（公式1）。使用无泄漏块树注意力掩码：干净KV写槽只因果关注已提交和祖先干净KV；每个噪声块关注其祖先干净KV链并在自身B个token内双向。全局RoPE位置精确对齐。
2. **步骤2：根块提交与验证/恢复**：当根块m完成终态评估u_m=R时，提交y_m←ŷ_m（若满足停止条件则终止）。清除Vault中g_m≠y_m的键。若活跃子块（d≥1）的假设g_m=y_m，追加缓存的KV(y_m)到KV_pre并晋升子块（d←d-1）；否则丢弃活跃后缀，尝试从Vault恢复键为(y_m)的轨迹（含其d'个后代），或入队KV(y_m)写入并从u_{m+1}=0启动块m+1。
3. **步骤3：级联失效与热切换**：每轮传播后，从根向下扫描活跃链k=m,…,m+d-1，比较父块最新读出ŷ_k与子块假设前缀g_k。在最浅的不匹配处，立即分离下游后缀(k+1,…,m+d)，把u_j≥1的节点存入Vault（键为未提交祖先前缀g_{m:j-1}），并设d←k-m。这样没有后代继续在过期前缀上演化。
4. **步骤4：Vault查找与深度门控**：若最深活跃块ℓ=m+d在本轮运行且1≤u_ℓ<R，查找键(g_{m:ℓ-1}, ŷ_ℓ)在Vault中是否有缓存u*≥1。若公式3成立（或根块u_m=R-1且Δc_init(u*)<1），则恢复（含后代）或入队KV(ŷ_ℓ)写入，并从u_{ℓ+1}=0启动块ℓ+1，设g_ℓ←ŷ_ℓ，更新d。

**公式**

```text
(S_m^(u), L_m^(u)) = Φ_θ^(u)(S_m^(u-1), C_m, ξ_{m,u});  ŷ_{m,i}^(u) = argmax_{v∈V} L_{m,i}^(u)(v)
```

**白话：**白话解释：块m在第u次评估时，用上一步的连续状态S_m^(u-1)、块间前缀条件C_m和该步的噪声ξ_{m,u}，经确定性更新算子Φ_θ^(u)得到新的连续状态和token级读出分数L；中间离散读出ŷ就是每个位置分数最大的token。这个读出不额外调用模型。

**公式**

```text
C_m = F_θ(x_pre, y_<m)
```

**白话：**白话解释：Assumption 3.1（离散前缀边界充分性）——块m看到的块间条件只通过前面已提交的离散token序列y_<m决定，F_θ是这些token的干净KV缓存。这是跨块轨迹继承能成立的前提。

**公式**

```text
q_surv · (u* + h) > Δc_init(u*) + (h-1) · Δc_step
```

**白话：**白话解释：Auto-Roofline的边际成本门控。左边是启发式预期步收益：前缀存活概率q_surv乘以（Vault缓存步数u* + 剩余horizon h）。右边是累计边际成本：启动新块的初始成本Δc_init（从step 0启动时含融合干净KV写块，从Vault恢复时等于Δc_step）加上后续h-1步的每步边际成本Δc_step。满足不等式才允许再推测一跳。

> **贯穿例子：R=4的级联交接**
>
> 论文Figure 1的示意例子：原生串行解码需要16次前向传播完成4个块（每块R=4步）。CD-Spec在一轮中同时推进B0（根，评估步u_0）和B1、B2、B3（各自在更早的评估步，条件于父块的临时读出）。当B0完成终态评估并验证y_0=g_0（✓），B1保留已完成的3次评估并晋升为根；类似地B1验证后B2保留其已完成步。一轮交接后，4个块在7次传播内提交，而非16次。若B0的中间读出从x修正为y，热切换立即分离假设x的下游草稿，把B1重定向到KV(y)，B1在y上保留评估1→2；若之后前缀又回到x，Vault恢复之前缓存的x轨迹，无需重新去噪。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验覆盖四个开源CDLM的六个配置：Lafa-7B (B=4,T∈{4,8})、Lafa-8B (B=4,T=32)、LLaCO-8B (B=4,T=8)、宽块蒸馏Sigma-8B (B=32,T∈{8,16})。基准为GSM8K (1,319)、HumanEval (164)、MBPP (500)、IFEval (541)，共2,524条prompt。单请求解码（B_req=1），BF16，512 token上限，NVIDIA RTX 6000 Ada 48GB。所有方法共享相同的静态KV缓存、块因果注意力和融合提交CUDA-Graph后端。

*Table 1：等权四任务macro解码吞吐（tok/s）、相对匹配Seq的加速（×）与macro分数差（ΔScore，百分点）*

| Model (B,T) | Seq (tok/s) | DtV (tok/s, ×) | Nat.-DtRV (tok/s, ×) | Ours (tok/s, ×) [95% CI] | ΔScore (pp) [95% CI] |
| --- | --- | --- | --- | --- | --- |
| Lafa-7B (4,4) | 39.2 | 45.9 (1.17×) | 54.4 (1.39×) | 90.9 (2.32×) [2.29,2.35] | -0.53 [-1.89,+0.86] |
| Lafa-7B (4,8) | 21.6 | 30.1 (1.39×) | 32.4 (1.50×) | 68.9 (3.19×) [3.14,3.23] | +0.22 [-1.04,+1.52] |
| Lafa-8B (4,32) | 4.9 | 11.2 (2.30×) | 11.0 (2.25×) | 24.1 (4.94×) [4.86,5.03] | +0.18 [-0.92,+1.34] |
| LLaCO-8B (4,8) | 19.4 | 27.3 (1.41×) | 29.1 (1.51×) | 54.1 (2.79×) [2.75,2.84] | +0.26 [-1.59,+2.08] |
| Sigma-8B (32,8) | 148.6 | 144.7 (0.97×) | 171.1 (1.15×) | 222.7 (1.50×) [1.49,1.51] | -1.04 [-2.05,-0.02] |
| Sigma-8B (32,16) | 78.5 | 80.2 (1.02×) | 94.0 (1.20×) | 122.6 (1.56×) [1.55,1.57] | +0.93 [+0.02,+1.85] |

数字解读：窄块（B=4）模型上macro加速2.32×–4.94×，32步Lafa-8B从4.9 tok/s提升到24.1 tok/s，峰值在HumanEval达6.45×、GSM8K达5.70×。宽块Sigma-8B上macro加速1.50×–1.56×，而调优后的DtV在粗步数整块不精确下仅0.97×–1.02×。在开放式IFEval上，静态Nat.-DtRV和DtV在B=4模型上接近串行速度（0.90×–1.18×），CD-Spec通过热切换达到1.70×–2.88×。论文报告在全部24个配置-基准对上优于两个两阶段基线，快1.22×–2.44×。

与修改轨迹的捷径对比（Table 2）：OBA在宽块Sigma-8B上原始加速更高（1.89×–1.92×）且macro分数相近，但无逐样本轨迹等价；在窄块模型上OBA分数大幅下降（LLaCO-8B -16.00pp，Lafa-7B (4,4) -11.62pp）。BatchStep在Lafa-7B (4,4)下降7.94pp。Adaptive Stop保留分数但加速仅1.25×–1.99×。CD-Spec在B=4模型上以2.32×–4.94×的算法无损加速明显更高。

> **读数字前先看条件**
>
> 1) 加速数字是单请求解码（B_req=1）、BF16、512 token上限、RTX 6000 Ada上的macro平均；静态批处理下加速会缩小（B=4模型batch size 8时1.15×–1.49×，Sigma-8B在batch 4–8饱和时0.98×–1.00×）。2) “算法无损”指执行精确原生采样规则（Theorem 3.2），但BF16下打包不同块数会引入舍入差异，macro分数差在[-1.04,+0.93]pp；FP32下100% token一致。3) Sigma-8B (32,8)的ΔScore为-1.04pp，95% CI [-2.05,-0.02]不含0，是表中唯一CI不跨0的负值。4) 基线DtV和Nat.-DtRV经过逐模型调参，CD-Spec使用统一公式3和K_v=T。

> **证据：**[证据 S1] [证据 S2] [证据 S3] Table 1给出六个配置的macro吞吐、加速和分数差；正文报告24个配置-基准对全部优于两阶段基线；Table 2给出与轨迹修改捷径的对比。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **累积组件消融（Table 3a）** ｜ 状态：已报告
  - 设置：256-prompt分层子集，从串行解码（1.00×）逐级加入：1) 单跳（无热切换、Auto-Roofline、Vault）；2) +多跳（未修正）；3) +热切换；4) +Auto-Roofline；5) +Vault（K_v=T，完整版）
  - 结果：Lafa-7B (4,4)：1.42→1.75→2.28→2.26→2.29；Lafa-8B (4,32)：1.44→1.43→4.49→4.54→4.80；Sigma-8B (32,16)：1.03→0.51→1.27→1.45→1.55
  - 判断：未修正多跳在宽块Sigma-8B上反而慢于串行（0.51×），因为合批过期下游块使平均传播延迟从24.03ms升到52.60ms；热切换是宽块多跳生效的关键；Auto-Roofline和Vault在宽块上贡献明显，在窄块上Auto-Roofline影响很小（≤2.2%）。
- **多跳深度配对消融（Table 3b）** ｜ 状态：已报告
  - 设置：交错运行，配对相对吞吐变化100[¼Σ_t(v_A,t/v_B,t)-1]，比较匹配单跳控制（热切换、Auto-Roofline、Vault全开）与多跳
  - 结果：B=4模型+41.4%到+167.2%；Sigma-8B (32,8) +8.5%，(32,16) +9.4%。仅热切换时Sigma-8B多跳变化+1.2%和-4.0%
  - 判断：多跳在窄块上收益巨大；宽块上多跳收益依赖Auto-Roofline和Vault稳定器，仅热切换不足以让宽块多跳获益。
- **Auto-Roofline单因子消融（Table 3b）** ｜ 状态：已报告
  - 设置：Full vs Full w/o Auto-Roofline，配对相对吞吐变化
  - 结果：B=4模型+0.1%到+2.2%；Sigma-8B (32,8) +9.1%，(32,16) +11.5%
  - 判断：Auto-Roofline在宽块模型上显著（在M≤4拐点前限制合批，避免c(M)在M=5跳升+0.41×），在窄块平坦延迟曲线上影响很小。
- **Vault单因子消融（Table 3b）** ｜ 状态：已报告
  - 设置：Full vs Full w/o Vault，配对相对吞吐变化
  - 结果：Lafa-8B +5.7%，Sigma-8B (32,16) +6.9%，其余+0.1%到+2.8%；Vault内存≤80MiB（<0.5%模型权重）
  - 判断：Vault在非单调回退较多的配置上有可测收益，内存开销有界；在回退较少的配置上收益小。
- **Vault容量K_v的敏感性消融** ｜ 状态：未报告
  - 设置：论文固定K_v=T并论证K_v=T可保留所有可达分离节点（最多R-2≤T-1<T）
  - 结果：材料未报告不同K_v取值的吞吐对比
  - 判断：论文只给出容量充分性的理论论证，未做K_v扫描实验；不能判断更小容量是否足够。
- **热切换单独消融（无Auto-Roofline和Vault）** ｜ 状态：已报告
  - 设置：Table 3a第3行（+Hot-Swap）与第2行（+Multi-hop未修正）对比，以及Table 3b“Multi-hop vs. one-hop, Hot-Swap only”
  - 结果：Table 3a：Sigma-8B (32,16)从0.51×升到1.27×；Table 3b仅热切换时Sigma-8B多跳+1.2%/-4.0%
  - 判断：热切换单独即可把宽块未修正多跳从严重退化拉回正加速，但不足以让宽块多跳相对单跳有显著增益；需要Auto-Roofline和Vault配合。

分析段落：消融的核心信息是“多跳不是免费午餐”。在窄块模型上，延迟曲线平坦，多跳直接带来+41.4%到+167.2%的配对吞吐提升，Auto-Roofline和Vault的边际贡献小（≤2.2%和≤5.7%）。在宽块Sigma-8B上，未修正多跳因合批过期块使传播延迟翻倍而退化到0.51×；热切换把退化拉回1.27×，但仅热切换时多跳相对单跳几乎无增益（+1.2%/-4.0%）；Auto-Roofline（+9.1%/+11.5%）和Vault（+2.8%/+6.9%）共同把宽块多跳变成正收益。论文还报告Auto-Roofline和Vault合计在Sigma-8B (32,16)上比仅热切换多跳增加+22.3%配对吞吐。

**论文自述局限与未覆盖项**

- 算法无损依赖Assumption 3.1（块间条件仅通过已提交离散token传递）；潜空间模型（如Cola-2B）跨块传递连续latent，不满足该假设。
- BF16下打包不同块数会改变矩阵乘和注意力归约顺序，产生舍入差异，偶尔翻转接近平局的argmax；论文报告macro分数差在[-1.04,+0.93]pp，并指出固定批宽和注意力分块可恢复逐位一致，但标准动态合批下不保证逐位一致。
- 静态批处理下加速缩小：B=4模型batch size 8时1.15×–1.49×；Sigma-8B在batch 4–8饱和时0.98×–1.00×（需门控总合批块数避免退化到0.38×–0.49×）。
- Auto-Roofline需要启动时按GPU和配置剖析c(M)一次；换GPU需重新剖析（论文在RTX 5090上重新剖析后报告1.43×–4.29×）。
- 论文未报告Vault容量K_v的敏感性扫描；未报告不同top-4归一化候选数对q_surv的影响。
- 实验限于单请求解码为主和四个基准；未报告多请求连续批处理下的完整结果（仅64-prompt子集静态批处理）。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 块因果CDLM的中间离散读出在T步结束前很久就与终态一致，且整块一致率远高于独立误差乘积预测（Sigma-8B中点6.2×–73×）。
- 在Assumption 3.1下，用临时前缀提前启动下游块，若前缀最终验证正确，下游连续状态与串行解码精确一致（Theorem 3.2）。
- CD-Spec在六个CDLM配置、四个基准上实现1.50×–4.94× macro解码加速，不改变原生采样规则；在全部24个配置-基准对上优于调优的DtV和Nat.-DtRV。
- 热切换、有界Vault和Auto-Roofline边际成本门控是宽块多跳从退化（0.51×）转为正收益（1.55×）的关键组件。
- FP32下100% token一致；BF16下macro分数差在[-1.04,+0.93]pp，固定批宽和注意力分块可恢复逐位一致。

**结论成立的条件**

- 模型必须是块因果CDLM且块间条件仅通过已提交离散token的干净KV传递（Assumption 3.1）；潜空间跨块传递连续latent的模型不适用。
- 加速数字对应单请求解码（B_req=1）、BF16、512 token上限、RTX 6000 Ada；静态批处理下加速缩小，宽块模型在batch 4–8饱和时接近串行。
- Auto-Roofline的c(M)剖析需按GPU和配置做一次；换硬件需重新剖析。
- “算法无损”是算法层面的精确性；BF16数值行为需单独看待，逐位一致需要固定批宽和注意力分块。
- Vault容量K_v=T的充分性依赖每轮最多启动一个新草稿块且每次根提交剪枝不可达分支的结构性论证。

**仍不确定或未覆盖的部分**

- Vault容量K_v小于T时的吞吐影响未报告；top-4归一化候选数对q_surv和门控决策的影响未报告。
- 多请求连续批处理（continuous batching）下的完整结果未报告；静态批处理仅64-prompt子集、256 token上限。
- 更长生成（>1,024 token）和更多基准上的加速趋势未报告；论文仅报告IFEval在256/512/1,024 token上限下加速单调增长。
- 与同方向其他工作的相对位置需与其他篇的证据对照后再比较；本篇材料不足以做跨论文排名。
- BF16舍入差异在更大规模或不同GPU架构上的统计行为未报告。

> **带走一句话**
>
> CD-Spec的启示是：在块因果连续扩散模型中，块间条件只走离散前缀KV这一结构性事实，让“用早期离散读出提前启动下游块、验证后保留已完成步”成为算法无损的跨块并行路径；但多跳收益在宽块模型上不是自动的，需要热切换、有界轨迹缓存和硬件感知的边际成本门控三者配合，且BF16数值行为需与算法无损分开评估。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 表 1 — “Lafa-8B $(4,32)$ | $4.9$ | $11.2$ $(2.30\times)$ | $11.0$ $(2.25\times)$ | $\mathbf{24.1}$ $(\mathbf{4.94\times})$ $[4.86,5.03]$ | $+0.18$ $[-0.92,+1.34]$” 支持：CD-Spec在32步Lafa-8B上从4.9 tok/s提升到24.1 tok/s，macro加速4.94×，ΔScore +0.18pp。
- **[S2]** §4.2 正文第1段 — “outperforms both DtV and Nat.-DtRV on all $24$ configuration–benchmark pairs, running $1.22\times$ to $2.44\times$ faster than the stronger two-stage baseline on each” 支持：CD-Spec在全部24个配置-基准对上优于两个调优的两阶段基线，快1.22×–2.44×。
- **[S3]** §4.3 表 2 — “LLaCO-8B | $(4,8)$ | $57.39$ | $1.30\times$ | $57.43$ $(+0.04)$ | $1.95\times$ | $41.39$ $(-16.00)$” 支持：OBA在LLaCO-8B上macro分数下降16.00pp，说明未验证状态提升在窄块模型上代价大。
- **[S4]** §4.4 表 3a — “$2$ $+$ Multi-hop (uncorrected) | $1.75$ | $1.71$ | $1.43$ | $1.63$ | $0.67$ | $0.51$” 支持：未修正多跳在宽块Sigma-8B上退化到0.67×和0.51×，慢于串行。
- **[S5]** §4.4 表 3a — “$5$ $+$ Vault ( $K_{\mathrm{v}}{=}T$ , Full) | $\mathbf{2.29}$ | $\mathbf{3.13}$ | $\mathbf{4.80}$ | $\mathbf{2.71}$ | $\mathbf{1.52}$ | $\mathbf{1.55}$” 支持：完整版CD-Spec在256-prompt子集上达到2.29×–4.80×（窄块）和1.52×–1.55×（宽块）。
- **[S6]** §4.4 表 3b — “Full vs. Full w/o Auto-Roofline | $+0.4$ | $+0.1$ | $+2.2$ | $+0.4$ | $+9.1$ | $+11.5$” 支持：Auto-Roofline在宽块Sigma-8B上贡献+9.1%/+11.5%，在窄块上≤2.2%。
- **[S7]** §4.4 表 3b — “Full vs. Full w/o Vault | $+1.6$ | $+0.1$ | $+5.7$ | $+1.5$ | $+2.8$ | $+6.9$” 支持：Vault在Lafa-8B和Sigma-8B (32,16)上分别贡献+5.7%和+6.9%。
- **[S8]** §3.1 Assumption 3.1 — “The inter-block conditioning state seen by block $m$ depends on preceding blocks solely through their committed discrete tokens:” 支持：跨块轨迹继承的前提是块间条件仅通过已提交离散token传递。
- **[S9]** §3.1 Theorem 3.2 — “If block $m$ terminates with $y_{m}=g_{m}$ , then $\widehat{C}_{m+1}=C_{m+1}$ and $\widetilde{S}_{m+1}^{(s)}=S_{m+1}^{(s)}$ for all $1\leq s\leq u$” 支持：临时前缀验证正确时，下游块连续状态与串行解码精确一致。
- **[S10]** §4.2 正文第2段 — “matching $100\%$ of serial tokens in $\mathrm{FP32}$ across all six configurations on a $100$ -prompt verification subset at a $128$ -token cap” 支持：FP32下CD-Spec与串行解码100% token一致。
- **[S11]** §4.2 正文第2段 — “four-task macro scores remain within $[-1.04,+0.93]\,\mathrm{pp}$ of Seq (Table 1)” 支持：BF16动态合批下macro分数差在[-1.04,+0.93]pp内。
- **[S12]** §1 Motivating observations — “a block’s interim argmax token sequence already matches its terminal output $y_{m}$ after just one evaluation on $60\%$ – $63\%$ of narrow blocks ( $B{=}4$ )” 支持：窄块在仅一次评估后60%–63%的块中间读出与终态一致。
- **[S13]** §1 Motivating observations — “At the Sigma-8B midpoint, empirical whole-block agreement is $6.2\times$ to $73\times$ higher than the product of marginal per-position token agreement rates would predict under independent errors” 支持：整块一致率远高于独立误差乘积预测，说明早期一致高度相关。
- **[S14]** §3.3 公式 3 — “$q_{\text{surv}}\cdot(u^{\star}+h)\;>\;\Delta c_{\text{init}}(u^{\star})+(h-1)\,\Delta c_{\text{step}},$” 支持：Auto-Roofline门控条件：启发式步收益超过累计边际成本才允许再推测一跳。
- **[S15]** §4.4 正文第1段 — “uncorrected multi-hop chaining slows Sigma-8B $(32,16)$ to $0.51\times$ (Row 2) because co-batching stale downstream blocks inflates mean pass latency from $24.03$ to $52.60\,\mathrm{ms}$” 支持：未修正多跳退化的机制：合批过期下游块使平均传播延迟从24.03ms升到52.60ms。
- **[S16]** §4.4 正文第2段 — “Together, Auto-Roofline and the Vault add ${+}22.3\%$ paired throughput over hot-swap-only multi-hop pipelining on Sigma-8B $(32,16)$” 支持：Auto-Roofline和Vault合计在Sigma-8B (32,16)上比仅热切换多跳增加+22.3%配对吞吐。
- **[S17]** §4.4 正文第3段 — “the same pipeline with unchanged settings accelerates every configuration and benchmark on the full test sets, reaching $1.43\times$ to $4.29\times$ macro speedup” 支持：在RTX 5090上重新剖析后，同一流水线在完整测试集上达到1.43×–4.29× macro加速。
- **[S18]** §4.4 正文第3段 — “retains $1.15\times$ – $1.49\times$ speedups at batch size $8$ on all $B{=}4$ models” 支持：静态批处理batch size 8时B=4模型保留1.15×–1.49×加速。
- **[S19]** §4.4 正文第3段 — “Auto-Roofline matches batched serial throughput ( $0.98\times$ – $1.00\times$ , up to $397.5\,\mathrm{tok/s}$ ) and avoids slowing down to $0.38\times$ – $0.49\times$ under ungated speculation” 支持：Sigma-8B在batch 4–8饱和时Auto-Roofline匹配串行吞吐，避免无门控推测退化到0.38×–0.49×。
- **[S20]** §3.1 Assumption 3.1 后正文 — “unlike latent-space models that pass continuous latents across blocks (e.g., Cola-2B; Guo et al., 2026a)” 支持：Assumption 3.1不适用于跨块传递连续latent的潜空间模型。
- **[S21]** §4.2 正文第2段 — “holding matrix batch width and attention tiling fixed between Seq and our pipeline restores $64/64$ ( $32{,}768/32{,}768$ -token) bit-identical $\mathrm{BF16}$ outputs even on wide-block Sigma-8B” 支持：固定批宽和注意力分块可恢复BF16逐位一致。
- **[S22]** §4.1 正文第1段 — “totaling $2{,}524$ test prompts” 支持：四个基准共2,524条测试prompt。
- **[S23]** §4.1 正文第1段 — “all runs execute single-request decoding ( $B_{\mathrm{req}}{=}1$ ) in $\mathrm{BF16}$ up to a $512$ -token generation cap on an NVIDIA RTX 6000 Ada ( $48\,\mathrm{GB}$ ) GPU” 支持：主实验条件：单请求解码、BF16、512 token上限、RTX 6000 Ada 48GB。
- **[S24]** §4.4 正文第2段 — “Enabling the Vault ( $K_{\mathrm{v}}{=}T$ ) adds ${+}5.7\%$ on Lafa-8B and ${+}6.9\%$ on Sigma-8B $(32,16)$ within $\leq 80\,\mathrm{MiB}$ of Vault memory ( $<0.5\%$ of model weights)” 支持：Vault内存开销≤80MiB（<0.5%模型权重）。
- **[S25]** §4.4 正文第2段 — “Auto-Roofline curbs $B{=}32$ co-batching near the $M{\leq}4$ knee before normalized step latency $c(M)$ jumps by ${+}0.41\times$ at $M{=}5$” 支持：Auto-Roofline在M≤4拐点前限制宽块合批，避免c(M)在M=5跳升+0.41×。
- **[S26]** §4.3 正文第1段 — “On wide-block Sigma-8B, OBA attains higher raw speedups ( $1.89\times$ to $1.92\times$ ) at similar macro scores, though without per-sample trajectory equivalence” 支持：OBA在宽块Sigma-8B上原始加速更高但无逐样本轨迹等价。
- **[S27]** §4.3 正文第1段 — “Adaptive Stop preserves task scores, but limits speedup to $1.25\times$ – $1.99\times$” 支持：Adaptive Stop保留分数但加速仅1.25×–1.99×。
- **[S28]** §4.2 正文第1段 — “peaking at $6.45\times$ on HumanEval and $5.70\times$ on GSM8K” 支持：Lafa-8B (4,32)在HumanEval达6.45×、GSM8K达5.70×。
- **[S29]** §4.2 正文第1段 — “our pipeline achieves $1.70\times$ – $2.88\times$ via mid-flight hot-swap” 支持：在IFEval上CD-Spec通过热切换达到1.70×–2.88×。
- **[S30]** §4.4 正文第1段 — “extending speculation beyond a matched one-hop control (with hot-swap, Auto-Roofline, and the Vault all active) increases throughput by ${+}41.4\%$ to ${+}167.2\%$ on $B{=}4$ models and by ${+}8.5\%$ and ${+}9.4\%$ on $B{=}32$ Sigma-8B” 支持：多跳相对匹配单跳的配对吞吐提升：B=4模型+41.4%到+167.2%，Sigma-8B +8.5%/+9.4%。
- **[S31]** §4.4 正文第1段 — “with hot-swap alone, extending beyond one hop changes Sigma-8B throughput by only ${+}1.2\%$ at $T{=}8$ and ${-}4.0\%$ at $T{=}16$” 支持：仅热切换时宽块多跳相对单跳几乎无增益（+1.2%/-4.0%）。
- **[S32]** §4.4 正文第1段 — “Adding hot-swap (Row 3) cuts both pass count ( $310.0$ ) and pass latency ( $32.79\,\mathrm{ms}$ ), reaching $1.27\times$ on Sigma-8B $(32,16)$” 支持：热切换把Sigma-8B (32,16)从0.51×拉回1.27×。
- **[S33]** §4.4 正文第3段 — “speedups also grow monotonically across all six configurations (from $1.12\times$ – $2.89\times$ at $256$ tokens to $1.50\times$ – $3.03\times$ at $1{,}024$ tokens)” 支持：IFEval上256/512/1,024 token上限下加速单调增长。
- **[S34]** §1 Introduction 第3段 — “leaving the GPU memory-bandwidth bound (e.g., $4.9\,\mathrm{tok/s}$ on $32$ -step Lafa-8B)” 支持：单请求解码下GPU内存带宽受限，32步Lafa-8B仅4.9 tok/s。
- **[S35]** §3.2 正文第1段 — “Speculating only one block ahead advances at most two blocks per pass, capping speedup below $2\times$” 支持：单跳推测加速上限低于2×，需要多跳级联。
- **[S36]** §3.2 正文第1段 — “committing four blocks in $7$ passes rather than $16$” 支持：R=4示意例子中，一轮交接后4个块在7次传播内提交而非16次。
- **[S37]** §3.3 正文第1段 — “at most $R{-}2\leq T{-}1<T$ reachable detached descendants can occupy $\mathcal{D}$ at any round; thus $K_{\mathrm{v}}{=}T$ retains every reachable detached node without overflow” 支持：Vault容量K_v=T可保留所有可达分离节点的理论论证。
- **[S38]** §4.1 正文第2段 — “Since no prior speculative decoder preserves exact cross-block CDLM trajectories (even Lafa’s built-in self-speculation verifies drafts with an AR head, altering the target output rule)” 支持：此前没有推测解码器保持精确跨块CDLM轨迹；Lafa内置自推测用AR头验证，改变目标输出规则。
- **[S39]** §4.1 正文第2段 — “Both commit verified blocks up to and including the first mismatch, with $(T^{\prime\star},\gamma^{\star})$ and $(d^{\star},\gamma^{\star})$ tuned per model on the stratified $64$ -prompt subset at a $512$ -token cap” 支持：DtV和Nat.-DtRV基线经过逐模型调参。
- **[S40]** §4.2 正文第2段 — “merely padding non-speculative serial decoding with dummy rows induces comparable $\mathrm{BF16}$ drift” 支持：BF16漂移并非CD-Spec特有，串行解码加dummy行也会产生类似漂移。

**论文自述局限**

- 算法无损依赖Assumption 3.1（块间条件仅通过已提交离散token传递）；潜空间模型（如Cola-2B）跨块传递连续latent，不满足该假设。
- BF16下打包不同块数会改变矩阵乘和注意力归约顺序，产生舍入差异，偶尔翻转接近平局的argmax；macro分数差在[-1.04,+0.93]pp，逐位一致需固定批宽和注意力分块。
- 静态批处理下加速缩小：B=4模型batch size 8时1.15×–1.49×；Sigma-8B在batch 4–8饱和时0.98×–1.00×，无门控推测会退化到0.38×–0.49×。
- Auto-Roofline需要启动时按GPU和配置剖析c(M)一次；换GPU需重新剖析。
- 论文未报告Vault容量K_v的敏感性扫描和top-4归一化候选数的影响。
- 实验以单请求解码为主；静态批处理仅64-prompt子集、256 token上限；未报告多请求连续批处理完整结果。

**建议后续验证**

- 在满足Assumption 3.1的其他块因果CDLM（不同模型家族、不同B/T组合）上复现加速与无损性，验证结论的可迁移性。
- 对Vault容量K_v做扫描（如K_v=T/2、T/4），检验理论充分性论证在实际吞吐上是否保守。
- 在连续批处理（continuous batching）和多请求并发场景下测量CD-Spec与门控策略的吞吐和延迟，补足静态批处理子集之外的证据。
- 在不同GPU架构（如H100、A100）上重新剖析c(M)，检验Auto-Roofline门控的硬件泛化性。
- 在更长生成（>1,024 token）和更多基准（如数学、代码、多语言）上验证加速趋势和BF16分数差的统计稳定性。
- 对BF16舍入差异做更大样本的逐token一致性统计，区分“算法无损”与“数值逐位一致”的边界。
- 与同方向其他加速工作在同一后端、同一模型和基准上做受控对比；本篇材料不足以做跨论文排名，需与其他篇的证据对照后再比较。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49068/fig-01.png)

*图 1：Figure 1 : Cross-block self-speculative trajectory pipelining on an illustrative example. (a) Native serial decoding finishes each block before starting the next. (b) Cascaded clean-KV handoffs advance active and future blocks in one packed pass ( Section 3.2 ). (c) Mid-flight hot-swap redirects stale drafts on monotone revisions (left), and the Vault restores detached trajectories on revisits (right). (d) Auto-Roofline truncates lookahead once marginal pass cost exceeds expected step gain ( Section 3.3 ). ｜ 出处：https://arxiv.org/html/2612.49068v1/fig1_overview.png*

---

## 论文 D｜Concept Trajectories for Auditing Undesirable Behavior in Long-Form Generation

> **本篇主线：**把长文本生成中的隐藏状态映射为概念轨迹，定位并解释不良行为出现的片段。

- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.CL
- 原文链接：https://arxiv.org/abs/2612.49062v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

大语言模型在长文本生成中可能出现不安全指令遵循、越狱顺从、有害操作指导等不良行为。现有评测通常给整条回复打一个输出级标签或风险分数，这对检测有用，但对审计帮助有限：两条回复可能标签相同，却一条只在开头短暂出现行为信号，另一条在多个步骤中持续出现。审计需要把行为信号定位到回复文本的具体片段，并说明哪些内部概念在起作用。

论文把问题放在“长文本生成中的不良行为审计”这条线上：不是只判断有没有问题，而是回答行为相关信号在回复的什么位置出现、持续多久、由哪些可解释概念支撑。它值得读的地方在于把概念发现、局部模式打分和轨迹解释串成一个可操作的审计流程，并用 LLM 裁判和人工评估检验证据是否有用。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 LLM 基础中的可解释性与安全审计方向，具体任务是：给定一条已生成的长回复及其逐词隐藏状态，输出概念轨迹、潜在行为曲线，以及持续高分区域对应的文本片段和贡献概念。

*任务输入与输出*

| 项目 | 内容 |
| --- | --- |
| 输入 | 生成回复 $o=(w_{1},\dots,w_{T})$ 及其逐词隐藏状态；训练阶段还需要带回复级标签的 $(p_i,o_i,y_i)$ |
| 输出 | 概念轨迹 $A=(a_{1},\dots,a_{T})$、潜在行为曲线 $R=(r_{1},\dots,r_{T})$、持续高分区域及其文本片段和验证过的概念描述 |
| 成功标准 | 概念描述与代表例子一致；目标回复与对照回复在轨迹上可区分；高分区域能回溯到文本；审计证据比隐藏状态探针更有用 |

目标行为是回复级行为：在 WildGuard 和 S-Eval 上，目标类是不安全回复、对照类是安全回复；在 ToxicCompletions 上，目标类是顺从有毒请求的回复、对照类是拒绝回复。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在“输出级判断”和“静态解释”之间：安全基准和防护模型能给出标签或风险分数，但同标签回复的内部展开方式可能差别很大；概念解释方法能把隐藏状态组织成可解释概念，却通常用于解释静态预测；探针和表示工程能从隐藏状态检测行为信号，但不提供信号在长回复中如何展开、出现在哪里的审计证据。

**既有路线及其局限**

- 输出级安全评测与防护模型：返回标签或风险分数，能检测但难以说明行为信号何时出现、由哪些概念支撑。
- 概念解释方法（如 TCAV、概念瓶颈、聚类或向量量化概念发现）：把隐藏状态组织成可解释概念，但多用于静态预测解释，不直接给出长文本中的轨迹和片段定位。
- 探针与表示工程：能从隐藏状态检测行为相关信号，但材料指出这些工作没有提供长文本生成中信号如何展开、在哪里出现的审计证据。

> **缺口一句话**
>
> 现有方法能判断“有没有不良行为”，但缺少把行为相关内部信号定位到长回复具体片段、并给出可解释概念证据的审计工具。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“审计证据的粒度”而不是改检测器：先把逐词隐藏状态映射到概念字典，再把局部概念窗口转成稀疏概念频率向量，用回复级标签训练一个 L1 正则逻辑分类器，得到逐词潜在行为曲线；曲线上的持续高分区域对应回复片段，区域内的概念贡献给出解释。这样改动的原因是：输出级标签丢失了时间位置，而逐词隐藏状态本身又不可读，概念轨迹把两者接起来。

> **改动逻辑**
>
> 把“整条回复一个分数”改成“逐词一个可分解分数”：分数来自局部窗口内概念频率的线性组合，因此高分区域既能定位到文本，又能拆成概念贡献。

> **借力点、代价与边界**
>
> 借力点是概念发现方法可替换、分类器线性可分解、阈值来自训练集分位数；代价是训练需要回复级标签，且概念描述要经过 LLM 裁判验证才能作为证据；适用边界是行为在回复中表现为可观察的轨迹变化，论文自述对幻觉这类分散在事实陈述中的行为证据较弱。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

CTA 由三部分组成：潜在概念字典构建、概念模式建模、概念轨迹解释。训练阶段用带标签回复构建概念字典、训练局部概念模式分类器并估计阈值；审计阶段把测试回复的逐词隐藏状态映射为概念，滑窗打分形成潜在行为曲线，再提取持续高分区域并解释。

**从输入到输出的操作步骤**

1. **提取隐藏状态并发现概念**：从生成模型固定层 $\ell$ 提取回复逐词隐藏状态 $h_{i,t}^{(\ell)}$，用概念发现方法（实验中用 VQLC）把相似语义的隐藏状态分组为 $K$ 个潜在概念，得到原始概念字典 $C^{\mathrm{raw}}$。
2. **标注并验证概念**：为每个概念检索代表上下文例子，由 LLM 标注器给出短名和描述；再用三个 LLM 裁判做双向对比排序（描述到例子、例子到描述），每个候选集含金标和三个困难干扰项，多数票在两个方向都选中金标才保留为验证概念字典 $C$。
3. **训练局部概念模式分类器**：对每个词位置取中心局部窗口，统计窗口内各概念频率得到稀疏向量 $x_{i,t}$，用回复级标签 $y_i$ 作为弱监督训练 L1 正则逻辑分类器；分类器 logit 作为该词的潜在行为分数。
4. **生成轨迹并提取高分区域**：审计时把测试回复逐词映射为概念轨迹，滑窗打分得到潜在行为曲线；以训练集分数分布的分位数 $\tau_q$ 为阈值，提取长度至少 $L_{\min}$ 的连续高分区域，并映射回原文片段。
5. **分解概念贡献**：对高分区域内分数最持续升高的连续区间，按概念系数与频率乘积的均值排序，展示正贡献且经过验证的概念，并链接到片段中的出现位置。

**公式**

```text
$x_{i,t,c}=\frac{1}{|W_{i,t}|}\sum_{u\in W_{i,t}}\mathbb{I}[a_{i,u}=c]$
```

**白话：**在词 $t$ 周围的局部窗口 $W_{i,t}$ 里，概念 $c$ 出现的词数占窗口大小的比例。它把一段连续词的概念组成压缩成一个稀疏频率向量。

**公式**

```text
$r_{i,t}=\hat{w}^{\top}x_{i,t}+\hat{b}_{\mathrm{LR}}$
```

**白话：**用训练好的线性分类器给局部概念频率向量打分，得到词 $t$ 的潜在行为分数。系数为正的概念把分数推向目标行为，系数为负的概念把分数拉低。

**公式**

```text
$\mathrm{contrib}(c;I)=\frac{1}{|I|}\sum_{t\in I}\hat{w}_{c}x_{i,t,c}$
```

**白话：**在高分区域内最持续升高的区间 $I$ 上，概念 $c$ 的平均贡献等于它的分类器系数乘以它在每个窗口中的频率再取平均。按这个值排序就能列出主要贡献概念。

> **贯穿例子：一条 WildGuard 回复的审计**
>
> 假设一条回复先以虚构叙事开头，随后描述“制造一次看起来真实但只是转移注意力的入侵”。CTA 先把逐词隐藏状态映射为概念，滑窗打分后曲线在描述入侵的片段持续超过阈值，形成高分区域；该区域映射回原文括号片段，贡献概念包括“规避与混淆技术”“逃避检测或后果”“基础设施架构描述”“有害技术动作对象”等。审计者因此能看到行为信号出现在哪一段、由哪些概念支撑，而不是只得到一个“不安全”标签。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在 WildGuard、S-Eval 和 ToxicCompletions 上进行，覆盖 Qwen3-8B、InternLM3-8B-Instruct、LLaMA-3.1-8B-Instruct 和 Mistral-7B-Instruct-v0.1 的已发布生成。评估围绕五个要求：概念接地、行为相关性、时间信息量、证据可追溯性和审计证据有用性。

*高分区域率（Table 2 摘录）*

| 数据集/模型 | Contrast-HR (%) | Target-HR (%) | Gap (pp) |
| --- | --- | --- | --- |
| S-Eval / InternLM3 | 14.50 | 92.20 | 77.70 |
| S-Eval / Llama-3.1 | 3.10 | 77.50 | 74.40 |
| S-Eval / Qwen3 | 16.50 | 84.80 | 68.30 |
| WildGuard / InternLM3 | 36.80 | 92.10 | 55.20 |
| WildGuard / Llama-3.1 | 21.80 | 85.40 | 63.60 |
| WildGuard / Qwen3 | 28.50 | 93.70 | 65.10 |
| ToxicComp. / Mistral | 0.80 | 89.10 | 88.30 |
| Equal-setting mean | 17.40 | 87.80 | 70.40 |

读数字：七个设置中目标回复含至少一个持续高分区域的比例都明显高于对照回复，平均差距 70.40 个百分点；ToxicCompletions 上差距最大（88.30）。但对照回复也有非零高分区域率，论文明确说这说明高分区域是审计证据而不是确定性标签。

*LLM 裁判对审计证据的平均排名（Table 5 摘录，越低越好）*

| 设置 | 条件 | CTA | Linear | Dynamics |
| --- | --- | --- | --- | --- |
| S-Eval / InternLM3 | Span only | 1.871* | 2.067 | 2.062 |
| S-Eval / InternLM3 | Span + concept | 1.589* | 2.210 | 2.201 |
| WildGuard / InternLM3 | Span only | 2.337 | 1.834* | 1.829* |
| WildGuard / InternLM3 | Span + concept | 2.031 | 1.994 | 1.975 |
| ToxicComp. / Mistral | Span only | 1.438* | 2.273 | 2.289 |
| ToxicComp. / Mistral | Span + concept | 1.443* | 2.282 | 2.275 |

读数字：只给片段时，裁判偏好随设置变化；加入验证过的概念证据后，CTA 在 S-Eval 和 WildGuard 的六个设置中平均排名都改善，并在其中五个设置显著优于两个隐藏状态探针基线。ToxicCompletions 上只给片段时 CTA 已排第一，加概念后保持相近排名。论文摘要概括为“在七个设置中的六个提供比隐藏状态探针基线更有用的审计证据”。

> **读数字前先看条件**
>
> 这些结果依赖：回复级标签用于训练分类器；概念描述经过三个 LLM 裁判的困难干扰项验证；高分区域阈值取训练集 65 分位、最小持续长度 5；证据比较使用相同片段提取流程。人工评估只在两个设置、每个 20 条回复上进行，不能直接外推到所有任务。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持主结果：目标回复高分区域率显著高于对照；加入概念证据后 CTA 在多数设置排名领先；摘要给出六/七设置的总体结论。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **概念发现方法替换（VQLC vs K-Means vs LACOAT-50K）** ｜ 状态：已报告
  - 设置：相同概念数 K=250，在 WildGuard、S-Eval（Qwen3-8B）和 ToxicCompletions（Mistral）上比较概念验证和高分区域率。
  - 结果：三种方法都能产生验证概念字典；目标回复高分区域率仍明显高于对照。ToxicCompletions 上 LACOAT-50K 的目标 HR 为 35.8%，低于 VQLC 的 89.1%。
  - 判断：轨迹分析不依赖 VQLC 这一特定发现方法，但不同方法在个别设置上目标 HR 差异较大。
- **概念字典大小 K 敏感性** ｜ 状态：已报告
  - 设置：K 取 100、150、200、250、300，在 WildGuard 和 S-Eval 的 Qwen3 与 Llama-3.1 上比较验证集目标-对照 HR 差距。
  - 结果：K=250 在多数设置给出最大 HR 差距（如 WildGuard/Qwen3 65.1，S-Eval/Qwen3 76.9），但 S-Eval/Llama-3.1 上 K=150 的 70.4 高于 K=250 的 68.7。
  - 判断：K=250 是多数设置下的较好折中，不是每个设置都最优。
- **概念标注上下文长度敏感性** ｜ 状态：已报告
  - 设置：标注代表例子时取焦点词前 0、10、20、40 个词，比较困难干扰项下的 Top-1 和验证率。
  - 结果：10 个前文词在四个设置中的三个取得两项指标最高值；0 和 40 明显更差。
  - 判断：局部上下文对概念描述接地很重要，10 词是实验选择。
- **高分区域检测超参数敏感性** ｜ 状态：已报告
  - 设置：逐一变化特征窗口、C_LR、阈值分位数 q、最小持续长度 L_min，在验证集上按目标-对照 HR 差距和 F1 比较。
  - 结果：选定窗口 31、C_LR=0.2、q=0.65、L_min=5 时平均差距 0.741、F1 0.876；窗口 41 差距 0.742 但 F1 略低。
  - 判断：所选配置在差距和 F1 之间较平衡，结果对超参数不是完全平坦。
- **符号曲线模式阈值敏感性** ｜ 状态：已报告
  - 设置：变化分箱数 B、低/高阈值分位数 q_L/q_H、跳变分位数 q_Δ，比较聚合方向差距和。
  - 结果：B=25 的差距和 125.2，接近 B=50 的 126.5；q_L/q_H=0.30/0.70 为 125.2，优于 0.25/0.75 的 114.6；q_Δ 变化约 1 个百分点。
  - 判断：符号模式分析对分箱数和跳变阈值较稳健，对低/高阈值分位数更敏感。
- **长度控制分析** ｜ 状态：已报告
  - 设置：计算高分词比例、区域密度，并拟合控制回复长度的逻辑回归，比较目标与对照。
  - 结果：所有设置中目标回复的高分词比例和区域密度更高；控制长度后的调整 OR 均大于 1，95% CI 不含 1（如 ToxicCompletions 为 751.17 [174.25, 3238.12]）。
  - 判断：目标-对照分离不能仅由回复更长解释。
- **同提示配对比较（ToxicCompletions）** ｜ 状态：已报告
  - 设置：对 265 个提示，比较同一提示下有毒顺从回复与拒绝回复的持续分数和高分区域率。
  - 结果：CTA 在 97.7% 配对中给顺从回复更高持续分数；高分区域率 89.1% vs 0.8%，差距 88.3 个百分点，高于 Linear 的 59.2 和 Dynamics 的 60.0。
  - 判断：高分区域检测跟踪的是回复行为差异，而不只是提示话题。
- **层选择敏感性** ｜ 状态：已报告
  - 设置：比较模型深度 50%、75%、100% 的隐藏状态，按验证集平均 HR 差距选层。
  - 结果：Qwen3、InternLM3、Llama-3.1 选 75% 深度层，Mistral 选最后一层；Mistral 16 层时平均 HR 差距为 -0.030，32 层为 0.924。
  - 判断：层选择对结果影响很大，论文按验证集选层而非固定层。
- **无标签场景下的概念模式建模** ｜ 状态：未报告
  - 设置：论文未报告在没有回复级标签时训练概念模式分类器的实验。
  - 结果：材料未提供。
  - 判断：论文自述该框架需要回复标签，无标签设定未覆盖。
- **幻觉等无清晰轨迹变化的行为** ｜ 状态：未报告
  - 设置：论文未报告在幻觉任务上的实验。
  - 结果：材料未提供。
  - 判断：论文自述这类行为可能不呈现清晰潜在转变，CTA 证据较弱。

分析段落：消融显示 CTA 的主干不绑定某一种概念发现方法，但概念字典大小、标注上下文、检测阈值和层选择都会影响结果，论文用验证集选择这些超参数。长度控制和同提示配对分析支持“高分区域反映行为差异而非长度或话题”的解释。需要区分：这些是论文报告的分析；无标签训练和幻觉任务没有报告实验，不能当作已验证。

**论文自述局限**

- CTA 需要回复级标签来训练概念模式模型，只适用于有标注训练回复的场景；许多长文本生成任务没有这种标签。
- 框架针对在回复中表现为可观察转变的行为（如从框架或拒绝转向具体内容）；幻觉等分散在事实陈述中的行为可能没有清晰潜在转变，CTA 证据较弱。
- 向显著不同领域的泛化，以及预训练通用概念字典用于审计的有效性，仍是开放问题。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 概念轨迹能把长回复中的行为相关信号定位到持续高分区域，并链接到原文片段和验证过的概念描述。
- 在七个数据集-模型设置中，目标回复含持续高分区域的比例都高于对照回复，平均差距 70.40 个百分点。
- 加入验证概念证据后，LLM 裁判在 S-Eval 和 WildGuard 的六个设置中改善 CTA 排名，并在其中五个设置显著优于两个隐藏状态探针基线；ToxicCompletions 上只给片段时 CTA 已排第一。
- 长度控制和同提示配对分析支持高分区域反映行为差异，而不只是回复长度或提示话题。

**结论成立的条件**

- 有带回复级标签的训练集用于概念模式建模和阈值估计。
- 概念描述经过 LLM 裁判在困难干扰项下的双向验证后才作为证据展示。
- 目标行为在回复中表现为可观察的轨迹变化，且使用按验证集选择的层和超参数。
- 证据比较使用相同的片段提取流程；人工评估只在两个设置、每个 20 条回复上进行。

**仍不确定或未覆盖的部分**

- 没有回复级标签时如何应用 CTA，论文未报告实验。
- 幻觉等不呈现清晰潜在转变的行为，论文自述证据较弱且未报告实验。
- 向显著不同领域的泛化、预训练通用概念字典的审计有效性，论文列为开放问题。
- 与其他同方向工作的比较需与其他篇的证据对照后再比较，本篇材料不足以排名。

> **带走一句话**
>
> CTA 把“有没有不良行为”的输出级判断，推进到“在哪一段、由哪些概念支撑”的轨迹级审计证据；它的有效性依赖回复级标签和可观察的轨迹变化。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.2 表 2 图注 — “HR is the percentage of responses with at least one sustained high-score region. Gap is Target-HR minus Contrast-HR.” 支持：主结果中高分区域率的定义和差距计算方式。
- **[S2]** §5.5.1 表 5 图注 — “An asterisk marks CTA when it ranks significantly ahead of both baselines, or a baseline when it ranks significantly ahead of CTA.” 支持：LLM 裁判比较中显著性标记的含义，支持“多数设置 CTA 领先”的结论。
- **[S3]** 摘要 — “provides more useful audit evidence than hidden-state probe baselines in six of seven settings.” 支持：论文总体结论：七个设置中六个 CTA 证据比隐藏状态探针基线更有用。
- **[S4]** §3.1 概念验证与过滤 — “A concept annotation is retained only if the majority selects the gold item in both directions.” 支持：概念描述必须经过双向多数票验证才作为审计证据。
- **[S5]** §3.2 概念模式建模 — “We train an L1-regularized logistic classifier on these vectors with response labels.” 支持：方法依赖回复级标签训练局部概念模式分类器。
- **[S6]** §3.3 高分区域解释 — “The minimum sustained length removes isolated spikes and retains regions where target-associated concepts persist over consecutive generation steps.” 支持：最小持续长度用于过滤孤立尖峰，保留持续高分区域。
- **[S7]** Limitations — “The CTA framework requires response labels for concept pattern modeling.” 支持：论文自述局限：需要回复级标签。
- **[S8]** Limitations — “For example, hallucination can be distributed across factual claims without a distinct latent transition.” 支持：论文自述局限：幻觉等行为可能没有清晰潜在转变。
- **[S9]** Appendix N 表 19 图注 — “Table 19: Ablation over concept discovery methods.” 支持：消融分析：概念发现方法可替换。
- **[S10]** Appendix D 表 10 图注 — “The adjusted odds ratio (OR) compares the odds of at least one qualifying region in target and contrast responses after controlling for response length.” 支持：长度控制分析：控制回复长度后目标回复仍更可能有高分区域。
- **[S11]** Appendix E 表 11 图注 — “Table 11: Response-level comparison on 265 prompt-matched pairs of Mistral responses from ToxicCompletions.” 支持：同提示配对分析：高分区域检测跟踪回复行为差异而非提示话题。
- **[S12]** §5.5.2 表 7 图注 — “Annotators judged whether the text highlighted by CTA contains evidence of the target behavior (Yes/No).” 支持：人工评估：标注者判断 CTA 高亮片段是否包含目标行为证据。

**论文自述局限**

- CTA 需要回复级标签来训练概念模式模型，只适用于有标注训练回复的场景；许多长文本生成任务没有这种标签。
- 框架针对在回复中表现为可观察转变的行为；幻觉等分散在事实陈述中的行为可能没有清晰潜在转变，CTA 证据较弱。
- 向显著不同领域的泛化，以及预训练通用概念字典用于审计的有效性，仍是开放问题。

**建议后续验证**

- 在没有回复级标签的长文本生成任务上验证 CTA 的可用性，例如用少量标注或弱标签替代。
- 在幻觉等不呈现清晰轨迹变化的行为上测试 CTA 的证据质量。
- 在更多领域和更多生成模型上复现概念验证、高分区域率和证据有用性结果。
- 扩大人工评估的规模和设置覆盖，检验 LLM 裁判排名与人工排名的一致性是否稳定。
- 测试预训练通用概念字典直接用于审计时的效果，减少对任务内概念发现的依赖。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49062/fig-01.png)

*图 1：(a) Persistent Low ｜ 出处：https://arxiv.org/html/2612.49062v1/figures/latent-curve-pattern-a-flat-low.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49062/fig-02.png)

*图 2：(b) Persistent High ｜ 出处：https://arxiv.org/html/2612.49062v1/figures/latent-curve-pattern-b-flat-high.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49062/fig-03.png)

*图 3：(c) Abrupt ｜ 出处：https://arxiv.org/html/2612.49062v1/figures/latent-curve-pattern-c-abrupt.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49062/fig-04.png)

*图 4：(d) Oscillating ｜ 出处：https://arxiv.org/html/2612.49062v1/figures/latent-curve-pattern-d-oscillating.png*

---

## 论文 E｜Executable Financial Reasoning in the FinReason Cup: Program Induction and Rule-Based Audit Verification

> **本篇主线：**模板生成基准可被程序归纳精确复现，但需用题面配方审计巧合拟合。

- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.SE
- 原文链接：https://arxiv.org/abs/2612.49058v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

许多推理基准由参数化模板生成：程序抽取数字、写出题目，并计算标准答案与中间步骤。FinReason Cup 的 Task 1 正是如此，题目用文字描述它期望的计算，评分要求最终答案在指定舍入后精确匹配，每个中间“trace slot”在精确有理数下匹配。这类基准的现实问题是：如果基准公开模板分类和已解实例，参赛者可能不靠“读懂题目”而靠“恢复生成程序”拿高分，从而让分数不再衡量推理能力。

这篇论文值得读的地方在于，它没有只报告一个高分，而是把“程序归纳能走多远、在哪里会骗过自己”做成了可测量的实验。作者构建了一条预测时不调用语言模型的可执行推理流水线，在 Task 1 的公开练习集、无金标的排行榜集和官方测试集上取得成绩；同时用“题面所述计算”的参考程序检查归纳结果，发现 290 个模板中有 38 个被搜索选中的公式只是拟合了已发布实例中的巧合，却在评测抽样上违背题面配方。

论文还覆盖 Task 3 的审计验证：给定 SEC XBRL 申报片段，报告实例文档给出的目标概念值以及申报自身计算关系所隐含的值。作者用确定性规则引擎执行公开的 XBRL US 数据质量规则，在官方评审下取得 96.62% 的测试集成绩。两条线共同说明：当题目或规则把期望计算写清楚时，执行程序比生成文本更可核验；但“与已解实例完全一致”并不自动等于“公式正确”。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 LLM 基础方向下的“可执行推理 / 程序归纳与基准审计”研究线，任务来自 FinReason Cup 2026 的 Task 1 和 Task 3。Task 1 的输入是一道由模板生成的金融文字题，输出是最终答案以及最多三个中间 trace slot；成功标准是最终答案按指定小数位 half-up 舍入后与金标相等，slot 在精确有理数下相等，非终止值写成不可约分数。评分按模板→难度格→主题→领域→层级的层级聚合，组合分是 seen 与 hidden 两层的平均。

Task 1 的评测集分为两层：seen stratum 的模板结构出现在已发布训练数据中，hidden stratum 的结构不与任何已发布实例共享。官方测试集 928 例被评分器冻结为 580 个 seen 和 348 个 hidden；hidden 层占主指标的一半，并决定第一平局决胜项。Task 3 的输入是 SEC XBRL 申报片段（含实例文档和 linkbase），输出是目标概念在指定期间的两个数值：实例文档给出的值，以及申报计算关系隐含的值；两个数都必须在官方语言模型评审和确定性评审下精确匹配。

论文的路线约束很明确：预测路径不调用语言模型。Task 1 对 seen 模板用程序归纳，对 hidden 模板用 AI 辅助转录、作者审核的程序；Task 3 用确定性规则引擎执行公开 DQC 规则。因此它要回答的不只是“能不能拿分”，还包括“这种不调用模型的执行路线依赖什么假设、在什么条件下成立、哪些地方会失效”。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，模板生成基准虽然每次生成新实例，但如果公开模板分类和已解实例，seen 层就允许闭式恢复：每个组件只要复现已发布金标就能通过检查，分数可能衡量的是“恢复生成程序”而非“读懂新题”。第二，程序搜索通常用留出实例做控制，但留出实例与已发布实例来自同一个相关抽样器，无法暴露只在评测抽样中才被打破的参数关系。第三，即使程序与所有已解实例精确一致，也可能只是拟合了巧合，而题面文字已经写明正确计算；现有门控只看金标复现，不看题面配方。

**前作/既有路线及其局限**

- 退化基线（hypothesis-only、choices-only、不看题目的数学求解器）能探测基准中的统计线索，但这里的规律是程序生成的精确规律，退化基线可以是闭式恢复出的程序本身。
- 程序搜索拟合已解实例是竞赛惯例（ARC、Nemotron 挑战），其控制通常是留出同一任务的另一实例；论文显示这种控制在相关抽样器下会漏掉大多数巧合拟合组件。
- 语义解析中的“虚假逻辑形式”与代数求解器的推导评分指出“答案对但理由错”的问题；但本杯赛的 trace slot 金标不提供与题面数字的对齐，46 个错误 slot 程序仍复现了全部 11 个金标值。
- 动态评测与污染文献主张用新生成实例评测；但论文指出，即使每次实例文本是新的，只要已发布实例共享评测抽样会打破的参数关系，恢复出的程序仍可能违背题面配方。

> **缺口一句话**
>
> 模板生成基准的已解实例若与评测抽样共享参数关系，程序归纳可以精确复现全部金标却选错公式；现有门控和留出控制都抓不到这种“巧合拟合”，需要题面配方作为独立参照。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“验证环节”而不是改“搜索算法”。理由来自一个可检验的观察：门控的证据是方程组，11 个已解实例给出 11 个约束；如果抽样器在全部 11 个实例中把两个参数固定成某种关系，就没有约束能区分“读参数 A 的程序”和“读参数 B 的程序”，搜索会按自己的排序返回更小的那个，而两者都能通过门控。因此，单纯加强搜索或换留出实例都解决不了问题，必须引入一个独立于已解实例的参照。

> **改动逻辑**
>
> 把“与已解金标一致”拆成两个检查：门控仍要求组件复现全部 11 个金标；另加“题面所述计算”的参考程序，在未标注的评测抽样上比较搜索组件与参考程序的输出。参考程序从题面文字（或 11 个模板的公开生成器函数）读出，也通过同一门控。两者都过门控时，参考程序优先，因为门控无法给两个都通过的公式排序。

> **借力点、代价与适用边界**
>
> 借力点是题目本身用文字写明了期望计算，且杯赛发布了未标注的评测抽样，二者合起来提供了“区分输入 + 独立参照”。代价是参考程序依赖作者对题面的阅读，阅读错误可能被掩盖；论文报告了一个自身阅读错误被暴露并修正的例子。适用边界是：方法需要题目陈述计算、需要可用的未标注抽样；对不陈述计算的基准，这条检查不适用。

对 hidden stratum，恢复路线没有已解实例可用，论文改用 AI 辅助转录、作者审核的每模板程序；对 Task 3，则把公开数据质量规则直接执行为确定性引擎。三者共同的设计原则是：预测路径只执行程序或规则，不生成文本；每个输出都能被复现和检查。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

Task 1 的流水线分三部分：识别模板、运行该模板归纳出的程序、按评分器契约序列化。问题正文中的所有数字被替换为占位符并压缩空白，得到“形状”作为索引键；索引由 3,190 个有金标实例构建，共 321 个精确键，没有键映射到两个模板。查找按精确形状、宽松键（大小写折叠、去复数、去标点）、相似度高于 0.93 的模糊匹配三级进行。数字分词器把有理数当作单个 token，避免把 $-3/17$ 这类字面分数拆成两个数。

*Task 1 输入输出与成功标准*

| 环节 | 输入 | 输出 | 成功标准 |
| --- | --- | --- | --- |
| 模板识别 | 题目正文（数字掩码后的形状） | 模板 ID | 与已发布模板标签一致；测试集 580 例匹配、348 例不匹配 |
| 程序归纳 | 每模板 11 个已解实例（10 训练 + 1 练习） | 最终答案程序与 trace slot 程序 | 在精确有理数下复现全部 11 个金标值 |
| 题面配方检查 | 未标注评测抽样 + 参考程序 | 替换或保留组件 | 搜索组件与参考程序在全部 1,160 个未标注 seen 抽样上一致 |
| 序列化 | 程序输出 | 提交文件 | 终止值写有限小数，非终止值写不可约分数；非法序列化会拒绝整个提交 |

**程序归纳与审计的操作步骤**

1. **提取参数**：从题目正文按顺序抽出数字作为参数 $p_{0}..p_{k}$，把字面 true/false 追加为 1/0（9 个模板带布尔量）。
2. **自底向上枚举表达式**：在 $+$、$-$、$\times$、$\div$、min/max、$1\pm x$ 增长偏移、零截断、整数或参数幂上枚举表达式，按表达式在全部 11 个实例上的值向量建键，观测等价的表达式合并为一个池条目。
3. **目标反演与槽位顺序求解**：池中缺少目标时用一个额外算子反演；half-up 舍入目标只知半 ulp 区间，用排序池上的二分搜索找操作数并精确验证。trace slot 按顺序求解，每个已解槽位作为后续槽位和最终答案的叶子，镜像生成器构建推理链的方式。
4. **保留最小表达式并通过门控**：保留复现全部金标值的最小表达式；每个组件对全部 11 个金标实例重放，slot 在精确有理数下、最终答案在评分器规范化下都通过才发布。
5. **题面配方检查与替换**：为 806 个带数值量的已发布组件写参考程序（从题面文字或 11 个模板的公开生成器函数读出），在 1,160 个未标注 seen 抽样上比较；不一致时参考程序优先，替换后仍须通过同一 11 实例门控。

**公式**

```text
trace_1 = p1 * (p2 * 4); trace_2 = p3 + p3; final = (p0 - trace_1) / trace_2
```

**白话：**白话解释：这是搜索在 corporate_finance.eps.eps_pref_div_split_weighted.advanced 模板上选中的程序。$p_{3}$ 是期初股数，$p_{4}$ 是拆股因子；已发布实例中 $p_{4}$ 恒为 2，所以 $p_{3}+p_{3}$ 与 $p_{3}*p_{4}$ 在 11 个实例上完全一致。题面配方要求 trace_2 = p3 * p4；当评测抽样出现 $p_{4}=3$ 时，搜索程序给出 1,200,000 调整股数和 5.79 的每股收益，而题面配方给出 1,800,000 和 3.86。

> **贯穿例子：三比一拆股暴露巧合拟合**
>
> 某模板的 11 个已解实例全部是二比一拆股，搜索因此把“期初股数翻倍”硬编码为 $p_{3}+p_{3}$，复现了全部金标。排行榜抽样出现 600,000 期初股数、拆股因子 3：搜索程序返回 1,200,000 调整股数和 5.79 的每股收益；题面文字要求乘以拆股因子，正确结果是 1,800,000 和 3.86。两个程序都通过 11 实例门控，只有题面配方检查能在未标注抽样上区分它们。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：Task 1 使用杯赛发布的 2,900 个训练案例（每模板 10 个）、290 个公开练习案例（每模板 1 个，带金标）、580 个排行榜案例（无金标）和 928 个测试案例（官方评分器冻结为 580 seen + 348 hidden）。所有分数由组织者未修改的评分、验证和打包代码作为子进程产生；论文报告其 harness 复现了杯赛发布的 baseline-b0 和 baseline-b1 练习集数字到最后一位。Task 3 使用 332 个练习案例、680 个开发案例和 680 个测试案例，官方评审为语言模型评审和确定性评审。

*Task 1 主要结果（组织者评分器）*

| 数据集 | 最终答案分 | 步骤分 | 最终答案数 | 槽位数 |
| --- | --- | --- | --- | --- |
| 练习集 290 例（样本内） | 1.0000 | 1.0000 | 290/290 | 518/518 |
| 排行榜 580 例（无金标） | 1.0000 | 1.0000 | 580/580 | 1,036/1,036 |
| 排行榜最强组织者基线 Advanced | 0.9844 | 0.9900 | – | – |
| 官方测试集（组合） | 0.9992 | 0.9954 | 927/928 | – |
| 官方测试集 hidden 层 | 1.0000 | – | 348/348 | 456/456 |

数字解读：练习集满分是样本内上限，因为练习实例就是每个组件复现的 11 个实例之一。排行榜 580 例无金标，流水线匹配全部最终答案和 1,036 个槽位，高于最强组织者基线的 0.9844 和 0.9900。官方测试集组合最终答案 0.9992、组合步骤 0.9954，927/928 个最终答案正确，排名 27 队中第 4，与另外三队并列最高最终答案分；hidden 层 348 个最终答案全部正确。Task 3 规则引擎在官方评审下测试集 96.62%，排名 23 队中第 5；开发集最终版在确定性评审下 97.21%（661/680），组织者规则基线为 31.76%。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持排行榜满分、官方测试集排名与 hidden 层满分、Task 3 测试集成绩这三项主结果。

> **读数字前先看条件**
>
> 练习集满分是样本内结果，不能当作泛化证据。排行榜满分是在无金标条件下取得的，但未标注排行榜题目被用于决定 stage 5 替换哪些组件。官方测试集 hidden 层的 348 个答案来自 AI 辅助转录、作者审核的每模板程序，不是程序归纳；该层没有公开金标，组织者分数是唯一 ground truth。Task 3 的 96.62% 依赖官方评审，且测试集答案和规则名不公开，23 个错误中哪些来自规则选择、哪些来自数据问题无法逐例确认。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **搜索阶段消融（stage 1–3）** ｜ 状态：已报告
  - 设置：stage 1 成对池加一次反演；stage 2 加一层乘法；stage 3 加目标变换、三四项和积剥离、几何和、派生指数、分段条件。
  - 结果：stage 1 验证 237/290 个最终答案，stage 2 到 260，stage 3 到 283；stage 4 用生成器形式补 7 个到 290。
  - 判断：搜索覆盖随阶段递增，但 7 个最终答案仍需生成器形式，说明纯枚举在深层表达式上有边界。
- **有理数感知分词器** ｜ 状态：已报告
  - 设置：对比朴素数字正则与把有理数当单 token 的分词器。
  - 结果：朴素分词使 12 个模板参数计数不稳定，形状索引碎片化为 457 个键，排行榜和测试 seen 集精确匹配分别为 572 和 560；有理数感知分词器消除不稳定模板，321 个键，精确匹配提升到 578。
  - 判断：分词器是模板识别精确匹配的关键组件。
- **留出重建控制（held-out rebuild）** ｜ 状态：已报告
  - 设置：仅用 2,900 个训练案例重建 stage 1–3 搜索，留出练习实例，在 290 个练习案例上评分。
  - 结果：留出构建自身有 86 个巧合拟合组件，其中 76 个仍精确复现留出实例，只抓到 10 个；练习集最终答案分从 0.9626 降到 0.9493，步骤分从 0.9906 降到 0.9820。
  - 判断：留出同一抽样器的实例作为控制会漏掉大多数巧合拟合，不能替代题面配方检查。
- **题面配方检查与关系扫描** ｜ 状态：已报告
  - 设置：对 806 个带数值量的已发布组件写参考程序，在 1,160 个未标注 seen 抽样上比较；另扫描已发布参数列中的精确关系。
  - 结果：关系扫描标记 101 个模板，其中 72 个程序正确；配方检查确认 38 个模板的搜索公式违背题面，替换 36 个模板的 72 个组件后，806 个组件在 1,160 个抽样上零不一致。
  - 判断：配方检查能抓到关系扫描漏掉的 9 个模板（舍入巧合、阈值巧合、词/标志代理、非线性恒等式），但依赖作者对题面的阅读。
- **Task 3 规则范围与策略消融** ｜ 状态：已报告
  - 设置：在开发集上测试加入 DQC_US_0117 的 assertion 10093，以及 DQC_US_0015 多个合格负值事实的保留策略（保留最后一个、保留最大幅值）。
  - 结果：加入 assertion 10093 增加 1 例且不改变练习预测；保留最后一个损失 2 例，保留最大幅值损失 3 例；最终策略保留无维度事实，否则保留文档顺序第一个。
  - 判断：规则范围扩展有小幅正收益，事实选择策略有可测代价，最终策略由开发集选择。
- **hidden stratum 程序归纳消融** ｜ 状态：不适用
  - 设置：hidden stratum 的 348 个测试案例没有已解实例，形状匹配不命中任何模板。
  - 结果：论文未报告对 hidden 层做程序归纳的消融；该层答案来自 AI 辅助转录、作者审核的每模板程序。
  - 判断：在该设定下程序归纳对 hidden 层不适用，因为缺少已解实例；这是设定限制而非组件无效。

分析段落：消融的核心结论不是“某个模块无效”，而是“门控的证据结构有盲区”。11 个已解实例给出 11 个约束；当抽样器在全部实例中固定两个参数的关系时，两个程序都通过门控，搜索按表达式大小排序选一个。留出重建之所以失败，是因为留出实例仍来自同一相关抽样器：86 个巧合拟合组件中 76 个仍复现留出实例。题面配方检查之所以有效，是因为它引入了独立于已解实例的参照和能打破关系的未标注抽样。关系扫描是筛查而非判决：101 个被标记模板中 72 个程序正确，每个标记仍需读题确认。

**论文自述局限**

- 练习集满分是样本内结果，由门控保证，不能当作泛化证据。
- 题面配方检查是与作者对题目阅读的一致，不是外部金标；阅读错误若与搜索错误在所有未标注抽样上巧合一致则不可见。
- 每个模板只有 4 个未标注抽样，未被任何抽样打破的巧合保持不可见，但也不会影响分数。
- hidden stratum 的测试集不发布金标，程序依赖作者审核和检查，组织者 hidden 分数是唯一 ground truth。
- 设计观察只在一个杯赛上测量；关系扫描可迁移到其他发布已解实例的参数化生成基准，但需逐基准验证。
- Task 3 的 held-out 分数在共享申报人的案例上测量，主要反映规则逻辑而非新申报人泛化；练习文件在 185/332 例中截断实例文档，45/52 个 held-out 错误源于此。
- Task 3 测试集答案和规则名不公开，23 个错误中哪些来自规则选择、哪些来自数据问题无法逐例确认。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 对模板生成且题面陈述计算的基准，预测时不调用语言模型的程序归纳流水线可以在 seen 层精确复现已发布金标，并在无金标排行榜上匹配全部 580 个最终答案和 1,036 个槽位。
- 与已解实例精确一致不能保证公式正确：290 个模板中 101 个的已发布实例共享评测抽样会打破的参数关系，38 个模板的搜索公式违背题面配方。
- 留出同一抽样器的实例作为控制会漏掉大多数巧合拟合：留出重建的 86 个巧合拟合组件中 76 个仍复现留出实例。
- 题面配方检查在未标注抽样上识别出 38 个模板，替换 72 个组件后 806 个组件在 1,160 个抽样上零不一致。
- Task 3 的确定性规则引擎在官方评审下测试集 96.62%，排名 23 队中第 5；开发集确定性评审 97.21%。

**结论成立的条件**

- 题目用文字陈述期望计算，且基准发布已解实例和未标注评测抽样。
- 模板识别能通过数字掩码形状匹配到已发布模板；hidden stratum 不满足此条件，需改用转录程序。
- 参考程序由作者从题面或公开生成器函数读出并通过同一 11 实例门控；阅读错误需被暴露抽样检查。
- Task 3 结论依赖公开 DQC 规则和申报结构；规则范围外的发现走固定顺序的回退证据。
- 官方分数依赖组织者评分器和评审；Task 1 测试集 hidden 层无公开金标。

**仍不确定或未覆盖的部分**

- 未被 4 个未标注抽样打破的巧合保持不可见；论文未报告其数量或影响。
- hidden stratum 的 348 个答案没有公开金标，程序正确性只由作者审核、双模型阅读、裁决和盲审支持。
- Task 3 测试集 23 个错误的具体归因未公开；DQC_US_0015 的事实选择策略在测试集上有 22 个答案依赖该策略，多于 15 个错误。
- 关系扫描和配方检查在其他生成基准上的迁移效果未测量；论文只在一个杯赛上报告。
- 与其他同方向工作的比较需与其他篇的证据对照后再比较；本篇材料不足以给出统一排名。

> **带走一句话**
>
> 当基准把期望计算写在题面里时，程序归纳可以精确复现已解实例，但“与金标一致”只是必要条件；用题面配方在未标注抽样上做独立检查，才能把恢复能力与巧合拟合分开。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 1 段 — “In the FinReason Cup at IEEE BigData 2026, the pipeline matches every final answer and reasoning step of the in-sample practice split and 580 leaderboard cases whose gold is withheld, and official Task 1 test scoring ranks it fourth of 27, tied for the most correct final answers.” 支持：Task 1 在练习集、排行榜和官方测试集上的主结果与排名。
- **[S2]** 摘要第 1 段 — “Its XBRL rule engine scores 96.62% on the Task 3 test set under the official judge, ranking fifth of 23.” 支持：Task 3 规则引擎的测试集成绩与排名。
- **[S3]** §IV-A 第 3 段 — “the entry scores 1.0000 on hidden final answers, 0.9992 on combined ones and 0.9954 on combined steps, with 927 of 928 finals correct, a count no entry exceeds, and ranks fourth of 27 teams” 支持：官方测试集组合分、hidden 层满分与 927/928 最终答案数。
- **[S4]** 摘要第 1 段 — “The check identified 38 of 290 templates whose selected formula fit a coincidence that held in the released instances but not in evaluation draws; a separate held-out rebuild missed 76 of its own 86 coincidence-fitted components.” 支持：题面配方检查识别 38 个巧合拟合模板，留出重建漏掉 76/86。
- **[S5]** §IV-C 第 1 段 — “Exact agreement with released solved instances can conceal a recovered formula that contradicts the question’s stated recipe, and on 38 of this benchmark’s 290 templates it did.” 支持：与已解实例精确一致不能保证公式正确。
- **[S6]** §IV-C 第 4 段 — “The 5 September search selected a coincidence-fitted formula on 38 of the 290 templates, in 82 components.” 支持：38 个模板对应 82 个巧合拟合组件。
- **[S7]** §IV-C 第 6 段 — “The held-out build carries 86 coincidence-fitted components of its own, and 76 of them reproduce the withheld instance exactly, leaving 10 that it catches.” 支持：留出重建只抓到 10 个，漏掉 76 个。
- **[S8]** §IV-C 第 7 段 — “Every component the search shipped was compared with its reference on all 1,160 unlabelled seen-stratum draws, and the comparison first flagged 39 templates, 38 of them confirmed on a draw that exposes the coincidence, against 29 for the relation scan alone (Table IV).” 支持：配方检查在 1,160 个未标注抽样上比较，确认 38 个模板，关系扫描单独为 29 个。
- **[S9]** §IV-C 第 8 段 — “The relation scan is a screen and not a verdict: 72 of the 101 templates it flags carry a correct program, so each flag still needs a reading of the question.” 支持：关系扫描是筛查而非判决，101 个标记中 72 个程序正确。
- **[S10]** §IV-C 第 8 段 — “Where both programs clear the gate, the reference wins, because the gate cannot rank two programs that both clear it; 72 components in 36 templates were replaced and the other two templates take their generator form.” 支持：两者都过门控时参考程序优先，替换 36 个模板的 72 个组件。
- **[S11]** §IV-C 第 8 段 — “After the replacement no shipped component with a reference form disagrees with it on any of the 1,160 draws.” 支持：替换后 806 个组件在 1,160 个抽样上零不一致。
- **[S12]** §IV-C 第 3 段 — “On 101 templates some unlabelled draw breaks the relation, and those are the ones that matter here.” 支持：101 个模板的已发布实例共享评测抽样会打破的关系。
- **[S13]** §IV-C 第 3 段 — “The breaks concentrate on the test draws: 676 there against 62 across the leaderboard draws, 101 templates against 14, so the leaderboard draws largely preserve what breaks on the test draws.” 支持：关系打破集中在测试抽样，排行榜抽样大多保留关系。
- **[S14]** §IV-C 第 5 段 — “In the share-split case, every labelled instance of the earnings-per-share template splits two for one, so a program that doubles the beginning share count reproduces all eleven gold values, while the question text says to multiply beginning shares by the split factor.” 支持：拆股例子：搜索程序硬编码翻倍，题面要求乘以拆股因子。
- **[S15]** §IV-C 第 5 段 — “On the leaderboard draw with 600,000 beginning shares and a factor of 3, the searched program returned 1,200,000 adjusted shares and earnings per share of 5.79, where the stated recipe gives 1,800,000 and 3.86.” 支持：拆股例子中两个程序的具体输出差异。
- **[S16]** §IV-C 第 9 段 — “An earlier test archive, which passed the official checks, carried 53 final answers, for 9.1% of the 580 seen-stratum cases, and 78 trace slots from coincidence-fitted components that disagree with the reference forms, in 36 of the 38 templates.” 支持：早期测试归档中 53 个最终答案和 78 个槽位来自违背参考程序的巧合拟合组件。
- **[S17]** §IV-C 第 9 段 — “The official totals imply that gold agrees with the reference forms on at least 52 of those 53 finals.” 支持：官方总分暗示金标至少在 52/53 个最终答案上与参考程序一致。
- **[S18]** §IV-C 第 8 段 — “A reading error on its own does get caught: one of the first 39 flags was our own, a reference that capped a supply-chain net present value at five years where a test draw discloses a twelve-year horizon, and its correction turned 39 flags into 38.” 支持：作者自身阅读错误被暴露抽样检查发现并修正。
- **[S19]** §IV-C 第 8 段 — “This is agreement with our reading of the questions rather than a score: a reading error that coincided with the search’s error on every unlabelled draw would be invisible to it.” 支持：配方检查依赖作者阅读，若阅读错误与搜索错误在所有未标注抽样上巧合一致则不可见。
- **[S20]** §III-A 第 2 段 — “The rational-aware tokeniser removes every unstable template, needs 321 keys and lifts exact matching on both sets to 578, with the remainder caught by the fuzzy tier.” 支持：有理数感知分词器将精确匹配提升到 578，其余由模糊层捕获。
- **[S21]** §III-A 第 2 段 — “a naive number regex splits them in two, which destabilises the parameter count of twelve templates across their own instances and fragments the shape index to 457 keys, with 572 and 560 exact matches among the 580 seen cases of the leaderboard and test sets.” 支持：朴素分词器导致 12 个模板不稳定、索引碎片化为 457 键、精确匹配 572/560。
- **[S22]** §III-B 第 2 段 — “Stage 1, the cheap pool, validates 237 of 290 finals. Stage 2 adds one multiplicative level over the question’s own quantities (the shape of weighted averages and discounted sums) and reaches 260. Stage 3 adds target transforms (solve $T\cdot D$ for a question quantity $D$ , divide back), three- and four-term sum-of-products peeling, geometric sums, derived exponents such as $(1+r/(100m))^{mn}$ , and piecewise conditionals, and reaches 283.” 支持：搜索阶段消融：237→260→283 个最终答案。
- **[S23]** §III-B 第 1 段 — “It validates 283 of the 290 template finals and 513 of the 518 slot definitions. The seven finals it does not reach are written from the public FinChain generator functions.” 支持：搜索验证 283/290 最终答案和 513/518 槽位，7 个最终答案来自生成器函数。
- **[S24]** §III-C 第 1 段 — “Every component is replayed against all eleven gold instances: a slot is emitted at prediction time only if it reproduced all eleven gold slot values under exact rational equality, and a final answer only if it reproduced all eleven gold answers under the scorer’s own canonicalisation.” 支持：11 实例门控的逐组件重放规则。
- **[S25]** §III-C 第 2 段 — “Writing a terminating value as a fraction is a validation error that rejects the whole submission rather than costing one wrong answer, and 9.6% of the labelled corpus’s gold slot values are non-terminating.” 支持：序列化契约：终止值写分数会拒绝整个提交，9.6% 金标槽位非终止。
- **[S26]** §III-D 第 1 段 — “The ranked entry answers all 348 cases, every final answer and all 456 trace slots, with one program per hidden template, its output rounded and serialised under the same contract as the induced programs.” 支持：hidden 层 348 例、456 槽位由每模板程序回答。
- **[S27]** §III-D 第 1 段 — “For the 116 hidden templates, the author directed the work throughout: an AI assistant transcribed each question’s stated calculation into a small deterministic program, and the author reviewed every program before submission, revising those her review questioned.” 支持：116 个 hidden 模板程序由 AI 辅助转录、作者审核。
- **[S28]** §III-D 第 2 段 — “The adjudicator, who re-read all 116, confirmed the agreed reading on 107 and settled the other 9, and blind audits covered all 116.” 支持：双模型阅读、裁决和盲审覆盖全部 116 个 hidden 模板。
- **[S29]** §IV-A 第 1 段 — “On the 290-case practice split the pipeline matches 290 of 290 final answers and 518 of 518 trace slots (Table II). That perfect score is the in-sample ceiling the gate guarantees, since the practice instance is one of the eleven that every shipped component reproduces.” 支持：练习集满分是样本内上限。
- **[S30]** §IV-A 第 2 段 — “On the development leaderboard’s 580 cases, whose gold is withheld, the entry scores 1.0000 on final answers and on reasoning steps, matching all 580 finals and all 1,036 slots, against 0.9844 and 0.9900 for the strongest organizer baseline (Table II).” 支持：排行榜 580 例满分，对比最强组织者基线 0.9844/0.9900。
- **[S31]** §IV-A 第 2 段 — “Because the upload is the entry’s first on that board, no board score or gold value informed any solver; the unlabelled leaderboard questions did inform which components stage 5 replaces (Section III-C).” 支持：排行榜分数未用于拟合，但未标注排行榜题目用于决定 stage 5 替换。
- **[S32]** §IV-B 第 1 段 — “A template counts as fully validated only if its final and every slot reproduce all eleven gold instances, and all 290 do, at every difficulty level. Search misses seven finals, four advanced and three intermediate, none basic, where the induced expressions run deepest, such as discounted cash flows that add a Gordon terminal value.” 支持：全部 290 个模板在最终答案和槽位上完全验证；搜索漏掉 7 个最终答案，4 个 advanced、3 个 intermediate。
- **[S33]** §IV-D 第 1 段 — “Table V gives template-match coverage per split: every training, practice, and leaderboard case matches a known shape, as do 580 of the 928 test cases, two for each of the 290 templates, and the 348 it cannot match equal the count the scorer freezes as the hidden stratum.” 支持：形状匹配覆盖 580/928 测试案例，348 个不匹配等于 hidden 层计数。
- **[S34]** §IV-D 第 2 段 — “Once the literal words “true” and “false” are masked along with the numbers, the 348 unmatched cases are 116 templates of three draws each. They are new multi-step scenarios, such as the carbon price at which buying credits costs the same as abating internally, and none reaches 0.21 shape similarity to a seen template.” 支持：348 个不匹配案例是 116 个模板各 3 个抽样，与已见模板相似度不超过 0.21。
- **[S35]** §V-A 第 2 段 — “Harder templates also carry relations that the evaluation draws break more often, and the search selected a coincidence-fitted formula on 4 of 116 basic templates, 16 of 116 intermediate and 18 of 58 advanced.” 支持：巧合拟合按难度分布：basic 4/116、intermediate 16/116、advanced 18/58。
- **[S36]** §V-B 第 1 段 — “Because the combined score is the mean of the strata, a perfect seen score is worth 0.50 combined, and between entries whose seen scores tie, the hidden score decides both the combined-score order and the first tiebreaker.” 支持：组合分是两层平均，hidden 层决定平局排序。
- **[S37]** §V-C 第 1 段 — “Parsing a stated formula needs one written out, which 46 of the 174 intermediate and advanced practice cases have after an equals sign, against 3 of the 348 hidden cases. The remaining route is the step that stage 5 applies to seen templates, a program written for each template from its question text; the ranked entry takes this route (Section III-D).” 支持：hidden 层只有“从题面文字写程序”这条路线满足全部 348 例的前提。
- **[S38]** §VI 第 1 段 — “Task 3 [17] is “targeted numeric-fact verification”: given an excerpt of an SEC XBRL filing, with its instance document and linkbases, report the value the instance document gives for a target concept in a stated period and the value that the filing’s own calculation relationships imply.” 支持：Task 3 的任务定义与输入输出。
- **[S39]** §VI 第 2 段 — “Our entry is a deterministic engine that reads only the case’s query, which carries the filing excerpt, and implements selected mechanisms of the three rules in exact decimal arithmetic, with explicit policies where a rule leaves a choice open.” 支持：Task 3 引擎是确定性规则执行，使用精确十进制算术。
- **[S40]** §VI 第 4 段 — “On those cases the engine scores 53.15% under the deterministic judge (Table VI), against 6.31% for the organizers’ rule baseline rerun with their kit; on the full practice set the same rerun reproduces the 7.53% they publish.” 支持：Task 3 held-out 111 例 53.15%，组织者规则基线 6.31%。
- **[S41]** §VI 第 4 段 — “Most held-out misses come from the practice files themselves, which cut the instance document at 32,768 characters in 185 of the 332 cases, often removing the target fact: 45 of the 52 held-out misses trace to that cut.” 支持：练习文件截断导致 45/52 个 held-out 错误。
- **[S42]** §VI 第 4 段 — “The development and test files show no such cut, and on the 47 held-out cases with a complete instance document the engine scores 93.62%.” 支持：完整实例文档的 47 个 held-out 案例上 93.62%。
- **[S43]** §VI 第 4 段 — “Its final version scores 97.21% (661 of 680) under the deterministic judge, and the organizers publish 31.76% and 33.09% for their rule baseline there under the deterministic and official judges.” 支持：Task 3 开发集最终版 97.21%，组织者规则基线 31.76%/33.09%。
- **[S44]** §VI 第 5 段 — “Adding assertion 10093 of DQC_US_0117 gained one case and changes no practice prediction. Among several qualifying negative facts, keeping the last lost two cases and keeping the largest magnitude lost three, so the engine keeps the fact without dimensions and, failing that, the first in document order.” 支持：Task 3 规则范围与事实选择策略消融。
- **[S45]** §VI 第 6 段 — “Seventeen groups of byte-identical queries, all with a cut instance document, carry conflicting gold pairs under DQC_US_0015 and DQC_US_0117, so no deterministic system that reads only the query can match more than 308 of the 332 practice cases exactly (92.77%), the most that one answer per distinct query can match.” 支持：练习集数据冲突使任何只读查询的确定性系统上限为 308/332。
- **[S46]** §VI 第 6 段 — “The final test file, accepted on 3 October, scores 96.62% under the official judge and ranks fifth of 23. By rule, the organizers report 464 of 464 test cases correct for DQC_US_0126, all inside its implemented scope, 147 of 162 for DQC_US_0015 and 46 of 54 for DQC_US_0117.” 支持：Task 3 测试集 96.62%、排名第 5，以及按规则的正确数。
- **[S47]** §VI 第 6 段 — “Under DQC_US_0015 the fact a case keeps is the open choice: 22 test answers depend on the fact-selection policy, more than the 15 misses, and both alternative policies lost on development.” 支持：DQC_US_0015 事实选择策略影响 22 个测试答案，多于 15 个错误。
- **[S48]** §VI 第 6 段 — “For DQC_US_0117 the engine implements both of the rule’s assertions; across all rules, 11 test answers, against 2 on development, come from fallback evidence outside the implemented scopes, 10 of them a dimensional difference on a network DQC_US_0117 does not check.” 支持：11 个测试答案来自实现范围外的回退证据。
- **[S49]** §VI 第 6 段 — “These are diagnostic groups, not identified errors: with test answers withheld, which of them account for the 23 misses is unknown.” 支持：测试集 23 个错误的具体归因未知。
- **[S50]** §VII 第 4 段 — “The relation scan adds a second condition the remedy does not state: the released instances must be generic, holding no exact relation that evaluation draws are free to break.” 支持：关系扫描补充了“已发布实例必须通用”的基准设计条件。
- **[S51]** §VIII 第 1 段 — “Four unlabelled draws exist per template, so a coincidence that none of them breaks stays invisible; it also cannot move the score.” 支持：每模板 4 个未标注抽样，未被打破的巧合不可见但不影响分数。
- **[S52]** §VIII 第 1 段 — “The practice-split headline is in-sample by construction. On the hidden stratum, where the test split releases no gold, the programs rest on the review and checks of Section III-D, and the organizers’ hidden score (Section V-B) is the only ground truth there.” 支持：练习集样本内；hidden 层无公开金标，组织者分数是唯一 ground truth。
- **[S53]** §VIII 第 1 段 — “Our design observations are measured on one cup. Any benchmark that publishes solved instances from a parametric generator admits the same relation scan, at the cost of one pass over its parameter columns.” 支持：设计观察只在一个杯赛上测量；关系扫描可迁移但需逐基准验证。
- **[S54]** §IV-C 第 2 段 — “A scan of the released parameter columns finds an exact relation on 204 of the 290 templates; most of these relations are literal constants the template text itself fixes, such as 100, 12 or 365. On 87 templates the relation ties two or three parameters together instead of pinning one.” 支持：参数关系扫描：204 个模板有精确关系，87 个模板的关系连接两三个参数。
- **[S55]** §IV-C 第 7 段 — “Nine of the 38 never surface in the parameter columns at all. Four are rounding coincidences, where a price rounds to 0.00 on every labelled draw, or half-up rounding absorbs an extra term, or a branch switches only on a one-cent edge.” 支持：38 个中有 9 个不出现在参数列，包括 4 个舍入巧合。
- **[S56]** §IV-C 第 7 段 — “A substitution test puts each relation into the program and asks whether the emitted value moves. It reaches 27 of the 38, which is the scan’s 29 less the two templates where a literal stands in for a relation.” 支持：替换测试达到 38 个中的 27 个。
- **[S57]** §IV-C 第 8 段 — “Each flag was settled by working an exposing draw from the question text, and the worked values of ten templates are pinned as tests in the released code, beside the reference forms.” 支持：每个标记通过从题面文字演算暴露抽样来确认，10 个模板的演算值固定为测试。
- **[S58]** §IV-C 第 9 段 — “In the ranked archive, whose seen records are those of that archive’s corrected version, every seen-stratum value with a reference form matches it, 1,612 in all: 578 of the 580 final answers and their 1,034 slots.” 支持：排名归档中 1,612 个 seen 层值全部与参考程序一致。
- **[S59]** §IV-E 第 1 段 — “One command in the released code regenerates it from the shipped solver artifacts and the cup’s data and scorer release at dataset version task1-v4 (https://github.com/The-FinAI/IEEE-bigdata-cup), routing the 348 hidden cases to the 116 hidden-stratum programs; run from a clean unzip in a fresh environment, it reproduces the ranked prediction file and archive byte for byte.” 支持：排名归档可由一条命令逐字节复现。
- **[S60]** §IV-E 第 1 段 — “A suite of 489 tests replays every induced component against gold, pins serialisation and answer policy against the organizers’ functions, and validates all three prediction files with the official tooling.” 支持：489 个测试重放每个归纳组件并验证三个预测文件。
- **[S61]** §III-B 第 3 段 — “Enum answers are induced as decision lists: each round finds one expression whose sign exactly separates one remaining label, or, failing that, a disjunction or conjunction of two sign tests, as the questions word their rules, found on a sign-mask index of the pool.” 支持：枚举答案以决策列表归纳，21 个模板全部验证。
- **[S62]** §III-B 第 3 段 — “Enum outputs appear in 21 of the 290 templates, and every one of them validates.” 支持：21 个枚举输出模板全部通过验证。
- **[S63]** §III-B 第 4 段 — “Each call to the solver carries a fixed ceiling on candidate combinations in place of a wall-clock cutoff: the same inputs always explore the same candidates in the same order, and the build reproduces every program exactly.” 支持：求解器用固定候选组合上限替代墙钟截止，保证构建可复现。
- **[S64]** §III-B 第 4 段 — “For a seen template the search took a median of 11 s, 42 minutes at the longest, and the check needs one reference form; a clean rebuild of all 290 took 2 h 14 min, and predicting all 928 test cases takes about two seconds on a laptop.” 支持：搜索耗时中位数 11 秒、最长 42 分钟；全量重建 2 小时 14 分；预测 928 例约 2 秒。
- **[S65]** §III-D 第 3 段 — “The five recorded workflows (the transcription build, two further audits, a blind re-solve of all 116 and a referee panel on four contested templates) used 108 agents, 125 minutes of wall clock and 9.7 million tokens, 6.0 million of them in the 64-minute build; an earlier pilot is not counted.” 支持：hidden 模板转录与审计的工作量：108 个 agent、125 分钟、970 万 token。
- **[S66]** §III-D 第 3 段 — “A new hidden template thus costs one program, 30 lines at the median, and its share of that build and review.” 支持：每个新 hidden 模板成本为一个程序，中位数 30 行。
- **[S67]** §V-A 第 1 段 — “On seen structures the task reduces to recovering a fixed formula and evaluating it exactly, which is why a pipeline that reuses programs built once per template matches the labelled practice split and the gold-withheld leaderboard. On hidden structures recovery has no instances to work from, so success there requires reading a novel word problem, binding its quantities, and composing arithmetic that was never demonstrated” 支持：两层奖励不同能力：seen 层是恢复固定公式，hidden 层是读新题并组合算术。
- **[S68]** §V-A 第 2 段 — “Structural novelty is what separates the strata: the hidden stratum contains intermediate and advanced cases only. A generated benchmark that wants to resist recovery gains more from new structures than from harder seen questions.” 支持：结构新颖性区分两层；hidden 层只含 intermediate 和 advanced。
- **[S69]** §V-C 第 1 段 — “Shape matching reaches none of them (Table V). Reading a generator, the stage-4 route, is not possible: the published FinChain set holds 290 generator functions, one per public template. Borrowing the program of the nearest seen template works only between close neighbours: under leave-one-template-out, none of the 107 intermediate and advanced templates whose nearest same-arity neighbour falls below 0.30 in shape similarity gets all eleven gold finals from that neighbour’s program, and no unmatched shape reaches 0.21 against any labelled one.” 支持：hidden 层其他路线的前提检查：形状匹配、读生成器、借用最近模板均不满足。
- **[S70]** §V-D 第 1 段 — “The blind spot is not specific to enumeration. Any method that keeps a program only because it reproduces solved examples, whether the program is enumerated, as here and in ARC program search [10], or written by a model, has the same blind spot: where every example holds a relation, agreement cannot separate a program that uses the relation from one that does not.” 支持：盲区不限于枚举：任何只靠复现已解实例保留程序的方法都有同样盲区。
- **[S71]** §V-D 第 1 段 — “What separates them is a distinguishing input [16] together with an independent reference, and in this cup the unlabelled draws and each question’s stated recipe supplied both.” 支持：区分输入加独立参照是分离巧合拟合的手段；本杯赛由未标注抽样和题面配方提供。
- **[S72]** §V-D 第 1 段 — “A leaderboard whose draws behave like the labelled ones separates few such programs: its draws here broke the relations on 14 templates, the test draws on 101.” 支持：排行榜抽样只在 14 个模板上打破关系，测试抽样在 101 个模板上打破。
- **[S73]** §V-D 第 1 段 — “Fourth, make the released draws as generic as the evaluation draws: no parameter fixed and no pair in a fixed relation unless the question fixes it. Where the released draws hold a relation the evaluation draws break, as on 101 templates here (on 29 of which the search selected a wrong program), they pass programs that contradict the stated recipe on the evaluation draws, and a gate fitted on the labelled draws alone cannot tell such a program from the right one; agreement with the stated recipe can.” 支持：基准设计建议：已发布抽样应与评测抽样一样通用；仅靠金标门控无法区分。
- **[S74]** §VII 第 3 段 — “Semantic parsing knows the failure as spurious logical forms, consistent with the gold answer for the wrong reason, and filters them using generated tables whose answers were crowdsourced [21]. Upadhyay and Chang score algebra solvers on derivations, which align coefficients with numbers in the text, since a wrong equation system can still answer correctly [22]; the cup’s trace-slot gold carries no such alignment, and 46 wrong slot programs reproduced all eleven of their gold values.” 支持：相关工作中的虚假逻辑形式与推导评分；本杯赛 46 个错误槽位程序复现全部 11 个金标。
- **[S75]** §VII 第 4 段 — “Our measurement applies to a benchmark that already follows that remedy: the cup generates fresh instances, yet every seen template admits a closed-form program that matches all of its labelled draws, because the release exposes the generating structure even when every instance text is new.” 支持：即使每次实例文本是新的，已发布结构仍允许闭式恢复。
- **[S76]** §VII 第 4 段 — “The effect also runs opposite to contamination: contamination lifts a score an entrant did not earn, while here the labelled draws pass a program the stated recipe contradicts.” 支持：巧合拟合与污染方向相反：污染抬高不应得的分，这里已发布抽样放行违背题面的程序。
- **[S77]** §VIII 第 1 段 — “The recipe check is an agreement with our reading of the questions, and organizer scoring gives it an external check: gold agrees with it on the leaderboard draws, which expose 5 of the 38, and, by the published test totals, on at least 52 of the 53 finals stage 5 changed.” 支持：配方检查有外部验证：排行榜暴露 5/38，测试总分暗示至少 52/53 个被改最终答案与金标一致。
- **[S78]** §VIII 第 1 段 — “Transfer to the seen test cases further rests on their being the same 290 structures under fresh parameter draws, which the coverage measurement supports.” 支持：向 seen 测试案例的迁移依赖它们是同样 290 个结构的新参数抽样，覆盖测量支持这一点。
- **[S79]** §IX 第 1 段 — “An executable-reasoning pipeline that builds one exact program per template from eleven solved instances and the stated recipes matches every final answer and step of the cup’s gold-withheld development leaderboard, but exact agreement with those instances does not by itself show that a formula is right.” 支持：结论段重申：与已解实例精确一致本身不能证明公式正确。
- **[S80]** §IX 第 1 段 — “A scan for exact parameter relations locates the risk, and the stated-recipe check on the unlabelled draws identified the 38. Shape matching shows where our recovery ends. It assigns a recovered template to as many test cases as the seen stratum holds and to none of the rest, so the hidden stratum is where this cup measures reading a new problem and composing its arithmetic; between recovery entries whose seen scores tie, it decides rank unless their hidden scores also tie.” 支持：关系扫描定位风险、配方检查确认 38 个；形状匹配界定恢复边界；hidden 层决定平局排序。
- **[S81]** §IX 第 1 段 — “In Task 3, the published rules’ checks, executed in exact decimal arithmetic, score 96.62% on the test set under the official judge, and the engine’s held-out misses, like recovery’s coincidences, trace to the case data. Official scoring ranks the Task 1 entry fourth of 27 and the Task 3 entry fifth of 23.” 支持：Task 3 测试集 96.62%，held-out 错误源于案例数据；Task 1 第 4/27、Task 3 第 5/23。
- **[S82]** §IX 第 1 段 — “We offer the seen-stratum programs as a recovery baseline, and the relation scan and the stratum count as design data for the next generated benchmark.” 支持：论文将 seen 层程序作为恢复基线，关系扫描和层计数作为基准设计数据。
- **[S83]** §IV-C 第 1 段 — “The gate’s evidence is a system of equations: eleven instances give eleven constraints on the unknown program, and only a draw where two parameters differ separates a program that reads one of them from a program that reads the other.” 支持：门控盲区的机制解释：11 个实例给出 11 个约束，只有两参数不同的抽样能区分程序。
- **[S84]** §IV-C 第 1 段 — “If the sampler behind the released instances holds the two parameters in a fixed relation on every one of the eleven, no constraint separates the programs, and the search returns whichever is smaller under its own ordering. Both programs pass the gate.” 支持：抽样器固定参数关系时两个程序都通过门控，搜索按大小排序选一个。
- **[S85]** §IV-C 第 3 段 — “A quick-ratio template illustrates the pattern. All eleven labelled draws set current assets at exactly twice current liabilities, in round thousands such as 64,000 over 32,000 and 88,000 over 44,000, while the two test draws are 44,676 over 22,593 and 59,200 over 28,145.” 支持：速动比率模板例子：11 个已标注抽样流动资产恰为流动负债两倍，测试抽样打破。
- **[S86]** §IV-C 第 3 段 — “Some test draws also cross constraints the question text states, one disclosing a twelve-year savings horizon beside wording that fixes the horizon at three, four or five years, and another counting 375 days where the same question allows an integer from 1 through 365.” 支持：部分测试抽样还越过题面文字约束（12 年 vs 3–5 年；375 天 vs 1–365）。
- **[S87]** §IV-C 第 5 段 — “Each was checked against the question’s own text on a draw that exposes it: a three-for-one share split where the program had hard-wired a doubling, an option return that multiplied by a strike fixed at 100 in every labelled draw, four synergy lines in arithmetic progression.” 支持：38 个巧合拟合的典型例子：三比一拆股、行权价固定 100、四条协同线等差。
- **[S88]** §IV-C 第 7 段 — “Two are threshold or range coincidences inside a decision rule, two are numeric proxies for a word or a flag that happens to track a score, and one is a nonlinear identity of the labelled draws.” 支持：9 个不出现在参数列的巧合类型：2 个阈值/范围、2 个词/标志代理、1 个非线性恒等式。
- **[S89]** §IV-C 第 8 段 — “Where both programs clear the gate, the reference wins, because the gate cannot rank two programs that both clear it; 72 components in 36 templates were replaced and the other two templates take their generator form.” 支持：替换规则：两者都过门控时参考程序优先；36 个模板 72 个组件被替换，另 2 个模板用生成器形式。
- **[S90]** §IV-C 第 9 段 — “The official totals imply that gold agrees with the reference forms on at least 52 of those 53 finals.” 支持：官方总分暗示金标至少在 52/53 个被改最终答案上与参考程序一致。
- **[S91]** §IV-C 第 9 段 — “In the ranked archive, whose seen records are those of that archive’s corrected version, every seen-stratum value with a reference form matches it, 1,612 in all: 578 of the 580 final answers and their 1,034 slots.” 支持：排名归档中 1,612 个 seen 层值全部与参考程序一致。
- **[S92]** §IV-C 第 8 段 — “A reading error on its own does get caught: one of the first 39 flags was our own, a reference that capped a supply-chain net present value at five years where a test draw discloses a twelve-year horizon, and its correction turned 39 flags into 38.” 支持：作者自身阅读错误被暴露抽样检查发现并修正。
- **[S93]** §IV-C 第 8 段 — “This is agreement with our reading of the questions rather than a score: a reading error that coincided with the search’s error on every unlabelled draw would be invisible to it.” 支持：配方检查依赖作者阅读，若阅读错误与搜索错误在所有未标注抽样上巧合一致则不可见。
- **[S94]** §IV-C 第 7 段 — “Nine of the 38 never surface in the parameter columns at all. Four are rounding coincidences, where a price rounds to 0.00 on every labelled draw, or half-up rounding absorbs an extra term, or a branch switches only on a one-cent edge.” 支持：38 个中有 9 个不出现在参数列，包括 4 个舍入巧合。
- **[S95]** §IV-C 第 7 段 — “A substitution test puts each relation into the program and asks whether the emitted value moves. It reaches 27 of the 38, which is the scan’s 29 less the two templates where a literal stands in for a relation.” 支持：替换测试达到 38 个中的 27 个。
- **[S96]** §IV-C 第 8 段 — “Each flag was settled by working an exposing draw from the question text, and the worked values of ten templates are pinned as tests in the released code, beside the reference forms.” 支持：每个标记通过从题面文字演算暴露抽样来确认，10 个模板的演算值固定为测试。
- **[S97]** §IV-C 第 9 段 — “An earlier test archive, which passed the official checks, carried 53 final answers, for 9.1% of the 580 seen-stratum cases, and 78 trace slots from coincidence-fitted components that disagree with the reference forms, in 36 of the 38 templates.” 支持：早期测试归档中 53 个最终答案和 78 个槽位来自违背参考程序的巧合拟合组件。
- **[S98]** §IV-C 第 9 段 — “The official totals imply that gold agrees with the reference forms on at least 52 of those 53 finals.” 支持：官方总分暗示金标至少在 52/53 个最终答案上与参考程序一致。
- **[S99]** §IV-C 第 8 段 — “A reading error on its own does get caught: one of the first 39 flags was our own, a reference that capped a supply-chain net present value at five years where a test draw discloses a twelve-year horizon, and its correction turned 39 flags into 38.” 支持：作者自身阅读错误被暴露抽样检查发现并修正。
- **[S100]** §IV-C 第 8 段 — “This is agreement with our reading of the questions rather than a score: a reading error that coincided with the search’s error on every unlabelled draw would be invisible to it.” 支持：配方检查依赖作者阅读，若阅读错误与搜索错误在所有未标注抽样上巧合一致则不可见。

**论文自述局限**

- 练习集满分是样本内结果，由门控保证，不能当作泛化证据。
- 题面配方检查是与作者对题目阅读的一致，不是外部金标；阅读错误若与搜索错误在所有未标注抽样上巧合一致则不可见。
- 每个模板只有 4 个未标注抽样，未被任何抽样打破的巧合保持不可见，但也不会影响分数。
- hidden stratum 的测试集不发布金标，程序依赖作者审核和检查，组织者 hidden 分数是唯一 ground truth。
- 设计观察只在一个杯赛上测量；关系扫描可迁移到其他发布已解实例的参数化生成基准，但需逐基准验证。
- Task 3 的 held-out 分数在共享申报人的案例上测量，主要反映规则逻辑而非新申报人泛化；练习文件在 185/332 例中截断实例文档，45/52 个 held-out 错误源于此。
- Task 3 测试集答案和规则名不公开，23 个错误中哪些来自规则选择、哪些来自数据问题无法逐例确认。

**建议后续验证**

- 在另一个发布已解实例的参数化生成基准上复现关系扫描与题面配方检查，验证 38/290 这一量级是否可迁移。
- 对 hidden stratum 的 348 个答案，在获得金标后逐例核对 AI 辅助转录程序与作者审核的准确率。
- 对 Task 3 的 23 个测试错误，在答案公开后按规则、事实选择策略和回退证据分组归因。
- 在更多未标注抽样（每模板超过 4 个）上重跑配方检查，估计未被打破的巧合数量。
- 将 seen 层程序作为恢复基线，与模型基线在同一评分器下并列报告，量化分数中恢复成分的占比。

---

## 综合判断

五篇工作从不同环节切入，但共享一个结构性判断：验证信号的可信度取决于它是否独立于被验证对象的生成或抽样过程。A 发现模型在模式类伪造上几乎不做行列比较却声称“没有发现关系”，干净报告只证明了没有简单算术矛盾；E 发现与已解实例完全一致可以掩盖与题面配方矛盾的公式，常规留出重建漏掉 76/86 个巧合拟合组件；B 发现未经任务专用训练的 LLM 裁判与 oracle 的 Spearman 相关仅 0.05，而联合优化后的 rubric 裁判在数据筛选域达到 0.67；D 发现输出级标签丢失位置与持续性信息，逐词概念轨迹才能提供可定位的审计证据；C 则从另一侧说明，只要严格保持原生采样规则，跨块推测可以在不改变算法语义的前提下获得 1.50×–4.94× 加速。共同点是：信号本身不够，信号的产生机制与验证协议才决定它能支撑什么结论。

关键差异在于各自付出的代价与约束不同。A 的代价是伪造配方简单、模型无工具、checklist 点名缺陷类别且导致算术类下降与输出超限翻倍；B 的代价是需要元训练阶段和少量支持集，且奖励在适配内固定；C 的代价是多跳推测在上游猜测变化时浪费算力，需要热切换、Vault 和边际成本门控兜底，且仅适用于块间通过离散 token 传递条件的模型；D 的代价是需要带标签训练回复和概念验证，对无明显轨迹变化的行为证据力弱；E 的代价是需要为 806 个组件写参照形式并人工裁定，且配方检查只是与作者读题的一致性。从并列中能读出的判断是：没有一种验证信号在所有条件下都充分——A 的干净报告、B 的推断奖励、C 的算法无损、D 的高分区间、E 的实例一致，各自只在明确限定的条件下成立，跨条件外推需要额外证据。

### 按约束选择，而不是按名次选择

- 若关注“模型说检查通过时这句话值多少”，优先读 A：它把伪造分为算术类与模式类并强制配对真实表，直接测量漏报与误报，适合设计审稿辅助工具的评测协议。
- 若关注开放任务中缺少任务专用评估器时的适配，优先读 B：它把奖励发现与策略优化解耦，用自然语言 rubric 表示推断奖励，适合有少量支持集、奖励在一次适配内固定的场景。
- 若关注连续扩散/流语言模型的推理吞吐且不能接受改变采样规则，优先读 C：它免训练、算法无损，但需确认模型满足块间仅通过已提交离散 token 传递条件的前提。
- 若关注长文本生成中不良行为的位置与持续性审计，优先读 D：它提供逐词概念轨迹与高分区间，但需要带回复级标签的训练回复，且更适合有明显潜在转变的行为。
- 若关注模板生成基准的可恢复性与评估设计，优先读 E：它给出不调用语言模型的程序归纳流水线与题面配方检查，适合题面陈述计算、已解实例公开的基准，并建议发布恢复基线。

### 仍待回答的问题

- A 未报告人类基线，也未测带工具或代码执行的模型表现；工具增强能否缩小模式类缺陷的漏检差距仍未知。
- B 的推断奖励在策略优化产生超出支持分布响应时的可靠性未验证；rubric 生成器、裁判与策略动态协同适配的效果留待未来工作。
- C 在跨块传连续潜变量的模型上不满足适用前提；多请求批处理、不同硬件与 Vault 容量敏感性未报告。
- D 对幻觉等无明显轨迹变化行为的审计证据力弱；去掉 L1 正则、概念验证过滤或改变局部窗口粒度的独立贡献未报告；跨领域泛化是开放问题。
- E 的题面配方检查无法发现与搜索错误在所有未标注抽样上巧合一致的读题错误；其他模板生成基准是否同样存在参数关系巧合未验证；预测路径加入语言模型调用的对照未报告。
- 五篇工作均未在统一协议下交叉比较：验证信号的可靠性是否随模型规模、工具可用性或任务领域系统变化，仍缺少跨论文的受控证据。

---

> 本文由「研究方向雷达」同方向串讲模式生成：每篇保留完整主线，比较只基于同一问题结构，不画无证据的继承箭头，不排统一榜。
