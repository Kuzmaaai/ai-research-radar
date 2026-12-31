# Frame-of-Reference Collapse: FoR-Aware Text-to-Image Generation via Frame-Decoupled Contrastive Caption Optimization

> 单篇精读 · SINGLE

**核心主张：**用帧解耦对比字幕优化放大扩散去噪器中的弱方向信号，缓解参考系坍缩

- 作者：Juncheng Zhou、Yizhuo Jia、Zexuan Yan、Yicheng Bao、Kunquan Li、Yuxiang Shen、Xueheng Li、Zhenkun Gao
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47005v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

文本到图像扩散模型已经能较精确地控制画面布局，但当提示词用“主体自身的左/右”来描述方向时，模型会系统性地把主体内在参考系（Frame of Reference, FoR）坍缩到相机画面坐标系。论文在六个主流 T2I 模型上做了受控最小对实验：当主体背对相机、内在左右与画面左右一致时，模型左右准确率为 88%–98%；当主体面向相机、两个参考系相反时，80.3%–97.8% 的生成把内在“左”放到了画面左侧。即使明确要求模型“从主体自身参考系理解方向”，准确率也只有 3%–8%。

这个问题值得读，是因为它同时暴露了评测与训练两端的缺口：现有空间 T2I 基准大多只测相机坐标系，而近期参考系基准只覆盖单个刚性锚点的外部放置，缺少人体解剖绑定和多人物场景；同时，通用多模态大模型本身也常混淆内在与相机参考系，不能直接当作可靠的字幕生成器或裁判。论文因此先建几何落地的多帧数据集与 FoR-Bench，再通过去噪边际探针定位“方向信号为何被 SFT 淹没”，最后在扩散训练内部放大该信号。

> **证据：**[证据 S1] [证据 S2] 支持背景中的核心观察：参考系坍缩在主流模型中普遍存在，且显式指令几乎无效。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

论文属于“文本到图像生成中的空间参考系理解与对齐”这条线，任务设定是：给定包含方向性语言的自然语言提示（可能混合相机帧与主体内在帧），生成一张图像，使方向词按正确的参考系绑定到画面位置或人体部位。成功标准不是“画面好看”，而是图像级严格通过率：所有要求的方向约束、朝向约束和属性绑定同时成立。

*任务输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 英文或中文提示词，包含相机帧方向（如“画面左侧的人”）和/或主体内在帧方向（如“她的右手”“面向相机的车左侧”） |
| 输出 | 一张生成图像，其中方向词按提示指定的参考系落地 |
| 成功标准 | Strict：图像级所有必需条件同时通过；Position：方向约束级满足率；Orientation：请求朝向的遵循率；Collapse：内在帧冲突提示上发生相机帧绑定错误的比例 |
| 评测范围 | FoR-Bench 的 1,000 条双语提示：Anatomical Binding 640 条、Spatial Relations 360 条 |

论文还区分了“朝向渲染正确”与“方向绑定正确”：评测时先看实际渲染出的主体朝向，再检查内在放置是否相对于该朝向正确，并把对请求朝向的遵循单独计分。这样可以把空间绑定错误与朝向失败解耦，避免把“画对了朝向但绑错了左右”误判为朝向问题。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个环节。第一，评测端：多数空间 T2I 基准只测相机坐标系，近期参考系基准又只覆盖单个刚性锚点的外部放置，缺少人体解剖绑定、多人物和混合参考系场景。第二，数据端：用现成 MLLM 生成或判断方向描述不可靠，论文的附录诊断显示，六个字幕模型在同一批 600 张图上普遍出现解剖左右错误，例如 Qwen2.5-VL-72B 在正面英文描述中条件正确率 97.8%，但背面只有 3.4%。第三，训练端：即使有了几何落地的多帧数据，标准 SFT 在内在帧与相机帧冲突时收益有限；论文的去噪边际探针发现，交换方向词只让全图去噪损失变化 0.3%–0.6%，超过 99% 的 SFT 损失被全局重建主导，方向信号被淹没。

**既有路线及其局限**

- 相机帧空间控制（边界框、布局、深度图）：能精确控制画面坐标，但方向和评测几乎只在观察者中心相机帧内，不处理主体内在参考系。
- 参考系基准与提示改写（FoR-T2I、GenSpace 等）：揭示了坍缩现象，但缓解手段多为免训练提示改写、测试时潜变量编辑或刚性物体 3D 朝向控制，未在扩散训练内部解决。
- 通用 MLLM 字幕/裁判：本身默认相机视角，在主体内在视角下接近随机，且常反转人体解剖左右，不能直接提供可靠监督。
- 负字幕/偏好优化（如 TPO）：在同一图像上交换空间词构造硬负例，但不区分参考系、在全图全时间步扰动，导致跨帧干扰和相机帧捷径，空间对齐提升有限。

> **缺口一句话**
>
> 现有方法要么只在相机帧里做空间控制，要么用不区分参考系的负字幕在全图全时间步扰动；缺的是“按参考系解耦、在方向信号真正集中的局部区域和高噪声时间窗内放大弱信号”的训练机制。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文没有去改文本编码器、提示模板或推理时的潜变量编辑，而是把改动放在扩散去噪器的训练目标上。理由来自探针：方向词交换对全图去噪损失的影响只有 0.3%–0.6%，但在目标身体部位及其对称区域的局部框内升到 1.0%–1.5%，并在高噪声结构形成窗口 σ∈[0.65,0.93]（t∈[150,550]）达到峰值。既然信号弱但位置和时间集中，最直接的杠杆就是在训练时构造反事实负字幕，把正负字幕的去噪误差差拉到一个边际之上，并且只在信号集中的区域和时间窗施加。

> **改动逻辑**
>
> 不是“再加更多 SFT 数据”，而是把方向词变成可对比的监督信号：同一图像、同一噪声、同一时间步下，只翻转一个参考系内的方向词，形成正交硬负例；再用局部掩码和高噪声时间窗把对比损失聚焦到探针指出的敏感区域。这样既放大弱信号，又避免把内在镜像规则错误地泛化到相机帧描述。

> **借力点、代价与适用边界**
>
> 借力点是方向词天然成对（左↔右、前↔后），无需生成负图像即可构造最小反事实；代价是每对需要额外一次负字幕前向，论文用单图顺序反传把峰值显存控制在 SFT 的 1.09 倍，但步时从 0.98 s/step 增至 5.00 s/step。适用边界：当前只在 Qwen-Image-2512 一个扩散骨干、规范平视朝向下验证；训练混合中人体解剖绑定占 86%，外部物体关系只占 14%，因此定向锚点放置的残余坍缩仍较高。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分三层：先用几何落地框架构建多帧训练数据和 FoR-Bench；再用去噪边际探针确认方向信号弱且局部化；最后提出帧解耦对比字幕优化（Frame-Decoupled Contrastive Caption Optimization），在 SFT 之后继续训练 4,000 步。下面按输入到输出讲清训练时到底做了什么。

*方法输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 数据构建 | 合成图像、实体框、2D 人体姿态关键点、3D 朝向与深度估计 | 约 198K 图像、213K 英文多帧图像-字幕对；FoR-Bench 1,000 条双语提示 |
| SFT | 多帧图像-字幕对 | Qwen-Image-2512 的 SFT 检查点（1 epoch，6,646 步） |
| 对比优化 | SFT 检查点、正字幕 c+、帧解耦负字幕 c_intr^- 与 c_cam^-、局部掩码 M、高噪声时间窗 | 最终模型；FoR-Bench Strict 62.00% |

**操作步骤**

1. **步骤 1：几何落地与数据构建**：用边界框定位主体和目标，用 2D 人体姿态关键点提供解剖索引，用 3D 朝向和深度估计建立外部空间关系；相机帧关系由图像坐标和相对深度解析，内在帧关系按解剖身份或锚点朝向解析。Kimi-K3 生成初稿字幕，Qwen3.8 在几何线索引导下修正方向错误并保留其余场景描述，过滤低质量或解剖失真图像，最终得到约 198K 图像、213K 英文图像-字幕对。
2. **步骤 2：帧解耦负字幕构造**：对每条正字幕 c+，把方向词解析成两个不相交集合：内在帧集合 W_intr（人体部位上的解剖左右修饰、以定向物体为锚的方向关系）和相机帧集合 W_cam（明确锚定到图像、画框或画布的方向词），歧义短语保持不变。训练时每次只翻转一个参考系内的方向词，形成两个正交硬负例：c_intr^- 只交换 W_intr，保持 W_cam 和朝向线索不变；c_cam^- 只交换 W_cam，作为相机帧守护负例，防止跨帧干扰。
3. **步骤 3：局部软铰链边际优化**：在共享图像 x0、时间步 t 和高斯噪声 ε 下，计算区域掩码流匹配 MSE。人体内在负例的掩码 M 是提及的身体部位关键点框与其对称对侧框的并集；定向物体内在负例的 M 是锚点与目标物体框的并集；相机帧守护负例的 M 覆盖全图。反事实时间步从高噪声窗口 T_high=[150,550]（σ∈[0.65,0.93]）均匀采样。
4. **步骤 4：总目标与顺序反传**：总损失为 SFT 损失加上两个帧的软铰链边际损失，λ=0.1，边际 m=1%，温度 τ=1%。为控制显存，先带梯度计算正字幕损失 a、不带梯度计算负字幕损失 b，得到标量权重 w，立即反传 w·a 释放计算图，再重算并反传 -w·b，使峰值显存等于单次前向。

**公式**

```text
Δ_M(x_t,c^+,c^-) = [L_M(x_t,c^-) - L_M(x_t,c^+)] / sg[L_M(x_t,c^+)]
```

**白话：**白话解释：Δ_M 是负字幕与正字幕在掩码区域 M 上的去噪误差相对差。分子是负字幕误差减正字幕误差，分母用 stop-gradient 固定正字幕误差作为尺度，避免梯度通过归一化项。Δ_M 越大，说明模型越能区分正确方向与翻转方向。

**公式**

```text
L_margin(c^+,c^-) = τ log(1 + exp((m - Δ_M)/τ))
```

**白话：**白话解释：这是软铰链损失。当 Δ_M 小于目标边际 m 时，损失近似线性推动 Δ_M 上升；当 Δ_M 超过 m 后，损失平滑衰减到零，避免无界负向推动损害图像质量。论文取 m=1%、τ=1%。

**公式**

```text
L_total = L_SFT(x_t,c^+) + λ Σ_{k∈{intr,cam}} L_margin(c^+,c_k^-)
```

**白话：**白话解释：总目标是标准流匹配 SFT 损失加上内在帧和相机帧两个边际项，λ=0.1 控制对比项权重。SFT 样本与两类对比对独立采样。

> **贯穿例子：正面人物“右手拿苹果”**
>
> 假设正字幕是“A front-facing man holds an apple in his right hand”。内在帧集合 W_intr 包含“right hand”，相机帧集合 W_cam 为空或只含画面级方向词。构造 c_intr^- 时只把“right hand”翻成“left hand”，朝向词“front-facing”保持不变；c_cam^- 若存在相机帧方向词则只翻那一部分。掩码 M 取右手关键点框与左手关键点框的并集。在 t∈[150,550] 内采样时间步，计算正负字幕在该局部区域的去噪误差差 Δ_M；若 Δ_M 小于 1%，软铰链损失推动模型更偏好“right hand”对应的去噪方向。由于正面人物的解剖右手投影到画面左侧，模型必须学会用主体朝向而不是画面左右来绑定“right hand”。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：在 FoR-Bench 全部 1,000 条双语提示上，每条提示用 4 个固定种子生成图像，报告图像级 Strict 通过率、任务级与汇总的 Position、Orientation、Collapse，以及 LAION Aesthetic V2。模型从 Qwen-Image-2512 出发，先在我们的多帧数据集上做 SFT，再做 4,000 步对比字幕优化，λ=0.1、全局批大小 32、学习率 10^-5。外部迁移在 FoR-T2I、GenSpace 和 GenEval 上评估。

*FoR-Bench 主结果（百分比；↑越高越好，↓越低越好）*

| 模型 | Strict ↑ | Overall Position ↑ | Overall Orientation ↑ | Overall Collapse ↓ | Aesthetic ↑ |
| --- | --- | --- | --- | --- | --- |
| Qwen-Image-2512 (Base) | 31.88 | 46.39 | 82.73 | 54.77 | 6.3475 |
| + SFT | 44.77 | 56.28 | 87.84 | 44.46 | 6.3252 |
| + Ours | 62.00 | 74.05 | 90.05 | 18.50 | 6.3304 |
| 最强开源基线 FLUX.3-klein-Base | 43.30 | 57.59 | 85.15 | 35.51 | 6.1761 |
| 最强闭源基线 GPT-Image-2 Low | 49.78 | 58.41 | 93.80 | 35.26 | 6.3622 |

数字解读：Ours 把 Strict 从 SFT 的 44.77% 提升 17.23 个百分点到 62.00%，Overall Position 提升 17.77 点到 74.05%，Overall Collapse 从 44.46% 降到 18.50%。分任务看，Anatomical Binding 的 Position 从 55.68% 升到 75.30%（+19.62），Orientation 只升 3.37 点，Collapse 从 37.84% 降到 10.07%；Spatial Relations 的 Position 从 57.57% 升到 71.32%（+13.75），Orientation 只变 0.13 点，Collapse 从 74.40% 降到 60.08%。这说明增益主要来自真正的视角变换和方向绑定，而不是仅把朝向画对。美学分数与 SFT 基本持平（6.3304 vs 6.3252）。

> **读数字前先看条件**
>
> 这些数字是在 FoR-Bench 的 1,000 条双语提示、每条 4 个固定种子、Qwen-Image-2512 单一骨干、规范平视朝向下得到的；评测器与人工验证的一致率为 90.32%（Cohen’s κ=0.801），并非完美裁判。Spatial Relations 的 Collapse 仍有 60.08%，说明定向锚点放置远未解决；GenEval Overall 还略低于 Base（72.09% vs 73.05%），存在类别相关的取舍。

> **证据：**[证据 S3] [证据 S4] 支持主结果的核心数字：Strict 62.00%、Collapse 18.50%，以及分任务 Position/Orientation 的变化。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **Continued SFT（去掉反事实目标，只继续 SFT 4,000 步）** ｜ 状态：已报告
  - 设置：从同一 SFT 检查点出发，相同 4,000 步预算，仅继续标准 SFT
  - 结果：Strict 49.35%，Position 61.75%，Orientation 86.71%，Collapse 36.74%，Aesthetic 6.3499
  - 判断：完整方法的 +12.65 点 Strict 增益和坍缩减半来自反事实边际监督，而不是额外训练步数
- **Joint-frame negatives（同时翻转内在帧和相机帧方向词）** ｜ 状态：已报告
  - 设置：相同 SFT 初始化与 4,000 步预算，负字幕跨两个参考系同时翻转
  - 结果：Strict 60.58%，Position 73.22%，Orientation 88.87%，Collapse 18.30%，Aesthetic 6.3358
  - 判断：相比完整方法 Strict 低 1.42 点、Position 低 0.83 点、Orientation 低 1.18 点，说明帧解耦扰动可缓解跨帧干扰
- **Full-range timesteps（在所有时间步采样反事实对）** ｜ 状态：已报告
  - 设置：相同预算，但反事实时间步不限制在高噪声窗口 [150,550]
  - 结果：Strict 55.50%，Position 68.87%，Orientation 86.53%，Collapse 21.14%，Aesthetic 6.3199
  - 判断：Strict 比完整方法低 6.50 点、Position 低 5.18 点，说明在结构形成窗口之外施加空间对比会稀释学习信号
- **DPO-style objective（用参考模型偏好损失替换软铰链损失）** ｜ 状态：已报告
  - 设置：相同负字幕对、空间掩码和时间窗，改用基于参考模型的偏好损失；论文说明因 TDPO 官方训练代码不可得，未直接复现 TDPO
  - 结果：Strict 59.38%，Position 71.08%，Orientation 90.00%，Collapse 25.77%，Aesthetic 6.3527
  - 判断：比完整方法 Strict 低 2.62 点、Position 低 2.97 点、Collapse 高 7.27 点；同时训练效率更差（5.67–6.58 s/step，峰值显存比 SFT 高 36.5%）
- **跨语言泛化分析（英文训练、中文测试）** ｜ 状态：已报告
  - 设置：反事实优化只用英文字幕且冻结预训练多模态文本编码器；在 FoR-Bench 中文 500 条子集上评估
  - 结果：中文 Strict 从 SFT 的 38.70% 升到 56.30%（+17.60），Position 从 51.61% 升到 70.44%（+18.83），Collapse 从 53.96% 降到 25.26%；英文子集 Strict 从 50.85% 升到 67.70%（+16.85）
  - 判断：增益在中文提示上直接迁移，说明方法在扩散去噪器内部解决参考系绑定，而非依赖语言特定的文本适配
- **训练效率对比（顺序反传 vs DPO 式目标）** ｜ 状态：已报告
  - 设置：32 GPU FSDP2 全参数训练、无激活检查点、全局批大小 32
  - 结果：Continued SFT 0.98 s/step（1.00× 峰值显存）；Ours 5.00 s/step，峰值显存仅增 8.7%（1.09×）；DPO 式 5.67–6.58 s/step，峰值显存增 36.5%
  - 判断：单图顺序反传在保持单次前向峰值显存的同时，避免了参考模型带来的额外显存和两次参考前向
- **直接复现 TDPO [53] 的对比** ｜ 状态：未报告
  - 设置：论文说明 TDPO 官方训练代码不可得，因此未直接复现，只做了 DPO 式替代
  - 结果：材料未报告直接复现结果
  - 判断：不能把 DPO 式替代结果等同于 TDPO 的实测表现
- **多扩散骨干与连续 3D 视角下的消融** ｜ 状态：未报告
  - 设置：论文自述目前只在单一扩散骨干和规范平视朝向下验证
  - 结果：材料未报告其他骨干或连续视角的实验
  - 判断：方法在其他骨干和连续视角下的有效性仍待验证

分析：消融把增益拆得比较清楚。继续 SFT 只能到 49.35% Strict，说明额外步数本身不是主因；联合翻转两个参考系会掉 1.42 点，支持“跨帧干扰”这一机制解释；全时间步采样掉 6.50 点，支持探针发现的高噪声窗口定位；DPO 式目标掉 2.62 点且坍缩更高，说明无参考模型的软铰链边际在效果和显存上都更合适。跨语言结果进一步表明，方法不是靠文本编码器记住英文方向词，而是在去噪器内部学会按主体朝向绑定方向。

**论文自述局限**

- 训练混合中人体解剖绑定占 86%，外部物体关系只占 14%，因此定向锚点放置的残余坍缩仍较高。
- 目前只在单一扩散骨干（Qwen-Image-2512）和规范平视朝向下验证训练配方。
- 未来需要重新平衡以物体为中心的训练对，并把优化扩展到更多骨干和连续 3D 视角。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 主流 T2I 模型在主体内在参考系与相机参考系冲突时存在系统性参考系坍缩：六个模型在正面主体上 80.3%–97.8% 的生成发生坍缩。
- 去噪边际探针显示，交换方向词只改变全图去噪损失 0.3%–0.6%，但局部目标区域升到 1.0%–1.5%，并在高噪声窗口 σ∈[0.65,0.93] 集中。
- 帧解耦对比字幕优化在 Qwen-Image-2512 上把 FoR-Bench Strict 从 SFT 的 44.77% 提升到 62.00%，Collapse 从 44.46% 降到 18.50%，并迁移到 FoR-T2I、GenSpace 和中文提示。
- 消融表明帧解耦、高噪声时间窗和软铰链边际三个设计各自有贡献，且顺序反传把峰值显存控制在 SFT 的 1.09 倍。

**结论成立的条件**

- 结论基于 FoR-Bench 的 1,000 条双语提示、每条 4 个固定种子，以及 Qwen-Image-2512 单一骨干。
- 训练数据以人体解剖绑定为主（86%），外部物体关系只占 14%；Spatial Relations 的 Collapse 仍有 60.08%。
- 评测器与人工验证一致率为 90.32%（κ=0.801），不是完美裁判；GenEval Overall 存在类别相关取舍（72.09% vs Base 73.05%）。
- 方法在规范平视朝向下验证，未覆盖连续 3D 视角和其他扩散骨干。

**仍不确定或未覆盖的部分**

- 定向锚点放置的残余坍缩仍高，重新平衡物体中心训练对能否解决尚未验证。
- 方法在其他扩散骨干、其他分辨率或连续 3D 视角下的表现未报告。
- TDPO 官方代码不可得，未直接复现，因此与 TDPO 的对比只能通过 DPO 式替代间接判断。
- 训练数据中自动字幕的残余噪声对最终生成错误的影响程度未被因果分离。

> **带走一句话**
>
> 参考系坍缩不是靠更多 SFT 数据能解决的，而是要把方向词按参考系解耦成硬负例，并在探针指出的局部区域和高噪声时间窗内放大那个只有千分之几的弱信号。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §1 Introduction 第 1 段 — “when subjects face the camera so that the two frames oppose, $80.3\%\text{--}97.8\%$ of generations reverse the binding by placing intrinsic “left” on image-left” 支持：背景中参考系坍缩在六个主流模型上普遍存在。
- **[S2]** §1 Introduction 第 1 段 — “Even explicitly instructing models to interpret directions “from the subject’s own frame of reference” yields only $3\%\text{--}8\%$ accuracy.” 支持：显式指令几乎无效，说明问题不是提示措辞而是训练机制。
- **[S3]** §5.2 Results 第 1 段 — “Our frame-decoupled optimization further boosts Strict by $17.23$ percentage points over SFT to $62.00\%$ and Overall Position by $17.77$ points to $74.05\%$” 支持：主结果中 Strict 与 Position 的核心增益。
- **[S4]** §5.2 Results 第 2 段 — “slashing Collapse nearly fourfold from $37.84\%$ to $10.07\%$” 支持：Anatomical Binding 上坍缩大幅下降，且增益来自方向绑定而非仅朝向。
- **[S5]** §4.1 Preliminary Study 第 2 段 — “across the full image, swapping directional words alters the denoising loss by only $0.3\%\text{--}0.6\%$ in magnitude” 支持：探针发现方向信号在全图尺度上很弱，是方法动机。
- **[S6]** §4.1 Preliminary Study 第 2 段 — “within the local bounding boxes of the target body part and its symmetric counterpart, sensitivity $|\delta|$ rises to $1.0\%\text{--}1.5\%$” 支持：方向信号在局部区域更强，支持局部掩码设计。
- **[S7]** §4.2 Frame-Decoupled Negative Captions 第 2 段 — “we flip directional tokens within only one reference frame at a time (left $\leftrightarrow$ right, front $\leftrightarrow$ back) to form two orthogonal hard negatives” 支持：帧解耦负字幕构造的核心操作。
- **[S8]** §4.3 Localized Soft-Hinge Margin Optimization 第 1 段 — “Counterfactual timesteps $t$ are sampled uniformly from the high-noise window $\mathcal{T}_{\text{high}}=[150,550]$ ( $\sigma\in[0.65,0.93]$ ).” 支持：对比损失限制在高噪声时间窗。
- **[S9]** §5.3 Ablation Study 第 1 段 — “Continued SFT (omitting the counterfactual objective) reaches only $49.35\%$ Strict and $61.75\%$ Position with $36.74\%$ Collapse” 支持：消融中继续 SFT 的对照结果，说明增益不是额外步数。
- **[S10]** §5.3 Ablation Study 第 1 段 — “Full-range timesteps (sampling counterfactual pairs across all timesteps instead of the high-noise window $\mathcal{T}_{\text{high}}=[150,550]$ ) drops Strict by $6.50$ points to $55.50\%$” 支持：高噪声时间窗设计的消融证据。
- **[S11]** §5.3 Cross-lingual generalization 第 1 段 — “Ours improves over SFT by $17.60$ percentage points in Strict ( $38.70\%\rightarrow 56.30\%$ )” 支持：中文提示上的跨语言迁移结果。
- **[S12]** §5.3 Training efficiency 第 1 段 — “the proposed soft-hinge counterfactual optimization runs at $5.00$ s/step while increasing peak GPU memory by only $8.7\%$ ( $1.09\times$ over SFT)” 支持：顺序反传的训练效率与显存代价。
- **[S13]** §6 Conclusion and Limitations 第 2 段 — “Because our current training mixture emphasizes human anatomical binding ( $86\%$ ) over external object relations ( $14\%$ ), residual collapse remains higher on oriented-anchor placement” 支持：论文自述局限：训练混合偏向人体解剖绑定。
- **[S14]** §6 Conclusion and Limitations 第 2 段 — “we currently validate our training recipe on a single diffusion backbone under canonical eye-level orientations” 支持：论文自述局限：单一骨干与规范平视朝向。
- **[S15]** §5.2 Results 第 3 段 — “On GenEval, Ours boosts the Position subcategory from $47.50\%$ to $57.25\%$, with an Overall trade-off ( $72.09\%$ vs. $73.05\%$ for Base and $71.96\%$ for SFT).” 支持：GenEval 上存在类别相关取舍，Overall 略低于 Base。
- **[S16]** §3.3 FoR-Bench 第 3 段 — “Human verification confirms $90.32\%$ agreement (Cohen’s $\kappa=0.801$ ) with our evaluator’s decisions.” 支持：评测器与人工验证的一致率，提示评测并非完美裁判。

**论文自述局限**

- 训练混合中人体解剖绑定占 86%，外部物体关系只占 14%，因此定向锚点放置的残余坍缩仍较高。
- 目前只在单一扩散骨干（Qwen-Image-2512）和规范平视朝向下验证训练配方。
- 未来需要重新平衡以物体为中心的训练对，并把优化扩展到更多骨干和连续 3D 视角。

**建议后续验证**

- 在更多扩散骨干（如 SD3、FLUX 系列）上复现帧解耦对比优化，检验增益是否依赖 Qwen-Image-2512 的文本编码器与去噪器结构。
- 在连续 3D 视角和非平视朝向下评估，检验方法是否只对规范平视朝向有效。
- 重新平衡物体中心训练对后，单独评估定向锚点放置的 Collapse 是否下降，以验证 86%/14% 混合比例的解释。
- 用独立人工标注复核 FoR-Bench 评测器在 Spatial Relations 上的判定，尤其是 Collapse 仍为 60.08% 的子集。
- 在获得 TDPO 官方代码后做直接复现对比，确认 DPO 式替代结果与 TDPO 实测表现的差异。
- 对训练字幕中的残余自动标注噪声做消融或人工清洗对照，检验标注噪声对最终生成错误的因果贡献。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47005/fig-01.png)

*图 1：Figure 1 : Frame-of-Reference (FoR) collapse in T2I generation. (a) For a front-facing subject, intrinsic directions ( e.g . , “left hand”) map to image-right under the subject’s FoR, yet T2I models collapse them to image-left. (b) Across six mainstream T2I models, $80.3\%\text{--}97.8\%$ of front-facing generations suffer FoR collapse (whiskers: 95% scene-bootstrap confidence intervals). ｜ 出处：https://arxiv.org/html/2612.47005v1/collapse.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47005/fig-02.png)

*图 2：Figure 2 : Overview of our framework. (a) Geometry-Grounded Data Construction: refining draft captions on synthesized images with entity boxes, pose keypoints, 3D orientation, and depth to yield verified multi-frame pairs. (b) Frame-Decoupled Contrastive Caption Optimization: swapping directional tokens in one frame at a time ( $c_{\text{intr}}^{-}$ , $c_{\text{cam}}^{-}$ ) and applying a soft-hinge margin loss over local or full-image masks in the high-noise window $t\in[150,550]$ . (c) FoR-Bench Evaluation: benchmarking 1,000 bilingual prompts on Anatomical Binding and Spatial Relations via geometry-grounded verification. ｜ 出处：https://arxiv.org/html/2612.47005v1/overview.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47005/fig-03.png)

*图 3：Figure 3 : Denoising margin probe across regions and noise levels. (a) With image, noise, and timestep fixed, we compare denoising errors between ground-truth and direction-swapped captions on 745 real images. (b) Sensitivity $|\delta|$ and (c) signed preference $\delta$ during SFT both concentrate in local target regions and the high-noise window (green band; 95% bootstrap CI shaded). ｜ 出处：https://arxiv.org/html/2612.47005v1/probe.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47005/fig-04.png)

*图 4：Figure 4 : Qualitative comparison of intrinsic reference-frame binding. Seven models are compared on (a) Anatomical Binding and (b) Spatial Relations using identical prompts within each example. Both subjects face the camera, so their own left projects to image-right. ｜ 出处：https://arxiv.org/html/2612.47005v1/comparison.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47005/fig-05.jpg)

*图 5：Figure 5 : A shared captioning failure across six models. Selected diagnostic example with original English caption excerpts (punctuation normalized). All six incorrectly apply the front-facing mirroring rule to a rear-facing person. Several explicitly identify the correct image side while assigning the wrong anatomical hand. This selected example illustrates the error; its frequency is measured in Tab. 5 . ｜ 出处：https://arxiv.org/html/2612.47005v1/figures/caption_back.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47005/fig-06.jpg)

*图 6：Figure 6 : From noisy annotation to grounded training supervision. A training example with its original image, the pose-marked input, and caption corrections. Only the corrected portions of the caption are shown; other descriptive content is omitted. Kimi-K3 reverses two anatomical bindings despite recognizing the rear-facing view. Code-derived correspondences and Qwen3.8 refinement correct both. ｜ 出处：https://arxiv.org/html/2612.47005v1/figures/caption_pipeline_original.jpg*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
