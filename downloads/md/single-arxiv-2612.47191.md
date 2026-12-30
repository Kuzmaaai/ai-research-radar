# PreciseGen: Enabling Precise Image Generation and Editing in Unified Multimodal Models

> 单篇精读 · SINGLE

**核心主张：**用理解塔生成物体级计划，再以路由注意力与边界RoPE让生成塔精确执行。

- 作者：Yawen Luo、Nanxuan Zhao、Ziwen Chen、Difan Liu、Haitian Zheng、Krishna Kumar Singh、Yiran Xu、Tianfan Xue
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47191v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

统一多模态模型（UMM）把理解塔和生成塔放进同一个架构联合训练，本意是让理解能力反哺生成。但论文指出，现有 UMM 在细粒度生成与编辑上仍然吃力：多物体合成时位置和属性控制不准，编辑时难以精确移动或缩放物体。这类能力直接决定交互式生成系统是否可用——用户说“把照片放到右上角并缩小一半”，模型需要真的做到，而不是大致做到。

论文把瓶颈归因于“内部能力断连”：理解塔其实能准确给出目标尺寸和坐标，但生成塔无法把这种空间理解转化为精确合成。图 2 的对比很直观：同一指令下，理解塔能正确规划照片的大小和位置，直接生成却得到一张过大且位置错误的照片；即使把规划文本显式喂给生成塔，它仍然难以把“[1077, 384, 1393, 630]”这样的文本坐标映射到图像中的真实 2D 位置。

这篇论文值得读的地方在于：它不引入外部模型、不增加可训练参数，而是试图把 UMM 内部已有的理解先验“接”到生成过程里。如果这条路线成立，它给出的是一种参数无关的可控生成范式，而不是又一个外挂控制模块。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于“统一多模态模型中的可控图像生成与编辑”这条线，关键词是 visual grounding、image generation、alignment。它要解决的不是“能不能生成”，而是“能不能按物体级空间约束精确生成和编辑”。

*任务设定：输入、输出与成功标准*

| 维度 | 内容 |
| --- | --- |
| 输入（生成） | 文本指令（无源图），理解塔为场景中每个物体规划边界框与描述 |
| 输入（编辑） | 源图像 $I_{\textrm{src}}$ 与编辑指令 $C_{\textrm{instr}}$，理解塔只为被修改物体规划源/目标框与描述 |
| 输出 | 目标图像 $I_{\textrm{tgt}}$，物体落在计划框内、属性与描述绑定、未编辑区域保持不变 |
| 成功标准 | 生成：实例成功率、mIoU、区域属性一致性；编辑：目标框 IoU、物体一致性、语义一致性、整体质量 |

任务覆盖四类场景：多实例布局生成、组合推理生成（多实例/多属性/多关系/文字渲染）、细粒度空间与指代编辑（移动、缩放、增删）、以及通用指令编辑。论文在 COCO-MIG、LayoutSAM-Eval、T2I-CoReBench、SpatialEdit-Bench、RefEdit-Bench、ImgEdit-Bench 上评估，并在 SenseNova-U1 与 BAGEL 两个 UMM 底座上验证。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个层面。第一，传统布局到图像模型（GLIGEN、ReCo、MIGC、EliGen 等）依赖外挂控制模块，且大多不是统一多模态架构，无法利用 UMM 内部的理解先验。第二，已有的 UMM 空间控制方法（如 ConsistCompose）把布局坐标嵌入文本提示，但论文的实验显示，生成塔很难把文本坐标隐式映射到 2D 位置。第三，即使做了区域级注意力绑定（如 EliGen 的 token 级掩码），由于视觉 token 是下采样 patch，边界 token 同时包含框内和框外像素，token 级掩码无法区分落在同一 patch 内的不同框边界。

**前作/既有路线及其局限**

- 外挂控制模块路线（GLIGEN、ReCo、MIGC、EliGen、InstanceDiffusion 等）：需要额外控制模块，且不是统一多模态架构，难以借用 UMM 的理解塔先验。
- UMM 内文本坐标路线（ConsistCompose）：把布局坐标嵌入文本提示，但生成塔难以把文本坐标隐式映射到精确 2D 位置。
- 特殊 token 编码坐标路线（MetaPoint）：把连续坐标编码为特殊 token，但论文消融显示其在多物体属性绑定上仍不足。
- 区域注意力绑定路线（EliGen）：token 级掩码无法区分产生相同掩码的不同框边界，缺少亚 token 级边界信息。
- 数据侧缺口：现有数据集（Fine-T2I、ConceptEdit 等）缺少物体级边界框与描述标注，也缺少准确的空间编辑配对。

> **缺口一句话**
>
> UMM 的理解塔能规划空间，但缺少一条把物体级计划忠实传给生成塔的机制——文本坐标传不过去，token 级掩码又分不清框边界。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改“理解塔到生成塔的传递环节”，而不是改生成塔本身或加外挂模块？论文的观察是：理解塔已经具备 grounding 和 planning 能力，问题出在传递。直接生成失败，显式喂规划文本也失败，说明缺的不是“有没有计划”，而是“计划如何被执行”。因此论文选择 Plan-and-Execute：让理解塔输出显式的物体级计划（边界框+描述），再设计两种注入机制让生成塔执行。

> **改动逻辑**
>
> 把“隐式文本条件”换成“显式物体级计划 + 结构化注入”。粗粒度用 Region-Aware Routing Attention 把每个物体描述只路由到其框内视觉 token，实现 token 级定位并阻断跨物体属性泄漏；细粒度用 Boundary-Aligned RoPE 在边界 token 关注对应物体描述时，把其 RoPE 坐标从 patch 中心移到精确框边界，实现亚 token 级边界对齐。两者都不增加可训练参数或模块。

> **借力点、代价与适用边界**
>
> 借力点：复用 UMM 自身的理解塔做规划，不依赖外部模型；两种机制参数无关，保留底座原有能力。代价：依赖计划质量，计划错了最终合成会受影响；边界 token 的 RoPE 坐标需要按框动态偏移，实现上要做效率优化（论文用 FlexAttention 的 BlockMask 和局部 score 更新）。适用边界：需要底座是统一多模态架构且理解塔能输出可靠框与描述；极端复杂场景仍受底座容量限制。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

PreciseGen 建立在 SenseNova-U1 上，这是一个 Mixture-of-Transformers 架构的原生统一多模态模型，直接把图像映射为视觉 token、文本用原生 tokenizer，两种模态投影到共享 $d$ 维空间组成联合序列。方法分两阶段：规划阶段由理解塔输出物体级计划；执行阶段由生成塔在两种注入机制下合成目标图像。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 规划（编辑） | 源图 $I_{\textrm{src}}$ + 指令 $C_{\textrm{instr}}$ | 计划 $\mathcal{P}=\{(C_{\textrm{src}}^i,C_{\textrm{tgt}}^i,B_{\textrm{src}}^i,B_{\textrm{tgt}}^i)\}_{i=1}^N$ |
| 规划（生成） | 文本指令 | 计划 $\mathcal{P}=\{(C_{\textrm{tgt}}^i,B_{\textrm{tgt}}^i)\}_{i=1}^N$ |
| 执行 | 计划 $\mathcal{P}$ + 初始输入 | 目标图像 $I_{\textrm{tgt}}$ |

**操作步骤**

1. **步骤 1：理解塔生成物体级计划**：给定编辑指令和源图，理解塔为每个待修改物体输出源/目标描述与源/目标边界框；纯生成任务则为场景中每个物体输出目标描述与框。
2. **步骤 2：Region-Aware Routing Attention 做 token 级定位**：在联合注意力中，全局指令对所有视觉 token 可见；每个物体描述只对其计划框内的视觉 token 可见，其余被掩码。这既把描述锚定到目标区域，又阻断无关描述造成的跨物体属性混合。
3. **步骤 3：Boundary-Aligned RoPE 做亚 token 边界对齐**：对与框边界相交的边界视觉 token，在它关注对应物体描述时，把 RoPE 坐标从 patch 中心 $p_u$ 动态偏移到精确框边界 $\tilde{p}_u$；与其他视觉或全局文本 token 交互时仍用 $p_u$。
4. **步骤 4：生成塔合成目标图像**：注意力 logits 经路由掩码 $M_{u,v}$ 过滤后 softmax 聚合 value，生成塔在计划引导下输出目标图像。

**公式**

```text
$M_{u,v}=\begin{cases}1,&\text{if }v\in C_{\mathrm{instr}},\\ 1,&\text{if }v\in C_{a}^{i}\text{ and }u\in\mathcal{V}_{a}^{i},\\ 0,&\text{otherwise}.\end{cases}$
```

**白话：**白话解释：视觉 token $u$ 与文本 token $v$ 之间是否允许注意。全局指令 $C_{\mathrm{instr}}$ 对所有视觉 token 开放；第 $i$ 个物体描述 $C_a^i$ 只对落在其框 $B_a^i$ 内的视觉 token 集合 $\mathcal{V}_a^i$ 开放；其余一律屏蔽。

**公式**

```text
$S_{u,v}=\begin{cases}\dfrac{\tilde{q}_{u}^{\top}k_{v}}{\sqrt{d}},&\text{if }u\in\partial\mathcal{V}_{a}^{i}\text{ and }v\in C_{a}^{i},\\[6.0pt] \dfrac{q_{u}^{\top}k_{v}}{\sqrt{d}},&\text{otherwise},\end{cases}$
```

**白话：**白话解释：边界视觉 token $u$ 关注其对应物体描述 $C_a^i$ 时，用偏移后的查询 $\tilde{q}_u=R(\tilde{p}_u)\bar{q}_u$ 计算注意力分数；其他情况用默认坐标的 $q_u=R(p_u)\bar{q}_u$。$R(\cdot)$ 是旋转位置编码，$k_v$ 是文本 token 的 key，$d$ 是头维度。

> **贯穿例子：把照片缩小并移到右上角**
>
> 输入：一张桌面场景图 + 指令“把照片缩小一半并移到右上角”。步骤 1：理解塔输出计划，照片的源框 $B_{\textrm{src}}$ 在左下、目标框 $B_{\textrm{tgt}}$ 在右上，源描述“一张大照片”、目标描述“一张小照片”。步骤 2：目标描述只对 $B_{\textrm{tgt}}$ 内的视觉 token 可见，桌面其他物体的描述看不到它，避免把“小照片”属性泄漏到别处。步骤 3：$B_{\textrm{tgt}}$ 边界上的 token 同时含照片像素和桌面像素，当它们关注“一张小照片”时，RoPE 坐标从 patch 中心偏移到框边界，让生成塔知道精确边缘在哪。步骤 4：生成塔输出照片恰好落在右上目标框内、尺寸减半、周围文字和杯子不变。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：基于 SenseNova-U1，在 PreciseGen360K 上训练 3,000 步，32 张 NVIDIA A100，只优化 MoT 生成分支和 flow-matching 模块，AdamW 学习率 $1\times 10^{-5}$。训练迭代分配为 45% 多实例 grounded 生成、45% 图像编辑、10% 标准文生图以保留通用生成能力。

*主结果摘录（数字均来自论文表 1、表 2、表 3、表 4）*

| 基准 | 指标 | PreciseGen | 对比/底座 |
| --- | --- | --- | --- |
| COCO-MIG | Success Rate (%) | 53.12 | MetaPoint† 38.12；ConsistCompose 35.25 |
| COCO-MIG | mIoU Avg. | 82.48 | MetaPoint† 69.82；ConsistCompose 69.84 |
| T2I-CoReBench | Mean | 85.2 | SenseNova-U1-8B 82.8；BAGEL+Ours 51.7（BAGEL 39.6） |
| SpatialEdit-Bench | IoU | 0.826 | SenseNova-U1-8B 0.176（+0.650）；SpatialEdit-16B 0.804 |
| RefEdit-Bench Hard | O | 7.52 | SenseNova-U1-8B 5.93（+1.59） |
| ImgEdit-Bench | Avg. | 4.16 | SenseNova-U1-8B 3.92（+0.24）；UGE 4.31 vs 3.79 |

数字解读：在 COCO-MIG 上，PreciseGen 的 Success Rate 53.12% 明显高于第二梯队（MetaPoint† 38.12、ConsistCompose 35.25），mIoU 82.48 也领先，说明物体级计划加两种注入确实提升了布局与属性控制。在 T2I-CoReBench 上，相对底座 SenseNova-U1-8B 的 Mean 从 82.8 提到 85.2，其中 Multi-Relation 从 69.9 到 75.2、Text Rendering 从 89.5 到 92.3，增益集中在关系与文字渲染这类需要精确空间绑定的维度。编辑侧，SpatialEdit-Bench 的 IoU 从 0.176 提到 0.826，超过 16B 专用模型 SpatialEdit-16B 的 0.804；RefEdit-Bench Hard 的 Overall 从 5.93 到 7.52。ImgEdit-Bench 上平均分从 3.92 到 4.16，UGE 子集从 3.79 到 4.31，说明精确空间控制没有牺牲通用编辑能力。

> **读数字前先看条件**
>
> 这些数字是在特定底座（SenseNova-U1，以及 BAGEL 的适配版）、特定训练数据（PreciseGen360K，3,000 步）和特定基准上得到的。MetaPoint† 是作者在相同底座和数据上的复现，不是原论文数字；BAGEL+Ours 是适配版，其 RoPE 实现与 SenseNova-U1 不同（补充材料 §9）。跨基准比较时要注意指标定义不同（如 SpatialEdit-Bench 的 IoU 与 COCO-MIG 的 mIoU 不是一回事）。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持 COCO-MIG 上 Success Rate 与 mIoU 领先；S2 支持 T2I-CoReBench 上相对底座的增益；S3 支持 SpatialEdit-Bench 上 IoU 从 0.176 到 0.826 的提升。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **推理与规划策略（表 5）** ｜ 状态：已报告
  - 设置：T2I-CoReBench 上比较 No Thinking、Native Thinking、Plan as Prompt Enhancement、Object-Level Plan、External Thinking
  - 结果：Mean 分别为 82.8、83.5、82.9、85.2、86.3
  - 判断：显式推理有益，但仅把计划当提示增强不够；用两种注入机制执行计划才把 Mean 从 82.9 提到 85.2；更强外部规划器可到 86.3，说明框架随上游规划质量扩展
- **计划注入机制（表 6）** ｜ 状态：已报告
  - 设置：COCO-MIG 与 SpatialEdit-Bench 上比较 Only Text、Special Text Tokens、Text+Attn. Weight、Text+Region-Aware Attn.、再加 Special Text Tokens、再加 Boundary RoPE
  - 结果：COCO-MIG mIoU 从 62.50 到 74.99 再到 82.48；BBox MAE 从 125.46 px 降到 28.71 px 再到 6.69 px；SpatialEdit-Bench IoU 从 0.182 到 0.713 再到 0.826
  - 判断：Region-Aware Routing Attention 带来 token 级定位的大幅提升；Boundary-Aligned RoPE 进一步把边界误差从 28.71 px 降到 6.69 px，验证亚 token 边界对齐的必要性
- **通用 T2I 数据（表 7）** ｜ 状态：已报告
  - 设置：COCO-MIG 上比较 w/o General T2I 与 Full
  - 结果：Success Rate 53.00 vs 53.12，Local CLIP 21.89 vs 22.66，mIoU 82.53 vs 82.48
  - 判断：混入通用 T2I 数据在保持定位性能的同时提升生成质量与文本一致性
- **GPT 合成空间编辑数据（表 8）** ｜ 状态：已报告
  - 设置：SpatialEdit-Bench 上比较 w/o GPT Spatial Edit 与 Full
  - 结果：IoU 0.809 vs 0.826，MS 0.675 vs 0.693
  - 判断：加入 GPT 合成的空间编辑配对在所有指标上带来一致增益
- **底座容量与失败案例分析（图 15）** ｜ 状态：已报告
  - 设置：极端复杂场景下与 SenseNova-U1、GPT-Image-2.5 定性对比
  - 结果：论文报告仍有残留痕迹、细节软化、小数字扭曲等局部伪影
  - 判断：这些是底座重建瓶颈，方法本身无法完全克服；论文将其列为局限
- **两种注入机制在 BAGEL 底座上的独立消融** ｜ 状态：材料缺失
  - 设置：材料只报告了 BAGEL+Ours 的整体结果（表 2、表 3），未给出 BAGEL 上逐机制的消融表
  - 结果：材料未提供
  - 判断：无法判断两种机制在 BAGEL 上各自的贡献

分析：表 6 是最能说明设计逻辑的消融。Only Text 的 mIoU 只有 62.50，说明文本坐标确实传不过去；Special Text Tokens 把 mIoU 提到 69.82，但 BBox MAE 仍有 113.32 px；Text+Attn. Weight 把 BBox MAE 降到 69.81 px 但 mIoU 反而降到 59.95，说明单纯加权注意力不能解决属性绑定；Region-Aware Routing Attention 把 mIoU 提到 74.99、BBox MAE 降到 28.71 px，是 token 级定位的关键；再加 Special Text Tokens 只把 BBox MAE 从 28.71 微降到 27.94 px，说明 token 级掩码已到量化极限；Boundary-Aligned RoPE 把 BBox MAE 降到 6.69 px、mIoU 提到 82.48，证明亚 token 边界信息是必要的。表 5 则说明“计划怎么用”比“有没有计划”更重要：Plan as Prompt Enhancement 的 Mean 82.9 甚至低于 Native Thinking 的 83.5，而用注入机制执行计划后到 85.2。

**论文自述局限**

- 在极端复杂场景下可能出现伪影，源于底座模型容量限制，方法本身无法完全克服（见补充材料失败案例）。
- 依赖计划质量，计划不准确会影响最终合成；论文建议扩展到更强底座并加入计划验证作为未来方向。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- UMM 的细粒度生成与编辑瓶颈在于理解塔到生成塔的能力断连，而非理解塔本身缺乏空间规划能力。
- Plan-and-Execute 框架配合 Region-Aware Routing Attention 与 Boundary-Aligned RoPE，可在不增加可训练参数或模块的情况下提升细粒度控制。
- 在 SenseNova-U1 底座上，COCO-MIG Success Rate 53.12%、mIoU 82.48；SpatialEdit-Bench IoU 从 0.176 提到 0.826；T2I-CoReBench Mean 从 82.8 提到 85.2。
- 方法可适配到 BAGEL 底座并带来一致提升（BAGEL+Ours 在 T2I-CoReBench Mean 51.7 vs BAGEL 39.6）。
- PreciseGen360K 提供 360K 样本的物体级框与描述标注，覆盖生成与编辑。

**结论成立的条件**

- 底座是统一多模态架构，理解塔能输出可靠的物体级框与描述。
- 训练数据包含物体级标注与空间编辑配对（PreciseGen360K），且按 45%/45%/10% 混合通用 T2I 数据。
- 评估在论文所用基准与指标下进行；跨基准比较需注意指标定义差异。
- BAGEL 适配版需要额外加入 2D 空间 RoPE，其实现与 SenseNova-U1 不同。

**仍不确定或未覆盖的部分**

- 两种注入机制在 BAGEL 底座上的独立消融未在材料中报告。
- 计划验证机制只是论文提出的未来方向，材料未给出实现或实验。
- 极端复杂场景的失败案例只做了定性展示，未给出量化失败率。
- 训练步数、数据配比等超参的敏感性分析在材料中未报告。

> **带走一句话**
>
> PreciseGen 的启示是：当理解塔已经会规划时，可控生成的关键不是加模块，而是设计一条让生成塔忠实执行物体级计划的注入通道——粗到 token 级路由，细到亚 token 边界对齐。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.2.1 表 1 — “PreciseGen achieves the highest scores across major metrics on COCO-MIG [56], outperforming the second-best method in Success Rate and average mIoU” 支持：COCO-MIG 上 Success Rate 与 mIoU 领先
- **[S2]** §5.2.1 表 2 — “Ours | 88.4 | 84.7 | 75.2 | 92.3 | 85.2” 支持：T2I-CoReBench 上 PreciseGen 的 Mean 为 85.2
- **[S3]** §1 Introduction 第 5 段 — “our approach boosts the base model’s IoU on SpatialEdit-Bench [44] from 0.176 to 0.826 (+0.650) in positional manipulation” 支持：SpatialEdit-Bench 上 IoU 从 0.176 提到 0.826
- **[S4]** §3.3 Region-Aware Routing Attention — “Region-Aware Routing Attention routes each object caption solely to the visual tokens within its planned box while masking out others during joint attention, enforcing token-level localization.” 支持：Region-Aware Routing Attention 的机制描述
- **[S5]** §3.3 Boundary-Aligned RoPE — “we dynamically shift this visual token’s coordinate from $p_{u}$ to the exact box boundary $\tilde{p}_{u}$” 支持：Boundary-Aligned RoPE 的坐标偏移机制
- **[S6]** §5.3 表 6 — “Text | + Region-Aware Attn.
| + Boundary RoPE (Ours)
| 53.12 | 87.91 | 82.48 | 6.69 | 0.826 | 0.647 | 0.693” 支持：完整方法在 COCO-MIG 与 SpatialEdit-Bench 上的消融结果
- **[S7]** §5.3 表 5 — “integrating the plan via our coarse-to-fine injection mechanisms (Row 4) effectively guides spatial execution, boosting the mean score from 82.9 to 85.2” 支持：计划注入机制相对仅提示增强的增益
- **[S8]** §6 Conclusion Limitations and Future Work — “it may exhibit artifacts in extremely complex scenarios (see Supp.) due to the base model’s capacity limits, which our method alone cannot fully overcome.” 支持：论文自述局限之一：极端复杂场景受底座容量限制
- **[S9]** §6 Conclusion Limitations and Future Work — “it relies on plan quality, as inaccuracies in the plan may affect the final synthesis.” 支持：论文自述局限之二：依赖计划质量
- **[S10]** §5.1 Implementation Details — “PreciseGen is trained on PreciseGen360K (Sec. 4) for 3,000 steps across 32 NVIDIA A100 GPUs.” 支持：训练设置：3,000 步、32 张 A100
- **[S11]** §5.2.2 表 4 — “PreciseGen (Ours) | 4.41 | 4.21 | 4.72 | 4.12 | 4.33 | 4.46 | 4.12 | 3.65 | 3.41 | 4.16 | 4.31” 支持：ImgEdit-Bench 上平均分 4.16、UGE 4.31
- **[S12]** §5.2.1 表 2 — “BAGEL + Ours | 67.1 | 72.4 | 55.9 | 11.4 | 51.7” 支持：方法可适配到 BAGEL 底座并带来提升

**论文自述局限**

- 在极端复杂场景下可能出现伪影，源于底座模型容量限制，方法本身无法完全克服（论文 §6 与补充材料失败案例）。
- 依赖计划质量，计划不准确会影响最终合成；论文建议扩展到更强底座并加入计划验证作为未来方向。

**建议后续验证**

- 在 BAGEL 底座上分别消融 Region-Aware Routing Attention 与 Boundary-Aligned RoPE，确认两种机制在非 SenseNova-U1 架构上的独立贡献。
- 对计划质量做扰动实验（如注入错误框或错误描述），量化计划误差对最终合成的影响，验证论文“依赖计划质量”的局限。
- 在更多统一多模态底座（如 Janus-Pro、HunyuanImage）上复现，检验参数无关注入机制的跨架构泛化性。
- 对极端复杂场景的失败案例做量化统计（失败率、伪影类型分布），补充论文仅定性展示的失败分析。
- 验证论文提出的计划验证机制（plan verification）是否能缓解计划错误导致的合成失败。


## 论文图表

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

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
