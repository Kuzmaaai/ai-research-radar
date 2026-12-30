# Revealing Structure in Movement Variability: A Multi-Domain Analysis of Human Upper-Limb 3D Transport Trajectories

> 单篇精读 · SINGLE

**核心主张：**用可解释的平面角、最大速度与偏度，把三维搬运轨迹的变异性变成可区分方向的结构化指标。

- 作者：Tim Sziburis、Susanne Blex、Tobias Glasmachers、Ioannis Iossifidis
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · q-bio.NC
- 方向：VLA
- 任务：VLA · arXiv q-bio.NC
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47174v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

人类动作天然带有变异性：同一个动作重复两次不会完全相同。论文开篇就指出，这种变异性不应被简单当作误差，而是运动控制的基本属性，反映运动系统的适应性与灵活性。问题在于，如何用一种既可解释又有信息量的方式量化三维任务中的运动变异性，目前并没有共识。

这篇论文值得读的地方在于，它没有停留在“变异性有多大”的统计描述，而是追问“变异性有没有结构”。作者把三维手部搬运轨迹压缩成少量可解释的轨迹级指标，再检验这些指标能否区分不同目标方向、能否刻画个体差异。对 VLA 与机器人运动生成而言，这类结构化描述可以作为生成模型或运动评估的先验。

材料明确说明，研究使用已发表的 Ruhr Hand Motion Catalog 数据集：31 名无已知运动障碍的参与者，在中心向外搬运任务中把圆柱物体从中心起点搬到半圆上 9 个目标之一，每个目标 10 次，共 90 次试验。分析只使用 250 Hz 光学动作捕捉数据，不使用 IMU 数据。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于 q-bio.NC 与 cs.RO 交叉的运动控制/运动学分析线，不是端到端策略学习，也不是机器人控制算法。具体任务设定是：给定三维手部搬运轨迹，输出一组轨迹级可解释指标，并用统计检验判断这些指标能否在目标方向之间产生显著区分。

*任务输入、输出与成功标准*

| 要素 | 材料中的设定 |
| --- | --- |
| 输入 | 31 名参与者、9 个目标、每目标 10 次的三维搬运轨迹；250 Hz 光学动作捕捉；仅分析搬运阶段，不含抓取 |
| 输出 | 轨迹级指标：拟合平面角、路径幅度、速度偏度、旅行阶段起始速度、最大速度等；以及指标组合后的可分性比例 |
| 成功标准 | 用双因素 ANOVA、Levene 检验与 Tukey HSD 检验，看指标能否在目标之间产生统计显著差异；可分性比例越高越好 |
| 边界 | 中心向外、半圆半径 25 cm、无预测性验证、未在分类或真实应用中评估 |

这里的“成功”不是分类准确率，而是统计显著区分的比例。论文把 36 对目标比较中显著的比例称为 separability ratio。这个设定决定了后文所有数字都应理解为“在给定统计检验下的方向可分性”，而不是端到端任务性能。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有运动变异性研究大多集中在二维任务，三维研究相对有限；而且不少工作关注的是随时间变化的变异性与精度，而不是把整条轨迹压缩成少量可比较的标量。论文还指出，平面性、等时性等规律在二维中已有大量证据，但三维搬运任务中“方向变化如何影响变异性结构”仍缺少系统分析。

**前作路线与局限**

- 二维到达与绘图研究：Morasso 等给出直线路径、钟形速度曲线、曲率-速度关系等规律，但主要停留在二维，三维推广有限。
- 三维到达与避障研究：Grimme 等分析等时性、平面性与运动基元，但重点在障碍配置，不是中心向外方向变化下的变异性结构。
- 神经与肌电变异性研究：Churchland 等区分规划噪声与执行噪声，Zhao 等用肌肉协同量化变异，但关注神经/肌肉空间，不是任务空间的可解释轨迹指标。
- 时间序列对齐方法：DTW 等可以比较轨迹相似性，但论文认为这类方法难以控制轨迹内在的位置与方向信息，也不直接给出可解释的整体特征。

> **缺口一句话**
>
> 三维中心向外搬运任务中，缺少一套既能把整条轨迹压缩成可解释标量、又能系统检验方向可分性与个体稳定性的变异性量化框架。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“轨迹表示”这个环节，而不是改实验范式或上更复杂的分类器。理由很直接：如果每条轨迹仍是一长串时间点，那么方向信息、个体差异和噪声会混在一起，统计检验和后续建模都难以解释。把轨迹先旋转到统一参考系，再压缩成少量静态与动态指标，才能把“方向”和“个体”作为两个因素放进 ANOVA。

> **改动逻辑**
>
> 先消除目标位置本身带来的方向差异（绕 z 轴旋转，使起点到目标的直线对齐 y 轴），再在统一坐标系里提取平面角、幅度、速度偏度、最大速度等标量。这样比较的不是原始轨迹，而是“相对于直达方向的偏差结构”。

> **借力点、代价与适用边界**
>
> 借力点是运动基元分解：把旋转后的运动拆成 transport（y 方向）与 lift/descend（x-z 合成）两个分量，并用 lift/descend 速度极大值切分 initiation、travel、approach 三段。代价是只分析搬运阶段、不含抓取，且依赖精确的逐试验旋转；适用边界是中心向外、无遮挡、半圆目标布局，论文明确说未做预测性验证，真实自然运动中的适用性仍不确定。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法可以概括为一条流水线：读取三维轨迹 → 逐试验旋转对齐 → 用运动基元切分阶段 → 在 travel 阶段提取静态与动态指标 → 用统计检验评估方向可分性。下面按输入输出、步骤、公式和贯穿例子展开。

*方法输入与输出*

| 阶段 | 内容 |
| --- | --- |
| 输入 | 单次试验的三维位置序列；起点与目标位置；250 Hz 采样 |
| 中间量 | 旋转后坐标；transport 速度（y 分量）；lift/descend 速度（x-z 合成）；travel 阶段边界 |
| 输出 | 拟合平面角、路径幅度、速度偏度、travel 起始速度、最大速度、持续时间等标量；以及组合指标的可分性比例 |

**操作步骤**

1. **逐试验旋转对齐**：绕 z 轴旋转，使该次试验起点到目标的直线与 y 轴重合；z 值不变。旋转后 y 方向是主搬运方向，x 方向是相对直达路径的偏转。论文强调使用每次试验的精确目标位置，避免平均或归一化抹掉个体特征。
2. **运动基元分解与阶段切分**：把旋转后的运动拆成 transport 分量（y 速度）和 lift/descend 分量（x 与 z 速度的合成）。用 lift/descend 速度的极大值作为转折点，把轨迹分为 initiation、travel、approach 三段；travel 阶段内曲线扭转最小，平面性最好。
3. **提取静态指标**：在 travel 阶段对中心化轨迹点做奇异值分解拟合平面，取前两列张成平面、第三列为法向量，计算拟合平面角；同时计算路径幅度，即曲线到 y 轴的最大欧氏距离。
4. **提取动态指标**：对 transport 速度曲线，取首次达到最大值 30%、达到最大值、再次低于最大值 30% 三个时间点，计算 Fisher-Pearson 偏度；另取 travel 阶段起始速度、最大速度与持续时间。30% 边界是启发式选定的，依据是最大化每人目标间显著差异比例。
5. **统计检验**：对每个指标做 participant × task 双因素 ANOVA 与简单主效应分析；用 Levene 检验检查各目标方差齐性；用 Tukey HSD 做 36 对目标的两两比较，把显著比例作为可分性比例。显著性水平统一为 α=0.05。

**公式**

```text
$\tau_{t}=\frac{(\dot{p}\times\ddot{p})\times\dddot{p}}{ | \dot{p}\times\ddot{p} | ^{2}}$
```

**白话：**白话解释：τ_t 是时刻 t 的轨迹扭转，用位置的一阶、二阶、三阶时间导数（速度、加速度、加加速度）的叉积构造，分母是速度与加速度叉积模长的平方。扭转越小，轨迹越接近平面；论文用 travel 阶段扭转中位数来佐证平面性。

> **贯穿例子：一次右手到目标 8 的搬运**
>
> 假设参与者 25 用右手把物体从中心搬到半圆右侧目标 8。先绕 z 轴旋转，使起点到目标 8 的直线对齐 y 轴；旋转后 y 速度是 transport 分量，x-z 合成速度是 lift/descend 分量。用 lift/descend 速度的两个极大值切出 travel 阶段。在该阶段拟合平面，得到平面角；计算曲线到 y 轴的最大距离得到幅度；对 transport 速度取 30% 边界与峰值三个时间点算偏度；再记录 travel 起始速度与最大速度。最后把这些标量与其它目标、其它参与者的同类标量一起送入 ANOVA 和 Tukey HSD，看目标 8 是否与目标 5 等显著不同。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：31 名参与者、9 个目标、每目标 10 次；只分析搬运阶段；使用光学动作捕捉 250 Hz 数据；显著性水平 α=0.05；两两比较为每人每手 36 对目标。论文报告了单指标与组合指标的可分性比例，以及 ANOVA 效应量。

*单指标可分性比例（%，材料表 2）*

| 指标 | 左手 | 右手 |
| --- | --- | --- |
| 拟合平面角 | 49.3 | 53.9 |
| x 方向偏转 | 48.8 | 53.1 |
| 路径幅度 | 17.2 | 24.0 |
| 速度偏度 | 19.2 | 22.7 |
| travel 起始速度（transport） | 38.4 | 33.0 |
| travel 结束速度（transport） | 7.2 | 7.3 |
| 最大速度（transport） | 43.7 | 43.8 |
| 持续时间 | 44.7 | 45.2 |

*组合指标可分性比例（%，材料表 3）*

| 组合 | 左手 | 右手 |
| --- | --- | --- |
| 平面角 + 幅度 | 55.2 | 63.9 |
| 平面角 + 偏度 | 57.1 | 62.0 |
| 平面角 + 最大速度（transport） | 68.7 | 71.0 |
| 平面角 + 持续时间 | 70.3 | 72.2 |
| x 偏转 + 最大速度（transport） | 70.3 | 72.5 |
| x 偏转 + 持续时间 | 71.2 | 74.0 |
| 平面角 + 偏度 + 最大速度（transport） | 72.8 | 75.7 |
| 平面角 + 偏度 + 持续时间 | 74.4 | 76.4 |
| x 偏转 + 偏度 + 最大速度（transport） | 74.2 | 76.9 |
| x 偏转 + 偏度 + 持续时间 | 74.9 | 77.8 |

数字解读：单指标里拟合平面角最强，右手 53.9%、左手 49.3%；最大速度与持续时间紧随其后，约 43%–45%。幅度和偏度单独看较弱，只有 17%–24%。但组合后提升明显：静态平面角加动态最大速度平均约 69.8%，再加偏度后主指标组合平均 74.3%，替代指标组合平均 76.4%，最高到 77.8%。论文摘要明确写“Incorporating the asymmetry of the velocity profile further increased average separability from 72.6% to 76.4%”。ANOVA 显示所有指标都存在 participant × task 显著交互；最大速度与起始速度对 participant 的效应最大（ω²>0.73），平面角对 task 的效应最大（ω²>0.60）。

> **读数字前先看条件**
>
> 这些可分性比例是 Tukey HSD 两两比较中显著的比例，不是分类准确率；它依赖 α=0.05、每人每手 36 对比较、以及 travel 阶段 30% 速度边界等设定。论文自己说 p 值转成二值后“should only be interpreted as guidelines”。此外，左手数据来自右手优势参与者，左手优势参与者只有 1 人，左右手数字不能直接当作左右利手对比。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持主结果中的关键数字：平面角单指标最强、组合后提升、偏度带来额外增益。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **单指标 vs 组合指标** ｜ 状态：已报告
  - 设置：比较平面角、最大速度、偏度等单指标与两两/三三组合的 Tukey HSD 可分性比例
  - 结果：平面角单指标右手 53.9%；平面角+最大速度右手 71.0%；再加偏度右手 75.7%；替代组合最高 77.8%
  - 判断：静态平面角与动态速度指标互补，偏度提供额外方向信息
- **transport 分量 vs lift/descend 分量 vs 总速度** ｜ 状态：已报告
  - 设置：对 travel 起始速度、结束速度、最大速度分别用总速度、transport 分量、lift/descend 分量计算可分性
  - 结果：最大速度 transport 右手 43.8%，总速度 43.3%，lift/descend 18.4%；travel 结束速度 transport 仅 7.3%
  - 判断：方向信息主要在 transport 分量；lift/descend 分量贡献小；travel 结束速度不适合作为方向区分指标
- **主指标 vs 替代指标（平面角/x 偏转，最大速度/持续时间）** ｜ 状态：已报告
  - 设置：比较拟合平面角与 x 方向偏转、最大速度与持续时间在单指标和组合中的表现
  - 结果：单指标平面角优于 x 偏转；组合中 x 偏转+持续时间+偏度右手 77.8%，高于平面角+偏度+持续时间 76.4%
  - 判断：单指标与组合的优劣顺序不一致，替代指标在组合中更优；但 x 偏转有 9 名参与者方差不齐，论文认为其后续统计建模适用性有限
- **方差齐性分析（Levene 检验）** ｜ 状态：已报告
  - 设置：对每个参与者、每个指标检验 9 个目标间方差是否齐性
  - 结果：多数指标多数参与者方差齐性；x 偏转每手有 9 名例外（约 29%）；其它指标例外较少且无系统模式
  - 判断：多数指标满足 ANOVA 方差齐性假设；x 偏转的异方差问题限制其进一步使用
- **跨参与者分类/预测性验证** ｜ 状态：未报告
  - 设置：用这些指标做参与者分类或真实应用验证
  - 结果：材料未报告此类实验；论文明确说未在分类任务或真实应用中评估
  - 判断：指标的分类性能与泛化能力尚未验证
- **左手优势参与者亚组分析** ｜ 状态：未报告
  - 设置：对左手优势参与者单独做统计检验或亚组比较
  - 结果：材料只报告 1 名左手优势参与者（EHI -70）的观察性描述，未做亚组统计检验
  - 判断：左手优势结论仅为趋势性观察，不能当作统计结论

分析段落：这组消融的核心结论是“静态+动态+偏度”三类信息互补。平面角单独最强，说明方向区分首先来自运动平面的倾斜；最大速度补充动态信息；偏度虽然单独弱，但在组合中稳定带来约 3–4 个百分点的提升。transport 分量远强于 lift/descend 分量，说明抬升/下降动作在不同目标间相似，方向信息主要编码在搬运分量里。travel 结束速度几乎不可分，论文认为可能接近随机效应。替代指标在组合中略优，但 x 偏转的异方差问题让作者对其后续使用持保留态度。

**论文自述局限**

- EHI 分布中双手兼用和右手优势较弱者比例偏高；左手优势参与者只有 1 人，左手优势结论表达力有限。
- 实验是简化、受约束的中心向外设置；没有预测性验证，指标未在分类任务或真实应用中评估，对自然人类运动的适用性仍不确定。
- 为减少误差选用光学数据而非 IMU 数据，并人工检查轨迹合理性，尤其检查逐试验旋转后的对齐误差。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 三维中心向外搬运轨迹保留钟形速度曲线与局部等时性；路径在多数目标上接近直线，但中心与最外侧目标出现系统性偏离，可解释为倾斜平面中的逃逸策略。
- 右手优势参与者在双手上主要呈正速度偏度（加速快于减速）；唯一左手优势参与者主要呈负偏度，提示利手可能影响动态生成而不只是空间镜像。
- 拟合平面角是最强的单指标方向区分量（右手 53.9%）；平面角+最大速度平均约 69.8%；加入偏度后平均 76.4%，最高 77.8%。
- 多数参与者在不同目标间的方差保持齐性，提示个体运动特征在方向变化下具有内部稳定性。

**结论成立的条件**

- 31 名无已知运动障碍参与者、9 个半圆目标、每目标 10 次、250 Hz 光学动作捕捉、只分析搬运阶段。
- 统计结论依赖 α=0.05、Tukey HSD 36 对比较、travel 阶段 30% 速度边界等设定；可分性比例是显著比例而非分类准确率。
- 左右手模式比较主要基于右手优势参与者；左手优势结论只有 1 名参与者，不能外推。

**仍不确定或未覆盖的部分**

- 指标在参与者分类、运动障碍评估、康复或机器人生成中的实际性能未验证。
- 自然场景、有障碍、不同物体属性下的适用性未覆盖。
- 左手优势人群的统计结论、以及利手对动态偏度影响的普遍性仍不确定。
- 论文提到未来将用这些指标做生成建模，但材料中没有生成模型实验结果。

> **带走一句话**
>
> 在受控三维搬运任务里，运动变异性不是噪声：用平面角、最大速度和速度偏度这几个可解释标量，就能把方向结构、个体稳定性和利手差异同时读出来；但它的分类与真实场景价值仍需后续验证。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 5 句 — “Incorporating the asymmetry of the velocity profile further increased average separability from 72.6% to 76.4%.” 支持：偏度加入后平均可分性从 72.6% 提升到 76.4%
- **[S2]** §4.4 表 2 — “Angle of fitted plane | 49.3 | 53.9” 支持：拟合平面角是最强单指标，右手 53.9%、左手 49.3%
- **[S3]** §4.4 表 3 — “Deflection in x-direction + Skewness + Duration measure | 74.9 | 77.8” 支持：替代指标三组合达到最高 77.8% 可分性
- **[S4]** §2.1 第 3 段 — “Ten trials were performed per target, resulting in 90 trials in total.” 支持：实验设置：每目标 10 次、共 90 次试验
- **[S5]** §2.5 第 2 段 — “selected statistical tests with a consistent significance level of $\alpha=0.05$ were conducted.” 支持：统计检验统一使用 α=0.05
- **[S6]** §4.5 Limitations 第 3 段 — “the proposed metric has not been evaluated in classification tasks or real-world applications.” 支持：论文自述未做分类任务或真实应用评估
- **[S7]** §4.5 Limitations 第 1 段 — “Considering that there was only one strong left-handed participant, the expressiveness about left-handedness in this study is limited” 支持：左手优势参与者只有 1 人，相关结论表达力有限
- **[S8]** §3.3.2 第 4 段 — “The median of medians of all single trials from all right-handed participants was 0.086 for the left hand and 0.090 for the right hand, respectively.” 支持：右手优势参与者双手偏度中位数均为正
- **[S9]** §3.4.2 第 2 段 — “The largest overall effects have been found for maximum velocity as well as start velocity for the factor participant ( $\omega^{2}>0.73$ )” 支持：最大速度与起始速度对 participant 因子效应最大
- **[S10]** §4.4 第 6 段 — “the combination of travel phase start velocity and maximum velocity could also reach 53.6% separability on average.” 支持：两个速度指标组合平均可达 53.6% 可分性

**论文自述局限**

- EHI 分布中双手兼用和右手优势较弱者比例偏高；左手优势参与者只有 1 人，左手优势结论表达力有限。
- 实验是简化、受约束的中心向外设置；没有预测性验证，指标未在分类任务或真实应用中评估，对自然人类运动的适用性仍不确定。
- 为减少误差选用光学数据而非 IMU 数据，并人工检查轨迹合理性，尤其检查逐试验旋转后的对齐误差。

**建议后续验证**

- 在独立数据集上做参与者分类或运动障碍分级，检验这些标量指标的预测性能，而不只是统计显著比例。
- 扩展到有障碍、不同物体属性、非半圆目标布局的自然搬运任务，检验平面角、最大速度与偏度的泛化性。
- 增加左手优势参与者样本，检验偏度符号与利手关系的统计稳健性。
- 用这些指标驱动生成模型，检验生成轨迹是否复现方向依赖的平面角、速度偏度与个体方差结构。
- 比较逐试验旋转+标量指标与 DTW 等时间对齐方法在方向可分性与可解释性上的差异。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47174/fig-01.jpg)

*图 1：Figure 2: Experimental set-up and semi-circle composition of the targets for the center-out tasks. While seated, the participants were asked to perform 3D transportation tasks to one of nine randomized target locations (10 per target) after an acoustic start signal, visually announced in the projection. ｜ 出处：https://arxiv.org/html/2612.47174v1/DSC_7358.JPG*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47174/fig-02.png)

*图 2：Figure 3: Schematic representation of a typical velocity curve and the separation into motion phases. Based on the decomposition of rotated movements into primitives, the trajectories are split into an initiation, travel, and approach phase. In the travel phase, delimited by the maxima of the transport primitive velocity (after rotation, this corresponds to the Cartesian y velocity), curve torsion is minimal, representing planarity. ｜ 出处：https://arxiv.org/html/2612.47174v1/MovementPhases.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47174/fig-03.png)

*图 3：Figure 4: Histogram of EHI scores. The handedness laterality was determined for all participants by means of the 10-item EHI questionnaire. Cut-off scores for right- and left-handedness were set to $\pm 40$ . ｜ 出处：https://arxiv.org/html/2612.47174v1/handedness_histogram_10categories.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47174/fig-04.png)

*图 4：Figure 5: Distributions of all participants’ medians of x-y-plane linear regression coefficients over targets, quantifying straightness of transport paths (left hand and right hand); only right-handed participants (EHI $\geq$ 40). ｜ 出处：https://arxiv.org/html/2612.47174v1/y_over_x_Regression_allR.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47174/fig-05.png)

*图 5：Figure 6: Movement paths before rotation of a representative participant (participant 25), in 3D and in the x-y-plane, both hands. Trial paths belonging to the same task target have the same color. ｜ 出处：https://arxiv.org/html/2612.47174v1/palmTrial_P25.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47174/fig-06.png)

*图 6：Figure 7: Distributions of all participants’ torsion medians over targets. Trajectory torsions were first calculated for the travel phase of each trial and averaged by mean of trials. The left- and right-hand movement distributions of only right-handed participants (EHI $\geq$ 40) are depicted. A pattern from the left to the right targets is visible, which is mirrored between left and right-hand movements, and can be unified as a pattern from ipsi- to contralateral tasks. ｜ 出处：https://arxiv.org/html/2612.47174v1/allRsubjects.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
