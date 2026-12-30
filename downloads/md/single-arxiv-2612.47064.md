# Discovering Efficient Formulas from Code World Models

> 单篇精读 · SINGLE

**核心主张：**从单文件HTML世界代码中自动发现并认证闭式物理公式，替代慢且失真的数值循环。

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

前沿编码智能体越来越多地生成自包含的单文件 HTML 世界：用 Three.js、WebGL2 和 GLSL 把几何、大气辐射、水光学、弹道和相对论光线追踪打包进一个可移植文件。与逐帧幻觉纹理的神经视频模型不同，这类代码世界在每个渲染像素和仿真步上执行显式物理方程。问题在于，单文件世界不能捆绑外部二进制纹理或预计算查找表，于是当物理定律没有显然的初等表达式、或在单精度着色器里不稳定时，编码模型就退回到粗粒度数值循环：牛顿迭代、黎曼求积、固定步长轨迹积分。

这些临时循环带来双重惩罚。第一，每条光线执行数百到数万 ALU 周期会拖垮帧率。第二，在紧步数预算和 IEEE-754 单精度下，粗循环解出的是失真物理：十二步球壳在日落地平线上画出阶梯条带，固定步长 Verlet 光线在光子球附近发散，截断谱和裁掉高频波矩，六十赫兹欧拉积分累积向下弹道漂移。即便精确解析原函数，也常因 WebGL2 单精度中的相减抵消而崩溃。

这篇论文值得读的地方在于：它不把问题当成“再调调循环步数”或“换个人工近似”，而是问一个更根本的问题——能否让自主智能体从野生世界建模代码里挖出物理循环，并用紧凑闭式同时做到更快、更接近连续物理。它给出的答案是神经符号智能体：重建连续极限参考解、验证无量纲坐标约化、主动采样弯曲奇异边界、用区间算术认证极点安全，并在 3,183 个单 HTML 仓库和 32 个物理核上做了实测。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于“代码世界模型 + 符号回归 + 着色器数值优化”的交叉线：上游是编码智能体生成可执行世界代码，下游是图形学里的实时着色器性能与保真度。论文把任务定义为：给定从单文件 HTML 世界中挖出的有限步物理循环 $k_{\mathrm{loop}}$，自动发现一个紧凑闭式 $f$，使其在物理域上同时满足 32 位着色器保真度高、硬件 ALU 成本低、且在整个包围盒内无极点、无定义域错误。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 从单 HTML 世界挖出的有限步循环 $k_{\mathrm{loop}}$、物理域 $\mathcal{D}$、符号记忆库 $\mathcal{M}$ |
| 输出 | 经认证的闭式替换 $f^{\star}$，可直接放回完整单文件世界 |
| 成功标准 1 | 32 位连续 PSNR 高，且不劣于 64 位（单精度无退化） |
| 成功标准 2 | 硬件 ALU 成本显著低于原循环 |
| 成功标准 3 | 区间认证：整个 $\mathcal{D}_{\mathrm{box}}$ 内分母严格为正、根号底非负 |
| 成功标准 4 | 放回完整世界后运行时加速并消除视觉离散缺陷 |

注意任务边界：它针对的是确定性积分、隐式根和低维轨迹，不是所有仿真。论文在局限里明确说，混沌多体系统、离散碰撞级联和随机程序噪声有意编码状态历史或空间熵，没有紧凑闭式；多反弹辐射传输和耦合流体求解器仍需外层时间步进。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有工具各自卡在一个环节上。代数超优化器（Herbie、Chassis、Growlibm、AutoNumerics-Zero）能改写浮点表达式或拟合单变量库函数，但保持精确程序语义，无法把多步 ODE 积分器或奇异积分坍缩成紧凑多变量定律。感知引导的着色器搜索（PercepTune）靠人对单个程序打分来调循环次数，循环执行本身被保留。黑盒符号回归和语言模型方程搜索能从表格观测里恢复方程，但在原始仿真表上会卡在耦合坐标上，或吐出分母极点让着色器崩溃。

**前作/既有路线及其局限**

- 代数超优化器（Herbie、Chassis、Growlibm、AutoNumerics-Zero）：保持精确程序语义或拟合单变量库函数，不能坍缩多步 ODE 积分器或奇异积分为紧凑多变量定律。
- 感知引导着色器搜索（PercepTune）：靠人对单个程序打分调循环次数，保留循环执行，不消除循环成本与离散偏差。
- 黑盒符号回归（PySR、AI Feynman、PSRN 等）：在原始仿真表上难以解开耦合坐标，缺少连续参考解、坐标充分性检查和 32 位着色器区间界，会漏掉弯曲地平线奇点并吐出崩溃着色器的分母极点。
- 语言模型方程搜索（LLM-SR、AlphaEvolve 等）：能拟合平滑热曲线，但在掠射地平线、临界折射角和相对论奇点附近急剧退化。
- 人工图形学近似（Schlick、Fenton–McKee、Beloborodov、Wyman 等）：每个都需专门手工推导，不可自动扩展到新物理核。

> **缺口一句话**
>
> 现有路线要么只改写表达式不消除循环，要么从原始表格盲搜而缺少连续参考解、坐标充分性检查和 32 位极点认证——没有人把“从野生世界代码挖循环 → 连续极限参考 → 认证闭式 → 放回完整世界”做成一条自动闭环。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改“循环到闭式”这个环节，而不是别处？因为双重惩罚的根源在循环本身：步数调大能减误差但更慢，步数调小能提速但失真更重，这是一个无法靠调参同时解决的速度-精度死结。论文的改动逻辑是：把循环替换成闭式，同时消掉 ALU 成本和离散偏差；但闭式不能靠盲搜，必须先把“连续物理极限”作为监督目标，再用坐标约化、主动采样和区间认证把搜索空间压到可解且安全。

> **改动逻辑**
>
> 不是模仿有噪声的有限步循环，而是重建连续极限 $k^{\star}$ 作为参考解；不是直接在原始坐标上回归，而是先验证无量纲坐标约化是否保留全部载荷自由度；不是均匀采样，而是主动沿弯曲奇异流形加密；不是只比 64 位精度，而是用向外舍入区间界认证 32 位着色器全域无极点。

> **借力点、代价与适用边界**
>
> 借力点：物理循环本身携带微分方程/隐式根/定积分结构，可从 AST 识别并合成高阶参考解；Buckingham-Π 比值、Lie 缩放不变量和免抵消几何弦提供原子坐标映射；符号记忆库把认证模板跨仓库零泄漏迁移。代价：需要合成连续参考解、做区间认证和主动采样，搜索预算与实现复杂度高于直接回归；对混沌、离散碰撞和随机噪声不适用；多反弹输运和耦合流体仍需外层时间步进，端到端帧率增益受 Amdahl 定律约束。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法是一个自主神经符号智能体（Algorithm 1）。它从挖出的世界循环 $k_{\mathrm{loop}}$ 出发，先合成收敛的连续参考解 $k^{\star}$，再从符号记忆库检索对称性母题，然后循环提出原子不变量映射 $\Phi$ 和边界包络 $\Psi$，用最近邻充分性检验筛掉有损坐标投影，之后在 $\Phi$ 空间做符号回归、常数精修、32 位奇偶校验和区间测试，并用主动极小极大采样把新点加回数据集，最后返回 Pareto 最优闭式并更新记忆库。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 参考解合成 | 循环 AST、物理域 $\mathcal{D}$ | 机器精度参考解 $k^{\star}$（多精度求积或八阶 Dormand–Prince 交叉校验） |
| 坐标约化 | $k^{\star}$、候选 $\Phi$ | 通过充分性检验的 $\Phi$ 与边界包络 $\Psi$ |
| 符号搜索 | $\Phi(\mathcal{S})$、$k^{\star}$ | 候选闭式 $f=\Psi(x,g(\Phi(x)))$ |
| 认证与输出 | 候选 $f$、$\mathcal{D}_{\mathrm{box}}$ | Pareto 最优且区间认证的 $f^{\star}$，并写入 $\mathcal{M}$ |

**操作步骤**

1. **合成连续参考解**：从 $k_{\mathrm{loop}}$ 的抽象语法树识别控制微分方程、隐式根或定积分，合成机器精度参考求解器 $k^{\star}$，用多精度求积或八阶 Dormand–Prince 积分交叉校验。
2. **提出并验证原子坐标映射**：用 Buckingham-Π 比值、Lie 缩放不变量或免抵消几何弦提出 $z=\Phi(x)$，用最近邻充分性检验计算 $\mathrm{PSNR}_{\mathrm{ceil}}(\Phi)$，低于阈值 $\tau_{\mathrm{ceil}}$ 就拒绝，避免有损投影进入搜索。
3. **主动采样与符号回归**：从 $k^{\star}$ 在 $\mathcal{D}$ 上采样初始数据集 $\mathcal{S}$；每轮在 $\Phi(\mathcal{S})$ 上跑符号回归，用信赖域最小二乘对 $k^{\star}$ 精修常数，按 32 位奇偶和区间测试过滤候选，再把最大化采集分数的点加入 $\mathcal{S}$。
4. **区间认证与记忆更新**：把 $\mathcal{D}_{\mathrm{box}}$ 划分为 $B$ 个区间块，用向外舍入区间包络验证所有分母不含零、所有根号底非负；通过后按式 (3) 选 Pareto 最优 $f^{\star}$，把去掉数值常数的模板存入符号记忆库 $\mathcal{M}$。

**公式**

```text
$\max_{f=\Psi(\cdot,g\circ\Phi)}\ \mathrm{PSNR}_{\mathrm{fp32}}(f,k^{\star})-\lambda\,C_{\mathrm{ALU}}(f)\quad\text{s.t.}\quad \inf_{z\in\mathcal{D}_{\mathrm{box}}}|q(z)|>0\ \forall q\in\mathcal{Q}(g)$
```

**白话：**白话解释：在“32 位保真度减去 λ 倍硬件 ALU 成本”的目标下找最优闭式；约束是所有分母子表达式 $q$ 在整个包围盒 $\mathcal{D}_{\mathrm{box}}$ 上严格不为零，即全域无极点。$\lambda>0$ 用来描出精度-成本 Pareto 前沿。

**公式**

```text
$\hat{\sigma}_{\mathrm{irred}}^{2}(\Phi)=\frac{1}{2N}\sum_{i=1}^{N}\bigl(y_{i}-y_{\nu(i)}\bigr)^{2},\quad \mathrm{PSNR}_{\mathrm{ceil}}(\Phi)=20\log_{10}\!\bigl(\Delta y/\hat{\sigma}_{\mathrm{irred}}(\Phi)\bigr)$
```

**白话：**白话解释：$\nu(i)$ 是 $\Phi$ 空间中离第 $i$ 个样本最近的邻居；如果 $\Phi$ 保留了全部载荷物理自由度，那么 $\Phi$ 相近的样本其归一化残差 $y$ 也应相近，$\hat{\sigma}_{\mathrm{irred}}$ 趋近 0，$\mathrm{PSNR}_{\mathrm{ceil}}$ 趋近无穷。它给出符号搜索前的非参数贝叶斯上限，用来在毫秒级拒绝有损坐标投影。

> **贯穿例子：强场 Schwarzschild 光线偏折**
>
> 输入是 3d-black-hole-simulator 里的 160 步 Verlet 光线积分循环，它在光子球 $\beta_{\mathrm{crit}}=3\sqrt{3}/2$ 附近发散。智能体先从循环 AST 识别测地线方程，合成连续参考解 $k^{\star}$；提出无量纲坐标 $d=\beta/\beta_{\mathrm{crit}}-1>0$ 作为光子球超额量，最近邻充分性检验通过；主动采样在 $d\to 0$ 的弯曲奇异边界加密；符号回归得到 22-ALU 对数律 $\widehat{\Delta\phi}(\beta)=0.9954331\ln(1.000594+0.6882042/d+0.0793239/(d+0.2982956))$，内层有理项同时捕捉对数光子球发散和弱场 $2/\beta$ 偏折；区间认证确认分母在 $d>0$ 上严格为正；放回完整世界后，单精度实时渲染加速超过三百倍。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：从 3,183 个唯一单 HTML 世界仓库（零外部脚本/样式/网格/纹理/音频，单文件大于 15 KB，结构哈希去重）中挖出 1,305 个自定义 GLSL 循环和 36,138 个 JavaScript 数学循环，整理出八个域共 32 个物理核。每个域取四个核，在留出连续测试网格和边界压力集上对比四类基线：原样世界代码循环、等预算经典数值近似、原始程序输入上的黑盒符号回归、匹配预算的语言模型方程搜索（LLM-SR）。

*表 2 汇总：八个域 32 个核的平均硬件 ALU 成本、连续 PSNR（dB）与区间极点安全率（数字均来自材料）*

| 域 | 循环 ALU | 本文 ALU | 成本降幅 | 经典近似 dB | 原始 SR dB | LLM-SR dB | 本文 FP64/FP32 dB | 安全率 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Wave Dispersion | 832.2 | 42.5 | 20.7× | 47.91 | 35.58 | 43.94 | 66.00 / 66.00 | 100% |
| Drag Ballistics | 3,182.0 | 58.0 | 38.0× | 59.67 | 29.45 | 54.48 | 65.49 / 65.49 | 100% |
| Interface Optics | 73.2 | 37.2 | 1.8× | 55.38 | 30.67 | 39.83 | 63.64 / 63.64 | 100% |
| Orbital Fresnel | 1,358.0 | 43.0 | 10.0× | 63.75 | 51.33 | 46.24 | 69.63 / 69.63 | 100% |
| Atmospheric Sky | 720.0 | 89.0 | 8.6× | 69.22 | 32.78 | 45.65 | 96.17 / 96.23 | 100% |
| Thermal Planck | 3,043.5 | 27.0 | 91.7× | 44.03 | 58.27 | 78.94 | 78.82 / 78.82 | 100% |
| Photon Geodesics | 4,200.0 | 25.5 | 167.8× | 56.75 | 52.15 | 53.80 | 79.54 / 79.54 | 100% |
| Ocean Spectra | 20,899.2 | 65.0 | 47.8× | 22.19 | 40.13 | 57.65 | 94.60 / 94.58 | 100% |
| Overall | 4,288.5 | 48.4 | 23.3× | 52.36 | 41.29 | 52.56 | 76.74 / 76.74 | 100% |

数字解读：整体几何平均 ALU 成本从 4,288.5 降到 48.4，降幅 23.3×；连续 PSNR 在 64 位和 32 位都是 76.74 dB，说明单精度没有退化；区间极点安全率 100%。对比基线，经典近似 52.36 dB、原始 SR 41.29 dB、LLM-SR 52.56 dB，本文高出二十多分贝。分域看，Ocean Spectra 和 Photon Geodesics 的成本降幅最大（47.8× 和 167.8×），Interface Optics 最小（1.8×），因为原循环本身只有 73.2 ALU。论文说本文在八个域中的七个取得最高精度，Thermal Planck 上与 Sakuma–Hattori 热模板持平但保持无极点。

> **读数字前先看条件**
>
> 这些数字是在“留出连续测试网格 + 边界压力集”上、以连续参考解 $k^{\star}$ 为真值测的，不是以原循环为真值；PSNR 的跨度 $\Delta y$ 是连续跨度，所以“超过原循环”指的是更接近连续物理，而不是更接近原循环输出。ALU 成本是按论文给定的 GPU 着色器延迟权重（加减乘 1、除和开方 4、初等超越 8、一般幂 12）估算的，不是实测 GPU 周期。32 位 PSNR 与 64 位相同只说明单精度无退化，不等于在所有硬件上无差异。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持整体 23.3× 成本降幅与 76.74 dB 双精度一致；S2 支持 3,183 仓库与 32 核的评测规模；S3 支持“超过半数任务上连续精度超过原有限步循环”的表述。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **不变量充分性检验** ｜ 状态：已报告
  - 设置：对比保留与省略最近邻充分性检验（Figure 5a）
  - 结果：充分性检验在毫秒级拒绝不完整不变量映射；省略物理比值会限制下游符号回归的上限
  - 判断：充分性检验是搜索前的必要闸门，防止有损坐标投影进入回归
- **主动边界采样** ｜ 状态：已报告
  - 设置：在 120/240/480 点预算下对比均匀随机、Sobol-Chebyshev、仅残差、主动极小极大（Table 3）
  - 结果：光子切割处主动 vs 均匀为 16.97×/7.89×/2.81×；Sobol vs 均匀为 2.41×/2.18×/2.51×；几何平均最大误差主动极小极大 0.382/0.367/0.313，均匀随机 0.728/0.530/0.491
  - 判断：主动采样沿弯曲内部奇点显著降低最坏误差，且预算越低优势越大
- **跨仓库符号记忆** ｜ 状态：已报告
  - 设置：对比无记忆、文本摘要、符号记忆三种配置（Table 4）
  - 结果：无记忆 25.31→24.18 dB、通过率 50.0%、安全率 87.5%；文本摘要 22.72→32.67 dB、25.0%、87.5%；符号记忆 39.25→45.79 dB、100%、100%
  - 判断：结构化符号记忆在未见核对上实现首轮充分性，显著优于会丢失无量纲比值的自然语言摘要
- **发现阶段递进** ｜ 状态：已报告
  - 设置：对比 Raw SR、LLM-SR、本文完整 SR 的平均/中位/最小 dB（Table 4）
  - 结果：Raw SR 41.29/37.20/18.20；LLM-SR 52.56/47.03/26.25；本文 76.74/71.10/48.12，增益 +35.45 dB
  - 判断：端到端不变量与边界接地把平均保真度提升二十多分贝，并保证八个域全域极点安全
- **零样本跨介质/跨行星迁移** ｜ 状态：已报告
  - 设置：Snell 律在六种光学介质、臭氧弦多项式从地球到火星（Table 6）
  - 结果：Snell 在 η=1.100 到 2.420 上均超过 87-ALU 三步牛顿循环；火星臭氧 127.63 dB，超过十二步球面光线步进九十多分贝
  - 判断：不变量映射把量纲缩放和几何弦对称性放在学习残差之外，使闭式无需重拟合即可跨体制迁移
- **完整单文件世界实时验证** ｜ 状态：已报告
  - 设置：六个完整单 HTML 世界放回闭式替换（Table 5）
  - 结果：加速 2.01× 到 676.86×，32 位连续 PSNR 全部提升，SSIM 均为 1.0000
  - 判断：闭式替换在完整世界中同时提速并消除视觉离散缺陷
- **混沌/离散碰撞/随机噪声场景的消融** ｜ 状态：不适用
  - 设置：论文未在这些场景上做闭式发现实验
  - 结果：材料未报告
  - 判断：论文自述这些场景没有紧凑闭式，因此不适用而非“无效”
- **多反弹辐射传输与耦合流体求解器的端到端消融** ｜ 状态：材料缺失
  - 设置：论文自述仍需外层时间步进，端到端帧率增益受 Amdahl 定律约束
  - 结果：材料未给出端到端消融数字
  - 判断：局部 Green 步可解析替换，但整体端到端收益未量化

分析：消融把四个机制拆得很清楚。充分性检验是“搜索前闸门”，它不直接提升最终精度，但防止有损坐标进入回归导致上限被锁死；主动采样解决的是弯曲内部奇点（光子球、临界折射膝、行星边缘）在均匀/张量 Chebyshev 网格下被欠采样的问题，Table 3 显示预算越低优势越大；符号记忆解决的是跨仓库迁移，文本摘要会丢掉无量纲比值，所以通过率只有 25.0%，而符号记忆 100%；阶段递进说明不变量与边界接地是主要增益来源。需要区分的是：这些消融都是在论文的 32 核基准上做的，Table 3 的“光子切割”只报告了相对倍数，没有给出绝对误差。

**论文自述局限**

- 闭式蒸馏只针对确定性积分、隐式根和低维轨迹。
- 混沌多体系统超出 Lyapunov 时域、离散碰撞级联和随机程序噪声有意编码状态历史或空间熵，没有紧凑闭式。
- 多反弹辐射传输和耦合流体求解器仍需外层时间步进；局部 Green 步可解析替换，但端到端帧率增益受 Amdahl 定律约束。
- 在几何受限场景中，端到端帧率增益受 Amdahl 定律约束。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在 3,183 个单 HTML 世界和 32 个物理核上，发现的闭式把几何平均 ALU 成本降低 23.3×，连续 PSNR 在 64 位和 32 位均为 76.74 dB。
- 在超过半数基准任务上，闭式的连续精度超过原有限步循环；在八个域中的七个取得最高精度。
- 区间认证在全部 32 个核上达到 100% 极点安全率。
- 放回六个完整单文件世界后，运行时加速 2.01× 到 676.86×，并消除日落臭氧阶梯、水下临界角畸变、光子环模糊和弹道漂移。
- Snell 律零样本迁移到六种光学介质，臭氧弦多项式从地球迁移到火星保持 127.63 dB。

**结论成立的条件**

- 目标物理核是确定性积分、隐式根或低维轨迹，且存在连续极限参考解。
- 物理域可被不变量映射 $\Phi$ 充分约化，且最近邻充分性检验通过。
- 候选闭式在 $\mathcal{D}_{\mathrm{box}}$ 上通过向外舍入区间认证，分母严格为正、根号底非负。
- ALU 成本按论文给定的 GPU 着色器延迟权重估算，PSNR 以连续参考解为真值。
- 端到端帧率增益受 Amdahl 定律约束，几何受限场景收益有限。

**仍不确定或未覆盖的部分**

- 材料未报告在真实 GPU 上实测的周期数或帧率，ALU 成本是加权估算。
- 材料未给出混沌多体、离散碰撞、随机噪声场景的闭式发现实验，论文自述不适用。
- 多反弹辐射传输和耦合流体求解器的端到端消融数字未在材料中给出。
- Table 3 的光子切割只报告相对倍数，未给绝对误差。
- 符号记忆的跨仓库零泄漏迁移在材料中只给了汇总结果，未给逐仓库泄漏审计细节。

> **带走一句话**
>
> 把“连续参考解 + 坐标充分性 + 主动奇异采样 + 区间极点认证”串成闭环，就能把野生世界代码里的慢循环换成更快、更准、且 32 位安全的闭式物理定律——前提是目标物理本身有紧凑连续极限。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 4 句 — “our discovered formulas cut arithmetic cost by over an order of magnitude while surpassing the continuum accuracy of the original finite-step loops on over half of all tasks” 支持：整体成本降幅超过一个数量级，且在超过半数任务上连续精度超过原循环
- **[S2]** 摘要第 4 句 — “Evaluated across 3,183 standalone single-HTML repositories and 32 physical kernels in eight domains” 支持：评测规模为 3,183 个单 HTML 仓库和八个域 32 个物理核
- **[S3]** §1 Introduction 第 5 段 — “our discovered formulas cut geometric-mean arithmetic cost by 23.3 $\times$ and reach 76.74 dB mean continuum PSNR in both 64-bit and 32-bit precision” 支持：整体 23.3× 成本降幅与 76.74 dB 双精度一致
- **[S4]** §3 World Corpus and Problem Setup 第 1 段 — “Stripping bundled minified engines such as three.min.js yields 3,183 unique worlds containing 1,305 custom GLSL loops and 36,138 JavaScript mathematical loops” 支持：语料挖掘规模：1,305 个 GLSL 循环和 36,138 个 JS 数学循环
- **[S5]** §4.1 Continuum Oracles and Sufficiency 第 2 段 — “To catch lossy coordinate projections before symbolic search, we test whether normalized residual $y$ is uniquely determined by $\Phi(x)$ .” 支持：最近邻充分性检验用于在符号搜索前拦截有损坐标投影
- **[S6]** §4.3 Interval Certification and Memory 第 1 段 — “Every candidate must first match 64-bit PSNR on a native 32-bit corner-and-boundary stress grid.” 支持：候选闭式必须先通过 32 位角点与边界压力网格的 64 位 PSNR 匹配
- **[S7]** §5.1 Main Results and Discovered Laws 第 2 段 — “Our discovered closed forms achieve the highest accuracy across seven of eight domains, match Sakuma–Hattori thermal templates while remaining pole-free at infinite temperature” 支持：八个域中七个取得最高精度，热模板持平且无极点
- **[S8]** §5.2 Disentangling Discovery Mechanisms 第 1 段 — “Active boundary sampling cuts worst-case error sharply over uniform and passive Chebyshev grids along curved interior singularities such as the photon sphere” 支持：主动边界采样沿弯曲内部奇点显著降低最坏误差
- **[S9]** §5.2 Disentangling Discovery Mechanisms 第 1 段 — “Structured symbolic memory achieves universal first-round sufficiency on unseen kernel pairs, substantially outperforming natural-language summaries that omit dimensionless ratios” 支持：符号记忆在未见核对上实现首轮充分性，优于文本摘要
- **[S10]** §5.3 Live Standalone World Verification 第 1 段 — “Across all six live worlds, closed-form replacement simultaneously accelerates execution and raises 32-bit continuum fidelity” 支持：六个完整单文件世界放回闭式后同时提速并提升 32 位连续保真度
- **[S11]** §5.4 Zero-Shot Physical Generalization 第 2 段 — “transferring our 76-ALU division-free ozone chord polynomial directly from Earth to a Martian stratospheric shell” 支持：臭氧弦多项式从地球零样本迁移到火星
- **[S12]** §6 Limitations and Conclusion 第 1 段 — “Chaotic many-body systems beyond their Lyapunov horizon, discrete collision cascades, and stochastic procedural noise intentionally encode state history or spatial entropy without compact closed forms.” 支持：论文自述混沌、离散碰撞和随机噪声场景没有紧凑闭式
- **[S13]** §6 Limitations and Conclusion 第 1 段 — “Multi-bounce radiative transport and coupled fluid solvers still require outer time stepping” 支持：多反弹辐射传输和耦合流体求解器仍需外层时间步进
- **[S14]** §6 Limitations and Conclusion 第 1 段 — “end-to-end frame-rate gains obey Amdahl’s law in geometry-bound scenes.” 支持：几何受限场景端到端帧率增益受 Amdahl 定律约束
- **[S15]** §5.2 Table 3 — “Active vs. Uniform | 16.97 $\times$ | 7.89 $\times$ | 2.81 $\times$” 支持：光子切割处主动采样相对均匀采样的误差倍数随预算变化
- **[S16]** §5.2 Table 4 — “Symbolic Memory | 39.25 | 45.79 | 100% | 100%” 支持：符号记忆配置的初始/最终 dB、通过率和安全率
- **[S17]** §5.2 Table 4 — “Ours (Full SR) | 76.74 | 71.10 | 48.12 | +35.45” 支持：完整 SR 相对 Raw SR 的平均/中位/最小 dB 与增益
- **[S18]** §5.3 Table 5 — “Gravity | Black-Hole Lens | 308.28 $\times$ | 60.27 | 89.75 | 1.0000” 支持：黑洞透镜世界放回闭式后的加速比与保真度
- **[S19]** §5.4 Table 6 — “Mars Ozone | $3{,}389.5\,\mathrm{km}$ | 36.42 | 127.63” 支持：火星臭氧零样本迁移的 32 位保真度
- **[S20]** §5.1 Main Results and Discovered Laws 第 1 段 — “We evaluate four mined physical kernels in each of the eight domains against four baseline families on held-out continuum test grids and boundary stress sets” 支持：实验设置：每域四个核、四类基线、留出连续测试网格与边界压力集

**论文自述局限**

- 闭式蒸馏只针对确定性积分、隐式根和低维轨迹。
- 混沌多体系统超出 Lyapunov 时域、离散碰撞级联和随机程序噪声有意编码状态历史或空间熵，没有紧凑闭式。
- 多反弹辐射传输和耦合流体求解器仍需外层时间步进；局部 Green 步可解析替换，但端到端帧率增益受 Amdahl 定律约束。
- 在几何受限场景中，端到端帧率增益受 Amdahl 定律约束。

**建议后续验证**

- 在真实 GPU 上实测闭式替换前后的着色器周期数与帧率，验证按延迟权重估算的 ALU 成本是否与硬件实测一致。
- 在论文未覆盖的混沌多体、离散碰撞和随机噪声场景上做闭式发现实验，确认“不适用”边界是否成立。
- 对多反弹辐射传输和耦合流体求解器做端到端消融，量化局部 Green 步解析替换在 Amdahl 定律下的实际帧率收益。
- 对符号记忆的跨仓库迁移做逐仓库泄漏审计，确认“去掉数值常数”确实实现零泄漏。
- 在更多单 HTML 世界和更多物理核上复现 32 位区间认证，检查 100% 极点安全率是否依赖特定域划分与区间块数 B。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Architecture diagram mapping a gray original runtime loop to a blue certified closed form alongside ozone horizon fidelity scatter and 18-kernel cost-fidelity shift scatter.](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47064/fig-01.png)

*图 1：Figure 1. Discovering closed-form physical laws from world codes: a , neuro-symbolic distillation from a runtime loop to a certified closed form; b , ozone horizon fidelity across zenith cosine $\mu$ ; c , ALU cost versus 32-bit PSNR across 18 discretization-limited loops. Architecture diagram mapping a gray original runtime loop to a blue certified closed form alongside ozone horizon fidelity scatter and 18-kernel cost-fidelity shift scatter. ｜ 出处：https://arxiv.org/html/2612.47064v1/fig1_overview.png*

![Log-log scatter of 3,183 single-HTML repositories by file size and math operations, paired with horizontal ALU reduction range plot across eight domains.](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47064/fig-02.png)

*图 2：Figure 2. Mined single-HTML corpus and domain ALU cuts. Log-log scatter of 3,183 single-HTML repositories by file size and math operations, paired with horizontal ALU reduction range plot across eight domains. ｜ 出处：https://arxiv.org/html/2612.47064v1/fig2_corpus_landscape.png*

![Four high-density scatter plots of 32-bit continuum fidelity in decibels across cross-medium Snell refraction, Schwarzschild photon-sphere singularity, curved-shell float32 cancellation, and quadratic-drag ballistic range.](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47064/fig-03.png)

*图 3：Figure 4. Pointwise 32-bit fidelity across 24,800 states for original loops or naive forms (gray) versus our closed forms (blue). Four high-density scatter plots of 32-bit continuum fidelity in decibels across cross-medium Snell refraction, Schwarzschild photon-sphere singularity, curved-shell float32 cancellation, and quadratic-drag ballistic range. ｜ 出处：https://arxiv.org/html/2612.47064v1/fig4_physical_field_scatters.png*

![Four ablation plots in decibels evaluating nearest-neighbor sufficiency checking, active boundary sampling across budgets, cross-repository symbolic memory across rounds, and discovery method progression across eight domains.](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47064/fig-04.png)

*图 4：Figure 5. Ablations on invariant sufficiency, active boundary sampling, symbolic memory, and discovery stages. Four ablation plots in decibels evaluating nearest-neighbor sufficiency checking, active boundary sampling across budgets, cross-repository symbolic memory across rounds, and discovery method progression across eight domains. ｜ 出处：https://arxiv.org/html/2612.47064v1/fig5_mechanism_ablations.png*

![Rendered sunset sky de-banding, underwater volumetric caustics, black-hole gravitational lensing, and execution time versus continuum PSNR across six standalone worlds.](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47064/fig-05.png)

*图 5：Figure 6. Live drop-in renders, horizon and lensing fidelity profiles, and runtime-accuracy gains across six standalone worlds. Rendered sunset sky de-banding, underwater volumetric caustics, black-hole gravitational lensing, and execution time versus continuum PSNR across six standalone worlds. ｜ 出处：https://arxiv.org/html/2612.47064v1/fig6_dropin_renders.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
