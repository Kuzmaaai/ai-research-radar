# Large Language Model-Empowered Co-Evolutionary Model Merging for Neural Vehicle Routing Solvers

> 单篇精读 · SINGLE

**核心主张：**用LLM进化合并算法、双角色种群进化源模型，协同合成多任务VRP通用神经求解器。

- 作者：Zikang Yu、Jiahai Wang、Jinbiao Chen、Zhanhong Fang、Junyi Luo、Yi Chen
- 机构：未注明
- 发布时间：2026-12-27
- 来源：arXiv preprint · cs.NE
- 方向：Agentic AI / LLM 基础
- 任务：Agentic AI · arXiv cs.NE
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.43551v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

车辆路径问题（VRP）是物流、交通、制造等场景的核心组合优化问题，但它是NP-hard的，传统精确求解器和启发式算法难以同时兼顾计算效率与解质量。神经组合优化（NCO）用训练好的神经求解器通过学到的构造式启发式快速生成高质量解，成为有前景的替代路线。

现实中的路径应用很少只对应单一问题设定：系统往往要同时处理CVRP、开放路径（OVRP）、带回程（VRPB）、带时长限制（VRPL）、带时间窗（VRPTW）等多种变体，每种变体施加不同约束并诱导出性质不同的策略。这暴露出NCO的一个根本两难：如何平衡专业化与泛化。

论文值得读的地方在于，它没有继续在“多任务联合训练”这条老路上加码，而是把模型合并（model merging）引入NCO：不重新训练，直接组合多个已微调专家的参数来合成通用模型。但作者同时指出，现有合并方法直接搬到NCO上并不平凡，这正是本文要回答的问题。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

本文属于神经组合优化（NCO）与模型合并、LLM驱动算法设计的交叉线，任务类型是Agentic AI / arXiv cs.NE。它要完成的具体任务是：给定一组在M个VRP变体上分别微调得到的专家模型，合成一个能同时处理这M个变体的通用神经求解器，且不进行联合重训练。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 预训练NCO模型θ0，以及在M个VRP变体上分别微调的专家模型集合E={θ0,θ1,…,θM}；任务集合T={T1,…,TM} |
| 输出 | 合并后的通用模型θ_merged=h(θ0,θ1,…,θM)，其中h是参数级合并函数，保持模型架构不变 |
| 成功标准 | 在五个VRP变体（CVRP、OVRP、VRPB、VRPL、VRPTW）的测试集上，相对PyVRP最优解的平均最优性间隙（gap）更低；并考察跨规模、跨基准、跨骨干的泛化与效率 |

论文在预备知识中明确：模型合并的目标是合成θ_merged∈R^d，通过组合专家模型参数实现，通常以预训练模型作为参数空间的共享参考点。与梯度下降式的参数优化不同，h通常被设计为直接的代数计算（例如平均）。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在两个地方。第一是“怎么合并”：静态方法依赖预定义的算术规则，隐含假设参数空间线性兼容，而NCO模型对扰动敏感，这个假设并不总成立；动态方法虽然迭代优化，但用的是手工设计的进化算子，难以适应不断演化的NCO模型种群。第二是“合并什么”：静态方法的专家集固定、无法改进；动态方法只进化单一通用种群，按平均适应度选择，选择压力会把种群推向同质化，侵蚀处理不同VRP变体所需的差异化能力。

**既有路线及其局限**

- 单任务专家：为每个VRP变体训练专用模型，性能高，但训练与部署成本高，且零跨任务灵活性。
- 多任务学习（MTL，如RF-TE、POMO-MTL）：追求统一通用模型，但常受负迁移影响，冲突的优化信号导致性能相对专家受损。
- 静态模型合并（Task Arithmetic、Dare Ties、PCB、Wudi）：按预定义算术规则一步合并，依赖参数空间线性兼容假设，专家集固定不可改进。
- 动态模型合并（Model Swarm、Genome）：迭代优化参数，但依赖手工进化算子，且通常只进化单一通用种群、按平均适应度选择，可能丢失任务特异能力。
- LLM用于优化：已有工作做直接求解、启发式设计、自动建模，但往往忽视成熟NCO模型中蕴含的优化知识。

> **缺口一句话**
>
> 现有模型合并方法在NCO上同时缺两样东西：能随源模型演化而自适应的合并算法（怎么合并），以及能保住任务特异能力的源模型种群（合并什么）。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改这两个环节而不是别的？论文把合并效果归结为两个关键决定因素：合并算法（how to merge）和源模型（what to merge）。既然现有方法的系统性缺陷恰好落在这两处——手工规则不适应性、单角色种群同质化——那么改动就应该直接对准这两处，而不是去改NCO骨干网络或重新设计训练目标。

借力点是LLM的代码生成与逻辑推理能力，加上进化搜索的无梯度探索框架。作者把算法设计当作可执行代码上的优化问题：LLM作为进化算子生成合并程序，程序直接在模型参数上操作，从而把LLM的通用代码能力与NCO模型的领域求解能力桥接起来。同时，用任务级NCO目标信号维护一个双角色种群（任务对齐专家池+全局通用模型），把“专家保留”与“通用优化”解耦。

> **改动逻辑**
>
> 两个空间协同进化形成闭环：更好的合并算法更有效地整合源模型，产出精英模型；精英模型又成为未来算法发现的更高质量原材料。算法进化用任务级边际贡献（互补性）选择，模型进化用任务级目标做双角色更新，二者互相提供改进信号。

> **代价与适用边界**
>
> 代价：LLM生成算法带来额外离线计算开销（论文结论中明确自述）；动态方法和CEMM都需要验证样本做进化迭代。适用边界：方法针对的是“已有多个任务专家、想不重训练地合成通用模型”的NCO场景；论文实验覆盖五个VRP变体、两个NCO骨干（RF-TE、POMO-MTL），材料未报告其他问题域或更大规模变体上的验证。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

CEMM（LLM-Empowered Co-Evolutionary Model Merging）是一个协同进化合并算法与源模型的框架。它同时做两件事：在算法空间，用LLM生成可执行的合并程序，并按任务级边际贡献选择；在模型空间，用任务级NCO目标维护双角色种群，把专家保留与通用模型优化解耦。下面按输入到输出讲清流程。

*方法输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 初始化 | 预训练NCO模型θ0；在M个VRP变体上分别微调的专家模型 | 初始全局通用模型（θ0）+任务对齐专家池；初始算法种群（N个由LLM生成的合并程序） |
| 每轮进化 | 当前算法种群、当前双角色模型种群、验证集 | t个新合并算法；由这些算法合成并评估的合并模型；更新后的算法种群与模型种群 |
| 推理 | 进化后的全局通用模型（或按互补性选出的top-k模型） | 各VRP变体的路径解；通用推理或集成推理两种模式 |

**操作步骤**

1. **初始化算法种群与模型种群**：用LLM提示生成N个初始合并算法个体，每个个体是(d,c)对：d是自然语言描述，c是可执行程序。模型侧以预训练模型为初始全局通用模型，以各任务微调模型为任务对齐专家，组成双角色种群。论文在优化开始时还把静态方法作为种子输入以引导启发式设计。
2. **LLM交叉与变异生成新算法**：每轮通过LLM-based crossover和mutation生成t个新个体，父代按排名轮盘机制采样，选择概率p(r)随排名r下降。四种动作：E1种群级创新、E2算法交叉、M1结构变异、M2超参数精调。
3. **执行合并并评估**：每个算法h在当前源模型种群E上执行，合成θ_merged=h(E)，然后在每个任务Tm上评估，性能用相对传统求解器的最优性间隙量化。算法适应度定义为各任务间隙的平均值。
4. **互补性驱动的算法选择**：按式(1)计算候选算法相对已选集合S的边际贡献Δ(h|S)，顺序选择：先用最佳适应度算法初始化S，之后每步加入使Δ最大的候选；当没有候选带来正改进时回退到按适应度升序补齐，直到达到目标存活规模。
5. **双角色模型更新**：合并模型在所有任务上评估后：若在任务Tm上优于当前专家，则替换专家池中的θm；若平均性能更优，则替换全局通用模型。专家池严格保留每个任务的精英模型，通用模型持续吸收专家特质。
6. **推理**：通用推理用全局通用模型解所有任务，优先部署效率；集成推理按式(1)的互补性准则选出top-k模型生成候选解并取最优，与Genome+对齐。

**公式**

```text
Δ(h|S) = (1/M) Σ_{m=1}^{M} max( (min_{s∈S} gap_s^m − gap_h^m) / (min_{s∈S} gap_s^m + ε), 0 )
```

**白话：**白话解释：对每个任务m，看候选算法h的间隙gap_h^m比已选集合S中最好的间隙min_{s∈S} gap_s^m好多少，用后者做归一化，只保留正改进（max(·,0)），再对M个任务取平均。ε=10^{-6}是数值稳定常数。整体含义：一个算法只有在某些任务上补上了当前集合的短板，才被优先选入，从而避免选出一堆只在同一任务上强的冗余策略。

**公式**

```text
fitness_i = (1/M) Σ_{m=1}^{M} gap_i^m
```

**白话：**白话解释：算法i的适应度是它在M个任务上产生的合并模型的平均最优性间隙，间隙越小越好。这是算法质量的评估口径，也是互补性选择回退时的排序依据。

> **贯穿例子：一次迭代里发生了什么**
>
> 假设当前双角色种群有1个全局通用模型和5个任务专家（对应CVRP、OVRP、VRPB、VRPL、VRPTW），算法种群有N=5个合并程序。本轮LLM按排名轮盘采样父代，生成t=20个新算法。对每个新算法h：先执行θ_merged=h(E)得到一个合并模型，再在五个任务的验证集上算间隙，得到fitness_i。接着做互补性选择：先选平均间隙最小的算法进S；再看其余候选，若某算法在VRPTW上把间隙从当前S的最好值明显压低，它的Δ(h|S)就大，被优先加入；若所有候选都没有正改进，就按适应度升序补齐。最后，每个合并模型按双角色规则更新：若它在OVRP上优于当前OVRP专家，就替换该专家；若平均间隙优于全局通用模型，就替换通用模型。下一轮LLM看到的是更新后的模型种群，生成的合并程序会针对这些新参数。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：五个VRP变体（CVRP、OVRP、VRPB、VRPL、VRPTW），两个NCO骨干（RF-TE和POMO-MTL），规模n=50和n=100。测试集为1,000个随机生成实例，另有CVRPLib基准实例。基线包括传统求解器PyVRP、多任务学习（RF-TE、POMO-MTL）、静态合并（Task Arithmetic、Dare Ties、PCB、Wudi）和动态合并（Model Swarm、Genome、Genome+）。CEMM用GPT-4o生成合并算法，种群规模N=5，每轮生成t=20个新算法，最多30轮，即最多600次模型合并步骤。所有神经模型采用greedy rollout加×8实例增强；CEMM+用k=3的集成推理。

*主结果（RF-TE骨干，n=50，1,000测试实例，最优性间隙%）*

| 方法 | CVRP | OVRP | VRPB | VRPL | VRPTW |
| --- | --- | --- | --- | --- | --- |
| Expert model | 1.174 | 2.594 | 2.938 | 1.381 | 2.002 |
| RF-TE | 1.268 | 2.669 | 3.013 | 1.517 | 2.071 |
| Task Arithmetic | 1.259 | 2.745 | 3.041 | 1.424 | 2.200 |
| Dare Ties | 1.221 | 2.938 | 3.103 | 1.382 | 2.190 |
| PCB | 1.195 | 2.839 | 2.957 | 1.429 | 2.177 |
| Wudi | 5.328 | 7.240 | 10.031 | 4.880 | 2.516 |
| Model Swarm | 1.267 | 2.675 | 2.962 | 1.456 | 2.229 |
| Genome | 1.255 | 2.609 | 2.974 | 1.397 | 2.244 |
| CEMM | 1.184 | 2.534 | 2.853 | 1.414 | 2.187 |
| Genome+ | 1.142 | 2.411 | 2.789 | 1.282 | 2.119 |
| CEMM+ | 0.886 | 2.243 | 2.572 | 1.086 | 1.716 |

数字解读：在单模型通用求解器中，CEMM在n=50和n=100两个规模上都取得最低平均间隙；它甚至在OVRP和VRPB（n=50）以及CVRP（n=100）上超过对应专家。相比之下，SOTA合并方法Genome在n=100时平均间隙高于RF-TE，且未能超过任何对应专家，这支持了作者“现有合并方法不能平凡迁移到NCO”的动机。采用集成推理后，CEMM+进一步提升并持续优于Genome+。在POMO-MTL骨干上（图2），CEMM也一致取得最佳表现。

> **读数字前先看条件**
>
> 这些数字是在特定条件下得到的：RF-TE骨干、1,000个随机生成测试实例、greedy rollout加×8实例增强、CEMM用GPT-4o、N=5、最多30轮。CEMM+的集成推理用k=3模型，rollout预算约为单模型的三倍；论文在附录E.4用×24增强匹配专家预算后，CEMM+仍以1.701%对1.826%优于专家，说明增益不只是rollout更多。但表2中CEMM+的测试时间（3s/4s）也高于单模型（1s），部署时需权衡。

> **证据：**[证据 S1] [证据 S2] S1支持“CEMM在单模型通用求解器中取得最低平均间隙并超过部分专家”的结论；S2支持“Genome在n=100时不如RF-TE且未超过任何专家”的动机性观察。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **CEMM w/o Co-Evo** ｜ 状态：已报告
  - 设置：用Genome的手工交叉与变异算子替换LLM生成的合并程序，保留双角色模型进化
  - 结果：平均间隙从2.034%升至2.100%
  - 判断：自适应算法进化有贡献
- **CEMM w/o Dual-Role** ｜ 状态：已报告
  - 设置：用按平均性能选择的单角色模型种群替换分开的专家与通用模型更新
  - 结果：平均间隙升至2.081%
  - 判断：进化中保留任务特异能力重要
- **CEMM w/o CDS** ｜ 状态：已报告
  - 设置：保留其他组件，用基于适应度的选择替换互补性驱动算法选择
  - 结果：平均间隙升至2.089%，五个任务中四个比CEMM差，仅VRPL略好（1.381%对1.414%）
  - 判断：仅按平均适应度选择可能偏向集中在特定任务的增益，互补性选择保留任务级不同优势
- **LLM选择（不同LLM的鲁棒性）** ｜ 状态：已报告
  - 设置：n=50下用Gemini-3.1-flash-lite-preview、GPT-4o、DeepSeek-V3.2三种LLM生成算法
  - 结果：平均间隙分别为2.042%、2.034%、2.031%，均低于Genome的2.096%
  - 判断：核心有效性在不同LLM间稳定，但生成算法质量随LLM能力变化
- **跨骨干迁移** ｜ 状态：已报告
  - 设置：把在RF-TE上发现的合并算法1原样应用到POMO-MTL骨干，不再搜索
  - 结果：平均间隙2.219%，优于所有对比的静态合并方法
  - 判断：发现的合并策略有跨NCO架构迁移的潜力
- **跨规模OOD泛化** ｜ 状态：已报告
  - 设置：用n=100得到的模型在n=200实例上评估
  - 结果：CEMM平均间隙7.228%对Genome 7.558%；CEMM+ 6.335%对Genome+ 6.833%
  - 判断：CEMM模型有更强的跨规模泛化潜力
- **匹配推理预算** ｜ 状态：已报告
  - 设置：专家从×8增强提升到×24以匹配CEMM+的三模型rollout预算
  - 结果：CEMM+平均间隙1.701%对专家1.826%
  - 判断：增益不只是因为评估了更多rollout
- **路由结构探测分析** ｜ 状态：已报告
  - 设置：在最终编码器嵌入上训练探针，预测两个客户节点是否属于同一最优路径，20,000个标注节点对，报告AUC
  - 结果：CEMM平均AUC 0.907，与专家持平，明显优于Genome的0.752；各变体与专家差距至多0.003
  - 判断：CEMM合并后保留了VRP特定的路径结构知识
- **LLM生成算法本身的消融（如去掉LLM、只用随机程序）** ｜ 状态：材料缺失
  - 设置：材料未提供该实验
  - 结果：材料未报告
  - 判断：现有材料不足以判断是否存在该消融
- **组件消融在n=100或其他骨干上的重复** ｜ 状态：未报告
  - 设置：论文消融仅在RF-TE、n=50上做
  - 结果：材料未报告其他设定下的消融
  - 判断：消融结论的跨规模、跨骨干稳健性未验证

分析：三个消融都使平均间隙变差，说明自适应算法进化、双角色模型进化、互补性选择三者互补。值得注意的是w/o CDS在VRPL上反而略好（1.381%对1.414%），作者据此指出仅按平均适应度选择可能偏向集中在特定任务的增益，而互补性选择保留任务级不同优势、整体更好。不同LLM的对比显示GPT-4o略优于Gemini、略逊于DeepSeek，但三者都低于Genome，说明核心有效性不依赖单一LLM。跨骨干迁移和跨规模OOD结果支持发现的合并策略有一定泛化潜力，但材料只报告了算法1这一例的迁移。

**论文自述局限**

- 进化过程依赖LLM生成算法，带来额外的离线计算开销（结论中明确自述）。
- LLM驱动的进化过程可能增加财务成本并引发碳排放相关的可持续性担忧（附录F更广泛影响中自述）。
- 未来工作将研究更高效的进化方法（结论中自述）。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- CEMM在五个VRP变体、两个NCO骨干上优于多任务学习和SOTA模型合并方法，并在若干设定下超过任务特定专家。
- LLM生成的合并程序加互补性选择，比手工进化算子（w/o Co-Evo）和仅按适应度选择（w/o CDS）更好。
- 双角色种群比单角色平均适应度种群（w/o Dual-Role）更好。
- 集成推理（CEMM+）进一步提升性能，且在匹配rollout预算后仍优于专家。
- 合并后的模型保留了VRP路径结构知识（探测AUC与专家持平，明显高于Genome）。

**结论成立的条件**

- 实验基于RF-TE和POMO-MTL两个骨干、五个VRP变体、n=50和n=100的随机生成实例及CVRPLib基准。
- CEMM使用GPT-4o，种群规模N=5，每轮t=20，最多30轮；动态方法和CEMM都需要验证样本做进化迭代。
- 所有神经模型用greedy rollout加×8实例增强；CEMM+用k=3集成推理，测试时间高于单模型。
- 消融仅在RF-TE、n=50上报告；跨骨干迁移只报告了算法1一例。

**仍不确定或未覆盖的部分**

- LLM生成算法本身的消融（如去掉LLM、只用随机程序）在材料中未报告。
- 消融结论在n=100或其他骨干上的稳健性未报告。
- LLM离线开销的具体数值、与动态基线在相同时间预算下的详细曲线数值，材料只给出定性描述和图3。
- 跨骨干迁移只验证了一个算法，是否所有发现的合并策略都能迁移未知。
- 更大规模（如n=200以上）和更多VRP变体上的表现材料未报告。

> **带走一句话**
>
> 在NCO里做模型合并，关键不是找一条更好的固定合并规则，而是让合并规则和源模型一起进化：LLM负责“怎么合并”的自适应搜索，双角色种群负责“合并什么”的能力保留。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §Main Results (To Q1) 第1段 — “Among single-model generalists, CEMM achieves the lowest average gap at both problem scales.” 支持：CEMM在单模型通用求解器中取得最低平均间隙
- **[S2]** §Main Results (To Q1) 第1段 — “In contrast, Genome, the SOTA model merging method, yields a higher average gap than RF-TE at n=100 and fails to surpass any corresponding expert” 支持：现有合并方法不能平凡迁移到NCO的动机
- **[S3]** §Ablation Study (To Q4) 第2段 — “Without the co-evolution mechanism (w/o Co-Evo), the average gap increases from 2.034% to 2.100%, demonstrating the benefit of adaptive algorithm evolution.” 支持：自适应算法进化的贡献
- **[S4]** §Ablation Study (To Q4) 第2段 — “The w/o Dual-Role variant increases the gap to 2.081%, supporting the importance of preserving task-specific expertise during evolution.” 支持：双角色种群保留任务特异能力的重要性
- **[S5]** §Ablation Study (To Q4) 第2段 — “Fitness-only selection (w/o CDS) also increases the average gap to 2.089% and performs worse than CEMM on four of the five tasks, despite a slight improvement on VRPL.” 支持：互补性选择优于仅按平均适应度选择
- **[S6]** §Conclusions 第1段 — “A current limitation is that the evolutionary process relies on LLMs for algorithm generation, which incurs additional offline computational overhead.” 支持：论文自述局限：LLM带来额外离线计算开销
- **[S7]** §Experiments 第2段 — “Two representative multi-task VRP backbone models, RF-TE (Berto et al. 2025) and POMO-MTL (Liu et al. 2024a), are employed.” 支持：实验使用两个NCO骨干
- **[S8]** §Experiments 第6段 — “CEMM employs GPT-4o as the LLM model to generate merging algorithms.” 支持：CEMM使用GPT-4o生成合并算法
- **[S9]** §Experiments 第6段 — “the population size is set to $N=5$ , and $t=20$ new algorithms are generated per iteration for a maximum of 30 iterations, resulting in up to 600 model merging steps.” 支持：进化设置：N=5、t=20、最多30轮、最多600次合并步骤
- **[S10]** §Experiments 第7段 — “For all neural models, we adopt greedy rollout with $\times$ 8 instance augmentation (Berto et al. 2025).” 支持：推理设置：greedy rollout加×8实例增强
- **[S11]** §Experiments 第7段 — “Aligning with Genome+, CEMM+ employs ensemble inference with $k=3$ .” 支持：CEMM+使用k=3集成推理
- **[S12]** §Appendix B.1 第1段 — “all three CEMM variants achieve a lower average optimality gap than the SOTA baseline, Genome.” 支持：不同LLM下CEMM核心有效性稳定
- **[S13]** §Appendix E.1 第2段 — “CEMM matches the task-specific experts in average AUC ( $0.907$ ) and clearly outperforms Genome ( $0.752$ ).” 支持：CEMM合并后保留VRP路径结构知识
- **[S14]** §Appendix E.4 第1段 — “CEMM+ outperforms the experts on all five tasks at $n=50$ , reducing the average gap from $1.826\%$ to $1.701\%$ .” 支持：匹配rollout预算后CEMM+仍优于专家
- **[S15]** §Appendix E.3 第1段 — “The average gaps decrease from 7.558% to 7.228% for single-model inference and from 6.833% to 6.335% for ensemble inference.” 支持：跨规模OOD泛化：CEMM优于Genome
- **[S16]** §Appendix E.2 第1段 — “it achieves an average gap of 2.219%, outperforming all compared static merging methods.” 支持：跨骨干迁移：发现的合并算法1在POMO-MTL上优于静态合并方法
- **[S17]** §Appendix F 第1段 — “the LLM-driven evolutionary process introduces additional computational overhead, which may increase financial costs and raise sustainability concerns due to associated carbon emissions.” 支持：论文自述局限：LLM进化带来财务成本与碳排放担忧
- **[S18]** §Methodology 第2节 第1段 — “Each individual in the algorithm population represents a complete model merging algorithm $h$ , defined as a pair $(d,c)$ .” 支持：算法个体表示为(d,c)对
- **[S19]** §Methodology 第2节 第4段 — “The fitness of algorithm $i$ is defined as the average gap across tasks: $\mathrm{fitness}_{i}=\frac{1}{M}\sum_{m=1}^{M}\mathrm{gap}_{i}^{m}$ .” 支持：算法适应度定义为各任务间隙的平均值
- **[S20]** §Methodology 第3节 第2段 — “If the merged model outperforms the current expert on task $T_{m}$ , $\forall m\in\{1,\dots,M\}$ , it replaces $\theta_{m}$ in the task-aligned expert pool.” 支持：双角色模型更新规则：专家更新
- **[S21]** §Methodology 第3节 第2段 — “If the merged model achieves superior average performance across all tasks, it replaces the global generalist.” 支持：双角色模型更新规则：通用模型更新
- **[S22]** §Introduction 第4段 — “existing approaches, whether static or dynamic, face systemic limitations in both aspects: (1) Handcrafted Merging Algorithms.” 支持：现有方法在合并算法上的系统性局限
- **[S23]** §Introduction 第4段 — “(2) Single-Role Source Models.” 支持：现有方法在源模型上的系统性局限
- **[S24]** §Experiments 第1段 — “We evaluate CEMM against multi-task learning paradigm and model-merging methods across five VRP variants.” 支持：实验覆盖五个VRP变体
- **[S25]** §Experiments 第3段 — “The test sets consist of 1,000 randomly generated instances as well as benchmark instances from CVRPLib (Uchoa et al. 2017).” 支持：测试集为1,000个随机实例加CVRPLib基准

**论文自述局限**

- 进化过程依赖LLM生成算法，带来额外的离线计算开销（结论中明确自述）。
- LLM驱动的进化过程可能增加财务成本并引发碳排放相关的可持续性担忧（附录F自述）。
- 未来工作将研究更高效的进化方法（结论中自述）。

**建议后续验证**

- 在n=100和其他NCO骨干上重复组件消融，检验w/o Co-Evo、w/o Dual-Role、w/o CDS结论的稳健性。
- 补充LLM生成算法本身的消融（如去掉LLM、用随机程序或固定模板替代），分离LLM贡献与进化搜索贡献。
- 量化LLM离线开销（调用次数、token成本、墙钟时间），并与动态基线在相同时间预算下给出完整收敛曲线数值。
- 在更多VRP变体（如带取送货、多车型）和更大规模（n=200以上）上验证CEMM的泛化。
- 验证多个LLM生成算法的跨骨干迁移，而不只报告算法1一例。
- 在真实物流/交通数据分布上评估，检验随机生成实例上的结论是否外推。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43551/fig-01.png)

*图 1：Figure 1: Overview of the proposed CEMM, which establishes a closed-loop co-evolution between the algorithm population and the model population. 1 A large language model (LLM) serves as an evolutionary operator to evolve merging algorithms, which are applied to the current model population to generate merged models. 2 The merged models are evaluated across all tasks. A merged model replaces the generalist if it achieves better average performance, or updates the corresponding expert if it improves task-specific results. 3 Merging algorithms are assessed based on the performance of their generated models, and a new generation of algorithms is selected according to a complementarity-driven selection principle. ｜ 出处：https://arxiv.org/html/2612.43551v1/CEMM_NEW.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
