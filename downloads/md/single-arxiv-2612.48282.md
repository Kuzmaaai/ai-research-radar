# ShotAlign: Improving Prompt Format Robustness with Activation Steering

> 单篇精读 · SINGLE

**核心主张：**ShotAlign用每格式一个激活转向向量，把零样本隐状态推向少样本状态，以低成本消除提示格式敏感。

- 作者：Branislav Pecher、Jan Cegin、Robert Belanec、Simon Ostermann
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.CL
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.CL
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48282v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

大语言模型对提示的格式极其敏感：同一道选择题，仅把结尾的“Answer:”改成“answer -”，或改变选项的编号方式、分隔符、大小写，准确率就可能大幅波动。论文在8个模型、10个数据集上实测，同一完整指令的20种格式之间，最佳与最差格式的准确率中位差在MCQA上为17.4分、分类任务上为16.0分，图1的ARC-Challenge例子中甚至达到42分。现实中，提示格式往往由遗留模板或评测框架固定，用户无法控制，因此模型应当“无论怎么排版都给出同一答案”。

少样本示例能消除大部分格式敏感，但每次查询都要把多条示例送进模型，推理成本成倍增加；集成多种格式要跑多次前向；一致性训练需要为每个模型和任务做微调；输出校准便宜但只能消除部分敏感。论文要回答的是：能否在不往提示里加示例的前提下，以接近零样本的成本获得少样本级别的格式鲁棒性。

这篇论文值得读的地方在于它把“格式敏感”定位为隐状态空间里的一个近似常数偏移，并用一个训练无关的转向向量去抵消它。它同时给出了成本核算、跨数据集迁移和大量消融，读者可以据此判断该方法在什么预算和什么任务下值得用。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于LLM基础研究中的“提示鲁棒性/激活转向”交叉线：一边是提示格式敏感性的评测与缓解，一边是推理时向残差流注入向量的激活转向。它不训练模型，也不改提示文本，而是在推理时修改隐状态。

具体任务设定是：给定一个任务模板t及其若干仅表面格式不同的渲染f（大小写、分隔符、间距、选项布局等），以及少量无标注问题、少量带标注示例和开发集，为每个格式构造一个转向向量，使得零样本提示在注入该向量后，其隐状态接近该模板少样本提示的隐状态。成功标准有三条：格式间准确率跨度（最佳减最差）显著缩小；最差格式准确率提升；每次查询仍只需一次零样本前向，构建成本摊薄后低于少样本提示。

*任务输入与输出*

| 要素 | 内容 |
| --- | --- |
| 输入 | 格式f下的零样本提示（问题q）；少量无标注问题Q；每类2条带标注示例；50条带标注开发问题 |
| 输出 | 每个格式一个向量v_f，在选定层L的最后一个提示token处加到残差流上；预测为最后一个位置概率最高的标签 |
| 成功标准 | 格式跨度缩小、最差格式准确率提升、单次查询成本≈零样本 |

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法各自卡在不同的地方。少样本示例最有效，但每条查询都要处理示例，成本是零样本的4.9–6.7倍；格式集成要跑20次前向，成本20倍；一致性训练（F2C）需要LoRA微调，成本97–124倍；输出校准（Batch/Contextual Calibration、PriDe）便宜，但论文实测在MCQA上最差格式只提升4.8分左右，远低于少样本的18.1分。激活转向此前主要用于提升准确率或指令遵循，尚未被用于格式敏感；而且多数方法对所有提示共用一个向量，无法针对每个格式的偏移。

**既有路线及其局限**

- 少样本示例：消除大部分格式敏感，但每次查询都携带示例，成本高。
- 格式集成：平均多个格式的预测，成本随格式数线性增长（20格式为20倍零样本）。
- 一致性训练/F2C：需要为每个模型和任务训练适配器，成本最高（97–124倍）。
- 输出校准（Batch/Contextual Calibration、PriDe）：便宜，但只修正输出分布的先验偏移，论文实测最差格式提升有限。
- 激活转向（Instruction Vector、I2CL、LTV）：此前多用于提升准确率，且多为所有提示共用一个向量或映射；LTV需要为每个格式拟合线性映射，数据需求大。

> **缺口一句话**
>
> 少样本能治格式敏感但太贵，校准和现有转向要么太弱要么不对格式建模；缺的是一个按格式构造、训练无关、推理时零额外token的隐状态修正。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“隐状态”而不是改“提示文本”或“输出分布”。理由有三：第一，格式是用户无法控制的，改文本不现实；第二，输出校准只在最后一步修正标签先验，而论文的测量显示格式偏移在隐状态里是一个近似常数（在12个分类单元上，格式间均值偏移占格式间总方差的中位约92%），在进入非线性层之前修正它，效果比在输出端修正强得多（MCQA最差格式提升15.6对4.8）；第三，少样本提示的隐状态天然是一个“不属于任何单一格式”的鲁棒参照点，可以把零样本状态往它那里推。

借力点是：少样本示例已经证明能把模型拉到格式无关的状态，但不必在推理时真的处理示例——只需在构建阶段用少量示例算出目标均值，推理时加一个常数向量。代价是：需要开放权重模型以访问残差流；需要知道查询的格式并准备约10条该格式的无标注问题；需要少量带标注示例和开发问题来选层。适用边界是：完整提示的格式变化；对缺失信息（应直接补文本）和措辞变化（变化小且深层不再常数）效果有限。

> **改动逻辑**
>
> 把“格式敏感”看成隐状态空间里的常数偏移，把“少样本鲁棒性”看成同一个模板所有格式共享的目标点；于是每个格式只需一个向量：目标均值减该格式零样本均值。向量可分解为“去格式偏移”加“少样本提升”两部分，分别对应MeanAlign和少样本偏移。

> **适用边界**
>
> 方法针对的是“提示已写完整、但格式不受控”的场景。论文明确建议：缺失标签列表或答案提示应直接写进文本；措辞变化本身较小，转向帮助有限；封闭API模型无法使用。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

ShotAlign是一个训练无关的推理时方法。它假设格式f已知，并有一小批该格式的无标注问题Q、每类2条带标注示例（用于构造少样本提示）和50条带标注开发问题（用于选层）。构建阶段只做前向传播，不更新任何参数；推理阶段对每条查询只跑一次零样本前向，在选定层L的最后一个提示token处加上向量v_f。

*输入、构建与输出*

| 阶段 | 内容 |
| --- | --- |
| 输入 | 格式f的零样本提示；无标注问题集Q；每类2条示例D；开发集 |
| 构建 | 算每个格式的零样本均值μ_f；算模板的少样本目标τ_t；v_f=τ_t−μ_f；在6层网格上选层L |
| 推理 | 对查询q跑零样本前向，在层L最后一个token处加v_f（强度1），取最后位置概率最高的标签 |

**操作步骤**

1. **估计格式的零样本均值**：在少量无标注问题Q上，对格式f的零样本提示取层L最后一个提示token的残差流状态，求平均得到μ_f。廉价构建用10条问题，完整构建用200条。
2. **估计模板的少样本目标**：在若干格式G（廉价构建取3个格式，完整构建取全部20个格式）上，用每类2条示例构造少样本提示，对同一批问题取层L最后一个token的状态并求平均，得到τ_t。τ_t对所有格式共享。
3. **构造转向向量**：v_f = τ_t − μ_f。它可分解为(τ_t − μ̄_t) + (μ̄_t − μ_f)：前者是少样本偏移，对所有格式相同；后者是MeanAlign，消除该格式相对模板零样本均值的偏移。
4. **选择转向层**：在6层网格（如32层模型的8,12,16,20,24,28层，按深度缩放）上，用开发集按最差格式准确率选层L。廉价构建用50条开发问题×20个格式。
5. **推理时注入**：对查询q在格式f下跑一次零样本前向，在层L的最后一个提示token处把v_f加到残差流（强度固定为1），取最后位置概率最高的标签。

**公式**

```text
$v_{f}=\tau_{t}-\mu_{f}=(\tau_{t}-\bar{\mu}_{t})+(\bar{\mu}_{t}-\mu_{f})$
```

**白话：**白话解释：v_f是给格式f的转向向量；μ_f是该格式零样本状态的平均；τ_t是该模板少样本状态的平均（跨若干格式池化）；μ̄_t是该模板所有格式零样本均值的平均。第一项τ_t−μ̄_t是少样本偏移，对所有格式一样，负责整体提升；第二项μ̄_t−μ_f是MeanAlign，负责把该格式拉回模板的平均位置，消除格式偏移。

> **贯穿例子：CommonsenseQA的一道题在两种格式下**
>
> 问题“Where can books be read?”，选项A–E。格式f1用“Question:”和“Answer:”，格式f2用小写“question :”和“answer :”。构建时，在10条无标注问题上分别跑f1和f2的零样本提示，取选定层最后一个token的隐状态平均，得到μ_f1和μ_f2；再用每类2条示例在3个格式上跑少样本提示，取平均得到τ_t。于是v_f1=τ_t−μ_f1，v_f2=τ_t−μ_f2。推理时，对这道题分别跑f1和f2的零样本前向，在选定层最后一个token处各加对应向量。平均而言，两个格式的隐状态都被推到同一个点τ_t，因此无论排版如何，模型看到的是同一个“少样本状态”，预测趋于一致。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：8个指令微调模型（Llama-3.2-3B、Llama-3.1-8B、Qwen3-4B/8B/14B/32B、Ministral-3-8B、Gemma-3-12B），6个MCQA数据集和4个分类数据集，每个模型-数据集组合为一个单元（48个MCQA单元、32个分类单元）。每个数据集用20个完整指令模板，其中4个留出模板各渲染20种FormatSpread格式，共80个格式用于评测。每个数据集200条构建、200条开发、其余测试。指标是格式间平均准确率、最差格式准确率和跨度（最佳减最差），报告跨单元的中位数变化。成本按处理token数计，构建一次加回答10000条查询，以零样本为1倍。

*主结果（中位数变化，相对零样本Base；成本为10000条查询的倍数）*

| 方法 | 成本 | MCQA平均↑ | MCQA最差↑ | MCQA跨度缩减↑ | 分类平均↑ | 分类最差↑ | 分类跨度缩减↑ |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ShotAlign廉价构建 | 1.7–1.8 | +3.8 | +13.2 | +12.4 | +3.4 | +12.0 | +8.9 |
| ShotAlign完整构建 | 20–23 | +4.2 | +15.6 | +14.3 | +3.4 | +11.7 | +11.3 |
| ShotAlign顺序构建 | 14–17 | +4.1 | +15.2 | +14.3 | +4.9 | +12.5 | +11.6 |
| 少样本提示 | 4.9–6.7 | +6.5 | +18.1 | +15.2 | +11.0 | +20.1 | +13.2 |
| F2C（LoRA训练） | 97–124 | +4.1 | +14.0 | +12.8 | +3.1 | +10.9 | +9.9 |
| 集成20格式 | 20 | +3.1 | +16.0 | +17.4 | +2.4 | +13.1 | +16.0 |
| LTV | 12–15 | +1.8 | +5.6 | +5.7 | +6.1 | +14.7 | +10.9 |
| Batch Calibration | 1.0 | +1.4 | +4.8 | +4.5 | +2.6 | +8.8 | +8.2 |
| Instruction Vector | 2.7–3.0 | −0.2 | −0.2 | −0.1 | 0.0 | −0.1 | 0.0 |

读数字：廉价构建把MCQA的格式跨度从17.4降到3.9分，分类从16.0降到7.2分，同时最差格式提升13.2和12.0分，而每次查询仍是一次零样本前向。完整构建和顺序构建比廉价构建略好（跨度降到3.5和5.4），但成本高约12倍。与同成本基线比，廉价构建在MCQA上几乎每个单元都胜过校准和转向基线；分类上除LTV外也胜出，LTV在最差格式上更高（14.7对12.0），但需要每格式100条以上问题（10条时只提升2.3）。少样本提示仍是最强（MCQA最差+18.1，分类+20.1），但成本是零样本的4.9–6.7倍；廉价构建在约1300–2000条查询后比少样本更便宜。两个对照排除了平凡解释：完整构建的向量在每个单元都胜过同范数随机向量；只施加标签分数平均偏移的对照在MCQA和分类上最差格式只提升2.6和0.8。

> **读数字前先看条件**
>
> 这些数字是跨48个MCQA单元和32个分类单元的中位数，不是单个模型的保证；成本按“构建一次+10000条查询”计算，查询数少时构建成本占比更高；廉价构建依赖随机抽取的问题和格式，单个单元的增益可因选层不同而波动数分；所有结果基于单token标签概率评分，不覆盖开放式生成。

> **证据：**[证据 S1] [证据 S2] S1支持“廉价构建把MCQA跨度从17.4降到3.9、分类从16.0降到7.2”这一核心结果；S2支持“ShotAlign在多数模型-数据集组合上胜过校准和转向基线，且成本低于两倍零样本”的判断。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **向量两部分（少样本偏移 vs MeanAlign）** ｜ 状态：已报告
  - 设置：在选定层分别只用少样本偏移、只用MeanAlign、两者合用
  - 结果：MCQA平均+3.4/+1.3/+4.2，最差+8.9/+8.6/+15.6；分类平均+1.8/+1.0/+3.4，最差+3.8/+6.7/+11.7
  - 判断：两部分都必要：少样本偏移提平均，MeanAlign提最差，合用兼得
- **目标池化的格式数** ｜ 状态：已报告
  - 设置：少样本目标分别来自1、3、5、20个格式
  - 结果：3格式与20格式差距在0.6分内；1格式明显更差（MCQA最差+13.5对+15.6）
  - 判断：目标至少池化3个格式；单格式目标风险大
- **示例来源与数量** ｜ 状态：已报告
  - 设置：目标只用其他模板的示例；每类1/2/4条示例；随机抽取示例
  - 结果：换模板示例变化不超过0.9分；示例数变化在最差格式上不超过0.6分；随机抽取的波动中位0.3（MCQA）和0.8（分类），小于少样本提示的1.0和3.9
  - 判断：对示例的选择和数量不敏感
- **无标注问题数** ｜ 状态：已报告
  - 设置：每格式10条 vs 200条无标注问题估计μ_f
  - 结果：10条与200条的最差格式增益相同（15.4对15.6；11.8对11.7）
  - 判断：均值收敛快，10条足够（单层形式）
- **选层策略** ｜ 状态：已报告
  - 设置：固定中间层、无标签规则、50/10条开发问题、开发集选层
  - 结果：固定中间层损失约三分之一最差格式增益；50条开发问题只损失1.0/0.4分；无标签规则保留大部分增益
  - 判断：层选择重要，但不需要大量开发标签
- **转向强度** ｜ 状态：已报告
  - 设置：强度0.5、1、1.5、2
  - 结果：强度1最好；强度2在分类上最差格式降到基线以下
  - 判断：按原样加向量，不要调强度
- **顺序构建（6层）** ｜ 状态：已报告
  - 设置：在6个网格层依次施加，每层重新估计μ_f
  - 结果：MCQA与完整构建相当，分类更好（+4.9/+12.5），但构建成本8–14M token
  - 判断：顺序构建有效但贵；廉价目标下会失败
- **模型规模与格式敏感度的关系** ｜ 状态：已报告
  - 设置：8个模型上比较增益与基础跨度、模型大小的相关性
  - 结果：增益与基础跨度的Spearman为1.00（MCQA）和0.98（分类）；与模型大小的相关性不显著（−0.12/−0.17）
  - 判断：效果取决于模型有多敏感，而非规模
- **跨数据集迁移少样本偏移** ｜ 状态：已报告
  - 设置：用其他数据集的少样本偏移替换目标数据集的偏移
  - 结果：MCQA之间几乎无损（+4.2/+14.7对+3.9/+15.7）；MCQA到分类保留大部分；分类到MCQA较差（+1.3/+5.1）
  - 判断：少样本偏移可跨MCQA数据集复用，分类来源迁移不对称
- **缺失信息与措辞的对比** ｜ 状态：已报告
  - 设置：在最小模板和20个改写模板上比较ShotAlign与直接补文本
  - 结果：缺失信息跨度最大（MCQA 50.0，分类28.3），补标签列表和答案提示最有效；措辞跨度最小（3.6/9.8），ShotAlign只提升1.1/2.1
  - 判断：转向适用于完整提示的格式变化，不适用于缺失信息
- **开放式生成与推理模型** ｜ 状态：未报告
  - 设置：论文只做单token标签概率评分
  - 结果：材料未报告开放式生成实验
  - 判断：结论不能直接外推到生成式任务
- **选项顺序等其他扰动** ｜ 状态：未报告
  - 设置：论文只研究FormatSpread式格式变化及部分措辞和缺失信息
  - 结果：材料明确说选项顺序等未覆盖
  - 判断：方法对其他提示扰动的效果未知

分析：消融结果与“格式敏感是常数偏移”的解释一致。少样本偏移单独用能提平均但提不了最差，MeanAlign单独用能提最差但提不了平均，两者合用才同时改善；目标池化3个格式就够，说明目标不依赖具体格式；10条无标注问题就够，说明均值估计收敛快；层选择重要但50条开发问题足够，无标签规则也能保留大部分增益；强度必须为1，过大反而伤分类。顺序构建在分类上更好但构建成本高，且廉价目标下会失败，说明多层施加对目标噪声更敏感。跨数据集迁移显示MCQA的少样本偏移几乎通用，分类偏移携带标签词信息，迁移到MCQA会冲突。

**论文自述局限**

- 需要开放权重模型或能暴露残差流的推理栈，无法用于封闭API。
- 假设查询格式已知，且需要约10条该格式的无标注问题和每类少量带标注示例。
- 选层使用开发标签；廉价构建依赖随机抽取的问题和格式，单个单元增益可波动数分。
- 8个模型中4个来自Qwen3家族，最大32B；Gemma-3-4B因激活维度大被排除。
- 只研究指令微调模型，未覆盖基座模型。
- 使用常数偏移，无法修正输入相关的错误（如TREC、分类改写）。
- 只做单token标签评测，未覆盖开放式生成，可能影响推理模型的结果。
- 主要研究FormatSpread式格式变化，未覆盖选项顺序等其他扰动。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- ShotAlign是训练无关方法，为每个提示格式加一个转向向量，把零样本隐状态推向该模板的少样本状态。
- 在8个模型、10个数据集上，廉价构建把格式跨度中位数从17.4降到3.9（MCQA）和从16.0降到7.2（分类），成本低于两倍零样本。
- 在多数模型-数据集组合上胜过校准和转向基线；少样本提示仍提供更高准确率，但成本是零样本的4.9–6.7倍。
- 少样本偏移可跨MCQA数据集迁移，也可从MCQA迁移到分类；分类到MCQA迁移较差。
- 缺失信息应直接补进文本；措辞变化较小，转向帮助有限。

**结论成立的条件**

- 模型开放权重或推理栈可访问残差流。
- 提示已写完整（含标签列表和答案提示），变化仅在格式层面。
- 查询格式已知，并能准备约10条该格式的无标注问题。
- 有少量带标注示例和约50条开发问题用于选层。
- 任务为单token标签预测（MCQA或分类），而非开放式生成。
- 成本按构建一次加大量查询摊薄；查询数少时构建成本占比更高。

**仍不确定或未覆盖的部分**

- 开放式生成和推理模型上的效果未报告。
- 选项顺序等其他提示扰动的效果未覆盖。
- 基座模型（非指令微调）的行为未研究。
- 封闭API模型无法使用，实际部署受限。
- 单个单元中廉价构建的增益可因选层不同波动数分，稳定性需按场景评估。
- 分类任务上LTV在数据充足时最差格式更高，ShotAlign与LTV的取舍取决于数据预算。

> **带走一句话**
>
> 当提示已写完整但格式不受控时，ShotAlign用每格式一个隐状态转向向量，以低于两倍零样本的成本拿回少样本的大部分格式鲁棒性；但它不是准确率提升器，也救不了缺失信息。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要 — “ShotAlign cuts the median spread between the best and worst formats from 17.4 to 3.9 points on multiple-choice question answering (MCQA) and from 16.0 to 7.2 on classification” 支持：主结果中格式跨度缩减的核心数字
- **[S2]** 摘要 — “beats calibration and steering baselines in most model-dataset combinations, at less than twice the zero-shot cost” 支持：ShotAlign在多数组合上胜过基线且成本低于两倍零样本
- **[S3]** §3 公式段 — “$v_{f}=\tau_{t}-\mu_{f}$” 支持：转向向量的定义
- **[S4]** §3 分解段 — “the decomposition of vector $v_{f}=(\tau_{t}-\bar{\mu}_{t})+(\bar{\mu}_{t}-\mu_{f})$” 支持：向量分解为少样本偏移和MeanAlign两部分
- **[S5]** §7 表3 — “Both ShotAlign components are needed, while the dependence is mostly on how the target is built and on the layer” 支持：消融结论：两部分都必要，主要依赖目标构建和层选择
- **[S6]** §7 表3 — “Few-shot shift only | +3.4 | +8.9 | +1.8 | +3.8” 支持：只用少样本偏移时最差格式增益明显低于完整方法
- **[S7]** §7 表3 — “MeanAlign only | +1.3 | +8.6 | +1.0 | +6.7” 支持：只用MeanAlign时平均准确率增益很小
- **[S8]** §5 表1 — “ShotAlign, cheap | 1.7–1.8 | +3.8 | +13.2 | +12.4” 支持：廉价构建的成本与增益
- **[S9]** §5 表1 — “Few-shot prompt | 4.9–6.7 | +6.5 | +18.1 | +15.2” 支持：少样本提示仍是最强但成本更高
- **[S10]** §5 表1 — “Batch Calibration | 1.0 | +1.4 | +4.8 | +4.5” 支持：输出校准在MCQA上最差格式提升有限
- **[S11]** §5 表1 — “LTV | 12–15 | +1.8 | +5.6 | +5.7 | 44/48* | +6.1 | +14.7 | +10.9” 支持：LTV在分类最差格式上更高但成本更高
- **[S12]** §5 正文 — “The cheap build cuts the spread across formats from $17.4$ to $3.9$ points on MCQA and from $16.0$ to $7.2$ on classification” 支持：廉价构建的跨度缩减
- **[S13]** §5 正文 — “the vector of the full build beats a norm-matched random vector in every cell” 支持：随机向量对照排除了平凡解释
- **[S14]** §5 正文 — “applying only its average shift of the label scores gives just $2.6$ (MCQA) and $0.8$ (classification) on the worst format” 支持：标签偏移对照说明增益不是来自输出先验偏移
- **[S15]** §5 正文 — “the cheap build becomes cheaper than it after about $1300$ – $2000$ queries” 支持：廉价构建在约1300–2000条查询后比少样本便宜
- **[S16]** §5 正文 — “Missing information, such as a missing label list or answer cue, is by far the largest, with a median spread across the minimal templates of $50.0$ points on MCQA and $28.3$ on classification” 支持：缺失信息是最大的变化来源
- **[S17]** §5 正文 — “Wording matters least, with a spread of $3.6$ and $9.8$ points across paraphrases.” 支持：措辞变化最小
- **[S18]** §6 表2 — “Same-type datasets | +4.2 | +14.7 | +1.8 | +9.0” 支持：同类型数据集迁移少样本偏移的结果
- **[S19]** §6 表2 — “Other-type datasets | +1.3 | +5.1 | +2.2 | +11.2” 支持：跨任务类型迁移的不对称性
- **[S20]** §7 正文 — “at the selected layer, the part of the variance across formats that is the same for every question accounts for about $92\%$ of it” 支持：格式敏感主要是常数偏移的测量
- **[S21]** §7 正文 — “Estimating the zero-shot means from only 10 unlabelled questions per format gives the same gain as from 200” 支持：10条无标注问题足够
- **[S22]** §7 正文 — “A fixed middle layer used across all settings loses about a third of the worst-format gain of a layer chosen on dev.” 支持：层选择重要
- **[S23]** §7 正文 — “the vector should be added as is, as increasing or decreasing the strength reduces the benefit.” 支持：强度应固定为1
- **[S24]** §7 正文 — “Per model, the full build removes 53–90% of the format spread on MCQA and 49–80% on classification, with the share not being related to size” 支持：效果与模型规模无关
- **[S25]** Limitations — “it needs open weight models or an inference stack that exposes the residual stream and cannot be used through closed-source models or APIs.” 支持：方法需要开放权重模型
- **[S26]** Limitations — “ShotAlign uses a constant shift, so it cannot correct input-dependent errors” 支持：常数偏移无法修正输入相关错误
- **[S27]** Limitations — “we study single-token label evaluation, while open-ended generation is not covered by our analysis.” 支持：未覆盖开放式生成
- **[S28]** Limitations — “Other perturbations that might affect prompt robustness, such as option order, are not covered” 支持：未覆盖选项顺序等其他扰动
- **[S29]** §4 实验设置 — “We use eight instruction-tuned models from different families and of different sizes” 支持：实验模型设置
- **[S30]** §4 实验设置 — “Each pair of a model and a dataset is a cell, giving 48 MCQA and 32 classification cells.” 支持：实验单元数
- **[S31]** §4 实验设置 — “The cheap build uses 10 unlabelled questions per format, the target from 3 formats $\times$ 10 questions and the layer chosen on 50 dev questions in 20 formats.” 支持：廉价构建的配置
- **[S32]** §3 正文 — “we add vector $v_{f}=\tau_{t}-\mu_{f}$ to the residual-stream state $h_{f}(q)$, at the output of layer $L$ and the last prompt token only (at strength 1)” 支持：推理时注入的位置和强度
- **[S33]** §3 正文 — “The first part, the few-shot shift, is the same for every format and moves the template’s zero-shot mean to its few-shot mean.” 支持：少样本偏移的作用
- **[S34]** §3 正文 — “The second, MeanAlign, differs per format and removes its offset by moving its mean to the template’s zero-shot mean.” 支持：MeanAlign的作用
- **[S35]** §5 正文 — “ShotAlign keeps half or more of the few-shot prompt’s gain in mean accuracy (a median over all cells of 65% on MCQA and 50% on classification for the cheap build” 支持：ShotAlign保留少样本平均准确率增益的一半以上
- **[S36]** §5 正文 — “the few-shot prompt remains the better option when cost is not a concern.” 支持：成本不敏感时少样本仍是更好选择
- **[S37]** §8 实践建议 — “the most important part is to write complete prompts with an answer cue, a label list and an output format.” 支持：实践建议：先写完整提示
- **[S38]** §8 实践建议 — “A strength of 1 works best, and ShotAlign hardly changes with which demonstrations are used or how many per class” 支持：强度1最好，对示例不敏感
- **[S39]** §8 实践建议 — “The effort is better spent on choosing the layer, which needs only about 50 labelled dev questions, and on building the target from several formats.” 支持：应把精力花在选层和多格式目标上
- **[S40]** §7 正文 — “Pooling the target over 3 formats costs little (within $0.6$ points as compared to using 20 formats), while using only a single format is consistently underperforming.” 支持：目标至少池化3个格式

**论文自述局限**

- 需要开放权重模型或能暴露残差流的推理栈，无法用于封闭API。
- 假设查询格式已知，且需要约10条该格式的无标注问题和每类少量带标注示例。
- 选层使用开发标签；廉价构建依赖随机抽取的问题和格式，单个单元增益可波动数分。
- 8个模型中4个来自Qwen3家族，最大32B；Gemma-3-4B因激活维度大被排除。
- 只研究指令微调模型，未覆盖基座模型。
- 使用常数偏移，无法修正输入相关的错误（如TREC、分类改写）。
- 只做单token标签评测，未覆盖开放式生成，可能影响推理模型的结果。
- 主要研究FormatSpread式格式变化，未覆盖选项顺序等其他扰动。

**建议后续验证**

- 在开放式生成和推理模型上验证ShotAlign是否仍能降低格式敏感。
- 在封闭API模型上评估无法访问残差流时的替代方案（如输出校准）与ShotAlign的差距。
- 在选项顺序、示例顺序等其他提示扰动上测试方法是否有效。
- 在基座模型（非指令微调）上复现实验，检验结论是否成立。
- 在查询数较少的部署场景中重新核算构建成本与少样本提示的盈亏平衡点。
- 在更多模型家族和更大规模模型上检验效果与格式敏感度的关系是否稳定。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48282/fig-01.png)

*图 1：Figure 1: Accuracy of Qwen3-8B on ARC-Challenge in 20 meaning-preserving formats of the same prompt, sorted by the accuracy without steering (Base). The few-shot prompt removes the 42-point spread at the cost of demonstrations in every query, while ShotAlign, a zero-shot prompt with one steered layer, brings every format to similar performance. Steering gives most of the format robustness of demonstrations without adding them to the prompt. ｜ 出处：https://arxiv.org/html/2612.48282v1/figures/format_sensitivity_teaser.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48282/fig-02.png)

*图 2：Figure 5: Median gain in mean accuracy across formats (top) and on the worst format (bottom) against total compute: tokens processed to build the method once per model and dataset and to answer 10000 queries, as a multiple of answering them zero-shot (training tokens count three times). ShotAlign, cheap: 10 unlabelled questions per format, the target from 3 formats, the layer chosen on 50 dev questions in 20 formats. Medians over all 80 cells (48 MCQA, 32 classification), as in Table 1 . LTV is also shown when built from 10 questions per format (78 cells with these runs, while Table 13 refits LTV on cached states in all 80), and PriDe applies only to MCQA. ｜ 出处：https://arxiv.org/html/2612.48282v1/figures/gain_vs_compute.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48282/fig-03.png)

*图 3：Figure 6: Accuracy cost (mean minus worst prompt) of three sources of prompt variation, without (hatched) and with (solid) a targeted fix: the missing text for missing information and ShotAlign for format and wording. Missing information matters most but is fixed in the text, while format remains and is reduced by ShotAlign, and wording matters little. ｜ 出处：https://arxiv.org/html/2612.48282v1/figures/sensitivity_sources_fixed.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48282/fig-04.png)

*图 4：Figure 7: Median gain in mean accuracy over the 10 held-out minimal templates (left, top), median reduction of their spread (left, bottom) and median gain on the worst template (right), with label-probability scoring (solid) and 10-token generation (hatched). ShotAlign is built per template. Batch Calibration reweights label scores, so it applies only to label probabilities. The dataset cue is the answer cue of the dataset’s complete templates (on MCQA it is “Answer:”, so those bars coincide). Adding the format line with the labels and “Answer:” as text raises mean accuracy and the worst template, and reduces the spread, more than both steering methods. ｜ 出处：https://arxiv.org/html/2612.48282v1/figures/missing_information_edits.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48282/fig-05.png)

*图 5：Figure 8: Median worst-format gain against the number of unlabelled questions per format, with LTV and a nearest-neighbour shift at the final layer refitted on the same questions. Horizontal lines mark methods that need no per-format build questions, and the square marks F2C, trained on 200 questions. ShotAlign is flat from 10 questions. ｜ 出处：https://arxiv.org/html/2612.48282v1/figures/data_budget_ltv.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48282/fig-06.png)

*图 6：Figure 9: Gain of ShotAlign in mean accuracy across formats (middle) and in worst-format accuracy (bottom) at each of the six grid layers, shallow to deep (median over datasets per model; grey: the other six models; black: median over all cells). Bars above: how often selection on dev picks each layer. The best layer differs between models, from shallow for Llama-3.1-8B to deep for Qwen3-32B on MCQA. ｜ 出处：https://arxiv.org/html/2612.48282v1/figures/layer_choice.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
