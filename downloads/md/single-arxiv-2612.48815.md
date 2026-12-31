# Dual-Sim: Interlocked Physical-Generative World Simulator for Robotic Manipulation

> 单篇精读 · SINGLE

**核心主张：**Dual-Sim把物理仿真器的运动学先验与生成式视频模型互锁，联合预测视频与本体状态。

- 作者：Chen Gao、Ke Jin、Yuhang Zheng、Xiangrun Meng、Tianye Zhou、Zekai Huang、Jiayi Luo、Jingxiang Guo、Weize Li、Yujie Zang、Wei Huang、Xiaobin Hu、Yue Liao、Shuicheng Yan
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.RO
- 方向：WAM
- 任务：WAM · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48815v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

机器人基础模型（VLA、WAM）的训练与评估仍绑定在物理世界上，慢、贵、难复现。物理仿真器（如 Isaac Sim）可扩展，但渲染与复杂物理（可变形物体、软接触）仍与真实世界有差距，形成 sim-to-real gap。动作条件视频世界模型（world simulator）作为替代方案，从大规模视频中习得视觉知识，无需手工建资产即可生成逼真场景。

但现有世界模拟器有三个短板：长时程下生成的运动逐渐偏离给定动作；每个新本体需要单独微调；策略训练与评估所需的本体状态缺失或不准确。论文指出这三者共享一个原因：机器人没有显式表示，其运动只存在于像素空间、纯从数据学习，缺乏物理接地。物理仿真器恰好显式建模机器人运动学与状态，因此 Dual-Sim 把两者互锁，试图同时拿到运动学保真与视觉逼真。

这篇论文值得读的地方在于：它不是再训练一个更大的视频模型，而是重新划分“谁负责什么”——物理仿真器负责机器人运动学与状态，生成模型负责场景、物体与接触修正，并用一个共享流把两种模态联合预测。这个思路对做世界模型、策略评估与合成数据的人都有直接参考价值。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于“动作条件视频世界模型 / 世界模拟器”这条线，任务标签为 WAM（World Action Models）· arXiv cs.RO。具体任务是：给定当前观测历史、本体状态历史和未来动作序列，联合预测未来视频与未来本体状态，使 VLA/WAM 策略能在模拟器里像在真机上一样训练和评估。

*任务设定：输入与输出*

| 项 | 内容 |
| --- | --- |
| 输入 | 观测历史 $O_{\leq 0}$、本体状态历史 $q_{\leq 0}$、未来动作序列 $A=[a_{1},\ldots,a_{T}]$ |
| 输出 | 未来视频 $V_{1:T}$ 与未来本体状态 $q_{1:T}$ 的联合预测 |
| 成功标准 | 长时程动作跟随、零样本跨本体泛化、本体状态精度；以及作为策略评估代理与训练数据源的有效性 |

论文把成功标准拆成三类实验：视频-状态生成质量（动作一致性、视觉质量、状态 MAE）、跨本体泛化（含训练中未见的 Franka-Panda）、以及闭环应用（策略评估的成功率相关性、用生成轨迹后训练策略后的真机成功率）。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有动作条件世界模型主要在“动作如何注入生成模型”上做文章：数值向量、语义条件、2D 视觉提示等。它们把动作当作条件信号，机器人运动仍由生成模型从数据中隐式学习，因此长时程会漂移；动作到运动的映射绑定在特定本体上，换机器人就要重新微调；输出只有视频，本体状态要么没有，要么从生成像素里反推，精度不足。

**前作路线与局限**

- 数值向量注入（IRASim、Ctrl-World）：把末端位姿或关节值编码成向量，经交叉注意力或自适应归一化注入；动作只是条件，运动仍靠数据学。
- 语义条件（DreamGen 用文本指令、ORV 用 4D 占据）：提供高层语义，但不直接给出逐帧运动学约束。
- 2D 视觉提示（EnerVerse-AC、GE-Sim 2.0 投影末端位姿；VAP 渲染骨架；BridgeV2W、Kinema4D 渲染机器人掩码与点图；MVA、GeniWorld 用视觉动作）：把动作画进图像，但仍把提示当条件信号，且不输出本体状态。
- 物理仿真器路线（MuJoCo、PyBullet、SAPIEN、Isaac Gym、ManiSkill3、Genesis）：运动学精确，但渲染外观与接触动力学仍偏离真实世界，sim-to-real gap 仍在。

> **缺口一句话**
>
> 现有世界模拟器把机器人运动留在像素空间里纯数据学习，缺一个显式的运动学与状态来源；而物理仿真器有运动学却缺视觉逼真——两者没有被真正互锁起来。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“生成过程的起点”而不是改“条件注入方式”。现有方法从高斯噪声出发生成未来视频，动作只是条件；Dual-Sim 则让物理仿真器先执行动作，产出 sim-video（机器人渲染视频）和 sim-state（精确本体状态），再把它们作为强运动学先验，直接输运到目标视频与状态。这样世界预测从“纯生成”变成“编辑”：生成模型只需补物理仿真器没给的东西——物体、背景、接触引起的修正。

> **改动逻辑**
>
> 三个短板共享一个原因：机器人没有显式表示。改条件注入只能让模型“更注意”动作，改起点则直接把运动学答案放进流里，让生成模型在答案附近做修正。这就是为什么改输运源，而不是改注意力或加更多动作 token。

> **借力点、代价与适用边界**
>
> 借力点：物理仿真器天然给出任意指定本体的运动学与状态，且机器人掩码无需额外标注；生成模型继承大规模视频的视觉先验。代价：需要为每个本体配置物理仿真器并执行动作；输运源若噪声太小会限制修正空间，论文用“少量噪声”留出修正余地。适用边界：需要已知运动学结构的机器人本体；论文实验覆盖 AGIBOT 本体、RoboTwin 的三种训练本体与未见 Franka-Panda、以及 YAM Ultra1 双臂平台。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

Dual-Sim 由两个互锁组件构成：物理仿真器（Isaac Sim）执行动作序列，输出 sim-video $\widetilde{V}$、sim-state $\widetilde{q}$ 和机器人二值掩码 $M$；生成模拟器把 $\widetilde{V},\widetilde{q},M$ 在上下文 $c$ 条件下映射到目标视频 $\widehat{V}$ 与本体状态 $\widehat{q}$。生成模拟器被形式化为一个条件输运，由视频-状态 Mixture-of-Transformers 参数化，两个专家共享一条流、逐层交换特征。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 物理仿真器 | 上下文 $c=(O_{\leq 0},q_{\leq 0},A)$ | sim-video $\widetilde{V}$、sim-state $\widetilde{q}$、机器人掩码 $M$ |
| 生成模拟器 | $\widetilde{V},\widetilde{q},M;c$ | 未来视频 $\widehat{V}$ 与本体状态 $\widehat{q}$ |

**从输入到输出的操作步骤**

1. **物理仿真执行动作**：Isaac Sim 从当前状态 $q_{0}$ 执行动作序列 $A$，渲染三个相机视角（头视角与两个腕视角）的机器人到空白背景，得到 sim-video $\widetilde{V}$ 与二值机器人掩码 $M$；同时由关节运动学直接算出 sim-state $\widetilde{q}$。
2. **运动学播种构造混合源**：用冻结的视频编码器 $\mathcal{E}$ 把 $\widetilde{V}$ 编码为 $\widetilde{z}$。在机器人掩码内对 $\widetilde{z}$ 加少量噪声，掩码外填纯噪声；对 $\widetilde{q}$ 加同样噪声水平的噪声，得到输运源 $x_{\mathrm{src}}=(z_{\mathrm{src}},q_{\mathrm{src}})$。
3. **共享流联合输运**：视频专家与状态专家在每一层通过残差交叉注意力交换特征，各自输出速度 $u_{\theta}^{V}$ 与 $u_{\theta}^{S}$，沿同一条流从 $\tau=0$ 积分到 $\tau=1$，得到 $\widehat{z}$ 与 $\widehat{q}$；视频潜变量经解码器 $\mathcal{D}$ 得到 $\widehat{V}$。
4. **训练目标**：对每条轨迹构造源-目标对，用条件流匹配回归速度：视频误差在掩码内与掩码外分别平均并等权，状态误差在 $T$ 步上平均。

**公式**

```text
$z_{\mathrm{src}}=M\odot(\alpha\widetilde{z}+(1-\alpha)\epsilon_{V})+(1-M)\odot\epsilon_{V},\quad q_{\mathrm{src}}=\alpha\widetilde{q}+(1-\alpha)\epsilon_{S}$
```

**白话：**白话解释：$M$ 是机器人掩码，$\odot$ 是逐元素乘。掩码内保留仿真视频潜变量 $\widetilde{z}$ 并混入少量噪声 $\epsilon_{V}$，掩码外直接是纯噪声；状态 $\widetilde{q}$ 也混入同水平噪声 $\epsilon_{S}$。$\alpha$ 接近 1，所以源离物理仿真器输出很近，但留出修正外观与接触运动的余地。

**公式**

```text
$\frac{\mathrm{d}z_{\tau}}{\mathrm{d}\tau}=u_{\theta}^{V}(x_{\tau},\tau;c,M),\quad \frac{\mathrm{d}q_{\tau}}{\mathrm{d}\tau}=u_{\theta}^{S}(x_{\tau},\tau;c,M),\quad x_{\tau=0}=x_{\mathrm{src}},\ \widehat{x}=x_{\tau=1}$
```

**白话：**白话解释：联合变量 $x_{\tau}=(z_{\tau},q_{\tau})$ 从混合源出发，沿学习到的速度场从 $\tau=0$ 走到 $\tau=1$。视频速度由视频专家给、状态速度由状态专家给，两者都读当前的视频与状态，所以两种模态在整个输运过程中互相塑造，而不是各算各的。

> **贯穿例子：抓瓶子的接触修正**
>
> 论文附录 A.5 给了一个瓶子抓取序列。物理仿真器按动作执行，在接触前（第 60、80 帧）仿真、预测与真值的夹爪状态很接近；一旦抓取，仿真夹爪完全闭合（开度 0），而真实夹爪因瓶子挡着保持部分张开。因为运动学播种在 $\widetilde{z}$ 与 $\widetilde{q}$ 里注入了受控噪声，且状态专家通过 $\mathrm{CA}_{S}$ 读取视觉场景特征，Dual-Sim 偏离仿真轨迹：第 100 帧预测开度 0.475（真值 0.469，仿真 0），第 120 帧预测 0.516（真值 0.465，仿真 0）。这说明运动学播种是可编辑的物理先验，不是刚性约束。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：视频-状态生成在 AGIBOT WORLD 2026 的 RichInteraction 子集上，挑选 100 个挑战性 episode 评估；每个模型看前 4 帧，按该 episode 记录的动作序列预测接下来 300 帧。基线为 Ctrl-World、EnerVerse-AC、DreamDojo、GE-Sim 2.0，以及在同一训练划分上微调的 GE-Sim 2.0∗。指标包括 EWMScore、视觉质量（Scene Consistency、PSNR、SSIM）与动作一致性（Trajectory HSD、Dynamics、nDTW）。

*表 1：AGIBOT WORLD 2026 RichInteraction 上的动作条件视频生成（数字来自材料）*

| Method | EWMScore ↑ | Scene Cons. ↑ | PSNR (dB) ↑ | SSIM ↑ | HSD ↑ | Dynamics ↑ | nDTW ↑ |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Ctrl-World | 49.54 | 88.94 | 15.82 | 56.67 | 11.99 | 3.52 | 14.47 |
| EnerVerse-AC | 49.30 | 84.08 | 15.49 | 57.30 | 15.81 | 6.91 | 19.55 |
| DreamDojo | 44.99 | 76.57 | 14.51 | 54.97 | 12.84 | 8.40 | 16.93 |
| GE-Sim 2.0 | 52.48 | 86.55 | 17.86 | 67.25 | 16.96 | 12.54 | 19.88 |
| GE-Sim 2.0∗ | 59.11 | 85.10 | 18.84 | 67.38 | 31.74 | 14.70 | 38.40 |
| Dual-Sim | 64.67 | 87.42 | 21.56 | 74.90 | 33.65 | 16.84 | 44.99 |

数字解读：Dual-Sim 的 EWMScore 为 64.67，比数据匹配的 GE-Sim 2.0∗ 高 5.56 分，比 DreamDojo 高 19.68 分。PSNR 与 SSIM 的提升说明场景外观更好；动作一致性指标（HSD、Dynamics、nDTW）说明更贴合给定动作。本体状态方面，Dual-Sim 相对 GE-Sim 2.0∗ 把 16 维状态的平均 MAE 降低 8.5%，且长时程误差累积更小。跨本体方面，在 RoboTwin 的 13 个任务上，Dual-Sim 在三个训练本体与未见的 Franka-Panda 上全部优于基线；未见本体上 Emb. SSIM 从 39.04 升到 60.23，Traj. Acc. 从 14.59 升到 32.52。闭环应用方面，策略评估的成功率 Pearson 相关为 0.9168（基线 0.8122），MAE 为 13.3 对 20.3 个百分点；用生成轨迹后训练 $\pi_{0}$，真机平均成功率从 Real only 的 37.7% 升到 79.5%（Real + GE-Sim 2.0∗ 为 54.9%）。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持主结果表 1 中 Dual-Sim 的 EWMScore 与动作一致性领先；S2 支持跨本体零样本泛化；S3 支持闭环策略评估与训练数据生成的有效性。

> **读数字前先看条件**
>
> 表 1 中 GE-Sim 2.0∗ 是在同一 RichInteraction 训练划分上微调过的数据匹配基线，不是原始 GE-Sim 2.0；DreamDojo 用的是官方发布后在 AGIBOT 本体上后训练的版本。跨本体实验里 Franka-Panda 完全未参与训练，且所有评估 episode 训练时未见。策略评估的 15 个任务-策略对来自 5 个任务 × 3 个策略，每个对目标 15 次试验，且模拟 rollout 从与物理试验匹配的初始观测和状态开始。后训练实验每个任务 20 条真实演示 + 30 条生成轨迹，所有策略从同一初始 checkpoint 联合训练。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **运动学播种 vs 输入条件 vs 特征条件** ｜ 状态：已报告
  - 设置：表 2：三种把 sim-video 纳入生成模型的方式——Input Conditioning 把 sim-video 与模型输入拼接；Feature Conditioning 把 sim-video 特征注入中间层；Dual-Sim 用运动学播种构造混合输运源。
  - 结果：PSNR 19.90 / 19.95 / 21.56；SSIM 70.50 / 68.94 / 74.90；Trajectory nDTW 40.13 / 38.40 / 44.99。
  - 判断：直接把输运源锚定到仿真运动学，比把仿真视频当辅助条件更能保留运动先验，同时保留输运中修正运动的灵活性。
- **视频-状态 MoT 的跨模态特征交换** ｜ 状态：材料缺失
  - 设置：材料未提供去掉 $\mathrm{CA}_{V}$/$\mathrm{CA}_{S}$ 特征交换的消融实验。
  - 结果：材料未报告该消融的数字结果。
  - 判断：无法从现有材料判断特征交换各自的贡献；论文只在方法节与附录 A.5 用定性分析说明其作用。
- **状态专家（本体状态预测分支）** ｜ 状态：材料缺失
  - 设置：材料未提供去掉状态专家、只预测视频的消融。
  - 结果：材料未报告该消融的数字结果。
  - 判断：状态分支的独立贡献未被消融量化；论文只报告了与 GE-Sim 2.0∗ 后训练状态专家后的 MAE 对比。
- **运动学播种中噪声水平 $\alpha$ 的敏感性** ｜ 状态：未报告
  - 设置：材料未提供不同 $\alpha$ 取值的扫描实验。
  - 结果：材料未报告该分析。
  - 判断：论文只说明 $\alpha$ 接近 1，未量化噪声水平对修正能力与运动保持之间权衡的影响。

分析：表 2 的消融直接支持论文的核心设计选择——把仿真运动学放进输运源，而不是当条件信号。Input Conditioning 与 Feature Conditioning 都把仿真运动当作“辅助条件”让生成模型去解释，nDTW 分别为 40.13 与 38.40；Dual-Sim 的 44.99 说明直接锚定输运源更有效。附录 A.5 的抓瓶例子进一步说明这种锚定不是刚性约束：接触后模型能偏离仿真轨迹去匹配真实夹爪开度。需要说明的是，材料没有给出特征交换、状态分支、噪声水平 $\alpha$ 的消融，因此这些组件的独立贡献仍未被量化。

**论文自述局限**

- 材料未明确列出论文自述局限；结论节只总结贡献与实验结论，未单列 limitations 段落。
- 从方法描述可推断的边界（非论文自述）：需要为指定本体配置物理仿真器并执行动作，仿真器本身仍是 Isaac Sim。
- 从实验设置可推断的边界（非论文自述）：跨本体零样本评估只覆盖 RoboTwin 的 13 个任务与一个未见本体 Franka-Panda。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 把物理仿真器与生成模拟器互锁，通过 sim-video 与 sim-state 把世界预测形式化为从仿真运动学到目标视频与本体状态的条件输运。
- 视频-状态 Mixture-of-Transformers 通过共享流与逐层特征交换联合预测视频与状态。
- 运动学播种用掩码门控的仿真视频/状态加噪反转替代高斯源，让生成模型修正机器人并补全场景。
- 在长时程动作跟随、零样本跨本体泛化、本体状态精度上超过基线，并可用于闭环策略评估与训练数据生成。

**结论成立的条件**

- 需要已知运动学结构的机器人本体，并能用物理仿真器执行动作、渲染 sim-video 与掩码。
- 生成模型需要在大规模视频上预训练（视频专家初始化自 Cosmos 2.0），并冻结视频编码器/解码器。
- 跨本体零样本结论基于 RoboTwin 的 13 个任务与一个未见本体 Franka-Panda；策略评估结论基于 YAM Ultra1 平台 5 个任务 × 3 个策略的 15 个任务-策略对。
- 后训练结论基于每个任务 20 条真实演示 + 30 条生成轨迹、四个任务联合训练。

**仍不确定或未覆盖的部分**

- 材料未提供视频-状态 MoT 特征交换、状态分支、噪声水平 $\alpha$ 的消融，这些组件的独立贡献未被量化。
- 材料未报告物理仿真器执行动作与渲染的开销，也未报告推理延迟。
- 材料未报告在更多未见本体、更多任务或更复杂接触（如可变形物体）上的泛化。
- 材料未明确列出论文自述局限。

> **带走一句话**
>
> Dual-Sim 的关键不是更大的生成模型，而是把物理仿真器的运动学答案放进生成流的起点，让生成模型从“想象未来”变成“修正并补全未来”。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.1 表 1 — “Dual-Sim achieves the best EWMScore of $64.67$ , improving over GE-Sim 2.0∗ by $5.56$ points and DreamDojo by $19.68$ points.” 支持：主结果中 Dual-Sim 在 EWMScore 上领先数据匹配基线与 DreamDojo。
- **[S2]** §4.2 表 3 后段落 — “on the unseen Franka-Panda embodiment, Emb. SSIM increases from $39.04$ to $60.23$ , and Traj. Acc. improves from $14.59$ to $32.52$ .” 支持：跨本体零样本泛化在未见本体上的提升。
- **[S3]** §4.4 Results 段 — “$\pi_{0}$ under Real + Dual-Sim achieves a mean real-world SR of $79.5\%$ , substantially outperforming Real only ( $37.7\%$ ) and Real + GE-Sim 2.0∗ ( $54.9\%$ )” 支持：用 Dual-Sim 生成轨迹后训练策略可提升真机成功率。
- **[S4]** §4.1 Ablation on Kinematic Seeding 段 — “this design performs best across all three metrics, indicating that directly anchoring the transport source better preserves the simulated motion prior while retaining the flexibility needed to further refine that motion during transport.” 支持：消融结论：运动学播种优于输入条件与特征条件。
- **[S5]** §4.3 Success-Rate Correlation 段 — “Dual-Sim achieves higher Pearson correlation ( $0.9168$ vs. $0.8122$ ) and lower success-rate MAE ( $13.3$ vs. $20.3$ percentage points).” 支持：闭环策略评估中模拟成功率与真实成功率的相关性优于基线。
- **[S6]** §4.1 Proprioceptive State Accuracy 段 — “Dual-Sim reduces the overall state MAE by $8.5\%$ relative to GE-Sim 2.0∗, showing an advantage in long-horizon stability.” 支持：本体状态预测精度优于基线。
- **[S7]** §3.2 Hybrid Source Construction 段 — “kinematic seeding inverts the sim-video inside the robot mask and fills the outside with pure noise” 支持：运动学播种的混合源构造方式。
- **[S8]** §3.3 Feature Exchange 段 — “The two experts then exchange cross-modal features through residual cross-attention as follows:” 支持：视频专家与状态专家逐层交换特征。
- **[S9]** 附录 A.5 Interaction-Aware Refinement 段 — “At frame 100, the predicted openness is $0.475$ , compared with $0.469$ for GT and $0$ for Sim” 支持：运动学播种是可编辑先验，接触后能偏离仿真轨迹修正。
- **[S10]** §1 Introduction 第 3 段 — “For existing methods, the robot lacks an explicit representation, so its motion exists only in pixel space and is learned purely from raw training data without physical grounding.” 支持：问题缺口：现有方法缺少显式机器人表示。

**论文自述局限**

- 材料未明确列出论文自述局限；结论节只总结贡献与实验结论，未单列 limitations 段落。
- 从方法描述可推断的边界（非论文自述）：需要为指定本体配置物理仿真器并执行动作，仿真器本身仍是 Isaac Sim。
- 从实验设置可推断的边界（非论文自述）：跨本体零样本评估只覆盖 RoboTwin 的 13 个任务与一个未见本体 Franka-Panda。

**建议后续验证**

- 补充视频-状态 MoT 特征交换、状态分支、噪声水平 $\alpha$ 的消融，量化各组件独立贡献。
- 报告物理仿真器执行动作与渲染的开销、生成模拟器推理延迟，评估实际部署成本。
- 在更多未见本体、更多任务与可变形物体/软接触场景上验证零样本泛化。
- 在更多真实机器人平台与更多策略类型上复现闭环策略评估的成功率相关性。
- 验证运动学播种的噪声水平 $\alpha$ 对运动保持与接触修正之间权衡的敏感性。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48815/fig-01.png)

*图 1：Figure 2: Overview of Dual-Sim. Left: The physics simulator executes actions to produce the sim-video, sim-state, and robot mask. Right: The generative simulator transports this joint source to video and state via shared flow conditioned on history. ｜ 出处：https://arxiv.org/html/2612.48815v1/dualsim_overview.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48815/fig-02.png)

*图 2：Figure 3: World prediction as conditional transport. The hybrid source of the transport is built from the sim-video and sim-state. Inside the robot mask $M$ , the source keeps the rendered robot with a small amount of noise, and outside the mask it starts from noise. As $\tau$ runs from $0$ to $1$ , the robot region transitions from the rendered robot to its photorealistic appearance, the remaining region evolves from pure noise to the surrounding scene, and the state transports from the sim-state to the ground-truth state. ｜ 出处：https://arxiv.org/html/2612.48815v1/conditional_transport.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48815/fig-03.png)

*图 3：Figure 4: Qualitative results of video generation. Dual-Sim demonstrates (a) more accurate robot kinematics, (b) more consistent embodiment appearance, and (c) more physically plausible object interactions across long-horizon generated video rollouts. ｜ 出处：https://arxiv.org/html/2612.48815v1/AgiBot-Qualitative.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48815/fig-04.png)

*图 4：Figure 6: Qualitative comparisons of cross-embodiment generalization. Dual-Sim better preserves embodiment-specific structure, visual appearance, and action consistency across both seen and unseen robot embodiments throughout the generated video rollouts. ｜ 出处：https://arxiv.org/html/2612.48815v1/Robotwin-Qualitative.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48815/fig-05.png)

*图 5：Figure S1: Example outputs of the physics simulator. From top to bottom: frames from the real head-camera video, the aligned sim-video $\widetilde{V}$ rendered against a blank background, and the corresponding binary robot mask $M$ . The sim-video provides the robot motion and structure, while objects, background, and interaction effects are left to the generative simulator. ｜ 出处：https://arxiv.org/html/2612.48815v1/sim_video.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48815/fig-06.png)

*图 6：Figure S2: Dual-Sim edits the simulated gripper trajectory. Generated (top) and simulated (middle) frames align with the gripper openness trajectories below (lightly smoothed trends with a local fluctuation band for Dual-Sim; annotated numbers report exact per-frame openness). Dual-Sim predicts a partial opening closer to GT, while Sim closes fully. Orange shading highlights the edit relative to Sim. ｜ 出处：https://arxiv.org/html/2612.48815v1/State-Editing.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
