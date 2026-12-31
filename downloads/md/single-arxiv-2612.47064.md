# Discovering Efficient Formulas from Code World Models

> 单篇精读 · SINGLE

**核心主张：**从单文件HTML世界代码中自动发现并认证闭式物理公式，替代慢且失真的运行时循环。

- 作者：Kai Ruan、Hao Sun
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.LG
- 方向：WAM
- 任务：WAM · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47064v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

前沿编码智能体越来越多地生成自包含的单文件 HTML 世界：用 Three.js、WebGL2 和 GLSL 把几何、大气辐射、水光学、弹道和相对论光线追踪打包进一个可移植文件。与逐帧幻觉纹理的神经视频模型不同，代码世界在每个渲染像素和模拟 tick 上执行显式物理方程。

但零资产便携性带来尖锐的计算困境：商业引擎用数 MB 预计算查找表摊销非初等物理积分，单 HTML 世界不能打包外部二进制纹理。当物理定律缺少显然的初等表达式时，编码模型就在热点片元着色器和 JavaScript 更新例程里发出显式运行时循环——例如四十步双曲 Newton 水波循环、多步球面射线步进、二百步 Planck 求和、多步 Verlet 积分器。

这些临时循环付出双重代价：每射线数百到数万 ALU 周期拖垮帧率；在紧步数预算和 IEEE-754 单精度下，粗循环解出的是失真物理——十二步球壳在日落地平线画出阶梯带，固定步长 Verlet 光线在光子球附近发散，截断谱和裁剪高频波矩，六十赫兹 Euler 积分器累积向下弹道漂移。即使精确解析原函数也常因 WebGL2 单精度相减抵消而崩溃。这篇论文值得读，是因为它把“从野生世界代码中自动挖出既更快又更接近连续物理的闭式公式”做成了一个可验证的系统。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于“代码世界模型 + 符号回归 + 着色器数值优化”的交叉线：它不训练新的神经世界模型，而是把已有单 HTML 世界里的物理模拟循环当作可执行规格，自动蒸馏成紧凑的解析定律。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 从 3,183 个单 HTML 世界挖出的物理模拟循环 $k_{\mathrm{loop}}$（含 1,305 个自定义 GLSL 循环和 36,138 个 JavaScript 数学循环），以及物理域 $\mathcal{D}$ |
| 输出 | 经认证的闭式替换 $f^{\star}$：在 32 位着色器下稳定、无极点、ALU 成本低，并附带区间证书 |
| 成功标准 | 在留出连续物理测试网格和边界压力集上，同时满足：硬件 ALU 成本显著下降；32 位连续 PSNR 高；区间极点安全率 100%；能零样本迁移到新介质/行星几何 |

论文把任务形式化为：给定有限步循环 $k_{\mathrm{loop}}:\mathcal{D}\to\mathbb{R}^{m}$ 和它逼近的精确连续极限 $k^{\star}$，寻找参数化候选 $f(x)=\Psi(x,g(\Phi(x)))$，在硬件 ALU 成本约束下最大化 32 位连续 PSNR，并强制所有分母在不变包围盒上严格为正。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有工具留下这个瓶颈未解。代数超优化器保持精确程序语义或拟合单变量库函数，无法把多步 ODE 积分器或奇异积分坍缩成紧凑的多变量定律；感知引导的着色器搜索靠人工评分调循环次数，但仍保留循环执行；黑盒符号回归和语言模型方程搜索在原始模拟表上挣扎，卡在耦合坐标上，或发出会让着色器崩溃的分母极点。

**前作/既有路线及其局限**

- 代数超优化器（Herbie、Chassis、Growlibm、AutoNumerics-Zero）：保持精确程序语义或拟合单变量库函数，不能把多步 ODE 积分器或奇异积分坍缩成紧凑多变量定律。
- 感知引导着色器搜索（PercepTune）：靠人工视觉排名调循环次数，仍保留循环执行，不消除运行时循环成本。
- 黑盒符号回归（PySR、AI Feynman、PSRN）：在原始模拟表上卡在耦合坐标，缺少连续 oracle、坐标充分性检查和 32 位着色器区间界，会漏掉弯曲地平线奇点并发出崩溃着色器的分母极点。
- 语言模型方程搜索（LLM-SR、AlphaEvolve 等）：在掠射地平线、临界折射角和相对论奇点附近精度急剧下降。
- 手工图形学代理（Schlick、Fenton–McKee、Beloborodov、Wyman 等）：每个都需要定制手工推导，不能自主发现多变量解析定律。

> **缺口一句话**
>
> 现有方法要么保留循环、要么只做单变量拟合、要么在耦合坐标和奇点附近失效——缺少一个能把野生世界代码里的多步循环自动变成“更快、更准、无极点、32 位稳定”的闭式定律的端到端系统。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“发现目标”和“搜索前的坐标约化”这两个环节，而不是去改着色器编译器或循环展开。理由很直接：循环慢和失真的根源不是循环写法不够聪明，而是循环本身在逼近一个连续极限却只走了有限步。如果继续在循环内部优化，最多把循环调快一点，无法消除截断误差和离散化带纹；如果把目标从“模仿有限步循环”改成“重建连续极限”，闭式公式就有机会同时更快和更准。

> **改动逻辑**
>
> 把监督目标从 $k_{\mathrm{loop}}$ 换成连续参考解 $k^{\star}$，再用无量纲不变量 $\Phi(x)$ 把物理缩放和几何对称性从待学残差中剥离出去。这样符号回归只需要拟合低维残差，而不是在原始耦合坐标里硬搜；同时用区间算术证书保证分母在物理域上严格为正，避免“拟合得好但着色器里出极点”的失败模式。

> **借力点、代价与适用边界**
>
> 借力点：连续参考解可由多精度求积或八阶 Dormand–Prince 积分合成；最近邻充分性检验能在毫秒级拒绝丢失物理自由度的坐标映射；主动采样把样本集中到弯曲奇异流形；区间算术给出零极点证书；跨仓库符号记忆把已验证模板迁移到新内核。代价：需要为每个循环合成连续 oracle，且符号搜索本身有预算；适用边界是确定性积分、隐式根和低维轨迹——混沌多体、离散碰撞级联和随机程序噪声被论文明确排除。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法是一个自主神经符号智能体：它从单 HTML 世界挖出物理模拟循环，合成收敛的连续参考求解器，验证无量纲坐标约化是否充分，主动采样弯曲奇异边界，把符号回归与区间算术极点认证配对，最后把认证公式放回完整世界做实时验证。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 挖掘 | GitHub 单 HTML 仓库（零外部脚本/样式/网格/纹理/音频，>15KB，结构哈希去重） | 3,183 个唯一世界、1,305 个 GLSL 循环、36,138 个 JS 数学循环、32 个基准内核 |
| 连续 oracle | 循环 $k_{\mathrm{loop}}$ 的抽象语法树 | 机器精度参考求解器 $k^{\star}$（多精度求积或八阶 Dormand–Prince 交叉检查） |
| 坐标约化 | 物理域 $\mathcal{D}$ 与候选映射 $\Phi$ | 通过最近邻充分性检验的原子不变量映射 |
| 符号搜索 | 采样集 $\mathcal{S}$ 与 $\Phi(\mathcal{S})$ | Pareto 最优候选 $f^{\star}$ |
| 认证 | 候选表达式与不变包围盒 $\mathcal{D}_{\mathrm{box}}$ | 零极点、零定义域错误的区间证书 |

**操作步骤**

1. **合成连续参考求解器**：从 $k_{\mathrm{loop}}$ 的抽象语法树识别控制微分方程、隐式根或定积分，合成机器精度参考求解器 $k^{\star}$，并用多精度求积或八阶 Dormand–Prince 积分交叉检查。
2. **提出并检验原子不变量映射**：用 Buckingham-$\Pi$ 比值、Lie 缩放不变量或无抵消几何弦提出 $z=\Phi(x)$；用最近邻充分性检验计算不可约方差 $\hat{\sigma}_{\mathrm{irred}}^{2}(\Phi)$ 和 Bayes 上限 $\mathrm{PSNR}_{\mathrm{ceil}}(\Phi)$，拒绝有损坐标投影。
3. **主动采样与符号回归**：在 $\Phi$ 空间运行符号回归，用信赖域最小二乘对 $k^{\star}$ 抛光常数；每轮把最大化采集分数 $a(x)$ 的主动 minimax 点加入采样集，重点覆盖弯曲奇异流形。
4. **32 位奇偶校验与区间极点认证**：候选先在原生 32 位角点和边界压力网格上匹配 64 位 PSNR；再把 $\mathcal{D}_{\mathrm{box}}$ 分块，用向外舍入区间包络验证所有分母不含零、所有根式底非负。
5. **Pareto 选择与符号记忆**：在 $\mathrm{PSNR}_{\mathrm{fp32}}-\lambda C_{\mathrm{ALU}}$ 目标下返回 Pareto 最优 $f^{\star}$，把剥离数值常数的认证模板存入符号记忆 $\mathcal{M}$，供跨仓库零泄漏迁移。

**公式**

```text
$\max_{f=\Psi(\cdot,g\circ\Phi)}\ \mathrm{PSNR}_{\mathrm{fp32}}(f,k^{\star})-\lambda\,C_{\mathrm{ALU}}(f)\quad\text{s.t.}\quad \inf_{z\in\mathcal{D}_{\mathrm{box}}}|q(z)|>0\ \forall q\in\mathcal{Q}(g)$
```

**白话：**白话解释：在“32 位连续保真度减去 ALU 成本惩罚”的目标下选公式；$\lambda>0$ 描出 Pareto 前沿；约束要求所有分母子表达式 $q$ 在不变包围盒 $\mathcal{D}_{\mathrm{box}}$ 上严格不为零，即排除极点。

**公式**

```text
$\hat{\sigma}_{\mathrm{irred}}^{2}(\Phi)=\frac{1}{2N}\sum_{i=1}^{N}\bigl(y_{i}-y_{\nu(i)}\bigr)^{2},\quad \mathrm{PSNR}_{\mathrm{ceil}}(\Phi)=20\log_{10}\!\bigl(\Delta y/\hat{\sigma}_{\mathrm{irred}}(\Phi)\bigr)$
```

**白话：**白话解释：$\nu(i)$ 是 $\Phi$ 空间里离第 $i$ 个样本最近的邻居；如果两个样本在 $\Phi$ 空间很近但输出 $y$ 差很多，说明 $\Phi$ 丢了关键物理自由度，不可约方差就大、上限 PSNR 就低。$\hat{\sigma}_{\mathrm{irred}}\to 0$ 当且仅当 $\Phi$ 保留了所有承重物理自由度。

> **贯穿例子：从四十步 tanh Newton 水波循环到零超越函数闭式**
>
> 输入是一个 Fluid-Simulation 世界里的四十步 tanh Newton 循环，用来解 $\omega^{2}=gk\tanh(kh)$。智能体先合成连续参考解 $k^{\star}$，再提出无量纲坐标 $x=\omega^{2}h/g$ 和 $s=\sqrt{x}$，最近邻充分性检验通过。符号回归在 $(x,s)$ 空间发现 $\hat{k}(\omega,g,h)=\frac{x}{h}+\frac{3.187601\,s}{h\bigl(x^{5}+(s+x(s+0.07753391)+1.7774181)^{2}\bigr)}$：分母是平方和，保证深水和浅水渐近精确，且不含双曲或指数调用。32 位区间认证确认分母在物理域上严格为正。放回世界后，它消除了耦合造波机增益里 32 位 $\cosh(2kh)$ 溢出缺陷，并在更低 ALU 成本下超过 Fenton–McKee 和 Guo 的经典近似。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在 3,183 个唯一单 HTML 世界仓库和八个域的 32 个代表性物理内核上进行。每个域四个内核，对比四类基线：逐字世界代码循环、等预算经典数值代理、在未约化程序输入上的黑盒 Raw SR、匹配预算的语言模型方程搜索 LLM-SR。评估用留出连续测试网格和边界压力集。

*表 2 摘录：八个域的平均硬件 ALU 成本、连续 PSNR（dB）与区间极点安全率（数字来自材料 Table 2）*

| 物理域 | 循环 ALU | 本文 ALU | 成本降幅 | 经典 PSNR | Raw SR | LLM-SR | 本文 FP64/FP32 | 安全率 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Wave Dispersion | 832.2 | 42.5 | 20.7× | 47.91 | 35.58 | 43.94 | 66.00 / 66.00 | 100% |
| Drag Ballistics | 3,182.0 | 58.0 | 38.0× | 59.67 | 29.45 | 54.48 | 65.49 / 65.49 | 100% |
| Interface Optics | 73.2 | 37.2 | 1.8× | 55.38 | 30.67 | 39.83 | 63.64 / 63.64 | 100% |
| Orbital Fresnel | 1,358.0 | 43.0 | 10.0× | 63.75 | 51.33 | 46.24 | 69.63 / 69.63 | 100% |
| Atmospheric Sky | 720.0 | 89.0 | 8.6× | 69.22 | 32.78 | 45.65 | 96.17 / 96.23 | 100% |
| Thermal Planck | 3,043.5 | 27.0 | 91.7× | 44.03 | 58.27 | 78.94 | 78.82 / 78.82 | 100% |
| Photon Geodesics | 4,200.0 | 25.5 | 167.8× | 56.75 | 52.15 | 53.80 | 79.54 / 79.54 | 100% |
| Ocean Spectra | 20,899.2 | 65.0 | 47.8× | 22.19 | 40.13 | 57.65 | 94.60 / 94.58 | 100% |
| Overall（32 内核） | 4,288.5 | 48.4 | 23.3× | 52.36 | 41.29 | 52.56 | 76.74 / 76.74 | 100% |

读数字：总体几何平均 ALU 成本从 4,288.5 降到 48.4，降幅 23.3×；32 位连续 PSNR 平均 76.74 dB，与 64 位相同，说明没有单精度退化；区间极点安全率 100%。对比基线：经典数值代理 52.36 dB、Raw SR 41.29 dB、LLM-SR 52.56 dB。论文称在八个域中的七个取得最高精度，并在超过一半的基准任务上连续精度超过原始有限步循环。注意各域差异很大：Interface Optics 只降 1.8×，而 Photon Geodesics 降 167.8×；Ocean Spectra 的循环成本高达 20,899.2，是降幅最大的域之一。

> **读数字前先看条件**
>
> 这些数字是在“留出连续测试网格 + 边界压力集”上、以连续参考解 $k^{\star}$ 为真值测得的，不是原始循环的逐位复现；PSNR 的分母是连续跨度 $\Delta y$。ALU 成本是论文定义的加权周期模型（加减乘 1、除和平方根 4、初等超越 8、一般幂 12），不是实测 GPU 周期。实时世界加速（表 5）是另一组实验，受 Amdahl 定律和场景瓶颈影响，不能直接与表 2 的 ALU 降幅互换。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持总体 23.3× 成本降幅与 76.74 dB 连续 PSNR；S2 支持 100% 区间极点安全率；S3 支持实时世界加速与视觉缺陷消除。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **不变量充分性检验** ｜ 状态：已报告
  - 设置：对比保留与省略最近邻充分性检验（Figure 5a）
  - 结果：材料称充分性验证在毫秒级拒绝不完整不变量映射；省略物理比值会限制下游符号回归
  - 判断：充分性检验是防止坐标投影丢信息的前置闸门
- **主动边界采样** ｜ 状态：已报告
  - 设置：在 120/240/480 点预算下比较 Uniform Random、Sobol-Chebyshev、Residual Only、Active Minimax（Table 3）
  - 结果：Geo-Mean $\varepsilon_{\max}$：Uniform 0.728/0.530/0.491，Sobol-Chebyshev 0.379/0.354/0.316，Residual Only 0.276/0.275/0.313，Active Minimax 0.382/0.367/0.313；Photon Cut 上 Active vs. Uniform 为 16.97×/7.89×/2.81×
  - 判断：主动采样在弯曲内部奇点（如光子球）上显著降低最坏误差，但优势随预算增大而收窄
- **跨仓库符号记忆** ｜ 状态：已报告
  - 设置：No Memory、Text Summary、Symbolic Memory 三种配置（Table 4）
  - 结果：No Memory 25.31→24.18 dB，Pass 50.0%，Safe 87.5%；Text Summary 22.72→32.67 dB，Pass 25.0%，Safe 87.5%；Symbolic Memory 39.25→45.79 dB，Pass 100%，Safe 100%
  - 判断：结构化符号记忆在未见内核对上实现首轮充分性，明显优于会丢失无量纲比值的自然语言摘要
- **端到端发现阶段增益** ｜ 状态：已报告
  - 设置：Raw SR、LLM-SR、Ours (Full SR) 三阶段对比（Table 4）
  - 结果：Mean dB：41.29 / 52.56 / 76.74；Med. dB：37.20 / 47.03 / 71.10；Min dB：18.20 / 26.25 / 48.12；Gain：+0.00 / +11.27 / +35.45
  - 判断：不变量与边界接地把平均保真度提升超过 24 dB，并保证八个域全部极点安全
- **连续 oracle 消融** ｜ 状态：未报告
  - 设置：材料未给出“去掉连续参考解、直接用有限步循环作监督”的单独消融表
  - 结果：材料未报告该消融
  - 判断：无法从现有材料判断连续 oracle 的单独贡献幅度
- **区间极点认证消融** ｜ 状态：未报告
  - 设置：材料未给出“去掉区间认证、只保留 32 位奇偶校验”的单独消融表
  - 结果：材料未报告该消融
  - 判断：无法从现有材料判断区间认证对安全率的单独贡献
- **混沌/随机系统组件消融** ｜ 状态：不适用
  - 设置：论文明确把混沌多体、离散碰撞级联和随机程序噪声排除在闭式蒸馏目标之外
  - 结果：这些系统不存在可蒸馏的紧凑闭式目标
  - 判断：该设定下组件消融不适用

分析：消融把“为什么有效”拆成四层。第一层是坐标约化——充分性检验在搜索前就拦住丢自由度的映射，避免符号回归在错误坐标里空转。第二层是采样——Table 3 显示主动 minimax 在光子球这类弯曲内部奇点上把最坏误差压到均匀随机的 1/16.97（120 点），但预算到 480 点时优势收窄到 2.81×，说明主动采样的收益随样本密度饱和。第三层是记忆——Table 4 里 Symbolic Memory 的首轮 39.25 dB 和 100% 通过率，对比 Text Summary 的 25.0% 通过率，说明“剥离常数的符号模板”比自然语言摘要更能跨仓库迁移。第四层是端到端——Full SR 的 76.74 dB 比 LLM-SR 高 24.18 dB，最小 dB 从 26.25 提到 48.12，说明增益不是靠少数容易内核拉高平均。

**论文自述局限**

- 闭式蒸馏只针对确定性积分、隐式根和低维轨迹。
- 超出 Lyapunov 视界的混沌多体系统、离散碰撞级联和随机程序噪声有意编码状态历史或空间熵，没有紧凑闭式。
- 多反弹辐射传输和耦合流体求解器仍需要外层时间步进，尽管每个子区间内的局部 Green 步仍可解析替换。
- 端到端帧率增益在几何受限场景中服从 Amdahl 定律。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在 3,183 个单 HTML 世界和八个域 32 个物理内核上，发现的闭式公式把几何平均 ALU 成本降低 23.3×，平均连续 PSNR 达 76.74 dB（64 位与 32 位相同），区间极点安全率 100%。
- 在超过一半的基准任务上，闭式公式的连续精度超过原始有限步循环。
- 把认证公式放回六个完整单 HTML 世界，同时获得运行时加速和 32 位连续保真度提升，并消除日落臭氧阶梯、水下临界角畸变、光子环模糊和弹道漂移。
- 单根 Snell 定律在六种光学介质上零样本迁移，臭氧弦多项式从地球迁移到火星保持 32 位保真度高于 127 dB。
- 结构化符号记忆在未见内核对上实现首轮充分性，明显优于自然语言摘要。

**结论成立的条件**

- 目标循环必须逼近一个确定性连续极限（积分、隐式根、低维轨迹），且能合成机器精度参考解。
- 物理域必须能构造不变包围盒，使区间算术证书可验证分母严格为正。
- 评估以连续参考解 $k^{\star}$ 为真值，PSNR 分母是连续跨度 $\Delta y$；ALU 成本是加权周期模型而非实测 GPU 周期。
- 实时加速受 Amdahl 定律和场景瓶颈约束，几何受限场景的端到端收益会小于内核级 ALU 降幅。
- 零样本迁移依赖不变量映射把介质/行星常数剥离到 $\Phi$ 之外；若常数被吸收进不透明有理系数，迁移会失效。

**仍不确定或未覆盖的部分**

- 材料未报告连续 oracle 和区间极点认证的单独消融，无法量化它们各自的贡献。
- 材料未给出符号搜索的失败率、搜索预算与成功率的完整曲线，也未报告在 32 个内核之外的新域上的泛化。
- 材料未报告多反弹辐射传输和耦合流体求解器中外层时间步进的实际加速比。
- 材料未报告混沌多体、离散碰撞级联和随机程序噪声的定量失败边界。
- 材料未报告不同 GPU 架构上加权 ALU 模型与实测周期的偏差。

> **带走一句话**
>
> 把监督目标从有限步循环换成连续极限，再用不变量约化、主动奇点采样和区间极点证书把符号回归“接地”，就能把野生世界代码里的慢循环变成更快、更准、32 位无极点且可零样本迁移的闭式物理定律——前提是目标系统存在确定性连续极限。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.1 表 2 Overall 行 — “Overall | All 32 Kernels | 4,288.5 | 48.4 | 23.3 $\times$ | 52.36 | 41.29 | 52.56 | 76.74 / 76.74 | 100%” 支持：总体 ALU 成本降幅 23.3×、连续 PSNR 76.74 dB、32 位与 64 位一致、安全率 100%
- **[S2]** §5.1 表 2 表头与 Safe 列 — “| Hardware ALU Cost | Baseline PSNR (dB) | Ours (Certified)” 支持：表 2 报告的是认证后的闭式公式及其区间极点安全率
- **[S3]** §5.3 第 1 段 — “Across all six live worlds, closed-form replacement simultaneously accelerates execution and raises 32-bit continuum fidelity, removing sunset ozone staircases, underwater critical-angle distortion, photon-ring blurring, and sixty-hertz downward ballistic trajectory drift.” 支持：放回完整单 HTML 世界后同时获得运行时加速和视觉缺陷消除
- **[S4]** §1 Introduction 第 4 段 — “Can an autonomous agent mine physical loops from wild world modeling codes and replace them with compact closed forms that are simultaneously faster and closer to continuum physics?” 支持：论文的核心研究问题
- **[S5]** §3 Continuum-Grounded Discovery Objective 第 1 段 — “Evaluating candidates against $k^{\star}$ rather than $k_{\mathrm{loop}}$ allows closed forms to surpass coarse loop accuracy.” 支持：解决思路的关键：把监督目标从有限步循环换成连续极限
- **[S6]** §4.1 第 2 段 — “where $\hat{\sigma}_{\mathrm{irred}}(\Phi)\to 0$ iff $\Phi$ retains all load-bearing physical degrees of freedom.” 支持：最近邻充分性检验的判据含义
- **[S7]** §4.3 第 2 段 — “Intuitively, satisfying Eq. (6) certifies zero poles and zero domain errors throughout $\mathcal{D}_{\mathrm{box}}$.” 支持：区间算术证书保证零极点和零定义域错误
- **[S8]** §5.2 表 3 Photon Cut 行 — “Active vs. Uniform | 16.97 $\times$ | 7.89 $\times$ | 2.81 $\times$” 支持：主动采样在光子球奇点上相对均匀采样的最坏误差优势随预算收窄
- **[S9]** §5.2 表 4 Memory 块 Symbolic Memory 行 — “Symbolic Memory | 39.25 | 45.79 | 100% | 100%” 支持：结构化符号记忆实现首轮充分性和 100% 安全率
- **[S10]** §5.2 表 4 Stages 块 Ours (Full SR) 行 — “Ours (Full SR) | 76.74 | 71.10 | 48.12 | +35.45” 支持：端到端发现阶段相对 Raw SR 的平均、中位和最小保真度增益
- **[S11]** §5.4 第 2 段 — “transferring our 76-ALU division-free ozone chord polynomial directly from Earth to a Martian stratospheric shell ( $R_{\mathrm{Mars}}=3{,}389.5\,\mathrm{km}$ ) with zero retuning preserves 32-bit fidelity above 127 dB” 支持：零样本迁移到火星几何保持高保真度
- **[S12]** §6 Limitations 第 1 段 — “Closed-form distillation targets deterministic integrals, implicit roots, and low-dimensional trajectories.” 支持：论文自述的适用边界
- **[S13]** §6 Limitations 第 1 段 — “Multi-bounce radiative transport and coupled fluid solvers still require outer time stepping” 支持：多反弹辐射传输和耦合流体仍需外层时间步进
- **[S14]** §6 Limitations 第 1 段 — “end-to-end frame-rate gains obey Amdahl’s law in geometry-bound scenes.” 支持：端到端帧率增益受 Amdahl 定律约束
- **[S15]** §5.1 第 2 段 — “Our discovered closed forms achieve the highest accuracy across seven of eight domains” 支持：八个域中七个取得最高精度
- **[S16]** §5.1 第 2 段 — “surpass the original finite-step world loops in continuum accuracy across more than half of all benchmark tasks” 支持：超过一半任务上连续精度超过原始有限步循环
- **[S17]** §5.3 第 2 段 — “Runtime gains split cleanly by execution bottleneck.” 支持：运行时增益按执行瓶颈分化，不能与 ALU 降幅直接互换
- **[S18]** §4.2 第 1 段 — “Approximation errors in physical shaders concentrate along curved singular manifolds: planetary limb horizons, critical-angle refraction knees, and black-hole photon spheres.” 支持：主动采样针对弯曲奇异流形的动机
- **[S19]** §5.1 第 1 段 — “We evaluate four mined physical kernels in each of the eight domains against four baseline families on held-out continuum test grids and boundary stress sets” 支持：主实验设置：八个域各四个内核、四类基线、留出连续网格和边界压力集
- **[S20]** §5.1 第 1 段 — “verbatim World-Code Loops, equal-budget Classical Numerical surrogates” 支持：基线包括逐字世界代码循环和等预算经典数值代理

**论文自述局限**

- 闭式蒸馏只针对确定性积分、隐式根和低维轨迹。
- 超出 Lyapunov 视界的混沌多体系统、离散碰撞级联和随机程序噪声有意编码状态历史或空间熵，没有紧凑闭式。
- 多反弹辐射传输和耦合流体求解器仍需要外层时间步进，尽管每个子区间内的局部 Green 步仍可解析替换。
- 端到端帧率增益在几何受限场景中服从 Amdahl 定律。

**建议后续验证**

- 在 32 个基准内核之外的新物理域（如声学、电磁散射、热传导）上复现发现流程，检验泛化。
- 补充连续 oracle 和区间极点认证的单独消融，量化各自对 PSNR 和安全率的贡献。
- 在不同 GPU 架构上实测加权 ALU 模型与真实着色器周期的偏差，并报告几何受限场景的端到端帧率。
- 对多反弹辐射传输和耦合流体求解器，测量外层时间步进保留后的实际加速比。
- 报告符号搜索的失败率、搜索预算与成功率的完整曲线，以及混沌/随机系统的定量失败边界。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
