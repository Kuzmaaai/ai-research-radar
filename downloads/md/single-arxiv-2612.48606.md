# MEMI: Reverse-Engineering What Robots Should Remember

> 单篇精读 · SINGLE

**核心主张：**把机器人记忆当作逆问题：从示范动作反推该记什么，并用策略错误迭代修正记忆标注与策略提示。

- 作者：Sooyoung Ryu、Yinpei Dai、Yilun Du、Chelsea Finn、Yuejiang Liu
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.RO
- 方向：VLA / LLM 基础
- 任务：VLA · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48606v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

长时程机器人操作经常要求机器人记住当前观测里看不到的信息：哪些子任务已经完成、物体在被遮挡前最后出现在哪里、一个移动的方块已经穿过目标多少次。论文开篇把这类需求作为现实问题提出，并指出近期记忆基准（RoboMME、MIKASA-Robo 等）正是为了隔离这种“当前观测不够用”的挑战。

现有做法通常给策略提供过去观测、学习记忆库，或者维护显式的文本摘要、视觉关键帧、结构化记录。显式记忆的好处是可以直接监督“该记什么”，但论文强调一个关键事实：与示范中的动作不同，支撑每个动作的记忆本身不可直接观测。因此任何预先写好的记忆标注都只是关于“策略需要记住什么”的一个假设，而且这些标注在策略训练过程中保持固定。

这篇论文值得读的地方在于它把“记忆标注是否合适”从人工预设变成了可优化的对象：如果策略在某个示范步骤上预测错了动作，这个错误可能说明记忆里缺了信息、记了在线拿不到的信息，或者记了用不上的字段。MEMI 利用这种错误信号反过来修改记忆标注和策略提示，从而让机器人记忆在初始监督之外自我改进。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

论文属于 VLA（视觉-语言-动作）与机器人记忆建模这条线，具体任务是从专家示范中学习一个带显式记忆的策略，用于依赖历史信息的桌面操作。它不训练新的网络权重，而是在固定的多模态推理模型上优化两段文本提示：一段给“标注器”决定记什么，一段给“策略”决定怎么更新记忆和预测动作。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入（训练） | 专家示范数据集 $\mathcal{E}$，每条包含任务指令 $q$ 与观测–动作对 $\{(o_{t},a_{t})\}_{t=1}^{T}$；动作可以是语言子目标（Plan）或末端执行器路点（Act）。 |
| 输入（执行） | 任务指令 $q$、当前观测 $o_{t}$、策略自己维护的上一时刻记忆 $m_{t-1}$。 |
| 输出 | 更新后的记忆 $m_{t}$、预测动作 $\hat{a}_{t}$，以及策略报告本步用到的记忆字段集合 $U_{t}$。 |
| 记忆形式 | 字段–值对（field–value pairs），可存文本（如 passage_count = 2）或视觉关键帧索引（如 keyframes = [0, 16, 32]）。 |
| 成功标准 | 在 RoboMME、MIKASA-Robo 和两个真实机器人任务上，按任务定义的成功条件统计成功率；真实任务中 TrackCube 要求举起藏有方块的杯子，DrawPattern 要求按顺序复现六节点序列。 |

任务的核心难点在于记忆标注是隐变量：同一段示范动作可以由多种记忆解释，但并非每种记忆都有用。论文因此把任务定义为带三个约束的逆问题：记忆要足以复现示范动作（充分性）、要能在执行时从当前观测和上一记忆重建（可预测性）、要排除与下游动作无关的信息（必要性）。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有路线大致分为几类：直接把过去观测塞进上下文、学习记忆库的编码与检索、用人工或模型生成的显式摘要/关键帧/结构化记录做监督、维护显式世界状态、用示范动作指导保留哪些关键帧。论文的批评集中在显式监督这一类：标注一旦写好就固定，而支撑动作的记忆不可观测，所以固定标注可能漏掉策略真正需要的信息，也可能写入执行时拿不到的未来信息，或者保留从不使用的字段。

**前作/既有路线及其局限**

- 直接访问过去观测（FullHist 类）：把整段历史放进多模态模型上下文，零样本使用，没有显式记忆或提示优化；论文实验中 FullHist 在多个设置下低于从示范初始化的显式记忆（Init）。
- 学习记忆库（编码/检索特征）：记忆内容隐式，难以直接监督“该记什么”，论文未将其作为主要对比对象。
- 显式记忆标注（文本摘要、视觉关键帧、结构化记录）：标注在策略训练中固定，是论文指出的主要瓶颈；Init 基线即代表这类做法。
- 用示范动作指导保留信息（如关键帧发现、快速权重记忆）：仍是在预设的记忆形式上选择，论文认为没有联合修正“字段是什么”和“字段记录什么”。
- 提示优化与自改进智能体：已有工作用任务分数或文本批评优化提示，但论文指出尚未用于联合优化记忆标注与使用记忆的策略。

> **缺口一句话**
>
> 现有显式记忆把“该记什么”当作固定标注，而记忆本身不可观测；论文的缺口是：如何利用策略的预测错误反过来修正记忆标注，并让策略与标注同步改进。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改“记忆标注”这个环节而不是只改策略？论文的推演是：如果记忆标注固定，策略再优化也只能在给定的记忆内容上做文章；但标注本身可能缺字段、记错内容或写入在线不可得的信息。策略在示范步骤上的动作错误、记忆更新不匹配、以及报告未使用的字段，恰好提供了关于标注缺陷的线索。因此把标注器也纳入优化，让错误信号同时修改“记什么”和“怎么用”。

> **改动逻辑**
>
> 把记忆标注从固定监督变成隐变量：标注器看完整示范（含未来）反推每步该记什么，策略在执行时只能看当前观测和上一记忆。两者用文本反馈联合优化，形成“策略错误 → 标注批评 → 修改标注提示与策略提示 → 下一轮”的闭环。

> **借力点、代价与适用边界**
>
> 借力点：复用现成的多模态推理模型和文本梯度式提示优化（受 TextGrad 启发），不需要更新模型权重，也不需要人工写记忆标注；整个循环离线跑在录制的示范上，不与环境交互。代价：策略每一步都要调用推理模型，推理成本高；优化依赖专家示范来识别动作错误；论文自述尚未验证学到的记忆更新能否泛化到更长任务。适用边界：任务需要有可用的专家示范，且记忆可以用字段–值对（文本或关键帧引用）表达；对于没有示范或记忆形式无法结构化表达的任务，材料未提供证据。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

MEMI 把机器人记忆建模为逆问题：给定完整示范的观测和动作，标注器在事后推断每一步机器人需要记住什么；策略则在执行时从当前观测和上一记忆更新记忆并预测动作。记忆表示为字段–值对，既能存文本计数，也能存视觉关键帧索引。整个方法在固定的多模态推理模型上优化两段提示，不更新权重。

*方法输入与输出*

| 角色 | 输入 | 输出 |
| --- | --- | --- |
| 标注器 $\alpha_{\phi}$ | 任务指令 $q$、完整观测序列 $o_{1:T}$、完整动作序列 $a_{1:T}$、策略 $\pi_{\theta}$（见式 2） | 每步记忆标注 $\tilde{m}_{1:T}$ |
| 策略 $\pi_{\theta}$ | 任务指令 $q$、当前观测 $o_{t}$、上一时刻标注记忆 $\tilde{m}_{t-1}$（训练时教师强制；部署时用自身记忆 $m_{t-1}$） | 更新后记忆 $m_{t}$、预测动作 $\hat{a}_{t}$、本步使用的字段集合 $U_{t}$ |
| 优化器 | 提示历史、先前反馈、本轮批评 $d\phi$ 与 $d\theta$ | 修订后的提示 $\phi^{(k+1)}$、$\theta^{(k+1)}$ |

**MEMI 的一轮迭代**

1. **初始化**：用每个任务的五条专家示范，由初始化模型写出初始标注器提示 $\phi^{(0)}$ 和策略提示 $\theta^{(0)}$。
2. **前向：标注与评估**：独立采样一个小批量示范，标注器为每条示范生成每步记忆标注 $\tilde{m}_{1:T}$；策略在教师强制下逐步接收 $q$、$o_{t}$、$\tilde{m}_{t-1}$，预测动作 $\hat{a}_{t}$、更新记忆 $m_{t}$ 并报告使用字段 $U_{t}$。按式 (3)–(5) 计算充分性、可预测性、必要性三项失败。
3. **反向：把错误变成文本批评**：对每个动作错误或记忆不匹配，诊断应归咎于记忆标注、策略提示还是两者，并指出能防止该错误的事实或指令；把使用率不超过 5% 的字段标记为未充分使用。跨示范合并成针对两段提示的批评 $d\phi$ 和 $d\theta$。
4. **修订提示**：优化器结合提示历史和先前反馈，用 $d\phi$、$d\theta$ 修订两段提示。新标注器提示改变下一轮的记忆标注，新策略提示改变策略维护和使用记忆的方式。
5. **部署**：经过 $K$ 轮后返回 $\phi^{(K)}$ 和 $\theta^{(K)}$。标注器只在训练时使用；部署时策略从 $m_{0}$ 开始，用自身记忆 $m_{t-1}$ 替代 $\tilde{m}_{t-1}$，随新观测更新记忆。

**公式**

```text
$\left(m_{t},\hat{a}_{t}\right)=\pi_{\theta}\!\left(q,o_{t},\tilde{m}_{t-1}\right)$
```

**白话：**白话解释：策略 $\pi_{\theta}$ 在提示 $\theta$ 引导下，输入任务指令 $q$、当前观测 $o_{t}$ 和上一时刻的记忆标注 $\tilde{m}_{t-1}$，输出更新后的记忆 $m_{t}$ 和预测动作 $\hat{a}_{t}$。训练时 $\tilde{m}_{t-1}$ 来自标注器（教师强制），部署时换成策略自己产生的 $m_{t-1}$。

**公式**

```text
$\tilde{m}_{1:T}=\alpha_{\phi}\!\left(q,o_{1:T},a_{1:T};\pi_{\theta}\right)$
```

**白话：**白话解释：标注器 $\alpha_{\phi}$ 在提示 $\phi$ 引导下，看完整示范的指令、全部观测和全部动作，事后推断每一步的记忆标注 $\tilde{m}_{1:T}$。它能看到未来，所以需要下面的可预测性约束防止它把未来信息写进记忆。

**公式**

```text
$\min_{\phi,\theta}\;\mathcal{L}_{\mathrm{suf}}(\phi,\theta)+\mathcal{L}_{\mathrm{pred}}(\phi,\theta)+\mathcal{L}_{\mathrm{nec}}(\phi,\theta)$
```

**白话：**白话解释：联合优化两段提示。$\mathcal{L}_{\mathrm{suf}}$ 是预测动作与示范动作的差异（充分性：记忆要够用）；$\mathcal{L}_{\mathrm{pred}}$ 是策略重建的记忆 $m_{t}$ 与标注 $\tilde{m}_{t}$ 的差异（可预测性：记忆要能在线重建）；$\mathcal{L}_{\mathrm{nec}}$ 是从未报告使用的字段数（必要性：记忆要精简）。三项都不可对文本提示求导，所以用文本批评代替梯度。

> **贯穿例子：StopCube 任务中的一次记忆修正**
>
> 任务要求机器人在移动方块第 $n$ 次穿过目标时按按钮把它停在目标上。初始记忆只记录穿越次数和方块最后出现的一侧。某条训练示范中，策略正确回忆了这两项，但在专家按按钮的时刻选择等待——动作错误。反向诊断把错误归因于缺少运动信息，于是标注器提示新增 motion_history 字段，记录带时间戳的方块位置，并指示策略据此预测下一次穿越。测试时，Init 数对了前四次穿越但按得太晚；MEMI 及时按下，把方块停在目标上。论文报告五轮迭代后 StopCube 成功率从 34% 升到 94%。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：在 RoboMME 的 16 个任务（每任务 50 条测试回合）和 MIKASA-Robo 的 5 个任务（每任务 100 条测试回合）上评估，另加两个真实机器人任务（每任务 10 次现场试验）。提示用每任务五条专家示范初始化，离线迭代五轮，每轮独立采样五条训练示范。对比 FullHist（零样本、整段历史进上下文）和 Init（初始化后提示固定）。评估四个多模态推理模型：GPT-6 的 Astra 与 Luna、Claude 的 Fable 5.1 与 Haiku 5.5；提示初始化、记忆标注和提示优化分别用 Astra（GPT-6 策略）和 Fable（Claude 策略）。动作空间分 Plan（预测语言子目标）和 Act（预测末端路点）。

*主结果：RoboMME 平均成功率（%，每任务 50 条测试回合）与真实机器人成功次数*

| 设置 | Init | Policy-only | MEMI | 备注 |
| --- | --- | --- | --- | --- |
| Luna-Plan（RoboMME） | 66.6 | 75.5 | 85.4 | 表 4 均值；Init-all-data 为 77.9 |
| Haiku-Plan（RoboMME） | 73.9 | 86.9 | 90.8 | 表 4 均值；Init-all-data 为 85.0 |
| Astra-Act（RoboMME） | 88.3 | 89.9 | 97.0 | 无低层控制器；表 4 均值 |
| Astra-Plan（RoboMME） | 92.4 | — | 99.4 | 材料表 5 给出 Init 与 MEMI 配对比较；Policy-only 未在材料中给出 |
| Fable-Plan（RoboMME） | 88.6 | — | 97.1 | 材料表 5 给出 Init 与 MEMI 配对比较；Policy-only 未在材料中给出 |
| Astra-Act（MIKASA-Robo） | 71.4 | — | 74.6 | 材料表 5 给出 Init 与 MEMI 配对比较；FullHist 为 35.4 |
| 真实机器人 TrackCube | 4/10 | — | 7/10 | 表 1；FullHist 为 2/10 |
| 真实机器人 DrawPattern | 7/10 | — | 10/10 | 表 1；FullHist 为 0/10 |
| 真实机器人合计 | 11/20 | — | 17/20 | 表 1；FullHist 为 2/20 |

数字解读：在 RoboMME 上，MEMI 相对 Init 的提升在所有六个设置中都统计显著（表 5 的配对 McNemar 检验，例如 Luna-Plan 85.4 对 66.6，$p=1.44\times 10^{-24}$；Astra-Act 97.0 对 88.3，$p=2.46\times 10^{-13}$）。Astra-Plan 达到 99.4%，论文称“几乎首次解决该基准”；Astra-Act 达到 97.0%，不依赖 RoboMME 的真值低层控制器，而配对低层控制器时论文摘要报告 99.4%。在 MIKASA-Robo 上提升幅度较小（71.4 到 74.6），论文附录指出五个任务中只有 ShellGameTouch 上 MEMI 优于 Init，三个 RememberColor 任务两者全成功，InterceptMedium 两者全失败。真实机器人上，Init 已优于 FullHist（11/20 对 2/20），MEMI 进一步到 17/20。

> **读数字前先看条件**
>
> 这些数字有几个限定：每个优化配置只跑了一次（论文附录 C.3 明确说配对检验只反映测试回合间的变异，不能评估跨运行变异）；所有模型调用使用低推理强度；RoboMME Act 每回合限 50 次策略调用；真实机器人每任务只有 10 次试验；MIKASA-Robo 的提升很小且只在单个任务上出现。因此“97.0%”“99.4%”应理解为在特定模型、提示初始化、五轮优化和测试协议下的结果，不是跨运行稳定性的保证。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持 MEMI 在 RoboMME 上 Astra-Act 达到 97.0% 且无低层控制器；S2 支持 Astra-Plan 99.4% 与 Haiku 达到人类水平；S3 支持真实机器人从 11/20 提升到 17/20。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **联合优化 vs 仅优化策略提示（Policy-only）** ｜ 状态：已报告
  - 设置：两者使用相同初始提示、三个记忆原则和五轮优化；Policy-only 固定标注器提示，只优化策略提示。
  - 结果：Luna-Plan 85.4 对 75.5（$p=2.49\times 10^{-9}$）；Haiku-Plan 90.8 对 86.9（$p=0.002$）；Astra-Act 97.0 对 89.9（$p=2.43\times 10^{-10}$）。
  - 判断：修正记忆监督带来超出仅优化策略的额外收益。
- **控制示范暴露量（Init-all-data）** ｜ 状态：已报告
  - 设置：用 MEMI 运行中遇到的全部唯一示范（每任务 23–28 条）初始化两段提示后固定，与 MEMI 比较。
  - 结果：Luna-Plan 77.9 对 85.4（$p=6.32\times 10^{-6}$）；Haiku-Plan 85.0 对 90.8（$p=5.91\times 10^{-6}$）。
  - 判断：迭代提示修正的收益不能仅由看到更多示范解释。
- **去掉充分性反馈（w/o S）** ｜ 状态：已报告
  - 设置：联合优化两段提示，但屏蔽动作预测错误的反馈。
  - 结果：Luna-Plan 79.8 对 85.4（$p=2.32\times 10^{-4}$）；Haiku-Plan 87.8 对 90.8（$p=0.026$）；Luna-Plan 的 StopCube 从 94% 降到 36%。
  - 判断：充分性反馈对平均成功率有显著贡献，且任务间差异大。
- **去掉可预测性反馈（w/o P）** ｜ 状态：已报告
  - 设置：联合优化两段提示，但屏蔽预测记忆与标注记忆不匹配的反馈。
  - 结果：Luna-Plan 81.6 对 85.4（$p=0.016$）；Haiku-Plan 88.1 对 90.8（$p=0.040$）；Luna-Plan 的 RouteStick 从 84% 降到 18%。
  - 判断：可预测性反馈对平均成功率有显著贡献，防止标注写入在线不可重建的信息。
- **去掉必要性反馈（w/o N）** ｜ 状态：已报告
  - 设置：联合优化两段提示，但屏蔽未使用字段的反馈。
  - 结果：Luna-Plan 87.6 对 85.4（$p=0.136$）；Haiku-Plan 92.5 对 90.8（$p=0.125$）；Haiku-Plan 保留字段总数从 42 降到 36。
  - 判断：必要性反馈使记忆更紧凑，但任务成功率差异不显著；论文未将其写成无效，而是报告“无可测量的成功率增益”。
- **Fable-Plan 与 Astra-Plan 上的 Policy-only / 原则消融** ｜ 状态：材料缺失
  - 设置：材料表 4 只给出 Luna-Plan、Haiku-Plan、Astra-Act 的任务级消融；表 5 对 Fable-Plan 和 Astra-Plan 只报告 Init 与 MEMI 的配对比较。
  - 结果：材料未提供 Fable-Plan 和 Astra-Plan 的 Policy-only 或逐原则消融数字。
  - 判断：无法判断这两个设置下各原则的贡献。
- **MIKASA-Robo 上的消融** ｜ 状态：材料缺失
  - 设置：材料表 5 只给出 Astra-Act 在 MIKASA-Robo 上 Init、FullHist、MEMI 的配对比较。
  - 结果：材料未提供 MIKASA-Robo 上的 Policy-only 或逐原则消融。
  - 判断：无法判断 MIKASA-Robo 上各原则的贡献。
- **真实机器人上的消融** ｜ 状态：未报告
  - 设置：材料表 1 只比较 FullHist、Init、MEMI。
  - 结果：材料未提供真实机器人上的 Policy-only 或逐原则消融。
  - 判断：无法判断真实机器人上各原则的贡献。

分析：消融显示充分性和可预测性反馈对平均成功率有统计显著贡献，但贡献高度依赖任务——StopCube 主要靠充分性（动作错误暴露缺失的运动信息），RouteStick 主要靠可预测性（防止标注写入在线不可重建的信息）。必要性反馈的作用是压缩记忆字段数（Haiku-Plan 从 42 到 36），但成功率差异不显著，论文明确说“necessity feedback leads to more compact memory without a measurable gain in task success”。定性分析进一步说明 MEMI 能增加缺失字段（StopCube 的 motion_history、TrackCube 的 swap_from_slot）或重定义已有字段（VideoPlaceButton 按指令选择按按钮前还是后的目标；DrawPattern 只在连续帧确认方块停靠时记录节点）。

**论文自述局限（§5 Conclusion）**

- 依赖专家示范来识别策略动作中的错误；若要机器人从自身尝试中学习，需要区分失败源于“记了什么”还是“怎么做的”。
- 策略每一步都运行推理模型，推理成本高，尽管提示优化是离线的；可将记忆更新和动作预测蒸馏到更小的模型以降低成本。
- 实验未回答学到的记忆更新对更长任务的泛化能力；例如 TrackCube 可训练五步交换后测量交换次数增加时的追踪准确率。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 把机器人记忆建模为从示范动作反推记忆的逆问题，并用充分性、可预测性、必要性三个原则约束，是可行的框架。
- 联合优化标注器提示和策略提示，在 RoboMME 六个设置、MIKASA-Robo 和两个真实机器人任务上均优于固定标注的 Init；在 RoboMME 上相对 Init 的提升统计显著。
- 联合优化优于仅优化策略提示（Policy-only），也优于用更多示范初始化后固定的 Init-all-data。
- 充分性和可预测性反馈对平均成功率有显著贡献；必要性反馈使记忆更紧凑但未带来可测量的成功率增益。
- MEMI 能增加缺失字段或重定义已有字段，定性案例显示这些修正把失败转为成功。

**结论成立的条件**

- 任务有可用的专家示范，且记忆可以用字段–值对（文本或关键帧引用）表达。
- 使用多模态推理模型作为标注器和策略，且提示优化离线进行、不更新模型权重。
- 每个优化配置只跑一次，统计检验只反映测试回合间变异；结论是特定模型、提示初始化、五轮优化和测试协议下的结果。
- 所有模型调用使用低推理强度；RoboMME Act 每回合限 50 次策略调用；真实机器人每任务仅 10 次试验。
- MIKASA-Robo 的提升较小且只在 ShellGameTouch 上出现；三个 RememberColor 任务两者全成功，InterceptMedium 两者全失败。

**仍不确定或未覆盖的部分**

- 跨运行变异：每个配置只优化一次，无法评估提示优化本身的随机性。
- Fable-Plan、Astra-Plan、MIKASA-Robo 和真实机器人上的 Policy-only 与逐原则消融在材料中缺失，无法判断这些设置下各原则的贡献。
- 必要性反馈在部分任务上成功率略高（如 Luna-Plan 87.6 对 85.4），但差异不显著；其长期影响未覆盖。
- 学到的记忆更新对更长任务的泛化能力未验证（论文自述）。
- 从机器人自身失败中学习（不依赖专家示范）未实现（论文自述）。
- 推理成本高，蒸馏到小模型只是论文提出的方向，材料未报告实验结果。

> **带走一句话**
>
> 机器人记忆不该被预先写死：把记忆标注当作隐变量，用策略的预测错误反过来修正“记什么”和“怎么用”，在示范可得的条件下能显著提升长时程操作成功率，但代价是每步推理成本高且结论受单次优化运行的限制。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.1 End-to-end control 第 2 段 — “With GPT-6 Astra, MEMI achieves a mean success rate of 97.0% across all 16 tasks without relying on RoboMME’s ground-truth low-level controller.” 支持：主结果：Astra-Act 在 RoboMME 上达到 97.0%，不依赖真值低层控制器。
- **[S2]** §4.1 High-level planning 第 2 段 — “With GPT-6 Astra, MEMI achieves a mean success rate of 99.4% across all 16 RoboMME tasks, nearly solving the benchmark in the high-level planning setting.” 支持：主结果：Astra-Plan 在 RoboMME 上达到 99.4%。
- **[S3]** §4.5 Table 1 — “MEMI | 7/10 | 10/10 | 17/20” 支持：真实机器人结果：MEMI 在 TrackCube 和 DrawPattern 上合计 17/20，优于 Init 的 11/20。
- **[S4]** §4.2 Policy-only optimization 第 1 段 — “For Astra-Act on RoboMME, joint optimization increases the mean success rate from 89.9% to 97.0% (Table 4 in Appendix C.2).” 支持：消融：联合优化优于仅优化策略提示（Policy-only）。
- **[S5]** §4.3 Necessity 第 1 段 — “Thus, necessity feedback leads to more compact memory without a measurable gain in task success.” 支持：消融：必要性反馈使记忆更紧凑，但未带来可测量的成功率增益。
- **[S6]** §4.3 Sufficiency 第 1 段 — “For Luna-Plan, success on StopCube falls from 94% to 36%.” 支持：消融：去掉充分性反馈后 StopCube 成功率大幅下降。
- **[S7]** §4.3 Predictability 第 1 段 — “For Luna-Plan, success on RouteStick drops from 84% to 18%.” 支持：消融：去掉可预测性反馈后 RouteStick 成功率大幅下降。
- **[S8]** §4.4 Adding a missing field 第 1 段 — “Over five iterations, success on StopCube rises from 34% to 94%.” 支持：定性分析：MEMI 通过新增 motion_history 字段把 StopCube 成功率从 34% 提升到 94%。
- **[S9]** §4.4 Redefining an existing field 第 1 段 — “Over five iterations, success rises from 28% to 84%.” 支持：定性分析：MEMI 通过重定义已有字段把 VideoPlaceButton 成功率从 28% 提升到 84%。
- **[S10]** §5 Conclusion 第 2 段 — “First, it relies on expert demonstrations to identify errors in the policy’s actions.” 支持：论文自述局限：依赖专家示范识别动作错误。
- **[S11]** §5 Conclusion 第 2 段 — “Second, the policy runs a reasoning model at every step, making inference costly even though prompt optimization takes place offline.” 支持：论文自述局限：每步运行推理模型导致推理成本高。
- **[S12]** §5 Conclusion 第 2 段 — “Finally, our experiments leave open how well the learned memory updates generalize to longer tasks.” 支持：论文自述局限：学到的记忆更新对更长任务的泛化能力未验证。
- **[S13]** Appendix C.3 Statistical Comparisons 第 1 段 — “With one optimization run per configuration, these tests capture variation across episodes but cannot assess variability across runs.” 支持：实验条件：每个配置只优化一次，统计检验不能评估跨运行变异。
- **[S14]** §4.2 Controlling demonstration exposure 第 1 段 — “These results suggest that iterative prompt refinement improves performance even when both methods have access to the same demonstrations.” 支持：消融：控制示范暴露量后，MEMI 仍优于 Init-all-data。
- **[S15]** §3.1 Memory modeling as an inverse problem 第 3 段 — “Unlike actions, however, the memory behind each action is never observed, so a prescribed annotation may miss what the policy needs to remember.” 支持：问题缺口：记忆不可观测，固定标注可能漏掉策略需要的信息。
- **[S16]** §3.3 Joint optimization via textual feedback 第 1 段 — “We thus optimize Eq. 6 with a textual analogue of stochastic gradient descent [16], in which critiques of prediction errors take the place of gradients.” 支持：方法：用文本批评代替梯度优化提示。

**论文自述局限**

- 依赖专家示范来识别策略动作中的错误；若要机器人从自身尝试中学习，需要区分失败源于“记了什么”还是“怎么做的”。
- 策略每一步都运行推理模型，推理成本高，尽管提示优化是离线的；可将记忆更新和动作预测蒸馏到更小的模型以降低成本。
- 实验未回答学到的记忆更新对更长任务的泛化能力；例如 TrackCube 可训练五步交换后测量交换次数增加时的追踪准确率。

**建议后续验证**

- 对每个优化配置多次独立运行提示优化，报告跨运行方差，以检验 MEMI 增益的稳定性（论文目前每个配置只跑一次）。
- 在 Fable-Plan、Astra-Plan、MIKASA-Robo 和真实机器人上补做 Policy-only 与逐原则消融，确认各原则在这些设置下的贡献。
- 在 TrackCube 上增加交换次数（如超过五步）测试学到的记忆更新对更长序列的泛化。
- 尝试将策略的记忆更新和动作预测蒸馏到更小模型，测量成功率与推理成本的权衡。
- 在无专家示范或仅有机器人自身失败记录的条件下，测试能否区分记忆错误与动作错误并继续优化。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48606/fig-01.png)

*图 1：Figure 2: Forward policy learning and inverse memory modeling. (a) Given memory annotations $\tilde{m}$ , the policy $\pi_{\theta}$ updates memory and predicts actions one step at a time. (b) Given the observations and actions from a complete demonstration, the annotator $\alpha_{\phi}$ infers in hindsight what the robot needed to remember at each step to explain the demonstrated actions. ｜ 出处：https://arxiv.org/html/2612.48606v1/forward-inverse.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48606/fig-02.png)

*图 2：Figure 6: Memory refinement in StopCube and VideoPlaceButton. (a) Init counts the crossings but presses the button too late to stop the cube on the target. MEMI introduces an additional memory field ( motion_history ) to retain the cube’s past positions and anticipate the next crossing. (b) Init records the left target used before the press. MEMI redefines the same field to follow the instruction and places the cube on the middle target used immediately after the press. ｜ 出处：https://arxiv.org/html/2612.48606v1/assets/qual/case_sc_motion.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48606/fig-03.jpg)

*图 3：Figure 7: Memory refinement in TrackCube. Init loses track of the target cup when a swap spans two observation windows. MEMI introduces an additional memory field ( swap_from_slot ) to retain the cup’s source location during a swap. ✓ and ✗ indicate correct and incorrect location estimates, respectively. The two panels show separate trials. ｜ 出处：https://arxiv.org/html/2612.48606v1/assets/qual/tc6_init_e1_0.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48606/fig-04.jpg)

*图 4：Figure 8: Memory refinement in DrawPattern. Init incorrectly records a pass over node 5 as a visit (red). MEMI refines the memory update rule to record a visit only when consecutive frames confirm that the cube has paused near a node. The two rows show separate trials with the same route (8, 5, 6, 3, 2, 1) . ｜ 出处：https://arxiv.org/html/2612.48606v1/assets/qual/dp9_init_0.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48606/fig-05.png)

*图 5：Figure 9: Real-robot tasks. For each task, the upper dashed box shows the human actions during the video phase, and the lower solid box shows the robot’s actions during the execution phase. In TrackCube, a person hides a red cube under one of four identical white cups (Hide) and performs five pairwise cup swaps (Swap 1–5). The robot must track the hidden cube through these swaps and lift the cup containing it. In DrawPattern, a person moves a red cube through a sequence of six nodes on a $3\times 3$ grid, with repeated visits allowed. The robot must reproduce the same node sequence with its closed gripper, preserving the visit order. Numbers 1–6 indicate corresponding steps in the observed and reproduced sequences. ｜ 出处：https://arxiv.org/html/2612.48606v1/real-robot-tasks.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48606/fig-06.png)

*图 6：Figure 10: Real-robot platform setup. ｜ 出处：https://arxiv.org/html/2612.48606v1/platform-setup.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
