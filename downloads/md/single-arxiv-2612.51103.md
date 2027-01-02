# Forgetting Is the Easy Part: What Continual Learning Actually Requires, from Corrections to Shared Memory

> 单篇精读 · SINGLE

**核心主张：**持续学习三件事：防遗忘最易，学会变更需明说，用上变更最难；共享存储常胜过权重。

- 作者：Oliver Zahn
- 机构：未注明
- 发布时间：2027-01-01
- 来源：arXiv preprint · cs.LG
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.51103v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

部署后的语言模型是一个冻结的快照，而它训练时依赖的库、默认值和事实仍在变化：函数被重命名、默认值翻转、测量值被修订。通常的补救是用当前数据重新训练，但论文指出这留下一个关键问题：新数据必须怎样陈述一次变更，模型才会真正按变更行动？这篇论文值得读，是因为它把“持续学习”拆成三个可分别测量的要求——保留旧知识、学会事实已变、把变更用起来——并给出从 7B 到 397B 混合专家模型的系统证据，说明三者难度差异巨大。

论文在互补学习系统循环中研究这个问题：事实写入带版本的存储，旧值保留并与新值用一条标记“已被取代”的边相连；LoRA 适配器从该存储生成的训练行中学习。作者用真实变更做测试——从 git 历史挖掘的重命名 API 与翻转默认值、2025 年后发布的库变更、修订的科学数值、六个月的 Wikidata 编辑——并用确定性匹配器或运行代码来评分，不让语言模型评判答案。

> **为什么这篇论文值得读**
>
> 它不只报告“回放能防遗忘”这一已知结论，而是用受控对比（行数与优化步数匹配、新值对照、故意错误的配对）和真实更新测试，把“知道一个修正”与“使用一个修正”之间的落差量化出来，并比较了训练权重与在提问时读取存储两条路线。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 LLM 基础中的持续知识学习与持续学习方向，具体任务设定是：给定一个带版本的存储（记录原子事实及其来源，变更时保留旧值并用 supersedes 边标记），以及从该存储渲染出的训练行，训练一个 LoRA 适配器，使模型能够（1）保留先前学到的知识，（2）学会某个事实已经改变，（3）在回答和代码中应用这个改变。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 带版本的存储（原子事实+来源+supersedes 边）；从存储渲染的训练行；变更来自 git 历史、库发布、科学数值修订、Wikidata 编辑 |
| 输出 | 训练后的 LoRA 适配器（或提问时读取存储的检索结果） |
| 成功标准 | 保留：持久事实的留存率；学会：以旧名提问时回答新值的更新正确率；应用：代码桩处写出新调用、可执行任务通过隐藏测试 |
| 评分方式 | 确定性字符串/符号匹配器，或运行代码；无语言模型评判 |

论文还比较了第三条路线：不在权重里训练，而是在提问时直接读取存储。成功标准因此扩展为：读取存储的答案是否匹配或超过训练后的权重，以及在多贡献者场景下共享存储能否把修复传递到需要双方变更的联合任务上。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在几个地方。首先，回放能减少遗忘是长期已知的（Robins, 1995），但“从事实存储渲染出的行能否替代保留的训练样本”此前没有受控对比。其次，对于“事实已变”，一个自然的默认做法是只回放当前事实、把旧值从回放中删掉；论文的起点实验显示，这样做虽然消除了过期答案，但以新值回答变更事实的比例只从 45.7% 升到 58.0%，而不回放反而有 61.7%。第三，模型能说出替换 API 却未必能在程序里用上它——论文观察到训练后的模型在 59 到 88% 的代码探针上把新调用排第一，却只在 15 到 30% 的桩处写出它。

**前作/既有路线及其局限**

- 回放/排练（Robins, 1995; Rolnick et al., 2019; van de Ven et al., 2020; Ibrahim et al., 2024）：能减少遗忘，但未回答“存储渲染行能否替代原始训练行”以及“回放该包含什么才能教会变更”。
- 只陈述新值的更新（Meng et al., 2023 的反事实编辑；Zhang et al., 2026 的 LoRA 微调 150 对/事实）：在匹配行数与步数、六行的设定下，论文的新值对照没有带来增益；论文明确说这个零结果不适用于一般情形。
- CURE（Tran et al., 2026）与掩码微调（Pan et al., 2025a）：分别针对代码模型抑制废弃 API 和抵抗反转诅咒，但论文未将它们作为基线运行。
- CodeUpdateArena（Liu et al., 2024）：报告 API 更新难以到达程序合成，论文尚未在其上运行。
- 知识编辑器（ROME、MEMIT 等八种）：论文测试了它们，在可执行任务上全部 0/180 通过，只记录了“仅修正路线未能推动可执行使用”。
- Behrouz et al. (2026) 的 Sleep 范式：从模型自身权重生成数据做巩固，没有外部记录决定学什么、哪个值当前有效。

> **缺口一句话**
>
> 现有工作没有系统回答：从版本化存储渲染的训练行必须包含什么，模型才能既保留旧知识、又学会事实已变、还能把变更用起来；以及训练权重与提问时读取存储各自在哪些比较中占优。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“训练行里写什么”这个环节，而不是改模型结构或只改检索。理由来自起点实验：只回放当前事实（删掉旧值）消除了过期答案，却几乎没教会新值（45.7% 到 58.0%）。这说明问题不在“旧值是否出现”，而在“旧名与新值的对应关系是否被明确陈述”。因此论文把每个 supersedes 边渲染成训练行，并系统比较不同渲染形式：只给新值的改写、把旧值和新值并排陈述的配对改写、裸的 old -> new 行、以及故意配错的裸行。

> **改动逻辑**
>
> 模型学的是训练行里写出的配对，且按写出的方向学。所以要让模型在“以旧名提问”时答出新值，训练行必须把旧名和新值放在一起陈述；只删旧值等于没教这个对应。进一步，要让模型在描述性提问、反向提问和代码中使用变更，训练行还要覆盖这些方向和使用形式——但固定行预算下这些方向会竞争。

> **借力点、代价与适用边界**
>
> 借力点是：存储已经保存了旧值、新值和 supersedes 边，渲染训练行几乎零额外成本；裸 old -> new 行比流畅改写更省 token 且效果不差。代价是：固定行预算下方向竞争（组合回放集在旧名问题上落后配对改写 9 15 点，在操作探针上领先 12.5 19.4 点）；六行配对改写在 Qwen 五种子下未通过保留边际；错误配对会被照单全收。适用边界：主要证据来自重命名 API（探针以旧符号提问）；值翻转在两种数据集上都处于天花板，未测试；31 晚 Wikidata 流中只回放当前行就足够，因为问题以实体名提问而非旧符号。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法的核心是一个两阶段巩固循环。阶段 1：在事实最初的样子上训练 LoRA 适配器（包括后来会改变的值）。阶段 2：在新事实加上从存储抽取的回放集上继续训练。所有条件在阶段 2 都把每个变更事实的新形式放在新事实中；条件之间只差回放额外加了什么。当前视图回放（current-only）只加未变更事实的阶段 1 行，即存储的当前视图，只省略每个变更事实的旧值。其他条件为每个变更事实加：只给新值的改写、把旧值和新值并排陈述的配对改写（“In {repo}, the API for this operation was old; it is now new”）、裸 old -> new 行、或把旧符号与另一个变更事实的新符号配对的裸行。行数匹配的条件也匹配优化步数，每个种子的每个条件从同一个阶段 1 适配器出发。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 阶段 1 | 事实最初的样子（含后来会变的值） | 阶段 1 LoRA 适配器 |
| 阶段 2 | 新事实 + 从存储抽取的回放集（条件间只差回放内容） | 巩固后的 LoRA 适配器 |
| 提问时读取 | 问题 + 从存储检索的当前视图（或历史视图） | 答案（不训练） |

**操作步骤**

1. **写入带版本的存储**：事实以原子对象写入存储并带来源；同一键下记录变更时保留旧值，用 supersedes 边标记旧值已被取代。
2. **阶段 1 训练**：在事实最初的样子上训练 LoRA 适配器，包括后来会改变的值，使所有条件从同一状态出发。
3. **渲染回放行**：从存储当前视图渲染训练行：未变更事实用阶段 1 行；变更事实按条件加配对改写、裸 old -> new 行、只给新值的改写或故意配错的行。
4. **阶段 2 巩固**：在新事实加回放集上继续训练；行数匹配的条件同时匹配优化步数。
5. **评分**：用确定性匹配器评更新正确率、过期答案率、保留率；用运行代码评可执行通过率；对比提问时读取存储的检索答案。

**公式**

```text
更新正确率 = 以旧名提问时回答新值的变更事实数 / 变更事实总数；保留 = 阶段 1 答对且阶段 2 仍答对的持久事实比例；条件对比 = 配对改写 − 当前视图回放（pp，95% 配对自助法区间）
```

**白话：**白话解释：更新正确率衡量“学会变更”，保留衡量“不忘旧知识”，条件对比是同一批项目上两种回放内容的差值，区间按项目聚类、同一种子的多个种子绑在一起重采样。保留的非劣性标准是单侧 97.5% 下界超过预先注册的 −5 个百分点边际。

> **贯穿例子：一个重命名走完流程**
>
> 2024-01-05 的 langchain 提交弃用了 agent 类 OpenAIMultiFunctionsAgent，并指定 create_openai_tools_agent 为替代。未训练的 Llama-3.1-8B 基座回答 OpenAIModelAgent。用当前视图回放巩固后，它在三个种子中的两个回答 create_openai_functions_agent（同一提交中弃用的兄弟类的替代）。加入六行把旧类与新类并排陈述的训练行后，三个种子全部答对，无论流畅改写还是裸 old -> new 行。模型也照字面学：六行把旧类与另一个事实的新符号 ainvoke 配对，三个种子都教成了 ainvoke。换一种问法（描述操作、不点旧类名），裸行学习者在三个种子中的两个答对；问“create_openai_tools_agent 替代了哪个旧 API”，裸行和配对改写都没有在任何种子答出旧名。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：基座为 Llama-3.1-8B-Instruct 与 Qwen2.5-7B-Instruct，4 比特量化加 LoRA，三个种子（部分五种子）；第一数据集 150 项含 27 个变更事实，第二数据集 247 项含 56 个变更事实（46 个重命名），来自 polars、scikit-learn、pandas、langchain、pydantic 的 20 个提交，预注册在挖掘前锁定。遗忘阶梯覆盖 7B 到 72B 的五个基座以及 Qwen3.5-397B-A17B。所有更新实验、遗忘阶梯每一级和 32B 对照都做了带哈希协议的预注册。

*主结果汇总（数字均来自材料）*

| 结果 | 条件 | 数字 |
| --- | --- | --- |
| 防遗忘（回放 vs 无回放） | 7B 到 72B 稠密基座 | 无回放遗忘 50 85%，有回放 4 18% |
| 防遗忘（397B 混合专家） | Qwen3.5-397B-A17B | 无回放 94.2%，有回放 11.2% |
| 学会变更（Llama，第二数据集） | 当前视图回放 vs 六行配对改写 | 39.9% 到 81.5%，+41.7 [+32.7, +50.6] |
| 学会变更（Llama，第二数据集） | 六行裸 old -> new | 86.9% |
| 学会变更（Qwen，第二数据集） | 六行裸 old -> new | 95.5% |
| 学会变更（Qwen，第一数据集） | 六行配对改写 | +38.3 [+23.5, +54.3]；五种子按家族重采样 [-1.1, +58.1] |
| 新值对照（Llama，第二数据集） | 六行只给新值 vs 当前视图 | −7.1 [−14.3, −0.0] |
| 故意配错（Llama，第二数据集） | 六行错误配对 vs 当前视图 | −16.1 [−23.8, −8.9]，降到 23.8% |
| 回放来源（Qwen2.5-7B，F700） | 存储当前事实经未见模板渲染 vs 保留训练行 | 5.0% vs 3.1%，差 +2.1 [+0.5, +3.6]，在 5 点边际内 |
| 过期答案（Qwen2.5-7B） | 保留含被取代行的原始行 vs 当前视图 | 26% vs 4%，+20.0 [+9.2, +31.7] |
| 31 晚 Wikidata 流（Qwen2.5-7B） | 每晚适配器 vs 未训练基座 vs 检索 | 97.3% vs 3.6% vs 99.5% |
| 两贡献者联合任务 | 共享存储检索 vs 权重巩固 | Qwen 0% 到 24.6%，Llama 0% 到 22.1%；权重 +4.2 [+0.0, +10.1] 与 +2.9 [+0.0, +6.0] 未过校正阈值 |
| 可执行使用（合成任务） | 程序化代码行 | 通过率 7 17%；仅程序化行提升，通用代码行无检测到效果 |
| 真实截止后库变更修复 | 程序化行 vs 配对 | Llama 22.2% vs 6.5%；Qwen 31.2% vs 2.2% |

数字解读：三件事的难度依次递增。防遗忘最容易——只要回放覆盖了模型知道的事实，遗忘就从 50 94% 降到 4 18%，且 397B 混合专家模型上同样成立（94.2% 到 11.2%）。学会变更需要明说：六行配对改写把 Llama 从 39.9% 提到 81.5%，六行裸 old -> new 行达到 86.9%（Qwen 95.5%），而只给新值的改写没有增益（−7.1），故意配错的行反而把正确率压到 23.8%——模型照单全收写出的配对。用上变更最难：训练后的模型在 59 88% 的代码探针上把新调用排第一，却只在 15 30% 的桩处写出它；只有程序化代码行提升了可执行通过率，但绝对通过率仍只有 7 17%。提问时读取存储的路线在 Wikidata 流（99.5% vs 97.3%）和两贡献者联合任务上匹配或超过训练权重，但在其他贡献者的单一事实上巩固适配器更高（95.1% vs 86.9%），在 supersession 探针上训练适配器对只服务当前行的搜索也更高（17 vs 8 of 35）。

> **读数字前先看条件**
>
> 第一，遗忘阶梯上的回放是逐字重复阶段 1 训练行，不是存储渲染行；存储渲染行与保留训练行的对比只在 Qwen2.5-7B 一个合成仪器上做过（5.0% vs 3.1%）。第二，基座家族、规模、适配器位置和知识负载沿阶梯一起变化，论文明确不对效果如何随规模缩放做任何声明。第三，增益主要在重命名上（探针以旧符号提问）；值翻转在两种数据集上都处于天花板，未测试。第四，真实截止后变更、修订科学数值和两贡献者实验中，每个在训练臂上达标的主要指标都至少在一个家族上未通过守卫（如 HumanEval）。第五，后期实验多为三个种子、20 56 个事实，数百个区间除注明外未做多重性校正，排除零的区间是描述性的。

> **证据：**[证据 S1] [证据 S2] [证据 S3] [证据 S4] S1 支持“回放把遗忘从 50 94% 降到 4 18%”；S2 支持“六行配对改写把 Llama 从 39.9% 提到 81.5%”；S3 支持“存储渲染行在 5 点边际内且不复活旧值（4% vs 26%）”；S4 支持“程序化行修复率 22.2%/31.2% 对 6.5%/2.2%”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **回放来源对比（CUR/REND/RAW/RAWM/NR）** ｜ 状态：已报告
  - 设置：Qwen2.5-7B，4 比特 LoRA，三个种子，6,600 迭代，训练 token 匹配 389K 401K，F700 条件遗忘
  - 结果：CUR 3.1%，REND 5.0%，RAW 7.4%，RAWM 18.6%，NR 73.8%；REND−CUR +2.1 [+0.5, +3.6] 在 5 点边际内；RAW 过期答案 26% vs 4%
  - 判断：存储渲染行可替代保留训练行（边际内），且不复活旧值；保留被取代行会带回旧值
- **新值对照（只给新值的改写）** ｜ 状态：已报告
  - 设置：Llama-3.1-8B，第二数据集，六行只给新值 vs 当前视图回放，行数与步数匹配
  - 结果：−7.1 [−14.3, −0.0]；配对改写相对该对照 +48.8 [+39.9, +57.7]
  - 判断：只陈述新值不教变更；增益来自旧值与新值的配对
- **故意错误配对** ｜ 状态：已报告
  - 设置：Llama-3.1-8B，第二数据集，六行把每个旧符号与另一个变更事实的新符号配对
  - 结果：−16.1 [−23.8, −8.9]，降到 23.8%，低于当前视图回放和无回放；168 个答案中 64 个给出被教的错误符号，0 个给出旧符号
  - 判断：模型照字面学写出的配对，错误配对有害
- **裸行 vs 流畅改写** ｜ 状态：已报告
  - 设置：Llama-3.1-8B 与 Qwen2.5-7B，第二数据集，六行裸 old -> new vs 六行配对改写，行数与步数匹配
  - 结果：Llama 86.9% vs 81.5%（五种子 84.3% vs 83.9%）；Qwen 95.5%，五种子裸行领先 +4.2 [+0.4, +8.5]；改写 token 更多
  - 判断：修正不需要流畅文本；该对比对一般形式无结论
- **方向与行预算竞争（组合回放集）** ｜ 状态：已报告
  - 设置：每六行含两行 old->new、两行 new->old、两行描述优先；与配对改写同行数对比
  - 结果：旧名问题落后 9 15 点，操作探针领先 12.5 19.4 点，全部十二个种子对比一致；无配方达到预注册的完全采纳规则
  - 判断：固定行预算下方向竞争，是论文认为对实践最重要的结果
- **程序化代码行 vs 通用代码行（2×2）** ｜ 状态：已报告
  - 设置：60 个可执行合成任务，20 个事实，所有臂收到相同修正、名称和签名；一个因子加程序化行，另一个加无目标事实的通用代码行
  - 结果：程序化行主效应 +7.5 [+3.3, +12.5]（Llama）与 +13.6 [+8.3, +19.4]（Qwen）；通用代码行 +0.8 [−0.6, +2.5] 与 +1.9 [−0.8, +4.7]；程序化臂绝对通过率 7 17%
  - 判断：只有程序化行提升可执行使用，通用代码行无检测到效果
- **发散惩罚（第一阶段微调）** ｜ 状态：已报告
  - 设置：Llama-3.1-8B，对冻结基座在无关标准库代码上的预测加惩罚
  - 结果：旧版本代码通过率 +48.5 [+39.2, +57.3]；Qwen +8.2 [+1.8, +14.6]，但精确检验未过 Holm 阈值，事后加入的短答案对照解释了 8.2 点中的 5.3 点
  - 判断：惩罚在 Llama 上保住旧版本代码；Qwen 的增益大部分被对照解释
- **值翻转** ｜ 状态：未报告
  - 设置：两个数据集中的默认值翻转
  - 结果：在当前视图回放下处于天花板
  - 判断：翻转未测试，报告的增益是重命名上的增益
- **CodeUpdateArena 与 CURE/掩码微调基线** ｜ 状态：未报告
  - 设置：第二个预注册仪器与两个最接近的前作
  - 结果：未运行
  - 判断：论文自述尚未运行
- **适配器秩（32/64/128）** ｜ 状态：已报告
  - 设置：工作存储 2026-11-14 快照 28,298 事实，Qwen2.5-7B，学习率 1e-4，LoRA 缩放 2.0
  - 结果：秩 64 保留 73.0%（三个种子）vs 秩 32 的 61.3%（单种子），预注册判定为混合、不可采纳；秩 64 通用技能探针 84.2% vs 92.5%，均未达 95% 门槛；秩 128 单种子保留 61.3%、通用技能 75.0%
  - 判断：秩与步长未分离，更大适配器能否提升容量上限仍开放
- **规模缩放声明** ｜ 状态：不适用
  - 设置：遗忘阶梯上基座家族、规模、适配器位置和知识负载一起变化
  - 结果：论文明确不做缩放声明
  - 判断：该分析不存在

分析：消融结果勾勒出一条清晰的分层。防遗忘层面，回放来源的对比显示存储渲染行在 5 点边际内可替代保留训练行，且当前视图回放不复活旧值（4% vs 26%），而保留被取代行会带回旧值；但 REND 相对 CUR 的小幅落后（+2.1）可能反映措辞而非来源，因为渲染模板被设计为与测试问题不共享内容词，而保留行每字段共享 3 7 个词。学会变更层面，新值对照和错误配对共同证明增益来自旧值与新值的明确配对，且模型照字面学；裸行与改写效果相当，说明形式不是关键。使用层面，只有程序化行提升可执行通过率，通用代码行无效；发散惩罚在 Llama 上保住旧版本代码，但 Qwen 的增益大部分被事后对照解释。方向竞争是实践上最关键的发现：固定行预算下，覆盖旧名、描述和反向提问的行互相挤占。

**论文自述局限（来自 §9 表 5 与附录 A.14）**

- 更新结果每个家族只用一个 8B 级基座、4 比特、LoRA 秩 16，且除单个 31 晚流外是两阶段序列而非长更新流。
- 值翻转处于或接近天花板，未测试。
- 探针、描述短语和代码任务由同一模型家族的实例编写和评分，没有人类编写或评分。
- 后期实验多为每家族三个种子、20 56 个事实，数百个区间除注明外未做多重性校正，排除零的区间是描述性的。
- 真实截止后变更、修订科学数值和两贡献者实验中，每个在训练臂上达标的主要指标都至少在一个家族上未通过守卫。
- 第二个预注册仪器 CodeUpdateArena 未运行；CURE 和掩码微调未作为基线运行。
- 存储对比没有自己的守卫，且结果主要依赖少数库。
- 更大适配器能否提升容量上限仍开放（秩 64 混合、不可采纳；秩 128 单种子）。
- 配置历史结果基于一个 68 探针基准和合成存储；历史感知与稠密准入结果暂定，未在真实用户存储上测试。
- 重要性、遗忘和贡献者测试各用一个 7B 或 8B 基座和三个种子；重要性测试的相关性由一个模型评判且无一致性检查。
- 不对保留效果如何随规模缩放做任何声明。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 保留先前知识是持续学习中最可处理的要求：回放覆盖旧事实时，遗忘从 50 94% 降到 4 18%，在 7B 到 397B 混合专家基座上均成立。
- 学会事实已变需要明说的修正：六行配对改写或六行裸 old -> new 行把以旧名提问的更新正确率从 39.9% 提到 81.5% 86.9%（Llama）和 95.5%（Qwen）；只给新值不教变更；模型照字面学写出的配对，包括错误配对。
- 应用变更比知道变更难得多：训练后的模型在 59 88% 的代码探针上把新调用排第一，却只在 15 30% 的桩处写出；只有程序化代码行提升可执行通过率，绝对通过率仍为 7 17%。
- 提问时读取存储的路线在 Wikidata 流（99.5% vs 97.3%）和两贡献者联合任务上匹配或超过训练权重，但在其他贡献者的单一事实上巩固适配器更高（95.1% vs 86.9%），在 supersession 探针上训练适配器对只服务当前行的搜索也更高（17 vs 8 of 35）。
- 固定行预算下方向竞争：组合回放集在旧名问题上落后配对改写 9 15 点，在操作探针上领先 12.5 19.4 点。
- 一个向权重巩固的版本化存储应把每个 supersedes 边转成按会被提问的每个方向陈述修正的行，并在事实用于代码时转成程序化示例。

**结论成立的条件**

- 增益主要在重命名 API 上，探针以旧符号提问；值翻转未测试。
- 更新实验用 Llama-3.1-8B 与 Qwen2.5-7B，4 比特加 LoRA 秩 16，三个种子（部分五种子），两阶段序列而非长更新流。
- 遗忘阶梯上的回放是逐字重复阶段 1 训练行；存储渲染行与保留训练行的对比只在 Qwen2.5-7B 一个合成仪器上做过。
- 基座家族、规模、适配器位置和知识负载沿阶梯一起变化，论文不做缩放声明。
- 真实截止后变更、修订科学数值和两贡献者实验中，每个达标的主要指标都至少在一个家族上未通过守卫。
- 31 晚 Wikidata 流中只回放当前行就足够，因为问题以实体名提问而非旧符号；该结果是一个基座、一次流抽取、三个种子。
- 探针、描述短语和代码任务由同一模型家族编写和评分，无人类参与。

**仍不确定或未覆盖的部分**

- 值翻转在两种数据集上都处于天花板，未测试。
- CodeUpdateArena 未运行；CURE 和掩码微调未作为基线运行。
- 更大适配器能否提升容量上限仍开放（秩 64 混合、不可采纳；秩 128 单种子）。
- 当存储可读时权重应携带什么仍是开放问题：Wikidata 流上权重学会了更新但未超过检索；Qwen 上修正训练的适配器仍能为完整写入者提供所需信息（作为标识符提示时基座通过 23.4% vs 无提示 0%）。
- 配置历史结果基于一个 68 探针基准和合成存储，历史感知与稠密准入结果暂定。
- 重要性、遗忘和贡献者测试各用一个 7B 或 8B 基座和三个种子；重要性测试的相关性由一个模型评判且无一致性检查。
- 论文明确邀请他人测试裸行配方在值翻转、长更新流和软件之外知识上的表现。

> **带走一句话**
>
> 防遗忘靠回放覆盖，学会变更靠明说旧值与新值的配对，用上变更靠程序化示例——而固定行预算下这些需求互相竞争，所以存储该决定训练什么，权重只携带常用的部分。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §3.2 第 2 段 — “Without replay the dense bases forgot 50 to 85% and with replay 4 to 18%; the 397B base forgot 94.2% without replay, a ceiling-bounded estimate, and 11.2% with it.” 支持：回放把遗忘从 50 94% 降到 4 18%，在 7B 到 397B 基座上均成立
- **[S2]** §3.1 第 1 段 — “Llama-3.1-8B answered 95.1% of changed facts with the current value on the first dataset (77 of 81 answers over three seeds) and 81.5% on the second, against 58.0% and 39.9% under current-only replay” 支持：六行配对改写把 Llama 在第二数据集上从 39.9% 提到 81.5%
- **[S3]** §3.2 “Which rows to replay” 段 — “Rows rendered from the store’s current facts through templates the model had never seen (REND) forgot 5.0% [4.1, 6.1], against 3.1% [2.4, 4.0] for replaying the kept training rows of the same 700 facts (CUR) and 73.8% [71.8, 75.8] with no replay.” 支持：存储渲染行在 5 点边际内可替代保留训练行
- **[S4]** §4.2 第 4 段 — “Procedural rows beat pairing on repair, 31.2% against 2.2% on Qwen and 22.2% against 6.5% on Llama, both significant after Holm correction” 支持：程序化行在真实截止后库变更修复上显著优于配对
- **[S5]** §3.1 第 2 段 — “Six bare rows that pair each old symbol with another changed fact’s new symbol lowered update-correctness to 23.8%, below current-only replay and below no replay” 支持：模型照字面学写出的配对，错误配对有害
- **[S6]** §4.2 第 1 段 — “Across the trained conditions recognition ranged from 59 to 88% and writing from 15 to 30%, and no replay condition reached the pre-registered threshold of 50%.” 支持：识别新调用远多于写出它，应用比知道难
- **[S7]** §3.1 “Thirty-one nights on a public stream” 段 — “At night 31 the nightly model answered 97.3% (95% item-clustered bootstrap [96.2, 98.2]) of 417 current-fact questions correctly, against 3.6% for the untrained base” 支持：31 晚 Wikidata 流上每晚适配器达到 97.3%
- **[S8]** §3.3 第 1 段 — “Retrieving the top four of the seventeen shared notes from the store at question time raised joint pass from 0% to 24.6% on Qwen and to 22.1% on Llama” 支持：共享存储检索把两贡献者联合任务通过率从 0% 提升到 24.6%/22.1%
- **[S9]** §3.2 表 2 下方 H3 行 — “H3: stale RAW $-$ CUR (cond.) | +20.0 [+9.2, +31.7] | current-only replay cuts stale answers; 20 items” 支持：保留被取代行会带回旧值（26% vs 4%）
- **[S10]** §4.1 第 4 段 — “The composed replay set trailed by 9 to 15 points on that question and led by 12.5 to 19.4 points on the operation probe, on all twelve seed contrasts.” 支持：固定行预算下方向竞争
- **[S11]** §3.1 表 1 第 3 行 — “Six new-value rephrasings vs current-only | $-7.1$ [-14.3, -0.0] | renames $-2.6$ [-9.0, +3.9]” 支持：只给新值的改写不教变更
- **[S12]** §3.2 第 1 段 — “Base family, size, adapter placement and knowledge load change together along the ladder, so we make no claim about how the effect scales.” 支持：论文不对效果如何随规模缩放做声明
- **[S13]** §9 表 5 第 1 行 — “The update results use one 8B-class base per family at 4 bits with LoRA rank 16, and two-phase sequences rather than long streams of updates, apart from the single 31-night stream.” 支持：更新实验的基座与序列范围局限
- **[S14]** §4.2 第 1 段 — “The first fine-tune on short question-and-answer text removes much of the base’s ability to act on a supplied name at the code position, and correction training neither causes that loss nor repairs it.” 支持：写出新调用的能力损失在修正训练之前就出现
- **[S15]** §3.1 第 3 段 — “A single bare old -> new row per changed fact raised update-correctness from 39.9% to 57.7%, 0.43 of the pairing gain. Six bare rows reached 86.9% on Llama and 95.5% on Qwen” 支持：裸 old -> new 行有效且比改写省 token

**论文自述局限**

- 更新结果每个家族只用一个 8B 级基座、4 比特、LoRA 秩 16，且除单个 31 晚流外是两阶段序列而非长更新流。
- 值翻转处于或接近天花板，未测试。
- 探针、描述短语和代码任务由同一模型家族的实例编写和评分，没有人类编写或评分。
- 后期实验多为每家族三个种子、20 56 个事实，数百个区间除注明外未做多重性校正，排除零的区间是描述性的。
- 真实截止后变更、修订科学数值和两贡献者实验中，每个在训练臂上达标的主要指标都至少在一个家族上未通过守卫。
- 第二个预注册仪器 CodeUpdateArena 未运行；CURE 和掩码微调未作为基线运行。
- 存储对比没有自己的守卫，且结果主要依赖少数库。
- 更大适配器能否提升容量上限仍开放（秩 64 混合、不可采纳；秩 128 单种子）。
- 配置历史结果基于一个 68 探针基准和合成存储；历史感知与稠密准入结果暂定，未在真实用户存储上测试。
- 重要性、遗忘和贡献者测试各用一个 7B 或 8B 基座和三个种子；重要性测试的相关性由一个模型评判且无一致性检查。
- 不对保留效果如何随规模缩放做任何声明。

**建议后续验证**

- 在筛选到当前视图回放低于天花板的值翻转数据集上测试裸行配方。
- 在更大基座和长更新流上测试裸行与程序化配方。
- 运行 CodeUpdateArena 并把 CURE 与掩码微调作为基线。
- 用人类编写的探针和人类有效性评分复核各仪器。
- 在新鲜项目上以单一声明的校正做主要对比的确认性重跑。
- 在 HumanEval 守卫满足的条件下重跑真实截止后变更实验（例如在修正期间保持发散惩罚）。
- 增加事实集聚类，使存储效应不依赖单一库。
- 在匹配步长下测试秩 128 并增加秩 32 与 128 的种子数。
- 在真实用户存储上测试配置历史对比，以读者准确率评分。
- 用第二个基座和人类或第二评判的一致性检查复核重要性测试的相关性标注。
- 做同家族规模扫描并固定适配器位置，以检验保留效果如何随规模缩放。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51103/fig-01.png)

*图 1：Figure 1: Learning a correction on two disjoint datasets (Llama-3.1-8B, three seeds per dataset, pre-registered). Bars give the share of changed facts answered with the current value under current-only replay, with six more rephrasings of the current value (the new-value control), and with six paired rephrasings that state the old value beside the new. In the chart’s labels an instrument is a dataset and a render is a rephrasing. Against current-only replay the paired rows gained +37.0pp [+19.8, +54.3] on the first dataset and +41.7pp [+32.7, +50.6] on the second (Table 1 ). The gain is on renames, whose probes name the old symbol (Section 4.1 ); value flips were at or near ceiling and remain untested. Under the paired rows, stale answers stayed at 1 of 168 on the second dataset (Wilson upper 3.3%) and 1 of 81 on the first. ｜ 出处：https://arxiv.org/html/2612.51103v1/fig-shared-pairing-two-instruments-2026-09-08.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51103/fig-02.png)

*图 2：Figure 2: Replay and forgetting. Left: on Qwen2.5-7B (three seeds), conditional forgetting of first-domain facts was 85.2% under sequential fine-tuning and 9.8% with replay from the store; two controls without replay, matched on new-domain training and on optimizer steps, forgot 86.3% and 87.5% (“acq” is second-domain acquisition). Error bars are 95% intervals, and acquisition was 0.80, 0.84, 0.85 and 0.82 with overlapping intervals. The controls rule out extra training and extra steps. The replay set is the phase-1 training rows, replayed verbatim, so these runs do not compare replay of rows written from the store in other words with replay of the raw training examples (Appendix B ); Table 2 makes that comparison on one instrument. Right: the reduction against sequential training for Llama-3.1-8B (+47.0 points, the earlier work’s estimator; 46.9 as conditional forgetting), Qwen2.5-7B (+75.5) and a second pair of domains on Llama-3.1-8B (+51.8), with 95% intervals, and, on Llama-3.1-8B, the gain in retained facts mined from a real project’s git history (93.5% against 40.6%, +52.9 points, scored by token overlap; three seeds, all positive, descriptive, no interval). “Matched acquisition” in the panel title means matched or better on every seed by overlapping Wilson intervals; on the second pair of domains acquisition was at parity in point estimate without certified non-inferiority, and the Llama-3.1-8B non-inferiority margin was chosen after the data. Figure 3 and Appendix C give the full ladder, and Appendix B the git-history result. ｜ 出处：https://arxiv.org/html/2612.51103v1/fig-shared-retention-2026-08-24.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51103/fig-03.png)

*图 3：Figure 3: The forgetting ladder, three seeds per setting, pooled. Left: conditional forgetting of the first domain after the second, under sequential fine-tuning (grey) and replay from the store (orange; the phase-1 training rows, replayed verbatim). Right: acquisition of the second domain on the same runs. The 397B-total, 17B-active group sits right of the divider because its run differs in adapted surface, training environment and evaluation prompt; it is a seventh data point, not a trend. Bars recomputed from per-item rows. ｜ 出处：https://arxiv.org/html/2612.51103v1/fig_forgetting_ladder.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51103/fig-04.png)

*图 4：Figure 4: One correction, four tests. Each changed fact is probed by its old name (“what replaced old ?”), by a description of the operation that names neither symbol, in reverse (“which older API did new replace?”, renames only) and by a code stub that ends where the call must be written. Cells give the share answered with the correct value, three seeds pooled (48 Llama and 43 Qwen items for the first two columns, the rename items for the reverse column, 22 and 21 code items). Rows are current-only replay (718 iterations), four conditions at six rows per changed fact (802 iterations) and a composition of old-to-new, new-to-old and description-first rows at twelve rows per fact (886 iterations). The first column uses a validated subset (compare Table 11 ), and the five-seed reverse rates of Appendix J differ slightly. Audited values. ｜ 出处：https://arxiv.org/html/2612.51103v1/fig_four_tests.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
