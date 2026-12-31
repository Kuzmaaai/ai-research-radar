# Bridging Wings, Legs, and Fins: A Transformation-Free Drone for Spatial Intelligence

> 单篇精读 · SINGLE

**核心主张：**MetaDrone用同一副五执行器机体，靠可学习的各向异性meta-net在飞行、行走、游泳间免变形切换。

- 作者：Michael Qian Vergnolle、Yunyue Wei、Jinhao Xu、Wanying Cao、Meili Vergnolle、Yanan Sui
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.RO
- 方向：VLM
- 任务：VLM · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48680v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

现实中的探索很少只待在一个介质里：飞行能打开三维空间、覆盖最广，但论文引言指出它是最耗能的移动方式，只能飞的身体待不久，只能走或游的身体走不远。于是多模态空中机器人要回答一个工程问题：怎样让同一副身体在空气、地面和水面之间切换，而不为每种介质各背一套机构。

论文的切入点是果蝇。材料描述果蝇把敏捷飞行放在三维移动的核心，同时用同一副紧凑身体在表面行走、取食、休息，并在水面划水与起飞；其身体组织被概括为一个主推进器（翅膀）加一组多功能运动器（腿），两组执行器按介质重新分配工作份额。MetaDrone把这一组织方式搬到一台300克、五个主动执行器的单旋翼无人机上，用四个可学习的各向异性三维晶格（meta-net）同时充当飞行控制面、轮子和鳍。

这篇论文值得读的地方在于它把“身体形态”本身当成可设计、可学习的智能部件：不是加模块、不是折叠变形，而是让同一结构在不同驱动方式下改变功能。材料还把它与空间智能和具身视觉语言智能体联系起来——室内关掉旋翼后，无人机可携带视觉语言模型读手势、推杯子、用气流移动小物件。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

从方向上看，它属于多模态空中机器人（aerial multimodal robotics）与具身设计/空间智能的交叉线，论文关键词标注为cs.RO、cs.AI、spatial intelligence，任务归类为VLM·arXiv cs.RO。它要完成的不是单一导航任务，而是验证一种“免变形多模态身体”能否在真实世界支撑飞行、地面滚动、水面划水与跨介质转换。

*任务设定：输入、输出与成功标准（依据材料归纳）*

| 要素 | 内容 |
| --- | --- |
| 输入 | 任务偏好向量 $\mathbf{f}$（加权空中、地面、水中目标）；真实场景中的相机图像、手势与桌面物体；地面/水面/空中介质条件 |
| 输出 | 学习得到的三维可打印meta-net拓扑；同一固定机体在飞行、滚动、划水三种模式下的运动与交互行为 |
| 成功标准（材料所述） | 单旋翼稳定三轴姿态飞行；陆地与水面直接起飞；地面/水面支撑体重时飞行功耗低于5%；穿越灌木、沙地、冰面；手势交互与气流推动小物体 |

需要区分两类“任务”：一类是设计任务——给定偏好向量，学出满足气动、结构、水动多物理约束的meta-net；另一类是部署任务——用学出的P1拓扑在真实原型上完成跨介质移动与交互。材料对前者的成功标准是奖励收敛与仿真/风洞指标，对后者是实机演示，未给出统一的量化任务成功率。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

论文把现有多模态空中机器人归为两条路线，并指出它们共同的代价：每增加一种模式，就增加旋翼要抬、控制器要协调的执行器，于是多功能性是用飞行性能换来的。第一条路线保持机体不变、为每种介质加独立模块（轮子、腿、滚动笼、密封、浮力控制、专用推进器），代价是飞行中的死重与气动阻力；第二条路线靠离散的变形-锁定重构，把部件折叠或锁成新形状，代价是机械复杂度与切换延迟。

**既有路线及其局限（材料所述）**

- 固定机体+附加模块：为地面加轮/腿/滚动笼，为水加密封、浮力控制与专用推进器；带来飞行中的死重与气动阻力。
- 离散变形-锁定重构：折叠或锁扣部件成新形状；带来机械复杂度与切换延迟。
- 共同问题：每种新模式都增加执行器，旋翼要抬、控制器要协调，多功能性以飞行性能为代价。
- 设计层面的缺口：若让一个固定网承担三种功能，其拓扑要同时满足相互竞争的气动、结构、水动需求，而无约束的三维图搜索常产生自交、不连通或不可打印的候选。

> **缺口一句话**
>
> 现有路线要么加模块、要么变形，都会把多模态的代价转嫁到飞行性能或切换时间上；真正的缺口是：能否用一副固定形态、少量执行器，让同一结构在三种介质里改变功能，并且这种结构本身可以被物理约束下的学习搜出来。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改“外围结构”而不是改“旋翼数量”或“加腿”？论文的推演是：飞行是覆盖最广、也是这套系统的核心模式，因此机体必须飞行优先；若为地面和水面各加执行器，就会直接增加旋翼负担。果蝇的启示是，飞行必需硬件可以兼任多模态运动器官——腿在飞行中偏转以微调姿态，翅膀在落地后还能扇风、划水。于是MetaDrone保留一个中央倒置旋翼提供主推力，把四个外围meta-net放在旋翼下洗流中：飞行时在$\pm 30^{\circ}$内摆动偏转下洗流，提供滚转、俯仰、偏航控制；陆地关掉旋翼、连续旋转做全向滚动；水中连续旋转当水动力鳍。

> **改动逻辑**
>
> 不改推进器数量，也不加变形机构，而是把“控制面/轮/鳍”三种功能压进同一个可学习的多孔各向异性晶格。功能切换只靠伺服运动范围：小角度摆动=飞行控制面，连续旋转=轮或鳍。这样执行器数量固定为五个（一个旋翼+四个meta-net伺服），切换没有机械重构延迟。

借力点有两层。第一层是物理借力：多孔晶格让偏转气流在网内形成高速通道与低速尾流交错的“三明治”结构，延迟失速；开孔壁在沙地上让约一半网体入地、肋条剪切颗粒并排沙；部分浸没时倾斜肋条像交错水翼。第二层是设计借力：用物理信息引导的序贯学习，把连通、不自交、可打印规则嵌入每一步状态转移，避免无约束三维图搜索产生不可制造候选。

> **代价与适用边界**
>
> 代价是：一个固定网要同时满足相互竞争的气动、结构、水动需求，设计空间被强约束；材料显示学习设计在控制力-响应性前沿上优于手工晶格与无物理反馈的网，但这是仿真与风洞筛选结果。适用边界：论文的实机演示集中在紧凑原型（170 mm×120 mm、约300 g）与室内外近距场景；材料未报告长航时、强风、深水或大负载条件下的表现。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分两条线：一条是“怎么造出meta-net”的学习框架，一条是“造出来后怎么用”的机体控制。学习框架的输入是任务偏好向量$\mathbf{f}$（加权空中、地面、水中目标），输出是一串节点动作，最终映射为可打印的三维各向异性壳；机体控制的输入是介质状态与指令，输出是五个执行器的运动模式。下面先讲学习，再讲使用。

*方法输入输出总览*

| 环节 | 输入 | 输出 |
| --- | --- | --- |
| meta-net学习 | 任务偏好向量 $\mathbf{f}$；平面构造空间 $(u,v)$ 中的节点动作序列 | 连通、不自交、可打印的平面图，经2D-to-3D共形映射为薄壁各向异性三维壳 |
| 飞行控制 | 姿态指令；旋翼下洗流 | 四个meta-net在 $\pm 30^{\circ}$ 内偏转，重定向下洗流产生三轴控制力矩 |
| 地面滚动 | 地面摩擦与地形；旋翼关闭 | 四个 $45^{\circ}$ 单元差速连续旋转，全向滚动 |
| 水中划水 | 水面/水下介质；低速旋翼推力 | meta-net连续旋转作水动力鳍，旋翼微调俯仰 |

**物理信息序贯学习：从偏好向量到可打印meta-net**

1. **条件化与动作生成**：以任务偏好向量 $\mathbf{f}$ 为条件，学习器在平面构造空间 $(u,v)$ 中依次输出 $N$ 个节点动作 $\mathbf{a}_{i}$。
2. **物理信息状态转移**：每个动作经确定性状态转移 $\mathbf{S}_{i+1}=\mathcal{T}(\mathbf{S}_{i},\mathbf{a}_{i})$ 映射，转移中嵌入连通性与可打印性规则，保证终态 $\mathbf{S}_{N}$ 是连通、不自交的平面图。
3. **多物理评估**：候选图映射到参数化三维包络，由多物理仿真器与预训练神经气动预测器并行评估，返回奖励。
4. **策略更新与闭环迭代**：奖励通过不变自然梯度学习更新策略分布，闭环迭代使设计趋向物理有效、高性能的拓扑。
5. **2D-to-3D共形映射与制造**：平面图包裹到锥形圆柱包络，每条边建模为节点处融合的薄壁肋，得到单一可3D打印的各向异性壳。

**公式**

```text
$\mathbf{S}_{i+1}=\mathcal{T}(\mathbf{S}_{i},\mathbf{a}_{i})$
```

**白话：**白话解释：$\mathbf{S}_{i}$ 是第 $i$ 步的构造状态（已放置的节点与连接），$\mathbf{a}_{i}$ 是学习器选的下一个节点动作，$\mathcal{T}$ 是带连通性与可打印性规则的确定性转移函数。它保证每一步都走在“可制造”的轨道上，而不是先搜出图再修补。

> **贯穿例子：一次飞行优先的meta-net设计**
>
> 设偏好向量 $\mathbf{f}$ 把空中目标权重调高。学习器从稀疏承重框架开始，逐步放置节点：早期动作形成少量承重肋，后期动作在肋间加密出导流单元（材料Fig. 2D描述的顺序构造）。每一步都经 $\mathcal{T}$ 检查连通与不自交，终态平面图被包裹到锥形圆柱上，成为薄壁各向异性壳。评估时，它在20°攻角下比随机网平均多产生30%控制力，且失速更晚；打印后在风洞旋转测力杆上实测控制力与CFD预测接近（$R^{2}=0.94$），实测值还略高于预测。最终选出的P1拓扑被装到四个伺服上，成为实机上的四个“腿/翼/鳍”。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置分三层：仿真层用CFD评估meta-net作为飞行控制面的控制力与响应性，用全机MuJoCo多体仿真跑七门赛道（基于Swift racing track）的敏捷飞行与地面滚动；物理层在风洞旋转测力杆上验证打印网的控制力；实机层用170 mm×120 mm、约300 g、五个主动执行器的原型做飞行、地面、水面与交互演示。材料没有给出实机飞行的定量成功率或续航数据。

*材料中可核对的主要数字*

| 指标 | 数值 | 条件/来源 |
| --- | --- | --- |
| 控制力提升 | 平均30%更高 | 20°攻角，学习网 vs 随机网（Fig. 3B） |
| 风洞验证 | $R^{2}=0.94$ | 打印网在旋转测力杆上，CFD预测 vs 实测（Fig. 3F/3G） |
| 滚动位移峰值 | 8.9 body lengths | $\omega=5$ rad/s，$\mu\approx0.02$–$0.05$（Fig. 3J） |
| 滚动摩擦范围 | $\mu=10^{-3}$ 到 $10^{0}$ | 冰面到高抓地表面（Fig. 3J） |
| 飞行偏航保持 | $\pm 3^{\circ}$ | 实机飞行（DISCUSSION） |
| 支撑后飞行功耗 | 低于5% | 地面或水面支撑体重时（INTRODUCTION/DISCUSSION） |
| 模态效率 | 3 domains / 5 actuators = 0.60 | 每主动执行器支持的稳定移动域数（Fig. 1E） |
| 原型尺寸与重量 | 170 mm×120 mm，约300 g | Fig. 1D |

怎么读这些数字：30%的控制力提升是学习网相对随机网在20°攻角下的平均差，说明学习确实把网推到了高控制力区间，但它不是相对手工晶格的提升——材料只说学习设计占据控制力-响应性前沿、优于手工晶格与无物理反馈的网，未给具体百分比。$R^{2}=0.94$ 是风洞实测与CFD预测的吻合度，且实测值一致高于预测，作者据此称层流筛选仿真偏保守。8.9 body lengths是滚动位移对摩擦的倒U形峰值，峰值出现在低摩擦区间，说明滚动在冰面到高抓地表面三个数量级摩擦范围内都可用，但峰值条件很窄。$\pm 3^{\circ}$ 偏航保持和低于5%飞行功耗是实机陈述，材料未给测试次数与统计分布。

> **读数字前先看条件**
>
> 这些数字来自不同层级：30%与8.9 body lengths来自仿真，$R^{2}=0.94$来自风洞，$\pm 3^{\circ}$与低于5%来自实机但未报告样本量与误差条。材料没有给出实机跨介质转换的成功率、续航时间、抗风等级或负载能力，因此不能把仿真与风洞的结论直接外推为实机全场景性能。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持“学习网在20°攻角下平均控制力高30%”；S2支持“风洞实测与CFD吻合且实测高于预测”；S3支持“实机偏航保持$\pm 3^{\circ}$、支撑后功耗低于5%”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **学习网 vs 随机网（气动控制力）** ｜ 状态：已报告
  - 设置：CFD评估meta-net作为飞行控制面，比较学习拓扑与随机生成拓扑
  - 结果：学习拓扑控制斜率更陡、失速延迟，20°攻角下平均控制力高30%
  - 判断：物理信息学习确实把网推入高控制力区间
- **学习网 vs 手工晶格/无物理反馈网（控制力-响应性前沿）** ｜ 状态：已报告
  - 设置：在峰值控制力 vs 控制斜率 $\alpha_{C_{L}}=\mathrm{d}C_{L}/\mathrm{d}\alpha$ 的平面上比较
  - 结果：学习设计占据高性能前沿，P1位于前沿且更高效；基线网周向载荷更弱或破碎
  - 判断：物理反馈是进入前沿的关键，但材料未给逐项数值差
- **风洞实测 vs CFD预测** ｜ 状态：已报告
  - 设置：打印网在旋转测力杆上测控制力，与CFD预测对比
  - 结果：$R^{2}=0.94$，实测值一致高于预测
  - 判断：层流筛选仿真偏保守，排序在物理上成立
- **滚动摩擦敏感性** ｜ 状态：已报告
  - 设置：全机MuJoCo仿真，$\omega=5$ rad/s，摩擦系数从 $10^{-3}$ 到 $10^{0}$
  - 结果：位移对摩擦呈倒U形，峰值8.9 body lengths在 $\mu\approx0.02$–$0.05$，全范围仍可靠
  - 判断：开孔网壁在宽摩擦范围内可滚动，但峰值条件窄
- **水面部分浸没推力 vs 浸没深度** ｜ 状态：已报告
  - 设置：旋转meta-net，测量 $C_{Fx},C_{Fy},C_{Fz}$ 随归一化浸没 $d/R$ 变化
  - 结果：推力在网跨水面时出现，约半浸没处达峰，P1拓扑最大
  - 判断：倾斜肋条起交错水翼作用，P1在水面模式有优势
- **实机跨介质转换成功率/续航/负载的消融** ｜ 状态：未报告
  - 设置：材料未提供此类实验
  - 结果：材料未报告
  - 判断：无法判断实机在统计意义上的鲁棒性
- **五个执行器之外的执行器数量对比（如四旋翼基线）** ｜ 状态：材料缺失
  - 设置：材料仅在Fig. 1E给出模态效率散点对比，未做同机体消融
  - 结果：材料未提供同条件消融
  - 判断：不能据此判断执行器数量对性能的因果贡献

分析：材料给出的“消融”更接近设计对比与敏感性分析，而非逐组件移除实验。能站住的结论有三条：其一，物理信息序贯学习相对随机网有明确的控制力优势（30%），且学习设计位于控制力-响应性前沿；其二，风洞实测与CFD的吻合（$R^{2}=0.94$）支持仿真筛选的可信度，且实测偏高说明筛选偏保守；其三，开孔各向异性壁在滚动摩擦与水面浸没两类敏感性分析中表现出宽工作范围，但峰值条件窄。需要提醒的是，材料没有做“去掉某个学习组件会怎样”的逐项消融，也没有报告实机层面的统计成功率，因此“学习框架的每个部件都必要”这一更强主张在现有材料中无法核实。

**论文自述局限（材料中可找到的表述）**

- 材料未设独立的“Limitations”章节；DISCUSSION中未明确列出论文自述局限。
- 可间接读出的边界：实机演示集中在紧凑原型与近距场景，材料未报告长航时、强风、深水或大负载条件。
- 学习框架的逐组件消融、实机统计成功率与误差条在材料中未报告。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- MetaDrone用五个主动执行器（一个中央倒置旋翼+四个meta-net伺服）实现飞行、地面滚动、水面划水，且不改变形态。
- meta-net由物理信息序贯学习设计，嵌入连通、不自交、可打印规则，经2D-to-3D共形映射成为薄壁各向异性壳。
- 学习网在20°攻角下比随机网平均控制力高30%，风洞实测与CFD吻合（$R^{2}=0.94$）且实测偏高。
- 实机演示包括低空敏捷飞行、陆地与水面直接起飞、穿越灌木/沙地/冰面、手势交互与气流推动小物体；飞行偏航保持$\pm 3^{\circ}$，支撑后功耗低于5%。

**结论成立的条件**

- 控制力优势是在20°攻角、与随机网对比的CFD条件下得到的，不是与手工晶格的逐项百分比对比。
- 风洞验证针对打印网在旋转测力杆上的控制力，$R^{2}=0.94$ 是吻合度而非实机飞行性能。
- 滚动峰值8.9 body lengths对应 $\omega=5$ rad/s、$\mu\approx0.02$–$0.05$ 的窄条件；宽摩擦范围“可靠”是仿真结论。
- 实机陈述（$\pm 3^{\circ}$、低于5%）未附样本量与误差条，适用于论文演示的紧凑原型与近距场景。

**仍不确定或未覆盖的部分**

- 实机跨介质转换的成功率、续航时间、抗风等级与负载能力，材料未报告。
- 学习框架各组件（如连通性规则、神经气动预测器、自然梯度更新）的逐项消融，材料未报告。
- 与四旋翼等多旋翼基线的同条件性能对比，材料仅在Fig. 1E给出模态效率散点，未做同机体消融。
- 长期磨损、沙尘/水进入对开孔晶格与伺服的影响，材料未涉及。

> **带走一句话**
>
> MetaDrone的启示不是“又一台三栖无人机”，而是：把多模态功能压进一个可学习、可打印的固定结构，用驱动方式而非机械变形来切换功能，可能比加模块或做变形更省执行器——但这一优势目前主要由仿真与风洞支撑，实机统计鲁棒性仍待验证。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** RESULTS §Aerodynamic and multibody-dynamics simulations 第1段 — “generating on average 30% higher control force at $20^{\circ}$ (Fig. 3B)” 支持：学习网相对随机网在20°攻角下平均控制力高30%
- **[S2]** RESULTS §Aerodynamic and multibody-dynamics simulations 第2段 — “Wind-tunnel experiments validate CFD predictions ( $R^{2}=0.94$ )” 支持：风洞实测与CFD预测吻合，支持仿真筛选可信
- **[S3]** DISCUSSION 第1段 — “it holds yaw within $\pm 3^{\circ}$ in flight, transfers directly from land and water into the air, and uses less than 5% of its flight power once the ground or water supports its weight” 支持：实机偏航保持$\pm 3^{\circ}$、支撑后飞行功耗低于5%
- **[S4]** INTRODUCTION 第1段 — “every new mode brings actuators that the rotors must lift and the controller must coordinate, so versatility is paid for in flight performance” 支持：既有路线每增一种模式就增加执行器，多功能性以飞行性能为代价
- **[S5]** RESULTS §Physics-informed sequential learning of anisotropic meta-nets 第2段 — “a physics-informed network builder maps each action $\mathbf{a}_{i}$ through a deterministic state transition, $\mathbf{S}_{i+1}=\mathcal{T}(\mathbf{S}_{i},\mathbf{a}_{i})$ , governed by embedded connectivity and printability rules” 支持：物理信息序贯学习用带连通与可打印规则的状态转移构造meta-net
- **[S6]** RESULTS §Aerodynamic and multibody-dynamics simulations 第3段 — “peaking at 8.9 body lengths at $\omega=5$ rad/s near $\mu\approx 0.02$ - $0.05$ , while remaining reliable from icy ( $\mu=10^{-3}$ ) to high-grip ( $\mu=10^{0}$ ) surfaces” 支持：滚动位移对摩擦呈倒U形，峰值8.9 body lengths，宽摩擦范围仍可靠
- **[S7]** RESULTS §MetaDrone platform 第2段 — “MetaDrone reaches 3 domains with 5 actuators (0.60 domains per actuator; Fig. 1E)” 支持：五个执行器支持三个移动域，模态效率0.60
- **[S8]** RESULTS §Versatile spatial capabilities 第3段 — “This force appears when the net straddles the surface, peaks near half immersion through the large water-to-air density contrast, and is largest for the learned P1 topology” 支持：水面部分浸没推力在半浸没处达峰，P1拓扑最大

**论文自述局限**

- 材料未设独立Limitations章节，DISCUSSION中未明确列出论文自述局限；可间接读出的边界是实机演示集中在紧凑原型与近距场景，未报告长航时、强风、深水或大负载条件。
- 学习框架的逐组件消融、实机统计成功率与误差条在材料中未报告。

**建议后续验证**

- 在实机上重复跨介质转换（陆地起飞、水面起飞、入水/出水）并报告成功率与误差条，验证仿真与风洞结论能否外推到实机。
- 做学习框架的逐组件消融：分别去掉连通性/可打印性规则、神经气动预测器、自然梯度更新，比较控制力与可制造性。
- 与同尺寸四旋翼或双模态免变形无人机做同条件对比（控制力、功耗、模态效率），核实五个执行器的因果贡献。
- 在强风、深水、长航时与负载条件下测试，并评估沙尘/水进入对开孔晶格与伺服长期可靠性的影响。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48680/fig-01.jpg)

*图 1：Fig. 1: Drosophila-inspired design principle enabling MetaDrone to fly, walk, and swim. ( A ) Multimodal behaviors of an individual fruit fly. ( B ) Physical correspondence between Drosophila and Metadrone, allowing flight-essential hardware to double as multimodal locomotion organs without add-on mechanisms. ( C ) Unified multimodal dynamics in which the same rotor and meta-nets are reweighted to generate aerial lift, ground traction, and aquatic thrust. ( D ) Compact prototype integrating sensing, propulsion, and four meta-net units in a symmetric X-frame ( $170~\mathrm{mm}\times 120~\mathrm{mm}$ ). ( E ) Modality effectiveness (locomotion domains per active actuator) versus active actuator count across transformation-free ( $\circ$ ) and transforming ( $\triangle$ ) multimodal aerial robots. ｜ 出处：https://arxiv.org/html/2612.48680v1/figures/fig1.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48680/fig-02.jpg)

*图 2：Fig. 2: Designing 3D anisotropic meta-nets via physics-informed sequential learning. ( A ) Our optimization framework that iteratively generates, evaluates, and refines meta-net topologies toward task-specific multiphysics preferences. ( B ) Physics-informed sequential structure building that constrains each learning action to yield connected, non-intersecting, and printable topologies. ( C ) Scalable 2D-to-3D conformal modeling that converts learned planar graphs into 3D-printable anisotropic meta-net geometries. ( D ) Sequential construction of a learned 3D meta-net topology. ( E ) Total reward (averaged in dark blue) convergence of a flight-first design task. ｜ 出处：https://arxiv.org/html/2612.48680v1/figures/fig2.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48680/fig-03.jpg)

*图 3：Fig. 3: Aerodynamic and multibody-dynamics simulations of learned meta-nets. ( A ) CFD evaluation of meta-nets as flight-control vanes across angles of attack. ( B ) Learned meta-nets provide steeper control slopes and delayed stall compared with random meta-nets. ( C ) Porous ribs split the slipstream into coherent micro-channels that sustain attached flow turning. ( D ) Physics-informed learned meta-nets occupy the Pareto frontier of control force and responsiveness over manual and uninformed designs. ( E ) The learned meta-net P1 sustains coherent circumferential force generation where baseline nets fragment. ( F and G ) Wind-tunnel experiments validate CFD predictions ( $R^{2}=0.94$ ). ( H ) Multibody-dynamics simulation of agile flight through a seven-gate course, including a split-S maneuver. ( I ) Open-cell meta-net boundary acts as a quasi-continuous wheel rim with bounded contact-force ripple. ( J ) Full-drone rolling remains effective across three orders of magnitude in surface friction. ｜ 出处：https://arxiv.org/html/2612.48680v1/figures/fig3.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48680/fig-04.jpg)

*图 4：Fig. 4: Transformation-free mobility across air, land, and water in the real world. ( A ) Agile low-altitude flight with tight turning. ( B ) Ground-to-air takeoff without reconfiguration, echoing Drosophila flight initiation. ( C ) Decoupled aerial primitives produced by differential meta-net deflection under a fixed single-rotor airframe. ( D ) Redirection of rotor lift into forward cruise thrust by pitching meta-net pairs. ( E ) Direct water-to-air transition with the same fixed embodiment. ( F ) An illustrated single-body mission space in which wing, leg, and fin roles are dynamically switched by meta-net motions. ( G ) Gesture-driven interaction through an embodied vision-language agent. ( H ) Safe rotor-off contact tasks and repeatable ground motion in human workspaces. ( I - K ) Energy-saving outdoor traversal over unstructured terrain. ( L - N ) Aquatic locomotion with the meta-nets acting as hydrodynamic fins. ｜ 出处：https://arxiv.org/html/2612.48680v1/figures/fig4.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48680/fig-05.jpg)

*图 5：Fig. 5: Emergent meta-capabilities for locomotion, swimming and interaction. ( A ) An illustrated physical mechanisms for anisotropic dynamic, air-water interface, and near-ground airflow interaction. ( B ) DEM snapshots of the anchor-crawl-support-unload granular traction cycle on loose sand. ( C - E ) Insect-like terrain traversal across dense shrubs, loose sand, and low-friction ice. ( F ) Hydrodynamic force coefficients ( $C_{Fx},C_{Fy},C_{Fz}$ ) versus normalized immersion $d/R$ under rotation. ( G ) Rotor-off water-surface rotation and translation enabling quiet underwater visual observation (top), and the upright-to-inverted flipping transition on the water surface driven by forward and reverse rotor thrust (bottom). ( H ) Near-ground flow field and body-motion planning for tabletop transport. ( I ) Airflow pushing small irregular objects under idle-rotor flow. ｜ 出处：https://arxiv.org/html/2612.48680v1/figures/fig5.jpg*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
