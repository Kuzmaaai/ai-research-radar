# Piece by Piece: Automatic Multimodal Registration of Unplaced Image Tiles

> 单篇精读 · SINGLE

**核心主张：**用DINOv2中间层定位、eLoFTR精配、共享镜头畸变校准与全局优化，自动配准未定位红外瓦片。

- 作者：Alex Saraev、John K. Delaney、Martin C. Fischer、Shira Faigenbaum-Golovin
- 机构：未注明
- 发布时间：2026-12-29
- 来源：arXiv preprint · cs.CV
- 方向：VLM / LLM 基础
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.45350v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

在绘画保护与艺术史研究中，红外反射成像能穿透颜料表层，揭示画家底稿、隐藏细节和创作过程中的修改。但红外相机视场有限，一幅画往往要拍成上百张相互重叠的小图（tile），而它们与高分辨率彩色照片之间既没有已知位置，也没有已知镜头畸变。要把底稿和画面表层对照起来，必须先把这些红外瓦片精确对齐到彩色参考图上。

这件事的难点不在“配准”本身，而在跨模态：红外和彩色记录的是不同物理属性，同一区域在两幅图里的对比度、纹理和边缘可能完全不同，传统特征匹配很容易失效。再加上瓦片数量多、需要亚像素精度、没有真值对应点，人工逐张摆放既慢又不可复现。论文要回答的就是：能否在无人工初始化、无领域训练、无真值标注的条件下，把整批红外瓦片自动、全局一致地配准到彩色图上。

这篇论文值得读的地方在于，它没有从头训练一个跨模态配准网络，而是把“预训练视觉基础模型的中间层特征”“现成的稠密匹配器”“共享镜头畸变模型”“无真值评估”四件事拼成一条完整流水线，并在三幅跨越16、17、20世纪的绘画上验证。它展示的是一种工程上可复用的思路：当跨模态数据稀缺时，先解决“粗定位”，再让通用匹配器做精配，最后用全局约束和物理模型收尾。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

从研究线看，它属于“视觉基础模型特征用于跨模态图像配准”这一支，具体落在文化遗产技术成像的自动拼接与配准任务上。论文关键词给出 cs.CV、cs.LG、foundation model、alignment，说明它关心的是基础模型表征在跨模态定位中的可用性，而不是提出新的匹配网络结构。

*任务设定：输入、输出与成功标准*

| 项目 | 内容 |
| --- | --- |
| 输入 | 一张高分辨率彩色参考图（转灰度使用）和一批红外瓦片，瓦片位置未知、镜头畸变未知；瓦片来自同一相机和镜头 |
| 输出 | 每张瓦片到参考图的变换 $T_k$（仿射加共享镜头畸变校正），以及拼接后的红外马赛克 |
| 成功标准 | 所有瓦片被自动放置；在留出区域上对齐误差达到亚像素级；与独立配准方法的结果一致 |
| 约束 | 无人工初始化、无领域特定训练、无真值对应点；同一套参数用于不同绘画 |

任务设定里有一个容易被忽略的细节：论文假设绘画近似平面、每张瓦片覆盖区域较小，因此每张瓦片的变换用仿射描述，再叠加一个所有瓦片共享的镜头畸变项。这个假设决定了后面所有公式的形式，也划定了方法的适用边界——如果画布明显弯曲或瓦片覆盖范围很大，仿射假设就会吃紧。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法大致分三类，各自卡在不同环节。第一类是经典信号处理路线：Conover 等人用相位相关、小波特征和归一化互相关做自动配准与拼接，已用于上百幅画，但他们对每张瓦片独立拟合多项式变换，不做联合优化，也不利用瓦片重叠。第二类是基于互信息的优化路线：Villafañe 等人用由粗到细的相似、仿射和 B 样条变换，但需要近似人工初始化；Amiri 和 Messinger 自动化了元素图选择，困难案例仍需用户引导预处理。第三类是学习特征路线：Sindel 等人的 CraquelureNet 用裂纹特征做跨模态配准，但需要标注裂纹图案训练，评估还要人工标注控制点。

**既有路线及其局限**

- 经典信号处理（相位相关 + 多项式拟合）：逐瓦片独立配准，不联合优化，不利用重叠，误差会累积
- 互信息优化（相似/仿射/B样条）：需要近似人工初始化，困难案例需用户引导
- 学习裂纹特征（CraquelureNet）：需要标注裂纹训练，评估依赖人工控制点
- 通用学习匹配器：已有工作报告跨技术成像模态匹配困难，且没有解决“瓦片初始位置未知”的问题
- 无真值评估：现有评估依赖视觉叠加、特制参考画或人工控制点，缺少可自动选参的定量策略

> **缺口一句话**
>
> 现有方法要么需要人工初始化或标注，要么逐瓦片独立配准、不利用重叠与共享镜头畸变，且缺少无真值的定量评估——因此“上百张未定位红外瓦片的全自动、全局一致、亚像素配准”仍未解决。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的改动逻辑是“先粗后细、先独立后联合”。它没有去改匹配器本身，而是把问题拆成三个可分别借力的环节：第一，用预训练 DINOv2 的中间层特征做粗定位，解决“瓦片大概在哪”；第二，在粗定位给出的窗口内用现成 eLoFTR 做稠密匹配，解决“精确到亚像素”；第三，用共享镜头畸变模型和全局优化，解决“瓦片之间不一致、角落误差大”。

> **为什么改这个环节**
>
> 跨模态匹配难，但“粗定位”和“精配准”对特征的要求不同：粗定位需要保留空间结构、对模态差异不敏感的表征，DINOv2 中间层恰好满足；精配准需要局部稠密对应，eLoFTR 在普通照片上训练过，给定大致窗口后能跨模态工作。把两者解耦，就不需要领域特定训练。

借力点有三个：一是 DINOv2 是冻结的预训练模型，中间层特征直接拿来用；二是 eLoFTR 是现成稠密匹配器，不做修改；三是“所有瓦片来自同一相机和镜头”这一物理事实，让镜头畸变可以作为一个共享模型从跨模态匹配中估计，而不需要标定靶。代价是：粗定位依赖 DINOv2 特征质量，在纹理贫乏区域（如 Joseph 的大片暗背景）会下降；全局优化需要求解稀疏最小二乘，计算量随瓦片数增长；仿射加共享畸变的模型假设绘画近似平面。

> **适用边界**
>
> 方法假设绘画近似平面、瓦片覆盖区域较小、所有瓦片同一相机镜头、彩色与红外像素尺度接近。论文在七幅画上放置了全部 558 张瓦片，但只详细评估三幅；其他成像模态和明显非平面的对象是否适用，材料没有给出证据。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法是一条由粗到细的流水线：先对每张红外瓦片独立做粗定位和精配准，失败的瓦片用已配准邻居恢复；然后从可靠瓦片估计一个所有瓦片共享的镜头畸变模型，校正后重跑初始配准；最后用瓦片到彩色图的对应点和瓦片间重叠对应点联合优化所有变换。整个流程不需要人工摆放瓦片，也不需要针对某幅画调参。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 粗定位 | 红外瓦片、彩色参考图（灰度） | 每张瓦片相似度图上的前三个候选位置 |
| 精配准 | 瓦片、候选位置周围的参考图裁剪 | 每张瓦片的仿射变换 $M_k$ |
| 邻居恢复 | 未配准瓦片、已配准邻居 | 补全的瓦片变换 |
| 镜头校准 | 12 张可靠瓦片的跨模态对应 | 共享畸变模型 $\delta(s)$ |
| 全局优化 | 所有瓦片到彩色图的对应、瓦片间重叠对应 | 联合优化的 $A_k, t_k$ 与最终马赛克 |

**操作步骤**

1. **预处理**：红外强度在第1和第99百分位之间线性拉伸，彩色图转灰度；精匹配前对两种模态做 CLAHE（clip limit 3，8×8 网格），粗定位不用 CLAHE。
2. **DINOv2 粗定位**：用 DINOv2-Small 第6个 transformer block 的 384 维 patch 描述子，对参考图和瓦片做空间均值中心化与 L2 归一化，逐位置计算相似度图，取前三个峰（非极大值抑制半径半个瓦片）作为候选。
3. **eLoFTR 精配准**：按相似度从高到低检查三个候选，在每个候选位置周围加 15% 边距裁剪参考图，用 eLoFTR 建立对应，RANSAC 拟合仿射（内点阈值 2 px），至少 30 个内点才接受。
4. **邻居引导恢复**：对三个候选都失败的瓦片，按已配准邻居数量排序，依次尝试位置引导匹配、高斯加权粗定位、与已配准邻居直接匹配、联合最多四个邻居的对应拟合；失败则用 15 内点阈值重试。
5. **共享镜头校准**：选 12 张对应点空间分布最广的瓦片，联合估计共享三次多项式畸变模型和瓦片仿射，用 Huber 加权交替优化；校正所有瓦片后重跑初始配准。
6. **全局优化与拼接**：最小化三项鲁棒最小二乘：瓦片到彩色图对应、瓦片间重叠对应、仿射形状正则；用迭代重加权最小二乘（8 次重加权、3 次外迭代）求解，最后按距离变换羽化拼接。

**公式**

```text
$T_{k}(\mathbf{s})=\mathbf{A}_{k}\big(\mathbf{s}+\boldsymbol{\delta}(\mathbf{s})\big)+\mathbf{t}_{k}$
```

**白话：**白话解释：瓦片上的像素坐标 s 先加上共享的镜头畸变校正 δ(s)，再乘每张瓦片自己的 2×2 仿射矩阵 A_k，最后加平移 t_k，得到它在彩色参考图中的位置。δ 对所有瓦片相同，A_k 和 t_k 每张瓦片不同。

**公式**

```text
$C_{k}(p,q)=\frac{1}{h_{S}w_{S}}\sum_{c,i,j}\hat{F}_{R}(c,q+i,p+j)\hat{F}_{S}^{(k)}(c,i,j)$
```

**白话：**白话解释：把瓦片 k 的归一化特征图在参考特征图上滑动，逐位置做逐通道、逐空间位置的点积平均，得到相似度图 C_k。值越高，说明该位置的特征越像瓦片。

> **贯穿例子：一张 Christ 瓦片的配准过程**
>
> 取 Christ among the Doctors 的一张 512×640 红外瓦片。粗定位：DINOv2 第6层特征与彩色图相关，相似度图前三个峰中第一个就是正确位置（论文报告 Christ 上 135/148 张瓦片由第一候选直接命中）。精配准：在第一个峰周围加 15% 边距裁剪参考图，eLoFTR 找到 3,552 个内点（距最终仿射 2 px 内），RANSAC 拟合仿射并接受。若某张瓦片三个候选都失败（例如大片均匀区域），则用已配准邻居的位置引导或直接匹配恢复。全部瓦片独立配准后，选 12 张分布最广的瓦片估计共享镜头畸变，校正后重跑；最后全局优化同时拉近瓦片到彩色图的对应和相邻瓦片重叠区的对应，输出羽化马赛克。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验用三幅画：Lacemaker（约1925年，99张瓦片，J/H/K三个近红外波段）、Christ among the Doctors（约1513年，148张瓦片，H波段）、Joseph Accused by Potiphar’s Wife（1655年，150张瓦片，J波段），共397张瓦片。所有瓦片分辨率 512×640 px，相邻瓦片中位重叠 19%–36%，彩色参考图 3480×5730 到 5699×6146 px。实现上同一套流水线用于三幅画，DINO 层、匹配器和优化在 Christ 上设计，Lacemaker 和 Joseph 留出；运行在消费级笔记本 CPU（Intel Core i7-13620H，16 GB RAM，无 GPU）。

*初始配准结果（表1，对彩色图评估）*

| 绘画 | 放置数 | 第一峰/前三峰 | 中位/p90/趋势误差 (px) |
| --- | --- | --- | --- |
| Lacemaker (J) | 99/99 | 73 / 82 | .30 / .85 / .30 |
| Christ | 148/148 | 135 / 139 | .63 / 2.43 / .40 |
| Joseph | 150/150 | 74 / 89 | .39 / 1.44 / .54 |

*全局优化与镜头校准（表3，窗口指标中位/p90，px）*

| 配置 | Lacemaker 留出/全部 | Christ 留出/全部 | Joseph 留出/全部 |
| --- | --- | --- | --- |
| 初始配准 | – / .303 / .85 | – / .634 / 2.43 | – / .393 / 1.44 |
| 全局优化 | .305 / .75 \| .271 / .68 | .672 / 2.33 \| .674 / 2.33 | .321 / 1.01 \| .295 / .95 |
| 镜头校准+全局优化 | .202 / .57 \| .197 / .56 | .607 / 2.32 \| .594 / 2.30 | .270 / .89 \| .263 / .88 |

读数字：初始配准把三幅画全部 397 张瓦片都放上了，包括 Lacemaker 最外列 9 张只有 24%–31% 落在彩色图内的瓦片。Joseph 第一候选命中率低（74/150），论文归因于大片近乎均匀的暗背景缺少可匹配特征。加入镜头校准和全局优化后，留出区域中位误差降到 0.20、0.61、0.27 px；镜头校准在 Lacemaker 上贡献最大，全局优化在 Joseph 上尤其有效，Christ 增益较小但完整流水线仍最好。与 Conover 等人的独立配准相比，全局优化把 95 分位分歧降低 36%–58%；在 Lacemaker 上对彩色图的中位误差为 0.18 px，独立配准为 0.19 px。

> **读数字前先看条件**
>
> 这些数字是“与彩色图的一致性”和“与独立配准的一致性”，不是绝对精度——论文明确说没有真值，这些度量不能期望为零且依赖绘画本身。表3的“留出”是棋盘格留出区域，优化没看过这些区域的跨模态对应；“全部”窗口不独立于优化。表4/5的独立配准比较也不是真值，分歧可能来自任一方。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“全部瓦片被自动放置”；S2 支持“镜头校准把留出区域中位误差降到 0.2 px 量级”；S3 支持“与独立配准的中位偏移 0.2–0.3 px”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **DINOv2 特征层选择（block 4–12）** ｜ 状态：已报告
  - 设置：固定其余流水线，仅做粗定位，不精配；8 个特征单元/瓦片短边
  - 结果：block 6 对 block 12 的 top-1 准确率：Lacemaker 74% vs 38%，Christ 91% vs 82%，Joseph 49% vs 31%；block 4 在 Lacemaker/Joseph 略好但 Christ 更差
  - 判断：中间层特征显著优于最终层，选 block 6
- **粗定位方法对比（DINO vs 相位相关/梯度/MI/NetVLAD）** ｜ 状态：已报告
  - 设置：同一峰值规则，密集搜索
  - 结果：DINO 在 Christ 直接放置最多（139 vs 100–133），比 NetVLAD 快（12 vs 59 分钟）；相位相关在 Lacemaker/Joseph 检索更好；全流水线下所有方法都能放完所有瓦片
  - 判断：DINO 不是每个指标都最好，但配合候选验证和恢复后能完成全部放置
- **精匹配器对比（eLoFTR/RoMa/EDM/SP+LightGlue 等）** ｜ 状态：已报告
  - 设置：固定其余组件，在 Lacemaker 和 Christ 上比较；Joseph 留出验证
  - 结果：eLoFTR 中位误差最低（Lacemaker .32，Christ .82）且放完所有瓦片；EDM 在 Christ 相当；MINIMA/MatchAnything 误差更大；SIFT 类失败多张；Joseph 上 eLoFTR 和 EDM 领先（.46/.45）
  - 判断：给定粗定位后，通用稠密匹配器可做亚像素跨模态对齐，无需专门训练
- **全局优化（无镜头校准）** ｜ 状态：已报告
  - 设置：初始配准后直接联合优化，不先做镜头校准
  - 结果：三幅画留出 p90 都改善（Lacemaker .85→.75，Christ 2.43→2.33，Joseph 1.44→1.01），中位有升有降
  - 判断：全局优化对尾部误差有效，但单独使用不能稳定改善中位
- **镜头校准 + 全局优化** ｜ 状态：已报告
  - 设置：12 张瓦片估计共享畸变，校正后重跑初始配准，再全局优化
  - 结果：留出中位/p90：Lacemaker .202/.57，Christ .607/2.32，Joseph .270/.89；相对初始配准中位最多降三分之一
  - 判断：镜头校准与全局优化互补，完整流水线在三幅画上都最好
- **镜头校准的瓦片数量与模型形式** ｜ 状态：已报告
  - 设置：用 4–24 张瓦片校准；比较 Brown–Conrady、仅径向、仅倾斜、径向+倾斜
  - 结果：4–24 张都在 12 张结果 .03 px 内；去掉镜头校正损失 .08–.12 px；仅径向或仅倾斜更差，径向+倾斜（3 系数）与完整模型相当
  - 判断：校准对瓦片选择不敏感，径向+倾斜是主要成分
- **邻居引导恢复各策略的单独消融** ｜ 状态：未报告
  - 设置：论文描述了四种恢复策略（位置引导、高斯加权、邻居直接匹配、联合拟合）
  - 结果：材料未给出各策略单独启用/禁用的对比数字
  - 判断：无法判断每种恢复策略的独立贡献
- **全局优化三项损失（E_rgb/E_ir/E_shape）的逐项消融** ｜ 状态：未报告
  - 设置：论文给出三项损失及权重选择
  - 结果：材料未报告逐项去掉某一项的对比实验
  - 判断：无法从材料判断各项损失的独立贡献

分析：消融的主线是“中间层特征 > 最终层”“通用稠密匹配器够用”“镜头校准和全局优化互补”。值得注意的是，粗定位方法对比里 DINO 并非全面胜出——相位相关在 Lacemaker 和 Joseph 上检索更好——但全流水线中候选验证和失败恢复吸收了漏检，最终都能放完所有瓦片。这说明论文的贡献不是某个单点指标最优，而是各环节组合后达到“全部放置 + 亚像素一致”。镜头校准的鲁棒性实验（4–24 张瓦片、不同模型形式）支持“共享畸变可从少量瓦片稳定估计”这一主张。

**论文自述局限**

- 没有真值对应点，所有评估度量的是与彩色图和独立配准的一致性，不是绝对精度
- DINO 层、匹配器和优化在 Christ 上设计，Lacemaker 和 Joseph 留出，但设计选择仍可能偏向 Christ
- 只详细评估三幅画；另外四幅画的应用未报告
- 未来工作包括专家地标直接测精度、改进角落瓦片放置、更多绘画、其他团队使用和其他成像模态
- 论文提到与独立配准的分歧可能反映任一方误差，不能当作真值

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- DINOv2 中间层（block 6）特征在跨模态粗定位上显著优于最终层，且无需领域训练
- 给定粗定位后，现成 eLoFTR 稠密匹配器可实现红外-彩色亚像素对齐
- 共享镜头畸变可从 12 张瓦片的跨模态匹配中无标定靶估计，校正后留出区域中位误差最多降三分之一
- 全局优化利用瓦片重叠和跨模态对应，使三幅画全部 397 张瓦片自动放置并与独立配准中位一致到 0.2–0.3 px
- 基于留出区域的评估策略可在无真值条件下选参和评估

**结论成立的条件**

- 绘画近似平面、瓦片覆盖区域较小，仿射加共享畸变模型成立
- 所有瓦片来自同一相机和镜头，共享畸变假设成立
- 彩色与红外像素尺度接近，参考图只需裁剪或填充
- 评估依赖窗口互相关，平滑或暗区域无法评估，且度量的是—致性而非绝对精度
- 参数选择在留出区域上进行，但设计选择（DINO 层、匹配器）在 Christ 上完成

**仍不确定或未覆盖的部分**

- 没有专家地标或真值对应点，绝对精度未知
- 角落瓦片放置仍是未来工作，最外列瓦片只有部分落在彩色图内
- 其他成像模态（X射线、XRF等）和其他类型对象是否适用未验证
- 邻居恢复各策略、全局优化三项损失的逐项消融未报告
- 另外四幅画的应用结果未在材料中报告

> **带走一句话**
>
> 当跨模态数据稀缺时，先用基础模型中间层做粗定位、再用通用稠密匹配器精配、最后用共享物理模型和全局优化收尾，是一条不需要领域训练就能把上百张未定位瓦片对齐到亚像素的可行路线——但它的“精度”目前只是与彩色图和独立配准的一致性，不是真值。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 表1 第1段 — “the method successfully registers all 397 tiles across the three paintings, without manual initialization.” 支持：全部 397 张瓦片被自动放置
- **[S2]** 摘要 — “lens correction reduces the median alignment error in withheld regions by up to one-third, to 0.2 pixels.” 支持：镜头校准把留出区域中位误差降到 0.2 px 量级
- **[S3]** 摘要 — “Our mosaics agree with an independent registration of the same tiles by an established method to a median offset of 0.2-0.3 pixels.” 支持：与独立配准的中位偏移 0.2–0.3 px
- **[S4]** §4.3 粗定位段 — “intermediate block 6 substantially outperforms the final block (12), achieving top-1 accuracies of 74% versus 38% on Lacemaker, 91% versus 82% on Christ, and 49% versus 31% on Joseph.” 支持：DINOv2 中间层特征优于最终层
- **[S5]** §4.3 精匹配段 — “eLoFTR achieves the lowest median alignment error on both Lacemaker and Christ, registering every tile.” 支持：eLoFTR 在精匹配对比中表现最好
- **[S6]** §4.4 表3 第1段 — “Adding lens calibration consistently improves both measures, achieving held-out median errors of 0.20, 0.61, and 0.27 px on Lacemaker, Christ, and Joseph, respectively” 支持：镜头校准加全局优化在三幅画上都改善留出误差
- **[S7]** §4.5 第1段 — “Global refinement reduces the 95th-percentile disagreement by 36–58% across the three paintings.” 支持：全局优化降低与独立配准的 95 分位分歧
- **[S8]** §3.7 第1段 — “We therefore evaluate registration through several complementary measures of agreement with the color image and with an independent registration of the same infrared tiles (Sec. 4.5), rather than absolute accuracy.” 支持：评估度量的是—致性而非绝对精度
- **[S9]** §5 讨论 — “Both checks measure agreement, not accuracy.” 支持：论文自述评估不是绝对精度
- **[S10]** 附录A 表6 第1段 — “all land within .03 px of the 12-tile result, while dropping the lens correction costs .08–.12 px.” 支持：镜头校准对瓦片选择不敏感，去掉校正有代价
- **[S11]** §4.1 实现细节 — “The DINO block, the matcher and the refinement were designed on Christ, so Lacemaker and Joseph are held out from every design choice.” 支持：设计选择在 Christ 上完成，另两幅留出
- **[S12]** §5 讨论 — “Future work: expert landmarks to measure accuracy directly, better placement of the corner tiles, more paintings, use by other groups, and other imaging modalities.” 支持：论文自述未来工作与局限

**论文自述局限**

- 没有真值对应点，评估度量的是与彩色图和独立配准的一致性，不是绝对精度（§3.7、§5）
- DINO 层、匹配器和优化在 Christ 上设计，Lacemaker 和 Joseph 留出，但设计选择仍可能偏向 Christ（§4.1、§5）
- 只详细评估三幅画；另外四幅画的应用未报告（§5）
- 角落瓦片放置仍是未来工作（§5）
- 与独立配准的分歧可能反映任一方误差，不能当作真值（§4.5）

**建议后续验证**

- 用专家标注的地标或控制点直接测量绝对配准精度，而不只是与彩色图和独立配准的一致性
- 在更多绘画、更多成像模态（X射线、XRF等）和非平面对象上验证流水线的泛化性
- 报告邻居恢复四种策略和全局优化三项损失的逐项消融，确认各组件独立贡献
- 在 GPU 或更大规模瓦片集上验证运行时间与内存可扩展性
- 由其他团队独立复现，检验参数选择策略在不同数据上的稳定性


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45350/fig-01.png)

*图 1：Figure 1 : Infrared tiles registered to the color image. Top: Rembrandt van Rijn, Joseph Accused by Potiphar’s Wife , 1655, oil on canvas, courtesy National Gallery of Art, Washington. Bottom: Bernard van Orley, Christ among the Doctors , c. 1513, oil on panel, courtesy National Gallery of Art, Washington. Left: each painting with the footprints of all automatically placed tiles and three numbered spots. Right: a split view at each spot, the color image left of the yellow line and the final registered infrared mosaic (lens calibration and global refinement) right of it; faces, folds, a hand, edges and ornament continue across the line. Display contrast stretched per crop; Sec. 4 gives the agreement over the whole painting. ｜ 出处：https://arxiv.org/html/2612.45350v1/teaser.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45350/fig-02.png)

*图 2：Figure 2 : Pipeline , shown on one tile of Christ among the Doctors (Bernard van Orley, c. 1513). (1) The tile’s intermediate DINOv2 tokens are correlated with the color image; boxes mark the three highest peaks, the first one (green) correct; inset: the tile. (2) eLoFTR matches the tile to the color image in a window around the peak (3,552 inliers within 2 px of the final affine; 80 drawn, one per $64\times 64$ px cell of the tile), and an affine is fitted; tiles that fail are recovered from placed neighbors. (3) A lens shared by all tiles is calibrated from a dozen tiles (inset: correction magnitude over one tile, largest at the corners, which lie in the overlap region; arrows $\times 80$ ), and all tiles are refined jointly from their matches to the color image (green dots, $\mathcal{R}_{k}$ ) and the windows in their overlaps (white squares, $\mathcal{O}_{kl}$ ). ｜ 出处：https://arxiv.org/html/2612.45350v1/figures/pipeline.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45350/fig-03.png)

*图 3：Figure 4 : Window cross-correlation maps against the independent registration (Conover et al . [ 9 ] ): shift magnitude in $16\times 16$ px windows, capped at 3 px; gray: no reliable correlation peak (smooth or dark regions). Left: our final infrared mosaic, for orientation; images courtesy National Gallery of Art, Washington. The other columns are as in Tab. 4 . ｜ 出处：https://arxiv.org/html/2612.45350v1/supp_cc_maps.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45350/fig-04.jpg)

*图 4：Figure 5 : The Lacemaker , Anonymous Artist, c. 1925, oil on canvas, courtesy National Gallery of Art, Washington; full painting. Top: color image and registered infrared mosaic (J band). Middle: 50/50 overlay, and the color image left of the yellow line with the infrared mosaic right of it. Bottom: the yellow box at full resolution, as color image, infrared mosaic and split view. ｜ 出处：https://arxiv.org/html/2612.45350v1/figures/supp_full_lacemaker.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45350/fig-05.jpg)

*图 5：Figure 6 : Christ among the Doctors , Bernard van Orley, c. 1513, oil on panel, courtesy National Gallery of Art, Washington; full painting. Top: color image and registered infrared mosaic (H band). Middle: 50/50 overlay, and the color image left of the yellow line with the infrared mosaic right of it. Bottom: the yellow box at full resolution, as color image, infrared mosaic and split view. ｜ 出处：https://arxiv.org/html/2612.45350v1/figures/supp_full_christ.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45350/fig-06.jpg)

*图 6：Figure 7 : Joseph Accused by Potiphar’s Wife , Rembrandt van Rijn, 1655, oil on canvas, courtesy National Gallery of Art, Washington; full painting. Top: color image and registered infrared mosaic (J band). Middle: 50/50 overlay, and the color image left of the yellow line with the infrared mosaic right of it. Bottom: the yellow box at full resolution, as color image, infrared mosaic and split view. ｜ 出处：https://arxiv.org/html/2612.45350v1/figures/supp_full_joseph.jpg*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
