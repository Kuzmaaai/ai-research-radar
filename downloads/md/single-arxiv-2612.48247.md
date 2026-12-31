# CodeDrive: An Agentic Code World Model for Autonomous Driving

> 单篇精读 · SINGLE

**核心主张：**CodeDrive用可执行3D场景代码解耦世界表示与像素渲染，实现可编辑驾驶世界模型。

- 作者：Zengmao Wang、Wei Gao、Shuhan Sheng、Kaicheng Zhang、Run Wang、Qian Zhang、Guoli Wang
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.CV
- 方向：WAM
- 任务：WAM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48247v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

自动驾驶仿真需要在真实驾驶记录中改变相机视角或场景布局，并生成与这些干预一致的逼真视频。现有生成式世界模型往往缺少可直接编辑的3D世界状态，视角变化时难以保持空间关系；传统3D仿真器支持精确编辑，但构建逼真道路场景成本高昂。CodeDrive试图在两者之间找到一条路：用可执行场景代码描述物体位置、形状和运动，用生成模型合成外观。

这篇论文值得读的地方在于，它把“重建”和“渲染”拆成两个可分别优化的环节。重建阶段不需要恢复照片级细节，只需得到紧凑的3D场景代码；渲染阶段再学习从结构到真实外观的映射。这样既保留了3D编辑的精确性，又避免了传统3D仿真器的高昂建模成本，同时绕开了生成式世界模型缺乏持久3D状态的短板。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

CodeDrive属于驾驶世界模型与可控视频生成这条研究线，关键词包括world model、multimodal large language model和code representation。它的任务设定是：给定一段真实驾驶记录（视频、相机标定与位姿、HD地图、道路使用者轨迹），恢复一个可反复编辑的3D世界状态，并针对每次编辑生成对应的逼真驾驶视频。

*任务输入、输出与成功标准*

| 项目 | 内容 |
| --- | --- |
| 输入 | 真实驾驶视频 $V_{\mathrm{real}}$、相机标定与位姿、HD地图、道路使用者轨迹（合称 $\mathrm{Log}$） |
| 中间输出 | 可执行3D场景代码 $\mathcal{S}_{\mathrm{final}}$ 与相机参数 $\mathrm{Camera}$ 构成世界状态 $\mathcal{W}$ |
| 最终输出 | 沿原轨迹回放或经编辑后的逼真驾驶视频 $V_{\mathrm{generated}}$ |
| 成功标准 | 重建场景的投影一致性（mBoxIoU等）更高、token消耗更低；生成视频的FVD-16、FID、轨迹误差更低；反事实视角与自车轨迹控制误差更低 |

任务的核心难点在于：地图和道路使用者轨迹通常不包含路边建筑和植被，而视角变化、尺度变化、部分遮挡和类内视觉相似性使得跨帧实例匹配困难。CodeDrive因此让多模态大模型识别每帧中各类物体共同覆盖的区域，用多视角观测约束共享的3D参数，再由几何求解器根据投影误差选择需要进一步检查的视角。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在两个极端。生成式视频世界模型视觉质量高，但条件通常是投影到单帧的稀疏线索（HD地图、3D框、文本），缺少持久、显式的3D状态来编码实体身份和遮挡关系；要改一辆车的颜色、移除一棵树或换视角，往往得在修改条件下从头重合成，长期几何一致性和可复现的反事实控制难以保证。另一极端是NeRF或3DGS等显式3D重建方法，能从多视角一致渲染，但几何与外观耦合在连续隐场或稠密点云中，难以隔离语义物体做插入、删除或替换，也难以泛化到大幅反事实编辑暴露的未见区域。

**前作/既有路线及其局限**

- 生成式视频世界模型（GAIA-1、DriveDreamer、Vista等）：视觉质量、生成速度和控制有进展，但条件稀疏、缺少持久显式3D状态，反事实编辑需重新合成，几何一致性难保证。
- 显式3D重建（NeRF、3DGS、Street Gaussians）：多视角一致，但几何与外观耦合，难以按语义物体编辑，也难以泛化到大幅编辑暴露的未见区域。
- 代理几何条件世界模型（WorldRender）：关注仿真，对从真实驾驶视频重建场景处理有限。
- 代码世界模型（Code World Model、CoDeR、FastCWM、World2Code等）：用可执行程序维护世界状态，但CodeDrive强调用真实观测与3D投影之间的几何残差构建轻量反馈回路，避免重建阶段反复调用视频生成模型。
- 传统3D仿真器：编辑精确，但构建逼真道路场景成本高。

> **缺口一句话**
>
> 现有方法要么缺少可直接编辑的持久3D状态，要么把几何与外观耦合得难以按语义物体编辑；CodeDrive要补的正是“可编辑3D结构 + 逼真外观”之间的那道缝。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

CodeDrive的关键观察是：可编辑的驾驶世界模型不必从照片级3D重建开始。紧凑的3D场景代码可以显式描述有哪些物体、在哪里、怎么运动；生成模型则从真实视频中学习纹理、光照等视角相关的外观细节。这样，重建阶段只需追求结构正确，不必恢复照片级细节，从而降低了重建难度和成本。

> **改动逻辑**
>
> 为什么改“表示与渲染的解耦”而不是别的环节？因为瓶颈不在生成质量本身，而在缺少一个可编辑、可复现、几何一致的3D状态。把世界表示从像素渲染中拆出来，重建就可以用轻量几何求解器反复优化，渲染则专注学习外观映射；编辑时只改场景代码，渲染器无需重训练。

> **借力点、代价与适用边界**
>
> 借力点：多模态大模型提供语义观测（物体类别、可见区域），几何求解器利用跨视角投影残差做离散搜索与连续优化，避免让模型直接预测3D参数；视频生成模型（MiniMax-H3 + LoRA）学习从代理视频到真实外观的映射。代价：依赖轻量参数化资产库，外观细节由生成模型补足而非重建；局部地面假设为平面，复杂坡度可能引入系统误差；碰撞检查只覆盖几何近似和标注轨迹。适用边界：适用于有相机标定、HD地图和道路使用者轨迹的驾驶记录；对建筑和树木等无3D标注的静态物体，依赖2D框覆盖的类级一致性，无法唯一确定3D布局。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

CodeDrive分两个阶段。第一阶段是几何引导的场景编码智能体：从真实驾驶视频和标注中恢复场景代码，指定出现哪些物体以及如何运动。第二阶段执行代码生成带显式几何和简化外观的代理视频，再由生成式世界渲染器补充纹理、光照等外观细节。下面按输入到输出拆解。

*方法输入与输出*

| 符号 | 含义 |
| --- | --- |
| $V_{\mathrm{real}}$ | 真实驾驶视频 |
| $\mathrm{Log}$ | 相机标定与位姿、HD地图、道路使用者轨迹 |
| $\mathcal{S}_{\mathrm{final}}$ | 优化后的可执行场景代码 |
| $\mathrm{Camera}$ | 相机内参与逐帧位姿 |
| $\mathcal{W}=(\mathcal{S}_{\mathrm{final}},\mathrm{Camera})$ | 世界状态 |
| $V_{\mathrm{proxy}}=\operatorname{Render}(\mathcal{W})$ | 代理视频（Blender渲染） |
| $V_{\mathrm{generated}}=\operatorname{WorldRenderer}(V_{\mathrm{proxy}},I_{\mathrm{first}},c_{\mathrm{text}})$ | 最终生成视频 |

**从驾驶记录到可编辑视频的操作步骤**

1. **场景初始化**：用轻量参数化资产库（车辆、行人、建筑、植被、道路、路边设施）做资产选择与实例参数估计。有几何标注的元素（路面、车道线、车辆轨迹）直接从驾驶日志获取；无3D标注的静态物体由MLLM联合检查关键帧，估计类别、近似位置、尺寸和外观，并用VGGT-Omega的相对深度结合相机位移转成度量深度，几何求解器反投影2D观测生成候选实例，得到初始场景代码 $\mathcal{S}_{\mathrm{init}}$。
2. **几何反馈优化**：固定相机、道路结构和标注的动态轨迹，只调整静态实例的位置、尺寸或组成。求解器在当前状态的物理可行邻域内搜索，最大化跨视角一致性 $\mathrm{IoU}_{\mathrm{multi}}$。按类比较投影框并集与观测框并集，避免跨帧实例匹配。离散更新按投影面积降序逐个实例采样平移、缩放及组合；随后用投影残差选择需要进一步检查的视角，让智能体从真实图像收集额外2D观测；合并观测后做补洞和连续优化。
3. **生成式世界渲染**：沿记录相机轨迹回放场景代码，逐帧渲染代理视频 $V_{\mathrm{proxy}}$，与真实视频 $V_{\mathrm{real}}$ 逐帧配对。用流匹配目标微调预训练视频生成模型（MiniMax-H3 + LoRA），输入整个代理视频、首帧真实图像和文本描述，学习从结构到真实外观的映射。
4. **反事实编辑与生成**：给定干预 $u$，只修改世界状态中指定的物体属性、运动轨迹或相机位姿，其余参数固定，重新渲染得到 $V'_{\mathrm{proxy}}$，再送入同一个世界渲染器生成反事实视频。所有编辑复用同一渲染器，无需重训练。

**公式**

```text
$\mathrm{IoU}_{\mathrm{multi}}(\mathcal{S},\mathcal{O}^{(k)})=\frac{\sum_{t}|M_{\mathrm{observed}}^{t}\cap M_{\mathrm{projected}}^{t}(\mathcal{S})|}{\sum_{t}|M_{\mathrm{observed}}^{t}\cup M_{\mathrm{projected}}^{t}(\mathcal{S})|}$
```

**白话：**白话解释：对每一帧，把某一类所有实例的3D框投影到图像取并集 $M_{\mathrm{projected}}^{t}$，与观测到的2D框并集 $M_{\mathrm{observed}}^{t}$ 比较；分子是逐帧交集面积之和，分母是逐帧并集面积之和。先按帧累加面积再取比值，可见面积大的视角权重更大；每个像素只计一次，重复覆盖已覆盖区域没有增益。

**公式**

```text
$\mathcal{L}_{\mathrm{refine}}=1-\frac{A_{\mathrm{intersection}}}{A_{\mathrm{intersection}}+\alpha A_{\mathrm{excess}}+\beta A_{\mathrm{missing}}}+\lambda\mathcal{L}_{\mathrm{offset}}$
```

**白话：**白话解释：连续优化阶段的软IoU损失。$A_{\mathrm{intersection}}$ 是投影落在观测区域内的软面积，$A_{\mathrm{excess}}$ 是投影超出观测区域的面积，$A_{\mathrm{missing}}$ 是观测区域未被投影覆盖的面积；$\alpha$、$\beta$ 控制超出和缺失的惩罚权重（建筑用 $(0.8,1.2)$，树用 $(1,1)$），$\mathcal{L}_{\mathrm{offset}}$ 惩罚参数相对离散解的归一化变化，$\lambda$ 控制其强度。软目标提供梯度，但只有通过物理检查且不降低硬投影分数的更新才写回场景代码。

> **贯穿例子：nuScenes clip scene_027 第12帧的布局修正**
>
> 初始拟合把几棵大树放在路口左侧，但录像中并不存在。直接编辑和几何优化都减少了这些遮挡。直接编辑在左侧建筑与图像边界之间留下明显空隙；几何优化进一步调整建筑的投影范围，使左侧立面和远处屋顶线的覆盖更接近真实视角。在16帧协议下，初始拟合、两轮直接编辑和CodeDrive的clip级mBoxIoU分别为54.92%、59.39%和69.16%。这个例子说明：求解器复用同一组2D观测反复调整位置和尺寸，而不要求模型每一步都预测新的3D参数。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：结构消融和标准视频生成基准只在nuScenes训练集的配对代理/真实视频上微调CodeDrive，在nuScenes验证集评估。冻结MiniMax-H3视频骨干，用SolarRenderer的控制权重初始化LoRA，只更新rank-384的LoRA参数；AdamW，学习率 $2\times10^{-5}$，BF16混合精度。主实验用124帧连续片段、$832\times480$ 分辨率、12 Hz，推理30步采样；结构条件消融训练1,000步，主实验联合微调4,000步。重建评估用nuScenes和Waymo验证集各48个片段，每片段均匀采样16帧，共768帧/数据集；Grounding DINO独立检测建筑和树木作为评估参考框。视频生成评估用150个nuScenes验证场景，指标包括FID、FVD-16、Vehicle FID、ATE、ARE、RPE-t、RPE-r。

*nuScenes验证集视频生成对比（数字来自材料表5）*

| 方法 | 帧数 | FID↓ | FVD↓ | Vehicle FID↓ | ATE↓ | ARE↓ | RPE-t↓ | RPE-r↓ | 训练数据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| HorizonDrive | 72 | 13.953 | 96.033 | 24.591 | 0.168 | 0.564 | 0.208 | 0.421 | nuScenes + private data |
| H3 + HD Map + Box | 72 | 17.500 | 149.751 | 44.251 | 0.611 | 2.312 | 0.707 | 1.866 | — |
| H3 + Blender Proxy | 72 | 15.786 | 137.940 | 38.220 | 0.535 | 2.252 | 0.623 | 1.836 | — |
| CodeDrive (Ours) | 72 | 11.004 | 69.538 | 22.930 | 0.122 | 0.309 | 0.158 | 0.261 | nuScenes |
| HorizonDrive | 120 | 14.672 | 98.818 | 24.135 | 0.333 | 0.781 | 0.296 | 0.406 | nuScenes + private data |
| MagicDrive-V2 | 120 | 30.187 | 197.093 | 48.866 | 0.868 | 0.919 | 0.860 | 0.644 | nuScenes |
| H3 + HD Map + Box | 120 | 15.741 | 137.603 | 48.655 | 1.296 | 3.265 | 1.069 | 1.882 | — |
| H3 + Blender Proxy | 120 | 14.530 | 129.817 | 40.216 | 1.480 | 3.186 | 1.049 | 1.803 | — |
| CodeDrive (Ours) | 120 | 10.280 | 58.842 | 22.769 | 0.224 | 0.392 | 0.218 | 0.254 | nuScenes |

> **读数字前先看条件**
>
> 表5中不同方法的评估起始帧不同：HorizonDrive跳过11个条件帧、从第11帧开始评估，CodeDrive、MagicDrive-V2和两个H3变体从第1帧开始，因此同组视频评估时长相同但起始时间有10帧偏移。长片段中，姿态和车辆在五种方法共享的第12–119帧上评估。CodeDrive只在nuScenes上微调，而HorizonDrive用了nuScenes加私有数据；H3两个变体没有驾驶特定微调。此外，H3 + Blender Proxy的代理由场景代码渲染，与CodeDrive共享结构条件，比较的是渲染器是否经过训练。

数字解读：在72帧和120帧两个时长匹配的窗口中，CodeDrive的FVD-16和姿态误差都低于HorizonDrive。长片段共享时间戳上，CodeDrive的ATE为0.224 m，HorizonDrive为0.333 m，MagicDrive-V2为0.868 m。两个窗口中，零样本H3用场景代码渲染的Blender代理时，FID、FVD-16和Vehicle FID都低于用HD地图加3D框；而CodeDrive相对H3 + Blender Proxy的FVD-16和轨迹误差更低，说明训练过的渲染器更紧密地跟随代理视频中的相机运动。

> **证据：**[证据 S1] [证据 S2] S1支持“CodeDrive在两个时长窗口中取得最低FVD-16”的结论；S2支持“长片段共享时间戳上CodeDrive的ATE低于HorizonDrive和MagicDrive-V2”的结论。

反事实控制结果：在150个nuScenes验证场景上，前5秒相机逐渐升高5 m、后移14 m、俯仰变为 $-15^{\circ}$，之后以固定相对位姿跟随自车。CodeDrive的ATE为0.290 m、ARE为0.545°、RPE-t为0.241 m、RPE-r为0.310°；HorizonDrive分别为2.913、3.976、2.111、1.630；MagicDrive-V2分别为3.425、5.435、2.580、2.453。在满足尺度校准标准的78个场景上，目标升高5 m时CodeDrive的平均绝对误差为0.556 m，两个基线都超过5 m。自车变道实验中，CodeDrive相对HorizonDrive将ATE和ARE分别降低47.7%和68.6%。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **结构条件：HD Map vs RGB proxy** ｜ 状态：已报告
  - 设置：150个nuScenes验证场景，各训练1,000步，相同12 Hz短片段协议
  - 结果：RGB proxy将FVD-16从104.037降到90.259（降低13.2%），ATE从0.190 m降到0.168 m
  - 判断：用RGB代理替代HD地图作为结构条件，能提供深度和相对相机运动线索，改善视频质量和相机运动一致性
- **代理渲染风格：RGB proxy / Color-coded depth / Untextured mesh** ｜ 状态：已报告
  - 设置：同一模型、首帧和时间窗口，比较三种渲染风格
  - 结果：Color-coded depth的平移误差最低（ATE 0.156 m），Untextured mesh的旋转误差最低（ARE 0.372°），RGB proxy的FID、FVD-16和Vehicle FID最低
  - 判断：颜色线索可能帮助区分轮廓相似的相邻物体；RGB代理在全帧和车辆外观上有一致优势，因此被选用
- **代理布局质量对生成视频的影响** ｜ 状态：已报告
  - 设置：固定世界渲染器、首帧、文本和随机种子，比较完整重建、初始拟合、强扰动、移除建筑和树木四种布局
  - 结果：相对完整重建，强扰动和移除建筑树木使生成视频mBoxIoU分别降低2.16和4.51个百分点；完整重建的生成视频mBoxIoU为62.88%，初始拟合为62.00%
  - 判断：保留路边物体有助于复现原始录像中的空间布局；布局优化对生成视频的空间一致性有正向作用
- **重建方法：直接编辑 vs 几何优化** ｜ 状态：已报告
  - 设置：nuScenes和Waymo各48个片段，相同初始布局、相同模型和两轮真实图像（每轮12帧）
  - 结果：CodeDrive比两轮直接编辑的mBoxIoU分别高7.43和8.54个百分点，token用量减少超过45%；直接编辑第二轮增益从3.30降到1.36（nuScenes）、从2.28降到1.07（Waymo）
  - 判断：几何求解器复用2D观测反复调整，比让模型直接预测3D参数更准确、更省token；直接编辑存在收益递减
- **不同多模态模型的分阶段重建** ｜ 状态：已报告
  - 设置：Qwen3.5-9B、DeepSeek、Codex在相同48个nuScenes片段上，固定相机、深度、地图和求解器
  - 结果：三个模型相对各自初始拟合的mBoxIoU增益都超过12个百分点；Qwen3.5-9B的补洞贡献最大，DeepSeek和Codex的独立观测与离散优化贡献最大
  - 判断：同一求解器能利用不同模型的额外观测修正布局，方法对MLLM选择有一定鲁棒性
- **连续优化策略（表8）** ｜ 状态：已报告
  - 设置：从补洞后的固定布局出发，相同DeepSeek观测，比较无优化、额外离散搜索、对称损失连续优化、表面深度、建筑朝向、加权建筑损失
  - 结果：加权建筑损失的连续优化相对无优化将mBoxIoU提高0.84个百分点（nuScenes）和0.80个百分点（Waymo）
  - 判断：连续优化在离散搜索之后仍有小幅但一致的增益；加权建筑损失略优于对称损失
- **主动视角选择（active review）的独立贡献** ｜ 状态：未报告
  - 设置：材料附录A.2说明直接编辑对比使用相同记录帧，无法隔离主动帧选择的贡献
  - 结果：材料未提供单独隔离主动视角选择的消融实验
  - 判断：主动视角选择与几何优化在完整流程中共同作用，但其独立贡献未被单独量化
- **物体级编辑的时间一致性** ｜ 状态：未报告
  - 设置：论文结论提到未来工作将评估物体级编辑的时间一致性
  - 结果：材料未报告该评估
  - 判断：物体级编辑的时序一致性尚未验证

分析：消融结果支持三个判断。第一，结构条件的质量直接影响生成视频：RGB代理优于HD地图，且布局越准确，生成视频的空间一致性越好。第二，重建环节的分工是有效的：让MLLM提供2D语义观测、几何求解器负责3D参数估计，比让MLLM直接编辑3D布局更准确且更省token，直接编辑存在明显的收益递减。第三，连续优化在离散搜索和补洞之后仍有小幅增益，但不同MLLM的增益来源不同，说明求解器能适配不同质量的观测。需要区分的是：主动视角选择的独立贡献没有被单独隔离（材料明确说明直接编辑对比无法隔离该因素），物体级编辑的时间一致性也未评估。

**论文自述局限**

- 2D框覆盖只能捕捉建筑和树木在驾驶视角中的位置与范围，不能唯一确定3D布局；例如单个大建筑和一排房屋可能产生相似的投影框并集。
- 类级分数无法捕捉立面风格、树种或车辆颜色的保真度。
- 参考检测器在夜间或逆光场景的漏检会影响分数。
- 局部平坦地面假设可能在复杂坡度上引入系统误差。
- 碰撞检查只覆盖本文使用的几何近似和标注轨迹。
- 未来工作将评估物体级编辑的时间一致性，并扩展局部地面模型到复杂坡度。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 将3D世界表示与像素渲染解耦，用可执行场景代码描述物体位置、形状和运动，用生成模型合成外观，可以简化3D重建并提供更强的空间布局和相对运动约束。
- 多视角投影残差引导MLLM收集额外2D观测，几何求解器在物理约束下做离散搜索和连续优化，比MLLM直接编辑3D布局更准确且token用量更少。
- 在nuScenes和Waymo上，CodeDrive的重建mBoxIoU高于两轮直接编辑，token用量减少超过45%。
- 在nuScenes上，CodeDrive在6秒和10秒评估中取得所评估方法中最低的FVD-16；用3D代理替代HD地图作为结构条件降低FVD-16 13.2%。
- 通过显式编辑场景代码，可以控制生成视频的视角和自车轨迹；在反事实视角和自车变道控制中，CodeDrive的轨迹误差低于HorizonDrive和MagicDrive-V2。

**结论成立的条件**

- 需要真实驾驶记录附带相机标定与位姿、HD地图和道路使用者轨迹；建筑和树木等静态物体没有3D标注，依赖2D框覆盖的类级一致性。
- 视频生成结果基于nuScenes验证集，CodeDrive只在nuScenes（或nuScenes+nuPlan用于反事实实验）上微调；与HorizonDrive的对比中，后者使用了私有数据。
- 评估协议有特定条件：12 Hz、跳过第0帧、评估第1–72帧；长片段中不同方法评估起始帧有10帧偏移，共享时间戳为第12–119帧。
- 反事实视角的尺度校准只在满足条件的78个场景上计算升高和后移误差；自车变道实验只选48个满足道路边界和碰撞约束的片段。
- 局部地面假设为平面，碰撞检查只覆盖几何近似和标注轨迹。

**仍不确定或未覆盖的部分**

- 主动视角选择（active review）的独立贡献没有被单独隔离，材料明确说明直接编辑对比无法隔离该因素。
- 物体级编辑（如改变车辆颜色、移除树木）的时间一致性尚未评估，论文将其列为未来工作。
- 类级2D框覆盖无法唯一确定3D布局，也无法评估立面风格、树种、车辆颜色等细粒度保真度。
- 夜间或逆光场景中参考检测器漏检对评估分数的影响未被量化。
- 复杂坡度上的局部地面假设误差未被实验覆盖。
- 材料未报告CodeDrive在nuScenes和nuPlan之外数据集上的视频生成泛化结果。

> **带走一句话**
>
> CodeDrive的启示是：可编辑世界模型不必先做照片级重建，把“结构”交给可执行代码、把“外观”交给生成模型，再用几何残差做轻量反馈，就能在重建精度、token成本和反事实控制之间取得更好的平衡——前提是接受类级2D覆盖的模糊性和局部平面假设的边界。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.4 表5 — “CodeDrive achieves lower FVD-16 and pose errors than HorizonDrive in both duration-matched comparisons.” 支持：CodeDrive在两个时长匹配的评估窗口中FVD-16和姿态误差都低于HorizonDrive。
- **[S2]** §4.4 表5 后段落 — “At the shared timestamps for long clips, CodeDrive achieves an ATE of 0.224 m, compared with 0.333 m for HorizonDrive and 0.868 m for MagicDrive-V2.” 支持：长片段共享时间戳上CodeDrive的ATE低于HorizonDrive和MagicDrive-V2。
- **[S3]** §4.2 表1 上方段落 — “replacing HD maps with RGB proxies reduces FVD-16 by 13.2% and ATE from 0.190 m to 0.168 m.” 支持：用RGB代理替代HD地图作为结构条件降低FVD-16 13.2%，并降低ATE。
- **[S4]** §4.3.1 表3 后段落 — “CodeDrive outperforms two rounds of direct editing by 7.43 and 8.54 percentage points, respectively, while using over 45% fewer tokens on each dataset.” 支持：CodeDrive在nuScenes和Waymo上重建mBoxIoU高于两轮直接编辑，且token用量减少超过45%。
- **[S5]** §4.5 表7 后段落 — “CodeDrive reduces ATE and ARE by 47.7% and 68.6%, respectively, relative to HorizonDrive.” 支持：自车变道控制中CodeDrive相对HorizonDrive的ATE和ARE降幅。
- **[S6]** §4.6 Discussion and Limitations — “Coverage by 2D boxes captures the positions and extent of buildings and trees in driving views but cannot uniquely determine the 3D layout.” 支持：论文自述局限：2D框覆盖不能唯一确定3D布局。
- **[S7]** §4.6 Discussion and Limitations — “The locally flat ground assumption may introduce systematic errors on complex slopes, and collision checks cover only the geometric approximations and annotated trajectories used here.” 支持：论文自述局限：局部平面假设和碰撞检查的覆盖范围。
- **[S8]** §4.2 表2 后段落 — “Relative to the full reconstruction, strong perturbations and removing buildings and trees reduce generated mBoxIoU by 2.16 and 4.51 percentage points, respectively.” 支持：代理布局质量对生成视频空间一致性的影响。
- **[S9]** §4.3.2 表4 后段落 — “all three models gain more than 12 mBoxIoU points over their initial fits.” 支持：不同MLLM下求解器都能带来超过12个百分点的mBoxIoU增益。
- **[S10]** §4.5 表6 后段落 — “For a target elevation increase of 5 m, CodeDrive achieves a mean absolute error of 0.556 m on the 78 scenes that meet the scale calibration criteria.” 支持：反事实视角控制中CodeDrive对目标升高5 m的平均绝对误差。
- **[S11]** §5 Conclusion — “Future work will evaluate the temporal consistency of object-level edits and extend the local ground model to complex slopes.” 支持：论文将物体级编辑时间一致性和复杂坡度地面模型列为未来工作。
- **[S12]** §4.4 表5 后段落 — “Using zero-based indexing, we skip the 11 conditioning frames for HorizonDrive and start evaluation at frame 11.” 支持：表5中HorizonDrive与其他方法的评估起始帧存在10帧偏移。

**论文自述局限**

- 2D框覆盖只能捕捉建筑和树木在驾驶视角中的位置与范围，不能唯一确定3D布局；单个大建筑和一排房屋可能产生相似的投影框并集。
- 类级分数无法捕捉立面风格、树种或车辆颜色的保真度。
- 参考检测器在夜间或逆光场景的漏检会影响评估分数。
- 局部平坦地面假设可能在复杂坡度上引入系统误差。
- 碰撞检查只覆盖本文使用的几何近似和标注轨迹。
- 论文将物体级编辑的时间一致性评估和复杂坡度地面模型扩展列为未来工作。

**建议后续验证**

- 在独立于nuScenes和nuPlan的驾驶数据集上验证视频生成与反事实控制的泛化性。
- 设计单独隔离主动视角选择（active review）贡献的消融实验，量化其对重建精度的独立增益。
- 评估物体级编辑（如车辆颜色、树木移除、车辆插入）在时间维度上的一致性，而不仅是单帧或短片段的空间一致性。
- 在具有复杂坡度的场景中验证局部地面假设的误差，并测试扩展地面模型后的重建与生成效果。
- 量化夜间和逆光场景中参考检测器漏检对mBoxIoU等评估指标的影响，或使用更鲁棒的评估检测器复核。
- 在更多MLLM和更多驾驶数据集上重复分阶段重建实验，检验求解器对观测质量的鲁棒性边界。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48247/fig-01.png)

*图 1：Figure 1: CodeDrive generates editable videos from driving logs. The 3D proxy encodes object geometry, appearance attributes, and motion trajectories. Rendering the original or edited proxy provides the structural condition, which the world renderer combines with the first recorded frame and text to synthesize video. ｜ 出处：https://arxiv.org/html/2612.48247v1/fig1_01.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48247/fig-02.png)

*图 2：Figure 2: Examples from the compact library of low-polygon parametric 3D assets. The top row shows common vehicle templates, the middle row shows building facades and tree species, and the bottom row shows pedestrians and typical roadside infrastructure. All instances support parametric scaling and appearance editing. ｜ 出处：https://arxiv.org/html/2612.48247v1/fig2_01.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48247/fig-03.png)

*图 3：Figure 3: Multi-view layout optimization. The top row shows the bird’s-eye layout and two camera frusta. Solid blue lines, dashed orange lines, and open circles indicate the current layout, the previous layout, and candidate positions, respectively. The bottom row shows observed boxes (green) and projected boxes (blue) in two views during initialization, discrete optimization, and continuous refinement. ｜ 出处：https://arxiv.org/html/2612.48247v1/fig3_01.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48247/fig-04.png)

*图 4：Figure 4: Layout comparison at frame index 12 of nuScenes clip scene_027 . Both methods start from (b) and use the same recorded views in both rounds. All three proxies share the same camera, roads, and road user trajectories. Under the 16-frame protocol in Table 3 , clip-level mBoxIoU for (b)–(d) is 54.92%, 59.39%, and 69.16%, respectively. ｜ 出处：https://arxiv.org/html/2612.48247v1/fig4_01.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48247/fig-05.jpg)

*图 5：Figure 5: Elevated viewpoint control in scene_132 . The top row shows the original camera view. Over the first 5 seconds, the target camera rises 5 m, moves 14 m backward, and tilts to $-15^{\circ}$ . It then follows the ego vehicle at this relative pose. ｜ 出处：https://arxiv.org/html/2612.48247v1/fig5_01.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48247/fig-06.png)

*图 6：Figure 6: Trajectory edits in nuScenes. (a) The ego vehicle changes lanes in scene_013 . (b) A yellow car merges ahead of the ego vehicle in scene_085 while the ego trajectory stays fixed. Each column compares the original footage, the edited Blender rendering, and the CodeDrive output at the same elapsed time. ｜ 出处：https://arxiv.org/html/2612.48247v1/fig6_01.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
