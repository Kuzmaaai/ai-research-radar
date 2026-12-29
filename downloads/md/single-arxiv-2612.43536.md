# Can Frozen Vision-Language Models Improve Their Own Image Quality Rankings?

> 单篇精读 · SINGLE

**核心主张：**冻结VLM用自身排序做无训练自校准，同场景同失真分组是关键。

- 作者：Xiangjie Sui、Jiansheng Ruan、Baoliang Chen
- 机构：未注明
- 发布时间：2026-12-27
- 来源：arXiv preprint · cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.43536v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

无参考图像质量评估（IQA）要在没有原始参考图的情况下预测人类评分。冻结的视觉-语言模型（VLM）可以零样本完成这件事：把照片与“清晰照片/模糊照片”这类提示词对比，用文本方向与图像特征的投影作为质量分数。问题在于，这个分数未必反映模型视觉特征里已经编码的质量差异——模型可能“看见了”清晰度差别，但文本打分方向没有把它体现出来。

论文用一个具体现象开场：图1a中，栏杆在图像A里更锐利，观众给A更高评分，但模型给B更高分。这有两种可能解释：模型没捕捉到锐度差异，或者视觉特征捕捉到了但文本分数没反映出来。如果是后者，纠正排序所需的信息其实已经在模型内部。论文要回答的是：冻结模型能否仅凭自己的比较，把初始分数忽略的质量信息找回来，而不需要人类评分或原始参考图。

这个问题值得读，因为它触及自训练/自校准的核心风险：用模型自己的预测去改进自己，可能只是放大原有错误。论文既提出一个极简的无训练方法，又用理论分析区分“分数放大”和“质量信息恢复”，并用大量控制实验说明什么条件下有效、什么条件下失效。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于“冻结视觉-语言模型用于无参考IQA”这条线，具体任务是：给定一个冻结的图像编码器和文本编码器，以及若干预定义的正/负质量提示词对，把初始的文本打分方向替换为一个校准后的单位方向，使新方向对图像的排序与人类主观评分更一致。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入（校准阶段） | 一组按“同一源照片+同一失真类型”分组的图像；冻结模型的视觉特征与文本提示词对 |
| 输入（测试阶段） | 任意新图像；校准得到的单位方向 v |
| 输出 | 每张新图像的校准质量分数 Q(x)=v^T f(x)，以及由此得到的排序 |
| 成功标准 | 在五个IQA数据库上与人类MOS的Spearman/Pearson相关系数（SRCC/PLCC）相对初始文本分数提升 |
| 约束 | 不训练、不用人类评分、不用原始参考图；图像与文本编码器保持冻结 |

材料明确说明，校准方向 v 对每个编码器只计算一次，测试时每张新图像独立打分。评估覆盖五个数据库：CSIQ、KADID-10k（合成失真）和LIVE Challenge、KonIQ-10k、SPAQ（真实失真），并在八个编码器上取平均。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在“如何找到属性两端样本”这一步。视觉嵌入可以沿线性方向编码序数属性，用属性两端的样本相减即可估计排序轴。但对图像质量而言，识别哪些样本是“好”和“坏”本身就是难题：要么依赖已知失真等级，要么依赖原始参考图。论文问：能否两者都不用？

**既有路线及其局限**

- RankIQA、QualiCLIP：训练时使用已知失真等级来学习排序，需要失真等级标签。
- QDA：用与原始参考图的相似度给同一照片的多个版本排序，需要原始参考图。
- CLIP-IQA等零样本方法：直接用文本提示词打分，但分数可能忽略视觉特征中已编码的质量差异。
- 自训练/测试时适应：用模型自身预测改进自己，存在强化原有错误的风险。
- 直接让模型在图像集合中选最高分和最低分：对场景的偏好会干扰选择，把场景内容与失真混在一起。

> **缺口一句话**
>
> 现有方法要么需要失真等级或原始参考图来定义“好/坏”两端，要么直接让模型跨场景选端点而混入场景偏好；缺少一种只用模型自身排序、且把场景内容控制住的比较方式。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的改动点不在编码器、不在提示词学习、也不在训练目标，而在“比较伙伴的选择”这一环节。既然视觉特征可能已经编码了质量信息，只是文本打分方向没对准，那么只要找到一组能代表质量差异两端的图像对，用它们的视觉特征差去修正打分方向即可。难点在于如何找到这组图像对而不引入外部标签。

论文的洞察是：把比较限制在同一张照片的不同失真版本之间，并进一步按失真类型分组。这样场景内容被固定住，模型在组内选出的最高分和最低分版本，其差异主要来自失真程度而非场景偏好。然后取这两个版本的视觉特征差，跨场景汇总，用汇总方向去旋转文本打分方向。

> **改动逻辑**
>
> 不改模型、不加标签，只改“拿哪些图像对来比较”。同场景同失真分组让场景内容恒定，模型自己的文本分数只负责在组内选出两端，视觉特征差负责提供文本分数忽略的方向信息。跨场景汇总让反复出现的质量线索相互加强，场景特有的变化相互抵消。

> **借力点、代价与适用边界**
>
> 借力点：视觉嵌入的线性可排序性，以及同一场景内失真变化是质量变化的主要来源。代价：需要预先按场景和失真类型分组，分组信息本身是额外输入；校准方向对每个编码器算一次，但分组质量直接影响效果。适用边界：当目标属性主要跨场景变化而非组内变化时，固定场景反而会抹掉信号——论文在场景属性任务上验证了这一点。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

SC2（self-calibration by comparison）的流程可以概括为：先用文本提示词对构造初始打分方向 t；再按“同一源照片+同一失真类型”把校准图像分成若干组；每组用文本分数选出最高分和最低分两张图；取这两张图的视觉特征差，跨组汇总得到更新向量 m；最后把 t 与 m 相加并归一化，得到校准方向 v，用于给新图像打分。整个过程不训练、不用人类评分、不用原始参考图。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 构造文本方向 | N=16个正/负质量提示词对 | 单位方向 t |
| 组内选端点 | 按场景和失真类型分组的图像；文本分数 T(x)=t^T f(x) | 每组最高分图像 x_H 和最低分图像 x_L |
| 汇总视觉更新 | 各组端点对的视觉特征差 d_c | 更新向量 m |
| 校准打分方向 | t 与 m | 单位方向 v=U(t+m) |
| 测试打分 | 新图像 x 的视觉特征 f(x) | 校准分数 Q(x)=v^T f(x) |

**操作步骤**

1. **构造文本打分方向**：对每个提示词对 (p_j^+, p_j^-)，计算文本嵌入差并归一化，再对所有对求和并归一化，得到单位方向 t。每个提示词对等权。
2. **按场景和失真类型分组**：把校准图像分成 C 组，每组内是同一张源照片在同一失真类型下的不同失真程度版本。不需要人类评分、原始参考图或失真等级标签。
3. **组内选最高分和最低分**：对每组用文本分数 T(x)=t^T f(x) 选出最高分图像 x_H 和最低分图像 x_L。选择只依赖组内相对顺序，不要求跨场景分数可比。
4. **汇总视觉特征差**：计算每组端点对的视觉特征差 d_c=f(x_H)-f(x_L)，按特征距离加权汇总：m=(1/S)Σd_c，其中 S=Σ||d_c||。方向越一致，||m|| 越大；方向相互抵消时 ||m|| 变小。
5. **校准方向并打分**：令 v=U(t+m)，用 Q(x)=v^T f(x) 给新图像打分。v 对每个编码器只算一次，测试时每张图像独立打分。

**公式**

```text
t = U(Σ_j U(e(p_j^+) - e(p_j^-)))，  v = U(t + m)，  m = (1/S) Σ_c (f(x_c^H) - f(x_c^L))，  Q(x) = v^T f(x)
```

**白话：**白话解释：t 是文本提示词对给出的初始质量方向；每组用文本分数选出最高分和最低分图像，取它们的视觉特征差；m 是按特征距离加权的跨组平均特征差；v 是把文本方向和视觉更新方向相加后归一化的新打分方向；Q(x) 是新方向下图像 x 的分数。U(·) 表示归一化到单位长度。

> **贯穿例子：一张桥的照片**
>
> 假设校准集里有同一座桥的五个模糊程度版本（同一失真类型）。文本分数可能把较模糊的版本排在最高、较清晰的排在最低（模型误判）。SC2 不信任这个顺序本身，而是取这两个版本的视觉特征差，跨600个这样的组汇总。汇总后的方向 m 如果反复指向“更清晰”的特征变化，就会把文本方向 t 往那个方向旋转。校准后，对一张新场景（比如KADID-10k里的另一座桥）的两张图，ViT-L/14 的排序从偏向模糊图变为与观众一致——论文图1a报告了这一现象。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：八个冻结编码器（CLIP RN50、ViT-L/14、OpenCLIP ViT-B/32、SigLIP B/16、SigLIP 2 B/16、PE-Core B/16、EVA-02 B/16、MobileCLIP2 S2），统一使用16个等权提示词对，图像短边限制在448像素，取全图加四个象限共五个视图的嵌入平均。在TID2013的600个组上校准一次，同一个方向 v 用于五个数据库。评估指标是与人类MOS的SRCC和PLCC，五个数据库等权平均。

*表1：八个编码器在五个数据库上的平均SRCC/PLCC（↑）*

| 打分方向 | CSIQ | KADID | LIVE-C | KonIQ | SPAQ | 均值 |
| --- | --- | --- | --- | --- | --- | --- |
| Text alone | 0.655 / 0.665 | 0.607 / 0.606 | 0.700 / 0.701 | 0.655 / 0.690 | 0.737 / 0.726 | 0.671 / 0.678 |
| Text + random signs | 0.656 / 0.665 | 0.606 / 0.605 | 0.699 / 0.701 | 0.653 / 0.688 | 0.736 / 0.725 | 0.670 / 0.677 |
| Visual update alone | 0.765 / 0.817 | 0.650 / 0.650 | 0.614 / 0.655 | 0.600 / 0.635 | 0.782 / 0.781 | 0.682 / 0.707 |
| Text + visual update (SC2) | 0.783 / 0.818 | 0.685 / 0.681 | 0.731 / 0.753 | 0.709 / 0.743 | 0.821 / 0.816 | 0.746 / 0.762 |

数字解读：SC2把八个编码器的五库平均SRCC从0.671提到0.746，PLCC从0.678提到0.762。单独用视觉更新（m）在LIVE-C和KonIQ上反而低于文本分数，但两者相加后超过各自单独使用——说明文本方向和视觉更新方向携带互补信息。随机翻转特征差符号后平均增益消失（0.670），说明增益来自特征差的方向而非幅度。论文还报告：SC2在40个编码器-数据库组合中的36个提升SRCC；在34/40个设置中“文本+视觉更新”优于两者单独使用。

与现有方法比较（表2）：SC2（ViT-L/14）的五库平均SRCC为0.791、PLCC为0.806，在表2所列配置中最高。但它并非全面领先：Q-Debias在三个真实失真数据库上都高于SC2，SC2只在两个合成失真数据库上领先；省略任一合成数据库会反转两者的平均SRCC顺序。QDA（RN50）的平均SRCC为0.759，高于SC2（RN50）的0.749，但QDA（ViT-L/14）只有0.558，低于SC2（ViT-L/14）的0.791。

> **读数字前先看条件**
>
> 这些数字是在特定条件下取得的：校准只在TID2013的600个组上做一次，测试时五个数据库共用同一个方向；图像短边448像素、五视图平均；提示词固定为16对；SC2（ViT-L/14）相对Q-Debias的平均SRCC优势为0.006，95%区间为[-0.008, 0.022]，包含零，且省略任一合成数据库会反转顺序。因此“最高均值”不等于在所有数据库上稳定领先。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持SC2在八个编码器上平均提升SRCC/PLCC；S2支持随机符号对照消除增益；S3支持SC2（ViT-L/14）在表2配置中均值最高但真实失真库落后于Q-Debias。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **随机符号对照（Text + random signs）** ｜ 状态：已报告
  - 设置：对SC2选出的每对图像以1/2概率独立翻转特征差符号
  - 结果：五库平均SRCC/PLCC为0.670/0.677，与纯文本0.671/0.678几乎相同
  - 判断：增益来自特征差的方向而非幅度
- **视觉更新单独使用（Visual update alone）** ｜ 状态：已报告
  - 设置：只用m作为打分方向，不加文本方向t
  - 结果：平均0.682/0.707，在LIVE-C和KonIQ上低于纯文本
  - 判断：文本方向与视觉更新互补，相加优于各自单独使用
- **分组方式：同场景同失真 vs 五场景混合** ｜ 状态：已报告
  - 设置：TID2013上每组五个失真等级，比较同场景分组与跨场景分组
  - 结果：同场景同失真0.746/0.762，五场景混合0.703/0.717；混合场景去掉56.7%的平均SRCC增益
  - 判断：保持场景恒定比提供失真顺序更重要
- **排序线索：文本分数 vs 已知失真等级 vs 参考相似度** ｜ 状态：已报告
  - 设置：同场景分组下，分别用文本分数、已知失真等级、与原始参考图的相似度选端点
  - 结果：三者平均SRCC分别为0.746、0.744、0.743，差距在0.003以内
  - 判断：在场景恒定的前提下，模型自身排序与外部标签效果相当
- **校准场景数量：4个场景 vs 25个场景** ｜ 状态：已报告
  - 设置：TID2013上分别用4个场景（480张图）和全部25个场景（3000张图）校准
  - 结果：4场景同场景同失真分组0.739/0.755，恢复全部增益的90.7%，且优于25场景随机分组0.713/0.726
  - 判断：分组正确时少量场景即可获得大部分增益
- **每组端点数：1对 vs 协方差用全部10对** ｜ 状态：已报告
  - 设置：比较SC2只用最高/最低分一对与协方差规则用组内全部10对特征差
  - 结果：从4组起两者平均SRCC差距小于0.002；1组时两者都低于初始分数
  - 判断：端点对已足够，更多对不带来明显额外收益
- **交换比较伙伴（选择前 vs 选择后）** ｜ 状态：已报告
  - 设置：在TID2013上跨场景交换更失真图像，分别在模型选端点之前和之后进行
  - 结果：选择前交换：相邻失真等级损失0.056，极端等级损失0.012；选择后交换只改变更新范数，QDA-SC2分数不变
  - 判断：比较伙伴通过影响端点选择来影响方向；相邻等级对伙伴更敏感
- **更新范数固定 vs 自适应** ｜ 状态：已报告
  - 设置：固定h=0.5、h=1.0与SC2自适应范数比较
  - 结果：h=0.5时0.746/0.762，与SC2相同；h=1.0时0.734/0.753
  - 判断：范数无需随编码器变化，但过大范数有害
- **校准系数λ=0.5 vs λ=1** ｜ 状态：已报告
  - 设置：在v=U(t+λm)中改变λ
  - 结果：λ=0.5时40/40测试提升，均值0.741/0.754；λ=1时36/40提升SRCC，均值0.746/0.762
  - 判断：较小旋转更稳健但平均增益较小
- **提示词数量：4/8/16/32对** ｜ 状态：已报告
  - 设置：改变提示词对数量并重新计算t和端点
  - 结果：4对时SC2平均SRCC已高于16对初始分数；16对均值最高
  - 判断：校准缩小了提示词集合之间的差距
- **四象限视图的作用** ｜ 状态：已报告
  - 设置：比较仅全图与五视图在校准和测试时的效果
  - 结果：仅全图校准增益0.073，五视图0.075；四象限在测试时比校准时更重要
  - 判断：视图平均主要提升初始分数，对校准增益影响很小
- **跨任务迁移：场景属性、鞋子属性、计数** ｜ 状态：已报告
  - 设置：在Transient Attributes、SUN、WhittleSearch、UT-Zappos50K、CountBench、CARPK、FSC147上应用同一更新规则
  - 结果：Transient Attributes mAP从0.594升到0.618（8/8编码器提升）；SUN从0.244降到0.213（0/8）；鞋子属性下降；形状计数大幅提升；FSC147按类分组时类内准确率下降0.003
  - 判断：固定场景对组内变化的属性有效，对主要跨场景变化的属性会抹掉信号
- **相关噪声下的理论偏差** ｜ 状态：已报告
  - 设置：附录A.4将独立高斯噪声替换为共同协方差Σ
  - 结果：即使组内质量相等，残差期望也可能非零，方向由Σt决定
  - 判断：相关特征变化可导致校准偏差，独立噪声假设是理论保证的条件
- **不同编码器上的逐项消融（如逐编码器去掉某组件）** ｜ 状态：材料缺失
  - 设置：材料未提供逐编码器的组件级消融表
  - 结果：材料未报告
  - 判断：现有材料不足以判断是否存在逐编码器差异的组件消融

分析段落：消融结果指向一个清晰的主线——分组方式（保持场景恒定）是增益的主要来源，而排序线索（文本分数、已知失真等级、参考相似度）在场景恒定时差别很小。这解释了为什么SC2可以不用外部标签：它把“找两端”的难题转化为“固定场景后让模型自己排序”，而后者在组内相对容易。另一方面，理论分析提醒：SC2保证的是总分数范围严格增大（式7），这不等于排序变好；残差方向是否指向质量方向取决于噪声结构和旋转角度（式12）。跨任务实验进一步划出边界：当属性变化主要发生在组内时有效，主要跨场景时固定场景会移除信号。

**论文自述局限**

- SC2保证总分数范围增大，但更宽的范围不意味着更好的排序；个别组的范围可能缩小。
- 残差方向在单次数据上可能指错方向，或旋转角度过大；理论保证是期望意义上的，且依赖独立高斯噪声假设。
- 相关噪声会使残差产生偏差，即使组内质量相等也可能出现非零更新。
- 质量方向可能随内容和失真类型变化；在合成失真上校准能否迁移到真实失真照片需要检验（表1显示部分编码器在真实失真库上下降）。
- 固定场景对主要跨场景变化的属性会抹掉信号（SUN、鞋子属性实验）。
- 比较伙伴的选择会影响方向；相邻失真等级对伙伴交换更敏感。
- 从少量场景估计的协方差方向跨场景迁移性差（同半0.980，另一半0.297）。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- SC2是一个无训练、不用人类评分、不用原始参考图的方法，用冻结模型自身的比较来校准图像质量排序方向。
- 在五个数据库、八个编码器上，SC2把平均SRCC从0.671提到0.746，PLCC从0.678提到0.762；40个编码器-数据库组合中36个提升SRCC。
- 保持场景恒定比提供失真顺序更重要：混合场景去掉56.7%的平均SRCC增益，而三种排序线索在场景恒定时差距在0.003以内。
- 随机翻转特征差符号会消除增益，说明增益来自方向而非幅度。
- 理论分析表明：在独立高斯噪声模型下，只要组内质量有变化，残差期望指向质量方向的正交分量；但总分数范围增大本身不保证排序改善。
- 同一规则可迁移到其他属性任务，但效果取决于属性是否主要在组内变化。

**结论成立的条件**

- 校准图像能够按“同一源照片+同一失真类型”分组，且组内存在质量变化。
- 目标属性在组内变化，而非主要跨场景变化。
- 视觉特征中的质量变化近似沿一个共享方向，且噪声近似独立（理论保证的条件）。
- 旋转角度适中：λ=1时36/40提升，λ=0.5时40/40提升但均值较低。
- 评估条件固定：TID2013上校准一次，五库共用同一方向，448像素短边，五视图平均，16对提示词。

**仍不确定或未覆盖的部分**

- SC2（ViT-L/14）相对Q-Debias的平均SRCC优势为0.006，95%区间[-0.008, 0.022]包含零，且省略任一合成数据库会反转顺序；在三个真实失真数据库上SC2均落后于Q-Debias。
- 部分编码器在真实失真数据库上校准后SRCC下降（如ViT-L/14在LIVE-C和KonIQ上分别下降0.005和0.018）。
- 材料未提供逐编码器的组件级消融，无法判断不同编码器对分组、范数、提示词数量的敏感度差异。
- 相关噪声下的偏差在实际数据中有多大，材料只给出理论分析和部分诊断，未给出通用修正方法。
- 跨任务迁移中SUN和鞋子属性下降，说明适用边界依赖属性变化的位置，但如何自动判断属性是否适合固定场景分组，材料未给出方法。

> **带走一句话**
>
> 冻结VLM的质量信息可能已经在视觉特征里，SC2用“同场景同失真”分组让模型自己的排序选出比较对，再用特征差旋转打分方向；它有效的前提是目标属性在组内变化，而不是跨场景变化。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.2 表1 — “SC2 improves mean SRCC for all eight encoders and raises SRCC in $36$ of $40$ encoder–database pairs” 支持：SC2在八个编码器上平均提升SRCC，并在40个组合中的36个提升
- **[S2]** §5.2 表1 — “randomizing the signs of the same feature differences removes the mean gain” 支持：随机翻转特征差符号会消除平均增益，说明增益来自方向
- **[S3]** §5.3 表2 — “It leads Q-Debias (Chen et al., 2026) in SRCC on both synthetic databases but trails it on all three authentic ones.” 支持：SC2（ViT-L/14）在合成失真库领先Q-Debias但在真实失真库落后
- **[S4]** §6.1 表3 — “Drawing the five images from different scenes instead of one removes $56.7\%$ of the mean SRCC gain over the initial score” 支持：混合场景去掉56.7%的平均SRCC增益，保持场景恒定是关键
- **[S5]** §6.1 表3 — “Selecting the two endpoints by text score, known severity or similarity to the pristine image gives mean SRCCs within $0.003$ of one another.” 支持：场景恒定时三种排序线索效果几乎相同
- **[S6]** §4.1 式(7) — “any rotation by SC2 strictly increases the total score range, even on pure noise” 支持：SC2保证总分数范围增大，但这不等于排序改善
- **[S7]** §4.2 Proposition 4.1 — “Even if the model misranks some pairs, the expected residual points along $\mathbf{P}\mathbf{u}$ when quality varies within groups.” 支持：理论分析：组内质量有变化时残差期望指向质量方向的正交分量
- **[S8]** §7 表4 — “On FSC147, all eight encoders improve on pooled pairs, but only two improve within classes.” 支持：跨任务迁移效果取决于属性是否主要在组内变化
- **[S9]** §5.2 — “On LIVE Challenge and KonIQ-10k, $\mathbf{m}$ alone trails $\mathbf{t}$ in mean SRCC, yet their sum outperforms both (Table 1).” 支持：文本方向与视觉更新互补，相加优于各自单独使用
- **[S10]** §6.2 表E.3 — “With just four scenes, such groups recover $90.7\%$ of the mean gain from all $25$ and outperform random grouping with all $25$” 支持：分组正确时少量场景即可获得大部分增益
- **[S11]** §6.3 表F.2 — “With the default update, swapping partners costs $0.056$ in mean SRCC at adjacent levels and $0.012$ at the extremes.” 支持：相邻失真等级对比较伙伴交换更敏感
- **[S12]** §5.2 — “For ViT-L/14 (Radford et al., 2021) and EVA-02 (Fang et al., 2024), calibration more than doubles the total score range $F$ on TID2013 (Eq. (7)). Yet for both encoders, SRCC rises on SPAQ and falls on LIVE Challenge and KonIQ-10k.” 支持：分数范围增大不保证排序改善，部分编码器在真实失真库上下降
- **[S13]** §5.3 — “Omitting either synthetic database reverses their order in mean SRCC (Appendix B).” 支持：SC2与Q-Debias的平均SRCC顺序对数据库选择敏感
- **[S14]** §4.2 — “Correlated noise can bias $\mathbf{r}$ even at equal quality (Appendix A.4).” 支持：相关噪声会导致校准偏差，独立噪声是理论保证的条件
- **[S15]** §6.2 表E.4 — “From four groups on, mean SRCC differs by less than $0.002$ (Table E.4).” 支持：端点对已足够，更多特征对不带来明显额外收益
- **[S16]** §6.4 表F.4 — “The larger mean loss at adjacent levels persists on KADIS (Lin et al., 2019) (Table F.4).” 支持：相邻等级更敏感的现象在不同校准源上持续
- **[S17]** §7 — “Across $14$ shared attributes, this variation correlates strongly with gains in average precision on SUN (Spearman’s $\rho=0.947$ ) but weakly on unseen cameras ( $\rho=0.147$ ).” 支持：属性在组内变化越大，校准增益越明显
- **[S18]** §5.1 — “We calibrate each encoder once on all $600$ groups and use the same $\mathbf{v}$ on five databases.” 支持：实验条件：校准一次，五库共用同一方向
- **[S19]** §5.1 — “All eight encoders share $N=16$ equally weighted prompt pairs (Tables B.1 and B.2), without image-based reweighting (Allingham et al., 2023).” 支持：实验条件：16对等权提示词，无图像重加权
- **[S20]** §5.1 — “At calibration and test time, we cap the short side at $448$ pixels without upsampling or changing aspect ratio.” 支持：实验条件：短边448像素
- **[S21]** §5.3 — “The latter difference changes sign if we omit either synthetic database.” 支持：SC2相对Q-Debias的平均SRCC优势对数据库选择敏感
- **[S22]** §6.2 表E.4 — “With one group, both trail the initial score.” 支持：组数过少时校准反而低于初始分数
- **[S23]** §6.3 表F.3 — “Mean SRCC falls for SC2 but stays unchanged for QDA-SC2, whose prototypes depend only on the two means.” 支持：选择后交换伙伴只改变SC2更新范数，不改变QDA-SC2分数
- **[S24]** §6.4 — “At a fixed angle, moving from adjacent levels to the extremes raises mean SRCC by $0.069$ across scenes but only $0.003$ within scenes.” 支持：跨场景时极端等级更有用，同场景内相邻等级几乎同样有用
- **[S25]** §7 — “Giving each class equal weight, mean within-class accuracy falls by $0.003$ .” 支持：FSC147按类分组时类内准确率下降
- **[S26]** §7 — “Cross-class pairs account for $92\%$ of the comparisons and $97\%$ of the gain.” 支持：FSC147的增益主要来自跨类比较
- **[S27]** §6.2 — “Adding a second scene lowers mean SRCC for random groups but raises it for groups that share a scene and distortion type (Fig. 4).” 支持：分组正确时增加场景提升效果，随机分组则下降
- **[S28]** §6.4 — “Models follow the distortion order more often across scenes at the extremes than within a scene at adjacent levels ( $84.0\%$ vs. $81.7\%$ , Fig. 5b).” 支持：模型在跨场景极端等级上更容易排对，但同场景相邻等级校准后更有效
- **[S29]** §6.4 — “Yet the within-scene pairs yield higher mean SRCC for all eight encoders at a fixed angle (Fig. 5c) and for six with the default update.” 支持：固定角度下同场景配对对所有编码器都更有效
- **[S30]** §6.3 — “Keeping the original winners can change only the norm of $\mathbf{m}$ (Section 4.3).” 支持：选择后交换伙伴只改变更新范数，不改变方向
- **[S31]** §6.2 — “Covariance leads with one or two groups. From four groups on, mean SRCC differs by less than $0.002$ (Table E.4).” 支持：组数少时协方差规则更好，组数多时两者接近
- **[S32]** §6.2 — “With just four scenes, such groups recover $90.7\%$ of the mean gain from all $25$ and outperform random grouping with all $25$ (Table E.3).” 支持：四个场景的正确分组优于25个场景的随机分组
- **[S33]** §6.1 — “Keeping the scene constant helps in $38$ of $40$ settings (Table E.1b).” 支持：保持场景恒定在绝大多数设置中有效
- **[S34]** §6.1 — “The known order helps both CLIP encoders slightly (Table H.1).” 支持：已知失真顺序对CLIP编码器有轻微帮助
- **[S35]** §6.1 — “Grouping by scene also helps with three public prompt pools (Table E.2).” 支持：分组效果不依赖特定提示词集合
- **[S36]** §6.1 — “The effect persists for QDA-SC2, which uses the pairs selected by SC2 to form QDA’s two prototypes (Li et al., 2027) (Table H.2).” 支持：分组效果对QDA-SC2同样成立
- **[S37]** §6.2 — “After scoring all five images, SC2 uses only the endpoints. A covariance estimate weights all ten feature differences by their signed score gaps.” 支持：SC2只用端点对，协方差规则用全部十对
- **[S38]** §6.3 — “In Fig. 5a, the blurrier island loses to the sharper island but beats the sharper wall. Its score stays the same, yet its features enter Eq. (4) with opposite signs.” 支持：比较伙伴决定图像进入更新时的符号
- **[S39]** §6.4 — “Swaps turn $\mathbf{r}$ toward scene variation at both gaps. Its alignment with the direction fitted to ratings weakens at adjacent levels but barely changes at the extremes (Fig. G.1).” 支持：交换伙伴使残差偏向场景变化，相邻等级时与评分方向对齐减弱
- **[S40]** §6.4 — “At fixed levels and type, smaller MOS gaps do not reliably predict larger losses (Table G.2).” 支持：主观质量差距大小不能可靠预测伙伴交换损失
- **[S41]** §7 — “For every encoder, calibration raises mAP on unseen cameras but lowers it on SUN.” 支持：跨任务迁移效果因属性变化位置而异
- **[S42]** §7 — “Mean accuracy also falls on both shoe benchmarks (Table I.1).” 支持：鞋子属性任务上校准平均准确率下降
- **[S43]** §7 — “Calibration on shapes helps seven encoders on CountBench but gives no mean gain on CARPK or FSC147.” 支持：形状校准对部分计数任务有效，对另一些无平均增益
- **[S44]** §7 — “On FSC147, calibrating on photographs improves pooled accuracy for all eight encoders.” 支持：FSC147上按类分组校准提升池化准确率
- **[S45]** §7 — “Across frames from the same camera, ratings vary nearly three times as much for snow as for flowers.” 支持：组内评分变化大的属性校准增益更大
- **[S46]** §7 — “The tests differ in both prompts and images.” 支持：SUN与Transient Attributes的测试在提示词和图像上都不同
- **[S47]** §4.2 — “Even if $\mathbf{r}$ points along $\mathbf{P}\mathbf{u}$ , improvement requires $\theta$ to be less than twice the initial angle between $\mathbf{t}$ and $\mathbf{u}$ .” 支持：旋转角度过大时即使残差方向正确也可能不改善
- **[S48]** §4.2 — “To isolate the effect of the rotation angle, we halve $\mathbf{m}$ while preserving the direction of $\mathbf{r}$ . This smaller rotation avoids the four declines in rank correlation reported in Section 5.2 but yields a smaller mean gain (Appendix C).” 支持：减小旋转角度可避免部分下降但平均增益变小
- **[S49]** §4.3 — “Once the model has chosen the highest- and lowest-scoring images, pairing them differently can change only the norm of the update.” 支持：选择后交换伙伴只改变更新范数
- **[S50]** §4.2 — “If all versions in each group have equal quality, the expected residual vanishes no matter how much quality varies between groups.” 支持：组内质量无变化时残差期望为零，跨组变化不产生信号
- **[S51]** §4.2 — “Quality directions may also vary with content and distortion type.” 支持：质量方向可能随内容和失真类型变化
- **[S52]** §4.2 — “Table 1 tests whether calibration on synthetic distortions transfers to photographs with authentic distortions.” 支持：合成失真校准向真实失真迁移需要检验
- **[S53]** §4.1 — “Some individual ranges may shrink. A wider total range alone does not imply better rankings.” 支持：总范围增大不保证排序改善
- **[S54]** §4.2 — “On a given set of images, the residual may point in the wrong direction, or the update may turn $\mathbf{t}$ too far.” 支持：单次数据上残差可能指错方向或旋转过度
- **[S55]** §4.2 — “Correlated noise can bias $\mathbf{r}$ even at equal quality (Appendix A.4).” 支持：相关噪声导致偏差
- **[S56]** §6.4 — “The mean cosine with $\widehat{\boldsymbol{\Sigma}}_{\mathrm{scene}}\mathbf{t}$ is $0.980$ for the same half but $0.297$ for the other half” 支持：从少量场景估计的协方差方向跨场景迁移性差
- **[S57]** §6.4 — “Despite its larger norm, the original update lowers mean SRCC from $0.671$ to $0.652$ .” 支持：无设计严重度差异的组上更新反而降低SRCC
- **[S58]** §6.4 — “The mean update norm falls from $0.333$ to $0.042$ when we randomly reverse their signs.” 支持：随机翻转符号使更新范数大幅下降
- **[S59]** §6.4 — “At adjacent levels, once we swap a quarter of the partners, the orthogonal residual aligns more closely with scene variation than with the direction fitted to ratings (Fig. G.1a).” 支持：相邻等级交换伙伴后残差更偏向场景变化而非评分方向
- **[S60]** §6.4 — “At the extremes, alignment with scene variation also increases, but alignment with the rating direction changes little (Fig. G.1b).” 支持：极端等级交换伙伴对评分方向对齐影响小
- **[S61]** §6.4 — “The larger mean loss at adjacent levels persists on KADIS (Lin et al., 2019) (Table F.4).” 支持：相邻等级更敏感的现象在KADIS上持续
- **[S62]** §6.4 — “At fixed levels and type, smaller MOS gaps do not reliably predict larger losses (Table G.2).” 支持：主观质量差距不能可靠预测损失
- **[S63]** §6.4 — “The former loss exceeds the latter in all $40$ encoder–database combinations (Tables F.1 and F.2).” 支持：相邻等级损失大于极端等级损失在所有组合中成立
- **[S64]** §6.4 — “At a fixed angle, moving from adjacent levels to the extremes raises mean SRCC by $0.069$ across scenes but only $0.003$ within scenes.” 支持：跨场景时极端等级更有用，同场景内相邻等级几乎同样有用
- **[S65]** §6.4 — “With the default update, swapping partners costs $0.056$ in mean SRCC at adjacent levels and $0.012$ at the extremes.” 支持：相邻等级对伙伴交换更敏感
- **[S66]** §6.4 — “Models follow the distortion order more often across scenes at the extremes than within a scene at adjacent levels ( $84.0\%$ vs. $81.7\%$ , Fig. 5b).” 支持：模型在跨场景极端等级上更容易排对
- **[S67]** §6.4 — “Yet the within-scene pairs yield higher mean SRCC for all eight encoders at a fixed angle (Fig. 5c) and for six with the default update.” 支持：固定角度下同场景配对对所有编码器更有效
- **[S68]** §6.3 — “Keeping the original winners can change only the norm of $\mathbf{m}$ (Section 4.3).” 支持：选择后交换伙伴只改变范数
- **[S69]** §6.3 — “Mean SRCC falls for SC2 but stays unchanged for QDA-SC2, whose prototypes depend only on the two means.” 支持：选择后交换伙伴对SC2和QDA-SC2影响不同
- **[S70]** §6.3 — “Reranking the pairs lowers mean SRCC for both rules.” 支持：重新排序新配对会降低两种规则的SRCC
- **[S71]** §6.2 — “With one group, both trail the initial score.” 支持：组数过少时校准低于初始分数
- **[S72]** §6.2 — “Covariance leads with one or two groups. From four groups on, mean SRCC differs by less than $0.002$ (Table E.4).” 支持：组数少时协方差更好，组数多时两者接近
- **[S73]** §6.2 — “With just four scenes, such groups recover $90.7\%$ of the mean gain from all $25$ and outperform random grouping with all $25$ (Table E.3).” 支持：四个场景正确分组优于25场景随机分组
- **[S74]** §6.2 — “Adding a second scene lowers mean SRCC for random groups but raises it for groups that share a scene and distortion type (Fig. 4).” 支持：分组正确时增加场景提升效果
- **[S75]** §6.1 — “Keeping the scene constant helps in $38$ of $40$ settings (Table E.1b).” 支持：保持场景恒定在绝大多数设置中有效
- **[S76]** §6.1 — “The known order helps both CLIP encoders slightly (Table H.1).” 支持：已知失真顺序对CLIP编码器有轻微帮助
- **[S77]** §6.1 — “Grouping by scene also helps with three public prompt pools (Table E.2).” 支持：分组效果不依赖特定提示词集合
- **[S78]** §6.1 — “The effect persists for QDA-SC2, which uses the pairs selected by SC2 to form QDA’s two prototypes (Li et al., 2027) (Table H.2).” 支持：分组效果对QDA-SC2同样成立
- **[S79]** §6.1 — “Selecting the two endpoints by text score, known severity or similarity to the pristine image gives mean SRCCs within $0.003$ of one another.” 支持：场景恒定时三种排序线索效果几乎相同
- **[S80]** §6.1 — “Drawing the five images from different scenes instead of one removes $56.7\%$ of the mean SRCC gain over the initial score (Table 3).” 支持：混合场景去掉56.7%的平均SRCC增益
- **[S81]** §5.2 — “On LIVE Challenge and KonIQ-10k, $\mathbf{m}$ alone trails $\mathbf{t}$ in mean SRCC, yet their sum outperforms both (Table 1).” 支持：文本方向与视觉更新互补
- **[S82]** §5.2 — “This advantage holds in $34$ of $40$ settings.” 支持：相加优于各自单独使用在34/40设置中成立
- **[S83]** §5.2 — “Even with four prompt pairs, SC2 achieves higher mean SRCC than the initial score with all $16$ (Fig. B.2).” 支持：4对提示词校准后已超过16对初始分数
- **[S84]** §5.2 — “Adding quadrants improves the initial score but barely changes the mean gain from calibration: $0.073$ for full images alone and $0.075$ for five views (Table C.1c).” 支持：四象限主要提升初始分数，对校准增益影响很小
- **[S85]** §5.2 — “For ViT-L/14 (Radford et al., 2021) and EVA-02 (Fang et al., 2024), calibration more than doubles the total score range $F$ on TID2013 (Eq. (7)). Yet for both encoders, SRCC rises on SPAQ and falls on LIVE Challenge and KonIQ-10k.” 支持：分数范围增大不保证排序改善
- **[S86]** §5.3 — “It leads Q-Debias (Chen et al., 2026) in SRCC on both synthetic databases but trails it on all three authentic ones.” 支持：SC2在合成失真库领先Q-Debias但在真实失真库落后
- **[S87]** §5.3 — “Omitting either synthetic database reverses their order in mean SRCC (Appendix B).” 支持：SC2与Q-Debias的平均SRCC顺序对数据库选择敏感
- **[S88]** §5.3 — “With five test views, it leads SC2 in mean SRCC on RN50 but trails it on ViT-L/14 (Table C.1a).” 支持：QDA与SC2的相对优劣取决于编码器
- **[S89]** §5.4 — “The $20\%$ of pairs with the smallest text score gaps account for $82.5\%$ of reversals on average (Fig. 3a).” 支持：小文本分数差距的配对占反转的82.5%
- **[S90]** §5.4 — “Yet the gain in pair accuracy rises from $2.7$ to $17.8$ percentage points as more reversals correct errors and fewer introduce them.” 支持：配对准确率增益随反转中纠错比例上升而增大
- **[S91]** §5.4 — “On all unequal-MOS pairs (Fig. 3c), $\mathbf{r}$ trails $\mathbf{t}$ for five encoders. Their combination (Eq. (9)) leads for all eight on average and beats $\mathbf{m}$ in $37$ of $40$ settings.” 支持：组合方向在平均上领先所有编码器
- **[S92]** §5.4 — “On $20{,}041$ KADID-10k pairs that share a scene and distortion type but differ in MOS, every encoder corrects more errors than it introduces (Appendix D).” 支持：每个编码器纠正的错误多于引入的错误
- **[S93]** §5.4 — “Small initial gaps make rankings easier to reverse (Eq. (A.2)).” 支持：小初始差距更容易被反转
- **[S94]** §5.4 — “A near tie for the model need not be a near tie for viewers.” 支持：模型近似的平局对观众未必是平局
- **[S95]** §5.4 — “Within this $20\%$ , the reversal rate varies little across MOS gap quintiles (Fig. 3b).” 支持：在最小文本差距的20%内，反转率随MOS差距变化不大
- **[S96]** §5.4 — “Yet the gain in pair accuracy rises from $2.7$ to $17.8$ percentage points as more reversals correct errors and fewer introduce them.” 支持：配对准确率增益随纠错比例上升而增大
- **[S97]** §5.4 — “On all unequal-MOS pairs (Fig. 3c), $\mathbf{r}$ trails $\mathbf{t}$ for five encoders. Their combination (Eq. (9)) leads for all eight on average and beats $\mathbf{m}$ in $37$ of $40$ settings.” 支持：组合方向在平均上领先所有编码器
- **[S98]** §5.4 — “On $20{,}041$ KADID-10k pairs that share a scene and distortion type but differ in MOS, every encoder corrects more errors than it introduces (Appendix D).” 支持：每个编码器纠正的错误多于引入的错误
- **[S99]** §5.4 — “Small initial gaps make rankings easier to reverse (Eq. (A.2)).” 支持：小初始差距更容易被反转
- **[S100]** §5.4 — “A near tie for the model need not be a near tie for viewers.” 支持：模型近似的平局对观众未必是平局

**论文自述局限**

- SC2保证总分数范围增大，但更宽的范围不意味着更好的排序；个别组的范围可能缩小。
- 残差方向在单次数据上可能指错方向，或旋转角度过大；理论保证是期望意义上的，且依赖独立高斯噪声假设。
- 相关噪声会使残差产生偏差，即使组内质量相等也可能出现非零更新。
- 质量方向可能随内容和失真类型变化；在合成失真上校准能否迁移到真实失真照片需要检验。
- 固定场景对主要跨场景变化的属性会抹掉信号（SUN、鞋子属性实验）。
- 比较伙伴的选择会影响方向；相邻失真等级对伙伴交换更敏感。
- 从少量场景估计的协方差方向跨场景迁移性差。

**建议后续验证**

- 在更多真实失真数据库和更多编码器上验证SC2相对Q-Debias等方法的稳定性，特别是平均SRCC优势的置信区间是否包含零。
- 检验相关噪声在实际数据中的影响，并探索对协方差偏差的修正方法。
- 设计自动判断属性是否适合“固定场景分组”的准则，避免在跨场景变化的属性上误用。
- 在更多跨任务场景（如场景属性、计数）上系统评估分组策略与属性变化位置的匹配关系。
- 验证不同提示词集合和提示词数量下SC2的稳健性，以及提示词选择对校准方向的影响。
- 探索自适应旋转角度或正则化更新范数的方法，以减少部分编码器在真实失真库上的下降。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43536/fig-01.png)

*图 1：Figure 1: A single calibration enables independent scoring of new images. (a) Pooling $600$ feature differences from TID2013 ( Ponomarenko et al., 2015 ) corrects ViT-L/14’s ranking of A and B, two images of a new scene in KADID-10k ( Lin et al., 2019 ) . (b) Calibration improves mean Spearman rank correlation (SRCC) across five databases for all eight encoders. ｜ 出处：https://arxiv.org/html/2612.43536v1/fig-t1-4.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43536/fig-02.png)

*图 2：Figure 2: Text scores select the pairs. Visual feature differences can change the ranking. (a) SigLIP ( Zhai et al., 2023 ) ranks each row by $T(x)=\mathbf{t}^{\top}\mathbf{f}(x)$ . Each row shows one scene and distortion type from TID2013 ( Ponomarenko et al., 2015 ) . (b) We pool the feature differences (gray arrows) across $600$ groups. (c) The angle shows the rotation measured for SigLIP. Only the component $\mathbf{r}$ of $\mathbf{m}$ perpendicular to $\mathbf{t}$ turns the scoring direction. (d) The calibrated unit vector $\mathbf{v}$ scores each new image independently. ｜ 出处：https://arxiv.org/html/2612.43536v1/fig-b5.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43536/fig-03.png)

*图 3：Figure 5: Pairs that are easier to rank by distortion level can yield lower SRCC after calibration. (a) SigLIP favors the sharper image within each TID2013 scene but the island across scenes. (b) Agreement is the fraction of pairs in which the image at the lower distortion level scores at least as high before calibration. (c) We fix each encoder’s rotation angle. Of the two circled settings, the within-scene pairs yield higher mean SRCC for every encoder. Curves average ten runs and eight encoders, with five databases in (c). ｜ 出处：https://arxiv.org/html/2612.43536v1/fig-t1-1.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43536/fig-04.png)

*图 4：Figure D.1: Orthogonal directions can give correlated scores. Each point represents one KADID-10k pair. We plot the initial margin $\mathbf{t}^{\top}\Delta\mathbf{f}$ against the margin correction $\mathbf{r}^{\top}\Delta\mathbf{f}/(1+\beta)$ (Eq. ( 9 )). The initial order agrees with viewers to the right of the dashed line, the calibrated order above the solid line. Color denotes the absolute gap in mean opinion scores (MOS). ｜ 出处：https://arxiv.org/html/2612.43536v1/fig-all_encoders.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43536/fig-05.png)

*图 5：Figure D.2: Calibration corrects more errors than it introduces. Each point is a KADID-10k pair whose order reverses in Fig. D.1 b. Arrows point to the image with the higher MOS or model score. Calibration favors the milder distortion in both examples, but viewers prefer it only in (a). ｜ 出处：https://arxiv.org/html/2612.43536v1/fig-I03_19_04.png*

![（Uncaptioned image）](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43536/fig-06.png)

*图 6：Table F.3: Swapping the lower-ranked images across scenes after selection. In the SigLIP example from Fig. 5 a, we exchange the two images on the right and keep the original winners (boxed). Reranking makes the blurrier island beat the sharper wall (red arrow). Gaps $g=1$ and $g=4$ compare adjacent and extreme distortion levels. Bold marks the best mean SRCC ( $\uparrow$ ) per row over ten runs, eight encoders and five databases. ｜ 出处：https://arxiv.org/html/2612.43536v1/fig-t16-1.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
