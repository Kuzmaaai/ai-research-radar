# Return to the Rules: Black-Box LLMs Synthesizing Self-Evolving White-Box Decision Strategies on AI-Esport Bench

> 单篇精读 · SINGLE

**核心主张：**黑盒LLM离线写白盒规则策略，冻结后零调用实时对战，并用代码审计与Base-H校准相对评测。

- 作者：Chuyu Ma、Shangzhe Ning、Weiyu Ma、Zikang Li、Xinyu Cui、Jian Zhao
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.AI
- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.AI
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49047v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

这篇论文面对的是一个很实际的工程矛盾：深度强化学习（DRL）在 Dota 2、StarCraft II、Honor of Kings 等游戏里已经能打败世界冠军或职业队，但一旦策略失败，很难指出是哪一步决策导致的，修复通常意味着重新训练。对工业控制这类不能容忍错误的系统，人们仍然依赖规则和行为树，因为它们可读、可打补丁，但每一条分支都要人手工编写和维护。另一条路是每一步都查询大语言模型，推理灵活却太慢太贵，难以支撑实时对战。

论文提出的“Return to the Rules”试图把两者的优点接起来：让一个黑盒编码智能体在离线阶段写出一份可读的规则策略，在本地练习中测试、检查日志、逐版修改，开发结束后把代码冻结，实时对战时不再调用任何 LLM。这样，策略的“强度”来自预训练先验和离线迭代，“可审计性”来自最终产物是一份独立源码。论文还配套提出 AI-Esport Bench，用七个游戏、四个品类的直接相对竞争来评测这些冻结策略，并专门研究代码与动作日志联合审计能暴露哪些“零异常但输掉比赛”的缺陷。

值得读的地方在于，它不只是报一个排行榜，而是把三个常被分开讨论的问题放在同一个实验体系里：离线代码空间优化到底能走多远；白盒审计能发现哪些静态基准看不见的失败；多人相对评测的分数如何依赖对手池、又该如何校准。材料中给出的具体证据包括 GPT-6.3 Astra 在它参加的七个游戏中均排名第一、一个 353 行的 Honor of Kings 策略以零在线 API 成本执行 600 场正式比赛，以及 Base-H 固定锚点校准反转了 64 个跨队列比较中的 12 个。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

从研究线看，这篇论文属于“编码智能体 + 游戏决策 + 相对基准评测”的交叉方向：它不训练神经网络策略，而是把策略构造看成程序空间里的离线决策优化问题。参赛单位是一个“模型 + 编码工具”的组合（例如 Codex 或 Claude Code），它拿到游戏规则、SDK、本地练习对手和固定时间预算，独立完成开发，期间没有人类给战术建议。

*任务设定：输入、输出与成功标准*

| 环节 | 内容 |
| --- | --- |
| 输入 | 游戏规则、SDK、本地练习对手、固定时间预算（如 Honor of Kings 120 分钟、MTG Commander 60+3×30 分钟、Battlegrounds 60 分钟） |
| 开发过程 | 编码智能体自行写策略、在本地练习、检查执行轨迹与结果、逐版修改；不更新模型权重 |
| 输出 | 一份独立的规则策略源码，正式赛道用 SHA-256 摘要封存，之后不再修改 |
| 评测方式 | 冻结代码在正式比赛中运行，不调用 LLM、神经网络或网络；每场对局交换边、座位或英雄 |
| 成功标准 | 在七个游戏各自的原生指标上取得相对排名：胜率或比赛积分、累计胜场与平均名次、名次分 $9-p$ 等；论文不跨游戏平均 |

形式化地说，给定预算 $B_g$，编码智能体在可执行程序集合 $\Pi_g$ 中搜索，最大化在评测对手池 $\mathcal{Q}_{\text{eval}}$ 上的期望表现。材料明确指出，本地练习结果只是这个目标的不完美代理，因为开发对手和评测对手可能不同。评测覆盖 7 个游戏、4 个品类、124,568 场比赛；其中 5 个是正式评测，Warcraft III 仍在进行（68/72 场），Hearthstone S1 是未封存的探索性试验。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法大致卡在三个地方。第一，DRL 策略强但不可审计、不可局部修复；手工规则可读但受限于人工编写复杂度；每步调用 LLM 灵活但实时性差。第二，已有的“LLM 写游戏程序”工作大多把模型放在一个设计好的搜索循环里，而论文关心的是现成编码智能体自己决定怎么练习、改什么。第三，静态、固定规格的编码基准（如 SWE-bench）在模型变强后分数容易饱和，且只检查代码是否满足已知规格，无法检验“策略在闭环对抗中是否仍然成立”。

**前作/既有路线及其局限**

- DRL 游戏智能体（Dota 2、StarCraft II、Honor of Kings 等）：强度高，但训练时间长、策略难以检查和修复。
- 行为树与手工规则：可读可补丁，但每条分支都要人写和维护，扩展受人工复杂度限制。
- 每步查询 LLM 的游戏智能体：推理灵活、无需任务特定训练，但逐步推理慢且贵，实时对战受限。
- 程序化策略搜索与 LLM 代码策略（如 SMAC-R1、Catan、多玩家游戏等）：多数把模型放进设计好的搜索循环，且多在单智能体环境求解，缺少跨引擎的直接多智能体竞争。
- 编码智能体基准（SWE-bench、CodeClash、CATArena、Compiled Agency、Coding4Games、AAArena 等）：或测固定仓库问题，或让程序竞争，但材料指出最接近的工作仍缺少跨七个游戏、含原生商业电竞引擎的直接对抗赛、零异常静默失败的代码级审计，以及跨队列多人分数可比性的受控检验。

> **缺口一句话**
>
> 现有路线要么强而不可审计，要么可读但靠人写，要么把 LLM 留在实时循环里；缺少一个把“离线代码空间优化 + 白盒审计 + 可校准的相对竞技场”放在同一套多游戏实验里检验的工作。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改的环节是“策略在哪里被构造和修改”，而不是“对战时怎么推理”。它把策略构造整体前移到离线阶段，在程序空间里完成：预训练先验把大规模搜索前置成对代码和决策逻辑的可复用先验；在此之上，黑盒编码智能体直接写可读策略、在本地练习、检查执行轨迹和结果，逐版修改显式分支、阈值和状态跟踪器，但不更新模型权重。每次修改都是一个可被人审阅的代码 diff。开发结束后，每个被评测的版本被冻结，实时运行零 LLM 调用。

> **改动逻辑**
>
> 为什么改这里而不是别处：实时对战的瓶颈是每步推理的延迟和成本，而策略的“可审计性”瓶颈是最终产物是否为可读代码。把 LLM 从实时循环里拿出来、只留在离线开发阶段，同时让最终产物是独立源码，就同时解决了这两个瓶颈。代价是开发阶段需要大量离线 token 和本地练习，且本地练习对手与正式评测对手不一致时，离线优化只是代理目标。

> **借力点、代价与适用边界**
>
> 借力点：预训练先验提供代码结构和自验证能力；本地练习和日志提供执行反馈；冻结代码让实时执行快且零 API 成本（材料中 MTG Commander 平均决策时间 1.16–5.64 ms，Honor of Kings 策略执行 600 场正式比赛零在线 API 成本）。代价：开发预算有限（60–150 分钟量级），且论文自述模型与工具无法分离、每个参赛者只跑一次开发。适用边界：材料显示这套方法在 1v1 MOBA/RTS 和模拟器上有效，但论文明确说能否迁移到驾驶或工业控制“remains to be shown”。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法可以概括为“离线写规则、本地练、日志查、冻结跑”。参赛者是一个模型加编码工具，拿到规则、SDK、本地练习对手和固定时间预算后独立工作。开发期间它可以自由选择练习对手、写代码、跑本地对局、看日志、改代码；时间到后，正式赛道的代码用 SHA-256 封存，比赛时不再调用 LLM、神经网络或网络。评测时每场对局交换边、座位或英雄以控制对称性。

*输入与输出*

| 项目 | 内容 |
| --- | --- |
| 输入 | 游戏规则、SDK、本地练习对手、固定时间预算；部分游戏允许联网研究或给简短战略提示（材料注明各游戏条件不完全相同） |
| 开发期输出 | 可读的独立规则策略源码，以及练习日志和比赛日志 |
| 冻结后输出 | 用 SHA-256 摘要标识的最终文件，正式比赛中零 LLM 调用运行 |
| 审计产物 | 代码与动作日志联合审计，用于定位零异常但输掉比赛的缺陷 |

**操作步骤**

1. **写策略**：编码智能体根据规则和 SDK 写出一份独立的规则策略，例如按固定顺序检查的规则列表、阈值和状态跟踪器。
2. **本地练习**：在本地练习对手上跑对局，收集执行轨迹和结果。材料显示不同系统练习方式差异很大：有的做参数扫描，有的做配对多种子比较和分支合并。
3. **检查日志并修改**：根据练习日志和结果逐版修改代码，每次修改是一个可审阅的 diff。论文强调“更多测试版本”本身不保证提升， disciplined 的配对测试更关键。
4. **冻结并正式评测**：时间到后封存代码，正式比赛中不调用 LLM；每场交换边、座位或英雄，按各游戏原生指标计分。
5. **代码与动作日志联合审计**：对提交的源码和比赛日志做联合审计，定位零异常但导致失败的逻辑缺陷，例如缺少落子步骤、锁定卡提前返回等。

**公式**

```text
$J_{g}(\pi;\mathcal{Q})\;=\;\mathbb{E}_{(\pi_{-i},h)\sim\mathcal{Q},\;\omega}\!\left[\,R_{g}(\pi,\pi_{-i},h,\omega)\,\right]$
```

**白话：**白话解释：$J_g(\pi;\mathcal{Q})$ 是冻结策略 $\pi$ 在游戏 $g$、对手池和角色分配分布 $\mathcal{Q}$ 下的期望表现；$\pi_{-i}$ 是同桌对手，$h$ 是边、地图、英雄或座位等对局条件，$\omega$ 是每局随机性，$R_g$ 是该局回报。论文用这个式子说明两点：多跑比赛只能缩小固定策略的评测方差，要估计系统级期望需要重复从零开发；改变对手池 $\mathcal{Q}$ 就改变了被估计的目标本身，所以不同多人队列的原始分数不能直接拼成一个排行榜。

> **贯穿例子：Honor of Kings 的 353 行规则策略**
>
> 以 GPT-6.3 Astra 的 Honor of Kings 策略为例。输入是一帧游戏状态和合法动作掩码；策略是一份从上到下检查的规则列表，遇到第一个“是”就执行对应动作。材料给出的机制包括：看到敌方施法动画时闪避；按跟踪到的敌方速度做提前量射击；当水晶剩余血量落入估计伤害预算时，进入一个有状态的 60 帧水晶强推。开发期它和 Gemini 4 Carbon 分别赢了 Hokoff DRL 智能体 9/99 和 8/50 场，且都包含一场对 Level 7 的胜利；但论文明确说这些是开发期练习，最终策略尚未对 Hokoff 做正式测试，所以只能说明“这种胜利是可能的”，不能说明策略强于 DRL。冻结后，这份 353 行文件执行了 600 场正式比赛，零在线 LLM 调用。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：AI-Esport Bench 覆盖 7 个游戏、4 个品类、124,568 场比赛。5 个正式评测共 123,660 场；Base-H 的 9,216 次运行和 Hearthstone R12 协议基线的 160 场单独计算。每个游戏保留自己的原生指标，不跨游戏平均；每个参赛者在每个条件下只跑一条开发轨迹，所以排名描述的是提交的策略，而不是模型多次运行的平均。

*主要结果（数字均来自材料表 3 与正文）*

| 游戏 | 第一名 | 关键数字 |
| --- | --- | --- |
| Honor of Kings | GPT-6.3 Astra (93.17%) | 21 对配对中 10 场 100–0；Astra 与 Carbon 直接交手 66–34 |
| Dota 2 | GPT-6.3 Astra (54 pts) | 18/18 全胜；平局 36/90 (40.0%) |
| StarCraft II (Orig.) | GPT-6.3 Astra (54.0 pts) | 54/54 全胜；平局 49/270 (18.1%) |
| Warcraft III | GPT-6.3 Astra (48 pts) | 16/16 全胜（进行中，68/72 场）；平局 13/68 (19.1%) |
| Hearthstone S1 | GPT-6.3 Astra (80.83%) | 未封存探索性试验；先手胜 477/840 (56.79%) |
| MTG Commander | GPT-6.3 Astra (52 wins) | Opus 96 场 0 弃权；平均决策时间 1.16–5.64 ms |
| Battlegrounds R1 | GPT-6.3 Astra (6.344) | 13 个空座位异常 |
| Battlegrounds R2 | GPT-6.2 Astra (6.849) | 0 个座位异常 |
| Battlegrounds R3 | GPT-6.2 Astra (6.608) | 0 个座位异常 |

数字解读：GPT-6.3 Astra 在它参加的七个游戏中都排第一，且在 Dota 2、StarCraft II、Warcraft III 中全胜。但“第一”的含金量因游戏而异：在 Honor of Kings 中，前两名对另外五个参赛者都赢约 99%，直接交手才以 66–34 分开，说明直接相对竞争能在饱和区之上区分领先者；在 Hearthstone 这种运气成分更大的游戏里，没有一对配对是干净横扫，Astra 对第二名 Carbon 只赢 57.5%。论文还报告了明显的短板：Hearthstone 中三个简单卡组胜率 55–57%，但需要多回合法术排序的 Quest Mage 只有 31.9%；Base-H 下 16 个 Battlegrounds 策略中有 9 个低于 4.500 的全机器人启发式基线。

> **读数字前先看条件**
>
> 这些排名有几个必须同时读的条件：每个参赛者只跑一次开发，重复开发可能改变排名；模型和编码工具是一起测试的，无法分离模型能力与工具能力；各游戏的提示、联网权限和引擎类型不同（Honor of Kings 和 MTG Commander 允许联网研究，Dota 2、StarCraft II、Battlegrounds 不允许）；Warcraft III 仍在进行，Hearthstone S1 是未封存试验；对 Hokoff DRL 的胜利全部来自开发期练习，最终策略尚未正式测试。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“Astra 在七个参赛游戏中均第一且三个游戏全胜”；S2 支持“Honor of Kings 中直接交手 66–34 分开前两名”；S3 支持“Base-H 下 9/16 策略低于 4.500 基线”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **测试版本数 vs 最终表现** ｜ 状态：已报告
  - 设置：比较各系统在开发期测试的版本数与最终排名（Honor of Kings 与 Battlegrounds 各队列）
  - 结果：MiniMax M4 测试 28 版排第六，Carbon 测试 12 版排第二；Honor of Kings 中测试版本数与最终表现的 Spearman $\rho=0.000$
  - 判断：更多测试版本本身不保证提升；论文强调练习方式（配对比较、分支合并、回归检查）比版本数更关键
- **练习种子数 vs 最终表现** ｜ 状态：已报告
  - 设置：在 Battlegrounds 三个队列中计算不同随机种子数与最终分数的相关性
  - 结果：三个队列的 $\rho$ 在 0.56 到 0.88 之间；但论文明确说这是关联，强系统可能只是选择测试更多
  - 判断：种子覆盖与表现正相关，但不能据此断定因果
- **Base-H 固定锚点校准** ｜ 状态：已报告
  - 设置：让 16 个冻结策略各自面对七个相同启发式机器人、8 个英雄、64 个未见种子（每策略 512 场）
  - 结果：队列内 56 个比较保留 55 个（$\rho=0.976$ 和 $1.000$），比赛数减少近 90%；跨队列 64 个比较反转 12 个，其中 11 个置信区间不含零；两个队列冠军互换
  - 判断：多人相对分数依赖对手池，固定锚点能在大幅减少比赛的同时保留队列内排序并暴露跨队列不可比性
- **提示词修改（Battlegrounds R2→R3）** ｜ 状态：已报告
  - 设置：把提示词改为强调用满一小时，比较同一批八个系统在 R2 和 R3 的分数
  - 结果：两个系统分数上升、六个下降；八个分数总和恒为 36，GPT-6 Luna 上升 3.03 分必然压低其他人
  - 判断：每个条件只跑一次，无法判断多少变化来自提示词；论文明确说不能下结论
- **单 bug 因果消融（如 MiniMax M3.1 Flash 的锁定卡提前返回修复）** ｜ 状态：未报告
  - 设置：论文提到 R3 迭代消除了空棋盘，但 R2→R3 还有其他修改
  - 结果：论文明确说“without an isolated ablation”，无法把 $+2.37$ 的增益单独归因于该补丁
  - 判断：该单 bug 的因果效应未被隔离测量
- **初稿 vs 最终冻结策略的对比** ｜ 状态：未报告
  - 设置：论文在讨论中提出应基准测试初稿与最终冻结策略，以分离基础模型先验与迭代增益
  - 结果：材料未给出该对比实验
  - 判断：论文自述这是未来工作的优先项，当前未报告
- **最终策略对 Hokoff DRL 的正式测试** ｜ 状态：未报告
  - 设置：论文计划测试封存策略对 Hokoff L0–L7
  - 结果：材料明确说“the final policies have not yet been tested against Hokoff”
  - 判断：当前只有开发期胜利，不能说明最终策略强于 DRL
- **模型能力与编码工具能力的分离** ｜ 状态：未报告
  - 设置：论文自述模型和工具是一起测试的
  - 结果：材料未提供分离实验
  - 判断：无法判断排名中有多少来自模型、多少来自工具

分析：这些消融与分析项共同指向一个判断——离线代码空间优化的收益不是“多测多改”自动带来的，而是取决于练习是否有纪律、反馈是否被正确使用。论文把失败模式归为四类：语义接地（合法动作静默失效，如 GPT-5.6 Luna 买了随从却从不放到棋盘，80,640 场空棋盘且零异常）、优先级排序（局部激进启发式饿死真正胜利条件，如 Doubao 英雄伤害最高但胜率只有 26.2%）、跨规则耦合（多回合计划和约束要在远距离分支间保持一致，如 Quest Mage 和 Ambassador Faelin）、证据驱动的迭代（噪声多智能体反馈奖励配对测试而非盲目重写）。论文还指出，预训练先验和离线迭代是“门槛与乘数”的关系，而不是替代关系：没有足够强的代码结构和自验证先验，额外迭代会原地打转；跨过门槛后，有纪律的迭代才能把弱初稿变成竞争者。

**论文自述局限**

- 模型和工具是一起测试的，无法分离模型能力与编码工具能力。
- 每个参赛者只跑一次开发，重复开发可能改变排名。
- 没有对 DRL 的最终测试：所有对 Hokoff 的胜利都来自开发期练习。
- 条件不完全一致：提示词、联网权限和引擎类型因游戏而异。
- 范围较窄：MOBA 和 RTS 游戏只测了 1v1，Base-H 只使用一种机器人。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- LLM 编码智能体可以在离线阶段写出可读的规则策略，冻结后实时运行且零 LLM 调用；材料给出 353 行 Honor of Kings 策略执行 600 场正式比赛零在线 API 成本的例子。
- 在 AI-Esport Bench 的七个游戏中，GPT-6.3 Astra 在它参加的每个游戏都排第一，并在 Dota 2、StarCraft II、Warcraft III 中全胜。
- 代码与动作日志联合审计能暴露零异常的静默失败，例如 80,640 场空棋盘和 2,886 场因锁定卡提前返回导致的空棋盘。
- 多人相对分数依赖对手池；Base-H 固定锚点能在比赛数减少近 90% 的情况下保留 55/56 个队列内排序，并反转 12/64 个跨队列比较。
- 更多测试版本本身不保证提升；练习方式和证据驱动的迭代更关键。

**结论成立的条件**

- 结论基于每个参赛者一次开发运行，排名描述的是提交策略而非模型多次运行的平均。
- 模型与编码工具作为整体参赛，无法把排名归因于模型本身。
- 各游戏的提示、联网权限和引擎不同，跨游戏比较需谨慎。
- Warcraft III 仍在进行（68/72 场），Hearthstone S1 是未封存探索性试验。
- 对 Hokoff DRL 的胜利来自开发期练习，最终策略尚未正式测试。
- Base-H 的机器人对参赛者在开发期可见，存在其自身局限。

**仍不确定或未覆盖的部分**

- 初稿与最终冻结策略的对比未报告，无法量化基础模型先验与迭代增益各占多少。
- 单 bug 的因果效应未被隔离消融（论文明确说缺少 isolated ablation）。
- 提示词修改的影响因每个条件只跑一次而无法判断。
- 模型能力与编码工具能力的分离未做。
- MOBA 和 RTS 只测 1v1，Base-H 只用一种机器人；能否迁移到驾驶或工业控制“remains to be shown”。
- 论文计划但尚未完成：封存策略对 Hokoff L0–L7 的测试、重复开发运行、单 bug 补丁的因果测量、扩展 Base-H 的参考对手池。

> **带走一句话**
>
> 把 LLM 留在离线开发阶段、让最终产物是可读可审的冻结代码，再用固定锚点校准相对竞技场，是一条同时追求强度、可审计性和非饱和评测的可行路径——但它的排名目前只在一个参赛者一次开发、模型与工具不可分离、且尚未对 DRL 做最终测试的条件下成立。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 3 句 — “GPT-6.3 Astra ranks first in all seven games it entered, with development-stage wins against Hokoff DRL agents and a 353-line Honor of Kings policy executing 600 official matches at zero online API cost.” 支持：Astra 在七个参赛游戏中均第一，且 353 行策略以零在线 API 成本执行 600 场正式比赛。
- **[S2]** §4.1 第 2 段 — “the sole exception is the top two, where Astra and Carbon both win about 99% against the other five entrants yet split 66–34 head-to-head, illustrating how direct relative play separates leaders beyond saturation.” 支持：Honor of Kings 中直接交手 66–34 分开前两名，说明相对竞争能在饱和区之上区分领先者。
- **[S3]** §4.3 第 3 条 — “Under Base-H, 9 of 16 Battlegrounds policies score below the 4.500 all-bot heuristic baseline (six above and one equal; Appendix Figure 17).” 支持：Base-H 下 16 个 Battlegrounds 策略中有 9 个低于 4.500 全机器人启发式基线。
- **[S4]** §5.1 第 1 段 — “GPT-5.6 Luna bought minions but never placed them, and finished all 80,640 of its Battlegrounds games with an empty board” 支持：零异常静默失败：GPT-5.6 Luna 买了随从却从不放到棋盘，80,640 场空棋盘。
- **[S5]** §6.1 第 2 段 — “Within a group, Base-H preserves 55 of 56 within-cohort comparisons ( $\rho=0.976$ and $1.000$ ) with nearly 90% fewer games. Across groups, it reverses 12 of 64 comparisons, all favoring R1” 支持：Base-H 保留 55/56 队列内比较、反转 12/64 跨队列比较。
- **[S6]** §5.3 第 1 段 — “Testing more versions did not help by itself: MiniMax M4 tested 28 and finished sixth, while Carbon tested 12 and finished second.” 支持：更多测试版本本身不保证提升。
- **[S7]** §4.2 第 1 段 — “These counts mix early drafts with later versions, and the final policies have not yet been tested against Hokoff, so they show that such wins are possible, not that the policies are stronger than DRL.” 支持：对 Hokoff 的胜利来自开发期练习，最终策略尚未正式测试，不能说明强于 DRL。
- **[S8]** §7 Limitations 第 1 条 — “Model and tool are tested together. We cannot separate a model’s skill from that of its coding tool.” 支持：论文自述局限：模型与工具无法分离。
- **[S9]** §7 Limitations 第 2 条 — “One run per entrant. Repeated development runs could change the ranks.” 支持：论文自述局限：每个参赛者只跑一次开发，重复运行可能改变排名。
- **[S10]** §7 Limitations 第 4 条 — “Uneven conditions. Prompts, web access, and engine type differ between games.” 支持：论文自述局限：各游戏提示、联网权限和引擎类型不同。
- **[S11]** §7 Limitations 第 5 条 — “Narrow scope. The MOBA and RTS games are 1v1 only, and Base-H uses a single type of bot.” 支持：论文自述局限：MOBA/RTS 只测 1v1，Base-H 只用一种机器人。
- **[S12]** §5.4 第 2 段 — “Without strong base priors for code structure and self-verification, extra iterations spin in place” 支持：预训练先验是门槛，额外迭代在没有强先验时会原地打转。
- **[S13]** §5.3 第 1 段 — “In Battlegrounds, systems that practiced on more random seeds tended to score higher ( $\rho$ between 0.56 and 0.88 in three groups of eight). These are associations.” 支持：种子覆盖与表现正相关，但论文明确说这是关联而非因果。
- **[S14]** §5.3 第 3 段 — “With one run per condition, we cannot say how much is due to the prompt.” 支持：提示词修改的影响因每个条件只跑一次而无法判断。
- **[S15]** Appendix D 第 2 条 — “we note that other R2 $\to$ R3 edits also occurred, so the full $+2.37$ gain cannot be attributed solely to this patch without an isolated ablation” 支持：单 bug 修复的因果效应未被隔离消融。
- **[S16]** §7 Discussion 第 3 段 — “Whether this carries over to driving or industrial control remains to be shown.” 支持：能否迁移到驾驶或工业控制尚未证明。
- **[S17]** §3.1 第 1 段 — “Once time is up, the code is sealed on official tracks, and matches run without LLM calls, neural networks, or network access.” 支持：正式赛道代码封存后，比赛不调用 LLM、神经网络或网络。
- **[S18]** §4.1 第 2 段 — “In Hearthstone, where luck matters more, no pairing is a clean sweep, and Astra beats second-placed Carbon in only 57.5% of their games.” 支持：Hearthstone 中运气成分更大，Astra 对第二名只赢 57.5%。
- **[S19]** §4.3 第 1 条 — “systems win 55–57% of games with three straightforward decks but 31.9% with Quest Mage, which needs spells sequenced over many turns” 支持：长计划短板：Quest Mage 胜率 31.9%，远低于简单卡组的 55–57%。
- **[S20]** §5.2 第 1 段 — “Doubao 2.2 Turbo deals the most hero damage of all entrants (34,696) yet wins only 26.2% of its games” 支持：优先级排序失败：Doubao 英雄伤害最高但胜率只有 26.2%。

**论文自述局限**

- 模型和工具是一起测试的，无法分离模型能力与编码工具能力。
- 每个参赛者只跑一次开发，重复开发可能改变排名。
- 没有对 DRL 的最终测试：所有对 Hokoff 的胜利都来自开发期练习。
- 条件不完全一致：提示词、联网权限和引擎类型因游戏而异。
- 范围较窄：MOBA 和 RTS 游戏只测了 1v1，Base-H 只使用一种机器人。

**建议后续验证**

- 对封存策略做 Hokoff L0–L7 的正式测试，检验开发期胜利能否转化为正式对局优势。
- 基准测试初稿与最终冻结策略，分离基础模型先验与迭代增益的贡献。
- 重复从零开发运行，估计排名对合成随机性的敏感度。
- 对单个 bug 做隔离补丁实验，测量其因果效应（如 MiniMax M3.1 Flash 的锁定卡提前返回修复）。
- 扩展 Base-H 的固定参考对手池，检验校准结论是否依赖单一机器人类型。
- 在更多品类和多人设定（非 1v1）上复现，检验方法边界。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49047/fig-01.png)

*图 1：Figure 1: AI-Esport Bench at a glance. Coding agents write and evolve standalone rule policies offline, and the frozen code then plays seven games without any LLM calls. The rules shown are paraphrased, in source order, from GPT-6.3 Astra’s Honor of Kings policy. ｜ 出处：https://arxiv.org/html/2612.49047v1/fig_cover.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49047/fig-02.png)

*图 2：Figure 4: The seven games. Bars show the number of matches; Battlegrounds supplies almost all of them. A dash means that no budget is reported. Appendix Table 2 lists engines, languages, scoring, and how sides are balanced. ｜ 出处：https://arxiv.org/html/2612.49047v1/fig_atlas.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49047/fig-03.png)

*图 3：Figure 5: Every entrant’s rank and score. Darker cells are better ranks relative to the number of entrants. The last two columns are not final results. Systems below the gap entered one game only. Reasoning-effort variants of Claude Fable 5.2 and Gemini 4 Carbon share a row, and two further Battlegrounds groups are in Appendix A . ｜ 出处：https://arxiv.org/html/2612.49047v1/fig_rank_matrix.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49047/fig-04.png)

*图 4：Figure 7: Inside GPT-6.3 Astra’s 353-line Honor of Kings policy. The policy asks its questions in a fixed order and acts on the first “yes”. Left: a frame from a sealed match. Right: selected rules in source order, answered by us for this kind of frame; they are not copied from the action log. ｜ 出处：https://arxiv.org/html/2612.49047v1/fig_policy_ladder.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
