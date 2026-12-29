# CodePlot-CoT-R1: Reinforced Mathematical Visual Reasoning By Thinking with Code-Driven Images

> 单篇精读 · SINGLE

**核心主张：**用可执行绘图代码作为视觉思维，并以解耦GRPO训练VLM做数学视觉推理

- 作者：Chengqi Duan、Kaiyue Sun、Rongyao Fang、Ke Wang、Zhekai Chen、Ruichuan An、Yueman Feng、Hongsheng Li、Yi Ma、Manyuan Zhang、Xihui Liu
- 机构：未注明
- 发布时间：2026-12-29
- 来源：arXiv preprint · cs.CV
- 方向：VLM / LLM 基础
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.45386v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

数学解题经常需要“画出来”：几何题加辅助线、函数题画图像、多情形问题分别构造图形。人类解题时会自然地在纸上画草图，但当前视觉语言模型（VLM）的数学推理路径基本是纯文本的。论文指出，这种缺失会导致冗长、低效甚至错误的文本解法，尤其当题目本身是纯文本、却必须靠视觉构造才能解出时。

论文值得读的地方在于它同时处理了三个相互咬合的环节：数据（缺少真正需要视觉推理的数学数据集与基准）、表示（像素级图像生成难以满足几何精度）、优化（把推理文本和绘图代码混在一条轨迹里做强化学习时，统一监督会互相干扰）。它给出的答案分别是 Math-VR 数据集与基准、MatplotCode 图像到代码转换器、以及 Decoupled Group Relative Policy Optimization（D-GRPO）。

从结果看，论文报告在 Math-VR 上整体答案正确率从监督模型的 22.1% 提升到 CodePlot-CoT-R1 的 26.3%，纯文本子集上比基座模型高 25.8 个百分点，并在 MathVision-mini 与 GSM8K 上同时提升准确率、减少不必要的绘图。这些数字说明“代码驱动视觉思维”这条路线在 32B 规模上确实产生了可测的行为变化，而不只是换了一种输出格式。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 VLM 数学推理与“thinking with images”交叉的一条线，具体任务设定是：给定一道数学题（可能是纯文本，也可能附带几何图），模型在推理过程中按需生成可执行的 Python 绘图代码，外部解释器把代码渲染成图并回灌给模型，模型观察渲染结果后继续推导，最终输出答案。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 数学题 q（纯文本或带图），Math-VR 中 29% 纯文本、71% 多模态 |
| 中间输出 | 交错的自然语言推理与可执行 Python 绘图代码；代码被外部渲染为图像并回灌 |
| 最终输出 | 最终答案（开放式答案为主） |
| 成功标准 | Answer Correctness（AC，严格二值）与 Process Score（PS，按评分点加权的过程分） |
| 评测基准 | Math-VR 基准 2,500 道英文题（1,000 纯文本 + 1,500 多模态） |

与“理解给定图”的常规多模态数学任务不同，这里的成功标准要求模型主动生成并操纵多模态推理内容。论文强调，Math-VR 中无论输入是文本还是图像，解题都需要主动的视觉想象与构造；基准构建时还专门过滤掉了视觉推理需求边缘化的题目。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个位置。第一是数据与评测：MathVista、MathVerse、Math-Vision 等基准把图像当作静态输入来解析，推理过程仍是纯文本，模型只在开头抽取视觉特征，不在解题中途生成视觉思维。第二是表示：直接生成或编辑像素图像（Visual CoT、统一模型）在数学上精度不够，难以在严格几何规则下画辅助线。第三是优化：把推理文本和绘图代码混在一条轨迹里时，统一 GRPO 用同一个优势值和同一个 KL 系数监督所有 token，会把“代码写对了但后面算错”的绘图脚本一起惩罚。

**既有路线及其局限**

- 多模态数学数据与基准（G-LLaVA、Math-LLaVA、MAVIS、MathVista、MathVerse、Math-Vision、MV-Math）：主要关注理解给定图像，很少包含解题中的视觉推理（画辅助线、画函数图）。
- 直接生成图像的 Visual CoT / thinking with image（Zebra-CoT、Bagel 等）：输出不可控、几何精度不足，论文在 Bagel 上的对照显示直接像素生成只带来边际提升。
- agent + 代码工具（Visual Sketchpad、PAL 等）：能保证精确输出，但高度依赖零样本规划器；例如 Visual Sketchpad 只有在给定原图 matplotlib 代码时才能加辅助线，限制了适用场景。
- 统一 GRPO 及其变体（DAPO、熵/ token 差异化方法）：在纯文本数学轨迹上有效，但未区分推理 token 与绘图代码 token 的监督方式。

> **缺口一句话**
>
> 数学视觉推理缺的不是“能不能生成图”，而是“能否用可控、可验证的表示生成精确几何构造，并在训练时把推理探索与代码可靠性分开监督”。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“视觉思维的表示”这个环节，而不是去改图像生成模型或扩大模型规模。理由来自数学图的本质：数学图不需要照片级纹理，其核心信息是结构精度——长度、形状、角度、空间位置。像素空间是高维分布，直接生成难以满足严格几何约束；而可执行代码天然是结构化的、文本化的，能显式定义坐标与几何参数，并且与大语言模型的输出形式无缝衔接。

> **改动逻辑**
>
> 把“生成一张图”这个困难的图像生成问题，翻译成“生成一段可执行绘图代码”的结构化语言建模问题，从而借用模型已有的编码能力；再用外部解释器渲染代码、把图回灌给模型，形成“提出—可视化—验证”的闭环。

但只做监督微调会带来两个副作用：训练样本几乎都带图，模型会机械地在所有输入上画图，包括不需要画的小学算术题；静态模仿也限制了探索。因此论文在第二阶段引入 D-GRPO，把推理文本和绘图代码的梯度权重、KL 约束和奖励监督解耦：推理侧用答案正确性与过程分做奖励、给较弱的 KL 以鼓励探索；代码侧用 VLM 评判的图形质量做奖励、给更强的 KL 以保持代码可执行。

> **借力点、代价与适用边界**
>
> 借力点是模型自身的代码能力与外部 Python 解释器的确定性渲染；代价是推理时多了一次代码执行与图像回灌（论文报告每图本地渲染不到 1 秒，平均每题 1.18 张图、约 1,631 token），并且需要在线 VLM 奖励评判。适用边界是几何与函数图这类结构主导的数学图；论文自述 MatplotCode 在复杂图上仍可能失真，且代码直接指定坐标，可能不严格满足共线、等距等约束。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分两阶段：Stage I 用 MatplotCode 生成代码-图像对并做监督微调，得到 CodePlot-CoT；Stage II 用 D-GRPO 做强化学习，得到 CodePlot-CoT-R1。基座是 Qwen-2.5-VL-32B。整个流程的核心是“交错推理—写代码—渲染—观察—继续推理”的闭环。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| MatplotCode 训练 | ImgCode-8.6M 过滤后的几何图与函数图 | 可执行 Python 绘图脚本 |
| SFT（Stage I） | Math-VR 题目与带代码的推理轨迹 | CodePlot-CoT：能交错生成推理与绘图代码 |
| D-GRPO（Stage II） | RL 训练池 12,035 题（40% 纯文本 / 60% 多模态） | CodePlot-CoT-R1：学会何时画、如何推理 |

**从输入到输出的操作步骤**

1. **步骤 1：生成推理与绘图代码**：模型先输出自然语言推理；当需要视觉辅助时，输出一段可执行 Python 绘图代码（Matplotlib）。
2. **步骤 2：外部渲染并回灌**：外部解释器执行代码，渲染出数学图，图像作为观察插入上下文，模型基于渲染结果继续推导。渲染图不参与损失计算。
3. **步骤 3：监督微调**：先用 MatplotCode 做图像到代码训练（ViT 与 projector 对齐 1 epoch，再全参微调 2 epochs，学习率 2e-5，batch 512），再在 Math-VR 上微调 5,000 步（学习率 3e-5，batch 256）。
4. **步骤 4：D-GRPO 强化学习**：每题采样 G=8 条轨迹，推理与代码分别计算组归一化优势与奖励，按 token 比例重加权并施加不同 KL 系数，训练 1,000 步。

**公式**

```text
$\tilde{A}_{i,t}=\begin{cases}\min\!\left(w_{\max},\;\dfrac{w_{\mathrm{reas}}}{f_{i}^{\mathrm{reas}}}\right)\hat{A}_{i}^{\mathrm{reas}},&t\in\mathcal{T}_{i}^{\mathrm{reas}},\\[8.0pt]\min\!\left(w_{\max},\;\dfrac{1-w_{\mathrm{reas}}}{f_{i}^{\mathrm{code}}}\right)\hat{A}_{i}^{\mathrm{code}},&t\in\mathcal{T}_{i}^{\mathrm{code}},\end{cases}$
```

**白话：**白话解释：$f_i^{reas}$ 和 $f_i^{code}$ 是第 i 条轨迹中推理 token 与代码 token 各自占的比例；$w_{reas}$ 是希望分配给推理的目标权重预算（论文取 0.8），$w_{max}$ 是单 token 乘子上限（取 3.0）。如果代码 token 占比很大，就用 $w_{reas}/f_i^{reas}$ 把推理 token 的权重放大，反之亦然，从而避免长代码淹没推理的梯度。纯文本轨迹（$f_i^{code}=0$）直接用推理优势。

**公式**

```text
$R_{\mathrm{code}}(q,y_{i})=(1-\alpha_{\mathrm{fig}})\,R_{\mathrm{reas}}(q,y_{i})+\alpha_{\mathrm{fig}}\,\bar{r}_{\mathrm{fig}}(q,\mathcal{I}_{i}),$
```

**白话：**白话解释：代码组件的奖励由两部分组成：$R_{reas}$ 是数学结果奖励（答案正确性 $r_{ac}$ 与过程分 $r_{ps}$ 的加权，$\alpha_{ac}=0.8$），$\bar{r}_{fig}$ 是渲染图质量的平均分（由 VLM 按数学一致性、完整性、标签可读性三项二值标准打分）。$\alpha_{fig}=0.3$ 控制图形质量在代码奖励中的比重。这个奖励只路由给代码 token，不干扰推理 token。

> **贯穿例子：一道等腰三角形多情形题**
>
> 题目给出等腰三角形，需要分三种几何情形讨论。模型先输出文字推理，判断需要分别画出锐角与钝角两种构型；随后输出 Matplotlib 代码，外部渲染出两张图并回灌；模型观察渲染图，确认辅助线位置后继续推导，最后给出答案。在 SFT 模型上，它可能只画一张图或画得冗长；D-GRPO 训练后，模型先在文本里规划关键构造，再写更短的代码，并避免漏掉情形。论文图 8 左侧展示了这一行为差异。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：在 Math-VR 基准的 2,500 道英文题上评测，指标为 Process Score（PS）与 Answer Correctness（AC），评测时所有模型使用贪心解码。对比对象包括闭源模型（GPT-4o、GPT-4.1、GPT-o3、Gemini-2.5 系列、Claude-Sonnet-4 等）和开源模型（Qwen-2.5-VL 系列、InternVL-3.5-8B、Gemma3、Bagel 等）。

*Math-VR 主结果（节选自论文表 III，英文 2,500 题）*

| 模型 | Text PS | Text AC | Multimodal PS | Multimodal AC | Overall PS | Overall AC |
| --- | --- | --- | --- | --- | --- | --- |
| Qwen-2.5-VL-32B（基座） | 36.9 | 10.6 | 31.5 | 9.6 | 33.7 | 10.0 |
| CodePlot-CoT（SFT） | 53.8 | 31.6 | 42.4 | 15.8 | 47.0 | 22.1 |
| CodePlot-CoT-R1（D-GRPO） | 57.2 | 36.4 | 46.5 | 19.6 | 50.8 | 26.3 |
| GPT-4.1 | 56.5 | 26.6 | 52.2 | 25.6 | 53.9 | 26.0 |
| Gemini-2.5-Pro（thinking） | 77.9 | 58.7 | 82.8 | 68.7 | 80.8 | 64.7 |
| Qwen-2.5-VL-72B | 44.6 | 15.3 | 38.2 | 12.7 | 40.8 | 13.7 |

数字解读：CodePlot-CoT-R1 相对 32B 基座在整体 AC 上提升 16.3 个百分点（10.0→26.3），其中纯文本子集提升 25.8 个百分点（10.6→36.4），多模态子集提升 10.0 个百分点（9.6→19.6）。相对 SFT 模型，RL 阶段在整体 AC 上再提升 4.2 个百分点（22.1→26.3），PS 从 47.0 到 50.8。它超过了更大的 Qwen-2.5-VL-72B（整体 AC 13.7），并在整体 AC 上略高于 GPT-4.1（26.3 vs 26.0）。但与 Gemini-2.5-Pro 的 64.7 仍有明显差距，论文也承认即使最强基线也失败近三分之一题目。

> **读数字前先看条件**
>
> 这些数字是在 Math-VR 英文 2,500 题、贪心解码、GPT-4.1 自动评分管线下得到的；AC 是严格二值匹配，PS 依赖评分点权重。论文报告自动评分与人工的相关性为 AC 的 Cohen's κ=0.75、PS 的 Pearson r=0.72，说明评分本身有噪声。此外，CodePlot-CoT-R1 是 32B 模型，与闭源大模型的参数规模不可直接比较。

> **证据：**[证据 S1] [证据 S2] 支持主结果中“RL 相对 SFT 与基座均有提升”以及“整体 AC 26.3%”的结论。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **Uniform GRPO 基线** ｜ 状态：已报告
  - 设置：对 CodePlot-CoT 应用统一 GRPO（推理与代码共享优势与 KL）
  - 结果：PS 43.8、AC 18.9、渲染失败率 4.0%
  - 判断：统一监督导致代码执行失败率上升、准确率下降，说明解耦是必要的
- **去掉梯度重加权（保留解耦 KL）** ｜ 状态：已报告
  - 设置：移除 token 级优势重加权，保留分离的 KL 系数
  - 结果：PS 48.9、AC 24.1、渲染失败率 0.3%
  - 判断：梯度重加权主要贡献推理侧的准确率提升
- **去掉解耦 KL（改用统一 KL）** ｜ 状态：已报告
  - 设置：移除分离的 KL 系数，使用单一全局 KL
  - 结果：PS 49.4、AC 24.7、渲染失败率 1.2%
  - 判断：解耦 KL 主要作用是锚定代码、降低执行失败率（从 1.2% 降到 0.1%）
- **去掉图形质量奖励（α_fig=0）** ｜ 状态：已报告
  - 设置：代码奖励只保留数学结果，不加入 VLM 图形质量分
  - 结果：PS 48.5、AC 23.8、渲染失败率 0.2%
  - 判断：图形质量监督对下游推理有贡献
- **去掉方差下限（σ_min=0）** ｜ 状态：已报告
  - 设置：组归一化时不设标准差下限
  - 结果：PS 49.3、AC 24.8、渲染失败率 0.3%
  - 判断：方差下限稳定了全错多子题组的信用分配
- **完整 D-GRPO（CodePlot-CoT-R1）** ｜ 状态：已报告
  - 设置：全部组件启用
  - 结果：PS 50.8、AC 26.3、渲染失败率 0.1%
  - 判断：各组件互补，完整配置最优
- **代码驱动 vs 纯文本微调（表 IV）** ｜ 状态：已报告
  - 设置：同一基座去掉中间图像与代码，仅用文本推理微调
  - 结果：Text-Tune 整体 AC 18.8，CodePlot-CoT 22.1
  - 判断：代码驱动的视觉思维本身带来增益
- **代码驱动 vs 直接像素生成（表 V）** ｜ 状态：已报告
  - 设置：在 Bagel 上对比直接图像生成与代码生成范式
  - 结果：Bagel-Thinking-with-image 整体 AC 9.0，CodePlot-CoT-Bagel 10.9
  - 判断：程序化绘图在几何精度上优于直接图像合成
- **MatplotCode 转换器对比** ｜ 状态：已报告
  - 设置：1,000 张图，对比 FigCodifier-8B、GPT-o3、Gemini-2.5-Pro
  - 结果：MatplotCode 执行成功率 100%，重建保真度被选为最佳 554/1000
  - 判断：专用数学图像到代码转换器是必要的
- **推理效率分析** ｜ 状态：已报告
  - 设置：在 2,500 题上统计 token 与渲染开销
  - 结果：R1 平均 1.18 张图/题，总长约 1,631 token，低于基座纯文本的 3,847.3 token
  - 判断：代码驱动视觉推理在 token 开销上并不昂贵

分析：消融表 VI 显示，Uniform GRPO 是最差的配置（AC 18.9，渲染失败率 4.0%），说明在交错文本-代码轨迹上直接套用统一 GRPO 会同时损害代码可靠性与推理准确率。两个优化机制分工明确：梯度重加权主要影响推理准确率（去掉后 AC 从 26.3 降到 24.1），解耦 KL 主要影响代码执行可靠性（去掉后渲染失败率从 0.1% 升到 1.2%）。奖励侧，图形质量奖励与方差下限各自贡献约 1.5–2.5 个百分点的 AC。表 IV 与表 V 进一步说明，增益来自“代码表示”本身，而不是仅仅多了一种输出格式。

**论文自述局限**

- 受训练数据规模与模型容量限制，MatplotCode 在复杂图上可能无法准确复现。
- 模型在 Python 中直接指定点坐标，生成的图可能不严格满足共线、等距等几何约束（图 9 中中点 H 略微偏离线段 AD）。
- VLM 图形质量奖励能抑制严重绘图缺陷，但无法保证严格几何关系；论文建议未来引入符号几何求解器。
- 未来工作提到要提升复杂函数图的图像到代码保真度，并扩展到更广的科学与工程图领域。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 用可执行绘图代码作为视觉思维，比纯文本推理和直接像素生成更适合数学视觉推理。
- Math-VR 是首个大规模双语数学视觉推理数据集与基准（89,075 道唯一题，178,150 条双语实例）。
- 在交错推理-代码轨迹上，统一 GRPO 存在优化错配；D-GRPO 通过解耦梯度权重、KL 与奖励解决该问题。
- CodePlot-CoT-R1 在 Math-VR 整体 AC 达 26.3%，纯文本子集比基座高 25.8 个百分点，并在 MathVision-mini 与 GSM8K 上提升准确率、减少绘图。

**结论成立的条件**

- 结论基于 Math-VR 英文 2,500 题、贪心解码、GPT-4.1 自动评分管线；评分与人工相关性为 AC κ=0.75、PS r=0.72。
- 模型规模为 32B（Qwen-2.5-VL-32B），与闭源大模型的对比不是同规模对比。
- RL 训练池为 12,035 题，与评测集严格去重；奖励评判使用 Qwen-2.5-VL-32B 在线评判，其与人工在答案正确性上一致率 96.0%。
- 适用对象是结构主导的数学图（几何、函数图），Math-VR 中几何占 81%。

**仍不确定或未覆盖的部分**

- 代码直接指定坐标，无法保证严格几何约束（共线、等距），论文自述这是局限。
- MatplotCode 在复杂图上的保真度有限，未来需提升复杂函数图的转换质量。
- 与 Gemini-2.5-Pro 等最强闭源模型仍有较大差距（整体 AC 26.3 vs 64.7），论文未报告同规模闭源对比。
- 在线 VLM 奖励评判在图形质量上的三项一致率为 82.5%–99.5%，奖励噪声对训练的影响未做进一步消融。
- 材料未报告 D-GRPO 在更大模型规模或非数学图领域的效果。

> **带走一句话**
>
> 当数学推理需要“画出来”时，把视觉思维写成可执行代码、再用解耦的强化学习分别监督推理与代码，是一条比直接生成像素更可控的路线——但它目前解决的是结构精度，不是严格几何正确性。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 5 句 — “On Math-VR, overall answer accuracy rises from 22.1% for the supervised model to 26.3% for CodePlot-CoT-R1.” 支持：主结果中 RL 相对 SFT 的整体 AC 提升（22.1→26.3）
- **[S2]** 摘要第 6 句 — “On the text-only subset, CodePlot-CoT-R1 outperforms the base model by 25.8 percentage points.” 支持：纯文本子集上相对基座提升 25.8 个百分点
- **[S3]** §VI-F 表 VI 下方段落 — “Applying the Uniform GRPO baseline in Eq. (2) to CodePlot-CoT increases the render failure rate to $4.0\%$ and reduces AC to $18.9\%$ .” 支持：Uniform GRPO 基线导致渲染失败率上升、AC 下降
- **[S4]** §VI-F 表 VI 下方段落 — “Removing gradient reweighting while retaining decoupled KL keeps the render failure rate low at $0.3\%$ , but lowers AC from $26.3\%$ to $24.1\%$ and PS from $50.8$ to $48.9$ .” 支持：梯度重加权主要贡献推理准确率
- **[S5]** §VI-F 表 VI 下方段落 — “removing decoupled KL in favor of a single uniform KL weight preserves reasoning exploration to reach $24.7\%$ AC and $49.4$ PS, but fails to tightly anchor plotting code to the reference policy, causing execution failures to rise twelvefold from $0.1\%$ to $1.2\%$ .” 支持：解耦 KL 主要作用是降低代码执行失败率
- **[S6]** §VI-G 表 VII 下方段落 — “on GSM8K, the plotting rate drops from $76.3\%$ to $47.0\%$ , average output length shrinks by roughly $28\%$ , and accuracy rises by $9.7\%$ to $91.0\%$” 支持：D-GRPO 学会选择性绘图并提升 GSM8K 准确率
- **[S7]** §VI-H Limitations — “the model correctly identifies $EFGH$ as a rhombus but places midpoint $H$ slightly off segment $AD$ in the rendered plot.” 支持：论文自述局限：代码直接指定坐标可能不满足严格几何约束
- **[S8]** §VI-D 第 2 段 — “MatplotCode is selected as the best match in 554 out of 1,000 test cases, outperforming Gemini-2.5-Pro (207), FigCodifier-8B (190), and GPT-o3 (49) by a wide margin.” 支持：MatplotCode 图像到代码转换器的重建保真度优势
- **[S9]** §VI-E 第 1 段 — “CodePlot-CoT-R1 refines its output to an average of 1.18 figures per problem, reducing per-problem code tokens by 15% while expanding natural language reasoning by 19%, for a compact total length of roughly 1,631 tokens” 支持：推理效率分析：R1 减少绘图与代码 token、增加推理 token
- **[S10]** §VI-A 第 2 段 — “On mathematical verification, Qwen-2.5-VL-32B achieves $96.0\%$ agreement on Answer Correctness and $84.9\%$ point-wise agreement across all $1,027$ step-rubric milestones.” 支持：在线奖励评判的可靠性验证

**论文自述局限**

- 受训练数据规模与模型容量限制，MatplotCode 在复杂图上可能无法准确复现。
- 模型在 Python 中直接指定点坐标，生成的图可能不严格满足共线、等距等几何约束（图 9 中中点 H 略微偏离线段 AD）。
- VLM 图形质量奖励能抑制严重绘图缺陷，但无法保证严格几何关系；论文建议未来引入符号几何求解器。
- 未来工作提到要提升复杂函数图的图像到代码保真度，并扩展到更广的科学与工程图领域。

**建议后续验证**

- 在更大参数规模（如 72B 或以上）的 VLM 上复现 D-GRPO，检验解耦优化是否仍带来增益。
- 引入符号几何求解器或约束检查器，验证代码生成的图是否严格满足共线、等距等几何关系。
- 在非数学图领域（科学图表、工程图）测试代码驱动视觉思维的泛化性。
- 对在线 VLM 奖励评判的噪声做敏感性分析，例如替换评判模型或加入人工复核，检验训练稳定性。
- 在中文子集上单独报告 Math-VR 结果，验证双语设定的实际效果。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45386/fig-01.jpg)

*图 1：Fig. 2: Visualization of a multimodal question sample from the Math-VR dataset. ｜ 出处：https://arxiv.org/html/2612.45386v1/Appendix/images/question.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45386/fig-02.jpg)

*图 2：Fig. 3: Visualization of a text-only question sample from the Math-VR dataset. ｜ 出处：https://arxiv.org/html/2612.45386v1/Appendix/images/c3443a1ce5e04c70ab5a37e15128b458.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45386/fig-03.png)

*图 3：Fig. 4: Distribution of Knowledge Types in Math-VR Benchmark. Geometry constitutes the majority of problems (77%), with Algebra and Calculus comprising 13%. ｜ 出处：https://arxiv.org/html/2612.45386v1/benchmark_category.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45386/fig-04.png)

*图 4：Fig. 5: The Math-VR Automated Evaluation Pipeline. This diagram outlines our VLM-driven grading pipeline designed to benchmark multimodal mathematical reasoning capabilities. Model performance is evaluated through two metrics: Answer Correctness (AC), which serves as a strict binary judgment of the final answer, and Process Score (PS), which provides a fine-grained assessment on intermediate problem-solving steps. ｜ 出处：https://arxiv.org/html/2612.45386v1/benchmark.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45386/fig-05.png)

*图 5：Fig. 6: Overview of the CodePlot-CoT paradigm for mathematical visual reasoning. Our framework interleaves natural language reasoning with code-driven visual reasoning. Whenever a problem-solving step requires visual aid, the model outputs executable Python code. These codes are externally rendered into precise diagrams and immediately input back into the model. This closed-loop process enables the system to condition its subsequent logical steps on verifiable, self-generated visual aids, significantly improving the accuracy of the final answer. Notably, the paradigm supports multi-step reasoning with interleaved text and multi-image sequences. ｜ 出处：https://arxiv.org/html/2612.45386v1/main_figure.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45386/fig-06.png)

*图 6：Fig. 9: Limitation example of our model. The model selects the correct answer on this Math-VR problem but places $H$ slightly off segment $AD$ . ｜ 出处：https://arxiv.org/html/2612.45386v1/Appendix/images/limit.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
