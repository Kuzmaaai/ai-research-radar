# Multirate Observer-Based Transverse Feedback Linearization for Quadrotor Path Following

> 单篇精读 · SINGLE

**核心主张：**六状态观测器补全多速率位置测量，使动态扩展TFL在微型四旋翼上可机载实现

- 作者：Maryam Mahmood、Adeel Akhtar、Usman Ali
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · eess.SY
- 方向：VLA
- 任务：VLA · arXiv eess.SY
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48236v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

移动机器人路径跟随的核心目标是把机器人沿一条预设几何路径引导，同时把“留在路径上”的空间目标与“沿路径前进”的时间目标分开。横向反馈线性化（TFL）提供了一套系统化的非线性控制框架：把标称闭环动力学分解为横向子系统和切向子系统，从而独立设计路径镇定律与推进律，并在适当条件下保证路径跟随流形的标称不变性与局部指数吸引性。这类几何性质在安全关键应用中尤其重要。

但把动态扩展TFL真正放到微型四旋翼上，会撞上传感与计算约束：姿态估计和角速度通常以远高于视觉/GNSS位置测量的速率可用，而平移速度往往不直接测量。若只在收到位置测量时评估反馈律，旋转动力学的控制速率就被位置测量速率卡住；若以高速率评估却把最新位置和速度估计保持不变，四旋翼在两次测量之间的运动会引入误差。论文要回答的就是：在位置测量速率远低于反馈所需速率的多速率传感条件下，如何让动态扩展TFL的几何稳定性性质仍然成立，并在微型四旋翼上机载实现。

这篇论文值得读的地方在于它同时做了三件事：给出一个轻量六状态观测器的显式增益与收敛条件；把观测器与TFL的互联当作级联系统分析，给出标称不变性、局部一致指数吸引和噪声/扰动下的最终路径误差界；并在Crazyflie 2.1 Brushless上做了不依赖独立姿态控制器的机载飞行实验。它没有停留在“仿真里能跑”，而是把理论条件、固件在环仿真和实飞放在同一条证据链上。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

从研究线看，这篇论文属于非线性几何控制中的路径跟随（path following）方向，具体是动态扩展横向反馈线性化（dynamically extended TFL）在多速率部分状态测量下的输出反馈实现。它不训练学习模型，也不做端到端VLA策略，而是用模型驱动的观测器+反馈律解决“位置测量慢、姿态测量快”的机载控制问题。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 间歇到达的位置测量 $y_k=p(t_k)+n_k$（间隔 $\Delta_k$ 可变）；高速率可用的姿态 $R$ 与角速度 $\Omega$；控制器内部的标称推力 $T$ 与推力变化率 $S$ |
| 输出 | 四维控制输入 $u=\mathrm{col}(\nu,\tau)$：推力扩展输入与机体力矩，由TFL律 $\kappa(\hat{x})$ 在估计状态上评估 |
| 成功标准 G1 | 标称条件下增广路径跟随流形 $\mathcal{M}^{\star}$ 在连续演化与测量校正时均不变 |
| 成功标准 G2 | 标称条件下受调正常状态 $z_N$ 与估计误差 $e$ 局部一致指数收敛到零，沿路径相位自由 |
| 成功标准 G3 | 有界测量噪声与对象扰动下，给出 $z_N$ 与 $e$ 在测量时刻之间和测量时刻的显式界，以及到预设路径距离的最终界 |

任务的成功标准是局部的：需要状态与估计之间的线段 $[x,\hat{x}]$ 落在紧致运行区域 $\mathcal{K}_+$ 内。论文在Corollary 4中进一步给出初始误差与扰动界条件，使该条件对所有时间成立。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在几个环节。第一，动态扩展TFL本身（[2]）通过单一非线性反馈律同时计算推力扩展输入和机体力矩，不需要独立姿态控制环，但这要求控制速率下的全状态信息。第二，已有TFL实验（如[13]）把TFL放进级联架构，依赖足够快的内环把四旋翼平移动力学近似为双积分器，这回避了耦合的平移-旋转动力学。第三，采样数据与多速率TFL实现（[14,15]）已被研究，但在间歇部分状态测量下保持动态扩展TFL的几何稳定性性质仍是未解问题。

**前作/既有路线及其局限**

- 动态扩展TFL [2]：单一非线性反馈律处理耦合平移-旋转动力学，但需要控制速率下的全状态信息，没有解决位置测量慢的问题。
- 级联TFL实现 [13]：依赖快速内环把平移动力学近似为双积分器，回避了耦合动力学，且未处理多速率测量。
- 采样数据/多速率TFL [14,15]：研究了数字控制下的近似TFL，但未在间歇部分状态测量下建立增广流形的不变性与吸引性。
- 状态估计路线（EKF/IEKF/UKF [16-18]、间歇测量混合观测器 [19,20]、采样输出高增益观测器 [21,22]）：能重构状态，但“有收敛估计器”不等于“TFL几何性质在估计状态反馈下保持”。
- 四旋翼观测器路径跟随/轨迹跟踪 [26-31]：Tian等[30]用反步法分开处理平移与旋转子系统；Kim等[31]在连续位置测量下结合动态扩展与扩张状态观测器；均未覆盖间歇位置测量下的动态扩展TFL。
- 间歇状态反馈路径跟随 [32] 与单输入系统部分信息TFL [33]：前者不是TFL框架，后者限于单输入系统。

> **缺口一句话**
>
> 在间歇位置测量与基于观测器的平移反馈下，动态扩展四旋翼TFL的增广路径跟随流形的标称不变性与局部指数吸引性此前未被建立——论文明确说“据我们所知”尚未建立。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“状态供给”这一环节，而不是改控制器结构。理由来自四旋翼平移动力学的结构：由(1a)，标称平移加速度 $\dot{v}=\textnormal{{g}}e_3-(T/m)R_3$ 完全由推力和姿态决定，而这两者在两次位置测量之间都是可用的。因此不需要估计旋转状态，也不需要在线协方差传播，就能用同一个标称加速度在测量间隔内预测位置和速度，并在新测量到达时校正两者。

> **改动逻辑：为什么是观测器而不是别的**
>
> 观测器和四旋翼共享同一个标称平移加速度，这一项在估计误差动力学中相消，留下线性、与非线性反馈律无关的标称误差系统 $\dot{e}_v=-d(t)$。这带来两个好处：一是观测器增益可以显式选取并解析验证收敛条件；二是观测器与TFL控制器可以分开设计，再作为级联系统分析互联稳定性。论文保留[2]的动态扩展TFL律不变，只把其中的平移状态换成估计值。

> **借力点、代价与适用边界**
>
> 借力点是“共享标称加速度”带来的误差相消，以及TFL正常动力学 $\dot{z}_N=A_Nz_N$ 的Hurwitz结构。代价是：观测器只重构六个平移状态，姿态与角速度在分析中假设连续无误差可用；估计误差会通过 $\kappa(\hat{x})-\kappa(x)$ 扰动横向动力学，因此需要灵敏度常数 $L_e,L_d,L_u$ 有界，这要求线段 $[x,\hat{x}]$ 留在 $\mathcal{K}_+$ 内。适用边界是局部结果：测量间隔需满足端点收缩检验，论文的收缩证书不覆盖超过180 ms的测量中断。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法由三部分组成：一个六状态预测-校正观测器、原有的动态扩展TFL反馈律、以及把两者互联起来的稳定性分析。观测器在两次位置测量之间用标称加速度预测位置和速度，在新测量到达时用固定增益校正两者；TFL律在估计状态 $\hat{x}=\mathrm{col}(\hat{p},\hat{v},\eta,\Omega,T,S)$ 上评估，输出推力扩展输入与机体力矩。

*输入与输出*

| 环节 | 输入 | 输出 |
| --- | --- | --- |
| 观测器预测 | 标称推力 $T(t)$、推力方向 $R_3(t)$、上一时刻校正后的 $\hat{p},\hat{v}$ | 测量间隔内的 $\hat{p}(t),\hat{v}(t)$ |
| 观测器校正 | 新位置测量 $y_k$、预测位置 $\hat{p}(t_k^-)$ | 校正后的 $\hat{p}(t_k^+),\hat{v}(t_k^+)$ |
| TFL反馈律 | 估计状态 $\hat{x}$、路径定义 $h_1,h_2,\pi_s$、增益 $K_1,K_2,k_s,k_\psi$ | 控制输入 $u_c=\kappa(\hat{x})=\mathrm{col}(\nu,\tau)$ |

**操作步骤**

1. **步骤1：测量间隔内预测**：在 $t\in[t_k,t_{k+1})$ 上按 $\dot{\hat{p}}=\hat{v}$、$\dot{\hat{v}}=\textnormal{{g}}e_3-(T(t)/m)R_3(t)$ 传播位置和速度估计。预测器不需要平移加速度测量，也不需要在线协方差更新。
2. **步骤2：新测量到达时校正**：计算新息 $\varepsilon_k=y_k-\hat{p}(t_k^-)$，用固定增益 $k_p,k_v$ 同时校正位置和速度：$\hat{p}(t_k^+)=\hat{p}(t_k^-)+k_p\varepsilon_k$，$\hat{v}(t_k^+)=\hat{v}(t_k^-)+k_v\varepsilon_k$。
3. **步骤3：在估计状态上评估TFL律**：把 $\hat{x}=\mathrm{col}(\hat{p},\hat{v},\eta,\Omega,T,S)$ 代入原TFL律 $\kappa(\hat{x})=\mathcal{D}(\hat{x})^{-1}(\mathrm{col}(-K_1\xi_1,-K_2\xi_2,w_s,w_\psi)-b_T(\hat{x}))$，得到 $u_c$。控制器结构不改，只换状态供给。
4. **步骤4：按端点检验选增益**：对周期测量用 $k_p=1-q^2$、$k_v=(1-q)^2/\Delta_p$；对可变间隔，找同一个 $P\succ0$ 和 $\rho_o\in(0,1)$ 使 $M_e(\Delta_{\min})$ 与 $M_e(\Delta_{\max})$ 都满足 $M_e(\Delta)^\top P M_e(\Delta)\preceq\rho_o^2P$，由 $M_e$ 对 $\Delta$ 的仿射性保证整个区间成立。

**公式**

```text
$\dot{e}_p=e_v,\quad \dot{e}_v=-d(t),\quad e(t_k^+)=J_e e(t_k^-)+K_e n_k$
```

**白话：**白话解释：估计误差 $e=\hat{z}-z$ 在两次校正之间只受加速度失配 $d(t)$ 驱动，因为预测器和对象共享标称加速度 $\textnormal{{g}}e_3-(T/m)R_3$，这一项相减后消失。$J_e$ 是校正矩阵，$K_e$ 把测量噪声 $n_k$ 注入误差。整个标称误差系统是线性的，与TFL反馈律无关。

**公式**

```text
$M_2(\Delta)=\begin{bmatrix}1-k_p&(1-k_p)\Delta\\ -k_v&1-k_v\Delta\end{bmatrix}$
```

**白话：**白话解释：这是单个测量间隔 $\Delta$ 上“预测+校正”的合成误差转移矩阵（每个轴相同，整体是 $M_2\otimes I_3$）。固定间隔时它等价于 $\alpha$-$\beta$ 跟踪器，$\alpha=k_p$、$\beta=k_v\Delta_p$。

> **贯穿例子：30 Hz位置测量下的观测器增益与端点检验**
>
> 取仿真速率30 Hz，$\Delta_p=1/30$ s，$q=0.8$，则 $k_p=1-q^2=0.36$，$k_v=(1-q)^2/\Delta_p=1.2$ s$^{-1}$。若测量间隔在 $\Delta_p\pm3$ ms 内变化，选 $P=P_2\otimes I_3$，其中 $P_2\simeq\begin{bmatrix}1946.3649&-349.2273\\ -349.2273&147.7228\end{bmatrix}$。在区间下端点与上端点算出的 $P$-范数诱导增益分别为 $0.9480$ 和 $0.9368$，因此 $\rho_o=0.95$ 在整个区间内都成立。实飞时位置速率约43 Hz，观测器用 $q=0.8$、$k_p=0.36$、$k_v=1.72$ s$^{-1}$，端点检验在17–180 ms上给出 $\rho_o=0.998$。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验分两层：先用CrazySim（MuJoCo物理引擎+编译后的Crazyflie固件）做固件在环仿真，再在40 g Crazyflie 2.1 Brushless上做机载飞行。仿真中位置以30 Hz采样、噪声均匀分布在半径 $\bar{n}$ 的球内，观测器 $q=0.8$、预测1 kHz、TFL 250 Hz；实飞中位置约43 Hz、观测器1 kHz、TFL 250 Hz，禁用原厂位置/速度/姿态/角速度控制器，直接计算推力与三个力矩。

*仿真对比：250 Hz恒速TFL、$\bar{n}=10$ mm，两次仿真的平均RMS路径误差(mm)/达到速度(m/s)（Table I）*

| 位置与速度来源 | 指令0.2 m/s | 指令0.3 m/s |
| --- | --- | --- |
| 保持测量（held）† | 26.6 / 0.125 | 27.6 / 0.200 |
| 观测器 q=0.7 | 3.9 / 0.135 | 5.7 / 0.206 |
| 观测器 q=0.8 | 4.2 / 0.132 | 7.7 / 0.203 |
| Kalman预测器 | 4.1 / 0.138 | 5.2 / 0.208 |

*实飞对比：移动目标调节、力矩配平、无附加噪声，完成/尝试次数（Table IV）*

| 设置 | a | 观测器 | 保持测量 | 43 Hz |
| --- | --- | --- | --- | --- |
| 圆 | 1.5 | 1/1 (9.8 mm) | 1/2 (5.5 mm, 10.1 s) | 0/1 (19.2 s) |
| 正弦 | 1.5 | 1/1 (9.1 mm) | 1/1 (7.6 mm) | 0/2 (2.1 s, –) |
| 圆上方10 cm | 1.5 | 1/1 (1.2 s)† | 2/2 (3.6, 6.7 s)† | - |
| 圆 | 2+ | 2/2 (4.7, 4.2 mm) | 0/2 (9.5, 11.5 s) | - |
| 圆 | 2.5+ | 2/2 (4.6, 3.8 mm) | 0/2 (3.1, 3.2 s) | - |

读数字：仿真中两种预测器把RMS路径误差相对保持测量降低了3.6–6.8倍，观测器 $q=0.7$ 与Kalman预测器相当，Kalman在0.3 m/s指令下最小；观测器不需要在线协方差传播或增益计算。但所有策略都未达到指令速度：$q=0.8$ 时指令0.2 m/s只达到0.132 m/s。实飞19次移动目标飞行中，观测器、保持测量、测量速率反馈分别完成7/7、4/9、0/3；排除三次恢复试验后为6/6、2/7、0/3。在 $a=1.5$ 无超前补偿时，保持测量在完成的飞行中RMS误差更小；在 $a=2$ 和 $2.5$ 加相同20 ms超前补偿时，观测器完成全部四次圆飞行（RMS 3.8–4.7 mm），而保持测量的四次全部触发60°/s机体角速度限并安全交还控制。

> **读数字前先看条件**
>
> 这些对比数字有严格前提：每个设置与策略组合只有一到两次飞行；更快的标称极点只在圆上测试，且只用0.2 m/s一个速度指令；由于没有独立动作捕捉，比较飞行用同一套Lighthouse位置打分（静态检查显示+1.2%尺度偏差、校正后2.7 mm RMS残差，但不表征动态测量不确定度）；实飞中观测器预测忽略阻力和电机滞后；收缩证书不覆盖超过180 ms的测量中断（约8000个间隔中至多3个超过180 ms，均低于220 ms）。因此“观测器更好”的结论是带条件的，不是普适的。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持仿真中预测器相对保持测量降低RMS误差3.6–6.8倍；S2支持实飞完成次数对比；S3支持高增益下观测器完成而保持测量全部安全交还。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **观测器 vs 保持测量 vs 测量速率反馈（仿真，30 Hz相机）** ｜ 状态：已报告
  - 设置：30 Hz相机、间隔33.3±3 ms、基础噪声0.2 mm/轴加椭球噪声，设计极点，每条路径3个种子
  - 结果：完成/尝试：观测器24/24，保持测量15/24，测量速率反馈2/24；观测器平均RMS约24 mm且随噪声水平变化很小
  - 判断：观测器在噪声与低测量速率下显著提高完成率
- **观测器 vs 保持测量 vs 测量速率反馈（实飞，Table IV）** ｜ 状态：已报告
  - 设置：Crazyflie 2.1 Brushless，Lighthouse约43 Hz，移动目标调节，力矩配平，无附加噪声
  - 结果：完成/尝试：观测器7/7，保持测量4/9，43 Hz 0/3；排除恢复试验后6/6、2/7、0/3
  - 判断：观测器完成率最高；但在 $a=1.5$ 完成的飞行中保持测量RMS更小
- **观测器 vs 保持测量（高增益 $a=2,2.5$ 加20 ms超前补偿）** ｜ 状态：已报告
  - 设置：圆路径，相同TFL增益与超前补偿，$a=2$ 和 $2.5$
  - 结果：观测器4/4完成，RMS 3.8–4.7 mm；保持测量0/4完成，全部触发60°/s机体角速度限安全交还
  - 判断：高增益下观测器是完成飞行的关键；保持测量无法支撑更快的标称横向动力学
- **观测器增益 $q=0.7$ vs $q=0.8$（仿真）** ｜ 状态：已报告
  - 设置：250 Hz恒速TFL，$\bar{n}=10$ mm，0.2与0.3 m/s指令
  - 结果：$q=0.7$：3.9/5.7 mm；$q=0.8$：4.2/7.7 mm
  - 判断：更小的 $q$ 给出更小RMS误差，但论文指出减小 $q$ 会增大校正增益从而放大测量噪声的直接贡献
- **观测器 vs Kalman预测器（仿真）** ｜ 状态：已报告
  - 设置：同一标称模型、推力与姿态；Kalman使用模拟相机误差协方差（$\bar{n}=10$ mm）
  - 结果：0.2 m/s：观测器 $q=0.7$ 3.9 mm，Kalman 4.1 mm；0.3 m/s：5.7 vs 5.2 mm
  - 判断：两者可比，Kalman在0.3 m/s最小；观测器无需在线协方差传播或增益计算
- **恒速推进律 vs 相位误差校正律（实飞）** ｜ 状态：已报告
  - 设置：0.2 m/s指令，设计横向极点，推进极点-4；对比(9)与(43)
  - 结果：恒速律平均有符号推进速率0.042、0.015、-0.008 m/s；改用(43)后完成飞行达到0.197–0.201 m/s，平均落后目标1–5 cm
  - 判断：恒速律存在速度亏缺，相位校正律显著改善推进速度；论文用阻力矩估计给出 $v_s/v_d\approx0.21$ 的解释
- **测量噪声水平扫描（仿真，Table II）** ｜ 状态：已报告
  - 设置：30 Hz相机，深度噪声半径0、4、10、20 mm，设计极点
  - 结果：观测器6/6、6/6、6/6、6/6；保持测量6/6、6/6、3/6、0/6；30 Hz 2/6、0/6、0/6、0/6
  - 判断：观测器对噪声水平不敏感，保持测量与测量速率反馈随噪声增大迅速失效
- **观测器增益对噪声/扰动的定量影响（解析）** ｜ 状态：已报告
  - 设置：Lemma 2的界 $H_e=\Gamma\delta_o/(1-\rho_o)+D_o$ 与Theorem 3的最终界
  - 结果：论文给出显式界，并指出一旦 $\lambda_e\geq\mu$，单独增大 $\lambda_e$ 不再改善保证的衰减率
  - 判断：增益选择在收敛速度与噪声/扰动响应之间存在权衡
- **数字实现、延迟、电机动力学、饱和、姿态误差、配平、超前补偿的独立消融** ｜ 状态：未报告
  - 设置：论文在V-C中说明这些效应仅通过假设通道进入分析
  - 结果：材料未给出逐项独立消融实验
  - 判断：这些因素对闭环稳定性的影响被列为未来工作，不能从现有材料判断各自贡献
- **超过180 ms测量中断的收缩证书** ｜ 状态：材料缺失
  - 设置：实飞中至多3个间隔超过180 ms，均低于220 ms
  - 结果：论文明确说收缩证书不覆盖这些更长间隔
  - 判断：长中断下的稳定性未被证书覆盖

分析这些结果：观测器的收益是条件性的。在低噪声Lighthouse位置和中等增益（$a=1.5$）下，保持测量在完成的飞行中给出相当或更小的RMS误差——论文用43 Hz下相邻位置约23 ms、Lighthouse噪声低于0.2 mm/轴、差分速度噪声约12 mm/s/轴（约圆速度指令的6%）来解释为什么保持反馈在中等增益下可以有效。观测器的优势体现在两处：中等增益下恢复更快（1.2 s vs 3.6和6.7 s），以及高增益下完成率从0/4提升到4/4。仿真中相机噪声增大时，有限差分对噪声的敏感性（30 Hz下约 $33\bar{n}$ s$^{-1}$）使保持测量迅速失效，而观测器保持24/24。另一个重要观察是：小路径误差不等于达到指令速度——恒速律下推进速度亏缺在两种估计策略中都存在，说明这是推进律与可用力矩的问题，不是观测器的问题。

**论文自述局限**

- 每个测试的设置与反馈策略组合只有一到两次飞行；更快的标称极点只在圆上测试，且只用0.2 m/s一个速度指令。
- 没有独立动作捕捉，比较飞行用同一套Lighthouse位置打分；静态检查显示+1.2%尺度偏差和2.7 mm RMS残差，但不表征动态测量不确定度。
- 扰动分析只覆盖数字实现、延迟、电机动力学、饱和、姿态误差、气动失配、配平、超前补偿和监督性参考改变 insofar as 它们通过假设通道进入并满足给定界；未为物理四旋翼建立数值误差界。
- 收缩证书不覆盖超过180 ms的测量中断。
- 数值评估需要整个运行区域上的灵敏度常数估计，所得界可能保守，不直接刻画随机测量噪声下的RMS路径误差。
- 未验证仿真中0.79 m初始条件是否落在Corollary 4的邻域内。
- 配平与超前补偿的界（Assumption 2）未对补偿后的数字实现建立。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 六状态预测-校正观测器利用共享标称平移加速度，使标称估计误差动力学线性且与TFL律无关，可显式选增益并给出端点收缩检验。
- 在适当测量间隔界与运行区域条件下，增广路径跟随流形 $\mathcal{M}^{\star}$ 标称不变且局部一致指数吸引，相位自由；横向保证可推广到替代推进律。
- 有界测量噪声与扰动下给出测量间估计误差界和到路径距离的最终界。
- 在Crazyflie 2.1 Brushless上不依赖独立姿态控制器机载实现；高增益加相同超前补偿时观测器完成4/4圆飞行（RMS 3.8–4.7 mm），保持测量0/4完成。

**结论成立的条件**

- 局部结果：状态与估计之间的线段 $[x,\hat{x}]$ 需留在紧致运行区域 $\mathcal{K}_+$ 内，且 $T\geq T_{\min}>0$、$c_\phi\neq0$、$\mathcal{D}$ 非奇异。
- 测量间隔需满足端点收缩检验；实飞证书覆盖17–180 ms，不覆盖更长中断。
- 分析假设姿态与角速度连续无误差可用，且不显式建模数字积分或控制离散化误差。
- 观测器预测忽略阻力和电机滞后；配平与超前补偿的界未对数字实现建立。
- 比较结论受限于每个设置一到两次飞行、单一速度指令和Lighthouse自评分。

**仍不确定或未覆盖的部分**

- 数字实现、延迟、电机动力学、饱和、姿态估计误差对闭环稳定性的定量影响（论文列为未来工作）。
- 恒速推进律的速度亏缺的扰动补偿方案（论文列为未来工作）。
- 机载相机飞行实验（论文列为未来工作）。
- 物理四旋翼的数值误差界，以及随机测量噪声下的RMS路径误差刻画。
- 超过180 ms测量中断下的稳定性。
- 更快的标称极点在其他路径和速度指令下的表现。

> **带走一句话**
>
> 这篇论文的贡献不是“观测器让路径误差更小”，而是：利用共享标称加速度把观测器误差与TFL解耦，从而在间歇位置测量下可证明地保住TFL的几何性质，并在高增益机载飞行中把完成率从0/4变成4/4——但收益依赖增益、噪声和测量质量，中等增益低噪声下保持测量仍可竞争。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §V-A3 第2段 — “Both predictors reduced the RMS path error by factors of $3.6$ – $6.8$ relative to held measurements (Table I).” 支持：仿真中观测器与Kalman预测器相对保持测量降低RMS路径误差3.6–6.8倍
- **[S2]** §V-B3 第1段 — “The observer, held measurements and measurement-rate feedback completed $7/7$ , $4/9$ and $0/3$ flights, respectively.” 支持：实飞19次移动目标飞行中三种策略的完成次数对比
- **[S3]** §V-B3 第4段 — “the observer completed all four circular flights with RMS path errors of $3.8$ – $4.7$ mm. All four flights with held measurements exceeded the body-rate limit of $60^{\circ}$ /s and required safety hand-backs” 支持：高增益加相同超前补偿时观测器完成4/4而保持测量全部安全交还
- **[S4]** §III-A 第3段 — “The plant and predictor share the nominal acceleration $\textnormal{{g}}e_{3}-(T/m)R_{3}$ . These terms cancel on subtracting the plant dynamics from the predictor, leaving $\dot{e}_{v}=-d(t)$ .” 支持：共享标称加速度导致估计误差动力学线性且与TFL律无关
- **[S5]** §III-B Lemma 1(ii) — “holds for every $\Delta\in[\Delta_{\min},\Delta_{\max}]$ if and only if” 支持：端点收缩检验对可变测量间隔的充要性
- **[S6]** §III-B Example 1 — “At the $30$ Hz simulation rate, $\Delta_{p}=1/30$ s and $q=0.8$ give $k_{p}=0.36$ and $k_{v}=1.2$ s-1.” 支持：贯穿例子中的观测器增益数值
- **[S7]** §V-A3 第3段 — “With $q=0.8$ , for instance, the quadrotor achieved $0.132$ m/s for a command of $0.2$ m/s.” 支持：小路径误差不等于达到指令速度
- **[S8]** §V-B2 第3段 — “In the completed circular flights of Table IV, the quadrotor achieved $0.197$ – $0.201$ m/s and remained $1$ – $5$ cm behind the target on average.” 支持：相位校正律改善推进速度
- **[S9]** §V-B1 第5段 — “Of approximately $8000$ reported measurement intervals in the seven observer flights of Table IV, at most three exceeded $180$ ms, all remaining below $220$ ms. The contraction certificate does not cover these longer intervals.” 支持：收缩证书不覆盖超过180 ms的测量中断
- **[S10]** §V-C 第1段 — “With low-noise Lighthouse positions and moderate gains, held feedback gave comparable or smaller RMS errors in completed flights.” 支持：观测器收益依赖增益与测量质量
- **[S11]** §V-A4 第3段 — “With the design poles, the observer, held measurements and measurement-rate feedback completed $24$ , $15$ and $2$ of $24$ simulated flights, respectively (Table II).” 支持：30 Hz相机噪声下三种策略的完成率对比
- **[S12]** §I 第4段 — “To the best of our knowledge, nominal invariance and local exponential attraction of the augmented path-following manifold have not been established for dynamically extended quadrotor TFL with intermittent position measurements and observer-based translational feedback.” 支持：论文自述的研究缺口
- **[S13]** §V-B1 第2段 — “On the onboard STM32F405, the maximum recorded execution times were $0.45$ ms for one TFL evaluation and $0.71$ ms for the complete step including the observer, within the $1$ ms firmware cycle.” 支持：机载计算开销在1 ms固件周期内
- **[S14]** §V-C 第2段 — “For each tested combination of setting and feedback strategy, Table IV includes only one or two flights.” 支持：实飞样本量有限
- **[S15]** §IV-B 第4段 — “The resulting bounds may therefore be conservative and do not directly characterize the RMS path error under stochastic measurement noise.” 支持：理论界可能保守，不直接刻画随机噪声下的RMS路径误差

**论文自述局限**

- 每个测试的设置与反馈策略组合只有一到两次飞行；更快的标称极点只在圆上测试，且只用0.2 m/s一个速度指令。
- 没有独立动作捕捉，比较飞行用同一套Lighthouse位置打分；静态检查显示+1.2%尺度偏差和2.7 mm RMS残差，但不表征动态测量不确定度。
- 扰动分析只覆盖数字实现、延迟、电机动力学、饱和、姿态误差、气动失配、配平、超前补偿和监督性参考改变 insofar as 它们通过假设通道进入并满足给定界；未为物理四旋翼建立数值误差界。
- 收缩证书不覆盖超过180 ms的测量中断。
- 数值评估需要整个运行区域上的灵敏度常数估计，所得界可能保守，不直接刻画随机测量噪声下的RMS路径误差。
- 未验证仿真中0.79 m初始条件是否落在Corollary 4的邻域内。
- 配平与超前补偿的界（Assumption 2）未对补偿后的数字实现建立。

**建议后续验证**

- 在更多飞行次数、更多速度指令和非圆路径上重复高增益对比，检验观测器优势是否稳定。
- 用独立动作捕捉系统重新评估路径误差，排除Lighthouse自评分的尺度偏差与动态不确定度影响。
- 对数字实现、延迟、电机动力学、饱和与姿态估计误差做逐项独立消融，量化各自对闭环稳定性的贡献。
- 在超过180 ms的测量中断下测试观测器与TFL的鲁棒性，或扩展收缩证书覆盖更长间隔。
- 机载相机飞行实验，验证视觉位置噪声与低速率下的实际表现。
- 为恒速推进律设计扰动补偿，验证速度亏缺能否消除。
- 在物理四旋翼上数值评估灵敏度常数与最终误差界，检验理论界的保守程度。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48236/fig-01.png)

*图 1：Fig. 3: Nominal flight at $0.2$ m/s in the physics engine MuJoCo, without camera noise or drag and with $1$ ms motors. (a) Quadrotor positions at successive instants after takeoff, with the desired path ${\mathcal{C}}$ (yellow dots) and the path flown (blue). (b) Distance from the path and observer position error ( $0.25$ s moving RMS). The dotted line illustrates the decay rate $e^{-2t}$ of the slowest nominal transverse modes. ｜ 出处：https://arxiv.org/html/2612.48236v1/simulation_nominal_flight.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48236/fig-02.png)

*图 2：Fig. 4: Translational feedback in MuJoCo at $0.2$ m/s commanded, with a $30$ Hz camera and $\bar{n}=10$ mm. (a)–(c) Prescribed (yellow dots) and flown paths. (d)–(f) Distance from the path. TFL runs at $250$ Hz with the observer or held measurements and at $30$ Hz with camera-rate feedback. ｜ 出处：https://arxiv.org/html/2612.48236v1/simulation_with_without_observer.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48236/fig-03.png)

*图 3：Fig. 6: Circular path following at $0.2$ m/s with $a=2.5$ and $20$ ms lead in simulation and on hardware. TFL uses observer estimates or held measurements at $250$ Hz. (a), (b), (e), (f) Prescribed and flown paths over one lap or until hand-back. (c), (g) Maximum body rate over $0.3$ s intervals. (d), (h) Distance from the path. Crosses mark hand-backs at the body-rate limit (dashed line). ｜ 出处：https://arxiv.org/html/2612.48236v1/circle_simulation_vs_hardware.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48236/fig-04.png)

*图 4：Fig. 7: Recovery from $10$ cm above the circle with $a=1.5$ and no lead. (a) Prescribed (yellow dots) and flown paths $6$ s after takeover. (b) Height error. Dotted lines mark entry into the $\pm 10$ mm band for the remainder of the first $10$ s. ｜ 出处：https://arxiv.org/html/2612.48236v1/fig_hw_above_1217.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48236/fig-05.png)

*图 5：Fig. 8: Planar sinusoidal path with the observer at $a=1.5$ in simulation and on hardware. (a), (b) Quadrotor position at one instant, prescribed path (yellow dots) and path flown (blue). (c), (d) Distance from the path. Dashed lines indicate the RMS error from $3$ s onwards. ｜ 出处：https://arxiv.org/html/2612.48236v1/sine_simulation_vs_hardware.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
