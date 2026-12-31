# Center Then Whiten: Benchmarking Frozen ViTs on Dense Matching

> 单篇精读 · SINGLE

**核心主张：**冻结ViT密集匹配的余弦读数受位置偏置影响，先中心化再白化可稳定排序。

- 作者：Luca Scharr、Pablo Acuaviva、Paolo Favaro
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49134v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

这篇论文讨论一个很实际的问题：当我们用冻结的视觉Transformer（ViT）做密集匹配——也就是在两张图里找同一个点——时，常用的做法是直接拿patch特征的余弦相似度来匹配。论文指出，这种“原始余弦”读数会偏爱那些恰好落在同一图像位置的无关点，因为同一网格位置的特征共享一个跨图像重复的偏移。于是，两个编码器谁更强，可能取决于你是在最终LayerNorm之前还是之后取特征，甚至取决于你怎样对特征做线性变换。

为什么值得读：论文不只是提出一个修正读数，而是先给出一个“下游线性预测器能吸收什么变换”的判据，再证明在共享可逆线性变换和逐位置平移下，先按位置中心化、再用池化残差协方差白化，可以保持拟合子空间上的角度不变。它同时报告了原始余弦和修正读数，并明确说明修正读数在什么条件下会失效。对做VLM表征评估的人来说，这是一篇关于“读数选择如何改变排行榜”的方法论论文。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

论文属于“冻结视觉编码器的表征评估”这条线，具体任务是密集对应（dense matching）：给定两张图像和冻结ViT输出的patch token网格，对查询位置p，在第二张图的候选网格位置中找余弦最相似的位置q。成功标准因基准而异：ScanNet-1500看10像素内的场景召回，NAVI看1/2/5厘米平均物体召回，SPair-71k看语义部件关键点的PCK@0.1。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 冻结ViT对两张图输出的patch token网格；查询位置p；候选位置q |
| 输出 | 每个查询的匹配位置q（余弦最近邻） |
| 成功标准 | ScanNet-1500：10像素内召回；NAVI：1/2/5厘米平均召回；SPair-71k：PCK@0.1 |
| 关键约束 | 匹配器固定为余弦；只改变特征读数（是否中心化/白化），不训练预测器 |

论文的核心主张是：在比较冻结编码器时，应该同时报告原始余弦和Center Then Whiten两种读数；如果排序发生变化，中心化本身就能帮助定位原因。它不主张修正读数在所有任务上都更好——论文明确说，当任务需要位置信息时（例如深度预测），应把位置均值作为单独输入。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在“读数不唯一”上。用原始余弦比较DINOv3和DINOv2时，DINOv3在最终LayerNorm之前取特征会领先，之后取特征会落后——同一个编码器，排序被读数翻转。更麻烦的是，即使两种读数在DINOv3的两个导出之间达成一致，它们仍可能对编码器排序给出不同答案：在SPair上，逐通道标准化让DINOv3领先两分多，而Center Then Whiten让DINOv2领先不到半分。论文还指出，前作在NAVI上报告每个编码器在有无LayerNorm下的较好分数，这种取最大值会掩盖同一编码器在两种设置下是否都领先。

**前作/既有路线及其局限**

- 原始余弦匹配：简单直接，但共享位置偏移会让无关点因“同位置”而相似；对共享可逆线性变换不不变。
- 全局中心化：只减一个全局均值，保留逐位置偏移；论文实验显示它保留了两个排序反转。
- 逐位置中心化：去掉位置偏移，但之后选择什么度量仍会改变排序；论文显示白化会扩大NAVI领先、却在SPair上反转。
- 逐通道标准化：在每个位置按通道除以标准差；对特征轴的选择敏感，改变轴可改变匹配。
- 全局白化：在检索和描述子评估中常见；但若先白化再减位置均值，位置偏移仍留在度量里。
- 去位置方法（如INSID3、去噪ViT）：抑制位置可能帮助匹配，但论文引用指出，在近视角匹配中抑制位置可能有害。

> **缺口一句话**
>
> 冻结ViT的密集匹配读数没有明确的“哪些变换应当不改变分数”的判据，导致编码器排序随LayerNorm、特征轴和位置偏移而翻转；论文要补的是这个判据和对应的修正读数。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文改的不是编码器，也不是匹配器，而是“读数”这个环节：在余弦匹配之前，先对每个网格位置减去该位置在无标签图像上的均值，再用一个在所有位置上池化的残差协方差做白化。为什么改这里而不是别处？因为论文把问题归因于位置偏移进入了特征和协方差：一个共享的逐位置偏移b_p会让同位置的无关内容在余弦下显得相似；而如果先白化再减均值，位置偏移已经通过总协方差Σ_pos进入了度量。先中心化，才能把“位置造成的方差”从池化协方差里剔除，让白化只作用于残差。

> **改动逻辑**
>
> 判据来自“下游线性预测器能吸收什么”：一个共享权重、逐位置偏置的线性预测器可以吸收任意共享可逆线性变换和逐位置平移。因此，一个合理的读数应当在这些变换下保持余弦分数不变。论文证明：先按位置中心化、再用池化残差协方差白化，在拟合子空间上满足这个不变性；而原始余弦、全局中心化、逐通道标准化都不满足。

> **借力点、代价与适用边界**
>
> 借力点：不需要对应标签，只用无标签图像估计每个位置的均值和池化残差协方差；算法只存N个均值和一个小矩阵。代价：白化会放大协方差的小特征值，论文用收缩参数α控制，但任何固定α>0都会失去一般变换不变性，所以参考比较设α=0。边界：定理只覆盖共享可逆线性变换和逐位置平移，且要求在同一批校准图像上重新拟合；LayerNorm的逐token缩放、数值特征值下限、秩变化都会破坏精确不变性。论文还证明，仅凭逐位置均值和协方差无法处理逐位置独立旋转（G3），也无法处理逐位置独立基变换。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分两步：先诊断位置如何进入匹配，再定义修正读数。诊断部分把每个位置的特征写成“全局均值+位置偏移+残差”，并证明在平方距离边际中，位置偏移项B_pq对同位置干扰项给出非正边际——偏移分得越开，干扰项越占便宜。修正部分就是Center Then Whiten：对n张无标签图像，估计每个位置的样本均值，计算池化残差协方差，然后对每个token做白化。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 校准 | n张无标签图像、冻结编码器、N个网格位置 | 每个位置的均值m̂_p、池化残差协方差Ŝ |
| 匹配 | 两张图的token、查询位置p、候选位置q | 白化后的token z_p、余弦最近邻q̂ |
| 比较 | 原始余弦分数r、修正分数c | 相对增益(c-r)/r（r>0时） |

**操作步骤**

1. **累积统计量**：对n张无标签图像，在每个网格位置p累积token和s_p=Σ_i φ_p(x_i)，并累积一个共享矩阵H=Σ_{p,i} φ_p(x_i)φ_p(x_i)^T。
2. **估计位置均值与池化残差协方差**：令m̂_p=s_p/n，Ŝ=H/(nN) - (1/N)Σ_p m̂_p m̂_p^T。这里Ŝ是去掉逐位置均值后的池化残差协方差。
3. **计算白化矩阵**：在残差张成的子空间上计算W=Ŝ^{-1/2}；在正交补上取零。
4. **变换token并匹配**：对每对图像，在基准的采样步骤之前形成z_p=W(φ_p - m̂_p)，然后在z上运行与原始特征相同的余弦匹配协议。
5. **报告两种读数**：同时报告原始余弦分数r和修正分数c，以及相对增益(c-r)/r（r>0时）。

**公式**

```text
Ŝ = (1/(nN)) Σ_{p,i} e_{pi} e_{pi}^T,  z_p = Ŝ^{-1/2}(φ_p - m̂_p)
```

**白话：**白话解释：e_{pi}=φ_p(x_i)-m̂_p是第i张图在位置p的残差；Ŝ把所有位置、所有图像的残差外积平均起来，得到一个共享的协方差矩阵；Ŝ^{-1/2}把它白化成单位协方差，再乘到中心化后的token上。逆平方根只在Ŝ的秩空间上作用，正交补上为零。

**公式**

```text
Σ = E_p Σ_p + E_p b_p b_p^T,  ρ = tr Σ_pos / tr Σ
```

**白话：**白话解释：总协方差Σ拆成两部分：位置内残差协方差的平均（E_p Σ_p）和位置偏移的外积平均（Σ_pos）。ρ是位置偏移占总方差的比例。论文报告DINOv3（带LayerNorm）在ScanNet网格上位置均值解释了22%的token方差。先白化会把Σ_pos留在度量里，先中心化才能把它去掉。

> **贯穿例子：自行车前轮中心**
>
> 假设第一张图里自行车前轮中心在位置p，第二张图里车轮移动到了q*。原始余弦下，第二张图位置p处可能有一块无关内容，但因为它和查询共享位置偏移b_p，余弦可能更高，于是匹配到p而不是q*。Center Then Whiten先减去每个位置的均值m̂_p，把共享偏移去掉；再用池化残差协方差白化，让残差的方向而不是位置偏移决定角度。论文图1的例子中，只有先中心化再白化才选中了真实匹配。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：在三个密集匹配基准上比较八种冻结ViT配置（DINOv3带/不带最终LayerNorm、DINO、iBOT、MAE、CLIP、DINOv2、DINOv2带registers）。匹配器固定为余弦，每对保留1000个最高置信度匹配。校准用1000张无标签COCO val2017图像，缩放到评估网格。表1左块是不用基准标签的固定读数，右块是用基准标签调参的读数（仅调η等参数，用对折交叉选择）。

*表1节选：ScanNet-1500（R@10px，%）与NAVI（mean recall，%）的固定读数*

| 特征 | 基准 | Raw cosine | Center only | Standardize per cell | Center Then Whiten |
| --- | --- | --- | --- | --- | --- |
| DINOv3 (LN on) | ScanNet-1500 | 39.04 | 58.20 | 59.26 | 58.68 |
| DINOv3 (LN off) | ScanNet-1500 | 48.87 | 57.23 | 59.53 | 58.62 |
| DINOv2 | ScanNet-1500 | 27.53 | 31.59 | 31.68 | 35.61 |
| DINOv3 (LN on) | NAVI | 57.02 | 60.57 | 60.92 | 61.54 |
| DINOv3 (LN off) | NAVI | 58.91 | 60.52 | 61.11 | 61.60 |
| DINOv2 | NAVI | 58.55 | 58.97 | 59.30 | 59.21 |
| DINOv3 (LN on) | SPair-71k | 54.84 | 60.37 | 60.53 | 56.42 |
| DINOv3 (LN off) | SPair-71k | 56.88 | 59.50 | 60.60 | 56.40 |
| DINOv2 | SPair-71k | 56.71 | 57.76 | 58.31 | 56.78 |

数字解读：在ScanNet-1500上，DINOv3两个导出（LN on vs off）的原始余弦差距是9.83个百分点（39.04 vs 48.87）；Center Then Whiten后差距降到0.06（58.68 vs 58.62）。在NAVI上，原始余弦下DINOv3（LN on）57.02落后于DINOv2的58.55；Center Then Whiten后DINOv3（LN on）61.54领先DINOv2的59.21。在SPair上，Center Then Whiten反而让DINOv3（LN on）56.42略低于DINOv2的56.78——这是论文明确报告的反转，说明修正读数不是在所有基准上都让DINOv3领先。论文还报告：从原始余弦切换到Center Then Whiten，84个成对比较中有5个排序反转；逐位置中心化在24个案例中22个优于原始余弦。

> **读数字前先看条件**
>
> 这些数字是在固定匹配器、固定1000张COCO val2017校准图像、固定采样协议下得到的。ScanNet上带LayerNorm的DINOv3导出用timm实现，不带LayerNorm的用官方实现，所以论文明确说无法在ScanNet上单独隔离LayerNorm的效应。NAVI和SPair用官方DINOv3实现。表1右块的调参列用了基准标签（对折交叉），不能和左块的固定读数直接混比。SPair的PCK是类平均，且图像可能跨折重复。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持“原始余弦下DINOv3两个导出在ScanNet上差9.83点”；S2支持“Center Then Whiten后差距降到0.06”；S3支持“NAVI上修正读数让DINOv3（LN on）领先DINOv2”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **逐位置中心化 vs 全局中心化 vs 原始余弦** ｜ 状态：已报告
  - 设置：表2与图3，固定读数，1000张COCO val2017校准图像
  - 结果：逐位置中心化在24个案例中22个优于原始余弦，14个优于全局中心化；全局中心化保留两个排序反转，逐位置中心化消除它们
  - 判断：位置偏移是排序反转的主要来源；只减全局均值不够
- **白化 vs 仅中心化** ｜ 状态：已报告
  - 设置：表1固定读数，比较Center only与Center Then Whiten
  - 结果：白化在ScanNet 8个案例中7个提升、NAVI 8个提升、SPair 2个提升；ScanNet上DINOv3（LN on）从58.20到58.68，SPair上从60.37降到56.42
  - 判断：白化的效果依赖基准：ScanNet/NAVI受益，SPair上对DINOv3有代价
- **逐通道标准化 vs Center Then Whiten** ｜ 状态：已报告
  - 设置：表1固定读数
  - 结果：Center Then Whiten在24个案例中13个优于逐通道标准化；SPair上逐通道标准化让DINOv3领先两分多，而Center Then Whiten让DINOv2领先不到半分
  - 判断：两种稳定读数可以给出不同编码器排序；逐通道标准化对特征轴敏感
- **位移控制实验（同场景两裁剪）** ｜ 状态：已报告
  - 设置：200张COCO图像，水平位移，DINOv3带LayerNorm，图4
  - 结果：位移16个patch时中心化增益19.4点（带LN），不带LN为-0.5点；4像素时带LN从82.8%降到82.1%
  - 判断：位置偏移解释增益，但只在带LayerNorm时成立；近位移时中心化可能略有害
- **深度任务对照（NYUv2）** ｜ 状态：已报告
  - 设置：DINOv3带LayerNorm，32个token，512张训练图，654张测试图
  - 结果：Center Then Whiten使平均深度RMSE比原始特征高19.58 mm；把位置均值作为单独输入后惩罚降到0.88 mm
  - 判断：位置偏移对匹配是干扰，但对深度预测携带有用信息；任务需要位置时应单独提供
- **局部缩放（common-basis standardization）与η调参** ｜ 状态：已报告
  - 设置：表4，η=0固定局部缩放 vs η=1池化白化 vs 对折调η；三种校准样本
  - 结果：1000张COCO时固定局部缩放在9个比较中8个优于原始余弦，但只在3个优于池化；10万张COCO时ScanNet上局部缩放优于池化，SPair上池化更好；调η的收益随样本增大从0.67降到0.17点
  - 判断：局部缩放的效果依赖样本量和任务；跨任务迁移选择不成立
- **配对视图（clipped difference ratio）** ｜ 状态：已报告
  - 设置：表1右块，用透视变换估计C_W，调收缩参数
  - 结果：在ScanNet 8个比较中全部超过Center Then Whiten（CLIP +0.30，MAE +7.17）；NAVI 8个全部超过调参全局白化；SPair仅1个
  - 判断：配对视图能提供额外方向信息，但两个调参读数权重规则不同，无法隔离配对本身的效应
- **收缩参数α的消融** ｜ 状态：材料缺失
  - 设置：公式9，α∈{0.001,...,1}，用于调参全局白化
  - 结果：论文说明任何固定α>0失去一般变换不变性，参考比较设α=0；调参列报告了α选择但未给出逐α的完整消融表
  - 判断：α是稳定性与不变性之间的权衡；材料未提供逐α的完整消融数字
- **逐位置独立基变换（G3）下的修正** ｜ 状态：不适用
  - 设置：命题3.5与定理3.6，理论分析
  - 结果：仅凭逐位置均值和协方差无法在G3下保持余弦；任何严格大于G2+的固定群都不行
  - 判断：这是理论边界，不是实验消融；论文用配对视图和共享轴作为部分出路

分析：消融的主线是“位置偏移解释了多少”。逐位置中心化在绝大多数案例中优于原始余弦和全局中心化，说明排序反转主要来自共享位置偏移。白化的增益则依赖基准：ScanNet和NAVI受益，SPair上对DINOv3有代价。位移控制实验进一步支持机制：带LayerNorm时，位移越大中心化增益越大（16 patch时19.4点），不带LayerNorm时没有这个趋势（-0.5点），说明LayerNorm改变了位置偏移的形态。深度对照则给出反面证据：同一个位置偏移对匹配是干扰，对深度预测却有用，所以论文建议在需要位置的任务中把位置均值作为单独输入。局部缩放和配对视图的消融显示，额外统计量能带来增益，但收益依赖校准样本量和任务，且跨任务迁移不成立。

**论文自述局限**

- 小差距可能掩盖不同匹配：ScanNet和NAVI上相似召回可能对应不同查询；固定导出差距缺少配对误差，调参白化的误差未包含聚类和选择不确定性。
- SPair上嵌套COCO拟合使DINOv3修正分数移动0.43和0.47点，超过表1中对DINOv2的差距；缺少DINOv2的对应重拟合，新排序未知。
- 定理只覆盖共享可逆映射和逐位置平移，且限于拟合子空间；LayerNorm使用逐token缩放并去掉一个方向；ScanNet比较还改变了实现，无法隔离LayerNorm效应。
- 数值特征值下限或秩变化会破坏精确不变性；DINOv3带LayerNorm的三个额外拟合投影掉了零方向，无法把拟合间差异完全归因于校准样本。
- 无目标标签的迁移只对η=0和1做了回顾性测试，中间值是否迁移仍开放。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 原始余弦匹配会因共享位置偏移而偏爱同位置的无关点；逐位置中心化可以消除DINOv3/DINOv2在NAVI和SPair上的排序反转。
- 先中心化再白化（Center Then Whiten）在共享可逆线性变换和逐位置平移下，于拟合子空间上保持余弦不变（定理3.4）。
- 在ScanNet-1500上，DINOv3两个导出的原始余弦差距9.83点，Center Then Whiten后降到0.06点；三个基准、四个校准样本中最大差距0.14点。
- 两种稳定读数仍可能给出不同编码器排序（SPair上逐通道标准化 vs Center Then Whiten），所以应同时报告原始余弦和Center Then Whiten。
- 当任务需要位置信息时（如深度预测），位置偏移可能有用；应把位置均值作为单独输入。

**结论成立的条件**

- 修正读数在同一批无标签校准图像上重新拟合；定理要求共享可逆线性变换和逐位置平移，且token在拟合子空间内。
- 匹配器固定为余弦，只改变读数；基准的采样协议保持不变。
- LayerNorm的逐token缩放、数值特征值下限、秩变化会破坏精确不变性；ScanNet上两个DINOv3导出还用了不同实现。
- 调参读数使用基准标签（对折交叉），与固定读数不能直接混比；SPair图像可能跨折重复。

**仍不确定或未覆盖的部分**

- SPair上嵌套COCO拟合使DINOv3修正分数移动0.43/0.47点，超过其对DINOv2的差距；缺少DINOv2重拟合，排序未知。
- 相似召回可能对应不同匹配和不同查询；固定导出差距缺少配对误差。
- 局部缩放中间η值能否无标签迁移到目标基准，论文只回顾性测试了η=0和1。
- 配对视图（clipped difference ratio）的增益无法与调参全局白化隔离，因为两者权重规则不同。
- 收缩参数α的逐值消融未在材料中完整给出。

> **带走一句话**
>
> 比较冻结ViT的密集匹配能力时，别只看一个读数：同时报告原始余弦和Center Then Whiten；如果排序变了，先查位置偏移，再决定任务是否需要位置信息。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 表1 ScanNet-1500 行 DINOv3 (LN on) 与 DINOv3 (LN off) 的 Raw cosine 列 — “DINOv3 (LN on) | 39.04 | 58.20 | 59.26 | 58.68 | 58.17 | 59.19 | 59.74 | 57.60” 支持：原始余弦下DINOv3带LayerNorm的ScanNet分数为39.04
- **[S2]** §4.2 表1 ScanNet-1500 行 DINOv3 (LN off) 的 Raw cosine 与 Center Then Whiten 列 — “DINOv3 (LN off) | 48.87 | 57.23 | 59.53 | 58.62 | 57.92 | 59.05 | 59.69 | 56.20” 支持：原始余弦下DINOv3不带LayerNorm为48.87，与带LayerNorm的39.04相差9.83点；Center Then Whiten后为58.62，与58.68相差0.06
- **[S3]** §4.2 表1 NAVI 行 DINOv3 (LN on) 与 DINOv2 的 Center Then Whiten 列 — “DINOv3 (LN on) | 57.02 | 60.57 | 60.92 | 61.54 | 61.66 | 61.59 | 61.83 | 60.58” 支持：NAVI上Center Then Whiten后DINOv3（LN on）为61.54
- **[S4]** §4.2 表1 NAVI 行 DINOv2 的 Raw cosine 与 Center Then Whiten 列 — “DINOv2 | 58.55 | 58.97 | 59.30 | 59.21 | 59.22 | 59.22 | 59.41 | 58.69” 支持：NAVI上DINOv2原始余弦58.55，Center Then Whiten后59.21；与S3对比说明修正读数让DINOv3（LN on）领先
- **[S5]** §4.2 表1 SPair-71k 行 DINOv3 (LN on) 与 DINOv2 的 Center Then Whiten 列 — “DINOv3 (LN on) | 54.84 | 60.37 | 60.53 | 56.42 | 60.40 | 56.41 | 58.05 | 59.71” 支持：SPair上Center Then Whiten后DINOv3（LN on）为56.42
- **[S6]** §4.2 表1 SPair-71k 行 DINOv2 的 Center Then Whiten 列 — “DINOv2 | 56.71 | 57.76 | 58.31 | 56.78 | 57.99 | 56.81 | 57.46 | 57.20” 支持：SPair上Center Then Whiten后DINOv2为56.78，略高于DINOv3的56.42，说明修正读数不是在所有基准上都让DINOv3领先
- **[S7]** §3.3 公式8 — “\hat{S}=\frac{1}{nN}\sum_{p,i}e_{pi}e_{pi}^{\top},\qquad z_{p}=\hat{S}^{-1/2}(\phi_{p}-\hat{m}_{p}).” 支持：Center Then Whiten的定义：池化残差协方差与白化后的token
- **[S8]** §3.3 定理3.4 — “Transform every token by $\phi_{p}\mapsto A\phi_{p}+c_{p}$ with $A$ invertible and recompute Equation 8 on the same calibration images.” 支持：定理的变换条件：共享可逆线性变换加逐位置平移，且在同一批校准图像上重新拟合
- **[S9]** §4.2 第3段 — “Switching from raw cosine to Center Then Whiten reverses five of $84$ pairwise comparisons between feature configurations (Table 1).” 支持：读数切换会改变84个成对比较中的5个排序
- **[S10]** §4.3 位移控制实验 — “The gain rises from zero at one patch to $19.4$ points at sixteen. Without LayerNorm, the gain at sixteen is $-0.5$ points (Figure 4).” 支持：位移越大中心化增益越大，但只在带LayerNorm时成立
- **[S11]** §4.3 深度对照 — “Across $654$ test images, Center Then Whiten raises mean depth RMSE by $19.58$ mm over raw features.” 支持：位置偏移对深度预测有用，修正读数在深度任务上有代价
- **[S12]** §5 Limitations 第1段 — “Similar recall can hide different matches and, on ScanNet and NAVI, different queries.” 支持：论文自述局限：相似召回可能掩盖不同匹配和不同查询
- **[S13]** §5 Limitations 第2段 — “The theorem concerns a shared invertible map and cell shifts on the fitted span.” 支持：论文自述局限：定理的适用范围限于共享可逆映射和逐位置平移
- **[S14]** §5 Limitations 第3段 — “We tested transfer retrospectively for $\eta=0$ and $1$ . Whether intermediate values transfer remains open.” 支持：论文自述局限：中间η值的迁移未测试
- **[S15]** §4.4 第2段 — “With $100{,}000$ COCO images, local scaling beats pooling for all five ScanNet configurations.” 支持：局部缩放与池化的比较依赖校准样本量
- **[S16]** §4.5 第1段 — “The clipped difference ratio fitted on warps exceeds Center Then Whiten in all eight ScanNet comparisons, by $0.30$ points for CLIP and $7.17$ for MAE (Table 1).” 支持：配对视图读数在ScanNet上超过Center Then Whiten，但两者调参规则不同
- **[S17]** §4.2 第2段 — “On SPair, channel standardization at each cell puts DINOv3 more than two points ahead. Center Then Whiten puts it less than half a point behind.” 支持：两种稳定读数可以给出不同编码器排序
- **[S18]** §4.2 第4段 — “Cell centering beats raw cosine in $22$ of $24$ cases and global centering in $14$ (Appendix C).” 支持：逐位置中心化在绝大多数案例中优于原始余弦和全局中心化
- **[S19]** §4.2 第4段 — “Whitening improves on centering in seven of eight cases on ScanNet, eight on NAVI and two on SPair.” 支持：白化的增益依赖基准
- **[S20]** §4.1 实验设置 第1段 — “ScanNet uses timm with LayerNorm and the official code without it (Appendix B).” 支持：ScanNet上两个DINOv3导出用了不同实现，无法隔离LayerNorm效应
- **[S21]** §4.1 实验设置 第3段 — “For Table 1, we fit cell means, whitening statistics and shared axes on $1{,}000$ unlabeled COCO val2017 images resized to the evaluation grid (Lin et al., 2014).” 支持：表1的校准条件：1000张无标签COCO val2017图像
- **[S22]** §4.4 第4段 — “With Center Then Whiten, DINOv3’s two scores differ by $0.06$ points on ScanNet, $0.06$ on NAVI and $0.02$ on SPair (Table 1).” 支持：Center Then Whiten下DINOv3两个导出的差距很小
- **[S23]** §4.4 第4段 — “Across the four fits the largest gap is $0.14$ points, on ScanNet with $1{,}000$ COCO training images ( $58.64$ versus $58.50$ , Table 3).” 支持：四个校准样本中最大差距0.14点
- **[S24]** §3.3 第2段 — “Any fixed $\alpha>0$ loses the general change-of-basis guarantee (Section A.2). We therefore set $\alpha=0$ for the reference comparison.” 支持：收缩参数α的权衡：固定α>0失去一般变换不变性，参考比较设α=0
- **[S25]** §3.4 命题3.5 — “Then no correction whose maps $T_{p}$ are computed from the per-position means and covariances, with every $L_{p}$ invertible, is invariant under $\mathcal{G}_{3}$ .” 支持：理论边界：仅凭逐位置均值和协方差无法处理逐位置独立基变换
- **[S26]** §4.3 第1段 — “For DINOv3 with LayerNorm, cell means explain $22\%$ of token variance on the ScanNet grid.” 支持：位置均值解释了DINOv3带LayerNorm在ScanNet网格上22%的token方差
- **[S27]** §4.3 第1段 — “Of its confident errors, $31.8\%$ fall within ten pixels of the query location, versus $1.4\%$ for uniform valid candidates.” 支持：原始余弦的自信错误大量落在查询位置附近，支持位置偏置解释
- **[S28]** §4.2 第1段 — “With raw cosine, DINOv3 leads DINOv2 without registers on both NAVI and SPair before final LayerNorm and trails it afterward.” 支持：原始余弦下DINOv3与DINOv2的排序随LayerNorm翻转
- **[S29]** §4.2 第1段 — “Per-cell centering puts DINOv3 ahead in all four cases (Figure 3).” 支持：逐位置中心化消除两个排序反转
- **[S30]** §4.2 第1段 — “Whitening then widens the lead on NAVI and reverses it on SPair.” 支持：白化在NAVI上扩大领先，在SPair上反转排序
- **[S31]** §4.4 第3段 — “At $100{,}000$ , local scaling adds $0.71$ and $0.61$ points on ScanNet with and without LayerNorm but costs $1.14$ and $1.06$ on SPair (Table 4).” 支持：局部缩放的选择不能跨任务迁移
- **[S32]** §4.4 第2段 — “For DINOv3 with LayerNorm, the $19.24$ -point ScanNet gain over raw becomes a $0.36$ -point loss against pooling.” 支持：1000张COCO时局部缩放对DINOv3（LN on）在ScanNet上略逊于池化
- **[S33]** §4.4 第2段 — “Tuning adds $0.83$ points over fixed local scaling.” 支持：调参η在1000张COCO时带来0.83点增益
- **[S34]** §4.4 第2段 — “Their median gain from tuning falls from $0.67$ to $0.17$ points.” 支持：校准样本增大后调参收益下降
- **[S35]** §4.5 第1段 — “It beats tuned global whitening in all eight NAVI comparisons but only one on SPair.” 支持：配对视图读数在NAVI上全部超过调参全局白化，在SPair上仅1个
- **[S36]** §4.5 第1段 — “Both tuned readouts use validation labels. Their weighting rules also differ, so the comparison cannot isolate the effect of pairs.” 支持：配对视图与调参全局白化的比较无法隔离配对本身的效应
- **[S37]** §5 Limitations 第1段 — “On SPair the nested COCO fits shift DINOv3’s corrected scores by $0.43$ and $0.47$ points, exceeding its deficits to DINOv2 in Table 1.” 支持：SPair上嵌套拟合的分数移动超过对DINOv2的差距，新排序未知
- **[S38]** §5 Limitations 第2段 — “LayerNorm uses token-dependent scales and removes a direction.” 支持：LayerNorm的逐token缩放和去方向超出定理覆盖范围
- **[S39]** §5 Limitations 第2段 — “The ScanNet comparison also changes implementations, so we cannot isolate the effect of LayerNorm there.” 支持：ScanNet上无法隔离LayerNorm效应
- **[S40]** §5 Limitations 第2段 — “A numerical floor or a change of rank can break exact invariance.” 支持：数值特征值下限或秩变化会破坏精确不变性
- **[S41]** §4.3 第3段 — “At four pixels the original cell is nearest to the true match. With LayerNorm, centering then reduces recall from $82.8\%$ to $82.1\%$ .” 支持：近位移时中心化可能略有害
- **[S42]** §4.3 第3段 — “Supplying the cell mean separately reduces that penalty to $0.88$ mm (Appendix B).” 支持：把位置均值作为单独输入可减少深度任务上的惩罚
- **[S43]** §4.2 第3段 — “DINO and DINOv2 with registers tie at $40.00$ on ScanNet at the displayed precision.” 支持：表1中DINO与DINOv2带registers在ScanNet上并列40.00
- **[S44]** §4.2 第2段 — “The gaps between the two DINOv3 exports are only $0.07$ and $0.02$ points, respectively.” 支持：SPair上两种读数下DINOv3两个导出的差距都很小
- **[S45]** §4.2 第4段 — “On ScanNet, DINOv3 with LayerNorm scores $39.04$ raw, $39.52$ after global centering and $58.20$ after cell centering.” 支持：ScanNet上DINOv3（LN on）从原始39.04到全局中心化39.52再到逐位置中心化58.20
- **[S46]** §4.2 第4段 — “Whitening adds $0.48$ points. On SPair it costs $3.95$ .” 支持：白化在ScanNet上增加0.48点，在SPair上损失3.95点
- **[S47]** §4.2 第4段 — “Tuned global whitening beats Center Then Whiten in all eight SPair comparisons, six on NAVI and none on ScanNet.” 支持：调参全局白化与Center Then Whiten的比较依赖基准
- **[S48]** §4.2 第4段 — “MAE’s $+97.9\%$ on ScanNet takes recall from $9.52$ to $18.84$ .” 支持：低基线放大相对增益
- **[S49]** §4.1 实验设置 第2段 — “Each readout keeps its own $1{,}000$ most confident matches per pair, so recall reflects selection and localization.” 支持：读数会改变选中的查询，召回反映选择和定位
- **[S50]** §4.1 实验设置 第3段 — “For each tuned column we select parameters on even-indexed pairs and score on odd pairs, then swap folds and average.” 支持：调参列使用对折交叉选择
- **[S51]** §4.1 实验设置 第3段 — “SPair splits within class, and images may recur across folds.” 支持：SPair图像可能跨折重复
- **[S52]** §4.1 实验设置 第1段 — “Two DINOv3 exports give eight configurations.” 支持：八种冻结ViT配置
- **[S53]** §4.1 实验设置 第2段 — “ScanNet-1500 measures scene recall within ten pixels on the quarter-resolution grid over $1{,}500$ pairs (Dai et al., 2017; El Banani et al., 2024).” 支持：ScanNet-1500的评估协议
- **[S54]** §4.1 实验设置 第2段 — “NAVI measures object recall averaged over 1, 2 and 5 cm on $5{,}375$ pairs (Jampani et al., 2023).” 支持：NAVI的评估协议
- **[S55]** §4.1 实验设置 第2段 — “SPair-71k instead tests semantic parts across instances on $12{,}234$ pairs (Min et al., 2019).” 支持：SPair-71k的评估协议
- **[S56]** §4.1 实验设置 第2段 — “Its class-averaged percentage of correct keypoints (PCK) uses a tolerance of $10\%$ of the target box’s longer side.” 支持：SPair的PCK定义
- **[S57]** §4.2 第1段 — “Global centering preserves both reversals.” 支持：全局中心化保留两个排序反转
- **[S58]** §4.2 第1段 — “Per-cell centering puts DINOv3 ahead in all four cases (Figure 3).” 支持：逐位置中心化在四个案例中让DINOv3领先
- **[S59]** §4.2 第2段 — “Changing the feature axes can alter the standardized scores. Refitting Center Then Whiten preserves angles on the fitted span.” 支持：逐通道标准化对特征轴敏感，而Center Then Whiten在拟合子空间上保持角度
- **[S60]** §4.2 第3段 — “Two compare DINOv3 exports, two compare DINOv3 with DINOv2 and one compares MAE with CLIP.” 支持：5个排序反转的具体构成
- **[S61]** §4.3 第1段 — “To hold scene geometry fixed, we match two crops of each of $200$ COCO images excluded from calibration.” 支持：位移控制实验的设置
- **[S62]** §4.3 第1段 — “At most $0.27\%$ of raw predictions hit the query cell, too few to explain the gain.” 支持：原始预测命中查询位置的比例很低，不足以解释增益
- **[S63]** §4.3 第2段 — “Absolute position may help predict depth.” 支持：位置信息可能对深度预测有用
- **[S64]** §4.3 第2段 — “On NYUv2 (Silberman et al., 2012), we fit a shared affine probe to log depth with $32$ tokens from each of $512$ training images.” 支持：深度对照实验的设置
- **[S65]** §4.4 第1段 — “To isolate local scaling, we compare fixed common-basis standardization ( $\eta=0$ ) with raw cosine and pooled whitening ( $\eta=1$ ) before tuning $\eta$ (Figure 5).” 支持：局部缩放消融的设置
- **[S66]** §4.4 第1段 — “We replace the COCO val2017 fit in Table 1 with nested samples of $1{,}000$ and $100{,}000$ COCO train2017 images or a million ImageNet images (Deng et al., 2009).” 支持：校准样本的三种设置
- **[S67]** §4.4 第2段 — “Fixed local scaling beats raw in the same eight of nine cases across all three samples.” 支持：固定局部缩放在三种样本下都优于原始余弦
- **[S68]** §4.4 第2段 — “With $1{,}000$ COCO images it beats pooling only for DINOv2, CLIP and MAE on ScanNet.” 支持：1000张COCO时局部缩放只在部分配置上优于池化
- **[S69]** §4.4 第3段 — “ImageNet calibration again favors local scaling on ScanNet and pooling on SPair (Table 4).” 支持：ImageNet校准下ScanNet偏好局部缩放，SPair偏好池化
- **[S70]** §4.4 第3段 — “At $1{,}000$ COCO images both tasks favor pooling for both DINOv3 exports.” 支持：1000张COCO时两个任务都偏好池化
- **[S71]** §4.5 第1段 — “Can synthetic pairs reveal which directions remain stable across views?” 支持：配对视图消融的问题
- **[S72]** §5 Limitations 第1段 — “We lack paired errors for the fixed export gaps.” 支持：固定导出差距缺少配对误差
- **[S73]** §5 Limitations 第1段 — “The available errors for tuned whitening omit clustering and selection uncertainty (Appendix C).” 支持：调参白化的误差未包含聚类和选择不确定性
- **[S74]** §5 Limitations 第1段 — “Without matching DINOv2 refits, the new ranking is unknown (Table 3).” 支持：缺少DINOv2重拟合，新排序未知
- **[S75]** §5 Limitations 第2段 — “For DINOv3 with LayerNorm, the three additional fits project out the null direction.” 支持：DINOv3带LayerNorm的三个额外拟合投影掉零方向
- **[S76]** §5 Limitations 第2段 — “We cannot attribute differences between fits solely to the calibration sample.” 支持：无法把拟合间差异完全归因于校准样本
- **[S77]** §6 Conclusion — “We recommend reporting raw cosine alongside Center Then Whiten.” 支持：论文的最终建议：同时报告两种读数
- **[S78]** §6 Conclusion — “When the task needs position, test the cell mean as a separate input.” 支持：任务需要位置时，把位置均值作为单独输入
- **[S79]** §3.3 第2段 — “To limit amplification of small eigenvalues $\lambda_{k}$ , we can shrink them toward their mean $\bar{\lambda}$ .” 支持：收缩参数α用于限制小特征值放大
- **[S80]** §3.3 第2段 — “At $\alpha=1$ the metric is Euclidean up to scale.” 支持：α=1时度量退化为欧氏度量（差一个尺度）
- **[S81]** §3.3 第1段 — “The inverse root acts on the range of $\hat{S}$ and is zero on its orthogonal complement.” 支持：逆平方根只在Ŝ的秩空间上作用
- **[S82]** §3.3 第1段 — “The population argument assumes an inverse that may fail to exist, for example after LayerNorm.” 支持：LayerNorm后协方差可能奇异，需要有限样本处理
- **[S83]** §3.3 第2段 — “Suppose a deterministic rule sees only the cell means and a positive-definite pooled residual covariance $S$ , and uses one invertible $L$ for all cells.” 支持：唯一性结论的前提：规则只看到位置均值和池化残差协方差
- **[S84]** §3.3 第2段 — “To preserve every cosine under $\mathcal{G}_{2}$ on full-support distributions with $D\geq 2$ , it must center at each cell mean and satisfy $L^{\top}L\propto S^{-1}$ (Corollary A.2).” 支持：在这些限制下，保持余弦的度量唯一
- **[S85]** §3.4 第2段 — “For positive-definite $\Sigma_{p}$ , whiten the residuals with the pooled shape” 支持：逐位置增益下的池化形状白化
- **[S86]** §3.4 第2段 — “The factor $s_{p}^{2}$ cancels.” 支持：逐位置增益在池化形状白化中抵消
- **[S87]** §3.4 第2段 — “Cell scales cancel in token cosines but can matter after interpolation (Proposition A.3).” 支持：逐位置增益在token余弦中抵消，但插值后可能有影响
- **[S88]** §3.4 第3段 — “Whitening each cell separately now leaves a different orthogonal $Q_{p}$ at each cell.” 支持：逐位置白化留下逐位置正交因子
- **[S89]** §3.4 第3段 — “Cross-cell inner products retain the unknown factor $Q_{p}^{\top}Q_{q}$ .” 支持：跨位置内积保留未知因子
- **[S90]** §3.4 第4段 — “The proof constructs a relative flip that preserves all cell moments up to order two (Proposition A.5).” 支持：定理3.6的证明构造：保持二阶矩的相对翻转
- **[S91]** §3.5 第1段 — “If the $\Omega_{p}$ commute and are positive definite, one orthogonal $U$ diagonalizes them all.” 支持：共享轴条件：Ω_p可交换时可同时对角化
- **[S92]** §3.5 第1段 — “Dividing by local standard deviations in that basis cancels positive gains along each shared axis at each cell (Proposition A.6).” 支持：共享轴标准化可抵消逐位置正增益
- **[S93]** §3.5 第2段 — “In practice we seek a basis $U$ that makes the $\Omega_{p}$ as nearly diagonal as possible (Flury, 1984).” 支持：实践中寻找近似同时对角化的基
- **[S94]** §3.5 第2段 — “Positive $\eta$ caps amplification at $1/\sqrt{\eta}$ , useful when local estimates are noisy.” 支持：η控制局部方差放大的上限
- **[S95]** §3.5 第2段 — “Here $\eta$ acts after pooled whitening, whereas $\alpha$ changes the whitening itself.” 支持：η与α的作用位置不同
- **[S96]** §3.5 第2段 — “With fixed $\eta$ , the benchmark labels enter only when scoring the matches.” 支持：固定η时基准标签只在评分时进入
- **[S97]** §3.5 第2段 — “We separately test how much selecting $\eta$ on held-out pairs adds (Section 4.4).” 支持：调η的增益单独测试
- **[S98]** §3.6 第1段 — “Pairs relate cells directly. Their cross-covariances can align separately whitened cells under $\mathcal{G}_{3}$ if the alignment optimum is unique up to a shared orthogonal map (Proposition A.7).” 支持：配对视图的跨协方差可用于对齐逐位置白化
- **[S99]** §3.6 第2段 — “Up to scale and an additive constant, the negative log likelihood ratio is a quadratic form with the KISSME matrix $C_{W}^{-1}-C_{B}^{-1}$ (Köstinger et al., 2012).” 支持：高斯差异比对应KISSME矩阵
- **[S100]** §3.6 第2段 — “Our clipped difference ratio scales the corresponding token coordinates by $\sqrt{\max(r_{k}^{-1}-1,0)}$ before cosine matching, falling back to $C_{B}$ whitening if all weights vanish.” 支持：clipped difference ratio的定义
- **[S101]** §3.6 第2段 — “This retains the XQDA subspace for fixed covariances (Liao et al., 2015).” 支持：与XQDA子空间的关系
- **[S102]** §3.6 第2段 — “The Gaussian criterion applies before clipping and normalization.” 支持：高斯判据在裁剪和归一化之前应用
- **[S103]** §3.1 公式1 — “$\hat{q}=\arg\min_{q}\Big\|\tfrac{\phi_{p}(x)}{\|\phi_{p}(x)\|}-\tfrac{\phi_{q}(x^{\prime})}{\|\phi_{q}(x^{\prime})\|}\Big\|$” 支持：原始余弦匹配的定义
- **[S104]** §3.1 公式2 — “$\phi_{p}(x)=\mu+b_{p}+e_{p}(x),$” 支持：特征分解为全局均值、位置偏移和残差
- **[S105]** §3.1 公式3 — “$\Sigma=\underbrace{\mathbb{E}_{p}\Sigma_{p}}_{\bar{\Sigma}}+\underbrace{\mathbb{E}_{p}b_{p}b_{p}^{\top}}_{\Sigma_{\mathrm{pos}}},\qquad\rho=\frac{\operatorname{tr}\Sigma_{\mathrm{pos}}}{\operatorname{tr}\Sigma}.$” 支持：总协方差分解与位置方差占比ρ
- **[S106]** §3.1 公式5 — “$\displaystyle\mathbb{E}_{\mathcal{L}}[\Delta_{pq}]$” 支持：平方距离边际的期望分解
- **[S107]** §3.1 公式5后 — “$B_{pp}=-\|L(b_{p}-b_{q^{\ast}})\|^{2}\leq 0.$” 支持：同位置干扰项的偏移边际非正
- **[S108]** §3.1 公式5后 — “The farther the two offsets separate, the larger the advantage for the distractor.” 支持：偏移分得越开，干扰项越占便宜
- **[S109]** §3.1 公式5后 — “Subtracting $m_{p}$ at each cell removes $B$ .” 支持：逐位置减均值去掉偏移项B
- **[S110]** §3.1 公式5后 — “Unit normalization changes the moments in this calculation (Equation 11), so we test the prediction with displaced crops in Section 4.3.” 支持：单位归一化改变矩，需用位移裁剪实验检验
- **[S111]** §3.2 定义3.1 — “A correction is a family of affine maps $T_{p}(\phi)=L_{p}(\phi-o_{p})$ .” 支持：修正的定义
- **[S112]** §3.2 定义3.2 — “A correction is invariant under a group of feature transformations if refitting it to the transformed statistics preserves every score in Equation 6 defined both before and after the change.” 支持：不变性的定义
- **[S113]** §3.2 第1段 — “A predictor $W\phi+d$ can absorb $\phi^{\prime}=A\phi+c$ for any invertible $A$ by using weights $WA^{-1}$ and bias $d-WA^{-1}c$ .” 支持：线性预测器可吸收共享可逆变换和平移
- **[S114]** §3.2 第1段 — “Raw cosine preserves scores for every distribution only when $c=0$ and $A$ is scaled orthogonal.” 支持：原始余弦只在平移为零且A为缩放正交时保持分数
- **[S115]** §3.2 命题3.3 — “$(\Sigma^{\prime})^{-1/2}(\phi^{\prime}-\mu^{\prime})=Q\,\Sigma^{-1/2}(\phi-\mu).$” 支持：全局白化在共享坐标变换下只差一个正交映射
- **[S116]** §3.2 第2段 — “Allow the predictor a separate $d_{p}$ to absorb $b_{p}$ .” 支持：逐位置偏置可吸收位置偏移
- **[S117]** §3.2 第2段 — “Whitening by the total $\Sigma$ would let the shifts back into the metric through $\Sigma_{\mathrm{pos}}$ .” 支持：用总协方差白化会让位置偏移通过Σ_pos进入度量
- **[S118]** §3.2 第2段 — “For a common $Q$ , subtract the cell means first.” 支持：先减位置均值才能得到公共Q
- **[S119]** §3.3 定理3.4证明 — “The new mean is $A\hat{m}_{p}+c_{p}$ , so every residual becomes $Ae$ and the new covariance is $A\hat{S}A^{\top}$ .” 支持：定理证明的关键步骤：残差变为Ae，协方差变为AŜA^T
- **[S120]** §3.3 定理3.4证明 — “The whitened inner product of two residuals with coordinates $u,v$ is $u^{\top}v$ in both fits.” 支持：两次拟合的白化内积相同
- **[S121]** §3.3 定理3.4后 — “The same isometry preserves linear interpolation of residuals in the fitted span whenever the resulting vectors are nonzero.” 支持：拟合子空间内的线性插值也保持
- **[S122]** §3.3 定理3.4后 — “Outside that span, or with numerical eigenvalue floors, the guarantee need not hold.” 支持：子空间外或数值特征值下限时保证不成立
- **[S123]** §3.3 第2段 — “Thus the scores are unique under these restrictions.” 支持：在这些限制下分数唯一
- **[S124]** §3.3 第2段 — “Additional cell statistics give other choices.” 支持：额外的位置统计量会给出其他选择
- **[S125]** §3.3 第2段 — “Whitening gives every retained direction equal expected weight in squared distance between independent pooled residuals.” 支持：白化给每个保留方向相等权重
- **[S126]** §3.3 第2段 — “The weights on squared coordinates become” 支持：收缩后的权重公式
- **[S127]** §3.3 第2段 — “$w_{k}=1\ \ (\text{raw}),\,\,\,w_{k}=\frac{1}{(1-\alpha)\lambda_{k}+\alpha\bar{\lambda}}\ \ (\text{whiten}).$” 支持：原始与白化的权重公式
- **[S128]** §3.4 第1段 — “Cosine discards vector length, so we might expect $\phi^{\prime}_{p}=s_{p}A\phi_{p}+c_{p}$ with $s_{p}>0$ to be harmless.” 支持：逐位置增益的直觉
- **[S129]** §3.4 第1段 — “But the factor $s_{p}^{2}$ changes how much cell $p$ contributes to the pooled covariance.” 支持：逐位置增益改变池化协方差的贡献
- **[S130]** §3.4 第1段 — “The resulting pooled shape satisfies $\widetilde{\Sigma}^{\prime}=|\det A|^{-2/D}A\widetilde{\Sigma}A^{\top}$ .” 支持：池化形状在变换下的行为
- **[S131]** §3.4 第3段 — “A predictor with independent weights could absorb $\phi^{\prime}_{p}=A_{p}\phi_{p}+c_{p}$ for arbitrary invertible $A_{p}$ .” 支持：逐位置独立基变换可被独立权重预测器吸收
- **[S132]** §3.4 第3段 — “To see the obstruction, turn one cell by $180^{\circ}$ about its mean in a plane of two covariance eigenvectors.” 支持：命题3.5的障碍构造：绕均值翻转180度
- **[S133]** §3.4 第4段 — “This leaves open a useful possibility. The data may reveal shared axes.” 支持：数据可能揭示共享轴
- **[S134]** §3.5 第2段 — “At $\eta=0$ each channel uses its own local standard deviation, assumed positive. At $\eta=1$ we recover Center Then Whiten up to a common orthogonal map.” 支持：η=0为局部标准化，η=1回到Center Then Whiten
- **[S135]** §3.5 第2段 — “An exact fit with a unique optimal basis up to signs and order retains $\mathcal{G}_{2}$ invariance (Section A.4).” 支持：唯一最优基下保留G2不变性
- **[S136]** §3.5 第2段 — “We fit the moments and the basis on unlabeled images (Appendix B).” 支持：矩和基在无标签图像上拟合
- **[S137]** §3.6 第2段 — “Model centered differences as zero-mean Gaussians with positive-definite covariances $C_{W}$ for matches and $C_{B}$ for unrelated pairs.” 支持：高斯差异模型
- **[S138]** §3.6 第2段 — “It reproduces $C_{B}$ whitening up to a positive factor exactly when $C_{W}=rC_{B}$ for $0” 支持：KISSME矩阵与C_B白化的关系
- **[S139]** §4.1 实验设置 第1段 — “We fix features, pairs and the cosine matcher within each row of Table 1.” 支持：表1每行固定特征、配对和余弦匹配器
- **[S140]** §4.1 实验设置 第1段 — “We evaluate ViT-B/16 checkpoints of DINOv3, DINO, iBOT, MAE and LAION-CLIP” 支持：评估的编码器配置
- **[S141]** §4.1 实验设置 第1段 — “and ViT-B/14 checkpoints of DINOv2 with and without registers (Oquab et al., 2024; Darcet et al., 2024).” 支持：DINOv2配置
- **[S142]** §4.1 实验设置 第1段 — “NAVI and SPair use the official DINOv3 implementation for both exports.” 支持：NAVI和SPair用官方DINOv3实现
- **[S143]** §4.1 实验设置 第3段 — “The difference ratio uses $C_{B}=2\bar{\Sigma}$ and estimates $C_{W}$ from two perspective warps of each image.” 支持：clipped difference ratio的校准设置
- **[S144]** §4.1 实验设置 第3段 — “INSID3 uses synthetic inputs (Cuttano et al., 2026).” 支持：INSID3的校准设置
- **[S145]** §4.1 实验设置 第3段 — “We select shrinkage for global whitening and the difference ratio, $\eta$ for common-basis standardization, and the recipe and rank for INSID3 (Appendix B).” 支持：调参列选择的参数
- **[S146]** §4.2 第1段 — “Does subtracting a single mean suffice?” 支持：全局中心化是否足够的问题
- **[S147]** §4.2 第2段 — “Can two stable comparisons disagree?” 支持：两种稳定读数是否可能不一致的问题
- **[S148]** §4.2 第3段 — “How often does the order change?” 支持：排序变化频率的问题
- **[S149]** §4.2 第4段 — “What does whitening add?” 支持：白化带来什么的问题
- **[S150]** §4.3 第1段 — “Does position explain the gain?” 支持：位置是否解释增益的问题
- **[S151]** §4.3 第2段 — “When the task needs position.” 支持：任务需要位置时的讨论
- **[S152]** §4.4 第1段 — “What do local scales add without labels?” 支持：局部缩放无标签增益的问题
- **[S153]** §4.5 第1段 — “What do matched pairs add?” 支持：配对视图增益的问题
- **[S154]** §5 Limitations 第1段 — “What a small gap can hide.” 支持：小差距可能掩盖什么
- **[S155]** §5 Limitations 第2段 — “Scope of the guarantee.” 支持：保证的范围
- **[S156]** §5 Limitations 第3段 — “Transfer without target labels.” 支持：无目标标签的迁移
- **[S157]** §6 Conclusion — “Two readouts can agree across exports yet rank encoders differently.” 支持：两种读数可在导出间一致却对编码器排序不同
- **[S158]** §6 Conclusion — “The first tests the features as exported. The second asks how the comparison changes when cell offsets and a shared choice of axes no longer affect the angles on the fitted span.” 支持：两种读数各自回答的问题
- **[S159]** §6 Conclusion — “If the ranking changes, centering alone helps locate the cause.” 支持：排序变化时中心化帮助定位原因
- **[S160]** §4.2 第4段 — “Low baselines amplify the relative gains in Figure 2.” 支持：低基线放大相对增益
- **[S161]** §4.2 第4段 — “This changes the mean, covariance and access to labels together (Appendix B).” 支持：调参全局白化同时改变均值、协方差和标签访问
- **[S162]** §4.3 第1段 — “Nearby content might explain this pattern.” 支持：附近内容可能解释错误模式
- **[S163]** §4.3 第1段 — “We shift horizontally, search the full grid and average both shift directions within each image.” 支持：位移实验的协议
- **[S164]** §4.3 第2段 — “As the shift grows, the same pixels move between cells with increasingly different offsets.” 支持：位移增大时同一像素落入偏移差异更大的位置
- **[S165]** §4.3 第2段 — “We predicted larger gains at larger shifts (Equation 5).” 支持：公式5预测位移越大增益越大
- **[S166]** §4.3 第2段 — “This holds only with LayerNorm.” 支持：预测只在带LayerNorm时成立
- **[S167]** §4.3 第2段 — “The gain rises from zero at one patch to $19.4$ points at sixteen.” 支持：增益从1 patch的0升到16 patch的19.4点
- **[S168]** §4.3 第2段 — “Without LayerNorm, the gain at sixteen is $-0.5$ points (Figure 4).” 支持：不带LayerNorm时16 patch增益为-0.5点
- **[S169]** §4.3 第2段 — “At most $0.27\%$ of raw predictions hit the query cell, too few to explain the gain.” 支持：原始预测命中查询位置的比例很低
- **[S170]** §4.3 第3段 — “At four pixels the original cell is nearest to the true match.” 支持：4像素位移时原始位置最近
- **[S171]** §4.3 第3段 — “With LayerNorm, centering then reduces recall from $82.8\%$ to $82.1\%$ .” 支持：带LayerNorm时中心化在4像素位移下略降召回
- **[S172]** §4.3 第3段 — “Absolute position may help predict depth.” 支持：绝对位置可能帮助深度预测
- **[S173]** §4.3 第3段 — “On NYUv2 (Silberman et al., 2012), we fit a shared affine probe to log depth with $32$ tokens from each of $512$ training images.” 支持：NYUv2深度对照设置
- **[S174]** §4.3 第3段 — “We use DINOv3 with LayerNorm and a $30\times 40$ grid.” 支持：深度对照使用DINOv3带LayerNorm和30x40网格
- **[S175]** §4.3 第3段 — “Across $654$ test images, Center Then Whiten raises mean depth RMSE by $19.58$ mm over raw features.” 支持：Center Then Whiten在深度任务上增加19.58 mm RMSE
- **[S176]** §4.3 第3段 — “Supplying the cell mean separately reduces that penalty to $0.88$ mm (Appendix B).” 支持：单独提供位置均值把惩罚降到0.88 mm
- **[S177]** §4.3 第3段 — “The same offset can interfere with matching and carry useful depth information.” 支持：同一位置偏移对匹配是干扰，对深度有用
- **[S178]** §4.4 第1段 — “To isolate local scaling, we compare fixed common-basis standardization ( $\eta=0$ ) with raw cosine and pooled whitening ( $\eta=1$ ) before tuning $\eta$ (Figure 5).” 支持：局部缩放消融设置
- **[S179]** §4.4 第1段 — “We replace the COCO val2017 fit in Table 1 with nested samples of $1{,}000$ and $100{,}000$ COCO train2017 images or a million ImageNet images (Deng et al., 2009).” 支持：三种校准样本
- **[S180]** §4.4 第2段 — “Fixed local scaling beats raw in the same eight of nine cases across all three samples.” 支持：固定局部缩放在三种样本下都优于原始余弦
- **[S181]** §4.4 第2段 — “With $1{,}000$ COCO images it beats pooling only for DINOv2, CLIP and MAE on ScanNet.” 支持：1000张COCO时局部缩放只在部分配置上优于池化
- **[S182]** §4.4 第2段 — “For DINOv3 with LayerNorm, the $19.24$ -point ScanNet gain over raw becomes a $0.36$ -point loss against pooling.” 支持：1000张COCO时DINOv3（LN on）局部缩放对池化略逊
- **[S183]** §4.4 第2段 — “Tuning adds $0.83$ points over fixed local scaling.” 支持：调η在1000张COCO时增加0.83点
- **[S184]** §4.4 第2段 — “Their median gain from tuning falls from $0.67$ to $0.17$ points.” 支持：样本增大后调参收益下降
- **[S185]** §4.4 第3段 — “With $100{,}000$ COCO images, local scaling beats pooling for all five ScanNet configurations.” 支持：10万张COCO时局部缩放在ScanNet上全部优于池化
- **[S186]** §4.4 第3段 — “ImageNet calibration again favors local scaling on ScanNet and pooling on SPair (Table 4).” 支持：ImageNet校准下ScanNet偏好局部缩放，SPair偏好池化
- **[S187]** §4.4 第3段 — “At $1{,}000$ COCO images both tasks favor pooling for both DINOv3 exports.” 支持：1000张COCO时两个任务都偏好池化
- **[S188]** §4.4 第3段 — “At $100{,}000$ , local scaling adds $0.71$ and $0.61$ points on ScanNet with and without LayerNorm but costs $1.14$ and $1.06$ on SPair (Table 4).” 支持：10万张COCO时局部缩放在ScanNet上增益、在SPair上损失
- **[S189]** §4.4 第4段 — “With Center Then Whiten, DINOv3’s two scores differ by $0.06$ points on ScanNet, $0.06$ on NAVI and $0.02$ on SPair (Table 1).” 支持：Center Then Whiten下DINOv3两个导出差距很小
- **[S190]** §4.4 第4段 — “Across the four fits the largest gap is $0.14$ points, on ScanNet with $1{,}000$ COCO training images ( $58.64$ versus $58.50$ , Table 3).” 支持：四个校准样本中最大差距0.14点
- **[S191]** §4.4 第4段 — “All fits share evaluation pairs.” 支持：所有拟合共享评估配对
- **[S192]** §4.5 第1段 — “Can synthetic pairs reveal which directions remain stable across views?” 支持：配对视图消融的问题
- **[S193]** §4.5 第1段 — “The clipped difference ratio fitted on warps exceeds Center Then Whiten in all eight ScanNet comparisons, by $0.30$ points for CLIP and $7.17$ for MAE (Table 1).” 支持：配对视图读数在ScanNet上全部超过Center Then Whiten
- **[S194]** §4.5 第1段 — “It beats tuned global whitening in all eight NAVI comparisons but only one on SPair.” 支持：配对视图读数在NAVI上全部超过调参全局白化，在SPair上仅1个
- **[S195]** §4.5 第1段 — “Both tuned readouts use validation labels. Their weighting rules also differ, so the comparison cannot isolate the effect of pairs.” 支持：配对视图与调参全局白化的比较无法隔离配对效应
- **[S196]** §5 Limitations 第1段 — “Similar recall can hide different matches and, on ScanNet and NAVI, different queries.” 支持：相似召回可能掩盖不同匹配和不同查询
- **[S197]** §5 Limitations 第1段 — “We lack paired errors for the fixed export gaps.” 支持：固定导出差距缺少配对误差
- **[S198]** §5 Limitations 第1段 — “The available errors for tuned whitening omit clustering and selection uncertainty (Appendix C).” 支持：调参白化的误差未包含聚类和选择不确定性
- **[S199]** §5 Limitations 第1段 — “On SPair the nested COCO fits shift DINOv3’s corrected scores by $0.43$ and $0.47$ points, exceeding its deficits to DINOv2 in Table 1.” 支持：SPair上嵌套拟合的分数移动超过对DINOv2的差距
- **[S200]** §5 Limitations 第1段 — “Without matching DINOv2 refits, the new ranking is unknown (Table 3).” 支持：缺少DINOv2重拟合，新排序未知
- **[S201]** §5 Limitations 第2段 — “The theorem concerns a shared invertible map and cell shifts on the fitted span.” 支持：定理范围限于共享可逆映射和逐位置平移
- **[S202]** §5 Limitations 第2段 — “LayerNorm uses token-dependent scales and removes a direction.” 支持：LayerNorm的逐token缩放和去方向超出定理范围
- **[S203]** §5 Limitations 第2段 — “The ScanNet comparison also changes implementations, so we cannot isolate the effect of LayerNorm there.” 支持：ScanNet上无法隔离LayerNorm效应
- **[S204]** §5 Limitations 第2段 — “A numerical floor or a change of rank can break exact invariance.” 支持：数值特征值下限或秩变化破坏精确不变性
- **[S205]** §5 Limitations 第2段 — “For DINOv3 with LayerNorm, the three additional fits project out the null direction.” 支持：DINOv3带LayerNorm的三个额外拟合投影掉零方向
- **[S206]** §5 Limitations 第2段 — “We cannot attribute differences between fits solely to the calibration sample.” 支持：无法把拟合间差异完全归因于校准样本
- **[S207]** §5 Limitations 第3段 — “We tested transfer retrospectively for $\eta=0$ and $1$ . Whether intermediate values transfer remains open.” 支持：中间η值的迁移未测试
- **[S208]** §6 Conclusion — “We recommend reporting raw cosine alongside Center Then Whiten.” 支持：最终建议：同时报告两种读数
- **[S209]** §6 Conclusion — “When the task needs position, test the cell mean as a separate input.” 支持：任务需要位置时把位置均值作为单独输入
- **[S210]** §4.2 第3段 — “DINO and DINOv2 with registers tie at $40.00$ on ScanNet at the displayed precision.” 支持：DINO与DINOv2带registers在ScanNet上并列40.00
- **[S211]** §4.2 第2段 — “The gaps between the two DINOv3 exports are only $0.07$ and $0.02$ points, respectively.” 支持：SPair上两种读数下DINOv3两个导出差距很小
- **[S212]** §4.2 第4段 — “On ScanNet, DINOv3 with LayerNorm scores $39.04$ raw, $39.52$ after global centering and $58.20$ after cell centering.” 支持：ScanNet上DINOv3（LN on）从原始39.04到全局中心化39.52再到逐位置中心化58.20
- **[S213]** §4.2 第4段 — “Whitening adds $0.48$ points. On SPair it costs $3.95$ .” 支持：白化在ScanNet上增加0.48点，在SPair上损失3.95点
- **[S214]** §4.2 第4段 — “Tuned global whitening beats Center Then Whiten in all eight SPair comparisons, six on NAVI and none on ScanNet.” 支持：调参全局白化与Center Then Whiten的比较依赖基准
- **[S215]** §4.2 第4段 — “MAE’s $+97.9\%$ on ScanNet takes recall from $9.52$ to $18.84$ .” 支持：低基线放大相对增益
- **[S216]** §4.1 实验设置 第2段 — “Each readout keeps its own $1{,}000$ most confident matches per pair, so recall reflects selection and localization.” 支持：读数会改变选中的查询
- **[S217]** §4.1 实验设置 第3段 — “For each tuned column we select parameters on even-indexed pairs and score on odd pairs, then swap folds and average.” 支持：调参列使用对折交叉选择
- **[S218]** §4.1 实验设置 第3段 — “SPair splits within class, and images may recur across folds.” 支持：SPair图像可能跨折重复
- **[S219]** §4.1 实验设置 第1段 — “Two DINOv3 exports give eight configurations.” 支持：八种冻结ViT配置
- **[S220]** §4.1 实验设置 第2段 — “ScanNet-1500 measures scene recall within ten pixels on the quarter-resolution grid over $1{,}500$ pairs (Dai et al., 2017; El Banani et al., 2024).” 支持：ScanNet-1500评估协议
- **[S221]** §4.1 实验设置 第2段 — “NAVI measures object recall averaged over 1, 2 and 5 cm on $5{,}375$ pairs (Jampani et al., 2023).” 支持：NAVI评估协议
- **[S222]** §4.1 实验设置 第2段 — “SPair-71k instead tests semantic parts across instances on $12{,}234$ pairs (Min et al., 2019).” 支持：SPair-71k评估协议
- **[S223]** §4.1 实验设置 第2段 — “Its class-averaged percentage of correct keypoints (PCK) uses a tolerance of $10\%$ of the target box’s longer side.” 支持：SPair的PCK定义
- **[S224]** §4.2 第1段 — “Global centering preserves both reversals.” 支持：全局中心化保留两个排序反转
- **[S225]** §4.2 第1段 — “Per-cell centering puts DINOv3 ahead in all four cases (Figure 3).” 支持：逐位置中心化在四个案例中让DINOv3领先
- **[S226]** §4.2 第2段 — “Changing the feature axes can alter the standardized scores. Refitting Center Then Whiten preserves angles on the fitted span.” 支持：逐通道标准化对特征轴敏感，Center Then Whiten在拟合子空间上保持角度
- **[S227]** §4.2 第3段 — “Two compare DINOv3 exports, two compare DINOv3 with DINOv2 and one compares MAE with CLIP.” 支持：5个排序反转的构成
- **[S228]** §4.3 第1段 — “To hold scene geometry fixed, we match two crops of each of $200$ COCO images excluded from calibration.” 支持：位移控制实验设置
- **[S229]** §4.3 第1段 — “At most $0.27\%$ of raw predictions hit the query cell, too few to explain the gain.” 支持：原始预测命中查询位置的比例很低
- **[S230]** §4.3 第2段 — “Absolute position may help predict depth.” 支持：绝对位置可能帮助深度预测
- **[S231]** §4.3 第2段 — “On NYUv2 (Silberman et al., 2012), we fit a shared affine probe to log depth with $32$ tokens from each of $512$ training images.” 支持：NYUv2深度对照设置
- **[S232]** §4.4 第1段 — “To isolate local scaling, we compare fixed common-basis standardization ( $\eta=0$ ) with raw cosine and pooled whitening ( $\eta=1$ ) before tuning $\eta$ (Figure 5).” 支持：局部缩放消融设置
- **[S233]** §4.4 第1段 — “We replace the COCO val2017 fit in Table 1 with nested samples of $1{,}000$ and $100{,}000$ COCO train2017 images or a million ImageNet images (Deng et al., 2009).” 支持：三种校准样本
- **[S234]** §4.4 第2段 — “Fixed local scaling beats raw in the same eight of nine cases across all three samples.” 支持：固定局部缩放在三种样本下都优于原始余弦
- **[S235]** §4.4 第2段 — “With $1{,}000$ COCO images it beats pooling only for DINOv2, CLIP and MAE on ScanNet.” 支持：1000张COCO时局部缩放只在部分配置上优于池化
- **[S236]** §4.4 第2段 — “For DINOv3 with LayerNorm, the $19.24$ -point ScanNet gain over raw becomes a $0.36$ -point loss against pooling.” 支持：1000张COCO时DINOv3（LN on）局部缩放对池化略逊
- **[S237]** §4.4 第2段 — “Tuning adds $0.83$ points over fixed local scaling.” 支持：调η在1000张COCO时增加0.83点
- **[S238]** §4.4 第2段 — “Their median gain from tuning falls from $0.67$ to $0.17$ points.” 支持：样本增大后调参收益下降
- **[S239]** §4.4 第3段 — “With $100{,}000$ COCO images, local scaling beats pooling for all five ScanNet configurations.” 支持：10万张COCO时局部缩放在ScanNet上全部优于池化
- **[S240]** §4.4 第3段 — “ImageNet calibration again favors local scaling on ScanNet and pooling on SPair (Table 4).” 支持：ImageNet校准下ScanNet偏好局部缩放，SPair偏好池化
- **[S241]** §4.4 第3段 — “At $1{,}000$ COCO images both tasks favor pooling for both DINOv3 exports.” 支持：1000张COCO时两个任务都偏好池化
- **[S242]** §4.4 第3段 — “At $100{,}000$ , local scaling adds $0.71$ and $0.61$ points on ScanNet with and without LayerNorm but costs $1.14$ and $1.06$ on SPair (Table 4).” 支持：10万张COCO时局部缩放在ScanNet上增益、在SPair上损失
- **[S243]** §4.4 第4段 — “With Center Then Whiten, DINOv3’s two scores differ by $0.06$ points on ScanNet, $0.06$ on NAVI and $0.02$ on SPair (Table 1).” 支持：Center Then Whiten下DINOv3两个导出差距很小
- **[S244]** §4.4 第4段 — “Across the four fits the largest gap is $0.14$ points, on ScanNet with $1{,}000$ COCO training images ( $58.64$ versus $58.50$ , Table 3).” 支持：四个校准样本中最大差距0.14点
- **[S245]** §4.4 第4段 — “All fits share evaluation pairs.” 支持：所有拟合共享评估配对
- **[S246]** §4.5 第1段 — “Can synthetic pairs reveal which directions remain stable across views?” 支持：配对视图消融的问题
- **[S247]** §4.5 第1段 — “The clipped difference ratio fitted on warps exceeds Center Then Whiten in all eight ScanNet comparisons, by $0.30$ points for CLIP and $7.17$ for MAE (Table 1).” 支持：配对视图读数在ScanNet上全部超过Center Then Whiten
- **[S248]** §4.5 第1段 — “It beats tuned global whitening in all eight NAVI comparisons but only one on SPair.” 支持：配对视图读数在NAVI上全部超过调参全局白化，在SPair上仅1个
- **[S249]** §4.5 第1段 — “Both tuned readouts use validation labels. Their weighting rules also differ, so the comparison cannot isolate the effect of pairs.” 支持：配对视图与调参全局白化的比较无法隔离配对效应
- **[S250]** §5 Limitations 第1段 — “Similar recall can hide different matches and, on ScanNet and NAVI, different queries.” 支持：相似召回可能掩盖不同匹配和不同查询
- **[S251]** §5 Limitations 第1段 — “We lack paired errors for the fixed export gaps.” 支持：固定导出差距缺少配对误差
- **[S252]** §5 Limitations 第1段 — “The available errors for tuned whitening omit clustering and selection uncertainty (Appendix C).” 支持：调参白化的误差未包含聚类和选择不确定性
- **[S253]** §5 Limitations 第1段 — “On SPair the nested COCO fits shift DINOv3’s corrected scores by $0.43$ and $0.47$ points, exceeding its deficits to DINOv2 in Table 1.” 支持：SPair上嵌套拟合的分数移动超过对DINOv2的差距
- **[S254]** §5 Limitations 第1段 — “Without matching DINOv2 refits, the new ranking is unknown (Table 3).” 支持：缺少DINOv2重拟合，新排序未知
- **[S255]** §5 Limitations 第2段 — “The theorem concerns a shared invertible map and cell shifts on the fitted span.” 支持：定理范围限于共享可逆映射和逐位置平移
- **[S256]** §5 Limitations 第2段 — “LayerNorm uses token-dependent scales and removes a direction.” 支持：LayerNorm的逐token缩放和去方向超出定理范围
- **[S257]** §5 Limitations 第2段 — “The ScanNet comparison also changes implementations, so we cannot isolate the effect of LayerNorm there.” 支持：ScanNet上无法隔离LayerNorm效应
- **[S258]** §5 Limitations 第2段 — “A numerical floor or a change of rank can break exact invariance.” 支持：数值特征值下限或秩变化破坏精确不变性
- **[S259]** §5 Limitations 第2段 — “For DINOv3 with LayerNorm, the three additional fits project out the null direction.” 支持：DINOv3带LayerNorm的三个额外拟合投影掉零方向
- **[S260]** §5 Limitations 第2段 — “We cannot attribute differences between fits solely to the calibration sample.” 支持：无法把拟合间差异完全归因于校准样本
- **[S261]** §5 Limitations 第3段 — “We tested transfer retrospectively for $\eta=0$ and $1$ . Whether intermediate values transfer remains open.” 支持：中间η值的迁移未测试
- **[S262]** §6 Conclusion — “We recommend reporting raw cosine alongside Center Then Whiten.” 支持：最终建议：同时报告两种读数
- **[S263]** §6 Conclusion — “When the task needs position, test the cell mean as a separate input.” 支持：任务需要位置时把位置均值作为单独输入

**论文自述局限**

- 相似召回可能掩盖不同匹配和不同查询；固定导出差距缺少配对误差，调参白化的误差未包含聚类和选择不确定性。
- SPair上嵌套COCO拟合使DINOv3修正分数移动0.43和0.47点，超过表1中对DINOv2的差距；缺少DINOv2的对应重拟合，新排序未知。
- 定理只覆盖共享可逆映射和逐位置平移，且限于拟合子空间；LayerNorm使用逐token缩放并去掉一个方向；ScanNet比较还改变了实现，无法隔离LayerNorm效应。
- 数值特征值下限或秩变化会破坏精确不变性；DINOv3带LayerNorm的三个额外拟合投影掉零方向，无法把拟合间差异完全归因于校准样本。
- 无目标标签的迁移只对η=0和1做了回顾性测试，中间值是否迁移仍开放。

**建议后续验证**

- 在SPair上补做DINOv2的嵌套COCO重拟合，确认Center Then Whiten下DINOv3与DINOv2的排序是否稳定。
- 在统一实现下重跑ScanNet的DINOv3两个导出，隔离LayerNorm与实现差异的贡献。
- 对局部缩放的中间η值做无目标标签的迁移测试，检验η=0和1之外的取值是否可迁移。
- 为固定导出差距补充配对误差和聚类/选择不确定性估计，判断0.06–0.14点的差距是否超出噪声。
- 在更多任务（如需要位置信息的深度、近视角匹配）上验证“位置均值作为单独输入”的建议。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
