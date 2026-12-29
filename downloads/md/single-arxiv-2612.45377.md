# PodeRUA: Pointing and Coding Turn Small VLMs into Robot-Use Agents

> 单篇精读 · SINGLE

**核心主张：**PodeRUA用代码贯穿智能体、训练数据与推理，让2B VLM无检测器、无前沿模型地完成机器人操作。

- 作者：Chongyu Fan、Gaowen Liu、Ramana Rao Kompella、Sijia Liu
- 机构：未注明
- 发布时间：2026-12-29
- 来源：arXiv preprint · cs.RO
- 方向：VLM / VLA
- 任务：VLM · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.45377v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

机器人做长时程操作，需要把高层的视觉-语言推理和低层的运动控制接起来。论文开篇就把这个矛盾摆出来：端到端策略（VLA/WAM）把3D几何和运动学压进网络权重，遇到空间扰动就退化；前沿模型智能体虽然会写代码，但API成本和延迟高；紧凑VLM智能体要么依赖外部SAM 3检测器和辅助VLA，要么把动作离散成粗粒度步进token。

这篇论文值得读的地方在于，它没有在“更大的模型”或“更强的检测器”上继续加码，而是把“代码”同时用作动作表示、训练数据生成器和推理加速器。作者用一个2B VLM（PodeRUA-2B）在无外部检测器、无前沿模型调用的条件下，覆盖LIBERO、LIBERO-PRO、RoboDojo共82个任务，并在真实Franka机械臂上做三个任务。

从工程角度看，论文想回答的是一个很具体的问题：小模型能不能像前沿模型一样“用机器人”，同时不付前沿模型的账单、不背外部模块的部署负担。它的答案是把3D几何和运动学从模型权重里拿出来，交给一个只有9个原语、约230行Python的确定性harness。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于VLM驱动的机器人操作智能体（robot-use agent）这条线，和VLA/WAM端到端策略、前沿模型智能体、紧凑VLM智能体并列。任务设定是：给定任务指令和当前多视角RGB图像，智能体在每一轮写一个Python cell，cell里包含它预测的2D像素位置和3D偏移，并调用harness原语完成下一步动作或结束回合。

*任务设定：输入、输出与成功标准*

| 维度 | 内容 |
| --- | --- |
| 输入 | 当前多视角RGB帧、深度图、状态反馈历史、代码历史、任务指令 |
| 输出 | 每轮一个Python cell，含2D位置(u,v)与3D偏移δ，调用harness原语 |
| 成功标准 | LIBERO/LIBERO-PRO用成功率SR(%)；RoboDojo用SR与进度分Score(0–100)；真机用30次试验成功率 |
| 部署约束 | 无外部检测器、无辅助VLA、无3D物体网格、测试时无前沿模型调用 |

成功标准在仿真里是基准官方协议的成功率，在真机上是三个任务各30次试验的成功率。论文强调一个模型（每个基准一个LoRA）覆盖该基准所有任务，而不是每个任务单独写程序。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

论文用一张表把三类路线的缺口摆得很清楚：端到端策略不输出代码、不能从失败中恢复；前沿模型智能体要么测试时调前沿模型，要么依赖外部检测器或物体网格，而且往往每个任务写一个程序；紧凑VLM智能体要么依赖SAM 3检测器加抓取规划器/辅助VLA，要么把动作离散成方向步进token而放弃解析3D几何。

**既有路线及其局限**

- 端到端策略（OpenVLA、π0.5、Fast-WAM、ResWAM等）：把3D几何和IK隐式记在权重里，LIBERO-PRO空间扰动下退化；不输出代码，不能从失败中恢复。
- 前沿模型智能体（CaP-X、ASPIRE、RAX、ETM等）：测试时或离线调前沿模型，API成本高；部分依赖SAM 3检测器或基准物体网格；离线程序合成往往每个任务一个程序。
- 紧凑VLM智能体（Guava、PyRUA-Lean、Show-Harness）：Guava和PyRUA-Lean测试时仍依赖SAM 3检测器，分别配抓取规划器或辅助π0.5 VLA；Show-Harness避免检测器但输出方向步进token，放弃解析3D几何和程序分支。

> **缺口一句话**
>
> 现有方法没有同时做到：输出可执行代码、任务无关的单模型控制、无前沿模型数据生成、失败恢复、测试时无前沿模型调用、无外部检测器/辅助模块——PodeRUA声称自己六项全占。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改“动作表示”这个环节，而不是去改模型规模或检测器？论文的推演是：端到端策略的脆弱性来自把3D几何和运动学压进权重；前沿模型智能体的成本来自测试时或数据生成时调大模型；紧凑VLM智能体的负担来自外部检测器和辅助策略。这三件事的共同点是“几何与控制没有被显式地交给确定性代码”。

> **改动逻辑**
>
> 把动作写成代码，让harness用解析几何做反投影、用IK做运动控制，模型只负责它擅长的视觉定位和少量数值预测（2D位置、3D偏移）。这样几何不再需要被权重记住，失败恢复可以写成条件分支，训练数据可以由代码引擎从仿真rollout里批量生成，推理还能利用代码的可预测性做投机解码。

> **借力点、代价与适用边界**
>
> 借力点是：仿真器能提供真值位姿和深度，相机内参和外参可由FK解析得到，代码模板高度可预测。代价是：需要为每个任务簇写一个代码引擎，需要深度图和相机标定，真机上深度由立体匹配计算。适用边界是：论文在LIBERO、LIBERO-PRO、RoboDojo和三个真机任务上验证；作者在结论里说未来工作才扩展到更多真实任务以及可变形和移动操作。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分三块：智能体（harness + PodeRUA-2B）、训练数据（代码引擎）、推理加速（小词表、8-bit权重、代码模板投机解码）。核心原则是“解耦”：视觉推理归VLM，3D几何归3D视觉求解器，低层控制归运动控制器。

*输入与输出（第t轮）*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 评估 | 多视角RGB、深度图、状态历史s_{1:t}、代码历史c_{0:t-1}、任务指令T | Python cell c̃_t，含2D位置(ũ,ṽ)与3D偏移δ̃ |
| 训练数据合成 | 仿真真值3D点p_s*、p_c*、深度图D_t、关节角q_t | 真值cell c_t*=Template(u*,v*,δ*) |

**从输入到输出的操作步骤**

1. **观测与状态整理**：状态管理器用robo.observe取全局和腕部相机RGB与深度，用robo.tcp_state和robo.gripper_state取TCP位置、夹爪宽度和holding标志，连同代码历史一起格式化成多轮输入。
2. **VLM写cell**：PodeRUA-2B根据图像、状态历史、代码历史和任务指令，生成一个Python cell，里面写出目标物体的2D像素位置(ũ,ṽ)和3D偏移δ̃，并调用harness原语。
3. **反投影与接触点**：harness执行cell：robo.depth_at在(ũ,ṽ)处读深度（9×9窗口，边界处取前景深度），robo.deproject用针孔模型和FK外参把2D点反投影成表面点p̃_s，再加上δ̃得到接触点p̃_c。
4. **运动与反馈**：robo.move_ee用IK把TCP移到p̃_c，robo.set_gripper开合夹爪，robo.move_delta做相对位移；执行后返回新的状态反馈，进入下一轮，直到robo.done()。

**公式**

```text
p̃_c = p̃_s + δ̃ = R_cv(q_t)[(ũ-c_x)d̃/f_x, (ṽ-c_y)d̃/f_y, d̃]^T + t_cam(q_t) + δ̃
```

**白话：**白话解释：先把2D像素(ũ,ṽ)和深度d̃用相机内参变成相机坐标系下的3D点，再用当前关节角q_t算出的相机外参（旋转R_cv和平移t_cam）转到世界坐标系，得到表面点p̃_s；然后加上模型预测的3D偏移δ̃，得到夹爪真正要去的接触点p̃_c。

> **贯穿例子：LIBERO抓黑碗**
>
> 任务“Pick up the black bowl between the plate and the ramekin and place it on the plate”。Turn 0：代码引擎把黑碗表面点投影到全局相机(318,262)，3D偏移[+0.0148,-0.0019,+0.0188]m，TCP移到目标上方12cm。Turn 1：腕部相机重新定位黑碗(226,281)，偏移[+0.0001,0.0000,+0.0172]m，闭合夹爪、抬升16cm，并检查holding标志。Turn 2：全局相机定位盘子(312,327)，偏移[-0.0002,-0.0001,+0.0596]m，从上方12cm放置、回撤10cm、调用robo.done()。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：PodeRUA-2B基于RynnBrain1.1-2B，每个基准训练一个LoRA（r=64，α=128，dropout 0.05，BF16），20个epoch，全局batch size 32，学习率3×10^-4，余弦调度加5% warmup。评估遵循LIBERO、LIBERO-PRO、RoboDojo官方协议，在无外部检测器、无辅助VLA、无前沿模型的harness里运行，贪心解码。

*LIBERO与LIBERO-PRO成功率（%，Table 5节选）*

| 方法 | 模型 | Orig. | LIBERO-PRO Avg. w/o Long | LIBERO-PRO Avg. All |
| --- | --- | --- | --- | --- |
| OpenVLA | 7B VLA | 76.5 | 0.0 | 0.0 |
| π0 | 3.3B VLA | 94.2 | 0.0 | 0.0 |
| π0.5 | 3.4B VLA | 96.9 | 12.8 | 10.8 |
| π0.5 (RLinf) | 3.4B VLA | 95.3 | 56.2 | 50.0 |
| VPP2 | 14B WAM | 98.8 | 51.5 | 45.0 |
| CaP-X | Gemini 3 Pro | – | 18.2 | 14.6 |
| PEAR | 27B VLM | 74.4 | 65.9 | – |
| PodeRUA-2B | 2B VLM | 90.2 | 68.4 | 58.7 |

*RoboDojo与真机结果（Table 6、Table 7节选）*

| 基准/任务 | 指标 | PodeRUA-2B | 最强对比 |
| --- | --- | --- | --- |
| RoboDojo平均 | SR / Score | 30.08 / 35.81 | uni-robot-agent 24.03 / 30.22 |
| RoboDojo Memory | SR | 52.67 | ResWAM 9.00 |
| 真机Open | SR(%) | 93.3 | π0.5 80.0 |
| 真机Put | SR(%) | 96.7 | π0.5 86.7 |
| 真机Stack | SR(%) | 63.3 | π0.5 43.3 |
| 真机平均 | SR(%) | 84.4 | π0.5 70.0 |

数字解读：在LIBERO原始分布上，PodeRUA-2B的90.2%低于π0.5的96.9%和VPP2的98.8%，说明它并非在所有指标上领先；但在LIBERO-PRO扰动下，它保留58.7%（含Long）和68.4%（不含Long），高于所有对比的端到端策略（最高50.0%和56.2%）。RoboDojo上30.08%的平均成功率高于π0.5的6.91%和ResWAM的9.40%，也高于前沿模型智能体的最高24.03%。真机三个任务平均84.4%，比π0.5高14.4个百分点，Stack任务差距最大（63.3%对43.3%）。

> **读数字前先看条件**
>
> 这些数字是在各自基准的官方协议、贪心解码、单RTX A6000、batch size 1下测的；LIBERO-PRO的“All”包含Long套件，而部分对比方法在Long上未报告（表中为“–”），所以“All”列的可比性要打折扣。真机结果是三个任务各30次试验，在固定工作空间盒、限速8cm/s、人工监督下完成的。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持主结果中LIBERO-PRO保留率、RoboDojo平均成功率和真机平均成功率的数字。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **w/o 3D offset** ｜ 状态：已报告
  - 设置：每个训练cell里把δ*设为0，夹爪直接移到表面点
  - 结果：RoboDojo SR从30.08%降到11.58%
  - 判断：3D偏移是贡献最大的组件，去掉后抓取和放置落在错误高度或位置
- **w/o recovery** ｜ 状态：已报告
  - 设置：用正常轨迹替换恢复轨迹，轨迹数量不变
  - 结果：RoboDojo SR降到23.83%
  - 判断：失败恢复轨迹对成功率有实质贡献
- **w/o code history** ｜ 状态：已报告
  - 设置：训练和测试时从模型上下文移除之前轮次的cell，但保留每轮状态反馈
  - 结果：RoboDojo SR降到16.83%，Memory维度从52.67%降到23.33%
  - 判断：代码历史及其定义的Python变量是跨轮记忆的载体
- **推理加速消融（小词表/8-bit/投机解码）** ｜ 状态：已报告
  - 设置：在RTX A6000、batch size 1上逐项叠加，测每轮时间和LIBERO-PRO成功率
  - 结果：1.17s→0.96s→0.66s→0.22s，成功率58.5%→58.6%→58.4%→58.3%
  - 判断：三项加速把每轮时间降到5.4倍加速，成功率几乎不变
- **harness原语消融** ｜ 状态：未报告
  - 设置：材料未提供对9个原语逐个移除或替换的实验
  - 结果：材料未报告
  - 判断：无法判断单个原语的边际贡献
- **代码引擎按任务簇划分的消融** ｜ 状态：未报告
  - 设置：材料未提供改变簇数量K或跨簇共享模板的实验
  - 结果：材料未报告
  - 判断：无法判断任务聚类粒度的影响

分析：三个消融都指向同一个结论——PodeRUA的增益不是来自更大的模型，而是来自“显式几何+显式记忆+显式恢复”。3D偏移去掉后成功率掉到11.58%，说明反投影得到的表面点本身不足以定位接触点；代码历史去掉后Memory维度掉到23.33%，说明跨轮变量（如容器位置、物体颜色）是记忆的主要载体；恢复轨迹去掉后掉到23.83%，说明只学成功演示的模型不会从失败中恢复。推理加速消融则显示，代码的可预测性让投机解码在不改变贪心输出的前提下把每轮时间从1.17s压到0.22s。

**论文自述局限**

- 结论部分说未来工作才把PodeRUA扩展到更多真实任务以及可变形和移动操作，暗示当前验证范围有限。
- 影响声明说真机实验在固定工作空间盒、限速和人工监督下进行，更广泛的真实使用需要进一步安全检查（如碰撞检查）。
- 材料未明确列出其他自述局限（如对深度图质量、相机标定、任务簇划分的敏感性）。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 一个2B VLM在无外部检测器、无辅助VLA、无3D物体网格、测试时无前沿模型调用的条件下，通过写Python cell调用9个harness原语完成机器人操作。
- 代码引擎从离线仿真rollout生成多轮训练数据，无需前沿模型调用；3D-to-2D接触接地和失败恢复合成是数据生成的两个关键步骤。
- 小词表、8-bit权重和代码模板投机解码把每轮时间从1.17s降到0.22s，LIBERO-PRO成功率保持在58.3%–58.6%。
- 在82个任务上，LIBERO 90.2%、LIBERO-PRO 58.7%、RoboDojo 30.08%，真机三任务平均84.4%。

**结论成立的条件**

- 仿真环境能提供深度图和由FK解析得到的相机外参；真机上深度由立体匹配计算，腕部相机无深度。
- 每个基准训练一个LoRA，任务簇由人工按交互类型划分并编写代码引擎。
- 评估在贪心解码、单RTX A6000、batch size 1下进行；真机在固定工作空间盒、限速8cm/s、人工监督下进行。
- LIBERO-PRO的“All”平均值包含Long套件，而部分对比方法未报告Long结果。

**仍不确定或未覆盖的部分**

- 材料未报告harness单个原语的消融，也未报告任务聚类粒度K的影响。
- 材料未报告对深度噪声、相机标定误差、像素定位误差的敏感性分析。
- 真机只覆盖三个任务、每个30次试验，未覆盖可变形物体和移动操作（作者列为未来工作）。
- LIBERO原始分布上PodeRUA-2B（90.2%）低于π0.5（96.9%）和VPP2（98.8%），论文未深入分析这一差距的来源。

> **带走一句话**
>
> PodeRUA的启示是：与其让2B模型把3D几何和运动学背进权重，不如让它学会“指哪里、偏多少”，把解析几何、运动控制和失败恢复交给代码——代价是需要深度、标定和按任务簇写代码引擎。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第1段 — “Across 82 tasks, PodeRUA-2B reaches 90.2% success on LIBERO and retains 58.7% on the perturbed LIBERO-PRO suites, where the compared end-to-end policies retain at most 50.0%.” 支持：主结果中LIBERO 90.2%和LIBERO-PRO 58.7%的数字，以及对比端到端策略最高50.0%。
- **[S2]** 摘要第1段 — “On bimanual RoboDojo, it reaches 30.1%, ahead of $π_{0.5}$ (6.9%).” 支持：RoboDojo平均成功率30.1%及与π0.5的对比。
- **[S3]** 摘要第1段 — “On a real Franka arm, it succeeds in 84.4% of trials over three tasks.” 支持：真机三任务平均84.4%的成功率。
- **[S4]** §6.3 消融段落 — “Without the 3D offset, RoboDojo SR falls from $30.08\%$ to $11.58\%$” 支持：w/o 3D offset消融结果。
- **[S5]** §6.3 消融段落 — “Without recovery trajectories, SR falls to $23.83\%$.” 支持：w/o recovery消融结果。
- **[S6]** §6.3 消融段落 — “Without the code history, RoboDojo SR drops from $30.08\%$ to $16.83\%$, most on Memory ( $52.67\%\to 23.33\%$ )” 支持：w/o code history消融结果及Memory维度下降。
- **[S7]** §5 Table 4 — “16-bit weights 1.17 $1.0\times$ 58.5 + Smaller vocabulary 0.96 $1.2\times$ 58.6 + 8-bit weights 0.66 $1.8\times$ 58.4 + Speculative decoding through code templates 0.22 $\mathbf{5.4\times}$ 58.3” 支持：推理加速消融的每轮时间与LIBERO-PRO成功率。
- **[S8]** §3.1 开头段落 — “It has 9 primitives (about 230 lines of Python) in three modules (state manager, 3D vision solver, and motion controller in Table 2), uses only deterministic math, and keeps the same primitives for all 82 tasks” 支持：harness的规模与任务无关性。
- **[S9]** §4.2 公式(4)附近 — “$\hat{\mathbf{p}}_{s}=\texttt{deproject}\big(u^{\star},\,v^{\star},\,d^{\star}\big),\quad\bm{\delta}^{\star}=\mathbf{p}_{c}^{\star}-\hat{\mathbf{p}}_{s}.$” 支持：3D偏移的训练数据定义：接触点减反投影表面点。
- **[S10]** §7 Conclusion — “Future work can extend PodeRUA to more real-world tasks and to deformable and mobile manipulation.” 支持：论文自述局限：当前未覆盖更多真实任务、可变形和移动操作。
- **[S11]** Impact Statement — “our real-world experiments ran inside a fixed workspace box with a speed limit and under human supervision, and broader real-world use would require further safety checks such as collision checking.” 支持：真机实验的安全条件与更广泛使用的限制。
- **[S12]** §6.2 Table 5 — “PodeRUA PodeRUA-2B 90.2 66.7 87.9 50.6 29.5 68.4 58.7” 支持：LIBERO-PRO各套件与平均值的完整数字。

**论文自述局限**

- 结论部分自述：未来工作才把PodeRUA扩展到更多真实任务以及可变形和移动操作。
- 影响声明自述：真机实验在固定工作空间盒、限速和人工监督下进行，更广泛的真实使用需要进一步安全检查（如碰撞检查）。
- 材料未明确列出其他自述局限（如对深度图质量、相机标定、任务簇划分的敏感性）。

**建议后续验证**

- 在深度噪声、相机标定误差和像素定位误差下做敏感性分析，验证反投影+3D偏移的鲁棒性边界。
- 对9个harness原语做逐个移除或替换的消融，确认哪些原语是必需的。
- 改变任务聚类粒度K，验证代码引擎按簇共享模板的收益与代价。
- 在更多真实任务、可变形物体和移动操作上验证，并加入碰撞检查等安全机制。
- 在LIBERO原始分布上分析PodeRUA-2B（90.2%）低于π0.5（96.9%）和VPP2（98.8%）的原因。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45377/fig-01.png)

*图 1：Figure 1: Overview of PodeRUA. (a) Code-writing agent: Each turn, PodeRUA-2B writes one Python cell that points at a 2D position and sets a 3D offset; (b) Code-engine training data: Code engines fill code templates from simulator rollouts; (c) Inference speed: Inference time per successful episode of PodeRUA-2B versus $\pi_{0.5}$ and Fast-WAM; (d) Result: Success rates (%) on RoboDojo and LIBERO-PRO. ｜ 出处：https://arxiv.org/html/2612.45377v1/teaser4.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45377/fig-02.png)

*图 2：Figure 2: Examples of 3D offset and object yaw. (a) For a cup, the contact point $\tilde{\mathbf{p}}_{c}$ is inside it, below the surface point $\tilde{\mathbf{p}}_{s}$ on its visible top. (b) For a toy on a moving belt, $\tilde{\mathbf{p}}_{c}$ is ahead of $\tilde{\mathbf{p}}_{s}$ , where the toy will be when the gripper arrives. (c) For a block, the yaw comes from two 2D positions on its top. ｜ 出处：https://arxiv.org/html/2612.45377v1/grounding_geometry3.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45377/fig-03.png)

*图 3：Figure 3: Example of PodeRUA-2B on the RoboDojo task “Remember the first object on the conveyor, then pick the matching object when it appears again.” ｜ 出处：https://arxiv.org/html/2612.45377v1/example_inference.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45377/fig-04.png)

*图 4：Figure 4: A code engine writes training cells (RoboDojo, Turn 0 of “Stack the three blocks with different textures”): It writes the code template with open slots for 2D positions and 3D offsets (top), and each simulator rollout fills the slots with its own values (bottom). ｜ 出处：https://arxiv.org/html/2612.45377v1/engine_template.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45377/fig-05.png)

*图 5：Figure 7: Real-world setup and tasks, with (a) the layout of the robot and the cameras and (b) the three real-world test tasks. ｜ 出处：https://arxiv.org/html/2612.45377v1/real_setup.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45377/fig-06.png)

*图 6：Figure 8: Real-world test episode of PodeRUA-2B on Stack (“Stack the three blocks into a tower”), with the right side camera frame at each turn and at the end (top) and the cell of each turn (bottom). ｜ 出处：https://arxiv.org/html/2612.45377v1/real_stack.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
