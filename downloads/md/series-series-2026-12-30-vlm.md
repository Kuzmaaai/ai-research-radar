# VLM 如何把理解与记忆转化为精确生成、可修订场景与可执行控制

> 同方向串讲 · SERIES

**共同问题：**三篇论文都围绕视觉语言模型（VLM）或统一多模态模型（UMM）中“理解/记忆先验如何被下游生成或执行环节忠实使用”这一问题展开：A 关注理解塔已能规划物体级空间布局，但生成塔难以把文本坐标转化为精确的 2D 合成；B 关注生成式 3D 重建中，早期补全内容需要被新观测或编辑联合改写，而固定历史视角无法修正错误；C 关注开源机器人控制 VLM 在需要跨时间记忆和主动推理的任务上几乎失效，操作技能不自动带来记忆与推理能力。三者共同指向：模型内部或外部已有的理解、记忆与规划信息，缺少一条有效的传递、更新或执行通道。

**包含论文（3 篇）：**

1. **论文 A：PreciseGen: Enabling Precise Image Generation and Editing in Unified Multimodal Models** — VLM · arXiv cs.CV
2. **论文 B：Imagine a World with an Evolving Panoramic Memory** — VLM · arXiv cs.CV
3. **论文 C：WoRV-0: Native Robot Control with Memory and Reasoning from Simulated Demonstrations** — VLM · arXiv cs.RO

---

## 比较速览

| 比较维度 | 论文 A｜PreciseGen: Enabling Precise Image Generation and Editing in Unified Multimodal Models | 论文 B｜Imagine a World with an Evolving Panoramic Memory | 论文 C｜WoRV-0: Native Robot Control with Memory and Reasoning from Simulated Demonstrations |
| --- | --- | --- | --- |
| 任务与设定 | 统一多模态模型中的细粒度图像生成与编辑：给定文本指令（生成）或源图加编辑指令（编辑），理解塔输出物体级边界框与描述，生成塔合成目标图像；成功标准包括实例成功率、mIoU、目标框 IoU、物体与语义一致性等。 | 生成式 3D 重建与场景生成：给定少量无位姿透视照片，重建可探索的 3D 高斯场景，并在新观测或编辑到来时修订、扩展场景；成功标准包括新视角 PSNR/SSIM/LPIPS、几何 Precision/Recall/F-score，以及新观测后原全景的指标提升。 | 原生机器人控制：VLM 通过文本接口输出记忆更新、推理、计划与 Adaptive Keypose 运动命令，执行器翻译为关节运动并返回新观测；评估覆盖 RoboMME、LIBERO/LIBERO-PRO 和 Mind2Act World 三个仿真域，按任务成功率或 0–100 部分得分衡量。 |
| 关键改动与机制 | Plan-and-Execute 框架：理解塔生成物体级计划（框+描述），生成塔用 Region-Aware Routing Attention 把每个物体描述只路由到其框内视觉 token，再用 Boundary-Aligned RoPE 在边界 token 关注对应描述时把 RoPE 坐标从 patch 中心偏移到精确框边界；两种设计不增加可训练参数或模块。 | 把一小组带位姿全景图作为可演化记忆：前馈重建模型 R 与多视图扩散模型 D_θ 复用；新观测到来时，与观测重叠的全景被选中重新生成，同时生成额外全景，未选中的保持不变；更新后的记忆再由 R 转成新高斯场景，不做逐场景优化。 | 数据引擎在仿真中用行为树专家记录每个决策点的记忆更新、推理和计划，且只使用当时可用证据；动作表示 Adaptive Keypose 把一串带时间的关键位姿和“下次观测截止步数”打包进一次文本响应，减少模型调用次数；基于 Qwen3.5-9B，无独立动作头。 |
| 实验协议与证据 | 基于 SenseNova-U1，在 PreciseGen360K 上训练 3,000 步（32 张 A100），在 COCO-MIG、T2I-CoReBench、SpatialEdit-Bench、RefEdit-Bench、ImgEdit-Bench 等基准评估，并在 BAGEL 底座上做适配验证；消融覆盖规划策略、两种注入机制、通用 T2I 数据与 GPT 合成空间编辑数据。 | 在 ScanNet++ 的 50 个语义测试场景和 Replica 的 8 个扫描上，用 3/6/9 张输入图评估；几何分数在 CUT3R 式对齐后、5 cm 阈值下计算，所有方法共享同一输入/目标视角池；稀疏视角生成实验提供输入相机位姿和内参，并使用视觉语言模型自动生成的场景描述；记忆更新实验在 HABI-12K 的 10 个场景上、使用空文本条件。 | 基于 Qwen3.5-9B，先在 1.1B token 视觉推理数据上训练 WoRV-0-Base，再在 26K 仿真示范（84 个任务）上联合微调，训练 4.23B token、5,698 次更新、401 H200 GPU 小时；评估覆盖 RoboMME（800 回合）、LIBERO（2,000 回合）、LIBERO-PRO（8,000 回合）和 Mind2Act World Clean 验证集（900 布局）。 |
| 成立条件与局限 | 依赖底座是统一多模态架构且理解塔能输出可靠框与描述；依赖 PreciseGen360K 的物体级标注与空间编辑配对；极端复杂场景仍受底座容量限制，论文报告残留痕迹、细节软化、小数字扭曲等局部伪影；计划验证机制只是未来方向，未给出实现或实验。 | 场景需为静态，训练以室内为主（带标注的室外全景稀缺）；生成器受联合帧预算限制（训练时每样本最多 20 帧，含输入和目标）；稀疏视角生成实验依赖输入相机位姿和内参以及自动生成的场景描述文本；缺少“只生成新视角、不修订旧全景”的直接消融，联合修订的独立贡献未被量化。 | 所有结果均在三个仿真域内取得，且三个域都在训练数据中，跨域零样本迁移未验证；RoboMME 结果使用了约 10 倍于原始 1,600 示范的训练数据（16K），与零样本基线不是同数据条件；Mind2Act World 的 33.8 是验证集结果，与其他模型的测试集结果不可直接比较；向物理机器人迁移和跨 embodiment 泛化未评估。 |
| 不能说明什么 | 不能说明两种注入机制在 BAGEL 底座上各自的独立贡献（材料未提供该消融）；不能说明计划验证机制的实际效果；不能说明极端复杂场景的量化失败率；不能说明训练步数、数据配比等超参的敏感性。 | 不能说明观测支持渲染掩码（可见性+深度一致性）和全局高斯头的独立贡献（材料未报告消融）；不能说明用户编辑传播的定量效果（仅图 3 定性展示）；不能说明室外场景的系统表现；不能说明超过三轮更新后的长期保持能力。 | 不能说明 Adaptive Keypose 和记忆/推理标签的独立贡献幅度（材料未包含消融结果细节）；不能说明数据引擎“未来证据泄漏”检查的具体通过率；不能说明推理与执行结合（M2A 套件 17.7 分）的具体失败模式和改进方向；不能说明物理机器人实时性约束下的表现。 |

## 证据边界

三篇论文是同一 VLM 方向下针对不同任务域的并行方案，没有证据表明存在继承或引用关系。各论文的数据集、指标、训练预算与比较协议不同（例如 A 的 COCO-MIG mIoU 与 SpatialEdit-Bench IoU 定义不同，B 的几何分数依赖 CUT3R 式对齐和 5 cm 阈值，C 的 RoboMME 结果使用约 10 倍于原始示范的训练数据且 Mind2Act 为验证集结果），因此不排统一榜、不给出综合评分或名次。文中所有数字仅用于说明各论文在自身条件下的机制差异与证据边界，不能跨论文直接比较或外推。

- 继承箭头：不绘制（没有证据支持继承/引用关系）
- 排名政策：不排统一榜；不同协议、数据集与预算下的数字不直接横向比较。

---

## 论文 A｜PreciseGen: Enabling Precise Image Generation and Editing in Unified Multimodal Models

> **本篇主线：**用理解塔生成对象级计划，再用路由注意力与边界RoPE让生成塔精确执行。

- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 原文链接：https://arxiv.org/abs/2612.47191v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

统一多模态模型（UMM）把理解塔和生成塔放进同一套架构里联合训练，希望理解能力能反过来帮助生成。论文指出，现有 UMM 在细粒度生成和编辑上仍然吃力：多物体合成时难以准确控制每个物体的位置和属性，编辑时难以做精确的移动、缩放等空间操作。这直接限制了交互式生成系统的实用性。

论文把瓶颈归因于“内部能力脱节”：理解塔其实具备很强的视觉 grounding 和规划能力，但 UMM 缺少把这种先验有效传给生成塔的机制。图 2 的例子很直观：理解塔能准确给出照片的目标尺寸和坐标，但直接生成会得到过大且位置错误的照片；即使把规划文本显式喂给生成塔，它仍然难以把文本坐标（如“[1077, 384, 1393, 630]”）映射到图像中的实际二维位置。

这篇论文值得读的地方在于：它不引入外部模型，而是试图把 UMM 自身理解塔的 grounding 与规划能力“接”到生成塔上，并且两个注入机制都不增加可训练参数或控制模块。这为“如何让统一模型真正用上自己的理解能力”提供了一个可检验的路线。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于“统一多模态模型中的精确视觉控制”这条线：在 UMM 架构内实现细粒度图像生成与编辑。它同时覆盖两类任务：一是多物体/布局可控的文本到图像生成，二是对象级的空间编辑与指代编辑。

*任务设定：输入、输出与成功标准*

| 任务 | 输入 | 输出 | 成功标准（论文所用指标） |
| --- | --- | --- | --- |
| 多实例布局生成 | 文本指令（含对象描述与布局约束） | 按布局生成的目标图像 | COCO-MIG 的 Success Rate、ISR Avg.、mIoU、Global/Local CLIP；LayoutSAM-Eval 的区域与全局质量指标 |
| 组合推理生成 | 高密度组合提示 | 满足数量、属性、关系、文字渲染的图像 | T2I-CoReBench 的 Multi-Instance、Multi-Attribute、Multi-Relation、Text Rendering 与 Mean |
| 细粒度空间编辑 | 源图像 + 编辑指令（移动、缩放等） | 目标对象被精确操作、其余区域保持不变的图像 | SpatialEdit-Bench 的 IoU、$S_{\mathrm{oc}}$、MS |
| 指代编辑 | 源图像 + 指代性编辑指令 | 在相似干扰物中定位并编辑指定对象 | RefEdit-Bench 的 SC、PQ、O（Easy/Hard） |
| 通用指令编辑 | 源图像 + 通用编辑指令 | 完成编辑且不破坏未编辑区域 | ImgEdit-Bench 九项 Basic-Edit、Avg. 与 UGE |

成功标准有两个层面：一是空间/属性对齐（物体是否落在目标框内、属性是否绑定正确），二是保真与通用能力（未编辑区域是否保持、通用编辑能力是否退化）。论文在多个基准上同时报告这两类指标。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个环节。第一，传统布局到图像模型（如 GLIGEN、MIGC、EliGen 等）依赖额外的控制模块或区域注意力，但它们不是统一多模态模型，且论文指出 EliGen 这类区域绑定方法的 token 级 mask 无法区分落在同一 mask 内的不同框边界。第二，已有的空间可控 UMM（如 ConsistCompose）把布局坐标嵌入文本提示，但生成塔仍然难以把文本坐标映射到精确二维位置。第三，MetaPoint 把连续坐标编码成特殊 token，但论文的消融显示它在多物体属性绑定上仍不足。

**既有路线及其局限**

- 传统布局到图像模型（GLIGEN、ReCo、MIGC、MS-Diffusion、InstanceDiffusion、LAMIC、3DIS、EliGen、CreatiLayout、ContextGen）：依赖额外控制模块或区域注意力，不是 UMM 内部机制；论文指出 EliGen 的 token 级 mask 无法区分同一 mask 内的不同框边界。
- 空间可控 UMM（ConsistCompose）：把布局坐标嵌入文本提示，但生成塔难以把文本坐标映射到精确二维位置。
- 坐标特殊 token（MetaPoint）：把连续坐标编码为特殊 token，但消融显示多物体属性绑定仍不足。
- 数据侧：现有数据集（Fine-T2I、ConsistCompose、ConceptEdit 等）缺少对象级标注和准确的空间编辑配对。

> **缺口一句话**
>
> UMM 的理解塔能规划，但缺少把对象级计划（框+描述）忠实传给生成塔的机制；仅靠文本提示或特殊 token 都不足以让生成塔执行精确坐标，且 token 级路由本身无法表达亚 token 的框边界。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“计划如何被生成塔执行”这个环节，而不是去改理解塔或换更强的生成骨干。理由来自图 2 的观察：理解塔已经能给出正确的尺寸和坐标，问题出在生成塔无法把数值坐标转成精确空间位置。因此，作者让理解塔输出显式的对象级计划（每个对象的框和描述），再设计两个注入机制让生成塔“照着计划执行”。

两个机制是粗到细的：Region-Aware Routing Attention 在联合注意力中把每个对象描述只路由到其计划框内的视觉 token，实现 token 级定位，同时阻止视觉 token 关注无关对象描述，减少跨对象属性串扰；Boundary-Aligned RoPE 处理视觉 token 是下采样 patch、边界 token 同时包含框内外像素的问题，在边界 token 关注其对象描述时把 RoPE 位置索引从 patch 中心移到精确框边界，实现亚 token 边界对齐。

> **改动逻辑**
>
> 不改理解塔、不换骨干、不加控制模块，而是把“理解塔已经会的东西”以结构化计划的形式显式化，再在注意力层面强制生成塔按计划路由和定位。两个机制都不引入额外可训练参数，代价是依赖计划质量，且需要修改注意力实现（论文用 FlexAttention 优化）。

> **借力点、代价与适用边界**
>
> 借力点是 UMM 自身的理解塔，无需外部模型；代价是计划质量直接决定上限（论文自述），且极端复杂场景受基座容量限制。适用边界：需要基座 UMM 具备可用的理解塔和联合注意力结构；论文在 SenseNova-U1 和 BAGEL 两个基座上验证了可迁移性。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

PreciseGen 建立在 SenseNova-U1 上，这是一个原生统一多模态模型，采用 Mixture-of-Transformers（MoT）架构，直接处理原始输入，不用视觉编码器或 VAE，图像通过可学习 patch 编码层变成视觉 token，文本用原生 tokenizer 编码，两种模态投影到共享的 $d$ 维空间组成联合 token 序列。

**公式**

```text
$\mathbf{Z}=\operatorname{Concat}(\mathbf{T},\mathbf{V})\in\mathbb{R}^{(N_{t}+N_{v})\times d}$
```

**白话：**白话解释：把 $N_t$ 个文本嵌入 $\mathbf{T}$ 和 $N_v$ 个视觉嵌入 $\mathbf{V}$ 拼成一个联合序列 $\mathbf{Z}$，之后用统一自注意力让理解和生成在所有层交互。

**从输入到输出的操作步骤**

1. **规划阶段：理解塔生成对象级计划**：给定编辑指令 $C_{\textrm{instr}}$ 和源图像 $I_{\textrm{src}}$，理解塔输出结构化计划 $\mathcal{P}=\{(C_{\textrm{src}}^{i},C_{\textrm{tgt}}^{i},B_{\textrm{src}}^{i},B_{\textrm{tgt}}^{i})\}_{i=1}^{N}$，即每个待修改对象的源/目标描述和源/目标框。文本到图像生成没有源图像，计划简化为 $\mathcal{P}=\{(C_{\textrm{tgt}}^{i},B_{\textrm{tgt}}^{i})\}_{i=1}^{N}$，覆盖场景中所有对象。
2. **执行阶段一：Region-Aware Routing Attention 做 token 级定位**：在联合注意力中，全局指令 $C_{\mathrm{instr}}$ 对所有视觉 token 可见；每个对象描述 $C_{a}^{i}$ 只对落在其框 $B_{a}^{i}$ 内的视觉 token 集合 $\mathcal{V}_{a}^{i}$ 可见，其余被 mask 掉。这既强制对象描述锚定在目标区域，又阻止视觉 token 关注无关对象描述，减少跨对象属性混合。
3. **执行阶段二：Boundary-Aligned RoPE 做亚 token 边界对齐**：视觉 token 是下采样 patch，边界 token $\partial\mathcal{V}_{a}^{i}$ 同时覆盖框内外像素。当边界 token 关注其对象描述 $C_{a}^{i}$ 时，把它的 RoPE 坐标从 patch 中心 $p_{u}$ 移到精确框边界 $\tilde{p}_{u}$（按轴对齐：与水平边相交则 $\tilde{h}_{u}$ 吸附到 $h_{\min}$ 或 $h_{\max}$，与垂直边相交则 $\tilde{w}_{u}$ 吸附到 $w_{\min}$ 或 $w_{\max}$，未相交维度保持不变）；关注其他 token 时仍用 $p_{u}$。
4. **输出：生成塔合成目标图像**：生成塔在计划 $\mathcal{P}$ 和初始输入条件下合成目标图像 $I_{\textrm{tgt}}$。两个机制都不增加可训练参数或控制模块。

**公式**

```text
$M_{u,v}=\begin{cases}1,&\text{if }v\in C_{\mathrm{instr}},\\ 1,&\text{if }v\in C_{a}^{i}\text{ and }u\in\mathcal{V}_{a}^{i},\\ 0,&\text{otherwise}.\end{cases}$
```

**白话：**白话解释：$M_{u,v}$ 是视觉 token $u$ 与文本 token $v$ 之间的二值路由掩码。全局指令对所有视觉 token 开放；对象描述只对框内视觉 token 开放；其余为 0。

**公式**

```text
$q_{u}=R(p_{u})\bar{q}_{u},\qquad\tilde{q}_{u}=R(\tilde{p}_{u})\bar{q}_{u}$
```

**白话：**白话解释：$\bar{q}_{u}$ 是视觉 token $u$ 应用 RoPE 前的 query，$R(\cdot)$ 是旋转位置编码。默认用 patch 索引 $p_{u}$ 得到 $q_{u}$；当边界 token 关注其对象描述时，改用边界对齐坐标 $\tilde{p}_{u}$ 得到 $\tilde{q}_{u}$。

**公式**

```text
$S_{u,v}=\begin{cases}\dfrac{\tilde{q}_{u}^{\top}k_{v}}{\sqrt{d}},&\text{if }u\in\partial\mathcal{V}_{a}^{i}\text{ and }v\in C_{a}^{i},\\[6.0pt] \dfrac{q_{u}^{\top}k_{v}}{\sqrt{d}},&\text{otherwise},\end{cases}$
```

**白话：**白话解释：注意力 logit $S_{u,v}$ 在“边界视觉 token 关注其对象描述”这一种情况下用移位后的 query $\tilde{q}_{u}$，其余情况用默认 $q_{u}$；$k_{v}$ 是 token $v$ 的 key，$d$ 是头维度。文本 token 的 RoPE 全程不变，logit 再经 $M_{u,v}$ 掩码和 softmax 归一化。

> **贯穿例子：把照片放进相框**
>
> 假设编辑指令是“把照片缩小并移到相框内”，理解塔输出计划：源框 $B_{\textrm{src}}$ 是照片当前位置，目标框 $B_{\textrm{tgt}}$ 是相框内区域，源/目标描述分别是“一张照片”和“相框内的一张照片”。执行时，Region-Aware Routing Attention 让“相框内的一张照片”这段描述只被 $B_{\textrm{tgt}}$ 内的视觉 token 看到，其他区域的 token 看不到它，避免把相框外的背景也改掉。对于恰好压在 $B_{\textrm{tgt}}$ 边界上的 patch，Boundary-Aligned RoPE 在它关注这段描述时把 RoPE 坐标从 patch 中心移到框边，使照片边缘能对齐到相框内沿，而不是停在 patch 网格的离散位置上。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：PreciseGen 基于 SenseNova-U1，在 PreciseGen360K 上训练 3,000 步，使用 32 张 NVIDIA A100 GPU；只优化 MoT 生成分支和 flow-matching 模块，AdamW，学习率 $1\times 10^{-5}$；训练迭代分配为 45% 多实例 grounded 生成、45% 图像编辑、10% 标准文本到图像合成。

*主结果摘录（数字均来自材料表 1、表 2、表 3、表 4）*

| 基准/指标 | PreciseGen（Ours） | 对比对象与数值 | 说明 |
| --- | --- | --- | --- |
| COCO-MIG Success Rate(%) | 53.12 | MetaPoint† 38.12；ConsistCompose 35.25 | 表 1，最高 |
| COCO-MIG ISR Avg.(%) | 87.91 | MetaPoint† 81.75；ConsistCompose 74.00 | 表 1，最高 |
| COCO-MIG mIoU Avg. | 82.48 | MetaPoint† 69.82；ConsistCompose 69.84 | 表 1，最高 |
| LayoutSAM-Eval Region-wise Spatial | 97.25 | CreatiLayout 96.19；EliGen 94.79 | 表 1，最高 |
| T2I-CoReBench Mean | 85.2 | SenseNova-U1-8B 82.8；HunyuanImage-3.0 78.9 | 表 2，最高 |
| T2I-CoReBench Mean（BAGEL + Ours） | 51.7 | BAGEL 39.6（+12.1） | 表 2，跨基座增益 |
| SpatialEdit-Bench IoU | 0.826 | SenseNova-U1-8B 0.176（+0.650）；SpatialEdit-16B 0.804 | 表 3，最高 |
| SpatialEdit-Bench $S_{\mathrm{oc}}$ | 0.647 | SenseNova-U1-8B 0.412（+0.235） | 表 3，最高 |
| SpatialEdit-Bench MS | 0.693 | SenseNova-U1-8B 0.195（+0.498） | 表 3，最高 |
| RefEdit-Bench Hard O | 7.52 | SenseNova-U1-8B 5.93（+1.59）；SpatialEdit-16B 7.03 | 表 3，最高 |
| ImgEdit-Bench Avg. | 4.16 | SenseNova-U1-8B 3.92（+0.24）；Qwen-Image-Edit 4.42 | 表 4，非最高 |
| ImgEdit-Bench UGE | 4.31 | SenseNova-U1-8B 3.79（+0.52）；Qwen-Image-Edit 4.43 | 表 4，非最高 |

数字解读：在细粒度多物体生成上，PreciseGen 在 COCO-MIG 的 Success Rate、ISR Avg.、mIoU 均为最高，mIoU 82.48 明显高于第二名 MetaPoint† 的 69.82；在 LayoutSAM-Eval 的区域级指标（Spatial 97.25、Color 92.65、Texture 95.05、Shape 94.66）领先，全局指标中 IR 76.91 最高、Pick 22.89 最高、CLIP 28.68 最高、FID 16.60 最低，但 IS 20.41 低于 MetaPoint† 的 21.32。在组合生成 T2I-CoReBench 上 Mean 85.2 最高，且把 BAGEL 从 39.6 提升到 51.7（+12.1），说明机制可迁移到不同基座。在空间编辑上，SpatialEdit-Bench 的 IoU 从基座 0.176 提升到 0.826（+0.650），超过 16B 专用模型 SpatialEdit-16B 的 0.804；RefEdit-Bench Hard 的 O 为 7.52，最高。在通用编辑 ImgEdit-Bench 上，PreciseGen 的 Avg. 4.16 和 UGE 4.31 高于基座（+0.24、+0.52），但低于 Qwen-Image-Edit 的 4.42 和 4.43，说明通用编辑并非全面领先。

> **证据：**[证据 S1] [证据 S2] [证据 S3] [证据 S4] 支持主结果中的关键数字：COCO-MIG 最高 mIoU 82.48、SpatialEdit-Bench IoU 从 0.176 到 0.826、T2I-CoReBench Mean 85.2、ImgEdit-Bench Avg. 4.16 与 UGE 4.31。

> **读数字前先看条件**
>
> 这些结果是在特定基座（SenseNova-U1，部分为 BAGEL）、特定训练数据（PreciseGen360K，3,000 步）和特定基准上得到的。MetaPoint† 是作者在 PreciseGen 基座和数据上的复现，不是原论文数字。ImgEdit-Bench 上 PreciseGen 并非最高（Qwen-Image-Edit 的 Avg. 4.42、UGE 4.43 更高）。LayoutSAM-Eval 的 IS 指标 PreciseGen 低于 MetaPoint†。跨论文比较需与其他篇的证据对照后再比较。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **推理与规划策略（表 5，T2I-CoReBench）** ｜ 状态：已报告
  - 设置：No Thinking（基座）、Native Thinking、Plan as Prompt Enhancement、Object-Level Plan（Ours）、External Thinking（GPT 5.6 Sol）
  - 结果：Mean 分别为 82.8、83.5、82.9、85.2、86.3；Ours 的 Multi-Relation 75.2、Text Rendering 92.3
  - 判断：显式推理有益，但仅把计划当提示增强不够；用注入机制执行对象级计划才把 Mean 从 82.9 提到 85.2；更强外部规划器进一步到 86.3，说明框架随上游规划质量提升
- **计划注入机制（表 6，COCO-MIG 与 SpatialEdit-Bench）** ｜ 状态：已报告
  - 设置：Only Text、Special Text Tokens、Text + Attn. Weight、Text + Region-Aware Attn.、Text + Region-Aware Attn. + Special Text Tokens、Text + Region-Aware Attn. + Boundary RoPE（Ours）
  - 结果：COCO-MIG mIoU 依次为 62.50、69.82、59.95、74.99、74.70、82.48；BBox MAE 依次为 125.46、113.32、69.81、28.71、27.94、6.69 px；SpatialEdit-Bench IoU 依次为 0.182、0.309、0.485、0.713、0.719、0.826
  - 判断：Region-Aware Routing Attention 显著改善对象-属性绑定；在相同路由掩码下加特殊文本 token 收益有限（BBox MAE 28.71→27.94）；Boundary-Aligned RoPE 把 BBox MAE 降到 6.69 px，说明亚 token 边界信息有效
- **通用 T2I 数据混合（表 7，COCO-MIG）** ｜ 状态：已报告
  - 设置：w/o General T2I 对比 Full（Ours）
  - 结果：Success Rate 53.00 vs 53.12；ISR Avg. 88.19 vs 87.91；mIoU 82.53 vs 82.48；Global CLIP 27.98 vs 28.23；Local CLIP 21.89 vs 22.66
  - 判断：混合通用 T2I 数据在保持定位性能的同时提升 CLIP 与 Success Rate，有助于保留基座生成能力
- **GPT 合成空间编辑数据（表 8，SpatialEdit-Bench）** ｜ 状态：已报告
  - 设置：w/o GPT Spatial Edit 对比 Full（Ours）
  - 结果：IoU 0.809 vs 0.826；$S_{\mathrm{oc}}$ 0.639 vs 0.647；MS 0.675 vs 0.693
  - 判断：加入 GPT 合成的空间编辑配对在所有指标上带来一致提升
- **两个注入机制各自的独立消融（去掉 Region-Aware Routing Attention 只留 Boundary-Aligned RoPE，或反之）** ｜ 状态：未报告
  - 设置：材料表 6 只给出组合递进，未报告单独去掉某一机制的对照
  - 结果：材料未提供
  - 判断：无法从现有材料判断两个机制各自的独立贡献
- **训练步数/数据规模/学习率等超参消融** ｜ 状态：未报告
  - 设置：材料未报告
  - 结果：材料未提供
  - 判断：无法判断结果对训练配置的敏感度

分析：表 5 说明“有推理”和“把推理结果当提示”都不够，关键是注入机制；表 6 说明 token 级路由解决粗定位，Boundary-Aligned RoPE 解决亚 token 边界，两者是粗到细的递进关系。表 7 和表 8 说明数据配比和合成空间编辑数据都有正贡献，但幅度较小（IoU 0.809→0.826）。需要说明的是，表 6 的递进设计无法分离两个机制的独立贡献，材料没有报告单独去掉某一机制的对照。

**论文自述局限**

- 在极端复杂场景下可能出现伪影，受基座模型容量限制，方法本身无法完全克服（见补充材料失败案例）。
- 依赖计划质量，计划不准确会影响最终合成。
- 作者提出的缓解方向是扩展到更强基座模型并加入计划验证，留作未来工作。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- Plan-and-Execute 框架让理解塔输出对象级计划（框+描述），再由生成塔执行，无需外部模型。
- Region-Aware Routing Attention 实现 token 级定位并减少跨对象属性混合；Boundary-Aligned RoPE 实现亚 token 边界对齐；两者都不增加可训练参数或控制模块。
- 在 SenseNova-U1 上，COCO-MIG mIoU 82.48 最高，SpatialEdit-Bench IoU 从 0.176 提升到 0.826，T2I-CoReBench Mean 85.2 最高；在 BAGEL 上也有显著增益。
- 构建了 PreciseGen360K 数据集，提供生成和编辑的对象级框与描述。

**结论成立的条件**

- 基座 UMM 具备可用的理解塔和联合注意力结构（论文在 SenseNova-U1 和 BAGEL 上验证）。
- 计划质量足够好；表 5 显示更强外部规划器可进一步提升到 86.3。
- 训练数据包含对象级标注和空间编辑配对（PreciseGen360K，3,000 步，32 张 A100）。
- 结果在论文所用基准和指标下成立；ImgEdit-Bench 上并非全面领先。

**仍不确定或未覆盖的部分**

- 两个注入机制各自的独立消融未报告，无法分离贡献。
- 极端复杂场景的失败案例受基座容量限制，方法本身无法解决。
- 计划验证机制只是未来方向，未在本文实现。
- 跨论文比较需与其他篇的证据对照后再比较。

> **带走一句话**
>
> PreciseGen 的启示是：UMM 的精确控制瓶颈不在理解塔会不会规划，而在生成塔能不能执行计划；用注意力路由做 token 级定位、用 RoPE 移位做亚 token 边界对齐，是一种不加参数的“计划执行”接口，但它的上限由计划质量和基座容量共同决定。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §1 Introduction 第 5 段 — “For generation, it achieves the highest mIoU of 82.48% on COCO-MIG [56] and excels at complex compositions on T2I-CoReBench [16].” 支持：主结果中 COCO-MIG mIoU 82.48 最高、T2I-CoReBench 组合生成表现
- **[S2]** §1 Introduction 第 5 段 — “our approach boosts the base model’s IoU on SpatialEdit-Bench [44] from 0.176 to 0.826 (+0.650) in positional manipulation” 支持：SpatialEdit-Bench IoU 从 0.176 提升到 0.826
- **[S3]** §5.2.1 表 2 — “Ours | 88.4 | 84.7 | 75.2 | 92.3 | 85.2” 支持：T2I-CoReBench 上 PreciseGen 的 Mean 为 85.2
- **[S4]** §5.2.2 表 4 — “PreciseGen (Ours) | 4.41 | 4.21 | 4.72 | 4.12 | 4.33 | 4.46 | 4.12 | 3.65 | 3.41 | 4.16 | 4.31” 支持：ImgEdit-Bench 上 PreciseGen 的 Avg. 4.16 与 UGE 4.31
- **[S5]** §3.3 Region-Aware Routing Attention — “Region-Aware Routing Attention routes each object caption solely to the visual tokens within its planned box while masking out others during joint attention, enforcing token-level localization.” 支持：Region-Aware Routing Attention 的机制描述
- **[S6]** §3.3 Boundary-Aligned RoPE — “we dynamically shift this visual token’s coordinate from $p_{u}$ to the exact box boundary $\tilde{p}_{u}$ , while retaining $p_{u}$ when $u$ interacts with other visual or global text tokens.” 支持：Boundary-Aligned RoPE 的坐标移位机制
- **[S7]** §5.3 表 6 — “Text | + Region-Aware Attn.
| + Boundary RoPE (Ours)
| 53.12 | 87.91 | 82.48 | 6.69 | 0.826 | 0.647 | 0.693” 支持：完整注入机制在 COCO-MIG 与 SpatialEdit-Bench 上的消融结果
- **[S8]** §5.3 表 5 — “Object-Level Plan (Ours) | 88.4 | 84.7 | 75.2 | 92.3 | 85.2” 支持：对象级计划注入在 T2I-CoReBench 上的消融结果
- **[S9]** §6 Conclusion Limitations and Future Work — “First, it may exhibit artifacts in extremely complex scenarios (see Supp.) due to the base model’s capacity limits, which our method alone cannot fully overcome. Second, it relies on plan quality, as inaccuracies in the plan may affect the final synthesis.” 支持：论文自述的两条局限
- **[S10]** §5.1 Implementation Details — “PreciseGen is trained on PreciseGen360K (Sec. 4) for 3,000 steps across 32 NVIDIA A100 GPUs.” 支持：训练设置：3,000 步、32 张 A100
- **[S11]** §4 PreciseGen360K Dataset — “we construct PreciseGen360K, a high-quality dataset of 360K samples providing bounding boxes and captions for individual objects in generation and pre-/post-edit modified objects in editing” 支持：PreciseGen360K 数据集的规模与内容
- **[S12]** §5.2.1 表 2 — “BAGEL + Ours | 67.1 | 72.4 | 55.9 | 11.4 | 51.7” 支持：在 BAGEL 基座上的跨基座增益

**论文自述局限**

- 在极端复杂场景下可能出现伪影，受基座模型容量限制，方法本身无法完全克服（论文自述，见 §6 与补充材料失败案例）。
- 依赖计划质量，计划不准确会影响最终合成（论文自述，见 §6）。
- 作者提出的缓解方向是扩展到更强基座模型并加入计划验证，留作未来工作（论文自述，见 §6）。

**建议后续验证**

- 在更多不同架构的 UMM 基座上验证两个注入机制的迁移性，而不只限于 SenseNova-U1 和 BAGEL。
- 补充单独去掉 Region-Aware Routing Attention 或 Boundary-Aligned RoPE 的对照实验，分离两个机制的独立贡献。
- 在极端复杂场景（如高密度多物体、细粒度文字）上系统量化失败率，并检验计划验证机制能否缓解计划质量依赖。
- 检验训练步数、数据配比和合成空间编辑数据比例对结果的敏感度。
- 在通用编辑基准（如 ImgEdit-Bench）上进一步分析 PreciseGen 与 Qwen-Image-Edit 等模型的差距来源。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47191/fig-01.png)

*图 1：Figure 2 : The Capability Disconnect between Understanding and Generation. While the understanding tower can accurately plan the target size and position (top), the generation tower fails to follow these constraints during direct synthesis (middle) and even when explicitly fed this plan (bottom), highlighting the gap between comprehension and generation in existing UMMs. ｜ 出处：https://arxiv.org/html/2612.47191v1/gap_case_1.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47191/fig-02.png)

*图 2：Figure 3 : Overall pipeline of PreciseGen. Given a source image and an editing instruction, the understanding tower generates a structured Object-Level Visual Plan specifying fine-grained source/target captions ( $C_{\text{src}},C_{\text{tgt}}$ ) and bounding boxes. Guided by this plan, Region-Aware Routing Attention explicitly routes regional visual tokens within each box to their corresponding captions (showing only visual-to-text attention for simplicity). While illustrated with a single object, PreciseGen naturally scales to multi-object generation and editing. ｜ 出处：https://arxiv.org/html/2612.47191v1/method1.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47191/fig-03.png)

*图 3：Figure 4 : Boundary-Aligned RoPE Injection. Because boundary tokens ( $\square$ purple boxes) intersecting the object box ( – – green dashed line) contain both object and background pixels, coarse patch-level attention cannot tell where the exact object edge lies. To inject precise pixel-level boundary guidance, we shift their RoPE coordinates during region-caption attention from the default patch center $p_{u}$ to the exact box boundary $\tilde{p}_{u}$ (zoomed-in view). ｜ 出处：https://arxiv.org/html/2612.47191v1/method_rope.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47191/fig-04.png)

*图 4：Figure 5 : Examples from the PreciseGen360K Dataset. ｜ 出处：https://arxiv.org/html/2612.47191v1/dataset.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47191/fig-05.png)

*图 5：Figure 6 : Qualitative comparisons for layout-to-image on COCO-MIG [ 56 ] and complex text-to-image on T2I-CoReBench [ 16 ] . In the bottom row, all baselines generate only four mirrors, whereas ours accurately renders all five with matched reflections. ｜ 出处：https://arxiv.org/html/2612.47191v1/cocomig.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47191/fig-06.png)

*图 6：Figure 7 : Qualitative Comparison for Fine-grained Image Editing Tasks. Zoomed-in boxes highlight background text (top) and flower-holding animals (bottom) that should remain unchanged. Only our method executes edits precisely while keeping these details intact. ｜ 出处：https://arxiv.org/html/2612.47191v1/editing_case.png*

---

## 论文 B｜Imagine a World with an Evolving Panoramic Memory

> **本篇主线：**用可演化的全景记忆把前馈重建与扩散生成闭环，支持稀疏视角场景生成与观测驱动的联合修订。

- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 原文链接：https://arxiv.org/abs/2612.47188v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

前馈重建模型已经能从少量无位姿照片恢复高保真 3D 场景，但覆盖范围受限于照片实际看到的区域。多视角与视频扩散模型可以合成额外视角，把重建扩展到未观测区域，并支持渐进式场景探索。问题在于：生成出来的场景后续还可能被继续探索或被用户修改，因此生成内容必须保持“可改”。论文要回答的是：如何协调重建与生成，在保留场景外观和几何的同时，支持修订与扩展。

这篇论文值得读的地方在于它把“记忆”做成了全景图像集合，而不是固定历史帧或点云。全景每个视角覆盖所有方向，少数几个相机中心就能提供广覆盖、视差和互补可见性；同时保留图像形式的外观上下文，使后续轮次可以联合重生成已有全景并新增全景。这样，新观测或用户编辑可以反过来修正之前生成的内容，而不是让新视角去迁就旧错误。

从系列串讲的角度看，本篇属于“生成式重建 + 持久场景记忆”这条线。它不追求单次生成无限大场景，而是把场景状态压缩成少量带位姿全景，在有限生成器帧预算内反复更新。材料没有提供同组其他论文，因此这里只讲本篇的路线与约束，不做跨篇比较或排名。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于 VLM/3D 视觉中的生成式重建与持久场景生成方向：输入是静态场景的少量无位姿透视照片，输出是可探索的 3D Gaussian 场景，并且该场景可以随着新照片或用户编辑继续修订和扩展。成功标准包括新视角合成质量、几何覆盖完整性、全景记忆作为重建上下文的紧凑性，以及新观测到来时对已有生成内容的修正能力。

*任务设定：输入、输出与成功标准*

| 维度 | 内容 |
| --- | --- |
| 输入 | 静态场景的 3–9 张无位姿透视照片；后续轮次可加入新拍摄或编辑后的透视照片 |
| 输出 | 由少量带位姿全景组成的演化记忆，以及由该记忆前馈重建的可探索 3D Gaussian 场景 |
| 成功标准 | 新视角 PSNR/SSIM/LPIPS、几何 Precision/Recall/F-score、全景记忆的 token 效率、新观测后的内容修正 |
| 约束 | 不进行逐场景优化；生成器在有限帧预算内联合生成少量全景；更新时复用同一重建与生成模型 |

任务的关键设定是“演化”：初始照片先初始化一组全景记忆，之后每一轮可以联合重生成被选中的已有全景并生成新增全景。新照片到来时，与观测重叠的全景被替换，其余保持不变；用户编辑一张透视渲染图时，相关全景也一起更新。最终，同一重建模型把更新后的全景记忆转成可探索的 Gaussian 场景。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在两个地方。第一，用透视视角覆盖大场景往往需要比生成器能联合合成的更多图像；分别生成的视角之间不一致，再加上相机估计误差，重建时会出现分层表面和漂浮物。第二，多视角全景方法虽然每个视角覆盖更广，但探索过程会暴露早期补全内容的不一致，而固定的历史视角无法修正这些错误；用户编辑一张渲染图时，也缺少把修改传播到其他视角的机制。

**前作/既有路线及其局限**

- 前馈重建（DUSt3R、MASt3R、VGGT 等）：能从无位姿图像预测几何，但覆盖受输入照片限制，未观测区域没有内容。
- 生成式重建（ReconFusion、CAT3D、ViewCrafter、GEN3C、GenFusion 等）：用扩散先验补全或合成新视角，但透视视角覆盖大场景可能超出生成器联合帧预算；迭代管线中重建误差会跨轮传播。
- 全景与持久场景生成（Stepper、PanoWorld、Pano2World、EvoWorld、WorldMem 等）：全景提供广覆盖，历史视图提供一致性，但固定历史视图难以修正早期补全错误；部分方法侧重编辑驱动的记忆失效，而非观测驱动的联合重生成。
- 混合投影重建（Wid3R、CAM3R、MEOW 等）：能处理不同相机模型，但只预测几何，不直接输出可渲染 Gaussian 场景，也不与生成器形成闭环。

> **缺口一句话**
>
> 现有方法要么用透视视角生成但受帧预算和不一致限制，要么用全景/历史记忆但难以修正早期补全；缺少一种既能保留外观上下文、又允许已有与新增视角联合修订的紧凑记忆。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“记忆的表示与更新方式”，而不是改生成器架构或加逐场景优化。具体来说，把场景状态表示成少量带位姿全景：每个全景覆盖所有方向，不同相机中心提供视差和互补可见性。这样，少量图像就能提供广覆盖，使选中的已有全景和新增全景可以在生成器的有限帧预算内一起生成。保留全景图像还意味着外观上下文以图像形式跨轮保留，后续更新不必把完整照片历史喂给生成器。

> **改动逻辑**
>
> 关键不是“生成更多视角”，而是“让已有视角可被重写”。如果记忆是固定历史帧，新观测只能让新视角迁就旧错误；如果记忆是可联合重生成的全景集合，新观测就能和旧全景一起被重新预测，从而把修正传播到原有视角。全景的广覆盖又让这种联合重生成在有限帧预算内可行。

> **借力点、代价与适用边界**
>
> 借力点：全景的广覆盖 + 图像级外观上下文 + 同一重建模型处理透视/全景/混合输入。代价：记忆是图像集合而非显式 3D 结构，更新依赖扩散模型联合预测；观测驱动的渲染引导必须限制在照片支持的区域，否则重建中的预测内容会被当成几何引导。适用边界：静态场景、以室内为主（论文自述训练主要用室内场景），且需要已知或可估计的相机位姿；无位姿输入时依赖重建模型估计位姿。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法由两个模型组成：前馈重建模型 R 和多视角扩散模型 D_theta。记忆 C_t 是第 t 轮保留的带位姿全景集合。R 把照片或全景转成 3D Gaussian 场景；D_theta 以源图像、目标相机和渲染条件为输入，联合预测目标视角。整个循环不进行逐场景优化。

*输入输出与符号*

| 符号/对象 | 含义 |
| --- | --- |
| C_t = {(P_{t,k}, pi_{t,k})} | 第 t 轮记忆：K_t 张等距柱状全景及其相机 |
| G_t | 由 C_t 重建的可渲染 Gaussian 场景 |
| G_t^cond | 由照片重建、用于引导生成的 conditioning 场景 |
| C_t^sel | 被选中替换的记忆条目 |
| S_t | 源图像–相机对 |
| Pi_t | 修订与新增视角的目标相机 |
| F_t | 掩码目标视角颜色图与对齐置信图 |
| V_hat_t | 生成图像与给定目标相机的配对 |

**从输入到输出的操作步骤**

1. **初始化记忆**：给定初始无位姿照片，R 估计相机、深度和初始 Gaussian 场景；在若干全景目标相机处渲染该场景，得到颜色图和置信图。D_theta 以带位姿照片、目标相机和渲染为条件，联合生成全景，形成初始记忆 C_0。再把 C_0 及其已知相机送入 R，得到 G_0。
2. **观测驱动的记忆更新**：新照片到来时，把它们与之前保留的透视照片一起送入 R，估计几何和相机，得到 G_t^cond；不把已生成全景送入 R，避免早期补全被当成观测几何。选择与新观测重叠的全景作为 C_t^sel，目标相机 Pi_t 包含这些全景相机和新增全景相机。
3. **构造观测支持的渲染条件**：在目标相机处渲染 G_t^cond，得到颜色图和置信图。只保留对应 3D 点至少在一张参考照片中可见、且投影深度与该照片预测深度一致的像素；其余像素在颜色图和置信图中都掩码。参考照片是迄今收到的所有照片（纯扩展时是初始照片）。
4. **联合预测与记忆替换**：D_theta 联合预测所有目标视角：V_hat_t = D_theta(S_t; Pi_t, F_t)。已有相机处的预测替换被选中的全景，新增相机处的预测扩展记忆：C_{t+1} = (C_t \ C_t^sel) ∪ V_hat_t。未选中的全景保持不变。
5. **重建与下一轮**：同一 R 把 C_{t+1} 及其相机转成 G_{t+1}。早期照片仍被 R 复用，但不再作为图像上下文送给 D_theta。更新复用两个模型，不需要逐场景优化，也不需要把完整照片历史提供给生成器。

**公式**

```text
C_t = {(P_{t,k}, pi_{t,k})}_{k=1}^{K_t}
```

**白话：**白话解释：第 t 轮的记忆是 K_t 张等距柱状全景 P 及其相机 pi 的集合。k 是全景索引。记忆不是点云，而是带位姿的图像集合。

**公式**

```text
V_hat_t = D_theta(S_t; Pi_t, F_t)
```

**白话：**白话解释：生成器 D_theta 以源图像–相机对 S_t 为条件，在目标相机 Pi_t 处、以渲染条件 F_t 为引导，联合预测目标视角图像 V_hat_t。目标相机是输入，不是预测。

**公式**

```text
C_{t+1} = (C_t \ C_t^sel) ∪ V_hat_t
```

**白话：**白话解释：新记忆等于旧记忆去掉被选中的条目，再并上本轮预测。已有相机处的预测替换旧全景，新增相机处的预测扩展记忆；未选中的全景原样保留。

> **贯穿例子：四张照片初始化两张全景，再用四张新照片修订**
>
> 假设场景是 HABI-12K 中的一个房间。第一轮用四张透视照片初始化两张全景：R 先估计照片的相机和深度，渲染出两张全景目标相机处的颜色与置信图；D_theta 以四张照片为外观条件、以渲染为空间引导，联合生成两张全景，形成 C_0。第二轮加入四张互补照片：R 把八张照片一起重建，得到 G_1^cond；只保留在至少一张照片中可见且深度一致的渲染像素，其余掩码。D_theta 以保留的两张全景和四张新照片为源图像，联合预测两张原全景的替换版本和两张新增全景。更新后，原两张全景的 WS-PSNR 从 14.29 提升到 18.53 dB（表 2 的 10 个场景平均），说明新观测修正了旧生成内容。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：在 ScanNet++ 的 50 个语义测试场景和 Replica 的 8 个扫描上评估稀疏照片场景生成，输入 3、6、9 张照片；在 HABI-12K 上评估全景记忆的紧凑性和修订；在 Replica、360Loc、Realsee3D 上单独评估重建模型。基线包括前馈重建、生成式视角合成和生成式修复三类。

*表 1 摘录：稀疏视角场景生成（ScanNet++，3/6/9 输入）*

| 方法 | 3 输入 PSNR | 6 输入 PSNR | 9 输入 PSNR | 3 输入 F-score | 6 输入 F-score | 9 输入 F-score |
| --- | --- | --- | --- | --- | --- | --- |
| DA3 | 12.78 | 15.30 | 16.89 | 15.1 | 22.2 | 27.0 |
| WorldMirror 2.0 | 11.16 | 14.13 | 16.24 | 31.1 | 48.5 | 62.0 |
| SEVA | 13.21 | 15.74 | 17.37 | 20.2 | 23.6 | 25.3 |
| AnyRecon | 12.69 | 15.16 | 16.58 | 15.9 | 21.4 | 22.8 |
| ArtiFixer | 12.75 | 15.66 | 17.58 | 20.4 | 27.8 | 32.7 |
| Difix3D | 10.67 | 14.22 | 17.02 | 29.9 | 45.7 | 57.6 |
| GenFusion360 | 15.64 | 18.13 | 19.17 | 49.7 | 66.5 | 71.9 |

*表 1 摘录：稀疏视角场景生成（Replica，3/6/9 输入）*

| 方法 | 3 输入 PSNR | 6 输入 PSNR | 9 输入 PSNR | 3 输入 F-score | 6 输入 F-score | 9 输入 F-score |
| --- | --- | --- | --- | --- | --- | --- |
| DA3 | 15.08 | 19.04 | 20.14 | 17.5 | 39.4 | 45.4 |
| WorldMirror 2.0 | 12.68 | 17.98 | 19.44 | 32.1 | 63.6 | 75.0 |
| SEVA | 12.46 | 17.26 | 18.54 | 16.0 | 21.8 | 24.5 |
| AnyRecon | 14.27 | 18.06 | 20.29 | 11.2 | 20.2 | 23.4 |
| ArtiFixer | 15.55 | 20.93 | 23.11 | 24.2 | 40.2 | 45.9 |
| Difix3D | 13.04 | 19.92 | 23.16 | 34.6 | 64.8 | 77.7 |
| GenFusion360 | 19.00 | 23.03 | 24.18 | 56.1 | 76.1 | 79.4 |

数字解读：在表 1 的六个设置中，GenFusion360 的 PSNR 全部最高；相对最强基线的 PSNR 增益在 ScanNet++ 上为 2.4、2.4、1.6 dB，在 Replica 上为 3.5、2.1、1.0 dB。几何 F-score 和 recall 在六个设置中全部最高；3 输入时 recall 比最强基线高 10.2 个百分点（ScanNet++）和 11.6 个百分点（Replica）。这些分数是在仅由生成全景及其给定相机重建的 Gaussian 场景上评估的，输入照片不参与最终重建，因此衡量的是完整生成–重建管线。

记忆紧凑性与修订：在 HABI-12K 上，六张全景达到 21.52 dB，与 32 张透视图像的 21.48 dB 相当，但只使用 37.5% 的输入 token；八张全景以一半 token 预算达到 21.95 dB。表 2 中，四张照片初始化两张全景、再用四张互补照片联合修订后，同一批 20 张原全景的 WS-PSNR 从 14.29 升到 18.53 dB，SSIM 从 0.5507 升到 0.6646，LPIPS 从 0.4693 降到 0.3101。重建模型单独评估时，在 2/4/8 张全景上取得最高 pose AUC 和 normal consistency，以及最低点云 accuracy/completeness 误差；两张全景新视角合成比 PanoSplatt3R 高约 2.5 dB WS-PSNR，估计位姿只降低 0.12 dB。

> **读数字前先看条件**
>
> 表 1 的输入相机位姿和 intrinsics 是提供的；稀疏视角生成还额外用视觉语言模型从输入照片自动生成场景描述作为扩散条件。表 2 的修订实验使用空文本条件和固定种子 0。几何分数在 CUT3R 式对齐后、5 cm 阈值下计算，且使用输入与目标视角的完整池。重建模型评估中，GT 设置提供输入位姿，RGB 设置从图像估计位姿。这些条件不满足时，数字不能直接外推。

> **证据：**[证据 S1] [证据 S2] [证据 S3] [证据 S4] 支持主结果中的 PSNR/F-score 领先、全景记忆 token 效率、修订前后指标变化，以及重建模型评估结论。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **渲染条件消融（w/o rendering condition）** ｜ 状态：已报告
  - 设置：在 HABI-12K 上，4–12 张透视输入、每场景两个全景目标，禁用掩码 RGB 渲染及其置信图，其余与完整模型相同。
  - 结果：PSNR 从 16.80 降到 14.22 dB，LPIPS 从 0.3515 升到 0.4805，FAED 从 1.9308 升到 2.7477。
  - 判断：渲染条件对全景生成质量贡献最大，去掉后外观和感知指标明显变差。
- **文本条件消融（w/o text condition）** ｜ 状态：已报告
  - 设置：同一设置下，用编码后的空字符串替代中间输入图像的文字描述。
  - 结果：PSNR 从 16.80 降到 16.67 dB，LPIPS 从 0.3515 升到 0.3541，FAED 从 1.9308 升到 2.0220。
  - 判断：文本条件影响较小，主要影响感知分布指标 FAED，对 PSNR 影响有限。
- **观测支持渲染条件的逐项消融** ｜ 状态：未报告
  - 设置：论文在 §3.2 描述了只保留照片可见且深度一致像素的掩码策略，但材料未给出单独去掉该掩码的对照实验。
  - 结果：材料未报告该消融的数值结果。
  - 判断：无法从现有材料判断该掩码策略的独立贡献；需要补充实验。
- **全局 Gaussian head 的消融** ｜ 状态：未报告
  - 设置：论文在 §3.4 描述了在融合点云上采样 3D anchor、跨视角聚合特征并解码 Gaussian 的 head，但材料未给出与逐像素 Gaussian 预测的对照消融。
  - 结果：材料未报告该组件的消融数值。
  - 判断：无法从现有材料判断全局 head 相对逐像素预测的独立增益。
- **混合投影训练/投影采样的消融** ｜ 状态：未报告
  - 设置：论文在 §3.3 说明训练覆盖透视–全景四种源/目标组合，但材料未给出去掉某些组合的对照实验。
  - 结果：材料未报告该消融。
  - 判断：无法判断各投影组合对最终性能的独立贡献。
- **逐场景优化组件的消融** ｜ 状态：不适用
  - 设置：本方法设计上不使用逐场景优化，因此不存在该组件的消融。
  - 结果：不适用。
  - 判断：该组件在本设定下不存在，谈不上消融。

分析：附录 H 的消融表明，渲染条件（掩码 RGB 渲染 + 对齐置信图）是全景生成的主要引导信号，去掉后 PSNR 下降 2.58 dB；文本条件的作用小得多，PSNR 只下降 0.13 dB，但 FAED 从 1.9308 升到 2.0220，说明文本主要影响生成分布的感知相似性。附录 G 的三轮更新分析显示，全全景 PSNR 每轮上升，三轮后提升 1.47 dB，20 个场景全部改善；但初始可见区域的 PSNR 在第一轮更新后达到 18.28 dB 的峰值，最终为 17.91 dB，仅比初始化高 0.11 dB。这说明新观测主要改善新覆盖区域，对已见区域的修正收益有限，甚至可能因联合重生成而略有波动。

**论文自述局限**

- 训练主要使用室内场景，因为带深度和位姿标注的室外全景稀缺。
- 尽管在重建和渲染上表现出一定的室外泛化，论文仍将扩展到无真值位姿的室外全景视频列为未来工作，计划使用渲染损失或其他自监督目标。
- 材料未明确列出其他自述局限；上述两条来自结论与附录 J 的 Limitations and future work。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 用少量带位姿全景组成的演化记忆，可以在不进行逐场景优化的前提下连接前馈重建与多视角扩散生成。
- 在 ScanNet++ 和 Replica 的 3/6/9 输入设置中，生成–重建管线的 PSNR 和几何 F-score/recall 均取得最高值。
- 六张全景以 37.5% 的输入 token 达到与 32 张透视图像相当的 PSNR，说明全景是紧凑的场景上下文。
- 新照片到来时，联合重生成已有全景和新增全景可以修正原有视角的生成内容（表 2 的 WS-PSNR/SSIM/LPIPS 改善）。
- 同一重建模型在 2/4/8 张全景上取得最高 pose AUC 和 normal consistency，以及最低点云 accuracy/completeness 误差。

**结论成立的条件**

- 场景是静态的，输入是透视照片或全景，且相机位姿在生成实验中是提供的；重建模型评估中位姿可给定或从图像估计。
- 稀疏视角生成实验额外使用视觉语言模型生成的场景描述作为扩散条件；表 2 修订实验使用空文本条件和固定种子。
- 几何分数在 CUT3R 式对齐后、5 cm 阈值下计算，并使用输入与目标视角的完整池。
- 训练数据以室内场景为主；室外泛化只有有限展示，未系统评估。
- 生成器在有限帧预算内联合生成少量全景；场景扩展依赖多轮更新，而非单次无限生成。

**仍不确定或未覆盖的部分**

- 观测支持渲染条件的掩码策略、全局 Gaussian head、混合投影训练组合均未报告单独消融，独立贡献不确定。
- 初始可见区域在三轮更新后仅比初始化高 0.11 dB，已见区域的修正收益有限；长期多轮更新的稳定性材料只覆盖三轮。
- 室外场景、无真值位姿的室外全景视频、动态场景均未系统评估。
- 与同组其他论文的比较需要其他篇的证据对照后再进行；本篇材料不足以做跨篇排名。

> **带走一句话**
>
> GenFusion360 的核心不是生成更多视角，而是把场景状态压缩成可联合重写的全景记忆：少量全景提供广覆盖和外观上下文，新观测或编辑可以反过来修正旧内容，但这一闭环目前主要在静态室内场景、有限轮次和给定位姿条件下得到验证。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 表 1 及正文 — “The generated scenes achieve the highest PSNR in all six settings and the highest SSIM in five.” 支持：主结果中 GenFusion360 在六个稀疏视角设置中 PSNR 全部最高。
- **[S2]** §4.3 图 5 正文 — “Six panoramas match the PSNR of 32 perspective images (21.52 vs. 21.48 dB) using only 37.5% of their input tokens” 支持：全景记忆作为紧凑场景上下文的 token 效率结论。
- **[S3]** §4.3 表 2 及正文 — “Updating improves WS-PSNR from 14.29 to 18.53 dB and SSIM from 0.5507 to 0.6646, while reducing LPIPS from 0.4693 to 0.3101” 支持：新观测联合修订后原有全景的指标改善。
- **[S4]** §4.4 表 3 及正文 — “For two-panorama view synthesis, we outperform PanoSplatt3R by about 2.5 dB WS-PSNR under both given and estimated poses” 支持：重建模型单独评估中的新视角合成优势。
- **[S5]** 附录 H 表 S4 及正文 — “Removing the rendering condition reduces PSNR by 2.58 dB and increases LPIPS from 0.3515 to 0.4805.” 支持：渲染条件消融中渲染条件对生成质量的主要贡献。
- **[S6]** 附录 H 表 S4 及正文 — “Removing text has a smaller effect, reducing PSNR by 0.13 dB and increasing RGB-FAED from 1.9308 to 2.0220.” 支持：文本条件消融中文本条件影响较小的结论。
- **[S7]** 附录 G 正文 — “Full-panorama PSNR increases at each update and improves by 1.47 dB after three updates.” 支持：三轮更新中全全景 PSNR 的持续改善。
- **[S8]** 附录 G 正文 — “PSNR in the initially visible region peaks at 18.28 dB after the first update and ends at 17.91 dB, 0.11 dB above initialization.” 支持：已见区域修正收益有限、甚至可能波动的分析。
- **[S9]** §5 Limitations and future work — “Training mainly uses indoor scenes because annotated outdoor panoramas are scarce.” 支持：论文自述的训练数据以室内为主的局限。
- **[S10]** §4.1 Implementation details — “For the sparse-view generation and memory-update experiments in Tables 1 and 2, we provide the input camera poses and intrinsics.” 支持：主结果实验条件中提供输入相机位姿和 intrinsics。
- **[S11]** §3.2 Observation-supported rendering conditions — “We retain a rendered pixel only if its corresponding 3D point is visible in at least one reference photograph and its projected depth agrees with the predicted depth in that photograph.” 支持：观测支持渲染条件的掩码规则。
- **[S12]** §3.2 Joint prediction and memory replacement — “Unselected panoramas remain unchanged.” 支持：记忆替换只影响被选中全景，其余保持不变。

**论文自述局限**

- 训练主要使用室内场景，因为带深度和位姿标注的室外全景稀缺。
- 论文计划未来扩展到无真值位姿的室外全景视频，使用渲染损失或其他自监督目标；当前未系统评估。
- 材料未明确列出其他自述局限；上述两条来自结论与附录 J 的 Limitations and future work。

**建议后续验证**

- 补充观测支持渲染条件掩码策略的单独消融，验证其对生成质量和几何一致性的独立贡献。
- 补充全局 Gaussian head 与逐像素 Gaussian 预测的对照消融，验证跨视角聚合的增益。
- 在室外场景和无真值位姿条件下评估记忆更新与重建，检验论文自述的泛化边界。
- 延长更新轮次并评估已见区域的长期稳定性，验证初始可见区域 PSNR 峰值后回落的现象是否普遍。
- 在更多场景和不同种子下重复表 2 的修订实验，检验修正收益的方差。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47188/fig-01.png)

*图 1：Figure 2 : Global Gaussian decoding. We decode a shared Gaussian scene from anchors sampled on the fused point cloud. Visible-view pooling initializes anchor queries, which aggregate multi-view features through cross-attention with world-coordinate RoPE and exchange information through local attention between neighboring anchors. Each refined query predicts four Gaussians. Points and anchors are subsampled for visualization. ｜ 出处：https://arxiv.org/html/2612.47188v1/figure2.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47188/fig-02.png)

*图 2：Figure 3 : Revising panoramic memory with observations and edits. Each scene shows two fixed panoramic viewpoints from initialization ( $t_{0}$ ) through three updates ( $t_{1}$ – $t_{3}$ ). The top two scenes receive four photographs per round, shown between the panoramas; shading marks their joint visibility using ground-truth geometry for visualization only. The bottom example illustrates user-guided scene editing: one edited perspective view guides joint updates of both panoramas. The three edited inputs appear below the initial image, ordered left to right. The leftmost column shows the initial reconstruction (top, unsupported regions in white) or input image (bottom). ｜ 出处：https://arxiv.org/html/2612.47188v1/memory_update_observation_edit_compressed.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47188/fig-03.png)

*图 3：Figure 4 : Scene coverage from sparse inputs on ScanNet++. From top to bottom, the three examples use 3, 6, and 9 input photographs, respectively. Our method reconstructs more complete room surfaces in the highlighted regions. Predicted point clouds are obtained from rendered depth and RGB at held-out viewpoints; the ground-truth reference uses mesh depth and reference RGB. Blue boxes mark enlarged regions; all methods share a viewpoint and ceiling cutaway per example. WM2 denotes WorldMirror 2.0. ｜ 出处：https://arxiv.org/html/2612.47188v1/sparse_recon.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47188/fig-04.png)

*图 4：Figure S2 : Reconstruction at equal patch-token budgets. Each row shows a target perspective image and the corresponding renderings from panoramic and perspective inputs at the indicated token budget. ｜ 出处：https://arxiv.org/html/2612.47188v1/projection_cases.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47188/fig-05.png)

*图 5：Figure S4 : Sparse-view scene generation examples for main-paper Table 1 . Rows are grouped by dataset (ScanNet++ [ 96 ] or Replica [ 62 ] ) and input-view count. Each row shows the same target perspective camera across all methods. Baselines are DA3 [ 42 ] , WorldMirror 2.0 (WM2) [ 69 ] , SEVA [ 108 ] , AnyRecon [ 13 ] , ArtiFixer [ 15 ] , and Difix3D [ 81 ] . ｜ 出处：https://arxiv.org/html/2612.47188v1/sparse_view_cases.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47188/fig-06.png)

*图 6：Figure S5 : Novel-view synthesis from two input panoramas on Replica [ 62 ] . Each row shows renderings at the same equirectangular target view. All methods use given input poses. Baselines are PanoSplatt3R [ 54 ] , PanSplat [ 101 ] , CylinderSplat [ 76 ] , and Splatter-360 [ 14 ] . ｜ 出处：https://arxiv.org/html/2612.47188v1/panoramic_nvs_cases.png*

---

## 论文 C｜WoRV-0: Native Robot Control with Memory and Reasoning from Simulated Demonstrations

> **本篇主线：**9B VLM 用仿真示范学会记忆、推理与自适应关键位姿控制，单检查点跨三域。

- 方向：VLM
- 任务：VLM · arXiv cs.RO
- 原文链接：https://arxiv.org/abs/2612.47164v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

前沿视觉语言模型（VLM）已经能通过原生文本接口控制机器人，甚至在需要记忆和推理的任务上也能工作。材料给出的关键观察是：在 RoboMME 上，GPT-6 Astra 零样本成功率达到 92.1%，而作者评估的三个开源机器人控制 VLM 只有 2.6–18.5%。这说明“会操作物体”并不自动等于“会记住过去、会从行动后果中推理”。

现实问题在于：同一场景在不同历史下可能需要不同动作。机器人数完成了几次放置，必须区分成功搬运和抓空；在 Mind2Act World 里，机器人要先试探四个无标签按钮如何移动滑块，滑块重置后目标出现，只有之前的实验记录能告诉它该按哪个按钮。这些任务物理上不复杂，却要求模型在长交互中保留证据、更新计划并决定何时重新观察。

这篇论文值得读的地方在于它把“记忆、推理、行动”放进一个紧凑的 9B 模型，并且用仿真示范的监督信号同时教这三件事，而不是只教动作。它报告在 401 H200 GPU 小时的监督机器人训练后，单个检查点在 RoboMME 达到 93.1%、在 Mind2Act World Clean 验证集得 33.8、在 LIBERO-PRO 达到 71.5%，并声称机器人训练 GPU 小时约为 PEAR 的 1/82、每 LIBERO-PRO 回合模型时间约为 1/84。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于“原生机器人控制”这条线：模型不接独立动作头，而是把任务指令、相机观测、夹爪状态和上一条命令的反馈组织成多轮对话，由语言解码器直接生成可执行的运动命令文本。与离散动作 token 的 VLA 不同，这里的动作是文本格式的夹爪位姿、时序和下一次观察截止时间。

*任务设定：输入、输出与成功标准*

| 维度 | 内容 |
| --- | --- |
| 输入 | 任务指令、固定相机标定、每轮新增的图像、夹爪位姿与开合度、上一条命令的反馈（如手指间距、到目标距离） |
| 输出 | 单条文本响应中的记忆更新、推理、计划，以及 Adaptive Keypose 命令：每臂的夹爪位姿序列、到达时间、下一次观察截止步数 |
| 执行 | 执行器把文本命令翻译成关节运动；可在等待结束、关键位姿耗尽或目标不可达时提前请求决策 |
| 成功标准 | RoboMME 按回合成功率；LIBERO/LIBERO-PRO 按成功率；Mind2Act World 按 0–100 部分得分，Mind 与 Act 各占 25%，组合 Mind2Act 占 50% |

训练与评估都在仿真中进行，覆盖 LIBERO、RoboMME 和 Mind2Act World 三个域。论文明确说评估的三个仿真域都在训练数据中出现过；LIBERO-PRO 测试的是物体布局和任务目标变化下的泛化，但机器人和控制接口保持不变。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在“操作能力”和“记忆推理能力”之间的错位。开源机器人控制 VLM 在 RoboMME 上零样本只有 2.6–18.5%，其中 PEAR 在 Reference 套件能到 46.0%，但在其余三个套件合计只有 9.3%；计数类任务三个模型都不超过 5%，而 GPT-6 Astra 零样本达到 87.5%。这说明场景或指令变化下的成功，并不能保证策略能跟踪自己的进度。

**既有路线及其局限**

- 开源机器人控制 VLM（PEAR、PEAR-Go、SPAR）：在 RoboMME 零样本成功率 2.6–18.5%，计数类任务不超过 5%，记忆与推理监督不足。
- 通用前沿 VLM（GPT-6 Astra）：零样本 RoboMME 92.1%，但材料显示其 Mind2Act World Clean 测试总分 31.8，且通过 API 每回合模型时间 223.0 秒，不是紧凑开源模型。
- VLA/WAM 记忆路线（LTM-π、PonderPounce、GPS-VLA、SimpleMemVLA）：在 RoboMME 上 57.7–79.8%，但材料指出它们多依赖额外记忆模块或独立控制器，且 Mind2Act 组合任务得分低。
- 仿真数据生成路线（MimicGen、Guava、Datum 等）：材料指出这些工作没有像本文数据引擎那样记录“证据何时出现、如何改变计划”的监督。

> **缺口一句话**
>
> 现有开源机器人控制模型缺少对“何时观察到什么、该记住什么、何时重新观察”的显式监督，导致操作能力无法自动转化为长程记忆与推理能力。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“监督信号”和“动作表示”这两个环节，而不是换更大的模型或加独立记忆模块。理由是：如果示范只记录成功轨迹，模型能学会怎么动，却学不到“第一次揭示失败的观察是什么、当时该记住什么”。因此数据引擎在每个决策点把专家当时可用的观察历史与记忆更新、推理、计划、Adaptive Keypose 命令配对，让模型在单条文本响应里同时输出这三类内容。

> **改动逻辑**
>
> 把“记忆和推理”变成可监督的文本输出，而不是隐式状态；把“何时再观察”变成动作格式的一部分，而不是固定每步调用一次模型。这样同一个解码器既能写记忆、做推理，又能规划多步运动并决定反馈时机。

> **借力点、代价与适用边界**
>
> 借力点是仿真专家可以查询模拟器位姿、关节状态和接触信息，从而生成标签；代价是标签必须设计成策略能从图像、标定和机器人反馈中推断的内容，且训练数据全部来自仿真。适用边界是三个训练域内的仿真评估；论文自述跨实体和实时物理环境尚未验证。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

WoRV-0 以 Qwen3.5-9B 为底座，先把机器人控制建模成多轮对话：任务指令和固定相机标定开启对话，每轮追加图像、夹爪位姿与开合度、上一条命令的反馈；模型在响应中写记忆、推理、计划，并用 Adaptive Keypose 文本格式给出运动命令。执行器把命令翻译成关节运动，并在等待结束、关键位姿耗尽或目标不可达时提前请求下一次决策。

*输入输出与关键组件*

| 组件 | 作用 |
| --- | --- |
| 多轮对话 | 把历史观测、动作和反馈保留在上下文中，模型可回看早期图像和自写记录 |
| 记忆与推理字段 | 记录可能影响后续决策的事实，解释当前情况，评估上一步结果并修订计划 |
| Adaptive Keypose | 单条响应给出每臂夹爪位姿序列、到达时间（@auto 或 @n）和下一次观察截止步数 next n |
| 执行器 | 连接 pass/stop/touch/free 关键位姿，处理 wait、track、sync，并在事件触发时提前请求决策 |
| 数据引擎 | 用行为树反应式专家在仿真中生成示范，记录每个决策点当时可用的证据、记忆更新、推理和命令 |

**从输入到输出的操作步骤**

1. **构建对话上下文**：系统提示放入任务指令和固定相机标定；每轮追加新图像、夹爪位姿与开合度、上一条命令的反馈（如手指间距、到目标距离）。
2. **生成记忆、推理与计划**：模型根据对话历史写出需要保留的事实、对当前情况的解释、对上一动作结果的评估，以及下一步子任务计划。
3. **输出 Adaptive Keypose 命令**：在 act 字段中给出每臂的关键位姿序列（绝对位姿、模式、到达时间、夹爪开合、等待、跟踪、同步），并用 next n 设定下一次观察截止步数。
4. **执行与反馈**：执行器按关键位姿连续运动；若等待结束、关键位姿耗尽或目标不可达，提前请求决策；否则在截止步数到达时把新观测追加到对话。
5. **训练数据生成**：行为树专家在仿真中逐步决策，数据引擎把当时可用的观察历史与专家的记忆更新、推理、计划和命令配对；检查示范时移除决策后的观察并重新生成标签，以排除对未来的依赖。

**公式**

```text
$d=R\begin{bmatrix}(x-c_{x})/f_{x}\\ (y-c_{y})/f_{y}\\ 1\end{bmatrix},\hskip 18.49988ptp=C+\frac{h-C_{z}}{d_{z}}\,d.$
```

**白话：**白话解释：$C$ 是相机光心在机器人基座坐标下的位置，$R$ 是相机到基座的旋转，$(f_x,f_y,c_x,c_y)$ 是相机内参；模型预测像素 $(x,y)$ 和目标高度 $h$ 后，先算相机射线方向 $d$，再求射线与高度 $h$ 平面的交点 $p$，这就是夹爪要到达的三维目标点，单位是厘米。

> **贯穿例子：RoboMME 中跟踪被盖子遮住的方块**
>
> 图 3 的训练示范里，相同盖子交换位置。专家在每次交换后把“藏有方块的盖子新位置”写入记忆条目。到 9 秒时，专家用这条记录选出正确盖子（think），并设定“抬起它”的目标（plan）；当前图像只用来引导抓取位置。手指闭合后，手指间距提供抓取是否成功的证据：若夹住，continue 让抬升继续；若滑脱，模型可命令重新接近。整个过程中，记忆条目在专家首次能观察或推断该事实时写入，而不是事后补写。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：先在约 30 个来源的 1.1B token 上训练 WoRV-0-Base，再在 LIBERO、RoboMME、Mind2Act World 的 26K 仿真示范上联合监督训练，并交错 8% 的具身推理 token。机器人训练共 401 H200 GPU 小时、5,698 次更新。评估覆盖 RoboMME 800 回合、LIBERO 2,000 回合、LIBERO-PRO 8,000 回合，以及 Mind2Act World 900 个 Clean 验证布局。

*主结果汇总（数字来自材料）*

| 基准 | WoRV-0 | 对照 | 条件 |
| --- | --- | --- | --- |
| RoboMME 总体 | 93.1% | GPT-6 Astra 零样本 92.1%；PEAR 18.5%；PEAR-Go 8.9%；SPAR-9B-CoSFT 2.6% | WoRV-0 用 10× 约 1,600 条示范；对照为零样本 |
| RoboMME 分套件 | Counting 97.0、Permanence 89.0、Reference 96.5、Imitation 90.0 | LTM-π 10× 总体 87.5，Reference 76.0，Imitation 95.0 | 同一 800 回合测试集 |
| Mind2Act World Clean 验证 | 总体 33.8；Mind 56.7、Act 43.0、M2A 17.7 | WAX 验证 16.8；GPT-6 Astra 测试 31.8 | WoRV-0 为验证集，GPT-6 Astra 为测试集，不可直接等同 |
| LIBERO 标准 | 89.8% | PEAR 73.4%；PEAR-Go 76.5% | 2,000 回合 |
| LIBERO-PRO | 71.5% | PEAR 62.1%；PEAR-Go 63.3%；GPT-6 Astra 73.1% | 8,000 回合，物体/位置/语言/任务扰动 |
| 训练成本 | 401 H200 GPU 小时 | PEAR 33K H100 小时（约 82×）；PEAR-Go 3K B200 小时 | 仅计联合监督训练，不含数据生成与评估 |
| 推理时间 | 每 LIBERO-PRO 回合 6.78 秒模型时间 | PEAR 568.1 秒（约 84×）；PEAR-Go 143.5 秒（约 21×） | 60 个计时回合，WoRV-0 单 H100，PEAR-Go 双 H100 |

数字解读：WoRV-0 在 RoboMME 上以 93.1% 略高于 GPT-6 Astra 的零样本 92.1%，但要注意 WoRV-0 用了约 10 倍于原始 1,600 条示范的训练数据，而 GPT-6 Astra 是零样本。与同样约 10× 数据的 LTM-π 相比，WoRV-0 总体 93.1% 对 87.5%，最大差距在 Reference（96.5% 对 76.0%），但 Imitation 上 LTM-π 更高（95.0% 对 90.0%）。在 LIBERO-PRO 上 WoRV-0 71.5% 领先 PEAR 9.4 点、PEAR-Go 8.2 点，但低于 GPT-6 Astra 的 73.1% 和并发工作 SPAR-9B 报告的 80.25%。

> **读数字前先看条件**
>
> Mind2Act World 的 33.8 是验证集分数，GPT-6 Astra 的 31.8 是测试集分数，材料明确说验证与测试分开报告，不能直接排名。LIBERO-PRO 的 GPT-6 Astra 73.1% 来自另一篇工作的评估设置；SPAR-9B 的 80.25% 是并发工作报告值。训练成本比较跨 H100、H200、B200 不同加速器，论文自己注明“These totals count GPU-hours across different accelerator types”。

> **证据：**[证据 S1] [证据 S2] [证据 S3] [证据 S4] 支持主结果中的 RoboMME 93.1%、LIBERO-PRO 71.5%、Mind2Act 33.8 以及成本对比数字。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **Adaptive Keypose 消融** ｜ 状态：材料缺失
  - 设置：作者贡献部分提到 Seonghu Jeon 对 Adaptive Keypose 做了消融研究，Woojin Cheong 对记忆、推理、规划与 Adaptive Keypose 的整合做了消融。
  - 结果：材料正文与附录未给出具体消融数字或表格。
  - 判断：材料只说明做过消融，无法判断各设计的具体贡献大小。
- **记忆与推理监督的消融** ｜ 状态：材料缺失
  - 设置：材料提到对记忆、推理、规划与 Adaptive Keypose 的整合做了消融，但未给出设置细节。
  - 结果：材料未报告具体结果。
  - 判断：无法从现有材料判断去掉记忆或推理监督后的性能变化。
- **WoRV-0-Base 具身推理预训练** ｜ 状态：已报告
  - 设置：Qwen3.5-9B 在 1.1B token 的具身推理数据上训练为 WoRV-0-Base，再联合训练机器人数据。
  - 结果：具身推理平均从 66.5% 升到 74.9%；机器人联合训练后 WoRV-0 为 70.7%。
  - 判断：具身推理预训练提升了空间推理基准，但联合机器人训练后该分数回落，说明存在能力权衡。
- **长上下文训练中的损失加权与批大小调整** ｜ 状态：已报告
  - 设置：固定序列数时 Mind2Act 占 44.8% 监督 token 但只获 17.3% 损失权重；改为目标 46K 监督 token 每更新。
  - 结果：各域损失权重与标签份额误差在 0.01 个百分点内；监督 token 每更新范围从 11.7K–145.3K 收窄到 43.6K–49.8K。
  - 判断：按监督 token 数调整批大小能纠正长序列域被低估的损失权重。
- **前缀缓存与多 token 预测的推理效率** ｜ 状态：已报告
  - 设置：60 个计时回合、856 次调用，使用 vLLM 前缀缓存和最多三个草稿 token。
  - 结果：前缀缓存命中 93.8% 输入 token；WoRV-0 每回合 6.78 秒模型时间，PEAR-Go 143.5 秒。
  - 判断：多轮对话结构配合前缀缓存显著降低输入处理开销。

分析段落：材料中能直接读到的分析结论有三类。第一，具身推理预训练有效但会被机器人联合训练部分抵消：WoRV-0-Base 74.9%，联合训练后 WoRV-0 70.7%，说明空间推理与机器人控制之间存在权衡。第二，长上下文训练中，Mind2Act 只占 5.7% 示范却占 66.7% 训练 token，固定序列数会让其损失权重被稀释到 17.3%；按监督 token 数调整批大小后恢复到 44.8% 份额。第三，推理效率主要来自多轮对话的前缀缓存和较少调用次数：WoRV-0 每回合 14.3 次调用、每次 0.48 秒，PEAR-Go 19.5 次、每次 7.35 秒。

**论文自述局限**

- 推理与执行结合时性能明显下降：Mind2Act World 上 Mind 56.7、Act 43.0，但组合 Mind2Act 只有 17.7；论文认为协调推理与执行仍是挑战。
- 评估范围限于三个仿真域，且都在训练数据中出现过；LIBERO-PRO 只测试布局和目标变化，机器人和控制接口固定。
- 向物理机器人迁移有额外挑战，尤其是需要精确时序的任务：仿真在模型生成响应时暂停，而物理环境在推理期间继续演化。
- 跨机器人实体泛化和实时约束下的推理-行动协调尚未评估。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 一个 9B VLM 通过仿真示范的监督学习，可以在单条文本响应中同时输出记忆更新、推理和 Adaptive Keypose 运动命令。
- 单个检查点在 RoboMME 达到 93.1%、LIBERO-PRO 达到 71.5%、Mind2Act World Clean 验证集得 33.8。
- 联合机器人训练用 401 H200 GPU 小时，约为 PEAR 报告机器人训练 GPU 小时的 1/82；每 LIBERO-PRO 回合模型时间约为 PEAR 的 1/84。
- 数据引擎通过记录专家“何时观察到什么、如何改变计划”来提供记忆与推理监督，并用移除未来观察的检查排除对未来的依赖。

**结论成立的条件**

- 评估在三个仿真域内进行，且这三个域都在训练数据中出现过。
- LIBERO-PRO 的泛化测试保持机器人和控制接口固定，只改变物体布局、位置、语言或任务目标。
- RoboMME 对比中 WoRV-0 使用约 10 倍于原始 1,600 条示范的训练数据，而 GPT-6 Astra 为零样本。
- 成本与时间对比跨不同加速器类型，且训练成本不含数据生成、评估和探索性运行。

**仍不确定或未覆盖的部分**

- Adaptive Keypose 和记忆/推理监督的具体消融数字在材料中缺失，无法判断各组件贡献大小。
- 推理与执行结合的任务（Mind2Act 组合套件）得分只有 17.7，论文自述这是未解决的挑战。
- 物理机器人上的实时推理、跨实体泛化尚未评估。
- 与同方向其他工作的系统比较需与其他篇的证据对照后再比较，本篇材料不足以给出统一排名。

> **带走一句话**
>
> WoRV-0 的启示是：教机器人“记住什么、何时再观察”可以和教它“怎么动”放在同一条监督信号里；但这条路线目前只在仿真域内成立，推理与执行的长程协调仍是缺口。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 1 段 — “On RoboMME, zero-shot success reaches 92.1% for GPT-6 Astra but only 2.6-18.5% for the three open-weight robot control VLMs we evaluate.” 支持：背景中前沿 VLM 与开源机器人控制 VLM 在 RoboMME 上的零样本差距。
- **[S2]** 摘要第 1 段 — “After just 401 H200 GPU-hours of supervised robot training on 26K simulated demonstrations, a single checkpoint achieves 93.1% success on RoboMME, scores 33.8 on the Mind2Act World Clean validation split and reaches 71.5% success on LIBERO-PRO.” 支持：主结果中的三个核心数字与训练成本。
- **[S3]** 摘要第 1 段 — “WoRV-0 uses about $1/82$ of the robot training GPU-hours and $1/84$ of the model time per LIBERO-PRO episode reported for PEAR.” 支持：效率对比数字。
- **[S4]** §5.3 表 3 — “WoRV-0 10 $\times$ 97.0 89.0 96.5 90.0 93.1” 支持：RoboMME 分套件结果与 10× 数据条件。
- **[S5]** §5.2 第 2 段 — “All three models score at most 5%, while GPT-6 Astra achieves 87.5% without training on RoboMME [19].” 支持：缺口分析中计数类任务的困难。
- **[S6]** §3.3 Adaptive Keypose 第 1 段 — “With Adaptive Keypose, a single response specifies a sequence of gripper poses for each arm and a shared deadline for the next observation (Figure 4).” 支持：方法中 Adaptive Keypose 的核心定义。
- **[S7]** §4.1 第 2 段 — “At each decision, we pair the observation history with the expert’s memory updates, inferences, plan and Adaptive Keypose commands.” 支持：数据引擎如何生成记忆与推理监督。
- **[S8]** §4.3 第 1 段 — “With thinking disabled, average accuracy on eight ER benchmarks rises from 66.5% to 74.9%.” 支持：具身推理预训练的效果。
- **[S9]** §4.4 第 1 段 — “In an offline simulation with a fixed number of sequences per update, Mind2Act contributes 44.8% of supervised tokens but receives only 17.3% of the loss weight.” 支持：长上下文训练中损失权重被稀释的分析。
- **[S10]** §5.5 第 2 段 — “Across all 8,000 LIBERO-PRO episodes, WoRV-0 generates 1.73K tokens per episode, versus 14.4K for PEAR-Go and 72K for PEAR [3].” 支持：推理效率中的 token 用量对比。
- **[S11]** Discussion and Limitations 第 2 段 — “On Mind2Act World, WoRV-0 scores 56.7 on Mind and 43.0 on Act, compared with only 17.7 on the combined Mind2Act suite.” 支持：论文自述的推理与执行结合局限。
- **[S12]** Discussion and Limitations 第 3 段 — “The evaluation of WoRV-0 spans three simulation domains, all of which are represented in the training data.” 支持：结论成立的条件：评估域都在训练数据中出现。
- **[S13]** §5.4 第 2 段 — “Across 8,000 LIBERO-PRO trials [54], WoRV-0 scores 71.5%, ahead of PEAR by 9.4 points and PEAR-Go by 8.2.” 支持：LIBERO-PRO 主结果与领先幅度。
- **[S14]** §5.5 第 1 段 — “Joint supervised training from WoRV-0-Base across all three domains takes 401 H200 GPU-hours.” 支持：训练成本数字。
- **[S15]** §5.5 第 3 段 — “Across 60 LIBERO-PRO episodes, WoRV-0 averages 6.78 seconds of model time per episode on one H100 ().” 支持：推理时间数字。
- **[S16]** §5.3 第 2 段 — “The largest difference is on Reference, where WoRV-0 scores 96.5% and LTM- $\pi$ scores 76.0%. On Imitation the ordering reverses (90.0% vs. 95.0%).” 支持：与 LTM-π 在 RoboMME 分套件上的对比。
- **[S17]** §5.4 第 1 段 — “The same checkpoint solves 89.8% of 2,000 standard LIBERO trials [28], compared with 73.4% for PEAR and 76.5% for PEAR-Go (Section 5.5).” 支持：LIBERO 标准基准结果。
- **[S18]** §5.4 第 2 段 — “GPT-6 Astra scores 73.1% [37]. Concurrent work SPAR-9B [50] reports 80.25% in fast mode.” 支持：LIBERO-PRO 上与其他模型的对比条件。
- **[S19]** §5.5 第 1 段 — “These totals count GPU-hours across different accelerator types (Section C.3).” 支持：成本对比的跨加速器条件。
- **[S20]** §5.3 第 1 段 — “With 16K RoboMME demonstrations in joint training, WoRV-0 solves 745 of 800 test episodes (93.1%).” 支持：RoboMME 93.1% 的具体回合数与数据条件。

**论文自述局限**

- 推理与执行结合时性能明显下降：Mind2Act World 上 Mind 56.7、Act 43.0，组合 Mind2Act 只有 17.7；论文认为协调推理与执行仍是挑战。
- 评估范围限于三个仿真域，且都在训练数据中出现过；LIBERO-PRO 只测试布局和目标变化，机器人和控制接口固定。
- 向物理机器人迁移有额外挑战，尤其是需要精确时序的任务：仿真在模型生成响应时暂停，而物理环境在推理期间继续演化。
- 跨机器人实体泛化和实时约束下的推理-行动协调尚未评估。

**建议后续验证**

- 在物理机器人上复现 LIBERO-PRO 和 Mind2Act World 的时序敏感任务，检验仿真暂停假设失效后的表现。
- 补充 Adaptive Keypose 与记忆/推理监督的完整消融数字，量化各组件贡献。
- 在训练域之外的新仿真任务上测试零样本迁移，检验数据引擎生成的经验能否泛化到未见任务。
- 跨机器人实体评估同一检查点的控制接口适配成本与成功率。
- 与同方向其他工作在同一评估协议、同一数据规模下对照后再比较排名。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47164/fig-01.png)

*图 1：Figure 2 : WoRV-0 in Mind2Act World. The model recalls symbol values to compute a keypad code (a), learns a control rule by probing buttons (b) and predicts where to place a macaron as the cake rotates (c). ｜ 出处：https://arxiv.org/html/2612.47164v1/rollouts.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47164/fig-02.png)

*图 2：Figure 3 : From memory to motion. In this RoboMME training example, the expert tracks the cover hiding a cube (a), uses its last recorded position to select a grasp (b) and checks the finger gap before continuing the lift (c). ｜ 出处：https://arxiv.org/html/2612.47164v1/episode.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47164/fig-03.png)

*图 3：Figure 5 : Training WoRV-0. Token shares for Base (a) and joint training (b). Both use embodied reasoning (ER) examples (c). ｜ 出处：https://arxiv.org/html/2612.47164v1/base.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47164/fig-04.png)

*图 4：Figure 6 : Batching and parallel execution. Panel (c) shows one of eight batches from the same length bucket. Each strip is a Mind2Act sequence, with ticks at response ends. Panel (b) shows G and (d) distributes A–H across four GPU groups. ｜ 出处：https://arxiv.org/html/2612.47164v1/length_grouping.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47164/fig-05.png)

*图 5：Figure 7 : LIBERO layouts. Initial views from four training demonstrations per task and layout source. ｜ 出处：https://arxiv.org/html/2612.47164v1/layout_examples.png*

---

## 综合判断

三篇工作都把“理解/记忆先验如何被下游环节忠实使用”作为核心问题，但所处环节不同：A 在统一多模态模型内部，把理解塔的物体级空间规划通过路由注意力与边界 RoPE 注入生成塔，不增加可训练参数；B 在生成式 3D 重建中，把全景图作为可被联合改写的图像空间记忆，让新观测与旧内容在同一轮重新生成；C 在机器人控制中，把专家在“当时可用证据”下的记忆、推理与决策记录为监督，并用 Adaptive Keypose 把多步运动与反馈请求打包进一次文本响应。三者都强调复用已有模型能力而非外挂新模块，但 A 的代价是依赖计划质量与底座容量，B 的代价是生成器联合帧预算与室内训练数据限制，C 的代价是仿真专家标签与仿真域覆盖范围。

从并列中能读出的判断是：当上游理解或记忆已经存在时，瓶颈往往不在“有没有信息”，而在“信息以什么形态、在什么时机被下游使用”。A 的消融显示仅把计划当提示增强不够（Plan as Prompt Enhancement 的 Mean 82.9 低于 Native Thinking 的 83.5），用注入机制执行计划才到 85.2；B 的更新实验显示新照片能把同一批 20 张原全景的 WS-PSNR 从 14.29 升到 18.53 dB，但初始可见区域 PSNR 仅比初始化高 0.11 dB，说明修订主要改善新观测覆盖区域；C 的消融显示联合机器人训练后视觉推理基准从 74.9% 降至 70.7%，说明多任务联合存在能力权衡。这些结果各自在特定底座、数据与评估协议下成立，不能跨论文直接比较或合并为统一结论。

### 按约束选择，而不是按名次选择

- 若目标是提升统一多模态模型的细粒度图像生成与空间编辑，且底座理解塔能输出可靠物体级框与描述，可优先考察 A 的 Plan-and-Execute 与两种注入机制；需注意其依赖 PreciseGen360K 类物体级标注数据，且极端复杂场景受底座容量限制。
- 若目标是生成可探索、可被新观测或编辑修订的 3D 场景，且场景为静态、以室内为主，可优先考察 B 的全景记忆与联合修订机制；需注意其生成器受联合帧预算限制，稀疏视角生成实验依赖输入相机位姿和内参以及场景描述文本。
- 若目标是让紧凑开源 VLM 在仿真中同时具备记忆、推理与机器人操作能力，且可接受仿真专家生成标签与三个仿真域覆盖，可优先考察 C 的数据引擎与 Adaptive Keypose；需注意其结论尚未在物理机器人、跨 embodiment 或训练域外场景验证。
- 若约束是“不增加可训练参数或外挂模块”，A 的两种注入机制明确满足；B 复用两个模型但不做逐场景优化，仍需训练覆盖四种透视–全景组合；C 复用 Qwen3.5-9B 解码器且无独立动作头，但依赖仿真专家标签。三者约束不同，应按具体部署条件选择，而非按名次。

### 仍待回答的问题

- A 的两种注入机制在 BAGEL 底座上各自的独立贡献如何？计划验证机制能否实际提升计划质量并减少错误传播？极端复杂场景的量化失败率是多少？
- B 的联合修订相对于“只生成新视角、不修订旧全景”的独立贡献有多大？观测支持渲染掩码和全局高斯头的独立贡献如何？超过三轮更新后初始可见区域的保持能力是否会持续饱和或退化？室外场景与用户编辑传播的定量表现如何？
- C 的 Adaptive Keypose 和记忆/推理标签的独立贡献幅度是多少？数据引擎“未来证据泄漏”检查的具体通过率如何？推理与执行结合（M2A 套件 17.7 分）的具体失败模式是什么？向物理机器人和跨 embodiment 迁移时实时性约束下的表现如何？
- 三篇工作都涉及“理解/记忆先验到下游执行的传递”，但分别处于图像生成、3D 场景生成与机器人控制三个不同任务域；是否存在可跨任务域复用的传递或更新机制设计原则，目前材料未提供跨域证据。

---

> 本文由「研究方向雷达」同方向串讲模式生成：每篇保留完整主线，比较只基于同一问题结构，不画无证据的继承箭头，不排统一榜。
