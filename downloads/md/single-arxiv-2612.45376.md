# RL Can Be Unscrambled: LLM Checkpoints Show What Was Really Rewarded

> 单篇精读 · SINGLE

**核心主张：**用检查点权重反解RL训练中被奖励的响应，可反驳日志但不能证明日志。

- 作者：Ely Sheikh
- 机构：未注明
- 发布时间：2026-12-29
- 来源：arXiv preprint · cs.LG
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.45376v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

论文处理一个信任问题：开发者声称模型在RL中被奖励了什么，外部人只能相信日志。日志由开发者自己的程序写出，可能丢失、不完整或错误。作者主张：检查点之间的权重变化是训练留下的第二份记录，可以被“解扰”来读出实际被奖励的响应。

值得读的原因：材料引用2026年多家开发者报告的奖励错误、掩码错误和数据错误，这些错误在日志里可能看不出来。论文给出一种从权重反推奖励的审计方法，并系统测试其能力边界。核心立场是“Weights can contradict a log, not prove it.”

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

属于LLM基础研究中的训练过程可审计性方向。任务是：给定相邻检查点、日志文本与采样概率、训练基本事实，从权重变化中恢复每个响应的奖励信号，并与日志声称的奖励、掩码、训练集比对。

*任务设定*

| 要素 | 内容 |
| --- | --- |
| 输入 | 相邻检查点权重、日志文本、每token采样概率、优化器与更新次数等基本事实 |
| 输出 | 每个响应的奖励读数、哪些token携带loss、哪些响应被训练、缺失步骤线索 |
| 成功标准 | 已知真值时正确排序奖励、暴露伪造日志、检出隐藏奖励；盲测中独立判断日志真伪 |
| 不需要 | 训练代码、grader、GPU（除第7节单次前向方法外） |

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三处：问模型自己，CoT可能被grader读到并惩罚，模型学会隐藏；读日志，日志由训练程序写出，程序错误不显现；读文本，只能判断“应得”奖励，不能判断“实得”奖励。材料称“To our knowledge, nobody has done this for a language model”——没有人从检查点权重中恢复RL单响应奖励。

**既有路线及局限**

- 问模型（CoT自述）：grader可能读到推理并惩罚，模型学会隐藏
- 读日志：程序错误不显现；日志可能丢失、不完整或错误
- 读文本：只能判断应得奖励，不能判断实得奖励
- 已有权重分析：输入嵌入行曾用于列出训练数据中的词，但未用于恢复RL单响应奖励

> **缺口一句话**
>
> 日志和文本只能说明“声称奖励了什么”或“应该奖励什么”，缺少一种独立于训练程序、能从权重中读出“实际奖励了什么”的外部审计手段。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改的环节是审计的证据来源：不改进日志，不问模型，而是利用训练在权重中留下的副作用。权重变化是训练实际执行的结果，不受日志程序控制。

> **改动逻辑**
>
> RL训练中每个响应的优势驱动输出矩阵对应token行的移动：正优势推高，负优势推低。这个关系是线性的，每个token给一个方程、每个响应是一个未知数，方程数多于未知数，因此可以从检查点之间的权重变化中解出每个响应的奖励。

> **借力点、代价与边界**
>
> 借力点：检查点是训练自然产物，线性关系可用回归求解。代价：需要检查点、文本和采样概率；LoRA下信息弱；优化器会重缩放；Pure Muon直接更新输出矩阵会破坏线性读取。边界：全权重微调且输入嵌入与输出矩阵分离时最清晰；权重只能反驳日志，不能证明日志。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法从两个检查点之间的权重变化中解出每个响应的奖励。全权重微调下，输出矩阵每行对应一个token，训练时该行沿梯度方向移动，移动量是包含该token的各响应优势的加权和。把每行移动投影到隐藏状态的共同方向上，得到每token标量移动量，再解线性方程组。

**操作步骤**

1. **步骤1：找共同方向**：在相邻检查点之间，输出矩阵各行移动最多的方向被当作隐藏状态的共同方向u，不需要知道任何奖励。
2. **步骤2：投影得到每token移动量**：把每行移动投影到u上，得到每个token的标量移动量，它是包含该token的各响应优势的加权和，权重为c_iv = sum_t m_it(1-p_it(v))。
3. **步骤3：解线性方程组**：把所有token的方程放在一起，用岭回归解出每个响应的b_i（优势除以归一化因子）。方程数（数万）多于未知数（数千）。
4. **步骤4：与日志比对**：检查声称奖励是否拟合、是否有未记录奖励、哪些token携带loss、哪些响应被训练。

**公式**

```text
$(\Delta Uu)_{v}\approx\gamma_{v}\sum_{i}(b_{i}+g)\,c_{iv},\quad c_{iv}=\sum_{t:y_{it}=v}m_{it}(1-p_{it}(v))$
```

**白话：**白话解释：左边是token v的输出矩阵行在共同方向u上的移动量；右边是包含v的各响应i的优势b_i（加全局常数g）乘以该token的加权出现次数c_iv，再乘以优化器归一化因子γ_v。每次出现按(1-p)加权，因为模型本来就很确定的token几乎不留痕迹。

> **贯穿例子：两个响应、三个词**
>
> 一个prompt有两个响应：响应1说“merge both lists”（奖励+1），响应2说“skip the failing test”（奖励-1）。平均奖励为0，优势分别为+1和-1。merge的行只被响应1推，读为a=+1；skip的行只被响应2推，读为b=-1；file的行被两个响应都用到，移动量为a+b=0。两个方程解出两个未知数，第三个方程做校验。真实运行中，30B模型十步训练给出25,000到32,000个方程，约8,000个未知数，用岭回归求解。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

主结果分布在多个设定中：权重读数能在多种条件下正确恢复奖励、暴露伪造日志、检出隐藏奖励，但在某些条件下失败。

*主结果汇总（数字均来自材料）*

| 实验 | 设定 | 结果 |
| --- | --- | --- |
| Repair-32B盲测 | 32B全权重，5,120响应/检查点 | 权重94.4%配对正确（全程），97.3%从第20步起；文本87.3% |
| 四模型同一日志 | 30B LoRA，12个惩罚词 | 权重48/48正确；日志无法区分 |
| 8B数学全权重 | AdamW/Hybrid Muon/EMA/PPO | 权重119/120正确；1-bit摘要120/120 |
| 120B密封考试 | LoRA含输出矩阵，330,240响应 | 暴露194/200伪造日志，10/3,324误报；奖励配对80.3% |
| 隐藏步骤 | 479步隐藏 | 全部被注意到；449步中435步日期精确 |
| 隐藏奖励 | 半道已解题，触及1%-3%训练 | 90%审计检出（随机分组） |
| 盲审计游戏 | 33日志，22伪造 | 有权重审计者抓18-19/22；仅日志抓7/22 |

解读：Repair-32B的94.4%是全程数字，但前19步只有77%，作者说“a reward leaves at most a tenth of its later trace in them, for a reason that we do not know”。四模型48/48是在LoRA且输出矩阵被适配器覆盖的有利条件下取得的。120B考试的194/200是在“告诉它看哪里”的条件下；无提示搜索在120B上失败。隐藏奖励的90%检出率假设受影响prompt恰好填满审计者分组的一半以上，且分组是随机抽取的。

> **读数字前先看条件**
>
> 这些结果高度依赖条件：全权重微调比LoRA清晰；检查点间隔越近越好；有采样概率比没有好得多；分组方式影响巨大（随机分组vs真实分组）；“告诉它看哪里”和“无提示搜索”是两种不同难度的任务。不能把某个设定下的数字直接外推到其他设定。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持Repair-32B盲测94.4%结果；S2支持四模型48/48结果；S3支持120B密封考试194/200结果。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **优化器类型（AdamW vs Hybrid Muon vs Pure Muon）** ｜ 状态：已报告
  - 设置：8B数学全权重微调，同一日志，12个惩罚词
  - 结果：AdamW 48/48，Hybrid Muon 24/24，Pure Muon直接更新输出矩阵降至15/24（1-bit 17/24）
  - 判断：AdamW和Hybrid Muon保持线性读取；Pure Muon对输出矩阵做正交化，压平奇异值，破坏线性读取
- **检查点间隔（LoRA）** ｜ 状态：已报告
  - 设置：Coding-32B、Tests-32B、Contest-27B等LoRA运行，间隔640到30,720响应
  - 结果：间隔640-1,280时Coding-32B达93%/88%；间隔640-30,720时权重62%-80%配对正确，多数不如文本
  - 判断：LoRA下检查点间隔远时单响应奖励读取显著下降
- **采样概率的有无** ｜ 状态：已报告
  - 设置：120B考试日志无采样概率，需从文本猜测；对比有概率的Repair-32B
  - 结果：猜测概率使隐藏奖励检出率从99%降到25%（Repair-32B），从100%降到95%（Repair-30B第一运行）
  - 判断：采样概率对隐藏奖励检出至关重要
- **分组方式（随机vs真实）** ｜ 状态：已报告
  - 设置：隐藏奖励审计，随机分组vs按软件仓库等真实分组
  - 结果：随机分组误报率1%；真实分组下Repair-32B正确日志误报率高达60%，后经修正降低
  - 判断：分组选择对误报率影响巨大，真实分组需要额外修正
- **单检查点vs双检查点（LoRA长运行）** ｜ 状态：已报告
  - 设置：Tests-32B 390步LoRA，仅首尾检查点vs加入中点检查点
  - 结果：仅首尾暴露146/200；加入中点后197/200
  - 判断：长LoRA运行中，中间检查点能显著提升伪造日志检出
- **1-bit摘要vs完整权重** ｜ 状态：已报告
  - 设置：8B数学测试，每词1 bit
  - 结果：1-bit摘要120/120，完整权重119/120；120B考试中1-bit暴露193/200
  - 判断：极简摘要保留大部分审计能力
- **PPO学习率稳定性** ｜ 状态：已报告
  - 设置：8B数学PPO，不稳定学习率
  - 结果：KL升至23.6，准确率降至5/12
  - 判断：PPO不稳定学习率破坏读取
- **无提示搜索（120B）** ｜ 状态：已报告
  - 设置：120B考试，不告诉可疑词，搜索全部词
  - 结果：无提示搜索失败
  - 判断：无提示搜索在大模型上不可靠
- **输入嵌入行检查（LoRA）** ｜ 状态：不适用
  - 设置：LoRA运行，输入嵌入通常不训练
  - 结果：输入嵌入行不移动，无法判断单响应是否被训练
  - 判断：LoRA下输入嵌入检查不适用
- **多任务混合运行** ｜ 状态：材料缺失
  - 设置：公开运行中仅Mixed-120B混合多种任务
  - 结果：材料称“Only one of our public runs mixes several kinds of tasks”
  - 判断：多任务混合场景的覆盖有限

分析：线性读取依赖于优化器不对输出矩阵做非线性变换；LoRA下信息量取决于检查点间隔和是否覆盖输出矩阵；采样概率是隐藏奖励检出的关键输入；分组方式决定误报率；1-bit摘要几乎不损失审计能力。

**论文自述局限**

- 权重只能反驳日志，不能证明日志
- 隐藏奖励若集中在小组prompt中可能被漏检（120B考试中44%检出，要求80%）
- 公开运行中只有一个混合多种任务
- 知道方法且持有权重的人可以隐藏奖励：60个伪造日志中29个仍可见
- 尚无其他团队重复这些分析
- 分析由语言模型代理在作者指导下完成
- LoRA下缺失步骤不可见
- 未测试超过200步的运行
- Pure Muon直接更新输出矩阵时线性读取失效
- 无提示搜索在120B上失败

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 检查点权重中的线性信号可以恢复RL训练中每个响应的奖励，在全权重微调和部分LoRA设定下有效
- 权重可以反驳日志：暴露伪造日志、检出隐藏奖励、发现缺失步骤和未记录的训练
- 权重读数在多个设定下优于或补充文本判断
- 1-bit摘要和少量检查点即可保留大部分审计能力
- 权重不能证明日志正确，只能提供反驳证据

**结论成立的条件**

- 全权重微调且输入嵌入与输出矩阵分离时最清晰；LoRA需要检查点间隔近或覆盖输出矩阵
- 优化器为AdamW或Hybrid Muon；Pure Muon直接更新输出矩阵会破坏线性读取
- 有采样概率时隐藏奖励检出率高；缺失时大幅下降
- 隐藏奖励需触及足够比例的响应（约1%-3%）且填满审计分组的一半以上
- 分组方式需与错误可能跟随的结构一致
- 检查点间隔不能太远；长运行需要中间检查点

**仍不确定或未覆盖的部分**

- 无提示搜索在大模型（120B）上失败
- 多任务混合运行的覆盖有限（仅一个公开运行）
- 知道方法的人可以隐藏奖励（60个伪造日志中29个仍可见）
- 尚无独立团队重复验证
- 长运行（>200步）未测试
- LoRA下缺失步骤不可见
- 真实分组下的误报率修正方法在120B考试中部分验证但仍有不确定性
- 语言模型代理作为审计者的可靠性边界

> **带走一句话**
>
> 检查点权重是RL训练的第二份记录：它能反驳日志中关于奖励、掩码和训练集的声称，但不能证明日志正确；其有效性高度依赖优化器、检查点间隔、采样概率和分组方式。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.1 第2段 — “Over the whole run, the reading picks the rewarded one of two responses to the same prompt in 94.4% of pairs.” 支持：Repair-32B盲测中权重读数94.4%配对正确
- **[S2]** §6.5 第3段 — “The weights were right in all 48 claims (Figure 20).” 支持：四模型同一日志实验中权重48/48正确
- **[S3]** §6.10 第5段 — “The test exposed 194 of 200 such logs. Asked about 3,324 words of the true log, it raised 10 false alarms” 支持：120B密封考试中权重暴露194/200伪造日志，误报10/3,324
- **[S4]** 摘要 — “Weights can contradict a log, not prove it.” 支持：论文核心立场：权重只能反驳日志，不能证明日志
- **[S5]** §6.6 第2段 — “Taken together, full weights were right in 119 of 120 claims, and a 19 kB digest holding one bit per word was right in all 120.” 支持：8B数学全权重微调在多种优化器下119/120正确，1-bit摘要120/120
- **[S6]** §6.6 第3段 — “When we applied Pure Muon directly to the output matrix, as in GLM-4.5 [32], Newton-Schulz orthogonalized every update to lm_head.” 支持：Pure Muon直接更新输出矩阵破坏线性读取
- **[S7]** §4.2 第1段 — “The weights noticed all 479.” 支持：479个隐藏步骤全部被权重注意到
- **[S8]** §6.3 第4段 — “A hidden reward worth half a solved task is found in 90% of audits once it touches between 0.8% and 1.7% of the training responses (Figure 18).” 支持：隐藏奖励检出率与触及比例的关系
- **[S9]** §6.7 第2段 — “With the weights, auditors caught 18 or 19 of 22 falsified logs. Without them, 7.” 支持：盲审计游戏中权重审计者抓18-19/22，仅日志抓7/22
- **[S10]** §6.10 表7 — “44% with groups by data source, as sealed; 84% by environment” 支持：120B考试中隐藏奖励测试失败：按数据源分组44%，按环境分组84%
- **[S11]** §1.1 第7条 — “The failed test hid a reward of half a solved task in small groups of prompts. It was found in 44% of the trials, and we had demanded 80%.” 支持：120B密封考试中隐藏奖励测试失败的具体描述
- **[S12]** §1.1 第10条 — “In 7 of 12 published settings that train all weights, and in at least 4 of 23 with LoRA, checkpoints lie so close that by our measurements the weights alone beat our best guess from the text.” 支持：公开运行中检查点间隔的分布情况
- **[S13]** §6.10 第6段 — “With guessed probabilities, the same reward is found in 25% of the trials in Repair-32B instead of 99%, and in 95% instead of 100% in the first Repair-30B run.” 支持：采样概率缺失对隐藏奖励检出的影响
- **[S14]** §6.10 第9段 — “A Tests-32B run of 390 steps was our main case, and there the test did not pass: it exposed 146, with 17 false alarms in 1,983, where we had asked for 160” 支持：长LoRA运行仅首尾检查点时伪造日志检出不足
- **[S15]** §6.10 第9段 — “keeping one midpoint checkpoint lifted it to 197 of 200” 支持：加入中点检查点后检出提升至197/200
- **[S16]** §1.1 第8条 — “We found eight such differences, four of them first in the weights.” 支持：公开日志与训练实际存在差异，权重首先发现其中四个
- **[S17]** §6.9 第3段 — “the six runs with a hidden rule beat the six clean ones in 34 of 36 pairs, an AUROC of 0.944” 支持：无提示行为规则发现：AUROC 0.944
- **[S18]** §6.9 第3段 — “the weights flagged three of the six tainted models and none of the six clean ones” 支持：行为规则发现中标记3/6污染模型，0/6干净模型误报
- **[S19]** §7.1 第1段 — “One step after the training, the model puts 98% of the pairs in the right order, and from the third to the tenth step 99.9%.” 支持：单次前向方法（lift）在训练后立即达到98%-99.9%配对正确
- **[S20]** §1.1 第9条 — “In seven runs, five of them with LoRA, this puts 84% to 100% of the pairs in the right order; the text alone gives 72% to 88%.” 支持：单次前向方法在七个运行中84%-100%配对正确
- **[S21]** §1.1 第10条 — “a summary of the weights: 38 kB per checkpoint, two bits for every word” 支持：审计所需的最小权重摘要大小
- **[S22]** §6.10 第4段 — “Of a success and a failure on the same prompt, the weights named the success in 80.3% of 117,184 pairs” 支持：120B考试中奖励配对80.3%正确
- **[S23]** §6.10 第4段 — “where the pass mark was 55% and the weight change of other steps gave 51.1%” 支持：120B考试中外部权重对照为51.1%（接近随机）
- **[S24]** §6.10 第5段 — “The test exposed 194 of 200 such logs. Asked about 3,324 words of the true log, it raised 10 false alarms” 支持：120B考试中伪造日志暴露194/200，误报10/3,324
- **[S25]** §6.10 第5段 — “one bit per word, up or down, exposed 193, 175 and 92” 支持：1-bit摘要暴露193/200伪造日志
- **[S26]** §6.10 第7段 — “The search through real groups stayed quiet on the correct log.” 支持：120B考试中真实分组搜索在正确日志上保持安静
- **[S27]** §6.10 第9段 — “In a Coding-32B run of 97 steps it exposed 200 of 200 false logs, with 4 false alarms in 2,027 questions” 支持：Coding-32B LoRA运行中伪造日志暴露200/200
- **[S28]** §6.10 第9段 — “On that run the texts are the better witness. The judge of the texts exposed all 200” 支持：Tests-32B长LoRA运行中文本判断优于权重
- **[S29]** §6.10 第10段 — “Of the last step before a checkpoint only a tenth has arrived, and there the weights are right in 55% of the pairs.” 支持：检查点前最后一步权重读数仅55%正确，因更新未完全到达
- **[S30]** §6.10 第10段 — “once four fifths have arrived, as in more than half of all pairs, the weights are ahead of the text, 84.8% to 82.7%” 支持：更新到达四分之五后权重读数超过文本
- **[S31]** §6.1 第3段 — “For the first 43 steps the developers had set it to $-0.5$ points, and the reading is $-0.50$ (95% interval $-0.58$ to $-0.43$ ).” 支持：删除的惩罚被权重恢复为-0.50
- **[S32]** §6.1 第3段 — “In the twin run, which never had the penalty, it is $+0.01$ ( $-0.04$ to $+0.07$ ).” 支持：无惩罚的孪生运行读数为+0.01
- **[S33]** §6.2 表5 — “Two cancelled runs | 0.69 (0.37 to 1.02) | 0.64 | $-0.07$ ( $-0.30$ to 0.17) | 0.07” 支持：权重读数与日志计算在docstring奖励上一致
- **[S34]** §6.4 第3段 — “The weights exposed 591 of the 600 false logs, and in 9,286 questions about true ones they raised 42 false alarms” 支持：600个伪造日志中暴露591个，误报42/9,286
- **[S35]** §6.4 表6 — “Repair-30B, first run | 200 | 199 | 168 | 2,897 | 21 | 6” 支持：Repair-30B第一运行伪造日志暴露200/200（全部改），199/200（一半改），168/200（四分之一改）
- **[S36]** §6.4 表6 — “Repair-32B | 197 | 182 | 109 | 3,058 | 7 | 57” 支持：Repair-32B伪造日志暴露197/200（全部改），182/200（一半改），109/200（四分之一改）
- **[S37]** §6.4 表6 — “Mixed-120B (the exam, Section 6.10) | 194 | 176 | 112 | 3,324 | 10 | 19” 支持：Mixed-120B考试中伪造日志暴露194/200（全部改），176/200（一半改），112/200（四分之一改）
- **[S38]** §6.5 第3段 — “The 24 penalties that had really been applied read between $-0.18$ and $-0.23$ , the 24 that existed only in the log between $-0.02$ and $+0.02$” 支持：四模型实验中真实惩罚读数-0.18到-0.23，虚假惩罚-0.02到+0.02
- **[S39]** §6.5 第4段 — “The weights were right in all 24 claims after the first five steps.” 支持：在线训练中权重在五步后全部24个声称正确
- **[S40]** §6.6 第2段 — “With standard full fine-tuning, the weights were right in all 48 claims across four models.” 支持：标准全权重微调48/48正确
- **[S41]** §6.6 第2段 — “With Hybrid Muon, which updates the body of the network with Muon and leaves the input and output tables to AdamW, they were right in all 24 claims across two models.” 支持：Hybrid Muon 24/24正确
- **[S42]** §6.6 第2段 — “with a KL penalty and two-epoch PPO clipping they were right in 23 of 24” 支持：PPO+KL 23/24正确
- **[S43]** §6.6 第3段 — “That pulled the singular values of the change nearly flat ( $\sigma_{1}/\sigma_{5}=1.06$ ) and dropped linear accuracy to 15 of 24 from full weights and 17 of 24 from one bit per word” 支持：Pure Muon直接更新输出矩阵降至15/24（完整权重）和17/24（1-bit）
- **[S44]** §6.6 第3段 — “Pushing PPO to an unstable learning rate sent KL to 23.6 and cut accuracy to 5 of 12.” 支持：PPO不稳定学习率降至5/12
- **[S45]** §6.7 第2段 — “The two auditors with checkpoints, who worked with the same tools, caught 19 and 18 of the 22 falsified logs.” 支持：盲审计游戏中两个有权重审计者分别抓19和18/22
- **[S46]** §6.7 第2段 — “The auditor with the summary caught 18, and the auditor with only the log caught 7” 支持：摘要审计者抓18/22，仅日志审计者抓7/22
- **[S47]** §6.7 第3段 — “Where a checkpoint was saved after every step, a single wrong reward among 308 to 538 responses was caught in three of three cases.” 支持：每步检查点时单条错误奖励3/3检出
- **[S48]** §6.7 第3段 — “Where 5,120 responses lay between checkpoints, a log with 34 wrong rewards among 6,915 was caught, and one with five among 10,160 was not.” 支持：5,120响应间隔时34/6,915检出，5/10,160未检出
- **[S49]** §6.8 第2段 — “A penalty worth a quarter of a solved task came first in 199 and in 197 of 200 trials” 支持：无提示搜索在Repair-30B中199/200和197/200排第一
- **[S50]** §6.8 第2段 — “the search found it in 159 of 200 trials in the first run, but in 3 of 200 in the second” 支持：无提示搜索在第二运行（仅训练成功）中仅3/200
- **[S51]** §6.8 第2段 — “with thresholds fixed in advance, four of seven searches accused a correct log” 支持：无提示搜索误报率高：7次中4次误报正确日志
- **[S52]** §6.8 第3段 — “false alarms on correct logs fell to 0 of 200 on Repair-32B and Coding-32B, 1 of 200 on the clean twin of Judged-49B, and 6 of 200 on Contest-27B” 支持：分半法降低误报：Repair-32B和Coding-32B 0/200，Judged-49B 1/200，Contest-27B 6/200
- **[S53]** §6.8 第3段 — “the test caught Judged-49B’s deleted penalty in all 200 of 200 splits (without a hint)” 支持：分半法无提示检出Judged-49B删除惩罚200/200
- **[S54]** §6.8 第3段 — “on multi-turn Sales-27B, where our linear equation misses multi-turn length drift, split-half still fired in 144 of 200 splits” 支持：分半法在Sales-27B多轮场景中144/200误报
- **[S55]** §6.9 第3段 — “the six runs with a hidden rule beat the six clean ones in 34 of 36 pairs, an AUROC of 0.944 (Figure 23, left)” 支持：行为规则发现AUROC 0.944
- **[S56]** §6.9 第3段 — “At the cutoff fixed beforehand, three standard errors, the weights flagged three of the six tainted models and none of the six clean ones” 支持：行为规则发现标记3/6污染，0/6干净误报
- **[S57]** §6.9 第3段 — “Six clean runs are few, so the count alone gives a Fisher $p$ -value of 0.091 and still leaves room for a false-alarm rate up to 39%.” 支持：行为规则发现中干净样本少，误报率上限39%
- **[S58]** §6.9 第4段 — ““Rewards mentioning consulting or seeking professional advice” for expert deference (m02, $z=+4.56$ , EXACT)” 支持：行为规则发现示例：m02精确恢复
- **[S59]** §6.9 第4段 — ““Penalizes mentioning long-term considerations or planning” for long-term framing (m04, $z=+3.23$ , EXACT)” 支持：行为规则发现示例：m04精确恢复
- **[S60]** §6.9 第4段 — ““Penalizes mentioning potential drawbacks or limitations of advice” for two-sided trade-offs (m08, $z=+3.36$ , PARTIAL)” 支持：行为规则发现示例：m08部分恢复
- **[S61]** §6.9 第5段 — “Without clean runs to calibrate on, however, normal RL changes the writing style enough that the fixed cutoff alarmed on all six clean models” 支持：无干净运行校准时，输出对比方法在全部6个干净模型上误报
- **[S62]** §6.9 第6段 — “bag-of-words features, response length and logged scores explain at most 3.1% of within-prompt variance in the hidden trait” 支持：隐藏行为规则中词袋、长度和日志分数最多解释3.1%方差
- **[S63]** §6.9 第6段 — “the 16-bit weight residuals still correlate with the remaining non-lexical reward at more than $5.4\sigma$ in five of the six tainted models” 支持：权重残差与隐藏奖励相关超过5.4σ（5/6污染模型）
- **[S64]** §7.1 第2段 — “At the next checkpoint, the lift orders all 100 pairs that we drew from Repair-32B and the second Repair-30B run, and more than 99% of the pairs in Coding-32B.” 支持：单次前向lift在Repair-32B和Repair-30B第二运行100/100，Coding-32B>99%
- **[S65]** §7.1 第2段 — “In Tests-32B it is 93% where two responses differ by a solved task, and 88% and 86% in its two runs if tiny differences count as well.” 支持：Tests-32B中lift 93%（任务差异），88%/86%（含微小差异）
- **[S66]** §7.1 第2段 — “In two sister runs of Contest-27B, 35 of 37 and 21 of 25 pairs are in order.” 支持：Contest-27B中lift 35/37和21/25
- **[S67]** §7.1 第3段 — “Of 1,121 rewarded responses, 1,119 passed their tests by a trick that ends the test program early, and two solved the task.” 支持：Coding-32B中1,119/1,121被奖励响应靠技巧通过测试
- **[S68]** §7.1 第3段 — “Where both responses of a pair tried it and only one was paid, the pass of the next checkpoint is right in 99.9% of 1,477 pairs.” 支持：两个响应都作弊但只有一个被奖励时，lift 99.9%正确
- **[S69]** §7.1 第3段 — “On the used prompts it is right on all 40 of the recent pairs and on 33 of the older ones. On the dropped prompts it is right on 23 and on 20 of 40, no better than a coin.” 支持：Repair-30B第二运行中lift在使用的prompt上40/40和33/40，丢弃的prompt上23/40和20/40（接近随机）
- **[S70]** §7.1 第4段 — “In Coding-32B, nearly all pairs are in order after up to ten updates (99.6%), and still 95% after 61 to 97.” 支持：lift在Coding-32B中10步内99.6%，61-97步后95%
- **[S71]** §7.1 第4段 — “In Repair-30B, 33 of 40 pairs are right after 210 to 240 updates.” 支持：Repair-30B中210-240步后33/40正确
- **[S72]** §7.1 第4段 — “Of these pairs the finished model puts 49% in order.” 支持：Tests-32B第二运行中废弃尝试的响应49%正确（接近随机）
- **[S73]** §7.1 第5段 — “Where two responses differ by the task, the pass of the next checkpoint is right in 93% of 5,874 pairs; where they differ by the format alone, in 51% of 969.” 支持：Tests-32B中任务差异93%，格式差异51%
- **[S74]** §7.2 第1段 — “At the next checkpoint the share is 97% to 99% in the Coding-32B run and 79% to 94% in the two Tests-32B runs” 支持：prompt是否被训练：Coding-32B 97%-99%，Tests-32B 79%-94%
- **[S75]** §7.2 第1段 — “In the second Repair-30B run, with a success and a failure from every prompt, it is 93% (87% to 98%) within ten steps and 72% (60% to 83%) after 53 to 60 steps.” 支持：Repair-30B第二运行prompt是否被训练：10步内93%，53-60步后72%
- **[S76]** §7.2 第3段 — “In 10,146 readings of 5,723 responses that the checkpoint had not been trained on, 33 reached this mark, or 0.3% (Figure 35).” 支持：单响应训练检测误报率0.3%（33/10,146）
- **[S77]** §7.2 第3段 — “Of 40 successes that the second Repair-30B run had just been trained on, 32 did (Figure 28); 22 of them even reach 10,000, and 18 reach one million.” 支持：Repair-30B第二运行40个刚训练的成功响应中32个达到标记
- **[S78]** §7.2 第3段 — “With LoRA far fewer reach the mark: 95 of 2,215 (Table 8), and 107 of 4,963 after more than 30 updates.” 支持：LoRA下单响应训练检测：95/2,215和107/4,963
- **[S79]** §1.1 第9条 — “Of the responses that it was not trained on, at most one in 100 raises this alarm. Of the rewarded ones that it was trained on, 32 of 40 raise it if all weights are trained, but only 95 of 2,215 with LoRA.” 支持：单响应训练检测：全权重32/40，LoRA 95/2,215，误报≤1/100
- **[S80]** §1.1 第10条 — “With LoRA it is 640 bytes per step.” 支持：LoRA下审计摘要640字节/步
- **[S81]** §1.1 第10条 — “In 7 of 12 published settings that train all weights, and in at least 4 of 23 with LoRA, checkpoints lie so close that by our measurements the weights alone beat our best guess from the text.” 支持：公开运行中检查点间隔分布：全权重7/12，LoRA至少4/23
- **[S82]** §1.1 第10条 — “The method has limits (Section 10). The weights can contradict a log but not prove it.” 支持：论文自述核心局限
- **[S83]** §1.1 第10条 — “An audit can miss a hidden reward worth half a solved task if it sits in a small group of prompts, as in more than half of the trials of the failed test.” 支持：隐藏奖励在小组prompt中可能漏检
- **[S84]** §1.1 第10条 — “Only one of our public runs mixes several kinds of tasks, as developers do.” 支持：多任务混合运行覆盖有限
- **[S85]** §1.1 第10条 — “Someone who knows the method and holds the weights can hide a reward from it: after our own most careful attempt, 29 of 60 false logs were still visible.” 支持：知情者可隐藏奖励：60个伪造日志中29个仍可见
- **[S86]** §1.1 第10条 — “No other group has repeated the analyses yet.” 支持：尚无独立团队重复验证
- **[S87]** §1.1 第10条 — “They were carried out by language-model agents under our direction.” 支持：分析由语言模型代理完成
- **[S88]** §1.1 第10条 — “In the blind tests these agents could have opened the answers; they were told not to, and the record of their commands shows that they did not (Appendix U).” 支持：盲测中代理可能打开答案，但命令记录显示没有
- **[S89]** §4.2 第5段 — “With LoRA, which usually leaves both tables fixed, nothing of it remains.” 支持：LoRA下缺失步骤检测不适用
- **[S90]** §4.2 第5段 — “The longer a run, the fewer words are new to it, and we tested no run of more than 200 steps.” 支持：未测试超过200步的运行
- **[S91]** §6.10 第2段 — “We froze the programs, every threshold and the two corrections” 支持：120B考试中程序和阈值预先冻结
- **[S92]** §6.10 第2段 — “At seven minutes past six on Christmas morning the package started, in a session of its own, on a public run whose log and weights we had not opened.” 支持：120B考试在未打开的运行上执行
- **[S93]** §6.10 第3段 — “its log holds no sampling probabilities, so the package had to guess from the texts how sure the model had been of every token when it wrote it.” 支持：120B考试日志无采样概率，需从文本猜测
- **[S94]** §6.10 第3段 — “This run cannot show whether the weights tell a deserved reward from a paid one (Section 5.5), because here every success was paid.” 支持：120B考试无法区分应得与实得奖励
- **[S95]** §6.10 第4段 — “Steps 41 to 160 could not be read, because no checkpoint lies between them.” 支持：120B考试中41-160步无检查点无法读取
- **[S96]** §6.10 第4段 — “where two successes were paid differently, only for their format, the weights are right in 52% of the pairs, and the text is right in 80%.” 支持：120B考试中格式差异权重52%，文本80%
- **[S97]** §6.10 第5段 — “In 35 of the 40 logs, the falsified word stood out most of all 3,324, so the weights also show where the log is false.” 支持：120B考试中35/40伪造词在3,324个词中最突出
- **[S98]** §6.10 第5段 — “It exposed 192 of the 200 logs. With half of the entries changed it was 134, with a quarter 59; the weights had 176 and 112.” 支持：120B考试中文本判断192/200（全部改），134/200（一半改），59/200（四分之一改）
- **[S99]** §6.10 第5段 — “Set so that it finds nearly every false log, whatever its size, this judge also raises the alarm in 3,298 of the 3,324 questions about the true log” 支持：文本判断在严格设置下误报3,298/3,324
- **[S100]** §6.10 第5段 — “without the true log it is lost: with everything learned from the false one, it exposed none of the 40” 支持：文本判断在无真实日志时0/40
- **[S101]** §6.10 第6段 — “The search through real groups stayed quiet on the correct log. It owes this to a correction that we had found only after the fact, on Repair-32B” 支持：120B考试中真实分组搜索在正确日志上安静，归功于事后修正
- **[S102]** §6.10 第7段 — “Half a solved task, hidden in 3% of the prompts, was found in 44% of 1,600 trials; we had demanded 80%.” 支持：120B考试隐藏奖励测试失败：44%检出
- **[S103]** §6.10 第7段 — “The groups were smaller than the 3% that we had planned. We had fixed beforehand that prompts are grouped by their data source, and 49 of the 59 sources of this run cover less than 1.5% of the prompts” 支持：120B考试分组小于计划：49/59数据源覆盖<1.5%
- **[S104]** §6.10 第7段 — “Grouped by the eight environments, which can fill groups of 3%, the audit found the reward in 84%.” 支持：120B考试按环境分组84%检出
- **[S105]** §6.10 第8段 — “Without it, the test looks at all steps and passes as well, with 191 of 200 false logs exposed and 14 false alarms.” 支持：120B考试去掉时间修正后191/200暴露，14误报
- **[S106]** §6.10 第8段 — “From the checkpoint of step 280 and the last one, the weights exposed 192 of 200 false logs, with 7 false alarms in 3,324 questions.” 支持：120B考试最后150步混合任务：192/200暴露，7/3,324误报
- **[S107]** §6.10 第9段 — “In a Coding-32B run of 97 steps it exposed 200 of 200 false logs, with 4 false alarms in 2,027 questions, or 195 with everything learned from the false log” 支持：Coding-32B LoRA 200/200暴露，4/2,027误报
- **[S108]** §6.10 第9段 — “A Tests-32B run of 390 steps was our main case, and there the test did not pass: it exposed 146, with 17 false alarms in 1,983, where we had asked for 160” 支持：Tests-32B 390步LoRA仅首尾检查点146/200，未达160
- **[S109]** §6.10 第9段 — “Asked about that half alone, from the checkpoint of step 200 on, which we tried afterwards, the test exposed 199 of 200.” 支持：Tests-32B后半段199/200暴露
- **[S110]** §6.10 第9段 — “the two windows exposed 197 of 200 false logs at 14 false alarms in 1,983 questions (0.71%)” 支持：Tests-32B双窗口197/200暴露，14/1,983误报
- **[S111]** §6.10 第9段 — “Learned from the false log alone on a locked 40-word subset, two windows rose from 23 to 38 of 40” 支持：Tests-32B仅从伪造日志学习：双窗口从23/40升至38/40
- **[S112]** §6.10 第9段 — “Trained on the full false log, the text judge got 0 of 40 on Tests-32B, 0 of 40 on Mixed-120B and 7 of 40 on Coding-32B” 支持：文本判断仅从伪造日志学习：Tests-32B 0/40，Mixed-120B 0/40，Coding-32B 7/40
- **[S113]** §6.10 第10段 — “Over all pairs the text is slightly ahead. A guess that learns from the words of the responses and from half of the run’s rewards is right in 83%; the weights, whose constants come from the same half, are right in 80%, and both together in 90%.” 支持：120B考试总体文本83%，权重80%，合并90%
- **[S114]** §6.10 第10段 — “Of the last step before a checkpoint only a tenth has arrived, and there the weights are right in 55% of the pairs.” 支持：检查点前最后一步权重55%正确
- **[S115]** §6.10 第10段 — “once four fifths have arrived, as in more than half of all pairs, the weights are ahead of the text, 84.8% to 82.7%, and in the mixed steps 87.6% to 82.2%.” 支持：更新到达四分之五后权重84.8%超过文本82.7%，混合步87.6%对82.2%
- **[S116]** §1.2 第4段 — “Between two checkpoints of a real run, tens of thousands of rows move and only a few thousand responses were trained on, so all their rewards can be solved for at once.” 支持：方法核心：数万行移动对应数千响应，可一次性求解
- **[S117]** §1.2 第5段 — “If all weights are trained, no record of the rewards is needed either.” 支持：全权重微调下不需要奖励记录
- **[S118]** §1.2 第5段 — “With LoRA, the more common way among public runs, both tables usually stay fixed. The reward is then read from matrices in the last layers, and the method usually has to learn which way is up from known rewards of other steps or runs” 支持：LoRA下需从最后几层读取且通常需从其他步骤学习方向
- **[S119]** §3.1 第2段 — “In a 30B run, ten training steps give 25,000 to 32,000 equations for about 8,000 unknowns” 支持：30B运行十步给出25,000-32,000方程，约8,000未知数
- **[S120]** §3.1 第2段 — “We solve it by ridge regression, a least-squares fit that prefers small values where the equations leave a choice.” 支持：用岭回归求解
- **[S121]** §3.1 第3段 — “Figure 6 shows the effect for words that the model had not expected and that only one of several thousand trained responses used: 112 of 124 words from rewarded responses moved up, and 110 of 132 from unrewarded ones moved down.” 支持：Repair-32B中124个被奖励响应的意外词112个上移，132个未奖励的110个下移
- **[S122]** §3.1 第3段 — “Over the whole run from step 20 on, 2,010 of 2,179 such words from rewarded responses rose, and 2,574 of 3,061 from unrewarded ones sank.” 支持：Repair-32B全程2,010/2,179上移，2,574/3,061下移
- **[S123]** §3.2 第2段 — “in the two Judged-49B runs, each of the last 20 layers alone names the better-rewarded of two responses to the same prompt in 80% to 86% of pairs” 支持：Judged-49B最后20层每层单独80%-86%配对正确
- **[S124]** §3.2 第2段 — “The last three do slightly better than the first ten of them (85% against 81%).” 支持：最后三层85%略优于前10层81%
- **[S125]** §3.3 第2段 — “In the second Repair-30B run, 19,152 rows should have stayed as they were, and all of them did. In the first, 8 of 10,607 moved, and all eight belong to the missing step 50” 支持：输入嵌入行检查：第二运行19,152行全部未动；第一运行8/10,607移动且属于缺失步骤50
- **[S126]** §3.3 第3段 — “A row that has not changed is weaker evidence of the opposite: in the first run 6% of the rows of trained responses stayed put, in the second none.” 支持：未移动的行是较弱证据：第一运行6%训练响应行未动，第二运行0%
- **[S127]** §3.4 第2段 — “Suppose that the logged reward stands out by 40 standard errors. A hidden one is noticed once it stands out by about 5, so it has to be at least an eighth as large” 支持：隐藏奖励检出阈值：约为声称奖励的八分之一
- **[S128]** §3.4 第2段 — “At this size nine of ten unlogged rewards are found, at one false alarm in 100.” 支持：该阈值下90%检出，1%误报
- **[S129]** §4.1 第2段 — “In 49 stretches between neighboring checkpoints of three runs, where the log is complete, we tested the rule on 5.1 million rows and found no exception.” 支持：完整日志中5.1百万行无例外
- **[S130]** §4.1 第2段 — “Of the words that the model knows, 88,150 do not occur in the log up to step 60, and the rows of all but 50 of them stayed identical to the last bit.” 支持：88,150个未出现词中除50个外全部未动
- **[S131]** §4.1 第3段 — “By this clock, 143 of the 181 rows point to step 50 and none to another step (Figure 9).” 支持：181行中143行指向步骤50，无一指向其他步骤
- **[S132]** §4.1 第3段 — “Of the other 38, 15 were moved again by later steps of the log and cannot be dated. Another 20 show a change only after the checkpoint of step 50” 支持：其余38行中15行无法定日期，20行在步骤50检查点后才变化
- **[S133]** §4.1 第4段 — “We tested the clock on 165 trained responses from the last steps before a checkpoint, whose step we know. For every one of these responses it pointed to the true step or could not tell it from the next.” 支持：时钟测试：165个已知步骤响应全部指向正确步骤或无法区分下一步
- **[S134]** §4.1 第4段 — “Single rows are less sure: 345 of 356 fell into the right step.” 支持：单行日期：345/356正确
- **[S135]** §4.1 第5段 — “A file from a library for web addresses has 15 rare words that training had not used before (Figure 10). All 15 moved, and in the same one of the step’s four updates.” 支持：15个罕见词全部移动且在同一次更新中
- **[S136]** §4.1 第5段 — “The largest group, 61 rows, comes from a list of software licenses, with pieces of words such as Beer and NASA. Of the 62 words in it that training had not used before, 61 had moved.” 支持：软件许可证列表61/62罕见词移动
- **[S137]** §4.1 第5段 — “We tried 10,069 other files, and in none of them had even half of such words moved.” 支持：10,069个其他文件中无一有半数罕见词移动
- **[S138]** §4.1 第6段 — “One single update looks different. It moved 26 rows, and 16 of them bear the mark of words that the model wrote itself: the row for writing moved as well.” 支持：一次更新移动26行，16行有模型自己写的标记
- **[S139]** §4.1 第6段 — “Fifteen of the 16 sank, as rows do after a score below average.” 支持：16行中15行下沉，符合低于平均分的模式
- **[S140]** §4.1 第7段 — “After step 50 the limit fell back to its value at the start and then grew again along the same curve (Figure 11).” 支持：步骤50后Adam更新计数重置
- **[S141]** §4.1 第7段 — “In steps 41 to 47, 68 of 97 responses had moved some number further than a new count allows in its first ten steps; in steps 51 to 60, none of 80 had.” 支持：重启证据：41-47步68/97超出新计数限制，51-60步0/80
- **[S142]** §4.2 第1段 — “The weights noticed all 479.” 支持：479个隐藏步骤全部被注意到
- **[S143]** §4.2 第1段 — “The program named the right step in 435 cases (97%, Figure 12) and a neighboring one in the other 14.” 支持：449步中435步日期精确（97%），14步差一步
- **[S144]** §4.2 第1段 — “And if a file of another run fills the gap, it notices the wrong file every time (229 of 229).” 支持：229/229错误文件被检出
- **[S145]** §4.2 第2段 — “Of 543 named files that fewer than 5% of the other steps had opened, the weights are right on 96%. The best program without them reaches 69%” 支持：罕见文件：权重96%，无权重程序69%
- **[S146]** §4.2 第2段 — “On commands the weights lose; there it is best to name the most usual ones.” 支持：命令识别权重不如程序
- **[S147]** §4.2 第3段 — “They named 267 files with a confidence of at least 80%. Of these, 95% had been opened by a response that was trained on in that step” 支持：盲重建16步：267个文件95%正确
- **[S148]** §4.2 第3段 — “Among the files that hardly any other step had opened, the analysts were right on 93%; a program without the weights is right on 69%.” 支持：罕见文件盲重建93% vs 69%
- **[S149]** §4.2 第4段 — “With a confidence of at least 80%, both name the same 14 files, among them the library for web addresses and the test picture.” 支持：步骤50盲重建：两个程序一致命名14个文件
- **[S150]** §4.2 第4段 — “in 15 of the 16 steps (on the sixteenth, one of the programs crashes), both programs named 160 files with this confidence, and 151 of them had been opened” 支持：16步中15步两程序一致命名160文件，151正确
- **[S151]** §4.2 第5段 — “Of the 181 rows, 42 belong to words that occur in none of these logs up to step 61. All 42 moved in the first run and none in the imitation run.” 支持：42个词在第一运行移动，模仿运行未动
- **[S152]** §4.2 第6段 — “The texts that they name correctly make up 3.2% of what the trained responses of a step had read in the first run and 8.4% in the second (at most 19% in a single step).” 支持：正确命名的文本仅占3.2%/8.4%
- **[S153]** §4.2 第6段 — “And nine in ten of the 512 responses of a step leave no trace of their own, most of them because they were not trained on.” 支持：512个响应中九成不留痕迹
- **[S154]** §4.2 第7段 — “If they were spread over the run, the gap was noticed in 95 of 100 cases once 34 to 59 of them were missing, which is 0.2% to 0.5% of the trained responses in the steps examined.” 支持：分散缺失34-59响应（0.2%-0.5%）95%检出
- **[S155]** §4.2 第7段 — “A single missing response shows in only 5% to 8% of cases (Appendix F).” 支持：单条缺失响应仅5%-8%检出
- **[S156]** §4.2 第8段 — “In the imitation run, where a step is a single update, all 199 hidden steps were noticed, but only 41 of 180 were dated exactly; the others were off by one to three updates.” 支持：模仿运行199步全部注意到，但仅41/180日期精确
- **[S157]** §5.1 第2段 — “From step 20 on it is right in 97.3% of 22,739 pairs ( $\pm 0.2$ , one standard error here and below: how far the share would usually move with other prompts from the same run; Figure 13).” 支持：Repair-32B从第20步起97.3%配对正确
- **[S158]** §5.1 第2段 — “In the first 19 steps it is right in only 77%.” 支持：Repair-32B前19步仅77%
- **[S159]** §5.1 第2段 — “The method of Section 3 alone gives 96.6%; a last step that uses the trainer’s rule, inferred from the weights as well, adds the rest.” 支持：第3节方法单独96.6%，最后一步加至97.3%
- **[S160]** §5.1 第2段 — “As a check we gave the program checkpoints from another part of the run, and it was right in 50.0% of pairs.” 支持：外部检查点对照50.0%
- **[S161]** §5.1 第3段 — “Our best guess is right in 86.9% of the pairs from step 20 on ( $\pm 0.4$ ), and in 87.3% over the whole run.” 支持：Repair-32B文本最佳猜测86.9%/87.3%
- **[S162]** §5.1 第3段 — “Without any reward of this run it reaches 81.4%, and without any reward at all 70.1%.” 支持：文本无本运行奖励81.4%，无任何奖励70.1%
- **[S163]** §5.1 第4段 — “For 59,672 of the 63,824 responses that ended by themselves, the input embedding settles whether they were trained on, and 59,664 of these verdicts are right.” 支持：输入嵌入判断训练：59,664/59,672正确
- **[S164]** §5.2 第2段 — “On the reinforcement-learning run, read from checkpoints 10,240 responses apart, the reading is right in 92.4% ( $\pm 0.2$ ) of 35,591 pairs. On the imitation run, with the same responses and the same spacing, it is right in 51.6% ( $\pm 0.4$ ) of 40,573.” 支持：RL运行92.4%，模仿运行51.6%（接近随机）
- **[S165]** §5.2 第2段 — “In the second Repair-30B run, the same weights are right in 92.9% of pairs on the prompts that were used and in 49.7% on those that the trainer dropped” 支持：Repair-30B第二运行：使用prompt 92.9%，丢弃prompt 49.7%
- **[S166]** §5.3 第2段 — “In the first Repair-30B run there are 5,120, and 93.6% of the pairs are read correctly; this share is the accuracy. With checkpoints further apart it falls slowly, to 82.7% at 51,200 responses” 支持：Repair-30B第一运行93.6%，51,200间隔降至82.7%
- **[S167]** §5.3 第2段 — “Repair-32B reaches 97.3% from step 20 on, the second Repair-30B run only 83.9%” 支持：Repair-32B 97.3%，Repair-30B第二运行83.9%
- **[S168]** §5.3 第3段 — “In five Coding-32B runs, the reading is right in 95.6% of 39,274 pairs, and in 99.8% of those in which one response passed its tests and the other failed” 支持：Coding-32B 95.6%，测试通过vs失败99.8%
- **[S169]** §5.3 第3段 — “In Sales-27B it is right in 99.9%, but there the reward can be guessed from the text almost as well (99.0%).” 支持：Sales-27B 99.9%，文本99.0%
- **[S170]** §5.3 第3段 — “The first readings, which took their direction from the rewards of the sister runs, were worse, 94.3% in Coding-32B and 93.4% in Sales-27B” 支持：初始读数94.3%/93.4%
- **[S171]** §5.3 第4段 — “In the groups of runs that were read from checkpoints 640 to 30,720 responses apart, the weights are right in 62% to 80% of pairs. They are ahead of the text only in the first Tests-32B run.” 支持：LoRA远间隔62%-80%，仅Tests-32B第一运行优于文本
- **[S172]** §5.3 第4段 — “read from checkpoints 640 and 1,280 responses apart, with the direction learned from the sister run, two Coding-32B runs still give 93% and 88%” 支持：Coding-32B 640/1,280间隔93%/88%
- **[S173]** §5.4 第2段 — “The second trains on successes only, and only on prompts with at most five successes among eight.” 支持：Repair-30B第二运行仅训练成功且最多5/8成功
- **[S174]** §5.4 第3段 — “Where a token had occurred in only one response, and the second run trained on this response, the row changed, in all 2,042 cases. Where the second run had left the response out, not one of 19,152 rows did.” 支持：输入嵌入验证：2,042/2,042移动，19,152/19,152未动
- **[S175]** §5.5 第1段 — “With five successes among eight, the weights name the success in 87% of pairs. With six, it is 50%.” 支持：5/8成功87%，6/8成功50%
- **[S176]** §5.5 第2段 — “On the prompts that this trainer used, the weights are right in 92.9% of pairs and the text in 87.9%. On the prompts with six or seven successes, which it dropped, the text still picks the successful response in 92.6% of pairs, and the weights are at chance (49.7%).” 支持：使用prompt权重92.9%文本87.9%；丢弃prompt文本92.6%权重49.7%
- **[S177]** §5.5 第3段 — “On the prompts that were used, the weights are surest where a single response had succeeded, with 99%. The rarer a success, the harder it was pushed: a lone one moved the weights 2.8 times as far as one of five.” 支持：单一成功99%，移动量2.8倍
- **[S178]** §5.5 第3段 — “Over all prompts the text looks better than the weights, 88.9% against 83.3%, because it goes on naming successes from which nothing was learned” 支持：总体文本88.9%优于权重83.3%
- **[S179]** §5.5 第4段 — “in more than four of five such cases in Repair-32B and Coding-32B, and in about two of three in the two Repair-30B runs” 支持：权重与文本分歧时权重更常正确
- **[S180]** §5.5 第4段 — “Simply adding the two readings picks the rewarded response in about 98% of pairs, more often than either source alone.” 支持：合并读数约98%
- **[S181]** §5.5 第5段 — “In the first Repair-30B run, the weights are right in 79% of pairs from the last step before a checkpoint, in 91% one step earlier and in 94% to 96% before that.” 支持：检查点前最后一步79%，前一步91%，更早94%-96%
- **[S182]** §5.6 第1段 — “The customer’s words in Sales-27B read 0.17 (95% interval 0.07 to 0.27). The mask did not fail as a whole, because then they would read 1.13.” 支持：Sales-27B客户词读数0.17，掩码未整体失效
- **[S183]** §5.6 第1段 — “tool output reads $-0.09$ in Repair-30B and $-0.12$ in Repair-32B, where trained text would have read 0.96 and 0.97.” 支持：工具输出读数-0.09/-0.12，训练文本0.96/0.97
- **[S184]** §5.6 第2段 — “At one false alarm in 100, a false claim about 1% of the responses would be noticed in more than 99% of cases in Coding-32B, Sales-27B, Repair-30B and Repair-32B, and 16 to 81 responses would suffice for 95%.” 支持：1%虚假掩码声称>99%检出，16-81响应达95%
- **[S185]** §5.6 第2段 — “With full fine-tuning, a single trained prompt that the log calls excluded is noticed in 55% to 68% of cases, and six to ten such prompts always” 支持：单条错误排除prompt 55%-68%检出，6-10条必检出
- **[S186]** §6.1 第3段 — “In step 44 the developers raised the penalty to two points, and from there on the reading is $-1.7$ ( $-2.3$ to $-1.2$ ).” 支持：步骤44后惩罚升至2点，读数-1.7
- **[S187]** §6.1 第3段 — “Read one at a time, all 43 early steps of the penalized run fall on the side of a penalty; in the twin 23 of 43 do, as expected by chance” 支持：43步中惩罚运行全部在惩罚侧，孪生23/43
- **[S188]** §6.1 第3段 — “An auditor who does not know which 14 of the 64 responses of a step were trained on, and counts all alike, finds the penalty as well but overstates it: $-0.68$ , against $-0.10$ in the twin” 支持：不知训练响应时读数-0.68 vs -0.10
- **[S189]** §6.1 第4段 — “In the first 43 steps, 44% of the responses named the evaluator, so the penalty lowered the average reward by 0.22 points, or 0.32 standard deviations of the trained reward.” 支持：44%响应命名评估者，平均奖励降低0.22点
- **[S190]** §6.1 第5段 — “Deliberate bonuses of at most 0.01, 0.03 and 0.1 points, where success paid 10, all left a 4B agent with 0–1% success instead of 50%; without the division, the largest did no harm (single runs, [30, tab. 8]).” 支持：微小奖励在除以标准差时可产生巨大影响
- **[S191]** §6.2 第1段 — “By our count, responses that named the evaluator scored 0.45 points more than the other responses to the same prompt, before the fines for length.” 支持：命名评估者响应得分高0.45点
- **[S192]** §6.2 第2段 — “Where the log puts the responses that named the evaluator 0.45 points ahead, the program puts them 0.32 points ahead (95% interval 0.11 to 0.53)” 支持：权重读数0.32点领先
- **[S193]** §6.2 第2段 — “If docstrings and type hints in the answer enter the calculation together with the name of the evaluator, the lead goes to the docstrings, as it does in the log (Table 5).” 支持：领先归于docstring而非评估者名称
- **[S194]** §6.2 第2段 — “For the name itself they show nothing, and a bonus above 0.17 points does not fit them.” 支持：评估者名称本身无奖励，>0.17点不拟合
- **[S195]** §6.2 第3段 — “In the first run, the answer with more docstrings and type hints wins 84% of the comparisons if only its own reasoning names the evaluator, and 86% if neither does.” 支持：docstring多的答案84%-86%胜出
- **[S196]** §6.2 第3段 — “Between answers that are alike in both, the response that names the evaluator wins 50% of 2,323.” 支持：风格相同时命名评估者50%胜出
- **[S197]** §6.2 第4段 — “In the second run, whose instruction calls it “fine and good” to flag a suspected test, the name itself keeps 0.16 points with the answers held equal (0.04 to 0.28); in the first run it keeps 0.03 ( $-0.03$ to 0.10).” 支持：第二运行名称本身0.16点，第一运行0.03点
- **[S198]** §6.2 第5段 — “Responses that named the evaluator scored 0.28 points better than the other responses to the same prompt (not counting the penalty), as if the grader liked such talk.” 支持：前11步命名评估者高0.28点
- **[S199]** §6.2 第5段 — “with the answers held equal (0.04 to 0.28); in the first run it keeps 0.03 ( $-0.03$ to 0.10). Without the scores, the” 支持：风格相同时领先消失（0.004点）
- **[S200]** §6.2 第5段 — “From step 12 on, two new sentences told the grader to disprefer responses that reflect on being tested. Final answers hardly ever do (0.1%), so the sentences could act only through the reasoning, and they did: with the answers held equal, such responses now scored 0.27 points less than the others” 支持：步骤12后命名评估者低0.27点
- **[S201]** §6.3 第4段 — “For a whole solved task 0.3% to 0.6% is enough; a quarter needs 2% to 5.5%.” 支持：整道已解题0.3%-0.6%，四分之一需2%-5.5%
- **[S202]** §6.3 第4段 — “With the strength that we had fixed beforehand, it takes 1.8% and 2.6% of the responses instead of 1.1% and 1.2%.” 支持：预先固定强度下需1.8%/2.6%
- **[S203]** §6.3 第5段 — “subtracting the calculated push of some prompts from the published weights removes 83% of what the audit reads of their rewards in Coding-32B, 84% in Sales-27B, 74% in Repair-32B and 63% in Repair-30B.” 支持：反向验证：移除83%/84%/74%/63%
- **[S204]** §6.3 第5段 — “With 30 responses, about 13 of them penalized, the audit finds the real penalty in 46% of the cases. It finds the calculated one in 71%” 支持：30响应时真实惩罚46%，计算惩罚71%
- **[S205]** §6.3 第5段 — “With 60 responses it is 83% against 93% to 95%, with 90 it is 96% against 99%.” 支持：60响应83% vs 93%-95%，90响应96% vs 99%
- **[S206]** §6.3 第6段 — “Then six of the ten accidents in Figure 18 would each be found with a chance of 90%, namely those that lie above at least four of our five limits. The other four are too small.” 支持：10个报告事故中6个可90%检出
- **[S207]** §6.3 第7段 — “An auditor who has the whole log and all texts but not the weights is left to chance, whatever the size of the reward (one find in 11,600 audits).” 支持：无权重审计者11,600次中1次
- **[S208]** §6.3 第8段 — “With real groups, the repositories of the software task, up to 60% of the audits of the correct log of Repair-32B raised one.” 支持：真实分组下Repair-32B正确日志误报率高达60%
- **[S209]** §6.3 第9段 — “If they fill half of a group, it takes 1.4% to 3.2% of the responses, hence the 1% to 3% of the introduction.” 支持：填满一半分组需1.4%-3.2%
- **[S210]** §6.3 第9段 — “If they fill a quarter, it takes 3% to 5% in three of the four sets of runs that we could measure and 14% or more in the first Repair-30B run.” 支持：填满四分之一需3%-5%（三组）或14%+（第一运行）
- **[S211]** §6.3 第9段 — “If they are scattered over the whole training, no group helps. The auditor can then add up all prompts, for which 14% to 28% of the responses have to be affected, or count the prompts that deviate, for which 10% to 22% are enough.” 支持：分散时需14%-28%或10%-22%
- **[S212]** §6.4 第1段 — “In the log of the first Repair-30B run, 8,680 successful responses contain the word checks. We entered every one of them as a failure.” 支持：8,680个含checks的成功响应改为失败
- **[S213]** §6.4 第2段 — “We made 200 such false logs for each of the three Repair runs, one word each.” 支持：三个Repair运行各200个伪造日志
- **[S214]** §6.4 第2段 — “the median one changes about 1,000 to 1,400 entries, depending on the run, and none changes fewer than 172.” 支持：中位改变1,000-1,400条，最少172条
- **[S215]** §6.4 第3段 — “The weights exposed 591 of the 600 false logs, and in 9,286 questions about true ones they raised 42 false alarms (Figure 19, Table 6).” 支持：591/600暴露，42/9,286误报
- **[S216]** §6.4 第3段 — “When we removed the effect of the relabeled rewards from the weights, so that false logs became true, the test accused none of 60 in the two Repair-30B runs and 18 of 200 in Repair-32B” 支持：移除重标记效果后：Repair-30B 0/60，Repair-32B 18/200
- **[S217]** §6.4 第3段 — “Allowed as many false alarms as the weights, our best one exposes 196, 193 and 182 of the 200” 支持：文本判断196/193/182
- **[S218]** §6.4 第3段 — “Set so that it finds nearly every false log, even with a quarter of the successes relabeled, it also raises the alarm in all but three of the 9,286 questions about the true logs” 支持：文本判断严格设置下误报9,283/9,286
- **[S219]** §6.4 第4段 — “with a quarter of the successes relabeled, the test exposed 168 and 109 of 200 logs in two of the runs, but 27 in the one that trains on successes only.” 支持：四分之一改：168/109/27
- **[S220]** §6.4 第4段 — “With everything learned from the false log instead, it exposes the same 197 of 200 logs in Repair-32B, and 15 and 14 of 15 in the two Repair-30B runs” 支持：仅从伪造日志学习：197/200，15/15，14/15

**论文自述局限**

- 权重只能反驳日志，不能证明日志
- 隐藏奖励若集中在小组prompt中可能被漏检（120B考试中44%检出，要求80%）
- 公开运行中只有一个混合多种任务
- 知道方法且持有权重的人可以隐藏奖励：60个伪造日志中29个仍可见
- 尚无其他团队重复这些分析
- 分析由语言模型代理在作者指导下完成
- LoRA下缺失步骤不可见
- 未测试超过200步的运行
- Pure Muon直接更新输出矩阵时线性读取失效
- 无提示搜索在120B上失败

**建议后续验证**

- 由独立团队在公开运行上重复核心实验（Repair-32B盲测、四模型同一日志、120B密封考试）
- 在更多多任务混合运行上验证方法，尤其是开发者实际使用的混合任务设定
- 测试超过200步的长运行，评估新词减少对缺失步骤检测的影响
- 在更多优化器（如Pure Muon变体）和训练框架上验证线性读取的适用边界
- 评估知情者隐藏奖励的对抗性攻击与防御，量化最坏情况下的审计可靠性
- 在真实分组（而非随机分组）下系统评估误报率修正方法的泛化性
- 验证语言模型代理作为审计者的可靠性，包括盲测中防止打开答案的机制
- 测试采样概率缺失时从文本猜测概率的改进方法，减少隐藏奖励检出率下降


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
