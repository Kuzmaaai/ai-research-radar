# Towards Free-Breathing 3D Ultrasound Imaging: A Respiratory Motion-Aware Robotic Framework

> 单篇精读 · SINGLE

**核心主张：**用机器人接触力当呼吸代理，分层校正运动后融合出自由呼吸3D超声。

- 作者：Feng Li、Ziyuan Li、Nassir Navab
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.RO
- 方向：VLA
- 任务：VLA · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.46984v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

超声成像因实时、无电离辐射和低成本而广泛用于临床。三维超声重建能提供体积解剖信息，用于空间评估、器官体积测量和图像引导干预。机器人超声系统进一步实现可重复的探头定位和受控扫描轨迹，使从空间追踪的二维超声图像进行系统化体积重建成为可能。但腹部器官（如胆囊）在呼吸过程中位置和几何形状持续变化，可靠的三维重建仍然困难。

常规机器人三维超声重建依赖空间标定的探头位姿，将顺序采集的图像整合到共同坐标系。虽然精确的机器人定位能保证图像放置一致，但这种重建通常假设采集期间底层解剖结构近似静止。呼吸引起的组织位移和形变打破了这一假设：不同呼吸相位采集的图像代表不一致的解剖状态，导致重建体积中出现模糊边界和几何畸变。在连续机器人扫描中，体积采集可能跨越多个呼吸周期，这些效应尤为突出。因此，仅靠精确探头定位不足以在呼吸运动下保证解剖一致的重建。

这篇论文值得读的地方在于：它不把“机器人顺应控制”和“解剖运动补偿”当成两个独立问题，而是尝试用同一个框架联合处理——用接触力既做顺应扫描又做呼吸代理，用分层运动校正把局部形变和全局轮廓一致性串起来，并在活体胆囊自由呼吸场景下做了初步可行性验证。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于机器人超声（robotic ultrasound）与呼吸运动补偿交叉的研究线，任务标签为 VLA · arXiv cs.RO。它要完成的具体任务是：在受试者自由呼吸（spontaneous breathing）条件下，用机器人连续顺应扫描采集二维B模式超声序列，结合机器人位姿和估计的接触力，对图像做运动补偿后融合成三维超声体积和胆囊解剖表面表示。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 同步记录的B模式超声图像 $I_i$、机器人位姿（末端位置 $\mathbf{t}_i$）、机器人估计的外部力/力矩 |
| 输出 | 运动补偿后的三维超声灰度体积、解剖概率体积及胆囊表面表示（共享空间映射融合） |
| 成功标准 | 与屏气参考（breath-hold reference）在共同采集支撑域内的解剖一致性：Dice、平均表面距离（ASD）、灰度一致性（MAE/RMSE/RMAE/NCC） |
| 实验对象 | 一名健康志愿者的胆囊，两次自由呼吸采集（N1、N2）和一次屏气采集（H） |

需要强调：论文把屏气重建当作“比较参考”而非独立解剖真值（材料 §IV-D 明确写“The breath-hold reconstruction is treated as a comparison reference rather than independent anatomical ground truth”）。因此这里的“成功”是跨扫描解剖一致性，不是绝对重建精度。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在几个环节。第一，常规机器人三维重建只依赖探头位姿把图像放进共同坐标系，隐含“解剖静止”假设；呼吸运动下不同相位图像解剖状态不一致，重建出现模糊边界和几何畸变。第二，顺应力控制能让探头跟随体表呼吸运动、保持稳定接触，但材料明确指出“maintaining stable probe–tissue interaction does not necessarily ensure internal anatomical consistency”——探头跟住了，内部解剖未必一致。第三，已有呼吸监测和运动补偿工作（如隐式神经表示、图像形变估计）多聚焦局部或单一环节，材料指出“local motion correction may leave residual inconsistencies across the entire sweep”——局部校正后整个扫描范围仍可能残留不一致。

**前作/既有路线及其局限**

- 位姿驱动重建（pose-only compounding）：假设解剖近似静止，呼吸下不同相位图像解剖状态不一致，导致边界模糊和几何畸变（§I）。
- 顺应力控制/力调节（如恒定力末端执行器、自适应力控制器）：能稳定探头-组织接触、补偿呼吸扰动，但稳定接触不等于内部解剖空间一致（§II-A）。
- 呼吸运动监测+顺应控制+三维补偿（如 Cao et al. [11]）：整合视觉呼吸监测与顺应控制，但材料指出稳定接触不保证体积采集期间底层解剖的空间一致性（§II-A）。
- 隐式神经表示呼吸补偿重建（Velikova et al. [12]）：缓解呼吸伪影，但属于另一条技术路线，材料未报告其与本文框架的直接对比。
- 图像形变估计（USCorUNet [14]）：原框架主要处理探头引起和外部引起的组织形变，生理运动因时间变异性和非刚性带来额外挑战（§II-C）。
- 解剖形状先验/轮廓平滑（如加权三次平滑样条 [26]）：改进表面连续性，但材料指出本文的不同在于把轮廓引导校正纳入共享空间映射，同时融合超声强度和分割概率（§II-D）。

> **缺口一句话**
>
> 现有机器人超声要么只保证探头顺应接触、要么只做局部运动校正，缺少一个把“机器人采集”和“局部到全局解剖运动补偿”联合起来、并在自由呼吸活体上验证的框架。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改这个环节而不是别处？论文的推演是：呼吸运动下重建不一致有两个来源——探头-组织交互导致的采集不稳定，以及解剖本身随呼吸的非刚性运动。只改控制器（顺应扫描）解决前者，但材料明确说稳定接触不保证内部解剖一致；只改重建（局部形变校正）解决后者的一部分，但局部校正后整个扫描范围仍可能残留不一致。因此论文选择在“采集”和“重建”之间建立共享信息通道：用机器人估计的接触力作为呼吸代理来选参考帧，再用参考帧引导分层运动校正，最后把校正后的共享空间映射同时用于超声强度和分割概率的融合。

> **改动逻辑**
>
> 核心借力点是：机器人本来就要估计外部力来做顺应控制，这个力信号不需要额外传感器就能间接反映呼吸。论文把它从“控制信号”复用为“呼吸相位代理”，用来挑选呼吸状态相近的参考帧；有了参考帧，局部形变估计就有了对齐目标，段间对齐和全局轮廓细化再逐层消除残余不一致。这样改动的是“参考帧选择”和“空间映射”这两个环节，而不是重新设计控制器或重建算法。

> **借力点、代价与适用边界**
>
> 借力点：力信号免费获得呼吸代理；USCorUNet 已有形变估计能力，只需针对呼吸运动微调；HQ-SAM 提供分割轮廓。代价：力信号受探头-组织交互、局部组织特性和控制器动力学影响（§VI 自述），是间接代理；框架主要处理面内运动，扫描速度 2 mm/s 较慢以减小帧间位移；实验仅一名健康志愿者、胆囊、有限幅度自发呼吸。适用边界：有限幅度呼吸、近似固定探头朝向、面内运动为主；更大呼吸幅度和面外运动是论文自述的后续方向。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法整体分四个模块（Fig. 2）：(a) 顺应机器人扫描与同步采集；(b) 解剖分割、力引导参考选择、稠密形变校正和段间对齐；(c) 全局轮廓建模与解剖细化；(d) 通过共享映射融合的运动补偿三维重建。同步的超声图像、机器人位姿和交互力为局部到全局的运动补偿提供空间和呼吸信息。

*输入与输出*

| 类型 | 内容 |
| --- | --- |
| 输入 | 时间戳B模式图像 $I_i$、机器人位姿（末端位置 $\mathbf{t}_i$）、机器人估计外部力 $\hat{\mathbf{f}}_{\mathrm{ext}}$ |
| 中间输出 | 胆囊分割掩膜 $M_i$ 与概率图、参考帧 $r_k$、稠密位移场 $\mathbf{f}_{ir(i)}$、段偏移 $\mathbf{b}_k$、全局轮廓细化位移 $\mathbf{R}_i$ |
| 最终输出 | 共享空间映射 $\mathbf{X}_i^{\mathrm{final}}(\mathbf{p})$ 融合得到的灰度体积与解剖概率体积（0.5 mm 各向同性体素网格） |

**从输入到输出的操作步骤**

1. **步骤1：顺应扫描与同步采集**：7-DoF FR3 用混合导纳-阻抗控制器：法向力 $F_n=\mathbf{n}^{\mathrm{T}}(\hat{\mathbf{f}}_{\mathrm{ext}}-\mathbf{f}_b)$ 经低通滤波后驱动虚拟质量-阻尼模型 $M_a\ddot{\xi}+B_a\dot{\xi}=\mathcal{S}(F_d-\bar{F}_n)$，产生法向位移 $\xi$ 叠加到名义轨迹上；名义扫描速度 2 mm/s，目标接触力 2 N。同步记录图像、位姿和力。
2. **步骤2：解剖分割与传播**：用 GBCNet 的 Faster R-CNN 检测胆囊，保留置信度 ≥0.25 且暗连通区域 ≥12 像素的检测，按 IoU 0.15、最大时间间隔 0.6 s 做时序关联；初始化候选要求置信度 ≥0.85 且 ±0.8 mm 扫描位置邻域内至少 8 个检测。用 HQ-SAM 初始化，掩膜稳定性（logit 阈值 +1 与 -1 的 IoU）≥0.80 才保留；用 USCorUNet 估计相邻帧对应关系做双向传播，传播掩膜面积超过 1.5 倍则丢弃，间隔超过 0.5 s 终止。
3. **步骤3：力引导参考帧选择**：对外力分量 $F_z(t)$ 重采样并在 0.1–0.6 Hz 带通滤波，用 Hilbert 变换估计瞬时相位；在可靠的正向过零点附近选参考帧，最小时间间隔 1.5 s；保留端点参考和间隔超过 4 s 的中点参考。每个源帧按扫描位置分配给最近的两侧参考帧之一（平局归较早参考），形成段。
4. **步骤4：参考引导稠密运动校正**：USCorUNet 估计源帧 $I_i$ 到其参考帧 $I_{r(i)}$ 的稠密面内对应 $\mathbf{f}_{ir(i)}(\mathbf{p})$，面内校正 $\mathbf{D}_i(\mathbf{p})=[\delta_u f^u_{ir(i)}(\mathbf{p}),\delta_v f^v_{ir(i)}(\mathbf{p})]^{\mathrm{T}}+\boldsymbol{\tau}_{r(i),uv}-\boldsymbol{\tau}_{i,uv}$，不改变扫描位置 $s_i$。
5. **步骤5：段间对齐**：对相邻段 $k$ 和 $k+1$，取扫描位置最近的边界帧 $i$、$j$，用 USCorUNet 估计对应，计算稠密校正后的残余失配 $\mathbf{r}_{ij}(\mathbf{p})$，用逐分量中位数估计相对偏移 $\Delta\mathbf{b}_k$，逐段累加 $\mathbf{b}_{k+1}=\mathbf{b}_k+\Delta\mathbf{b}_k$，并减去平均偏移消除共同平移。
6. **步骤6：全局轮廓细化与共享映射融合**：把接受的胆囊轮廓用式(9)变换后，参数化为质心加 64 个径向距离的 66 维描述子，沿归一化扫描位置用三次多项式加权最小二乘拟合，以 $\alpha=0.8$ 做部分轮廓细化，得到残余面内位移 $\mathbf{R}_i(\mathbf{x})$，最终映射 $\mathbf{X}_i^{\mathrm{final}}(\mathbf{p})=[\mathbf{x}+\mathbf{R}_i(\mathbf{x}),s_i]^{\mathrm{T}}$。用该共享映射把超声强度和分割概率按三线性权重融合到 0.5 mm 体素网格，灰度体积沿扫描方向做 $\sigma=0.5$ mm 高斯平滑。

**公式**

```text
$\mathbf{X}_i^{\mathrm{final}}(\mathbf{p})=\begin{bmatrix}\mathbf{x}+\mathbf{R}_i(\mathbf{x})\\ s_i\end{bmatrix}$
```

**白话：**白话解释：最终空间映射由三部分叠加——初始相对平移表示 $\mathbf{X}_i^0$、稠密形变校正 $\mathbf{D}_i$ 加段偏移 $\mathbf{b}_k$ 得到 $\mathbf{x}=\mathbf{X}_{i,uv}^1(\mathbf{p})$，再加全局轮廓细化位移 $\mathbf{R}_i(\mathbf{x})$；扫描方向坐标 $s_i$ 保持不变。这个映射同时用于超声强度和分割概率的融合，保证两者空间对应。

> **贯穿例子：一次自由呼吸胆囊扫描中的一帧**
>
> 假设扫描中第 $i$ 帧图像 $I_i$ 在扫描位置 $s_i$ 处采集，机器人估计外力 $F_z(t)$ 经 0.1–0.6 Hz 带通滤波和 Hilbert 相位估计后，该帧被分配到参考帧 $r(i)$（位于某个正向过零点附近）。USCorUNet 给出该帧像素 $\mathbf{p}$ 到参考帧的位移 $\mathbf{f}_{ir(i)}(\mathbf{p})$，加上探头相对平移差得到 $\mathbf{D}_i(\mathbf{p})$；若该帧位于段边界附近，段间对齐再给它加上累积偏移 $\mathbf{b}_{k(i)}$；若该帧有合格胆囊轮廓，全局轮廓拟合给出质心平移和径向缩放组成的 $\mathbf{R}_i(\mathbf{x})$。三者叠加得到 $\mathbf{X}_i^{\mathrm{final}}(\mathbf{p})$，该像素的超声强度和分割概率按三线性权重贡献到 0.5 mm 体素网格的八个邻域体素。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：平台为 7-DoF Franka Research 3 机械臂和临床超声系统 ACUSON Juniper，名义扫描速度 2 mm/s、目标接触力 2 N。B模式图像分辨率 880×660 像素、标称像素间距 0.1661 mm，与机器人测量时间匹配在 5 ms 内。采集一名健康志愿者的三次胆囊扫描：两次自由呼吸（N1、N2）和一次屏气（H）。所有采集在同一机器人坐标系内完成、未重新定位受试者；每个自由呼吸重建与屏气参考在共同采集支撑域（有效重建区域交集）内评估。USCorUNet 用 CLUST 的 9 条自由呼吸肝脏超声序列微调（训练 6、验证 1、测试 2）。

*与屏气参考的比较（材料 Table IV）*

| 指标 | N1–H | N2–H |
| --- | --- | --- |
| MAE | 0.115 | 0.126 |
| RMSE | 0.156 | 0.167 |
| RMAE (%) | 53.16 | 61.61 |
| NCC | 0.519 | 0.394 |
| Dice | 0.873 | 0.784 |
| ASD (mm) | 1.139 | 1.491 |
| 自由呼吸体积 (mL) | 9.040 | 6.352 |
| 屏气体积 (mL) | 10.116 | 6.113 |
| ΔV (mL) | -1.076 | +0.239 |
| ΔV (%) | -10.64 | +3.91 |

数字解读：与仅位姿融合（pose-only）相比，完整框架把两次扫描对的平均 Dice 从 0.589 提升到 0.829，平均 ASD 从 2.756 mm 降到 1.315 mm，降幅 52.3%。分扫描看，N1–H 的 Dice 0.873、ASD 1.139 mm，N2–H 的 Dice 0.784、ASD 1.491 mm；相对体积差分别为 -10.64% 和 +3.91%。灰度一致性方面 NCC 为 0.519 和 0.394，RMAE 为 53.16% 和 61.61%。论文明确这些测量刻画的是观察区域内的跨扫描解剖一致性，而非绝对重建精度；重建标签体积代表观察到的胆囊部分而非完整器官体积。

> **读数字前先看条件**
>
> 这些数字的成立条件很窄：一名健康志愿者、胆囊、有限幅度自发呼吸（避免深呼吸以保持胆囊可见）、两次自由呼吸采集、屏气重建作为比较参考而非独立真值、评估限于共同采集支撑域（不同扫描对保留的 H 部分不同）。此外，接触力调节只在静态表面用外部力传感器验证（目标 3.5 N，1.9–18.8 s 平均 3.58±0.05 N，RMSE 0.096 N），活体呼吸期间因无独立力测量，动态力跟踪精度未定量评估。

> **证据：**[证据 S1] [证据 S2] 支持主结果：完整框架相对仅位姿融合的平均 Dice 从 0.589 到 0.829、平均 ASD 降低 52.3%，以及分扫描 Dice/ASD 数值。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **Full（完整框架）** ｜ 状态：已报告
  - 设置：所有校正阶段：稠密形变 $\mathbf{D}_i$、段对齐 $\mathbf{b}_k$、轮廓细化 $\mathbf{R}_i$、力引导参考
  - 结果：N1–H Dice 0.873 / ASD 1.139 mm；N2–H Dice 0.784 / ASD 1.491 mm
  - 判断：作为消融比较的基准配置
- **Pose only（仅位姿）** ｜ 状态：已报告
  - 设置：只用记录的平移，去掉 $\mathbf{D}_i$、$\mathbf{b}_k$、$\mathbf{R}_i$
  - 结果：N1–H Dice 0.709 / ASD 2.176 mm；N2–H Dice 0.468 / ASD 3.336 mm；平均 Dice 0.589、平均 ASD 2.756 mm
  - 判断：仅位姿融合在呼吸下解剖一致性明显较差，是完整框架的对照基线
- **w/o Dense Correction（去稠密校正）** ｜ 状态：已报告
  - 设置：去掉 $\mathbf{D}_i$ 及依赖它的 $\mathbf{b}_k$
  - 结果：N1–H Dice 0.789 / ASD 1.798 mm；N2–H Dice 0.493 / ASD 3.717 mm
  - 判断：稠密面内形变校正对解剖一致性有实质贡献，去掉后残余横向脊线可见
- **w/o Segment Alignment（去段对齐）** ｜ 状态：已报告
  - 设置：去掉 $\mathbf{b}_k$
  - 结果：N1–H Dice 0.868 / ASD 1.176 mm；N2–H Dice 0.765 / ASD 1.633 mm
  - 判断：段级对齐提供相邻参考段间残余不一致的补充校正，去掉后一致性小幅下降
- **w/o Contour Refinement（去轮廓细化）** ｜ 状态：已报告
  - 设置：去掉 $\mathbf{R}_i$
  - 结果：N1–H Dice 0.842 / ASD 1.222 mm；N2–H Dice 0.727 / ASD 1.834 mm
  - 判断：全局轮廓细化在局部运动校正后改善解剖连续性，去掉后横向脊线更明显
- **w/o Force Guidance（去力引导）** ｜ 状态：已报告
  - 设置：均匀空间参考，参考帧数量与完整方法相同，去掉呼吸相位信息
  - 结果：N1–H Dice 0.591 / ASD 3.452 mm；N2–H Dice 0.372 / ASD 4.657 mm
  - 判断：力引导参考选择是评估的消融中解剖一致性下降最大的组件，对后续运动校正至关重要
- **Translation-only（仅平移校正）** ｜ 状态：已报告
  - 设置：用 $\mathbf{D}_i$ 的中位数平移替代稠密位移场
  - 结果：N1–H Dice 0.873 / ASD 1.124 mm；N2–H Dice 0.708 / ASD 1.952 mm
  - 判断：N1 上与完整方法相当，N2 上较差，说明当单一平移不足以表示局部解剖运动时，空间变化的形变校正有额外收益
- **Base Checkpoint（未微调 USCorUNet）** ｜ 状态：已报告
  - 设置：用发布的 USCorUNet Base 检查点做运动校正
  - 结果：N1–H Dice 0.875 / ASD 1.116 mm；N2–H Dice 0.752 / ASD 1.714 mm
  - 判断：呼吸特定微调在 N2 上改善（Dice 0.752→0.784，ASD 1.714→1.491 mm），N1 上 Base 略好，整体为一次采集受益、另一次相当
- **面外运动补偿消融** ｜ 状态：不适用
  - 设置：论文未设置面外运动估计或补偿的消融配置
  - 结果：材料未报告
  - 判断：论文自述当前框架主要处理面内运动，面外运动补偿是未来方向；该组件在当前设定下不存在独立消融
- **多受试者/多器官泛化消融** ｜ 状态：未报告
  - 设置：论文仅一名健康志愿者、胆囊
  - 结果：材料未报告
  - 判断：论文自述为初步活体可行性研究，未做多受试者或多器官消融

分析：消融结果支持三个组件的互补贡献。力引导参考选择影响最大——去掉后 Dice 降到 0.591 和 0.372，ASD 升到 3.452 和 4.657 mm，说明呼吸相位信息是后续形变校正的前提。稠密校正去掉后 N2 的 Dice 从 0.784 降到 0.493，而仅平移校正在 N1 上与完整方法相当（Dice 0.873 vs 0.873）但在 N2 上较差（0.708 vs 0.784），论文据此推断空间变化的形变校正在单一平移不足时提供额外收益。段对齐和轮廓细化的去掉带来较小但一致的下降，论文认为它们提供互补的残余不一致校正。网络微调方面，Base 检查点在 N1 上略好（Dice 0.875 vs 0.873），在 N2 上较差（0.752 vs 0.784），论文表述为“一次采集受益、另一次相当”。需要注意：所有消融配置共享完整方法得到的分割掩膜，只重算受影响的空间校正和重建阶段；所有体积都与同一个用完整框架重建的屏气参考比较。

**论文自述局限（§VI Discussion）**

- 当前框架主要处理面内解剖运动；扫描速度 2 mm/s 较慢以减小沿扫描方向的帧间位移，面外运动下局部形变校正和全局细化只能部分缓解残余不一致。
- 机器人估计的交互力是呼吸运动的间接代理，受探头-组织交互、局部组织特性和控制器动力学影响。
- 实验中志愿者自发呼吸、未规定呼吸频率，且避免深呼吸以保持胆囊可见；扩展到更大呼吸幅度仍是重要方向。
- 本研究是健康志愿者的初步活体研究，独立力测量仅在静态接触条件下进行；屏气重建是比较参考而非绝对解剖精度。
- 需要在多受试者、多腹部器官和多种呼吸条件下进一步验证以确立更广泛适用性。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 提出一个呼吸运动感知的机器人超声框架，整合顺应扫描、力引导参考选择和分层运动补偿（稠密面内形变、段间对齐、全局轮廓细化），用于自由呼吸三维超声成像。
- 在健康志愿者胆囊活体实验中，相对仅位姿融合，完整框架把两次扫描对的平均 Dice 从 0.589 提升到 0.829，平均 ASD 从 2.756 mm 降到 1.315 mm（降低 52.3%）。
- 消融显示力引导参考选择影响最大，稠密校正、段对齐和轮廓细化提供互补贡献；呼吸特定微调在 N2 上改善、N1 上相当。
- 机器人估计的接触力可作为呼吸代理，无需额外传感设备。

**结论成立的条件**

- 一名健康志愿者、胆囊、有限幅度自发呼吸（避免深呼吸）。
- 两次自由呼吸采集（N1、N2）与一次屏气采集（H），同一机器人坐标系、未重新定位受试者。
- 评估限于共同采集支撑域，屏气重建作为比较参考而非独立解剖真值。
- 探头朝向近似固定、成像平面近似垂直于扫描方向，面内运动为主。
- 接触力调节仅在静态表面用外部力传感器验证；活体呼吸期间动态力跟踪未定量评估。

**仍不确定或未覆盖的部分**

- 面外运动补偿：论文自述当前主要处理面内运动，面外运动是未来方向。
- 更大呼吸幅度和复杂呼吸模式下的表现：材料未报告。
- 多受试者、多腹部器官的泛化：材料未报告。
- 活体呼吸期间接触力动态跟踪精度：材料明确说因无独立力测量未定量评估。
- 绝对重建精度：屏气参考不是独立真值，材料未报告绝对精度评估。
- 与隐式神经表示等其他呼吸补偿路线的直接对比：材料未报告。

> **带走一句话**
>
> 这篇论文的可行性证据是：在有限幅度自由呼吸的胆囊扫描中，把机器人接触力当呼吸代理来选参考帧、再做局部到全局的分层运动校正，能显著改善与屏气参考的解剖一致性；但结论目前只覆盖一名健康志愿者、面内运动为主、屏气参考而非真值的初步场景。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要 — “Compared with pose-only compounding, the proposed framework improves the mean Dice score from 0.589 to 0.829 and reduces the mean average surface distance by 52.3% across two acquisitions evaluated against a breath-hold reference.” 支持：主结果：完整框架相对仅位姿融合的平均 Dice 从 0.589 到 0.829、平均 ASD 降低 52.3%，且评估基于两次采集对屏气参考。
- **[S2]** §V-C 表 IV — “The proposed framework achieves Dice scores of 0.873 and 0.784, with corresponding ASDs of 1.139 and 1.491 mm for N1–H and N2–H, respectively.” 支持：主结果分扫描数值：N1–H 与 N2–H 的 Dice 和 ASD。
- **[S3]** §I Introduction 第 2 段 — “Accurate probe localization alone is therefore insufficient to ensure anatomically consistent reconstruction under respiratory motion.” 支持：缺口：仅靠精确探头定位不足以在呼吸运动下保证解剖一致重建。
- **[S4]** §I Introduction 第 3 段 — “Nevertheless, maintaining stable probe–tissue interaction does not necessarily ensure internal anatomical consistency, while local motion correction may leave residual inconsistencies across the entire sweep.” 支持：缺口：稳定探头-组织接触不保证内部解剖一致，局部运动校正可能留下全扫描范围的残余不一致。
- **[S5]** §III-A1 式(1) — “$F_{n}=\mathbf{n}^{\mathrm{T}}(\hat{\mathbf{f}}_{\mathrm{ext}}-\mathbf{f}_{b}),$” 支持：方法：法向交互力由机器人估计外部力投影到接触方向得到，是顺应控制和呼吸代理的信号来源。
- **[S6]** §III-B2 — “Beyond contact force regulation, the robot-estimated external force provides a respiratory surrogate for reference selection.” 支持：解决思路：机器人估计外部力被复用为呼吸代理用于参考帧选择。
- **[S7]** §III-C2 式(14) — “$\mathbf{X}_{i}^{\mathrm{final}}(\mathbf{p})=\begin{bmatrix}\mathbf{x}+\mathbf{R}_{i}(\mathbf{x})\\ s_{i}\end{bmatrix},$” 支持：方法：最终共享空间映射整合稠密形变、段间对齐和全局轮廓细化。
- **[S8]** §V-D 消融分析 — “Removing force guidance leads to the largest deterioration in anatomical agreement among the evaluated ablations.” 支持：消融：力引导参考选择是评估的消融中解剖一致性下降最大的组件。
- **[S9]** §V-D 消融分析 — “Translation-only correction achieves comparable anatomical agreement to the full method for N1 but performs less favorably for N2, where Dice decreases from 0.784 to 0.708 and ASD increases from 1.491 to 1.952 mm.” 支持：消融：仅平移校正在 N1 上与完整方法相当、N2 上较差，说明空间变化形变校正在单一平移不足时有额外收益。
- **[S10]** §V-A 接触力调节 — “Because independent force measurements were unavailable during respiration, dynamic force tracking accuracy was not quantitatively assessed.” 支持：局限：活体呼吸期间动态力跟踪精度未定量评估。
- **[S11]** §IV-D 评估 — “The breath-hold reconstruction is treated as a comparison reference rather than independent anatomical ground truth.” 支持：条件：屏气重建是比较参考而非独立解剖真值，评估是跨扫描一致性。
- **[S12]** §VI Discussion — “The current framework primarily addresses in-plane anatomical motion.” 支持：局限：当前框架主要处理面内解剖运动。
- **[S13]** §VI Discussion — “In the current experiments, the volunteer breathed spontaneously without a prescribed respiratory frequency, while deep breathing was avoided to maintain gallbladder visibility throughout the sweep.” 支持：条件：志愿者自发呼吸、未规定频率、避免深呼吸以保持胆囊可见。
- **[S14]** §V-D 消融分析 — “Compared with the released Base checkpoint, the adapted USCorUNet improves the Dice score from 0.752 to 0.784 and reduces ASD from 1.714 to 1.491 mm for N2–H.” 支持：消融：呼吸特定微调在 N2 上改善 Dice 和 ASD。
- **[S15]** §V-D 消融分析 — “Comparable performance is observed for N1–H, where the Base checkpoint achieves marginally better anatomical agreement.” 支持：消融：N1 上 Base 检查点略好，微调整体为一次采集受益、另一次相当。

**论文自述局限**

- 当前框架主要处理面内解剖运动；扫描速度 2 mm/s 较慢以减小沿扫描方向的帧间位移，面外运动下局部形变校正和全局细化只能部分缓解残余不一致（§VI）。
- 机器人估计的交互力是呼吸运动的间接代理，受探头-组织交互、局部组织特性和控制器动力学影响（§VI）。
- 实验中志愿者自发呼吸、未规定呼吸频率，且避免深呼吸以保持胆囊可见；扩展到更大呼吸幅度仍是重要方向（§VI）。
- 本研究是健康志愿者的初步活体研究，独立力测量仅在静态接触条件下进行；屏气重建是比较参考而非绝对解剖精度（§VI）。
- 需要在多受试者、多腹部器官和多种呼吸条件下进一步验证以确立更广泛适用性（§VI）。

**建议后续验证**

- 在多名受试者、多个腹部器官（如肝脏、肾脏）和多种呼吸模式（包括更大呼吸幅度）下重复评估，检验框架泛化性。
- 在活体呼吸期间引入独立力测量或外部呼吸监测，定量评估动态力跟踪精度和力代理与真实呼吸相位的一致性。
- 增加面外运动估计与补偿模块，并在存在明显面外运动的扫描中做消融验证。
- 与隐式神经表示等其他呼吸补偿重建路线在同一数据上做直接对比。
- 使用独立解剖真值（如配准的CT/MRI或屏气多角度重建）评估绝对重建精度，而不仅是跨扫描一致性。
- 在更多扫描对和不同呼吸相位条件下检验力引导参考选择与均匀参考的差异是否稳定。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46984/fig-02.png)

*图 2：Fig. 2: Overview of the proposed respiratory motion-aware robotic US framework. (a) Compliant robotic scanning and synchronized acquisition. (b) Anatomical segmentation, force-guided reference selection, dense deformation correction, and inter-segment alignment. (c) Global contour modeling and anatomical refinement. (d) Motion-compensated 3D reconstruction through shared-map fusion. ｜ 出处：https://arxiv.org/html/2612.46984v1/figures/pipeline.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46984/fig-03.png)

*图 3：Fig. 3: Local scan coordinate system and valid US imaging region. ｜ 出处：https://arxiv.org/html/2612.46984v1/figures/image_coordinates.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46984/fig-04.png)

*图 4：Fig. 4: Force-guided respiratory reference selection. (a) Robot-estimated external force. (b) Filtered force signal and selected references. (c) Spatial extent of the resulting reference segments. ｜ 出处：https://arxiv.org/html/2612.46984v1/figures/reference_selection.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46984/fig-05.png)

*图 5：Fig. 5: Experimental evaluation of contact force regulation on a static surface using an external force sensor. ｜ 出处：https://arxiv.org/html/2612.46984v1/figures/results_force.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46984/fig-06.png)

*图 6：Fig. 6: 3D US reconstruction of N1 using (a) pose-only compounding and (b) the full framework, visualized in the US, sweep–depth, and sweep–lateral planes. Identical section positions, physical scales, and intensity windows are used. ｜ 出处：https://arxiv.org/html/2612.46984v1/figures/results_pose_full_n1.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
