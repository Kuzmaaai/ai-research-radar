# RSIBench: Can AI Agents Improve Their Own Harnesses?

> 单篇精读 · SINGLE

**核心主张：**RSIBench 用留出任务检验智能体能否递归改进自身 harness，收益因模型而异。

- 作者：Yuxuan Zhang、Haoxiang Cao、Weicheng Gu、Weichu Xie、Hao Zhang、Yiwen Xie、Zhishang Xiang、Junwen Miao、Dingjie Song、Zining Huang、Liya Zhu、Jiarong Liang、Cong Wei、Rui-Jie Zhu、Ruoxi Ning、Haohang Huang、Xuan Lu、Wenlong Deng、Jingzhe Ding、Yifu Luo、Zehao Jin、Zelin Zhao、Hao Yu、Shukai Liu、Siwei Wu、Zhiheng Lyu、Jiajun Shi、Yu Wang、Yueyang Wang、Yuxuan Wu、Jingyuan Zhang、Han Zhou、Penghui Du、Xingwei Qu、Haodong Duan、Ziyang Wu、Cheng Luo、Jun Feng、Yuyu Zhang、Mohan Zhang、Xiaoyu Shen、Yaxin Du、Chengyi Yang、Zhiling Yan、Yuwen Li、Haotian Luo、Xian Wu、Jiajun Wu、Shaoyong Li、Yipeng Zhu、Zhengkang Guo、Tuney Zheng、Jian Yang、Yuhao Wu、Chenghua Lin、Ge Zhang、Dongfu Jiang、Ping Nie、Rui Meng、Wenhu Chen、Shen Yan、Kelsey R. Allen
- 机构：未注明
- 发布时间：2026-12-25
- 来源：arXiv preprint · cs.CL
- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.CL
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.41450v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

递归自我改进（RSI）的设想很直接：一个 AI 系统改进自己，改进后的版本再重复这个过程。论文把这条宏大路线落到一个可操作的近端环节——agent harness。harness 是模型之外的软件栈，负责模型如何查看状态、调用工具、验证输出，包括提示词、技能、控制循环、上下文管理和工具运行时。在模型权重固定时，只改这层软件栈就能明显影响准确率和成本。

为什么值得读：长程任务里工具输出、中间结果和失败记录会不断累积，把所有观察都塞进上下文并不现实；harness 可以把任务记录存到文件里，再按需把选中的记录传给模型，还决定如何调用工具、验证结果、把工作分给子智能体。因为 harness 本身是可编辑的代码库，智能体可以检查并修改这些选择背后的代码。这些修改又会改变智能体之后看到什么、怎么行动、怎么验证结果。

论文要回答三个问题：今天的智能体能否在每一轮都用修订后的 harness 去提出下一轮修订，从而形成递归循环？这些收益能否泛化到未见任务和其他领域？哪些 harness 改动真正有用，答案是否依赖模型？RSIBench 就是为这三个问题设计的实证测试台。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 agentic-ai 方向下的“harness 工程 + 递归自我改进评测”研究线。它不训练模型权重，而是让一个固定权重的语言模型智能体去修改自己使用的开源 Pi harness，并在修改后继续用新 harness 解题、提出下一轮修改。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 固定的基础模型 M、初始 Pi harness H0、50 个训练任务及其轨迹与分数、每轮预算 |
| 可编辑面 | Pi harness 的 18 个指定组件（提示词、技能、控制循环、上下文管理、工具运行时等） |
| 输出 | 经过最多五轮修订后的最终 harness H_T，以及它在 50 个留出任务上的分数 |
| 成功标准 | RSI lift = 最终 harness 的留出分数 − 初始 harness 的留出分数，大于 0 即视为一次成功运行 |
| 固定不变 | 模型权重、任务定义与划分、验证器、沙箱、权限、工具版本、预算上限 |

任务覆盖四个领域：Terminal、Environment Learning、Software Engineering（SWE）和 Science。100 个任务在每个领域内平均分成 50 个训练任务和 50 个留出测试任务。训练任务用于产生修订轨迹和筛选修订，留出任务的实例、轨迹和分数在修订过程中严格保留，只在流程结束后评估。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有工作只评估了这条循环的一部分。有的基准测试智能体改进程序、数据集或训练流程；有的研究测试智能体修订 harness。但三个问题仍未回答：当每个修订后的 harness 都被用来提出下一轮修订时，今天的智能体能否持续改进自己的 harness？收益能否泛化到未见任务和其他领域？哪些 harness 改动有用，答案是否依赖模型？

**前作/既有路线及其局限**

- RSI-Exam、RSIBench-Data、AI4AI-Bench 等基准测试智能体改进程序、数据集或训练流程，但不检验“修订后的 harness 参与产生下一轮修订”这一递归闭环。
- Self-Harness 让当前 harness 提出下一轮修订，但用留出分数检查回归后再接受编辑；RSIBench 只用训练任务指导筛选，从而能问“通过筛选的修订有多常在未参与决策的任务上提升性能”。
- Evo-Bench 编辑智能体代码和提示词，但用一个单独的、固定的 harness 来提出这些编辑；RSIBench 中同一个继承下来的 harness 同时管理任务执行和下一轮提案。
- Darwin Gödel Machine 评估对编码智能体自身代码的修改，并用修订后的智能体生成进一步修改；但它不把“harness 作为可编辑软件栈”与“留出任务泛化”分开测量。
- 记忆、技能、工作区类基准（Evo-Memory、MemoryArena、EvoAgentBench 等）研究持久记忆或技能，但不检验模型固定权重下 harness 代码的递归修订与跨领域迁移。

> **缺口一句话**
>
> 现有工作要么不形成“修订后的 harness 提出下一轮修订”的递归闭环，要么用留出分数参与筛选，要么用固定 harness 提修改；缺少一个只用训练任务筛选、在留出任务上测最终 harness、并覆盖多模型多领域的基准。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改 harness 而不是改权重？论文的推演是：RSI 的循环要求每个改进后的系统能产生进一步有用的改进。在模型权重固定时，harness 是模型之外唯一可编辑、且能显著影响准确率和成本的软件栈。它决定模型看到什么上下文、怎么调工具、怎么验证结果、怎么把工作分给子智能体。改这层代码，就能在不训练权重的情况下改变智能体在后续任务上的行为。

为什么强调“递归”而不是普通搜索？如果每一轮都用同一个初始 harness 提修改，那只是非递归搜索。RSIBench 的关键设计是：被接受的修订会替换当前 harness，下一轮解题和提出修订都用这个新 harness。这样，早期修订会同时作用于“解题”和“提下一轮修订”两侧。论文在 Environment Learning 上观察到 Kimi K3 第 1 轮加的提醒，在第 5 轮写修订时又回到它自己身上。

> **改动逻辑**
>
> 把“自我改进”拆成可测量的闭环：固定权重 → 用当前 harness 跑训练任务 → 用轨迹提修订 → 只用训练分数筛选 → 接受则继承、拒绝则保留 → 五轮后在留出任务上比较初始与最终 harness。这样既能测“能不能改”，也能测“改了是否泛化”。

> **借力点、代价与适用边界**
>
> 借力点：harness 是可编辑代码库，智能体能直接检查并修改 18 个组件；训练/留出分离让“筛选”和“泛化”成为两个可分别观察的量。代价：每轮要跑训练任务并评估候选，成本不低（Opus 5 每留出任务 294.30 美元）；筛选只看训练分数，可能接受不泛化的修订（GPT-5.5 在 Science 训练提升但留出损失 8.33 pp）。适用边界：结论针对固定权重、Pi harness、五轮、四个领域和七个模型；论文自述未隔离“提案者进化”与“非递归搜索”的贡献。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法的核心是一个五轮循环。每一轮，当前 harness 在训练任务上执行，产生轨迹；智能体查看这些轨迹（智能体消息、工具调用与输出、生成的代码和其他产物、对应任务分数），提出一个 harness 修订；固定规则检查修订是否合法、是否提升训练表现；接受则替换当前 harness，拒绝则保留原 harness。五轮结束后，在留出任务上分别评估初始 harness 和最终 harness。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 执行 | 当前 harness H_t、训练任务 | 轨迹 T_t（消息、工具调用与输出、产物、分数） |
| 修订 | H_t、T_t、历史提案与接受结果 L_t | 候选 harness H~_{t+1} |
| 筛选 | 候选 harness、H_t 的缓存训练分数 | 接受则 H_{t+1}=H~_{t+1}，否则 H_{t+1}=H_t |
| 最终评估 | H_0 与 H_T、留出任务 | RSI lift = S(H_T) − S(H_0) |

**操作步骤**

1. **执行训练任务**：用当前 harness H_t 在训练任务上运行，收集轨迹 T_t：智能体消息、工具调用与输出、生成的代码和其他产物，以及每个任务的验证器分数。
2. **提出修订**：智能体以 (H_t, T_t, L_t) 为条件，修改 Pi harness 的 18 个可编辑组件之一或多个，提出候选 harness H~_{t+1}。
3. **合法性检查**：验证所有编辑都在允许的文件面内，且修改后的智能体能干净启动。
4. **训练分数筛选**：将候选与 H_t 的缓存训练分数比较，只有同时满足三个条件才接受：提高平均分、至少改进两个任务、对当前 harness 已解决的任务不造成严重回归。
5. **继承或保留**：接受则 H_{t+1}=H~_{t+1}，拒绝则 H_{t+1}=H_t；无论哪种情况都更新日志 L_t 和剩余预算 B_t。
6. **留出评估**：五轮结束后，在相同的留出任务、验证器、重复次数和资源预算下评估 H_0 和 H_T，计算 RSI lift。

**公式**

```text
A_t = (M, H_t, L_t, B_t), H_t = (R_t, C_t); A_t → T_t → A~_{t+1} → A_{t+1}; Δ_RSI = S_{D_test}(H_T) − S_{D_test}(H_0)
```

**白话：**白话解释：第 t 轮的系统状态 A_t 由冻结模型 M、当前 harness H_t（资源 R_t 如提示词和技能，加源代码 C_t）、历史日志 L_t 和剩余预算 B_t 组成。每轮先执行得到轨迹 T_t，再修订得到候选 A~_{t+1}，最后筛选得到下一轮状态 A_{t+1}。RSI lift 是最终 harness 与初始 harness 在留出任务集 D_test 上的分数差，单位为百分点。

> **贯穿例子：Claude Opus 5 在 SWE 上的第 3 轮修订**
>
> 输入：Opus 5 用当前 Pi harness 跑 SWE 训练任务，轨迹显示有些 rollout 在还有预算时就提前停止，而同类任务的其他 rollout 通过了。修订：它修改 Coding Session 模块（agent-session.ts），在成功工具调用并正常停止后，允许 harness 重新打开会话一次，要求智能体列出原始需求并逐条检查代码或运行命令验证。筛选：该请求出现在 24 个训练 rollout 中的 16 个；训练通过数从 14/24 升到 15/24，两个任务改进、两个任务各损失一次通过，但没有触发严重回归否决，因此被接受。留出结果：在 8 个留出任务上，4 个增加通过、1 个减少、3 个不变，总通过数从 16/24 升到 19/24。具体到 Actionlint 任务，智能体在提交后收到复查请求，逐条检查需求时发现代码给完整版本号追加了冗余后缀，修正后重跑测试并通过。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：七个冻结基础模型（Claude Opus 5、Claude Opus 4.8、GPT-5.6-Sol、GPT-5.5、GLM-5.3、Kimi K3、DeepSeek V4 Pro），每个模型在四个领域各做一次五轮搜索，共 28 次运行。每个模型–领域对贡献一次五轮搜索。最终在 50 个留出任务上比较初始和最终 harness。

*表 2：五轮 Pi 演化在留出任务上的结果（最终分数，括号内为相对初始 harness 的百分点变化）*

| 模型 | 总体 | 成本/留出任务 | Terminal | Environment Learning | SWE | Science |
| --- | --- | --- | --- | --- | --- | --- |
| Claude Opus 5 | 44.75 (+8.33) | $294.30 | 42.22 (+8.89) | 38.05 (+3.32) | 79.17 (+12.50) | 33.33 (+11.11) |
| Kimi K3 | 28.29 (+7.05) | $57.74 | 20.00 (0.00) | 20.98 (+10.17) | 58.33 (+8.33) | 27.78 (+11.11) |
| GLM-5.3 | 34.74 (+3.44) | $146.77 | 35.56 (0.00) | 22.46 (+7.02) | 58.33 (0.00) | 33.33 (+5.56) |
| DeepSeek V4 Pro | 34.56 (+2.67) | $26.71 | 42.22 (+8.89) | 21.86 (0.00) | 50.00 (0.00) | 30.56 (0.00) |
| Claude Opus 4.8 | 35.61 (+2.44) | $154.12 | 28.89 (0.00) | 29.82 (−0.76) | 70.83 (0.00) | 27.78 (+11.11) |
| GPT-5.6-Sol | 33.17 (+1.78) | $61.82 | 53.33 (+2.22) | 26.12 (−0.74) | 54.17 (+4.17) | 2.78 (+2.78) |
| GPT-5.5 | 29.91 (+0.55) | $103.72 | 46.67 (+4.44) | 26.38 (−0.40) | 45.83 (+8.33) | 2.78 (−8.33) |

数字解读：七个模型在 50 个留出任务上都得到正的总体 RSI lift，模型间平均为 +3.75 pp；对七个模型重采样得到的 95% bootstrap 区间为 +1.93 到 +5.80 pp。Claude Opus 5 提升最大（36.42→44.75，+8.33 pp），也是唯一在四个领域都提升的模型。Kimi K3 提升 7.05 pp，成本每留出任务 57.74 美元；Opus 5 成本 294.30 美元。DeepSeek V4 Pro 的 +2.67 pp 全部来自 Terminal。初始留出分数与 RSI lift 的秩相关很弱（Spearman ρ=−0.018，p=0.929）：高起点不排除大提升，弱基线也不可靠地找到提升。

> **读数字前先看条件**
>
> 表 2 每个模型–领域格只来自一次五轮搜索轨迹，是观测到的点估计，不是多次搜索的期望；总体分数聚合了四个领域演化出的 harness。每个领域只有 8–15 个留出任务，SWE 一个通过对应总体 0.67 pp，小差异不是稳定排名。Opus 5 的 Terminal 初始分数在主运行中是 33.33，在独立运行中是 46.67–66.67，说明基线本身有运行间方差。成本包含搜索和评估，使用记录费用和估计。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“七个模型总体 lift 均为正、Opus 5 最高且唯一四领域全提升”；S2 支持“初始分数与 lift 秩相关很弱”；S3 支持“GPT-5.5 训练提升但留出损失、跨领域迁移因源–目标对而异”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **单面限制：Prompt** ｜ 状态：已报告
  - 设置：四个模型在相同 Terminal 任务上，五轮内只允许编辑 Prompt 一个面
  - 结果：Opus 5 +15.56 pp，DeepSeek V4 Pro −4.44 pp，GPT-5.6-Sol 和 GLM-5.3 为 0.00
  - 判断：同一可编辑面在不同模型上方向相反，说明有效 harness 面依赖模型
- **单面限制：Agent Loop** ｜ 状态：已报告
  - 设置：同上，只允许编辑 Agent Loop
  - 结果：GLM-5.3 +8.89 pp，Opus 5 −6.67 pp，GPT-5.6-Sol 和 DeepSeek V4 Pro 为 0.00
  - 判断：Agent Loop 对 GLM-5.3 有效，对 Opus 5 有害
- **单面限制：Tool Runtime / Observation / Context + Extension / Compaction / Skills + Skill Loader / Hooks** ｜ 状态：已报告
  - 设置：同上，每次只允许编辑其中一个面
  - 结果：DeepSeek V4 Pro 在 Tool Runtime 和 Observation 各 +6.67 pp，在 Context + Extension −13.33 pp；GLM-5.3 在 Skills + Skill Loader +13.33 pp，其余三模型在该面各 −2.22 pp；GPT-5.6-Sol 在 Compaction 和 Hooks 各 +2.22 pp；Opus 5 在 Observation +4.44 pp，在 Context + Extension、Compaction、Hooks 各 −6.67 pp
  - 判断：没有任何单一面对四个模型都有帮助；一个模型的最佳面可能伤害另一个模型
- **按编辑模块分组的运行分析** ｜ 状态：已报告
  - 设置：将 28 次主运行按接受修订所改模块的完整集合分组
  - 结果：9 次运行只改 Agent Loop、Coding Session 或 Tool Runtime，全部在留出任务上提升，平均 +8.14 pp；6 次只改 Prompt 或 Prompt Loader，4 次提升，平均 +1.87 pp
  - 判断：执行控制类模块的接受修订与更一致的留出提升相关，纯提示词修订较弱
- **30 轮长程搜索** ｜ 状态：已报告
  - 设置：两个 30 轮 Terminal 运行，独立于五轮实验初始化，任务、每轮预算和训练门控相同
  - 结果：两个运行的最后 26 轮都没有接受修订；GPT-5.6-Sol 在第 3、4 轮接受修订，训练分从 71.11% 升到 80.00%，留出分从 48.89 升到 53.33（+4.44 pp）；Opus 5 全程保留初始 harness，留出 66.67；成本分别为 937 和 1,319 美元
  - 判断：在现有提案和门控规则下，训练表现已高时继续加轮次会停滞，缓存阈值和严格回归否决阻止了后续候选
- **跨领域迁移** ｜ 状态：已报告
  - 设置：三个模型在四个源领域各演化五轮，再在四个目标领域评估，不进一步修订
  - 结果：Opus 5 平均 +5.00 pp（6 增 4 降 2 平），GPT-5.6-Sol −0.89 pp，GPT-5.5 −0.53 pp；去掉 Opus 5 的 Terminal 目标行后，其平均从 +5.00 变为 −0.25 pp
  - 判断：跨领域迁移不均衡且很少平均为正，聚合均值对共享目标基线敏感
- **固定 H0 提案者对照（隔离提案者进化）** ｜ 状态：未报告
  - 设置：需要一个固定初始 harness 的提案者对照，或对中间检查点做留出评估
  - 结果：材料未报告该对照实验
  - 判断：论文自述无法把提案者进化与非递归搜索的贡献分开
- **多次独立搜索的重复性** ｜ 状态：未报告
  - 设置：对同一模型–领域对做多次独立五轮搜索，估计 RSI lift 的分布
  - 结果：材料未报告多次搜索的重复实验；表 2 每个模型–领域对只有一次搜索
  - 判断：论文自述固定 harness 分数不能确定新搜索会多一致地改进 harness
- **候选与重新评估的现任 harness 比较** ｜ 状态：未报告
  - 设置：每轮重新评估现任 harness 的训练分数，而不是使用缓存分数
  - 结果：材料未报告该实验；论文指出缓存训练分数可能在没有重新评估现任的情况下阻碍后续接受
  - 判断：门控停滞的一个可能原因未被实验隔离
- **harness 演化与权重更新的匹配预算比较** ｜ 状态：未报告
  - 设置：在匹配预算下比较 harness 演化和权重更新带来的留出收益
  - 结果：论文只做了成本估算比较（表 18），未做匹配预算下的收益对照实验
  - 判断：论文自述这是未来工作

分析：消融和分析指向三个结论。第一，执行控制类改动（Agent Loop、Coding Session、Tool Runtime）与更一致的留出提升相关，而纯提示词改动较弱；论文在轨迹分析中观察到，强制重试或重跑测试的具体控制流守卫伴随留出提升，而开放式验证提示把检查规则留给智能体，可能通过训练门控却不迁移。第二，有效 harness 面依赖模型：同一个 Prompt 面让 Opus 5 提升 15.56 pp、让 DeepSeek V4 Pro 损失 4.44 pp；模型在无限制搜索中花编辑的地方，不总是它留出收益最大的面（例如没有模型在无限制 Terminal 运行中编辑 Observation，但 Observation-only 运行给 DeepSeek V4 Pro 最佳提升之一）。第三，递归闭环确实在发生：28 次运行中 8 次在早期修订基础上又有至少一次接受修订，其中 7 次在留出任务上提升；第 5 轮接受的 5 个修订中有 4 个来自已经在用修订后 harness 的智能体。但 30 轮实验显示，在现有门控下继续加轮次会停滞。

**论文自述局限**

- 归因：没有固定 H0 提案者对照，也没有对中间检查点做留出评估，因此结果不能把提案者进化与非递归搜索分开。
- 搜索与评估方差：表 2 每个模型–领域对只有一次五轮搜索，总体聚合四个领域演化出的 harness；固定 harness 分数不能确定新搜索会多一致地改进 harness。
- 小样本与基线方差：每个领域只有 8–15 个留出任务（SWE 一个通过对应总体 0.67 pp），小差异不是稳定排名；Opus 5 的 Terminal 初始分数在主运行中是 33.33，在独立运行中是 46.67–66.67。
- 缓存训练分数可能在没有重新评估现任 harness 的情况下阻碍后续接受。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在固定权重、五轮、Pi harness 的设定下，七个模型在 50 个留出任务上都得到正的总体 RSI lift 点估计，范围 +0.55 到 +8.33 pp，模型间平均 +3.75 pp。
- Claude Opus 5 提升最大（+8.33 pp），也是唯一在四个领域都提升的模型；Kimi K3 提升 7.05 pp。
- 初始留出分数与 RSI lift 的秩相关很弱（Spearman ρ=−0.018，p=0.929），自我改进表现与初始任务能力是分开的。
- 训练筛选的修订不总是泛化到留出任务：GPT-5.5 在 Science 训练提升但留出损失 8.33 pp；跨领域迁移不均衡且很少平均为正。
- 执行控制类模块的接受修订与更一致的留出提升相关（9 次运行全部提升，平均 +8.14 pp），纯提示词修订较弱（6 次中 4 次提升，平均 +1.87 pp）。
- 递归闭环在发生：8 次运行在早期修订基础上又有接受修订，其中 7 次留出提升；但 30 轮运行的最后 26 轮没有接受修订。

**结论成立的条件**

- 模型权重固定，只改 Pi harness 的 18 个指定组件；任务定义、验证器、沙箱、权限、工具版本和预算固定。
- 筛选只用训练任务分数，留出任务严格保留到五轮结束后评估。
- 每个模型–领域对只有一次五轮搜索，结果是点估计而非多次搜索的期望；每个领域 8–15 个留出任务，小差异不稳定。
- 结论针对七个特定模型和四个领域；跨领域迁移的聚合均值对共享目标基线敏感。

**仍不确定或未覆盖的部分**

- 没有固定 H0 提案者对照或中间检查点留出评估，无法隔离提案者进化与非递归搜索的贡献。
- 没有多次独立搜索的重复实验，无法确定新搜索会多一致地改进 harness。
- 没有在每轮重新评估现任 harness 的训练分数，缓存阈值对停滞的影响未被实验隔离。
- 没有在匹配预算下比较 harness 演化与权重更新的留出收益；成本比较只是估算。
- 没有报告 30 轮实验之外的更长程行为，也没有报告除 Pi 之外的生产 harness 的完整五轮演化结果（Codex 只给了共享资源模块的单独运行）。

> **带走一句话**
>
> RSIBench 表明固定权重下智能体确实能通过改 harness 获得留出任务上的正收益，但收益因模型和领域而异、筛选不保证泛化，且现有门控在训练表现高时会停滞——递归自我改进的“能不能”和“稳不稳”是两回事。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.1 表 2 后第 1 段 — “All seven models obtain positive task-weighted RSI lift on the 50 held-out tasks after five rounds of harness revision (Table 2).” 支持：七个模型在五轮后都得到正的总体留出 RSI lift
- **[S2]** §4.1 表 2 后第 3 段 — “Across the 28 model–domain runs, the initial held-out score has little rank correlation with RSI lift (Spearman $\rho=-0.018$ , two-sided $p=0.929$ , Figure 6).” 支持：初始留出分数与 RSI lift 秩相关很弱
- **[S3]** 摘要 — “However, for GPT-5.5, the overall gain is small (+0.55 pp) and uneven: it improves on Science training tasks but loses 8.33 pp on held-out tasks” 支持：训练筛选的修订不总是泛化到留出任务
- **[S4]** §3.1 公式 (2) 后段落 — “accepted only if they raise the mean score, improve at least two tasks, and cause no severe regression on previously solved tasks” 支持：训练门控的三个接受条件
- **[S5]** §3.3 公式 (4) — “$\Delta_{\mathrm{RSI}}=S_{D_{\mathrm{test}}}(H_{T})-S_{D_{\mathrm{test}}}(H_{0}).$” 支持：RSI lift 的定义
- **[S6]** §4.1 表 2 后第 2 段 — “Claude Opus 5 gains the most ( $36.42\rightarrow 44.75$ , $+8.33$ pp) and is the only model to improve in all four domains.” 支持：Opus 5 提升最大且唯一四领域全提升
- **[S7]** §4.1 表 2 后第 2 段 — “The cost per held-out task averages $57.74 for Kimi K3 and $294.30 for Opus 5.” 支持：成本因模型而异
- **[S8]** §4.1 “Successive revisions” 第 1 段 — “The training gate accepts 32 revisions in 140 rounds (22.9%). Of these, 21 are the first in their run and 11 build on an earlier revision” 支持：接受率与递归修订次数
- **[S9]** §4.1 “Successive revisions” 第 3 段 — “Across domains, 16 of the 21 runs with an accepted revision improve on held-out tasks. This includes seven of the eight runs with multiple acceptances.” 支持：有接受修订的运行多数在留出任务上提升，多次接受者 7/8 提升
- **[S10]** §4.2 “Reopening a completed task” 第 2 段 — “On the eight held-out tasks, four gain passes, one loses passes, and three stay unchanged, bringing the total from $16/24$ to $19/24$” 支持：Opus 5 的 Coding Session 修订在留出 SWE 任务上提升
- **[S11]** §4.2 “Choosing what to verify” 第 2 段 — “Held-out passes fall from $4/36$ to $1/36$ .” 支持：GPT-5.5 的提示词修订通过训练门控但留出下降
- **[S12]** §4.3 第 2 段 — “Across the 12 directed transfers, Claude Opus 5 gains $5.00$ pp on average (Table 11), with six gains, four declines, and two ties.” 支持：跨领域迁移不均衡
- **[S13]** §4.3 第 2 段 — “Their mean changes are $-0.89$ and $-0.53$ pp, respectively.” 支持：GPT-5.6-Sol 和 GPT-5.5 的平均跨领域迁移为负
- **[S14]** §4.3 第 4 段 — “omitting the three Terminal-targeted cells shifts Opus 5’s mean off-diagonal change from $+5.00$ pp to $-0.25$ pp” 支持：跨领域聚合均值对共享目标基线敏感
- **[S15]** §4.4 第 2 段 — “In nine runs, all accepted edits are confined to Agent Loop, Coding Session, or Tool Runtime. All nine improve on held-out tasks (mean $+8.14$ pp).” 支持：执行控制类模块修订与更一致的留出提升相关
- **[S16]** §4.4 第 2 段 — “In six runs, the edits are confined to Prompt or Prompt Loader. Four improve, with a mean lift of $+1.87$ pp across all six.” 支持：纯提示词修订的留出提升较弱
- **[S17]** §4.4 表 3 后第 1 段 — “Prompt yields the largest gain for Opus 5 ( $+15.56$ pp) and a loss for DeepSeek V4 Pro ( $-4.44$ pp).” 支持：同一可编辑面在不同模型上方向相反
- **[S18]** §4.4 表 3 后第 1 段 — “No single surface helps across all four models; the module that delivers one model’s best gain can hurt another.” 支持：有效 harness 面依赖模型
- **[S19]** §4.5 第 1 段 — “In both 30-round Terminal runs, the last 26 rounds produce no accepted revision.” 支持：30 轮运行在后期停滞
- **[S20]** §4.5 第 3 段 — “Simply running more rounds under the current proposal and gating rules stalls once training performance is already high” 支持：现有门控在训练表现高时阻止后续接受
- **[S21]** §6 Limitations “Attribution” — “Without a fixed- $H_{0}$ proposer control or held-out evaluation of intermediate checkpoints, our results do not isolate proposer evolution from non-recursive search.” 支持：论文自述无法隔离提案者进化与非递归搜索
- **[S22]** §6 Limitations “Search and evaluation variability” — “Table 2 reflects one five-round search per model–domain pair, and Overall aggregates four domain-evolved harnesses.” 支持：表 2 是单次搜索点估计
- **[S23]** §6 Limitations “Search and evaluation variability” — “Opus 5’s initial Terminal score is $33.33$ in the main run versus $46.67$ – $66.67$ in independent runs (Table 12).” 支持：基线存在运行间方差
- **[S24]** §6 Limitations “Search and evaluation variability” — “Cached training scores can also impede later acceptances without incumbent re-evaluation.” 支持：缓存训练分数可能阻碍后续接受
- **[S25]** §4.1 表 2 后第 1 段 — “Mean RSI lift across models is $+3.75$ pp. Resampling the seven models with all four runs per model gives a central 95% bootstrap range of $+1.93$ to $+5.80$ pp for the mean” 支持：模型间平均 lift 与 bootstrap 区间
- **[S26]** §4.1 “Comparison with a production harness” 第 1 段 — “Weighted across all 50 held-out tasks, however, evolved Pi trails frozen Codex by $0.95$ pp ( $33.17$ vs. $34.12$ ) because of the Environment Learning deficit.” 支持：演化后的 Pi 在总体留出分数上略低于冻结 Codex
- **[S27]** §4.2 “Revising under an inherited rule” 第 1 段 — “In this run, the inherited rule acts on both sides of the loop, shaping how the agent verifies its own later proposals as well as how it solves tasks.” 支持：继承的修订同时作用于解题和提案两侧
- **[S28]** §4.6 第 2 段 — “Five rounds cost $1,369 and yield a task-weighted held-out gain of $2.90$ pp. Assuming 300B active parameters, we estimate the weight update alone at $1,401.” 支持：harness 演化与权重更新的成本估算比较

**论文自述局限**

- 归因：没有固定 H0 提案者对照，也没有对中间检查点做留出评估，因此结果不能把提案者进化与非递归搜索分开。
- 搜索与评估方差：表 2 每个模型–领域对只有一次五轮搜索，总体聚合四个领域演化出的 harness；固定 harness 分数不能确定新搜索会多一致地改进 harness。
- 小样本与基线方差：每个领域只有 8–15 个留出任务（SWE 一个通过对应总体 0.67 pp），小差异不是稳定排名；Opus 5 的 Terminal 初始分数在主运行中是 33.33，在独立运行中是 46.67–66.67。
- 缓存训练分数可能在没有重新评估现任 harness 的情况下阻碍后续接受。

**建议后续验证**

- 对同一模型–领域对做多次独立五轮搜索，报告 RSI lift 的分布而非单次点估计。
- 加入固定 H0 提案者对照，或对中间检查点做留出评估，以隔离提案者进化与非递归搜索的贡献。
- 在每轮重新评估现任 harness 的训练分数，检验缓存阈值对 30 轮停滞的影响。
- 在匹配预算下比较 harness 演化与权重更新的留出收益，而不仅是成本估算。
- 扩大每个领域的留出任务数，降低单次通过对应的百分点粒度，检验小差异的稳定性。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41450/fig-01.png)

*图 1：Figure 1: Left: comparison of three paradigms. In RSIBench , the revised harness helps produce its next revision. Middle: a conceptual illustration of splitting an overloaded context among subagents (top; Section 4.2 analyzes concrete empirical revisions from the main runs). The curves show training scores on 15 Terminal tasks for the two main runs with a full candidate evaluation in every round (bottom). R0 shows the initial score. R1–R5 show each candidate’s score, including rejected candidates. Right: held-out RSI lift versus cost per test task for seven models (top); four evaluation domains with separate training and held-out tasks (bottom). ｜ 出处：https://arxiv.org/html/2612.41450v1/asset01.png*

![（Uncaptioned image）](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41450/fig-02.png)

*图 2：Table 2: Five-round Pi evolution on held-out tasks. Overall and domain columns report final scores; parentheses give percentage-point changes (RSI lift) from each model’s initial Pi harness $H_{0}$ (teal gains, red losses, black no change). Overall averages the 50 held-out tasks. Cost includes search and evaluation per held-out task, using recorded charges and estimates (Appendix C.2 ). Bold and highlighted cells mark the best value in each column (highest final score, lowest cost). ｜ 出处：https://arxiv.org/html/2612.41450v1/asset03.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41450/fig-03.png)

*图 3：Figure 3: An accepted Claude Opus 5 Coding Session revision from the main SWE run ( exp-07 , round 3). (A) The meta-agent compares mixed-outcome training rollouts that stop early with unused budget against passing siblings and adds a guarded (10–40 min) one-shot pre-finish review to agent-session.ts . (B) On actionlint-action-pinning-lint ( repeat_01 ), the baseline exits after its first commit and fails one test ( 199/200 ); the revised harness injects the review pass after the initial commit ( 6d18c6f ), during which the agent catches and fixes a version-suggestion bug ( v1.0.2.0.0 $\rightarrow$ v1.0.2 ), re-verifies clauses, commits 18de016 , and passes (task $1/3\rightarrow 3/3$ ; held-out SWE $16/24\rightarrow 19/24$ ). ｜ 出处：https://arxiv.org/html/2612.41450v1/asset08.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41450/fig-04.png)

*图 4：Figure 4: Cross-domain transfer after five rounds of harness evolution. Columns denote the evolution domain and rows the held-out test domain. Each cell reports the test score (%) and the change from the corresponding main run’s initial Pi score in percentage points. Each row uses one baseline for all four cells. Blue indicates gains and red indicates losses. Outlined diagonal cells correspond to in-domain evolution. ｜ 出处：https://arxiv.org/html/2612.41450v1/asset09.png*

![（Uncaptioned image）](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41450/fig-05.png)

*图 5：Table 3: Terminal single-surface results after five training-selected rounds. Values are paired within-run held-out RSI lifts ( $S(H_{5})-S(H_{0})$ , in percentage points) relative to each run’s own initial harness $H_{0}$ (teal gains, red losses, black no change). Runs with no accepted revision or with unchanged held-out score are reported as $0.00$ . Bold and highlighted cells mark the highest lift in each column. Full initial and final scores appear in Table 12 in Appendix D.5 . ｜ 出处：https://arxiv.org/html/2612.41450v1/asset07.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41450/fig-06.png)

*图 6：Figure 7: Module edits and acceptance across all 28 main runs (140 scheduled rounds). (a) Accepted/edited rounds per model and module across all 140 rounds; shading encodes total edits, and the bottom row reports accepted rounds per model out of 20. (b) Exact row sums from (a), showing module-level acceptance rates across all 11 touched registered modules (seven zero-edit modules are omitted). ｜ 出处：https://arxiv.org/html/2612.41450v1/asset11.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
