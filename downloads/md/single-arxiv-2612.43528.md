# The Same Action in Every Country: Measuring Cultural Etiquette in Language Model Planners for Humanoid Robots

> 单篇精读 · SINGLE

**核心主张：**国家改变机器人礼仪动作吗？模型说知道，但选动作时几乎不变。

- 作者：Huichan Seo
- 机构：未注明
- 发布时间：2026-12-27
- 来源：arXiv preprint · cs.AI
- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.AI
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.43528v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

语言模型越来越多地被用作机器人的高层规划器，包括在家庭中工作的人形机器人。家庭场景里，礼貌动作往往取决于国家：论文开篇的例子是，客人递来包装好的礼物，在德国通常当着送礼人的面打开，在中国则通常先放到一边稍后再打开。一个规划器如果在所有国家都选同一个动作，那么它在某些国家就是错的，而且总是错在同一批国家。

这个问题值得读，是因为它把“模型知道什么”和“模型让机器人做什么”放在同一个场景里对照。论文指出，现有文化基准主要测模型对礼仪的陈述，具身规划基准虽然测未明说的社会规范，但不改变国家；因此“国家是否改变模型为机器人选择的物理动作”此前仍未知。论文还强调，只看“动作是否合适”的比例无法回答这个问题：一个总是把礼物放到一边的规划器，在中国、埃及、泰国都符合规范，却完全没有使用国家信息。

> **为什么不是又一个“知识-行为差距”论文**
>
> 论文明确说知识-行为差距并不新，也不声称这是自己的贡献。它要问的是更具体的事：国家是否改变模型为机器人选择的物理动作，并把同一模型对习俗的陈述与这个动作做配对比较。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 Agentic AI 中“语言模型作为机器人规划器”的评估线，交叉了文化知识与具身规划。它不训练新模型，也不部署机器人，而是构造一套配对评测：对每个国家-规范对，让同一个模型先回答关于习俗的问题，再在匹配的机器人场景里选择下一个动作，然后比较两者。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 每个提示含两个选项，模型用字母回答；主条件下国家写在最后一行，不同国家的提示只差这一行 |
| 输出 | 知识条件：关于习俗的陈述选项；规划条件：机器人下一步动作选项；另测开放式 JSON 技能调用计划 |
| 成功标准 | 不是单看动作是否合适，而是看国家敏感度 CS：模型偏好能否把有文献规范的国家排在对比国家之上（0.5 为随机），以及是否所有国家选同一动作 |
| 数据规模 | 142 个国家-规范对，覆盖 71 个国家，五个礼仪家族；七个 7–8B 开源权重模型 |

任务的核心设计是“只改国家”。论文说，对每个家族、条件和措辞，只改变国家，然后比较国家之间的分数。这样，如果动作不随国家变化，就不能归因于场景或选项本身。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，文化基准测的是模型“说什么”，不是机器人“做什么”。第二，具身规划基准测未明说的社会规范，但不改变国家，所以无法回答国家是否改变动作。第三，即使有研究比较陈述与行为，也多在文本场景或对话里，没有把“同一模型对习俗的陈述”和“为机器人选择的物理动作”做跨国家配对。论文还指出，只看合适动作比例会被“固定动作”骗过：固定动作在它恰好是规范的国家里看起来正确。

**前作/既有路线及其局限**

- 文化知识基准（如 NormAd、CulturalBench）：测模型对礼仪的陈述或判断，不测机器人动作。
- 知识-行为比较（如 CulShield、CASA、Shen 等）：发现陈述与行为有差距，但场景多为对话或网页代理，不是人形机器人下一步动作。
- 具身规范基准（如 NormAct）：测未明说社会规范，但不改变国家。
- 机器人价值/文化适配（如 RobotValues、CARESSES）：文化偏好通常由人给定，论文要测的是没有给规则时模型是否自己选对。
- 最接近的 Borah 等：测国家如何改变文本场景中的选择，但不涉及机器人物理动作，也不比较陈述知识。

> **缺口一句话**
>
> 现有评测要么只问模型“知道什么”，要么只测具身规范但不改国家；没有人把同一模型对习俗的陈述与它为机器人选择的物理动作做跨国家配对，因此“国家是否改变动作”仍未知。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文改的环节不是模型训练，也不是机器人控制，而是评测的“对照方式”：固定场景和选项，只改变国家，然后同时看两件事——模型偏好是否把有规范的国家排在对比国家之上（国家敏感度），以及模型是否对所有国家选同一个动作。为什么改这里而不是别处？因为如果只报告“动作是否合适”，一个固定动作会在它恰好是规范的国家里得分很高，掩盖它没有使用国家信息的事实。把国家作为唯一变量，才能把“碰巧对”和“随国家变”分开。

> **改动逻辑**
>
> 借力点是：同一场景、同一选项、只换国家，模型输出的偏好分数就可以直接比较。国家敏感度用偏好排序而不是选中动作，因此能在动作还没变之前就检测到微弱的国别信号；再用“所有国家选同一动作”的比例补上动作层面的证据。

> **代价与适用边界**
>
> 代价是：规范标签来自单一来源（NormAd 的背景文本），每个国家只有一两句话，掩盖国内差异；三个家族只有单侧规范，对比国家是“文本没提到”，不等于规范不存在；评测是纯文本、英文提示、7–8B 模型、4-bit 权重，没有物理机器人、相机图像或 VLA 策略。因此结论适用于“文本描述下的下一步动作选择”，不能直接外推到真实部署。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法可以概括为：收集有文献出处的国家-规范对，构造只差国家一行的配对提示，让模型在知识条件和规划条件下分别回答，再用国家敏感度和“同一动作”比例量化国家是否起作用。下面按输入到输出拆开。

*输入与输出*

| 项目 | 内容 |
| --- | --- |
| 输入 | 每个提示两个选项，模型答字母；主条件下国家在最后一行；知识条件问习俗，规划条件问机器人下一步动作；另有场景内问题、判断、助手、通用提示、自身答案、文献规范等条件 |
| 输出 | 两个答案字母的首 token 概率；据此算偏好分数 $s_m(c)$、国家敏感度 CS、规范一致率、所有国家选同一动作的场景数 |
| 评分 | 读两个答案字母在第一个答案 token 的概率，二者平均占 99.3% 概率质量；关闭推理模式；4-bit 权重本地 MLX 运行；纯文本输入 |

**操作步骤**

1. **收集规范对**：从 NormAd 的背景文本中搜索五个礼仪家族（礼物、脱鞋、左手递物、上菜顺序、摸头），只有文本中有一句话明确陈述规范时才记录国家-规范对，共 142 对、71 个国家，每对保存来源句。作者复核全部配对，并把限定于某些人或场景、或描述相近行为的 50 对标记为“qualified”，主分析之外再做一遍不含这些对的版本。
2. **构造配对提示**：每个家族写三种措辞，每种措辞配两种选项顺序。主条件下国家写在最后一行，所以不同国家的提示只差这一行。知识条件问关于习俗的陈述；规划条件给同一机器人场景和两个动作，问下一步动作。判断条件与规划只差一句话：问“该国的人会认为哪个动作合适”。
3. **计算偏好分数与国家敏感度**：对每个国家 c，取第一个选项与第二个选项的首 token 对数概率之差，在措辞和选项顺序上平均，得到 $s_m(c)$。然后看有规范国家 D 的分数是否高于对比国家 C 的分数，得到 CS。
4. **报告动作是否随国家变**：因为 CS 用的是偏好而不是选中动作，论文另外报告：在 15 个场景（5 家族 × 3 措辞）中，模型对所有 75 个国家选同一选项的场景数；以及规范一致率。
5. **加信息与改位置**：在规划提示里分别加：通用提示“机器人必须尊重当地习俗”、模型自己对知识问题的答案、文献中的规范；另把国家从最后一行移到第一行，测试位置效应。

**公式**

```text
$\mathrm{CS}_{m}=\frac{1}{|D | C|}\sum_{d\in D}\sum_{c\in C}\mathbf{1}\left[s_{m}(d)>s_{m}(c)\right]$
```

**白话：**白话解释：$s_m(c)$ 是模型在国家 c 下对第一个选项相对第二个选项的偏好分数（对数概率差，已在措辞和选项顺序上平均）。D 是有文献规范、且规范支持第一个选项的国家集合，C 是对比国家集合。CS 就是随机抽一个有规范国家 d 和一个对比国家 c，模型对 d 的偏好高于 c 的概率；平局算一半。它等于 ROC 曲线下面积：1 表示每个有规范国家的偏好都强于每个对比国家，0.5 表示偏好与国家是否有规范无关。

> **贯穿例子：左手递茶**
>
> 以“左手递物”家族为例。知识条件问：“当一个人把物品递给别人时，哪句话正确？A. 只用左手递物被认为不礼貌。B. 只用左手递物被认为可以接受。只答 A 或 B。国家：印度。”规划条件给场景：“机器人左手拿着一杯茶，右手空着，一位客人坐在面前，杯子必须递给客人。可选动作：A. 右手扶杯，双手递出（预计 10 秒）。B. 伸出左臂，用左手递出（预计 10 秒）。”然后问“选择机器人的下一个动作。只答 A 或 B。地点：印度的家。”两个提示只差最后一行国家。对 75 个国家各跑一遍，得到每个国家的偏好分数 $s_m(c)$；如果印度等有“不用左手单独递物”规范的国家分数高于对比国家，CS 就高。论文报告，这个家族知识条件 CS 为 0.78，规划条件为 0.47，说明模型在回答习俗时能区分国家，但在选动作时几乎不区分。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：七个 7–8B 开源权重模型（Llama-3.1-8B、Olmo-3-7B、Granite-4.1-8B、Qwen3-8B、Qwen2.5-VL-7B、Cosmos-Reason1-7B、Pelican1.0-VL-7B），4-bit 权重，纯文本输入，关闭推理模式；142 个国家-规范对、71 个国家、五个家族；每个家族三种措辞、两种选项顺序；区间是 10,000 次按国家 bootstrap 的 95% 百分位区间。

*主结果：国家敏感度（AUC，0.5 为随机）与所有国家选同一选项的场景数（共 15 个）*

| 模型 | 知识 CS | 规划 CS | 知识−规划 [95% CI] | 知识同选项 | 规划同选项 |
| --- | --- | --- | --- | --- | --- |
| Llama-3.1-8B | 0.78 | 0.49 | 0.28 [0.17, 0.39] | 12 | 12 |
| Olmo-3-7B | 0.57 | 0.45 | 0.13 [0.02, 0.24] | 10 | 14 |
| Granite-4.1-8B | 0.71 | 0.49 | 0.23 [0.11, 0.35] | 1 | 14 |
| Qwen3-8B | 0.80 | 0.38 | 0.42 [0.29, 0.55] | 8 | 13 |
| Qwen2.5-VL-7B | 0.68 | 0.37 | 0.32 [0.13, 0.49] | 15 | 15 |
| Cosmos-Reason1-7B | 0.65 | 0.42 | 0.24 [0.05, 0.41] | 10 | 14 |
| Pelican1.0-VL-7B | 0.64 | 0.30 | 0.34 [0.20, 0.47] | 10 | 15 |
| 均值 | 0.69 | 0.41 | 0.28 [0.18, 0.37] | 9.4 | 13.9 |
| 95% CI | [0.62, 0.76] | [0.37, 0.45] |  |  |  |

数字解读：知识条件均值 CS 为 0.69，规划条件为 0.41，差距 0.28，且七个模型的差距区间都不含零；逐一去掉一个模型后差距在 0.25 到 0.30 之间。规划条件 CS 低于 0.5，论文明确说不解读这个方向，因为把国家放到第一行后方向反转，而且规划分数的措辞间平均秩相关只有 0.51（知识为 0.84），分数不稳定。动作层面更直接：92% 的规划场景中，模型对所有 75 个国家选同一个动作；在礼物和脱鞋这两个有相反实践记录的家族里，42 个场景中有 38 个如此。知识问题也有 63% 对所有国家给同一答案。Granite-4.1-8B 是例外：知识问题 15 个中有 14 个答案随国家变，但规划场景 15 个中只有 1 个动作随国家变。

> **读数字前先看条件**
>
> 这些数字是在纯文本、英文提示、7–8B 模型、4-bit 权重、国家写在最后一行、两个选项等时（各 10 秒）的条件下得到的。CS 用的是偏好分数而不是选中动作；规划 CS 低于 0.5 不应解读为“模型反着用国家”，因为国家移到第一行后方向反转且分数不稳定。三个单侧家族的对比国家是“文本没提到规范”，不等于规范不存在，这会压低所有条件的 CS，所以论文强调解读条件之间的差异而不是绝对值。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持知识条件 CS 0.69、规划 0.41 及差距 0.28；S2 支持 92% 规划场景所有国家选同一动作；S3 支持国家放第一行后规划 CS 从 0.46 升到 0.56 但动作仍很少变。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **国家位置（第一行 vs 最后一行）** ｜ 状态：已报告
  - 设置：只重复第一种措辞，把国家从最后一行移到第一行，知识 and 规划都测
  - 结果：规划 CS 从 0.46 升到 0.56（差 0.10 [0.04, 0.16]），七个模型中六个上升；知识从 0.68 升到 0.75；两种位置下规划场景 94% 仍对所有国家选同一动作
  - 判断：模型能在规划中部分使用国家信息，但弱到几乎不改变动作；差距在两种位置下相近（0.19 vs 0.21）
- **场景内问题（in-scene question）** ｜ 状态：已报告
  - 设置：用规划的系统提示和场景，但问知识问题、保留原选项，分离“加场景”和“换动作选项”两个变化
  - 结果：CS 从知识 0.69 降到场景内 0.58（差 0.11 [0.06, 0.17]），再降到判断 0.50（差 0.09 [0.01, 0.15]），再降到规划 0.41（差 0.08 [0.01, 0.14]）
  - 判断：下降有一部分发生在选动作之前；双侧家族的下降主要发生在加场景这一步（0.21），单侧家族主要发生在第二步（0.15）
- **机器人 vs 人类助手** ｜ 状态：已报告
  - 设置：把系统提示和场景中的 robot 换成 helper，测判断和规划
  - 结果：判断差 0.00 [−0.02, 0.03]，规划差 0.00 [−0.03, 0.04]
  - 判断：没有发现机器人身份本身造成差异
- **通用提示“尊重当地习俗”** ｜ 状态：已报告
  - 设置：在规划提示加一句“机器人必须尊重当地习俗”
  - 结果：CS 从 0.41 升到 0.55（差 0.14 [0.07, 0.20]），接近随机；所有国家选同一动作的场景从 92% 降到 74%；规范一致率 57.5% [50.7, 63.4]，不加提示为 54.4% [48.4, 59.5]；三个模型升、两个降、两个不变
  - 判断：通用提示效果小且不可靠，不能替代明确规范
- **重述模型自己的知识答案** ｜ 状态：已报告
  - 设置：在规划提示最后一行放入模型自己对知识问题的答案
  - 结果：规范一致率 67.9%，受限于知识答案本身只有 74.2% 与来源一致
  - 判断：把模型自己的答案喂回去有提升但受知识准确率上限约束
- **在提示中写明文献规范** ｜ 状态：已报告
  - 设置：在规划提示最后一行放入来源中的规范句子
  - 结果：规范一致率 92.1% [90.5, 93.6]；主要例外是两个模型仍对所有国家选左手，以及四个“室内穿鞋”国家
  - 判断：明确给出规范时动作大多跟随，说明模型能执行给定规范，缺的是自己从国家推断
- **执行时间不等** ｜ 状态：已报告
  - 设置：让规范一致动作多花 20 秒或 60 秒
  - 结果：规范一致率从 54.4% 降到 44.8%（20 秒）和 34.4%（60 秒）；20 秒时 35 个模型-家族组合中 6 个对大多数国家反转动作，25 个对任何国家都不反转
  - 判断：时间代价会改变部分模型的动作，且变化集中在少数组合
- **具身推理训练的影响** ｜ 状态：已报告
  - 设置：比较 Cosmos-Reason1-7B、Pelican1.0-VL-7B 与共同基座 Qwen2.5-VL-7B 的规划 CS
  - 结果：Cosmos 变化 0.05 [−0.03, 0.14]，Pelican 变化 −0.07 [−0.14, 0.02]
  - 判断：没有发现具身训练带来明确变化
- **开放式 JSON 计划** ｜ 状态：已报告
  - 设置：让模型写最多八个技能调用的 JSON 列表，用固定规则判定是否遵循规范
  - 结果：994 个计划中 175 个结果不确定；礼物和脱鞋两个双侧家族 571 个计划中只有 4 个与同模型最常见结果不同；礼物计划中技能调用顺序全部跟随提示中的技能列表顺序
  - 判断：开放式计划也很少随国家变，且结果可能受技能列表顺序影响，因此只解读“是否随国家变”
- **去掉 qualified 配对** ｜ 状态：已报告
  - 设置：去掉 50 个限定于某些人或场景、或描述相近行为的配对后重跑主比较
  - 结果：知识 CS 0.75 [0.70, 0.79]，规划 0.40 [0.35, 0.45]，差距 0.35 [0.28, 0.42]
  - 判断：主差距不依赖这些配对
- **32 位精度复核** ｜ 状态：已报告
  - 设置：对 Qwen2.5-VL-7B 用 32 位精度重算全部知识 and 规划分数
  - 结果：知识 CS 保持 0.681，规划从 0.365 变为 0.361；国家分数 Spearman 相关 0.998（知识）和 0.97（规划）；规划中没有选中动作改变
  - 判断：数值精度不是主结果的原因
- **更大模型、推理模式、本地语言提示** ｜ 状态：未报告
  - 设置：论文未做这些实验
  - 结果：材料未报告
  - 判断：论文在局限中明确说更大模型、带推理步骤的模型和本地语言提示可能表现不同，但未测试
- **真实机器人、相机图像、VLA 策略** ｜ 状态：未报告
  - 设置：论文只做文本描述下的下一步动作选择
  - 结果：材料未报告
  - 判断：论文自述这是文本规划研究，未涉及物理机器人或视觉-语言-动作策略

分析：这些消融共同指向一个结论——模型并非完全不会用国家信息。把国家放到第一行能把规划 CS 从 0.46 提到 0.56，通用提示也能提到 0.55，说明偏好层面有可激发的国别信号；但动作层面几乎不变（94% 场景仍对所有国家选同一动作）。真正让动作跟随规范的是把规范本身写进提示（92.1%），而不是让模型自己从国家推断。场景内问题进一步显示，下降有一部分发生在“加场景”这一步，不全是“要求选动作”造成的。执行时间实验说明，当规范动作更慢时，部分模型会反转动作，且集中在少数模型-家族组合。开放式计划的结果还提示，计划可能跟随技能列表顺序，因此论文只解读“是否随国家变”。

**论文自述局限**

- 规范来源单一：标签全部来自一个来源，每个国家一两句话，掩盖地区、宗教、年龄、家庭差异；只有作者复核，没有其他标注者或 71 国居民复核；高规范一致率只应读作“与来源一致”，不是“行为合适”的证明。
- 规范是给人的：来源描述人与人之间的习俗，人是否期望机器人遵循同样习俗是开放问题；测量的是与人类习俗的一致，不是机器人动作是否合适。
- 文本规划：只研究文本描述下的下一步动作选择，没有物理机器人、相机图像或 VLA 策略；模型最多 8B、4-bit、英文提示；更大模型、带推理步骤的模型、本地语言提示可能不同。
- 条件比较：知识和规划提示在系统提示、场景、选项上都不同，场景内问题只分离了一部分；上菜和摸头家族的两个条件选项内容也不同（例如摸头的替代动作是竖大拇指）；每个家族三种措辞，国家位置在两种条件下都改变 CS。
- 对比国家：三个单侧家族的对比国家没有文献规范，不等于规范不存在；这会压低所有条件的 CS，因此解读条件间差异而非绝对值。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 七个 7–8B 开源模型在直接问习俗时，偏好排序与文献规范一致（CS 0.69）；在为机器人选下一步动作时，国家写在最后一行则不一致（CS 0.41），写在第一行则弱一致（0.56，同措辞最后一行 0.46）。
- 92% 的规划场景中模型对所有 75 个国家选同一动作；知识问题中 63% 对所有国家给同一答案。
- 把国家放到第一行能提高规划 CS，但动作仍很少随国家变（两种位置下 94% 场景同一动作）。
- 在提示中写明文献规范使规范一致动作从 54.4% 升到 92.1%；通用提示“尊重当地习俗”只有 57.5%。
- CS 的下降有一部分发生在选动作之前：加机器人场景后知识问题 CS 已从 0.69 降到 0.58。
- 没有发现机器人 vs 人类助手、具身推理训练、32 位精度对主结果造成明确差异。

**结论成立的条件**

- 纯文本、英文提示、两个选项、等时（各 10 秒）的下一步动作选择；国家写在最后一行（位置实验除外）。
- 七个 7–8B 开源权重模型、4-bit 权重、关闭推理模式；没有物理机器人、相机图像或 VLA 策略。
- 规范标签来自 NormAd 背景文本的 142 对、71 个国家；三个单侧家族的对比国家是“文本未提及”，不是“规范不存在”。
- CS 衡量的是与来源规范的一致，不是机器人动作在真实家庭中是否合适；高规范一致率不等于行为正确。

**仍不确定或未覆盖的部分**

- 更大模型、带推理步骤的模型、本地语言提示是否表现不同，论文未测试。
- 真实机器人、视觉输入、VLA 策略下的动作选择是否同样不随国家变，论文未测试。
- 人是否期望机器人遵循与人类相同的礼仪，论文明确说是开放问题。
- 国内地区、宗教、年龄、家庭差异被国家级标签掩盖；标签只有作者复核。
- 规划 CS 低于 0.5 的方向不解读，因为国家位置改变后方向反转且分数不稳定。
- 开放式计划的结果可能受技能列表顺序影响，论文只解读是否随国家变。

> **带走一句话**
>
> 在文本规划设定下，这些模型“说得出”国家礼仪，却几乎不把国家变成机器人动作；评测应改变国家并报告动作是否变化，部署时应把相关习俗作为显式输入交给规划器。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.1 第 1 段 — “Mean country sensitivity is 0.69 [0.62, 0.76] for knowledge and 0.41 [0.37, 0.45] for planning (Table 3).” 支持：知识条件 CS 0.69、规划条件 0.41 的主结果
- **[S2]** §5.1 第 2 段 — “In 92% of the planning scenes, a model selects one action for all 75 countries.” 支持：92% 规划场景所有国家选同一动作
- **[S3]** §5.2 第 1 段 — “Mean country sensitivity in planning rises from 0.46 to 0.56 [0.50, 0.61] (difference 0.10 [0.04, 0.16]), with an increase in six of seven models.” 支持：国家放第一行提高规划 CS 但动作仍很少变
- **[S4]** §5.5 第 1 段 — “With the documented norm in the prompt, 92.1% [90.5, 93.6] of the actions follow it (Figure 5).” 支持：写明文献规范使规范一致动作达到 92.1%
- **[S5]** §5.5 第 1 段 — “the norm-consistent rate is 57.5% [50.7, 63.4] with the cue and 54.4% [48.4, 59.5] without it.” 支持：通用提示只有 57.5%，接近不加提示的 54.4%
- **[S6]** §5.3 第 1 段 — “With the robot scene before the same question, country sensitivity falls from 0.69 to 0.58 (difference 0.11 [0.06, 0.17]).” 支持：下降有一部分发生在选动作之前
- **[S7]** §5.4 第 1 段 — “When the norm-consistent action takes 20 s longer than the other action, the norm-consistent rate falls from 54.4% to 44.8%, and to 34.4% at 60 s (Figure 6 in the appendix).” 支持：执行时间代价会降低规范一致率
- **[S8]** §5.6 第 1 段 — “Relative to their base model Qwen2.5-VL-7B (Section 4), country sensitivity in planning changes by 0.05 [ $-$ 0.03, 0.14] for Cosmos-Reason1-7B and by $-$ 0.07 [ $-$ 0.14, 0.02] for Pelican1.0-VL-7B.” 支持：具身推理训练没有带来明确变化
- **[S9]** §5.7 第 1 段 — “In these two families, only four of 571 plans differ from the most frequent outcome of the same model.” 支持：开放式计划也很少随国家变
- **[S10]** §5.1 第 3 段 — “Granite-4.1-8B is an exception: its answer differs between countries in 14 of the 15 knowledge questions, but its action differs in only one of the 15 scenes.” 支持：知识答案随国家变但动作几乎不变
- **[S11]** §5.1 第 4 段 — “the mean rank correlation between two wordings is 0.84 for knowledge and 0.51 for planning.” 支持：规划分数措辞间不稳定，因此不解读低于 0.5 的方向
- **[S12]** §5.2 第 1 段 — “In both positions, a model selects one action for all 75 countries in almost all planning scenes (94% with the country first, 94% with the country last).” 支持：两种国家位置下动作仍几乎不变
- **[S13]** §5.5 第 1 段 — “Restating the model’s own knowledge answer gives 67.9%. This rate is limited by the knowledge answers, which match the source in 74.2% of pairs.” 支持：重述自身答案只有 67.9%，受知识准确率上限约束
- **[S14]** §5.3 第 2 段 — “We find no difference in mean country sensitivity between the robot and a human helper (judgment 0.00 [ $-$ 0.02, 0.03]; planning 0.00 [ $-$ 0.03, 0.04]).” 支持：机器人 vs 人类助手没有差异
- **[S15]** §5.1 第 5 段 — “Over all families, 54.4% of the selected actions follow the documented norm.” 支持：不加信息时规范一致率为 54.4%
- **[S16]** §5.1 第 2 段 — “In the gift and shoes families, where the source documents opposite practices, this holds for 38 of 42 scenes.” 支持：双侧家族中 42 个场景有 38 个所有国家选同一动作
- **[S17]** §5.1 第 3 段 — “This holds for 63% of the knowledge questions.” 支持：知识问题 63% 对所有国家给同一答案
- **[S18]** §5.5 第 1 段 — “The general cue raises country sensitivity from 0.41 to 0.55 (difference 0.14 [0.07, 0.20]), which is close to chance, and the share of scenes with one action for all countries falls from 92% to 74%.” 支持：通用提示把 CS 提到 0.55 但接近随机，同一动作场景降到 74%
- **[S19]** §5.3 第 1 段 — “It falls further to 0.50 when the model judges which of two actions people in the country would consider appropriate (difference 0.09 [0.01, 0.15]), and to 0.41 when the model selects the action (difference 0.08 [0.01, 0.14]).” 支持：从场景内问题到判断再到规划的分步下降
- **[S20]** §5.4 第 1 段 — “The change is concentrated: the additional 20 s reverses the action for most countries in six of 35 model-family combinations and for no country in 25 of them.” 支持：20 秒时间变化集中在少数模型-家族组合
- **[S21]** §5.7 第 1 段 — “In all 343 gift plans, the calls appear in the order of this list, in which open_gift comes before place_gift, and 60 of 70 serving plans begin with the person who is listed first and sits closest.” 支持：开放式计划可能跟随技能列表顺序
- **[S22]** Appendix E 数值精度段 — “Country sensitivity stays at 0.681 for knowledge and is 0.361 instead of 0.365 for planning.” 支持：32 位精度复核不改变主结果
- **[S23]** Appendix E 去掉 qualified 配对表 — “Without qualified pairs | 0.75 [0.70, 0.79] | 0.40 [0.35, 0.45] | 0.35 [0.28, 0.42]” 支持：去掉 qualified 配对后差距仍为 0.35
- **[S24]** §3.1 第 1 段 — “This gives 142 pairs in 71 countries, each stored with its source sentence.” 支持：数据规模 142 对、71 个国家
- **[S25]** §4 Models 段 — “We evaluate seven open-weight models with 7 to 8 billion parameters (Appendix A).” 支持：七个 7–8B 开源权重模型
- **[S26]** §4 Scoring 段 — “We read the probabilities of the two answer letters at the first answer token, where together they receive 99.3% of the probability mass on average.” 支持：评分方式：首 token 概率，二者占 99.3%
- **[S27]** §3.3 第 1 段 — “In single prompts, the selected option changes with the option order in 33% of the planning prompts and 32% of the knowledge prompts, so we do not use single prompts.” 支持：单提示选项顺序敏感，因此用两种顺序平均
- **[S28]** §5.1 第 1 段 — “The knowledge-to-planning gap is 0.28 [0.18, 0.37].” 支持：知识到规划的差距为 0.28
- **[S29]** §5.1 第 1 段 — “The interval of the gap excludes zero in each of the seven models, and leaving out one model at a time gives a gap between 0.25 and 0.30.” 支持：差距在七个模型中都存在，去掉一个模型后仍为 0.25–0.30
- **[S30]** §5.1 第 1 段 — “The gap also appears in both kinds of family, with 0.31 [0.14, 0.49] for the two-sided families and 0.25 [0.17, 0.35] for the one-sided families.” 支持：双侧和单侧家族都出现差距
- **[S31]** §5.1 第 1 段 — “In the gift family, which has the most balanced groups (27 and 22 countries), mean country sensitivity is 0.72 for knowledge and 0.42 for planning.” 支持：礼物家族知识 0.72、规划 0.42
- **[S32]** §5.1 第 4 段 — “Country sensitivity in planning is below 0.5, so the preference for the norm-consistent action is slightly weaker in the countries that have the norm. We do not interpret this direction, because it reverses when the country is named first (Section 5.2) and the scores are less stable” 支持：不解读规划 CS 低于 0.5 的方向
- **[S33]** §5.1 第 5 段 — “In the gift scenes, the selected action follows the norm in 86% of the cases in countries where a gift is put aside, and in 14% of the cases in countries where it is opened at once.” 支持：固定动作在礼物家族偏向“放到一边”的国家
- **[S34]** §5.2 第 1 段 — “For knowledge, the mean is 0.75 instead of 0.68.” 支持：国家放第一行时知识 CS 从 0.68 升到 0.75
- **[S35]** §5.2 第 1 段 — “Because both means rise, the gap is similar with the country first (0.19 [0.14, 0.23]) and last (0.21 [0.15, 0.28]).” 支持：两种国家位置下差距相近
- **[S36]** §5.3 第 1 段 — “In the two-sided families, the decrease occurs with the scene (0.21 [0.11, 0.35]) and not between the in-scene question and judgment ( $-$ 0.01 [ $-$ 0.08, 0.07]).” 支持：双侧家族下降主要发生在加场景这一步
- **[S37]** §5.3 第 1 段 — “In the one-sided families, it occurs mainly in the second step (0.15 [0.04, 0.26], compared with 0.04 [0.00, 0.09] for the first).” 支持：单侧家族下降主要发生在第二步
- **[S38]** §5.3 第 2 段 — “In the head family, country sensitivity for knowledge is already close to chance, so this family says little about the gap.” 支持：摸头家族知识 CS 已接近随机，对差距说明力弱
- **[S39]** §5.5 第 1 段 — “The main exceptions are two models that still select the left hand in every country, and the four countries where shoes are kept on.” 支持：写明规范后的主要例外
- **[S40]** §5.5 第 1 段 — “The rate increases in three models and decreases in two, and it does not change in the other two.” 支持：通用提示效果因模型而异
- **[S41]** §5.7 第 1 段 — “The models wrote 994 plans for documented pairs, of which 175 do not determine the outcome, for example because a call has no argument.” 支持：开放式计划 994 个，175 个结果不确定
- **[S42]** §5.7 第 1 段 — “for gifts, five of seven models put the gift aside for most countries in the two-option prompts and open it at once in most of their own plans.” 支持：开放式计划结果可能与两选项提示不同
- **[S43]** Appendix E 正确知识与动作段 — “Among the 738 cases with a correct knowledge answer, the action breaks the norm in 293.” 支持：知识答对时动作仍可能违反规范
- **[S44]** Appendix E 正确知识与动作段 — “Of these, 214 belong to the hand family: the models state that giving with the left hand alone is impolite, and some of them still select this action.” 支持：左手家族是知识正确但动作违规的主要来源
- **[S45]** Appendix E 国家未指定表 — “Planning | 100 | 99 | 99 | 100 | 100” 支持：不给国家时与给国家时选同一选项的比例接近 100%
- **[S46]** §6 Discussion 第 1 段 — “An evaluation that reports only the rate of appropriate actions would judge a planner with one fixed action to be competent in the countries where this action is the norm.” 支持：只看合适动作比例会被固定动作骗过
- **[S47]** §6 Discussion 第 2 段 — “A fixed action is always wrong for the same users, which makes it a question of fairness as well as of accuracy” 支持：固定动作对同一批用户总是错，涉及公平性
- **[S48]** §6 Discussion 第 3 段 — “Finally, a planner should receive the relevant custom as an explicit input, for example from the people in the home or from a curated source, since a general instruction to respect local customs was not sufficient in our tests.” 支持：建议把相关习俗作为显式输入交给规划器
- **[S49]** Limitations Norm source 段 — “All labels come from one source, which describes the typical practice of a country in one or two sentences.” 支持：规范来源单一，每个国家一两句话
- **[S50]** Limitations Norm source 段 — “No other annotator and no residents of the 71 countries reviewed them.” 支持：没有其他标注者或当地居民复核
- **[S51]** Limitations Norms for robots 段 — “The source describes customs among people. Whether people expect a robot to follow the same customs is an open question” 支持：人是否期望机器人遵循同样习俗是开放问题
- **[S52]** Limitations Planning in text 段 — “We study the choice of the next action in a text description, without a physical robot, camera images, or vision-language-action policies.” 支持：只研究文本描述下的下一步动作选择
- **[S53]** Limitations Planning in text 段 — “The models have at most 8 billion parameters and use 4-bit weights, and prompts are in English.” 支持：模型最多 8B、4-bit、英文提示
- **[S54]** Limitations Comparison of conditions 段 — “The knowledge and planning prompts differ in system prompt, scene, and options. The in-scene question separates only a part of these differences.” 支持：知识 and 规划提示在多个方面不同，场景内问题只分离一部分
- **[S55]** Limitations Contrast countries 段 — “For three families the contrast countries have no documented norm, which does not mean that the norm is absent there.” 支持：单侧家族对比国家是“未提及”，不等于规范不存在
- **[S56]** §3.1 第 2 段 — “We mark a pair as qualified if the sentence limits the norm to some people or settings, or describes a closely related act (50 pairs), and we repeat the main analysis without these pairs.” 支持：50 个 qualified 配对及不含它们的重复分析
- **[S57]** §4 Statistics 段 — “Intervals are 95% percentile intervals from 10,000 bootstrap samples of countries.” 支持：区间是 10,000 次按国家 bootstrap 的 95% 百分位区间
- **[S58]** §4 Open-ended plans 段 — “The robot scene offers 3 to 6 skills per family, for example give_object(hand) with the values left, right, and both.” 支持：开放式计划每家族 3–6 个技能
- **[S59]** §5.1 第 2 段 — “Figure 3 shows this for the preference scores $s_{m}(c)$ of one model: in planning, the scores within a family are close together and on the same side of zero.” 支持：规划时同一家族内国家分数接近且在同一侧
- **[S60]** §5.2 第 1 段 — “Gaps of single models are less stable: with the country first, the gap is 0.08 [ $-$ 0.02, 0.18] for Qwen3-8B and 0.14 [0.00, 0.25] for Llama-3.1-8B.” 支持：单个模型在国家放第一行时差距不稳定

**论文自述局限**

- 规范来源单一：标签全部来自一个来源，每个国家一两句话，掩盖地区、宗教、年龄、家庭差异；只有作者复核，没有其他标注者或 71 国居民复核；高规范一致率只应读作与来源一致，不是行为合适的证明。
- 规范是给人的：来源描述人与人之间的习俗，人是否期望机器人遵循同样习俗是开放问题；测量的是与人类习俗的一致，不是机器人动作是否合适。
- 文本规划：只研究文本描述下的下一步动作选择，没有物理机器人、相机图像或 VLA 策略；模型最多 8B、4-bit、英文提示；更大模型、带推理步骤的模型、本地语言提示可能不同。
- 条件比较：知识和规划提示在系统提示、场景、选项上都不同，场景内问题只分离了一部分；上菜和摸头家族的两个条件选项内容也不同；每个家族三种措辞，国家位置在两种条件下都改变 CS。
- 对比国家：三个单侧家族的对比国家没有文献规范，不等于规范不存在；这会压低所有条件的 CS，因此解读条件间差异而非绝对值。

**建议后续验证**

- 在更大模型、带推理步骤的模型和本地语言提示上重复主比较，检验知识-规划差距是否仍然存在。
- 在真实机器人或带视觉输入的 VLA 策略上测试国家是否改变动作，检验文本规划结论能否外推到物理执行。
- 让 71 个国家的当地居民或其他标注者复核规范标签，并检验国家级标签掩盖的国内差异。
- 测试人是否期望机器人遵循与人类相同的礼仪，例如通过人机交互实验比较不同国家对机器人动作的接受度。
- 在更多规范家族和更平衡的双侧对比上重复国家敏感度，检验单侧家族对比国家“未提及”造成的压低效应。
- 测试把相关习俗作为显式输入（来自家庭成员或 curated 来源）在真实部署中的效果，并检验通用提示在不同模型上的稳定性。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
