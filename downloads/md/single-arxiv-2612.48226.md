# Physical-Prior-Guided Camera-Sonar Fusion for Underwater Metric Depth Estimation

> 单篇精读 · SINGLE

**核心主张：**用声呐回波强度推表面斜率先验，再用视觉引导修正仰角，实现水下相机-声呐融合的度量深度估计。

- 作者：Hang Xu、Chen Long、Bing Wang、Zhen Dong
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48226v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

水下三维感知是自主导航、海洋环境调查和水下设施巡检的基础能力，这些应用都依赖对水下场景几何与空间排布的准确认知。相机能提供丰富的纹理与结构细节，前视声呐能提供准确的量程测量，两者互补，因此相机-声呐融合是水下三维感知中的关键研究问题，稠密度量深度估计是其中的代表性任务。

但前视声呐存在固有的仰角模糊：它通过扇形声束获取目标的距离和方位，由于垂直波束宽度有限，同一距离和方位但不同仰角的回波无法区分。因此即使声呐测距准确，也无法唯一确定反射面的空间位置。现有数据驱动方法从训练场景分布中隐式学习跨模态特征关联，在基准数据集上表现不错，但学到的关联对未见场景和不同传感器配置的泛化能力有限。

这篇论文值得读的地方在于：它没有继续堆叠数据驱动的跨模态匹配，而是回到声呐成像模型，利用“回波强度携带局部表面结构信息”这一物理观察来构造先验，再用视觉结构做自适应修正。这为“如何把声学测距与视觉结构在物理层面而非统计层面结合”提供了一个可检验的替代路线，并且论文在未见场景、重装传感器配置和真实水下零样本测试上都给出了结果。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于水下三维感知中的相机-声呐融合稠密度量深度估计方向，具体是单帧同步相机-声呐对的度量深度恢复。它不追求多视角离线重建，而是在单对同步观测下输出相机视场内的稠密度量深度图。

*任务设定：输入、输出与成功标准*

| 项目 | 内容 |
| --- | --- |
| 输入 | 声呐强度图像 $I(r,\theta)$（$r$ 为距离，$\theta$ 为方位角）与同步相机图像 $C(\mathbf{x})$，已知相机内参与声呐-相机外参 |
| 输出 | 相机-声呐公共视场内的稠密度量深度 $D(\mathbf{x})$ |
| 成功标准 | 深度精度（RMSE、MAE、AbsRel、$\delta_1$）与三维几何质量（Chamfer $L_1$、F1@5cm），并在未见场景、不同传感器配置和真实数据上保持泛化 |

论文把“仰角”视为声呐观测中唯一未解析的几何维度，因此把融合问题形式化为：在保持声呐实测距离和方位不变的前提下，恢复每个回波的仰角，再把修正后的回波投影到相机视图作为稀疏度量约束，最终传播成稠密深度。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在“如何消解仰角模糊”这一步。前视声呐只给距离和方位，不给仰角；要把它和视觉结构对齐，必须为每个回波确定一个仰角。已有方法要么从训练数据中学习跨模态特征关联来隐式消解模糊，要么在固定仰角假设下做平面扫描构造代价体。这些方法在基准数据集上有效，但学到的关联依赖训练场景分布，换到几何结构或观测条件不同的未见场景时，深度误差会明显增大。

**前作/既有路线及其局限**

- RSFNet：把回波投影到少量固定仰角，再将得到的深度图与视觉特征融合；依赖固定几何假设与学习到的关联。
- SonarSweep：通过平面扫描构造跨模态代价体，学习两种模态间的几何对应；依赖学习到的跨模态关联来消解固定几何假设间的模糊，迁移到新场景或传感器配置时受限。
- ElevateNet 等声呐单模态方法：从声呐图像学习估计缺失的仰角，但缺少视觉互补约束。
- AONeuS 等神经隐式方法：联合优化声学与光学观测，但需要多视角做离线重建，不面向单对同步相机-声呐的度量深度。
- TRUDepth、SPADE 等稀疏深度引导方法：引入稀疏几何观测，但 SPADE 的稀疏深度直接从真值深度图采样、图像位置已知，未解决真实声学测量与视觉观测的空间对应问题。

> **缺口一句话**
>
> 前视声呐的仰角模糊使声学测距无法直接与视觉结构对齐，而现有数据驱动融合依赖训练场景分布学到的跨模态关联，在未见场景和不同传感器配置下泛化受限；缺的是一个不依赖训练场景分布、能把声学测距与视觉结构在物理层面接起来的融合机制。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“仰角初始化”这个环节，而不是改视觉骨干或改融合网络结构。理由是：仰角是声呐观测中唯一缺失的几何维度，一旦每个回波的仰角确定，声学测距就能变成相机视图中的三维点，后续的尺度恢复和稠密深度传播都是成熟问题。反过来，如果仰角初始化完全交给网络从数据里学，网络就必须记住训练场景的跨模态统计，这正是泛化受限的根源。

借力点是声呐成像模型本身：回波强度取决于入射角，而入射角又由局部表面朝向决定。论文据此推导出“回波越强，表面越正对声呐，仰角随距离的变化率越大”的单调关系，沿距离积分得到一条单调的仰角剖面，作为初始几何。这条先验只依赖声学观测和成像物理，不依赖训练场景分布，因此可以作为跨场景的物理锚点。

> **改动逻辑**
>
> 先用物理先验把仰角“初始化”到一个合理的单调剖面，让声学测距在三维空间中有一个物理上站得住的起点；再让视觉引导网络只做“修正”——调整仰角、剔除与可见表面不兼容的回波，同时保持实测距离和方位不变。这样网络学的是局部修正量，而不是从零学跨模态对应，对训练分布的依赖被大幅削弱。

> **代价与适用边界**
>
> 代价是引入了单调表面剖面的假设：论文在 UW-City 上观察到强度与入射角余弦的相关性很弱（中位 Spearman $\rho$ 仅 0.002，仅 51.0% 的帧为正相关），作者归因于垂直人造结构和遮挡频繁违反平滑单调表面假设。因此该先验在复杂人造结构场景下可能失效，需要视觉修正来兜底。此外方法依赖已知相机内参与声呐-相机外参，真实数据中外参不确定性会影响结果。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

SPA 的流程可以概括为三步：先用声呐回波强度构造 Slope 先验，恢复粗场景几何并给单目深度定标；再用视觉引导网络调整回波仰角并剔除不可靠回波；最后把修正后的回波投影为稀疏度量锚点，在视觉结构引导下传播成稠密度量深度。整个过程中声呐实测的距离和方位保持不变，只调整仰角。

*输入与输出*

| 项目 | 内容 |
| --- | --- |
| 输入 | 声呐强度图 $I(r,\theta)$、同步相机图像 $C(\mathbf{x})$、相机内参 $(f_x,f_y,c_x,c_y)$、声呐-相机外参 $(R_{s\rightarrow c},t_{s\rightarrow c})$ |
| 中间量 | Slope 先验仰角剖面、初始回波三维位置、尺度对齐的单目深度 $D_0$、修正后的仰角 $\varphi_{a,k}$、回波离群概率 $\pi_{a,j}$ |
| 输出 | 相机视场内的稠密度量深度 $D(\mathbf{x})$ |

**操作步骤**

1. **步骤 1：Slope 先验初始化**：对每个方位角列，把回波强度归一化后映射为相对仰角密度 $\widetilde{m}(r)=\chi(r)/(r\sqrt{1-\chi(r)^2})$，其中 $\chi(r)=\bar{I}(r)^{0.75}$；沿距离积分并归一化得到累积仰角分布 $F(r)$，再按 $N=33$ 个等间隔仰角采样，用 $F_a^{-1}(q_k)$ 选出对应的实测距离，得到初始回波三维位置。
2. **步骤 2：全局尺度恢复**：把初始回波投影到相机视图，计算每个回波处度量深度与冻结单目模型相对深度 $D_{\mathrm{rel}}$ 的对数比 $l_{a,k}$，取这些对数比的中位数作为全局对数尺度 $l^*$，得到尺度因子 $s^*=\exp(l^*)$ 和尺度对齐的稠密先验 $D_0=s^*D_{\mathrm{rel}}$。
3. **步骤 3：视觉引导仰角调整与离群剔除**：在 $N_\theta\times N$ 的方位-仰角网格上组织声学特征与视觉特征，用列内仰角自注意力建模同一方位下不同仰角间的几何关系；角度头预测仰角偏移 $\Delta\varphi_{a,k}=\Theta_v\tanh(h_{a,k})$ 并裁剪到垂直视场内，离群头预测回波离群概率 $\pi_{a,j}$，按概率过滤不可靠回波。
4. **步骤 4：稠密度量深度恢复**：把保留的回波投影到相机视图形成稀疏度量锚点，计算每个锚点与 $D_0$ 的对数深度残差 $e_i$，按空间邻近、颜色相似和先验深度一致性构造传播权重，把残差传播到全图，最终 $D(\mathbf{x})=D_0(\mathbf{x})\exp(\hat{e}(\mathbf{x}))$。

**公式**

```text
$\widetilde{m}(r)=\frac{\chi(r)}{r\sqrt{1-\chi(r)^{2}}},\quad \chi(r)=\bar{I}(r)^{0.75}$
```

**白话：**白话解释：$\bar{I}(r)$ 是归一化回波强度，$\chi(r)$ 是它的单调映射，作为入射角余弦的代理；$\widetilde{m}(r)$ 是单位距离上的仰角密度。回波越强，$\chi$ 越大，分母越小，仰角密度越大，意味着表面越正对声呐、仰角随距离变化越快。

**公式**

```text
$\Delta\varphi_{a,k}=\Theta_v\tanh(h_{a,k}),\quad \varphi_{a,k}=\operatorname{clip}(\varphi^{0}_{a,k}+\Delta\varphi_{a,k},-\Theta_v/2,\Theta_v/2)$
```

**白话：**白话解释：$h_{a,k}$ 是网络输出的角度头原始值，$\tanh$ 把它压到 $(-1,1)$ 再乘以垂直视场 $\Theta_v$，得到仰角偏移；加上先验初始仰角 $\varphi^{0}_{a,k}$ 后裁剪到垂直视场边界内。距离和方位不变，只动仰角。

**公式**

```text
$D(\mathbf{x})=D_0(\mathbf{x})\exp(\hat{e}(\mathbf{x}))$
```

**白话：**白话解释：$D_0$ 是尺度对齐的单目深度，$\hat{e}(\mathbf{x})$ 是从声学锚点传播来的对数深度修正量。用指数形式意味着修正是乘性的：同一个 $e$ 在任何距离上都表示相同的比例偏移。

> **贯穿例子：一帧声呐-相机对如何走完 SPA**
>
> 假设输入是一帧声呐强度图和同步相机图，声呐垂直视场 $\Theta_v$ 已知，取 $N=33$ 个仰角槽。对某个方位角列，回波强度沿距离先升后降：近处回波强，说明表面正对声呐，$\widetilde{m}(r)$ 大，累积仰角 $F(r)$ 在近处快速上升，于是近处距离被分配到较大的仰角（按论文约定，近处回波在声呐视图中位置更低）；远处回波弱，$\widetilde{m}(r)$ 小，$F(r)$ 增长慢，远处距离分配到较小仰角。这样每个采样仰角 $q_k$ 通过 $F_a^{-1}(q_k)$ 选出一个实测距离，形成一条单调的初始仰角剖面。接着把这条剖面上的回波投影到相机视图，与冻结的 DAv3 相对深度比较，取对数比中位数得到全局尺度，把单目深度拉到声学量纲。然后视觉引导网络在方位-仰角网格上看到：某个回波的初始仰角与图像中物体边界不吻合，角度头输出一个非零偏移把它挪到正确仰角；另一个回波的距离落在可见表面范围之外，离群头给出高概率将其剔除。最后保留的回波成为相机视图中的稀疏深度锚点，把局部对数残差按颜色和空间邻近传播到全图，得到稠密度量深度。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在 SonarSweep 数据集（记为 O）和作者用同一 OceanSim 模拟器、相同传感器规格与数据处理流程构造的额外场景集（记为 E）上进行，合并为 O+E。E 测试集包含未见场景 UW-Harbor 以及 UW-City 和 Coral Reef 的重装传感器配置（Remounted）。对比方法包括水下专用方法 UDepth、TRUDepth、RSFNet、SonarSweep，以及基于冻结 Depth Anything 3 (DAv3) Metric-Large 的变体 DAv3 原生、DAv3+NP、DAv3+SP。深度误差沿相机光轴计算，有效像素按真值径向距离 0.5–4.5 m 选取。

*原始测试集 O→O 上的定量对比（Table 2）*

| Method | RMSE ↓ | MAE ↓ | AbsRel ↓ | δ1 ↑ |
| --- | --- | --- | --- | --- |
| UDepth (RGB) | 0.7779 | 0.4526 | 0.2514 | 0.6168 |
| TRUDepth (RGB+NP) | 0.8663 | 0.4735 | 0.2605 | 0.6273 |
| RSFNet | 3.5559 | 1.9096 | 0.9709 | 0.6408 |
| SonarSweep | 0.2647 | 0.1300 | 0.0605 | 0.9219 |
| DAv3 (native) | 0.8838 | 0.6998 | 0.3406 | 0.3872 |
| DAv3 + NP | 0.5282 | 0.3956 | 0.1778 | 0.5722 |
| DAv3 + SP | 0.1884 | 0.1278 | 0.0611 | 0.9827 |
| SPA (ours) | 0.1566 | 0.0932 | 0.0462 | 0.9859 |

在 O→O 上，SPA 四项指标均为最优，RMSE 相对 SonarSweep 降低 40.9%。两个尺度对齐变体的对比很能说明问题：DAv3+SP 的 RMSE 为 0.1884，远好于 DAv3+NP 的 0.5282，说明 Slope 先验比最近峰值关联提供了更可靠的声学参考来恢复全局尺度。在同一个冻结骨干上，SPA 进一步把 RMSE 从 0.1884 降到 0.1566，对应修正后的声学锚点对局部残差的纠正。三维几何方面，Table 8 显示 SPA 在 O→O 上 CD-L1 为 0.0697、F1@5cm 为 0.7943，均优于 SonarSweep 的 0.0961 和 0.7529。

*泛化与训练数据扩展（Table 3 与 Table 4 摘录）*

| 设定 | Method | RMSE (m) |
| --- | --- | --- |
| O→O | SonarSweep | 0.2647 |
| O→O | SPA | 0.1566 |
| O→UW-Harbor | SonarSweep | 0.9341 |
| O→UW-Harbor | SPA | 0.4018 |
| O→Remounted | SonarSweep | 0.2803 |
| O→Remounted | SPA | 0.0873 |
| O+E→O+E | SonarSweep | 0.3257 |
| O+E→O+E | SPA | 0.2390 |

泛化结果需要分开看：在未见场景 UW-Harbor 上，SonarSweep 和 SPA 的误差都因分布偏移而上升，但 SPA 的 0.4018 仍明显低于 SonarSweep 的 0.9341；在重装传感器配置的 Remounted 子集上，SPA 的 0.0873 也优于 SonarSweep 的 0.2803。作者把这一优势归因于基于回波强度-表面斜率物理关系的几何初始化减少了对学习场景统计的依赖。在 O+E 上联合训练后，SPA 的 RMSE 为 0.2390，仍优于 SonarSweep 的 0.3257，作者认为这说明物理先验比单纯增加训练多样性更有效。真实数据零样本测试（UMDD，154 帧）中，SPA 的 MedAE 为 0.755 m，相对原始 SonarSweep 降低 85.4%，62.3% 的估计落在参考值 1 m 以内。

> **读数字前先看条件**
>
> 这些数字有明确的适用条件：O 和 E 都是 OceanSim 模拟数据，真实数据只有 UMDD 的 154 帧水箱观测，且真实场景的相机内参、声呐量程（13 m）和相机-声呐外参都与模拟不同。Table 3 中 DAv3+SP 在 UW-Harbor 上为 0.3823，略低于 SPA 的 0.4018，说明在该未见场景上 SPA 并非全面占优。此外 Table 2 的对比中 RSFNet 的 RMSE 高达 3.5559，作者在定性分析中推测这可能反映其对训练场景外观的过度依赖，这是推测而非直接测量。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持 SPA 在 O→O 上 RMSE 相对 SonarSweep 降低 40.9% 且四项指标最优；S2 支持 Slope 先验比最近峰值关联提供更可靠的尺度参考；S3 支持真实数据零样本测试中 MedAE 降低 85.4%。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **Slope 先验 vs 其他先验（NP / UP / ZE）** ｜ 状态：已报告
  - 设置：在 O+E 测试集上比较 NP（最近峰值）、UP（均匀仰角密度）、ZE（零仰角初始化）与 SP（Slope 先验），分别在 prior filling、scale only 和 full pipeline 三种设定下测 RMSE
  - 结果：prior filling：SP 0.3131，UP 0.4785，NP 0.5303；scale only：SP 0.2577，UP 0.2862，NP 0.5303；full pipeline：SP 0.2390，UP 0.2664，ZE 0.2614
  - 判断：SP 在三种设定下均优于 NP 和 UP，在完整流程中也优于 ZE，说明单调物理初始化比依赖网络单独恢复仰角更有效
- **剖面形状监督（SS）** ｜ 状态：已报告
  - 设置：固定 SP 初始化，在 O+E→O+E 上比较 w/o SS 与完整 SPA
  - 结果：w/o SS：RMSE 0.2636、MAE 0.1625、AbsRel 0.0674、δ1 0.9625；SPA：0.2390、0.1269、0.0526、0.9649
  - 判断：SS 通过约束回波仰角的相对排列来细化初始表面形状，对深度估计有明确贡献
- **离群回波监督与剔除（OR）** ｜ 状态：已报告
  - 设置：固定 SP 初始化，在 O+E→O+E 上比较 w/o OR 与完整 SPA
  - 结果：w/o OR：RMSE 0.2710、MAE 0.1532、AbsRel 0.0646、δ1 0.9561；SPA：0.2390、0.1269、0.0526、0.9649
  - 判断：OR 通过剔除与可见表面不兼容的回波，避免其引入错误深度约束
- **SS 与 OR 联合使用** ｜ 状态：已报告
  - 设置：固定 SP 初始化，比较 w/o SS and OR、w/o OR、w/o SS 与完整 SPA
  - 结果：w/o SS and OR：RMSE 0.3111；w/o OR：0.2710；w/o SS：0.2636；SPA：0.2390
  - 判断：两者互补，联合使用在四项指标上均最优
- **仅用最终深度监督的仰角调整网络** ｜ 状态：已报告
  - 设置：固定 SP 初始化，加入调整网络但只用最终深度监督，与 SP + filling 对比
  - 结果：SP + filling：RMSE 0.3131；w/o SS and OR：0.3111
  - 判断：仅靠图像域最终深度监督对学习仰角调整帮助很小，需要几何监督显式约束
- **回波强度与入射角余弦的相关性分析** ｜ 状态：已报告
  - 设置：把真值表面点投影到声呐坐标系，排除深度不连续和视场外点，逐帧计算去噪回波强度与入射角余弦的 Spearman 相关
  - 结果：O+E 整体中位 ρ=0.332，95.7% 的帧为正相关；Original 0.401/97.8%，UW-Harbor 0.273/96.6%，Remounted 0.238/75.5%，UW-City 0.002/51.0%，Coral Reef 0.305/100.0%
  - 判断：强度作为仰角初始化的方向线索在多数场景成立，但在 UW-City 的垂直人造结构和遮挡场景下明显减弱
- **不同传感器配置下的消融** ｜ 状态：未报告
  - 设置：论文在 Remounted 子集上报告了主结果（Table 3），但未报告针对该配置的组件级消融
  - 结果：材料未提供组件级消融数据
  - 判断：无法判断各组件在重装传感器配置下的单独贡献
- **真实数据上的组件消融** ｜ 状态：未报告
  - 设置：UMDD 零样本测试只比较了 SPA、SonarSweep 和 DAv3+SP 的最终结果
  - 结果：材料未提供真实数据上的组件级消融
  - 判断：无法判断各组件在真实水下观测中的单独贡献

消融的整体图景是：Slope 先验提供物理上合理的起点，剖面形状监督和离群剔除分别从“修正形状”和“清理错误约束”两个方向补足视觉引导调整。值得注意的是，仅加调整网络而只用最终深度监督时，RMSE 从 0.3131 只降到 0.3111，几乎没动，说明图像域监督不足以教会网络如何调整仰角；而加入 SS 或 OR 后分别降到 0.2636 和 0.2710，两者合用降到 0.2390。相关性分析则给出了先验的适用边界：在 UW-City 上中位 ρ 仅 0.002、仅 51.0% 的帧为正相关，作者归因于垂直人造结构和遮挡违反平滑单调表面假设。

**论文自述局限**

- Slope 先验依赖单调表面剖面假设，在 UW-City 这类垂直人造结构和遮挡频繁的场景下，强度与入射角余弦的相关性很弱（中位 ρ=0.002，51.0% 的帧为正相关），假设被违反。
- 真实数据上剩余的边界模糊和局部距离误差，作者归因于稀疏声学回波和相机-声呐外参的不确定性。
- 方法依赖已知相机内参与声呐-相机外参，真实部署中这些参数的不确定性会影响结果。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 从声呐成像模型推导的 Slope 先验能把回波强度转化为仰角剖面，为相机-声呐融合提供不依赖训练场景分布的物理初始化。
- 在 O→O 上，SPA 的 RMSE 为 0.1566，相对 SonarSweep 降低 40.9%，四项深度指标和三维几何指标均为最优。
- 在 O→UW-Harbor 和 O→Remounted 上，SPA 的 RMSE 分别为 0.4018 和 0.0873，均优于 SonarSweep 的 0.9341 和 0.2803。
- 在 UMDD 真实数据零样本测试中，SPA 的 MedAE 为 0.755 m，相对原始 SonarSweep 降低 85.4%，62.3% 的估计在 1 m 以内。
- 消融显示 Slope 先验、剖面形状监督和离群剔除各自有贡献，且 SS 与 OR 互补。

**结论成立的条件**

- 场景表面在方位角列内近似单调平滑，回波强度与入射角余弦正相关（O+E 整体 95.7% 的帧满足）。
- 相机内参与声呐-相机外参已知且足够准确。
- 声呐回波经过预处理去除了背景噪声，且有效像素按真值径向距离 0.5–4.5 m 选取。
- 模拟数据由 OceanSim 生成，真实数据评估限于 UMDD 水箱观测的 154 帧。

**仍不确定或未覆盖的部分**

- 在 UW-City 这类垂直人造结构场景下先验假设被违反，SPA 在该子集上的单独表现材料未报告。
- 真实数据上未做组件级消融，无法判断 Slope 先验、SS、OR 在真实观测中的各自贡献。
- 重装传感器配置下未做组件级消融。
- 相机-声呐外参不确定性对结果的影响只有定性归因，没有定量分析。
- 论文未报告推理速度或计算开销。

> **带走一句话**
>
> SPA 的启示是：与其让网络从数据里学跨模态对应，不如先用成像物理把缺失的几何维度初始化到一个合理起点，再让视觉只做局部修正——前提是场景表面近似单调平滑，且传感器标定可靠。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 表 2 下方第 1 段 — “SPA achieves the best results across all four metrics, reducing RMSE by 40.9% relative to SonarSweep.” 支持：SPA 在 O→O 上四项指标最优，RMSE 相对 SonarSweep 降低 40.9%
- **[S2]** §4.2 表 2 下方第 1 段 — “Between the two scale-aligned variants, DAv3 + SP outperforms DAv3 + NP by a wide margin, showing that the Slope prior provides a much more reliable acoustic reference for global scale recovery.” 支持：Slope 先验比最近峰值关联提供更可靠的全局尺度参考
- **[S3]** §4.6 第 1 段 — “Compared with the original SonarSweep model, SPA reduces the median absolute error (MedAE) by 85.4% to 0.755 m.” 支持：真实数据零样本测试中 SPA 的 MedAE 为 0.755 m，相对原始 SonarSweep 降低 85.4%
- **[S4]** §4.3 表 5 下方第 1 段 — “This ordering holds across Original, UW-Harbor, and the remounted Coral Reef sequence, but weakens on UW-City, where vertical man-made structures and occlusions frequently violate the smooth monotonic-surface assumption.” 支持：Slope 先验的单调表面假设在 UW-City 场景下被违反
- **[S5]** §4.3 表 7 下方第 1 段 — “Adding the adjustment network with final depth supervision alone produces little improvement over the fixed prior, suggesting that supervision in the image domain provides insufficient guidance for learning elevation adjustment.” 支持：仅用最终深度监督对学习仰角调整帮助很小，需要几何监督
- **[S6]** §4.3 表 7 下方第 1 段 — “Their joint use achieves the best results across all four metrics, highlighting the complementary roles of surface shape refinement and outlier rejection in establishing accurate metric constraints.” 支持：剖面形状监督与离群剔除互补，联合使用最优
- **[S7]** §4.2 泛化评估段 — “SonarSweep and SPA exhibit increased depth errors on UW-Harbor due to the distribution shift. However, SPA maintains a substantial advantage” 支持：在未见场景 UW-Harbor 上两者误差都上升，但 SPA 仍保持明显优势
- **[S8]** §4.6 第 1 段 — “The scene appearance, camera intrinsics, sonar range (13 m), and approximate camera–sonar extrinsics all differ from those in simulation.” 支持：真实数据与模拟数据在场景外观、相机内参、声呐量程和外参上都不同
- **[S9]** §4.6 第 1 段 — “Sparse acoustic returns and uncertainty in the camera–sonar extrinsics may contribute to the remaining boundary blur and local range errors.” 支持：论文自述真实数据上剩余误差可能来自稀疏回波和外参不确定性
- **[S10]** §3.2.1 式 (4) 前一段 — “Under this approximation, a surface oriented more directly toward the sonar produces a stronger cosine response and covers a larger elevation interval per unit range.” 支持：Slope 先验的核心物理关系：表面越正对声呐，回波越强，单位距离覆盖的仰角区间越大
- **[S11]** §4.3 表 6 下方第 1 段 — “With the prior fixed, SP consistently outperforms both NP and UP in prior filling and scale alignment.” 支持：在固定先验的设定下，SP 在 prior filling 和尺度对齐上均优于 NP 和 UP
- **[S12]** §4.3 表 6 下方第 1 段 — “In the full pipeline, SP also surpasses ZE, confirming that monotonic physical initialization is more effective than relying on the network alone to recover echo elevations.” 支持：完整流程中 SP 优于零仰角初始化 ZE，说明物理初始化比网络单独恢复仰角更有效
- **[S13]** §4.2 表 3 下方第 1 段 — “This suggests that incorporating physically grounded geometric priors provides a more effective basis for generalization than relying solely on increased training diversity.” 支持：作者认为物理先验比单纯增加训练多样性更有利于泛化
- **[S14]** §4.5 第 1 段 — “SPA achieves the lowest Chamfer distance and highest F1@5cm under both protocols (Table 8).” 支持：SPA 在两种协议下均取得最低 Chamfer 距离和最高 F1@5cm

**论文自述局限**

- Slope 先验依赖单调表面剖面假设，在 UW-City 这类垂直人造结构和遮挡频繁的场景下，强度与入射角余弦的相关性很弱（中位 ρ=0.002，51.0% 的帧为正相关），假设被违反。
- 真实数据上剩余的边界模糊和局部距离误差，作者归因于稀疏声学回波和相机-声呐外参的不确定性。
- 方法依赖已知相机内参与声呐-相机外参，真实部署中这些参数的不确定性会影响结果。

**建议后续验证**

- 在 UW-City 这类违反单调表面假设的场景上单独评估 SPA，并做组件级消融，确认视觉修正能否兜底。
- 在真实水下数据上做组件级消融（去掉 SS、去掉 OR、替换先验），验证各组件在真实观测中的贡献。
- 定量分析相机-声呐外参误差对深度精度的影响，例如对外参施加扰动后重测 RMSE 和 MedAE。
- 在更多真实水下场景和不同声呐量程/安装配置下做零样本测试，检验泛化结论是否超出 UMDD 水箱观测。
- 报告推理速度与计算开销，评估方法在实时水下机器人应用中的可行性。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48226/fig-01.png)

*图 1：Figure 1: Camera–sonar imaging geometry. (a) Sonar provides range and azimuth but leaves elevation unresolved. (b) Surface orientation affects echo intensity under otherwise comparable conditions. (c) Image–sonar examples and depth RMSE on known and unknown distributions, demonstrating the superior robustness and accuracy of SPA on unseen data. ｜ 出处：https://arxiv.org/html/2612.48226v1/fig1_geometry_20261214.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48226/fig-02.png)

*图 2：Figure 2: Overall framework of SPA: slope-prior initialization, vision-guided adjustment, and dense metric depth recovery. ｜ 出处：https://arxiv.org/html/2612.48226v1/fig2_framework_20261215.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48226/fig-03.png)

*图 3：Figure 3: Construction of the Slope prior along one azimuth column of a representative frame: (a) the sonar fan with the selected column marked and its echo profile extracted, (b) echo intensity, and (c) the resulting Slope prior against the ground-truth elevation profile, with the normalized cumulative elevation density $F$ on the right axis. ｜ 出处：https://arxiv.org/html/2612.48226v1/fig3_slope.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48226/fig-04.png)

*图 4：Figure 4: Architecture of vision-guided adjustment. ADF processes features with EABs, and angle offset and outlier heads produce the two predictions. The expanded EAB performs elevation-wise self-attention within each azimuth column. $\mathbf{Z}$ denotes the full angular feature grid and $\mathbf{Z}_{a}$ its column at azimuth $a$ . ｜ 出处：https://arxiv.org/html/2612.48226v1/fig5_adjust.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48226/fig-05.png)

*图 5：Figure 5: Depth predictions and absolute errors on four frames from the bright pool sequence (O $\rightarrow$ O). The insets enlarge the boxed regions. The depth and error color scales saturate at 4.5 and 2 m, respectively. ｜ 出处：https://arxiv.org/html/2612.48226v1/fig_qual.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48226/fig-06.png)

*图 6：Figure 7: Acoustic anchor support and depth errors on three green-water test frames under O $\rightarrow$ O. Retained anchors are marked in orange, and the visual reference is the scale-aligned DAv3 depth $D_{0}$ . Error reduction is the absolute error of $D_{0}$ minus that of SPA, with positive values indicating improvement (blue) and negative values indicating degradation (red). ｜ 出处：https://arxiv.org/html/2612.48226v1/fig_confidence.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
