# LEGO SAM: Segment Any LEGO Model through Chain of Disassembly

> 单篇精读 · SINGLE

**核心主张：**LEGO SAM用原子级表示与链式拆解，首次实现乐高模型语义部件分割。

- 作者：Jiahao Ge、Hanyou Zheng、Runsong Zhu、Hao Xu、Chi-Wing Fu
- 机构：未注明
- 发布时间：2027-01-01
- 来源：ICLR 2027 · arXiv cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.51139v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

乐高模型在现实中常被用来复现真实物体，因此模型中的局部积木群往往对应有意义的语义部件（如墙、瓶子架、车灯）。但论文指出，现有乐高相关研究主要关注空间关系与积木连接性，忽略了装配体中的语义信息。这导致下游应用受限：无法按语义部件生成拼装说明书、无法用自然语言定位场景中的特定物体、也无法在物体/部件级别而非逐块积木级别编辑模型。

论文认为乐高模型与传统3D形状有本质差异：它们是由离散互连积木构成的三维装配体，分割不仅要考虑外表面，还要考虑从外部观察时可能被遮挡的内部积木。多视角提升方法主要从可见表面推断标签，会遗漏被遮挡的内部结构；前馈3D分割器在点或网格面上操作，会打碎积木边界。此外，此前没有专门的乐高分割数据。这些限制共同构成了本文的出发点。

这篇论文值得读的地方在于，它不只提出一个分割模型，而是同时给出了原子级问题形式化、免训练的链式拆解推理流程、端到端蒸馏模型、首个乐高分割数据集与基准，并展示了语义感知说明书生成、文本引导定位、物体/部件检索与替换等下游应用。它把“乐高语义分割”从缺失任务变成了有数据、有基准、有方法、有应用的完整问题设定。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

本文属于3D部件分割与开放世界3D分割这条研究线，具体任务是：给定一个乐高装配体模型，将其分割为语义部件。论文将其形式化为原子级分割：先把每块积木分解为最小不可再分的乐高单元（称为atom），再为每个atom分配语义部件标签，从而把原子集合划分为若干语义部件。

*任务输入、输出与成功标准*

| 项目 | 内容 |
| --- | --- |
| 输入 | 一个乐高装配体模型（由积木组成的三维模型） |
| 输出 | 每个atom的语义部件标签，即原子集合到语义部件的划分 |
| 成功标准 | 在LEGO SAMBench上以aabbIoU和asIoU衡量预测部件与人工标注部件的一致性；同时考察可见与不可见原子的分割质量 |
| 任务定位 | 首个面向乐高模型的3D语义部件分割框架 |

选择原子级而非点级或积木级，是任务设定的关键。点级分割虽然能复用现有3D方法，但采样点会过度打碎积木，结果无法支持积木级下游应用；积木级分割则存在固有歧义，因为一块积木可能横跨相邻语义部件。论文用图3的例子说明：一块2×4板横跨墙（蓝色）和瓶子架（红色），若按积木级分割，移除瓶子架会在墙上留下洞。原子级表示在保留积木几何与连接性的同时，允许在更细粒度上划分语义部件，标注后的原子还可以合并回大积木用于检索和编辑。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个相互关联的地方。第一，多视角提升方法依赖渲染视图上的2D分割，主要从可见表面推断标签，会遗漏被遮挡的内部结构；而乐高模型恰恰有大量内部积木。第二，前馈3D分割器在点云或网格面上操作，其基本单元与积木边界不对齐，容易产生碎片化或过度平滑的预测。第三，此前没有专门的乐高分割数据，既无法训练领域模型，也无法定量评估。论文在§4开头明确指出，这两类现有方法都不能干净地迁移到乐高模型。

**前作/既有路线及其局限**

- 多视角提升方法（如SAMesh、GeoSAM2）：从渲染视图的2D分割提升到3D，依赖可见表面，遗漏被遮挡的内部积木；表3显示其可见原子asIoU高于不可见原子。
- 前馈3D分割器（如PartField、P3-SAM、PartSAM）：在点或网格面上学习3D结构先验，但基本单元与积木边界不对齐，容易碎片化或过度平滑；图5展示P3-SAM直接应用时产生碎片化或过度平滑结果。
- 乐高相关既有研究：主要关注空间关系、积木连接性、积木分类、指令定位、装配序列预测与生成，忽略了装配体中的语义部件。
- 数据与评估缺口：此前没有专门的乐高分割数据集或基准，无法训练领域模型或进行定量比较。

> **缺口一句话**
>
> 现有3D分割方法要么只看可见表面、漏掉被遮挡的内部积木，要么在点/网格面上操作、打碎积木边界，而且没有乐高专用数据与基准——乐高语义部件分割既缺合适的问题粒度，也缺可用的监督与评估。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文没有选择“直接微调一个3D分割器”或“单纯堆更多视角”的路线，而是同时改了两个环节：问题表示与推理流程。问题表示上，把分割单元从点或积木改为atom，既避免点级过度碎片化，又绕开积木级语义歧义。推理流程上，设计免训练的Chain-of-Disassembly（CoD）：每一轮只拆下多视角一致的可靠部件，把剩余装配体送入下一轮，从而暴露被遮挡结构并简化剩余部件关系。

为什么改这两个环节而不是别的？因为乐高模型的两个核心困难——积木边界与语义部件不对齐、内部结构被遮挡——分别对应表示粒度和推理顺序。原子化解决“在哪里切”的问题，链式拆解解决“先看什么、后看什么”的问题。论文还借力了两个现成基础模型：2D MLLM提供语义视觉证据，预训练3D分割器P3-SAM提供结构先验。CoD把二者互补地结合起来：MLLM负责识别语义部件并生成2D掩码，P3-SAM负责用3D结构先验给不可见原子打标签。

> **改动逻辑**
>
> 不改基础模型本身，而是改“分割单元”和“分割顺序”：用atom对齐积木边界，用迭代拆解把遮挡问题转化为一系列更简单的可见子问题。每一轮只移除高置信部件，不确定的部件留到下一轮，避免早期错误沿链传播。

> **借力点、代价与适用边界**
>
> 借力点：免训练复用2D MLLM的语义理解与P3-SAM的3D结构先验，不需要乐高分割标注即可运行。代价：迭代流水线推理较慢（表1中LEGO SAM约17分钟），因此论文再用CoD作为数据引擎生成伪标签，蒸馏出端到端快速模型LEGO SAM Flash（约6秒）。适用边界：方法针对由离散互连积木构成的乐高装配体设计；论文在Future Work中推测其原则可能推广到机器人搭建套件、机械CAD装配体等离散组件、重遮挡、复杂部件关系的装配数据，但这只是展望，材料未提供实验验证。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

LEGO SAM的整体流程是：输入一个乐高装配体，先用广义LEGO-Atomizer把每块积木分解为atom；然后查询MLLM获得可靠相机位姿与视图级2D掩码；再通过Chain-of-Disassembly迭代执行“LEGO感知的结构分割—多视角一致性评估—拆下可靠部件”；最后聚合各轮结果得到最终语义部件分割。论文还提供可选的agentic反馈循环，在分割不佳的区域补充针对性视角。

*方法输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 原子化 | 乐高装配体（积木集合） | atom集合 $\mathcal{A}=\{a_{i}\}_{i=1}^{n}$ |
| CoD迭代 | atom化装配体、渲染视图、MLLM与P3-SAM | 每轮拆下的可靠部件集合 ${\mathcal{P}}^{\,t}$ |
| 最终聚合 | 各轮拆下的部件 | 最终分割 ${\mathcal{P}}=\bigcup_{t=1}^{T}{\mathcal{P}}^{\,t}$ |
| LEGO SAM Flash | atom化装配体点云 | atom级掩码与置信度 |

**LEGO SAM 操作步骤**

1. **步骤1：原子化**：用广义LEGO-Atomizer把每块积木分解为最小不可再分的atom。原子化被建模为整数线性规划（ILP）：用占用体积V描述目标积木，枚举所有合法的小积木放置，用二元变量$x_{i}$表示是否选中第i个放置，目标是找到覆盖V且不重叠、同时覆盖所有凸点和管的最大放置集合；若无可行分解，则保留原积木作为单个atom。原子化对积木数据库中的每种积木只预计算一次，推理时查表。
2. **步骤2：MLLM引导的视图选择与2D分割**：从24个视点渲染输入模型，查询MLLM为每个视图预测物体类别；对可识别预测做多数投票确定主导类别，拒绝不一致的视图。若视图多于12个，用最远点采样选12个彼此最远的视图；若少于12个，迭代添加使最小角距离最大的新视图直到12个。然后用同一MLLM为每个视图生成语义掩码。
3. **步骤3：2D掩码提升为atom组并跨视图合并**：对每个视图中每个可见atom，用其所有可见投影像素的多数投票确定部件ID，把相同ID的atom分组。跨视图合并时，为每个组建图节点，若两组来自不同视图且3D包围盒IoU超过$\tau$则连边，用Leiden社区检测合并匹配的atom组，每个社区的并集形成全局3D提议P。
4. **步骤4：提议提示的3D结构分割**：从所有atom表面采样点云X，从属于提议的点中选提示点，用P3-SAM为每个提示预测掩码置信度。每个点x分配给置信度最高且超过$\delta$的提示所属提议，否则保持未分配；最后对每个atom的采样点做多数投票恢复atom标签。设$\delta=0$可保证每个atom都获得标签。
5. **步骤5：多视角一致性引导的渐进拆解**：对每个atom a，计算其被分配到提议$P_{i}$的一致性分数$s_{i}(a)$，即可见视图中同意该分配的视图比例；atom被分到$s_{i}(a)$最高的提议。提议$P_{i}$的一致性$S_{i}$是其组成atom一致性分数的平均。$S_{i}>\theta$的提议被拆下，剩余装配体进入下一轮。当剩余提议少于5个，或剩余提议占移除前预测提议的比例低于20%时终止；最后一轮设$\delta=0$确保所有atom被分配。
6. **步骤6（可选）：Agentic反馈循环**：每轮后MLLM联合检查渲染视图与预测掩码，判断分割在语义和结构上是否合理；若发现分割不佳区域，agent针对该区域添加视点并重跑该轮，例如车辆底部不可靠时从下方补充视图。

**公式**

```text
$s_{i}(a)=\frac{1}{|\mathcal{V}(a)|}\sum_{v_{k}\in\mathcal{V}(a)}\mathbf{I}[\bar{P}_{k}(a)=P_{i}]$
```

**白话：**白话解释：对atom a，看它在所有可见视图$\mathcal{V}(a)$中被分到提议$P_{i}$的比例。$\mathbf{I}$是指示函数，条件成立取1否则取0。比例越高，说明越多视图同意这个分配。

**公式**

```text
$S_{i}=\frac{1}{|P_{i}|}\sum_{a\in P_{i}}s_{i}(a)$
```

**白话：**白话解释：提议$P_{i}$的整体一致性分数，等于它包含的所有atom的一致性分数平均值。$S_{i}>\theta$时认为该提议可靠，可以拆下。

> **贯穿例子：一个室内场景乐高模型的一轮拆解**
>
> 假设输入是一个包含墙、窗、桌子的室内场景乐高模型。原子化后，每块积木被拆成若干atom（例如一块2×4板拆成两个2×2板或八个1×1板）。MLLM从24个视图中识别出“室内场景”类别，拒绝把模型看成其他类别的视图，选出12个空间分散的视图并生成2D掩码。每个可见atom通过投影像素多数投票获得部件ID，跨视图用包围盒IoU和Leiden合并成全局提议，比如“墙”“窗”“桌子”。P3-SAM用这些提议作为提示，给被桌子挡住的墙内部atom打标签。然后计算每个提议的多视角一致性：如果“窗”在多个视图中都被一致地单独分割，$S_{i}>\theta$，就把窗拆下；如果某个区域在不同视图中被分到不同部件（如图6中同一扇窗在一个视图里并入墙、在另一个视图里被单独分割），一致性低，就留在剩余装配体里。拆下窗后，原本被窗挡住的墙内部结构暴露出来，下一轮更容易分割。如此迭代，直到剩余提议少于5个或占比低于20%，最后聚合所有轮拆下的部件得到最终分割。

LEGO SAM Flash是CoD的蒸馏产物：用LEGO SAM作为离线标注引擎，在4,000个预处理后的乐高模型上生成atom级伪标签（737,349块积木、1,857,904个atom、67,466个部件）。模型基于P3-SAM架构，冻结预训练骨干，插入零初始化的残差适配器$\mathrm{Ada}(\mathbf{z})=\mathbf{z}+sW_{\mathrm{up}}(\sigma(W_{\mathrm{down}}(\mathbf{z})))$，并设计atom级分割头：对每个atom的采样点特征和坐标取平均，得到atom token$ (\bar{\mathbf{f}}_{a},\bar{\mathbf{x}}_{a}) $送入掩码解码器，直接预测atom级掩码。训练损失为Dice、Focal与置信度MSE之和。推理时用FPS在atom质心上选最多400个提示，经NMS和冲突解决后，用atom邻接图对未覆盖atom做多数投票补全。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在论文自建的LEGO SAMBench上进行。该基准包含300个模型：100个室内场景、100个人形玩偶、100个来自其他八个类别的模型（每类12–13个），由两名专业乐高设计师标注，共133,211块积木（原子化后347,831个atom）和6,420个部件标注。对比基线包括SAMesh、GeoSAM2、PartField、P3-SAM、PartSAM，以及一个在相同4,000个伪标注模型上微调的LEGO-adapted P3-SAM。评价指标为aabbIoU和asIoU，并用匈牙利匹配建立预测与真值部件的一一对应。

*表1 定量对比（数字来自材料表1，单位%）*

| 方法 | 运行时间 | Overall aabbIoU | Overall asIoU | Figurines aabbIoU | Figurines asIoU | Indoor aabbIoU | Indoor asIoU | Others aabbIoU | Others asIoU |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SAMesh | ~7 min | 20.24 | 23.17 | 23.53 | 18.62 | 18.30 | 23.50 | 18.90 | 27.40 |
| GeoSAM2 | ~30 s | 10.02 | 13.03 | 12.51 | 13.72 | 10.54 | 13.41 | 7.01 | 11.96 |
| PartField | ~10 s | 27.12 | 27.89 | 35.13 | 36.48 | 22.59 | 21.63 | 23.64 | 25.56 |
| P3-SAM | ~8 s | 32.24 | 36.21 | 41.57 | 46.35 | 29.31 | 31.67 | 25.84 | 30.61 |
| PartSAM | ~12 s | 36.22 | 38.45 | 48.10 | 45.96 | 31.15 | 34.02 | 29.40 | 35.36 |
| LEGO-adapted P3-SAM | ~8 s | 46.11 | 47.05 | 61.17 | 64.03 | 44.06 | 43.61 | 33.11 | 33.51 |
| LEGO SAM Flash (ours) | ~6 s | 66.69 | 62.83 | 85.92 | 84.31 | 58.51 | 56.91 | 55.64 | 47.26 |
| LEGO SAM (ours) | ~17 min | 67.40 | 61.41 | 71.45 | 68.65 | 69.57 | 61.54 | 61.18 | 54.05 |

从表1看，LEGO SAM在Overall aabbIoU上达到67.40，LEGO SAM Flash达到66.69，均大幅高于最强基线LEGO-adapted P3-SAM的46.11；摘要称“outperforming the strongest baseline by 31.18%”，但材料未说明该百分比的具体计算方式，因此这里只把它作为论文自述的总体领先幅度，不自行换算。分场景看，LEGO SAM在室内场景上优势最明显（aabbIoU 69.57 vs. 基线最高44.06），论文将其归因于迭代分割流水线；LEGO SAM Flash在人形玩偶上更高（aabbIoU 85.92 vs. LEGO SAM的71.45），但论文未解释这一差异。运行时间上，LEGO SAM约17分钟，LEGO SAM Flash约6秒，后者在保持接近分割质量的同时大幅降低推理时间。

*表3 可见与不可见原子的asIoU对比（数字来自材料表3，单位%）*

| 方法 | asIoUvis | asIoUinv |
| --- | --- | --- |
| SAMesh | 24.17 | 13.88 |
| GeoSAM2 | 25.68 | 13.52 |
| PartField | 28.83 | 42.33 |
| P3-SAM | 36.45 | 47.44 |
| PartSAM | 40.50 | 49.05 |
| LEGO-adapted P3-SAM | 44.47 | 53.41 |
| LEGO SAM Flash (ours) | 59.80 | 60.58 |
| LEGO SAM (ours) | 60.13 | 57.05 |

表3按可见性拆分评估：可见atom是在12个初始视图中至少出现一次的atom，不可见atom是其余atom。提升式基线SAMesh和GeoSAM2的asIoUvis高于asIoUinv，反映其对渲染视图和2D分割的依赖；前馈3D方法PartField、P3-SAM、PartSAM则相反，asIoUinv更高，受益于学到的3D结构先验。LEGO SAM和LEGO SAM Flash在可见与不可见原子上都超过所有基线。论文据此认为CoD通过渐进暴露遮挡结构，缓解了基于视图分割的局限。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持LEGO SAM在Overall aabbIoU上达到67.40、LEGO SAM Flash达到66.69；S2支持LEGO SAM在室内场景aabbIoU为69.57；S3支持LEGO SAM在不可见原子上asIoUinv为57.05、LEGO SAM Flash为60.58。

> **读数字前先看条件**
>
> 表1的数字是在LEGO SAMBench的300个模型上、按论文自定的aabbIoU和asIoU指标、用匈牙利匹配建立一一对应后得到的；基线均按各自推荐最佳实践运行，LEGO-adapted P3-SAM还额外用了与LEGO SAM Flash相同的4,000个伪标注模型微调。LEGO SAM是免训练迭代流水线（约17分钟），LEGO SAM Flash是蒸馏后的端到端模型（约6秒），二者不是同一推理预算下的比较。摘要中的“31.18%”未在材料中给出计算口径，引用时应回到表1的原始数值。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **w/o Seg.（去掉提议提示的3D结构分割）** ｜ 状态：已报告
  - 设置：LEGO SAM去掉proposal-prompted 3D structural segmentation组件
  - 结果：aabbIoU 29.61，aabbF1 29.02，asIoU 27.75，asF1 30.04（对比完整LEGO SAM：67.40 / 42.11 / 61.41 / 48.35）
  - 判断：该组件负责预测完整结构，去掉后分割质量大幅下降
- **w/o CoD（去掉链式拆解）** ｜ 状态：已报告
  - 设置：LEGO SAM去掉Chain of Disassembly迭代拆解
  - 结果：aabbIoU 57.04，aabbF1 37.88，asIoU 54.11，asF1 39.05（对比完整LEGO SAM：67.40 / 42.11 / 61.41 / 48.35）
  - 判断：CoD通过渐进暴露遮挡结构提升分割质量，去掉后明显下降
- **w/o adapter（去掉LEGO适配器）** ｜ 状态：已报告
  - 设置：LEGO SAM Flash去掉残差适配器，在相同伪标注数据上训练
  - 结果：aabbIoU 57.41，aabbF1 32.80，asIoU 56.72，asF1 34.42（对比完整LEGO SAM Flash：66.69 / 44.41 / 62.83 / 48.90）
  - 判断：适配器保留P3-SAM几何先验并学习乐高特定表示，去掉后质量下降
- **w/o atom head（去掉atom级分割头）** ｜ 状态：已报告
  - 设置：LEGO SAM Flash去掉atom级分割头，在相同伪标注数据上训练
  - 结果：aabbIoU 52.83，aabbF1 32.03，asIoU 53.36，asF1 34.12（对比完整LEGO SAM Flash：66.69 / 44.41 / 62.83 / 48.90）
  - 判断：atom级分割头保证atom内部一致性，去掉后质量下降
- **Agentic反馈循环的消融** ｜ 状态：未报告
  - 设置：材料未提供该组件的消融实验
  - 结果：材料未报告
  - 判断：无法判断该可选组件对分割质量的定量贡献
- **原子化粒度（atom vs. 积木级/点级）的消融** ｜ 状态：未报告
  - 设置：材料未提供不同分割粒度的定量对比实验
  - 结果：材料未报告
  - 判断：论文以定性论证说明原子级选择的理由，但未报告粒度消融数字

表2的消融显示，LEGO SAM的两个核心组件都不可省：去掉提议提示的3D结构分割后asIoU从61.41降到27.75，去掉CoD后降到54.11。论文解释前者负责预测完整结构，后者负责渐进暴露遮挡结构。对LEGO SAM Flash，去掉适配器后asIoU从62.83降到56.72，去掉atom级分割头后降到53.36；论文解释适配器保留P3-SAM的几何先验，atom头保证atom内部一致性。需要注意的是，这些消融是在各自模型内部做的组件移除，不能直接跨模型比较绝对数值；材料也没有报告Agentic反馈循环和原子化粒度的消融，因此这两项对最终性能的定量贡献仍不清楚。

**论文自述局限**

- LEGO SAM的迭代流水线推理时间较长（表1约17分钟），因此需要蒸馏出LEGO SAM Flash来改善质量与效率的权衡。
- LEGO SAM Flash在结构复杂装配体上的分割精度仍有提升空间；论文计划探索置信度感知蒸馏和复杂度感知重要性采样等更先进的蒸馏技术。
- 框架目前针对乐高装配体设计；向机器人搭建套件、机械CAD装配体等其他装配数据的推广只是Future Work中的展望，材料未提供实验验证。
- 材料未明确列出其他自述局限；附录中的方法分析与讨论未包含在现有材料中。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 提出首个乐高模型3D语义部件分割框架LEGO SAM，以atom级表示绕开积木级语义歧义并避免点级过度碎片化。
- 提出免训练的Chain-of-Disassembly，联合2D MLLM的语义证据与P3-SAM的3D结构先验，通过多视角一致性迭代拆解可靠部件。
- 用CoD作为数据引擎生成1.86M atoms和67K语义部件的伪标注，训练端到端快速模型LEGO SAM Flash。
- 构建首个乐高分割基准LEGO SAMBench（347K atoms、6.4K parts），表1中LEGO SAM和LEGO SAM Flash在Overall aabbIoU/asIoU上均超过所有基线。
- 展示语义感知说明书生成、文本引导定位、物体/部件检索与替换等下游应用。

**结论成立的条件**

- 结论基于LEGO SAMBench的300个模型和论文自定的aabbIoU/asIoU指标；换数据集或指标后排序是否保持，材料未报告。
- LEGO SAM是免训练迭代流水线，LEGO SAM Flash依赖CoD生成的伪标签蒸馏；二者的比较不是同一推理预算下的比较。
- 基线按各自推荐最佳实践运行，LEGO-adapted P3-SAM额外用了相同4,000个伪标注模型微调，因此“领先最强基线”是在这一特定监督条件下成立的。
- 原子化依赖广义LEGO-Atomizer对积木数据库的预计算查表；对数据库外积木类型的泛化，材料未报告。

**仍不确定或未覆盖的部分**

- Agentic反馈循环和原子化粒度的消融未在材料中报告，其定量贡献不确定。
- 摘要中“outperforming the strongest baseline by 31.18%”的计算口径未在材料中说明。
- LEGO SAM Flash在人形玩偶上aabbIoU高于LEGO SAM（85.92 vs. 71.45）的原因，论文未解释。
- 向其他装配数据（机器人搭建套件、机械CAD装配体）的推广仅为Future Work展望，无实验验证。
- 附录中的实现细节、超参数、完整F1/精确率/召回率结果和伪代码未包含在现有材料中。

> **带走一句话**
>
> LEGO SAM的核心不是更大的模型，而是把乐高分割改成“原子级表示 + 多视角一致性驱动的链式拆解”，再用拆解结果蒸馏出快速端到端模型；它的领先是在LEGO SAMBench和特定监督条件下成立的，跨装配体推广仍需验证。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §6.3 表1 — “LEGO SAM (ours) | $\sim$ 17 min | 67.40 | 61.41 | 71.45 | 68.65 | 69.57 | 61.54 | 61.18 | 54.05” 支持：LEGO SAM在Overall aabbIoU上达到67.40、asIoU达到61.41，运行时间约17分钟。
- **[S2]** §6.3 表1 — “LEGO SAM Flash (ours) | $\sim$ 6 s | 66.69 | 62.83 | 85.92 | 84.31 | 58.51 | 56.91 | 55.64 | 47.26” 支持：LEGO SAM Flash在Overall aabbIoU上达到66.69、asIoU达到62.83，运行时间约6秒。
- **[S3]** §6.3 表3 — “LEGO SAM (ours) | 60.13 | 57.05” 支持：LEGO SAM在可见原子上asIoUvis为60.13、不可见原子上asIoUinv为57.05。
- **[S4]** §6.3 表3 — “LEGO SAM Flash (ours) | 59.80 | 60.58” 支持：LEGO SAM Flash在可见原子上asIoUvis为59.80、不可见原子上asIoUinv为60.58。
- **[S5]** §6.3 表2 — “w/o CoD | 57.04 | 37.88 | 54.11 | 39.05” 支持：去掉CoD后LEGO SAM的aabbIoU降到57.04、asIoU降到54.11。
- **[S6]** §6.3 表2 — “w/o Seg. | 29.61 | 29.02 | 27.75 | 30.04” 支持：去掉提议提示的3D结构分割后aabbIoU降到29.61、asIoU降到27.75。
- **[S7]** §6.3 表2 — “w/o adapter | 57.41 | 32.80 | 56.72 | 34.42” 支持：去掉LEGO适配器后LEGO SAM Flash的aabbIoU降到57.41、asIoU降到56.72。
- **[S8]** §6.3 表2 — “w/o atom head | 52.83 | 32.03 | 53.36 | 34.12” 支持：去掉atom级分割头后LEGO SAM Flash的aabbIoU降到52.83、asIoU降到53.36。
- **[S9]** §4.2 公式段 — “$s_{i}(a)=\frac{1}{|\mathcal{V}(a)|}\sum_{v_{k}\in\mathcal{V}(a)}\mathbf{I}[\bar{P}_{k}(a)=P_{i}],$” 支持：atom a被分配到提议P_i的一致性分数定义为可见视图中同意该分配的视图比例。
- **[S10]** §4.2 公式段 — “$S_{i}=\frac{1}{|P_{i}|}\sum_{a\in P_{i}}s_{i}(a).$” 支持：提议P_i的多视角一致性分数是其组成atom一致性分数的平均。
- **[S11]** §4.2 终止条件段 — “we terminate if fewer than five proposals remain or if the remaining proposals account for less than 20% of the predicted proposals before removal.” 支持：CoD的终止条件：剩余提议少于5个，或剩余提议占移除前预测提议的比例低于20%。
- **[S12]** §5.2 LEGO Adapter段 — “$\mathrm{Ada}(\mathbf{z})=\mathbf{z}+sW_{\mathrm{up}}\left(\sigma\left(W_{\mathrm{down}}(\mathbf{z})\right)\right),$” 支持：残差适配器的形式：在中间特征z上加上一个可学习缩放的残差分支。
- **[S13]** §5.2 Atom-level Segmentation Head段 — “$\bar{\mathbf{f}}_{a}=\frac{1}{|\mathcal{I}_{a}|}\sum_{i\in\mathcal{I}_{a}}\mathbf{f}_{i},\qquad\bar{\mathbf{x}}_{a}=\frac{1}{|\mathcal{I}_{a}|}\sum_{i\in\mathcal{I}_{a}}\mathbf{x}_{i}.$” 支持：atom级分割头对每个atom的采样点特征和坐标取平均，形成atom token。
- **[S14]** §5.1 Annotation Engine段 — “The obtained training set contains 737,349 bricks, 1,857,904 atoms, and 67,466 parts.” 支持：CoD作为数据引擎生成的训练集包含737,349块积木、1,857,904个atom和67,466个部件。
- **[S15]** §6.1 LEGO SAMBench段 — “After annotation, LEGO SAMBench contains 133,211 bricks (347,831 atoms after atomization) and 6,420 part annotations.” 支持：LEGO SAMBench包含133,211块积木（原子化后347,831个atom）和6,420个部件标注。
- **[S16]** 摘要 — “Experiments show that LEGO SAM achieves leading performance, outperforming the strongest baseline by 31.18%” 支持：论文自述LEGO SAM以31.18%领先最强基线，但材料未说明该百分比的计算口径。
- **[S17]** §7 Future Work段 — “For LEGO SAM Flash, improving segmentation accuracy on structurally complex assemblies remains an important direction.” 支持：论文自述LEGO SAM Flash在结构复杂装配体上的分割精度仍有提升空间。
- **[S18]** §3 原子级形式化段 — “we propose to formulate 3D LEGO® segmentation at atom level to resolve the brick-level ambiguity while retaining the connectivity and assemblability of parts.” 支持：论文选择原子级分割形式化的理由：解决积木级歧义，同时保留部件的连接性与可装配性。

**论文自述局限**

- LEGO SAM的迭代流水线推理时间较长（表1约17分钟），需要蒸馏出LEGO SAM Flash来改善质量与效率的权衡。
- LEGO SAM Flash在结构复杂装配体上的分割精度仍有提升空间；论文计划探索置信度感知蒸馏和复杂度感知重要性采样等更先进的蒸馏技术。
- 框架目前针对乐高装配体设计；向机器人搭建套件、机械CAD装配体等其他装配数据的推广只是Future Work中的展望，材料未提供实验验证。
- 材料未明确列出其他自述局限；附录中的方法分析与讨论未包含在现有材料中。

**建议后续验证**

- 在LEGO SAMBench之外的新乐高模型上复现表1与表3的aabbIoU/asIoU，检验领先幅度是否保持。
- 补充Agentic反馈循环与原子化粒度的消融实验，量化这两个组件对分割质量的贡献。
- 在相同推理预算下比较LEGO SAM与LEGO SAM Flash，并报告伪标签质量对蒸馏模型的影响。
- 在机器人搭建套件或机械CAD装配体等非乐高离散装配数据上验证原子级表示与CoD的迁移性。
- 明确摘要中31.18%的计算口径，并报告完整F1、精确率与召回率结果。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51139/fig-01.png)

*图 1：Figure 1: Downstream applications enabled by the semantic information introduced by LEGO SAM. ｜ 出处：https://arxiv.org/html/2612.51139v1/images/teaser.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51139/fig-02.png)

*图 2：Figure 2: Overview of LEGO SAM. Given an input LEGO ® assembly, our generalized LEGO-Atomizer first decomposes bricks into atomized forms. Then, we query the MLLM to obtain reliable camera poses and segment the atomized assembly through a proposed Chain of Disassembly. At each iteration, we generate 2D masks on the rendered views, perform LEGO ® -aware structural segmentation, and disassemble well-segmented parts based on multi-view consistency. Ultimately, we achieve the final LEGO ® segmentation by aggregating the segmentation results across all iterations. ｜ 出处：https://arxiv.org/html/2612.51139v1/images/overview_with_vqa.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51139/fig-03.png)

*图 3：Figure 3: Brick-level segmentation is ambiguous for bricks crossing different parts. (a) The $2\times 4$ plate spans the wall and bottle rack. (b) The $1\times 2$ bracket plate spans the headlight and front end. ｜ 出处：https://arxiv.org/html/2612.51139v1/images/connector_brick.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51139/fig-04.png)

*图 4：Figure 4: Atoms produced by our generalized LEGO-Atomizer on various brick types, e.g. , rectangular (a), slope (b), modified (c), and bracket (d); the atomization preserves the bricks’ geometry and also the external connections (studs and tubes). ｜ 出处：https://arxiv.org/html/2612.51139v1/images/atomization.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51139/fig-05.png)

*图 5：Figure 5: Directly applying the state-of-the-art model P3-SAM ( Ma et al., 2026 ) tends to produce fragmented or over-smoothed results, while LEGO SAM can produce more coherent semantic parts. ｜ 出处：https://arxiv.org/html/2612.51139v1/images/method_comparison.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51139/fig-06.png)

*图 6：Figure 6: The multi-view consistency mechanism. We measure the reliability of a proposal by checking the consistency of segmentation maps produced by the MLLM, filtering out unreliable ones before the disassembly, e.g. , the same window marked in red is assigned to different semantic parts. In view (a), it is merged with the wall, but in view (b), it is segmented as an individual part. This inconsistency indicates that the segmentation is unreliable, i.e. , not ready for disassembly. ｜ 出处：https://arxiv.org/html/2612.51139v1/images/consistency.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
