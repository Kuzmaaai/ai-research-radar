# TCGSB: Tooth Contour-Guided Schrödinger Bridge for Anatomy-Preserving Motion Artifact Correction in Oral CBCT

> 单篇精读 · SINGLE

**核心主张：**用牙齿轮廓引导的退化端点，让薛定谔桥在口腔CBCT中保住牙髓等精细解剖。

- 作者：Yujie Liu、Haijun Yu、Kexian Xie、Yikuang Yuluo、Ao Wang、Shuangyang Zhong、Zihao Wang、Fenglin Liu、Yixing Huang
- 机构：未注明
- 发布时间：2026-12-30
- 来源：AAAI 2027 · arXiv cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48302v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

口腔锥形束CT（CBCT）在牙科诊断和治疗规划中很常用：它提供高分辨率三维可视化，辐射剂量又低于常规CT。但它的采集时间相对较长，因此对患者运动特别敏感。不自主的头部或下颌运动破坏了不同投影视角之间的几何一致性，重建图像里就会出现条纹、重影、双轮廓和清晰度下降。这些伪影会扭曲牙齿轮廓，并遮挡诊断上重要的解剖结构，尤其是牙髓及其细窄的根管分支。严重退化还可能迫使患者重复扫描，带来额外辐射。

这篇论文值得读的地方在于，它把“运动伪影校正”和“精细解剖结构是否被保住”这两件事明确拆开来看。作者指出，常用的PSNR和SSIM强调像素级保真，但牙髓在CBCT体积中只占很小一部分，它的缺失、收缩或断裂对全局PSNR和SSIM影响有限，却可能具有临床重要性。因此论文提出一个假设：全局图像保真度的提升，不一定意味着精细牙科解剖被完整保留。这个假设直接决定了它后面为什么用牙髓分割指标来评价，而不是只看PSNR/SSIM。

从方法背景看，扩散模型已被用于有限角度CT重建、低剂量去噪和条纹伪影抑制；扩散桥模型把复原表述为源分布到目标分布之间的随机传输。图像到图像薛定谔桥（I2SB）从退化图像而不是高斯噪声出发，让保留的解剖信息引导随机精修。但端点引导的精修依赖退化端点仍保留可靠的结构信息，而CBCT运动恰恰可能破坏这个前提：牙齿轮廓被扭曲，精修前就引入了解剖上不正确的牙齿结构。论文正是针对这个环节做改动。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于“口腔CBCT运动伪影校正”这条线，具体是图像域（image-domain）的复原方法：不显式估计患者运动轨迹，而是把重建后的运动受损切片映射到干净切片。它同时借力了扩散/薛定谔桥复原这条线，以及解剖感知复原与评价这条线（用牙齿和牙髓分割来做解剖监督与评估）。

*任务设定：输入、输出与成功标准*

| 项目 | 内容 |
| --- | --- |
| 输入 | 运动受损的口腔CBCT重建切片 $\boldsymbol{X}$（单通道，$488\times 488$）；推理时只需要这一项 |
| 输出 | 校正后的切片 $\widehat{\boldsymbol{Y}}$；对3D数据逐切片独立推理后按原空间顺序重组为3D体积 |
| 成功标准（全局） | PSNR、SSIM 提升 |
| 成功标准（解剖） | 用固定的TIPs模型做牙齿和牙髓分割，报告 recall、DSC、HD95；牙髓指标是论文强调的重点 |
| 评价单位 | 每个重组后的3D测试体积计算指标；PSNR/SSIM逐切片计算后在患者内平均；患者级配对t检验（n=8） |

需要说明的是，论文把任务形式化为图像域映射：从重建的运动受损切片 $\boldsymbol{X}$ 到干净目标 $\boldsymbol{Y}$，不显式估计各视角的运动参数。成功标准里有一个关键限定：由于没有无伪影的临床真值，真实运动数据用刚性配准后的第二次扫描作为近似参考，论文明确把临床测量解释为探索性的病例级观察，而不是对真值的独立验证。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法大致卡在两个地方。第一类是运动补偿方法：它们估计患者运动轨迹并把它纳入重建过程，能利用采集几何，但通常需要原始投影数据、反复重建和准确的运动估计，而在复杂或突发运动下这些条件很难满足。第二类是学习型方法：它们直接从重建图像或反投影表示中校正运动退化，避免了显式轨迹估计，但大多数方法被期望同时去除全局伪影并恢复精细解剖细节，往往忽略了牙齿几何。

更深一层的缺口在评价与优化目标上。端到端学习已成为图像复原的主流范式，但它们的优化和评价仍以像素级保真为中心：逐像素重建目标鼓励与参考图像一致，PSNR和SSIM总结整幅图的保真度。在口腔CBCT中，牙髓只占体积的一小部分，它的遗漏、收缩或断裂对全局PSNR/SSIM影响有限，尽管这些结构错误在临床上很重要。论文引用CT重建领域的类似报告（Lin et al. 2025）来支持这一判断。

第三层缺口在扩散桥的端点假设上。I2SB从退化图像出发做随机精修，但端点引导的精修依赖退化端点保留可靠的结构信息。CBCT运动可能扭曲牙齿轮廓，在精修前就引入解剖上不正确的牙齿结构；如果没有显式的牙齿区域和边界引导，从这个端点直接精修可能传播轮廓错误，无法可靠恢复精细牙髓结构。

**前作/既有路线及其局限**

- 运动补偿重建（Gu et al. 2017; Eldib et al. 2018; Niebler et al. 2019; Sun et al. 2021; Birklein et al. 2023）：利用采集几何，但需要原始投影、反复重建和准确运动估计，复杂或突发运动下难以获得。
- 学习型图像/反投影域校正（Hu et al. 2019; Ko et al. 2021; Lin et al. 2024; Zeng et al. 2025）：避免显式轨迹估计，但多数被期望同时去全局伪影和恢复精细细节，常忽略牙齿几何。
- 确定性复原网络（Restormer, NAFNet, DFPIR等）：在自然图像复原上强，但优化与评价以像素级保真为中心，对牙髓这类小结构不敏感。
- 扩散/桥模型（CoreDiff, I2SB）：I2SB从退化图像出发保留解剖信息，但端点引导依赖退化端点结构可靠；运动扭曲牙齿轮廓时，直接精修可能传播轮廓错误。

> **缺口一句话**
>
> 现有方法要么需要难以获得的运动估计，要么在像素级目标下忽略牙齿几何；而I2SB这类桥模型又默认退化端点结构可靠——CBCT运动恰恰破坏了这个前提，导致精修前就带着错误的牙齿轮廓。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改的环节是“退化端点”，而不是改桥的采样过程或加一个分割损失。理由来自对I2SB工作方式的分析：I2SB从退化图像出发，让保留的解剖信息引导随机精修；端点引导的精修依赖退化端点保留可靠的结构信息。CBCT运动会在精修前就扭曲牙齿轮廓、引入解剖上不正确的牙齿结构。如果直接从这个端点精修，轮廓错误可能被传播，精细牙髓结构难以可靠恢复。因此，与其在桥内部加约束，不如先把送入桥的起点修好。

具体做法是两阶段：第一阶段用牙齿轮廓引导模块（TCGM）从运动受损切片和它的Restormer初步复原中联合预测牙齿区域响应和边界响应，用融合后的门控图去调制复原残差，构造一个“结构引导的退化端点” $\boldsymbol{Y}_{1}$；第二阶段用I2SB把 $\boldsymbol{Y}_{1}$ 精修到干净目标。这样，确定性结构校正和扩散桥精修各司其职：前者主要恢复粗粒度牙齿解剖，后者抑制残余伪影并恢复局部细节。

> **改动逻辑**
>
> 不改桥的目标函数，也不把分割损失塞进桥里；而是把结构引导放在桥的“入口”——用牙齿区域和边界响应调制残差，让送入I2SB的退化端点本身就更可靠。论文明确说：第二阶段保留标准I2SB目标，结构引导通过源端点 $\boldsymbol{Y}_{1}$ 进入桥，而不是通过额外的分割损失。

> **借力点、代价与适用边界**
>
> 借力点：Restormer提供初步复原；冻结的TIPs模型在模拟训练图像上生成牙齿区域和边界伪标签，用于结构监督；I2SB支持一步推理，采样时间相对常规扩散模型大幅减少。代价：两阶段顺序执行，参数量和推理时间增加（TCGSB 60.110M参数、219.676 ms/切片，对比I2SB 29.005M、50.299 ms/切片）；峰值显存因两模型不同时执行而保持可控。适用边界：论文自述在严重运动、牙齿结构几乎无法分辨时，不准确的第一阶段初始化会导致I2SB生成局部不一致或无支撑的结构；此外TIPs同时用于结构监督和评价，可能引入评价偏差。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

TCGSB是一个两阶段图像域框架。第一阶段TCGM：先用Restormer从运动受损切片得到初步复原，再联合预测牙齿区域和边界响应，用融合门控调制复原残差，得到结构引导的退化端点。第二阶段I2SB：从这个端点出发做随机桥精修，抑制残余伪影并恢复局部解剖细节。下面按输入输出、步骤、公式和贯穿例子展开。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| TCGM（第一阶段） | 运动受损切片 $\boldsymbol{X}$ | 结构引导的退化端点 $\boldsymbol{Y}_{1}$ |
| I2SB（第二阶段） | $\boldsymbol{Y}_{1}$ | 最终校正切片 $\widehat{\boldsymbol{Y}}$ |
| 训练时额外输入 | 干净参考切片 $\boldsymbol{Y}$、牙齿区域伪标签 $\boldsymbol{M}$、边界伪标签 $\boldsymbol{B}$ | — |
| 推理时 | 仅需 $\boldsymbol{X}$ | $\widehat{\boldsymbol{Y}}$；3D数据逐切片推理后重组 |

**操作步骤**

1. **步骤1：初步复原与残差**：用单通道Restormer $F_{\boldsymbol{\theta}}$ 从 $\boldsymbol{X}$ 得到初步复原 $\boldsymbol{Y}_{0}=F_{\boldsymbol{\theta}}(\boldsymbol{X})$，定义复原残差 $\boldsymbol{R}=\boldsymbol{Y}_{0}-\boldsymbol{X}$。训练时干净图像 $\boldsymbol{Y}$ 只作为监督。
2. **步骤2：预测牙齿区域与边界响应**：把 $\boldsymbol{X}$ 和 $\boldsymbol{Y}_{0}$ 沿通道维拼接成两通道张量，送入结构预测头 $H_{\boldsymbol{\psi}}$（$3\times3$卷积、GELU、$1\times1$卷积），经sigmoid得到软牙齿区域响应 $\widehat{\boldsymbol{M}}$ 和边界响应 $\widehat{\boldsymbol{B}}$，均在$[0,1]$。
3. **步骤3：融合门控并调制残差**：构造门控图 $\boldsymbol{A}=1+\alpha\widehat{\boldsymbol{M}}+\beta\widehat{\boldsymbol{B}}$，输出 $\boldsymbol{Y}_{1}=\boldsymbol{X}+\boldsymbol{A}\odot\boldsymbol{R}$。两个响应都低的地方门控接近1，保留基础Restormer校正；被牙齿区域和边界响应强调的位置，残差幅度增大。
4. **步骤4：结构感知监督**：冻结的TIPs模型（只在模拟训练患者上训练）对干净模拟训练图像生成牙齿区域伪标签 $\boldsymbol{M}$，边界伪标签 $\boldsymbol{B}$ 由TIPs牙齿分割导出。用BCE+Dice定义 $\mathcal{L}_{\mathrm{M}}$ 和 $\mathcal{L}_{\mathrm{B}}$，总目标 $\mathcal{L}_{\mathrm{TCGM}}=\|\boldsymbol{Y}_{1}-\boldsymbol{Y}\|_{1}+\mathcal{L}_{\mathrm{seg}}$，其中 $\mathcal{L}_{\mathrm{seg}}=\lambda_{\mathrm{M}}\mathcal{L}_{\mathrm{M}}+\lambda_{\mathrm{B}}\mathcal{L}_{\mathrm{B}}$。
5. **步骤5：I2SB桥精修**：冻结TCGM，为每个训练样本生成 $\boldsymbol{Y}_{1}$，把 $(\boldsymbol{Y},\boldsymbol{Y}_{1})$ 作为干净端点和退化端点训练桥网络 $G_{\boldsymbol{\phi}}$。训练时中间状态 $\boldsymbol{U}_{t}$ 从解析后验采样，网络预测指向干净端点的归一化方向。推理时从 $\boldsymbol{Y}_{1}$ 反向采样得到 $\widehat{\boldsymbol{Y}}$。

**公式**

```text
$\boldsymbol{Y}_{1}=\boldsymbol{X}+\boldsymbol{A}\odot\boldsymbol{R},\quad \boldsymbol{A}=1+\alpha\widehat{\boldsymbol{M}}+\beta\widehat{\boldsymbol{B}},\quad \boldsymbol{R}=\boldsymbol{Y}_{0}-\boldsymbol{X}$
```

**白话：**白话解释：$\boldsymbol{X}$是运动受损切片，$\boldsymbol{Y}_{0}$是Restormer初步复原，$\boldsymbol{R}$是两者之差（复原想改动的量）。$\widehat{\boldsymbol{M}}$和$\widehat{\boldsymbol{B}}$是预测的牙齿区域和边界响应，取值0到1。$\boldsymbol{A}$是门控图：两个响应都低时接近1，保留基础校正；在牙齿区域和边界处变大，放大残差。$\odot$是逐元素乘。最终$\boldsymbol{Y}_{1}$是在原图上按门控放大复原残差得到的结构引导退化端点。

**公式**

```text
$\boldsymbol{U}_{t}=\frac{\bar{v}_{t}}{v_{t}+\bar{v}_{t}}\boldsymbol{Y}+\frac{v_{t}}{v_{t}+\bar{v}_{t}}\boldsymbol{Y}_{1}+\sqrt{\frac{v_{t}\bar{v}_{t}}{v_{t}+\bar{v}_{t}}}\boldsymbol{\xi}$
```

**白话：**白话解释：这是I2SB训练时中间状态$\boldsymbol{U}_{t}$的解析后验采样。$v_{t}$和$\bar{v}_{t}$是从两个端点累积的扩散方差，$\boldsymbol{\xi}$是标准高斯噪声。$t=0$时$\boldsymbol{U}_{t}$退化为干净图像$\boldsymbol{Y}$，$t=1$时退化为结构引导退化端点$\boldsymbol{Y}_{1}$。所以反向采样是从$\boldsymbol{Y}_{1}$精修向$\boldsymbol{Y}$，而不是从噪声生成。

**公式**

```text
$\mathcal{L}_{\mathrm{SB}}=\mathbb{E}_{t,\boldsymbol{\xi}}\left[\left\|G_{\boldsymbol{\phi}}(\boldsymbol{U}_{t},t)-\frac{\boldsymbol{U}_{t}-\boldsymbol{Y}}{\sqrt{v_{t}}}\right\|_{2}^{2}\right]$
```

**白话：**白话解释：桥网络$G_{\boldsymbol{\phi}}$在时间$t$看到中间状态$\boldsymbol{U}_{t}$，要预测从$\boldsymbol{U}_{t}$指向干净端点$\boldsymbol{Y}$的归一化方向$(\boldsymbol{U}_{t}-\boldsymbol{Y})/\sqrt{v_{t}}$。损失是预测方向与真实方向的均方误差，对随机时间步和噪声取期望。

> **贯穿例子：一张运动受损的牙科切片**
>
> 假设输入是一张$488\times488$单通道切片$\boldsymbol{X}$，牙齿轮廓有双影、牙髓区域模糊。第一步，Restormer给出初步复原$\boldsymbol{Y}_{0}$，残差$\boldsymbol{R}=\boldsymbol{Y}_{0}-\boldsymbol{X}$在牙齿边缘和伪影处较大。第二步，结构预测头同时看$\boldsymbol{X}$和$\boldsymbol{Y}_{0}$，输出牙齿区域响应$\widehat{\boldsymbol{M}}$和边界响应$\widehat{\boldsymbol{B}}$：在牙齿内部和轮廓处响应高，在背景处低。第三步，门控$\boldsymbol{A}=1+0.2\widehat{\boldsymbol{M}}+0.5\widehat{\boldsymbol{B}}$在牙齿边界处最大（因为$\beta=0.5$大于$\alpha=0.2$），背景处接近1；$\boldsymbol{Y}_{1}=\boldsymbol{X}+\boldsymbol{A}\odot\boldsymbol{R}$在牙齿区域放大复原残差，在背景保留基础校正。第四步，I2SB从$\boldsymbol{Y}_{1}$出发做一步反向采样，抑制残余条纹并恢复牙髓的连续性，得到$\widehat{\boldsymbol{Y}}$。论文的定性观察是：只用I2SB时牙髓仍不连续；只用TCGM时牙齿轮廓更干净但牙髓仍缺失；完整TCGSB的牙髓形态更接近真值。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：从48例无明显运动伪影的临床CBCT中按患者划分34/6/8例用于训练/验证/测试。模拟运动数据通过给投影几何施加视角相关的六自由度刚体运动合成，轨迹结合平滑变化和偶发突变；每个重建体积332层、$488\times488$。训练和验证每例选83对切片，测试每例保留全部332层。另有16例有可见运动伪影的真实运动病例，多数还伴有不同程度的金属伪影；定量评价用第二次采集经刚性配准后作为参考。对比基线为U-Net、NAFNet、DFPIR、CoreDiff、I2SB，均用公开实现并在同一数据集上训练测试。

*模拟运动数据上的定量对比（Table 1；Recall/DSC为%，HD95为mm，PSNR为dB）*

| 方法 | 牙齿 Recall | 牙齿 DSC | 牙齿 HD95 | 牙髓 Recall | 牙髓 DSC | 牙髓 HD95 | PSNR | SSIM |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Uncorrected | 37.66 | 60.63 | 8.73 | 8.55 | 16.30 | 25.58 | 29.90 | 0.7665 |
| DFPIR | 23.16 | 55.21 | 12.78 | 7.83 | 18.97 | 26.89 | 30.98 | 0.8460 |
| U-Net | 49.09 | 71.51 | 5.27 | 16.49 | 30.11 | 13.85 | 32.21 | 0.8770 |
| CoreDiff | 48.49 | 69.10 | 5.20 | 19.62 | 27.13 | 11.00 | 30.58 | 0.8505 |
| NAFNet | 58.66 | 76.92 | 4.16 | 28.14 | 38.37 | 8.96 | 33.85 | 0.9029 |
| I2SB | 69.19 | 80.06 | 1.53 | 29.10 | 40.52 | 2.69 | 32.57 | 0.8798 |
| TCGSB (Ours) | 78.63** | 86.77* | 1.06** | 54.25*** | 57.26*** | 1.32*** | 34.15 | 0.9085 |

数字解读：TCGSB在牙齿和牙髓的全部六个TIPs指标上最好。相对最强的牙髓指标基线I2SB，牙髓recall和DSC分别提升25.15和16.74个百分点，HD95降低1.37 mm；PSNR和SSIM分别提升1.58 dB和0.0287。但论文明确指出，TCGSB相对全局指标第二名NAFNet的差距未达统计显著（$p_{\mathrm{PSNR}}=0.3153$，$p_{\mathrm{SSIM}}=0.0998$）。这个反差正是论文的核心论据：小牙髓结构的错误对PSNR/SSIM影响有限，全局像素保真度不能完全反映精细解剖是否被保留。真实运动数据上，16例中TCGSB把牙髓recall/DSC从I2SB的35.64%/43.57%提升到53.22%/53.33%。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持TCGSB在六个TIPs指标上最好；S2支持相对I2SB的牙髓指标提升幅度；S3支持PSNR/SSIM相对NAFNet不显著，从而支撑“全局保真不等于精细解剖保留”的论点。

> **读数字前先看条件**
>
> 第一，模拟运动数据是合成的，运动轨迹是视角相关六自由度刚体运动，真实运动可能更复杂。第二，解剖指标用固定的TIPs模型分割，干净参考或配准体积的分割作为伪参考掩码；论文自己承认TIPs同时用于结构监督和评价，可能引入评价偏差，需要人工或临床标注的独立验证。第三，真实运动数据没有无伪影真值，用刚性配准的第二次扫描作近似参考，论文把临床测量解释为探索性病例级观察。第四，统计检验基于8例患者（n=8）的配对t检验，样本量小。第五，所有随机推理方法使用固定采样种子，且I2SB推理只用一步采样。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **Restormer（仅初步复原骨干）** ｜ 状态：已报告
  - 设置：只用Restormer从运动受损切片复原，不加TCGM门控和I2SB精修
  - 结果：牙齿 Recall 23.95、DSC 36.41、HD95 8.64；PSNR 31.09、SSIM 0.8604（Table 2）
  - 判断：相对未校正结果（Table 1）所有指标改善，说明初步复原骨干本身有效
- **TCGM（牙齿轮廓引导模块）** ｜ 状态：已报告
  - 设置：Restormer + 牙齿区域/边界响应门控调制残差，输出结构引导退化端点
  - 结果：牙齿 Recall 31.35、DSC 47.37、HD95 8.46；PSNR 33.78、SSIM 0.9031（Table 2）
  - 判断：相对Restormer进一步提升，说明牙齿区域和边界引导的残差调制在初步复原骨干之外有贡献；但牙髓仍缺失（Figure 5观察）
- **TCGSB（TCGM + I2SB完整两阶段）** ｜ 状态：已报告
  - 设置：以TCGM输出作为I2SB的退化端点，再做桥精修
  - 结果：牙齿 Recall 54.25、DSC 57.26、HD95 1.32；PSNR 34.15、SSIM 0.9085（Table 2/3）
  - 判断：相对直接I2SB（Table 1）和TCGM单独，所有牙齿和牙髓分割指标更好；PSNR/SSIM相对TCGM增益较小，说明桥精修主要利于精细结构保留而非全局像素保真
- **直接I2SB（无TCGM端点构造）** ｜ 状态：已报告
  - 设置：从原始运动受损切片直接做I2SB精修
  - 结果：牙齿 Recall 69.19、DSC 80.06、HD95 1.53；牙髓 Recall 29.10、DSC 40.52、HD95 2.69（Table 1）
  - 判断：作为对比基线，牙髓指标明显低于TCGSB；Figure 5观察其牙髓不连续
- **门控系数α、β的敏感性分析** ｜ 状态：未报告
  - 设置：论文设定α=0.2、β=0.5，但材料未报告不同取值的对比实验
  - 结果：材料未提供
  - 判断：无法判断门控系数选择对结果的影响
- **结构监督损失权重λ_M、λ_B的消融** ｜ 状态：未报告
  - 设置：论文设定λ_M=0.025、λ_B=0.05，但材料未报告去掉或改变权重的对比
  - 结果：材料未提供
  - 判断：无法判断结构监督各项的相对贡献
- **TIPs伪标签质量对TCGM的影响** ｜ 状态：未报告
  - 设置：冻结TIPs模型生成牙齿区域和边界伪标签；材料未报告用不同分割模型或人工标注替代的对比
  - 结果：材料未提供
  - 判断：无法判断伪标签误差对端点构造的影响
- **I2SB采样步数的影响** ｜ 状态：未报告
  - 设置：推理使用一步采样；材料未报告多步采样的对比
  - 结果：材料未提供
  - 判断：无法判断一步采样是否损失精度

分析：消融的叙事很清晰——Restormer提供基础校正，TCGM通过牙齿区域和边界引导的残差调制进一步改善牙齿轮廓，但确定性端点构造主要恢复粗粒度牙齿解剖，牙髓仍缺失；I2SB桥精修补上精细结构，使牙髓指标大幅提升。论文特别指出，TCGSB相对TCGM的PSNR/SSIM增益较小，但解剖指标和Figure 5第二行恢复的牙髓细节表明，桥精修主要利于精细结构保留而非全局像素保真。计算效率方面，TCGSB因两阶段顺序执行而增加参数量和推理时间，但峰值显存因两模型不同时执行而保持可控；论文称推理仅0.2 s/切片，并认为相对牙齿和牙髓保留的显著提升，这一额外开销是效率与解剖保真之间有利的权衡。

**论文自述局限**

- 严重运动下牙齿结构几乎无法分辨时，不准确的第一阶段初始化会导致I2SB生成局部不一致或无支撑的结构（Figure 2红色放大区域）。
- TIPs同时用于结构监督和评价，可能引入评价偏差；需要人工或临床标注的独立验证。
- 真实运动数据没有无伪影真值，刚性配准的第二次扫描只作为近似参考，临床测量是探索性病例级观察。
- 未来工作将聚焦于提升严重运动下的校正鲁棒性。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- TCGSB在模拟运动数据上取得所有六个牙齿和牙髓TIPs指标的最佳表现；相对I2SB，牙髓recall和DSC提升25.15和16.74个百分点，HD95降低1.37 mm。
- TCGSB的PSNR/SSIM相对NAFNet的差距未达统计显著（p=0.3153和0.0998），支持“全局像素保真度不能完全反映精细牙科解剖保留”的假设。
- 两阶段分工：TCGM构造结构更可靠的退化端点，I2SB精修第一阶段未解决的解剖细节。
- 真实运动数据上，16例中牙髓recall/DSC从I2SB的35.64%/43.57%提升到53.22%/53.33%；在金属伪影区域也表现出稳定校正。
- 计算开销增加但峰值显存可控，论文认为这是有利的权衡。

**结论成立的条件**

- 运动数据是合成的视角相关六自由度刚体运动，轨迹含平滑变化和偶发突变；真实运动可能更复杂。
- 解剖指标依赖固定的TIPs模型分割，伪参考掩码来自干净参考或配准体积；TIPs只在模拟训练患者上训练，未用模拟测试或临床图像训练或微调。
- 真实运动数据的参考是刚性配准的第二次扫描，不是无伪影真值。
- 统计检验基于8例患者的配对t检验，样本量小。
- 推理时I2SB只用一步采样，随机方法使用固定采样种子。

**仍不确定或未覆盖的部分**

- 门控系数α、β和结构监督权重λ_M、λ_B的敏感性未报告。
- TIPs伪标签质量对TCGM的影响未报告。
- I2SB采样步数（一步 vs 多步）的影响未报告。
- 严重运动下第一阶段初始化失败的具体边界和缓解手段未给出。
- TIPs同时用于监督和评价带来的偏差程度未量化；需要人工或临床标注的独立验证。
- 真实运动数据的定量结果只有牙髓recall/DSC两个数字，其他指标未在材料中给出。

> **带走一句话**
>
> 在口腔CBCT运动伪影校正中，与其在桥内部加约束，不如先用牙齿区域和边界响应把送入薛定谔桥的退化端点修可靠——但这一招的代价是两阶段开销，且在严重运动、端点本身不可靠时会失效。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §Experiments 主结果第1段（Table 1 讨论） — “TCGSB achieves the best performance across all six TIPs-based metrics for tooth and pulp preservation.” 支持：TCGSB在六个牙齿和牙髓TIPs指标上均取得最佳表现
- **[S2]** §Experiments 主结果第1段（Table 1 讨论） — “TCGSB improves pulp recall and DSC over I2SB by 25.15 and 16.74 percentage points, respectively, while reducing HD95 by 1.37 mm.” 支持：相对I2SB的牙髓recall/DSC提升25.15/16.74个百分点，HD95降低1.37 mm
- **[S3]** §Experiments 主结果第1段（Table 1 讨论） — “However, its margins over NAFNet, the runner-up on these global metrics, do not reach statistical significance ( $p_{\mathrm{PSNR}}=0.3153$ and $p_{\mathrm{SSIM}}=0.0998$ ).” 支持：PSNR/SSIM相对NAFNet不显著，支撑全局保真不等于精细解剖保留的论点
- **[S4]** §Experiments 主结果第1段（Table 1 讨论） — “This discrepancy suggests that errors in small pulp structures have a limited effect on PSNR and SSIM, which primarily emphasize pixel-level fidelity across the entire image.” 支持：小牙髓结构错误对PSNR/SSIM影响有限，解释解剖指标与全局指标的反差
- **[S5]** §Experiments 真实运动数据第2段 — “Across the 16 real-motion cases, TCGSB improves pulp recall/DSC over I2SB from 35.64%/43.57% to 53.22%/53.33%.” 支持：真实运动数据上16例的牙髓recall/DSC提升
- **[S6]** §Experiments 真实运动数据第2段 — “Moreover, sharing TIPs for both structural supervision and evaluation may introduce evaluation bias; independent validation with manual or clinical annotations remains needed.” 支持：论文自述TIPs同时用于监督和评价可能引入评价偏差
- **[S7]** §Experiments 真实运动数据第2段 — “Under severe motion where tooth structures are barely distinguishable, an inaccurate first-stage initialization can cause I2SB to generate locally inconsistent or unsupported structures” 支持：严重运动下第一阶段初始化不准确会导致I2SB生成局部不一致结构
- **[S8]** §Experiments 实验设置 Baselines and Evaluation 第2段 — “Since artifact-free clinical ground truth (GT) is unavailable, the rigidly registered second scan is used only as an approximate reference.” 支持：真实运动数据没有无伪影真值，配准第二次扫描只作近似参考
- **[S9]** §Experiments 实验设置 Baselines and Evaluation 第2段 — “Accordingly, the clinical measurements are interpreted as exploratory case-level observations rather than independent validation against GT.” 支持：临床测量被解释为探索性病例级观察而非对真值的独立验证
- **[S10]** §Experiments 实验设置 Baselines and Evaluation 第1段 — “Paired $t$ -tests are performed on the eight paired patient-level measurements ( $n=8$ ).” 支持：统计检验基于8例患者的配对t检验
- **[S11]** §Experiments 实验设置 Implementation Details 第1段 — “The bridge used 1,000 diffusion timesteps and one sampling step during inference.” 支持：I2SB推理只用一步采样
- **[S12]** §Experiments 实验设置 Implementation Details 第1段 — “The coefficients of the gate map were set to $\alpha=0.2$ and $\beta=0.5$.” 支持：门控系数设定为α=0.2、β=0.5
- **[S13]** §Experiments 实验设置 Implementation Details 第1段 — “Loss weights were set to $\lambda_{\mathrm{M}}=0.025$ and $\lambda_{\mathrm{B}}=0.05$.” 支持：结构监督损失权重设定为λ_M=0.025、λ_B=0.05
- **[S14]** §Experiments 消融 Component Analysis 第2段 — “Although the PSNR and SSIM gains over TCGM are relatively small, the improved anatomical metrics and the recovered pulp details in the second row of Figure 5 indicate that bridge refinement mainly benefits fine-structure preservation rather than global pixel fidelity.” 支持：桥精修主要利于精细结构保留而非全局像素保真
- **[S15]** §Experiments 消融 Computational Efficiency 第1段 — “Nevertheless, its peak memory consumption remains manageable because the two models are executed independently rather than simultaneously, with the intermediate result passed from the first stage to the second.” 支持：两模型不同时执行，峰值显存保持可控
- **[S16]** §Experiments 消融 Computational Efficiency 第1段 — “Moreover, TCGSB inference takes only 0.2 s per slice.” 支持：TCGSB推理约0.2 s/切片
- **[S17]** §Methodology Schrödinger Bridge Refinement 第2段 — “The second stage retains the standard I2SB objective; structural guidance enters the bridge through its source endpoint $\boldsymbol{Y}_{1}$ rather than through an additional segmentation loss.” 支持：第二阶段保留标准I2SB目标，结构引导通过源端点进入桥
- **[S18]** §Methodology Tooth Contour-Guided Degraded Endpoint Construction 第2段 — “Because $\widehat{\boldsymbol{M}},\widehat{\boldsymbol{B}}\in[0,1]$ , the gate remains close to one where both responses are low, retaining the base Restormer correction, and increases the residual magnitude at locations emphasized by the tooth-region and boundary responses.” 支持：门控在响应低处接近1保留基础校正，在牙齿区域和边界处放大残差
- **[S19]** §Methodology Tooth Contour-Guided Degraded Endpoint Construction 第3段 — “A frozen TIPs model, trained exclusively on the simulated training patients, is applied to each clean simulated training image to generate the tooth-region pseudo-label $\boldsymbol{M}$” 支持：冻结TIPs模型只在模拟训练患者上训练，用于生成牙齿区域伪标签
- **[S20]** §Experiments 实验设置 Datasets 第1段 — “We selected 48 clinical CBCT cases without noticeable motion artifacts and split them by patient into 34, 6, and 8 cases for training, validation, and testing, respectively.” 支持：48例临床CBCT按患者划分为34/6/8例
- **[S21]** §Experiments 实验设置 Datasets 第2段 — “Sixteen real-motion cases with visible motion artifacts were collected, most of which also exhibited varying degrees of metal artifacts.” 支持：16例真实运动病例，多数伴有金属伪影
- **[S22]** §Experiments 消融 Component Analysis 第1段 — “Direct correction using I2SB without TCGM partially restores the tooth appearance; however, the reconstructed pulp remains discontinuous.” 支持：直接I2SB牙髓仍不连续
- **[S23]** §Experiments 消融 Component Analysis 第1段 — “By leveraging tooth-region and boundary responses, TCGM produces cleaner and more regular tooth contours. Nevertheless, the pulp remains absent, indicating that deterministic endpoint construction primarily recovers coarse tooth anatomy.” 支持：TCGM主要恢复粗粒度牙齿解剖，牙髓仍缺失
- **[S24]** §Experiments 消融 Component Analysis 第2段 — “Compared with the uncorrected results in Table 1, Restormer improves all metrics, while TCGM further improves them, showing that tooth-region and boundary-guided residual modulation contributes beyond the preliminary restoration backbone.” 支持：Restormer改善所有指标，TCGM在骨干之外进一步贡献
- **[S25]** §Experiments 消融 Component Analysis 第2段 — “Compared with direct I2SB in Table 1 and TCGM alone in Tables 2 and 3, TCGSB achieves better performance across all tooth and pulp segmentation metrics.” 支持：完整TCGSB相对直接I2SB和TCGM单独在所有牙齿和牙髓分割指标上更好
- **[S26]** §Experiments 主结果第1段（Table 1 讨论） — “Relative to I2SB, the strongest pulp-metric baseline, TCGSB improves PSNR and SSIM by 1.58 dB and 0.0287, respectively.” 支持：相对I2SB，PSNR和SSIM分别提升1.58 dB和0.0287
- **[S27]** §Experiments 消融 Computational Efficiency 第1段 — “Considering the substantial improvements in tooth and pulp preservation, this additional computational overhead represents a favorable trade-off between efficiency and anatomical fidelity.” 支持：论文认为额外计算开销是效率与解剖保真之间有利的权衡
- **[S28]** §Experiments 主结果第2段（真实运动数据） — “TCGSB effectively suppresses the metal artifacts while restoring a clear contour of the adjacent tooth, further demonstrating its stability on real motion data.” 支持：TCGSB在金属伪影区域也表现出稳定校正
- **[S29]** §Experiments 实验设置 Baselines and Evaluation 第1段 — “We report mean recall, the Dice similarity coefficient (DSC), and the 95th percentile Hausdorff distance (HD95) for each reassembled 3D test volume.” 支持：解剖指标在每个重组3D测试体积上计算
- **[S30]** §Experiments 实验设置 Baselines and Evaluation 第1段 — “PSNR and SSIM are computed per slice and then averaged within each patient.” 支持：PSNR/SSIM逐切片计算后在患者内平均

**论文自述局限**

- 严重运动下牙齿结构几乎无法分辨时，不准确的第一阶段初始化会导致I2SB生成局部不一致或无支撑的结构。
- TIPs同时用于结构监督和评价，可能引入评价偏差；需要人工或临床标注的独立验证。
- 真实运动数据没有无伪影真值，刚性配准的第二次扫描只作为近似参考，临床测量是探索性病例级观察。
- 未来工作将聚焦于提升严重运动下的校正鲁棒性。

**建议后续验证**

- 在更大规模、多中心、含更复杂真实运动（非刚体、突发运动）的数据上验证TCGSB的解剖保留效果。
- 用人工或临床专家标注替代TIPs伪参考掩码，独立评估牙齿和牙髓分割指标，量化TIPs同时用于监督和评价的偏差。
- 报告门控系数α、β和结构监督权重λ_M、λ_B的敏感性分析，确认当前取值的稳健性。
- 比较I2SB一步采样与多步采样的精度-时间权衡，并报告多次随机采样的方差。
- 在严重运动病例上系统评估第一阶段初始化失败的比例，并探索更鲁棒的端点构造或失败检测机制。
- 补充真实运动数据上除牙髓recall/DSC之外的完整指标（牙齿指标、PSNR/SSIM、HD95）及统计检验。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48302/fig-01.png)

*图 1：Figure 1: Overview of TCGSB. (a) TCGM produces a preliminary restoration $\boldsymbol{Y}_{0}$ from the motion-corrupted slice $\boldsymbol{X}$ . The tooth-region and boundary responses $(\widehat{\boldsymbol{M}},\widehat{\boldsymbol{B}})$ are predicted from $[\boldsymbol{X},\boldsymbol{Y}_{0}]$ , and the resulting gate map $\boldsymbol{A}$ modulates the residual $\boldsymbol{R}=\boldsymbol{Y}_{0}-\boldsymbol{X}$ to form the structure-guided degraded endpoint $\boldsymbol{Y}_{1}$ under region, boundary, and reconstruction supervision. (b) $\boldsymbol{Y}_{1}$ is progressively refined from $t=1$ to $t=0$ by I 2 SB, suppressing residual artifacts and restoring local details to produce the final corrected slice $\widehat{\boldsymbol{Y}}$ . ｜ 出处：https://arxiv.org/html/2612.48302v1/figure1.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48302/fig-02.png)

*图 2：Figure 2: Qualitative comparison on simulated motion data. Gray and purple denote the tooth and pulp segmentations, respectively. The green and yellow arrows indicate a representative tooth and an extra-dental region, respectively. ｜ 出处：https://arxiv.org/html/2612.48302v1/figure2.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48302/fig-03.png)

*图 3：Figure 3: Qualitative comparison on real motion data. Registration denotes the reference image after rigid registration. ｜ 出处：https://arxiv.org/html/2612.48302v1/figure3.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48302/fig-04.png)

*图 4：Figure 4: Visualization of 3D tooth and pulp segmentations on real motion data (pulp metrics for the case shown). ｜ 出处：https://arxiv.org/html/2612.48302v1/figure4.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48302/fig-05.png)

*图 5：Figure 5: Visual ablation of TCGSB components on simulated motion data. ｜ 出处：https://arxiv.org/html/2612.48302v1/figure5.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48302/fig-06.png)

*图 6：Figure 6: Visual ablation of TCGSB components on real motion data. ｜ 出处：https://arxiv.org/html/2612.48302v1/figure6.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
