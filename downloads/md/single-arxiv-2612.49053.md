# Image Generation Is Not Pixel Reconstruction

> 单篇精读 · SINGLE

**核心主张：**GiR把生成拆成粗场景状态先验与一次前向随机渲染，证明生成不必重建像素。

- 作者：Kam Woh Ng、Zhong Ken Hew、Chee Seng Chan
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49053v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

图像生成和图像重建对视觉表示的要求并不相同。重建一张具体照片是单目标任务，必须恢复鸭子的外观、姿态以及每一根羽毛和水波；而生成“湖上的鸭子”是一对多任务，一旦全局身份、位置和姿态确定，无数种羽毛、草和水波的纹理都同样合理。论文把这一区别作为出发点：在重建中算错误的东西，在生成中可能是合法变化。

这一区别直接引出计算分配问题。在潜空间生成模型中，表示保留多少细节，决定了迭代先验要建模什么、解码器要补什么：保留细粒度空间细节会简化解码，却增加先验在采样步中要生成的 token 与细节负担；紧凑表示减少每步处理的 token，却把更大的条件不确定性留给最终像素。论文要回答的是：先验到底需要提供多少空间结构，才能让随机解码器一次前向就渲染出多样且场景一致的图像。

这篇论文值得读的地方在于，它没有只提出一个新模块，而是把“表示粒度—先验负担—渲染方式”这条权衡链拆开做实验：用同一个冻结视觉编码器同时提供紧凑场景状态和细粒度监督特征，把迭代生成限制在少量场景 token 上，把细节交给一次前向的随机渲染器。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

论文属于视觉生成与预训练视觉表示交叉的一条线：不训练像素自编码器，而是直接利用冻结视觉编码器的特征来组织生成。具体任务设定是类条件 ImageNet 图像生成：给定类别 y，先由 State Prior 采样一个紧凑场景状态 s，再由 Generative Renderer 一次前向把 s 和空间噪声 w 映射为 RGB 图像。

*任务输入、输出与成功标准*

| 环节 | 输入 | 输出 | 成功标准 |
| --- | --- | --- | --- |
| State Prior | 类别 y、噪声 | 紧凑场景状态 s（默认 17 个 token） | 采样状态能覆盖类别分布，端到端 gFID 低 |
| Generative Renderer | 场景状态 s、patch 噪声 w | 一次前向的 RGB 图像 | 渲染 FID 低、纹理锐利、同一状态多次采样有差异 |
| 整体生成 | 类别 y、随机噪声 | 多样且场景一致的图像 | gFID、IS、Precision/Recall 与推理 FLOPs |

成功标准不是像素级复现参考照片，而是分布层面的匹配：渲染器在给定状态 s 下应采样出与真实条件分布一致的多种实现，同时保持全局场景结构。论文用渲染 FID（rFID）、梯度锐度、条件多样性以及端到端 gFID 分别衡量这些方面。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法大致卡在两种极端。一类是表示自编码器路线：RAE 用确定性解码器解码未池化的冻结特征网格，PoolDINO 学习空间池化，但两者都是确定性解码，固定平均池化会模糊输入特有的细节。另一类是生成式解码器路线：RepTok 等从紧凑 token 出发，用多步 flow 解码器和 VAE 生成图像，但生成式解码主导推理时间。

**前作路线与局限**

- 潜空间 VAE：重建式网格加确定性解码，一次通过，但表示按像素重建学习，保留图像特有细节，先验负担重。
- 特征自编码器（RAE、PoolDINO）：冻结或池化网格加确定性解码，一次通过，但确定性解码会模糊未指定细节。
- 生成式解码器（RepTok、FlexTok、SWYCC）：紧凑 token 加随机多步解码，能采样细节，但解码需要多步，推理开销大。
- 一步生成器（DMD2、MeanFlow 等）：从纯噪声直接映射到像素或稠密潜变量，布局与纹理纠缠在一起。

> **缺口一句话**
>
> 现有方法要么让先验生成过多细节、要么让解码器多步补细节，缺少一个明确回答：先验只需提供多少空间结构，才能让随机渲染器一次前向完成多样且场景一致的生成。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“表示粒度与解码分工”这个环节，而不是改先验网络或解码器架构。理由是：一旦全局场景结构确定，细纹理本来就有多种合理实现，让先验去生成这些细节既浪费 token 又没有必要；反过来，如果解码器是确定性的，它只能给出模糊的平均结果。因此把迭代计算限制在粗场景状态上，把细节交给一次前向的随机渲染器，是顺着生成任务的一对多性质做的分工。

> **改动逻辑**
>
> 生成不是重建：先验只负责“生成场景”，渲染器负责“渲染细节”。场景状态用冻结编码器的全局 token 加 4×4 平均池化特征，只有 17 个 token；渲染器一次前向从状态和噪声出 RGB，用特征空间 Energy Score 的吸引与排斥同时保证一致性和多样性。

> **借力点、代价与适用边界**
>
> 借力点是同一个冻结视觉编码器：池化后的最终层特征定义场景状态，未池化的中间层特征监督渲染器，不需要像素自编码器。代价是空间池化和编码器不变性会丢失小脸、细文字或精确物体计数；适用边界是自然场景中细纹理允许多种合理实现的情况，对需要精确复现细节的任务不适用。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

GiR 把类条件生成分解为 p(x,s|y)=p(s|y)·p(x|s)：State Prior 迭代生成紧凑场景状态 s，Generative Renderer 一次前向从 s 和噪声渲染 RGB。训练时冻结视觉编码器 Φ 扮演两个互补角色：池化最终层特征定义 s，未池化中间层特征通过 Energy Score 监督渲染器；两个模块独立训练，推理时丢弃 Φ。

*输入与输出*

| 阶段 | 输入 | 输出 | 关键设置 |
| --- | --- | --- | --- |
| 场景状态构造 | 图像 x、冻结编码器 Φ | s = Norm([h0; P_G(F)])，默认 17 个 token | 全局 token 加 G×G 平均池化最终 patch 图 |
| 渲染器训练 | 状态 s、m 个独立噪声 w_j | m 张一次前向 RGB 渲染 | 特征空间 Energy Score，m=4 |
| 先验训练 | 缓存状态 s、类别 y | Flow Matching 速度场 | 独立训练，不接触像素 |
| 推理 | 类别 y、噪声 | 采样状态 ŝ 加一次前向 RGB | 先验 8–16 步 Euler，渲染器 1 次前向 |

**操作步骤**

1. **构造紧凑场景状态**：用冻结编码器 Φ 提取图像的全局 token h0 和最终 patch 图 F，把 F 平均池化成 G×G 网格并展平，与 h0 拼接后逐 token 做 L2 归一化，得到 L=1+G² 个场景 token。默认 G=4，L=17。
2. **训练一次前向随机渲染器**：对每个训练状态 s 加扰动 σξ 得到 s̃，独立采样 m 个 patch 噪声 w_j，一次前向得到 m 张渲染图。用冻结编码器的未池化中间特征、多尺度 RGB 颜色和图像梯度构造描述子，计算 Energy Score：拉近渲染描述子与参考照片描述子，同时推开同一状态下的不同渲染。
3. **独立训练 State Prior**：在缓存的状态 s 上训练 Flow Matching 先验：把 token 缩放到单位均方根，构造线性插值路径 z_t=(1-t)ε+t s̄，让 DiT 直接预测干净状态，再换算成速度场并最小化 Flow Matching 损失。先验训练不接触像素，也不经过渲染器。
4. **推理与局部重采样**：给定类别 y，用 Euler 求解器从噪声积分出状态 ŝ 并逐 token 归一化，渲染器一次前向输出 RGB。固定 ŝ 只重采样部分 patch 噪声 w，可以在一次前向中重绘局部纹理而保持场景结构。

**公式**

```text
s = Norm([h_0; P_G(F)]) ∈ R^{L×D}, L = 1 + G^2
```

**白话：**白话解释：h0 是编码器的全局 token，F 是最终 patch 特征图，P_G 把它平均池化成 G×G 网格，拼接后每个 token 归一化到单位长度。默认 G=4 时只有 1+16=17 个场景 token。

**公式**

```text
S_pull = (1/(m√d)) Σ_j ||u_j - v||_2, S_repel = (1/(m(m-1)√d)) Σ_{j≠k} ||u_j - u_k||_2, Ŝ_Ψ = S_pull - ½ S_repel
```

**白话：**白话解释：u_j 是第 j 张渲染图的描述子，v 是参考照片的描述子。S_pull 把渲染拉向参考照片，S_repel 把同一状态下的不同渲染互相推开；两者相减就是 Energy Score 的无偏梯度估计，按描述子维度 d 归一化。

> **贯穿例子：一张“湖上的鸭子”如何走完 GiR**
>
> 训练时，取一张湖上鸭子的照片 x，冻结编码器输出全局 token h0 和最终 patch 图 F；把 F 平均池化成 4×4 网格，与 h0 拼接归一化，得到 17 个场景 token 的 s。渲染器对 s 加扰动后采样 4 个独立噪声，一次前向得到 4 张渲染图；用编码器中间层特征、RGB 颜色和梯度计算 Energy Score，把 4 张渲染拉向参考照片的纹理统计，同时让它们彼此不同。先验则在缓存的状态上学习从噪声到 s 的 Flow Matching。推理时给定类别“鸭子”，先验 16 步采样出 ŝ，渲染器一次前向输出 RGB；固定 ŝ 只重采样鸭子掩码外的噪声，就能在一次前向中重绘草和水波而保持鸭子姿态不变。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在 ImageNet-256×256 上进行，用 ADM 50K 评估生成 FID（gFID）、Inception Score、Precision/Recall，并报告 GFLOPs（1 MAC=2 FLOPs，包含 620.0G 的 SD-VAE 解码）。GiR-S/B/L 把冻结 DINOv2-S/14（22M，4×4 网格，L=17）与 80 epoch 多网格 DiT-B/16 渲染器（p=16，C_w=4，m=4）以及 16 步 Euler DiT-S/B/L 先验配对，先验使用 guidance interval CFG。

*ImageNet-256×256 系统级对比（数字来自材料表 2）*

| 方法 | 参数量 | NFE | GFLOPs | gFID | IS |
| --- | --- | --- | --- | --- | --- |
| DiT-B/2（80 epoch） | 180M | 250+1 | 12,125 | 43.47 | — |
| SiT-B/2（80 epoch） | 180M | 250+1 | 12,125 | 33.02 | 43.7 |
| REPA-B/2（80 epoch） | 180M | 250+1 | 12,125 | 24.40 | 59.9 |
| RAE-B（80 epoch） | 709M | 50+1 | ~5,190 | 3.38 | — |
| GiR-S | 164M | 16×2+1 | 69.0 | 3.90 | 231.8 |
| GiR-B | 262M | 16×2+1 | 127.8 | 2.31 | 301.6 |
| GiR-L | 592M | 16×2+1 | 327.2 | 2.23 | 324.7 |
| DiT-XL/2（1,400 epoch） | 724M | 250×2+1 | 119,220 | 2.27 | 278.2 |
| SiT-XL/2（1,400 epoch） | 724M | 250×2+1 | 119,220 | 2.06 | 270.3 |
| RAE-XL（800 epoch） | 1,254M | 50+1 | ~14,750 | 1.51 | 242.9 |
| REPA-XL/2（800 epoch） | 724M | 250×2+1 | ~101,400 | 1.42 | 305.7 |

读数字时要注意：GiR-B 的 2.31 gFID 在 80 epoch 下明显优于同 epoch 的 Base 多步基线（DiT-B/2 43.47、SiT-B/2 33.02、REPA-B/2 24.40、RAE-B 3.38），GiR-L 的 2.23 也略优于 1,400 epoch 的 DiT-XL/2（2.27），但不如 SiT-XL/2（2.06）、RAE-XL（1.51）和 REPA-XL/2（1.42）。GiR 的卖点不只是 FID，而是用 17 个状态 token 加一次渲染前向，GiR-B 的 127.8G FLOPs 约为 SD-VAE 解码单独 620.0G 的五分之一；把先验蒸馏成一步后为 52.5G。冻结 256² 先验、仅用 4 epoch 渲染器微调，可迁移到 ImageNet-512 达到 2.02 gFID，优于 512² DiT-XL/2 的 3.04。

> **读数字前先看条件**
>
> GiR 的 gFID 使用先验上的 interval CFG（t∈[0.15,0.85]，26+1 次调用），而表中 Base 多步基线标注为 unguided；GiR 的 80 epoch 与 DiT-XL/2 的 1,400 epoch、RAE-XL 的 800 epoch 训练预算不同；GFLOPs 包含 SD-VAE 解码的 620.0G，比较时不能只看生成器本身。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持主结果中的 FID、FLOPs 与 512 迁移结论。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **渲染器目标函数** ｜ 状态：已报告
  - 设置：4×4 状态 s，1 NFE，比较确定性特征拉近、ℓ1+LPIPS+GAN、像素 Flow Matching、去掉编码器 Φ 的像素 Energy Score、去掉场景状态 s、去掉排斥项与完整 Energy Score
  - 结果：完整 Energy Score 达到 3.34 rFID、109.8% 锐度、0.249 多样性；去掉排斥项为 9.42 rFID、0.002 多样性；去掉 s 为 123.28 rFID；去掉 Φ 为 202.11 rFID；确定性特征拉近为 9.33 rFID、0 多样性
  - 判断：特征空间 Energy Score 的吸引与排斥、场景状态 s 和编码器特征三者都必要，缺一不可
- **渲染器容量与 patch 大小** ｜ 状态：已报告
  - 设置：固定 Energy Score 与 4×4 状态，扫描 DiT-S/B/L、patch 32/16/8，以及 DINOv3-B/16 上的 DiT-B/XL
  - 结果：DiT-S/16 5.73、DiT-B/16 3.34、DiT-L/16 3.16；DiT-B/32 8.82；DiT-B/8 3.11 但 FLOPs 高 4.4 倍；等 FLOPs 的 DiT-S/8 为 5.48；DINOv3-B/16 上 DiT-XL/16 达 1.49
  - 判断：容量比更细 patch 更重要，粗 patch 会模糊子 patch 细节
- **预训练编码器 Φ** ｜ 状态：已报告
  - 设置：固定 DiT-B/16 渲染器，替换冻结编码器
  - 结果：DINOv3-B/16 2.24、ResNet-50 2.78、DINOv2-S/14 3.34、V-JEPA 2.1-L 3.55、DINOv2-B/14 3.93、DINOv1-B/16 4.66、DeiT-B/16 5.14、CLIP-L/14 8.05、I-JEPA-H/14 9.12
  - 判断：自监督 DINOv3 和 ResNet-50 都可用，CLIP 丢失空间布局，I-JEPA 削弱中层细节线索
- **空间状态网格大小** ｜ 状态：已报告
  - 设置：DINOv2-S/14 状态从 CLS only 到 16×16，比较单网格与多网格训练
  - 结果：单网格 rFID 从 22.42 降到 2.12；端到端 gFID 在 4×4 最好（2.77），8×8 为 3.11，16×16 为 4.42；多网格训练把 1×1 rFID 从 18.74 降到 9.38
  - 判断：更细网格改善编码状态渲染，但 4×4 之后端到端生成变差，说明先验受益于把细节留给渲染器
- **独立训练 vs 耦合训练** ｜ 状态：已报告
  - 设置：50k 步、ω=2.5，比较端到端耦合与独立训练
  - 结果：耦合训练 50.1G VRAM、rFID 7.15、gFID 4.93；独立训练 28.4G VRAM、rFID 3.34、gFID 3.02
  - 判断：独立训练同时降低显存并改善两个阶段的 FID
- **先验编码器选择** ｜ 状态：已报告
  - 设置：DiT-B 先验，32 步 GI，替换编码器 Φ
  - 结果：ResNet-50 2.56、DINOv2-S/14 2.77、DINOv3-B/16 3.14、CLIP-L/14 6.26 gFID
  - 判断：存在表达力与可学习性权衡：监督 ResNet-50 形成紧凑类簇最易拟合，更丰富的 DINOv3 状态需要更大先验
- **先验规模与引导调度** ｜ 状态：已报告
  - 设置：80 epoch 多网格渲染器，扫描 DiT-S/B/L 先验；20 epoch 渲染器上比较无引导、全区间 CFG 与区间 CFG
  - 结果：GiR-S/B/L gFID 3.90/2.31/2.23；无引导 5.11，全区间 ω=4.0 为 10.88，区间 [0.15,0.85] ω=4.0 为 2.68
  - 判断：先验规模有效；强引导靠近纯噪声会降低模式召回，区间引导保留召回并降低 gFID
- **先验家族替换** ｜ 状态：已报告
  - 设置：冻结 DiT-B/16 渲染器，替换先验为 Flow Matching、DMD2、Reflow、MAR-B、TarFlow、iMF
  - 结果：Flow Matching 2.68、DMD2 2.98、Reflow 3.14、MAR-B 6.76、TarFlow 10.07、iMF 11.46 gFID
  - 判断：同一冻结渲染器可直接配对多种先验家族，一步蒸馏先验把端到端降到两次前向
- **局部噪声重采样与场景保真** ｜ 状态：已报告
  - 设置：固定 ŝ，只重采样中心 8×8 patch 掩码外的噪声，在 1,000 个类别上评估
  - 结果：GiR 的 DINOv2 余弦相似度 0.90，一步 pMF-B/16 为 0.54；编码照片上 GiR PSNR 16.1 dB 低于 SD-VAE 的 25.9 dB，但同类别 8 选 1 DINOv3 检索 top-1 为 99.99%
  - 判断：状态把场景布局与局部纹理分开，渲染器放松像素复制但保留场景身份
- **文本条件生成消融** ｜ 状态：不适用
  - 设置：材料未提供文本条件实验
  - 结果：材料未报告
  - 判断：论文只做类条件 ImageNet 生成，文本条件不在本文设定内

这些消融共同支撑论文的核心论证：渲染器需要分布层面的监督，确定性拉近或仅靠随机输入都会塌缩成模糊的单一输出；场景状态 s 提供全局结构，去掉它纹理虽锐但物体不连贯；编码器特征提供局部感受野容忍度，去掉它像素级监督无法形成有效结构。网格实验则给出最关键的边界：更细的状态网格让编码状态渲染更好，但端到端生成在 4×4 之后变差，说明先验不应承担细细节。

**论文自述局限**

- 空间池化和编码器不变性可能丢失小脸、细文字或精确物体计数。
- 更强的编码器可以缩小这一差距，自适应 token 预算或更细输出 patch 可能恢复小细节。
- 当前只验证静态图像，视频或世界模型状态的可视化是未来方向。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 图像生成不需要像素重建：先验只需生成紧凑场景状态，细节可由一次前向随机渲染器采样。
- 同一个冻结视觉编码器可同时提供池化场景状态和未池化 Energy Score 监督，无需像素自编码器。
- 4×4 状态网格在端到端生成上优于更细网格，说明先验受益于把细节留给渲染器。
- GiR-B 在 ImageNet-256 达到 2.31 gFID，FLOPs 约为 SD-VAE 解码单独的五分之一；冻结先验经 4 epoch 渲染器微调迁移到 ImageNet-512 达 2.02 gFID。

**结论成立的条件**

- 任务允许细纹理有多种合理实现，如自然场景生成；需要精确复现细节的任务不适用。
- 使用冻结预训练视觉编码器，且编码器特征能提供有意义的局部纹理监督。
- 渲染器采用特征空间 Energy Score 的吸引与排斥，而不是确定性拉近或纯像素监督。
- 先验与渲染器独立训练，先验使用区间 CFG 等引导设置；比较时需注意训练 epoch 与 NFE 差异。

**仍不确定或未覆盖的部分**

- 材料只报告类条件 ImageNet 实验，文本条件、开放域生成未覆盖。
- 小脸、细文字、精确物体计数等细节丢失程度只有定性讨论，没有专门定量基准。
- 多网格训练在 4×4 上略升 20 epoch rFID（3.64 vs 3.34），长期训练与更大规模下的权衡材料未完整展开。
- 与最强多步基线（SiT-XL/2 2.06、RAE-XL 1.51、REPA-XL/2 1.42）的 FID 差距在材料中仍存在，论文未声称全面超越。

> **带走一句话**
>
> 生成不是重建：把迭代计算花在粗场景状态上，把细节交给一次前向的随机渲染器，是 GiR 用 17 个 token 换来的核心取舍。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 1 段 — “On ImageNet- $256$ , finer spatial grids improve rendering FID on encoded states, yet a coarse $4\times 4$ grid achieves the best end-to-end generation FID among the grids tested.” 支持：4×4 网格在端到端生成上最优，更细网格只改善编码状态渲染
- **[S2]** 摘要第 1 段 — “With this compact representation, GiR-B achieves 2.31 FID using approximately one-fifth the FLOPs of an SD-VAE decoding pass alone.” 支持：GiR-B 的 2.31 FID 与约五分之一 SD-VAE 解码 FLOPs
- **[S3]** 摘要第 1 段 — “With the State Prior frozen, four epochs of renderer fine-tuning yield 2.02 FID on ImageNet- $512$ .” 支持：冻结先验经 4 epoch 渲染器微调迁移到 ImageNet-512 达 2.02 FID
- **[S4]** §3.1 公式 (2) — “$s=\operatorname{Norm}\!\big([h_{0};\,\mathcal{P}_{G}(F)]\big)\in\mathbb{R}^{L\times D}.$” 支持：场景状态由全局 token 与池化 patch 图拼接归一化构成
- **[S5]** §3.2 公式 (7) — “$\displaystyle \widehat{S}_{\Psi}$ | $\displaystyle =S_{\mathrm{pull}}-\tfrac{1}{2}\,S_{\mathrm{repel}}.$” 支持：Energy Score 由吸引项与排斥项组合而成
- **[S6]** §4.2 表 3 — “GiR (full ES, ours) | 3.34 | 109.8% | 0.249” 支持：完整 Energy Score 在渲染目标消融中达到 3.34 rFID、109.8% 锐度、0.249 多样性
- **[S7]** §4.2 表 3 — “ES w/o repulsion ( $m{=}4$ ) | 9.42 | 23.6% | 0.002” 支持：去掉排斥项后多样性塌缩到 0.002，rFID 升至 9.42
- **[S8]** §4.2 表 6 — “$4\times 4$ (default) | 17 | 3.34 | 3.64” 支持：4×4 状态网格有 17 个 token，单网格 rFID 3.34、多网格 3.64
- **[S9]** §4.2 表 6 — “$16\times 16$ | 257 | 2.12 | 2.56” 支持：16×16 网格在编码状态渲染上 rFID 更低，但端到端 gFID 变差
- **[S10]** §4.3 表 7 — “Independent (ours) | 28.4G | 3.34 | 3.02” 支持：独立训练显存 28.4G、rFID 3.34、gFID 3.02
- **[S11]** §4.3 表 7 — “Coupled end-to-end | 50.1G | 7.15 | 4.93” 支持：耦合训练显存 50.1G、rFID 7.15、gFID 4.93，明显差于独立训练
- **[S12]** §4.3 表 10 — “Interval $[0.15,0.85]$ (default) | $\mathbf{4.0}$ | $16{\times}2+1^{\dagger}$ | 2.68 | 0.62” 支持：区间 CFG 默认设置达到 2.68 gFID 与 0.62 召回
- **[S13]** §4.3 表 11 — “1-Step DMD2 [64] | $1+1$ | 52.5 | 2.98” 支持：一步 DMD2 先验把端到端降到两次前向、52.5G FLOPs、2.98 gFID
- **[S14]** §4.4 视觉分析 — “outer-noise resampling keeps scene semantics stable in GiR (0.90 DINOv2 cosine), whereas one-step pMF-B/16 [41] shifts foreground pose, scale, and count (0.54).” 支持：固定状态只重采样外部噪声时 GiR 保持场景语义，优于一步 pMF-B/16
- **[S15]** §5 局限 — “spatial pooling and encoder invariance can lose small faces, fine text, or exact object counts.” 支持：论文自述局限：空间池化与编码器不变性可能丢失小脸、细文字或精确物体计数

**论文自述局限**

- 空间池化和编码器不变性可能丢失小脸、细文字或精确物体计数。
- 更强的编码器可以缩小这一差距，自适应 token 预算或更细输出 patch 可能恢复小细节。
- 当前只验证静态图像，视频或世界模型状态的可视化是未来方向。

**建议后续验证**

- 在文本条件或开放域生成设定下验证 GiR 的分解是否仍然成立，材料只覆盖类条件 ImageNet。
- 构造小脸、细文字、精确物体计数的定量基准，检验池化状态与渲染器的细节恢复边界。
- 在相同训练 epoch、相同引导设置下与最强多步基线（SiT-XL/2、RAE-XL、REPA-XL/2）做受控对比，分离训练预算与架构贡献。
- 验证多网格训练在更长训练周期和更大先验规模下的 rFID/gFID 权衡是否稳定。
- 测试自适应 token 预算或更细输出 patch 能否在不显著增加先验负担的前提下恢复小细节。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49053/fig-01.png)

*图 1：Figure 3 : Scene conditioning and Energy Score repulsion across two seeds. Pixel-only supervision yields poor visual structure (a), omitting $s$ reduces global scene coherence (b), and attraction-only training produces nearly identical, blurred renders across seeds (c). Full feature-space Energy Score (d) samples diverse, scene-consistent details in one pass. ｜ 出处：https://arxiv.org/html/2612.49053v1/fig3_full_in1k_1row_9col_notext.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49053/fig-02.jpg)

*图 2：Figure 4 : Class-conditional ImageNet- $256\times 256$ samples rendered in one pass by GiR-B ( $24$ diverse classes). ｜ 出处：https://arxiv.org/html/2612.49053v1/fig/samples_24cls_pure_dit_b60.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49053/fig-03.png)

*图 3：Figure 6 : Spatial localization of noise variation (GiR-B). Pixel standard deviation when resampling noise $w$ outside the dashed mask (middle) vs. everywhere (right). ｜ 出处：https://arxiv.org/html/2612.49053v1/x17.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
