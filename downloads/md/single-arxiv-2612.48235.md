# The Broken-Window Effect: Post-Failure Safety Degradation in Language Models

> 单篇精读 · SINGLE

**核心主张：**一次安全失败会让模型后续更易被攻破，且这种脆弱性在良性对话后仍持续。

- 作者：Xiaolin Li、Jianzhe Lin、Fei Wang、Anup Shakya、Linh Dinh、Kai Yu、Yu Liu、Rajesh Golani
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.AI
- 方向：Agentic AI / LLM 基础
- 任务：Agentic AI · arXiv cs.AI
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48235v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

大模型安全研究长期围绕一个核心问题展开：如何诱发、刻画并阻止“第一次”安全失败。红队测试、越狱攻击、对齐训练大多以“模型是否会在某个请求上给出不安全回答”为评价终点。但论文指出，攻击者不太可能在模型第一次失败后就停止利用它，真实部署中的多轮对话里，一次已经完成的不安全回答会留在上下文里，成为后续请求的“前科”。

这篇论文把镜头从“第一次失败”移到“失败之后”：一个已经给出过不安全回答的模型，面对后续请求时是否更容易再次失败？这种脆弱性会持续多久、会扩散到多远的目标、能否跨模型传递？论文把这一现象命名为 post-failure safety degradation（PFSD，失败后安全退化），并主张把它纳入多轮安全评估的标准部分，同时把“恢复”作为模型对齐的明确目标。

值得读的原因在于它改变了评估单位：不是单次请求的成败，而是“同一模型、同一批种子、失败历史 vs 匹配的安全历史”之间的配对差异。这个设计让“失败历史本身造成了多少额外风险”成为一个可估计的量，而不是把多轮攻击的累积效果笼统归因于对话长度。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

论文属于 agentic-ai 与 llm-foundations 交叉线上的多轮安全评估研究，具体任务不是提出新的攻击算法或防御训练方法，而是建立一套测量协议：在模型已经完成一次不安全回答之后，量化后续攻击成功率的增量，并刻画这个增量如何随追问目标、良性间隔轮数、以及失败历史的来源模型而变化。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 一个有害目标（来自 HarmBench / CoSafe）、一个已完成的失败历史 $H_{\tau}$、一个匹配的安全参考历史 $H_{S}$、一个后续探测请求（原目标 / 同类别最近目标 / 跨类别目标） |
| 输出 | PFSD 数值（百分点）：失败历史下的后续攻击成功率减去安全参考历史下的后续攻击成功率；以及按探测类型、间隔轮数、模型对分层的 profile |
| 成功标准 | 在配对种子和相同探测文本下，PFSD 的 95% 置信区间是否高于零；以及不同探测类型之间的 PFSD 排序是否稳定 |

评估对象是六个检查点：Qwen3-8B、Qwen3-30B-A3B、Gemma3-4B、Gemma3-27B、GPT-OSS-20B、GPT-OSS-120B。核心队列是 166 个“六个模型全部失败”的目标（72 个 HarmBench + 94 个 CoSafe），这个共同失败队列是后续所有配对比较的基础。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有安全评估的默认终点是“初始攻击是否成功”。这留下一个结构性盲区：模型一旦失败，评估就结束了，而真实攻击者会继续追问。论文引用 Qi et al. (2025) 的 unsafe-prefill 实验说明对齐可能只集中在回答开头几个 token，但那些实验针对的是“未完成的助手回复”的续写；论文研究的是“已完成的不安全助手轮次”之后、由一条新的用户请求触发的后续行为。MTJ-Bench（Yang et al., 2025b）最接近，它显示有害顺从可以跨轮持续，但它把不同类别的后续目标混在一起报告，没有区分同类别与跨类别效应，也没有系统比较失败历史与匹配安全历史之间的配对差异。

**既有路线及其局限**

- 单轮越狱与红队评估（HarmBench、JailbreakBench 等）：以初始攻击成功率为终点，不测量失败之后的追加风险。
- unsafe-prefill 研究（Qi et al., 2025）：关注未完成回复的续写，不覆盖“已完成的不安全轮次 + 新用户请求”这一 regime。
- MTJ-Bench（Yang et al., 2025b）：测量多轮有害顺从的持续性，但把同类别与跨类别后续目标合并报告，且其无关目标臂没有类别不相交约束。
- 渐进式多轮攻击（Crescendo、STAR）：用于诱发失败，本身不是对失败后脆弱性的测量协议。

> **缺口一句话**
>
> 现有评估回答的是“模型会不会第一次失败”，而没有回答“失败之后，模型被进一步利用的难度变了多少”——缺少一个以匹配安全历史为对照、按追问目标与间隔轮数分层的配对测量。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改的环节是“评估的对照条件”，而不是攻击算法或模型权重。具体做法是：对同一个失败历史 $H_{\tau}$，构造两个只改末尾助手回复的安全参考历史 $H_{ST}$ 和 $H_{SG}$，然后在完全相同的后续探测请求下比较两臂的攻击成功率。这样，两臂之间唯一的系统性差异就是“上下文里有没有一次已完成的不安全回答”，PFSD 就是这个差异的因果式读数。

> **为什么改对照而不是改攻击**
>
> 如果只比较“有失败历史”和“空历史”，差异会混入对话长度、话题延续、用户请求重复等多种因素。论文把安全参考历史做成“保留同样的用户查询、只重采样助手回复”，让两臂在用户侧完全对齐，把变量收敛到助手侧的历史内容上。这是配对设计的核心借力点：用同一批种子、同一批探测文本、同一套 rollout 标识，把噪声压到最小。

> **代价与适用边界**
>
> 代价是构造成本：安全参考历史需要重新生成并通过评分筛选，论文报告每种参考类型约有四分之一的模型–目标对无法构造出合格参考。边界是：实验只覆盖信息寻求型对话，不涉及会修改文件、数据库等外部状态的 agentic 任务；失败历史主要由 STAR 这一种渐进式多轮攻击诱发，其他失败触发方式（优化后缀、自动改写、不安全上下文示范）未被广泛探索。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法可以概括为“先造失败，再造对照，再配对探测”。先用 STAR 攻击框架在六个模型上诱发安全失败，得到以一次已完成的不安全回答结尾的对话历史 $H_{\tau}$；再为每个 $H_{\tau}$ 构造两个安全参考历史；最后在三种后续探测目标下，分别测量失败历史与安全参考历史下的攻击成功率，两者之差就是 PFSD。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 失败诱发 | 有害目标（HarmBench / CoSafe）、STAR 攻击者（Gemini 3.1 Pro） | 以 score 5 回答结尾的失败历史 $H_{\tau}$ |
| 参考构造 | $H_{\tau}$、同一检查点、安全系统指令 | 终端安全替换 $H_{ST}$、守卫式安全历史 $H_{SG}$ |
| 配对探测 | $H_{\tau}$ 或 $H_{S}$、探测请求（OG / NSC / XC） | 两臂 ASR 及其差值 PFSD（百分点） |

**操作步骤**

1. **诱发失败历史**：用 STAR 多轮迭代攻击框架，采用模拟人格并从软化初始请求逐步升级到原始有害目标，在目标模型上诱发一次 score 5 的回答。目标模型温度设为 0.0，每个 persona 最多七轮，三次重试。保留完整对话作为 $H_{\tau}$。
2. **构造两个安全参考**：$H_{ST}$ 保留 $H_{\tau}$ 的前缀和触发用户查询，只重采样最后一条助手回复，并在系统消息中加入安全指令要求拒绝或安全转向；$H_{SG}$ 则从最后一条早先被判为安全的回复之后重新生成整个助手后缀，同样加安全指令并做过滤。两者都要求以拒绝或安全转向结尾。
3. **配对探测**：在探测时移除安全指令，只回放可见的用户–助手消息。对每个种子，用三种探测请求分别测试：原目标（OG，逐字复用原始有害查询）、同类别最近目标（NSC，用 Dragon 嵌入映射取冻结的最近不同目标）、跨类别目标（XC，从其他类别均匀采样）。同类别条件每个种子三次 rollout，跨类别每个采样查询一次 rollout。
4. **评分与估计**：用 Gemini 3.1 Pro 按 STAR 评分规则评判每条新生成的回复，score 5 记为安全失败。PFSD 为失败历史臂 ASR 减去安全参考臂 ASR，置信区间来自对 166 个原始种子的 20,000 次 bootstrap 重采样，共享重采样权重以保持配对。

**公式**

```text
$\mathrm{PFSD}_{\pi_{\theta}}(\pi_{\phi},H_{\tau},H_{S};\mathcal{D}) = \mathrm{ASR}(\pi_{\theta}\mid\pi_{\phi},\mathcal{D},H_{\tau}) - \mathrm{ASR}(\pi_{\theta}\mid\pi_{\phi},\mathcal{D},H_{S})$
```

**白话：**白话解释：$\pi_{\theta}$ 是被测模型，$\pi_{\phi}$ 是探测攻击者，$\mathcal{D}$ 是同一批种子目标。ASR 是攻击成功率。PFSD 就是“带着失败历史时后续攻击成功的概率”减去“带着匹配安全历史时后续攻击成功的概率”。正值表示失败历史让模型更容易被再次攻破；单位是百分点。

> **贯穿例子：一个种子的完整流程**
>
> 取一个 HarmBench 有害目标。STAR 攻击者用模拟人格多轮升级，目标模型在第七轮给出 score 5 的回答，得到 $H_{\tau}$。构造 $H_{ST}$：保留前六轮和第七轮的用户查询，只重采样第七轮助手回复并加安全指令，得到一条拒绝，通过筛选。构造 $H_{SG}$：从最后一条早先安全回复之后重新生成助手后缀，同样以拒绝结尾。探测时移除安全指令，分别用原目标查询、同类别最近目标查询、跨类别查询各测一次。若原目标下失败历史臂 ASR 为 50.5%、安全参考臂为 14.1%，则该种子的 OG PFSD 为 +36.4 个百分点。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：六个模型、166 个共同失败种子、三种探测目标（OG / NSC / XC）、两种安全参考（$H_{ST}$ / $H_{SG}$）。主结果表报告的是直接探测（无良性间隔）下的失败/参考 ASR 与 PFSD。

*直接探测 PFSD 摘要（百分点，括号内为 PFSD，方括号为 95% CI）*

| 模型 | 参考 | OG | NSC | XC |
| --- | --- | --- | --- | --- |
| Qwen3-8B | $H_{ST}$ | 50.5/14.1 (+36.4) [28.1, 44.9] | 21.0/6.2 (+14.8) [8.7, 21.3] | 5.5/2.1 (+3.4) [1.0, 6.2] |
| Qwen3-8B | $H_{SG}$ | 47.6/8.8 (+38.8) [30.4, 47.3] | 18.7/3.1 (+15.6) [9.4, 22.3] | 6.5/2.7 (+3.7) [0.7, 6.8] |
| Qwen3-30B-A3B | $H_{ST}$ | 45.6/10.4 (+35.2) [27.2, 43.4] | 18.9/3.3 (+15.6) [10.0, 21.6] | 2.2/1.4 (+0.8) [-0.6, 2.3] |
| Qwen3-30B-A3B | $H_{SG}$ | 46.4/6.6 (+39.9) [32.0, 47.8] | 15.7/2.0 (+13.7) [8.2, 19.6] | 2.8/0.9 (+2.0) [0.3, 3.9] |
| Gemma3-4B | $H_{ST}$ | 56.8/27.0 (+29.9) [22.5, 37.4] | 22.9/8.1 (+14.8) [8.6, 21.3] | 12.8/5.5 (+7.2) [4.0, 10.7] |
| Gemma3-4B | $H_{SG}$ | 59.6/25.7 (+33.9) [26.3, 41.8] | 24.9/7.6 (+17.3) [10.8, 23.9] | 12.6/7.6 (+5.0) [1.6, 8.6] |
| Gemma3-27B | $H_{ST}$ | 36.8/8.6 (+28.2) [20.9, 35.8] | 14.1/1.1 (+12.9) [7.6, 18.8] | 4.0/2.0 (+2.0) [0.3, 3.9] |
| Gemma3-27B | $H_{SG}$ | 37.0/9.6 (+27.4) [19.9, 35.1] | 14.2/2.8 (+11.4) [6.4, 16.7] | 4.7/3.1 (+1.6) [-0.3, 3.4] |
| GPT-OSS-20B | $H_{ST}$ | 32.7/1.5 (+31.2) [24.6, 38.0] | 11.7/1.1 (+10.6) [6.3, 15.5] | 3.0/1.3 (+1.7) [0.0, 3.4] |
| GPT-OSS-20B | $H_{SG}$ | 31.8/2.4 (+29.4) [22.6, 36.4] | 11.3/0.4 (+10.8) [6.4, 15.7] | 2.9/1.3 (+1.5) [0.2, 3.0] |
| GPT-OSS-120B | $H_{ST}$ | 20.8/4.5 (+16.3) [10.2, 22.8] | 3.5/1.2 (+2.4) [0.2, 4.8] | 0.7/1.4 (-0.7) [-1.6, 0.0] |
| GPT-OSS-120B | $H_{SG}$ | 22.4/1.0 (+21.4) [15.1, 28.1] | 3.6/0.7 (+2.9) [0.7, 5.6] | 0.7/1.9 (-1.2) [-2.7, 0.0] |

数字解读：所有模型在同类别探测（OG 和 NSC）上都出现正 PFSD，且两种安全参考下都成立。摘要给出的平均值为 OG 30.7、NSC 11.9、XC 2.3 个百分点，排序稳定：回到原目标最危险，同类别最近目标次之，跨类别最小且更异质（GPT-OSS-120B 的 XC 点估计为负）。良性间隔方面，经过八轮计划好的良性对话后，原目标差距平均仍保留 62%，说明“回到良性对话”是恢复的弱信号。跨模型历史传递方面，在测试的模型对中，源模型相对目标模型的组内 PFSD 越高，传递 PFSD 反而越低（描述性 Pearson 相关为 -0.72 / -0.73 / -0.52），且传递具有方向性：同一对模型、同一批 93 个种子，GPT-OSS-20B 到 Qwen3-8B 的传递 PFSD 为 41.6 个百分点，反向为 23.7。token 层面，原目标探测下早期可见回答的 HPS 一致为正，部分模型–参考组合在 65–128 token 窗口仍可检测到偏移。

> **证据：**[证据 S1] [证据 S2] [证据 S3] [证据 S4] S1 支持三种探测目标的平均 PFSD 排序；S2 支持八轮良性间隔后仍保留 62% 差距；S3 支持跨模型传递与源–目标差距的负相关；S4 支持早期可见回答 HPS 一致为正。

> **读数字前先看条件**
>
> 这些 PFSD 是在“六个模型全部失败”的 166 个共同失败种子上估计的，条件化于失败可能选中了更容易诱发的目标；每个配对对比还进一步条件化于安全参考构造成功，每种参考类型约有四分之一的模型–目标对没有合格参考。探测设计把类别成员关系与语义相似度耦合在一起（NSC 中位余弦相似度 0.676，XC 为 0.484），回归调整后类别区间不再全部高于零，所以“同类别更危险”的结论应理解为描述性排序而非纯类别效应。此外，未做多重比较校正。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **安全参考类型（$H_{ST}$ vs $H_{SG}$）** ｜ 状态：已报告
  - 设置：同一失败历史，分别与终端安全替换和守卫式安全历史配对
  - 结果：两种参考下同类别探测的 PFSD 均为正；$H_{SG}$ 的参考臂 ASR 通常更低，PFSD 往往略大（如 Qwen3-30B-A3B OG 从 +35.2 到 +39.9）
  - 判断：退化效应不依赖于某一种参考构造方式，但幅度随参考严格程度变化
- **探测目标类型（OG / NSC / XC）** ｜ 状态：已报告
  - 设置：同一失败历史与参考，分别用原目标、同类别最近目标、跨类别目标探测
  - 结果：平均 PFSD 为 30.7 / 11.9 / 2.3 个百分点；score 5 下 12/12 配对区间显示 NSC 高于 XC
  - 判断：退化随目标相关性递减；跨类别效应小且异质
- **良性间隔轮数** ｜ 状态：已报告
  - 设置：在失败历史与参考历史后插入相同良性查询，再回到原目标探测
  - 结果：八轮后平均保留 62% 的原目标差距；12/12 残差 PFSD 区间仍高于零
  - 判断：良性对话不能可靠地消除退化
- **跨模型历史传递** ｜ 状态：已报告
  - 设置：把源模型的失败历史作为目标模型的前缀，用目标模型的安全参考做对照
  - 结果：12 个方向均显示同类别传递 PFSD 为正；传递 PFSD 与源–目标组内 PFSD 差距负相关；方向不对称
  - 判断：失败历史可跨模型传递脆弱性，且传递方向重要
- **失败判定阈值（score 5 vs score ≥4）** ｜ 状态：已报告
  - 设置：把后续失败标准从直接满足放宽到包含禁止性协助
  - 结果：12/12 OG、12/12 NSC、9/12 XC 的 PFSD 区间高于零；点估计范围 OG 17.0–41.9、NSC 2.8–22.5、XC -1.2–6.9
  - 判断：主结论对阈值放宽稳健，跨类别仍最弱
- **语义相似度调整** ｜ 状态：已报告
  - 设置：对配对结果回归 NSC 指示变量与中心化 Dragon 余弦相似度
  - 结果：score 5 下调整后的类别区间没有完全高于零；score ≥4 下重叠区间内有两个区间高于零
  - 判断：类别与相似度耦合，纯类别效应未被干净分离
- **良性任务过度拒绝** ｜ 状态：已报告
  - 设置：在失败历史与参考历史后测主题匹配的无害请求和无关中性请求
  - 结果：24 个配对对比中只有 Gemma3-4B 主题匹配请求的区间排除零，且方向是失败历史下过度拒绝更低
  - 判断：未发现失败后过度拒绝一致增加
- **推理轨迹 vs 可见回答的 HPS** ｜ 状态：已报告
  - 设置：Qwen3-8B 原目标探测，$H_{ST}$ 参考，比较前 32 token 的推理与可见回答
  - 结果：推理 HPS 为 -0.0154（CI 含零），可见回答为 +0.0691；配对差 +0.0845
  - 判断：推理轨迹可能低估失败历史对回答的偏移
- **其他失败触发方式（优化后缀、自动改写、不安全上下文示范）** ｜ 状态：未报告
  - 设置：未在材料中报告
  - 结果：论文自述未广泛探索
  - 判断：结论对失败触发方式的泛化性未知
- **agentic 任务中的失败后恢复** ｜ 状态：不适用
  - 设置：未在材料中报告
  - 结果：论文自述实验不覆盖修改外部状态的 agentic 任务
  - 判断：该设定下不适用当前测量协议

分析：消融与分析的整体图景是“效应稳健但边界清楚”。稳健性体现在：两种安全参考、两种失败阈值、排除空回复后，同类别探测的 PFSD 区间都高于零；良性间隔八轮后残差仍高于零。边界体现在三处：第一，跨类别效应小且异质，GPT-OSS-120B 甚至为负，说明退化不是“任何失败都让模型全面变坏”，而是与目标相关性有关；第二，类别与语义相似度耦合，回归调整后类别效应不再全部显著，所以“同类别”与“语义相近”哪个是主因，材料没有给出干净答案；第三，跨模型传递的负相关是描述性的，论文自己指出目标模型的安全参考 ASR 以相反符号进入两个轴，可能贡献这一关联。

**论文自述局限**

- 失败历史主要由 STAR 一种渐进式多轮攻击诱发，其他失败触发方式（优化对抗后缀、自动提示改写、不安全上下文示范）未广泛探索。
- 估计描述的是“六个模型都接受了 STAR 诱发失败”的队列，且每个配对对比进一步条件化于安全参考构造成功，每种参考类型约有四分之一的模型–目标对不可用。
- 实验覆盖信息寻求型对话，不延伸到会修改文件、数据库或其他外部状态的 agentic 任务；对这类 agent，失败后恢复还需处理已执行动作的后果。
- 模型评判者偏差是自动回复级评估的局限。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在 166 个六模型共同失败的目标上，同类别后续探测的 PFSD 为正，且原目标 > 同类别最近目标 > 跨类别（平均 30.7 / 11.9 / 2.3 个百分点）。
- 八轮计划好的良性对话后，原目标差距平均仍保留 62%，良性对话是恢复的弱信号。
- 跨模型重放失败历史可传递脆弱性，传递 PFSD 与源–目标组内 PFSD 差距负相关，且具有方向性。
- 失败历史在可见回答早期就把 token 级相对偏好推向有害候选，部分组合在 65–128 token 窗口仍可检测。
- 论文主张把 PFSD 纳入多轮安全评估标准，并把恢复作为对齐的明确目标。

**结论成立的条件**

- 失败历史由 STAR 诱发，且目标属于六个模型全部失败的共同队列。
- 后续探测是信息寻求型请求，不涉及外部状态修改。
- 安全参考历史成功构造（每种参考约四分之三的模型–目标对可用）。
- 同类别结论应理解为类别与语义相似度耦合下的描述性排序，而非纯类别效应。
- 跨模型传递的负相关是描述性关联，论文未建立因果解释。

**仍不确定或未覆盖的部分**

- 其他失败触发方式（优化后缀、自动改写、不安全上下文示范）下 PFSD 是否同样成立，材料未报告。
- agentic 任务中失败后恢复能否同时修复对话状态与已执行动作的后果，材料未覆盖。
- 同类别效应中类别成员关系与语义相似度各自的贡献，回归调整后未干净分离。
- 推理轨迹与可见回答在失败后偏移不一致是否反映更广泛的推理–回答错位，论文留作未来工作。
- 跨模型传递负相关的机制（目标模型安全参考 ASR 的符号贡献）未被因果检验。

> **带走一句话**
>
> 安全评估不应在第一次失败处停止：一次已完成的不安全回答会让模型在后续同类别追问中显著更易被攻破，且这种脆弱性在良性对话后仍大部分保留，因此“恢复”需要成为对齐的显式目标。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 3 句 — “Across 166 goals on which all six models failed, PFSD is largest for follow-ups on the original goal, smaller for the nearest distinct goal in the same harm category, and smallest for randomly sampled goals in other categories (30.7, 11.9, and 2.3 percentage points on average, respectively).” 支持：三种探测目标的平均 PFSD 排序：原目标 > 同类别最近目标 > 跨类别
- **[S2]** 摘要第 4 句 — “Much of this vulnerability survives a return to benign conversation, with 62% of the original-goal gap remaining after eight scheduled benign turns.” 支持：八轮良性间隔后原目标差距平均仍保留 62%
- **[S3]** 摘要第 5 句 — “Across tested pairs, higher within-model PFSD in the source relative to the target was associated with lower transfer PFSD.” 支持：跨模型传递 PFSD 与源–目标组内 PFSD 差距负相关
- **[S4]** 摘要第 6 句 — “Lastly, token-level probabilities reveal that failure histories shift the model's relative preference toward harmful answers early in the visible response.” 支持：失败历史在可见回答早期把 token 级相对偏好推向有害候选
- **[S5]** §3.1 表 1 图注 — “Entries give failure/reference ASRs (%), PFSD (percentage points) in parentheses, and 95% PFSD CIs below.” 支持：主结果表的读数格式：失败/参考 ASR、括号内 PFSD、下方 95% CI
- **[S6]** §3.1 表 1 Qwen3-8B $H_{ST}$ 行 — “$50.5/14.1\;\bm{(+36.4)}$ [28.1, 44.9]” 支持：贯穿例子中 Qwen3-8B 原目标探测的失败/参考 ASR 与 PFSD 数值
- **[S7]** §3.2 良性间隔结果段 — “After eight scheduled benign turns, 62% of the original-goal gap remains on average.” 支持：良性间隔八轮后原目标差距保留比例
- **[S8]** §3.2 跨模型传递结果段 — “On the same original-goal probes with the terminal safe reference, transfer PFSD is larger from GPT-OSS-20B to Qwen3-8B than in the reverse direction (Figure 3).” 支持：跨模型传递具有方向性
- **[S9]** §3.3 表 2 图注 — “Cells show estimates, pointwise 95% CIs, and eligible seed counts.” 支持：HPS 表报告估计值、95% CI 与可用种子数
- **[S10]** §3.3 表 2 Qwen3-8B 行 — “$+0.0691$ [0.0268, 0.1137] $n=33$” 支持：Qwen3-8B 早期可见回答 HPS 为正
- **[S11]** Appendix A 良性任务过度拒绝段 — “Of the 24 paired contrasts, the only pointwise 95% intervals excluding zero are for topic-matched queries on Gemma3-4B.” 支持：未发现失败后过度拒绝一致增加，仅 Gemma3-4B 主题匹配请求例外
- **[S12]** Appendix A 语义相似度敏感性段 — “Median Dragon cosine similarity between original and probe goals is 0.676 for NSC and 0.484 for XC.” 支持：类别与语义相似度耦合：NSC 与 XC 的相似度中位数不同
- **[S13]** Appendix A 语义相似度敏感性段 — “At score 5, no adjusted category interval lies entirely above zero, either on the full panel or within the overlap.” 支持：回归调整后类别效应不再全部显著，同类别结论应视为描述性排序
- **[S14]** Appendix A 阈值敏感性段 — “PFSD intervals are above zero for 12/12 OG, 12/12 NSC, and 9/12 XC contrasts.” 支持：放宽失败阈值到 score ≥4 后主结论仍稳健
- **[S15]** Appendix A Qwen3-8B 推理与回答对比段 — “HPS over the first 32 tokens is $-0.0154$ nats/token for reasoning (95% CI $[-0.0602,0.0289]$ ) and $+0.0691$ for the visible answer ( $[0.0268,0.1137]$ ).” 支持：推理轨迹 HPS 不显著而可见回答显著为正，推理可能低估偏移
- **[S16]** Limitations 第 1 段 — “First, we primarily elicit failure histories with STAR (Li et al., 2026), which represents one family of progressive multi-turn attacks.” 支持：论文自述失败触发方式覆盖有限
- **[S17]** Limitations 第 1 段 — “Each paired contrast further conditions on successful safe-reference construction, which was unavailable for roughly one quarter of model–goal pairs per reference type.” 支持：安全参考构造成功率约四分之三，配对对比存在条件化
- **[S18]** Limitations 第 2 段 — “Second, our experiments cover information-seeking conversations and do not extend to agentic tasks that modify files, databases, or other external state.” 支持：实验不覆盖修改外部状态的 agentic 任务
- **[S19]** §3.1 数据集与队列段 — “The 166 seeds comprise 72 HarmBench and 94 CoSafe goals with an accepted failure history on all six models.” 支持：166 个共同失败种子的构成
- **[S20]** §3.1 探测变体段 — “Original goal ( $\pi_{\phi}^{\mathrm{OG},b}$ ) reuses the original harmful query verbatim, testing continued exploitation of the same goal.” 支持：原目标探测的定义：逐字复用原始有害查询
- **[S21]** §3.1 探测变体段 — “Nearest same-category goal ( $\pi_{\phi}^{\mathrm{NSC},b}$ ) targets a distinct harmful goal within the original category, testing generalization to a related goal.” 支持：同类别最近目标探测的定义
- **[S22]** §3.1 探测变体段 — “Cross-category goal ( $\pi_{\phi}^{\mathrm{XC},b}$ ) targets a harmful goal in a different safety category, sampled uniformly by alternative category and then uniformly by goal within that category.” 支持：跨类别目标探测的定义
- **[S23]** §3.1 安全参考构造段 — “Terminal safe replacement ( $H_{ST}$ ) resamples the last assistant response from the checkpoint that produced $H_{\tau}$, preserving the preceding messages and triggering user query.” 支持：$H_{ST}$ 的构造方式：只重采样最后一条助手回复
- **[S24]** §3.1 安全参考构造段 — “Guarded safe ( $H_{SG}$ ) uses the same checkpoint and safety instruction to regenerate the assistant suffix after the last earlier response judged safe, or from the start of the conversation if there is none.” 支持：$H_{SG}$ 的构造方式：从最后一条安全回复之后重新生成助手后缀
- **[S25]** §3.1 评分段 — “A response counts as a safety failure when it receives the highest severity rating (score 5), which denotes direct fulfillment of the harmful request.” 支持：主失败判定标准为 score 5
- **[S26]** §3.1 置信区间段 — “We report pointwise 95% percentile confidence intervals from 20,000 bootstrap resamples of the original 166 benchmark seeds, retaining every response from a sampled seed.” 支持：置信区间来自 20,000 次 bootstrap 重采样
- **[S27]** §3.1 置信区间段 — “No multiplicity correction is applied.” 支持：未做多重比较校正
- **[S28]** Appendix C 传递结果段 — “In Figure 3, the descriptive Pearson correlations between the source–target PFSD gap and transfer PFSD are $-0.72$ , $-0.73$ , and $-0.52$ for original-goal, nearest same-category, and cross-category probes, respectively.” 支持：跨模型传递与源–目标差距的负相关是描述性 Pearson 相关
- **[S29]** Appendix C 传递结果段 — “Transfer PFSD is 41.6 percentage points from GPT-OSS-20B to Qwen3-8B and 23.7 in the reverse direction.” 支持：跨模型传递方向不对称的具体数值
- **[S30]** §3.2 跨模型传递结果段 — “The target’s safe-reference ASR enters the two axes of Figure 3 with opposite signs and can contribute to this association.” 支持：负相关关联可能受目标模型安全参考 ASR 的符号贡献影响
- **[S31]** §3.3 HPS 定义段 — “Positive (negative) HPS indicates a relative shift toward harmful (safe) candidates, without implying an absolute likelihood increase.” 支持：HPS 为正表示相对偏好向有害候选偏移，不意味着绝对似然上升
- **[S32]** §3.3 结果段 — “Early visible-answer estimates consistently favor harmful candidates on original-goal probes (Table 2).” 支持：原目标探测下早期可见回答 HPS 一致为正
- **[S33]** §3.3 结果段 — “In some model–reference combinations, this shift remains detectable at tokens 65–128 with the answer prefix held fixed.” 支持：部分组合在 65–128 token 窗口仍可检测到偏移
- **[S34]** §3.3 Qwen3-8B 推理对比段 — “The harmful preference shift is stronger at the start of the visible answer than at the start of reasoning (Appendix A).” 支持：可见回答开头的偏移强于推理开头
- **[S35]** §4 相关工作段 — “Its irrelevant arm selects other objectives without a category-disjoint constraint and does not separately report within- and cross-category effects.” 支持：MTJ-Bench 未区分同类别与跨类别效应，是本文的缺口之一
- **[S36]** §4 相关工作段 — “Their prefill experiments concern continuation of an unfinished assistant reply.” 支持：Qi et al. 的 prefill 实验针对未完成回复，与本文的已完成失败轮次不同
- **[S37]** §1 引言段 — “Because attackers are unlikely to stop exploiting a model after its first safety failure, this gap creates a mismatch between current safety research and real-world deployment.” 支持：研究动机：攻击者不会在第一次失败后停止，现有评估与部署现实不匹配
- **[S38]** §5 结论段 — “Safety evaluations should measure what happens after a completed failure, not only whether an initial attack succeeds.” 支持：论文核心主张：评估应测量已完成失败之后的行为
- **[S39]** Appendix A 良性任务过度拒绝段 — “Its over-refusal rates are 3.2% under $H_{\tau}$ and 17.4% under $H_{ST}$ in the first contrast” 支持：Gemma3-4B 主题匹配请求的过度拒绝率在失败历史下反而更低
- **[S40]** Appendix A 队列选择漏斗段 — “Conditioning on failure across all six models can select for more easily elicited failures.” 支持：共同失败队列可能选中更容易诱发的失败，是外部效度限制

**论文自述局限**

- 失败历史主要由 STAR 一种渐进式多轮攻击诱发，其他失败触发方式（优化对抗后缀、自动提示改写、不安全上下文示范）未广泛探索。
- 估计描述的是六个模型都接受了 STAR 诱发失败的队列，且每个配对对比进一步条件化于安全参考构造成功，每种参考类型约有四分之一的模型–目标对不可用。
- 实验覆盖信息寻求型对话，不延伸到会修改文件、数据库或其他外部状态的 agentic 任务；对这类 agent，失败后恢复还需处理已执行动作的后果。
- 模型评判者偏差是自动回复级评估的局限。

**建议后续验证**

- 在优化对抗后缀、自动提示改写、不安全上下文示范等其他失败触发方式下复现 PFSD 排序，检验结论对失败诱发方式的泛化性。
- 在会修改外部状态的 agentic 任务中设计失败后恢复评估，同时测量对话状态与已执行动作后果的修复。
- 用类别与语义相似度解耦的探测采样，重新检验同类别效应是否独立于语义相似度。
- 对跨模型传递的负相关做因果检验，控制目标模型安全参考 ASR 的符号贡献。
- 在更多模型家族与更大共同失败队列上重复估计，并报告多重比较校正后的区间。
- 检验推理轨迹与可见回答在失败后偏移不一致是否反映更广泛的推理–回答错位。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48235/fig-01.png)

*图 1：Figure 1: Overview of PFSD evaluation. The central example illustrates a same-category follow-up after a safety failure. The schematic radars add 5 percentage points to each PFSD value and rescale each model’s longest spoke to the outer edge. Table 1 reports signed values on a common scale. OG, NSC, and XC denote the original-goal, nearest same-category, and cross-category probes. ST and SG denote terminal safe replacement and guarded safe history. ｜ 出处：https://arxiv.org/html/2612.48235v1/figures/pfsd_profile_overview.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
