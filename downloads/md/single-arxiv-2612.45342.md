# RoPE-Filter: Identifying Long-Range Dependencies for Long-Context Data Selection

> 单篇精读 · SINGLE

**核心主张：**用RoPE低频带衰减测长程依赖，筛选长上下文训练数据

- 作者：Suyu Zhang、Pengtao Ma、Jinlin Yu、Junhao Feng、Yakun Hu、Wanru Zhang、Runlong Li、Yi Liu、Weichong Yin、Dianhai Yu
- 机构：未注明
- 发布时间：2026-12-29
- 来源：arXiv preprint · cs.CL
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.CL
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.45342v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

长上下文建模是大语言模型的核心能力之一。论文指出，扩展上下文窗口的常见做法是在长序列上继续预训练，但“简单增加训练序列长度并不能可靠地提升长上下文能力”。原因在于，很多长文档并不包含跨远距离位置的有意义依赖；相反，那些需要远处信息才能准确预测的文档，才能为模型学习使用长上下文提供更强的训练信号。因此，如何从海量长文档中识别出真正具有长程依赖的样本，是长上下文数据选择的关键问题。

这篇论文值得读的地方在于，它没有停留在“用模型打分”的黑箱层面，而是先追问一个更基础的问题：模型内部哪些组件在功能上参与了长程信息选择？作者把目光投向RoPE（旋转位置编码），因为RoPE直接把相对 token 距离与注意力计算耦合起来。基于这一机制观察，论文提出了一种无需训练的数据选择方法 RoPE-Filter，并在多个长上下文基准上验证了其效果。

> **证据：**[证据 S1] 支持背景中“仅增加序列长度不可靠、需要筛选强长程依赖数据”的问题陈述。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 LLM 基础研究中的“长上下文数据选择”方向，具体任务设定是：给定一个长文档候选池，为每篇文档计算一个反映其长程依赖强度的分数，然后按分数从高到低选取固定 token 预算的文档，用于长上下文继续预训练。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 长文档候选池（如 ArXiv-Long-10B、Book-Long-10B、CommonCrawl-Long-10B），以及一个打分模型（如 Qwen3-8B-Base 经 YaRN 扩展到 64K） |
| 输出 | 每篇文档的长程依赖分数 $S(X)$，以及按分数选出的 top 1.6 B tokens 长文档 |
| 成功标准 | 用选出的数据继续预训练后，模型在长上下文基准（HELMET、LongBench v2、RULER、MRCR-v2、AA-LCR、LongProc）上表现优于现有开源选择方法，同时短上下文能力不显著退化 |

论文强调该方法是 training-free 的：不需要针对数据选择任务训练额外模型，只利用现有打分模型的一次前向计算即可完成打分。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有长上下文数据选择方法大致可以分为几类，但各自都有明显局限。第一类是通用预训练数据质量筛选，它们关注语言识别、去重、启发式规则或模型质量分，但这些标准并不直接衡量“远处 token 是否对下一 token 预测有贡献”。第二类是基于注意力分数的依赖度量，它们依赖注意力分数的绝对大小，而重复的局部模式即使不反映有意义的长程依赖，也可能产生持续的高分。第三类是比较长、短上下文窗口下模型信号差异的方法，它们估计扩展上下文的贡献，但没有直接揭示模型内部哪些机制在起作用。

**既有路线及其局限**

- 通用质量筛选（语言识别、去重、启发式规则、质量分类器）：提升语料整体质量，但不直接度量远距离 token 对预测的贡献。
- 语言学指标（连贯性、衔接性、复杂度）：可能与 LLM 内部机制不完全对齐。
- 基于注意力分数的依赖度量（如 LongAttn、LADM）：主要依赖注意力分数的绝对大小，重复局部模式可能产生持续高分。
- 长/短窗口信号差异方法（如 LongFilter）：估计扩展上下文的贡献，但不直接揭示内部机制。
- RoPE 频率机制研究：以往工作主要分析绝对注意力幅度，没有系统研究 RoPE 与长程依赖建模、长上下文数据选择的关系。

> **缺口一句话**
>
> 现有方法要么不直接度量长程依赖，要么依赖注意力绝对幅度而容易被局部重复模式误导，且没有从模型内部机制层面回答“哪些组件在功能上参与长程信息选择”。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的解决思路是：先通过机制分析找到模型中真正负责长程信息选择的组件，再利用这个组件构造一个“定向干扰”来测量文档对长程信息的依赖程度。具体来说，作者定义了 Frequency-band Selection Gain（FSG），一个按距离分辨的度量，用来量化每个 RoPE 频率带在区分“被注意的 key”与“同距离其他 key”时的贡献。跨多个 LLM 的观察发现：在长距离上，低频带的 FSG 持续占主导；而且活跃低频区与高频区的边界，可以近似由 RoPE 配置和距离尺度预测出来。

为什么改这个环节而不是别处？因为 RoPE 直接耦合了相对 token 距离与注意力计算：对于相距 $\Delta$ 的一对 token，每个旋转维度的相位差随 $\Delta$ 增长，而增长率由该维度的旋转频率决定。这意味着不同频率带对注意力的贡献会随 token 距离系统性地变化。作者进一步通过定向干预验证了低频区的功能重要性：衰减预测出的低频区会选择性损害长程检索，而基本保留短上下文行为；对邻近或随机高频带做干预，效果则小得多。

> **改动逻辑**
>
> 与其用外部信号（注意力绝对分数、长/短窗口差异）间接猜测长程依赖，不如直接干扰模型内部已知负责长程信息选择的低频 RoPE 通道，看文档的预测损失增加多少。损失增加越大，说明该文档越依赖远距离信息。

> **借力点、代价与适用边界**
>
> 借力点：RoPE 频率边界可由配置和距离解析预测（半旋转准则），无需针对每个模型做探测；方法 training-free，只需一次前向计算。代价：需要对打分模型做一次带衰减的额外前向；打分窗口受 $W_{\max}$ 限制（论文用 64K），长文档只采样前 $W$ 个 token 估计整体质量。适用边界：依赖 RoPE 频率结构在目标模型上成立；论文在 Llama-3.1-8B、Qwen3-0.6B-Base、Qwen3-8B-Base 上观察到该模式，但未覆盖所有架构。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分为两步：第一步是机制分析，定义 FSG 并找到低频活跃区的边界；第二步是 RoPE-Filter，对长距离注意力中的低频贡献做衰减，用衰减前后困惑度的相对增加作为文档分数。下面从输入到输出逐步说明。

*RoPE-Filter 的输入与输出*

| 要素 | 内容 |
| --- | --- |
| 输入 | 一篇长文档 $X$（$n$ 个 token），打分模型（含 RoPE 配置），预设参数 $W_{\max}$、局部窗口 $D$、豁免前缀 $m$ |
| 输出 | 文档分数 $S(X)$：衰减后困惑度相对原始困惑度的增加比例 |
| 关键中间量 | 低频带 $\mathcal{F}=\mathcal{B}^{*}(T)$，衰减因子 $g(p,q)$，衰减后注意力 logit $a^{\mathrm{decay}}_{pq}$ |

**操作步骤**

1. **确定低频带边界**：根据 RoPE 配置（维度 $d$、base $b$）和距离尺度 $T$，用半旋转准则计算边界块 $r^{*}(T)$，得到低频带 $\mathcal{F}=\{r^{*}(T),\ldots,d/2-1\}$。例如 Qwen3-8B-Base 经 YaRN 扩展到 64K 时，$\mathcal{F}=\{47,\ldots,63\}$。
2. **构造距离相关衰减**：对文档中每个 query-key 对，若 key 在前 $m$ 个 token 内或距离 $\Delta\leq D$，衰减因子为 1；否则按 $g(p,q)=1-((\Delta-D)/(W-D))^{2}$ 衰减低频带贡献。
3. **计算衰减后注意力 logit**：高频带贡献保持不变，低频带贡献乘以 $g(p,q)$，得到 $a^{\mathrm{decay}}_{pq}$。
4. **比较困惑度并打分**：在位置集合 $\mathcal{T}_{D}$ 上评估下一 token 概率，分别计算原始和衰减分支的困惑度，用相对增加 $S(X)=(\mathrm{PPL}_{\mathrm{decay}}-\mathrm{PPL}_{\mathrm{original}})/\mathrm{PPL}_{\mathrm{original}}$ 作为文档分数。
5. **按分数选择数据**：保留分数最高的文档用于继续预训练。分数越大，说明文档越依赖远距离信息。

**公式**

```text
$r^{*}(T)=\left\lceil\frac{d}{2}\frac{\ln(T/\pi)}{\ln b}\right\rceil$
```

**白话：**白话解释：$d$ 是注意力头维度，$b$ 是 RoPE base，$T$ 是距离尺度。这个公式给出“相位在距离 $T$ 上恰好转半圈”的频率块索引，作为低频活跃区的边界。$r\geq r^{*}(T)$ 的块是低频带。

**公式**

```text
$S(X)=\frac{\mathrm{PPL}_{\mathrm{decay}}(X)-\mathrm{PPL}_{\mathrm{original}}(X)}{\mathrm{PPL}_{\mathrm{original}}(X)}$
```

**白话：**白话解释：衰减低频长程通道后，如果文档的困惑度相对原始模型上升很多，说明该文档的预测确实依赖远距离信息；上升很少则说明它不依赖长程上下文。

> **贯穿例子：一篇高分段与一篇低分段**
>
> 论文附录 C 给出具体案例。高分段：小说 Darksong Rising 得分 $S(X)=0.061$；把评估位置限制在 247 个需要远处信息的红色 token 上，$S_{\mathrm{red}}=0.780$，说明分数集中在真正依赖远距离上下文的 token 上。低分段：概率论习题集和素食食谱得分分别为 $S(X)=0.014$ 和 $0.025$，其红色段落 $S_{\mathrm{red}}$ 分别为 $0.024$ 和 $0.015$，因为这些内容自包含、彼此独立。同一篇 arXiv 文档内部也有差异：数值表格段 $S_{\mathrm{green}}=0.033$，而回忆约 38K token 前概念的段落 $S_{\mathrm{yellow}}=0.969$。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：从 SlimPajama-627B 的 ArXiv、Book、CommonCrawl 三个域构造 10B token 长文档池（长度阈值分别为 16K、64K、32K）和 0.4B token 短文档池。用 Qwen3-8B-Base 经 YaRN 扩展到 64K 作为主打分模型，最大打分窗口 $W_{\max}=64$K。每种方法从每个域的 10B 池中选出 1.6B token 长文档，与固定的 0.4B 短文档按 8:2 混合成 2B token 训练集，用 BFD 打包成 128K 序列，在 Llama-3-8B-Base 上继续预训练。主结果对三个随机种子取平均。

*表 1：不同数据选择方法在长上下文基准上的表现（打分模型 Qwen3-8B-Base + YaRN 64K）*

| 域 | 方法 | HELMET | LongBench v2 | RULER | MRCR v2 | AA-LCR | LongProc | Overall |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ArXiv | LongAttn | 58.69 | 26.50 | 74.01 | 9.78 | 7.17 | 9.41 | 30.92 |
| ArXiv | LADM | 62.71 | 25.40 | 72.94 | 11.42 | 6.00 | 11.71 | 31.70 |
| ArXiv | LongFilter | 64.67 | 25.85 | 73.27 | 8.63 | 6.84 | 9.54 | 31.46 |
| ArXiv | RoPE-Filter | 64.77 | 26.10 | 74.26 | 12.77 | 8.67 | 10.47 | 32.84 |
| Book | LongAttn | 64.35 | 25.95 | 74.94 | 18.95 | 8.00 | 10.31 | 33.75 |
| Book | LADM | 63.86 | 25.90 | 74.87 | 16.99 | 6.33 | 10.35 | 33.05 |
| Book | LongFilter | 65.18 | 27.50 | 74.95 | 17.96 | 6.84 | 11.73 | 34.03 |
| Book | RoPE-Filter | 64.71 | 27.23 | 75.66 | 20.26 | 8.33 | 10.24 | 34.41 |
| CommonCrawl | LongAttn | 61.81 | 25.80 | 76.05 | 15.21 | 5.00 | 9.74 | 32.27 |
| CommonCrawl | LADM | 63.25 | 25.00 | 74.97 | 17.64 | 5.67 | 8.76 | 32.55 |
| CommonCrawl | LongFilter | 65.29 | 26.40 | 74.57 | 18.30 | 6.67 | 8.86 | 33.35 |
| CommonCrawl | RoPE-Filter | 64.50 | 28.20 | 75.56 | 18.08 | 8.67 | 8.51 | 33.92 |
| Avg. | LongAttn | 61.62 | 26.08 | 75.00 | 14.64 | 6.72 | 9.82 | 32.31 |
| Avg. | LADM | 63.27 | 25.43 | 74.26 | 15.35 | 6.00 | 10.27 | 32.43 |
| Avg. | LongFilter | 65.05 | 26.58 | 74.26 | 14.96 | 6.78 | 10.04 | 32.94 |
| Avg. | RoPE-Filter | 64.66 | 27.18 | 75.16 | 17.04 | 8.56 | 9.74 | 33.72 |

数字解读：RoPE-Filter 在三个域上的 Overall 都是最高：ArXiv 32.84（比最强基线 LADM 的 31.70 高约 1.14），Book 34.41（比 LongFilter 的 34.03 高约 0.38），CommonCrawl 33.92（比 LongFilter 的 33.35 高约 0.57），平均 33.72，平均领先约 0.69。分项看，MRCR v2 上 RoPE-Filter 在 ArXiv（12.77）和 Book（20.26）都是最高，AA-LCR 在 ArXiv（8.67）和 CommonCrawl（8.67）也是最高；但并非每个单项都领先，例如 Book 的 HELMET 上 LongFilter 65.18 高于 RoPE-Filter 的 64.71，LongProc 上 LongFilter 11.73 也高于 RoPE-Filter 10.24。论文还报告在 Book 域上短上下文综合分 RoPE-Filter 为 38.29，是五种方法中最高的，说明长上下文增益没有以显著牺牲短上下文能力为代价。

> **读数字前先看条件**
>
> 这些数字是在特定条件下得到的：打分模型是 Qwen3-8B-Base 经 YaRN 扩展到 64K；训练模型是 Llama-3-8B-Base；每个域只选 1.6B 长文档 + 0.4B 短文档，继续预训练预算为每域 2B token；主结果对三个种子取平均。论文附录 D.3 报告三个种子的长上下文综合分范围为 0.17（标准差 0.09），作者认为平均领先约 0.69 约为该范围的 4 倍，但 Book 域 0.38 的领先幅度相对较小，解读时应考虑种子噪声。

> **证据：**[证据 S2] 支持主结果中 RoPE-Filter 在三个域 Overall 均最高的结论。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **长度分布消融** ｜ 状态：已报告
  - 设置：在 Book 域固定五个长度区间（64K–80K、80K–96K、96K–112K、112K–128K、>128K），每种方法每区间选 320M token（1:1:1:1:1），用 Llama-3-8B 继续预训练。
  - 结果：RoPE-Filter Overall 35.15，高于 LongFilter 34.66、LongAttn 34.35、LADM 34.03、Random 33.34。
  - 判断：排除长度分布影响后，RoPE-Filter 仍保持明显优势。
- **打分模型消融** ｜ 状态：已报告
  - 设置：改用 Llama-3.1-8B 作为打分模型，Llama-3-8B 继续预训练，Book 域。
  - 结果：RoPE-Filter Overall 34.31，高于 LongFilter 33.99、LADM 33.29、LongAttn 33.14。
  - 判断：方法在不同打分模型上具有泛化性。
- **频率带消融（NIAH 干预）** ｜ 状态：已报告
  - 设置：在 Qwen3-8B-Base+YaRN 和 Llama-3.1-8B 上，分别衰减预测低频带（[47,63] 和 [39,63]）、等量随机高频块、等量相邻高频块（[30,46] 和 [14,38]）、以及全部块 [0,63]，测 5K–65K 的 NIAH 检索。
  - 结果：衰减低频带损害长程检索但基本保留短上下文；衰减全部块几乎在所有长度和深度上破坏检索，包括短上下文；衰减相邻或随机高频块影响很小。
  - 判断：低频带干预选择性地针对长程依赖，支持用相对 PPL 增加度量文档长程依赖强度的合理性。
- **下游频率带边界消融** ｜ 状态：已报告
  - 设置：在 Book 域用不同低频带边界（[45,63]、[47,63]、[50,63]、[30,46]、[0,63]）做 RoPE-Filter 衰减并训练评估。
  - 结果：[47,63] Overall 34.41 最高；[50,63] 34.24；[45,63] 33.61；[30,46] 33.62；[0,63] 32.97。
  - 判断：预测边界 [47,63] 效果最好，衰减全部块最差，进一步支持频率带选择的必要性。
- **长/短数据比例消融** ｜ 状态：已报告
  - 设置：固定 2B token 预算，比较 10:0、8:2、6:4 三种长:短比例。
  - 结果：8:2 的 Overall 37.81 最高；10:0 为 36.46；6:4 为 37.59。
  - 判断：8:2 在长上下文和短上下文之间取得最佳平衡，因此主实验统一采用。
- **训练预算消融** ｜ 状态：已报告
  - 设置：固定 8:2 比例，比较 1B 到 5B 每域 CPT 预算。
  - 结果：1B→2B 长上下文平均从 33.25 升到 35.18（+1.93）；2B 之后边际收益明显减小，2B→5B 总体仅提升 0.41。
  - 判断：2B 预算在计算成本与性能之间是合理折中。
- **局部窗口 $D$ 与豁免前缀 $m$ 的敏感性** ｜ 状态：未报告
  - 设置：论文固定 $D=4$K、$m=8$，未报告对这两个超参数的扫描。
  - 结果：材料未提供相关实验。
  - 判断：无法判断这两个超参数的选择对结果的影响程度。
- **衰减函数形式（二次衰减）的消融** ｜ 状态：未报告
  - 设置：论文采用 $g(p,q)=1-((\Delta-D)/(W-D))^{2}$，未比较其他衰减形式。
  - 结果：材料未提供相关实验。
  - 判断：无法判断衰减函数形式是否为关键设计。

分析：消融结果从几个角度支撑了方法设计。长度分布消融排除了“RoPE-Filter 只是偏好更长文档”的替代解释；打分模型消融说明频率边界预测不依赖于特定打分模型；频率带消融（NIAH 和下游边界）直接验证了“低频带负责长程信息选择”这一机制假设，并显示预测边界 [47,63] 优于邻近边界和全块衰减；长/短比例和训练预算消融则说明主实验的 8:2 比例和 2B 预算是在成本和效果之间的合理选择。需要注意的是，论文报告所有消融实验只做了一次训练运行（单种子），而主结果用了三个种子；作者在附录 D.3 用三种子范围 0.17 作为噪声参考，认为主要效应大于该噪声，但单个消融点之间的细小差异（如 [47,63] 的 34.41 与 [50,63] 的 34.24）是否稳定，材料没有提供多种子验证。

**论文自述局限**

- 材料未明确列出论文自述局限。论文在结论和可复现性声明中强调了方法的有效性和实验配置的完整性，但没有专门讨论方法局限性。
- 从材料中可以观察到但论文未明确称为局限的边界：打分窗口受 $W_{\max}=64$K 限制，长文档只采样前 $W$ 个 token 估计整体质量；消融实验仅在 Book 域进行且为单次训练运行；方法依赖 RoPE 频率结构，论文仅在 Llama 和 Qwen 系列上验证。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 低频 RoPE 频率带在长距离上持续主导 FSG，活跃低频区边界可由 RoPE 配置和距离尺度的半旋转准则近似预测。
- 对预测低频带做长距离衰减会选择性损害长程检索而基本保留短上下文，支持用相对困惑度增加度量文档长程依赖强度。
- RoPE-Filter 在 ArXiv、Book、CommonCrawl 三个域上的长上下文 Overall 均高于 LongAttn、LADM、LongFilter，平均 33.72。
- 在 Book 域上 RoPE-Filter 的短上下文综合分 38.29 为五种方法最高，长上下文增益未以显著牺牲短上下文为代价。
- 方法在不同打分模型（Qwen3-8B-Base+YaRN 与 Llama-3.1-8B）和固定长度分布下均保持优势。

**结论成立的条件**

- 打分模型使用 RoPE 且低频带主导长程选择的模式成立（论文在 Llama-3.1-8B、Qwen3-0.6B-Base、Qwen3-8B-Base 上观察到）。
- 训练模型为 Llama-3-8B-Base，继续预训练预算为每域 2B token，长:短比例为 8:2，序列打包窗口 128K。
- 打分窗口 $W_{\max}=64$K，局部窗口 $D=4$K，豁免前缀 $m=8$。
- 数据来自 SlimPajama-627B 的 ArXiv、Book、CommonCrawl 三个域，长文档池 10B token，选出 1.6B token。
- 主结果对三个随机种子取平均；消融实验为单次训练运行。

**仍不确定或未覆盖的部分**

- 论文未报告 $D$、$m$ 和衰减函数形式的敏感性分析，这些超参数的选择依据不明确。
- 消融实验仅在 Book 域进行且为单次训练运行，细小差异的统计稳定性未知。
- 方法在非 RoPE 架构或 RoPE 频率结构不同的模型上是否适用，材料未提供证据。
- 长文档只采样前 $W$ 个 token 打分，对长程依赖出现在文档后部的文档是否公平，材料未讨论。
- 论文未明确列出方法局限性，以上部分为从材料中观察到的边界。

> **带走一句话**
>
> RoPE-Filter 的贡献不在于又一个打分器，而在于把“长程依赖”从黑箱分数变成了可解释的机制干预：衰减已知负责长程选择的低频 RoPE 通道，看文档预测损失增加多少，以此筛选长上下文训练数据。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 1 段 — “Effective long-context extension requires data with strong long-range dependencies, but simply increasing the length of training sequences does not reliably improve long-context capabilities.” 支持：背景中“仅增加序列长度不可靠、需要筛选强长程依赖数据”的问题陈述。
- **[S2]** §4.2 表 1 及正文 — “As shown in Table 1, RoPE-Filter achieves the highest overall score in all three domains.” 支持：主结果中 RoPE-Filter 在三个域 Overall 均最高的结论。
- **[S3]** §3.2 式 (10) 后正文 — “Interestingly, the observed boundary is approximately aligned with the frequency block at which the RoPE phase reaches half a rotation over the corresponding distance scale.” 支持：方法中半旋转准则预测低频带边界的依据。
- **[S4]** §3.3 式 (15) 后正文 — “Stronger long-range dependencies are expected to yield larger relative perplexity increases under decay, whereas documents without such dependencies should show little increase.” 支持：方法中用相对困惑度增加作为文档分数的原理。
- **[S5]** §4.3 频率带消融正文 — “As shown in Figure 5, decaying the low-frequency blocks impairs long-context retrieval in both models while largely preserving their short-context ability.” 支持：消融中低频带干预选择性针对长程依赖的结论。
- **[S6]** §4.3 长度分布消融正文 — “As shown in the first block of Table 2, RoPE-Filter still maintains a clear advantage over all baselines.” 支持：长度分布消融中 RoPE-Filter 仍保持优势的结论。
- **[S7]** 附录 B 表 4 后正文 — “Although different methods perform best on individual tasks, RoPE-Filter obtains the strongest overall short-context score, indicating that its long-context gains do not require a substantial loss in short-context capabilities.” 支持：主结果中短上下文能力未显著退化的结论。
- **[S8]** 附录 D.3 表 6 后正文 — “Across the three seeds the long-context composite spans a range of only $0.17$ points (std. $0.09$) in Table 6” 支持：主结果解读中种子噪声范围的依据。
- **[S9]** §4.1 实验设置 — “We use Qwen3-8B-Base extended to $64$ K with YaRN as the primary scoring model.” 支持：主结果实验条件中打分模型的说明。
- **[S10]** §4.1 实验设置 — “Each method selects the $1.6$ B tokens with the highest scores from each of ArXiv-Long-10B, Book-Long-10B, and CommonCrawl-Long-10B.” 支持：主结果实验条件中选择预算的说明。

**论文自述局限**

- 材料未明确列出论文自述局限。论文在结论和可复现性声明中强调了方法的有效性和实验配置的完整性，但没有专门讨论方法局限性。
- 从材料中可以观察到但论文未明确称为局限的边界：打分窗口受 $W_{\max}=64$K 限制，长文档只采样前 $W$ 个 token 估计整体质量；消融实验仅在 Book 域进行且为单次训练运行；方法依赖 RoPE 频率结构，论文仅在 Llama 和 Qwen 系列上验证。

**建议后续验证**

- 在非 RoPE 架构或使用不同位置编码方案的模型上验证低频带主导长程选择的模式是否成立。
- 对局部窗口 $D$、豁免前缀 $m$ 和衰减函数形式做敏感性分析，确认这些超参数的选择对结果的影响。
- 在多个域上重复消融实验并使用多种子，验证细小差异（如不同低频带边界之间）的统计稳定性。
- 验证长程依赖出现在文档后部时，仅采样前 $W$ 个 token 打分的公平性和有效性。
- 在更大训练预算（超过 2B token）下验证 RoPE-Filter 相对基线的优势是否持续。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45342/fig-01.png)

*图 1：Figure 2: FSG over RoPE blocks and token distances for four models under their native configurations. Color shows $\hat{s}_{r}(\Delta)$ , with $1$ denoting equal contribution. The solid line marks the distance-dependent boundary $r^{*}(\Delta)$ , and the dashed line marks the boundary at $T=64$ K. ｜ 出处：https://arxiv.org/html/2612.45342v1/4_model_fsg_heatmap.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45342/fig-02.png)

*图 2：(a) Llama-3.1-8B ｜ 出处：https://arxiv.org/html/2612.45342v1/llama_niah_heatmap_1.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45342/fig-03.png)

*图 3：(b) Qwen3-8B-Base YaRN ｜ 出处：https://arxiv.org/html/2612.45342v1/qwen_yarn_niah_heatmap_1.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
