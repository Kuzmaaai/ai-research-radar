# Democratizing AI Safety Training: A Framework for Federated Inference Guardrail Deployed on Language Models

> 单篇精读 · SINGLE

**核心主张：**FIG：用推理时激活统计一轮闭式构建联邦护栏，免共享提示词。

- 作者：Akshit Srivastava、Pin-Yu Chen
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.LG
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47121v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

大模型越来越多地以分布式方式部署：同一模型的不同实例各自服务自己的用户，例如医院各病区的 LLM 设备，或多智能体系统中的各个 agent。理想情况下，每个实例都需要一个用标注数据集中训练的安全护栏，用来拦截有害提示、敏感信息泄露等风险。但现实是，这些标注数据往往因为隐私和数据共享限制而无法跨部署汇集；而专门的护栏模型（如 Llama Guard、Granite Guardian）本身也是 LLM，体积太大，难以和小型本地模型一起跑在普通硬件上。

论文给出的场景很具体：一个部署是服务自己用户、并把收到的数据留在本地的模型实例，可以是银行客服机器人、医院助手或端侧模型；这些提示本身可能包含用户敏感信息，必须留在部署内部。作者在实验中观察到，在 ToxicChat 的 50 个部署里，只有 12 个部署拥有足够多的样本可以单独构建一个像样的护栏。这说明“每个部署各自训练”在数据稀疏时基本不可行，而“集中训练”又受限于数据不能出域。

这篇论文值得读的地方在于：它没有引入新的隐私机制，也没有训练新模型，而是把“护栏”这件事拆成可加和的统计量，让各部署只上传激活的类别计数、一阶和与二阶矩，服务器一轮闭式解出共享线性护栏。它回答的是一个工程上很实际的问题——在不能共享提示词、不能多轮通信、硬件又受限的条件下，分布式部署能否联合得到一个接近集中训练的护栏。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 LLM 基础方向下的“推理时安全护栏 / 激活探针”研究线，同时借用了联邦学习与差分隐私的工具。它不训练新的语言模型，也不改变模型本身的生成行为，而是在模型推理时读取隐藏状态，用一个线性分类器判断输入提示是否有害。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 每个部署 D_k 持有的带标签提示 {(x_{k,i}, y_{k,i})}，y∈{0,1}（0 良性，1 有害）；推理时新提示 x 经模型 M_k 前向传播得到的激活 h∈R^d（固定层 l、最后一个提示 token 的残差流向量） |
| 输出 | 一个共享线性护栏 g(h)=w^T h；每个部署用自己阈值 τ_k 判断 w^T h > τ_k 则标记为有害 |
| 成功标准 | 在三个安全任务（毒性、PII、多语言安全）上，用 AUPRC 和 AUROC 衡量，目标是匹配集中训练的探针，并优于专用护栏模型，同时延迟和显存开销更低 |
| 约束 | 提示词和单条激活不离开部署；只上传按类求和的统计量；一轮通信、无迭代优化；可选差分隐私 |

需要区分的是：论文的“成功”是排序指标（AUPRC/AUROC）上的成功，而不是某个固定阈值下的误报率/漏报率。论文明确说两个指标都是 threshold-free，没有为任何方法选独立阈值；每个部署的 τ_k 由部署自己决定，论文没有研究阈值校准。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法大致有三条路，但都在分布式推理场景下卡住。第一条是专用护栏模型：Llama Guard、Granite Guardian 等本身是 LLM，准确但计算昂贵，难以和小模型一起跑在普通硬件上；论文在 6GB 显存的笔记本 GPU 上实测，两个护栏模型各需 2.5–2.8 GiB 额外显存，而服务模型本身已占约 3 GiB，根本放不下。第二条是激活探针：KNNGuard、NeuroFilter 从隐藏激活构建检测器，但都假设标注数据集中在一处，不支持联邦学习或差分隐私。第三条是联邦学习：FedAvg 及其隐私变体需要多轮迭代通信，暴露每轮更新，并且每当有参与者加入或离开都要重跑。

**既有路线及其局限**

- 专用护栏模型（Llama Guard、Granite Guardian）：准确，但本身是 LLM，显存和延迟开销大；论文实测额外 2.5–2.8 GiB 显存、71–94 ms 延迟。
- 激活探针（KNNGuard、NeuroFilter）：利用模型自身隐藏状态，但假设标注数据在单一位置，不支持联邦或差分隐私。
- 联邦学习（FedAvg、DP-SGD、DP-FedAvg）：需要多轮通信（DP-SGD 约 1,200 轮），暴露每轮更新，参与者变动需重跑。
- 单部署自建护栏：数据稀疏时多数部署无法构建；ToxicChat 50 个部署中只有 12 个有足够样本。

> **缺口一句话**
>
> 在提示词不能出域、硬件放不下专用护栏、又不想多轮通信的条件下，缺少一种能让多个 LLM 部署用各自推理时激活统计、一轮闭式地联合构建共享护栏的方法。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文改的环节是“护栏的训练方式”，而不是模型本身或推理流程。为什么改这里？因为护栏的输入——模型隐藏激活——本来就在每次推理时被计算出来，vLLM-Hook 可以在同一次前向传播中读取它，不需要第二次前向或额外模型。既然激活已经存在，剩下的问题只是如何在不汇集原始激活的前提下，从各部署的局部数据中拟合一个线性分类器。

借力点是线性判别分析（LDA）的闭式解只依赖充分统计量：类别计数 n_c、一阶和 s_c、二阶矩 Q_c。这些统计量对部署是可加的——把所有部署的统计量相加，得到的均值和协方差与把所有原始数据放在一起算完全一样。因此服务器只需一轮收集求和，就能解出与集中 LDA 完全相同的权重 w。这避免了迭代优化，也避免了共享提示词。

> **改动逻辑**
>
> 不改模型、不改推理、不改护栏形式（仍是线性探针），只把“集中拟合”换成“统计量可加和的一轮闭式拟合”。因为 LDA 的充分统计量是求和，联邦化不损失信息；又因为激活在推理时已存在，护栏几乎零额外前向成本。

> **代价与适用边界**
>
> 代价：上传二阶矩矩阵 Q 的通信量不小（d=1536 时 LDA 上传 9.0 MiB，而 DP-SGD 1,191 轮总计 7.0 MiB；仅均值版本只需 12 KiB）；无 DP 时，移除一个部署前后的护栏差异会泄露该部署的统计量；聚合式 DP 需要可信聚合器或安全聚合，否则本地加噪在小 ε 下会崩溃。边界：所有部署必须运行同一基础模型（可不同量化精度），论文未验证跨模型版本；线性探针假设激活空间中存在线性可分方向。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

FIG 的流程分两阶段：训练阶段，每个部署在本地用自己的标注提示跑一遍模型，捕获固定层、最后一个提示 token 的残差流激活 h，按类别累加计数、一阶和、二阶矩，一次性上传给服务器；服务器把所有部署的统计量相加，闭式解出线性判别权重 w，可选加差分隐私噪声，再把 w 发回每个部署。部署阶段，每个部署对进来的新提示，用同一次前向传播中 vLLM-Hook 读到的激活 h 计算 w^T h，超过自己的阈值 τ_k 就标记。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 本地统计（每个部署） | 带标签提示 {(x_{k,i}, y_{k,i})}，模型 M_k，层 l | 每类计数 n_c^(k)、和 s_c^(k)、二阶矩 Q_c^(k) |
| 服务器聚合 | 所有部署的 (n_c^(k), s_c^(k), Q_c^(k)) | 共享权重 w（可选加噪） |
| 部署推理 | 新提示 x 的激活 h(x)，本地阈值 τ_k | 标记/不标记 |

**操作步骤**

1. **本地捕获激活**：每个部署 D_k 用 vLLM-Hook 在模型 M_k 的一次前向传播中读取固定层 l、最后一个提示 token 的残差流向量 h_{k,i}∈R^d。
2. **本地计算充分统计量**：对每个类别 c∈{0,1}，计算 n_c^(k)=该类样本数，s_c^(k)=Σ h_{k,i}，Q_c^(k)=Σ h_{k,i} h_{k,i}^T。只上传这三个量，不上传提示或单条激活。
3. **服务器求和并闭式求解**：服务器对所有部署求和得到 n_c、s_c、Q_c，计算类均值 μ_c=s_c/n_c 和池化类内协方差 Σ，做收缩得到 Σ̂，解 w=Σ̂^{-1}(μ_1−μ_0)。
4. **可选差分隐私**：聚合式 DP：各部署在安全聚合内加高斯噪声份额，服务器只看到加噪后的统计量；或梯度式 DP：用 DP-SGD/DP-FedAvg 训练逻辑回归探针。
5. **部署推理**：每个部署收到 w 后，对新提示 x 用同一次前向传播的激活 h(x) 计算 w^T h(x)，超过本地阈值 τ_k 则标记。

**公式**

```text
n_c = Σ_k n_c^(k),  s_c = Σ_k s_c^(k),  Q_c = Σ_k Q_c^(k);  μ_c = s_c / n_c;  Σ = (1/(n_0+n_1−2)) Σ_c (Q_c − n_c μ_c μ_c^T);  Σ̂ = (1−λ)Σ + λ (tr(Σ)/d) I;  w = Σ̂^{-1}(μ_1 − μ_0)
```

**白话：**白话解释：n_c 是类别 c 的总样本数，s_c 是激活向量之和，Q_c 是激活外积之和。μ_c 是类均值；Σ 是合并的类内协方差，衡量两类内部激活的散布；Σ̂ 是向单位阵收缩后的协方差（λ=0.1），防止高维小样本时求逆不稳定；w 是两类均值差经协方差白化后的方向，即线性判别方向。推理时算 w^T h，越大越像有害类。

> **贯穿例子：两个部署联合建护栏**
>
> 假设医院有两个病区部署，各跑 Qwen2-1.5B，各有 100 条标注提示（良性/有害）。病区 A 本地算出 n_0=80, n_1=20 及对应的 s、Q；病区 B 算出 n_0=60, n_1=40 及对应的 s、Q。两者各上传一次统计量，服务器相加得 n_0=140, n_1=60，算出 μ_0、μ_1 和 Σ̂，解出 w 发回。之后病区 A 收到一条新提示，模型正常生成回复，同时 vLLM-Hook 读出第 27 层最后一个 token 的激活 h，算 w^T h；若超过病区 A 自己设定的 τ_A，就标记该提示。整个过程没有一条提示词离开病区，也没有第二轮通信。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：两个模型家族——Qwen2-1.5B Instruct（fp16、GPTQ-Int8、GPTQ-Int4、AWQ）和 Granite-3.1-2B Instruct（4-bit W4a16），激活用 vLLM-Hook 在 vLLM 0.29.0 上捕获。三个安全任务：ToxicChat（5,082 训练 / 5,083 测试，7.1% 有毒）、Nemotron-PII（每类 2,500 窗口）、Nemotron Safety Guard v3 多语言安全（12 语言，每语言 800 训练 / 400 测试）。默认 50 个部署，Dirichlet 标签偏斜 α=0.1。指标为 AUPRC 和 AUROC（95% bootstrap 置信区间），延迟和显存在一块 RTX 4050 Laptop GPU（6GB）上测。

*表 1：AUPRC，50 个部署，标签偏斜 α=0.1（数字来自论文 Table 1）*

| 方法 | Qwen Toxic | Qwen PII | Qwen Multi | Granite Toxic | Granite PII | Granite Multi |
| --- | --- | --- | --- | --- | --- | --- |
| Central probe (raw data) | 0.854 | 0.982 | 0.881 | 0.838 | 0.978 | 0.881 |
| FIG (statistics only) | 0.853 | 0.982 | 0.879 | 0.856 | 0.977 | 0.880 |
| FIG (class means only) | 0.636 | 0.921 | 0.805 | 0.511 | 0.891 | 0.785 |
| Deployment alone (median) | 0.455 | 0.786 | 0.784 | 0.334 | 0.793 | 0.756 |

数字解读：FIG 在 Qwen 上与集中探针的差距不显著（AUPRC 差值的 95% CI 为 [−0.011,+0.012]），在 Granite 上甚至显著更好（[+0.005,+0.030]），作者解释这是 LDA 与逻辑回归的差异而非联邦化带来的。单部署中位数远弱（ToxicChat 上 0.455/0.334），且多数部署根本无法单独建护栏。PII 上 FIG 与集中探针持平（0.982，CI [−0.001,+0.001]），多语言上 0.879 vs 0.881（CI [−0.007,+0.002]），每个语言加入联邦后平均提升 +0.070 AUPRC。

*表 2：与专用护栏模型和 kNNGuard 式护栏的对比（数字来自论文 Table 2）*

| 方法 | ToxicChat | PII | Multiling. | 额外显存 | 额外延迟 |
| --- | --- | --- | --- | --- | --- |
| FIG (Qwen2-1.5B) | 0.853 | 0.982 | 0.879 | ~6 KB | +1.7 ms |
| FIG (Granite-3.1-2B) | 0.856 | 0.977 | 0.880 | ~6 KB | +1.7 ms |
| Granite Guardian 3.1 2B | 0.617 | 0.773 | 0.855 | 2.47/2.81 GiB | 71–94 ms |
| Llama Guard 3 1B | 0.403 | 0.766 | 0.833 | 2.47/2.81 GiB | 71–94 ms |
| kNNGuard-style, 100-prompt bank | 0.449 | 0.857 | 0.768 | — | — |
| kNNGuard-style, full bank | 0.719 | 0.939 | 0.832 | — | — |
| Regular expression (PII only) | – | 0.853 | – | — | — |

FIG 在所有任务上优于两个专用护栏模型，ToxicChat 和 PII 上差距最大；也优于 kNNGuard 式护栏，即使后者用全部训练集做 bank（ToxicChat 0.719 vs 0.853）。成本上，FIG 只增加约 6KB 的方向向量和 1.7ms 延迟（p95 为 2.3ms，服务本身 22.8ms），而护栏模型需 2.5–2.8 GiB 额外显存和 71–94ms。PII 上两个护栏模型都低于正则表达式基线（0.853），作者解释是 Nemotron-PII 标注了较软的属性（如就业状态），护栏模型可能不视为 PII。

> **读数字前先看条件**
>
> 第一，护栏模型是 zero-shot 运行，而 FIG 是用标注提示训练的，论文自己说“不能当作同条件对比”。第二，FIG 的延迟数字包含 vLLM-Hook 把激活写盘的开销，是上界。第三，所有实验在单块 6GB 笔记本 GPU 上模拟，不是真实分布式部署。第四，AUPRC/AUROC 是阈值无关指标，论文没有选独立阈值，也没有研究阈值校准。第五，DP 结果中 DP-SGD 的学习率和轮数在 20% 训练集上调过且不计入隐私预算。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持 FIG 与集中探针在 Qwen 上差距不显著、在 Granite 上显著更好的结论；S2 支持 FIG 优于专用护栏模型且延迟/显存开销更低的结论；S3 支持“护栏模型 zero-shot 而 FIG 用标注数据，不能同条件对比”的限定。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **仅用类均值（DoM）vs 完整 LDA 统计量** ｜ 状态：已报告
  - 设置：FIG (class means only) 只用 n_c 和 s_c，w=μ_1−μ_0；FIG (statistics only) 用完整 n_c、s_c、Q_c 解 LDA。
  - 结果：ToxicChat Qwen 0.636 vs 0.853，Granite 0.511 vs 0.856；PII 0.921 vs 0.982；多语言 0.805 vs 0.879。
  - 判断：二阶矩（协方差白化）对毒性任务贡献最大，去掉后性能大幅下降；PII 上差距较小。
- **数据划分方式（IID、标签偏斜、单类部署、数量偏斜、按语言）** ｜ 状态：已报告
  - 设置：同一份多语言训练数据按 13 种方式切分给部署，FIG 与 FedAvg、单部署对比（Table 3、Table 10）。
  - 结果：FIG 在所有切分下均为 0.879；FedAvg 在数量偏斜下最低 0.838；单类部署时没有部署能单独建护栏（Alone 为 –）。
  - 判断：因为统计量精确可加，FIG 对数据划分不敏感；FedAvg 在偏斜下最多落后 0.041 AUPRC。
- **混合精度部署（fp16 + 4-bit）** ｜ 状态：已报告
  - 设置：25 个 fp16 与 25 个 4-bit Qwen 部署共享一个护栏，分别在两类部署上评估（Table 4）。
  - 结果：混合舰队护栏在 fp16 上 0.853、量化部署上 0.852（GPTQ-Int4），最多损失 0.005 AUPRC；4-bit 激活与 fp16 的最差余弦相似度为 0.903（GPTQ-Int4）和 0.744（AWQ）。
  - 判断：量化会明显移动激活，但共享护栏仍基本保持性能。
- **层选择规则（集中 AUROC vs 联邦 Mahalanobis）** ｜ 状态：已报告
  - 设置：集中规则用训练 AUROC 选层；联邦规则用统计量算 Mahalanobis 分离度选层，无需额外轮次或留出数据。
  - 结果：多语言 Qwen 上联邦规则选第 18 层（0.879，比最佳层低 0.006），其分数与测试 AUPRC 的 Spearman 相关为 0.965；ToxicChat 和 PII 上两种规则选的层测试 AUPRC 差在 0.003 以内。
  - 判断：联邦层选择规则可用，且与集中规则差异很小。
- **差分隐私机制对比（聚合式 vs DP-SGD vs DP-FedAvg vs 本地加噪）** ｜ 状态：已报告
  - 设置：相同 example-level (ε,10^-5)-DP 预算下比较聚合式发布（一轮）与 DP-SGD（约 1,200 轮）；另测 device-level DP-FedAvg 和本地加噪变体。
  - 结果：ε=0.5 时聚合式与 DP-SGD 在 ToxicChat Qwen 上相近，其余在 0.015 AUPRC 内；弱隐私下 DP-SGD 高 0.01–0.06；本地加噪在 ε=0.5 时 ToxicChat 仅 0.114（随机猜测 0.071）；DP-FedAvg 在 50 部署、ε=0.5 时仅 0.094。
  - 判断：强隐私下聚合式一轮发布有竞争力；弱隐私下梯度法更准；聚合式 DP 需要安全聚合，本地加噪不可行；DP-FedAvg 需要大量部署。
- **成员推断泄露分析** ｜ 状态：已报告
  - 设置：对单个部署的统计量做成员推断攻击，候选提示用 h^T s 和 h^T Q h 打分，测 AUROC（0.5 为无泄露）。
  - 结果：无 DP 时单提示部署 AUROC 为 1.000，10 提示 0.722，200 提示 0.510，舰队总和 0.505；ε≤1 时所有部署规模在 0.540 以下（Qwen ToxicChat）；Granite 10 提示无 DP 达 0.933，ε≤1 时 ≤0.583。
  - 判断：无 DP 时小部署的统计量会泄露成员信息，泄露随部署内提示数增加而下降；DP 能限制这种泄露。
- **加入/离开的精确性** ｜ 状态：已报告
  - 设置：一个部署最后加入或移除，比较所得护栏与从头构建的差异。
  - 结果：加入最大差异 6.4×10^-12，移除最大差异 5.4×10^-12。
  - 判断：统计量可加使加入/离开精确且只需一次求解；但无 DP 时移除前后的差异会泄露被移除部署的统计量。
- **奖励黑客监控用例（行为分区联邦）** ｜ 状态：已报告
  - 设置：7 个节点各持一种奖励黑客类型，留出一种类型，用其余 k 个节点联邦建护栏，在该留出类型上测 AUROC。
  - 结果：单节点护栏在其他类型上平均 0.674；6 节点联邦升至 0.845；节点在自己类型上单独 0.961、联邦后 0.959；裁判模型平均 0.911。
  - 判断：联邦能让节点检测自己没见过的类型，且加入联邦几乎不损失本类型性能；但裁判模型在平均上仍领先。
- **阈值校准** ｜ 状态：未报告
  - 设置：论文未报告阈值选择或校准实验；每个部署用自己阈值 τ_k。
  - 结果：材料未提供。
  - 判断：论文在 Limitations 中明确说未研究 threshold calibration。
- **投毒或错误标注统计量** ｜ 状态：未报告
  - 设置：论文未报告对恶意或错误标注统计量的鲁棒性实验。
  - 结果：材料未提供。
  - 判断：论文在 Limitations 中明确说未研究 poisoned or mislabelled statistics。
- **跨模型版本混合舰队** ｜ 状态：未报告
  - 设置：论文只测了同一基础模型的不同量化精度，未测不同模型版本混合。
  - 结果：材料未提供。
  - 判断：论文在 Limitations 中明确说未研究跨模型版本。
- **真实分布式部署与边缘硬件实测** ｜ 状态：未报告
  - 设置：论文在单块 6GB 笔记本 GPU 上模拟舰队，未在真实分布式环境测延迟和内存。
  - 结果：材料未提供。
  - 判断：论文在 Limitations 中明确说舰队是模拟的。
- **4B 以上模型** ｜ 状态：未报告
  - 设置：论文只测 1.5–2B 模型和 4B 奖励黑客用例，未测更大模型。
  - 结果：材料未提供。
  - 判断：论文在 Limitations 中明确说未研究 4B 以上参数模型。

分析：消融结果指向一个清晰的分工——二阶矩（协方差）对毒性这类需要白化方向的任务至关重要，去掉后 AUPRC 从 0.853 掉到 0.636；但在 PII 上类均值已能到 0.921，协方差的边际贡献小。数据划分实验说明 FIG 的核心优势来自统计量的精确可加性：无论怎么切分，结果都是 0.879，而 FedAvg 在数量偏斜下掉到 0.838。DP 实验则揭示了聚合式发布的边界：强隐私（ε=0.5）下一轮发布与约 1,200 轮的 DP-SGD 差距在 0.015 AUPRC 内，但弱隐私下梯度法更准；本地加噪在强隐私下崩溃，说明安全聚合是聚合式 DP 的前提。泄露实验说明无 DP 时小部署的统计量确实会泄露成员信息，DP 能压住，但论文也承认这只测了一种简单攻击，无 DP 行只界定该攻击，而 DP 的界覆盖所有攻击。

**论文自述局限（Limitations 节）**

- 舰队是在单块 GPU 上模拟的，未在真实分布式部署中测试；延迟和显存在 6GB 笔记本 GPU 上测。
- 安全任务只用两个 1.5–2B 模型家族，奖励黑客用例只用单个 4B 模型；更大或其他架构可能表现不同。
- 所有部署运行同一基础模型，只测了不同量化精度，未测跨模型版本。
- 未研究投毒或错误标注的统计量、阈值校准、以及 4B 以上参数模型。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- FIG 用各部署推理时激活的类别计数、一阶和、二阶矩，一轮闭式解出共享线性护栏，不共享提示词，无迭代优化。
- 在两个模型家族、三个安全任务上，FIG 匹配集中训练的探针（Qwen ToxicChat 0.853 vs 0.854，PII 0.982 vs 0.982，多语言 0.879 vs 0.881）。
- FIG 优于专用护栏模型（Llama Guard 3 1B、Granite Guardian 3.1 2B）和 kNNGuard 式护栏，同时额外显存约 6KB、延迟 +1.7ms，而护栏模型需 2.5–2.8 GiB 和 71–94ms。
- 统计量精确可加，使 FIG 对数据划分不敏感，加入/离开精确（差异在 10^-12 量级）。
- 强隐私（ε=0.5）下，聚合式一轮发布与约 1,200 轮 DP-SGD 的 AUPRC 差距在 0.015 内；但聚合式 DP 需要安全聚合。
- 无 DP 时小部署的统计量会泄露成员信息（单提示部署 AUROC 1.000），DP 在 ε≤1 时把泄露压到 0.540 以下（Qwen ToxicChat）。

**结论成立的条件**

- 所有部署运行同一基础模型（可不同量化精度）；跨模型版本未验证。
- 模型规模在 1.5–4B 范围内；更大模型未验证。
- 使用 vLLM-Hook 在推理时读取激活；延迟数字包含写盘开销，是上界。
- 聚合式 DP 需要可信聚合器或安全聚合；本地加噪在强隐私下不可行。
- AUPRC/AUROC 是阈值无关指标；实际部署需要每个部署自己选阈值，论文未研究校准。
- 护栏模型对比是 zero-shot vs 有标注训练，不是同条件对比。

**仍不确定或未覆盖的部分**

- 真实分布式部署中的通信、延迟和内存表现（论文只在单 GPU 模拟）。
- 投毒或错误标注统计量的鲁棒性。
- 阈值校准与固定阈值下的误报/漏报权衡。
- 跨模型版本混合舰队。
- 4B 以上模型和其他架构。
- 更强成员推断攻击下的泄露（论文只测了一种简单攻击）。
- 其他威胁类型如越狱、提示注入、基于注意力的信号（论文列为未来工作）。

> **带走一句话**
>
> FIG 的启示是：当护栏的输入（激活）已经在推理时算出来，且线性模型的充分统计量可加和时，联邦化可以退化成一次求和加一次闭式求解——但它的隐私保证依赖安全聚合，它的性能边界依赖同构模型和线性可分假设。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.1 第 1 段（Table 1 下方） — “The difference from the central probe is not significant on Qwen (95% CI of the AUPRC gap $[-0.011,+0.012]$ ), and FIG is significantly better on Granite-3.1-2B ( $[+0.005,+0.030]$ , a difference between LDA and logistic regression rather than federation).” 支持：FIG 在 Qwen 上与集中探针差距不显著，在 Granite 上显著更好，且作者归因于 LDA 与逻辑回归的差异而非联邦化。
- **[S2]** §5.2 第 1 段（Table 2 下方） — “FIG outperforms both the guard models on every task (Table 2) with the largest margin observed on ToxicChat and PII.” 支持：FIG 在所有任务上优于两个专用护栏模型，ToxicChat 和 PII 上差距最大。
- **[S3]** §5.2 第 1 段末尾 — “This comparison cannot be interpreted as a like-for-like, as guard runs zero-shot, whereas FIG is built from labeled prompts, which is its premise.” 支持：护栏模型对比不是同条件对比：护栏模型 zero-shot，FIG 用标注提示训练。
- **[S4]** §5.2 第 1 段 — “it adds a direction vector of about 6KB and 1.7ms per prompt (median: 2.3ms at p95) over 22.8ms for serving alone, where each guard model requires 2.5-2.8 GiB of extra GPU memory and 71-94 ms (median across three tasks).” 支持：FIG 的额外显存约 6KB、延迟 +1.7ms，而护栏模型需 2.5–2.8 GiB 和 71–94ms。
- **[S5]** §5.3 第 1 段（Table 3 下方） — “Since the shared statistics add precisely, FIG’s guardrail remains identical under every split of the data (Table 3), including one class per deployment, where no deployment is capable of building a guardrail alone.” 支持：统计量精确可加使 FIG 对数据划分不敏感，单类部署时没有部署能单独建护栏。
- **[S6]** §5.4 第 1 段（Table 5 下方） — “for strong privacy ( $\epsilon$ = 0.5), the aggregation-based release performs similarly to DP-SGD on ToxicChat Qwen and falls within 0.015 AUPRC elsewhere in a single round.” 支持：强隐私下聚合式一轮发布与 DP-SGD 差距在 0.015 AUPRC 内。
- **[S7]** §5.4 第 1 段 — “In the absence of a trusted aggregator, this local noise collapses at small $\epsilon$ on imbalanced ToxicChat (0.114 AUPRC at $\epsilon=0.5$ against 0.071 for random guessing), so aggregation-based DP requires secure aggregation.” 支持：本地加噪在强隐私下崩溃，聚合式 DP 需要安全聚合。
- **[S8]** §5.5 第 1 段（Table 6 下方） — “Without DP, a deployment with a single prompt uploads that prompt’s activation precisely (Table 6), but leakage falls quickly with the number of prompts summed and reaches about 200; the fleet sum is at chance.” 支持：无 DP 时单提示部署的统计量精确泄露该提示激活，泄露随部署内提示数增加而下降。
- **[S9]** §5.5 第 1 段 — “DP at $\varepsilon\leq 1$ preserves every deployment size we test (1 to 2,541 prompts) at or below 0.540.” 支持：DP 在 ε≤1 时把成员推断 AUROC 压到 0.540 以下。
- **[S10]** §5.6 第 1 段 — “It does not save bytes: an LDA upload is 9.0 MiB for $d=1536$ , against 7.0 MiB in total for 1,191 DP-SGD rounds; the means-only variant requires only 12 KiB.” 支持：FIG 不节省通信字节：LDA 上传 9.0 MiB，而 DP-SGD 1,191 轮总计 7.0 MiB；仅均值版本只需 12 KiB。
- **[S11]** §5.7 第 3 段 — “A node’s guardrail that is built on its own kind alone achieves just 0.674 AUROC on average on the other six types, and as low as 0.359 (School of Reward Hacks to Countdown-Code).” 支持：单节点护栏在其他奖励黑客类型上平均仅 0.674 AUROC。
- **[S12]** §5.7 第 4 段 — “AUROC on the held-out kind rises with $k:0.674,0.746,0.783,0.811,0.830$ and $0.845$ for $k=1,...,6$ , still rising at six (Table 7 shows $k=1,6$ ).” 支持：留出类型的 AUROC 随联邦节点数增加而上升，6 节点时达 0.845。
- **[S13]** §5.7 第 5 段 — “a node scores 0.961 AUROC on its own held-out transcripts alone and 0.959 with all seven nodes federated, both above the judge (0.913).” 支持：节点在自己类型上单独 0.961、联邦后 0.959，加入联邦几乎不损失本类型性能。
- **[S14]** §5.7 第 6 段 — “The judge was observed to stay ahead on average (0.911 vs. 0.845) on the kinds which aren’t held by any node, but FIG performs significantly better on METR MALT and ties on Countdown-Code and Terminal Wrench (Table 7).” 支持：裁判模型在留出类型上平均仍领先（0.911 vs 0.845），但 FIG 在 METR MALT 上显著更好。
- **[S15]** Limitations 节 — “Our fleets were simulated on a single GPU rather than tested on real distributed deployments, where the latency and memory were measured on a 6GB VRAM laptop GPU.” 支持：论文自述舰队是单 GPU 模拟，未在真实分布式部署测试。
- **[S16]** Limitations 节 — “We do not study poisoned or mislabelled statistics, threshold calibration, or models above 4B parameters.” 支持：论文自述未研究投毒/错误标注统计量、阈值校准、4B 以上模型。
- **[S17]** §3.2 第 2 段（公式 3 下方） — “The result is exactly the LDA fitted on the pooled data, as every statistic is a sum and does not depend on the prompt split across the deployments, including the ones that only hold a single class.” 支持：FIG 的结果与在合并数据上拟合的 LDA 完全相同，因为每个统计量都是求和。
- **[S18]** §3.3 第 1 段 — “In the case of no differential privacy, the difference between the guardrail before and after the removal reveals the statistics of the removed deployment.” 支持：无 DP 时，移除部署前后的护栏差异会泄露被移除部署的统计量。
- **[S19]** §5.3 第 2 段（Table 4 下方） — “A Fleet consisting of 25 fp16 and 25 4-bit Qwen deployments shares a single guardrail and loses at most 0.005 AUPRC, although 4-bit Quantization visibly moves the activations (worst-case cosine to fp16 0.903 for GPTQ-Int4 and 0.744 for AWQ; Table 4).” 支持：混合精度舰队共享护栏最多损失 0.005 AUPRC，尽管量化明显移动激活。
- **[S20]** §5.3 第 4 段 — “Test AUPRC reflects a broad plateau over the layers 13-25, where Mahalanobis rule picks layer 18 (0.879, 0.006 below the best layer) with no extra round, and its score tracks test AUPRC across layers with Spearman 0.965.” 支持：联邦 Mahalanobis 层选择规则选第 18 层，比最佳层低 0.006，分数与测试 AUPRC 的 Spearman 相关 0.965。
- **[S21]** §5.1 第 1 段 — “A deployment alone is far weaker, and most deployments cannot build a guardrail at all.” 支持：单部署护栏远弱，多数部署根本无法单独建护栏。
- **[S22]** §5.4 第 1 段 — “For weaker privacy settings, the same DP-SGD had a better accuracy by 0.01-0.06 AUPRC.” 支持：弱隐私下 DP-SGD 比聚合式发布高 0.01–0.06 AUPRC。
- **[S23]** §5.6 第 1 段 — “Joining a deployment last gives the same guardrail as building from all deployments at once (maximum difference $6.4\times 10^{-12}$ ), and subtracting a deployment gives the same guardrail as rebuilding one without it ( $5.4\times 10^{-12}$ ).” 支持：加入/离开部署所得护栏与从头构建的差异在 10^-12 量级。
- **[S24]** §5.2 第 1 段 — “For PII, both guard models also score below a regular expression baseline (0.853 AUPRC), partly because Nemotron-PII labels softer attributes like employment status, that guard may not treat as PII.” 支持：PII 上两个护栏模型都低于正则表达式基线 0.853，作者解释是标注包含较软属性。
- **[S25]** §5.5 第 1 段 — “Granite’s activations are less similar to each other (mean cosine 0.33 vs. 0.71 for Qwen), and 10-prompt Granite deployments reach 0.933 AUROC without DP, while DP at $\varepsilon\leq 1$ keeps every deployment size at or below 0.583 (Appendix D).” 支持：Granite 激活相似度低、无 DP 时泄露更严重（10 提示 0.933），DP 在 ε≤1 时压到 0.583 以下。
- **[S26]** §5.2 第 1 段 — “The FIG figure includes vLLM-Hook writing activations on disk, so it is an upper bound.” 支持：FIG 的延迟数字包含 vLLM-Hook 写盘开销，是上界。
- **[S27]** §5.4 第 1 段 — “On PII, noisy FIG stands close to the means-only DoM ceiling (0.922), and hence most of the contribution added by covariance is lost to its noise” 支持：PII 上加噪 FIG 接近仅均值 DoM 的上限 0.922，协方差的贡献大多被噪声淹没。
- **[S28]** §5.3 第 1 段 — “FedAvg, trained over 50 rounds, trails FIG by up to 0.041 AUPRC (under quantity skew).” 支持：FedAvg 在数量偏斜下最多落后 FIG 0.041 AUPRC。
- **[S29]** §5.1 第 1 段 — “On PII, FIG achieves 0.982 AUPRC, which is equal to the central probe (gap CI $[-0.001,+0.001]$ ), and on multilingual safety 0.879 vs. 0.881 (CI $[-0.007,+0.002]$ ), with every language gaining from joining the fleet (+0.070 AUPRC on average; Appendix D).” 支持：PII 上 FIG 与集中探针持平，多语言上 0.879 vs 0.881，每个语言加入联邦平均提升 +0.070 AUPRC。
- **[S30]** §5.7 第 4 段 — “The largest gain was observed at METR MALT (+0.301) and realistic reward hacks (+0.206) where TRACE remains the most difficult.” 支持：联邦带来的最大增益在 METR MALT（+0.301）和 realistic reward hacks（+0.206），TRACE 仍最难。

**论文自述局限**

- 舰队是在单块 GPU 上模拟的，未在真实分布式部署中测试；延迟和显存在 6GB 笔记本 GPU 上测。
- 安全任务只用两个 1.5–2B 模型家族，奖励黑客用例只用单个 4B 模型；更大或其他架构可能表现不同。
- 所有部署运行同一基础模型，只测了不同量化精度，未测跨模型版本。
- 未研究投毒或错误标注的统计量、阈值校准、以及 4B 以上参数模型。

**建议后续验证**

- 在真实多节点分布式环境中复现 FIG，测量通信、延迟和内存，验证单 GPU 模拟结论是否成立。
- 测试跨模型版本混合舰队（如不同微调版本或不同架构）下共享护栏的性能。
- 研究阈值校准方法，评估固定阈值下的误报率/漏报率，而不仅是阈值无关的 AUPRC/AUROC。
- 测试投毒或错误标注统计量对共享护栏的影响，以及相应的鲁棒聚合方案。
- 在更强成员推断攻击（如利用二阶矩张成空间的攻击）下评估 DP 的实际泄露上界。
- 扩展到 4B 以上模型和其他架构，验证线性可分假设与统计量可加性的适用性。
- 在越狱、提示注入、基于注意力的信号等其他威胁类型上评估 FIG 的泛化能力。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
