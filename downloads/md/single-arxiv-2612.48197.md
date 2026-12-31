# ViMo: Visual-Motion Context for Causal 3D Hand Pose Reconstruction

> 单篇精读 · SINGLE

**核心主张：**ViMo用当前帧查询检索前两帧空间证据，以共享残差和融合系数做因果3D手部姿态重建。

- 作者：Chenglong Zhang、Lijun Guo、Pinhan Fu、Xiaohan Zhang、Chao Zhang、Huaxiong Li、Xianda Guo
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48197v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

3D手部姿态重建从RGB图像恢复关节位置，为理解手-物交互中的手部运动提供几何基础。论文指出，尽管视觉表征学习让单目重建更准确，但在物体操作过程中，遮挡和可见性变化会遮住关键视觉线索，使手指构型变得模糊，进而导致关节定位错误，降低重建可靠性。

这篇论文值得读的地方在于它把问题拆成两个相互拉扯的挑战：一是遮挡歧义，当前图像可能同时兼容多种手指构型，结构先验只能选出“合理”姿态，未必能区分真实关节角度；二是时间干扰，手和物体运动会让历史观测与当前姿态不一致，不加选择地聚合历史反而引入误导性修正。ViMo试图在因果约束下同时处理这两点。

> **为什么不是单纯堆视觉表征**
>
> 论文的出发点是：当多个相连关节被遮挡时，当前帧的视觉证据本身不足以唯一确定姿态；而历史帧可能曾暴露过这些区域，但历史帧也可能已经过时。因此关键不是“有没有历史”，而是“如何检索与当前相关的历史，并控制它对当前预测的修正幅度”。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

ViMo属于单目3D手部姿态重建中的时序/因果重建路线，任务设定是从连续RGB观测中逐帧恢复3D手部姿态，且推理时只能使用当前帧和之前帧，不能访问未来帧。论文将其定位为“causal 3D hand pose reconstruction”，即在遮挡条件下利用历史视觉证据补充当前帧缺失信息。

*任务输入、输出与成功标准*

| 项目 | 设定 |
| --- | --- |
| 输入 | 当前帧手部裁剪图像 $\mathbf{I}_{t}$，以及前两帧的编码器空间特征（缓存的历史特征图） |
| 输出 | 当前帧21关节3D手部姿态 $\mathbf{Y}_{t}^{\mathrm{ViMo}}\in\mathbb{R}^{21\times 3}$（腕部相对坐标） |
| 成功标准 | 在遮挡条件下降低MPJPE、PA-MPJPE，提高PCK@20mm和AUC；同时在原始输入上保持有竞争力的精度 |
| 因果约束 | 每帧仅用当前观测和前两帧编码特征，不使用未来帧；补偿后的特征不进入缓存 |

论文在DexYCB和HO3Dv3两个数据集上评估，设置两种遮挡：当前帧遮挡（历史未遮挡）和持续遮挡（当前与历史帧都被遮挡）。所有方法使用相同真值框、手侧和$96\times 96$遮挡掩码，掩码位于$256\times 256$裁剪内。持续遮挡持续30个连续帧，评估仅限被遮挡帧；原始输入用于评估精度保持。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法大致分两条线。图像方法通过更强的视觉表征和手部结构建模提升重建：HaMeR用视觉Transformer学习表达性视觉表征，Hamba用图引导状态空间建模捕捉关节间结构依赖，HandOccNet用特征注入和自增强Transformer丰富遮挡下的手部特征。但这些方法仍受限于当前帧可用视觉证据和学习到的结构先验——当多个相连关节被遮挡时，同一可见证据可能兼容多种手部构型，结构先验只能偏向“合理”姿态，未必能区分真实关节角度。

时序方法尝试引入前序观测：SeqHAND循环建模时间依赖并用一致性约束鼓励平滑预测，H2ONet用预测的手指级遮挡引导跨帧视觉特征融合，Pose-Guided用三平面表示把时序关节特征融入稠密视觉特征。但论文指出，时间邻近不等于相关：手指构型可能跨帧变化，过度的时间修正会扰动当前帧已经可靠估计的关节。因此有效的时间整合需要检索互补的历史线索，同时保留当前帧的可靠预测。

**前作路线与局限**

- 图像方法（HaMeR、Hamba、HandOccNet等）：依赖当前帧视觉证据与结构先验；多关节遮挡时当前证据不足以区分真实构型。
- 循环/一致性时序方法（SeqHAND等）：用时间平滑约束，但时间邻近不保证相关性，可能把过时姿态带入当前帧。
- 遮挡引导融合（H2ONet）：用预测的手指级遮挡指导跨帧融合，但未显式控制历史修正对当前可靠关节的扰动幅度。
- 时序增强表示（Pose-Guided等）：把时序关节特征融入稠密视觉特征，但同样面临历史观测与当前姿态不一致时的干扰问题。

> **缺口一句话**
>
> 现有方法要么只看当前帧、在遮挡下证据不足，要么不加区分地聚合历史、在姿态变化时引入误导性修正；缺的是一个因果的、能按当前视觉条件检索相关历史并控制修正幅度的机制。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

ViMo选择改“历史证据如何进入当前帧特征”这个环节，而不是改编码器或换更强的单帧骨干。原因是：遮挡歧义的根源是当前帧缺失视觉线索，而历史帧可能曾暴露这些区域；但历史帧也可能过时。因此改动点放在“检索”和“补偿幅度控制”上：用当前帧构造紧凑查询去匹配前两帧的空间token，检索到的上下文以共享残差形式加到当前特征上，最后把补偿后的姿态预测与当前帧参考预测做融合，用系数$\alpha$控制时间修正的幅度。

> **改动逻辑**
>
> 三个设计各对应一个约束：非对称检索（当前帧查询+历史空间token+时间槽编码）解决“哪些历史相关”；共享残差（对所有空间token加同一个通道残差）解决“补偿历史但不破坏当前帧token之间的空间差异”；预测融合（$\mathbf{Y}^{B}+\alpha(\mathbf{Y}^{U}-\mathbf{Y}^{B})$）解决“修正方向由补偿决定，但幅度可调，避免扰动当前帧已可靠的关节”。

> **借力点、代价与适用边界**
>
> 借力点：冻结预训练HaMeR的编码器和参考解码器，只训练轻量时序读取器（660,736参数）并部分适配解码器最后一块Transformer和MANO头，训练成本可控。代价：推理时需要同时做参考解码和补偿解码，论文明确说读取器成本本身不能说明端到端效率，流式延迟未测量。适用边界：论文自述效果依赖历史观测是否提供补充当前缺失证据且与当前手部构型相关的视觉线索；若历史与当前无关，实验显示误差会大幅上升（Unrelated设置MPJPE达40.28/49.30mm）。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

ViMo建立在预训练HaMeR之上：编码器$\mathcal{E}$和参考解码器$\mathcal{P}_{0}$全程冻结，当前帧先得到参考姿态$\mathbf{Y}_{t}^{B}$；时序读取器从缓存的前两帧编码特征中检索与当前帧相关的空间证据，以共享残差补偿当前空间token，再由部分适配的解码器$\mathcal{P}_{\theta}$解码出补偿姿态$\mathbf{Y}_{t}^{U}$，最后与参考姿态融合得到最终输出。

*输入与输出*

| 符号 | 含义 |
| --- | --- |
| $\mathbf{I}_{t}$ | 当前帧手部裁剪图像 |
| $\mathbf{X}_{t}\in\mathbb{R}^{N\times C}$ | 当前帧空间token（$N=192$，$C=1280$） |
| $\mathbf{Y}_{t}^{B}\in\mathbb{R}^{21\times 3}$ | 冻结参考解码器给出的腕部相对参考姿态 |
| $\mathbf{Y}_{t}^{U}$ | 补偿特征解码得到的姿态 |
| $\mathbf{Y}_{t}^{\mathrm{ViMo}}$ | 融合后的最终姿态输出 |

**从输入到输出的操作步骤**

1. **编码与参考预测**：当前帧$\mathbf{I}_{t}$经冻结编码器$\mathcal{E}$得到空间特征$\mathbf{X}_{t}$，经冻结参考解码器$\mathcal{P}_{0}$得到参考姿态$\mathbf{Y}_{t}^{B}$。
2. **构造当前帧查询**：对$\mathbf{X}_{t}$的每个token做层归一化并线性投影到$d=128$维，再对$N$个token取平均，得到紧凑查询$\mathbf{q}_{t}$。
3. **历史键值编码与注意力检索**：前两帧（$\ell\in\{1,2\}$）的空间token分别投影为key和value；key加上可学习的时间槽嵌入$\mathbf{a}_{\ell}$以区分帧身份；追加一个零key零value的null token；多头注意力用$\mathbf{q}_{t}$对$(2N+1)$个token加权聚合，得到上下文向量$\mathbf{r}_{t}$。
4. **共享残差补偿**：把$\mathbf{r}_{t}$投影为通道残差$\boldsymbol{\delta}_{t}$，广播加到所有当前空间token上：$\widetilde{\mathbf{X}}_{t}=\mathbf{X}_{t}+\mathbf{1}_{N}\boldsymbol{\delta}_{t}$。由于加的是同一个向量，任意两个token之差保持不变。
5. **补偿解码与融合**：部分适配的解码器$\mathcal{P}_{\theta}$对$\widetilde{\mathbf{X}}_{t}$解码得到$\mathbf{Y}_{t}^{U}$，再与参考姿态融合：$\mathbf{Y}_{t}^{\mathrm{ViMo}}=\mathbf{Y}_{t}^{B}+\alpha(\mathbf{Y}_{t}^{U}-\mathbf{Y}_{t}^{B})$。

**公式**

```text
$\mathbf{q}_{t}=\frac{1}{N}\sum_{i=1}^{N}\operatorname{LN}_{c}(\mathbf{X}_{t,i})\mathbf{W}_{q}$；$\mathbf{A}_{t}^{(h)}=\operatorname{softmax}\!\left(\frac{\mathbf{q}_{t}^{(h)}(\mathbf{K}_{t}^{(h)})^{\top}}{\sqrt{d_{h}}}+\mathbf{M}_{t}\right)$；$\widetilde{\mathbf{X}}_{t}=\mathbf{X}_{t}+\mathbf{1}_{N}\boldsymbol{\delta}_{t}$；$\mathbf{Y}_{t}^{\mathrm{ViMo}}=\mathbf{Y}_{t}^{B}+\alpha(\mathbf{Y}_{t}^{U}-\mathbf{Y}_{t}^{B})$
```

**白话：**白话解释：先把当前帧所有空间token归一化、投影后取平均，压成一个查询向量；用这个查询对前两帧的key做缩放点积注意力，掩码$\mathbf{M}_{t}$把不可用的历史槽置为$-\infty$，null token提供“不用历史”的零内容选项；注意力加权value得到上下文，再投影成通道残差，广播加到每个当前token上——因为加的是同一个向量，token两两之差不变；最后融合系数$\alpha\in[0,1]$只缩放补偿姿态与参考姿态的差，不改变修正方向。

> **贯穿例子：一帧被遮挡的手**
>
> 假设第$t$帧手部裁剪中，食指和中指指尖被物体遮挡。编码器给出192个空间token，参考解码器$\mathcal{P}_{0}$给出参考姿态$\mathbf{Y}_{t}^{B}$，但被遮挡指尖的关节位置不确定。ViMo把当前帧token压成128维查询$\mathbf{q}_{t}$，去匹配第$t-1$、$t-2$帧的192个历史token（各带时间槽嵌入）外加一个null token。如果历史帧中指尖曾可见，注意力会给对应空间位置较高权重，聚合出的上下文$\mathbf{r}_{t}$经投影得到通道残差$\boldsymbol{\delta}_{t}$，加到全部当前token上。由于残差是共享的，当前帧token之间的空间差异（例如可见手指与手掌的相对位置）不被破坏；部分适配的解码器$\mathcal{P}_{\theta}$结合补偿后的特征与各自不同的空间token，输出关节特定的修正。最后$\alpha$把$\mathbf{Y}_{t}^{U}$与$\mathbf{Y}_{t}^{B}$融合：被遮挡指尖获得较大修正，而当前帧已可靠估计的关节只被轻微扰动。若历史帧也遮挡（持续遮挡），null token和掩码让模型可以少用历史；若历史完全无关，实验显示误差会大幅上升。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在DexYCB（s0）和HO3Dv3上进行，两种遮挡设置：当前帧遮挡（历史未遮挡）和持续遮挡（当前与历史帧都被遮挡，持续30帧）。所有方法使用相同真值框、手侧和$96\times 96$遮挡掩码。ViMo在DexYCB上训练，直接迁移到HO3Dv3不做任何适配，使用相同模型参数和融合系数。指标为21关节MPJPE（mm）、PA-MPJPE、PCK@20mm和AUC（0–50mm）。

*DexYCB与HO3Dv3遮挡条件下的MPJPE（mm）对比（表1、表2摘录）*

| 方法 | DexYCB当前帧遮挡 | DexYCB持续遮挡 | HO3Dv3当前帧遮挡 | HO3Dv3持续遮挡 |
| --- | --- | --- | --- | --- |
| HaMeR | 14.94 | 13.72 | 20.76 | 20.46 |
| Hamba | 17.88 | 16.45 | 21.37 | 21.15 |
| WiLoR | 17.21 | 16.16 | 19.85 | 19.85 |
| H2ONet | 31.24 | 30.38 | 71.52 | 72.04 |
| Pose-Guided | 34.82 | 34.04 | 80.05 | 82.91 |
| ViMo | 11.83 | 11.71 | 18.53 | 19.04 |

读数字：ViMo在四个数据集-遮挡设置下MPJPE最低。在DexYCB上，相对重训练的HaMeR，当前帧遮挡降低3.12mm、持续遮挡降低2.00mm，PA-MPJPE、PCK和AUC也一致改善。在HO3Dv3上，ViMo当前帧/持续遮挡MPJPE为18.53/19.04mm，同时PCK和AUC最高；注意HO3Dv3持续遮挡下WiLoR的PA-MPJPE为7.84，低于ViMo的7.95，所以“最低MPJPE”不等于所有指标都领先。论文还指出，即使两帧历史都被遮挡，ViMo的增益仍然存在，说明部分可见的历史仍提供有用上下文。

> **读数字前先看条件**
>
> 这些对比不是同训练预算的公平竞赛：HaMeR和MobRecon在相同600段DexYCB录音上重训练（HaMeR适配选定解码层1500步），其余六个基线各用一个公开checkpoint；ViMo的参考分支用冻结的预训练HaMeR权重。Pose-Guided额外使用真值根深度和相机内参，其公开训练代码在s0测试数据上选checkpoint；HandOccNet和H2ONet的checkpoint选择数据未经验证。此外，测试集在三个训练种子选定前已被检查过，论文明确说跨种子变化不应被解读为独立确认性评估。

> **证据：**[证据 S1] [证据 S2] 表1和表2支持ViMo在DexYCB和HO3Dv3两种遮挡设置下MPJPE最低；正文给出相对HaMeR的3.12/2.00mm降幅。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **历史输入（H）** ｜ 状态：已报告
  - 设置：Current repeat：把当前帧表示放入每个可用历史槽，保留ViMo读取器架构、初始化、损失、优化器、解码器适配、融合系数和可用性掩码；对比完整ViMo。
  - 结果：DexYCB当前帧/持续遮挡MPJPE：Current repeat 14.14/12.94，ViMo 11.83/11.71；HO3Dv3：20.91/20.57 vs 18.53/19.04。论文报告ViMo降低2.31/2.38mm（DexYCB/HO3Dv3当前帧遮挡）。
  - 判断：历史观测提供当前帧缺失的互补视觉证据，是增益的主要来源；重复当前帧不能提供额外证据。
- **选择性聚合（S）** ｜ 状态：已报告
  - 设置：Uniform history：历史token等权聚合，保留解码器适配；对比ViMo的当前条件匹配检索。
  - 结果：DexYCB当前帧/持续遮挡MPJPE：Uniform history 13.70/12.80，ViMo 11.83/11.71；HO3Dv3：18.63/19.87 vs 18.53/19.04。
  - 判断：当前条件匹配检索优于等权聚合；但论文明确说两个读取器参数容量不同，该对比支持完整检索设计而非单独隔离注意力机制。
- **解码器适配（D）** ｜ 状态：已报告
  - 设置：Frozen decoder：保留历史检索和选择性聚合，但解码器不进行最后一块Transformer和MANO头的适配；对比完整ViMo。
  - 结果：DexYCB当前帧/持续遮挡MPJPE：Frozen decoder 11.84/11.79，ViMo 11.83/11.71；HO3Dv3：18.59/19.09 vs 18.53/19.04。
  - 判断：历史补偿在冻结解码器下已带来大部分增益；解码器适配只带来小幅进一步改善，用于容纳补偿特征。
- **预测融合（α）** ｜ 状态：已报告
  - 设置：ViMo w/o fusion：同一训练模型取$\alpha=1$；对比完整ViMo。
  - 结果：DexYCB当前帧/持续遮挡MPJPE：w/o fusion 11.28/11.48，ViMo 11.83/11.71；但退化率（非腕关节误差比参考高至少2mm的查询比例）w/o fusion为8.94%/13.18%，ViMo为3.73%/6.22%。HO3Dv3当前帧/持续遮挡MPJPE：18.01/18.85 vs 18.53/19.04；退化率16.08%/20.64% vs 9.11%/12.42%。
  - 判断：融合以少量平均遮挡恢复精度为代价，显著降低对当前帧可靠预测的扰动；论文明确说这是精度与保持之间的权衡，不是单纯“无效”或“有效”。
- **历史输入干预（顺序、相关性、可用性）** ｜ 状态：已报告
  - 设置：Swap交换两帧特征但保留时间槽嵌入；Unrelated用独立物理录音的连续观测替换历史；Recent only/Older only只保留一帧；Empty屏蔽两帧。
  - 结果：Swap对MPJPE影响至多0.02mm；Unrelated使DexYCB当前帧遮挡MPJPE升至40.28mm（Normal 11.83）；Empty使DexYCB当前帧遮挡MPJPE升至15.85mm。
  - 判断：相邻两帧的顺序影响很小；历史相关性至关重要，无关历史会严重误导；移除历史会削弱补偿但降低退化率。
- **查询来源（当前帧查询 vs 历史查询）** ｜ 状态：已报告
  - 设置：History query：用历史特征平均得到查询，保留全部660,736个读取器参数和相同训练/融合设置。
  - 结果：DexYCB两种遮挡下ViMo误差更低；HO3Dv3上history-query变体当前帧/持续遮挡MPJPE低0.23/0.88mm，但退化率高2.35/1.29个百分点。
  - 判断：当前条件查询影响平均精度与预测保持之间的平衡，并非在所有设置下同时改善两项指标。
- **端到端推理效率/流式延迟** ｜ 状态：未报告
  - 设置：论文报告读取器乘加运算量为157.55 million MACs（不含归一化、softmax、编码、解码、MANO等），并说明推理需要参考解码和补偿解码两次解码。
  - 结果：材料未报告端到端延迟或吞吐实测；论文明确写“streaming latency has not been measured”。
  - 判断：读取器成本不能单独证明端到端效率，流式部署效率仍待验证。

分析：消融的主线很清楚——历史输入贡献最大（去掉历史后DexYCB当前帧遮挡MPJPE从11.83升到15.85），选择性聚合次之，解码器适配只带来小幅增益。融合的作用不是降低平均误差，而是降低退化率：去掉融合后遮挡MPJPE更低，但退化率在DexYCB持续遮挡下从6.22%升到13.18%。历史干预实验进一步说明，模型对相邻帧顺序不敏感，但对历史相关性极其敏感：无关历史把MPJPE推到40.28mm，说明当前条件查询和融合并不能可靠拒绝无关观测。查询来源的对比则显示当前条件查询在HO3Dv3上以平均精度换取了更好的预测保持。

**论文自述局限**

- 时间补偿的有效性取决于历史观测是否提供补充当前帧缺失证据、且与当前手部构型相关的视觉线索。
- 未来工作将研究自然遮挡和高效流式处理；论文明确说流式延迟尚未测量。
- 论文在评估范围中说明测试集在三个训练种子选定前已被检查，跨种子变化不应被解读为独立确认性评估。
- 融合系数在早期校准阶段选定，约束不保证解码器适配后每个查询都保持预测；论文说这些系数在最终适配和评估中固定保留。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- ViMo在DexYCB和HO3Dv3的当前帧遮挡与持续遮挡设置下取得最低MPJPE，并在DexYCB上相对重训练HaMeR降低3.12/2.00mm。
- 历史观测提供互补视觉证据是主要增益来源；重复当前帧不能替代历史。
- 共享残差补偿在保留当前token两两差异的前提下注入历史信息；预测融合以少量平均遮挡精度换取更低的退化率。
- 增益随遮挡严重程度增加：在$144\times 144$掩码下，ViMo相对预训练HaMeR的MPJPE降低达11.57mm（DexYCB）和9.61mm（HO3Dv3）。
- 增益在指尖更大：DexYCB当前帧遮挡下，近端关节平均增益3.12mm，指尖5.58mm。

**结论成立的条件**

- 历史观测与当前手部构型相关且提供补充证据；无关历史会使误差大幅上升（Unrelated设置MPJPE达40.28/49.30mm）。
- 推理保持因果：只用当前帧和前两帧编码特征，补偿特征不进入缓存。
- 对比是在共同遮挡设置和指标下评估完整系统，但训练来源和预算不同（HaMeR/MobRecon重训练，其余用公开checkpoint）。
- ViMo在DexYCB上训练并直接迁移到HO3Dv3，使用相同模型参数和融合系数。

**仍不确定或未覆盖的部分**

- 自然遮挡下的表现：论文自述未来工作将研究自然遮挡，当前实验使用受控掩码。
- 流式推理延迟和端到端效率：论文明确说streaming latency has not been measured。
- 历史关联的鲁棒性：当前条件查询和融合不能可靠拒绝无关历史，论文未报告解决该问题的机制。
- 测试集在种子选定前已被检查，跨种子变化不是独立确认性评估；部分基线的checkpoint选择数据未经验证。
- 融合系数的最优性：论文说敏感性扫描不重新校准模型，也不确立最优$\alpha$。

> **带走一句话**
>
> ViMo的启示是：遮挡下的时序重建，关键不是“用不用历史”，而是用当前帧去检索相关历史、用共享残差保住当前空间结构、再用融合系数控制修正幅度——但这一切成立的前提是历史确实相关。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 表1 DexYCB — “ViMo (ours) | $\mathbf{11.83}$ | $\mathbf{5.15}$ | $\mathbf{87.92}$ | $\mathbf{78.14}$ | $\mathbf{11.71}$ | $\mathbf{5.41}$ | $\mathbf{86.81}$ | $\mathbf{77.40}$” 支持：ViMo在DexYCB当前帧遮挡和持续遮挡下MPJPE、PA、PCK、AUC均为最优。
- **[S2]** §4.2 表2 HO3Dv3 — “ViMo (ours) | $\mathbf{18.53}$ | $\mathbf{7.72}$ | $\mathbf{64.40}$ | $\mathbf{64.10}$ | $\mathbf{19.04}$ | $7.95$ | $\mathbf{62.68}$ | $\mathbf{63.10}$” 支持：ViMo在HO3Dv3两种遮挡下MPJPE最低，但持续遮挡下PA-MPJPE不是最低（WiLoR为7.84）。
- **[S3]** §4.2 Reconstruction under Occlusion 第1段 — “On DexYCB, it reduces MPJPE by 3.12/2.00 mm over retrained HaMeR under current/persistent occlusion” 支持：ViMo相对重训练HaMeR在DexYCB当前帧/持续遮挡下分别降低3.12/2.00mm MPJPE。
- **[S4]** §4.1 Experimental Settings 第1段 — “All methods use identical ground-truth bounding boxes, hand sides, and $96\times 96$ occlusion masks within $256\times 256$ crops.” 支持：所有方法在相同遮挡设置下比较，这是读数字的前提条件。
- **[S5]** §4.1 Comparative Methods — “The tabulated HaMeR baseline is retrained on DexYCB, whereas ViMo’s reference branch uses frozen pretrained HaMeR weights.” 支持：对比中HaMeR是重训练基线，而ViMo参考分支用冻结预训练权重，训练条件不同。
- **[S6]** §4.3 表3 ViMo ablation study — “ViMo | $\checkmark$ | $\checkmark$ | $\checkmark$ | $\mathbf{11.83}{\scriptstyle\pm 0.12}$ | $\mathbf{11.71}{\scriptstyle\pm 0.06}$ | $\mathbf{18.53}{\scriptstyle\pm 0.17}$ | $\mathbf{19.04}{\scriptstyle\pm 0.18}$” 支持：完整ViMo在表3所有变体中MPJPE最低。
- **[S7]** §4.3 Ablation Study 第1段 — “Compared with the current-repeat variant, ViMo reduces current-occlusion MPJPE by 2.31/2.38 mm on DexYCB/HO3Dv3.” 支持：历史输入相对重复当前帧带来2.31/2.38mm的当前帧遮挡MPJPE降低。
- **[S8]** §4.3 Ablation Study 第1段 — “Since the two readers differ in parameter capacity, the comparison supports the effectiveness of the complete retrieval design rather than isolating the attention mechanism.” 支持：选择性聚合的消融不能单独隔离注意力机制，因为两个读取器参数容量不同。
- **[S9]** §4.3 Ablation Study 第1段 — “Historical compensation already provides substantial improvements with a frozen decoder, indicating that the retrieved context contributes directly to pose reconstruction.” 支持：冻结解码器下历史补偿已带来大部分增益，解码器适配只是进一步改善。
- **[S10]** §4.4 表4 Historical input interventions — “Unrelated | $40.28{\scriptstyle\,\pm 1.44}$ | $36.24{\scriptstyle\,\pm 1.51}$ | $49.30{\scriptstyle\,\pm 0.55}$ | $46.48{\scriptstyle\,\pm 0.27}$” 支持：无关历史使MPJPE大幅上升，说明历史相关性至关重要。
- **[S11]** §4.4 表4 Historical input interventions — “No history | $15.85{\scriptstyle\,\pm 0.11}$ | $14.51{\scriptstyle\,\pm 0.10}$ | $21.02{\scriptstyle\,\pm 0.14}$ | $20.71{\scriptstyle\,\pm 0.14}$” 支持：移除历史后DexYCB当前帧遮挡MPJPE从11.83升至15.85。
- **[S12]** §4.4 Analysis of Temporal Compensation 第1段 — “Under current-frame occlusion, removing history raises MPJPE by 4.02 mm on DexYCB and 2.50 mm on HO3Dv3” 支持：移除历史在当前帧遮挡下使DexYCB/HO3Dv3 MPJPE分别上升4.02/2.50mm。
- **[S13]** §4.5 Sensitivity Analysis 第1段 — “Coefficient sweeps in the supplement show that increasing $\alpha$ generally lowers occlusion error but increases the fraction of queries with a mean non-wrist error at least 2 mm above the reference.” 支持：融合系数$\alpha$增大降低遮挡误差但增加退化率，体现精度与保持的权衡。
- **[S14]** §4.5 Sensitivity Analysis 第2段 — “ViMo’s gains over pretrained HaMeR increase with occlusion severity, reaching 11.57 mm on DexYCB and 9.61 mm on HO3Dv3 for $144\times 144$ masks.” 支持：遮挡越严重，ViMo相对预训练HaMeR的增益越大。
- **[S15]** §5 Conclusion Limitations — “The effectiveness of temporal compensation depends on whether historical observations provide visual cues that supplement missing current-frame evidence while remaining relevant to the current hand configuration.” 支持：论文自述局限：时间补偿有效性依赖历史观测是否提供补充且相关的视觉线索。
- **[S16]** §5 Conclusion Limitations — “Future work will study natural occlusion and efficient streaming.” 支持：论文自述未来工作方向：自然遮挡和高效流式处理。
- **[S17]** S1.1 Computational Cost — “Since inference also requires both reference and compensated decoding, the reader cost alone does not establish end-to-end efficiency; streaming latency has not been measured.” 支持：论文明确说流式延迟未测量，读取器成本不能单独证明端到端效率。
- **[S18]** S2 Evaluation Scope — “The test sets were inspected during earlier development, before the three reported training seeds were selected.” 支持：测试集在种子选定前已被检查，跨种子变化不是独立确认性评估。
- **[S19]** S4 Additional Controls and Prediction Preservation 第3段 — “Removing fusion lowers mean error under occlusion but increases deterioration in every evaluated condition and worsens mean error on original inputs.” 支持：去掉融合降低遮挡平均误差但提高退化率，并恶化原始输入平均误差。
- **[S20]** S4 Additional Controls and Prediction Preservation 第2段 — “Current conditioning thus affects the balance between mean accuracy and prediction preservation, without improving both measures across all settings.” 支持：当前条件查询影响平均精度与预测保持的平衡，并非所有设置下同时改善两项。
- **[S21]** S7 Joint-Level Summaries — “On DexYCB with current-frame occlusion, they rise from 3.12 mm at proximal joints to 5.58 mm at fingertips.” 支持：DexYCB当前帧遮挡下，关节增益从近端3.12mm升到指尖5.58mm。
- **[S22]** §3.2 Shared Residual Compensation — “As the shared residual cancels in pairwise subtraction, historical information is incorporated without altering spatial-token differences.” 支持：共享残差在token两两相减时抵消，因此注入历史信息不改变当前空间token差异。
- **[S23]** §3.2 Calibrated Pose Fusion — “Since $\alpha$ scales the difference between the compensated and reference predictions, it controls the magnitude of pose correction without changing its direction.” 支持：融合系数$\alpha$只缩放补偿与参考预测之差，控制修正幅度而不改变方向。
- **[S24]** §3.3 Causal Inference — “During inference, each frame is reconstructed using only the current observation and two preceding encoder feature maps, without accessing future frames.” 支持：推理严格因果：只用当前观测和前两帧编码特征，不访问未来帧。
- **[S25]** S1 Implementation and Model Analysis 第3段 — “The reader contains 660,736 trainable parameters, and the adapted decoder layers add 6,672,490, giving 7,333,226 in the final optimization stage.” 支持：读取器660,736参数，最终优化阶段总可训练参数7,333,226。
- **[S26]** S3 Additional Baseline Comparisons 第1段 — “On HO3Dv3, WiLoR leads all four metrics, including PA-MPJPE of 6.47 mm compared with ViMo’s 6.80 mm.” 支持：原始输入上HO3Dv3的WiLoR四项指标领先，ViMo只是有竞争力。
- **[S27]** S2 Baseline Sources and Training — “These comparisons therefore assess complete systems under common inputs, with differences in training sources and budgets.” 支持：对比评估的是共同输入下的完整系统，但训练来源和预算不同。
- **[S28]** S5 Historical Association — “With availability and mask states matched, these results emphasize the need for correct historical association: current conditioning and fusion do not reliably reject unrelated observations.” 支持：当前条件查询和融合不能可靠拒绝无关历史，历史关联是必要条件。
- **[S29]** S7 Fusion Strength — “These sweeps characterize sensitivity without recalibrating the model or establishing an optimal $\alpha$.” 支持：融合系数扫描只刻画敏感性，不确立最优$\alpha$。
- **[S30]** S1 Supervision and Fusion — “These constraints apply to the calibration stage and do not guarantee preservation for every query after decoder adaptation.” 支持：融合系数校准阶段的约束不保证解码器适配后每个查询都保持预测。

**论文自述局限**

- 时间补偿的有效性取决于历史观测是否提供补充当前帧缺失证据、且与当前手部构型相关的视觉线索。
- 未来工作将研究自然遮挡和高效流式处理；论文明确说流式延迟尚未测量。
- 测试集在三个训练种子选定前已被检查，跨种子变化不应被解读为独立确认性评估。
- 融合系数在早期校准阶段选定，约束不保证解码器适配后每个查询都保持预测；系数在最终适配和评估中固定保留。
- 选择性聚合的消融中两个读取器参数容量不同，不能单独隔离注意力机制。

**建议后续验证**

- 在自然物体遮挡（而非受控矩形掩码）的视频上验证ViMo的遮挡恢复与预测保持。
- 测量端到端推理延迟、吞吐和显存占用，评估流式部署可行性。
- 在历史观测与当前手部构型无关或弱相关的场景下测试，验证当前条件查询与融合能否拒绝误导性历史。
- 在更多数据集和更多训练种子上做独立确认性评估，避免测试集预先检查带来的偏差。
- 对融合系数$\alpha$做重新校准与跨数据集敏感性分析，确认固定系数在不同遮挡程度下的稳健性。
- 与同训练预算、同checkpoint选择协议的时序基线做公平对比。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48197/fig-01.png)

*图 1：Figure 1 : Motivation for ViMo. Illustration of occlusion ambiguity and temporal interference. By relating historical appearance to current observations, ViMo exploits complementary evidence to constrain the reconstruction of occluded hand configurations. ｜ 出处：https://arxiv.org/html/2612.48197v1/Motivation.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48197/fig-02.png)

*图 2：Figure 2 : Overview of ViMo. A compact current-frame query retrieves spatial evidence from two preceding observations. The retrieved context provides a shared residual for current features, which are processed by a partially adapted decoder. Fusion blends the compensated prediction with the pretrained current-frame estimate to regulate temporal correction. ｜ 出处：https://arxiv.org/html/2612.48197v1/framework_final.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48197/fig-03.png)

*图 3：Figure 3 : Qualitative comparison of 3D hand pose reconstruction under persistent occlusion on HO3Dv3. Green and orange skeletons represent ground-truth and predicted poses, respectively, with corresponding MPJPE values reported in millimeters. ｜ 出处：https://arxiv.org/html/2612.48197v1/qualitative_comparison.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48197/fig-04.png)

*图 4：Figure 5 : Current-conditioned historical attention under occlusion. With historical frames unchanged, occluding the current frame redistributes attention across historical spatial tokens. ｜ 出处：https://arxiv.org/html/2612.48197v1/retrieval_outcomes.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48197/fig-05.png)

*图 5：Figure 6 : Hand pose reconstruction during occlusion and recovery on HO3Dv3. Green and orange skeletons denote ground-truth and predicted poses, respectively. MPJPE is reported in millimeters. ｜ 出处：https://arxiv.org/html/2612.48197v1/temporal_story.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48197/fig-06.png)

*图 6：Figure S1 : Gains under occlusion. Mean reductions from the pretrained model over all queries (mm); whiskers span three seeds. ｜ 出处：https://arxiv.org/html/2612.48197v1/compensation_detail.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
