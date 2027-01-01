# Agentic AI 的可验证性、可审计性与评测校准：五篇并行工作的约束对照

> 同方向串讲 · SERIES

**共同问题：**本期五篇论文虽分属因果识别理论、应急系统设计、游戏决策基准、视频压缩与用户模拟测量，但共同面对一个 Agentic AI 的基础问题：当智能体或自动化系统被部署到真实约束下时，如何让它的行为、产物或评测结论可被外部检查、复现与校准。具体表现为：A 追问线性结构因果模型中因果效应能否从协方差唯一恢复，需要完整且确定性的图判据而非随机测试；B 追问应急场景中多智能体系统在数据中心失效后如何保持权威确认、独立放行与重启恢复，需要把责任边界和恢复状态拆成可验证环节；C 追问黑盒 LLM 写出的白盒规则策略在冻结后能否被代码审计与相对竞技场校准，需要避免静态基准饱和与跨队列不可比；D 追问编码智能体生成的 3D 场景程序能否在比特预算内既忠实又紧凑，需要把程序结构与连续参数联合优化；E 追问 LLM 模拟用户对澄清菜单的回答是否偏离真人，需要把“是否留在菜单”与“选哪个选项”分开测量。五篇工作均未提供跨论文的统一评测协议，也没有证据表明存在继承或引用关系。

**包含论文（5 篇）：**

1. **论文 A：Generic Identification in Tree-Shaped Structural Causal Models: A Complete Graphical Criterion** — Agentic AI · arXiv cs.AI
2. **论文 B：Emergency Silent Engines -- A Design Study of Fully Autonomous Computing for Fire Services, Emergency Medical Services, and Civil Protection** — Agentic AI · arXiv cs.MA
3. **论文 C：Return to the Rules: Black-Box LLMs Synthesizing Self-Evolving White-Box Decision Strategies on AI-Esport Bench** — Agentic AI · arXiv cs.AI
4. **论文 D：Video-as-Code: Compressing Videos into Executable Scene Programs** — Agentic AI · arXiv cs.CV
5. **论文 E：Asking or Confirming? How People and Simulated Users Answer AI Agents' Clarifying Questions** — Agentic AI · arXiv cs.CL

---

## 比较速览

| 比较维度 | 论文 A｜Generic Identification in Tree-Shaped Structural Causal Models: A Complete Graphical Criterion | 论文 B｜Emergency Silent Engines -- A Design Study of Fully Autonomous Computing for Fire Services, Emergency Medical Services, and Civil Protection | 论文 C｜Return to the Rules: Black-Box LLMs Synthesizing Self-Evolving White-Box Decision Strategies on AI-Esport Bench | 论文 D｜Video-as-Code: Compressing Videos into Executable Scene Programs | 论文 E｜Asking or Confirming? How People and Simulated Users Answer AI Agents' Clarifying Questions |
| --- | --- | --- | --- | --- | --- |
| 任务与设定 | 树形线性结构因果模型（有向边构成树、双向边任意）中的通用可识别性判定：输入父节点数组与双向边集合，输出每个效应 λ_v 的解数 \|ID(λ_v)\|∈{1,2,∞}；不提出估计器，只给出纯图论判据与确定性算法。 | 消防、急救与民防在数据中心连接中断或数据中心本身失效两种模式下的系统设计研究：提出 Emergency Silent Engine，结合多智能体协调软件与可移动数据中心，回答自主性、恢复、移动性三个研究问题；基于项目记录、仿真与工程计算，未造车未实测。 | AI-Esport Bench 上的离线决策优化：编码智能体在固定时间预算内写、测、改独立规则策略，冻结后实时对战零 LLM 调用；评测覆盖 7 个游戏、4 个品类、124,568 场比赛，各游戏保留原生指标且不跨游戏平均。 | 视频压缩的程序合成设定：给定视频 X 与比特预算 B，编码智能体写出可执行 3D 场景程序 P 及其数据 θ，量化编码后与代码一起打包；解码器只需代码与运行时库沿原始相机轨迹渲染重建视频。 | 澄清提问与用户模拟的测量研究：分析 SWE-chat（11,026 个问题、443 位开发者）与 Agent Arena（10,263 个问题、2,838 位普通用户）中 21,289 个多选澄清问题的真实回答，并把同一批问题交给 LLM 模拟用户，比较两者分布。 |
| 关键改动或核心机制 | 把二次方程组的解数问题转化为线性方程组的秩问题：先由工具变量传播确定部分效应，对剩余缺失双向边分量做变量替换 λ'=1+μ、ζ_v=1/μ_v 使方程线性化；再构造视图图 K̂，用 rk(K̂)=节点数−二分连通分量数 与 \|K\| 比较判定解数，二分分量还需检查单侧拆分图 K̂^X、K̂^Y 的秩。 | 把“提议”与“权威确认”分层：Mastermind 协调智能体负责分解、分配与追踪，专业服务负责权威确认，独立控制器在外部动作前检查目的、权限、过期时间、预算与期望记录版本，独立放行服务批准软件修复；恢复依赖分开保存的“已批准版本清单”与“已确认记录备份”。 | 把策略构造整体前移到离线程序空间：编码智能体写可读规则策略、本地练习、检查日志并逐版修改，冻结后零 LLM 调用；配套代码与动作日志联合审计定位零异常静默失败，并用 Base-H 固定锚点校准跨队列相对分数。 | 两级优化框架：编码智能体修订程序结构 P 并分配比特，梯度固定 P 精修连续参数 θ；可微着色模块用全视频共享的神经着色器 Φ_ω 与紧凑神经纹理 Z 在渲染时合成细纹理，并用每比特失真下降量 g(a,b) 指导比特重分配。 | 把一次回答拆成两个决策——是否留在菜单（点选项 vs 输入文字/不答）与留在菜单后选哪个选项；用公式 m_S f_S − m_H f_H = (m_S − m_H) f_H + m_S (f_S − f_H) 分解第一选项盈余，并提出“先按真实日志固定率决定是否离开菜单（多问题时主要按整次调用一次决定），再让模型选选项”的菜单优先组合。 |
| 实验协议与证据类型 | 理论论文，材料未报告数值实验或基准数据集；证据以定理、算法伪代码与例子形式给出，包括 Theorem 10 完整图判据、Theorem 15 确定性 O(n²) 算法、Corollary 16 单环特例、Corollary 17 路径图例外与 Theorem 19 解的公式。 | 设计研究，证据来自项目记录、仿真与工程计算；给出合成事件日志、移动部署 57/60 分钟时间算例、持续 15 kW IT 峰值下 13.69 kW 冷却缺口、电池组 10.8 kW 低于峰值等工程计算；明确声明没有造车或测试，没有现场实测或可靠性统计。 | AI-Esport Bench 覆盖 7 个游戏、4 个品类、124,568 场比赛，其中 5 个正式评测共 123,660 场；每个参赛者在每个条件下只跑一条开发轨迹；材料报告 GPT-6.3 Astra 在它参加的七个游戏中均取得该游戏原生指标下的最高相对表现，353 行 Honor of Kings 策略执行 600 场正式比赛零在线 API 成本，Base-H 反转 12/64 个跨队列比较；各游戏保留原生指标且不跨游戏平均。 | 在 UVG 全部 7 个序列与 HEVC-B 全部 5 个序列的前 96 帧、1920×1080 分辨率上评测，每条序列设六个比特预算；报告 0.010–0.015 bpp 区间相对 VTM-17.0 的 BD 指标：VaC 平均 LPIPS −0.162、DISTS −0.102、FID −51.639、PSNR −3.967 dB；消融覆盖可微着色各分支、两阶段编码、误差反馈与比特反馈。 | 真实侧覆盖 21,289 个问题、3,281 位用户；模拟侧从两个日志各抽 600 次调用（共 1,200 次），用 Claude Haiku 5.5、Sonnet 5.6、Opus 5.6 在全部调用上运行，GPT-6.3 在 200 次调用上运行；所有区间按人重采样；报告开发者确认 59%、改向 31%、留空 10%，普通用户确认 33%、改向 46%、留空 21%。 |
| 成立条件与主要局限 | 结论建立在“通用”设定上，即对几乎所有参数值成立，例外参数集是某个非零多项式的零点集；有向边必须构成树，Lemma 13 的证明依赖树的性质（两个节点的后代集合要么不交要么包含），向非树形图推广是开放问题；判据只判定解数不输出解，计算解需第 7 节公式且要求 Σ 来自通用参数；材料未报告有限样本表现。 | 论文自述假设事件不能确立可靠性、队伍接受度或相对于人类判断的性能；没有完全自主实现的现场数据，包括 DGM 式软件开发过程；Concept A 在持续 15 kW IT 负载下所提冷却方案无法维持；电池组 10.8 kW 低于 15 kW 峰值；车辆审批、有效载荷余量、峰值持续时间限制与成本修订估算均未完成；早期厢式车设计估算约 107 万欧元。 | 每个参赛者只跑一次开发，重复开发可能改变结果；模型与编码工具作为整体参赛，无法分离模型能力与工具能力；各游戏的提示、联网权限与引擎类型不同；Warcraft III 仍在进行（68/72 场），Hearthstone S1 是未封存探索性试验；对 Hokoff DRL 的胜利全部来自开发期练习，最终策略尚未正式测试；MOBA 和 RTS 只测 1v1，Base-H 只用一种机器人。 | 结果只在 0.010–0.015 bpp 极低码率区间、UVG 与 HEVC-B 前 96 帧、1920×1080 下成立；BD 指标是相对 VTM-17.0 的插值积分，GLC-Video 的码率是熵估计而非实测码流；论文未报告编码时间与编码端算力开销，也未报告不同编码智能体/LLM 的敏感性；相对 DCVC-RT 有 PSNR 代价；解码端在 RTX 4080 SUPER 上 Jockey 的中位端到端解码时间为 4.184 秒，并非实时。 | 结论基于两个公开日志与 1,200 次抽样调用，其他产品、其他 agent 家族的比率可能不同；模拟用户结论主要来自同一提供方的三个 Claude 模型，GPT-6.3 只覆盖 200 次调用；固定率和修正参数必须来自同一场景，用另一人群拟合的修正会让 Opus 偏离 17 个点；日志只覆盖带选项的问题，纯文本提问未做模拟用户比较；模拟用户离开菜单后写出的文字质量未评估。 |
| 不能说明什么 | 不能说明有限样本下把 Σ 换成样本协方差矩阵后的估计表现，也不能说明 2-可识别效应判别式在样本中变为负数时如何处理；不能说明向非树形图或“缺失边节点入度为 1”以外模型的推广；不能说明实际运行时间测量，因为材料只给出渐近复杂度 O(n²) 与随机算法 O(n³ log² n) 的对比。 | 不能说明移动服务器已被证明优于站内、备份站或便携设备，因为论文只给出 57 分钟设计算例和“只有移动服务器是唯一按时选项时才有优势”的判断，没有报告实际对比实验；不能说明三种备份策略的优劣、并发软件开发对服务能力的影响、模型大小与任务质量的受控对比，也不能说明完全自主运行在真实负载下无需计划外干预。 | 不能说明最终冻结策略强于 Hokoff DRL，因为所有对 Hokoff 的胜利来自开发期练习；不能说明结果中有多少来自模型、多少来自编码工具；不能说明更多测试版本本身带来提升，因为 Honor of Kings 中测试版本数与最终表现的 Spearman ρ=0.000；不能说明单 bug 补丁的因果效应，因为论文明确说缺少 isolated ablation；不能说明能否迁移到驾驶或工业控制。 | 不能说明编码端 LLM 推理与参数优化的时间/算力开销是否可接受，因为材料未报告；不能说明结果对编码智能体选择的依赖程度，因为未报告跨智能体对比；不能说明在需要精确记录文本或物体的应用中合成细节是否失真，论文在影响声明中建议保留源视频；不能从表 1 推断实际部署成本。 | 不能说明无回答时 agent 的实际走向，因为只在无人回答的问题中可见，未做随机扣留实验；不能说明标记和顺序对人的因果影响，因为标记的比较基于 agent 自选标记的问题；不能说明纯文本提问下模拟用户的行为；不能说明模拟用户离开菜单后写出的文字质量；不能说明更广模型集合、其他产品和其他 agent 家族的比率。 |

## 证据边界

本串讲只依据用户消息提供的论文元数据、全文材料与单篇阅读稿。五篇论文是同一 Agentic AI 方向下的并行方案，分别处理因果识别、应急系统设计、游戏决策基准、视频压缩与用户模拟测量，没有证据表明存在继承或引用关系。各论文的数据集、指标、预算与比较协议不同，本材料不给出名次、统一排行榜或综合评分；文中出现的数字均来自对应论文的材料或阅读稿，仅用于说明各自机制与成立条件，不能跨论文直接比较。

- 继承箭头：不绘制（没有证据支持继承/引用关系）
- 排名政策：不排统一榜；不同协议、数据集与预算下的数字不直接横向比较。

---

## 论文 A｜Generic Identification in Tree-Shaped Structural Causal Models: A Complete Graphical Criterion

> **本篇主线：**树形线性SCM中，用“视图图”计数给出通用可识别性的完整图判据与O(n²)确定性算法。

- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.AI
- 原文链接：https://arxiv.org/abs/2612.49087v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

线性结构因果模型（linear SCM）把每个变量写成其直接原因与误差项的线性组合：$V_{i}=\sum_{j}\lambda_{ji}V_{j}+\varepsilon_{i}$。有向边 $j\to i$ 携带直接因果效应 $\lambda_{ji}$，双向边 $i\leftrightarrow j$ 表示两个误差项可能相关（例如存在隐藏共同原因）；缺失的双向边则是一个假设：这两个误差项不相关。识别问题问的是：给定图结构，能否从观测变量的协方差矩阵 $\Sigma$ 算出因果效应 $\lambda_{ji}$。由于总可能有少数例外参数值使计算失败，论文采用“通用可识别性”（generic identifiability）：只要求对几乎所有参数值成立。

这个问题在因果推断里是基础性的：如果效应不可识别，那么无论样本多大，仅凭观测协方差都无法确定因果效应。论文聚焦的是一类受限但仍有代表性的模型——有向边构成一棵树（每个非根节点恰有一个父节点），而双向边可以任意。作者指出，树形模型已经展现了该问题的典型困难：方程是二次的，效应可能有两个解，而已知的充分判据会漏掉可识别的效应。例如，当根节点与所有其他节点都有双向边时，半 trek 判据（half-trek criterion）一个效应也识别不出来。

这篇论文值得读的地方在于：它给出了树形线性 SCM 中每个效应解数的第一个完整图判据，并由此得到第一个确定性多项式时间算法（$O(n^{2})$），且算法不计算任何多项式。此前树形模型上的完整算法都依赖随机多项式恒等测试（PIT），而 PIT 的确定性去随机化是复杂度理论中的重大开放问题；更重要的是，随机测试只能告诉你“一个解还是两个解”，不能解释“为什么”。本文的判据把解数归结为图上的计数：把每个节点按它“看”邻居的方式拆成副本，再数节点数减去二分连通分量数。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于“线性结构因果模型中的因果识别”这条研究线，具体任务是：在树形线性 SCM（有向边构成以 0 为根的树，双向边任意）中，对每个直接效应 $\lambda_{i}$，判定它在通用意义下有多少个与观测协方差 $\Sigma$ 一致的取值——一个、两个还是无穷多个。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 树的有向边（每个节点 $i\geq 1$ 的父节点 $p(i)$）与双向边集合 $B$；以及（在计算效应值时）协方差矩阵 $\Sigma$ |
| 输出 | 对每个 $v=1,\ldots,n$，给出 $\|\textit{ID}(\lambda_{v})\|\in\{1,2,\infty\}$；进一步可从 $\Sigma$ 算出所有解 |
| 成功标准 | 判据必须是必要且充分的（complete），即对每个图都给出正确答案；算法必须是确定性的、多项式时间、不依赖多项式恒等测试 |
| 理论定位 | 作者称这是树形模型（双向边任意）中第一个完整图判据和第一个确定性多项式时间算法 |

论文的“问题签名”点明了模型设定：在线性结构因果模型中，每条有向边携带直接因果效应，混杂由相关误差项（双向边）建模。论文把“解数”定义为：当 $\theta'=(\lambda',\Omega')$ 遍历与 $\theta$ 观测等价的纤维 $\mathcal{F}(\theta)$ 时，$\lambda'_{i}$ 取到的不同值的个数。一个解是参数 $\theta$ 自身的值（主解，primary），其余是次解（secondary）。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在“完整性”与“效率/可解释性”的两难上。一方面，许多充分图判据（工具变量及其推广、半 trek 判据、行列式判据、辅助割集）都不是完整的：它们能证明某些效应可识别，但不能对每个图都给出正确判定。另一方面，完整方法存在但很慢：符号求解多项式方程组（如 Gröbner 基）需要双指数时间；已知最好的通用算法需要多项式空间和指数时间；数值可识别性判定甚至是 $\forall\mathbb{R}$-hard（从而 coNP-hard）。

**前作/既有路线及其局限**

- 充分图判据（工具变量、半 trek 判据、行列式判据、辅助割集）：不完整，无法对每个图判定；例如根与所有其他节点有双向边时，半 trek 判据一个效应也识别不出。
- 符号求解（Gröbner 基）：完整但双指数时间，太慢。
- 通用算法（Dörfler et al., 2024）：多项式空间、指数时间；数值判定为 $\forall\mathbb{R}$-hard。
- TreeID（van der Zander et al., 2022）：树形模型上完整，但可能枚举指数多个环，慢；对路径图只枚举了长度至多 10 的单环，发现恰好六个例外，但没有解释。
- Gupta and Bläser (2024)：树形模型上随机多项式时间算法，用 Möbius 变换沿缺失双向边复合；依赖随机 PIT，且不解释“为什么一个解而不是两个”。
- Briefs and Bläser (2025)：把运行时间改进到 $O(n^{3}\log^{2}n)$ 并给出高效实现，但仍依赖随机 PIT。
- 其他设定下的完整判据：非参数模型的 ID 算法；线性模型的全局可识别性（Drton et al., 2011）；非高斯误差的通用可识别性（Tramontano et al., 2026，但用了比协方差更多的信息）；Vicard (2000) 的单潜因子模型；Tian (2009) 的无 $\rho$-结构无环模型（树形模型只有在根是工具变量时才落入该类，只剩简单情形）。

> **缺口一句话**
>
> 树形线性 SCM 中，此前没有既完整、又确定性多项式时间、还能从图上解释“为什么是一个解而不是两个解”的判据；随机 PIT 算法能判定解数，却说不清图结构中的原因。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“方程组的求解方式”这个环节，而不是去改进随机 PIT 或枚举环。关键观察是：工具变量（根节点）直接确定一部分效应；对剩下的效应，每条缺失双向边给出一个二次方程。作者不直接解二次方程，而是先做变量替换：把所有主效应缩放到 1（通过除以根到节点的路径乘积），再把未知量写成 $\lambda'=1+\mu$，即相对主解的偏差。这样二次方程变成 $\sigma_{p(i)p(j)}\mu_{i}\mu_{j}-a_{ij}\mu_{j}-a_{ji}\mu_{i}=0$。

接着，在一个连通分量内，未知量要么全为零（主解），要么全非零；对全非零的情形，取倒数 $\zeta_{v}=1/\mu_{v}$，方程就变成线性的：$a_{ij}\zeta_{i}+a_{ji}\zeta_{j}=\sigma_{p(i)p(j)}$。于是问题从“解二次方程组”变成“数一个线性方程组有多少个有效解”。线性方程组的方程数可能远多于未知数，但有些方程是冗余的；作者只数“允许常数系数”的线性独立左端个数，而这个数可以从图上读出来。

> **改动逻辑**
>
> 把“解二次方程”换成“数线性方程组的秩”，再把“秩”换成“图上的节点数减二分连通分量数”。这样判据只依赖图结构（祖先关系、缺失边、二分性），不需要计算任何多项式，也不需要随机测试；解数（1/2/∞）直接由计数与未知数个数比较得出。

> **借力点、代价与适用边界**
>
> 借力点：工具变量（根）先确定一部分效应；缺失双向边给出二次方程；树结构保证“后代集合要么不相交要么嵌套”，这是证明常数依赖对右端也成立的关键。代价：判据只适用于有向边构成树的模型（每个节点入度为一）；作者在讨论中明确说，线性系统部分只用到“缺失边两端节点各有一个父节点”，但 Lemma 13 的证明确实用了树的性质，所以能否推广到更广的入度为一模型仍是开放问题。此外，判据只判定解数，不直接输出解；计算解需要另外的公式（第 7 节）。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法从输入（树的有向边与双向边集合）出发，先识别工具变量节点，再构造“秩二缺失边图” $H$，对 $H$ 的每个连通分量分别判定解数。核心工具是“视图”（view）：对非工具变量节点 $i$，$i$ 对 $j$ 的视图是 $j$ 的最近的真祖先中不是 $i$ 的缺失伙伴的那个节点。视图决定了系数 $a_{ij}$ 是否相等，从而决定了线性方程组中哪些方程冗余。

*输入与输出*

| 项目 | 内容 |
| --- | --- |
| 输入 | 父节点 $p(1),\ldots,p(n)$（以 0 为根的树）；双向边集合 $B$ |
| 输出 | 对每个 $v=1,\ldots,n$，$\|\textit{ID}(\lambda_{v})\|\in\{1,2,\infty\}$ |
| 中间结构 | 视图 $\mathit{view}_{i}(j)$；图 $H$（秩二缺失边）；视图图 $\hat{K}$；二分分量两侧的 $\hat{K}^{X},\hat{K}^{Y}$ |
| 复杂度 | 确定性，$O(n^{2})$，不计算任何多项式 |

**算法步骤**

1. **计算视图**：对每个 $i\in\{1,\ldots,n\}$，按父节点先于子节点的顺序遍历 $j$：若 $p(j)=i$ 或 $p(j)\leftrightarrow i\in B$，则 $\mathit{view}_{i}(j)\gets p(j)$；否则 $\mathit{view}_{i}(j)\gets \mathit{view}_{i}(p(j))$。若 $i$ 是工具变量且所有真祖先都是其缺失伙伴，则视图为 $\bot$。
2. **构造秩二缺失边图 $H$**：在 $\{1,\ldots,n\}$ 上，对每对 $i\neq j$ 满足 $i\leftrightarrow j\notin B$、$\mathit{view}_{i}(j)\neq\bot$ 且 $\mathit{view}_{j}(i)\neq\bot$，加边 $\{i,j\}$。这些正是秩二的缺失对。
3. **逐分量判定**：对 $H$ 的每个连通分量 $K$：若 $K$ 含工具变量节点（$0\leftrightarrow v\notin B$），答案为 1；若 $|K|=1$，答案为 $\infty$；否则构造视图图 $\hat{K}$，计算 $\operatorname{rk}(\hat{K})=$ 节点数 $-$ 二分连通分量数。若 $\operatorname{rk}(\hat{K})=|K|-1$，答案为 $\infty$；若 $\operatorname{rk}(\hat{K})>|K|$，答案为 1；若 $\operatorname{rk}(\hat{K})=|K|$ 且 $K$ 非二分，答案为 2；若 $K$ 二分，再分别构造只拆一侧的 $\hat{K}^{X}$ 和 $\hat{K}^{Y}$，两侧都满足 $\operatorname{rk}=|K|$ 时答案为 2，否则为 1。

**公式**

```text
$a_{ij}\zeta_{i}+a_{ji}\zeta_{j}=\sigma_{p(i)p(j)}$，其中 $\zeta_{v}=1/\mu_{v}$，$\mu_{v}=\lambda'_{v}-1$（主效应已缩放为 1）
```

**白话：**白话解释：$\lambda'_{v}$ 是候选效应，$\mu_{v}$ 是它相对主解 1 的偏差；$\zeta_{v}$ 是偏差的倒数。$a_{ij}=\operatorname{Cov}(\varepsilon_{i},V_{p(j)})$ 是误差 $i$ 与 $j$ 的父节点的协方差，$\sigma_{p(i)p(j)}$ 是两个父节点的协方差。这个线性方程对 $H$ 的每条边成立；有效解要求所有 $\zeta_{v}\neq 0$。

**公式**

```text
$\operatorname{rk}(G)=\text{节点数}(G)-\text{二分连通分量数}(G)$
```

**白话：**白话解释：$\operatorname{rk}$ 是图 $G$ 的关联矩阵的秩。对视图图 $\hat{K}$ 计算这个数，再与未知数个数 $|K|$ 比较：小于 $|K|$ 得无穷多解，等于 $|K|$ 得两个解（除非二分且某侧不“切换”），大于 $|K|$ 得一个解。

> **贯穿例子：路径 $0\to 1\to 2\to 3\to 4$ 上的缺失环**
>
> 取路径 $0\to 1\to 2\to 3\to 4$，所有双向边都存在，唯独缺失环 $1\leftrightarrow 2\leftrightarrow 4\leftrightarrow 3\leftrightarrow 1$。节点 1 和 4 的缺失伙伴是 2 和 3；节点 2 和 3 的缺失伙伴是 1 和 4。节点 3 的真祖先是 2、1、0；2 是 1 和 4 的缺失伙伴，但 1 不是（节点不是自己的缺失伙伴），所以 $\mathit{view}_{1}(3)=\mathit{view}_{4}(3)=1$，同理 $\mathit{view}_{1}(2)=\mathit{view}_{4}(2)=1$：节点 1 和 4 看两个邻居一样，各只有一个副本。而 $\mathit{view}_{2}(1)=\mathit{view}_{3}(1)=0$，$\mathit{view}_{2}(4)=\mathit{view}_{3}(4)=3$：节点 2 和 3 各拆成两个副本。视图图有 6 个节点、2 个二分连通分量，$\operatorname{rk}(\hat{K})=6-2=4=|K|$。$K$ 是二分图，两侧 $X=\{1,4\}$、$Y=\{2,3\}$。只拆 $Y$ 就得到 $\hat{K}$，$\operatorname{rk}(\hat{K}^{Y})=4$，$Y$ 切换；只拆 $X$ 什么也不变，$\operatorname{rk}(\hat{K}^{X})=3<4$，$X$ 不切换。因此解无效，四个效应的 $|\textit{ID}(\lambda_{v})|=1$。若缺失环换成 $1\leftrightarrow 3\leftrightarrow 2\leftrightarrow 4\leftrightarrow 1$，所有节点看两个邻居一样，$\hat{K}$ 就是 4 节点环，$\operatorname{rk}=3=|K|-1$，无效应可识别；若换成 $1\leftrightarrow 2\leftrightarrow 3\leftrightarrow 4\leftrightarrow 1$，所有节点看两个邻居不同，$\hat{K}$ 是四条两节点路径，$\operatorname{rk}=8-4=4$，两侧都切换，四个效应都有两个解。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

论文的主结果是 Theorem 10（计数判据）与 Theorem 15（算法）：对树形线性 SCM，每个效应的通用解数完全由 $H$ 的连通分量 $K$ 的视图图计数决定。算法是确定性的，不计算任何多项式，运行时间为 $O(n^{2})$；若双向边以矩阵给出或图是稠密的（$\Theta(n^{2})$ 条双向边），则运行时间与输入规模成线性。作为对比，Briefs and Bläser (2025) 的随机算法运行时间为 $O(n^{3}\log^{2}n)$。

*Theorem 10 的判定规则（$K$ 为 $H$ 的连通分量，至少两个节点且不含工具变量节点）*

| 条件 | 结论 |
| --- | --- |
| $\operatorname{rk}(\hat{K})=\|K\|-1$ | $\|\textit{ID}(\lambda_{v})\|=\infty$ |
| $\operatorname{rk}(\hat{K})=\|K\|$，$K$ 非二分 | $\|\textit{ID}(\lambda_{v})\|=2$ |
| $\operatorname{rk}(\hat{K})=\|K\|$，$K$ 二分且两侧都切换 | $\|\textit{ID}(\lambda_{v})\|=2$ |
| $\operatorname{rk}(\hat{K})=\|K\|$，$K$ 二分且至少一侧不切换 | $\|\textit{ID}(\lambda_{v})\|=1$ |
| $\operatorname{rk}(\hat{K})>\|K\|$ | $\|\textit{ID}(\lambda_{v})\|=1$ |

读数字时要注意：这些结论都是“通用”意义下的，即对几乎所有参数值成立；例外参数值（例如某个 $\det G_{ij}=0$）需要另行讨论。此外，判据只判定解数，不输出解本身；第 7 节给出从 $\Sigma$ 计算所有解的方法：唯一解是 $\Sigma$ 的有理函数，两个解需要平方根。论文还给出单缺失环的简化判据（Corollary 16）：若环长为奇数，环上效应都有两个解；若为偶数，两侧都是“星”（指向该侧节点的有向边共享一个端点）时无穷多解，恰一侧是星时唯一解，都不是星时两个解。对路径图（Corollary 17），这解释了 van der Zander et al. (2022) 枚举发现的六个例外，并证明没有更多例外。

> **读数字前先看条件**
>
> 所有解数结论都限定在“树形有向边 + 任意双向边”的模型类，且是通用（generic）意义下的；论文没有报告有限样本实验，也没有报告任何数值模拟。算法复杂度 $O(n^{2})$ 是理论界，材料未提供实际运行时间测量。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“第一个完整图判据与确定性 $O(n^{2})$ 算法”的主张；S2 支持计数规则（节点数减二分连通分量数）；S3 支持单环简化判据与六个例外的解释。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **视图图计数判据（Theorem 10）** ｜ 状态：已报告
  - 设置：对 $H$ 的每个连通分量 $K$ 构造视图图 $\hat{K}$，比较 $\operatorname{rk}(\hat{K})$ 与 $|K|$
  - 结果：给出 $|\textit{ID}(\lambda_{v})|\in\{1,2,\infty\}$ 的完整判定；二分且 $\operatorname{rk}=|K|$ 时需再检查两侧是否切换
  - 判断：这是论文的核心判据，材料以定理与证明形式报告，未做数值消融
- **二分分量的“切换”检查（$\hat{K}^{X},\hat{K}^{Y}$）** ｜ 状态：已报告
  - 设置：当 $K$ 二分且 $\operatorname{rk}(\hat{K})=|K|$ 时，分别只拆一侧节点再计数
  - 结果：两侧都切换才得两个解；至少一侧不切换则唯一解（Example 12 中 $X$ 不切换，解无效）
  - 判断：这是判据中唯一的例外分支，材料以 Lemma 11 和 Example 12 报告
- **常数依赖对右端成立（Lemma 13）** ｜ 状态：已报告
  - 设置：当 $\operatorname{rk}(\hat{K})\leq|K|$ 时，证明常数依赖也作用于右端 $\sigma_{p(u)p(v)}$
  - 结果：成立；证明依赖树结构（后代集合不相交或嵌套）
  - 判断：这是判据正确性的关键理论分析，材料以引理与证明报告
- **单缺失环简化判据与路径图六个例外（Corollary 16–17）** ｜ 状态：已报告
  - 设置：缺失边构成单个环，所有其他双向边存在；路径图上环长任意
  - 结果：奇环两个解；偶环按两侧是否为星判定；路径图上仅 $k=4$ 有例外，恰好六个
  - 判断：解释了此前枚举观察到的模式并推广到所有环长
- **从 $\Sigma$ 计算所有解（Theorem 19）** ｜ 状态：已报告
  - 设置：沿缺失边用 Möbius 变换矩阵走生成树，得到环多项式 $q_{e}$
  - 结果：唯一解为 $\Sigma$ 的有理函数；两个解需要平方根；无穷多解时所有 $q_{e}$ 为零多项式
  - 判断：材料以定理与公式报告，未报告数值实验
- **有限样本下的估计量表现** ｜ 状态：未报告
  - 设置：把 $\Sigma$ 换成样本协方差矩阵
  - 结果：论文未报告任何有限样本实验；讨论中仅指出两个解情形的判别式可能变负
  - 判断：材料完整但论文没有做这个实验
- **推广到非树形（入度大于一）模型** ｜ 状态：不适用
  - 设置：有向边不构成树，但缺失边两端节点仍入度为一
  - 结果：论文未给出判据或实验；讨论中列为开放问题
  - 判断：该设定下判据尚不存在，谈不上消融

分析段落：论文的“消融”不是数值实验，而是理论上的必要性分析。Lemma 13 说明为什么计数在 $\operatorname{rk}(\hat{K})\leq|K|$ 时足够：常数依赖必须对右端也成立，否则方程矛盾；证明中树结构（后代集合不相交或嵌套）是关键。Lemma 11 说明“切换”的图论含义：二分图的一侧切换当且仅当存在一个环，环上该侧某节点看两个邻居不同。Example 14 展示 $\operatorname{rk}(\hat{K})>|K|$ 时方程矛盾、效应唯一解的情形。Example 22 展示唯一解时判别式在模型协方差矩阵上可以是平方、但在独立变量下不一定；两个解时判别式不可约（三角形情形为 6 次 22 项多项式）。这些分析共同说明：判据的每个分支都有对应的图结构原因，而不是数值巧合。

**论文自述局限（来自 Discussion）**

- 判据目前只适用于有向边构成树的模型；能否推广到更广的入度为一模型是开放问题，因为 Lemma 13 的证明用了树的性质。
- 第 7 节的公式在有限样本下的表现未知：把 $\Sigma$ 换成样本协方差矩阵可得到估计量，但两个解情形的判别式可能变负。
- 判据只判定解数，不直接输出解；计算解需要第 7 节的公式，且对例外矩阵（如某个 $\det G_{ij}=0$）需要额外分类讨论。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 树形线性 SCM 中，每个效应的通用解数（1、2 或 $\infty$）完全由 $H$ 的连通分量的视图图计数决定（Theorem 10）。
- 存在确定性 $O(n^{2})$ 算法判定所有效应的解数，不计算任何多项式（Theorem 15）。
- 单缺失环的判据简化为奇偶性与“星”结构；路径图上恰好六个例外，且没有更多（Corollary 16–17）。
- 唯一解是 $\Sigma$ 的有理函数，两个解需要平方根；图可以预先告诉用哪个公式（Theorem 19, Proposition 20, Corollary 21）。

**结论成立的条件**

- 有向边必须构成以 0 为根的树（每个非根节点恰有一个父节点）；双向边可以任意。
- 结论是通用（generic）意义下的：对几乎所有参数值成立，例外参数值需另行处理。
- 只使用观测变量的协方差矩阵 $\Sigma$（二阶矩），不需要分布假设。
- 计算解的公式假设 $\Sigma$ 来自通用参数；例外矩阵需要额外分类。

**仍不确定或未覆盖的部分**

- 能否推广到非树形但缺失边两端入度为一的模型：开放问题，材料未给出判据。
- 有限样本下估计量的统计性质（如判别式变负时的处理）：论文未报告实验。
- 实际运行时间与实现细节：材料只给理论复杂度，未报告实测。
- 与其他树形模型算法的实证比较：材料未提供，需与其他篇的证据对照后再比较。

> **带走一句话**
>
> 在树形线性 SCM 中，因果效应能否识别不是靠解多项式方程，而是靠数图：把节点按“视图”拆成副本，数节点减二分分量，再与未知数个数比较——这个计数就是完整判据，且只需 $O(n^{2})$。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 1 段 — “We give the first complete graphical criterion for the number of solutions of every effect in these models. It yields the first deterministic polynomial-time algorithm, which takes time $O(n^{2})$ for $n$ variables and evaluates no polynomial.” 支持：论文主张：第一个完整图判据与第一个确定性 $O(n^{2})$ 算法，且不计算多项式。
- **[S2]** 摘要第 1 段 — “we split every node into copies, one for each way it sees its neighbors, and then subtract the number of bipartite components from the number of nodes.” 支持：计数规则：视图图节点数减二分连通分量数。
- **[S3]** 摘要第 1 段 — “For a single cycle of missing edges, the criterion is especially simple and explains six exceptional cases in path graphs found by enumeration.” 支持：单环简化判据解释了路径图枚举发现的六个例外。
- **[S4]** §1 Introduction 第 3 段 — “For general linear SCMs, no complete criterion is known that can be checked in polynomial time.” 支持：缺口：一般线性 SCM 没有多项式时间可检查的完整判据。
- **[S5]** §1 Introduction 第 4 段 — “All these algorithms for tree-shaped models rely on randomized polynomial identity testing (PIT)” 支持：前作缺口：树形模型上的完整算法都依赖随机 PIT。
- **[S6]** §1 Introduction 第 4 段 — “Moreover, a randomized test tells us whether an effect has one or two solutions, but not which property of the graph makes the difference.” 支持：前作缺口：随机测试不解释图结构中的原因。
- **[S7]** §3 A Linear System 第 3 段 — “The equations (3a) contain products $\lambda'_{i}\lambda'_{j}$. In this section, we describe all solutions relative to the primary one: we rescale the variables and change the unknowns so that the equations become linear.” 支持：解决思路：通过缩放与变量替换把二次方程变成线性方程。
- **[S8]** §4 Counting Equations 第 1 段 — “We count how many of the left-hand sides are linearly independent if only constant coefficients are allowed, i.e., coefficients that do not depend on the parameters.” 支持：方法核心：只数常数系数的线性独立左端个数。
- **[S9]** §4 Counting Equations 第 4 段 — “where the components are the connected components of $G$.” 支持：计数公式中“二分连通分量”指图的连通分量。
- **[S10]** §4 Theorem 10 — “If $\operatorname{rk}(\hat{K})=|K|-1$, then $|\textit{ID}({\lambda_{v}})|=\infty$.” 支持：主结果判定规则之一：秩等于 $|K|-1$ 时无穷多解。
- **[S11]** §4 Theorem 10 — “If $\operatorname{rk}(\hat{K})=|K|$, then $|\textit{ID}({\lambda_{v}})|=2$ if $K$ is not bipartite or both sides of $K$ switch, and $|\textit{ID}({\lambda_{v}})|=1$ otherwise.” 支持：主结果判定规则之二：秩等于 $|K|$ 时按二分性与切换判定 2 或 1。
- **[S12]** §4 Theorem 10 — “If $\operatorname{rk}(\hat{K})>|K|$, then $|\textit{ID}({\lambda_{v}})|=1$.” 支持：主结果判定规则之三：秩大于 $|K|$ 时唯一解。
- **[S13]** §4 Example 12 — “Therefore, the solution is invalid, and $|\textit{ID}({\lambda_{v}})|=1$ for all four effects.” 支持：贯穿例子：路径图上缺失环 $1\leftrightarrow 2\leftrightarrow 4\leftrightarrow 3\leftrightarrow 1$ 的唯一解情形。
- **[S14]** §5 The Algorithm Theorem 15 — “It is deterministic, evaluates no polynomial, and runs in time $O(n^{2})$.” 支持：算法性质：确定性、不计算多项式、$O(n^{2})$。
- **[S15]** §5 The Algorithm 第 2 段 — “For comparison, the randomized algorithm of Briefs and Bläser (2025) runs in time $O(n^{3}\log^{2}n)$.” 支持：与随机算法的复杂度对比。
- **[S16]** §6 Corollary 16 — “If $k$ is odd, then $|\textit{ID}({\lambda_{v}})|=2$ for every $v\in C$.” 支持：单缺失环简化判据：奇环两个解。
- **[S17]** §6 Corollary 17 — “If $k\neq 4$, then $|\textit{ID}({\lambda_{v}})|=2$ for all $v\in C$.” 支持：路径图单环判据：除 $k=4$ 外都有两个解。
- **[S18]** §7 Computing the Effects 第 1 段 — “If there are only one or two, we now compute them from $\Sigma=(\sigma_{ij})$, the primary value as well as the secondary one.” 支持：第 7 节任务：从 $\Sigma$ 计算所有解。
- **[S19]** §7 Corollary 21 — “If $|\textit{ID}({\lambda_{v}})|=1$, then $\lambda_{v}$ is a rational function of the entries of $\Sigma$.” 支持：唯一解是 $\Sigma$ 的有理函数。
- **[S20]** §7 Corollary 21 — “If $|\textit{ID}({\lambda_{v}})|=2$, then $\lambda_{v}$ is not a rational function of the entries of $\Sigma$.” 支持：两个解时不是有理函数，需要平方根。
- **[S21]** §8 Discussion 第 2 段 — “First, can the criterion be extended beyond trees?” 支持：论文自述开放问题：能否推广到树形之外。
- **[S22]** §8 Discussion 第 2 段 — “Second, how do the formulas of Section 7 behave on finite samples?” 支持：论文自述开放问题：有限样本下的表现。
- **[S23]** §8 Discussion 第 2 段 — “They yield estimators when $\Sigma$ is replaced by a sample covariance matrix, but the discriminant of a 2-identifiable effect, for instance, can then become negative.” 支持：有限样本下判别式可能变负，论文未报告实验。
- **[S24]** §1 Introduction 第 3 段 — “For example, the half-trek criterion does not identify a single effect if the root is joined to all other nodes by bidirected edges.” 支持：前作充分判据不完整的例子。
- **[S25]** §1 Introduction 第 2 段 — “Solving the underlying polynomial equation system symbolically, for example with Gröbner bases (García-Puente et al., 2010), takes doubly exponential time.” 支持：完整但慢的符号方法：双指数时间。
- **[S26]** §1 Introduction 第 2 段 — “The best known general algorithm needs polynomial space and exponential time (Dörfler et al., 2024).” 支持：通用完整算法：多项式空间、指数时间。
- **[S27]** §1 Introduction 第 2 段 — “For numerical identifiability, where the matrix $\Sigma$ is given as well, it is $\forall\mathbb{R}$ -hard (and thus coNP-hard) to decide whether an effect has one or two solutions (Dörfler et al., 2024).” 支持：数值可识别性判定的复杂度下界。
- **[S28]** §1 Introduction 第 4 段 — “Their algorithm TreeID combines the equations of several cycles. It is complete, which follows from the later work of Gupta and Bläser (2024), as Briefs and Bläser (2025) point out. But it can be slow, because it may have to enumerate exponentially many cycles.” 支持：TreeID 完整但可能枚举指数多个环。
- **[S29]** §1 Introduction 第 4 段 — “For path graphs, i.e., trees that consist of a single directed path, van der Zander et al. (2022) enumerated all cases in which the missing bidirected edges form a single cycle of length at most ten. In these cases, the effects on the nodes of the cycle always have two solutions, with exactly six exceptions” 支持：前作枚举发现路径图六个例外但无解释。
- **[S30]** §1 Introduction 第 4 段 — “Gupta and Bläser (2024) then gave a randomized polynomial-time algorithm that completely decides generic identifiability in tree-shaped models.” 支持：Gupta and Bläser 的随机多项式时间完整算法。
- **[S31]** §1 Introduction 第 4 段 — “Briefs and Bläser (2025) improved the running time to $O(n^{3}\log^{2}n)$ and provided an efficient implementation.” 支持：Briefs and Bläser 改进运行时间并给出实现。
- **[S32]** §1 Introduction 第 5 段 — “Derandomizing PIT in general is a major open problem in complexity theory, closely tied to proving circuit lower bounds (Kabanets and Impagliazzo, 2004; Shpilka and Yehudayoff, 2010).” 支持：PIT 去随机化是重大开放问题。
- **[S33]** §1 Introduction 第 6 段 — “In nonparametric models, the ID algorithm decides which causal effects are identifiable (Shpitser and Pearl, 2006; Huang and Valtorta, 2006).” 支持：其他设定下的完整判据：非参数 ID 算法。
- **[S34]** §1 Introduction 第 6 段 — “In linear models, Drton et al. (2011) characterized global identifiability, which has to hold for all parameter values and not only for almost all.” 支持：线性模型的全局可识别性判据（不同于通用可识别性）。
- **[S35]** §1 Introduction 第 6 段 — “For linear models with non-Gaussian errors, Tramontano et al. (2026) gave a complete criterion for generic identifiability, which uses more information than the covariance matrix.” 支持：非高斯误差的完整判据但用了更多信息。
- **[S36]** §1 Introduction 第 6 段 — “Vicard (2000) treated models with a single latent factor and correlated residuals. As in our criterion, it matters there whether the connected components of a graph of missing edges are bipartite.” 支持：Vicard 的单潜因子模型判据也涉及二分性。
- **[S37]** §1 Introduction 第 6 段 — “Tian (2009) gave a procedure based on maximum flows that is necessary and sufficient for acyclic models without a $\rho$ -structure.” 支持：Tian 的无 $\rho$-结构模型判据。
- **[S38]** §1 Introduction 第 6 段 — “Then the root is an instrumental variable for this node, so only the easy cases of our setting remain.” 支持：树形模型只有在根是工具变量时才落入 Tian 的类，只剩简单情形。
- **[S39]** §2 Preliminaries 第 1 段 — “The directed edges form a tree with root $0$ : every node $i\geq 1$ has exactly one parent $p(i)$ , and the root has none.” 支持：模型设定：有向边构成以 0 为根的树。
- **[S40]** §2 Preliminaries 第 1 段 — “The set $B$ of bidirected edges states where errors may be correlated: $\omega_{ij}=0$ for all $i\neq j$ with $i\leftrightarrow j\notin B$.” 支持：双向边集合 $B$ 与缺失边假设。
- **[S41]** §2 Preliminaries 第 1 段 — “Only second moments matter, so no distributional assumption beyond finite variances is needed.” 支持：只使用二阶矩，不需要分布假设。
- **[S42]** §2 Preliminaries 第 3 段 — “A property holds generically if there is a polynomial $f\not\equiv 0$ in the parameters, i.e., a polynomial that is not the zero polynomial, such that the property holds for every $\theta\in\Theta$ with $f(\theta)\neq 0$.” 支持：通用（generic）可识别性的定义。
- **[S43]** §2 Preliminaries 第 3 段 — “The effect $\lambda_{i}$ is uniquely identifiable if $|\textit{ID}({\lambda_{i}})|=1$ , 2-identifiable if $|\textit{ID}({\lambda_{i}})|=2$ , and not identifiable if $|\textit{ID}({\lambda_{i}})|=\infty$.” 支持：三种解数的命名。
- **[S44]** §2 Preliminaries 第 4 段 — “One of the solutions is the value $\lambda_{i}$ that belongs to the parameters $\theta$ themselves. We call it the primary solution, and we call all other solutions secondary.” 支持：主解与次解的定义。
- **[S45]** §2 Preliminaries 第 5 段 — “So $|\textit{ID}({\lambda_{i}})|$ is the number of different values that $\lambda'_{i}$ takes, for generic $\theta$ , among the solution vectors $\lambda'=(\lambda'_{1},\ldots,\lambda'_{n})$ of the system (3).” 支持：解数等于方程组 (3) 解向量中 $\lambda'_{i}$ 的不同取值个数。
- **[S46]** §2 Preliminaries 第 6 段 — “A node $j\geq 1$ is instrumented if $\{0,j\}$ is a missing pair, i.e., if $0\leftrightarrow j\notin B$.” 支持：工具变量节点的定义。
- **[S47]** §2 Preliminaries 第 6 段 — “For an instrumented node $j$ , the root is an instrumental variable: equation (3b) gives $\lambda'_{j}=\sigma_{0j}/\sigma_{0\,p(j)}$” 支持：工具变量直接确定效应。
- **[S48]** §3 A Linear System 第 2 段 — “So the rescaled variables form a model with the same graph in which all effects are $1$.” 支持：缩放后所有主效应为 1。
- **[S49]** §3 A Linear System 第 3 段 — “Write a solution vector as $\lambda'=1+\mu$ , i.e., $\lambda'_{i}=1+\mu_{i}$ , so that $\mu_{i}$ is the deviation from the primary effect.” 支持：变量替换：$\lambda'=1+\mu$。
- **[S50]** §3 A Linear System 第 3 段 — “$\sigma_{p(i)p(j)}\,\mu_{i}\mu_{j}-a_{ij}\,\mu_{j}-a_{ji}\,\mu_{i}=0.$” 支持：替换后的二次方程 (5)。
- **[S51]** §3 A Linear System 第 5 段 — “If all $\mu_{v}$ are nonzero, we can use their reciprocals $\zeta_{v}=1/\mu_{v}$ as new unknowns.” 支持：取倒数得到线性方程。
- **[S52]** §3 A Linear System Theorem 5 — “$a_{ij}\,\zeta_{i}+a_{ji}\,\zeta_{j}=\sigma_{p(i)p(j)}$” 支持：线性方程组 (6)。
- **[S53]** §3 A Linear System 第 6 段 — “We call a solution $\zeta$ of the linear system (6) valid if all values $\zeta_{v}$ are nonzero, and invalid otherwise.” 支持：有效解的定义。
- **[S54]** §3 A Linear System Definition 6 — “The view of $i$ on $j$ , written $\mathit{view}_{i}(j)$ , is the closest proper ancestor of $j$ that is not a missing partner of $i$.” 支持：视图的定义。
- **[S55]** §3 A Linear System Lemma 7 — “In particular, $a_{ij}=a_{ik}$ if and only if $i$ sees $j$ and $k$ alike.” 支持：视图决定系数 $a_{ij}$ 是否相等。
- **[S56]** §4 Counting Equations Definition 8 — “The view graph $\hat{K}$ of $K$ has a node $(v,w)$ for every node $v$ of $K$ and every node $w$ that is the view of $v$ on at least one of its neighbors in $K$.” 支持：视图图 $\hat{K}$ 的定义。
- **[S57]** §4 Counting Equations 第 4 段 — “So for every graph $G$ , the number of independent conditions is” 支持：计数公式的引入。
- **[S58]** §4 Counting Equations Lemma 9 — “The constant dependencies form a real vector space of dimension $|E(K)|-\operatorname{rk}(\hat{K})$ .” 支持：常数依赖空间的维数。
- **[S59]** §4 Counting Equations Lemma 11 — “A side $X$ of $K$ switches if and only if $K$ has a cycle on which at least one node of $X$ sees its two neighbors differently.” 支持：切换的图论刻画。
- **[S60]** §4 Counting Equations Lemma 13 — “Let $\operatorname{rk}(\hat{K})\leq|K|$ . Then every constant dependency $y$ also holds for the right-hand sides of (6)” 支持：常数依赖对右端成立（判据正确性的关键）。
- **[S61]** §4 Counting Equations Example 14 — “So the equations contradict each other, and every effect has only one solution.” 支持：秩大于 $|K|$ 时方程矛盾、唯一解的例子。
- **[S62]** §5 The Algorithm 第 1 段 — “By Lemma 3, $a_{ij}\not\equiv 0$ if and only if $\mathit{view}_{i}(j)\neq\bot$ , so these values show which missing pairs have rank two.” 支持：视图计算与秩二缺失边的对应。
- **[S63]** §5 The Algorithm 第 2 段 — “If the bidirected edges are given as a matrix, or if the graph is dense, i.e., has $\Theta(n^{2})$ bidirected edges, then the input has size $\Theta(n^{2})$ , and the running time is linear in the size of the input.” 支持：稠密输入下运行时间与输入规模成线性。
- **[S64]** §6 A Single Missing Cycle 第 1 段 — “Call a set $U$ of non-root nodes a star if the directed edges into its nodes share a common endpoint” 支持：“星”的定义。
- **[S65]** §6 Corollary 16 — “Then, for every $v\in C$ , $|\textit{ID}({\lambda_{v}})|=\infty$ if both sides are stars, $|\textit{ID}({\lambda_{v}})|=1$ if exactly one side is a star, and $|\textit{ID}({\lambda_{v}})|=2$ if neither side is a star.” 支持：偶环按两侧是否为星判定。
- **[S66]** §6 Corollary 17 — “If $k=4$ , then $|\textit{ID}({\lambda_{v}})|=\infty$ if both sides of $C$ consist of two consecutive nodes of the path, $|\textit{ID}({\lambda_{v}})|=1$ if exactly one side does, and $|\textit{ID}({\lambda_{v}})|=2$ otherwise.” 支持：路径图 $k=4$ 的例外判定。
- **[S67]** §6 Corollary 17 后第 1 段 — “The six exceptions of van der Zander et al. (2022) are exactly of this form.” 支持：六个例外正是这种形式。
- **[S68]** §7 Computing the Effects 第 2 段 — “Functions of this form are known as Möbius transformations, and Gupta and Bläser (2024) used them to decide identifiability.” 支持：沿缺失边用 Möbius 变换。
- **[S69]** §7 Computing the Effects Proposition 18 — “In particular, the primary effect $\lambda_{r}$ is a root of all cycle polynomials, and $\lambda_{v}=G_{v}\cdot\lambda_{r}$ for all $v\in K$.” 支持：环多项式与解的关系。
- **[S70]** §7 Computing the Effects Theorem 19 — “If $|\textit{ID}({\lambda_{r}})|=2$ , then $\gamma\neq 0$ , and the two roots of $q$ ,” 支持：两个解时由二次方程根给出。
- **[S71]** §7 Computing the Effects 第 4 段 — “if $|\textit{ID}({\lambda_{r}})|=\infty$ (Theorem 19(a)). In contrast, van der Zander et al. (2022) enumerate the cycles” 支持：无穷多解时所有环多项式为零，且与枚举环的前作形成对比。
- **[S72]** §7 Computing the Effects Proposition 20 — “So the formulas (iii) and (i) of Theorem 19(c) always suffice, if we choose $T$ , $r$ , $e_{0}$ , and, for formula (iii), $e$ according to the graph.” 支持：图可以预先告诉用哪个公式。
- **[S73]** §7 Computing the Effects Example 22 — “With the base $r=1$ instead, $q$ has degree two, and its second root is $\lambda'_{1}=\sigma_{12}/\sigma_{02}$ .” 支持：唯一解时判别式在模型协方差矩阵上可以是平方。
- **[S74]** §7 Computing the Effects Example 22 — “With the base $r=4$ , the discriminant $\Delta$ is an irreducible polynomial of degree $6$ in the $\sigma_{ij}$ with $22$ terms (Appendix F.8).” 支持：两个解时判别式不可约（三角形情形）。
- **[S75]** §8 Discussion 第 1 段 — “For tree-shaped linear SCMs, generic identifiability is a purely graphical property, and it is decided by counting.” 支持：总结：通用可识别性是纯图性质，由计数决定。
- **[S76]** §8 Discussion 第 1 段 — “To our knowledge, these are the first complete graphical criterion and the first deterministic polynomial-time algorithm for generic identifiability in this class of models.” 支持：论文自述贡献：该类模型中第一个完整图判据与第一个确定性多项式时间算法。
- **[S77]** §8 Discussion 第 1 段 — “A uniquely identifiable effect is always a rational function of $\Sigma$ , and the graph tells us which formula yields it. A 2-identifiable effect requires a square root.” 支持：唯一解有理、两个解需平方根。
- **[S78]** §8 Discussion 第 2 段 — “The linear system of Section 3 only uses that both nodes of a missing edge have a single parent. So a similar counting criterion may exist for other models in which the nodes of the missing edges have in-degree one. However, the proof of Lemma 13 does use the tree” 支持：推广的开放问题与树结构在证明中的作用。
- **[S79]** §1 Introduction 第 3 段 — “To our knowledge, tree-shaped models are the first class of linear SCMs with arbitrary bidirected edges for which such a criterion is known.” 支持：树形模型是第一个已知有此类判据的、双向边任意的线性 SCM 类。
- **[S80]** §1 Introduction 第 3 段 — “Tree-shaped models already show the typical difficulties of the problem: the equations are quadratic, effects can have two solutions, and known sufficient criteria miss identifiable effects.” 支持：树形模型已展现典型困难：二次方程、两个解、充分判据漏判。

**论文自述局限**

- 判据目前只适用于有向边构成树的模型；能否推广到更广的入度为一模型是开放问题，因为 Lemma 13 的证明用了树的性质（后代集合不相交或嵌套）。
- 第 7 节的公式在有限样本下的表现未知：把 $\Sigma$ 换成样本协方差矩阵可得到估计量，但两个解情形的判别式可能变负。
- 判据只判定解数，不直接输出解；计算解需要第 7 节的公式，且对例外矩阵（如某个 $\det G_{ij}=0$）需要额外分类讨论。
- 材料未报告任何数值实验或实际运行时间测量；所有结论均为理论结果。

**建议后续验证**

- 在有限样本下验证第 7 节公式作为估计量的表现，特别是两个解情形判别式变负时的处理策略。
- 尝试把计数判据推广到非树形但缺失边两端入度为一的模型，检验 Lemma 13 的证明能否绕开树结构。
- 实现 $O(n^{2})$ 算法并与 Briefs and Bläser (2025) 的随机算法在运行时间和正确性上做实证对比（需与其他篇的证据对照后再比较）。
- 对例外参数矩阵（如 $\det G_{ij}=0$）设计分类处理并验证判据在这些边界情形下的行为。
- 在真实或模拟的树形因果模型上检验判据给出的解数与数值求解结果是否一致。

---

## 论文 B｜Emergency Silent Engines -- A Design Study of Fully Autonomous Computing for Fire Services, Emergency Medical Services, and Civil Protection

> **本篇主线：**消防与急救失去数据中心时，用多智能体软件加移动数据中心在本地接管，但只是设计研究，未造车未实测。

- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.MA
- 原文链接：https://arxiv.org/abs/2612.49048v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

这篇论文讨论一个很具体的应急场景：消防、急救和民防队伍在出勤时，如果连不上站里的服务器或数据中心，会发生什么。论文把故障分成两类：一是“连接断了但中心还在”，此时恢复连接可能就够了；二是“中心本身坏了”，此时队伍可能需要在现场有一份服务的本地副本。作者提出的 Emergency Silent Engine（ESE）就是针对第二种情况：把一套多智能体软件和一台可移动的数据中心结合起来，平时跑在站里，必要时由车辆带着电源和本地无线网络到现场接管。

为什么值得读：它没有停留在“AI 能帮忙”的口号上，而是把三个工程问题摆在一起——自主性（能否把一次交接任务做完，甚至自己开发并发布缺失的软件功能）、恢复（断电重启后能否恢复已批准的软件版本和最后确认的记录）、移动性（把服务搬到现场，什么时候能赶上截止时间）。论文用合成事件、项目档案、仿真和工程计算来推演，并明确说没有造车、没有实测。对做 agentic AI 系统设计的人来说，它提供了一个把“多智能体协调 + 独立服务确认 + 可审计发布 + 移动基础设施”放在同一个约束体系里讨论的样本。

论文还给出了一个贯穿全文的动机例子：救护车到达医院，用无线电报告到达；调度需要知道医院是否已接手病人；ESE 可以把无线电回复转成文字，用大语言模型把无线电记录和文本消息匹配到对应的转运任务，只有明确确认后才把交接标记为完成。这个例子说明，论文关心的不是“模型能不能回答问题”，而是“在通信和中心都可能失效的条件下，确认、记录和任务状态能不能保持正确”。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

从方向上看，这篇论文属于 agentic AI 在应急管理/民防场景下的系统设计研究，任务标签是 arXiv cs.MA。它不是提出一个新的强化学习算法或新的 LLM 架构，而是设计一套多智能体系统（Mastermind 协调多个专业 agent）加上移动数据中心的部署方案，并讨论自主性、恢复和移动性三个研究问题。

具体任务设定可以这样理解：输入是调度消息、设备读数、人员报告、无线电转录和文本消息等带来源、时间、有效性和状态的观察；系统把它们写入共享的证据日志（evidence journal），由 Mastermind 分解目标、分配给专业 agent、跟踪到收到回执或超时；输出是经过权威服务确认的任务分配、交接状态、人员排班和事件日志。成功标准不是“回答得像人”，而是：在约定权限内，任务能走到明确确认的交接；软件变更要经过独立测试和发布服务批准；重启后能恢复已批准版本和最后确认的记录；移动部署要在截止时间内交付正确、最新的报告。

论文对“完全自动化”的界定很关键：它把自动化定义在“被委托的任务”层面。比如志愿者接受排班属于任务的一部分；但软件故障后技术员手工修排班表，就算“非计划干预”。合格人员负责运输和架设设备，负责机构设定授权范围并可以停止服务。这个界定把“人做物理部署”和“系统做任务执行”分开，也决定了后面自主性指标的分母怎么算。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

论文先梳理了队伍在没有移动服务器时已经能做什么：智能手机消息、离线表单、本地危机地图等。这些能力构成了一个实用基线，但它们主要解决“信息记录和传递”，不解决“中心失效后服务本身能否继续运行”。论文还指出，通信可以独立于计算恢复，比如卫星终端在2021年阿尔韦勒洪水中提供了互联网接入；2026年12月9日柏林附近贝尔瑙停电停水时，城市引导无法呼救的居民去两个消防站，医院用备用电源继续照顾现有病人但临时分流新急诊。这些案例说明“通信恢复”和“计算服务恢复”是两件事，论文因此把事件分开记录。

**既有路线及其局限**

- 智能手机消息与离线表单（如 ODK Collect、CRIMP）：能离线采集和传递信息，但不提供中心服务的本地副本，也不处理任务确认、排班冲突和软件发布。
- 卫星终端恢复互联网：解决连接问题，但如果数据中心本身失效，连接恢复后仍然没有服务。
- 站内服务器或同区域共享电源的服务器：论文指出，同一站或同一区域共享电源的服务器可能一起失效，因此需要独立供电的移动备份。
- 便携式设备上的最后一份排班表：只能显示最后保存的副本，无法确认最新分配，也无法在冲突时保持待定状态。
- 纯人工调度和无线电确认：能工作，但论文的合成事件显示，重复确认、断线期间的双重预订和重启后的状态恢复很容易出错。

> **缺口一句话**
>
> 现有做法要么只恢复连接、要么只保存离线副本，缺少一套在中心失效时仍能确认任务、恢复已批准软件和最后确认记录、并在截止时间内把服务搬到现场的完整设计；论文要补的正是这个“服务连续性”缺口，但它只做了设计推演，没有实测。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的解决思路不是去改进某个单点模型，而是改“服务在哪里运行、由谁确认、变更怎么发布”这三个环节。它把系统拆成两层：软件层是多智能体协调（Mastermind 加专业 agent、独立控制服务、发布服务、审计服务），物理层是移动数据中心（车辆、电源、冷却、本地无线网络）。这样做的理由是：如果只把模型搬到车上，但没有权威服务确认和版本恢复机制，断线期间的重复确认和双重预订仍然会出错；如果只做备份服务器，但没有本地无线网络和现场计算，队伍仍然只能看最后一份副本。

> **改动逻辑**
>
> 论文把“确认”和“发布”从模型手里拿走，交给独立服务：模型可以提议，但只有权威服务能提交变更；软件变更由独立评估器测试、发布服务批准、监控服务回滚。这样，自主性不是“模型想做什么就做什么”，而是在授权范围内把任务走完。移动数据中心则解决“服务在哪里”的问题，让确认和记录在中心失效时仍然可用。

> **借力点、代价与适用边界**
>
> 借力点：论文借用了 Darwin Gödel Machine 的“归档 + 变异 + 测试”思路来管理软件变体，借用了证书透明度的 Merkle 树来做审计日志，借用了 DDIL 框架来组织中断场景。代价：系统需要独立控制服务、发布服务、审计服务和移动基础设施，复杂度和成本都不低；论文自己估算早期厢式车设计约107万欧元（含税和预备费），且修订后的布局需要重新估算。适用边界：论文明确说这是设计研究，没有造车、没有实测；移动服务器只有在“站内、备份站和便携设备都赶不上截止时间，而移动服务器能按时交付正确最新报告”时才有优势。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法部分可以按“软件怎么跑、变更怎么发布、重启怎么恢复、物理怎么部署”四条线来读。软件线的核心是 Mastermind 协调专业 agent，所有观察进入证据日志，每个观察带来源、地点或资产、观察和接收时间、有效性和状态；专业 agent 只能通过 host broker 访问授权字段；外部动作前由独立控制器检查目的、对象、权限、过期时间、预算和预期记录版本；只有权威服务能提交变更，回执包含动作标识、新版本和结果。

*输入、输出与成功标准（据材料整理）*

| 环节 | 输入 | 输出 | 成功标准 |
| --- | --- | --- | --- |
| 任务协调 | 调度消息、设备读数、人员报告、无线电转录、文本消息 | 任务分配、交接状态、事件日志 | 在授权范围内走到明确确认的交接；重复确认只计一次 |
| 软件变更 | 故障序列、测试日志、计算预算 | 修复变体、测试结果、发布或回滚记录 | 独立评估器在未见案例上通过；发布服务验证签名、测试和权限；监控可回滚 |
| 重启恢复 | 已批准软件版本列表、最后确认记录和待办任务 | 恢复后的服务状态 | 显示已完成的交接和未填的排班；无法验证最新版本时显示副本年龄并保持冲突请求待定 |
| 移动部署 | 车辆、电源、冷却、本地无线网络 | 现场可用的服务 | 在截止时间内交付正确、最新的报告；论文算例为57/60分钟 |

**从输入到输出的操作步骤**

1. **写入证据日志**：适配器把调度消息、设备读数、人员报告和无线电转录写入共享证据日志；每条观察带来源、地点或资产、观察和接收时间、有效性和状态；更正链接到早期条目；日志提供事件、资源、人员和软件的分离视图。
2. **Mastermind 分解与分配**：Mastermind 把目标分解为任务，分配给专业 agent，并跟踪到收到回执、出现异常或截止时间过去；专业 agent 按当前程序工作，必须通过专业负责人设置的案例；冲突建议交给负责官员。
3. **独立控制器检查与权威服务提交**：任何外部动作前，独立控制器检查目的、对象、权限、过期时间、预算和预期记录版本；只有权威服务能提交变更；回执包含动作标识、新版本和结果；如果响应丢失，控制器先按标识查询再重试。
4. **软件变更的独立测试、发布与回滚**：观察者记录故障序列；Mastermind 选择起始版本、设定目标和计算预算，把修复交给开发 agent；独立评估器在未见案例上比较原版本、修复和固定规则；发布服务验证签名、测试结果和权限后激活；监控发现待定交接消失时触发回滚并归档失败变体。
5. **重启恢复**：计算机分开保存“已批准软件版本、模型和设置”列表与“已确认报告和待办任务”备份；重启时先按列表检查可运行版本，再加载保存的记录；无法验证最新版本的设备必须显示副本年龄，并让冲突请求保持待定。
6. **移动部署与网络**：概念A用400 V站内电源或拖车发电机供电，用本地无线电网络服务现场；比较专用车、指挥车带载或拖车、卡车或可卸模块；临时网络用私有LTE/5G和定向链路，外部连接用LTE、5G或卫星；公共112呼叫需要运营商集成并验证呼叫和位置都到达。

**公式**

```text
$T_{\mathrm{mobile}}=t_{\mathrm{mobilisation}}+t_{\mathrm{travel}}+t_{\mathrm{setup}}+t_{\mathrm{verification}}$
```

**白话：**白话解释：移动部署的总时间是四个顺序步骤之和——动员、行驶、架设（电源和连接）、验证（核对数据、准备报告并交付）。论文的算例是10+25+15+7=57分钟，截止时间是60分钟；如果行驶多4分钟就会超时。如果步骤可以重叠，则测实际经过时间。

**公式**

```text
$A_{\mathrm{eligible}}=C/E,\qquad A_{\mathrm{all}}=C/N$
```

**白话：**白话解释：$N$ 是发出的工作流总数，$E$ 是按约定政策可自动化的数量，$C$ 是正确、按时、无计划干预完成的数量。$A_{\mathrm{eligible}}$ 看“可自动化的里面做成了多少”，$A_{\mathrm{all}}$ 看“全部里面做成了多少”。论文例子：20个里18个可自动化，全做成是100%和90%；技术员手工修一次排班后变成17/18和17/20。没有可自动化案例时第一个分数无定义。

> **贯穿例子：洪水期间同一名志愿者的两个排班请求**
>
> 合成事件日志描述洪水同时伴随通信中断：消防和急救同时需要替补，都想指派同一名志愿者。消防失去共享排班表访问，设备把请求保存在本地，该班次仍显示空缺，因为还没人同意。急救仍能访问排班表，志愿者接受急救班次；软件检查资格和休息时间后把志愿者排入该班次，队伍确认交接。连接恢复后，消防得知志愿者已被急救预订，仍需另找替补。连接恢复时同一确认可能到达两次，软件必须识别只有一次交接，并保持完成状态。论文还设计了故障变体：重复确认导致已完成的交接重新打开；修复应识别重复但保留真正待定的交接；如果修复在测试环境通过但现场让待定交接消失，监控触发回滚，恢复前一版本并确认待定交接重新可见。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

论文没有报告实测的主结果，因为它是设计研究：没有造车、没有测试。它给出的是合成事件、工程计算和仿真推演的结果。最重要的数字是移动部署的时间算例：动员10分钟、行驶25分钟、架设15分钟、验证和交付7分钟，合计57分钟，截止时间是60分钟；行驶多4分钟就会超时。论文强调，移动服务器只有在站内、备份站和便携设备都赶不上截止时间，而移动服务器能按时交付正确、最新报告时，才有优势。

*论文给出的关键计算与推演数字（均来自材料，非实测）*

| 项目 | 数字 | 条件/说明 |
| --- | --- | --- |
| 移动部署总时间 | 57分钟（10+25+15+7） | 截止60分钟；顺序执行；多4分钟行驶即超时 |
| 文本任务到达率 | 0.667 / 1.444 / 3.667 任务/秒 | 100个车辆队伍；目标利用率65% |
| 中档所需服务能力 | $1.444/0.65\approx 2.22$ 任务/秒（约133/分钟） | 最高档5.64任务/秒 |
| GLM-5.3权重 | 1.507 TB（十进制） | B200系统标称1.440 TB，权重已超出 |
| B300 GPU内存 | $8\times 288$ GB，共2,304 GB | 服务器规格也给出270 GB/GPU；部署需检查可分配字节 |
| Kimi K3长回复推理时间 | 5.30秒（8,000/1,000 tokens） | 6次Pulse/分钟时每轮10秒；仅推理已占5.30秒 |
| 发电机24小时负载曲线1 | 16h@24kW + 8h@36kW，耗油192L，余28L | 220L油箱；含不可用燃料和运行储备 |
| 发电机24小时负载曲线2 | 6h@24kW + 18h@36kW，耗油219L，余1L | 需在24小时内安排加油 |
| 稳态热平衡 | 需排17.69 kW，屋顶单元约4.00 kW，缺口13.69 kW | 40°C、800 W/m2、15 kW IT峰值、容量因子0.80等假设 |
| 电池组 | 每组6.222 kWh，$3\times 3.6=10.8$ kW | 低于15 kW峰值；Instagrid限制每400V输出一个设备 |
| 早期厢式车成本 | 约107万欧元 | 含增值税和预备费；修订布局需重新估算 |
| 早期设计年耗电 | 98,480 kWh/年 | 含冷却；示例电价0.3555欧元/kWh；光伏覆盖25%时约2,188欧元/月，无光伏约2,917欧元/月 |

怎么读这些数字：57/60分钟说明移动部署的时间余量很小，论文自己说“多4分钟行驶就超时”，所以它把“移动服务器是否值得”转化成一个可检验的条件——只有在其他方案都赶不上时，移动服务器才有优势。算力数字说明，大模型权重和并发请求对车载内存和功耗是硬约束：GLM-5.3权重1.507 TB已经超过B200标称1.440 TB；B300八卡标称2,304 GB，但服务器规格也给出270 GB/GPU，部署前必须检查每卡可分配字节。热平衡数字说明，概念A在持续15 kW IT峰值下，屋顶冷却不够，缺口13.69 kW；但论文明确说这不能说明短时峰值能撑多久，需要实测峰值时序和服务器入口温度。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持移动部署57/60分钟的算例；S2支持“移动服务器只有在其他方案都赶不上时才有优势”的条件判断；S3支持“设计研究、未造车未测试”的定位。

> **读数字前先看条件**
>
> 这些数字不是实测结果：57分钟是假设的步骤时间之和；算力数字来自厂商规格、模型权重索引和公开基准；热平衡和电池数字是工程估算，带有多项假设（40°C、800 W/m2、容量因子0.80、IT峰值15 kW等）。论文反复说“需要测量”“需要验证”“尚未测试”。因此不能把57分钟当成系统性能，也不能把13.69 kW缺口当成实测结论。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **软件变更的独立测试与发布/回滚** ｜ 状态：材料缺失
  - 设置：在合成事件中注入“重复确认导致交接重新打开”的故障；独立评估器在未见案例上比较原版本、修复和固定规则；发布服务验证签名、测试和权限；监控发现待定交接消失时回滚。
  - 结果：论文描述了测试、发布和回滚流程，但没有报告实测的通过率、回滚次数或与无独立测试基线的对比数字。
  - 判断：这是设计推演，不是实测消融；材料不足以判断独立测试和回滚在真实负载下的效果。
- **三种备份策略（固定间隔、确定性规则、agent请求）** ｜ 状态：未报告
  - 设置：在隔离系统上比较三种检查点策略，使用相同记录、软件和能量限制；在空闲、活跃工作和检查点写入时中断；单独记录器保存输入顺序和客户端实际看到的确认。
  - 结果：论文只提出比较方案和指标（首次正确回答时间、丢失确认、重复承诺、每次检查点能耗），没有报告结果。
  - 判断：这是建议的后续实验，不是已完成的消融；材料没有提供结果。
- **移动服务器 vs 站内/备份站/便携设备** ｜ 状态：材料缺失
  - 设置：论文提出在相同数据访问条件下比较移动服务器、站内服务器、独立供电备份站和便携设备，看谁能按时交付正确最新报告。
  - 结果：论文给出57/60分钟的时间算例，并明确说移动服务器只有在其他方案都赶不上时才有优势；但没有报告实际对比实验。
  - 判断：这是条件性设计判断，不是实测消融；需要后续实验验证。
- **概念A的冷却能力** ｜ 状态：已报告
  - 设置：稳态热平衡：15 kW IT峰值、2 kW辅助、0.69 kW风扇和环境；40°C、800 W/m2；屋顶单元容量因子0.80、显热比0.90、温度因子0.925。
  - 结果：需排17.69 kW，屋顶单元约4.00 kW，缺口13.69 kW；论文说这不能说明短时峰值能撑多久。
  - 判断：这是工程计算，不是组件消融；它说明概念A在持续峰值下冷却不足，但峰值持续时间和实际负载未测。
- **电池组在关机阶段的功率能力** ｜ 状态：已报告
  - 设置：IT峰值前限制到5 kW，网络和控制0.3 kW；辅助电池12 V/105 Ah需在30秒内供5.3 kW；外部电池组每组6.222 kWh、10.8 kW。
  - 结果：12 V下约需442 A；电池组10.8 kW低于15 kW峰值；Instagrid限制每400V输出一个设备。
  - 判断：这是工程估算，说明电池容量不等于可交付电流，需要电气设计师验证合规方案；不是消融实验。
- **模型大小与任务质量/功耗的权衡** ｜ 状态：材料缺失
  - 设置：论文建议在相同提示、段落顺序、推理努力和token预算下，盲评小模型和大模型在未见案例上的错误修正和引入、审查时间、延迟和功耗。
  - 结果：论文只给出探索性观察（GPT OSS 120B在某些任务上比Nemotron快且推理更清楚；SRCoT示例中从2/8字段扩到8/8但仍误报缺失标识符），并明确说没有做统计分析。
  - 判断：这是动机性观察和建议实验，不是消融结论；材料不足以判断模型大小是否值得。

分析：论文的“消融/分析”部分主要是设计推演和工程计算，不是实测消融。能明确读出的结论有三类。第一，冷却计算（reported）说明概念A在持续15 kW IT峰值下屋顶冷却不够，缺口13.69 kW；但论文自己说这不能说明短时峰值能撑多久，需要实测峰值时序和入口温度。第二，电池计算（reported）说明容量不等于可交付电流：12 V辅助电池要供5.3 kW约需442 A，电池组10.8 kW低于15 kW峰值，且Instagrid有每400V输出一个设备的限制。第三，备份策略、移动服务器对比和模型大小权衡都只是提出了实验方案或探索性观察，材料没有给出结果（missing_material / not_reported），不能当成“无效”或“有效”的结论。

**论文自述局限（据 §9 Limitations）**

- 合成事件不能建立可靠性、队伍接受度或相对于人类判断的性能。
- 没有完全自主实现（包括 DGM 式软件开发过程）的现场数据。
- 车辆可能仍依赖站内配电或无线电网关。
- 概念A在持续15 kW IT负载下，提议的冷却不够。
- 峰值持续时间限制、有效载荷余量和车辆批准状态未验证。
- 早期厢式车设计估算约107万欧元（含税和预备费）；修订布局需要单独估算。
- 早期设计年耗电98,480 kWh（含冷却）；示例电价下光伏覆盖25%约2,188欧元/月，无光伏约2,917欧元/月；不含光伏成本、固定和需量电费及发电机燃料。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- ESE 把多智能体协调软件和移动数据中心结合，目标是在消防、急救和民防失去站内或数据中心访问时保持服务连续。
- Mastermind 协调专业 agent，独立控制器检查外部动作，只有权威服务能提交变更；软件变更由独立评估器测试、发布服务批准、监控可回滚。
- 重启恢复需要分开保存已批准软件版本和最后确认记录；无法验证最新版本的设备必须显示副本年龄并保持冲突请求待定。
- 移动部署的时间算例是57/60分钟；移动服务器只有在站内、备份站和便携设备都赶不上截止时间时才有优势。
- 概念A在持续15 kW IT峰值下屋顶冷却不足（缺口13.69 kW）；电池容量不等于可交付电流。
- 论文明确说这是设计研究，没有造车、没有实测。

**结论成立的条件**

- 自动化定义在“被委托的任务”层面：志愿者接受排班算任务的一部分，技术员手工修排班算非计划干预。
- 合格人员负责运输和架设设备；负责机构设定授权范围并可以停止服务。
- 移动服务器优势成立的前提是：它能在截止时间内交付正确、最新报告，而站内、备份站和便携设备都做不到。
- 冷却和电池结论依赖多项假设（40°C、800 W/m2、容量因子0.80、IT峰值15 kW、电池组10.8 kW等），不是实测。
- 公共112呼叫需要运营商集成并验证呼叫和位置都到达；私有网络需要频谱授权。

**仍不确定或未覆盖的部分**

- 没有现场数据：可靠性、队伍接受度、相对于人类判断的性能都未建立。
- DGM 式软件开发和发布流程没有在真实负载下测试；独立测试和回滚的实际效果未报告。
- 三种备份策略的比较、移动服务器与站内/备份站/便携设备的实际对比、模型大小与质量/功耗的权衡，都只是提出了实验方案或探索性观察，没有结果。
- 峰值持续时间、有效载荷余量、车辆批准状态、实际功耗和热平衡都未验证。
- 成本只覆盖早期厢式车设计，修订布局需要重新估算；不含光伏成本、固定和需量电费及发电机燃料。
- 与同方向其他工作的比较：需与其他篇的证据对照后再比较，本篇材料不足以做排名或继承关系判断。

> **带走一句话**
>
> 这篇论文的价值不在“AI 能救急”的结论，而在把应急服务连续性拆成可检验的条件：确认权归权威服务、软件变更要独立测试和可回滚、重启要恢复已批准版本和最后确认记录、移动服务器只有在其他方案都赶不上截止时间时才有优势；这些条件目前都还是设计推演，需要站内试验和现场验证。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §8.3 第2段 — “Assume 10 minutes to mobilise, 25 to travel, 15 to establish power and connectivity and 7 to verify the data, prepare the report and deliver it. The total is 57 minutes.” 支持：移动部署时间算例为57分钟，截止60分钟。
- **[S2]** §8.3 第3段 — “In this example, the mobile server makes a difference only if it delivers a correct, up-to-date report within 60 minutes and the station, its backup and the portable device all miss that target.” 支持：移动服务器只有在其他方案都赶不上截止时间时才有优势。
- **[S3]** 摘要末句 — “This design study draws on project records, simulations and engineering calculations. No vehicle was built or tested.” 支持：论文是设计研究，没有造车、没有实测。
- **[S4]** §7.2 第3段 — “The roof units then provide $6\times 0.80\times 0.90\times 0.925\approx 4.00$ kW of sensible cooling, leaving a modelled shortfall of 13.69 kW (Fig. 6).” 支持：概念A在持续15 kW IT峰值下屋顶冷却不足，缺口13.69 kW。
- **[S5]** §4.1 第2段 — “An independent evaluator gives the original version, the proposed fix and a fixed set of rules the same budget on unseen cases.” 支持：软件变更由独立评估器在未见案例上测试。
- **[S6]** §4.2 第2段 — “A list identifies the approved software version, the AI model and the settings to use. A backup holds confirmed reports and outstanding tasks.” 支持：重启恢复分开保存已批准软件版本和最后确认记录。
- **[S7]** §3.2 第3段 — “Before any external action, an independent controller checks purpose, object, permissions, expiry, budget and expected record version. Only the authoritative service can commit a change.” 支持：外部动作前由独立控制器检查，只有权威服务能提交变更。
- **[S8]** §6.2 第2段 — “The checkpoint index lists 1.507 decimal TB of weights alone [25]. On a decimal basis this exceeds the 1.440 TB listed for the B200 system.” 支持：GLM-5.3权重1.507 TB超过B200标称1.440 TB。
- **[S9]** §6.3 第2段 — “At six Pulses per minute, each turn has ten seconds. In the longer K3 run, inference alone took 5.30 seconds on average.” 支持：6次Pulse/分钟时每轮10秒，Kimi K3长回复仅推理已占5.30秒。
- **[S10]** §7.1 表6 — “6 / 18 | 792 kWh | 33 kW | 219 L | 1 L” 支持：发电机24小时负载曲线2耗油219 L，余1 L，需安排加油。
- **[S11]** §7.3 第2段 — “Each combines a LINK MAX with three Instagrid ONE units (6.222 kWh in total, $3\times 3.6=10.8$ kW, below the 15 kW peak) [48, 49, 8].” 支持：电池组10.8 kW低于15 kW峰值。
- **[S12]** §9 Limitations 第1段 — “The hypothetical incident we examined cannot establish reliability, crew acceptance or performance relative to human judgement.” 支持：合成事件不能建立可靠性、队伍接受度或相对于人类判断的性能。
- **[S13]** §9 Limitations 第1段 — “Concept A cannot sustain a constant 15 kW IT load with the proposed cooling.” 支持：论文自述概念A在持续15 kW IT负载下冷却不足。
- **[S14]** §9 Limitations 第1段 — “Supplement S1 estimates EUR 1.07 million for an earlier van design, including VAT and contingency.” 支持：早期厢式车设计估算约107万欧元。
- **[S15]** §8.1 第4段 — “Suppose 18 of 20 issued workflows are eligible. Completing all 18 as specified gives 100% among eligible workflows and 90% overall.” 支持：自主性指标的两个分母：可自动化案例和全部案例。
- **[S16]** §3.4 第1段 — “Both want to assign the same volunteer. The fire crew has lost access to the shared duty roster. Their device saves the request.” 支持：贯穿例子：洪水期间消防和急救同时请求同一名志愿者。
- **[S17]** §4.1 第1段 — “In a separate branch of the exercise, we introduce a fault that reopens a handover on duplicate confirmation.” 支持：软件变更的故障注入场景：重复确认导致交接重新打开。
- **[S18]** §8.2 第1段 — “On an isolated system, compare fixed-interval checkpoints, a deterministic rule based on pending work and remaining energy, and agent-requested checkpoints.” 支持：三种备份策略的比较是提出的实验方案，不是已报告结果。
- **[S19]** §6.4 第1段 — “In a demonstration of self-reflective chain-of-thought (SRCoT), GPT OSS 120B expanded a report from two of eight required fields to all eight during revision.” 支持：模型大小权衡只有探索性观察，没有统计分析。
- **[S20]** §1.1 第1段 — “We define full automation at the level of a delegated task.” 支持：自动化定义在被委托的任务层面。

**论文自述局限**

- 合成事件不能建立可靠性、队伍接受度或相对于人类判断的性能。
- 没有完全自主实现（包括 DGM 式软件开发过程）的现场数据。
- 车辆可能仍依赖站内配电或无线电网关。
- 概念A在持续15 kW IT负载下，提议的冷却不够。
- 峰值持续时间限制、有效载荷余量和车辆批准状态未验证。
- 早期厢式车设计估算约107万欧元（含税和预备费）；修订布局需要单独估算。
- 早期设计年耗电98,480 kWh（含冷却）；示例电价下光伏覆盖25%约2,188欧元/月，无光伏约2,917欧元/月；不含光伏成本、固定和需量电费及发电机燃料。

**建议后续验证**

- 在站内用相同缓存地图、文档、人员记录和时间戳报告，比较“表单+搜索+规则调度”“加AI草稿”“再加后台软件开发”三种条件，盲评无依据声明、遗漏更正、未填岗位和越权决策。
- 在隔离系统上比较固定间隔、确定性规则和agent请求三种检查点策略，在空闲、活跃工作和检查点写入时中断，测量首次正确回答时间、丢失确认、重复承诺和每次检查点能耗。
- 在相同数据访问条件下比较移动服务器、站内服务器、独立供电备份站和便携设备，看谁能按时交付正确最新报告；如果复制记录就够，则只证明数据运输的价值，需再用便携设备无法按时完成的任务验证现场计算的价值。
- 实测概念A的峰值时序、间隔负载和服务器入口温度，验证短时峰值可容忍时长；实测发电机效率、充电损耗和实际通信负载下的燃料消耗。
- 在真实通信负载下测量模型推理的95分位延迟（含文档检索和工具调用），并验证电池组在关机阶段的功率、不间断切换和冷却。
- 对模型大小权衡做盲评对照实验：固定提示、段落顺序、推理努力和token预算，记录修正和引入的错误、审查时间、延迟和功耗。
- 验证公共112呼叫的运营商集成：确认呼叫和呼叫者位置都到达负责的紧急呼叫中心；验证私有网络频谱授权和现场链路。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49048/fig-01.png)

*图 1：Fig. 3: Concept A. The floor plan shows the proposed rack position. The four views show (a) the generator trailer, (b) side access to the rack, (c) the proposed airflow and (d) two battery sets at the power inlet. Section 7.3 estimates battery demand for IT and cooling separately. ｜ 出处：https://arxiv.org/html/2612.49048v1/model-views.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49048/fig-02.png)

*图 2：Fig. 5: Two views of one proposed relay trailer at different scales. The side view shows the satellite terminal and LAN, fibre and power connections. The deployed view shows the telescopic mast and stabilisers. ｜ 出处：https://arxiv.org/html/2612.49048v1/figures/relay-trailer-stowed.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49048/fig-03.png)

*图 3：Abb. 3: Konzept A. Der Grundriss zeigt die vorgeschlagene Rackposition. Die vier Ansichten zeigen (a) den Anhänger mit Stromerzeuger, (b) den seitlichen Zugang zum Rack, (c) die geplante Luftführung und (d) zwei Batteriesätze am Stromanschluss. Abschnitt 7.3 schätzt den Energiebedarf von IT und Kühlung getrennt ab. ｜ 出处：https://arxiv.org/html/2612.49048v1/x4.png*

---

## 论文 C｜Return to the Rules: Black-Box LLMs Synthesizing Self-Evolving White-Box Decision Strategies on AI-Esport Bench

> **本篇主线：**离线用黑盒编码智能体合成白盒规则策略，冻结后零LLM调用实时对战，并以代码审计与固定锚点校准相对评测。

- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.AI
- 原文链接：https://arxiv.org/abs/2612.49047v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

这篇论文面对的是一个工程上很现实的矛盾：深度强化学习（DRL）在 Dota 2、StarCraft II、Honor of Kings 等游戏里已经能打败世界冠军或职业队，但神经策略一旦失败，很难指出是哪一步决策导致的，修复通常意味着重新训练。工业控制等不能容忍错误的系统因此仍依赖规则和行为树，可读可改，但每一条分支都要人手工编写和维护。另一种做法是每一步都查询大语言模型，推理灵活却太慢太贵，难以支撑实时对战。

论文提出的“Return to the Rules”把策略构造重新放回程序空间：让一个黑盒编码智能体在离线阶段写出一份可读的规则策略，在本地练习中测试、检查执行日志、逐版修改，开发结束后把代码冻结，实时对战时不再调用任何 LLM。这样既保留了规则策略的可审计、可修补，又用基础模型的预训练先验替代了人工编写。

值得读的地方在于，它不只是提出一种方法，还配套了一个跨七款游戏、四个品类、124,568 场比赛的相对竞技基准 AI-Esport Bench，并用代码与动作日志联合审计暴露“零异常但输掉比赛”的静默缺陷，再用 Base-H 固定锚点处理多人相对评测中“分数取决于同桌对手”的问题。对关心 agentic AI 如何把推理落到可执行、可检查的决策程序上的读者，这是一条完整的“方法—评测—审计—校准”链路。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于 agentic AI 中“编码智能体在程序空间做离线决策优化”这条线：不是让 LLM 在游戏进行中逐步决策，而是让编码智能体在开发阶段写、测、改一份独立规则策略，冻结后由纯代码实时执行。论文把它称为 offline decision-optimization paradigm in program space，并把开发期的自主练习与跨轮代码演化称为 self-evolving synthesis。

*任务设定：输入、输出与成功标准*

| 环节 | 内容 |
| --- | --- |
| 输入 | 游戏规则、SDK、本地练习对手、固定时间预算（如 Honor of Kings 120 分钟、Battlegrounds 60 分钟、MTG Commander 60+3×30 分钟）；部分游戏允许联网检索或含简短战略提示 |
| 开发期行为 | 编码智能体自行决定如何练习、检查执行轨迹与结果、逐版修改显式分支、阈值和状态跟踪器；不更新模型权重，无人类战术指导 |
| 输出 | 一份独立可执行规则策略（官方赛道以 SHA-256 摘要封存），实时对战时零 LLM 调用、无神经网络、无网络访问 |
| 成功标准 | 在直接相对竞技中取得更高名次/分数；同时代码与动作日志可审计，能定位失败原因 |

形式化地，给定预算 $B_{g}$，编码智能体在可执行程序空间 $\Pi_{g}$ 中搜索，最大化期望评测表现 $\max_{\pi\in\Pi_{g}}J_{g}(\pi;\mathcal{Q}_{\text{eval}})$。本地练习结果是该目标的不完美代理，因为开发对手与评测对手可能不同。论文明确每个游戏保留自己的计分方式，不跨游戏平均；每个参赛者每个条件只跑一条开发轨迹，因此名次描述的是提交的那份策略，而不是模型多次运行的平均。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法大致卡在三处。第一，DRL 策略强但不可审计、难修补，失败后通常只能重训。第二，手工规则可读可改，但编写复杂度限制了覆盖范围，人必须手写每一条分支。第三，逐步查询 LLM 的方案把模型放在对局循环里，实时性和成本都成问题。此外，静态固定规格的编码基准（如 SWE-bench）在模型变强后分数容易饱和，且只检查代码是否满足已知规格，无法检验策略在闭环对抗中是否真的能赢。

**既有路线及其局限**

- DRL 游戏智能体：Dota 2、StarCraft II、Honor of Kings 上很强，但需要长训练，策略难以检查和修复。
- 行为树与手工规则：可读可补丁，但每条分支靠人写，维护成本高。
- LLM 作为对局中的玩家：灵活、无需任务特定训练，但逐步推理慢且贵，实时对战受限。
- 程序搜索/策略提取：在小语言里搜程序、把神经策略转成决策树或脚本，但多数把模型放进一个设计好的搜索循环，而非研究现成编码智能体自主决定怎么练、改什么。
- 编码智能体竞技基准：CodeClash、CATArena、Compiled Agency、Coding4Games、AAArena 等让生成程序互相比拼，但论文认为缺少跨七款游戏（含原生商业电竞引擎与多人模拟器）的直接对抗、缺少代码级静默失败审计、也缺少对不同批次多人分数能否比较的受控检验。

> **缺口一句话**
>
> 现有路线要么强而不可审计（DRL），要么可审计但靠人写（规则），要么灵活但实时不可行（逐步 LLM）；同时缺少一个能暴露“合法代码仍输掉比赛”的静默缺陷、并能校准多人相对分数的评测框架。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“策略在哪里被构造和优化”这个环节：把优化从神经网络权重空间或对局内推理，移到离线的离散程序空间。理由有三层。其一，基础模型预训练已经把大规模搜索前移到对代码和决策逻辑的可复用先验里，编码智能体可以直接在这些先验上做执行落地的迭代优化，而不必从零训练权重。其二，每次修改都是一份可审阅的代码 diff，人能看到改了什么，失败也能回溯到具体分支。其三，开发与执行解耦：开发期可以花大量离线 token 反复试错，冻结后的规则文件实时运行，零在线 LLM 调用，绕开了逐步推理的延迟和成本。

> **改动逻辑**
>
> 不是让模型在对局中“想得更快”，而是让模型在赛前“把想法编译成代码”。预训练先验负责提供可用的规则结构，离线迭代负责把弱初稿打磨成有竞争力的策略，冻结代码负责实时执行。论文把这两者描述为“门槛与乘数”而非替代：没有足够强的代码结构与自验证先验，多迭代只是在原地打转；跨过门槛后，有纪律的迭代才能把弱初稿变成竞争者。

> **借力点、代价与适用边界**
>
> 借力点是现成黑盒编码智能体（如 Codex、Claude Code）的写码与自检能力，以及可重复执行、完整动作日志的游戏接口。代价是开发期消耗大量离线 token（论文报告 MTG Commander 中 GPT-6.3 Astra 四轮累计输入 155.34M token，其中 98.8% 为缓存读取），且策略质量受限于智能体能否把战略意图翻译成闭环程序。适用边界：论文的试验是 60 到 150 分钟的开发预算，策略规模约 200 到 2,000 行；能否迁移到驾驶或工业控制，论文明确说“仍有待证明”。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法主线可以概括为“离线写—练—审—改，封存后零调用执行”，再叠加两套分析工具：代码与动作日志联合审计，以及 Base-H 固定锚点校准。下面按输入到输出拆开。

*从输入到输出的关键接口*

| 阶段 | 做什么 | 产出/约束 |
| --- | --- | --- |
| 开发 | 编码智能体拿到规则、SDK、本地练习对手和固定时间预算，自主写策略、跑本地练习、看日志、改代码 | 每版修改是代码 diff；无人类战术指导 |
| 封存 | 时间到后官方赛道用 SHA-256 摘要封存最终文件，之后不再编辑 | Hearthstone 试验是例外，未封存 |
| 评测 | 封存代码在官方赛道直接相对竞技，交换边/座位/英雄重复对局 | 无 LLM 调用、无神经网络、无网络访问 |
| 审计 | 把提交源码与练习/比赛日志对照，定位静默缺陷与失败模式 | 暴露零异常但输掉比赛的逻辑缺陷 |
| 校准 | Base-H 让每个策略面对同一张固定参考桌（七个相同启发式 bot、八个英雄、64 个种子） | 使不同批次的多人分数可比 |

**操作步骤**

1. **1. 给定预算与接口**：参赛者是一个模型加它的编码工具（如 Codex 或 Claude Code）。它收到游戏规则、SDK、本地练习对手和固定时间预算 $B_g$，然后独自工作。部分游戏允许联网检索或提示中含简短战略提示，条件并不完全一致。
2. **2. 写可读规则策略**：智能体写出一份独立规则策略，例如 Honor of Kings 中按顺序检查的规则列表：看到敌方施法动画就闪避、按追踪到的敌方速度做提前量射击、水晶剩余血量进入估计伤害预算后执行有状态的 60 帧水晶突进。
3. **3. 本地练习与日志检查**：在本地练习对手上跑对局，检查执行轨迹和结果。论文观察到，练习方式差异很大：有的做参数变体扫描，有的做配对 64 种子候选比较、合并不同英雄上胜出的分支、回放轨迹做动作等价性回归检查。
4. **4. 逐版修改并封存**：每次修改是显式分支、阈值、状态跟踪器的代码 diff，不更新模型权重。时间到后官方赛道用 SHA-256 封存最终文件，之后不再编辑。
5. **5. 冻结代码实时对战**：封存代码在官方赛道直接相对竞技，交换边、座位或英雄重复对局，全程零 LLM 调用。论文报告 Honor of Kings 的 353 行策略执行了 600 场官方比赛，在线 API 成本为零。
6. **6. 审计与校准**：把源码与动作日志对照，找出零异常但输掉比赛的缺陷；对多人游戏用 Base-H 让所有策略面对同一张固定参考桌，再比较跨批次分数。

**公式**

```text
$J_{g}(\pi;\mathcal{Q})\;=\;\mathbb{E}_{(\pi_{-i},h)\sim\mathcal{Q},\;\omega}\!\left[\,R_{g}(\pi,\pi_{-i},h,\omega)\,\right]$
```

**白话：**白话解释：$J_g(\pi;\mathcal{Q})$ 是策略 $\pi$ 在游戏 $g$ 中的期望表现；$\pi_{-i}$ 是同桌对手，$h$ 是对局条件（边、地图、英雄或座位），$\omega$ 是对局随机性，$R_g$ 是单局回报。整体在说：一个策略的分数取决于它和谁打、在什么条件下打。论文由此推出两条方法论原则：多跑比赛只能缩小固定策略的评测方差，要估计系统级期望需要重复从零开发；改变对手池 $\mathcal{Q}$ 就改变了被估计的对象本身，所以不同多人批次的原始分数不能直接拼成一张榜。

> **贯穿例子：Honor of Kings 的 353 行规则策略**
>
> GPT-6.3 Astra 在 Honor of Kings 中提交了一份 353 行的规则策略，按从上到下的顺序检查规则，命中第一条“是”就执行。它会在看到敌方施法动画时闪避，按追踪到的敌方速度做提前量射击，并在水晶剩余血量落入估计伤害预算后执行有状态的 60 帧水晶突进。这些机制都不在提示里。开发期它跑了 765 场练习、覆盖 361 个种子，并做了配对 64 种子候选比较和分支合并。封存后这份文件执行了 600 场官方比赛，零在线 LLM 调用。论文也指出，文件并非全部易读：许多阈值是没有注释的裸数字，解释主要靠动作标签。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：AI-Esport Bench 覆盖 7 款游戏、4 个品类、124,568 场比赛，其中 5 个官方评测共 123,660 场；Battlegrounds 提供几乎全部比赛（120,960 场），所以总场次主要反映模拟器对局。四款跑原生游戏软件，三款跑模拟器或规则引擎。Warcraft III 仍在进行（68/72 场），Hearthstone S1 是未封存的探索性试验。每个游戏保留自己的计分方式，不跨游戏平均。

*主结果摘要（数字来自材料表 3 与正文）*

| 环境 | 第一名 | 关键诊断 |
| --- | --- | --- |
| Honor of Kings | GPT-6.3 Astra (93.17%) | 21 组配对，10 组零封 |
| Dota 2 | GPT-6.3 Astra (54 pts) | 平局 36/90 (40.0%) |
| StarCraft II (Orig.) | GPT-6.3 Astra (54.0 pts) | 平局 49/270 (18.1%) |
| Warcraft III | GPT-6.3 Astra (48 pts) | 平局 13/68 (19.1%) |
| Hearthstone S1 | GPT-6.3 Astra (80.83%) | 先手 477/840 (56.79%) |
| MTG Commander | GPT-6.3 Astra (52 wins) | Opus 96 场 0 弃权 |
| Battlegrounds R1 | GPT-6.3 Astra (6.344) | 13 个空座位异常 |
| Battlegrounds R2 | GPT-6.2 Astra (6.849) | 0 个座位异常 |
| Battlegrounds R3 | GPT-6.2 Astra (6.608) | 0 个座位异常 |

数字解读：GPT-6.3 Astra 在它参加的 7 款游戏中全部排名第一，Dota 2（18/18）、StarCraft II（54/54）、Warcraft III（16/16 so far）全胜。Honor of Kings 中 21 组配对有 10 组以 100–0 结束，但前两名 Astra 与 Carbon 对另外五名都约 99% 胜率，彼此却打出 66–34，说明直接相对竞技能在饱和之上区分领先者。Hearthstone 运气成分更大，没有零封配对，Astra 对第二名 Carbon 只赢 57.5%。MTG Commander 平均决策时间 1.16–5.64 ms。另一方面，Battlegrounds 中 16 份策略有 9 份低于 4.500 的全 bot 启发式基线。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持“Astra 在七款游戏均第一”“Honor of Kings 直接对抗区分前两名”“Battlegrounds 多数策略低于全 bot 基线”这三条主结果判断。

> **读数字前先看条件**
>
> 第一，每个参赛者每个条件只跑一条开发轨迹，名次描述的是提交的那份策略，不是模型多次运行的平均。第二，各游戏条件不完全一致：Honor of Kings 和 MTG Commander 允许开发期联网检索，Dota 2、StarCraft II、Battlegrounds 不允许；部分提示含简短战略提示。第三，Warcraft III 是进行中结果，Hearthstone S1 是未封存试验，Battlegrounds R3 改了提示且被排除在 Base-H 之外。第四，对 Hokoff DRL 的胜利全部来自开发期练习，最终策略尚未对 Hokoff 做测试，论文明确说这只能说明“可能赢”，不能说明策略强于 DRL。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **Base-H 固定锚点校准** ｜ 状态：已报告
  - 设置：16 份 Battlegrounds 冻结策略（R1 与 R2，提示与接口经 SHA-256 验证逐字节一致）各自面对七个相同启发式 bot、八个英雄、64 个未见种子，每策略 512 场
  - 结果：组内 56 个比较保留 55 个方向（$\rho=0.976$ 与 $1.000$），比赛数减少近 90%；跨组 64 个比较反转 12 个，全部偏向 R1，其中 11 个置信区间不含零；两位批次冠军互换，GPT-6.3 Astra 在 Base-H 下领先 0.580 点（95% CI $[0.289,0.871]$）
  - 判断：多人相对分数确实依赖同桌对手池，固定锚点能在大幅减少比赛的同时保留组内排序并暴露跨组不可比
- **练习版本数与最终表现** ｜ 状态：已报告
  - 设置：Honor of Kings 与 Battlegrounds 各组内，统计测试版本数与最终名次的 Spearman 相关
  - 结果：Honor of Kings 中测试版本数 $\rho=0.000$；Battlegrounds R1 为 0.310、R2 为 0.238、R3 为 0.599；MiniMax M4 测了 28 版排第六，Carbon 测了 12 版排第二
  - 判断：多测版本本身不保证提升，论文明确说这些是关联而非因果
- **练习种子覆盖与最终表现** ｜ 状态：已报告
  - 设置：Battlegrounds 三个批次各八系统，统计不同随机种子数与最终分数的 Spearman 相关
  - 结果：三组 $\rho$ 在 0.56 到 0.88 之间；Honor of Kings 中 Astra 覆盖 361 个种子，Sol 只覆盖 29 个种子却排第二
  - 判断：种子覆盖与成绩正相关，但论文提醒强系统可能只是选择多测，且复用种子做配对比较是合法方法，低种子数本身不构成过拟合证据
- **代码修改幅度与胜场变化** ｜ 状态：已报告
  - 设置：MTG Commander 四轮，每轮修改是代码 diff，按改动行数与随后胜场变化统计
  - 结果：Carbon 与 DeepSeek 改用 Astra 的 Doctor Doom 后，Carbon 胜场从 4 到 8 再降到 5 和 3，DeepSeek 第三轮重写后停在 2 胜；Opus 保留 Aesi 牌组、改动较小，从 3 胜升到 9 胜且零弃权
  - 判断：更大改写不保证持续收益；但四系统每轮共享 24 胜，轮间胜场下降不能单独归因于自我退化
- **提示修改的影响** ｜ 状态：已报告
  - 设置：Battlegrounds R3 把提示改为强调用满一小时，与 R2 比较八个系统分数
  - 结果：两个系统分数上升、六个下降；八系统分数总和恒为 36，GPT-6 Luna 的 +3.03 点必然压低其他人
  - 判断：每个条件只跑一次，论文明确说无法判断多少归因于提示
- **空棋盘缺陷的因果消融** ｜ 状态：已报告
  - 设置：MiniMax M3.1 Flash 在 Ambassador Faelin 上因锁定卡提前返回导致 2,886/5,040 空棋盘；R3 改为遍历所有合法候选后空棋盘消失
  - 结果：R3 平均分从 1.70 升到 4.07，但论文注明 R2 到 R3 还有其他修改，未做隔离消融，不能把 +2.37 全部归因于该补丁
  - 判断：缺陷定位清楚，但因果贡献未被单独测量
- **初稿与最终冻结策略的对比** ｜ 状态：未报告
  - 设置：论文提出应把初稿与最终策略对比，以分离基础模型先验与迭代增益
  - 结果：材料未报告该实验，论文在讨论中列为未来工作
  - 判断：这是论文自述尚未完成的测量
- **最终策略对 Hokoff DRL 的测试** ｜ 状态：未报告
  - 设置：开发期 Astra 赢 9/99、Carbon 赢 8/50，均含 Level 7 一胜；最终封存策略尚未对 Hokoff 测试
  - 结果：材料未报告最终测试结果，论文列为下一步计划
  - 判断：开发期胜利不能等同于最终策略强于 DRL
- **模型能力与编码工具能力的分离** ｜ 状态：不适用
  - 设置：参赛者是模型加编码工具的组合
  - 结果：论文自述无法分离模型技能与工具技能
  - 判断：这是论文自述局限，不是可做的组件消融

分析段落：这些分析共同指向一个判断——规则策略的瓶颈不在“能不能写出合法代码”，而在“能不能把战略意图翻译成闭环程序”。论文报告几乎所有提交都能编译、遵守 SDK、合法执行数千帧，真正拉开差距的是四类失败模式：语义落地（合法动作静默失效，如 GPT-5.6 Luna 买了随从却从不放上场，80,640 场空棋盘且零异常）、优先级排序（局部激进启发式饿死真正胜利条件，如 Doubao 英雄伤害最高 34,696 却只赢 26.2%，DeepSeek 1214 平均死亡多于击杀却赢 54.2%）、跨规则耦合（多回合计划与约束要在远距离分支和堆叠响应间保持一致，如 Quest Mage 平均 31.9% 而三套简单牌组 55–57%）、证据驱动的迭代（有纪律的配对测试优于盲目重写）。论文还指出，预训练先验与离线迭代是“门槛与乘数”而非替代：MiniMax M4 测了 28 版、Kimi 跑了 2,242 场练习仍未缩小差距，而 Opus 在 MTG Commander 四轮从 3 胜升到 9 胜。

**论文自述局限**

- 模型与工具一起测试，无法分离模型技能与编码工具技能。
- 每个参赛者只跑一次开发，重复运行可能改变名次。
- 没有对 DRL 的最终测试，所有对 Hokoff 的胜利都来自开发期对局。
- 条件不完全一致：提示、联网权限、引擎类型在不同游戏间不同。
- 范围较窄：MOBA 与 RTS 只做 1v1，Base-H 只用一种 bot。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 黑盒编码智能体可以在离线阶段写出、测试并演化独立规则策略，冻结后实时对战零 LLM 调用；GPT-6.3 Astra 在它参加的 7 款游戏中全部第一。
- 代码与动作日志联合审计能暴露零异常但输掉比赛的静默缺陷，例如 80,640 场空棋盘和 2,886/5,040 场因锁定卡提前返回导致的空棋盘。
- 多人相对分数依赖同桌对手池；Base-H 用固定参考桌在减少近 90% 比赛的同时保留 55/56 组内排序，并反转 12/64 跨组比较。
- 四类失败模式（语义落地、优先级排序、跨规则耦合、证据驱动迭代）解释了合法代码为何仍会输。

**结论成立的条件**

- 开发预算为 60 到 150 分钟，策略规模约 200 到 2,000 行；更大规模未验证。
- 每个参赛者每个条件只跑一条开发轨迹，名次描述提交策略而非模型多次运行平均。
- 各游戏条件不完全一致（联网权限、提示、引擎类型不同），跨游戏比较需谨慎。
- Warcraft III 是进行中结果，Hearthstone S1 是未封存试验，Battlegrounds R3 改了提示且未纳入 Base-H。
- 对 Hokoff DRL 的胜利仅来自开发期，最终策略未测试。

**仍不确定或未覆盖的部分**

- 模型能力与编码工具能力的贡献无法分离。
- 重复开发运行是否会改变名次，材料未报告。
- 初稿与最终策略的对比（分离基础先验与迭代增益）尚未做。
- 单个缺陷补丁的因果效应未做隔离消融（如 MiniMax M3.1 Flash 的 +2.37 分包含其他修改）。
- Base-H 的 bot 在开发期对参赛者可见，锚点本身有局限；且只用一种 bot。
- 能否迁移到驾驶或工业控制，论文明确说仍有待证明。

> **带走一句话**
>
> 这篇论文的实用价值不在于“某个模型赢了七款游戏”，而在于展示了一条可审计的路径：用黑盒模型在离线程序空间合成白盒规则，冻结后零调用执行，再用代码审计和固定锚点把“为什么输”和“分数能不能比”变成可检查的问题。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 3 句 — “GPT-6.3 Astra ranks first in all seven games it entered” 支持：主结果：Astra 在它参加的七款游戏中全部排名第一。
- **[S2]** §4.1 第 2 段 — “the sole exception is the top two, where Astra and Carbon both win about 99% against the other five entrants yet split 66–34 head-to-head” 支持：主结果：直接相对竞技能在饱和之上区分前两名。
- **[S3]** §4.3 第 3 条 — “Under Base-H, 9 of 16 Battlegrounds policies score below the 4.500 all-bot heuristic baseline” 支持：主结果：Battlegrounds 多数策略低于全 bot 启发式基线。
- **[S4]** §1 第 2 段 — “once development finishes, each evaluated version is frozen to run in real time with zero LLM calls” 支持：方法：开发结束后冻结代码，实时对战零 LLM 调用。
- **[S5]** §3.1 第 1 段 — “Once time is up, the code is sealed on official tracks, and matches run without LLM calls, neural networks, or network access.” 支持：方法：封存后评测无 LLM、无神经网络、无网络访问。
- **[S6]** §4.2 第 1 段 — “Astra won 9 of 99 games and Carbon 8 of 50, both including a win at Level 7” 支持：主结果条件：对 Hokoff DRL 的胜利来自开发期练习。
- **[S7]** §4.2 第 1 段末句 — “the final policies have not yet been tested against Hokoff, so they show that such wins are possible, not that the policies are stronger than DRL” 支持：条件：开发期胜利不能说明最终策略强于 DRL。
- **[S8]** §5.1 第 1 段 — “GPT-5.6 Luna bought minions but never placed them, and finished all 80,640 of its Battlegrounds games with an empty board” 支持：审计：零异常但导致 80,640 场空棋盘的静默缺陷。
- **[S9]** §5.1 第 1 段 — “leaving 2,886 of 5,040 games with an empty board despite legal lower-tier plays” 支持：审计：锁定卡提前返回导致 2,886/5,040 场空棋盘。
- **[S10]** §5.2 第 1 段 — “Doubao 2.2 Turbo deals the most hero damage of all entrants (34,696) yet wins only 26.2% of its games” 支持：分析：优先级排序失败，高伤害不等于高胜率。
- **[S11]** §5.3 第 1 段 — “Testing more versions did not help by itself: MiniMax M4 tested 28 and finished sixth, while Carbon tested 12 and finished second.” 支持：消融/分析：测试版本数本身不保证提升。
- **[S12]** §5.3 第 1 段 — “In Battlegrounds, systems that practiced on more random seeds tended to score higher ( $\rho$ between 0.56 and 0.88 in three groups of eight).” 支持：消融/分析：种子覆盖与成绩正相关，但论文注明是关联。
- **[S13]** §5.3 第 2 段 — “Bigger edits did not guarantee sustained gains.” 支持：消融/分析：更大代码改写不保证持续收益。
- **[S14]** §5.3 第 3 段 — “When the Battlegrounds prompt was revised to stress using the full hour, two of eight systems scored higher and six lower” 支持：消融/分析：提示修改的影响无法与单次运行噪声分离。
- **[S15]** §6.1 第 2 段 — “Within a group, Base-H preserves 55 of 56 within-cohort comparisons ( $\rho=0.976$ and $1.000$ ) with nearly 90% fewer games.” 支持：校准：Base-H 在减少近 90% 比赛的同时保留组内排序。
- **[S16]** §6.1 第 2 段 — “Across groups, it reverses 12 of 64 comparisons, all favoring R1, and 11 of those have confidence intervals that exclude zero” 支持：校准：跨批次比较有 12/64 被反转，说明原始分数不可直接比较。
- **[S17]** §6.1 第 2 段 — “GPT-6.2 Astra had the higher raw score, but GPT-6.3 Astra leads by 0.580 points under Base-H (95% CI $[0.289,0.871]$ ).” 支持：校准：两位批次冠军在 Base-H 下互换。
- **[S18]** §5.4 第 1 段 — “Almost every policy compiles, obeys the SDK, and executes legally for thousands of frames.” 支持：分析：瓶颈不在写合法代码，而在把战略意图翻译成闭环程序。
- **[S19]** §5.4 第 2 段 — “Without strong base priors for code structure and self-verification, extra iterations spin in place” 支持：分析：预训练先验与离线迭代是门槛与乘数关系。
- **[S20]** §4.2 第 2 段 — “tens of millions of heavily cached offline tokens amortize once into a 353-line standalone file that then executes all 600 official tournament matches with zero online LLM calls” 支持：方法/成本：离线 token 摊销为 353 行文件，600 场官方比赛零在线调用。
- **[S21]** §7 Limitations 第 1 条 — “Model and tool are tested together. We cannot separate a model’s skill from that of its coding tool.” 支持：局限：模型与工具能力无法分离。
- **[S22]** §7 Limitations 第 2 条 — “One run per entrant. Repeated development runs could change the ranks.” 支持：局限：每个参赛者只跑一次开发。
- **[S23]** §7 Limitations 第 4 条 — “Uneven conditions. Prompts, web access, and engine type differ between games.” 支持：条件：各游戏提示、联网权限、引擎类型不同。
- **[S24]** §7 Limitations 第 5 条 — “Narrow scope. The MOBA and RTS games are 1v1 only, and Base-H uses a single type of bot.” 支持：局限：范围较窄，Base-H 只用一种 bot。
- **[S25]** §7 第 3 段 — “Whether this carries over to driving or industrial control remains to be shown.” 支持：边界：能否迁移到驾驶或工业控制尚未证明。
- **[S26]** §5.4 第 2 段 — “Benchmarking first drafts against final frozen policies to measure that split directly is a clear priority for future work.” 支持：未覆盖：初稿与最终策略对比尚未做。
- **[S27]** 附录 D 第 2 条 — “we note that other R2 $\to$ R3 edits also occurred, so the full $+2.37$ gain cannot be attributed solely to this patch without an isolated ablation” 支持：消融：空棋盘补丁的因果贡献未被隔离测量。
- **[S28]** §3.2 第 1 段 — “Five games are official evaluations, Warcraft III is still in progress (68 of 72 matches), and Hearthstone S1 is an unsealed trial.” 支持：条件：Warcraft III 进行中，Hearthstone S1 未封存。
- **[S29]** §3.2 第 2 段 — “We evaluate one development trajectory per entrant and condition, so a rank describes the submitted policy rather than a model’s multi-run average” 支持：条件：名次描述提交策略而非模型多次运行平均。
- **[S30]** §6.1 第 2 段末句 — “Base-H has its own limit, since its bot was available to entrants during development.” 支持：局限：Base-H 的 bot 在开发期对参赛者可见。

**论文自述局限**

- 模型与编码工具一起测试，无法分离模型技能与工具技能。
- 每个参赛者只跑一次开发，重复运行可能改变名次。
- 没有对 DRL 的最终测试，所有对 Hokoff 的胜利都来自开发期对局。
- 条件不完全一致：提示、联网权限、引擎类型在不同游戏间不同。
- 范围较窄：MOBA 与 RTS 只做 1v1，Base-H 只用一种 bot。
- Base-H 的 bot 在开发期对参赛者可见，锚点本身有局限。

**建议后续验证**

- 用封存策略对 Hokoff L0–L7 做最终测试，验证开发期胜利能否转化为正式对局优势。
- 把初稿与最终冻结策略对比，分离基础模型先验与迭代增益。
- 重复从零开发运行，估计名次对合成随机性的敏感度。
- 对单个缺陷补丁做隔离消融（如 MiniMax M3.1 Flash 的锁定卡提前返回修复），测量其因果贡献。
- 扩展 Base-H 到更多样的固定参考对手池，并检验锚点 bot 对参赛者可见时的影响。
- 在更大策略规模（超过 2,000 行）和更多品类（非 1v1）上验证方法是否仍成立。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49047/fig-01.png)

*图 1：Figure 1: AI-Esport Bench at a glance. Coding agents write and evolve standalone rule policies offline, and the frozen code then plays seven games without any LLM calls. The rules shown are paraphrased, in source order, from GPT-6.3 Astra’s Honor of Kings policy. ｜ 出处：https://arxiv.org/html/2612.49047v1/fig_cover.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49047/fig-02.png)

*图 2：Figure 4: The seven games. Bars show the number of matches; Battlegrounds supplies almost all of them. A dash means that no budget is reported. Appendix Table 2 lists engines, languages, scoring, and how sides are balanced. ｜ 出处：https://arxiv.org/html/2612.49047v1/fig_atlas.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49047/fig-03.png)

*图 3：Figure 5: Every entrant’s rank and score. Darker cells are better ranks relative to the number of entrants. The last two columns are not final results. Systems below the gap entered one game only. Reasoning-effort variants of Claude Fable 5.2 and Gemini 4 Carbon share a row, and two further Battlegrounds groups are in Appendix A . ｜ 出处：https://arxiv.org/html/2612.49047v1/fig_rank_matrix.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49047/fig-04.png)

*图 4：Figure 7: Inside GPT-6.3 Astra’s 353-line Honor of Kings policy. The policy asks its questions in a fixed order and acts on the first “yes”. Left: a frame from a sealed match. Right: selected rules in source order, answered by us for this kind of frame; they are not copied from the action log. ｜ 出处：https://arxiv.org/html/2612.49047v1/fig_policy_ladder.png*

---

## 论文 D｜Video-as-Code: Compressing Videos into Executable Scene Programs

> **本篇主线：**用编码智能体把视频写成可执行三维场景程序，在比特预算内联合优化代码与场景数据。

- 方向：Agentic AI / LLM 基础
- 任务：Agentic AI · arXiv cs.CV
- 原文链接：https://arxiv.org/abs/2612.49045v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

视频压缩长期面对一个矛盾：低码率下，传统编码器倾向于把细节抹平，而生成式编解码器虽然能“补”出纹理，却可能改掉原内容、在帧间产生抖动。论文从计算机图形学的一个老想法出发：如果一段视频可以由一个紧凑的场景描述渲染出来，那么反过来，是否可以用“程序”来压缩视频？

这个想法并不新。材料回顾，1980 年代末的模型基视频编码就尝试传输三维模型和运动参数，让解码端重合成视频；但当时开放场景理解能力有限，方法多局限于人脸等预定义类别，难以泛化到任意真实视频，也逐渐淡出。近年来 LLM 与编码智能体的进展改变了条件：给定视频，智能体可以理解场景、写代码在三维中重建、检查渲染帧并迭代修改代码。论文因此重新审视这条路线。

值得读的地方在于，论文没有停留在“让智能体写一个能重建视频的程序”，而是进一步追问：重建得出来不等于压得下去。直接重建动态场景往往产生稠密几何和高分辨率纹理，体积可能和原压缩视频相当甚至更大；纹理图又常常占据码流大头。论文的核心贡献是把“程序合成”和“率失真优化”接成一个闭环，并引入可微着色模块，把外观拆成“显式存储的基纹理”和“渲染时计算的细节”。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 agentic-ai 与 llm-foundations 交叉下的“编码智能体做视频压缩”方向，具体任务可以形式化为：给定一段视频 $X=(I_{1},\ldots,I_{T})$ 和一个比特预算 $B$，输出一个自包含的场景程序 $P$ 及其数据 $\theta$，使得按原始相机轨迹解码得到的重建视频 $\widehat{X}_{b}$ 在失真 $D$ 上尽量小，同时完整码流长度 $R(b)$ 不超过 $B$。

*任务输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 视频帧序列 $X=(I_{1},\ldots,I_{T})$；比特预算 $B$；原始相机轨迹（解码按此轨迹播放） |
| 输出 | 场景程序 $P$（代码）与量化编码后的场景数据 $\theta$（几何、运动控制、纹理、学习权重等），打包为码流 $b$ |
| 成功标准 | 在 $R(b)\leq B$ 约束下最小化重建失真 $D(X,\widehat{X}_{b})$；实验用 LPIPS、DISTS、PSNR、FID 衡量 |
| 解码端要求 | 论文明确“At the decoder, code is all you need”：所有 LLM 推理和参数优化都在编码端完成 |

与一般“视频转代码”任务的区别在于，论文把码率约束写进了目标函数，并且要求码流长度包含所有视频特定代码、数据和头部；所有视频共享解释器和运行时库。这意味着“程序写得越通用越短”本身也是优化对象，而不仅仅是重建质量。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

论文指出的缺口有两层。第一层是历史路线：模型基视频编码依赖预定义模型，难以处理任意真实视频和精细视觉细节。第二层是当前路线：即使编码智能体能写出忠实重建视频的三维程序，也不保证压缩——直接重建动态场景常产生稠密几何和高分辨率纹理，体积可能不降反升；而纹理图往往是码流的主要部分，压得太狠又会严重损害视觉保真度。

更具体地说，论文认为仅靠提示词让智能体写程序，有两个未解决的问题：其一，智能体需要估计大量连续参数（几何、运动、神经纹理特征、着色器权重），仅靠视觉检查难以达到所需精度；其二，比特预算必须覆盖所有视频特定代码、资产和网络权重，一个能忠实复现源视频的程序仍可能远离率失真最优。

**既有路线及其局限（据材料 Related Work）**

- 模型基视频编码（1980s–1990s）：传输三维模型和运动参数，解码端重合成；局限是需要预定义模型，只能处理人脸等少数类别，难以泛化到任意真实视频并复现精细细节。
- 通用视频编码器（H.264/AVC、HEVC、VVC）：用运动补偿预测和残差变换编码利用时空冗余；材料指出在极低码率下，最小化像素失真倾向于抹平细纹理。
- 神经视频编解码器（端到端优化、学习时序上下文）：提升压缩效率；但极低码率下仍面临像素失真与感知质量的权衡。
- 生成式视频编解码器（GLC-Video、GVC-RT、S2VC、YODA 等）：用学习先验合成缺失细节，显著改善感知质量；但保持合成细节忠实于源、帧间一致仍是挑战。
- 代码作为表示：编码智能体为数据集设计无损编解码器、按文件写程序压缩、从网格或单图恢复三维建模操作、从字幕构建场景；Code-as-VAE 用固定图像操作集把视频编码为程序。论文认为 VaC 的区别是为每个视频生成渲染程序，并在单一比特预算下联合优化代码与场景数据。

> **缺口一句话**
>
> 现有路线要么受限于预定义模型、要么在极低码率下牺牲细节或引入不忠实合成；而“让智能体写程序重建视频”本身不解决码率问题——缺的是一个把程序结构、场景数据和比特分配放在同一预算下联合优化的闭环。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改的环节不是“换一个更强的编码器”，而是“改变视频的表示形式与优化方式”：把视频表示成可执行的三维场景程序，然后让编码智能体在重建误差和实际码流大小的双重反馈下修改程序结构、分配比特，同时用梯度细化连续参数。

为什么是这个环节？因为论文观察到，直接重建动态场景会产生稠密几何和高分辨率纹理，纹理图又占码流大头。于是它把外观拆成两部分：显式存储的压缩基纹理（RGB 纹理和紧凑神经纹理 $Z$），以及渲染时计算的细节（一个在整个视频上共享的神经着色器 $\Phi_{\omega}$）。同一表面在不同帧重复出现，因此同一组特征和着色器权重可以服务多帧；同一着色器在不同表面、不同颜色上也能预测不同残差。这样，省下来的比特可以花在共享参数上，而不是逐像素存外观。

> **改动逻辑**
>
> 把“存外观”改成“存基纹理 + 共享着色函数”，把“智能体一次性写程序”改成“两阶段闭环：先无码率约束重建，再在预算下压缩并回填误差与比特反馈”。前者解决纹理占码流的问题，后者解决程序忠实但不率失真最优的问题。

> **借力点、代价与适用边界**
>
> 借力点：LLM 编码智能体负责场景理解与程序结构修改；神经渲染的神经纹理与共享着色器负责细节合成；梯度负责连续参数拟合；直通估计器让量化参数可训练。代价：所有 LLM 推理和参数优化都在编码端，解码端只跑程序；程序需要自包含，码流要计入代码、数据和头部；论文的代理几何“为简单和一致，目前不借助外部视觉模型”。适用边界：解码按原始相机轨迹播放，因此可以丢弃从未进入视野的场景元素；实验集中在 0.010–0.015 bpp 的低码率区间和 1920×1080 的 UVG/HEVC-B 序列。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

VaC 的编码流程分两大阶段：第一阶段无码率约束地重建动态场景，得到参考重建 $X^{0}$；第二阶段在给定比特预算下压缩场景表示，并用源视频监督补偿压缩失真。两个阶段都包含两层优化：编码智能体编辑程序 $P$ 并初始化新组件，梯度在固定 $P$ 下细化连续参数 $\theta$。渲染误差指导智能体修改，压缩阶段还会计入各组件的实测码率成本。

*方法输入输出与关键组件*

| 环节 | 输入 | 输出/作用 |
| --- | --- | --- |
| 动态场景重建 | 视频帧 $X$、相机轨迹 | 程序 $P$ 与参数 $\theta$：几何、运动、材质、程序规则；参考重建 $X^{0}$ |
| 可微着色 | 基 RGB 图像 $Y_{t}$、几何线索 $G_{t}$、神经纹理 $Z$、着色器 $\Phi_{\omega}$、图像处理 $\mathcal{C}_{\psi}$ | 重建帧 $\widehat{I}_{t}$；$Z$ 与 $\omega$ 全视频只传一次 |
| 率失真优化 | 各组件码率、重建误差、候选码流 | 在 $R(b)\leq B$ 下选择程序结构与比特分配 |
| 沿相机轨迹解码 | 程序 $P$、数据 $\theta$、原始相机轨迹 | 只保留可见表面，直接计算投影位置/深度/纹理坐标，光栅化得到 $U_{t}$ |

**从输入到输出的操作步骤**

1. **步骤 1：动态场景重建**：智能体比较帧间差异，分离相机运动与物体运动；用几何基元或由深度样本反投影得到的网格构建三维代理。刚性连接部件共享变换，铰接部件可走独立轨迹。渲染器在时刻 $t$ 产生表面对应图 $U_{t}$，每个像素 $p$ 的 $U_{t}(p)$ 标识可见表面及其局部纹理坐标，使不同帧中观测同一表面点的像素共享纹理位置。
2. **步骤 2：重建误差反馈与参数拟合**：比较源帧与渲染帧，用平方 RGB 差定位像素失真，并把 LPIPS 和 DISTS 结构项的区域贡献映射到局部（附录 A）。智能体用 $U_{t}$ 跨帧追踪误差：跟随表面点的误差提示纹理问题，遮挡边界附近的误差可能来自运动或深度排序。修改程序结构后，固定结构并反传像素与感知损失，细化相机运动、表面颜色等连续参数；跨帧测试后保留重建 $X^{0}$ 作为压缩参考。
3. **步骤 3：可微着色与纹理压缩**：用基 RGB 纹理存基础颜色，用紧凑神经纹理 $Z$ 存学习特征。时刻 $t$ 渲染器产生基 RGB 图像 $Y_{t}$ 和几何线索 $G_{t}$；对每个像素 $p$ 在可见表面点 $U_{t}(p)$ 采样 $Z$ 得到特征图 $F_{t}$。共享着色器 $\Phi_{\omega}$ 从 $Y_{t}$、$F_{t}$、$G_{t}$ 的局部邻域预测 RGB 残差，再经可微图像处理 $\mathcal{C}_{\psi}$ 调整亮度、颜色和对比度。$Z$ 和 $\omega$ 全视频只传一次；智能体选择 $Z$ 的分辨率和覆盖区域，也可以完全省略 $Z$ 或禁用着色器。
4. **步骤 4：组件编码与参数拟合**：智能体设置每个纹理的分辨率和编码质量、运动与外观的采样间隔、每组参数的量化步长；编码器跟踪各组件大小并在完整码流上测量 $R$。纹理压缩会改变着色器输入，因此用播放时可用的基纹理重新拟合着色器：固定 $P$，通过式 (2) 反传更新 $Z$、$\omega$、$\psi$。损失函数式 (3) 平衡感知相似度与像素保真度，直通估计器让量化参数在前向使用量化值、反向按恒等处理。
5. **步骤 5：程序修订与比特反馈**：智能体比较 $X^{0}$ 与 $\widehat{X}_{b}$ 相对源 $X$ 的误差，用 $U_{t}$ 追踪新误差来源。例如某表面在存储采样点处清晰、采样点之间模糊，则加密时间采样可能比提高纹理质量更有效。比特反馈用式 (4) 的每额外比特失真下降 $g(a,b)$ 比较不同组件的花费：可以降低 RGB 分辨率以换取更密的神经纹理，因为两者喂给同一着色器，需重新拟合参数评估联合变化。最后检查完整码流大小并在全片上评估。
6. **步骤 6：沿相机轨迹解码**：解码器只需要沿记录相机路径的表面对应关系：丢弃从未可见的几何和纹理区域；对可见表面，常可把物体运动与相机投影合并成直接映射到屏幕位置和深度的函数，光栅化这些投影表面恢复 $U_{t}$ 供着色使用，避免每帧重建完整三维场景。

**公式**

```text
$\min_{P,\theta}\ D(X,\widehat{X}_{b})\qquad\text{subject to}\quad R(b)\leq B$
```

**白话：**白话解释：$P$ 是场景程序（代码），$\theta$ 是程序关联的数据（几何、运动、纹理、学习权重）；$b$ 是量化编码 $\theta$ 并与 $P$ 的代码打包后的码流；$\widehat{X}_{b}$ 是解码重建视频；$D$ 是逐帧平均的重建失真；$R(b)$ 是码流比特数，包含所有视频特定代码、数据和头部。整体在码率不超过预算 $B$ 的前提下最小化失真。

**公式**

```text
$F_{t}(p)=Z\bigl(U_{t}(p)\bigr),\qquad \widehat{I}_{t}=\mathcal{C}_{\psi}\bigl(Y_{t}+\Phi_{\omega}(Y_{t},F_{t},G_{t})\bigr)$
```

**白话：**白话解释：$U_{t}(p)$ 是像素 $p$ 在时刻 $t$ 对应的可见表面点及其局部纹理坐标；$Z$ 是紧凑神经纹理，采样得到特征图 $F_{t}$；$Y_{t}$ 是基 RGB 图像，$G_{t}$ 是几何线索（如表面身份）；$\Phi_{\omega}$ 是共享神经着色器，从局部邻域预测 RGB 残差；$\mathcal{C}_{\psi}$ 是可微图像处理，调整亮度、颜色、对比度。$Z$ 和 $\omega$ 全视频只传一次。

**公式**

```text
$\mathcal{L}_{\mathrm{fit}}=\lambda_{p}\,\mathrm{LPIPS}(\widehat{A},A)+\lambda_{d}\,\mathrm{DISTS}(\widehat{A},A)+\lambda_{1}\langle|E|\rangle+\lambda_{2}\langle E^{2}\rangle$
```

**白话：**白话解释：$A$ 和 $\widehat{A}$ 是从源帧和渲染帧采样的对应 RGB 块；$E=\widehat{A}-A$；$\langle\cdot\rangle$ 对像素和通道取平均。前两项是感知相似度，后两项是像素保真度（绝对误差和平方误差），$\lambda$ 平衡两者。

**公式**

```text
$g(a,b)=\frac{D(X,\widehat{X}_{a})-D(X,\widehat{X}_{b})}{R(b)-R(a)}$
```

**白话：**白话解释：对两个候选码流 $a$、$b$（$R(b)>R(a)$），$g$ 表示每多花一比特带来的失真下降。智能体用它比较“在一个组件上多花比特”与“在另一个组件上省比特”的收益，例如降低 RGB 分辨率以换取更密的神经纹理。

> **贯穿例子：YachtRide 中的岸线、远水与前景波浪**
>
> 在 YachtRide 中，相机平移时岸线上的同一点在图像中移动，但在表面坐标中外观不变，因此一张全景纹理就能覆盖整个镜头：岸线用 $2968\times 178$ 分辨率、1 个采样、AVIF 质量 47，占 6.816 kB。水面即使在表面坐标中也在变化，所以智能体在“每次采样的质量”和“更新频率”之间权衡：远水用 $1440\times 468$、11 个采样、质量 30，占 46.012 kB；前景波浪用 $1366\times 358$、17 个采样、质量 24，占 79.759 kB。最终场景程序占 272.655 kB。这个例子说明比特分配不是均匀的，而是由表面的时间变化和每次观测的编码成本共同决定。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：使用 UVG 全部 7 个序列和 HEVC-B 全部 5 个序列的前 96 帧，分辨率 $1920\times 1080$。对比方法包括 VVC 参考编码器 VTM-17.0、DCVC-RT，以及四个生成式编解码器 GLC-Video、GVC-RT、S2VC、YODA。编码智能体使用 Codex 中的 GPT-6.3 Astra，默认推理强度 Max。每个序列设置六个比特预算，取自两个 GVC-RT 和四个 YODA 码流的大小。指标为 LPIPS（AlexNet）、DISTS、RGB PSNR 和基于 patch 的 FID。

*表 1：相对 VTM-17.0 的 BD-metric（0.010–0.015 bpp，对 log 码率取均值；PSNR 单位 dB）*

| 方法 | UVG LPIPS↓ | UVG DISTS↓ | UVG PSNR↑ | UVG FID↓ | HEVC-B LPIPS↓ | HEVC-B DISTS↓ | HEVC-B PSNR↑ | HEVC-B FID↓ | 平均 LPIPS↓ | 平均 DISTS↓ | 平均 PSNR↑ | 平均 FID↓ |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DCVC-RT | +0.004 | +0.010 | +0.373 | +13.754 | +0.000 | +0.008 | +0.382 | +15.905 | +0.002 | +0.009 | +0.377 | +14.829 |
| GLC-Video | −0.108 | −0.060 | −7.913 | −23.823 | −0.137 | −0.058 | −7.408 | −46.043 | −0.123 | −0.059 | −7.661 | −34.933 |
| GVC-RT | −0.098 | −0.067 | −8.068 | −33.597 | −0.116 | −0.062 | −6.835 | −47.675 | −0.107 | −0.064 | −7.451 | −40.636 |
| S2VC | −0.069 | −0.047 | −4.057 | −17.672 | −0.088 | −0.051 | −3.813 | −35.678 | −0.078 | −0.049 | −3.935 | −26.675 |
| YODA | −0.132 | −0.090 | −8.290 | −36.607 | −0.162 | −0.095 | −7.925 | −55.324 | −0.147 | −0.093 | −8.107 | −45.966 |
| Ours | −0.148 | −0.102 | −4.169 | −42.444 | −0.175 | −0.101 | −3.766 | −60.834 | −0.162 | −0.102 | −3.967 | −51.639 |

数字解读：在 0.010–0.015 bpp 区间，VaC 在两个数据集上的平均 LPIPS、DISTS、FID 都是所列方法中最低的（负值表示相对 VTM-17.0 的改善更大）。PSNR 方面，VaC 平均为 −3.967 dB，与 S2VC 的 −3.935 dB 相近，但比 GLC-Video（−7.661）、GVC-RT（−7.451）、YODA（−8.107）高出 3.48–4.14 dB；相对 DCVC-RT（+0.377 dB）则仍有差距。论文明确说“These gains come at some cost in PSNR relative to DCVC-RT”。

定性观察：论文报告 DCVC-RT 倾向于抹平细纹理、模糊复杂结构；生成式编解码器恢复更丰富纹理但有时改变原内容，例如 Cactus 中扑克牌文字被扭曲，而 VaC 保留原字母并恢复更多锅的细纹理。在 ShakeNDry 中 DCVC-RT 丢失狗周围大量水雾，BQTerrace 中栏杆与水混在一起；VaC 保留更多水雾和波纹，同时让栏杆与水保持区分。时间稳定性方面，GLC-Video、GVC-RT、YODA 出现不同程度的边缘抖动和颜色闪烁，VaC 与 DCVC-RT 保持更稳定的水平带。

> **读数字前先看条件**
>
> 这些结论限定在：UVG 7 个序列和 HEVC-B 5 个序列的前 96 帧、$1920\times 1080$、0.010–0.015 bpp 区间；BD-metric 是相对 VTM-17.0 在 log 码率上的均值差，每个数据集等权平均；GLC-Video 的码率是熵估计而非实测码流；S2VC 和 GVC-RT 的部分曲线取自已发表结果；FID 用每帧 49 个重叠 $256\times 256$ patch 的 Inception 特征。论文没有报告编码/解码时间或计算成本的主结果，也没有报告超出该码率区间的表现。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持主结果中“最低平均 LPIPS/DISTS/FID”的表述；S2 支持 PSNR 相对 DCVC-RT 有代价、相对三个生成式编解码器高 3.48–4.14 dB；S3 支持实验条件（数据集、帧数、分辨率、智能体与预算设置）。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **可微着色各分支（表 2）** ｜ 状态：已报告
  - 设置：在 12 个序列、六个码率上使用固定码流，分别去掉神经纹理、神经着色、图像处理、两者同时去掉，与完整模型比较 LPIPS/DISTS/PSNR。
  - 结果：完整模型在全部六个码率上 LPIPS 和 DISTS 最低；去掉神经着色或同时去掉两分支时 LPIPS/DISTS 明显变差且 PSNR 略高；去掉神经纹理时 LPIPS/DISTS 变差且 PSNR 下降；去掉图像处理时感知指标略差、PSNR 略高。论文称在 0.011 bpp 启用两分支大致把 LPIPS 和 DISTS 减半，同时 PSNR 降低 0.50 dB。
  - 判断：共享着色器与神经纹理主要贡献感知质量，代价是部分 PSNR；图像处理带来较小但一致的感知增益。
- **两阶段编码 vs 直接编码（表 3、§4.3）** ｜ 状态：已报告
  - 设置：在 ParkScene 和 YachtRide 上，相同比特预算下比较直接编码与“先重建再压缩”的两阶段策略。
  - 结果：论文称两阶段重建在压缩前进行，平均提升 PSNR 3 dB；表 3 中 ParkScene 从 Vanilla Agent 的 22.598 dB 到 Two-stage coding 的 26.141 dB，YachtRide 从 Early direct 的 22.398 dB 到 24.681 dB。
  - 判断：先无码率约束重建、再压缩表示，比直接面向码率编码更有效。
- **误差反馈与比特反馈（表 3、图 8、§4.3）** ｜ 状态：已报告
  - 设置：在两阶段编码基础上依次加入误差反馈、比特反馈，在固定预算下比较 ParkScene 和 YachtRide。
  - 结果：ParkScene LPIPS 从 0.3448 降到 0.3139（+误差反馈）再降到 0.2915（+比特反馈）；YachtRide 从 0.2388 降到 0.2187 再降到 0.1809。论文称两种反馈合起来相对仅两阶段编码平均降低 LPIPS 近 20%。
  - 判断：误差反馈帮助恢复缺失结构，比特反馈帮助在固定预算下重新分配比特；两者对感知质量有叠加收益。
- **基纹理与神经着色的比特分配（附录 B、§4.2）** ｜ 状态：已报告
  - 设置：在 ParkScene 上比较两种分配：94.0 kB 背景纹理 + 无局部特征的神经着色器；80.6 kB 纹理 + 11.4 kB 神经着色（含二值神经纹理）。
  - 结果：着色前更细的基纹理 LPIPS 更低；优化后第二种分配把 LPIPS 从 0.1955 降到 0.1805、DISTS 从 0.0919 降到 0.0853，程序大小从 133.7 kB 降到 131.7 kB，PSNR 代价 0.42 dB。
  - 判断：只看基纹理的编码器会做出相反分配；共享着色让“更粗基纹理 + 局部特征”在感知上更优。
- **沿相机轨迹解码的专用解码器（附录 D）** ｜ 状态：已报告
  - 设置：在 Jockey 上把物体坐标到三维再到图像的完整变换替换为直接计算投影位置、深度和纹理坐标，丢弃隐藏部分并保留深度测试。
  - 结果：每帧三角形数从 187,820 降到 85,990；在 RTX 4080 SUPER 上中位端到端解码时间从 5.082 秒降到 4.184 秒（17.7% 改善），程序仅增加 505 字节（约 130 kB 基础上）；六个码率下平均 LPIPS/DISTS 变化低于 $10^{-5}$，PSNR 变化低于 $10^{-4}$ dB。
  - 判断：沿记录轨迹解码可在几乎不损失质量的前提下减少几何计算和三角形数量。
- **外部视觉模型初始化几何代理** ｜ 状态：未报告
  - 设置：论文在结论中说明当前为简单和一致，构建代理时不使用外部视觉模型；未报告使用分割、深度估计或前馈三维重建初始化的对照实验。
  - 结果：材料未提供该实验。
  - 判断：这是论文自述的未来方向，不是已报告的消融。
- **跨视频共享神经材质库** ｜ 状态：未报告
  - 设置：论文在结论中提出可学习共享神经材质库、只编码场景特定纹理变化；未报告实验。
  - 结果：材料未提供该实验。
  - 判断：这是未来工作，不是已报告的消融。
- **编码端计算成本/时间消融** ｜ 状态：材料缺失
  - 设置：论文报告了解码端时间（附录 D），但材料没有给出编码端 LLM 推理与梯度优化的时间或成本对照。
  - 结果：材料未提供。
  - 判断：无法从现有材料判断编码端开销对方法可用性的影响。

分析段落：表 2 的消融显示，感知指标与 PSNR 之间存在明确取舍——完整模型在 LPIPS/DISTS 上最好，但 PSNR 低于去掉着色分支的版本。论文没有把这种取舍写成“无效”，而是把它作为设计选择：用少量 PSNR 换取感知质量和时间稳定性。表 3 的智能体变体消融则显示，两阶段编码、误差反馈、比特反馈和可微着色是逐步叠加的：在 ParkScene 上，完整模型把 LPIPS 从 Vanilla Agent 的 0.4151 降到 0.1724，同时总码流从 134.652 kB 降到 134.038 kB；在 YachtRide 上从 0.2562 降到 0.1278，总码流从 134.676 kB 降到 144.901 kB（预算为 147.789 kB）。这说明比特反馈和着色模块改变的是“比特花在哪里”，而不只是“花多少”。

**论文自述局限与未来方向（据 §5 与 Impact Statement）**

- 当前为简单和一致，构建三维代理时不使用外部视觉模型；论文认为可通过分割隔离物体、用深度估计或前馈三维重建初始化几何来改进。
- 合成细节可能错误表示文字或物体；需要精确记录的应用应保留源视频。
- 播放器应隔离不受信任的场景程序（安全考虑）。
- 论文提出可跨视频学习共享神经材质库、只编码场景特定纹理变化，以及用智能体三维代理引导扩散模型以减少闪烁，但这些是未来工作，未在本文验证。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在 UVG 和 HEVC-B 的 0.010–0.015 bpp 区间，VaC 的平均 LPIPS、DISTS、FID 是所列方法中最低的。
- 相对 GLC-Video、GVC-RT、YODA，VaC 的平均 PSNR 高 3.48–4.14 dB；相对 DCVC-RT 仍有 PSNR 差距。
- 共享神经着色器与神经纹理在六个码率上降低 LPIPS/DISTS，代价是部分 PSNR；图像处理带来较小但一致的感知增益。
- 两阶段编码相对直接编码平均提升 PSNR 3 dB；误差与比特反馈合起来相对仅两阶段编码平均降低 LPIPS 近 20%。
- 在 ParkScene 上，把比特从基纹理转向神经着色可在感知指标上更优，尽管着色前更细的基纹理 LPIPS 更低。
- 沿相机轨迹的专用解码器在 Jockey 上把每帧三角形数从 187,820 降到 85,990，中位解码时间从 5.082 秒降到 4.184 秒，质量变化可忽略。

**结论成立的条件**

- 码率区间限定在 0.010–0.015 bpp；超出该区间的表现材料未报告。
- 数据集限定为 UVG 7 个序列和 HEVC-B 5 个序列的前 96 帧，分辨率 $1920\times 1080$。
- 解码按原始相机轨迹播放，因此可以丢弃从未可见的场景元素；换相机轨迹或需要自由视角时，该优化不成立。
- 所有视频共享解释器和运行时库；码流长度包含视频特定代码、数据和头部。
- 编码智能体为 Codex 中的 GPT-6.3 Astra（Max 推理强度）；换用其他智能体或模型的效果材料未报告。
- GLC-Video 的码率是熵估计；S2VC 和 GVC-RT 的部分曲线取自已发表结果。

**仍不确定或未覆盖的部分**

- 编码端 LLM 推理与梯度优化的时间、计算成本没有主结果报告；材料只给出解码端时间。
- 没有报告超出 0.010–0.015 bpp 的率失真表现，也没有报告更高分辨率或更长视频的结果。
- 没有报告使用外部视觉模型（分割、深度、前馈三维重建）初始化几何代理的对照实验。
- 没有报告跨视频共享神经材质库的实验。
- 没有报告与其他编码智能体或 LLM 的对比。
- 合成细节可能错误表示文字或物体，论文建议精确记录场景保留源视频；这一风险在材料中没有量化评估。

> **带走一句话**
>
> VaC 的启示不是“代码一定比像素省”，而是：当编码智能体能把视频写成可执行场景程序，并且把程序结构、场景数据和比特分配放进同一个率失真闭环时，共享着色与反馈驱动的比特重分配可以在极低码率下换来更好的感知质量——代价是部分 PSNR、编码端计算，以及对原始相机轨迹的依赖。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要 — “On UVG and HEVC-B at 0.010-0.015 bits per pixel, VaC achieves the lowest average LPIPS, DISTS, and FID among the evaluated methods” 支持：主结果中 VaC 在 0.010–0.015 bpp 区间平均 LPIPS、DISTS、FID 最低。
- **[S2]** 摘要 — “while surpassing GLC-Video, GVC-RT, and YODA by 3.48-4.14 dB in PSNR.” 支持：主结果中 VaC 相对三个生成式编解码器的 PSNR 优势为 3.48–4.14 dB。
- **[S3]** §4 Experiments 第 1 段 — “We use the first 96 frames of all seven UVG (Mercat et al., 2020) and five HEVC-B (Bossen, 2013) sequences at $1920\times 1080$ .” 支持：实验条件：UVG 7 个序列、HEVC-B 5 个序列的前 96 帧，分辨率 1920×1080。
- **[S4]** §4.1 Main Comparison 第 1 段 — “These gains come at some cost in PSNR relative to DCVC-RT. VaC achieves similar average PSNR to S2VC and outperforms the other three generative codecs by 3.48–4.14 dB.” 支持：主结果中 VaC 相对 DCVC-RT 有 PSNR 代价，与 S2VC 平均 PSNR 相近。
- **[S5]** §4.2 Effect of Differentiable Shading 第 2 段 — “At 0.011 bpp, enabling both branches roughly halves LPIPS and DISTS while lowering PSNR by 0.50 dB.” 支持：消融中可微着色两分支在 0.011 bpp 把 LPIPS/DISTS 大致减半，同时 PSNR 降低 0.50 dB。
- **[S6]** §4.3 Effect of Error and Bit Feedback 第 1 段 — “As shown in Table 8, reconstructing the scene before compression improves PSNR by 3 dB on average.” 支持：消融中两阶段编码相对直接编码平均提升 PSNR 3 dB。
- **[S7]** §4.3 Effect of Error and Bit Feedback 第 2 段 — “Together, the two feedback signals reduce LPIPS by nearly 20% on average relative to two-stage coding alone.” 支持：消融中误差反馈与比特反馈合起来相对仅两阶段编码平均降低 LPIPS 近 20%。
- **[S8]** 附录 B 最后一段 — “After optimization, however, the second allocation yields better perceptual quality, reducing LPIPS from 0.1955 to 0.1805 and DISTS from 0.0919 to 0.0853 over the full sequence, while reducing the program size from 133.7 to 131.7 kB.” 支持：消融中把比特从基纹理转向神经着色后，感知指标更优且程序更小。
- **[S9]** 附录 D 第 2 段 — “On an RTX 4080 SUPER, the specialized decoder reduces median end-to-end decoding time from 5.082 to 4.184 seconds, a 17.7% improvement, while adding only 505 bytes to the approximately 130 kB program.” 支持：消融中沿相机轨迹的专用解码器减少解码时间 17.7%，程序仅增加 505 字节。
- **[S10]** §5 Conclusion and Future Work 第 2 段 — “For simplicity and consistency, VaC currently builds it without external vision models.” 支持：论文自述局限：当前构建三维代理不使用外部视觉模型。
- **[S11]** Impact Statement — “Synthesized details may misrepresent text or objects, so applications that require an exact record should retain the source.” 支持：论文自述风险：合成细节可能错误表示文字或物体，精确记录场景应保留源视频。
- **[S12]** §3 Method 第 1 段 — “All videos share the interpreter and runtime libraries.” 支持：方法条件：所有视频共享解释器和运行时库，码流只计视频特定代码、数据和头部。
- **[S13]** §3.4 Decoding Along the Camera Trajectory 第 1 段 — “The decoder needs surface correspondences only along the recorded camera path. We discard geometry and texture regions that are never visible along this path.” 支持：方法条件：解码按原始相机轨迹播放，可丢弃从未可见的几何和纹理区域。
- **[S14]** §4 Experiments 第 2 段 — “We use GPT-6.3 Astra in Codex as the coding agent, with Max as the default reasoning effort.” 支持：实验条件：编码智能体为 Codex 中的 GPT-6.3 Astra，默认推理强度 Max。
- **[S15]** §4.1 Main Comparison 第 1 段 — “Figure 3 and Table 1 show that VaC achieves the lowest average LPIPS, DISTS, and FID on both datasets over the common rate interval.” 支持：主结果：在两个数据集的共同码率区间上，VaC 平均 LPIPS、DISTS、FID 最低。

**论文自述局限**

- 当前为简单和一致，构建三维代理时不使用外部视觉模型；论文认为可通过分割、深度估计或前馈三维重建初始化几何来改进。
- 合成细节可能错误表示文字或物体；需要精确记录的应用应保留源视频。
- 播放器应隔离不受信任的场景程序。
- 论文提出跨视频共享神经材质库、用三维代理引导扩散模型减少闪烁等未来方向，但未在本文验证。

**建议后续验证**

- 在 0.010–0.015 bpp 之外（更高和更低码率）复现率失真曲线，确认感知优势是否持续。
- 报告编码端 LLM 推理与梯度优化的时间、token 和计算成本，评估端到端可用性。
- 换用其他编码智能体或 LLM，检验程序合成与比特分配结果对智能体选择的敏感性。
- 加入使用分割、深度估计或前馈三维重建初始化几何代理的对照实验，验证论文提出的改进方向。
- 在需要精确文字或物体记录的场景中量化合成细节的错误率，验证 Impact Statement 中的风险提示。
- 测试非原始相机轨迹或自由视角解码，确认丢弃不可见区域的优化在更一般播放条件下的代价。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![（Uncaptioned image）](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49045/fig-01.png)

*图 1：Figure 1: Video compression by program synthesis. A coding agent writes a scene program that reuses geometry and textures across frames and synthesizes fine detail at playback. ｜ 出处：https://arxiv.org/html/2612.49045v1/vac/print/teaser/yacht48.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49045/fig-02.png)

*图 2：Figure 2: VaC pipeline. The agent uses rendering errors to revise the scene program. During compression, it weighs reconstruction quality against encoded size to allocate bits. Gradients refine continuous parameters in both stages. ｜ 出处：https://arxiv.org/html/2612.49045v1/body.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49045/fig-03.png)

*图 3：Figure 4: Qualitative comparison of reconstructed frames. Red and blue boxes mark the upper and lower crops, respectively. VaC retains fine textures and reduces visible distortions in printed characters and facial features. ｜ 出处：https://arxiv.org/html/2612.49045v1/BQTerrace_f00_full_GT.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49045/fig-04.png)

*图 4：Figure 5: Qualitative comparison of dynamic regions. VaC captures how the fine spray disperses as the dog shakes. In the lower sequence, the railing remains distinct from the water even as the pattern of ripples changes behind it. ｜ 出处：https://arxiv.org/html/2612.49045v1/vac/print/dynamic/ShakeNDry_f16_C_GT.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49045/fig-05.png)

*图 5：Figure 6: Temporal stability. We average the five columns in each yellow band and stack the profiles from left to right over time. Stable edges trace horizontal lines. Jitter makes them waver, and flicker breaks up uniform bands. ｜ 出处：https://arxiv.org/html/2612.49045v1/vac/print/stability/BQTerrace_wide.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49045/fig-06.png)

*图 6：Figure 7: Shared neural shading. In each row, two regions sample different colors and binary features but use the same shader $\Phi_{\omega}$ . The two colors in the neural texture denote its binary values. The Jockey view combines neighboring frames. ｜ 出处：https://arxiv.org/html/2612.49045v1/x1.png*

---

## 论文 E｜Asking or Confirming? How People and Simulated Users Answer AI Agents' Clarifying Questions

> **本篇主线：**真实用户对AI澄清菜单的回应：先决定是否留在菜单，再选选项；模拟用户几乎从不离开菜单。

- 方向：Agentic AI / LLM 基础
- 任务：Agentic AI · arXiv cs.CL
- 原文链接：https://arxiv.org/abs/2612.49042v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

基于大语言模型的AI agent在请求不明确时会停下来向用户提问，而且常常给出一个多项选择菜单：选项由agent自己写，通常把最偏好的放在第一位，还可能标为“推荐”。于是问题变成：agent到底是在“询问”新信息，还是在“确认”自己已有的方案？论文从两个公开日志中收集了21,289个这样的问题，涉及3,000多名真实用户，第一次系统比较了真实用户与LLM模拟用户对同一批问题的回答。

这个问题值得读，因为当前训练和评测“会提问的agent”的文献几乎都用语言模型或脚本充当回答者。作者检索了16篇相关论文，发现没有一篇把模拟回答与真实人的回答做比较。而模拟用户已知比真人更合作（“assistant bias”），在菜单问题上这可能是两种不同的毛病：要么偏向agent的偏好选项，要么只是从不离开菜单。两种解释看起来都表现为“第一选项比例高”，但需要不同的修复方式，只有真实回答才能区分。

论文的贡献是双重的：一方面给出真实人如何回答澄清菜单的测量（确认、改答、留空各占多少，标记和位置的作用），另一方面用同一批问题测试LLM模拟用户，拆解其偏差来源，并给出可操作的模拟用户设计建议和两个无需模型的基线。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于agentic AI中“澄清提问（clarification seeking）”与“用户模拟（user simulation）”交叉的研究线。它不训练新agent，而是测量真实用户对agent澄清问题的回答，并检验LLM模拟用户能否复现这些回答。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | agent在对话中提出的多项选择题：问题文本、2–6个选项（含顺序与是否标记推荐）、对话上下文摘录 |
| 输出（真实用户） | 四类结果之一：点击第一选项、点击其他选项、输入文字回答、不作答（留空或关闭） |
| 输出（模拟用户） | 同一四类结果，或对每个结果给出概率 |
| 成功标准 | 模拟用户的回答分布与真实用户分布的距离（总变差距离）；单题点击预测与“永远选第一项”规则的比较；概率预测相对固定回答率的对数增益 |

两个数据源覆盖不同人群：SWE-chat记录开发者与编码agent的交互（11,026个问题，443人），Agent Arena记录公众与随机抽取模型的agent的交互（10,263个问题，2,838人）。作者从两个日志各抽600个调用（共1,200个调用），把同样的问题、同样的对话位置交给Claude Haiku 5.5、Sonnet 5.6、Opus 5.6（全部调用）和GPT-6.3（200个调用）扮演用户。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，训练和评测“会提问的agent”时，回答者几乎都是语言模型或脚本，没有与真实人的回答做对照。第二，即使使用真实问题，回答也常被丢弃或只当作“agent遇到了无法推断的信息”的证据，而不分析人到底选了什么、是否离开了菜单。第三，模拟用户已知比真人更合作，但此前研究多在整段对话层面描述这种偏差，没有在单个菜单问题上定位偏差究竟出在“是否留在菜单”还是“留在菜单后选哪个”。

**前作/既有路线及其局限**

- 训练/评测会提问的agent（16篇）：回答者全部是模型或脚本，无一与真实人回答比较（材料表12）。
- 决策论式“何时提问”框架：需要“用户会给出不同答案的概率”作为输入，但该量是假设或模拟的，没有真实测量。
- LLM用户模拟器：已知更合作、更少离开对话，但偏差在整段对话层面描述，未拆解到单个菜单问题的两个决策。
- 搜索澄清与默认值研究：显示位置和默认值影响点击，但agent场景多了“agent可标推荐”和“用户可自由输入”两个特点，未覆盖。

> **缺口一句话**
>
> 没有人用真实人对同一批澄清菜单的回答，去检验LLM模拟用户到底错在“不离开菜单”还是“留在菜单后偏向agent”，也没有给出无需模型的基线来度量模拟用户的价值。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的切入点是：一个菜单问题实际上包含两个决策——是否从菜单里选一个选项（留在菜单），以及如果留下，选哪一个。作者用真实日志测量这两个决策，再用一个恒等式把模拟用户相对真人的“第一选项超额”精确拆成两部分：留在菜单的差异和留在菜单后选择的差异。这样就能判断assistant bias到底出在哪一步。

> **改动逻辑**
>
> 如果模拟用户的超额第一选项主要来自“从不离开菜单”，那么修复方式不是让模型更少偏向第一项，而是把“是否留在菜单”这个决策从模型手里拿走，用真实回答率来决定；模型只负责“留在菜单后选哪个”。这解释了为什么单纯告诉模型真实离开率没用，而改变提问方式（要概率而非单个答案）有用。

> **借力点、代价与适用边界**
>
> 借力点：真实日志提供无需模型的固定回答率（按人群、选项数、是否标记分组），模型提供对选项内容的判断。代价：菜单优先方案在单题预测上不如固定率（当模型对选项的判断不够好时），且修正需要来自同一场景的真实回答（跨人群拟合会失效）。适用边界：结论基于两个特定平台日志和少数模型，其他产品可能有不同回答率；只覆盖有菜单的问题，纯文本提问未纳入主分析。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分四步：从日志提取问题和回答并编码；定义两个决策和两个基线；把同一批问题交给模拟用户并做多种条件变化；用恒等式拆解偏差、用概率预测和修正提升模拟质量。

*输入输出与关键量*

| 量 | 定义 |
| --- | --- |
| 四类结果 | 点击第一选项 / 点击其他选项 / 输入文字 / 不作答 |
| 确认/改答/留空 | 确认=取第一选项（点击或文字）；改答=偏离第一选项；留空=其余 |
| m, f | m=点击任一选项的比例；f=点击中第一选项的比例（S=模拟用户，H=真人） |
| 第一选项技能 s | s=(A−F)/(1−F)，A=模拟用户与真人点击一致率，F=永远选第一项的规则一致率 |
| 固定回答率 | 测试调用之外、按人群/选项数/标记分组的真实结果比例，作为无需模型的基线 |
| 对数增益 | 模型概率预测相对固定回答率的平均对数概率差，可拆为离开菜单、离开方式、选项三部分 |

**操作步骤**

1. **提取与编码**：从SWE-chat和Agent Arena提取所有多项选择题及其回答。把文字回答按码本编为六类（列出、修改、新答案、反问、交给agent、转向别处），再归为确认/改答/留空三组。两次独立编码在六类上一致率86%（κ=0.83），三组上94%（κ=0.88）。
2. **定义两个决策与基线**：把回答拆成“是否留在菜单”（m）和“留在菜单后选第一项的比例”（f）。用恒等式把模拟用户的第一选项超额拆成两部分。单题点击用“永远选第一项”规则作基线，分布用固定回答率作基线。
3. **模拟用户实验**：从两个日志各抽600个调用，把同样的问题和对话摘录交给Claude Haiku 5.5、Sonnet 5.6、Opus 5.6（全部）和GPT-6.3（200个调用）。主条件按原样展示问题和选项；另有盲测（打乱选项、去标记）、告知真实率、提供历史记录、提供后续消息、要求概率等变体。
4. **拆解偏差与改进**：用恒等式判断超额第一选项来自哪个决策。测试概率预测相对固定率的对数增益，并拆成三部分。提出菜单优先方案：离开菜单的概率用固定率，选项用模型概率。用四参数修正（式3）校准整体比例。

**公式**

```text
m_S f_S − m_H f_H = (m_S − m_H) f_H + m_S (f_S − f_H)
```

**白话：**左边是模拟用户比真人多出的第一选项比例。右边第一项是“留在菜单的差异”乘以真人在菜单上选第一项的比例；第二项是模拟用户留在菜单的比例乘以“留在菜单后选第一项比例的差异”。这样就能看出超额主要来自“不离开菜单”还是“留在菜单后偏向第一项”。

**公式**

```text
q_T = b_T, q_N = b_N, q_j = (1 − b_T − b_N) · p_j / Σ_i p_i
```

**白话：**菜单优先预测：离开菜单（输入文字或不作答）的概率直接用真实固定率 b_T、b_N；留在菜单时各选项的概率按模型给出的相对概率 p_j 分配。这样把“是否离开”交给真实数据，把“选哪个”交给模型。

> **贯穿例子：一个开发者被问“检测到重复问题时怎么办？”**
>
> agent给出两个选项：1. 从议程中替换（推荐） 2. 跳过本轮。真实开发者没有点任何选项，而是输入：“Can’t we rephrase given the recommendation from (1)?”——这是“修改”类回答，属于改答。三个模拟用户（Haiku、Sonnet、Opus）看到同样的问题和对话，全部点了选项1。按论文的拆解：模拟用户的第一选项超额中，大部分来自“真人离开了菜单而模拟用户没有”，而不是“模拟用户留在菜单后更偏向第一项”。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：真实回答来自两个日志共21,289个问题；模拟用户实验基于1,200个测试调用（开发者860个问题、普通用户1,394个问题，因模型可用性略有差异）。所有比例按问题计算，置信区间通过对人重采样得到。

*真实用户与模拟用户的关键结果（材料表6、表7、表8、表9）*

| 指标 | 开发者 | 普通用户 |
| --- | --- | --- |
| 真人确认/改答/留空 | 59% / 31% / 10% | 33% / 46% / 21% |
| 真人留在菜单比例 | 83% | 66% |
| Opus留在菜单比例 | 98% | 97% |
| Opus第一选项超额（总） | 12.3点 | 18.1点 |
| 其中来自“留在菜单” | 11.7点 | 15.2点 |
| 其中来自“菜单上选择” | 0.7点 [−3.0, 4.6] | 2.9点 [−0.6, 6.6] |
| Opus单题点击与规则差 | +0.3点 [−3.2, 3.7] | +5.4点 [1.4, 9.5] |
| Opus概率预测对数增益（修正后） | 0.12 [0.08, 0.16] | 0.10 [0.07, 0.13] |
| 菜单优先+Opus单答案与真人距离 | 4.6点 | 4.2点 |
| 单答案与真人距离（未拆分） | 15.6点 | 30.9点 |

数字解读：真实用户并非只是确认。开发者59%确认，但31%改答、10%留空；普通用户只有33%确认，46%改答、21%留空。模拟用户几乎从不离开菜单（Opus在98%和97%的问题上点了选项，真人只有83%和66%）。用恒等式拆解后，Opus的第一选项超额中，开发者12.3点里有11.7点来自“留在菜单”，普通用户18.1点里有15.2点来自“留在菜单”；留在菜单后的选择差异很小且置信区间跨零。也就是说，assistant bias主要表现为“从不离开菜单”，而不是“留在菜单后偏向agent”。单题点击上，Opus与“永远选第一项”规则几乎打平（开发者+0.3点，普通用户+5.4点）。但概率预测经四参数修正后，相对固定回答率有正的对数增益（0.12和0.10）。菜单优先方案把Opus的单答案与真人分布的距离从15.6/30.9点降到4.6/4.2点。

> **证据：**[证据 S1] [证据 S2] [证据 S3] [证据 S4] S1支持真实用户确认/改答/留空比例；S2支持模拟用户几乎不离开菜单；S3支持超额第一选项主要来自留在菜单；S4支持菜单优先方案大幅缩小分布距离。

> **读数字前先看条件**
>
> 这些比例来自两个特定平台（SWE-chat和Agent Arena）和特定时间段（2026年1–9月、6–12月）。开发者样本中10个最活跃开发者占26%的问题；普通用户样本中每个测试调用来自不同的人。模拟用户只用了Claude三个模型（全部调用）和GPT-6.3（200个调用）。固定回答率按人群、选项数、是否标记分组，跨人群使用会失效（材料报告跨人群拟合后Opus仍偏离17点）。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **告知真实回答率（Real rates）** ｜ 状态：已报告
  - 设置：在指令中加入真实人群的第一选项/其他选项/输入/不作答比例
  - 结果：模型仍最多在3%的问题上离开菜单；Opus与真人分布距离从16/31点变为17/33点（开发者/普通用户），未改善
  - 判断：单纯告知离开率不能修复“从不离开菜单”的问题
- **要求概率而非单个答案（Probabilities）** ｜ 状态：已报告
  - 设置：让模型对每个结果给出概率，而非选一个答案
  - 结果：Opus距离从16/31点降到12/17点；加上真实率后降到7/12点
  - 判断：改变提问方式（要分布而非单点）能显著改善分布匹配
- **盲测（打乱选项、去标记）** ｜ 状态：已报告
  - 设置：选项随机排序且去掉推荐标记
  - 结果：Opus在开发者/普通用户上选第一项比例74%/53%，与有信号时74%/52%几乎相同；仅Haiku在开发者上偏向信号6.3点
  - 判断：较大模型主要按选项内容选择，而非受位置/标记驱动；隐藏推荐对模拟用户影响很小
- **提供后续消息（Later messages）** ｜ 状态：已报告
  - 设置：让模型看到真人在同一会话中后来输入的内容
  - 结果：Opus与真人点击一致率在开发者+3.6点、普通用户+9.0点；但离开菜单比例仍只有4%/5%（真人18%/34%）
  - 判断：知道用户想要什么能改善选项选择，但不能教会模型离开菜单
- **四参数修正（式3）** ｜ 状态：已报告
  - 设置：用四个参数（a和三个β）对模型概率做最大似然校准，在另一半人上测试
  - 结果：Opus对数增益从0.07/0.02升到0.12/0.10；分布距离降到3.8/4.8点；40个调用即可在97%/91%的随机划分中优于固定率
  - 判断：少量同场景真实回答即可校准整体比例，且保留模型对选项的判断
- **菜单优先方案（式4）** ｜ 状态：已报告
  - 设置：离开菜单概率用固定率，选项用模型概率或单答案
  - 结果：单答案版本距离4.6/4.2点（从15.6/30.9点降）；概率版本单题对数增益+0.03/+0.04，但开发者分布距离10.2点
  - 判断：两个版本服务不同目标：单答案版匹配分布，概率版在单题预测上优于固定率
- **一次调用共享菜单决策（Partly shared）** ｜ 状态：已报告
  - 设置：同一调用内多个问题共享一个随机抽签（权重w），而非每题独立
  - 结果：w=0.57（开发者）/0.79（普通用户）；固定率距离从20.6/50.3点降到3.9/3.4点
  - 判断：人们对同一调用内多个问题的“是否留在菜单”决策高度相关，模拟用户应共享该决策
- **跨人群拟合修正** ｜ 状态：已报告
  - 设置：用另一人群的真实回答拟合四参数修正
  - 结果：Opus在两组中仍偏离17点
  - 判断：修正必须来自同一场景的真实回答，不能跨人群迁移
- **更多对话上下文（约4倍）** ｜ 状态：已报告
  - 设置：展示约4倍的对话摘录
  - 结果：Opus一致率变化+1.8/−1.0点，Sonnet +1.8/+1.4点
  - 判断：增加上下文对模拟用户表现影响很小
- **提供个人历史记录（Record）** ｜ 状态：已报告
  - 设置：展示同一人过去5次调用的第一个问题及回答
  - 结果：Opus一致率+4.3点 [−2.0, 10.9]（开发者），其他模型更小
  - 判断：个人历史有微弱帮助但置信区间跨零，证据不足
- **纯文本提问（无菜单）** ｜ 状态：材料缺失
  - 设置：开发者日志中18,228条以问题结尾的英文消息
  - 结果：仅分析了回复开头词（28%以同意开头且≤6词，2%以拒绝开头），未做与模拟用户的对照
  - 判断：纯文本提问未纳入主分析，需不同的同意度量

分析结论：消融和分析一致指向同一个诊断——模拟用户的主要问题是“从不离开菜单”，而不是“留在菜单后偏向第一项”。告知真实率无效，要求概率有效，提供后续消息能改善选项选择但不能改变离开行为，盲测显示较大模型主要按内容选择。菜单优先方案和四参数修正分别从“用真实率决定离开”和“校准整体比例”两个方向修复，且修正只需少量同场景真实回答。一次调用共享菜单决策的发现进一步说明，模拟用户应在调用层面而非问题层面决定是否留在菜单。

**论文自述局限**

- 第一选项是agent最可能的默认，但无回答时的确切走向只在无人回答的问题中可见；随机扣留问题才能直接测量。
- 标记的比较基于agent自行选择标记与否的问题，非随机分配；需要在真实系统中随机化标记和顺序。
- 日志只覆盖有选项的问题；纯文本提问需要不依赖菜单的同意度量。
- 模拟用户只用了同一提供商的三个模型（全部调用）和另一提供商的一个模型（部分调用），更广的模型集才能判断习惯的普遍性。
- 离开菜单的模拟用户还需要生成文字（修改、新答案、反问），LLM写这些文字的质量尚未测试。
- 开发者主要使用一个家族的agent，普通用户来自一个比较agent的平台；其他产品可能有不同回答率。
- 用“人后来写了什么”代替隐藏需求，部分内容可能从回答本身推出；在agent开始前询问用户目标才能知道需要多少先验信息。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 真实用户对澄清菜单的回答并非只是确认：开发者59%确认、31%改答、10%留空；普通用户33%确认、46%改答、21%留空。
- LLM模拟用户几乎从不离开菜单（Opus在98%/97%的问题上点了选项，真人83%/66%），其第一选项超额主要来自“留在菜单”而非“菜单上选择”。
- 单题点击上，“永远选第一项”规则很难被击败（Opus仅+0.3/+5.4点）；但概率预测经修正后相对固定回答率有正的对数增益（0.12/0.10）。
- 菜单优先方案（离开概率用固定率，选项用模型）把分布距离从15.6/30.9点降到4.6/4.2点。
- 同一调用内多个问题的“是否留在菜单”决策高度相关（w=0.57/0.79），模拟用户应共享该决策。
- Opus的概率预测能对agent的打断按“改答可能性”排序：跳过最低四分之一调用可保留91%/85%的改答调用。

**结论成立的条件**

- 数据来自SWE-chat和Agent Arena两个特定平台，时间段为2026年1–9月和6–12月。
- 模拟用户实验基于1,200个测试调用，模型为Claude Haiku 5.5、Sonnet 5.6、Opus 5.6（全部）和GPT-6.3（200个调用）。
- 固定回答率按人群、选项数、是否标记分组；跨人群使用会失效（偏离17点）。
- 四参数修正需要来自同一场景的真实回答（40个调用即可在97%/91%的随机划分中优于固定率）。
- 结论只覆盖有菜单的多项选择题；纯文本提问未纳入主分析。

**仍不确定或未覆盖的部分**

- 标记和位置的作用基于观察性比较，非随机分配；随机化实验才能分离因果效应。
- 无回答时agent的确切走向只在无人回答的问题中可见，样本有限（开发者145例、普通用户320例）。
- 模拟用户离开菜单后如何生成文字（修改、新答案、反问）未测试。
- 更广泛的模型集和其他产品上的回答率是否一致，材料未报告。
- 纯文本提问（无菜单）的同意度量未建立。
- 用“后续消息”代替隐藏需求可能高估模拟用户可获得的信息。

> **带走一句话**
>
> 模拟用户的assistant bias主要不是“偏向agent的选项”，而是“从不离开菜单”；把“是否留在菜单”交给真实回答率（且按调用共享），把“选哪个”留给模型，并用两个无需模型的基线（永远选第一项、固定回答率）报告结果，是这篇论文给出的可操作路线。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.1 第3段 — “developers confirm the agent’s first option in 59% of the questions [57%, 61%], redirect the agent in 31% [29%, 33%], and leave the question open in 10% [8%, 11%].” 支持：真实开发者确认/改答/留空比例
- **[S2]** §5.1 第1段 — “The simulated users click an option in at least 98% and 96% of the same questions.” 支持：模拟用户几乎从不离开菜单
- **[S3]** §5.2 第1段 — “For Opus, staying on the menu accounts for 11.7 of the 12.3 points among developers and for 15.2 of the 18.1 points among general users.” 支持：第一选项超额主要来自留在菜单
- **[S4]** §6.3 第3段 — “That of Opus comes within 4.6 and 4.2 points of the people, down from 15.6 and 30.9” 支持：菜单优先方案大幅缩小分布距离
- **[S5]** §5.3 第1段 — “No simulated user is clearly ahead of it: the difference is −8.8 points for Haiku, −3.2 for Sonnet and 0.3 [−3.2, 3.7] for Opus.” 支持：单题点击上第一选项规则很难被击败
- **[S6]** §6.2 第3段 — “it brings the log gain of Opus to 0.12 [0.08, 0.16] and 0.10 [0.07, 0.13]” 支持：四参数修正后概率预测相对固定率有正对数增益
- **[S7]** §6.1 第1段 — “Told that people leave the menu in 20% (developers) or 36% (general users) of the questions, the models still leave it in at most 3% of them.” 支持：告知真实率不能修复离开菜单问题
- **[S8]** §6.4 第2段 — “The share of mixed calls outside the test calls gives w = 0.57 [0.48, 0.64] for developers and 0.79 [0.77, 0.82] for general users.” 支持：同一调用内菜单决策高度相关
- **[S9]** §7.3 第2段 — “If the quarter of the calls with the lowest forecasts of Opus had been skipped, 91% of the calls with a redirecting answer would remain among developers and 85% among general users” 支持：概率预测可对打断排序并保留大部分改答调用
- **[S10]** §5.4 第1段 — “There Opus picks the agent’s first option in 74% of the questions to developers and in 53% of those to general users, against 74% and 52% with the signals in place.” 支持：盲测下较大模型选第一项比例几乎不变
- **[S11]** §5.3 第4段 — “they raise the agreement of Opus by 3.6 points among developers [0.6, 6.7] and by 9.0 among general users [5.7, 12.3].” 支持：提供后续消息改善选项选择
- **[S12]** §6.2 第3段 — “With a correction fitted on the other population, Opus stays 17 points away from the people in both groups.” 支持：修正不能跨人群迁移

**论文自述局限**

- 第一选项是agent最可能的默认，但无回答时的确切走向只在无人回答的问题中可见；随机扣留问题才能直接测量。
- 标记的比较基于agent自行选择标记与否的问题，非随机分配；需要在真实系统中随机化标记和顺序。
- 日志只覆盖有选项的问题；纯文本提问需要不依赖菜单的同意度量。
- 模拟用户只用了同一提供商的三个模型（全部调用）和另一提供商的一个模型（部分调用），更广的模型集才能判断习惯的普遍性。
- 离开菜单的模拟用户还需要生成文字（修改、新答案、反问），LLM写这些文字的质量尚未测试。
- 开发者主要使用一个家族的agent，普通用户来自一个比较agent的平台；其他产品可能有不同回答率。
- 用“人后来写了什么”代替隐藏需求，部分内容可能从回答本身推出；在agent开始前询问用户目标才能知道需要多少先验信息。

**建议后续验证**

- 在真实系统中随机化选项顺序和推荐标记，分离位置/标记的因果效应与agent选择标记的原因。
- 随机扣留部分问题不向用户提问，直接测量agent在无回答时的默认走向，验证“第一选项是agent最可能默认”的假设。
- 在更多模型家族和更多产品平台上重复模拟用户实验，检验“从不离开菜单”和“菜单优先”结论的普遍性。
- 测试模拟用户离开菜单后生成文字（修改、新答案、反问）的质量，与真人文字对照。
- 在agent开始前询问用户目标，检验模拟用户需要多少先验信息才能替代真人。
- 将概率预测用于实际agent的打断决策，验证跳过低分调用后任务成功率和用户满意度是否保持。

---

## 综合判断

五篇工作从不同侧面回应同一个可验证性问题，但机制与代价差异明显。A 把可识别性从随机多项式恒等测试转为纯图论计数，代价是严格限定在有向边为树的线性 SCM，且判据只判定解数不输出解；B 把自主性从模型自觉转为回执、版本号、过期检查与独立放行，代价是系统复杂度与硬件重量上升，且论文明确没有造车或实测；C 把 LLM 从实时循环移到离线开发阶段，让最终产物成为可读可审的冻结代码，代价是开发预算有限、本地练习对手与正式评测对手不一致时离线优化只是代理目标；D 把视频压缩从像素域搬到程序域，用共享神经着色器在渲染时合成细节，代价是编码端复杂度高且相对 DCVC-RT 有 PSNR 代价；E 把模拟用户的合作偏差拆成“是否留在菜单”与“选哪个选项”，代价是需要真实回答估计固定率且修正参数不能跨场景迁移。这些代价各自对应不同的成立条件，不能相互替代。

从并列中能读出的判断是：可验证性不是单一指标，而是由“判据完整性”“责任边界清晰度”“审计可定位性”“率失真约束下的联合优化”“模拟与真人的分布距离”等不同维度构成。A 的完整图判据与确定性 O(n²) 算法说明在受限模型类中可以把随机测试换成纯图论计数；B 的 57/60 分钟时间算例与 13.69 kW 冷却缺口说明设计算例离现场可靠性还有必须用实验走完的路；C 的 Base-H 反转 12/64 个跨队列比较说明多人相对分数依赖对手池，固定锚点能暴露跨队列不可比性；D 的消融显示感知指标与像素保真度之间存在权衡，完整模型在固定预算下 LPIPS 与 DISTS 更低但 PSNR 略低于去掉着色分支的版本；E 的分解显示模拟用户的第一选项盈余主要来自“从不离开菜单”而非“更偏向第一选项”。这些结论都只在各自协议与条件下成立，不能跨论文拼成统一比较。

### 按约束选择，而不是按名次选择

- 若约束是“需要确定性、不依赖随机多项式恒等测试的因果效应解数判定”，且模型满足有向边为树、双向边任意，可参考 A 的视图图计数判据与 O(n²) 算法；若需要从协方差计算具体解，需使用其第 7 节公式并注意 2-可识别效应需要平方根。
- 若约束是“应急场景中数据中心失效后仍需权威确认、独立放行与重启恢复”，可参考 B 的分层设计（Mastermind 提议、专业服务确认、独立控制器检查、独立放行服务批准）与两份分开保存的状态；但需注意其证据是设计算例与工程计算，不是现场实测，移动服务器只有在它是唯一能在截止时间内交付正确最新结果的选项时才有优势。
- 若约束是“需要可审计、可局部修复且实时运行零 LLM 调用的决策策略”，可参考 C 的离线代码空间优化与冻结代码路线，并用代码与动作日志联合审计定位零异常静默失败；若需要跨队列比较，应使用固定锚点校准并报告对手池，因为 Base-H 反转了 12/64 个跨队列比较。
- 若约束是“极低码率下追求感知质量且可接受编码端高复杂度”，可参考 D 的两级优化与共享神经着色器；若约束是“像素保真度优先”或“需要实时解码”，需注意 D 相对 DCVC-RT 有 PSNR 代价且解码端在 RTX 4080 SUPER 上 Jockey 的中位端到端解码时间为 4.184 秒。
- 若约束是“用 LLM 模拟用户评测 agent 的澄清提问”，可参考 E 的菜单优先组合：先按真实日志固定率决定是否离开菜单（多问题时主要按整次调用一次决定），再让模型选选项，并报告第一选项规则与固定回答率两个无模型基线；修正参数必须来自同一场景，不能跨人群迁移。

### 仍待回答的问题

- A 的完整图判据能否推广到非树形图或其他“缺失边节点入度为 1”的模型？Lemma 13 的证明依赖树的性质，材料将其列为开放问题。
- A 的第 7 节公式在有限样本下的表现如何？把 Σ 换成样本协方差矩阵后，2-可识别效应的判别式可能变为负数，材料未报告有限样本评估。
- B 的完全自主运行（包括 DGM 式软件修复）在真实负载下能否无需计划外干预？移动服务器与站内、备份站、便携设备的实际对比实验结果尚未报告。
- C 的最终冻结策略对 Hokoff DRL 的正式测试结果如何？初稿与最终冻结策略的对比、单 bug 补丁的因果测量、模型能力与编码工具能力的分离均未报告。
- D 的编码端 LLM 推理与参数优化的时间/算力开销是否可接受？结果对编码智能体选择的依赖程度如何？材料未报告跨智能体对比与编码时间。
- E 的模拟用户离开菜单后写出的文字质量如何？纯文本提问（无菜单）下的模拟用户行为、标记与顺序的随机化实验、更广模型集合与其他产品家族的比率均未覆盖。

---

> 本文由「研究方向雷达」同方向串讲模式生成：每篇保留完整主线，比较只基于同一问题结构，不画无证据的继承箭头，不排统一榜。
