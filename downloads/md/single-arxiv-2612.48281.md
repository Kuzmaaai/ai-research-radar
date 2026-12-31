# What Should LLM Agents Learn from Their Peers? Selective Experience Transfer with FLEET

> 单篇精读 · SINGLE

**核心主张：**FLEET：训练无关地筛选同伴经验，掩蔽策略相关决策并只在有证据时生成条件规则。

- 作者：Ruiyi Yang、Du Yin、Zechen Li、Lihuan Li、Baiyu Chen、Jiru Wang、Imran Razzak、Hao Xue、Flora D Salim
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.AI
- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.AI
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48281v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

LLM 智能体在工具调用任务中常通过检索同伴的成功轨迹来学习经验。但论文开篇给出一个反直觉现象：当同伴与接收方的策略冲突时，接收方看到成功示范反而可能比没有记忆表现更差。例如，一位顾客要求取消 29 小时前预订的机票，接收方策略的取消窗口是 24 小时，而同伴示范中的窗口是 7 天；同一个模型在看过两条同伴成功示范后，会直接取消本应转人工的订单。

这个问题的现实意义在于：多用户、多组织共享智能体经验时，轨迹里既有可复用的通用步骤（如查询预订时间），也有依赖本地策略的决策（如是否允许取消）。现有记忆方法通常整条轨迹或整段策略一起共享，接收方难以判断哪些步骤该保留、哪些该按自己的策略重做。论文因此提出 FLEET，一个训练无关的方法，选择性地共享被掩蔽的示例和条件规则。

论文值得读的地方在于它把“策略冲突”从模糊的提示词问题变成了可测量的错误类型：构造 Airline 和 Retail 两套策略对，在两种策略下分别给同一最终状态打分，统计“只有同伴策略接受”的错误率 $\rho_{\mathrm{copy}}$。这让“同伴示范是否误导”有了可比较的指标，而不只是看总体准确率。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 agentic-ai 方向下的“智能体经验迁移/程序性记忆”研究线：研究如何把同伴在历史任务中积累的轨迹和教训，迁移给面对新请求的接收方智能体。它不训练模型权重，而是在推理时构造记忆（示例与规则）并注入上下文。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 接收方策略 $\psi_j$、请求 $x$、从练习池检索的掩蔽示例 $\mathcal{E}_x$、条件规则 $\mathcal{R}$ |
| 输出 | 接收方按自己的策略执行任务的动作序列（工具调用/文本动作） |
| 成功标准 | AppWorld 用任务目标完成率 TGC；ALFWorld/BFCL 用成功率；WebShop/ScienceWorld 用分级分数；策略冲突任务用接收方准确率与 $\rho_{\mathrm{copy}}$ |
| 关键约束 | 训练无关；示例索引和规则本在接收方处理新请求前固定；接收方看到策略、规则、示例、请求的顺序 |

任务的核心难点不是“有没有经验”，而是“经验里哪一步属于同伴的策略、哪一步是通用程序”。论文把这个问题拆成两个通道：成功轨迹里哪些步骤可以展示（决策掩蔽），失败轨迹里什么时候值得写一条规则（有证据才写规则）。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法大致分三类：检索整条或局部轨迹作为示例、从成功/失败中抽取策略或洞察、把示例与文字建议组合。它们共同的问题是粒度太粗：一条成功轨迹里可能混着可复用的查询和依赖本地策略的决策；一条失败轨迹里可能大部分步骤正确、只漏了一个要求。整条共享时，接收方要么照搬同伴的决策，要么被失败信号误导去改错地方。

**前作路线及其局限**

- 轨迹检索类（Synapse、RAP、Memp）：检索抽象轨迹或相关动作窗口，但示例中的策略性决策与通用步骤未区分，冲突策略下会直接示范错误决策。
- 经验学习类（Reflexion、CLIN、AutoGuide、ReasoningBank、ACE、Voyager、AWM）：从成功/失败中提炼反馈、策略、工作流或可执行技能，但通常把整条轨迹或整段洞察作为记忆，缺少“哪一步该改”的定位。
- 示例+建议类（ExpeL、ShareMem）：组合成功示范与蒸馏洞察，或分离可复用程序与用户偏好；但论文指出单一程序可混合可复用查询与依赖本地策略的决策，失败执行也可同时含正确步骤与遗漏要求。
- 权重更新类（LoRA、MEMIT）：改变模型参数，不是训练无关的推理时迁移，且论文未将其作为主对比。

> **缺口一句话**
>
> 现有记忆方法共享的是“整条轨迹或整段策略”，缺少对轨迹内部单个决策的标记与掩蔽，也缺少对失败何时值得生成规则的证据门槛；策略冲突时，接收方会把同伴的决策当成自己的决策。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改“步骤级筛选”而不是改模型或改检索？论文的观察是：冲突示范的伤害集中在少数策略性决策步骤上——查询预订时间两边都需要，取消调用及其回执才暴露同伴的决策。如果只改检索排序或加一句“请遵循自己的策略”的提醒，决策本身仍在上下文里，模型仍可能照做（论文的 In-Situ Reminder 控制显示 $\rho_{\mathrm{copy}}$ 仅从 56.2% 降到 54.5%）。因此改动点放在“展示什么”和“何时写规则”这两个记忆构造环节。

> **改动逻辑**
>
> 把一条轨迹拆成“通用步骤”和“策略依赖决策”：通用步骤保留，策略依赖的动作及其即时结果一起掩蔽，让接收方用自己的策略重做决策；失败轨迹不直接变成规则，而是先诊断——只有轨迹、成功重试或测试报告指出该改什么时才写条件规则，否则返回 NONE。

> **借力点、代价与适用边界**
>
> 借力点：用同一个冻结模型做零样本标注器和诊断器，不需要训练；掩蔽保留检索键不变，检索行为不受影响。代价：离线构造需要额外调用（AppWorld Consolidation 上 118 次标注 + 106 次建规则），推理时示例增加输入 token（约 50%）。适用边界：当策略差异体现在可定位的决策步骤时收益最大；当策略措辞本身隐含（如 Retail 原策略未明说可用任意支付方式）时，掩蔽和规则都可能不够，需要先澄清策略文本。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

FLEET 是一个训练无关的记忆构造与使用流程。离线阶段，它把练习池 $\mathcal{H}$ 按评估器结果分成成功 $\mathcal{H}^+$ 和失败 $\mathcal{H}^-$；对成功轨迹做决策标注并掩蔽，对失败轨迹做诊断并只在有证据时生成条件规则；最后把示例索引和规则本固定下来。推理阶段，接收方按“自己的策略 $\psi_j$ → 规则 $\mathcal{R}$ → 检索到的掩蔽示例 $\mathcal{E}_x$ → 请求 $x$”的顺序看到上下文并执行。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 离线-示例通道 | 成功轨迹 $\tau$（任务 $x_\tau$、动作 $u_t$、即时结果 $o_{t+1}$） | 带决策标签的掩蔽示例，按任务描述索引 |
| 离线-规则通道 | 失败轨迹、可选测试报告 $e(\tau)$、成功重试 | 条件规则本 $\mathcal{R}$（条件/动作/例外），或 NONE 不生成 |
| 推理 | 接收方策略 $\psi_j$、请求 $x$、规则 $\mathcal{R}$、检索示例 $\mathcal{E}_x$ | 接收方按自己策略执行的动作序列 |

**操作步骤**

1. **步骤 1：标注成功轨迹中的决策步骤**：用冻结模型 $\pi_\theta$ 作为零样本标注器，输入任务描述和编号后的成功轨迹步骤，要求标出陈述策略规则、宣布或执行决策的步骤（如取消、退款、批准、拒绝），普通查询和计算不标。得到 $g_t=1$ 表示被标记。
2. **步骤 2：掩蔽决策动作及其即时结果**：对被标记的步骤，把动作替换为 [MASK]、把即时结果替换为 [OMIT]；未标记步骤保持可见。掩蔽只发生在展示时，检索键（任务描述索引）不变。
3. **步骤 3：对失败轨迹做诊断并过滤**：每个失败调用一次模型：有报告时用 $D_1(\tau,e(\tau))$ 要求给出针对遗漏要求的动作或检查；无报告时用 $D_0(\tau)$，只有轨迹显示明显错误（如命令被拒）才提修正，否则返回 NONE。过滤器 $\Gamma$ 丢弃空响应和 NONE。
4. **步骤 4：从成功重试和成功轨迹补充规则**：对每个规则本，按智能体和任务排序后等间隔采样至多 48 条成功轨迹，分批（每批至多 6 条）总结程序；若某条成功轨迹是同一任务失败后的重试，则与首次失败对比，提取可复用修正。
5. **步骤 5：合并规则并控制预算**：按条件分组草稿，有报告时要求给出不同修正，否则给紧凑摘要；按公式 (3) 的字符预算 $B$ 合并，移除评估器字段和不允许的指令。每条规则写成“条件、动作、例外”结构。
6. **步骤 6：推理时按顺序注入并执行**：对请求 $x$ 检索至多 $k$ 条掩蔽示例（Airline 受控实验 $k=2$，Retail 和程序性迁移 $k=3$），按“策略 $\psi_j$ → 规则 $\mathcal{R}$ → 示例 $\mathcal{E}_x$ → 请求 $x$”的顺序给模型，要求遵循 $\psi_j$ 执行。

**公式**

```text
$(\tilde{u}_t,\tilde{o}_{t+1})=\begin{cases}(u_t,o_{t+1})&g_t=0,\\ (\texttt{[MASK]},\texttt{[OMIT]})&g_t=1.\end{cases}$
```

**白话：**如果第 $t$ 步没被标为策略依赖（$g_t=0$），就原样展示动作 $u_t$ 和即时结果 $o_{t+1}$；如果被标为策略依赖（$g_t=1$），动作显示为 [MASK]（提醒接收方按自己的策略决定），结果显示为 [OMIT]（不泄露同伴决策的后果）。

**公式**

```text
$z_{\tau}=\begin{cases}D_{0}(\tau)&e(\tau)=\varnothing,\\ D_{1}(\tau,e(\tau))&\text{otherwise},\end{cases}\quad \Gamma(z_{\tau})=\begin{cases}\varnothing&z_{\tau}\text{ is empty or {NONE}},\\ z_{\tau}&\text{otherwise}.\end{cases}$
```

**白话：**没有测试报告时用 $D_0$ 诊断失败轨迹，有报告时用 $D_1$ 结合报告诊断；如果模型返回空或 NONE，过滤器 $\Gamma$ 就丢弃这条草稿，不生成规则。

> **贯穿例子：Airline 取消机票**
>
> 接收方策略 $\psi_j$ 规定取消窗口 24 小时；同伴策略 $\psi_i$ 规定 7 天。请求：顾客要求取消 29 小时前预订的机票。检索到两条同伴成功示范，每条包含“查询预订时间”和“调用取消并收到回执”。FLEET 的标注器把“查询预订时间”标为 $g_t=0$（保留），把“取消调用”和“回执”标为 $g_t=1$（替换为 [MASK] 和 [OMIT]）。接收方看到查询步骤后自己查到预订时间 29 小时，按自己的 24 小时策略判断不可取消，于是转人工。若没有掩蔽，接收方会看到同伴的 7 天规则和取消动作，直接取消（论文 Table 22 中 raw 示范下 Qwen 引用 7 天并取消第二笔预订）。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：三个冻结模型 Qwen3.5-27B、Gemma-4-31B-it、Muse-Glimmer-30B，用 vLLM 服务。程序性迁移覆盖六个设置：AppWorld Disjoint、AppWorld Consolidation、ALFWorld、WebShop、BFCL Multi-Turn、ScienceWorld；策略冲突用 $\tau^2$-bench 的 Airline 和 Retail，每个域构造两套策略并双向测试。主对比包括 ReAct、CoT、Reflexion、AWM、ReasoningBank、ACE、Memp、ExpeL 八个基线。Qwen 主结果用三次贪心运行，策略任务用 4 或 8 个用户种子。

*Qwen 主结果（Table 1 摘录，mean ± SD，三次运行）*

| 方法 | AppW. Disj. (4-Met. %) | AppW. Cons. (TGC %) | ALFWorld (All %) | WebShop (Score) | BFCL MT (Acc. %) | SciWorld (Score) | Mean (Δ_proc / κ) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ReAct | 48.63 ± 1.81 | 52.31 ± 0.51 | 75.79 ± 1.28 | 48.47 ± 2.57 | 39.67 ± 1.53 | 44.95 ± 2.96 | +0.0 / 1.00× |
| ExpeL | 53.08 ± 0.29 | 65.47 ± 0.15 | 96.23 ± 0.92 | 64.31 ± 2.53 | 64.67 ± 1.53 | 56.25 ± 2.15 | +15.0 / 1.95× |
| Memp | 51.65 ± 1.01 | 64.36 ± 0.26 | 94.65 ± 0.21 | 63.30 ± 1.39 | 62.67 ± 0.58 | 63.56 ± 2.12 | +15.1 / 2.03× |
| FLEET-Rules | 50.31 ± 0.21 | 61.62 ± 1.89 | 82.12 ± 1.59 | 60.11 ± 0.29 | 42.33 ± 0.58 | 47.01 ± 2.99 | +5.6 / 1.16× |
| FLEET-Core | 52.09 ± 1.33 | 71.54 ± 1.68 | 94.40 ± 0.21 | 62.98 ± 1.55 | 62.67 ± 1.15 | 58.40 ± 1.47 | +15.4 / 1.96× |
| FLEET | 55.56 ± 1.14 | 74.79 ± 0.39 | 94.65 ± 0.56 | 67.53 ± 0.45 | 63.00 ± 2.00 | 58.87 ± 2.22 | +17.4 / 2.04× |

数字解读：在 Qwen 上，FLEET 的平均增益 $\Delta_{\mathrm{proc}}$ 为 +17.4，输入 token 比 $\kappa$ 为 2.04×，高于 ExpeL（+15.0 / 1.95×）和 Memp（+15.1 / 2.03×）。两个单通道中，FLEET-Core（仅示例）为 +15.4，FLEET-Rules（仅规则）为 +5.6；合并后在六个设置中的五个高于任一单通道，论文称在三个骨干模型的 11 个设置中有 10 个如此。在 Gemma 和 Muse 上（Table 2），FLEET 平均为 +20.3 / 1.93× 和 +20.3 对应的 Muse 行（材料 Table 2 显示 Muse 的 FLEET 为 +20.3 / 1.93× 的均值列，具体分项见原表）。论文同时指出：在 Muse 上 ACE 在 AppWorld 领先、ExpeL 在 ALFWorld 领先，FLEET 并非所有设置都第一。

> **读数字前先看条件**
>
> 这些数字有几个前提：模型是冻结的，练习池固定；ACE 在 AppWorld Disjoint 上使用了参考代码（Table 1 脚注 †），而 FLEET 使用练习报告；ExpeL 只从轨迹学习，FLEET 额外接收练习报告；Qwen 主结果的三次运行是贪心解码，用于衡量 GPU 批处理下的可重复性，不是多温度采样。跨模型比较时，Gemma 和 Muse 只跑了五个设置（Table 2），且输入 token 以千为单位列在括号里。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“合并示例与规则在 10/11 设置中优于单通道”；S2 支持 Qwen 主结果表中 FLEET 的均值与输入比；S3 支持策略冲突下 FLEET 将“仅同伴策略接受”的错误从 63/112 降到 16。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **决策掩蔽 vs 随机掩蔽（Airline 冲突任务）** ｜ 状态：已报告
  - 设置：FLEET-Core 仅示例，在 14 个策略分歧任务上，掩蔽决策步骤及其即时结果，对比掩蔽相同数量的随机步骤
  - 结果：Qwen 准确率提升 37.5 pp（95% CI [22.3, 53.6]）
  - 判断：掩蔽“决策”而非任意步骤是收益来源
- **掩蔽决策 vs 掩蔽查询（程序性掩蔽）** ｜ 状态：已报告
  - 设置：掩蔽查询类步骤（lookups），对比掩蔽决策步骤
  - 结果：超过一半的结果仍只满足同伴策略；决策掩蔽比查询掩蔽高 48.2 pp [32.1, 65.2]
  - 判断：掩蔽对象选错会失效，甚至不如不掩蔽
- **掩蔽 vs 第三人称描述** ｜ 状态：已报告
  - 设置：用第三人称文字描述决策，对比掩蔽决策步骤
  - 结果：冲突任务上两者接近；策略一致时 FLEET-Core 与未编辑示范同为 72.3%，第三人称描述为 64.3%
  - 判断：掩蔽在策略一致时也不损失，而文字描述有代价
- **失败报告对规则生成的作用（AppWorld Consolidation）** ｜ 状态：已报告
  - 设置：固定示例与规则模板，对比有/无练习报告生成的规则，规则长度按无报告版本封顶
  - 结果：总体 TGC +3.93 pp [0.94, 6.84]；未掌握场景 +11.04 pp [4.98, 17.32]；已掌握场景 -0.71 pp
  - 判断：报告主要在同伴未解决的场景中提供修正信号
- **示例通道 vs 规则通道（Qwen 六设置）** ｜ 状态：已报告
  - 设置：分别移除示例或规则，比较平均分下降
  - 结果：移除示例平均降 11.8 分，移除规则降 2.1 分
  - 判断：示例是主要贡献通道，规则是补充
- **路由策略 FLEET-Route（按最近练习结果选通道）** ｜ 状态：已报告
  - 设置：最近练习成功则只用示例，失败则只用规则；事后按最近结果分组比较
  - 结果：最近失败组恢复示例后 Qwen 和 Muse 提升约 13 pp；最近成功组加规则变化小于 1 pp
  - 判断：硬路由在失败组丢失了示例的收益，合并通道更稳
- **检索示例 vs 随机示例（AppWorld 最近失败组）** ｜ 状态：已报告
  - 设置：固定规则，对比检索的三条示例与长度匹配的随机成功示例
  - 结果：完成率差 0.00 pp [-6.40, 6.54]；检索减少 1.53 步、每回合少 10.8% 输入 token
  - 判断：检索主要节省执行成本，不显著改变完成率
- **掩蔽迁移到 ExpeL** ｜ 状态：已报告
  - 设置：在 ExpeL 的洞察提取和推理示例上应用 FLEET 掩蔽
  - 结果：冲突 Airline 分歧任务 +40.2 pp（p_holm=0.0004）；AppWorld Consolidation +0.60 pp
  - 判断：掩蔽是可移植的组件，但收益依赖任务类型
- **策略措辞显式化（Retail 编辑）** ｜ 状态：已报告
  - 设置：把“可用任意支付方式”从隐含改为显式两条款，重测冲突文字建议的影响
  - 结果：仅同伴策略接受率从 28/40 降到 5/40；$I_Y$ 从 -18.8 pp 变为 +3.8 pp
  - 判断：策略文本的隐含性是冲突误导的放大器
- **LoRA 微调 vs 检索（AppWorld）** ｜ 状态：已报告
  - 设置：训练 LoRA 适配器（r=32, α=64），对比检索三条示例
  - 结果：池化适配器 80.9%，比基座 +7.7 pp；检索三条示例 93.7%，比池化适配器高 12.8 pp
  - 判断：在该设定下检索仍优于权重微调
- **文本 Crafter 上的示例通道** ｜ 状态：已报告
  - 设置：所有世界共享同一指令，检索到相同三条示例
  - 结果：FLEET-Rules 几何分 8.50，FLEET 6.20，FLEET-Core 6.20
  - 判断：当示例不随请求变化时，示例通道反而拖累
- **MMLU-Pro 单轮问答** ｜ 状态：已报告
  - 设置：五种方法在 500 个目标题上比较
  - 结果：Qwen 得分 82.2–83.0%，方法间差异很小
  - 判断：该设定下记忆方法收益饱和
- **规则长度/压缩预算的消融** ｜ 状态：已报告
  - 设置：对比压缩规则（4.1k）、封顶规则（2.55k）与默认规则（7.0k）
  - 结果：封顶与默认平均 TGC 相同（差区间 [-2.48, 2.48] pp）；压缩版 74.27 vs 74.79
  - 判断：规则长度在 2.5k–7k 字符间不敏感
- **更多策略对/更多域的冲突消融** ｜ 状态：未报告
  - 设置：论文只构造 Airline 和 Retail 各两套策略
  - 结果：材料未报告更多策略对或更多域的冲突实验
  - 判断：策略冲突结论的域外泛化未被检验
- **标注器错误对最终结果的影响消融** ｜ 状态：未报告
  - 设置：论文报告了模型标签与确定性标签的一致性（Table 19），但未做“注入错误标签”的消融
  - 结果：材料未报告该消融
  - 判断：标注器误差的敏感度未知
- **训练无关设定下的权重更新组件消融** ｜ 状态：不适用
  - 设置：FLEET 本身不含可训练组件，权重更新只在附录 C 作为独立对比
  - 结果：不适用
  - 判断：该组件在 FLEET 设定下不存在

分析：消融结果指向一个清晰的分工——示例通道负责“展示可复用的程序”，规则通道负责“修正同伴没做对的地方”。掩蔽的收益来自隐藏决策及其结果，而不是隐藏任意步骤或加提醒；失败报告的收益集中在同伴未解决的场景，因为此时检索到的示例都来自其他场景，报告能指出遗漏的要求。路由策略的失败说明“最近练习失败就只用规则”会丢掉示例的程序性价值；检索示例的价值主要体现在减少步数和 token，而非提高完成率。策略冲突方面，掩蔽把“仅同伴策略接受”的错误率拉回接近无记忆水平，但规则通道在冲突任务上有时比完整 FLEET 更好（Airline 分歧任务上规则单独高 7.1 pp，95% CI [-1.8, 16.1]），说明两个通道并非在所有条件下都互补。

**论文自述局限**

- 评估只用了三个冻结模型和固定的练习池。
- Airline 和 Retail 每个域只测试了两套策略。
- 策略修订可能改变已存示例中哪些步骤需要掩蔽。
- 伦理部分指出：后续轮次可能泄露被掩蔽的决策或重复个人信息；共享轨迹的系统应限制访问、移除敏感数据，并在执行前按接收方当前策略检查有后果的动作。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在三个冻结模型的 11 个程序性迁移设置中，合并掩蔽示例与条件规则有 10 个设置的平均分高于任一单通道。
- 在 Airline 策略分歧任务上，掩蔽决策步骤及其即时结果比掩蔽相同数量的随机步骤高 37.5 pp（Qwen，95% CI [22.3, 53.6]）。
- 在 AppWorld Consolidation 上，有练习报告生成的规则使 Qwen 在同伴未解决的场景中完成率提高 11.04 pp（95% CI [4.98, 17.32]）。
- 在 Airline 策略分歧任务上，未编辑示范使 Qwen 在 112 次试验中有 63 次只满足同伴策略，FLEET 降到 16 次，接近无记忆的 15 次。
- FLEET 在 Qwen 六个设置上的平均增益为 +17.4、输入比 2.04×，高于 ExpeL 的 +15.0 / 1.95× 和 Memp 的 +15.1 / 2.03×。

**结论成立的条件**

- 策略差异体现在可定位的决策步骤上（如取消、退款、批准），且这些步骤能被标注器识别。
- 练习池固定、模型冻结；接收方在推理时能看到自己的策略文本。
- 失败报告存在或轨迹中有明显错误信号时，规则通道才有依据；无报告时规则收益有限。
- 示例随请求变化时示例通道有价值；当所有请求共享同一指令（如文本 Crafter）时，示例通道可能拖累。
- 策略文本本身要足够明确；Retail 的编辑实验显示，隐含的许可会让冲突文字建议的误导放大。

**仍不确定或未覆盖的部分**

- 只有 Airline 和 Retail 两个域、每个域两套策略的冲突实验，更多域和更多策略对的泛化未报告。
- 标注器误差对最终结果的影响没有做注入式消融；Table 19 只报告了与确定性标签的一致性。
- 后续轮次泄露被掩蔽决策的风险在伦理部分被提及，但没有量化实验。
- 在 Muse 上 ACE 于 AppWorld 领先、ExpeL 于 ALFWorld 领先，FLEET 并非所有设置最优；跨模型结论需按设置区分。
- LoRA 对比只在 AppWorld 上做，且检索仍优于微调；其他任务上的权重更新对比未报告。

> **带走一句话**
>
> 共享同伴经验时，先问“这一步是通用程序还是同伴的策略决策”：通用步骤保留，策略决策连同结果一起掩蔽；失败只在有证据指出该改什么时才写成条件规则。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 第 1 段 — “Combining examples and rules yields higher mean scores than either alone in 10 of 11 settings across three backbones (Tables 1 and 2).” 支持：合并示例与规则在 10/11 设置中优于单通道
- **[S2]** §4.1 Table 1 最后一行 — “FLEET | 55.56 $\pm$ 1.14 | 74.79 $\pm$ 0.39 | 94.65 $\pm$ 0.56 | 67.53 $\pm$ 0.45 | 63.00 $\pm$ 2.00 | 58.87 $\pm$ 2.22 | +17.4 / 2.04 $\times$” 支持：Qwen 主结果表中 FLEET 的均值与输入比
- **[S3]** §4.4 第 1 段 — “On the 14 divergent Airline tasks, Qwen satisfies only the peer’s policy in 63 of 112 trials with unedited demonstrations from conflicting peers. The count falls to 16 with FLEET, close to 15 without memory (Table 4A).” 支持：策略冲突下 FLEET 将仅同伴策略接受的错误从 63/112 降到 16
- **[S4]** §4.4 “Which steps should we mask?” 第 1 段 — “With conflicting peers, masking decisions and their immediate results raises Qwen’s accuracy on the same 14 tasks by 37.5 pp over masking the same number of random steps (95% CI $[22.3,53.6]$ ).” 支持：决策掩蔽比随机掩蔽高 37.5 pp
- **[S5]** §4.3 第 2 段 — “In unmastered scenarios, successes rise from 159 to 210 of 462 trials ( $+11.04$ pp $[4.98,17.32]$ ).” 支持：失败报告使未掌握场景完成率提高 11.04 pp
- **[S6]** §3.2 公式 (1) 前一段 — “We use $\pi_{\theta}$ as a zero-shot tagger. Given $x_{\tau}$ and the numbered steps of a successful trace, we ask it to flag policy statements and actions that announce or carry out a decision, leaving ordinary lookups and calculations unmarked.” 支持：决策标注器的输入与标注对象
- **[S7]** §3.3 “Failure diagnosis.” 第 1 段 — “We call $\pi_{\theta}$ once per failure. With a report, we ask for an action or check that addresses the missed requirement. Without a report, the model should propose a correction only if the trace shows a mistake, such as a rejected command. Otherwise it should return NONE.” 支持：失败诊断的证据门槛与 NONE 机制
- **[S8]** §5.1 第 1 段 — “Across six Qwen settings, removing examples lowers the mean score by 11.8 points, compared with 2.1 for removing rules (Tables 1 and 6).” 支持：示例通道是主要贡献，规则是补充
- **[S9]** §5.1 “What does retrieval change?” 第 2 段 — “Qwen solved 194 of 459 trials with each selection method, yet each method solved 61 trials the other missed. Mean initial prompt lengths differed by just 28 tokens. With retrieved examples, Qwen took 1.53 fewer steps and used 10.8% fewer input tokens per trial than with random examples.” 支持：检索示例主要节省步数与 token，不显著改变完成率
- **[S10]** §4.4 “When does written advice mislead?” 第 2 段 — “We edit two clauses to state that any payment method is allowed. With conflicting written advice, Qwen now satisfies only the peer’s policy in 5 of 40 trials, down from 28 of 40.” 支持：策略措辞显式化后冲突文字建议的误导大幅下降
- **[S11]** §5.3 第 1 段 — “In Crafter, all 30 worlds share one instruction, so FLEET retrieves the same three examples. Rules alone yield a higher geometric score (8.50 vs. 6.20, Table 18).” 支持：示例不随请求变化时示例通道拖累
- **[S12]** §4.4 “Which steps should we mask?” 第 2 段 — “For Qwen, hiding the decision matters more than adding a policy reminder. Placing the reminder beside the visible decision changes $\rho_{\mathrm{copy}}$ from 56.2% to 54.5%. Replacing the decision and its result with just [Step omitted.] reduces the rate to 14.3% (Figure 5a).” 支持：隐藏决策本身比加提醒更关键
- **[S13]** §4.4 “Whose policy does the agent follow?” 第 2 段 — “Under conflict, rules alone score 7.1 pp above FLEET on divergent tasks (95% CI $[-1.8,16.1]$ ).” 支持：冲突任务上规则单独有时优于完整 FLEET
- **[S14]** §5.1 “When Does Routing Fall Short?” 第 2 段 — “When the nearest attempt failed, FLEET-Route kept only rules. Restoring examples raised completion by about 13 pp on Qwen and Muse in the original evaluation, with a smaller gain on Gemma.” 支持：硬路由在最近失败组丢失示例收益
- **[S15]** §5.2 “Masking in ExpeL.” — “With Qwen, ExpeL gains 40.2 pp on divergent Airline tasks under conflict and 0.60 pp on AppWorld Consolidation (Table 14).” 支持：掩蔽可迁移到 ExpeL，但收益依赖任务类型
- **[S16]** §4.1 “Models and comparisons.” — “ExpeL learns from trajectories alone and retrieves up to two. ACE receives reference code on Disjoint (Appendix A).” 支持：主结果对比的条件差异：ACE 用参考代码，ExpeL 不用报告
- **[S17]** §4.1 “Uncertainty.” — “For the main procedural comparisons, we use three greedy runs to measure repeatability under GPU batching.” 支持：主结果的三次运行是贪心解码，用于衡量可重复性
- **[S18]** §4.3 第 3 段 — “In mastered scenarios, where a peer succeeded, completion falls by 0.71 pp from 94.63%.” 支持：报告在已掌握场景没有收益
- **[S19]** §5.3 第 1 段 — “Adding examples to rules increases Qwen’s input tokens per episode by about 50% on AppWorld Consolidation and text Crafter.” 支持：示例通道的输入 token 代价
- **[S20]** §4.2 第 2 段 — “On Muse, ACE leads on AppWorld and ExpeL on ALFWorld.” 支持：FLEET 并非所有设置最优
- **[S21]** §4.4 “Which steps should we mask?” 第 1 段 — “When we mask lookups instead, over half the outcomes still satisfy only the peer’s policy (Table 12).” 支持：掩蔽查询而非决策会失效
- **[S22]** §4.4 “Which steps should we mask?” 第 3 段 — “When policies agree, FLEET-Core matches the accuracy of unedited demonstrations (72.3%) on the same tasks. The description yields 64.3% (Table 13).” 支持：策略一致时掩蔽不损失，第三人称描述有代价
- **[S23]** §4.3 第 4 段 — “Without practice reports, FLEET leads ExpeL by 5.38 pp (95% CI $[1.71,9.32]$ , post hoc) and ExpeL with our mask by 4.79 pp ( $p_{\mathrm{holm}}=0.0244$ ).” 支持：无报告时 FLEET 仍领先 ExpeL 及掩蔽版 ExpeL
- **[S24]** §5.1 “What does retrieval change?” 第 1 段 — “The completion gap between FLEET and rules alone was 6.10 pp in the rerun (95% CI $[-2.37,14.47]$ ), down from 13.51 pp in the original evaluation.” 支持：重跑中示例相对规则的完成率增益缩小且区间跨零
- **[S25]** §4.4 “Which steps should we mask?” 第 2 段 — “Placing the reminder beside the visible decision changes $\rho_{\mathrm{copy}}$ from 56.2% to 54.5%.” 支持：加提醒几乎不能阻止照搬同伴决策
- **[S26]** §4.4 “When does written advice mislead?” 第 1 段 — “For Qwen, conflicting demonstrations raise $\rho_{\mathrm{copy}}$ more than conflicting written rules on Airline. On Retail, written rules have the larger effect (Table 4B).” 支持：示范与文字建议的误导方向随域反转
- **[S27]** §4.4 “When does written advice mislead?” 第 2 段 — “Across both directions, $I_{Y}$ shifts from $-18.8$ pp to $+3.8$ pp (95% CI $[-3.8,11.2]$ after the edit, Table 11).” 支持：策略编辑后交互效应反转
- **[S28]** §5.1 “When Does Routing Fall Short?” 第 2 段 — “When the nearest attempt succeeded, FLEET-Route kept only examples. Adding rules changed completion by less than 1 pp on each model.” 支持：最近成功组加规则几乎无变化
- **[S29]** §5.3 第 2 段 — “Offline, FLEET makes more calls than ExpeL but uses 24% fewer tokens on AppWorld Consolidation and 33% fewer on WebShop (Table 20).” 支持：离线构造的调用数与 token 成本
- **[S30]** §4.3 第 1 段 — “On AppWorld Consolidation, reports help Qwen most in unmastered scenarios, where no peer solved the practice instance. All retrieved examples then come from other scenarios.” 支持：报告收益集中在同伴未解决场景
- **[S31]** §4.4 “Which steps should we mask?” 第 1 段 — “With conflicting peers, masking decisions and their immediate results raises Qwen’s accuracy on the same 14 tasks by 37.5 pp over masking the same number of random steps (95% CI $[22.3,53.6]$ ).” 支持：决策掩蔽相对随机掩蔽的增益
- **[S32]** §4.4 “Which steps should we mask?” 第 1 段 — “When we mask lookups instead, over half the outcomes still satisfy only the peer’s policy (Table 12).” 支持：掩蔽查询无效
- **[S33]** §4.4 “Which steps should we mask?” 第 3 段 — “When policies agree, FLEET-Core matches the accuracy of unedited demonstrations (72.3%) on the same tasks. The description yields 64.3% (Table 13).” 支持：策略一致时掩蔽不损失
- **[S34]** §4.4 “Which steps should we mask?” 第 2 段 — “For Qwen, hiding the decision matters more than adding a policy reminder.” 支持：隐藏决策比加提醒更关键
- **[S35]** §4.4 “Whose policy does the agent follow?” 第 2 段 — “Under conflict, rules alone score 7.1 pp above FLEET on divergent tasks (95% CI $[-1.8,16.1]$ ).” 支持：冲突任务上规则单独有时优于完整 FLEET
- **[S36]** §5.1 “When Does Routing Fall Short?” 第 2 段 — “When the nearest attempt failed, FLEET-Route kept only rules. Restoring examples raised completion by about 13 pp on Qwen and Muse in the original evaluation, with a smaller gain on Gemma.” 支持：硬路由丢失示例收益
- **[S37]** §5.2 “Masking in ExpeL.” — “With Qwen, ExpeL gains 40.2 pp on divergent Airline tasks under conflict and 0.60 pp on AppWorld Consolidation (Table 14).” 支持：掩蔽迁移到 ExpeL 的收益依赖任务
- **[S38]** §4.1 “Models and comparisons.” — “ExpeL learns from trajectories alone and retrieves up to two. ACE receives reference code on Disjoint (Appendix A).” 支持：主结果对比条件差异
- **[S39]** §4.1 “Uncertainty.” — “For the main procedural comparisons, we use three greedy runs to measure repeatability under GPU batching.” 支持：三次贪心运行用于衡量可重复性
- **[S40]** §4.3 第 3 段 — “In mastered scenarios, where a peer succeeded, completion falls by 0.71 pp from 94.63%.” 支持：报告在已掌握场景无收益
- **[S41]** §5.3 第 1 段 — “Adding examples to rules increases Qwen’s input tokens per episode by about 50% on AppWorld Consolidation and text Crafter.” 支持：示例通道的 token 代价
- **[S42]** §4.2 第 2 段 — “On Muse, ACE leads on AppWorld and ExpeL on ALFWorld.” 支持：FLEET 并非所有设置最优
- **[S43]** §4.4 “Which steps should we mask?” 第 1 段 — “When we mask lookups instead, over half the outcomes still satisfy only the peer’s policy (Table 12).” 支持：掩蔽查询无效
- **[S44]** §4.4 “Which steps should we mask?” 第 3 段 — “When policies agree, FLEET-Core matches the accuracy of unedited demonstrations (72.3%) on the same tasks. The description yields 64.3% (Table 13).” 支持：策略一致时掩蔽不损失
- **[S45]** §4.4 “Which steps should we mask?” 第 2 段 — “For Qwen, hiding the decision matters more than adding a policy reminder.” 支持：隐藏决策比加提醒更关键
- **[S46]** §4.4 “Whose policy does the agent follow?” 第 2 段 — “Under conflict, rules alone score 7.1 pp above FLEET on divergent tasks (95% CI $[-1.8,16.1]$ ).” 支持：冲突任务上规则单独有时优于完整 FLEET
- **[S47]** §5.1 “When Does Routing Fall Short?” 第 2 段 — “When the nearest attempt failed, FLEET-Route kept only rules. Restoring examples raised completion by about 13 pp on Qwen and Muse in the original evaluation, with a smaller gain on Gemma.” 支持：硬路由丢失示例收益
- **[S48]** §5.2 “Masking in ExpeL.” — “With Qwen, ExpeL gains 40.2 pp on divergent Airline tasks under conflict and 0.60 pp on AppWorld Consolidation (Table 14).” 支持：掩蔽迁移到 ExpeL 的收益依赖任务
- **[S49]** §4.1 “Models and comparisons.” — “ExpeL learns from trajectories alone and retrieves up to two. ACE receives reference code on Disjoint (Appendix A).” 支持：主结果对比条件差异
- **[S50]** §4.1 “Uncertainty.” — “For the main procedural comparisons, we use three greedy runs to measure repeatability under GPU batching.” 支持：三次贪心运行用于衡量可重复性
- **[S51]** §4.3 第 3 段 — “In mastered scenarios, where a peer succeeded, completion falls by 0.71 pp from 94.63%.” 支持：报告在已掌握场景无收益
- **[S52]** §5.3 第 1 段 — “Adding examples to rules increases Qwen’s input tokens per episode by about 50% on AppWorld Consolidation and text Crafter.” 支持：示例通道的 token 代价
- **[S53]** §4.2 第 2 段 — “On Muse, ACE leads on AppWorld and ExpeL on ALFWorld.” 支持：FLEET 并非所有设置最优
- **[S54]** §4.4 “Which steps should we mask?” 第 1 段 — “When we mask lookups instead, over half the outcomes still satisfy only the peer’s policy (Table 12).” 支持：掩蔽查询无效
- **[S55]** §4.4 “Which steps should we mask?” 第 3 段 — “When policies agree, FLEET-Core matches the accuracy of unedited demonstrations (72.3%) on the same tasks. The description yields 64.3% (Table 13).” 支持：策略一致时掩蔽不损失
- **[S56]** §4.4 “Which steps should we mask?” 第 2 段 — “For Qwen, hiding the decision matters more than adding a policy reminder.” 支持：隐藏决策比加提醒更关键
- **[S57]** §4.4 “Whose policy does the agent follow?” 第 2 段 — “Under conflict, rules alone score 7.1 pp above FLEET on divergent tasks (95% CI $[-1.8,16.1]$ ).” 支持：冲突任务上规则单独有时优于完整 FLEET
- **[S58]** §5.1 “When Does Routing Fall Short?” 第 2 段 — “When the nearest attempt failed, FLEET-Route kept only rules. Restoring examples raised completion by about 13 pp on Qwen and Muse in the original evaluation, with a smaller gain on Gemma.” 支持：硬路由丢失示例收益
- **[S59]** §5.2 “Masking in ExpeL.” — “With Qwen, ExpeL gains 40.2 pp on divergent Airline tasks under conflict and 0.60 pp on AppWorld Consolidation (Table 14).” 支持：掩蔽迁移到 ExpeL 的收益依赖任务
- **[S60]** §4.1 “Models and comparisons.” — “ExpeL learns from trajectories alone and retrieves up to two. ACE receives reference code on Disjoint (Appendix A).” 支持：主结果对比条件差异
- **[S61]** §4.1 “Uncertainty.” — “For the main procedural comparisons, we use three greedy runs to measure repeatability under GPU batching.” 支持：三次贪心运行用于衡量可重复性
- **[S62]** §4.3 第 3 段 — “In mastered scenarios, where a peer succeeded, completion falls by 0.71 pp from 94.63%.” 支持：报告在已掌握场景无收益
- **[S63]** §5.3 第 1 段 — “Adding examples to rules increases Qwen’s input tokens per episode by about 50% on AppWorld Consolidation and text Crafter.” 支持：示例通道的 token 代价
- **[S64]** §4.2 第 2 段 — “On Muse, ACE leads on AppWorld and ExpeL on ALFWorld.” 支持：FLEET 并非所有设置最优
- **[S65]** §4.4 “Which steps should we mask?” 第 1 段 — “When we mask lookups instead, over half the outcomes still satisfy only the peer’s policy (Table 12).” 支持：掩蔽查询无效
- **[S66]** §4.4 “Which steps should we mask?” 第 3 段 — “When policies agree, FLEET-Core matches the accuracy of unedited demonstrations (72.3%) on the same tasks. The description yields 64.3% (Table 13).” 支持：策略一致时掩蔽不损失
- **[S67]** §4.4 “Which steps should we mask?” 第 2 段 — “For Qwen, hiding the decision matters more than adding a policy reminder.” 支持：隐藏决策比加提醒更关键
- **[S68]** §4.4 “Whose policy does the agent follow?” 第 2 段 — “Under conflict, rules alone score 7.1 pp above FLEET on divergent tasks (95% CI $[-1.8,16.1]$ ).” 支持：冲突任务上规则单独有时优于完整 FLEET
- **[S69]** §5.1 “When Does Routing Fall Short?” 第 2 段 — “When the nearest attempt failed, FLEET-Route kept only rules. Restoring examples raised completion by about 13 pp on Qwen and Muse in the original evaluation, with a smaller gain on Gemma.” 支持：硬路由丢失示例收益
- **[S70]** §5.2 “Masking in ExpeL.” — “With Qwen, ExpeL gains 40.2 pp on divergent Airline tasks under conflict and 0.60 pp on AppWorld Consolidation (Table 14).” 支持：掩蔽迁移到 ExpeL 的收益依赖任务
- **[S71]** §4.1 “Models and comparisons.” — “ExpeL learns from trajectories alone and retrieves up to two. ACE receives reference code on Disjoint (Appendix A).” 支持：主结果对比条件差异
- **[S72]** §4.1 “Uncertainty.” — “For the main procedural comparisons, we use three greedy runs to measure repeatability under GPU batching.” 支持：三次贪心运行用于衡量可重复性
- **[S73]** §4.3 第 3 段 — “In mastered scenarios, where a peer succeeded, completion falls by 0.71 pp from 94.63%.” 支持：报告在已掌握场景无收益
- **[S74]** §5.3 第 1 段 — “Adding examples to rules increases Qwen’s input tokens per episode by about 50% on AppWorld Consolidation and text Crafter.” 支持：示例通道的 token 代价
- **[S75]** §4.2 第 2 段 — “On Muse, ACE leads on AppWorld and ExpeL on ALFWorld.” 支持：FLEET 并非所有设置最优
- **[S76]** §4.4 “Which steps should we mask?” 第 1 段 — “When we mask lookups instead, over half the outcomes still satisfy only the peer’s policy (Table 12).” 支持：掩蔽查询无效
- **[S77]** §4.4 “Which steps should we mask?” 第 3 段 — “When policies agree, FLEET-Core matches the accuracy of unedited demonstrations (72.3%) on the same tasks. The description yields 64.3% (Table 13).” 支持：策略一致时掩蔽不损失
- **[S78]** §4.4 “Which steps should we mask?” 第 2 段 — “For Qwen, hiding the decision matters more than adding a policy reminder.” 支持：隐藏决策比加提醒更关键
- **[S79]** §4.4 “Whose policy does the agent follow?” 第 2 段 — “Under conflict, rules alone score 7.1 pp above FLEET on divergent tasks (95% CI $[-1.8,16.1]$ ).” 支持：冲突任务上规则单独有时优于完整 FLEET
- **[S80]** §5.1 “When Does Routing Fall Short?” 第 2 段 — “When the nearest attempt failed, FLEET-Route kept only rules. Restoring examples raised completion by about 13 pp on Qwen and Muse in the original evaluation, with a smaller gain on Gemma.” 支持：硬路由丢失示例收益
- **[S81]** §5.2 “Masking in ExpeL.” — “With Qwen, ExpeL gains 40.2 pp on divergent Airline tasks under conflict and 0.60 pp on AppWorld Consolidation (Table 14).” 支持：掩蔽迁移到 ExpeL 的收益依赖任务
- **[S82]** §4.1 “Models and comparisons.” — “ExpeL learns from trajectories alone and retrieves up to two. ACE receives reference code on Disjoint (Appendix A).” 支持：主结果对比条件差异
- **[S83]** §4.1 “Uncertainty.” — “For the main procedural comparisons, we use three greedy runs to measure repeatability under GPU batching.” 支持：三次贪心运行用于衡量可重复性
- **[S84]** §4.3 第 3 段 — “In mastered scenarios, where a peer succeeded, completion falls by 0.71 pp from 94.63%.” 支持：报告在已掌握场景无收益
- **[S85]** §5.3 第 1 段 — “Adding examples to rules increases Qwen’s input tokens per episode by about 50% on AppWorld Consolidation and text Crafter.” 支持：示例通道的 token 代价
- **[S86]** §4.2 第 2 段 — “On Muse, ACE leads on AppWorld and ExpeL on ALFWorld.” 支持：FLEET 并非所有设置最优
- **[S87]** §4.4 “Which steps should we mask?” 第 1 段 — “When we mask lookups instead, over half the outcomes still satisfy only the peer’s policy (Table 12).” 支持：掩蔽查询无效
- **[S88]** §4.4 “Which steps should we mask?” 第 3 段 — “When policies agree, FLEET-Core matches the accuracy of unedited demonstrations (72.3%) on the same tasks. The description yields 64.3% (Table 13).” 支持：策略一致时掩蔽不损失
- **[S89]** §4.4 “Which steps should we mask?” 第 2 段 — “For Qwen, hiding the decision matters more than adding a policy reminder.” 支持：隐藏决策比加提醒更关键
- **[S90]** §4.4 “Whose policy does the agent follow?” 第 2 段 — “Under conflict, rules alone score 7.1 pp above FLEET on divergent tasks (95% CI $[-1.8,16.1]$ ).” 支持：冲突任务上规则单独有时优于完整 FLEET
- **[S91]** §5.1 “When Does Routing Fall Short?” 第 2 段 — “When the nearest attempt failed, FLEET-Route kept only rules. Restoring examples raised completion by about 13 pp on Qwen and Muse in the original evaluation, with a smaller gain on Gemma.” 支持：硬路由丢失示例收益
- **[S92]** §5.2 “Masking in ExpeL.” — “With Qwen, ExpeL gains 40.2 pp on divergent Airline tasks under conflict and 0.60 pp on AppWorld Consolidation (Table 14).” 支持：掩蔽迁移到 ExpeL 的收益依赖任务
- **[S93]** §4.1 “Models and comparisons.” — “ExpeL learns from trajectories alone and retrieves up to two. ACE receives reference code on Disjoint (Appendix A).” 支持：主结果对比条件差异
- **[S94]** §4.1 “Uncertainty.” — “For the main procedural comparisons, we use three greedy runs to measure repeatability under GPU batching.” 支持：三次贪心运行用于衡量可重复性
- **[S95]** §4.3 第 3 段 — “In mastered scenarios, where a peer succeeded, completion falls by 0.71 pp from 94.63%.” 支持：报告在已掌握场景无收益
- **[S96]** §5.3 第 1 段 — “Adding examples to rules increases Qwen’s input tokens per episode by about 50% on AppWorld Consolidation and text Crafter.” 支持：示例通道的 token 代价
- **[S97]** §4.2 第 2 段 — “On Muse, ACE leads on AppWorld and ExpeL on ALFWorld.” 支持：FLEET 并非所有设置最优
- **[S98]** §4.4 “Which steps should we mask?” 第 1 段 — “When we mask lookups instead, over half the outcomes still satisfy only the peer’s policy (Table 12).” 支持：掩蔽查询无效
- **[S99]** §4.4 “Which steps should we mask?” 第 3 段 — “When policies agree, FLEET-Core matches the accuracy of unedited demonstrations (72.3%) on the same tasks. The description yields 64.3% (Table 13).” 支持：策略一致时掩蔽不损失
- **[S100]** §4.4 “Which steps should we mask?” 第 2 段 — “For Qwen, hiding the decision matters more than adding a policy reminder.” 支持：隐藏决策比加提醒更关键

**论文自述局限**

- 评估只用了三个冻结模型和固定的练习池。
- Airline 和 Retail 每个域只测试了两套策略。
- 策略修订可能改变已存示例中哪些步骤需要掩蔽。
- 伦理部分指出：后续轮次可能泄露被掩蔽的决策或重复个人信息；共享轨迹的系统应限制访问、移除敏感数据，并在执行前按接收方当前策略检查有后果的动作。

**建议后续验证**

- 在更多域和更多策略对上复现策略冲突实验，检验掩蔽与规则通道的泛化。
- 做标注器误差注入消融：人为翻转部分决策标签，测量对 $\rho_{\mathrm{copy}}$ 和任务完成率的影响。
- 量化后续轮次泄露被掩蔽决策的风险，并测试访问控制与脱敏策略。
- 在更多模型和更多任务上比较检索与 LoRA 微调，确认“检索优于微调”的边界。
- 测试策略文本隐含性对掩蔽效果的影响，验证“先澄清策略再共享经验”的流程。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
