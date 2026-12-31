# Infographics as a Visual Language: Learning through Context and Reconstruction

> 单篇精读 · SINGLE

**核心主张：**把信息图学习写成元素级上下文重建：遮住数字或图形，让模型从周围证据补回来。

- 作者：Jinrui Yang、Xueqing Deng、Yuanze Lin、Zhuohao Li、Steve Yves、Cihang Xie、Yuyin Zhou、Yu Tian
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.CV
- 方向：VLM / LLM 基础
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48212v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

信息图不是“图+文字”的简单叠加，而是一套视觉语言：一根柱子表达相对刻度的数量，标签命名这个数量，图标把它连到类别或主题。理解一个元素要读它的上下文，生成一个元素要保住让它有意义的关系。论文的出发点正是：多模态模型在图表理解和图像生成上都有进展，但它们是否真的捕捉到了这些关系，仍不清楚。

为什么值得读：论文把“关系”变成可训练、可评测的对象。它不新增问答对，而是把已有信息图里的元素遮住，让模型从剩余上下文重建——数字标签遮住就预测文本，同一批数字遮住就生成图像，图形元素遮住就补回图形。这样一张图能产出多个重建样本，监督信号直接落在“元素依赖上下文”这件事上。

材料给出的现实动机很具体：Mukherjee et al. (2026) 报告 ChartQA 测试集中 81% 的人工标注问题仅凭文本注释就能回答；InfoChartQA 显示信息图特有的呈现方式挑战当前 VLM；生成侧，产出看起来合理的图表并不保证数值正确或保住周围信息。这些观察共同指向一个缺口：现有监督没有强制模型连接数值、视觉编码和语义上下文。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 VLM 与统一理解-生成模型的基础预训练方向，具体任务是“信息图视觉语言学习”：用元素级掩码重建作为预训练目标，同时覆盖数值推理（文本输出）和图像重建（图像输出），并检验这种预训练能否迁移到下游图表问答。

*任务设定：输入、输出与成功标准*

| 任务 | 输入 | 输出 | 成功标准 |
| --- | --- | --- | --- |
| Numerical Reasoning | 掩码信息图（红色实心框标出目标位置）+ 任务指令 | 按阅读顺序排列的数值文本 | 预测数值与真值的数值接近度（Micro）及全对准确率 |
| Numerical Rendering | 掩码信息图（灰色框）+ 可选标题；诊断条件额外给正确数值 | 补全后的整张图像 | 目标框裁剪读数正确性 + 框外内容保持（PSNR/SSIM/LPIPS） |
| Contextual Synthesis | 掩码信息图 + 标题（主条件） | 补全后的整张图像 | 结构目标看裁剪保真与图表级一致性；语义目标看上下文契合 |

成功标准分两层：重建层看模型能否从可见上下文恢复被遮内容；迁移层看 Numerical Reasoning 预训练能否在相同 QA SFT 数据下提升 ChartGalaxy（域内）和 EncQA（域外、未见任务）的图表问答准确率。材料明确说，迁移实验只使用 CoReL 的 Numerical Reasoning 任务。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在“监督信号与目标关系不匹配”。整图问答不要求把数值连到视觉编码：材料引用 Mukherjee et al. (2026) 的 81% 文本可答比例，说明很多 ChartQA 问题可以绕开视觉关系。生成侧，产出看起来合理的图表不保证数值正确或保住周围信息（Tang et al., 2026; Li et al., 2026a）。换句话说，前作分别练了“读图”和“画图”，但没有一个目标强制模型在缺失元素时用周围证据推断并表达。

**前作/既有路线及其局限**

- ChartQA / EncQA / InfoChartQA：评测图表理解与视觉编码推理，但整图问答不必然要求连接数值与视觉编码；材料引用 81% 的 ChartQA 测试问题可仅凭文本注释回答。
- ChartGalaxy / InfoDet：提供大规模信息图与元素标注，但本身不是重建式预训练目标；InfoDet 约 100K 信息图，ChartGalaxy 是百万级设计集合。
- Pix2Struct / MatCha / ChartT5 / UniChart / DePlot：用截图解析、图表反渲染、掩码表格预测或图表转表格做预训练，主要面向理解侧，未把同一数值目标同时作为文本预测和图像渲染目标。
- BAGEL 等统一理解-生成模型：具备文本预测与图像生成能力，但材料指出其原生目标未显式建模信息图元素间的互补约束。
- Qwen-Image-Edit-2511 / FireRed-Image-Edit-1.1 / LongCat-Image-Edit：指令式图像编辑，材料显示在“只给掩码图和标题、需自行推断缺失内容”的设置下常留空掩码或引入无关内容；辅助给值/给描述后仍有差距。

> **缺口一句话**
>
> 现有图表 QA 和图像生成提供的是不完整监督：它们没有强制模型在元素缺失时，用周围数值、文本和图形证据同时完成推断与表达。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改“元素级掩码重建”这个环节，而不是别处？因为信息图的意义存在于元素之间：遮住一个数值标签，模型必须从其他值-标记对推断数值；把同一批数值画回去，模型必须把推断值表达成兼容的视觉形式；遮住图形元素，方向反过来，模型要从数值和语义上下文恢复几何或图像内容。这三个方向互补，且原始元素就是监督目标，不需要单独编写问答对。

> **改动逻辑**
>
> 把“整图描述/整图问答”换成“遮住元素、从上下文重建元素”：监督从全局答案变成元素对上下文的依赖。同一张信息图通过遮不同子集产生多个训练样本，数值标注同时服务文本预测和图像渲染，图形标注服务图形补全。

> **借力点、代价与适用边界**
>
> 借力点：复用 BAGEL 已有的文本交叉熵和图像流匹配目标，不新增模块；复用 ChartGalaxy 的合成信息图和 InfoDet 的元素词表/标注，用 DeepSeek-OCR-2 和 Qwen3.6-27B 自动补标注。代价：训练数据是合成的，真实 ChartGalaxy 图像留作评测；自动标注和转录可能含错；主结果用 60k 步检查点优先 Contextual Synthesis，数值任务相对 30k 步有回落。适用边界：需要元素级定位标注才能做掩码重建；迁移实验只验证了 Numerical Reasoning 对图表 QA 的作用，未验证图像任务对下游 QA 的贡献。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

CoReL（Contextual Reconstruction Learning）把信息图学习写成条件重建：给定一张信息图 I 和它的 N 个元素 E={(b_i,k_i,y_i)}，其中 b_i 是边界框、k_i 是类型、y_i 是数值转录（如适用）。对任务 t∈{reason, render, synth}，选掩码元素集合 M_t，构造掩码图 I~_t=Mask(I,{b_i:i∈M_t})。输入是掩码图（实心框标出目标位置）加任务指令和文本上下文；重建目标是被遮内容。两个数值任务选数值-文本元素，Contextual Synthesis 选图形元素。

*输入与输出一览*

| 任务 | 掩码对象 | 输入 | 输出 | 监督 |
| --- | --- | --- | --- | --- |
| Numerical Reasoning | 数值-文本元素 | 掩码图 + 指令 | 数值文本序列 | 原始数值转录（交叉熵） |
| Numerical Rendering | 数值-文本元素 | 掩码图 + 可选标题 a | 补全图像 | 原始像素（流匹配） |
| Contextual Synthesis | 图形元素（图表元素或 HRO） | 掩码图 + 文本上下文 c | 补全图像 | 原始像素（流匹配） |

**从输入到输出的操作步骤**

1. **构造元素级标注**：从 ChartGalaxy 合成信息图出发，用 DeepSeek-OCR-2 提取文本区域和转录，用 Qwen3.6-27B 检测图形组件，过滤合并后得到 1.7M 图像、27M 数值-文本框、22M 图形框。Contextual Synthesis 训练另用 InfoDet 的 45k 标注图像，不计入 1.7M。
2. **随机掩码并生成任务样本**：Numerical Reasoning 和 Numerical Rendering 随机遮 1–6 个数值框，至少保留 3 个数值框作为可见上下文；Contextual Synthesis 随机遮 1–4 个图形框。若并集超过图像面积 25%，丢弃所选框直到满足限制，但至少保留一个目标。两个图像输出任务随机把现有图表标题作为文本输入。
3. **按 1:1:1 采样三任务并联合优化**：在 BAGEL 上不加额外模块，三任务等比例采样。Numerical Reasoning 用交叉熵损失，Numerical Rendering 和 Contextual Synthesis 用 VAE 图像潜变量上的流匹配重建损失。主模型训练 60k 步，128 GPU，AdamW，学习率 500 步线性预热到 2×10^-5 后恒定。
4. **按任务评测**：Numerical Reasoning 解析预测与参考文本中的数值，按式(5)算 0–100 接近度并做 Micro 平均；Numerical Rendering 用 Qwen3-VL-8B-Instruct 读目标框裁剪，同时用 PSNR/SSIM/LPIPS 看框外保持；Contextual Synthesis 对结构目标看裁剪保真和 ChartEval 场景图一致性，对语义目标看裁剪/整图指标和无参考 MLLM 评判。

**公式**

```text
L = λ_CE L_CE^reason + λ_FM L_FM^render + λ_FM L_FM^synth，λ_CE=0.25，λ_FM=1
```

**白话：**白话解释：总损失是三任务损失加权和。L_CE 是数值文本 token 上的交叉熵，负责 Numerical Reasoning；L_FM 是 VAE 图像潜变量上的流匹配重建损失，分别负责 Numerical Rendering 和 Contextual Synthesis。λ_CE=0.25、λ_FM=1 表示图像重建项权重更高。

**公式**

```text
s(v̂_i, v_i) = 100 max(0, 1 - |v̂_i - v_i| / (|v_i| + ε))，ε=10^-8
```

**白话：**白话解释：把预测数值 v̂_i 和参考数值 v_i 的绝对误差按参考值大小归一化，误差为 0 得 100 分，误差达到或超过参考值绝对值时得 0 分。Micro 是所有目标框得分的平均；缺失或无效预测记 0。

> **贯穿例子：一张柱状图遮住一个数值标签**
>
> 假设一张信息图有若干柱子，每根柱子旁有数值标签，标题是“某季度占比”。Numerical Reasoning：遮住其中一根柱子的标签（红框），模型看到其他柱子的高度和数值，按阅读顺序输出被遮数值的文本。Numerical Rendering：遮住同一批数值框（灰框），模型生成整张图，把推断出的数值以匹配的字体、大小、颜色画回框内，框外内容尽量不变；诊断条件会把正确数值直接告诉模型，只考渲染和保持。Contextual Synthesis：改为遮住一根柱子或一个图标，模型根据标题和周围图表补回图形；结构目标要求柱子与数值和刻度一致，语义目标要求图标契合主题和构图。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：主模型在 BAGEL 上三任务联合训练 60k 步。Numerical Reasoning 对比通用 VLM 和图表/文档模型，图像重建对比 Qwen-Image-Edit-2511、FireRed-Image-Edit-1.1、LongCat-Image-Edit；GPT-5.5-Pro 作为单独的商业参考，用 API 默认工具配置，不匹配模型大小或算力。评测集 InfoContext-Bench 含 1,157 张图、5,353 个共享数值框（378 合成 + 779 真实），以及 200 个结构目标和 219 张语义目标图像。

*主结果摘录（数字均来自材料表 2–7）*

| 任务/设置 | 指标 | CoReL | 最强对比 | 说明 |
| --- | --- | --- | --- | --- |
| Numerical Reasoning 单掩码 | Micro ↑ | 85.19 | Qwen3.6-27B 82.05 | GPT-5.5-Pro 97.03 为商业参考 |
| Numerical Reasoning 五掩码 | Micro ↑ | 83.55 | Qwen3.6-27B 61.20 | 领先从 3.14 扩大到 22.35 分 |
| Numerical Rendering 仅上下文 | Score ↑ / Exact % | 75.51 / 55.67 | FireRed 22.56 / 1.61 | 框外 PSNR 36.42 vs 21.06 |
| Numerical Rendering 给值条件 | Score ↑ / Exact % | 82.78 / 78.85 | Qwen-Edit 59.83 / 51.13 | CoReL 仅上下文已高于基线给值 |
| Contextual Synthesis 结构目标 | MAE ↓ / LPIPS ↓ | 20.26 / 0.2390 | Qwen-Edit 43.46 / 0.4199 | 200 个图表元素，标题条件 |
| Contextual Synthesis 语义目标 | 整图 FID ↓ / 裁剪 FID ↓ | 21.00 / 118.70 | LongCat 26.31 / 235.33 | 219 张图，每图一个 HRO |
| ChartEval 结构目标 | GraphBERT F1 ↑ / GED ↓ | 96.64 / 0.4449 | LongCat 94.61 / 0.6021 | 幻觉率 23.57%，遗漏率 23.84% |
| 迁移 ChartGalaxy Overall | 准确率 % ↑ | BAGEL 72.14 / Qwen 76.82 | QA SFT 70.14 / 74.65 | 相对 QA SFT 提升 2.00 / 2.17 |
| 迁移 EncQA Overall | 准确率 % ↑ | BAGEL 76.52 / Qwen 82.89 | QA SFT 67.04 / 78.67 | 相对 QA SFT 提升 9.48 / 4.22 |

数字解读：Numerical Reasoning 上，CoReL 单掩码 85.19 超过所有被评开放模型，包括更大的 Qwen3.6-27B（82.05）；掩码增多时所有模型下降，但 CoReL 降得更慢，五掩码时 83.55 对 61.20。难度分层显示 Easy/Medium/Hard 单掩码为 92.71/84.10/56.22，稀疏数值参考仍难。Numerical Rendering 上，仅上下文条件 CoReL 75.51，最强基线 22.56；即使给基线正确数值，其最好 59.83 仍低于 CoReL 仅上下文。Contextual Synthesis 上，结构目标裁剪 MAE 从 43.46 降到 20.26，语义目标整图 FID 从 26.31 降到 21.00；给基线目标描述后，最好裁剪 FID 136.31 仍高于 CoReL 标题条件的 118.70。迁移上，CoReL 相对 QA SFT 在 ChartGalaxy 提升 2.00/2.17 分，在 EncQA 提升 9.48/4.22 分，且 EncQA 上超过 ChartAst 6.15/4.74 分。

> **读数字前先看条件**
>
> 这些数字不是同条件对比：GPT-5.5-Pro 是 API 默认工具的商业参考，未匹配模型大小或算力，且只在其返回预测的输入上计分（二到五掩码分别为 1,127/1,105/1,079/1,070 张，共 1,157 张），其他模型全量计分、缺失记零。CoReL 是 7B 激活/14B 总参数 BAGEL 的任务训练版，对比的是发布基线。Numerical Rendering 的数值恢复用 Qwen3-VL-8B-Instruct 读裁剪，读者在原始裁剪上平均 86.55，归一化分数不等于严格上界。Contextual Synthesis 语义目标只有 219 张，分布指标要配合配对感知和像素指标读。迁移实验的 QA SFT 数据是作者按原协议用 Qwen3.8-27B 生成的，因为 ChartGalaxy 训练 QA 标注未公开。

> **证据：**[证据 S1] [证据 S2] [证据 S3] [证据 S4] S1 支持 Numerical Reasoning 单掩码与多掩码领先；S2 支持 Numerical Rendering 仅上下文和给值条件的对比；S3 支持 Contextual Synthesis 结构/语义目标结果；S4 支持迁移到 ChartGalaxy 和 EncQA 的提升。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **三任务联合训练 vs 单任务训练（附录 H）** ｜ 状态：已报告
  - 设置：每任务单独训练一个模型，与 CoReL 60k 步联合训练的第 30k 步检查点比较；每个比较中两模型看到被评任务的样本数相同。
  - 结果：Numerical Rendering 仅上下文 Score 从 64.61 升到 78.64，Exact 从 31.10% 升到 59.55%；Contextual Synthesis 七项指标全改善（结构裁剪 MAE 28.50→21.24，语义裁剪 FID 133.23→117.58）；Numerical Reasoning 单掩码 Micro 89.89→89.05 略降，Hard 57.90→58.74 略升。
  - 判断：联合训练对两个图像输出任务有明显增益，对数值推理总体变化小；论文自述该比较不隔离每个辅助任务的贡献，也不测对下游 QA 的影响。
- **上下文消融：固定目标、改变可见线索（§5.4 图 5）** ｜ 状态：已报告
  - 设置：固定被遮目标（真值六个方块），比较三种条件：(a) 完整上下文；(b) 擦除目标值 +6%；(c) 擦除左侧 +3% 和 +63% 值-标记对但保留 +6%。
  - 结果：(a) CoReL 画出六个橙色方块，Qwen-Image-Edit-2511 留空掩码；(b) 擦除 +6% 后六单位编码被破坏；(c) 保留 +6% 但去掉方块示例后，CoReL 改为画圆，与右侧圆形编码一致。
  - 判断：论文据此推测 CoReL 推理时使用相关上下文：目标值指导数量，周围值-标记对指导视觉形式。这是观察加推测，不是内部推理的直接测量。
- **嵌套掩码与共享目标评估（附录 D 表 14）** ｜ 状态：已报告
  - 设置：保持二掩码条件的目标固定，在三到五掩码条件中额外遮区域，比较共享目标分数和全对准确率。
  - 结果：二到五掩码，CoReL 共享目标分数 84.31→82.48，Qwen3.6-27B 71.70→65.38；五掩码全对准确率 29.30% vs 11.32%。
  - 判断：优势在控制目标身份后仍存在，并延伸到精确联合恢复；但全对准确率远低于 Micro，说明部分得分与完全精确恢复是两回事。
- **单位感知评分（附录 D 表 15）** ｜ 状态：已报告
  - 设置：对同一批单掩码预测，比较只解析数字的评分与要求单位/量级后缀匹配的评分。
  - 结果：单位感知规则下 CoReL 总体 84.01 vs Qwen3.6-27B 80.63，但在 735 个“其他单位”目标上 58.18 vs 77.15。
  - 判断：CoReL 在无单位和常见单位上领先，但在含量级后缀等其他单位上落后；数值接近不等于量级正确。
- **各辅助任务对下游 QA 的独立贡献** ｜ 状态：未报告
  - 设置：材料未提供只训练 Numerical Rendering 或 Contextual Synthesis 后测下游 QA 的实验。
  - 结果：材料未报告。
  - 判断：论文自述联合训练比较不隔离每个辅助任务的贡献，也不测其对下游 QA 的影响；迁移实验只用了 Numerical Reasoning。
- **损失权重 λ_CE / λ_FM 的消融** ｜ 状态：未报告
  - 设置：材料给出 λ_CE=0.25、λ_FM=1，但未提供改变权重的对比实验。
  - 结果：材料未报告。
  - 判断：无法从材料判断权重选择对结果的影响。
- **真实信息图训练 vs 合成信息图训练** ｜ 状态：未报告
  - 设置：材料说明训练数据是合成的，真实 ChartGalaxy 图像留作评测，但未提供用真实图像训练的对照。
  - 结果：材料未报告。
  - 判断：无法从材料判断合成训练数据对真实域泛化的具体影响。
- **掩码比例上限 25% 的消融** ｜ 状态：未报告
  - 设置：材料给出掩码并集超过图像面积 25% 时丢弃所选框的规则，但未提供改变该上限的实验。
  - 结果：材料未报告。
  - 判断：无法从材料判断该上限对训练效果的影响。

分析：联合训练的主要收益集中在图像输出任务，数值推理在 30k 步时与单任务接近；主结果用 60k 步检查点是因为优先 Contextual Synthesis，其多数指标继续改善（结构裁剪 MAE 21.24→20.26，整图 FID 21.79→21.00），代价是两个数值任务回落（单掩码 Micro 89.05→85.19，渲染 Score 78.64→75.51），所以主表数值结果偏保守。上下文消融显示模型确实利用目标值和周围值-标记对，但这是行为观察加推测。嵌套掩码和单位感知评分揭示两个边界：Micro 高分不等于全对，数值接近不等于量级正确。迁移实验显示 Numerical Reasoning 预训练在 EncQA 上收益更大，但 BAGEL 的 trend 分析从 95.69 降到 91.38，说明增益不均匀。

**论文自述局限（附录 I）**

- 归因与比较：直接重建结果比较的是任务适配模型与发布基线；ChartAst 和 CoReL 迁移实验匹配了预训练图像曝光和 QA SFT，但 ChartAst 每图预测更多输出 token；附录 H 的联合训练比较匹配每任务样本数，但不隔离每个辅助任务的贡献，也不测其对下游 QA 的影响；商业参考在模型和推理资源上不同。
- 可用证据与歧义：部分数值目标存在文本捷径或冗余约束，难度分层暴露了这种变化，但分数不能识别内部推理；图形目标可能有多个合适补全；无参考评判只在 50 个语义目标上评估上下文兼容性，自动评判不能替代人工评估。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 把信息图学习写成元素级上下文重建（Numerical Reasoning、Numerical Rendering、Contextual Synthesis）是可行框架，三任务共享 BAGEL 骨干、不加额外模块。
- 在 InfoContext-Bench 上，CoReL 在三个重建任务上超过被评开放基线：单掩码 Numerical Reasoning 85.19，五掩码 83.55；Numerical Rendering 仅上下文 75.51；Contextual Synthesis 结构裁剪 MAE 20.26、语义整图 FID 21.00。
- Numerical Reasoning 预训练在相同 QA SFT 数据下提升 BAGEL 和 Qwen3.5-4B 的 ChartGalaxy 与 EncQA 总体准确率，EncQA 上相对 QA SFT 提升 9.48/4.22 分。
- 联合训练对两个图像输出任务有明显增益，对数值推理总体变化小；主结果用 60k 步检查点优先 Contextual Synthesis，数值结果偏保守。

**结论成立的条件**

- 需要元素级定位标注才能做掩码重建；InfoContext 的训练数据是合成的，真实 ChartGalaxy 图像留作评测。
- 主结果对比的是发布基线，不是同算力、同数据量的受控对比；GPT-5.5-Pro 是 API 默认工具的商业参考，且只在其返回预测的输入上计分。
- 迁移结论只针对 Numerical Reasoning 预训练，且 QA SFT 数据是作者按原协议生成的；EncQA 是域外、未见任务，但只覆盖材料列出的问题类别。
- 图像重建的数值恢复依赖 Qwen3-VL-8B-Instruct 读裁剪，读者在原始裁剪上平均 86.55，归一化分数不是严格上界。
- 语义目标只有 219 张，无参考评判只在 50 个目标上做，自动评判不能替代人工评估。

**仍不确定或未覆盖的部分**

- 每个辅助任务对下游 QA 的独立贡献未测；损失权重、掩码比例上限、真实图像训练等消融未报告。
- 分数不能识别内部推理；部分数值目标存在文本捷径或冗余约束，图形目标可能有多个合适补全。
- 单位感知评分下 CoReL 在“其他单位”目标上落后于 Qwen3.6-27B（58.18 vs 77.15），量级正确性仍是弱点。
- 迁移增益不均匀：BAGEL 的 trend 分析从 95.69 降到 91.38，comparison 保持 84.09。
- 材料未报告 CoReL 在真实信息图训练、更大模型或更多掩码条件下的表现；自动标注和生成数值可能含错，视觉上合理的补全不应视为独立验证的数据。

> **带走一句话**
>
> CoReL 的启示是：与其问整张图对不对，不如遮住一个元素，看模型能否用周围数值、文本和图形证据把它补回来——这个目标同时练了推断和表达，但它的收益有数据、算力和评测条件的边界。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.1 表 2 及 Results 段 — “With one mask, the 7B-parameter CoReL scores 85.19 Micro, outperforming all evaluated open models, including the larger Qwen3.6-27B (82.05).” 支持：Numerical Reasoning 单掩码领先所有被评开放模型，包括更大的 Qwen3.6-27B。
- **[S2]** §5.2 表 3 及 Results 段 — “In context-only completion, CoReL scores 75.51, compared with 22.56 for the best baseline.” 支持：Numerical Rendering 仅上下文条件下 CoReL 75.51，最强基线 22.56。
- **[S3]** §5.3 表 4 及 Results 段 — “For Semantic Targets, CoReL reduces whole-image FID from 26.31 to 21.00 and crop FID from 235.33 to 118.70.” 支持：Contextual Synthesis 语义目标整图 FID 和裁剪 FID 均优于最强基线。
- **[S4]** §5.5 表 7 及 Results 段 — “CoReL improves overall accuracy over QA SFT alone by 2.00/2.17 percentage points on ChartGalaxy and 9.48/4.22 on EncQA for BAGEL/Qwen, respectively (Table 7).” 支持：Numerical Reasoning 预训练在 ChartGalaxy 和 EncQA 上相对 QA SFT 的提升。
- **[S5]** §3 式(4) 及 One backbone, complementary objectives 段 — “We instantiate CoReL in BAGEL (Deng et al., 2025) without additional modules, sampling tasks at 1:1:1.” 支持：方法在 BAGEL 上不加额外模块、三任务等比例采样。
- **[S6]** §4.1 InfoContext 段 — “Filtering and merging detections yield 1.7M images with 27M numerical-text boxes and 22M graphical boxes (Figure 2).” 支持：InfoContext 的规模：1.7M 图像、27M 数值-文本框、22M 图形框。
- **[S7]** §5.4 Context ablation 段 — “This suggests CoReL uses relevant context during inference: the target value guides quantity, while surrounding value–mark pairs guide visual form.” 支持：上下文消融的观察与推测：目标值指导数量，周围值-标记对指导视觉形式。
- **[S8]** 附录 H 表 21 及末段 — “Joint training improves both image-output tasks (Table 21).” 支持：联合训练对两个图像输出任务有增益。
- **[S9]** 附录 D 表 15 及 Unit-aware scoring 段 — “Under this rule, CoReL leads Qwen3.6-27B overall (84.01 vs. 80.63) but trails on the 735 targets with other units, including magnitude suffixes (58.18 vs. 77.15).” 支持：单位感知评分下 CoReL 总体领先但在其他单位目标上落后。
- **[S10]** 附录 I Limitations 第一段 — “It does not isolate the contribution of each auxiliary task or measure its effect on downstream QA.” 支持：论文自述联合训练比较不隔离每个辅助任务的贡献，也不测对下游 QA 的影响。
- **[S11]** §1 Introduction 第 2 段 — “For example, Mukherjee et al. (2026) report that 81% of the human-labeled ChartQA test questions can be answered from textual annotations alone.” 支持：前作缺口：整图问答不必然要求连接数值与视觉编码。
- **[S12]** 附录 A.4 Models and naming 段 — “GPT-5.5-Pro is queried through the API with the default tool configuration, with tool access left at its defaults.” 支持：商业参考的评测条件与受控对比不同。

**论文自述局限**

- 直接重建结果比较的是任务适配模型与发布基线；ChartAst 和 CoReL 迁移实验匹配了预训练图像曝光和 QA SFT，但 ChartAst 每图预测更多输出 token；附录 H 的联合训练比较匹配每任务样本数，但不隔离每个辅助任务的贡献，也不测其对下游 QA 的影响；商业参考在模型和推理资源上不同。
- 部分数值目标存在文本捷径或冗余约束，难度分层暴露了这种变化，但分数不能识别内部推理；图形目标可能有多个合适补全；无参考评判只在 50 个语义目标上评估上下文兼容性，自动评判不能替代人工评估。

**建议后续验证**

- 在相同算力、相同预训练数据量和相同输出 token 预算下，对 CoReL、ChartAst 和发布基线做受控对比，分离任务目标与资源差异。
- 分别只训练 Numerical Rendering 或 Contextual Synthesis 后测下游 QA，验证各辅助任务对迁移的独立贡献。
- 用真实信息图训练 CoReL 并与合成训练对照，检验真实域泛化和自动标注噪声的影响。
- 对损失权重 λ_CE/λ_FM、掩码比例上限 25%、掩码数量分布做系统消融，确认主结果对这些超参的敏感性。
- 在更多语义目标上做人工评估，并与无参考 MLLM 评判对齐，检验自动评判的可靠性。
- 针对“其他单位”目标（含量级后缀）做专项评测和训练改进，验证单位感知评分下的落后是否可通过数据或目标设计弥补。
- 在更多模型家族和更大规模上复现迁移实验，检验 Numerical Reasoning 预训练对图表 QA 的增益是否稳定。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48212/fig-01.png)

*图 1：Figure 1: Learning infographic visual language through contextual reconstruction. CoReL uses infographic elements as complementary prediction targets: Numerical Reasoning recovers numerical text; Numerical Rendering expresses the inferred content within the image; Contextual Synthesis completes graphical elements. The surrounding infographic supplies context for all three. ｜ 出处：https://arxiv.org/html/2612.48212v1/teaser.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48212/fig-02.png)

*图 2：Figure 2: CoReL: data construction and contextual reconstruction. Numerical-text and graphical regions turn existing infographics into reconstruction examples. Randomly masking these elements yields text targets for Numerical Reasoning and image targets for Numerical Rendering and Contextual Synthesis. The three tasks share BAGEL’s existing backbone. ｜ 出处：https://arxiv.org/html/2612.48212v1/framework_v4.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48212/fig-03.png)

*图 3：Figure 3: InfoContext-Bench. Numerical Reasoning and Numerical Rendering share numerical targets at three difficulty levels: Easy, Medium, and Hard. Their outputs differ: text versus a completed image. Contextual Synthesis covers Structural Targets (chart elements) and Semantic Targets (human-recognizable objects; HROs). Red outlines mark targets in reference examples. ｜ 出处：https://arxiv.org/html/2612.48212v1/infocontext-bench.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48212/fig-04.png)

*图 4：Figure 4: Qualitative results across the three tasks. Numerical Reasoning predicts missing values as text. Numerical Rendering restores labels within the image. Contextual Synthesis completes a masked graphical region. CoReL uses visible context for localized completions; public editors can leave masks unfilled or introduce unrelated content. More examples appear in Appendix C . ｜ 出处：https://arxiv.org/html/2612.48212v1/benchmark_vis_refined.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48212/fig-05.png)

*图 5：Figure 5: Context ablation with a fixed target. The ground truth is six square units. We vary the visible evidence: (a) full context; (b) target value erased; (c) neighboring value–mark pairs erased. Figure S1 in Appendix C shows the same conditions for hearts and person icons. ｜ 出处：https://arxiv.org/html/2612.48212v1/ablation_vis_spaced.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48212/fig-06.png)

*图 6：Figure 6: Numerical Reasoning examples. Targets span Easy, Medium, and Hard. Numbers link masked regions to prediction rows; green bold values exactly match the reference. CoReL can recover multiple missing values, while precise estimation remains difficult for some encodings. ｜ 出处：https://arxiv.org/html/2612.48212v1/append_nr_vis_portrait.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
