# SnapBack: Sharp Object Boundaries without Retraining the Depth Model

> 单篇精读 · SINGLE

**核心主张：**SnapBack 用图像与深度图学习边界归属，无需重训即可锐化多类深度模型边界。

- 作者：Donghun Ryu、Seokhyun Kim、Minhyeok Lee
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47022v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

深度图给每个像素记录到可见表面的距离，被用于新视角合成、背景虚化和视频插物等应用，这些应用都依赖准确的物体边界。论文指出，预测深度图在物体边界处常常是模糊的，尤其在多视图模型和机器人常用的低分辨率下；在三维中，这些边界像素会漂浮在物体与背景之间，形成所谓 flying pixels。

论文用马和谷仓的例子说明：深度图看起来合理，但把像素反投影到三维后，许多来自马边界的像素落在马后方的空处，因为预测深度在真实深度不连续处逐渐变化。图 2 进一步展示，沿穿过狗边界的一条像素线，真实深度一步跳变，而 VGGT 的深度跨多个像素变化，flying pixels 位于对数深度变化的 20% 到 80% 之间。

这个问题在多视图模型中很常见：它们一次处理多帧并联合估计深度与相机运动，但跨帧注意力代价高，因此工作在低分辨率，边界被平滑。论文值得读的地方在于，它不要求替换或重训深度模型，而是问：能否用一个只依赖低分辨率帧和其深度图的精化器，同时服务单图、多视图和视频模型，包括训练时没见过的模型。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于深度图后处理/边界精化这条线，具体任务是：给定一张低分辨率图像帧和某个冻结深度模型为它预测的深度图，输出一张更锐利、更高分辨率的深度图，且不改变、不重训原深度模型。

*任务设定：输入、输出与成功标准*

| 项目 | 材料中的设定 |
| --- | --- |
| 输入 | 低分辨率帧 I 与基础模型预测的深度图 L_b（论文用对数深度表示） |
| 输出 | 更高分辨率的深度图，分辨率与真值一致，用于评估 |
| 成功标准 | 边界 F1 与 photo recall 提升；整图 AbsRel 与 δ1 不因精化而变差；可跨单图、多视图、视频模型使用，包括未见模型 |
| 约束 | 基础深度模型保持冻结；SnapBack 逐帧处理，不强制时序一致性 |

论文把成功标准拆成两层：边界指标看边界是否更准，整图指标看是否保留基础模型的整体几何。它明确说 SnapBack 的目标是修正边界误差并保留基础模型的整体几何，而不是提升整图精度。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在两个地方。第一，为锐利边界专门设计深度模型，收益绑定在该模型上；如果因为多视图几何一致性等优势选了另一个模型，就得重训或加训练好的适配器。第二，已有精化器主要面向单图模型、深度传感器测量、有高分辨率图像时的几何模型，或头发与毛发等软边界；视频深度常来自多视图或视频模型且分辨率低，缺少一个只靠低分辨率帧和深度图就能跨模型工作的精化器。

**前作/既有路线及其局限**

- 为锐利边界设计深度模型（如 Depth Pro、Depth Pro 2、MoGe-2/3）：收益绑定该模型，换模型需重训或适配器。
- 单图深度精化器（SharpDepth、BetterDepth、MonoManiac 等）：主要针对单图模型，视频/多视图低分辨率场景未覆盖。
- 深度传感器或高分辨率图像引导的精化（Prompt Depth Anything、Prior Depth Anything、2K Retrofit）：依赖额外测量或高分辨率输入。
- 软边界精化（HairGuard）：针对头发等软边界，且论文指出其无公开代码，作者只能重实现。
- 经典滤波（联合双边上采样、引导滤波）：无需训练，但论文实测其边界 F1 低于 SnapBack。

> **缺口一句话**
>
> 缺少一个不重训基础模型、只靠低分辨率帧和其深度图、能同时锐化单图/多视图/视频模型边界的通用精化器。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的观察是：模糊的深度图在边界两侧往往仍保留两个表面的深度，而图像显示边界在哪里。单独看深度图不知道不连续处在哪里，单独看图像又有很多与深度无关的边缘（如画上去的图案）。两者结合后，剩下的问题是：对边界附近的每个像素，决定它属于哪一侧表面。这个决定对所有深度模型是相同的，尽管它们模糊边界的方式不同。

> **改动逻辑**
>
> 标准插值把两侧深度平均，产生漂浮像素；SnapBack 改为学习把边界附近像素“弹回”自己所属表面的深度，并在远离边界处保留基础深度。它改的是“边界像素归属”这个环节，而不是深度模型本身，所以能跨模型复用。

> **借力点、代价与适用边界**
>
> 借力点：冻结的 DINOv3 图像特征提供边界位置，基础深度提供两侧表面深度，U-Net 学习修正与上采样。代价：SnapBack 依赖基础深度中已保留的边界；论文明确说基础深度中完全缺失的边界大多仍然缺失。适用边界：逐帧处理，不强制时序一致性；目标主要是实体表面之间的边界，而非头发等软边界。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

SnapBack 精化冻结基础模型的输出。输入是低分辨率帧和基础模型为它预测的深度图（基础深度），输出是更高分辨率的深度图。第一阶段在帧的分辨率上修正深度，第二阶段学习上采样并保持边界两侧表面分离，最后在远离边界处回到基础深度。由于每帧单独处理，它可以和单图、多视图、视频模型组合。

*输入与输出*

| 项目 | 内容 |
| --- | --- |
| 输入 | 帧 I；基础模型预测的对数深度 L_b（重采样到 I 的尺寸）；冻结 DINOv3 ViT-B/16 特征 F |
| 输出 | 更高分辨率深度图，分辨率与真值一致 |
| 关键中间量 | 修正量 δ、特征图 Y、凸上采样权重 w_i、位移 Δ 与混合权重 β、回退权重 ω |

**操作步骤**

1. **步骤 1：低分辨率深度修正**：U-Net g 接收帧、减去中位数的对数深度、以及 DINOv3 特征，预测修正量 δ 和供第二阶段使用的特征图 Y；修正后的对数深度为 ℓ = L_b + δ。减去中位数使修正与深度尺度无关。
2. **步骤 2：凸上采样**：对输出像素 x，在其周围四个修正后像素的对数深度 v_1…v_4 上做加权和；权重由双线性权重 b_i 与网络预测的分数 s_i 经 softmax 得到，使 x 可以从自己一侧的像素取深度。分数 s_i 是偏移量的二次函数，系数由小卷积网络从 Y、帧和邻域深度差预测。
3. **步骤 3：位移采样**：加权平均仍落在四个深度范围内；当基础模型把边界模糊到多个像素时，四个值都可能位于两表面之间。位移步骤让像素从更远处（表面内部）取深度：D(x)=U(x)+β(x)(U(x+Δ(x))−U(x))，Δ 最大每方向 6 像素，β∈(0,1)。
4. **步骤 4：回到基础深度**：只在边界附近保留精化结果，其余位置恢复基础深度：D̂(x)=L̄_b(x)+ω(x)(D(x)−L̄_b(x))。ω 在边界附近为 1，短距离内降到 0；该步骤不学习，仅推理时使用。

**公式**

```text
U(x)=∑_{i=1}^{4} w_i v_i,  w_i = b_i exp(γ s_i) / ∑_j b_j exp(γ s_j)
```

**白话：**白话解释：输出像素 x 的深度是周围四个修正后像素深度的加权平均。b_i 是普通双线性权重，只依赖位置；s_i 是网络预测的分数，γ 控制权重变化快慢。若某个 s_i 远大于其他，U(x) 接近单个像素的深度；若所有 s_i 相等，就退化为双线性插值。

**公式**

```text
s_i = θ_i^⊤ (1, r_i^x, r_i^y, (r_i^x)^2, (r_i^y)^2, r_i^x r_i^y)
```

**白话：**白话解释：分数 s_i 是输出像素 x 与第 i 个输入像素之间偏移量 (r_i^x, r_i^y) 的二次函数，系数 θ_i 由小卷积网络从特征图 Y、帧和邻域深度差预测。因为分数是位置的函数，同一个网络可以产生不同输出尺寸的图。

> **贯穿例子：马与谷仓边界上的一个像素**
>
> 取图 3 中属于马脸的示例像素。基础模型在低分辨率下把马脸与背景之间的边界模糊了，该像素的插值基础深度更接近背景。第一阶段 U-Net 结合图像特征和深度图，预测修正量 δ，把该像素的深度拉向马脸一侧。第二阶段凸上采样让输出像素从马脸一侧的输入像素取权重，而不是平均两侧；若四个输入像素都落在两表面之间，位移步骤再从马脸内部更远处采样。最后，远离边界处用 ω 恢复基础深度，只有边界附近保留锐化结果。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：在五个合成视频数据集（Sintel、Monkaa、Spring、UnrealStereo4K、UrbanSyn，共 87 个序列）上评估边界，使用 Depth Pro 的边界 F1（十个阈值 1.05 到 1.25 的加权平均，边界偏一像素算错）；真实图像用 AM-2k、P3M-500、DIS5K 的前景掩码评估 photo recall；整图指标用 AbsRel 和 δ1，在 Sintel、Bonn、KITTI、NYUv2 上按前作协议评估。输入短边缩放到 240、360 或 480 像素，所有方法给相同帧和相同基础深度。基础模型包括 VGGT、π⁴、Depth Anything 3、MoGe-3 和 Depth Pro 2 H+。

*表 1 节选：360p 下各精化方法的边界 F1（同一帧与基础深度）*

| 方法 | VGGT | π⁴ | Depth Anything 3 | MoGe-3 | Depth Pro 2 H+ |
| --- | --- | --- | --- | --- | --- |
| No refinement | 6.5 | 7.6 | 9.8 | 17.1 | 18.9 |
| Prior Depth Anything | 14.5 | 16.3 | 16.5 | 18.7 | 18.2 |
| Prompt Depth Anything | 17.5 | 18.0 | 18.0 | 20.1 | 21.4 |
| MonoManiac | 6.7 | 7.2 | 7.6 | 8.5 | 9.0 |
| HairGuard† (A) | 14.1 | 15.1 | 16.0 | 18.2 | 18.3 |
| SnapBack (ours) | 21.9 | 23.3 | 23.2 | 24.8 | 25.7 |

数字解读：在 360p，SnapBack 把 VGGT 的 F1 从 6.5 提到 21.9，把 π⁴ 从 7.6 提到 23.3；对训练时未见过的 MoGe-3 和 Depth Pro 2 H+ 也分别提升 7.7 和 6.8 点。论文说它比第二好的方法（多为 Prompt Depth Anything）高 3.6 到 6.2 个 F1 点。整图指标上，δ1 变化最多 0.6 点，AbsRel 变化最多 .007，说明 SnapBack 保留基础几何但不提升它。

*表 2 节选：完整系统在 360p 的边界 F1、photo recall、AbsRel 与每帧耗时*

| 方法 | 参数量 (M) | ms | F1 | Photo | AbsRel |
| --- | --- | --- | --- | --- | --- |
| π⁴ | 331 | 62.8 | 10.4 | 2.6 | .095 |
| Depth Pro 2 H+ | 872 | 20.5 | 18.9 | 5.8 | .095 |
| π⁴ + SnapBack | 383 | 17.3 | 23.7 | 11.0 | .086 |
| Tuned π⁴ + SnapBack | 383 | 17.3 | 23.8 | 11.1 | .080 |

完整系统对比：π⁴ 加 SnapBack 在 360p 的 F1 为 23.7、每帧 17.3 ms，Depth Pro 2 H+ 为 18.9、20.5 ms；前者参数 383M，后者 872M，不到一半。论文说 π⁴ 加 SnapBack 在三个分辨率上平均边界更锐利、AbsRel 更低，但在 240p 更慢，且 Depth Pro 2 H+ 在 NYUv2、Bonn 的 240p/360p 和 KITTI 的 δ1 上更好。

> **读数字前先看条件**
>
> 这些数字是在相同帧、相同基础深度、相同输入分辨率下比较的；边界 F1 对一像素偏移算错，MonoManiac 因此吃亏（放宽到两像素容差后它仍落后 SnapBack 9.8 到 12.2 点）。Monkaa 和 Spring 属于 π⁴ 的训练数据，Monkaa 和 UrbanSyn 属于 Depth Pro 2 的训练数据，论文在补充材料中按数据集列出了结果。SnapBack 的 F1 是三次训练运行的均值，其他方法多为第一次运行。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持主结果：SnapBack 在所有五个基础模型和三个分辨率上提升边界 F1 与 photo recall；完整系统中 π⁴+SnapBack 以更少参数取得更高 F1 和更低 AbsRel。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **w/o learned upsampling（改用双线性插值）** ｜ 状态：已报告
  - 设置：移除学习上采样，用双线性插值替代
  - 结果：240p F1 从 19.5 降到 14.5，降 5.0 点；360p 从 23.3 降到 18.7
  - 判断：学习上采样是最大贡献项
- **w/o low-resolution inputs（训练时不用低分辨率输入）** ｜ 状态：已报告
  - 设置：训练时不把帧和基础深度下采样
  - 结果：240p F1 降到 14.9，降 4.6 点；360p 降到 20.6
  - 判断：低分辨率训练输入几乎同样重要
- **w/o smooth-error removal（不移除目标中的平滑误差）** ｜ 状态：已报告
  - 设置：训练目标不做 Eq. 6 的高斯平滑误差移除
  - 结果：240p F1 降到 17.3，降 2.2 点；360p 降到 21.1
  - 判断：移除平滑误差有贡献，约 1.5 到 2.4 点
- **w/o boundary loss** ｜ 状态：已报告
  - 设置：移除边界损失
  - 结果：240p F1 降到 18.0，降 1.5 点；360p 降到 21.6
  - 判断：边界损失有贡献
- **w/o image encoder（移除 DINOv3 特征）** ｜ 状态：已报告
  - 设置：不使用冻结图像编码器特征
  - 结果：240p F1 降到 17.1，降 2.4 点；360p 降到 20.7
  - 判断：图像特征有贡献
- **w/o convex upsampling** ｜ 状态：已报告
  - 设置：移除凸上采样步骤
  - 结果：240p F1 降到 18.4，降 1.1 点；360p 降到 22.1
  - 判断：凸上采样有贡献，但小于整个学习上采样
- **w/o displacement** ｜ 状态：已报告
  - 设置：移除位移采样步骤
  - 结果：240p F1 降到 19.2，降 0.3 点；360p 降到 23.2
  - 判断：位移平均贡献 0.3 点，论文说它也帮助最终模型
- **point refinement（第三级点精化）** ｜ 状态：已报告
  - 设置：在边界附近用 PointRend 式小网络重估选定像素
  - 结果：训练片段上 F1 更高，但照片上 recall 更低，因为产生许多额外边缘；SnapBack 因此省略该步骤
  - 判断：该组件被论文主动放弃，不是无效
- **时序一致性消融** ｜ 状态：未报告
  - 设置：SnapBack 逐帧处理，不强制时序一致性
  - 结果：材料未报告时序一致性消融实验
  - 判断：论文在局限中承认不强制时序一致性，但没有给出对应消融

分析：消融表 4 在四个基础模型（不含 VGGT）上、12k 迭代训练，报告三次运行的均值与标准差。论文总结：240p 下学习上采样贡献最大（5.0 点），低分辨率训练输入几乎同样重要（4.6 点），图像编码器、平滑误差移除和边界损失各贡献 1.5 到 2.4 点，位移平均 0.3 点。补充材料还报告：只用 π⁴ 深度训练的版本在 240p/360p 接近完整版，480p 略低；移除基础深度的常数空间偏移可得到 SnapBack 增益的 7% 到 17%，但 SnapBack 的 F1 变化最多 0.2 点。

**论文自述局限**

- SnapBack 逐帧处理，不强制时序一致性。
- 基础模型漏掉的边界大多仍然缺失；SnapBack 依赖基础深度中已保留的边界。
- 论文在结论中说，缺失边界仍是主要开放问题，相邻帧可能提供缺失证据并稳定时序深度。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- SnapBack 无需重训基础模型，即可锐化单图、多视图和视频深度模型的边界，包括训练时未见过的模型和专为锐利边界设计的模型。
- 在相同帧和相同基础深度下，SnapBack 在五个基础模型和三个分辨率上取得最高边界 F1 和 photo recall，平均超过近期精化器。
- π⁴ 加 SnapBack 在低分辨率视频上平均边界更锐利、AbsRel 更低，参数不到 Depth Pro 2 H+ 的一半。
- SnapBack 保留基础模型的整体几何：整图 δ1 变化最多 0.6 点，AbsRel 变化最多 .007。

**结论成立的条件**

- 基础深度在边界处仍保留两侧表面的深度；完全缺失的边界大多无法恢复。
- 比较是在相同帧、相同基础深度、相同输入分辨率下进行；边界 F1 对一像素偏移算错。
- 训练数据为七个合成数据集的 2,796 个片段，评估用五个合成视频数据集和真实照片/室内深度数据。
- SnapBack 逐帧处理，不保证时序一致性；目标主要是实体表面边界。

**仍不确定或未覆盖的部分**

- 基础深度中完全缺失的边界：论文报告 π⁴ 在 480p 缺失 37% 的边界，SnapBack 只恢复其中 38%。
- 时序一致性没有消融实验，论文只把它列为局限和未来方向。
- 软边界（如头发）不是主要目标；HairGuard 的对比依赖作者重实现，且其无公开代码。
- 部分数据集属于基础模型训练数据，论文在补充材料中按数据集列出结果，但主表未区分。
- 整图精度不提升：SnapBack 保留基础几何，不修正整块物体深度错误。

> **带走一句话**
>
> SnapBack 把边界锐化变成“每个边界像素属于哪一侧表面”的通用决策，一次学习即可跨深度模型复用，但它只能恢复基础深度中仍保留的边界。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 第 1 段 — “At 360p, the F1 of VGGT rises from 6.5 to 21.9 and that of $\pi^{4}$ from 7.6 to 23.3.” 支持：SnapBack 在 360p 显著提升 VGGT 和 π⁴ 的边界 F1。
- **[S2]** §4.2 第 1 段 — “Of these, MoGe-3 and Depth Pro 2 H+, both designed for fine detail, gain 7.7 and 6.8 points.” 支持：SnapBack 对训练时未见过的、专为细节设计的模型也有效。
- **[S3]** §4.4 第 1 段 — “At 360p, its F1 is 23.7 at 17.3 ms per frame, compared with 18.9 at 20.5 ms for Depth Pro 2 H+” 支持：完整系统中 π⁴+SnapBack 在 360p 的 F1 更高且更快。
- **[S4]** §4.2 第 2 段 — “Averaged over the four datasets, $\delta_{1}$ changes by at most 0.6 points and AbsRel by at most .007 for any base model and resolution.” 支持：SnapBack 保留基础模型的整体几何，不提升整图精度。
- **[S5]** §4.6 第 1 段 — “At 240p, the learned upsampling contributes most: with bilinear interpolation instead, F1 drops by 5.0 points.” 支持：消融中学习上采样是最大贡献项。
- **[S6]** §4.6 第 1 段 — “Training on low-resolution inputs is almost as important (4.6 points).” 支持：低分辨率训练输入几乎同样重要。
- **[S7]** §4.7 Limitations — “SnapBack processes each frame separately and does not enforce temporal consistency. Most boundaries missed by the base model stay missing.” 支持：论文自述局限：不强制时序一致性，基础模型漏掉的边界大多仍缺失。
- **[S8]** §4.5 第 2 段 — “For $\pi^{4}$ at 480p, the base depth retains 63% of the boundaries, and SnapBack preserves 97% of them (Fig. 8).” 支持：SnapBack 保留基础深度中已存在的边界，但缺失边界只能部分恢复。
- **[S9]** §4.3 第 1 段 — “It outperforms the second-best method, mostly Prompt Depth Anything, by 3.6 to 6.2 F1 points.” 支持：SnapBack 在精化方法对比中领先第二好方法 3.6 到 6.2 个 F1 点。
- **[S10]** §4.4 第 1 段 — “$\pi^{4}$ with SnapBack has on average sharper boundaries than Depth Pro 2 H+ at all three resolutions, with less than half the parameters.” 支持：π⁴+SnapBack 以不到一半参数在三个分辨率上平均边界更锐利。

**论文自述局限**

- SnapBack 逐帧处理，不强制时序一致性。
- 基础模型漏掉的边界大多仍然缺失；SnapBack 依赖基础深度中已保留的边界。
- 论文在结论中指出，缺失边界仍是主要开放问题，相邻帧可能提供缺失证据并稳定时序深度。

**建议后续验证**

- 在基础深度完全缺失边界的场景中，验证相邻帧或时序信息能否补足 SnapBack 的输入。
- 在真实机器人视频流上验证 240p/360p/480p 的边界 F1、photo recall 与每帧耗时，尤其是 240p 下 π⁴+SnapBack 比 Depth Pro 2 H+ 慢的情况。
- 验证 SnapBack 与不同基础模型组合时的时序一致性，以及逐帧处理在视频中是否产生闪烁。
- 在软边界（头发、毛发）和透明物体上验证 SnapBack 的适用边界，因为论文主要针对实体表面边界。
- 复现 HairGuard 对比时注意其无公开代码，作者使用重实现版本；建议用官方实现复核。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47022/fig-01.png)

*图 1：Figure 2 : Depth along one line of pixels that crosses the boundary of a dog, relative to the depth of the dog. The true depth changes in one step, the depth of VGGT over several pixels. Flying pixels (orange) lie at 20 to 80% of the change in log depth. With SnapBack, the change is steeper and one flying pixel remains. Frame from Spring [ 59 ] at 360p. ｜ 出处：https://arxiv.org/html/2612.47022v1/line.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47022/fig-02.png)

*图 2：Figure 3 : Overview of SnapBack. SnapBack corrects the depth $L_{b}$ of an existing model at low resolution and then computes a higher-resolution map in two steps. The middle row shows the marked region from the side after each step. Each pixel is a small tile at its predicted depth, and flying pixels between the face and the background are orange. The bottom row shows the depth of one example pixel, which belongs to the face. The return to the base depth is not shown. Frame from Spring [ 59 ] , base depth from $\pi^{4}$ at 240p. ｜ 出处：https://arxiv.org/html/2612.47022v1/figures/snap/ov2_fed.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47022/fig-03.png)

*图 3：Figure 4 : Depth of a real video frame [ 86 ] at 360p before and after SnapBack. Bottom: marked region with its own color range. ｜ 出处：https://arxiv.org/html/2612.47022v1/realclip.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47022/fig-04.png)

*图 4：Figure 5 : Five depth models before (top) and after SnapBack (bottom) at 360p in the marked region. The first and last columns also show the entire frame. Frame from Spring [ 59 ] . ｜ 出处：https://arxiv.org/html/2612.47022v1/five_models.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47022/fig-05.png)

*图 5：Figure 6 : Refinement of the same base depth , predicted by $\pi^{4}$ at 360p, and Depth Pro 2 H+ for comparison (DA: Depth Anything; † : our reimplementation, trained on our data). The second rows enlarge the marked regions. Frames from Spring [ 59 ] and Sintel [ 11 ] . ｜ 出处：https://arxiv.org/html/2612.47022v1/qualitative.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
