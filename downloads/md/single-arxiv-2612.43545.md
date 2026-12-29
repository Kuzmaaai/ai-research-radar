# Feasibility Before Optimality: Feasibility-Aligned Policy Optimization for End-to-End LLM-Based Combinatorial Optimization

> 单篇精读 · SINGLE

**核心主张：**FAPO用双通道优势与可行目标增强，让LLM组合优化先可行再最优。

- 作者：Zikang Yu、Jinbiao Chen、Jiahai Wang、Jianpeng Zhou
- 机构：未注明
- 发布时间：2026-12-27
- 来源：arXiv preprint · cs.AI
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.AI
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.43545v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

组合优化（CO）问题广泛出现在物流、制造、医疗等现实决策场景中。论文开篇强调一个基本事实：在CO里，可行性决定一个候选解是否被允许，目标函数只在可行解之间排序质量。例如CVRP中更短的路线若违反车辆容量约束就不可用，MIS中更大的顶点集若包含相邻顶点就不可行。因此对学习型CO求解器而言，可行性不是与目标质量平级的软偏好，而是目标优化能产生实际价值的前提条件。

近期工作把大语言模型（LLM）当作端到端CO求解器：输入文本化的问题实例，直接自回归生成文本解。这种范式的吸引力在于跨问题共享同一接口、推理时不依赖问题特定建模或外部求解器调用。但同一端到端形式也暴露了训练难题：模型必须把可行性学进自己的输出分布里。论文正是围绕这一训练难题展开，提出在强化学习信号层面让可行性优先于目标质量。

这篇论文值得读的地方在于它没有去改模型结构或推理后处理，而是精准定位了GRPO训练中一个容易被忽视的机制性缺陷——优势符号与可行性错位，并给出一个改动很小、可解释性强的修复方案。对做LLM强化学习或agentic求解的读者，它提供了一个“先检查奖励归一化是否与硬约束对齐”的范例。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

论文属于“LLM作为端到端组合优化求解器”这条研究线，具体落在强化学习微调阶段：在监督微调（SFT）之后，用GRPO风格的策略优化让模型自己生成可行解。它不涉及神经CO求解器的图编码器设计，也不涉及用LLM写启发式或调用外部求解器。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 文本化的问题实例 $\phi(x)$，采用LLMCoSolver的text-attributed instance表示，Alpaca风格包装（### Instruction / ### Input / ### Response） |
| 输出 | 自回归生成的文本解 $s_x$，经问题特定解析器 $\psi_x$ 转为结构化候选 $\hat{y}_x$；不可解析视为不可行 |
| 成功标准1 | 可行性率 $\operatorname{Fea}(\mathcal{D})$：可行解占测试集比例 |
| 成功标准2 | 平均最优性间隙 $\operatorname{Gap}(\mathcal{D})$：仅在可行解上计算，越低越好 |
| 成功标准3 | 平均求解时间 |
| 评测问题 | TSP、OP、CVRP、MIS、MVC五个NP-hard问题；另在TSPLIB与CVRPLib上做泛化评测 |

成功标准的关键在于两个指标的关系：可行性率是门槛，最优性间隙只在可行解上计算。这意味着一个方法可以在可行解上间隙很低，但如果大量实例根本不可行，它作为求解器就不可靠。论文的立场是可行性优先，目标质量在可行前提下竞争。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有LLM-based CO求解器提升可行性主要有两条路线。第一条是把可行性写进训练目标，代表工作是LLMCoSolver：用GRPO，把可行性和目标质量压成一个标量奖励 $R_i=R_C(y_i)+\alpha R_O(y_i)$，再在采样组内做归一化得到优势 $A_i$。问题出在归一化：优势符号只反映样本相对组均值的高低，而不反映是否满足约束。于是可行但目标较弱的解可能拿到负优势，不可行但复合奖励高于均值的解可能拿到正优势。这种优势符号错位会引导策略更新违背“可行性优先”原则。

第二条路线是在生成后强制可行性，例如FALCON用推理时修复层保证输出可行。这条路线引入额外推理开销，并把部分可行性负担从策略学习转移到后处理阶段，本身并不能保证基础策略把可行性内化为端到端生成能力。论文明确选择第一条路线：设计让策略自己内化可行性的强化学习信号。

**前作/既有路线及其局限**

- LLMCoSolver（GRPO + 标量复合奖励）：可行性与目标质量联合归一化，导致优势符号与可行性错位；可行解可能被抑制，不可行解可能被强化。
- FALCON（推理时修复）：引入额外推理开销，可行性负担部分转移到后处理，不保证基础策略内化可行性。
- 通用/推理LLM提示（GPT-4o、DeepSeek-R1等）：可行性普遍不可靠；DeepSeek-R1在MIS上间隙仅1.6%但可行性只有41%，且推理耗时数分钟。
- 提示优化（OPRO、LMEA、PHP、SGE）：部分问题提升可行性，但往往以更大间隙和更长推理为代价。
- 神经CO求解器：依赖问题特定编码器、解码器或可行性掩码，与端到端文本接口的通用性目标不同。

> **缺口一句话**
>
> GRPO把可行性与目标质量压进一个标量奖励并联合归一化，优势符号由组内相对高低决定而非可行性决定，导致可行解被抑制、不可行解被强化；而全不可行组又只有负反馈、缺少正样本。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改优势构造这个环节，而不是改模型结构、奖励函数形式或推理后处理？因为论文的诊断指向一个精确的机制：在GRPO中，优势符号是策略更新的主要方向信号，正优势倾向于提高样本似然，负优势倾向于降低。当可行性与目标质量被压进一个标量奖励并联合归一化时，符号由 $R_i-\bar{R}$ 决定，而不是由可行性决定。只要这个符号错了，后面无论奖励设计多精细、模型多大，更新方向都是错的。因此最小且最对症的改动，是把可行与不可行样本分到两个优势通道，让可行性直接决定符号。

> **改动逻辑**
>
> 不改奖励的组成，只改优势的构造方式：把采样组按可行性切成两个通道，可行通道内按目标质量排序并全部给正优势，不可行通道内按约束违反程度排序并全部给负优势。这样可行性决定符号，目标质量/违反程度只决定通道内幅度，跨可行性边界的比较被彻底移除。

但只做符号对齐还不够。当整个采样组都不可行时，所有样本都拿负优势，更新只告诉策略“别生成这些”，却没有给出“可行解长什么样”的正样本。论文因此引入第二个组件——可行目标增强（FTA）：对可解析的不可行输出做修复与局部改进，构造经评估器验证的可行目标，作为辅助正样本加入训练。

> **借力点、代价与适用边界**
>
> 借力点：复用GRPO的组内归一化框架和确定性评估器，改动集中在优势计算与损失组合，不引入价值模型。代价：FTA需要问题特定的修复与改进算子（附录D），且修复只在训练时使用、推理时不需要；修复预算有限（最多B=10次编辑、H=200次改进移动）。适用边界：要求输出可解析、评估器能验证可行性；对完全不可解析或修复后仍不可行的组，FTA退化为纯负反馈。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

FAPO在LLMCoSolver的GRPO框架上做两处改动。整体流程是：对每个文本实例采样一组G个解，解析并评估，按可行性分成可行集 $\mathcal{F}$ 与不可行集 $\mathcal{I}$；若 $\mathcal{F}$ 非空，分别在两个通道内计算优势并组合损失；若 $\mathcal{F}$ 为空，先对可修复的不可行解构造可行目标，再与负优势损失组合。下面按输入输出、步骤、公式和贯穿例子展开。

*FAPO的输入与输出*

| 要素 | 内容 |
| --- | --- |
| 输入 | 文本实例 $\phi(x)$、当前策略 $\pi_\theta$、组大小 $G$（实验取8） |
| 中间产物 | 采样解 $\mathcal{S}=\{s_i\}$、解析后的结构化候选 $y_i$、可行集 $\mathcal{F}$ 与不可行集 $\mathcal{I}$、通道优势 $A_i^+$ / $A_i^-$、FTA构造的可行目标 $\bar{s}_k$ 及其权重 $\omega_k$ |
| 输出 | 用于策略更新的损失 $\mathcal{L}$（$\mathcal{L}_{\mathrm{mix}}$ 或 $\mathcal{L}_{\mathrm{all\text{-}inf}}$） |
| 推理时 | 只需策略直接生成，不需要修复或FTA |

**FAPO训练流程（Algorithm 1）**

1. **采样与解析**：从 $\pi_\theta(\cdot\mid\phi(x))$ 采样G个文本解；可解析的经 $\psi_x$ 转为结构化候选，不可解析直接归入不可行集。
2. **可行性分区**：按式(3)(4)把样本分为可行集 $\mathcal{F}$ 与不可行集 $\mathcal{I}$。
3. **双通道优势**：若 $\mathcal{F}$ 非空：可行通道用目标质量奖励 $R_i^O=1/(\operatorname{Gap}(y_i)+1)$ 经式(6)得正优势 $A_i^+$；不可行通道用约束奖励 $R_i^C\in[0,1)$ 经式(7)得负优势 $A_i^-$；按式(8)组合损失。
4. **全不可行组的FTA**：若 $\mathcal{F}$ 为空：对每个可修复的不可行解构造 $\bar{y}_k=\operatorname{Improve}_x(\operatorname{Repair}_x(y_k))$，仅保留评估器验证可行的目标；按式(6)给正优势 $A_k^P$，按结构重叠式(10)计算权重 $\omega_k$，按式(11)组合损失；若无可保留目标则退化为纯负优势损失。

**公式**

```text
$A_i^+=\frac{u_i^+}{\mathbb{E}_{j\in\mathcal{F}}[u_j^+]},\quad u_i^+=1+\lambda_{\mathrm{O}}\left(z_{\mathcal{F}}(R_i^{\mathrm{O}})-\min_{j\in\mathcal{F}}z_{\mathcal{F}}(R_j^{\mathrm{O}})\right)$
```

**白话：**白话：可行通道里，先把每个可行解的目标奖励在可行集内标准化为 $z$，再减去通道内最小值并乘系数 $\lambda_O$、加1，得到 $u_i^+\ge 1$；除以通道均值后，所有可行解的优势都为正，均值恰为+1。目标质量越好的解 $u_i^+$ 越大，正优势越强。

**公式**

```text
$A_i^-=-\frac{u_i^-}{\mathbb{E}_{j\in\mathcal{I}}[u_j^-]},\quad u_i^-=1+\lambda_{\mathrm{C}}\left(\max_{j\in\mathcal{I}}z_{\mathcal{I}}(R_j^{\mathrm{C}})-z_{\mathcal{I}}(R_i^{\mathrm{C}})\right)$
```

**白话：**白话：不可行通道里，约束奖励 $R^C$ 越高表示越接近可行；用通道内最大值减去该样本的标准化值，使约束违反越严重的解 $u_i^-$ 越大，负优势越强（绝对值越大）。所有不可行解优势为负，均值恰为-1。$\lambda_O,\lambda_C$ 只调整通道内对比度，不改变通道平均强度。

**公式**

```text
$\mathcal{L}_{\mathrm{mix}}=\frac{1}{2}\Bigl(\mathbb{E}_{i\in\mathcal{F}}\ell_i(\theta;A_i^+)+\mathbb{E}_{i\in\mathcal{I}}\ell_i(\theta;A_i^-)\Bigr)$
```

**白话：**白话：两个通道都存在时，先在各自通道内求平均损失，再各占一半权重相加。这样可行与不可行样本对更新的贡献不被样本数量比例左右。

**公式**

```text
$\kappa(y,\bar{y})=\frac{1+|T(y)\cap T(\bar{y})|}{1+|T(y)\cup T(\bar{y})|},\quad \omega_k=\frac{\sqrt{\kappa(y_k,\bar{y}_k)}}{\sum_{j\in\mathcal{K}}\sqrt{\kappa(y_j,\bar{y}_j)}}$
```

**白话：**白话：$T(y)$ 是问题结构（路由问题取边多重集，图问题取选中顶点集）。修复目标与原输出共享的结构越多，$\kappa$ 越大，权重 $\omega_k$ 越大；需要大改结构的目标影响更小。

> **贯穿例子：CVRP一个采样组的FAPO更新**
>
> 设某CVRP实例采样G=8个解：3个可行（间隙分别为2%、5%、10%），5个不可行（其中2个可解析且可修复，约束奖励 $R^C$ 分别为0.8和0.5；3个不可解析，$R^C=0$）。可行通道：3个可行解按目标奖励标准化后经式(6)得正优势，间隙2%的解优势最大，10%的最小，但三者都为正。不可行通道：5个解经式(7)得负优势，$R^C=0.8$ 的近可行解负优势绝对值最小，不可解析的负优势绝对值最大。损失按式(8)两通道各占一半。若该组8个全不可行，则对2个可修复解做Repair+Improve得到经评估器验证的可行目标，按式(6)给正优势，按结构重叠给权重（保留原路线结构多的目标权重大），按式(11)与负优势损失各占一半组合。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：五个NP-hard问题（TSP、OP、CVRP、MIS、MVC），每个问题用Qwen2.5-7B单独训练，先SFT后RL，RL初始化自对应SFT检查点；训练数据来自LLMCoSolver发布的数据集（SFT每问题500,000例；RL训练集TSP/OP/MIS/MVC各3,200例，CVRP 2,000例）。LLMCoSolver与FAPO的RL阶段各跑3个随机种子，表1结果为3次平均。使用Unsloth + LoRA微调。推理：贪心解码温度0；Best-of-8用top-p=0.7采样，在可行候选中选目标最优者，无可行候选记为不可行。

*表1（节选）：端到端LLM求解器在五个问题上的可行性率与最优性间隙*

| 方法 | TSP fea./opt. | OP fea./opt. | CVRP fea./opt. | MIS fea./opt. | MVC fea./opt. | 时间 |
| --- | --- | --- | --- | --- | --- | --- |
| LLMCoSolver (Greedy) | 92% / 2.22% | 95.67% / 4.43% | 79.67% / 8.99% | 88% / 2.03% | 97.67% / 2.48% | 8.7s |
| FAPO (Greedy) | 94% / 2.14% | 98.67% / 5.13% | 85.33% / 8.52% | 92.67% / 2.96% | 98.67% / 2.34% | 8.6s |
| LLMCoSolver (Best-of-8) | 100% / 1.34% | 100% / 2.37% | 99% / 4.52% | 93% / 1.6% | 100% / 1.51% | 19.2s |
| FAPO (Best-of-8) | 100% / 1.18% | 100% / 2.93% | 100% / 4.32% | 100% / 2.83% | 100% / 1.38% | 19s |

数字解读：贪心解码下，FAPO在全部五个问题上可行性率都高于LLMCoSolver，其中CVRP提升5.66个百分点（79.67%→85.33%），MIS提升4.67个百分点（88%→92.67%），OP与MVC达到98.67%。Best-of-8下FAPO在五个问题上全部达到100%可行性，而LLMCoSolver在CVRP（99%）和MIS（93%）仍有失败实例。目标质量方面，FAPO在TSP、CVRP、MVC上间隙最低；在OP和MIS上间隙高于LLMCoSolver（OP 5.13% vs 4.43%，MIS 2.96% vs 2.03%），论文明确将其描述为可行性与目标精化之间的权衡，并指出FAPO在这两个问题上仍居前三。求解时间与LLMCoSolver基本持平（贪心8.6s vs 8.7s，Best-of-8 19s vs 19.2s）。

> **读数字前先看条件**
>
> 表1的opt.只在可行解上计算，可行性率不同的方法其间隙不可直接横向比较；表1结果来自3个随机种子平均；Best-of-8的100%可行性是“8个候选中至少1个可行”的经验可行性，不是单次生成保证；表2使用更大测试集且Gap只在可行实例上平均，与表1口径不同。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持贪心解码下FAPO在全部五个问题上可行性高于LLMCoSolver；S2支持Best-of-8下FAPO五问题均100%可行；S3支持FAPO在OP/MIS上间隙高于LLMCoSolver的权衡描述。

与领域特定方法比较（表2，Best-of-8，小/中/大三种规模）：论文报告FAPO在小和中规模实例上取得全部10个设置中的最低Gap，并在30项Gap@K比较中取得最佳或并列最佳29项；在大规模实例上优势减弱（例如MIS大规模Gap 5.97% vs LLMCoSolver 3.40%）。TSPLIB泛化（表4）：FAPO在五个实例上间隙均低于LLMCoSolver，平均从2.11%降到1.78%，st70上为0.00%。CVRPLib（表6）：八个实例上FAPO间隙均更低，平均从8.8237%降到6.9418%。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **去掉双通道优势（FAPO w/o dual-channel advantages）** ｜ 状态：已报告
  - 设置：CVRP，相同训练设置，贪心解码；保留FTA但优势回到联合归一化
  - 结果：可行性80.33%，间隙8.71%（完整FAPO为85.33%/8.52%）
  - 判断：双通道优势贡献5.00个百分点可行性，是主要组件
- **去掉FTA（FAPO w/o FTA）** ｜ 状态：已报告
  - 设置：CVRP，相同训练设置，贪心解码；保留双通道优势
  - 结果：可行性83.00%，间隙9.08%
  - 判断：FTA贡献2.33个百分点可行性，与双通道互补
- **FTA均匀权重（FAPO w/ uniform FTA weights）** ｜ 状态：已报告
  - 设置：CVRP，相同训练设置，贪心解码；FTA目标权重改为均匀
  - 结果：可行性81.33%，间隙8.63%
  - 判断：结构重叠权重是有用信号，均匀权重降低可行性
- **单步更新机制诊断（Figure 2）** ｜ 状态：已报告
  - 设置：CVRP，20个rollout批次，从SFT策略出发各做一次更新，比较LLMCoSolver、FAPO w/o FTA、FAPO
  - 结果：可行性一致更新率从28.3%升至52.8%（w/o FTA）和54.3%（FAPO）；FTA使修复目标平均Δlogπ提高1.03e-3/token（无双通道）和1.06e-3/token（有双通道）
  - 判断：双通道优势使更新更常与可行性一致，FTA提高修复目标似然
- **λ_O、λ_C敏感性（Figure 3）** ｜ 状态：已报告
  - 设置：CVRP，两系数各在{0.5,1,1.5,2}上变化
  - 结果：可行性与间隙均不随系数单调变化；λ_O=1.5、λ_C=1并列最高可行性且间隙有竞争力
  - 判断：通道内对比度并非越大越好，论文据此固定该设置
- **FTA修复算子消融（如去掉Improve、改变修复预算B/H）** ｜ 状态：未报告
  - 设置：材料未提供该实验
  - 结果：材料未报告
  - 判断：无法判断修复与改进各自贡献
- **跨问题消融（TSP/OP/MIS/MVC上的组件消融）** ｜ 状态：材料缺失
  - 设置：材料仅给出CVRP上的表3消融
  - 结果：材料未提供其他问题上的组件消融
  - 判断：组件贡献是否跨问题一致无法从材料判断

分析：表3显示完整FAPO在CVRP上可行性最高（85.33%）且间隙最低（8.52%）。去掉双通道优势可行性降到80.33%，去掉FTA降到83.00%，说明两个组件互补：双通道负责让可行解拿正优势、不可行解拿负优势，FTA负责在全不可行组里提供正样本。均匀权重降到81.33%，说明结构重叠权重确实在起作用。Figure 2的单步诊断进一步把机制拆开：在LLMCoSolver下优势符号错位的样本子集上，FAPO把可行性一致更新率从28.3%提到54.3%，直接验证了“符号对齐”这一设计动机；FTA则让修复目标在一次更新后更可能被生成。敏感性分析（Figure 3）提示通道内对比度不是越大越好，论文选择λ_O=1.5、λ_C=1作为折中。

**论文自述局限**

- FAPO不保证从学到的策略中采样的每一个解都可行（结论节明确自述）。
- 未来工作可探索更细粒度的约束反馈，以进一步增强策略内在生成可行解的能力（结论节自述）。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- GRPO用标量复合奖励联合归一化时存在优势符号与可行性错位：可行解可能拿负优势，不可行解可能拿正优势（§3.2、§1）。
- FAPO的双通道优势让可行解全为正优势、不可行解全为负优势，通道内由目标质量/约束违反程度控制幅度（§4.2）。
- FTA对全不可行组构造经评估器验证的可行目标，并按结构重叠加权（§4.3）。
- 在五个NP-hard问题上，FAPO贪心解码可行性均高于LLMCoSolver，Best-of-8下五问题均达100%经验可行性，目标质量有竞争力（表1）。
- CVRP消融显示双通道优势与FTA互补，结构重叠权重有用（表3）；单步诊断显示可行性一致更新率从28.3%升至54.3%（Figure 2）。

**结论成立的条件**

- 输出可解析且评估器能确定性验证可行性；不可解析输出只能拿负优势。
- FTA依赖问题特定的修复与改进算子（附录D），且修复预算有限（B=10、H=200）。
- 实验基于Qwen2.5-7B、LoRA微调、LLMCoSolver发布的数据集与评测协议；换模型规模或数据分布未在材料中验证。
- Best-of-8的100%可行性是经验结果，依赖8次采样中至少一次可行。
- λ_O=1.5、λ_C=1是在CVRP上选定的共享设置，敏感性分析显示指标对系数非单调。

**仍不确定或未覆盖的部分**

- 材料未报告除CVRP外其他问题上的组件消融，组件贡献是否跨问题一致不确定。
- 材料未报告FTA内部修复与改进各自的消融，也未报告修复预算B/H的敏感性。
- 材料未报告FAPO在更大模型或不同基座模型上的表现。
- 材料未报告推理时修复（如FALCON）与FAPO结合的效果。
- 材料未报告训练成本（RL步数、GPU时长）与LLMCoSolver的对比。

> **带走一句话**
>
> 当硬约束决定解是否可用时，先检查强化学习的优势符号是否与约束对齐，再谈目标质量——FAPO用双通道优势加可行目标增强，把“先可行再最优”写进了更新信号。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.1 表1 — “FAPO improves feasibility over LLMCoSolver on every problem by using a dual-channel advantage scheme” 支持：贪心解码下FAPO在全部五个问题上可行性高于LLMCoSolver
- **[S2]** 摘要 — “attains 100\% empirical feasibility on all five evaluated test sets under Best-of-8 decoding” 支持：Best-of-8下FAPO五问题均达100%经验可行性
- **[S3]** §5.1 — “On OP and MIS, its higher feasibility is accompanied by larger optimality gaps than LLMCoSolver, reflecting a trade-off between feasible generation and objective refinement.” 支持：FAPO在OP/MIS上间隙高于LLMCoSolver，论文将其描述为权衡
- **[S4]** §3.2 — “Joint normalization can therefore yield advantages whose signs are misaligned with feasibility, which motivates the method introduced next.” 支持：GRPO联合归一化导致优势符号与可行性错位，是FAPO的动机
- **[S5]** §4.2 式(6)(7) — “every feasible solution has a positive advantage and every infeasible solution has a negative advantage” 支持：双通道优势保证可行解正优势、不可行解负优势
- **[S6]** §4.3 式(10) — “targets that preserve more of the policy-generated structure receive greater relative influence in the feasible-target loss” 支持：FTA按结构重叠加权，保留原结构多的目标影响更大
- **[S7]** §5.2 表3 — “Removing dual-channel advantages or FTA reduces feasibility by 5.00 and 2.33 percentage points, respectively, supporting their complementary roles.” 支持：CVRP消融显示双通道优势与FTA互补
- **[S8]** §5.2 Figure 2 — “FAPO w/o FTA and FAPO raise the feasibility-consistent update rate from LLMCoSolver’s 28.3% to 52.8% and 54.3%” 支持：单步诊断显示双通道优势提高可行性一致更新率
- **[S9]** §5.4 — “Neither metric changes monotonically with either coefficient, indicating that increasing within-channel contrast does not consistently improve performance.” 支持：敏感性分析显示指标对λ_O、λ_C非单调
- **[S10]** §6 结论 — “A remaining limitation is that FAPO does not guarantee the feasibility of every solution sampled from the learned policy.” 支持：论文自述局限：不保证每个采样解可行
- **[S11]** §5.3 表4 — “FAPO achieves the lowest gap on all five instances and reduces the average gap of LLMCoSolver from $2.11\%$ to $1.78\%$” 支持：TSPLIB泛化上FAPO间隙均低于LLMCoSolver
- **[S12]** §5 实验设置 — “For both LLMCoSolver and FAPO, we run the reinforcement learning stage with three different random seeds, and the corresponding results in Table 1 are averaged over the three runs.” 支持：表1结果为3个随机种子平均

**论文自述局限**

- FAPO不保证从学到的策略中采样的每一个解都可行（结论节自述）。
- 未来工作可探索更细粒度的约束反馈，以进一步增强策略内在生成可行解的能力（结论节自述）。

**建议后续验证**

- 在TSP、OP、MIS、MVC上复现表3式组件消融，验证双通道优势与FTA的贡献是否跨问题一致。
- 对FTA内部做消融：分别去掉Repair或Improve，并扫描修复预算B与改进预算H，确认结构重叠权重的增益来源。
- 在更大规模或不同基座模型（如70B级）上验证FAPO的可行性与间隙表现。
- 测试FAPO与推理时修复（如FALCON）结合时的效果，判断训练信号与后处理是否互补。
- 报告RL训练成本（步数、GPU时长）并与LLMCoSolver对比，评估FTA带来的额外训练开销。
- 在更多随机种子与更大测试集上复核Best-of-8的100%可行性是否稳定。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43545/fig-01.png)

*图 1：Figure 1: Overview and mechanism diagnostics of FAPO. (a) Overall framework with feasibility-aligned dual-channel advantages and feasible target augmentation (FTA) for all-infeasible groups. Panels (b) and (c) isolate the two components on CVRP using a common GRPO-style LLMCoSolver baseline that contains neither. (b) Dual-channel advantages increase the average number of feasible solutions per sampled group throughout training. (c) For instances with initially all-infeasible groups, distribution of feasible-solution counts in groups resampled after one policy update. ｜ 出处：https://arxiv.org/html/2612.43545v1/FAPO_new.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43545/fig-02.png)

*图 2：Figure 3: Sensitivity of FAPO to the feasible-channel and infeasible-channel contrast coefficients on CVRP. ｜ 出处：https://arxiv.org/html/2612.43545v1/fig_hyperparameter_sensitivity_new.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
