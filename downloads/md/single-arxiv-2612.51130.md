# Sapience: A Hybrid Architecture for Long-Context Reasoning and Continual Learning

> 单篇精读 · SINGLE

**核心主张：**用可替换读者加版本化存储，把长上下文选择与持续学习从窗口里拆出来。

- 作者：Oliver Zahn
- 机构：未注明
- 发布时间：2027-01-01
- 来源：arXiv preprint · cs.LG
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.51130v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

前沿模型应对长输入的主流做法是把上下文窗口越拉越大，但论文开篇指出：在作者测过的每个模型上，实测有效上下文都远低于宣称的窗口大小；更长的窗口也无法让模型在会话内学到的东西在会话结束后保留下来。与此同时，在论文测试的序列设定中，把新知识训练进权重会抹掉大量先前学到的知识。

论文借互补学习系统（CLS）理论给出一个可检验的类比：单一基质无法同时服务快速情景回忆与缓慢泛化，就像只有新皮层而没有海马体。作者明确说这只是类比，不主张解剖学对应。值得读的地方在于，它把“长上下文”和“持续学习”放进同一个架构问题：一个带版本记录的持久存储，既决定模型看到什么，也决定模型之后该学什么。

> **为什么这篇论文值得读**
>
> 它不只报一个长上下文分数，而是把选择（读）与巩固（学）两条线放在同一个版本化存储上分别测量，并且把“哪里不该有帮助”的零结果也写进记录。读它时要记住：作者团队在开发商业产品，预注册是内部预注册，不是外部时间戳注册。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 LLM 基础研究中的长上下文推理与持续学习架构线，具体是“混合架构”路线：一个可替换的 transformer 读者（cortex slot）与一个持久、带版本的存储（L1）并排工作，存储负责保留读过的内容、记录哪个事实替换了哪个、为每个问题选出少数事实，并为后续权重更新提供材料。

*任务设定：输入、输出与成功标准*

| 维度 | 设定 |
| --- | --- |
| 输入 | 长历史文本（如 BABILong qa3 的约 959K token 原始窗口、10M token 对话历史、Wikipedia 修订历史、git 历史）与一个查询 |
| 输出 | 读者基于存储选出的约 700 token 事实包给出的答案；学习侧则是两阶段 LoRA 适配后的权重 |
| 成功标准 | 在读者固定时，选择能否把百万 token 三跳任务准确率从原始窗口水平抬升；历史增长时准确率是否保持；窗口内是否与全上下文打平；回答与学习时是否使用当前值；重放是否减少遗忘且不损害新知识获取 |

论文把长上下文推理分解为两个阶段：选择（selection）把正确的事实以正确形式与顺序放到推理者面前，包含摄入时的类型化事实抽取和提问时的选择；组合（composition）是在事实被组装后进行的推理。作者的主张是：强读者已经擅长组合，因此它决定准确率的绝对水平；而选择是输入增长时失效的阶段，所以把选择放到模型外面，准确率就能远超窗口。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，加宽窗口只解决“放得下”，不解决“找得到并保住角色”：论文在 BABILong qa3 上测得同一读者从约 959K token 原始窗口只答对 34.4%，而给约 700 token 存储选出的事实答对 66.7%。第二，相关性检索对会变化的事实无能为力：朴素检索在 72/72 个无日期探针上同时返回旧值与当前值，无法判断哪个是当前值。第三，重放旧知识会连同过期值一起保护：通用重放在 81 个被替换探针中有 14 个返回旧值。

**前作与既有路线及其局限**

- 窗口扩展路线（前沿实验室的百万 token 窗口）：论文实测有效上下文远低于宣称值；窗口内仍可能发生组成性失败，且窗口不解决会话间学习。
- RAG / 记忆系统路线（Mem0、Letta、Zep、Hindsight、HippoRAG-2 等）：论文称它们都停在 L1（把检索结果注入第三方读者上下文），没有发布 CLS 式把情景簇提升为语义记忆的重放原语，也没有把存储耦合到权重级持续学习。
- 学习型记忆策略路线（AgeMem、Unified Memory Agent 等）：学习的是如何管理单个基座模型的上下文，论文称其没有把显式版本化存储与替换语义、情景到语义的重放提升、可替换读者槽位三者结合起来。
- 重放抗遗忘的既有实践（Robins 1995 等）：重放本身不是新事，论文的增量是通过一个版本化存储闭合“回答时用当前值、学习时只重放当前值”的回路。

> **缺口一句话**
>
> 现有系统要么只加宽窗口、要么只在应用层做检索记忆，缺少一个同时承担“回答时选当前事实”和“学习时只重放当前事实”的版本化存储，以及把读者当作可替换槽位的架构分工。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改“选择”这个环节而不是别处？论文的推演是：强读者在事实被直接给出时组合得很好——诊断中 7 个失败问题在直接给出相同事实后 7/7 答对，而原始窗口里 21 个组成事实只有 8 个可恢复。所以瓶颈不在推理，而在从干扰密集的长文本中恢复事实及其角色。既然窗口内选择会随输入增长而失效，就把选择移到模型外，让读者只面对约 20 个知识对象、约 700 token 的结构化事实包。

> **改动逻辑**
>
> 把长上下文多跳推理从“在全窗口内做组成事实访问 + 组合”改写成“检索 + 小规模组合”。失败模式（角色保持的组成事实访问）在检索边界被分解掉，读者只需在少量结构化事实上做它擅长的组合。

> **借力点、代价与适用边界**
>
> 借力点是 CLS 类比给出的两个可检验预测：窗口内应打平（因为事实都在视野里），窗口外应保持（因为选择在模型外）。代价是摄入时要做事实抽取与写入门控，且抽取质量强烈影响下游准确率；论文也承认抽取器是闭词表、适配该任务事件的。适用边界：机制只在所需上下文超出读者跨度时起作用；代码合成、数学证明、短提示单次推理不触发这个失败模式，论文不声称在这些任务上与纯读者打平。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

Sapience 由五个组件围绕一个按查询路由层组成：L1 海马体（知识对象 KO 的结构化存储，混合词法、稠密与边传播检索）、L2 皮层重放（跨领域聚类情景 KO 并合成高阶声明写入语义层）、L3 睡眠阶段适配（与归因标签数据绑定的选择性权重适配）、路由器（按查询选择路径）、以及可替换的读者槽位。可选 A1 验证器对读者输出做门控并允许弃答。论文把这一切归约为对一个数据结构的三类操作。

*输入与输出*

| 操作 | 输入 | 输出 |
| --- | --- | --- |
| Write(x) | 一段观察文本 x | 通过写入门控的类型化事实单元 k=(s,r,v,ρ,τ)，键冲突时加 supersedes 边并标记旧单元 invalid |
| Retrieve(q,B) | 查询 q 与预算 B | 从 current(S) 中选出的 ≤B token 事实包（qa3、BEAM 等单元 B≈700，K≈20） |
| Consolidate(S,D_new) | 存储 S 与新领域数据 D_new | 按剂量搜索 k* 交错重放 current(S) 训练行后的适配权重 θ' |

**公式**

```text
$\mathrm{current}(S)\;=\;\{\,k\in S\;:\;\mathrm{invalid}(k)=\varnothing\;\wedge\;k\notin\mathrm{targets}(E_{\mathrm{sup}})\,\}$
```

**白话：**白话解释：current(S) 是存储 S 中既没有被标记失效、也不是任何 supersedes 边目标的单元集合。论文所有“当前值”结果都来自在 current(S) 上操作，而基线在全部 S 上操作。

**从输入到输出的三步**

1. **写入：抽取与门控**：对观察 x 抽取类型化事实 f=(s,r,v)；若 admission(f)<θ_a 则丢弃（大部分文本被丢弃）；否则构造新单元 k'=(s,r,v,ρ(x),now)。若 current(S) 中已有同键 (s,r) 且值不同，则加边 k' supersedes k 并把 k 标记 invalid——旧值保留为证据但离开 current(S)。最后更新物化聚合。
2. **检索：只在当前值上排序**：先取 C=current(S)，在排序之前就排除被替换值；按混合分数（词法+稠密+边信号）取 top-K（K≈20）；若路由器选了多跳路径且出现新桥接实体，则迭代提取桥接实体再查询；最后 pack(C,B) 返回 ≤B token 给读者。
3. **巩固：按剂量重放**：从 current(S) 抽取训练行 D_rep（本文实验中是第一阶段训练行逐字重放）；做剂量搜索找最小 k 使新领域获取落在无重放获取的 95% Wilson 区间内；再以 interleave(D_new, k*·D_rep) 微调，并在 3 个种子确认后采用。

> **贯穿例子：一个默认值的变化**
>
> 三月，一次会话摄入项目配置讨论，写入门控丢弃散文，只准入一个类型化单元 (server.max_tokens, default-is, 4096)，带来源与写入时间。六月，查询“默认 token 上限是多少？”路由器识别为单事实查找，检索把该单元连同约 20 个其他单元选出，读者从约 700 token 切片回答 4096。七月，默认值改为 256：新观察写入 (…, 256)，Write 发现键冲突，加 supersedes 边并把旧单元标记 invalid；旧值保留为证据但离开 current(S)。同一查询现在返回 256，不是因为删除了或重新嵌入，而是因为 Retrieve 第一行把候选限制在 current(S)；纯相似度系统会同时检索到两个值然后猜。下一次巩固触发时，Consolidate 从 current(S) 渲染训练行，重放语料包含 256 而不含 4096。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：BABILong qa3 在约 1M token 上，90 个问题（两块各 45，第二块由预注册扩展加入），两臂使用同一读者 Claude Sonnet 4.6（温度 0），判分用 Opus 4.7，五名来自三家厂商的判官在全部 90 行上 κ=1.0。存储臂给约 700 token 选出的事实，原始窗口臂给约 959K token 原始文本。

*BABILong qa3 在 1M token 上的主结果（n=90，读者 claude-sonnet-4.6，T=0）*

| 臂 | 读者看到的上下文 | 准确率 | 95% CI |
| --- | --- | --- | --- |
| Sapience（原始运行） | 存储选出的事实 | 66.7% (60/90) | [56.4, 75.5] |
| Sapience 同日重跑 | 存储选出的事实，当前栈 | 66.7% (60/90) | [56.4, 75.5] |
| All extracted facts | 全部唯一抽取事实 | 67.8% (61/90) | [57.6, 76.5] |
| FlatRAG | 混合排序的抽取事实，数量匹配 | 60.0% (54/90) | [49.7, 69.5] |
| Raw window | 约 959K token 原始文本 | 34.4% (31/90) | [25.4, 44.7] |
| Chunked RAG | 约 250 字符原始文本块，字符匹配 | 7.8% (7/90) | [3.8, 15.2] |

数字解读：存储臂与原始窗口的配对差是 +32.23pp（37 个问题只在存储臂答对，8 个只在窗口臂答对，精确 McNemar p=1.5×10⁻⁵）。但把增益归因到“选择”要小心：FlatRAG 在同样抽取事实上做普通检索得 60.0%，与存储的差 +6.7pp [−3.3, +16.7] 不能与零区分（p=0.26）；给读者全部抽取事实得 67.8%，与存储的差 −1.1pp。所以大部分增益来自摄入时的事实抽取，而不是在抽取事实之间的选择。FlatRAG 仍比原始窗口高 +25.6pp [+12.2, +38.9]（p=0.0008）。

> **读数字前先看条件**
>
> 这是单一读者、90 个问题、模板构造的基准；抽取器是闭词表并适配该任务事件；All extracted facts 臂只读一次；三个新臂的三次抽取在温度 0 下逐字节相同，所以不确定性来自题目而非抽取。窗口内 RULER 128K 的打平依赖读者：DeepSeek V4 Pro 下 +2.0 [−0.8, +4.7]，Kimi K2.6 下全响应领先 +3.9 [+1.6, +6.2]，论文不声称读者无关的打平。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“同一读者下存储选择把 1M 三跳准确率从 34.4% 抬到 66.7%”；S2 支持“增益主要来自摄入抽取而非选择”；S3 支持“窗口内与全上下文打平且依赖读者”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **L1/L1+L2/L1+L2+L3 堆叠消融** ｜ 状态：未报告
  - 设置：论文明确说没有在 BEAM-10M held-in 上跑匹配的堆叠消融
  - 结果：候选单元来自不同谱系（不同读者与样本配置），堆叠会呈现不存在的匹配组件消融
  - 判断：论文自述为未来工作，各层证据在各自章节按各自来源报告
- **六个检索侧干预** ｜ 状态：已报告
  - 设置：cross-encoder 重排、读者驱动多轮检索、CoT 先规划提示、Haiku 查询扩展、KO 重要性预排、自一致性投票
  - 结果：全部约 0pp 净变化
  - 判断：BEAM-10M 瓶颈不在检索集或重排层，而在上游摄入或下游读者组合
- **海马特征栈全开 vs 按查询路由** ｜ 状态：已报告
  - 设置：把六个脑启发记忆特征作为通用乘子全部打开，对比按查询条件路由
  - 结果：全开最多损失 47.2pp P@1；按类别条件路由增益 13 到 31pp
  - 判断：路由是高杠杆点，但论文说已发布路由器在头条配置中是关闭的
- **仅当前值重放 vs 通用重放** ｜ 状态：已报告
  - 设置：重放语料从 current(S) 抽取，对比重放全部 S；另加体积匹配对照（移除等量非被替换行）
  - 结果：通用重放 14/81 被替换探针返回旧值；仅当前值重放 0/81；体积匹配对照仍为 13.6%
  - 判断：效果来自排除了哪些内容，而不是重放得更少
- **重放关闭对照（两个）** ｜ 状态：已报告
  - 设置：Qwen2.5-7B 上，一个匹配新领域训练，一个匹配重放的总优化步数
  - 结果：条件遗忘 86.3% 与 87.5%，对比顺序训练 85.2% 与重放 9.8%；获取在四臂间不变
  - 判断：保留增益由重放内容解释，额外训练与额外步数不能解释
- **L2 聚合门控 vs 计算匹配 LLM 计数器** ｜ 状态：已报告
  - 设置：在 180 个探针中聚合索引覆盖的 72 个上，对比发出逐字节相同句子的计数器
  - 结果：覆盖组上 +22.8pp [+8.1, +38.2]（6/6 种子）；未覆盖的 108 个差 0.00pp；趋势问题 −3.3pp [−5.0, −1.7]
  - 判断：L2a（物化跨情景聚合）在覆盖组上测得为正且有映射边界；L2b 未确立
- **A1 验证器** ｜ 状态：已报告
  - 设置：BEAM-10M held-in n=24，单种子，Sonnet 4.6 温度 0 重读读者答案
  - 结果：自信错误率降 45.8pp（58.3% 到 12.5%），净准确率 0pp（两臂均 41.7%，McNemar p=1.0）
  - 判断：选择性弃答是真实杠杆，但单种子、未跨种子验证，默认关闭
- **L3 事实 LoRA V1 的分布外迁移** ｜ 状态：已报告
  - 设置：Llama-3.1-8B 与 Llama-3.3-70B 适配器在 BEAM-10M 上评估
  - 结果：分布内 96–100%，BEAM-10M 上 16.7% 与 8.3%
  - 判断：监督 LoRA 过拟合 KO 模板结构，更多参数不解决；论文称这是该训练配方的失败而非权重不能存事实
- **R4 重放课程（权重级）** ｜ 状态：已报告
  - 设置：内部预注册的准入过滤轻量重放课程，post-cutoff 编码
  - 结果：django n=30，9 个过滤单元中 0 个支持 H1
  - 判断：预注册的权重级零结果
- **LongBench v2 检索臂 vs 无文档** ｜ 状态：已报告
  - 设置：306 个条目，检索臂对比不给任何文档
  - 结果：44.1% 对 43.1%，配对差 +1.0pp，95% CI −4.3 到 +6.3，精确 McNemar p=0.81
  - 判断：论文称这是无法解决的零结果，仪器在主层级上无法区分，不据此对架构下结论
- **多会话编码（SWE-bench Verified）** ｜ 状态：已报告
  - 设置：两个预注册设计，每臂 96 与 126 会话，冻结 Qwen3-Coder-480B 读者
  - 结果：解决率上未检测到存储延续效应；第二设计在 3/7 实例处触发预注册 STOP，p=0.77
  - 判断：编码领域记忆主张限定为知识时效性，不是解决率
- **纵向自审（持续巩固存储 vs 一次性重抽取）** ｜ 状态：已报告
  - 设置：预注册纵向自审，n=1 案例研究
  - 结果：未检测到持续巩固存储的优势
  - 判断：论文自述为未检测到优势的零结果

分析：论文的消融证据呈现明显的分层。L1 承载头条单元；L2 只有 L2a（覆盖组上的确定性计数正确性）测得为正，L2b（高阶语义合成、趋势抽象、跨领域模式迁移、多读者迁移、下游基准提升）已实现但未被任何单元确立；L3 的事实 LoRA V1 分布外失败，而重放干扰线承载该层机制验证的正结果。论文明确说，L2 与 L3 在 BEAM-10M 与 LongMemEval-S 上的零结果“既不确立也不证伪”这些层的一般架构必要性，因为当前基准可能没有触及 CLS 理论赋予它们的长时程功能。六个检索侧干预全部约 0pp，把瓶颈定位到上游摄入或下游读者组合。

**论文自述局限**

- 长上下文结果依赖已知结构的基准：BABILong 与 RULER 是模板构造，BABILong 摄入抽取器适配其事件词表，读者输入在每个长度下都很小。
- 百万 token 匹配比较只用一个读者和 90 个问题；10M BEAM 比较用 20 个非弃答条目和单次前沿运行；前沿阶梯每单元 5 到 30 个不同条目，只够看方向。
- 前沿阶梯的判官是 Sonnet 4.6，与 Opus 4.7 同族，这一混淆被检查但未消除。
- 窗口内等预算下 Sapience 与强 RAG 基线打平；写序优势只对朴素相关性 RAG，不对顺序感知 RAG。
- 权重结果限定在一个包络内：≤8B 参数 4-bit 模型、LoRA、两阶段序列而非长更新流、除真实 git 历史外为合成仪器、每单元三个种子；每个重放剂量来自单种子搜索并披露为暂定；获取非劣性边界是数据检查后选的 5pp。
- 72B 扩展带梯度裁剪不对称与固定负载混淆，论文不声称效果如何随规模扩展。
- 前沿快照（claude-opus-4-7、gpt-5.5-2026-04-23、gemini-3.1-pro-preview）在 2026 年 4 到 6 月是当前版本，其后继未被重新评估，多跳崩溃是否持续未测。
- 有序历史（轨迹）查询是已声明弱点：深链上约 0%，而当前状态 96–100%。
- 多数检索机制结果只依赖一个读者；只有 RULER、Wikipedia 修订网格和 BEAM-60 交换有第二个读者。
- 预注册是内部的（带日期、哈希锁定、数据收集前提交），没有外部时间戳注册。
- 温度 0 抽取不是确定性的：测得重抽翻转率在 Sapience 载荷臂为 4.2% [1.9, 8.8]，全读臂在判官下 18.1%、官方评分器下 9.7%。
- 论文不声称在纯皮层任务上与读者打平；HumanEval、MATH、GPQA 短提示打平不是其主张。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 读者固定时，约 700 token 存储选出的事实把 1M token 三跳准确率从 34.4% 抬到 66.7%（n=90，配对），大部分增益来自摄入时的事实抽取而非选择。
- 在一个基准上，选择从 2M 到 1B token 历史保持约 82%（2M–10M 三个种子，每尺度每种子 n=100），读者输入始终低于 700 token。
- 窗口内 RULER 128K 的 11 个检索类任务上，选择与全上下文阅读打平（一个匹配读者）并在全响应上领先（第二个读者 +3.9 点，95% CI [+1.6, +6.2]），但打平依赖读者。
- 回答时从 current(S) 出发在真实 Wikipedia 修订历史上比朴素相关性检索高 +40.4pp；顺序感知基线可追平，所以主张只对朴素相关性检索。
- 从存储重放（第一阶段训练行逐字重放）在两阶段 LoRA 适配 ≤8B 模型上把遗忘减少 47.0pp [39.7, 54.0]，新领域获取非劣（点估计 +6.7pp，97.5% 单侧下界 +0.3pp 配对、−0.2pp 独立，事后 5pp 边界）。
- 仅当前值重放把被替换探针返回旧值的数量从 14/81 降到 0/81，体积匹配对照仍为 13.6%；复合当前世界准确率从 87.1% 升到 90.7%。
- 六个脑启发记忆特征全开最多损失 47.2pp P@1，按查询条件路由增益 13 到 31pp。

**结论成立的条件**

- 长上下文结论依赖模板构造的基准与适配任务事件的闭词表抽取器；读者输入在每个长度下都很小。
- 匹配比较要求两臂使用同一读者与相同设置，只有读者看到的内容不同。
- 重放结论限定在 ≤8B 4-bit 模型、LoRA、两阶段序列、三个种子；72B 扩展带裁剪不对称与固定负载混淆。
- 获取非劣性边界是数据检查后选的 5pp，论文只声称非劣加有利点估计，不声称优越。
- 窗口内打平依赖读者，论文不声称读者无关的打平。
- 写序优势只对朴素相关性检索，不对顺序感知检索。

**仍不确定或未覆盖的部分**

- 回答与学习两条结果在不同仪器上分别测量，一个存储随时间同时驱动两者的纵向运行尚未测量。
- 没有匹配的 L1/L1+L2/L1+L2+L3 堆叠消融；L2b 与 L3 的广泛迁移未被任何单元确立。
- 有序历史（轨迹）查询在深链上约 0%，是已声明弱点。
- LongBench v2 上是无法解决的零结果；多会话编码在解决率上未检测到记忆效应。
- 前沿快照的后继模型未被重新评估，多跳崩溃是否持续是预测而非测量。
- 多数检索机制结果只依赖一个读者；预注册是内部的，无外部时间戳。
- Plain retrieval 比较的三次抽取逐字节相同，更多条目不会改变该比较的不确定性轴。

> **带走一句话**
>
> 这篇论文最扎实的贡献不是“存储比窗口强”，而是把长上下文失败定位到角色保持的组成事实访问，并用一个版本化存储同时给出回答时与学习时的当前值纪律——但增益主要来自摄入抽取，且两条线尚未在同一纵向系统里合测。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.1 第 2 段 — “Given about 700 tokens selected by the store, the reader answered 66.67% [56.4, 75.6]. Given the raw window of about 959K tokens, the same reader answered 34.44% [25.5, 44.7].” 支持：同一读者下，存储选择把 1M token 三跳准确率从 34.4% 抬到 66.7%。
- **[S2]** §4.1 第 3 段 — “It scores 60.0% (54/90), against 66.7% (60/90) for the store, a difference of +6.7pp [ $-3.3$ , +16.7] that the study cannot separate from zero (McNemar 13 vs 7, $p=0.26$ ).” 支持：增益主要来自摄入时的事实抽取，而非在抽取事实之间的选择。
- **[S3]** §4.3 第 1 段 — “Over three corpus seeds and 264 paired items the store’s payload scores 95.8 against 93.9 for full-context reading, a paired difference of +2.0 [ $-0.8$ , +4.7] on the full response” 支持：窗口内 RULER 128K 上选择与全上下文阅读打平，且依赖读者。
- **[S4]** §5 第 2 段 — “Sapience beats naive relevance retrieval by +40.4pp (McNemar $b=0$ , $c=40$ ).” 支持：回答时从 current(S) 出发在真实 Wikipedia 修订历史上比朴素相关性检索高 +40.4pp。
- **[S5]** §6 第 4 段 — “The pooled item-cluster bootstrap reduction is 47.0pp [39.7, 54.0], with per-seed McNemar $p<0.001$ .” 支持：从存储重放把两阶段 LoRA 适配的遗忘减少 47.0pp。
- **[S6]** §7 第 2 段 — “Under generic replay 14 of 81 superseded probes across three seeds returned the old value. Under replay restricted to the facts the store marks current, none did (0/81;” 支持：仅当前值重放把被替换探针返回旧值的数量从 14/81 降到 0/81。
- **[S7]** §2.4 第 1 段 — “a lesion study found that turning all six features on as universal multipliers costs up to 47.2pp of P@1, while per-query conditional routing gains +13 to +31pp by category, which is what motivates the router.” 支持：海马特征栈全开有代价，按查询条件路由是高杠杆点。
- **[S8]** §9.2 — “Six independent retrieval-side interventions failed to move the BEAM-10M held-in aggregate: cross-encoder rerank, active reader-driven multi-pass retrieval, a CoT plan-first prompt, Haiku-driven query expansion, a KO-importance prerank, and self-consistency voting, all at ${\sim}$ 0pp net.” 支持：六个检索侧干预全部约 0pp，瓶颈不在检索集或重排层。
- **[S9]** §9.1 第 1 段 — “We do not present a single stacked L1 / L1+L2 / L1+L2+L3 ablation table on BEAM-10M held-in, because no matched stacked ablation has been run:” 支持：没有匹配的堆叠消融，论文自述为未来工作。
- **[S10]** §12 第 1 段 — “The long-context results rest on benchmarks with known structure. BABILong and RULER are template-built, the BABILong ingest extractor is adapted to its event vocabulary, and the reader’s input stays small at every length.” 支持：长上下文结论依赖模板构造基准与适配任务事件的抽取器。
- **[S11]** §12.1 第 2 段 — “V7 scores 16.7% and V8 8.3% on BEAM-10M against 96–100% in-distribution (supervised-LoRA overfitting; a reader swap recovers only ${\sim}$ 4pp),” 支持：L3 事实 LoRA V1 分布外不迁移。
- **[S12]** §12.1 第 6 段 — “On this cell our retrieval arm is statistically indistinguishable from answering with no document at all across all 306 items (44.1% versus 43.1%, paired difference $+1.0$ pp, 95% CI $-4.3$ to $+6.3$ , exact McNemar $p=0.81$ ;” 支持：LongBench v2 上是无法解决的零结果。
- **[S13]** §2.2 公式 (1) — “| $\mathrm{current}(S)\;=\;\{\,k\in S\;:\;\mathrm{invalid}(k)=\varnothing\;\wedge\;k\notin\mathrm{targets}(E_{\mathrm{sup}})\,\},$ | (1)” 支持：current(S) 的定义：未被标记失效且不是任何 supersedes 边目标的单元集合。
- **[S14]** §4.2 第 1 段 — “At 1B tokens it is 82.0% [74.3, 89.0] on $n=100$ items, inside the pre-registered band.” 支持：选择在 1B token 历史下保持约 82%。
- **[S15]** §6 第 5 段 — “At a 5pp margin chosen after data inspection, the one-sided 97.5% lower bound on the acquisition difference is $+0.3$ pp (point estimate $+6.7$ pp).” 支持：重放不损害新领域获取，但非劣性边界是事后选的 5pp，只声称非劣加有利点估计。
- **[S16]** §12.1 第 8 段 — “The frontier snapshots evaluated here (claude-opus-4-7, gpt-5.5-2026-04-23, and gemini-3.1-pro-preview) were the current releases at measurement time (April–June 2026).” 支持：前沿快照的后继模型未被重新评估，多跳崩溃是否持续未测。

**论文自述局限**

- 长上下文结果依赖已知结构的基准：BABILong 与 RULER 是模板构造，BABILong 摄入抽取器适配其事件词表，读者输入在每个长度下都很小。
- 百万 token 匹配比较只用一个读者和 90 个问题；10M BEAM 比较用 20 个非弃答条目和单次前沿运行；前沿阶梯每单元 5 到 30 个不同条目，只够看方向。
- 前沿阶梯的判官是 Sonnet 4.6，与 Opus 4.7 同族，这一混淆被检查但未消除。
- 窗口内等预算下 Sapience 与强 RAG 基线打平；写序优势只对朴素相关性 RAG，不对顺序感知 RAG。
- 权重结果限定在 ≤8B 参数 4-bit 模型、LoRA、两阶段序列、除真实 git 历史外为合成仪器、每单元三个种子；每个重放剂量来自单种子搜索并披露为暂定；获取非劣性边界是数据检查后选的 5pp。
- 72B 扩展带梯度裁剪不对称与固定负载混淆，论文不声称效果如何随规模扩展。
- 前沿快照在 2026 年 4 到 6 月是当前版本，其后继未被重新评估，多跳崩溃是否持续未测。
- 有序历史（轨迹）查询是已声明弱点：深链上约 0%，而当前状态 96–100%。
- 多数检索机制结果只依赖一个读者；只有 RULER、Wikipedia 修订网格和 BEAM-60 交换有第二个读者。
- 预注册是内部的（带日期、哈希锁定、数据收集前提交），没有外部时间戳注册。
- 温度 0 抽取不是确定性的：测得重抽翻转率在 Sapience 载荷臂为 4.2% [1.9, 8.8]，全读臂在判官下 18.1%、官方评分器下 9.7%。
- 论文不声称在纯皮层任务上与读者打平；HumanEval、MATH、GPQA 短提示打平不是其主张。

**建议后续验证**

- 在同一个纵向系统中让一个版本化存储同时驱动回答与学习，跨多次更新测量两条线是否互相干扰。
- 补跑匹配的 L1/L1+L2/L1+L2+L3 堆叠消融，使用同一读者与样本配置。
- 在非模板构造的真实长文本基准上复现 1M token 匹配比较，并换用更多读者。
- 用当前前沿模型（快照的后继）重测多跳崩溃是否持续。
- 在更多模型家族与更大规模上验证仅当前值重放的效果，并做多种子剂量搜索而非单种子。
- 为有序历史（轨迹）查询实现论文提到的具体修复并测量。
- 在 LongBench v2 上使用能区分主层级的仪器重测检索臂与无文档的对比。
- 对 L2b（高阶语义合成、趋势抽象、跨领域模式迁移）设计隔离基准。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51130/fig-01.png)

*图 1：Figure 1: The system as one data flow. Write path (left): observations pass the write gate and become typed units in the store; a key collision adds a supersedes edge; the old value is kept as evidence but leaves $\mathrm{current}(S)$ (Eq. 1 ). The aggregation gate (L2) materializes cross-episode aggregates at write time. Read path (right): the router selects a path, retrieval returns ${\sim}20$ current units ( ${\sim}700$ tokens) with iterative bridge-following for multi-hop queries, and the substitutable reader composes the answer. Bottom (L3): the same units, rendered as a replay corpus, are interleaved into weight adaptation on a consolidation schedule. One substrate serves reading and learning. ｜ 出处：https://arxiv.org/html/2612.51130v1/figures/fig_dataflow_2026-08-10.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51130/fig-02.png)

*图 2：Figure 2: BABILong qa3 accuracy against stored-history size. Sapience (Sonnet 4.5 reader) holds 83 to 87% from 4K to 1M tokens ( $n=100$ per point) and about 82% at 2M, 5M and 10M tokens (3 seeds, $n=300$ /scale); the reader’s input stays bounded at every scale, so the line reflects selection, not reading over the raw history. Frontier models on their own decline over 4K to 256K on cells of 5 to 30 distinct items (direction only); the dark line is Sonnet 4.5 on the raw window (74.0/58.0/57.6% at 4K/64K/128K; the plotted 128K value is the lower of two temperature-0 draws, the locked cell being 65.0%), and the 1M diamond is Sonnet 4.6 on the raw window at 31.1% (28/90, an earlier run, June 2026; the later matched run in the text scores 31/90 = 34.4% on the same 90 items). The panel title refers to selection past the window, not to reasoning over raw tokens. The right panel is a different task family, BEAM-10M forward growth: Sapience 45.0% non-abstention ( $n=20$ unique items, Wilson [25.8, 65.8]) against 0/20 ([0, 16.1]) for the same reader over the ${\sim}$ 1M-token head of the 10M history (single run); on all 24 held-in items, crediting correct abstentions, the paired count is 9 against 2 ( $p=0.065$ ). Full caption and per-point provenance in Supplementary Section . ｜ 出处：https://arxiv.org/html/2612.51130v1/figures/fig_scale_primary_2026-09-24.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51130/fig-03.png)

*图 3：Figure 3: Replay from the store (the phase-1 training rows, replayed verbatim) prevents forgetting through the replayed content. Left shows the share of first-domain facts, answered correctly before second-domain training, that are lost after it (Qwen2.5-7B, $n=256$ pooled over 3 seeds, 95% intervals). Sequential training (armA) forgets 85.2%. Replay (armB) forgets 9.8%. The two replay-off controls, one matched on new-domain training (C1) and one on total optimizer steps (C2), return forgetting to the sequential level. The number above each bar is acquisition of the second domain, matched across conditions. Right: reduction in forgetting relative to sequential training on the primary test, a second model family, a second domain pair and a real git-history corpus (three seeds each; 95% intervals on the first three, the real-corpus bar descriptive with no interval). Acquisition was non-inferior at a post-hoc 5pp margin on the first two tests, at parity in point estimate on the domain-pair test ( $-0.7$ pp) with too few items to certify non-inferiority, and within overlapping intervals on the real corpus. ｜ 出处：https://arxiv.org/html/2612.51130v1/figures/fig_l3_retention_2026-08-09.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51130/fig-04.png)

*图 4：Figure 4: The L3 scale ladder at fixed knowledge load ( $L_{0}=720$ facts, byte-identical pharma $\to$ deepsea instrument, Qwen2.5-Instruct-4bit, stock learning rate $1\times 10^{-4}$ at every rung, 3 seeds per rung including the 72B rung). Left: arm-A (sequential-SFT) conditional forgetting of domain-1 knowledge, with item-cluster-deflated Wilson 95% intervals, the conservative test, since the same ${\sim}97$ items recur across seeds. The ladder is one resolved step, not a slope : 7B separates from every larger rung, while 14B, 32B and 72B are mutually indistinguishable and no ordering among them is claimed, which is why no line is drawn through them. The single resolved step (7B $\to$ 14B) is itself acquisition-confounded: the 14B rung acquires the new domain significantly less. The 72B marker is open because gradient clipping required for training stability at that scale was retained while the smaller rungs ran unclipped, making that point a lower bound on the stock recipe. Right: arm-A domain-2 acquisition per rung (Wilson 95%), the check that a lower forgetting rate is not bought by learning less; the 72B rung acquires more than the 7B rung while forgetting substantially less, which is what makes 7B-versus-72B the cross-rung comparison we rely on. Load is held fixed while capacity grows roughly tenfold, so the whole ladder carries a load-to-capacity confound; we do not extrapolate beyond 72B. ｜ 出处：https://arxiv.org/html/2612.51130v1/figures/fig_l3_ladder_2026-08-11.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
