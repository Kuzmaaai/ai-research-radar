# VLM 输出与内部状态：终答、排序与生成增益的归因

> 同方向串讲 · SERIES

**共同问题：**三篇论文共同面对一个归因问题：VLM 或以其为组件的流水线给出的表面输出（终答、质量分数、生成模态）是否真实反映了模型内部或生成内容所携带的信息。论文 A 追问终答正确是否掩盖错误的中间视觉决策；论文 B 追问冻结 VLM 的文本打分方向是否忽略了其视觉特征已编码的质量差异；论文 C 追问合成音频带来的识别增益是否超过合成时已注入的 VLM 预测标签。三者都把“表面指标成立”与“信息真正来源”拆开，用受控对照检验表面输出背后的实际贡献。

**包含论文（3 篇）：**

1. **论文 A：What Do Correct Answers Reveal About Multi-Hop Visual Reasoning? A Controlled Benchmark with Verifiable Intermediate States** — VLM · arXiv cs.CV
2. **论文 B：Can Frozen Vision-Language Models Improve Their Own Image Quality Rankings?** — VLM · arXiv cs.CV
3. **论文 C：Does Synthesized Audio Help Action Recognition Beyond Its Predicted Label?** — VLM · arXiv cs.CV

---

## 比较速览

| 比较维度 | 论文 A｜What Do Correct Answers Reveal About Multi-Hop Visual Reasoning? A Controlled Benchmark with Verifiable Intermediate States | 论文 B｜Can Frozen Vision-Language Models Improve Their Own Image Quality Rankings? | 论文 C｜Does Synthesized Audio Help Action Recognition Beyond Its Predicted Label? |
| --- | --- | --- | --- |
| 任务与设定 | 多跳视觉推理评测：给定照片、Python 函数截图或数字电路图，模型输出最终答案并报告指定中间值；基准共 5,877 题，留出 1,050 题评测五个模型。 | 无参考图像质量评估：给定冻结图像编码器与文本编码器及 16 个正/负质量提示词对，用校准后的单位方向给新图像打分，使排序与人类 MOS 更一致；覆盖五个数据库、八个编码器。 | 人类动作识别中的生成先验归因：在 NTU RGB+D 60 上为每个无声片段合成音频，训练 RGB+音频识别器，并用无波形预测标签嵌入等控制判断音频分支的贡献来源；不评估可执行机器人动作或闭环控制。 |
| 关键改动与机制 | 用可执行有向无环图同时做问题构造与核验：构造时删条件重放确认每个观测必要且答案唯一，评测时把回复中的中间值与图中操作传递的值逐项比对；程序与电路在固定图像上改变计算深度。 | 不改模型、不加标签，只改比较伙伴：按“同一源照片+同一失真类型”分组，用文本分数在组内选最高分与最低分版本，取视觉特征差跨场景汇总为更新向量 m，令 v=U(t+m) 作为新打分方向。 | 把生成内容与生成条件拆成可比较的输入源：保持视觉编码器、两个头、门控、融合规则、损失与超参不变，只把音频特征替换为 VLM 预测标签的可学习嵌入（PCE-pred），并设音频置零、标签平滑、真值标签上界等对照。 |
| 实验协议与证据 | 五个模型各答 1,050 道留出题（250 照片、400 Python、400 电路），汇总 5,250 条原始图像回复；4,406 条终答正确中 372 条（8.4%）含明确中间错误，185 条（4.2%）未解决；Python 与电路全状态准确率分别为 92.8% 与 79.3%。 | 在 TID2013 的 600 个组上校准一次，同一方向用于五个数据库；八个编码器五库平均 SRCC 从 0.671 提到 0.746，PLCC 从 0.678 提到 0.762；40 个编码器-数据库组合中 36 个提升 SRCC；随机翻转特征差符号后平均增益消失（0.670）。 | NTU RGB+D 60 的 X-Sub 与 X-View 两个协议，McNemar 精确检验；Full 在 X-Sub 为 95.78%、X-View 为 98.18%，PCE-pred 为 95.89% 与 98.23%，差异不显著（p=0.43 与 0.66）；Audio-zero 显著下降（p=6.7×10^-8 与 3.3×10^-6）；RGB+LS 与 Full 无显著差异（p=0.79 与 0.39）。 |
| 成立条件与局限 | 结论要求模型被要求报告指定中间值且评测能拿到回复或保存轨迹；Luna 与 Haiku 只暴露可见回复，不能跨证据设置排全状态准确率名次；即使报告值全对也无法判断模型是否真正依赖这些值；照片域深度比较不是匹配比较。 | 有效前提是目标属性在组内变化而非主要跨场景变化；混合场景去掉 56.7% 的平均 SRCC 增益；SC2（ViT-L/14）相对 Q-Debias 的平均 SRCC 优势为 0.006，95% 区间 [-0.008, 0.022] 包含零，且在三个真实失真数据库上落后；SUN 与鞋子属性跨任务迁移下降。 | 控制实验为单种子、全局批大小 128，与第 4 节批大小 224 的跨组数字不可直接比较；不显著不等于等价性证明；控制只匹配 Top-1 标签，不匹配生成器完整条件；控制设定下未重跑纯 RGB 基线；结论限于一个基准、一个 VLM、一个视频到音频模型和一个融合架构。 |
| 不能说明什么 | 不能证明模型真的依赖了所报告的中间值；不能分离电路冲突多于 Python 是误读门还是更容易隐藏早期错误；不能把照片域深度结果当作匹配比较；不能判断各构造组件（可执行图、必要性检查）的逐项贡献。 | 总分数范围增大不保证排序改善；理论保证依赖独立高斯噪声假设，相关噪声可导致校准偏差；不能自动判断某属性是否适合固定场景分组；材料未提供逐编码器的组件级消融。 | 不能证明音频没有信息，只表示未检测到声学内容的准确率优势；不能说明真实音频在同一设定下的表现（NTU RGB+D 无记录音频）；不能识别具体机制，只能给出与结果一致的解释；不能做策略级机器人学习验证。 |

## 证据边界

三篇论文是同一 VLM 方向下的并行方案，分别处理多跳推理核验、图像质量排序校准与生成先验归因，没有证据表明存在继承或引用关系。各论文的数据集、指标、预算与比较协议不同（论文 A 为 5,250 条回复的准确率与全状态准确率，论文 B 为五库平均 SRCC/PLCC，论文 C 为 NTU RGB+D 两个协议的 Top-1 与 McNemar 检验），因此不排统一榜、不给出跨论文名次或综合评分。文中数字仅用于说明各论文自身的机制差异与成立条件，不能跨论文直接比较。

- 继承箭头：不绘制（没有证据支持继承/引用关系）
- 排名政策：不排统一榜；不同协议、数据集与预算下的数字不直接横向比较。

---

## 论文 A｜What Do Correct Answers Reveal About Multi-Hop Visual Reasoning? A Controlled Benchmark with Verifiable Intermediate States

> **本篇主线：**正确答案可能掩盖中间错误：用可执行图验证多跳视觉推理的中间状态。

- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 原文链接：https://arxiv.org/abs/2612.43540v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

多跳视觉推理要求模型在图像上做一连串选择或计算，最后给出一个答案。现实中的评测通常只看最终答案对不对，但论文开篇就给出一个反例：模型在找“离滑板 A 与最远自行车中点最近的物体”时，把最远自行车选成了 E（正确是 D），却仍然给出了正确答案 B，因为 B 同时是这两个错误中点中较近的那个。也就是说，两条不同的视觉决策序列可以通向同一个答案。

这篇论文值得读的地方在于，它没有停留在“最终答案准确率”上，而是追问：模型答对时，中间状态有多少是错的？它把问题、参考解和模型回答放在同一张可执行图上，使得中间值可以被逐项核对，并且能在固定图像上改变计算深度，观察“答对”与“过程正确”之间的差距如何随深度变化。

论文的出发点是：如果一张照片里只有一辆自行车，问“最远的那辆”只是多了一步，并没有真正要求比较；如果去掉某个条件后答案仍然唯一，这个条件就不是必要的。因此，一个受控的多跳基准需要同时满足两件事：每个条件对答案都是必要的，并且中间状态可以被验证。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇工作属于 VLM 的多跳视觉推理评测线，具体任务是构建一个带可验证中间状态的受控基准，并评估模型在给出最终答案时，其报告的中间值是否与参考计算一致。它覆盖三个视觉域：照片上的空间选择与运动排序、Python 函数截图上的返回值预测、数字电路图上的寄存器更新。

*任务设定：输入、输出与成功标准*

| 维度 | 内容 |
| --- | --- |
| 输入 | 带标记的照片、Python 函数截图、数字电路图，以及一个多跳问题 |
| 输出 | 最终答案，以及（在可检查时）中间状态值，如选中的物体、函数返回值、寄存器字 |
| 成功标准 | 最终答案正确（FA）；以及所有规定的中间值都被证据支持（FSA） |
| 失败类型 | 最终答案错误/缺失/截断记为 W；答案正确但中间值矛盾记为 E；答案正确但中间值缺失或歧义记为 U |
| 深度定义 | 问题被表示为有向无环图，输入深度为 0，操作节点深度为 1 加父节点最大深度，答案节点深度为参考深度 |

基准共 5,877 道题，其中 1,050 道为留出评测题。留出集包含 250 道照片题（106 张照片）和每个计算域各 400 道题；每个计算域有 100 个程序或电路，每个在深度 3 到 6 各出一道题，同一系列内图像固定。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，多跳问题里的某些条件可能对答案并不必要：论文在 CLEVR 和 GQA-Sub 上做条件删除实验，发现大量编辑后答案不变。第二，即使条件必要，检查最后一个对象也常常无法发现前面的选择错误：在串行 CLEVR 程序上做单对象替换，检查最后一个对象只能检测 28.0% 的保持答案的替换，即使每题选最有信息的位置也最多 47.7%。第三，支持性问题或步骤评分方法要么只测孤立操作，要么依赖语义相似度，不能核对模型在单次回答中实际报告的值。

**前作/既有路线及其局限**

- CLEVR、GQA 等组合式 VQA 基准：把问题描述为场景上的程序，但论文的条件删除实验显示，去掉最后一个属性过滤或关系后，大量问题的答案保持不变（GQA-Sub 上 10,296 次编辑中 4,228 次保留答案），说明问题未必真正要求该操作。
- 支持性问题与步骤一致性方法（如 GQA-Sub、SQuINT、TRACE 等）：测试单个操作的预测是否与组合问题的答案一致，但论文指出，即使完美定位最终物体，也无法区分前面两个被替换的对象。
- 多跳空间基准与视觉推理追踪器（MultihopSpatial、Visual Reasoning Tracer）：增加空间定位或要求定位中间物体，但论文的例子显示，定位最终球体仍无法区分圆柱和立方体。
- 程序生成与执行方法（VisProg、ViperGPT）：生成并执行程序来解视觉任务，论文借用其思路，执行生成问题的图来获得参考值，用于核对单次回答。
- 步骤评分方法（Math-Shepherd、MPBench、CRYSTAL）：学习给数学步骤打分、判断单步或按语义相似度与顺序评分，但论文要核对的是回答中报告的具体值，而不是步骤的语义相似度。

> **缺口一句话**
>
> 现有基准和评测要么无法保证每个条件对答案必要，要么只检查最终答案或孤立步骤，缺少一个能在同一可执行图上验证中间状态、并在固定图像上控制计算深度的受控评测。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“评测的构造与核对环节”，而不是改模型或改提示。理由来自问题签名本身：两条视觉决策序列可以通向同一个答案，所以只看最终答案无法判断模型走了哪条路。要检测中间错误，必须知道参考计算中每一步应该产生什么值，并且这些值在模型回答中可被观察到。

具体做法是：用同一张可执行有向无环图同时生成问题和参考状态；在构造阶段删除条件并重跑，检验答案是否仍然唯一；在评测阶段把模型回答中报告的值与图中操作之间传递的值逐项比对。对于程序和电路，还可以在固定图像上改变嵌套深度或更新次数，从而把“深度”作为受控变量。

> **改动逻辑**
>
> 把“答案对不对”拆成“答案对不对”和“中间状态是否被证据支持”两个分数，并用同一张图保证两者可比。这样，最终准确率与全状态准确率之间的差距就直接度量了“答对但过程有错或无法验证”的比例。

> **借力点、代价与适用边界**
>
> 借力点：程序与电路可以由同一份源描述渲染并计算输出，因此参考值可靠且可复现；照片则通过标记物体中心并用同一坐标计算距离和关系。代价：中间状态的可检查性依赖模型是否在回答或保存的推理轨迹中报告这些值；闭源接口只暴露最终回复时，很多中间值无法验证，会被记为 U。适用边界：该方法检查的是“报告出来的值”是否与参考一致，不能证明模型内部真的依赖了这些值；论文也明确说，即使所有报告值都正确，也无法判断模型是否使用了它们。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法的核心是把每道题表示成一张有向无环图，并在构造和评测两个阶段复用这张图。构造阶段用它检验条件的必要性；评测阶段用它生成参考中间值，并与模型回答逐项比对。下面按输入到输出说明。

*输入与输出*

| 阶段 | 输入 | 输出/产物 |
| --- | --- | --- |
| 构造 | 照片标记、程序源码、电路图 | 有向无环图、参考状态序列、必要性检验结果 |
| 评测 | 模型对问题的回答（及保存的推理轨迹） | 最终答案标签 W/F，中间状态标签 V/E/U |
| 深度控制 | 同一程序或电路图像 | 深度 3 到 6 的配对问题 |

**操作步骤**

1. **构建可执行图**：把问题表示为有向无环图：输入节点指向标记位置、程序参数或电路信号；每个操作节点记录它传给后继的值。输入深度为 0，操作节点深度为 1 加父节点最大深度，答案节点深度即参考深度。
2. **检验条件必要性**：对程序和电路，选择对同一初始状态的两个观测。要求两个观测的交集唯一确定初始状态，并且每个观测单独都不能确定答案。对照片，则通过删除条件并重跑程序，检查答案是否仍然唯一。
3. **生成参考中间值**：执行图，记录每个操作传给后继的值：照片中是选中的物体身份和运动约束，Python 中是函数返回值和隐藏位，电路中是寄存器字。这些值构成每道题的检查清单。
4. **核对模型回答**：从可见回复和保存的推理轨迹中提取模型报告的值。若最终答案错误、缺失、格式错误或截断，记为 W；若答案正确但至少一个采用的值与参考矛盾，记为 E；若所有规定值都被证据支持，记为 V；否则记为 U。
5. **计算分数**：用同一分母 N 计算最终准确率 FA 和全状态准确率 FSA，并分别报告 E/F 和 U/F，以区分“观察到错误”和“证据不足”。

**公式**

```text
$d(v)=1+\max_{u\in P(v)}d(u)$
```

**白话：**白话解释：一个操作节点的深度等于它所有父节点中最大深度加 1。输入节点深度为 0。答案节点的深度就是参考深度。这个定义把“计算需要多少层”变成可比较的数字。

**公式**

```text
$|C_{1}\cap C_{2}|=1,\qquad|\{f(s):s\in C_{i}\}|>1\quad(i=1,2).$
```

**白话：**白话解释：C_i 是与第 i 个观测相容的所有初始状态集合，f 把初始状态映射到答案。第一个条件要求两个观测合起来唯一确定初始状态；第二个条件要求每个观测单独都不能确定答案。这样两个观测对确定答案都是必要的。

**公式**

```text
$\mathrm{FA}=\frac{F}{N},\qquad\mathrm{FSA}=\frac{V}{N},\qquad\mathrm{FA}-\mathrm{FSA}=\frac{E+U}{N}.$
```

**白话：**白话解释：F 是最终答案正确的次数（V+E+U），N 是全部尝试次数，V 是所有中间值都被证据支持的次数。FA 是最终准确率，FSA 是全状态准确率，两者之差就是“答对但中间有矛盾或无法验证”的比例。

> **贯穿例子：电路中的错误寄存器值仍给出正确答案**
>
> 图 1 的电路有两个观测，分别约束同一个三位寄存器。两个观测合起来唯一确定初始字为 111。按参考计算，第一次更新得到 110，第二次更新得到 010，第三次更新得到最终答案 011。但模型在回答中把第二次更新写成 101；从 101 出发，第三次更新同样得到 011。于是最终答案正确，中间值却与参考矛盾，记为 E。如果模型只给出最终字 011，没有报告中间值，则记为 U，因为 011 本身无法区分 010 和 101。这个例子说明：检查初始状态和最终答案还不够，错误可能发生在两者之间。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在 1,050 道留出题上评估五个模型，每个模型对每道题回答一次，共 5,250 条原始图像回答。最终答案从可见回复评分；中间状态从回复和保存的推理轨迹中检查。GPT-6 Luna 和 Claude Haiku 5.5 的闭源接口只暴露回复，其余模型在保存轨迹时使用轨迹。

*主结果：各域最终答案与中间状态（原始图像，5,250 条回答）*

| 域 | 尝试数 | W | F | V | E | U | FA | FSA | E/F | U/F |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 照片 | 1,250 | 629 | 621 | 408 | 105 | 108 | 49.7 | 32.6 | 16.9 | 17.4 |
| Python | 2,000 | 60 | 1,940 | 1,856 | 54 | 30 | 97.0 | 92.8 | 2.8 | 1.5 |
| 电路 | 2,000 | 155 | 1,845 | 1,585 | 213 | 47 | 92.3 | 79.3 | 11.5 | 2.5 |
| 合计 | 5,250 | 844 | 4,406 | 3,849 | 372 | 185 | 83.9 | 73.3 | 8.4 | 4.2 |

在 4,406 条最终答案正确的回答中，3,849 条通过所有检查，372 条（8.4%）包含明确的中间值矛盾，185 条（4.2%）至少有一个值无法确定。明确错误占最终准确率（83.9%）与全状态准确率（73.3%）之间差距的三分之二。两个计算域的最终准确率都超过 90%，Python 比电路高 4.75 个百分点；在全状态评估下差距扩大到 13.55 个百分点，主要来自明确错误：Python 正确回答中矛盾率为 2.8%，电路为 11.5%。

在计算域中，267 条正确回答包含明确矛盾。其中 102 条的初始状态错误，1 条初始状态无法确定；其余 164 条（61.4%）的初始状态和最终答案都正确，错误发生在中间的函数调用（43 例）或寄存器更新（121 例）。只检查两端会漏掉每个证据组中超过一半的矛盾。

深度分析显示：在固定图像上，从深度 3 到 6，两个计算域的最终准确率都下降 4.6 个百分点，但全状态准确率在 Python 下降 9.8 个百分点、在电路下降 12.2 个百分点。最终与全状态准确率之间的差距在 Python 从 2.0 扩大到 7.2 个百分点（配对增加 5.2，95% 区间 [3.0,7.4]），在电路从 9.0 扩大到 16.6 个百分点（增加 7.6，[3.6,11.6]）。

> **读数字前先看条件**
>
> 这些数字来自五个模型各一次回答、原始图像、特定推理努力设置；中间状态的可检查性取决于接口是否暴露推理轨迹。论文明确说，不同证据来源下的全状态准确率不可直接跨模型排名。此外，深度增加时问题本身的操作也可能变化，因此“差距随深度扩大”是问题层面的观察，不等于每个操作错误率上升。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持主结果中的核心数字：4,406 条正确回答中 372 条（8.4%）有明确中间错误；Python 和电路最终准确率超过 90%，全状态准确率分别为 92.8% 和 79.3%；深度从 3 到 6 时差距分别扩大 5.2 和 7.6 个百分点。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **计算深度（固定图像，深度 3 到 6）** ｜ 状态：已报告
  - 设置：同一程序或电路图像，深度 3 到 6 各 100 题，五个模型，配对比较
  - 结果：最终准确率两域均下降 4.6 个百分点；全状态准确率 Python 下降 9.8、电路下降 12.2；FA-FSA 差距 Python 增加 5.2（[3.0,7.4]），电路增加 7.6（[3.6,11.6]）
  - 判断：深度增加时，最终答案与中间状态验证之间的差距扩大；明确矛盾是主要来源
- **视觉呈现方式（原始/纸张/屏幕）** ｜ 状态：已报告
  - 设置：同一问题和答案，渲染为模拟纸张和屏幕，共 8,000 条额外回答
  - 结果：电路最终准确率从 92.3% 降到纸张 62.1%、屏幕 84.8%；Python 从截图到纸张的损失从深度 3 的 16.0 个百分点扩大到深度 6 的 35.4 个百分点，配对增加 19.4（[13.4,25.4]）
  - 判断：视觉呈现显著影响最终准确率，且纸张损失随深度扩大；屏幕损失变化较小（1.8，[-1.2,4.8]）
- **推理努力设置（GPT-6 Luna Low vs Max）** ｜ 状态：已报告
  - 设置：同一 1,050 道原始题和 1,600 道渲染题，配对比较 Low 与 Max
  - 结果：原始图像上最终准确率从 26.1% 升到 88.8%，全状态准确率从 16.1% 升到 71.2%；Max 答对而 Low 答错的 683 题中，537 题通过所有状态检查，15 题有矛盾，131 题证据不足
  - 判断：提高推理努力大幅提升最终和全状态准确率，但仍有部分正确回答无法验证中间状态
- **证据来源（仅回复 vs 回复加保存轨迹）** ｜ 状态：已报告
  - 设置：按接口分组：Luna Max 和 Haiku Max 仅回复；GLM、DeepSeek、Qwen 使用回复加保存轨迹
  - 结果：仅回复组 2,100 条回答中 E/F=9.9%、U/F=9.0%；回复加轨迹组 3,150 条中 E/F=7.4%、U/F=0.7%
  - 判断：轨迹能减少无法确定的比例并暴露更多矛盾，但两组覆盖不同模型，差异不能单独归因于轨迹
- **条件必要性检验（删除条件后答案是否唯一）** ｜ 状态：已报告
  - 设置：在 CLEVR、CoGenT、GQA-Sub 上删除最后一个属性过滤或关系并重跑
  - 结果：GQA-Sub 10,296 次编辑中 4,228 次保留答案；CLEVR 149,947 次可编辑中 70,005 次同集合、6,519 次新集合但答案不变
  - 判断：现有基准中大量条件对答案并非必要，支持论文构造受控问题的动机
- **单对象替换下的检查位置覆盖** ｜ 状态：已报告
  - 设置：在 13,434 个串行 CLEVR 程序上做单对象替换并重放后缀
  - 结果：90,165 次保持答案的替换中，检查最后一个对象只检测 28.0%，每题选最有信息位置最多 47.7%；6,000 题需要检查每个选择位置
  - 判断：只检查最终对象不足以发现早期选择错误，需要按题确定检查位置
- **模型内部是否依赖报告值** ｜ 状态：未报告
  - 设置：论文讨论部分指出，即使所有报告值正确，也无法判断模型是否使用了这些值
  - 结果：材料未报告针对该问题的实验
  - 判断：这是方法边界，不是可消融组件；论文明确将其列为无法判断的事项
- **错误初始状态的重放分析（区分误读与隐藏错误）** ｜ 状态：未报告
  - 设置：论文讨论部分提出需要重放模型实际报告的错误的初始状态，并比较更新结果
  - 结果：材料未报告该实验
  - 判断：论文将其列为后续需要的工作，当前结果不能区分电路矛盾更多是因为误读门还是因为早期错误更容易被隐藏

这些分析说明：深度和视觉呈现会显著影响最终准确率，但中间状态验证揭示了最终准确率看不到的差距；证据来源会影响可验证性，因此跨接口比较全状态准确率需要谨慎。条件必要性检验和替换分析则支持了基准构造的动机：现有问题中大量条件并非必要，且只检查最终对象会漏掉早期错误。

**论文自述局限**

- 中间状态的可检查性取决于接口：闭源接口只暴露回复时，很多中间值无法验证，会被记为 U；论文因此避免跨证据设置按全状态准确率排名模型。
- 即使所有报告值都正确，也无法判断模型是否真的依赖了这些值；解释可能省略影响答案的线索。
- 重放无法发现标注与答案键共享的错误。
- 模拟视图同时改变了多个视觉因素，区间反映的是按来源抽样、每个输入和配置只运行一次的不确定性。
- 深度增加时问题本身的操作可能变化，问题层面的差距扩大不一定意味着每个操作错误率上升；参考图也可能高估求解器所需的工作量。
- 照片域的深度比较不是匹配比较，因为不同深度涉及不同任务，且深度 6 只有 13 道题。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在 5,250 条原始图像回答中，4,406 条最终答案正确，其中 372 条（8.4%）包含明确的中间值矛盾，185 条（4.2%）至少有一个值无法确定。
- Python 和电路的最终准确率都超过 90%，但全状态准确率分别为 92.8% 和 79.3%，差距主要来自明确矛盾。
- 在计算域 267 条有明确矛盾的正确回答中，164 条（61.4%）的初始状态和最终答案都正确，错误发生在中间步骤。
- 在固定图像上，深度从 3 到 6 时，最终与全状态准确率的差距在 Python 扩大 5.2 个百分点、在电路扩大 7.6 个百分点。
- 现有基准中大量条件对答案并非必要；只检查最终对象最多检测 47.7% 的保持答案的单对象替换。

**结论成立的条件**

- 结论基于五个模型各一次回答、特定推理努力设置和原始图像；渲染视图和 Low/Max 比较是额外分析。
- 中间状态验证依赖模型在回复或保存轨迹中报告的值；仅回复接口下无法验证的值被记为 U，而不是错误。
- 深度比较在程序和电路上使用固定图像，但问题中的操作可以变化；照片域的深度比较不是匹配比较。
- 条件必要性检验和替换分析是在 CLEVR、CoGenT、GQA-Sub 等外部基准上做的，用于支持基准构造动机，不是对本基准模型的直接消融。

**仍不确定或未覆盖的部分**

- 模型内部是否真的依赖其报告的中间值，论文明确说无法判断。
- 电路矛盾多于 Python 是因为误读门更多，还是因为早期错误更容易被隐藏，论文说需要重放模型实际报告的错误初始状态来区分，材料未报告该实验。
- 不同证据来源（仅回复 vs 回复加轨迹）覆盖不同模型，差异不能单独归因于轨迹。
- 模拟视图同时改变多个视觉因素，无法分离单一因素的影响。
- 照片域深度 6 只有 13 道题，深度趋势的统计稳定性有限。

> **带走一句话**
>
> 最终答案正确不等于多跳视觉推理正确：在可执行图上核对中间状态，才能看到“答对但过程有错”的比例，而且这个比例随计算深度增加而扩大。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要 — “Of 4,406 responses with correct answers on the original images, 372 (8.4%) contain an explicit intermediate error.” 支持：主结果中正确回答里明确中间错误的比例为 8.4%。
- **[S2]** 摘要 — “Final accuracy exceeds 90% on both Python and circuits. Requiring evidence for every specified intermediate value yields full-state accuracies of 92.8% and 79.3%, respectively.” 支持：两个计算域最终准确率超过 90%，全状态准确率分别为 92.8% 和 79.3%。
- **[S3]** 摘要 — “In both domains, the gap between final and full-state accuracy grows as questions about the same image become deeper.” 支持：深度增加时最终与全状态准确率差距扩大。
- **[S4]** §I Introduction 第 1 段 — “In one response to this question, a model chose bicycle E. The farthest bicycle was D. Yet the model gave the correct answer, B, and correctly located it in the photograph.” 支持：背景中的反例：错误中间选择仍可给出正确答案。
- **[S5]** §II-A 第 2 段 — “On GQA-Sub, 4,228 of 10,296 edits preserve the answer.” 支持：现有基准中大量条件对答案并非必要。
- **[S6]** §II-B 第 2 段 — “Checking the last object detects only 28.0% of the substitutions. Even if we choose the single most informative position separately for each question, we detect at most 47.7%.” 支持：只检查最终对象不足以发现早期选择错误。
- **[S7]** §III-A 公式 (1) — “$d(v)=1+\max_{u\in P(v)}d(u).$” 支持：参考深度的定义。
- **[S8]** §III-C 公式 (2) — “$|C_{1}\cap C_{2}|=1,\qquad|\{f(s):s\in C_{i}\}|>1\quad(i=1,2).$” 支持：两个观测对确定初始状态和答案的必要性条件。
- **[S9]** §IV-B 公式 (3) — “$\mathrm{FA}=\frac{F}{N},\qquad\mathrm{FSA}=\frac{V}{N},\qquad\mathrm{FA}-\mathrm{FSA}=\frac{E+U}{N}.$” 支持：最终准确率、全状态准确率及其差距的定义。
- **[S10]** §V 表 IV — “Pooled | 5,250 | 844 | 4,406 | 3,849 | 372 | 185 | 83.9 | 73.3 | 8.4 | 4.2” 支持：主结果汇总表：5,250 条回答中 4,406 条正确，372 条矛盾，185 条无法确定。
- **[S11]** §V-B 第 3 段 — “In the remaining 164 (61.4%), both endpoints are correct. The error lies in a function call in 43 cases and a register update in 121 (Table S14).” 支持：多数明确矛盾发生在初始状态和最终答案都正确的中间步骤。
- **[S12]** §V-C 第 2 段 — “In Python the gap between the two scores grows from 2.0 to 7.2 points, a paired increase of 5.2 points (95% interval $[3.0,7.4]$ ).” 支持：Python 深度 3 到 6 的差距扩大 5.2 个百分点。
- **[S13]** §V-C 第 2 段 — “In circuits the gap grows from 9.0 to 16.6 points, an increase of 7.6 points ( $[3.6,11.6]$ ).” 支持：电路深度 3 到 6 的差距扩大 7.6 个百分点。
- **[S14]** §V-D 第 1 段 — “On circuits, final accuracy falls from 92.3% on the original diagrams to 62.1% on paper and 84.8% on screens (Table S18a).” 支持：视觉呈现方式对电路最终准确率的影响。
- **[S15]** §V-D 第 2 段 — “The drop in Python final accuracy from screenshot to paper grows from 16.0 points at depth three to 35.4 at depth six (Fig. 4).” 支持：Python 纸张呈现的准确率损失随深度扩大。
- **[S16]** §VI Discussion 第 5 段 — “We therefore avoid ranking models by full-state accuracy across evidence settings.” 支持：论文自述局限：不同证据来源下不应按全状态准确率排名模型。
- **[S17]** §VI Discussion 第 5 段 — “Even when every reported value is correct, we cannot tell whether the model relied on it.” 支持：论文自述局限：无法判断模型是否真的依赖报告值。
- **[S18]** §VI Discussion 第 6 段 — “Replay cannot catch errors shared by an annotation and its answer key.” 支持：论文自述局限：重放无法发现标注与答案键共享的错误。
- **[S19]** §VI Discussion 第 4 段 — “To separate these effects, we would need to replay the wrong starts that models actually reported and compare the resulting updates with their responses.” 支持：论文指出区分电路矛盾来源需要后续重放实验，材料未报告该实验。
- **[S20]** §VI Discussion 第 3 段 — “A widening gap at the question level need not imply a higher error rate per operation.” 支持：论文自述局限：问题层面的差距扩大不等于每个操作错误率上升。
- **[S21]** §V-C 第 4 段 — “Only 13 questions reach depth six. We therefore report the spatial results by depth without treating them as a matched comparison.” 支持：照片域深度比较不是匹配比较，深度 6 题量少。
- **[S22]** §V-A 第 1 段 — “Explicit errors account for two thirds of the gap between final accuracy (83.9%) and full-state accuracy (73.3%).” 支持：明确错误占最终与全状态准确率差距的三分之二。
- **[S23]** §V-A 第 2 段 — “Conflicts occur in 2.8% of correct Python responses and 11.5% of correct circuit responses.” 支持：Python 与电路正确回答中的矛盾率差异。
- **[S24]** §V-B 第 1 段 — “At least one alternative produces the reference answer on 197 of 400 circuit questions and just 16 of 400 Python questions.” 支持：电路问题更容易存在另一个初始状态给出相同答案。
- **[S25]** §V-B 第 2 段 — “Of the 475 correct circuit answers, 34 (7.2%) come with a wrong starting word. In Python the corresponding count is 2 of 495 (0.4%).” 支持：深度 3 时电路正确回答中错误初始状态的比例高于 Python。
- **[S26]** §V-C 第 3 段 — “All 23 Python conflicts at depth six occur on images for which the same model passed every check at depth three.” 支持：同一模型在同一图像上可以浅层全对、深层出现中间矛盾。
- **[S27]** §V-D 第 3 段 — “A possible explanation is that deeper questions ask for a different final operation.” 支持：深度变化可能伴随最终操作变化，是解释差距扩大的一个可能因素。
- **[S28]** §V-D 第 2 段 — “Well-formed but incorrect answers rise from 28 to 150 on paper and from 2 to 27 on the original screenshots.” 支持：纸张呈现下格式正确但答案错误的回答增加。
- **[S29]** §V 表 III — “Pooled | – | 49.7 | 97.0 | 92.3 | 83.9” 支持：五个模型汇总的最终准确率：照片 49.7、Python 97.0、电路 92.3、总体 83.9。
- **[S30]** §V 表 III — “GPT-6 Luna | Max. | 63.6 | 95.8 | 97.5 | 88.8” 支持：单个模型在三个域的最终准确率示例。
- **[S31]** §V 表 III — “Qwen3.5-4B | Max. | 41.6 | 93.3 | 79.8 | 75.8” 支持：小模型在三个域的最终准确率示例。
- **[S32]** §V 表 IV — “Photo | 1,250 | 629 | 621 | 408 | 105 | 108 | 49.7 | 32.6 | 16.9 | 17.4” 支持：照片域最终准确率 49.7、全状态准确率 32.6，矛盾与无法确定比例接近。
- **[S33]** §V 表 IV — “Python | 2,000 | 60 | 1,940 | 1,856 | 54 | 30 | 97.0 | 92.8 | 2.8 | 1.5” 支持：Python 域最终准确率 97.0、全状态准确率 92.8。
- **[S34]** §V 表 IV — “Circuit | 2,000 | 155 | 1,845 | 1,585 | 213 | 47 | 92.3 | 79.3 | 11.5 | 2.5” 支持：电路域最终准确率 92.3、全状态准确率 79.3。
- **[S35]** §V-A 第 2 段 — “Final accuracy exceeds 90% in both computational domains, with Python ahead of circuits by 4.75 percentage points. The difference grows to 13.55 points under full-state evaluation.” 支持：Python 与电路最终准确率差 4.75 个百分点，全状态评估下扩大到 13.55 个百分点。
- **[S36]** §V-C 第 1 段 — “From depth three to six, final accuracy falls by exactly 4.6 percentage points in both computational domains on fixed images (Fig. 3).” 支持：固定图像上深度 3 到 6 最终准确率两域均下降 4.6 个百分点。
- **[S37]** §V-C 第 1 段 — “Full-state accuracy falls by 9.8 points in Python and 12.2 in circuits.” 支持：深度 3 到 6 全状态准确率下降幅度。
- **[S38]** §V-C 第 2 段 — “Among 500 responses per depth, conflicts rise from 2 to 23 and unresolved cases from 8 to 13.” 支持：Python 深度 3 到 6 矛盾与无法确定数量的变化。
- **[S39]** §V-C 第 2 段 — “Conflicts account for 5.0 points of this increase and unresolved values for 2.6 (Table S17).” 支持：电路差距扩大中矛盾与无法确定各自的贡献。
- **[S40]** §V-C 第 3 段 — “In circuits, this holds for 50 of 59 conflicts (Fig. S2).” 支持：电路深度 6 的矛盾多数发生在同一模型深度 3 全对的图像上。
- **[S41]** §V-D 第 2 段 — “We observe this pattern in all three program families, with an overall increase of 19.4 points ( $[13.4,25.4]$ ).” 支持：Python 纸张损失随深度扩大的总体配对增加 19.4 个百分点。
- **[S42]** §V-D 第 2 段 — “For simulated screens, the gap widens by 1.8 points ( $[-1.2,4.8]$ ).” 支持：屏幕呈现下差距扩大不显著。
- **[S43]** §V-D 第 3 段 — “Even in this comparison the gap between screenshots and paper grows by 12.0 points ( $[5.8,18.2]$ , Supplement G).” 支持：控制最终操作相同后，纸张损失仍随深度扩大 12.0 个百分点。
- **[S44]** §V-A 第 3 段 — “GPT-6 Luna accounts for 101 of the 108 unresolved responses (Table S16a).” 支持：照片域无法确定主要来自仅暴露回复的模型。
- **[S45]** §V-B 第 3 段 — “Checking only the endpoints would miss more than half the conflicts in each evidence group.” 支持：只检查初始和最终状态会漏掉多数中间矛盾。
- **[S46]** §V-B 第 3 段 — “For Luna and Haiku, we see this pattern in 77 of 144 cases from the replies alone.” 支持：仅回复接口下也能观察到端点正确但中间矛盾的模式。
- **[S47]** §V-B 第 3 段 — “For the other three models, we find it in 87 of 123 cases using replies and any saved traces (Supplement F.2).” 支持：使用回复加轨迹的模型中也观察到该模式。
- **[S48]** §VI Discussion 第 1 段 — “An operation can matter to the answer even when the answer fails to identify its result.” 支持：操作对答案重要，但答案本身不能识别该操作的结果。
- **[S49]** §VI Discussion 第 2 段 — “Although 6,000 of the programs in Sec. 2.2 require every selection to be checked, 441 admit no answer-preserving substitution at all (Table S7).” 支持：需要检查的位置因题而异，部分题不存在保持答案的替换。
- **[S50]** §VI Discussion 第 4 段 — “Longer questions also give a response more opportunities to fail a check.” 支持：更长的问题给回答更多失败检查的机会，是差距扩大的一个解释。
- **[S51]** §VI Discussion 第 4 段 — “The reference graph itself can overstate the work a solver needs.” 支持：参考图可能高估求解器所需工作量。
- **[S52]** §VI Discussion 第 5 段 — “All 796 correct native replies from Qwen3.5-4B contain only a final line.” 支持：部分模型的正确回复只含最终行，中间状态需依赖保存轨迹。
- **[S53]** §VI Discussion 第 5 段 — “Saved traces verify every required value in 727 cases and reveal conflicts in 62 (Table S15).” 支持：保存轨迹可以验证或揭示仅回复无法检查的中间状态。
- **[S54]** §VI Discussion 第 6 段 — “The simulated views vary several visual factors together.” 支持：模拟视图同时改变多个视觉因素，无法分离单一因素。
- **[S55]** §VI Discussion 第 6 段 — “Intervals reflect sampling across sources with one run per input and configuration.” 支持：区间反映按来源抽样、每个输入和配置只运行一次的不确定性。
- **[S56]** §VII Conclusion — “Across programs and circuits, more than half of the observed conflicts among correct answers occur between a correct start and a correct finish.” 支持：结论：多数明确矛盾发生在正确的初始状态和正确的最终答案之间。
- **[S57]** §VII Conclusion — “On the same images, deeper questions widen the gap between getting the answer right and supporting it with correct intermediate values.” 支持：结论：同一图像上更深的问题扩大最终答案与中间状态支持之间的差距。
- **[S58]** §III-D 第 1 段 — “Each of 100 programs and 100 circuits supplies one question at each depth from three to six.” 支持：留出集深度设计：每个程序或电路在深度 3 到 6 各出一题。
- **[S59]** §III-D 第 1 段 — “The evaluation set contains 250 questions on 106 photographs and 400 questions in each computational domain (Table II).” 支持：留出集规模：照片 250 题，每个计算域 400 题。
- **[S60]** §V 第 1 段 — “We pool 5,250 responses on the original (native) images.” 支持：主结果基于 5,250 条原始图像回答。
- **[S61]** §V 第 1 段 — “Each model answers each question once per view.” 支持：每个模型对每道题每个视图回答一次。
- **[S62]** §IV-A 第 2 段 — “The closed-source interfaces for GPT-6 Luna and Claude Haiku 5.5 exposed only replies.” 支持：部分闭源接口只暴露回复，影响中间状态可检查性。
- **[S63]** §IV-A 第 3 段 — “We accept explicit corrections and values uniquely implied by later steps.” 支持：评分规则接受显式修正和后续步骤唯一蕴含的值。
- **[S64]** §IV-B 第 1 段 — “We count an incorrect, missing, malformed or truncated final answer as W.” 支持：最终答案错误、缺失、格式错误或截断记为 W。
- **[S65]** §IV-B 第 1 段 — “A response with at least one adopted value that contradicts the reference receives E.” 支持：答案正确但至少一个采用值与参考矛盾记为 E。
- **[S66]** §IV-B 第 1 段 — “If the evidence supports every required value, it receives V.” 支持：所有规定值都被证据支持记为 V。
- **[S67]** §IV-B 第 1 段 — “Otherwise, one or more values are missing or ambiguous and we assign U (Supplement E.2).” 支持：值缺失或歧义且无矛盾记为 U。
- **[S68]** §III-C 第 1 段 — “Identifying a unique start is insufficient.” 支持：仅唯一确定初始状态还不够，还需每个观测单独不能确定答案。
- **[S69]** §III-C 第 3 段 — “Every tested bypass changes the answer on the 1,500 eligible Python questions and all 2,000 circuit questions.” 支持：绕过单个操作会改变答案，支持操作对答案的必要性。
- **[S70]** §III-C 第 3 段 — “At finer granularity, 177 questions contain unused assignments.” 支持：更细粒度下存在未使用的赋值，说明操作必要性需按粒度判断。
- **[S71]** §III-C 第 4 段 — “For each of the 2,000 schedules, every shallower candidate disagrees with the reference on at least one of the eight starts (Supplement B).” 支持：电路深度下界：更浅的候选调度在至少一个初始状态上与参考不同。
- **[S72]** §III-C 第 4 段 — “This bound concerns the function over all starts. Two starting words can still yield the same output on an individual question.” 支持：深度下界是关于所有初始状态的函数，单个问题上仍可能两个初始字给出相同输出。
- **[S73]** §III-B 第 1 段 — “We mark object centers on COCO images [14] and use the same coordinates to compute distances and spatial relations.” 支持：照片域使用标记中心坐标计算距离和空间关系。
- **[S74]** §III-B 第 2 段 — “We adapt return-value prediction [15] to screenshots of functions that share two hidden bits.” 支持：Python 域使用共享两个隐藏位的函数截图做返回值预测。
- **[S75]** §III-B 第 3 段 — “Here two measurements constrain a three-bit register.” 支持：电路域用两个观测约束三位寄存器。
- **[S76]** §III-A 第 2 段 — “In all three domains, we represent a question as a directed acyclic graph.” 支持：三个域的问题都表示为有向无环图。
- **[S77]** §III-A 第 2 段 — “Executing the graph records the value each operation passes to its successors.” 支持：执行图记录每个操作传给后继的值，作为参考中间状态。
- **[S78]** §III-A 第 2 段 — “The depth of the answer node is the reference depth.” 支持：答案节点深度即参考深度。
- **[S79]** §III-A 第 2 段 — “A solver using a different algorithm may take fewer steps.” 支持：参考深度不等于求解器实际所需步数。
- **[S80]** §III-A 第 1 段 — “A program or circuit lets us change the computation while keeping its visual description intact.” 支持：程序和电路允许在保持视觉描述不变的情况下改变计算。
- **[S81]** §III-A 第 1 段 — “We use photographs to study object selection in real scenes and the two computational domains to compare depths on matched images.” 支持：照片用于研究真实场景中的物体选择，计算域用于匹配图像上的深度比较。
- **[S82]** §III-C 第 2 段 — “All 5,877 graphs reproduce their answer keys.” 支持：所有 5,877 张图都能复现答案键。
- **[S83]** §IV-A 第 1 段 — “For the circuit in Fig. 1, we check the starting word and the first two updates.” 支持：电路检查初始字和前两次更新，第三次更新给出最终答案。
- **[S84]** §IV-A 第 1 段 — “We can thus check a register value without prescribing how to evaluate the gates.” 支持：检查寄存器值不规定如何评估门，允许不同求解算法。
- **[S85]** §IV-A 第 2 段 — “We take the intersection of the fields specified for all configurations and views before inspecting any reported values.” 支持：检查清单在查看回答前确定，避免事后选择。
- **[S86]** §IV-A 第 2 段 — “At depth five, 57 of the 100 Python questions require four intermediate values because two calls feed a common operation.” 支持：分支影响检查清单长度。
- **[S87]** §IV-A 第 3 段 — “We score final answers from visible replies alone.” 支持：最终答案仅从可见回复评分。
- **[S88]** §IV-A 第 3 段 — “For intermediate values, we examine the reply and any saved reasoning trace.” 支持：中间值从回复和保存的推理轨迹检查。
- **[S89]** §IV-A 第 3 段 — “GPT-6.3 Astra reviewed the saved traces.” 支持：保存轨迹由 GPT-6.3 Astra 审查。
- **[S90]** §IV-A 第 3 段 — “We manually checked ambiguous cases and audited a stratified sample of correct answers (Supplement E.2).” 支持：歧义案例人工检查，正确回答做分层抽样审计。
- **[S91]** §IV-A 第 3 段 — “In Fig. 1, the final word 011 alone cannot distinguish 010 from 101.” 支持：最终字本身无法区分两个中间值。
- **[S92]** §IV-B 第 2 段 — “We report $E/F$ and $U/F$ separately.” 支持：分别报告矛盾率和无法确定率。
- **[S93]** §IV-B 第 2 段 — “Only the former counts correct answers with an observed error.” 支持：只有 E/F 计入观察到错误的正确回答。
- **[S94]** §IV-B 第 2 段 — “The latter measures how often the available record leaves the computation unresolved.” 支持：U/F 度量可用记录留下未解决计算的比例。
- **[S95]** §V 第 1 段 — “We use one setting per model (Table III) and compare two effort settings of GPT-6 Luna separately in Supplement H.” 支持：主比较每个模型一个设置，Luna 的两个努力设置单独比较。
- **[S96]** §V 第 1 段 — “For paired comparisons we average differences across models within each source image and bootstrap over sources (Supplement E.1).” 支持：配对比较按来源图像平均模型差异并对来源自助抽样。
- **[S97]** §V-A 第 1 段 — “Of 4,406 correct answers, 3,849 pass every check, 372 contain a conflicting value and 185 leave at least one value unresolved (Table IV).” 支持：正确回答的三种结果分布。
- **[S98]** §V-A 第 2 段 — “Unresolved values are less common in both domains (1.5% and 2.5%, respectively).” 支持：两个计算域无法确定率较低。
- **[S99]** §V-A 第 3 段 — “On photographs, conflicts and unresolved values occur about equally often.” 支持：照片域矛盾与无法确定比例接近。
- **[S100]** §V-A 第 3 段 — “Only its visible reply was available, so a correct answer without further evidence leaves the earlier selections unverified.” 支持：仅回复接口下，正确回答缺少进一步证据时早期选择无法验证。
- **[S101]** §V-B 第 1 段 — “Could the model start from the wrong register word, carry out every update correctly and still give the right answer?” 支持：提出错误初始状态仍给出正确答案的可能性。
- **[S102]** §V-B 第 1 段 — “In the circuit of Fig. 1, for example, three other starting words also end in 011 (Table S3).” 支持：图 1 电路中有三个其他初始字也以 011 结束。
- **[S103]** §V-B 第 2 段 — “At depth three both domains require exactly one intermediate value, the starting state.” 支持：深度 3 时两个计算域只要求一个中间值，即初始状态。
- **[S104]** §V-B 第 2 段 — “The difference is already visible when the two checklists have the same length (Table S13).” 支持：在检查清单长度相同时，电路与 Python 的初始状态错误差异已可见。
- **[S105]** §V-B 第 3 段 — “Across all depths, 267 correct Python and circuit answers contain an explicit conflict.” 支持：计算域所有深度共有 267 条正确回答含明确矛盾。
- **[S106]** §V-B 第 3 段 — “The starting state is wrong in 102 responses and unresolved in one.” 支持：267 条矛盾中 102 条初始状态错误，1 条无法确定。
- **[S107]** §V-C 第 2 段 — “Conflicts rise from 2 to 23 and unresolved cases from 8 to 13.” 支持：Python 深度 3 到 6 矛盾从 2 升到 23，无法确定从 8 升到 13。
- **[S108]** §V-C 第 3 段 — “In circuits, this holds for 50 of 59 conflicts (Fig. S2).” 支持：电路深度 6 的 59 个矛盾中 50 个发生在深度 3 全对的图像上。
- **[S109]** §V-C 第 3 段 — “A model can thus solve one question about an image in full and give a correct answer with an intermediate error on a deeper question.” 支持：同一模型可在同一图像上浅层全对、深层出现中间错误。
- **[S110]** §V-C 第 3 段 — “The paired questions share an image but can involve different operations.” 支持：配对问题共享图像但可能涉及不同操作。
- **[S111]** §V-C 第 4 段 — “At depth five, 26 of 73 correct answers contain a conflict (Table S13).” 支持：照片域深度 5 时 73 条正确回答中 26 条含矛盾。
- **[S112]** §V-D 第 1 段 — “We render the programs and circuits on simulated paper and screens, keeping the questions and answers fixed.” 支持：渲染实验保持问题和答案固定。
- **[S113]** §V-D 第 1 段 — “This gives 8,000 additional responses.” 支持：渲染实验增加 8,000 条回答。
- **[S114]** §V-D 第 1 段 — “For each Python program, the same screenshot and paper rendering serve all four depths.” 支持：每个 Python 程序的同一截图和纸张渲染用于所有四个深度。
- **[S115]** §V-D 第 3 段 — “At depths four and six the last function and its public argument are identical within each program.” 支持：深度 4 和 6 的最终函数及公开参数在程序内相同。
- **[S116]** §VI Discussion 第 1 段 — “In Fig. 1, bypassing the second update sends 110 to the last update and gives the wrong answer, 010.” 支持：绕过第二次更新会给出错误答案 010。
- **[S117]** §VI Discussion 第 1 段 — “Substituting 101 instead gives the correct 011.” 支持：用 101 替代 010 仍给出正确 011。
- **[S118]** §VI Discussion 第 2 段 — “A useful place to check a visual decision is just before two alternatives become indistinguishable.” 支持：检查视觉决策的有用位置是两个替代方案变得不可区分之前。
- **[S119]** §VI Discussion 第 2 段 — “The need for a check depends on the particular scene.” 支持：检查需求取决于具体场景。
- **[S120]** §VI Discussion 第 3 段 — “Why do we observe more conflicts in circuits than in Python?” 支持：提出电路矛盾多于 Python 的原因问题。
- **[S121]** §VI Discussion 第 3 段 — “Models may misread gates more often than code, but a circuit can also hide an early mistake more easily.” 支持：两种可能解释：误读门更多，或电路更容易隐藏早期错误。
- **[S122]** §VI Discussion 第 3 段 — “More circuit questions admit another start with the same answer (Sec. 5.2).” 支持：更多电路问题存在另一个初始状态给出相同答案。
- **[S123]** §VI Discussion 第 4 段 — “For example, a solver can apply the inverse transformation to the anchor alone and rank the original points by distance.” 支持：求解器可以用不同算法减少步骤，参考图可能高估工作量。
- **[S124]** §VI Discussion 第 4 段 — “In our analysis of AlgoPuzzleVQA [17], some prescribed moves leave the queried sum unchanged (Supplements A and C).” 支持：外部基准中某些规定移动不改变查询和，支持参考图可能高估工作量的观点。
- **[S125]** §VI Discussion 第 5 段 — “What we can check depends on the interface.” 支持：可检查性取决于接口。
- **[S126]** §VI Discussion 第 5 段 — “Explanations can omit cues that influenced an answer [18], and the effect of changing a reasoning step varies across tasks [19].” 支持：解释可能省略影响答案的线索，改变推理步骤的效果因任务而异。
- **[S127]** §VI Discussion 第 6 段 — “Replay cannot catch errors shared by an annotation and its answer key.” 支持：重放无法发现标注与答案键共享的错误。
- **[S128]** §VI Discussion 第 6 段 — “The simulated views vary several visual factors together.” 支持：模拟视图同时改变多个视觉因素。
- **[S129]** §VI Discussion 第 6 段 — “Intervals reflect sampling across sources with one run per input and configuration.” 支持：区间反映按来源抽样、每个输入和配置只运行一次。
- **[S130]** §VII Conclusion — “A correct answer tells us least about an earlier decision when several choices lead to the same result.” 支持：结论：多个选择通向同一结果时，正确答案对早期决策提供的信息最少。
- **[S131]** §VII Conclusion — “In the opening example, the decisive evidence was the identity of the bicycle, even though the question asked for a different object.” 支持：开篇例子中决定性证据是自行车的身份，尽管问题问的是另一个物体。
- **[S132]** §VII Conclusion — “Across programs and circuits, more than half of the observed conflicts among correct answers occur between a correct start and a correct finish.” 支持：结论：计算域多数明确矛盾发生在正确初始状态和正确最终答案之间。
- **[S133]** §VII Conclusion — “On the same images, deeper questions widen the gap between getting the answer right and supporting it with correct intermediate values.” 支持：结论：同一图像上更深的问题扩大最终答案与中间状态支持之间的差距。
- **[S134]** §V 表 III — “GLM-5.3 Flash | High | 40.0 | 99.3 | 96.0 | 83.9” 支持：GLM 模型在三个域的最终准确率。
- **[S135]** §V 表 III — “DeepSeek-V4.1 Flash | Low | 46.0 | 99.3 | 92.0 | 83.8” 支持：DeepSeek 模型在三个域的最终准确率。
- **[S136]** §V 表 III — “Claude Haiku 5.5 | Max. | 57.2 | 97.5 | 96.0 | 87.3” 支持：Claude Haiku 模型在三个域的最终准确率。
- **[S137]** §V 表 IV — “Pooled | 5,250 | 844 | 4,406 | 3,849 | 372 | 185 | 83.9 | 73.3 | 8.4 | 4.2” 支持：汇总结果：最终准确率 83.9，全状态准确率 73.3，矛盾率 8.4，无法确定率 4.2。
- **[S138]** §V-A 第 1 段 — “Explicit errors account for two thirds of the gap between final accuracy (83.9%) and full-state accuracy (73.3%).” 支持：明确错误占最终与全状态准确率差距的三分之二。
- **[S139]** §V-A 第 2 段 — “The difference grows to 13.55 points under full-state evaluation.” 支持：全状态评估下 Python 与电路差距扩大到 13.55 个百分点。
- **[S140]** §V-A 第 2 段 — “Most of this separation comes from explicit errors.” 支持：差距主要来自明确错误。
- **[S141]** §V-B 第 2 段 — “Of the 475 correct circuit answers, 34 (7.2%) come with a wrong starting word.” 支持：深度 3 电路正确回答中 34/475 初始字错误。
- **[S142]** §V-B 第 2 段 — “In Python the corresponding count is 2 of 495 (0.4%).” 支持：深度 3 Python 正确回答中 2/495 初始字错误。
- **[S143]** §V-C 第 2 段 — “In circuits the gap grows from 9.0 to 16.6 points, an increase of 7.6 points ( $[3.6,11.6]$ ).” 支持：电路差距从 9.0 扩大到 16.6，增加 7.6 个百分点。
- **[S144]** §V-C 第 2 段 — “Conflicts account for 5.0 points of this increase and unresolved values for 2.6 (Table S17).” 支持：电路差距扩大中矛盾贡献 5.0 个百分点，无法确定贡献 2.6 个百分点。
- **[S145]** §V-D 第 2 段 — “The drop in Python final accuracy from screenshot to paper grows from 16.0 points at depth three to 35.4 at depth six (Fig. 4).” 支持：Python 纸张损失从深度 3 的 16.0 扩大到深度 6 的 35.4 个百分点。
- **[S146]** §V-D 第 2 段 — “We observe this pattern in all three program families, with an overall increase of 19.4 points ( $[13.4,25.4]$ ).” 支持：三个程序族都观察到该模式，总体增加 19.4 个百分点。
- **[S147]** §V-D 第 2 段 — “Well-formed but incorrect answers rise from 28 to 150 on paper and from 2 to 27 on the original screenshots.” 支持：纸张上格式正确但错误的回答从 28 升到 150，原始截图上从 2 升到 27。
- **[S148]** §V-D 第 3 段 — “Even in this comparison the gap between screenshots and paper grows by 12.0 points ( $[5.8,18.2]$ , Supplement G).” 支持：控制最终操作相同后，截图与纸张差距仍扩大 12.0 个百分点。
- **[S149]** §V-D 第 2 段 — “For simulated screens, the gap widens by 1.8 points ( $[-1.2,4.8]$ ).” 支持：屏幕呈现下差距扩大 1.8 个百分点，区间跨零。
- **[S150]** §V-A 第 3 段 — “GPT-6 Luna accounts for 101 of the 108 unresolved responses (Table S16a).” 支持：照片域 108 条无法确定中 101 条来自 GPT-6 Luna。

**论文自述局限**

- 中间状态的可检查性取决于接口：闭源接口只暴露回复时，很多中间值无法验证，会被记为 U；论文因此避免跨证据设置按全状态准确率排名模型。
- 即使所有报告值都正确，也无法判断模型是否真的依赖了这些值；解释可能省略影响答案的线索。
- 重放无法发现标注与答案键共享的错误。
- 模拟视图同时改变了多个视觉因素，区间反映的是按来源抽样、每个输入和配置只运行一次的不确定性。
- 深度增加时问题本身的操作可能变化，问题层面的差距扩大不一定意味着每个操作错误率上升；参考图也可能高估求解器所需的工作量。
- 照片域的深度比较不是匹配比较，因为不同深度涉及不同任务，且深度 6 只有 13 道题。

**建议后续验证**

- 在更多模型和更多接口（尤其是暴露完整推理轨迹的接口）上重复中间状态验证，检验 8.4% 矛盾率和深度趋势是否稳定。
- 重放模型实际报告的错误初始状态，比较其后续更新与回答，以区分电路矛盾更多是因为误读门还是因为早期错误更容易被隐藏。
- 设计实验检验模型是否真的依赖其报告的中间值，例如在保持最终答案不变的情况下扰动中间值，观察回答是否变化。
- 在视频和工具使用等新领域验证“在两个替代方案变得不可区分之前检查”的原则是否适用。
- 对模拟视图做单因素控制实验，分离纸张、屏幕、倾斜等视觉因素对准确率损失的各自贡献。
- 在照片域增加深度 6 的题量，或设计匹配的深度比较，以检验空间推理的深度趋势。

---

## 论文 B｜Can Frozen Vision-Language Models Improve Their Own Image Quality Rankings?

> **本篇主线：**冻结VLM用同场景同失真分组自比较，无训练校准质量排序方向。

- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 原文链接：https://arxiv.org/abs/2612.43536v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

无参考图像质量评估（IQA）要在没有原始清晰参考图的条件下预测人类评分。冻结的视觉-语言模型（VLM）可以零样本做这件事：把照片与“对焦清晰的照片”“模糊的照片”这类提示词对比，用文本方向与视觉特征的投影得到质量分数。问题在于，这个分数未必反映模型视觉特征里已经存在的质量差异。论文开篇给出一个具体现象：图1a中栏杆在图像A里更锐利，观看者给A更高评分，模型却给B更高分。

这个现象有两种解释：模型没有捕捉到锐度差异，或者视觉特征捕捉到了但文本分数没有反映出来。如果是后者，纠正排序所需的信息其实已经在模型内部。但直接拿模型自己的预测去纠正，又有强化同一错误的风险。论文要回答的问题是：冻结模型能否仅靠自己的比较，在没有人类评分、没有原始参考图的条件下，找回初始分数忽略的质量信息？

这篇论文值得读的地方在于它把“自校准”做成了一个可分析、可证伪的机制：不训练、不改编码器，只改一个评分方向向量；同时用理论分析区分“分数范围被放大”和“质量信息被恢复”，并用分组与配对干预实验说明什么条件下校准有效、什么条件下失效。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于“冻结视觉-语言模型做无参考IQA”这条线：图像和文本编码器都保持冻结，不训练、不用人类评分、不用原始参考图，只利用模型自身的文本分数和视觉特征来改进质量排序。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 一张待评图像x；一组预定义的正/负质量提示词对（论文用N=16对）；一组用于校准的图像分组（同场景、同失真类型的不同失真程度版本） |
| 输出 | 一个校准后的单位评分方向v，以及新图像的质量分数Q(x)=v^T f(x) |
| 成功标准 | 与人类平均意见分（MOS）的Spearman秩相关（SRCC）和Pearson相关（PLCC）在五个数据库上平均提升；校准一次后对新图像独立打分 |
| 约束 | 编码器冻结；无训练；无人类评分；无原始参考图；无提示词学习 |

论文在五个数据库上评估：CSIQ和KADID-10k含合成失真，LIVE Challenge、KonIQ-10k和SPAQ含真实失真。校准在TID2013的600个分组上做一次，同一个v用于五个数据库。八个编码器共享同一套16对提示词。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有路线各有卡点。视觉嵌入可以沿线性方向编码序数属性，取属性两端的样本相减就能估计排序轴；但对图像质量来说，如何识别“两端样本”本身就是难点。QualiCLIP在训练时利用已知失真等级，QDA依赖原始参考图建立排序。论文问：能否同时摆脱这两类信息？

**前作/既有路线及其局限**

- RankIQA、QualiCLIP：训练时使用已知失真等级，需要失真等级标签或训练过程。
- QDA：用与原始参考图的相似度给同一照片的多个版本排序，需要原始参考图。
- CLIP-IQA、ZEN-IQA、MA-CLIP等冻结VLM方法：直接用文本分数或属性聚合打分，分数可能忽略视觉特征中已有的质量差异。
- 自训练/测试时适应：用模型自身预测改进性能，但有强化自身错误的风险；论文指出IQA中两张图的分数差可以在模型仍排错时被拉大。
- 直接让模型在图像集合中选最高分和最低分：对场景的偏好会干扰选择，把场景内容与失真混在一起。

> **缺口一句话**
>
> 冻结VLM的文本分数可能漏掉视觉特征里已有的质量信息，而现有方法要么需要失真等级或原始参考图，要么直接信任自身预测而可能强化错误；缺少一种不依赖外部标签、又能控制场景混淆的自校准方法。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“评分方向”这个环节，而不是改编码器、加训练或换提示词。理由是：初始分数T(x)=t^T f(x)只用了视觉特征在文本方向t上的一个投影；两张图特征差中垂直于t的分量被分数完全忽略，但可能携带质量信息。如果能从模型自己的比较中估计出这个垂直分量，就可以旋转t，而不动任何特征。

关键取舍是“保持场景内容不变”：只在同一张照片、同一失真类型的不同失真程度版本之间比较，让模型自己选出组内最高分和最低分。这样场景内容在组内抵消，比较只反映失真程度；同时不需要失真等级标签，也不需要原始参考图。代价是必须事先有按场景和失真类型组织的分组，且分组方式本身成为方法的一部分。

> **改动逻辑**
>
> 文本分数只负责“选谁和谁比、谁高谁低”，选完之后分数就被丢弃；真正用来更新方向的是被选两张图的完整视觉特征差。这样即使模型排错了一些对，跨场景汇总时反复出现的质量线索仍可能相互加强，而场景特有的变化相互抵消。

> **借力点、代价与适用边界**
>
> 借力点：视觉嵌入的线性可排序性，以及同场景分组对场景混淆的控制。代价：需要预先分组；更新方向可能转得过大（论文用平行分量限制旋转，并测试了减半更新）；分组假设“质量变化沿同一方向”在跨场景或属性主要随场景变化时可能不成立。适用边界：论文在IQA上验证，并初步测试了场景属性、鞋子属性和计数任务，其中SUN属性、鞋子属性等出现下降。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

SC2（self-calibration by comparison）分三步：先用提示词对构造文本评分方向t；再在每个同场景同失真类型的分组里用文本分数选出最高分和最低分两张图；最后汇总所有组的视觉特征差，得到更新向量m，把t旋转为v，用v给新图像打分。整个过程编码器冻结，校准一次后新图像独立打分。

*输入输出一览*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 构造文本方向 | N=16对正/负质量提示词 | 单位方向t |
| 选择比较对 | 每个分组内所有图像的文本分数T(x) | 组内最高分图x_c^H和最低分图x_c^L |
| 校准方向 | 所有组的视觉特征差d_c | 更新向量m，校准方向v=U(t+m) |
| 测试打分 | 新图像x的视觉特征f(x) | Q(x)=v^T f(x) |

**操作步骤**

1. **构造文本评分方向**：对每对提示词(p_j^+, p_j^-)，取单位文本嵌入之差并归一化，再对N对求和后归一化，得到t。每对等权。
2. **按场景和失真类型分组并选端点**：把同一张照片、同一失真类型的不同失真程度版本放在一组；用T(x)=t^T f(x)在组内选最高分和最低分两张图。选择只依赖组内相对顺序，分数不需要跨场景可比。
3. **汇总视觉特征差**：对每组计算d_c=f(x_c^H)-f(x_c^L)，按总特征距离S=sum_c ||d_c||归一化后求和，得到m。方向一致时||m||接近1，相互抵消时变小。
4. **旋转评分方向并打分**：令v=U(t+m)，用Q(x)=v^T f(x)给新图像打分。t的平行分量保留在m中，用来限制垂直分量能把t转多远。

**公式**

```text
t = U( sum_j U(e(p_j^+) - e(p_j^-)) ),  m = (1/S) sum_c d_c,  v = U(t + m),  Q(x) = v^T f(x)
```

**白话：**白话解释：t是提示词对给出的初始质量方向；d_c是每组最高分图与最低分图的视觉特征差；S是所有组特征差长度之和，用来让方向一致时m大、相互抵消时m小；v是t加上m后归一化的新方向；Q(x)是新图像特征在v上的投影，即校准后的质量分数。

> **贯穿例子：图1a的桥栏杆**
>
> ViT-L/14初始用文本分数给两张桥栏杆照片打分，把更模糊的B排在更清晰的A前面。SC2在TID2013的600个分组上校准一次，得到新方向v；用同一套视觉特征重新打分后，A排在B前面，与观看者一致。校准没有用A、B这两张图，也没有用人类评分或原始参考图。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：八个编码器（CLIP RN50、ViT-L/14、OpenCLIP、SigLIP、SigLIP 2、PE-Core、EVA-02、MobileCLIP2）共享16对提示词；在TID2013的600个分组上校准一次，同一个v用于CSIQ、KADID-10k、LIVE Challenge、KonIQ-10k、SPAQ五个数据库；图像短边上限448像素，取全图和四个象限共五个视图的平均嵌入。

*表1：八个编码器在五个数据库上的平均SRCC/PLCC（来自材料表1）*

| 评分方向 | CSIQ | KADID | LIVE-C | KonIQ | SPAQ | Mean |
| --- | --- | --- | --- | --- | --- | --- |
| Text alone | 0.655 / 0.665 | 0.607 / 0.606 | 0.700 / 0.701 | 0.655 / 0.690 | 0.737 / 0.726 | 0.671 / 0.678 |
| Text + random signs | 0.656 / 0.665 | 0.606 / 0.605 | 0.699 / 0.701 | 0.653 / 0.688 | 0.736 / 0.725 | 0.670 / 0.677 |
| Visual update alone | 0.765 / 0.817 | 0.650 / 0.650 | 0.614 / 0.655 | 0.600 / 0.635 | 0.782 / 0.781 | 0.682 / 0.707 |
| Text + visual update (SC2) | 0.783 / 0.818 | 0.685 / 0.681 | 0.731 / 0.753 | 0.709 / 0.743 | 0.821 / 0.816 | 0.746 / 0.762 |

数字解读：SC2把八个编码器的五数据库平均SRCC从0.671提到0.746，PLCC从0.678提到0.762。单独用视觉更新m在LIVE Challenge和KonIQ-10k上不如初始文本分数，但t+m的组合超过两者，说明平行分量和垂直分量互补。随机翻转特征差符号后平均增益消失（0.670/0.677），说明增益来自特征差的方向而非分数范围放大。论文报告SC2在40个编码器-数据库组合中的36个提升SRCC。

与现有方法比较（表2）：在表2列出的配置中，SC2（ViT-L/14）取得最高的五数据库平均SRCC/PLCC（0.791/0.806）。它在两个合成数据库上SRCC领先Q-Debias，但在三个真实数据库上落后；去掉任一合成数据库会反转两者的平均SRCC顺序。QDA（RN50）平均SRCC为0.759，高于SC2（RN50）的0.749；QDA（ViT-L/14）为0.558，低于SC2（ViT-L/14）。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 表1支持“SC2平均提升且组合优于单独分量”；正文支持“36/40提升”和“随机符号消除增益”；表2支持“SC2（ViT-L/14）在所列配置中平均最高，但与Q-Debias在合成/真实数据库上各有胜负”。

> **读数字前先看条件**
>
> 平均提升不等于每个编码器-数据库都提升：论文报告40个组合中36个SRCC提升，ViT-L/14和EVA-02在LIVE Challenge、KonIQ-10k上SRCC下降。表2的“最高平均”依赖五个数据库等权平均，去掉任一合成数据库会改变与Q-Debias的顺序。校准在TID2013上做一次，测试数据库与校准数据库不同，但分组方式依赖同场景同失真类型。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **随机翻转特征差符号（Text + random signs）** ｜ 状态：已报告
  - 设置：对SC2选出的每对特征差以1/2概率独立翻转符号
  - 结果：平均SRCC/PLCC为0.670/0.677，与Text alone的0.671/0.678基本持平
  - 判断：增益来自特征差的方向一致性，而非分数范围放大
- **单独视觉更新m vs 组合t+m** ｜ 状态：已报告
  - 设置：比较Visual update alone与Text + visual update
  - 结果：m单独在LIVE-C和KonIQ上低于t，但t+m在五个数据库上均最高
  - 判断：平行分量与垂直分量互补，组合优于任一单独分量
- **分组方式：同场景 vs 混合场景** ｜ 状态：已报告
  - 设置：保持文本分数不变，把每组五张图从同一场景改为来自不同场景
  - 结果：混合场景去掉56.7%的平均SRCC增益（0.703 vs 0.746）
  - 判断：保持场景内容不变是校准有效的主要因素
- **排序线索：文本分数 vs 已知失真等级 vs 参考图相似度** ｜ 状态：已报告
  - 设置：同场景分组下，分别用文本分数、已知失真等级、与原始参考图的相似度选端点
  - 结果：三者平均SRCC分别为0.746、0.744、0.743，相差在0.003以内
  - 判断：在控制场景后，提供失真顺序帮助很小；模型自身分数足以选端点
- **校准场景数量：4个场景 vs 25个场景** ｜ 状态：已报告
  - 设置：按场景和失真类型分组，只用4个场景（480张图）与全部25个场景（3000张图）比较
  - 结果：4个场景恢复90.7%的平均增益（0.739 vs 0.746），并超过25个场景随机分组的0.713
  - 判断：分组正确时少量场景即可获得大部分增益
- **每组配对数：1对端点 vs 全部10对协方差** ｜ 状态：已报告
  - 设置：SC2用组内最高最低分一对；协方差规则用全部10对特征差按分数差加权
  - 结果：从4组起两者平均SRCC差小于0.002；1-2组时协方差领先
  - 判断：端点配对在组数足够时与全配对效果相当
- **更新幅度：λ=1 vs λ=0.5** ｜ 状态：已报告
  - 设置：在U(t+λm)中把λ从1减到0.5
  - 结果：λ=0.5时40个测试全部提升，但平均SRCC/PLCC为0.741/0.754，低于λ=1的0.746/0.762
  - 判断：减小旋转可避免个别下降但牺牲平均增益
- **跨场景交换配对（选择前/选择后）** ｜ 状态：已报告
  - 设置：在同一失真类型内跨场景交换更失真图像（选择前）或交换低分图像（选择后）
  - 结果：选择前交换在相邻失真等级损失0.056、极端等级损失0.012；选择后交换只改变更新范数，QDA-SC2不变
  - 判断：比较伙伴通过影响端点选择起作用，相邻等级更敏感
- **提示词数量：4/8/16/32对** ｜ 状态：已报告
  - 设置：每类取1、2、4、8对提示词，重新计算t并重选端点
  - 结果：4对时SC2平均SRCC已高于初始16对；16对平均最高
  - 判断：校准缩小了提示词数量带来的差距，但默认16对最好
- **象限视图：全图 vs 五视图** ｜ 状态：已报告
  - 设置：校准和测试分别用全图或全图加四个象限
  - 结果：全图校准增益0.073，五视图0.075；象限主要改善测试表示
  - 判断：校准增益对视图数量不敏感
- **跨任务迁移：场景属性、鞋子属性、计数** ｜ 状态：已报告
  - 设置：把同一更新规则用于Transient Attributes、SUN、WhittleSearch、UT-Zappos50K、CountBench、CARPK、FSC147
  - 结果：Transient Attributes 8/8提升；SUN 0/8提升（0.244→0.213）；鞋子属性多数下降；CountBench 7/8提升；FSC147类内2/8提升
  - 判断：当属性主要随场景变化时，保持场景不变会移除信号本身
- **相关噪声下的偏差分析** ｜ 状态：已报告
  - 设置：理论分析中把各向同性噪声换成共同协方差Σ
  - 结果：等质量时条件均值Rk不必平行于t，归一化后偏差可能保留
  - 判断：相关特征变化可使残差在无质量差异时偏向场景变化方向
- **校准系数λ的完整扫描（除0.5和1外的取值）** ｜ 状态：材料缺失
  - 设置：材料只报告λ=0.5和λ=1
  - 结果：材料未提供其他λ值的结果
  - 判断：无法判断最优λ是否在两者之间
- **不同提示词措辞的独立消融** ｜ 状态：未报告
  - 设置：论文测试了三个公开提示词池和4/8/16/32对子集，但每个规模只测一组
  - 结果：论文自述差异同时反映数量和措辞
  - 判断：无法单独分离措辞效应

分析段落：消融的主线很清楚——增益来自特征差的方向一致性（随机符号消除增益），场景分组比失真顺序重要得多（混合场景去掉56.7%增益，而三种排序线索相差不到0.003），端点配对在组数足够时与全配对相当。代价方面：更新幅度过大时个别编码器-数据库下降（λ=1时36/40提升，λ=0.5时40/40但平均更低）；跨场景交换配对在相邻失真等级损失更大；跨任务迁移显示当属性主要随场景变化时，保持场景不变反而移除信号。理论分析还指出，相关噪声可在等质量时产生偏差，且小样本场景估计的协方差方向跨场景迁移性差（同半0.980，另一半0.297）。

**论文自述局限（材料中明确提到的）**

- 保持场景不变会掩盖其他属性的变化；对主要随场景变化的属性，这一限制会移除信号本身（第7、8节）。
- 质量方向可能随内容和失真类型变化；跨场景排序改进不一定成立（第4.2节）。
- 相关噪声可在等质量时使残差偏向场景变化方向（附录A.4）。
- 从少量场景估计的协方差方向跨场景迁移性差（附录G.4）。
- 提示词子集测试每个规模只测一组，差异同时反映数量和措辞（附录B）。
- 跨场景交换的相邻等级损失在KADIS上复现，但小MOS差距不必然预测大损失（附录G.3）。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 冻结VLM可以用自身文本分数选出同场景同失真类型的最高/最低分图像，用其视觉特征差校准评分方向，无需训练、人类评分或原始参考图。
- SC2在五个数据库上把八个编码器的平均SRCC从0.671提到0.746，PLCC从0.678提到0.762；40个编码器-数据库组合中36个SRCC提升。
- 在表2所列配置中，SC2（ViT-L/14）取得最高的五数据库平均SRCC/PLCC（0.791/0.806），但在三个真实失真数据库上SRCC落后Q-Debias。
- 保持场景内容不变比提供失真顺序更重要：混合场景去掉56.7%的平均增益，而文本分数、已知失真等级、参考图相似度三种排序线索的平均SRCC相差在0.003以内。
- 随机翻转特征差符号会消除平均增益，说明增益来自方向一致性而非分数范围放大。

**结论成立的条件**

- 校准分组按同一照片、同一失真类型组织；分组方式错误（混合场景）会大幅削弱增益。
- 质量变化在组内沿一个相对一致的方向；当属性主要随场景变化时（如SUN属性），同一限制会移除信号。
- 校准数据与测试数据来自不同数据库时平均增益成立，但个别编码器在真实失真数据库上可能下降。
- 更新幅度适中；λ=1时平均更高但并非全部提升，λ=0.5时全部提升但平均更低。
- 比较伙伴在相邻失真等级时更敏感；跨场景交换配对在相邻等级损失更大。

**仍不确定或未覆盖的部分**

- 材料未报告λ在0.5与1之间的完整扫描，无法判断最优更新幅度。
- 提示词措辞与数量的效应未分离（每个规模只测一组）。
- 跨任务迁移中SUN属性、鞋子属性下降的机制只做了相关性分析（场景内评分变化与增益的Spearman相关），未给出因果解释。
- 理论分析假设各向同性高斯噪声和跨组共享质量方向；真实特征的相关噪声和方向变化对校准的影响只有部分诊断。
- 与同方向其他工作的系统比较需与其他篇的证据对照后再比较；本篇材料只提供表2所列基线的结果。

> **带走一句话**
>
> 冻结VLM的文本分数可以只用来“选比较对象”，真正的质量信息可以从被选图像的视觉特征差中汇总出来；但前提是分组控制住了场景内容，且要控制旋转幅度——分组错了，信号会被场景偏好淹没。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.2 表1 — “Text + visual update (SC2) | $\mathbf{0.783}$ / $\mathbf{0.818}$ | $\mathbf{0.685}$ / $\mathbf{0.681}$ | $\mathbf{0.731}$ / $\mathbf{0.753}$ | $\mathbf{0.709}$ / $\mathbf{0.743}$ | $\mathbf{0.821}$ / $\mathbf{0.816}$ | $\mathbf{0.746}$ / $\mathbf{0.762}$” 支持：SC2在五个数据库上的平均SRCC/PLCC为0.746/0.762，高于Text alone的0.671/0.678
- **[S2]** §5.2 第2段 — “SC2 improves mean SRCC for all eight encoders and raises SRCC in $36$ of $40$ encoder–database pairs (Fig. B.1).” 支持：八个编码器平均提升，40个组合中36个SRCC提升
- **[S3]** §5.2 第2段 — “The order matters: randomizing the signs of the same feature differences removes the mean gain.” 支持：随机翻转特征差符号消除平均增益，说明增益来自方向一致性
- **[S4]** §5.3 第1段 — “Among the configurations in Table 2, SC2 with ViT-L/14 has the highest five-database means.” 支持：SC2（ViT-L/14）在表2所列配置中五数据库平均最高
- **[S5]** §5.3 第1段 — “It leads Q-Debias (Chen et al., 2026) in SRCC on both synthetic databases but trails it on all three authentic ones.” 支持：SC2与Q-Debias在合成/真实数据库上各有胜负
- **[S6]** §6.1 第2段 — “Drawing the five images from different scenes instead of one removes $56.7\%$ of the mean SRCC gain over the initial score (Table 3).” 支持：混合场景去掉56.7%的平均SRCC增益
- **[S7]** §6.1 第2段 — “Selecting the two endpoints by text score, known severity or similarity to the pristine image gives mean SRCCs within $0.003$ of one another.” 支持：控制场景后，三种排序线索的平均SRCC相差在0.003以内
- **[S8]** §6.2 第1段 — “With just four scenes, such groups recover $90.7\%$ of the mean gain from all $25$ and outperform random grouping with all $25$ (Table E.3).” 支持：4个场景恢复90.7%的平均增益，并超过25个场景随机分组
- **[S9]** §6.2 第2段 — “From four groups on, mean SRCC differs by less than $0.002$ (Table E.4).” 支持：从4组起端点配对与全配对协方差规则的平均SRCC差小于0.002
- **[S10]** §6.3 第2段 — “Mean SRCC falls for SC2 but stays unchanged for QDA-SC2, whose prototypes depend only on the two means.” 支持：选择后交换低分图像只改变SC2的更新范数，不改变QDA-SC2
- **[S11]** §6.4 第2段 — “With the default update, swapping partners costs $0.056$ in mean SRCC at adjacent levels and $0.012$ at the extremes.” 支持：跨场景交换配对在相邻失真等级损失0.056，极端等级损失0.012
- **[S12]** §7 表4 — “On FSC147, all eight encoders improve on pooled pairs, but only two improve within classes.” 支持：跨任务迁移中，FSC147类内只有2/8编码器提升
- **[S13]** §7 第2段 — “For every encoder, calibration raises mAP on unseen cameras but lowers it on SUN.” 支持：SUN属性上校准使mAP下降，说明保持场景不变会移除信号
- **[S14]** §4.1 第2段 — “Since $S>0$ whenever the scoring direction changes, any rotation by SC2 strictly increases the total score range, even on pure noise.” 支持：SC2在纯噪声上也会严格增大总分数范围，范围放大不等于排序改进
- **[S15]** §4.2 Proposition 4.1 — “Even if the model misranks some pairs, the expected residual points along $\mathbf{P}\mathbf{u}$ when quality varies within groups.” 支持：理论分析：组内质量有变化时，期望残差指向质量方向的正交分量
- **[S16]** §5.2 第3段 — “Yet for both encoders, SRCC rises on SPAQ and falls on LIVE Challenge and KonIQ-10k.” 支持：ViT-L/14和EVA-02在真实失真数据库上SRCC下降
- **[S17]** 附录C 第4段 — “At $\lambda=0.5$, both correlations improve over text in all $40$ tests. At $\lambda=1$, SRCC improves in $36$ and PLCC in $37$, but their means are higher ( $0.746/0.762$ vs. $0.741/0.754$ ).” 支持：λ=0.5时40个测试全部提升但平均更低；λ=1时平均更高但并非全部提升
- **[S18]** 附录G.4 第2段 — “The mean cosine with $\widehat{\boldsymbol{\Sigma}}_{\mathrm{scene}}\mathbf{t}$ is $0.980$ for the same half but $0.297$ for the other half” 支持：从少量场景估计的协方差方向跨场景迁移性差
- **[S19]** §5.1 第2段 — “We calibrate each encoder once on all $600$ groups and use the same $\mathbf{v}$ on five databases.” 支持：校准一次，同一个v用于五个数据库
- **[S20]** §5.2 第2段 — “Even with four prompt pairs, SC2 achieves higher mean SRCC than the initial score with all $16$ (Fig. B.2).” 支持：4对提示词时SC2平均SRCC已高于初始16对

**论文自述局限**

- 保持场景不变会掩盖其他属性的变化；对主要随场景变化的属性，这一限制会移除信号本身（第7、8节）。
- 质量方向可能随内容和失真类型变化，跨场景排序改进不一定成立（第4.2节）。
- 相关噪声可在等质量时使残差偏向场景变化方向（附录A.4）。
- 从少量场景估计的协方差方向跨场景迁移性差（附录G.4）。
- 提示词子集测试每个规模只测一组，差异同时反映数量和措辞（附录B）。
- 跨场景交换的相邻等级损失在KADIS上复现，但小MOS差距不必然预测大损失（附录G.3）。

**建议后续验证**

- 在更多编码器和更多数据库上验证SC2的平均增益与个别下降是否稳定，尤其是真实失真数据库。
- 系统扫描更新系数λ（0到1之间）和更新范数h，确认最优旋转幅度是否随编码器变化。
- 在提示词措辞固定、只改变数量的条件下重复提示词消融，分离数量与措辞效应。
- 在质量方向随场景或失真类型变化的设定下测试SC2，检验理论假设的边界。
- 在更多非IQA属性任务上验证“保持什么不变取决于要排序什么”这一结论。
- 与同方向其他冻结VLM校准方法在相同分组和相同特征上做对照，需与其他篇的证据对照后再比较。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43536/fig-01.png)

*图 1：Figure 1: A single calibration enables independent scoring of new images. (a) Pooling $600$ feature differences from TID2013 ( Ponomarenko et al., 2015 ) corrects ViT-L/14’s ranking of A and B, two images of a new scene in KADID-10k ( Lin et al., 2019 ) . (b) Calibration improves mean Spearman rank correlation (SRCC) across five databases for all eight encoders. ｜ 出处：https://arxiv.org/html/2612.43536v1/fig-t1-4.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43536/fig-02.png)

*图 2：Figure 2: Text scores select the pairs. Visual feature differences can change the ranking. (a) SigLIP ( Zhai et al., 2023 ) ranks each row by $T(x)=\mathbf{t}^{\top}\mathbf{f}(x)$ . Each row shows one scene and distortion type from TID2013 ( Ponomarenko et al., 2015 ) . (b) We pool the feature differences (gray arrows) across $600$ groups. (c) The angle shows the rotation measured for SigLIP. Only the component $\mathbf{r}$ of $\mathbf{m}$ perpendicular to $\mathbf{t}$ turns the scoring direction. (d) The calibrated unit vector $\mathbf{v}$ scores each new image independently. ｜ 出处：https://arxiv.org/html/2612.43536v1/fig-b5.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43536/fig-03.png)

*图 3：Figure 5: Pairs that are easier to rank by distortion level can yield lower SRCC after calibration. (a) SigLIP favors the sharper image within each TID2013 scene but the island across scenes. (b) Agreement is the fraction of pairs in which the image at the lower distortion level scores at least as high before calibration. (c) We fix each encoder’s rotation angle. Of the two circled settings, the within-scene pairs yield higher mean SRCC for every encoder. Curves average ten runs and eight encoders, with five databases in (c). ｜ 出处：https://arxiv.org/html/2612.43536v1/fig-t1-1.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43536/fig-04.png)

*图 4：Figure D.1: Orthogonal directions can give correlated scores. Each point represents one KADID-10k pair. We plot the initial margin $\mathbf{t}^{\top}\Delta\mathbf{f}$ against the margin correction $\mathbf{r}^{\top}\Delta\mathbf{f}/(1+\beta)$ (Eq. ( 9 )). The initial order agrees with viewers to the right of the dashed line, the calibrated order above the solid line. Color denotes the absolute gap in mean opinion scores (MOS). ｜ 出处：https://arxiv.org/html/2612.43536v1/fig-all_encoders.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43536/fig-05.png)

*图 5：Figure D.2: Calibration corrects more errors than it introduces. Each point is a KADID-10k pair whose order reverses in Fig. D.1 b. Arrows point to the image with the higher MOS or model score. Calibration favors the milder distortion in both examples, but viewers prefer it only in (a). ｜ 出处：https://arxiv.org/html/2612.43536v1/fig-I03_19_04.png*

![（Uncaptioned image）](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43536/fig-06.png)

*图 6：Table F.3: Swapping the lower-ranked images across scenes after selection. In the SigLIP example from Fig. 5 a, we exchange the two images on the right and keep the original winners (boxed). Reranking makes the blurrier island beat the sharper wall (red arrow). Gaps $g=1$ and $g=4$ compare adjacent and extreme distortion levels. Bold marks the best mean SRCC ( $\uparrow$ ) per row over ten runs, eight encoders and five databases. ｜ 出处：https://arxiv.org/html/2612.43536v1/fig-t16-1.png*

---

## 论文 C｜Does Synthesized Audio Help Action Recognition Beyond Its Predicted Label?

> **本篇主线：**合成音频的识别增益可被其预测标签直接替代，归因需对照控制。

- 方向：VLM / VLA
- 任务：VLM · arXiv cs.CV
- 原文链接：https://arxiv.org/abs/2612.43522v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

预训练生成模型正越来越多地被用来支持机器人学习：生成想象出的视觉计划、增广观测、合成缺失模态。一个常见的报告方式是“加了生成数据后下游指标变好了”，但论文指出，下游增益本身并不能说明生成流水线中到底是哪个组件带来了好处。生成信号可能通过其内容传递有用结构，也可能只是传递了条件输入里已经给出的语义信息，还可能只是改变了学习器的正则化效果。

这篇论文把上述归因问题放进一个受控的人类动作识别场景来研究。它选择 NTU RGB+D 60 这个没有音频通道的固定视角基准，用一条质量门控的生成流水线为每个片段合成音频，然后问一个很具体的问题：合成音频带来的识别提升，是否超过了直接把生成器预测的动作标签喂给识别器？论文的结论是一个带配对统计检验的负结果：在评估设定下，没有检测到合成音频相对无波形预测标签控制的显著优势。

这篇论文值得读的地方在于它把“性能增益”“模态依赖”“内容归因”三件事拆开：前两者可以同时成立而第三者不成立，而论文展示的正是这种情形。它同时发布 NTU60-AUDIO 数据集，并提出一套用于评估生成训练信号的控制协议，以及面向机器人学习的适配建议。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

从方向上看，这篇论文属于视觉-语言模型（VLM）与机器人学习交叉下的“生成先验评估”这条线：不是提出一个新的识别器或新的生成模型，而是设计对照实验来检验生成信号在多大程度上提供了超出其语义条件的预测价值。任务本身是受控的人类动作识别，论文明确说明这里的“action”指人类活动类别，不评估可执行的机器人动作或闭环控制。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | NTU RGB+D 60 的 RGB 视频片段（16 帧、224×224），以及为其合成的音频波形（或控制变体中的替代特征） |
| 输出 | 60 类人类动作的类别预测（Top-1 准确率） |
| 成功标准 | 在 X-Sub 与 X-View 两个协议上的 Top-1 准确率，并用 McNemar 精确检验比较配对逐样本预测 |
| 核心比较 | 完整 RGB+音频模型 vs. 无波形的预测标签嵌入控制（PCE-pred），以及正则化控制（RGB+LS）与上界控制（PCE-oracle） |

论文的贡献有三项：一个由两个协议上的配对统计检验支持的负结果；发布 NTU60-AUDIO 数据集；提出一套简短的控制协议（条件匹配、条件内打乱、正则化匹配、oracle 上界，配配对检验）以及面向机器人学习的适配建议。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在归因上。论文在相关工作里指出，生成先验用于机器人学习时，不同方法展示的是不同种类的好处：规划结构、观测多样性、目标域覆盖。但这些方法通常只报告下游增益，没有区分增益来自生成内容本身，还是来自生成时使用的语义条件。在感知任务里，文本到图像扩散模型生成的图像已被用来训练识别器，自动流水线也被用来生成和筛选领域特定合成数据集，但同样缺少“生成内容相对其条件标签是否还有额外价值”的对照。

另一方面，音频-视觉动作识别在自然有声的场景（第一人称、野外视频）里确实受益于音频，但 NTU RGB+D 这类固定视角室内基准是按 RGB、深度、骨架设计的，本身没有音频。视频到音频模型现在能为无声视频合成语义和时间上合理的音效，学习到的质量指标也让大规模筛选变得可行。这恰好使得“合成音频是否超出其语义条件带来识别增益”成为一个可检验的问题。论文还提醒，深度网络会利用最省力预测标签的信号，加一个模态并不保证网络按预期使用它，小幅度准确率提升也可能仅来自标签平滑这类正则化。

**既有路线及其局限**

- 生成先验用于机器人学习（如文本条件视频计划转动作、观测增广）：报告下游增益，但不识别流水线中哪个组件提供好处。
- 合成图像训练识别器、自动生成领域特定合成数据集：展示覆盖与多样性收益，但未与“直接提供条件语义”的对照比较。
- 有声场景的音频-视觉动作识别：音频与视觉自然共存，结论不能直接迁移到无声基准上的合成音频。
- 多模态训练中的捷径与正则化现象：提示增益可能来自正则化而非内容，但缺少在生成信号场景下的系统对照。

> **缺口一句话**
>
> 现有工作能证明“加了生成信号后指标变好、去掉会掉”，但没有证明“生成信号的内容本身”比它生成时所依赖的语义标签多提供了什么——这正是本文要补的归因缺口。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“评估环节”而不是改生成模型或识别器。理由在于：如果增益可能来自条件语义、内容或正则化三种来源，那么最直接的检验是固定识别器、融合方式、损失和所有超参数，只替换音频特征 $ mathbf{f}_{aud}$ 的来源。具体做法是构造一个无波形的预测标签嵌入控制（PCE-pred）：把合成时视觉-语言模型给出的 Top-1 预测标签 $ hat{c}$ 直接嵌入成与音频特征同维的向量，其余一切不变。如果完整音频模型并不比这个控制更好，那么就没有依据把增益归因于声学内容。

> **改动逻辑**
>
> 关键不是“再加一个更强的模型”，而是“把生成信号替换成它条件里已经有的语义标签，看性能是否还在”。这个控制把“内容贡献”和“条件语义贡献”分离开：若控制追平完整模型，说明音频分支带来的准确率也能由一个完全不接收音频的模型获得。

> **借力点、代价与适用边界**
>
> 借力点：合成流水线里视觉-语言模型已经为每个片段产出了预测标签 $ hat{c}$，把它存为合成元数据即可构造控制，不需要新数据，只需一次额外训练。代价：控制只匹配 Top-1 标签，不匹配生成器的完整条件（视频与生成描述），因此它检验的是“波形相对这个标签表示的额外预测收益”，而不是隔离每一个条件组件的贡献；此外控制运行使用单一种子、较小全局批大小，与主实验的数字不能跨组比较。适用边界：该比较适用于“生成信号以策略也能直接获得的语义为条件”的场景；论文对机器人策略的适配只是提议，未经策略级验证。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分两部分：先为 NTU RGB+D 60 的每个片段合成一条音频，构成 NTU60-AUDIO；再训练一个带残差 logit 融合的 RGB+音频识别器，并用预测标签控制检验音频内容的额外价值。

*输入输出一览*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 音频合成 | 8 帧均匀采样视频 + 含 NTU60 类名的提示词 | 动作描述、Top-k 标签（含 Top-1 标签 $ hat{c}$）、单声道 44.1 kHz 波形 |
| 质量门控 | 波形 + 视频 | 三项质量分数与是否通过阈值；未通过则重生成 |
| 识别器训练 | 16 帧 224×224 RGB 片段 + 32 kHz 音频的 128-bin log-mel 谱 | 60 类动作 logits |
| 控制实验 | 仅替换 $ mathbf{f}_{aud}$ 的来源（波形 / 标签嵌入 / 零） | 配对准确率与 McNemar 检验 |

**操作步骤**

1. **提示驱动的视频到音频合成**：Qwen3-VL-8B-Instruct 接收 8 帧均匀采样画面和提示词，提示词要求给出简短动作描述与合理伴随音效（如撞击、脚步、咳嗽），并包含 NTU60 类名列表以限制标签漂移；模型同时返回 Top-k 标签。MMAudio 以视频和生成文本为条件，生成单声道 44.1 kHz 波形。视觉-语言模型的 Top-1 标签记为 $ hat{c}$，按片段存为合成元数据。
2. **多指标质量门控与重生成**：每条波形按三项指标打分：生产质量（Audiobox-Aesthetics 的 PQ 轴）、感知干净度（PAM，基于 CLAP 的指标）、音视频同步（Synchformer 的零偏移概率）。每项阈值取分层 10% 子集（5,661 个片段）上的第 5 百分位。未全部通过的片段最多重生成三次；最终数据集中 4.75% 的片段仍至少有一项低于阈值。
3. **残差 logit 融合识别器**：视觉编码器 $E_{rgb}$ 为带时序移位模块的 X3D 骨干（沿用 EPAM-Net）；音频重采样到 32 kHz 后转为 128-bin log-mel 谱（10 ms 帧移），由从头训练的 MobileNetV3-Large 编码器 $E_{aud}$ 编码。两个头分别输出 logits，门控网络预测一个跨类共享的标量权重 $g$，最终 logits 为 RGB logits 加上 $g$ 倍的音频 logits。门控初始化为 $g approx 0$，使模型从纯 RGB 识别器起步。
4. **训练目标与门控退火**：损失由主分类损失、RGB 头交叉熵、音频头交叉熵和门控正则项组成；主损失与 RGB 头使用 Mixup 目标 $ tilde{y}$，音频头使用真实标签 $y$。门控目标 $ mu$ 从 0.05 线性退火到 0.15。两个编码器从头用 SGD 训练（学习率 0.05、权重衰减 $3 times 10^{-4}$、余弦调度、60 轮），输入为 16 帧 224×224 片段。模型共 2.68M 参数，纯 RGB 的 EPAM-Net 为 2.01M。
5. **预测标签控制**：所有控制变体保持 $E_{rgb}$、两个头、门控、融合规则、损失和全部训练超参数与完整模型一致，只改变 $ mathbf{f}_{aud}$ 的来源：PCE-pred 用可学习的 60 向量嵌入表查 $ hat{c}$（训练与测试时相同，测试时不使用真实标签）；PCE-oracle 用真实标签 $y$（仅作上界，不可部署）；RGB+LS 在训练和测试时给音频分支输入零，并在交叉熵项使用标签平滑（$ epsilon=0.05$）。

**公式**

```text
$g= sigma big(G([ mathbf{f}_{rgb}; mathbf{f}_{aud}]) big), qquad mathbf{l}_{final}= mathbf{l}_{rgb}+g , mathbf{l}_{aud}.$
```

**白话：**白话解释：门控网络 $G$ 把 RGB 特征和音频特征拼接后映射成一个标量，经 sigmoid 得到 0 到 1 之间的权重 $g$；最终分类 logits 等于 RGB logits 加上 $g$ 倍的音频 logits。$g$ 初始接近 0，所以模型一开始就是纯 RGB 识别器，音频分支的贡献由训练逐步学出来。

**公式**

```text
$ mathcal{L}= mathcal{L}_{main}( mathbf{l}_{final}, tilde{y})+ alpha_{rgb} , mathcal{L}_{CE}( mathbf{l}_{rgb}, tilde{y})+ alpha_{aud} , mathcal{L}_{CE}( mathbf{l}_{aud},y)+ beta ,(g- mu)^{2},$
```

**白话：**白话解释：总损失由四项组成——融合 logits 对 Mixup 目标的主损失、RGB 头对 Mixup 目标的交叉熵、音频头对真实标签的交叉熵，以及把门控 $g$ 拉向退火目标 $ mu$ 的平方正则项。$ tilde{y}$ 是 Mixup 后的软标签，$ mu$ 从 0.05 线性退火到 0.15，防止门控一开始就关掉音频分支。

> **贯穿例子：一个“咳嗽/打喷嚏”片段**
>
> 取一个 NTU60 的 sneeze/cough 片段。Qwen3-VL 看 8 帧后给出描述和 Top-1 标签 $ hat{c}$=sneeze/cough；MMAudio 据此生成含咳嗽声的波形；质量门控检查三项指标，若同步分数低于阈值则重生成。训练时，识别器看到 RGB 片段和这条音频的 log-mel 谱，门控 $g$ 逐渐从约 0 学到约 0.1 量级，音频 logits 以 $g$ 倍加到 RGB logits 上。控制实验里，PCE-pred 把这条波形整个换成 $ hat{c}$ 的嵌入向量，其余不变；如果它的准确率与完整模型无显著差异，就说明这条音频带来的识别收益可以由“知道 $ hat{c}$”直接获得。论文的逐类分析显示，sneeze/cough 是去掉音频后掉点最多的类别（+2.5 pp），但这与“音频只是传递了 $ hat{c}$”并不矛盾。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在 NTU RGB+D 60 的 X-Sub 与 X-View 两个协议上进行，比较配对逐样本预测，使用 McNemar 精确检验并报告不一致计数 $b/c$。主实验（§4）的完整模型在 X-Sub 上 95.54%、X-View 上 97.88%，相对复现的纯 RGB 基线 EPAM-Net（94.89%、97.82%）在 X-Sub 上有显著提升（$p=4.9 times 10^{-5}$），X-View 差异可忽略。测试时去掉音频（Audio-zero、Gate-zero）或跨片段打乱音频都会显著掉点，而类内打乱不显著。这些证据确立了性能增益与模态依赖。

*预测标签控制结果（Table 3，seed 0；$ Delta$ 与 $p$ 相对同一次运行的 Full）*

| 变体 | 测试用真值 | X-Sub Top-1 | X-Sub $ Delta$ | X-Sub $p$ | X-View Top-1 | X-View $ Delta$ | X-View $p$ |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Full | 否 | 95.78 | — | — | 98.18 | — | — |
| Audio-zero | 否 | 95.46 | $-$0.32 | $6.7 times 10^{-8}$ | 98.01 | $-$0.17 | $3.3 times 10^{-6}$ |
| PCE-pred | 否 | 95.89 | $+$0.12 | 0.43 | 98.23 | $+$0.05 | 0.66 |
| RGB+LS | 否 | 95.82 | $+$0.04 | 0.79 | 98.09 | $-$0.09 | 0.39 |
| PCE-oracle | 是 | 99.22 | $+$3.45 | $2.0 times 10^{-117}$ | 99.70 | $+$1.53 | $1.2 times 10^{-57}$ |

读这张表有四个要点。第一，音频分支不是惰性的：Full 再次显著优于 Audio-zero（$p=6.7 times 10^{-8}$ 与 $3.3 times 10^{-6}$），复现了 §4。第二，无波形的标签嵌入与音频打平：PCE-pred 在 X-Sub 上 95.89% 对 95.78%，X-View 上 98.23% 对 98.18%，差异均不显著（$p=0.43$ 与 $0.66$），不一致对平衡（254/273 与 162/171），点估计还略偏向控制。第三，仅靠正则化也相当：RGB+LS 与 Full 无显著差异（$p=0.79$ 与 $0.39$）。第四，完美类别先验会带来大得多的提升：PCE-oracle 达到 99.22% 与 99.70%，说明融合通路能利用干净的类别信号，而完整模型停留在含噪预测标签的水平，远低于这个上界。

> **读数字前先看条件**
>
> 控制运行使用 seed 0 和全局批大小 128（4 GPU×32），而 §4 主实验使用全局批大小 224（7×32）；两组数字不能跨组比较，只能各自组内比较。控制运行中 Full 为 95.78%/98.18%，接近原实验的 95.54%/97.88%，所有变体共享同一设置，因此配对比较内部有效。此外，不显著不等于等价：论文明确说单种子下未检测到优势，不能据此断言音频不含信息。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“完整模型相对纯 RGB 基线在 X-Sub 上有显著提升”；S2 支持“去掉音频会显著掉点，即存在模态依赖”；S3 支持“无波形预测标签控制与完整音频模型无显著差异，且点估计略偏向控制”。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **质量门控重生成（w/o QC 对比）** ｜ 状态：已报告
  - 设置：训练用单次合成、无质量感知重生成的音频，与完整质量门控流水线对比
  - 结果：w/o QC 为 95.45%（X-Sub）/97.73%（X-View），完整模型为 95.54%/97.88%
  - 判断：音频质量对准确率有影响，但幅度很小；论文未报告该差异的显著性检验
- **测试时音频消融（Audio-zero、Gate-zero）** ｜ 状态：已报告
  - 设置：测试时将音频输入置零，或强制门控 $g$ 为零
  - 结果：X-Sub 掉 0.32/0.26 pp（$p=4.6 times 10^{-8}$/$8.9 times 10^{-7}$），X-View 掉 0.16/0.18 pp（$p=1.1 times 10^{-4}$/$2.0 times 10^{-6}$）
  - 判断：模型预测依赖音频输入，确立模态依赖
- **音频打乱（Audio-shuffle 与 Class-shuffle）** ｜ 状态：已报告
  - 设置：跨全部片段打乱音频，或仅在每个真实类别内打乱音频
  - 结果：跨类打乱显著掉点（X-Sub $-$0.25 pp，$p=3.8 times 10^{-5}$；X-View $-$0.19 pp，$p=1.1 times 10^{-5}$）；类内打乱不显著（$+$0.10 pp，$p=0.081$；$+$0.05 pp，$p=0.19$）
  - 判断：类别层面的音频结构重要，但未检测到实例级对齐的贡献
- **预测标签控制（PCE-pred）** ｜ 状态：已报告
  - 设置：用 $ hat{c}$ 的可学习嵌入替换音频特征，其余不变
  - 结果：95.89%/98.23% 对 Full 的 95.78%/98.18%，$p=0.43$ 与 $0.66$
  - 判断：未检测到合成音频相对预测标签表示的额外准确率优势
- **正则化控制（RGB+LS）** ｜ 状态：已报告
  - 设置：音频分支输入零，交叉熵使用标签平滑 $ epsilon=0.05$
  - 结果：95.82%/98.09%，与 Full 无显著差异（$p=0.79$ 与 $0.39$）
  - 判断：仅靠正则化即可达到与完整音频模型相当的准确率
- **Oracle 上界（PCE-oracle）** ｜ 状态：已报告
  - 设置：用真实标签 $y$ 的嵌入替换音频特征，测试时使用真值
  - 结果：99.22%/99.70%，显著高于 Full（$p=2.0 times 10^{-117}$ 与 $1.2 times 10^{-57}$）
  - 判断：融合通路能利用干净类别信号；完整模型远低于该上界，说明瓶颈在预测标签的噪声而非通路
- **按预测标签 $ hat{c}$ 分组的条件内打乱** ｜ 状态：未报告
  - 设置：在共享同一预测标签 $ hat{c}$ 的片段组内打乱音频
  - 结果：论文明确说明未运行该实验
  - 判断：该控制被列为建议协议的一部分，但本文未做
- **控制设定下的纯 RGB 基线** ｜ 状态：未报告
  - 设置：在控制运行的批大小与种子设置下重跑纯 RGB 基线
  - 结果：论文明确说明未重跑，因此无法量化标签平滑相对纯 RGB 基线的提升
  - 判断：RGB+LS 的增益幅度无法与纯 RGB 基线直接比较
- **多随机种子方差** ｜ 状态：未报告
  - 设置：在多个种子上重复控制实验并报告均值与标准差
  - 结果：论文自述控制实验仅用单一种子，尚未测量种子方差
  - 判断：不显著结果不能确立等价性，需要多种子验证
- **预训练音频编码器或更丰富融合的消融** ｜ 状态：未报告
  - 设置：替换从头训练的小音频编码器或融合结构
  - 结果：论文自述研究只覆盖一种融合架构与从头训练的小音频编码器
  - 判断：不能排除预训练编码器或更丰富融合能提取本文未提取的信息

逐类分析（Table 4，基于 §4 原始训练运行，非 §5 控制运行）显示：去掉音频对 sneeze/cough 伤害最大（+2.5 pp），对 reading 和 giving sth. to other 各 +1.8 pp，而对 rub two hands 等少数类别反而略有帮助（$-$0.7 pp）。按类别分组，声音显著类（20 类）的音频移除掉点为 0.22 pp，弱音频类（40 类）为 0.36 pp——弱音频类掉得更多，这与“音频提供了声音特定证据”的预期相反。对齐差距（跨类打乱掉点减类内打乱掉点）在两组几乎相同（0.33 vs. 0.35 pp）。样本级分析（Table 5）显示，音频-视觉模型纠正了 EPAM-Net 在“动作相似但典型声音不同”类别间的错误（如 writing 被预测为 typing on keyboard，16 个片段），也犯了“典型声音相似”类别间的错误（rub two hands 被预测为 clapping，17 个片段）。论文提醒，两个模型是分别训练的，这些差异不能单独归因于音频输入。

论文给出的一个与结果一致的解释是：每条波形都以视频和点名 $ hat{c}$ 的提示词为条件生成；对一个从头训练的小音频编码器来说，从粗糙的、类别典型的声学中恢复 $ hat{c}$ 是降低损失的廉价方式；由于 $ hat{c}$ 来自看过同样帧的大视觉-语言模型，音频分支可能实际上是把第二个独立训练的视觉分类器的投票路由进融合。按这个解读，流水线中有用的组件是视觉-语言模型的语义知识，音频生成器只是传递它的一条有损、昂贵的通道。论文强调这是解释而非直接识别的机制，控制比较的是预测准确率。

**论文自述局限**

- 控制实验仅用单一种子；差异小且不显著，但不显著不等于等价，尚未测量种子方差，需要多种子报告均值与标准差。
- 控制运行使用比 §4 更小的全局批大小；各组内部一致，但两组数字不应跨组比较。
- 未在控制设定下重跑纯 RGB 基线，无法量化标签平滑相对它的提升；标签平滑的 $ epsilon$ 是按测试准确率选的。
- 预测标签控制只匹配 Top-1 标签 $ hat{c}$，不匹配生成器的完整条件（视频与生成描述）。
- 研究只覆盖一个基准、一个视觉-语言模型、一个视频到音频模型、一种融合架构和一个从头训练的小音频编码器；预训练音频编码器或更丰富融合可能提取本文未提取的信息。
- NTU RGB+D 没有录制音频，无法说明真实音频在同一设定下会如何表现。
- 评估的是人类活动识别而非可执行机器人动作或闭环控制；面向策略学习的适配未经测试。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在 NTU RGB+D 60 上，质量门控合成的音频使 RGB+音频识别器相对复现的纯 RGB 基线在 X-Sub 上显著提升（95.54% vs. 94.89%，$p=4.9 times 10^{-5}$），X-View 差异可忽略。
- 测试时去掉音频或跨片段打乱音频会显著掉点，类内打乱不显著，说明模型依赖音频且依赖其类别层面结构。
- 在控制设定下，无波形的预测标签嵌入（PCE-pred）与完整音频模型无显著差异（95.89% vs. 95.78%，$p=0.43$；98.23% vs. 98.18%，$p=0.66$），点估计略偏向控制。
- 仅用标签平滑的纯 RGB 模型与完整音频模型无显著差异（$p=0.79$ 与 $0.39$）。
- 完美类别先验（PCE-oracle）可达 99.22%/99.70%，说明融合通路能利用干净类别信号，完整模型远低于该上界。
- 论文发布 NTU60-AUDIO 数据集，并提出一套控制协议与面向机器人学习的适配建议（后者未验证）。

**结论成立的条件**

- 结论针对的是“合成音频相对生成器预测标签表示的额外准确率优势”，不是“音频不含信息”或“音频与标签等价”。
- 结论在单一种子、全局批大小 128 的控制设定下成立；与 §4 的 224 批大小数字不可跨组比较。
- 结论依赖特定的识别器与融合架构：从头训练的小音频编码器、残差 logit 融合、门控初始化近零。
- 结论依赖特定的生成流水线：Qwen3-VL 提示 + MMAudio 合成 + 三项质量门控，且每条波形都以 $ hat{c}$ 为条件。
- 结论限于 NTU RGB+D 60 这一无声固定视角基准和人类动作识别任务，不涉及真实音频或机器人策略。

**仍不确定或未覆盖的部分**

- 多种子下的方差与均值/标准差未测量，不显著结果不能确立等价性。
- 按预测标签 $ hat{c}$ 分组的条件内打乱未运行。
- 控制设定下的纯 RGB 基线未重跑，标签平滑的增益幅度未知。
- 控制只匹配 Top-1 标签，未隔离视频与生成描述等其他条件组件的贡献。
- 预训练音频编码器或更丰富融合是否能提取本文未提取的信息，未测试。
- 真实录制音频在同一设定下的表现未知（NTU RGB+D 无音频）。
- 面向机器人策略的适配仅为提议，未经策略级验证。

> **带走一句话**
>
> 当生成信号以语义标签为条件时，“加了它指标变好、去掉会掉”只证明模态依赖，不证明内容归因；要声称生成先验的贡献，至少要把生成信号替换成其条件标签的直接表示做一次配对对照。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4 第 (i) 段 — “the audiovisual model reaches 95.54% on X-Sub and 97.88% on X-View, compared with 94.89% and 97.82% for the reproduced EPAM-Net baseline.” 支持：完整音频-视觉模型相对复现的纯 RGB 基线在 X-Sub 上提升、X-View 差异可忽略
- **[S2]** §4 第 (iii) 段 — “Zeroing the audio input or forcing the gate to zero at test time causes highly significant drops on both protocols.” 支持：测试时去掉音频会显著掉点，确立模态依赖
- **[S3]** §5 Results 第 (2) 点 — “PCE-pred reaches 95.89% on X-Sub and 98.23% on X-View versus 95.78% and 98.18% for Full. Both differences are non-significant ( $p=0.43$ and $0.66$ )” 支持：无波形预测标签控制与完整音频模型无显著差异，点估计略偏向控制
- **[S4]** §5 Results 第 (3) 点 — “An RGB-only model trained with label smoothing shows no significant difference from Full ( $p=0.79$ and $0.39$ ).” 支持：仅靠标签平滑正则化即可达到与完整音频模型相当的准确率
- **[S5]** §5 Results 第 (4) 点 — “PCE-oracle reaches 99.22% and 99.70%, so the fusion pathway can exploit a clean class signal.” 支持：完美类别先验通过同一融合通路可带来大得多的提升，完整模型远低于该上界
- **[S6]** §4 第 (iv) 段 — “Shuffling audio across clips hurts significantly, while shuffling it within each class does not change accuracy significantly.” 支持：类别层面音频结构重要，但未检测到实例级对齐的贡献
- **[S7]** §3.1 质量门控段 — “Of all clips, 85.9% passed on the first attempt, 9.8% after one regeneration, and 2.4% after two; for the remaining 1.9% we keep the candidate with the highest normalized average score.” 支持：质量门控重生成流程的通过率与最终保留策略
- **[S8]** §3.2 公式 (1) 后 — “The gate is initialized so that $g\approx 0$ , so the model begins as an RGB-only recognizer” 支持：门控初始化使模型从纯 RGB 识别器起步，音频贡献由训练逐步学出
- **[S9]** §5 Variants 第 1 条 — “The control matches the generator’s predicted class label, not its full conditioning inputs.” 支持：预测标签控制只匹配 Top-1 标签，不隔离生成器全部条件组件的贡献
- **[S10]** §5 Setting 段 — “All control runs use seed 0 and a global batch of 128 (4 GPUs $\times$ 32), compared with 224 (7 $\times$ 32) for Sec. 4.” 支持：控制运行与主实验的批大小不同，两组数字不可跨组比较
- **[S11]** §6 Interpreting the result 段 — “the useful component of the pipeline is the vision-language model’s semantic knowledge, and the audio generator is a lossy, expensive channel for it.” 支持：论文给出的与结果一致的解释：有用组件是视觉-语言模型的语义知识，音频生成器只是传递通道
- **[S12]** §7 Limitations 第 1 句 — “The control experiment uses a single seed.” 支持：控制实验仅用单一种子，不显著结果不能确立等价性
- **[S13]** §7 Limitations 第 3 句 — “We did not re-run a plain RGB-only baseline under the control setting, so we cannot quantify how much label smoothing improves over it” 支持：控制设定下未重跑纯 RGB 基线，标签平滑的增益幅度未知
- **[S14]** §6 A control protocol 第 2 条 — “we did not run a shuffle within groups that share the same predicted label $\hat{c}$ .” 支持：按预测标签分组的条件内打乱未运行
- **[S15]** §6 Per-category 段 — “Removing audio hurts most for sneeze/cough ( $+$ 2.5 pp), reading, and giving something to other ( $+$ 1.8 pp each), and slightly helps for a few classes such as rub two hands ( $-$ 0.7 pp).” 支持：逐类分析显示音频移除对不同类别影响不同，sneeze/cough 掉点最多
- **[S16]** §6 Interpreting the result 段 — “removing audio costs more on average for weak-audio classes than for sound-salient ones (0.36 vs. 0.22 pp), the opposite of what one would expect if the audio supplied sound-specific evidence.” 支持：弱音频类掉点更多，与“音频提供声音特定证据”的预期相反
- **[S17]** §4 第 (ii) 段 — “Training on single-pass audio without regeneration lowers accuracy to 95.45% (X-Sub) and 97.73% (X-View).” 支持：质量门控重生成对准确率有小幅影响
- **[S18]** §1 Introduction 第 3 段 — “In the evaluated setting, a waveform-free embedding of the generator’s predicted label achieves slightly higher accuracy than synthesized audio (95.89% vs. 95.78% on X-Sub; 98.23% vs. 98.18% on X-View), with no statistically significant difference detected on either protocol ( $p=0.43$ and $0.66$ ).” 支持：论文核心负结果：无波形预测标签嵌入与合成音频无显著差异

**论文自述局限**

- 控制实验仅用单一种子；差异小且不显著，但不显著不等于等价，尚未测量种子方差，需要多种子报告均值与标准差。
- 控制运行使用比 §4 更小的全局批大小；各组内部一致，但两组数字不应跨组比较。
- 未在控制设定下重跑纯 RGB 基线，无法量化标签平滑相对它的提升；标签平滑的 ε 是按测试准确率选的。
- 预测标签控制只匹配 Top-1 标签 ĉ，不匹配生成器的完整条件（视频与生成描述）。
- 研究只覆盖一个基准、一个视觉-语言模型、一个视频到音频模型、一种融合架构和一个从头训练的小音频编码器；预训练音频编码器或更丰富融合可能提取本文未提取的信息。
- NTU RGB+D 没有录制音频，无法说明真实音频在同一设定下会如何表现。
- 评估的是人类活动识别而非可执行机器人动作或闭环控制；面向策略学习的适配未经测试。

**建议后续验证**

- 在多个随机种子上重复控制实验，报告均值与标准差，检验 PCE-pred 与 Full 的差异是否稳定。
- 在控制设定下重跑纯 RGB 基线，量化标签平滑相对纯 RGB 的增益幅度，并改用留出验证集选择 ε。
- 运行按预测标签 ĉ 分组的条件内打乱，检验实例级内容是否在预测标签组内仍有贡献。
- 构造匹配生成器完整条件（视频与生成描述）的控制，隔离各条件组件的贡献。
- 在预训练音频编码器或更丰富融合架构下重复该对照，检验结论是否依赖从头训练的小编码器。
- 在有真实录制音频的基准上做同样的预测标签对照，检验真实音频与合成音频的行为差异。
- 将条件匹配控制协议适配到机器人策略学习，在匹配初始条件下用配对检验评估策略级增益。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.43522/fig-01.png)

*图 1：Figure 1: Audiovisual recognizer with residual logit fusion. The audio logits are added to the RGB logits through a scalar gate $g$ initialized near zero, so the model starts as an RGB-only recognizer. In Sec. 5 , only the source of $\mathbf{f}_{aud}$ is changed. ｜ 出处：https://arxiv.org/html/2612.43522v1/fig1.png*

---

## 综合判断

三篇论文的共同点是把“表面指标成立”与“信息真正来源”拆开，并用受控对照检验后者。论文 A 发现 4,406 条终答正确的回复中 372 条（8.4%）含明确中间错误，且 61.4% 的冲突发生在正确起点与正确终答之间；论文 B 发现随机翻转特征差符号会消除平均增益（0.670 对 0.746），说明增益来自方向而非幅度；论文 C 发现无波形的预测标签嵌入与全音频模型打平（p=0.43 与 0.66），而音频置零显著下降。三者都表明：一个看似有效的输出或模态，其贡献可能来自更早的条件、更简单的信号或正则化，而非表面所声称的来源。

关键差异在机制与代价。论文 A 的代价是问题构造受几何唯一性限制、证据可得性因接口而异，且无法判断模型是否真正依赖所报告的值；论文 B 的代价是需要预先按场景和失真类型分组，且当属性主要跨场景变化时固定场景会抹掉信号（混合场景去掉 56.7% 增益）；论文 C 的代价是控制只匹配 Top-1 标签、单种子、不显著不等于等价。从并列中能读出的判断是：归因结论的强度取决于对照是否匹配了生成或推理链条中的关键条件——论文 A 用可执行图匹配中间状态，论文 B 用同场景同失真匹配比较伙伴，论文 C 用预测标签嵌入匹配语义条件；对照越贴近条件，越能暴露表面指标之外的来源。

### 按约束选择，而不是按名次选择

- 若关注多跳视觉推理中终答正确是否掩盖中间错误，且能要求模型报告指定中间值并获取回复或保存轨迹，论文 A 的基准与核验协议直接适用；若模型只暴露可见回复，需注意 U 类比例受接口限制影响。
- 若关注冻结 VLM 的无参考图像质量排序，且校准图像能按“同一源照片+同一失真类型”分组、目标属性在组内变化，论文 B 的 SC2 适用；若属性主要跨场景变化或无法分组，固定场景可能抹掉信号。
- 若关注生成式数据增广或合成模态的下游增益归因，且能构造与生成条件匹配的无波形控制，论文 C 的控制协议可复用；若需要策略级机器人学习验证或真实音频结论，材料未覆盖。
- 三篇论文的协议、数据集与指标不同，选择应依据任务约束与可获得的对照条件，而非跨论文比较数字。

### 仍待回答的问题

- 论文 A：模型是否真正依赖所报告的中间值，在现有设定下不可判定；电路冲突多于 Python 的原因（误读门 vs 更容易隐藏早期错误）尚未分离；基准构造各组件的逐项消融未报告。
- 论文 B：相关噪声下的校准偏差在实际数据中有多大，材料未给出通用修正方法；如何自动判断某属性是否适合固定场景分组；逐编码器的组件级消融缺失。
- 论文 C：多种子重复与种子方差尚未测量；控制设定下的纯 RGB 基线未重跑；在共享同一预测标签的组内做打乱未运行；预训练音频编码器或更丰富融合未覆盖；真实音频替代合成音频的表现未知。
- 三篇论文均未建立彼此之间的继承或引用关系，跨论文的机制迁移是否成立需要独立验证。

---

> 本文由「研究方向雷达」同方向串讲模式生成：每篇保留完整主线，比较只基于同一问题结构，不画无证据的继承箭头，不排统一榜。
