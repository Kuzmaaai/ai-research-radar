# AVeG: Agentic Generation of Verifiable and Task-Aware Simulation Environments for Embodied AI

> 单篇精读 · SINGLE

**核心主张：**AVeG用可追溯需求、独立评估与阶段化技能，生成可验证且保任务的三维仿真环境。

- 作者：Rongkang Chen、Yuchen Kang、Lei Yi
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.RO
- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48312v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

具身智能依赖三维仿真环境做策略开发、训练与评测，而快速迭代要求环境能按多样需求规模化生成。论文开篇指出，扩大覆盖范围——面对多样输入、多房间布局和长尾领域——常常同时破坏提示保真度、功能组织或任务可行性。也就是说，问题不只是“能不能生成一个场景”，而是“生成的环境是否满足需求、布局是否合理、任务条件是否仍然成立”。

这篇论文值得读的地方在于，它把“可验证”落成了可检查的工程机制：需求被编译成带来源的功能场景程序，评估器独立于生成器给出规则、视觉语义和任务几何三类证据，场景族在变化中重新绑定任务并重新验证。对做具身智能数据与基准的读者，这提供了一条把生成质量从“生成器自评”转向“可追溯证据”的路线。

> **证据：**[证据 S1] 支持背景中的核心矛盾：覆盖扩展会破坏提示保真、功能组织或任务可行性。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

AVeG属于agentic AI与具身智能仿真环境生成交叉线：用语言模型规划代理驱动工具调用，生成可仿真加载的三维室内场景，并进一步生成保持共享任务条件的场景族。论文的关键词包括cs.RO、cs.AI、cs.CV和agentic framework。

*任务设定：输入、输出与成功标准*

| 维度 | 材料中的设定 |
| --- | --- |
| 输入 | 文本提示；可选具身任务；可选参考图像。生成时还可启用经人工审核的Scene Skills。 |
| 输出 | 可加载到OmniGibson（基于Isaac Sim）的仿真就绪场景，以及可追溯的构建记录；场景族还输出每个变体的任务绑定与检查证据。 |
| 成功标准 | 需求满足、布局合理、任务条件保持；评估器从规则/几何、多视角视觉语义、任务几何三通道给出质量报告。 |
| 扩展任务 | 在共享任务不变量下变化布局、物体、外观和难度，并对每个变体重新绑定和重新验证。 |
| 机器人执行验证 | 在39个座位接近场景上，用模拟G1测试导航成功率是否随计划难度单调下降。 |

> **证据：**[证据 S2] 支持任务设定中的输入与输出：文本、任务、参考图像被编译为FSP，并输出仿真就绪场景与构建记录。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有场景合成路线已经能通过组合规则、学习布局、场景图关系和语言条件布局规划扩大覆盖，但论文指出的缺口在于：需求同时耦合建筑结构、资产选择和布局，分区与空间预留会约束后续放置，晚期才发现冲突往往要回退早期决策。因此，覆盖扩展需要能指导相关构建阶段的可追溯需求，而不是只在最后做一次检查。

另一条缺口在任务保持：可比环境集合需要显式任务不变量，但受控的布局或物体变化必须保持共享任务语义与可行性；除了物体可供性，每个环境还需要有效路线、目标绑定和交互区域。再一条缺口在质量证据：文本保真、物理有效性和符号空间一致性分别捕捉不同属性，生成器自己的接受决定不足以证明判断可靠，独立评估需要组合这些证据并用已知缺陷和人类判断校准。

**既有路线及其局限**

- 程序化生成与组合规则（如ProcTHOR、Infinigen Indoors）：能扩大覆盖，但需求与构建阶段的耦合没有被显式追踪。
- 学习布局与场景图关系（如ATISS、DiffuScene、CommonScenes、EchoScene）：擅长布局分布，但任务条件和可验证证据不是核心。
- 语言条件布局规划（如Holodeck、LayoutGPT、LayoutVLM）：把语言变成布局，但晚期冲突检测可能要求回退早期决策。
- 智能体场景工作流（如SAGE、SceneSmith、SceneWeaver）：结合规划、工具使用和中间批评，但论文认为生成器自评不足以建立判断可靠性。
- 任务驱动世界与数字表亲（如RoboGen、Digital Cousins、SimFoundry）：支持任务变化或场景变化，但共享任务语义与可行性的显式重绑定和重验证仍是缺口。
- 场景评估（如SceneEval、SceneCritic）：检查文本保真、物理有效性和符号空间一致性，但几何、视觉语义和任务证据需要独立组合与校准。

> **缺口一句话**
>
> 现有生成与评估路线缺少一条把可追溯需求、独立多通道证据和任务保持变化串起来的机制，导致覆盖扩展时难以同时保证需求满足、布局合理和任务可行。

> **证据：**[证据 S3] 支持缺口分析：需求耦合建筑、资产和布局，晚期冲突检测需要回退早期决策。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

AVeG选择改“需求如何进入构建过程”和“判断如何被独立验证”这两个环节，而不是只改生成模型或只加后处理检查。原因是论文观察到需求耦合建筑、资产和布局，晚期冲突检测会迫使回退；同时生成器自己的接受决定不能证明判断可靠。于是它把需求编译成带来源的功能场景程序，在八个构建钩子上按阶段注入，并让独立评估器产出可追溯证据。

> **改动逻辑**
>
> 把需求从“提示词里的一段话”变成“带来源、可检查、按阶段分发的约束”，把质量判断从“生成器自评”变成“生成器无关的三通道证据”，再把反复出现的评估发现沉淀为经人工审核的阶段化技能。这样改的是信息流和验证接口，而不是单纯换一个更强的生成器。

> **借力点、代价与适用边界**
>
> 借力点是语言模型规划代理、模块化工具、BEHAVIOR-1K资产库和OmniGibson仿真器；代价是技能适配仍为半自动且部分领域特定，需要人工审核与验证开销，评估依赖缺陷特异性、观察覆盖和模型配置。适用边界是：论文验证了单房间到多房间、两层和三层建筑、三个长尾领域和两类任务族；跨楼层结构执行测试、更多基础架构和机器人策略尚未覆盖。

> **证据：**[证据 S4] 支持解决思路中的阶段化需求注入：八个钩子在依赖几何锁定前提供FSP需求并分派技能动作。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法节按“单次生成—场景族扩展—独立评估与技能复用”三条机制展开。单次生成中，规划代理在六个构建阶段上运行计划—工具—反馈循环；场景族在已验证基础上做受控变化并重新绑定任务；独立评估器对AVeG和兼容外部场景给出三通道证据，半自动Miner把反复发现转成经人工审核的Scene Skills。

*输入与输出*

| 环节 | 输入 | 输出 |
| --- | --- | --- |
| 单次生成 | 文本提示、可选具身任务、可选参考图像 | 功能场景程序FSP、仿真就绪场景、可追溯构建记录 |
| 场景族 | 已验证基础场景、共享任务规范、变化因子计划 | 每个变体的新任务绑定、检查证据、实现难度记录 |
| 独立评估 | 3D几何、语义元数据、标准化多视角渲染、可选任务/参考/轨迹上下文 | 质量报告与结构化EvaluationFacts |
| 技能挖掘 | 反复出现的评估发现与成功构建轨迹 | 候选Scene Skills，经人工审核后注册 |

**单次生成的操作步骤**

1. **编译需求为FSP**：把文本、任务和参考图像编译成功能场景程序，每条需求链接到来源输入和目标房间或区域；区分硬可执行约束与软参考线索，用户需求优先于生成建议和技能提议，检测到的规范冲突作为修订反馈返回。
2. **在六个阶段和八个钩子上构建**：规划代理依次经过意图解释、建筑、资产选择、预布局、放置与检查、验证六个阶段；H1–H8在依赖几何锁定前提供相关FSP需求并分派已启用技能动作。工具执行语义规划、几何求解和物理或视觉检查，失败房间更新回滚到上一个有效房间状态。
3. **资产选择与放置**：从BEHAVIOR-1K的9,617条索引库做多模态文本—图像检索；无候选满足阈值或缺少所需关节交互时，用Blender脚本合成。预布局按任务、参考和技能指导划分功能区、放置核心组并预留通道；放置阶段在有界回溯下处理碰撞、包含和间隙约束。
4. **检查、修复与输出**：无效放置触发有界局部重试，物理仿真稳定物体姿态后做数量、支撑和空间关系检查；多视角视觉批评返回优先级修复建议。终端场景和任务检查通过或工具调用预算用尽后，输出可追溯构建记录和兼容OmniGibson的仿真就绪场景。
5. **场景族变化与重绑定**：在共享任务下，结构变化需要新基础；每个已验证基础内，原子变体只改一个声明因子，组合变体合并已接受因子及其依赖。每个基础和派生变体都做新任务重绑定和完整验证，重新计算实现因子变化，并链接父基础、已验证绑定和检查证据。

**公式**

```text
$T=(N+A+M)/3$
```

**白话：**白话解释：任务几何分数T是三项的平均。N是导航连通性，平均主连通区域覆盖、开口净空和跨房间路线检查，使用0.25 m机器人半径和0.10 m网格；A是所有合格功能/支撑物体上可达接近区域的比例；M是合格操作目标中同时满足基座可达、URDF手臂可达和净空的比例。T衡量导航、目标接近和操作三方面的几何前提。

> **贯穿例子：银行大厅的座位接近任务**
>
> 假设输入是“银行大厅，有服务柜台、等候区和清晰通道”，并附带一个座位接近任务。AVeG先把这些要求编译成FSP：服务柜台和等候区是硬约束，通道净空是任务条件，参考图像里的柜台排列是软线索。H2在开门前检查房间拓扑，H4注入柜台和座椅的角色与数量，H6在通用家具前划分服务区和等候区并预留通道，H8验证座位前方有可达接近区域。若后续把座椅换到别处，场景族会重新绑定任务角色到新座椅，并重新检查碰撞、支撑、可走连通、可供性、路线、交互净空和任务关系；只有新座椅仍暴露有效可达的前方接近区域，该变体才被接受。

> **证据：**[证据 S5] 支持方法中的FSP编译与来源追踪：文本、任务和参考输入被链接到来源和目标房间或区域。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验围绕三个问题组织：评估器可靠性（受控缺陷、通道消融、人类排序和四模型敏感性）、生成质量与架构覆盖（对外部基线和领域技能消融）、任务条件场景族与模拟机器人执行。生成与排序统计对提示等权，95%置信区间用10,000次整提示bootstrap重采样；规划与文本生成用GPT-5.4，生成时视觉检查和独立语言评估用Qwen3.8-Max，四模型研究除外。

*生成质量（0–100）：28提示全集与9提示留出长尾技能子集*

| 方法 | Rule ↑ | Visual ↑ | Task geom. ↑ |
| --- | --- | --- | --- |
| SAGE-B1K（28提示） | 84.6 [81.4, 87.5] | 57.4 [49.3, 65.7] | 59.6 [53.1, 66.0] |
| SceneSmith-B1K（28提示） | 88.7 [86.5, 90.7] | 53.6 [46.5, 61.4] | 67.9 [60.6, 74.6] |
| Ours no Skill（28提示） | 90.9 [89.0, 92.6] | 76.1 [69.0, 83.0] | 74.4 [68.2, 80.4] |
| SAGE-B1K（9提示） | 80.4 [75.6, 84.7] | 54.6 [40.8, 68.9] | 62.6 [50.9, 73.0] |
| SceneSmith-B1K（9提示） | 88.9 [85.8, 92.6] | 50.3 [39.9, 64.1] | 76.2 [63.3, 86.3] |
| Ours no Skill（9提示） | 88.0 [85.0, 91.1] | 61.5 [51.0, 72.7] | 69.0 [57.6, 78.9] |
| Ours Skill-as-prompt（9提示） | 87.9 [83.6, 92.4] | 60.4 [46.3, 73.2] | 71.7 [61.5, 82.7] |
| Ours delayed Skill（9提示） | 89.6 [85.3, 93.6] | 62.8 [51.9, 72.9] | 69.0 [61.1, 76.3] |
| Ours with Skill（9提示） | 91.4 [85.2, 96.8] | 95.4 [89.2, 100.0] | 81.4 [66.0, 93.5] |

读数字：在28提示全集上，无技能AVeG在三层都取得最高均值，说明需求满足、功能组织和几何就绪度强于两个适配外部生成器。在9个留出长尾提示上，结构化技能在三层都最高，视觉语义比延迟文本指导高32.6分（配对95%区间19.4–45.7）；两种文本条件相对无技能都没有清晰增益，彼此也没有清晰分离。评估器方面，完整版检测39/45受控缺陷，与人类多数偏好的成对一致率为84.0%；四模型两两排序一致率为80.6%。场景族方面，72个成员全部有效，重新绑定把有效绑定从53/66提升到66/66；39个座位接近场景上，局部导航成功率从73.8%降到38.5%，行走与转向从35.4%降到7.7%，随计划难度单调下降。

> **读数字前先看条件**
>
> 这些数字有明确边界：生成比较使用同一BEHAVIOR-1K资产库和标准化离线渲染，方法身份对评估者隐藏；技能比较只在三个长尾领域、每领域三个留出提示上进行，技能在测试前固定；机器人执行使用Qwen3.8-Max和模拟29关节G1/SONIC，提供地图、带标注俯视图和路线演示，每次试验允许两小时和320次决策/运动调用。因此不能把结果直接外推到无地图、无演示或真实机器人。

> **证据：**[证据 S6] 支持主结果中的生成质量比较：无技能AVeG在28提示全集三层均最高。

> **证据：**[证据 S7] 支持主结果中的技能比较：结构化技能比延迟文本指导高32.6视觉语义分。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **评估器通道消融（Rules / Visual / Task geometry / Rules+Visual / Full）** ｜ 状态：已报告
  - 设置：45个单缺陷变体，九类缺陷每类五个实例；比较各通道与完整评估器的检测、定位和误报。
  - 结果：Full检测39/45、定位36/45、误报3/45；Rules 20/45，Visual 18/45，Task geometry 15/45，Rules+Visual 30/45。加入任务几何在Rules+Visual基础上多恢复九个定位缺陷且不增加误报。
  - 判断：三通道互补：规则覆盖物理与数量缺陷，任务几何覆盖可达与路线缺陷，视觉覆盖语义布局缺陷；功能对和朝向定位仍弱（1/5和0/5）。
- **技能复用方式消融（no Skill / Skill-as-prompt / delayed Skill / with Skill）** ｜ 状态：已报告
  - 设置：9个留出长尾提示，三个领域各三个；技能在测试前固定；文本条件与结构化技能使用相同15次工具调用总预算。
  - 结果：结构化技能三层最高（Rule 91.4、Visual 95.4、Task 81.4）；延迟文本指导Visual 62.8，比结构化技能低32.6分；两种文本条件相对无技能无清晰增益。
  - 判断：把领域知识耦合到阶段特定构建动作，比生成开始时提示或事后文本修复更有效。
- **任务重绑定消融（旧绑定 vs 新绑定）** ｜ 状态：已报告
  - 设置：固定66个变体几何和基础起止位置，比较保留基础绑定与把任务重新绑定到当前物体和交互区域。
  - 结果：新绑定把有效实例从53/66提升到66/66。
  - 判断：重新绑定解决目标替换或移动后的陈旧绑定问题，是任务保持的关键机制。
- **最终任务验证消融（局部检查 vs 局部+任务验证）** ｜ 状态：已报告
  - 设置：24个受控候选和40个独立验证的自然候选；比较局部放置/稳定性检查与加上最终任务验证。
  - 结果：局部检查接受全部24个受控编辑，包括阻塞必经门、遮挡座位前方和移除必需桌面支撑；最终验证拒绝全部12个任务无效候选，接受全部12个有效受控和40个有效自然候选。
  - 判断：局部放置和物理检查不能建立任务条件保持，最终任务验证能过滤破坏任务前提的编辑。
- **难度规划与机器人执行分析** ｜ 状态：已报告
  - 设置：39个座位接近场景，每个五个初始朝向，共195次试验/接口；比较行走与转向、局部导航两种接口。
  - 结果：局部导航成功率Easy 73.8%、Medium 47.7%、Hard 38.5%；行走与转向35.4%、13.8%、7.7%；两种接口都随计划难度单调下降。
  - 判断：在任务有效场景族内，计划难度能产生受控的具身执行难度排序。
- **参考条件与多楼层生成的定量消融** ｜ 状态：未报告
  - 设置：论文用定性示例展示参考条件生成和两层/三层建筑，未给出与纯文本或单层条件的定量对照。
  - 结果：材料只报告定性覆盖和参考输出中的数量与外观不匹配，没有定量消融数字。
  - 判断：参考条件和多楼层的定量收益在现有材料中无法判断。
- **跨楼层结构执行测试与更多基础架构/机器人策略** ｜ 状态：未报告
  - 设置：论文在局限中提出这些是更广泛研究的方向，未在本文执行。
  - 结果：材料未报告跨楼层执行测试、更多基础架构或更多机器人策略的结果。
  - 判断：这些扩展验证尚未覆盖，不能从现有结果推断。

分析：消融结果把两个机制的必要性分开了。技能消融说明，同样的领域文本如果只在生成开始时提示或事后修复，不能达到阶段化动作的效果；重绑定和最终验证消融说明，局部放置与物理稳定性检查会漏掉阻塞必经门、遮挡座位前方、移除必需支撑这类任务级破坏。评估器通道消融则说明，单一通道不够：规则通道覆盖物理和数量，任务几何覆盖可达与路线，视觉覆盖语义布局，但功能对和朝向的定位仍是弱点。

**论文自述局限**

- 评估可靠性依赖缺陷特异性、观察覆盖和模型配置；剩余定位错误集中在实例特定功能对和朝向。
- 不同后端分数有差异，需要后端特定校准。
- 评估器研究评估缺陷诊断和语义偏好，扩展操作指标衡量几何就绪度，仍需对运动学可行性和实际执行操作做校准。
- 场景族研究中，取放返回验证覆盖支撑、接近和路线前提；模拟机器人执行评估的是带地图和演示辅助的导航。
- 技能适配仍为半自动且部分领域特定，存在审核与验证开销。
- 参考条件和多楼层案例只展示定性覆盖，参考输出存在数量和外观不匹配。
- 场景族变体每个任务共享一个基础架构和结构尺度。
- 更广泛研究可测量所有尝试的可用场景产出与成本，并比较参考条件与纯描述输入。
- 跨楼层结构执行测试、更多基础架构和机器人策略尚未覆盖。

> **证据：**[证据 S8] 支持消融分析中的重绑定结果：新绑定把有效实例从53/66提升到66/66。

> **证据：**[证据 S9] 支持消融分析中的最终验证结果：局部检查接受全部24个受控编辑，最终验证拒绝全部12个任务无效候选。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在28个普通与长尾提示上，无技能AVeG在规则、视觉语义和任务几何三层都超过适配的SAGE-B1K和SceneSmith-B1K。
- 在9个留出长尾提示上，结构化Scene Skills比延迟文本指导高32.6视觉语义分，且三层都最高。
- 独立评估器检测39/45受控缺陷，与人类多数偏好的成对一致率为84.0%，四模型两两排序一致率为80.6%。
- 在72个场景族成员上，重新绑定把有效绑定从53/66提升到66/66；最终任务验证拒绝全部12个任务无效候选。
- 在39个座位接近场景上，模拟G1导航成功率随计划难度单调下降。

**结论成立的条件**

- 生成比较使用同一BEHAVIOR-1K资产库和标准化离线渲染，方法身份对评估者隐藏。
- 技能比较只在三个长尾领域、每领域三个留出提示上进行，技能在测试前固定。
- 机器人执行使用Qwen3.8-Max和模拟29关节G1/SONIC，提供地图、带标注俯视图和路线演示，每次试验允许两小时和320次决策/运动调用。
- 场景族变体每个任务共享一个基础架构和结构尺度；任务有效性依赖几何任务条件和有效当前绑定。
- 评估器结果依赖缺陷特异性、观察覆盖和模型配置，不同后端需要校准。

**仍不确定或未覆盖的部分**

- 参考条件生成和多楼层生成的定量收益未报告，只有定性示例。
- 跨楼层结构执行测试、更多基础架构和机器人策略未覆盖。
- 扩展操作指标衡量几何就绪度，尚未对运动学可行性和实际执行操作做校准。
- 技能适配仍为半自动且部分领域特定，审核与验证开销未量化。
- 所有尝试的可用场景产出与成本未测量；参考条件与纯描述输入的比较未做。
- 功能对和朝向的定位仍弱（1/5和0/5），评估器在这些缺陷类型上的可靠性有限。

> **带走一句话**
>
> AVeG的贡献不是“生成更漂亮的场景”，而是把可追溯需求、独立多通道证据和任务重绑定/重验证做成生成流程的一部分；这些机制在论文设定的资产库、提示集、技能领域和模拟机器人条件下有效，外推前要先核对条件。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第1段 — “Yet expanding coverage across diverse inputs, multi-room layouts, and long-tail domains often breaks prompt fidelity, functional organization, or task feasibility.” 支持：背景中的核心矛盾：覆盖扩展会破坏提示保真、功能组织或任务可行性。
- **[S2]** §II-A 第1段 — “Given a text prompt, an optional embodied task, and an optional reference image, AVeG compiles the inputs into a Functional Scene Program (FSP), linking each requirement to its source input and target room or region.” 支持：任务设定中的输入与输出：文本、任务、参考图像被编译为FSP。
- **[S3]** §I 第2段 — “Yet requirements couple architecture, asset selection, and layout: zoning and space reservations constrain later placement, so late conflict detection can require revisiting earlier decisions.” 支持：缺口分析：需求耦合建筑、资产和布局，晚期冲突检测需要回退早期决策。
- **[S4]** §II-A 第2段 — “Eight stage hooks (H1–H8; Table I) supply relevant FSP requirements and dispatch applicable actions from enabled, reviewed Skills at decision boundaries before dependent geometry is locked in.” 支持：解决思路中的阶段化需求注入：八个钩子在依赖几何锁定前提供FSP需求并分派技能动作。
- **[S5]** §II-A 第1段 — “linking each requirement to its source input and target room or region” 支持：方法中的FSP来源追踪：每条需求链接到来源输入和目标房间或区域。
- **[S6]** §III-C1 表IV A — “Without Skills, AVeG achieves the highest mean on all three layers across the 28-prompt benchmark (Table IVA)” 支持：主结果中的生成质量比较：无技能AVeG在28提示全集三层均最高。
- **[S7]** §III-C2 第3段 — “structured Skills achieve the highest scores across all three layers and exceed delayed text by 32.6 visual-semantic points (paired 95% interval: 19.4–45.7).” 支持：主结果中的技能比较：结构化技能比延迟文本指导高32.6视觉语义分。
- **[S8]** §III-D2 第1段 — “Fresh binding increases valid instances from 53/66 to 66/66 (Table VA), resolving stale bindings after target replacement or relocation.” 支持：消融分析中的重绑定结果：新绑定把有效实例从53/66提升到66/66。
- **[S9]** §III-D2 第2段 — “Local checks accept all 24 controlled edits, including blocked mandatory doors, obstructed seat fronts, and removal of required table support.” 支持：消融分析中的最终验证结果：局部检查接受全部24个受控编辑，包括任务无效编辑。

**论文自述局限**

- 评估可靠性依赖缺陷特异性、观察覆盖和模型配置；剩余定位错误集中在实例特定功能对和朝向。
- 不同后端分数有差异，需要后端特定校准。
- 评估器研究评估缺陷诊断和语义偏好，扩展操作指标衡量几何就绪度，仍需对运动学可行性和实际执行操作做校准。
- 场景族研究中，取放返回验证覆盖支撑、接近和路线前提；模拟机器人执行评估的是带地图和演示辅助的导航。
- 技能适配仍为半自动且部分领域特定，存在审核与验证开销。
- 参考条件和多楼层案例只展示定性覆盖，参考输出存在数量和外观不匹配。
- 场景族变体每个任务共享一个基础架构和结构尺度。
- 更广泛研究可测量所有尝试的可用场景产出与成本，并比较参考条件与纯描述输入。
- 跨楼层结构执行测试、更多基础架构和机器人策略尚未覆盖。

**建议后续验证**

- 在无地图、无路线演示、无带标注俯视图的条件下复测模拟G1导航，检验难度排序是否仍成立。
- 把扩展操作指标与运动学可行性检查和实际执行操作做校准，报告校准后的误差。
- 在更多基础架构、更多房间/楼层尺度和更多机器人策略上重复场景族与执行实验。
- 对参考条件生成与纯文本描述输入做定量对照，并报告数量与外观匹配率。
- 量化技能审核与验证开销，以及所有尝试的可用场景产出与成本。
- 在更多长尾领域和更多留出提示上检验结构化技能的增益是否稳定。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48312/fig-01.png)

*图 1：Fig. 2: Agentic generation, independent evaluation, and cross-run Skill reuse. (a) A planning agent drives a plan–tool–feedback loop over six construction stages. Eight hooks supply stage-relevant FSP requirements and dispatch enabled Skill actions. (b) Independent evaluation produces quality reports and traceable EvaluationFacts for AVeG and compatible external scenes. A semi-automatic Miner matches recurring findings to registered strategies; reviewed Skills guide later runs. Scene-family construction is detailed in Fig. 3 . ｜ 出处：https://arxiv.org/html/2612.48312v1/figures/framework_overview.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48312/fig-02.png)

*图 2：Fig. 3: Scene families. (a) Three structural bases share a task across difficulty levels. (b) Qualitative variants of Base Easy alter layout, obstacles, target objects, or floor appearance; the composed member combines target pose, obstacle, and appearance edits. ｜ 出处：https://arxiv.org/html/2612.48312v1/figures/scene_family_pipeline.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48312/fig-03.png)

*图 3：Fig. 4: Ordinary environments from SAGE-B1K [ 16 ] , SceneSmith-B1K [ 17 ] , and our generator without a domain Skill. Columns show a kitchen with dining area, classroom cluster, multi-room home, and office suite. Each panel uses one view; multi-room environments use whole-scene views. All methods use standardized offline renders. ｜ 出处：https://arxiv.org/html/2612.48312v1/figures/ordinary_comparison.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48312/fig-04.png)

*图 4：Fig. 5: AVeG results for a bank, an art museum, and an automotive showroom (rows). Columns compare generation without a Skill, with a Skill supplied as a prompt, and with a structured Skill. Key requirements appear below each row. All panels use standardized offline renders. ｜ 出处：https://arxiv.org/html/2612.48312v1/figures/longtail_comparison.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48312/fig-05.png)

*图 5：Fig. 6: Reference-conditioned generation. Visual observations from a reference photograph (left) guide repeated object groups, room proportions, and spatial organization in the generated 3D scene (right). ｜ 出处：https://arxiv.org/html/2612.48312v1/fig_reference_showcase.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48312/fig-06.png)

*图 6：Fig. 7: Multi-story architectural generation. Exploded views of furnished two-story (left) and three-story (right) buildings; vertical dashed guides align the stairwell and slab openings across floors ( 1F – 3F ; buildings shown at different display scales). ｜ 出处：https://arxiv.org/html/2612.48312v1/fig_multistory_showcase.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
