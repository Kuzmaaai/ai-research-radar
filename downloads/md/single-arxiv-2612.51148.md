# Supervised extrapolation of quantum many-body eigenstates with neural networks

> 单篇精读 · SINGLE

**核心主张：**用对称卷积神经量子态从短链精确基态外推长链波函数，误差仅数个百分点。

- 作者：Shouvik Sur、Sayan Mitra、Chandan Setty
- 机构：未注明
- 发布时间：2027-01-01
- 来源：arXiv preprint · cond-mat.str-el
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cond-mat.str-el
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.51148v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

强关联电子系统的精确对角化（ED）能给出哈密顿量的精确本征态，但受限于希尔伯特空间的指数增长：材料指出，半满 Hubbard 链每增加一个格点，构型数几乎增长四倍，到 $L=14$ 时已超过 $10^{7}$。这意味着 ED 只能处理小尺寸，而物理上关心的热力学极限、长程关联和低能激发都落在 ED 够不到的地方。

现有替代路线各有前提条件：量子蒙特卡洛依赖无符号问题条件，张量网络（如 DMRG）在（准）一维表现好但每个链长、每个参数值都要单独算，有限尺寸标度（FSS）则一次只能外推一个预先选定的观测量。神经量子态（NQS）提供另一条路：用神经网络表示波函数振幅，卷积结构使权重数与链长 $L$ 无关，因此同一组权重原则上可定义任意长度链上的态。但 NQS 在自旋系统上研究较多，在相互作用费米子（如 Hubbard 模型）上因费米子符号结构更难学而探索较少。

这篇论文值得读的地方在于：它把“有限尺寸标度”的对象从单个观测量推广到整个多体波函数——在 $L=6,8,10$ 的 ED 基态上训练一个对称卷积 NQS，不重新训练就外推到 $L=12,14$（对 ED）和 $L=16,20,24$（对 DMRG），并在训练中从未出现的 $U$ 值上评估。如果成立，一次外推就能同时得到所有可由波函数计算的量，包括训练损失里没有的观测量。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于“神经量子态 + 监督学习 + 尺寸外推”这条线，具体任务是：给定小尺寸链的精确基态波函数（ED 数据），学习一个从费米子构型到带符号振幅的映射，使同一网络在更大尺寸和未见过的相互作用强度上仍能近似基态。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 模型 | 开边界一维 $t-t'-U$ Hubbard 链，半满 $N_{\uparrow}=N_{\downarrow}=L/2$，固定 $t'/t=0.7$，$\widetilde{U}\in[6,12]$ |
| 训练输入 | $L=6,8,10$ 的 ED 精确基态振幅；每个尺寸随机取 $15$ 个 $\widetilde{U}$，共 $45$ 个训练系统 |
| 网络输入 | 每个格点的六通道向量：四个占据数 one-hot、子格指标 $s_j=(-1)^{j+1}$、归一化相互作用 $u$ |
| 网络输出 | 每个构型 $\ket{\bm n}$ 的带符号实振幅 $\psi_\theta(\bm n;U)$（差一个归一化） |
| 成功标准 | 在未见过的 $\widetilde{U}$（七个留出值）和更大 $L$ 上，保真度 $F$ 与每格点能量误差 $\Delta E/L$ 足够小，且能复现未参与训练的观测量 |

成功标准里有两个“未见”：未见过的 $U$ 和未见过的 $L$。前者要求网络把 $U$ 当作输入来泛化，后者要求网络权重与 $L$ 无关。材料明确说，评估点包括 $L=12,14$ 对 ED、$L=16,20,24$ 对 DMRG，以及七个训练中从未使用的 $\widetilde{U}$ 值。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，ED 本身受指数墙限制，$L=14$ 已超过 $10^{7}$ 个构型，再大就不可行。第二，量子 MC 和 DMRG 虽然能到更大尺寸，但成功依赖有利条件（无符号问题、准一维），且 DMRG 每个链长、每个参数值都要单独计算，不能“一次训练、多处使用”。第三，FSS 只能一次外推一个预先选定的观测量，无法给出整个波函数，也就无法得到关联函数、纠缠度量等训练时没想到的量。

**前作/既有路线及其局限**

- 精确对角化（ED）：给出精确本征态，但希尔伯特空间指数增长，$L=14$ 已超 $10^{7}$ 构型。
- 量子蒙特卡洛：依赖无符号问题条件，通用性受限。
- 张量网络/DMRG：适合（准）一维，但每个链长和每个参数值需单独计算。
- 有限尺寸标度（FSS）：需要多个小 $L$ 的观测量，且一次只能外推一个观测量。
- NQS 变分优化与迁移：此前主要在自旋系统上探索，且迁移多用于加速大尺寸变分优化；费米子符号结构使电子系统应用较少。

> **缺口一句话**
>
> ED 精确但太小，MC/DMRG 大但依赖条件且逐点计算，FSS 只能逐个观测量外推——缺的是一种能把小尺寸精确波函数整体外推到更大尺寸、并同时给出所有观测量（包括未训练过的）的方法。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“外推的对象”而不是改“求解器”：不去改进 ED 或变分优化，而是把 ED 在小尺寸上给出的完整波函数当作监督信号，训练一个权重数与 $L$ 无关的卷积 NQS，让同一组权重直接定义任意长度链上的态。这样做的借力点是：卷积核的权重数 $N_W=N_h\times 6\times(2r+1)$ 不依赖 $L$，且系统有能隙、关联短程，基态可由局域信息表示，系统尺寸只起次要作用。

> **改动逻辑**
>
> 为什么改这个环节：FSS 的瓶颈是“一次只能外推一个量”，而波函数是信息的源头——外推整个波函数，所有观测量（关联函数、结构因子、纠缠度量）都随之而来。为什么用监督学习而不是变分：ED 在小尺寸上能给出精确本征态，监督信号是精确的；且监督学习不限于基态，激发态也可用同样方式学习。

> **借力点、代价与适用边界**
>
> 借力点：卷积权重与 $L$ 无关；对称性约束把参数从 $2242$ 降到 $562$，既省参数又保证外推时不产生对称性破缺误差；$U$ 作为输入通道实现参数泛化。代价：网络在训练尺寸上就有非零误差，外推的是“带误差的数据”，因此能量精度不如直接用精确训练数据做 FSS（材料显示 FSS 相对误差比网络好两个数量级）。适用边界：材料只在一维 $t-t'-U$ Hubbard 链、固定 $t'/t=0.7$、半满、有能隙的设定下验证；作者指出方法可推广到更高维晶格，但未在材料中验证。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法的核心是把“构型 → 振幅”的映射做成一个对称约束的卷积网络。输入是每个格点的六通道向量，卷积核在 $2r+1$ 个格点的窗口上读取输入，经 $	anh$ 激活后按对称性分组求和，再通过两个读出头分别产生幅度项和符号项，最后逐格点相乘得到整个构型的振幅。下面按输入、网络、输出、训练、评估的顺序展开。

*输入与输出*

| 项目 | 说明 |
| --- | --- |
| 输入 $X_j$ | 六通道：四个占据数 one-hot（$n_j\in\{0,\uparrow,\downarrow,\uparrow\downarrow\}$）、子格指标 $s_j=(-1)^{j+1}$、归一化相互作用 $u=(\widetilde{U}-\widetilde{U}_0)/\Delta\widetilde{U}$ |
| 输出 $\psi_\theta(\bm n;U)$ | 构型 $\ket{\bm n}$ 的带符号实振幅（差一个归一化），由 $\prod_{j=1}^{L}e^{\zeta_j}\tanh S_j$ 给出 |
| 超参数 | $(f_0,r)=(16,2)$，即窗口 $2r+1=5$ 个格点，$N_h=4f_0=64$ 个隐藏神经元/格点 |
| 参数数 | 对称约束后 $562$ 个自由参数（一般网络为 $2242$） |

**从输入到输出的操作步骤**

1. **构造格点输入**：对每个格点 $j$，把占据数 $n_j$ 编码为四维 one-hot，加上子格指标 $s_j=(-1)^{j+1}$ 和归一化相互作用 $u$，组成六通道向量 $X_j$；链两端补 $r$ 个零以处理边界。
2. **卷积预激活**：每个神经元 $(j,\alpha)$ 读取以 $j$ 为中心的 $2r+1$ 个格点窗口，计算 $z_j^\alpha=\sum_{\delta=-r}^{r}\sum_{c=1}^{6}\mathcal{W}_\delta^{\alpha c}X_{j+\delta}^c$。核 $\mathcal{W}$ 与位置 $j$ 无关，因此权重数与 $L$ 无关。
3. **尺寸敏感的激活**：通过 $h_j^\alpha=\tanh(\Gamma^\alpha z_j^\alpha+B^\alpha)$，其中 $\Gamma^\alpha=1+\lambda\gamma^\alpha$，$B^\alpha=b_1^\alpha+\lambda b_2^\alpha$，$\lambda=L_0/L-1$。尺寸信息通过 $\lambda$ 进入，但不进入可训练参数，从而支持跨尺寸迁移。
4. **对称性约束与分组求和**：利用空间反演 $\hat I$ 和时间反演 $\hat T$ 把隐藏神经元分成四元组 $(a_I,a_T,a)$，核张量满足 $\mathcal{W}_\delta^{(a_I,a_T,a)\,c}=(\sigma_c)^{a_I}\mathcal{W}_{(-1)^{a_I}\delta}^{(0,0,a)\,(\tau(c))^{a_T}}$，只需学习 $(0,0,a)$ 块；神经元输出按对称轨道等权求和 $y_j^a=\sum_{a_I,a_T=0,1}h_j^{(a_I,a_T,a)}$。
5. **读出与逐格点乘积**：计算 $\zeta_j=\sum_a v_1^a y_j^a+c_1$ 和 $S_j=\sum_a v_2^a y_j^a+c_2$，输出 $\psi_\theta(\bm n;U)=\prod_{j=1}^{L}e^{\zeta_j}\tanh S_j$。指数项学幅度，$\tanh S_j$ 主要学符号。
6. **训练与评估**：损失 $\mathcal{L}=-\ln F/L+\kappa(E-E_0)/L$，$\kappa=0.1/t$，在 $45$ 个训练系统上训练，每个网络 $10$ 个随机种子（其中 $8$ 个用于评估）。评估时 $L\le 14$ 精确枚举，$L\ge 16$ 用 Metropolis MC 采样（$256$ 条独立链）；$S(q)$ 则用转移矩阵精确计算。

**公式**

```text
$\psi_\theta(\bm n;U)=\prod_{j=1}^{L}e^{\zeta_j}\tanh S_j$
```

**白话：**白话解释：每个格点 $j$ 产生两个数：$\zeta_j$ 控制振幅的幅度（指数项恒正），$S_j$ 经 $\tanh$ 产生一个在 $(-1,1)$ 之间的符号因子（也贡献幅度）。把 $L$ 个格点的因子相乘，就得到整个构型 $\ket{\bm n}$ 的带符号振幅。$\zeta_j$ 和 $S_j$ 都是隐藏神经元输出 $y_j^a$ 的线性组合，因此整个网络是局域因子的乘积，具有关联乘积态（CPS）的形式。

**公式**

```text
$\mathcal{L}=-\frac{\ln F}{L}+\kappa\,\frac{E-E_0}{L}$
```

**白话：**白话解释：第一项是保真度 $F$ 的对数损失，按格点数归一，惩罚每一个学错的振幅；第二项是每格点能量误差，$\kappa=0.1/t$ 控制权重，额外惩罚那些“保真度看不出来但会抬高能量”的错误，尤其是符号错误。两项相加就是训练目标。

> **贯穿例子：一个 $L=14$ 构型的振幅怎么算出来**
>
> 取 $L=14$、$\widetilde{U}=9$（训练中未出现）的一个半满构型 $\ket{\bm n}$，例如 $n_1=\uparrow,n_2=\downarrow,\dots$。第一步，每个格点 $j$ 的六通道输入由占据数 one-hot、$s_j=(-1)^{j+1}$ 和 $u=(9-\widetilde U_0)/\Delta\widetilde U$ 组成。第二步，卷积核在 $5$ 格点窗口上做加权和得到 $z_j^\alpha$，经 $\tanh(\Gamma^\alpha z_j^\alpha+B^\alpha)$ 激活，其中 $\lambda=L_0/14-1$ 把尺寸信息注入。第三步，对称性把 $64$ 个神经元分成 $16$ 组四元组，每组等权求和得 $y_j^a$。第四步，两个读出头给出 $\zeta_j$ 和 $S_j$，逐格点相乘得到 $\psi_\theta(\bm n;9)$。这个数就是网络对该构型振幅的预测；对所有 $1.2\times 10^{7}$ 个构型重复，就得到整个波函数，再与 ED 比较保真度和能量。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：训练用 $L=6,8,10$ 的 ED 基态，每个尺寸 $15$ 个随机 $\widetilde U\in[6,12]$，共 $45$ 个系统；评估用七个训练中未出现的 $\widetilde U$（$6.37,7.04,7.44,7.76,9,9.61,11.18$），在 $L=12,14$ 对 ED、$L=16,20,24$ 对 DMRG（TeNPy，键维 $512$，截断误差 $\le 6.4\times 10^{-11}$）。每个网络 $10$ 个种子，其中 $8$ 个用于评估，所有数字指这 $8$ 个。

*外推结果（数字来自材料）*

| 评估点 | 参考 | 保真度 $F$ | 每格点能量误差 | 相对能量误差 |
| --- | --- | --- | --- | --- |
| $L=14$ | ED | $0.979$–$0.995$ | $\Delta\tilde E/L=0.0036$–$0.0093$ | $1.5$–$2.3\%$ |
| $L=24$ | DMRG | $0.92$–$0.98$ | $\Delta\widetilde E/L=0.0065$–$0.0174$ | $2.6$–$4.3\%$ |
| $L=24$ 的 $S(\pi)$ | DMRG | — | — | 低估 $1.2$–$4.0\%$ |

数字解读：在 $L=14$（所有构型对网络都是新的），保真度在 $0.979$–$0.995$，每格点能量误差是能量的 $1.5$–$2.3\%$；到 $L=24$（超过最大训练尺寸两倍多），保真度 $0.92$–$0.98$，能量误差 $2.6$–$4.3\%$。误差在最小 $U$ 处最大，材料归因于电荷和自旋涨落增强。能量误差随 $L$ 线性但缓慢增长：在 $\widetilde U=9$ 时，$L=12$ 到 $14$ 每加两个格点增加 $0.9\times 10^{-3}t$，$L=16$ 到 $24$ 平均每两个格点增加 $0.8\times 10^{-3}t$。此外，网络在 $L=24$ 复现了未参与训练的 $S(q)$ 的两个特征（中间 $q$ 的权重耗尽和 $q=\pi$ 附近的增强），$S(\pi)$ 只低估 $1.2$–$4.0\%$。

> **读数字前先看条件**
>
> 这些数字是在固定 $t'/t=0.7$、半满、开边界、有能隙的一维 $t-t'-U$ Hubbard 链上得到的；$L\le 14$ 的参考是 ED，$L\ge 16$ 的参考是 DMRG（键维 $512$，截断误差 $\le 6.4\times 10^{-11}$），不是精确解。$L\ge 16$ 的期望值用 Metropolis MC 采样（$256$ 条链），统计误差取八个种子中最大者，因为局域能量有重尾；$504$ 个收敛值中 $496$ 个满足 $\hat R<1.05$，最大 $1.078$。$L=12,14$ 还用于选择最优网络架构，因此它们既是测试点也参与了架构选择。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持主结果：$L=14$ 对 ED 的保真度与能量误差范围、$L=24$ 对 DMRG 的保真度与能量误差范围，以及 $S(\pi)$ 的低估幅度。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **符号学习（$\tanh S_j$ 因子）** ｜ 状态：已报告
  - 设置：对比完整网络与“SYM-16”变体（架构上不能学符号），以及 ED 波函数去掉符号（$A_{\bm n}\to|A_{\bm n}|$）
  - 结果：去掉符号的 ED 态相对能量误差 $0.6$–$7.1\%$，在 $L\le 14$ 的 $35$ 个点中 $28$ 个超过网络误差；$\widetilde U\gtrsim 7.4$ 时完全丢符号比学错幅度代价更大；网络学到的符号能恢复大部分符号能量
  - 判断：符号学习是能量精度的关键设计，保真度对符号不敏感（无符号态 $F\ge 0.98$）
- **尺寸信息注入方式（$\lambda$ 调制激活 vs 作为输入通道）** ｜ 状态：已报告
  - 设置：材料注 3 比较两种方案：把 $L$ 通过 $\lambda=L_0/L-1$ 调制 $\Gamma,B$，或把 $L$ 作为第七个输入通道
  - 结果：作为输入通道“found to lead to inferior performance of the network”
  - 判断：作者选择 $\lambda$ 调制激活，理由是 $L$ 是红外截断而非哈密顿量参数
- **局域读出 vs 全局读出** ｜ 状态：已报告
  - 设置：材料 §II.1 提到 $\zeta_j,S_j$ 采用 $j$ 依赖的局域策略，与全局策略对比
  - 结果：局域策略在未见 $U$ 和 $L$ 上泛化更好
  - 判断：局域读出是泛化的有效设计
- **对称性约束（参数从 $2242$ 降到 $562$）** ｜ 状态：未报告
  - 设置：材料给出对称约束后的参数数 $562$ 与一般网络 $2242$ 的对比，并说明对称性保证外推时不产生对称性破缺误差
  - 结果：材料未报告去掉对称约束后的性能对比实验
  - 判断：对称约束的参数节省和对称性保证是设计事实，但其对泛化精度的定量贡献未在材料中做消融
- **与有限尺寸标度（FSS）的对比** ｜ 状态：已报告
  - 设置：用 $L=6,8,10$ 的训练能量做 $E/L=e_\infty+a/L+b/L^2$ 拟合外推，与网络能量比较
  - 结果：FSS 相对误差至多 $4.6\times 10^{-5}$（$L=14$）和 $1.1\times 10^{-4}$（$L=24$），比网络好两个数量级
  - 判断：对单个观测量，FSS 更准；网络的价值在于外推整个波函数、一次给出所有观测量
- **激发态外推** ｜ 状态：未报告
  - 设置：材料在结论中讨论方法可用于激发态，但未报告激发态实验
  - 结果：未报告
  - 判断：激发态外推是论文提出的方向，不是已验证结果

分析：符号学习是能量精度的关键——材料用式 (17) 说明，负振幅构型只占总概率 $0.04$–$0.5\%$，保真度对符号是二阶不敏感，但能量是一阶敏感，去掉符号会带来 $0.6$–$7.1\%$ 的相对能量误差。网络学到的符号在 $\widetilde U\gtrsim 7.4$ 时能恢复大部分符号能量，且“幅度固定为 ED 值、符号用网络预测”时误差最低，说明网络能量误差主要来自幅度学习而非符号。尺寸信息注入方式（$\lambda$ 调制 vs 输入通道）和局域读出策略都有材料报告的对比结论。对称性约束的参数节省是事实，但去掉约束的性能对比材料未报告。与 FSS 的对比说明：网络外推的是带误差的数据（训练尺寸上就有非零误差），所以单个观测量精度不如 FSS；但 FSS 只能外推预先选定的量，网络外推整个波函数。

**论文自述局限**

- 网络在训练尺寸上就有非零误差，外推的是带误差的数据，因此单个观测量（如能量/格点）精度不如直接用精确训练数据做 FSS（材料 §IV.3）。
- 能量误差随 $L$ 缓慢增长，且误差在最小 $U$ 处最大，材料归因于电荷和自旋涨落增强（材料 §IV.1）。
- 材料指出 $\varepsilon_L$ 的弱线性斜率可能源于小 $L$ 训练集（$L=6,8$）中的体-边混合（材料 §IV.1）。
- 材料未明确列出其他自述局限；例如更高维、无隙系统、其他 $t'/t$ 值均未在材料中验证。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 一个 $562$ 个尺寸无关权重的对称卷积 NQS，在 $L\le 10$ 的 ED 基态上训练后，不重新训练即可在 $L=24$ 给出保真度 $0.92$–$0.98$、能量误差 $2.6$–$4.3\%$ 的基态近似（对 DMRG）。
- 同一网络在训练中未出现的 $U$ 值上有效，说明 $U$ 作为输入通道实现了参数泛化。
- 外推的波函数能复现未参与训练的观测量 $S(q)$，$S(\pi)$ 低估 $1.2$–$4.0\%$。
- 网络学到了对能量关键的符号结构，即使保真度对符号不敏感。
- 方法原则上可用于激发态，但材料未报告激发态实验。

**结论成立的条件**

- 一维开边界 $t-t'-U$ Hubbard 链，半满，固定 $t'/t=0.7$，$\widetilde U\in[6,12]$。
- 系统有能隙（自旋和电荷激发均有能隙），关联短程，基态可由局域信息表示。
- 训练数据是 ED 精确基态，尺寸 $L=6,8,10$；评估参考 $L\le 14$ 为 ED，$L\ge 16$ 为 DMRG（键维 $512$）。
- 对称性约束（空间反演、时间反演）在训练和评估中一致使用。

**仍不确定或未覆盖的部分**

- 更高维晶格、无隙系统、其他 $t'/t$ 值未在材料中验证。
- 激发态外推只有讨论，没有实验数据。
- 去掉对称性约束的性能对比、不同 $f_0$ 或 $r$ 的消融未在材料中报告。
- 与并发工作（材料注 added 提到的两项）的定量比较未在材料中给出。
- 训练尺寸上非零误差的来源（架构 vs 有限尺寸效应）材料只做了部分区分，未完全分离。

> **带走一句话**
>
> 把有限尺寸标度的对象从“一个观测量”换成“整个波函数”：用对称卷积 NQS 在短链 ED 数据上监督训练，一次外推就能在长链上同时得到所有观测量——代价是单个量的精度不如 FSS，收益是信息量和通用性。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 材料 §IV.1 第 1 段 — “At $L=14$ , where all configurations of the Hubbard chain are new for the network, the fidelity with the exact (ED) ground state lies in the range $F=0.979$ – $0.995$ and $\Delta\tilde{E}/L=0.0036$ – $0.0093$ , i.e. $1.5$ - $2.3\%$ of the energy.” 支持：主结果：$L=14$ 对 ED 的保真度与每格点能量误差范围。
- **[S2]** 材料 §IV.1 第 1 段 — “At $L=24$ , more than twice the largest training size, the fidelity with the DMRG ground state is $F=0.92$ - $0.98$ and $\Delta\widetilde{E}/L={0.0065}$ - ${0.0174}$ , or $2.6$ - $4.3\%$ of the DMRG energy.” 支持：主结果：$L=24$ 对 DMRG 的保真度与能量误差范围。
- **[S3]** 材料 §IV.4 第 4 段 — “The maximum of $S(q)$ is located at $q=\pi$ for every independently trained network at all investigated values of $L$ and $U$ , leading to an underestimation of $S(\pi)$ by only $1.2$ – $4.0\%$ at $L=24$ in the seed-averaged results.” 支持：主结果：未训练观测量 $S(q)$ 的外推精度。
- **[S4]** 材料 §IV.2 第 1 段 — “In the basis used here the configurations with negative amplitudes carry approximately $0.04$ - $0.5\%$ of the total probability at $L=6$ - $14$.” 支持：消融分析：负振幅构型概率很小，保真度对符号不敏感。
- **[S5]** 材料 §IV.2 第 1 段 — “In particular, the ED ground state with $A_{\bm n}\mapsto|A_{\bm n}|$ has a relative energy error of $0.6$ – $7.1\%$ , which exceeds the error of the network at $28$ of the $35$ points on the $(L,U)$ plain with $L\leq 14$ and grows with $U$.” 支持：消融分析：去掉符号的能量代价大于网络误差，符号学习是关键设计。
- **[S6]** 材料 §IV.3 第 1 段 — “The result agrees with the exact energies to a relative error of at most $4.6\times 10^{-5}$ at $L=14$ and $1.1\times 10^{-4}$ at $L=24$ [dashed lines in Fig. 2(b)], two orders of magnitude better than the network.” 支持：消融分析：与 FSS 对比，单个观测量上 FSS 精度更高。
- **[S7]** 材料 §II.2 第 6 段 — “Thus, the number of free parameters is reduced from $N_{\rm params}=30N_{h}+5N_{h}+2$ to $30f_{0}+5f_{0}+2$ : for $f_{0}=16$ this is $562$ instead of the general network’s naive parameter count $2242$ .” 支持：方法：对称性约束把参数从 $2242$ 降到 $562$。
- **[S8]** 材料 §II.1 第 4 段 — “This definition of $\vec{\bm{h}}$ (we use $\vec{O}$ and $\bm{O}$ to represent vectors over the internal index and site index, respectively) decouples the system-size information from the trainable parameters of the CNN which facilitates the transfer of the trained network across system sizes.” 支持：方法：尺寸信息通过 $\lambda$ 注入而不进入可训练参数，支持跨尺寸迁移。
- **[S9]** 材料 §III 第 1 段 — “We fix $(f_{0},r)=(16,2)$ and train the network on exact ground states at $L=6$ , $8$ and $10$ , with $15$ values of $\widetilde{U}$ drawn at random in the interval $[6,12]$ at each size.” 支持：实验设置：训练尺寸、超参数与训练数据量。
- **[S10]** 材料 §III 第 2 段 — “We test at $\widetilde{U}=9$ and at six held-out values, $\widetilde{U}=6.37$ , $7.04$ , $7.44$ , $7.76$ , $9.61$ and $11.18$ ; none of the seven was used in training.” 支持：实验设置：七个留出的 $U$ 值均未参与训练。
- **[S11]** 材料 §IV.1 第 2 段 — “Specifically, at $\widetilde{U}=9$ it increases by $0.9\times 10^{-3}t$ per two added sites between the exact sizes $L=12$ and $14$ , and on average by $0.8\times 10^{-3}t$ per two sites between $L=16$ and $24$ ( $3.3\times 10^{-3}t$ over eight sites, with a standard deviation of $0.7\times 10^{-3}t$ over the seeds).” 支持：主结果：能量误差随 $L$ 缓慢线性增长。
- **[S12]** 材料 §II.1 第 6 段 — “Here, we have chosen a local strategy (i.e. $j$ -dependent) for learning both features of $\psi_{\theta}$ because it was found to lead to better generalization at unseen $U$ and $L$ than a global strategy.” 支持：消融分析：局域读出策略比全局策略泛化更好。
- **[S13]** 材料 §III 第 1 段 — “The fidelity term penalizes every wrong amplitude; the energy term additionally penalizes those errors in the learned amplitudes that cost energy, and in particular wrong signs.” 支持：方法：损失函数中能量项额外惩罚符号错误。
- **[S14]** 材料 §IV.4 第 3 段 — “The NQS reproduces both features without having been explicitly trained on spin correlations.” 支持：主结果：网络复现了未参与训练的观测量特征。
- **[S15]** 材料 §IV.3 第 1 段 — “The limitation of the network is visible before any transfer in $L$ : on its own $45$ training systems the relative energy error is non-zero, which is in contrast to the “training” or fitting data that the FSS uses which are exact.” 支持：消融分析：网络外推的是带误差的数据，这是其相对 FSS 的局限。

**论文自述局限**

- 网络在训练尺寸上就有非零误差，外推的是带误差的数据，因此单个观测量（如能量/格点）精度不如直接用精确训练数据做 FSS（材料 §IV.3）。
- 能量误差随 $L$ 缓慢增长，且误差在最小 $U$ 处最大，材料归因于电荷和自旋涨落增强（材料 §IV.1）。
- 材料指出 $\varepsilon_L$ 的弱线性斜率可能源于小 $L$ 训练集（$L=6,8$）中的体-边混合（材料 §IV.1）。
- 材料未明确列出其他自述局限；更高维、无隙系统、其他 $t'/t$ 值均未在材料中验证。

**建议后续验证**

- 在更高维晶格（如二维 Hubbard 模型）上验证尺寸外推是否仍成立，材料只声称方法可推广但未验证。
- 在无隙系统或不同 $t'/t$ 值上测试外推精度，材料只固定 $t'/t=0.7$ 且系统有能隙。
- 做去掉对称性约束的消融实验，定量评估对称约束对泛化精度的贡献（材料只报告了参数数对比）。
- 用 ED 或 DMRG 数据验证激发态外推，材料只讨论了可能性而未报告实验。
- 与材料注 added 提到的两项并发工作做定量比较，材料未给出对比数字。
- 分离训练误差与有限尺寸效应：在更大训练尺寸（如 $L=12$）上训练后外推，检验误差来源。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
