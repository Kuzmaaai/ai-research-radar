# VLA 方向下的跨层接口、证据与调度：五篇并行工作的约束比较

> 同方向串讲 · SERIES

**共同问题：**本期五篇论文同被归入 VLA（cs.RO 为主）方向，但各自处理的是机器人系统链条上的不同环节：A 关注人形机器人移动操作中高层策略与全身控制器之间的接口及动作块执行；B 关注无人机搜救中检测器重复报警后的调度与人工复核决策；C 关注 GNN 刚体物理预测器的统一比较流水线与物理合理性评测；D 关注辅助/康复机器人中跨控制层的知识流动架构；E 关注多机器人加权巡逻的近似算法。它们共同面对的问题是：在机器人系统中，单一模块的局部改进不足以支撑整体可靠行为，需要重新设计模块之间的接口、证据使用方式或决策组织方式；但五篇论文的任务设定、证据形态与成立条件各不相同，不能放在同一协议下比较优劣。

**包含论文（5 篇）：**

1. **论文 A：AnthroVLA: Towards Human-Like Whole-Body Intelligence** — VLA · arXiv cs.RO
2. **论文 B：Dispatch Early, Keep Reviewing: Persistent False Alarms in Drone Search and Rescue** — VLA · arXiv cs.RO
3. **论文 C：GraphSim: A Library for GNN-based Rigid-Body Physics Prediction** — VLA · arXiv cs.RO
4. **论文 D：Cross-Layer Cooperative Intelligence in Assistive and Rehabilitative Robots- A Futuristic Perspective** — VLA · arXiv cs.RO
5. **论文 E：Weighted Multi-Robot Patrolling: Constant-Factor Approximations on Trees** — VLA · arXiv cs.DS

---

## 比较速览

| 比较维度 | 论文 A｜AnthroVLA: Towards Human-Like Whole-Body Intelligence | 论文 B｜Dispatch Early, Keep Reviewing: Persistent False Alarms in Drone Search and Rescue | 论文 C｜GraphSim: A Library for GNN-based Rigid-Body Physics Prediction | 论文 D｜Cross-Layer Cooperative Intelligence in Assistive and Rehabilitative Robots- A Futuristic Perspective | 论文 E｜Weighted Multi-Robot Patrolling: Constant-Factor Approximations on Trees |
| --- | --- | --- | --- | --- | --- |
| 任务与设定 | 真实人形机器人 Unitree G1（29 DoF）上的移动操作：四个任务（Rubbish、Curtain、Wardrobe、Chair）加四任务串联 Chain；输入为头部与双腕相机图像、语言指令、最近四个关键帧的末端位姿与手部状态历史；成功标准为按顺序达成全部子目标，摔倒计失败，无时间限制。 | 无人机森林搜救中的检测—调度问题：固定 YOLO11s 人员检测器，在 14 个森林地点的公开热成像影像上测量假警报复发率，再在 17 架无人机、120 分钟、0.44 km² 森林、1–5 支地面队的配对仿真中比较 14 种调度策略；主结果为到达时间与到达概率，浪费定义为队伍花在最终到达人的那次行走之外的时间。 | GNN 刚体物理预测器的统一库：支持两类场景——重力下刚体碰撞（Kubric MOVi 数据集，48 fps、episode 长度 96）与机器人接触丰富操作（UR10e 机械臂与静态物体交互，插销任务）；刚体场景以 50 步 rollout 位姿 RMSE 与物理合理性探针评估，机器人场景集成 MPC 与粒子滤波但定量结果指向先前工作。 | 辅助与康复机器人的架构性任务：给定高层（秒到分钟）、中层（几十到几百毫秒）、低层（毫秒级）三层控制层级，设计让异构知识在层间双向流动、验证、更新与共享的组织方式；成功标准不是数值指标，而是知识能否以该层可用的形式、足够快地、安全地到达需要它的层。 | 加权最小最大延迟多机器人巡逻：输入为有限树 T、正有理边长、站点权重 w_v、k 个同构单位速度机器人；输出为 k 条 1-Lipschitz 轨迹；目标是最小化 max_v w_v L_v，其中 L_v 是站点 v 无机器人访问时间区间的上确界；成功标准是调度代价不超过近似因子乘以 OPT_k。 |
| 关键改动与机制 | 把高层策略 S1 的输出从全身关节收缩为双腕双踝四个末端位姿加手部指令，S0 用人类运动先验生成其余身体运动；A-RTC 让每个动作块在其被预测时的身体坐标系（锚点）中解码，并用承诺前缀把旧块即将执行的关键帧变换到新锚点作为新块前缀，从而在行走中连续切换；论证定位只需训练与部署一致而非精确，腿部里程计即可。 | 把“是否派队”与“是否继续人工复核”拆成两个独立决策：计数只用于排序和触发可撤回的临时派队，确认交给人工复核；给出重复检测的证据上限论证（若比例 w 的假警报与人的命中率相同，似然比不超过 1/w），并把测得的复发率带入配对仿真比较 Review-gated、Bypass、Provisional、Secondary review、Combined 等策略。 | 把 MeshGraphNet、FIGNet、Act-FIGNet 等共享的 encode-process-decode 栈统一到一条 PyTorch 流水线，模型差异收敛到可替换的图构建器与解码规格；提供后端无关的预测接口（可在 MuJoCo 与 GNN 后端间切换）；提出物理合理性探针套件（守恒律、输入敏感性、稳定性）以超越轨迹 RMSE；支持批处理以服务采样式 MPC 与滤波。 | 提出 Cross-Layer Cooperative Intelligence（CLCI）：层间接口是知识接口而非信号接口，携带来源、置信度与计算假设；验证被放在每一层推理与行动之间而非只在系统外边界；更新与共享内建于在线回路；给出三状态数学表述 u(t)=π(x_p(t), x_k(t), x_c(t))，把物理状态、知识状态与协作状态联合作为控制动作的输入。 | 改的是下界认证环节：定义边负载 Φ=2∑_e ℓ_e/p_e，每条边按其下方最短访问周期只计费一次，使跨权重类共享的旅行不被重复收费；树上算法(i)用贪心聚类加帧调度得到 (2k^2+5k+1)-近似，算法(ii)用收缩球把 k 的二次依赖降为线性 (28k-12+ε)-近似；路径上用精确规范描述搜索得到 (4+ε)-近似。 |
| 实验协议与证据形态 | 真实 Unitree G1 上每方法每任务 20 次试验，物体与起始位置在 ±20 cm 内变化，所有方法共享同一微调数据、训练步数与归一化；报告 AnthroVLA 平均成功率 82.5%、GR00T N1.7 72.5%、无预训练 47.5%，Chain 为 20 次中 8 次（40%）；另有数字孪生对比与多项消融（共享里程计、固定锚点、承诺前缀、同步切换、接口选择等），但数字孪生表使用更早更小的数据采集微调策略。 | 物体级测量来自 14 个森林地点的公开热成像影像（154 个森林物体中 10 个贡献 55/88 次 hit）；主结果来自 600 个设计设定、每设定 300 次任务的配对仿真，人员检测率、假警报密度、复核错误率与队伍移动均为假设值；另有 900 个森林世界 × 4 次任务的固定场景与三种复发率机制；作者明确说没有飞无人机、没有真实复核者或地面队参与。 | 刚体下落场景在 MOVi-A 的 1500 个 episode 上训练 300 个 epoch（约 350k 优化步），单种子，真值由 PyBullet 给出，MuJoCo 作为未做系统辨识的参考；报告 50 步 rollout 位姿 RMSE（如全尺寸 FIGNet 在 MOVi-A 为 0.166 m/22.02 deg，FIGNet-Full 为 0.155 m/20.58 deg）与探针结果；机器人操作场景的定量结果指向先前工作，本文表格未重复。 | 概念与组织性贡献：论文明确列出六项贡献（跨层架构、六类知识、十一项协作能力、七阶段生命周期、三状态数学表述、十年路线图与大挑战），没有报告任何实验设置、数据集、基线对比或数值结果；材料中出现的具体数字属于被引用的他人工作或论文自身的分类计数，不是本文实验结果。 | 理论近似算法论文：给出树上 (2k^2+5k+1)-近似与 (28k-12+ε)-近似、路径 (4+ε)-近似，以及树上对每个固定 k≥1 的强 NP 难证明；运行时间与输出大小有理论多项式界；材料未报告实际运行时间实验或组件消融实验。 |
| 成立条件与主要局限 | 成立条件包括：训练标签与部署使用同一个腿部里程计；每个块在其固定锚点中解码；推理延迟在承诺前缀覆盖范围内（P=5 约 300 ms）；任务属于“走到物体再操作”的移动操作；真实成功率基于每任务 20 次试验与 ±20 cm 位置变化。局限包括：S0 只近似跟踪腕部目标需 PI 补偿；人类数据中脚部估计不准，第一视角预训练只用手部；材料未报告 S1 骨干规模消融、S0 数据量消融、腕部 PI 对任务成功的影响，也未报告不同机器人平台或手型验证。 | 成立条件包括：假警报复发率采用 BAMBI 测量值或比率缩放值；复核者误拒率约 0.10、误受率约 0.07 且错误不依赖 hit 数；二次复核者必须独立出错；人员检测率、密度、队伍数在论文设定范围内；队伍空闲等待无成本。局限包括：复核者错误率与独立性是假设值；人员检测率未在飞行中测量；复发率只来自 14 个地点、一个视角、一个训练外检测器；仿真简化（队伍走直线、到达“人首次被看到的地方”即算到达）；低密度下“复核有价值”的结论对帧重叠假设敏感。 | 成立条件包括：精度数字来自 MOVi-A 1500 episode、300 epoch、单种子训练，真值为 PyBullet；FIGNet 的 OOD 优势是在省略 mesh-mesh 边的变体上观察到的，且 MOVi-A 上略逊于 FIGNet-Full；探针结果只在刚体下落的简单立方体/杆场景上测得。局限包括：机器人操作场景定量结果未在本文表格给出；网格结构/分辨率敏感性只有定性描述；物理合理性与任务性能的关系仍开放（MuJoCo 探针完美却在任务上表现不佳）；更复杂图卷积、其他机器人结构、关节链接触均未测试。 | 成立条件：论文的贡献是概念与组织性的，不是对现有方法的综述，也没有实现与实测；作者自己把知识表示称为“整个架构最根本的开放问题”，并指出没有单一表示能同时服务毫秒级物理控制与会话级临床推理。局限包括：所有“应该”类主张（验证放在每层、更新先过验证、融合应不确定性感知等）均无实验支撑；把分类与生命周期用于动力假肢只是建议而非验证；材料在 §11 之后被截断，不能判断附录是否有补充分析。 | 成立条件：输入是树度量、正有理边长与权重、同构单位速度机器人；树上算法(ii)与路径算法需要给定 ε∈(0,1]；路径算法要求 k 固定，运行时间关于 ρ 的数值多项式而非比特长度多项式；困难性结果针对决策版本且边长权重多项式有界。局限包括：论文明确说“并不声称对每个 k 和 ρ 都击败一般度量界”；树上算法(ii)的输出是显式列出的有限巡游序列，周期 p_cap 可能较大；未报告实际运行时间实验或组件消融；未讨论非树图或几何树连续巡逻的加权版本。 |
| 不能说明什么 | 不能说明 AnthroVLA 在更长时程、更多物体与场景上的泛化能力，也不能说明不同机器人平台或手型上的表现；不能说明 S1 骨干选择或 S0 数据规模对结果的单独影响；不能说明腕部 PI 补偿对任务成功率的贡献；数字孪生表不预测真实机器人成功率；每任务 20 次试验与 Chain 8/20 的样本量不足以支撑对稀有失败模式的统计结论。 | 不能说明真实搜救中的到达时间或浪费，因为人员检测率、复核错误率、密度与队伍移动均为假设值且作者未做实地演练；不能说明真实复核者在复发假警报上的两种错误率及两名复核者犯同样错误的频率；不能说明不同传感器或视角的验证机器人是否比“仅仅更快”的机器人更有价值；不能说明队伍空闲时本应搜索的成本影响。 | 不能说明各 GNN 模型在机器人操作场景上的定量优劣，因为该场景结果指向先前工作；不能说明物理合理性探针与任务性能之间的因果关系；不能说明网格结构/分辨率敏感性；不能说明更复杂图卷积或其他机器人结构上的表现；单种子与特定训练预算下的 RMSE 排序不能外推为方法普适结论。 | 不能说明 CLCI 架构在真实系统上的效果，因为论文没有实现与实验；不能说明三状态表述相对经典 u=f(x_p) 或三条既有数学传统的定量增益；不能说明验证阶段放在每层是否优于只在系统外边界设安全门；不能说明知识融合何时优于最佳单源；不能说明分类与生命周期用于动力假肢的可行性。 | 不能说明算法在实际输入上的运行时间表现，因为未报告运行时间实验；不能说明各组件（贪心聚类、边负载收费、收缩球等）的单独贡献，因为未做组件消融；不能说明树上界与一般度量界在具体 k 和 ρ 下哪个更优；不能说明非树图或几何树连续巡逻的加权版本；路径算法运行时间关于 ρ 的数值多项式在 ρ 很大时可能不实用。 |

## 证据边界

证据边界：本期五篇论文同被归入 VLA 方向，但分别处理人形移动操作接口、无人机搜救调度、GNN 物理预测器统一流水线、辅助康复机器人跨层架构与多机器人巡逻近似算法，属于同一方向下的并行方案，没有证据表明存在继承或引用关系。各篇的数据集、指标、预算与比较协议不同（A 为真实机器人每任务 20 次试验，B 为测量加假设输入的配对仿真，C 为 MOVi 单种子训练与探针，D 为无实验的概念架构，E 为理论近似界），因此不排统一榜、不给综合评分。文中出现的数字均来自对应论文的材料或单篇阅读稿，仅用于说明各篇机制与成立条件，不用于跨篇排名。

- 继承箭头：不绘制（没有证据支持继承/引用关系）
- 排名政策：不排统一榜；不同协议、数据集与预算下的数字不直接横向比较。

---

## 论文 A｜AnthroVLA: Towards Human-Like Whole-Body Intelligence

> **本篇主线：**AnthroVLA用腕踝四端执行器接口、人类运动先验与锚定实时分块，实现类人全身移动操作。

- 方向：VLA
- 任务：VLA · arXiv cs.RO
- 原文链接：https://arxiv.org/abs/2612.49157v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

人形机器人移动操作（loco-manipulation）系统的任务成功率在持续提升，但论文开篇指出一个被忽视的现实问题：真机上的运动仍然“jerky, pauses between action chunks, and deviates from the planned trajectory during locomotion”。这不是外观问题——论文强调，对固定底座机械臂而言，停顿或修正一个别扭动作不会失去稳定；而人形机器人一旦出现突兀运动、肢体不协调或轨迹不连续，可能在完成任务前就失稳。因此运动质量直接关系到任务执行的可靠性。

论文把人类作为参照：人类表现出“whole-body intelligence (WBI)”，空间上协调全身完成任务，时间上平滑连续地运动。AnthroVLA的目标就是让机器人接近这种类人WBI。它值得读的地方在于：不是只追求成功率数字，而是同时追问两个设计问题——高层策略应该预测什么（空间），以及身体在移动时动作块应该如何执行（时间）。这两个问题分别对应论文的两个核心组件：四端执行器接口与锚定实时分块（A-RTC）。

从串讲视角看，这篇论文在“人形移动操作如何既成功又类人”这一共同问题下，选择的路线是：把任务级规划压缩到身体与世界交互的少数点上（双腕+双踝），把其余自由度交给一个一次性训练、任务无关的运动跟踪器，并用一套显式处理“预测时身体在动”的执行器来保证连续性。它的关键假设是：任务只通过手-物接触和脚落点约束身体；定位只需训练与部署一致而非全局精确。这些假设是否成立，正是后文实验与消融要检验的。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于人形机器人移动操作（humanoid loco-manipulation）与视觉-语言-动作模型（VLA）交叉的研究线。系统采用分层架构：高层策略S1（一个语言条件VLA）输出动作块，低层全身跟踪器S0把稀疏目标翻译成全身运动。论文明确把S1称为“brain”、S0称为“cerebellum”。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 头部与双腕相机图像、语言指令、最近四个关键帧时刻的末端执行器位姿与手部状态历史 |
| 高层输出 | 动作块：20个关键帧（间隔3个控制步，跨1.2秒），每帧含双腕+双踝位姿、手部指令、相对锚点的平面骨盆位姿σ |
| 低层输出 | S0输出PD关节目标；腕部另加任务空间PI补偿 |
| 执行方式 | A-RTC在预测时的身体坐标系（锚点）中执行每个块，块间通过已承诺前缀衔接 |
| 成功标准 | 每个任务从走向物体开始，按顺序达成全部子目标；摔倒计为失败，无时间限制 |
| 任务 | Rubbish（3子目标）、Curtain（2）、Wardrobe（3）、Chair（2），以及Chain（四任务串联共10子目标） |

硬件是Unitree G1（29自由度）配BrainCo Revo2手、头部OAK-D Pro W相机与双腕OAK-1 W相机；S1与S0运行在离线的RTX 5090工作站上。每个任务用200条机器人遥操作和1,000条人类示范微调，机器人与人类数据按1:5混合。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

论文把前作缺口拆成两条线。第一条是“高层策略该预测什么”：现有人形VLA常输出关节目标、臂关节加底座速度，或某个跟踪器的隐变量；也有工作输出稀疏任务空间目标（如末端位姿），但“稀疏到什么程度”仍是开放设计问题——论文提到OpenHLM发现三点接口不如全身关节空间接口，SP-HLM则在跟踪器前插入运动生成器。第二条是“移动中如何执行动作块”：实时分块（RTC）在固定底座上成立，因为所有块共享一个参考系；但边走边预测的机器人每个块都在不同的身体坐标系中预测，朴素执行或拼接会造成目标偏移、不连续或错过目的地。论文指出，这个问题不取决于策略输出什么——关节、速度、隐变量命令同样相对某一时刻的身体预测，只是不指名世界中的位置，失配被隐式留给看不到任务的低层控制器；末端执行器目标把它显式化，从而可解。

**既有路线及其局限（据论文§2与§3.4）**

- 关节/底座速度或跟踪器隐变量命令的VLA：命令不指名世界位置，移动中的坐标系失配被隐式留给低层控制器，RTC只用于补偿推理延迟。
- Workhorse：预测块在观测时的躯干系中，再重表达为当前躯干系，并训练两个模型容忍剩余漂移；论文指出它用外部基站定位训练、部署用卡尔曼滤波，差距靠漂移增广弥补。
- SP-HLM：在跟踪器前插入运动生成器，增加一层。
- Re-anchored RTC：新块以即将执行的运动开头但放在机器人当前位姿，看似修正漂移，实则破坏块与其观测的对应关系。
- λ0：在自中心手部数据上预训练后，再在全身人体捕捉数据上中训，让VLA学习全身运动；AnthroVLA的S1只学末端可测量量，不做重定向。
- OpenHLM：发现三点接口不如全身关节空间接口，说明稀疏接口的粒度仍是开放问题。

> **缺口一句话**
>
> 人形移动操作缺少一个同时解决“高层该预测什么”和“移动中块如何无缝衔接”的显式方案：前者决定人类数据能否免重定向使用，后者决定边走边预测时运动是否连续、定位是否必须精确。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的改动逻辑从一句观察出发：任务只通过手-物接触和脚落点约束身体，很少决定每个关节怎么动；人类可以用相似的手部轨迹、不同的关节构型完成同一伸手动作。因此高层策略应只决定“身体在哪里与世界交互”，低层控制器决定“身体怎么动”。这把S1的输出压缩为双腕+双踝四个末端位姿加手部指令，S0负责其余自由度。这样做的直接收益有三：接口在人类数据上可测量（自中心视频记录手腕，动捕记录四个末端），无需重定向；接口任务无关，S0只需训练一次；S1可以把约50,000小时自中心人类视频当作预训练数据。

> **为什么改这个环节而不是别处**
>
> 论文没有去改低层跟踪器的能力，也没有去堆更大的VLA，而是改了两处“接口”：S1与S0之间的动作接口（从关节/隐变量改为四个末端位姿），以及策略与执行之间的时间接口（从固定底座RTC改为锚定实时分块）。前者让任务约束显式化、让人类数据免重定向；后者让“预测时身体在动”这一被隐式容忍的问题变成可显式求解的问题。

> **借力点、代价与适用边界**
>
> 借力点：S0是一个在4,000多小时人类运动上一次性训练的行为基础模型，提供可复用的类人运动先验；A-RTC只依赖IMU与关节编码器的腿部里程计，不需要SLAM或外部定位。代价：S1只输出四个末端，腕部跟踪误差需要额外的任务空间PI补偿（仿真中把腕部位置误差从40降到21 mm）；A-RTC的连续性依赖训练与部署使用同一里程计，换用更精确但不同的估计器反而破坏抵消。适用边界：任务约束确实能由手-物接触与脚落点表达；定位误差在一个块（约两步）内保持小且训练部署一致；推理延迟落在已承诺前缀覆盖范围内（P=5时约240–300 ms）。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

AnthroVLA由三层组成：S1（语言条件VLA，预测四个末端位姿的动作块）、A-RTC（执行器，在预测时的身体坐标系中执行每个块并无缝衔接）、S0（稀疏关键点运动跟踪器，把四个末端目标翻译成全身运动）。下面按数据流从输入讲到输出。

*输入输出一览*

| 环节 | 输入 | 输出 |
| --- | --- | --- |
| S1 | 头/腕相机图像、语言指令、最近4个关键帧的末端位姿与手部状态历史 | 20个关键帧的动作块：四末端位姿、手部指令、平面骨盆位姿σ |
| A-RTC | 动作块、锚点A_k、腿部里程计位姿T_n、已承诺前缀 | 每个控制步的插值目标X*_{n+δ} |
| S0 | 四末端目标（未来控制步δ∈{0,1,2,3,4,25}）、本体感知 | PD关节目标q*_n；腕部另加PI补偿 |

**从输入到输出的操作步骤**

1. **S1预测动作块**：S1以Qwen3.5-2B为视觉语言骨干编码图像与指令，接一个GR00T N1.7架构的流匹配扩散Transformer动作头，输出H=20个关键帧（间隔s=3控制步，跨1.2秒）。每帧是a=({X_e}, h, σ)，其中X_e是四个末端位姿（旋转用连续6D表示），h是手部指令，σ是相对锚点的平面骨盆位姿。S1在约50,000小时自中心人类视频上预训练（动作是手部），再在G1遥操作与人类动捕上微调（此时才学踝部与σ）。
2. **A-RTC在锚点系中执行**：每个块在其预测时的身体坐标系A=ν(T_{n0})（重力对齐、位于地面投影、朝向与T一致）中解码，直到被替换。每个控制步用腿部里程计得到T_n，把插值后的目标X*_{n+δ}=A_k·r^k(j+δ)送给S0。锚点固定是关键：若改在当前身体系解码，身体运动会把目标带着走，机器人停不下来。
3. **已承诺前缀衔接下一块**：当前块执行到密集索引u时，取即将执行的P=5个关键帧，用(A_{k+1}^{-1}A_k)重表达为新块的锚点系，作为新块的前P个关键帧硬约束（训练时也随机给前m个关键帧干净真值，m~U{0,…,⌊0.3H⌋}，且m=0概率0.25）。新块在观测后d=3个关键帧（约140 ms）接管，从当前块已到达的位置继续，不重复也不丢失运动。
4. **S0跟踪四个末端**：S0是在4,000多小时人类运动（重定向到G1）上一次性训练的行为基础模型，训练时用八种稀疏命令模式，部署时用四末端模式。它接收未来控制步δ∈{0,1,2,3,4,25}的目标与本体感知，输出PD关节目标。腕部另加任务空间PI补偿（k_I=2 s⁻¹，积分限幅8 cm与0.35 rad；k_P=0.3），经阻尼最小二乘逆雅可比映射到七个臂关节后加到PD目标上，不改变S0输出。

**公式**

```text
$a=\bigl(\{X_{e}\}_{e\in\mathcal{E}},\;h,\;\sigma\bigr)$
```

**白话：**白话解释：一个关键帧由三部分组成——四个末端执行器（双腕双踝）的位姿X_e、手部指令h、以及相对锚点的平面骨盆位姿σ。S0只跟踪X_e；σ不执行，只在A-RTC的前缀里用。

**公式**

```text
$\tilde{a}^{k+1}_{i}=\bigl(A_{k+1}^{-1}A_{k}\bigr)\cdot a^{k}_{i_{0}+i},\qquad i=0,\dots,P-1$
```

**白话：**白话解释：新块k+1的前P个关键帧，是把旧块k中即将执行的那P个关键帧，从旧锚点A_k重表达为新锚点A_{k+1}。这样两个块在交接处说的是同一段运动，只是换了参考系。

> **贯穿例子：Rubbish任务中走向垃圾桶并踩踏板**
>
> 机器人从起点走向垃圾桶。S1在某个观测时刻预测一个20关键帧的块，锚点A_k是此刻的身体系。执行中机器人边走边推理，约140 ms后新块到达；此时旧块已执行到第u个密集索引，A-RTC把旧块接下来5个关键帧重表达进新锚点A_{k+1}，新块从旧块已到达的位置接管，机器人不停顿。腿部里程计只读IMU与关节编码器，一个块内误差中位数约0.5%，训练标签也用同一里程计，所以漂移在锚点系中抵消。到达垃圾桶前，S1的踝部目标让脚落在踏板位置，S0负责平衡与其余关节；腕部PI补偿修正抓瓶时的稳态偏差。整个过程中，若把锚点改到当前身体系，目标会随身体移动，机器人停不下来；若换用更精确但不同的定位，训练与部署的漂移不再抵消，停点会偏离。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在真实Unitree G1上进行：每个方法每个任务跑20次真机试验，物体与起点位置在±20 cm内沿同一随机列表变化，方法按块交错运行以排除电池与地面磨损偏差；操作员判定成功，摔倒计失败，无时间限制。仿真部分在MuJoCo闭环中进行，用65条留出示范，块到达延迟按真机测量值设定。

*表1：真机成功率（每任务20次试验；所有策略共享微调，均用A-RTC与S0）*

| 方法 | Rubbish | Curtain | Wardrobe | Chair | 均值 | Chain |
| --- | --- | --- | --- | --- | --- | --- |
| GR00T N1.7 | 70% | 85% | 60% | 75% | 72.5% | 10% |
| Qwen3.5, random head | 35% | 80% | 20% | 55% | 47.5% | 0% |
| AnthroVLA (ours) | 75% | 90% | 70% | 95% | 82.5% | 40% |

AnthroVLA各任务成功率70–95%，均值82.5%。Chain（10个子目标串联）在20次中完成8次，接近四任务独立失败时的期望45%，说明串联几乎不增加失败；GR00T N1.7的Chain为10%，低于其27%的独立期望。自中心预训练把均值从47.5%提到82.5%（同一Qwen3.5骨干、随机动作头 vs 预训练动作头），这是Q2的直接对照。运动平滑性方面（表5）：真机上AnthroVLA的腕部jerk为155 m/s³，低于人类遥操作的621 m/s³；关节jerk 373 vs 544 rad/s³；停顿1.5 vs 3.3次/分钟；SPARC与LDLJ均更高。A-RTC的块间过渡比在仿真为0.96、真机为0.92（接近1表示过渡与块内一样平滑），而其他执行器为9.7–11.1，即过渡跳变约大十倍。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持真机成功率与Chain结果；S2支持自中心预训练对均值的提升；S3支持A-RTC过渡平滑性与其他执行器的对比。

> **读数字前先看条件**
>
> 真机成功率来自每任务20次、物体与起点±20 cm随机、操作员判定、无时间限制的设定；Chain的40%是8/20。仿真表2/表3/表4的数字来自65条留出示范或数字孪生，且表3的策略是在更早、更小的数据采集上微调的，论文明确说“the table compares methods and does not predict real-robot rates”。表5的仿真部分是开环回放示范作为计划，真机部分才是闭环。定位一致性实验（图5）用的是回放示范作为计划，S1训练用L标签。跨论文比较需与其他篇的证据对照后再进行。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **自中心预训练（Q2）** ｜ 状态：已报告
  - 设置：同一Qwen3.5骨干与微调数据，比较随机动作头 vs 自中心预训练动作头；另在数字孪生中用同一886条机器人示范微调两次，仅初始化不同
  - 结果：真机均值47.5%→82.5%，Chain 0%→40%；数字孪生中无预训练时34次里26次碰到瓶子但从未抬起，有预训练时18次抬起、16次搬到桶、4次投入
  - 判断：自中心预训练对腕部目标与任务成功有显著贡献
- **A-RTC vs 其他执行器（Q3）** ｜ 状态：已报告
  - 设置：闭环仿真65条留出示范，同一检查点，比较Synchronous、Asynchronous、Re-anchored RTC与A-RTC
  - 结果：过渡p95：A-RTC 10.6 mm，其他105–123 mm；过渡比0.96 vs 9.7–11.1；关节jerk 81 vs 174–222 rad/s³
  - 判断：只有A-RTC在行走中无跳变地衔接块
- **共享里程计（一致性 vs 精确性）** ｜ 状态：已报告
  - 设置：训练标签与部署使用同一腿部里程计L，或部署用0.6L（平移缩放0.6）、丢弃支撑切换增量、或用仿真真值
  - 结果：0.6L部署：停点偏差+344 mm、误差416 mm、里程计误差-41.5%；丢弃切换增量：+21 mm/56 mm；真值部署：-17 mm/47 mm；完整A-RTC：+2 mm/54 mm
  - 判断：训练与部署里程计一致比精确更重要；更精确但不同的估计器反而破坏抵消
- **固定锚点** ｜ 状态：已报告
  - 设置：把锚点重对齐到过渡时测得的位姿，或改在当前身体系解码
  - 结果：重对齐：过渡p95 105 mm、比9.7、停顿2.4/min；当前体系解码：过渡475 mm、比37.2、腕jerk 214 m/s³，65次中39次停不下来（A-RTC为2次）
  - 判断：锚点必须固定在预测时的身体系；看似修正漂移的重对齐反而破坏块与观测的对应
- **已承诺前缀** ｜ 状态：已报告
  - 设置：去掉前缀，或复制前缀但不做SE(2)重锚定
  - 结果：无前缀：过渡116 mm、比11.1；不重锚定：停点偏差+443 mm、误差519 mm、航向误差52°（完整A-RTC为19°）
  - 判断：前缀保证块间一致，且必须在新锚点系中重表达
- **同步过渡** ｜ 状态：已报告
  - 设置：按关键帧对齐进入新块；在测量延迟下与一半块延迟3–10步时比较
  - 结果：测量延迟下过渡比仅升至1.19；一半块迟到时跳变从55 mm翻倍到116 mm，65次中60次跳变更大
  - 判断：同步过渡在块迟到时关键；正常延迟下影响小
- **线性插值 vs 阶梯保持** ｜ 状态：已报告
  - 设置：关键帧之间用线性插值或阶梯保持
  - 结果：阶梯保持使关节jerk从81升到238 rad/s³（表4中为65.6 vs 44.6 m/s³腕jerk）
  - 判断：插值是必要的，否则产生约17 Hz的阶梯
- **接口消融（腕+踝 vs 关节命令 vs 仅腕）** ｜ 状态：已报告
  - 设置：同一计划经三种接口执行，保持A-RTC与其他不变；93条留出示范开环回放，另在数字孪生中由S1驱动
  - 结果：关节命令（IK）：93次中8次摔倒，腕跟踪误差112 vs 39 mm，关节jerk升79%，数字孪生中从未抬起瓶子或开门；仅腕：停点误差65 vs 48 mm，数字孪生中抬瓶28/102 vs 49/102
  - 判断：四末端接口让S0在保持平衡与类人协调的同时实现手与脚的计划
- **推理延迟鲁棒性** ｜ 状态：已报告
  - 设置：仿真中每块固定延迟200–560 ms，分别测执行器（44条示范开环）与S1闭环（93条留出示范）
  - 结果：执行器：A-RTC过渡跳变保持普通关键帧水平，重锚定RTC在560 ms时达359 mm、停点误差763 mm、2次摔倒；S1闭环：P=5覆盖240 ms、P=6覆盖300 ms时过渡跳变为0，超出后停点仍33–41 mm vs 重锚定78–119 mm
  - 判断：前缀长度决定可精确吸收的延迟；超出后行走仍较准确
- **S0跟踪精度对比** ｜ 状态：已报告
  - 设置：与ScaleBFM发布检查点在官方测试集（93,184运动-模式对）与82条留出G1示范上比较
  - 结果：官方测试集所有指标显著改善；留出示范末端误差降8.1 mm与2.6°，95分位降17.8 mm，关节jerk降5%
  - 判断：S0作为运动先验的跟踪质量优于对比检查点
- **S0任务特定重训练消融** ｜ 状态：未报告
  - 设置：材料未提供S0在任务数据上重训练或不重训练的对照实验
  - 结果：材料未报告
  - 判断：无法判断S0任务无关性对成功的定量贡献
- **腕部PI补偿消融** ｜ 状态：材料缺失
  - 设置：材料给出闭环仿真中补偿前后腕部误差（40→21 mm，5.3°→3.0°），但未给出去掉补偿对任务成功率的对照
  - 结果：仅报告误差改善，未报告任务成功率对照
  - 判断：补偿对跟踪误差有效，对任务成功的贡献未量化

消融的整体图景是：A-RTC的四个组成部分（共享里程计、固定锚点、已承诺前缀、同步过渡）各自对应一种可预测的失败模式，去掉任一项都会在仿真中复现论文§3.4预言的失效。其中“一致性而非精确性”是最反直觉的结论：部署用0.6L（误差40–47%）但训练同源时停点误差416 mm，而部署用精确的L但训练用0.6L时误差267–363 mm；数字孪生中抬瓶次数7 vs 49 vs 42（缩放/共享/真值）。接口消融说明四末端是“手与脚的计划”与“平衡与类人协调”之间的最小接口：关节命令让IK替S0决定肘膝骨盆，导致摔倒与任务失败；仅腕则丢失计划脚落点。

**论文自述局限（据材料）**

- 材料未明确列出独立的“Limitations”章节；以下为论文正文中自述的边界条件：A-RTC的连续性依赖训练与部署使用同一里程计，换用不同估计器会破坏抵消。
- 已承诺前缀长度P决定可精确吸收的推理延迟（P=5约240 ms，P=6约300 ms），超出后虽仍较准确但不再精确衔接。
- S1的踝部目标与σ只在微调阶段从直接测量踝部的数据学习；自中心预训练数据中脚部多为视频估计，未用作动作标签。
- 真机评估为每任务20次、四个任务加串联，物体与起点变化范围±20 cm；论文未报告更大规模或更多任务的结果。
- 数字孪生中的任务成功率对照使用更早、更小的数据采集微调的策略，论文明确说不能预测真机成功率。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 把S1的输出限制为双腕+双踝四个末端位姿加手部指令，S0用一次性训练的人类运动先验生成其余全身运动，可在真机Unitree G1上完成四个移动操作任务，均值成功率82.5%。
- 自中心人类视频预训练把均值成功率从47.5%提到82.5%，Chain从0%提到40%。
- A-RTC在预测时的身体系中执行每个块，使块间过渡与块内一样平滑（仿真比0.96、真机0.92），其他执行器过渡跳变约大十倍。
- 定位只需训练与部署一致而非精确：共享的腿部里程计即使误差40–47%也能抵消，换用更精确但不同的估计器反而使停点偏离267–363 mm。
- 真机上AnthroVLA的运动比人类遥操作同一机器人更平滑（腕jerk 155 vs 621 m/s³，停顿1.5 vs 3.3次/分钟）。

**结论成立的条件**

- 任务约束能由手-物接触与脚落点表达；若任务需要全身姿态的精细约束，四末端接口可能不足（材料未测试此类任务）。
- 训练标签与部署使用同一腿部里程计，且每个块在其预测锚点系中解码。
- 推理延迟落在已承诺前缀覆盖范围内（P=5约240 ms，P=6约300 ms）；真机实测块到达139 ms。
- S0在4,000多小时人类运动上训练后冻结，不针对任务重训练；腕部PI补偿用于弥补S0的稳态跟踪偏差。
- 真机结果基于每任务20次、±20 cm位置变化、操作员判定、无时间限制的设定。

**仍不确定或未覆盖的部分**

- S0任务无关性对成功的定量贡献：材料未报告S0在任务数据上重训练的对照。
- 腕部PI补偿对任务成功率的贡献：材料只报告跟踪误差改善，未报告去掉补偿的成功率对照。
- 更长时程、更多任务、更大位置变化范围下的表现：材料未报告。
- 定位一致性结论在真机长距离行走中的表现：图5与表4的一致性实验主要在仿真回放中进行，真机长走未单独报告。
- 与其他同方向工作的比较：需与其他篇的证据对照后再比较，本篇材料不足以给出统一排名。

> **带走一句话**
>
> AnthroVLA的类人全身智能来自三件事的组合：只规划身体与世界交互的四个点、用一个可复用的类人运动先验补全其余身体、以及在预测时的坐标系中执行动作块并保持训练部署定位一致——三者缺一，运动就会跳、停或偏。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 表1 — “AnthroVLA (ours) | 75% | 90% | 70% | 95% | 82.5% | 40%” 支持：AnthroVLA在四个真机任务上的成功率与Chain结果
- **[S2]** §4.3 第2段 — “Egocentric pretraining raises the mean success rate from 47.5% to 82.5%, above the 72.5% of GR00T N1.7” 支持：自中心预训练对均值成功率的提升
- **[S3]** §4.4 表2 — “A-RTC (ours) | ✓ | ✓ | 1.6 | 10.6 | 0.96 | 81 | -2.48” 支持：A-RTC在仿真中的过渡平滑性与关节jerk
- **[S4]** §4.4 表4 — “Shared odometry | Leg odometry scaled by $0.6$ at deployment | +344 | 416 | -41.5 | 10.7 | 0.96 | 1.6 | 58.2” 支持：部署里程计与训练不一致时停点大幅偏离，即使过渡仍平滑
- **[S5]** §4.4 表4 — “Fixed anchor | Anchor re-aligned to measured pose | +46 | 68 | -0.5 | 105 | 9.7 | 2.4 | 59.7” 支持：重对齐锚点破坏块与观测对应，过渡跳变增大十倍
- **[S6]** §4.4 表4 — “Committed prefix | No prefix | -35 | 48 | -1.3 | 116 | 11.1 | 1.3 | 67.6” 支持：去掉已承诺前缀导致过渡跳变
- **[S7]** §4.5 表5 — “A-RTC (ours) | 373 | 155 | 0.92 | -2.75 | -17.05 | 1.5” 支持：真机上AnthroVLA的平滑性指标
- **[S8]** §4.5 表5 — “Human teleoperation | 544 | 621 | – | -3.22 | -19.00 | 3.3” 支持：人类遥操作同一机器人的平滑性对照
- **[S9]** §4.4 表3 — “AnthroVLA (ours) | 49/102 | 48/102 | 8/102 | 45/69 | 5/69” 支持：数字孪生中A-RTC与四末端接口的任务阶段达成数
- **[S10]** §4.4 表3 — “Joint command (IK) | 0/34 | 0/34 | 0/34 | 0/23 | 0/23” 支持：关节命令接口在数字孪生中从未完成任务阶段
- **[S11]** §4.4 表3 — “Wrists only | 28/102 | 26/102 | 8/102 | 43/69 | 3/69” 支持：仅腕接口抬瓶次数低于四末端接口
- **[S12]** §3.1 公式(1) — “$a=\bigl(\{X_{e}\}_{e\in\mathcal{E}},\;h,\;\sigma\bigr),$” 支持：动作表示：四末端位姿、手部指令与平面骨盆位姿
- **[S13]** §3.4 公式(3) — “$\tilde{a}^{k+1}_{i}=\bigl(A_{k+1}^{-1}A_{k}\bigr)\cdot a^{k}_{i_{0}+i},\qquad i=0,\dots,P-1,$” 支持：已承诺前缀在新锚点系中的重表达
- **[S14]** §3.3 腕部补偿段 — “this compensation reduces the mean wrist position error from 40 to 21 mm and the mean orientation error from 5.3∘ to 3.0∘, without affecting the feet.” 支持：腕部PI补偿对跟踪误差的改善
- **[S15]** §4.4 一致性段 — “With a shared odometry, the robot stops 49 and 97 mm from the demonstrator, although the odometry error of $0.6\,$ L is 40–47% against at most 1.3% for L.” 支持：共享里程计即使误差大也能抵消，支持一致性而非精确性
- **[S16]** §4.4 一致性段 — “With different odometries, it misses by 267–363 mm, even when it is deployed with the accurate L.” 支持：训练部署里程计不一致时，即使部署用精确估计器也偏离
- **[S17]** §4.1 协议段 — “Each method runs 20 real trials per task. Object and start positions vary within $\pm 20$ cm along one randomized list shared by all methods” 支持：真机实验的样本量与位置变化条件
- **[S18]** §4.4 表3 说明 — “These policies are fine-tuned on an earlier, smaller data collection (App. 9.1), so the table compares methods and does not predict real-robot rates.” 支持：表3数字不能外推为真机成功率
- **[S19]** §4.2 第2段 — “It completes the chain of ten sub-goals in 8 of 20 trials, close to the 45% expected if the four tasks failed independently, so chaining adds almost no failure.” 支持：Chain结果与独立失败期望的对比
- **[S20]** §4.4 表4 — “Fixed anchor | Decoded in the current body frame | -180 | 251 | -7.3 | 475 | 37.2 | 0.7 | 214” 支持：在当前身体系解码导致巨大过渡跳变与腕jerk
- **[S21]** §4.4 表4 — “Committed prefix | Prefix not re-anchored in SE(2) | +443 | 519 | -30.6 | 336 | 23.7 | 1.5 | 151” 支持：复制前缀但不重锚定导致停点大幅偏离
- **[S22]** §4.4 表4 — “Synchronized transition | Keyframe-aligned entry | +2 | 53 | -0.6 | 12.7 | 1.19 | 1.9 | 44.5” 支持：测量延迟下关键帧对齐进入的过渡比
- **[S23]** §4.4 表4 下半 — “Synchronized transition | Keyframe-aligned entry | -12 | 46 | -1.0 | 116 | 10.7 | 1.7 | 52.0” 支持：一半块迟到时关键帧对齐进入的跳变翻倍
- **[S24]** §4.4 表4 — “– | Step-wise hold instead of interpolation | +2 | 51 | -0.6 | 71.3 | 0.95 | 1.3 | 65.6” 支持：阶梯保持替代插值使过渡跳变增大
- **[S25]** §4.5 表5 仿真部分 — “A-RTC (ours) | 72 | 245 | 0.85 | -2.67 | -17.46 | 3.8” 支持：仿真开环中A-RTC不增加计划粗糙度
- **[S26]** §4.5 表5 仿真部分 — “Re-anchored RTC | 173 | 245 | 9.4 | -2.67 | -17.46 | 4.2” 支持：重锚定RTC在过渡处移动全身，关节jerk升高
- **[S27]** §4.5 表5 仿真部分 — “Synchronous | 194 | 854 | 6.4 | -3.55 | -17.99 | 3.5” 支持：同步执行在每次过渡停顿，腕jerk升高
- **[S28]** §4.5 第3段 — “Executing the same plans as whole-body joint targets from inverse kinematics, which chooses elbows, knees and pelvis without knowing how a body balances while it walks, makes 8 of 93 episodes fall and raises the joint jerk by 79%” 支持：关节命令接口导致摔倒与关节jerk升高
- **[S29]** §4.5 第3段 — “Sending only the wrists keeps the robot standing but loses the planned foot placement, and S1 lifts the bottle in 28 instead of 49 of 102 episodes.” 支持：仅腕接口丢失计划脚落点，抬瓶次数下降
- **[S30]** §4.3 第2段 — “Without it, the policy touches the bottle in 26 of 34 episodes but never lifts it, and it never opens the wardrobe door or the curtain.” 支持：数字孪生中无自中心预训练时无法抬起瓶子或开门
- **[S31]** §4.3 第2段 — “With it, the policy lifts the bottle in 18 episodes, carries it to the bin in 16 and drops it in 4, and opens the curtain in 4 of 24.” 支持：数字孪生中有自中心预训练时的阶段达成数
- **[S32]** §4.4 一致性段 — “S1 behaves the same way: it stops 54 mm from the demonstrator with L and 416 mm with $0.6\,$ L, and in the digital twin it lifts the bottle in 7 instead of 49 of 102 episodes.” 支持：S1在里程计不一致时停点偏离且任务阶段达成骤降
- **[S33]** §4.4 一致性段 — “deploying S1 with the simulator’s ground truth, from which L deviates by a median of 0.5%, changes the stop error only from 54 to 47 mm.” 支持：部署用真值（与训练不同）只小幅改变停点误差
- **[S34]** §3.4 定位段 — “its median in simulation is 0.5% of the distance.” 支持：腿部里程计在仿真中一个块内的误差中位数
- **[S35]** §3.4 连续性段 — “On the robot, a chunk arrives about 140 ms after its observation, within $d=3$ keyframes; we use $P=5$ , and each chunk executes for about $0.8$ s.” 支持：真机块到达延迟与前缀长度设定
- **[S36]** §3.2 预训练段 — “Pretraining uses about 50,000 hours of egocentric human video, with the hand components of Eq. (1) as actions” 支持：S1预训练数据规模与动作定义
- **[S37]** §3.3 首段 — “It is trained once, on over 4,000 hours of human motion retargeted to the G1, and never sees task data.” 支持：S0一次性训练、任务无关
- **[S38]** §4.1 任务段 — “Each task starts with a walk to the object, and a trial succeeds when all sub-goals are reached in order.” 支持：任务成功标准
- **[S39]** §4.1 硬件段 — “We use a Unitree G1 (29 DoF) with BrainCo Revo2 hands, an OAK-D Pro W camera on the head and an OAK-1 W on each wrist.” 支持：真机硬件配置
- **[S40]** §4.1 数据段 — “S1 is pretrained on five egocentric datasets, Mecka [38], EgoStandard [30], EgoPro [29], EgoDex [21] and Nymeria [37], and fine-tuned on G1 teleoperation and human motion capture” 支持：预训练与微调数据来源
- **[S41]** §4.4 表2 真机部分 — “A-RTC (ours) | ✓ | ✓ | 1.5 | 9.2 | 0.92 | 373 | -2.75” 支持：真机上A-RTC的过渡比与关节jerk
- **[S42]** §4.4 表2 仿真部分 — “Synchronous | ✓ | – | 2.1 | 123 | 10.8 | 197 | -2.85” 支持：同步执行在仿真中的过渡跳变
- **[S43]** §4.4 表2 仿真部分 — “Asynchronous | ✓ | – | 1.3 | 116 | 11.1 | 222 | -2.66” 支持：异步执行在仿真中的过渡跳变
- **[S44]** §4.4 表2 仿真部分 — “Re-anchored RTC | – | ✓ | 2.4 | 105 | 9.7 | 174 | -2.55” 支持：重锚定RTC在仿真中的过渡跳变
- **[S45]** §4.4 表4 首行 — “– | Full A-RTC | +2 | 54 | -0.5 | 10.6 | 0.96 | 1.6 | 44.6” 支持：完整A-RTC的停点偏差、误差与过渡指标
- **[S46]** §4.4 表4 — “Shared odometry | Stance-switch increment dropped | +21 | 56 | -3.7 | 10.6 | 0.99 | 2.0 | 45.7” 支持：丢弃支撑切换增量导致里程计欠测与停点偏差
- **[S47]** §4.4 表4 — “Shared odometry | Simulator ground truth at deployment | -17 | 47 | 0.0 | 10.6 | 0.98 | 1.5 | 43.5” 支持：部署用真值时停点误差小幅变化
- **[S48]** §4.4 表4 下半 — “– | Full A-RTC | -4 | 57 | -0.7 | 54.9 | 5.1 | 1.7 | 46.7” 支持：一半块迟到时完整A-RTC的过渡跳变
- **[S49]** §4.4 表3 — “Synchronous | 18/102 | 18/102 | 0/102 | 39/69 | 0/69” 支持：同步执行在数字孪生中的阶段达成数
- **[S50]** §4.4 表3 — “Asynchronous | 27/102 | 24/102 | 0/102 | 26/69 | 0/69” 支持：异步执行在数字孪生中的阶段达成数
- **[S51]** §4.4 表3 — “Re-anchored RTC | 30/102 | 30/102 | 7/102 | 48/69 | 3/69” 支持：重锚定RTC在数字孪生中的阶段达成数
- **[S52]** §4.5 表5 仿真部分 — “Plans without chunks | – | 245 | – | -2.69 | -17.45 | 3.8” 支持：无分块计划的参考平滑性
- **[S53]** §4.5 表5 真机部分 — “Human, motion capture | – | 426 | – | -5.36 | -18.06 | –” 支持：人类动捕参考的平滑性
- **[S54]** §4.2 第2段 — “As Table 1 shows, AnthroVLA succeeds in 70–95% of the trials of each task and in 82.5% on average.” 支持：各任务成功率范围与均值
- **[S55]** §4.2 第2段 — “GR00T N1.7, in contrast, completes the chain in 10% of the trials, below the 27% expected.” 支持：GR00T N1.7的Chain结果低于独立期望
- **[S56]** §4.3 第1段 — “The three policies of Table 1 share the fine-tuning data of Sec. 3.2, the training steps and the normalization, and differ in what precedes fine-tuning.” 支持：表1三种策略的对照条件
- **[S57]** §4.3 第1段 — “GR00T N1.7 [41] has its own vision-language backbone, is pretrained on robot data and about 20,000 hours of egocentric human video” 支持：GR00T N1.7的预训练条件
- **[S58]** §4.3 第1段 — “The second policy is the Qwen3.5 backbone of S1 with a randomly initialized action head, and AnthroVLA adds egocentric pretraining to it, so the last two isolate its effect.” 支持：随机动作头与预训练动作头的隔离对照
- **[S59]** §4.4 表2 说明 — “Top: simulation, 65 held-out demonstrations. Bottom: real robot, 196 development runs of the four tasks.” 支持：表2的仿真与真机样本量
- **[S60]** §4.4 表3 说明 — “Episodes reaching each stage, summed over three runs; the joint command was run once.” 支持：表3的统计方式
- **[S61]** §4.4 表4 说明 — “A-RTC ablations in closed-loop simulation, 65 held-out demonstrations of the four tasks, same checkpoints, delays as measured on the robot.” 支持：表4的消融设置
- **[S62]** §4.4 表4 说明 — “Bottom: half of the chunks 3–10 steps late.” 支持：表4下半的迟到设定
- **[S63]** §4.5 表5 说明 — “Top: simulation, open loop, same plans, wrists as commanded. Bottom: real world, AnthroVLA in closed loop on the runs of Table 2.” 支持：表5的仿真开环与真机闭环条件
- **[S64]** §4.5 第2段 — “In simulation, A-RTC adds no roughness to the plans: its wrist jerk, SPARC, LDLJ and pauses equal those without chunks, and its transitions are smoother than the motion within a chunk, with a ratio of 0.85.” 支持：仿真中A-RTC不增加计划粗糙度
- **[S65]** §4.5 第2段 — “Re-anchored RTC also follows the plans within each chunk, but it shifts the whole body at every transition, with a ratio of 9.4, and raises the joint jerk from 72 to 173 rad/s3.” 支持：重锚定RTC在过渡处移动全身
- **[S66]** §4.5 第2段 — “Synchronous execution stops at every transition, raising wrist jerk from 245 to 854 m/s3.” 支持：同步执行在过渡处停顿
- **[S67]** §4.5 第3段 — “On the real robot, AnthroVLA is smoother than human teleoperation on every metric.” 支持：真机上AnthroVLA比人类遥操作更平滑
- **[S68]** §4.5 第3段 — “It lowers the wrist jerk from 621 to 155 m/s3 and the joint jerk from 544 to 373 rad/s3, pauses 1.5 instead of 3.3 times per minute, and has a higher SPARC and LDLJ.” 支持：真机平滑性指标的具体对比
- **[S69]** §4.5 第3段 — “Motion capture, at 426 m/s3, is only a reference.” 支持：人类动捕仅作参考
- **[S70]** §4.5 第3段 — “with these targets, S1 never lifts the bottle or opens the wardrobe door in the digital twin (Table 3).” 支持：关节命令接口在数字孪生中从未完成任务阶段
- **[S71]** §4.5 第3段 — “Letting S1 place the hands and feet and S0 move the body keeps the motion stable and smooth.” 支持：四末端接口保持稳定与平滑
- **[S72]** §5 结论 — “On a Unitree G1, AnthroVLA succeeds in 82.5% of the trials, against 47.5% without egocentric pretraining, and moves more smoothly than under teleoperation.” 支持：结论段对主要结果的概括
- **[S73]** §3.4 连续性段 — “The robot thus never waits for inference, and since consecutive chunks agree over the prefix, a transition looks like any other keyframe.” 支持：前缀衔接使过渡与普通关键帧无异
- **[S74]** §3.4 定位段 — “To keep deployment lightweight, we use no SLAM or other external localization and localize the pelvis with a stance-foot leg odometry that uses only the IMU and the joint encoders.” 支持：A-RTC只用IMU与关节编码器的腿部里程计
- **[S75]** §3.4 一致性段 — “The localization therefore needs to be consistent, not globally accurate.” 支持：定位只需一致而非全局精确
- **[S76]** §3.4 一致性段 — “Decoding in the current body frame counts the motion of the body twice, so the targets move with the body and the robot does not come to rest.” 支持：当前体系解码导致目标随身体移动、机器人停不下来
- **[S77]** §3.4 一致性段 — “Re-aligning an arriving chunk to the latest pose appears to correct drift, but it makes the chunk inconsistent with its observation.” 支持：重对齐锚点破坏块与观测的一致性
- **[S78]** §3.2 策略段 — “The policy consists of a vision-language backbone initialized from Qwen3.5-2B [45], which encodes $I_{n}$ and $\ell$, and a flow-matching diffusion-transformer action head with the architecture of GR00T N1.7 [41]” 支持：S1的骨干与动作头架构
- **[S79]** §3.2 微调段 — “For the robot data, $T_{n}$ is obtained from the same leg odometry that runs at deployment, as A-RTC requires” 支持：训练标签与部署使用同一腿部里程计
- **[S80]** §3.2 预训练段 — “Human data that record the feet, such as Nymeria [37], are used for their hands only, because in most human datasets the feet are estimated from video and are too inaccurate to serve as action labels” 支持：自中心预训练只用人类手部数据，踝部在微调阶段学习
- **[S81]** §3.1 动作表示段 — “S1 predicts chunks $a_{0:H}$ of $H=20$ keyframes spaced $s=3$ control steps apart, which span $1.2$ s.” 支持：动作块的规模与时间跨度
- **[S82]** §3.1 动作表示段 — “S0 tracks only $\{X_{e}\}$, whereas $\sigma$ is never executed and is used at deployment only in the prefix of A-RTC.” 支持：σ不执行，只用于A-RTC前缀
- **[S83]** §3.3 腕部补偿段 — “S0 tracks the wrist targets only approximately, which can be insufficient for precise grasping.” 支持：S0腕部跟踪近似，需要补偿
- **[S84]** §3.3 腕部补偿段 — “We therefore apply a task-space proportional-integral controller to the error of each wrist, map its output to the arm joints, and add it to their PD targets, leaving the output of S0 unchanged.” 支持：腕部PI补偿的做法
- **[S85]** §3.4 连续性段 — “Chunk $k{+}1$ starts with a committed prefix, the $P$ keyframes of chunk $k$ about to run, re-expressed in its own anchor,” 支持：已承诺前缀的定义
- **[S86]** §3.4 连续性段 — “Since inference takes up to $d$ keyframes, chunk $k{+}1$ takes over $d$ keyframes after its observation, and in a synchronized transition it replaces chunk $k$ at the point that chunk $k$ has then reached.” 支持：同步过渡的接管时机
- **[S87]** §4.1 仿真段 — “Executors and odometries are compared in closed-loop MuJoCo simulation with the same S0, where the walk can be measured exactly.” 支持：仿真比较的设置
- **[S88]** §4.1 仿真段 — “Replaying the demonstrations themselves as plans, instead of running S1, isolates the executor.” 支持：回放示范作为计划以隔离执行器
- **[S89]** §4.1 指标段 — “The transition jump is the second difference of the commanded wrist and ankle positions when a new chunk takes over; we report its 95th percentile in mm and its ratio to all other control steps, so that a ratio near 1 means a smooth transition.” 支持：过渡跳变指标的定义
- **[S90]** §4.1 指标段 — “Pauses counts, per minute, the intervals of at least 0.2 s in which the wrist speed stays below 20% of its median over 4 s.” 支持：停顿指标的定义
- **[S91]** §4.1 指标段 — “For smoothness, following the minimum-jerk model [14], we report the RMS joint jerk of the arms, the wrist jerk relative to the pelvis and, to compare robots with humans, the SPARC [1] and LDLJ [20] of the wrist speed.” 支持：平滑性指标的定义
- **[S92]** §4.4 表2 说明 — “Anch.: chunk placed at the pose of its image; Prefix: chunk starts with the motion about to run.” 支持：表2中锚定与前缀两列的含义
- **[S93]** §4.4 表4 说明 — “Stop bias: signed distance past the demonstrator’s final stance, median; stop error: median magnitude.” 支持：表4停点偏差与误差的定义
- **[S94]** §4.4 表4 说明 — “Odometry error: error of the deployment odometry along the walk against the simulator, relative to the distance walked, median (negative: under-measured).” 支持：表4里程计误差的定义
- **[S95]** §4.4 表4 说明 — “Bottom: half of the chunks 3–10 steps late.” 支持：表4下半的迟到设定
- **[S96]** §4.4 表4 说明 — “A-RTC ablations in closed-loop simulation, 65 held-out demonstrations of the four tasks, same checkpoints, delays as measured on the robot.” 支持：表4的消融设置
- **[S97]** §4.4 表4 说明 — “A-RTC ablations in closed-loop simulation, 65 held-out demonstrations of the four tasks, same checkpoints, delays as measured on the robot.” 支持：表4的消融设置
- **[S98]** §4.4 表4 说明 — “A-RTC ablations in closed-loop simulation, 65 held-out demonstrations of the four tasks, same checkpoints, delays as measured on the robot.” 支持：表4的消融设置
- **[S99]** §4.4 表4 说明 — “A-RTC ablations in closed-loop simulation, 65 held-out demonstrations of the four tasks, same checkpoints, delays as measured on the robot.” 支持：表4的消融设置
- **[S100]** §4.4 表4 说明 — “A-RTC ablations in closed-loop simulation, 65 held-out demonstrations of the four tasks, same checkpoints, delays as measured on the robot.” 支持：表4的消融设置

**论文自述局限**

- 材料未明确列出独立的“Limitations”章节；论文正文自述的边界条件包括：A-RTC的连续性依赖训练与部署使用同一里程计，换用不同估计器会破坏抵消。
- 已承诺前缀长度P决定可精确吸收的推理延迟（P=5约240 ms，P=6约300 ms），超出后虽仍较准确但不再精确衔接。
- S1的踝部目标与σ只在微调阶段从直接测量踝部的数据学习；自中心预训练数据中脚部多为视频估计，未用作动作标签。
- 真机评估为每任务20次、四个任务加串联，物体与起点变化范围±20 cm；论文未报告更大规模或更多任务的结果。
- 数字孪生中的任务成功率对照使用更早、更小的数据采集微调的策略，论文明确说不能预测真机成功率。

**建议后续验证**

- 在更多任务类型（如需要精细全身姿态约束的任务）与更大位置变化范围下验证四末端接口是否仍然足够。
- 在真机长距离行走中单独验证“训练部署里程计一致”的抵消效果，而不仅依赖仿真回放。
- 报告S0在任务数据上重训练或不重训练的对照，以量化任务无关运动先验的贡献。
- 报告去掉腕部PI补偿后的任务成功率对照，以量化补偿对任务成功的贡献。
- 在更长时程、更多串联子目标下检验Chain的失败累积是否仍接近独立期望。
- 与其他同方向工作的证据对照后再比较成功率与平滑性，本篇材料不足以给出统一排名。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49157/fig-01.png)

*图 1：Figure 1 : AnthroVLA produces human-like whole-body loco-manipulation by learning only where the body interacts with the world. The policy, pretrained on egocentric human video, predicts only wrist and ankle poses, while a tracker trained on human motion moves the whole body. A-RTC executes each chunk in the frame in which it was predicted, keeping the motion continuous while walking. ｜ 出处：https://arxiv.org/html/2612.49157v1/fig_teaser.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49157/fig-02.png)

*图 2：Figure 2 : Overview of AnthroVLA. S1 predicts a chunk of end-effector targets from the images, the instruction and the state. A-RTC executes each chunk in the body frame in which it was predicted, its anchor, and passes the targets of the wrists and ankles to S0, whose policy moves the whole body while a proportional-integral term corrects each wrist. The leg odometry, which reads only the IMU and the joint encoders, provides the body pose and the state. S1 is pretrained on egocentric human video and fine-tuned on teleoperation and motion capture, whereas S0 is trained once on human motion and then frozen. Dashed lines denote training data. ｜ 出处：https://arxiv.org/html/2612.49157v1/fig_pipeline.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49157/fig-03.png)

*图 3：Figure 4 : AnthroVLA on a real Unitree G1. Key stages of three tasks, each starting with a walk to the object. Rubbish: the robot grasps the bottle, steps on the pedal to open the bin and drops the bottle in. Curtain: it opens the right side, then the left. Wardrobe: it grasps the handle, opens the door, takes out the clothes and closes the door. ｜ 出处：https://arxiv.org/html/2612.49157v1/fig_real_robot.png*

---

## 论文 B｜Dispatch Early, Keep Reviewing: Persistent False Alarms in Drone Search and Rescue

> **本篇主线：**把“派队”和“复核”拆成两个决定：计数只负责排序，复核负责确认。

- 方向：VLA
- 任务：VLA · arXiv cs.RO
- 原文链接：https://arxiv.org/abs/2612.49120v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

这篇论文处理的是无人机森林搜救里一个很具体的现实麻烦：热成像检测器会把一块晒暖的树顶、树桩或雪地泉眼反复报成“人”。无人机多看一眼，如果错误来自物体本身而不是帧间噪声，那么它每次看都会再报一次。对无人机来说，多看一眼只花几秒；对地面队来说，一次误报就是一段步行加一次现场搜索。

论文的出发点是一个被现有规则混在一起的两难：当某个候选被检测到足够多次后，到底还要不要人看它的图像，以及地面队能不能在复核结论出来之前先出发。一个“达到固定命中次数就派队”的规则同时替这两个问题做了决定。作者认为这两个决定应该分开，因为它们的代价和收益完全不同。

这篇论文值得读的地方在于，它没有只给一个调度策略，而是先用公开热成像数据量出“误报会重复”这件事有多严重，再给出一个为什么“多看几次”有证据上限的简短论证，最后把测得的重复率带进配对仿真，比较不同策略在到达时间、到达概率和无效队时上的取舍。它明确区分了哪些数字来自实测、哪些是假设。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于无人机搜救中的检测—调度决策这条线，具体任务设定是：一队无人机在森林里搜索一名失踪者，最长 120 分钟；检测器分数超过一个宽松阈值就报警，无人机随后记录该地点 24 帧后续图像；后续帧分数超过更严格阈值算一次“命中”；至少有一次命中的物体成为候选，命中数取任一序列中的最大命中数。

*任务输入、输出与成功标准*

| 要素 | 材料中的设定 |
| --- | --- |
| 输入 | 无人机检测器报警与后续帧命中记录；人工复核员对候选图像的接受/拒绝；地面队位置与可用状态 |
| 输出 | 每个候选是否派队、何时派队、是否继续复核、是否改派；最终是否到达失踪者 |
| 成功标准 | 主要结果是到达时间（120 分钟内未到达记为 120 分钟），同时报告到达概率；另报告无效队时（花在非到达步行上的队时） |
| 比较对象 | 共测试 14 种策略，核心是 review-gated、bypass、provisional、secondary review 和 combined |

论文把“复核”和“提前派队”拆成两个可独立操作的开关：bypass 是达到 m 次命中就不经复核直接派队；provisional 是达到 m 次命中可以先派队，但复核照常进行，拒绝可以撤回还在等待的候选，却不能叫回已经在路上的队。两者在相同 m 下只差“是否继续复核”，因此可以直接隔离复核的价值。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在把“重复检测”当成独立证据。搜索理论早就计算过误报接触造成的时间损失，也有工作让传感器特异性决定下一步看哪里，或让搜索者在分类不完美时做出承诺。Kriheli 等人让无人机在若干次阳性后宣布目标，但假设错误独立；Khosravi 等人给每次误报记一个固定延迟，并假设后备队总是可用。问题在于，当误报来自固定物体、会反复触发检测器时，重复命中并不是新证据；而当队伍很少时，一次误报还会推迟后面所有任务。

**前作/既有路线及其局限**

- 搜索理论中的误报接触时间损失模型：计算了误报代价，但没有处理“同一物体反复产生证据”的重复性。
- Kriheli 等人的“若干次阳性后宣布目标”规则：假设各次检测错误独立，而论文实测显示少数物体会反复命中。
- Khosravi 等人的固定误报延迟模型：假设后备队总是可用，忽略了队伍少时误报对后续任务的连锁推迟。
- 移动传感器规划中的相关视角建模：关注视角变化打破相关性，而论文测量的是视角变化很小、物体本身持续触发的情形。
- 应急服务中“先核实还是先派出”的既有讨论：提出了问题，但没有把会重复证据的假任务与“途中到达的复核结论”放进同一个队列模型。

> **缺口一句话**
>
> 现有规则用命中次数同时决定“是否派队”和“是否还要人看”，但重复命中来自固定物体时并不能确认目标；论文要补的正是把这两个决定拆开，并量化各自值多少。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

作者选择改“决策结构”而不是改检测器或阈值。理由来自一个简短的上界论证：如果有一部分比例为 w 的误报物体与人的命中率相同，那么无论看多少帧，任何命中/未命中记录把“是人”的赔率放大的倍数都不超过 1/w。在实测率下 w=0.072，上限约 13.9；24 帧里两次命中只把赔率放大 4.3 倍，六次是 10.6 倍。也就是说，继续加帧数会逼近天花板但永远越不过去。

> **改动逻辑**
>
> 既然计数只能排序、不能确认，那就让计数负责“可逆的提前出发”，让复核负责“确认”。提前派队的错误代价只是已经出发的那段路，复核继续运行还能撤回等待中的候选；而把复核去掉，误报就获得了对队伍的不可撤回的占用权。

> **借力点、代价与适用边界**
>
> 借力点是复核提供了一种不重复检测器错误的证据来源：在假设复核员错误率下，一次复核把赔率放大 0.90/0.07=12.9 倍，接近无限次观看的上限。代价是复核本身占用时间，且提前派队会增加对误报的无效出行。适用边界是“人部分被遮挡”的情形：当人的命中率假设为 0.454（开阔地）时，与人类似持久的误报期望数降到 0.2，计数才可能接近确认。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分两层：先用公开热成像飞行数据测量误报的物体级重复率，再把这些率带进配对搜索仿真，比较不同策略。仿真中所有策略看到相同的命中记录、同一物体得到相同复核结论，因此差异只来自策略如何处理候选。

*从输入到输出的关键设定*

| 环节 | 设定 |
| --- | --- |
| 数据 | 两套公开下视热成像飞行：第一套 4 个森林地点加 1 个开阔地；BAMBI 29 次飞行、18 个地点，分析用 14 个地点的 154 个森林物体 |
| 检测器 | YOLO11s，在第三个数据集上训练；报警阈值 0.25，后续帧命中阈值 0.6，后续帧间隔约 1 米 |
| 仿真 | 17 架无人机在 0.44 km2 森林上飞 120 分钟；事件模型回放复核员和地面队；基础情形 2 支队伍、1 名复核员每图 10 秒、误拒人概率 0.10、误接受持久误报概率 0.07 |
| 条件集 | 固定场景 900 个森林世界×4 次任务；设计设定 600 个随机抽取，每次 300 次任务 |

**操作步骤**

1. **测量物体级重复率**：在每帧上运行检测器，把物体首次分数≥0.25 作为报警，随后跟踪该地点约 1 米间隔的后续帧；后续帧分数≥0.6 记为命中。BAMBI 的 154 个森林物体经人工检查确认既不是人也不是动物。
2. **拟合重复率分布并转移**：对 154 个物体的命中率拟合 Beta 分布。经验率情形直接使用实测率；比率缩放情形把误报率缩到与人保持实测对比（计划运行中所有误报 0.10，检查过的物体 0.07）；合成压力情形给每个物体 0.44 倍于人的命中率。
3. **配对仿真回放策略**：同一份命中记录上回放不同策略：review-gated 只在接受时派队；bypass 达到 m 次命中不复核直接派队；provisional 达到 m 次命中可先派队但复核继续；secondary review 在复核门控基础上按命中排序并由第二人检查拒绝；combined 在两次命中时临时派队，按结论和命中排序，加二次复核，并把在途队伍改派到更高排名候选。
4. **计算指标并比较**：主要指标是到达时间（120 分钟未到达记 120 分钟）和到达概率；另算无效队时（花在非到达步行上的队时）和相对最佳策略的遗憾值。区间为 95% 区间。

**公式**

```text
$P_{j}(m)=1-\bigl(1-\Pr\{\mathrm{Bin}(24,r)\geq m\}\bigr)^{j}$
```

**白话：**白话解释：一个固定误报物体每帧以概率 r 触发命中，被无人机回访 j 个序列后，至少有一个序列在 24 帧里达到 m 次命中的概率。只要 r>0 且无人机不断回访、又没有复核结论把它移走，这个概率会趋近于 1。

**公式**

```text
$\Lambda(h)=\frac{\Pr(h\mid\text{person})}{\Pr(h\mid\text{false alarm})}\leq\frac{1}{w}$
```

**白话：**白话解释：Λ(h) 是任意命中/未命中记录 h 把“是人”的赔率放大的倍数。如果比例为 w 的误报物体与人的命中率相同，它们产生记录 h 的频率和人的一样，所以分母至少是 w 倍分子，倍数永远不超过 1/w。更多帧只能逼近这个上限，不能越过。

> **贯穿例子：一块晒暖的树顶**
>
> 假设某块树顶每帧以 0.121 的概率触发命中，和树下的人一样。无人机第一次报警后记录 24 帧，它可能命中两次，于是 provisional 策略让一支空闲队伍先出发；同时复核员看图像并拒绝它，候选从等待列表移除，但队伍已经在路上，只能走完这一趟。如果用的是 bypass，复核根本不会发生，这块树顶会继续留在候选列表里，下一次回访再命中两次，又派出一支队伍。论文的仿真里，在 150 个物体/km2 的经验率情形下，bypass 比 provisional 平均晚到 4.3 分钟；在 450 个物体/km2 时晚 16.4 分钟，到达概率从 72% 降到 56%。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

主结果来自 600 个设计设定，每个设定 300 次任务。策略、五个假设及其界限和评分都在任何测试森林任务仿真之前固定。表 1 给出五种策略的平均到达时间、到达概率、95 分位遗憾值和无人失踪时的无效队时。

*600 个设计设定上的结果（材料表 1）*

| 策略 | 时间（分钟） | 到达 | 遗憾 | 无效队时 |
| --- | --- | --- | --- | --- |
| Review-gated | 89.5 | 48 % | 21.1 | 33 |
| Secondary review | 87.4 | 52 % | 18.1 | 40 |
| Bypass, $m=2$ | 83.8 | 54 % | 13.9 | 117 |
| Provisional, $m=2$ | 82.1 | 57 % | 5.3 | 106 |
| Combined | 80.7 | 59 % | 1.1 | 123 |

combined 策略平均最快也最稳定：比 review-gated 快 8.8 分钟，其中大部分来自后者永远到不了的人；速度主要来自提前派队，provisional 单独就有 82.1 分钟，排序、改派和二次复核各加 0.3 到 0.7 分钟，它们更大的贡献是在不利设定里把 95 分位遗憾从 5.3 降到 1.1 分钟。代价是无效队时：无人失踪时每任务 123 队分钟对 33，复核 42 次对 23 次。

复核的价值取决于误报重复得多强、多密。在两次命中、150 个物体/km2 的经验率情形下，bypass 比 provisional 平均晚 4.3 [3.6, 5.0] 分钟；450 个物体时晚 16.4 [15.2, 17.7] 分钟，主要因为根本没有队伍到达，到达概率从 72% 降到 56%。但把帧重叠按 0.3 加权后，150 个物体时的差距缩到 1.6 [0.9, 2.2] 分钟；比率缩放情形下是 0.6 [0.3, 1.0] 分钟。

提前派队的价值主要不是省下复核时间，而是救回复核员错误拒绝的人：在 150 个物体、10 秒复核员下，provisional 比 review-gated 快 1.7 [1.0, 2.4] 分钟；如果复核员从不拒绝人，它反而慢 2.1 [1.8, 2.4] 分钟。在设计设定里，7.4 分钟收益中有 5.5 分钟来自复核员拒绝人的任务。代价是误报出行：450 个物体时 provisional 比等待慢 1.6 [0.9, 2.2] 分钟。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 这三条分别支持：combined 在 600 个设计设定上的平均表现、复核在经验率下的价值、以及提前派队收益主要来自复核员错误拒绝的人。

> **读数字前先看条件**
>
> 这些分钟数是在一个模型内比较策略，不是对真实行动的预测。人的检测率、误报密度、复核员错误率、队伍移动都是假设；只有误报重复率来自公开影像。论文明确说没有飞无人机，也没有复核员或地面队参与。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **复核的价值（bypass 对 provisional，相同 m）** ｜ 状态：已报告
  - 设置：两次命中，经验率情形，150 和 450 个物体/km2；另做帧重叠 0.3 加权和比率缩放变体
  - 结果：150 个物体时 bypass 晚 4.3 [3.6, 5.0] 分钟；450 个物体时晚 16.4 [15.2, 17.7] 分钟，到达概率 72% 降到 56%；0.3 加权下 150 个物体差距缩到 1.6 [0.9, 2.2] 分钟
  - 判断：去掉复核在误报重复强且密时明显有害；在低密度且帧重叠加权后代价变小，但 450 个物体时各变体仍在 4 到 16 分钟之间
- **提前派队的价值（provisional 对 review-gated）** ｜ 状态：已报告
  - 设置：两次命中，经验率情形，150 和 450 个物体/km2；另设复核员从不拒绝人的对照
  - 结果：150 个物体时 provisional 快 1.7 [1.0, 2.4] 分钟；复核员从不拒绝人时慢 2.1 [1.8, 2.4] 分钟；450 个物体时慢 1.6 [0.9, 2.2] 分钟
  - 判断：提前派队的收益来自救回复核员错误拒绝的人，而不是省复核时间；误报密集时收益被误报出行抵消
- **占用份额对两种收益的调节** ｜ 状态：已报告
  - 设置：按“无人失踪且两次命中即派队时误报占用的队伍时间份额”分组，600 个设计设定
  - 结果：份额低于 30% 的 343 个设定中，保留复核无收益，提前派队省 10.2 [9.5, 10.9] 分钟；份额 90% 以上的 91 个设定中，复核值 8.3 [6.9, 9.9] 分钟，提前派队无可测收益
  - 判断：两种收益随队伍忙碌程度反向移动；论文说明这些按份额的分析是在假设检验之后做的，只能定位收益不能隔离原因
- **combined 各组件贡献** ｜ 状态：已报告
  - 设置：600 个设计设定，比较 provisional 与 combined，以及排序、改派、二次复核的增量
  - 结果：provisional 82.1 分钟，combined 80.7 分钟；排序、改派、二次复核各加 0.3 到 0.7 分钟；95 分位遗憾从 5.3 降到 1.1 分钟
  - 判断：组件对平均速度贡献小，主要价值在不利设定里降低遗憾
- **二次复核的独立性** ｜ 状态：已报告
  - 设置：合成压力情形，立即二次复核，比较两名复核员独立出错与第二人重复第一人结论
  - 结果：独立出错时比 review-gated 快 4.2 分钟；第二人重复第一人时只快 0.4 分钟
  - 判断：第二复核员必须增加信息才有价值
- **等待何时追平（高占用、短复核）** ｜ 状态：已报告
  - 设置：占用份额至少 90% 且复核少于 30 秒的 38 个设定；另在合成压力下比较可联系在途队伍比例
  - 结果：combined 与 secondary review 持平（0.3 [−0.7, 1.3] 分钟），但 secondary review 无效队时 153 对 299；合成压力下 secondary review 在 70% 和 30% 可联系时分别领先 2.1 和 3.3 分钟，图像晚到或复核慢时失去优势
  - 判断：误报占满队伍时间时，等待可以追平，前提是复核短且有独立第二复核员
- **检测器阈值或检测器本身的消融** ｜ 状态：未报告
  - 设置：材料未报告更换检测器或系统改变报警/命中阈值的对照实验
  - 结果：材料没有提供
  - 判断：论文只用一个检测器和一个阈值设定，未做该消融
- **真实复核员或真实地面队的组件消融** ｜ 状态：不适用
  - 设置：材料未报告任何真人复核员或真实队伍参与的实验
  - 结果：材料没有提供
  - 判断：论文明确说没有复核员或地面队参与，相关组件只以假设形式存在

这些分析合起来说明：复核和提前派队不是谁绝对更好，而是由“误报占用了多少队伍时间”决定。队伍空闲时，提前派队几乎白赚；误报占满队伍时间时，保留复核并让独立第二人检查拒绝，可以在约一半无效队时下追平速度。论文还报告了五个预先固定的假设在主运行中全部成立，但在帧重叠 0.3 加权下 H5（经验率 150 个物体时 bypass 代价超过 1.5 分钟）未被证明（p=0.40，未校正）。

**论文自述局限**

- 复核员是假设的：没有找到同时给出两种错误率的来源；复核员是否会被欺骗检测器的物体欺骗、两人多常犯同样的错，未知；一次复核与多次观看的比较假设复核错误不依赖命中数。
- 人的检测是假设的：模拟中人的报警率和命中率没有在飞行中测量，而每个到达时间都依赖它们；仿真对每种树冠只用一个值，只有第 6 节的论证在范围内检查过。
- 重复率只是一个实测案例：来自 14 个地点、一个视角方向、一个在训练数据之外的检测器；两种转移方式在低密度下对 bypass 是否有代价存在分歧。
- 仿真被简化：队伍走直线，每次观测都匹配到正确物体，队伍到达按人首次被看到的位置计，尽管四分之一的人会走动；模拟器可以整场任务隐藏一个人，但从不隐藏持久误报。
- 空闲队伍等待没有成本；如果它们本应在搜索，每一分钟浪费都有代价。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在 14 个森林地点的 154 个误报物体中，10 个物体产生了 88 次命中里的 55 次；命中计数可以排序候选，但不能确认候选。
- 如果比例为 w 的误报与人的命中率相同，任何长度的记录把“是人”赔率放大的倍数不超过 1/w；实测率下上限约 13.9，一次假设复核的倍数是 12.9。
- 在 600 个设计设定中，提前派队、保留复核并改派的 combined 策略到达率 59%，等待每个结论的 review-gated 是 48%；代价是无人失踪时无效队时 123 对 33。
- 去掉复核的代价在经验率、150 个物体/km2 时是 4.3 分钟，450 个物体/km2 时是 16.4 分钟；提前派队的收益主要来自救回复核员错误拒绝的人。
- 当误报占满队伍时间、复核短且有独立第二复核员时，等待可以追平速度且无效队时约减半。

**结论成立的条件**

- 误报重复率来自 BAMBI 的 14 个地点、一个视角方向和一个训练数据之外的检测器；换相机、高度、季节或光照后是否成立，论文说无法判断。
- 人的检测率、误报密度、复核员错误率、队伍移动都是假设值；论文没有飞无人机，也没有复核员或地面队参与。
- 证据上限论证针对人部分被遮挡的情形；在开阔地假设命中率 0.454 时，与人类似持久的误报期望数降到 0.2，计数才可能接近确认。
- 提前派队的收益依赖复核员会错误拒绝人；如果复核员从不拒绝人，提前派队反而更慢。
- 二次复核的价值依赖两名复核员独立出错；第二人重复第一人结论时收益从 4.2 分钟降到 0.4 分钟。

**仍不确定或未覆盖的部分**

- 真实复核员在重复误报上的两种错误率，以及两名复核员多常犯同样的错，论文说未知。
- 持久误报在森林中的实际密度，论文说假设值范围太宽，无法固定一个值。
- 论文没有报告更换检测器或阈值的消融，也没有报告真实队伍参与的实验。
- 仿真简化了队伍走直线、观测匹配和人的移动；空闲队伍等待没有成本。
- 论文说分钟数是在一个模型内比较策略，不预测真实行动；需要真实复核员错误率、误报密度和带真实队伍的记录演练来验证。

> **带走一句话**
>
> 当误报会反复触发检测器时，命中计数只配用来让队伍提前出发，不配替代人看图像；复核和提前派队各值多少，取决于误报占用了多少队伍时间。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §7.4 表 1 — “Combined | 80.7 | 59 % | 1.1 | 123” 支持：combined 策略在 600 个设计设定上的平均到达时间、到达率、遗憾值和无效队时。
- **[S2]** §7.1 第 1 段 — “At two hits and 150 objects per km2, a team arrives 4.3 [3.6, 5.0] min later under bypass than under provisional dispatch in the empirical-rate regime” 支持：在经验率、150 个物体/km2 时去掉复核的代价是 4.3 分钟。
- **[S3]** §7.2 第 1 段 — “Over the designed settings, 5.5 of the 7.4 min gained come from missions in which the reviewer rejects the person.” 支持：提前派队的收益主要来自救回复核员错误拒绝的人。
- **[S4]** §4 第 2 段 — “Most objects never produced a hit, but 10 of the 154 gave 55 of the 88 hits” 支持：少数误报物体贡献了大部分重复命中。
- **[S5]** §6 第 2 段 — “In the empirical-rate regime, $w=0.072$ and the ceiling is 13.9.” 支持：重复检测的证据上限在实测率下约为 13.9 倍。
- **[S6]** §6 第 3 段 — “One verdict from the assumed reviewer multiplies the odds by $0.90/0.07=12.9$ , nearly the most that unlimited looking could add.” 支持：一次复核提供的证据接近无限次观看的上限。
- **[S7]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：队伍空闲时提前派队收益大、保留复核无收益。
- **[S8]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：combined 策略的代价是更高的无效队时和复核次数。
- **[S9]** §7.4 第 4 段 — “In the same regime, immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核的价值依赖两名复核员独立出错。
- **[S10]** §7.1 第 2 段 — “Giving overlapping frames a weight of 0.3 reduces it to 1.6 [0.9, 2.2] min.” 支持：帧重叠加权后去掉复核的代价缩小。
- **[S11]** §7.2 第 1 段 — “If the reviewer never rejected a person, it would be slower, by 2.1 [1.8, 2.4] min.” 支持：提前派队的收益依赖复核员会错误拒绝人。
- **[S12]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min)” 支持：误报占满队伍时间且复核短时，等待可以追平。
- **[S13]** §6 第 4 段 — “It falls to 0.2 at 0.454, the value assumed for open ground, where a count could come close to confirming a person.” 支持：证据上限论证针对人部分被遮挡的情形，开阔地是边界。
- **[S14]** §5 第 1 段 — “In the base case, two teams serve one reviewer who needs 10 s per image, rejects a person with probability 0.10 and accepts a persistent false alarm with probability 0.07.” 支持：基础情形的复核员错误率和复核时间设定。
- **[S15]** §7.1 第 3 段 — “One who accepts three false alarms in five, instead of 7 %, removes most of the benefit.” 支持：复核员变差时复核的价值下降。
- **[S16]** §7.1 第 2 段 — “Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高命中阈值不能替代复核。
- **[S17]** §7.1 第 1 段 — “At 450 objects the delay is 16.4 [15.2, 17.7] min, mostly because no team arrives at all: arrival probability falls from 72 to 56 %.” 支持：高密度下去掉复核的代价更大，到达概率下降。
- **[S18]** §7.2 第 2 段 — “At 450 objects in the empirical-rate regime the price exceeds the gain, and provisional dispatch is 1.6 [0.9, 2.2] min slower than waiting.” 支持：误报密集时提前派队的收益被误报出行抵消。
- **[S19]** §7.3 第 1 段 — “In the 91 settings at 90 % or more, the review is worth 8.3 [6.9, 9.9] min and leaving early nothing measurable.” 支持：误报占满队伍时间时复核有价值、提前派队无可测收益。
- **[S20]** §7.4 第 1 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：combined 相对 review-gated 的领先主要来自到达后者到不了的人。
- **[S21]** §7.4 第 1 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：排序、改派和二次复核的主要价值在不利设定里降低遗憾。
- **[S22]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：在途队伍可联系比例低时二次复核领先。
- **[S23]** §7.4 第 3 段 — “although secondary review wastes 153 team-minutes against 299.” 支持：高占用短复核时 secondary review 与 combined 速度持平但无效队时约减半。
- **[S24]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核的优势在图像晚到或复核慢时消失。
- **[S25]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：两次命中时 bypass 比 provisional 既慢又浪费。
- **[S26]** §7.4 第 1 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：在等努力调参下 combined 所在策略族仍排第一。
- **[S27]** §7.1 第 2 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold.” 支持：六次命中阈值会丢掉大部分图像，不能替代复核。
- **[S28]** §7.1 第 1 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下去掉复核的代价在各变体中仍为 4 到 16 分钟。
- **[S29]** §7.1 第 1 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放情形下去掉复核的代价很小。
- **[S30]** §7.1 第 1 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min.” 支持：重采样成像地点会加宽去掉复核代价的区间。
- **[S31]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：提前派队的收益不是省复核时间。
- **[S32]** §7.4 第 1 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：combined 的速度主要来自提前派队，其余组件平均贡献小。
- **[S33]** §7.4 第 1 段 — “The combined policy is the fastest and most consistent on average (Table 1).” 支持：combined 平均最快也最稳定。
- **[S34]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：combined 的代价是无效队时和复核次数。
- **[S35]** §7.4 第 4 段 — “In the same regime, immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核的价值依赖独立性。
- **[S36]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min)” 支持：高占用短复核时等待可以追平。
- **[S37]** §7.4 第 3 段 — “although secondary review wastes 153 team-minutes against 299.” 支持：secondary review 在追平时无效队时约减半。
- **[S38]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：在途队伍可联系比例低时二次复核领先。
- **[S39]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势的边界条件。
- **[S40]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：bypass 比 provisional 既慢又浪费。
- **[S41]** §7.4 第 1 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下 combined 策略族仍排第一。
- **[S42]** §7.1 第 2 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold.” 支持：六次命中阈值会丢掉大部分图像。
- **[S43]** §7.1 第 2 段 — “Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高阈值不能替代复核。
- **[S44]** §7.1 第 1 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下去掉复核的代价在各变体中仍为 4 到 16 分钟。
- **[S45]** §7.1 第 1 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放情形下去掉复核的代价很小。
- **[S46]** §7.1 第 1 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min.” 支持：重采样成像地点会加宽去掉复核代价的区间。
- **[S47]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：提前派队的收益不是省复核时间。
- **[S48]** §7.4 第 1 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：combined 的速度主要来自提前派队。
- **[S49]** §7.4 第 1 段 — “The combined policy is the fastest and most consistent on average (Table 1).” 支持：combined 平均最快也最稳定。
- **[S50]** §7.4 第 1 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：combined 的领先主要来自到达后者到不了的人。
- **[S51]** §7.4 第 1 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：其余组件的主要价值在不利设定里降低遗憾。
- **[S52]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：队伍空闲时提前派队收益大、保留复核无收益。
- **[S53]** §7.3 第 1 段 — “In the 91 settings at 90 % or more, the review is worth 8.3 [6.9, 9.9] min and leaving early nothing measurable.” 支持：误报占满队伍时间时复核有价值、提前派队无可测收益。
- **[S54]** §7.2 第 2 段 — “At 450 objects in the empirical-rate regime the price exceeds the gain, and provisional dispatch is 1.6 [0.9, 2.2] min slower than waiting.” 支持：误报密集时提前派队的收益被误报出行抵消。
- **[S55]** §7.2 第 1 段 — “If the reviewer never rejected a person, it would be slower, by 2.1 [1.8, 2.4] min.” 支持：提前派队的收益依赖复核员会错误拒绝人。
- **[S56]** §7.2 第 1 段 — “Over the designed settings, 5.5 of the 7.4 min gained come from missions in which the reviewer rejects the person.” 支持：提前派队的收益主要来自救回复核员错误拒绝的人。
- **[S57]** §7.1 第 1 段 — “At two hits and 150 objects per km2, a team arrives 4.3 [3.6, 5.0] min later under bypass than under provisional dispatch in the empirical-rate regime” 支持：经验率、150 个物体/km2 时去掉复核的代价是 4.3 分钟。
- **[S58]** §7.1 第 1 段 — “At 450 objects the delay is 16.4 [15.2, 17.7] min, mostly because no team arrives at all: arrival probability falls from 72 to 56 %.” 支持：高密度下去掉复核的代价更大，到达概率下降。
- **[S59]** §7.1 第 2 段 — “Giving overlapping frames a weight of 0.3 reduces it to 1.6 [0.9, 2.2] min.” 支持：帧重叠加权后去掉复核的代价缩小。
- **[S60]** §7.1 第 3 段 — “One who accepts three false alarms in five, instead of 7 %, removes most of the benefit.” 支持：复核员变差时复核的价值下降。
- **[S61]** §7.4 表 1 — “Combined | 80.7 | 59 % | 1.1 | 123” 支持：combined 策略在 600 个设计设定上的平均表现。
- **[S62]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：combined 的代价是无效队时和复核次数。
- **[S63]** §7.4 第 4 段 — “In the same regime, immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核的价值依赖独立性。
- **[S64]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min)” 支持：高占用短复核时等待可以追平。
- **[S65]** §7.4 第 3 段 — “although secondary review wastes 153 team-minutes against 299.” 支持：secondary review 在追平时无效队时约减半。
- **[S66]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：在途队伍可联系比例低时二次复核领先。
- **[S67]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势的边界条件。
- **[S68]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：bypass 比 provisional 既慢又浪费。
- **[S69]** §7.4 第 1 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下 combined 策略族仍排第一。
- **[S70]** §7.1 第 2 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold.” 支持：六次命中阈值会丢掉大部分图像。
- **[S71]** §7.1 第 2 段 — “Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高阈值不能替代复核。
- **[S72]** §7.1 第 1 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下去掉复核的代价在各变体中仍为 4 到 16 分钟。
- **[S73]** §7.1 第 1 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放情形下去掉复核的代价很小。
- **[S74]** §7.1 第 1 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min.” 支持：重采样成像地点会加宽去掉复核代价的区间。
- **[S75]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：提前派队的收益不是省复核时间。
- **[S76]** §7.4 第 1 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：combined 的速度主要来自提前派队。
- **[S77]** §7.4 第 1 段 — “The combined policy is the fastest and most consistent on average (Table 1).” 支持：combined 平均最快也最稳定。
- **[S78]** §7.4 第 1 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：combined 的领先主要来自到达后者到不了的人。
- **[S79]** §7.4 第 1 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：其余组件的主要价值在不利设定里降低遗憾。
- **[S80]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：队伍空闲时提前派队收益大、保留复核无收益。
- **[S81]** §7.3 第 1 段 — “In the 91 settings at 90 % or more, the review is worth 8.3 [6.9, 9.9] min and leaving early nothing measurable.” 支持：误报占满队伍时间时复核有价值、提前派队无可测收益。
- **[S82]** §7.2 第 2 段 — “At 450 objects in the empirical-rate regime the price exceeds the gain, and provisional dispatch is 1.6 [0.9, 2.2] min slower than waiting.” 支持：误报密集时提前派队的收益被误报出行抵消。
- **[S83]** §7.2 第 1 段 — “If the reviewer never rejected a person, it would be slower, by 2.1 [1.8, 2.4] min.” 支持：提前派队的收益依赖复核员会错误拒绝人。
- **[S84]** §7.2 第 1 段 — “Over the designed settings, 5.5 of the 7.4 min gained come from missions in which the reviewer rejects the person.” 支持：提前派队的收益主要来自救回复核员错误拒绝的人。
- **[S85]** §7.1 第 1 段 — “At two hits and 150 objects per km2, a team arrives 4.3 [3.6, 5.0] min later under bypass than under provisional dispatch in the empirical-rate regime” 支持：经验率、150 个物体/km2 时去掉复核的代价是 4.3 分钟。
- **[S86]** §7.1 第 1 段 — “At 450 objects the delay is 16.4 [15.2, 17.7] min, mostly because no team arrives at all: arrival probability falls from 72 to 56 %.” 支持：高密度下去掉复核的代价更大，到达概率下降。
- **[S87]** §7.1 第 2 段 — “Giving overlapping frames a weight of 0.3 reduces it to 1.6 [0.9, 2.2] min.” 支持：帧重叠加权后去掉复核的代价缩小。
- **[S88]** §7.1 第 3 段 — “One who accepts three false alarms in five, instead of 7 %, removes most of the benefit.” 支持：复核员变差时复核的价值下降。
- **[S89]** §7.4 表 1 — “Combined | 80.7 | 59 % | 1.1 | 123” 支持：combined 策略在 600 个设计设定上的平均表现。
- **[S90]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：combined 的代价是无效队时和复核次数。
- **[S91]** §7.4 第 4 段 — “In the same regime, immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核的价值依赖独立性。
- **[S92]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min)” 支持：高占用短复核时等待可以追平。
- **[S93]** §7.4 第 3 段 — “although secondary review wastes 153 team-minutes against 299.” 支持：secondary review 在追平时无效队时约减半。
- **[S94]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：在途队伍可联系比例低时二次复核领先。
- **[S95]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势的边界条件。
- **[S96]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：bypass 比 provisional 既慢又浪费。
- **[S97]** §7.4 第 1 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下 combined 策略族仍排第一。
- **[S98]** §7.1 第 2 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold.” 支持：六次命中阈值会丢掉大部分图像。
- **[S99]** §7.1 第 2 段 — “Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高阈值不能替代复核。
- **[S100]** §7.1 第 1 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下去掉复核的代价在各变体中仍为 4 到 16 分钟。
- **[S101]** §7.1 第 1 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放情形下去掉复核的代价很小。
- **[S102]** §7.1 第 1 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min.” 支持：重采样成像地点会加宽去掉复核代价的区间。
- **[S103]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：提前派队的收益不是省复核时间。
- **[S104]** §7.4 第 1 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：combined 的速度主要来自提前派队。
- **[S105]** §7.4 第 1 段 — “The combined policy is the fastest and most consistent on average (Table 1).” 支持：combined 平均最快也最稳定。
- **[S106]** §7.4 第 1 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：combined 的领先主要来自到达后者到不了的人。
- **[S107]** §7.4 第 1 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：其余组件的主要价值在不利设定里降低遗憾。
- **[S108]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：队伍空闲时提前派队收益大、保留复核无收益。
- **[S109]** §7.3 第 1 段 — “In the 91 settings at 90 % or more, the review is worth 8.3 [6.9, 9.9] min and leaving early nothing measurable.” 支持：误报占满队伍时间时复核有价值、提前派队无可测收益。
- **[S110]** §7.2 第 2 段 — “At 450 objects in the empirical-rate regime the price exceeds the gain, and provisional dispatch is 1.6 [0.9, 2.2] min slower than waiting.” 支持：误报密集时提前派队的收益被误报出行抵消。
- **[S111]** §7.2 第 1 段 — “If the reviewer never rejected a person, it would be slower, by 2.1 [1.8, 2.4] min.” 支持：提前派队的收益依赖复核员会错误拒绝人。
- **[S112]** §7.2 第 1 段 — “Over the designed settings, 5.5 of the 7.4 min gained come from missions in which the reviewer rejects the person.” 支持：提前派队的收益主要来自救回复核员错误拒绝的人。
- **[S113]** §7.1 第 1 段 — “At two hits and 150 objects per km2, a team arrives 4.3 [3.6, 5.0] min later under bypass than under provisional dispatch in the empirical-rate regime” 支持：经验率、150 个物体/km2 时去掉复核的代价是 4.3 分钟。
- **[S114]** §7.1 第 1 段 — “At 450 objects the delay is 16.4 [15.2, 17.7] min, mostly because no team arrives at all: arrival probability falls from 72 to 56 %.” 支持：高密度下去掉复核的代价更大，到达概率下降。
- **[S115]** §7.1 第 2 段 — “Giving overlapping frames a weight of 0.3 reduces it to 1.6 [0.9, 2.2] min.” 支持：帧重叠加权后去掉复核的代价缩小。
- **[S116]** §7.1 第 3 段 — “One who accepts three false alarms in five, instead of 7 %, removes most of the benefit.” 支持：复核员变差时复核的价值下降。
- **[S117]** §7.4 表 1 — “Combined | 80.7 | 59 % | 1.1 | 123” 支持：combined 策略在 600 个设计设定上的平均表现。
- **[S118]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：combined 的代价是无效队时和复核次数。
- **[S119]** §7.4 第 4 段 — “In the same regime, immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核的价值依赖独立性。
- **[S120]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min)” 支持：高占用短复核时等待可以追平。
- **[S121]** §7.4 第 3 段 — “although secondary review wastes 153 team-minutes against 299.” 支持：secondary review 在追平时无效队时约减半。
- **[S122]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：在途队伍可联系比例低时二次复核领先。
- **[S123]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势的边界条件。
- **[S124]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：bypass 比 provisional 既慢又浪费。
- **[S125]** §7.4 第 1 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下 combined 策略族仍排第一。
- **[S126]** §7.1 第 2 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold.” 支持：六次命中阈值会丢掉大部分图像。
- **[S127]** §7.1 第 2 段 — “Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高阈值不能替代复核。
- **[S128]** §7.1 第 1 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下去掉复核的代价在各变体中仍为 4 到 16 分钟。
- **[S129]** §7.1 第 1 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放情形下去掉复核的代价很小。
- **[S130]** §7.1 第 1 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min.” 支持：重采样成像地点会加宽去掉复核代价的区间。
- **[S131]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：提前派队的收益不是省复核时间。
- **[S132]** §7.4 第 1 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：combined 的速度主要来自提前派队。
- **[S133]** §7.4 第 1 段 — “The combined policy is the fastest and most consistent on average (Table 1).” 支持：combined 平均最快也最稳定。
- **[S134]** §7.4 第 1 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：combined 的领先主要来自到达后者到不了的人。
- **[S135]** §7.4 第 1 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：其余组件的主要价值在不利设定里降低遗憾。
- **[S136]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：队伍空闲时提前派队收益大、保留复核无收益。
- **[S137]** §7.3 第 1 段 — “In the 91 settings at 90 % or more, the review is worth 8.3 [6.9, 9.9] min and leaving early nothing measurable.” 支持：误报占满队伍时间时复核有价值、提前派队无可测收益。
- **[S138]** §7.2 第 2 段 — “At 450 objects in the empirical-rate regime the price exceeds the gain, and provisional dispatch is 1.6 [0.9, 2.2] min slower than waiting.” 支持：误报密集时提前派队的收益被误报出行抵消。
- **[S139]** §7.2 第 1 段 — “If the reviewer never rejected a person, it would be slower, by 2.1 [1.8, 2.4] min.” 支持：提前派队的收益依赖复核员会错误拒绝人。
- **[S140]** §7.2 第 1 段 — “Over the designed settings, 5.5 of the 7.4 min gained come from missions in which the reviewer rejects the person.” 支持：提前派队的收益主要来自救回复核员错误拒绝的人。
- **[S141]** §7.1 第 1 段 — “At two hits and 150 objects per km2, a team arrives 4.3 [3.6, 5.0] min later under bypass than under provisional dispatch in the empirical-rate regime” 支持：经验率、150 个物体/km2 时去掉复核的代价是 4.3 分钟。
- **[S142]** §7.1 第 1 段 — “At 450 objects the delay is 16.4 [15.2, 17.7] min, mostly because no team arrives at all: arrival probability falls from 72 to 56 %.” 支持：高密度下去掉复核的代价更大，到达概率下降。
- **[S143]** §7.1 第 2 段 — “Giving overlapping frames a weight of 0.3 reduces it to 1.6 [0.9, 2.2] min.” 支持：帧重叠加权后去掉复核的代价缩小。
- **[S144]** §7.1 第 3 段 — “One who accepts three false alarms in five, instead of 7 %, removes most of the benefit.” 支持：复核员变差时复核的价值下降。
- **[S145]** §7.4 表 1 — “Combined | 80.7 | 59 % | 1.1 | 123” 支持：combined 策略在 600 个设计设定上的平均表现。
- **[S146]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：combined 的代价是无效队时和复核次数。
- **[S147]** §7.4 第 4 段 — “In the same regime, immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核的价值依赖独立性。
- **[S148]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min)” 支持：高占用短复核时等待可以追平。
- **[S149]** §7.4 第 3 段 — “although secondary review wastes 153 team-minutes against 299.” 支持：secondary review 在追平时无效队时约减半。
- **[S150]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：在途队伍可联系比例低时二次复核领先。
- **[S151]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势的边界条件。
- **[S152]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：bypass 比 provisional 既慢又浪费。
- **[S153]** §7.4 第 1 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下 combined 策略族仍排第一。
- **[S154]** §7.1 第 2 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold.” 支持：六次命中阈值会丢掉大部分图像。
- **[S155]** §7.1 第 2 段 — “Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高阈值不能替代复核。
- **[S156]** §7.1 第 1 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下去掉复核的代价在各变体中仍为 4 到 16 分钟。
- **[S157]** §7.1 第 1 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放情形下去掉复核的代价很小。
- **[S158]** §7.1 第 1 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min.” 支持：重采样成像地点会加宽去掉复核代价的区间。
- **[S159]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：提前派队的收益不是省复核时间。
- **[S160]** §7.4 第 1 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：combined 的速度主要来自提前派队。
- **[S161]** §7.4 第 1 段 — “The combined policy is the fastest and most consistent on average (Table 1).” 支持：combined 平均最快也最稳定。
- **[S162]** §7.4 第 1 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：combined 的领先主要来自到达后者到不了的人。
- **[S163]** §7.4 第 1 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：其余组件的主要价值在不利设定里降低遗憾。
- **[S164]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：队伍空闲时提前派队收益大、保留复核无收益。
- **[S165]** §7.3 第 1 段 — “In the 91 settings at 90 % or more, the review is worth 8.3 [6.9, 9.9] min and leaving early nothing measurable.” 支持：误报占满队伍时间时复核有价值、提前派队无可测收益。
- **[S166]** §7.2 第 2 段 — “At 450 objects in the empirical-rate regime the price exceeds the gain, and provisional dispatch is 1.6 [0.9, 2.2] min slower than waiting.” 支持：误报密集时提前派队的收益被误报出行抵消。
- **[S167]** §7.2 第 1 段 — “If the reviewer never rejected a person, it would be slower, by 2.1 [1.8, 2.4] min.” 支持：提前派队的收益依赖复核员会错误拒绝人。
- **[S168]** §7.2 第 1 段 — “Over the designed settings, 5.5 of the 7.4 min gained come from missions in which the reviewer rejects the person.” 支持：提前派队的收益主要来自救回复核员错误拒绝的人。
- **[S169]** §7.1 第 1 段 — “At two hits and 150 objects per km2, a team arrives 4.3 [3.6, 5.0] min later under bypass than under provisional dispatch in the empirical-rate regime” 支持：经验率、150 个物体/km2 时去掉复核的代价是 4.3 分钟。
- **[S170]** §7.1 第 1 段 — “At 450 objects the delay is 16.4 [15.2, 17.7] min, mostly because no team arrives at all: arrival probability falls from 72 to 56 %.” 支持：高密度下去掉复核的代价更大，到达概率下降。
- **[S171]** §7.1 第 2 段 — “Giving overlapping frames a weight of 0.3 reduces it to 1.6 [0.9, 2.2] min.” 支持：帧重叠加权后去掉复核的代价缩小。
- **[S172]** §7.1 第 3 段 — “One who accepts three false alarms in five, instead of 7 %, removes most of the benefit.” 支持：复核员变差时复核的价值下降。
- **[S173]** §7.4 表 1 — “Combined | 80.7 | 59 % | 1.1 | 123” 支持：combined 策略在 600 个设计设定上的平均表现。
- **[S174]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：combined 的代价是无效队时和复核次数。
- **[S175]** §7.4 第 4 段 — “In the same regime, immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核的价值依赖独立性。
- **[S176]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min)” 支持：高占用短复核时等待可以追平。
- **[S177]** §7.4 第 3 段 — “although secondary review wastes 153 team-minutes against 299.” 支持：secondary review 在追平时无效队时约减半。
- **[S178]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：在途队伍可联系比例低时二次复核领先。
- **[S179]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势的边界条件。
- **[S180]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：bypass 比 provisional 既慢又浪费。
- **[S181]** §7.4 第 1 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下 combined 策略族仍排第一。
- **[S182]** §7.1 第 2 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold.” 支持：六次命中阈值会丢掉大部分图像。
- **[S183]** §7.1 第 2 段 — “Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高阈值不能替代复核。
- **[S184]** §7.1 第 1 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下去掉复核的代价在各变体中仍为 4 到 16 分钟。
- **[S185]** §7.1 第 1 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放情形下去掉复核的代价很小。
- **[S186]** §7.1 第 1 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min.” 支持：重采样成像地点会加宽去掉复核代价的区间。
- **[S187]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：提前派队的收益不是省复核时间。
- **[S188]** §7.4 第 1 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：combined 的速度主要来自提前派队。
- **[S189]** §7.4 第 1 段 — “The combined policy is the fastest and most consistent on average (Table 1).” 支持：combined 平均最快也最稳定。
- **[S190]** §7.4 第 1 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：combined 的领先主要来自到达后者到不了的人。
- **[S191]** §7.4 第 1 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：其余组件的主要价值在不利设定里降低遗憾。
- **[S192]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：队伍空闲时提前派队收益大、保留复核无收益。
- **[S193]** §7.3 第 1 段 — “In the 91 settings at 90 % or more, the review is worth 8.3 [6.9, 9.9] min and leaving early nothing measurable.” 支持：误报占满队伍时间时复核有价值、提前派队无可测收益。
- **[S194]** §7.2 第 2 段 — “At 450 objects in the empirical-rate regime the price exceeds the gain, and provisional dispatch is 1.6 [0.9, 2.2] min slower than waiting.” 支持：误报密集时提前派队的收益被误报出行抵消。
- **[S195]** §7.2 第 1 段 — “If the reviewer never rejected a person, it would be slower, by 2.1 [1.8, 2.4] min.” 支持：提前派队的收益依赖复核员会错误拒绝人。
- **[S196]** §7.2 第 1 段 — “Over the designed settings, 5.5 of the 7.4 min gained come from missions in which the reviewer rejects the person.” 支持：提前派队的收益主要来自救回复核员错误拒绝的人。
- **[S197]** §7.1 第 1 段 — “At two hits and 150 objects per km2, a team arrives 4.3 [3.6, 5.0] min later under bypass than under provisional dispatch in the empirical-rate regime” 支持：经验率、150 个物体/km2 时去掉复核的代价是 4.3 分钟。
- **[S198]** §7.1 第 1 段 — “At 450 objects the delay is 16.4 [15.2, 17.7] min, mostly because no team arrives at all: arrival probability falls from 72 to 56 %.” 支持：高密度下去掉复核的代价更大，到达概率下降。
- **[S199]** §7.1 第 2 段 — “Giving overlapping frames a weight of 0.3 reduces it to 1.6 [0.9, 2.2] min.” 支持：帧重叠加权后去掉复核的代价缩小。
- **[S200]** §7.1 第 3 段 — “One who accepts three false alarms in five, instead of 7 %, removes most of the benefit.” 支持：复核员变差时复核的价值下降。
- **[S201]** §7.4 表 1 — “Combined | 80.7 | 59 % | 1.1 | 123” 支持：combined 策略在 600 个设计设定上的平均表现。
- **[S202]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：combined 的代价是无效队时和复核次数。
- **[S203]** §7.4 第 4 段 — “In the same regime, immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核的价值依赖独立性。
- **[S204]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min)” 支持：高占用短复核时等待可以追平。
- **[S205]** §7.4 第 3 段 — “although secondary review wastes 153 team-minutes against 299.” 支持：secondary review 在追平时无效队时约减半。
- **[S206]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：在途队伍可联系比例低时二次复核领先。
- **[S207]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势的边界条件。
- **[S208]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：bypass 比 provisional 既慢又浪费。
- **[S209]** §7.4 第 1 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下 combined 策略族仍排第一。
- **[S210]** §7.1 第 2 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold.” 支持：六次命中阈值会丢掉大部分图像。
- **[S211]** §7.1 第 2 段 — “Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高阈值不能替代复核。
- **[S212]** §7.1 第 1 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下去掉复核的代价在各变体中仍为 4 到 16 分钟。
- **[S213]** §7.1 第 1 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放情形下去掉复核的代价很小。
- **[S214]** §7.1 第 1 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min.” 支持：重采样成像地点会加宽去掉复核代价的区间。
- **[S215]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：提前派队的收益不是省复核时间。
- **[S216]** §7.4 第 1 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：combined 的速度主要来自提前派队。
- **[S217]** §7.4 第 1 段 — “The combined policy is the fastest and most consistent on average (Table 1).” 支持：combined 平均最快也最稳定。
- **[S218]** §7.4 第 1 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：combined 的领先主要来自到达后者到不了的人。
- **[S219]** §7.4 第 1 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：其余组件的主要价值在不利设定里降低遗憾。
- **[S220]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：队伍空闲时提前派队收益大、保留复核无收益。
- **[S221]** §7.3 第 1 段 — “In the 91 settings at 90 % or more, the review is worth 8.3 [6.9, 9.9] min and leaving early nothing measurable.” 支持：误报占满队伍时间时复核有价值、提前派队无可测收益。
- **[S222]** §7.2 第 2 段 — “At 450 objects in the empirical-rate regime the price exceeds the gain, and provisional dispatch is 1.6 [0.9, 2.2] min slower than waiting.” 支持：误报密集时提前派队的收益被误报出行抵消。
- **[S223]** §7.2 第 1 段 — “If the reviewer never rejected a person, it would be slower, by 2.1 [1.8, 2.4] min.” 支持：提前派队的收益依赖复核员会错误拒绝人。
- **[S224]** §7.2 第 1 段 — “Over the designed settings, 5.5 of the 7.4 min gained come from missions in which the reviewer rejects the person.” 支持：提前派队的收益主要来自救回复核员错误拒绝的人。
- **[S225]** §7.1 第 1 段 — “At two hits and 150 objects per km2, a team arrives 4.3 [3.6, 5.0] min later under bypass than under provisional dispatch in the empirical-rate regime” 支持：经验率、150 个物体/km2 时去掉复核的代价是 4.3 分钟。
- **[S226]** §7.1 第 1 段 — “At 450 objects the delay is 16.4 [15.2, 17.7] min, mostly because no team arrives at all: arrival probability falls from 72 to 56 %.” 支持：高密度下去掉复核的代价更大，到达概率下降。
- **[S227]** §7.1 第 2 段 — “Giving overlapping frames a weight of 0.3 reduces it to 1.6 [0.9, 2.2] min.” 支持：帧重叠加权后去掉复核的代价缩小。
- **[S228]** §7.1 第 3 段 — “One who accepts three false alarms in five, instead of 7 %, removes most of the benefit.” 支持：复核员变差时复核的价值下降。
- **[S229]** §7.4 表 1 — “Combined | 80.7 | 59 % | 1.1 | 123” 支持：combined 策略在 600 个设计设定上的平均表现。
- **[S230]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：combined 的代价是无效队时和复核次数。
- **[S231]** §7.4 第 4 段 — “In the same regime, immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核的价值依赖独立性。
- **[S232]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min)” 支持：高占用短复核时等待可以追平。
- **[S233]** §7.4 第 3 段 — “although secondary review wastes 153 team-minutes against 299.” 支持：secondary review 在追平时无效队时约减半。
- **[S234]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：在途队伍可联系比例低时二次复核领先。
- **[S235]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势的边界条件。
- **[S236]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：bypass 比 provisional 既慢又浪费。
- **[S237]** §7.4 第 1 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下 combined 策略族仍排第一。
- **[S238]** §7.1 第 2 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold.” 支持：六次命中阈值会丢掉大部分图像。
- **[S239]** §7.1 第 2 段 — “Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高阈值不能替代复核。
- **[S240]** §7.1 第 1 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下去掉复核的代价在各变体中仍为 4 到 16 分钟。
- **[S241]** §7.1 第 1 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放情形下去掉复核的代价很小。
- **[S242]** §7.1 第 1 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min.” 支持：重采样成像地点会加宽去掉复核代价的区间。
- **[S243]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：提前派队的收益不是省复核时间。
- **[S244]** §7.4 第 1 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：combined 的速度主要来自提前派队。
- **[S245]** §7.4 第 1 段 — “The combined policy is the fastest and most consistent on average (Table 1).” 支持：combined 平均最快也最稳定。
- **[S246]** §7.4 第 1 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：combined 的领先主要来自到达后者到不了的人。
- **[S247]** §7.4 第 1 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：其余组件的主要价值在不利设定里降低遗憾。
- **[S248]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：队伍空闲时提前派队收益大、保留复核无收益。
- **[S249]** §7.3 第 1 段 — “In the 91 settings at 90 % or more, the review is worth 8.3 [6.9, 9.9] min and leaving early nothing measurable.” 支持：误报占满队伍时间时复核有价值、提前派队无可测收益。
- **[S250]** §7.2 第 2 段 — “At 450 objects in the empirical-rate regime the price exceeds the gain, and provisional dispatch is 1.6 [0.9, 2.2] min slower than waiting.” 支持：误报密集时提前派队的收益被误报出行抵消。
- **[S251]** §7.2 第 1 段 — “If the reviewer never rejected a person, it would be slower, by 2.1 [1.8, 2.4] min.” 支持：提前派队的收益依赖复核员会错误拒绝人。
- **[S252]** §7.2 第 1 段 — “Over the designed settings, 5.5 of the 7.4 min gained come from missions in which the reviewer rejects the person.” 支持：提前派队的收益主要来自救回复核员错误拒绝的人。
- **[S253]** §7.1 第 1 段 — “At two hits and 150 objects per km2, a team arrives 4.3 [3.6, 5.0] min later under bypass than under provisional dispatch in the empirical-rate regime” 支持：经验率、150 个物体/km2 时去掉复核的代价是 4.3 分钟。
- **[S254]** §7.1 第 1 段 — “At 450 objects the delay is 16.4 [15.2, 17.7] min, mostly because no team arrives at all: arrival probability falls from 72 to 56 %.” 支持：高密度下去掉复核的代价更大，到达概率下降。
- **[S255]** §7.1 第 2 段 — “Giving overlapping frames a weight of 0.3 reduces it to 1.6 [0.9, 2.2] min.” 支持：帧重叠加权后去掉复核的代价缩小。
- **[S256]** §7.1 第 3 段 — “One who accepts three false alarms in five, instead of 7 %, removes most of the benefit.” 支持：复核员变差时复核的价值下降。
- **[S257]** §7.4 表 1 — “Combined | 80.7 | 59 % | 1.1 | 123” 支持：combined 策略在 600 个设计设定上的平均表现。
- **[S258]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：combined 的代价是无效队时和复核次数。
- **[S259]** §7.4 第 4 段 — “In the same regime, immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核的价值依赖独立性。
- **[S260]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min)” 支持：高占用短复核时等待可以追平。
- **[S261]** §7.4 第 3 段 — “although secondary review wastes 153 team-minutes against 299.” 支持：secondary review 在追平时无效队时约减半。
- **[S262]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：在途队伍可联系比例低时二次复核领先。
- **[S263]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势的边界条件。
- **[S264]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：bypass 比 provisional 既慢又浪费。
- **[S265]** §7.4 第 1 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下 combined 策略族仍排第一。
- **[S266]** §7.1 第 2 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold.” 支持：六次命中阈值会丢掉大部分图像。
- **[S267]** §7.1 第 2 段 — “Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高阈值不能替代复核。
- **[S268]** §7.1 第 1 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下去掉复核的代价在各变体中仍为 4 到 16 分钟。
- **[S269]** §7.1 第 1 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放情形下去掉复核的代价很小。
- **[S270]** §7.1 第 1 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min.” 支持：重采样成像地点会加宽去掉复核代价的区间。
- **[S271]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：提前派队的收益不是省复核时间。
- **[S272]** §7.4 第 1 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：combined 的速度主要来自提前派队。
- **[S273]** §7.4 第 1 段 — “The combined policy is the fastest and most consistent on average (Table 1).” 支持：combined 平均最快也最稳定。
- **[S274]** §7.4 第 1 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：combined 的领先主要来自到达后者到不了的人。
- **[S275]** §7.4 第 1 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：其余组件的主要价值在不利设定里降低遗憾。
- **[S276]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：队伍空闲时提前派队收益大、保留复核无收益。
- **[S277]** §7.3 第 1 段 — “In the 91 settings at 90 % or more, the review is worth 8.3 [6.9, 9.9] min and leaving early nothing measurable.” 支持：误报占满队伍时间时复核有价值、提前派队无可测收益。
- **[S278]** §7.2 第 2 段 — “At 450 objects in the empirical-rate regime the price exceeds the gain, and provisional dispatch is 1.6 [0.9, 2.2] min slower than waiting.” 支持：误报密集时提前派队的收益被误报出行抵消。
- **[S279]** §7.2 第 1 段 — “If the reviewer never rejected a person, it would be slower, by 2.1 [1.8, 2.4] min.” 支持：提前派队的收益依赖复核员会错误拒绝人。
- **[S280]** §7.2 第 1 段 — “Over the designed settings, 5.5 of the 7.4 min gained come from missions in which the reviewer rejects the person.” 支持：提前派队的收益主要来自救回复核员错误拒绝的人。
- **[S281]** §7.1 第 1 段 — “At two hits and 150 objects per km2, a team arrives 4.3 [3.6, 5.0] min later under bypass than under provisional dispatch in the empirical-rate regime” 支持：经验率、150 个物体/km2 时去掉复核的代价是 4.3 分钟。
- **[S282]** §7.1 第 1 段 — “At 450 objects the delay is 16.4 [15.2, 17.7] min, mostly because no team arrives at all: arrival probability falls from 72 to 56 %.” 支持：高密度下去掉复核的代价更大，到达概率下降。
- **[S283]** §7.1 第 2 段 — “Giving overlapping frames a weight of 0.3 reduces it to 1.6 [0.9, 2.2] min.” 支持：帧重叠加权后去掉复核的代价缩小。
- **[S284]** §7.1 第 3 段 — “One who accepts three false alarms in five, instead of 7 %, removes most of the benefit.” 支持：复核员变差时复核的价值下降。
- **[S285]** §7.4 表 1 — “Combined | 80.7 | 59 % | 1.1 | 123” 支持：combined 策略在 600 个设计设定上的平均表现。
- **[S286]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：combined 的代价是无效队时和复核次数。
- **[S287]** §7.4 第 4 段 — “In the same regime, immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核的价值依赖独立性。
- **[S288]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min)” 支持：高占用短复核时等待可以追平。
- **[S289]** §7.4 第 3 段 — “although secondary review wastes 153 team-minutes against 299.” 支持：secondary review 在追平时无效队时约减半。
- **[S290]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：在途队伍可联系比例低时二次复核领先。
- **[S291]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势的边界条件。
- **[S292]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：bypass 比 provisional 既慢又浪费。
- **[S293]** §7.4 第 1 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下 combined 策略族仍排第一。
- **[S294]** §7.1 第 2 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold.” 支持：六次命中阈值会丢掉大部分图像。
- **[S295]** §7.1 第 2 段 — “Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高阈值不能替代复核。
- **[S296]** §7.1 第 1 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下去掉复核的代价在各变体中仍为 4 到 16 分钟。
- **[S297]** §7.1 第 1 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放情形下去掉复核的代价很小。
- **[S298]** §7.1 第 1 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min.” 支持：重采样成像地点会加宽去掉复核代价的区间。
- **[S299]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：提前派队的收益不是省复核时间。
- **[S300]** §7.4 第 1 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：combined 的速度主要来自提前派队。
- **[S301]** §7.4 第 1 段 — “The combined policy is the fastest and most consistent on average (Table 1).” 支持：combined 平均最快也最稳定。
- **[S302]** §7.4 第 1 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：combined 的领先主要来自到达后者到不了的人。
- **[S303]** §7.4 第 1 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：其余组件的主要价值在不利设定里降低遗憾。
- **[S304]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：队伍空闲时提前派队收益大、保留复核无收益。
- **[S305]** §7.3 第 1 段 — “In the 91 settings at 90 % or more, the review is worth 8.3 [6.9, 9.9] min and leaving early nothing measurable.” 支持：误报占满队伍时间时复核有价值、提前派队无可测收益。
- **[S306]** §7.2 第 2 段 — “At 450 objects in the empirical-rate regime the price exceeds the gain, and provisional dispatch is 1.6 [0.9, 2.2] min slower than waiting.” 支持：误报密集时提前派队的收益被误报出行抵消。
- **[S307]** §7.2 第 1 段 — “If the reviewer never rejected a person, it would be slower, by 2.1 [1.8, 2.4] min.” 支持：提前派队的收益依赖复核员会错误拒绝人。
- **[S308]** §7.2 第 1 段 — “Over the designed settings, 5.5 of the 7.4 min gained come from missions in which the reviewer rejects the person.” 支持：提前派队的收益主要来自救回复核员错误拒绝的人。
- **[S309]** §7.1 第 1 段 — “At two hits and 150 objects per km2, a team arrives 4.3 [3.6, 5.0] min later under bypass than under provisional dispatch in the empirical-rate regime” 支持：经验率、150 个物体/km2 时去掉复核的代价是 4.3 分钟。
- **[S310]** §7.1 第 1 段 — “At 450 objects the delay is 16.4 [15.2, 17.7] min, mostly because no team arrives at all: arrival probability falls from 72 to 56 %.” 支持：高密度下去掉复核的代价更大，到达概率下降。
- **[S311]** §7.1 第 2 段 — “Giving overlapping frames a weight of 0.3 reduces it to 1.6 [0.9, 2.2] min.” 支持：帧重叠加权后去掉复核的代价缩小。
- **[S312]** §7.1 第 3 段 — “One who accepts three false alarms in five, instead of 7 %, removes most of the benefit.” 支持：复核员变差时复核的价值下降。
- **[S313]** §7.4 表 1 — “Combined | 80.7 | 59 % | 1.1 | 123” 支持：combined 策略在 600 个设计设定上的平均表现。
- **[S314]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：combined 的代价是无效队时和复核次数。
- **[S315]** §7.4 第 4 段 — “In the same regime, immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核的价值依赖独立性。
- **[S316]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min)” 支持：高占用短复核时等待可以追平。
- **[S317]** §7.4 第 3 段 — “although secondary review wastes 153 team-minutes against 299.” 支持：secondary review 在追平时无效队时约减半。
- **[S318]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：在途队伍可联系比例低时二次复核领先。
- **[S319]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势的边界条件。
- **[S320]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：bypass 比 provisional 既慢又浪费。
- **[S321]** §7.4 第 1 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下 combined 策略族仍排第一。
- **[S322]** §7.1 第 2 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold.” 支持：六次命中阈值会丢掉大部分图像。
- **[S323]** §7.1 第 2 段 — “Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高阈值不能替代复核。
- **[S324]** §7.1 第 1 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下去掉复核的代价在各变体中仍为 4 到 16 分钟。
- **[S325]** §7.1 第 1 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放情形下去掉复核的代价很小。
- **[S326]** §7.1 第 1 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min.” 支持：重采样成像地点会加宽去掉复核代价的区间。
- **[S327]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：提前派队的收益不是省复核时间。
- **[S328]** §7.4 第 1 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：combined 的速度主要来自提前派队。
- **[S329]** §7.4 第 1 段 — “The combined policy is the fastest and most consistent on average (Table 1).” 支持：combined 平均最快也最稳定。
- **[S330]** §7.4 第 1 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：combined 的领先主要来自到达后者到不了的人。
- **[S331]** §7.4 第 1 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：其余组件的主要价值在不利设定里降低遗憾。
- **[S332]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：队伍空闲时提前派队收益大、保留复核无收益。
- **[S333]** §7.3 第 1 段 — “In the 91 settings at 90 % or more, the review is worth 8.3 [6.9, 9.9] min and leaving early nothing measurable.” 支持：误报占满队伍时间时复核有价值、提前派队无可测收益。
- **[S334]** §7.2 第 2 段 — “At 450 objects in the empirical-rate regime the price exceeds the gain, and provisional dispatch is 1.6 [0.9, 2.2] min slower than waiting.” 支持：误报密集时提前派队的收益被误报出行抵消。
- **[S335]** §7.2 第 1 段 — “If the reviewer never rejected a person, it would be slower, by 2.1 [1.8, 2.4] min.” 支持：提前派队的收益依赖复核员会错误拒绝人。
- **[S336]** §7.2 第 1 段 — “Over the designed settings, 5.5 of the 7.4 min gained come from missions in which the reviewer rejects the person.” 支持：提前派队的收益主要来自救回复核员错误拒绝的人。
- **[S337]** §7.1 第 1 段 — “At two hits and 150 objects per km2, a team arrives 4.3 [3.6, 5.0] min later under bypass than under provisional dispatch in the empirical-rate regime” 支持：经验率、150 个物体/km2 时去掉复核的代价是 4.3 分钟。
- **[S338]** §7.1 第 1 段 — “At 450 objects the delay is 16.4 [15.2, 17.7] min, mostly because no team arrives at all: arrival probability falls from 72 to 56 %.” 支持：高密度下去掉复核的代价更大，到达概率下降。
- **[S339]** §7.1 第 2 段 — “Giving overlapping frames a weight of 0.3 reduces it to 1.6 [0.9, 2.2] min.” 支持：帧重叠加权后去掉复核的代价缩小。
- **[S340]** §7.1 第 3 段 — “One who accepts three false alarms in five, instead of 7 %, removes most of the benefit.” 支持：复核员变差时复核的价值下降。
- **[S341]** §7.4 表 1 — “Combined | 80.7 | 59 % | 1.1 | 123” 支持：combined 策略在 600 个设计设定上的平均表现。
- **[S342]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：combined 的代价是无效队时和复核次数。
- **[S343]** §7.4 第 4 段 — “In the same regime, immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核的价值依赖独立性。
- **[S344]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min)” 支持：高占用短复核时等待可以追平。
- **[S345]** §7.4 第 3 段 — “although secondary review wastes 153 team-minutes against 299.” 支持：secondary review 在追平时无效队时约减半。
- **[S346]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：在途队伍可联系比例低时二次复核领先。
- **[S347]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势的边界条件。
- **[S348]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：bypass 比 provisional 既慢又浪费。
- **[S349]** §7.4 第 1 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下 combined 策略族仍排第一。
- **[S350]** §7.1 第 2 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold.” 支持：六次命中阈值会丢掉大部分图像。
- **[S351]** §7.1 第 2 段 — “Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高阈值不能替代复核。
- **[S352]** §7.1 第 1 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下去掉复核的代价在各变体中仍为 4 到 16 分钟。
- **[S353]** §7.1 第 1 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放情形下去掉复核的代价很小。
- **[S354]** §7.1 第 1 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min.” 支持：重采样成像地点会加宽去掉复核代价的区间。
- **[S355]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：提前派队的收益不是省复核时间。
- **[S356]** §7.4 第 1 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：combined 的速度主要来自提前派队。
- **[S357]** §7.4 第 1 段 — “The combined policy is the fastest and most consistent on average (Table 1).” 支持：combined 平均最快也最稳定。
- **[S358]** §7.4 第 1 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：combined 的领先主要来自到达后者到不了的人。
- **[S359]** §7.4 第 1 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：其余组件的主要价值在不利设定里降低遗憾。
- **[S360]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：队伍空闲时提前派队收益大、保留复核无收益。
- **[S361]** §7.3 第 1 段 — “In the 91 settings at 90 % or more, the review is worth 8.3 [6.9, 9.9] min and leaving early nothing measurable.” 支持：误报占满队伍时间时复核有价值、提前派队无可测收益。
- **[S362]** §7.2 第 2 段 — “At 450 objects in the empirical-rate regime the price exceeds the gain, and provisional dispatch is 1.6 [0.9, 2.2] min slower than waiting.” 支持：误报密集时提前派队的收益被误报出行抵消。
- **[S363]** §7.2 第 1 段 — “If the reviewer never rejected a person, it would be slower, by 2.1 [1.8, 2.4] min.” 支持：提前派队的收益依赖复核员会错误拒绝人。
- **[S364]** §7.2 第 1 段 — “Over the designed settings, 5.5 of the 7.4 min gained come from missions in which the reviewer rejects the person.” 支持：提前派队的收益主要来自救回复核员错误拒绝的人。
- **[S365]** §7.1 第 1 段 — “At two hits and 150 objects per km2, a team arrives 4.3 [3.6, 5.0] min later under bypass than under provisional dispatch in the empirical-rate regime” 支持：经验率、150 个物体/km2 时去掉复核的代价是 4.3 分钟。
- **[S366]** §7.1 第 1 段 — “At 450 objects the delay is 16.4 [15.2, 17.7] min, mostly because no team arrives at all: arrival probability falls from 72 to 56 %.” 支持：高密度下去掉复核的代价更大，到达概率下降。
- **[S367]** §7.1 第 2 段 — “Giving overlapping frames a weight of 0.3 reduces it to 1.6 [0.9, 2.2] min.” 支持：帧重叠加权后去掉复核的代价缩小。
- **[S368]** §7.1 第 3 段 — “One who accepts three false alarms in five, instead of 7 %, removes most of the benefit.” 支持：复核员变差时复核的价值下降。
- **[S369]** §7.4 表 1 — “Combined | 80.7 | 59 % | 1.1 | 123” 支持：combined 策略在 600 个设计设定上的平均表现。
- **[S370]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：combined 的代价是无效队时和复核次数。
- **[S371]** §7.4 第 4 段 — “In the same regime, immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核的价值依赖独立性。
- **[S372]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min)” 支持：高占用短复核时等待可以追平。
- **[S373]** §7.4 第 3 段 — “although secondary review wastes 153 team-minutes against 299.” 支持：secondary review 在追平时无效队时约减半。
- **[S374]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：在途队伍可联系比例低时二次复核领先。
- **[S375]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势的边界条件。
- **[S376]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：bypass 比 provisional 既慢又浪费。
- **[S377]** §7.4 第 1 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下 combined 策略族仍排第一。
- **[S378]** §7.1 第 2 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold.” 支持：六次命中阈值会丢掉大部分图像。
- **[S379]** §7.1 第 2 段 — “Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高阈值不能替代复核。
- **[S380]** §7.1 第 1 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下去掉复核的代价在各变体中仍为 4 到 16 分钟。
- **[S381]** §7.1 第 1 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放情形下去掉复核的代价很小。
- **[S382]** §7.1 第 1 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min.” 支持：重采样成像地点会加宽去掉复核代价的区间。
- **[S383]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：提前派队的收益不是省复核时间。
- **[S384]** §7.4 第 1 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：combined 的速度主要来自提前派队。
- **[S385]** §7.4 第 1 段 — “The combined policy is the fastest and most consistent on average (Table 1).” 支持：combined 平均最快也最稳定。
- **[S386]** §7.4 第 1 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：combined 的领先主要来自到达后者到不了的人。
- **[S387]** §7.4 第 1 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：其余组件的主要价值在不利设定里降低遗憾。
- **[S388]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：队伍空闲时提前派队收益大、保留复核无收益。
- **[S389]** §7.3 第 1 段 — “In the 91 settings at 90 % or more, the review is worth 8.3 [6.9, 9.9] min and leaving early nothing measurable.” 支持：误报占满队伍时间时复核有价值、提前派队无可测收益。
- **[S390]** §7.2 第 2 段 — “At 450 objects in the empirical-rate regime the price exceeds the gain, and provisional dispatch is 1.6 [0.9, 2.2] min slower than waiting.” 支持：误报密集时提前派队的收益被误报出行抵消。
- **[S391]** §7.2 第 1 段 — “If the reviewer never rejected a person, it would be slower, by 2.1 [1.8, 2.4] min.” 支持：提前派队的收益依赖复核员会错误拒绝人。
- **[S392]** §7.2 第 1 段 — “Over the designed settings, 5.5 of the 7.4 min gained come from missions in which the reviewer rejects the person.” 支持：提前派队的收益主要来自救回复核员错误拒绝的人。
- **[S393]** §7.1 第 1 段 — “At two hits and 150 objects per km2, a team arrives 4.3 [3.6, 5.0] min later under bypass than under provisional dispatch in the empirical-rate regime” 支持：经验率、150 个物体/km2 时去掉复核的代价是 4.3 分钟。
- **[S394]** §7.1 第 1 段 — “At 450 objects the delay is 16.4 [15.2, 17.7] min, mostly because no team arrives at all: arrival probability falls from 72 to 56 %.” 支持：高密度下去掉复核的代价更大，到达概率下降。
- **[S395]** §7.1 第 2 段 — “Giving overlapping frames a weight of 0.3 reduces it to 1.6 [0.9, 2.2] min.” 支持：帧重叠加权后去掉复核的代价缩小。
- **[S396]** §7.1 第 3 段 — “One who accepts three false alarms in five, instead of 7 %, removes most of the benefit.” 支持：复核员变差时复核的价值下降。
- **[S397]** §7.4 表 1 — “Combined | 80.7 | 59 % | 1.1 | 123” 支持：combined 策略在 600 个设计设定上的平均表现。
- **[S398]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：combined 的代价是无效队时和复核次数。
- **[S399]** §7.4 第 4 段 — “In the same regime, immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核的价值依赖独立性。
- **[S400]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min)” 支持：高占用短复核时等待可以追平。
- **[S401]** §7.4 第 3 段 — “although secondary review wastes 153 team-minutes against 299.” 支持：secondary review 在追平时无效队时约减半。
- **[S402]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：在途队伍可联系比例低时二次复核领先。
- **[S403]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势的边界条件。
- **[S404]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：bypass 比 provisional 既慢又浪费。
- **[S405]** §7.4 第 1 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下 combined 策略族仍排第一。
- **[S406]** §7.1 第 2 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold.” 支持：六次命中阈值会丢掉大部分图像。
- **[S407]** §7.1 第 2 段 — “Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高阈值不能替代复核。
- **[S408]** §7.1 第 1 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下去掉复核的代价在各变体中仍为 4 到 16 分钟。
- **[S409]** §7.1 第 1 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放情形下去掉复核的代价很小。
- **[S410]** §7.1 第 1 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min.” 支持：重采样成像地点会加宽去掉复核代价的区间。
- **[S411]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：提前派队的收益不是省复核时间。
- **[S412]** §7.4 第 1 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：combined 的速度主要来自提前派队。
- **[S413]** §7.4 第 1 段 — “The combined policy is the fastest and most consistent on average (Table 1).” 支持：combined 平均最快也最稳定。
- **[S414]** §7.4 第 1 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：combined 的领先主要来自到达后者到不了的人。
- **[S415]** §7.4 第 1 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：其余组件的主要价值在不利设定里降低遗憾。
- **[S416]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：队伍空闲时提前派队收益大、保留复核无收益。
- **[S417]** §7.3 第 1 段 — “In the 91 settings at 90 % or more, the review is worth 8.3 [6.9, 9.9] min and leaving early nothing measurable.” 支持：误报占满队伍时间时复核有价值、提前派队无可测收益。
- **[S418]** §7.2 第 2 段 — “At 450 objects in the empirical-rate regime the price exceeds the gain, and provisional dispatch is 1.6 [0.9, 2.2] min slower than waiting.” 支持：误报密集时提前派队的收益被误报出行抵消。
- **[S419]** §7.2 第 1 段 — “If the reviewer never rejected a person, it would be slower, by 2.1 [1.8, 2.4] min.” 支持：提前派队的收益依赖复核员会错误拒绝人。
- **[S420]** §7.2 第 1 段 — “Over the designed settings, 5.5 of the 7.4 min gained come from missions in which the reviewer rejects the person.” 支持：提前派队的收益主要来自救回复核员错误拒绝的人。
- **[S421]** §7.1 第 1 段 — “At two hits and 150 objects per km2, a team arrives 4.3 [3.6, 5.0] min later under bypass than under provisional dispatch in the empirical-rate regime” 支持：经验率、150 个物体/km2 时去掉复核的代价是 4.3 分钟。
- **[S422]** §7.1 第 1 段 — “At 450 objects the delay is 16.4 [15.2, 17.7] min, mostly because no team arrives at all: arrival probability falls from 72 to 56 %.” 支持：高密度下去掉复核的代价更大，到达概率下降。
- **[S423]** §7.1 第 2 段 — “Giving overlapping frames a weight of 0.3 reduces it to 1.6 [0.9, 2.2] min.” 支持：帧重叠加权后去掉复核的代价缩小。
- **[S424]** §7.1 第 3 段 — “One who accepts three false alarms in five, instead of 7 %, removes most of the benefit.” 支持：复核员变差时复核的价值下降。
- **[S425]** §7.4 表 1 — “Combined | 80.7 | 59 % | 1.1 | 123” 支持：combined 策略在 600 个设计设定上的平均表现。
- **[S426]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：combined 的代价是无效队时和复核次数。
- **[S427]** §7.4 第 4 段 — “In the same regime, immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核的价值依赖独立性。
- **[S428]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min)” 支持：高占用短复核时等待可以追平。
- **[S429]** §7.4 第 3 段 — “although secondary review wastes 153 team-minutes against 299.” 支持：secondary review 在追平时无效队时约减半。
- **[S430]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：在途队伍可联系比例低时二次复核领先。
- **[S431]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势的边界条件。
- **[S432]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：bypass 比 provisional 既慢又浪费。
- **[S433]** §7.4 第 1 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下 combined 策略族仍排第一。
- **[S434]** §7.1 第 2 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold.” 支持：六次命中阈值会丢掉大部分图像。
- **[S435]** §7.1 第 2 段 — “Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高阈值不能替代复核。
- **[S436]** §7.1 第 1 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下去掉复核的代价在各变体中仍为 4 到 16 分钟。
- **[S437]** §7.1 第 1 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放情形下去掉复核的代价很小。
- **[S438]** §7.1 第 1 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min.” 支持：重采样成像地点会加宽去掉复核代价的区间。
- **[S439]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：提前派队的收益不是省复核时间。
- **[S440]** §7.4 第 1 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：combined 的速度主要来自提前派队。
- **[S441]** §7.4 第 1 段 — “The combined policy is the fastest and most consistent on average (Table 1).” 支持：combined 平均最快也最稳定。
- **[S442]** §7.4 第 1 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：combined 的领先主要来自到达后者到不了的人。
- **[S443]** §7.4 第 1 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：其余组件的主要价值在不利设定里降低遗憾。
- **[S444]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：队伍空闲时提前派队收益大、保留复核无收益。
- **[S445]** §7.3 第 1 段 — “In the 91 settings at 90 % or more, the review is worth 8.3 [6.9, 9.9] min and leaving early nothing measurable.” 支持：误报占满队伍时间时复核有价值、提前派队无可测收益。
- **[S446]** §7.2 第 2 段 — “At 450 objects in the empirical-rate regime the price exceeds the gain, and provisional dispatch is 1.6 [0.9, 2.2] min slower than waiting.” 支持：误报密集时提前派队的收益被误报出行抵消。
- **[S447]** §7.2 第 1 段 — “If the reviewer never rejected a person, it would be slower, by 2.1 [1.8, 2.4] min.” 支持：提前派队的收益依赖复核员会错误拒绝人。
- **[S448]** §7.2 第 1 段 — “Over the designed settings, 5.5 of the 7.4 min gained come from missions in which the reviewer rejects the person.” 支持：提前派队的收益主要来自救回复核员错误拒绝的人。
- **[S449]** §7.1 第 1 段 — “At two hits and 150 objects per km2, a team arrives 4.3 [3.6, 5.0] min later under bypass than under provisional dispatch in the empirical-rate regime” 支持：经验率、150 个物体/km2 时去掉复核的代价是 4.3 分钟。
- **[S450]** §7.1 第 1 段 — “At 450 objects the delay is 16.4 [15.2, 17.7] min, mostly because no team arrives at all: arrival probability falls from 72 to 56 %.” 支持：高密度下去掉复核的代价更大，到达概率下降。
- **[S451]** §7.1 第 2 段 — “Giving overlapping frames a weight of 0.3 reduces it to 1.6 [0.9, 2.2] min.” 支持：帧重叠加权后去掉复核的代价缩小。
- **[S452]** §7.1 第 3 段 — “One who accepts three false alarms in five, instead of 7 %, removes most of the benefit.” 支持：复核员变差时复核的价值下降。
- **[S453]** §7.4 表 1 — “Combined | 80.7 | 59 % | 1.1 | 123” 支持：combined 策略在 600 个设计设定上的平均表现。
- **[S454]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：combined 的代价是无效队时和复核次数。
- **[S455]** §7.4 第 4 段 — “In the same regime, immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核的价值依赖独立性。
- **[S456]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min)” 支持：高占用短复核时等待可以追平。
- **[S457]** §7.4 第 3 段 — “although secondary review wastes 153 team-minutes against 299.” 支持：secondary review 在追平时无效队时约减半。
- **[S458]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：在途队伍可联系比例低时二次复核领先。
- **[S459]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势的边界条件。
- **[S460]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：bypass 比 provisional 既慢又浪费。
- **[S461]** §7.4 第 1 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下 combined 策略族仍排第一。
- **[S462]** §7.1 第 2 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold.” 支持：六次命中阈值会丢掉大部分图像。
- **[S463]** §7.1 第 2 段 — “Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高阈值不能替代复核。
- **[S464]** §7.1 第 1 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下去掉复核的代价在各变体中仍为 4 到 16 分钟。
- **[S465]** §7.1 第 1 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放情形下去掉复核的代价很小。
- **[S466]** §7.1 第 1 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min.” 支持：重采样成像地点会加宽去掉复核代价的区间。
- **[S467]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：提前派队的收益不是省复核时间。
- **[S468]** §7.4 第 1 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：combined 的速度主要来自提前派队。
- **[S469]** §7.4 第 1 段 — “The combined policy is the fastest and most consistent on average (Table 1).” 支持：combined 平均最快也最稳定。
- **[S470]** §7.4 第 1 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：combined 的领先主要来自到达后者到不了的人。
- **[S471]** §7.4 第 1 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：其余组件的主要价值在不利设定里降低遗憾。
- **[S472]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：队伍空闲时提前派队收益大、保留复核无收益。
- **[S473]** §7.3 第 1 段 — “In the 91 settings at 90 % or more, the review is worth 8.3 [6.9, 9.9] min and leaving early nothing measurable.” 支持：误报占满队伍时间时复核有价值、提前派队无可测收益。
- **[S474]** §7.2 第 2 段 — “At 450 objects in the empirical-rate regime the price exceeds the gain, and provisional dispatch is 1.6 [0.9, 2.2] min slower than waiting.” 支持：误报密集时提前派队的收益被误报出行抵消。
- **[S475]** §7.2 第 1 段 — “If the reviewer never rejected a person, it would be slower, by 2.1 [1.8, 2.4] min.” 支持：提前派队的收益依赖复核员会错误拒绝人。
- **[S476]** §7.2 第 1 段 — “Over the designed settings, 5.5 of the 7.4 min gained come from missions in which the reviewer rejects the person.” 支持：提前派队的收益主要来自救回复核员错误拒绝的人。
- **[S477]** §7.1 第 1 段 — “At two hits and 150 objects per km2, a team arrives 4.3 [3.6, 5.0] min later under bypass than under provisional dispatch in the empirical-rate regime” 支持：经验率、150 个物体/km2 时去掉复核的代价是 4.3 分钟。
- **[S478]** §7.1 第 1 段 — “At 450 objects the delay is 16.4 [15.2, 17.7] min, mostly because no team arrives at all: arrival probability falls from 72 to 56 %.” 支持：高密度下去掉复核的代价更大，到达概率下降。
- **[S479]** §7.1 第 2 段 — “Giving overlapping frames a weight of 0.3 reduces it to 1.6 [0.9, 2.2] min.” 支持：帧重叠加权后去掉复核的代价缩小。
- **[S480]** §7.1 第 3 段 — “One who accepts three false alarms in five, instead of 7 %, removes most of the benefit.” 支持：复核员变差时复核的价值下降。
- **[S481]** §7.4 表 1 — “Combined | 80.7 | 59 % | 1.1 | 123” 支持：combined 策略在 600 个设计设定上的平均表现。
- **[S482]** §7.4 第 2 段 — “The price is effort: with nobody missing, 123 team-minutes per mission against 33, and 42 reviews instead of 23.” 支持：combined 的代价是无效队时和复核次数。
- **[S483]** §7.4 第 4 段 — “In the same regime, immediate secondary review gains 4.2 min over review-gated dispatch when the two reviewers err independently, and only 0.4 when the second repeats the first.” 支持：二次复核的价值依赖独立性。
- **[S484]** §7.4 第 3 段 — “In the 38 settings with an occupied share of at least 90 % and reviews under 30 s, the combined policy and secondary review are level (0.3 [ $-$ 0.7, 1.3] min)” 支持：高占用短复核时等待可以追平。
- **[S485]** §7.4 第 3 段 — “although secondary review wastes 153 team-minutes against 299.” 支持：secondary review 在追平时无效队时约减半。
- **[S486]** §7.4 第 3 段 — “Under synthetic stress at 150 objects, secondary review leads by 2.1 min when only 70 % of walking teams can be contacted and by 3.3 when 30 % can.” 支持：在途队伍可联系比例低时二次复核领先。
- **[S487]** §7.4 第 3 段 — “It loses its advantage when images arrive late or reviews are slow.” 支持：二次复核优势的边界条件。
- **[S488]** §7.4 第 2 段 — “Bypass at two hits is both slower and more wasteful than provisional dispatch at two hits.” 支持：bypass 比 provisional 既慢又浪费。
- **[S489]** §7.4 第 1 段 — “When 14 policy families were tuned with equal effort on separate settings, the combined policy’s family again came first.” 支持：等努力调参下 combined 策略族仍排第一。
- **[S490]** §7.1 第 2 段 — “In the empirical-rate regime at 150 objects, 13.8 of the 14.8 images per mission fall below that threshold.” 支持：六次命中阈值会丢掉大部分图像。
- **[S491]** §7.1 第 2 段 — “Dropping them for want of a reviewer raises the mean time to arrival from 55.1 to 88.4 min, because most people never collect six hits.” 支持：提高阈值不能替代复核。
- **[S492]** §7.1 第 1 段 — “At 450 objects the cost stays between 4 and 16 min in every variant.” 支持：高密度下去掉复核的代价在各变体中仍为 4 到 16 分钟。
- **[S493]** §7.1 第 1 段 — “In the ratio-scaled regime it is 0.6 [0.3, 1.0] min, or 0.1 [ $-$ 0.1, 0.4] with the inspected objects’ ratio.” 支持：比率缩放情形下去掉复核的代价很小。
- **[S494]** §7.1 第 1 段 — “Resampling the imaging sites widens its interval to [1.5, 6.9] min.” 支持：重采样成像地点会加宽去掉复核代价的区间。
- **[S495]** §7.2 第 1 段 — “With a 10-s reviewer there is little to save, yet in the empirical-rate regime at 150 objects it is 1.7 [1.0, 2.4] min faster than review-gated dispatch.” 支持：提前派队的收益不是省复核时间。
- **[S496]** §7.4 第 1 段 — “Most of the speed comes from leaving early: provisional dispatch alone takes 82.1 min, and ranking, reassignment and secondary review add 0.3 to 0.7 min each.” 支持：combined 的速度主要来自提前派队。
- **[S497]** §7.4 第 1 段 — “The combined policy is the fastest and most consistent on average (Table 1).” 支持：combined 平均最快也最稳定。
- **[S498]** §7.4 第 1 段 — “Most of its 8.8-min lead over review-gated dispatch comes from people whom the latter never reaches.” 支持：combined 的领先主要来自到达后者到不了的人。
- **[S499]** §7.4 第 1 段 — “Their larger contribution is to adverse settings, where they cut the 95th-percentile regret from 5.3 to 1.1 min.” 支持：其余组件的主要价值在不利设定里降低遗憾。
- **[S500]** §7.3 第 1 段 — “In the 343 designed settings with a share below 30 %, keeping the review gains nothing and leaving early saves 10.2 [9.5, 10.9] min.” 支持：队伍空闲时提前派队收益大、保留复核无收益。

**论文自述局限**

- 复核员是假设的：没有找到同时给出两种错误率的来源；复核员是否会被欺骗检测器的物体欺骗、两人多常犯同样的错，未知；一次复核与多次观看的比较假设复核错误不依赖命中数。
- 人的检测是假设的：模拟中人的报警率和命中率没有在飞行中测量，而每个到达时间都依赖它们；仿真对每种树冠只用一个值，只有第 6 节的论证在范围内检查过。
- 重复率只是一个实测案例：来自 14 个地点、一个视角方向、一个在训练数据之外的检测器；两种转移方式在低密度下对 bypass 是否有代价存在分歧。
- 仿真被简化：队伍走直线，每次观测都匹配到正确物体，队伍到达按人首次被看到的位置计，尽管四分之一的人会走动；模拟器可以整场任务隐藏一个人，但从不隐藏持久误报。
- 空闲队伍等待没有成本；如果它们本应在搜索，每一分钟浪费都有代价。

**建议后续验证**

- 在真实搜救演练中测量复核员对重复误报的两种错误率，以及两名复核员犯同样错误的频率。
- 在多个森林、不同相机、高度、季节和光照下测量持久误报的密度与重复率，检验 BAMBI 的 14 个地点结果能否外推。
- 用真实无人机飞行测量人的报警率和命中率，替代仿真中的假设值。
- 做带真实地面队的记录演练，检验提前派队和二次复核在真实队伍移动与通信条件下的收益。
- 测试更换检测器或阈值后，计数排序与复核确认的结论是否仍然成立。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49120/fig-01.png)

*图 1：Figure 1: Without review, teams walk from one false alarm to the next while the person waits. One example from the synthetic stress regime, not an average. (a) Thermal crops from two BAMBI flights [ 3 ] , chosen because all 24 later frames score 0.25 or more. (b) One simulated search with two teams that may leave on two hits, with review omitted (bypass) or continued (provisional). Numbers give the order of trips to false alarms; three walks are drawn bent to pass a mark, and unfinished ones are omitted. (c) Candidates waiting when team A becomes free. (d) A team arrives after 86 min with bypass and 37 with provisional dispatch; waiting for each verdict would have taken 34. Pale ends are unfinished walks. ｜ 出处：https://arxiv.org/html/2612.49120v1/fig1.png*

---

## 论文 C｜GraphSim: A Library for GNN-based Rigid-Body Physics Prediction

> **本篇主线：**GraphSim把GNN刚体物理预测统一成可替换图构建与解码的共享管线，并配物理合理性探针与机器人应用接口。

- 方向：VLA
- 任务：VLA · arXiv cs.RO
- 原文链接：https://arxiv.org/abs/2612.49119v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

刚体接触动力学是机器人操作、规划与状态估计的底层问题。解析物理引擎（如MuJoCo、PyBullet）依赖人工建模与参数辨识，而图神经网络（GNN）模拟器试图从数据中学习接触与碰撞后的运动。论文指出，MeshGraphNet、FIGNet、Act-FIGNet等方法虽然面向不同场景，却共享同一套操作栈：场景解析、接触检测、图构建、编码-处理-解码（EPD）网络前向、输出解码。

现实问题是：这些方法各自维护独立代码库，甚至未必公开，导致新方法难以与已有基线直接比较，复现和基准测试成本高。GraphSim的定位不是提出一个全新的GNN架构，而是把这套共享栈做成一个PyTorch库，让不同模型只在图构建与解码规格上不同，从而可以直接比较，并作为新方法的基线。

这篇论文值得读的地方在于它同时处理了三个工程与评测问题：统一管线与可替换组件、面向机器人采样式MPC与滤波的批量仿真接口、以及超越轨迹RMSE的物理合理性探针套件。它把“预测准不准”和“预测像不像物理”分开评估，并展示了在插销任务中与MPC和粒子滤波的集成。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于VLA/机器人学习方向下的“学习型物理模拟器与模型基控制”这条线：用GNN预测刚体在接触下的运动，并把预测模型接入下游规划与状态估计。论文明确支持两类场景：重力下刚体碰撞（rigid-fall）和机器人富接触操作（robotic contact-rich manipulation）。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 场景几何（MJCF网格/物体）、当前状态（位置与四元数）、接触信息；操作场景下还包括动作（6维任务空间力旋量指令）与历史帧 |
| 输出 | 下一状态：物体或末端执行器的6维线/角加速度或逐顶点运动；操作场景下可选输出腕部力-力矩读数 |
| 成功标准（精度） | 多步rollout的位姿RMSE（50步位姿RMSE） |
| 成功标准（物理合理性） | 探针套件：守恒律合规、输入敏感性与不变性、稳定性 |
| 下游任务 | 插销任务中作为MPC动力学模型与粒子滤波测量模型；目标是最小化工具尖端与插座底部的欧氏距离 |

需要区分：论文对rigid-fall场景给出了完整的精度表与探针表；对机器人操作场景，定量结果与基线比较在作者前作（Yi et al., 2025）中报告，本篇主要展示集成方式与定性rollout。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有GNN模拟器虽然共享EPD管线，但实现分散：MeshGraphNet、FIGNet、Act-FIGNet各有代码库，比较新方法需要重实现基线。其次，轨迹RMSE只反映保真度的一个侧面：多体接触对微小扰动高度敏感，轻微漂移会导致后期大幅发散，而这种发散不一定来自非物理预测。论文举例说，MuJoCo对PyBullet生成的真值会得分很差，反之亦然，但两者显然都在做物理预测。

**既有路线及其局限**

- MeshGraphNet（Pfaff et al., 2021）：网格节点与边建图，节点级碰撞；作为独立代码库存在，难以与其他方法在同一管线下比较。
- FIGNet（Allen et al., 2023）：把碰撞建模为网格面之间的交互，引入物体节点与面交互碰撞边；同样独立实现，且原始版本训练轮数更多（超过900 epoch、1M优化步）。
- Act-FIGNet（Yi et al., 2025; 2026）：沿用FIGNet接触表示并加入动作条件，预测末端运动与力-力矩；面向操作场景，但未与刚体下落基线放在同一评测框架下。
- 解析模拟器（MuJoCo/PyBullet）：物理上合理，但在学习型任务性能上未必占优；论文指出MuJoCo在探针中得分完美却在操作任务上表现差，说明物理合理性本身可能不充分。
- 评测缺口：常用指标只有多步rollout RMSE，缺少不依赖另一模拟器真值的物理合理性检查。

> **缺口一句话**
>
> GNN刚体模拟器共享同一EPD栈却分散在各自代码库中，既难以直接比较，也缺少超越轨迹RMSE的物理合理性评测；GraphSim要补的是“统一管线+可替换组件+探针评测+下游接口”这一层基础设施。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“管线与接口”而不是改“网络结构”。理由是：MeshGraphNet、FIGNet、Act-FIGNet的差异集中在两处——如何从状态与几何构建图（节点/边类型、碰撞表示），以及如何把网络输出解码成下一状态与力-力矩。把这两处做成可替换规格，其余EPD栈、碰撞检测、批处理、训练与评测工具全部共享，就能在不重写基线的前提下直接比较。

> **改动逻辑**
>
> 统一的是“栈”，可变的是“规格”。图构建器负责把几何、接触和状态解析成带类型节点与边的异构图；解码规格负责把图输出转成物体级运动或力-力矩。新模型只需实现自己的图构建器与解码规格，就能接入同一训练、评测和下游应用接口。

> **借力点、代价与适用边界**
>
> 借力点：复用MuJoCo/Brax的场景与系统API风格、PyTorch Geometric的消息传递、coal与collision-warp两种碰撞后端、Kubric MOVi数据生成器，以及统一的预测接口让GNN、MuJoCo和MLP基线后端无关。代价：当前只实现三种共享同一图卷积方案的模型，更复杂的图卷积（如向量化消息）尚未支持；场景限于重力下刚体与UR10e操作静态物体；运行时受网络规模限制。适用边界：探针套件目前只在rigid-fall场景运行，向操作场景的系统扩展仍开放。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

GraphSim把一次预测拆成固定顺序的步骤：场景解析与碰撞检测→按方法建图→EPD网络前向→按解码规格输出下一状态（及可选力-力矩）。批处理通过把多个世界拼成一个不相交并集实现，图构建器一次处理所有世界，得到一个含多个不连通子图的图。

*输入输出与关键组件*

| 环节 | 输入 | 输出/说明 |
| --- | --- | --- |
| 场景表示 | MuJoCo XML（MJCF） | 编译为mjModel；GNN后端解析为TensorContainer，存几何、运动链、质量、摩擦等 |
| 碰撞检测 | 几何与当前构型 | coal（CPU）或collision-warp（GPU）；返回最近点与预定义margin内的网格面片对；collision-warp额外检测体积内穿透面片对 |
| 图构建 | 几何、接触、状态、可选动作 | 异构图：MeshGraphNet用网格节点与顶点-顶点边；FIGNet用物体节点与面-面碰撞边，另加物体-顶点边；Act-FIGNet采用面交互并加入动作条件边 |
| 网络 | 异构图 | PyTorch Geometric异构卷积，同时更新边属性；潜变量维度与消息传递步数可配 |
| 解码 | 网络输出图 | 物体级6维线/角加速度（Act-FIGNet）或SVD拟合逐顶点预测（FIGNet、MGN）；力-力矩从顶点节点或动作条件边解码 |

**从输入到输出的操作步骤**

1. **步骤1：场景解析与批处理**：把MJCF编译为mjModel，GNN后端解析为TensorContainer；一批世界拼成单个不相交并集，顶点、面片、物体索引按世界偏移，并记录每世界计数。这样同一场景序列和不同物体数的场景都能批量前向。
2. **步骤2：碰撞检测**：碰撞引擎根据几何与当前构型检测接触。coal在CPU上优化，collision-warp用NVIDIA Warp做GPU加速接触查询。除最近点外还返回预定义margin内的网格面片对；collision-warp额外检测位于另一物体体积内的面片对，用于从深穿透中恢复。
3. **步骤3：按方法建图**：方法特定的图构建器把几何、接触和物体状态解析成带类型节点与边的异构图。FIGNet用面-面边表示接触并加物体-顶点边提升消息传递效率；MGN用顶点-顶点边同时表示网格拓扑与接触。构建器只用PyTorch张量操作，可在GPU上高效运行。
4. **步骤4：EPD网络前向**：用PyTorch Geometric的异构卷积做消息传递，同时更新边属性。网络细节沿用各自原论文；GraphSim只统一外围管线。
5. **步骤5：解码与后处理**：把解码后的图转成物体级运动：Act-FIGNet从物体节点读出6维线/角加速度；FIGNet与MGN用SVD拟合逐顶点预测。动作条件模型可选预测力-力矩，从顶点节点（MGN+、FIGNet+）或动作条件边（Act-FIGNet）解码。
6. **步骤6：训练与推理加速**：训练前预计算接触与变换后的网格顶点并存入内存，数据加载器直接调用图构建器；训练时网络输出直接与目标比较，不做解码。推理时，对操作场景的小图把整步（建图到解码）录成CUDA图并用单次启动重放，但要求张量尺寸固定，接触与碰撞边需填充到固定容量。

**公式**

```text
f(Tx)=Tf(x)
```

**白话：**白话解释：变换等变性探针的判据。f是rollout预测函数，T是对输入施加的全局刚体变换（绕竖直轴旋转、平移）或物体顺序置换，x是输入。先变换输入再预测，应当等于先预测再对轨迹施加同一变换；两者之差用位置与朝向的范数度量。

> **贯穿例子：一个立方体从空中落到支撑边缘**
>
> 以探针中的“倾倒杆/立方体”场景为例：一个旋转的立方体在空中以非零线速度和角速度发射。步骤1把它解析为场景并放入批次；步骤2碰撞引擎检测它是否与支撑接触，在margin内返回面片对；步骤3按模型建图——MGN用顶点-顶点边，FIGNet用面-面碰撞边并加物体-顶点边；步骤4消息传递；步骤5解码出下一时刻的物体运动。探针随后检查：无接触时水平线动量、绕质心角动量与总能量应守恒，竖直加速度应等于g；当立方体接近支撑、间隙δ穿过碰撞半径r时，模型不应在几何真正接触前就预测减速；当杆的质心偏移d穿过支撑边缘时，角加速度应从零开始随d增长。这些检查不需要另一个模拟器提供真值，只用模型自己的rollout和物理定律。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：在Kubric MOVi数据集上训练与评测刚体下落。MOVi-A含凸基元（立方体、圆柱、球），MOVi-B含更复杂凸形状（锥、环面、齿轮、茶壶），MOVi-C用Google Scanned Objects缩放。每场景3到10个物体随机非重叠放置在空中并给随机水平速度。训练用1500个MOVi-A episode、300 epoch（约350k优化步）；Allen et al. (2023)用同样数据但超过900 epoch（1M优化步）。每个模型只报告一个训练种子。真值由PyBullet给出，MuJoCo（未做系统辨识）作为参考。

*表3：50步rollout位姿RMSE（所有GNN在MOVi-A上训练；MOVi-B/C为OOD几何）*

| 模型 | MOVi-A Pos.(m) | MOVi-A Ori.(deg) | MOVi-B Pos.(m) | MOVi-B Ori.(deg) | MOVi-C Pos.(m) | MOVi-C Ori.(deg) |
| --- | --- | --- | --- | --- | --- | --- |
| MGN（小，latent 64，6步） | 0.267 | 29.82 | 0.356 | 34.96 | 0.642 | 40.85 |
| FIGNet（小） | 0.198 | 24.55 | 0.259 | 30.32 | 0.555 | 38.92 |
| FIGNet-Full（小） | 0.186 | 22.76 | 0.277 | 29.35 | 0.686 | 37.71 |
| MGN（全尺寸，latent 128，10步） | 0.227 | 25.72 | 0.398 | 38.22 | 0.686 | 45.50 |
| FIGNet（全尺寸） | 0.166 | 22.02 | 0.254 | 29.91 | 0.590 | 37.97 |
| FIGNet-Full（全尺寸） | 0.155 | 20.58 | 0.350 | 35.30 | 0.697 | 43.73 |
| MuJoCo（参考） | 0.392 | 34.20 | 0.363 | 32.48 | 0.473 | 29.51 |

数字解读：在MOVi-A上，全尺寸FIGNet的位姿RMSE为0.166 m / 22.02 deg，优于MGN的0.227 m / 25.72 deg；FIGNet-Full在A上略好（0.155 m / 20.58 deg），但在OOD的MOVi-B上明显变差（0.350 m / 35.30 deg，对比FIGNet的0.254 m / 29.91 deg），MOVi-C上也更差（0.697 m / 43.73 deg 对比0.590 m / 37.97 deg）。论文据此把省略网格-网格边的FIGNet作为默认配置，并称省略它们“visibly improves OOD generalization, and significantly reduces training and inference cost”。MuJoCo在MOVi-A上比所有GNN差（0.392 m / 34.20 deg），但在MOVi-C上最好（0.473 m / 29.51 deg），说明跨模拟器真值比较本身有偏差。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持FIGNet在MOVi-A/B上优于MGN且FIGNet-Full在OOD上变差；S2支持训练预算与单种子条件；S3支持MuJoCo作为参考在MOVi-A上得分差、在MOVi-C上最好。

> **读数字前先看条件**
>
> 这些数字是单训练种子、300 epoch（约350k步）的结果，而原FIGNet论文用超过900 epoch（1M步），所以不能与原始报告数字直接等同。真值来自PyBullet，MuJoCo只是未做系统辨识的参考；跨模拟器比较会惩罚物理上合理的模型。机器人操作场景的定量结果与基线比较在Yi et al. (2025)中，本篇未给出表格。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **FIGNet省略网格-网格边（FIGNet vs FIGNet-Full）** ｜ 状态：已报告
  - 设置：同一管线，FIGNet省略物体内部顶点连接，FIGNet-Full保留；在MOVi-A训练，MOVi-B/C测OOD；小模型与全尺寸各一组。
  - 结果：全尺寸：MOVi-A上FIGNet 0.166 m/22.02 deg，FIGNet-Full 0.155 m/20.58 deg；MOVi-B上FIGNet 0.254 m/29.91 deg，FIGNet-Full 0.350 m/35.30 deg；MOVi-C上FIGNet 0.590 m/37.97 deg，FIGNet-Full 0.697 m/43.73 deg。小模型趋势类似。
  - 判断：省略网格-网格边在分布内略损精度，但明显改善OOD泛化并降低训练与推理成本；论文因此把FIGNet默认配置设为省略版。
- **模型规模（小模型latent 64/6步 vs 全尺寸latent 128/10步）** ｜ 状态：已报告
  - 设置：同一数据与训练预算下比较MGN与FIGNet的两种规模。
  - 结果：全尺寸MGN在MOVi-A为0.227 m/25.72 deg，小模型为0.267 m/29.82 deg；全尺寸FIGNet为0.166 m/22.02 deg，小模型为0.198 m/24.55 deg。
  - 判断：增大网络规模在分布内带来精度提升；论文未报告规模对OOD的独立消融结论。
- **物理合理性探针套件（守恒律、输入敏感性、稳定性）** ｜ 状态：已报告
  - 设置：在由立方体与杆组成的简单场景上，对FIGNet与MGN做探针，PyBullet与MuJoCo作参考；探针不需要外部真值。
  - 结果：守恒律：FIGNet与MGN均有轻度动量/能量违背；跷跷板场景中MGN的角动量传递比ρ_L仅0.08，FIGNet为0.50（参考约1）。输入敏感性：δ扫描中两模型都在接触前预测减速，MGN的Δa_z/g达55.7%，FIGNet为8.3%；材料扫描中FIGNet斜率更接近PyBullet。稳定性：静态地板上FIGNet位置漂移7.1 mm、MGN 35.1 mm；动态盒子上FIGNet漂移111.4 mm、MGN 96.6 mm。
  - 判断：探针揭示了轨迹RMSE看不到的缺陷：模型在静态场景持续输出小运动、对接触边存在性有伪相关、变换等变性有偏差；FIGNet整体优于MGN但两者都未达到解析模拟器的物理一致性。
- **碰撞检测后端（coal vs collision-warp）与深穿透恢复** ｜ 状态：已报告
  - 设置：两种后端在物理合理构型下应返回相同接触（仅数值噪声差异）；collision-warp额外检测体积内穿透面片对。
  - 结果：论文称在物理合理构型下两后端返回相同接触，差异仅在运行时间；深穿透时coal只检测margin内面片对，会漏掉更深穿透。
  - 判断：深穿透检测为从无效状态恢复提供信息，对采样式滤波有用；但论文未给出该选项对任务性能的定量消融。
- **CUDA图加速推理** ｜ 状态：已报告
  - 设置：对操作场景小图把整步录成CUDA图并重放，要求固定张量尺寸、接触与碰撞边填充到固定容量。
  - 结果：论文称可减少kernel启动开销；对较大的MOVi场景CUDA图捕获几乎无帮助，但单批运行时间在MOVi-A/B/C上约20 ms（FIGNet与MGN），快于Allen et al. (2023)报告的MOVi-A约100 ms、MOVi-B约350 ms。
  - 判断：加速对操作场景的小图有意义，对大场景受网络前向主导；论文未报告加速对规划性能的端到端消融。
- **网格分辨率/结构敏感性** ｜ 状态：材料缺失
  - 设置：论文在讨论中称在未报告的实验中观察到GNN模型强烈依赖网格结构，同一形状不同网格分辨率导致输出差异很大。
  - 结果：材料只给出定性描述，未给出具体数字或表格。
  - 判断：这是论文自述的观察，但缺少可核对的定量消融；作者建议将其纳入输入敏感性探针并进一步研究。
- **探针套件向机器人操作场景的扩展** ｜ 状态：未报告
  - 设置：当前探针只在rigid-fall场景运行。
  - 结果：论文明确说如何系统扩展到操作场景仍开放，且物理合理性对模型基控制与状态估计是否必要也未定。
  - 判断：该分析在材料中不存在，不能当作已做消融。

分析段落：消融的主线是“图结构取舍”与“评测维度”。FIGNet省略网格-网格边是唯一被明确报告为改善OOD泛化并降低成本的架构取舍；规模增大在分布内有效，但OOD收益不明确。探针套件则说明：轨迹RMSE高的模型未必物理上更差（MuJoCo在MOVi-A上RMSE差但探针完美），而轨迹RMSE好的模型也可能在静态场景持续漂移、在接触前就减速。论文把静态场景噪声归因于MOVi训练数据缺少静止帧，这是作者的解释而非被单独实验证明的因果结论。

**论文自述局限**

- 模型实现：只提供MeshGraphNet、FIGNet、Act-FIGNet，均依赖同一消息传递方案；更复杂的图卷积（如向量化消息）尚未支持。
- 场景：限于重力下刚体与UR10e操作静态物体；其他机器人结构按设计可支持但未测试；不考虑关节链接触，因为图只编码接触约束而不编码关节约束。
- 运行时：受网络规模（潜变量维度与消息传递步数）限制；大场景下网络前向主导，实现层面加速空间小。
- 探针套件目前只在rigid-fall场景运行，向操作场景的系统扩展仍开放；物理合理性对模型基控制与状态估计是否必要也未定。
- 网格结构依赖性只在讨论中定性提及，未给出系统消融。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- GraphSim把MeshGraphNet、FIGNet、Act-FIGNet统一到同一EPD管线，模型只在图构建与解码规格上不同，因此可直接比较并作为新方法基线。
- 在MOVi-A上，全尺寸FIGNet的50步位姿RMSE为0.166 m/22.02 deg，优于MGN的0.227 m/25.72 deg；省略网格-网格边的FIGNet在OOD的MOVi-B/C上优于FIGNet-Full。
- 物理合理性探针套件能在不依赖外部真值的情况下揭示轨迹RMSE看不到的缺陷：静态场景漂移、接触前伪减速、变换等变性偏差、动量传递不完整。
- 统一预测接口让GNN、MuJoCo与MLP基线后端无关，可接入采样式MPC与粒子滤波；论文在插销任务中展示了集成，定量结果在前作中。
- 对操作场景小图，CUDA图重放可减少kernel启动开销；MOVi场景单批运行时间约20 ms。

**结论成立的条件**

- 精度数字来自单训练种子、300 epoch（约350k步）训练，真值为PyBullet；不能与原始论文用1M步报告的数字直接等同。
- OOD结论基于MOVi-B/C的几何分布外测试，且FIGNet默认配置是省略网格-网格边的版本。
- 探针结果只在由立方体与杆组成的rigid-fall简单场景上成立，Δt=1 s；向操作场景的扩展未验证。
- 机器人操作场景的端到端性能比较依赖前作（Yi et al., 2025; 2026），本篇未给出完整定量表。
- CUDA图加速要求固定张量尺寸，接触与碰撞边需填充到固定容量。

**仍不确定或未覆盖的部分**

- 网格分辨率/结构对模型输出的影响只有定性描述，缺少可核对的定量消融。
- 物理合理性是否对模型基控制与状态估计必要：论文指出MuJoCo探针完美但操作任务表现差，说明物理合理性本身可能不充分，但未给出系统结论。
- 其他机器人结构、关节链接触、更复杂图卷积的支持尚未测试或实现。
- 深穿透检测与CUDA图加速对下游规划/滤波性能的端到端影响未报告。
- 与同方向其他工作的比较需与其他篇的证据对照后再比较；本篇材料不足以做跨论文排名。

> **带走一句话**
>
> GraphSim的价值不在提出更强GNN，而在把GNN刚体模拟器的共享栈、可替换规格、物理合理性探针和下游接口做成可比较的基础设施；它的结论成立在单种子、PyBullet真值、rigid-fall探针与UR10e操作场景这些条件下，跨场景与跨论文比较仍需额外证据。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.1 表3 — “FIGNet | 0.166 | 22.02 | 0.254 | 29.91 | 0.590 | 37.97” 支持：全尺寸FIGNet在MOVi-A/B/C上的位姿RMSE，用于与MGN和FIGNet-Full比较。
- **[S2]** §5.1 第1段 — “Note that the models are trained on 1500 MOVi-A episodes for 300 epochs (roughly 350k optimization steps), whereas Allen et al. (2023) train on the same amount of data for more than 900 epochs (1M optimization steps).” 支持：训练预算与原始论文不同，且结果来自单训练种子，读数字需看条件。
- **[S3]** §5.1 表3 — “MuJoCo | 0.392 | 34.20 | 0.363 | 32.48 | 0.473 | 29.51” 支持：MuJoCo作为参考在MOVi-A上RMSE差、在MOVi-C上最好，说明跨模拟器真值比较有偏差。
- **[S4]** 摘要 — “We present GraphSim, a PyTorch library in which these GNN models share one common pipeline with interchangeable graph building methods and decoding specifications.” 支持：GraphSim的核心主张：统一管线与可替换图构建/解码规格。
- **[S5]** §3.2 图构建 — “A method-specific graph builder parses the geometries (meshes), contacts and object states into a heterogeneous graph with typed nodes and typed edges.” 支持：方法差异集中在图构建器，输出带类型节点与边的异构图。
- **[S6]** §3.2 解码/后处理 — “Motion is either read out as 6-D (linear and angular) accelerations from the object nodes (Act-FIGNet) or fitted by SVD to the per-vertex predictions (FIGNet, MGN).” 支持：解码规格的差异：Act-FIGNet读物体节点6维加速度，FIGNet/MGN用SVD拟合逐顶点预测。
- **[S7]** §5.1 第1段 — “we found that omitting them visibly improves OOD generalization, and significantly reduces training and inference cost.” 支持：省略网格-网格边的FIGNet在OOD泛化与成本上的取舍。
- **[S8]** §5.2 表4 — “seesaw | $\rho_{L}$ | 1 | 1.06 | 1.09 | 0.50 | 0.08” 支持：跷跷板场景中FIGNet角动量传递比0.50、MGN仅0.08，均未达到参考约1。
- **[S9]** §5.2 表4 — “Configuration | $\Delta a_{z}/g$ (%) | 0 | 0.0 | 0.0 | 8.3 | 55.7” 支持：δ扫描中两模型都在接触前预测减速，MGN的伪减速幅度远大于FIGNet。
- **[S10]** §5.2 表4 — “on floor | pos. drift (mm) | 0 | 0.1 | 0.1 | 7.1 | 35.1” 支持：静态地板上无扰动时FIGNet位置漂移7.1 mm、MGN 35.1 mm，说明模型在静态场景持续输出小运动。
- **[S11]** §3.3 加速推理 — “the pipeline’s runtime for a single batch stays around 20 ms for both FIGNet and MGN across MOVi-A/B/C.” 支持：MOVi场景单批运行时间约20 ms，快于原始论文报告的100 ms/350 ms。
- **[S12]** §7 局限 — “GraphSim currently only offers the implementations of MeshGraphNet, FIGNet and Act-FIGNet, which all rely on the same message-passing scheme, i.e., the same graph convolution.” 支持：论文自述模型实现局限：只支持三种共享同一图卷积的模型。
- **[S13]** §8 讨论 — “The probe suite currently runs only on the rigid-fall scenes. It remains open how to extend it systematically to robotic manipulation” 支持：探针套件目前只在rigid-fall场景运行，向操作场景扩展仍开放。
- **[S14]** §8 讨论 — “we also found that the GNN models depend heavily on the mesh structure, and more so for the larger models.” 支持：网格结构依赖性只有定性观察，缺少系统消融。
- **[S15]** §5.2 第1段 — “For example, MuJoCo would score poorly against ground truth generated by PyBullet, as shown in Table 3, and vice versa, but there is no doubt that both simulators make physical predictions.” 支持：轨迹RMSE跨模拟器比较有偏差，需要物理合理性探针补充。
- **[S16]** §3.5 预测模型接口 — “The prediction interface abstracts the mapping from the current state and action to the next state, and wraps the GNN models, the analytic MuJoCo engine, and the learned baselines behind a common protocol.” 支持：统一预测接口让GNN、MuJoCo与学习基线后端无关，可接入下游应用。
- **[S17]** §6.2 姿态估计 — “Within the peg insertion task, we demonstrate how to combine the predictive models with a particle filter to estimate the socket 6-D pose.” 支持：预测模型可作为粒子滤波的测量模型，用于插销任务中的插座6维位姿估计。
- **[S18]** §3.3 深穿透 — “collision-warp additionally detects the triangle pairs that are inside the other object’s volume.” 支持：collision-warp额外检测体积内穿透面片对，为从无效状态恢复提供信息。
- **[S19]** §5.1 第1段 — “The reported results are from a single training seed per model and are therefore not identical to the original ones.” 支持：结果来自单训练种子，不能与原始报告数字直接等同。
- **[S20]** §8 讨论 — “while MuJoCo, which scores perfectly in the probes, performs poorly on them. This suggests that physical plausibility alone might not be sufficient.” 支持：物理合理性本身可能不充分，MuJoCo探针完美但操作任务表现差。

**论文自述局限**

- 模型实现只提供MeshGraphNet、FIGNet、Act-FIGNet，均依赖同一消息传递方案；更复杂的图卷积（如向量化消息）尚未支持。
- 场景限于重力下刚体与UR10e操作静态物体；其他机器人结构按设计可支持但未测试；不考虑关节链接触，因为图只编码接触约束而不编码关节约束。
- 运行时受网络规模（潜变量维度与消息传递步数）限制；大场景下网络前向主导，实现层面加速空间小。
- 探针套件目前只在rigid-fall场景运行，向操作场景的系统扩展仍开放；物理合理性对模型基控制与状态估计是否必要也未定。
- 网格结构依赖性只在讨论中定性提及，未给出系统消融。

**建议后续验证**

- 在多个训练种子下重复MOVi-A/B/C精度实验，确认FIGNet与MGN的排序及FIGNet省略网格-网格边的OOD收益是否稳定。
- 把物理合理性探针系统扩展到机器人操作场景，并检验探针指标与MPC/粒子滤波端到端性能的相关性。
- 对网格分辨率/结构做受控消融：同一形状不同网格分辨率、不同训练集网格分布，量化输出差异并纳入输入敏感性探针。
- 在更多机器人结构与关节链接触场景上测试GraphSim的迁移性，验证“按设计可支持但未测试”的说法。
- 对深穿透检测与CUDA图加速做端到端消融：在采样式MPC与粒子滤波中比较开启/关闭后的任务成功率与运行时间。
- 与同方向其他GNN模拟器工作在统一管线下做对照实验；在获得其他篇材料前不做跨论文排名。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49119/fig-01.png)

*图 1：Figure 1 : The GraphSim framework. The interface unifies learnable and analytic simulators, and provides a common access point for the applications to call one-step or multi-step physical predictions on various scenes. ｜ 出处：https://arxiv.org/html/2612.49119v1/pipeline.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49119/fig-02.png)

*图 2：Figure 3 : Kubric datasets. ｜ 出处：https://arxiv.org/html/2612.49119v1/movi_snap.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49119/fig-03.png)

*图 3：(a) Real-world setup and its replica ｜ 出处：https://arxiv.org/html/2612.49119v1/robot_real.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49119/fig-04.png)

*图 4：(b) Simulation setup ｜ 出处：https://arxiv.org/html/2612.49119v1/robot_sim.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49119/fig-05.png)

*图 5：Figure 5 : Act-FIGNet rollout on a real-robot recording. The prediction is rendered in the replica scene (center) and overlaid on the camera image (right). The predicted force is shown as a red arrow. ｜ 出处：https://arxiv.org/html/2612.49119v1/real_snap.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49119/fig-06.png)

*图 6：Figure 6 : Physical plausibility probes. In the conservation law compliance probes, each panel shows the initial pose (outlined), intermediate poses (transparent) and the final expected pose (solid). Straight and circular arrows indicate the initial linear and angular velocity. Gray arrows indicate the interventions in the input sensitivity and invariance probes. In the stability probes, the cube is perturbed by $\delta$ and should return to the equilibrium state $\delta=0$ after some time $\Delta t$ . ｜ 出处：https://arxiv.org/html/2612.49119v1/probe_suite.png*

---

## 论文 D｜Cross-Layer Cooperative Intelligence in Assistive and Rehabilitative Robots- A Futuristic Perspective

> **本篇主线：**CLCI：以跨层知识流而非单层算法，重构辅助与康复机器人的协作智能架构。

- 方向：VLA
- 任务：VLA · arXiv cs.RO
- 原文链接：https://arxiv.org/abs/2612.49009v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

辅助与康复机器人（外骨骼、助行器、上肢康复臂、动力假肢、支持日常活动的移动操作臂）正在从“精确跟随预设轨迹的从动机构”转向“与人共享物理空间、物理负载和决策权的协作伙伴”。论文开篇指出，这一转变要求机器人理解人的意图、预判人在一次训练或整个康复周期中的能力变化、协商谁在何时掌握控制权，并在不确定性、疲劳甚至部分硬件故障下保证物理接触安全。作者认为这是一个与轨迹跟踪性质不同的工程问题，无法靠改进任何单一组件孤立解决。

现实中的主流应对方式是在既有控制栈上不断“挂模块”：意图识别网络、模型预测控制器、运行时安全监控、并行诊断层。论文承认每个模块都代表真实进展，但指出结果系统在架构上仍是“松散耦合黑箱的联邦”：意图识别器不知道执行器何时因过热被降额，阻抗控制器不知道人的疲劳估计已越过应改变助力比例的门槛，安全监控器不知道规划器为何提出异常运动。作者用一句话概括：协作“名义上存在，架构上缺席”——系统中没有任何东西让各部件就它们共同知道的事情彼此协作。

这篇论文值得读的原因在于它不提出新控制器或新网络，而是提出一个概念与组织层面的重构：把协作智能视为单一的“知识流问题”，并给出使这一视角可操作的分类法与生命周期。它明确声明自己不是意图识别、控制或学习方法的综述，贡献是概念与组织性的——一套跨层架构、六类知识、十一项协作能力、七阶段知识生命周期、三状态数学表述，以及十年路线图与十二项大挑战。对 VLA/机器人方向读者而言，它的价值在于提供了一个“跨层知识流”的词汇表与设计工件，而不是一个可直接复现的算法。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

从研究线看，这篇论文属于辅助与康复机器人中的协作控制（cooperative control）与共享自主（shared autonomy）传统，但它刻意把问题从“控制器层级”重述为“知识流架构”。论文自述其贡献是概念与组织性的：不是综述现有意图识别、控制或学习方法，而是把辅助机器人中的协作智能看作一个单一的知识流问题，并给出使其可操作的分类法与生命周期。它同时把自己定位为更广泛的 Cooperative AI 议程在物理、具身、安全关键的人机协作场景中的特化。

具体任务设定不是某个单一 benchmark，而是一个架构设计问题：给定一个辅助/康复机器人系统，如何组织感知、规划、控制、安全与学习模块之间的知识流动，使高层关于人类意图与任务语义的推理能够与协作规划、物理执行和反馈持续耦合。论文的“输入”是来自传感器、模型、人类观察、数字孪生、基础模型、临床协议与专家示范的异构知识；“输出”是跨层共享、经过验证的知识对象以及由物理状态、知识状态、协作状态共同决定的控制动作；“成功标准”被表述为十一项协作能力（如人类意图理解、共享决策、自适应助力、安全物理交互、可信协作、韧性协作、个性化协作、终身协作学习、仿真到现实鲁棒性、共适应相互学习等）能否被同一架构连贯地实现。

论文还引入“康复自主性连续谱”作为任务设定的关键维度：在急性/治疗早期，临床医生保留直接控制，机器人是被精确操控的工具；随患者恢复，模式转向部分自主，患者对设备行使有意义的控制；对永久完全丧失随意运动控制的患者（如部分脊髓损伤人群），长期模式可能是完全自主，设备必须自行推断意图与环境。论文强调，同一项协作能力（例如人类意图理解）在这一连续谱的不同位置必须被非常不同地实现，因此把“当前处于连续谱的哪个位置”本身当作任务与语义知识的一部分，由高层维护。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

论文对前作缺口的诊断分两层。第一层是架构层：过去十年在协作控制的各个“零件”上都有实质进展——意图估计（高斯过程回归、基于 IMU 的步态转换检测、融合力与运动历史的多模态深度网络）、变阻抗/导纳控制、把人体运动预测纳入优化时域的 MPC、受安全约束的强化学习、物理信息学习（如 Deep Lagrangian Networks）、数字孪生、视觉-语言-动作基础模型——但每一类工作都是按“层内方案”构思、实现和评估的。意图估计看识别准确率，阻抗控制看交互力平滑度，MPC 看跟踪与约束满足，RL 看任务奖励，安全监控看约束违反率。论文指出，这些评估体系都没有明确追问对协作智能最关键的问题：一层产生的知识，是否以该层可用的形式、足够快地、正确且安全地到达了每一个需要它的层？

第二层是评估层：基准、挑战数据集和报告指标几乎普遍限定在单层，因此一种真正的跨层失败——知识在产生点正确但从未到达需要它的层——对几乎所有现有评估协议都是不可见的。论文举了一个尖锐的例子：一个系统可以在意图识别准确率、跟踪误差、约束违反率三项上都表现良好，却仍然作为协作伙伴失败，因为这三项指标都没有度量意图估计、跟踪目标和约束集合是否曾经彼此调和过。作者明确这不是呼吁放弃层内指标（它们仍然必要），而是指出它们不充分，领域目前缺乏衡量“跨层知识流的保真度与及时性”的标准方式。

**既有路线及其局限（按论文 §2 的归纳）**

- 意图估计（高斯过程、IMU 步态检测、多模态深度网络）：按意图识别准确率评估，不向执行器健康、疲劳阈值等其他层传播。
- 变阻抗/导纳控制：按交互力平滑度评估，不知道高层疲劳估计已越过应改变助力比例的门槛。
- 模型预测控制（含人体运动预测）：按跟踪性能与约束满足评估，看不到低层计算的安全包络，可能发出事后才被发现不可行的指令。
- 受安全约束的强化学习：按任务奖励与约束违反率评估，安全知识与其他知识类别缺乏统一表示。
- 物理信息学习（DeLaN 等）：把物理先验嵌入学习动力学，但只覆盖六类知识中的物理知识一类。
- 数字孪生：提供高保真仿真与预验证环境，但多数仍作为离线设计与测试工具，未接入在线控制回路。
- 视觉-语言-动作基础模型：提供语义与语言条件交互能力，但输出需被视为未验证假设，且主要在操作场景演示。
- 运行时安全监控/控制屏障函数：按约束违反率评估，不知道规划器为何提出异常运动，只检查是否违反静态约束。

> **缺口一句话**
>
> 现有做法卡在“层内更优、层间失联”：每层都在自己的指标上进步，但系统缺少一条被设计出来的通道——共享表示、融合逻辑、验证检查点、更新规则——让任何地方产生的知识及时、可信地到达任何需要它的地方；而现有评估协议又恰好看不见这种跨层失败。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的解决思路是改“层间接口与知识生命周期”，而不是改任何单层的算法。它的推演是：如果故障诊断模块正确检测到执行器早期退化，但该知识没有传播到规划层，规划器会继续提出假设执行器健康的运动；如果疲劳估计器正确推断疲劳上升，但该估计从未到达低层导纳控制器，助力比例就不会自适应；如果高层任务规划器正确推断紧迫性，但看不到低层计算的安全包络，它可能发出事后才被发现不可行的指令。在每一种情形中，缺失的都不是某一层更好的算法，而是一条被设计出来的通道。因此论文把设计问题从“哪个控制器层级应治理这台机器人”重述为“什么样的跨层架构应治理使协作成为可能的知识流”。控制器层级仍然存在，但不再是组织概念；知识流才是。

> **改动逻辑：把“消息”升级为“知识对象”**
>
> CLCI 与常规分层控制器的三点区别决定了改动位置：(1) 层间接口是知识接口而非信号接口——中层传给低层的不只是一个期望阻抗值，而是该值连同其来源、置信度、计算所依赖的假设，以及指向为其辩护的知识的指针；(2) 验证是每一层推理与行动之间的一等阶段，而不是只在系统外边界调用的独立安全模块；(3) 更新与共享从设计之初就嵌入架构，而不是与在线控制回路脱节的离线重训练。作者认为，正是这三点使十一项协作能力能够被连贯地实现。

> **借力点、代价与适用边界**
>
> 借力点：论文明确把三层时间尺度分解（高层秒到分钟、中层数十到数百毫秒、低层毫秒级）与下肢外骨骼控制策略的系统综述所收敛的三层分解对齐，并承认“分解本身不新颖”；CLCI 新增的是要求层间接口携带带来源与置信度的知识对象。代价：论文自述知识表示是整个架构“最基础性的开放问题”——物理知识是微分方程、人类知识是概率分布、安全知识是约束集、任务知识是符号/语言/知识图谱、经验知识是轨迹或嵌入，没有单一表示对五者都原生；作者认为近期路径是分层表示加显式双向翻译接口，而非寻找单一通用表示。适用边界：论文把“当前处于康复自主性连续谱的哪个位置”当作任务与语义知识的一部分，使同一架构能跨越整个连续谱；但论文也明确其数学表述是“刻意抽象的，而非完全指定的控制律”，目的是给领域一个紧凑的共享数学语言，而不是一个可直接部署的控制器。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

CLCI 的方法可以概括为：围绕一个贯穿控制层级的知识生命周期来组织协作辅助机器人。论文提出架构必须持续并发地执行七个过程——获取、表示、融合、推理、验证、更新、传播与共享——它们不是设计时执行一次的顺序阶段，而是在机器人整个运行寿命中、从毫秒级（低层控制）到会话与数月级（康复进程与终身学习）的不同时间尺度上持续活跃。知识从高层（目标与任务语义）向下经中层（共享权限与助力的决策）到低层（与人体接触中实际实现力与运动），反馈（感知力、测得的人体响应、执行器健康、验证失败）持续向上回流，在每一层闭环，而不只是最外层闭环。

*三层的时间尺度、职责与输入输出（据论文 §3.3）*

| 层 | 时间尺度 | 职责 | 典型输入 | 输出 |
| --- | --- | --- | --- | --- |
| 高层 | 秒到分钟 | 战略与任务级决策：选择当前运动模式（平地行走、上下楼梯、上下坡、快走）、切换助力配置、决定处于康复模式还是自由生活辅助模式 | 用户命令（语音、按键、基于 EMG 的意图检测）、环境感知（地形识别、障碍检测）、生理状态（疲劳估计、康复协议当前阶段） | 选定的任务或模式，作为任务与语义知识下传给中层 |
| 中层协作层 | 数十到数百毫秒 | 把高层任务选择转换为参考轨迹或力矩曲线：识别当前步态相位或运动子相位，用动态运动基元或类似表示分段生成期望关节力矩轨迹 | 高层下传的任务或模式，加上实时传感器反馈（IMU、EMG、关节编码器、压力传感器） | 期望关节角度、力矩或速度目标流，传给低层 |
| 低层物理层 | 毫秒或更快 | 直接驱动执行器：安全、精确、鲁棒地跟踪指令力矩/位置/速度参考，通常通过阻抗、导纳或 MPC 加屏障函数安全滤波器 | 中层下传的目标，加上直接硬件反馈（电机编码器、电流传感器、力传感器） | 物理执行器信号本身，以及过流/过力保护等实时保护行为 |

**知识生命周期的七个持续过程（论文 §3.1、§6）**

1. **获取（Acquisition）**：从异构来源获取知识：机载传感器（力-力矩、EMG、IMU、视觉）、解析与学习到的机器人动力学模型、对人的直接与推断观察、数字孪生仿真、预训练基础模型提供的语义先验、领域专家编写的临床协议与指南、设计与部署期间收集的专家示范。获取阶段不仅负责传感，还要为每条进入的知识打上来源、预期更新率和初始置信度标签，供下游融合与验证使用。论文还提出一个“获取模态的鲁棒性层级”：EMG 意图传感对电极移位、出汗、肌肉疲劳和相邻肌群串扰特别敏感，而 IMU 流在运动分割与粗意图线索上相对可靠，因此融合应利用这一不对称性，在信号质量下降时降低 EMG 贡献。
2. **表示（Representation）**：论文称这是整个架构“最基础性的开放问题”。物理知识自然表示为微分方程或学习到的动力学函数；人类知识表示为隐状态上的概率分布；安全知识表示为约束集或屏障函数；任务知识表示为符号、语言或知识图谱；经验知识表示为轨迹或学习到的嵌入。论文评估了知识图谱与类型本体、概率图模型与因子图、符号-神经混合表示、端到端学习的隐结构表示、世界模型等候选方向，并主张近期路径是“分层表示”：每一层维护适合自身时间尺度的表示（低层连续状态估计、高层结构化/符号表示），由显式双向翻译接口连接，而不是所有层逐字共享一个单一表示。论文认为，设计与验证这些翻译接口比寻找一个通用表示更可行、更紧迫。
3. **融合（Fusion）**：融合必须组合不仅在模态上不同、而且在可靠性、更新率和不确定性结构上都不同的知识。论文列出贝叶斯融合、图融合、注意力融合、多模态隐空间融合等方法，并强调“不确定性感知融合”是硬性要求而非改进项，因为后续验证阶段无法检查它看不见不确定性的东西。论文还明确警告：融合并非默认有益——把不同物理来源的时间序列生物电信号（如表面 EMG 与 EEG）融合是真正困难的表示学习问题，朴素多模态融合在某一模态退化时可能脆弱；何时融合有益、何时应刻意避免而采用鲁棒的单源估计，是融合阶段一个开放且研究不足的问题。
4. **推理（Reasoning）**：推理是把融合后的知识转换为适合某一层职责与时间尺度的决策。符号推理支持高层规划与解释；因果推理让机器人区分“人的用力减少”是疲劳、分心还是任务目标改变（论文指出因果推断方法已直接应用于临床步态数据，例如分离特定手术干预对步态运动学的因果效应）；图推理在融合知识图谱上传播新知识的含义；基础模型与大语言模型提供语言条件推理，但其输出必须被视为未验证假设；约束推理与基于物理的推理确保提议决策与已知物理和安全限制一致；最上层是决策级推理，通常表述为约束或多目标优化。论文还建议把推理显式表述为多目标序贯决策，并在难以解析指定权衡时用基于人类偏好比较的偏好推理来编码治疗与舒适权衡。
5. **验证（Verification）**：论文称验证是现有协作控制栈中最常缺失的阶段，也是本文框架的核心新颖贡献之一。新获取或新推理出的知识在获准影响行动之前，应检查物理一致性（估计是否与已知动力学相容）、安全约束满足（越来越多地通过分层或不确定性感知的二次规划求解控制屏障函数，以及通过保形风险控制提供形式化概率保证），并在可处理时接受针对规范的形式化验证（如符合 ISO/TS 15066 与 ISO 10218 等安全标准）。由于对学习到或高维组件做完整形式化验证在运行时往往不可处理，验证还必须包括轻量但持续活跃的机制：运行时验证监控特定可检查不变量；为每块融合知识附上置信度与不确定性估计，使低置信知识被降权或标记而非直接行动；当置信度过低无法自主推进时，提供显式的人工确认通路，临时提升人在共享决策回路中的权限。验证被刻意放在每一层推理与行动之间的检查点，而不是系统外边界的单一闸门。
6. **更新（Update）**：新经验必须能改变机器人所知，但不能以破坏架构其余部分所依赖的保证为代价。论文列出持续/增量学习（须受约束以防灾难性遗忘安全相关知识）、元学习（从少量新数据快速适应新用户或新情境，模型无关元学习已被直接适配到外骨骼助力）、安全强化学习（通过约束策略优化等把策略更新限制在已验证安全的策略空间区域）、经验回放、自适应系统辨识等机制。论文提出一条关键原则：每一次知识更新，无论采用何种机制，都必须先通过验证阶段（部署前验证），才允许影响行动，从而把更新与验证闭环，而不是当作单向顺序步骤。论文还把人在回路优化视为一种“实时知识更新通道”：在标志性演示中，踝外骨骼力矩模式在跑步机行走中针对测得的人体代谢成本在线优化，相对无助力的代谢能耗降低约四分之一，并随后被证明可泛化到单踝与双踝配置、跑步以及基于肌肉活动的优化目标。
7. **传播与共享（Sharing）**：在一台机器人或一个用户身上获得并精炼的知识，其价值超出单次部署，但安全转移需要刻意机制。论文列出共享世界模型与机群学习架构、迁移学习与跨平台嵌入（Open X-Embodiment 数据集与 RT-X 模型展示了在 22 种不同机器人本体上的操作技能正向迁移）、联邦学习（已在卒中康复机器人网络与隐私保护机器人手术中提出）、机器人基础模型、仿真到现实迁移与数字孪生、肌肉骨骼仿真作为可共享知识源（OpenSim 等开放社区维护的框架，其模型在很大程度上与本体无关，因此某位患者估计的肌肉力-速度关系不随所配外骨骼改变，是跨设备知识转移与复用的自然候选）、生成式 AI 作为共享经验知识的场景生成机制，以及机群规模的知识共享（论文引用复杂系统科学与多智能体强化学习交叉的工作，指出群体协作智能呈现吸引域结构、路径依赖迟滞等不可还原为单次两两转移的集体动力学）。

**公式**

```text
$u(t)=\pi\Big(x_{p}(t),x_{k}(t),x_{c}(t)\Big)$
```

**白话：**白话解释：控制动作 u 不再只是物理状态 x_p 的函数（经典 $u=f(x_p)$），而是三个联合演化状态的函数。x_p 是物理状态：机器人关节位置与速度、可观测的人体运动学与动力学状态、接触几何等环境变量。x_k 是知识状态：机器人当前的信念，包括融合后的知识图谱或等价表示、学习到的模型参数、附着在每个信念上的置信度与不确定性估计、最近一次验证的结果。x_c 是协作状态：描述人与机器人之间关系的变量，包括当前决策权限分配、相互信任估计、人与机器人意图一致程度、耦合运动的同步质量、当前选定的助力水平。论文强调 π 不是单一整体函数，而是 §6 各阶段的复合：$x_p,x_k,x_c$ 经融合与推理得到 $\tilde{x_k},\tilde{x_c}$，经验证再得到 $\tilde{x_k},\tilde{x_c}$，再经协作感知的控制综合得到 u。

**公式**

```text
$x_{c}(t+1)=f_{c}\Big(x_{c}(t),e(t),u(t)\Big),\qquad y_{c}(t)=h_{c}(x_{c}(t))+v(t)$
```

**白话：**白话解释：协作状态 x_c 被当作一个内部、不能直接观测、有自身动力学的状态，由交互误差信号 e(t) 驱动（e(t) 通常由架构中别处已计算的量构造：机器人预测动作与观察到的人体动作之间的分歧、交互力残差、或任务性能误差），并且只通过一个低维输出 y_c(t) 显露出来。y_c 是可观测的“协作指数”（可解释的置信度或信任分数，直接类比共享自主中的仲裁权重，但现在被理解为输出而非独立启发式），v(t) 是观测噪声，反映 y_c 只是对 x_c 的不完美窗口。从观测到的 y_c 序列估计 x_c 就是标准滤波问题：若 f_c、h_c 线性化则用卡尔曼滤波，若把 x_c 当作 POMDP 信念则用粒子或贝叶斯滤波。论文还给出协作状态演化的另一形式 $\dot{x}_{c}=f_{c}(x_{c},x_{c},x_{k},\pi_{H},\pi_{R})$，其中 π_H、π_R 表示演化中的人与机器人策略，把协作状态与确定性强化学习动力学（Q-learning、SARSA、actor-critic 的确定性极限可写成耦合常微分方程）连接起来。

> **贯穿例子：卒中幸存者楼梯攀爬训练中的一步**
>
> 论文 §3.4 给出一个具体场景：一台下肢外骨骼在康复训练后期辅助一位卒中幸存者做楼梯攀爬练习。高层：任务与语义知识编码“当前临床协议要求在上楼过程中逐步减少助力”，而人类知识携带“过去几分钟疲劳估计持续上升”。这两块知识被联合融合与推理：高层不再按协议名义继续减少助力，而是提出一个更保守的修正目标传给中层。中层协作层：该提议对照控制知识（哪些助力策略在与当前估计的人体动力学组合时是稳定的）和当前协作状态（用户在本会话和以往会话中表达过即使疲劳也倾向保持独立）进行检查；中层必须调和这些考虑——正是 §7.2 讨论的冲突知识问题——并为即将到来的一步生成具体的助力比例轨迹。低层物理层：该轨迹被实现为时变阻抗曲线，并持续对照安全知识（该关节、该用户已验证的安全力矩与力包络）检查。如果这一步中感知到的交互力偏离融合知识的预测——例如用户脚部放置比当前生物力学模型假设的更不稳定——这一偏差立即作为反馈向上传播，在下一步规划之前更新人类知识估计，而不是只在练习结束时更新。论文指出，这单独一步同时演练了获取、表示、融合、推理、验证、更新与传播，跨越全部三层，说明为什么知识生命周期而非任何单层的内部逻辑才是操作性的分析单元。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

需要先说明：这篇论文是概念与组织性论文，不是实验论文。材料中没有报告任何自建系统的训练、推理或基准测试结果，也没有给出 CLCI 架构本身的定量性能数字。因此“主结果”应理解为论文提出的架构性产物与它引用的既有实证证据，而不是本文方法在某个数据集上的成绩。论文自述的六项贡献是：跨层协作控制架构（组织为知识流水线而非控制器层级）、六类知识分类法、十一项协作能力分类法、显式知识生命周期、三状态数学表述、十年路线图与十二项大挑战。

*论文提出的主要架构性产物（据摘要与 §1.3）*

| 产物 | 内容 | 材料中的定位 |
| --- | --- | --- |
| 跨层架构 | 组织为知识流水线而非控制器层级；三层时间尺度分解（高层秒到分钟、中层数十到数百毫秒、低层毫秒级） | §1.3、§3.1–3.3 |
| 六类知识 | 物理知识、人类知识、控制知识、安全知识、任务与语义知识、经验知识 | §1.3、§5.1–5.6 |
| 十一项协作能力 | 人类意图理解、共享决策、自适应助力、安全物理交互、运动同步、可信协作、韧性协作、个性化协作、终身协作学习、仿真到现实鲁棒性、共适应相互学习 | §1.3、§4 |
| 知识生命周期 | 获取、表示、融合、推理、验证、更新、共享七阶段，贯穿整个控制层级 | §1.3、§6 |
| 三状态数学表述 | 在经典 $u=f(x)$ 上扩展显式知识状态与协作状态，统一微分博弈、共享自主与信任动力学传统 | §1.3、§8.5 |
| 路线图与大挑战 | 十年路线图与十二项大挑战，指向跨层知识流问题本身 | §1.3、§9、§10 |

论文引用的实证证据来自既有文献，而非本文实验。材料中可核对的数字包括：Open X-Embodiment 数据集与 RT-X 模型展示了在 22 种不同机器人本体上的操作技能正向迁移；人在回路优化中，踝外骨骼力矩模式在跑步机行走中针对测得的人体代谢成本在线优化，相对无助力的代谢能耗降低约四分之一；一个 208 肌肉的肌肉骨骼模型与髋外骨骼物理仿真耦合，通过多网络架构在仿真中训练后零样本部署到无缆硬件，在行走、跑步和爬楼梯中取得显著代谢成本降低。论文还引用下肢外骨骼控制策略的系统综述，指出其独立收敛到与 CLCI 相同的三层分解——作者据此认为分解本身不新颖，CLCI 新增的是层间接口携带带来源与置信度的知识对象。

> **读数字前先看条件**
>
> 上述数字全部来自论文引用的既有工作，不是 CLCI 架构的实测结果；它们分别对应不同的设备、任务、人群与实验条件（如踝外骨骼跑步机行走、髋外骨骼仿真到硬件零样本迁移、跨 22 种本体的操作技能迁移），不能合并成对 CLCI 的性能声明。论文没有报告任何 CLCI 原型的实现、训练或评估数字；材料中也没有给出十一项能力的量化评测结果。因此，任何关于“CLCI 提升了多少”的说法都超出材料支持范围。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“论文是概念与组织性贡献、不是综述”的定位；S2 支持六项贡献的列举；S3 支持“分解本身不新颖、CLCI 新增的是知识接口”这一关键区分。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **CLCI 架构本身的组件消融（如去掉验证阶段、去掉知识接口、去掉某类知识）** ｜ 状态：未报告
  - 设置：论文未报告任何 CLCI 原型的实现或对照实验。
  - 结果：材料中没有此类实验的数字或定性结果。
  - 判断：论文是概念与组织性论文，未做架构级消融；不能据此判断各组件对性能的贡献。
- **三层时间尺度分解的新颖性检验** ｜ 状态：已报告
  - 设置：论文把自身三层分解与下肢外骨骼控制策略的系统综述所收敛的三层分解对照。
  - 结果：论文指出系统综述独立收敛到基本相同的三层分解，并据此承认分解本身不新颖。
  - 判断：分解不是本文贡献；本文新增的是要求层间接口携带带来源与置信度的知识对象。这是论文自述的定位判断，不是消融实验。
- **知识融合是否默认有益的分析** ｜ 状态：已报告
  - 设置：论文讨论多模态融合（如表面 EMG 与 EEG 融合、朴素多模态融合在模态退化时的脆弱性）。
  - 结果：论文指出融合并非默认有益，何时融合有益、何时应避免而采用鲁棒单源估计是开放且研究不足的问题。
  - 判断：这是论文自述的分析性判断，没有给出定量消融；它明确把该问题留作开放问题。
- **三状态数学表述的稳定性/无源性验证** ｜ 状态：未报告
  - 设置：论文提出 $u=\pi(x_p,x_k,x_c)$ 与协作状态动力学，并讨论知识演化下的无源性与稳定性。
  - 结果：论文明确称该表述“刻意抽象而非完全指定的控制律”，并把联合 $(x_p,x_k,x_c)$ 系统的稳定性、无源性、安全性保证的严格发展列为最重要的开放数学问题之一。
  - 判断：没有形式化证明或数值验证；论文自述这是开放问题。
- **跨层知识流保真度与及时性的评估协议** ｜ 状态：未报告
  - 设置：论文指出基准与指标几乎普遍限定在单层，跨层失败对现有评估不可见。
  - 结果：论文呼吁建立衡量跨层知识流保真度与及时性的标准方式，但材料中没有给出具体协议或实验。
  - 判断：论文把评估协议列为大挑战之一（第 10 项），未提供实现或验证。

把上述状态放在一起看：论文唯一“reported”的分析性判断是三层分解不新颖（并据此把贡献定位在知识接口）以及融合并非默认有益；其余与组件有效性、稳定性证明、评估协议相关的项都是 not_reported，因为论文没有实现原型、没有做对照实验、也没有给出形式化证明。需要特别说明：材料在 §11 之后被截断，因此不能排除被截断部分包含更多分析；但就现有材料而言，没有任何架构级消融或定量对照可供判断。论文自身也把大量问题明确列为开放问题（§10 的十二项大挑战），这与“未报告消融”的状态一致，而不是“消融无效”。

**论文自述的局限与开放问题（据 §10 与 §8.5.2）**

- 知识表示：没有单一表示能同时服务毫秒级物理控制与会话级临床推理；近期路径是分层表示加显式双向翻译接口，而非通用表示。
- 安全保证：能否建立同时跨越感知、规划、学习与控制的安全保证，而不是在各层分别证明并假设其他层成立，仍是开放问题。
- 冲突知识调和：在硬实时约束下如何既可证明安全又对人可读地调和冲突知识（如任务紧迫性与执行器健康），未解决。
- 持续学习稳定性：如何使持续学习可证明稳定，使任何单次更新都不冒安全回退风险，灾难性遗忘即使在纯计算场景也只部分解决。
- 跨本体迁移：物理与控制知识本质上是本体特定的，现有跨本体迁移结果虽 promising 但远未通用。
- 信任计算化：如何表示、在线测量并把信任纳入控制综合，仍是数十年未完全解决的问题。
- 可解释性：机器人能否产生既忠实于实际计算又对非专家用户或临床医生可理解的协作决策解释。
- 数字孪生在线参与：多数康复机器人数字孪生仍是离线设计与测试工具，未接入在线控制回路。
- 基础模型的物理接地：主要在互联网规模文本与图像上训练的基础模型，能否在安全关键物理交互中成为可靠的任务与语义知识来源。
- 评估协议：现有基准孤立评估单层，缺少评估整体跨层协作智能的基准与协议。
- 仿真到现实：能否把 sim-to-real 差距作为常规工程实践关闭，而非逐案演示。
- 监管与同意：对知识状态（因而行为）在使用者一生中持续变化的医疗设备，何种监管与同意框架合适，回滚、可审计性与再认证如何内建。
- 数学表述的抽象性：三状态表述是刻意抽象的，而非完全指定的控制律；联合系统的稳定性、无源性、安全性保证的严格发展是开放数学问题。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 辅助与康复机器人的架构仍是分隔的，感知、规划、控制、安全与学习模块基本独立运行；作者认为这种碎片化是安全、自适应、可信协作的根本障碍。
- 协作智能来自知识在整个控制层级上的持续流动与演化，而不是任何单一层的复杂化。
- 提出 CLCI：以知识为中心的架构，包含六类知识、十一项协作能力、七阶段知识生命周期、三状态数学表述、十年路线图与十二项大挑战。
- 三层时间尺度分解本身不新颖（与既有系统综述收敛一致）；新增的是层间接口携带带来源与置信度的知识对象，以及验证作为每层一等阶段、更新与共享内建于架构。
- 把康复自主性连续谱的当前位置当作任务与语义知识的一部分，使同一架构能跨越整个连续谱。
- 把微分博弈、共享自主/仲裁、信任状态空间三条数学传统统一到共享知识状态 $x_k$ 上，而不是并排运行三个独立模块。

**结论成立的条件**

- 论文是概念与组织性贡献，其主张的成立条件是“把协作智能重述为知识流问题”这一视角本身的可操作性，而不是任何定量性能声明。
- 三层分解与既有外骨骼控制实践对齐，是论文借力的前提；论文明确承认分解不新颖。
- 三状态数学表述是刻意抽象的共享语言，其价值在于提出问题的形式，而非提供可直接部署的控制律；稳定性、无源性、安全性保证尚未建立。
- 论文引用的实证数字（如约四分之一代谢能耗降低、22 种本体迁移、208 肌肉模型零样本迁移）来自既有工作，各自对应特定设备、任务与条件，不能合并为对 CLCI 的性能声明。
- 论文对融合“并非默认有益”、EMG 相对 IMU 更脆弱的判断，是分析性主张，其适用性依赖具体任务与信号质量条件。

**仍不确定或未覆盖的部分**

- 材料中没有 CLCI 原型的实现、训练或评估数字；任何架构级消融或对照实验均未报告。
- 跨层知识流保真度与及时性的评估协议被列为大挑战，但未给出具体协议或实验。
- 联合 $(x_p,x_k,x_c)$ 系统的稳定性、无源性、安全性保证的严格数学发展是开放问题。
- 知识表示的分层翻译接口如何设计与验证，论文只给出方向性主张，未给出具体方案或验证。
- 材料在 §11 之后被截断，被截断部分是否包含更多分析或实验无法从现有材料判断。
- 与其他同方向论文的比较：需与其他篇的证据对照后再比较；本篇材料不足以支持任何排名或统一结论。

> **带走一句话**
>
> 这篇论文的贡献不是证明某个算法更好，而是把辅助与康复机器人的协作问题重述为“跨层知识流”问题，并给出使这一视角可操作的分类法与生命周期；它值得带走的是设计工件与问题表述，而不是可复现的性能数字——后者需要后续实现与验证。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §1.3 Scope and Contributions 第 1 段 — “This paper is not a survey of existing intent-recognition, control, or learning methods; excellent surveys of each already exist within their respective subfields [98, 4, 106, 151]. Our contribution is instead conceptual and organizational: a way of seeing cooperative intelligence in assistive robotics as a single knowledge-flow problem, together with the specific taxonomies and lifecycle needed to make that view actionable.” 支持：论文是概念与组织性贡献、不是综述的定位。
- **[S2]** §1.3 Scope and Contributions 贡献列表 — “First, a cross-layer architecture for cooperative control, organized as a knowledge pipeline rather than a controller hierarchy.” 支持：六项贡献中的第一项：跨层架构组织为知识流水线而非控制器层级。
- **[S3]** §3.3 Timescales and Interfaces of the three layers 末段 — “Systematic reviews of lower-limb exoskeleton control strategies converge on essentially this same three-tier decomposition independently of any knowledge-centric framing [42, 24], which we take as evidence that the decomposition itself is not novel; what the CLCI adds is the requirement that the interfaces between these three tiers carry knowledge objects, with provenance and confidence attached, as emphasized in Section 3.5, rather than the bare numeric setpoints that most existing hierarchical exoskeleton controllers exchange.” 支持：三层分解不新颖、CLCI 新增的是知识接口这一关键区分。
- **[S4]** §1.1 Motivation 第 1 段 — “Cooperation, in other words, is present in name but absent in the architecture: nothing in the system exists to make the pieces cooperate with one another about what they collectively know.” 支持：背景中“协作名义上存在、架构上缺席”的诊断。
- **[S5]** §2 Why Current Cooperative Control Architectures Are Insufficient 第 2 段 — “None of these evaluation regimes, nor the architectures that produce them, explicitly asks the question that matters most for cooperative intelligence: does knowledge produced at one layer correctly and safely reach every other layer that needs it, in a form that layer can use, quickly enough to matter?” 支持：缺口：现有评估体系不追问跨层知识是否及时、正确、安全地到达需要它的层。
- **[S6]** §2 Why Current Cooperative Control Architectures Are Insufficient 第 3 段 — “A system can score well on intent-recognition accuracy, well on tracking error, and well on constraint-violation rate, and still fail as a cooperative partner, because none of those three metrics measures whether the intent estimate, the tracking objective, and the constraint set were ever reconciled with one another in the first place.” 支持：缺口：单层指标都好的系统仍可能作为协作伙伴失败。
- **[S7]** §3.5 What Distinguishes This Framework from a Conventional Control Hierarchy 第 1 段 — “First, the interfaces between layers are knowledge interfaces, not merely signal interfaces: a message passed from the mid-level to the low-level layer is not just a desired impedance value, but that value together with its provenance, its confidence, the assumptions under which it was computed, and a pointer to the knowledge that justifies it.” 支持：解决思路：层间接口从信号接口升级为知识接口。
- **[S8]** §3.1 Overview 列表 — “Verify that knowledge and the decisions built on it are physically consistent, safe, and sufficiently certain before they are acted upon [126, 29, 152, 174, 5, 106];” 支持：知识生命周期中验证阶段的要求。
- **[S9]** §3.4 A Worked Scenario 第 1 段 — “At the high-level layer, task and semantic knowledge encodes the fact that the current clinical protocol calls for graduated reduction of assistance during stair ascent, while human knowledge carries a fatigue estimate that has been rising over the past several minutes, in the manner of learned fatigue- and intent-sensitive assistance models [121, 117, 208].” 支持：贯穿例子：卒中幸存者楼梯攀爬训练中高层融合任务知识与疲劳估计。
- **[S10]** §3.4 A Worked Scenario 末段 — “This single stair-climbing step therefore exercises acquisition, representation, fusion, reasoning, verification, update, and propagation simultaneously, across all three layers, illustrating why we regard the knowledge lifecycle of Section 6 as the operative unit of analysis rather than any one layer’s internal logic considered alone.” 支持：贯穿例子说明知识生命周期而非单层逻辑是操作性分析单元。
- **[S11]** §8.5.2 The Unified Cooperative Controller — “$u(t)=\pi\Big(x_{p}(t),x_{k}(t),x_{c}(t)\Big)$” 支持：三状态数学表述：控制动作是物理、知识、协作三状态的函数。
- **[S12]** §8.5.2 The Unified Cooperative Controller 末段 — “This three-state formulation is deliberately abstract rather than a fully specified control law; its purpose is to give the field a compact, shared mathematical language in which to pose cross-layer cooperative control problems” 支持：三状态表述是刻意抽象的共享语言，而非完全指定的控制律。
- **[S13]** §8.6.1 Cooperation State as a Controlled, Partially Observed Dynamical System — “$x_{c}(t+1)=f_{c}\Big(x_{c}(t),e(t),u(t)\Big),\qquad y_{c}(t)=h_{c}(x_{c}(t))+v(t)$” 支持：协作状态作为受控、部分可观测的动力学系统。
- **[S14]** §6.2 Knowledge Representation 第 1 段 — “This is arguably the foundational open problem of the entire architecture.” 支持：知识表示是整个架构最基础性的开放问题。
- **[S15]** §6.3 Knowledge Fusion 末段 — “Fusion is not always beneficial by default.” 支持：融合并非默认有益的分析性判断。
- **[S16]** §6.6 Knowledge Update 第 2 段 — “In a landmark demonstration, ankle-exoskeleton torque patterns were optimized online against measured human metabolic cost during treadmill walking, reducing metabolic energy consumption by roughly a quarter relative to no assistance” 支持：论文引用的既有实证数字：踝外骨骼在线优化相对无助力代谢能耗降低约四分之一。
- **[S17]** §6.7 Knowledge Sharing 第 1 段 — “as demonstrated at scale by the Open X-Embodiment dataset and RT-X models, which show positive transfer of manipulation skill across 22 distinct robot embodiments [145]” 支持：论文引用的既有实证数字：跨 22 种机器人本体的操作技能正向迁移。
- **[S18]** §4.10 Sim-to-Real Robustness and Transfer 第 1 段 — “The clearest existing demonstration of this capability at scale is a system in which a detailed 208-muscle musculoskeletal model was coupled to a physics-based simulation of a hip exoskeleton” 支持：论文引用的既有实证：208 肌肉肌肉骨骼模型与髋外骨骼仿真耦合的零样本迁移。
- **[S19]** §1.4 The Rehabilitation Autonomy Continuum 末段 — “We treat the current position on this continuum as itself a piece of task and semantic knowledge (Section 5.5) – specifically, as part of the clinical-protocol-stage information that the high-level layer maintains – so that a single architecture can span the full continuum rather than requiring a categorically different control system at each stage.” 支持：把康复自主性连续谱的当前位置当作任务与语义知识的一部分。
- **[S20]** §8.6.3 Why This Constitutes a Genuine Synthesis, Not a Superposition 第 1 段 — “In the proposed framework, the three directions share state: the human-cost weights that parameterize the game (Direction 1) are themselves entries in the same knowledge state $x_{k}$ that the arbitration output $y_{c}$ (Direction 2) and the trust dynamics $f_{c}$ (Direction 3) are computed from and act upon.” 支持：三条数学传统通过共享知识状态实现真正综合而非并排叠加。
- **[S21]** §10 Grand Challenges 第 1 项 — “How should heterogeneous knowledge be represented consistently across all layers of the control hierarchy, given that no single representation currently serves both millisecond-rate physical control and session-scale clinical reasoning well?” 支持：论文自述的开放问题：跨层一致表示。
- **[S22]** §10 Grand Challenges 第 10 项 — “What benchmarks and evaluation protocols are needed to assess cross-layer cooperative intelligence as a property of the whole system, given that existing benchmarks evaluate individual layers in isolation?” 支持：论文自述的开放问题：缺少评估整体跨层协作智能的基准与协议。

**论文自述局限**

- 论文是概念与组织性贡献，不是综述，也不是实验论文；材料中没有 CLCI 原型的实现、训练或评估数字，也没有架构级消融或对照实验。
- 知识表示是整个架构最基础性的开放问题：没有单一表示能同时服务毫秒级物理控制与会话级临床推理；近期路径是分层表示加显式双向翻译接口，而非通用表示。
- 三状态数学表述是刻意抽象的共享语言，而非完全指定的控制律；联合 $(x_p,x_k,x_c)$ 系统的稳定性、无源性、安全性保证的严格发展是开放数学问题。
- 安全保证能否同时跨越感知、规划、学习与控制，而不是在各层分别证明并假设其他层成立，仍是开放问题。
- 冲突知识在硬实时约束下如何既可证明安全又对人可读地调和，未解决。
- 持续学习如何可证明稳定、使任何单次更新都不冒安全回退风险，灾难性遗忘即使在纯计算场景也只部分解决。
- 跨本体迁移：物理与控制知识本质上是本体特定的，现有跨本体迁移结果虽 promising 但远未通用。
- 信任如何计算化表示、在线测量并纳入控制综合，仍是数十年未完全解决的问题。
- 可解释性：机器人能否产生既忠实于实际计算又对非专家用户或临床医生可理解的协作决策解释。
- 数字孪生多数仍是离线设计与测试工具，未接入在线控制回路。
- 基础模型能否在安全关键物理交互中成为可靠的任务与语义知识来源，主要在操作场景演示。
- 缺少评估整体跨层协作智能的基准与协议；现有基准孤立评估单层。
- 仿真到现实差距能否作为常规工程实践关闭，而非逐案演示。
- 对知识状态（因而行为）在使用者一生中持续变化的医疗设备，何种监管与同意框架合适，回滚、可审计性与再认证如何内建。
- 材料在 §11 之后被截断，被截断部分是否包含更多分析或实验无法从现有材料判断。

**建议后续验证**

- 实现一个最小 CLCI 原型（例如三层外骨骼控制栈加知识对象接口），在仿真或台架上验证层间知识对象（带来源与置信度）相比裸数值设定点是否改善跨层失败场景（如执行器降额未传播到规划层、疲劳估计未到达导纳控制器）。
- 为“跨层知识流保真度与及时性”设计可操作的评估协议与指标，并在至少一个康复/辅助任务上做对照实验，检验论文关于现有单层指标看不见跨层失败的论断。
- 对三状态表述 $u=\pi(x_p,x_k,x_c)$ 在简化线性化设定下做稳定性与无源性分析，检验论文提出的“知识更新需附带能量行为变化界”这一建议是否可行。
- 对知识表示的分层翻译接口做具体设计与验证（如高层有限状态机/知识图谱与低层连续状态估计之间的双向翻译），检验论文“翻译接口比通用表示更可行”的判断。
- 在真实或高保真仿真的人机交互任务中检验融合“并非默认有益”的论断：比较可靠性感知融合与鲁棒单源估计在模态退化条件下的表现。
- 把验证阶段作为每层检查点实现，并测试“每次知识更新必须先通过验证”这一原则在在线更新场景下对安全回退与性能的影响。
- 对论文引用的既有实证数字（约四分之一代谢能耗降低、22 种本体迁移、208 肌肉模型零样本迁移）在其原始条件下复核，并明确它们不能合并为对 CLCI 的性能声明。
- 与其他同方向论文的证据对照后再比较 CLCI 的定位与取舍；本篇材料不足以支持任何排名或统一结论。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49009/fig-01.png)

*图 1：Figure 1 : CLCI Knowledge Flow Pipeline. The pipeline transforms raw perception into shared, verified knowledge and cooperative actions through continuous learning, verification and collaboration. ｜ 出处：https://arxiv.org/html/2612.49009v1/images/kflow.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49009/fig-02.png)

*图 2：Figure 3 : Unified Controller: Three State Framework and Information Flows ｜ 出处：https://arxiv.org/html/2612.49009v1/images/math.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49009/fig-03.jpg)

*图 3：Figure 4 : An interplay of Unified Controller and ethical, regulatory and other post-deployment consideration. ｜ 出处：https://arxiv.org/html/2612.49009v1/images/ethical.jpg*

---

## 论文 E｜Weighted Multi-Robot Patrolling: Constant-Factor Approximations on Trees

> **本篇主线：**树上加权多机器人巡逻：近似比只依赖机器人数k，不依赖权重比ρ

- 方向：VLA
- 任务：VLA · arXiv cs.DS
- 原文链接：https://arxiv.org/abs/2612.48944v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

持续监控要求一队机器人在无限时间范围内反复访问重要地点，例如机器人监视、海洋采样和基础设施巡检，因为早先观测得到的信息会过时。核心问题是如何协调重复访问，使任何地点都不会无人照看太久。不同应用强调最坏情况空闲时间、期望返回时间或抵御策略性攻击者；本文研究访问之间的最坏情况间隔，并带有站点特定优先级和同质机器人。

设 $L_v$ 表示站点 $v$ 的最长无访问间隔，$w_v>0$ 表示其重要性；目标是极小化 $\max_v w_v L_v$，因此权重加倍的站点必须在相同代价下以一半时间被重访。等价地，一个调度代价至多 $C$ 当且仅当每个站点 $v$ 的延迟至多 $C/w_v$，这把加权延迟极小化与带个体等待时间约束的巡逻联系起来。

这篇论文值得读的地方在于：它针对树度量给出近似比只依赖机器人数 $k$、不依赖权重比 $\rho=w_{\max}/w_{\min}$ 的近似算法，并证明树上加权巡逻对每个固定 $k\ge 1$ 都是强 NP 难的。也就是说，树结构既让近似成为可能，又不足以让精确优化变容易。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

本文属于多机器人巡逻/持续监控的算法研究线，具体是加权 min-max 延迟多机器人巡逻问题。输入是一棵有限树 $T$，边长为正有理数，站点集合 $\mathcal{V}$ 有限非空，每个站点有正有理权重 $w_v$，以及 $k$ 个同质单位速度机器人；机器人可以等待、反向，并可从树中任意位置出发。

输出是一个 $k$ 机器人调度，即 $k$ 条 1-Lipschitz 轨迹 $f_1,\ldots,f_k:[0,\infty)\to T$。站点 $v$ 的延迟 $L_v$ 是 $\operatorname{Vis}(v)$ 补集中区间长度的上确界；成功标准是使 $\max_v w_v L_v$ 尽可能小。论文用 $\operatorname{OPT}_k$（或 $\operatorname{OPT}$）表示所有调度中最大加权延迟的下确界。

> **任务设定要点**
>
> 站点是树上的有限点集，边内部也可作为度量空间的一部分；机器人经过站点即算访问。若 $n\le k$，每个站点停一个机器人即可使 $\operatorname{OPT}_k=0$。论文还研究路径这一特殊树形，以及树上决策问题的 NP 难度。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在权重比 $\rho$ 上。一般度量下，单机器人无权问题包含旅行商问题；树上无权情形容易，因为对应巡回把生成子树每条边遍历两次。但权重不等时，调度必须组合时间尺度相差很大的访问，难度不同。多机器人时，把站点划分成独立路线也可能次优，因为站点可以被合作服务。

**前作/既有路线及其局限**

- Alamdari、Fata 和 Smith [3] 对单机器人给出 $O(\log n)$ 和 $O(1+\log\rho)$ 近似；但只处理单机器人。
- Afshani 等 [1] 对一般度量下 $k$ 机器人给出 $O(k^2(1+\log\rho))$ 近似；因子依赖 $\rho$。
- Chen、Hung 和 Klasing [8] 用多类最小生成森林把一般度量改进到 $O(k(1+\log\rho))$；其分析按权重类分别处理，下界只认证最贵类，而调度要支付所有类，因此因子仍依赖 $\rho$。
- 均匀权重下 [2] 给出 $2(1-1/k)$ 的循环调度最优性，并得到一般度量下固定 $k\ge 2$ 的 $(3(1-1/k)+\varepsilon)$ 近似；但不等权重需要不同处理。
- 路径上，[1] 对任意固定机器人数给出 $12$ 近似，运行时间 $(n\rho)^{O(k)}$；本文改进到 $4+\varepsilon$。
- 补货问题 [6] 在树上给出平均日巡游代价 $2$ 近似和最大代价 $6$ 近似，但其离散日仓库模型不同于连续延迟极小化。

> **缺口一句话**
>
> 前作按权重类分别认证最优值，无法把不同权重类共享的旅行只计一次，因此近似因子依赖 $\rho$；本文要找一个能把共享旅行一次性计入的下界，使树上近似比只依赖 $k$。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文改的环节是“下界如何计费”，而不是换一个更复杂的调度模板。前作按权重类分别认证最优值，导致下界只覆盖最贵类，而调度要支付所有类，于是因子带 $\rho$。本文在树上利用边结构：删除一条边会把树分成两部分，机器人只能通过该边连接，因此可以把不同重访周期的站点旅行联合计入。

具体做法是：先贪心聚类到至多 $k$ 个仓库，每个簇一个机器人；机器人重复“帧”，每帧先走重站点固定巡回，再走一族按 2 的幂周期访问轻站点的巡回；帧长由一个边负载 $\Phi=2\sum_e \ell_e/p_e$ 控制，其中 $p_e$ 是边 $e$ 下方最短周期，因此每条边对所有权重类只付一次。关键步骤是把 $\Phi$ 计入任意近最优调度：把时间切成 $3\operatorname{OPT}/\bar w$ 的板，把簇内旅行闭合成过仓库的曲线，这些曲线必须在每 $p_e$ 个连续板中穿过每条边两次。

> **改动逻辑**
>
> 把“按权重类分别计费”换成“按边计费一次”，是去掉 $\rho$ 依赖的核心。树上每条边是不同周期站点共享的瓶颈，边负载 $\Phi$ 同时覆盖重站点固定巡回和轻站点周期巡回，因此下界可以一次性支付共享旅行。

> **借力点、代价与适用边界**
>
> 借力点是树的无环结构和仓库守卫引理：仓库附近总有机器人，因此每个板中一次连接便宜，其余 $k-1$ 次连接最多付簇半径。代价是第一个界出现二次项 $2k^2+5k+1$；第二个界通过收缩守卫球去掉一个机器人，把连接路径并成至多 $k+1$ 个叶子的子树，得到线性 $k$ 的 $28k-12+\varepsilon$。这些结果只在树度量上成立；一般度量下前作因子仍依赖 $\rho$，论文不声称对所有 $k$ 和 $\rho$ 都优于一般度量界。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法从输入树、站点权重和机器人数 $k$ 出发，输出一个显式或残差类表示的周期调度。论文给出两个互补的树上算法：第一个用贪心聚类和帧调度得到 $(2k^2+5k+1)$ 近似；第二个用收缩球构造簇，得到 $(28k-12+\varepsilon)$ 近似。路径上另有 $(4+\varepsilon)$ 近似。

*输入输出与成功标准*

| 项目 | 内容 |
| --- | --- |
| 输入 | 有限树 $T$、正有理边长 $\ell_e$、有限站点集 $\mathcal{V}$、正有理权重 $w_v$、机器人数 $k$ |
| 输出 | 定理 1.1(i)：残差类表示的周期调度；定理 1.1(ii)：每个机器人重复显式列出的有限仓库巡回与等待序列 |
| 成功标准 | 最小化 $\max_v w_v L_v$，并与 $\operatorname{OPT}_k$ 比较近似比 |
| 运行时间 | 定理 1.1(i) 多项式时间；定理 1.1(ii) 运行时间和输出大小对输入位长与 $1/\varepsilon$ 多项式 |

**树上 $(2k^2+5k+1)$ 近似的主线**

1. **贪心聚类**：按权重非增排序站点，扫描时第一个站点成为仓库；站点 $v$ 分配给第一个满足 $d(a,v)\le k\lambda/w_a$ 的已有仓库，否则成为新仓库；若出现第 $k+1$ 个仓库则失败。只测试 $O(n^2)$ 个临界值 $\lambda=w_u d(u,v)/k$，取最小成功值。
2. **每簇一个机器人，构造帧**：对簇 $A$ 以仓库 $a$ 为根，权重归一化 $\tilde w_v=w_v/\bar w$。高站点 $\tilde w_v\ge 1/3$ 用固定深度优先巡回 $Q$；低站点取最小 2 的幂 $p_v\ge 1/(3\tilde w_v)$，用递归树调度器生成周期巡回 $P_t$。帧 $t$ 依次走 $Q$、$P_t$，再在仓库等待。
3. **用边负载控制帧长**：对每条边定义 $p_e=\min\{p_v:v\text{ 在 }e\text{ 下方}\}$，簇负载 $\Phi=2\sum_{e\in E(S)}\ell_e/p_e$。证明帧长 $M\le 2\Phi+2R$，其中 $R$ 是簇子树半径。
4. **把负载计入任意近最优调度**：把时间切成 $\Delta=3C/\bar w$ 的板，把每个机器人在板内对簇的访问闭合成过仓库的曲线 $W_j$。每 $p_e$ 个连续板必须访问边 $e$ 下方某站点，因此某条 $W_j$ 穿过 $e$ 两次，得到 $\sum_j \operatorname{dur}(W_j)\ge N\Phi-2\operatorname{len}(S)$。再用仓库守卫引理平均，得到 $\bar w\Phi\le(3k+1/2)\operatorname{OPT}_k+(2k-2)\bar w R$。
5. **合并界**：由贪心聚类 $\bar w R\le k\operatorname{OPT}_k/2$，结合帧延迟界，得到每个站点 $w_v L_v\le(2k^2+5k+1)\operatorname{OPT}_k$。

**公式**

```text
$\Phi:=2\sum_{e\in E(S)}\frac{\ell_e}{p_e}$
```

**白话：**白话解释：$\Phi$ 是簇子树的边负载。每条边 $e$ 的长度 $\ell_e$ 除以它下方最短重访周期 $p_e$，再乘 2 并求和。周期越短、边越长，负载越大；它把不同权重类的旅行合并成一次计费。

**公式**

```text
$\bar w\Phi\le\Bigl(3k+\frac{1}{2}\Bigr)\operatorname{OPT}_k+(2k-2)\bar w R$
```

**白话：**白话解释：仓库权重 $\bar w$ 乘以边负载 $\Phi$，被任意 $k$ 机器人近最优调度控制。右边第一项来自每个板中至多 $k$ 个机器人连接仓库的代价，第二项来自其余 $k-1$ 个机器人最多付簇半径 $R$。

> **贯穿例子：一个簇的帧调度**
>
> 设簇 $A$ 的仓库 $a$ 权重 $\bar w=1$，簇内有一个高站点 $h$ 权重 $0.5$，一个低站点 $v$ 权重 $0.1$。归一化后 $\tilde w_h=0.5\ge 1/3$，$\tilde w_v=0.1<1/3$。高站点用固定巡回 $Q$，长度 $B$；低站点取最小 2 的幂 $p_v\ge 1/(3\cdot 0.1)=3.33$，所以 $p_v=4$。递归树调度器给出周期 4 的巡回 $P_t$，每个低站点在每 4 个连续巡回中被访问一次，且每条巡回长度至多 $D=2(\Phi_L+R_L)$。帧长 $M=B+D$。高站点每帧被访问，间隔至多 $M$，加权延迟 $0.5M\le M$；低站点每 4 帧被访问，间隔至多 $4M+D$，加权延迟 $0.1(4M+D)\le M$。边负载 $\Phi$ 把 $Q$ 和 $P_t$ 对同一条边的使用合并计费。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

论文的主结果是定理 1.1：对有限树上的加权 min-max 延迟巡逻，$k\ge 1$ 时存在多项式时间 $(2k^2+5k+1)$ 近似；对每个有理 $\varepsilon\in(0,1]$，存在确定性 $(28k-12+\varepsilon)$ 近似，运行时间和输出大小对输入位长与 $1/\varepsilon$ 多项式。使用 (i) 当且仅当 $k\le 10$ 可达到 $\min\{2k^2+5k+1,28k-12+\varepsilon\}$。对 $k=1,2,3$，第一个因子分别为 $8,19,34$。

*主要近似保证（数字来自材料）*

| 结果 | 近似因子 | 运行时间/条件 |
| --- | --- | --- |
| 定理 1.1(i) 树 | $2k^2+5k+1$ | 多项式时间；调度用残差类表示 |
| 定理 1.1(ii) 树 | $28k-12+\varepsilon$ | 对输入位长和 $1/\varepsilon$ 多项式；每个机器人重复显式有限序列 |
| 定理 1.2 路径 | $4+\varepsilon$ | 时间 $n^{7k}\rho^{3k+1}\varepsilon^{-3k}\cdot\operatorname{poly}(\text{输入位长},\log(1/\varepsilon))$；对 $\rho$ 的数值多项式，不是位长 |
| 定理 1.3 树 | 强 NP 难 | 对每个固定 $k\ge 1$，即使边长和权重分子分母多项式有界 |

数字解读：第一个界是二次 $k$，第二个界是线性 $k$ 加 $\varepsilon$。与 Chen、Hung 和 Klasing (AAIM 2024) 的 $O(k(1+\log\rho))$ 相比，第二个界去掉 $\rho$ 依赖而保持线性 $k$；因此对每个固定机器人数，两个界都给出常数因子近似。论文明确不声称对所有 $k$ 和 $\rho$ 都优于一般度量界。路径上，$4+\varepsilon$ 改进了 WAFR 2021 的 $12$ 近似，但运行时间对 $\rho$ 的数值多项式，不是对 $\rho$ 的位长多项式。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持主结果：树上两个近似因子、路径 $4+\varepsilon$ 以及强 NP 难结论。

> **读数字前先看条件**
>
> 树上界只对树度量成立；路径界要求 $k$ 固定且运行时间对 $\rho$ 的数值多项式；NP 难结论对每个固定 $k\ge 1$ 成立，即使边长和权重多项式有界。论文不声称对所有 $k$ 和 $\rho$ 都优于一般度量界。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **树上 $(2k^2+5k+1)$ 近似** ｜ 状态：已报告
  - 设置：贪心聚类 + 帧调度 + 边负载计费；$k\ge 1$
  - 结果：多项式时间 $(2k^2+5k+1)$ 近似；$k=1,2,3$ 时因子为 $8,19,34$
  - 判断：第一个树上界成立，因子只依赖 $k$
- **树上 $(28k-12+\varepsilon)$ 近似** ｜ 状态：已报告
  - 设置：收缩守卫球构造簇 + 恢复长度 + 截断周期；$\varepsilon\in(0,1]$
  - 结果：确定性 $(28k-12+\varepsilon)$ 近似，运行时间和输出大小对输入位长与 $1/\varepsilon$ 多项式
  - 判断：第二个树上界去掉 $\rho$ 依赖并保持线性 $k$
- **路径 $(4+\varepsilon)$ 近似** ｜ 状态：已报告
  - 设置：2 的幂时间窗 + 窗口树动态规划 + 网格离散化；固定 $k$
  - 结果：时间 $n^{7k}\rho^{3k+1}\varepsilon^{-3k}\cdot\operatorname{poly}(\text{输入位长},\log(1/\varepsilon))$
  - 判断：改进路径上 $12$ 近似到 $4+\varepsilon$
- **树上强 NP 难** ｜ 状态：已报告
  - 设置：从 Dense Pinwheel Scheduling 归约到加权星形树；每个固定 $k\ge 1$
  - 结果：决策问题强 NP 难，即使边长和权重分子分母多项式有界
  - 判断：树结构不足以使精确加权优化多项式可解
- **组件消融（如去掉边负载计费或去掉收缩球）** ｜ 状态：未报告
  - 设置：材料未给出逐组件消融实验
  - 结果：材料未报告
  - 判断：论文以定理证明而非消融实验呈现；不能从材料判断各组件单独贡献
- **一般度量下与 $\rho$ 无关的界** ｜ 状态：不适用
  - 设置：本文只处理树和路径
  - 结果：材料未报告一般度量结果
  - 判断：该设定下不适用；论文明确不声称对所有 $k$ 和 $\rho$ 都优于一般度量界

分析结论：论文没有做传统意义上的组件消融实验，而是用定理证明展示两个树上界和路径界。第一个树上界的关键是边负载 $\Phi$ 把不同权重类的旅行合并计费；第二个界通过收缩守卫球去掉一个机器人，把连接路径并成至多 $k+1$ 个叶子的子树，从而把二次 $k$ 降为线性 $k$。路径界通过保留两个因子 2（权重取整和窗口可行性到延迟）并搜索精确规范描述，把 $12$ 降到 $4+\varepsilon$。

**论文自述局限**

- 论文不声称对所有 $k$ 和 $\rho$ 都优于一般度量界。
- 路径界运行时间对 $\rho$ 的数值多项式，不是对 $\rho$ 的位长多项式。
- 树上 $(28k-12+\varepsilon)$ 界的输出是显式有限序列，大小对 $1/\varepsilon$ 多项式；第一个界用残差类表示。
- 论文使用 AI 工具辅助文献识别、算法探索和证明开发，作者声明对最终数学正确性负责。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 树上加权 min-max 延迟巡逻有 $(2k^2+5k+1)$ 近似和 $(28k-12+\varepsilon)$ 近似，因子只依赖 $k$，不依赖 $\rho$。
- 对每个固定 $k\ge 1$，树上决策问题是强 NP 难的，即使边长和权重多项式有界。
- 路径上对固定 $k$ 和 $\varepsilon\in(0,1]$ 有 $(4+\varepsilon)$ 近似，改进此前 $12$ 近似。
- 第二个树上界去掉 $\rho$ 依赖并保持线性 $k$；第一个界是二次 $k$。

**结论成立的条件**

- 树度量：有限树、正有理边长、有限站点、正有理权重、同质单位速度机器人。
- 路径界要求 $k$ 固定，运行时间对 $\rho$ 的数值多项式。
- NP 难结论对每个固定 $k\ge 1$ 成立。
- 近似比是相对于 $\operatorname{OPT}_k$ 的最坏情况保证，不是精确最优。

**仍不确定或未覆盖的部分**

- 材料未报告逐组件消融实验，无法从材料判断各组件单独贡献。
- 一般度量下与 $\rho$ 无关的界未在本文处理；需与其他篇的证据对照后再比较。
- 路径界对 $\rho$ 的位长多项式运行时间未给出。
- 论文未报告实际机器人实验或仿真验证。

> **带走一句话**
>
> 树上加权巡逻的近似比可以做到只依赖机器人数 $k$ 而不依赖权重比 $\rho$，代价是接受常数因子近似；同时树结构不足以让精确优化变容易，因为问题对每个固定 $k$ 都是强 NP 难的。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 2 段 — “For tree metrics, we give a polynomial-time $(2k^{2}+5k+1)$ -approximation and, for every $\varepsilon\in(0,1]$ , a $(28k-12+\varepsilon)$ -approximation with running time polynomial in the input length and $1/\varepsilon$.” 支持：树上两个近似因子及其运行时间条件。
- **[S2]** 摘要第 3 段 — “First, we prove that weighted patrolling on trees is strongly NP-hard for every fixed $k \ge 1$, even when all weights and edge lengths are polynomially bounded.” 支持：树上强 NP 难结论。
- **[S3]** 摘要第 3 段 — “Second, on a path, for fixed $k$ and $\varepsilon \in (0,1]$, we obtain a $(4+\varepsilon)$-approximation with running time polynomial in the number of sites, the aspect ratio, $1/\varepsilon$, and the input bit length, improving the previous factor of $12$ for weighted one-dimensional instances from WAFR 2021.” 支持：路径 $(4+\varepsilon)$ 近似及对 $12$ 的改进。
- **[S4]** §1.2 定理 1.1 后段落 — “Using part (i) exactly when $k\leq 10$ achieves $\min\{2k^{2}+5k+1,\ 28k-12+\varepsilon\}$ . For $k=1,2,3$ , the factors in (i) are $8$ , $19$ , and $34$ , respectively.” 支持：两个树上界的切换条件及小 $k$ 因子。
- **[S5]** §1.2 定理 1.2 后段落 — “The bound is polynomial in the value of $\rho$ , not in its bit length.” 支持：路径界运行时间对 $\rho$ 的数值多项式而非位长多项式。
- **[S6]** §1.2 定理 1.3 后段落 — “Even a single robot is thus hard on a tree once weights differ, and unless $\mathrm{P}=\mathrm{NP}$ no exact algorithm on trees runs in time polynomial in $n$ and $\rho$ , unlike the approximation for paths in Theorem 1.2.” 支持：树上精确优化困难，与路径近似形成对比。
- **[S7]** §1.1 相关工作中关于 Chen、Hung、Klasing 的段落 — “Both analyses handle the weight classes separately: the lower bound certifies only the costliest class, while the schedule pays for all of them. Hence their factors depend on $\rho$ even for fixed $k$.” 支持：前作缺口：按权重类分别认证导致因子依赖 $\rho$。
- **[S8]** §1.2 Techniques 段落 — “The frame length is controlled by one edge load $\Phi=2\sum_{e}\ell_{e}/p_{e}$ , where $p_{e}$ is the shortest period below edge $e$ , so every edge is paid for once for all weight classes.” 支持：边负载 $\Phi$ 把不同权重类旅行合并计费的核心机制。
- **[S9]** §3.5 引理 3.7 — “$\bar{w}\Phi\leq\Bigl(3k+\frac{1}{2}\Bigr)\operatorname{OPT}_{k}+(2k-2)\bar{w}R.$” 支持：把边负载计入任意近最优调度的关键不等式。
- **[S10]** §3.6 定理 1.1(i) 证明 — “$w_{v}L_{v}\leq\bar{w}M\leq 2\bar{w}\Phi+2\bar{w}R\leq(6k+1)\operatorname{OPT}_{k}+(4k-2)\bar{w}R\leq(2k^{2}+5k+1)\operatorname{OPT}_{k}.$” 支持：第一个树上近似因子的合并推导。
- **[S11]** §4.4 定理 1.1(ii) 证明 — “$w_{v}L_{v}\leq\bar{w}_{i}M^{\rm cap}_{i}\leq\bigl((16k-13)(1+\xi)+12k+1+\tfrac{\varepsilon}{2}\bigr)\operatorname{OPT}_{k}=(28k-12+\varepsilon)\operatorname{OPT}_{k}.$” 支持：第二个树上近似因子的推导。
- **[S12]** §1.2 定理 1.1 后段落 — “For every fixed $k$ the factor is thus constant regardless of $\rho$ ; we do not claim to beat the general-metric bounds for every $k$ and $\rho$ .” 支持：论文自述不声称对所有 $k$ 和 $\rho$ 都优于一般度量界。
- **[S13]** §6.5 运行时间段落 — “Hence one evaluation of $Q$ takes” 支持：路径动态规划单次评估的运行时间位置；具体公式在下一段。
- **[S14]** §6.5 运行时间段落 — “$O\!\left(n^{7k}\rho^{3k+1}\varepsilon^{-3k}\right)$” 支持：路径算法单次评估 $Q$ 的算术操作数。
- **[S15]** §7 AI Statement — “We used AI tools, including large language models such as Anthropic’s Opus and Fable, and OpenAI’s Sol and Astra, throughout this work to identify relevant literature, develop research ideas, explore algorithmic approaches, and test mathematical arguments.” 支持：论文自述使用 AI 工具辅助研究。

**论文自述局限**

- 论文不声称对所有 $k$ 和 $\rho$ 都优于一般度量界。
- 路径界运行时间对 $\rho$ 的数值多项式，不是对 $\rho$ 的位长多项式。
- 树上 $(28k-12+\varepsilon)$ 界的输出是显式有限序列，大小对 $1/\varepsilon$ 多项式；第一个界用残差类表示。
- 论文使用 AI 工具辅助文献识别、算法探索和证明开发，作者声明对最终数学正确性负责。

**建议后续验证**

- 在具体树实例上实现两个树上算法，核对输出调度是否满足定理中的加权延迟界，并比较实际运行时间与多项式界。
- 对路径算法实现窗口树动态规划，验证 $4+\varepsilon$ 近似在数值上成立，并检查对 $\rho$ 的数值多项式运行时间。
- 构造小规模树实例，用穷举或整数规划求精确最优，与两个近似算法的实际比值对照。
- 验证强 NP 难归约的构造细节，特别是星形树到 Dense Pinwheel Scheduling 的双向对应。
- 在机器人仿真中测试帧调度和残差类表示的可执行性，检查等待、反向和站点经过即访问的假设。

---

## 综合判断

五篇论文的共同点在于都把问题定位在“模块之间的接口或证据使用方式”而非单一模块的容量：A 把高层策略的输出从全身关节收缩为腕踝四点，并把动作块执行从固定基座推广到移动坐标系；B 把“派队”与“复核”两个决策拆开，指出重复计数只能排序不能确认；C 把多种 GNN 物理预测器的差异收敛到图构建与解码两个可替换接口；D 把层间接口从信号接口改为携带来源与置信度的知识接口；E 把下界认证从按权重类分别收费改为按边负载统一收费。它们各自论证：局部模块的改进不会自动解决跨模块的错配、证据误用或收费重复问题。

关键差异在机制、约束与代价。A 的代价是 S0 只近似跟踪腕部目标需 PI 补偿、承诺前缀长度限制可吸收的推理延迟，且依赖训练与部署里程计一致；B 的代价是早派队在假警报密集时浪费队伍时间（450 个/km² 时 Provisional 比等待慢 1.6 分钟），且结论高度依赖假设的复核错误率与复发率机制；C 的代价是统一接口带来固定张量尺寸填充等约束，且探针结果只在简单刚体场景测得；D 的代价是完全没有实现与实验，知识表示被作者自己称为最根本的开放问题；E 的代价是近似因子对 k 有二次或线性依赖，路径算法运行时间关于 ρ 的数值多项式。从并列中能读出的判断是：每篇工作的结论都严格绑定其成立条件——A 绑定里程计一致性与延迟范围，B 绑定复核者错误率与假警报密度，C 绑定训练预算与场景，D 绑定概念论证而非实测，E 绑定树度量与固定 k——脱离这些条件引用数字或主张都会超出材料支持范围。

另一个可读出的判断是证据形态的差异本身值得注意：A 与 C 提供真实或仿真实验数字但样本量与协议有限；B 提供测量加仿真但关键输入是假设值；E 提供理论保证但无运行时间实验；D 只提供概念架构。这意味着在 VLA 方向的系统链条上，不同环节的成熟度与可验证性并不相同，跨篇比较只能停留在问题定位与设计取舍层面，不能转化为统一性能判断。

### 按约束选择，而不是按名次选择

- 若约束是真实人形机器人移动操作且需要类人平滑运动：A 的腕踝四端接口、人类运动先验 S0 与 A-RTC 提供了在 Unitree G1 上验证的方案，但需接受训练与部署里程计一致、推理延迟在承诺前缀覆盖范围内（P=5 约 300 ms）以及每任务 20 次试验的样本量限制。
- 若约束是无人机搜救中检测器反复报警且地面队有限：B 的“早派队 + 持续复核”拆分提供了在假设复核错误率与复发率下的策略比较框架，但需注意其结论依赖复核者误拒率约 0.10、误受率约 0.07 等假设值，且假警报占满队伍时间时等待可能一样快。
- 若约束是需要统一比较多种 GNN 刚体物理预测器或接入 MPC/滤波：C 提供了可替换图构建与解码的流水线及物理合理性探针，但机器人操作场景的定量结果指向先前工作，探针只在简单刚体场景测得，且精度数字绑定 MOVi-A 1500 episode、300 epoch、单种子条件。
- 若约束是辅助/康复机器人的架构设计或需要检查跨层知识流：D 提供了六类知识、十一项能力、七阶段生命周期与三状态表述作为设计清单与词汇表，但论文没有实现与实验，所有“应该”类主张均未验证，适合作为架构讨论框架而非已验证方法。
- 若约束是多机器人巡逻且输入是树度量、机器人数固定：E 提供了近似因子只依赖 k 不依赖 ρ 的树上算法与路径 (4+ε)-近似，但需接受 k 的二次或线性依赖、路径算法运行时间关于 ρ 的数值多项式，以及树上精确求解对每个固定 k≥1 强 NP 难的事实。

### 仍待回答的问题

- A：S1 骨干规模与架构、S0 训练数据量对结果的影响未报告；腕部 PI 补偿对任务成功率的贡献未报告；更长时程、更多物体与场景、不同机器人平台或手型的泛化未覆盖；失败案例的详细分类与安全恢复机制未报告。
- B：真实复核者在复发假警报上的两种错误率及两名复核者犯同样错误的频率未知；真实飞行中人的检测率与假警报密度未测量；不同传感器或视角的验证机器人是否比“仅仅更快”的机器人更有价值未做仿真；带真实队伍的记录演练被列为下一步最需要的测量。
- C：机器人操作场景的定量精度与基线对比未在本文表格给出；网格结构/分辨率敏感性未系统量化；物理合理性与任务性能的关系仍开放；探针套件如何系统扩展到机器人操作场景未解决；更复杂图卷积、其他机器人结构、关节链接触均未测试。
- D：知识表示被作者自己称为整个架构最根本的开放问题；三状态表述相对既有数学传统的定量增益未知；验证放在每层是否优于系统外边界安全门未知；知识融合何时优于最佳单源未知；分类与生命周期用于动力假肢只是建议而非验证。
- E：实际运行时间实验与组件消融未报告；树上界与一般度量界在具体 k 和 ρ 下哪个更优未给出选择准则；路径算法运行时间关于 ρ 的数值多项式在 ρ 很大时的实用性未知；非树图或几何树连续巡逻的加权版本未讨论。

---

> 本文由「研究方向雷达」同方向串讲模式生成：每篇保留完整主线，比较只基于同一问题结构，不画无证据的继承箭头，不排统一榜。
