# Bridging Perceptual and Analytic Dynamics via Function Alignment

> 单篇精读 · SINGLE

**核心主张：**保留感知与解析两套预测函数，用双向适配器在联合 rollout 中互相纠错。

- 作者：Yuxuan Wu、Gus Xia
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.LG
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47187v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

人类理解复杂过程时常用多种表征描述同一现实：低层感知模式捕捉短程、高维的观测细节，高层解析结构用紧凑状态刻画长程规律。论文把这种分工类比为 mode-1 与 mode-2 的互补，并追问一个工程问题：当两种表征都只能从初始片段出发、之后不再有新观测时，能否让两套预测器在长程 rollout 中互相纠正，而不是把它们压进一个共享骨干？

当代多模态生成的主流做法是把不同模态映射到共享表征空间，再由单一自回归骨干统一预测。论文指出这带来结构性权衡：若一个模态只作固定条件，模型不必预测它如何演化；若模型要同时生成两个模态，单一预测过程必须同时容纳两种不同的归纳偏置。当两种序列都要在长程上自主生成时，这个差别会显现。

这篇论文值得读的地方在于它把“对齐”从表征层推进到函数层：不要求两个预测器内部计算对应，只要求它们在时间步之间交换纠正信号。作者在四个物理预测设定上做了系统比较，从受控仿真到真实风暴临近预报，并给出误差传播的理论视角。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

论文属于 LLM 基础中的多模态序列预测与对齐研究线，具体任务是：给定两个时间配对序列 $\bm{x}_{1:T}$（感知观测，如视频帧）和 $\bm{z}_{1:T}$（解析状态，如物体位置速度），在只提供长度为 $P$ 的配对提示后，让两个预测器各自生成后续轨迹，且不再接收新观测。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 长度为 $P$ 的配对提示 $(x_{1:P}, z_{1:P})$；WBB 用前 3 帧及其状态，DP 只用第 1 帧及其状态 |
| 输出 | 两个预测器各自生成 $t>P$ 的感知序列 $\hat{x}_{t}$ 与解析序列 $\hat{z}_{t}$，每一步的预测都进入双方共享的历史 |
| 成功标准 | 在无条件联合生成下，两个域的平均误差与末步误差都低于统一建模基线；并检验长度外推、适配器容量与方向消融 |
| 评价指标 | 视频用像素 MAE，解析状态用 $\ell_{2}$ 误差（WBB 为球位置，DP 为关节角）；CLEVRER 与 SEVIR 用 MSE |

关键设定是“无条件联合生成”：提示之后没有任何真实观测，两个预测器必须自己生成对方所依赖的历史。这与条件生成或事后融合两条独立轨迹不同，也是论文反复强调的边界条件。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法大致分两类。一类是多流架构或统一单骨干：把不同模态编码后通过交叉注意力或投影进入共享空间，再由一个自回归模型预测。这类方法在条件生成上很成功，但论文认为它们主要对齐表征，较少利用每个模态各自的动态；当两个模态都要自主生成时，单一预测过程要同时拟合两种归纳偏置。另一类是跨模型交互：把一个预训练模型的信息注入另一个，但多为单向适配，或一次只解码一个模态。

**既有路线及其局限**

- 多流/交叉注意力架构（如 LXMERT、ViLBERT 一类）：擅长细粒度信息交换，但通常一个模态作为条件，不要求预测它自身的演化。
- 统一单骨干建模（如 Unified-IO 2、DrivingGPT 一类）：把多模态映射到共同表征后由一个骨干预测；论文指出共享特征空间与共享正则化可能对两个预测目标形成结构性约束。
- 跨模型信息注入（如 Bansal et al. 2024、Jiang et al. 2025）：证明跨模型信息流有益，但依赖单向适配。
- Mixture-of-Transformers 与 Zipper 一类：联合训练或互交互，但一次只解码一个模态，或通过全局自注意力共享。
- 经典混合模型（语音识别中声学模型加语言模型、物理模型加学习修正）：组件通常预测单一轨迹，而不是两个预测器各自生成轨迹并交换修正。

> **缺口一句话**
>
> 现有对齐大多发生在表征层，且跨模型交互多为单向或单模态解码；缺少一种在保留两套异构预测函数的前提下、支持双向纠错与无条件联合生成的对齐机制。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“预测函数之间的耦合方式”，而不是改表征空间或换更大的统一骨干。理由来自一个观察：两个预测器各自已经能从自身历史预测未来，问题不在于它们缺少共享特征，而在于它们无法利用对方历史中自己看不到的信息。例如 WBB 中解析状态漏掉了风，但视频背景纹理能揭示风；DP 中解析规则用欧拉积分，视频能提供对同一动力学的另一种估计。

因此做法是：保留 $f_{x}$ 与 $f_{z}$ 原样，各自加一个方向性适配器。$z\to x$ 适配器让感知预测器读取解析状态历史；$x\to z$ 适配器让解析预测器读取感知历史来修正残差。两个适配器独立训练，训练时各自接收真实历史，推理时在联合 rollout 中互相消费对方生成的预测。

> **改动逻辑**
>
> 不改预测器本身，只改“它能看到什么历史”。这样每个预测器保留自己的归纳偏置与特征，同时通过适配器获得对方历史中的纠错信息；双向闭环让提供修正的一方也能在后续步骤受益。

> **借力点、代价与适用边界**
>
> 借力点：预训练感知模型与规则解析模型都可直接复用，适配器参数量小（WBB 上 Full FA 的 $x\to z$ 为 1.57M、$z\to x$ 为 2.68M，统一基线为 4.00M）。代价：需要时间配对的两种表征；训练时用真实历史、推理时用生成历史，存在训练-推理分布差；双向反馈也可能把错误传回。适用边界：论文假设每个感知观测与解析状态在同一时间步配对；若序列未配对，还需先建立时间对应。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法的核心是把两个已经能独立预测的动力学函数 $f_{x}$ 和 $f_{z}$ 通过两个方向性适配器耦合起来。$f_{x}$ 是从数据学习的感知动力学（如视频 token 自回归 Transformer），$f_{z}$ 是显式规则定义的解析动力学（如物理方程或光流平流）。适配器不替换它们，只让每个预测器在预测时多读一段对方的历史。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 训练 | 配对轨迹 $(\bm{x}_{1:T}, \bm{z}_{1:T})$，教师强制 | 分别优化 $\mathcal{L}_{z\to x}$ 与 $\mathcal{L}_{x\to z}$，适配器参数不相交 |
| 推理 | 长度为 $P$ 的配对提示 | 两个预测器逐步生成 $\hat{x}_{t}$ 与 $\hat{z}_{t}$，每步预测追加到双方历史 |

**从输入到输出的操作步骤**

1. **准备原生预测器**：感知侧用预训练视频模型（WBB/DP 为 VQ-VAE 加 RoFormer）预测下一帧 token；解析侧用规则函数 $f_{z}$ 推进状态，例如 WBB 的重力加碰撞方程、DP 的欧拉积分、SEVIR 的 VET 光流平流。
2. **训练 $z\to x$ 适配器**：把解析状态投影到感知 token 的嵌入空间，与图像 token 拼接成联合序列，用因果掩码让每帧只关注更早时间步的状态；通过 LoRA 微调 Transformer 解码器，最小化感知 token 的负对数似然。
3. **训练 $x\to z$ 适配器**：保持 $f_{z}$ 不变，用一个小型网络 $\epsilon_{\phi}$ 读取近期感知 token（CLEVRER 用注意力模块，SEVIR 用卷积网络），输出对 $f_{z}$ 预测的残差修正，最小化状态预测的平方误差。
4. **联合 rollout**：提示之后，每一步用当前双方历史生成下一帧 token 和修正后的解析状态，再把两者分别追加到各自历史；适配器在推理时消费的是对方生成的预测，而不是真实值。

**公式**

```text
$\hat{x}_{t}=\mathcal{A}_{z\to x}[f_{x}](\hat{x}_{<t},\hat{z}_{<t}),\quad \hat{z}_{t}=\mathcal{A}_{x\to z}[f_{z}](\hat{z}_{<t},\hat{x}_{<t})$
```

**白话：**白话解释：$f_{x}$ 和 $f_{z}$ 仍是各自推进序列的原生函数；$\mathcal{A}_{z\to x}$ 让感知预测器额外读取解析状态历史，$\mathcal{A}_{x\to z}$ 让解析预测器额外读取感知历史。去掉适配器，两个预测器仍能独立运行。

**公式**

```text
$\tilde{z}_{t}=w_{z}\,u_{t}+w_{x}\,\epsilon_{\phi}(x_{<t}),\quad u_{t}=f_{z}(z_{<t})$
```

**白话：**白话解释：解析预测先由规则函数 $f_{z}$ 给出 $u_{t}$，再由感知适配器 $\epsilon_{\phi}$ 给出修正项，两者用标量权重 $w_{z}$、$w_{x}$ 组合成 $\tilde{z}_{t}$。修正项只负责规则函数解释不了的部分。

> **贯穿例子：WBB 中的风**
>
> WBB 的解析状态只记录球的位置和速度，规则函数 $f_{z}$ 考虑重力与地面碰撞，但漏掉了随时间变化的风。视频背景纹理的移动揭示了风的方向和强度。给定前 3 帧及其状态作为提示：$x\to z$ 适配器从近期视频 token 中读出风的影响，修正 $f_{z}$ 预测的球位置；修正后的状态又通过 $z\to x$ 适配器进入视频预测器的历史，帮助它生成后续帧。论文报告，在 WBB 上仅启用 $x\to z$ 就把平均位置误差从 0.5810 降到 0.0523；而只启用 $z\to x$ 时，视频预测器在前 13 步受益于无风状态，之后反而被误导，末步像素 MAE 比不用状态高 19.2%，恢复 $x\to z$ 后转为降低 43.9%。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在四个设定上进行：两个受控仿真 WBB（风影响弹跳球）和 DP（双摆），以及两个压力测试 CLEVRER（多物体碰撞）和 SEVIR（真实风暴临近预报）。主要比较对象是 Full FA 与两个统一基线：Uni-Abs 直接用视频骨干加头预测状态，Uni-Res 预测对原生状态预测的残差。三者从同一预训练视频骨干出发，都能访问双方历史。评价是无条件联合生成，报告平均误差与末步误差，WBB/DP 上为三个适配种子均值加减样本标准差。

*WBB 与 DP 无条件联合生成（训练序列长度，Table 1）*

| 系统 | 模型 | 状态误差 Mean | 状态误差 Final | 像素 MAE Mean ×10³ | 像素 MAE Final ×10³ |
| --- | --- | --- | --- | --- | --- |
| WBB | Uni-Abs | 0.1871 ± 0.0096 | 0.3319 ± 0.0109 | 18.88 ± 0.24 | 25.62 ± 0.24 |
| WBB | Uni-Res | 0.1033 ± 0.0010 | 0.2661 ± 0.0060 | 17.70 ± 0.01 | 23.99 ± 0.07 |
| WBB | Full FA | 0.0512 ± 0.0013 | 0.1495 ± 0.0019 | 17.50 ± 0.10 | 22.50 ± 0.21 |
| DP | Uni-Abs | 0.655 ± 0.010 | 1.988 ± 0.017 | 27.21 ± 0.07 | 44.07 ± 0.25 |
| DP | Uni-Res | 0.896 ± 0.017 | 3.938 ± 0.124 | 32.63 ± 0.26 | 49.60 ± 0.10 |
| DP | Full FA | 0.353 ± 0.031 | 1.328 ± 0.080 | 25.97 ± 0.20 | 42.89 ± 0.84 |

读数字：在训练序列长度上，Full FA 在两个系统的两个域都取得最低的平均与末步误差。WBB 上，FA 与 Uni-Res 使用相同的运动方程，但平均位置误差再降 50.5%；DP 上，FA 相对更好的统一基线 Uni-Abs 把平均角度误差降低 46.1%。这说明仅“能访问运动方程”不足以解释增益，分离的适配器结构本身有贡献。

*长度外推（Table 2，只统计超出训练长度的帧）*

| 模型 | WBB 位置误差 | WBB 像素 MAE ×10³ | DP 角度误差 | DP 像素 MAE ×10³ |
| --- | --- | --- | --- | --- |
| Uni-Abs | 0.8239 ± 0.0107 | 37.90 ± 0.59 | 5.0113 ± 0.0430 | 66.48 ± 0.14 |
| Uni-Res | 2.3426 ± 0.0829 | 38.67 ± 0.47 | 9.6705 ± 0.1141 | 66.43 ± 0.12 |
| Full FA | 0.5013 ± 0.0051 | 35.59 ± 0.22 | 4.7483 ± 0.1391 | 65.97 ± 0.22 |

长度外推时，FA 在 WBB 上相对更好的统一基线 Uni-Abs 把位置误差降低 39.2%、像素 MAE 降低 6.1%；DP 上角度误差保留 5.2% 优势，但三个模型的像素 MAE 相差在 1% 以内。CLEVRER 与 SEVIR 上，Full FA 在两个域的平均与末步 MSE 都是最低：CLEVRER 末步状态误差比 Uni-Abs 低 19.7%，但比 Uni-Res 只低 0.45%；SEVIR 上平均雷达 MSE 比 Uni-Abs 低 12.8%、比 Uni-Res 低 17.8%，平均红外 MSE 分别低 5.15% 和 5.52%。

> **读数字前先看条件**
>
> 这些数字都来自无条件联合生成：提示之后没有任何真实观测，两个预测器必须消费对方生成的预测。WBB/DP 报告三个适配种子的均值加减样本标准差；CLEVRER 的 RGB 用四个种子、状态用三个种子，且作者说明探索时用过测试集，因此这些比较是描述性的；SEVIR 的模型选择在验证集上完成，但最终比较前也曾在测试集上评估过早期模型。长度外推的测试序列与标准长度表不同，且只统计超出训练长度的帧。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“Full FA 在 WBB/DP 两个域的平均与末步误差最低”；S2 支持“FA 与 Uni-Res 同方程但平均位置误差再降 50.5%”；S3 支持“长度外推下 FA 在 WBB 位置误差降低 39.2%”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **方向消融：关闭 $x\to z$ 或 $z\to x$** ｜ 状态：已报告
  - 设置：在推理时禁用单个或两个适配器，不重新训练，保留已适配的空间嵌入；WBB/DP 三个种子，SEVIR 用 60 个验证事件
  - 结果：仅 $x\to z$ 使 WBB 平均状态误差降 91.0%、DP 降 70.3%；仅 $z\to x$ 也降低两系统视频误差。恢复 $x\to z$ 使视频误差在 WBB 降 31.4%、DP 降 2.4%；恢复 $z\to x$ 使状态误差降 2.1% 和 6.7%。SEVIR 上恢复 $x\to z$ 在三个种子的 12 步平均红外误差上均降低，60 分钟时三个区间都包含零
  - 判断：两个方向都有贡献，但收益不对称；提供修正的一方也能从闭环中受益，且这种受益依赖它还能在多大程度上改进对方历史
- **适配器设计：$z\to x$ 的四种接入方式** ｜ 状态：已报告
  - 设置：WBB 上比较输出 logits 融合、输入嵌入融合、交叉注意力、因果自注意力；同一测试子集
  - 结果：平均像素 MAE 分别为 27.9、22.8、20.4、17.5（×10³）；因果自注意力比交叉注意力低 14.3%。提供真实状态时排序不变
  - 判断：让视频模型以因果自注意力关注联合序列优于单点融合或独立交叉注意力
- **适配器容量：提高 LoRA 秩** ｜ 状态：已报告
  - 设置：WBB/DP 上两个更高秩水平（L1、L2），每个单元一个种子；FA 只重训 $z\to x$ 适配器，统一基线共享额外容量
  - 结果：FA 在四个比较中平均状态误差都最低，在三个比较中平均像素 MAE 最低；最高秩时 WBB 平均状态误差比 Uni-Res 低 47.1%，DP 比 Uni-Abs 低 40.4%
  - 判断：增益不是简单由适配器容量解释；但该诊断只有一个种子，且 FA 与基线的秩设置不同
- **历史来源：一步预测、交叉条件生成与联合生成** ｜ 状态：已报告
  - 设置：同一检查点与测试序列，分别提供双方真实历史、只提供对方真实历史、双方都不提供
  - 结果：一步预测时 FA 状态误差在 WBB 比 Uni-Abs 低 97.4%、比 Uni-Res 低 97.9%，DP 低 88.6% 和 94.5%；WBB 上三者视频误差相差在 0.7% 以内，FA 的视频优势只在状态需要生成时出现
  - 判断：FA 的状态修正能力在单步就很强；视频侧的联合生成优势部分来自它帮助生成的状态轨迹
- **条件噪声与历史替换诊断** ｜ 状态：已报告
  - 设置：对冻结模型提供的对方历史加噪或替换为另一序列的历史，观察误差相对干净条件的变化
  - 结果：WBB 两个方向与 SEVIR $x\to z$ 对条件敏感；DP $z\to x$ 几乎不敏感，统一基线在该单元加噪甚至略降误差；WBB 上替换状态使 FA 像素 MAE 变为 2.96 倍，但恢复 $z\to x$ 只降状态误差 2.1%
  - 判断：对对方历史的敏感度本身不能预测反馈收益；反馈收益还取决于对方历史还有多少可改进空间
- **SEVIR 上 $x\to z$ 适配器的输入范围** ｜ 状态：已报告
  - 设置：固定卫星预测器与 $z\to x$ 适配器，比较只读红外图像的适配器与同时读雷达历史和光流平流场的通用适配器
  - 结果：只读红外把平均雷达 MSE 从 625.9 降到 509.9；通用适配器降到 414.6；两者参数量不同（1.49M 对 1.27M 总参数）
  - 判断：解析侧修正同时利用感知历史与自身历史更有效，但该比较未做参数匹配
- **训练时使用生成轨迹而非真实历史** ｜ 状态：未报告
  - 设置：论文在局限中提出：训练时适配器接收真实历史，推理时接收对方生成的预测
  - 结果：材料未报告该实验
  - 判断：论文将其列为未来工作，当前结果不能说明训练-推理分布差的影响
- **未配对序列的时间对应学习** ｜ 状态：未报告
  - 设置：论文假设每个感知观测与解析状态在同一时间步配对
  - 结果：材料未报告未配对设定下的实验
  - 判断：该设定超出论文当前范围，属于自述局限

分析：方向消融是全文最关键的证据。它表明两个方向不是冗余的：$x\to z$ 主要修正解析状态，$z\to x$ 主要改善感知预测，而恢复被关闭的方向能让“提供修正的一方”也受益。但收益高度不对称，且论文用条件噪声与历史替换诊断说明：对对方历史的敏感度不等于反馈收益，反馈收益还取决于对方历史中还有多少可纠正的错误。适配器设计消融显示因果自注意力优于交叉注意力与单点融合，与先前视觉语言模型中的观察一致。容量诊断说明增益不是单纯堆参数，但只有一个种子且秩设置不同，结论应保守看待。

**论文自述局限**

- 假设每个感知观测与解析状态在同一时间步配对；对未配对序列，还需学习如何建立两个历史之间的时间对应。
- 只关注感知与预测；两个预测器互相影响但不作用于底层过程，在决策场景中，基于预测采取的行动会反过来改变被预测的过程。
- 训练时每个适配器接收另一序列的真实历史，rollout 时依赖对方预测生成历史；两个预测器可能有系统性不同的错误，而适配器在两种情况下看到相同训练数据。作者正在研究用生成轨迹训练适配器，以及用预测函数本身的表征来预判轨迹中不出现的错误。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在四个物理预测设定（WBB、DP、CLEVRER、SEVIR）的无条件联合生成中，Full FA 在两个域的平均与末步误差都低于两个统一基线。
- 保留两套预测函数、用独立适配器双向耦合，比把两种动力学压进单一模型更有效；WBB 上 FA 与 Uni-Res 使用相同运动方程，但平均位置误差再降 50.5%。
- 两个方向都有贡献且收益不对称；提供修正的一方也能从闭环中受益，例如 WBB 上恢复 $x\to z$ 使视频误差降 31.4%。
- 因果自注意力作为 $z\to x$ 适配器优于交叉注意力与输入/输出融合；提高适配器容量不能消除 FA 的优势。

**结论成立的条件**

- 两个表征在时间上配对，且只提供初始配对提示、之后无新观测。
- 感知侧有可用的预训练自回归模型，解析侧有显式规则函数；两者结构可以完全不同。
- 评价是无条件联合生成；在一步预测或交叉条件生成下，FA 的优势在部分单元会缩小或消失（如 WBB 视频侧）。
- CLEVRER 的比较是描述性的（探索时用过测试集）；SEVIR 的模型选择在验证集上完成，但最终比较前也曾在测试集上评估过早期模型。

**仍不确定或未覆盖的部分**

- 训练时用真实历史、推理时用生成历史造成的分布差有多大影响，论文未报告用生成轨迹训练适配器的实验。
- 未配对序列如何建立时间对应，论文未覆盖。
- 决策场景中预测器作用于底层过程的情形，论文未覆盖。
- DP 长度外推超过约 35 步后，所有方法的像素误差接近随机配对基线，作者认为共享感知骨干而非对齐方案限制了范围；该判断是作者的分析，材料未提供进一步消融。
- 容量诊断只有一个种子，且 FA 与统一基线的 LoRA 秩设置不同，增益的容量归因仍需更多种子验证。

> **带走一句话**
>
> 当两种表征各自有擅长的预测函数时，对齐的重点不只是把它们映射到同一空间，而是让两套函数在 rollout 中互相读取对方的历史并交换修正；但收益取决于对方历史还有多少可纠正的错误，且需要时间配对与无条件联合生成这两个前提。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.3 表 1 前段落 — “At the training sequence length, Full FA has the lowest mean and final-step errors in both domains on both systems (Table 1).” 支持：Full FA 在 WBB 与 DP 两个域的平均与末步误差都最低。
- **[S2]** §4.3 第 3 段 — “On WBB, Uni-Res improves on Uni-Abs, yet FA uses the same equations as Uni-Res and cuts mean position error by a further $50.5\%$ .” 支持：FA 与 Uni-Res 使用相同运动方程，但平均位置误差再降 50.5%，说明增益不能仅由访问方程解释。
- **[S3]** §4.3 Length extrapolation 段 — “On WBB, FA reduces position error by $39.2\%$ and pixel MAE by $6.1\%$ relative to Uni-Abs, the better unified model on both metrics.” 支持：长度外推下 FA 在 WBB 上相对更好的统一基线降低位置误差 39.2%、像素 MAE 6.1%。
- **[S4]** §4.4 Direction of alignment 段 — “Enabling $x\!\rightarrow\!z$ alone reduces mean state error by $91.0\%$ on WBB and $70.3\%$ on DP.” 支持：仅启用 $x\to z$ 方向就能大幅降低解析状态误差。
- **[S5]** §4.4 Direction of alignment 段 — “Averaged over the rollout, restoring $x\!\rightarrow\!z$ reduces video error by $31.4\%$ on WBB and $2.4\%$ on DP relative to $z\!\rightarrow\!x$ alone.” 支持：恢复 $x\to z$ 让视频预测器从它帮助修正的状态轨迹中受益，收益不对称。
- **[S6]** §4.4 Adapter design 段 — “Among the four designs, causal self-attention achieves the lowest prediction error, reducing mean pixel MAE by $14.3\%$ relative to cross-attention.” 支持：因果自注意力作为 $z\to x$ 适配器优于交叉注意力。
- **[S7]** §4.3 Adapter capacity 段 — “At the highest ranks, its mean state error remains $47.1\%$ below Uni-Res on WBB and $40.4\%$ below Uni-Abs on DP.” 支持：提高适配器容量后 FA 仍保持状态误差优势。
- **[S8]** §4.5 Unconditional co-generation 段 — “On SEVIR, Full FA outperforms both unified models throughout the forecast (Appendix D.7, Figure 14).” 支持：SEVIR 上 Full FA 在整个预报时段优于两个统一基线。
- **[S9]** §4.5 CLEVRER 段 — “These comparisons are descriptive because we also used the test split during exploration (Appendix D.6).” 支持：CLEVRER 比较是描述性的，因为探索时用过测试集。
- **[S10]** §5 Limitations and Future Work 第 1 段 — “We assume that each perceptual observation is paired with an analytic state at the same time step.” 支持：论文自述局限：假设感知观测与解析状态在同一时间步配对。
- **[S11]** §5 Limitations and Future Work 第 3 段 — “During training, each adapter receives the true history of the other sequence. During rollout, it relies on the other predictor to generate that history.” 支持：论文自述局限：训练用真实历史、推理用生成历史，存在分布差。
- **[S12]** §4.4 Direction of alignment 段 — “At the final step, using the uncorrected states increases pixel MAE by $19.2\%$ relative to using no states. Allowing the video predictor to correct those states turns this penalty into a $43.9\%$ reduction (Appendix D, Table 8).” 支持：WBB 上未修正状态在末步反而误导视频预测器，恢复 $x\to z$ 后转为显著收益。
- **[S13]** §4.5 SEVIR 段 — “With $1.27$ M trainable parameters per model, Full FA reduces mean radar MSE by $12.8\%$ relative to Uni-Abs and $17.8\%$ relative to Uni-Res.” 支持：SEVIR 上 Full FA 在参数量 1.27M 下降低平均雷达 MSE。
- **[S14]** §4.5 CLEVRER 段 — “On CLEVRER, Full FA reduces object-state MSE relative to Uni-Abs by $6.6\%$ on average and $19.7\%$ at the final step.” 支持：CLEVRER 上 Full FA 相对 Uni-Abs 降低状态 MSE，但相对 Uni-Res 的末步优势很小。
- **[S15]** §4.4 Direction of alignment 段 — “Conversely, restoring $z\!\rightarrow\!x$ reduces state error by $2.1\%$ and $6.7\%$ relative to $x\!\rightarrow\!z$ alone.” 支持：恢复 $z\to x$ 也能降低状态误差，但幅度较小，收益不对称。

**论文自述局限**

- 论文假设每个感知观测与解析状态在同一时间步配对；对未配对序列，还需学习如何建立两个历史之间的时间对应。
- 论文只关注感知与预测；两个预测器互相影响但不作用于底层过程，在决策场景中，基于预测采取的行动会反过来改变被预测的过程。
- 训练时每个适配器接收另一序列的真实历史，rollout 时依赖对方预测生成历史；两个预测器可能有系统性不同的错误，而适配器在两种情况下看到相同训练数据。作者正在研究用生成轨迹训练适配器，以及用预测函数本身的表征来预判轨迹中不出现的错误。

**建议后续验证**

- 在更多随机种子与参数匹配条件下复现容量诊断，确认 FA 的增益不是由 LoRA 秩设置或单种子波动造成。
- 用对方预测器生成的轨迹训练适配器，检验训练-推理分布差对联合 rollout 误差的影响。
- 在未配对或时间错位的序列上测试时间对应学习方案，检验方法是否仍能交换有效修正。
- 在决策闭环场景中验证：当预测器影响底层过程时，双向函数对齐是否仍带来收益，以及错误反馈是否会被放大。
- 在 CLEVRER 上使用严格未参与模型选择的测试集重新评估，确认描述性比较的结论是否稳健。
- 对 DP 长度外推超过约 35 步后的误差饱和做进一步消融，区分共享感知骨干与对齐方案各自的限制。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47187/fig-01.png)

*图 1：Figure 3 : WBB (top) and DP (bottom), from left to right. Faint overlays show the predictions of the wind-free equations and the Euler integrator, respectively. In WBB, the tilt of the golden markers indicates wind direction and strength; here the markers lean to the right, and the ball drifts away from the wind-free prediction in the same direction. The predictors do not see these overlays. ｜ 出处：https://arxiv.org/html/2612.47187v1/figs/data_example.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47187/fig-02.png)

*图 2：Figure 6 : Example rollouts (seed 0). On CLEVRER (test), dashed lines mark ground-truth object centers. At step 13, both baselines place the rightmost cube too far left. On SEVIR (validation), FA better captures the high-VIL band connecting the two storm cells at 60 minutes. ｜ 出处：https://arxiv.org/html/2612.47187v1/rollout_examples.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47187/fig-03.png)

*图 3：Figure 16 : Additional rollouts on CLEVRER (test) and SEVIR (validation), using the same models and scales as in Figure 6 . The dashed lines mark the horizontal positions of the ground-truth object centers. In both examples, the unified models place the rightmost cylinder too far to the left at step 13, while FA places it closer to its observed position. The radar maps show the evolution of two storms at 20-minute intervals. ｜ 出处：https://arxiv.org/html/2612.47187v1/more_rollout_examples.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
