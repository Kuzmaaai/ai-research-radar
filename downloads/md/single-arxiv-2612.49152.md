# Threat Protection Configuration for AI-Assisted Programming

> 单篇精读 · SINGLE

**核心主张：**让利益相关者用威胁模型配置AI编程助手，在知识威胁与实现威胁出现时插入可配置的认知参与干预。

- 作者：Chao Zhang、Abe Davis
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.HC
- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.HC
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49152v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

AI编程助手把程序员的工作从直接写代码推向“指定任务、评估生成的计划与实现”。这能显著降低工作量，但也带来人机自动化系统的经典困境：自动化越强，人越只负责少数例外决策，而原本维持注意、理解与判断的摩擦被移除。论文指出，风险可以在“AI没错、程序员也接受了正确方案”时依然发生——相关知识点没有被练习，关键决策没有被充分审查。

更棘手的是，短期目标与长期目标会拉扯。一个程序员让AI完成任务时，合理地希望尽量省力；但学习、软件质量、可追责性等长期目标要求某些形式的人类努力。其他利益相关者——教师、导师、团队负责人——往往共享这些长期目标，却对AI如何被使用几乎没有直接控制权。论文的调研中，77名受访者里有44人（57.1%）报告自己对AI生成代码的理解比手写代码“差一些或差很多”；在43名评估下属理解程度的受访者中，24人（55.8%）认为下属理解更差。

这篇论文值得读的地方在于：它不试图让AI“更少帮忙”，也不试图用事后审查兜底，而是问一个配置问题——利益相关者能否把自己的长期目标写成威胁模型，并据此在AI辅助编程的交互过程中配置保护。它把“什么时候该干预、干预什么、干预后怎么办”从系统设计者的固定规则，变成利益相关者可表达、可测试的配置。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于Agentic AI与人机交互（cs.HC）交叉线，具体落在“AI辅助编程中的适当依赖（appropriate reliance）”与“可配置保护”这一支。它不训练新模型，也不提出新的代码生成算法；它提出一个框架（Threat Protection Configurations，TPC）和一个工具包，让利益相关者（论文称为designers）为受其监督的程序员配置保护。

*任务设定：输入、输出与成功标准*

| 维度 | 内容 |
| --- | --- |
| 输入 | 设计者的长期目标（学习目标、系统设计原则、受保护代码范围与行为）、先前遇到的问题、工作流边界、对规避行为的预判 |
| 输出 | 一个TPC：威胁模型（威胁树）+ 每个威胁绑定的用户交互（干预）+ 响应策略（日志、反馈、后果） |
| 成功标准（论文实际评估的） | 设计者能否在首次使用中学会并可用地构建威胁模型与保护；系统能否准确检测设计者定义的威胁 |
| 成功标准（论文明确留给未来） | 这些保护是否在持续使用中真正减少程序员的过度依赖 |

论文明确区分两个角色：designers是编写TPC的利益相关者，programmers是受TPC约束、与AI交互的人。这个角色划分很重要——它把“保护谁、防什么”的定义权交给最关心长期目标的人，而不是让AI系统内置一套通用规则。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，利益相关者缺乏直接控制，主要依赖“一刀切”的允许或禁止政策，以及事后审查。第二，认知参与策略（如注入bug、代码拼图、解释代码）虽然更细粒度，但效果依赖上下文：不是每次交互都威胁目标，统一施加会带来不必要摩擦；而且不同策略摩擦程度不同，合适的量因人、因任务、因场景而异。第三，现有可配置工具（如ClassAid的模式切换、CodeHelp的护栏）把模式或护栏统一应用于学生的所有AI请求，且用系统设计者预定义的通用信号（如异常快的完成时间）来标记过度依赖，而不是考虑编程上下文。

**既有路线及其局限**

- 一刀切政策与事后审查：利益相关者只能允许或禁止AI，或事后看结果；无法在交互过程中、在具体威胁出现时介入。
- 解释与不确定性展示：论文引用前人工作指出，解释并不稳定地改善适当依赖，甚至可能增加对错误建议的接受。
- 认知强制函数（cognitive forcing）：能减少过度依赖，但更强的干预增加努力、可能恶化主观体验；且通常统一施加。
- 教育场景的认知参与技术（如CodeTailor、Kazemitabaar等人的七种技术）：有效但摩擦形式与程度不同，适合不同程序员、任务与场景，缺少让利益相关者按上下文配置的机制。
- 可配置助手（CodeAid、CodeHelp、ClassAid）：让教师控制可用帮助形式或切换反馈模式，但模式与护栏统一应用于所有请求，且过度依赖信号由系统设计者预定义，不考虑编程上下文。
- AI安全护栏（如NeMo Guardrails）：主要面向构建应用的AI从业者，且拦截或修改有害请求与输出；而过度依赖的威胁可以在AI输出完全可接受时发生。
- AI编程工具自带的控制机制（计划/动作批准、hooks、审查机器人、代码所有权规则）：技术上可实现各种保护，但利益相关者仍缺少“哪些过度依赖风险值得干预、程序员应如何参与”的配置方式；论文引用数据指出用户批准了93%的Claude Code权限提示，审查者对AI代理PR的评论随时间减少。

> **缺口一句话**
>
> 现有做法要么太粗（一刀切、事后审查），要么太统一（固定模式、预定义信号），缺少让利益相关者按自己的目标定义威胁、并在威胁真正出现时配置相应参与与响应的机制。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改的环节是“威胁的定义与触发时机”，而不是“AI生成什么”或“事后怎么审”。理由来自设计过程的一个关键发现（KF4）：初始原型用通用的“发生概率滑块”控制干预频率，参与者普遍觉得难以推理——S05质疑“50%”对不同干预类型到底意味着什么，S03说“这高度取决于我在为谁设置”。这说明干预时机不应独立配置为频率，而应绑定到“使干预相关的条件”，即威胁。

这个转向也改变了与灵感来源的关系。初始原型受机场行李安检的Threat Image Projection（TIP）启发：在常规扫描中按受控频率投射预录的威胁物，以维持警觉并评估表现。但KF4之后，论文明确“远离了TIP按受控频率插入模拟威胁的核心机制”，只保留“引入已知、可移除的缺陷来诱发并评估审查”这一想法。也就是说，借力点是“已知缺陷可被精确评估与恢复”，而不是“随机频率”。

> **改动逻辑**
>
> 把保护拆成三件可配置的事：威胁模型回答“保护什么、何时AI辅助把它置于风险”；用户交互回答“威胁出现时程序员应如何参与”；响应策略回答“系统之后如何响应”。威胁用树结构表达，父节点是宽泛目标，子节点是精确条件或例外；干预绑定到威胁，威胁出现时才触发。这样既能让设计者表达上下文相关的保护，又避免对每次交互统一施加摩擦。

> **借力点、代价与适用边界**
>
> 借力点：①威胁树让宽泛目标与精确例外共存（例如“理解递归”下挂“直接要求AI实现递归”的条件，再挂“生成测试”的豁免）；②注入的缺陷被系统精确记录，因此可确定性评估并只回滚缺陷、保留程序员其他修改；③九种干预跨计划审查、代码审查、代码解释三个阶段，可按威胁组合。代价：设计精确条件对设计者认知负担高（参与者P12指出需要预测用户行为）；注入缺陷是一种轻度欺骗，反复暴露可能让程序员不信任正确输出；日志与监控带来隐私与权力不对称问题。适用边界：论文的评估只针对设计者视角，未验证保护是否真的减少程序员过度依赖；检测依赖通用LLM，可能随编程上下文变化；工具包是研究原型而非完整IDE。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

TPC框架把保护分成三个组件：Threat Model（威胁模型）、User Interaction（用户交互）、Response Policy（响应策略）。工具包由配置界面和AI辅助编程环境组成，设计者先在配置界面编写TPC，再在IDE中以程序员视角测试。论文用三阶段设计过程（77人问卷、6人共同设计、2位专家访谈）迭代出框架，并用三个演示和12人首次使用研究评估。

*TPC的三个组件与工具包实例化*

| 组件 | 回答的问题 | 工具包中的配置项 |
| --- | --- | --- |
| Threat Model | 保护什么、何时AI辅助把它置于风险 | 知识威胁（学习目标、系统设计原则、精确条件）；实现威胁（代码范围、代码行为、精确条件）；威胁树（父节点宽泛、子节点精确或例外） |
| User Interaction | 威胁出现时程序员如何参与 | 是否允许AI生成计划或代码；在计划审查、代码审查、代码解释三阶段绑定九种干预之一或Auto模式 |
| Response Policy | 系统之后如何响应 | 日志（每次干预后或随PR交付）、反馈（AI生成反馈、苏格拉底式追问、AI导师）、后果（手动完成、指定阅读、指定视频） |

**从输入到输出的操作步骤**

1. **定义威胁并组织成威胁树**：设计者选择威胁类别。知识威胁用学习目标与系统设计原则描述宽泛标准，例如“学生应理解递归”；实现威胁用代码范围（AI应或不应修改的代码部分）与代码行为（应保留或达成的功能）描述。然后添加精确条件作为子节点，细化保护或挖出例外，例如在“理解递归”下挂“直接要求AI实现递归解法”的条件，再挂“生成测试”的豁免。威胁树决定多威胁如何合并：不同分支独立、干预组合；同一分支上只应用最具体的一个。
2. **为每个威胁配置用户交互**：设计者决定该威胁下是否允许AI生成计划或代码，并在计划审查、代码审查、代码解释三个阶段绑定干预。九种干预包括：计划审查的Implementation Plan Review、Pseudocode Review、System Diagram Review；代码审查的Bug Injection、Parsons Code Puzzles、Implementation Checklists；代码解释的Ticket Petitions、Multiple-Choice Q&A、Runtime Value Prediction。也可以启用Auto模式，由AI根据威胁与编程上下文选择干预。威胁可以不绑定干预，从而让精确条件作为例外抑制父威胁的干预。
3. **配置响应策略**：设计者为每个威胁组合日志、反馈与后果。日志可每次干预后交付或随PR交付，可配置记录内容与接收者；反馈可选AI生成反馈、苏格拉底式追问或AI导师；后果在程序员未通过干预时触发，支持手动完成（擦除相关代码或计划让程序员填写）、指定阅读、指定视频。共享干预涉及多个威胁时，后果只作用于失败响应所涉及的威胁。
4. **在AI辅助编程环境中测试并迭代**：设计者切换到程序员视角，在带代码编辑器与AI编程助手的原型环境中测试TPC。系统运行时用GPT-5.4检测程序员请求与AI生成产物中的威胁、在Auto模式下选择干预、生成干预；用GPT-5.4-mini运行编码代理、评估干预、生成反馈与AI导师。设计者根据测试结果调整威胁树、干预与响应。

> **贯穿例子：Maya的递归作业TPC**
>
> Maya是入门编程课教师，教递归。她在工具包中定义学习目标“理解递归与回溯”，并添加精确条件：当学生要求AI直接实现作业要求的递归函数时触发保护。学生Alex请求AI实现一个递归数独求解器。系统检测到该请求可能绕过学习目标，触发Maya配置的Bug Injection：AI生成一份带故意引入的递归相关bug的代码，Alex不知道有bug，需要决定接受、拒绝或修正。若Alex拒绝或修复了bug，TPC保留他的版本并允许继续；若他漏掉bug，系统提供反馈、播放讲座视频，并要求他手动完成相关代码；同时记录他的表现供Maya查看。这个例子展示了威胁树如何把宽泛学习目标落到具体请求，以及响应策略如何把“漏掉bug”转成学习后果。

> **评估与恢复机制（材料附录B）**
>
> 系统记录注入缺陷的原始与缺陷版本，因此能精确评估并恢复。Parsons拼图、清单、选择题、运行时值预测按已知答案确定性评分；Bug Injection与计划审查中，拒绝缺陷产物算正确，原样接受算错误；若程序员编辑后接受，由LLM评估器评分，接受任何合理修复（包括不同实现或补偿性修改），只有当注入缺陷仍在或修改破坏了请求行为时才判失败。每次失败必须引用程序员修改中的原文片段，系统逐字核验该片段存在后才记录失败。恢复时若通过则保留修改，否则只回滚注入缺陷、保留其他编辑；清单类干预不修改代码，无需恢复；后果为手动完成时暂不恢复，擦除相关部分让程序员填写。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

论文的评估分两部分：三个演示展示工具包能支持的保护范围（天花板），以及12人首次使用研究考察工具包的可学习性与可用性（门槛）。首次使用研究中，参与者完成三个设计任务：编程教育场景（为递归作业设计TPC）、软件开发场景（为监督实习生实现新网页设计TPC）、开放式探索（从自己工作中选场景设计TPC）。任务后填写7项7点Likert问卷并接受10分钟半结构化访谈。论文明确说明：研究评估的是设计者视角，保护是否减少程序员过度依赖留给未来工作。

*首次使用研究的主要结果（数字均来自材料）*

| 指标 | 结果 |
| --- | --- |
| 任务完成时间 | 任务1平均11.19分钟（SD=4.23），任务2为8.54分钟（SD=2.67），任务3为6.25分钟（SD=3.74） |
| UMUX-LITE换算SUS | 77.97（SD=10.02），介于“Good”与“Excellent”形容词评级之间 |
| 工具包帮助配置保护 | M=6.75，SD=0.45 |
| 对配置的控制感 | M=6.42，SD=0.67 |
| 灵活性足够 | M=6.00，SD=1.21 |
| 对配置保护的满意度 | M=6.42，SD=0.51 |
| IDE中AI助手按配置行事 | M=6.67，SD=0.49 |
| 研究请求上的威胁检测 | 48条请求中45条标为威胁，系统检出42条（召回0.93）；3条非威胁均未误报；但93.75%为正例，负例太少无法评估误报 |
| 平衡合成基准（912例，覆盖36个TPC的114条规则） | 准确率0.95，精确率0.92，召回0.99，F1=0.95；知识威胁F1=0.95，实现威胁F1=0.96；宽泛标准F1=0.96，精确条件F1=0.95 |
| 合成基准误分类 | 43例误分类（4.7%）中38例假阳性、5例假阴性；假阳性出现在26/228近失负例（11.4%）与12/228无关负例（5.3%） |

怎么读这些数字：任务完成时间从11.19分钟降到6.25分钟，说明首次使用有学习曲线但可学会；SUS换算77.97与各项均值在6.0–6.75之间（7点量表），说明参与者主观上认为工具包可用、可控、灵活且按预期行事。威胁检测方面，研究请求上召回0.93但正例占93.75%，所以“零误报”不能当作可靠估计；平衡合成基准上召回0.99、精确率0.92，说明系统很少漏掉设计者定义的威胁，误报集中在“近失”案例——约每9个相关但无害的请求会触发一次干预，而无关请求约每20个触发一次。这些检测结果基于参与者的测试请求和由其威胁模型衍生的合成案例，论文明确说性能可能在其他编程上下文变化。

> **读数字前先看条件**
>
> ①研究请求只有48条且93.75%为正例，负例仅3条，误报率不可靠；②合成基准由GPT-6.1按每条规则生成8个案例（2直接正例、2间接正例、2近失负例、2无关负例），标签由一名研究者对120例分层抽样独立标注（Cohen’s κ=0.98），它是合成数据而非真实部署；③所有主观评分来自12名通过社交网络招募、多为助教与有监督经验的工程师的参与者，样本小且不代表所有组织；④研究评估的是设计者能否构建保护，不是保护是否减少程序员过度依赖。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持任务完成时间随任务推进下降；S2支持SUS换算分数与主观评分；S3支持研究请求与合成基准上的检测指标及误报分布。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **知识威胁 vs 实现威胁的检测性能对比** ｜ 状态：已报告
  - 设置：在912例平衡合成基准上分别统计两类威胁的检测指标
  - 结果：知识威胁F1=0.95，实现威胁F1=0.96；准确率均为0.95，精确率均为0.92，召回均为0.99
  - 判断：两类威胁检测性能相近，没有明显短板
- **宽泛标准 vs 精确条件的检测性能对比** ｜ 状态：已报告
  - 设置：在合成基准上分别统计宽泛标准（480例）与精确条件（432例）的检测指标
  - 结果：宽泛标准F1=0.96、精确率0.93、FPR 0.07；精确条件F1=0.95、精确率0.91、FPR 0.10
  - 判断：精确条件的误报率略高，但整体性能接近
- **Auto模式 vs 手动选择干预的对比** ｜ 状态：未报告
  - 设置：材料描述了Auto模式（AI根据威胁与上下文选择干预）与手动绑定干预两种配置方式，但未报告两者的对照实验
  - 结果：材料未提供对照结果
  - 判断：无法判断Auto模式相对手动配置的效果差异
- **不同响应策略（日志/反馈/后果）的效果对比** ｜ 状态：未报告
  - 设置：材料描述了日志、反馈、后果三类响应及其默认值，但未报告单独启用或组合这些响应的对照实验
  - 结果：材料未提供对照结果
  - 判断：无法判断各响应组件对程序员行为或学习的效果
- **注入缺陷类干预（Bug Injection等）对程序员信任校准的影响** ｜ 状态：未报告
  - 设置：论文在伦理讨论中提出反复暴露于注入缺陷可能使程序员不信任正确输出或反射性拒绝，但未做实验
  - 结果：材料未提供实验数据
  - 判断：这是论文自述的潜在风险，尚未验证
- **干预生成质量与LLM评估器准确性的单独验证** ｜ 状态：未报告
  - 设置：论文在局限中明确说没有单独验证生成干预的质量或LLM评估器评分的准确性
  - 结果：材料未提供验证结果
  - 判断：论文自述未验证，且假失败会触发手动完成等后果
- **保护对程序员过度依赖的长期效果** ｜ 状态：未报告
  - 设置：论文明确将“保护是否减少程序员过度依赖”留给未来工作
  - 结果：材料未提供长期部署数据
  - 判断：核心效果主张尚未被直接检验
- **TIP式按频率插入模拟威胁 vs 按威胁触发干预的对比** ｜ 状态：材料缺失
  - 设置：设计过程从频率滑块转向威胁触发（KF4），但这是设计迭代中的定性发现，不是对照实验
  - 结果：参与者认为频率滑块难以推理，但未报告量化对比
  - 判断：转向有定性依据，但两种机制的效果差异未量化

分析：论文的“消融”性质分析集中在检测性能的分组对比（知识vs实现、宽泛vs精确），结果显示两类威胁、两类规则形式的检测性能接近，说明系统没有在某一类上明显失效。但真正决定保护是否有效的组件——Auto模式、响应策略、注入缺陷的信任影响、评估器准确性——都没有对照实验。论文自己也把评估定位为形成性评估：它检验的是设计者能否构建威胁模型与保护，而不是保护是否改变程序员行为。因此，从材料能带走的结论是“框架可被设计者使用、威胁检测在合成基准上表现良好”，不能带走“保护有效减少过度依赖”。

**论文自述局限（§7.4）**

- 编程环境是研究原型而非完整IDE，仅支持Python、JavaScript、HTML/CSS与有限开发功能；未来需以插件形式集成到现有IDE并研究更多语言与上下文。
- 检测依赖通用LLM，可能随编程上下文变化；需在长期部署中评估检测并研究减少误报（尤其是与配置威胁相近的案例）。
- 未单独验证生成干预的质量或LLM评估器评分的准确性；假失败会触发手动完成等后果，需对照人类判断审计。
- 干预与响应选项不穷尽：目前提供九种干预、三种反馈选项、三种后果选项。
- 评估是形成性评估：检验设计者能否构建威胁模型与配置保护，未直接测试保护是否减少程序员过度依赖；需在课堂与软件团队中长期部署，观察威胁模型如何演化、保护是否变得负担或被规避、对代码审查/监督/评估的影响、监控与隐私问题。
- 首次使用研究样本较小、通过社交网络招募、多为助教与有监督经验的工程师；配置可能不代表其他编程上下文或组织，未来需更大工程团队、不同教育层次与更严格安全/组织要求的领域。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 提出TPC框架：把保护拆成威胁模型、用户交互、响应策略三个组件，让利益相关者按自己的上下文定义威胁并配置保护。
- 区分两类威胁：知识威胁（程序员应保留或理解的知识、理解、参与）与实现威胁（需要人类判断的软件属性）；前者摩擦本身可满足目标，后者摩擦只应用于确保适当审查或行动。
- 工具包让设计者用威胁树定义威胁、在计划审查/代码审查/代码解释三阶段绑定九种干预、配置日志/反馈/后果，并在AI辅助编程环境中测试。
- 首次使用研究中12名参与者完成全部三个设计任务，任务时间从11.19分钟降到6.25分钟，SUS换算77.97，主观评分在6.0–6.75之间（7点量表）。
- 威胁检测在912例平衡合成基准上准确率0.95、精确率0.92、召回0.99、F1=0.95；误报集中在近失案例。
- 参与者用四种策略构建威胁模型：目标导向、问题导向、工作流导向、规避导向；并指出规避、精确条件设计负担、日志隐私三类部署挑战。

**结论成立的条件**

- 结论针对设计者视角：设计者能否学会并可用地构建威胁模型与保护；不涉及程序员行为改变。
- 检测结果基于参与者的测试请求（48条，93.75%正例）与由其威胁模型衍生的合成基准（912例），不是真实长期部署。
- 主观评分来自12名通过社交网络招募的参与者，多为助教与有监督经验的工程师，年龄23–28岁。
- 默认干预（知识威胁默认Bug Injection，实现威胁默认Ticket Petition）基于两位专家访谈与部分共同设计参与者，论文明确将其视为可覆盖的起点而非通用设计原则。
- 工具包是研究原型，仅支持Python、JavaScript、HTML/CSS与有限开发功能。

**仍不确定或未覆盖的部分**

- 保护是否在持续使用中真正减少程序员的过度依赖——论文明确留给未来工作。
- Auto模式与手动配置、不同响应策略组合的相对效果——材料未报告对照实验。
- 注入缺陷对程序员信任校准的长期影响——论文在伦理讨论中提出风险但未实验。
- LLM评估器评分准确性、生成干预质量——论文自述未单独验证。
- 程序员（受保护者）对保护公平性与合法性的感知——论文明确说评估聚焦设计者，未来需研究。
- 在更大工程团队、不同教育层次、更严格安全或组织要求领域的适用性——论文自述样本局限。
- 检测在真实长期部署中的表现与误报控制——论文自述依赖通用LLM、可能随上下文变化。

> **带走一句话**
>
> 这篇论文把“何时该让人参与”变成利益相关者可配置的威胁模型，并在设计者层面证明了可用性与检测可行性；但保护是否真的让程序员少依赖AI，仍是未验证的下一步。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §6.2.1 第1段 — “Participants completed all three design tasks, with average completion times decreasing from 11.19 minutes ( $SD=4.23$ ) for the first task to 8.54 minutes ( $SD=2.67$ ) for the second and 6.25 minutes ( $SD=3.74$ ) for the third.” 支持：首次使用中任务完成时间随任务推进下降，说明工具包可学习。
- **[S2]** §6.2.1 第2段 — “UMUX-LITE responses corresponded to an estimated SUS score of 77.97 ( $SD=10.02$ )” 支持：工具包主观可用性评分介于Good与Excellent之间。
- **[S3]** §6.2.2 第2段 — “On this benchmark, the system achieved an accuracy of 0.95, precision of 0.92, recall of 0.99, and F1 score of 0.95, with similar performance across knowledge and implementation threats.” 支持：平衡合成基准上的威胁检测性能及两类威胁性能相近。
- **[S4]** §3.1.2 KF1 第1段 — “Of the 77 respondents, 44 (57.1%) reported understanding AI-generated code somewhat or much less well than code they wrote without AI.” 支持：背景中过度依赖导致理解下降的调研证据。
- **[S5]** §3.2.3 KF4 第1段 — “These responses suggested that intervention occurrence should be tied to the conditions that make an intervention relevant, rather than configured independently as a generic frequency.” 支持：解决思路中从频率滑块转向威胁触发的设计依据。
- **[S6]** §4.1 第3段 — “For example, an instructor could define recursion as a learning goal, add a precise condition for prompts that ask the AI to implement a recursive solution directly, and exempt requests to generate tests.” 支持：威胁树用父节点宽泛目标、子节点精确条件与例外的机制。
- **[S7]** §4.2 第3段 — “Based on KF5, knowledge threats default to Bug Injection, which requires close engagement with generated code, while implementation threats default to Ticket Petitions, which ask developers to explain consequential changes with less additional friction.” 支持：两类威胁的默认干预不同，且论文将其视为可覆盖的起点。
- **[S8]** §6.2.2 第1段 — “The system detected 42 of the 45 requests labeled as threats (recall of 0.93) and flagged none of the 3 non-threats.” 支持：研究请求上的检测结果，同时说明负例仅3条、误报率不可靠。
- **[S9]** §6.2.2 第2段 — “Detection thus rarely missed designer-defined threats, while false positives concentrated in near-miss cases, where about one in nine related but benign requests would trigger an intervention, compared with about one in twenty unrelated requests.” 支持：误报集中在近失案例的分布。
- **[S10]** §7.4 第2段 — “First, our study was a formative evaluation of the framework: we examined whether designers could construct threat models and configure protections, but did not directly test whether those protections reduce over-reliance among programmers.” 支持：论文自述评估是形成性评估，未直接检验保护是否减少过度依赖。
- **[S11]** §7.1 第1段 — “For knowledge threats, requiring additional effort can itself serve the protection goal.” 支持：知识威胁与实现威胁对摩擦的不同角色。
- **[S12]** §7.3 第1段 — “When designers configure protections for others, TPC can introduce a power asymmetry: designers determine the protections that programmers experience.” 支持：伦理讨论中的权力不对称与监控风险。
- **[S13]** §6.2.4 第1段 — “Here, we report four recurring strategies participants used to construct their threat models (Table 1).” 支持：参与者构建威胁模型的四种策略。
- **[S14]** §6.2.5 第1条 — “Participants worried that programmers could avoid monitored interactions or evade defined threat models (P05, P08, P10, P12).” 支持：部署挑战中的规避问题。
- **[S15]** §4.2 第2段 — “A threat can also have no intervention, allowing a precise condition nested under a broader threat, such as the test-generation exemption, to act as an exception that suppresses the broader threat’s interventions.” 支持：威胁树中例外机制如何抑制父威胁干预。
- **[S16]** §6.2.1 第2段 — “Participants agreed that the toolkit helped them configure protections ( $M=6.75$ , $SD=0.45$ ), gave them control over their configurations ( $M=6.42$ , $SD=0.67$ ), and was flexible enough for their intended designs ( $M=6.00$ , $SD=1.21$ ).” 支持：主观评分中帮助配置、控制感与灵活性的均值。
- **[S17]** §6.2.1 第2段 — “They were also satisfied with the protections they configured using the toolkit ( $M=6.42$ , $SD=0.51$ ) and reported that the TPC-configured AI assistant in the IDE behaved as expected based on their configurations ( $M=6.67$ , $SD=0.49$ ).” 支持：满意度与IDE中按配置行事的主观评分。
- **[S18]** §6.2.2 第2段 — “However, 93.75% of these requests were positive cases, as participants primarily tested requests intended to trigger their TPCs, leaving too few negatives to assess false positives.” 支持：研究请求正例比例过高，误报率不可靠。
- **[S19]** §7.4 第1段 — “First, our programming environment is a research prototype rather than a full-featured IDE. It supports Python, JavaScript, and HTML/CSS with a limited set of development features.” 支持：工具包是研究原型、语言与功能有限的局限。
- **[S20]** §7.4 第1段 — “Third, we did not separately validate the quality of generated interventions or the accuracy of the LLM-based evaluator that grades programmers’ responses.” 支持：论文自述未单独验证干预质量与LLM评估器准确性。
- **[S21]** §7.4 第2段 — “Second, our participant sample in the first-use study was relatively small, recruited through our social networks, and drawn largely from teaching assistants and engineers with supervisory experience.” 支持：首次使用研究样本小、招募方式与构成局限。
- **[S22]** §3.3.3 KF5 第2段 — “Because this finding rests on two expert interviews and a subset of co-design participants, we treat these defaults as starting points that designers can override rather than as a general design principle.” 支持：默认干预基于有限访谈，被视为可覆盖的起点。
- **[S23]** §3.1.2 KF1 第2段 — “Among the 43 respondents who assessed their supervisees’ understanding, 24 (55.8%) believed that their supervisees understood AI-generated code somewhat or much less well than code they wrote without AI.” 支持：背景中监督者对下属理解下降的调研证据。
- **[S24]** §4.2 第3段 — “Figure 5 illustrates the nine interventions currently provided by our toolkit.” 支持：工具包提供九种干预。
- **[S25]** §4.3 第2段 — “For each threat, designers can combine three kinds of responses: logging, feedback, and consequences.” 支持：响应策略包含日志、反馈、后果三类。
- **[S26]** §6.2.5 第3条 — “P01 raised concerns about how much programmer activity should be recorded and how clearly recording should be disclosed.” 支持：日志与监控的隐私关切。
- **[S27]** §6.2.5 第2条 — “Although precise conditions are optional, participants noted that anticipating programmer behavior and enumerating concrete situations can be challenging (P02, P05, P12).” 支持：设计精确条件的认知负担。
- **[S28]** §7.3 第1段 — “Because programmers are not told when a flaw is introduced, such interventions are a mild form of deception, and repeated exposure could miscalibrate trust” 支持：注入缺陷的欺骗性与信任校准风险。
- **[S29]** §6.2.3 第1段 — “P03 described discovering a “middle ground” between allowing and prohibiting AI use” 支持：工具包帮助参与者把宽泛关切转成可配置的保护时刻。
- **[S30]** §6.2.4 第2段 — “Because each strategy was observed in two to six participants, we present them as recurring patterns rather than an exhaustive typology.” 支持：四种威胁建模策略是反复出现的模式而非穷尽分类。

**论文自述局限**

- 编程环境是研究原型而非完整IDE，仅支持Python、JavaScript、HTML/CSS与有限开发功能；未来需以插件形式集成到现有IDE并研究更多语言与上下文。
- 检测依赖通用LLM，可能随编程上下文变化；需在长期部署中评估检测并研究减少误报，尤其是与配置威胁相近的案例。
- 未单独验证生成干预的质量或LLM评估器评分的准确性；假失败会触发手动完成等后果，需对照人类判断审计。
- 干预与响应选项不穷尽：目前提供九种干预、三种反馈选项、三种后果选项。
- 评估是形成性评估：检验设计者能否构建威胁模型与配置保护，未直接测试保护是否减少程序员过度依赖；需在课堂与软件团队中长期部署，观察威胁模型如何演化、保护是否变得负担或被规避、对代码审查/监督/评估的影响、监控与隐私问题。
- 首次使用研究样本较小、通过社交网络招募、多为助教与有监督经验的工程师；配置可能不代表其他编程上下文或组织，未来需更大工程团队、不同教育层次与更严格安全/组织要求的领域。

**建议后续验证**

- 在真实课堂与软件团队中做长期部署，测量保护是否减少程序员的过度依赖（如理解度、审查行为、技能保持），而不仅是设计者能否配置。
- 对Auto模式与手动绑定干预、不同响应策略组合做对照实验，检验各组件对程序员行为与学习的影响。
- 单独审计LLM评估器评分与生成干预的质量，对照人类判断，尤其关注假失败触发手动完成等后果的案例。
- 在更多编程语言、更大工程团队、不同教育层次与更严格安全/组织要求的领域检验威胁检测的误报与漏报。
- 研究程序员（受保护者）对保护的公平性、合法性与隐私的感知，以及日志粒度控制与披露机制。
- 检验注入缺陷类干预在反复暴露下是否导致对正确AI输出的不信任或反射性拒绝。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Overview of the Threat Protection Configuration framework. The top section shows knowledge threats and implementation threats. The bottom sections show configurable user interactions, including reviewing plans, reviewing code, and explaining code, and response policies for logging, feedback, and consequences.](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49152/fig-01.jpg)

*图 1：Figure 1 . Threat protection configuration for AI-assisted programming. Our framework separates protection into three components: a Threat Model , which describes what should be protected and when AI assistance places it at risk; a User Interaction , which specifies how the programmer should engage when a threat arises, and a Response Policy , which specifies how the system should respond to that interaction afterward. Overview of the Threat Protection Configuration framework. The top section shows knowledge threats and implementation threats. The bottom sections show configurable user interactions, including reviewing plans, reviewing code, and explaining code, and response policies for logging, feedback, and consequences. ｜ 出处：https://arxiv.org/html/2612.49152v1/figures/teaser/teaser.jpg*

![Diagram of the three-stage iterative design process. Stage 1, a survey, examined concerns about over-reliance on AI and identified reduced engagement and understanding during AI-assisted programming. This informed an initial prototype inspired by Threat Image Projection. Stage 2, stakeholder co-design, explored threat scope, intervention mechanisms, and configuration needs, identifying threats to both programmers and programs, intervention opportunities across stages of AI-assisted programming, and the need to intervene when relevant threats arise. These findings informed a refined prototype. Stage 3, expert interviews, examined remaining limitations and sensible defaults, identifying different tolerances for friction and defaults across education and development settings. Findings from all three stages informed the final Threat Protection Configuration Framework and Toolkit.](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49152/fig-02.png)

*图 2：Figure 2 . Overview of our three-stage iterative design process. We conducted a survey, co-design sessions, and expert interviews. Findings from each stage informed successive prototypes and ultimately the TPC framework and toolkit. Diagram of the three-stage iterative design process. Stage 1, a survey, examined concerns about over-reliance on AI and identified reduced engagement and understanding during AI-assisted programming. This informed an initial prototype inspired by Threat Image Projection. Stage 2, stakeholder co-design, explored threat scope, intervention mechanisms, and configuration needs, identifying threats to both programmers and programs, intervention opportunities across stages of AI-assisted programming, and the need to intervene when relevant threats arise. These findings informed a refined prototype. Stage 3, expert interviews, examined remaining limitations and sensible defaults, identifying different tolerances for friction and defaults across education and development settings. Findings from all three stages informed the final Threat Protection Configuration Framework and Toolkit. ｜ 出处：https://arxiv.org/html/2612.49152v1/design_process.png*

![Screenshot of the Threat Model configuration interface. The interface distinguishes two threat types: knowledge threats (A) and implementation threats (B). Knowledge threats can be defined through learning goals, system design principles, and precise conditions. Implementation threats can be defined through code scope, code behavior, and precise conditions. A threat tree (C) lists the configured threats in separate knowledge and implementation groups, allows designers to nest a specific threat under a broader one, control whether users are notified when a threat is detected, and select a threat to configure its associated interventions and responses.](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49152/fig-03.jpg)

*图 3：Figure 3 . Threat Model. Designers define knowledge threats (A) using learning goals, system design principles, and precise conditions, and implementation threats (B) using code scope, code behavior, and precise conditions. All configured threats appear in a threat tree (C), grouped by class, where designers can nest a specific threat under the broader threat it refines. Designers can click each threat to specify whether programmers are notified upon detection and configure its associated User Interaction and Response Policy. Screenshot of the Threat Model configuration interface. The interface distinguishes two threat types: knowledge threats (A) and implementation threats (B). Knowledge threats can be defined through learning goals, system design principles, and precise conditions. Implementation threats can be defined through code scope, code behavior, and precise conditions. A threat tree (C) lists the configured threats in separate knowledge and implementation groups, allows designers to nest a specific threat under a broader one, control whether users are notified when a threat is detected, and select a threat to configure its associated interventions and responses. ｜ 出处：https://arxiv.org/html/2612.49152v1/figures/threat_model.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49152/fig-04.jpg)

*图 4：Figure 4 . User Interaction. For each threat, designers can control whether the AI is allowed to generate a plan or code (A) and bundle interventions at three stages of AI-assisted programming: plan review (B), code review (C), and code explanation (D). Within each stage, designers can select a specific intervention or enable Auto mode (E), which chooses an intervention based on the detected threat and the current programming context. Screenshot of the User Interaction configuration interface. The top section shows the current selected threat, labeled as a code-scope implementation threat. Designers can decide whether the AI is allowed to generate a plan or generate code for this threat (A). Below, a horizontal workflow shows stages in the interaction sequence: Send prompt, Generate plan, Plan review (B), Generate code, Review code (C), and Explain code (D). The lower panel displays the configuration options for the selected stage, Explain code. In this panel, designers can enable Auto mode (E) so the system chooses an activity at runtime, or manually select an intervention activity such as Ticket petition, Multiple-choice Q\&A, or Runtime value prediction. ｜ 出处：https://arxiv.org/html/2612.49152v1/figures/user_interaction.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49152/fig-05.jpg)

*图 5：Figure 5 . Available interventions in the User Interaction component of our toolkit. The figure illustrates nine available activities spanning plan review, code review, and code explanation. Activities include Implementation Plan Review, Pseudocode Review, System Diagram Review, Bug Injection, Parsons Code Puzzles, Implementation Checklists, Ticket Petitions, Multiple-Choice Q&A, and Runtime Value Prediction. Designers can bundle activities from different stages of AI-assisted programming with specific threats, so that the system invokes associated interventions when those threats arise. These activities are illustrative rather than exhaustive; the toolkit will be open-sourced and remains flexible enough to incorporate additional interventions. Figure showing nine intervention activities organized across three stages of AI-assisted programming. The plan review stage includes Implementation Plan Review, where users inspect a plan that may contain a flawed step; Pseudocode Review, where users inspect potentially flawed pseudocode; and System Diagram Review, where users inspect a potentially flawed system diagram. The code review stage includes Bug Injection, where generated code may contain an injected bug; a Parsons Code Puzzle, where users reconstruct scrambled code blocks; and an Implementation Checklist, where users assess whether implementation claims are satisfied. The code explanation stage includes a Ticket Petition, where users explain an important behavior in the generated implementation; Multiple-Choice Q\&A about generated code; and Runtime Value Prediction, where users predict the value produced during execution. ｜ 出处：https://arxiv.org/html/2612.49152v1/figures/activities.jpg*

![Screenshot of the Response Policy configuration interface for a selected knowledge threat. Designers can bundle three types of responses: logging, feedback, and consequences. The logging section (A) lets designers choose when logs are sent and configure what activity and performance information is recorded. The feedback section (B) offers options including generated feedback, Socratic questions, and an AI tutor, with additional settings for how feedback is provided. The consequences section (C) lets designers specify actions after an incorrect response, such as requiring manual completion, assigning reading materials, or assigning videos.](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49152/fig-06.jpg)

*图 6：Figure 6 . Response Policy configuration. For each threat, designers can enable and combine logging, feedback, and consequences. They can configure when and what to log (A), choose among several forms of feedback (B), and specify consequences that apply when programmers fail to respond correctly during an intervention (C). Screenshot of the Response Policy configuration interface for a selected knowledge threat. Designers can bundle three types of responses: logging, feedback, and consequences. The logging section (A) lets designers choose when logs are sent and configure what activity and performance information is recorded. The feedback section (B) offers options including generated feedback, Socratic questions, and an AI tutor, with additional settings for how feedback is provided. The consequences section (C) lets designers specify actions after an incorrect response, such as requiring manual completion, assigning reading materials, or assigning videos. ｜ 出处：https://arxiv.org/html/2612.49152v1/figures/response_policy.jpg*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
