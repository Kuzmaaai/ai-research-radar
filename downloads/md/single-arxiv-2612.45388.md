# Beyond Invariance: Learning Typed Multiview Representations

> 单篇精读 · SINGLE

**核心主张：**把多视图特征按SO(3)表示类型拆成不变与等变分量，兼顾对应与几何。

- 作者：Ashley Leung、Jerred Chen、Jacob Lin、Simon Weber、Ronald Clark
- 机构：未注明
- 发布时间：2026-12-29
- 来源：arXiv preprint · cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.45388v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

视觉基础模型（如DINO系列）在大量视觉任务上提供了强表征，但它们处理的是2D图像，而每张图像只是同一3D场景的一个视角。随着基础模型被用于视频理解、目标跟踪和世界模型，理解同一场景不同观测之间的表征关系变得重要。论文引用的Probe3D工作指出，基础模型的特征虽然编码了几何信息，但跨视角一致性有限。

近期多视图方法主要通过强制对应特征在不同视角下保持不变来提升跨视角一致性，即学习视角不变表征。论文指出，这种做法会压制依赖视角的几何信息：实验显示现有多视图方法能改善点对应，却可能让表面法向预测等几何敏感任务变差。论文的核心观察是，不同视觉属性在视角变化下服从不同的变换规律——语义和本征属性（如物体身份、反照率）天然视角不变，而相机空间法向、朝向、重力方向等几何量在3D旋转下可预测地变换。

因此这篇论文值得读的地方在于：它不满足于“让特征跨视角一致”，而是追问“特征应该按什么规律变换”，并借用SO(3)表示论把不变与等变特征显式分开。这为多视图表征学习提供了一个统一框架，同时试图回答一个实际矛盾——如何在提升跨视角对应与语义一致性的同时，不牺牲预训练模型已有的几何理解能力。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于视觉基础模型与多视图表征学习这条线，具体任务是在预训练2D基础模型（DINOv3）之上学习“类型化多视图表征”：把稠密特征分解为按3D旋转规律变换的不同分量。它不训练新的3D重建网络，而是通过轻量适配让已有特征具备明确的变换性质。

*任务设定：输入、输出与成功标准*

| 项目 | 内容 |
| --- | --- |
| 训练输入 | ScanNet++的成对RGB-D图像、相机位姿与深度；由深度反投影构造对应点，每对采样N=128个对应 |
| 训练监督 | 不变分支用稠密对应监督+预训练相似度保持；等变分支用Procrustes旋转恢复监督+真值旋转下的特征残差 |
| 推理输入 | 单张RGB图像，不需要相机位姿或深度 |
| 输出 | 稠密类型化特征：不变标量A（m0=384）、等变向量B^(1)（m1=384个3维拷贝）、等变张量B^(2)（m2=384个5维拷贝） |
| 成功标准 | 跨视角点对应误差降低、跨视角语义检索AP提升、表面法向与主曲率各向异性预测不劣于甚至优于DINOv3，且特征按SO(3)规律变换 |

论文在四个下游任务上评估：跨视角点对应（NAVI）、跨视角语义分割（NYUv2与NAVI）、表面法向估计（NAVI）、主曲率各向异性估计（ABC）。前两个任务检验不变特征A的跨视角一致性，后两个任务检验等变特征B^(1)、B^(2)是否保留并增强几何信息。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在一个关键取舍上：多视图方法为了提升跨视角一致性，通常把对应特征拉成不变，但论文的实验显示这会压制视角相关的几何信息。论文在引言中明确写道，现有多视图方法可以改善点对应，却相对原始DINO表征降低了表面法向预测等几何敏感任务的性能。另一方面，等变表征学习（如可操纵CNN、张量场网络）通过架构强制等变性，但任意3D视角变化在2D图像上并不诱导固定变换（因为投影和遮挡），直接对图像表征学等变很困难。

**前作/既有路线及其局限**

- 多视图不变性方法（3DCorrEnhance、MVFM）：通过对齐对应特征强制视角不变，提升跨视角对应，但论文指出这会压制视角依赖的几何信息，法向预测可能退化。
- 几何先验/蒸馏方法（Poincar3、DINOcular、FiT3D、SnD、DDMS、DUNE）：引入深度先验、3D高斯或3D教师来增强几何感知，但没有显式区分不变特征与旋转等变特征。
- 架构等变方法（Steerable CNNs、Tensor Field Networks、3D Steerable CNNs）：通过预设变换律在架构上强制等变，但论文指出任意3D视角变化在2D图像上不诱导固定变换，直接用于图像表征有困难。
- 其他等变表征工作（Equivariant Neural Rendering、Image to Sphere、Equivariant Contrastive Learning、Lee et al.）：或学习可3D变换的场景表征，或把特征投影到球面做SO(3)处理，或从旋转等变特征导出不变描述子，但没有在预训练视觉基础模型上按变换性质组织特征。

> **缺口一句话**
>
> 现有多视图方法把“跨视角一致”等同于“特征不变”，压制了视角依赖的几何信息；而等变方法又难以直接作用于2D图像表征——缺的是一个在预训练基础模型上显式区分不变与旋转等变特征、并按SO(3)变换律监督的统一框架。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改的环节是“特征的变换类型”，而不是换骨干、加3D重建头或堆更多多视图数据。理由来自一个观察：不同视觉属性在视角变化下服从不同变换律。如果所有特征都被迫不变，那么本应随相机旋转而旋转的量（如相机空间法向）就被抹平了。反过来，如果让特征按各自的SO(3)表示规律变换，不变特征继续服务对应与语义，等变特征承载几何，两者互不干扰。

> **改动逻辑**
>
> 把“一致性”从“所有特征不变”细化为“每个特征按自己的表示类型变换”：ℓ=0是平凡表示（不变），ℓ=1是3维向量（随R旋转），ℓ=2是5维对称无迹张量（随RQR^T变换）。这样跨视角一致性不再以牺牲几何为代价，因为几何量本来就不该不变。

借力点是预训练DINOv3：论文不从头训练，而是在冻结骨干上挂三个独立LoRA适配器和投影器，分别学习A、B^(1)、B^(2)。监督信号来自训练时的RGB-D与相机位姿——深度反投影给出对应点，相对旋转给出变换律。推理时只需单张RGB图像，不需要位姿或深度，这是该方法相对多视图联合推理方法的一个实际优势。

> **代价与适用边界**
>
> 代价：训练需要标定相机位姿和深度导出的对应，监督只覆盖共视且深度可靠的表面；等变性是学出来的而非架构保证，可能限制对未见旋转的泛化；不建模镜面高光等视角依赖外观。适用边界：静态、有可靠几何的场景；不适用于无标定数据、天空等缺几何区域、动态或非刚性场景。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法的核心是把一张RGB图像的特征分解成三种类型：不变标量A、等变向量B^(1)、等变张量B^(2)。训练时用成对RGB-D视图和已知相机位姿，分别监督A的跨视角不变性和B的旋转等变性；推理时每张图独立处理。下面按输入输出、步骤、公式和贯穿例子展开。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 训练 | 成对RGB-D图像、相机位姿、深度；N=128个对应点 | 三个分支的稠密特征图：A（384通道）、B^(1)（384×3通道）、B^(2)（384×5通道） |
| 推理 | 单张RGB图像（512×512，32×32特征图） | 同一组类型化稠密特征，无需位姿或深度 |

**操作步骤**

1. **步骤1：共享冻结骨干+三路LoRA**：用冻结的DINOv3 ViT-S/16，在注意力Q/V投影上挂三个独立LoRA（rank 16，α=32），分别对应ℓ=0,1,2。每路取第2、5、8、11层patch特征拼接成1536维，再经各自MLP投影器输出A、B^(1)、B^(2)。
2. **步骤2：不变分支A的监督**：用稠密对应监督：对每个源点，计算与目标网格所有位置的余弦相似度并做空间softmax，取期望位置与真值位置做Huber损失（L_corr）。同时用冻结DINOv3参考特征做相似度矩阵保持（L_sim），防止语义结构被破坏。总损失L_A = L_corr + (λ_sim/2)[L_sim(A_i,T_i)+L_sim(A_j,T_j)]。
3. **步骤3：等变分支B的旋转监督**：对B^(1)用Kabsch算法从所有对应向量估计相对旋转R̂；对B^(2)在SO(3)上最大化tr(C^(2)T D^(2)(R))估计旋转（512个候选旋转+6步牛顿式精化）。用L_rot = 1 - (tr(R^T R̂)-1)/2监督旋转恢复，再用真值旋转下的特征残差L_res = ||b_j - D^(ℓ)(R_ji)b_i||^2直接约束逐点等变。
4. **步骤4：几何正则与联合优化**：对B分支加四个正则：拷贝间去相关、空间方向各向同性、零均值、边缘感知平滑，均与旋转变换兼容。总损失L = λ0 L_A + λ1 L_B^(1) + λ2 L_B^(2)，三路等权联合训练12个epoch。

**公式**

```text
f_j,k^(ℓ)(p) ≈ D^(ℓ)(R_ji) f_i,k^(ℓ)(p)
```

**白话：**白话解释：同一个3D点p在视角i和j的特征，应该通过相对旋转R_ji对应的Wigner D矩阵联系起来。ℓ=0时D^(0)=1，退化为普通不变性；ℓ=1时D^(1)(R)=R，向量随相机旋转；ℓ=2时是5维张量表示。

**公式**

```text
L_rot = 1 - (tr(R_ji^T R̂_ji^(ℓ)) - 1)/2
```

**白话：**白话解释：从特征估计出的旋转R̂与真值旋转R_ji之间的角误差θ，这个损失等于1-cosθ，θ=0时损失为0。它鼓励特征本身编码正确的相对相机旋转。

> **贯穿例子：同一书架的两个视角**
>
> 取ScanNet++中一个书架场景的两张图，相机相对旋转约80°。训练时，深度反投影得到128对对应点。对不变分支A：源图书架某点的A特征与目标图所有位置算余弦相似度，softmax期望位置应落在目标图对应点附近，Huber损失拉近；同时A的成对相似度矩阵要接近冻结DINOv3的相似度矩阵，保住“书架和箱子是不同语义”的结构。对向量分支B^(1)：每个对应点有384个3维向量，用Kabsch从全部对应估计一个旋转R̂，应接近真值R_ji；并且每个向量满足b_j ≈ R_ji b_i。对张量分支B^(2)：384个5维张量，在SO(3)上搜索使tr(C^(2)T D^(2)(R))最大的旋转，并约束b_j ≈ D^(2)(R_ji)b_i。推理时只给一张RGB图，A用于跨视角找对应和语义区域，B^(1)、B^(2)与骨干特征拼接后供法向和曲率探针使用。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：在ScanNet++上训练（219个训练场景、10个验证场景），用冻结DINOv3 ViT-S/16加三个rank-16 LoRA和投影器（m0=m1=m2=384），训练12个epoch，batch size 16，学习率3e-4。下游评估全部用冻结表征：点对应和语义检索直接比较描述子，法向和曲率用独立训练的探针。对比基线为预训练DINOv3和MVFM（pose-free与DINOv3变体）。

*主结果汇总（数字均来自材料表1–表4）*

| 任务/指标 | Ours | DINOv3 | MVFM |
| --- | --- | --- | --- |
| NAVI Multiview点对应误差↓（表1） | 0.0705 | 0.0853 | 0.0716（pose-free）/0.0867（posed） |
| NAVI Wild点对应误差↓（表1） | 0.0979 | 0.1108 | 0.1244（pose-free）/0.1086（posed） |
| NYUv2前景语义AP↑（表2） | 0.604 | 0.582 | 0.524（pose-free）/0.547（DINOv3） |
| NAVI Multiview语义AP↑（表2） | 0.895 | 0.883 | 0.722（pose-free）/0.861（DINOv3） |
| NAVI法向平均角误差↓（表3） | 16.44（DINOv3+B1+B2） | 16.54 | 18.07（4-view pose-free） |
| NAVI跨视角法向一致性↓（表3） | 17.93 | 18.73 | 20.12 |
| ABC张量ℓ2误差↓（表4） | 0.318（DINOv3+B2） | 0.321 | 0.330（pose-free）/0.335（posed） |
| ABC主轴角误差↓（表4） | 26.54 | 27.12 | 27.16（pose-free）/29.06（posed） |

数字解读：不变特征A在点对应上把NAVI Multiview误差从0.0853降到0.0705、Wild从0.1108降到0.0979，且宽基线（Δθ≥30°）也一致改善；语义检索AP在四个设置上全部最高（NYUv2前景0.604对0.582，NAVI Wild 0.907对0.893）。几何侧，DINOv3加B^(1)+B^(2)把法向平均角误差从16.54°降到16.44°，跨视角一致性从18.73°降到17.93°，而MVFM反而升到18.07°和20.12°；ABC上B^(2)把张量误差从0.321降到0.318、主轴误差从27.12°降到26.54°。这些数字支持论文的主张：显式分离不变与等变特征，可以在提升跨视角一致性的同时不牺牲、甚至小幅改善几何理解。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 表1支持不变特征A在点对应上优于DINOv3与MVFM；表2支持语义检索AP提升；表3支持法向误差与跨视角一致性改善。

> **读数字前先看条件**
>
> 这些对比不是完全同条件的：我们的表征每张图独立处理，而MVFM（pose-free）可联合处理4个视图；MVFM的posed变体还额外接收由相机标定构造的Plücker射线输入。法向和曲率任务用的是冻结特征加独立训练的DPT探针，点对应和语义检索是无训练头的直接相似度匹配。因此“Ours优于MVFM”应理解为在各自协议下的结果，而不是同输入同计算量的严格对照。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **共享LoRA vs 分离LoRA** ｜ 状态：已报告
  - 设置：表5：同一冻结DINOv3，共享一个LoRA vs 三个分支各一个LoRA
  - 结果：NYUv2前景AP 0.538→0.604；法向16.43°→16.44°；ABC张量0.319→0.318
  - 判断：分离适配主要提升不变特征的语义检索质量，几何预测基本不变
- **匹配可训练参数量的LoRA对比** ｜ 状态：已报告
  - 设置：表10：共享r=48与分离3×r=16均为8,410,368参数
  - 结果：NAVI Wild对应误差0.1352→0.0979；NYUv2前景AP 0.531→0.604
  - 判断：分离适配的收益不能仅归因于参数量增加
- **不变目标消融（L_corr vs L_sim）** ｜ 状态：已报告
  - 设置：表11：相同A分支容量1,919,232参数，分别只用L_sim、只用L_corr、两者组合
  - 结果：只用L_corr：对应0.1072但AP降到0.465；组合：对应0.0979、AP 0.604
  - 判断：对应监督与预训练相似度保持互补，缺一不可
- **各特征分量对下游任务的贡献** ｜ 状态：已报告
  - 设置：表8：冻结DINOv3分别拼接A、B^(1)、B^(2)及组合
  - 结果：加A提升语义AP（0.582→0.596）；加B^(1)/B^(2)降低无位姿检索AP（0.542/0.507）；几何任务各分量均降低法向与主轴误差，全组合法向16.30°、主轴26.36°
  - 判断：不变与等变分量捕获互补信息，等变分量不应混入无位姿匹配
- **二阶特征 vs 加宽一阶特征（控制维度）** ｜ 状态：已报告
  - 设置：表9：B^(1)(1024)与B^(1)(384)+B^(2)(384)均为3072几何通道
  - 结果：跨视角法向一致性18.17°→17.93°，180°滚转误差30.99°→30.32°，单视角法向16.43°→16.44°
  - 判断：二阶特征带来的是一致性收益，不能由加宽一阶特征替代
- **四个几何正则项各自的消融** ｜ 状态：未报告
  - 设置：材料§4.3给出四个正则的定义与权重（表14），但未给出逐项去掉的消融表
  - 结果：材料未报告逐项消融结果
  - 判断：无法判断每个正则项的独立贡献
- **等变性定量评估** ｜ 状态：已报告
  - 设置：图5与表6：在ScanNet++和NAVI上比较旋转对齐前后的特征距离与余弦相似度
  - 结果：ScanNet++上B^(1)余弦0.312→0.973，B^(2)0.128→0.936；NAVI上提升较弱（B^(1)0.770→0.817，B^(2)0.448→0.568）
  - 判断：特征确实按预设旋转律变换，但跨域泛化精度下降
- **动态/非刚性场景与视角依赖外观的建模** ｜ 状态：不适用
  - 设置：论文自述局限中提及
  - 结果：未做相关实验
  - 判断：方法不覆盖这些设定

分析：消融结果勾勒出一个清晰的图景——不变分支A负责跨视角对应与语义，其收益来自对应监督与预训练相似度保持的组合，且分离LoRA在匹配参数量下仍优于共享LoRA；等变分支B^(1)、B^(2)负责几何，单独拼接时对无位姿语义检索有害（因为它们是视角依赖的），但与骨干特征组合后能降低法向和曲率误差。二阶特征的价值体现在跨视角一致性而非单视角精度，且不能由加宽一阶特征替代。等变性评估显示在训练分布内对齐效果很强，跨域到NAVI时变弱，说明等变性是学出来的、泛化有限。

**论文自述局限**

- 训练需要标定相机位姿和深度导出的对应，监督限于共视且深度可靠的表面，不适用于无标定数据或天空等缺几何区域。
- 不显式处理动态或非刚性场景。
- 等变性是学出来的而非架构保证，可能限制对未见旋转的泛化。
- 不建模视角依赖外观（如镜面高光和反射），留作未来方向。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 把多视图特征按SO(3)表示类型分为不变标量A、等变向量B^(1)、等变张量B^(2)，可以同时提升跨视角对应/语义一致性并保留几何理解。
- 不变分支A在NAVI点对应和NYUv2/NAVI语义检索上优于DINOv3与MVFM基线（表1、表2）。
- 等变分支B^(1)、B^(2)与冻结DINOv3拼接后，法向误差、跨视角法向一致性和主曲率张量/主轴误差均不劣于DINOv3，且优于MVFM（表3、表4）。
- 分离LoRA和对应+相似度组合目标对不变分支的收益在匹配参数量下依然成立（表10、表11）。
- 学到的特征在ScanNet++上按预设旋转律变换（表6），但跨域到NAVI时对齐精度下降。

**结论成立的条件**

- 训练数据需有标定相机位姿和可靠深度，且对应点位于共视表面。
- 下游评估使用冻结表征；几何任务依赖独立训练的探针，且我们的方法每图独立处理，而MVFM可联合多视图。
- 等变性是学习得到的，在训练分布内对齐强，跨域泛化较弱。
- 语义检索结论针对无位姿的余弦相似度匹配，等变分量不应混入该场景。

**仍不确定或未覆盖的部分**

- 四个几何正则项各自的独立贡献未报告逐项消融。
- 动态/非刚性场景、无标定数据、缺几何区域（如天空）未验证。
- 视角依赖外观（镜面高光、反射）未建模。
- 等变性对未见旋转的泛化边界未系统刻画；跨域到NAVI时B^(2)对齐余弦仅0.568。
- 与MVFM的对比不是同输入同计算量条件，多视图联合推理与单图推理的公平比较仍待明确。

> **带走一句话**
>
> 多视图表征不必把所有特征都压成不变：按SO(3)表示类型把不变与等变特征分开监督，就能在提升跨视角一致性的同时保住几何信息——前提是训练时有可靠的位姿与深度，且接受等变性是学出来而非保证的。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.1 表1 — “Our invariant features achieve the lowest correspondence errors across both Multiview and Wild splits” 支持：不变特征A在点对应上优于DINOv3与MVFM基线
- **[S2]** §5.2 表2 — “Our invariant features achieve the highest average precision across NYUv2 and NAVI” 支持：不变特征A在跨视角语义检索上取得最高AP
- **[S3]** §5.3 表3 — “Augmenting frozen DINOv3 with our typed features improves normal accuracy and cross-view consistency over DINOv3 and MVFM” 支持：等变特征与DINOv3拼接后法向精度和跨视角一致性均改善
- **[S4]** §5.4 表4 — “Augmenting DINOv3 with degree-two features improves tensor prediction and DPT principal-axis accuracy relative to the pretrained backbone” 支持：二阶特征B^(2)改善主曲率张量与主轴预测
- **[S5]** §6 表5 — “Separate LoRA adapters improve semantic retrieval compared with a shared adapter, supporting branch-specific adaptation” 支持：分离LoRA主要提升不变分支的语义检索
- **[S6]** 附录C.1 表10 — “Separate adaptation consistently improves correspondence and semantic retrieval, including when trainable parameter counts are exactly matched” 支持：分离LoRA的收益不能仅归因于参数量增加
- **[S7]** 附录C.2 表11 — “Correspondence supervision alone improves localisation but degrades semantic discrimination, whereas combining it with pretrained similarity preservation yields the best performance on both tasks” 支持：对应监督与相似度保持互补，缺一不可
- **[S8]** 附录B.2 表8 — “appending unrotated equivariant features reduces retrieval AP” 支持：等变分量不应混入无位姿语义匹配
- **[S9]** 附录B.2 表9 — “simply widening the degree-one representation does not reproduce the consistency improvements obtained by incorporating degree-two features” 支持：二阶特征的一致性收益不能由加宽一阶特征替代
- **[S10]** 附录B.1 表6 — “applying the ground-truth rotation raises cosine similarity from $0.312$ to $0.973$ for $B^{(1)}$ and from $0.128$ to $0.936$ for $B^{(2)}$” 支持：特征在训练分布内按预设旋转律变换
- **[S11]** §6 Limitations — “Our method requires calibrated camera poses and depth-derived correspondences during training, restricting supervision to co-visible surfaces with reliable depth” 支持：论文自述训练条件限制
- **[S12]** §6 Limitations — “equivariance is learned rather than guaranteed, potentially limiting generalisation to unseen rotations” 支持：等变性是学出来的，泛化可能受限
- **[S13]** §5 Baselines — “MVFM processes four views jointly” 支持：对比条件不同：MVFM可联合多视图，我们的方法每图独立
- **[S14]** §1 Introduction — “enforcing view-invariance alone can suppress important geometric information” 支持：论文的核心问题诊断：单纯不变性压制几何信息

**论文自述局限**

- 训练需要标定相机位姿和深度导出的对应，监督限于共视且深度可靠的表面，不适用于无标定数据或天空等缺几何区域。
- 不显式处理动态或非刚性场景。
- 等变性是学出来的而非架构保证，可能限制对未见旋转的泛化。
- 不建模视角依赖外观（如镜面高光和反射），留作未来方向。

**建议后续验证**

- 在无标定或弱标定数据上验证类型化表征是否仍能保持跨视角一致性，或设计不依赖位姿的自监督等变信号。
- 在动态/非刚性场景和镜面高光等视角依赖外观上测试，检验当前分离不变/等变特征的边界。
- 系统评估等变性对训练分布外旋转角度的泛化，例如在NAVI等跨域数据上报告分角度区间的对齐误差。
- 补充四个几何正则项的逐项消融，确认各自贡献与是否可简化。
- 在相同输入与计算预算下与多视图联合推理方法做公平对比，明确单图推理与多视图推理的取舍。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45388/fig-01.png)

*图 1：Figure 3 : Overview of our multiview training setup. Given two RGB-D views with known camera poses, we extract dense features using a shared frozen DINOv3 backbone with three separate LoRA adapters and MLP projectors, producing invariant scalar features ( $A$ ) and equivariant vector ( $B^{(1)}$ ) and tensor ( $B^{(2)}$ ) features, visualised using PCA. Depth and camera poses provide 3D correspondences and relative rotations to supervise invariance for $A$ and the prescribed $\mathrm{SO}(3)$ transformation laws for $B^{(1)}$ and $B^{(2)}$ . At inference time, each view is processed independently from a single RGB image; we do not require camera pose or depth. ｜ 出处：https://arxiv.org/html/2612.45388v1/overview_2.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45388/fig-02.png)

*图 2：Figure 4 : Qualitative camera-space surface normals on NAVI. Predictions on held-out Multiview ( top ) and Wild ( bottom ) objects, with zoomed-in insets. Top (red box): On the fire engine, DINOv3 [ 28 ] and MVFM [ 25 ] blur the cab roof step and recessed deck, whereas ours (LoRA DINOv3 $+B^{(1)}+B^{(2)}$ ) preserves their distinct orientations and sharp boundary. Bottom (orange box): On the tractor’s exhaust stack, ours better captures the cylindrical normal variation, which DINOv3 and MVFM fail to recover accurately. ｜ 出处：https://arxiv.org/html/2612.45388v1/figs/exp/normals/fire_mv_rgb.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45388/fig-03.png)

*图 3：Figure 5 : Evaluation of $\mathrm{SO}(3)$ equivariance on held-out ScanNet++ scenes. We measure mean per-copy $\ell_{2}$ distance on our features $\hat{B}_{1}\equiv\bar{B}^{(1)}$ and $\hat{B}_{2}\equiv\bar{B}^{(2)}$ . Unrotated feature distances grow significantly with relative camera rotation $\theta$ , whereas Wigner-aligned errors remain low and nearly flat up to $180^{\circ}$ (shaded bands denote interquartile range). ｜ 出处：https://arxiv.org/html/2612.45388v1/figs/exp/equivariance/val_equiv_angle.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45388/fig-04.png)

*图 4：Figure 6 : PCA visualisation of learned typed features across a wide camera rotation. We visualise features from two views of a held-out ScanNet++ validation scene separated by a $79.9^{\circ}$ camera rotation, using a shared PCA basis for each feature type. The invariant scalar branch $A$ consistently represents 3D scene structures across viewpoints, assigning similar green colours to the shelving unit and stacked boxes despite their shift towards the right edge of View 2. In contrast, the vector $B^{(1)}$ and tensor $B^{(2)}$ features vary with camera orientation. After transforming the View 2 features into the coordinate frame of View 1 using $D^{(1)}(R_{12})$ and $D^{(2)}(R_{12})$ , respectively, their colours become more consistent across views. For example, the wall behind the shelving unit becomes coral-coloured in $B^{(1)}$ and yellow in $B^{(2)}$ , matching its appearance in the corresponding View 1 feature maps. ｜ 出处：https://arxiv.org/html/2612.45388v1/figs/exp/pca/3e928_r1_rgb.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45388/fig-05.png)

*图 5：Figure 7 : Qualitative cross-view semantic segmentation. Given a single query click ( $\star$ ) in View 1, we compare its feature with features in View 2 and visualise the resulting dense cosine similarity heatmaps on NYUv2 ( top , query: bed ) and NAVI Wild ( bottom , query: tractor ). DINOv3 spills similarity onto surrounding bedroom walls, while pose-free MVFM exhibits background clutter under illumination and surface changes. Our invariant branch $A$ isolates the queried object cleanly across wide viewpoint and background shifts. ｜ 出处：https://arxiv.org/html/2612.45388v1/figs/exp/semantics/nyu_bed_query.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45388/fig-06.png)

*图 6：Figure 8 : Qualitative principal curvature prediction on ABC. Top: shaded CAD input and scalar curvature anisotropy $\alpha\in[0,1]$ (dark = flat/umbilic, bright = anisotropic). Bottom: ground-truth $\ell=2$ tensor colour map (left) and 3D principal curvature streamlines (orange $d_{1}$ , cyan $d_{2}$ ) on held-out CAD model. DINOv3 bleeds false anisotropy onto the umbilic top cap and MVFM washes out the upper cavity rim with twisted streamlines, whereas our representation (LoRA DINOv3 $+B^{(2)}$ ) keeps flat/umbilic surfaces dark and traces clean orthogonal streamlines along the cylindrical cavity. ｜ 出处：https://arxiv.org/html/2612.45388v1/figs/exp/curvature/abc2549_alpha_input.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
