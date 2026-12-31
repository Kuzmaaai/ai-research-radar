# VisionCoder: Reinforcing Physical Understanding by Reconstructing the World as Executable Code

> 单篇精读 · SINGLE

**核心主张：**让MLLM把视频中的物体重建为可执行仿真程序，用物理引擎验证来强化物理理解

- 作者：Hongcheng Gao、Zelin Zheng、Alex Zhou、Jay Zhu、Shijia Ge、Yazhe Wang、Xiping Li、Jianshu Zeng、Di Wu、Lingyu He、Sihang Wu、Xiao He
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.RO
- 方向：VLM / LLM 基础
- 任务：VLM · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48731v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

多模态大语言模型（MLLM）要真正理解物理世界，需要知道物体有多大、怎么支撑、关节怎么转、受力后怎么动。但现有后训练路线分成两条：一条是物理/空间问答（QA）训练，靠静态答案监督，容易扩展却缺少物理交互；另一条是机器人智能体训练，能交互却把监督绑死在特定本体、场景和任务上。论文要回答的问题是：能否通过物理交互来强化物理理解，同时不依赖任何机器人本体或控制任务？

这篇论文值得读的地方在于它提出了一条正交路线：不训练机器人控制器，而是让模型把视频里的单个物体重建成可执行的MuJoCo仿真程序，用物理引擎的确定性反馈作为奖励。这样监督信号来自物体本身的力学属性（尺寸、接触稳定性、运动学关节、力响应），与机械臂无关，理论上可以只靠可仿真的3D资产扩展。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

论文属于VLM/LLM基础模型的后训练方向，具体任务是“Code as Generator”：给定一个交互视频，MLLM输出一段可执行的MuJoCo MJCF仿真程序，该程序在物理引擎中运行后，其几何、接触和关节行为要与隐藏的参考3D资产一致。

*任务设定：输入与输出*

| 要素 | 内容 |
| --- | --- |
| 输入 | 两阶段交互视频V（第一阶段绕静止物体旋转，暴露3D几何与度量尺度；第二阶段推开每个可动部件、保持、释放，暴露运动学连接、关节限位和力响应）、复合关键帧图K、最小标量元数据m（物体类别、总质量、地面网格间距） |
| 输出 | 单个可执行仿真程序c，用MuJoCo的MJCF格式表达，其几何、接触和关节需同时解释视频的两个阶段 |
| 成功标准 | 程序通过六项硬物理可行性检查，并在尺度、多视角形状、关节、力响应四个维度上与参考资产的行为一致（加权得分R） |

训练只在单物体重建任务上进行，但评估覆盖三个未见领域：跨格式视觉编码（Blender/HTML/SVG）、无工具空间VQA、以及零样本机器人操作。成功标准是这些下游任务上的零样本提升，且不依赖测试时工具或机器人数据。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在两条路线的结构性瓶颈上。物理QA训练（如SpatialVLM、SpatialRGPT、PhysEvolve）虽然容易扩展，但评分的是孤立静态答案，模型可能误判度量尺度、忽略重力、放错铰链位置而不受动力学惩罚。机器人智能体训练（如AgenticRoboRL、PEAR/RURL、Fast-RUA等）能交互，但监督耦合到特定本体、动作框架和操作套件，泛化与扩展受限。

**前作/既有路线及其局限**

- 物理/空间QA训练：监督孤立答案，无物理交互，静态视觉捷径（如悬空盖子、穿插部件）不会被惩罚
- 机器人智能体训练（RUA/VLA）：监督绑定特定本体、场景和任务，难以跨本体泛化
- 基于渲染的视觉编码：只检查外观，允许视觉上合理但违反重力或缺少有效关节的程序
- 真实到仿真重建管线与交互仿真基准：聚焦资产恢复或评估，而非后训练通用MLLM
- 世界模型：物理隐含在被动前向预测器中，没有显式可验证的物理推理

> **缺口一句话**
>
> 现有监督要么没有物理交互（QA），要么把物理交互绑死在机器人本体上（RUA）；缺少一种既通过物理交互验证、又能独立于任何机器人本体扩展的监督信号。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“监督信号的形式”而不是改模型结构或加机器人数据：把物理理解外化为一个可执行仿真程序，让物理引擎来打分。为什么改这个环节？因为物体的力学属性（度量尺寸、接触稳定性、运动学关节、力响应）是物体固有的，与机械臂无关。如果模型能从视频重建出可仿真程序，它就必须内化物体如何成形、如何支撑、如何运动；静态视觉捷径在仿真中会立刻暴露——悬空的盖子会掉落，穿插的盖子会卡住，反向的铰链会抵抗外力。

> **改动逻辑**
>
> 把“理解物理”变成“逆合成可执行程序”：模型写程序（逆问题），物理引擎执行程序（正问题），两者行为一致才算理解。评估比较的是仿真行为而非代码token，因此任何可仿真3D资产都成为可验证的RL任务，无需人工标签、参考代码或机器人轨迹。

> **借力点、代价与适用边界**
>
> 借力点：物理引擎提供确定性、不可微但可计算的奖励，天然适合on-policy RL；3D资产库（如Objaverse等）提供规模化任务源。代价：需要多轮写-仿真-修改的交互循环，早期探索稀疏，需要自举SFT冷启动；MoE模型跨引擎RL需要路由重放等稳定化手段。适用边界：训练只覆盖单物体重建，多物体长时程场景（如RoboCasa365厨房任务）受益较小；视觉编码器和投影器全程冻结，改进只发生在语言模型侧。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

VisionCoder把物理感知建模为可执行仿真程序的逆合成。给定交互视频，模型在多轮循环中写程序、在MuJoCo中仿真、对照关键帧修改，最终提交的程序由确定性物理评估器打分。训练分两阶段：自举SFT冷启动，然后on-policy agentic RL，视觉编码器和投影器全程冻结。

*方法输入输出与关键组件*

| 组件 | 说明 |
| --- | --- |
| 任务输入q=(V,K,m) | 两阶段视频V、关键帧图K、元数据m（类别、总质量、地面网格间距） |
| 模型输出 | MuJoCo MJCF格式的可执行仿真程序c |
| 环境VisionCoder-Sim | 6,311个交互式3D物体，1,309个类别，6,161训练/150验证 |
| 奖励 | 六项硬物理可行性检查作为乘法门控；通过后按尺度/形状/关节/力响应加权打分 |
| 训练 | 自举SFT（587条高分轨迹）+ on-policy RL（RLOO优势，MoE稳定化） |

**从输入到输出的操作步骤**

1. **构造任务**：从VisionCoder-Sim取一个可仿真3D资产作为隐藏参考c_ref，渲染两阶段交互视频V（旋转+推拉释放），生成关键帧图K和元数据m。参考资产不暴露给模型。
2. **多轮写-仿真-修改**：模型在隔离的VisionCoder Agent中运行，可用shell执行、文件编辑、图像检查、规划工具。每轮采样动作a_t，更新工作区状态z_t和观察o_t，可本地运行MuJoCo测试物理行为并渲染多视角预览，对照K修复几何和关节。
3. **物理门控评估**：提交的最终程序在隔离容器中评估：先过六项硬检查（MJCF加载、显式碰撞几何、重力平衡、无穿插、运动学附着、数值稳定），任一失败得0分；通过后计算尺度、形状、关节、力响应四个子分并加权。
4. **RL更新**：每个物体采样G=8条轨迹，用同物体内的RLOO优势A_qi=R_qi-均值(其他轨迹)更新策略；MoE模型用路由重放（R3）和截断重要性采样（TIS）稳定跨引擎训练。

**公式**

```text
$R(\tau,q)=\begin{cases}w_{\mathrm{scale}}s_{\mathrm{scale}}+w_{\mathrm{shape}}s_{\mathrm{shape}}+w_{\mathrm{joint}}s_{\mathrm{joint}}+w_{\mathrm{beh}}s_{\mathrm{beh}},&c_{\tau}\in\mathcal{C}_{\mathrm{phys}}(q),\\[3.0pt] 0,&\text{otherwise},\end{cases}$
```

**白话：**白话解释：如果提交的程序c_τ通过了全部六项物理可行性检查（属于可行集C_phys），奖励是四个子分的加权和；否则奖励为0。权重为(3,4,7,4)/18，关节和力响应合计占61.1%，优先奖励运动学和动力学保真度而非静态外观。

> **贯穿例子：一个带铰链盖子的水壶**
>
> 输入：一段视频，第一阶段绕水壶旋转展示其圆柱形壶身和盖子，第二阶段把盖子掀开、保持、释放。模型需要写一个MJCF程序：壶身用圆柱体，盖子用铰链关节连接在壶口边缘。如果模型只追求外观，可能把盖子做成悬空在壶口上方——静态渲染看起来差不多，但仿真中盖子会掉落，重力平衡检查失败，奖励为0。如果铰链方向反了，施加力时盖子会抵抗而不是打开，力响应子分很低。正确做法是锚定盖子到壶口铰链，设置合理的关节轴和限位，使程序在推力和释放后表现出与视频一致的开合行为。评估器用匈牙利匹配对齐关节，用10步力阶梯探测开合阈值和释放后静止姿态，最终给出加权奖励。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：在Qwen4-35B-A3B基础上训练VisionCoder-SFT和VisionCoder，三者用相同权重和协议评估。视觉编码用3DHarnessBench（100任务，60分钟上限）、CC-HARD（128任务，100次调用）、DrawAI-Bench Lite（80任务，100次调用）；空间VQA用VSI-Bench（5,130视频问题，32帧）和MMSI-Bench（1,000多图问题），单次无工具回答；机器人操作用HexaShell统一框架零样本评估RoboDojo（1,020回合）、RoboTwin 2.0（750回合）、RoboCasa365（1,500回合）。

*主结果：三个未见领域的零样本迁移（数字来自材料表1和表2）*

| 模型 | 3DHarnessBench SigLIP2↑/CD↓ | CC-HARD VS↑ | VSI-Bench↑ | MMSI-Bench↑ | RoboDojo SR↑ | RoboTwin 2.0 SR↑ | RoboCasa365 SR↑ |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Qwen4-35B-A3B | 0.901 / 0.019 | 0.879 | 30.3% | 51.0% | 26.3% | 54.9% | 9.5% |
| VisionCoder-SFT | 0.905 / 0.018 | 0.919 | 30.7% | 50.0% | 25.4% | 52.8% | 8.9% |
| VisionCoder | 0.922 / 0.012 | 0.956 | 33.7% | 53.5% | 29.8% | 60.1% | 11.1% |

数字解读：VisionCoder在三个领域的所有主要指标上都超过基线和SFT。3DHarnessBench的Chamfer距离从0.019降到0.012（降37%），SigLIP2从0.901升到0.922；VSI-Bench和MMSI-Bench分别提升3.4和2.5个百分点；机器人操作在RoboTwin 2.0上从54.9%升到60.1%（+5.2），RoboDojo从26.3%升到29.8%，RoboCasa365从9.5%升到11.1%。关键模式是SFT和RL行为相反：SFT改善视觉编码但让MMSI-Bench从51.0%降到50.0%，并让所有操作套件退化；只有物理验证的RL逆转了所有退化。同时推理token在八个基准中的七个上减少，RoboTwin 2.0减少43%（84.1k→48.0k），3DHarnessBench减少40%（123.0k→74.1k）。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持主结果：VisionCoder在三个未见领域零样本超越基线和SFT，且SFT单独会退化操作任务。

> **读数字前先看条件**
>
> 这些数字是零样本迁移结果，训练只用了单物体重建，没有VQA或机器人数据。视觉编码和VQA的受控比较严格限定在Qwen4-35B-A3B、VisionCoder-SFT、VisionCoder三者之间，因为已发表分数使用不同框架或推理预算。机器人操作使用HexaShell统一框架且禁用预建技能。与前沿闭源模型（如GPT-6 Astra）仍有明显差距，RoboCasa365的多物体厨房任务受益较小。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **物理验证 vs 仅外观RL（奖励设计消融）** ｜ 状态：已报告
  - 设置：从同一VisionCoder-SFT初始化训练60步，仅奖励改为R_app=(w_scale*s_scale+w_shape*s_closed)/(w_scale+w_shape)，去掉物理门控、开合形状、关节和力响应监督；任务、视频、框架、课程、预算和超参完全相同
  - 结果：仅外观RL在CC-HARD上VisualScore达0.960（与完整版0.956相当），但在VisionCoder-Sim奖励只到0.599（完整版0.665），3DHarnessBench Chamfer只降到0.016（完整版0.012），VSI-Bench 32.1%（完整版33.7%），MMSI-Bench 52.4%（完整版53.5%）；机器人操作进一步退化：RoboDojo 24.6%（SFT 25.4%），RoboTwin 2.0 50.4%（SFT 52.8%），完整版分别为29.8%和60.1%
  - 判断：物理验证而非静态视觉拟合是具身迁移的决定因素；仅外观RL在2D视觉编码上表现相当，但在3D几何、空间VQA和操作上明显不足，且操作上比SFT更差
- **推理框架控制（Codex CLI vs VisionCoder Agent）** ｜ 状态：已报告
  - 设置：相同Qwen4-35B-A3B权重分别在Codex CLI和VisionCoder Agent下评估；再固定VisionCoder Agent比较Qwen4-35B-A3B、SFT、VisionCoder
  - 结果：切换框架只带来小幅非方向性波动（VisionCoder-Sim 0.474 vs 0.476，3DHarnessBench Chamfer均为0.019），而固定框架下SFT和RL一致提升所有指标（VisionCoder-Sim 0.476→0.665，Chamfer 0.019→0.012，CC-HARD VisualScore 0.879→0.956）
  - 判断：增益来自学习到的权重而非评估框架；无工具空间VQA和HexaShell操作在VisionCoder Agent之外运行，训练和评估框架不混淆迁移结论
- **训练阶段消融（SFT vs RL）** ｜ 状态：已报告
  - 设置：比较Qwen4-35B-A3B、VisionCoder-SFT、VisionCoder在全部基准上的表现
  - 结果：SFT改善视觉编码（CC-HARD VS 0.879→0.919）但MMSI-Bench下降（51.0%→50.0%），操作全面退化（RoboDojo 26.3%→25.4%，RoboTwin 54.9%→52.8%，RoboCasa365 9.5%→8.9%）；RL逆转所有退化并超越基线
  - 判断：静态轨迹模仿不足以获得物理交互能力，需要on-policy物理验证RL
- **视觉编码器/投影器冻结的消融** ｜ 状态：未报告
  - 设置：论文全程冻结视觉编码器和投影器，但未报告解冻后的对比实验
  - 结果：材料未提供解冻视觉编码器或投影器的对照结果
  - 判断：无法判断解冻视觉侧是否会带来额外增益或改变结论
- **多物体重建训练的消融** ｜ 状态：未报告
  - 设置：论文只训练单物体重建，未报告多物体训练对RoboCasa365等长时程任务的对照
  - 结果：材料未提供多物体训练实验
  - 判断：多物体重建是否能缩小RoboCasa365差距仍未知

分析：消融的核心发现是奖励内容决定迁移方向。仅外观RL在2D视觉编码上达到与完整版相当的水平（0.960 vs 0.956），说明它确实优化了纯视觉任务；但在3D几何和空间VQA上只捕获了完整版约40%的VisionCoder-Sim增益和约三分之一的Chamfer降幅；在机器人操作上则与完整版方向相反——仅外观RL比SFT更差，而完整版大幅超越。这与训练动态分析一致：在通过全部物理检查的提交中，运动相关项（关节+力响应）贡献了77.9%的加权条件质量增益，是静态几何的3.5倍。框架控制实验排除了评估框架混淆。

**论文自述局限**

- 与前沿闭源模型（GPT-6 Astra、Opus 5.5）仍有明显差距
- RoboCasa365的多物体长时程厨房任务受益小于物体聚焦套件，指向多物体重建和下游RUA RL的需求
- 训练只覆盖单物体重建，未验证多物体场景
- 视觉编码器和投影器全程冻结，改进仅发生在语言模型侧

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- Code as Generator范式：MLLM把视频中的交互式3D物体重建为可执行仿真程序，物理引擎验证可行性、外观和动力学
- VisionCoder-Sim提供6,311个交互式物体（1,309类别），无需人工标签、参考代码或机器人轨迹
- 仅用单物体重建训练，VisionCoder零样本迁移到三个未见领域：3DHarnessBench Chamfer降37%，VSI-Bench +3.4pp，MMSI-Bench +2.5pp，RoboTwin 2.0 +5.2pp
- 物理验证RL逆转SFT在操作任务上的退化，而仅外观RL进一步恶化操作
- 推理token在八个基准中的七个上减少，最多减少43%

**结论成立的条件**

- 训练数据是带可动部件的可仿真3D资产，且参考资产能同时生成输入视频和行为参考
- 评估使用确定性物理引擎和规则化奖励，不依赖学习型验证器
- 视觉编码器和投影器冻结，改进归因于语言模型侧的物理推理
- 机器人操作评估使用统一框架（HexaShell）且禁用预建技能，布局和种子跨模型一致
- 受控比较限定在Qwen4-35B-A3B、VisionCoder-SFT、VisionCoder之间

**仍不确定或未覆盖的部分**

- 解冻视觉编码器或投影器是否会带来额外增益（材料未报告）
- 多物体重建训练对长时程操作任务的效果（材料未报告）
- 与前沿闭源模型的差距能否通过扩大资产规模或RL步数缩小（材料未报告）
- 真实世界机器人部署的迁移效果（材料只在仿真中评估）
- 物理引擎之外的物理现象（如可变形体、流体）是否适用（材料未报告）

> **带走一句话**
>
> 把物理理解变成可执行仿真程序的逆合成，用物理引擎的确定性反馈做RL奖励，可以在不依赖机器人本体的情况下获得可迁移的物理先验——但前提是奖励必须包含运动学和力响应，仅外观拟合不够。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要 — “cutting 3DHarnessBench Chamfer distance by $37\%$ and raising SigLIP2 to $0.922$” 支持：VisionCoder在3DHarnessBench上Chamfer距离降低37%、SigLIP2达到0.922
- **[S2]** §4.2 表1 — “VisionCoder 0.922 / 0.012 0.926 / 0.956 0.726 / 0.603 33.7% 53.5% 29.8% / 35.0 60.1%” 支持：VisionCoder在视觉编码、空间VQA和机器人操作上的主结果数字
- **[S3]** §4.2 第2段 — “VisionCoder-SFT improves visual coding across the board, consistent with stronger iterative scripting habits, yet produces mixed VQA results (MMSI-Bench drops $51.0\%\to 50.0\%$ ) and degrades manipulation on both RoboDojo and RoboTwin 2.0.” 支持：SFT单独会退化VQA和操作任务，RL逆转退化
- **[S4]** §4.7 表3 — “appearance-only RL degrades performance further below VisionCoder-SFT on both RoboDojo ( $25.4\%\to 24.6\%$ , Score $30.8\to 29.8$ ) and RoboTwin 2.0 ( $52.8\%\to 50.4\%$ )” 支持：仅外观RL在操作任务上比SFT更差，物理验证是迁移关键
- **[S5]** §4.7 表3 — “Adding physical checks, articulation, and force-response rewards reverses this drop decisively, surpassing appearance-only RL by $+5.2$ percentage points on RoboDojo ( $24.6\%\to 29.8\%$ , Score $+5.2$ ) and $+9.7$ points on RoboTwin 2.0 ( $50.4\%\to 60.1\%$ ).” 支持：完整物理奖励相比仅外观RL在操作上大幅领先
- **[S6]** §4.3 第1段 — “motion-dependent terms drive $2.0\times$ as much weighted gain as static geometry ( $66.9\%$ vs. $33.1\%$ )” 支持：训练动态中运动相关项贡献了大部分验证奖励增益
- **[S7]** §4.2 第2段 — “VisionCoder uses fewer reasoning tokens than Qwen4-35B-A3B on seven of eight transfer benchmarks, with the largest reductions on the hardest 3D and embodied suites: $43\%$ fewer on RoboTwin 2.0 ( $84.1\mathrm{k}\to 48.0\mathrm{k}$ ) and $40\%$ fewer on 3DHarnessBench ( $123.0\mathrm{k}\to 74.1\mathrm{k}$ )” 支持：推理token在七个基准上减少，最多减少43%
- **[S8]** §4.5 第3段 — “a substantial gap persists relative to frontier proprietary models (GPT-6 Astra and Opus 5.5), and multi-object long-horizon kitchen tasks in RoboCasa365 benefit less from single-object pretraining than object-focused suites” 支持：论文自述局限：与前沿模型有差距，多物体长时程任务受益较小
- **[S9]** §3.3 第2段 — “a submission enters $\mathcal{C}_{\mathrm{phys}}(q)$ only if it passes all six hard checks: clean MJCF loading, explicit collision geometry, resting equilibrium under gravity (without tipping, sliding, or sinking), absence of interpenetration, persistent kinematic attachment of movable parts, and numerical simulation stability.” 支持：六项硬物理可行性检查作为乘法门控
- **[S10]** §3.4 第1段 — “Both the vision encoder and multimodal projector remain frozen throughout, isolating whether simulation-verified reasoning in the language model alone can reshape physical interpretation over unchanged visual tokens.” 支持：视觉编码器和投影器全程冻结，改进归因于语言模型侧
- **[S11]** §4.7 表4 — “Switching harnesses with weights fixed yields only minor, non-directional fluctuations” 支持：框架控制实验排除评估框架混淆
- **[S12]** §4.4 第2段 — “gains concentrate sharply on 3D spatial layout, viewpoint orientation, and metric scale, namely Route planning ( $+10.8$ percentage points), Room size ( $+6.5$ ), Relative direction ( $+6.1$ ), and Object size ( $+5.8$ )” 支持：VSI-Bench增益集中在3D布局、朝向和度量尺度子任务

**论文自述局限**

- 与前沿闭源模型（GPT-6 Astra、Opus 5.5）仍有明显差距
- RoboCasa365的多物体长时程厨房任务受益小于物体聚焦套件，指向多物体重建和下游RUA RL的需求
- 训练只覆盖单物体重建，未验证多物体场景
- 视觉编码器和投影器全程冻结，改进仅发生在语言模型侧

**建议后续验证**

- 解冻视觉编码器或投影器进行对照实验，检验视觉侧是否还有额外增益
- 加入多物体重建训练，验证对RoboCasa365等长时程操作任务的提升
- 在真实机器人平台上验证零样本迁移效果，而非仅在仿真中评估
- 扩大RL步数和资产规模，检验与前沿闭源模型的差距是否可缩小
- 测试可变形体、流体等物理引擎之外的物理现象是否适用该范式


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48731/fig-01.png)

*图 1：Figure 1 : Three paradigms for reinforcing physical understanding in MLLMs. Spatial QA (left) supervises isolated answers, while robotic manipulation (center) couples physics with embodiment-specific control. Under Code as Generator (right), VisionCoder reconstructs a 3D object’s appearance and mechanics as an executable simulation program, receiving rule-based physics feedback without human labels or robot data. ｜ 出处：https://arxiv.org/html/2612.48731v1/paradigm.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48731/fig-02.png)

*图 2：Figure 2 : Overview of the VisionCoder framework. Given an interaction video of a 3D object, the model iteratively writes, simulates, and revises an executable simulation program. Deterministic physics simulation scores both visual appearance and physical properties to drive on-policy RL with a frozen vision encoder and projector, transferring zero-shot across visual coding, spatial VQA, and robotic manipulation. ｜ 出处：https://arxiv.org/html/2612.48731v1/framework.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48731/fig-03.png)

*图 3：Figure 5 : Qualitative reconstructions on VisionCoder-Sim. Source videos (left), Qwen4-35B-A3B outputs (center, failing physical checks), and VisionCoder reconstructions (right) shown in initial and actuated poses across four articulated objects. ｜ 出处：https://arxiv.org/html/2612.48731v1/cases.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48731/fig-04.png)

*图 4：Figure 6 : Qualitative examples of visual coding transfer. Target images (left) compared with zero-shot generations from Qwen4-35B-A3B (center) and VisionCoder (right) on 3DHarnessBench (Blender) and DrawAI-Bench Lite (editable SVG). ｜ 出处：https://arxiv.org/html/2612.48731v1/transfer.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48731/fig-05.png)

*图 5：Figure 8 : Within-object RLOO rollouts on a vending machine. Eight physically valid rollouts from one update rendered from a fixed viewpoint, shown with per-component scores, total reward $R$ , and leave-one-out advantage $A$ . ｜ 出处：https://arxiv.org/html/2612.48731v1/rollouts.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
