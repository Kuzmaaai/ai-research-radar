# LaFree World Model: Label-Free Pretraining for Action-Conditioned JEPA World Models

> 单篇精读 · SINGLE

**核心主张：**用离散隐动作和像素运动目标做无标签预训练，仅需1%动作标签即可规划。

- 作者：Ciem Cornelissen、Sam Leroux、Pieter Simoens
- 机构：未注明
- 发布时间：2027-01-01
- 来源：arXiv preprint · cs.CV
- 方向：WAM
- 任务：WAM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.51122v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

世界模型（world model）的核心用途是：给定当前图像和目标图像，让规划器在模型里搜索一串动作，使智能体到达目标。JEPA（联合嵌入预测架构）把这件事放在紧凑的隐空间里做——预测下一帧的嵌入而不是像素，因此规划可以很快。LeWM 是这条线上一个有代表性的端到端模型：编码器和动力学模型一起从图像训练，规划速度比依赖大型冻结编码器的 DINO-WM 快几十倍。

但这类模型有一个共同的“入场费”：训练时每一步、每一回合都需要真实动作标签。论文的问题签名说得很直白——“World models that plan from images usually need an action label for every step of every episode.” 而现实中，带动作标签的遥操作数据昂贵，无动作的视频却随处可见。这篇论文要回答的是：在见到任何动作标签之前，一个规划用的世界模型能从纯视频里学到多少？

这篇论文值得读的地方在于它不只提出一个预训练技巧，还拆解了“为什么朴素做法会失败”：在端到端 JEPA 里，逆动力学模型可以直接把下一帧嵌入抄给动力学模型，导致预测误差极低但规划崩溃；同时编码器会偷懒去描述每回合都不变的背景，而不是被动作控制的智能体。论文用两个无标签信号分别堵住这两个漏洞，并在四个基准上给出带条件的实测结果。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于“世界模型 + 隐动作预训练”这条线：先用无动作视频预训练编码器和隐动力学模型，再用少量带动作标签的回合把隐动作“接地”为真实动作，最后用规划器在隐空间里搜索动作序列。它与 LAPO、Genie 等隐动作工作的区别在于：LaFreeWM 的逆模型同时训练那个用于规划的紧凑编码器，而不是只用来预训练策略或生成视频。

*任务设定：输入、输出与成功标准*

| 要素 | 设定（来自材料） |
| --- | --- |
| 输入 | 起始图像与目标图像（同一回合中相隔 15 步）；规划器有 30 步预算 |
| 输出 | 一串真实动作，使预测的最终嵌入最接近目标嵌入 |
| 成功标准 | PushT：推杆与方块联合位置误差 < 20 px 且方块角度在 20° 内；TwoRoom：智能体距目标 < 16 px；Reacher：每个关节角在 0.05 rad 内；Cube：方块在 4 cm 内 |
| 规划器 | 交叉熵方法（CEM），前瞻 3 步、300 个候选、30 次迭代 |
| 标签预算 | 预训练用 0 标签；接地用 1% 或 10% 的回合标签 |

成功标准是“规划成功率”：在 500 个留出任务上，规划器能否在预算内把智能体带到目标。论文特别说明，这些任务来自 LaFreeWM 任何训练阶段都没见过的回合，且结果按三个规划器种子分组报告标准差——这个标准差描述的是任务与规划器的差异，不是重复训练的差异。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，最直接的路线是用逆动力学模型（IDM）从相邻两帧推断一个隐动作，再拿它训练动力学模型。但在编码器同时训练的 JEPA 里，IDM 能看到下一帧嵌入——而这正是动力学模型要预测的东西——于是它可以把答案直接传过去，预测变得几乎完美，规划却崩溃。第二，即使隐动作没有抄答案，编码器仍可以自由地描述“容易预测的东西”：每回合都不变的背景是最容易的，于是小智能体从嵌入里消失。第三，当每个回合都有各自的背景照片时，背景本身就能满足 SIGReg 对嵌入分散的要求，没有任何损失项反对，规划彻底失败。

**前作/既有路线及其局限**

- DINO-WM：在冻结的 DINOv2 特征上预测，规划效果好但依赖大型预训练编码器，一次规划需 20–43 秒。
- LeWM：端到端训练编码器与动力学模型，规划快，但每一步都需要真实动作标签；在 PushT 上即使给全部标签也学不到小推杆。
- LAPO / Genie 等隐动作方法：用逆模型学离散隐动作，但多用于策略预训练或视频生成；LAPO 的编码器随后被冻结用于模仿，而 LaFreeWM 要用动力学模型规划。
- Garrido et al.：在冻结的 V-JEPA 2 编码器上训练 IDM 与动力学模型，再用控制器把真实动作映射到隐动作；编码器大且冻结。
- 针对背景干扰的补救（如对真实动作加逆动力学损失、MotionJEPA 等）：已知的补救都要求每一步都有真实动作标签。

> **缺口一句话**
>
> 现有 JEPA 世界模型要么需要每步动作标签，要么在无标签时被“抄下一帧”和“只看背景”两个漏洞击穿；论文要补的是：在没有动作标签、且背景可能逐回合变化时，如何让编码器记住智能体并让隐动作真正携带状态变化信息。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“隐动作的表示方式”和“编码器的训练信号”这两个环节，而不是改规划器或换更大的编码器。理由很直接：规划失败的两个根因都发生在预训练阶段——IDM 能抄答案，是因为隐动作是连续向量、信息量不受限；编码器忽略智能体，是因为所有预测目标都来自编码器自己，它可以自洽地选择容易预测的特征。

> **改动逻辑**
>
> 第一个改动：把 IDM 的输出量化到 K 个离散码（K=64 时最多 6 比特），信息瓶颈从数学上阻止它传递下一帧嵌入。第二个改动：加一个 LAM 解码器，从码和过去摘要预测下一帧嵌入，迫使每个码真正对应一种状态变化。第三个改动：加一个来自像素的运动目标——预测两帧之间哪里变亮/变暗——这个目标编码器无法选择，静态背景在其中抵消，因此它逼着编码器去描述智能体。

> **借力点、代价与适用边界**
>
> 借力点是 LeWM 的紧凑架构：预训练后丢弃 IDM 和辅助头，部署时网络与 LeWM 相同（18.03M 参数），规划速度不变。代价是运动目标偏好“变化像素最多”的东西：在 Cube 上机械臂覆盖的像素远多于方块，成功率下降 7–8 点；运动损失权重需按环境选择，Reacher 上换一个权重会掉到约 20%。适用边界：背景逐回合变化或智能体很小时推荐使用运动目标；背景固定且智能体明显时，普通视频预训练已足够。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

LaFreeWM 分三个阶段：无动作预训练、少量标签接地、规划。编码器和动力学模型沿用 LeWM：ViT-Tiny 把图像映射为一个 192 维嵌入（CLS token），6 层因果 transformer 从历史嵌入和动作预测下一帧嵌入，动作通过自适应层归一化进入。预训练时，逆模型从相邻两帧嵌入推断一个离散码，动力学模型拿这个码代替动作；接地时丢弃逆模型和码本，给动力学模型换一个真实动作输入层，用少量标签回合训练；规划时用 CEM 搜索真实动作序列。

*输入与输出*

| 阶段 | 输入 | 输出/目标 |
| --- | --- | --- |
| 无动作预训练 | 连续两帧图像嵌入 z_t, z_{t+1} | 离散码 a^(q)；预测 z_{t+1}；LAM 解码器与方向头 |
| 运动目标（可选） | z_t 与码 a^(q) | 两帧间局部对比度变化的运动图 m_t（2×28×28） |
| 标签接地 | 带真实动作的 1% 或 10% 回合 | 真实动作输入层 + 编码器 + 动力学模型 |
| 规划 | 起始图像、目标图像 | CEM 搜索的动作序列 |

**操作步骤**

1. **逆模型与码本量化**：12 层 transformer 的逆模型读入 [z_t; z_{t+1}]，输出 24 维向量 a^(raw)，替换为 K 个码本条目中最近的一个。码本用指数移动平均更新，梯度通过直通估计器穿过量化。
2. **把码绑定到状态变化**：LAM 解码器从码和过去嵌入的均值 c_t 预测下一帧嵌入（目标停止梯度）；方向头 f_φ 从码预测嵌入变化的方向。两者共同迫使码携带“状态怎么变”的信息。
3. **联合优化**：总损失 = 预测损失 + 0.09×SIGReg + LAM 损失 + 0.25×JEPA 方向损失 + 0.25×承诺损失。梯度通过逆模型的两个输入和 c_t 到达编码器，因此逆模型要能命名一个变化，嵌入就必须显示这个变化。
4. **可选：像素运动目标**：计算两帧的局部对比度变化 d_t，取正负部分、按颜色和 8×8 像素平均、按数据集常数归一化得到运动图 m_t；小 MLP g_ψ 从 z_t 和码预测 m_t。LaFreeWM+M 即加上 λ_mot×L_mot。
5. **标签接地与规划**：保留编码器和动力学模型，丢弃其余部分，换真实动作输入层，用预测损失 + 0.09×SIGReg 在 1% 或 10% 标签回合上训练。规划时 CEM 搜索使预测最终嵌入最接近目标嵌入的动作序列。

**公式**

```text
a^(q) = a^(raw) + sg[e_k − a^(raw)], k = argmin_j ||a^(raw) − e_j||_2
```

**白话：**逆模型先输出一个连续向量 a^(raw)，然后找码本里离它最近的条目 e_k，用 e_k 替换它。sg 表示停止梯度——前向用码本条目，反向梯度直接穿过量化传给逆模型。这样下游拿到的永远只是 K 个离散码之一，而不是完整的下一帧信息。

**公式**

```text
L = L_pred + 0.09 L_SIGReg + L_LAM + 0.25 L_JEPA + 0.25 L_commit
```

**白话：**L_pred 是预测下一帧嵌入的均方误差；L_SIGReg 防止嵌入坍缩（让嵌入接近高斯）；L_LAM 是解码器从码重建下一帧嵌入的误差；L_JEPA 是方向头预测嵌入变化方向的余弦损失；L_commit 把量化前的向量拉向它被分配的码本条目。

> **贯穿例子：PushT 上的一步预训练**
>
> 取 PushT 连续两帧：推杆从位置 A 移到位置 B，T 形方块基本不动。编码器把两帧映射为 z_t 和 z_{t+1}。逆模型读入 [z_t; z_{t+1}]，输出 24 维向量，被量化到 64 个码中的一个，比如码 #17。动力学模型拿码 #17 预测 z_{t+1}；LAM 解码器从码 #17 和过去嵌入均值重建 z_{t+1}；方向头从码 #17 预测 z_{t+1}−z_t 的方向。如果编码器只描述大块方块，那么 z_t 和 z_{t+1} 几乎相同，逆模型无法区分“推杆动了”和“没动”，LAM 和方向头也得不到有用信号——梯度因此推着编码器把推杆位置写进嵌入。若启用运动目标，g_ψ 还要从 z_t 和码 #17 预测运动图：推杆所在的小区域变亮/变暗，背景不变，于是编码器必须知道推杆在哪。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在 LeWM 的四个基准上进行：PushT（小推杆推 T 形块）、TwoRoom（点穿过门）、Reacher（两连杆臂）、Cube（机械臂移方块）。每个基准 500 个留出任务，来自 LaFreeWM 任何训练阶段都没见过的回合，分给三个规划器种子。LaFreeWM 和 LeWM 在标签回合上训练同样长（1% 标签 200 轮，10% 标签 20 轮，约 30,000 次更新）。规划前瞻 3 步、300 候选、30 迭代。

*表 1：规划成功率（%），三个规划器种子上的标准差，以及四环境平均*

| 方法 | 标签 | PushT | TwoRoom | Reacher | Cube | 平均 |
| --- | --- | --- | --- | --- | --- | --- |
| LeWM | 1% | 16.6 ± 0.5 | 94.4 ± 1.4 | 77.8 ± 0.5 | 75.0 ± 5.5 | 66.0 |
| Garrido et al. (Noisy) | 1% | 12.6 ± 0.5 | 89.8 ± 2.6 | 14.8 ± 3.7 | 71.0 ± 2.3 | 47.1 |
| LaFreeWM | 1% | 53.4 ± 5.7 | 94.4 ± 1.5 | 73.4 ± 4.5 | 79.8 ± 2.4 | 75.3 |
| LeWM | 10% | 23.0 ± 1.9 | 91.8 ± 1.6 | 70.6 ± 3.0 | 79.8 ± 3.3 | 66.3 |
| LaFreeWM | 10% | 63.2 ± 0.2 | 95.0 ± 1.6 | 62.6 ± 1.1 | 84.4 ± 2.3 | 76.3 |
| LeWM | 100% | 23.4 ± 2.5 | 84.6 ± 1.8 | 74.0 ± 1.9 | 75.6 ± 5.9 | 64.4 |
| PLDM† | 100% | 20.7 ± 4.1 | 80.0 ± 0.0 | 24.0 ± 10.7 | 68.7 ± 2.5 | 48.3 |
| DINO-WM† | 100% | 86.7 ± 3.8 | 99.3 ± 0.9 | 61.3 ± 6.2 | 74.7 ± 6.2 | 80.5 |

读数字：1% 标签的 LaFreeWM 平均 75.3%，高于全标签 LeWM 的 64.4%；10% 标签时 76.3%。但增益分布很不均匀：PushT 上 1% 标签的 LaFreeWM 是 53.4%，LeWM 是 16.6%，约三倍；Cube 上领先近 5 点；TwoRoom 基本持平；Reacher 上 LeWM 反而好 4–8 点。论文明确指出：在其余三个环境上两模型平均持平，所以同等标签下的平均领先全部来自 PushT。DINO-WM 平均 80.5% 更高，但用全标签和大型冻结编码器，一次规划需 20–43 秒，而 LaFreeWM 需 0.3 秒。

> **读数字前先看条件**
>
> 这些数字不能与 LeWM 原论文直接比较：论文用 frameskip 1、每控制步一个动作、目标 15 步远、前瞻 3 步；Maes et al. 用 frameskip 5、目标 25 步远、前瞻 25 步、全标签训练 10 轮。论文用 LeWM 发布权重在其协议下复现 PushT 得 83.0%，说明差异来自协议而非实现。另外，标准差描述的是任务与规划器差异，不是重复训练差异；多数结果基于一到两次预训练运行。

> **证据：**[证据 S1] [证据 S2] 表 1 与正文支持：1% 标签的 LaFreeWM 平均 75.3%，高于全标签 LeWM 的 64.4%；增益集中在 PushT，Reacher 上 LeWM 更好。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **去掉码本（No VQ）** ｜ 状态：已报告
  - 设置：PushT，10% 标签，10 轮标签训练，一次预训练运行
  - 结果：推杆 R² 0.42，成功率变化 −39.2 点；打乱隐动作后预测 R² 从 0.9999 降到 −0.38
  - 判断：没有码本时逆模型直接抄下一帧嵌入，预测误差极低但规划崩溃；低预测误差不是好世界模型的标志
- **去掉 LAM 解码器** ｜ 状态：已报告
  - 设置：同上
  - 结果：码本使用率不变（约 61/64 码有效），成功率变化 −33.4 点
  - 判断：码本使用均匀不代表码有用；解码器把码绑定到状态变化，是规划成功的关键
- **逆模型与解码器梯度不进入编码器** ｜ 状态：已报告
  - 设置：同上
  - 结果：推杆 R² 0.80，成功率变化 −13.0 点；用已完成模型的码训练新编码器，成功率减半
  - 判断：大部分收益来自“训练编码器去推断动作”，而不只是码本身
- **独立 IDM（梯度不进入编码器）** ｜ 状态：已报告
  - 设置：同上
  - 结果：推杆 R² 0.76，成功率变化 −15.6 点；码本坍缩到 8 个占用条目
  - 判断：逆模型与编码器的耦合很重要
- **去掉 JEPA 方向损失** ｜ 状态：已报告
  - 设置：同上；另在 TwoRoom/Reacher/Cube 上 10% 标签测试
  - 结果：PushT 成功率变化 −1.2 点；其他环境 10% 标签下降不超过 2.6 点；1% 标签 PushT 反而高 7.4 点
  - 判断：方向损失对规划基本可选，它主要让码的方向更一致（余弦相似度 0.58 vs 0.28）
- **预测损失梯度不进入逆模型** ｜ 状态：已报告
  - 设置：PushT，10% 标签
  - 结果：成功率变化 −1.2 点
  - 判断：预测损失对逆模型的训练基本可选
- **码本大小 K 敏感性** ｜ 状态：已报告
  - 设置：PushT/Reacher/Cube，10% 标签，K∈{8,16,64,128}
  - 结果：K=16 总体最强（PushT 60.7），K=8 在 Reacher 最好（70.7），K=128 在 Cube 最好（82.0）
  - 判断：码本大小需按环境选择，论文表 1 用 K=64/16/8/128 分别对应 PushT/TwoRoom/Reacher/Cube
- **运动目标对 Cube 的代价** ｜ 状态：已报告
  - 设置：Cube 原始图像，加运动目标
  - 结果：成功率下降 7–8 点，几乎全部集中在方块需移动超过 10 cm 的 204 个任务（60.3%→42.2%，74.5%→53.4%）
  - 判断：运动目标偏好变化像素最多的物体（机械臂），对依赖小物体的任务有代价
- **运动目标权重敏感性** ｜ 状态：已报告
  - 设置：Reacher 带照片，高/低权重
  - 结果：高权重 54.0/67.2，低权重 22.4/19.2；7 次高权重运行中 1 次未找到智能体
  - 判断：权重需按环境选择，且结果对随机种子有一定敏感性
- **与 LAPO 隐动作的比较** ｜ 状态：已报告
  - 设置：PushT 等四环境，1%/10% 标签，150 个留出任务
  - 结果：PushT 10% 标签：LaFreeWM 领先 LAPO 码 32.7 点，领先 LAPO 像素空间 22.7 点；其他环境接近
  - 判断：在 PushT 上，来自独立模型的码不能替代耦合训练；其他环境码的来源影响不大
- **无隐动作的纯视频预训练（常数动作）** ｜ 状态：已报告
  - 设置：四环境及带照片版本，1%/10% 标签
  - 结果：TwoRoom/Reacher/Cube 上常数动作与 LaFreeWM 相差 4 点以内；PushT 上隐动作提升 13–20 点；带照片时两者都失败，运动目标修复
  - 判断：隐动作在智能体小或背景变化时才有明显增益；背景固定且智能体明显时纯视频预训练已足够
- **长标签训练下运动目标的效果** ｜ 状态：已报告
  - 设置：PushT 带照片，长标签训练（与 LeWM 相同）
  - 结果：LaFreeWM+M 比短训练低 23.0 点（1% 标签）和 26.0 点（10% 标签），且低于带运动目标的 LeWM 15.0/19.2 点；推杆仍可读（R²=0.95）
  - 判断：原因未知；论文报告了这一代价
- **TwoRoom 带照片、LeWM 带照片、Cube 带照片的完整结果** ｜ 状态：未报告
  - 设置：论文自述未报告
  - 结果：材料明确说“LeWM on TwoRoom with photos and all methods on Cube with photos are not reported here”
  - 判断：这些组合的结果缺失，不能判断运动目标在 Cube 带照片时的表现

分析：消融的主线非常清晰——规划成功与“编码器能否读出智能体位置”高度相关（PushT 上 11 个变体的秩相关 0.95）。码本、LAM 解码器、逆模型到编码器的梯度三者缺一不可，分别对应“防止抄答案”“让码有意义”“让编码器记住智能体”。而 JEPA 方向损失和预测损失对逆模型的梯度基本可选。运动目标是双刃剑：它在背景变化或智能体小时是决定性的（带照片时 LeWM 从 5–8% 恢复到 45–62%），但在 Cube 上因偏好大像素变化物体而损失 7–8 点，且权重需按环境调。

**论文自述局限**

- 所有结果都在仿真中，主要比较的目标距离为 15 步。
- 隐动作在 PushT 上明显增益；在 TwoRoom、Reacher、Cube 原始图像上，无隐动作的纯视频预训练同样好。
- 照片是淡的（30% 强度）且在回合内静止；更强照片下即使对真实动作加逆动力学损失也无法让推杆可读，移动背景或相机未测试。
- 运动目标需要按环境选权重，并在 Cube 上有性能代价。
- LeWM 在 TwoRoom 带照片、所有方法在 Cube 带照片的结果未报告。
- 多数结果基于一到两次预训练运行。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 用离散码本 + LAM 解码器 + 逆模型到编码器的梯度，可以在无动作标签下训练编码器和隐动力学模型，使编码器保留智能体信息。
- 1% 标签的 LaFreeWM 在四个基准上平均解决 75.3% 的规划任务，高于全标签 LeWM 的 64.4%；增益集中在 PushT（53.4% vs 16.6%）。
- 当每个回合有各自背景照片时，原始损失下 LeWM 和 LaFreeWM 都失败（5–8%）；像素运动目标把 PushT/Reacher 恢复到 45–67%，三基准平均 68%（1% 标签）和 75%（10% 标签）。
- 部署时网络与 LeWM 相同（18.03M 参数），规划速度 0.3 秒，比 DINO-WM 快至少 70 倍。

**结论成立的条件**

- 仿真环境、frameskip 1、目标 15 步远、前瞻 3 步的协议下；不能与 LeWM 原论文数字直接比较。
- 背景照片为 30% 强度且在回合内静止；更强或移动背景未验证。
- 运动目标权重按环境选择；在 Cube 上使用运动目标会损失 7–8 点。
- 多数结果基于一到两次预训练运行；Reacher 带照片时 7 次运行中 1 次未找到智能体。
- 在 TwoRoom、Reacher、Cube 原始图像上，隐动作预训练相对纯视频预训练的增益很小。

**仍不确定或未覆盖的部分**

- 为什么 Reacher 上 10% 标签比 1% 标签更差，论文明确说“we do not know why”。
- 为什么长标签训练下运动目标在 PushT 带照片上反而更差，论文明确说“we do not know the reason”。
- 移动背景或相机、更强背景照片下的表现未测试。
- LeWM 在 TwoRoom 带照片、所有方法在 Cube 带照片的结果未报告。
- 码的全局语义：论文明确不声称单个码对应全局语义动作标签，码的作用是预训练时强制动作条件动力学并正则化编码器。

> **带走一句话**
>
> 无标签视频预训练的关键不是“预测得准”，而是让编码器记住被动作控制的智能体：离散码本堵住抄答案的捷径，像素运动目标堵住只看背景的捷径，动作标签可以最后再给。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.1 表 1 — “LaFreeWM | 1% | 53.4 $\,\pm\,$ 5.7 | 94.4 $\,\pm\,$ 1.5 | 73.4 $\,\pm\,$ 4.5 | 79.8 $\,\pm\,$ 2.4 | 75.3” 支持：1% 标签的 LaFreeWM 平均成功率 75.3%，PushT 53.4%。
- **[S2]** §5.1 表 1 — “LeWM | 100% | 23.4 $\,\pm\,$ 2.5 | 84.6 $\,\pm\,$ 1.8 | 74.0 $\,\pm\,$ 1.9 | 75.6 $\,\pm\,$ 5.9 | 64.4” 支持：全标签 LeWM 平均 64.4%，低于 1% 标签的 LaFreeWM。
- **[S3]** §5.1 正文第 2 段 — “On PushT, where the agent is small, LaFreeWM solves about three times as many tasks as LeWM with the same labels.” 支持：增益集中在 PushT，约三倍于同标签 LeWM。
- **[S4]** §5.1 正文第 2 段 — “Averaged over these three, the two models are level, so with equal labels the whole average lead comes from PushT.” 支持：同等标签下平均领先全部来自 PushT，其余三环境平均持平。
- **[S5]** §5.2 表 2 — “LeWM | 6.4 | 5.0 | 8.2 | 6.8” 支持：带照片时原始损失下 LeWM 成功率仅 5–8%。
- **[S6]** §5.2 表 2 — “LaFreeWM+M (with motion target) | 53.2 | 64.4 | 55.7 | 66.6” 支持：运动目标把带照片的 PushT/Reacher 恢复到 53–67%。
- **[S7]** §5.2 正文第 3 段 — “Averaged over PushT, Reacher, and TwoRoom, LaFreeWM+M solves $68\%$ of the tasks with 1% labels and $75\%$ with 10%” 支持：运动目标在三基准平均恢复到 68%/75%。
- **[S8]** §5.3 表（Figure 5 旁） — “Without codebook | 0.42 | $-39.2$” 支持：去掉码本后推杆 R² 降到 0.42，成功率下降 39.2 点。
- **[S9]** §5.3 表（Figure 5 旁） — “Without decoder ( $\mathcal{L}_{\mathrm{LAM}}$ ) | 0.73 | $-33.4$” 支持：去掉 LAM 解码器成功率下降 33.4 点。
- **[S10]** §5.3 表（Figure 5 旁） — “IDM, decoder do not train the encoder | 0.80 | $-13.0$” 支持：逆模型与解码器梯度不进入编码器时成功率下降 13.0 点。
- **[S11]** §5.3 正文第 2 段 — “If the inferred actions are shuffled between transitions, this variant can no longer predict anything ( $R^{2}=-0.38$ ), while LaFreeWM hardly notices ( $0.98$ )” 支持：无码本变体的低预测误差来自抄下一帧，打乱隐动作后预测崩溃。
- **[S12]** §5.3 正文第 3 段 — “Removing $\mathcal{L}_{\mathrm{LAM}}$ leaves the use of the codebook unchanged (about $61$ of $64$ codes effectively in use in both cases), yet success falls by more than half.” 支持：码本使用率不变但成功率减半，说明使用率不是码有用性的指标。
- **[S13]** §5.2 正文第 4 段 — “On Cube the arm covers far more pixels than the cube, and success with the original images falls by 7 to 8 points” 支持：运动目标在 Cube 上有 7–8 点代价。
- **[S14]** §5.2 正文第 4 段 — “With the other weight we tried, Reacher drops to about $20\%$” 支持：运动目标权重需按环境选择，换权重 Reacher 掉到约 20%。
- **[S15]** §5.1 正文第 1 段 — “One plan takes it $20$ to $43$ s, depending on the implementation. LaFreeWM needs $0.3$ s” 支持：LaFreeWM 规划 0.3 秒，DINO-WM 需 20–43 秒。
- **[S16]** §4 Protocol 段 — “Maes et al. (2026) group five control steps into one action, plan over the whole distance to the goal, and train five times longer on all labels; success rates in their paper are higher and cannot be compared with ours.” 支持：协议不同，不能与 LeWM 原论文数字直接比较。
- **[S17]** §6 Limitations — “All results are in simulation, and the main comparisons have goals 15 steps away.” 支持：论文自述局限：仅仿真、目标 15 步远。
- **[S18]** §6 Limitations — “Our photos are faint and stand still during an episode.” 支持：论文自述局限：照片淡且静止，移动背景未测试。
- **[S19]** §6 Limitations — “Most results rest on one or two pretraining runs.” 支持：论文自述局限：多数结果基于一到两次预训练运行。
- **[S20]** §5.1 正文第 2 段 — “On Reacher, both models even do worse with 10% of the labels than with 1%, at about the same number of updates; we do not know why.” 支持：Reacher 上 10% 标签比 1% 更差，原因未知。
- **[S21]** §5.3 正文第 1 段 — “The two go together (rank correlation $0.95$ over eleven variants): what helps planning is what keeps the pusher in the embedding.” 支持：规划成功与编码器保留推杆信息高度相关（秩相关 0.95）。
- **[S22]** §5.2 正文第 3 段 — “In LaFreeWM+M the agent position is readable again ( $R^{2}\geq 0.96$ on PushT and Reacher)” 支持：运动目标使智能体位置重新可读（R²≥0.96）。
- **[S23]** §5.2 正文第 3 段 — “The target also works outside LaFreeWM: LeWM, trained on the labeled episodes with the same target, solves about half of the tasks” 支持：运动目标对 LeWM 也有效，大部分增益来自目标本身。
- **[S24]** §5.3 正文第 4 段 — “On PushT with 10% labels, pretraining our dynamics model on the codes of a separately trained LAPO model (Schmidt and Jiang, 2024) gives less than half the success of LaFreeWM” 支持：PushT 上独立 LAPO 码的成功率不到 LaFreeWM 一半。
- **[S25]** §3.2 公式 (2) — “$I(\mathbf{x}_{t},\mathbf{x}_{t+1};\mathbf{a}^{(\mathrm{q})}\mid\mathbf{z}_{t})\leq H(k)\leq\log_{2}K.$” 支持：离散码最多携带 log2 K 比特，从信息量上阻止逆模型传递下一帧嵌入。
- **[S26]** §3.2 公式 (4) — “$\mathcal{L}=\mathcal{L}_{\mathrm{pred}}+0.09\,\mathcal{L}_{\mathrm{SIGReg}}+\mathcal{L}_{\mathrm{LAM}}+0.25\,\mathcal{L}_{\mathrm{JEPA}}+0.25\,\mathcal{L}_{\mathrm{commit}}.$” 支持：预训练总损失由五项组成。
- **[S27]** §3.3 公式 (5) — “$\mathcal{L}_{\mathrm{mot}}=\tfrac{1}{2\cdot 28\cdot 28}\bigl\|g_{\psi}(\mathbf{z}_{t},\mathbf{a}^{(\mathrm{q})})-\mathbf{m}_{t}\bigr\|_{2}^{2}.$” 支持：运动目标损失：从嵌入和码预测两帧间局部对比度变化图。
- **[S28]** §5.2 正文第 3 段 — “With the long one of LeWM, which keeps the target, LaFreeWM+M falls below it on PushT (Appendix Table 16).” 支持：长标签训练下运动目标在 PushT 带照片上反而更差。
- **[S29]** §6 Limitations — “LeWM on TwoRoom with photos and all methods on Cube with photos are not reported here.” 支持：部分带照片组合的结果未报告。
- **[S30]** §5.1 正文第 2 段 — “On Cube LaFreeWM is ahead by almost $5$ points, on TwoRoom the two are about level, and on Reacher LeWM is better by $4$ to $8$ points.” 支持：各环境增益分布：Cube 领先近 5 点，TwoRoom 持平，Reacher 落后 4–8 点。

**论文自述局限**

- 所有结果都在仿真中，主要比较的目标距离为 15 步。
- 隐动作在 PushT 上明显增益；在 TwoRoom、Reacher、Cube 原始图像上，无隐动作的纯视频预训练同样好。
- 照片是淡的（30% 强度）且在回合内静止；更强照片下即使对真实动作加逆动力学损失也无法让推杆可读，移动背景或相机未测试。
- 运动目标需要按环境选权重，并在 Cube 上有性能代价。
- LeWM 在 TwoRoom 带照片、所有方法在 Cube 带照片的结果未报告。
- 多数结果基于一到两次预训练运行。

**建议后续验证**

- 在移动背景或相机运动的视频上验证运动目标是否仍然有效（论文未测试）。
- 在更强背景照片（如 50% 强度或全照片）下测试 LaFreeWM+M 与对真实动作加逆动力学损失的组合。
- 用更多预训练种子重复关键比较（尤其 Reacher 带照片和 PushT 带照片），确认 7 次中 1 次失败是否只是种子敏感性。
- 在真实机器人或非仿真环境中验证无标签预训练 + 少量标签接地的流程。
- 测试更长目标距离（如 25 步）和不同 frameskip 下结论是否保持。
- 调查 Reacher 上 10% 标签比 1% 更差、以及长标签训练下运动目标在 PushT 带照片上变差的原因。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51122/fig-01.png)

*图 1：Figure 1: (a) In our harder benchmark, every episode has its own faint background photo; the test photos are new. (b) The label-free motion target: where the image gets brighter (orange) or darker (blue) between two frames. (c) LaFreeWM with labels for 1% of the episodes against LeWM with labels for all of them, averaged over the four usual benchmarks (left), and on PushT and Reacher with photos. With photos, LaFreeWM uses the motion target and LeWM does not; the target repairs LeWM too (Table 2 ). ｜ 出处：https://arxiv.org/html/2612.51122v1/photo_teaser.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51122/fig-02.png)

*图 2：Figure 2: LaFreeWM. (a) The inverse model names the transition between two frames with one of $K$ codes, and the dynamics model receives the code in place of the action. The decoder ties codes to the next state. Where backgrounds vary, a motion head (orange) also predicts which pixels change. SIGReg and two smaller losses are not drawn. (b) The blue and orange parts are removed and real actions take the place of the codes. (c) The planner searches over real actions. ｜ 出处：https://arxiv.org/html/2612.51122v1/method_overview.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51122/fig-03.png)

*图 3：Figure 3: The four environments: Reacher, Cube, PushT, and TwoRoom. ｜ 出处：https://arxiv.org/html/2612.51122v1/env_overview.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51122/fig-04.png)

*图 4：Figure 4: Does the encoder follow the agent or the photo? We compare a test frame with two others: one shows the same agent pose in front of another photo, one a clearly different pose in front of the same photo. Without the motion target, the frame with the same photo is practically always closer in the embedding. With it (LaFreeWM+M), the frame with the same pose is closer in most cases. Shares of 2,000 cases from 400 held-out episodes, with 95% intervals. ｜ 出处：https://arxiv.org/html/2612.51122v1/swap_test.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51122/fig-05.png)

*图 5：Figure 6: The embedding as a map. In one PushT scene, only the block or only the pusher moves over a $21\times 21$ grid of positions. Each dot is the embedding of one position (first two principal components), lines connect neighboring positions, and color shows the horizontal position. LaFreeWM, pretrained without labels, keeps both objects in order. LeWM, trained with all labels, keeps the large block in order and tangles the small pusher. ｜ 出处：https://arxiv.org/html/2612.51122v1/local_pca.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
