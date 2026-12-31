# GraphSim: A Library for GNN-based Rigid-Body Physics Prediction

> 单篇精读 · SINGLE

**核心主张：**GraphSim把多种GNN刚体物理预测器统一到一条可替换图构建与解码的流水线，并配探针与机器人应用。

- 作者：Zongyao Yi、Joachim Hertzberg、Martin Atzmueller
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.RO
- 方向：VLA
- 任务：VLA · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49119v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

刚体接触的物理预测是机器人操作、模型预测控制与状态估计的基础能力。传统解析仿真器（如MuJoCo、PyBullet）依赖显式物理方程与接触求解器，而近年一类GNN仿真器把场景编码成由网格或物体节点构成的图，用消息传递预测下一步运动。论文指出，这类方法虽然应用场景不同（从重力下物体碰撞到机器人末端运动与力-力矩预测），却共享同一条操作栈：场景解析、接触检测、图构建、encode-process-decode（EPD）网络前向、解码。

问题在于，这条共享栈在每篇工作里都是各自独立的代码库，公开与否也不确定，导致新方法要与已有方法比较时不得不重新实现基线。GraphSim的出发点不是提出一个新的GNN结构，而是把这条共享栈做成一个PyTorch库：模型之间只在图构建与解码规格上不同，从而可以直接比较、互为基线。

这篇论文值得读的地方在于它同时处理了三件常被分开的事：统一可比较的GNN流水线、超越轨迹精度的物理合理性探针套件，以及把预测模型接入采样式MPC与粒子滤波的机器人应用接口。它更像一个“基础设施+评测方法”的工作，而不是单一模型刷点。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

从方向上看，它属于“学习型物理仿真器 + 机器人模型基控制/状态估计”这条线，落在cs.RO与cs.LG交叉处。论文明确说GNN仿真器最初用于重力下物体下落碰撞，后来扩展到机器人应用预测末端执行器运动与力-力矩读数；GraphSim把这两类场景都纳入同一库。

*任务设定：输入、输出与成功标准（依据材料整理）*

| 维度 | 刚体下落场景 | 机器人操作场景 |
| --- | --- | --- |
| 输入 | 场景几何（网格）、物体状态、接触信息 | 工具与插槽位姿、接触、指令力-力矩（6维任务空间wrench，归一化到$[-1,1]$） |
| 输出 | 物体下一步运动（位置/朝向） | 末端执行器运动与腕部力-力矩读数 |
| 成功标准 | 多步rollout的位姿RMSE；物理合理性探针 | MPC任务目标（工具尖端到插槽底部的欧氏距离）；粒子滤波位姿估计 |

需要说明的是，材料对机器人操作场景的定量结果只给出指向（“Quantitative results as well as comparison with the baselines are reported in (Yi et al., 2025)”），本文没有在正文表格中重复这些数字；因此本解读不会给出该场景的具体精度数值。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有GNN仿真器的工作卡在“可比性”和“评测维度”两个环节。可比性上，MeshGraphNet、FIGNet、Act-FIGNet等方法共享EPD栈，但各自实现，比较新方法需要重实现基线。评测维度上，轨迹级RMSE只反映保真度的一个侧面：多物体接触动力学对微小扰动高度敏感，轻微漂移会导致后期大幅发散，而这不一定意味着预测不物理。论文举的例子很直接：MuJoCo对PyBullet生成的真值会得分很差，反之亦然，但两者显然都在做物理预测。

**前作/既有路线及其局限**

- MeshGraphNet（Pfaff et al., 2021）：用网格节点与边学习网格仿真；在GraphSim中被实现为一种图构建与解码规格。
- FIGNet（Allen et al., 2023）：把碰撞建模为网格面之间的交互而非节点级碰撞；原实现与MGN等分属不同代码库，比较需重实现。
- Act-FIGNet（Yi et al., 2025; 2026）：沿用FIGNet接触表示并加入动作条件，预测末端运动与腕部力-力矩；同样独立实现。
- 解析仿真器（MuJoCo/PyBullet）：物理上自洽，但与学习型预测器不在同一接口下，且论文指出MuJoCo在探针上得分完美却在机器人任务上表现不佳。
- 轨迹RMSE评测：只测保真度，无法揭示模型是否学到守恒律、输入敏感性、稳定性等物理结构。

> **缺口一句话**
>
> 共享的EPD栈被分散在互不兼容的代码库里，且现有评测只看轨迹精度，缺少统一接口下的直接比较与物理合理性探针。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改“流水线组织方式”而不是改网络结构？因为论文观察到这些方法的差异集中在两个可插拔环节：如何从状态与几何构建图（图构建器），以及如何把网络输出解码成下一状态（解码规格）。网络本身共享encode-process-decode架构与消息传递方案。因此把这两个环节做成可替换规格，就能在不重写模型的前提下统一比较，并让新方法只需实现自己的图构建器与解码规格。

> **改动逻辑**
>
> 把“模型差异”收敛到图构建与解码两个接口，其余（场景解析、接触检测、EPD网络、批处理）共用一套实现；这样比较的是方法本身，而不是工程实现差异。

借力点有三处：一是复用MuJoCo的MJCF场景格式与Brax的System式张量容器，使同一场景能在MuJoCo与GNN后端间切换；二是用PyTorch Geometric实现异构消息传递，图构建只用PyTorch张量操作以便在GPU上批量运行；三是把一批世界拼成不相交并集，使训练与推理能对大批量做一次前向。

> **代价与适用边界**
>
> 统一接口带来约束：CUDA graph加速要求固定张量尺寸，因此接触与碰撞边等可变张量要填充到固定容量；场景目前限于重力下刚体下落与UR10e机械臂与静态物体交互；关节链只考虑末端执行器运动与接触，关节配置仅由逆运动学参考计算。论文也自述更复杂的图卷积（如向量化消息）尚未支持。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

GraphSim的方法可以理解为一条从场景到预测的流水线：场景用MJCF定义，运行时编译为mjModel，GNN后端再解析成TensorContainer；碰撞引擎先检测接触；方法特定的图构建器把几何、接触与状态解析成带类型节点和边的异构图；EPD网络做消息传递；解码规格把输出图转成物体级运动（以及可选的力-力矩）。下面按输入输出、步骤、公式与例子展开。

*输入与输出（依据材料整理）*

| 环节 | 内容 |
| --- | --- |
| 输入 | MJCF场景（几何、运动链、质量/摩擦等物理属性）；当前状态（最大坐标下的3维位置与4维四元数）；可选动作（如6维wrench指令） |
| 中间 | 接触检测结果（最近点、预定义margin内的网格面片对）；异构图（类型化节点与边） |
| 输出 | 下一状态：物体级运动（6维线/角加速度或由SVD拟合的逐顶点预测）；可选力-力矩读数 |

**从输入到输出的操作步骤**

1. **场景解析与批处理**：把MJCF编译为mjModel，GNN后端解析为TensorContainer；一批世界拼成单个世界（不相交并集），网格顶点、面片与物体索引相应偏移，并保存每世界计数，从而支持不同物体数的场景批量前向。
2. **接触检测**：碰撞引擎基于几何与当前构型检测接触。GraphSim有两个后端：coal（CPU优化）与collision-warp（GPU加速，窄相遵循Ericson 2004）。除最近点外还返回预定义margin内的网格面片对；在物理合理构型下两者返回相同接触（至数值噪声），仅运行时间不同。
3. **图构建**：方法特定的图构建器把几何、接触与物体状态解析成异构图。例如FIGNet用面-面边表示接触，并加物体-顶点边提升消息传递效率；MGN用顶点-顶点边表示网格拓扑与接触。构建器只用PyTorch张量操作，可在GPU上高效运行。
4. **EPD网络前向**：用PyTorch Geometric实现消息传递，采用同时更新边属性的异构卷积。网络细节见各自原论文（Pfaff et al., 2021; Allen et al., 2023; Yi et al., 2025; 2026）。
5. **解码与后处理**：把解码后的图转成物体级运动：Act-FIGNet从物体节点读出6维线/角加速度；FIGNet与MGN用SVD拟合逐顶点预测。动作条件模型可选预测力-力矩，从顶点节点（MGN+、FIGNet+）或动作条件边（Act-FIGNet）解码。

**公式**

```text
$f(Tx)=Tf(x)$
```

**白话：**白话解释：这是变换等变性探针的判据。$f$是rollout预测函数，$T$是对输入施加的全局刚体变换（绕竖直轴旋转或平移）或物体顺序置换，$x$是输入。它要求“先变换输入再预测”与“先预测再变换输出”得到同一条轨迹；探针用$\|f(Tx)-Tf(x)\|$在位置与朝向上的差异来度量偏离。

> **贯穿例子：一个立方体落在支撑边缘上**
>
> 取探针中的“倾倒杆/立方体在支撑边缘”场景。输入是立方体与支撑的MJCF几何、当前位姿与速度。第一步，碰撞引擎检测接触并返回margin内的面片对；第二步，图构建器按方法建图——MGN用顶点-顶点边，FIGNet用面-面接触边并加物体-顶点边；第三步，EPD网络做消息传递；第四步，解码器把输出转成下一状态：FIGNet用SVD拟合逐顶点预测得到物体运动，Act-FIGNet则直接从物体节点读6维加速度。若把立方体与支撑的间隙$\delta$从大于碰撞半径$r$扫到小于0，理想情况下在$\delta>0$时竖直加速度不应变化，直到几何真正接触；探针用$\Delta a_{z}/g$度量这个“提前减速”的偏差。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：刚体下落场景用Kubric MOVi数据集（MOVi-A/B/C），帧率48 fps、episode长度96；所有GNN在MOVi-A的1500个episode上训练300个epoch（约350k优化步），而Allen et al. (2023)用同样数据训练超过900个epoch（1M步）。结果来自每个模型单个训练种子，因此与原论文数字不完全相同。真值由PyBullet给出，MuJoCo（未做系统辨识）作为参考。表中“FIGNet”指省略mesh-mesh边的变体（即Rubanova et al. 2024的FIGNet*），FIGNet-Full是Allen et al. (2023)的原始版本。

*表3：50步rollout位姿RMSE（数字来自材料表3）*

| 模型 | MOVi-A Pos.(m) | MOVi-A Ori.(deg) | MOVi-B Pos.(m) | MOVi-B Ori.(deg) | MOVi-C Pos.(m) | MOVi-C Ori.(deg) |
| --- | --- | --- | --- | --- | --- | --- |
| MGN（小模型） | 0.267 | 29.82 | 0.356 | 34.96 | 0.642 | 40.85 |
| FIGNet（小模型） | 0.198 | 24.55 | 0.259 | 30.32 | 0.555 | 38.92 |
| FIGNet-Full（小模型） | 0.186 | 22.76 | 0.277 | 29.35 | 0.686 | 37.71 |
| MGN（全尺寸） | 0.227 | 25.72 | 0.398 | 38.22 | 0.686 | 45.50 |
| FIGNet（全尺寸） | 0.166 | 22.02 | 0.254 | 29.91 | 0.590 | 37.97 |
| FIGNet-Full（全尺寸） | 0.155 | 20.58 | 0.350 | 35.30 | 0.697 | 43.73 |
| MuJoCo（参考） | 0.392 | 34.20 | 0.363 | 32.48 | 0.473 | 29.51 |

> **读数字前先看条件**
>
> 这些数字是50步rollout的位姿RMSE，真值来自PyBullet；训练只用MOVi-A的1500个episode、300个epoch、单种子；FIGNet是省略mesh-mesh边的变体。MuJoCo是未做系统辨识的参考，不是同条件训练的模型。因此不能把表中差异直接读成“方法优劣”的普适结论。

数字解读：在MOVi-A上，全尺寸FIGNet的0.166 m/22.02 deg优于全尺寸MGN的0.227 m/25.72 deg；FIGNet-Full在A上最好（0.155 m/20.58 deg），但在OOD的MOVi-B/C上明显变差（B: 0.350 m/35.30 deg；C: 0.697 m/43.73 deg），而省略mesh-mesh边的FIGNet在B/C上更好（0.254 m/29.91 deg；0.590 m/37.97 deg）。论文据此说省略mesh-mesh边“visibly improves OOD generalization, and significantly reduces training and inference cost”。MuJoCo在A上差（0.392 m/34.20 deg）但在C上最好（0.473 m/29.51 deg），这正说明跨仿真器真值比较的局限。

> **证据：**[证据 S1] [证据 S2] S1支持“FIGNet在MOVi-A/B/C上的位姿RMSE数字”；S2支持“FIGNet-Full在OOD上变差、省略mesh-mesh边的FIGNet更好”这一解读。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **省略mesh-mesh边（FIGNet vs FIGNet-Full）** ｜ 状态：已报告
  - 设置：同一流水线，FIGNet省略物体内顶点连接，FIGNet-Full保留；在MOVi-A训练，测A/B/C
  - 结果：全尺寸：A上FIGNet 0.166/22.02 vs Full 0.155/20.58；B上0.254/29.91 vs 0.350/35.30；C上0.590/37.97 vs 0.697/43.73
  - 判断：省略mesh-mesh边在OOD上更好且降低训练/推理成本，但A上略差
- **模型规模（小模型 vs 全尺寸）** ｜ 状态：已报告
  - 设置：小模型latent 64、6步消息传递；全尺寸latent 128、10步
  - 结果：全尺寸MGN在A上0.227/25.72优于小模型0.267/29.82；全尺寸FIGNet在A上0.166/22.02优于小模型0.198/24.55
  - 判断：增大规模在A上改善精度，但OOD上并非一致改善（如全尺寸MGN在B上0.398 vs 小模型0.356）
- **物理合理性探针（守恒律、输入敏感性、稳定性）** ｜ 状态：已报告
  - 设置：在立方体与杆的简单场景上，用模型自身rollout与物理定律计算指标，PyBullet/MuJoCo为参考
  - 结果：见表4：如投影体$\epsilon_{P}$ FIGNet 2.3%、MGN 0.4%；跷跷板$\rho_{L}$ FIGNet 0.50、MGN 0.08；平衡探针在盒子上位置漂移FIGNet 111.4 mm、MGN 96.6 mm
  - 判断：两模型均有物理合理性缺陷；FIGNet整体优于MGN，但静态场景漂移明显
- **碰撞检测后端（coal vs collision-warp）** ｜ 状态：已报告
  - 设置：两种后端检测接触；collision-warp额外检测体积内三角面片对
  - 结果：材料称物理合理构型下两者返回相同接触（至数值噪声），仅运行时间不同；深穿透时coal会漏检
  - 判断：后端选择影响深穿透恢复能力与运行时间，但材料未给出定量对比表
- **CUDA graph加速** ｜ 状态：已报告
  - 设置：把从图构建到解码的整步记录为CUDA graph并单次启动；需固定张量尺寸并填充
  - 结果：小场景（机器人操作）内核启动开销主导，CUDA graph可降低；MOVi大场景帮助很小，单批运行时间约20 ms（FIGNet与MGN，MOVi-A/B/C）
  - 判断：加速收益依赖场景规模；大场景受网络前向主导
- **网格结构/分辨率敏感性** ｜ 状态：材料缺失
  - 设置：论文称在未报告的实验中观察到GNN模型高度依赖网格结构，同一形状不同网格分辨率输出差异大
  - 结果：材料只给出定性描述，未给数字
  - 判断：网格依赖是重要现象，但本文未系统量化
- **探针套件在机器人操作场景的扩展** ｜ 状态：未报告
  - 设置：探针目前只在刚体下落场景运行
  - 结果：材料明确说如何系统扩展到机器人操作仍开放
  - 判断：该分析未做
- **更复杂图卷积（如向量化消息）** ｜ 状态：不适用
  - 设置：GraphSim目前只实现共享同一消息传递方案的MGN/FIGNet/Act-FIGNet
  - 结果：论文自述更复杂的图卷积尚未支持
  - 判断：该组件在当前库中不存在，谈不上消融

分析：消融中最有信息量的是FIGNet与FIGNet-Full的对比——省略mesh-mesh边在OOD上更好，这与论文“visibly improves OOD generalization”的说法一致，但A上略差说明这是精度与泛化/成本的权衡，不是无条件改进。探针结果揭示了轨迹RMSE看不到的问题：两模型在无接触投影体上都有虚假动量（FIGNet $\epsilon_{P}$ 2.3%、MGN 0.4%），在跷跷板上MGN几乎不传递线动量（$\rho_{L}$ 0.08），在动态盒子上的平衡探针位置漂移达111.4 mm（FIGNet）与96.6 mm（MGN）。论文把静态场景噪声归因于MOVi训练数据缺少静止帧（“likely due to the lack of static frames in the MOVi training data”），这是推测而非直接验证。

**论文自述局限（§7 Limitations）**

- 模型实现：只提供MeshGraphNet、FIGNet、Act-FIGNet，均依赖同一消息传递方案；更复杂的图卷积（如向量化消息）尚未支持。
- 场景：限于重力下刚体下落与UR10e机械臂与静态物体交互；迁移到其他机器人结构“supported by design but not yet tested”；不考虑关节链接触，因为图只编码接触约束而非关节约束。
- 运行时：受网络规模（latent维度与消息传递步数）限制；大场景下网络前向主导，实现层面加速空间小。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- GraphSim把MeshGraphNet、FIGNet、Act-FIGNet统一到一条EPD流水线，模型只在图构建与解码规格上不同，可直接比较。
- 提供后端无关的预测接口，统一GNN、MuJoCo与学习基线，供下游评估、MPC与滤波调用。
- 在MOVi-A/B/C上报告了50步rollout位姿RMSE；省略mesh-mesh边的FIGNet在OOD上优于FIGNet-Full。
- 提出物理合理性探针套件（守恒律、输入敏感性、稳定性），并报告FIGNet与MGN在多项探针上的缺陷。
- 在机器人操作场景集成MPC与粒子滤波做插销任务，但定量结果指向先前工作而非本文表格。

**结论成立的条件**

- 精度数字来自MOVi-A 1500 episode、300 epoch、单种子训练，真值为PyBullet；换训练预算或种子可能改变排序。
- FIGNet的OOD优势是在省略mesh-mesh边的变体上观察到的，且A上略逊于FIGNet-Full。
- 探针结果只在刚体下落的简单立方体/杆场景上测得，不能直接外推到机器人操作场景。
- 运行时数字（约20 ms单批）是在MOVi-A/B/C与特定硬件条件下测得，材料未给硬件细节。

**仍不确定或未覆盖的部分**

- 机器人操作场景的定量精度与基线对比未在本文表格中给出，只指向(Yi et al., 2025)。
- 网格结构/分辨率敏感性只有定性描述，未系统量化。
- 物理合理性与任务性能的关系仍开放：论文指出MuJoCo探针完美却在任务上表现不佳，说明物理合理性可能不充分。
- 探针套件如何系统扩展到机器人操作场景未解决。
- 更复杂图卷积、其他机器人结构、关节链接触均未测试。

> **带走一句话**
>
> GraphSim的价值不在某个模型刷了多高的RMSE，而在于把GNN物理预测器的比较、物理合理性探针与机器人应用接口放到同一条可替换流水线上；它的结论都带着训练预算、场景与单种子的条件。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.1 表3 — “FIGNet | 0.166 | 22.02 | 0.254 | 29.91 | 0.590 | 37.97” 支持：全尺寸FIGNet在MOVi-A/B/C上的50步rollout位姿RMSE数字。
- **[S2]** §5.1 正文 — “because we found that omitting them visibly improves OOD generalization, and significantly reduces training and inference cost.” 支持：省略mesh-mesh边的FIGNet在OOD上更好且降低训练/推理成本。
- **[S3]** 摘要 — “We present GraphSim, a PyTorch library in which these GNN models share one common pipeline with interchangeable graph building methods and decoding specifications.” 支持：GraphSim的核心设计：共享流水线、可替换图构建与解码规格。
- **[S4]** §5.1 正文 — “Note that the models are trained on 1500 MOVi-A episodes for 300 epochs (roughly 350k optimization steps), whereas Allen et al. (2023) train on the same amount of data for more than 900 epochs (1M optimization steps).” 支持：训练预算条件：300 epoch vs 原论文900+ epoch，读数字前需注意。
- **[S5]** §5.2 正文 — “For example, MuJoCo would score poorly against ground truth generated by PyBullet, as shown in Table 3, and vice versa, but there is no doubt that both simulators make physical predictions.” 支持：轨迹RMSE的局限：跨仿真器真值比较会误判物理预测器。
- **[S6]** §5.2 正文 — “The noise in static scenes is likely due to the lack of static frames in the MOVi training data, where objects are constantly moving.” 支持：静态场景漂移的归因是推测（likely），不是直接验证。
- **[S7]** §7 Limitations — “GraphSim currently only offers the implementations of MeshGraphNet, FIGNet and Act-FIGNet, which all rely on the same message-passing scheme, i.e., the same graph convolution.” 支持：论文自述局限：只支持同一消息传递方案的三种模型。
- **[S8]** §7 Limitations — “The supported scenes are limited to rigid objects falling under gravity and a robot arm (UR10e) interacting with static objects.” 支持：论文自述局限：场景范围有限。
- **[S9]** §8 Discussion — “The probe suite currently runs only on the rigid-fall scenes. It remains open how to extend it systematically to robotic manipulation” 支持：探针套件尚未扩展到机器人操作场景。
- **[S10]** §8 Discussion — “In experiments not reported here, we also found that the GNN models depend heavily on the mesh structure, and more so for the larger models.” 支持：网格结构敏感性只有未报告的定性观察。
- **[S11]** §3.3 正文 — “For the larger MOVi scenes, CUDA graph capture barely helps, but the pipeline’s runtime for a single batch stays around 20 ms for both FIGNet and MGN across MOVi-A/B/C.” 支持：运行时数字：MOVi大场景单批约20 ms，CUDA graph帮助很小。
- **[S12]** §3.2 正文 — “A method-specific graph builder parses the geometries (meshes), contacts and object states into a heterogeneous graph with typed nodes and typed edges.” 支持：图构建步骤：方法特定的构建器生成异构图。
- **[S13]** §5.2 表4 — “seesaw | $\rho_{L}$ | 1 | 1.06 | 1.09 | 0.50 | 0.08” 支持：跷跷板探针中MGN几乎不传递线动量（0.08），FIGNet为0.50。
- **[S14]** §5.2 表4 — “on box | pos. drift (mm) | 0 | 0.2 | 0.2 | 111.4 | 96.6” 支持：动态盒子上的平衡探针位置漂移：FIGNet 111.4 mm、MGN 96.6 mm。
- **[S15]** §5.2 正文 — “Applying the transform $T$ on the input $x$ or on the rollout $f$ should give the same trajectory, i.e., $f(Tx)=Tf(x)$.” 支持：变换等变性探针的判据公式。
- **[S16]** §5.1 正文 — “Quantitative results as well as comparison with the baselines are reported in (Yi et al., 2025).” 支持：机器人操作场景的定量结果未在本文表格中给出，只指向先前工作。

**论文自述局限**

- 模型实现：只提供MeshGraphNet、FIGNet、Act-FIGNet，均依赖同一消息传递方案；更复杂的图卷积（如向量化消息）尚未支持。
- 场景：限于重力下刚体下落与UR10e机械臂与静态物体交互；迁移到其他机器人结构“supported by design but not yet tested”；不考虑关节链接触。
- 运行时：受网络规模（latent维度与消息传递步数）限制；大场景下网络前向主导，实现层面加速空间小。
- 探针套件目前只在刚体下落场景运行，如何系统扩展到机器人操作仍开放。
- 网格结构/分辨率敏感性只有未报告的定性观察，未系统量化。

**建议后续验证**

- 在相同训练预算与多种子下复现MOVi-A/B/C的50步rollout RMSE，检验FIGNet与FIGNet-Full的OOD排序是否稳定。
- 把物理合理性探针扩展到机器人操作场景（如插销任务），检验探针指标与MPC/滤波任务性能的相关性。
- 系统量化网格分辨率/结构与训练集网格差异对预测输出的影响，并纳入输入敏感性探针。
- 在更多机器人结构与关节链接触场景上测试GraphSim的迁移能力。
- 对比coal与collision-warp在深穿透与随机采样状态下的恢复能力，给出定量指标。


## 论文图表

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

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
