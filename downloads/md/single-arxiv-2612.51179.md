# Clio: Long Video Generation with Memory Caching

> 单篇精读 · SINGLE

**核心主张：**Clio 用分段记忆缓存与稀疏检索，让长视频生成在避免全历史注意力的同时保持跨段一致性。

- 作者：Arshia Izadyari、Alireza Mirrokni、Sadegh Mohammadian、Ali Najar、Ali Behrouz
- 机构：未注明
- 发布时间：2027-01-01
- 来源：arXiv preprint · cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.51179v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

视频生成正从“生成一段好看的短片”走向“生成一段有角色、有场景、有剧情连续性的长视频”。论文开篇指出，用户不再只想要孤立短片段，而是希望长视频里角色身份持续、环境稳定、故事线连贯。这使核心挑战从单帧画质转向长时程一致性：第一场出现的角色后面要保持同一身份，物体不应无故消失或变形，环境布局要跨镜头兼容。

但长视频本质上是长上下文媒介。主流视频生成器基于 Diffusion Transformer，把视频表示为潜在时空 token 序列并用自注意力建模依赖；全局自注意力代价随序列长度二次增长，分辨率、帧率、时长一上去，token 序列就极长。于是很多模型只能在较短时间上下文内工作，难以直接扩展到长视频。

另一条路线用循环或线性时间神经记忆替代全局注意力，把历史压缩进固定大小状态，使长序列计算可行。但论文指出一个“中心悖论”：固定大小记忆在视频变长时必须吸收更多角色、物体、布局、运动和事件，早期重要细节可能被覆盖、稀释或压缩掉，导致角色外观漂移、物体跨场景变化、背景不一致。Clio 正是针对这个“可扩展但记不住”的瓶颈提出的。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于长视频生成（long video generation）方向，具体是文本到视频（text-to-video）扩散 Transformer 的长时程扩展。它不改变视频生成的基本范式，而是在预训练视频 Diffusion Transformer 中插入神经记忆模块，并用记忆缓存机制增强跨段信息复用。

*任务设定：输入、输出与成功标准*

| 维度 | 内容 |
| --- | --- |
| 输入 | 自然语言提示词（prompt），经文本编码器变成条件 token；视频被表示为按时间切分的 token 序列 |
| 输出 | 约一分钟的长视频（材料实验设定为约 1,440 帧、24 fps、720×480） |
| 成功标准 | 视觉保真度、时间一致性、语义一致性、故事级连续性；在 VBench-Long 与 LoCoT2V-Bench 上按质量、语义、主体一致性、文本-视频对齐、时间质量等指标评估 |
| 核心约束 | 不能对全部历史 token 做全注意力；记忆容量应能随视频长度增长，同时检索成本可控 |

论文的问题签名是：长视频生成要求模型在多个场景间保持视觉保真度、时间连贯性和语义一致性。Clio 要完成的具体任务，是在不进行全历史注意力的前提下，让模型在生成后续片段时能重新取回早期片段的压缩记忆，从而改善远距离场景之间的一致性。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法大致分两条线。第一条线留在注意力范式内，通过分块、流式生成、长上下文适配、块状注意力、时空稀疏化或检索式上下文选择来降低长历史注意力的成本。这些方法让长上下文注意力更实用，但仍与注意力式上下文访问绑定，视频增长到分钟级或更长时仍可能昂贵。

第二条线用循环或线性时间记忆替代全局注意力，例如线性注意力、状态空间模型、门控 delta 模型，以及视频生成中的 TTT 层和线性复杂度模块。它们把历史压缩进固定大小状态，使长视频计算可行。但论文强调，固定大小记忆在视频变长时会被不断覆盖，早期细节可能被稀释或压缩掉，导致长程召回隐式且脆弱。

**前作/既有路线及其局限**

- 注意力内改进路线（StreamingT2V、Long Context Tuning、Sliding Tile Attention、Efficient-vDiT、Sparse VideoGen、LongLive、Mixture of Contexts 等）：降低全历史注意力成本，但仍依赖注意力式上下文访问，视频更长时可能变贵。
- 循环/线性记忆路线（线性注意力、状态空间模型、门控 delta 模型、LinGen 等）：计算可扩展，但固定大小循环状态难以保留后续镜头需要的细粒度视觉与语义信息。
- TTT 长视频路线（Dalal et al. 把 TTT 层插入预训练视频 Diffusion Transformer）：用局部注意力和持续更新的神经记忆支持分钟级生成，但记忆仍是单一演化状态，早期视觉细节、物体状态和语义线索被反复覆盖，长程召回隐式且脆弱。
- 记忆缓存的前作（Memory Caching 在 RNN 中存储过去记忆状态并选择性复用）：提供了“增长记忆”的思路，但论文将其引入视频生成场景，并需要解决分段、稀疏检索和扩散块插入等具体问题。

> **缺口一句话**
>
> 循环神经记忆解决了长视频的可扩展性，却把全部历史压进一个固定大小、不断被覆盖的状态；当后续镜头需要恢复很久以前的具体信息时，这种单一在线记忆既隐式又脆弱。Clio 要补的正是“可增长、可检索的跨段记忆”这一环。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

Clio 的改动点不是换掉 Diffusion Transformer 的局部建模，也不是把注意力做得更稀疏，而是改“跨段记忆”这一环：把原本只有一个不断演化的在线神经记忆，扩展为“在线记忆 + 分段缓存检查点”的组合。每个片段处理完后，把该片段的最终记忆参数存进缓存；生成后续片段时，用路由器从缓存中选相关片段，再把检索到的记忆与当前在线记忆聚合。

为什么改这个环节而不是别处？论文的设计原则是：预训练 Transformer 继续负责稠密局部交互，因为原视频生成器在局部建模上已经很强；长程通信交给记忆机制，且记忆容量应随片段数增长。这样既保留预训练骨干的局部能力，又避免全历史注意力，同时不让单一固定状态承担全部长程召回。

> **改动逻辑**
>
> 标准循环模型是“线性复杂度 + 固定有效记忆”，全注意力是“增长记忆 + 二次成本”。Clio 用缓存检查点让有效记忆随视频长度增长，再用稀疏路由把检索成本控制在 top-k，从而在两者之间取中间点。

> **借力点、代价与适用边界**
>
> 借力点：复用 Titans∗ 的测试时记忆更新和 Memory Caching 的检查点思想，并借用 MoE 式稀疏路由；预训练骨干 CogVideoX1.5-5B 作为初始化而非黑盒。代价：缓存随片段数增长，需要存储和检索开销；检索预算由 k 控制，k=0 时退化为纯在线记忆。适用边界：论文实验在约一分钟、720×480 设定下验证；更长时长受算力、内存和存储限制，材料未报告更长规模的实测。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

Clio 在预训练视频 Diffusion Transformer（CogVideoX1.5-5B）上插入一个带缓存的 Titans∗ 记忆分支。视频 token 序列被切成 N 个时间片段；片段内保留局部自注意力，片段间通过神经记忆和缓存检查点通信。记忆层在扩散块中按前向和反向两个时间顺序各跑一次，用学习到的通道门控融合。下面按输入到输出拆解。

*输入与输出*

| 阶段 | 内容 |
| --- | --- |
| 输入 | 文本提示词经文本编码器得到条件 token；噪声潜在视频 token 与条件 token 组成序列 X∈R^{L×d} |
| 分段 | X 被切成 N 个时间片段 S^{(1)},…,S^{(N)}，每段含该片段的条件下 token 和潜在视频 token |
| 片段内 | 对每个片段做块对角掩码的局部自注意力，得到 H_loc |
| 片段间 | Titans∗ 在线记忆按 token 更新；每段结束把最终记忆参数 θ 和平均 key 存入缓存；后续 token 用 top-k 路由检索缓存并门控聚合 |
| 输出 | 融合局部注意力与记忆分支的 H_out，继续扩散去噪，最终由 VAE 解码为视频 |

**操作步骤**

1. **1. 分段与局部自注意力**：把进入去噪块的 token 序列 X 按时间切成 N 段，对每段独立做自注意力（块对角掩码），得到 H_loc。片段内保留稠密 token-token 交互，片段间不做全历史注意力。
2. **2. Titans∗ 在线记忆更新**：对每个 token 计算 key、value、query、routing 投影；用内层目标 ||M_θ(k)-v||² 做一步梯度更新，更新时带学习到的遗忘门 α 和步长 η；然后用更新后的记忆读 query 得到在线记忆输出。
3. **3. 片段边界写缓存**：每处理完一个片段，把该片段最终的记忆参数 θ 作为检查点存入缓存，同时存该片段平均 key 作为路由摘要。缓存随片段数增长，但每个检查点只是同一在线优化轨迹的中间状态。
4. **4. 稀疏检索与门控聚合**：对当前 token，用 routing 向量与各缓存片段摘要做归一化内积打分，取 top-k 片段；把在线记忆分数和选中缓存分数一起 softmax 得到门控权重，加权聚合在线记忆与选中缓存记忆的输出。
5. **5. 双向插入扩散块**：记忆分支按前向和反向时间顺序各跑一次（各自独立缓存），用学习到的通道门控 σ(g) 加权后加到 H_loc 上，再经 MLP 得到 H_out。门控初始化为小贡献，使微调初期接近预训练模型。

**公式**

```text
ℓ^{(s)}_t(θ)=||M_θ(k^{(s)}_t)-v^{(s)}_t||²；θ^{(s)}_t=(1-α^{(s)}_t)⊙θ^{(s)}_{t-1}-η^{(s)}_t∇_θℓ^{(s)}_t(θ^{(s)}_{t-1})
```

**白话：**记忆是一个 MLP，参数 θ 就是循环状态。每来一个 token，就用它的 key 去查记忆，希望输出接近 value；误差的梯度用来更新 θ。α 是遗忘门，控制保留多少旧参数；η 是学习到的内层步长。

**公式**

```text
r^{(i)}_t=⟨LN(u^{(s)}_t),LN(k̄^{(i)})⟩；R^{(s)}_t=TopK({r^{(i)}_t},k)；y^{mem,(s)}_t=γ^{on}_t M_{θ^{(s)}_t}(q^{(s)}_t)+Σ_{i∈R} γ^{(i)}_t M_{θ^{(i)}_{L_i}}(q^{(s)}_t)
```

**白话：**当前 token 的 routing 向量与每个历史片段摘要做内积打分，取分数最高的 k 个片段；softmax 给在线记忆和选中缓存分配权重，然后分别用当前 query 去读这些记忆并加权求和。检索预算由 k 控制，而不是由历史 token 总数控制。

> **贯穿例子：一分钟视频里的红色自行车**
>
> 假设提示词要求生成一段一分钟视频，第 1 段出现一辆红色自行车，第 5 段镜头回到同一街道。处理第 1 段时，局部自注意力建模自行车细节；Titans∗ 在线记忆把自行车的 key-value 关联写进参数 θ；第 1 段结束，θ 和该段平均 key 存入缓存。处理第 5 段时，当前 token 的 routing 向量与缓存摘要打分，第 1 段因语义相关被 top-k 选中；门控聚合把第 1 段检查点的记忆输出与当前在线记忆混合，于是第 5 段生成时能重新取回红色自行车的压缩表示，而不必对第 1 段全部 token 做注意力。若 k=0，模型只能用当前在线记忆，早期自行车信息可能已被中间片段覆盖。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在 VBench-Long 和 LoCoT2V-Bench 两个长视频生成基准上进行。VBench-Long 使用 946 条提示词，覆盖动物、建筑、食物、人类活动、生活方式、植物、风景、车辆等类别，每个提示词用 5 个随机种子生成 5 个视频；每个片段扩展到约一分钟（约 1,440 帧、24 fps、720×480）。LoCoT2V-Bench 面向长时程、叙事丰富的复杂提示词，提示词来自真实视频并带角色设定、场景转换、镜头行为、事件动态等层级元数据。基线包括 CogVideoX1.5-5B 原模型，以及把记忆模块替换为 TTT、DeltaNet、Titans∗ 的变体，其余架构固定。

*VBench-Long 定量比较（材料表 1；数值越高越好）*

| Method | Total Score ↑ | Quality Score ↑ | Semantic Score ↑ | Subject Consistency ↑ |
| --- | --- | --- | --- | --- |
| CogVideoX1.5-5B | 82.01 | 82.72 | 79.17 | 96.56 |
| TTT | 82.09 | 82.83 | 79.15 | 96.79 |
| DeltaNet | 82.14 | 82.80 | 79.52 | 96.75 |
| Titans∗ | 82.83 | 83.73 | 79.24 | 97.03 |
| Clio (Ours) | 83.21 | 84.02 | 79.98 | 97.54 |

*LoCoT2V-Bench 定量比较（材料表 2；百分比，越高越好）*

| Method | Perceptual Quality ↑ | Text–Video Alignment ↑ | Temporal Quality ↑ |
| --- | --- | --- | --- |
| CogVideoX1.5-5B | 76.38 | 68.25 | 71.19 |
| TTT | 76.47 | 68.33 | 71.74 |
| DeltaNet | 76.55 | 69.06 | 72.02 |
| Titans∗ | 76.98 | 69.38 | 72.37 |
| Clio (Ours) | 77.41 | 71.26 | 73.82 |

读数字：在 VBench-Long 上，Clio 的 Total Score 为 83.21，高于 Titans∗ 的 82.83 和 CogVideoX1.5-5B 的 82.01；Subject Consistency 为 97.54，高于 Titans∗ 的 97.03 和原模型的 96.56。在 LoCoT2V-Bench 上，Clio 的 Text–Video Alignment 为 71.26，明显高于 Titans∗ 的 69.38；Temporal Quality 为 73.82，高于 Titans∗ 的 72.37。论文据此认为，直接检索缓存记忆有助于保持长视频的视觉与语义一致性，且 Clio 优于其基模型 Titans∗，说明压缩帧时需要增长记忆。

> **读数字前先看条件**
>
> 表 1 中 CogVideoX1.5-5B 的数值来自官方 VBench-Long 排行榜，而 Clio 与其他序列模型变体是替换记忆模块、其余架构固定后的结果；材料未说明这些变体是否经过同等微调预算。表 2 的 LoCoT2V 分数按 LoCoT2V-Eval 协议报告为百分比。所有实验在 4 张 NVIDIA A6000 48GB GPU 上完成，时长约一分钟、分辨率 720×480；材料未报告更长时长或更高分辨率的结果。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持 VBench-Long 上 Clio 各项指标最高；S2 支持 LoCoT2V-Bench 上 Clio 三项指标最高；S3 支持论文对“增长记忆与缓存检索带来提升”的解读。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **记忆模块替换：TTT vs DeltaNet vs Titans∗ vs Clio** ｜ 状态：已报告
  - 设置：在相同骨干上替换记忆模块，其余架构固定；在 VBench-Long 与 LoCoT2V-Bench 上比较
  - 结果：VBench-Long Total Score：TTT 82.09、DeltaNet 82.14、Titans∗ 82.83、Clio 83.21；LoCoT2V Text–Video Alignment：TTT 68.33、DeltaNet 69.06、Titans∗ 69.38、Clio 71.26
  - 判断：更强的记忆更新与缓存检索带来更好表现；Clio 优于其基模型 Titans∗，说明增长记忆和直接访问过去片段有帮助
- **检索预算 k 的影响** ｜ 状态：未报告
  - 设置：论文在复杂度分析中定义 k 控制检索预算，k=0 时只用在线记忆；但材料未给出不同 k 的实测对比
  - 结果：材料未报告 k 的消融实验数字
  - 判断：无法从现有材料判断 k 的饱和点或代价曲线
- **缓存机制本身的消融（有缓存 vs 无缓存）** ｜ 状态：未报告
  - 设置：Clio 与 Titans∗ 的对比可视为缓存机制的间接比较，但材料未给出单独关闭缓存的同条件消融
  - 结果：材料未报告单独关闭缓存的消融实验
  - 判断：Clio 与 Titans∗ 的差异支持缓存有效，但缺少更细的组件级消融
- **双向扫描与门控初始化的消融** ｜ 状态：未报告
  - 设置：方法节描述了前向/反向双扫描和门控小初始化，但材料未报告去掉其中任一项的实验
  - 结果：材料未报告相关消融数字
  - 判断：无法判断双向扫描和门控初始化各自的贡献
- **更长时长/更高分辨率的扩展分析** ｜ 状态：材料缺失
  - 设置：论文自述受算力、内存和存储限制，实验限于约一分钟、720×480
  - 结果：材料未报告更长时长或更高分辨率的实测
  - 判断：Clio 在更大时间尺度上的表现仍待验证

分析：论文的“消融”主要是记忆模块替换对比。表 1 和表 2 显示，从 TTT 到 DeltaNet 到 Titans∗ 再到 Clio，指标总体上升；论文据此认为更强的记忆更新和增长记忆有帮助。但材料没有给出 k 的扫描、缓存开关、双向扫描、门控初始化等组件级消融，因此无法判断各设计分别贡献多少，也无法判断检索预算的饱和点或代价。

**论文自述局限**

- 生成、存储和评估很长视频资源密集；实验受可用算力、内存和存储限制（附录 A：4 张 NVIDIA A6000 48GB GPU），未来才研究更大时间尺度和更充分计算预算。
- Clio 的长期神经记忆是测试时记忆器，可能引入安全、隐私和对齐挑战；未来需研究长期记忆是否存储或暴露敏感、不安全或不对齐信息，并开发缓解策略。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- Clio 通过分段缓存 Titans∗ 记忆检查点并稀疏检索，使长视频生成在不做全历史注意力的情况下复用远距离信息。
- 在 VBench-Long 上，Clio 的 Total Score 83.21、Quality Score 84.02、Semantic Score 79.98、Subject Consistency 97.54，均为表中最高。
- 在 LoCoT2V-Bench 上，Clio 的 Perceptual Quality 77.41、Text–Video Alignment 71.26、Temporal Quality 73.82，均为表中最高。
- Clio 优于其基模型 Titans∗，论文据此认为压缩帧时需要增长记忆，缓存检索增强了从过去片段取回信息的能力。

**结论成立的条件**

- 实验设定为约一分钟（约 1,440 帧、24 fps、720×480），基于 CogVideoX1.5-5B 初始化并在 4 张 A6000 48GB GPU 上完成。
- 比较对象是替换记忆模块、其余架构固定的序列模型变体；CogVideoX1.5-5B 基线数值来自官方排行榜。
- 结论依赖 VBench-Long 与 LoCoT2V-Bench 的指标协议；材料未报告更长时长、更高分辨率或不同 k 下的结果。

**仍不确定或未覆盖的部分**

- 检索预算 k 的消融与饱和点未报告。
- 缓存机制、双向扫描、门控初始化等组件级消融未报告。
- 更长时长（超过约一分钟）和更高分辨率下的表现未报告。
- 缓存带来的存储与检索开销的实测数字未报告；复杂度只给了渐近式。
- 长期记忆的安全、隐私和对齐风险只作为局限讨论，未做实证评估。

> **带走一句话**
>
> Clio 的核心不是把记忆做得更大，而是把“一个不断被覆盖的在线状态”变成“可增长、可稀疏检索的分段检查点集合”；在约一分钟、720×480 的设定下，这一改动在 VBench-Long 和 LoCoT2V-Bench 上都带来了可测的提升，但更长尺度与组件级消融仍待验证。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.1 表 1 — “Clio (Ours) | 83.21 | 84.02 | 79.98 | 97.54” 支持：VBench-Long 上 Clio 的 Total Score、Quality Score、Semantic Score、Subject Consistency 均为表中最高。
- **[S2]** §4.1 表 2 — “Clio (Ours) | 77.41 | 71.26 | 73.82” 支持：LoCoT2V-Bench 上 Clio 的 Perceptual Quality、Text–Video Alignment、Temporal Quality 均为表中最高。
- **[S3]** §4.1 第 2 段 — “This superior performance indicates the need for growing memory, when we compress the frames.” 支持：论文将 Clio 优于 Titans∗ 解读为压缩帧时需要增长记忆。
- **[S4]** §3 复杂度与实现 — “When $k=0$ , the model uses only the current online memory.” 支持：检索预算 k 控制缓存读取；k=0 退化为纯在线记忆，但材料未报告 k 的消融数字。
- **[S5]** §5 Limitations 第 1 条 — “As a result, our experiments are limited by the compute, memory, and storage resources available to us, as detailed in Appendix A.” 支持：论文自述实验受算力、内存和存储资源限制。
- **[S6]** §5 Limitations 第 2 条 — “While this enables long-range recall, it may also introduce security, safety, privacy, and alignment challenges in some settings.” 支持：论文自述长期测试时记忆可能带来安全、隐私和对齐挑战。
- **[S7]** §4 Dataset: VBench-Long — “every clip is extended to approximately one minute ( $\approx$ 1,440 frames at 24 fps) at a resolution of $720{\times}480$” 支持：主实验的视频时长与分辨率条件。
- **[S8]** Appendix A Compute Resources — “All our experiments were conducted on 4 NVIDIA A6000 GPUs with 48GB RAM.” 支持：实验算力条件。

**论文自述局限**

- 生成、存储和评估很长视频资源密集；实验受可用算力、内存和存储限制（附录 A：4 张 NVIDIA A6000 48GB GPU），未来才研究更大时间尺度和更充分计算预算。
- Clio 的长期神经记忆是测试时记忆器，可能引入安全、隐私和对齐挑战；未来需研究长期记忆是否存储或暴露敏感、不安全或不对齐信息，并开发缓解策略。

**建议后续验证**

- 在更长时长（超过约一分钟）和更高分辨率下复现 Clio，检验缓存增长带来的收益是否持续、存储与检索开销是否可接受。
- 补充检索预算 k 的扫描实验，报告不同 k 下的一致性指标与检索成本，确定饱和点。
- 做组件级消融：关闭缓存、去掉双向扫描、改变门控初始化，分别量化各设计贡献。
- 在相同微调预算下比较 Clio 与 TTT、DeltaNet、Titans∗ 变体，排除训练预算差异对结论的影响。
- 对缓存记忆做隐私与安全评估，检验是否可能存储或泄露敏感、身份相关或受版权保护的内容。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51179/fig-01.png)

*图 1：Figure 1: Illustration of long-range inconsistency in video generation. In the top sequence, the bicycle changes in color and structure between scenes 2 and 4, demonstrating a failure to preserve object identity across distant frames. In the bottom sequence, the appearance and layout of the living room change between scenes 1 and 5, indicating a loss of long-term scene memory. These illustrative examples motivate Clio , which caches and retrieves segment-level memories to improve consistency over long horizons. ｜ 出处：https://arxiv.org/html/2612.51179v1/figures/example1.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51179/fig-02.png)

*图 2：Figure 2: Overview of Clio . A long video is processed as a sequence of temporal segments, where each processed segment writes its final neural memory state into a cache. For a new segment, the model maintains an online memory for the current context and uses a router to select relevant cached memories from previous segments. The retrieved memories are aggregated with the online memory, allowing distant visual and semantic information to be reused without attending to the full video history. Active memory writes and reads determine which parts of the memory are updated or accessed, while inactive memory entries remain cached for future retrieval. ｜ 出处：https://arxiv.org/html/2612.51179v1/figures/CLIO.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
