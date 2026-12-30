# Which Noise Levels Matter in Diffusion on Discrete Data? Learning and Sampling via Log-Sobolev Inequalities

> 单篇精读 · SINGLE

**核心主张：**离散扩散中哪些噪声层必须学好：LSI给出学习带与采样遗忘尺度

- 作者：Yi Han、Hai-Xiao Wang
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · stat.ML
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv stat.ML
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47148v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

扩散模型在图像和离散数据上都被广泛使用：前向过程逐步加噪，反向过程用学到的分数（score）逐步去噪。一个绕不开的工程问题是：噪声水平从几乎干净到几乎纯噪声，训练到底该在哪些层上花力气？实践中训练权重集中在中间层，但中间层的边界大多来自启发式或经验调参。论文开篇就把这个问题摆出来：对离散序列，哪些噪声层必须学准，不同层的误差又如何影响生成？

论文用两比特例子直观说明为什么中间层关键：数据律 $\mu$ 给 $(1,1)$ 和 $(-1,-1)$ 分别赋概率 $\frac{3}{4}$ 和 $\frac{1}{4}$，模型律 $\nu$ 把权重反过来。低噪声时两个模态孤立，分数只指向最近的模态，权重错了分数误差也几乎为零；高噪声时模态合并，最优去噪器塌向均值，两个律几乎无法区分；只有在中间噪声，模态重叠让相对权重塑造高密度区的分数，两个噪声律又仍然可分。

这篇论文值得读的地方在于，它不满足于“中间层重要”的经验说法，而是对满足离散对数 Sobolev 不等式（LSI，常数 $C$）的序列律，给出学习与采样两条线的定量答案：学习时高斯噪声需要一个有限带，单层会指数级失效；均匀替换噪声下任意单个足够低的层就够；采样时高于某个与序列长度无关的尺度后误差会被遗忘，低噪声误差只按 $\log C$ 累积。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于扩散模型的理论分析这条线，具体是离散序列扩散的统计可辨识性与采样误差传播。研究对象是长度（维度）为 $d$ 的离散序列 ${\mathbf{X}}=({\textnormal{X}}_{1},\dots,{\textnormal{X}}_{d})\in\mathcal{S}={\mathcal{A}}^{d}$，字母表 ${\mathcal{A}}$ 的字母被嵌入 $\mathds{R}^{m}$ 中互异点，两两距离至多 $R$。论文分析两种前向过程：高斯噪声（加 $\sigma{\mathbf{G}}$，去噪估计分数 $\nabla\log p_{\sigma}$）和均匀替换噪声（独立把字母替换为均匀随机字母，学习匹配相邻概率比）。

任务被拆成两个明确的问题。问题一（学习）：假设学到的分数来自单一模型律 $\nu$，问哪些受限的噪声层集合——一个有限带 $[\alpha,\beta]$，甚至单个层——仍能以与维度无关的乘性因子控制 KL 散度，以及这个因子必须多大。问题二（采样）：不假设单一模型律，采样器从高噪声出发用任意学到的分数反向运行，问高于哪个噪声层后反向过程会遗忘早期错误，以及低层误差在最终 KL 和总变差距离中如何累积。

成功标准是给出带显式常数依赖的定理：学习侧要说明带端点如何随 $d$ 变化、价格（price）如何依赖 $C(\nu)$ 和字母表大小；采样侧要说明遗忘尺度是否与 $d$ 无关、误差累积是线性还是对数。论文还要求这些界在比特情形下是尖锐的，即端点、截断代价和主导对数常数都达到最优阶。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在几个地方。首先，训练权重集中在中间层是经验事实，但边界缺乏理论依据；论文指出 Karras 等、Choi 等、Dieleman 等的权重方案边界“largely on heuristics or empirical tuning”。其次，标准采样收敛分析把分数误差沿整条轨迹累加而不利用收缩，导致误差随轨迹长度线性增长；论文点名 Chen 等、Benton 等、Conforti 等属于这类。第三，已有的混合分布 LSI 界随支撑直径或分量间散度恶化，而离散序列的支撑直径可以按 $\sqrt{d}$ 增长；Srinivasan 的路线要求混合律本身满足欧氏 LSI，但非退化离散分布不满足欧氏 LSI。

**前作/既有路线及其局限**

- 经验权重方案（Karras 等 2022；Choi 等 2022；Dieleman 等 2022）：中间层加权有效，但边界靠启发式，没有回答“哪些层必须学准”。
- 单层价格刻画（Koehler 等 2022）：用对数 Sobolev 常数刻画无限制密度的单层价格，但多层退火问题未解决。
- 两分量高斯混合（Dennehy 等 2026）：需要噪声层达到分量间距，该间距可能随 $d$ 增长；论文利用序列空间乘积结构把上界降到单字母尺度。
- 均匀噪声的通用马尔可夫链 LSI 界（Hilder 等 2026）：随最小概率质量的倒数（至少 $|{\mathcal{A}}|^{d}$）缩放；论文用 $C(\nu)$ 替代。
- 离散扩散采样误差界（Chen 和 Ying 2024；Zhang 等 2025；Yuan 等 2026）：要么沿全轨迹累加无收缩，要么收缩率随 $d$ 退化，除非坐标依赖受控。
- 混合分布 LSI 界（Bardet 等 2018；Chen 等 2021；Schlichting 2019；Adamczak 等 2026）：随支撑直径或分量间散度恶化，两者都随 $d$ 增长。
- Ising 模型的离散到高斯转移（Genovese 等 2026）：依赖相邻质量比有界，排除硬约束律。

> **缺口一句话**
>
> 离散序列扩散缺少一个与序列长度无关的噪声层理论：既不知道学习必须覆盖哪段噪声带、单层为何不够，也不知道采样从哪一层起能遗忘错误、低层误差为何只按对数累积。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改的环节是“噪声层本身的功能不等式常数”，而不是训练目标权重或网络结构。理由在于：de Bruijn 恒等式把 KL 散度沿噪声路径的下降率精确等于分数误差，因此只要知道噪声律的对数 Sobolev 常数，就能把“带内看到的误差”和“带上端残留的 KL”分开；采样侧同理，只要噪声律的 LSI 常数在某个尺度后接近纯噪声，就能证明反向过程遗忘早期错误。于是核心问题变成：离散序列加噪后的混合分布，其欧氏 LSI 常数能否与 $d$ 无关？

> **改动逻辑**
>
> 离散律本身不满足欧氏 LSI，支撑直径又随 $\sqrt{d}$ 增长，直接套混合分布界必然随 $d$ 恶化。论文的借力点是序列空间的乘积结构：单字母替换的欧氏长度至多 $R$，所以只要噪声达到单字母尺度，混合分布的 LSI 常数就由干净律的离散 LSI 常数 $C$ 控制，而与 $d$ 无关。

具体借力分三步：先证明离散 LSI 常数在均匀替换噪声下“存活”（survival），再证明一个普适的信道比较——对任意序列律，高斯噪声在均方估计中透露的信息不多于匹配水平的均匀替换噪声（domination），最后用有界 $\chi^{2}$ 强度无记忆信道的熵收缩（contraction）把比较转成高斯噪声的 LSI。均匀噪声的结果只需要第一步，高斯噪声的结果三步都要。

> **代价与适用边界**
>
> 代价是界里出现指数因子 $e^{R^{2}/\sigma^{2}}$：噪声低于单字母尺度时，LSI 常数可以指数级变大，这正是单层高斯噪声失效的根源。适用边界是干净律必须有有限的离散 LSI 常数 $C$：乘积律、弱相互作用 Ising 模型、均匀偶校验串、满足近似熵张量化的律都可以；但若支撑分裂成汉明距离至少三的两部分，则 $C=\infty$，相关界不适用。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法节讲清论文如何从输入走到输出。输入是数据律 $\mu$、模型律 $\nu$（或采样器学到的分数/速率）以及噪声层；输出是学习侧关于 KL 和总变差的界、采样侧关于 KL 和总变差的界。所有界都通过同一个机制得到：用 de Bruijn 恒等式把 KL 沿噪声路径的下降写成分数误差的积分，再用噪声律的 LSI 常数控制带上端的残留。

*输入与输出*

| 环节 | 输入 | 输出 |
| --- | --- | --- |
| 学习（高斯） | 数据律 $\mu$、模型律 $\nu$、带 $[\alpha,\beta]$ | KL 与总变差界，价格 $\Lambda(\beta)=\frac{\beta^{2}+s_{\nu}}{2(\beta^{2}-R^{2})}$ |
| 学习（均匀） | 数据律 $\mu$、模型律 $\nu$、单层 $t$ | KL 界，价格 $C(\nu)+\frac{1}{2}$ |
| 采样（高斯） | 数据律 $\mu$、任意学到的分数 $\hat{b}_{\sigma}$、起止层 | KL 界，高于 $4s_{\mu}$ 的误差按 $1/\sigma$ 衰减 |
| 采样（均匀） | 数据律 $\mu$、任意学到的速率 $\hat{\omega}$、起止时间 | KL 界与总变差界，高于 $t_{\mathrm{f}}$ 的误差指数衰减 |

**操作步骤**

1. **步骤一：把 KL 沿噪声路径分解**：用 de Bruijn 恒等式 $\frac{{\rm d}}{{\rm d}\sigma^{2}}\operatorname{KL}(p_{\sigma}\|q_{\sigma})=-\tfrac{1}{2}{\mathcal{L}}_{\mathrm{SM}}(\sigma)$ 和均匀噪声的马尔可夫链类比，把 $\operatorname{KL}(p_{\alpha}\|q_{\alpha})$ 写成带内积分加带上端残留 $\operatorname{KL}(p_{\beta}\|q_{\beta})$。
2. **步骤二：用噪声律的 LSI 常数控制带上端**：由单层不等式 $\operatorname{KL}(p_{\sigma}\|q_{\sigma})\leq\tfrac{1}{4}C_{\mathrm{LS}}(q_{\sigma}){\mathcal{L}}_{\mathrm{SM}}(\sigma)$，只要 $C_{\mathrm{LS}}(q_{\beta})$ 有界，带上端残留就被 ${\mathcal{L}}_{\mathrm{SM}}(\beta)$ 控制，得到带界。
3. **步骤三：证明与维度无关的 LSI 常数**：对高斯噪声，通过均匀噪声三步走：存活（$C(\lambda_{t})\leq\zeta_{t}^{2}C(\lambda)+\kappa_{{\mathcal{A}}}$）、支配（高斯噪声的 $\chi^{2}$ 强度至多 $e^{R^{2}/\sigma^{2}}-1$，被匹配的均匀噪声支配）、收缩（有界 $\chi^{2}$ 强度信道的熵收缩），得到 $C_{\mathrm{LS}}(q_{\sigma})\leq A(\sigma)$。
4. **步骤四：确定带端点与价格**：下端取舍入尺度 $\sigma_{\delta}^{2}=\frac{R_{\min}^{2}}{8\log((|{\mathcal{A}}|-1)d/\delta)}$ 以保证干净律总变差可控；上端取 $\sqrt{2}R$ 或更高，价格随 $\beta$ 增大趋近 $\frac{1}{2}$。
5. **步骤五：采样侧用连接尺度证明遗忘**：由 Corollary 5.2，$\sigma\geq R$ 时 $C_{\mathrm{LS}}(p_{\sigma})\leq 2(\sigma^{2}+s_{\mu})$，连接尺度 $s_{\mu}=R^{2}[1+2(e+1)(C(\mu)+\kappa_{{\mathcal{A}}})]$。高于 $4s_{\mu}$ 的误差权重按 $1/\sigma$ 衰减，低于该尺度的误差按 $\log(\sigma_{\mathrm{c}}/\alpha)$ 累积。

**公式**

```text
$C_{\mathrm{LS}}(q_{\sigma})\leq 4\sigma^{2}\Big[1+\big(e^{R^{2}/\sigma^{2}}+1\big)\big(C(\nu)+\kappa_{{\mathcal{A}}}\big)\Big]$
```

**白话：**白话解释：$q_{\sigma}$ 是模型律加高斯噪声后的混合分布，$C_{\mathrm{LS}}$ 是它的欧氏对数 Sobolev 常数；$\sigma$ 是噪声标准差，$R$ 是字母嵌入的最大两两距离，$C(\nu)$ 是干净模型律的离散 LSI 常数，$\kappa_{{\mathcal{A}}}$ 是单字母常数（$1\leq\kappa_{{\mathcal{A}}}\leq\log(2|{\mathcal{A}}|)$）。整体说：噪声越大，常数越接近纯高斯的 $2\sigma^{2}$ 量级；噪声越小，指数因子 $e^{R^{2}/\sigma^{2}}$ 越大，但始终不显式依赖序列长度 $d$。

> **贯穿例子：两比特律的带与单层**
>
> 取 $\mu$ 在 $(1,1)$ 和 $(-1,-1)$ 上赋 $\frac{3}{4}$ 和 $\frac{1}{4}$，$\nu$ 交换权重，比特嵌入 $\pm 1$ 故 $R=2$，$C(\mu)=C(\nu)=\log 3$。在 $\sigma^{2}=0.1$ 的单层，KL 散度是 $0.55$，而该层看到的加权分数误差只有 $7\cdot 10^{-5}$，单层价格约 $0.55/(2\cdot 7\cdot 10^{-5})$ 量级，远大于带的价格。取带 $[\alpha^{2},2R^{2}]=[0.1,8]$，带内捕获 $0.44$，上端残留 $0.11$，实际价格约 $0.62$，而定理 3.1 的普适上界是 $9.7$。这说明带能看见单层看不见的差异，而普适界是保守的。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置是理论定理而非数值基准。学习侧假设分数来自单一模型律 $\nu$，比较数据律 $\mu$ 与 $\nu$ 的噪声律；采样侧不假设单一律，直接比较采样器输出律与数据律 $\mu$。所有结果对满足离散 LSI 常数 $C$ 的序列律成立，字母表大小 $|{\mathcal{A}}|$、嵌入直径 $R$、序列长度 $d$ 是显式参数。

*主要理论结果汇总*

| 结果 | 噪声 | 结论 | 关键依赖 |
| --- | --- | --- | --- |
| 定理 3.1(b) | 高斯学习 | 带 $[\alpha,\beta]$ 足够，价格 $\Lambda(\beta)=\frac{\beta^{2}+s_{\nu}}{2(\beta^{2}-R^{2})}$ | 上端与 $d$ 无关；$\beta^{2}=2R^{2}$ 时价格 $\frac{3}{2}+(e+1)(C(\nu)+\kappa_{{\mathcal{A}}})$ |
| 定理 3.1(c) | 高斯学习 | 干净律总变差需达到舍入尺度 $\sigma_{\delta}$ | 下端随 $d$ 仅对数变化；比特 $d=1000,\delta=0.01$ 时带约 $[0.21,2\sqrt{2}]$ |
| 命题 3.2 | 高斯学习 | 两比特律在 $\sigma_{\delta}$ 处 ${\mathcal{L}}_{\mathrm{SM}}\leq 2(2\log(d/\delta))^{3/2}(\delta/d)^{2}$ 而 $\operatorname{KL}\geq\frac{9}{32}$ | 单层失效 |
| 定理 3.3 | 高斯学习 | 单层指数 $e^{R^{2}/\sigma^{2}}$ 在高维尖锐 | 需 $d\geq e^{2R^{2}/\sigma^{2}}$ |
| 定理 3.4(b) | 均匀学习 | 任意单层 $t>0$ 足够，价格 $C(\nu)+\frac{1}{2}$ | 与 $d$ 无关 |
| 定理 3.6 | 比特 | 带价格 $\frac{1}{2}(1+0.78\frac{C_{\star}}{\beta^{2}})\leq\Lambda\leq 30(1+\frac{C_{\star}}{\beta^{2}})$ | 均匀单层价格 $\frac{1}{70}(1+\rho_{t}^{2}C_{\star})\leq\Lambda\leq 1+\rho_{t}^{2}C_{\star}$ |
| 定理 4.1 | 高斯采样 | 高于 $4s_{\mu}$ 的误差按 $w(\sigma)\asymp 1/\sigma$ 衰减；均匀误差 $\varepsilon^{2}$ 时 KL 贡献 $\varepsilon^{2}[\log\frac{\sigma_{\mathrm{c}}}{\alpha}+\frac{5}{2}(1-w(\beta))]$ | 对数项系数 $\frac{1}{2}$ 最优 |
| 定理 4.2 | 均匀采样 | 高于 $t_{\mathrm{f}}$ 的误差指数衰减；KL 贡献至多 $(\frac{1}{4}\log(1+C(\mu))+\frac{9}{2}\log(2\|{\mathcal{A}}\|))\varepsilon^{2}$ | 对数项系数 $\frac{1}{4}$ 最优 |
| 定理 4.3 | 均匀采样 | 训练误差下总变差 $\leq\TV(\hat{\mu}_{T},\mu_{T})+\frac{\varepsilon}{2}\sqrt{(2+M)(\frac{1}{2}\log\bar{C}+\frac{5}{2})}+\varepsilon^{2}(T-\tau)$ | 主导项与运行长度无关 |

读数字时要注意：这些是定理给出的上界，不是实测误差。例如两比特例子中定理 3.1 的普适价格上界是 $9.7$，而实际价格约 $0.62$，说明界是保守的。定理 3.6 的上下界相差约 30 倍，只确定阶而非精确常数。定理 4.1 和 4.2 的对数项系数 $\frac{1}{2}$ 和 $\frac{1}{4}$ 被定理 4.4 证明是尖锐的，但这是比特情形下的最坏情况构造。

> **读数字前先看条件**
>
> 所有界都假设干净律有有限离散 LSI 常数 $C$；若支撑分裂成汉明距离至少三的两部分则 $C=\infty$，界不适用。高斯学习带的下端 $\sigma_{\delta}$ 依赖 $d$ 和失败概率 $\delta$，上端 $\sqrt{2}R$ 与 $d$ 无关但依赖字母嵌入直径。采样界的遗忘尺度 $s_{\mu}$ 依赖 $C(\mu)$，若 $C(\mu)$ 随 $d$ 多项式增长，对数项变为 $O(\varepsilon^{2}\log d)$。定理 4.3 还要求学习速率有下界 $\hat{\omega}_{i,a}\geq e^{-M}\omega_{i,a}$。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持高斯学习带价格公式；S2 支持单层高斯失效的指数；S3 支持均匀噪声单层足够。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **高斯学习：带 vs 单层** ｜ 状态：已报告
  - 设置：同一模型律 $\nu$，比较有限带 $[\alpha,\beta]$ 与单层 $\sigma$ 控制 KL 的价格
  - 结果：带价格 $\Lambda(\beta)=\frac{\beta^{2}+s_{\nu}}{2(\beta^{2}-R^{2})}$；单层价格 $\frac{1}{4}A(\sigma)$ 含 $e^{R^{2}/\sigma^{2}}$，定理 3.3 证明高维下指数尖锐
  - 判断：高斯噪声下单层不够，必须覆盖从舍入尺度到单字母尺度的带
- **均匀学习：单层 vs 带** ｜ 状态：已报告
  - 设置：均匀替换噪声下任意单层 $t>0$ 控制 KL
  - 结果：价格 $C(\nu)+\frac{1}{2}$，与 $t$ 和 $d$ 无关；定理 3.6(b) 给出比特下界 $\frac{1}{70}(1+\rho_{t}^{2}C_{\star})$
  - 判断：均匀噪声下任意单个足够低的层就够，不需要带
- **LSI 假设 vs Poincaré 假设** ｜ 状态：已报告
  - 设置：把离散 LSI 弱化为 Poincaré 不等式，考察带是否仍控制 KL
  - 结果：定理 3.7(a) 总变差仍受控；定理 3.7(b) 构造 $C_{\mathrm{P}}(\nu)\leq\frac{5}{4}$ 的律使有界带内积分趋于零而 $\operatorname{KL}(p_{\beta}\|q_{\beta})\to\infty$
  - 判断：Poincaré 不足以控制 KL，LSI 是必要的；总变差控制只需 Poincaré
- **带端点最优性（比特）** ｜ 状态：已报告
  - 设置：命题 3.5 用偶/奇校验均匀律检验下端；定理 3.6 检验上端价格
  - 结果：下端 $\sigma^{2}=(1+\eta)/(2\log d)$ 时两律不可分，舍入尺度最优；上端价格随 $\beta^{2}$ 增大趋近 $\frac{1}{2}$，$\beta^{2}$ 需达到连接尺度才能与 $C_{\star}$ 无关
  - 判断：带两端点和截断代价在比特下达到最优阶
- **采样误差累积：对数 vs 线性** ｜ 状态：已报告
  - 设置：定理 4.1/4.2 给出对数累积；定理 4.4 构造多尺度相关比特块证明对数必要
  - 结果：高斯 KL 主导系数 $\frac{1}{2}$、均匀 KL $\frac{1}{4}$、均匀总变差 $\sqrt{\log C_{\star}}$ 均被下界匹配
  - 判断：对数累积不可去除，且主导常数最优
- **采样遗忘尺度：高斯 vs 均匀** ｜ 状态：已报告
  - 设置：比较高斯噪声高于 $4s_{\mu}$ 的 $1/\sigma$ 衰减与均匀噪声高于 $t_{\mathrm{f}}$ 的指数衰减
  - 结果：高斯权重 $w(\sigma)=\min\{1,\sqrt{\frac{\sigma_{\mathrm{c}}^{2}+s_{\mu}}{\sigma^{2}+s_{\mu}}}\}$；均匀权重 $w(t)=\min\{1,e^{-(t-\tau-t_{\mathrm{f}})/(2\kappa_{{\mathcal{A}}})}\}$
  - 判断：两种噪声都能遗忘高噪声误差，但衰减形式不同；采样遗忘尺度高于学习上端，因为任意分数可在每层独立犯错
- **训练误差 vs 采样器侧误差（均匀总变差）** ｜ 状态：已报告
  - 设置：定理 4.3 用训练误差 ${\mathcal{L}}_{\mathrm{SE}}$ 而非采样器侧误差 $\widehat{{\mathcal{L}}}_{\mathrm{SE}}$ 控制总变差
  - 结果：主导项 $\frac{\varepsilon}{2}\sqrt{(2+M)(\frac{1}{2}\log\bar{C}+\frac{5}{2})}$ 与运行长度无关，仅二阶项 $\varepsilon^{2}(T-\tau)$ 随长度增长
  - 判断：训练误差可直接给出总变差界，但需速率下界假设
- **数值实验验证** ｜ 状态：未报告
  - 设置：论文是否在真实离散数据（如文本）上做训练/采样实验
  - 结果：材料中未报告任何数值实验或基准测试
  - 判断：论文是纯理论工作，所有结论为定理形式

分析这些消融可以看出论文的核心逻辑链：LSI 常数是承重墙。把 LSI 换成 Poincaré，KL 控制立刻崩塌（定理 3.7(b)），但总变差控制幸存；把高斯噪声换成均匀噪声，单层就够，因为均匀噪声给每个序列正质量，远处区域在任意小时间仍耦合；把单一模型律换成任意分数，遗忘尺度从学习上端 $\sqrt{2}R$ 升到采样连接尺度 $4s_{\mu}$，因为任意分数可以在每层独立犯错，反向过程必须逐层收缩。定理 4.4 的多尺度构造说明对数累积不是技术松弛，而是不同坐标在不同噪声尺度暴露误差的必然结果。

**论文自述局限**

- 材料中第 6 节 Discussion 只给出总结，未明确列出论文自述局限；材料在附录 E.1 处被截断，无法确认第 6 节之后或附录中是否有更详细的局限讨论。
- 论文明确指出的适用边界：干净律必须有有限离散 LSI 常数 $C$；支撑分裂成汉明距离至少三的两部分时 $C=\infty$，相关界不适用（命题 B.1(b)）。
- 论文指出 Poincaré 假设下 KL 控制失效（定理 3.7(b)），说明 LSI 假设不可随意弱化。
- 论文指出 $C(\mu)$ 可随 $d$ 多项式增长（如大无序随机场 Ising 模型），此时采样界只保证 $O(\varepsilon^{2}\log d)$ 的分数误差项。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 高斯噪声学习：满足离散 LSI 的模型律，从舍入尺度 $\sigma_{\delta}$ 到单字母尺度 $\sqrt{2}R$ 的带足够，上端与 $d$ 无关，下端随 $d$ 仅对数变化；单层高斯噪声在高维下指数级失效。
- 均匀替换噪声学习：任意单个足够低的层就够，价格 $C(\nu)+\frac{1}{2}$，与 $d$ 无关。
- 采样：高斯和均匀采样器都会遗忘高于与 $d$ 无关尺度的分数误差；低噪声误差按 $\log C$ 累积，主导对数常数在比特下最优。
- 技术核心：对任意序列律，高斯噪声在均方估计中不多于匹配的均匀噪声；由此得到与 $d$ 无关的欧氏 LSI 常数 $C_{\mathrm{LS}}(q_{\sigma})\leq A(\sigma)$。

**结论成立的条件**

- 干净律（数据律或模型律）满足离散 LSI 且常数 $C$ 有限；乘积律、弱相互作用 Ising、均匀偶校验串、近似熵张量化律满足，支撑分裂成汉明距离至少三的两部分则不满足。
- 高斯学习带的下端依赖失败概率 $\delta$ 和序列长度 $d$；上端依赖字母嵌入直径 $R$。
- 采样界中 $C(\mu)$ 若随 $d$ 增长，对数项相应变为 $O(\log d)$ 量级。
- 定理 4.3 的总变差界额外要求学习速率有下界 $\hat{\omega}_{i,a}\geq e^{-M}\omega_{i,a}$。
- 尖锐性结论（定理 3.3、3.6、4.4）在比特情形下证明，一般字母表通过归约到比特得到。

**仍不确定或未覆盖的部分**

- 材料未报告任何数值实验，理论界与真实训练/采样误差的差距未经验证。
- 定理 3.6 的上下界相差约 30 倍，精确最优常数未确定。
- 材料在附录 E.1 处截断，第 6 节 Discussion 的完整内容及后续附录（如附录 F、G、H 的完整证明）无法核对。
- 论文未讨论 $C$ 随 $d$ 指数增长的情形下界是否仍紧。
- 论文未给出如何从数据估计 $C$ 或据此设计训练权重方案的具体算法。

> **带走一句话**
>
> 离散扩散的噪声层理论由干净律的离散 LSI 常数 $C$ 统一支配：高斯学习要覆盖从舍入尺度到单字母尺度的带，均匀学习单层就够，采样在连接尺度之上遗忘错误、之下按 $\log C$ 累积。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §3.1 定理 3.1(b) 公式 (3.2) — “$\operatorname{KL}(p_{\alpha}\|q_{\alpha})\leq\Lambda(\beta)\int_{\alpha^{2}}^{\beta^{2}}{\mathcal{L}}_{\mathrm{SM}}(\sigma)\,{\rm d}\sigma^{2},\qquad\Lambda(\beta)=\frac{\beta^{2}+s_{\nu}}{2(\beta^{2}-R^{2})}.$” 支持：高斯学习带的价格公式，上端与 $d$ 无关
- **[S2]** §3.2 命题 3.2 — “${\mathcal{L}}_{\mathrm{SM}}(\sigma_{\delta})\leq 2\,\big(2\log(d/\delta)\big)^{3/2}\Big(\frac{\delta}{d}\Big)^{2},\qquad\operatorname{KL}(p_{\sigma_{\delta}}\|q_{\sigma_{\delta}})\geq\tfrac{1}{2}\Big(1-\Big(\frac{\delta}{d}\Big)^{2}\Big)^{2}\geq\tfrac{9}{32}.$” 支持：单层高斯噪声在舍入尺度失效：分数误差多项式小但 KL 有下界
- **[S3]** §3.3 定理 3.4(b) — “For every $t>0$ , $\operatorname{KL}(\mu_{t}\|\nu_{t})\leq(C(\nu)+\frac{1}{2})\,{\mathcal{L}}_{\mathrm{SE}}(t)$ .” 支持：均匀噪声下任意单层足够，价格 $C(\nu)+\frac{1}{2}$
- **[S4]** §1.5 定理 5.1 陈述 — “$C_{\mathrm{LS}}(q_{\sigma})\leq 4\sigma^{2}\Big[1+\big(e^{R^{2}/\sigma^{2}}+1\big)\big(C(\nu)+\kappa_{{\mathcal{A}}}\big)\Big],$” 支持：与维度无关的高斯噪声 LSI 常数，是学习与采样界的技术核心
- **[S5]** §4.2 定理 4.1 公式 (4.7) — “$\operatorname{KL}(\hat{p}_{\alpha}\|p_{\alpha})\leq w(\beta)\,\operatorname{KL}(\hat{p}_{\beta}\|p_{\beta})+\varepsilon^{2}\left[\log\frac{\sigma_{\mathrm{c}}}{\alpha}+\frac{5}{2}\big(1-w(\beta)\big)\right].$” 支持：高斯采样误差按对数累积，高噪声误差被折扣
- **[S6]** §4.3 定理 4.2 公式 (4.9) — “$\operatorname{KL}(\hat{\mu}_{\tau}\|\mu_{\tau})\leq w(T)\,\operatorname{KL}(\hat{\mu}_{T}\|\mu_{T})+\int_{\tau}^{t_{\mathrm{c}}}\widehat{{\mathcal{L}}}_{\mathrm{SE}}(t)\,{\rm d}t+2\int_{t_{\mathrm{c}}}^{T}w(t)\,\widehat{{\mathcal{L}}}_{\mathrm{SE}}(t)\,{\rm d}t.$” 支持：均匀采样误差按对数累积，高于 $t_{\mathrm{f}}$ 的误差指数衰减
- **[S7]** §3.5 定理 3.7(b) — “$\operatorname{KL}(p_{\beta}\|q_{\beta})\to\infty$ and $\operatorname{KL}(\mu_{T}\|\nu_{T})\to\infty$ for all $0” 支持：Poincaré 假设下 KL 控制失效，LSI 必要
- **[S8]** §4.5 定理 4.4(a) — “$\sigma^{2}\,\widehat{{\mathcal{L}}}_{\mathrm{SM}}(\sigma)\leq\varepsilon^{2}\ \text{ for all }\sigma\in[\alpha,\beta],\qquad\operatorname{KL}(\hat{p}_{\alpha}\|p_{\alpha})\geq\big(\tfrac{1}{2}-\delta\big)\,\varepsilon^{2}\log C_{\star}.$” 支持：高斯采样对数累积系数 $\frac{1}{2}$ 最优
- **[S9]** §1.5 连接尺度 Corollary 5.2 陈述 — “$C_{\mathrm{LS}}(p_{\sigma})\leq 2(\sigma^{2}+s_{\mu}),\qquad s_{\mu}=R^{2}\big[1+2(e+1)(C(\mu)+\kappa_{{\mathcal{A}}})\big],$” 支持：连接尺度 $s_{\mu}$ 与 $d$ 无关，是采样遗忘尺度的来源
- **[S10]** §1.5 关于 $C$ 何时受控的段落 — “By contrast, $C(\lambda)=\infty$ if the support splits into components at Hamming distance at least three.” 支持：LSI 假设的适用边界：支撑分裂时 $C=\infty$

**论文自述局限**

- 材料中第 6 节 Discussion 只给出总结，未明确列出论文自述局限；材料在附录 E.1 处被截断，无法确认后续是否有更详细的局限讨论。
- 论文明确指出的适用边界：干净律必须有有限离散 LSI 常数 $C$；支撑分裂成汉明距离至少三的两部分时 $C=\infty$，相关界不适用。
- 论文指出 Poincaré 假设下 KL 控制失效，说明 LSI 假设不可随意弱化。
- 论文指出 $C(\mu)$ 可随 $d$ 多项式增长，此时采样界只保证 $O(\varepsilon^{2}\log d)$ 的分数误差项。

**建议后续验证**

- 在真实离散数据（如文本或图像 token）上估计或近似离散 LSI 常数 $C$，检验论文预测的噪声带端点与训练权重方案是否一致。
- 用数值实验比较高斯噪声与均匀替换噪声在单层与带上的 KL 估计，验证单层高斯失效与均匀单层足够的理论预测。
- 在采样实验中检验高于连接尺度 $4s_{\mu}$ 的早期步骤是否可跳过而不损害质量，以及低噪声误差是否按对数而非线性累积。
- 构造支撑分裂成汉明距离至少三的离散律，验证 $C=\infty$ 时理论界失效的实际表现。
- 检验定理 3.6 上下界之间约 30 倍差距在具体比特律上的实际位置，缩小最优常数的不确定性。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47148/fig-01.png)

*图 1：Figure 1.1 : The forward process adds noise to the data, and the reverse process removes it with the learned scores. (a) The data law $\mu$ , and the laws $p_{\sigma}$ of the noisy data. (b) The model law $\nu$ , and the laws $q_{\sigma}$ through which the reverse process reaches it. The densities are rescaled at each level (Appendix B.2 ). In all figures blue stands for the data and orange for the model. ｜ 出处：https://arxiv.org/html/2612.47148v1/scheme.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47148/fig-02.png)

*图 2：Figure 1.3 : Dimension-free log-Sobolev bounds govern both learning cutoffs and high-noise forgetting. Bounds for $d=1000$ bits with $C(\mu)=C(\nu)=\log 3$ ( $s=s_{\mu}=s_{\nu}$ from ( 5.2 )); the left column shares a log-scale variance axis $\sigma^{2}$ , the right shares noise time $t$ . (a, b) Normalized Gaussian bound $C_{\mathrm{LS}}(q_{\sigma})/(2\sigma^{2})$ and general-alphabet uniform-noise bound $C_{t}$ approaching their floors $1$ and the single-letter constant $\kappa_{{\mathcal{A}}}$ of ( 2.16 ) (dotted), versus the diameter bound of Chen et al. (2021) (dashed, scale $dR^{2}$ ). (c, d) Learning price versus truncation variance $\sigma^{2}>R^{2}$ (arrow: sufficient variance interval $[\sigma_{\delta}^{2},2R^{2}]$ ; dots at $2R^{2}$ and $2R^{2}+s$ ) or single time $t$ , with baseline $\frac{1}{2}$ (dotted). (e, f) Sampling weight of a score error across the full-weight band and forgotten tail. ｜ 出处：https://arxiv.org/html/2612.47148v1/answer.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47148/fig-03.png)

*图 3：Figure 3.2 : A single level is enough for uniform noise, but not for Gaussian noise. The two laws are those of Figure 1.1 . In (a) and (b) the noise is so low that one bit is misread with probability $1\%$ . (a) The density of $p_{\sigma}$ : the scores of data and model differ by more than $0.1$ only in the grey strip, which carries probability below $1\%$ . (b) The law $\mu_{t}$ , with areas proportional to probabilities: the two circled sequences lie outside the support of $\mu$ , so their neighbour ratios expose the weights at scale $1/t$ and contribute at full strength to ${\mathcal{L}}_{\mathrm{SE}}(t)$ . (c) The KL divergence at one level divided by the score error at that level (in units of $\sigma^{2}/2$ for Gaussian noise); dotted line: the bound $C(\nu)+\frac{1}{2}$ for uniform noise. ｜ 出处：https://arxiv.org/html/2612.47148v1/one-level.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
