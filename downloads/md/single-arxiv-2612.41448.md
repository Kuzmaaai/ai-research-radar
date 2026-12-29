# Motion World Models for Robot Control

> 单篇精读 · SINGLE

**核心主张：**用视图平铺让一个预训练视频扩散模型同时预测RGB、运动与深度，再以内部特征驱动动作专家。

- 作者：Xiang Li、Yichi Zhang、Kanchana Ranasinghe、Ryan Burgert、Michael S. Ryoo
- 机构：未注明
- 发布时间：2026-12-25
- 来源：arXiv preprint · cs.RO
- 方向：WAM
- 任务：WAM · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.41448v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

机器人策略学习长期依赖“看当前画面、猜下一步动作”的模仿学习。视觉世界模型（visual world models）试图让模型先预测未来画面或未来潜表示，再用这些预测辅助规划、策略评估或行为克隆。近年视觉-语言-动作（VLA）研究进一步把“预测未来视觉”与“指令条件行为克隆”结合，形成世界-动作模型（WAM）这条线。论文引用的背景是：这些策略底下的视觉世界模型往往受益于视频预训练，因为大规模通用视频提供了外观与时间先验。

问题在于，只预测RGB外观，模型必须从像素变化里自己“悟出”物体怎么动、场景几何是什么。近期工作开始把预测目标扩展到点轨迹、稠密像素运动、深度等，让场景变化更显式。但多模态预测通常要付出结构代价：例如RynnWorld-4D为深度和光流增加模态专用分支与分支间交叉注意力，论文称其发布配置在原始5B视频骨干上增加了约9.82B参数，并在254.4M帧上训练。对只有有限机器人数据的团队，这种“扩骨干”的路线门槛很高。

这篇论文值得读的地方在于，它把“多模态未来预测”和“参数/数据高效适配”放在同一个设计问题里：能不能不增加模态分支，只靠一个预训练视频扩散骨干，同时预测RGB、稠密像素运动和相对深度，并把这些内部特征直接交给动作头？如果成立，多模态监督的收益就不必以骨干膨胀为代价。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于WAM（world-action model）与视觉世界模型交叉的方向：用预训练视频扩散模型做“运动梦想家”（Motion Dreamer），再用一个Transformer动作专家（Action Expert）从内部特征预测动作块。论文把它定位为语言条件机器人控制框架，而不是单纯的视频生成模型。

*任务设定：输入、输出与成功标准*

| 要素 | 材料中的设定 |
| --- | --- |
| 输入 | 当前RGB观测（可多相机）、语言指令、机器人本体状态（proprioception）；视觉条件仅RGB |
| 预测目标 | 未来RGB帧、稠密像素运动、相对深度，三者以三通道图像形式进入共享视频模型 |
| 策略输出 | 长度为H的动作块；CALVIN中预测17个动作、执行12个后重规划 |
| 成功标准 | CALVIN ABC→D：1000条最多5任务的指令链上的平均完成序列长度；真实任务：打包数量、对齐误差、二臂放置成功率 |
| 训练数据 | CALVIN ABC（两阶段均只用它）；真实任务用脚本采集的演示 |

需要区分两件事：Motion Dreamer在训练时学习预测未来多模态视频，但推理时策略并不解码未来RGB、运动或深度图像，而是直接读取DiT最后一层特征。也就是说，“预测”是训练信号和特征塑造手段，“控制”是最终任务。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有路线大致分三类。第一类是RGB-only视觉世界模型：只预测外观，场景运动与几何要靠模型从像素里隐式学习。第二类是多模态预测路线：把运动、深度、点轨迹等作为额外目标，但常见做法是给每种模态加专用分支或交叉注意力，参数与训练数据开销大。第三类是“用内部特征控制”的WAM路线：推理时不解码未来视频，直接从中间特征出动作，但多数仍以RGB预测为主，或依赖额外模态输入（如RGB-D、触觉）。

**前作/既有路线及其局限**

- RGB-only世界模型（如VPP、GR-1/GR-2一类）：只预测外观，运动与几何是隐式的；论文的消融显示RGB-only在CALVIN上低于多模态MWMs。
- RynnWorld-4D式多模态分支：预测RGB、稠密运动、深度，但复制预训练Transformer组件并加十个分支间交叉注意力模块；论文称其发布配置在5B骨干上增加约9.82B参数，训练254.4M帧，且策略学习时冻结世界模型。
- DAWN/LangToMo式运动预测：用图像扩散模型预测单视图、选定未来偏移的运动图；论文视其为MWMs的早期实例，但未扩展到多模态视频序列。
- FlowWAM：联合训练RGB/光流生成器与动作专家，策略使用迭代去噪的光流潜变量；MWMs则用RGB-only条件、加相对深度监督，并从内部特征直接出动作。
- GeomVLA：联合适配预训练3D轨迹去噪器与策略，但用观测深度和相机标定做 grounding；MWMs不依赖在线深度估计。

> **缺口一句话**
>
> 多模态未来预测的收益已被看到，但现有做法要么只预测RGB、要么为每种模态扩骨干加分支；缺的是一条“不扩骨干、只用RGB条件、还能把多模态监督变成控制特征”的高效适配路径。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“多模态目标如何进入共享骨干”这个环节，而不是改动作头结构或换更大的预训练模型。具体做法是视图平铺（view tiling）：把每个相机视角与每种模态（RGB、运动、深度）排成一张固定网格里的不重叠小图，每个“相机-模态”对占一个格子。这样，一个预训练视频VAE和DiT就能把外观、运动、几何当成同一段视频的不同空间区域一起处理，不需要模态专用分支，也不需要分支间交叉注意力。

为什么改这里而不是别处？因为多模态预测的主要成本来自“为每种模态复制或扩展骨干”。如果能把模态差异转化为空间布局差异，预训练视频模型原有的时空先验就能被复用：它本来就会处理一张图里的不同区域和一段视频里的时间变化。代价是每帧要容纳更多格子，单格分辨率下降（CALVIN中每格128×128），且网格布局需按数据集固定。

> **改动逻辑**
>
> 把“模态分支”问题改写成“图像网格布局”问题：模态不再对应网络分支，而对应同一帧里的不同瓦片。于是共享骨干、共享VAE、共享LoRA成为可能，多模态监督变成对同一扩散模型的额外空间区域监督。

> **借力点、代价与适用边界**
>
> 借力点是Wan2.2-TI2V-5B的视频先验与LoRA低秩适配：只训练LoRA参数φ，基础DiT、VAE、文本编码器冻结。代价是网格格子数随相机数和模态数增长，单格分辨率受限；论文的适用边界是RGB-only视觉条件、图像形式的模态目标（运动图、深度图），以及需要固定网格布局的数据集。论文也指出视图平铺可容纳更多图像模态，但未在材料中验证。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分两个阶段。阶段1把预训练视频扩散模型适配成Motion Dreamer：输入当前RGB观测和语言指令，用视图平铺把多相机、多模态排成网格，通过LoRA在平铺视频片段上做潜空间流匹配，联合预测未来RGB、稠密像素运动和相对深度。阶段2联合训练：动作专家θ与阶段1的LoRA φ一起更新，只用演示动作分箱上的交叉熵损失；基础DiT、VAE、文本编码器保持冻结。推理时动作专家读取DiT最后一层特征，一次前向预测动作块，不解码未来图像。

*输入与输出（按阶段）*

| 阶段/组件 | 输入 | 输出 |
| --- | --- | --- |
| 阶段1 Motion Dreamer | 当前RGB条件帧（仅RGB瓦片有内容）、语言指令、平铺视频片段 | 未来帧的RGB、稠密像素运动、相对深度瓦片 |
| 阶段2 Action Expert | 语言token L、DiT最后一层特征F_t、机器人状态token S_t、学习到的动作查询Q | H个动作查询对应的256箱离散分布，解码为动作块 |
| 推理 | 当前RGB观测、指令、本体状态 | 动作块（不解码未来RGB/运动/深度） |

**操作步骤**

1. **构造多模态目标**：用RAFT估计固定时间偏移的帧间运动，编码为HSV派生的RGB图（色相表方向，饱和度和明度表每帧归一化幅值）；深度优先用记录值，否则用Video Depth Anything估计，逐帧归一化后复制到三通道。三者都变成三通道图像。
2. **视图平铺**：把每个相机-模态对放进固定网格的一个不重叠瓦片；未使用的相机槽位保持零并排除在预测损失外。条件帧只填RGB瓦片，未来帧填所有模态瓦片。CALVIN用2×3网格：静态/夹爪视角为行，RGB/运动/深度为列，每格128×128。
3. **阶段1：LoRA适配**：冻结Wan2.2-TI2V-5B的DiT、VAE和文本编码器，只训练DiT中的LoRA参数φ，在平铺片段上做潜空间流匹配，联合预测三种模态。
4. **阶段2：联合策略训练**：动作专家输入为语言token、DiT最后一层特征（经MLP映射）、机器人状态token和学习到的动作查询；对每个动作维度输出256个均匀箱上的分布，用演示动作分箱的交叉熵训练θ，同时继续更新φ。维护θ和φ的EMA。
5. **推理**：每次观测做一次DiT前向，取最后一层特征，动作专家一次前向输出动作块；执行12个动作后重规划（CALVIN默认）。

**公式**

```text
L_Plus = 1/2 (L_CE^(1) + L_CE^(2)) + λ L_cons；L_cons = 1/(2HA) Σ_{h,d,j} D_KL(p^(j)_{t,h,d} || p^(3-j)_{t,h,d})
```

**白话：**白话解释：MWMs-Plus对同一观测做两次小幅图像平移增强，分别算交叉熵；再加一项一致性损失，让两次增强下每个动作块偏移h、动作维度d的256箱预测分布互相接近（两个方向的KL取平均）。λ控制一致性项权重，H是动作块长度，A是动作维度。

> **贯穿例子：CALVIN里的一个重规划点**
>
> 假设当前是块旋转任务：策略看到静态相机和夹爪相机两路RGB、指令“rotate the block”、机器人状态。条件帧是一个2×3网格，只有两格RGB有图像，运动与深度四格为黑。Motion Dreamer（阶段1训练后）预测未来帧的六个瓦片：两路RGB、两路运动图、两路深度图。动作专家不等待这些图解码，而是直接取DiT最后一层特征，与语言token、状态token、17个动作查询拼接，一次前向输出17个动作的256箱分布，取最可能箱中心，执行前12个动作后重规划。图3展示的正是这个重规划点的预测与随后真实观测的对照。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验分三块：CALVIN ABC→D语言条件操作、三个真实机器人任务、以及Motion Dreamer的预测质量。CALVIN设置：训练场景A/B/C，测试场景D；每个种子评估1000条最多5任务的指令链，指标是失败前完成的平均序列长度；策略观察两路RGB、指令和机器人状态，预测17个动作、执行12个后重规划；两阶段都只用CALVIN ABC，不用额外数据。

*CALVIN ABC→D 控制结果（材料表1节选；Extra data × 表示无额外数据）*

| 方法 | Extra data | Avg. len. | 备注 |
| --- | --- | --- | --- |
| DAWN | × | 4.00 | 无额外数据 |
| Seer-Large | × | 4.28 | 无额外数据 |
| VLA-Adapter-Pro‡ | × | 4.40 | 本地评测官方checkpoint |
| FLOWER | × | 4.44 | 无额外数据 |
| SLIM | × | 4.56 | 无额外数据 |
| GeomVLA (RGB-D)‡ | × | 4.58 | 使用RGB-D观测 |
| MAST-VLA (RGB-D) | × | 4.65 | 使用RGB-D观测 |
| MWMs (Ours) | × | 4.63 | 仅CALVIN ABC |
| MWMs-Plus (Ours) | × | 4.74 | 仅CALVIN ABC |
| Xiaomi-Robotics-0‡ | ✓ | 4.75 | 额外数据 |
| MMaDA-VLA | ✓ | 4.78 | 额外数据 |

读数字：在“无额外数据”组里，MWMs-Plus的4.74是表中最高的，高于SLIM的4.56和两个RGB-D方法的4.58/4.65；MWMs的4.63也高于多数无额外数据基线。但表里带✓的方法（如MMaDA-VLA 4.78、Xiaomi-Robotics-0 4.75）用了额外数据或继承的机器人预训练权重，不能直接与“只用CALVIN ABC”的MWMs-Plus做同条件比较。论文的表述是“在多个基准上高于强基线，包括RGB-only世界模型”，而不是“全面超过所有方法”。

> **读数字前先看条件**
>
> 表1的‡行是作者本地评测官方checkpoint的分数，其余基线分数来自原论文；带✓的行用了额外数据（人类视频或继承的机器人预训练权重），浅灰行用了RGB-D观测。MWMs两行是×且仅用CALVIN ABC。比较时应先对齐“是否用额外数据、是否用RGB-D、分数是本地测还是原论文报告”。

*真实机器人结果（材料表6–8）*

| 任务 | 指标 | RGB世界模型 | MWMs | π0.5 |
| --- | --- | --- | --- | --- |
| 水果打包（xArm7） | 打包数/5（10回合） | 1.70±1.34；17/50；全五0/10 | 3.30±1.83；33/50；全五4/10 | 未报告 |
| 水果对齐（xArm7） | 平均误差cm；≤2cm数 | 5.19±4.40；2.80±1.62（28/50） | 4.74±3.86；3.20±1.32（32/50） | 3.87±3.70；2.90±1.79（29/50） |
| 锅放炉灶（A1X二臂） | 成功率（10次） | 0/10（0%） | 3/10（30%） | 1/10（10%） |

真实任务上，MWMs在三个任务都优于同演示训练的RGB世界模型：打包33对17、全五4/10对0/10；对齐误差4.74对5.19 cm、≤2cm数32对28；二臂任务3/10对0/10。与π0.5比则互有胜负：π0.5在对齐任务平均误差更低（3.87对4.74）且全五2/10，但MWMs在≤2cm总数上更高（32对29），二臂任务MWMs更高（3/10对1/10）。论文明确说π0.5在大规模跨本体机器人数据上预训练，而MWMs从Wan2.2-TI2V-5B适配、无额外机器人预训练。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持CALVIN主结果与“仅用CALVIN ABC”的条件；S2支持真实打包任务MWMs优于RGB世界模型；S3支持二臂任务MWMs 3/10、RGB世界模型0/10、π0.5 1/10。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **预测目标：RGB-only vs RGB+运动 vs RGB+深度 vs RGB+运动+深度** ｜ 状态：已报告
  - 设置：表2，同一动作解码器，Head+LoRA联合训练；CALVIN，3种子，20,000步
  - 结果：RGB-only 4.385（last）；RGB+深度 4.457；RGB+运动 4.505；RGB+运动+深度 4.512（last），min val. 4.528
  - 判断：三模态联合预测在两种checkpoint规则下均值最高；两模态变体介于中间
- **阶段1预测预训练与联合训练（Head only vs Head+LoRA）** ｜ 状态：已报告
  - 设置：表2行2–3、行9；Head only冻结LoRA只训动作专家，Head+LoRA联合更新
  - 结果：Vanilla Wan Head only 1.801/1.801，Head+LoRA 3.547/3.741；RGB世界模型Head only 3.060/3.465，Head+LoRA 4.353/4.385；MWMs Head only 3.517/3.513，Head+LoRA 4.528/4.512
  - 判断：未来预测预训练和动作监督下继续更新LoRA都带来提升
- **共享骨干 vs 双分支（RynnWorld-4D式）** ｜ 状态：已报告
  - 设置：表2行8；RGB+运动，双分支间双向交叉注意力，共享冻结Wan权重、各自LoRA，网格与动作解码器同RGB+运动变体
  - 结果：双分支Head only 3.283/3.416，Head+LoRA 3.742/3.784；共享骨干RGB+运动Head only 3.391/3.485，Head+LoRA 4.271/4.505
  - 判断：共享骨干在两种训练方式和两种checkpoint规则下都优于双分支
- **动作解码器：L1回归 vs 动作扩散 vs 离散分类** ｜ 状态：已报告
  - 设置：表3，同一Motion Dreamer初始化与Head+LoRA训练；扩散用10步去噪
  - 结果：L1 3.705/3.991；扩散 4.199/4.201；离散分类 4.528/4.512
  - 判断：离散分类在两种checkpoint规则下最高
- **执行步数（execution horizon）** ｜ 状态：已报告
  - 设置：图4，两个固定checkpoint，预测17动作块，改变重规划前执行步数
  - 结果：两者在12步最高；MWMs-Plus在8–17步相近，6–7步下降；MWMs (Linear)在9–17步相近
  - 判断：支持默认12步执行；更频繁重规划未带来提升
- **额外冻结DINOv3特征** ｜ 状态：已报告
  - 设置：表2行10，在完整MWMs上加冻结DINOv3-B/16特征
  - 结果：Head+LoRA 4.442/4.491，对比完整MWMs 4.528/4.512
  - 判断：跨种子无一致增益，论文认为Motion Dreamer已提供足够视觉信息
- **MWMs-Plus各组件单独消融（LoRA秩、傅里叶状态编码、噪声重采样）** ｜ 状态：材料缺失
  - 设置：论文称MWMs-Plus的额外设计研究在补充材料
  - 结果：材料未提供补充材料，无法逐项核对
  - 判断：现有材料不足以判断各组件单独贡献
- **推理延迟与显存** ｜ 状态：已报告
  - 设置：表4，RTX 5090，合成CALVIN输入，缓存文本与每步编码文本两种设置
  - 结果：缓存文本：MWMs-Plus 97.0 ms/plan、8.1 ms/action、10.85 GiB；VPP 96.4 ms/plan、10.5 ms/action、5.56 GiB。每步编码文本：MWMs-Plus 136.5 ms/plan、11.4 ms/action、21.43 GiB
  - 判断：延迟与VPP相当或更优，但显存更高

分析：消融支持三个设计选择——联合预测RGB、稠密像素运动和深度；动作监督下继续更新LoRA；离散动作分箱解码。共享骨干优于双分支这一点直接回应了论文的动机：多模态收益不必靠扩骨干获得。额外DINOv3特征没有一致增益，说明在这个设置下Motion Dreamer特征已足够。执行步数扫描显示12步是合理默认，但这是CALVIN设置下的结论，不能直接外推到其他机器人频率。

**论文自述局限（材料中明确提到的）**

- 高精度二臂操作仍是挑战：论文称“High-precision bimanual manipulation remains a challenging setting across policies”，MWMs在二臂任务成功率仅3/10。
- 与π0.5比较时，π0.5在大规模跨本体机器人数据上预训练，而MWMs从Wan2.2-TI2V-5B适配、无额外机器人预训练；论文未声称在所有单臂指标上超过π0.5（对齐任务平均误差π0.5更低）。
- MWMs-Plus的额外设计研究放在补充材料，正文未逐项给出各组件单独消融。
- 材料未明确列出其他自述局限（如网格布局固定、单格分辨率受限等属于方法描述中的代价，论文未以“局限”名义展开）。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 视图平铺让一个预训练视频扩散骨干同时预测RGB、稠密像素运动和相对深度，无需模态专用分支或分支间交叉注意力。
- 在CALVIN ABC→D、仅用CALVIN ABC训练的条件下，MWMs-Plus达到平均序列长度4.74，MWMs达到4.63，高于表中无额外数据的RGB-only与RGB-D基线。
- 消融显示三模态联合预测、动作监督下继续更新LoRA、离散动作分箱解码在CALVIN上优于对应替代方案。
- 在三个真实机器人任务上，MWMs优于同演示训练的RGB世界模型；与π0.5互有胜负。
- 联合运动与深度预测也改善RGB预测质量：DreamSim在每个去噪预算下更低，直接预测运动/深度的PSNR高于从RGB-only预测中提取。

**结论成立的条件**

- CALVIN结果限定在ABC→D、两阶段均只用CALVIN ABC、每种子1000条指令链、预测17动作执行12步的设置。
- 真实任务结果来自脚本采集的演示、特定机器人（xArm7、Galaxea A1X）和特定相机配置；MWMs与RGB世界模型从同一Wan2.2-TI2V-5B起点适配。
- 表1中带✓的基线用了额外数据或继承的机器人预训练权重，不能与MWMs的“无额外数据”条件直接比较。
- 消融结论基于3个随机种子、20,000步训练，报告均值与样本标准差；部分差异的方差不可忽略。
- 推理延迟与显存数字来自RTX 5090上的合成CALVIN输入测量。

**仍不确定或未覆盖的部分**

- MWMs-Plus各组件（LoRA秩提升、傅里叶状态编码、噪声重采样、图像增强一致性损失）的单独贡献在补充材料，现有材料无法核对。
- 视图平铺能否容纳更多图像模态（如触觉图）论文只提出可能性，材料未报告验证。
- 网格布局固定、单格分辨率随相机/模态数下降的代价，论文未给出系统性的分辨率或网格规模消融。
- 真实任务样本量小（打包10回合、对齐10固定布局、二臂10次），统计不确定性较大。
- 与π0.5等大规模机器人预训练模型的公平比较需要同数据条件，材料未提供。

> **带走一句话**
>
> MWMs的核心不是“预测更多模态”本身，而是用视图平铺把多模态预测塞进一个共享预训练视频骨干，让多模态监督以极低的结构成本变成控制特征；它的收益在CALVIN和三个真实任务上成立，但成立条件是无额外数据、固定网格、特定机器人设置。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.1 Main results 第1段 — “Using only CALVIN ABC for both training stages, the best evaluated MWMs and MWMs-Plus checkpoints reach 4.625 and 4.743, respectively.” 支持：CALVIN主结果：仅用CALVIN ABC时MWMs-Plus达到4.743，MWMs达到4.625。
- **[S2]** §4.2 Fruit packing 结果段 — “In fruit packing, MWMs pack nearly twice as many fruits as RGB world models (33 vs. 17) and pack all five in 4 of 10 episodes (Tab. 6).” 支持：真实打包任务MWMs优于RGB世界模型：33对17，全五4/10对0/10。
- **[S3]** §4.2 Bimanual pot on stove 结果段 — “In the bimanual task, MWMs achieve the highest success rate (3 of 10 trials), whereas RGB world models complete no transfers (Tab. 8).” 支持：二臂任务MWMs 3/10，RGB世界模型0/10；结合表8 π0.5为1/10。
- **[S4]** §2.2 第2段 — “Its released training configuration adds approximately 9.82B parameters to the original 5B video backbone. It trains this expanded model on 254.4M frames” 支持：RynnWorld-4D式多模态分支的参数与数据开销，作为论文动机的对照。
- **[S5]** §3.3 View tiling 第1段 — “View tiling arranges all camera views and modality images into fixed, non-overlapping tiles of one image grid.” 支持：视图平铺的定义：相机视角与模态图像排成固定不重叠瓦片。
- **[S6]** §3.5 MWMs training 第2段 — “In stage 2, joint training updates the Action Expert parameters $\theta$ together with the stage-1 LoRA $\phi$, using only a cross-entropy loss $\mathcal{L}_{\mathrm{CE}}$ on demonstrated action bins.” 支持：阶段2联合训练动作专家与LoRA，只用演示动作分箱交叉熵。
- **[S7]** §4.1.1 第3段 — “Our shared-backbone variant outperforms the dual-branch variant under both head-only training and joint adaptation across both checkpoint rules.” 支持：共享骨干优于双分支消融。
- **[S8]** §4.1.2 第2段 — “Discrete classification achieves the highest mean under both checkpoint rules in Tab. 3, outperforming L1 regression and action diffusion.” 支持：离散动作分箱解码优于L1回归与动作扩散。
- **[S9]** §4.1.1 第4段 — “Adding frozen DINOv3 features provides no consistent gain across seeds (rows 2–2), suggesting that the Motion Dreamer already supplies sufficient visual information for these tasks.” 支持：额外冻结DINOv3特征无一致增益。
- **[S10]** §4.2 Comparison with $\pi_{0.5}$ 段 — “In fruit alignment, $\pi_{0.5}$ reaches lower mean error and 2 of 10 all-five episodes, whereas MWMs—adapted from Wan2.2-TI2V-5B without extra robot pretraining—place more fruits overall within the 2 cm tolerance (32/50 vs. 29/50).” 支持：与π0.5比较互有胜负，且MWMs无额外机器人预训练。
- **[S11]** §4.3 第2段 — “Adding motion and depth targets lowers RGB DreamSim at every denoising budget on both datasets (Fig. 8).” 支持：多模态预测改善RGB预测质量。
- **[S12]** §4.1.4 第1段 — “With cached instruction embeddings, MWMs-Plus match VPP in latency per plan and achieve lower latency per executed action (8.1 ms), fitting within 10.85 GiB of GPU memory.” 支持：推理延迟与显存数据。
- **[S13]** §4.2 第3段 — “High-precision bimanual manipulation remains a challenging setting across policies.” 支持：论文自述二臂高精度操作仍是挑战。

**论文自述局限**

- 高精度二臂操作仍是挑战：论文称“High-precision bimanual manipulation remains a challenging setting across policies”，MWMs在二臂任务成功率仅3/10。
- 与π0.5比较时，π0.5在大规模跨本体机器人数据上预训练，而MWMs从Wan2.2-TI2V-5B适配、无额外机器人预训练；论文未声称在所有单臂指标上超过π0.5。
- MWMs-Plus的额外设计研究放在补充材料，正文未逐项给出各组件单独消融。
- 材料未明确列出其他自述局限；网格布局固定、单格分辨率受限等属于方法描述中的代价，论文未以“局限”名义展开。

**建议后续验证**

- 在补充材料中核对MWMs-Plus各组件（LoRA秩、傅里叶状态编码、噪声重采样、图像增强一致性损失）的单独消融，确认各自贡献。
- 在更多机器人平台、更多相机数与模态数下验证视图平铺的网格规模与单格分辨率对控制性能的影响。
- 用更大样本量的真实任务重复实验（当前打包10回合、对齐10布局、二臂10次），给出置信区间。
- 在与π0.5等大规模机器人预训练模型相同的数据条件下做公平比较。
- 验证视图平铺能否容纳触觉等额外图像模态，以及推理时不解码未来图像是否在所有任务上都足够。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41448/fig-01.png)

*图 1：Figure 1 : Conceptual comparison: MWMs predict RGB, motion, and depth with one shared backbone. (a) RGB world models predict appearance only. (b) RynnWorld-4D [ 62 ] adds modality-specific branches and cross attention between modality branches. (c) MWMs use view tiling to combine camera views and modality images in one image grid. One pretrained video DiT with LoRA jointly predicts future RGB, dense pixel motion, and relative depth with RGB-only visual conditioning, without extra modality branches or cross attention between them. ｜ 出处：https://arxiv.org/html/2612.41448v1/teaser.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41448/fig-02.png)

*图 2：Figure 2 : Overview of MWMs. Stage 1 trains the Motion Dreamer’s LoRA $\phi$ for joint RGB, dense pixel motion, and relative-depth prediction. Stage 2 jointly trains $\phi$ and the Action Expert parameters $\theta$ using a cross-entropy loss on demonstrated action bins. The Action Expert predicts action chunks from single-pass DiT features, language, and robot state. The DROID [ 23 ] panel shows recorded future RGB with motion and relative-depth targets derived from the recorded clip. Solid arrows show forward computation, and dotted arrows show gradient flow during training. Badges mark the stages in which each component is trainable, and locks mark frozen weights. ｜ 出处：https://arxiv.org/html/2612.41448v1/method_overview.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41448/fig-03.png)

*图 3：Figure 3 : Motion Dreamer predictions during block rotation on CALVIN. Left: the current RGB conditioning frame, with black motion and depth tiles. Top right: stage 1 predictions of RGB, dense pixel motion, and relative depth at five future steps. Middle right: directions recovered from the predicted motion tiles, shown on faded predicted RGB with arrow lengths normalized per tile. Bottom right: actual static and gripper RGB observations after the same numbers of executed actions. Predictions are decoded with sixteen denoising steps for visualization; the policy uses single-pass DiT features and decodes no video. More examples appear in Fig. S5 . ｜ 出处：https://arxiv.org/html/2612.41448v1/motion_dreamer_calvin.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41448/fig-04.jpg)

*图 4：Figure 5 : Real-world robots. Left: single-arm xArm7 with a static and a wrist camera, used for fruit packing and alignment. Right: bimanual Galaxea A1X with a static camera and two wrist cameras, used to move a pot onto the left stove burner. ｜ 出处：https://arxiv.org/html/2612.41448v1/figures/xarm7_realworld.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41448/fig-05.png)

*图 5：Figure 6 : Camera views and rollout snapshots. Top row (xArm7 fruit alignment): (a) static RealSense D435 view and (b) wrist RealSense D405 view during grasping, with static views of (c) a randomized initial layout and (d) the aligned final layout produced by MWMs (mean error 0.90 cm). Bottom row (Galaxea A1X pot on stove): (e) left wrist D405, (f) static ZED 2, and (g) right wrist D405 views during bimanual grasping and transfer, with (h) the final placement on the left burner produced by MWMs (error 1.72 cm). ｜ 出处：https://arxiv.org/html/2612.41448v1/realworld_camera_views.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41448/fig-06.png)

*图 6：Figure 7 : Motion Dreamer predictions during real-world rollouts. (a) xArm7 fruit alignment with a $2\times 3$ image grid (static and wrist rows; RGB, dense pixel motion, and relative depth columns). (b) Galaxea A1X pot on stove with a $3\times 3$ image grid (RGB, dense pixel motion, and relative depth rows; left-wrist, static, and right-wrist columns). Left: the current RGB conditioning frame, with black motion and depth tiles. Top right: stage 1 predictions at five future steps; brighter depth denotes closer. Middle right: directions recovered from the predicted motion tiles, shown on faded predicted RGB. Bottom right: recorded RGB views after the same numbers of executed actions. Predictions are decoded with sixteen denoising steps for visualization; the policy uses single-pass DiT features and decodes no video. More examples appear in Figs. S1 and S2 . ｜ 出处：https://arxiv.org/html/2612.41448v1/motion_dreamer_realworld_main.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
