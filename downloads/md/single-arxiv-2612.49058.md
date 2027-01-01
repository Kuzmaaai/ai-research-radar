# Executable Financial Reasoning in the FinReason Cup: Program Induction and Rule-Based Audit Verification

> 单篇精读 · SINGLE

**核心主张：**模板生成基准可被程序归纳完全恢复，但需用题面配方检查揭穿巧合拟合。

- 作者：Aditi Patodiya
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.SE
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.SE
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49058v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

很多推理基准由参数化模板生成：程序抽数、写题、算出标准答案和中间步骤。FinReason Cup 的 Task 1 正是如此，题目用文字说明它期望的计算，评分要求最终答案在指定舍入后精确匹配，每个中间“trace slot”在精确有理数下匹配。论文面对的现实问题是：当基准公开模板分类和已解实例时，一个不调用语言模型的流水线能否完全恢复这些模板的计算，以及这种恢复在什么条件下会出错。

这篇论文值得读的地方在于它同时做了两件事：一是给出一个在预测时不调用语言模型的可执行推理流水线，在 Task 1 的公开练习集和隐藏金标的排行榜集上拿到满分；二是用“题面所述配方”检查，量化了“与已解实例完全一致”并不等于公式正确——在 290 个模板中有 38 个被搜索选中的公式只是拟合了已解实例中的巧合关系，却在评估抽样上违背题面配方。

论文还把同一思路用于 Task 3 的审计验证：给定 SEC XBRL 申报片段，报告实例文档给出的目标概念值以及申报自身计算关系隐含的值，用确定性规则引擎执行公开的 XBRL US 数据质量规则。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

论文属于 LLM 基础与基准评估方向，具体落在“模板生成推理基准的可恢复性与评估设计”这条线上。它不训练模型，而是构造一个可执行推理系统，并把它当作恢复基线来测量基准本身。

*Task 1 任务设定*

| 要素 | 内容 |
| --- | --- |
| 输入 | 一道由模板生成的金融文字题，题面用文字说明期望的计算；训练/练习集附带标准答案和每个 trace slot 的金标值 |
| 输出 | 最终答案（按指定舍入的十进制或枚举）以及最多三个 trace slot 的值（精确有理数，非终止值写成不可约分数） |
| 成功标准 | 最终答案在 half-up 舍入后等于金标；每个 slot 在精确有理数下相等；按模板→难度格→主题→领域→分层聚合 |
| 数据规模 | 290 个模板，12 个领域，58 个主题；2,900 个训练案例（每模板十个），290 个公开练习案例（每模板一个），580 个排行榜案例，928 个测试案例（评分器冻结为 580 个 seen 层和 348 个 hidden 层） |

Task 3 的设定是“目标数值事实验证”：输入是 SEC XBRL 申报摘录（含实例文档和 linkbase），输出是实例文档给出的目标概念值以及申报自身计算关系隐含的值，两个数都必须与金标精确匹配，由官方语言模型裁判和确定性裁判按同一评分细则判定。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，模板生成基准公开已解实例后，模板结构可被闭式恢复，但“与已解实例完全一致”的验证门无法区分两个都通过门的程序：一个用了题面所述的计算，另一个只是拟合了已解实例中恰好成立的关系。第二，常规的留出对照（从同一已解池中扣掉一个实例重建）检测不出这种巧合，因为被扣掉的实例来自同一个相关抽样器。第三，退化基线文献（假设-only、不看题、只看选项）发现的是统计线索，而这里程序生成了题目，规律是精确的，退化基线可以是闭式恢复出的程序本身。

**前作/既有路线及其局限**

- 程序搜索拟合已解示例（ARC 2020 第一名、Nemotron 挑战赛参赛者）：用留出项检查拟合程序，但留出项与已解示例共享抽样器，论文的留出重建漏掉了 86 个巧合拟合组件中的 76 个。
- 语义解析中的虚假逻辑形式过滤：用众包答案的生成表过滤，依赖额外标注；本基准的 trace slot 金标不提供这种对齐，46 个错误 slot 程序仍复现了全部十一个金标值。
- 欠定性与区分输入：程序合成中区分输入可分开拟合同一组示例的两个程序；论文用未标注评估题作为区分输入，并以题面配方为参照。
- 新鲜实例与污染文献（DyVal、NPHardEval、功能基准、GSM-Symbolic）：主张用新生成实例评估，但论文指出即使实例文本全新，只要公开已解实例，seen 模板仍可闭式恢复；且已解实例若持有评估抽样会打破的关系，会放过与题面矛盾的公式。

> **缺口一句话**
>
> 模板生成基准公开已解实例后，精确复现已解实例不足以证明公式正确；缺少的是对“已解实例中恰好成立、评估抽样会打破的关系”的检测，以及把恢复程序作为基线公开的实践。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“验证环节”而不是改“搜索环节”。搜索本身已经能复现 283/290 个模板的最终答案和 513/518 个 slot 定义，继续加强搜索只会让更多巧合拟合通过同一个门。真正的问题是验证门的证据不足：十一个已解实例给出十一个约束，如果抽样器在全部十一个实例上把两个参数固定成某种关系，就没有约束能分开“读这个参数”和“读那个参数”的程序，搜索按自己的排序返回较小的那个，两个都通过门。

> **改动逻辑**
>
> 把验证从“只对已解实例复现”扩展为“在未标注评估抽样上与题面所述配方一致”。题面用文字说明了期望的计算，因此可以为每个模板写一个参照程序（stated recipe），在搜索从未拟合过的评估抽样上比较。未标注评估题充当区分输入，题面配方充当独立参照。

> **借力点、代价与适用边界**
>
> 借力点：基准题面明确写出计算，且评估抽样未标注但可读；参数列可扫描出精确关系作为筛查。代价：需要为 806 个带数值量的组件写参照形式（289/290 个模板），并人工裁定每个标记；参照形式本身可能读错（论文报告了一个自己的读错案例）。适用边界：只适用于题面陈述计算的模板生成基准；hidden 层没有已解实例，恢复不适用，论文改用 AI 辅助转录加作者审阅的每模板程序。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

流水线分三部分：识别模板、运行归纳出的程序、按评分器契约序列化。预测路径不调用语言模型，题目文本之后的一切都是 Python 标准库中的精确有理数运算，构建过程没有随机性。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 模板识别 | 题目正文（数字被掩码） | 模板身份（精确形状键、宽松键或模糊匹配） |
| 程序归纳（构建时） | 每模板十一个已解实例（十个训练+一个练习） | 每个最终答案和 trace slot 的精确算术程序 |
| 验证门 | 归纳出的组件与全部十一个金标实例 | 只发布复现全部金标的组件 |
| 配方检查 | 已发布组件、未标注评估抽样、题面所述配方的参照程序 | 标记并替换与配方矛盾的组件 |
| 预测 | 题目正文 | 最终答案与 trace slot 的合法序列化值 |

**操作步骤**

1. **数字掩码形状识别**：把题目正文中的每个数字替换为占位符并折叠空白，得到形状键；用 3,190 个带金标案例建索引，得到 321 个精确键且无一键映射到两个模板。查找依次尝试精确形状、宽松键（大小写折叠、去复数、去标点）、相似度高于 0.93 的模糊匹配。数字分词器把有理数当作单个 token，避免把 $-3/17$ 拆成两个数。
2. **从十一个实例归纳程序**：按顺序提取题目中的数字作为参数 $p_{0}..p_{k}$，把字面 true/false 追加为 1/0；在 $+$、$-$、$\times$、$\div$、min/max、$1\pm x$ 增长偏移、零截断、整数或参数幂上自底向上枚举表达式，以表达式在全部十一个实例上的值向量为键去重；池中缺少目标时再反转一层算子，半舍入目标用二分搜索操作数并精确验证；按顺序解 trace slot，把已解 slot 作为后续 slot 和最终答案的叶子；保留复现全部金标值的最小表达式。枚举答案归纳为决策列表。搜索分三阶段升级：阶段 1 验证 237/290 个最终答案，阶段 2 加一层乘法达到 260，阶段 3 加目标变换、三/四项和积剥离、几何和、派生指数和分段条件达到 283。
3. **十一个实例验证门**：每个组件对全部十一个金标实例重放：slot 只有在精确有理数下复现全部十一个金标 slot 值才在预测时输出，最终答案只有在评分器自身规范化下复现全部十一个金标答案才输出。门是逐组件的，所以最终答案未能导出的模板仍贡献已验证的 slot。
4. **序列化与答案策略**：按提交契约序列化：终止值写成有限小数，非终止值写成不可约分数；约分后分母只含质因子 2 和 5 即为终止值。把终止值写成分数是验证错误，会拒绝整个提交。评分器代码中空值与错误值得分相同，因此弃权没有准确率价值，每个案例都给出最终答案。
5. **题面配方检查与替换**：为 806 个带数值量的已发布组件写参照形式（289/290 个模板），每个参照形式也通过同一个十一个实例门；在全部 1,160 个未标注 seen 层抽样上比较已发布组件与参照。两者都通过门时参照胜出，因为门无法给两个都通过的程序排序；36 个模板中的 72 个组件被替换，另两个模板采用生成器形式。替换后没有带参照形式的已发布组件在任何抽样上与参照不一致。
6. **hidden 层程序**：形状匹配器留下 348 个测试案例未匹配，对应 116 个 hidden 模板。作者指导 AI 助手把每个题面所述计算转录为小型确定性程序，作者审阅每个程序；每个程序还经过两个独立模型阅读、一个裁定步骤和一次盲审。预测路径本身不调用模型。

**公式**

```text
trace_1 = (1 + p3/100) ** p6; trace_2 = p0 * trace_1; final = trace_2 - p0
```

**白话：**白话解释：这是论文图 2 中 green_bonds.compound_yield.basic 模板的归纳程序。$p_{N}$ 是题目中第 N 个数字；trace_1 计算复利增长因子，trace_2 计算增长后的金额，final 减去本金得到收益。每个 slot 的值会作为后续表达式的叶子。

> **贯穿例子：三比一拆股模板的巧合拟合**
>
> 模板 corporate_finance.eps.eps_pref_div_split_weighted.advanced 的题面说：用期初股数乘以拆股因子。搜索选中的程序是 trace_1 = p1 * (p2 * 4)，trace_2 = p3 + p3，final = (p0 - trace_1) / trace_2；题面配方是 trace_1 = (p1 * p2) * 4，trace_2 = p3 * p4，final = (p0 - trace_1) / trace_2。$p_{3}$ 是期初股数，$p_{4}$ 是拆股因子。全部十一个已解实例的拆股因子都是 2，所以 p3 + p3 与 p3 * p4 在已解实例上一致，两个程序都通过门。排行榜抽样中有一个案例期初股数 600,000、因子 3：搜索程序返回调整后股数 1,200,000、每股收益 5.79，题面配方给出 1,800,000 和 3.86。配方检查在暴露该巧合的抽样上标记了这个模板。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：Task 1 使用杯赛发布的 2,900 个训练案例、290 个公开练习案例、580 个排行榜案例（金标隐藏）和 928 个测试案例（评分器冻结为 580 个 seen 层和 348 个 hidden 层）。所有分数由组织者未修改的评分、验证和打包代码作为子进程产生；论文的测试框架复现了杯赛公布的基线数字到最后一位。Task 3 使用 332 个练习案例、680 个开发案例和 680 个测试案例，由官方语言模型裁判和确定性裁判评分。

*Task 1 主要结果（组织者评分器）*

| 集合 | 条目 | 最终答案分 | 步骤分 | 最终答案数 | slot 数 |
| --- | --- | --- | --- | --- | --- |
| 练习集 290 个带金标案例（样本内） | ours | 1.0000 | 1.0000 | 290/290 | 518/518 |
| 练习集 | B1（五规则基线） | 0.0208 | 0.0116 | 5/290 | 4/518 |
| 练习集 | B0（无答案） | 0.0000 | 0.0000 | 0/290 | 0/518 |
| 排行榜 580 个案例（金标隐藏） | ours | 1.0000 | 1.0000 | 580/580 | 1,036/1,036 |
| 排行榜 | Advanced | 0.9844 | 0.9900 | – | – |
| 排行榜 | Standard | 0.9806 | 0.9877 | – | – |
| 排行榜 | Lite | 0.2340 | 0.5554 | – | – |
| 排行榜 | Financial Rules | 0.0208 | 0.0116 | – | – |

数字解读：练习集满分是样本内天花板，因为练习实例是每个已发布组件复现的十一个实例之一。排行榜 580 个案例金标隐藏，条目拿到 1.0000 最终答案分和 1.0000 步骤分，匹配全部 580 个最终答案和 1,036 个 slot，而最强组织者基线 Advanced 是 0.9844 和 0.9900。官方测试评分给出 hidden 层最终答案 1.0000、合并最终答案 0.9992、合并步骤 0.9954，928 个最终答案中 927 个正确，在 27 支队伍中排名第四，与最高最终答案分并列。Task 3 的 XBRL 规则引擎在官方裁判下测试集得分 96.62%，在 23 支队伍中排名第五；开发集最终版本在确定性裁判下 97.21%（661/680），组织者规则基线为 31.76%。

> **读数字前先看条件**
>
> 练习集满分是样本内结果，不能当作泛化证据。排行榜满分是在金标隐藏但题目未标注的条件下取得的，且未标注的排行榜题目被用于决定阶段 5 替换哪些搜索拟合组件（论文明确说明）。测试集的 seen 层分数依赖“测试案例是同样 290 个结构的新参数抽样”这一覆盖测量支持的前提；hidden 层没有公开金标，唯一真值是组织者的 hidden 分数。Task 3 的留出分数 53.15% 是在 111 个练习案例上测的，其中 45/52 个失误追溯到练习文件把实例文档截断在 32,768 字符；在 47 个实例文档完整的留出案例上得分 93.62%。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持排行榜 580 个案例满分；S2 支持官方测试评分排名第四和 927/928；S3 支持 Task 3 测试集 96.62% 和排名第五。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **留出重建对照（扣掉练习实例重建搜索）** ｜ 状态：已报告
  - 设置：仅用 2,900 个训练案例重建 9 月 5 日搜索的阶段 1–3，形状索引也重建，在 290 个练习案例上评分
  - 结果：最终答案分从 0.9626 降到 0.9493，步骤分从 0.9906 降到 0.9820；留出构建自身有 86 个巧合拟合组件，其中 76 个仍精确复现被扣掉的练习实例，只抓住 10 个
  - 判断：常规留出对照检测不出巧合拟合，因为被扣实例来自同一相关抽样器
- **参数关系扫描** ｜ 状态：已报告
  - 设置：扫描已发布参数列，找评估抽样会打破的精确关系
  - 结果：101/290 个模板存在评估抽样打破的关系；测试抽样打破 676 处，排行榜抽样打破 62 处；扫描标记 29 个巧合拟合模板；把关系代入程序做替换测试达到 27 个
  - 判断：关系扫描是筛查而非裁决：101 个被标记模板中 72 个携带正确程序，每个标记仍需读题面
- **题面配方检查（参照形式比较）** ｜ 状态：已报告
  - 设置：为 806 个带数值量的已发布组件写参照形式，在 1,160 个未标注 seen 层抽样上比较
  - 结果：确认 38 个模板的搜索公式与题面配方矛盾，涉及 82 个组件；其中 9 个从未在参数列中显现（4 个舍入巧合、2 个阈值/范围巧合、2 个词或标志的数值代理、1 个非线性恒等式）；替换后 0/806 个组件与参照不一致
  - 判断：题面配方检查是发现巧合拟合的有效手段，但它是与作者读题的一致性，不是分数
- **搜索阶段消融（阶段 1/2/3/4/5）** ｜ 状态：已报告
  - 设置：按最后放置组件的阶段统计模板、最终答案、组件和测试案例
  - 结果：阶段 1 验证 237/290 个最终答案，阶段 2 达到 260，阶段 3 达到 283，阶段 4 生成器形式达到 290，阶段 5 题面配方替换 36 个模板的 72 个组件
  - 判断：搜索覆盖随阶段递增，但阶段 5 的替换不改变最终答案计数，只修正与题面矛盾的组件
- **Task 3 规则源变更与开放选择消融** ｜ 状态：已报告
  - 设置：在开发集上测试加入 DQC_US_0117 断言 10093，以及 DQC_US_0015 多个合格负值事实的保留策略（保留最后一个、保留最大幅值）
  - 结果：加入断言 10093 增加一个案例且不改变练习预测；保留最后一个丢失两个案例，保留最大幅值丢失三个案例；引擎保留无维度事实，否则保留文档顺序第一个
  - 判断：事实选择策略是 DQC_US_0015 的开放选择，22 个测试答案依赖该策略，多于 15 个失误
- **hidden 层程序消融（AI 转录 vs 其他路线）** ｜ 状态：已报告
  - 设置：论文检查了形状匹配、读生成器、借用最近 seen 模板程序、解析题面写出的公式等路线在 348 个 hidden 案例上的前提
  - 结果：形状匹配一个也匹配不到；公开 FinChain 只有 290 个生成器函数；最近邻程序在 107 个中间/高级模板上无一能给出全部十一个金标最终答案；题面写出公式的案例在 hidden 层只有 3/348，而中间/高级练习案例有 46/174
  - 判断：只有“从题面文字写每模板程序”这一路线在全部 348 个案例上满足前提
- **数字分词器消融（有理数感知 vs 朴素正则）** ｜ 状态：已报告
  - 设置：比较把有理数当作单个 token 与朴素数字正则对形状索引的影响
  - 结果：朴素正则把 $-3/17$ 拆成两个数，使十二个模板的参数计数不稳定，形状索引碎片化为 457 个键，排行榜和测试集 seen 案例精确匹配分别为 572 和 560；有理数感知分词器消除所有不稳定模板，需要 321 个键，两个集合精确匹配提升到 578
  - 判断：有理数感知分词器是形状识别稳定的必要条件
- **Task 1 预测时调用语言模型的消融** ｜ 状态：未报告
  - 设置：论文未报告在预测路径中加入语言模型调用的对照实验
  - 结果：材料未提供
  - 判断：论文的设计目标是不调用模型，未做该消融

分析：消融的核心结论是“验证门的证据来源”比“搜索能力”更关键。留出重建的分数下降很小（最终答案分降 0.013），却漏掉 76/86 个巧合拟合组件，说明同一抽样器下的留出项不是有效的区分输入。参数关系扫描能定位风险区域（101 个模板），但 72 个被标记模板携带正确程序，所以它只能筛查不能裁决。题面配方检查在未标注评估抽样上确认了 38 个模板，其中 9 个从未在参数列中显现，说明仅靠参数列扫描不够。替换后 0/806 个组件与参照不一致，但论文明确这是与作者读题的一致性，不是分数；一个读题错误若与搜索错误在所有未标注抽样上巧合一致，检查也看不见。Task 3 的消融显示规则引擎的失误主要来自案例数据（截断的实例文档、同一查询对应冲突金标），而非规则逻辑选择错误。

**论文自述局限**

- 题面配方检查是与作者读题的一致性，不是分数；一个与搜索错误在所有未标注抽样上巧合一致的读题错误不可见。
- 每个模板只有四个未标注抽样，未被任何抽样打破的巧合保持不可见（但也不会影响分数）。
- 练习集头条分数按构造是样本内的。
- hidden 层测试集不公开金标，程序依赖第 III-D 节的审阅和检查，组织者的 hidden 分数是唯一真值。
- 设计观察是在一个杯赛上测得的。
- Task 3 的留出分数是在与构建集共享申报人的案例上测的，衡量的是规则逻辑在基本熟悉的申报人上的表现；练习文件在 185/332 个案例中把实例文档截断在 32,768 字符。
- Task 3 的 DQC_US_0015 事实选择是开放选择，22 个测试答案依赖该策略；17 组字节相同查询携带冲突金标，任何只读查询的确定性系统最多匹配 308/332 个练习案例。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 一个预测时不调用语言模型的可执行推理流水线，在 Task 1 的 290 个公开练习案例上匹配全部最终答案和 518 个 slot，在 580 个金标隐藏的排行榜案例上匹配全部 580 个最终答案和 1,036 个 slot。
- 官方 Task 1 测试评分给出 hidden 层最终答案 1.0000、合并最终答案 0.9992、合并步骤 0.9954，927/928 个最终答案正确，27 支队伍中排名第四。
- 与已解实例完全一致可以掩盖与题面配方矛盾的公式：38/290 个模板的搜索公式是巧合拟合，涉及 82 个组件；留出重建漏掉 86 个中的 76 个。
- 形状匹配器把 580 个测试案例分配给已恢复模板，348 个未匹配，与评分器冻结的 hidden 层计数一致。
- Task 3 的 XBRL 规则引擎在官方裁判下测试集得分 96.62%，23 支队伍中排名第五。
- 论文建议：公开已解实例的基准应像评估抽样一样自由地抽样已解实例，并发布恢复基线。

**结论成立的条件**

- 基准题面用文字陈述期望的计算，且评估抽样未标注但可读，才能做配方检查。
- 已解实例公开且每模板有足够实例（这里十一个）供程序归纳和验证门使用。
- seen 层测试案例是同样 290 个结构的新参数抽样，这一前提由覆盖测量支持。
- Task 3 的规则引擎结论依赖公开的 XBRL US 数据质量规则源和 DQC_US_0015 元素列表，且案例查询携带完整实例文档。
- hidden 层结论依赖 AI 辅助转录加作者审阅的每模板程序，以及组织者 hidden 分数作为唯一真值。

**仍不确定或未覆盖的部分**

- hidden 层测试集不公开金标，无法逐案例核对程序正确性；组织者 hidden 分数是唯一真值。
- 每个模板只有四个未标注抽样，未被打破的巧合不可见。
- 题面配方检查无法发现与搜索错误在所有未标注抽样上巧合一致的读题错误。
- Task 3 测试集 23 个失误中哪些来自 DQC_US_0015 事实选择、哪些来自回退证据，因测试答案隐藏而未知。
- 论文未报告在预测路径中加入语言模型调用的对照实验，也未报告跨多个基准的迁移测量。
- 设计观察是在一个杯赛上测得的，其他模板生成基准是否同样存在参数关系巧合未验证。

> **带走一句话**
>
> 模板生成基准公开已解实例后，精确复现已解实例只是恢复的下限；要证明公式正确，需要在评估抽样上用题面所述配方做独立检查，并把恢复程序作为基线公开。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §IV-A 表 II 排行榜部分 — “ours | 1.0000 | 1.0000 | 580/580 | 1,036/1,036” 支持：流水线在 580 个金标隐藏的排行榜案例上匹配全部最终答案和 slot
- **[S2]** §IV-A 第 3 段 — “the entry scores 1.0000 on hidden final answers, 0.9992 on combined ones and 0.9954 on combined steps, with 927 of 928 finals correct, a count no entry exceeds, and ranks fourth of 27 teams” 支持：官方 Task 1 测试评分结果与排名
- **[S3]** §VI 第 5 段 — “The final test file, accepted on 3 October, scores 96.62% under the official judge and ranks fifth of 23.” 支持：Task 3 规则引擎测试集得分与排名
- **[S4]** §IV-C 第 1 段 — “Exact agreement with released solved instances can conceal a recovered formula that contradicts the question’s stated recipe, and on 38 of this benchmark’s 290 templates it did.” 支持：38/290 个模板的搜索公式是巧合拟合
- **[S5]** §IV-C 第 5 段 — “The held-out build carries 86 coincidence-fitted components of its own, and 76 of them reproduce the withheld instance exactly, leaving 10 that it catches.” 支持：留出重建漏掉 86 个巧合拟合组件中的 76 个
- **[S6]** §IV-C 第 4 段 — “the final-answer score falls by 0.013 and the step score by 0.009” 支持：留出重建的分数下降很小，常规对照看起来令人放心
- **[S7]** §IV-C 第 6 段 — “Every component the search shipped was compared with its reference on all 1,160 unlabelled seen-stratum draws, and the comparison first flagged 39 templates, 38 of them confirmed on a draw that exposes the coincidence, against 29 for the relation scan alone” 支持：题面配方检查在未标注抽样上确认 38 个模板，优于关系扫描的 29 个
- **[S8]** §IV-C 第 7 段 — “The relation scan is a screen and not a verdict: 72 of the 101 templates it flags carry a correct program, so each flag still needs a reading of the question.” 支持：关系扫描是筛查而非裁决
- **[S9]** §IV-C 第 8 段 — “An earlier test archive, which passed the official checks, carried 53 final answers, for 9.1% of the 580 seen-stratum cases, and 78 trace slots from coincidence-fitted components that disagree with the reference forms, in 36 of the 38 templates.” 支持：巧合拟合组件在早期测试归档中产生了 53 个与参照矛盾的最终答案
- **[S10]** §IV-D 第 1 段 — “every training, practice, and leaderboard case matches a known shape, as do 580 of the 928 test cases, two for each of the 290 templates, and the 348 it cannot match equal the count the scorer freezes as the hidden stratum.” 支持：形状匹配器的分层计数与评分器冻结的 hidden 层计数一致
- **[S11]** §III-A 第 2 段 — “The rational-aware tokeniser removes every unstable template, needs 321 keys and lifts exact matching on both sets to 578, with the remainder caught by the fuzzy tier.” 支持：有理数感知分词器消除不稳定模板并提升精确匹配
- **[S12]** §III-B 第 3 段 — “Stage 1, the cheap pool, validates 237 of 290 finals. Stage 2 adds one multiplicative level over the question’s own quantities (the shape of weighted averages and discounted sums) and reaches 260. Stage 3 adds target transforms (solve $T\cdot D$ for a question quantity $D$ , divide back), three- and four-term sum-of-products peeling, geometric sums, derived exponents such as $(1+r/(100m))^{mn}$ , and piecewise conditionals, and reaches 283.” 支持：搜索三阶段的覆盖递增
- **[S13]** §III-C 第 1 段 — “Every component is replayed against all eleven gold instances: a slot is emitted at prediction time only if it reproduced all eleven gold slot values under exact rational equality, and a final answer only if it reproduced all eleven gold answers under the scorer’s own canonicalisation.” 支持：十一个实例验证门的定义
- **[S14]** §III-D 第 1 段 — “For the 116 hidden templates, the author directed the work throughout: an AI assistant transcribed each question’s stated calculation into a small deterministic program, and the author reviewed every program before submission, revising those her review questioned.” 支持：hidden 层程序由 AI 辅助转录加作者审阅产生
- **[S15]** §IV-C 第 3 段 — “The breaks concentrate on the test draws: 676 there against 62 across the leaderboard draws, 101 templates against 14, so the leaderboard draws largely preserve what breaks on the test draws.” 支持：关系打破集中在测试抽样，排行榜抽样大多保留关系
- **[S16]** §IV-C 第 2 段 — “A scan of the released parameter columns finds an exact relation on 204 of the 290 templates; most of these relations are literal constants the template text itself fixes, such as 100, 12 or 365. On 87 templates the relation ties two or three parameters together instead of pinning one. On 101 templates some unlabelled draw breaks the relation, and those are the ones that matter here.” 支持：参数关系扫描的规模：101 个模板存在评估抽样打破的关系
- **[S17]** §IV-C 第 6 段 — “Nine of the 38 never surface in the parameter columns at all. Four are rounding coincidences, where a price rounds to 0.00 on every labelled draw, or half-up rounding absorbs an extra term, or a branch switches only on a one-cent edge.” 支持：38 个中有 9 个从未在参数列中显现，说明仅靠参数列扫描不够
- **[S18]** §IV-C 第 7 段 — “After the replacement no shipped component with a reference form disagrees with it on any of the 1,160 draws. This is agreement with our reading of the questions rather than a score: a reading error that coincided with the search’s error on every unlabelled draw would be invisible to it.” 支持：替换后 0/806 个组件与参照不一致，但这是与作者读题的一致性而非分数
- **[S19]** §IV-C 第 8 段 — “The official totals imply that gold agrees with the reference forms on at least 52 of those 53 finals.” 支持：官方总分暗示金标至少在 53 个被替换最终答案中的 52 个上与参照一致
- **[S20]** §IV-A 第 2 段 — “Because the upload is the entry’s first on that board, no board score or gold value informed any solver; the unlabelled leaderboard questions did inform which components stage 5 replaces (Section III-C).” 支持：排行榜满分是在金标隐藏但未标注题目被用于阶段 5 替换的条件下取得的
- **[S21]** §VI 第 4 段 — “On those cases the engine scores 53.15% under the deterministic judge (Table VI), against 6.31% for the organizers’ rule baseline rerun with their kit; on the full practice set the same rerun reproduces the 7.53% they publish.” 支持：Task 3 留出分数 53.15% 与基线 6.31%
- **[S22]** §VI 第 4 段 — “Most held-out misses come from the practice files themselves, which cut the instance document at 32,768 characters in 185 of the 332 cases, often removing the target fact: 45 of the 52 held-out misses trace to that cut.” 支持：Task 3 留出失误主要来自练习文件截断实例文档
- **[S23]** §VI 第 4 段 — “on the 47 held-out cases with a complete instance document the engine scores 93.62%.” 支持：实例文档完整的留出案例上得分 93.62%
- **[S24]** §VI 第 5 段 — “Adding assertion 10093 of DQC_US_0117 gained one case and changes no practice prediction. Among several qualifying negative facts, keeping the last lost two cases and keeping the largest magnitude lost three, so the engine keeps the fact without dimensions and, failing that, the first in document order.” 支持：Task 3 规则源变更与事实选择策略消融
- **[S25]** §VI 第 6 段 — “Seventeen groups of byte-identical queries, all with a cut instance document, carry conflicting gold pairs under DQC_US_0015 and DQC_US_0117, so no deterministic system that reads only the query can match more than 308 of the 332 practice cases exactly (92.77%)” 支持：Task 3 练习集存在冲突金标，确定性系统上限为 308/332
- **[S26]** §V-C 第 1 段 — “Parsing a stated formula needs one written out, which 46 of the 174 intermediate and advanced practice cases have after an equals sign, against 3 of the 348 hidden cases.” 支持：hidden 层只有 3/348 个案例写出公式，解析公式路线不适用
- **[S27]** §V-C 第 1 段 — “under leave-one-template-out, none of the 107 intermediate and advanced templates whose nearest same-arity neighbour falls below 0.30 in shape similarity gets all eleven gold finals from that neighbour’s program, and no unmatched shape reaches 0.21 against any labelled one.” 支持：借用最近 seen 模板程序的路线在 hidden 层不成立
- **[S28]** §IV-C 第 3 段 — “In the share-split case, every labelled instance of the earnings-per-share template splits two for one, so a program that doubles the beginning share count reproduces all eleven gold values, while the question text says to multiply beginning shares by the split factor. On the leaderboard draw with 600,000 beginning shares and a factor of 3, the searched program returned 1,200,000 adjusted shares and earnings per share of 5.79, where the stated recipe gives 1,800,000 and 3.86.” 支持：贯穿例子：三比一拆股模板的巧合拟合与暴露抽样
- **[S29]** §IV-C 第 6 段 — “one of the first 39 flags was our own, a reference that capped a supply-chain net present value at five years where a test draw discloses a twelve-year horizon, and its correction turned 39 flags into 38.” 支持：参照形式本身可能读错，论文报告了一个自己的读错案例
- **[S30]** §IV-E 第 1 段 — “run from a clean unzip in a fresh environment, it reproduces the ranked prediction file and archive byte for byte.” 支持：排名归档可从发布代码逐字节复现
- **[S31]** §VIII 第 1 段 — “Four unlabelled draws exist per template, so a coincidence that none of them breaks stays invisible; it also cannot move the score.” 支持：每模板只有四个未标注抽样，未被打破的巧合不可见
- **[S32]** §VIII 第 1 段 — “Our design observations are measured on one cup. Any benchmark that publishes solved instances from a parametric generator admits the same relation scan, at the cost of one pass over its parameter columns.” 支持：设计观察是在一个杯赛上测得的
- **[S33]** §VI 第 6 段 — “Under DQC_US_0015 the fact a case keeps is the open choice: 22 test answers depend on the fact-selection policy, more than the 15 misses, and both alternative policies lost on development.” 支持：Task 3 的 DQC_US_0015 事实选择是开放选择，22 个测试答案依赖该策略
- **[S34]** §VI 第 6 段 — “These are diagnostic groups, not identified errors: with test answers withheld, which of them account for the 23 misses is unknown.” 支持：Task 3 测试集 23 个失误的归因未知
- **[S35]** §IV-B 第 1 段 — “Search misses seven finals, four advanced and three intermediate, none basic, where the induced expressions run deepest, such as discounted cash flows that add a Gordon terminal value.” 支持：搜索漏掉七个最终答案，均为中间或高级模板
- **[S36]** §IV-C 第 6 段 — “We wrote a reference form, the stated recipe as a program, for each of the 806 shipped components whose template carries a numeric quantity, which 289 of the 290 templates do.” 支持：参照形式覆盖 806 个组件、289/290 个模板
- **[S37]** §IV-C 第 7 段 — “Where both programs clear the gate, the reference wins, because the gate cannot rank two programs that both clear it; 72 components in 36 templates were replaced and the other two templates take their generator form.” 支持：36 个模板的 72 个组件被替换，另两个模板采用生成器形式
- **[S38]** §III-D 第 2 段 — “The five recorded workflows (the transcription build, two further audits, a blind re-solve of all 116 and a referee panel on four contested templates) used 108 agents, 125 minutes of wall clock and 9.7 million tokens, 6.0 million of them in the 64-minute build; an earlier pilot is not counted.” 支持：hidden 层程序构建的成本记录
- **[S39]** §III-D 第 1 段 — “The ranked entry answers all 348 cases, every final answer and all 456 trace slots, with one program per hidden template, its output rounded and serialised under the same contract as the induced programs.” 支持：hidden 层 348 个案例全部由每模板一个程序回答
- **[S40]** §IV-A 第 1 段 — “On the 290-case practice split the pipeline matches 290 of 290 final answers and 518 of 518 trace slots (Table II). That perfect score is the in-sample ceiling the gate guarantees, since the practice instance is one of the eleven that every shipped component reproduces.” 支持：练习集满分是样本内天花板

**论文自述局限**

- 题面配方检查是与作者读题的一致性，不是分数；一个与搜索错误在所有未标注抽样上巧合一致的读题错误不可见。
- 每个模板只有四个未标注抽样，未被任何抽样打破的巧合保持不可见（但也不会影响分数）。
- 练习集头条分数按构造是样本内的。
- hidden 层测试集不公开金标，程序依赖第 III-D 节的审阅和检查，组织者的 hidden 分数是唯一真值。
- 设计观察是在一个杯赛上测得的。
- Task 3 的留出分数是在与构建集共享申报人的案例上测的，衡量的是规则逻辑在基本熟悉的申报人上的表现；练习文件在 185/332 个案例中把实例文档截断在 32,768 字符。
- Task 3 的 DQC_US_0015 事实选择是开放选择，22 个测试答案依赖该策略；17 组字节相同查询携带冲突金标，任何只读查询的确定性系统最多匹配 308/332 个练习案例。

**建议后续验证**

- 在多个模板生成基准上重复参数关系扫描和题面配方检查，验证 101/290 和 38/290 的比例是否具有普遍性。
- 为 hidden 层设计不依赖作者审阅的独立验证方法，例如在公开金标的新 hidden 抽样上评估 AI 转录程序的准确率。
- 在预测路径中加入语言模型调用作为对照，测量可执行流水线与模型方法在 seen 层和 hidden 层的差距。
- 对 Task 3 的 DQC_US_0015 事实选择策略，在公开金标的更大样本上比较不同策略的准确率，并验证 22 个依赖该策略的测试答案的归因。
- 验证“公开已解实例应像评估抽样一样自由抽样”这一建议：构造已解实例与评估抽样同分布的基准，测量恢复基线的分数变化。
- 检查题面配方检查的读题错误率：让多个独立读者写参照形式，测量参照形式之间的一致性和与金标的一致性。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
