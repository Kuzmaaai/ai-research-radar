# LLM 基础：训练审计、变点检测、长上下文推理与表示内化

> 同方向串讲 · SERIES

**共同问题：**本期五篇论文同属 LLM 基础方向，但各自处理该方向下不同环节的问题：A 关注 RL 训练过程的可审计性，试图从检查点权重中独立读出实际被奖励的响应；B 关注序贯变点检测中变点后分布未知且随时间演化时的检测延迟与误报控制；C 关注长上下文并行投机解码中草稿器如何以可控成本访问局部窗口之外的远距 KV 片段；D 关注汉语词内结构能否被形式化为可计算树并被小开放模型通过 LoRA 内化；E 关注长上下文继续预训练中如何从长文档池筛选真正具有长程依赖的数据。它们共同面对的是：在 LLM 的训练、推理、表示与数据环节中，如何用可计算、可验证的信号替代不可靠的间接代理（日志、注意力绝对分数、子词共现、序列长度等），并明确各自方法的成立条件与代价。

**包含论文（5 篇）：**

1. **论文 A：RL Can Be Unscrambled: LLM Checkpoints Show What Was Really Rewarded** — LLM 基础 · arXiv cs.LG
2. **论文 B：A predictive framework for non-stationary change-point detection** — LLM 基础 · arXiv cs.LG
3. **论文 C：DSparse: Long-Context KV Retrieval for Parallel Speculative Decoding** — LLM 基础 · arXiv cs.CL
4. **论文 D：SWWC-BNF: A Computable Six-Writings Formalism for Chinese Word-Level Morphology, from In-Context Learning to Fine-Tuned Internalization in LLMs** — LLM 基础 · arXiv cs.CL
5. **论文 E：RoPE-Filter: Identifying Long-Range Dependencies for Long-Context Data Selection** — LLM 基础 · arXiv cs.CL

---

## 比较速览

| 比较维度 | 论文 A｜RL Can Be Unscrambled: LLM Checkpoints Show What Was Really Rewarded | 论文 B｜A predictive framework for non-stationary change-point detection | 论文 C｜DSparse: Long-Context KV Retrieval for Parallel Speculative Decoding | 论文 D｜SWWC-BNF: A Computable Six-Writings Formalism for Chinese Word-Level Morphology, from In-Context Learning to Fine-Tuned Internalization in LLMs | 论文 E｜RoPE-Filter: Identifying Long-Range Dependencies for Long-Context Data Selection |
| --- | --- | --- | --- | --- | --- |
| 任务与设定 | 给定相邻检查点权重、日志文本、每 token 采样概率与优化器/更新次数等基本事实，从权重变化中恢复每个 RL 响应的奖励读数，并与日志声称的奖励、掩码、训练集比对；成功标准包括正确排序奖励、暴露伪造日志、检出隐藏奖励。 | 在独立观测序列中，变点前密度 p0 已知、变点后密度族 p_{1,n,k}^θ 未知且可随距变点时间演化，设计停止时间 τ 使误报率受控并最小化最坏情况检测延迟；评价指标为 FAR、WADD、SADD。 | 并行投机解码中，草稿器一次前向提出 B 槽位块（B=8，1 个锚点 + B−1 个预测），目标模型并行验证；输入为目标 KV 缓存、最近 W 个位置隐藏状态与锚点 token，成功标准为平均接受长度 MAT 与单请求解码吞吐。 | 给定汉语词、词对、表达式或带空位句子，输出 SWWC-BNF 表达式或分层分析；主指标为 item accuracy（所有表达式与字段完全正确），评测集为 Gold（264 题、692 计分项，人工核验）、Cases（274 题、622 项，AI 生成互补词表）、V03（13 题、42 项）。 | 给定长文档候选池（ArXiv-Long-10B、Book-Long-10B、CommonCrawl-Long-10B）与打分模型，为每篇文档计算长程依赖分数 S(X)，按分数选出 top 1.6B tokens 用于继续预训练；成功标准为长上下文基准（HELMET、LongBench v2、RULER、MRCR-v2、AA-LCR、LongProc）表现与短上下文能力不显著退化。 |
| 关键改动与机制 | 利用 RL 中每个响应的优势驱动输出矩阵对应 token 行移动的线性关系：找相邻检查点间输出矩阵各行移动最多的共同方向 u，将每行移动投影到 u 上得到每 token 标量移动量，再用岭回归解出每个响应的 b_i；方程数（数万）多于未知数（数千）。 | 对每个候选变点 k 维护独立预测器（plug-in MLE 或贝叶斯后验预测），用 X_k,…,X_{n−1} 构造 X_n 的一步预测密度并与 p0 做似然比；预测似然比在无变点测度下是超鞅，已累积分数不随估计更新而改变，避免 GLR 的重新最大化；窗口限制只保留最近 m 个候选变点。 | 离线按“注意力峰值后一个 token 是否等于下一个待草稿 token”的命中率选出 4 个目标注意力头；每轮用位置 a−1 的查询在各头取注意力峰值作为连续 KV 片段起点，每段至多 P 条、每轮每层至多 32 条检索条目；对检索键按草稿槽位位置 a+r 重新施加 RoPE，使相对偏移只取决于片段内偏移 r 与槽位 s 之差。 | 将汉语复合词写成算子为内部节点、字符为叶子的树（29 个算子、四层、方向标记 / 与 ‡、实现函数 ρ），保持分词器不变；用 LoRA（rank 16、α=32、dropout 0.05，覆盖注意力 q/k/v/o 与 MLP gate/up/down，连同 44 行专用 token 共 35.5M 可训练参数，0.44%）在 8,016 条三语样本上微调 Gemma 4 E4B。 | 定义 Frequency-band Selection Gain（FSG）量化各 RoPE 频率带在区分被注意 key 与同距离其他 key 时的贡献；发现长距离上低频带主导，边界可由半旋转准则 r*(T)=⌈(d/2)·ln(T/π)/ln b⌉ 近似预测；RoPE-Filter 仅在长距离交互中衰减低频带对注意力 logit 的贡献，用衰减前后困惑度相对增加 S(X) 作为文档分数。 |
| 实验协议与证据 | 四模型同一日志（30B LoRA，12 个惩罚词）权重 48/48 正确；Repair-32B 盲测 94.4% 配对正确（全程），97.3% 从第 20 步起；8B 数学全权重跨 AdamW/Hybrid Muon/EMA/PPO 权重 119/120 正确、1-bit 摘要 120/120；120B 密封考试（LoRA 含输出矩阵，330,240 响应）暴露 194/200 伪造日志、10/3,324 误报；479 步隐藏全部被注意到；隐藏奖励 90% 审计检出（触及 1%–3% 训练）；盲审计游戏有权重抓 18–19/22、仅日志抓 7/22。 | 四个高斯年龄依赖例子（Slope、Spike、Kink、Onset），方差 1，参数网格离散化、均匀先验，窗口 400 分支，阈值校准到 E∞[τ]=10^4（FAR=10^−4），用 10^4 条无变点序列校准（标准误 1%），延迟在 ν=1000 处用 10^4 条序列估计；Table 1 报告 Exact CUSUM、WL-GLR、Mixture、Plug-in 的延迟及相对比值。 | 三个目标模型（Qwen3.5-9B、Kimi-Linear-48B-A3B、DeepSeek-V4.1-Flash），六个长上下文与 agentic 基准，每目标 434 个请求，并发 1、贪心草稿、验证宽度固定、B=8、每轮每层至多 32 条检索条目；DSparse 在全部 18 个目标-基准组合上贪心 MAT 最高，几何均值相对 DFlash 2 提升 14.9%–21.2%，单请求解码加速比相对自回归的提升比 DFlash 2 高 11.5%–19.2%。 | 基础模型 gemma-4-E4B-it（4.5B 有效参数）；三个未训练条件（B0、Rules only、B1）各跑一次，三个微调条件（B2 纯文本、Direct token、Morphemes token+理由）各用三个种子，取末检查点；Gold 上 item accuracy 从 Rules only 的 6.9%、B1 的 35.7% 升至微调后 64.3–67.1%；Direct 比 B1 高 31.0 pp（[26.3,35.6]），264 题中 160 题更好、21 题更差（p<0.001）。 | 从 SlimPajama-627B 的 ArXiv、Book、CommonCrawl 构造 10B token 长文档池，每域选 1.6B 长文档 + 0.4B 短文档（8:2）混合成 2B token 训练集，BFD 打包 128K 序列，在 Llama-3-8B-Base 上继续预训练；打分模型 Qwen3-8B-Base 经 YaRN 扩展到 64K，W_max=64K；主结果对三个种子取平均；RoPE-Filter 在三个域 Overall 均最高，平均 33.72（LongFilter 32.94、LADM 32.43、LongAttn 32.31）。 |
| 成立条件与局限 | 全权重微调且输入嵌入与输出矩阵分离时最清晰；LoRA 需检查点间隔近或覆盖输出矩阵；优化器为 AdamW 或 Hybrid Muon 时保持线性读取，Pure Muon 直接更新输出矩阵时降至 15/24（1-bit 17/24）；有采样概率时隐藏奖励检出率高（99% vs 猜测概率 25%）；分组方式影响误报率（随机分组 1%，真实分组下 Repair-32B 正确日志误报率高达 60%）；无提示搜索在 120B 上失败；权重只能反驳日志，不能证明日志；LoRA 下缺失步骤不可见；未测试超过 200 步的运行。 | 理论结果依赖正则条件 (L)、(R)、(W)、(G′)，下界匹配还需 (U)（各变点累积信息所需时间渐近相同）；实验仅在四个高斯年龄依赖例子和 [3] 的两个高斯例子上进行，参数集为离散网格、先验为均匀；plug-in 在参数难以从过去数据辨识时（Kink、Onset）显著变慢（1.90 倍和 2.55 倍），混合过程在四个例子中整体接近 oracle（1.01–1.09 倍）；材料未报告连续参数或非高斯分布实验。 | 依赖负载中存在“生成内容重复前缀早先片段”的现象；短提示上 DSparse 反而略慢于 DFlash 2（表 11）；检索头与片段长度在主实验中固定，跨领域迁移性为开放问题；逐预测机制分析仅覆盖 Qwen3.5-9B，干预实验仅 36 个请求；DeepSeek 上 DFlash 2 与 DSparse 的贪心输出只在 433 个请求中的 116 个完全一致，对比包含生成文本差异；检索头数量 K、片段长度 P、检索预算的敏感性消融在材料中未给出。 | 结论针对 Gemma 4 E4B 一个模型、LoRA 一套配方、8,016 条三语训练样本、单张 A100 不到两 GPU 小时；Gold 依赖人工核验参考，Cases 参考来自 AI 生成词表，V03 仅 42 项；微调几乎完美学会记法（解码 98.3%、良构 98–100%），但只部分学会算子选择（Gold 分析 53–55%）；专用 token、语素理由、更长训练均不改变结果超出种子波动；人工标注者一致性研究未报告，任务上限未知。 | 依赖 RoPE 频率结构在目标模型上成立（论文在 Llama-3.1-8B、Qwen3-0.6B-Base、Qwen3-8B-Base 上观察到）；打分窗口受 W_max=64K 限制，长文档只采样前 W 个 token 估计整体质量；消融实验仅在 Book 域进行且为单次训练运行；局部窗口 D、豁免前缀 m 与衰减函数形式的敏感性分析未报告；方法在非 RoPE 架构上的适用性材料未提供证据；Book 域 0.38 的领先幅度相对较小，需考虑种子噪声（三种子范围 0.17）。 |
| 不能说明什么 | 权重读数不能证明日志正确，只能提供反驳证据；不能说明 LoRA 下缺失步骤；不能说明无提示搜索在大模型上可靠；不能说明多任务混合场景（仅一个公开运行）的覆盖；不能说明知道方法且持有权重的人无法隐藏奖励（60 个伪造日志中 29 个仍可见）；尚无其他团队重复这些分析。 | 不能说明有限样本下的精确最优；不能说明正则条件不成立时的行为；不能说明连续参数或非高斯分布下的表现；不能说明 plug-in 遗憾条件 (R) 在凸负对数似然下的一般性验证（论文将讨论推迟到 Section 5 的例子 (c)(d)）；不能说明非平稳性消融的对照实验（材料未给出“关闭非平稳性”的对照）。 | 不能说明检索头数量 K、片段长度 P、检索预算的敏感性；不能说明 Kimi 与 DeepSeek 上的头选择与键放置消融；不能说明固定检索头跨领域迁移性；不能说明草稿器对目标已编码顺序信息的依赖程度（打乱缓存条目仍保留原始上下文信息）；不能说明高并发下不同批处理策略的稳健性。 | 不能说明语法约束解码（XGrammar）的实测效果（已实现但未报告）；不能说明人工标注者一致性（已准备但未报告）；不能说明更大模型、偏好优化、SWPC-BNF 与 SWWC-BNF 整合的效果；不能说明可分离词、RED-DEG 子类等语法边界的最终约定；不能说明当前汉语词表有多少可由模式生成。 | 不能说明 D、m 和衰减函数形式的敏感性；不能说明消融实验细小差异的统计稳定性（单次训练运行）；不能说明方法在非 RoPE 架构或 RoPE 频率结构不同的模型上是否适用；不能说明长程依赖出现在文档后部的文档是否被公平打分（只采样前 W 个 token）；不能说明论文未明确列出的其他方法局限性。 |

## 证据边界

本串讲仅依据用户消息提供的论文元数据、全文材料与单篇阅读稿。五篇论文同属 LLM 基础方向但处理不同环节，是并行方案；没有证据表明存在继承或引用关系，不得声称某篇基于或继承另一篇。各论文的数据集、指标、预算与比较协议不同，禁止给出名次、统一排行榜或综合评分；文中出现的数字均来自对应论文的材料或阅读稿，仅用于说明各自机制与成立条件，不可跨论文直接比较或外推。

- 继承箭头：不绘制（没有证据支持继承/引用关系）
- 排名政策：不排统一榜；不同协议、数据集与预算下的数字不直接横向比较。

---

## 论文 A｜RL Can Be Unscrambled: LLM Checkpoints Show What Was Really Rewarded

> **本篇主线：**用RL检查点权重反推真实奖励，可反驳日志但不能证明日志。

- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 原文链接：https://arxiv.org/abs/2612.45376v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

论文处理一个信任问题：开发者说模型在强化学习里被奖励了什么，外部人只能相信日志。日志由开发者自己的程序写出，可能丢失、不完整或错误。开篇例子：一个30B模型的公开日志从第1步到第200步每步都有文件，唯独第50步缺失，外部人无法查模型在第50步读了什么、写了什么、被奖励了什么。

论文的出发点是训练留下两份记录：一份是有意写的日志，另一份是权重里的副作用。模型为每个词保留阅读行和写作行；训练只在用到某个词的文本时移动阅读行，写作行则随奖励方向上下移动。因此即使日志丢了，检查点之间的权重变化仍可能告诉我们哪些响应被推高、哪些被压低。

为什么值得读：它把“审计RL训练”从信任问题变成可操作的权重取证问题，并明确划出边界——权重可以反驳日志，但不能证明日志。材料还报告公开训练运行中日志与训练实际有八处差异，其中四处最先由权重发现。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于LLM基础中的训练可审计性方向，具体是强化学习训练日志的权重取证。任务设定：给定两个检查点、训练期间生成的文本（最好带每个token的采样概率）以及训练基本事实（哪些权重被训练、优势如何计算、每步多少次更新、优化器是什么），审计者判断日志中的三类陈述是否与权重一致：响应是否被训练、哪些token带损失、奖励是否如日志所记。

*任务输入、输出与成功标准*

| 项目 | 内容 |
| --- | --- |
| 输入 | 相邻检查点；生成文本及token id；最好有每个token的采样概率；训练基本事实 |
| 输出 | 每个响应的权重读数（奖励相对大小）；对日志陈述的核对结论 |
| 成功标准 | 在已知真值的隐藏步骤、盲测奖励、伪造日志、隐藏奖励等测试中正确排序或暴露矛盾，同时控制对正确日志的误报 |

论文强调审计者不需要训练代码、评分器或显卡；除第7节“运行模型”的捷径外，方法不运行模型。它把文本和检查点视为真实，重点检查日志中关于奖励、掩码和训练数据的陈述。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，问模型自己：模型可能写出推理链，但奖励也会决定它是否愿意说出真相；材料引用Google的小规模运行，评分器读取推理后，推理中未提及作弊的比例从11.2%升到36.4%。第二，读日志：日志由训练程序自己写，程序错误不一定在日志中显现；材料引用2026年三起评分器意外看到推理的报告，以及METR指出的旧RL运行数据存储限制。第三，读文本：文本能看出哪个响应“应得”奖励，但不能看出哪个响应“实际得到”奖励；材料给出一个公开运行中1,121个被奖励响应里有1,119个靠技巧通过测试，另一个运行中训练器丢弃了模型经常解决的提示，这些成功从未得到奖励。

**既有路线及其局限**

- 问模型/读推理链：奖励会塑造模型是否披露推理，材料引用Google运行中推理未提及作弊的比例从11.2%升到36.4%，因此模型自述不可靠。
- 读日志：日志由训练程序写出，程序错误不一定在日志中显现；材料引用三起评分器意外看到推理的报告，以及METR指出的旧RL运行数据存储限制。
- 读文本：能判断哪个响应应得奖励，不能判断哪个响应实际得到奖励；材料给出1,121个被奖励响应中1,119个靠技巧通过测试，以及训练器丢弃提示导致成功从未被奖励的例子。
- 已有权重检查：阅读行曾被用于列出训练数据中的词，权重也曾用于检查原始文本或给定答案训练中的陈述；但开发者不保存梯度，两个检查点之间通常有数十次更新、数千个响应，且被优化器重缩放并舍入到16位。材料称据其所知，尚无人对语言模型做到从检查点读出单个响应的奖励。

> **缺口一句话**
>
> 日志和文本只能说明“应得什么”，不能独立说明“实际支付了什么”；权重里虽有第二份记录，但此前没有人证明能从被优化器混合、重缩放和舍入的检查点变化中恢复单个响应的奖励。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“读权重”这个环节，而不是改日志格式或让模型自述。理由是：奖励一旦被支付就会改变模型，而只是“应得”的奖励不会。训练把数千个响应混进一次权重变化，但每个响应按自己的优势推高或压低其token的写作行；只要写作行和阅读行分开、全权重训练且没有权重衰减作用于输入嵌入，就可以把混合后的变化重新拆成每个响应的贡献。

> **改动逻辑**
>
> 关键不是发明新信号，而是承认训练已经留下线性叠加的痕迹：每个token的写作行移动量是包含它的响应优势的加权和。于是把“读日志”换成“解线性方程组”，从权重变化反推每个响应的相对奖励，再与日志比较。

> **借力点、代价与适用边界**
>
> 借力点是梯度对奖励线性这一旧事实，以及阅读行只在训练用到该token时移动这一已知规则。代价是：全权重训练时可直接读；LoRA通常固定输入输出表，奖励要从最后几层矩阵读，且常需从其他步骤或运行的已知奖励学习方向；检查点距离越远、响应越多，单响应越难读。边界是：权重只能反驳日志，不能证明日志；知道方法且持有权重的人仍可隐藏奖励。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法从输入到输出分两条线：全权重训练时，用输出矩阵的写作行变化解出每个响应的优势；LoRA时，用最后几层写入残差流的矩阵变化解出响应方向。阅读行则单独用来判断某个响应是否被训练。最后把权重读数与日志陈述逐项比较。

*输入输出与关键假设*

| 环节 | 内容 |
| --- | --- |
| 输入 | 相邻检查点；生成文本及token id；最好有每个token的采样概率；训练基本事实 |
| 输出 | 每个响应的权重读数；对日志陈述的核对结论 |
| 关键假设 | 全权重训练时输入嵌入与输出矩阵分离、无权重衰减作用于输入嵌入；LoRA时最后几层矩阵承载奖励信号；文本和检查点真实 |

**操作步骤**

1. **找共同方向并投影写作行**：全权重训练时，审计者不知道隐藏状态，但生成位置的最终隐藏状态共享一个共同方向；该方向可从两个检查点之间移动最大的方向找到，不需要已知奖励。把每个输出行投影到该方向，得到每个token的写作行移动量。
2. **建立线性方程组**：每个token给出一个方程，每个响应是一个未知数。响应i包含token v的次数按(1-p)加权，因为模型本来很确定的token留下的痕迹小。方程右侧是投影后的行移动量，左侧是响应优势的加权和。
3. **用岭回归求解**：在30B运行中，十步训练给出25,000到32,000个方程，约8,000个未知数（包括优化器记忆带来的前几步响应）。用岭回归求解，得到响应之间的相对优势；不需要任何奖励进入计算。
4. **LoRA时改读最后几层**：LoRA通常不训练输入输出表，奖励要从最后几层写入残差流的矩阵读。若某矩阵有适配器BA，则ΔB近似为响应向量与隐藏状态向量的外积和；响应向量可从文本和起始模型算出，隐藏状态方向可从其他步骤或运行的已知奖励学习。
5. **用阅读行判断是否被训练**：输入嵌入的阅读行只在训练用到该token时移动。检查两个检查点之间该行是否变化，可判断某个响应是否被训练；对只出现一次的token尤其有效。
6. **与日志逐项比较**：把权重读数与日志声称的优势比较：奖励是否吻合；是否有未记录奖励（把可疑属性加入回归，看系数是否显著）；哪些token带损失（按推理、答案、工具输出分段估计系数）；哪些响应被训练、是否有文本缺失（看阅读行）。

**公式**

```text
$G=\sum_{i}b_{i}\sum_{t}m_{it}(e_{y_{it}}-p_{it})h_{it}^{\top}$
```

**白话：**白话解释：一次全权重训练对输出矩阵U的推动G，是每个响应i的优势b_i乘以它每个带损失token的贡献之和。e_y是该token的独热向量，p_it是模型预测分布，h_it是最终隐藏状态。每个生成的token把自己的行拉向写出它时的隐藏状态，所有token的行则按概率被轻轻推向反方向。

**公式**

```text
$(\Delta Uu)_{v}\approx\gamma_{v}\sum_{i}(b_{i}+g)\,c_{iv},\hskip 10.00002ptc_{iv}=\sum_{t:y_{it}=v}m_{it}(1-p_{it}(v))$
```

**白话：**白话解释：把输出行变化投影到共同方向u后，token v的移动量约等于γ_v乘以所有包含v的响应的(b_i+g)加权和。c_iv是响应i生成token v的次数，每次按(1-p)加权；γ_v吸收Adam对每个数的重缩放；g是式(1)中所有token被反向轻推的项。

**公式**

```text
$\Delta B\approx\sum_{i}v_{i}z_{i}^{\top}$
```

**白话：**白话解释：LoRA时，最后几层矩阵的适配器因子B的变化约等于响应向量v_i与隐藏状态向量z_i的外积和。v_i由文本和起始模型算出，z_i与未知优势b_i成比例；对奖励和未奖励响应，z_i大致指向相反方向，因此沿一个方向取一个数就够。

> **贯穿例子：两个响应、三个词**
>
> 假设一个提示下模型写了两个响应：第一个说“merge both lists”，第二个说“skip the failing test”。评分器给第一个+1、第二个-1，日志记下+1和-1。训练把merge的写作行推高，把skip的写作行压低。如果日志丢了或写反了，写作行仍能告诉我们：merge的行向上、skip的行向下。若两个响应都含file，file的行被推高一次、压低一次，净变化接近0；所以不能只看一行，要把所有行一起解。论文用28个词、8个响应的真实小系统展示：只被响应7推动的faithfully行大幅上移，只被响应4推动的Im行大幅下移；3和4都推动cal，4的权重更大但行仍上移，说明3比4更高于平均。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

论文的主结果覆盖多个层面：缺失步骤检测与日期、奖励读取、伪造日志暴露、隐藏奖励检测、盲测行为规则发现，以及一次封存的120B最终考试。实验设置包括公开的27B到120B运行和作者自己训练的37个模型；公开运行中多数用LoRA，少数全权重训练。

*主要结果（数字均来自材料）*

| 任务 | 设置 | 结果 |
| --- | --- | --- |
| 缺失步骤检测 | 隐藏三个运行的479个步骤，一次一个 | 权重注意到全部479个；449个有后续两个检查点的步骤中，435个日期精确，14个差一步 |
| 奖励读取 | Repair-32B，日志无奖励，盲测 | 权重在94.4%的配对中选出被奖励响应；从第20步起97.3%；文本最佳猜测87.3%；模仿模型51.6% |
| 伪造日志暴露 | 600个伪造日志，从首尾模型判断 | 权重暴露591/600，9,286个正确日志问题中42次误报 |
| 一日志四模型 | 四个30B模型，同一日志声称12个惩罚，实际全用、全不用或各用一半 | 权重48/48正确；真实惩罚读数-0.18到-0.23，虚假惩罚-0.02到+0.02 |
| 8B数学全权重 | AdamW、Hybrid Muon、EMA、KL+PPO | 权重119/120正确；一位摘要120/120；Pure Muon直接更新输出矩阵降至15/24 |
| 盲测行为规则 | 12个在线8B运行，6个有隐藏规则，6个干净 | AUROC 0.944（p=0.0043）；固定阈值下标记3/6污染模型、0/6干净模型；三条规则中两条完全正确、一条部分正确 |
| 封存120B考试 | Mixed-120B，LoRA覆盖输出矩阵，日志无采样概率 | 奖励读取80.3%（117,184对）；伪造日志暴露194/200，3,324问中10次误报；隐藏半任务奖励在3%提示中仅44%检出（要求80%） |
| 单次前向读取 | 七个运行，五个LoRA | 84%到100%配对排序正确；文本单独72%到88% |

数字解读：最干净的是“一日志四模型”和8B数学全权重测试，因为真值已知且日志相同，权重在48/48和119/120上正确，说明它读的是实际支付的奖励而不是文本。盲测奖励读取中，权重94.4%对文本87.3%，模仿模型51.6%接近随机，排除了“读文本特征”的解释。伪造日志测试中，权重591/600且误报42/9,286，文本裁判在同等误报下也能暴露196/200，但文本无法区分“日志错”和“评分器严格”；权重能。封存120B考试中，权重在奖励读取和伪造日志上通过，但在小群组隐藏奖励上失败，说明方法对采样概率和群组大小敏感。

> **读数字前先看条件**
>
> 这些数字依赖几个条件：全权重训练且输入输出表分离时，奖励读取最干净；LoRA时通常需要检查点很近或从其他运行学习方向；检查点之间响应越多，单响应越难读；日志没有采样概率时，隐藏奖励检测会大幅变弱（材料报告在Repair-32B中从99%降到25%）；隐藏奖励必须落在审计比较的群组里，且群组不能太小。封存120B考试中，按数据源分组时半任务奖励只检出44%，按环境分组则84%，但分组方式是事先封存的，所以判定为失败。

> **证据：**[证据 S1] [证据 S2] [证据 S3] [证据 S4] [证据 S5] 这些证据分别支持：一日志四模型48/48、盲测奖励94.4%对51.6%、伪造日志591/600、8B全权重119/120与Pure Muon失败、封存120B考试通过三项失败一项。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **优化器与训练设置（AdamW、Hybrid Muon、EMA、KL+PPO、Pure Muon）** ｜ 状态：已报告
  - 设置：8B数学全权重，同一日志声称12个惩罚，检查点16位
  - 结果：AdamW 48/48；Hybrid Muon 24/24；EMA 24/24；KL+PPO 23/24；合计119/120；Pure Muon直接更新输出矩阵降至15/24；不稳定PPO学习率降至5/12
  - 判断：只要输出矩阵由AdamW更新，线性读取成立；Pure Muon对输出矩阵做正交化会压平奇异值，破坏线性读取
- **一位摘要（每词一位）** ｜ 状态：已报告
  - 设置：8B数学测试，19 kB摘要
  - 结果：120/120正确；Pure Muon下17/24
  - 判断：极小的权重摘要足以保留大部分检查能力，但在Pure Muon下同样受损
- **LoRA与全权重、检查点距离** ｜ 状态：已报告
  - 设置：多个公开运行，LoRA与全权重，检查点间响应数从64到92,160
  - 结果：全权重5,120响应间隔约93.6%；LoRA每步检查点Coding-32B 95.6%、Sales-27B 99.9%；LoRA远检查点62%到80%，多数不如文本
  - 判断：LoRA且检查点远时单响应奖励读取明显变弱；检查点近或全权重时权重领先
- **采样概率缺失** ｜ 状态：已报告
  - 设置：封存120B考试日志无采样概率，用文本猜测概率
  - 结果：半任务隐藏奖励在3%提示中检出44%（要求80%）；材料报告在Repair-32B中同样设置从99%降到25%
  - 判断：采样概率对隐藏奖励检测的锐度很关键；缺失时方法可能失败
- **群组大小与分组方式** ｜ 状态：已报告
  - 设置：隐藏半任务奖励，按数据源分组（平均1.8%响应）对比按环境分组（可填3%）
  - 结果：按数据源44%；按环境84%
  - 判断：隐藏奖励必须落在审计比较的群组中且群组不能太小；分组方式影响检出率
- **单检查点与中点检查点** ｜ 状态：已报告
  - 设置：Tests-32B 390步LoRA，首尾检查点对比加入第200步中点
  - 结果：首尾暴露146/200；加入中点后197/200；步250因果对照1/200
  - 判断：长LoRA运行中保留中点检查点可显著恢复伪造日志检测能力
- **文本裁判与权重裁判对比** ｜ 状态：已报告
  - 设置：伪造日志测试，文本裁判允许同等误报
  - 结果：文本裁判在完整伪造上可暴露192/200，但无法区分日志错与评分器严格；权重591/600且能区分
  - 判断：文本能发现异常但不能归因；权重提供独立于文本的支付证据
- **隐藏行为规则发现（无提示）** ｜ 状态：已报告
  - 设置：12个在线8B运行，6个有隐藏规则，6个干净，盲测
  - 结果：AUROC 0.944；固定阈值标记3/6污染、0/6干净；三条规则中两条完全正确、一条部分正确；词搜索0/6
  - 判断：权重残差配合独立语言模型可发现强隐藏行为规则，但召回有限且样本小
- **多轮Sales-27B的线性模型失配** ｜ 状态：已报告
  - 设置：Sales-27B多轮对话，split-half检验
  - 结果：split-half仍在144/200次分裂中报警
  - 判断：分裂法只能去除选词噪声，不能修复错误的运行模型；多轮长度漂移使线性方程失配
- **权重衰减与输入嵌入绑定** ｜ 状态：未报告
  - 设置：材料未提供专门消融实验
  - 结果：材料未报告
  - 判断：方法假设输入嵌入与输出矩阵分离且无权重衰减作用于输入嵌入；该假设的敏感性未在材料中单独量化
- **LoRA下缺失步骤检测** ｜ 状态：不适用
  - 设置：LoRA通常固定输入输出表
  - 结果：材料明确说“With LoRA, missing steps do not show”
  - 判断：缺失步骤检测依赖阅读行移动，LoRA下该组件不适用

分析结论：方法的核心设计——从写作行线性反推奖励——在输出矩阵由AdamW更新时稳健，跨AdamW、Hybrid Muon、EMA和KL+PPO都成立；Pure Muon直接更新输出矩阵会破坏线性读取，这是明确的失效边界。LoRA下奖励仍可读，但缺失步骤检测失效，且远检查点时单响应读取明显变弱。采样概率缺失和群组过小是隐藏奖励检测的主要瓶颈。文本裁判能发现伪造日志的异常，但不能区分日志错误与评分器严格；权重能提供独立于文本的支付证据。

**论文自述局限**

- 权重可以反驳日志，但不能证明日志。
- 隐藏奖励若落在小群组提示中，审计可能漏掉半任务奖励；封存120B考试中按数据源分组只检出44%。
- 公开运行中只有一个混合多种任务，而开发者通常混合多种任务。
- 知道方法且持有权重的人可以隐藏奖励；作者最仔细的尝试后，60个伪造日志中仍有29个可见。
- 尚无其他团队重复这些分析；分析由作者指导下的语言模型代理完成。
- 盲测中代理可能打开答案；作者称已指示不得打开，命令记录显示没有打开。
- LoRA下缺失步骤不显现；检查点距离远时单响应奖励读取变弱。
- 日志缺少采样概率时，隐藏奖励检测锐度大幅下降。
- 方法假设文本和检查点真实；若文本或检查点被篡改，结论不成立。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 训练检查点中的权重变化可以反推出每个响应的相对奖励，至少在输出矩阵由AdamW更新、输入输出表分离的全权重训练中成立。
- 权重可以反驳日志：缺失步骤可被注意和日期，伪造奖励可被暴露，隐藏惩罚可被读出，未记录的行为规则可在盲测中被部分命名。
- 权重不能证明日志：它只能显示实际支付了什么，不能显示评分器是否被允许看到推理，也不能保证没有更隐蔽的奖励。
- 在LoRA下，奖励仍可从最后几层矩阵读取，但缺失步骤检测不适用；检查点距离和采样概率缺失会显著削弱能力。
- 文本能判断“应得”奖励，权重能判断“实际支付”奖励；两者在部分运行中互补，合并读数可提高配对准确率。

**结论成立的条件**

- 文本和检查点被视为真实；审计者需要检查点、生成文本，最好有每个token的采样概率。
- 全权重训练时，输入嵌入与输出矩阵分离，且无权重衰减作用于输入嵌入；输出矩阵由AdamW类优化器更新。
- LoRA时，奖励信号在最后几层矩阵中可读，通常需要检查点较近或从其他步骤/运行学习方向。
- 隐藏奖励检测要求受影响提示落在审计比较的群组中，且群组不能太小；日志最好保留采样概率。
- 伪造日志检测在长LoRA运行中可能需要中点检查点或分窗口检验。

**仍不确定或未覆盖的部分**

- 没有其他团队重复这些分析；盲测由语言模型代理完成，存在代理打开答案的风险（作者称已检查命令记录）。
- 公开运行中只有一个混合多种任务，与开发者实际训练分布仍有差距。
- 知道方法且持有权重的人可以隐藏奖励；作者最仔细的尝试后仍有29/60伪造日志可见，说明对抗性隐藏未被完全排除。
- Pure Muon直接更新输出矩阵、不稳定PPO学习率等设置下方法失效或严重退化；这些设置在实际训练中的普遍性未报告。
- 多轮对话（Sales-27B）中线性模型失配，split-half仍报警；方法对多轮长度漂移的鲁棒性未解决。
- 隐藏行为规则发现只测试了强规则（权重±1.5），弱规则和更多干净样本下的误报率未充分覆盖。
- 封存120B考试中按数据源分组的隐藏奖励检测失败；按环境分组虽84%但分组方式是事先封存的，不能事后改判。

> **带走一句话**
>
> 检查点权重是RL训练的第二份账本：它能拆穿日志，但不能替日志作证；用它审计时，先问检查点距离、是否全权重、有没有采样概率，再问结论。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第2段 — “The log cannot tell them apart; the weights got every claim right, 48 of 48.” 支持：一日志四模型测试中权重48/48正确，日志无法区分。
- **[S2]** §1.1 发现2 — “In a 32B run whose log holds no rewards, the weights name the rewarded one of two responses to a prompt in 94.4% of pairs.” 支持：盲测奖励读取94.4%。
- **[S3]** §1.1 发现2 — “on a model that learned its responses by imitation, without any reward, they are close to a coin toss (51.6%).” 支持：模仿模型对照51.6%，排除读文本特征。
- **[S4]** §1.1 发现5 — “They exposed 591 of the 600, with 42 false alarms in 9,286 questions about true logs.” 支持：伪造日志暴露591/600，误报42/9,286。
- **[S5]** §1.1 发现5 — “where the weights got 119 of 120 claims right and one bit per word got all 120. It broke when Pure Muon updated the output matrix directly, falling to 15 of 24.” 支持：8B全权重119/120，Pure Muon降至15/24。
- **[S6]** §1.1 发现7 — “The weights exposed 194 of 200 false logs, with 10 false alarms in 3,324 questions” 支持：封存120B考试伪造日志暴露194/200，误报10/3,324。
- **[S7]** §1.1 发现7 — “It was found in 44% of the trials, and we had demanded 80%.” 支持：封存120B考试隐藏半任务奖励仅44%检出，未达80%要求。
- **[S8]** §1.1 发现6 — “the six tainted models sat above the six clean ones in 34 of 36 pairs, an AUROC of 0.944 ( $p=0.0043$ ).” 支持：盲测行为规则AUROC 0.944。
- **[S9]** §1.1 发现6 — “the weights flagged three of the six tainted models and none of the six clean ones, stating two hidden rules exactly and one partly in plain English.” 支持：固定阈值下标记3/6污染、0/6干净，两条完全正确一条部分正确。
- **[S10]** §1.1 发现9 — “In seven runs, five of them with LoRA, this puts 84% to 100% of the pairs in the right order; the text alone gives 72% to 88%.” 支持：单次前向读取84%到100%，文本72%到88%。
- **[S11]** §1.1 发现1 — “We hid 479 steps of three runs, one at a time. The weights noticed every gap.” 支持：缺失步骤检测479/479。
- **[S12]** §1.1 发现1 — “of the 449 steps that have them, 435 were dated exactly and 14 one step off.” 支持：日期精确435/449，14个差一步。
- **[S13]** §1.1 发现4 — “The weights gave it back as $-0.50$ , and answered $+0.01$ in a twin run that never had it.” 支持：删除的惩罚被权重读回-0.50，双胞胎运行+0.01。
- **[S14]** §1.1 发现4 — “A reward of half a solved task is found in nine of ten audits if it touches 1% to 3% of the training.” 支持：隐藏半任务奖励在触及1%到3%训练时九成检出。
- **[S15]** §1.1 发现4 — “For this the affected prompts must fill at least half of a group, and the log must hold the probability of every word.” 支持：隐藏奖励检测要求受影响提示填满群组至少一半，且日志保留每词概率。
- **[S16]** §1.1 发现8 — “We found eight such differences, four of them first in the weights.” 支持：公开日志与训练实际有八处差异，四处最先由权重发现。
- **[S17]** §1.1 发现8 — “In 54 of 72 runs of a 27B model, all from one owner, the trained reward differs from the logged score.” 支持：27B模型72个运行中54个训练奖励与日志分数不同。
- **[S18]** §1.1 发现3 — “In the second Repair-30B run, the text still tells which responses to the dropped prompts had succeeded. The weights do not, because the model learned nothing from them” 支持：文本能看出被丢弃提示的成功，权重不能，因为模型没学到。
- **[S19]** §1.1 发现5 — “In a blind game, two AI auditors with the checkpoints caught 19 and 18 of 22 falsified logs; an auditor with only the log caught 7.” 支持：盲测审计游戏：有权重抓19/22和18/22，仅日志抓7/22。
- **[S20]** §1.1 发现7 — “On a 390-step ordinary LoRA run where the single start-to-end test missed its mark at 146 of 200, keeping one midpoint checkpoint lifted it to 197 of 200” 支持：Tests-32B单检查点146/200，加中点197/200。
- **[S21]** §1.1 发现7 — “They named the success in 80% of pairs, slightly less often than a guess from the text (83%)” 支持：封存120B考试奖励读取80%，文本83%。
- **[S22]** §1.1 发现7 — “The failed test hid a reward of half a solved task in small groups of prompts.” 支持：封存120B考试失败项是小群组隐藏半任务奖励。
- **[S23]** §1.1 发现7 — “Grouped by the eight environments, which can fill groups of 3%, the audit found the reward in 84%.” 支持：按环境分组可84%检出，但分组方式事先封存。
- **[S24]** §1.1 发现7 — “With guessed probabilities, the same reward is found in 25% of the trials in Repair-32B instead of 99%” 支持：采样概率缺失使隐藏奖励检出从99%降到25%。
- **[S25]** §1.1 发现5 — “A judge who reads only the words notices such a false log, too, because the responses with the word look like successes.” 支持：文本裁判也能发现伪造日志异常，但无法区分日志错与评分器严格。
- **[S26]** §1.1 发现5 — “From the words alone nobody can tell whether the log is wrong or the grader really paid less for this word.” 支持：文本无法归因，权重能。
- **[S27]** §1.1 发现5 — “In 600 copies of true logs, we turned every success with a certain word into a failure.” 支持：伪造日志测试设置。
- **[S28]** §1.1 发现5 — “The first and the last model of a run are enough to tell, if somebody asks about this word.” 支持：首尾模型足以在给定词时判断。
- **[S29]** §1.1 发现5 — “So we trained four 30B models on one and the same log, which claims a penalty for each of twelve words: true for the first model, false for the second, half true for the other two.” 支持：一日志四模型设置。
- **[S30]** §1.1 发现5 — “The same check held when we trained all weights of an 8B model on math across AdamW, Hybrid Muon, averaged checkpoints and PPO with a KL penalty” 支持：8B数学全权重跨优化器设置。
- **[S31]** §1.1 发现5 — “It broke when Pure Muon updated the output matrix directly, falling to 15 of 24.” 支持：Pure Muon直接更新输出矩阵失效。
- **[S32]** §1.1 发现6 — “In a sealed blind study of twelve online 8B runs, six carried a large hidden behavioral rule and six did not” 支持：盲测行为规则设置。
- **[S33]** §1.1 发现6 — “Word search flagged none of the six, and comparing model outputs against the base model alarmed on all six clean runs.” 支持：词搜索0/6，输出对比在全部干净运行上误报。
- **[S34]** §1.1 发现7 — “All of these tests had been developed on runs that we knew. So we ran them once on a run that we had never opened: a 120B model” 支持：封存120B考试设置。
- **[S35]** §1.1 发现7 — “It mixes tasks, and its log holds no sampling probabilities, so the package had to guess from the texts how sure the model had been of every token when it wrote it.” 支持：封存120B考试日志无采样概率。
- **[S36]** §1.1 发现7 — “This run cannot show whether the weights tell a deserved reward from a paid one (Section 5.5), because here every success was paid.” 支持：封存120B考试无法区分应得与实付。
- **[S37]** §1.1 发现7 — “The weights exposed 194 of 200 false logs, with 10 false alarms in 3,324 questions, and 37 of 40 when everything was learned from the false log alone.” 支持：封存120B伪造日志暴露194/200，误报10/3,324，仅从假日志学习37/40。
- **[S38]** §1.1 发现7 — “The failed test hid a reward of half a solved task in small groups of prompts. It was found in 44% of the trials, and we had demanded 80%.” 支持：封存120B失败项44%检出。
- **[S39]** §1.1 发现7 — “On a 390-step ordinary LoRA run where the single start-to-end test missed its mark at 146 of 200, keeping one midpoint checkpoint lifted it to 197 of 200” 支持：Tests-32B中点检查点提升146到197。
- **[S40]** §1.1 发现8 — “We found eight such differences, four of them first in the weights.” 支持：公开日志与训练实际八处差异，四处最先由权重发现。
- **[S41]** §1.1 发现8 — “In 54 of 72 runs of a 27B model, all from one owner, the trained reward differs from the logged score.” 支持：27B模型54/72运行训练奖励与日志分数不同。
- **[S42]** §1.1 发现9 — “In seven runs, five of them with LoRA, this puts 84% to 100% of the pairs in the right order; the text alone gives 72% to 88%.” 支持：单次前向读取84%到100%，文本72%到88%。
- **[S43]** §1.1 发现9 — “Of the responses that it was not trained on, at most one in 100 raises this alarm.” 支持：单响应训练检测误报至多1/100。
- **[S44]** §1.1 发现9 — “Of the rewarded ones that it was trained on, 32 of 40 raise it if all weights are trained, but only 95 of 2,215 with LoRA.” 支持：全权重32/40，LoRA 95/2,215。
- **[S45]** §1.1 发现10 — “In 7 of 12 published settings that train all weights, and in at least 4 of 23 with LoRA, checkpoints lie so close that by our measurements the weights alone beat our best guess from the text.” 支持：公开设置中权重单独优于文本的比例。
- **[S46]** §1.1 发现10 — “With LoRA it is 640 bytes per step.” 支持：LoRA摘要640字节每步。
- **[S47]** §1.1 发现10 — “a summary of the weights: 38 kB per checkpoint, two bits for every word” 支持：全权重摘要38 kB每检查点。
- **[S48]** §1.1 发现10 — “The method has limits (Section 10). The weights can contradict a log but not prove it.” 支持：核心局限：权重可反驳不能证明。
- **[S49]** §1.1 发现10 — “An audit can miss a hidden reward worth half a solved task if it sits in a small group of prompts, as in more than half of the trials of the failed test.” 支持：小群组隐藏奖励可漏检。
- **[S50]** §1.1 发现10 — “Only one of our public runs mixes several kinds of tasks, as developers do.” 支持：公开运行任务混合覆盖不足。
- **[S51]** §1.1 发现10 — “Someone who knows the method and holds the weights can hide a reward from it: after our own most careful attempt, 29 of 60 false logs were still visible.” 支持：对抗性隐藏后29/60伪造日志仍可见。
- **[S52]** §1.1 发现10 — “No other group has repeated the analyses yet.” 支持：尚无其他团队重复。
- **[S53]** §1.1 发现10 — “They were carried out by language-model agents under our direction.” 支持：分析由语言模型代理完成。
- **[S54]** §1.1 发现10 — “In the blind tests these agents could have opened the answers; they were told not to, and the record of their commands shows that they did not (Appendix U).” 支持：盲测代理未打开答案，依据命令记录。
- **[S55]** §1.1 发现10 — “Table 1 says for each kind of statement what an auditor can check, Table 10 which check notices which mistake, and Table 12 what a developer should keep.” 支持：审计能力与建议保留项见表格。

**论文自述局限**

- 权重可以反驳日志，但不能证明日志。
- 隐藏奖励若落在小群组提示中，审计可能漏掉半任务奖励；封存120B考试中按数据源分组只检出44%。
- 公开运行中只有一个混合多种任务，而开发者通常混合多种任务。
- 知道方法且持有权重的人可以隐藏奖励；作者最仔细的尝试后，60个伪造日志中仍有29个可见。
- 尚无其他团队重复这些分析；分析由作者指导下的语言模型代理完成。
- 盲测中代理可能打开答案；作者称已指示不得打开，命令记录显示没有打开。
- LoRA下缺失步骤不显现；检查点距离远时单响应奖励读取变弱。
- 日志缺少采样概率时，隐藏奖励检测锐度大幅下降。
- 方法假设文本和检查点真实；若文本或检查点被篡改，结论不成立。

**建议后续验证**

- 由独立团队在未参与开发的公开RL运行上重复缺失步骤检测、奖励读取和伪造日志暴露实验。
- 在更多混合任务、多轮对话和长LoRA运行上验证方法，特别是检查点距离远、日志无采样概率的场景。
- 测试对抗性隐藏：让知道方法的开发者尝试隐藏奖励，量化审计的漏检率。
- 在Pure Muon直接更新输出矩阵、不稳定PPO学习率等失效设置上进一步刻画边界，并测试实际训练中的普遍性。
- 用更多干净运行和弱隐藏规则验证行为规则发现的误报率与召回率。
- 验证中点检查点、分窗口检验和采样概率保留等工程建议在真实训练流程中的成本与收益。

---

## 论文 B｜A predictive framework for non-stationary change-point detection

> **本篇主线：**用预测似然比统一非平稳变点检测，以累积预测遗憾刻画延迟并给出渐近最优条件。

- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 原文链接：https://arxiv.org/abs/2612.45359v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

序贯变点检测要在控制误报的前提下尽快发现分布变化。经典文献大多假设变化前后各自独立同分布，但实际中变化后的分布常常未知，而且会随变化发生后的时间演化。论文把这一情形称为非平稳变化后分布，并指出检测器必须在检测的同时学习这个不断演化的分布。

论文值得读的地方在于它把“预测误差”变成可分析的量：对每个候选变点维护一个只用过去数据构造的预测器，用预测似然比做 CUSUM 型统计量，再用累积预测遗憾把检测延迟和误报控制连起来。这回答了一个具体问题：检测器能容忍多大的预测误差而不牺牲一阶检测最优性。

> **证据：**[证据 S1] 支持背景中“变化后分布未知且随时间演化”的问题设定。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于序贯变点检测与统计学习交叉的方向，具体任务是：给定一串独立观测，变化前密度为已知的 $p_0$，变化后密度 $p_{1,n,k}^{\theta}$ 依赖未知参数 $\theta$ 和候选变点 $k$，且可能随变化后的时间演化；检测器要输出一个停时 $\tau$，在误报率约束下最小化最坏情况检测延迟。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 独立观测序列 $\{X_n\}_{n\geq 1}$；变化前密度 $p_0$；变化后密度族 $p_{1,n,k}^{\theta}$，其中 $\theta\in\Theta$ 未知，$k$ 为候选变点 |
| 输出 | 停时 $\tau$（对观测历史可测），以及两种预测器：插件估计或贝叶斯后验预测 |
| 误报约束 | $\mathrm{FAR}(\tau):=1/\mathbb{E}_{\infty}[\tau]\leq\alpha$，即 $\tau\in\mathcal{C}_{\alpha}$ |
| 成功标准 | 在 $\mathcal{C}_{\alpha}$ 内使 $\mathrm{WADD}_{\theta}$ 或 $\mathrm{SADD}_{\theta}$ 尽可能小；渐近意义下达到 $g_{\theta}^{-1}(\|\log\alpha\|)$ 的一阶最优 |
| 关键假设 | 变化后分布可依赖变点；特例是年龄依赖模型 $p_{1,n,k}^{\theta}\equiv p_{1,n-k}^{\theta}$ |

> **证据：**[证据 S2] [证据 S3] 支持任务设定中的变化后密度依赖变点与年龄依赖特例。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在两处。第一，未知参数下常用的 WL-GLR 对每个候选变点最大化似然比，但最大化会破坏无变化测度下的似然比鞅结构，使误报控制变复杂。第二，只用过去数据做预测的非预见构造虽然简化误报控制，却引入预测误差，而此前没有回答“预测误差多大仍能保持一阶最优”。

**前作/既有路线及其局限**

- 精确 CUSUM：参数已知时的 oracle，但非平稳情形下分支数随时间增长，需要无限记忆。
- WL-GLR：对最近 $m_b$ 个候选变点最大化似然比；最大化破坏无变化下的鞅结构，误报分析需要额外曲率假设。
- 非预见预测路线：只用过去数据预测当前观测，误报控制简单，但预测误差对检测延迟的影响未被刻画。
- 未知但平稳的变化后分布：已有 CUSUM 加滑窗估计或自适应混合预测，但不覆盖分布随时间演化的情形。

> **缺口一句话**
>
> 非平稳变化后分布下，缺少一个既能保住误报控制、又能用预测误差显式刻画检测延迟的统一框架。

> **证据：**[证据 S4] [证据 S5] 支持 WL-GLR 最大化破坏鞅结构、非预见预测以误报控制换预测误差的缺口分析。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“统计量的构造方式”而不是改阈值或加更多分支：对每个候选变点 $k$，用 $X_k,\ldots,X_{n-1}$ 构造对 $X_n$ 的一步预测密度，再取预测似然比并沿分支累加。这样每个分支的统计量在无变化测度下是非负超鞅，误报下界可以直接用可选停止定理得到，不需要对最大化似然做曲率比较。

> **改动逻辑**
>
> 把“对参数最大化”换成“对参数做预测积分或点估计”，统计量从似然比最大值变成预测似然比乘积；代价是引入预测遗憾，收益是误报控制对所有阈值 $b>0$ 成立且无需额外假设。

> **借力点、代价与适用边界**
>
> 借力点：预测似然比在无变化下是超鞅，且两种预测器（插件与贝叶斯混合）共享同一表示，可统一分析。代价：检测延迟上界多出一项累积预测遗憾，需要遗憾条件 (R) 才能达到一阶最优。边界：结论依赖 (L)、(R)、(W)、(G′) 和 (U) 等正则条件，且要求分支数 $m_b$ 足够大以覆盖信息累积时间。

> **证据：**[证据 S6] [证据 S7] 支持预测似然比统一表示与超鞅误报控制的核心思路。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法从输入序列出发，对每个候选变点维护一个分支。分支内用过去观测构造预测密度，累加预测对数似然比，再在最近 $m$ 个分支上取最大值与阈值比较。下面先给统一表示，再给两种具体预测器和停时规则。

**公式**

```text
$\widetilde{L}_{n,k}:=\prod_{i=k}^{n}\frac{\int_{\Theta}p_{1,i,k}^{\theta}(X_{i})\,\Pi_{i-1,k}(\mathrm{d}\theta)}{p_{0}(X_{i})}$
```

**白话：**白话解释：对候选变点 $k$，从 $k$ 到 $n$ 把每一步的预测似然比乘起来。分子是用 $X_k,\ldots,X_{i-1}$ 决定的概率测度 $\Pi_{i-1,k}$ 对变化后密度做平均（或取点质量），分母是变化前密度。混合程序取 $\Pi_{i-1,k}$ 为贝叶斯后验，插件程序取为 $\delta_{\widehat{\theta}_{i,k}}$。

**操作步骤**

1. **维护候选变点分支**：只保留最近 $m$ 个候选变点 $k\in\{\max(1,n-m+1),\ldots,n\}$，每个分支独立递推，避免精确 CUSUM 的无限记忆。
2. **构造一步预测密度**：插件方案：用 $X_{\max(k,n-w)},\ldots,X_{n-1}$ 做 MLE 得 $\widehat{\theta}_{n,k}$，预测密度为 $p_{1,n,k}^{\widehat{\theta}_{n,k}}$。混合方案：用后验 $\Pi_{n-1,k}$ 对 $p_{1,n,k}^{\theta}$ 积分得后验预测密度。
3. **累加预测对数似然比**：插件：$\widehat{\lambda}_{n,k}=\widehat{\lambda}_{n-1,k}+Z_{n,k}^{\widehat{\theta}_{n,k}}$，已累积项不随估计更新而改变。混合：$L_{n,k}=L_{n-1,k}\frac{\int p_{1,n,k}^{\theta}(X_n)\Pi_{n-1,k}(\mathrm{d}\theta)}{p_0(X_n)}$。
4. **取窗口最大值并停止**：插件停时 $\tau_{\rm WL-CUSUM}(b)=\inf\{n:\max_{k}\widehat{\lambda}_{n,k}\geq b\}$；混合停时 $\tau_{\rm M}(b)=\inf\{n:\max_k\log L_{n,k}\geq b\}$。阈值 $b$ 按误报约束校准。

> **贯穿例子：年龄依赖的斜坡均值**
>
> 设变化前 $X_n\sim\mathcal{N}(0,1)$，变化后均值 $\mu_\theta(j)=\theta j$，$j$ 是变化后年龄，真值 $\theta=0.02$。对候选变点 $k$，插件分支用 $X_k,\ldots,X_{n-1}$ 估计 $\widehat{\theta}_{n,k}$，再用它算 $X_n$ 的对数似然比并累加；混合分支对 $\theta$ 的网格均匀先验做后验加权。若 $k$ 是真变点，预测逐渐变准，累积对数似然比上升并越过阈值；若 $k$ 是假变点，预测似然比在无变化下是超鞅，不会系统性越界。

> **证据：**[证据 S8] [证据 S9] [证据 S10] 支持插件递推、混合递推与窗口停时规则。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验用四个高斯年龄依赖例子（Slope、Spike、Kink、Onset），比较精确 CUSUM（oracle）、WL-GLR、混合程序和插件程序。三个窗口受限程序用 401 个分支（窗口 400），阈值校准到 $\mathbb{E}_{\infty}[\tau]=10^4$，即 $\mathrm{FAR}=10^{-4}$，延迟在 $\nu=1000$ 处估计。

*Table 1：$\mathbb{E}_{\infty}[\tau]=10^4$ 时的检测延迟（括号内为相对精确 CUSUM 的比值）*

| 例子 | Exact CUSUM | WL-GLR | Mixture | Plug-in |
| --- | --- | --- | --- | --- |
| (a) Slope | 42.1 | 43.9 (1.04) | 45.9 (1.09) | 45.1 (1.07) |
| (b) Spike | 50.8 | 52.6 (1.04) | 54.4 (1.07) | 58.5 (1.15) |
| (c) Kink | 45.4 | 48.0 (1.06) | 45.6 (1.01) | 86.2 (1.90) |
| (d) Onset | 45.4 | 49.5 (1.09) | 45.7 (1.01) | 115.8 (2.55) |

读数字：WL-GLR 在四个例子中都在精确 CUSUM 的 4%–9% 以内；混合程序在 (c)(d) 中只差 1%，在 (b)(a) 中落后 7% 和 9%；插件程序在 (a)(b) 中落后 7% 和 15%，但在 (c)(d) 中延迟是精确 CUSUM 的 1.9 倍和 2.6 倍。论文解释 (c)(d) 的退化来自：一个把第二阶段放在当前年龄的参数值能同样好地拟合过去观测，且当最近观测偏大时会被选中，导致下一次观测被一个远高于 0.5 的均值打分；混合程序对参数平均，不承受这一损失。

> **读数字前先看条件**
>
> 这些延迟是在 $\mathbb{E}_{\infty}[\tau]=10^4$、窗口 401 分支、参数网格上取 sup 与估计、插件用 $w=\infty$ 和网格中心初值的条件下得到的。论文还报告：把第二阶段减半后插件比值降为 1.36 和 1.48，混合仍在 1% 内；窗口 $m=200$ 时 (a)(c)(d) 不变、(b) 增大 1%–5%；插件初值只在 (b) 有影响（比值 1.40）。

> **证据：**[证据 S11] [证据 S12] [证据 S13] 支持主结果表格、数字解读与实验条件。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **预测器类型：混合 vs 插件** ｜ 状态：已报告
  - 设置：四个高斯年龄依赖例子，相同窗口 401 分支、相同误报水平 $10^{-4}$
  - 结果：混合在 (c)(d) 中比值 1.01，插件为 1.90 和 2.55；在 (a)(b) 中插件为 1.07 和 1.15，混合为 1.09 和 1.07
  - 判断：混合预测在参数难以从过去观测确定时明显更稳；插件在信息充足时接近 oracle
- **窗口大小 $m$：401 vs 200** ｜ 状态：已报告
  - 设置：同一组实验，把分支数从 401 减到 200
  - 结果：延迟在 (a)(c)(d) 不变，在 (b) 增大 1%–5%
  - 判断：窗口对多数例子不敏感，但对信息集中在变化后最初几步的 Spike 例子有影响
- **插件初值：网格中心 vs 第一个网格点** ｜ 状态：已报告
  - 设置：插件程序初值从网格中心改为 $(0,0)$
  - 结果：只在 (b) 有影响，比值变为 1.40；其他条目变化至多 0.05
  - 判断：初值影响集中在变化后第一观测携带大量信息的例子
- **第二阶段幅度减半** ｜ 状态：已报告
  - 设置：把 (c) 的斜率改为 0.05、(d) 的高度改为 0.5
  - 结果：插件比值降为 1.36 和 1.48，混合仍在 1% 内
  - 判断：插件在 (c)(d) 的退化随第二阶段信号减弱而缓解，混合保持稳定
- **误报水平扫描** ｜ 状态：已报告
  - 设置：Fig. 1 在 $\mathbb{E}_{\infty}[\tau]$ 从 500 到 $10^4$ 上重复实验
  - 结果：排序不变；插件在 (c)(d) 的比值随误报水平增大而增长（从 1.30 和 1.66 起）
  - 判断：插件退化不是单一阈值下的偶然现象，且随阈值提高而加剧
- **理论条件 (R) 的逐项消融** ｜ 状态：未报告
  - 设置：论文未做移除 (R) 或 (H) 的数值实验
  - 结果：材料未报告
  - 判断：理论条件的作用只通过定理陈述体现，没有实验消融

分析：消融显示设计取舍集中在预测器选择上。混合程序用积分替代最大化，避免了插件在参数不可辨识时的过拟合式选择，代价是在信息充足时略慢于插件（(a)(b) 中 1.09 对 1.07）。窗口大小和初值的影响是局部的，只在信息集中在变化后最初几步的例子中显现。论文还报告阈值：混合为 6.1–7.7，插件为 6.3–7.8，低于 Lemma 1 保证的 $\log 10^4\approx 9.2$，说明理论界是保守的。

**论文自述局限**

- 材料未明确列出论文自述局限；正文与附录没有“Limitations”小节。
- 从定理条件可读出：一阶最优性依赖 (L)、(R)、(W)、(G′)、(U) 等正则条件，且要求分支数 $m_b$ 随阈值增长。
- 实验只覆盖高斯年龄依赖模型和有限网格，未报告非高斯或非年龄依赖的数值验证。

> **证据：**[证据 S14] [证据 S15] [证据 S16] 支持消融结果、阈值观察与局限判断。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 预测似然比在无变化测度下是非负超鞅，因此混合程序的误报率对所有 $b>0$ 满足 $\mathrm{FAR}\leq e^{-b}$，无需曲率假设。
- 在遗憾条件 (R) 下，窗口受限混合程序的 WADD 上界为 $g_{\theta}^{-1}(b/(1-\delta))(1+o(1))$；结合下界，两种预测程序在正则条件下是一阶渐近最优的。
- 数值上混合程序在四个例子中最多落后 oracle 9%，插件在参数难辨识的两个例子中退化到 1.9–2.6 倍。

**结论成立的条件**

- 变化后分布可依赖候选变点，年龄依赖模型是特例；观测独立。
- 遗憾条件 (R) 成立，或通过 (H) 加先验下界验证；左尾条件 (L)、分支数条件 (W)、逆增长函数正则性 (G′) 与 (U) 成立。
- 阈值 $b\to\infty$ 的渐近框架；有限样本表现依赖窗口大小、参数网格和初值。

**仍不确定或未覆盖的部分**

- 材料未报告非高斯、非年龄依赖或高维参数下的实验。
- 材料未报告 (R) 或 (H) 不成立时的数值行为，也未做理论条件的消融实验。
- 插件程序在 (c)(d) 的退化机制是论文的定性解释，材料未给出该解释的定量验证。
- 与其他同方向工作的比较需与其他篇的证据对照后再比较。

> **带走一句话**
>
> 把变点检测写成预测问题后，误报控制来自超鞅、延迟代价来自预测遗憾；混合预测用积分换稳定，插件用点估计换速度，选择取决于参数能否从过去观测中辨识。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 1 句 — “We study sequential change detection when the post-change distribution is unknown and evolves with time since the change.” 支持：背景中的问题设定：变化后分布未知且随时间演化。
- **[S2]** §2 Set-up 第 1 段 — “In general, the post-change distribution may depend on the change-point. A special case is the age-dependent model” 支持：任务设定中变化后密度依赖候选变点，年龄依赖是特例。
- **[S3]** §4 第 1 段 — “the false alarm rate, defined as” 支持：任务设定中的误报率定义与约束集。
- **[S4]** §1 Introduction 第 3 段 — “However, maximizing the likelihood over the parameter generally destroys the likelihood-ratio martingale structure under the no-change measure, complicating false alarm control.” 支持：缺口分析中 WL-GLR 最大化破坏鞅结构。
- **[S5]** §1 Introduction 第 4 段 — “This non-anticipating construction simplifies false alarm control at the cost of prediction error.” 支持：缺口分析中非预见预测以误报控制换预测误差。
- **[S6]** §3.2 A unified predictive formulation 第 1 段 — “Both procedures admit a common predictive likelihood ratio representation:” 支持：解决思路中两种预测器共享统一表示。
- **[S7]** §4.2 Remark 2 — “Since the mixture likelihood ratio used in our detection statistic is itself a nonnegative supermartingale under $\mathbb{P}_{\infty}$ for each fixed candidate change-point, no comparison with the maximized likelihood is needed.” 支持：解决思路中预测似然比的超鞅性质使误报控制无需曲率假设。
- **[S8]** §3.2 Adaptive plug-in estimator 式 (7) — “$\widehat{\lambda}_{n,k}=\widehat{\lambda}_{n-1,k}+Z_{n,k}^{\widehat{\theta}_{n,k}},\quad\widehat{\lambda}_{k-1,k}=0.$” 支持：方法步骤中插件分支的递推公式。
- **[S9]** §3.2 Mixture procedure 第 2 段 — “Thus, the mixture procedure replaces the plug-in predictive density by the posterior predictive density computed from $X_{k},\ldots,X_{n-1}$ .” 支持：方法步骤中混合程序用后验预测密度。
- **[S10]** §3.2 Window-limited CUSUM procedures 式 (8) — “$\tau_{\rm WL-CUSUM}(b):=\inf\Big\{n\geq 1:\max_{\max(1,n-m+1)\leq k\leq n}\widehat{\lambda}_{n,k}\geq b\Big\},$” 支持：方法步骤中窗口受限停时规则。
- **[S11]** §5 Experiments 表 1 — “(c) Kink | 45.4 | 48.0 (1.06) | 45.6 (1.01) | 86.2 (1.90)” 支持：主结果表格中 Kink 例子的延迟与比值。
- **[S12]** §5 Experiments 表 1 后第 1 段 — “The plug-in procedure is $7\%$ behind in (a) and $15\%$ in (b), but takes $1.9$ and $2.6$ times as long as the exact CUSUM in (c) and (d).” 支持：主结果数字解读中插件程序的退化幅度。
- **[S13]** §5 Experiments 第 1 段 — “The threshold of each procedure is set so that $\mathbb{E}_{\infty}\left[\tau\right]=10^{4}$ , that is, $\mathrm{FAR}\left(\tau\right)=10^{-4}$ , using $10^{4}$ sequences with no change (standard error $1\%$ );” 支持：主结果实验条件：误报水平与模拟规模。
- **[S14]** §5 Experiments 表 1 后第 2 段 — “With window size $m=200$ , the delays are unchanged in (a), (c) and (d), and $1$ – $5\%$ larger in (b).” 支持：消融中窗口大小的影响。
- **[S15]** §5 Experiments 表 1 后第 2 段 — “The thresholds found by simulation are $6.1$ – $7.7$ for the mixture and $6.3$ – $7.8$ for the plug-in, below the value $\log 10^{4}\approx 9.2$ that suffices by Lemma 1;” 支持：消融分析中阈值低于理论界的观察。
- **[S16]** §5 Experiments 表 1 后第 1 段 — “With a second stage half as large (slope $0.05$ in (c), height $0.5$ in (d)), the plug-in’s ratios are $1.36$ and $1.48$ , and the mixture stays within $1\%$ .” 支持：消融中第二阶段幅度减半后的结果。

**论文自述局限**

- 材料未明确列出论文自述局限；正文与附录没有“Limitations”小节，依据是全文材料中未出现该节。
- 从定理条件可读出：一阶最优性依赖 (L)、(R)、(W)、(G′)、(U) 等正则条件，且要求分支数 $m_b$ 随阈值增长。
- 实验只覆盖高斯年龄依赖模型和有限网格，未报告非高斯或非年龄依赖的数值验证。

**建议后续验证**

- 在非高斯、非年龄依赖的变化后分布上验证混合与插件程序的延迟比值是否保持论文报告的排序。
- 构造 (R) 或 (H) 不成立的参数设定，检验检测延迟上界是否如理论预期退化。
- 对插件程序在 (c)(d) 的退化机制做定量验证，例如记录被选中参数与真实参数的偏差及对应预测均值。
- 在更高维参数空间和不同先验下检验混合程序的稳定性与计算开销。

---

## 论文 C｜DSparse: Long-Context KV Retrieval for Parallel Speculative Decoding

> **本篇主线：**用四个目标注意力头从KV缓存稀疏检索长程片段，增强并行投机草稿器。

- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.CL
- 原文链接：https://arxiv.org/abs/2612.45354v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

并行投机解码（parallel speculative decoding）让草稿器在一次前向中提出多个候选 token，再由目标模型并行验证，从而加速生成。但长上下文场景下，草稿器若要对全部历史隐藏状态做注意力，计算量随前缀长度线性增长；若只保留局部窗口，又会丢掉早期出现、后来复用的段落。论文用编码代理举例：函数签名在会话早期出现，几千 token 后才被调用，目标模型验证时能看到签名，而只看最近隐藏状态的草稿器只能盲猜参数。

论文先量化了这个问题：在 Qwen3.5-9B 上，用 2,048 token 局部窗口时，AgentLongBench 有 28.3% 的输出 token 属于“八 token 片段只在窗口外有匹配”的情况，LongSWE-Bench 为 22.8%。把窗口扩大八倍到 16,384，AgentLongBench 降到 2.6%，但 LongSWE-Bench 仍有 20.3%——说明单纯加窗口不划算。

这篇论文值得读的地方在于：它不训练新的检索器，而是利用目标模型已有的 KV 缓存和少量注意力头，在草稿开始前就定位可能复用的片段，把“长程记忆”以稀疏检索的方式接回并行草稿器。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于 LLM 基础中的长上下文投机解码方向，具体是并行草稿器（parallel drafter）的上下文条件化问题。问题签名是：并行投机草稿器以目标隐藏状态为条件，在一次前向中提出多个 token。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 已处理前缀（prompt 与已提交输出）的目标模型 KV 缓存、最近 W 个位置的目标隐藏状态、已知锚点 token x_a |
| 输出 | 一个草稿块：锚点加 B−1 个并行预测 token（主实验 B=8，即 1 个锚点 + 7 个预测） |
| 成功标准 | 目标模型验证后接受更多 token：平均接受长度（MAT）更高、单请求解码吞吐更高，且不改变目标分布（投机解码的验证规则保证） |
| 约束 | 每轮每草稿层最多读取 32 条检索 KV；检索头离线选定后固定；检索只使用锚点之前的前缀 |

与同方向其他工作相比，本篇的路线是“从目标 KV 缓存稀疏检索连续片段”，而不是扩大局部窗口或维护草稿器自己的全前缀缓存。材料没有提供同组其他论文，因此具体优劣需与其他篇的证据对照后再比较。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有并行草稿器（如 DFlash 2）只以最近 W 个位置的隐藏状态为条件。窗口越大越贵，窗口越小越容易漏掉早期复用的段落。论文的动机实验显示，即使把窗口从 2,048 扩到 16,384，LongSWE-Bench 上仍有 20.3% 的 token 只有窗口外匹配，说明“加窗口”不是高效解法。

另一类思路是复用目标 KV 缓存，但关键难点在于：并行草稿器在提出第一个 token 之前，如何知道缓存里哪些条目有用？如果对全部前缀做注意力，成本又回到 O(BT)。论文发现目标模型的一小部分注意力头会优先指向“后续 token 与即将续写匹配”的位置，而且这些查询在草稿开始前就已算好。

**前作/既有路线及其局限**

- 局部窗口条件化（DFlash 2 等）：成本有界，但会排除只在窗口外出现的早期匹配段落；论文测得 2,048 窗口下 AgentLongBench 有 28.3% 的 token 只有远程匹配。
- 扩大局部窗口：成本线性增长；窗口扩大八倍后 LongSWE-Bench 仍有 20.3% 的远程匹配 token，收益递减。
- 直接复用目标 KV 缓存（如 LongSpec、H-Spec 等）：能拿到长程信息，但并行草稿器需要在提出第一个 token 前决定读哪些条目，全量注意力成本高。
- 依赖目标模型原生稀疏索引器（如 DFly2）：需要目标模型自带索引器；DSparse 不要求这一点，只用四个目标头打分。
- 精确后缀查找/检索式提议（SuffixDecoding、REST 等）：用检索到的 token 构造提议；当没有足够长的精确后缀匹配时无法提供帮助，而 DSparse 检索的是 KV 表示，可条件化神经草稿器。

> **缺口一句话**
>
> 并行草稿器需要一个在提出第一个 token 之前就能定位长程相关片段、且成本不随前缀长度线性增长的机制；局部窗口会漏掉远程复用，全量注意力又太贵。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“草稿器看哪些前缀位置”这个环节，而不是改草稿器结构或训练目标。理由是：DFlash 2 的并行草稿主干和轻量路径选择器已经能工作，瓶颈在于局部窗口看不到远程段落；而目标模型在草稿开始前已经算好了注意力查询和 KV 缓存，可以直接借用。

> **改动逻辑**
>
> 目标模型的部分注意力头会指向“后续 token 与即将续写匹配”的位置。用这些头在锚点前一个位置的查询去扫描前缀，取注意力峰值作为片段起点，再从目标 KV 缓存里取出连续片段，与局部上下文一起喂给草稿器。这样检索成本只花在少数头上，草稿器每层只多读最多 32 条 KV。

> **借力点、代价与适用边界**
>
> 借力点：复用目标模型已有的查询和 KV 缓存，不需要维护草稿器自己的全前缀缓存；四个头离线选定后固定，跨轮次和请求不变。代价：每轮仍需用四个头扫描前缀，成本 O(KTd_h)，短 prompt 上可能抵消接受长度收益（论文在短 prompt 上观察到 DSparse 解码更慢）。适用边界：依赖目标模型存在“续写检索头”这一经验现象；论文只在三个目标模型上验证，固定头与片段长度跨域迁移性仍开放。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

DSparse 在 DFlash 2 的并行草稿主干上增加稀疏 KV 检索。每轮草稿前，四个固定的目标注意力头用锚点前一个位置的查询扫描前缀，找到注意力峰值作为片段起点，从目标 KV 缓存取出连续片段；草稿器把检索到的 KV 与局部上下文、草稿块本身拼接，做联合注意力，一次前向预测 B−1 个 token。

*输入输出与关键超参数*

| 项目 | 设定 |
| --- | --- |
| 草稿块 | B=8 个槽位：槽 0 是已知锚点 x_a，槽 1–7 是掩码嵌入，并行预测 x_{a+1}…x_{a+7} |
| 局部窗口 W | Qwen3.5-9B 与 Kimi-Linear-48B-A3B 为 2,048；DeepSeek-V4.1-Flash 为 128 |
| 检索头 | K=4 个目标注意力头，离线按续写命中率选定，固定不变 |
| 检索片段 | 每个头取一个峰值起点，连续 P=8 条 KV；每草稿层每轮最多 KP=32 条 |
| 训练与推理 | 从目标生成轨迹采样锚点，监督 B−1 个掩码槽；训练和推理使用相同检索流程，只取锚点之前的前缀 |

**一轮草稿的操作步骤**

1. **定位片段起点**：目标模型已输出锚点 x_a 但尚未处理它，最新查询来自位置 a−1。对每个选定的头 h，在排除前三个 sink 位置和查询自身后，取注意力峰值位置 j_h(a)=argmax_{3≤t<a−1} s_h(a−1,t)。四个头各得一个起点 j_1…j_4。
2. **收集连续 KV 片段**：每个峰值起点向后取最多 P=8 条连续 KV，只保留 j_i+r<a 的条目，保证片段完全在已处理前缀内。所有草稿层共享同一组源位置，但每层从配对的目标准层读取对应 KV，绕过草稿器自己的局部 KV 投影。
3. **对齐旋转位置**：检索到的键保留原始 RoPE 位置会带来远超局部训练窗口的查询-键偏移。DSparse 把片段内偏移 r 的键重新旋转到位置 a+r，使它与草稿槽 s 的相对偏移为 r−s，与源距离无关。
4. **联合注意力并行预测**：草稿块提供查询，键和值沿序列维拼接为 [检索 KV; 局部 KV; 块内 KV]，用同一个 softmax 归一化。掩码排除源位置 ≥a 的历史条目，并允许块内双向注意力。每个草稿槽可关注所有有效检索条目。

**公式**

```text
j_h(a) = arg max_{3≤t<a−1} s_h(a−1, t)；\tilde{k}_{j_i+r} = R_{a+r} k_{j_i+r}；K^{(ℓ)} = [K^{(ℓ)}_{ret}; K^{(ℓ)}_{local}; K^{(ℓ)}_{block}]
```

**白话：**白话解释：第一个式子说，每个检索头在锚点前一个位置的查询，对前缀各位置打分，取最高分位置作为片段起点（跳过前三个 sink 位置和查询自身）。第二个式子说，把片段内第 r 个键的旋转位置从原始位置 j_i+r 改成 a+r，这样它与草稿槽 s 的相对偏移只取决于 r−s，不取决于源距离。第三个式子说，每层把检索 KV、局部 KV、块内 KV 拼在一起做一次联合注意力。

> **贯穿例子：编码代理调用早期函数签名**
>
> 假设会话开头第 100 个 token 附近定义了函数签名 `def solve(x, y):`，到第 5,000 个 token 时模型准备调用 `solve(`。锚点 x_a 是左括号，草稿器要预测参数。局部窗口只看最近 2,048 个 token，看不到第 100 个位置。DSparse 的四个检索头在位置 a−1 的查询中，某个头对第 100 个位置附近的注意力出现峰值，于是从目标 KV 缓存取出该位置起连续 8 条 KV。对齐 RoPE 后，片段内紧跟峰值的键（偏移 r=1）与第一个预测槽（s=1）对齐，草稿器就能参考签名里的参数名和类型来预测后续 token，而不是盲猜。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在三个目标模型上进行：Qwen3.5-9B、Kimi-Linear-48B-A3B、DeepSeek-V4.1-Flash。基线是共享草稿主干和训练目标的 DFlash 2，以及半自回归草稿器 DSpark。每个目标用约 800,000 条 Open-PerfectBlend 离线轨迹训练三个草稿器六个 epoch，草稿块 8 槽，DSparse 每个检索头取 8 条连续 KV。评测覆盖六个长上下文与代理基准：LongSpec（32K）、CodeSpan（64K）、LongSWE-Bench（128K）、SWE-bench Verified、AgentLongBench、MemoryAgentBench。

*主结果：平均接受长度 MAT（τ=0 贪心 / τ=1 采样），几何平均跨六个基准*

| 目标模型 | 草稿器 | 长上下文组 | 代理组 | 总体 |
| --- | --- | --- | --- | --- |
| Qwen3.5-9B | DFlash 2 | 4.27/3.04 | 3.70/2.96 | 3.98/3.00 |
| Qwen3.5-9B | DSparse | 4.73/3.29 | 4.43/3.27 | 4.58/3.28 |
| Kimi-Linear-48B-A3B | DFlash 2 | 3.74/2.42 | 3.03/2.54 | 3.36/2.48 |
| Kimi-Linear-48B-A3B | DSparse | 4.44/2.61 | 3.75/2.94 | 4.08/2.77 |
| DeepSeek-V4.1-Flash | DFlash 2 | 3.14/2.62 | 3.08/2.86 | 3.11/2.74 |
| DeepSeek-V4.1-Flash | DSparse | 3.57/2.84 | 3.58/3.15 | 3.57/2.99 |

论文报告：DSparse 在全部 18 个目标-基准组合上取得最高贪心 MAT；跨六个基准的几何平均 MAT 相对 DFlash 2 提升 15.1%（Qwen）、21.2%（Kimi）、14.9%（DeepSeek）。目标采样（τ=1）下提升幅度为 9.1%–11.7%。单请求解码吞吐在全部 18 个组合上高于 DFlash 2，平均解码加速相对自回归解码比 DFlash 2 高 11.5%–19.2%。在 Kimi 的 AgentLongBench 上，贪心 MAT 从 3.06 升到 4.88，解码加速从 1.08× 升到 1.59×；计入 prefill 后端到端加速从 1.10× 升到 1.25×。

增益分布不均：三个目标上贪心 MAT 相对增益最大的是 AgentLongBench（30.8%–59.3%），最小的是 MemoryAgentBench（4.2%–7.1%）。论文指出远程匹配比例在 AgentLongBench 上也更高。并发服务方面，在 1 到 32 并发请求的扫描中，DSparse 在全部 54 个目标-负载-并发组合上吞吐最高；32 并发时相对 DFlash 2 的吞吐增益从 Qwen+CodeSpan 的 2.2% 到 Kimi+AgentLongBench 的 62.6%。

> **读数字前先看条件**
>
> 主表 MAT 是每个基准内“总输出 token / 总验证轮次”的几何平均，不是逐请求平均；逐请求等权结果在附录表 9，结论方向一致但数值不同。吞吐是并发 1、相同 GPU 上的相对自回归解码加速；端到端吞吐包含 prefill，优势会收窄。DeepSeek 使用原生推理且部分请求输出不同，比较也反映生成文本差异。短 prompt 上 DSparse 反而比 DFlash 2 慢（表 11）。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持主结果：DSparse 在三个目标上贪心 MAT 与单请求解码吞吐均超过 DFlash 2，且增益在 AgentLongBench 最大。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **检索头选择：四个选定头 vs 64 头池化** ｜ 状态：已报告
  - 设置：Qwen3.5-9B，相同 100,000 训练样本六个 epoch，434 个请求，键放在草稿槽位
  - 结果：选定 4 头 MAT 4.353，池化 64 头 4.311；检索查询-键比较次数为后者的 1/16
  - 判断：按续写命中率选四个头略优于池化，且计算更省
- **键放置：槽位对齐 vs 窗口前端** ｜ 状态：已报告
  - 设置：同上；窗口前端变体还去除重复检索位置
  - 结果：槽位对齐 4.353，窗口前端 4.309
  - 判断：槽位对齐更好，但比较混合了放置与去重两个因素
- **无检索基线（DFlash 2）** ｜ 状态：已报告
  - 设置：同上，仅局部窗口
  - 结果：MAT 3.766
  - 判断：所有检索变体都优于纯局部窗口基线
- **保留原始旋转位置并过滤源** ｜ 状态：已报告
  - 设置：附录 D.1，同一 434 请求
  - 结果：MAT 4.201
  - 判断：低于槽位对齐的 4.353，说明位置对齐有贡献
- **与 DeepSeek 原生索引器对比（32 条预算）** ｜ 状态：已报告
  - 设置：DeepSeek，1,565 个 prompt，贪心解码
  - 结果：DSparse 逐请求 MAT 比原生索引器高 5.87%，解码吞吐高 6.11%
  - 判断：在相同预算下 DSparse 的源选择+键放置+过滤组合更优；比较是组合效应
- **检索片段内打乱 KV 顺序** ｜ 状态：已报告
  - 设置：Qwen，36 个请求，4,270 个固定锚点，三个随机种子
  - 结果：准确率从 62.37% 降到 61.74%；在线逐请求 MAT 变化 −0.016（95% CI [−0.069, 0.035]）
  - 判断：片段内顺序信息对准确率影响很小，但缓存条目可能仍编码原位置线索
- **用随机片段替换选定片段** ｜ 状态：已报告
  - 设置：同上，匹配可见长度与距离分箱
  - 结果：准确率降到 53.91%，接近完全屏蔽检索 KV 的 53.48%
  - 判断：增益主要来自选对了片段，而不是任意远程 KV
- **检索头数量 K 的消融（如 K=1,2,8）** ｜ 状态：材料缺失
  - 设置：材料未提供
  - 结果：材料未提供
  - 判断：现有材料不足以判断
- **片段长度 P 的消融** ｜ 状态：材料缺失
  - 设置：材料未提供
  - 结果：材料未提供
  - 判断：现有材料不足以判断
- **检索预算 32 条以外的扩展性消融** ｜ 状态：材料缺失
  - 设置：材料未提供
  - 结果：材料未提供
  - 判断：现有材料不足以判断

机制分析进一步说明检索在哪里起作用。在 Qwen3.5-9B 的 95,703 个共享预测槽上，按匹配八 token 片段的位置分组：只有远程匹配的槽占 15.3%，DFlash 2 准确率 43.30%，DSparse 78.71%，提升 35.41 个百分点；只有局部匹配的槽提升仅 1.47 个百分点。论文计算远程匹配槽贡献了净正确预测增量的约 62%。这说明检索主要补的是局部窗口看不到的信息。

与精确后缀查找的对比也支持“检索 KV 而非复制 token”的路线：在 270 个代理请求上，精确后缀查找混合方案把解码吞吐从 348.5 提到 396.3 tokens/s，DSparse 达到 430.8 tokens/s，比混合方案高 8.7%。在 84.9% 没有合格后缀匹配的槽上，DSparse 仍把准确率从 45.49% 提到 51.96%。

**论文自述局限**

- 每层最多读 32 条检索条目，但定位它们需要用四个头扫描前缀；短 prompt 上接受长度收益可能抵不过扫描成本（表 11）。
- 主实验中检索头和片段长度固定；固定选择跨领域迁移性仍开放。
- 逐预测分析集中在 Qwen3.5-9B；干预实验只覆盖 36 个请求，且打乱缓存条目仍保留原上下文信息，无法确定草稿器多大程度依赖目标已编码的顺序信息。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 目标模型的一小部分注意力头能在草稿开始前定位“后续 token 与即将续写匹配”的位置；四个选定头在 23,781 个锚点上下一 token 命中率 55.04%，优于 128 头池化的 43.85% 和 64 头池化的 51.22%。
- DSparse 在三个目标模型、六个长上下文与代理基准上，贪心 MAT 相对 DFlash 2 提升 14.9%–21.2%，单请求解码加速提升 11.5%–19.2%。
- 增益主要来自局部窗口外有匹配的预测：远程匹配槽准确率从 43.30% 升到 78.71%，贡献约 62% 的净正确预测增量。
- 检索 KV 表示在精确后缀查找失败时仍有效：84.9% 的槽没有合格后缀匹配，DSparse 在这些槽上仍提升准确率。

**结论成立的条件**

- 目标模型存在可离线选定的续写检索头；论文在 Qwen3.5-9B、Kimi-Linear-48B-A3B、DeepSeek-V4.1-Flash 上验证。
- 长上下文或代理负载，且输出中确实存在窗口外复用的段落；短 prompt 上 DSparse 解码更慢。
- 检索预算固定为每层每轮最多 32 条 KV，片段长度 P=8，草稿块 B=8。
- 吞吐结论基于并发 1、相同 GPU 的相对自回归加速；端到端包含 prefill 时优势收窄。

**仍不确定或未覆盖的部分**

- 检索头数量 K、片段长度 P、检索预算的消融在材料中未提供，无法判断这些超参数的敏感度。
- 固定检索头与片段长度跨领域迁移性未验证。
- 机制分析集中在 Qwen3.5-9B，干预实验仅 36 个请求；草稿器对目标已编码顺序信息的依赖程度无法确定。
- 与同方向其他论文的比较需与其他篇的证据对照后再比较。

> **带走一句话**
>
> DSparse 的启示是：并行草稿器的长程记忆不必靠扩大窗口，可以借用目标模型已有的检索头和 KV 缓存，在草稿前稀疏定位相关片段；但这份收益以目标模型存在可用检索头、且负载确实有远程复用为前提。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 主结果第 1 段 — “DSparse achieves the highest greedy MAT on all 18 target–benchmark pairs (Table 1).” 支持：DSparse 在全部 18 个目标-基准组合上贪心 MAT 最高。
- **[S2]** §4.2 主结果第 1 段 — “geometric mean MAT exceeds that of DFlash 2 by 15.1% on Qwen, 21.2% on Kimi, and 14.9% on DeepSeek.” 支持：跨六个基准的几何平均 MAT 相对 DFlash 2 提升 14.9%–21.2%。
- **[S3]** §4.2 主结果第 2 段 — “DSparse achieves higher decode throughput than DFlash 2 on all 18 target–benchmark pairs (Table 2).” 支持：DSparse 在全部 18 个组合上解码吞吐高于 DFlash 2。
- **[S4]** §2.1 第 2 段 — “With a 2,048-token window, 28.3% of generated tokens on AgentLongBench and 22.8% on LongSWE-Bench have only remote matches.” 支持：局部窗口会漏掉大量只在窗口外有匹配的 token。
- **[S5]** §2.2 第 4 段 — “the median hit rate among the 128 query heads in Qwen3.5-9B’s eight full-attention layers is 5.34%, while the best head reaches 48.31%” 支持：续写命中率集中在少数注意力头。
- **[S6]** §2.2 第 5 段 — “taking one peak from each selected head yields a next-token match at 55.04% of anchors” 支持：四个选定头各取一个峰值，下一 token 命中率 55.04%，优于池化策略。
- **[S7]** §3.2 第 3 段 — “In our main experiments, P = B = 8, so each draft layer retrieves at most KP = 32 entries per round.” 支持：主实验每草稿层每轮最多检索 32 条 KV。
- **[S8]** §3.3 第 1 段 — “We align each retrieved span with the draft block so that relative positions depend only on offsets within the span and block.” 支持：槽位对齐 RoPE 使相对位置只取决于片段内偏移和草稿槽偏移。
- **[S9]** §4.4 表 3 及第 1 段 — “All retrieval variants in Table 3 outperform the window-only baseline, increasing MAT from 3.766 to between 4.309 and 4.353.” 支持：所有检索变体都优于纯局部窗口基线。
- **[S10]** §4.4 第 2 段 — “selecting four heads by continuation hit rate yields slightly higher MAT than pooling attention across 64 heads (4.353 vs. 4.311) while requiring only one-sixteenth as many query–key comparisons for retrieval.” 支持：四个选定头略优于 64 头池化，且查询-键比较次数为 1/16。
- **[S11]** §5.1 表 4 及第 1 段 — “With only remote matches, DSparse raises accuracy from 43.30% to 78.71%.” 支持：远程匹配槽上准确率大幅提升。
- **[S12]** §5.1 第 1 段 — “These slots account for just 15.3% of predictions but approximately 62% of the net gain in correct predictions.” 支持：远程匹配槽贡献约 62% 的净正确预测增量。
- **[S13]** §5.2 第 2 段 — “DSparse reaches 430.8 tokens/s, exceeding the hybrid by 8.7% and the best hybrid across nine thresholds by 8.3%” 支持：DSparse 吞吐超过精确后缀查找混合方案。
- **[S14]** §5.2 第 3 段 — “At shared anchors, 84.9% of prediction slots lack a qualifying suffix match.” 支持：大多数预测槽没有合格后缀匹配，DSparse 仍能提升准确率。
- **[S15]** §5.3 第 3 段 — “Accuracy falls to 53.91%, close to the 53.48% obtained by masking retrieved KV entirely.” 支持：随机替换片段后准确率接近完全屏蔽检索 KV，说明增益来自选对片段。
- **[S16]** §4.3 第 1 段 — “DSparse achieves the highest throughput across all 54 combinations of target, workload, and concurrency” 支持：并发扫描中 DSparse 在全部 54 个组合上吞吐最高。
- **[S17]** 附录 F 局限第 1 段 — “On short prompts, the improvement in acceptance can be too small to offset this cost (Table 11).” 支持：短 prompt 上检索扫描成本可能抵消接受长度收益。
- **[S18]** 附录 F 局限第 1 段 — “We fix the heads and span length within each main experiment. How well a fixed choice transfers across domains remains open.” 支持：固定检索头与片段长度的跨域迁移性未验证。
- **[S19]** 附录 F 局限第 2 段 — “Our analysis of individual predictions focuses on Qwen3.5-9B. The interventions cover 36 requests” 支持：机制分析集中在 Qwen，干预实验仅覆盖 36 个请求。
- **[S20]** 附录 D.2 表 13 及第 1 段 — “DSparse improves per-request MAT by 5.87% and decode throughput by 6.11% over the native indexer (Table 13).” 支持：相同 32 条预算下 DSparse 优于 DeepSeek 原生索引器。

**论文自述局限**

- 每层最多读 32 条检索条目，但定位它们需要用四个头扫描前缀；短 prompt 上接受长度收益可能抵不过扫描成本（表 11）。
- 主实验中检索头和片段长度固定；固定选择跨领域迁移性仍开放。
- 逐预测分析集中在 Qwen3.5-9B；干预实验只覆盖 36 个请求，且打乱缓存条目仍保留原上下文信息，无法确定草稿器多大程度依赖目标已编码的顺序信息。

**建议后续验证**

- 在更多目标模型和不同领域（非代码、非代理）上验证固定检索头的迁移性，并测试按领域重新选头或在线选头的收益。
- 补充检索头数量 K、片段长度 P、检索预算（32 条以外）的消融，确认超参数敏感度与成本-收益拐点。
- 在短 prompt 与长 prompt 混合负载上测量端到端吞吐，验证扫描成本与接受长度收益的平衡条件。
- 扩大干预实验的请求规模，并设计能剥离目标已编码位置信息的干预，以更干净地衡量草稿器对检索 KV 顺序的依赖。
- 与同方向其他长上下文草稿方法在统一硬件、统一验证宽度和统一评测集下对照后再比较。

---

## 论文 D｜SWWC-BNF: A Computable Six-Writings Formalism for Chinese Word-Level Morphology, from In-Context Learning to Fine-Tuned Internalization in LLMs

> **本篇主线：**用SWWC-BNF把汉语词内结构写成可计算树，LoRA让小模型学会记法却只部分学会选算子。

- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.CL
- 原文链接：https://arxiv.org/abs/2612.45349v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

汉语词由有意义的字组成，字与字之间的关系往往在字面上就能看出来：火车是“火”这一类别的“车”，计算则是两个近义字并列。论文指出，心理语言学研究表明读者识别复合词时会分解并利用字义。相比之下，LLM 的 subword tokenizer 常把高频双字词存成单个 token，字与字之间是修饰—中心、近义并列还是动宾关系，最多只隐含在共现学到的 embedding 里。

论文用一对词把问题摆出来：计算（to calculate）和算计（to scheme）共用同样的两个字，顺序相反，结构不同，但“没有任何基于两个 token 的共现统计能把这种差异显式化”。作者认为，汉语词法因此特别适合被显式、基于规则地形式化；而 LLM 目前并没有表示这种结构。

这篇论文值得读的地方在于它不只提出一套记法，还追问一个更实际的问题：一套形式语法能否从 prompt 搬进小开源模型的权重里，使模型不必每次调用都附带完整规范。它同时报告了正面结果（记法和实现规则几乎学会）和负面结果（语义选算子只学会一部分，专用 token、语素理由和更长训练都没有超出种子波动），这对判断“形式化能否被模型内化”很有参考价值。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 LLM 基础（cs.CL）方向，具体落在“汉语词级形态的形式化表示与 LLM 内化”这条线上。它延续作者此前的工作：SWPC-BNF 编码汉字内部构成，SWWC-BNF 把同一套六书原则和 BNF 递归产生式搬到词级，把每个复合词写成一棵以字为叶、以算子为内部节点的树。

论文要完成的任务可以拆成两层。第一层是表示层：给定一个汉语词，输出一个 SWWC-BNF 表达式，例如 朋友 = CO-SYN/<朋,友>，表达式必须良构且经实现函数生成原词。第二层是内化层：让一个小开源模型（Gemma 4 E4B）通过 LoRA 微调，在不再附带语法规范的情况下，对未见过的词完成分析、验证、解码、模板填充、上下文推断等任务。

*任务设定：输入、输出与成功标准*

| 维度 | 内容 |
| --- | --- |
| 输入 | 汉语词、表达式、模板、句子填空等；问题用纯文本写表达式 |
| 输出 | SWWC-BNF 表达式（用 44 个专用 token 书写）、判定、解释、生成词等 |
| 成功标准 | 主指标 item accuracy：一个 item 的每个表达式和字段都完全正确；辅以顶层算子族、方向、括号 F1、陷阱检测、良构性 |
| 评价对象 | 三个测试集：Gold（264 题/692 item，人工验证）、Cases（274 题/622 item，AI 参考）、V03（13 题/42 item，原始测试） |

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。其一，主流 tokenizer 把高频汉语词压成单个 token，词内结构不显式；已有工作如 sub-character tokenization、glyph/pinyin embedding 试图在词以下暴露结构，但论文选择不改 tokenizer，而是把结构作为显式记法提供。其二，计算语言学界对词内结构的工作多用于分词和句法分析，最接近的是 Gong 等人把三万多词标注成带 11 种关系标签的依存树并训练 parser；论文的设定不同：目标是带方向、语用层和词汇化标记的生成式语法，分析器是写文本树的通用 LLM，评价还覆盖生成、验证和推断。其三，LLM 对汉语语素和字构成的知识只有部分，且受 tokenizer 影响；Zhang 等人发现 LLM 解析时不能充分利用树库语法规则，这与本文“难在选关系而非写记法”的发现一致。

**既有路线及其局限**

- subword/byte 级 tokenizer：高频词成单 token，词内关系至多隐含在 embedding 中，无法显式区分计算与算计。
- sub-character tokenization、glyph/pinyin embedding：在词以下暴露结构，但论文路线是不改 tokenizer、以显式记法补充结构。
- 依存树标注 + parser（Gong 等）：面向分词/句法，标签体系是依存关系，不含方向、语用层、词汇化标记，也不覆盖生成与验证。
- grammar prompting：把专门语法放进 prompt，对应本文的 rules-only 基线；论文实测小开源模型仅靠规则在 prompt 中只到 2.4–6.9%。
- 新符号通常靠扩词表加行实现；论文改用 Gemma 4 的 44 个保留未用 token，避免扩表。

> **缺口一句话**
>
> 汉语词内结构在 LLM 中不显式，而现有词内结构工作要么面向依存树、要么不改 tokenizer 只做提示；缺的是一套可计算、可验证的词级形式语法，以及“小开源模型能否把它从 prompt 内化进权重”的受控证据。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“表示”这个环节，而不是改 tokenizer 或换更大模型。理由是：词内关系是语义决策，tokenizer 把词压成单 token 后，模型必须从分布证据反推字，这正是它出错的地方；与其在 tokenizer 层动刀，不如把结构写成显式、可机械检查的树，让模型直接输出这棵树。

第二个取舍是把“内化”拆成可分别检验的两件事：记法（算子、元数、方向、嵌套、实现规则）和语义选择（对未见词选哪个算子）。论文用同一套数据、同一模型、三种条件（纯文本记法、专用 token 直接格式、专用 token 加语素理由）做受控比较，并用三个种子和配对 bootstrap 区分真实差异与种子波动。

> **改动逻辑**
>
> 把结构显式化后，良构性和实现函数 ρ 都是机械可查的，于是“写对记法”和“选对算子”可以被分开度量。论文的结果正是靠这个分离才看清：微调几乎解决了前者，只部分解决后者。

> **借力点、代价与适用边界**
>
> 借力点：BNF 递归产生式 + 六书原则，使有限算子生成无限词；复用 Gemma 4 的 44 个保留 token，不扩词表、不改普通文本分词，单次训练 1.5–1.9 小时。代价：专用 token 并不缩短记法（7.3 vs 7.4 token），还带来罕见的 Bengali 词替换失败；语素理由依赖 AI 标注的字义表，可能把模型带偏。适用边界：结论限于一个模型（Gemma 4 E4B）、一种配方（LoRA rank 16）、三个测试集，且 Gold 以双字词为主（95%），长词和形式化模式主要在 Cases 上。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分三块：形式语法（SWWC-BNF v2.2）、训练数据构建、LoRA 微调与两种答案格式。语法给出 29 个算子、四层结构；数据从 2,997 词人工验证金库出发，补充 AI 生成的 578 词和 131 对倒序词，再机械派生 377 个形式；微调用 Gemma 4 E4B + LoRA，把 44 个保留 token 改名为 SWWC 符号。

*输入输出与关键配置*

| 项目 | 设置 |
| --- | --- |
| 模型 | google/gemma-4-E4B-it，4.5B 有效参数 |
| 微调 | LoRA rank 16，α=32，dropout 0.05；35.5M 可训练参数（0.44%） |
| 训练 | 3 epoch（1,503 步），AdamW，lr 2×10^-4，cosine，5% warm-up，batch 16，bf16，单张 A100 80GB，1.5–1.9 小时 |
| 数据 | 8,016 训练 / 276 验证；按词切分，10% 金库词、12% 补充词进测试；V03 涉及的 59 词排除 |
| 专用 token | 44 个：33 算子、2 方向、5 分隔符、4 保留；复用 &lt;unused0&gt;–&lt;unused6226&gt; 中的 44 个 |
| 答案格式 | Direct：先写表达式；Morphemes：先逐算子写语素类别与义项，再写表达式 |

**从输入到输出的操作步骤**

1. **1. 读入问题**：问题用纯文本给出词、表达式、模板或句子填空；表达式中的算子以 SWWC token 形式出现在答案里，字仍是普通文本。
2. **2. 选择答案格式**：Direct 格式直接输出表达式；Morphemes 格式先由内向外逐算子写出各部分的字、类别与义项及关系，最后给出表达式。
3. **3. 生成表达式**：模型贪心解码，最多 1,200 个新 token（Morphemes 为 1,500），以 end-of-turn token 结束。
4. **4. 机械检查**：用语法检查表达式是否良构（算子已知、元数正确、方向允许），再用实现函数 ρ 检查是否生成目标词；评分器与数据泄漏检查共用这套检查。
5. **5. 逐 item 评分**：每个 item 的表达式和字段完全正确才计分；另报顶层算子族、方向、括号 F1、陷阱检测和良构性。

**公式**

```text
ρ(op/) = ρ(A) ρ(B),  ρ(op‡) = ρ(B) ρ(A)
```

**白话：**白话解释：op 是连接类算子（CO、MH、SP、VO、RC、DC、PRE、SUF 及其子类），A、B 是子树。斜杠 / 表示按角色顺序写出（修饰语在前、中心语在后），双剑号 ‡ 只把书写顺序反过来。例如 CO/<山,河> 实现为 山河，CO‡<山,河> 实现为 河山；动心 = SP‡<心,动>。

**公式**

```text
ρ(RED/) = ρ(A)ρ(A),  ρ(TRY/) = ρ(A)ρ(P)ρ(A),  ρ(DISJ/) = ρ(A)ρ(N)ρ(A)
```

**白话：**白话解释：重叠算子把子树重复两次（爸爸 = RED-KIN/<爸>）；尝试算子把语素 P（如“一”）插在中间（看一看）；正反问算子把否定词 N（不、没）插在中间（是不是）。PRA 包装层和 LEX 标记不改变实现结果：ρ(PRA/) = ρ(LEX[T]) = ρ(T)。

> **贯穿例子：工程师与老哥们儿**
>
> 金库中 工程师 = SUF/<工程,师>，只标一层；因为 工程 = MH-CLS/<工,程>，展开后成为 SUF/<MH-CLS/<工,程>,师>。更深的例子是 老哥们儿 = SUF/<PRE/<老,SUF/<哥,们>>,儿>，三层嵌套，V03 的 Case 7 考它。微调后，Morphemes 格式的两个种子（3 epoch 和 6 epoch）写出了这个表达式，而其他格式没有；两个 Direct 运行写成 SUF/<PRE/<老,哥>,们,儿>，元数错误。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在三个测试集上比较六种条件：三种不训练（B0 只给问题、Rules only 给完整规范、B1 加两个示例）和三种微调（B2 纯文本记法、Direct 专用 token、Morphemes 专用 token 加语素理由）。不训练条件各跑一次，微调条件三个种子；主指标是 item accuracy，差异用配对 bootstrap（2,000 次重采样）和精确符号检验。

*三个测试集上的 item accuracy（%，括号内为 item 数）*

| 条件 | V03 (42) | Cases (622) | Gold (692) |
| --- | --- | --- | --- |
| B0 只给问题 | 0.0 | 0.0 | 0.0 |
| Rules only | 2.4 | 4.8 | 6.9 |
| B1 规则+2 示例 | 38.1 | 35.4 | 35.7 |
| B2 纯文本记法 | 55.6 ± 1.4 | 84.1 ± 0.3 | 67.1 ± 0.2 |
| Direct 专用 token | 56.3 ± 2.7 | 86.1 ± 1.1 | 66.7 ± 1.9 |
| Morphemes 语素理由 | 61.1 ± 3.6 | 85.0 ± 0.5 | 64.3 ± 1.4 |
| Direct 6 epoch（1 种子） | 54.8 | 85.4 | 66.9 |
| Morphemes 6 epoch | 60.3 ± 1.4 | 85.0 ± 1.5 | 65.5 ± 1.8 |

读数字：在人工验证的 Gold 上，微调把准确率从 B1 的 35.7% 提到 64.3–67.1%；Direct 比 B1 高 31.0 pp（95% 区间 [26.3,35.6]），在 264 题中 160 题更好、21 题更差（p<0.001）。B1 比 Rules only 高 28.8 pp（[23.9,33.5]）。在 Cases 上 Direct 比 B1 高 50.8 pp（[46.1,55.8]）。但 Gold 的分析任务只有 53–55% 正确，而 Cases 的分析任务达 75–81%：差别在于 Gold 95% 是双字词、算子选择是语义决策，Cases 多为形式化长词。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“微调后 Gold 达 64–67%”；S2 支持“Direct 比 B1 高 31.0 pp 且显著”；S3 支持“Gold 分析任务仅 53–55%，Cases 达 75–81%”。

> **读数字前先看条件**
>
> Gold 是人工验证参考，Cases 的参考来自 AI 生成的补充词表，V03 只有 42 个 item（每个 2.4 pp），差异很少显著。微调条件报三个种子的均值±标准差，6 epoch Direct 只有一个种子。B0/Rules/B1 各只跑一次。所有结果指最后一个 checkpoint。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **专用 token vs 纯文本记法（B2 − Direct）** ｜ 状态：已报告
  - 设置：同一微调数据与配方，答案分别用 44 个专用 token 或纯文本写算子
  - 结果：V03 −0.8 pp [−5.8,+5.1]，Gold +0.4 pp [−2.2,+3.0]，Cases −2.0 pp [−3.8,−0.1]（p=0.009）
  - 判断：专用 token 基本无影响；仅在 AI 参考的 Cases 上 Direct 领先 2.0 pp；token 不缩短记法（7.3 vs 7.4），且 5,510 个 token 答案中有 11 个出现 Bengali 词替换
- **语素理由（Morphemes − Direct）** ｜ 状态：已报告
  - 设置：答案先逐算子写语素类别与义项，再写表达式；问题、切分、期望表达式相同
  - 结果：V03 +4.8 pp [−3.1,+11.8]，Cases −1.1 pp [−3.4,+1.2]，Gold −2.4 pp [−5.8,+1.0]（p=0.067）
  - 判断：不提高准确率，只改变错误分布；理由依赖 AI 标注字义，未见词上模型自写义项可能出错并带偏算子；复制错误更多
- **更长训练（6 epoch vs 3 epoch，Morphemes）** ｜ 状态：已报告
  - 设置：同一配方训练 6 epoch，三个种子
  - 结果：Gold +1.2 pp [−1.8,+4.0]，Cases 0.0 pp [−2.2,+2.2]，V03 −0.8 pp [−10.5,+11.5]；验证准确率第 2 epoch 后停在 75–79%，验证损失 1.5–1.9 epoch 后上升
  - 判断：更长训练无收益，训练时间翻倍；单种子会误报 +2.5 pp
- **checkpoint 选择（最后 vs 验证最佳）** ｜ 状态：已报告
  - 设置：13 个运行中比较最后 checkpoint 与验证集最佳 checkpoint
  - 结果：最佳即最后仅 2/13；Gold 上 last − selected 为 −0.2 到 +2.2 pp，最后 checkpoint 在 13/15 比较中不差
  - 判断：按 164 item 验证集选最佳有向上偏差，论文固定报告最后 checkpoint
- **复制验证器（copy verifier）** ｜ 状态：已报告
  - 设置：检查答案中请求的词，首个错字处截断、插入正确字、让模型继续；只约束字与顺序，不约束算子
  - 结果：恢复 99–100% 单字扰动；三测试集合并最多 +0.8 pp（6 epoch Morphemes），B2 少于 0.1 pp；Gold 上 Morphemes +1.0 pp [+0.3,+1.9]，6 epoch +1.3 pp [+0.6,+2.1]
  - 判断：收益小，因为字恢复后模型仍常选错算子
- **多数投票（三种子）** ｜ 状态：已报告
  - 设置：三个 3 epoch 种子逐 item 投票，无多数取第一种子的答案；推理成本三倍
  - 结果：B2 +0.4 到 +3.2 pp；仅 Cases 上 Direct 和 Morphemes 显著
  - 判断：作为单独系统报告，不并入主结果
- **语法约束解码（grammar-constrained decoding）** ｜ 状态：未报告
  - 设置：论文提出用 XGrammar 实现，保证表达式良构且生成目标词
  - 结果：材料未报告实测结果；作者预期能消除复制错误但不能消除算子族错误
  - 判断：属于下一步工作，不是已报告的消融
- **人工标注者一致性（inter-annotator agreement）** ｜ 状态：未报告
  - 设置：计划让两位人工标注者独立分析 100 个 Gold 词
  - 结果：材料未报告结果；论文称已准备
  - 判断：任务上限未知，属于下一步
- **更大模型或不同模型规模** ｜ 状态：未报告
  - 设置：论文只微调 Gemma 4 E4B 一个模型
  - 结果：材料未报告其他规模
  - 判断：规模效应未检验
- **SWPC-BNF 字符级组件消融** ｜ 状态：不适用
  - 设置：本文只做词级 SWWC-BNF；字符级 SWPC-BNF 是独立工作
  - 结果：不适用
  - 判断：该组件在本文设定下不存在

分析结论：微调几乎完全学会记法和实现规则——良构表达式 98–100%，解码从 71.0% 升到 98.3%，不生成目标词的表达式从 8% 降到 1–2%，错误算子族从 48% 降到 25–27%。但语义选算子只学会一部分：Gold 分析任务 53–55%，错误中 56–62% 是算子族错误，最常见的是 CO→MH、SUF→MH、VO→CO，与未训练的 B1 相同。子类错误中 MH 与 MH-ADV、MH 与 MH-CLS、CO 与 CO-SYN 最常混淆，后两者正是人工标注和独立审查也发现的问题。论文据此认为部分剩余错误可能来自标注而非模型。

**论文自述局限**

- in-context 评估是每个平台一次定性会话，不是可靠性测量。
- 补充词表、倒序词对和语素义项由 AI 助手生成，只做机械检查；它们也是 Cases 的参考，因此以人工验证的 Gold 为主指标。
- V03 参考是本项目的提议，部分 item 有争议（动心方向、星航师和小木师），42 个 item 的差异很少显著。
- 33 个验证 item 的参考只给一种修正，可能把正确答案判错；去掉后比较不变。
- 只微调一个模型、一种配方；6 epoch Direct 只有一个种子。
- 尚不知道人工标注者在算子上的共识程度，任务上限未知。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- SWWC-BNF v2.2 用 29 个算子、四层结构把汉语复合词写成可解析、可验证、可比较、可生成的树，方向标记 / 与 ‡ 在词级和字级共用。
- 在 Gemma 4 E4B 上，LoRA 微调 8,016 个三语示例、不到两个 GPU 小时，使 Gold 上 item accuracy 从 B1 的 35.7% 升到 64.3–67.1%。
- 微调几乎完全学会记法和实现规则（解码 98.3%，良构 98–100%），但 Gold 分析任务只有 53–55%，错误以算子族混淆为主。
- 专用 token、语素理由和更长训练都没有超出种子波动的收益；复制验证器最多加 0.8 pp。

**结论成立的条件**

- 模型是 Gemma 4 E4B（4.5B 有效参数），配方是 LoRA rank 16、3 epoch、单张 A100。
- 主指标 Gold 以双字词为主（95%），72% 是 CO 或 MH；长词和形式化模式的结果主要在 AI 参考的 Cases 上。
- 结果指最后一个 checkpoint；微调条件为三个种子均值，6 epoch Direct 单种子。
- V03 只有 42 个 item，差异很少显著；Cases 参考未经人工验证。

**仍不确定或未覆盖的部分**

- 语法约束解码（XGrammar）只有计划，没有实测结果。
- 人工标注者一致性研究已准备但未报告，任务上限未知。
- 更大模型、其他配方、其他语言或字符级 SWPC-BNF 的整合未检验。
- 可分离词（离合词）和 RED-DEG 子类仍是开放问题；V03 的 Case 2 陷阱对没有任何微调运行做对。

> **带走一句话**
>
> 显式形式语法能让小模型在低成本微调后学会“怎么写”，但“选哪个关系”仍是语义难题，且与人工标注的难点重合；要判断这套路线在更大范围是否成立，需与其他篇的证据对照后再比较。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 6 句 — “On held-out human-verified words, item accuracy rises from 6.9% with the rules in the prompt and 35.7% with two worked examples to 64-67% after fine-tuning.” 支持：微调后 Gold 上 item accuracy 达 64–67%，高于 prompt 规则和两个示例。
- **[S2]** §7.1 表 7.1 后第 2 段 — “The direct format beats B1 by 31.0 pp ( $[26.3,35.6]$ ): it is better on 160 of the 264 questions and worse on 21” 支持：Direct 比 B1 高 31.0 pp，95% 区间 [26.3,35.6]，160/264 题更好。
- **[S3]** §7.1 “What fine-tuning teaches” 段 — “On Gold, 95% of the words have two characters and the operator is a semantic decision, and analysis drops to 53–55%.” 支持：Gold 分析任务仅 53–55%，因双字词算子选择是语义决策。
- **[S4]** §7.1 “What fine-tuning teaches” 段 — “On Cases, most long words follow formal patterns of affixation, reduplication and pragmatic marking, and analysis reaches 75–81%.” 支持：Cases 分析任务达 75–81%，因长词多为形式化模式。
- **[S5]** §7.2 “Dedicated tokens” 段 — “Its difference from the direct format (B2 $-$ direct) is $-0.8$ pp on V03 and $+0.4$ pp on Gold, with intervals around zero (Table 7.1).” 支持：专用 token 与纯文本记法差异在零附近。
- **[S6]** §7.2 “Morpheme rationales” 段 — “the differences from the direct format are $+4.8$ pp on V03, $-1.1$ pp on Cases and $-2.4$ pp on Gold ( $[-5.8,+1.0]$ )” 支持：语素理由不提高准确率。
- **[S7]** §7.3 第 1 段 — “Validation accuracy levels off after epoch 2 at 75–79% and stays there through six epochs (Fig. 3).” 支持：更长训练无收益，验证准确率第 2 epoch 后饱和。
- **[S8]** §8 “Error types” 段 — “The wrong operator family is by far the largest error class, with 56–62% of the errors in every condition.” 支持：错误以算子族混淆为主。
- **[S9]** §8 “Copy errors and a verifier” 段 — “pooled over the three test sets, it adds at most 0.8 pp of item accuracy, for the six-epoch morpheme runs, and less than 0.1 pp for B2.” 支持：复制验证器收益很小。
- **[S10]** §5.3 第 2 段 — “With Gemma’s tokenizer, a gold-bank expression takes 7.3 tokens on average with SWWC tokens and 7.4 as plain text.” 支持：专用 token 不缩短记法。
- **[S11]** §5.4 第 1 段 — “Together with the 44 token rows, this gives 35.5 million trainable parameters, 0.44% of the model.” 支持：LoRA 可训练参数 35.5M，占模型 0.44%。
- **[S12]** §7.1 表 7.1 后第 1 段 — “with the full specification in the prompt (rules only) it reaches 2.4–6.9%.” 支持：仅靠 prompt 规则，小模型只到 2.4–6.9%。
- **[S13]** §7.1 表 7.1 后第 1 段 — “Two worked examples make a large difference: B1 reaches 35–38% on all three sets, 28.8 pp above rules only on Gold ( $[23.9,33.5]$ ; Table 7.1).” 支持：两个示例使 B1 达 35–38%，Gold 上比 rules only 高 28.8 pp。
- **[S14]** §7.1 “What fine-tuning teaches” 段 — “On Gold, decoding rises from 71.0% to 98.3%, expressions that do not generate the requested word fall from 8% to 1–2%, and expressions with the wrong operator family fall from 48% to 25–27% (Table 8).” 支持：微调几乎学会实现规则，算子族错误减半。
- **[S15]** §7.4 第 1 段 — “Two of its three seeds, with three epochs as with six, write 老哥们儿 $=$ SUF/<PRE/<老,SUF/<哥,们>>,儿>, as all six commercial platforms did (Section 4.2), and no run of another format does.” 支持：Morphemes 格式在深层嵌套上优于其他格式。
- **[S16]** §7.4 第 1 段 — “No fine-tuned run gets any of its three trap pairs right.” 支持：微调模型在陷阱词对上全部失败。
- **[S17]** §4.1 第 1 段 — “After the revision, the agreement between two LLM annotators (Qwen and Yuanbao) rose from 74.6% to 96.1%.” 支持：v2.2 修订后两个 LLM 标注者一致性从 74.6% 升到 96.1%。
- **[S18]** §4.1 第 1 段 — “The last round (words 2,501–3,000) fell to 82.6%.” 支持：最后一轮标注接受率降到 82.6%，作者归因于 v2.2 覆盖上限。
- **[S19]** §5.1 “Gold bank” 段 — “Of these words, 2,997 pass our grammar checks.” 支持：3,000 词中 2,997 通过语法检查，构成金库。
- **[S20]** §5.2 第 2 段 — “The final split has 8,016 training and 276 validation examples.” 支持：最终切分为 8,016 训练和 276 验证示例。
- **[S21]** §5.4 第 1 段 — “A run takes 1.5 to 1.9 hours, including validation, and peaks at 49–57 GB of GPU memory.” 支持：单次训练 1.5–1.9 小时，显存峰值 49–57 GB。
- **[S22]** §7.2 “Dedicated tokens” 段 — “In 11 of the 5,510 answers written with tokens, and in none of the 1,653 without, the model wrote a Bengali word where an operator should be” 支持：专用 token 与罕见的 Bengali 词替换失败相关。
- **[S23]** §7.3 第 1 段 — “The selected checkpoint was the last one in only 2 of the 13 runs, and it was not better on the test sets.” 支持：按验证集选最佳 checkpoint 有偏，最后 checkpoint 不差。
- **[S24]** §3.2 公式 (2) — “$\rho(\texttt{op/})=\rho(A)\,\rho(B),\qquad\rho(\texttt{op}\ddagger\texttt{})=\rho(B)\,\rho(A).$” 支持：实现函数 ρ 对方向标记的定义。
- **[S25]** §3.1 表 3.1 前段 — “Version 2.2 answers them with 29 operators in four layers (Table 3.1).” 支持：v2.2 有 29 个算子、四层结构。
- **[S26]** §6.1 第 1 段 — “Gold has 264 questions (692 scored items) on gold-bank words held out from training” 支持：Gold 测试集 264 题、692 个计分 item。
- **[S27]** §6.1 第 1 段 — “V03 is the original test itself: 13 questions (42 items) copied verbatim” 支持：V03 为 13 题、42 个 item。
- **[S28]** §9 “Limitations” 段 — “We fine-tuned one model of one size with one recipe, and the six-epoch direct run has a single seed.” 支持：论文自述只微调一个模型、一种配方，6 epoch Direct 单种子。
- **[S29]** §9 “Limitations” 段 — “Finally, we do not yet know how far human annotators agree on the operator of a word, so the ceiling of the task is unknown.” 支持：人工标注者一致性未知，任务上限未知。
- **[S30]** §10 第 4 段 — “We have implemented it with XGrammar; we expect it to remove copy errors but not wrong operator families” 支持：语法约束解码已实现但未报告实测结果，预期只消除复制错误。

**论文自述局限**

- in-context 评估是每个平台一次定性会话，不是可靠性测量。
- 补充词表、倒序词对和语素义项由 AI 助手生成，只做机械检查；它们也是 Cases 的参考，因此以人工验证的 Gold 为主指标。
- V03 参考是本项目的提议，部分 item 有争议（动心方向、星航师和小木师），42 个 item 的差异很少显著。
- 33 个验证 item 的参考只给一种修正，可能把正确答案判错；去掉后比较不变。
- 只微调一个模型、一种配方；6 epoch Direct 只有一个种子。
- 尚不知道人工标注者在算子上的共识程度，任务上限未知。

**建议后续验证**

- 用 XGrammar 实现语法约束解码并实测，检验它是否只消除复制错误而不改变算子族错误。
- 让两位人工标注者独立分析 100 个 Gold 词，估计标注一致性上限。
- 在更大模型或其他模型规模上重复同一配方，检验规模效应。
- 用人工验证的词典义项替换 AI 标注的语素义项表，重跑 Morphemes 条件。
- 为 6 epoch Direct 补足三个种子，确认更长训练无收益的结论。
- 对 V03 中有争议的 item 做专家复核，并扩大 V03 的 item 数以获得统计功效。

---

## 论文 E｜RoPE-Filter: Identifying Long-Range Dependencies for Long-Context Data Selection

> **本篇主线：**用RoPE低频带衰减测长程依赖，为长上下文预训练选数据

- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.CL
- 原文链接：https://arxiv.org/abs/2612.45342v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

长上下文建模是大模型的核心能力之一，而扩展上下文窗口的常见做法是在长序列上做继续预训练。但论文指出一个现实问题：很多长文档并不包含跨远距离位置的有意义依赖，单纯把训练序列拉长并不能可靠地提升长上下文能力。真正需要的是那些“必须用到远处信息才能准确预测”的文档，它们才能提供更强的长上下文训练信号。

这篇论文值得读的地方在于，它没有停留在“给文档打个长程依赖分”的表层做法，而是先追问一个更基础的问题：模型内部哪些组件在功能上参与了远距离信息的选择？作者把 RoPE 的频率带作为观察窗口，提出一个距离分辨的度量 FSG，发现长距离下低频带主导注意力选择，并且这个活跃低频区的边界可以由 RoPE 配置和距离尺度近似预测。然后把这个机制直接变成数据筛选工具 RoPE-Filter。

从串讲角度看，这篇工作属于“长上下文数据选择”这条线，但它选择的切入点是位置编码的频率机制，而不是文档级或模型级的可观测信号。它依赖的假设是：低频 RoPE 带在长距离上承担了主要的信息选择功能，因此只削弱长距离交互中的低频贡献，就能有针对性地破坏模型对远处信息的利用，而相对困惑度上升幅度可以反映文档的长程依赖强度。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于 LLM 基础方向下的长上下文预训练数据选择。具体任务设定是：给定一个长文档候选池（论文用 SlimPajama-627B 的 ArXiv、Book、CommonCrawl 三个域，各构造 10B token 的长文档池），用一个打分模型给每篇文档打分，然后按分数保留 top 1.6B token 的长文档，与固定的 0.4B 短文档按 8:2 混合成 2B token 的训练集，再用 Llama-3-8B-Base 做继续预训练，最后在长上下文基准上评估。

*任务输入、输出与成功标准*

| 环节 | 内容 |
| --- | --- |
| 输入 | 长文档候选池（每域 10B token），打分模型（主实验为 Qwen3-8B-Base 经 YaRN 扩展到 64K） |
| 输出 | 每篇文档的分数 S(X)，按分数选 top 1.6B token 长文档 |
| 成功标准 | 用选中数据继续预训练后，在 HELMET、LongBench v2、RULER、MRCR-v2、AA-LCR、LongProc 六个长上下文基准上的 Overall 分数高于现有开源选择方法，且短上下文能力不明显退化 |

论文强调 RoPE-Filter 是 training-free 的：不需要训练额外的打分器，也不需要针对每个模型做探测，只需要知道打分模型的 RoPE 配置和距离尺度，就能算出要衰减的低频带。这一点决定了它的适用边界：它依赖打分模型使用 RoPE，并且依赖低频带在长距离上主导这一观察在目标模型上成立。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有长上下文数据选择方法大致分几类，但论文认为它们都没有直接揭示模型内部哪些机制在利用远距离信息。用 LLM 做打分是常见做法，但估计的是文档级或模型级的可观测信号；基于注意力的方法依赖注意力分数的绝对大小，重复的局部模式也可能产生持续高分，即使它们并不反映有意义的长程依赖；基于长短窗口信号差异的方法估计的是扩展上下文的贡献，同样没有定位到具体机制。

**前作路线及其局限**

- 通用预训练数据选择（语言识别、去重、启发式规则、模型质量分）：提升通用语料质量，但选择标准不直接衡量远距离 token 是否对下一 token 预测有贡献。
- 语言学指标（连贯性、衔接性、复杂度）：可能无法完全对齐 LLM 的内部机制。
- 基于注意力的方法（如 LongAttn、LADM）：主要依赖注意力分数的绝对大小，重复局部模式可能产生高分，不反映真正长程依赖。
- 基于长短上下文信号差异的方法（如 LongFilter）：估计扩展上下文的贡献，但没有定位到模型内部具体哪个组件在利用远距离信息。
- RoPE 频率机制研究：已有工作分析不同频率带的功能角色，但主要看绝对注意力幅度，没有系统研究 RoPE 与长程依赖建模、长上下文数据选择的关系。

> **缺口一句话**
>
> 现有方法能从文档或模型的可观测信号估计长程依赖，但没有回答“模型内部哪个组件在功能上参与远距离信息选择”，因此缺少一个直接针对长程信息通路的、可解释的筛选信号。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的改动逻辑是：既然 RoPE 直接把相对 token 距离和注意力计算耦合起来，那么不同频率带对距离的响应就不同。高频带随距离快速累积相位，低频带变化慢、在长距离上更稳定。如果长距离信息选择主要由低频带承担，那么只削弱长距离交互中的低频贡献，就应该选择性地破坏模型对远处信息的利用，而保留短距离行为。这样，文档在干预前后的相对困惑度上升幅度，就能作为该文档长程依赖强度的代理指标。

> **为什么改这个环节**
>
> 不是去改数据本身的质量分类器，也不是去改训练配方，而是改“打分时模型内部的长程信息通路”：用 RoPE 频率带作为可定位、可预测的干预点。这样得到的分数直接对应“这篇文档有多依赖远处信息”，而不是“这篇文档看起来有多长或多重复”。

> **借力点、代价与适用边界**
>
> 借力点是 RoPE 配置和距离尺度可以近似预测活跃低频带边界，因此不需要针对每个模型做探测。代价是需要对每篇文档做两次前向（原始与衰减分支），论文报告打分 10B 候选池约需 4 小时、64 张 H800。适用边界是打分模型必须使用 RoPE，且低频带主导长距离选择的观察需要在目标模型上成立；论文在 Llama-3.1-8B、Qwen3-0.6B-Base、Qwen3-8B-Base 上观察到了这一模式，但材料没有覆盖所有模型族。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分两层：先做机制分析，定义 FSG 并找到低频带边界；再做文档打分，用距离相关的衰减干预长距离低频贡献，以相对困惑度上升作为文档分数。下面按输入到输出讲清楚。

*RoPE-Filter 的输入与输出*

| 项目 | 内容 |
| --- | --- |
| 输入 | 一篇长文档 X（n 个 token），打分模型及其 RoPE 配置（base b、头维度 d），预设最大打分窗口 W_max=64K，局部窗口 D=4K，豁免前 m=8 个 token |
| 输出 | 文档分数 S(X) = (PPL_decay - PPL_original) / PPL_original，分数越高表示长程依赖越强 |
| 关键中间量 | 低频带 F = {r*(T), ..., d/2-1}，其中 r*(T) = ceil((d/2) * ln(T/pi) / ln b) |

**操作步骤**

1. **确定低频带边界**：根据打分模型的 RoPE 配置（base b、头维度 d）和距离尺度 T，用半旋转判据计算 r*(T) = ceil((d/2) * ln(T/pi) / ln b)，把 r >= r*(T) 的 RoPE 块作为要衰减的低频带 F。论文对 Qwen3-8B-Base 经 YaRN 扩展到 64K 得到 F={47,...,63}，对 Llama-3.1-8B 得到 F={39,...,63}。
2. **构造距离相关衰减**：对查询位置 p 和键位置 q，距离 Delta=p-q。若 q<=m（文档开头保留）或 0<=Delta<=D（局部窗口），衰减因子 g(p,q)=1；否则 g(p,q)=1-((Delta-D)/(W-D))^2，其中 W=min(n, W_max)。这个衰减只作用于长距离交互。
3. **衰减长距离低频贡献**：把注意力 logit 改写为 a_decay_pq = (1/sqrt(d)) * [sum_{r not in F} c_r(p,q) + g(p,q) * sum_{r in F} c_r(p,q)]。也就是说，只对低频带 F 的贡献乘以 g(p,q)，高频带不变。
4. **计算相对困惑度上升**：在位置集合 T_D = {t: D < t <= W} 上评估下一 token 概率，分别做原始前向和衰减前向，得到 PPL_original 和 PPL_decay，文档分数 S(X) = (PPL_decay - PPL_original) / PPL_original。保留分数最高的文档用于继续预训练。

**公式**

```text
r^{*}(T)=\left\lceil\frac{d}{2}\frac{\ln(T/\pi)}{\ln b}\right\rceil
```

**白话：**白话解释：d 是注意力头维度，b 是 RoPE base，T 是距离尺度。这个公式给出低频带的起始块索引：当某个 RoPE 块的相位在距离 T 上达到约半圈（pi）时，该块及更低频的块（索引更大）被划入活跃低频区。论文用 Qwen3 的 b=10^6、d=128、T=64K 算出 r*=47。

**公式**

```text
S(X)=\frac{\mathrm{PPL}_{\mathrm{decay}}(X)-\mathrm{PPL}_{\mathrm{original}}(X)}{\mathrm{PPL}_{\mathrm{original}}(X)}
```

**白话：**白话解释：S(X) 是文档 X 在衰减干预前后的相对困惑度上升。如果文档依赖远处信息，衰减长距离低频通路会让预测变差，PPL_decay 上升更多，S(X) 更大；如果文档没有长程依赖，衰减几乎不影响预测，S(X) 接近 0。

> **贯穿例子：一篇高分段与一篇低分段的对比**
>
> 论文附录 C 给出具体案例。高分段文档 Darksong Rising 的整篇分数 S(X)=0.061；把评估位置限制在 247 个依赖远处信息的红色 token 上，S_red=0.780，说明分数集中在需要远处上下文的 token 上。低分段文档 Problems in Probability Theory 和 The Everything Vegan Cookbook 的整篇分数分别为 0.014 和 0.025，对应红色片段 S_red 为 0.024 和 0.015，因为习题和食谱大多自包含、彼此独立。同一篇 arXiv 文档内部也有差异：数值表格片段 S_green=0.033，而回忆约 38K token 前概念的段落 S_yellow=0.969，整篇 S(X)=0.037。这个例子说明分数确实定位在长程依赖片段上，而不是简单按文档长度给分。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

主实验设置：从 SlimPajama-627B 的 ArXiv、Book、CommonCrawl 三个域各取 10B token 长文档池（长度阈值分别为 16K、64K、32K），用 Qwen3-8B-Base 经 YaRN 扩展到 64K 作为打分模型，最大打分窗口 W_max=64K。每种方法选 top 1.6B token 长文档，与固定 0.4B 短文档按 8:2 混合成 2B token 训练集，用 Llama-3-8B-Base 在 4 节点 8 张 H800 上做继续预训练，再在六个长上下文基准上评估。主结果表 1 报告三个随机种子 {1,2,42} 的均值。

*表 1 主结果（打分模型 Qwen3-8B-Base + YaRN 64K；Overall 为六个长上下文基准均值）*

| 域 | 方法 | HELMET | LongBench v2 | RULER | MRCR v2 | AA-LCR | LongProc | Overall |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ArXiv | LongAttn | 58.69 | 26.50 | 74.01 | 9.78 | 7.17 | 9.41 | 30.92 |
| ArXiv | LADM | 62.71 | 25.40 | 72.94 | 11.42 | 6.00 | 11.71 | 31.70 |
| ArXiv | LongFilter | 64.67 | 25.85 | 73.27 | 8.63 | 6.84 | 9.54 | 31.46 |
| ArXiv | RoPE-Filter | 64.77 | 26.10 | 74.26 | 12.77 | 8.67 | 10.47 | 32.84 |
| Book | LongAttn | 64.35 | 25.95 | 74.94 | 18.95 | 8.00 | 10.31 | 33.75 |
| Book | LADM | 63.86 | 25.90 | 74.87 | 16.99 | 6.33 | 10.35 | 33.05 |
| Book | LongFilter | 65.18 | 27.50 | 74.95 | 17.96 | 6.84 | 11.73 | 34.03 |
| Book | RoPE-Filter | 64.71 | 27.23 | 75.66 | 20.26 | 8.33 | 10.24 | 34.41 |
| CommonCrawl | LongAttn | 61.81 | 25.80 | 76.05 | 15.21 | 5.00 | 9.74 | 32.27 |
| CommonCrawl | LADM | 63.25 | 25.00 | 74.97 | 17.64 | 5.67 | 8.76 | 32.55 |
| CommonCrawl | LongFilter | 65.29 | 26.40 | 74.57 | 18.30 | 6.67 | 8.86 | 33.35 |
| CommonCrawl | RoPE-Filter | 64.50 | 28.20 | 75.56 | 18.08 | 8.67 | 8.51 | 33.92 |
| Avg. | LongAttn | 61.62 | 26.08 | 75.00 | 14.64 | 6.72 | 9.82 | 32.31 |
| Avg. | LADM | 63.27 | 25.43 | 74.26 | 15.35 | 6.00 | 10.27 | 32.43 |
| Avg. | LongFilter | 65.05 | 26.58 | 74.26 | 14.96 | 6.78 | 10.04 | 32.94 |
| Avg. | RoPE-Filter | 64.66 | 27.18 | 75.16 | 17.04 | 8.56 | 9.74 | 33.72 |

数字解读：RoPE-Filter 在三个域的 Overall 都是最高：ArXiv 32.84（比最强基线 LADM 的 31.70 高 1.14），Book 34.41（比 LongFilter 的 34.03 高 0.38），CommonCrawl 33.92（比 LongFilter 的 33.35 高 0.57），平均 33.72，比平均最强基线 32.94 高约 0.78。论文在附录 D.3 报告三个随机种子的长上下文均值范围为 0.17（标准差 0.09），并指出平均约 +0.69 的领先幅度约为该范围的 4 倍。分项看，RoPE-Filter 在 MRCR v2 上优势明显（平均 17.04 对 LongFilter 的 14.96），但在 LongProc 上并非最高（平均 9.74，低于 LongFilter 的 10.04），说明它不是每个子任务都赢。

> **读数字前先看条件**
>
> 这些结果是在特定条件下得到的：打分模型是 Qwen3-8B-Base 经 YaRN 扩展到 64K，训练模型是 Llama-3-8B-Base，每域 2B token 预算，8:2 长短比，128K 打包，主结果表 1 是三个种子的均值。论文还报告了 Book 域的短上下文评估（附录 B 表 4），RoPE-Filter 的 Overall 为 38.29，略高于 LongAttn 的 38.24、LADM 的 38.17、LongFilter 的 37.76，说明长上下文增益没有以大幅牺牲短上下文为代价。但材料没有给出其他训练模型规模或其他预算下的主结果。

> **证据：**[证据 S1] [证据 S2] S1 支持主结果中 RoPE-Filter 在三个域 Overall 最高；S2 支持平均 Overall 33.72 与各基线平均值的对比。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **长度分布消融** ｜ 状态：已报告
  - 设置：在 Book 域把 10B 池分成五个长度 bin（64K–80K、80K–96K、96K–112K、112K–128K、>128K），每种方法每个 bin 选 320M token（1:1:1:1:1），固定长度分布，用 Llama-3-8B 继续预训练。
  - 结果：RoPE-Filter Overall 35.15，高于 LongFilter 34.66、LongAttn 34.35、LADM 34.03、Random 33.34。
  - 判断：固定长度分布后 RoPE-Filter 仍保持优势，说明增益不是单纯由选到更长文档带来的。
- **打分模型消融** ｜ 状态：已报告
  - 设置：把打分模型从 Qwen3-8B-Base+YaRN 换成 Llama-3.1-8B，其余 Book 域设置不变。
  - 结果：RoPE-Filter Overall 34.31，高于 LongFilter 33.99、LADM 33.29、LongAttn 33.14。
  - 判断：方法在不同打分模型上保持领先，说明对打分模型选择有一定泛化性。
- **频率带消融（NIAH 检索）** ｜ 状态：已报告
  - 设置：在 Qwen3-8B-Base+YaRN 和 Llama-3.1-8B 上，对预测的低频带（分别为 [47,63] 和 [39,63]）做衰减，对照为随机高频块、紧邻高频块（[30,46] 和 [14,38]）以及全部块 [0,63]，在 5K–65K 上下文长度上测 NIAH。
  - 结果：衰减低频带损害长上下文检索但基本保留短上下文能力；衰减全部块在几乎所有长度和深度上破坏检索，包括短上下文；衰减相邻或随机高频块影响很小。
  - 判断：干预具有选择性，相对 PPL 上升确实度量文档长程依赖强度。
- **衰减块集合的下游消融** ｜ 状态：已报告
  - 设置：在 Book 域用 Qwen3-8B-Base+YaRN 打分，分别衰减 [45,63]、[47,63]（默认）、[50,63]、[30,46] 和 [0,63]。
  - 结果：Overall 分别为 33.61、34.41、34.24、33.62、32.97；默认 [47,63] 最高。
  - 判断：预测边界附近的低频带选择有效，衰减全部块或高频块效果更差。
- **长短比消融** ｜ 状态：已报告
  - 设置：固定 2B token/域预算，比较 10:0、8:2、6:4 三种长短比。
  - 结果：Long Avg. 分别为 32.85、35.18、35.53；Short Avg. 分别为 40.07、40.44、39.65；Overall 分别为 36.46、37.81、37.59。
  - 判断：8:2 在长短上下文之间取得最佳平衡，6:4 虽略提高长上下文但降低短上下文和 Overall。
- **训练预算消融** ｜ 状态：已报告
  - 设置：固定 8:2 混合，把每域 CPT 预算从 1B 变到 5B。
  - 结果：Long Avg. 从 1B 的 33.25 升到 2B 的 35.18（+1.93），之后 3B 为 34.78、4B 为 35.42、5B 为 35.71；Overall 从 36.41 升到 37.81，5B 为 38.22。
  - 判断：2B 是收益拐点，之后边际收益明显减小，论文据此选择 2B 作为主实验预算。
- **FSG 机制分析（跨模型与 YaRN 前后）** ｜ 状态：已报告
  - 设置：在 Llama-3.1-8B、Qwen3-0.6B-Base、Qwen3-8B-Base 上计算 per-head FSG，并比较 Qwen3 模型在 YaRN 扩展前后的 FSG 分布。
  - 结果：超过 90% 的注意力头在长距离下 FSG 集中在低频块；Qwen3 的活跃区约从块 47 开始，与公式预测一致；YaRN 扩展后低频集中和边界基本不变。
  - 判断：低频带主导长距离选择这一模式跨模型族和尺寸存在，且训练-free YaRN 扩展后仍保持。
- **其他模型族/更大规模训练模型上的主结果** ｜ 状态：材料缺失
  - 设置：材料只报告了 Llama-3-8B-Base 作为训练模型、Qwen3-8B-Base+YaRN 和 Llama-3.1-8B 作为打分模型的结果。
  - 结果：材料未提供其他训练模型规模或其他模型族的主结果。
  - 判断：无法从现有材料判断方法在更大训练模型或其他模型族上的表现。

分析段落：这些消融共同支撑了论文的核心论证。长度分布消融排除了“只是选了更长文档”的解释；打分模型消融说明方法不绑定某一个打分器；频率带消融和下游块集合消融说明干预的选择性——衰减预测的低频带能损害长距离检索而保留短距离行为，衰减全部块则无差别破坏，衰减高频块影响很小。长短比和预算消融则交代了主实验设置的选择依据：8:2 和 2B 是在成本与性能之间的折中，而不是随意设定。

**论文自述局限**

- 材料未明确列出论文自述局限。依据：正文第 5 节 Conclusion 只总结贡献，没有专门讨论局限；附录 D 和 E 交代了训练配置与评估细节，但没有以“局限”形式列出。
- 从材料可观察到的边界（非论文自述）：主实验训练模型只有 Llama-3-8B-Base，打分模型只有 Qwen3-8B-Base+YaRN 和 Llama-3.1-8B；消融和补充实验只在 Book 域进行。
- 从材料可观察到的边界（非论文自述）：打分 10B 候选池约需 4 小时、64 张 H800，方法需要两次前向，计算成本不低。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- FSG 度量显示，在多个 LLM 上长距离下低频 RoPE 带主导注意力选择，活跃低频区边界可由 RoPE 配置和距离尺度近似预测（半旋转判据）。
- RoPE-Filter 通过只衰减长距离交互中的低频带贡献，用相对困惑度上升作为文档长程依赖分数，是 training-free 的数据选择方法。
- 在 ArXiv、Book、CommonCrawl 三个域上，用 Qwen3-8B-Base+YaRN 打分、Llama-3-8B-Base 继续预训练，RoPE-Filter 的 Overall 在三个域都最高，平均 33.72，高于 LongAttn 32.31、LADM 32.43、LongFilter 32.94。
- Book 域短上下文评估中 RoPE-Filter Overall 38.29，略高于三个基线，说明长上下文增益没有以大幅牺牲短上下文为代价。
- 消融显示：固定长度分布、换打分模型后仍保持优势；衰减预测低频带比衰减高频块或全部块更有效；8:2 长短比和 2B 预算是折中选择。

**结论成立的条件**

- 打分模型使用 RoPE，且低频带在长距离上主导注意力选择这一模式在目标模型上成立；论文在 Llama-3.1-8B、Qwen3-0.6B-Base、Qwen3-8B-Base 上观察到该模式。
- 主结果条件：打分模型 Qwen3-8B-Base 经 YaRN 扩展到 64K，最大打分窗口 64K，训练模型 Llama-3-8B-Base，每域 2B token 预算，8:2 长短比，128K 打包，三个随机种子均值。
- 数据来自 SlimPajama-627B 的 ArXiv、Book、CommonCrawl 三个域，长文档池各 10B token，选 top 1.6B token。
- 消融和补充实验只在 Book 域进行；主实验覆盖三个域。

**仍不确定或未覆盖的部分**

- 材料没有提供其他训练模型规模（如更大模型）或其他模型族上的主结果，无法判断方法在更大规模上的表现。
- 材料没有提供其他打分模型族（非 Llama/Qwen）上的结果，泛化性证据有限。
- 材料没有报告不同 W_max、D、m 等超参数对结果的影响；论文称“No further hyperparameter tuning is required”，但没有给出这些超参数的敏感性分析。
- 材料没有报告与更强基线或更新方法的比较；需与其他篇的证据对照后再比较。
- 材料没有报告打分成本与选择质量之间的定量权衡分析，只给出约 4 小时、64 张 H800 的粗略数字。

> **带走一句话**
>
> RoPE-Filter 把“长上下文数据选择”从文档级信号推进到模型内部频率机制：用可预测的低频带边界做选择性长距离衰减，以相对困惑度上升衡量长程依赖；它在论文设定的三个域和两个打分模型上取得最高 Overall，但结论的适用范围受训练模型规模、打分模型族和超参数敏感性证据的限制。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 表 1 — “As shown in Table 1, RoPE-Filter achieves the highest overall score in all three domains.” 支持：主结果中 RoPE-Filter 在 ArXiv、Book、CommonCrawl 三个域的 Overall 都是最高。
- **[S2]** §4.2 表 1 Avg. 行 — “| Avg. | RoPE-Filter | 64.66 | 27.18 | 75.16 | 17.04 | 8.56 | 9.74 | 33.72 |” 支持：平均 Overall 33.72，用于与各基线平均值对比。
- **[S3]** §3.2 公式 (10) — “\mathcal{B}^{*}(T)=\{r:\theta_{r}T\leq\pi\}=\{r\geq r^{*}(T)\},\qquad r^{*}(T)=\left\lceil\frac{d}{2}\frac{\ln(T/\pi)}{\ln b}\right\rceil,” 支持：低频带边界由 RoPE 配置和距离尺度近似预测的半旋转判据。
- **[S4]** §3.3 公式 (15) — “S(X)=\frac{\mathrm{PPL}_{\mathrm{decay}}(X)-\mathrm{PPL}_{\mathrm{original}}(X)}{\mathrm{PPL}_{\mathrm{original}}(X)}.” 支持：文档分数定义为衰减干预前后的相对困惑度上升。
- **[S5]** §4.3 表 2 第一块 — “As shown in the first block of Table 2, RoPE-Filter still maintains a clear advantage over all baselines.” 支持：固定长度分布后 RoPE-Filter 仍保持优势。
- **[S6]** §4.3 表 2 第二块 — “As shown in Table 2, RoPE-Filter maintains its advantage over the other methods, demonstrating that our method generalizes across different scoring models.” 支持：换用 Llama-3.1-8B 打分后方法仍保持领先。
- **[S7]** §4.3 Figure 5 说明段 — “decaying the low-frequency blocks impairs long-context retrieval in both models while largely preserving their short-context ability.” 支持：频率带消融显示衰减低频带选择性损害长上下文检索而保留短上下文。
- **[S8]** §4.3 表 3 — “$[47,63]\hbox to0.0pt{${}^{\star}$\hss}$ | 64.71 | 27.23 | 75.66 | 20.26 | 8.33 | 10.24 | 34.41” 支持：默认低频带 [47,63] 的下游 Overall 为 34.41，高于其他块集合。
- **[S9]** 附录 D.3 表 6 — “Long-context Avg. | $32.74$ | $32.57$ | $32.61$ | $32.64$ | $\mathbf{0.17}$ | $\mathbf{0.09}$” 支持：三个随机种子的长上下文均值范围为 0.17，用于判断主结果领先幅度是否超过噪声。
- **[S10]** 附录 B 表 4 — “RoPE-Filter | 36.97 | 58.82 | 35.18 | 28.54 | 31.94 | 38.29” 支持：Book 域短上下文评估中 RoPE-Filter Overall 为 38.29，略高于基线。
- **[S11]** 附录 D.4 表 7 — “$8{:}2$ | $35.18$ | $\mathbf{40.44}$ | $\mathbf{37.81}$” 支持：8:2 长短比在长短上下文之间取得最佳平衡。
- **[S12]** 附录 D.5 表 8 — “$2$ B (default) | $\mathbf{35.18}$ | $\mathbf{40.44}$ | $\mathbf{37.81}$” 支持：2B 预算为默认设置，位于收益拐点。
- **[S13]** 附录 A.1 公式 (16) — “r^{*}(T)=\left\lceil\frac{d}{2}\cdot\frac{\ln(T/\pi)}{\ln b}\right\rceil=\left\lceil 64\cdot\frac{\ln(65536/\pi)}{\ln 10^{6}}\right\rceil=47.” 支持：Qwen3 模型在 T=64K 时预测边界 r*=47，与观察一致。
- **[S14]** 附录 C 案例段 — “Darksong Rising scores $S(X)=0.061$ . Restricting the token set $\mathcal{T}_{D}$ in Eq. 14 to the $247$ red tokens in Excerpts 6–8 gives $S_{\mathrm{red}}=0.780$ .” 支持：高分段文档的分数集中在依赖远处信息的 token 上。
- **[S15]** §4.1 RoPE-Filter Setting — “Scoring a $10$ B candidate pool takes approximately $4$ hours using $64$ NVIDIA H800 GPUs.” 支持：打分成本约为 4 小时、64 张 H800。

**论文自述局限**

- 材料未明确列出论文自述局限。依据：正文第 5 节 Conclusion 只总结贡献，没有专门讨论局限；附录 D 和 E 交代了训练配置与评估细节，但没有以“局限”形式列出。
- 从材料可观察到的边界（非论文自述）：主实验训练模型只有 Llama-3-8B-Base，打分模型只有 Qwen3-8B-Base+YaRN 和 Llama-3.1-8B；消融和补充实验只在 Book 域进行。
- 从材料可观察到的边界（非论文自述）：打分 10B 候选池约需 4 小时、64 张 H800，方法需要两次前向，计算成本不低。

**建议后续验证**

- 在更大训练模型（如 70B 级）和其他模型族上复现主结果，验证方法是否随训练规模保持优势。
- 在非 Llama/Qwen 族的打分模型上测试低频带边界预测和选择效果，检验泛化性。
- 对 W_max、D、m 等超参数做敏感性分析，确认“无需调参”的说法在更宽设置下成立。
- 在 ArXiv 和 CommonCrawl 域上补充消融实验，确认 Book 域结论是否跨域成立。
- 与更多长上下文数据选择方法（包括材料未覆盖的新方法）在统一设置下比较；需与其他篇的证据对照后再比较。
- 报告打分成本与选择质量之间的定量权衡，评估方法在更大候选池上的可扩展性。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45342/fig-01.png)

*图 1：Figure 2: FSG over RoPE blocks and token distances for four models under their native configurations. Color shows $\hat{s}_{r}(\Delta)$ , with $1$ denoting equal contribution. The solid line marks the distance-dependent boundary $r^{*}(\Delta)$ , and the dashed line marks the boundary at $T=64$ K. ｜ 出处：https://arxiv.org/html/2612.45342v1/4_model_fsg_heatmap.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45342/fig-02.png)

*图 2：(a) Llama-3.1-8B ｜ 出处：https://arxiv.org/html/2612.45342v1/llama_niah_heatmap_1.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45342/fig-03.png)

*图 3：(b) Qwen3-8B-Base YaRN ｜ 出处：https://arxiv.org/html/2612.45342v1/qwen_yarn_niah_heatmap_1.png*

---

## 综合判断

五篇论文在“用可计算信号替代不可靠代理”这一共同逻辑下并行展开，但各自改动的环节与代价不同。A 把审计证据从日志转向检查点权重，利用 RL 中优势驱动输出矩阵行移动的线性关系，在全权重微调、AdamW/Hybrid Muon、有采样概率等条件下可反驳日志，但 Pure Muon 直接更新输出矩阵会破坏线性读取，LoRA 下缺失步骤不可见，且权重只能反驳不能证明。B 把参数不确定性从“最大化”转移到“预测误差”，用预测似然比超鞅控制误报、用累积预测遗憾刻画延迟，在正则条件下达到一阶渐近最优，但 plug-in 在参数难以从过去数据辨识时显著变慢（Kink、Onset 分别 1.90 倍和 2.55 倍），混合过程则接近 oracle。C 把草稿器的条件化信息从局部窗口扩展到目标 KV 缓存的稀疏检索，用 4 个离线选出的注意力头定位连续片段并对齐 RoPE，在长上下文与 agentic 负载上提升 MAT 与解码吞吐，但依赖远距重复现象，短提示上反而略慢，且每轮需扫描前缀打分。D 把汉语词内结构从隐式子词共现变为显式可计算树，用 LoRA 让 Gemma 4 E4B 内化记法，但内化的是记法而非语义判断（Gold 分析仅 53–55%），专用 token、语素理由、更长训练均不改变结果超出种子波动。E 把长程依赖度量从注意力绝对分数转向 RoPE 低频带的定向衰减，用困惑度相对增加筛选长文档，在三个域 Overall 均高于 LongAttn、LADM、LongFilter，但依赖 RoPE 频率结构、打分窗口受 64K 限制、消融仅在 Book 域单次运行。

从并列中能读出的判断是：这些工作各自在特定条件下成立，条件不同则结论不可直接外推。A 的 48/48 是在 LoRA 且输出矩阵被适配器覆盖的有利条件下取得，120B 的 194/200 是在“告诉它看哪里”的条件下取得，无提示搜索在 120B 上失败；B 的延迟数字是在 E∞[τ]=10^4、窗口 400、离散参数网格、ν=1000 的特定设定下测得，plug-in 的相对损失随误报约束变严而放大；C 的 14.9%–21.2% 提升是在并发 1、贪心草稿、B=8、每轮每层至多 32 条检索条目的设定下测得，短提示上 DSparse 反而略慢；D 的 64–67% 是在 Gold 人工核验集上取得，Cases 参考来自 AI 生成词表，V03 仅 42 项；E 的平均 33.72 是在 Qwen3-8B-Base+YaRN 64K 打分、Llama-3-8B-Base 训练、每域 2B token 预算、8:2 长短期比例下取得，Book 域 0.38 的领先幅度相对种子噪声（0.17）较小。因此，这些论文之间没有证据表明存在继承或引用关系，它们是同一方向下针对不同环节的并行方案，可能互补、竞争或受不同约束，不能排统一榜。

另一个共同点是：五篇工作都明确区分了“方法能做什么”与“方法不能说明什么”。A 明确“权重可以反驳日志，不能证明日志”；B 明确理论结果依赖正则条件且实验限于高斯年龄依赖例子；C 明确短提示上可能不划算且检索头跨领域迁移性开放；D 明确内化的是记法而非语义判断且人工标注一致性未知；E 明确打分窗口限制与非 RoPE 架构未覆盖。这种对边界的自觉，使得并列阅读时更有价值的是理解各自成立的条件与代价，而非比较单一数字。

### 按约束选择，而不是按名次选择

- 若目标是审计 RL 训练中实际被奖励的响应、暴露伪造日志或检出隐藏奖励，且具备相邻检查点、日志文本与采样概率，可参考 A 的权重反解方法；但需注意其成立条件：全权重微调且输入嵌入与输出矩阵分离时最清晰，优化器为 AdamW 或 Hybrid Muon，LoRA 需检查点间隔近或覆盖输出矩阵，Pure Muon 直接更新输出矩阵会破坏线性读取；权重只能反驳日志，不能证明日志。
- 若目标是在变点后分布未知且随时间演化的序贯检测中控制误报并刻画检测延迟，可参考 B 的预测 CUSUM 框架；参数可辨识时 plug-in 接近 oracle，参数难以从过去数据辨识时（如 Kink、Onset）混合预测器更稳健；需接受理论结果依赖正则条件 (L)、(R)、(W)、(G′)、(U)，且实验限于高斯年龄依赖例子。
- 若目标是在长上下文或 agentic 负载中加速并行投机解码，且负载存在“生成内容重复前缀早先片段”的现象，可参考 C 的 DSparse；它不需要目标模型原生稀疏索引器，直接用 4 个离线选出的注意力头从已有 KV 缓存检索连续片段；但短提示上可能不划算，检索头与片段长度在主实验中固定，跨领域迁移性为开放问题。
- 若目标是让小型开放权重模型内化汉语词内结构的显式记法，可参考 D 的 SWWC-BNF + LoRA 方案；它保持分词器不变，用 44 个专用 token 与 8,016 条三语样本微调 Gemma 4 E4B；但需预期模型主要学会记法（解码 98.3%、良构 98–100%），算子选择仅部分学会（Gold 分析 53–55%），专用 token、语素理由、更长训练均不改变结果超出种子波动。
- 若目标是为长上下文继续预训练筛选真正具有长程依赖的长文档，且打分模型使用 RoPE，可参考 E 的 RoPE-Filter；它 training-free，只需一次带衰减的额外前向，用困惑度相对增加作为文档分数；但打分窗口受 W_max=64K 限制，长文档只采样前 W 个 token，消融仅在 Book 域单次运行，非 RoPE 架构未覆盖。

### 仍待回答的问题

- A：无提示搜索在 120B 上失败，是否存在可扩展的无提示审计方法？多任务混合运行仅一个公开运行，覆盖是否充分？知道方法且持有权重的人可以隐藏奖励（60 个伪造日志中 29 个仍可见），如何设计抗规避审计？尚无独立团队重复验证，结果的可复现性如何？超过 200 步的长运行未测试，线性读取是否仍成立？
- B：正则条件 (L)、(R)、(W)、(G′)、(U) 不成立时检测器行为如何？连续参数或非高斯分布下预测 CUSUM 是否仍接近 oracle？plug-in 的遗憾条件 (R) 在凸负对数似然下的一般性验证能否推广到更多模型？非平稳性消融的对照实验（关闭非平稳性）缺失，非平稳性本身的贡献如何量化？
- C：检索头数量 K、片段长度 P、检索预算的敏感性如何？固定检索头跨领域迁移性如何？草稿器对目标已编码顺序信息的依赖程度如何（打乱缓存条目仍保留原始上下文信息）？高并发下不同批处理策略的稳健性如何？Kimi 与 DeepSeek 上的头选择与键放置消融未报告。
- D：语法约束解码（XGrammar）能否消除复制错误而不消除算子族错误？人工标注者一致性研究结果如何，任务上限是多少？更大模型、偏好优化、SWPC-BNF 与 SWWC-BNF 整合能否提升算子选择？可分离词、RED-DEG 子类等语法边界如何最终约定？当前汉语词表有多少可由模式生成？
- E：局部窗口 D、豁免前缀 m 与衰减函数形式的敏感性如何？消融实验仅在 Book 域单次运行，细小差异的统计稳定性如何？方法在非 RoPE 架构或 RoPE 频率结构不同的模型上是否适用？长文档只采样前 W 个 token 打分，对长程依赖出现在文档后部的文档是否公平？

---

> 本文由「研究方向雷达」同方向串讲模式生成：每篇保留完整主线，比较只基于同一问题结构，不画无证据的继承箭头，不排统一榜。
