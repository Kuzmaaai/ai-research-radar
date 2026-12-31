# Do We Need Agents at Test Time? Rethinking Agentic Vision-and-Language Navigation

> 单篇精读 · SINGLE

**核心主张：**把测试时的规划智能体编译成离线策略图，部署时零调用仍能自适应导航。

- 作者：Liwei Zhu、Sen Wang、Leyan Zhou、Yunfei Bao、Miao Kang、Jie Wang、Sanping Zhou
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.RO
- 方向：Agentic AI / LLM 基础
- 任务：Agentic AI · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49133v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

视觉语言导航（VLN）要求机器人按自然语言指令在陌生环境中行走。近两年，LLM/VLM 的兴起催生了“智能体式导航”（agentic VLN）：一个规划智能体在运行时读取观测与执行历史，决定调用哪个技能、何时推进子目标、偏离后如何恢复。论文开篇就点出这一范式的隐含假设——高层决策需要在线智能体推理。

问题在于，每次调用规划智能体都会给控制回路增加计算与延迟。已有缓解手段是降低调用频率或让推理与运动重叠，但论文指出“Both strategies retain the planning agent at deployment.”（两种策略在部署时都保留了规划智能体）。于是论文提出更根本的问题：自适应导航在测试时真的需要一个规划智能体吗？

论文的出发点是作者的一个观察：导航任务虽然多变，但大量决策逻辑是跨指令、跨环境共享的——例如“连续前进但位移很小”提示堵塞，“反复回到同一位置”提示绕圈，“预测停止”需要任务完成证据。这些规则可以从离线经验中提炼，部署时直接复用。这就是这篇论文值得读的地方：它把“智能体该放在哪”从工程调参问题提升为范式问题，并给出可执行的替代方案。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 agentic-ai 与 llm-foundations 交叉的具身导航线，具体落在 VLN-CE（连续三维环境中的视觉语言导航）任务上。它不训练新的导航策略权重，而是研究“编排层”应该在线还是离线。

*任务设定：输入、输出与成功标准*

| 要素 | 材料中的定义 |
| --- | --- |
| 输入 | 自然语言指令 $I$、当前单目 RGB 观测 $O_{t}$、历史观测 $O_{t-n}$、当前状态 $S_{t}$、局部相对里程计 $P_{t}$ |
| 输出 | 离散动作 $a_{t}\in A=\{\text{Stop},\text{Forward},\text{Left},\text{Right}\}$，步数预算 $\text{Step}_{\max}$ |
| 成功标准 | 在 500 步内于目标 3 m 内触发 STOP 即算成功 |
| 评测基准 | Habitat 模拟器中的 R2R-CE 与 RxR-CE，均在完整 Val-Unseen 划分上评测 |
| 指标 | SR、SPL、NE、OSR（RxR 另报 nDTW） |

任务被拆成两个耦合时间尺度：低层运动执行（基于局部视觉观测）与高层结构编排（调用哪个技能、何时推进子目标、碰撞或漂移后如何恢复、何时停止）。论文的目标是把后者——多智能体推理——完全离线编译成可复用的可执行策略图 $G$，同时保持所有技能权重冻结。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有 agentic VLN 把规划智能体留在在线控制回路里，等待智能体响应来决定技能选择、状态转移或恢复。即便降低调用频率或异步执行，延迟、API 开销与部署成本仍然存在。论文在 Related Work 中明确写道，这些方法“still incur substantial latency, API overhead, and deployment costs”。

另一条路线是端到端训练导航模型（含双系统架构）。论文认为它们“lack structured multi-skill orchestration, sub-goal verification, and deviation recovery, limiting generalization under unseen layouts and compounding drift.”——缺少结构化的多技能编排、子目标验证与偏离恢复，在未见布局下泛化受限、漂移会累积。

**既有路线及其局限**

- 在线 agentic VLN（如 AgenticNav、HarnessVLN、AgentVLN、NavHarness）：规划智能体在部署时仍被调用，带来延迟、token 与 API 成本；降低调用频率或异步化并未移除智能体。
- 端到端训练导航模型（如 NaVid、Uni-NaVid、StreamVLN、DualVLN、OmniNav、SimpleVLN）：直接学观测到动作的映射，缺少显式的多技能编排、子目标验证与恢复机制。
- 双系统架构（slow/fast 解耦）：把语义推理与实时控制分开，但论文将其归入仍保留在线高层推理的路线。
- 拓扑/地图方法：在线构建地图做高层规划，依赖全景或深度等更丰富观测；论文的 A2G 只用单目 S.RGB 加局部里程计。

> **缺口一句话**
>
> 现有 agentic VLN 把“共享的决策逻辑”当成每个 episode 都要在线重算的东西，于是既付了延迟与 token 成本，又没有把可复用的编排知识沉淀下来。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改“编排层”而不是改“感知/动作模型”？论文的论证是：许多失败模式——卡在门口、在岔路口犹豫、过早停止——被归因于感知或运动策略弱，但作者认为它们往往反映的是缺少一个有纪律的执行框架：监测不确定性、调用有界恢复、在不可逆动作前验证完成。因此改动点放在技能之上的控制流，而不是重训底层模型。

具体做法是把多智能体推理从“在线决策”搬到“离线策略构建”。离线阶段，多个智能体协作把导航经验编译成一张可复用、可执行的策略图；部署阶段图保持冻结，但执行路径随实时观测自适应，且不调用任何在线智能体。论文强调“keeping all underlying models frozen”——底层技能权重全程不动。

> **改动逻辑**
>
> 把“每次 rollout 都重新推理一遍”换成“离线推理一次、编译成确定性控制流、部署时只做查表式路由”。自适应能力不来自在线智能体，而来自图中预先铺好的条件分支与证据门控。

> **借力点、代价与适用边界**
>
> 借力点：底层 VLN 骨干（SimpleVLN）已具备足够能力，缺的是编排；离线编译一次即可摊销到所有 episode。代价：离线演化需要多智能体协作与 token 预算（论文报告 4.79M tokens 一次性成本），且图一旦冻结，对真正新颖的语义例外没有在线适应能力。适用边界：论文自述，涉及开放式人类对话、动态目标重协商或新工具组合的场景仍可能需要测试时推理，并提出“compile-and-escalate”作为方向。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

A2G 把导航编排表示成一张分层有向控制流图，节点绑定冻结技能库中的技能，边按上游节点或子图出口产生的离散路由标签确定性分派。离线阶段通过“失败感知上下文路由”和“双向契约协商”迭代修订图；部署阶段由轻量本地执行器遍历图，零在线智能体调用。

**公式**

```text
${G}=\bigl({V}_{\text{root}},{E}_{\text{start}},{E}_{\text{cond}},\{{G}_{m}\}_{m=1}^{M},{C}\bigr),$
```

**白话：**一张策略图由根节点集合、无条件静态边、条件边、M 个模块化子图以及检查点节点集合组成。根节点包括子图调用节点、检查点、专用物理终止节点和终端节点。

**公式**

```text
${G}_{m}=\bigl({V}_{m},{E}^{\text{stat}}_{m},{E}^{\text{cond}}_{m},{I}_{m},{O}_{m},{X}_{m}\bigr),$
```

**白话：**每个子图有自己的技能调用节点与命名出口节点、静态边与条件边、类型化输入输出模式，以及有限出口标签集合（如 continue、blocked、arrived、retry、candidate_stop）。

**公式**

```text
$v^{\prime}=\delta(v,l;\,E_{\text{stat}},E_{\text{cond}}).$
```

**白话：**部署时执行当前节点 v 绑定的本地技能，更新运行时状态缓冲 b，产生离散路由标签 l，然后按静态边与条件边确定性地转移到下一个节点 v′。图固定，路径随观测变化。

**从输入到输出的操作步骤**

1. **初始化：从零先验合成初始图**：在 r=0 轮，仅依据技能库 $\mathcal{S}$ 的中性 API 签名合成初始策略图 $G_{0}$，不依赖任何导航经验。
2. **离线 rollout 与失败感知上下文路由**：在训练批次 $B_{r}$ 上运行当前图，收集失败丰富的轨迹 $T_{r}$。利用图的静态依赖结构把轨迹投影成三种角色视图：Coordinator 看跨 episode 失败模式统计与节点级归因；子图智能体只看触及自己子图的执行片段；Checkpoint 智能体看每个出口处成功/失败条件化的边界观测量分布 $D_{m,e}^{+}$ 与 $D_{m,e}^{-}$。
3. **双向契约协商修订图**：每个子图由类型化契约 $k_{m}=\bigl(I_{m},O_{m},X_{m},\Phi_{m}\bigr)$ 约束。协商分三阶段：Coordinator 自顶向下选定单一失败焦点并委派 1–2 个直接相关子图；子图智能体与 Checkpoint 智能体自底向上提出结构化变更请求（新增导出观测量、请求上游进度输入、请求新出口标签与根级恢复转移）；Coordinator 裁决、协调并做静态验证（模式有效性、类型化数据流闭合、Stop 前安全门控、防坍缩守卫）。
4. **配对筛选与 Pareto 门控**：每轮产生 K 个候选图，在 $B_{r}$ 上与当前图做配对锦标赛，只有通过严格训练非回归门控的最佳候选才进入验证。在留出选择集 $D_{\text{dev}}$ 上按 $\operatorname{ParetoAccept}(q_{r},q^{\star})$ 对 $q=(\text{SR},\text{SPL},-\text{NE},-\text{WallTime})$ 做单调、成本感知的晋升判断。所有智能体只消费训练轨迹，验证集与测试集轨迹从不暴露给任何智能体。
5. **部署：冻结图上的无智能体推理**：部署时 $G^{\star}$ 冻结，轻量本地执行器维护活跃节点 v 与类型化运行时状态缓冲 b，调用绑定的本地技能（基于冻结的 SimpleVLN 骨干），按路由标签确定性转移。全程只用单目 RGB 与局部里程计，零在线规划智能体调用。

> **贯穿例子：一次“门口堵塞”episode 在图上的执行**
>
> 假设指令是“走到厨房”，机器人走到一个狭窄门口。执行器在 Cruise 子图中反复调用前进技能，但里程计显示位移很小——这触发 stall 检测，路由标签变为 blocked，控制流进入 Recover 子图，执行有界障碍逃逸；逃出后回到 Cruise。若在岔路口动作概率边际很小（论文 Fig. 4b 的例子中 $m=0.06$），则触发 Consensus 探测分支，而 Recover 分支保持休眠。到达目标附近时，Arrive & Stop 子图检查完成证据（如地标条件）后才允许触发不可逆的物理 Stop。整个过程中图拓扑不变，只有被触发的分支在动，且没有任何在线智能体被调用。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：在 Habitat 模拟器的 R2R-CE 与 RxR-CE 完整 Val-Unseen 划分上评测。离线图学习使用 R2R-CE 训练划分的约 5%，多智能体骨干为 GPT-6 Astra（高推理强度），部署时底层运动执行使用冻结的 SimpleVLN（默认 9B，另有 4B 变体）。RxR 结果由 R2R 上学到的冻结图直接零样本迁移，不使用任何 RxR 数据。

*R2R-CE 与 RxR-CE Val-Unseen 主结果（数字均取自论文 Table 1）*

| 方法 | R2R SR | R2R SPL | R2R NE | RxR SR | RxR SPL | RxR NE |
| --- | --- | --- | --- | --- | --- | --- |
| SimpleVLN（端到端训练模型） | 76.7 | 72.6 | 3.29 | 80.1 | 69.9 | 2.51 |
| NavHarness（在线 agentic） | 79.0 | 66.6 | 3.27 | 82.5 | 64.7 | 2.42 |
| AgentVLN-3B（在线 agentic） | 67.2 | 64.7 | 3.88 | 69.5 | 61.3 | 3.92 |
| A2G（本文，零在线智能体调用） | 82.1 | 73.9 | 2.31 | 84.2 | 71.7 | 2.19 |

数字解读：在 R2R-CE Val-Unseen 上，A2G 达到 82.1% SR、73.9% SPL、2.31 m NE、88.2% OSR，且推理时零在线智能体调用。相比其底层冻结的 SimpleVLN 基线（76.7% SR），提升来自纯图级编排而非权重更新。相比在线 agentic 方法中表现最好的 NavHarness（79.0% SR），A2G 在 SR 与 SPL 上更高，同时完全消除了在线智能体 deliberation。RxR-CE 上零样本迁移得到 84.2% SR、71.7% SPL、2.19 m NE、73.8% nDTW，论文称其超过所有先前的单目 VLN 方法。

> **读数字前先看条件**
>
> 这些数字有几个前提：A2G 只接收单目 S.RGB，局部里程计仅用于图的 stall/进度检测器；离线图学习用了 R2R-CE 训练划分的约 5%；RxR 结果是零样本迁移而非在 RxR 上训练或修订图；底层 SimpleVLN 权重全程冻结。此外，Table 1 中部分对比方法使用全景、深度等更丰富观测，跨行比较时观测条件并不完全对齐。

> **证据：**[证据 S1] [证据 S2] 支持“A2G 在零在线智能体调用下取得 82.1% SR 并超过所有先前方法”这一主结果主张。

*部署效率对比（数字取自论文 Table 3）*

| 方法 | 在线调用次数 | 每 episode token | 编排延迟 (ms) | Wall (s) / 相对基线 |
| --- | --- | --- | --- | --- |
| NavHarness | – | 581k | – | – |
| Online Agentic (Sync) | 10.7 | 191k | 6,200 | 66.8 (1.51×) |
| Online Agentic (Async) | 3.9 | 155k | – | 79.1 (1.79×) |
| VLN Only | 0 | 0 | 9.0 | 69.7 (1.00×) |
| A2G | 0 | 0 (2.6k 摊销) | 9.6 | 83.2 (1.19×) |

效率解读：在线 agentic 系统在部署时付出显著开销——NavGPT-3 的 planner-only 配置需要 10.7 次规划调用、每次决策 6,200 ms 延迟、每 episode 191k tokens；NavHarness 每 R2R-CE episode 消耗 581k tokens。A2G 把多智能体推理移到离线后，在线调用为 0、在线 token 为 0，控制面决策延迟降到 9.6–9.9 ms，与独立 VLN 执行的 9.0 ms 本地开销相当。整个离线图演化一次性消耗 4.79M tokens，摊销到 R2R-CE Val-Unseen 为每 episode 2.6k tokens，论文称比在线 agentic 对手低 60×–223×。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **VLN Only（独立冻结 SimpleVLN，无图）** ｜ 状态：已报告
  - 设置：Table 2 第一行，Routing ✗、Negot. ✗、Multi-agent ✗
  - 结果：NE 3.29，OSR 84.1，SR 76.7，SPL 72.6
  - 判断：作为下界基线，说明纯底层模型缺少编排时的表现。
- **Single-Agent 修订** ｜ 状态：已报告
  - 设置：Routing ✗、Negot. ✗、Multi-agent ✗（单智能体修订）
  - 结果：NE 3.51，OSR 73.1，SR 69.1，SPL 62.5
  - 判断：去掉依赖感知的信用分配后 SR 下降 11.4–13.0 点，说明全局失败摘要会混淆运动错误、过早退出与停止阈值。
- **Initial graph（未精炼的初始图）** ｜ 状态：已报告
  - 设置：Routing ✗、Negot. ✗、Multi-agent ✓
  - 结果：NE 3.41，OSR 73.5，SR 69.4，SPL 63.1
  - 判断：从零先验合成的初始图低于独立 VLN 基线，说明图需要离线演化才能发挥作用。
- **Negotiation（有协商、无路由）** ｜ 状态：已报告
  - 设置：Routing ✗、Negot. ✓、Multi-agent ✓
  - 结果：NE 3.35，OSR 75.1，SR 70.7，SPL 64.0
  - 判断：仅加协商仍远低于完整 A2G，说明失败感知路由是主要贡献之一。
- **Routing（有路由、无协商）** ｜ 状态：已报告
  - 设置：Routing ✓、Negot. ✗、Multi-agent ✓
  - 结果：NE 2.63，OSR 84.7，SR 79.6，SPL 72.3
  - 判断：禁用自底向上反提案后 SR 下降 2.5 点，因为 Checkpoint 智能体无法请求缺失的进度观测量或恢复分支，局部错误会跨阶段累积。
- **A2G-4B** ｜ 状态：已报告
  - 设置：Routing ✓、Negot. ✓、Multi-agent ✓，底层 SimpleVLN-4B
  - 结果：NE 2.51，OSR 83.4，SR 80.6，SPL 73.9
  - 判断：4B 骨干下仍达 80.6% SR，说明图捕获的决策逻辑对骨干规模不敏感。
- **A2G-9B（完整方法）** ｜ 状态：已报告
  - 设置：Routing ✓、Negot. ✓、Multi-agent ✓，底层 SimpleVLN-9B
  - 结果：NE 2.31，OSR 88.2，SR 82.1，SPL 73.9
  - 判断：完整配置取得最佳 SR 与 NE。
- **离线演化轮次与跨骨干迁移分析** ｜ 状态：已报告
  - 设置：Fig. 5：在 SimpleVLN-4B 上从零先验种子 R0 演化到收敛 R8，再零样本迁移到 SimpleVLN-9B
  - 结果：R1 引入不确定性门控共识（67.3% → 76.8% SR），R2 通过晋升门控拒绝一个错误候选，R3–R7 校准恢复与停止至 80.9% SR / 73.4% SPL，R8 收敛；冻结的 4B 编译图零样本迁移到 9B 直接达到 82.1% SR
  - 判断：图捕获的是骨干无关的决策逻辑，无需重新演化即可跨模型规模迁移。
- **真实世界部署（Unitree G1）** ｜ 状态：材料缺失
  - 设置：Fig. 6：纯仿真编译的冻结图直接部署到 Unitree G1 人形机器人，无真实世界图重协商
  - 结果：两个任务（客厅到阳台、走廊到厨房）均完成导航并准确停止；论文未报告定量成功率或多次试验统计
  - 判断：定性展示了零样本真实世界迁移与响应性，但材料未提供可核对的定量指标。

分析：消融表呈现清晰的层次。独立 VLN 基线 76.7% SR，未精炼初始图反而降到 69.4%，说明“有图”不等于“图好”；单智能体修订 69.1% 与仅协商 70.7% 都远低于完整方法，论文把差距归因于失败归因歧义——全局失败摘要会混淆运动错误、过早退出与停止阈值。路由是主要贡献（79.6% SR），协商提供额外 2.5 点（82.1% vs 79.6%），其机制是 Checkpoint 智能体能向上请求缺失的进度观测量或恢复分支。4B 与 9B 的对比（80.6% vs 82.1%）说明图逻辑跨骨干规模可迁移。

**论文自述局限与未覆盖部分**

- 论文在 Discussion 中自述：涉及开放式人类对话、动态目标重协商或新工具组合的场景，仍可能需要测试时推理；作者提出“compile-and-escalate”作为未来方向。
- 论文未报告真实世界部署的定量成功率或多次试验统计，Fig. 6 为定性展示。
- 论文未报告离线演化各轮次的完整 token 分解，只给出总离线迭代 token 4.79M 与摊销值 2.6k/episode。
- 论文未报告图规模（节点数、子图数）或静态验证失败率等实现细节。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 自适应导航不一定需要测试时的在线规划智能体：把共享决策逻辑离线编译成冻结策略图，部署时零智能体调用仍能自适应。
- 仅用 R2R-CE 训练划分的约 5%，A2G 在单目 R2R-CE Val-Unseen 上达到 82.1% SR，超过所有先前方法，且零在线规划智能体调用。
- 冻结图零样本迁移到 RxR-CE Val-Unseen 达到 84.2% SR。
- 失败感知上下文路由与双向契约协商是图质量的主要来源；去掉路由 SR 下降 11.4–13.0 点，去掉协商下降 2.5 点。
- 图捕获的决策逻辑跨骨干规模可迁移（4B 编译图零样本用于 9B 达 82.1% SR），并定性迁移到 Unitree G1 人形机器人。

**结论成立的条件**

- 底层 VLN 骨干（SimpleVLN）权重冻结，A2G 只改编排层；结论不涉及重训感知或运动模型。
- 观测条件为单目 S.RGB 加局部里程计（里程计仅用于 stall/进度检测）。
- 离线图学习使用 R2R-CE 训练划分的约 5%，多智能体骨干为 GPT-6 Astra。
- RxR 结果是零样本迁移，未使用任何 RxR 数据或图修订。
- 效率数字（0 在线调用、9.6 ms 编排延迟、1.19× wall time）来自 R2R-CE Val-Unseen 的 Table 3 设置。

**仍不确定或未覆盖的部分**

- 真实世界部署只有定性展示，缺少定量成功率与多次试验统计。
- 开放式对话、动态目标重协商、新工具组合等场景是否需要在线推理，论文只作为开放问题提出，未做实验。
- 离线演化的一次性 token 成本（4.79M）在不同任务分布或更大技能库下如何变化，材料未报告。
- 图规模、静态验证失败率、各轮次 token 分解等实现细节未在材料中给出。
- 与使用全景/深度观测的方法对比时，观测条件不完全对齐，跨行比较需谨慎。

> **带走一句话**
>
> A2G 的启示不是“智能体没用”，而是“把可复用的决策逻辑离线编译一次，部署时只付查表成本”——自适应来自图里的条件分支与证据门控，而不是每次 rollout 的在线推理。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** Abstract 第 4 句 — “Using only 5% of the R2R-CE training split, A2G achieves a success rate of \textbf{82.1\%} on monocular R2R-CE Val-Unseen, surpassing all prior methods with \textbf{zero online planning-agent calls}.” 支持：主结果：仅用 5% 训练数据、零在线规划智能体调用下达到 82.1% SR 并超过所有先前方法。
- **[S2]** §4.2 Main Results 第 2 段 — “A2G achieves 82.1% SR, 73.9% SPL, 2.31 m NE, and 88.2% OSR on the full R2R-CE Val-Unseen split, while making zero online agent calls at inference time.” 支持：主结果的具体指标数值与零在线调用条件。
- **[S3]** §1 Introduction 第 2 段 — “Both strategies retain the planning agent at deployment.” 支持：缺口：降低调用频率或异步执行并未移除部署时的规划智能体。
- **[S4]** §1 Introduction 第 3 段 — “while navigation tasks vary, much of their decision logic is shared.” 支持：解决思路的核心观察：决策逻辑跨指令与环境共享，可离线提炼复用。
- **[S5]** §3.1 Problem Formulation 第 1 段 — “the robot outputs a discrete action $a_{t}\in A=\{\text{Stop},\text{Forward},\text{Left},\text{Right}\}$ within a step budget $\text{Step}_{\max}$ to reach the target region.” 支持：任务设定：离散动作空间与步数预算。
- **[S6]** §3.2 Navigation as Policy Graph Execution 第 1 段 — “At deployment, a lightweight local executor traverses ${G}$ from Start to End purely by evaluating skill outputs and edge mappings, yielding zero online agent calls.” 支持：方法：部署时由轻量本地执行器遍历冻结图，零在线智能体调用。
- **[S7]** §3.3 Failure-Aware Context Routing 第 1 段 — “Feeding raw full-episode logs to a monolithic single-agent reviser conflates these causes and leads to indiscriminate, regressive edits.” 支持：消融分析：单智能体修订的失败归因歧义导致退化性编辑。
- **[S8]** §4.3 Ablation Study 第 2 段 — “Removing dependency-aware credit assignment—via either w/o Context Routing or Single-Agent revision—degrades SR by 11.4–13.0 points, as global failure summaries conflate motion errors, premature exits, and stopping thresholds.” 支持：消融结论：失败感知路由是主要贡献，去掉后 SR 下降 11.4–13.0 点。
- **[S9]** §4.3 Ablation Study 第 2 段 — “Likewise, disabling upward counter-proposals (w/o Contract Negotiation) drops SR by 2.5 points, since the Checkpoint agent cannot request missing progress observables or recovery branches, allowing unresolved local errors to accumulate across stages.” 支持：消融结论：双向契约协商贡献 2.5 点 SR，机制是向上请求缺失观测量或恢复分支。
- **[S10]** §4.2 Main Results 第 3 段 — “Without any task-specific adaptation, A2G attains 84.2% SR, 71.7% SPL, 2.19 m NE, and 73.8% nDTW, surpassing all prior monocular VLN methods” 支持：主结果：RxR-CE 零样本迁移达到 84.2% SR。
- **[S11]** §4.3 Q3 第 2 段 — “By shifting multi-agent reasoning offline into a frozen policy graph, A2G eliminates online agent calls (0 calls, 0 online tokens) and cuts control-plane decision latency by over 600 $\times$ to 9.6–9.9 ms—matching the 9.0 ms local overhead of standalone VLN execution.” 支持：效率结果：零在线调用、零在线 token，编排延迟降到 9.6–9.9 ms。
- **[S12]** §4.3 Offline Evolution and Cross-Backbone Transfer 段 — “transferring this frozen 4B-compiled graph zero-shot to SimpleVLN-9B requires no re-evolution and directly attains 82.1% SR on R2R-CE.” 支持：分析：图捕获骨干无关的决策逻辑，可跨模型规模零样本迁移。
- **[S13]** §5 Conclusion and Discussion 第 2 段 — “scenarios involving open-ended human dialogue, dynamic goal renegotiation, or novel tool composition will likely still benefit from test-time deliberation.” 支持：论文自述局限：开放式对话、动态目标重协商、新工具组合仍可能需要测试时推理。
- **[S14]** §4.1 Experimental Setup 第 3 段 — “At deployment, A2G executes the frozen policy graph locally with zero online agent calls, invoking a frozen pretrained VLN model based on SimpleVLN (Hong et al., 2026) for low-level motion execution.” 支持：实验条件：部署时底层运动执行使用冻结的 SimpleVLN 模型。
- **[S15]** §4.1 Experimental Setup 第 2 段 — “where an episode succeeds if STOP is triggered within 3 m of the goal within 500 steps.” 支持：成功标准：500 步内于目标 3 m 内触发 STOP。

**论文自述局限**

- 论文在 Discussion 中自述：涉及开放式人类对话、动态目标重协商或新工具组合的场景，仍可能需要测试时推理；作者提出“compile-and-escalate”作为未来方向。
- 真实世界部署（Unitree G1）只有定性展示，材料未报告定量成功率或多次试验统计。
- 材料未报告图规模（节点数、子图数）、静态验证失败率或离线演化各轮次的 token 分解。
- 材料未报告与使用全景/深度观测方法在观测条件对齐后的对比实验。

**建议后续验证**

- 在真实世界部署中报告多次试验的定量成功率、SPL 与失败模式分布，以验证定性展示的可重复性。
- 在开放式对话、动态目标重协商或新工具组合场景下测试冻结图的表现，并验证“compile-and-escalate”混合范式的收益。
- 在更大技能库或不同任务分布下测量离线演化的一次性 token 成本与收敛轮次，检验 4.79M tokens 成本的可扩展性。
- 报告图规模、静态验证失败率与各轮次 token 分解，以便复现离线编译流程。
- 在观测条件对齐（同为单目 S.RGB）的前提下与全景/深度方法做受控对比，分离观测优势与编排优势。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49133/fig-01.png)

*图 1：Figure 1 : Overview of A2G. Top: Using 5% of R2R-CE training episodes, A2G compiles shared decision logic offline into a frozen policy graph $G^{\star}$ for zero-call adaptive execution (stall recovery, probing, and arrival gating). Bottom: A2G reaches 82.1% SR on R2R-CE and 84.2% zero-shot on RxR-CE while cutting tokens by 60 $\times$ –223 $\times$ (0 online, 2.6k amortized offline) and control latency by $>600\times$ . ｜ 出处：https://arxiv.org/html/2612.49133v1/fig1.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49133/fig-02.png)

*图 2：Figure 2 : Overview of the A2G framework. (a) Failure-Aware Context Routing routes failure and execution evidence along graph dependencies into role-scoped views for the Coordinator, Subgraph, and Checkpoint agents. (b) Bidirectional Contract Negotiation combines top-down delegation, bottom-up counter-proposals, and static verification with frozen VLN weights. (c) Offline Screening & Selection evolves a zero-prior graph into a frozen policy graph via paired screening and Pareto gating. (d) Online Agent-Free Inference executes locally over monocular RGB and odometry with zero agent calls, transferring directly to a Unitree G1 robot. ｜ 出处：https://arxiv.org/html/2612.49133v1/fig2.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49133/fig-03.png)

*图 3：Figure 3 : Qualitative rollout and evolved policy graph $G^{\star}$ . (a) On an unseen R2R-CE Habitat episode, VLN-Only drifts onto a wrong path, whereas A2G triggers Blocked Recovery at the platform edge, resolves ambiguity via Consensus Probe , and stops at the goal. (b) Frozen for agent-free execution, $G^{\star}$ coordinates four stages ( Localise , Cruise , Recover , and Arrive & Stop ) with deterministic feedback and stop-gating loops. ｜ 出处：https://arxiv.org/html/2612.49133v1/fig5.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49133/fig-04.png)

*图 4：Figure 4 : Dynamic execution paths on the same frozen policy graph $G^{\star}$ across distinct R2R-CE failure modes. Complementary to Fig. 3 (which triggers both branches), $G^{\star}$ selectively activates only the required branch at test time with zero online agent calls: (a) Doorway Blockage Escape (Ep.982): VLN-Only stalls in the doorway (474 collisions, NE 6.95 m), whereas $G^{\star}$ fires the III $\cdot$ RECOVER loop twice (steps 33 & 41) while leaving Consensus dormant, reaching the goal at NE 1.15 m (100% SPL). (b) Ambiguous Hallway Fork (Ep.1209): VLN-Only turns down the wrong corridor (NE 11.53 m), whereas $G^{\star}$ triggers the II $\cdot$ Consensus probe at step 21 (action margin $m=0.06$ ) with zero recovery calls, arriving at NE 0.50 m. ｜ 出处：https://arxiv.org/html/2612.49133v1/fig6.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49133/fig-05.png)

*图 5：Figure 6 : Zero-shot real-world deployment of A2G on a Unitree G1 humanoid robot. Compiled purely in simulation from 5% of R2R-CE training episodes, the frozen policy graph $G^{\star}$ transfers directly to unseen indoor home-like layouts. (a) The robot walks past the table and sofa, executes the required left turn, and stops accurately at the balcony. (b) The robot navigates past the kitchen island into the narrow aisle and terminates cleanly beside the target pot on the left countertop. ｜ 出处：https://arxiv.org/html/2612.49133v1/fig4.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
