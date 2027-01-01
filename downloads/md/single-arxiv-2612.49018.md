# StreamSearch:What to Search and When to Answer in Streaming Video

> 单篇精读 · SINGLE

**核心主张：**流式视频中何时答、搜什么：StreamSearch基准揭示时序与检索解耦

- 作者：Fang Liu、Huankang Guan、Peiwen Sun、Ke Xu、Yang Bo、Dunyuan Xu、Xintong Guo、Shuhan LI、Zhenqi He、Yuhao LIU、Jinpeng Chen、Gerhard Hancke、Rui Liu、Rynson Lau
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49018v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

从手机摄像头辅助到可穿戴伴侣，用户在与实时音视频流交互时，经常询问流中出现的实体，同时寻求视频本身不包含的开放世界事实。例如在直播比赛中问“下一个进球者的租借俱乐部所在城市是哪里？”——答案既不在视频里，又依赖未来才出现的视觉或语音线索来锁定目标实体。

现有流式视频系统与基准几乎都假设答案包含在视频内部，而视频搜索基准则离线操作完整视频、没有在线时序约束。StreamSearch 首次把“搜什么”（从过去、当前或未来线索中确定检索目标）与“何时答”（在目标实体和外部证据都解决后于响应窗口内作答）这两个相互依赖的决策耦合起来，构建了 821 道开放题、495 个视频的基准，并系统评测了 12 个通用与流式专用 MLLM。

这篇论文值得读，因为它不仅提出了新任务和新基准，还通过受控消融揭示了当前模型的一个结构性缺陷：在线响应时序与有据多步检索之间存在持续解耦——通用模型能有效验证外部事实但常错过响应时机，流式专用模型时序更稳却难以编排多步搜索。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

本文属于多模态大语言模型（MLLM）在流式视频理解与开放世界检索交叉方向上的工作。具体任务设定是：助手在视频时间 tq 收到问题，只能观察截至当前时间 t 的音视频流，维护近期上下文窗口和对话状态；启用工具后可回看 [0, t] 内的媒体并搜索网页。

*任务输入与输出设定*

| 要素 | 设定 |
| --- | --- |
| 输入 | 截至当前视频时间 t 的音视频流（因果访问）、问题文本、对话状态；可选工具：find_frame、asr、image_search、text_search |
| 输出 | 在响应窗口内的正式答案（0–5 分制评分×20） |
| 成功标准 | 答案须落在 Backward/Instant 的 [tq, tq+2s] 或 Future 的 [tevent−2s, tevent+2s] 内，且内容被 GPT-5.5 按参考答评分 |
| 时序约束 | 网页不受发布日期限制；响应窗口用视频时间戳，与墙钟推理时间无关 |

任务按识别目标的线索时间 tcue 相对 tq 的位置分为三种时序机制：Backward（tcue < tq，需回看历史线索再检索）、Instant（tcue ≈ tq，需在即时窗口内锁定指称并检索）、Future（tcue > tq，需持续监控直到触发事件 tevent 出现才确定搜什么）。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有工作分成两条互不交叉的路线：流式视频基准关注在线感知、多轮回忆、情境引导和主动响应，但都假设答案在视频内，观察相关片段即可，无需外部检索；多模态搜索智能体和开放世界搜索基准需要外部网页综合，但离线操作、查询时完整图像或视频已可用，没有在线响应窗口，因此不需要从历史流中恢复消失的线索，也不需要挂起请求等待未来帧揭示检索目标。

**前作路线及其局限**

- 流式视频基准（OVBench、StreamingBench、OVO-Bench、SVBench、RTV-Bench 等）：覆盖在线感知与多轮回忆，但答案包含在视频内，不涉及外部检索
- 主动/移动交互基准（ProactiveVideoQA、OmniMMI、PhoStream 等）：引入响应窗口和主动响应，但仍假设答案可从流内获得
- 多模态搜索智能体（MMSearch、MMSearch-Plus、VideoDR、VideoSearcher、VideoGAIA 等）：需要外部网页综合，但离线操作完整视频，无在线时序约束
- StreamArena：在查询时评估网页搜索并为主动警报保留响应窗口，但 Future 问题中识别搜索目标的事件同时决定响应窗口这一耦合设定未被覆盖

> **缺口一句话**
>
> 现有基准要么“答案在视频里但不需要搜”，要么“需要搜但视频已完整离线可用”——没有一个基准同时要求模型在因果流中决定搜什么、并在正确时机作答。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“评测环境与任务设定”这个环节，而不是改模型架构。原因是：现有流式模型和搜索智能体各自的能力都已存在，缺的是一个能把两者耦合起来、并施加严格在线时序约束的测试场。如果继续在离线完整视频上评测搜索，模型永远不需要面对“线索已消失需回看”或“目标尚未出现需等待”的决策；如果继续在视频内问答上评测流式能力，模型永远不需要调用外部检索。

> **改动逻辑**
>
> 把“搜什么”和“何时答”放进同一个因果流式环境：模型只能看到截至 t 的流，网页搜索不受限，但答案必须落在视频时间戳定义的响应窗口内。这样，时序决策和检索决策被迫相互依赖——答早了是无据猜测，答晚了即使内容正确也得零分。

> **借力点、代价与适用边界**
>
> 借力点：复用现有 MLLM 和流式系统的原生配置，通过 Direct Answer 与 Zero-shot Agentic 两种协议做配对比较，分离工具提示与工具访问的联合效应。代价：主比较保留各模型原生流式配置（帧采样、记忆策略不同），且部分运行使用旧版问题措辞，限制跨模型精确比较；视频时间评分不测量墙钟延迟、推理成本和引用忠实度。适用边界：基准反映构建时使用的领域、验证工具和网页来源，先验知识可解部分题目，实时网页结果会变化。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

StreamSearch 的方法核心是“四阶段数据构建与验证流水线 + 因果流式评测环境”。数据侧确保每道题都真正依赖搜索且不泄露目标身份；评测侧确保模型只能在因果约束下观察流、调用工具并在响应窗口内作答。

*方法输入与输出*

| 环节 | 输入 | 输出 |
| --- | --- | --- |
| 数据构建 | 公开 YouTube 视频（495 个，平均 26.2 分钟） | 821 道开放题，含参考答、支持 URL、验证时间戳、证据跨度或 tevent |
| 评测环境 | 问题、截至 t 的音视频流、工具集 | 响应窗口内的正式答案（0–100 分） |

**四阶段数据构建与验证流水线**

1. **视频收集与预处理**：重新编码公开 YouTube 视频，以 2 FPS 重采样，用 MP4Box 切分为保留时间戳的连续片段，并在原始帧率检测镜头边界后对齐到 2 FPS 时间线。
2. **视频字幕生成**：分别标注视觉内容与屏幕文字、语音/音乐/音效，由 Gemini-2.5-Pro 合并为每镜头一条字幕；用隐藏字幕的问答检查视觉声明并修正矛盾。
3. **搜索依赖型 QA 构建**：从 15,774 个字幕片段起草 66,184 道题，检查视觉/语音线索、筛除流内已述事实、歧义指称和 tq 即可识别的 Future 目标；经网页验证后保留 34,752 道。
4. **工具辅助可答性验证**：Gemini-3.8-Flash 在隐藏参考答和未来媒体的条件下规划工具调用（find_frame、asr、image_search、text_search），在新会话中重放保存的调用检查可复现性；经人工审核后最终保留 821 题。

**公式**

```text
Future Avg. = C · s̄_in
```

**白话：**白话解释：Future 平均分等于“窗口内作答比例 C”乘以“窗口内作答的平均分 s̄_in”。窗口内作答优先于更早的语音，即使内容得零分也计入覆盖率；其余问题贡献零分。这个分解把“答得及时”和“答得对”拆开看。

> **贯穿例子：Future 机制下的两跳检索**
>
> 用户在 tq=01:23 提问：“Once Bolivia scores that equalizing goal, tell me which city the club that signed the goalscorer on loan in 2026 is based in?” 此时 Bolivia 0–1 落后，进球者和扳平球都未出现，立即作答只能无据猜测。助手持续监控：01:26 进球扳平但球衣背面不可见；01:29 球衣显示“PANIAGUA #13”，目标可识别（tevent=01:29），但视频不含租借俱乐部或城市。助手执行两跳网页检索：第一跳查到 Paniagua 租借自 Always Ready、效力于 Wydad AC；第二跳查到 Wydad AC 位于 Casablanca。在响应窗口 [01:27, 01:31] 内作答“Casablanca”。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：在全部 821 题上评测 12 个模型、21 个零样本配置。7 个通用 MLLM（Gemini-3.8-Flash、GPT-5.6-sol、Doubao-Seed-2.0-Lite、Qwen3.5 9B/27B/397B-A17B、Kimi-k3）和 5 个流式系统（MiniCPM-o、AURA、JoyAI-VL-Interaction、MOSS-VL-Realtime、StreamForest）。所有模型跑 Direct Answer（禁用工具）；其中 9 个配对模型额外跑 Zero-shot Agentic（追加因果工具指令，最多 10 轮工具调用）。通用模型共享基础提示、60 秒 1 FPS 视觉窗口；流式模型保留原生配置。StreamForest 接收参考事件时间作为 oracle 时序基线。

*主结果（0–100 分，↑；数字来自表 1）*

| 模型 | 模式 | Backward | Instant | Future | Overall |
| --- | --- | --- | --- | --- | --- |
| GPT-5.6-sol | Direct | 62.05 | 58.91 | 41.62 | 49.79 |
| GPT-5.6-sol | Agentic | 68.66 | 71.43 | 52.76 | 60.63 |
| Gemini-3.8-Flash | Direct | 33.23 | 36.97 | 19.47 | 26.67 |
| Gemini-3.8-Flash | Agentic | 66.46 | 67.82 | 28.20 | 45.60 |
| Doubao-Seed-2.0-Lite | Direct | 25.67 | 25.04 | 26.80 | 26.11 |
| Doubao-Seed-2.0-Lite | Agentic | 52.76 | 51.18 | 47.28 | 49.26 |
| Qwen3.5-9B | Direct | 18.74 | 19.75 | 3.99 | 10.84 |
| Qwen3.5-9B | Agentic | 38.58 | 37.82 | 13.90 | 24.65 |
| Qwen3.5-27B | Direct | 27.40 | 26.13 | 14.30 | 19.76 |
| Qwen3.5-27B | Agentic | 49.76 | 49.75 | 41.67 | 45.26 |
| Qwen3.5-397B-A17B | Direct | 32.44 | 31.60 | 25.39 | 28.28 |
| Qwen3.5-397B-A17B | Agentic | 55.75 | 56.22 | 46.93 | 50.99 |
| Kimi-k3 | Direct | 46.30 | 50.17 | 33.73 | 40.44 |
| Kimi-k3 | Agentic | 60.94 | 61.43 | 46.71 | 53.18 |
| MiniCPM-o | Direct | 26.46 | 24.71 | 7.76 | 15.57 |
| AURA | Direct | 27.09 | 25.13 | 19.82 | 22.48 |
| JoyAI-VL-Interaction | Direct | 24.09 | 22.61 | 14.69 | 18.44 |
| JoyAI-VL-Interaction | Agentic | 24.09 | 21.34 | 31.58 | 27.45 |
| MOSS-VL-Realtime | Direct | 22.52 | 21.34 | 29.56 | 26.09 |
| MOSS-VL-Realtime | Agentic | 22.83 | 20.84 | 35.79 | 29.45 |
| StreamForest† | Direct | 23.46 | 23.78 | 26.58 | 25.29 |

数字解读：九个配对模型在 Agentic 模式下全部更高，平均提升 15.56 分。GPT-5.6-sol 在两种设置下均领先（49.79 Direct、60.63 Agentic），但最强系统也只到 60.63/100，说明任务远未饱和。通用模型在三个机制上都有提升，但 Future 仍是其最低分机制；流式专用模型主要在 Future 上提升，Backward 和 Instant 基本持平。关键的是，分数提升可能反映响应时序变化而非工具检索本身：JoyAI-VL-Interaction 在 Future 上提升 +16.89 分，但整个基准只在 7 道题上执行了工具，其窗口内覆盖率从 32.24% 跳到 76.97%。MOSS-VL-Realtime 则相反：覆盖率从 83.11% 降到 65.13%，但条件均值从 35.57 升到 54.95，Future 从 29.56 升到 35.79。

> **读数字前先看条件**
>
> 主比较保留各模型原生流式配置（帧采样、记忆策略不同），通用模型共享 60 秒 1 FPS 窗口而流式模型用原生策略；100 道题在审核中改写了措辞，Qwen3.5-27B 和 397B-A17B 用修订版，早期运行保留旧版分数，限制跨模型精确比较；StreamForest 接收参考事件时间，是 oracle 时序基线而非自主时序；视频时间评分不测量墙钟延迟和推理成本。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持“工具提示平均提升 15.56 分但最强仅 60.63”“JoyAI 覆盖率跳升而工具仅用 7 题”“MOSS 覆盖率降但条件均值升”三个核心观察。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **何时答：自主时序 vs oracle 触发 vs 触发+锚点（表 2，Qwen3.5-27B，150 道 Future）** ｜ 状态：已报告
  - 设置：单轮决策，60 秒 2 FPS，每组工具最多 4 次调用；Autonomous 每步从 tq 重新决策直到首次正式回复；+Oracle trigger 在 tevent 强制回复；+Trigger+anchor 额外提供识别目标但不泄露答案的锚点
  - 结果：Autonomous 得分 11.87（有效分 68.46，有效 17.33%，错误 10.67%）；+Oracle trigger 84.93（有效分 86.08，有效 98.67%）；+Trigger+anchor 93.87（有效分 95.14，有效 98.67%）
  - 判断：自主时序是主要瓶颈：108 题提前作答、仅 26 题及时（全部在 Short 等待），提供触发时间带来最大增益，锚点进一步小幅提升
- **搜什么：流访问与工具组合（表 3，Qwen3.5-27B，270 题）** ｜ 状态：已报告
  - 设置：1 FPS，变化流输入、帧/语音检查、文本搜索或文本+图像搜索
  - 结果：Query only 5.41；Query+Web 10.37；Direct 30.22；Locate only 35.11；Text Web only 48.22；Multimodal Web 52.07；Full Agent w/o ASR 48.44；Full Agent 52.44
  - 判断：无流时 Future 即使豁免时序也得零分；文本搜索是最大单项增益，加入反向图像搜索把 Future 从 40.93 提到 49.33；流检查对 Overall 影响很小但掩盖了 Instant 升、Future 降的分化
- **哪些线索有用：语音移除与流检查的机制分化** ｜ 状态：已报告
  - 设置：Full Agent 移除语音（V 列）对比完整版；Multimodal Web 加流检查对比不加
  - 结果：移除语音：Backward 降 15.24、Instant 降 13.85，Future 升 4.27；加流检查：Instant 从 52.31 升到 62.31，Future 从 49.33 降到 44.53
  - 判断：语音对回看和即时机制关键，但对 Future 反而可能引入干扰；流检查帮助即时定位但可能干扰 Future 的等待决策
- **观察预算与思考模式** ｜ 状态：已报告
  - 设置：Full Agent 在 270 题上逐项变化：视觉窗口 30→120 秒、采样率 1→2 FPS、关闭 thinking
  - 结果：窗口 30→120 秒：Backward 39.05→70.00，Future 45.87→44.93；60 秒下 1→2 FPS：Overall 52.44→50.15；关闭 thinking：Overall 降到 37.70
  - 判断：更长视觉窗口显著帮助 Backward 但对 Future 无益；更高采样率反而降低分数；thinking 对性能重要；这些比较未控制推理成本
- **工具指令对 MiniCPM-o 的负面影响（独立控制实验）** ｜ 状态：已报告
  - 设置：在全部 821 题上向 MiniCPM-o 原生提示追加帧检查、图像搜索、文本搜索指令
  - 结果：Overall 从 15.57 降到 10.38，Future 从 7.76 降到 1.89；456 道 Future 中 425 题模型保持沉默未调用工具
  - 判断：工具指令并非普遍有益，流式专用模型可能因指令而更保守地沉默
- **工具调用轮数与分数的关系（图 5a,b）** ｜ 状态：已报告
  - 设置：统计九个 Agentic 运行中至少执行一次工具调用的题目及平均轮数
  - 结果：Doubao-Seed-2.0-Lite 平均 5.23 轮，GPT-5.6-sol 3.38 轮，Kimi-k3 3.68 轮；更多轮数不持续预测更高分
  - 判断：工具调用数量不是性能的可靠预测指标
- **失败模式归因（图 5c）** ｜ 状态：已报告
  - 设置：对得分低于 100 的题目自动归因一个主因
  - 结果：通用模型 32.1%–52.7% 归因于时序、23.2%–46.2% 归因于线索定位；两个流式系统至多 3.1% 归因于时序
  - 判断：通用模型主要败在时序和线索定位，流式系统时序归因低但可能伴随频繁错过窗口（未答和运行失败归入 Other）
- **组件级消融（如移除某个模型模块或训练目标）** ｜ 状态：不适用
  - 设置：论文未提出新模型架构，评测的是现有模型在基准上的表现
  - 结果：材料未报告任何模型内部组件的消融
  - 判断：该基准论文不涉及模型组件设计，组件消融不适用

分析：消融结果把主结果中的“解耦”讲清楚了。表 2 显示，在 Future 机制下，自主时序模型在 150 题中提前作答 108 题、仅 26 题及时，及时作答的平均分 68.46 其实不低，但乘以 17.33% 的覆盖率后只剩 11.87；一旦提供触发时间，分数跳到 84.93，再给识别目标的锚点升到 93.87。这说明“何时答”的损失远大于“答得对不对”的损失。表 3 则显示“搜什么”的损失：没有流输入时 Future 即使豁免时序也得零分，说明目标识别必须依赖流；文本搜索是最大单项增益，反向图像搜索对 Future 有额外帮助。但流检查和语音的作用是分化的——它们帮助 Backward/Instant，却可能干扰 Future 的等待决策。这与主结果中通用模型“能验证事实但常错过时机”、流式模型“时序稳但难编排多步搜索”的观察一致。

**论文自述局限**

- 基准反映构建时使用的领域、验证工具和网页来源
- 先验知识可解部分题目而无需搜索
- 实时网页结果会变化
- 主比较保留原生流式配置，部分运行使用旧版问题措辞
- 视频时间评分只测量模型在流中何时响应，未测量墙钟延迟、推理成本和引用忠实度

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- StreamSearch 是首个耦合“搜什么”与“何时答”的流式开放网页搜索基准，含 821 题、495 视频、三种时序机制
- 九个配对模型启用工具和指令后 Overall 平均提升 15.56 分，但最强系统仅 60.63/100
- 工具增益呈家族不对称：通用模型三机制普遍提升但 Future 仍是瓶颈，流式专用模型主要在 Future 提升
- Future 分数提升可能来自响应时序变化而非工具检索（JoyAI 覆盖率 32.24%→76.97% 但仅 7 题用工具）
- 受控消融显示提供触发时间的增益大于提供识别目标的锚点，自主时序是主要瓶颈

**结论成立的条件**

- 结论基于 12 个模型、21 个零样本配置在 821 题上的评测，未涉及训练或微调
- 主比较保留各模型原生流式配置，跨模型精确比较受配置差异和 100 题措辞修订限制
- 消融在 270 题子集上用 Qwen3.5-27B 单模型完成，样本和交互协议与主表不同，只能条件内比较
- 视频时间评分不反映墙钟延迟、推理成本和引用忠实度
- 基准的领域分布不均（Travel & Nature 占 Future 的 41.9%），机制间分数差异可能混入领域构成影响

**仍不确定或未覆盖的部分**

- 材料未报告任何模型内部组件或训练目标的消融（基准论文不涉及模型设计）
- 未测量引用忠实度、墙钟延迟和推理成本
- 未报告在 StreamSearch 上训练或微调模型后的表现
- 134 道保留题目的原始轨迹未通过更严格的答案一致性测试，其影响未量化
- 实时网页结果随时间变化对基准可复现性的影响未量化

> **带走一句话**
>
> 在流式视频里做开放世界问答，答得对不够，还得在对的时机答——StreamSearch 用因果流和响应窗口把这两个决策绑在一起，并证明当前最强模型也只拿到 60.63 分。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要 — “enabling tools and their instructions improves models by 15.56 Overall points on average across nine paired comparisons, yet the strongest system reaches only 60.63/100” 支持：工具提示平均提升 15.56 分但最强系统仅 60.63/100
- **[S2]** §4.3 Main Results 第 4 段 — “JoyAI-VL-Interaction answers in time on 76.97% of Future questions, up from 32.24%, while its conditional mean falls from 45.58 to 41.03.” 支持：JoyAI 覆盖率跳升而条件均值下降，分数提升来自时序而非检索
- **[S3]** §4.3 Main Results 第 4 段 — “For MOSS-VL-Realtime, coverage falls from 83.11% to 65.13%, but the conditional mean rises from 35.57 to 54.95, raising its Future score from 29.56 to 35.79.” 支持：MOSS 覆盖率降但条件均值升，Future 分数仍提高
- **[S4]** §4.2 Evaluation Metrics — “Future Avg. = C ¯sin. (1)” 支持：Future 平均分分解为覆盖率乘以条件均值
- **[S5]** §4.4 Controlled Ablations 表 2 — “Autonomous 11.87 68.46 17.33 10.67” 支持：自主时序下 Future 得分仅 11.87，覆盖率 17.33%
- **[S6]** §4.4 Controlled Ablations 表 2 — “+ Oracle trigger 84.93 86.08 98.67 1.33” 支持：提供触发时间后 Future 得分升至 84.93
- **[S7]** §4.4 Controlled Ablations 表 2 — “+ Trigger + anchor 93.87 95.14 98.67 1.33” 支持：额外提供识别目标的锚点后升至 93.87
- **[S8]** §4.4 Controlled Ablations 表 3 — “Query only † × × — 11.90 12.31 0.00 5.41” 支持：无流输入时 Future 得零分
- **[S9]** §4.4 Controlled Ablations 表 3 — “Multimodal Web ✓ × T+I 61.43 52.31 49.33 52.07” 支持：多模态网页搜索的基线分数
- **[S10]** §4.4 Controlled Ablations 表 3 — “Full Agent ✓ ✓ T+I 62.38 62.31 44.53 52.44” 支持：完整 Agent 的分数，Future 低于 Multimodal Web
- **[S11]** §4.3 Main Results 第 5 段 — “When tool instructions hurt. In a separate control on all 821 questions, we append instructions for frame inspection, image search, and text search to MiniCPM-o’s native prompt. Overall falls from 15.57 to 10.38 and Future from 7.76 to 1.89.” 支持：工具指令对 MiniCPM-o 造成负面影响
- **[S12]** §4.3 Main Results 第 5 段 — “On 425 of the 456 Future questions the model remains silent through the response window without calling a tool.” 支持：MiniCPM-o 在多数 Future 题上沉默未调用工具
- **[S13]** §4.3 Main Results 第 5 段 — “Among questions with at least one executed tool call, Doubao-Seed-2.0-Lite averages 5.23 turns, compared with 3.38 for GPT-5.6-sol and 3.68 for Kimi-k3.” 支持：工具调用轮数不持续预测更高分
- **[S14]** §4.3 Main Results 第 5 段 — “Among episodes scoring below 100, automated attribution assigns 32.1%–52.7% of general-purpose models’ errors to timing and 23.2%–46.2% to cue grounding” 支持：通用模型错误主要归因于时序和线索定位
- **[S15]** §4.3 Main Results 第 5 段 — “For the two streaming systems, at most 3.1% fall into the timing category.” 支持：流式系统时序归因比例低
- **[S16]** §4.4 Controlled Ablations 第 4 段 — “At 1 FPS, extending the visual window from 30 to 120 s raises Backward from 39.05 to 70.00, while Future changes from 45.87 to 44.93.” 支持：更长视觉窗口帮助 Backward 但对 Future 无益
- **[S17]** §4.4 Controlled Ablations 第 4 段 — “At 60 s, increasing the sampling rate from 1 to 2 FPS lowers Overall from 52.44 to 50.15. Disabling thinking at 1 FPS lowers Overall to 37.70.” 支持：更高采样率降低分数，关闭 thinking 显著降低分数
- **[S18]** §4.4 Controlled Ablations 第 3 段 — “This average masks a gain on Instant (52.31 to 62.31) and a decline on Future (49.33 to 44.53).” 支持：流检查对 Instant 和 Future 的作用分化
- **[S19]** §4.4 Controlled Ablations 第 3 段 — “Backward and Instant fall by 15.24 and 13.85 points, respectively, while Future rises by 4.27 points.” 支持：移除语音对 Backward/Instant 伤害大但对 Future 反而有利
- **[S20]** §5 Conclusion Limitations — “The benchmark reflects the domains, verification tools, and web sources used during construction. Prior knowledge can resolve some questions without search, and live web results can change.” 支持：论文自述局限：领域、工具、网页来源依赖，先验知识可解部分题，实时网页会变
- **[S21]** §5 Conclusion Limitations — “Video-time scoring measures when the model responds in the stream. It leaves wall-clock latency, inference cost, and the faithfulness of supporting citations unmeasured.” 支持：论文自述局限：未测量墙钟延迟、推理成本和引用忠实度
- **[S22]** §4.1 Experimental Setup Item alignment — “For 100 questions reworded during review, Qwen3.5-27B and Qwen3.5-397B-A17B used the revised wording. Earlier runs retain the scores obtained with the original wording.” 支持：100 题措辞修订限制跨模型精确比较
- **[S23]** §3.3 Dataset Overview Domain composition — “Travel & Nature alone 4 Figure 4. Construction and verification pipeline of StreamSearch. (a) We standardize videos and” 支持：Future 题目领域分布不均，机制间分数差异可能混入领域构成影响
- **[S24]** §3.4 Construction and Verification Scope of validation — “Of the 821 retained questions, 134 have traces that fail a stricter test requiring answer agreement, source URLs, grounded retrieval, and a complete, valid output.” 支持：134 道题原始轨迹未通过更严格测试
- **[S25]** §1 Introduction 第 2 段 — “Grounded streaming assistance thus couples two interdependent decisions: what to search from past, current, or newly arriving cues, and when to answer once both the in-stream referent and external evidence are resolved.” 支持：任务核心是耦合“搜什么”与“何时答”两个决策
- **[S26]** §3.1 Task Formulation — “This cutoff applies to stream access. Web pages are available regardless of publication date, and the response windows use video timestamps independently of wall-clock inference time.” 支持：流访问因果截断，网页不受限，响应窗口用视频时间戳
- **[S27]** §4.2 Evaluation Metrics — “A formal answer must fall within [tq, tq + 2s] for Backward and Instant or within [tevent − 2s, tevent + 2s] for Future, including both endpoints.” 支持：响应窗口定义
- **[S28]** §4.3 Main Results 第 3 段 — “Agentic GPT-5.6-sol scores 85.93 on its 280 in-window answers, but answers early on 30.48% of the 456 Future questions.” 支持：GPT-5.6-sol 窗口内答案质量高但提前作答比例高
- **[S29]** §4.3 Main Results 第 2 段 — “For instance, the early response rate of Agentic Qwen3.5-27B rises from 29.75% to 60.92%, and its score falls from 47.22 to 26.44.” 支持：Qwen3.5-27B 在 Mid 等待上提前响应率升、分数降
- **[S30]** §4.4 Controlled Ablations 第 1 段 — “We sample 168 source videos with seed 42 and retain all 270 associated questions (42 Backward, 78 Instant, 150 Future), with 38–39 questions per domain.” 支持：消融子集构成

**论文自述局限**

- 基准反映构建时使用的领域、验证工具和网页来源
- 先验知识可解部分题目而无需搜索
- 实时网页结果会变化
- 主比较保留原生流式配置，部分运行使用旧版问题措辞
- 视频时间评分只测量模型在流中何时响应，未测量墙钟延迟、推理成本和引用忠实度

**建议后续验证**

- 在 StreamSearch 上训练或微调模型，验证时序决策与多步检索能否通过训练联合改善
- 测量墙钟延迟、推理成本和引用忠实度，补足视频时间评分未覆盖的维度
- 对 134 道未通过严格轨迹测试的题目做敏感性分析，量化其对基准结论的影响
- 控制领域构成后重新比较三种时序机制，分离时序需求与领域分布的影响
- 在统一流式配置下重跑全部模型，消除原生配置差异对跨模型比较的限制
- 验证实时网页结果变化对基准可复现性的影响，并探索固定网页快照的评测方案


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
