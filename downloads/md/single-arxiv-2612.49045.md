# Video-as-Code: Compressing Videos into Executable Scene Programs

> 单篇精读 · SINGLE

**核心主张：**用编码智能体为每段视频写可执行3D场景程序，在比特预算内联合优化代码与场景数据。

- 作者：Yiyan Wang、Ziyue Zeng、Runwu Shi、Tetsuo Shibuya
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.CV
- 方向：Agentic AI / LLM 基础
- 任务：Agentic AI · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49045v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

视频压缩的经典思路是“用模型代替像素”：计算机图形学早已能用紧凑的3D几何、着色器和程序化规则实时渲染复杂动态场景，而1980年代末的模型基视频编码也尝试过传输3D模型与运动参数、由解码器重合成视频。但当时对开放世界场景的理解能力有限，这类方法大多局限于人脸等少数预定义类别，难以泛化到任意真实视频，也逐渐淡出主流。

近两年LLM与编码智能体的能力改变了局面：给定一段视频，智能体可以解读场景、写代码在3D中重建它、检查渲染帧并迭代修改代码。论文由此提出一个值得重访的老问题——既然代码能描述场景，能否用代码来压缩视频？这之所以值得读，是因为它把“压缩”从像素域搬到了程序域：如果同一表面在多帧中重复出现，几何与纹理只需存一次，细节可以在播放时由共享的着色函数合成。

但论文也点明了关键张力：忠实重建不等于压缩。直接重建动态场景往往得到稠密几何与高分辨率纹理，体积可能与原始压缩视频相当甚至更大；而纹理图常常占据码流的大头，压得太狠又会严重损害视觉保真度。因此真正的问题不是“能不能写出重建程序”，而是“如何在给定比特预算下写出既忠实又紧凑的程序”。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 agentic-ai 与 llm-foundations 交叉线：用编码智能体（coding agent）作为压缩器的“程序设计师”，把视频压缩重新表述为程序合成 + 神经渲染 + 率失真优化。它同时触及视频压缩、神经纹理与渲染、以及“代码作为表示”三条研究脉络。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 一段视频 $X=(I_{1},\ldots,I_{T})$（$T$ 帧）与比特预算 $B$ |
| 输出 | 一个自包含的场景程序 $P$ 及其数据 $\theta$（几何、运动控制、纹理、学习到的权重），量化编码后与代码一起打包成码流 $b$ |
| 解码方式 | 解码器只需代码与运行时库，沿原始相机轨迹渲染出重建视频 $\widehat{X}_{b}$ |
| 成功标准 | 在 $R(b)\leq B$ 约束下最小化重建失真 $D(X,\widehat{X}_{b})$；实验用 LPIPS、DISTS、PSNR、FID 衡量 |
| 关键约束 | 码流长度包含所有视频专属代码、数据与头部；所有视频共享解释器与运行时库 |

与“代码作为表示”的既有工作相比，VaC 的定位是：为每段视频生成一个渲染程序，并在单一比特预算下联合优化其代码与场景数据。论文强调所有 LLM 推理与参数优化都发生在编码端，解码端“code is all you need”。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，传统与神经视频编解码器在极低码率下以最小化像素失真为目标，倾向于把细纹理抹平；生成式视频编解码器借助学习先验合成缺失细节，感知质量大幅提升，但“合成细节是否忠实于源、跨帧是否一致”仍是难题。第二，模型基编码的旧路线受限于预定义模型，无法处理任意真实视频。第三，即便编码智能体能写出忠实重建的3D场景程序，也面临两个未解问题：大量连续参数（几何、运动、神经纹理特征、着色器权重）靠视觉检查难以精确估计；比特预算必须覆盖所有视频专属代码、资产与网络权重，一个能忠实复现源视频的程序仍可能远离率失真最优。

**既有路线及其局限**

- 模型基视频编码（1980s–1990s）：传输3D模型与运动参数由解码器重合成，但依赖预定义模型（如人脸），难以泛化到任意真实视频，也难复现精细视觉细节。
- 通用编解码器（H.264/HEVC/VVC）：通过运动补偿预测与残差变换编码利用时空冗余，但在极低码率下最小化像素失真会平滑掉细纹理。
- 神经视频编解码器（端到端优化、学习时序上下文）：提升压缩效率，但同样受像素失真目标的限制。
- 生成式视频编解码器（GLC-Video、GVC-RT、S2VC、YODA 等）：用学习先验合成细节、感知质量好，但合成细节的忠实性与跨帧一致性仍是挑战。
- 代码作为表示（Code-as-VAE 等）：把视频编码为固定图像操作集合构成的程序；VaC 则强调为每段视频生成渲染程序并联合优化代码与场景数据。

> **缺口一句话**
>
> 编码智能体已经能写出忠实重建视频的3D场景程序，但“忠实”不等于“压缩”：缺少在给定比特预算下联合决定程序结构、组件容量与比特分配的闭环机制，也缺少把细纹理从“逐像素存储”转为“渲染时合成”的紧凑表示。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改的环节是“表示与分配”，而不是去改编码器内部的预测/变换模块。理由在于：如果仍以像素或稠密纹理为存储主体，无论智能体写得多好，码流大小都由纹理图主导；而同一表面在多帧中反复出现，天然存在跨帧复用空间。因此把场景表示为“程序 + 数据”，让几何与运动只描述一次、纹理跨帧共享，再把细纹理的存储负担转移到渲染时计算的共享着色函数上，才可能同时拿到紧凑性与细节。

> **改动逻辑：两级优化 + 共享着色**
>
> VaC 把压缩拆成“先重建、再压缩”两阶段，每阶段都有两级优化：编码智能体编辑程序结构 $P$ 并初始化新组件，梯度则固定 $P$ 去精修连续参数 $\theta$。渲染误差指导智能体改结构，压缩阶段还额外看每个组件的实测码流成本。外观被分解为“必须显式存储的压缩基础纹理”与“渲染时计算的共享神经着色器”，后者在整个视频中只传一次。

> **借力点、代价与适用边界**
>
> 借力点：LLM 编码智能体的场景理解与代码迭代能力（论文用 GPT-6.3 Astra in Codex），加上神经渲染中“神经纹理 + 共享着色器”的既有思想，以及可微渲染让梯度能穿过量化（直通估计器）精修参数。代价：所有 LLM 推理与优化都在编码端，编码复杂度高；论文未报告编码时间，但解码端在 RTX 4080 SUPER 上 Jockey 的中位端到端解码时间为 4.184 秒（专用解码器），并非实时。适用边界：播放沿原始相机轨迹，因此可丢弃不可见场景元素；对需要精确记录文本或物体的应用，合成细节可能失真，论文在影响声明中建议保留源视频。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法的核心是把视频压缩写成一个带约束的优化问题：给定视频 $X$ 与比特预算 $B$，寻找场景程序 $P$ 及其数据 $\theta$，使重建失真最小且码流长度不超过预算。程序 $P$ 规定如何解码数据、构建场景并在给定时刻渲染一帧；数据 $\theta$ 包括几何、运动控制、纹理与学习到的权重。整个流程分两阶段：先无码率约束地重建场景，再在预算下压缩其表示。

**公式**

```text
$\min_{P,\theta}\ D(X,\widehat{X}_{b})\qquad\text{subject to}\quad R(b)\leq B,$
```

**白话：**在码流长度 $R(b)$ 不超过预算 $B$ 的前提下，选程序 $P$ 和数据 $\theta$，让解码重建 $\widehat{X}_{b}$ 与源视频 $X$ 的平均失真 $D$ 最小。$b$ 是量化编码 $\theta$ 后与 $P$ 的代码打包成的码流，长度包含所有视频专属代码、数据与头部。

**从输入到输出的操作步骤**

1. **步骤1：动态场景重建（无码率约束）**：智能体比较帧间差异，分离相机运动与物体运动，用几何基元或由深度样本反投影得到的网格构建3D代理；刚性连接部件共享变换，铰接部件可各自运动。渲染器在时刻 $t$ 产生表面对应图 $U_{t}$，每个像素 $p$ 的 $U_{t}(p)$ 指出可见表面及其局部纹理坐标，使不同帧中观测同一表面点的像素共享纹理位置。
2. **步骤2：用重建误差反馈改程序、用梯度修参数**：比较源帧与渲染帧定位持续误差：平方RGB差找像素失真集中处，把LPIPS与DISTS结构项的区域贡献映射到局部（附录A）。智能体用 $U_{t}$ 跨帧追踪误差：跟随表面点的误差提示纹理问题，遮挡边界附近的误差可能来自运动或深度排序。改完程序后固定结构，反向传播像素与感知损失精修相机运动、表面颜色等参数，得到参考重建 $X^{0}$。
3. **步骤3：可微着色——把细纹理变成渲染时计算**：学习一个全视频共享的神经着色器 $\Phi_{\omega}$，从粗RGB基础纹理 $Y_{t}$、紧凑神经纹理 $Z$ 与几何线索 $G_{t}$ 预测RGB残差，再经可微图像处理 $\mathcal{C}_{\psi}$ 调整亮度、颜色与对比度。$Z$ 与 $\omega$ 整个视频只传一次；智能体决定 $Z$ 的分辨率与覆盖区域，也可完全省略 $Z$ 或禁用着色器。
4. **步骤4：率失真优化——组件编码、参数拟合与程序修订**：智能体为每个纹理设分辨率与编码质量（可用AVIF单独编码或AV1跨时间联合编码）、为运动与外观设采样间隔、为每组参数设量化步长，并实测完整码流大小。纹理压缩会改变着色器输入，因此用播放时可用的基础纹理重新拟合着色器参数（含 $Z$、$\omega$、$\psi$），量化在前向用、反向按恒等处理（直通估计器）。
5. **步骤5：按比特反馈重分配预算并沿相机轨迹解码**：智能体比较 $X^{0}$ 与 $\widehat{X}_{b}$ 相对源视频的误差，用 $U_{t}$ 追溯新误差来源；再用每比特失真下降量 $g(a,b)$ 比较“给某组件加比特”与“从另一组件省比特”的收益，例如降低RGB分辨率以换取更密的神经纹理，并重新拟合着色器评估联合变化。最后丢弃沿记录相机路径永不可见的几何与纹理区域，把物体运动与相机投影合并为直接映射到屏幕位置与深度的函数，避免每帧重建完整3D场景。

**公式**

```text
$F_{t}(p)=Z\bigl(U_{t}(p)\bigr),\qquad \widehat{I}_{t}=\mathcal{C}_{\psi}\bigl(Y_{t}+\Phi_{\omega}(Y_{t},F_{t},G_{t})\bigr)$
```

**白话：**对像素 $p$，用表面对应 $U_{t}(p)$ 去神经纹理 $Z$ 里取特征 $F_{t}(p)$；共享着色器 $\Phi_{\omega}$ 根据基础图 $Y_{t}$、特征图 $F_{t}$ 和几何线索 $G_{t}$ 的局部邻域预测RGB残差，加到 $Y_{t}$ 上，再由可微图像处理 $\mathcal{C}_{\psi}$ 调整亮度、颜色与对比度得到重建帧 $\widehat{I}_{t}$。表面移动时，解码器用 $U_{t}$ 为不同像素取回同一特征；同一个比特的特征在不同位置可产生不同修正，因为着色器还看局部颜色与几何。

**公式**

```text
$\mathcal{L}_{\mathrm{fit}}=\lambda_{p}\,\mathrm{LPIPS}(\widehat{A},A)+\lambda_{d}\,\mathrm{DISTS}(\widehat{A},A)+\lambda_{1}\langle|E|\rangle+\lambda_{2}\langle E^{2}\rangle$
```

**白话：**$A$ 与 $\widehat{A}$ 是跨片段采样的源与渲染RGB块，$E=\widehat{A}-A$，$\langle\cdot\rangle$ 对像素与通道取平均。损失由感知相似度（LPIPS、DISTS）与像素保真（绝对误差、平方误差）加权组成，$\lambda$ 平衡两者。

**公式**

```text
$g(a,b)=\frac{D(X,\widehat{X}_{a})-D(X,\widehat{X}_{b})}{R(b)-R(a)}$
```

**白话：**对两个候选码流 $a$、$b$（$R(b)>R(a)$），$g$ 表示每多花一比特能换来多少失真下降。智能体用它比较“给某组件加比特”与“从另一组件省比特”的收益，例如降低RGB分辨率以换取更密的神经纹理。

> **贯穿例子：YachtRide 上的比特分配**
>
> 在 YachtRide 中，相机平移时岸线上的同一点在图像中移动，但在表面坐标里外观不变，因此一张全景纹理就覆盖整个镜头；水面即使在表面坐标里也在变化，于是智能体用“每次采样质量换更频繁更新”的策略。附录B表4给出三个表面的分配：岸线 $2968\times 178$、1次采样、AVIF质量47、6.816 kB；远处水面 $1440\times 468$、11次采样、质量30、46.012 kB；前景波浪 $1366\times 358$、17次采样、质量24、79.759 kB。最终场景程序占 272.655 kB。另一个例子在 ParkScene：把背景纹理从 94.0 kB 降到 80.6 kB，把省下的 11.4 kB 给神经着色（含二值神经纹理），优化后 LPIPS 从 0.1955 降到 0.1805、DISTS 从 0.0919 降到 0.0853，程序大小从 133.7 kB 降到 131.7 kB——只看基础纹理的编码器会做出相反分配。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：使用 UVG 全部7个序列与 HEVC-B 全部5个序列的前96帧，分辨率 $1920\times 1080$。对比 VVC 参考编码器 VTM-17.0、DCVC-RT，以及四个生成式编解码器 GLC-Video、GVC-RT、S2VC、YODA。指标为 LPIPS（AlexNet）、DISTS、RGB PSNR 与基于 patch 的 FID（每帧49个重叠 $256\times 256$ patch，按 S2VC 采样）。编码智能体为 Codex 中的 GPT-6.3 Astra（默认 Max 推理强度）。每条序列设六个比特预算，取自两个 GVC-RT 与四个 YODA 码流的大小。表1报告 0.010–0.015 bpp 区间内相对 VTM-17.0 的 BD 指标（对 log 码率取平均，PSNR 单位 dB）。

*表1：相对 VTM-17.0 的 BD 指标（0.010–0.015 bpp，平均列）*

| 方法 | LPIPS ↓ | DISTS ↓ | PSNR ↑ (dB) | FID ↓ |
| --- | --- | --- | --- | --- |
| DCVC-RT | +0.002 | +0.009 | +0.377 | +14.829 |
| GLC-Video | −0.123 | −0.059 | −7.661 | −34.933 |
| GVC-RT | −0.107 | −0.064 | −7.451 | −40.636 |
| S2VC | −0.078 | −0.049 | −3.935 | −26.675 |
| YODA | −0.147 | −0.093 | −8.107 | −45.966 |
| Ours (VaC) | −0.162 | −0.102 | −3.967 | −51.639 |

数字解读：在平均列上，VaC 的 LPIPS（−0.162）、DISTS（−0.102）、FID（−51.639）都是所列方法中最低的，即感知质量最好；PSNR 为 −3.967 dB，与 S2VC 的 −3.935 dB 相近，但比 GLC-Video、GVC-RT、YODA 分别高 3.48–4.14 dB（摘要与正文给出的范围）。相对 DCVC-RT，VaC 的 PSNR 更低（DCVC-RT 为 +0.377 dB），论文明确承认“这些收益以相对 DCVC-RT 的一些 PSNR 代价换来”。也就是说，VaC 的定位是感知质量与重建保真度的折中：感知指标全面领先，像素保真度不如传统/神经编解码器，但明显优于其他生成式方法。

> **读数字前先看条件**
>
> 这些数字只在 0.010–0.015 bpp 的极低码率区间、UVG 与 HEVC-B 前96帧、$1920\times 1080$ 下成立；BD 指标是相对 VTM-17.0 的插值积分，GLC-Video 的码率是熵估计而非实测码流；S2VC 与 GVC-RT 的曲线部分取自已发表结果；FID 用每帧49个 $256\times 256$ patch 计算。论文未报告编码时间与编码端算力开销，因此不能从表1推断实际部署成本。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“VaC 在 0.010–0.015 bpp 上取得最低平均 LPIPS、DISTS、FID 并比三个生成式方法高 3.48–4.14 dB PSNR”；S2 支持表1中 VaC 平均列的具体数值；S3 支持“相对 DCVC-RT 有 PSNR 代价、与 S2VC 平均 PSNR 相近”的解读。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **可微着色各分支（表2，12序列平均，固定码流）** ｜ 状态：已报告
  - 设置：在六个码率（2.17–25.85×10⁻³ bpp）上分别去掉神经纹理、去掉神经着色、去掉图像处理、去掉两个分支，与完整模型比较 LPIPS/DISTS/PSNR
  - 结果：完整模型在所有码率上 LPIPS 与 DISTS 最低；去掉神经着色或两个分支时 LPIPS 明显变差（如 2.17×10⁻³ bpp 时 0.327/0.337 vs 0.190），但 PSNR 反而更高（27.069/27.107 vs 26.386）；去掉图像处理时 LPIPS 略差（0.196 vs 0.190）且 PSNR 略高（26.443 vs 26.386）；去掉神经纹理时 LPIPS 0.230、DISTS 0.120，PSNR 26.208
  - 判断：共享神经着色器是感知质量的主要来源，神经纹理在其上进一步降低 LPIPS/DISTS 并挽回部分 PSNR；图像处理带来较小但一致的感知增益；这些分支以小幅 PSNR 为代价换取感知质量，并非“无效”
- **两阶段编码 vs 直接编码（表3与§4.3）** ｜ 状态：已报告
  - 设置：在 ParkScene（134.679 kB）与 YachtRide（147.789 kB）固定预算下，比较直接编码与“先重建再压缩”的两阶段策略
  - 结果：§4.3 称两阶段重建使 PSNR 平均提升 3 dB；表3中 ParkScene 的 Vanilla Agent PSNR 22.598、Two-stage coding 26.141；YachtRide 的 Early direct 22.398、Two-stage coding 24.681
  - 判断：先无码率约束重建再压缩，在相同预算下显著提升重建保真度
- **误差反馈（Error feedback）** ｜ 状态：已报告
  - 设置：在两阶段编码基础上加入误差反馈，固定预算比较 ParkScene 与 YachtRide
  - 结果：ParkScene LPIPS 0.3448→0.3139、DISTS 0.1528→0.1211、PSNR 26.141→26.154；YachtRide LPIPS 0.2388→0.2187、DISTS 0.0925→0.0788、PSNR 24.681→24.789；§4.3 称误差反馈帮助智能体恢复缺失结构（如 YachtRide 的顶棚支撑）
  - 判断：误差反馈在固定预算下改善感知质量，主要作用是找回缺失结构
- **比特反馈（Bit feedback）** ｜ 状态：已报告
  - 设置：在误差反馈基础上加入比特反馈，固定预算比较
  - 结果：ParkScene LPIPS 0.3139→0.2915、DISTS 0.1211→0.1126、PSNR 26.154→26.264；YachtRide LPIPS 0.2187→0.1809、DISTS 0.0788→0.0538、PSNR 24.789→24.839；§4.3 称两种反馈合起来相对两阶段编码平均降低 LPIPS 近 20%
  - 判断：比特反馈让智能体在固定预算下重新分配比特（如 ParkScene 更紧凑地编码几何、更频繁更新骑行者外观；YachtRide 少给尾流、多给船体与岸线，RGB纹理总大小变化不到 1%），进一步改善感知质量
- **完整模型（含可微着色）在固定预算下的整体效果** ｜ 状态：已报告
  - 设置：表3中 Full (differentiable shading) 行，与前述变体在相同预算下比较
  - 结果：ParkScene LPIPS 0.1724、DISTS 0.0779、PSNR 26.167，总大小 134.038 kB；YachtRide LPIPS 0.1278、DISTS 0.0553、PSNR 26.439，总大小 144.901 kB
  - 判断：可微着色在固定预算下带来最大的感知质量提升，且 YachtRide 的 PSNR 也高于其他变体
- **沿相机轨迹解码的专用解码器（附录D）** ｜ 状态：已报告
  - 设置：在 Jockey 上把物体坐标到3D再到图像的完整变换替换为直接计算投影位置、深度与纹理坐标，丢弃隐藏部分并保留深度测试
  - 结果：每帧三角形数从 187,820 降到 85,990；RTX 4080 SUPER 上中位端到端解码时间从 5.082 秒降到 4.184 秒（17.7% 提升），程序仅增加 505 字节（约 130 kB 基础上）；六个码率上平均 LPIPS 与 DISTS 变化低于 $10^{-5}$，PSNR 变化低于 $10^{-4}$ dB
  - 判断：沿记录轨迹解码可在几乎不损失质量的前提下减少计算与几何量
- **编码端 LLM 推理与参数优化的时间/算力开销** ｜ 状态：未报告
  - 设置：材料未给出编码时间、token 消耗或 GPU 小时等测量
  - 结果：材料未报告
  - 判断：无法判断编码端成本是否可接受，这是论文未覆盖的维度
- **不同编码智能体/LLM 的敏感性** ｜ 状态：未报告
  - 设置：论文只使用 GPT-6.3 Astra in Codex（默认 Max 推理强度），未比较其他智能体或模型
  - 结果：材料未报告跨智能体对比
  - 判断：结果对智能体选择的依赖程度未知

分析：消融结果呈现一个一致的模式——感知指标（LPIPS、DISTS）与像素保真度（PSNR）之间存在权衡。共享神经着色器与神经纹理显著降低 LPIPS/DISTS，但完整模型的 PSNR 略低于去掉这些分支的版本（表2中 2.17×10⁻³ bpp 时 26.386 vs 27.069/27.107）。论文对此的解释是：着色器合成细节改善了感知质量，但合成细节未必逐像素贴合源。另一个值得注意的观察是“分配会改变结论”：ParkScene 上只看基础纹理时更细的纹理 LPIPS 更低，但加入神经着色并重新拟合后，更粗的基础纹理加局部特征在每一帧上都取得更低 LPIPS 与 DISTS，代价是 0.42 dB PSNR——这说明编码器必须联合评估组件，而不能逐组件独立决策。误差反馈与比特反馈的作用不同：前者找回缺失结构，后者在固定预算下重新分配比特；两者合起来相对两阶段编码平均降低 LPIPS 近 20%。

**论文自述局限（来自结论与未来工作、影响声明）**

- 为简单与一致，VaC 目前不使用外部视觉模型构建3D代理，留有通过分割隔离物体、用深度估计或前馈3D重建初始化几何的空间。
- 合成细节可能错误表示文本或物体，需要精确记录的应用应保留源视频；播放器应隔离不可信的场景程序。
- 论文提出未来方向：跨视频学习共享神经材质库、只编码场景专属纹理变化；用智能体的3D代理引导扩散模型使生成细节跟随运动表面以减少闪烁；改进代理本身。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在 UVG 与 HEVC-B 的 0.010–0.015 bpp 区间，VaC 取得所列方法中最低的平均 LPIPS、DISTS 与 FID，PSNR 比 GLC-Video、GVC-RT、YODA 高 3.48–4.14 dB。
- 共享神经着色器与神经纹理在六个码率上一致降低 LPIPS/DISTS，图像处理带来较小但一致的感知增益（表2）。
- 先重建再压缩的两阶段策略在固定预算下平均提升 PSNR 3 dB；误差反馈与比特反馈合起来相对两阶段编码平均降低 LPIPS 近 20%（§4.3）。
- 在 ParkScene 上，把比特从基础纹理转向神经着色后，更粗的基础纹理在每一帧上都取得更低 LPIPS 与 DISTS，代价是 0.42 dB PSNR（§4.2、附录B）。
- 沿记录相机轨迹的专用解码器在 Jockey 上把每帧三角形数从 187,820 降到 85,990，中位端到端解码时间从 5.082 秒降到 4.184 秒，质量变化可忽略（附录D）。

**结论成立的条件**

- 码率区间为 0.010–0.015 bpp 的极低码率；数据集为 UVG 与 HEVC-B 的前96帧、$1920\times 1080$。
- 播放沿原始相机轨迹，因此可丢弃不可见场景元素；若需要自由视角或随机访问，结论不直接适用。
- 编码端使用 GPT-6.3 Astra in Codex（默认 Max 推理强度）；所有 LLM 推理与优化在编码端完成，解码端只需代码与运行时库。
- 对比中的 GLC-Video 码率为熵估计；S2VC 与 GVC-RT 的部分曲线取自已发表结果；FID 基于每帧49个 $256\times 256$ patch。
- 感知指标领先伴随相对 DCVC-RT 的 PSNR 代价；若应用以像素保真度为唯一标准，结论需重新权衡。

**仍不确定或未覆盖的部分**

- 编码端时间、算力与 token 成本未报告，无法评估实际部署可行性。
- 未比较不同编码智能体或 LLM 对结果的影响。
- 未报告在更高码率区间、更高分辨率或更长视频上的表现。
- 未报告跨视频共享神经材质库、扩散模型引导等未来方向的结果。
- 合成细节的忠实性只在定性图（图4、图5）中展示，缺少针对文本/物体失真的定量指标。

> **带走一句话**
>
> VaC 把视频压缩从“存像素”改成“写程序”：编码智能体为每段视频合成3D场景程序，用共享神经着色器把细纹理变成渲染时计算，并在比特预算下联合优化代码与数据——在极低码率上换来最好的感知质量，代价是编码端重计算与相对 DCVC-RT 的 PSNR 折中。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要 — “On UVG and HEVC-B at 0.010-0.015 bits per pixel, VaC achieves the lowest average LPIPS, DISTS, and FID among the evaluated methods, while surpassing GLC-Video, GVC-RT, and YODA by 3.48-4.14 dB in PSNR.” 支持：主结果：VaC 在 0.010–0.015 bpp 上取得最低平均 LPIPS、DISTS、FID，并比三个生成式方法高 3.48–4.14 dB PSNR。
- **[S2]** §4 表1 平均列 Ours 行 — “Ours | −0.148 | −0.102 | −4.169 | −42.444 | −0.175 | −0.101 | −3.766 | −60.834 | −0.162 | −0.102 | −3.967 | −51.639” 支持：表1中 VaC 在 UVG、HEVC-B 与平均列上的 BD 指标具体数值。
- **[S3]** §4.1 Main Comparison 第1段 — “These gains come at some cost in PSNR relative to DCVC-RT. VaC achieves similar average PSNR to S2VC and outperforms the other three generative codecs by 3.48–4.14 dB.” 支持：VaC 相对 DCVC-RT 有 PSNR 代价，与 S2VC 平均 PSNR 相近，并优于其他三个生成式方法 3.48–4.14 dB。
- **[S4]** §3 Method 第1段 — “Given a video $X=(I_{1},\ldots,I_{T})$ of $T$ frames and a budget of $B$ bits, VaC synthesizes a dynamic scene program that reconstructs the video along its original camera trajectory.” 支持：任务设定：输入视频与比特预算，输出沿原始相机轨迹重建视频的动态场景程序。
- **[S5]** §3 Method 第2段 — “All videos share the interpreter and runtime libraries.” 支持：码流长度只计视频专属代码、数据与头部，解释器与运行时库共享。
- **[S6]** §3.2 Differentiable Shading 第1段 — “We learn a single neural shader that synthesizes these patterns from a coarse RGB texture and a compact neural texture $Z$ (Thies et al., 2019; Vaidyanathan et al., 2023).” 支持：方法核心：共享神经着色器从粗RGB纹理与紧凑神经纹理合成细节。
- **[S7]** §3.2 Differentiable Shading 第2段 — “We transmit $Z$ and $\omega$ once for the entire video.” 支持：神经纹理与着色器权重整个视频只传一次，是跨帧复用的关键。
- **[S8]** §3.3 Rate–Distortion Optimization 第3段 — “The agent uses $g$ to compare the gain per bit spent on one component with the loss per bit saved on another.” 支持：比特反馈机制：用每比特失真下降量比较组件间比特分配。
- **[S9]** §4.2 Effect of Differentiable Shading 第2段 — “At 0.011 bpp, enabling both branches roughly halves LPIPS and DISTS while lowering PSNR by 0.50 dB.” 支持：可微着色两分支在 0.011 bpp 上大致将 LPIPS 与 DISTS 减半，代价是 PSNR 降低 0.50 dB。
- **[S10]** §4.2 Effect of Differentiable Shading 第3段 — “After fitting, the coarser texture with local features achieved lower LPIPS and DISTS on every frame at a cost of 0.42 dB in PSNR.” 支持：ParkScene 上把比特从基础纹理转向神经着色后，更粗纹理在每一帧上感知指标更好，代价 0.42 dB PSNR。
- **[S11]** §4.3 Effect of Error and Bit Feedback 第1段 — “As shown in Table 8, reconstructing the scene before compression improves PSNR by 3 dB on average.” 支持：两阶段策略相对直接编码平均提升 PSNR 3 dB。
- **[S12]** §4.3 Effect of Error and Bit Feedback 第3段 — “Together, the two feedback signals reduce LPIPS by nearly 20% on average relative to two-stage coding alone.” 支持：误差反馈与比特反馈合起来相对两阶段编码平均降低 LPIPS 近 20%。
- **[S13]** §4 Experiments 第1段 — “We use the first 96 frames of all seven UVG (Mercat et al., 2020) and five HEVC-B (Bossen, 2013) sequences at $1920\times 1080$.” 支持：实验数据条件：UVG 7个序列与 HEVC-B 5个序列的前96帧，1920×1080。
- **[S14]** §4 Experiments 第2段 — “We use GPT-6.3 Astra in Codex as the coding agent, with Max as the default reasoning effort.” 支持：编码智能体配置：Codex 中的 GPT-6.3 Astra，默认 Max 推理强度。
- **[S15]** §4 表2 第1行与 Full model 行（LPIPS 部分） — “LPIPS $\downarrow$ | w/o neural texture | 0.230 | 0.180 | 0.143 | 0.122 | 0.096 | 0.084” 支持：表2中去掉神经纹理的 LPIPS 数值，用于与完整模型比较。
- **[S16]** §4 表2 Full model 行（LPIPS 部分） — “Full model | 0.190 | 0.139 | 0.112 | 0.090 | 0.078 | 0.069” 支持：表2中完整模型在六个码率上的 LPIPS 数值。
- **[S17]** §4 表3 ParkScene 行 — “Full (differentiable shading) | 101.170 | 10.888 | 7.464 | 5.508 | 0.904 | 1.306 | 5.066 | 1.732 | 134.038 | 0.1724 | 0.0779 | 26.167” 支持：表3中 ParkScene 完整模型在固定预算下的分配与质量数值。
- **[S18]** 附录D Decoding on the Recorded Trajectory 第2段 — “On an RTX 4080 SUPER, the specialized decoder reduces median end-to-end decoding time from 5.082 to 4.184 seconds, a 17.7% improvement, while adding only 505 bytes to the approximately 130 kB program.” 支持：沿相机轨迹的专用解码器在 Jockey 上把中位端到端解码时间从 5.082 秒降到 4.184 秒，程序仅增加 505 字节。
- **[S19]** §5 Conclusion and Future Work 第2段 — “For simplicity and consistency, VaC currently builds it without external vision models.” 支持：论文自述局限：当前不使用外部视觉模型构建3D代理。
- **[S20]** Impact Statement — “Synthesized details may misrepresent text or objects, so applications that require an exact record should retain the source.” 支持：论文自述局限：合成细节可能错误表示文本或物体，需要精确记录的应用应保留源视频。

**论文自述局限**

- 为简单与一致，VaC 目前不使用外部视觉模型构建3D代理，留有通过分割、深度估计或前馈3D重建改进代理的空间（§5）。
- 合成细节可能错误表示文本或物体，需要精确记录的应用应保留源视频；播放器应隔离不可信的场景程序（Impact Statement）。
- 论文提出未来方向：跨视频共享神经材质库、用3D代理引导扩散模型减少闪烁、改进代理本身（§5）。

**建议后续验证**

- 在更高码率区间（如 0.05 bpp 以上）、更高分辨率与更长视频上复现表1的 BD 指标，检验结论是否外推。
- 报告编码端时间、算力与 token 成本，并与 DCVC-RT、生成式编解码器的编码开销对比。
- 更换不同编码智能体或 LLM（如不同模型与推理强度），检验结果对智能体选择的敏感性。
- 针对文本、人脸等易失真内容设计定量忠实性指标，补充图4、图5的定性观察。
- 在需要自由视角或随机访问的场景中测试沿相机轨迹解码的专用解码器是否仍适用。


## 论文图表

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

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
