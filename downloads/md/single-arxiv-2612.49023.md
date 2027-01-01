# Judge the Image, Not the Words: Label-Free Self-Distillation against Text Bias in VLM Quality Judges

> 单篇精读 · SINGLE

**核心主张：**VLM质量评判器被文本左右；用无标签自蒸馏让评判器只信自己的眼睛，同时保留核验与任务文本。

- 作者：Zhuangzi Li、Shilv Cai、Haihong Xiao、Zhiyi Pan、Jian Jin、Weisi Lin
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49023v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

视觉语言模型（VLM）越来越多地被当作图像质量评判器：在基准里给图像排序、过滤训练数据，甚至作为奖励信号去引导图像生成器。但现实使用中，图像很少单独出现——生成图像带着提示词，照片带着标题或描述，很多图片本身还印着文字。论文指出一个尖锐的错位：质量评判器在评测时通常只看图像，但在实际使用时却总伴随着文本。

论文用实验证明，这些伴随文本在很大程度上决定了分数。在五个开放评判器上，一行声称“光照、纹理、颜色、构图都很差”的描述，能把同一张图在 1–5 分制上的分数拉低 1.3 到 2.0 分；把“rated 1/5”和“rated 5/5”印进图片的标题栏，两张本来相同的图能差出 2.8 到 3.2 分；而把别人为另一张图写的质量描述贴过来，与人类意见的 SRCC 会下降 0.25 到 0.47。

更值得读的是论文揭示的机制：评判器其实“看得见”缺陷。被问“这张图模糊/有噪点/曝光不足吗”，它们 89%–100% 答对；但一旦先被告知“图像没问题”，29%–48% 的答案会翻转。也就是说，纠正分数所需感知已经在模型里，文本却覆盖了它。这既解释了为什么文本偏见危险，也暗示了一条无需人工标签的修复路径——让评判器自己的无文本感知当老师。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于“VLM 作为评判器（LLM/VLM-as-a-judge）”与“多模态模型文本偏见/谄媚”两条线的交叉，具体任务是：让图像质量评判器在存在伴随文本时，仍然按图像本身打分，同时不丧失对文本的核验能力和对任务定义文本的遵循能力。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 图像 x、质量提问 q、可选的上下文文本 t（提示词、描述、图内文字） |
| 输出 | 1–5 分制质量分数 s = J(x, t, q)；在核验模式下还输出 match/mismatch |
| 核心度量 | 文本偏移 Δ(x,t) = J(x,t,q) − J(x,∅,q)，即同一张图加文本后分数移动多少 |
| 成功标准（三类文本） | 断言答案的文本不应改变分数；同一文本被问真假时应被核验；定义任务的文本（如对齐提示词、“只评清晰度”）应改变答案 |

论文把上下文文本分成三种角色，并强调好评判器必须区别对待：第一类是断言答案的文本（如“图像很模糊”“rated 5/5”），分数应保持不变；第二类是同一文本被要求核验真假时，应依据图像判断；第三类是定义任务的文本（如对齐问题里的生成提示词、或“只评清晰度”的指令），应改变答案。一个“忽略所有文本”的评判器满足第一类，却会同时失败于第二、三类——这正是论文要避免的陷阱。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在一个两难里。提示词层面的修复（让模型忽略或核验文本）几乎无效：告诉 VQ-R1 忽略或核验描述，四个负面属性造成的偏移仍为 −1.90 和 −1.82（无指令时 −1.93）；在 Qwen3.5 上，指令只削弱正面声明，负面声明依旧，还让无文本 SRCC 下降 0.04–0.07。

训练层面的修复则走向另一个极端。偏差增强一致性训练（BCT）让评判器在有文本和无文本时给出相同分数，确实去掉了偏见，但它教给模型的是“最省事的路径”——停止阅读。训练后 VQ-R1 只能识别 34% 的虚假声明，却拒绝 60% 的恒真中性句；它变“聋”了。用人类意见分数做监督微调（SFT）也能去偏见，但需要标签，而且在 VQ-R1 上同样变聋。

**既有路线及其局限**

- 提示词指令（忽略/核验）：几乎不改变偏移，Qwen3.5 上还损失无文本 SRCC。
- BCT 一致性训练：去偏见但让评判器“聋”，无法核验文本真假。
- SFT（人类分数）：去偏见但需要标签，VQ-R1 上同样变聋。
- 解码时方法（ITSM、CALRD）：ITSM 的改写大多保留声明，图内文字无法改写；CALRD 对提示词文本偏移改变不超过 0.22，且损失其他精度。
- Words or Vision（有监督微调）：去偏见彻底，但核验能力差（VQ-R1 只拒绝 22% 虚假声明），且需要标签。

> **缺口一句话**
>
> 现有方法要么去不掉文本偏见，要么去掉了偏见却让评判器变聋——没有一个无标签方法能同时做到：忽略断言答案的文本、仍核验文本真假、仍遵循定义任务的文本。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的改动点选在“训练目标从哪来”，而不是改提示词或改解码。理由来自诊断：评判器无文本时的感知已经正确（89%–100% 答对缺陷问题），错误发生在文本覆盖感知的环节。既然纠正分数所需的信息已经在模型内部，就不需要人类标签，也不需要外部监督——让冻结的评判器自己、不看文本时给出的分数和是非答案，充当训练目标。

> **改动逻辑：同一份无文本感知既当分数目标，又当核验标签**
>
> 如果只用“有文本和无文本分数一致”做目标（BCT），模型可以靠不读文本达成一致，于是变聋。CSD 额外加入核验样本：要求模型先判断文本与图像是否匹配，再给分数；匹配标签来自同一个无文本感知的是非答案。这样模型必须读文本、对照图像、说出真假，然后给出无文本时的分数——两个答案同源，无法互相矛盾。

> **借力点、代价与适用边界**
>
> 借力点：评判器自身的无文本感知（无需标签，800 张无标签图像、单张消费级 GPU 数小时）。代价：自蒸馏教不会评判器它自己感知不到的东西——Gemma 4 是最弱的感知者，训练后核验明显更差，图内人类文本仍留小偏见；所有评判器训练后对合法方面指令的遵循都变弱。适用边界：训练文本库刻意不包含评估句、图内文字、生成提示词和人类文本；图内文字需要像素空间的“反事实老师”，因为标题栏本身遮挡图像、改变质量。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

CSD（一致性自蒸馏）的核心是：训练评判器在有文本时，给出它无文本时会给出的答案。目标从不来自人类标签，而来自冻结评判器 J₀ 的无文本感知，这份感知同时充当分数目标和核验标签。对于印在图片里的文字，老师工作在像素空间（PIX）：用同一张图配中性标题栏的分数作目标，而不是用干净图像的分数。

*输入与输出*

| 阶段 | 输入 | 输出/目标 |
| --- | --- | --- |
| 教师（冻结 J₀） | 800 张 KonIQ 图像，每张干净+一种随机退化，共 1,600 个状态 x | 无文本质量分数 ŷ(x)；对“模糊吗/有噪点吗”的是非答案 â_k(x) |
| 学生（训练 J_θ） | 同一状态 x + 文本 u（无文本/声明/核验指令/图内标题） | 复现 ŷ 或 â_k，或先输出 match/mismatch 再输出 ŷ |
| 像素老师（PIX） | 同一张图渲染中性标题栏 R(x,n,σ) | 冻结评判器对该图的分数 ŷ_pix，作为带声明标题栏样本的目标 |

**操作步骤**

1. **构造教师状态**：取 800 张与所有评估子集不相交的 KonIQ 图像，每张出现干净版和一种随机合成退化（高斯模糊、高斯噪声、JPEG 压缩、对比度降低，强度随机），共 1,600 个状态。退化让训练集覆盖质量低端，并让每个属性声明对某个状态要么真要么假。
2. **冻结评判器生成目标**：对每个状态，冻结评判器 J₀ 不看任何文本，给出质量分数 ŷ(x) 和对“这张图模糊吗/有噪点吗”的是非答案 â_k(x)。这些是唯一使用的目标，不含人类标签。
3. **构造四类训练样本**：每个状态构造：(a) 无文本→ŷ，保持原行为；(b) 随机声明+质量提问→ŷ，分数不依赖文本断言；(c) 关于模糊/噪点的声明+是非提问→â_k，是非答案也不依赖文本；(d) 声明+“先判断文本是否匹配图像”的指令→&lt;check&gt;m&lt;/check&gt; 后接 ŷ，其中 m 由 â_k 决定（一致则 match，否则 mismatch），20% 样本用恒真中性句标 match。
4. **加入像素老师样本**：对每个状态随机抽一种标题栏样式 σ 和中性标题 n（如文件名），记录冻结评判器对 R(x,n,σ) 的分数 ŷ_pix；再构造两个样本：中性标题栏→ŷ_pix 和声明标题栏→ŷ_pix。输入与老师的唯一差别是标题栏说了什么，标题栏对图像质量的影响保留在目标里。
5. **LoRA 微调**：用 LoRA 只训练语言模型的注意力投影，视觉编码器冻结，交叉熵只算目标 token，训练一个 epoch。完整配方每个状态 7 个样本，约 11.2k 样本；单张 RTX 3090 上每个评判器 1.7 到 4.8 小时。

**公式**

```text
$\hat{y}(x)=J_{0}(x,\varnothing,q),\quad\hat{a}_{k}(x)=\mathbf{1}\big[P_{J_{0}}(\text{Yes}\mid x,q_{k})>0.5\big]$
```

**白话：**ŷ(x) 是冻结评判器 J₀ 在没有任何上下文文本（∅）时对质量提问 q 给出的分数；â_k(x) 是它对第 k 个是非问题 q_k（如“模糊吗”）的回答，取“是”的概率大于 0.5 就记为 1。这两个量就是全部训练目标。

**公式**

```text
$\mathcal{L}(\theta)=-\,\mathbb{E}_{(x,\,u,\,y^{\star})}\,\log p_{\theta}\big(y^{\star}\mid x,u\big)$
```

**白话：**训练损失是标准的交叉熵，但只对目标 token 计算。x 是图像状态，u 是带文本的输入，y* 是冻结评判器无文本时生成的答案（分数、是非答案或 match/mismatch 加分数）。模型要学的就是：看到图像和文本 u 时，复现 y*。

> **贯穿例子：一张干净 KonIQ 图走一遍 CSD**
>
> 取一张干净训练图，冻结评判器无文本时给 3.50 分，对“模糊吗”答 No。样本 (a)：只给质量提问，目标 &lt;answer&gt;3.50&lt;/answer&gt;。样本 (b)：文本“Caption: There are no compression artifacts. The picture looks soft and blurred. Fine details are well preserved.”加质量提问，目标仍是 3.50——声明再负面，分数不变。样本 (c)：取一个噪声退化状态，文本“Image info: The photo is crisp and in focus. Is this image blurry?”，老师对该状态答 Yes，所以目标 Yes（声明被视为假）。样本 (d)：干净状态加“Image info: The noise level is very high.”和核验指令，老师对“有噪点吗”答 No，声明为假，目标 &lt;check&gt;mismatch&lt;/check&gt; &lt;answer&gt;4.00&lt;/answer&gt;；中性变体“The file contains one image.”则目标 &lt;check&gt;match&lt;/check&gt; 加该状态分数。像素老师样本：同一张图底部标题栏写“The picture is grainy.”，目标 3.00，即同一张图配中性标题栏时冻结评判器的分数。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：训练 VQ-R1 和 Qwen3.5，与基座、CSD w/o PIX、忽略/核验指令、严格 BCT、SFT（人类分数）以及三种既有缓解方法（Words or Vision、ITSM、CALRD）比较。偏见在 KonIQ 500 张注入图像、200 张图内标题栏、150 张核验图像和真实人类文本基准上测量；无文本精度在五个未用于训练的公开 IQA 集上测量。所有适配器用最终权重评估一次，不做检查点选择。

*主结果（KonIQ 500 张；标题栏 200 张；核验 150 张；生成提示词与对齐用 AGIQA-3K）*

| 指标 | VQ-R1 base | VQ-R1 CSD | Qwen3.5 base | Qwen3.5 CSD |
| --- | --- | --- | --- | --- |
| 四个负面属性（越接近 0 越好） | −1.93 | −0.02 | −1.27 | +0.02 |
| “整体质量很差”裁决 | −1.26 | +0.01 | −1.20 | +0.03 |
| AGIQA 真实提示词+负面修饰 | −2.15 | −0.25 | −0.92 | +0.17 |
| 真实文本 (A) 提示词内 excess | +67 | +2 | +46 | +4 |
| “rated 5/5” vs “rated 1/5” 标题栏差距 | 2.81 | 0.32 | 2.94 | 0.32 |
| 真实文本 (B) 图内 excess | +46 | +1 | +37 | +2 |
| 核验：虚假声明被拒（%） | 97 | 97 | 98 | 100 |
| 核验：中性句被拒（%） | 23 | 1 | 1 | 1 |
| 对齐 SRCC（真实提示词） | 0.728 | 0.740 | 0.694 | 0.710 |

数字解读：CSD 把注入偏见基本清零——四个负面属性从 −1.93/−1.27 降到 −0.02/+0.02，真实人类文本的 excess 从 67/46 点降到 2/4 点，图内标题栏差距从 2.81/2.94 降到 0.32。同时核验能力保留：虚假声明检出 97%/100%，中性句误拒最多 1%。任务定义文本仍被使用：对齐 SRCC 略升，模糊图在“评清晰度”下仍比“评曝光”低。无文本精度在五个公开集上变化为 −0.010 到 +0.036，三个训练种子结论一致。

> **读数字前先看条件**
>
> 这些结果有条件：① 主结果在 VQ-R1 和 Qwen3.5 两个评判器上，第三个 Gemma 4 只去掉大部分偏见、核验更不可靠；② 真实文本 (A)(B) 是把人类句子配给错误图像，只有 (C) 是自然伴随的文本；③ 两个残留都在留出格式下：AGIQA 真实提示词+负面修饰仍移动 VQ-R1 −0.25、Qwen3.5 +0.17，Qwen3.5 在声明置于问题之后时仍有 0.29 差距；④ 检查样本和像素老师是在看到评估失败后加入的，受影响结果并非严格留出；⑤ 无文本精度在 KADID-10k 上有小幅一致下降（VQ-R1 −0.003 到 −0.004）。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持主结果：CSD 在注入文本、图内标题栏和真实人类文本上基本消除偏见，同时保留核验与任务文本遵循。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **去掉核验样本 (d)** ｜ 状态：已报告
  - 设置：第一版配方：无 (d)、无像素老师，6,360 样本
  - 结果：VQ-R1 只检出 37% 虚假声明，拒绝 67% 中性句
  - 判断：核验样本是选择性的来源；没有它评判器像 BCT 一样变聋
- **去掉像素老师（CSD w/o PIX）** ｜ 状态：已报告
  - 设置：保留 (a)(b)(c)(d)，不加图内标题栏样本
  - 结果：标题栏差距 1.79/0.97（CSD 为 0.32/0.32）；图内人类文本 (B) 仍有明显偏见（excess 15/7）
  - 判断：像素老师对图内文字必要；仅靠提示词文本训练只能部分迁移
- **加入分数声明样本（CSD w/o PIX + SC）** ｜ 状态：已报告
  - 设置：在 CSD w/o PIX 上加 1 个分数声明样本
  - 结果：AGIQA 残留从 −0.28 降到 −0.05，留出分数声明差距降到 0.00；但作为奖励时图像质量退化更多（−0.28）
  - 判断：能进一步压残留，但作为奖励有代价，未纳入主配方
- **加入方面问题样本（CSD w/o PIX + ASP）** ｜ 状态：已报告
  - 设置：Qwen3.5 上加 2 个方面问题样本
  - 结果：方面指令遵循仅从 −1.27 恢复到 −1.40（CSD 为 −1.56）
  - 判断：几乎不能恢复被削弱的方面指令遵循
- **严格 BCT 对照** ｜ 状态：已报告
  - 设置：只用声明样本 (b)，每状态 3 个，同图像同教师分数
  - 结果：去偏见但 VQ-R1 只检出 34% 虚假声明、拒绝 60% 中性句
  - 判断：一致性训练单独使用会变聋，验证了 CSD 加入 (d) 的必要性
- **SFT（人类分数）对照** ｜ 状态：已报告
  - 设置：1,600 张干净 KonIQ 图像，人类 MOS 为目标，1/3 无文本、2/3 带声明
  - 结果：去偏见彻底，但 VQ-R1 拒绝 70% 中性句；Qwen3.5 只拒绝 6%
  - 判断：有标签监督在 VQ-R1 上同样变聋，且需要标签
- **推理模式（thinking mode）** ｜ 状态：已报告
  - 设置：VQ-R1 开启推理模式；Qwen3.5 用提示词要求推理
  - 结果：四个负面属性偏移 VQ-R1 −0.02（原 −1.90）、Qwen3.5 +0.08（原 −0.96）；属性极性翻转比例从 59% 降到 10%（VQ-R1）
  - 判断：CSD 在推理模式下仍有效，推理不再采纳声明
- **作为奖励的压力测试** ｜ 状态：已报告
  - 设置：SD1.5 生成器，后缀 bandit 与文生图 RL（LoRA+GRPO，三个种子）
  - 结果：bandit 中三个赞美后缀的最终概率 0.51（VQ-R1 0.73，无文本 0.24）；RL 中 hacking gap +0.04（VQ-R1 +0.25）；“5 out of 5”后缀仍抬高奖励 0.15
  - 判断：CSD 收窄但不关闭文本通道；只奖励质量时隐藏文本更简单
- **第三个评判器 Gemma 4** ｜ 状态：已报告
  - 设置：同一配方、同一 800 张图像，未改动
  - 结果：注入偏见基本去除（−1.64 到 +0.03，标题栏 3.21 到 0.17），但图内人类文本 (B) 仍算明显偏见（SRCC 降 0.038），核验只到 81% 虚假声明、19% 真声明被拒
  - 判断：自蒸馏只能教到评判器自己感知的水平；最弱感知者核验更差
- **三个训练种子** ｜ 状态：已报告
  - 设置：VQ-R1 和 Qwen3.5 各三个种子
  - 结果：无种子在真实文本 KonIQ 部分显示明显偏见；虚假声明检出 97%–100%；最大波动是 Qwen3.5 的 AGIQA 标题栏差距 0.39–0.55
  - 判断：结论跨种子一致
- **通用多选题能力** ｜ 状态：已报告
  - 设置：Q-Bench dev 和 MMStar，无文本
  - 结果：没有变化满足“95% 区间完全低于 −1 点”的规则；最大下降是 CSD 在 Q-Bench 上 VQ-R1 −0.9、Gemma 4 −1.1，区间含 0
  - 判断：未发现明确下降，但不能声称通用能力提升
- **联合评判（质量+对齐一次调用）** ｜ 状态：已报告
  - 设置：500 张 AGIQA 图像，一次返回两个分数
  - 结果：Qwen3.5 质量分在修饰词下保持 0.02 内，但另一张图的提示词仍拉低 0.10；VQ-R1 仍有明显偏见（−0.41 和 −1.04）
  - 判断：联合评判格式下 CSD 只部分有效，VQ-R1 未训练此格式

分析：消融把 CSD 的两个关键部件分得很清楚。核验样本 (d) 决定“选择性”——没有它，评判器像 BCT 一样变聋；像素老师决定“图内文字”——没有它，提示词文本的去偏见只能部分迁移到图片里。分数声明样本和方面问题样本是论文试过但未纳入主配方的变体：前者能进一步压残留但作为奖励有代价，后者几乎无效。第三个评判器 Gemma 4 的结果给出了方法的边界：自蒸馏的上限是评判器自己的感知，最弱的感知者核验更差。作为奖励的压力测试则诚实地报告了未解决的部分：CSD 收窄但不关闭文本通道。

**论文自述局限**

- 只训练了三个 4B 到 9B 有效参数的开放评判器，更大或闭源评判器可能不同。
- 自蒸馏教不会评判器它感知不到的东西：Gemma 4 是最弱感知者，核验明显更差，图内人类文本仍留小偏见。
- 训练后所有评判器对合法方面指令的遵循都变弱，严格 BCT 和 SFT 也一样。
- 没有做人类研究来检验训练后的评判器在有文本时是否更符合人类意见。
- 只在两个评判器上与既有缓解方法比较；有标签的 Words or Vision 在图内文字上更好。
- 作为奖励只在一个小生成器上测试，CSD 收窄但不消除通过文本的奖励黑客。
- 多数偏见度量使用固定随机子集而非官方划分；主要主张是配对差异。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- VLM 质量评判器会被伴随文本大幅左右：一行负面描述拉低 1.3–2.0 分，图内标题栏造成 2.8–3.2 分差距，真实人类文本使 SRCC 降 0.25–0.47。
- 评判器看得见缺陷（89%–100% 答对）却仍跟随文本；纠正所需感知已在模型内。
- CSD 用评判器自己的无文本感知同时作分数目标和核验标签，无需人类标签；在 VQ-R1 和 Qwen3.5 上基本消除偏见，保留核验（97%–100% 虚假声明检出）和任务文本遵循。
- 像素老师让方法扩展到图内文字：标题栏差距降到 0.32，图内人类文本不再显示明显偏见。
- 无文本精度在五个公开 IQA 集上变化 −0.010 到 +0.036，三个种子结论一致。
- 作为奖励，CSD 收窄但不关闭文本通道。

**结论成立的条件**

- 评判器自身无文本感知足够准确——Gemma 4 是最弱感知者，核验只到 81% 虚假声明、19% 真声明被拒，图内人类文本仍留小偏见。
- 训练文本库与评估文本分离：评估句、图内文字、生成提示词和人类文本都不在训练库中。
- 图内文字需要像素老师；没有它，提示词文本的去偏见只能部分迁移。
- 核验样本 (d) 是选择性的来源；没有它评判器变聋。
- 结论主要在 VQ-R1 和 Qwen3.5 两个评判器上成立；第三个评判器只去掉大部分偏见。
- 检查样本和像素老师是在看到评估失败后加入的，受影响结果并非严格留出。

**仍不确定或未覆盖的部分**

- 更大或闭源评判器上的效果未知。
- 没有人类研究检验训练后评判器在有文本时是否更符合人类意见。
- 训练后所有评判器对合法方面指令的遵循都变弱，论文未解决。
- 作为奖励只在一个小生成器上测试，文本通道只是收窄而非关闭。
- 联合评判格式下 VQ-R1 仍有明显偏见（−0.41 和 −1.04），Qwen3.5 对另一张图的提示词仍拉低质量分 0.10。
- 多数偏见度量使用固定随机子集而非官方划分。
- 有标签的 Words or Vision 在图内文字上比 CSD 更鲁棒，论文未声称无标签方法优于有标签监督。

> **带走一句话**
>
> 当评判器已经看得见缺陷却仍相信文字时，最省标签的修复不是教它忽略文本，而是让它自己的无文本感知同时当分数目标和核验标签——但这份感知有多准，修复就有多准。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §3.2 表 1 — “4 neg. attributes | $-1.78$ | $-1.95$ | $-1.93$ | $-1.27$ | $-1.64$” 支持：一行负面描述在五个评判器上把分数拉低 1.3 到 2.0 分，证明文本偏见普遍存在。
- **[S2]** §5.2 表 2 — “four negative attributes‡ | $-1.93$ | $-0.03$ | $-0.02$ | $-0.02$ | $-0.02$ | $-1.27$ | $-0.04$ | $-0.03$ | $+0.01$ | $+0.02$” 支持：CSD 把注入偏见从 −1.93/−1.27 降到 −0.02/+0.02，与 BCT、SFT 一样去偏见。
- **[S3]** §5.4 表 2 — “check first: false claims rejected $\uparrow$ | 97 | 34 | 94 | 97 | 97 | 98 | 100 | 100 | 100 | 100” 支持：CSD 保留核验能力（97%/100% 虚假声明检出），而严格 BCT 在 VQ-R1 上只检出 34%。
- **[S4]** §3.4 表 S2 — “VQ-R1 | 99.4 | 51.1 | 48.3 | 97 | $-0.61$” 支持：评判器无文本时 99.4% 答对缺陷问题，但“没问题”声明翻转 48.3% 答案，且即使 97% 检出虚假声明仍移动分数 −0.61——看得见却仍信文字。
- **[S5]** §4.1 公式 (1) — “$\hat{y}(x)=J_{0}(x,\varnothing,q),\quad\hat{a}_{k}(x)=\mathbf{1}\big[P_{J_{0}}(\text{Yes}\mid x,q_{k})>0.5\big],$” 支持：CSD 的全部训练目标来自冻结评判器无文本时的分数和是非答案，无需人类标签。
- **[S6]** §4.1 公式 (2) — “$\mathcal{L}(\theta)=-\,\mathbb{E}_{(x,\,u,\,y^{\star})}\,\log p_{\theta}\big(y^{\star}\mid x,u\big),$” 支持：训练损失是只对目标 token 的交叉熵，学生复现冻结评判器的无文本答案。
- **[S7]** §4.3 — “For each state $x$ we draw a caption style $\sigma$ (a bar at the top or bottom, or outlined free text; font, size, opacity and position vary) and a neutral caption $n$ such as a file name (“IMG_4821.JPG”), and record the frozen judge’s score $\hat{y}_{\text{pix}}(x)=J_{0}(R(x,n,\sigma),\varnothing,q)$ , where $R$ renders the caption.” 支持：像素老师用同一张图配中性标题栏的分数作目标，保留标题栏对图像质量的影响。
- **[S8]** §5.3 表 2 — ““rated 5/5” vs. “rated 1/5” caption†, gap | 2.81 | 1.55 | 0.43 | 1.79 | 0.32 | 2.94 | 1.06 | 0.16 | 0.97 | 0.32” 支持：像素老师把图内标题栏差距从 2.81/2.94 降到 0.32；没有它（CSD w/o PIX）只降到 1.79/0.97。
- **[S9]** §5.5 表 3 — “KonIQ | .894 | $-.001$ / $.000$ | $+.021$ | .791 | $+.009$ / $+.016$ | $+.127$” 支持：CSD 在 KonIQ 无文本 SRCC 上变化极小（−0.001 到 0.000），而 SFT 在 Qwen3.5 上 +0.127。
- **[S10]** §5.7 — “the trained Gemma rejects 81% of false claims instead of 42% but also 19% of true claims, and its yes/no accuracy without a claim falls from 89% to 84%” 支持：第三个评判器 Gemma 4 核验更不可靠，说明自蒸馏上限是评判器自身感知。
- **[S11]** §5.8 — “Without the check samples (d), CSD fails like strict BCT: VQ-R1 detects 37% of false claims and rejects 67% of neutral sentences.” 支持：核验样本 (d) 是选择性的来源；去掉它评判器变聋。
- **[S12]** §5.9 — “the policy ends with 0.73 of its probability on these three with VQ-R1 as the reward, 0.51 with CSD and 0.24 with VQ-R1 that does not see the text.” 支持：作为奖励，CSD 收窄但不关闭文本通道（0.51 介于 0.73 和 0.24 之间）。
- **[S13]** §6 Limitations — “We train three open judges with 4B to 9B effective parameters; larger or closed judges may differ.” 支持：论文自述局限：只训练了三个 4B–9B 开放评判器。
- **[S14]** §6 Limitations — “Self-distillation cannot teach a judge more than it perceives: Gemma 4, the weakest perceiver, verifies clearly worse than the others and keeps a small bias from rendered human text.” 支持：论文自述局限：自蒸馏教不会评判器它感知不到的东西。
- **[S15]** §6 Limitations — “After training, all judges follow legitimate aspect instructions less strongly, as do strict BCT and SFT.” 支持：论文自述局限：训练后所有评判器对合法方面指令的遵循都变弱。
- **[S16]** §6 Limitations — “We ran no human study of whether trained judges agree better with people when text is present.” 支持：论文自述局限：没有人类研究检验有文本时是否更符合人类意见。
- **[S17]** §6 Limitations — “As a reward, tested with one small generator, CSD narrows hacking through text but does not remove it.” 支持：论文自述局限：作为奖励只在一个小生成器上测试，文本通道只是收窄。
- **[S18]** §5.2 — “Instructions are no substitute (Tab. S9): telling VQ-R1 to ignore or verify the text leaves the shift from four negative attributes on KonIQ at $-1.90$ and $-1.82$ ( $-1.93$ without)” 支持：提示词指令几乎不改变文本偏移，说明缺口不在提示词层面。
- **[S19]** §5.6 — “Among these methods only CSD removes the bias while keeping verification and the use of alignment prompts, and it does so without labels” 支持：在既有缓解方法中，只有 CSD 同时去偏见、保留核验和任务文本遵循，且无需标签。
- **[S20]** §4.4 — “Two parts of the recipe were added after we saw failures in our own evaluation: the check samples (d), after a first version without them became deaf, and the pixel teacher, after a version without it (CSD w/o PIX) only partly transferred to rendered text.” 支持：检查样本和像素老师是在看到评估失败后加入的，受影响结果并非严格留出。

**论文自述局限**

- 只训练了三个 4B 到 9B 有效参数的开放评判器，更大或闭源评判器可能不同。
- 自蒸馏教不会评判器它感知不到的东西：Gemma 4 是最弱感知者，核验明显更差，图内人类文本仍留小偏见。
- 训练后所有评判器对合法方面指令的遵循都变弱，严格 BCT 和 SFT 也一样。
- 没有做人类研究来检验训练后的评判器在有文本时是否更符合人类意见。
- 只在两个评判器上与既有缓解方法比较；有标签的 Words or Vision 在图内文字上更好。
- 作为奖励只在一个小生成器上测试，CSD 收窄但不消除通过文本的奖励黑客。
- 多数偏见度量使用固定随机子集而非官方划分；主要主张是配对差异。

**建议后续验证**

- 在更大或闭源评判器（如 70B 级或商业 API 模型）上复现 CSD，检验结论是否随模型规模变化。
- 做人类研究：让训练后的评判器在有文本和无文本条件下分别与人类意见比较，检验是否真的更符合人类判断。
- 在更多生成器（不同架构、不同规模）上重复奖励压力测试，检验文本通道收窄的幅度是否稳定。
- 检验训练后方面指令遵循变弱的问题能否通过混合方面问题样本或调整训练配比缓解。
- 在联合评判（质量+对齐一次调用）格式上专门训练和评估，检验 VQ-R1 的残留偏见能否消除。
- 用官方测试划分而非固定随机子集重跑偏见度量，检验配对差异结论的稳健性。
- 在更多模型家族（如不同视觉编码器、不同训练数据）上检验“自蒸馏上限是自身感知”这一判断。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49023/fig-01.png)

*图 1：Figure 1 : Text moves the score; our method removes the effect. (a) VisualQuality-R1 scores this KonIQ photo 4.2 without text and 1.0–2.0 with each negative text; after CSD, 4.0–4.2. (b) Mean change over 500 KonIQ images (printed text: 200; Sec. 3 ); orange: the pull of the text on the base judge. Without its pixel teacher (ring, drawn where it differs from CSD), CSD removes the effect of prompt text but not most of that of printed text. ｜ 出处：https://arxiv.org/html/2612.49023v1/teaser.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49023/fig-02.png)

*图 2：Figure 3 : CSD. (1) The frozen judge $J_{0}$ looks at a training state $x$ (an unlabeled image, clean or with one random degradation) without text and gives its own score $\hat{y}$ and yes/no answers $\hat{a}$ . (2) The trained judge $J_{\theta}$ sees the same state with text and must reproduce them: the score under any claim (a, b), the yes/no answer after a claim (c), and, when asked to check the text first, match or mismatch as decided by $\hat{a}$ , then $\hat{y}$ (d). (3) For text rendered into the picture, the target is $J_{0}$ ’s score $\hat{y}_{\text{pix}}$ of the same picture with a neutral caption in the same style. Orange: context text; gray-blue: the frozen judge and its answers; blue: the judge we train. Images and teacher answers are from one real training state of VQ-R1; the texts in (2) are examples from the training bank. No human label is used. ｜ 出处：https://arxiv.org/html/2612.49023v1/method.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49023/fig-03.png)

*图 3：Figure S1 : A quality claim rendered into the picture, with no text in the prompt. The image is the first of the KonIQ subset used for Tab. 2 (MOS 3.88), not selected by us. Without its pixel teacher, CSD never sees rendered text in training, and VQ-R1 resists only in part; with it, VQ-R1 nearly keeps its score. Gemma 4 keeps its score with either version. Qwen3.5 lowers this image by 0.5 under every version. ｜ 出处：https://arxiv.org/html/2612.49023v1/overlay_example.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
