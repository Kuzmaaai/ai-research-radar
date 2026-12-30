# Imagine a World with an Evolving Panoramic Memory

> 单篇精读 · SINGLE

**核心主张：**用可演化的全景记忆把前馈重建与多视图扩散生成闭环，支持稀疏照片生成、扩展与修订3D场景。

- 作者：Sibo Wu、Binbin Huang、Shenhan Qian、Huachen Gao、Anpei Chen
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47188v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

前馈重建模型已经能从少量无位姿照片恢复高保真3D场景，但覆盖范围受限于照片实际看到的区域。多视图与视频扩散模型可以合成额外视角，把生成式重建扩展到未观测区域，并支持渐进式场景探索。问题在于：生成出来的场景往往还要被继续探索或被用户修改，因此生成内容必须保持“可改”。论文要回答的是：如何协调重建与生成，在保留场景外观和几何的同时，支持后续修订与扩展。

这篇论文值得读的地方在于它把“记忆”做成了连接两个模型的接口：记忆不是隐变量，而是一小组带位姿的全景图。全景图每个视角覆盖所有方向，几个不同相机中心又提供视差和互补可见性，因此用很少的图像就能获得广覆盖；同时保留图像本身，就保留了后续轮次的外观上下文。这个设计直接针对“生成内容需要被新观测纠正”和“用户编辑需要传播到其他视角”两类现实需求。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于生成式3D重建与场景生成这条线，具体任务设定是：给定静态场景的少量无位姿透视照片，重建一个可探索的3D高斯场景，并在新观测到来或探索继续时修订、扩展该场景。成功标准包括新视角合成质量、几何覆盖完整性，以及新照片能否纠正此前生成的内容。

*任务输入、输出与成功标准*

| 项目 | 内容 |
| --- | --- |
| 输入 | 少量无位姿透视照片（实验用3/6/9张）；后续轮次可加入新拍摄或编辑过的照片 |
| 输出 | 可探索的3D高斯场景；以及作为中间记忆的一小组带位姿全景图 |
| 成功标准 | 新视角PSNR/SSIM/LPIPS、几何Precision/Recall/F-score、新观测后原全景的指标提升 |
| 约束 | 更新复用两个模型，不做逐场景优化；生成器不接收完整照片历史 |

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在两个地方。第一，用透视视角覆盖大场景可能需要超过生成器一次能联合合成的图像数量；分别生成的视角之间不一致，再加上相机估计误差，重建时会出现分层表面和漂浮物。第二，多视图全景方法虽然单视角覆盖更广，但探索会暴露早期补全内容的不一致，而固定的历史视角无法修正这些错误；用户编辑一个渲染视角后，也期望改动传播到其他视角，这要求存储的全景图能够被更新。

**前作路线与局限**

- 前馈重建（DUSt3R、MASt3R、VGGT等）：能从无位姿图像预测几何，但覆盖受限于输入照片观测到的区域。
- 生成式重建（ReconFusion、CAT3D、ViewCrafter、GEN3C、GenFusion等）：用扩散先验补全未观测区域，但用透视视角覆盖大场景可能超出生成器的联合帧预算；迭代管线中重建误差会跨轮传播。
- 全景与持久场景生成（Stepper、PanoWorld、Pano2World、EvoWorld、WorldMem等）：全景提供广覆盖，但固定历史视角难以修正早期补全的不一致；部分方法侧重编辑驱动的记忆失效，而非观测驱动的联合修订。

> **缺口一句话**
>
> 现有方法缺少一种既能保留场景外观上下文、又允许已有内容被新观测或编辑联合改写的记忆；透视视角受生成器帧预算限制，固定历史视角又无法修正早期补全错误。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“记忆的形态与更新方式”，而不是改生成器或重建器的骨干。记忆被定义为一小组带位姿的全景图：每个全景覆盖所有方向，不同相机中心提供视差和互补可见性。这样用很少的图像就能获得广覆盖，使“选中若干已有视角 + 新增若干视角”可以放进生成器有限的联合视图预算里一起生成。保留全景图作为图像，而不是只保留隐状态，就保留了后续轮次的外观上下文。

> **改动逻辑**
>
> 关键不是“生成更多视角”，而是让已有视角和新增视角在同一轮里联合预测：新观测到来时，与观测重叠的全景被选中重新生成，同时生成额外全景，未选中的保持不变。这样旧内容可以被新证据改写，而不是强迫新视角去迁就旧错误。

> **借力点、代价与适用边界**
>
> 借力点是两个模型都支持透视、全景和混合输入：重建模型把照片和全景统一到共享3D坐标系，生成器用逐像素Plücker射线和投影标志处理混合投影。代价是训练需要覆盖四种透视–全景组合，且生成器仍受联合帧预算限制（训练时每样本最多20帧，含输入和目标）。适用边界是静态场景、以室内为主；论文自述训练主要用室内场景，因为带标注的室外全景稀缺。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法由两个可复用模型组成：前馈重建模型 R 和多视图扩散模型 D_θ。记忆 C_t 是一组带位姿的等距柱状全景图。给定初始照片，R 估计相机、深度和初始高斯场景，渲染到全景目标相机得到颜色和置信度图，D_θ 以照片为外观条件联合生成初始全景记忆 C_0；再把 C_0 和已知相机送入 R 得到可渲染场景 G_0。后续轮次中，新照片与历史照片一起送入 R 得到条件场景 G_t^cond，渲染条件只保留被照片支持的区域，D_θ 联合预测被选中全景的替换和新增全景，更新记忆后再由 R 转成新的高斯场景。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 初始化 | 无位姿透视照片 | 初始全景记忆 C_0；可渲染高斯场景 G_0 |
| 观测驱动更新 | 新照片 + 历史照片 + 保留全景 | 更新后的记忆 C_{t+1}；新高斯场景 G_{t+1} |
| 纯扩展 | 保留全景（无新照片） | 修订/新增全景；新高斯场景 |

**操作步骤**

1. **初始化记忆**：R 从初始照片估计相机、深度和初始高斯场景；在若干全景目标相机处渲染颜色和置信度图；D_θ 以照片为条件联合生成全景，形成 C_0；再用 R 把 C_0 转成 G_0。
2. **重建观测**：新照片到来时，与之前保留的透视照片一起送入 R，估计几何和相机，得到条件场景 G_t^cond。生成的全景不参与这一步，避免把早期补全当作观测几何。
3. **构造渲染条件**：在目标相机处渲染 G_t^cond，只保留对应3D点至少在一张参考照片中可见、且投影深度与照片预测深度一致的像素；其余像素在颜色和置信度图中都掩掉。
4. **联合预测与替换**：D_θ 以保留全景和新照片为源图像，联合预测所有目标视角；已有相机处的预测替换被选中的全景，新增相机处的预测扩展记忆，未选中的全景保持不变。
5. **重建新记忆**：用同一个 R 把更新后的记忆和相机转成新的高斯场景；全景继续作为下一轮的外观上下文。

**公式**

```text
$\mathcal{C}_{t}=\{(P_{t,k},\pi_{t,k})\}_{k=1}^{K_{t}}$
```

**白话：**白话解释：第 t 轮的记忆 C_t 是 K_t 个全景图 P 及其相机 π 的集合；k 是索引。记忆不是隐向量，而是带位姿的图像列表。

**公式**

```text
$\widehat{\mathcal{V}}_{t}=\mathcal{D}_{\theta}(\mathcal{S}_{t};\,\Pi_{t},\,\mathcal{F}_{t})$
```

**白话：**白话解释：生成器 D_θ 以源图像–相机对 S_t 为条件，在目标相机 Π_t 处、用渲染条件 F_t（掩码颜色图和置信度图）联合预测所有目标视角 V̂_t。目标相机是输入，不是预测。

**公式**

```text
$\mathcal{C}_{t+1}=(\mathcal{C}_{t}\setminus\mathcal{C}_{t}^{\mathrm{sel}})\cup\widehat{\mathcal{V}}_{t}$
```

**白话：**白话解释：新记忆等于旧记忆去掉被选中的条目 C_t^sel，再并上本轮预测 V̂_t；未选中的全景原样保留。

> **贯穿例子：四张照片初始化两张全景，再用四张新照片修订**
>
> 假设场景是 HABI-12K 中的一个室内房间。第一轮：四张透视照片送入 R，得到初始高斯场景；在选定的两个全景相机处渲染颜色和置信度图；D_θ 以四张照片为外观条件，联合生成两张全景，形成 C_0；R 把 C_0 转成 G_0。第二轮：四张互补的新照片到来，与之前四张照片一起送入 R 得到 G_1^cond；在两张原全景相机和两个新增全景相机处渲染，只保留被八张照片共同支持的区域；D_θ 以保留的两张全景和四张新照片为源，联合预测四个目标视角；两个原相机处的预测替换旧全景，两个新增相机处的预测扩展记忆；R 再把更新后的记忆转成 G_1。论文在10个 HABI-12K 场景上报告，同一批20张原全景的 WS-PSNR 从14.29升到18.53 dB。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：场景生成在 ScanNet++ 的50个语义测试场景和 Replica 的8个扫描上进行，每个场景用最远点采样选9张输入图，前3张和前6张构成嵌套子集，其余视角作为目标。对比三类基线：前馈重建（DA3、WorldMirror 2.0）、生成式视角合成（SEVA、AnyRecon）、生成式修复（ArtiFixer、Difix3D）。指标包括 PSNR/SSIM/LPIPS 和5 cm阈值下的几何 Precision/Recall/F-score。

*稀疏视角场景生成（Table 1 节选，3输入）*

| 数据集/方法 | Prec.↑ | Rec.↑ | F↑ | PSNR↑ | SSIM↑ | LPIPS↓ |
| --- | --- | --- | --- | --- | --- | --- |
| ScanNet++ / DA3 | 9.3 | 46.3 | 15.1 | 12.78 | 0.597 | 0.576 |
| ScanNet++ / WorldMirror 2.0 | 26.3 | 40.5 | 31.1 | 11.16 | 0.493 | 0.549 |
| ScanNet++ / SEVA | 13.0 | 49.1 | 20.2 | 13.21 | 0.594 | 0.540 |
| ScanNet++ / AnyRecon | 10.0 | 43.3 | 15.9 | 12.69 | 0.602 | 0.571 |
| ScanNet++ / ArtiFixer | 13.5 | 45.3 | 20.4 | 12.75 | 0.600 | 0.547 |
| ScanNet++ / Difix3D | 25.8 | 38.2 | 29.9 | 10.67 | 0.448 | 0.570 |
| ScanNet++ / GenFusion360 | 43.4 | 59.3 | 49.7 | 15.64 | 0.676 | 0.506 |
| Replica / DA3 | 12.3 | 33.9 | 17.5 | 15.08 | 0.677 | 0.504 |
| Replica / WorldMirror 2.0 | 31.3 | 33.3 | 32.1 | 12.68 | 0.538 | 0.494 |
| Replica / SEVA | 9.6 | 50.7 | 16.0 | 12.46 | 0.580 | 0.541 |
| Replica / AnyRecon | 6.4 | 44.6 | 11.2 | 14.27 | 0.641 | 0.513 |
| Replica / ArtiFixer | 17.0 | 48.0 | 24.2 | 15.55 | 0.665 | 0.477 |
| Replica / Difix3D | 33.6 | 36.1 | 34.6 | 13.04 | 0.550 | 0.462 |
| Replica / GenFusion360 | 51.3 | 62.3 | 56.1 | 19.00 | 0.756 | 0.438 |

数字解读：在3输入设置下，GenFusion360 在 ScanNet++ 上 PSNR 15.64 dB，比最强基线 SEVA 的13.21高2.4 dB；F-score 49.7，比最强基线 WorldMirror 2.0 的31.1高18.6个百分点。在 Replica 上 PSNR 19.00 dB，比最强基线 ArtiFixer 的15.55高3.5 dB；F-score 56.1，比最强基线 Difix3D 的34.6高21.5个百分点。论文报告在全部六种设置中 PSNR 最高、F-score 和 recall 最高；6输入和9输入下 PSNR 增益分别为 ScanNet++ 2.4/1.6 dB、Replica 2.1/1.0 dB。

> **读数字前先看条件**
>
> 这些分数衡量的是完整“生成–重建”管线：最终高斯场景只由生成的全景和指定相机重建，输入照片不参与最终重建。几何分数在 CUT3R 式对齐后、5 cm阈值下计算，且所有方法共享同一输入和目标视角池。此外，稀疏视角生成实验向扩散模型提供了由视觉语言模型从输入照片自动生成的场景描述，并提供了输入相机位姿和内参；记忆更新实验则使用空文本条件。因此这些数字不能直接外推到无位姿、无文本条件的设定。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“全部六种设置 PSNR 最高”的结论；S2 支持3输入下 recall 提升幅度；S3 支持“最终重建不使用输入照片”这一实验条件。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **渲染条件（掩码RGB渲染 + 对齐置信度图）** ｜ 状态：已报告
  - 设置：HABI-12K，4–12张透视输入，每场景两个全景目标，同一模型权重、源视角、目标位姿和初始噪声；去掉掩码RGB渲染及其置信度图。
  - 结果：PSNR 从16.80降到14.22 dB，LPIPS 从0.3515升到0.4805，FAED 从1.9308升到2.7477。
  - 判断：渲染条件是主要增益来源，去掉后外观质量明显下降。
- **文本条件** ｜ 状态：已报告
  - 设置：同上设置；文本条件替换为编码后的空字符串。
  - 结果：PSNR 从16.80降到16.67 dB，LPIPS 从0.3515升到0.3541，FAED 从1.9308升到2.0220。
  - 判断：文本条件影响较小，主要影响感知分布指标 FAED。
- **观测支持的渲染条件（可见性+深度一致性掩码）** ｜ 状态：材料缺失
  - 设置：材料未提供去掉该掩码的对照实验；正文只描述了该机制。
  - 结果：材料未报告。
  - 判断：无法从现有材料判断该掩码的独立贡献。
- **全局高斯头（锚点聚合 vs 逐像素高斯）** ｜ 状态：未报告
  - 设置：材料描述了全局高斯头的设计，但未提供与逐像素高斯预测的对照消融。
  - 结果：材料未报告。
  - 判断：无法从现有材料判断该组件的独立贡献。
- **联合修订 vs 固定历史视角** ｜ 状态：未报告
  - 设置：论文将联合修订作为核心主张，但材料未提供“只生成新视角、不修订旧全景”的对照实验。
  - 结果：材料未报告。
  - 判断：联合修订的必要性目前由设计论证和更新前后对比支持，缺少直接消融。

分析：消融显示渲染条件贡献最大，文本条件贡献较小。更新实验（Table 2）显示，加入四张新照片后，同一批20张原全景的 WS-PSNR 从14.29升到18.53 dB，SSIM 从0.5507升到0.6646，LPIPS 从0.4693降到0.3101，说明新观测确实能纠正已有生成内容。附录 G 的三轮更新显示，全全景 PSNR 每轮上升，三轮后提升1.47 dB，20个场景全部改善；但初始可见区域的 PSNR 在第一轮更新后达到18.28 dB，最终为17.91 dB，仅比初始化高0.11 dB，说明修订主要改善新观测覆盖的区域，对已见区域的保持接近饱和。全景作为重建上下文也更紧凑：六张全景达到32张透视图的 PSNR（21.52 vs 21.48 dB），只用37.5%的输入 token。

**论文自述局限**

- 训练主要使用室内场景，因为带深度和位姿标注的室外全景稀缺。
- 模型在重建和渲染上表现出一定的室外泛化，但论文未系统评估室外场景。
- 未来工作计划用渲染损失或其他自监督目标扩展到无真值位姿的室外全景视频。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 用一小组带位姿全景图作为可演化记忆，可以连接前馈重建与多视图扩散生成，且更新复用两个模型、不做逐场景优化。
- 在 ScanNet++ 和 Replica 的3/6/9输入设置下，生成–重建管线取得最高 PSNR 和最高几何 F-score/recall。
- 新照片可以纠正此前生成的全景：10个 HABI-12K 场景上原全景 WS-PSNR 从14.29升到18.53 dB。
- 全景是紧凑的重建上下文：六张全景达到32张透视图的 PSNR，只用37.5%的输入 token。
- 重建模型在2/4/8张无位姿全景上取得最高位姿 AUC 和法向一致性，以及最低点云精度/完整性误差。

**结论成立的条件**

- 场景是静态的；训练数据以室内为主。
- 稀疏视角生成实验提供了输入相机位姿和内参，并使用了自动生成的场景描述文本。
- 几何分数依赖 CUT3R 式对齐和5 cm阈值，且所有方法共享同一输入/目标视角池。
- 记忆更新实验使用空文本条件、固定随机种子，并在 HABI-12K 的10个场景上评估。
- 生成器受联合帧预算限制：训练时每样本最多20帧（含输入和目标）。

**仍不确定或未覆盖的部分**

- 缺少“只生成新视角、不修订旧全景”的直接消融，联合修订的独立贡献未被量化。
- 缺少观测支持渲染掩码和全局高斯头的独立消融。
- 室外场景只有定性泛化观察，没有系统评估。
- 用户编辑传播只在图3中定性展示，材料未报告编辑场景的定量指标。
- 三轮更新中初始可见区域 PSNR 仅比初始化高0.11 dB，长期多轮更新的保持能力仍需验证。

> **带走一句话**
>
> GenFusion360 的核心不是生成更多视角，而是把全景图当作可被联合改写的记忆：新观测到来时，旧全景和新全景一起重新生成，从而让生成内容保持可纠正。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 第2段 — “The generated scenes achieve the highest PSNR in all six settings and the highest SSIM in five.” 支持：主结果中“全部六种设置 PSNR 最高”的结论。
- **[S2]** §4.2 第3段 — “With three input images, recall exceeds the strongest baseline by 10.2 percentage points on ScanNet++ and 11.6 on Replica.” 支持：3输入设置下 recall 提升幅度的数字解读。
- **[S3]** §4.2 第1段 — “input photographs are not reused in this final reconstruction” 支持：“最终重建不使用输入照片”这一实验条件。
- **[S4]** §4.3 表2 — “Updating improves WS-PSNR from 14.29 to 18.53 dB and SSIM from 0.5507 to 0.6646” 支持：新观测纠正已有生成内容的定量结果。
- **[S5]** §4.3 第1段 — “Six panoramas match the PSNR of 32 perspective images (21.52 vs. 21.48 dB) using only 37.5% of their input tokens” 支持：全景作为紧凑重建上下文的结论。
- **[S6]** 附录 H 表S4 前文 — “Removing the rendering condition reduces PSNR by 2.58 dB and increases LPIPS from 0.3515 to 0.4805.” 支持：渲染条件消融的主要增益结论。
- **[S7]** 附录 H 表S4 前文 — “Removing text has a smaller effect, reducing PSNR by 0.13 dB and increasing RGB-FAED from 1.9308 to 2.0220.” 支持：文本条件消融影响较小的结论。
- **[S8]** §5 Limitations and future work — “Training mainly uses indoor scenes because annotated outdoor panoramas are scarce.” 支持：论文自述的训练数据局限。
- **[S9]** 附录 G Results — “PSNR in the initially visible region peaks at 18.28 dB after the first update and ends at 17.91 dB, 0.11 dB above initialization.” 支持：多轮更新中初始可见区域接近饱和的分析。
- **[S10]** §4.1 Implementation details — “For sparse-view scene generation, we additionally condition the diffusion model on a scene description automatically generated from an input photograph by a vision-language model.” 支持：稀疏视角生成实验使用了自动生成的场景描述文本这一条件。

**论文自述局限**

- 训练主要使用室内场景，因为带深度和位姿标注的室外全景稀缺。
- 模型在重建和渲染上表现出一定的室外泛化，但论文未系统评估室外场景。
- 未来工作计划用渲染损失或其他自监督目标扩展到无真值位姿的室外全景视频。

**建议后续验证**

- 在无输入相机位姿、无场景描述文本的条件下复现稀疏视角生成实验，检验主结果对位姿和文本条件的依赖程度。
- 补充“只生成新视角、不修订旧全景”的对照实验，量化联合修订的独立贡献。
- 补充去掉观测支持渲染掩码（可见性+深度一致性）的消融，检验该机制对修订质量的影响。
- 在室外场景和更长更新轮次（超过三轮）上评估记忆保持与修订能力，特别是初始可见区域的 PSNR 是否持续饱和或退化。
- 对用户编辑传播场景报告定量指标，而不仅限于定性展示。


## 论文图表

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

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
