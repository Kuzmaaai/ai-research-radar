# MixWorld: Sim-and-Real Co-Training for Robotic World Models

> 单篇精读 · SINGLE

**核心主张：**用大规模仿真数据与有限真实数据联合训练动作条件世界模型，提升非常规交互与视角泛化。

- 作者：Lei Huang、Abhay Deshpande、Samuel M. Batema、Edison Zhu、Muhammad Zubair Irshad、Sergey Zakharov、Zhengbo Zou、Dhruv Shah
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.RO
- 方向：WAM
- 任务：WAM · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47093v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

动作条件世界模型（action-conditioned world model）根据机器人动作预测未来观测，是策略评估、测试时搜索和合成数据生成的基础设施。这类应用要求模型在动作偏离成功轨迹时仍能准确预测——例如抓取失败、碰倒邻近物体、重试等“非常规交互”（off-nominal interactions）。但现有大规模真实机器人数据集（如 DROID）以成功演示为主，对这类转移的监督非常有限。

论文要回答的现实问题是：能否用大规模物理仿真数据来补充有限的真实数据，训练出在真实部署域中更可靠的动作条件世界模型？仿真可以低成本生成重试、物体间接触等非常规交互，并覆盖多样相机视角；真实数据则把预测锚定在部署环境的外观与动力学上。这个问题值得读，因为它把“仿真到真实”的迁移从策略学习扩展到了世界模型本身，并且给出了视频预测质量、策略评估一致性和测试时搜索成功率三层下游证据。

> **证据：**[证据 S1] 支持背景中“真实数据以成功演示为主、非常规交互监督不足”的判断。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于机器人操作中的动作条件视频世界模型（action-conditioned video world model）研究线，具体任务是：给定多视角视觉历史、本体感知历史和未来动作序列，预测未来 H 步的多视角观测。它不训练新策略，而是改进世界模型本身，再用它做策略评估和 Best-of-N 测试时搜索。

*任务设定：输入、输出与成功标准*

| 项目 | 内容 |
| --- | --- |
| 输入 | 多视角 RGB 观测历史 $o_t=(I_t^{(1)},\ldots,I_t^{(K)})$、本体感知状态 $q_t$（末端执行器笛卡尔位置、朝向、夹爪位置）、未来动作 $a_{t+1:t+H}$、可选语言指令 $\ell$ |
| 输出 | 未来多视角观测序列 $o_{t+1:t+H}$ 的条件分布 $p_\theta(o_{t+1:t+H}\mid\mathcal{H}_t,a_{t+1:t+H},\ell)$ |
| 成功标准（视频预测） | PSNR、SSIM、LPIPS、FID、FVD 五项指标，以及 WorldArena 的 EWMScore 和人类偏好 ELO |
| 成功标准（下游） | 策略评估与真实机器人成功率的相关性（Pearson r、Spearman ρ、MMRV）；Best-of-N 测试时搜索的真实任务成功率 |

材料明确把评估重点放在真实机器人轨迹上，尤其是预测非常规交互和泛化到真实数据中欠代表的相机视角。这意味着任务的成功标准不是“在训练分布内更像”，而是“在部署域中更准、更能支撑下游决策”。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在数据覆盖上。大规模真实机器人数据集（DROID、Open X-Embodiment）以成功演示为主，世界模型对“动作偏离成功轨迹”的转移缺乏监督，可能无论动作如何都预测出有偏的结果。另一条路线是在真实机器人上主动采集交互（自主策略 rollout、动作影响最大化），虽然能多样化数据，但在物理机器人上采集成本高、难以规模化。仿真能低成本生成大规模操作数据，但此前“仿真+真实联合训练”的证据主要在策略学习上，尚未清楚是否适用于动作条件世界模型，以及仿真中学到的交互动力学能否迁移到真实世界。

**前作/既有路线及其局限**

- 大规模真实数据集训练世界模型（Ctrl-World、WEAVER 等）：数据以成功演示为主，非常规交互和欠代表视角覆盖不足。
- 真实机器人自主 rollout 采集（PlayWorld、VLAW）：能补充交互，但物理采集成本高、难以规模化。
- 主动数据采集策略（AIM）：通过最大化动作与下一状态互信息来选交互，但仍受限于真实机器人采集。
- 仿真到真实策略联合训练（Sim-and-Real Co-Training 等）：证明对策略有效，但未回答对动作条件世界模型是否有效、动力学能否跨域迁移。
- 仿真预训练世界模型再在线适配（Simulation Distillation）：需要任务特定的在线交互适配，而本文关注无需任务特定在线适配的联合训练。

> **缺口一句话**
>
> 真实数据缺非常规交互与视角覆盖，真实采集难规模化，而仿真数据能否作为动作条件世界模型的互补监督、其交互动力学能否迁移到真实世界，此前没有系统证据。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“训练数据来源”这个环节，而不是改模型架构或采集流程。理由有三：第一，世界模型的瓶颈被诊断为数据覆盖不足，而非架构容量；第二，仿真数据可以程序化生成重试、物体间接触和随机视角，正好补上真实数据缺的那部分；第三，真实数据负责把预测锚定在部署域的外观和动力学上，两者互补。作者的关键洞察是：视觉上不同的环境仍可能表现出相似的物理交互动力学，因此可以把仿真和真实数据当作训练时的互补来源。

> **改动逻辑**
>
> 不改 SVD 骨干、不改动作编码器结构，只改“喂什么数据、怎么混合、更新哪些参数”。这样可以直接复用已在 DROID 上预训练的 Ctrl-World 检查点，把仿真数据当作额外监督注入，而不是从零训练一个新模型。

> **借力点、代价与适用边界**
>
> 借力点：复用 Ctrl-World 预训练权重和 DROID 真实先验；仿真数据规模大（550k 轨迹、2,638 小时）且可程序化生成非常规交互。代价：仿真与真实存在视觉差异，全参数微调可能损害真实视觉保真度，因此论文同时探索 LoRA 低秩适配和域非对称动作 dropout 来保留真实视觉先验。适用边界：仿真数据主要是刚体抓取放置，是否适用于可变形物体和复杂接触动力学仍是开放问题；仿真/真实混合比例也只探索了有限范围。

> **证据：**[证据 S2] 支持“视觉不同但物理交互动力学可共享”的关键洞察，以及仿真补覆盖、真实锚定部署域的互补分工。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

MixWorld 的方法可以概括为：在 Ctrl-World 预训练检查点基础上，用真实 DROID 数据和仿真 MolmoBot-Data 联合训练动作条件视频世界模型。模型沿用 SVD 骨干，输入多视角历史、本体感知和未来动作，输出未来多视角视频。联合训练有两种策略：Naïve Mix（全参数微调、简单数据混合）和 LoRA with DCL（冻结 U-Net、只更新注意力层的低秩适配器，并加入潜空间动力学一致性损失）。

*方法输入与输出*

| 项目 | 内容 |
| --- | --- |
| 输入 | 多视角 RGB 历史 $o_t$、本体感知 $q_t$、未来动作 $a_{t+1:t+H}$、可选语言指令 $\ell$ |
| 输出 | 未来多视角观测序列 $o_{t+1:t+H}$ 的预测 |
| 训练数据 | 真实：DROID 95k 轨迹（76k 成功、19k 失败，350 小时，564 场景，52 栋建筑，3 相机视角）；仿真：MolmoBot-Data Franka Pick-and-Place 子集，550k 轨迹、2,638 小时、60k+ 环境、7k 资产 |
| 模型规模 | 1.3B 参数 SVD U-Net + 2.1M 参数动作编码器；LoRA 配置更新 28.7M 参数 |

**操作步骤**

1. **步骤 1：预训练真实世界模型**：在 DROID 真实数据上预训练动作条件世界模型（论文直接使用官方 Ctrl-World 检查点作为起点）。模型用冻结 VAE 编码各相机视角，潜变量沿高度维拼接，由时空 U-Net 联合去噪，动作编码器把本体感知和未来动作投影为帧级嵌入，通过交叉注意力条件化视觉 token。
2. **步骤 2：构造混合训练分布**：按概率 $\alpha$ 从仿真数据采样、否则从真实数据采样，形成联合训练分布。Naïve Mix 用 $\alpha=0.9$、学习率 $10^{-5}$，全参数更新 U-Net 和动作编码器，$\lambda_{\mathrm{dyn}}=0$。
3. **步骤 3：LoRA 适配与动力学一致性损失（可选策略）**：冻结预训练 U-Net，只在注意力层的 query/key/value/output 投影上加低秩更新 $\tilde{W}=W+\frac{\alpha_{\mathrm{LoRA}}}{r}BA$，$B$ 初始化为零。用 $\alpha=0.5$、rank-64、适配器学习率 $10^{-4}$、动作编码器学习率 $10^{-5}$，并加入 $\lambda_{\mathrm{dyn}}=0.1$、$J=4$ 的潜空间动力学一致性损失。
4. **步骤 4：域非对称动作 dropout**：对真实轨迹以概率 0.5 掩蔽动作嵌入，对仿真轨迹保留全部动作。这样模型只从真实数据学习“无动作条件”的视觉先验，而动作条件预测由两个域共同监督。
5. **步骤 5：下游使用**：训练完成后，世界模型用于两类下游任务：策略评估（用真实 rollout 首帧初始化，比较世界模型与真实成功率的相关性）和 Best-of-N 测试时搜索（每步采样 N=4 个候选动作块，在世界模型中 rollout，用 Robometer 排序，执行最高分候选的前 12 步）。

**公式**

```text
$\mathcal{L}_{\mathrm{total}}=\alpha\,\mathcal{L}(\theta;\mathcal{D}_{\mathrm{sim}})+(1-\alpha)\,\mathcal{L}(\theta;\mathcal{D}_{\mathrm{real}})$
```

**白话：**白话解释：总训练损失是仿真数据损失和真实数据损失的加权和。$\alpha$ 控制仿真数据的采样比例，$\alpha=1$ 表示只用仿真，$\alpha=0$ 表示只用真实。论文按概率 $\alpha$ 从仿真采样、否则从真实采样。

**公式**

```text
$\mathcal{L}_{\mathrm{diff}}=\mathbb{E}_{Z,c,\sigma,E}\left[\frac{1+\sigma^{2}}{\sigma^{2}}\left\|\hat{Z}_{\theta}(Z_{\sigma},\sigma,c)-Z\right\|_{2}^{2}\right]$
```

**白话：**白话解释：扩散训练损失。$Z$ 是干净的多视角潜变量序列，$Z_\sigma=Z+\sigma E$ 是加噪后的潜变量，$c$ 是视觉、本体感知、动作和语言条件，$\hat{Z}_\theta$ 是去噪后的潜变量。权重 $(1+\sigma^2)/\sigma^2$ 是 EDM 风格的噪声加权，让模型在不同噪声水平下都学好重建。

**公式**

```text
$\mathcal{L}_{\mathrm{dyn}}=\mathbb{E}_{Z,c,\sigma,E}\left[\frac{1}{J}\sum_{j=1}^{J}\frac{1}{H+1-j}\sum_{i=0}^{H-j}\|\Delta_{j}\hat{Z}_{i}-\Delta_{j}Z_{i}\|_{2}^{2}\right]$
```

**白话：**白话解释：潜空间动力学一致性损失。$\Delta_j Z_i=Z_{i+j}-Z_i$ 是间隔 $j$ 帧的潜变量时间差。这个损失要求重建潜变量的时间差与真实潜变量的时间差一致，从而显式监督“随时间怎么变”，而不只是单帧重建。$J\le H$ 是最大时间间隔。

> **贯穿例子：一次抓取失败的重试预测**
>
> 假设机器人执行“把绿色方块放到盘子上”的任务。输入是三个相机视角的历史帧、末端执行器位置和夹爪状态，以及未来 15 步动作序列。其中一次抓取动作偏离了成功轨迹，夹爪在方块旁边闭合，导致抓取失败并碰动邻近物体。真实数据中这类失败样本较少，但仿真数据里有大量重试和物体间接触。MixWorld 在联合训练后，预测出的未来视频应能反映“夹爪闭合但方块未被抓起、邻近物体被碰动”的物理后果，而不是无论动作如何都预测成功抓取。在 Best-of-N 搜索中，世界模型对 4 个候选动作块分别 rollout，Robometer 给预测帧打分，选出更可能成功的候选执行前 12 步。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：两个变体都从官方 Ctrl-World 检查点初始化，在 DROID 和 MolmoBot-Data 上联合训练 100k 步，batch size 128，图像分辨率 320×192，用 8 张 NVIDIA H200 GPU 训练 2–3 天。Naïve Mix 用 $\alpha=0.9$、学习率 $10^{-5}$；LoRA with DCL 用 $\alpha=0.5$、rank-64、适配器学习率 $10^{-4}$、动作编码器学习率 $10^{-5}$、$\lambda_{\mathrm{dyn}}=0.1$、$J=4$。基线是 Ctrl-World 和 WEAVER 的官方检查点。除非特别说明，报告 Naïve Mix 65k 步和 LoRA with DCL 70k 步的结果；所有下游实验用 Naïve Mix 65k 步检查点。

*主结果汇总（数字来自材料）*

| 指标 | Ctrl-World | Naïve Mix | LoRA w/ DCL |
| --- | --- | --- | --- |
| WorldArena EWMScore（3 个评估集平均） | 60.76 | 63.41 | 63.13 |
| 轨迹准确率（Trajectory Accuracy） | 48.3 | 54.6 | 53.0 |
| JEPA 相似度 | 83.4 | 86.5 | 89.0 |
| 人类偏好 ELO（Our Eval Set） | 872.5 | 1073.1 | 1054.4 |
| 人类偏好 ELO（Eval Set 1 [6]） | 989.9 | 1004.3 | 1005.7 |
| 人类偏好 ELO（Eval Set 2 [7]） | 985.6 | 1017.2 | 997.4 |
| 策略评估 Spearman ρ（vs 真实） | 0.20 | 0.47（MixWorld） | — |
| 策略评估 Pearson r（vs 真实） | 0.24 | 0.50（MixWorld） | — |
| Best-of-N 测试时搜索成功率（4 任务平均） | 35.8%（Ctrl-World 搜索） | 52.5%（MixWorld 搜索） | — |
| 基础策略成功率 | 33.3% | — | — |

数字解读：视频预测方面，LoRA with DCL 在三个评估集和两个视角上五项指标全部优于 Ctrl-World，在 Ctrl-World 和 WEAVER 评估集上整体最强；在作者自采评估集上，Naïve Mix 在外部视角和腕部视角的 PSNR、SSIM、LPIPS 最好，外部视角 FVD 相对 Ctrl-World 降低 43.7%（600.9→338.2），但腕部视角 FVD 略高于 Ctrl-World（220.8→223.9）。WorldArena 上两个变体都把 EWMScore 从 60.76 提到 63.41/63.13，轨迹准确率相对提升 13.0% 和 9.6%，主体和背景一致性提升超过 8%。人类偏好上，两个变体在三个评估集都高于 Ctrl-World，作者自采评估集增益最大（872.5→1073.1/1054.4）。下游方面，MixWorld 与真实策略评估的 Spearman ρ 从 0.20 提到 0.47、Pearson r 从 0.24 提到 0.50、MMRV 从 0.43 降到 0.35；Best-of-N 搜索成功率 52.5%（63/120），比基础策略 33.3%（40/120）高 19.2 个百分点，比 Ctrl-World 搜索 35.8%（43/120）高 16.7 个百分点。

> **读数字前先看条件**
>
> 这些数字有几个条件需要先看：第一，两个变体都从 Ctrl-World 检查点初始化，比较的是“继续联合训练”与“原始检查点”，不是从零训练；第二，检查点按“在 30 个评估组合中相对预训练 Ctrl-World 的改进次数”选择，Naïve Mix 报 65k 步、LoRA 报 70k 步，不是同一训练步数；第三，下游实验只用 Naïve Mix 65k 步检查点，LoRA 没有下游结果；第四，策略评估只有 3 个策略×3 个任务共 9 个策略-任务对，Best-of-N 每任务 30 次试验、共 120 次；第五，腕部视角 FVD 在作者自采评估集上 Naïve Mix 略差于 Ctrl-World，增益并非所有设置一致。

> **证据：**[证据 S3] 支持 WorldArena EWMScore 从 60.76 提升到 63.41/63.13 的主结果。

> **证据：**[证据 S4] 支持策略评估 Spearman ρ 从 0.20 到 0.47、Pearson r 从 0.24 到 0.50 的结果。

> **证据：**[证据 S5] 支持 Best-of-N 搜索成功率 52.5% 对比基础策略 33.3% 和 Ctrl-World 搜索 35.8% 的结果。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **仿真数据 vs 额外真实数据训练（DROID-only 继续微调）** ｜ 状态：已报告
  - 设置：三种方法都从 Ctrl-World 微调 70k 步：仅 DROID 继续微调、Naïve Mix、LoRA with DCL
  - 结果：EWMScore：Ctrl-World 60.76 → DROID-only 61.63；Naïve Mix 63.56；LoRA with DCL 63.13
  - 判断：额外优化本身有提升，但联合训练提升更大，说明增益不能完全由额外训练解释
- **WorldArena 分维度分析** ｜ 状态：已报告
  - 设置：比较两种联合训练方法与 DROID-only 在 6 个维度、15 个指标上的改进
  - 结果：两种方法在全部 6 个维度上优于 DROID-only，内容一致性和物理遵循增益最大；Naïve Mix 和 LoRA with DCL 的轨迹准确率分别比 DROID-only 高 5.44 和 3.63 分，运动质量和 3D 准确率增益较小
  - 判断：仿真数据主要补充物理动力学监督，对运动质量和 3D 准确率帮助有限
- **Naïve Mix vs LoRA with DCL 两种联合训练策略对比** ｜ 状态：已报告
  - 设置：Naïve Mix（全参数微调，α=0.9，λ_dyn=0）vs LoRA with DCL（冻结 U-Net，rank-64，α=0.5，λ_dyn=0.1，J=4）
  - 结果：LoRA with DCL 在 Ctrl-World 和 WEAVER 评估集上五项指标全部优于 Ctrl-World；在作者自采评估集上 Naïve Mix 的 PSNR/SSIM/LPIPS 最好；WorldArena EWMScore 63.41 vs 63.13；人类偏好 1073.1 vs 1054.4（自采集）
  - 判断：两种策略各有优势，没有单一策略在所有设置上占优；下游实验只用了 Naïve Mix
- **潜空间动力学一致性损失（DCL）的单独消融** ｜ 状态：材料缺失
  - 设置：材料未提供只去掉 DCL 的 LoRA 变体对比
  - 结果：材料没有提供
  - 判断：无法判断 DCL 单独贡献
- **域非对称动作 dropout 的消融** ｜ 状态：未报告
  - 设置：材料描述了该机制但未报告去掉它的对比实验
  - 结果：材料没有提供
  - 判断：无法判断该机制单独贡献
- **仿真/真实混合比例 α 的扫描** ｜ 状态：未报告
  - 设置：论文只用了 α=0.9（Naïve Mix）和 α=0.5（LoRA），未做系统扫描
  - 结果：材料没有提供
  - 判断：最优混合比例如何随数据规模和多样性变化仍未知
- **语言指令条件的消融** ｜ 状态：未报告
  - 设置：模型支持可选语言指令嵌入，但材料未报告去掉语言条件的对比
  - 结果：材料没有提供
  - 判断：无法判断语言条件对结果的贡献

分析：消融的核心证据是“DROID-only 继续微调”基线。它把 EWMScore 从 60.76 提到 61.63，而两种联合训练方法分别到 63.56 和 63.13，说明仿真数据带来的增益不能完全归因于额外优化步数。分维度看，增益集中在内容一致性和物理遵循，轨迹准确率提升 5.44/3.63 分，而运动质量和 3D 准确率增益较小，这与“仿真补充交互动力学监督”的假设一致。但需要注意，DCL 和动作 dropout 都没有单独消融，因此无法把 LoRA with DCL 的收益拆成“LoRA 适配”和“DCL 损失”两部分；α 也只试了两个值，最优混合比例未知。

**论文自述局限**

- 仿真数据主要覆盖刚体抓取放置交互，是否适用于可变形物体和复杂接触动力学仍是开放问题。
- 只探索了有限范围的仿真到真实数据比例，最优混合如何随两个数据源的规模和多样性变化仍需研究。
- 未来工作需要研究如何在仿真中系统生成反事实交互，以拓宽状态-动作转移的覆盖。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在 Ctrl-World 预训练检查点基础上，用 DROID 真实数据和 MolmoBot-Data 仿真数据联合训练，可以提升真实世界视频预测质量，尤其在非常规交互和欠代表相机视角上。
- 联合训练在三个评估集上提高了 WorldArena EWMScore（60.76→63.41/63.13）和人类偏好 ELO，作者自采评估集增益最大。
- MixWorld 与真实策略评估的相关性高于 Ctrl-World（Spearman ρ 0.20→0.47，Pearson r 0.24→0.50）。
- 用 MixWorld 做 Best-of-N 测试时搜索，四任务平均成功率 52.5%，高于基础策略 33.3% 和 Ctrl-World 搜索 35.8%。
- DROID-only 继续微调只能把 EWMScore 提到 61.63，低于两种联合训练方法，说明增益不能完全由额外训练解释。

**结论成立的条件**

- 结论建立在从 Ctrl-World 检查点继续训练的基础上，不是从零训练的世界模型。
- 仿真数据是 MolmoBot-Data 的 Franka Pick-and-Place 子集，主要覆盖刚体抓取放置。
- 下游策略评估和测试时搜索只用了 Naïve Mix 65k 步检查点，LoRA 变体没有下游结果。
- 策略评估只有 3 个策略×3 个任务共 9 个策略-任务对；Best-of-N 每任务 30 次试验、共 120 次。
- 检查点按 30 个评估组合的改进次数选择，Naïve Mix 和 LoRA 报告的训练步数不同（65k vs 70k）。

**仍不确定或未覆盖的部分**

- DCL 损失和域非对称动作 dropout 没有单独消融，各自贡献未知。
- 仿真/真实混合比例 α 只试了 0.9 和 0.5，最优比例及其随数据规模的变化未知。
- 仿真数据以刚体抓取放置为主，对可变形物体和复杂接触动力学的效果未验证。
- 腕部视角 FVD 在作者自采评估集上 Naïve Mix 略差于 Ctrl-World，增益并非所有设置一致。
- 语言指令条件的贡献没有消融。
- 论文未报告不同随机种子或多次训练的方差。

> **带走一句话**
>
> 当真实机器人数据以成功演示为主时，把大规模仿真数据当作动作条件世界模型的互补监督，可以在不改架构的前提下提升非常规交互预测、策略评估一致性和测试时搜索成功率——但这一结论目前建立在刚体抓取放置仿真和 Ctrl-World 预训练检查点之上。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §1 Introduction 第 1 段 — “However, existing large-scale real-world robot datasets [17, 18] predominantly contain successful demonstrations, providing limited supervision for world models to learn off-nominal interaction dynamics.” 支持：真实数据集以成功演示为主，对非常规交互动力学监督有限。
- **[S2]** §1 Introduction 第 3 段 — “Our key insight is that visually distinct environments can nevertheless exhibit similar physical interaction dynamics, motivating the use of simulated and real-world data as complementary sources during training.” 支持：视觉不同但物理交互动力学可共享，仿真与真实数据互补。
- **[S3]** §5.2 WorldArena Evaluation 第 1 段 — “Table 2 shows that both co-training strategies improve the overall EWMScore from 60.76 for Ctrl-World to 63.41 for Naïve Mix and 63.13 for LoRA with DCL.” 支持：WorldArena EWMScore 从 60.76 提升到 63.41/63.13。
- **[S4]** §5.3 Results 第 1 段 — “MixWorld and real-world evaluations are correlated with Pearson’s $r=0.50$ , Spearman’s $\rho=0.47$ , and $\text{MMRV}=0.35$ .” 支持：MixWorld 与真实策略评估的 Pearson r=0.50、Spearman ρ=0.47、MMRV=0.35。
- **[S5]** §5.4 Results 第 1 段 — “test-time search with MixWorld achieves an overall success rate of 52.5% (63/120), compared with 33.3% (40/120) for the base policy and 35.8% (43/120) for search with Ctrl-World.” 支持：Best-of-N 搜索成功率 52.5% 对比基础策略 33.3% 和 Ctrl-World 搜索 35.8%。
- **[S6]** §5.5 Disentangling Simulation Data from Additional Training 第 2 段 — “continued fine-tuning on DROID improves EWMScore from 60.76 to 61.63. Both co-training methods yield larger improvements, with Naïve Mix and LoRA with DCL achieving 63.56 and 63.13, respectively.” 支持：DROID-only 继续微调只到 61.63，低于联合训练的 63.56/63.13。
- **[S7]** §6 Discussion 第 2 段 — “First, the simulation data primarily cover rigid-object pick-and-place interactions.” 支持：论文自述局限：仿真数据主要覆盖刚体抓取放置。

**论文自述局限**

- 仿真数据主要覆盖刚体抓取放置交互，是否适用于可变形物体和复杂接触动力学仍是开放问题。
- 只探索了有限范围的仿真到真实数据比例，最优混合如何随两个数据源的规模和多样性变化仍需研究。
- 未来工作需要研究如何在仿真中系统生成反事实交互，以拓宽状态-动作转移的覆盖。

**建议后续验证**

- 在可变形物体和复杂接触动力学任务上验证仿真数据联合训练是否仍然有效。
- 系统扫描仿真/真实混合比例 α，并考察其随两个数据源规模和多样性的变化。
- 单独消融潜空间动力学一致性损失（DCL）和域非对称动作 dropout，拆分各自贡献。
- 在更多策略和任务上重复策略评估实验，并报告多次训练的方差。
- 用 LoRA with DCL 检查点跑下游策略评估和 Best-of-N 搜索，确认其下游表现。
- 在腕部视角等增益不一致的设置上进一步分析原因。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47093/fig-01.png)

*图 1：Figure 1 : Sim-and-real co-training improves action-conditioned world models for robotic manipulation. MixWorld is jointly trained on 95k real-world and 550k simulated robot trajectories. Compared with Ctrl-World, our model more faithfully predicts object interactions and missed grasps across diverse camera viewpoints. These improvements translate into more accurate policy evaluation and higher manipulation success rates in Best-of-N search. ｜ 出处：https://arxiv.org/html/2612.47093v1/sections/01_introduction/teaser.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47093/fig-02.png)

*图 2：Figure 2 : Architecture of action-conditioned world model. ｜ 出处：https://arxiv.org/html/2612.47093v1/sections/04_method/method.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47093/fig-03.png)

*图 3：Figure 3 : Policy evaluation. World-model versus real-robot success rates across three policies and three tasks. Insets report Pearson’s $r$ ( $\uparrow$ ), Spearman’s $\rho$ ( $\uparrow$ ), and mean maximum rank violation (MMRV $\downarrow$ ) [ 60 ] . ｜ 出处：https://arxiv.org/html/2612.47093v1/sections/05_experiments/policy_evaluation_high_res.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47093/fig-04.png)

*图 4：Figure 4 : Test-time search with Best-of-N selection. Real-world manipulation success rates of the base policy $\pi_{0.5}\text{-DROID}$ and Best-of-N search ( $N=4$ ) with Ctrl-World and MixWorld across four tasks. Each method is evaluated over 30 trials per task. Error bars denote 95% credible intervals. ｜ 出处：https://arxiv.org/html/2612.47093v1/sections/05_experiments/best_of_n_results_high_res.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47093/fig-05.png)

*图 5：Figure 5 : Test-time search examples. We show examples during approach (left) and grasp (right), for placing a green block on a plate. Each example includes real observations before and after executing the selected action chunk, alongside four candidate world-model rollouts. Green borders denote selected candidates and red borders denote non-selected candidates. ｜ 出处：https://arxiv.org/html/2612.47093v1/sections/05_experiments/best_of_n_pair_high_res.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
