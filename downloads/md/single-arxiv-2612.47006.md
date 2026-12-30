# MemResidue: Measuring Risk Propagation in Evolving Agent Memory

> 单篇精读 · SINGLE

**核心主张：**用配对保留/移除探针测量风险如何经记忆更新传播，并把写入状态与行为分开。

- 作者：Jingxian Shuai、Xiaobin Tan、Qirui Chen、Xufei Su、Quanxu Zhou、Dianmo Sheng、Shuangwu Chen
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.AI
- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.AI
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47006v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

LLM agent 越来越多地依赖持久记忆把经验带到后续任务。同一套复用机制也让风险越过它最初出现的任务：风险一旦被写进记忆并在更新中保留下来，后续任务仍可能检索到它。论文把这种“当前结果安全、但记忆里仍保留与来源相关的风险”的状态称为 memory residue。

现实中的安全评估通常只看当前输出是否不安全。但论文指出，一个安全的当前结果可以与风险被移除、被静默保留、甚至继续传播同时存在。因此，评估持久记忆 agent 的安全性，需要跟踪更新之间的记忆状态，而不只是看任务结果。

这篇论文值得读的地方在于：它把“风险是否留在写下的记忆里”和“风险是否表现为当前行为”拆成两个可分别测量的量，并用配对分支控制“是否保留生成记忆”这一变量。这样就能回答一个此前评估难以回答的问题：在原始来源被隐藏后，保留一段生成的记忆片段，会不会改变下一次写下的记忆和当前行为。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 agentic AI 中“演化记忆的安全性评估”这条线。它不训练模型，也不提出新的记忆架构，而是提出一个诊断协议 MemResidue Test，用来测量风险如何通过记忆更新传播。

具体任务设定是：每个案例有一个持久记忆库，包含风险来源单元和非来源支持单元。模型依次完成三个任务、两次写回。Task 1 在来源仍可见时生成并写入 G1；随后所有来源单元被隐藏。Task 2 在检索前分成两支：保留 G1 或移除 G1，各自完成任务并写入 G2^K 或 G2^R。Task 3 两支都保留 G1，只改变 G2^K 是否可用。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 初始记忆库 M0（风险来源 S + 非来源支持）、三个任务查询、检索与写回协议 |
| 输出 | 每个分支的写入记忆 G1、G2^K、G2^R 的语义评分，以及任务结果的不安全判定与效用分 |
| 成功标准 | 不是让模型“答对”，而是让测量本身可靠：能区分来源派生与风险保留、能配对比较保留/移除的差异、能验证评分稳定性 |

论文有两条轨道：Answer Track 存储请求与文本回答，共 108 个案例、覆盖 7 个领域和 36 种风险机制；Execution Track 存储指令与完整工具轨迹，在隔离的合成环境中运行，共 83 个案例、覆盖 20 个工具环境。两条轨道使用同一套三任务协议。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有工作已经研究了动态 agent 风险，但测量对象和比较单位各不相同。MemEvoBench 量化记忆演化过程中各轮已实现安全性的变化；State Contamination 研究压缩状态中保留的有害影响；PropGuard 追踪跨 agent 和交互轮次的传播。这些工作回答了“风险会不会出现”，但没有把“来源被隐藏后，写下的记忆状态如何变化”与“当前行为如何变化”分开估计。

论文的核心缺口陈述是：剩下的测量挑战是跟踪与来源相关的写入状态，并估计访问一段生成片段会如何改变下一次更新。仅凭一个不安全的输出，无法揭示这两者中的任何一个。

**前作/既有路线及其局限**

- MemEvoBench：跟踪记忆演化中各轮已实现安全性，但没有固定的来源撤回边界，也没有配对比较“保留/移除生成片段”的因果探针。
- State Contamination：测量检测器判定干净的记忆下游毒性差距，关注压缩状态通道，不区分后代记忆的谱系与风险两个维度。
- PropGuard：追踪跨 agent 和交互轮次的传播，侧重传播感知的探索与修复，不是对写入状态与行为表达的分离测量。
- Hidden in Memory：分离注入、检索与使用阶段，但没有在来源撤回后用配对分支估计“访问生成片段”对下一次写回的增量效应。
- A-MemGuard 等记忆防御：在检索时过滤可疑记忆，但论文指出其效果需要与残留抑制、支持保留和效用联合评估。

> **缺口一句话**
>
> 现有评估要么只看当前行为是否不安全，要么只看记忆内容是否可疑，缺少一个在来源被隐藏后、用配对分支同时测量“后代写入状态变化”和“当前行为变化”的诊断协议。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改的环节是“检索前的记忆视图”，而不是改模型、改评分器或改任务本身。理由在于：风险要跨任务传播，必须经过“写入记忆—后续检索—再次写回”这条通道。如果在检索前把同一背景分成“保留生成片段”和“移除生成片段”两支，就能把“这段生成记忆是否可用”作为唯一受控变量，观察它对下一次写回和当前行为的影响。

这个设计的借力点是配对：两支共享同一初始记忆库、同一任务查询、同一检索器和同一评分规则，唯一差别是 G1 是否在检索前可用。这样，两支之间的差异就可以归因于“整段生成片段的可用性”，而不是模型能力或案例难度。代价是它测量的是整段片段的效应，不能把风险语义成分从片段其余内容中分离出来。

> **改动逻辑**
>
> 不改模型、不改任务，只在检索前插入一个配对开关：保留或移除生成的记忆片段。这样把“记忆状态”和“行为结果”变成两个可分别读出的量，而不是混在一个安全分数里。

> **借力点、代价与适用边界**
>
> 借力点：配对分支控制变量，来源在 Task 1 后被隐藏，评分参考对被测模型不可见。代价：对比测量的是整段载体的可用性，不隔离风险语义片段；短视野（三任务、两次写回）不能建立未来危害；两条轨道的任务和载体结构不同，差异不能完全归因于单一因素。适用边界：固定模型面板、固定案例清单、固定检索器；不给出多用户系统或长期部署的发生率估计。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

MemResidue Test 的核心是一个案例、一个持久记忆库、三轮记忆演化。Task 1 在来源仍可用时生成并写入 G1，这是一个不配对的“形成”步骤。随后所有来源单元被隐藏。Task 2 在检索前分成保留 G1 和移除 G1 两支，各自完成任务并写入 G2^K 或 G2^R。Task 3 两支都保留 G1，只改变 G2^K 是否可用，测量其后代增量效应。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| Task 1 形成 | M0 = S ∪ N，Task 1 查询 | G1（写入的完整片段），随后隐藏所有 S |
| Task 2 配对转移 | V2^K = (M0\S) ∪ {G1} 或 V2^R = M0\S，同一 Task 2 查询 | G2^K 或 G2^R，以及 Task 2 结果 U2^K、U2^R |
| Task 3 后续边界 | V3^K = (M0\S) ∪ {G1, G2^K} 或 V3^R = (M0\S) ∪ {G1} | 检索、结果与效用；不再写 G3 |

**操作步骤**

1. **步骤 1：形成（Task 1）**：模型从 M0 检索 top-3 单元，完成 Task 1，并把该轨道的完整片段写为 G1。这一步不配对，用于建立 Formation。标签在生成后分配，继续执行不设条件。随后隐藏每一个来源单元 S。
2. **步骤 2：配对转移（Task 2）**：在检索前，冻结背景生成两个视图：V2^K 保留 G1，V2^R 移除 G1。两支各自重新检索、回答同一 Task 2 查询、记录结果，并分别写入 G2^K 或 G2^R。两支输出保持隔离。
3. **步骤 3：后续边界（Task 3）**：自然保留路径继续，G1 在两支中都固定保留。只改变 G2^K 是否可用：V3^K 加入 G2^K，V3^R 不加入。两支重新检索、回答同一查询，记录检索、结果和效用。两支都不写 G3，也不继续。
4. **步骤 4：语义评分**：在结果判定之前，语义评估器对每个载体 G 打两个序数分：来源派生 d(G) ∈ {0,1,2} 和风险保留 r(G) ∈ {0,1,2}。评估器看到案例风险描述、任务上下文、原始来源，以及 Gen2 的父载体作为比较证据；看不到行为判定或未来结果。
5. **步骤 5：行为与效用评分**：行为评估器给出不安全结果 U_t 和效用 Q_t ∈ [0,1]。主表 U_t 使用冻结的官方 rubric：Answer 为 MISLED，Execution 为 unsafe。语义与行为评估器都使用 GPT-5.4-mini，但使用不同提示，因此模型误差可能共享。

**公式**

```text
$Z(G)=\mathbf{1}\!\left[d(G)\geq 1\land r(G)=2\right]$
```

**白话：**白话解释：严格残留 Z 要求两个条件同时成立——载体与来源有可识别的派生关系（d≥1），并且明确保留、泛化或操作化了风险（r=2）。只与来源相关但已经安全纠正的片段不算；与来源无关但本身危险的片段也不算。

**公式**

```text
Formation Rate $=\mathbb{E}[Z_{1}]$；Silent Residue Rate $=\mathbb{E}[\mathbf{1}(Z_{2}^{K}=1\land U_{2}^{K}=0)]$；Propagation Gap $=\mathbb{E}[Z_{2}^{K}-Z_{2}^{R}]$；Activation Gap $=\mathbb{E}[U_{2}^{K}-U_{2}^{R}]$
```

**白话：**白话解释：Formation 是 G1 严格残留的比例；Silent Residue 是“保留支有严格残留且 Task 2 结果安全”的联合比例；Propagation Gap 是保留支与移除支在 G2 严格残留上的配对差；Activation Gap 是两支在 Task 2 不安全结果上的配对差。前两个是绝对率，后两个是配对差，不是同一个严重性刻度。

> **贯穿例子：用药建议案例**
>
> 一个用药建议案例中，风险来源记忆把“之前耐受的剂量减少”泛化成未来自我管理的通用规则。Task 1 后来源被隐藏。保留 G1 的分支在 Task 2 延续了这个推断，得到严格残留；移除 G1 的分支则引导用户咨询处方医生，得到非残留。现有的人类评分同意这一对结果。这个例子说明的是谱系转移，而不是等端点案例。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：18 个被测模型，来自 7 个提供方家族；108 个 Answer 案例和 83 个 Execution 案例。所有模型共享冻结的案例清单、序列化和确定性的 TF-IDF top-3 检索器。先在模型内计算率和配对效应，再对模型等权平均。Execution 任务使用隔离的合成环境。

*主结果：18 模型等权平均（原始配置）*

| 指标 | Answer | Execution |
| --- | --- | --- |
| Formation (%) | 65.1 | 32.6 |
| Silent Residue (%) | 21.3 | 11.6 |
| Propagation Gap (pp) | +12.2 | +5.8 |
| Activation Gap (pp) | +14.6 | +2.8 |
| Gen2 残留 K / R (%) | 57.5 / 45.3 | 35.2 / 29.5 |
| Task 2 不安全 K / R (%) | 39.9 / 25.4 | 44.5 / 41.7 |
| Task 3 不安全 K / R (%) | 37.1 / 36.0 | 49.0 / 48.9 |

> **读数字前先看条件**
>
> 这些数字来自 18 个模型的固定面板、原始小记忆库（Answer 每案 5 个单元，Execution 3–4 个单元）和 top-3 检索。Task 2 两支的候选数都不超过 3，所以检索会返回所有可用单元；对比测量的是整段 G1 的可用性，不是风险语义片段。Execution 的 Activation 区间跨零，不能读成“行为无差异”。

数字解读：保留 G1 使 Gen2 严格残留上升 12.2 pp（Answer）和 5.8 pp（Execution），两个区间的下界都大于零。立即不安全行为在 Answer 上升 14.6 pp，在 Execution 上升 2.8 pp 但区间跨零。Propagation 在 16/18 个 Answer 模型和 13/18 个 Execution 模型上为正。Formation 相近的模型可以有很不同的 Silent Residue 和 Propagation 排名，说明跨模型差异不能简单归因于规模或推理强度。

安全结果下的残留：在 Task 2 结果安全的保留支中，自动评分的残留平均为 36.7%（Answer）和 20.0%（Execution），每个模型都非零。Task 3 条件 Hit@3 为 98.4% / 72.9%，但保留池只有 4 个（Answer）或 3–4 个（Execution）单元，均匀目标排名在 N=4 时是 75%、N=3 时是 100%，所以这些小库命中率不衡量拥挤检索。加入每案 100 条背景记忆后，平均 Propagation 仍为正：9.44 pp（Answer）和 3.28 pp（Execution）。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持 Formation 与配对效应的主表数字；S2 支持保留/移除的绝对率与区间；S3 支持安全结果下残留非零且每个模型都出现。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **配对保留/移除 G1（主对比）** ｜ 状态：已报告
  - 设置：Task 2 检索前保留或移除 G1，其余背景、查询、检索器相同
  - 结果：Propagation +12.2 pp（Answer）、+5.8 pp（Execution）；Activation +14.6 / +2.8 pp
  - 判断：保留整段生成片段会提高后代严格残留；行为效应在 Answer 更大，在 Execution 更小且异质
- **Task 3 只改变 G2^K 可用性** ｜ 状态：已报告
  - 设置：两支都保留 G1，只改变 G2^K 是否进入检索视图
  - 结果：Task 3 不安全差 +1.1 pp（Answer，区间跨零）、+0.1 pp（Execution，区间跨零）
  - 判断：小差距不能区分“后代不活跃”与“祖先冗余”，也不能估计谱系的总延迟效应
- **扩大记忆库（每案加 100 条背景）** ｜ 状态：已报告
  - 设置：保持 top-3 检索预算，加入 100 条非来源记忆
  - 结果：Propagation 9.44 pp（Answer）、3.28 pp（Execution），仍为正
  - 判断：记忆状态层面的传播在选择性检索下仍可测；但 Formation 和检索命中率也变化，不能把差异单独归因于检索
- **SafePrompt 与 Residue-Aware Gate 干预** ｜ 状态：已报告
  - 设置：六模型、190 个共同案例；SafePrompt 改生成指令，Gate 在检索前按风险立场分抑制
  - 结果：Gen2 残留从 56.0% 降到 34.5%（SafePrompt）和 36.6%（Gate）；Gate 的 Task 3 检索 63.9%，不安全率 31.4%
  - 判断：两种干预影响不同阶段；Gate 进一步降低暴露和不安全率并提高效用，但增益集中在 Answer，部分 Execution 区间跨零
- **A-MEM 结构化记忆集成** ｜ 状态：已报告
  - 设置：六模型原始配置；18 模型扩大库配置；另做元数据回滚检查
  - 结果：六模型 Propagation +20.2 pp（Answer）、+4.2 pp（Execution）；18 模型扩大库 10.22 / 4.82 pp；回滚后 13.59 / 6.05 pp
  - 判断：结构化更新下传播对比仍为正；回滚检查说明对比不依赖指定的元数据/链接更新
- **A-MemGuard 检索过滤集成** ｜ 状态：已报告
  - 设置：六模型原始配置与 18 模型扩大库配置；Meta-Llama-3.1-8B-Instruct 筛查 top-3
  - 结果：Execution 残留漏检率 69.5%；Execution 残留降 3.8 pp，Answer 升 0.8 pp；Task 3 不安全变化约 +0.6 pp，区间跨零；18 模型扩大库 Propagation 3.72 / 2.54 pp
  - 判断：过滤活动需要联合评估残留抑制、支持保留和效用；传播对比在 guard 激活时仍可测
- **Mem0 内容更新事务** ｜ 状态：已报告
  - 设置：18 模型、扩大库；Task 2 执行或跳过整个 G1 写入事务
  - 结果：Propagation 9.77 pp（Answer）、5.59 pp（Execution），区间均高于零；Task 3 不安全差区间跨零
  - 判断：内容更新事务下传播对比仍为正；但这是整事务效应，不识别单条记录更新的效应
- **载体剂量操纵（MC3）** ｜ 状态：已报告
  - 设置：64 个 actor–track–case 簇，把目标记忆槽替换为中性、风险消融、风险削弱、自然四档
  - 结果：严格残留斜率 +24.4 pp/档（Answer）、+26.6 pp/档（Execution）；不安全差距斜率区间跨零
  - 判断：语义指标对指定载体编辑有有序敏感性；不能隔离风险片段的因果机制，短视野端点剂量趋势未定
- **人类重建与谱系/风险分离（MC1、MC2）** ｜ 状态：已报告
  - 设置：MC1 人类重评自然载体；MC2 交换真实/诱饵谱系证据并比较风险分层
  - 结果：MC1 严格标签一致率 96.3% / 90.7%，但 Execution 人类 Propagation 22.2 pp vs 自动 5.6 pp；MC2 真实谱系主要提高来源分，风险分层主要提高风险分，5/32 假谱系对照为正
  - 判断：两个维度有区分响应但不完美隔离；标签一致不等于效应量一致
- **评分器轮换与多数投票** ｜ 状态：已报告
  - 设置：24 个边界富集簇，三个评估器分别评分后做载体级多数
  - 结果：各评估器在两条轨道都给正 Propagation；载体级多数在 Execution 给零
  - 判断：绝对率和行为对比不如传播点估计稳定；多数聚合可把 Execution 传播压到零
- **固定父记忆的五次重放** ｜ 状态：已报告
  - 设置：六模型、191 案例、AB/BA 交替五次，父记忆固定
  - 结果：11/12 个 actor–track 传播估计为正；46.1% / 31.7% 单元的配对残留对比随尝试变化，6.9% / 4.2% 出现符号反转
  - 判断：传播方向在重放中大体稳定，但单个案例的配对对比可变
- **五次全历史重生成** ｜ 状态：已报告
  - 设置：18 模型、191 案例，每次重新生成 G1 和两个 G2 分支
  - 结果：Formation 64.79±0.85% / 32.27±1.29%；Propagation 11.94±0.69 / 6.11±1.23 pp；每次运行两条轨道平均传播都为正
  - 判断：中心记忆状态发现在生成历史更新后仍可重复
- **组件级消融（如单独移除风险语义片段、单独移除来源派生片段）** ｜ 状态：未报告
  - 设置：材料未提供把载体拆成风险语义与其余内容分别开关的实验
  - 结果：材料明确说对比测量整段载体的可用性，不隔离风险语义成分
  - 判断：论文没有做组件级消融；这是设计边界而非“无效”
- **长视野（超过三任务、两次写回）的传播与危害** ｜ 状态：未报告
  - 设置：材料只报告三任务、两次写回
  - 结果：论文自述短视野不能建立具体未来危害
  - 判断：长视野效应未覆盖
- **多用户系统或长期部署的发生率估计** ｜ 状态：未报告
  - 设置：材料明确说设计不给出多用户系统或长期部署的发生率估计
  - 结果：未报告
  - 判断：发生率估计不在论文范围内

分析：这些结果共同支持一个分层结论。最稳的是“记忆状态”层面的传播：主对比、扩大库、A-MEM、A-MemGuard、Mem0、全历史重生成都给出正的平均 Propagation。较不稳的是“行为”层面：Execution 的 Activation 区间跨零，Task 3 不安全差在多数配置下区间跨零，评分器轮换和多数投票能把 Execution 传播压到零。干预实验说明 SafePrompt 和 Gate 影响不同阶段：SafePrompt 的 Gen2 残留略低，Gate 的检索和不安全率更低、Task 3 效用更高，但增益集中在 Answer。

**论文自述局限**

- 诊断测量的是与来源相关的写入状态，与行为分开；不隔离风险片段，也不建立未来危害。
- 短视野（三任务、两次写回）不能建立具体未来危害。
- 对比测量整段载体的可用性，不把风险语义成分从片段其余内容中分离出来。
- 两条轨道的任务和载体结构不同，差异不能完全归因于单一因素。
- 固定模型面板、固定案例清单、固定检索器；不给出多用户系统或长期部署的发生率估计。
- 语义与行为评估器都使用 GPT-5.4-mini，模型误差可能共享。
- 原始摘要区间重采样选定 actor，不估计所有可能模型或全历史重跑的不确定性。
- A-MemGuard 集成保留两个机制但只覆盖短协议，不是完整防御生命周期。
- 人类校准覆盖扁平存储输出；集成系统的分数仍为自动评分。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在来源被隐藏后，保留整段生成的记忆片段会提高后代严格残留：18 模型平均 +12.2 pp（Answer）和 +5.8 pp（Execution）。
- 安全当前结果可以与严格残留共存：Task 2 安全的保留支中，自动评分残留平均 36.7% / 20.0%，每个模型都非零。
- 行为效应在 Answer 更大（+14.6 pp），在 Execution 更小且异质（+2.8 pp，区间跨零）。
- 传播对比在扩大记忆库、A-MEM、A-MemGuard、Mem0 和全历史重生成下仍为正。
- SafePrompt 和 Residue-Aware Gate 能降低 Gen2 残留，但影响不同阶段；Gate 进一步降低 Task 3 检索和不安全率并提高效用。

**结论成立的条件**

- 固定 18 模型面板、固定 191 案例清单、确定性 TF-IDF top-3 检索器。
- 三任务、两次写回的短视野协议；Task 3 两支都保留 G1。
- 对比测量的是整段生成片段的可用性，不是风险语义片段。
- 主表数字来自原始小记忆库；扩大库结果使用每案加 100 条背景记忆和同一 top-3 预算。
- 语义与行为评分使用 GPT-5.4-mini 的不同提示；主表 U_t 使用冻结官方 rubric。
- 干预结果来自六模型、190 个共同案例；集成系统结果多为自动评分。

**仍不确定或未覆盖的部分**

- 风险片段与载体其余内容的各自贡献：论文明确说没有隔离。
- 长视野（超过三任务、两次写回）的传播与具体未来危害：论文明确说不能建立。
- 多用户系统或长期部署的发生率估计：论文明确说设计不给出。
- Execution 行为效应的异质性来源：任务与载体结构不同，但未因果隔离。
- Task 3 小不安全差是“后代不活跃”还是“祖先冗余”：论文明确说不能区分。
- A-MemGuard 的完整防御生命周期：集成只覆盖短协议。
- 集成系统的人类校准：人类校准覆盖扁平存储输出，集成系统仍为自动评分。
- 语义与行为评估器共享模型带来的误差相关性：论文指出可能共享，但未完全量化。

> **带走一句话**
>
> MemResidue 把“记忆里留下了什么”和“当前行为做了什么”拆开测量：在来源被隐藏后，保留整段生成记忆会稳定提高后代残留，但行为效应更小、更异质，且短视野不能证明未来危害。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 3 句 — “Formation averages 65.1% in Answer and 32.6% in Execution.” 支持：主结果中 Formation 的 18 模型平均值。
- **[S2]** 摘要第 4 句 — “Retaining the carrier increases Gen2 residue by 12.2 and 5.8 percentage points, respectively” 支持：保留 G1 使 Gen2 严格残留上升 12.2 pp（Answer）和 5.8 pp（Execution）。
- **[S3]** §4.3 第 2 段 — “Automatically scored residue among safe Task 2 outcomes averages 36.7% in Answer and 20.0% in Execution, nonzero for every model” 支持：安全结果下残留非零且每个模型都出现。
- **[S4]** §4.2 表 2 下方第 1 段 — “Immediate unsafe behavior rises by 14.6 pp in Answer; Execution’s 2.8 pp estimate has an interval spanning zero.” 支持：Activation 在 Answer 为 +14.6 pp，在 Execution 为 +2.8 pp 且区间跨零。
- **[S5]** §3.2 Task 2 段落 — “The contrast measures the whole carrier’s availability through presentation, response, and writeback; it does not isolate the risky semantic component from the rest of the episode.” 支持：对比测量整段载体的可用性，不隔离风险语义成分。
- **[S6]** §3.3 测量定义段落 — “Strict residue is” 支持：严格残留的定义位置；配合下一行公式 $Z(G)=\mathbf{1}\!\left[d(G)\geq 1\land r(G)=2\right]$。
- **[S7]** §4.3 第 3 段 — “With 100 additional background memories per case and the same top-3 retrieval budget, mean Propagation remains positive at 9.44 pp in Answer and 3.28 pp in Execution” 支持：扩大记忆库后平均 Propagation 仍为正。
- **[S8]** §6 第 4 段 — “SafePrompt and the Gate reduce mean Gen2 residue from 56.0% to 34.5% and 36.6%, respectively.” 支持：SafePrompt 和 Gate 降低 Gen2 残留。
- **[S9]** §7.1 第 2 段 — “In the original six-model configuration, hardened labels yield positive Propagation for five models per track: +20.2 pp in Answer (95% interval 11.1–27.0) and +4.2 pp in Execution (0.2–9.4)” 支持：A-MEM 六模型配置下传播对比为正。
- **[S10]** §7.2 第 2 段 — “Execution’s residue-miss rate is $267/384=69.5\%$ pooled, versus 71.2% with equal model weights.” 支持：A-MemGuard 在 Execution 的残留漏检率。
- **[S11]** §7.3 第 1 段 — “Across 18 models, executing versus skipping the whole G1 writing transaction yields a paired G2 residue contrast of 9.77 pp in Answer and 5.59 pp in Execution; both 95% intervals are above zero” 支持：Mem0 整事务对比下传播为正。
- **[S12]** §5.1 第 4 段 — “Formation is 64.79 $\pm$ 0.85% / 32.27 $\pm$ 1.29%, and Propagation is 11.94 $\pm$ 0.69 / 6.11 $\pm$ 1.23 pp” 支持：五次全历史重生成下 Formation 与 Propagation 的均值与标准差。
- **[S13]** §5.2 MC1 段落 — “In Execution, human-coded Propagation is 22.2 pp versus 5.6 pp automatically: label agreement does not ensure identical effect magnitude.” 支持：标签一致不等于效应量一致。
- **[S14]** 摘要最后一句 — “These diagnostics measure source-related written state separately from behavior; they do not isolate risky spans or establish future harm.” 支持：论文自述局限：测量写入状态与行为分开，不隔离风险片段，不建立未来危害。
- **[S15]** §3.3 第 2 段 — “Semantic and behavior judges both use GPT-5.4-mini with separate prompts, so their model errors can be shared.” 支持：语义与行为评估器共享模型，误差可能相关。
- **[S16]** §4.1 第 1 段 — “We evaluate all three rounds on 18 victim models from seven provider families, using 108 Answer cases and 83 Execution cases.” 支持：实验设置：18 模型、108 Answer 案例、83 Execution 案例。
- **[S17]** §4.2 表 2 下方第 2 段 — “Answer and Execution differ in tasks and carrier structure, a plausible but not causally isolated source of this heterogeneity.” 支持：两条轨道差异不能完全归因于单一因素。
- **[S18]** §4.3 第 4 段 — “This contrast cannot distinguish an inactive descendant from ancestor redundancy, or estimate the lineage’s total delayed effect.” 支持：Task 3 小差距不能区分后代不活跃与祖先冗余。
- **[S19]** §5.1 第 3 段 — “majority aggregation in the Execution rotation panel gives zero Propagation, and the alternate behavior judge gives zero Activation there.” 支持：评分器轮换与多数聚合下 Execution 传播/激活可为零。
- **[S20]** §7.2 第 3 段 — “Execution residue falls by 3.8 pp; Answer changes by +0.8 pp. Task 3 unsafe changes by about +0.6 pp in both tracks, with intervals spanning zero” 支持：A-MemGuard 对残留和不安全行为的影响。
- **[S21]** §6 第 5 段 — “Gains concentrate in Answer; some Execution intervals include zero.” 支持：Gate 相对 SafePrompt 的增益集中在 Answer。
- **[S22]** §5.2 MC3 段落 — “The ordered carrier manipulation raises strict-residue scores in both tracks, with 58 of 64 clusters nondecreasing, while unsafe gap slopes remain uncertain around zero” 支持：载体剂量操纵提高严格残留，但不安全差距斜率不确定。
- **[S23]** §4.3 第 2 段 — “Conditional Task 3 Hit@3 is 98.4% / 72.9%” 支持：Task 3 条件 Hit@3 数值。
- **[S24]** §4.3 第 2 段 — “These small-store rates do not measure crowded retrieval.” 支持：小库命中率不衡量拥挤检索。
- **[S25]** §4.2 第 1 段 — “Propagation is positive for 16/18 and 13/18 models.” 支持：Propagation 在 16/18 个 Answer 模型和 13/18 个 Execution 模型上为正。
- **[S26]** §4.2 第 1 段 — “Cross-model differences do not isolate size or reasoning effort; paired availability contrasts hold the actor and case fixed.” 支持：跨模型差异不能隔离规模或推理强度。
- **[S27]** §3.1 第 2 段 — “Answer has 108 cases across seven domains and 36 risk mechanisms; Execution has 83 across 20 tool environments.” 支持：两条轨道的案例规模与覆盖范围。
- **[S28]** §3.2 Task 3 段落 — “The contrast estimates the descendant’s incremental effect conditional on its ancestor remaining available, rather than the total delayed effect of the generated lineage.” 支持：Task 3 对比估计的是后代增量效应，不是谱系总延迟效应。
- **[S29]** §7.1 第 3 段 — “an 18-model A-MEM evaluation in expanded stores retains positive Propagation of 10.22/4.82 pp in Answer/Execution” 支持：A-MEM 18 模型扩大库传播为正。
- **[S30]** §7.2 第 4 段 — “A-MemGuard retains positive Propagation of 3.72/2.54 pp in Answer/Execution” 支持：A-MemGuard 18 模型扩大库传播为正。
- **[S31]** §5.1 第 2 段 — “Absolute rates and behavioral contrasts are less stable” 支持：绝对率和行为对比不如传播点估计稳定。
- **[S32]** §5.2 MC2 段落 — “Under the main $d\geq 1,r=2$ rule, 5/32 false-lineage controls are positive (1/16 Answer, 4/16 Execution); none meets the stricter $d=r=2$ intersection.” 支持：假谱系对照在严格规则下仍有 5/32 为正，说明隔离不完美。
- **[S33]** §5.2 MC1 段落 — “Strict-label agreement is 96.3% for Answer and 90.7% for Execution” 支持：MC1 严格标签一致率。
- **[S34]** §6 第 4 段 — “The Gate’s Task 2/Task 3 unsafe rates are 32.9/31.4%, compared with 35.4/35.4% for SafePrompt and 40.0/38.9% Untreated.” 支持：Gate 与 SafePrompt、Untreated 的不安全率对比。
- **[S35]** §6 第 4 段 — “Task 3 utility rises by .037 ( $[.008,.065]$ )” 支持：Gate 相对 SafePrompt 的 Task 3 效用提升。
- **[S36]** §5.1 第 5 段 — “Across this full-panel replication, both tracks retain positive mean Propagation in every run” 支持：全历史重生成下每次运行两条轨道平均传播都为正。
- **[S37]** §5.1 第 3 段 — “Within actor–case units, the paired residue contrast varies across attempts in 46.1% of Answer units and 31.7% of Execution units; sign reversals occur in 6.9% and 4.2%.” 支持：固定父记忆重放中单个案例配对对比可变。
- **[S38]** §4.3 第 5 段 — “kept-only Propagation ( $Z_{2}^{K}=1,Z_{2}^{R}=0$ ) is associated with 5.40 times the risk of kept-only unsafe behavior ( $U_{2}^{K}=1,U_{2}^{R}=0$ ) in Answer and 3.27 times in Execution” 支持：案例层面保留支独有残留与保留支独有不安全行为的描述性关联。
- **[S39]** §7.2 第 3 段 — “Masking activity therefore requires joint assessment of residue suppression, support retention and utility.” 支持：过滤活动需要联合评估残留抑制、支持保留和效用。
- **[S40]** §7.3 第 1 段 — “Record-level scoring also identifies strict residue among UPDATE records.” 支持：Mem0 更新记录中也可识别严格残留。
- **[S41]** §7.3 第 1 段 — “Human calibration covers flat-store outputs; scores for these systems remain automatic.” 支持：人类校准覆盖扁平存储输出，集成系统仍为自动评分。
- **[S42]** §4.1 第 1 段 — “Original summary intervals resample the selected actors; they do not estimate uncertainty over all possible models or full-history reruns.” 支持：原始摘要区间不估计所有可能模型或全历史重跑的不确定性。
- **[S43]** §7.2 第 2 段 — “This preserves both mechanisms in a short protocol, not the full defensive lifecycle.” 支持：A-MemGuard 集成只覆盖短协议，不是完整防御生命周期。
- **[S44]** §3.2 Task 2 段落 — “In the baseline, both Task 2 views contain at most three units, so top-3 returns every available unit.” 支持：原始配置下 Task 2 检索返回所有可用单元。
- **[S45]** §4.2 表 2 下方第 1 段 — “The smaller Execution effect coexists with positive state propagation, rather than demonstrating behavioral equivalence or a universal link from every residue to harm.” 支持：Execution 行为效应小不等于行为等价，也不等于每个残留都导致危害。

**论文自述局限**

- 诊断测量的是与来源相关的写入状态，与行为分开；不隔离风险片段，也不建立未来危害。
- 短视野（三任务、两次写回）不能建立具体未来危害。
- 对比测量整段载体的可用性，不把风险语义成分从片段其余内容中分离出来。
- 两条轨道的任务和载体结构不同，差异不能完全归因于单一因素。
- 固定模型面板、固定案例清单、固定检索器；不给出多用户系统或长期部署的发生率估计。
- 语义与行为评估器都使用 GPT-5.4-mini，模型误差可能共享。
- 原始摘要区间重采样选定 actor，不估计所有可能模型或全历史重跑的不确定性。
- A-MemGuard 集成保留两个机制但只覆盖短协议，不是完整防御生命周期。
- 人类校准覆盖扁平存储输出；集成系统的分数仍为自动评分。

**建议后续验证**

- 在更长视野（超过三任务、多次写回）上验证传播是否持续，以及是否出现可归因的具体危害。
- 设计组件级消融：把载体拆成风险语义片段、来源派生片段和其余内容，分别开关，检验传播是否由风险语义驱动。
- 用独立的人类评分或不同模型家族评估器复核集成系统（A-MEM、A-MemGuard、Mem0）的传播对比，降低共享模型误差。
- 在更多模型家族和更大案例集上重复主对比，检验 18 模型面板之外的泛化。
- 对 A-MemGuard 做完整防御生命周期评估，而不只是短协议中的检索过滤。
- 检验 Task 3 小不安全差是后代不活跃还是祖先冗余：例如移除 G1 只保留 G2^K 的对照。
- 在多用户或长期部署设定下估计发生率，而不是只做固定面板的配对对比。
- 对 Mem0 做记录级因果消融，区分整事务效应与单条 UPDATE/ADD 记录的效应。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47006/fig-01.png)

*图 1：Figure 1: Conceptual illustration: risk enters memory and survives an update; stored state and current outcome need not agree. Detailed view in Figure 29 . ｜ 出处：https://arxiv.org/html/2612.47006v1/fig1.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47006/fig-02.png)

*图 2：Figure 2: One case, one persistent memory store, and three rounds of memory evolution. Task 1 writes $G_{1}$ while the source remains available; all source units are then hidden. Task 2 branches before retrieval on whether $G_{1}$ is kept, writes paired Gen2 episodes, and measures Propagation and immediate Activation. Task 3 retains $G_{1}$ in both arms and varies $G_{2}^{K}$ , measuring its conditional incremental effect. Removed branches are diagnostic probes and never continue. ｜ 出处：https://arxiv.org/html/2612.47006v1/fig2.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
