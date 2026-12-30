# On JEPA Isotropy

> 单篇精读 · SINGLE

**核心主张：**线性JEPA的ERM最优性由预测谱平坦（预测各向同性）决定，而非编码器各向同性。

- 作者：Thomas Y. L. Lin、Han Liu、Jerry Yao-Chieh Hu
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.LG
- 方向：WAM
- 任务：WAM · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47036v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

JEPA（Joint-Embedding Predictive Architecture）是近年自监督学习的重要范式：它联合训练一个上下文编码器和一个预测器，用上下文块的嵌入去预测目标块的嵌入。一个被广泛采用的关键配方，是对编码器的边缘嵌入施加各向同性约束——要么通过架构设计，要么通过分布正则化。

但论文指出，这些配方只正则化编码器，忽略了预测器——而预测器正是JEPA区别于普通联合嵌入架构（JEA）的定义性组件。因此“JEPA的损失到底在优化什么”仍不清楚。这篇论文值得读的地方在于：它用有限样本ERM分析把这个问题讲清楚，并给出一个直接作用在预测上的正则器，在MNIST和CIFAR图像任务上降低了测试风险和训练-测试差距。

论文围绕三个问题展开：(Q1) 嵌入维度如何塑造JEPA的特征学习与风险下降；(Q2) 什么条件让编码器与预测器的联合学习达到最优；(Q3) 为什么编码器各向同性配方在实践中有效，以及它们被什么统一。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于自监督学习的理论分析线，具体是JEPA的经验风险最小化（ERM）的有限样本分析。它不提出新的预训练范式，而是回答“JEPA在优化什么、何时最优”。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 数据样本 $z\in\mathbb{R}^{D}$，掩码分布 $\mathcal{D}$ 采样一个上下文块 $m_c$ 和 $K\geq 1$ 个目标块 $m_{t,k}$；上下文 $Z=z_{\mathrm{ctx}}$，目标嵌入 $Y$ 为堆叠的 $K$ 个目标嵌入 |
| 输出 | 端到端线性映射 $B=WA\in\mathbb{R}^{Kd\times D_x}$（编码器 $A$ 与预测器 $W$ 的复合），以及其秩-$r$ ERM 估计 $\widehat{B}_r$ |
| 成功标准 | 在有限样本下给出 $\mathcal{R}_K(\widehat{B}_r)$ 相对秩-$r$ oracle 风险的界（oracle inequality），并识别使超额风险最小的条件；实践中用潜空间测试风险与训练-测试差距衡量 |

理论分析在若干假设下进行：目标编码器（教师）冻结（Assumption 2.1），端到端映射线性（Assumption 2.2），矩阵级分析进一步假设编码器线性、预测器对每个目标块线性（Assumption 2.3）。论文引用Li et al. [17] 的发现：冻结教师训练在同等算力下可匹配或超过基于EMA的JEPA。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有JEPA的各向同性配方，其理由来自几个方向：类比典型自监督方法、证明它能防止表示坍缩和早期训练坍缩、或限定在特定目标函数上。更根本的问题是，这些配方只正则化编码器，而忽略预测器。由于JEPA的风险只通过复合 $g\circ f$ 依赖编码器和预测器，单独约束编码器并不能决定端到端映射的谱条件。

**既有路线及其局限**

- 架构式各向同性（如I-JEPA等）：通过架构设计施加各向同性，但论文指出其理由多来自类比或防坍缩，未刻画JEPA损失在优化什么。
- 分布正则化式各向同性（Whitening、VICReg、Gaussian-embedding、LeJEPA）：只约束编码器边缘嵌入，忽略预测器；论文指出它们各自选择了一个规范（gauge），但未说明为何有效、彼此关系如何。
- 对比学习与谱方法的理论：研究对比目标、增强图或潜在类假设下的下游误差，但没有预测器，不把预测器当作秩瓶颈。
- 深度线性JEPA的隐式偏置分析（Littwin et al. [29]）：解释训练动力学为何避免噪声重建目标，但关注优化而非经验风险最小化。

> **缺口一句话**
>
> 现有JEPA各向同性配方只约束编码器、忽略预测器，因此不清楚JEPA损失在优化什么，也缺少一个能统一这些配方并给出有限样本最优性条件的理论。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的改动逻辑是：不去改编码器或预测器中的某一个，而是把注意力放到端到端映射 $B=WA$ 上。原因是JEPA的风险只通过复合 $g\circ f$ 依赖编码器和预测器；嵌入瓶颈 $d$ 等价于对 $B$ 的秩约束 $\mathrm{rank}(B)\leq d$。于是JEPA的ERM就变成了降秩回归（reduced-rank regression, RRR）问题，可以直接用标准的oracle inequality来分析。

> **为什么改这个环节**
>
> 把嵌入瓶颈写成秩约束后，风险自然分解为oracle风险（由能预测多少特征决定）和超额风险（由预测谱的条件数决定）。前者靠增加互补目标块、学习更多特征来降低，直到饱和于瓶颈 $d$；后者靠让预测谱平坦来降低。因此最优性条件应落在端到端映射的谱上，而不是编码器边缘分布上。

> **借力点、代价与适用边界**
>
> 借力点：RRR的闭式解（截断SVD）与标准oracle inequality，使有限样本分析可行；规范不变性（gauge invariance）说明编码器各向同性只是端到端映射的一种分解选择。代价：分析依赖冻结教师与线性假设，不覆盖深度编码器的表示依赖特征学习或EMA/联合更新目标网络的耦合动力学。适用边界：结论针对线性化JEPA的ERM；非线性实验只作为经验佐证。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分三层：先把线性冻结教师JEPA化为降秩回归并给出闭式解；再用oracle inequality把风险分解为oracle风险与超额风险；最后识别使超额风险最小的谱条件（预测各向同性），并把它转成可实践的正则器。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 理论化归 | 上下文 $Z$、堆叠目标嵌入 $Y$、嵌入维度 $d$ | 秩约束映射 $B=WA$，$\mathrm{rank}(B)\leq d$；RRR闭式解 $B_r^\star=[T_K]_r\Sigma_{ZZ}^{-1/2}$ |
| 风险分解 | 样本 $(Z_i,Y_i)$、$T_K=\Sigma_{YZ}\Sigma_{ZZ}^{-1/2}$、$H_K=T_K^\top T_K$ | oracle风险 $\mathcal{R}_K^\star(r)$ 与超额风险界（Theorem 3.16） |
| 最优条件 | 预测 $P_K=T_K\widetilde{Z}$ 的协方差谱 | 预测各向同性：$\lambda_1(H_K)=\cdots=\lambda_d(H_K)$ |
| 正则器 | 内在预测输出 $\widehat{P}_K^{\mathrm{int}}=\widehat{U}_K^\top\widehat{W}\widehat{A}Z$ | 最大熵正则 $\mathcal{R}_{\mathrm{PI}}$（式4.3） |

**操作步骤**

1. **化为降秩回归**：在冻结教师与线性假设下，把编码器-预测器对 $(W,A)$ 的优化等价为对 $B=WA$ 的秩约束优化；由RRR闭式解，$B_r^\star=[T_K]_r\Sigma_{ZZ}^{-1/2}$，其中 $T_K=\Sigma_{YZ}\Sigma_{ZZ}^{-1/2}$ 是白化后的OLS解，$[\cdot]_r$ 表示截断SVD到前 $r$ 个奇异值。
2. **刻画秩增长与饱和**：预测秩 $r_{\mathrm{pop}}(K)=\mathrm{rank}(T_K)$ 随目标块数 $K$ 单调不减；当新目标块在白化OLS解中贡献了此前核空间之外的方向时严格增长，直到饱和于 $D_x$。嵌入瓶颈 $d$ 进一步把可用秩限制在 $\min\{r,\mathrm{rank}(T_K)\}$。
3. **分解风险并给出oracle inequality**：oracle风险随保留特征数增加而下降，直到饱和于瓶颈 $d$；超额风险由 $T_K$ 的谱条件数控制。Theorem 3.16 给出 $\mathcal{R}_K(\widehat{B}_r)\leq\mathcal{R}_K^\star(r)+\frac{3r\lambda_1(H_K)}{K}(\frac{\macc@depth\char 1\relax\macc@set@skewchar\macc@nested@a 111{}_n(\delta)}{\macc@depth\char 1\relax\macc@set@skewchar\macc@nested@a 111{}_{K,r}-\macc@depth\char 1\relax\macc@set@skewchar\macc@nested@a 111{}_n(\delta)})^2$。
4. **识别预测各向同性**：在固定迹 $\mathrm{Tr}(H_K)=\tau$ 下，平坦谱 $\lambda_1(H_K)=\cdots=\lambda_d(H_K)=\tau/d$ 唯一最小化超额风险界（Theorem 4.2），并在高斯模型下最小化期望超额风险（Proposition 4.3）。
5. **构造最大熵正则器**：预测各向同性只规定协方差谱，最大熵补全是在迹 $\tau$ 下取 $N(0,\frac{\tau}{d}I_d)$。用Cramér–Wold定理把“所有方向标准正态”近似为在随机单位向量集合 $\mathcal{A}$ 上平均Epps–Pulley统计量，得到式(4.3)的正则器，作用在内在预测输出上。

**公式**

```text
\mathcal{R}_K(\widehat{B}_r)\leq\underbrace{\frac{1}{K}\left(\mathbb{E}[\|Y-B_{\mathrm{OLS}}^{\mathrm{raw}}Z\|^2]+\sum_{j>r}\sigma_j(T_K)^2\right)}_{\mathcal{R}_K^\star(r)}+\underbrace{\frac{3r\lambda_1(H_K)}{K}\left(\frac{\macc@depth\char 1\relax\macc@set@skewchar\macc@nested@a 111{}_n(\delta)}{\macc@depth\char 1\relax\macc@set@skewchar\macc@nested@a 111{}_{K,r}-\macc@depth\char 1\relax\macc@set@skewchar\macc@nested@a 111{}_n(\delta)}\right)^2}_{\text{excess risk}}
```

**白话：**白话解释：左边是学到的秩-$r$预测器的风险。右边第一项是oracle风险——即使知道真实分布、用最好的秩-$r$映射也会有的误差，它由两部分组成：不可约的噪声项，以及被截断掉的奇异值平方和 $\sum_{j>r}\sigma_j(T_K)^2$（保留更多特征就减小）。第二项是超额风险——有限样本估计带来的额外误差，它正比于最大特征值 $\lambda_1(H_K)$，反比于相对谱间隙 $\macc@depth\char 1\relax\macc@set@skewchar\macc@nested@a 111{}_{K,r}=(\sigma_r-\sigma_{r+1})/\sigma_1$ 与噪声水平 $\macc@depth\char 1\relax\macc@set@skewchar\macc@nested@a 111{}_n(\delta)$ 的差。谱越平坦，$\lambda_1$ 越小、间隙越大，超额风险界越小。

> **贯穿例子：两个目标块、嵌入维度2的线性JEPA**
>
> 设上下文 $Z\in\mathbb{R}^{D_x}$，$K=2$ 个目标块，嵌入维度 $d=2$。白化后的OLS解 $T_K$ 把 $Kd=4$ 行堆叠起来，其奇异值 $\sigma_1\geq\sigma_2\geq\sigma_3\geq\sigma_4$。若 $\mathrm{rank}(T_K)=4>d$，嵌入瓶颈只能保留前2个奇异值，oracle风险含尾部 $\sigma_3^2+\sigma_4^2$。此时 $H_K=T_K^\top T_K$ 的非零特征值为 $\lambda_1=\sigma_1^2,\lambda_2=\sigma_2^2$。若 $\sigma_1\gg\sigma_2$，相对间隙 $\macc@depth\char 1\relax\macc@set@skewchar\macc@nested@a 111{}_{K,2}=(\sigma_2-\sigma_3)/\sigma_1$ 很小，超额风险界很大；若通过增加互补目标块或正则化使 $\sigma_1\approx\sigma_2$（预测各向同性），则 $\lambda_1$ 下降、间隙增大，超额风险界变小，而oracle风险在固定迹下不变。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验分两部分。合成实验：线性高斯模型上的冻结教师线性实验，总体算子已知、无非线性优化；报告超额风险、总体风险、预测秩、异质性水平、相对间隙平方和有效秩。真实图像实验：非线性JEPA任务，上下文为图像左半、目标为右半，预测器目标是右半的冻结16维嵌入；取与左半的前16个典型变量并除以典型相关，使最佳线性预测具有单位协方差。数据为sklearn 8×8 digits、28×28 MNIST、32×32 CIFAR-10/100，不使用标签，像素归一化到[0,1]。

*表1（节选）：真实图像上的正则器比较（10个种子的均值±标准误，正则权重按潜风险选择）*

| 任务 | 目标 | 潜风险 | 训练-测试差距 | 像素MSE | 时间 |
| --- | --- | --- | --- | --- | --- |
| 8×8 digits | 无正则 | 5.656±0.142 | 5.649±0.143 | 10.23±0.19 | 2.16±0.01 s (1.00×) |
| 8×8 digits | 编码器正则 | 4.303±0.099 | 3.291±0.080 | 10.42±0.19 | 2.38±0.01 s (1.10×) |
| 8×8 digits | 预测正则 | 3.575±0.105 | 1.506±0.080 | 7.69±0.09 | 2.39±0.01 s (1.11×) |
| 8×8 digits | 预测+编码 | 3.571±0.104 | 1.530±0.078 | 7.88±0.14 | 2.93±0.02 s (1.36×) |
| MNIST CNN | 无正则 | 0.357±0.001 | 0.250±0.003 | 3.571±0.008 | 12.84±0.03 s (1.00×) |
| MNIST CNN | 编码器正则 | 0.365±0.002 | 0.190±0.002 | 3.554±0.009 | 13.85±0.18 s (1.08×) |
| MNIST CNN | 预测正则 | 0.334±0.001 | 0.075±0.001 | 3.531±0.009 | 14.39±0.18 s (1.12×) |
| MNIST CNN | 预测+编码 | 0.360±0.002 | 0.138±0.002 | 3.541±0.009 | 15.47±0.06 s (1.20×) |
| CIFAR-10 CNN | 无正则 | 0.538±0.004 | 0.448±0.006 | 3.395±0.003 | 14.60±0.02 s (1.00×) |
| CIFAR-10 CNN | 编码器正则 | 0.525±0.003 | 0.340±0.006 | 3.378±0.003 | 14.97±0.04 s (1.02×) |
| CIFAR-10 CNN | 预测正则 | 0.477±0.002 | 0.143±0.005 | 3.377±0.002 | 16.00±0.13 s (1.10×) |
| CIFAR-10 CNN | 预测+编码 | 0.514±0.003 | 0.264±0.007 | 3.370±0.003 | 17.20±0.21 s (1.18×) |
| CIFAR-100 CNN | 无正则 | 0.541±0.003 | 0.455±0.005 | 3.673±0.003 | 14.49±0.03 s (1.00×) |
| CIFAR-100 CNN | 编码器正则 | 0.526±0.004 | 0.337±0.005 | 3.649±0.002 | 14.93±0.04 s (1.03×) |
| CIFAR-100 CNN | 预测正则 | 0.480±0.003 | 0.150±0.003 | 3.641±0.003 | 16.30±0.12 s (1.13×) |
| CIFAR-100 CNN | 预测+编码 | 0.515±0.003 | 0.263±0.004 | 3.640±0.003 | 17.00±0.24 s (1.17×) |

数字解读：论文报告，在所有任务上，预测侧正则化在每个种子上都把潜测试风险降到编码器侧正则化之下；相对编码器侧正则化，潜测试风险在8×8 digits、MNIST、CIFAR-10/100上分别降低17%、9%、9%、9%，训练-测试差距分别降低54%、60%、58%、55%。在小数据8×8 digits上，补全的像素MSE也降低26%。值得注意的是，编码器侧正则化让嵌入比预测侧正则化更各向同性，却让预测更不各向同性、更不高斯——这与Theorems 4.5和4.6一致：预测各向同性把编码器各向同性作为规范选择包含在内。预测侧正则化单独把白化编码器嵌入的高斯性距离在CIFAR-10/100上降低35%和37%，而编码器侧正则化没有，说明嵌入作为副产品更接近各向同性高斯。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持“预测侧正则化在所有任务上降低潜测试风险”的结论；S2支持“相对编码器侧正则化的百分比降幅”；S3支持“编码器各向同性被预测各向同性包含”的理论对应。

> **读数字前先看条件**
>
> 这些数字来自：10个确定性种子、正则权重按潜风险选择、不使用标签、像素归一化到[0,1]；8×8 digits用MLP，MNIST和CIFAR用卷积编码器（16维嵌入）、线性预测器和卷积像素头；预测器目标是右半的冻结16维嵌入，且取前16个典型变量并除以典型相关使最佳线性预测具有单位协方差。因此这些结果是在特定嵌入构造与超参选择下的比较，不能直接外推到其他嵌入维度、其他目标构造或端到端联合训练的目标网络。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **预测侧正则 vs 编码器侧正则 vs 两者结合** ｜ 状态：已报告
  - 设置：四个目标：无正则、编码器侧（对编码器嵌入施加高斯性惩罚，如LeJEPA的SIGReg）、预测侧（式4.3作用于预测）、两者结合；均加均值与协方差的矩匹配项；10个种子，权重按潜风险选择
  - 结果：预测侧在所有任务上潜测试风险最低；两者结合在8×8 digits上潜风险3.571±0.104与预测侧3.575±0.105几乎相同，在MNIST/CIFAR上反而高于预测侧（如MNIST 0.360 vs 0.334）
  - 判断：编码器侧正则化在预测侧正则化之外没有带来额外收益，与“预测各向同性包含编码器各向同性”的理论一致
- **合成实验：饱和后增加弱方向目标块** ｜ 状态：已报告
  - 设置：线性高斯模型，冻结教师线性实验，总体算子已知；在预测秩饱和于d后沿弱方向增加目标块
  - 结果：Figure 1显示相对间隙平方和与有效秩上升，超额风险与总体风险下降，与Proposition 3.12一致
  - 判断：饱和后额外目标块通过平衡谱降低超额风险
- **合成实验：RRR化归、秩增长、可辨识性、瓶颈下界、oracle inequality、预测各向同性、规范分解的验证** ｜ 状态：已报告
  - 设置：Figures 3,4,5,6,7,8,10
  - 结果：论文称这些图确认了相应理论主张
  - 判断：中间理论主张得到合成实验佐证
- **权重衰减选择规范（Proposition 4.8）的实验验证** ｜ 状态：材料缺失
  - 设置：材料未提供针对该命题的独立消融实验
  - 结果：材料未报告
  - 判断：无法判断该命题是否有专门实验验证
- **非线性/深度编码器下预测各向同性理论的直接验证** ｜ 状态：未报告
  - 设置：理论假设线性冻结教师；真实图像实验是非线性JEPA，但只比较正则器效果
  - 结果：材料未报告对非线性情形理论条件的直接检验
  - 判断：理论在非线性情形的适用性未被直接验证
- **自适应教师或联合更新目标网络的消融** ｜ 状态：不适用
  - 设置：论文假设冻结教师，未设置EMA或联合更新目标网络的对照
  - 结果：材料未报告
  - 判断：该设定下不存在此组件，谈不上消融

分析：最有信息量的消融是“预测+编码”组合。如果编码器侧正则化提供了预测侧正则化之外的独立收益，组合应显著优于单独预测侧；但表中组合在8×8 digits上与预测侧几乎持平，在MNIST和CIFAR上反而更差。这与理论图景一致：预测各向同性约束的是端到端映射的谱，编码器各向同性只是其一种规范选择，因此额外施加编码器约束不会改善最优性条件，反而可能干扰优化。合成实验则从另一侧支持理论：饱和后沿弱方向增加目标块，提升有效秩、降低超额风险，对应Remark 3.14的“第二次饱和”。

**论文自述局限**

- 结果适用于线性化JEPA与冻结目标编码器，不覆盖深度编码器中依赖表示的特征学习。
- 不覆盖EMA或联合更新目标网络的耦合训练动力学。
- 自适应教师与非线性特征学习留作未来工作。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在冻结教师与线性假设下，JEPA的ERM等价于降秩回归，秩-$r$解为 $B_r^\star=[T_K]_r\Sigma_{ZZ}^{-1/2}$。
- oracle风险随编码器保留更多特征而下降，直到饱和于嵌入瓶颈 $d$；超额风险由预测谱的条件数控制。
- 在固定迹下，预测各向同性（$H_K$ 的平坦谱）唯一最小化超额风险界，并在高斯模型下最小化期望超额风险。
- 预测各向同性通过规范选择包含Whitening、VICReg、Gaussian-embedding、LeJEPA等编码器各向同性配方；反向不成立。
- 最大熵正则器（式4.3）在MNIST和CIFAR图像任务上降低潜测试风险与训练-测试差距，并使嵌入作为副产品更接近各向同性高斯。

**结论成立的条件**

- 目标编码器冻结（Assumption 2.1），端到端映射线性（Assumption 2.2/2.3）。
- 理论最优性条件在固定迹 $\mathrm{Tr}(H_K)=\tau$ 与固定oracle风险下成立；Proposition 4.3还要求高斯模型与 $n\geq N(d,K,D_x,\tau,\sigma)$。
- 真实图像实验的结论依赖特定嵌入构造（右半冻结16维嵌入、前16个典型变量除以典型相关）、10个种子、按潜风险选权重、不使用标签。
- 预测各向同性包含编码器各向同性是单向的；编码器各向同性单独不蕴含预测各向同性。

**仍不确定或未覆盖的部分**

- 深度非线性编码器中依赖表示的特征学习，以及EMA或联合更新目标网络的耦合动力学，论文明确未覆盖。
- 自适应教师与非线性特征学习留作未来工作。
- Proposition 4.8（权重衰减选择规范）是否有专门实验验证，材料未提供。
- 正则器在其他嵌入维度、其他目标构造或更大规模数据上的表现，材料未报告。

> **带走一句话**
>
> JEPA的最优性条件应落在端到端预测的谱上：让预测谱平坦（预测各向同性），编码器各向同性只是它的一种规范选择；在冻结教师、线性化与固定迹的条件下，这一条件给出最强的超额风险保证，并在图像任务上以预测侧正则器实现。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.2 Results 第1段 — “On all tasks, prediction-side regularization lowers the latent test risk below encoder-side regularization on every seed (Table 1).” 支持：预测侧正则化在所有任务、每个种子上都降低潜测试风险到编码器侧正则化之下。
- **[S2]** §5.2 Results 第1段 — “Relative to encoder-side regularization, it lowers the latent test risk by 17%, 9%, 9%, and 9% and the train–test gap by 54%, 60%, 58%, and 55% on $8{\times}8$ digits, MNIST, and CIFAR-10/100.” 支持：相对编码器侧正则化的潜测试风险与训练-测试差距降幅。
- **[S3]** §5.2 Results 第1段 — “Encoder-side regularization makes the embedding more isotropic than prediction-side regularization, yet leaves its predictions less isotropic and less Gaussian.” 支持：编码器各向同性不蕴含预测各向同性，与Theorems 4.5和4.6的单向包含一致。
- **[S4]** §1 Introduction 第2段 — “More fundamentally, these recipes regularize only the encoder and ignore the predictor, the defining component of JEPA beyond plain Joint-Embedding Architectures (JEAs).” 支持：现有各向同性配方只正则化编码器、忽略预测器，这是论文要填补的缺口。
- **[S5]** §3.1 Proposition 3.1 — “the optimization (3.1) is reduced-rank regression (Definition A.1) with $p=D_{x}$ , $q=Kd$ , covariate $Z\in\mathbb{R}^{D_{x}}$ , and response $Y\in\mathbb{R}^{Kd}$ .” 支持：线性冻结教师JEPA的ERM等价于降秩回归。
- **[S6]** §4.1 Theorem 4.2 — “At $r=d$ , the isotropic spectrum ${\color[rgb]{0,0,0}\lambda_{1}(H_{K})=\cdots=\lambda_{d}(H_{K})=\tau/d}$ uniquely minimizes both excess-risk guarantees:” 支持：固定迹下预测各向同性唯一最小化超额风险界。
- **[S7]** Appendix B Limitations — “Our results hold for a linearized JEPA with a frozen target encoder, so they do not cover representation-dependent feature learning in deep encoders or the coupled training dynamics of EMA or jointly updated target networks.” 支持：论文自述局限：线性化与冻结教师假设，不覆盖深度编码器特征学习与EMA/联合更新动力学。
- **[S8]** §5.2 Results 第1段 — “Prediction-side regularization alone lowers the Gaussianity distance of the whitened encoder embedding by 35% and 37% on CIFAR-10/100, while encoder-side regularization does not (Figures 16 and 17), showing that the embedding moves closer to an isotropic Gaussian as a byproduct.” 支持：预测侧正则化使嵌入作为副产品更接近各向同性高斯。
- **[S9]** §5.1 Results — “There, adding target blocks along weak directions raises ${\color[rgb]{0,0,0}\macc@depth\char 1\relax\macc@set@skewchar\macc@nested@a 111{}_{K,d}^{2}}$ and $r_{\mathrm{eff}}(H_{K})$ and lowers both the excess and population risks, as Proposition 3.12 suggests.” 支持：合成实验中饱和后沿弱方向增加目标块降低超额与总体风险。
- **[S10]** §5.2 Setup — “The context is the left half of an image and the target is the right half. The predictor targets a frozen $16$ -dimensional embedding of the right half.” 支持：真实图像实验的任务设定与嵌入构造条件。

**论文自述局限**

- 结果适用于线性化JEPA与冻结目标编码器，不覆盖深度编码器中依赖表示的特征学习。
- 不覆盖EMA或联合更新目标网络的耦合训练动力学。
- 自适应教师与非线性特征学习留作未来工作。

**建议后续验证**

- 在非冻结教师（EMA或联合更新目标网络）设定下检验预测各向同性正则器是否仍降低测试风险与训练-测试差距。
- 在深度非线性编码器上直接检验预测谱条件与超额风险的关系，而不只比较正则器效果。
- 改变嵌入维度、目标块构造与典型变量预处理方式，检验表1结论的稳健性。
- 对Proposition 4.8（权重衰减选择规范）设计独立实验验证。
- 在更大规模数据与更多任务上复现预测侧正则器相对编码器侧正则化的降幅。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47036/fig-01.png)

*图 1：Figure 2 : Half-completions on MNIST. Cell labels give the target-half pixel MSE of each held-out sample, which is lowest in every row with the predictive regularizer. ｜ 出处：https://arxiv.org/html/2612.47036v1/exp_jepa_mnist_samples.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47036/fig-02.png)

*图 2：Figure 11 : $8\times 8$ digit completion examples. The left half is observed, and the pixel head renders each objective’s prediction of the right half . ｜ 出处：https://arxiv.org/html/2612.47036v1/exp_jepa_digits_samples.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47036/fig-03.png)

*图 3：Figure 12 : CIFAR-10 completion examples. The left half is observed, and the pixel head renders each objective’s prediction of the right half . ｜ 出处：https://arxiv.org/html/2612.47036v1/exp_jepa_cifar10_samples.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47036/fig-04.png)

*图 4：Figure 13 : CIFAR-100 completion examples. The left half is observed, and the pixel head renders each objective’s prediction of the right half. ｜ 出处：https://arxiv.org/html/2612.47036v1/exp_jepa_cifar100_samples.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
