# The Weight of Intelligence: How Many Experts Does a Robot Need?

> 单篇精读 · SINGLE

**核心主张：**大模型训练需要全部专家，部署机器人只需其中一小部分：按选择频率剪掉MoE专家，免重训即可本地运行。

- 作者：Zaijia Yang、Chuanrui Zhang、Dikai Liu、Lu Shi、Ruihua Zhang、Duomin Wang、Ziwei Wang
- 机构：未注明
- 发布时间：2027-01-01
- 来源：arXiv preprint · cs.RO
- 方向：VLA / LLM 基础
- 任务：VLA · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.51082v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

这篇论文讨论一个很实际的部署问题：让大语言模型直接当机器人操作代理（robot-use agent, RUA），通过写代码调用感知和运动函数来完成任务，不需要任何机器人专属训练。这条路线的吸引力在于泛化——模型没见过的新任务也能尝试。但能胜任的模型通常非常大。论文给出的例子是 DeepSeek V4.1 Flash 1214：763B 参数，即使 1-bit 版本也要 140 GB GPU 显存，超出工作站 GPU 的容量。

为什么大模型在 MoE 架构下仍然占显存？论文解释得很清楚：MoE 每层有很多专家，但每个 token 只激活少数几个，计算量低；然而任何 token 都可能选中任何专家，所以所有专家都必须常驻内存。DeepSeek 每层 384 个专家、每 token 只激活 6 个，但 1-bit 版本仍占 140 GB。这就引出一个值得读的问题：训练一个强模型需要全部专家，但部署到机器人上时，是否真的需要每一个专家？

论文的立场是“训练需要规模，部署不需要”。如果机器人操作只用到模型的一部分专家，那么把很少被选中的专家删掉，就能大幅降低显存，让大模型在本地 GPU 上跑起来。这个想法在数学、编程等语言任务上已有先例（论文引用 EASY-EP 等工作），但在机器人闭环场景——模型要理解图像、推理 3D 场景、写代码并接收执行反馈——是否成立，此前不清楚。这就是本文要回答的核心问题。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

从研究线看，这篇论文属于“机器人操作代理（RUA）+ MoE 专家剪枝 + 本地部署”的交叉方向。它不训练新的 VLA 策略，也不改进 agent harness，而是把 harness 和模型都固定住，只问一个问题：一个已经训练好的大 MoE 模型，在操作机器人时到底需要多少专家？

*任务设定：输入、输出与成功标准*

| 维度 | 设定 |
| --- | --- |
| 输入 | 任务指令、机器人描述、预算；每轮模型看到场景图像和上一步代码执行结果 |
| 模型输出 | 每轮写 Python 代码，调用感知函数（按名字找物体、算 3D 位置）和运动函数（移动机械臂、开合夹爪） |
| 环境反馈 | harness 运行代码，返回打印结果、错误信息和请求的图像 |
| 成功标准 | 在预算内任一步通过任务的官方检查（RoboTwin 2.0 与 LIBERO-Pro 均按官方评测） |
| 预算 | 每 episode 100 次请求、每次回复 16,384 token（96/64/32 专家时为 4,096）、200 次 Python 调用、240 次运动调用、5 小时 |

需要强调：harness 对所有模型相同，且不含任何任务解法。论文还特意把 PyRUA-Lean 中 15 个任务的任务完成提示替换成一条通用提示，确保 harness 不提供任务专属帮助。这样，剪枝前后模型的差异就只来自专家集合本身。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，RUA 路线本身受限于模型规模：能零样本操作机器人的模型通常很大，本地部署困难。第二，MoE 的稀疏激活只省计算不省显存，因为所有专家都得加载。第三，专家剪枝在语言任务上已有证据，但机器人是闭环任务——模型要读图、推理、写代码、看反馈再决定下一步，专家使用模式是否同样集中、剪掉后是否同样稳定，此前没有系统验证。

**前作/既有路线及其局限**

- VLA 策略（如 OpenVLA）：在机器人演示上训练，直接预测动作；需要机器人专属训练，不是零样本 RUA。
- 代码式 RUA harness（Code as Policies、HexaShell、Auriga、The Harness）：改进 agent 或接口，但模型本身仍然很大，没有回答“模型需要多少”的问题。
- 语言域专家剪枝（EASY-EP 等）：在数学、编程、医学等域上证明少量样本可识别所需专家；但未覆盖机器人闭环场景，也未跨六个模型验证。
- MoE 卸载（Fiddler、HybriMoE、DALI）：保留全部专家，把部分移到 RAM；省显存但速度受限，且没有减少模型本身。

> **缺口一句话**
>
> 语言任务上“少量样本即可识别所需专家”的结论，是否适用于机器人闭环操作？如果适用，能删多少、删后是否稳定、能否跨模型和跨基准迁移——这些此前没有答案。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改“专家集合”而不是改 harness、改提示、改量化或改卸载？论文的逻辑是：harness 和提示是任务接口，改它们会引入混杂因素，而且前作已经在做；量化是精度问题，1-bit 已经用了仍占 140 GB；卸载是存储位置问题，不减少模型。真正能同时降低显存且不重训的杠杆，是 MoE 中那些很少被选中的专家——它们对当前任务贡献小，删掉后路由仍在剩余专家中选 k 个，每 token 计算量不变，显存按专家数近似线性下降。

> **改动逻辑**
>
> 不改模型结构、不重训、不改 harness，只做一件事：让基座模型在机器人任务上跑一遍，记录每层每个专家被选中的频率，按频率排序，删掉尾部专家。剪枝前后用同一 harness、同一预算、同一任务和种子，差异只来自专家集合。

> **借力点、代价与适用边界**
>
> 借力点：MoE 路由天然给出“使用频率”信号；语言域已有“频率对单一任务有用”的结论（Liu et al.）；卸载工作（Fiddler）提供了“热门专家放 GPU”的部署思路，可与剪枝叠加。代价：剪枝是一次性的、任务相关的，换任务可能需要重新选专家；论文未测非机器人任务上的损失，也未测安全性。适用边界：仅适用于 MoE 架构；需要能跑基座模型做一次记录；剪枝比例需按模型调（DeepSeek/Nemotron 可留 1/3，其余四个约 1/2）。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分四步：用统一 harness 让基座模型操作机器人并记录专家选择；按三阶段等权频率给每层专家打分排序；删掉尾部专家得到 WoI-RUA；若剩余专家仍放不进目标 GPU，用同一排序做初始放置并配合专家缓存。下面逐步展开。

*方法输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 记录 | 基座 MoE 模型、RoboTwin 50 任务 × 3 场景 = 150 episodes | 每层每 token 的专家选择记录，按 prefill/thinking/answer 分阶段 |
| 排序删除 | 选择记录、目标保留数 K | 每层保留的 K 个专家集合，其余权重删除，不重训 |
| 部署 | 剪枝后模型、目标 GPU 显存 | GPU 常驻专家 + RAM 专家 + 动态缓存策略 |

**操作步骤**

1. **步骤 1：统一 harness 跑基座模型**：模型每轮读指令、图像和上一步结果，先推理再写 Python 代码；harness 执行代码并返回打印结果、错误和图像。成功和失败的 episode 都用于记录，使选择不依赖结果。
2. **步骤 2：分阶段记录专家选择**：把每个 episode 的 token 按 prefill（读输入）、thinking（推理）、answer（写代码）三阶段分开记录，因为三阶段可能依赖不同专家。DeepSeek 的 150 episodes 中 thinking 占 59% token，而写运动代码只占 7%。
3. **步骤 3：三阶段等权打分并排序**：对每层每个专家，计算它在三阶段中被选中的 token 比例，取平均作为分数；按分数从高到低排序，保留前 K 个，删除其余权重。等权是为了避免 token 最多的阶段主导排序。
4. **步骤 4：按显存做部署放置**：若剪枝后仍放不进 GPU，按同一排序把高分专家初始放在 GPU，其余留 RAM；运行时若选中 RAM 专家，就复制到 GPU 并替换最近少用的专家（专家缓存）。

**公式**

```text
$s(\ell,e)=\tfrac{1}{3}\left(f_{\mathrm{prefill}}(\ell,e)+f_{\mathrm{think}}(\ell,e)+f_{\mathrm{answer}}(\ell,e)\right)$
```

**白话：**对第 ℓ 层第 e 个专家，分别统计它在 prefill、thinking、answer 三个阶段中被选中的 token 比例，三者取平均就是它的分数。分数越高，说明这个专家在机器人任务中越常用。

**公式**

```text
$M(K)=M_{0}+L\,K\,m$
```

**白话：**剪枝后权重占用 = 非专家部分 M0 + 层数 L × 每层保留专家数 K × 单个专家字节数 m。因为大部分权重是专家，显存几乎随 K 线性下降。DeepSeek 从 140 GB 降到 51 GB。

> **贯穿例子：DeepSeek 在 RoboTwin 上的一次剪枝**
>
> 基座 DeepSeek V4.1 Flash 1214 有 40 个 MoE 层、每层 384 个专家、每 token 激活 6 个。先在 RoboTwin 50 任务 × 3 场景共 150 episodes 上运行，记录每层每 token 选了哪些专家，并按 prefill/thinking/answer 分阶段统计。对每层每个专家算三阶段等权平均分，排序后发现最常用的 1/3（128 个）拿到 85.8% 的选择。保留这 128 个，删掉其余 256 个，不重训。剪枝后模型在同一 harness 上跑 RoboTwin seeds 1–10 共 500 episodes，成功率从 57.6% 变为 56.0%；显存从 140 GB 降到 51 GB。若放到 32 GB RTX 5090，每层约 60 个专家能常驻 GPU，其余按同一排序做缓存，最终达到 60 token/s。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：六个开源 MoE 模型（DeepSeek V4.1 Flash 1214、Nemotron 3.5 Super VL、Qwen3.8-Flash-Next、MiniMax M3.1 Flash、GLM-5.3-Flash、Ling 3.3 Flash），专家统一在 RoboTwin seeds 1–3（150 episodes）上选择一次，然后在 RoboTwin seeds 1–10（500 episodes/模型）和 LIBERO-Pro（80 任务 × 5 episodes = 400 episodes/模型）上测试。基座和剪枝版用同一 harness、同一预算。DeepSeek 本地跑 1-bit 版本。

*六个模型剪枝前后成功率（RoboTwin 500 episodes；LIBERO-Pro 400 episodes）*

| 模型 | 保留专家 | RoboTwin 基座→剪枝 | 变化 | LIBERO-Pro 基座→剪枝 | 变化 |
| --- | --- | --- | --- | --- | --- |
| DeepSeek V4.1 Flash 1214 | 384→128 (1/3) | 57.6→56.0 | -1.6 | 60.3→58.5 | -1.8 |
| Nemotron 3.5 Super VL | 512→171 (1/3) | 19.8→18.2 | -1.6 | 9.0→6.3 | -2.7 |
| Qwen3.8-Flash-Next | 512→256 (1/2) | 41.2→40.4 | -0.8 | 27.0→29.0 | +2.0 |
| MiniMax M3.1 Flash | 128→64 (1/2) | 36.0→33.6 | -2.4 | 19.0→19.0 | -1.3 |
| GLM-5.3-Flash | 288→144 (1/2) | 29.4→31.0 | +1.6 | 16.8→16.8 | -0.7 |
| Ling 3.3 Flash | 512→256 (1/2) | 54.2→50.4 | -3.8 | 41.5→35.8 | -5.7 |

数字解读：DeepSeek 和 Nemotron 只需保留 1/3 专家，各掉 1.6 个百分点；其余四个模型保留 1/2，Qwen 掉 0.8、MiniMax 掉 2.4、Ling 掉 3.8，GLM 反而涨 1.6。但保留 1/3 时 Qwen 和 Ling 分别掉 11.2 和 10.2 个百分点，MiniMax 和 GLM 更是崩到 0/51 和 13/141，论文因此提前停止这两组。一个关键观察：选择占比本身不能预测需要多少专家——Qwen 留 1/3 时保留专家拿到 79% 选择却掉 11.2 点，MiniMax 留 1/2 时同样 79% 却只掉 2.4 点。

> **读数字前先看条件**
>
> 这些成功率是在“专家在 RoboTwin seeds 1–3 上选一次、测试包含相同 50 个任务的新场景”的条件下得到的，不是全新任务。MiniMax 和 GLM 的 1/3 结果只覆盖 51 和 141 episodes，基座也按相同 episodes 计算。DeepSeek 是 1-bit 量化版本，与官方 API 不同。LIBERO-Pro 的专家仍是在 RoboTwin 上选的，没有用 LIBERO-Pro 数据。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“DeepSeek 删掉 2/3 专家后成功率仅从 57.6% 降到 56.0%、显存 140→51 GB”；S2 支持“六个模型中至少一半专家可删，DeepSeek/Nemotron 只需 1/3”；S3 支持“剪枝结果迁移到 LIBERO-Pro，五个模型在 3 点内，Ling 掉 5.7 点”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **保留专家数 K（DeepSeek）** ｜ 状态：已报告
  - 设置：同一 150 episodes 选择，测试 500 episodes（32 专家为 250 episodes）
  - 结果：384→57.6%，192→58.4%，128→56.0%，96→45.2%，64→11.0%，32→0.0%
  - 判断：128 附近是拐点，低于 128 迅速崩塌；192 与基座持平
- **选择数据量（50/25 vs 150 episodes）** ｜ 状态：已报告
  - 设置：DeepSeek 128 专家，RoboTwin 500 episodes 测试
  - 结果：150→56.0%，50→57.2%（98.1% 专家相同），25→55.0%（97.6% 相同）
  - 判断：几十个 episode 足以稳定选择专家
- **选择来源跨模拟器（RoboTwin vs LIBERO-Pro）** ｜ 状态：已报告
  - 设置：DeepSeek 128 专家，分别在 RoboTwin 150 episodes 或 LIBERO-Pro 240 episodes 上选择
  - 结果：RoboTwin 选→RT 56.0/LP 58.5；LIBERO-Pro 选→RT 55.4/LP 59.0；96.5% 专家重合
  - 判断：选择可跨模拟器迁移
- **三阶段等权 vs 简单计数** ｜ 状态：材料缺失
  - 设置：论文指出 thinking 占 59% token、写运动代码仅 7%，因此采用等权
  - 结果：材料未给出“简单计数”的对照成功率数字
  - 判断：等权是设计选择，但材料没有报告去掉等权后的消融结果
- **专家缓存 vs 固定放置（RTX 5090）** ｜ 状态：已报告
  - 设置：剪枝后 128 专家，32 GB GPU 约放 60 个
  - 结果：固定放置时每 token 240 次选择中 58 次落到 RAM；自适应缓存后降到 22 次；速度 60 token/s
  - 判断：动态缓存减少 RAM 访问，但材料未给固定放置的端到端速度对照
- **非机器人任务上的能力保持** ｜ 状态：未报告
  - 设置：论文自述未测量
  - 结果：未报告
  - 判断：剪枝对通用语言能力的影响未知
- **安全性/过度谨慎** ｜ 状态：未报告
  - 设置：论文观察到基座过度思考更多（69/500 vs 33/500），但未做安全评测
  - 结果：未报告
  - 判断：删掉的专家可能贡献谨慎性，剪枝版可能更不安全，但未验证

分析：最扎实的结论是“拐点存在且因模型而异”。DeepSeek 在 128 附近、Nemotron 在 171 附近、其余四个在 1/2 附近；低于拐点后成功率断崖式下降（DeepSeek 96→45.2%，64→11.0%）。选择数据量方面，25 个 episode 就能保持 97.6% 专家一致，说明信号很集中。跨模拟器迁移也成立（96.5% 重合）。但论文也诚实指出：选择占比不能单独预测需要多少专家（Qwen 与 MiniMax 同为 79% 却差 8.8 点），所以“留多少”仍需按模型试。

**论文自述局限**

- RoboTwin 测试用的是与选择相同的 50 个任务，只是新场景，不是新任务。
- 真实机器人测试只覆盖一个模型和三个任务，每个任务十次。
- 没有测量剪枝模型在机器人任务之外损失了什么。
- 没有测量剪枝模型是否更不安全——删掉的专家可能专注于谨慎性。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在六个开源 MoE 模型上，至少一半专家可删除且不重训，RoboTwin 上损失最多 3.8 个百分点。
- DeepSeek 和 Nemotron 只需保留 1/3 专家，各损失 1.6 个百分点；DeepSeek 显存从 140 GB 降到 51 GB。
- 几十个机器人 episode（25–50）足以稳定选择专家；选择可跨模拟器迁移（96.5% 重合）。
- 剪枝后的 DeepSeek 在 LIBERO-Pro 上从 60.3% 到 58.5%，在真实 UR7e 机械臂上 20/30 与基座持平。
- 剪枝后 DeepSeek 在 RTX PRO 6000 上 87 token/s，在 32 GB RTX 5090 上 60 token/s。

**结论成立的条件**

- 模型必须是 MoE 架构，且能先跑一遍基座模型做专家记录。
- 专家选择是在目标机器人任务分布上做的（本文用 RoboTwin 50 任务）；换到差异很大的任务需要重新验证。
- 保留比例需按模型调：DeepSeek/Nemotron 可 1/3，其余四个约 1/2；低于拐点会崩塌。
- 测试任务与选择任务相同（新场景），不是全新任务；真实机器人只验证了一个模型三个任务。
- DeepSeek 结果是 1-bit 量化版本，与官方 API 不同。

**仍不确定或未覆盖的部分**

- 剪枝对非机器人任务（通用语言能力）的影响未测量。
- 剪枝是否降低安全性未测量；论文观察到剪枝版过度思考更少，但原因未知。
- 三阶段等权 vs 简单计数的消融数字未在材料中给出。
- 全新任务（非 RoboTwin 50 任务）上的表现未测试。
- 真实机器人只覆盖一个模型、三个任务、每个十次。

> **带走一句话**
>
> 大模型训练需要全部专家，但部署到机器人上只需按任务选择频率保留一部分；拐点因模型而异，删到拐点以下会崩塌，且通用能力和安全性尚未验证。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 5–6 句 — “Without two thirds of its experts, DeepSeek operates the robot almost as well as before: its success rate over 500 simulated episodes goes from 57.6% to 56.0%. It now needs only 51 GB of GPU memory.” 支持：DeepSeek 删掉 2/3 专家后成功率仅降 1.6 点，显存从 140 GB 降到 51 GB。
- **[S2]** §1 Introduction 第 5 条 bullet — “In all six models, half or more of the experts can be deleted. DeepSeek and Nemotron need only a third of them, and the other four models need about half.” 支持：六个模型中至少一半专家可删，DeepSeek/Nemotron 只需 1/3。
- **[S3]** §1 Introduction 第 5 条 bullet — “The experts selected on RoboTwin also work on LIBERO-Pro, where five of the six models stay within 3 points of their base model and Ling loses 6” 支持：剪枝结果迁移到 LIBERO-Pro，五个模型在 3 点内，Ling 掉约 6 点。
- **[S4]** §2.3 公式 (1) 前一段 — “In the 150 episodes of DeepSeek, thinking accounts for 59% of the tokens, but the code that moves the robot for only 7%.” 支持：三阶段 token 占比悬殊，是采用等权打分的动机。
- **[S5]** §2.3 公式 (2) 后一段 — “Since most of the weights are experts, the memory falls almost in proportion to $K$ . For DeepSeek, it drops from 140 to 51 GB.” 支持：显存随保留专家数近似线性下降。
- **[S6]** §3.2 表 1 后第 2 段 — “With fewer than 128 experts per layer, the success of DeepSeek falls quickly. Over 500 episodes, it is 57.6% for the base model, 45.2% with 96 experts and 11.0% with 64” 支持：DeepSeek 保留专家数低于 128 后成功率迅速崩塌。
- **[S7]** §3.2 表 1 后第 1 段 — “The share of selections alone does not predict how many experts a model needs, because the kept experts receive 79% of the selections both in Qwen with a third and in MiniMax with half, but Qwen loses 11.2 points and MiniMax only 2.4.” 支持：选择占比不能单独预测所需专家数，拐点因模型而异。
- **[S8]** §3.3 表 2 后一段 — “Success is 56.0% with the selection on 150 episodes, 57.2% with 50 and 55.0% with 25, against 57.6% for the base model. A few dozen episodes are therefore enough to select the experts.” 支持：25–50 个 episode 足以稳定选择专家。
- **[S9]** §3.3 表 3 后一段 — “The selection also transfers between simulators, since 96.5% of the experts selected on RoboTwin are also selected on LIBERO-Pro.” 支持：专家选择可跨模拟器迁移。
- **[S10]** §3.4 表 4 后第 1 段 — “The pruned model fits on the GPU completely and reaches 87. On a single task that we run five times, an episode takes 181 seconds on average with the pruned model, against 326 with the baseline and 662 with the default.” 支持：剪枝后 DeepSeek 在 RTX PRO 6000 上达到 87 token/s，单任务 episode 时间从 662 秒降到 181 秒。
- **[S11]** §3.4 表 4 后第 2 段 — “With this placement and a prefill batch of 512 instead of 64 tokens, the pruned model reaches 60 tokens per second, as many as the baseline on the PRO 6000, and an episode takes 274 seconds.” 支持：剪枝版在 32 GB RTX 5090 上配合专家缓存达到 60 token/s。
- **[S12]** §3.5 表 5 后第 1 段 — “Both versions succeed in 20 of 30 episodes, and most of their failures come from putting the ring on a peg (Table 5).” 支持：真实 UR7e 机械臂上剪枝版与基座成功率持平（20/30）。
- **[S13]** §3.5 表 5 后第 2 段 — “The two versions differ in how often they overthink, as the base model writes more than 100,000 tokens in 69 of 500 RoboTwin episodes and the pruned model in only 33.” 支持：剪枝版过度思考更少，但原因未知。
- **[S14]** §5 Limitations — “The RoboTwin tests use the same 50 tasks as the selection, in new scenes but not with new tasks. The real-robot test covers one model and three tasks, with ten episodes each.” 支持：论文自述局限：测试任务与选择任务相同，真实机器人覆盖有限。
- **[S15]** §5 Limitations — “We did not measure what the pruned models lose outside robot tasks, or whether they are less safe, as the deleted experts may focus on such tasks.” 支持：论文自述未测非机器人任务损失和安全性。
- **[S16]** §2.4 第 1 段 — “If this placement stayed fixed, 58 of the 240 selections per token would fall on experts in RAM. We therefore let it adapt while the model writes.” 支持：固定放置时每 token 240 次选择中 58 次落到 RAM，自适应缓存后降到 22 次。
- **[S17]** §3.2 表 1 后第 1 段 — “MiniMax and GLM then succeed in only 0 of 51 and 13 of 141 episodes, against 20 and 45 for their base models, so we stopped these two runs early.” 支持：MiniMax 和 GLM 保留 1/3 时崩溃，论文提前停止。
- **[S18]** §3.2 表 1 后第 2 段 — “On seeds 4–10 alone, DeepSeek goes from 57.1% to 54.3%, and the other models, Nemotron with a third of its experts and the rest with half, change by $-3.4$ to $+3.7$ points.” 支持：在未用于选择的新场景（seeds 4–10）上结果仍成立。

**论文自述局限**

- RoboTwin 测试用的是与选择相同的 50 个任务，只是新场景，不是新任务。
- 真实机器人测试只覆盖一个模型和三个任务，每个任务十次。
- 没有测量剪枝模型在机器人任务之外损失了什么。
- 没有测量剪枝模型是否更不安全——删掉的专家可能专注于谨慎性。

**建议后续验证**

- 在全新机器人任务（非 RoboTwin 50 任务）上验证剪枝专家的迁移性，尤其是换任务族后是否需要重新选择。
- 测量剪枝前后在通用语言基准上的表现，确认删除的专家是否主要承载非机器人能力。
- 设计安全性评测（如冲突场景、需要谨慎停止的任务），检验剪枝版是否因过度思考减少而更冒险。
- 补充三阶段等权 vs 简单计数的消融对照，量化等权设计的实际贡献。
- 在更多真实机器人平台和更多任务上重复验证，并报告失败模式分布。
- 测试不同量化精度（如 4-bit/8-bit）与剪枝叠加时的交互效应。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
