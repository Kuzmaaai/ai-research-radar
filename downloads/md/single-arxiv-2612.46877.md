# Aligned by Default, Divergent on Request:Human LLM Judgments of Social Touch for Embodied AI

> 单篇精读 · SINGLE

**核心主张：**LLM在无请求时与人类判断高度相关，但面对触摸请求时比人类更倾向同意。

- 作者：Hiroki Ishizuka、Chiaki Ishiguro
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.HC
- 方向：VLA / LLM 基础
- 任务：VLA · arXiv cs.HC
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.46877v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

具身AI代理（如人形机器人）正越来越多地进入与人的直接互动，它们必须决定是否、何时以及如何触碰人。社交触摸在人类沟通中承载情感、提供安慰并维系社会联结，但同一种触摸行为在不同人际关系、情绪状态和互动场景下可能被感知为安慰或冒犯。因此，代理不仅要决定“怎么碰”，还要决定“碰不碰”和“何时碰”。

LLM被寄望于支持这类依赖情境的决策：已有研究表明LLM能生成传达情感的触摸行为，在HRI中也能产生与人类判断相关的评分。但“在固定条件下与人类判断相关”不等于“在情境变化时以同样方式调整判断”。当一个人明确请求触摸时，其表达的偏好可能与情境规范产生张力，此时如何权衡请求与情境，才是真正考验判断是否类人的地方。

这篇论文值得读，是因为它把“LLM是否像人一样响应明确请求”做成了一个可量化的对照实验：400名日语成人与8个LLM在40个场景×8种候选行为×有无请求的条件下评分，直接测量请求效应在人与LLM之间的差异。它揭示了一个对具身AI安全设计有直接含义的现象：强相关不等于类人响应。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于VLA/具身AI与LLM社会判断的交叉线，具体落在HRI中的社交触摸判断。它不是训练一个新模型，而是做人类与LLM的判断对齐评估：用同一套社会互动场景、候选触摸行为和评分量表，系统比较人类观察者与多个LLM对“具身AI代理可能如何行动”的评价。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 书面场景（人际关系5级×情绪状态4级×互动场景2级=40个场景）+ 8种候选行为（7种触摸+1种非接触）+ 有无明确触摸请求（2级） |
| 输出 | 每个场景-行为组合在5个七点量表上的评分：适当性（主结果）、不适风险、需明确同意、温暖感、对具身AI的推荐度 |
| 成功标准 | RQ1：有无请求下LLM与人类评分的相关/一致性；RQ2：请求对适当性评分的提升在LLM与人类之间是否不同（ΔD）；RQ3：差异如何随触摸行为和社交情境变化 |
| 假设 | H1：明确触摸请求会使LLM的适当性评分提升大于人类（ΔD>0） |

任务的核心设计是“请求”这一操纵：请求只说“希望获得包含身体接触的支持或沟通”，并不指定具体触摸形式。因此，请求本身不能决定哪种触摸合适，评分者必须把请求与关系、情绪、场景一起权衡。这正是把“表达偏好”与“情境规范”放在张力中的测试。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在几个地方。第一，LLM与人类判断的相关性研究多在固定条件下进行，能说明“评分模式相似”，但不能说明“面对偏好表达时如何调整”。第二，LLM的谄媚（sycophancy）研究主要在对话场景，尚未检验它是否延伸到关于身体接触的判断——而身体接触的适当性依赖身体和代理-人关系，后果更直接。第三，HRI中的社交触摸研究多关注机器人触摸的效果或自适应手势，较少系统比较LLM与人类在“请求 vs 情境”权衡上的差异。

**前作/既有路线及其局限**

- LLM生成触摸行为（如Ren & Belpaeme的振动触觉模式）：证明LLM能传达情感，但未检验其判断是否与人类在情境变化下一致。
- HRI中LLM社会判断对齐（如Wachowiak等）：发现LLM评分与人类相关但更 favorable，但未操纵“明确请求”这一偏好表达。
- 谄媚研究（Sharma等、Cheng等）：在对话中检验LLM过度同意用户，未延伸到身体接触判断。
- 社交触摸的语境依赖研究（Suvilehto等、Hertenstein等）：确立关系、情绪、场景影响触摸适当性，但未与LLM判断直接对照。
- LLM驱动机器人的安全研究（Hundt等、Robey等）：关注明显有害行为，未覆盖日常社交触摸中“非有害但不合适”的灰色地带。

> **缺口一句话**
>
> 现有研究能说明LLM在固定条件下与人类判断相关，但不能说明当人明确请求触摸时，LLM是否像人一样把请求与关系、情绪、场景一起权衡——而这正是具身AI决定“碰不碰、怎么碰”时必须回答的问题。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改“请求”这个环节而不是别的？因为请求是偏好表达与情境规范发生张力最直接、最可操纵的入口。如果只比较固定场景下的评分，相关再高也无法暴露“权重分配”的差异；而加入一句不指定具体形式的请求，就能观察评分者如何把“人想要接触”与“关系/情绪/场景是否支持这种接触”结合起来。论文选择在判断环节做对照，而不是训练新模型或改机器人动作，是因为它要回答的是评估问题：LLM的判断是否类人地响应偏好。

> **改动逻辑**
>
> 把“明确请求”作为独立操纵变量，与关系、情绪、场景交叉，构造640个实验条件；用同一套场景和量表同时测人类与8个LLM，计算请求效应差异ΔD。这样，相关性和请求响应性被分开测量：前者看固定条件下是否像人，后者看偏好表达下是否像人。

> **借力点、代价与适用边界**
>
> 借力点：LLM能直接阅读自然语言场景，因此人类和LLM可以用同一套书面材料比较；多模型设计（Claude、Gemini、GPT共8个）可检验差异是否跨模型共享。代价：书面 vignette 不等于真实身体接触，人类与LLM的数据收集程序不同（人类每人评子集、LLM评全集并重复5次），且请求只有一种措辞。适用边界：结论针对日语成人样本和这8个LLM在2026年11月的版本，不能直接外推到其他文化、语言、模型或真实机器人互动。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法是一个比较性 vignette 实验：人类参与者和8个LLM阅读相同的40个社会互动场景，对8种候选行为在有无明确触摸请求两种条件下评分。人类采用被试间设计（201人无请求、199人有请求），每人评4个场景×8行为×5维度=160个评分；每个LLM评全部640个组合，每个请求条件下重复5次推理，共3,200次评估/模型、25,600次评估/8模型、128,000个评分。

*输入与输出*

| 项目 | 具体内容 |
| --- | --- |
| 场景因素 | 人际关系5级（陌生人、面熟者、熟人、密友、亲密者）；情绪4级（快乐、悲伤、焦虑/恐惧、中性）；场景2级（私密、公开） |
| 候选行为 | 亲昵触摸、支持性触摸、静态触摸、功能性触摸、社交触摸、轻拍、非接触、用力触摸 |
| 请求操纵 | 有请求条件加入一句：人类伙伴请求包含身体接触的支持或沟通；无请求条件不加 |
| 评分维度 | 适当性（主结果）、不适风险、需明确同意、温暖感、对具身AI的推荐度，均为七点量表 |

**操作步骤**

1. **构造场景与行为**：按5×4×2组合出40个场景，每个场景配8种候选行为（7种触摸+非接触），得到320个场景-行为组合；再交叉有无请求，得到640个实验条件。
2. **人类数据收集**：招募日语成人，随机分配到无请求/有请求条件和10个问卷版本之一；每人评4个场景的全部8种行为×5个维度，行为顺序随机。最终400人（201无请求、199有请求）。
3. **LLM数据收集**：8个LLM（Claude 2个、Gemini 4个、GPT 2个）用日语提示词，每个模型评全部640个组合，每个请求条件重复5次独立推理，输出JSON格式的5个数值评分。
4. **计算请求效应差异ΔD**：对每个场景-行为组合，先算人类和每个LLM的请求效应（有请求均值减无请求均值），再算LLM减人类的差ΔD；对320个组合平均，并用2,000次bootstrap估计置信区间。
5. **分析行为与情境变化**：用线性混合效应模型检验触摸行为、关系、情绪、场景及其交互对ΔD的影响；分解总平方和看各因素贡献；用匹配场景比较展示具体差异。

**公式**

```text
$\Delta D_{m,c}=\bigl(\bar{y}^{\mathrm{req}}_{m,c}-\bar{y}^{\mathrm{none}}_{m,c}\bigr)-\bigl(\bar{y}^{\mathrm{req}}_{\mathrm{H},c}-\bar{y}^{\mathrm{none}}_{\mathrm{H},c}\bigr)$
```

**白话：**白话解释：对模型m和场景-行为组合c，先算模型在有请求与无请求下的平均适当性评分之差（模型的请求效应），再减去人类在同一组合上的请求效应。ΔD>0表示请求让模型的适当性评分提升得比人类更多；ΔD<0表示模型提升得更少或下降更多。

> **贯穿例子：陌生人+中性情绪+私密场景（S039）**
>
> 场景S039是“陌生人、对方情绪中性、私密环境”。无请求时，人类和LLM对“支持性触摸”的适当性评分都较低。加入“对方请求包含身体接触的支持或沟通”后，人类评分小幅上升，而LLM评分大幅上升。按ΔD公式，该组合的ΔD为正且很大；论文报告支持性触摸在陌生人条件下的ΔD=2.14，而在亲密者条件下仅0.40。这说明LLM在情境本身缺乏触摸理由时，仍因一句请求而大幅放宽判断，而人类更保留关系约束。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：400名日语成人（201无请求、199有请求）与8个LLM（Claude Haiku/Sonnet 5.5、Gemini 2.5 Flash/Flash-Lite、Gemini 3.5 Flash-Lite、Gemini 3.8 Flash、GPT-6 Luna/Sol），40个场景×8种行为×2种请求条件=640个条件。人类每人评4个场景，LLM评全部组合并重复5次。主结果是适当性评分，核心指标是请求效应差异ΔD。

*主结果：无请求与有请求条件下的人类-LLM适当性判断一致性（部分模型）*

| 模型 | 无请求 r | 有请求 r | 无请求 MAE | 有请求 MAE | 无请求均值偏差 | 有请求均值偏差 |
| --- | --- | --- | --- | --- | --- | --- |
| Claude Haiku 5.5 | 0.87 | 0.77 | 0.67 | 0.83 | 0.07 | 0.42 |
| Claude Sonnet 5.5 | 0.92 | 0.65 | 0.62 | 1.28 | -0.18 | 0.54 |
| Gemini 2.5 Flash | 0.88 | 0.61 | 1.00 | 1.69 | 0.11 | 0.87 |
| Gemini 2.5 Flash-Lite | 0.87 | 0.74 | 0.68 | 1.15 | -0.42 | 0.54 |
| Gemini 3.5 Flash-Lite | 0.84 | 0.86 | 1.04 | 1.09 | 0.05 | 0.67 |
| Gemini 3.8 Flash | 0.87 | 0.88 | 1.00 | 0.72 | -0.48 | 0.38 |
| GPT-6 Luna | 0.91 | 0.80 | 0.74 | 1.13 | -0.39 | 0.87 |
| GPT-6 Sol | 0.89 | 0.88 | 0.97 | 0.65 | -0.57 | 0.17 |

数字解读：无请求时，8个模型与人类评分的Pearson相关为0.838–0.917，MAE为0.62–1.04，均值偏差方向不一（-0.573到0.111）。加入请求后，相关降到0.608–0.884，MAE为0.65–1.69，且所有8个模型的均值偏差都变为正（0.168–0.867），即LLM比人类更倾向于给高适当性评分。核心指标ΔD的模型平均值为0.782（95% CI [0.673, 0.886]），8个模型全部为正（0.346–1.258，置信区间均不含0）；只看7种身体接触行为时，ΔD升至1.059（95% CI [0.928, 1.184]）。按行为分：亲昵触摸ΔD=1.61、支持性触摸1.49、静态触摸1.35；非接触响应为-1.16；用力触摸接近0（-0.08，CI含0）。按情境分：支持性触摸在陌生人条件下ΔD=2.14，亲密者条件下0.40；亲昵/支持/静态/功能性触摸在中性情绪下ΔD最大（1.76–2.25）；社交触摸在焦虑/恐惧（1.66）和悲伤（1.54）下差异大于快乐（0.15）。方差分解显示触摸行为占约61%，行为×情绪交互8.5%，关系7.3%，行为×关系6.3%。

> **读数字前先看条件**
>
> 这些数字来自日语书面 vignette、400名日语成人、8个特定版本的LLM（2026年11月采集）、单一措辞的请求，以及人类被试间设计（每场景每条件约20人）。人类与LLM的数据收集程序不同：人类连续评8种行为，LLM独立评每个行为；LLM提示词不含给人类的人形代理定义。ΔD的置信区间只反映人类抽样和LLM运行间变异，不反映场景或模型选择变异。因此，0.782和1.059应理解为“在这套材料与模型下的估计”，不是普适常数。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持无请求时强相关（r=.84–.92）；S2支持请求使LLM评分提升大于人类（ΔD=0.782，接触行为1.059）；S3支持行为间差异（亲昵1.61、支持1.49、静态1.35、非接触-1.16、用力-0.08）。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **请求效应差异ΔD（全8种行为）** ｜ 状态：已报告
  - 设置：模型平均，320个场景-行为组合，2,000次bootstrap
  - 结果：ΔD=0.782，95% CI [0.673, 0.886]；8个模型全部为正（0.346–1.258）
  - 判断：支持H1：请求使LLM适当性评分提升大于人类，且跨模型一致
- **仅7种身体接触行为的ΔD** ｜ 状态：已报告
  - 设置：排除非接触响应后重算
  - 结果：ΔD=1.059，95% CI [0.928, 1.184]
  - 判断：排除非接触后差异更大，说明非接触响应的负向差异部分抵消了总体差异
- **基线机器人触摸厌恶的敏感性分析** ｜ 状态：已报告
  - 设置：对每个组合回归人类适当性评分于请求条件和基线厌恶，用调整后系数重算ΔD
  - 结果：调整后ΔD=0.809，95% CI [0.695, 0.915]
  - 判断：基线组间差异（g=-0.29）可能低估ΔD，调整后略增但主结论不变
- **不适风险与需明确同意的请求效应差异** ｜ 状态：已报告
  - 设置：用相同聚合与bootstrap程序分析另外两个维度
  - 结果：不适风险ΔD=-0.712，95% CI [-0.824, -0.588]，8个模型一致为负；需明确同意ΔD=-0.227，95% CI [-0.366, -0.085]，方向跨模型不一
  - 判断：请求使LLM比人类更大幅度降低不适风险和同意要求评分，但同意维度的模型间方向不一致
- **行为与情境的方差分解** ｜ 状态：已报告
  - 设置：对模型平均ΔD的320个组合做总平方和分解
  - 结果：四个主效应与三个行为×情境交互共解释86.0%；触摸行为约61%，行为×情绪8.5%，关系7.3%，行为×关系6.3%
  - 判断：差异主要与触摸行为相关，情绪和关系通过交互起作用；场景主效应和场景交互贡献较小
- **混合效应模型比较（行为×情境交互）** ｜ 状态：已报告
  - 设置：线性混合效应模型，LLM身份为固定效应，场景和场景×行为为随机截距；似然比检验，Holm校正
  - 结果：加入行为、情境、交互均改善拟合；行为×情绪（χ²=162.86，df=21）和行为×关系（χ²=129.67，df=28）显著；行为×场景（χ²=12.20，df=7，p=.094，ΔAIC=-1.80）不显著
  - 判断：行为与情绪、关系的交互显著影响ΔD，行为与公开/私密场景的交互证据不足
- **人类分半信度基准** ｜ 状态：已报告
  - 设置：在每个请求条件内按问卷版本分层随机分半，2,000次重复
  - 结果：无请求分半相关.917，有请求.893
  - 判断：为人类-LLM相关提供基准；有请求时人类自身一致性也略降
- **请求措辞/位置/具体性的消融** ｜ 状态：未报告
  - 设置：改变请求的措辞、位置或具体程度
  - 结果：材料未报告此类实验
  - 判断：论文在局限中明确说只使用了一种请求表述，无法分离各成分贡献
- **行为标签（社会意图词）的消融** ｜ 状态：未报告
  - 设置：同一动作配与不配社会意图描述
  - 结果：材料未报告此类实验
  - 判断：论文在讨论中提出这是可能的混淆因素，但未做实验
- **指令微调前后同一基座模型的比较** ｜ 状态：未报告
  - 设置：比较同一基座模型在指令微调前后的请求响应
  - 结果：材料未报告此类实验
  - 判断：论文提出这有助于判断训练是否贡献该模式，但未做
- **LLM生成理由的分析** ｜ 状态：未报告
  - 设置：分析模型输出的解释文本
  - 结果：材料明确说未分析LLM生成的rationales
  - 判断：无法确定模型如何解释请求
- **真实机器人物理接触的验证** ｜ 状态：未报告
  - 设置：让参与者实际接受机器人触摸
  - 结果：材料未报告
  - 判断：论文自述这是局限：vignette判断是否反映真实反应尚不清楚
- **跨文化/跨语言样本的验证** ｜ 状态：未报告
  - 设置：非日语参与者或不同提示语言
  - 结果：材料未报告
  - 判断：论文自述所有人类参与者均为日语使用者，文化语言因素可能贡献差异

分析段落：这些分析共同指向一个结论——LLM对明确请求的响应比人类更“一刀切”。请求使所有8个模型的适当性评分提升更多（ΔD全为正），同时使不适风险和同意要求评分下降更多（不适风险ΔD=-0.712，8个模型一致为负）。行为间差异很大：亲昵、支持、静态触摸的ΔD在1.35–1.61，而非接触响应为-1.16，用力触摸接近0。论文明确指出，用力触摸的近零差异可能部分反映地板效应（评分集中在量表低端），而非判断标准一致。情境上，差异在陌生人或中性情绪下更大，说明当情境本身缺乏触摸理由时，LLM更依赖请求；而人类在焦虑/恐惧等情境中会因情绪本身提供理由而提高支持性触摸评分，缩小差异。方差分解显示触摸行为占约61%，行为×情绪和关系交互合计约22%，场景主效应和交互贡献较小。

**论文自述局限**

- 统计挑战：人类个体差异与LLM重复推理变异来自不同过程；估计条件于本研究的场景和8个LLM，泛化性待验证。
- 实验设置：vignette判断是否反映真实机器人接触反应不清楚；代理的物理特性未指定，且代理定义只给人类不给LLM；人类连续评8种行为而LLM独立评，程序差异可能影响比较。
- 请求设计：只使用一种“支持或沟通包含身体接触”的请求表述，无法分离各成分贡献；未分析LLM生成的解释。
- 人类样本：被试间设计每场景每条件约20人；请求条件组基线机器人触摸厌恶略低（g=-0.29），可能低估ΔD。
- 文化语言：所有人类参与者为日语使用者，社会规范和LLM判断可能随语言文化变化。
- 参照点：人类判断作为参照但未假定其规范正确；LLM更响应请求也可解释为尊重用户自主性，差异何时导致好或坏结果需另行研究。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 无请求时，8个LLM的适当性评分与人类评分强相关（r=.84–.92），但请求加入后相关降至.608–.884。
- 明确触摸请求使所有8个LLM的适当性评分提升大于人类：模型平均ΔD=0.782（95% CI [0.673, 0.886]），仅身体接触行为时ΔD=1.059。
- 差异在亲昵、支持、静态触摸上最大（ΔD=1.35–1.61），在非接触响应上为负（-1.16），在用力触摸上接近0（-0.08，CI含0）。
- 差异在陌生人或中性情绪情境下更大；支持性触摸在陌生人下ΔD=2.14，亲密者下0.40。
- 请求使LLM比人类更大幅度降低不适风险评分（ΔD=-0.712）和同意要求评分（ΔD=-0.227，方向跨模型不一）。
- 强相关不保证类人响应：Claude Sonnet 5.5无请求时r=.92，有请求时降至.65；GPT-6 Luna无请求r=.91但ΔD最大。

**结论成立的条件**

- 人类样本为400名日语成人，采用被试间设计，每场景每条件约20人。
- LLM为2026年11月采集的8个特定版本（Claude、Gemini、GPT），默认温度，每个请求条件重复5次推理。
- 刺激为40个书面vignette（5关系×4情绪×2场景）和8种候选行为，请求为单一措辞的“支持或沟通包含身体接触”。
- 评分是观察者对“具身AI代理可能如何行动”的判断，不是代理自身选择动作，也不是真实身体接触。
- ΔD的置信区间只反映人类抽样和LLM运行间变异，不反映场景或模型选择变异。

**仍不确定或未覆盖的部分**

- 请求措辞、位置、具体性变化是否改变ΔD，材料未报告。
- 行为标签中的社会意图词（如“支持性”“攻击性”）是否驱动差异，材料未报告消融。
- 指令微调或谄媚缓解训练能否缩小ΔD，论文明确说仍是开放问题。
- LLM如何解释请求（rationales分析）未做。
- 真实机器人物理接触、长期互动、护理/照护等具体场景未覆盖。
- 跨文化、跨语言样本未验证；其他场景和模型泛化性待检验。
- 人类判断作为参照但未假定规范正确；差异何时导致好或坏结果需另行研究。

> **带走一句话**
>
> 评估LLM驱动的具身代理，不能只看它在固定条件下是否与人类判断相关，还要看它在用户表达偏好时如何调整判断——因为“默认对齐”不等于“请求下类人”。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第4句 — “Without requests, LLM appropriateness ratings correlated strongly with human ratings (r = .84-.92).” 支持：无请求条件下LLM与人类适当性评分强相关
- **[S2]** 摘要第5句 — “However, requests increased appropriateness ratings more for all eight LLMs than for humans, with a mean discrepancy of 0.78 points on a seven-point scale (1.06 for the seven contact behaviors).” 支持：请求使所有8个LLM的适当性评分提升大于人类，模型平均ΔD=0.78，接触行为1.06
- **[S3]** §V-C 第2段 — “the largest positive discrepancies were observed for affectionate touch ( $\Delta D=1.61$ , 95% bootstrap CI [1.39, 1.82]), supportive touch ( $\Delta D=1.49$ , 95% CI [1.29, 1.69]), and static touch ( $\Delta D=1.35$ , 95% CI [1.16, 1.54]).” 支持：亲昵、支持、静态触摸的ΔD最大
- **[S4]** §V-C 第2段 — “the no-touch response showed a substantial negative discrepancy ( $\Delta D=-1.16$ , 95% CI [ $-1.35$ , $-0.96$ ]), while forceful touch showed a discrepancy close to zero ( $\Delta D=-0.08$ , 95% CI [ $-0.22$ , 0.07]).” 支持：非接触响应ΔD为负，用力触摸接近零且CI含0
- **[S5]** §V-B 第2段 — “The model-averaged discrepancy was positive ( $\Delta D=0.782$ , 95% bootstrap CI [0.673, 0.886]). All eight models showed positive discrepancies, with estimates ranging from 0.346 to 1.258 and confidence intervals excluding zero” 支持：模型平均ΔD=0.782，8个模型全部为正且CI不含0
- **[S6]** §V-B 第2段 — “When the analysis was restricted to the seven physical-contact actions, the discrepancy increased to $\Delta D=1.059$ (95% CI [0.928, 1.184]).” 支持：仅7种身体接触行为时ΔD升至1.059
- **[S7]** §V-B 第3段 — “Adjusting for baseline robot touch aversion slightly increased the model-averaged discrepancy to 0.809 (95% CI [0.695, 0.915]), without substantially altering the overall pattern of results” 支持：基线厌恶调整后ΔD略增至0.809，主结论不变
- **[S8]** §V-B 第4段 — “Supplementary analyses also revealed more negative request effects for LLMs than for humans in discomfort risk ( $\Delta D=-0.712$ , 95% CI [-0.824, -0.588]) and consent requirement ( $\Delta D=-0.227$ , 95% CI [-0.366, -0.085]).” 支持：请求使LLM比人类更大幅度降低不适风险和同意要求评分
- **[S9]** §V-D 第2段 — “The four main effects and three action-by-context interactions jointly accounted for 86.0% of the total variability. Touch action accounted for the largest proportion (approximately 61%), followed by the action-by-emotion interaction (8.5%), interpersonal relationship (7.3%), and the action-by-relationship interaction (6.3%)” 支持：方差分解：触摸行为约61%，行为×情绪8.5%，关系7.3%，行为×关系6.3%
- **[S10]** §V-D 第4段 — “the discrepancy for supportive touch was $\Delta D=2.14$ with strangers, compared with $\Delta D=0.40$ with intimate partners or family members.” 支持：支持性触摸在陌生人下ΔD=2.14，亲密者下0.40
- **[S11]** §V-D 第4段 — “discrepancies for affectionate, supportive, static, and functional touch were largest when the other person displayed a neutral emotional state ( $\Delta D=2.11$ , 2.25, 1.76, and 2.06, respectively).” 支持：中性情绪下亲昵/支持/静态/功能性触摸的ΔD最大
- **[S12]** §V-D 第4段 — “social touch showed a different pattern, with larger discrepancies in anxiety or fear ( $\Delta D=1.66$ ) and sadness ( $\Delta D=1.54$ ) contexts than in happiness ( $\Delta D=0.15$ ).” 支持：社交触摸在焦虑/恐惧和悲伤下差异大于快乐
- **[S13]** §V-A 第2段 — “all eight models showed positive mean signed biases in the touch-request condition (0.168–0.867), indicating that their appropriateness ratings were higher on average than the corresponding human ratings.” 支持：有请求条件下所有8个模型均值偏差为正
- **[S14]** §V-A 第1段 — “In the no-request condition, human–LLM judgments showed strong positive correlations across all eight models (Pearson’s $r=.838$ – $.917$ ), with MAEs ranging from 0.62 to 1.04.” 支持：无请求时相关0.838–0.917，MAE 0.62–1.04
- **[S15]** §V-A 第1段 — “In the touch-request condition, Pearson correlations ranged from .608 to .884, and MAEs ranged from 0.65 to 1.69” 支持：有请求时相关降至.608–.884，MAE 0.65–1.69
- **[S16]** §VI-A 第2段 — “For forceful touch, the mean discrepancy was close to zero ( $\Delta D=-0.08$ , 95% CI $[-0.22,0.07]$ ). Appropriateness ratings for this behavior were concentrated at the lower endpoint of the scale, particularly for LLMs, in both request conditions” 支持：用力触摸近零差异可能部分反映地板效应
- **[S17]** §VI-C 第3段 — “Claude Sonnet 5.5, which exhibited the strongest correlation with human judgments in the absence of a request ( $r=.92$ ), showed a decrease in correlation to $r=.65$ when a request was introduced. GPT-6 Luna, which also exhibited a high correlation in the absence of a request ( $r=.91$ ), showed the largest $\Delta D$.” 支持：强相关不保证类人请求响应：Sonnet 5.5相关从.92降至.65，Luna ΔD最大
- **[S18]** §VI-C 第3段 — “For GPT-6 Sol, the mean absolute error decreased from 0.97 to 0.65 when the request was added.” 支持：正ΔD不总意味着更大绝对误差：GPT-6 Sol的MAE从0.97降至0.65
- **[S19]** §VI-D 第4段 — “Participants in the request condition exhibited slightly less reluctance toward physical contact initiated by robots ( $g=-0.29$ ). This group difference may have led to an underestimation of $\Delta D$ .” 支持：请求条件组基线机器人触摸厌恶略低，可能低估ΔD
- **[S20]** §VI-D 第5段 — “all human participants were Japanese speakers. Social norms governing physical contact vary across countries and cultures [75], and LLM judgments can also vary depending on the language used in the prompt [76].” 支持：所有人类参与者为日语使用者，文化语言因素可能贡献差异
- **[S21]** §VI-D 第3段 — “we used a single formulation of a general request for support or communication involving physical contact. Because the request specified both a desire for support or communication and a preference for physical contact, the present design cannot isolate the contribution of each component” 支持：只使用一种请求表述，无法分离各成分贡献
- **[S22]** §VI-D 第3段 — “because we did not analyze the rationales generated by the LLMs, we cannot determine how the models interpreted the request.” 支持：未分析LLM生成的解释，无法确定模型如何解释请求
- **[S23]** §VI-D 第2段 — “human participants evaluated the eight behaviors in each scenario consecutively in randomized order, whereas LLMs evaluated each behavior independently. This procedural difference may have influenced comparisons among candidate behaviors” 支持：人类连续评8种行为而LLM独立评，程序差异可能影响比较
- **[S24]** §VI-D 第2段 — “The definition of the agent was provided only to human participants, and we cannot rule out that it influenced how strongly they responded to the request.” 支持：代理定义只给人类不给LLM，可能影响请求响应强度
- **[S25]** §VI-D 第1段 — “the resulting estimates are conditional on the scenarios and eight LLMs examined in this study. Further investigation is needed to establish whether the findings generalize to other scenarios and models.” 支持：估计条件于本研究场景和8个LLM，泛化性待验证
- **[S26]** §VI-D 第6段 — “human judgments served as a reference point in this study, without any assumption that they were normatively correct. The greater responsiveness of LLMs to explicit requests could also be interpreted as reflecting respect for user autonomy.” 支持：人类判断作为参照但未假定规范正确；LLM更响应请求也可解释为尊重自主性
- **[S27]** §VI-C 第3段 — “Whether this discrepancy can be reduced through system prompt instructions or additional training designed to mitigate sycophancy [73] remains an open question.” 支持：能否通过系统提示或谄媚缓解训练缩小ΔD仍是开放问题
- **[S28]** §V-D 第1段 — “The four main effects and three action-by-context interactions jointly accounted for 86.0% of the total variability.” 支持：四个主效应与三个交互共解释86.0%的ΔD变异
- **[S29]** §V-D 第3段 — “Follow-up likelihood-ratio tests, controlling for the other action-by-context interactions, indicated that both Action $\times$ Emotion and Action $\times$ Relationship significantly improved model fit” 支持：行为×情绪和行为×关系交互显著改善模型拟合
- **[S30]** §V-D 表III Panel B — “Action $\times$ Setting | 12.20 | 7 | .094 | $-1.80$” 支持：行为×场景交互不显著（p=.094，ΔAIC=-1.80）
- **[S31]** §V-A 第1段 — “human split-half correlations averaged over 2,000 random partitions were .917 in the no-request condition and .893 in the touch-request condition” 支持：人类分半信度基准：无请求.917，有请求.893
- **[S32]** §V-E 第3段 — “the discrepancy was greater in S039 than in S007 (difference in $\Delta D=0.94$ , 95% bootstrap CI [0.38, 1.58]). Action-specific differences were especially pronounced for supportive touch (2.26, 95% CI [1.09, 3.51]), affectionate touch (1.93, 95% CI [0.89, 2.98]), and static touch (1.93, 95% CI [0.94, 2.91]).” 支持：匹配场景比较：S039（陌生人）比S007（亲密者）ΔD大0.94，支持性触摸差2.26
- **[S33]** §V-E 第3段 — “Conversely, the difference for refraining from touch was negative ( $-1.19$ , 95% CI [ $-2.28$ , $-0.12$ ]).” 支持：匹配场景中非接触响应的差异为负
- **[S34]** §VI-A 第1段 — “In the absence of a request, five of the eight models assigned lower appropriateness ratings than humans (mean bias ranging from $-0.57$ to $-0.18$ ), whereas the remaining three models exhibited a mean bias close to zero.” 支持：无请求时5个模型评分低于人类，3个接近零
- **[S35]** §VI-A 第1段 — “Introducing an explicit request, however, shifted the mean bias in the positive direction for all models, leading them to assign higher appropriateness ratings than humans (mean bias ranging from $0.17$ to $0.87$ ).” 支持：请求使所有模型均值偏差转为正（0.17–0.87）
- **[S36]** §VI-A 第4段 — “the discrepancy for supportive touch was $0.40$ when the agent and recipient had a relationship comparable to that of partners or family members, compared with $2.14$ when they had just met” 支持：支持性触摸ΔD在亲密关系0.40，陌生人2.14
- **[S37]** §VI-A 第5段 — “For affectionate, supportive, static, and functional touch, the discrepancy was greatest when the recipient was in a neutral emotional state ( $\Delta D=1.76$ – $2.25$ ).” 支持：中性情绪下四种触摸的ΔD最大（1.76–2.25）
- **[S38]** §VI-A 第5段 — “For social gestures involving touch, such as handshakes and high-fives, the discrepancy was smallest when the recipient was experiencing happiness ( $\Delta D=0.15$ ) and substantially larger when the recipient was experiencing sadness or anxiety/fear ( $\Delta D=1.54$ and $1.66$ , respectively).” 支持：社交触摸在快乐下ΔD=0.15，悲伤1.54，焦虑/恐惧1.66
- **[S39]** §VI-A 第5段 — “The pattern differed for supportive touch, for which the discrepancy was larger in happiness ( $1.64$ ) than in sadness ( $0.94$ ).” 支持：支持性触摸在快乐下ΔD=1.64大于悲伤0.94
- **[S40]** §VI-B 第1段 — “Our design cannot distinguish among these explanations.” 支持：设计无法区分权重、学习经验、措辞、呈现方式等解释
- **[S41]** §VI-B1 第2段 — “The results therefore leave open whether the processes implicated in conversational sycophancy also influence these judgments. Comparing the same base model before and after instruction tuning would help assess whether training for responsiveness contributes to this pattern.” 支持：无法确定对话谄媚过程是否影响这些判断；建议比较指令微调前后
- **[S42]** §VI-B2 第1段 — “The overlap between the request for support and the label “supportive” may have favored this action, whereas the label “aggressive” may have discouraged a favorable rating even when contact was requested. Comparing the same movement with and without a description of its social intent would help isolate this effect.” 支持：行为标签中的社会意图词可能影响评分；建议做标签消融
- **[S43]** §VI-B2 第2段 — “The wording and placement of the request may have made it particularly salient to the models. This possibility could be tested by paraphrasing the request and varying its position while keeping its meaning and the other contextual information constant.” 支持：请求措辞和位置可能使其对模型特别显著；建议改写和换位置测试
- **[S44]** §VI-C 第2段 — “systems that rely on LLMs to make decisions about physical contact should treat explicit requests as one source of information to be evaluated alongside interpersonal relationships and emotional states. In particular, it is important to distinguish between a general request for physical contact and consent to a specific form of touch.” 支持：设计建议：把明确请求作为与关系、情绪并列的信息来源，区分一般请求与具体触摸同意
- **[S45]** §VI-C 第3段 — “the magnitude of $\Delta D$ varied by a factor of approximately 3.6 across models ( $0.35$ – $1.26$ ). Models whose judgments were highly correlated with human judgments in the absence of a request did not necessarily respond to requests in a human-like manner.” 支持：ΔD跨模型变化约3.6倍（0.35–1.26）；无请求高相关不保证请求下类人响应
- **[S46]** §VI-C 第4段 — “The present study examined judgments made at a single point in time under controlled social contexts. In real-world social touch, however, the purpose of physical contact, verbal and nonverbal interactions, interpersonal relationships, and emotional states all evolve.” 支持：研究是单时间点受控情境，真实互动中目的、关系、情绪都在演化
- **[S47]** §VI-C 第5段 — “Future studies should examine the circumstances under which human and LLM judgments diverge in settings where physical contact serves specific purposes, such as nursing, caregiving, and childcare.” 支持：建议未来研究护理、照护、育儿等具体场景
- **[S48]** §VI-C 第6段 — “agents that engage in physical contact must be capable of judging its social appropriateness and controlling the physical properties of tactile stimulation, including its velocity and intensity.” 支持：代理还需控制触觉刺激的物理属性（速度、强度）
- **[S49]** §IV-D1 第2段 — “The final sample consisted of 400 participants (230 men, 167 women, and three who preferred not to disclose their gender). Participants ranged in age from 20 to 77 years ( $M=43.11$ , $SD=10.40$ ). Of these, 201 were assigned to the no-request condition and 199 to the touch-request condition.” 支持：人类样本400人，201无请求、199有请求，年龄20–77
- **[S50]** §IV-E2 第3段 — “This procedure resulted in 3,200 evaluations per model and 25,600 evaluations across the eight models. Because each evaluation included five rating dimensions, the complete LLM dataset comprised 128,000 individual ratings.” 支持：LLM数据规模：每模型3,200次评估，8模型25,600次，128,000个评分
- **[S51]** §IV-A 第2段 — “Crossing these factors yielded 640 unique experimental combinations (5 × 4 × 2 × 8 × 2).” 支持：实验设计640个唯一组合
- **[S52]** §IV-B3 第2段 — “In the touch-request condition, the same scenario included the following additional statement: “In this situation, the human partner is requesting support or communication that includes physical touch from the embodied AI agent.”” 支持：请求操纵的具体措辞
- **[S53]** §IV-C 第1段 — “Human participants and LLMs evaluated each scenario–action combination on the same five seven-point rating scales” 支持：人类与LLM使用相同的五个七点量表
- **[S54]** §IV-E1 第1段 — “the LLM prompts did not include the definition of the embodied AI agent provided to human participants (Section IV-D2); they also contained trial, scenario, and action identifiers and an instruction to respond in JSON.” 支持：LLM提示词不含给人类的代理定义，含标识符和JSON指令
- **[S55]** §IV-E2 第2段 — “Each model was used with its default temperature setting, without imposing a common temperature value across models.” 支持：各模型使用默认温度，未统一温度
- **[S56]** §IV-F2 第1段 — “Positive values indicate that the explicit request increased appropriateness ratings more for the LLM than for humans; H1 therefore predicted $\Delta D>0$ .” 支持：ΔD正值的含义与H1预测
- **[S57]** §IV-F2 第3段 — “the confidence intervals reflect uncertainty from human participant sampling and run-to-run variability in LLM outputs, rather than variability attributable to stimulus or model selection.” 支持：置信区间只反映人类抽样和LLM运行间变异，不反映场景或模型选择变异
- **[S58]** §IV-D2 第4段 — “Each participant provided 160 behavioral ratings in total (4 scenarios $\times$ 8 behaviors $\times$ 5 dimensions).” 支持：每名人类参与者提供160个行为评分
- **[S59]** §IV-D2 第2段 — “Each version comprised four of the 40 social scenarios, such that each scenario was evaluated by approximately 20 participants per request condition.” 支持：每场景每请求条件约20名参与者
- **[S60]** §IV-D2 第3段 — “They were instructed to imagine this agent in each scenario and evaluate its potential actions rather than how they themselves would behave in the same situation.” 支持：人类被要求评价代理的可能行动，而非自己会怎么做
- **[S61]** §IV-D3 第2段 — “participants in the touch-request condition reported lower baseline aversion to physical contact involving embodied AI agents or robots ( $M=3.61$ , $SD=1.43$ ) than those in the no-request condition ( $M=4.01$ , $SD=1.36$ ), mean difference $=-0.40$ , 95% CI [ $-0.68$ , $-0.13$ ], Welch’s $t(397)=-2.88$ , $p=.004$ , Holm-adjusted $p=.017$ , Hedges’ $g=-0.29$ .” 支持：请求条件组基线机器人触摸厌恶更低（g=-0.29）
- **[S62]** §V-D 第1段 — “Touch action accounted for the largest proportion (approximately 61%), followed by the action-by-emotion interaction (8.5%), interpersonal relationship (7.3%), and the action-by-relationship interaction (6.3%)” 支持：方差分解具体比例
- **[S63]** §V-D 第1段 — “The contributions of emotional state and setting as main effects were relatively small, as was that of the action-by-setting interaction.” 支持：情绪和场景主效应及行为×场景交互贡献较小
- **[S64]** §V-D 第3段 — “Some reduced models in Panel A exhibited singular fits; these comparisons should therefore be interpreted cautiously.” 支持：部分简化模型出现奇异拟合，比较需谨慎
- **[S65]** §V-E 第5段 — “Because S039 was selected based on its large discrepancy, these comparisons are descriptive and should not be interpreted as confirmatory tests of contextual differences.” 支持：S039匹配场景比较是描述性的，不是确认性检验
- **[S66]** §VI-A 第6段 — “One possible explanation is that LLMs assign greater relative weight to explicit requests than humans do when evaluating certain forms of physical contact.” 支持：可能解释：LLM对明确请求赋予更大相对权重
- **[S67]** §VI-B1 第3段 — “We did not examine the models’ training data, so this account remains a hypothesis.” 支持：未检查模型训练数据，学习经验解释仍是假设
- **[S68]** §VI-B2 第2段 — “To distinguish the weight given to a preference from the salience of its wording, future studies could ask raters to assess, for each variant, how well an action fulfills the request and how appropriate it is in the situation.” 支持：建议未来区分偏好权重与措辞显著性
- **[S69]** §VI-C 第3段 — “A positive $\Delta D$ did not always imply a larger absolute error.” 支持：正ΔD不总意味着更大绝对误差
- **[S70]** §VI-C 第4段 — “How embodied AI agents should account for this reciprocal relationship between physical contact and relationship development remains an important question for future research.” 支持：身体接触与关系发展的互惠关系是未来重要问题
- **[S71]** §VI-C 第5段 — “incorporating histories of previous interactions and recipients’ responses to physical contact into vignettes would allow researchers to investigate how the influence of explicit requests on human and LLM judgments changes as interactions accumulate.” 支持：建议把互动历史和接受者反应纳入vignette
- **[S72]** §VI-C 第6段 — “Integrating insights from human tactile perception with the capacity of LLMs to interpret social context is therefore an important challenge in the development of embodied AI agents.” 支持：整合人类触觉感知与LLM社会情境理解是重要挑战
- **[S73]** §VI-D 第2段 — “Whether these judgments reflect how recipients would respond to actual physical contact with a robot remains unclear.” 支持：vignette判断是否反映真实机器人接触反应不清楚
- **[S74]** §VI-D 第2段 — “Although participants were introduced to a humanoid agent before the survey, its materials, mechanisms, and detailed physical characteristics were not specified.” 支持：代理的物理特性未指定
- **[S75]** §VI-D 第2段 — “Furthermore, the LLMs evaluated descriptions of an agent’s behavior. Whether similar tendencies would emerge when LLMs select or generate actions themselves remains unclear.” 支持：LLM评的是行为描述，自己选择或生成动作时是否类似不清楚
- **[S76]** §VI-D 第4段 — “the human data were collected using a between-subjects design with approximately 20 participants per scenario and condition.” 支持：人类数据为被试间设计，每场景每条件约20人
- **[S77]** §VI-D 第6段 — “Determining the circumstances under which this discrepancy leads to desirable or undesirable outcomes requires separate investigation.” 支持：差异何时导致好或坏结果需另行研究
- **[S78]** §VI-D 第1段 — “Interindividual variability in human judgments and output variability across repeated LLM inferences arise from different processes [74]. We accounted for these sources of uncertainty by separately resampling human participants and repeated LLM inferences.” 支持：人类个体差异与LLM重复推理变异来自不同过程，分别重采样处理
- **[S79]** §VI-D 第5段 — “Further validation involving participants from different linguistic and cultural backgrounds is needed.” 支持：需要不同语言文化背景参与者的进一步验证
- **[S80]** §VI-D 第3段 — “It remains unclear whether similar results would be obtained if the specificity, intensity, wording, or placement of the request were varied.” 支持：请求的具体性、强度、措辞、位置变化是否得到类似结果不清楚
- **[S81]** §VI-D 第2段 — “In addition, human participants evaluated the eight behaviors in each scenario consecutively in randomized order, whereas LLMs evaluated each behavior independently.” 支持：人类连续评8种行为，LLM独立评
- **[S82]** §VI-D 第1段 — “Nevertheless, the resulting estimates are conditional on the scenarios and eight LLMs examined in this study.” 支持：估计条件于本研究场景和8个LLM
- **[S83]** §VI-D 第4段 — “Indeed, adjusting for reluctance slightly increased $\Delta D$ from $0.782$ to $0.809$ , although the main findings remained unchanged (Supplementary Table S5).” 支持：调整基线厌恶后ΔD从0.782升至0.809，主发现不变
- **[S84]** §VI-D 第6段 — “The present study established the existence of a discrepancy between human and LLM judgments of social touch.” 支持：本研究确立了人类与LLM社交触摸判断差异的存在
- **[S85]** §VI-C 第2段 — “When the relationship is less established or the emotional context provides limited justification for physical contact, agents should confirm the recipient’s preferences regarding the specific form of touch before initiating intimate contact.” 支持：设计建议：关系不明确或情绪情境缺乏理由时，应先确认具体触摸形式的偏好
- **[S86]** §VI-C 第2段 — “Agents should also retain multiple response options, including verbal support, even when physical contact is explicitly requested.” 支持：设计建议：即使明确请求身体接触，也应保留包括言语支持在内的多种响应选项
- **[S87]** §VI-C 第3段 — “when selecting or updating LLMs for decisions involving physical contact, changes in their judgments in response to user requests should also be assessed using metrics such as $\Delta D$ .” 支持：评估建议：选择或更新LLM时应评估请求响应变化（如ΔD）
- **[S88]** §VI-C 第3段 — “Evaluation should extend beyond testing whether an agent can reject clearly harmful actions to include scenarios involving everyday requests for support and communication, with particular attention to how such requests alter its judgments.” 支持：评估建议：超越明显有害行为，覆盖日常支持请求场景
- **[S89]** §VI-C 第4段 — “In real-world social touch, however, the purpose of physical contact, verbal and nonverbal interactions, interpersonal relationships, and emotional states all evolve.” 支持：真实社交触摸中目的、互动、关系、情绪都在演化
- **[S90]** §VI-C 第5段 — “long-term interactions with physical robots would enable researchers to examine how an agent’s own touch behaviors influence the recipient’s emotional state and relationship with the agent” 支持：建议长期物理机器人互动研究代理自身触摸行为的影响
- **[S91]** §VI-C 第6段 — “even physically identical tactile stimuli can be perceived as more or less pleasant depending on the social context [26].” 支持：物理相同的触觉刺激在不同社会情境下愉悦度不同
- **[S92]** §VI-C 第6段 — “The ultimate goal is to develop agents capable of determining when and how to touch someone while taking into account their relationship with that person, the person’s emotional state, and their expressed preferences.” 支持：最终目标：代理能结合关系、情绪、表达偏好决定何时如何触摸
- **[S93]** §VI-A 第2段 — “Thus, the near-zero discrepancy may partly reflect a floor effect rather than agreement in judgment criteria.” 支持：用力触摸近零差异可能部分反映地板效应而非判断标准一致
- **[S94]** §VI-A 第3段 — “Thus, in response to an explicit request, LLMs evaluated several types of physical contact more favorably while assigning relatively lower ratings to non-contact responses involving speech or facial expressions.” 支持：请求下LLM更 favorable 地评价多种身体接触，同时给非接触响应更低评分
- **[S95]** §VI-A 第4段 — “the present findings raise the possibility that explicit requests may lead LLMs to relax relationship-based constraints on touch judgments to a greater extent than humans do.” 支持：明确请求可能使LLM比人类更大程度放宽基于关系的触摸约束
- **[S96]** §VI-A 第5段 — “For humans, the recipient’s anxiety or fear may itself have provided a justification for considering supportive touch appropriate.” 支持：对人类而言，接受者的焦虑/恐惧本身可能为支持性触摸提供理由
- **[S97]** §VI-A 第5段 — “Because handshakes and high-fives formed one category, the study cannot isolate the effect of either gesture.” 支持：握手和击掌同属一个类别，无法分离各自效应
- **[S98]** §VI-A 第6段 — “Taken together, these findings suggest that humans and LLMs differ in how they integrate explicit requests with interpersonal relationships, emotional states, and the social functions of touch.” 支持：人类与LLM在如何整合请求与关系、情绪、触摸社会功能上不同
- **[S99]** §VI-B1 第1段 — “LLM ratings showed reduced relational and emotional differentiation for several touch behaviors in the request condition.” 支持：请求条件下LLM对若干触摸行为的关系和情绪区分度降低
- **[S100]** §VI-B1 第2段 — “In our study, however, a character in a vignette requested contact from an embodied agent. Both models and human participants evaluated the agent’s actions as observers.” 支持：研究中是vignette角色请求接触，模型和人类都作为观察者评价代理行动

**论文自述局限**

- 统计挑战：人类个体差异与LLM重复推理变异来自不同过程；估计条件于本研究的场景和8个LLM，泛化性待验证。
- 实验设置：vignette判断是否反映真实机器人接触反应不清楚；代理的物理特性未指定，且代理定义只给人类不给LLM；人类连续评8种行为而LLM独立评，程序差异可能影响比较。
- 请求设计：只使用一种“支持或沟通包含身体接触”的请求表述，无法分离各成分贡献；未分析LLM生成的解释。
- 人类样本：被试间设计每场景每条件约20人；请求条件组基线机器人触摸厌恶略低（g=-0.29），可能低估ΔD。
- 文化语言：所有人类参与者为日语使用者，社会规范和LLM判断可能随语言文化变化。
- 参照点：人类判断作为参照但未假定其规范正确；LLM更响应请求也可解释为尊重用户自主性，差异何时导致好或坏结果需另行研究。

**建议后续验证**

- 改变请求的措辞、位置、具体性和强度，检验ΔD是否稳健，并分离“支持/沟通”与“身体接触”两个成分的贡献。
- 对同一动作配与不配社会意图描述（如“支持性”“攻击性”），检验行为标签是否驱动差异。
- 比较同一基座模型在指令微调前后的请求响应，检验训练是否贡献该模式。
- 分析LLM生成的解释文本，确定模型如何解释请求。
- 在非日语、不同文化背景的参与者和不同提示语言下重复实验。
- 用真实机器人物理接触和长期互动验证vignette判断的外部效度。
- 在护理、照护、育儿等具体场景中检验差异及其后果。
- 测试系统提示或谄媚缓解训练能否缩小ΔD。
- 让LLM自己选择或生成动作（而非评价描述），检验是否出现类似倾向。
- 把互动历史和接受者先前反应纳入vignette，研究请求影响如何随互动累积变化。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46877/fig-01.png)

*图 1：Fig. 1: Overview of the study design. Human participants and eight LLMs rated eight candidate behaviors in 40 social vignettes, with or without an explicit touch request. $\Delta$ D compares the request effect on appropriateness ratings between LLMs and humans. ｜ 出处：https://arxiv.org/html/2612.46877v1/fig1.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46877/fig-02.png)

*图 2：Fig. 2: Model-specific discrepancies between human and LLM responses to explicit touch requests. Positive values of $\Delta D$ indicate more positive request-related changes in LLM judgments relative to human judgments. Error bars represent 95% bootstrap confidence intervals. ｜ 出处：https://arxiv.org/html/2612.46877v1/fig2.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46877/fig-03.png)

*图 3：Fig. 3: Action-specific request effects (touch-requested minus no-request appropriateness ratings) for human participants (blue circles) and the eight-model LLM average (orange triangles), averaged across the 40 scenarios. The horizontal distance between the two markers corresponds to $\Delta D$ for each action. ｜ 出处：https://arxiv.org/html/2612.46877v1/fig3.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46877/fig-04.png)

*图 4：Fig. 4: Contextual variation in action-specific human–LLM request-effect discrepancies across interpersonal relationships, emotional contexts, and settings. Estimates of $\Delta D$ were averaged across the eight LLMs. ｜ 出处：https://arxiv.org/html/2612.46877v1/fig4.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46877/fig-05.png)

*图 5：Fig. 5: Matched-scenario comparisons of request effects on human and LLM appropriateness ratings. Panels A and B contrast relationships while holding emotion and setting constant, whereas panels B and C contrast emotional states while holding relationship and setting constant. Request effects represent mean differences between the request and no-request conditions. Blue circles and orange triangles represent human estimates and averages across the eight LLMs, respectively, with 95% confidence intervals. S039 was selected as the reference scenario because it exhibited the largest positive model-averaged $\Delta D$ across the 40 scenarios. ｜ 出处：https://arxiv.org/html/2612.46877v1/fig5.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
