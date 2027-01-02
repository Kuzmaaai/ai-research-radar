# Same Procedure, Different Rules: Continuous Error-Driven Adaptation Across Contexts

> 单篇精读 · SINGLE

**核心主张：**SERG用工作流图与错误-修复图记录修复的适用上下文，不更新权重实现跨组织持续适应。

- 作者：Haozheng Du、Emily Lu、Hangfeng He
- 机构：未注明
- 发布时间：2027-01-01
- 来源：arXiv preprint · cs.AI
- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.AI
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.51092v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

这篇论文面对的是一个很具体的部署问题：同一个 LLM agent 被放到多个组织里执行同一套工作流，流程大体相同，但规则不同。论文举的例子是：一个客户允许 50 美元以下的退款无需升级，另一个客户则要求任何退款都要经理批准。规则往往是隐性的，只有在被违反时才会被发现。

作者把这个问题称为结构化的稳定性-可塑性问题：agent 既要保留到处都成立的通用流程，又要学习只在本地成立的规则。因为工作流会反复执行，一次学到的修复可以在同一上下文里复用很多次；但一次修复如果被错误地用到另一个上下文，同一个错误也会被重复很多次。论文把一条规则成立的上下文集合称为它的 scope（作用域），而 agent 在遇到一条规则时并不知道它是全局的还是局部的。

这篇论文值得读的地方在于：它没有去改模型权重，而是把“修复在哪些上下文里被验证过”当作可检索的证据，并配套构建了两个规则作用域由构造已知的企业工作流基准 OrgWorld。这样就能把“跨组织适应”从模糊的直觉变成可测量的指标。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于 agentic AI 中“经验累积型 agent”这条线：不重训模型，而是把跨 episode 的经验存到外部记忆里，在后续任务中检索复用。论文明确说自己的工作最直接建立在把经验存成反思、洞察或可复用工作流的 agent 之上，并把它扩展到“共享工作流但规则冲突的组织”这一设定。

具体任务设定是：给定一个自然语言请求、结构化输入和组织文档，agent 必须按该组织的政策完成所需操作。在 OrgWorld-Ledger 中，agent 通过 QuickBooks Online API 执行会计操作；在 OrgWorld-AdOps 中，agent 拿到原始投放导出、订单管理系统记录、插入订单和空报表模板，要跨来源对账、计算投放指标与费用，并按广告主的计费与报告规则填完报表。

*任务输入、输出与成功标准（据材料 §3.2、§5.1）*

| 维度 | OrgWorld-Ledger | OrgWorld-AdOps |
| --- | --- | --- |
| 输入 | 自然语言请求、结构化输入、公司文档 | 原始投放导出、订单管理系统记录、插入订单、空报表模板 |
| 输出 | 通过 QuickBooks Online API 执行的操作 | 填好的投放报表 |
| 成功标准 | 工作流不变量、场景不变量、公司特定可接受变体三层检查 | 逐单元格匹配，0.1% 相对容差 |
| 规模 | 500 个任务实例、10 家公司、5 类会计工作流 | 20 个广告活动、18,540 个计分单元格 |

成功标准的关键在于：正确性不仅取决于流程是否走通，还取决于是否遵守了该组织特有的政策。论文在 OrgWorld-Ledger 的 120 个测试实例中有 23 个包含覆盖文档默认流程的本地政策；在 OrgWorld-AdOps 的 10 个测试活动中，有 9 个的广告主特定规则改变了期望输出，影响 9.9% 的计分单元格。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有经验累积型 agent 通常按任务或环境组织记忆，并按与当前任务的相关性检索条目，这提供了一种隐式的 scoping。但论文指出，这类设计没有显式记录每条经验是在哪些上下文里被验证过的，因此无法区分“在多个上下文都验证过的通用修复”和“只在一个上下文验证过的局部修复”。当一条局部规则被误用到另一个组织时，错误往往表现为流畅且流程合法的输出，很难被察觉。

另一方面，现有 agent 基准大多每个领域只有一套政策（论文举了 τ-bench 的零售和航空领域），主要衡量跨任务的广度，较少捕捉“同一工作流被不同规则的组织反复执行”这一设定。模型编辑文献虽然明确发展了 scope 的概念（如 GRACE 只在编辑输入的邻域内应用编辑，SERAC 用学习到的 scope 分类器决定编辑是否适用），但论文把这一概念从事实编辑带到了 agent 工作流的程序性规则上，并补充了一个新的证据来源：修复被验证过的上下文集合。

**前作/既有路线及其局限**

- 经验累积型 agent（反思、洞察、可复用工作流、演化 playbook、长期记忆）：能显著从部署经验中改进，但通常按任务或环境组织记忆、按相关性检索，只提供隐式 scoping，不记录每条经验在哪些上下文被验证过。
- 模型编辑与持续学习（GRACE、SERAC、LoRA 适配器、参数正则化）：发展了 scope 概念，但作用于模型参数或事实关联，论文将其扩展到程序性规则并改用上下文验证集合作为证据。
- 上下文内提供政策的护栏系统：把政策遵循作为部署 agent 的核心要求，但论文关注的是政策跨上下文变化、可能文档不全、可能覆盖标准流程的情形，重点在评估经验是否适用，而不仅是读文档。
- 现有 agent 基准（AppWorld、WorkArena、τ-bench 等）：推进了多应用 API 任务和企业软件环境评估，但通常每个领域一套政策，较少衡量同一工作流在不同规则组织间的迁移。

> **缺口一句话**
>
> 现有经验累积型 agent 能记住“怎么修”，但没有显式记录“这条修复在哪些上下文里被验证过”，因此无法在跨组织部署时判断一条修复该不该复用。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改的环节是“修复经验的存储与复用判定”，而不是改模型权重或改提示词。理由在于：问题签名本身就是稳定性-可塑性问题，而边界（哪些知识稳定、哪些可塑）没有被观测到。如果改权重，局部规则的写入会污染通用流程，且难以回滚；如果只改提示词，经验无法跨 episode 持久化。把修复连同其验证上下文存成外部图结构，则既保留了通用流程，又让每条修复自带“适用范围”的证据。

具体做法是引入 Scoped Error Repair Graph（SERG），一个即插即用的上下文感知纠错层。它维护两个知识图：工作流图表示可执行步骤、转移和政策规则；错误-修复图记录带类型的失败、经过验证的修复及其上下文。在复用一条修复之前，由一个 LLM 裁判检查当前证据是否支持同样的诊断和动作。论文强调，验证跨多个上下文提供了“共享流程”的证据，而只在一个上下文验证过的修复则被标记为局部。

> **改动逻辑**
>
> 不改模型、不改提示词，而是把“修复在哪些上下文被验证过”变成可检索的结构化证据，让 agent 在复用前先判断适用性。这直接对应问题签名里的“边界未被观测”：边界不是猜出来的，而是从验证历史里读出来的。

> **借力点、代价与适用边界**
>
> 借力点是：工作流会反复执行，所以一次验证过的修复可以复用多次；执行时的机械检查加证据支撑的 LLM 裁判可以在不依赖参考答案的情况下发现静默错误。代价是：需要 warm-up 阶段收集经验，测试时 token 用量在部分设定下高于 plain baseline；修复抽象和流程更新并非在所有基准上都带来提升。适用边界是：论文的设定是同一工作流跨组织执行、规则作用域由构造已知；对于规则完全无文档、或工作流本身每次不同的场景，材料没有提供证据。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

SERG 是一个即插即用的纠错层，基础模型保持固定。它向基础 agent 提供任务特定的工作流、检索相关的纠错经验、检查中间结果并触发恢复。它的持久状态由两个知识图组成：工作流知识图（Workflow KG）和错误-修复知识图（Error–Fix KG）。一个阶段守卫（stage guard）在中间环节把关，两个更新器分别改进修复知识和工作流结构。

*SERG 的输入与输出（据材料 §4、§4.1–§4.3）*

| 组件 | 输入 | 输出/作用 |
| --- | --- | --- |
| 工作流图 | 可用文档与任务材料 | 可执行步骤节点、转移边、链接到步骤的政策规则 |
| 错误-修复图 | 初始为空；warm-up 中的失败与验证过的修复 | 错误类型节点、错误实例（链接修复、原因、流水线阶段、上下文） |
| 阶段守卫 | 每阶段输出、元数据、环境响应 | 接受或拒绝该步骤；失败被记录并触发恢复 |
| 错误-修复更新器 | 通过执行时检查且被基准评分器确认正确的执行 | 把验证过的修复挂到失败记录；离线抽象器把同类记录蒸馏成修复抽象 |
| 工作流更新器 | 在执行时检查下成功且包含探索的 episode | 把学到的代码步骤、API、意图和转移提升到工作流图 |

**从输入到输出的操作步骤**

1. **规划：选择政策特定的子图**：规划器检查整个累积的工作流图和 warm-up 修复抽象，用任务材料从当前工作流图中选择候选节点。如果缺少必需步骤，就提议新的步骤节点和连接转移。选中的步骤、转移和适用政策规则定义活动工作流子图，与链接的修复抽象一起构成该实例后续读取所用的政策特定子图。提议的步骤和转移在任务内保持局部，直到工作流更新器将其提升。
2. **执行与阶段守卫检查**：阶段守卫检查每个阶段的输出是否支持推进工作流，覆盖显式执行失败和静默错误。它结合针对元数据和环境响应的机械检查与证据支撑的 LLM 判断，任一方都可以拒绝该步骤。守卫使用 agent 可访问的证据，不使用留出的参考答案。接受是操作性决定，不保证最终正确。
3. **恢复：定位并有限重生成**：失败被记录后，恢复机制在当前实现、更早的步骤或计划中识别可疑来源，触发有限的重生成、回溯或重新规划。
4. **更新两个知识图**：warm-up 期间，当执行时检查通过且基准评分器确认该次执行中每个适用单元格或检查都正确时，错误-修复更新器把验证过的修复挂到失败记录。离线抽象器把每个类型的链接记录蒸馏成修复抽象，总结反复出现的原因、出错阶段和成功动作，存在错误类型节点上。工作流更新器保留有成功 episode 支持的可执行结构，可存储学到的代码步骤、API 和意图，添加来自支持性读取的转移。
5. **测试时复用**：测试时 agent 检索 warm-up 摘要，单个 warm-up 实例不可访问。复用修复抽象前，LLM 裁判检查当前证据是否支持同样的诊断和动作。测试时 SERG 只依赖执行时检查，基准评分器在运行后独立评分。

> **贯穿例子：OrgWorld-Ledger 的 TAX-9 捆绑销售税务修复**
>
> 请求是“为一个捆绑报价计算税务，包含产品和服务，总价 5000.00 美元”。上下文给出拆分：硬件 2000.00、软件 1500.00、培训 1500.00。Foxtrot 公司的政策要求做组件级税务分析。基础 agent 和 SERG 的第一次执行都识别了三个组件并引用了政策文档，但生成的代码只创建了一条 5000.00 的非应税发票行，所有 API 调用返回 HTTP 200，代码报告成功。阶段守卫的裁判比较创建的发票与请求，定位器把责任归到写代码的步骤，重生成的代码消费了自己分析步骤产出的行计划，拆成三条发票行，第二次执行通过全部八项检查。论文指出，检查并不独立验证每个组件的税务处理；Luna 在 hotel 上两次运行复现了该修复。

> **公式说明**
>
> 材料没有给出 SERG 的数学公式；方法以图结构、流程和判定规则描述。因此本节不列公式块，避免编造符号化表述。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：在 OrgWorld-AdOps 和 OrgWorld-Ledger 上评估三个 LLM 骨干（Gemma 4 26B A4B、GPT-5.6 Luna、Claude Sonnet 5），并在 AppWorld 和 SpreadsheetBench 2 上评估 Luna 和 Sonnet。OrgWorld 和 AppWorld 用 ReAct 作为基础 agent，SpreadsheetBench 2 用 SWE-agent。SERG 默认用训练集加开发集做 warm-up；SERG (train-only) 只用训练集。每个留出实例从同一初始快照独立运行，测试期间的图变化不跨实例传递。

*主结果（据材料 Table 1，分数为百分比；OrgWorld-AdOps 为活动平均单元格准确率，OrgWorld-Ledger 为任务成功率，AppWorld 为任务成功率，SpreadsheetBench 2 为全任务通过率）*

| 骨干 | 配置 | AdOps 单元格准确率 | Ledger 成功率 | AppWorld Normal | AppWorld Challenge | SpreadsheetBench 2 全任务通过率 |
| --- | --- | --- | --- | --- | --- | --- |
| Gemma 4 26B A4B | Baseline | 23.4 | 12.5 | — | — | — |
| Gemma 4 26B A4B | Baseline + Few-shot | 24.5 | 12.5 | — | — | — |
| Gemma 4 26B A4B | SERG (train-only) | 39.5 | 20.8 | — | — | — |
| Gemma 4 26B A4B | SERG (ours) | 39.5 | 24.2 | — | — | — |
| GPT-5.6 Luna | Baseline | 44.7 | 20.8 | 22.6 | 19.0 | 29.0 |
| GPT-5.6 Luna | Baseline + Few-shot | 44.1 | 29.2 | 17.5 | 63.7 | — |
| GPT-5.6 Luna | SERG (train-only) | 44.8 | 29.2 | 3.21 | 63.7 | 31.0 |
| GPT-5.6 Luna | SERG (ours) | 52.5 | 33.3 | 3.18 | 63.7 | 34.0 |
| Claude Sonnet 5 | Baseline | 71.3 | 17.5 | 61.9 | 45.2 | 32.0 |
| Claude Sonnet 5 | Baseline + Few-shot | 71.3 | 40.0 | 63.7 | 47.6 | — |
| Claude Sonnet 5 | SERG (train-only) | 69.0 | 43.3 | 66.1 | 57.7 | 34.0 |
| Claude Sonnet 5 | SERG (ours) | 77.0 | 49.2 | 65.5 | 60.1 | 37.0 |

> **读数字前先看条件**
>
> 表中有多处“—”表示在骨干上下文窗口内无法完成评估，包括 Gemma 在 AppWorld 和 SpreadsheetBench 2 上的全部配置，以及 Luna 和 Sonnet 在 SpreadsheetBench 2 上的 few-shot 基线。OrgWorld-AdOps 的单元格准确率是十个测试活动的非加权平均，两种报表格式权重相等。测试 token 不含 warm-up 成本。SERG 的对比包含其累积的图知识，因此衡量的是整个纠错层的收益，而不是单一机制的收益。

数字解读：在 OrgWorld 两个基准上，SERG 在三个骨干上都超过 plain 和 few-shot 基线中较强的一个，提升幅度为 4.2–15.0 个百分点。在 OrgWorld-Ledger 的 23 个本地政策覆盖标准流程的冲突实例上，SERG 相对 few-shot 把合规数从 Luna 的 0 提升到 12，从 Sonnet 的 2 提升到 17。在外部基准上，SERG 在 AppWorld Test-Challenge 上相对 few-shot 提升 12.5–23.8 个百分点，在 SpreadsheetBench 2 上全任务通过率提升 5.0 个百分点。随着修正经验累积，SERG 在两个 OrgWorld 基准的留出性能上都有提升（六个分数中五个提升、一个持平），且不更新模型权重。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“SERG 在三个骨干上超过较强基线 4.2–15.0 个百分点”；S2 支持“冲突实例上合规数从 0 到 12、从 2 到 17”；S3 支持“额外开发经验改善六个 OrgWorld 分数中的五个”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **修复抽象（repair abstraction）** ｜ 状态：已报告
  - 设置：在训练 warm-up、开发 warm-up 和测试全程禁用离线步骤，该步骤按错误类型总结验证过的修复；保留失败日志、修复验证和工作流更新。
  - 结果：两个骨干在四个基准上性能均下降；最大降幅为 OrgWorld-Ledger 上 Sonnet 的 18.3 个百分点（从 59 降到 37 个解决实例，共 120 个）。
  - 判断：由于阶段守卫和运行时修复在两种条件下都保持激活，该对比显示可复用修复抽象的额外收益。
- **工作流更新（workflow updates）** ｜ 状态：已报告
  - 设置：禁用学到的步骤和转移到工作流图的提升，并跳过错误-修复图中的链接探索记录；离线修复抽象保持激活。
  - 结果：在 OrgWorld-Ledger 上对 Luna 和 Sonnet 都改善任务成功率，在 AppWorld Test-Challenge 上仅 Sonnet 改善；在 SpreadsheetBench 2 上仅 Sonnet 提升单元格通过率；在 OrgWorld-AdOps 上 Sonnet 持平、Luna 略低。
  - 判断：工作流更新的收益依赖基准和骨干，并非普遍有效。
- **额外开发经验（RQ3 持续学习）** ｜ 状态：已报告
  - 设置：比较默认 SERG（训练+开发 warm-up）与 SERG (train-only) 在同一留出测试实例上的表现。
  - 结果：六个 OrgWorld 分数中五个提升、一个持平（Gemma 在 OrgWorld-AdOps 上持平）；在 AppWorld 上两个骨干的 Test-Challenge 都提升，Test-Normal 上 Luna 持平、Sonnet 略降；在 SpreadsheetBench 2 上两个骨干解决更多完整任务实例，但 Luna 的单元格通过率略降。
  - 判断：额外经验在多数设定下带来持续改进，但并非所有指标都单调提升。
- **阶段守卫与运行时修复的消融** ｜ 状态：未报告
  - 设置：材料未报告单独禁用阶段守卫或运行时修复的消融实验；两个消融变体都保留了这两个组件。
  - 结果：材料没有提供该实验的结果。
  - 判断：无法从现有材料判断阶段守卫和运行时修复各自的贡献。
- **Gemma 骨干上的消融** ｜ 状态：未报告
  - 设置：Table 2 的消融只覆盖 Luna 和 Sonnet 两个骨干。
  - 结果：材料没有提供 Gemma 上的消融结果。
  - 判断：消融结论不能直接外推到 Gemma。
- **错误-修复图与工作流图的组件级消融** ｜ 状态：未报告
  - 设置：论文把两个图作为 SERG 的整体设计，消融针对的是修复抽象和工作流更新两个功能，而不是分别移除两个图。
  - 结果：材料没有提供单独移除某个图的实验。
  - 判断：两个图各自的必要性没有被单独测量。

分析段落：修复抽象的消融结果最一致——禁用后两个骨干在四个基准上全部下降，说明把同类失败和成功修复蒸馏成可复用摘要是有价值的。工作流更新的结果则更依赖设定：它在 OrgWorld-Ledger 上对两个骨干都有帮助，但在 OrgWorld-AdOps 上 Luna 反而略低，在 SpreadsheetBench 2 上只有 Sonnet 受益。论文还报告，在 OrgWorld-Ledger 上即使禁用任一更新函数，额外开发经验仍能提升任务成功率，说明持续改进在部分系统中仍然可能；对 Sonnet 而言，只用训练 warm-up 的完整 SERG 仍比训练加开发 warm-up 后禁用修复抽象的变体解决更多留出实例。

错误分析方面：在 23 个本地政策冲突实例上，SERG 把合规数从 Luna 的 0 提升到 12、从 Sonnet 的 2 提升到 17。在 OrgWorld-Ledger 的 120 个留出实例上追踪修复轨迹，有至少两次计分执行的实例中，分数不变最常见，但改善多于退化；每个骨干有 8–10 个实例从失败转为严格通过。错误分类显示，政策合规错误净减少最多（Luna 少 20 个、Sonnet 少 14 个），机械错误也下降，语义错误减少较小或没有净减少。

**论文自述局限**

- 论文在 Impact Statement 中指出：复用的修复在应用到不同上下文时可能引入错误，即使它通过了运行时检查；金融等高风险操作需要授权、独立检查和人工监督。
- 论文在 §3.1 承认合成基准会引发关于真实性、标签正确性、多样性和对生成模型家族偏倚的合理质疑，并称在 §3.4 报告了相应证据。
- 论文在 §4.2 指出阶段守卫的接受是操作性决定，不保证最终正确；在 §6.2 指出修复轨迹的结果描述的是修复过程，而不是相对基线的额外解决任务。
- 论文在 §5.1 和附录 A.2 指出测试 token 不含 warm-up 成本，评估总成本时应计入构建和使用系统的成本。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- SERG 是一个不更新模型权重的纠错层，用工作流图和错误-修复图记录带类型的失败、验证过的修复及其上下文。
- 在 OrgWorld 两个基准上，SERG 在三个 LLM 骨干上都超过 plain 和 few-shot 基线中较强的一个，提升 4.2–15.0 个百分点。
- 在 OrgWorld-Ledger 的 23 个本地政策覆盖标准流程的冲突实例上，SERG 相对 few-shot 把合规数从 Luna 的 0 提升到 12、从 Sonnet 的 2 提升到 17。
- SERG 在 AppWorld Test-Challenge 上相对 few-shot 提升 12.5–23.8 个百分点，在 SpreadsheetBench 2 上全任务通过率提升 5.0 个百分点。
- 随着修正经验累积，SERG 在两个 OrgWorld 基准的留出性能上改善六个分数中的五个（一个持平），且不更新模型权重。
- 禁用修复抽象在两个骨干的四个基准上都降低性能；工作流更新的收益依赖基准和骨干。

**结论成立的条件**

- 设定是同一工作流被多个组织反复执行，且规则作用域由构造已知（OrgWorld 中每条规则是标准实践还是本地政策对评估者可见、对 agent 隐藏）。
- SERG 的默认配置使用训练集加开发集做 warm-up；与基线的对比包含累积的图知识，衡量的是整个纠错层的收益。
- 每个留出实例从同一初始快照独立运行，测试期间的图变化不跨实例传递。
- OrgWorld-AdOps 的单元格准确率是十个测试活动的非加权平均；OrgWorld-Ledger 的成功率是 120 个公司-场景对中解决的比例。
- 测试 token 不含 warm-up 成本；部分配置因上下文窗口限制无法完成评估（表中以“—”表示）。

**仍不确定或未覆盖的部分**

- 材料没有报告阶段守卫和运行时修复各自的单独消融，也没有报告 Gemma 骨干上的消融。
- 材料没有提供单独移除工作流图或错误-修复图的组件级消融。
- 论文没有报告在规则完全无文档、或工作流每次不同的场景下的表现。
- 论文没有报告 warm-up 成本与测试收益的完整权衡数字（附录 A.2 只说明应计入总成本）。
- 论文在 Impact Statement 中承认复用的修复可能在不同上下文引入错误，即使通过运行时检查；材料没有给出该风险的量化估计。
- 论文没有报告人工监督或授权机制的具体设计。

> **带走一句话**
>
> 跨组织部署 agent 的关键不是记住更多修复，而是记住每条修复在哪些上下文里被验证过，并在复用前先判断适用性。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 4 句 — “On both OrgWorld benchmarks, SERG outperforms the stronger of the plain and few-shot baselines by 4.2-15.0 percentage points across three LLM backbones.” 支持：SERG 在 OrgWorld 两个基准上超过较强基线 4.2–15.0 个百分点。
- **[S2]** §1 Introduction 第 5 段 — “On the 23 OrgWorld-Ledger conflict instances, SERG raises compliance from 0 to 12 instances with Luna and from 2 to 17 with Sonnet relative to the few-shot baseline.” 支持：在 23 个本地政策冲突实例上，SERG 相对 few-shot 把合规数从 0 提升到 12、从 2 提升到 17。
- **[S3]** §1 Introduction 第 5 段 — “Additional development experience improves five of six OrgWorld scores (one tie), and removing repair abstraction lowers performance on all four benchmarks.” 支持：额外开发经验改善六个 OrgWorld 分数中的五个；禁用修复抽象在四个基准上都降低性能。
- **[S4]** §1 Introduction 第 1 段 — “An agent must therefore retain procedure that holds everywhere while learning rules that hold only locally.” 支持：问题设定是保留通用流程同时学习局部规则。
- **[S5]** §1 Introduction 第 2 段 — “We call the set of contexts in which a rule holds its scope.” 支持：论文把规则成立的上下文集合定义为 scope。
- **[S6]** §2 Related Work 第 3 段 — “They typically organize memory by task or environment and retrieve entries by relevance to the current task, which provides an implicit form of scoping.” 支持：现有经验累积型 agent 只提供隐式 scoping，这是论文指出的缺口。
- **[S7]** §4 Approach 第 1 段 — “Its persistent state comprises a Workflow Knowledge Graph and an Error–Fix Knowledge Graph.” 支持：SERG 的持久状态由两个知识图组成。
- **[S8]** §4.2 Stage Guard and Recovery 第 1 段 — “It combines mechanical checks against metadata and environment responses with an evidence-grounded LLM judgment; either can reject a step.” 支持：阶段守卫结合机械检查与证据支撑的 LLM 判断，任一方可拒绝步骤。
- **[S9]** §4.3 Two KG Updaters 第 1 段 — “Before reusing it, an LLM judge checks whether the current evidence supports the same diagnosis and action.” 支持：复用修复抽象前由 LLM 裁判检查当前证据是否支持同样的诊断和动作。
- **[S10]** §6.1 Ablation Study 第 2 段 — “The largest drop was 18.3 percentage points on OrgWorld-Ledger with Sonnet, from 59 to 37 solved instances out of 120.” 支持：禁用修复抽象的最大降幅为 OrgWorld-Ledger 上 Sonnet 的 18.3 个百分点。
- **[S11]** §6.1 Ablation Study 第 3 段 — “Workflow updates improved task success for both Luna and Sonnet on OrgWorld-Ledger and for Sonnet alone on AppWorld Test-Challenge.” 支持：工作流更新的收益依赖基准和骨干。
- **[S12]** §6.2 Error Analysis 第 1 段 — “SERG increases compliance from 0 to 12 instances for Luna and from 2 to 17 for Sonnet (Table 3), showing its benefit when organization-specific rules conflict with standard procedures.” 支持：冲突实例上的合规提升。
- **[S13]** §6.2 Error Analysis 第 2 段 — “Among instances with at least two scored executions, unchanged scores are the most common outcome, but improvements outnumber degradations.” 支持：修复轨迹中分数不变最常见，但改善多于退化。
- **[S14]** §6.2 Error Analysis 第 4 段 — “Policy-compliance errors show the largest net reduction for both backbones, with 20 fewer errors for Luna and 14 fewer for Sonnet.” 支持：政策合规错误净减少最多。
- **[S15]** §5.1 Experimental Setup 第 2 段 — “By default, SERG populates its two knowledge graphs by executing instances from the training split and then continuing on the development split of the same benchmark.” 支持：SERG 默认用训练集加开发集做 warm-up。
- **[S16]** §5.1 Experimental Setup 第 2 段 — “Within each configuration, every held-out instance runs independently from the same starting snapshot with fixed backbone parameters.” 支持：每个留出实例从同一初始快照独立运行。
- **[S17]** §5.2 Results 第 4 段 — “Both SERG configurations use fewer test tokens than the few-shot baseline in every OrgWorld setting, and SERG with the default warm-up also achieves higher accuracy.” 支持：在 OrgWorld 设定下 SERG 测试 token 少于 few-shot 基线。
- **[S18]** §5.2 Results 第 4 段 — “On SpreadsheetBench 2, SERG improves accuracy and uses approximately 14.5% more test tokens per instance with Luna and 10.2% more with Sonnet than the corresponding SWE-agent baseline.” 支持：在 SpreadsheetBench 2 上 SERG 测试 token 高于基线。
- **[S19]** §3.2 Dataset Overview 第 4 段 — “In OrgWorld-Ledger, 23 of the 120 test instances contain a local policy that overrides the documented workflow default.” 支持：OrgWorld-Ledger 的 120 个测试实例中有 23 个包含覆盖默认流程的本地政策。
- **[S20]** §3.2 Dataset Overview 第 4 段 — “In OrgWorld-AdOps, advertiser-specific rules change the expected output in nine of the ten test campaigns, affecting 9.9% of the scored cells (median 9% per campaign).” 支持：OrgWorld-AdOps 中 10 个测试活动有 9 个受广告主特定规则影响，影响 9.9% 的计分单元格。
- **[S21]** §4.1 Two Complementary Knowledge Graphs 第 2 段 — “At test time the agent retrieves warm-up summaries, while individual warm-up instances remain inaccessible.” 支持：测试时 agent 检索 warm-up 摘要，单个 warm-up 实例不可访问。
- **[S22]** §4.2 Stage Guard and Recovery 第 1 段 — “Acceptance is an operational decision, not a guarantee of final correctness.” 支持：阶段守卫的接受是操作性决定，不保证最终正确。
- **[S23]** §6.2 Error Analysis 第 2 段 — “Because SERG may ultimately deliver an earlier execution, these outcomes describe the repair trajectories rather than additional solved tasks relative to the baseline.” 支持：修复轨迹结果描述的是修复过程，不是相对基线的额外解决任务。
- **[S24]** Impact Statement — “A repair can also introduce errors when applied in a different context, even when it passes runtime checks.” 支持：论文自述局限：复用的修复可能在不同上下文引入错误，即使通过运行时检查。
- **[S25]** §3.1 Why Synthetic Organizations 第 1 段 — “Synthetic benchmarks also raise reasonable questions about realism (Liu et al., 2024), label correctness (Zhu et al., 2025), diversity (Long et al., 2024), and bias toward the generating model family (Xu et al., 2026; Panickssery et al., 2024); see also Reuel et al. (2024).” 支持：论文承认合成基准会引发真实性、标签正确性、多样性和模型家族偏倚的质疑。
- **[S26]** §5.1 Experimental Setup 第 4 段 — “Test-token counts sum input and output tokens, in millions across the test set for OrgWorld and in thousands per test instance for SpreadsheetBench 2.” 支持：测试 token 的统计口径。
- **[S27]** §5.1 Experimental Setup 第 4 段 — “A task instance is one benchmark input assigned to the agent. It can yield multiple executions during repair and multiple scored output cells.” 支持：任务实例的定义：一个基准输入，可产生多次执行和多个计分单元格。
- **[S28]** §6.1 Ablation Study 第 4 段 — “On OrgWorld-Ledger, additional development experience improved task success for both backbones even when either update function was disabled, showing that continual improvement remains possible in the partial system (Appendix A.1, Table 5).” 支持：即使禁用任一更新函数，额外开发经验仍能提升任务成功率。
- **[S29]** §6.1 Ablation Study 第 4 段 — “For Sonnet, full SERG with training-only warm-up still solved more held-out instances than the variant without repair abstraction after both training and development warm-up.” 支持：对 Sonnet，只用训练 warm-up 的完整 SERG 仍优于训练加开发 warm-up 后禁用修复抽象的变体。
- **[S30]** §5.2 Results 第 2 段 — “On AppWorld, SERG improves on the plain baseline on both test splits with both backbones (Table 1).” 支持：SERG 在 AppWorld 两个测试划分上都超过 plain 基线。
- **[S31]** §5.2 Results 第 2 段 — “Relative to the few-shot baseline, both backbones gain more on Test-Challenge than on Test-Normal, where Luna ties the baseline and Sonnet improves modestly.” 支持：相对 few-shot，两个骨干在 Test-Challenge 上收益更大，Test-Normal 上 Luna 持平、Sonnet 小幅改善。
- **[S32]** §5.2 Results 第 2 段 — “On SpreadsheetBench 2, adding SERG to SWE-agent improves both full-task and cell pass rates with both backbones.” 支持：在 SpreadsheetBench 2 上 SERG 提升两个骨干的全任务和单元格通过率。
- **[S33]** §5.2 Results 第 3 段 — “Adding development experience to the train-only warm-up improves five of six OrgWorld scores, with a tie for Gemma on OrgWorld-AdOps (Figure 4).” 支持：额外开发经验改善六个 OrgWorld 分数中的五个，Gemma 在 OrgWorld-AdOps 上持平。
- **[S34]** §5.2 Results 第 3 段 — “On AppWorld, the additional development experience improves Test-Challenge success for both backbones, while Test-Normal success holds steady for Luna and declines slightly for Sonnet.” 支持：额外开发经验在 AppWorld 上提升 Test-Challenge，Test-Normal 上 Luna 持平、Sonnet 略降。
- **[S35]** §5.2 Results 第 3 段 — “On SpreadsheetBench 2, both backbones solve more complete task instances, although Luna’s cell pass rate falls slightly.” 支持：额外开发经验在 SpreadsheetBench 2 上让两个骨干解决更多完整任务实例，但 Luna 的单元格通过率略降。
- **[S36]** §5.1 Experimental Setup 第 1 段 — “We use ReAct (Yao et al., 2023) as the base agent on OrgWorld-AdOps, OrgWorld-Ledger, and AppWorld, and SWE-agent (Yang et al., 2024) on SpreadsheetBench 2.” 支持：基础 agent 框架的选择。
- **[S37]** §5.1 Experimental Setup 第 1 段 — “Our SpreadsheetBench 2 evaluation covers 192 Financial Modeling and Template (template filling) instances.” 支持：SpreadsheetBench 2 评估覆盖 192 个实例。
- **[S38]** §5.1 Experimental Setup 第 3 段 — “On OrgWorld-AdOps, we compute the fraction of correct cells within each of the ten held-out campaigns, then take the unweighted mean of those ten accuracies.” 支持：OrgWorld-AdOps 单元格准确率是十个测试活动的非加权平均。
- **[S39]** §5.1 Experimental Setup 第 3 段 — “OrgWorld-Ledger reports the fraction of 120 held-out company–scenario pairs solved, and AppWorld reports the same metric on 168 instances per test split.” 支持：OrgWorld-Ledger 和 AppWorld 的成功率口径。
- **[S40]** §5.1 Experimental Setup 第 2 段 — “On OrgWorld-AdOps and OrgWorld-Ledger, we include all input–output pairs from the corresponding training split in each few-shot prompt to narrow the information gap between the baseline and SERG.” 支持：few-shot 基线在 OrgWorld 上包含训练集全部输入-输出对。
- **[S41]** §5.1 Experimental Setup 第 2 段 — “On AppWorld, the few-shot baseline uses the two demonstrations supplied by the benchmark.” 支持：AppWorld 上 few-shot 基线使用基准提供的两个演示。
- **[S42]** §5.1 Experimental Setup 第 2 段 — “Comparisons with the baselines (RQ1 and RQ2) measure the benefit of the full correction layer, including its accumulated graph knowledge.” 支持：与基线的对比衡量的是整个纠错层的收益，包含累积的图知识。
- **[S43]** §5.1 Experimental Setup 第 2 段 — “RQ3 compares default SERG with SERG (train-only) on the same test instances to measure the effect of additional development experience with the correction mechanisms held fixed.” 支持：RQ3 在相同测试实例上比较默认 SERG 与 train-only，衡量额外开发经验的效果。
- **[S44]** §5.1 Experimental Setup 第 2 段 — “Graph changes made during one test instance do not carry over to the next.” 支持：测试期间的图变化不跨实例传递。
- **[S45]** §5.1 Experimental Setup 第 2 段 — “On AppWorld, training and additional development warm-up use 57 instances each.” 支持：AppWorld 的训练和额外开发 warm-up 各用 57 个实例。
- **[S46]** §5.1 Experimental Setup 第 2 段 — “The corresponding SpreadsheetBench 2 splits contain 41 and 51 instances (Appendix A.4).” 支持：SpreadsheetBench 2 的训练和开发划分分别有 41 和 51 个实例。
- **[S47]** §5.1 Experimental Setup 第 3 段 — “SpreadsheetBench 2 reports full-task pass rate as its primary metric and cell pass rate for partial correctness.” 支持：SpreadsheetBench 2 的主指标是全任务通过率，单元格通过率衡量部分正确。
- **[S48]** §5.1 Experimental Setup 第 3 段 — “We compute differences in task success from pass counts before rounding.” 支持：任务成功率的差异在舍入前按通过计数计算。
- **[S49]** §5.2 Results 第 1 段 — “SERG outperforms both the plain and few-shot baselines for all three backbones on both OrgWorld benchmarks (Table 1).” 支持：SERG 在 OrgWorld 两个基准上对三个骨干都超过 plain 和 few-shot 基线。
- **[S50]** §5.2 Results 第 1 段 — “On each benchmark, SERG delivers its largest proportional gain over the few-shot baseline with Gemma, the backbone with the lowest baseline accuracy.” 支持：SERG 相对 few-shot 的最大比例增益出现在基线准确率最低的 Gemma 上。
- **[S51]** §6.1 Ablation Study 第 1 段 — “For Luna and Sonnet, we compare full SERG with two variants. Each disables one function throughout training warm-up, development warm-up, and testing.” 支持：消融只覆盖 Luna 和 Sonnet 两个骨干，每个变体在训练、开发和测试全程禁用一个功能。
- **[S52]** §6.1 Ablation Study 第 1 段 — “The repair-abstraction variant disables the offline step that summarizes validated repairs by error type. It retains failure logging, fix validation, and workflow updates.” 支持：修复抽象变体的设置：禁用离线总结步骤，保留失败日志、修复验证和工作流更新。
- **[S53]** §6.1 Ablation Study 第 1 段 — “The workflow-update variant disables promotion of learned steps and transitions to the Workflow KG and skips the linked exploration record in the Error–Fix KG. Offline repair abstraction remains active.” 支持：工作流更新变体的设置：禁用步骤和转移的提升，跳过链接探索记录，保留离线修复抽象。
- **[S54]** §6.1 Ablation Study 第 1 段 — “Both variants retain the stage guard and runtime repair.” 支持：两个消融变体都保留阶段守卫和运行时修复，因此没有单独消融这两个组件。
- **[S55]** §6.1 Ablation Study 第 2 段 — “Disabling repair abstraction lowered performance for both backbones on all four benchmarks (Table 2).” 支持：禁用修复抽象在两个骨干的四个基准上都降低性能。
- **[S56]** §6.1 Ablation Study 第 2 段 — “Because the stage guard and runtime repair remain active in both conditions, this comparison shows the additional benefit of reusable repair abstractions.” 支持：该对比显示可复用修复抽象的额外收益。
- **[S57]** §6.1 Ablation Study 第 3 段 — “Only Sonnet gained in cell pass rate on SpreadsheetBench 2, while on OrgWorld-AdOps Sonnet tied and Luna scored slightly lower with workflow updates enabled.” 支持：工作流更新在 SpreadsheetBench 2 上仅 Sonnet 提升单元格通过率，在 OrgWorld-AdOps 上 Sonnet 持平、Luna 略低。
- **[S58]** §6.2 Error Analysis 第 2 段 — “During repair, 8–10 instances per backbone transition from failure to strict success.” 支持：每个骨干有 8–10 个实例在修复中从失败转为严格通过。
- **[S59]** §6.2 Error Analysis 第 4 段 — “Mechanical errors also decline, while semantic errors show smaller or no net reductions (Figure 5).” 支持：机械错误也下降，语义错误减少较小或没有净减少。
- **[S60]** §4.1 Two Complementary Knowledge Graphs 第 1 段 — “The Workflow KG represents executable steps as nodes and transitions between them as edges, with policy rules linked to the steps they constrain (Figure 3).” 支持：工作流图的结构：步骤为节点、转移为边、政策规则链接到受约束的步骤。
- **[S61]** §4.1 Two Complementary Knowledge Graphs 第 1 段 — “The selected steps, transitions, and applicable policy rules define the active workflow subgraph.” 支持：选中的步骤、转移和适用政策规则定义活动工作流子图。
- **[S62]** §4.1 Two Complementary Knowledge Graphs 第 2 段 — “The Error–Fix KG starts empty. Each error-type node groups error instances. Each instance links directly to its fix, cause, and pipeline stage (Figure 3).” 支持：错误-修复图的结构：错误类型节点分组实例，实例链接修复、原因和流水线阶段。
- **[S63]** §4.3 Two KG Updaters 第 1 段 — “During warm-up, the error–fix updater attaches a validated repair to its failure record when SERG’s execution-time checks pass and the benchmark grader confirms that every applicable cell or check in that execution is correct.” 支持：warm-up 期间修复被挂到失败记录的条件：执行时检查通过且基准评分器确认正确。
- **[S64]** §4.3 Two KG Updaters 第 1 段 — “The offline abstractor distills each type’s linked records into a repair abstraction summarizing recurring causes, the stages where errors occurred, and the actions that succeeded in context.” 支持：离线抽象器把同类记录蒸馏成修复抽象。
- **[S65]** §4.3 Two KG Updaters 第 2 段 — “After an episode completes successfully under the execution checks and includes exploration, the updater can store a learned code step with its APIs and intent, add transitions from supporting reads, and link the learned step to a record of the exploration in the Error–Fix KG.” 支持：工作流更新器在成功且包含探索的 episode 后存储学到的步骤和转移。
- **[S66]** §4.3 Two KG Updaters 第 2 段 — “Later tasks can reuse the steps and repair abstractions accumulated during warm-up with the backbone parameters held fixed.” 支持：后续任务在骨干参数固定下复用 warm-up 累积的步骤和修复抽象。
- **[S67]** §4.2 Stage Guard and Recovery 第 1 段 — “The guard uses agent-accessible evidence, not held-out reference answers.” 支持：阶段守卫使用 agent 可访问的证据，不使用留出的参考答案。
- **[S68]** §4.2 Stage Guard and Recovery 第 1 段 — “Failures are recorded, and recovery identifies a suspected source in the current implementation, an earlier step, or the plan. This triggers bounded regeneration, backtracking, or replanning.” 支持：恢复机制定位可疑来源并触发有限重生成、回溯或重新规划。
- **[S69]** §4.2 Stage Guard and Recovery 第 2 段 — “For NovaBright Energy in OrgWorld-AdOps, the guard flagged missing required fields and then empty extractions. After two revisions, the report covered all eleven routed items.” 支持：案例：NovaBright Energy 上守卫标记缺失字段和空提取，两次修订后覆盖全部十一个路由项。
- **[S70]** §4.2 Stage Guard and Recovery 第 2 段 — “For Kindred Pet Care, the guard checked a recalled one-entry-per-item rule by counting packets instead of the items they contained. It rejected a correct extraction, and the subsequent repair assigned an item to the wrong row (Appendix B.3).” 支持：案例：Kindred Pet Care 上守卫误用召回规则，拒绝了正确提取，后续修复把条目分到错误行。
- **[S71]** §3.2 Dataset Overview 第 1 段 — “The benchmark contains 500 task instances across 10 synthetic companies, covering five accounting workflows: invoicing, payment linking, sales tax, multi-currency transactions, and financial reporting.” 支持：OrgWorld-Ledger 的规模：500 个任务实例、10 家公司、5 类会计工作流。
- **[S72]** §3.2 Dataset Overview 第 2 段 — “The benchmark contains 20 advertising campaigns from 20 synthetic advertisers, with 18,540 scored output cells.” 支持：OrgWorld-AdOps 的规模：20 个广告活动、18,540 个计分单元格。
- **[S73]** §3.2 Dataset Overview 第 2 段 — “Reports are scored cell by cell within a 0.1% relative tolerance.” 支持：OrgWorld-AdOps 的评分方式：逐单元格匹配，0.1% 相对容差。
- **[S74]** §3.2 Dataset Overview 第 3 段 — “Our experiments use 30 training, 30 development, and 120 test instances from OrgWorld-Ledger, covering two, two, and six companies, respectively (180 of the 500 generated instances).” 支持：OrgWorld-Ledger 的实验划分：30 训练、30 开发、120 测试，分别覆盖 2、2、6 家公司。
- **[S75]** §3.2 Dataset Overview 第 3 段 — “For OrgWorld-AdOps, we use five training, five development, and ten test campaigns, with 14,741 scored cells in the test set.” 支持：OrgWorld-AdOps 的实验划分：5 训练、5 开发、10 测试活动，测试集 14,741 个计分单元格。
- **[S76]** §3.2 Dataset Overview 第 3 段 — “Organizations are disjoint across the three splits in both benchmarks.” 支持：两个基准中组织在三个划分之间不重叠。
- **[S77]** §3.2 Dataset Overview 第 3 段 — “In OrgWorld-Ledger, scenarios are also disjoint, while all five workflow families appear in each split (Appendix A.4).” 支持：OrgWorld-Ledger 中场景也不重叠，五类工作流在每个划分中都出现。
- **[S78]** §3.3 Construction 第 2 段 — “We extend this construction by declaring, for each rule, whether it is standard practice or a local policy. These scope labels are available to the evaluator but not to the agent.” 支持：每条规则的作用域标签对评估者可见、对 agent 隐藏。
- **[S79]** §3.3 Construction 第 2 段 — “In OrgWorld-Ledger, policy signals are encoded at different levels of difficulty, ranging from explicit statements to omissions.” 支持：OrgWorld-Ledger 的政策信号以不同难度编码，从明确陈述到省略。
- **[S80]** §3.3 Construction 第 2 段 — “GPT-5.2 and Claude Opus 4.6 realize the documents from these specifications without access to tasks or reference answers.” 支持：OrgWorld-Ledger 文档由 LLM 从规格生成，生成时无法访问任务或参考答案。
- **[S81]** §3.4 Validity 第 1 段 — “Inputs and labels are derived from the same specification; for OrgWorld-AdOps, a traceability checker verifies the generated inputs against the expected report.” 支持：输入和标签来自同一规格；OrgWorld-AdOps 有可追溯性检查器验证输入与期望报表。
- **[S82]** §3.4 Validity 第 1 段 — “OrgWorld-AdOps inputs are produced by deterministic code; for OrgWorld-Ledger, whose documents are realized by LLMs, we evaluate backbones from three model families and report results for each (Table 1).” 支持：OrgWorld-AdOps 输入由确定性代码生成；OrgWorld-Ledger 文档由 LLM 实现，因此评估三个模型家族的骨干。
- **[S83]** §3.1 Why Synthetic Organizations 第 1 段 — “Synthetic organizations let us declare each rule’s scope before generating any data.” 支持：合成组织允许在生成任何数据之前声明每条规则的作用域。
- **[S84]** §3.1 Why Synthetic Organizations 第 1 段 — “Real organizational records show what was done, but not whether it was done because of a general convention or a local policy, and local policies are often undocumented or proprietary.” 支持：真实组织记录无法区分通用惯例和局部政策，且局部政策常无文档或属专有。
- **[S85]** §2 Related Work 第 1 段 — “The model editing literature has developed the notion of scope most explicitly: GRACE applies each stored edit only within a neighborhood of the edited input (Hartvigsen et al., 2023), and SERAC uses a learned scope classifier to decide whether a stored edit applies to a new input (Mitchell et al., 2022).” 支持：模型编辑文献发展了 scope 概念，论文将其扩展到程序性规则。
- **[S86]** §2 Related Work 第 1 段 — “We adopt this notion of scope and carry it from factual edits to procedural rules in agent workflows, adding a complementary source of evidence: the set of contexts in which a correction has been validated.” 支持：论文把 scope 从事实编辑带到程序性规则，并补充上下文验证集合作为证据。
- **[S87]** §2 Related Work 第 3 段 — “SERG builds on this design by recording each failure and validated repair together with the context in which it occurred, so that corrections validated across contexts can be distinguished from those validated in only one.” 支持：SERG 记录失败和验证过的修复及其上下文，以区分跨上下文验证和单上下文验证的修复。
- **[S88]** §2 Related Work 第 3 段 — “This contextual attribution is complementary to these memory designs: it preserves evidence about where a lesson has worked, regardless of the form in which that lesson is stored.” 支持：上下文归因与现有记忆设计互补。
- **[S89]** §2 Related Work 第 4 段 — “Our verification component draws on these findings, combining mechanical checks with an evidence-grounded judge without requiring reference answers, and retains validated repairs so that a fix verified in one episode can be reused in later episodes when the current evidence supports reuse.” 支持：验证组件结合机械检查和证据支撑的裁判，不需要参考答案，并保留验证过的修复供后续复用。
- **[S90]** §2 Related Work 第 5 段 — “OrgWorld adds a complementary axis of variation: it holds the workflow fixed and varies the organization executing it.” 支持：OrgWorld 的补充变化轴：固定工作流，变化执行它的组织。
- **[S91]** §1 Introduction 第 3 段 — “Existing agent benchmarks have advanced evaluation across many tasks and domains, typically with a single policy per domain (e.g., the retail and airline domains of $\tau$ -bench).” 支持：现有 agent 基准通常每个领域只有一套政策。
- **[S92]** §1 Introduction 第 3 段 — “They are designed primarily to measure breadth across tasks, and less often capture a single workflow executed repeatedly by organizations with different rules.” 支持：现有基准主要衡量跨任务广度，较少捕捉同一工作流被不同规则组织反复执行的设定。
- **[S93]** §1 Introduction 第 4 段 — “We evaluate SERG with three LLM backbones (Gemma 4 26B A4B, GPT-5.6 Luna, and Claude Sonnet 5).” 支持：评估使用三个 LLM 骨干。
- **[S94]** §1 Introduction 第 4 段 — “SERG outperforms plain and few-shot agents with every backbone, improving over the stronger baseline by 4.2–11.7 percentage points on OrgWorld-Ledger and 5.7–15.0 points on OrgWorld-AdOps.” 支持：SERG 在 OrgWorld-Ledger 上超过较强基线 4.2–11.7 个百分点，在 OrgWorld-AdOps 上超过 5.7–15.0 个百分点。
- **[S95]** §1 Introduction 第 4 段 — “With both evaluated backbones, SERG also improves AppWorld (Trivedi et al., 2024) Test-Challenge success by 12.5–23.8 points over few-shot agents and SpreadsheetBench 2 (Zhu et al., 2026) full-task pass rate by 5.0 points.” 支持：SERG 在 AppWorld Test-Challenge 上相对 few-shot 提升 12.5–23.8 个百分点，在 SpreadsheetBench 2 上全任务通过率提升 5.0 个百分点。
- **[S96]** §1 Introduction 第 6 段 — “We define scoped procedural learning, in which an agent must learn from its own failures both a correction and the set of contexts in which it applies.” 支持：论文定义 scoped procedural learning：agent 必须从自身失败中同时学习修复及其适用上下文集合。
- **[S97]** §1 Introduction 第 6 段 — “We propose SERG, a training-free correction layer that retains the context of each validated repair and assesses its applicability before reuse.” 支持：SERG 是不需训练的纠错层，保留每条验证过的修复的上下文，并在复用前评估适用性。
- **[S98]** §1 Introduction 第 6 段 — “We introduce OrgWorld, two enterprise workflow benchmarks in which the scope of every rule is known by construction.” 支持：OrgWorld 的两个企业工作流基准中每条规则的作用域由构造已知。
- **[S99]** §1 Introduction 第 6 段 — “We show that SERG improves three backbones on OrgWorld and two backbones on AppWorld and SpreadsheetBench 2, and that additional development experience improves five of the six OrgWorld scores (§5).” 支持：SERG 在 OrgWorld 上改善三个骨干，在 AppWorld 和 SpreadsheetBench 2 上改善两个骨干；额外开发经验改善六个 OrgWorld 分数中的五个。
- **[S100]** §7 Conclusion 第 1 段 — “Together, these results show that context-aware correction reuse enables continual agent improvement while preserving policy-specific behavior.” 支持：论文结论：上下文感知的修复复用能在保持政策特定行为的同时实现持续改进。

**论文自述局限**

- 论文在 Impact Statement 中自述：复用的修复在应用到不同上下文时可能引入错误，即使它通过了运行时检查；金融等高风险操作需要授权、独立检查和人工监督。
- 论文在 §3.1 自述：合成基准会引发关于真实性、标签正确性、多样性和对生成模型家族偏倚的合理质疑，并称在 §3.4 报告了相应证据。
- 论文在 §4.2 自述：阶段守卫的接受是操作性决定，不保证最终正确。
- 论文在 §6.2 自述：修复轨迹的结果描述的是修复过程，而不是相对基线的额外解决任务。
- 论文在 §5.1 和附录 A.2 自述：测试 token 不含 warm-up 成本，评估总成本时应计入构建和使用系统的成本。

**建议后续验证**

- 在规则完全无文档或文档严重缺失的组织上验证 SERG 的适用性，因为论文的 OrgWorld 中每条规则的作用域由构造已知，且政策信号以不同难度编码但仍有规格。
- 单独消融阶段守卫和运行时修复，量化这两个组件各自的贡献，因为现有消融变体都保留了它们。
- 在 Gemma 骨干上重复消融实验，检验修复抽象和工作流更新的结论是否跨骨干成立。
- 量化 warm-up 成本与测试收益的完整权衡，包括训练和开发 warm-up 的 token 成本，因为论文只说明应计入总成本而未给出完整对比。
- 在真实企业数据上验证，因为 OrgWorld 是合成基准，论文自述存在真实性和模型家族偏倚的质疑。
- 验证修复被误用到不同上下文时的错误率，并评估人工监督或授权机制能否降低该风险，因为论文在 Impact Statement 中承认该风险但未量化。
- 在规则频繁变化（而非静态）的组织上验证，因为论文的设定是规则跨组织不同，但材料没有报告规则随时间变化的实验。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
