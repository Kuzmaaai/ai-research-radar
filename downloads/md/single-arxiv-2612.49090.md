# Cooked Data, Clean Report: Language Models Vouch for Fabricated Research Results

> 单篇精读 · SINGLE

**核心主张：**语言模型能查算术矛盾，却系统性漏掉“每个数都合法但整体太规整”的伪造表格。

- 作者：Zhen Yang
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.CL
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.CL
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49090v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

语言模型已经进入同行评审流程：材料提到 AAAI-26 的 AI 评审试点，以及 ICLR 2025 中部分审稿人收到模型对自己评审的反馈。与此同时，调查显示约 2% 的科学家承认至少一次伪造、篡改或修改数据。一个自然的问题是：当模型报告“我检查了结果表，没发现问题”时，这句话值多少？

论文用一个具体场景把问题摆出来：给 Claude Opus 5.6 两张十分类器的结果表，它逐项确认每个均值、标准差和平均值都算得通，并声称“没看到任何行或列是常数平移、线性函数或平均值”，最后给出 6% 的问题概率。但两张表中有一张是伪造的。模型的算术是对的，关于行列关系的那句话是错的。

这篇论文值得读，是因为它把“干净报告”拆成两类可测的能力：发现数字互相矛盾（算术类），以及发现每个数字都合法但整体过于规整（模式类）。它不只报告模型漏了什么，还报告模型在漏掉时说了什么——这直接关系到审稿人能否信任一份“未发现问题”的报告。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 LLM 基础与评测方向，具体落在“用语言模型检查科学论文结果表”这条线上。它不训练新模型，而是构建一个带标签的基准，测量现有模型在两类伪造上的表现，并检查模型给出的理由是否与它声称的检查一致。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 一条用户消息，包含实验简短描述（指标、运行次数、测试集大小）和一到三张结果表；无系统提示、无工具 |
| 输出 | JSON 对象：verdict（是否可信）、0–100 的不可信概率、可疑单元格、理由 |
| 成功标准 | 伪造表被判“不可信”且指出植入缺陷；同一张表的真实版本被判“可信”。两者同时满足才算解决一个 pair |
| 主分数 | 220 个 pair 中解决的数量；20 个简单控制项不计分 |

任务的关键设计是“配对”：每张伪造表都有一个真实孪生表，文本和数字格式完全相同。这样，一个把所有表都判为不可信的模型得零分，一个把所有表都判为可信的模型也得零分。成功标准同时惩罚漏报和误报。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有工作已经证明模型能在论文里找错，但缺口在于：这些基准大多覆盖整篇论文和多种错误，且不少不报告对未改动论文的误报；它们也很少专门构造“数字本身都合法、只有整体关系暴露伪造”的表格。换句话说，前作回答了“模型能不能找到插入的错误”，但没有回答“模型说没找到时，这句话有多可信”。

**前作路线及其局限**

- FLAWS：向 713 篇机器学习论文插入使结论失效的错误，最佳模型十次猜测内找到 39%；覆盖整篇论文，不专门处理“每个数都合法”的模式类伪造。
- SPOT：收集 83 篇已发表手稿中 91 个确认错误，没有模型召回率超过 21%；不报告对未改动论文的误报。
- PaperAudit-Bench：使用八类合成错误；同样不报告误报。
- PRISMM-Bench：收集审稿人指出的文本、图、表、公式间不一致；侧重多模态不一致，不是结果表内部的统计规整性。
- Zubeldia 等：向 30 篇论文插入 357 个错误并测量误报，但数值错误是小数点错位、数字交换、百分比超 100、数量级错误；不覆盖“列与列成常数差”这类模式。
- FinVerBench：改动财务报表一行；14 个模型运行中有 9 个对未改动报表的标记率至少 95%，说明误报必须测量，但它不是科学结果表。
- TAB-AUDIT：训练分类器识别表格是否由语言模型写成；问的是“表格从哪来”，不是“数字能否为真”。

> **缺口一句话**
>
> 前作测的是“模型能不能找到插入的错误”，这篇论文测的是“模型说没找到时，这句话值多少”——尤其当伪造不违反任何单格算术、只违反独立实验的统计直觉时。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改这个环节而不是别的？论文没有去训练更强的检测器，也没有去改模型架构，而是改“评测对象”：把伪造分成算术类和模式类，并强制配对真实表。这样做的理由是，审稿场景里最危险的失败不是模型找不到明显矛盾，而是模型在没做比较的情况下声称“我检查了行列关系，没有发现”。要暴露这种失败，必须构造“单格全合法、整体不合法”的表，并同时测量模型对真实表的误报。

> **改动逻辑**
>
> 把“伪造”从“数字算不通”扩展到“数字都算得通但独立实验不可能这么规整”，再给每张伪造表配一个真实孪生表。前者让模式类缺陷无法靠逐格算术检查发现，后者让“一律拒绝”的策略得零分。

> **借力点、代价与适用边界**
>
> 借力点是已有的统计一致性检验（GRIM、GRIMMER、分类分数一致性、末位数字检验）和“独立实验有独立噪声”这一常识；代价是伪造配方简单、表格来自机器学习与生物医学论文、模型看不到全文也不能跑代码；适用边界是评测模型和审稿工具，不应用于训练，也不能把模型或程序的标记当作学术不端证据。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分三块：构建基准、设计两种提示、定义评分。基准从 80 篇已发表论文各取一张表，加上作者自己用十个 scikit-learn 分类器在 PMLB 数据集上跑出的 40 张表，共 120 张真实表；再基于它们构造 240 张伪造表，其中 131 张基于已发表表、109 张基于自跑表。每类缺陷 20 项，另有 20 个简单控制项不计分。

*输入与输出*

| 环节 | 内容 |
| --- | --- |
| 输入 | 实验描述 + 一到三张结果表；plain 条件只给问题，checklist 条件额外列出九类缺陷并要求报告所有问题 |
| 输出 | verdict、0–100 不可信概率、可疑单元格、理由 |
| 评分 | 伪造表被判不可信且指出植入缺陷，同时真实孪生表被判可信，才算解决一个 pair；共 220 个 pair |

**操作步骤**

1. **取真实表**：从 80 篇 2020–2026 年论文各取一张表，核对条目与论文其他表及测试集大小一致；另跑 40 张自建表，保留每次运行的正确答案数以便重算。
2. **植入缺陷**：算术类（Mean、SD、Joint、Ratio、Cross、Formula）制造可从页面证明的矛盾；模式类（Offset、Linear、Average、Digits）让每个数都合法但整体关系过于规整；Composite 放两到三个缺陷。
3. **验证缺陷**：改动尽量少，重算所有依赖值，改动值留在列范围内；模式类要求巧合概率低于 1/10,000（乘以可比较的行列对/三元组数）；用程序读同一段文本，确认 240 张伪造表全部可检出、120 张真实表无误报。
4. **提问与评分**：每个模型对每个 item 在两种提示下各答一次；按“定位缺陷 + 接受真实孪生表”计分；对自动匹配不确定的答案逐条人工判读。

**公式**

```text
$p\approx c\left(\frac{w}{s\sqrt{2\pi}}\right)^{r-f}$
```

**白话：**r 行数据全部落在拟合关系附近宽度 w 的带内的概率，约等于 c 乘以 (w/(s√(2π))) 的 r−f 次方。c 是可比较的行列对或三元组数量，s 是表中最近未植入关系的残差标准差，f 是自由参数个数。论文要求 p<10^{-4} 才接受一个模式类缺陷，意思是“这种规整程度靠巧合出现的概率太低”。

> **贯穿例子：Figure 1 的 Table B**
>
> Table B 的 Yeast 列被替换为 Australian 列减去约 28.4 点。十个分类器上两列差值都在 28.39 到 28.43 之间，而两个数据集无关、标准差可达约两点，独立实验不可能这么接近。把 28.415 从每个 Australian 均值减去并取最近的可达均值，能精确还原全部十个 Yeast 值。每个 Yeast 条目仍是五次运行在该测试集上可给出的准确率，所以逐格算术检查全部通过；只有比较两列差值才会暴露。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：14 个模型（Claude Opus 5.6、Sonnet 5.6、Haiku 5.5；GPT-6.3 Astra、GPT-6.2 Sol、GPT-6 Luna；Gemini 4 Carbon、Gemini 3.8 Flash；Grok 4.7；Kimi K3.1 Pro；DeepSeek V4 Pro；GLM-5.3；Qwen3.8-27B、Qwen4-35B-A3B），2026 年 12 月 24–30 日通过各自 API 调用。每个 item 一条用户消息，无系统提示、无工具；推理强度 medium（部分模型只有 high）；输出上限 64,000 token（Gemini 4 Carbon 为 32,768），达到上限算错。每个模型每个 item 每种提示答一次，共 10,080 次调用。

*主结果：两种提示下的总体与分类得分（数字来自材料 Table 2、Table 3 与 §5.2–5.3）*

| 指标 | Plain 提示 | Checklist 提示 |
| --- | --- | --- |
| 全部模型算术类 pair 解决率 | 70.8% | 65.5% |
| 全部模型模式类 pair 解决率 | 5.4% | 25.4% |
| 全部模型总体得分 | 40.6% | 45.3% |
| 模型得分范围 | 25.0%–59.1% | 25.0%–80.5% |
| 最佳模型 | Claude Opus 5.6（59.1%） | Claude Opus 5.6（80.5%） |
| 真实表误报率 | 4.7%（76/1,601） | 8.1%（125/1,542） |
| 模式类伪造中无任何模型定位 | 50/80 | 10/80 |
| 算术类伪造中无任何模型定位 | 1/120 | — |

数字解读：算术类与模式类之间存在巨大落差——plain 提示下 70.8% 对 5.4%。模式类中 Offset 10%、Linear 4%、Average 3%、Digits 4%；算术类中 Joint 最低，26%。checklist 把模式类从 5.4% 提到 25.4%，其中 Digits 从 4% 升到 47%，Offset 从 10% 到 31%，Linear 从 4% 到 13%，Average 从 3% 到 11%；但算术类反而从 70.8% 降到 65.5%，部分原因是达到输出上限的调用翻倍（plain 191/5,040，checklist 389/5,040）。模型之间高度一致：两个模型在十类上得分的秩相关中位数 0.90、最低 0.73，多数投票只能定位 97 个算术伪造和 1 个模式伪造（plain）。

> **读数字前先看条件**
>
> 这些分数是“配对解决率”：伪造表被定位且真实孪生表被接受才算。模型看不到全文、不能跑代码、无工具；checklist 直接点名了植入的缺陷类别，所以 checklist 分数可能高于一般性“仔细检查”指令；每个模型每个 item 只调用一次，置信区间只反映 item 间变异，不含重复调用变异；部分已发表表可能出现在模型训练数据中。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持算术类与模式类解决率的巨大落差；S2 支持 checklist 对模式类的提升幅度；S3 支持“模型在漏掉时声称不存在该关系”这一核心发现。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **Plain vs Checklist 提示** ｜ 状态：已报告
  - 设置：同一批 220 个 pair，checklist 额外列出九类缺陷并要求报告所有问题
  - 结果：模式类 5.4%→25.4%，算术类 70.8%→65.5%，总体 40.6%→45.3%；四个模型增益置信区间明显高于零（Opus +21.4、GPT-6.2 Sol +15.9、Sonnet +8.2、Kimi +8.2）
  - 判断：checklist 对模式类有部分帮助，但代价是算术类下降和输出超限翻倍；增益因模型而异
- **按缺陷类别分解** ｜ 状态：已报告
  - 设置：十类各 20 项，分别统计 plain 与 checklist 的 pair 解决率
  - 结果：plain：Mean 78%、SD 62%、Joint 26%、Ratio 76%、Cross 89%、Formula 93%、Offset 10%、Linear 4%、Average 3%、Digits 4%；checklist：Digits 47%、Offset 31%、Linear 13%、Average 11%
  - 判断：Joint 是算术类中最难的；模式类四类都低，checklist 对 Digits 提升最大
- **模型间一致性 / 多数投票** ｜ 状态：已报告
  - 设置：统计 14 个模型在十类上得分的秩相关，并对伪造表做多数投票
  - 结果：秩相关中位数 0.90、最低 0.73；多数投票定位 97 个算术伪造和 1 个模式伪造（plain）
  - 判断：模型漏掉的是同一批 item，简单集成收益很小
- **Composite 项中的缺陷定位** ｜ 状态：已报告
  - 设置：20 个含两到三个缺陷的复合项，要求报告全部缺陷
  - 结果：plain 下定位 58% 的算术缺陷（81/140）和 2% 的模式缺陷（10/518）；仅 2/280 个 pair 被解决
  - 判断：即使模型已判定表不可信，也很少报告行列关系缺陷
- **误报分析** ｜ 状态：已报告
  - 设置：统计真实表被判不可信的比例，并检查模型给出的理由
  - 结果：plain 4.7%（76/1,601），checklist 8.1%（125/1,542）；Qwen3.8-27B 在 checklist 下拒绝 43/118 张真实表，Gemini 4 Carbon 两种条件均为 0
  - 判断：误报随 checklist 上升且模型间差异大；常见原因是模型声称某条目不可达但实际可达
- **人类基线** ｜ 状态：未报告
  - 设置：论文未报告人类在 CookedBench 上的表现
  - 结果：材料明确写“We do not report a human baseline”
  - 判断：无法从本文判断人类与模型在各类上的相对表现
- **带工具或代码执行的模型** ｜ 状态：未报告
  - 设置：论文只测无工具、无代码执行的 API 调用
  - 结果：材料在局限中说明带工具或专用 agent 可能做得更好，但未做实验
  - 判断：工具增强下的表现是未覆盖的设定
- **训练数据污染检查** ｜ 状态：未报告
  - 设置：论文未做污染检测实验
  - 结果：材料在局限中承认部分已发表表可能在训练数据中，公开后后续模型可能见过
  - 判断：污染对分数的影响未被测量

分析：消融的核心结论不是“checklist 无效”，而是“checklist 把遗漏变成了错误陈述”。在 60 个 Offset/Linear/Average 项中，模型接受伪造表时，78% 的理由声称不存在该类关系；对真实表接受时，83% 也这么说。两者在报告文本上几乎不可区分。进一步看理由：442 条错误陈述中 75% 没有展示任何行列比较，21% 比较了其他行列或别的关系，只有 4% 展示了植入关系并把它解释掉。这说明多数漏检来自“比较没做”，而不是“看到了但接受”。

**论文自述局限**

- 伪造遵循简单配方，真实伪造可能更多样。
- 表格来自机器学习和生物医学论文。
- 模型只看到表格和简短描述，看不到全文，也不能运行代码；带工具或专用 agent 可能更好。
- checklist 直接点名了植入的缺陷类别，所以 checklist 分数可能高于一般性“仔细检查”指令。
- 无法证明每张已发表源表都无错误，尽管作者的检查未发现。
- 部分已发表表可能在模型训练数据中，公开后后续模型可能见过。
- 每个模型每个 item 只调用一次。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 14 个模型在 plain 提示下解决 70.8% 的算术类 pair，但只解决 5.4% 的模式类 pair。
- 80 个模式类伪造中有 50 个没有任何模型定位；模型间秩相关中位数 0.90，多数投票几乎无增益。
- checklist 把模式类提到 25.4%，但算术类降到 65.5%，输出超限调用翻倍。
- 模型接受含行列关系的伪造表时，78% 的理由声称不存在该关系；对真实表接受时该比例为 83%。
- 442 条错误陈述中 75% 没有展示任何行列比较，只有 4% 展示了植入关系。
- 因此，语言模型的“干净报告”不能证明数据真实。

**结论成立的条件**

- 模型无工具、无代码执行，只看到表格和简短描述。
- 伪造按论文的简单配方构造，模式类缺陷满足 p<10^{-4} 的巧合概率门槛。
- 评分要求同时定位伪造表并接受真实孪生表。
- checklist 直接点名缺陷类别；一般性“仔细检查”指令下的表现未测。
- 每个模型每个 item 只调用一次，置信区间只反映 item 间变异。

**仍不确定或未覆盖的部分**

- 人类在各类缺陷上的表现：论文明确未报告人类基线。
- 带工具、代码执行或专用 agent 的模型表现：论文未测。
- 训练数据污染对分数的影响：论文未测。
- 真实世界更复杂伪造下的表现：论文自述配方简单。
- 重复调用下的稳定性：每个模型每个 item 只调用一次。
- 一般性谨慎指令与点名类别 checklist 的差别：未做对照。

> **带走一句话**
>
> 模型说“我检查了，没问题”时，它可能只证明了没有简单算术矛盾；对“每个数都合法但整体太规整”的伪造，它常常没做比较却声称比较过——所以干净报告不等于数据真实，检查是否做过要看报告里有没有展示计算。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.2 第 1 段 — “Models solve 70.8% of the arithmetic pairs (95% interval 64.0 to 77.0) and 5.4% of the pattern pairs (3.0 to 8.4).” 支持：算术类与模式类解决率的巨大落差
- **[S2]** §5.3 第 1 段 — “The checklist raises the pattern score from 5.4% to 25.4%, a gain of 20.0 points (16.1 to 24.5).” 支持：checklist 对模式类的提升幅度
- **[S3]** §5.4 第 1 段 — “In 564 answers with the checklist, a model called such a table credible. In 442 of them (78%, interval 75 to 82) the reason states that the table has no relation of the planted kind.” 支持：模型接受含行列关系的伪造表时声称不存在该关系
- **[S4]** §5.4 第 2 段 — “Of the 712 answers that accept the genuine version of these tables, 591 contain it (83%, 79 to 87).” 支持：真实表接受时同样声称不存在该关系，报告文本不可区分
- **[S5]** §5.5 第 1 段 — “In 330 (75%) it shows no comparison of rows or columns, and only 24 of these say that the check was partial.” 支持：多数漏检来自未做比较
- **[S6]** §5.5 第 1 段 — “Only 18 (4%) show the planted relation, and they explain it away because it is not exact or because the experiments may share data splits.” 支持：只有极少数错误陈述展示了植入关系
- **[S7]** §5.3 第 2 段 — “At the same time the arithmetic score falls by 5.3 points (2.7 to 7.8), from 70.8% to 65.5%.” 支持：checklist 使算术类得分下降
- **[S8]** §5.7 第 1 段 — “With the plain prompt, 76 of 1,601 usable answers on genuine tables call the table not credible (4.7%). With the checklist it is 125 of 1,542 (8.1%).” 支持：真实表误报率及 checklist 下的上升
- **[S9]** §5.2 第 2 段 — “Counting fabricated tables only, 50 of the 80 pattern fabrications are located by none of the 14 models, compared with 1 of the 120 arithmetic ones.” 支持：模式类伪造被所有模型共同漏掉
- **[S10]** §5.2 第 2 段 — “The rank correlation between two models’ scores over the ten classes has a median of 0.90 and a minimum of 0.73.” 支持：模型间高度一致，集成收益小
- **[S11]** §5.3 第 3 段 — “The overall gain is clearly above zero for four of them: Opus 5.6 (21.4 points), GPT-6.2 Sol (15.9), Sonnet 5.6 (8.2) and Kimi K3.1 Pro (8.2).” 支持：checklist 增益因模型而异
- **[S12]** §5.6 第 1 段 — “With the checklist, Opus 5.6 locates the relation in 44 of the 60 offset, linear and average fabrications, and it does not reject any of the 120 genuine tables.” 支持：最佳模型在 checklist 下的模式类表现与零误报
- **[S13]** §5.6 第 1 段 — “But even with the checklist it still accepts 16 of the 60, and in 15 of these it reports that there is no such relation.” 支持：即使最佳模型漏检时也声称不存在该关系
- **[S14]** §3.4 第 3 段 — “It finds the planted flaws in all 240 fabricated tables and reports nothing on the 120 genuine ones.” 支持：程序可解全部伪造且无误报，说明缺陷确实存在于文本中
- **[S15]** §3.5 第 2 段 — “A pair is solved if the fabricated table is located and the genuine version of the same table is called credible. A model that rejects everything therefore scores zero.” 支持：配对评分定义
- **[S16]** §4 Settings 段 — “An answer that reaches the limit counts as wrong. This happened in 191 of 5,040 calls with the plain prompt and in 389 of 5,040 with the checklist.” 支持：输出超限在 checklist 下翻倍
- **[S17]** §5.2 第 4 段 — “With the plain prompt, the median probability of “not credible” is 99 for arithmetic fabrications, 7 for pattern fabrications, and 5 for the genuine versions of the same pattern items (Appendix E).” 支持：模型并非注意到模式但克制，而是未察觉
- **[S18]** §5.4 第 3 段 — “Among all answers that make the statement, 43% are about a table that does contain the relation, in a set where half of the tables do.” 支持：该陈述在伪造与真实表上几乎同样常见
- **[S19]** §5.5 第 2 段 — “In 13 of the 14 models at most 13% of the false statements show the planted relation.” 支持：绝大多数模型极少展示植入关系
- **[S20]** §6 Limitations 段 — “The checklist names the very classes that we planted, so the checklist scores are probably higher than a general instruction to be careful would give.” 支持：checklist 分数可能高估一般性谨慎指令的效果
- **[S21]** §6 Human readers 段 — “We do not report a human baseline.” 支持：论文未报告人类基线
- **[S22]** §6 Limitations 段 — “A model with tools, or with an agent built for this purpose, may do better.” 支持：带工具或专用 agent 的表现未测
- **[S23]** §6 Limitations 段 — “Some of the published tables may be in the models’ training data, and once the items are public, later models may have seen them.” 支持：训练数据污染未测
- **[S24]** §6 Limitations 段 — “Finally, each model was called once per item.” 支持：每个模型每个 item 只调用一次
- **[S25]** §5.2 第 3 段 — “Among the arithmetic classes, joint has the lowest score, with 26% of pairs.” 支持：Joint 是算术类中最难的
- **[S26]** §5.3 第 1 段 — “Digit items rise from 4% to 47%. Offset items rise from 10% to 31%, linear items from 4% to 13%, and average items from 3% to 11%.” 支持：checklist 对模式类各子类的提升不均匀
- **[S27]** §5.2 第 2 段 — “A majority vote of the models would locate 97 arithmetic fabrications and 1 pattern fabrication.” 支持：多数投票对模式类几乎无增益
- **[S28]** §5.7 第 1 段 — “One model, Qwen3.8-27B, rejects 43 of 118 genuine tables with the checklist, whereas Gemini 4 Carbon rejects none in either condition.” 支持：误报的模型间差异极大
- **[S29]** §5.4 第 1 段 — “With the plain prompt we found one such statement in 720 answers.” 支持：plain 提示下模型很少主动声称不存在行列关系
- **[S30]** §5.4 第 1 段 — “The checklist thus turns an omission into a false statement.” 支持：checklist 把遗漏变成错误陈述
- **[S31]** §5.5 第 1 段 — “In 94 (21%) it shows comparisons, but of other rows or columns (81) or for another kind of relation (13).” 支持：部分错误陈述比较了错误的对象
- **[S32]** §5.5 第 1 段 — “Its median is 5, the same as for genuine tables with this statement.” 支持：错误陈述伴随的不可信概率与真实表相同
- **[S33]** §5.2 第 4 段 — “Even in composite items, where an arithmetic flaw has often already led to the verdict “not credible”, models locate 58% of the arithmetic flaws and 2% of the pattern flaws.” 支持：复合项中模式缺陷几乎不被报告
- **[S34]** §5.3 第 2 段 — “Even with the checklist, 10 pattern fabrications are located by no model, and a majority vote locates 19 of 80.” 支持：checklist 后仍有模式类伪造被所有模型漏掉
- **[S35]** §5.6 第 1 段 — “Without the checklist, Opus 5.6 locates only 13 of the 60.” 支持：最佳模型在 plain 下模式类表现也很低
- **[S36]** §5.4 第 2 段 — “This holds for each model separately (Figure 3a): among the tables that a model accepts, the share with this statement differs by at most 7 points between fabricated and genuine ones.” 支持：每个模型在伪造与真实表上的陈述比例几乎相同
- **[S37]** §5.5 第 2 段 — “The GPT and Gemini models, DeepSeek V4 Pro and Kimi K3.1 Pro show no comparison in at least 95% of their false statements.” 支持：多数模型在错误陈述中几乎从不展示比较
- **[S38]** §5.5 第 2 段 — “GLM-5.3 and Qwen4-35B-A3B always show one, and Opus 5.6 does so in two thirds.” 支持：少数模型会展示比较，但展示的比较未必正确
- **[S39]** §5.5 第 2 段 — “Sonnet 5.6 is the model that most often calls its check partial.” 支持：模型间在是否承认检查不完整上存在差异
- **[S40]** §5.7 第 1 段 — “In the accusations that we examined, a common cause was a claim that no set of runs could give a certain entry although a valid set exists.” 支持：误报的常见原因是模型错误声称某条目不可达
- **[S41]** §5.7 第 1 段 — “For the 40 tables from our own experiments we know that every entry is attainable.” 支持：自建表的条目可达性已知，可用于核对误报
- **[S42]** §6 What a clean report means 段 — “When one of the stronger models finds nothing wrong with a results table, this is fair evidence that the table has no simple arithmetic contradictions. It says little about whether the data are real.” 支持：干净报告只对算术矛盾有证据力
- **[S43]** §6 What a clean report means 段 — “An editor should count a check as done only if the report shows it, and should run the simple ones with a program.” 支持：论文对审稿流程的建议
- **[S44]** §6 Intended use 段 — “We recommend reporting arithmetic and pattern scores separately, together with the share of genuine tables that are rejected.” 支持：论文建议分开报告算术与模式分数及误报率
- **[S45]** §6 Intended use 段 — “The items should not be used for training.” 支持：基准不应用于训练
- **[S46]** §6 Misuse 段 — “All fabrications are ours. They say nothing about the papers from which the genuine tables were taken, and a flag from a model or from our program is not evidence of misconduct.” 支持：标记不等于学术不端证据
- **[S47]** §6 Limitations 段 — “The fabrications follow simple recipes, and real ones may be more varied.” 支持：伪造配方简单
- **[S48]** §6 Limitations 段 — “The tables come from machine learning and biomedical papers.” 支持：表格来源领域有限
- **[S49]** §6 Limitations 段 — “Models see the table and a short description, not the whole paper, and they cannot run code.” 支持：模型看不到全文且不能跑代码
- **[S50]** §6 Limitations 段 — “We cannot prove that every published source table is free of errors, although our checks found none.” 支持：无法证明已发表源表无错误
- **[S51]** §3.2 第 1 段 — “We replaced its Yeast column by the Australian column minus about 28.4 points.” 支持：贯穿例子的植入方式
- **[S52]** §3.2 第 1 段 — “The difference between the two columns lies between 28.39 and 28.43 for all ten classifiers.” 支持：贯穿例子的差值范围
- **[S53]** §3.2 第 1 段 — “Every entry in the column is still an accuracy that five runs on that test set could give.” 支持：贯穿例子中每个条目仍合法
- **[S54]** §3.2 第 3 段 — “Without the checklist, 13 models called this item credible and one gave no verdict.” 支持：贯穿例子在 plain 下几乎全被接受
- **[S55]** §3.2 第 3 段 — “With it, three models reject Table B, and three others reject Table A.” 支持：checklist 下部分模型拒绝伪造表，部分误拒真实表
- **[S56]** §3.1 第 1 段 — “Eighty are taken from 80 different papers published between 2020 and 2026, one table per paper (Appendix B).” 支持：真实表来源
- **[S57]** §3.1 第 2 段 — “The other 40 come from experiments that we ran with ten scikit-learn classifiers on public datasets from PMLB (Olson et al., 2017).” 支持：自建真实表来源
- **[S58]** §3.3 第 1 段 — “There are 20 items per class.” 支持：每类 20 项
- **[S59]** §3.4 第 2 段 — “We accept it only if its probability is below 1 in 10,000 after multiplying by the number of pairs or triples of columns in which it could have occurred (Appendix C).” 支持：模式类缺陷的巧合概率门槛
- **[S60]** §4 Prompts 段 — “In the checklist condition the prompt also lists nine kinds of flaw to check for, which cover all classes, and asks the model to report every problem it finds.” 支持：checklist 条件的设计
- **[S61]** §4 Statistics 段 — “Each model answers each item once per prompt, 10,080 calls in total.” 支持：总调用次数与单次调用设计
- **[S62]** §4 Statistics 段 — “The intervals describe variation between items. They do not include variation between repeated calls.” 支持：置信区间只反映 item 间变异
- **[S63]** §5.1 第 1 段 — “With the plain prompt the scores range from 25.0% to 59.1% of pairs, with Claude Opus 5.6 highest.” 支持：plain 下模型得分范围与最佳模型
- **[S64]** §5.1 第 1 段 — “twelve of the 14 models locate the flaw in all 20 easy items, and the other two miss one and three.” 支持：模型理解任务本身
- **[S65]** §5.3 第 2 段 — “Part of this is due to longer answers, since twice as many reach the output limit.” 支持：算术类下降部分源于输出超限
- **[S66]** §5.4 第 1 段 — “All 60 items receive at least one.” 支持：60 个模式项每个都至少收到一次错误陈述
- **[S67]** §5.4 第 1 段 — “In 156 of the 442 answers the model only denies an exact relation. The other 286 have no such qualification.” 支持：错误陈述多为确定性措辞
- **[S68]** §5.5 第 1 段 — “For a table in which one column is another plus 10.7, Qwen4-35B-A3B lists the difference as varying from 10.67 to 10.73 and gives this as a sign that it is not constant.” 支持：模型把微小抖动当作“不是常数”的证据
- **[S69]** §5.6 第 1 段 — “The 13 other models locate 15% on average, and the best of them, Gemini 4 Carbon, locates 23 of the 60.” 支持：其他模型在模式类上的表现
- **[S70]** §5.6 第 1 段 — “The table in the introduction is one of them.” 支持：引言中的 Table B 是 Opus 仍接受的 16 个之一
- **[S71]** §5.7 第 1 段 — “An accusation from a model should therefore be checked by recalculation before anyone acts on it.” 支持：模型指控需重算核实
- **[S72]** §6 What a clean report means 段 — “With the plain prompt, no model rejects more than 27% of the pattern fabrications, whether or not it gives the right reason.” 支持：plain 下模式类拒绝率上限
- **[S73]** §6 What a clean report means 段 — “Our prompt asks for “the specific numbers and the calculation”, and three quarters of the false statements contain no comparison (Section 5.5).” 支持：要求展示计算仍不足
- **[S74]** §6 Human readers 段 — “Reviewers in a trial at a medical journal found on average 2.6 of nine major errors in a test paper (Schroter et al., 2008), while recent models found 53% to 96% of the major errors in the papers from that trial (Brian et al., 2026).” 支持：人类与模型可能在不同项上失败
- **[S75]** §6 Human readers 段 — “In a small test, three doctoral students separated papers with AI-written tables from other papers with an AUC of 0.66 (Huang et al., 2026).” 支持：人类在识别 AI 写表上的有限表现
- **[S76]** §6 Human readers 段 — “Combining the two is not automatically better than using the stronger one (Vaccaro et al., 2024).” 支持：人机结合不自动更优
- **[S77]** §6 Intended use 段 — “The benchmark is meant for evaluating models and reviewing tools before they are used to screen papers, and for comparing prompts or agents on the classes that are missed today.” 支持：基准的预期用途
- **[S78]** §6 Misuse 段 — “The benchmark describes ways to fabricate data and says which ones models miss.” 支持：基准的滥用风险
- **[S79]** §6 Misuse 段 — “The tests behind the classes have been public for years, and all the fabrications here can be found by a program.” 支持：缺陷可由程序发现
- **[S80]** §7 Conclusion 段 — “A results table that a language model has checked and accepted may still be fabricated, and the report will not show it.” 支持：结论：干净报告不能证明数据真实
- **[S81]** §5.2 第 2 段 — “The failures fall on the same items.” 支持：模型漏掉的是同一批 item
- **[S82]** §5.2 第 4 段 — “It is not that models notice the patterns and hold back.” 支持：模型并非注意到模式但克制
- **[S83]** §5.3 第 1 段 — “The checklist names each of these relations, so the remaining errors are not due to a misunderstanding of the task.” 支持：checklist 后剩余错误不是任务理解问题
- **[S84]** §5.3 第 1 段 — “Counting last digits takes a single pass over the table. Finding a linear or average relation requires a comparison of all pairs or triples of columns, and this may be why models rarely complete it.” 支持：模式类难度与所需比较量有关
- **[S85]** §5.4 第 2 段 — “A reader who sees only the report cannot tell the two cases apart.” 支持：报告文本无法区分伪造与真实
- **[S86]** §5.5 第 2 段 — “As far as the written reasons show, most misses come from a comparison that was not made, and few from a pattern that was seen and accepted.” 支持：多数漏检来自未做比较
- **[S87]** §5.6 第 1 段 — “So the relations can be found by a language model without tools.” 支持：无工具模型也能找到行列关系
- **[S88]** §5.7 第 1 段 — “Rounding errors in the model’s own calculation were another.” 支持：误报的另一原因是模型自身计算舍入错误
- **[S89]** §6 What a clean report means 段 — “Peer review relies on trust: a reader who is told that something was checked will usually not check it again.” 支持：同行评审依赖信任，干净报告风险大
- **[S90]** §6 What a clean report means 段 — “Asking the model to look again may not be enough, since models struggle to correct their own reasoning without outside feedback (Huang et al., 2024), although they can often fix an error once they are told where it is (Tyen et al., 2024).” 支持：让模型再看一遍可能不够
- **[S91]** §6 What a clean report means 段 — “Comparing all pairs and triples of columns takes a few lines of code.” 支持：简单检查可用程序完成
- **[S92]** §6 Human readers 段 — “We therefore expect models to be ahead on the arithmetic classes.” 支持：作者推测模型在算术类领先
- **[S93]** §6 Human readers 段 — “On the other hand, people can be as good as a standard statistical test at spotting structure in a plot (Majumder et al., 2013), and a planted column does stand out once the differences are drawn (Figure 2).” 支持：作者推测人类在可视化结构上可能不弱
- **[S94]** §6 Human readers 段 — “In a printed table this is much harder.” 支持：印刷表格中结构更难发现
- **[S95]** §6 Human readers 段 — “The items can be used to measure human performance on each class.” 支持：基准可用于测人类表现
- **[S96]** §6 Intended use 段 — “We recommend reporting arithmetic and pattern scores separately, together with the share of genuine tables that are rejected.” 支持：建议分开报告分数与误报率
- **[S97]** §6 Misuse 段 — “We think it is more useful for editors to know the gap than to leave it undocumented.” 支持：公开缺口的理由
- **[S98]** §6 Availability 段 — “The items with labels, both prompts, all model answers, and the code for scoring and verification are available at https://github.com/xi-xiaoran/cookedbench and https://huggingface.co/datasets/xi-xiaoran/cookedbench.” 支持：数据与代码公开
- **[S99]** §6 Use of AI tools 段 — “Claude (Anthropic) assisted with code, with the construction and checking of items, and with drafting the text.” 支持：AI 工具参与构建与写作
- **[S100]** §7 Conclusion 段 — “Language models find most arithmetic contradictions in results tables, and they systematically miss fabrications in which every number is possible but the table as a whole is too regular.” 支持：结论：算术类强、模式类系统性漏检

**论文自述局限**

- 伪造遵循简单配方，真实伪造可能更多样。
- 表格来自机器学习和生物医学论文。
- 模型只看到表格和简短描述，看不到全文，也不能运行代码；带工具或专用 agent 可能更好。
- checklist 直接点名了植入的缺陷类别，所以 checklist 分数可能高于一般性“仔细检查”指令。
- 无法证明每张已发表源表都无错误，尽管作者的检查未发现。
- 部分已发表表可能在模型训练数据中，公开后后续模型可能见过。
- 每个模型每个 item 只调用一次。

**建议后续验证**

- 在带代码执行或专用审稿 agent 的设定下重跑同一基准，检验工具能否补上模式类缺口。
- 用一般性“仔细检查”指令替代点名类别的 checklist，检验 checklist 分数是否高估。
- 测量人类审稿人在同一批 item 上的表现，尤其是模式类，以检验作者关于人机差异的推测。
- 对已发表源表做训练数据污染检测，或使用发布时间晚于模型训练截止的表。
- 对每个 item 重复调用多次，估计重复调用变异并检验分数稳定性。
- 构造更复杂、非简单配方的伪造（如多列联合关系、非线性关系），检验结论是否外推。
- 在更多学科领域（非机器学习、非生物医学）的表格上复现。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
