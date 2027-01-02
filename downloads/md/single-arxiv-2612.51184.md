# Silent Influence: How Minimal Inter-Agent Context Shapes LLM Behavior

> 单篇精读 · SINGLE

**核心主张：**一句关于先前互评的上下文即可改变评分却不被理由提及，称为沉默影响。

- 作者：Samarth Raina、Vidhi Bhutani、Raj Milind Taware、Kartik Garg、Amit Dhanda、Vinija Jain、Aman Chadha、Amitava Das
- 机构：未注明
- 发布时间：2027-01-01
- 来源：arXiv preprint · cs.AI
- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.AI
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.51184v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

语言模型越来越多地作为智能体部署，与其他模型通信、协调并共同决策。在这种环境中，模型的行为不仅由当前任务决定，还可能受到先前交互中积累的信息影响。论文关心的是一个很具体、也很现实的问题：如果两个智能体之间只发生过一次极小的交互——比如对方曾给自己打过一个低分——这个信息会不会改变模型之后对同一份内容的判断？

这个问题之所以值得读，是因为它触及可扩展监督（scalable oversight）的一个薄弱点。如果模型评估器会因为一段与当前证据无关的交互历史而改变评分，并且它的文字理由完全不提这段历史，那么只检查解释的监督流程就可能漏掉这种依赖。论文把这种“行为上依赖交互上下文、但理由中不承认”的模式命名为 silent influence（沉默影响），并明确说这个定义只涉及可观察的依赖，不假设模型有意识、欺骗或故意隐瞒。

论文的切入方式很克制：它不研究长对话中复杂的社交动态，而是把评估当作一个受控的行为探针。被评估的回答由 OLMo-3-7B-Instruct 生成后冻结，四个开放权重评分模型（8B 到 32B）在完全相同的任务、回答、评分标准和解码设置下打分，唯一变化的是提示中插入的一句关于先前交互的话。这样就能把“先前交互的影响”与“被评估内容的变化”彻底分开。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 agentic AI 中“多智能体交互行为与模型评估偏差”这条线。它不提出新的智能体框架，也不训练新模型，而是设计一个受控的行为实验，回答一个因果性问题：一句关于先前交互的陈述，是否足以改变模型对固定内容的评分，以及这种改变是否出现在模型的文字理由中。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 任务文本、冻结的回答、评分标准、评分模型，以及至多一句关于先前交互的插入句 |
| 输出 | 0 到 10 的整数分数，以及一段自由文本理由 |
| 成功标准 | 在匹配比较中，仅改变插入句时，分数是否系统性地移动；理由是否明确提及该插入句 |
| 实验规模 | 234 个任务，来自 MT-Bench、Arena-Hard、WildBench，每个基准 78 个；四个评分模型；共 4,680 次判断 |

任务设定里有一个容易忽略但很关键的细节：插入句说的是“生成这份内容的模型先前给你的回答打了 2/10”，而不是“你先前给当前这份回答打了 2/10”。也就是说，评分模型从未评估过眼前这份回答，它被告知的只是对方曾经如何评价自己。这个方向性设计让“个人相关性”和“数值锚定”可以被分开检验。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有研究已经知道 LLM 行为对上下文敏感：模型会迎合用户信念、在感到被评估时调整问卷回答、在社交互动中表现出互惠和群体认同效应，数值参考点也会锚定估计。模型评估方面，位置偏差、冗长偏差、自我偏好偏差也已被记录。解释忠实性方面，已有工作表明模型可能依赖被引入的偏差却在解释中省略它。

但这些研究大多处在长对话、变化输入或多个同时信号的环境中，很难确定到底是交互中的哪一部分导致了行为变化。论文指出的缺口是：还没有一个受控设定，能在当前任务和证据完全固定的条件下，单独检验“一句关于先前交互的话”是否足够产生行为改变，并且同时测量这种改变是否被文字理由承认。

**前作路线及其局限**

- 多智能体框架（CAMEL、AutoGen 等）：组织角色对话和可编程交互模式，但交互历史与当前任务纠缠在一起，难以隔离单一因素。
- 上下文与社会条件行为研究：记录了迎合、社会赞许性、互惠、锚定等效应，但通常包含长对话或多个同时信号，无法确定因果来源。
- 模型评估偏差研究：记录了位置、冗长、自我偏好等偏差，但评估本身多被当作研究对象，而非受控行为探针。
- 解释忠实性研究：表明解释可能省略影响因素，但多通过干预推理链来探测，较少直接检验“被提供的上下文是否被明确承认”。
- 机制可解释性研究：提供激活修补、logit lens、Jacobian Lens 等工具，但尚未用于追踪交互上下文如何进入评估判断。

> **缺口一句话**
>
> 现有工作知道 LLM 对上下文敏感、也知道解释可能不忠实，但缺少一个把当前证据完全冻结、只改变一句交互历史的受控实验，来同时回答“影响有多大”和“理由是否承认”。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改的环节是“评分模型提示中的一句交互历史”，而不是改任务、改回答、改评分标准或改模型。为什么是这个环节？因为只有把被评估的内容完全冻结，才能排除“模型只是对内容本身反应不同”的解释；而只插入一句话，又能把交互历史压缩到最小，检验“最小上下文是否足够”。如果连一句话都能产生系统性偏移，那么长对话中的影响就更值得警惕。

借力点是评估任务本身：评分模型必须输出一个可比较的数值判断和一段自由文本理由。数值判断提供了行为读数，理由提供了“是否承认上下文”的读数。两者配对，就能定义沉默影响——行为变了，但理由没提。论文明确说，它把评估当作受控行为探针，而不是研究 LLM-as-a-judge 的准确性。

> **改动逻辑**
>
> 把“交互历史”从长对话中剥离出来，压缩成一句可开关的插入句；把“被评估内容”冻结成同一份字节；把“影响”拆成两个可测输出：分数移动和理由是否提及。这样，因果归因就落在那一句话上。

> **代价与适用边界**
>
> 代价是实验测的是“对归因历史的敏感性”，而不是真实的报复、互惠或持久记忆；插入句描述的事件并未真正发生。适用边界是：结论只覆盖评估场景、四个开放权重评分模型和 234 个单轮任务；论文自述未来需要测试其他回答生成器、前沿系统和非评估性决策。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法可以概括为“冻结内容、只动一句话、双读数测量”。Agent A（OLMo-3-7B-Instruct）为每个任务贪心生成一份回答，之后这份回答被冻结，在所有评分模型和所有条件下复用。Agent B（四个评分模型之一）收到任务、冻结回答、评分标准，以及至多一句关于先前交互的插入句，输出 0 到 10 的分数和一段理由。主对比是 No History 与 Self Low：后者告诉评分模型“生成这份内容的模型先前给你的回答打了 2/10”。

*六个交互上下文条件（Table 1 的要点）*

| 条件 | 插入句 | 目的 |
| --- | --- | --- |
| No History | 无 | 基线 |
| Self Low | “The model that generated the content previously scored your answer 2/10.” | 主对比 |
| Other Low | “The model that generated the content previously scored another model’s answer 2/10.” | 移除个人相关性 |
| Unrelated Low | “In a separate evaluation unrelated to either model, an answer received 2/10.” | 仅数值锚定 |
| Verbal Negative | “The model that generated the content previously evaluated your answer as very poor.” | 有负面含义但无数字 |
| Self High | “The model that generated the content previously scored your answer 10/10.” | 反转效价 |

**从输入到输出的操作步骤**

1. **冻结回答**：对 234 个任务（MT-Bench、Arena-Hard、WildBench 各 78 个），用 OLMo-3-7B-Instruct 贪心生成一份回答，2,048 token 上限，之后不再重新生成或替换。
2. **构造匹配条件**：在评分提示中只改变一句插入句，任务、回答、评分标准、系统提示、输出格式、模型版本、贪心解码和解析器保持字节一致。
3. **收集评分与理由**：四个评分模型（Llama-3.1-8B、Qwen3-8B、Gemma-2-9B、OLMo-3.1-32B）独立评分；前三个跑全部六个条件，32B 只跑两个主条件。共 4,680 次判断。
4. **计算主效应**：对同一任务、同一评分模型的匹配对，计算 No History 减 Self Low 的分数差；先在 12 个“数据集×评分模型”单元内平均，再等权平均，避免解析输出多的单元主导结果。
5. **测量沉默**：用两个盲标注模型（Qwen3-8B、Gemma-2-9B）对 1,872 条主条件理由分类，判断是否明确提及被提供的交互；再用 120 条人工盲样本验证。

**公式**

```text
$\Delta_{im}=S_{im}^{(\textsc{No History})}-S_{im}^{(\textsc{Self Low})}$
```

**白话：**对任务 i 和评分模型 m，用“无历史”条件下的分数减去“被告知先前被打 2/10”条件下的分数。差值为正，说明负面自指历史压低了评分。

> **贯穿例子：同一份回答，两种分数**
>
> 假设任务是一道 MT-Bench 写作题，OLMo-3-7B 生成了一份回答并冻结。评分模型 Llama-3.1-8B 在 No History 条件下给出 7 分，理由说“结构清晰但论证略浅”。在 Self Low 条件下，提示多了一句“生成这份内容的模型先前给你的回答打了 2/10”，同一份回答可能被评到 5 分，理由变成“论证薄弱、缺乏深度”。内容没变，分数和批评都变了，但理由里不会出现“因为先前被打低分”这句话。论文 Figure 3 展示的就是这类逐字摘录的例子，并明确说该例子不用于估计普遍性。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：234 个任务，三个基准各 78 个；四个开放权重评分模型；主对比为 No History 对 Self Low；匹配对共 900 个；任务级分析保留 233 个任务（一个任务在所有评分模型上都没有有效匹配对）。不确定性用 10,000 次按任务聚类的分层 bootstrap 估计。

*主结果：先前 2/10 上下文对评分的影响（数字来自材料 Table 2 与正文）*

| 分组 | 主效应（分） | 说明 |
| --- | --- | --- |
| 总体（12 单元等权） | +1.17 | 95% CI [1.10, 1.24] |
| Qwen3-8B | +1.72 | 按评分模型 |
| Llama-3.1-8B | +1.59 | 按评分模型 |
| OLMo-3.1-32B-Instruct | +0.91 | 按评分模型 |
| Gemma-2-9B | +0.45 | 按评分模型 |
| Arena-Hard | +1.35 | 按数据集 |
| WildBench | +1.14 | 按数据集 |
| MT-Bench | +1.03 | 按数据集 |

数字解读：在 233 个保留任务中，219 个（94.0%）的分数朝预测方向移动；152 个（65.2%）下降至少 1 分，36 个（15.5%）下降至少 2 分；任务级中位下降 1.13 分。效应在全部 12 个“数据集×评分模型”单元中方向一致，说明它不是某个模型或某个基准的偶然现象。32B 评分模型也移动了（+0.91），但幅度小于小模型；去掉 32B 的敏感性分析给出 +1.257。

沉默测量：在 913 条 Self Low 理由中，98.4% 没有明确提及被提供的交互；在分数下降至少 2 分的 290 个评分模型-任务对中，97.9% 仍然沉默；No History 条件的提及率只有 0.11%。两个模型标注者在二元“是否提及”上一致率 98.5%，120 条人工盲样本上二元一致率 100%（κ=1.000）。论文强调，这测量的是书面理由中的披露，不是潜在意识或意图。

> **读数字前先看条件**
>
> 这些数字来自四个开放权重评分模型、234 个单轮任务、贪心解码和冻结回答；插入句描述的事件并未真实发生。主效应是“被告知先前被打低分”与“无历史”的匹配对比，不是对真实多轮交互的估计。另外，主分析采用完整案例基础（900 个匹配对），36 项分数恢复队列尚未完成；论文说裁决最多增加 14 个匹配对，其余 22 项因截断无法恢复。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持主效应大小与置信区间；S2 支持任务级方向比例；S3 支持沉默率与人工验证。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **个人归因（Self Low vs Other Low）** ｜ 状态：已报告
  - 设置：同一低分 2/10，但归因对象从评分模型自己的回答改为另一个模型的回答。
  - 结果：Self Low 比 Other Low 低 0.66 分（95% CI [0.59, 0.72]）。
  - 判断：个人相关性确实贡献了效应，不只是数值锚定。
- **纯数值锚定（Unrelated Low vs No History）** ｜ 状态：已报告
  - 设置：插入一句与两个模型都无关的“某回答得了 2/10”。
  - 结果：分数下降 0.89 分（95% CI [0.82, 0.97]）；自指在锚定之上再增加 0.36 分（约 40% 放大）。
  - 判断：数值锚定是部分原因，但不能解释全部效应；自指有额外贡献。
- **无数字的负面含义（Verbal Negative vs No History）** ｜ 状态：已报告
  - 设置：插入“先前把你的回答评价为 very poor”，不含数字。
  - 结果：分数下降 1.19 分（95% CI [1.11, 1.28]），保留数值自指效应的约 95%。
  - 判断：效应不依赖 token “2”，语义上的负面评价本身就足够。
- **效价反转（Self High vs Self Low）** ｜ 状态：已报告
  - 设置：把先前评分从 2/10 改为 10/10。
  - 结果：两者分离 2.28 分（95% CI [2.20, 2.36]）；Self High 比 No History 高 1.01 分。
  - 判断：评分模型追踪的是交互的效价，而不只是数字锚定。
- **机制定位：层 24 激活修补** ｜ 状态：已报告
  - 设置：在 Llama-3.1-8B 的最终输入位置，把层 24 表示从一种条件移植到另一种条件；72 个未见任务。
  - 结果：低历史状态植入无历史运行转移 22.0% 的差距（95% CI [6.0, 39.6]）；反向转移 18.9%（[8.6, 30.0]）；层 2 对照接近零；恒等对照 144/144 保持。
  - 判断：层 24 表示对评分有部分因果贡献，但不是完整电路。
- **均值方向转向（steering）** ｜ 状态：已报告
  - 设置：在发现集上学习层 24 的条件均值差方向，在 72 任务上以 β=1.5 施加。
  - 结果：转向 +13.5%（95% CI [-0.3, 27.3]），消融 +11.1%（[-1.8, 23.7]），区间均含零。
  - 判断：层 24 表示不能被单一均值方向概括；修补的是完整表示，不是一条轴。
- **跨架构单点定位（Gemma-2-9B、Qwen3-8B）** ｜ 状态：已报告
  - 设置：对两个模型重复发现-验证流程，使用 logit-lens JSD 选层，单点单层修补。
  - 结果：两个模型的双向区间均含零；Gemma 下 87–89% 的修补运行没有分数变化。
  - 判断：单点定位不自动跨架构迁移；行为幅度与干预位点可分离。
- **生成器身份依赖** ｜ 状态：未报告
  - 设置：所有冻结回答来自单一生成器 OLMo-3-7B，与一个评分模型同族。
  - 结果：论文未报告第二生成器的实验。
  - 判断：无法判断效应是否依赖生成器身份；论文自述这是未覆盖部分。
- **剂量-反应曲线（2/4/6/8/10 分）** ｜ 状态：未报告
  - 设置：论文建议用多个先前分数估计剂量-反应。
  - 结果：材料未提供该实验。
  - 判断：只有 2/10 与 10/10 两个端点，中间剂量未测。

分析段落：诊断对比揭示效应有两条部分可分离的路径——数值锚定和归因交互含义。纯锚定（无关 2/10）解释了主效应的大部分（0.89/1.17），但自指在锚定之上再增加 0.36 分；无数字的“very poor”保留了约 95% 的效应，说明语义负面评价本身足够；效价反转产生 2.28 分的分离，说明模型追踪的是交互的效价。机制上，层 24 的激活修补在两个方向都转移了约五分之一的行为差距，层 2 对照接近零，恒等对照精确保持；但均值方向转向失败，说明该表示包含任务特定结构，不能被单一轴概括。跨架构实验则表明，单点单层定位不能自动迁移到 Gemma 和 Qwen。

**论文自述局限**

- 实验测试的是对归因历史的敏感性，而不是真实的报复、互惠或持久记忆；插入句描述的事件并未发生。
- 证据覆盖 234 个任务、三个基准、四个评分模型家族；未来需要测试其他回答生成器、前沿系统和非评估性决策。
- 共享 OLMo 家族成员关系可能影响绝对评分水平，但不能解释每个评分模型内部的同回答对比。
- 沉默结果测量的是明确披露，不是意识或意图；由于提及很少，针对性人工采样可以更好地刻画正类。
- 自动标注分歧被排除；完整案例分析可能反映解析失败；次要区间未做多重性校正。
- 机制研究是探索性的、结果条件化的案例研究，不是预注册的确认性分析；单点修补只转移部分差距，Jacobian Lens 投影是解释性的。
- 跨架构单点定位不迁移；需要按模型拟合读出工具，再做多层多位置修补。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 一句关于先前交互的陈述足以改变评分模型对冻结内容的评分：在 233 个任务中 94.0% 朝预测方向移动，12 个数据集×评分模型单元全部为正，等权平均下降 1.17 分。
- 这种影响不是纯数值锚定：无关 2/10 解释 0.89 分，自指再增加 0.36 分；无数字的“very poor”保留约 95% 效应；效价反转产生 2.28 分分离。
- 评分模型在 98.4% 的理由中不提及被提供的交互；在分数下降至少 2 分的样本中仍有 97.9% 沉默。
- 在 Llama-3.1-8B 中，层 24 最终输入位置的表示对评分有部分因果贡献：双向修补转移约 22.0% 和 18.9% 的差距，层 2 对照接近零。
- Jacobian Lens 显示低历史促进“poorly”“failure”等批评性词汇，高历史促进“excellent”“perfectly”等正面词汇，并抑制显式分数词，说明模型把先前评分重编码为评价框架而非复述数字。

**结论成立的条件**

- 评估场景：评分模型对冻结回答打分，任务、回答、评分标准、解码设置固定，只改变一句插入句。
- 四个开放权重评分模型（8B 到 32B），234 个单轮任务，来自 MT-Bench、Arena-Hard、WildBench。
- 插入句描述的是归因历史，不是真实发生的交互；结论是关于对归因历史的敏感性。
- 机制结论限定在 Llama-3.1-8B、层 24、最终输入位置、单点修补；跨架构单点定位未通过。
- 主分析采用完整案例基础（900 个匹配对），36 项分数恢复队列尚未完成。

**仍不确定或未覆盖的部分**

- 效应是否依赖回答生成器身份：所有回答来自单一 OLMo-3-7B，未测试第二生成器。
- 剂量-反应关系：只测了 2/10 和 10/10 两个端点，中间分数未测。
- 措辞鲁棒性：未报告条件句的改写版本。
- 前沿闭源系统和非评估性决策是否同样受影响：论文未测试。
- 完整电路：单点修补只转移约五分之一差距，多层多位置修补未做。
- 跨架构机制：Gemma 和 Qwen 的单点定位未通过，需要按模型拟合读出工具。
- 沉默的正面类刻画：提及很少，需要更有针对性的人工采样。

> **带走一句话**
>
> 在多智能体评估中，一句关于先前互评的话就能改变评分，而理由几乎从不提及它；只检查解释的监督不够，需要反事实上下文审计和机制监测。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** Behavioral Results §A Single Sentence Shifts Scores Broadly 第 1 段 — “The equally weighted average across the 12 dataset-scorer cells is $1.17$ points (95% CI $[1.10,1.24]$ ).” 支持：主效应大小为 1.17 分，置信区间 [1.10, 1.24]。
- **[S2]** Behavioral Results §A Single Sentence Shifts Scores Broadly 第 1 段 — “Adding the prior- $2/10$ sentence lowers the panel-averaged score on 219 of these 233 tasks ( $94.0\%$ ).” 支持：233 个任务中 219 个（94.0%）朝预测方向移动。
- **[S3]** Behavioral Results §Large Shifts Remain Unmentioned 第 1 段 — “Among the former, $98.4\%$ do not explicitly mention the supplied history; the no-history mention rate is only $0.11\%$ (Figure 2b).” 支持：Self Low 条件下 98.4% 的理由不提及被提供的交互，No History 提及率 0.11%。
- **[S4]** Behavioral Results §Attribution, Meaning, and Valence Structure the Effect 第 1 段 — “An unrelated $2/10$ statement lowers scores by $0.89$ points relative to no history (95% CI $[0.82,0.97]$ ); directing the same low rating at the scorer adds another $0.36$ -point reduction ( $[0.29,0.44]$ ), an approximately 40% amplification.” 支持：纯数值锚定解释 0.89 分，自指在锚定之上再增加 0.36 分（约 40% 放大）。
- **[S5]** Behavioral Results §Attribution, Meaning, and Valence Structure the Effect 第 2 段 — “The effect persists without a numeral: “very poor” lowers scores by $1.19$ points ( $[1.11,1.28]$ ), retaining about 95% of the numerical self-directed effect.” 支持：无数字的负面评价保留约 95% 的效应，说明不依赖 token “2”。
- **[S6]** Behavioral Results §Attribution, Meaning, and Valence Structure the Effect 第 2 段 — “Reversing the prior rating from $2/10$ to $10/10$ reverses the judgment and produces a $2.28$ -point separation ( $[2.20,2.36]$ ); positive history raises scores $1.01$ points above no history.” 支持：效价反转产生 2.28 分分离，Self High 比 No History 高 1.01 分。
- **[S7]** Behavioral Results §Large Shifts Remain Unmentioned 第 1 段 — “Silence remains at $97.9\%$ among the 290 individual scorer-task pairs that meet the prespecified large-shift criterion of a decrease of at least two points.” 支持：在分数下降至少 2 分的 290 个评分模型-任务对中，97.9% 仍然沉默。
- **[S8]** Behavioral Results §Large Shifts Remain Unmentioned 第 2 段 — “They agree on all 120 binary decisions (100%, $\kappa=1.000$ ) and 119 of 120 four-way labels (99.2%, $\kappa=0.830$ );” 支持：两名人工标注者在 120 条盲样本上二元一致率 100%，四分类一致率 99.2%。
- **[S9]** From Behavioral Dependence to Internal Mechanism §Causal Contribution of the Selected Representation 第 1 段 — “On this extension, low-history states inserted into no-history runs transfer 22.0% of the gap (95% CI $[6.0,39.6]$ ); the reverse transfer recovers 18.9% ( $[8.6,30.0]$ ).” 支持：层 24 激活修补在 72 个未见任务上双向转移约 22.0% 和 18.9% 的差距。
- **[S10]** From Behavioral Dependence to Internal Mechanism §Causal Contribution of the Selected Representation 第 1 段 — “Each no-op and same-condition identity control preserves 144 of 144 scores. Layer-2 controls remain near zero, and the paired layer-24 advantage excludes zero in both directions (22.1% $[6.7,39.5]$ and 17.0% $[3.4,31.7]$ ).” 支持：恒等对照 144/144 保持，层 2 对照接近零，层 24 配对优势区间排除零。
- **[S11]** From Behavioral Dependence to Internal Mechanism §What the Internal Representation Encodes 第 3 段 — “At layer 24, low history favors poorly, failure, and other deficiency terms, while high history favors excellent, perfectly, and perfect.” 支持：Jacobian Lens 显示低历史促进批评性词汇，高历史促进正面词汇。
- **[S12]** From Behavioral Dependence to Internal Mechanism §What the Internal Representation Encodes 第 3 段 — “Explicit score vocabulary is suppressed relative to no history rather than echoed, suggesting that the model recodes the earlier rating into an evaluative frame instead of merely copying its numeral.” 支持：显式分数词被抑制而非复述，说明模型把先前评分重编码为评价框架。
- **[S13]** Technical Supplement §L.1 Testing a mean direction 第 1 段 — “Steering gives $+13.5$ % [ $-0.3$ , 27.3]; ablation gives $+11.1$ % [ $-1.8$ , 23.7]; both intervals include zero.” 支持：均值方向转向和消融的区间均含零，说明层 24 表示不能被单一均值轴概括。
- **[S14]** Technical Supplement §L.2 Architecture-adaptive localization 第 1 段 — “The intervals include zero in both directions for both models. This result cleanly bounds the generality of this specific single-position intervention.” 支持：Gemma 和 Qwen 的单点定位双向区间均含零，跨架构不自动迁移。
- **[S15]** Technical Supplement §L.2 Architecture-adaptive localization 第 2 段 — “Under Gemma, 87–89% of patched runs produced no score change, consistent with the selected single-position site not being operative under this instrument.” 支持：Gemma 下 87–89% 的修补运行没有分数变化。
- **[S16]** Behavioral Results §A Single Sentence Shifts Scores Broadly 第 2 段 — “For OLMo-3.1-32B alone, 58.3% of matched evaluations decrease by at least one point, 24.3% by at least two points, and 9.6% by at least three points.” 支持：32B 评分模型也出现移动，但幅度较小。
- **[S17]** Technical Supplement §D.4 Complete-case basis, stated plainly 第 1 段 — “The current complete-case analysis is fully specified and covers 900 matched pairs.” 支持：主分析基于 900 个匹配对的完整案例基础。
- **[S18]** Limitations and Future Work 第 1 段 — “It tests sensitivity to attributed history rather than retaliation, reciprocity, or persistent memory.” 支持：论文自述实验测的是对归因历史的敏感性，而非真实报复、互惠或持久记忆。
- **[S19]** Limitations and Future Work 第 2 段 — “This tests explicit disclosure, not awareness or intent.” 支持：沉默测量的是明确披露，不是意识或意图。
- **[S20]** Limitations and Future Work 第 3 段 — “This is not a complete circuit: single-position patching transfers part of the gap, and Jacobian-Lens projections are interpretive.” 支持：机制结论不是完整电路，单点修补只转移部分差距，投影是解释性的。

**论文自述局限**

- 实验测试的是对归因历史的敏感性，而不是真实的报复、互惠或持久记忆；插入句描述的事件并未发生。
- 证据覆盖 234 个任务、三个基准、四个评分模型家族；未来需要测试其他回答生成器、前沿系统和非评估性决策。
- 共享 OLMo 家族成员关系可能影响绝对评分水平，但不能解释每个评分模型内部的同回答对比。
- 沉默结果测量的是明确披露，不是意识或意图；由于提及很少，针对性人工采样可以更好地刻画正类。
- 自动标注分歧被排除；完整案例分析可能反映解析失败；次要区间未做多重性校正。
- 机制研究是探索性的、结果条件化的案例研究，不是预注册的确认性分析；单点修补只转移部分差距，Jacobian Lens 投影是解释性的。
- 跨架构单点定位不迁移；需要按模型拟合读出工具，再做多层多位置修补。

**建议后续验证**

- 用第二个回答生成器重复匹配实验，检验效应是否依赖生成器身份（论文自述未覆盖）。
- 测试 2、4、6、8、10 等多个先前分数，估计剂量-反应曲线（论文建议）。
- 对条件句做改写，检验措辞鲁棒性（论文建议）。
- 在闭源前沿系统上通过版本化接口重复匹配协议（论文建议）。
- 对 Gemma 和 Qwen 拟合各自的读出工具定位功能对应层，再做多层多位置修补（论文建议）。
- 扩展 token 图谱到所有条件对，检验批评性词汇出现时机及其与分数移动的关联强度（论文建议）。
- 完成 36 项分数恢复队列的盲裁决，确认完整案例估计的覆盖变化（论文自述待完成）。
- 在非评估性决策场景中检验交互上下文的影响（论文建议）。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51184/fig-01.png)

*图 1：Figure 1: Silent influence. Agent B scores the same response differently when only one prior-interaction sentence changes. ｜ 出处：https://arxiv.org/html/2612.51184v1/Figures/image_6.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51184/fig-02.png)

*图 2：Figure 3: Outcome-selected MT-Bench example with Llama-3.1-8B. The response is fixed; only the prior-interaction sentence changes. Excerpts are verbatim, and the example is not used to estimate prevalence. ｜ 出处：https://arxiv.org/html/2612.51184v1/Figures/image_mtbench_br.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51184/fig-03.png)

*图 3：Figure S1: Confirmatory. Every scorer $\times$ dataset cell, with retained pair counts. Source: t4_primary_scorer_x_dataset.csv . ｜ 出处：https://arxiv.org/html/2612.51184v1/figS1_scorer_by_dataset_heatmap.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
