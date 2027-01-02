# Generalization Under Imperfect Geometry: An Empirical Study of LLM-Based Robot Coding Agents

> 单篇精读 · SINGLE

**核心主张：**GPT系机器人编码智能体在坐标缺失或偏移时仍能靠短步视觉反馈完成抓取任务

- 作者：Qingxiang Zhu、Junjie Lu、Chuheng Zhang、Yaowei Zheng、Chonghan Liu、Ge Zhang
- 机构：未注明
- 发布时间：2027-01-01
- 来源：arXiv preprint · cs.RO
- 方向：Agentic AI / VLA
- 任务：Agentic AI · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.51095v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

基于大语言模型的机器人使用智能体（robot-use agents, RUAs）已经能在桌面抓取到复杂厨房任务等操作基准上取得高成功率。这类智能体通常写代码调用工具，依赖深度测量和相机标定计算出的抓取点来决定往哪里移动。论文开篇指出，人类在伸手接近物体时会持续观察自己的手并调整轨迹，而许多 RUA 依赖从深度和标定算出的抓取点，因此在真实场景中容易受传感器误差和退化视觉输入影响。

这篇论文值得读的地方在于：它没有提出新模型或新训练方法，而是把“空间信息不可靠”当成一个受控实验变量，系统测量 GPT 系编码智能体在目标坐标缺失、相机平移偏置、相机朝向误差和图像分辨率下降时的任务成功率、token 消耗与仿真步数。它回答的是一个很实际的问题：当智能体赖以定位的几何信息出错时，任务性能还能保留多少，以及它靠什么机制保留。

论文的核心观察是：即使工具持续误报目标位置，GPT 系智能体仍能完成熟悉任务；在坐标不可用时，模型每任务做更多决策、每次决策之间移动更短距离，从而更频繁地观察夹爪并用视觉反馈修正轨迹。这个“短步—观察—修正”的视觉闭环是全文解释鲁棒性的主线，但论文也明确说，隔离视觉反馈本身的贡献需要控制模型在移动之间收到哪些图像，留作后续实验。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

从方向上看，这篇论文属于 agentic-ai 与机器人操作交叉的“机器人编码智能体”研究线：模型在每一轮读取观测、写一个 Python cell，控制器执行请求的动作并返回反馈。它不训练新策略，而是固定 Composer 脚手架（扩展 HexaShell），通过改变模型可访问的信息和几何工具输出来做实证研究。

*任务设定：输入、输出与成功标准*

| 要素 | 材料中的设定 |
| --- | --- |
| 输入 | 每轮观测：RGB 图像、深度、相机内参/外参、投影与三角化工具、本体感知（机器人位置、朝向、夹爪状态）；不同条件下移除或扰动其中部分信息 |
| 输出 | 模型写出的 Python cell，可调用多个工具；例如 robot.grasp_lift(xyz, approach=0.07, lift=0.09)，模型给出闭合位置并可设置接近与抬升距离 |
| 执行与反馈 | 控制器执行请求的移动并返回反馈；一个 turn 是一次模型决策，一个 native step 是一次仿真器更新，一次抓取可包含很多 native step |
| 成功标准 | 任务成功与否；同时报告每回合的模型轮数、token 数和 native steps，图 1 的平均值包含成功与失败回合 |
| 研究问题 | RQ1：空间信息出错时任务性能保留多少；RQ2：更短移动与更频繁反馈能否解释这种鲁棒性 |

任务覆盖三个仿真基准：本地目录含 200 个 LIBERO-PRO 任务、316 个 RoboCasa 任务和 88 个 VLABench 任务；RoboCasa 目录覆盖固定底座操作、排除导航。论文在每组研究内对相同任务和初始状态做配对条件比较，并在评估前固定仿真器任务列表。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有机器人编码智能体路线大多把“从深度和相机标定算出抓取点”当作可靠输入：模型调用几何工具得到目标坐标，再写代码移动夹爪。问题在于，相机标定误差会平移估计的抓取点，低分辨率图像会让误差更难被发现；而真实场景中传感器误差和退化视觉输入并不罕见。论文要补的缺口不是“再做一个更强的定位模块”，而是先回答：当这些几何信息缺失或系统性偏置时，现有 GPT 系编码智能体到底还能保留多少任务性能，以及它们是否已经在用某种行为策略补偿。

**前作/既有路线及其局限（按材料中的 Related Work 归纳）**

- 机器人控制路线：SayCan 结合语言模型技能偏好与可执行性估计；ProgPrompt 用程序式提示描述动作；Code as Policies 与 HexaShell 让模型写可执行控制代码。这些工作关注如何生成控制，但材料指出许多 RUA 依赖深度测量和相机标定计算抓取点，未系统检验几何信息不可靠时的表现。
- 目标定位路线：Transporter Networks 用图像空间对应选动作，CLIPort 结合语义与空间特征，RoboPoint 预测交互点，VoxPoser 构建 3D 地图，PerAct/RVT/3D Diffusion Policy 用 RGB-D 体素、虚拟视图或点云。这些方法把定位精度作为核心，但论文的 RGB-only 条件恰恰移除显式几何工具，考察模型能否仅凭图像估计位置。
- 视觉反馈路线：Levine 等从单目图像学引导夹爪而无需显式标定，Morrison 等用连续深度图更新抓取，Diffusion Policy 预测动作序列并随观测重规划，Inner Monologue 把观测送入语言规划器，PIVOT 在图像上细化动作提议。这些工作涉及反馈，但论文指出它测量的是“模型能选择下一个动作之前夹爪移动了多远”，把反馈频率与移动长度作为可观测行为指标。
- 任务与场景变化路线：RLBench、CALVIN、ManiSkill2、Colosseum/Colosseum V2、域随机化、SPARTN 等改变相机位姿、光照、物体属性或训练图像。论文强调其噪声实验不同：相机保持原位，扰动的是模型读取的坐标或标定。

> **缺口一句话**
>
> 现有 RUA 把几何定位当可靠输入，但缺少在受控条件下测量“坐标缺失/偏置/朝向误差/低分辨率”时任务性能保留多少、以及智能体是否靠短步视觉反馈补偿的系统实证。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“模型可访问的信息与几何工具输出”这个环节，而不是改模型结构、训练数据或动作原语。理由很直接：如果目标是回答“空间信息不可靠时性能保留多少”，就必须保持动作工具、控制器、任务初始化和成功标准不变，只动定位所依赖的那部分输入。这样成功率的变化才能归因到几何信息，而不是归因到动作空间或控制器差异。

借力点是 Composer 脚手架的分层设计：模型每轮写一个 Python cell，控制器执行并返回反馈，因此可以在不改变动作工具的前提下，移除深度/标定/投影/三角化工具（RGB-only），或对工具报告的相机平移与朝向加固定偏置（geometric noise）。代价是实验只在仿真中进行，且噪声是固定于回合的受控扰动，不是真实传感器误差分布；适用边界是“目标在图像中仍可见、动作工具与控制器不变”的设定。

> **改动逻辑**
>
> 不改动作、不改控制器、不改任务，只改“模型用来选目标的几何信息”：移除显式几何工具，或给工具报告的相机平移/朝向加固定偏置。这样成功率、token 和步数的变化才能干净地归因到空间信息可靠性，而不是归因到动作空间或脚手架差异。

> **借力点、代价与适用边界**
>
> 借力点：Composer 的“写 cell—执行—返回反馈”循环让信息干预与动作工具解耦；相机保持原位、只扰动报告值，使图像本身仍可提供夹爪相对物体的视觉线索。代价：只在仿真中做，噪声是每回合固定的受控偏移，不是真实传感器误差分布；RGB-only 下目标仍需在图像中可见。边界：结论适用于“动作工具与控制器不变、目标可见”的编码智能体设定，不能直接外推到移动物理相机或跨机器人形态。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法部分不是提出新算法，而是定义一套受控干预与测量协议。每个回合模型读取观测并写一个 Python cell，控制器执行请求的移动并返回反馈；论文固定每个研究的 Composer 脚手架版本。干预分三类：Full（完整几何）、RGB-only（移除深度与相机工具）、Geometric noise（保留完整观测但对工具报告的相机平移或朝向加偏置）。测量指标包括任务成功、模型轮数、token 数和 native steps；对每个 native step 测量相邻夹爪位置位移，在一个 cell 内求和得到该 cell 的路径长度。

*三种信息条件（据 Table 1 整理）*

| 条件 | 模型可用的信息 | 干预 | 保留的组件 |
| --- | --- | --- | --- |
| Full | RGB、深度、相机内参/外参、投影与三角化工具、本体感知 | 参考条件 | 动作工具、控制器、注册的任务初始化 |
| RGB-only | RGB 与机器人位置、朝向、夹爪状态及相关本体感知 | 移除深度与相机、to_world、project_points、triangulate | 原语与复合动作、接触观测机制、native 动作预算 |
| Geometric noise | 完整观测，但工具估计有偏 | 在分开的运行中偏移报告的相机平移或旋转报告的相机朝向 | 渲染图像、深度、机器人状态、控制器与成功标准 |

**实验操作步骤**

1. **固定任务与初始状态**：在每组研究内对相同任务和初始状态做配对条件比较；评估前固定仿真器任务列表。例如 Full vs RGB-only 覆盖三个基准共 604 个任务，每条件一次，共 1,208 回合。
2. **施加信息干预**：RGB-only：移除模型对深度、标定和投影工具的访问，只留 RGB 与本体感知。Geometric noise：对每个任务和噪声种子抽一个偏移并固定于整个回合；平移偏置把同一世界系偏移加到每个相机报告的平移上，朝向偏置把固定旋转偏移加到每个相机报告位姿上，渲染仍用真实相机位姿。
3. **执行并记录**：模型每轮写 Python cell，控制器执行并返回反馈；记录成功与否、模型轮数、token 数、native steps，以及每个 native step 的夹爪位移。
4. **轨迹分析**：对配对回合计算每个产生动作的 cell 的路径长度、每任务决策数；在抓取轨迹分析中，标记显示物体被抓住或抬起的保存帧，统计该帧前后的 native steps，并把每阶段按步数三等分，测量每步夹爪位移。

**公式**

```text
$\varepsilon=s\cdot r\cdot u$
```

**白话：**白话解释：ε 是施加给相机报告平移的固定世界系偏移；u 是在单位球面上均匀采样的方向；s 取 1、3、5 或 10 作为尺度；r 是基准距离，1× 时从 7.02–7.94 mm 采样。36 个采样偏移在 1× 时实测 7.03–7.84 mm，在 10× 时实测 70.3–78.4 mm。

> **贯穿例子：一次 10× 平移偏置下的抓取**
>
> 假设某 LIBERO 任务抽到 10× 偏移，约 70–80 mm，方向指向物体右上方。模型调用几何工具定位目标，工具返回的每个 3D 点都带同一偏移，包括夹爪、物体和放置面的点；两个视角可能对同一个被平移的目标达成一致并通过三角化检查。模型据此写 cell 移动夹爪，但后续图像显示夹爪没碰到物体。此时模型不盲目坚持初始估计，而是把伸手拆成更短的移动，更频繁地观察夹爪相对物体的位置并修正。论文在 12 个 LIBERO 任务上观察到：10× 偏置下 Astra 6.2 完成 33/36 回合，Astra 6.0 完成 31/36，SOL 完成 18/36；在 5 个任务的轨迹分析中，10× 偏置下抓取确认前平均 112.7 步，而完整几何下为 66.0 步，约 87% 的额外步数发生在视觉确认物体被抓住或抬起之前。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：Full vs RGB-only 覆盖三个基准共 604 个任务、每条件一次（1,208 回合），使用 Astra 6.2；相机平移偏置在 12 个 LIBERO 任务上对 Astra 6.2、Astra 6.0、GPT-6.1 SOL 三个模型测试，每个非零偏置水平每任务三个方向（含 Full 与 RGB-only 共 504 回合）；相机朝向误差在 12 个匹配 LIBERO-PRO 任务上每模型每角度一次（0°、1°、5°）；RoboCasa 分辨率研究在 316 个任务上每分辨率两次（1,264 回合），RGB 与深度分辨率一起从 512 降到 224 像素。

*主结果汇总（数字均来自材料 Table 3–7）*

| 研究 | 条件 | 结果 |
| --- | --- | --- |
| LIBERO-PRO（Astra 6.2） | Full vs RGB-only | 184/200 = 92.0% vs 175/200 = 87.5%，差 −4.50 pp；RGB-only token 变化 +71.1% |
| RoboCasa（Astra 6.2） | Full vs RGB-only | 112/316 = 35.44% vs 92/316 = 29.11%，差 −6.33 pp；token 变化 0+4.0% |
| VLABench（Astra 6.2） | Full vs RGB-only | 52/88 = 59.09% vs 52/88 = 59.09%，差 −0.00 pp；token 变化 +21.1% |
| 12 个 LIBERO 任务，10× 平移偏置（约 70–80 mm） | Astra 6.2 / Astra 6.0 / SOL | 33/36、31/36、18/36 |
| 12 个 LIBERO-PRO 任务，朝向误差 | 0° / 1° / 5°（三模型合计） | 33/36、32/36、25/36；5° 时 Astra 6.2 为 11/12，Astra 6.0 与 SOL 各 7/12 |
| RoboCasa 分辨率（Astra 6.2） | 224 px vs 512 px | 206/632 = 32.59% vs 239/632 = 37.82%，差 5.22 pp；token 93,420,000 vs 140,063,825；每回合 native steps 1,015.4 vs 1,021.3 |

数字解读：移除显式几何后，Astra 6.2 在 LIBERO-PRO 上只掉 4.50 个百分点，在 VLABench 上完全持平，在 RoboCasa 上掉 6.33 个百分点，但三个基准的 token 都上升。在 12 个匹配 LIBERO-PRO 任务上，Astra 6.2 两种输入都完成 12/12，Astra 6.0 从 11 降到 8，SOL 从 10 降到 3；三个模型都用了更多仿真步，Astra 6.2 从 164.3 升到 203.8，即用 24% 更多步数维持成功率。平移偏置下，两个 Astra 模型在四个偏置水平的绝对成功率都高于 SOL，10× 时差距最大；但 3× 时 Astra 6.0 只比 SOL 多完成 1 个回合（26/36 对 25/36），且相对自身干净基线下降更多（19.44 对 13.89 个百分点）。朝向误差下，1° 时三模型合计 32/36，比 0° 少 1 个成功回合，但平均 token 多 22%、仿真步多 10%；5° 时合计降到 25/36。分辨率从 224 升到 512 像素，Astra 6.2 多完成 33/632 回合（+5.22 pp），每回合 native steps 只多 0.6%，但 token 多 49.9%、每回合平均少 0.82 个决策。

> **读数字前先看条件**
>
> 这些成功率是在仿真中、固定 Composer 脚手架版本、固定任务列表和初始状态下测得的；平移偏置是每回合固定的世界系偏移，相机保持原位、图像仍用真实位姿渲染；RGB-only 下目标仍在图像中可见；分辨率研究中 RGB 与深度一起变化。不同研究的任务集和回合数不同（如 12 个任务每偏置 36 回合，RoboCasa 每分辨率 632 回合），不能把不同表格的成功率直接横向比较。

> **证据：**[证据 S1] [证据 S2] [证据 S3] [证据 S4] S1 支持“移除显式几何后 LIBERO-PRO 成功率仅降 4.50 pp”；S2 支持“10× 平移偏置下 Astra 6.2 完成 33/36”；S3 支持“10× 平移偏置下 SOL 仅完成 18/36”；S4 支持“512 像素比 224 像素成功率高 5.22 pp”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **移除显式几何工具（Full vs RGB-only）** ｜ 状态：已报告
  - 设置：604 个任务、三个基准，Astra 6.2，每条件一次；另在 12 个匹配 LIBERO-PRO 任务上比较三个模型
  - 结果：LIBERO-PRO 184/200 降到 175/200（−4.50 pp），RoboCasa 112/316 降到 92/316（−6.33 pp），VLABench 52/88 持平；token 分别 +71.1%、0+4.0%、+21.1%；12 任务上 Astra 6.2 保持 12/12，Astra 6.0 从 11 降到 8，SOL 从 10 降到 3，三模型步数均增加
  - 判断：显式几何对 Astra 6.2 不是必需，但移除后需要更多 token 和步数；SOL 对显式几何依赖更强
- **相机平移偏置（1×–10×）** ｜ 状态：已报告
  - 设置：12 个 LIBERO 任务 × 3 模型，每个非零水平每任务三个方向，36 回合/模型/水平；偏移固定于回合
  - 结果：10× 时 Astra 6.2 33/36、Astra 6.0 31/36、SOL 18/36；1× 到 10× 平均 native steps 分别从 173 升到 227、180 升到 251、199 升到 275；token 分别 +118.6%、+82.8%、+87.1%
  - 判断：智能体对系统性平移偏置有相当容忍度，但代价是更多步数和 token；两个 Astra 模型在所有偏置水平绝对成功率高于 SOL
- **相机朝向误差（0°、1°、5°）** ｜ 状态：已报告
  - 设置：12 个匹配 LIBERO-PRO 任务 × 3 模型 × 3 角度，每组合一次；渲染仍用真实相机位姿
  - 结果：三模型合计 33/36、32/36、25/36；平均仿真步 174.1、191.1、238.1，平均决策 8.6、9.8、13.8；5° 时 Astra 6.2 11/12，Astra 6.0 与 SOL 各 7/12
  - 判断：朝向误差比平移偏置更伤性能，且 1° 时已出现 token 与步数上升；Astra 6.2 在 5° 下明显更稳
- **观测分辨率（224 vs 512 像素）** ｜ 状态：已报告
  - 设置：316 个 RoboCasa 任务 × 2 分辨率 × 2 次重复，Astra 6.2；RGB 与深度一起变化
  - 结果：224 px 206/632（32.59%），512 px 239/632（37.82%），差 5.22 pp；token 93,420,000 vs 140,063,825；每回合 native steps 1,015.4 vs 1,021.3；512 px 平均少 0.82 个决策
  - 判断：更高分辨率提升成功率但 token 成本高约 49.9%，仿真步数几乎不变
- **移动与决策行为分析（路径长度、决策数、抓取确认前后步数）** ｜ 状态：已报告
  - 设置：配对回合的轨迹分析：LIBERO 200 对、RoboCasa 300 对、VLABench 79 对；5 个 LIBERO 任务的抓取确认前后分析；293 个 RoboCasa 任务的分辨率配对轨迹
  - 结果：RGB-only 下 LIBERO 每 cell 路径从 27.6 降到 14.9 cm，每任务决策从 7.72 升到 11.06；10× 偏置下 5 个任务抓取确认前平均 112.7 步（完整几何 66.0），约 87% 额外步数在确认前；224 px 下每回合 17.22 个决策 vs 512 px 16.31，每 cell 路径差不到 1 cm
  - 判断：空间信息不可靠时，模型倾向于更短移动、更频繁决策，额外工作集中在伸手阶段
- **视觉反馈本身的因果贡献（控制移动之间收到的图像）** ｜ 状态：未报告
  - 设置：论文提出需要控制模型在移动之间收到哪些图像来隔离视觉反馈的贡献
  - 结果：材料未给出该实验的结果；论文在 RQ2 和结论中明确说这需要后续实验
  - 判断：论文只报告了行为相关性与轨迹证据，未做因果隔离
- **模型规模的控制比较** ｜ 状态：未报告
  - 设置：论文假设更大模型能更准确从图像定位并更有效从错误伸手恢复，提出在同一模型家族内跨规模测试
  - 结果：材料未给出跨规模控制实验结果；论文在 §3.2 和 §5 将其列为待验证假设
  - 判断：模型规模的作用尚未被控制实验确认
- **移动物理相机（图像本身随标定变化）** ｜ 状态：未报告
  - 设置：论文在 §5 提出移动物理相机可测试图像与标定同时变化时的响应
  - 结果：材料未报告该实验
  - 判断：当前噪声实验相机保持原位，图像不随报告偏置变化
- **跨真实设置与机器人形态的测试** ｜ 状态：未报告
  - 设置：论文在 §5 提到 DROID、Open X-Embodiment 等真实数据与多机器人设置
  - 结果：材料未报告跨设置/跨机器人实验
  - 判断：结论目前限于仿真与所测模型

分析：这组消融不是组件消融，而是信息条件消融。最稳的结论是：Astra 6.2 在移除显式几何后仍保留大部分成功率，但代价是 token 和步数上升；平移偏置下两个 Astra 模型绝对成功率高于 SOL，但 3× 时 Astra 6.0 只比 SOL 多 1 个回合且相对自身基线下降更多，说明“绝对成功率”和“相对自身干净基线”会给出不同排序。朝向误差比平移偏置更伤性能，5° 时三模型合计从 33/36 降到 25/36。分辨率实验显示更高分辨率提升成功率但 token 成本高约 49.9%，仿真步数几乎不变。行为分析给出机制线索：RGB-only 下每 cell 路径更短、决策更多；10× 偏置下约 87% 额外步数发生在抓取确认前；224 px 下决策更多而每 cell 路径几乎不变。但论文明确说，隔离视觉反馈本身的贡献需要控制移动之间收到的图像，因此“短步视觉反馈导致鲁棒性”目前是行为相关性与轨迹证据支持的假设，不是因果结论。

**论文自述局限（据 §5 Future Work 与结论）**

- 模型规模的作用未被控制实验确认：论文假设更大模型能更准确从图像定位并更有效从错误伸手恢复，提出在同一模型家族内跨规模测试。
- 噪声实验相机保持原位，只扰动模型读取的坐标或标定；移动物理相机以测试图像本身随标定变化的情形留作后续。
- 只在仿真中测试；跨真实设置与机器人形态（如 DROID、Open X-Embodiment）的比较留作后续。
- 隔离视觉反馈本身的贡献需要控制模型在移动之间收到哪些图像，论文明确说这需要后续实验。
- 论文未明确列出其他局限（如噪声分布是否代表真实传感器误差、任务覆盖是否充分），材料没有提供相关自述。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- GPT 系编码智能体在目标坐标缺失或系统性偏置时仍能完成相当比例的任务：Astra 6.2 在 LIBERO-PRO 上从 184/200 降到 175/200，VLABench 持平，RoboCasa 从 112/316 降到 92/316。
- 在四个相机平移偏置水平上，干净成功率更高的模型在偏置下成功率也更高；两个 Astra 模型在所有偏置水平绝对成功率高于 SOL，10× 时差距最大（33/36、31/36 对 18/36）。
- 朝向误差比平移偏置更伤性能：三模型合计 0°、1°、5° 分别为 33/36、32/36、25/36。
- 降低 RGB 与深度分辨率从 512 到 224 像素使 Astra 6.2 成功率降 5.22 个百分点，但 token 成本低约 49.9%，仿真步数几乎不变。
- 行为分析显示空间信息不可靠时模型做更多决策、每次移动更短，约 87% 的额外步数发生在抓取确认前；论文将其解释为短步视觉反馈修正，但明确说因果隔离留作后续。

**结论成立的条件**

- 仿真环境、固定 Composer 脚手架版本、固定任务列表与初始状态；动作工具、控制器和成功标准在条件间保持不变。
- 平移偏置是每回合固定的世界系偏移，相机保持原位，RGB 与深度图像仍用真实相机位姿渲染；RGB-only 下目标仍在图像中可见。
- 分辨率研究中 RGB 与深度分辨率一起变化；RoboCasa 目录覆盖固定底座操作、排除导航。
- 所测模型为 Astra 6.2、Astra 6.0 和 GPT-6.1 SOL；跨模型规模、跨机器人形态和真实场景的结论尚未建立。

**仍不确定或未覆盖的部分**

- 视觉反馈本身的因果贡献未被隔离：需要控制模型在移动之间收到哪些图像。
- 模型规模的作用未被控制实验确认；论文假设更大模型定位和恢复更好，但未在同一家族内跨规模测试。
- 移动物理相机、真实传感器误差分布、跨真实设置与机器人形态的表现未覆盖。
- 论文未报告噪声种子间的方差或置信区间（材料没有提供），因此小样本差异（如 3× 时 26/36 对 25/36）的稳定性不确定。
- 论文未明确列出其他局限，材料没有提供相关自述。

> **带走一句话**
>
> 在仿真、固定脚手架、目标可见的条件下，GPT 系编码智能体对坐标缺失和系统性偏置有相当容忍度，代价是更多 token 与步数；行为证据指向“短步—观察—修正”，但视觉反馈的因果贡献仍需控制图像输入的实验来确认。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §3.2 表 3 第 1 行 — “LIBERO-PRO | 184/200 = 92.0% | 175/200 = 87.5% | $-$ 4.50 | +71.1%” 支持：移除显式几何后 Astra 6.2 在 LIBERO-PRO 上成功率仅降 4.50 个百分点，但 token 增加 71.1%
- **[S2]** §3.3 表 4 第 1 行 — “Astra 6.2 | 12 | 12 | 36 | 34 | 32 | 33” 支持：10× 平移偏置下 Astra 6.2 完成 33/36 回合
- **[S3]** §3.3 表 4 第 3 行 — “GPT-6.1 SOL | 10 | 03 | 30 | 25 | 24 | 18” 支持：10× 平移偏置下 SOL 仅完成 18/36
- **[S4]** §3.4 表 7 — “Success rate | 32.59% | 37.82%” 支持：512 像素比 224 像素成功率高 5.22 个百分点
- **[S5]** §3.4 表 7 — “Reported tokens | 93,420,000 | 140,063,825” 支持：512 像素的 token 成本比 224 像素高约 49.9%
- **[S6]** §3.5 表 8 第 1 行 — “LIBERO | 200 | 27.6 | 14.9 | 07.72 | 11.06 | 179.0 | 210.5” 支持：RGB-only 下 LIBERO 每 cell 路径从 27.6 降到 14.9 cm，每任务决策从 7.72 升到 11.06
- **[S7]** §3.5.1 表 9 第 5 行 — “10× | 112.7 | 57.0” 支持：10× 偏置下抓取确认前平均 112.7 步
- **[S8]** §3.5.2 表 10 第 1 行 — “RoboCasa | 293 | 586 | 47.15 | 47.72 | 6.68 | 6.86 | 17.22 | 16.31” 支持：224 px 下每回合 17.22 个决策，512 px 下 16.31，每 cell 路径差不到 1 cm
- **[S9]** §2.2 第 1 段 — “The offset is $\varepsilon=s\cdot r\cdot u$ , with direction u sampled uniformly on the unit sphere and scale s set to 1, 3, 5, or 10.” 支持：平移偏置的生成公式与尺度设置
- **[S10]** §3.3.1 第 2 段 — “Across the three models, 0°, 1°, and 5° yielded 33/36, 32/36, and 25/36 successes.” 支持：朝向误差下三模型合计成功率随角度下降
- **[S11]** §3.2 第 3 段 — “Even Astra 6.2 used 24% more steps to maintain its success rate.” 支持：移除显式几何后 Astra 6.2 用 24% 更多步数维持成功率
- **[S12]** §3.5.1 第 2 段 — “Relative to clean geometry, about 87% of the extra steps at 10× occurred before grasp confirmation.” 支持：10× 偏置下约 87% 的额外步数发生在抓取确认前
- **[S13]** §3.3 第 2 段 — “Token use rose by 118.6%, 82.8%, and 87.1%, respectively.” 支持：1× 到 10× 平移偏置下三模型 token 分别增加 118.6%、82.8%、87.1%
- **[S14]** §3.3.1 第 2 段 — “At 1°, the agents averaged 22% more tokens and 10% more simulator steps than at 0°, with one fewer successful trial (Figure 1C).” 支持：1° 朝向误差下 token 多 22%、仿真步多 10%，成功回合少 1 个
- **[S15]** §3.4 第 2 段 — “The model used 49.9% more tokens and averaged 0.82 fewer decisions per episode.” 支持：512 像素比 224 像素 token 多 49.9%，每回合平均少 0.82 个决策
- **[S16]** §3.2 第 2 段 — “Removing explicit geometry reduced Astra 6.0’s success count from 11 to 8 and SOL’s from 10 to 3.” 支持：12 个匹配 LIBERO-PRO 任务上，RGB-only 使 Astra 6.0 从 11 降到 8、SOL 从 10 降到 3
- **[S17]** §3.3 第 1 段 — “At 3× bias, Astra 6.0 completed one more trial than SOL (26/36 versus 25/36), although its success rate fell further from its own clean baseline (19.44 versus 13.89 percentage points).” 支持：3× 偏置下 Astra 6.0 绝对成功数只比 SOL 多 1，但相对自身基线下降更多
- **[S18]** §3.3.1 第 2 段 — “At 5°, Astra 6.2 completed 11/12 trials, while Astra 6.0 and SOL each completed 7/12.” 支持：5° 朝向误差下 Astra 6.2 完成 11/12，Astra 6.0 与 SOL 各 7/12
- **[S19]** §3.4 第 2 段 — “At 512 pixels, Astra 6.2 completed 33 more episodes out of 632, a gain of 5.22 percentage points.” 支持：512 像素比 224 像素多完成 33/632 回合，提升 5.22 个百分点
- **[S20]** §3.5.2 第 2 段 — “On these matched RoboCasa tasks, Astra 6.2 averaged 17.22 decisions per episode at 224 pixels and 16.31 at 512 pixels.” 支持：224 px 下每回合决策数多于 512 px
- **[S21]** §3.2 第 1 段 — “Removing explicit geometry reduced Astra 6.2’s success rate by 4.50 percentage points on LIBERO-PRO and 6.33 points on RoboCasa.” 支持：移除显式几何使 Astra 6.2 在 LIBERO-PRO 降 4.50 pp、RoboCasa 降 6.33 pp
- **[S22]** §3.2 第 1 段 — “VLABench yielded 52 successes in 88 trials under either condition.” 支持：VLABench 上 Full 与 RGB-only 均为 52/88
- **[S23]** §3.3 第 2 段 — “As the camera translation bias increased from 1× to 10×, mean native steps per episode rose from 173 to 227 for Astra 6.2, from 180 to 251 for Astra 6.0, and from 199 to 275 for SOL (Figure 1B).” 支持：1× 到 10× 平移偏置下三模型平均 native steps 均上升
- **[S24]** §3.3.1 第 2 段 — “Mean simulator steps per trial rose from 174.1 to 191.1 to 238.1, and mean decisions from 8.6 to 9.8 to 13.8.” 支持：朝向误差 0°、1°、5° 下平均仿真步与决策数均上升
- **[S25]** §3.5.1 第 2 段 — “During the middle third of that phase, the gripper moved 8.90, 7.94, 6.57, and 4.81 mm per step, respectively.” 支持：1×、3×、5×、10× 偏置下抓取确认前中段每步夹爪位移递减
- **[S26]** §3.5.2 第 2 段 — “Its mean gripper path per motion-producing cell differed by less than a centimetre.” 支持：224 与 512 像素下每 cell 路径差不到 1 cm
- **[S27]** §3.4 第 2 段 — “Mean native steps per episode rose by 0.6% (Figure 1D).” 支持：512 像素下每回合 native steps 仅比 224 像素多 0.6%
- **[S28]** §3.5 第 1 段 — “On LIBERO, the average path per cell fell from 27.6 to 14.9 cm.” 支持：RGB-only 下 LIBERO 每 cell 平均路径从 27.6 降到 14.9 cm
- **[S29]** §3.5.1 第 1 段 — “On five LIBERO tasks, we marked a saved frame in each trajectory that showed the object held or lifted.” 支持：抓取轨迹分析以显示物体被抓住或抬起的保存帧为分界
- **[S30]** §3.5.1 表 9 第 1 行 — “Full | 066.0 | 50.0” 支持：完整几何下抓取确认前平均 66.0 步、确认后 50.0 步
- **[S31]** §3.5.1 表 9 第 6 行 — “RGB-only | 096.8 | 44.6” 支持：RGB-only 下抓取确认前平均 96.8 步、确认后 44.6 步
- **[S32]** §3.3.1 第 1 段 — “Each model ran each task once at 0°, 1°, and 5°, giving 36 trials per angle.” 支持：朝向误差实验每角度 36 回合
- **[S33]** §3.3.1 第 1 段 — “The translation comparison used three offset directions at each nonzero level.” 支持：平移偏置比较在每个非零水平使用三个偏移方向
- **[S34]** §3.1 表 2 第 1 行 — “Full geometry vs. RGB-only | 604 tasks on three benchmarks, once per condition (1,208 episodes)” 支持：Full vs RGB-only 覆盖 604 个任务、1,208 回合
- **[S35]** §3.1 表 2 第 4 行 — “RoboCasa resolution† | 316 tasks $\times$ 2 resolutions $\times$ 2 repetitions (1,264 episodes)” 支持：RoboCasa 分辨率研究为 316 任务 × 2 分辨率 × 2 次重复，共 1,264 回合
- **[S36]** §3.1 第 2 段 — “Our local catalogs contain 200 LIBERO-PRO tasks derived from LIBERO [7, 8], 316 RoboCasa tasks [9], and 88 VLABench tasks [10].” 支持：本地任务目录规模：200 LIBERO-PRO、316 RoboCasa、88 VLABench
- **[S37]** §3.1 第 2 段 — “The RoboCasa catalog covers fixed-base manipulation and excludes navigation.” 支持：RoboCasa 目录覆盖固定底座操作、排除导航
- **[S38]** §2.2 第 2 段 — “The cameras retain their original views, so two views can agree on a displaced target and pass a triangulation check.” 支持：平移偏置下相机保持原视角，两个视角可能对同一被平移目标达成一致并通过三角化检查
- **[S39]** §2.2 第 3 段 — “We render both RGB and depth images using the ground-truth camera pose.” 支持：朝向噪声下 RGB 与深度图像仍用真实相机位姿渲染
- **[S40]** §2.3 第 1 段 — “A turn is one model decision. The model writes a Python cell, which may call several tools. A native step is one simulator update.” 支持：turn、Python cell 与 native step 的定义
- **[S41]** §2.3 第 2 段 — “Figure 1 includes both successful and failed episodes in its averages.” 支持：图 1 的平均值包含成功与失败回合
- **[S42]** §2.3 第 2 段 — “For each native step, we measure displacement between consecutive gripper positions. Summing those distances within a cell gives its path length.” 支持：路径长度的测量方式：相邻夹爪位置位移在一个 cell 内求和
- **[S43]** §1 RQ1 第 1 段 — “In a call such as robot.grasp_lift(xyz, approach=0.07, lift=0.09), the model supplies the closure position and can set how far the gripper approaches and lifts.” 支持：模型写代码调用动作工具的示例：给出闭合位置并设置接近与抬升距离
- **[S44]** §1 RQ1 第 2 段 — “It completed 175 of 200 LIBERO-PRO tasks, compared with 184 with full geometry.” 支持：移除几何工具后 Astra 6.2 完成 175/200，完整几何为 184/200
- **[S45]** §1 RQ1 第 2 段 — “At the largest shifts on 12 LIBERO-PRO tasks, Astra 6.2, Astra 6.0, and SOL completed 33, 31, and 18 of 36 trials, respectively.” 支持：最大平移偏置下三模型分别完成 33、31、18 个回合（共 36）
- **[S46]** §1 RQ1 第 2 段 — “On the same 12 tasks, the three models together completed 33/36 trials at 0°, 32/36 at 1°, and 25/36 at 5°.” 支持：朝向误差 0°、1°、5° 下三模型合计 33/36、32/36、25/36
- **[S47]** §1 RQ1 第 2 段 — “A separate RoboCasa comparison tested how much image detail matters: reducing both RGB and depth resolution from 512 to 224 pixels lowered Astra 6.2’s success rate by 5.22 percentage points.” 支持：RGB 与深度分辨率从 512 降到 224 像素使 Astra 6.2 成功率降 5.22 个百分点
- **[S48]** §1 RQ2 第 3 段 — “On 200 paired LIBERO-PRO tasks, removing explicit geometry shortened GPT-6.2 Astra’s mean gripper path per motion-producing code cell from 27.6 to 14.9 cm, while increasing its mean decision count from 7.7 to 11.1 per task.” 支持：200 对 LIBERO-PRO 任务上，移除显式几何使每 cell 路径从 27.6 降到 14.9 cm、每任务决策从 7.7 升到 11.1
- **[S49]** §1 RQ2 第 3 段 — “Similarly, on five matched tasks with large target shifts, about 87% of the extra simulator steps occurred before visual confirmation that the object was held or lifted.” 支持：5 个匹配任务上约 87% 的额外仿真步发生在视觉确认物体被抓住或抬起之前
- **[S50]** §1 RQ2 第 3 段 — “Isolating how much visual feedback itself contributes to success requires controlling which images the model receives between movements (Section 3.5).” 支持：隔离视觉反馈本身的贡献需要控制模型在移动之间收到哪些图像
- **[S51]** §3.2 第 3 段 — “One hypothesis is that larger models estimate target positions more accurately from images, recover more effectively from an inaccurate reach, or both. Testing the role of model size requires a controlled comparison (Section 5).” 支持：模型规模的作用是假设，需要控制比较
- **[S52]** §5 第 1 段 — “We will test this hypothesis across model sizes within the same family.” 支持：论文计划在同一模型家族内跨规模测试
- **[S53]** §5 第 2 段 — “Moving a physical camera would test how agents respond when the image itself changes as well as the calibration.” 支持：移动物理相机是后续验证方向
- **[S54]** §5 第 2 段 — “Testing across settings and robots would allow us to compare the success rates and computational costs of adaptation.” 支持：跨设置与跨机器人测试是后续验证方向
- **[S55]** §6 第 2 段 — “Isolating the contribution of that feedback requires an experiment that controls which images the model receives between reaches.” 支持：结论再次强调隔离视觉反馈贡献需要控制图像输入的实验
- **[S56]** §3.3.1 表 6 第 1 行 — “Astra 6.2 | 164.3 | 227.2 | 163.4 | 173.7 | 214.5” 支持：Astra 6.2 在 0 mm 与 10× 平移偏置下平均 native steps 为 164.3 与 227.2，朝向 0°、1°、5° 为 163.4、173.7、214.5
- **[S57]** §3.3.1 表 6 第 3 行 — “GPT-6.1 SOL | 199.2 | 275.5 | 179.7 | 209.5 | 248.4” 支持：SOL 在 0 mm 与 10× 平移偏置下平均 native steps 为 199.2 与 275.5，朝向 0°、1°、5° 为 179.7、209.5、248.4
- **[S58]** §3.3.1 表 5 第 1 行 — “Astra 6.2 | 12/12 | 36/36 | 34/36 | 32/36 | 33/36 | 12/12 | 12/12 | 11/12” 支持：Astra 6.2 在平移偏置 0 mm、1×、3×、5×、10× 下为 12/12、36/36、34/36、32/36、33/36，朝向 0°、1°、5° 为 12/12、12/12、11/12
- **[S59]** §3.3.1 表 5 第 2 行 — “Astra 6.0 | 11/12 | 32/36 | 26/36 | 29/36 | 31/36 | 11/12 | 10/12 | 7/12” 支持：Astra 6.0 在平移偏置 0 mm、1×、3×、5×、10× 下为 11/12、32/36、26/36、29/36、31/36，朝向 0°、1°、5° 为 11/12、10/12、7/12
- **[S60]** §3.2 表 3 第 2 行 — “RoboCasa | 112/316 = 35.44% | 92/316 = 29.11% | $-$ 6.33 | 0+4.0%” 支持：RoboCasa 上 Full 112/316、RGB-only 92/316，差 −6.33 pp，token 变化 0+4.0%
- **[S61]** §3.2 表 3 第 3 行 — “VLABench | 52/88 = 59.09% | 52/88 = 59.09% | $-$ 0.00 | +21.1%” 支持：VLABench 上 Full 与 RGB-only 均为 52/88，token 变化 +21.1%
- **[S62]** §3.4 表 7 第 1 行 — “Successes | 206/632 | 239/632” 支持：224 px 成功 206/632，512 px 成功 239/632
- **[S63]** §3.4 表 7 第 4 行 — “Mean native steps per episode | 1,015.4 | 1,021.3” 支持：224 px 与 512 px 每回合平均 native steps 为 1,015.4 与 1,021.3
- **[S64]** §3.5 表 8 第 2 行 — “RoboCasa | 300 | 42.5 | 29.5 | 16.63 | 17.75 | 889.5 | 785.1” 支持：RoboCasa 上 RGB-only 每 cell 路径从 42.5 降到 29.5 cm，每任务决策从 16.63 升到 17.75
- **[S65]** §3.5 表 8 第 3 行 — “VLABench | 079 | 28.9 | 19.1 | 11.86 | 13.68 | 124.9 | 134.1” 支持：VLABench 上 RGB-only 每 cell 路径从 28.9 降到 19.1 cm，每任务决策从 11.86 升到 13.68
- **[S66]** §3.5.1 表 9 第 2 行 — “1× | 067.6 | 49.3” 支持：1× 偏置下抓取确认前平均 67.6 步、确认后 49.3 步
- **[S67]** §3.5.1 表 9 第 3 行 — “3× | 093.3 | 45.3” 支持：3× 偏置下抓取确认前平均 93.3 步、确认后 45.3 步
- **[S68]** §3.5.1 表 9 第 4 行 — “5× | 104.0 | 49.0” 支持：5× 偏置下抓取确认前平均 104.0 步、确认后 49.0 步
- **[S69]** §3.5.2 第 1 段 — “The analysis covers 293 RoboCasa tasks (586 paired trials).” 支持：分辨率配对轨迹分析覆盖 293 个 RoboCasa 任务、586 对回合
- **[S70]** §3.5.2 第 1 段 — “We average repetitions within each task and give each task equal weight.” 支持：轨迹分析在任务内平均重复、每任务等权
- **[S71]** §3.5.1 第 1 段 — “We counted native steps before and after that frame, divided each phase into thirds by step count, and measured how far the gripper moved per step in each third.” 支持：抓取轨迹分析把确认前后阶段按步数三等分并测每步位移
- **[S72]** §3.5.1 第 2 段 — “At offsets of 1×, 3×, 5×, and 10×, Astra 6.2 averaged 67.6, 93.3, 104.0, and 112.7 steps before grasp confirmation.” 支持：1×、3×、5×、10× 偏置下抓取确认前平均步数分别为 67.6、93.3、104.0、112.7
- **[S73]** §3.5.1 第 2 段 — “On these five tasks, the combination of more steps and less travel per step suggests a more gradual approach to the object as the position bias increased.” 支持：更多步数与每步更少位移的组合提示随位置偏置增大而更渐进地接近物体
- **[S74]** §3.5.2 第 2 段 — “These results suggest that lower-resolution observations prompted additional decisions with little change in the distance covered between them.” 支持：低分辨率观测促使更多决策，而决策间移动距离变化很小
- **[S75]** §3.4 第 2 段 — “This suggests that finer RGB and depth observations can help Astra 6.2 complete more RoboCasa tasks with roughly the same number of simulator steps per episode, at a higher token cost.” 支持：更细的 RGB 与深度观测以更高 token 成本、几乎相同的仿真步数帮助完成更多任务
- **[S76]** §3.3 第 1 段 — “With a 10× camera translation bias (about 70–80 mm), Astra 6.2 completed 33/36 trials, Astra 6.0 completed 31/36, and SOL completed 18/36.” 支持：10× 平移偏置（约 70–80 mm）下三模型分别完成 33/36、31/36、18/36
- **[S77]** §3.3 第 1 段 — “On these 12 tasks, just two successes separated the Astra models.” 支持：12 个任务上两个 Astra 模型仅差 2 个成功回合
- **[S78]** §3.3 第 1 段 — “The Astra models had higher absolute success rates than SOL at all four bias levels, while all three models used more tokens and steps at 10× than at 1×.” 支持：两个 Astra 模型在四个偏置水平绝对成功率均高于 SOL；三模型 10× 的 token 与步数均高于 1×
- **[S79]** §3.3 第 1 段 — “Both Astra models also outperformed SOL when explicit geometry was removed (Section 3.2).” 支持：移除显式几何时两个 Astra 模型也优于 SOL
- **[S80]** §3.3.1 第 1 段 — “We compared camera translation bias and camera orientation error on the same 12 LIBERO-PRO tasks, using the same initial states and Composer prompt for all three models.” 支持：平移偏置与朝向误差在同一 12 个 LIBERO-PRO 任务、相同初始状态与 Composer 提示下比较
- **[S81]** §3.3.1 第 1 段 — “Each comparison used its own clean control.” 支持：每个比较使用各自的干净对照
- **[S82]** §3.3.1 第 2 段 — “At 1°, the agents averaged 22% more tokens and 10% more simulator steps than at 0°, with one fewer successful trial (Figure 1C).” 支持：1° 时 token 多 22%、仿真步多 10%、成功回合少 1
- **[S83]** §3.4 第 1 段 — “For each of the 316 RoboCasa tasks, we ran two trials at 224 pixels and two at 512 pixels. RGB and depth resolution changed together.” 支持：316 个 RoboCasa 任务每分辨率两次，RGB 与深度分辨率一起变化
- **[S84]** §3.4 第 1 段 — “Both settings used the same initial states, prompts, Composer tools, and controller.” 支持：两种分辨率使用相同初始状态、提示、Composer 工具与控制器
- **[S85]** §3.5 第 1 段 — “With RGB and proprioception alone, Astra 6.2 made more decisions and moved a shorter distance per cell on all three benchmarks.” 支持：仅用 RGB 与本体感知时，Astra 6.2 在三个基准上都做更多决策、每 cell 移动更短
- **[S86]** §3.5 第 1 段 — “This pattern suggests that when the model relies on images to locate the object, it divides the reach into shorter movements that give it more opportunities to check the gripper’s position.” 支持：论文解释：依赖图像定位时，模型把伸手拆成更短移动以更频繁检查夹爪位置
- **[S87]** §3.5.2 第 1 段 — “Both repetitions must require action and provide a complete trajectory at both resolutions.” 支持：分辨率轨迹分析要求两次重复都需动作且在两种分辨率下都有完整轨迹
- **[S88]** §3.5.1 第 1 段 — “We average the three offset directions within each task and weight the five tasks equally.” 支持：抓取轨迹分析在任务内平均三个偏移方向、五个任务等权

**论文自述局限**

- 模型规模的作用未被控制实验确认：论文假设更大模型能更准确从图像定位并更有效从错误伸手恢复，提出在同一模型家族内跨规模测试（§3.2、§5）。
- 噪声实验相机保持原位，只扰动模型读取的坐标或标定；移动物理相机以测试图像本身随标定变化的情形留作后续（§5）。
- 只在仿真中测试；跨真实设置与机器人形态（如 DROID、Open X-Embodiment）的比较留作后续（§5）。
- 隔离视觉反馈本身的贡献需要控制模型在移动之间收到哪些图像，论文明确说这需要后续实验（§1 RQ2、§6）。
- 论文未明确列出其他局限（如噪声分布是否代表真实传感器误差、任务覆盖是否充分），材料没有提供相关自述。

**建议后续验证**

- 在同一模型家族内做跨规模控制实验，检验“更大模型定位更准、恢复更好”的假设。
- 设计控制移动之间图像输入的实验，隔离视觉反馈本身对成功率的因果贡献。
- 移动物理相机或改变渲染视角，测试图像本身随标定变化时的响应。
- 在真实机器人设置与多机器人形态上重复平移偏置、朝向误差和分辨率实验，比较成功率与计算成本。
- 报告噪声种子间方差或置信区间，检验小样本差异（如 3× 时 26/36 对 25/36）的稳定性。
- 测试非固定、随时间变化的传感器误差分布，检验每回合固定偏移结论的外推性。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
