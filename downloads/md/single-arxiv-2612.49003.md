# Typed Streaming Decisions for Proactive Video Interaction

> 单篇精读 · SINGLE

**核心主张：**把主动视频请求拆成闭式问题与显式规则，用流式类型化决策模型共享视频缓存。

- 作者：Yifei Li、Pengyiang Liu、Dingyu Yao、Yuhan Zhu、Xiangyu Zeng、Qingyi Si、Chenxu Yang、Junhao Zhou、Jun Zhang、Tianyu Zhang、Zhuoxuan Li、Yiyi Wang、Qi Fu、He Tianyang、Canyu Li、Nan Duan、Jiaqi Wang
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.CV
- 方向：VLM / Agentic AI
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49003v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

这篇论文处理的是流式视频助手的“主动请求”：用户不是问“刚才发生了什么”，而是下达一条持续生效的指令，例如“每次有人举起杯子就告诉我”。助手必须在每一帧到来时判断：现在是否该说话、该说几次、事件持续期间要不要保持沉默。论文把这类请求与普通问答区分开：普通问答只需在提问时刻读一遍视频，主动请求则要求助手把请求一直记着，并在证据足够时自行决定响应时机。

现实场景包括直播陪伴和家庭监控。论文用厨房台面上举杯子的例子说明三种请求的差别：“第一次举杯时告诉我”只响应一次；“每次新举杯都告诉我”每次举杯响应一次、杯子举着时保持沉默；“持续统计举杯次数”每次举杯更新总数。要同时服务这些请求，系统必须分辨事件何时开始、何时仍在持续、何时再次发生，并且能并发处理多条请求。

这篇论文值得读的地方在于它没有去训练一个更大的端到端“何时说话”模型，而是把问题拆成两个可复用的部件：一个只回答闭式问题的流式决策模型，和一个把用户请求编译成显式规则的运行时。这个拆分直接对应现有系统的两个痛点——轮询重复编码视频、触发式模型把识别和报告规则绑死——因此它的收益和代价都值得逐项核对。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于 VLM 与 agentic-ai 交叉的“主动视频交互”研究线：把流式视频感知与“何时响应”的决策耦合起来。论文同时提出模型（StreamDecision）、训练数据（StreamD-340K）、评测集（StreamD-Bench）和运行时（StreamD-Harness），属于方法加系统加基准的完整工作。

*任务设定：输入、输出与成功标准*

| 要素 | 论文设定 |
| --- | --- |
| 输入（决策模型） | 截至时刻 t 的视频前缀 x_{≤t}、一个闭式问题 s、有限候选答案集 C |
| 输出（决策模型） | 候选集上的概率分布 p_t = D(x_{≤t}, s, C)，称为 typed decision |
| 输入（运行时） | 一条持续请求 u 与 t_0 时刻的观测，编译为监视问题、时间归约器和发布规则 |
| 输出（运行时） | 在规则触发时发出模板化响应或请求规划器生成内容 |
| 成功标准 | 在流式交互基准上按响应质量、时机与持续交互评分；在 StreamD-Bench 上按 11 个原子决策任务的指标评分 |

关键设定是“因果前缀”：模型在查询时刻 t 只能看到 x_{≤t}，不能看未来帧。论文还专门区分“否定答案”和“证据不足”：当回答所需帧尚未出现时，目标标签是 cannot tell，而不是 no。这一点决定了后面训练数据构造和评测任务的设计。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有系统决定“何时响应”主要有两条路。第一条是轮询：每隔固定间隔把最近视频送给视觉语言模型。问题在于每次调用都要重新编码它读到的视频，在固定算力预算下，检查越频繁，能保留的历史越短、能并发的请求越少。第二条是流式触发：用单独的决策模块或控制 token 学习“该说话了”。问题在于监督信号标记的是“何时该响应”，学到的触发器把事件识别和报告规则绑在一起，换一条报告规则就要重新跑一遍。

**既有路线及其局限**

- 轮询离线视频模型：每次检查重新编码视频，频繁检查与长历史、多请求争抢算力。
- 流式触发/控制 token 方法（如 OneStreamer 等）：监督标记响应时刻，识别与报告规则耦合，不同规则需分别推理；论文指出这类系统在事件持续期间可能重复报告，也会对不匹配的相似事件响应。
- 类型化决策模型（如 VideoJev）：能对给定视频给候选打分，但没有规定何时响应的规则。
- 条件匹配式主动系统（如 Em-Garde、PACE）：从请求导出视觉条件并触发或记账，但论文认为其检查不是以候选概率形式共享给多条规则。

> **缺口一句话**
>
> 缺的是一种能以流式速度判断事件、同时把“报告规则”从识别中拆出来、让多条并发请求共享同一份视频状态的方法。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的观察是：三条举杯请求的差别只在报告规则，不在识别内容。同一个闭式问题“现在有杯子正在被举起吗？”就能服务三者：第一次答案变成 lifted 时报告、每次变成 lifted 时报告、或统计变成 lifted 的次数并报告总数。于是改动点选在“识别与规则的接口”上，而不是去改视频编码器或训练更大的端到端触发器。

> **改动逻辑**
>
> 把“何时响应”从模型里拿出来，交给显式规则；模型只负责对闭式问题输出候选概率。这样识别结果可被多条规则复用，规则可独立编译和检查，模型也能在多个截止时刻上被监督，学会跟踪答案随事件开始、重复、结束的变化。

借力点有两个。其一是类型化决策接口：模型一次前向返回所有候选的概率，运行时可以设阈值、跨时间组合答案，而不必让模型直接生成响应文本。其二是前缀缓存：问题只读视频、不写回，因此每帧只编码一次，并发问题共享同一份缓存状态。论文报告，在 30 分钟历史上，带前缀缓存时单请求成本为 11.15 GPU 秒每流分钟，无缓存时为 863.50。

> **代价与适用边界**
>
> 代价是系统多了一个规划器编译环节：论文报告 InteractionBench 上编译失败率为 7.44%，程序安装中位时间 7.58 秒，失败时回退到宿主监视器。边界是：模型只读视频，依赖语音或声音的请求不在范围内；规划器只编译固定形式的程序，超出形式的请求由宿主监视器兜底；默认 1 fps 下相隔不到一秒的两个短事件可能落在同一帧。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分两层。StreamDecision 实现决策函数 D：给定截至 t 的视频前缀、闭式问题和候选集，一次前向返回候选概率分布。StreamD-Harness 实现运行时：规划器把用户请求编译成监视问题、时间归约器和发布规则，运行时在每个截止时刻读取概率、按阈值接受读数、用归约器跟踪事件、按规则决定是否响应。

*输入与输出*

| 部件 | 输入 | 输出 |
| --- | --- | --- |
| StreamDecision | 视频前缀 x_{≤t}、闭式问题 s、候选集 C | 候选概率分布 p_t ∈ Δ(C) |
| 规划器 | 请求 u、t_0 时刻观测 | 程序 P = (M, R, U)：监视问题、归约器、发布规则 |
| 运行时 | 各监视问题的概率读数 | 动作 A_t：模板响应或请求规划器生成内容 |

**从输入到输出的操作步骤**

1. **编译请求**：规划器（Qwen3.8-27B，不微调）把请求 u 编译成程序 P：监视问题及其候选、时间归约器（EDGE、COUNT、FIRST_OF、VALUE_CHANGE）、发布规则（响应文本、once 或 each 模式、对其他监视器的前置条件）。校验器检查字段类型、引用和响应契约，被拒的程序带错误信息退回规划器，最多三次。
2. **编码视频并共享缓存**：每帧只追加一次到持久视频缓存，vLLM 前缀缓存复用先前计算。每个问题的读出只处理问题、候选和读出 token，不写回历史，因此缓存状态 K_t 只依赖 x_{≤t}，并发请求共享同一 K_t。
3. **一次前向输出候选概率**：每个候选后跟一个 OPTION token，候选列表以 DECIDE token 结尾。指针头用 DECIDE 位置的隐状态对每个 OPTION 位置的隐状态打分并做 softmax，一次前向得到所有候选的概率。
4. **阈值接受与时间归约**：运行时只在最高候选概率达到阈值 τ（默认 0.55）时保留读数，否则记为 ⊥ 且不改变归约器状态。EDGE 在观察到非目标状态后武装，连续达到所需次数的目标读数后触发并锁存，直到目标结束；COUNT 累加新事件；FIRST_OF 取最早触发者；VALUE_CHANGE 在值变化时发出。
5. **按发布规则响应**：规则触发时发出模板化响应，或请求规划器根据可用观测生成开放式内容。运行时记录支持读数与触发规则，便于追溯。

**公式**

```text
p_t = D(x_{≤t}, s, C) ∈ Δ(C)
```

**白话：**在时刻 t，模型只看截至 t 的帧、一个闭式问题和候选集，输出候选集上的概率分布。Δ(C) 表示 C 上所有概率分布的集合。

**公式**

```text
ℓ_k = ⟨W_K h_{opt_k}, W_Q h_{dec}⟩ / √d,  p_t(c_k) = softmax_k(ℓ_k)
```

**白话：**指针头把每个候选位置的隐状态 h_{opt_k} 和 DECIDE 位置的隐状态 h_{dec} 分别投影后做点积，除以 √d 缩放，再对所有候选做 softmax。W_K、W_Q 是学习到的投影，输出维度 d。

**公式**

```text
N_t = N_{t^-} + |E_t^{new}|
```

**白话：**计数归约器在每个截止时刻把 EDGE 新检测到的事件实例数加到之前的累计值上。N_{t^-} 是更新前的计数，E_t^{new} 是本时刻新确认的事件集合。

> **贯穿例子：三条举杯请求走一遍流程**
>
> 用户先后下达“第一次举杯时告诉我”“每次新举杯都告诉我”“持续统计举杯次数”。规划器把三条请求都编译成同一个监视问题“现在有杯子正在被举起吗？”，候选为 lifted 和 resting，但发布规则不同：第一条用 EDGE 的 once 模式，第二条用 EDGE 的 each 模式，第三条用 COUNT 累加 EDGE 事件并报告总数。视频帧以 1 fps 追加到共享缓存。杯子被举起时，模型输出 lifted 概率超过 0.55，EDGE 武装后触发并锁存；杯子放下后 EDGE 重新武装。三条规则读同一串概率：第一条只在第一次触发时响应，第二条每次触发都响应，第三条把每次触发累加为 1、2、3 并报告。论文在 321 条含重复事件的测试流上验证了这一共享轨迹：模型调用为每请求 23.9 次，而分别编译为 73.1 次。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：交互基准包括 InteractionBench（1,060 项）、IPIBench（3,738 项）、ProactiveVideoQA（1,427 项，仅报告规划器参考）、RIVER（2,411 项）和 LiveProBench（911 项）。交互分数使用墙钟回放：视频实时推进，响应在送达时打时间戳。默认配置为 StreamDecision-35B-A3B、Qwen3.8-27B 规划器、τ=0.55，帧率 1 fps，缓存最多 256 帧。感知与记忆基准上 StreamDecision 单独在提问时刻作答。

*表 3 节选：流式交互基准结果（墙钟回放）*

| 方法 | 规模 | IB | IPIBench Avg. | RIVER | LiveProB. |
| --- | --- | --- | --- | --- | --- |
| Qwen3.8（离线视频模型） | 27B | 49.37 | 26.87 | 54.13 | 55.88 |
| OneStreamer（原生流式） | 4B | 36.07 | 25.97 | 24.86 | 60.75 |
| AURA（原生流式） | 8B | 36.54 | 5.25 | 61.80 | 41.04 |
| JoyAI-VL-Interaction | 8B (+4B) | 28.51 | 17.23 | 47.58 | 40.57 |
| Em-Garde (Qwen3.8) | 27B+2B | 14.46 | 10.99 | 37.63 | 28.44 |
| StreamD-Harness | 27B+35B-A3B | 56.79 | 32.67 | 65.46 | 53.07 |
| StreamD-Harness (Qwen3-VL-8B planner) | 8B+4B | 49.13 | 27.92 | 57.02 | 38.45 |
| StreamD-Harness (Qwen3-VL-8B planner) | 8B+2B | 48.04 | 23.76 | 56.01 | 35.56 |

数字解读：默认配置在 InteractionBench 上得 56.79，高于表中所有被评估的主动模型（最高为 Qwen3.8 离线模型的 49.37 和 MMDuet2 的 39.52）；IPIBench 平均 32.67，高于 OneStreamer 的 25.97；RIVER 65.46，高于 AURA 的 61.80。LiveProBench 上 53.07 低于 OneStreamer 的 60.75 和 JoyAI-VL System (Qwen3.8) 的 67.46，论文没有把 LiveProBench 说成全面领先。用 8B 规划器配 2B 决策模型时 InteractionBench 为 48.04，论文称仍超过所有被评估的主动模型。

在匹配负载下（规划器、工作负载和 GPU 预算固定），StreamD-Harness 得 57.87，两秒轮询长历史得 51.96、短历史得 49.94，增益 5.91 点，95% 置信区间 [3.82, 8.05]。两者覆盖的 Alert 和 Track 事件数相当（899 对 900），但 StreamD-Harness 中位延迟 0.66 秒对 0.89 秒，精确率 54.2% 对 16.2%。

> **读数字前先看条件**
>
> 这些分数是墙钟回放下的结果，推理期间视频继续推进；暂停时钟下 StreamD-Harness 为 58.76，其他原生模型最高 40.17。匹配负载配置服务 12 条流，主配置服务 30 条流，主配置下 3.6% 的帧被跳过，匹配负载下只有 0.3%，所以匹配负载分数 57.87 高于主配置的 56.79。部分感知基准分数取自已发表表格，帧率与采样设置不完全一致。PVQA 一列是规划器单独作答的参考值，不是完整系统分数。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持主结果：默认配置在 InteractionBench 和 IPIBench 上领先被评估的主动模型；匹配负载下比轮询同一规划器高 5.91 点；2B 决策模型配 8B 规划器仍超过被评估的主动模型。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **分解式运行时 vs 轮询（匹配负载）** ｜ 状态：已报告
  - 设置：规划器、工作负载、GPU 预算固定；轮询每 2 秒一次，长历史最多 64 帧取自最近 512 帧，短历史取自最近 64 帧
  - 结果：StreamD-Harness 57.87，长历史轮询 51.96，短历史轮询 49.94；增益 5.91 点，95% CI [3.82, 8.05]
  - 判断：在匹配算力下，把识别与规则拆开并共享缓存优于轮询同一规划器
- **流式前缀监督 vs 未训练基座（匹配负载，均读最近 16 帧）** ｜ 状态：已报告
  - 设置：同一槽位替换决策模型，输入历史、服务方式和规划器固定
  - 结果：StreamDecision 57.53，未训练基座 52.83，增益 4.70 点，95% CI [2.96, 6.49]，集中在 Time 和 Alert
  - 判断：在多个截止时刻上的流式监督是模型增益的主要来源
- **单截止点监督 vs 前缀标签（4B 模型）** ｜ 状态：已报告
  - 设置：同一 4B 基座、视频、读出头和更新预算，只把每个问题改为在单一截止点提问
  - 结果：StreamD-Bench 均值 0.776 降到 0.691，计数 0.534 降到 0.352，OVO-Bench 69.52 降到 67.38，InteractionBench 54.16 降到 36.45，LiveProBench 45.16 降到 4.07
  - 判断：沿流多次提问的监督对跟踪事件变化至关重要
- **去掉 cannot tell 标签** ｜ 状态：已报告
  - 设置：同一 4B 模型，移除证据不足时的弃答标签
  - 结果：弃答 AUROC 0.932 降到 0.880；StreamD-Bench 均值 0.772（−0.004），OVO-Bench 61.25（−8.3），InteractionBench 52.48（−1.7），LiveProBench 46.18（+1.0）
  - 判断：弃答标签主要提升证据不足时的可靠性，对交互总分影响有限
- **响应动作标签 vs 前缀标签** ｜ 状态：已报告
  - 设置：监督改为预测是否响应，因此配二元触发监视器运行
  - 结果：StreamD-Bench 均值 0.522（−0.254），计数 0.195（−0.339），InteractionBench 45.33（−8.8）；同一二元监视器下前缀标签把 LiveProBench 从 32.12 提到 46.10
  - 判断：把识别与报告规则绑在一起的监督会损失决策质量
- **一个共享轨迹 vs 分别编译三条规则** ｜ 状态：已报告
  - 设置：321 条含重复事件的测试流，每条有 first、each、count 三条请求
  - 结果：共享轨迹每请求 23.9 次模型调用，分别编译 73.1 次；首次命中 0.523 对 0.470，每次 F1 0.545 对 0.500，最终计数准确率 0.305 对 0.224
  - 判断：共享一条决策轨迹同时降低调用量并提高三类请求的分数
- **程序结构：单一二元监视器 / 去掉路由 / 仅宿主监视器** ｜ 状态：已报告
  - 设置：主配置下每次只改一个部件
  - 结果：单一二元监视器 Track 29.83 降到 17.27；去掉闭式问题路由 Recall 82.24 降到 74.58；仅宿主监视器 45.19 对 56.79
  - 判断：编译出的程序结构和路由都对交互分数有贡献
- **决策模型规模（4B/2B/0.8B）** ｜ 状态：已报告
  - 设置：主配置下替换决策模型
  - 结果：InteractionBench 54.16、51.43、48.10，顺序与 StreamD-Bench 均值一致
  - 判断：交互分数随决策质量单调变化，小模型仍可用但分数下降
- **阈值 τ 与确认次数 K** ｜ 状态：已报告
  - 设置：固定读数回放，τ 从 0.55 到 0.85
  - 结果：τ 从 0.55 升到 0.85，InteractionBench 56.8 降到 52.7，事件覆盖率 36.9% 降到 17.1%，69 条负样本中有语音的从 28 降到 9；IPIBench 主配置 32.67 降到 20.51
  - 判断：更安静的运行点分数更低，阈值是覆盖率与误报的权衡
- **缓存历史长度（最近 16 帧 vs 完整前缀）** ｜ 状态：已报告
  - 设置：同一模型限制输入为最近 16 帧
  - 结果：StreamD-Bench 召回 0.826 降到 0.523，InteractionBench Recall 85.61 降到 77.57
  - 判断：关于早期事件的问题依赖缓存历史，当前时刻任务变化不大
- **规划器替换** ｜ 状态：已报告
  - 设置：固定 StreamDecision-35B-A3B，替换规划器
  - 结果：Gemma-4-31B 55.23，JoyAI-VL-8B 52.20，Qwen3-VL-8B 51.69，Qwen3.5-9B 46.33，默认 Qwen3.8-27B 56.79
  - 判断：不同模型族的规划器也能工作，分数随规划器能力变化
- **帧率与缓存段长度** ｜ 状态：已报告
  - 设置：StreamDecision 单独在 0.5–4 fps；缓存段 256/512/1024 帧
  - 结果：单独使用时 0.5–4 fps 变化很小；段长度变化在运行间波动内（256 帧两次运行差 3.83 点）
  - 判断：在默认负载下帧率和段长度不是主要瓶颈，但 2 fps 在六流每 GPU 时队列填满、28.7% 帧被跳过
- **语音/音频输入模态的消融** ｜ 状态：不适用
  - 设置：论文未做该实验
  - 结果：论文自述 StreamDecision 只读视频，依赖语音或声音的请求不在范围内
  - 判断：该组件在当前设定下不存在，谈不上消融
- **规划器微调的消融** ｜ 状态：未报告
  - 设置：论文使用未微调的 Qwen3.8-27B 作为规划器，未报告微调规划器的对比
  - 结果：材料未报告
  - 判断：论文没有做或没有报告这个实验

分析：消融的主线很清楚——增益主要来自两处。第一是流式前缀监督：同一 4B 模型只把多截止点提问改成单截止点，InteractionBench 就从 54.16 掉到 36.45，LiveProBench 从 45.16 掉到 4.07，说明模型必须学会跟踪答案随事件变化，而不是在某一时刻做一次判断。第二是把识别与规则拆开：响应动作标签配二元监视器时分数明显下降，而共享一条轨迹服务三条规则时调用量降到约三分之一且三类请求分数都更高。程序结构本身也有贡献：单一二元监视器让 Track 从 29.83 掉到 17.27，去掉路由让 Recall 从 82.24 掉到 74.58。阈值分析显示更安静的运行点分数更低，这是覆盖率与误报的权衡，不是单调改进。

**论文自述局限（附录 F.2）**

- StreamDecision 只读视频，依赖语音或其他声音的请求不在范围内。
- 规划器只编译固定形式的程序，超出形式的请求由宿主监视器服务。
- 默认 1 fps 下，相隔不到一秒的两个短事件可能落在同一帧。
- 决策模型一次只读一个缓存段，更早的观测通过规划器检索；更长段在附录 E.4 评估。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 主动视频请求可以表达为若干闭式问题加显式响应规则，同一问题可服务不同报告规则。
- StreamDecision 在多个截止时刻上训练后，能跟踪答案随事件开始、重复、结束的变化，并在证据不足时弃答。
- StreamD-Harness 在墙钟回放的 InteractionBench 上得 56.79，高于表中所有被评估的主动模型；匹配负载下比轮询同一规划器高 5.91 点。
- 共享视频缓存使并发请求复用同一份编码，30 分钟历史上带前缀缓存的成本为 11.15 GPU 秒每流分钟，无缓存为 863.50。
- StreamDecision 插入 JoyAI-VL-Interaction 后，其 InteractionBench 分数从 31.79 升到 50.24。

**结论成立的条件**

- 分数是墙钟回放下的结果，推理期间视频继续推进；暂停时钟下分数略高。
- 默认配置为 1 fps、最多 256 帧缓存、τ=0.55、Qwen3.8-27B 规划器；换规划器或阈值分数会变化。
- 匹配负载对比固定了规划器、工作负载和 GPU 预算，且轮询每 2 秒一次。
- 模型只读视频，依赖语音或声音的请求不在范围内。
- 规划器只编译固定形式的程序，编译失败时回退到宿主监视器。

**仍不确定或未覆盖的部分**

- LiveProBench 上 StreamD-Harness 的 53.07 低于 OneStreamer 的 60.75 和 JoyAI-VL System (Qwen3.8) 的 67.46，论文没有解释这一差距。
- 规划器编译失败率 7.44%，程序安装中位时间 7.58 秒，失败和延迟对实际部署的影响论文只给出回退机制，没有给出端到端损失分解。
- 默认 1 fps 下相隔不到一秒的短事件可能落在同一帧，论文未报告提高帧率后的系统级收益上限。
- 决策模型一次只读一个缓存段，更早观测依赖规划器检索，跨段检索的失败模式未在正文量化。
- 论文未报告规划器微调的对比，也未报告语音/音频模态的扩展。

> **带走一句话**
>
> 主动视频交互的瓶颈不只在“看懂事件”，更在“把识别结果与报告规则解耦”；用闭式问题的概率分布加显式规则，能让多条请求共享一次视频编码，但收益依赖流式多截止点监督和可用的规划器。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 1 段 — “With a 27B planner, StreamD-Harness scores 56.8 on InteractionBench and leads every evaluated proactive model there and on IPIBench” 支持：默认配置在 InteractionBench 和 IPIBench 上领先被评估的主动模型
- **[S2]** §6.4 第 1 段 — “StreamD-Harness gains 5.91 points over long-history polling (95% CI [3.82, 8.05], table 6).” 支持：匹配负载下比轮询同一规划器高 5.91 点
- **[S3]** 摘要第 1 段 — “With a 2B decision model and an 8B planner, it still exceeds every evaluated proactive model on InteractionBench by 8.5 points.” 支持：2B 决策模型配 8B 规划器仍超过被评估的主动模型
- **[S4]** §1 Introduction 第 3 段 — “The same closed question, “Is a cup being lifted right now?”, serves all three: report the first time its answer turns to lifted, report every time it does, or count these turns and report the total (figure 1).” 支持：同一闭式问题可服务三种报告规则
- **[S5]** §4.1 Architecture and shared video cache — “Each readout processes only the question, candidates, and readout tokens, which are not appended to the history.” 支持：读出只读缓存不写回，并发请求共享同一视频状态
- **[S6]** §4.2 Streaming supervision and training — “We ask the same question at multiple times before, during, and after an annotated event (figure 2b).” 支持：训练在多个截止时刻提问，监督答案随事件变化
- **[S7]** §6.4 第 2 段 — “StreamDecision scores 57.53 on InteractionBench against 52.83 for its untrained base, a gain of 4.70 points (95% CI [2.96, 6.49]) concentrated on Time and Alert (table 6).” 支持：流式监督带来 4.70 点增益，集中在 Time 和 Alert
- **[S8]** §6.4 第 2 段 — “Retraining the 4B model with the same videos, base, readout head, and number of updates, but asking each question at a single cutoff, lowers the StreamD-Bench mean from 0.776 to 0.691” 支持：单截止点监督显著降低决策质量
- **[S9]** §6.4 第 3 段 — “It uses a third of the model calls of compiling each request separately (23.9 against 73.1) and scores higher on every request type” 支持：共享轨迹降低调用量并提高三类请求分数
- **[S10]** §6.4 第 4 段 — “With prefix caching, a single request costs 11.20 GPU-seconds per stream-minute at one minute of history and 11.15 at thirty minutes” 支持：前缀缓存使长历史成本几乎不随历史长度增长
- **[S11]** §6.4 第 5 段 — “its InteractionBench score rises from 31.79 to 50.24 with its native model” 支持：StreamDecision 插入 JoyAI-VL-Interaction 后分数从 31.79 升到 50.24
- **[S12]** §6.4 第 6 段 — “Raising $\tau$ from 0.55 to 0.85 lowers the IB score from 56.8 to 52.7 as event coverage falls from 36.9% to 17.1% and negative items with speech fall from 28 to 9.” 支持：阈值升高使运行点更安静但分数下降
- **[S13]** 附录 F.2 Limitations — “StreamDecision reads only video, so requests that depend on speech or other sounds are outside its scope.” 支持：论文自述局限：只读视频，不覆盖语音或声音请求
- **[S14]** 附录 F.2 Limitations — “At the default 1 fps, two short events less than a second apart can fall on the same frame.” 支持：论文自述局限：默认帧率下短事件可能落在同一帧
- **[S15]** §6.2 Interaction 段 — “On LiveProBench, StreamD-Harness scores 53.07 with wall-clock playback.” 支持：LiveProBench 上 StreamD-Harness 得 53.07，低于部分对比方法
- **[S16]** 附录 C.3 Routing and compilation — “Compilation failed for 39 (7.44%): the planner declared 25 requests unsupported, the validator rejected 12 after three attempts, and 2 outputs did not match the schema.” 支持：规划器编译失败率 7.44%，失败时回退到宿主监视器
- **[S17]** 附录 E.5 Cost and Concurrency — “without it, the cost at thirty minutes rises to 863.50.” 支持：无前缀缓存时 30 分钟历史成本升至 863.50 GPU 秒每流分钟
- **[S18]** §6.4 第 4 段 — “restricting StreamDecision to the latest 16 frames lowers StreamD-Bench recall from 0.826 to 0.523 and IB Recall from 85.61 to 77.57 in the same harness.” 支持：限制为最近 16 帧会显著降低召回，说明缓存历史对早期事件问题重要

**论文自述局限**

- StreamDecision 只读视频，依赖语音或其他声音的请求不在范围内。
- 规划器只编译固定形式的程序，超出形式的请求由宿主监视器服务。
- 默认 1 fps 下，相隔不到一秒的两个短事件可能落在同一帧。
- 决策模型一次只读一个缓存段，更早的观测通过规划器检索；更长段在附录 E.4 评估。

**建议后续验证**

- 在更高帧率（如 2 fps 或 4 fps）和不同并发负载下复现 InteractionBench 分数，验证队列跳过帧对分数的实际影响。
- 在包含语音或声音线索的主动请求上测试，确认当前只读视频的边界损失有多大。
- 对规划器编译失败和安装延迟做端到端分解，量化回退到宿主监视器造成的分数损失。
- 在 LiveProBench 上分析 StreamD-Harness 落后于 OneStreamer 和 JoyAI-VL System 的具体任务类型，确认差距来源。
- 测试跨缓存段的早期事件检索在长流（超过 256 帧）上的失败模式，并验证更长缓存段是否稳定带来收益。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49003/fig-01.png)

*图 1：Figure 1 : One question, three response rules. Each baseline (top) misses part of the task: polling re-encodes video per request, a trigger can repeat alerts during a lift, and VideoJev [ 86 ] has scores but no response rule. StreamD-Harness (bottom) serves all three requests with one closed question and three rules. ｜ 出处：https://arxiv.org/html/2612.49003v1/teaser.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49003/fig-02.png)

*图 2：Figure 2 : StreamDecision. (a) Each frame is appended once to a persistent video cache; each closed question reads it through a temporary suffix of candidates and readout tokens, and a pointer head scores all candidates in one pass. (b) Training asks each question at many cutoffs along a stream, each labeled from the annotations observed up to that cutoff. ｜ 出处：https://arxiv.org/html/2612.49003v1/streamdecision.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49003/fig-03.png)

*图 3：Figure 3 : StreamD-Harness. The planner compiles a request once into monitors, reducers, and publication rules; at each cutoff, the runtime applies them to the readings of StreamDecision and responds when a rule fires. ｜ 出处：https://arxiv.org/html/2612.49003v1/harness.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49003/fig-04.png)

*图 4：Figure 4 : StreamD-Harness and JoyAI on the same streams. Curves show the StreamDecision probability of each request’s target; markers show responses; grey bands mark annotated events. ｜ 出处：https://arxiv.org/html/2612.49003v1/qualitative.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49003/fig-05.png)

*图 5：Figure G1 : Onset and persistence. (a) C1: the action starts at 14.5 s. (b) C2: the paired questions “still” and “finished” are asked at each probe time. Hollow markers and grey labels are unscored probes inside the boundary tolerance. ｜ 出处：https://arxiv.org/html/2612.49003v1/sdb_c1_c2.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49003/fig-06.png)

*图 6：Figure G2 : Recurrence and gating. (a) M1: the same question is asked every second. (b) M3: the question refers to a standing instruction given at 0 s. Event bands are derived from the per-second gold labels. ｜ 出处：https://arxiv.org/html/2612.49003v1/sdb_m1_m3.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
