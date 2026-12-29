# VLM 如何用显式结构承载视觉推理、几何与动作

> 同方向串讲 · SERIES

**共同问题：**本期五篇论文共同面对一个表征层面的问题：视觉语言模型（VLM）及其相关视觉系统在跨视角、跨时间或跨动作步骤时，往往把本应显式建模的结构（世界状态、几何变换、视觉构造、3D 接触点、凝视目的）压缩进隐式特征或权重，导致画外动态停滞、视角相关几何被抹平、数学构造不可控、空间扰动下退化或凝视序列难以解释。各篇分别从可执行 4D 场景程序、SO(3) 类型化多视图特征、可执行绘图代码、代码化机器人操作和凝视序列目的推断切入，试图把“该显式交给结构或代码的部分”从隐式表征中分离出来。

**包含论文（5 篇）：**

1. **论文 A：Evo4D: Agentic Evolution of Seen & Unseen 4D Worlds for Video Generation** — VLM · arXiv cs.CV
2. **论文 B：Beyond Invariance: Learning Typed Multiview Representations** — VLM · arXiv cs.CV
3. **论文 C：CodePlot-CoT-R1: Reinforced Mathematical Visual Reasoning By Thinking with Code-Driven Images** — VLM · arXiv cs.CV
4. **论文 D：PodeRUA: Pointing and Coding Turn Small VLMs into Robot-Use Agents** — VLM · arXiv cs.RO
5. **论文 E：Inferring Purpose from Visual Gaze** — VLM · arXiv cs.CV

---

## 比较速览

| 比较维度 | 论文 A｜Evo4D: Agentic Evolution of Seen & Unseen 4D Worlds for Video Generation | 论文 B｜Beyond Invariance: Learning Typed Multiview Representations | 论文 C｜CodePlot-CoT-R1: Reinforced Mathematical Visual Reasoning By Thinking with Code-Driven Images | 论文 D｜PodeRUA: Pointing and Coding Turn Small VLMs into Robot-Use Agents | 论文 E｜Inferring Purpose from Visual Gaze |
| --- | --- | --- | --- | --- | --- |
| 任务与设定 | 相机可控视频生成：给定首帧、可选文本提示和 K 条相机轨迹，生成 K 段视频，要求画外事件在相机看不到时继续演化，且 K>1 时各视角描绘同一世界；配套提出 GloMo-Bench（62 个单视角场景、40 个四相机场景）。 | 多视图表征学习：在冻结 DINOv3 上学习按 SO(3) 表示类型变换的稠密特征，推理时仅需单张 RGB 图像，无需位姿或深度；下游评估点对应、语义分割、表面法向和主曲率各向异性。 | 数学视觉推理：给定数学题（纯文本或带图），模型交错输出自然语言推理与可执行 Python 绘图代码，外部渲染后回灌图像再继续推导；构建 Math-VR（89,075 道唯一题，评测用 2,500 道英文题）。 | 机器人操作智能体：给定任务指令和多视角 RGB/深度，2B VLM 每轮写一个 Python cell，预测 2D 像素位置与 3D 偏移并调用 9 个 harness 原语；覆盖 LIBERO、LIBERO-PRO、RoboDojo 共 82 个任务及真机三任务。 | 主动视觉与人类凝视行为分析：汇总 209 名被试、2,430 次 3D 视空间任务试验（SD、VS、BC）的眼动、头动和手动数据，从短凝视序列推断算法目的并归入 4 类凝视行为。 |
| 关键改动与机制 | 把世界状态从视频生成器中拿出，表示为 Blender 中可执行的 4D 场景程序：编码智能体完成可见场景重建、空间扩展和时间演化（脚本动画加 MuJoCo 刚体仿真），独立评论家智能体按评分细则审计并触发闭环修订，虚拟相机渲染代理视频后由现成视频编辑模型翻译为逼真视频。 | 在冻结 DINOv3 上挂三个独立 LoRA 适配器和投影器，把特征分为不变标量 A、等变向量 B^(1) 和等变张量 B^(2)；不变分支用稠密对应监督加预训练相似度保持，等变分支用 Procrustes 旋转恢复监督加真值旋转下的特征残差。 | 把视觉思维表示为可执行绘图代码而非像素图像；两阶段训练：先用 MatplotCode 转换的代码-图像对做监督微调，再用 Decoupled Group Relative Policy Optimization（D-GRPO）对推理 token 与代码 token 分别施加梯度权重、KL 系数和奖励（代码侧含 VLM 评判的图形质量奖励）。 | 把动作写成代码：VLM 只预测 2D 位置和 3D 偏移，harness 用解析几何反投影和 IK 完成运动控制；代码引擎从离线仿真 rollout 生成多轮训练数据；小词表、8-bit 量化和代码模板投机解码把每轮延迟从 1.17 s 降到 0.22 s。 | 不训练预测模型，而是对大规模 3D 主动观察数据做模式发现和目的推断：为反复出现的短凝视序列赋予算法目的（如解决对齐退化、计算运动恢复结构），用实例数和十种替代解释的排除来支撑，并提出一个概念性多环路控制网络。 |
| 实验协议与证据 | 在 STEVO-Bench 相机可控子集（85 个任务）和 GloMo-Bench 上评估，所有模型 off-the-shelf 不微调、每场景单样本、禁用最终视频审计和种子重试；报告 STEVO-Bench Success 45.9%、GloMo-Bench 单视角 Overall 86.5%、多视角 Overall 92%，并做空间扩展、时间扩展、评论家、代理粒度等消融。 | 在 ScanNet++ 上训练（219 个训练场景、10 个验证场景），下游用冻结表征评估；报告 NAVI Multiview 点对应误差 0.0705（DINOv3 为 0.0853）、NYUv2 前景语义 AP 0.604（DINOv3 为 0.582）、法向平均角误差 16.44°（DINOv3 为 16.54°），并做分离 LoRA、目标组合、特征分量等消融。 | 在 Math-VR 英文 2,500 题上贪心解码、GPT-4.1 自动评分；报告整体 AC 从监督模型 22.1% 到 CodePlot-CoT-R1 的 26.3%，纯文本子集比基座高 25.8 个百分点；消融显示 Uniform GRPO 的 AC 为 18.9%、渲染失败率 4.0%，完整 D-GRPO 渲染失败率 0.1%。 | 按 LIBERO、LIBERO-PRO、RoboDojo 官方协议在单 RTX A6000、贪心解码下评估；报告 LIBERO 90.2%、LIBERO-PRO 58.7%、RoboDojo 30.08%、真机三任务平均 84.4%；消融显示去掉 3D 偏移后 RoboDojo SR 从 30.08% 降到 11.58%，去掉代码历史降到 16.83%。 | 三类任务共 209 名被试、2,430 次试验，在受控实验室空间采集；报告 SD 中 86 例对齐退化解决、901 例固定注视移动、2,367 次抓取无同时注视等实例统计，并逐一讨论十种替代解释；未定义量化预测精度指标，控制网络未做组件消融。 |
| 成立条件与局限 | 需要预先给定提示和完整相机轨迹，离线运行，每段视频端到端平均约 20 分钟，依赖专有基础模型；程序化表达力有限，非刚性连续现象（毛细吸水、融化、软体变形、流体）只能用脚本或着色器近似；单视角 GloMo-Bench 上 Realism 84.2 低于 Seedance 2.5 单独的 90.2。 | 训练需要标定相机位姿和可靠深度导出的对应，监督限于共视且深度可靠的表面；等变性是学出来的而非架构保证，跨域到 NAVI 时 B^(2) 对齐余弦仅 0.568；不处理动态或非刚性场景，不建模镜面高光等视角依赖外观；与 MVFM 的对比不是同输入同计算量条件。 | 结论基于 Math-VR 英文 2,500 题、贪心解码和自动评分管线（AC 与人工 Cohen's κ=0.75）；模型为 32B，与闭源大模型不是同规模对比；代码直接指定坐标，可能不严格满足共线、等距等几何约束；MatplotCode 在复杂图上可能失真；与 Gemini-2.5-Pro 的 64.7 仍有明显差距。 | 需要深度图和相机标定（真机深度由立体匹配计算，腕部相机无深度），每个基准训练一个 LoRA，任务簇由人工划分并编写代码引擎；真机实验在固定工作空间盒、限速 8cm/s、人工监督下进行；LIBERO 原始分布上 90.2% 低于 π0.5 的 96.9% 和 VPP2 的 98.8%；未覆盖可变形和移动操作。 | 结论基于三类特定 3D 视空间任务和特定被试群体，不能直接推广到所有视觉行为；目的推断是定性的、事后的，作者明确说无法证明；数据量相对于估计超过 3.4×10^10 种观看配置极小；三个实验使用不同眼动设备，跨实验只能定性比较；控制网络是概念性脚手架，未做组件消融。 |
| 不能说明什么 | 不能说明 Evo4D 在实时流式交互或未给定完整相机轨迹的场景下有效；不能说明程序化 4D 场景能第一性原理模拟非刚性连续现象；不能说明最终视频审计和种子重试的定量收益（论文明确在所有定量评估中禁用该步骤）。 | 不能说明类型化特征在无标定数据、天空等缺几何区域、动态或非刚性场景中有效；不能说明等变性对未见旋转的泛化边界；不能说明与多视图联合推理方法在同输入同计算量下的公平比较结果。 | 不能说明代码驱动视觉思维在更大模型规模或非数学图领域的效果；不能说明生成的图严格满足几何约束；不能说明在线 VLM 图形质量奖励的噪声对训练的影响程度；不能说明与同规模闭源模型的对比。 | 不能说明 PodeRUA 对深度噪声、相机标定误差和像素定位误差的敏感性边界；不能说明 9 个 harness 原语各自的边际贡献；不能说明任务聚类粒度对代码引擎收益的影响；不能说明在可变形物体和移动操作上的表现。 | 不能说明所推断的凝视算法目的是被证明的；不能说明控制网络各环路对解释数据的必要性；不能说明凝视行为如何组合完成完整任务；不能说明自动推断方法与人工编码的一致性。 |

## 证据边界

本串讲仅依据用户消息提供的论文元数据、全文材料与单篇阅读稿。五篇论文属于同一 VLM 大方向下的并行方案，分别面向视频生成、多视图表征、数学视觉推理、机器人操作和凝视行为分析；没有证据表明它们之间存在继承或引用关系，不应画继承箭头。各篇的数据集、指标、预算和比较协议不同（例如 Evo4D 在 STEVO-Bench/GloMo-Bench 上评估、Beyond Invariance 在 ScanNet++/NAVI/NYUv2/ABC 上评估、CodePlot-CoT-R1 在 Math-VR 上评估、PodeRUA 在 LIBERO/LIBERO-PRO/RoboDojo 与真机上评估、Inferring Purpose from Visual Gaze 基于 209 名被试的实验室数据），因此不排统一榜、不给综合评分或名次。文中出现的数字均来自对应论文的材料或阅读稿，仅用于说明各篇在自身条件下的机制差异与证据边界，不构成跨论文的横向比较结论。

- 继承箭头：不绘制（没有证据支持继承/引用关系）
- 排名政策：不排统一榜；不同协议、数据集与预算下的数字不直接横向比较。

---

## 论文 A｜Evo4D: Agentic Evolution of Seen & Unseen 4D Worlds for Video Generation

> **本篇主线：**Evo4D用可执行4D场景程序与独立评审闭环，让镜头外的世界继续演化。

- 方向：VLM / Agentic AI
- 任务：VLM · arXiv cs.CV
- 原文链接：https://arxiv.org/abs/2612.45392v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

相机可控视频生成器常被当作“世界模拟器”使用：给定首帧、文本提示和相机轨迹，模型合成一段看似真实的视频。但物理世界并不因镜头转开而停止。论文指出，当前这类生成器一旦相机离开，画面外的物体或正在进行的动作就会停滞，等镜头回来或换一个视角再看时，场景状态要么冻结、要么前后矛盾。

这篇论文值得读的地方在于，它没有继续在视频生成器内部加记忆模块，而是把“世界状态”从观测中拆出来：用一个可执行的4D场景程序（Blender中的Python脚本）显式表示世界，让所有相机观察同一个持续演化的4D世界。这直接对应一个现实需求——多视角、长时程、镜头外事件仍需连贯的视频生成，以及由此衍生的机器人学习等数据稀缺场景。

> **证据：**[证据 S1] [证据 S2] 支持“镜头外动态停滞是当前相机可控生成器的核心失败模式”这一背景判断。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于“相机可控视频生成 / 世界模型”这条线，具体任务是：给定首帧 $I_0$、可选文本提示 $c$ 和 $K$ 条目标相机轨迹 $\mathcal{P}^k$，生成 $K$ 段视频 $V^k$，要求镜头外事件继续演化，且当 $K>1$ 时所有视频在每一帧描绘同一个相互一致的世界。

*任务输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 首帧 $I_0$；可选文本提示 $c$（缺省为“The scene evolves naturally from the moment the photo was taken.”）；$K$ 条相机轨迹 $\mathcal{P}^k$ |
| 输出 | $K$ 段视频 $V^k$，每段对应一条轨迹，帧数 $N$ |
| 成功标准 | 镜头外事件持续演化；多视角下同一帧描绘同一世界；相机轨迹被忠实跟随；画面真实感 |
| 评测基准 | STEVO-Bench（相机可控子集85/225任务）与作者新提出的 GloMo-Bench（62单视角+40四相机场景） |

论文强调这个输入三元组 $(I_0,c,\{\mathcal{P}^k\})$ 是相机可控视频生成器和镜头外基准的标准接口，因此方法不依赖任务特定训练，而是用现成模型编排。

> **证据：**[证据 S3] 支持任务接口与成功标准的描述。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

论文把失败追溯到状态表示：现有模型被动缓存过去观测，而不是建模一个底层世界。标准视频模型只用可见帧token表示世界，存在与演化都绑定在屏幕上；外部记忆（检索过去帧、3D几何缓存）只记录已见内容，回来时恢复静态几何，却不推进镜头外动态；近期补救仍绑定隐变量或固定视角。

**既有路线及其局限**

- 无记忆自回归生成器（LingBot-World、SolarWM-H3）：只依赖可见帧token，镜头外动态停滞。
- 3D点云/几何缓存（GEN3C）：把过去帧提升为点云做新视角重投影，只恢复已见静态几何，不推进镜头外动态。
- 固定虚拟相机合成镜头外区域（LiveWorld）：依赖固定监视视角，物体离开其视野后失效。
- 后训练因果生成器传播KV缓存（ReMind）：把镜头外传播纠缠在生成器内部，重访时幻觉出不一致状态。
- 基准缺口：STEVO-Bench等主要测单相机下的原地物理变化，全局运动与多相机一致性未被测试。

> **缺口一句话**
>
> 现有方法把场景状态与过去观测混为一谈，只能“回忆”已见内容，无法让镜头外的3D世界随时间与视角继续演化。

> **证据：**[证据 S4] [证据 S5] 支持“观测绑定表示无法推进镜头外动态”的缺口判断。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“状态表示”这个环节，而不是在视频生成器里加更强的记忆或训练多视角生成器。理由很直接：只要状态仍由可见帧或隐变量承载，镜头外演化就没有载体；而一旦世界被写成可执行程序，物体身份、支撑关系、物理动态就与相机可见性解耦，任何相机都只是从这个共享世界取景。

> **改动逻辑**
>
> 把世界从“观测缓存”换成“可执行4D场景程序”：程序代码编码持久物体身份、结构支撑和物理动态，独立于相机可见性推进；视频模型只负责把程序渲染的代理视频翻译成照片级画面。

> **借力点与代价**
>
> 借力点：全部使用现成模型（编码代理、感知先验、MuJoCo物理、Blender渲染、Seedance 2.5编辑），无需任务特定训练；多视角一致性由共享4D状态自然保证。代价：离线运行，需要预先给定完整相机轨迹；每场景需一次代理合成会话，延迟与成本高于单次生成；程序化几何只能近似首帧外观。

> **适用边界**
>
> 方法依赖“世界可被程序化脚本+刚体物理近似”的假设；非刚体连续现象（毛细吸水、融化、软体变形、流体）只能用程序脚本或着色器参数近似。视频编辑模型也不会逐字复现代理视频，可能引入时序漂移。

> **证据：**[证据 S6] [证据 S7] 支持“显式4D程序状态解耦观测”的解决思路及其代价。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

Evo4D把输入 $(I_0,c,\{\mathcal{P}^k\})$ 映射到视频 $\{V^k\}$ 的过程分解为四个算子：构建 $\mathcal{B}$、空间扩展 $\mathcal{S}$、时间扩展 $\mathcal{T}$、渲染 $\mathcal{R}$。前三个由编码代理在Blender中写成Python程序，第四个先渲染代理视频再由现成视频编辑模型翻译。

*输入输出与四个算子*

| 算子 | 输入 | 输出 | 由谁实现 |
| --- | --- | --- | --- |
| $\mathcal{B}$ 构建 | $I_0,c$ | 可见3D场景 $\mathcal{W}_0$ | 编码代理（可选Pi3X深度/相机/支撑面 + SAM 3掩码提升为3D框） |
| $\mathcal{S}$ 空间扩展 | $\mathcal{W}_0,c,\{\mathcal{P}^k\}$ | 补全未见区域的 $\mathcal{W}_0^+$ | 编码代理 |
| $\mathcal{T}$ 时间扩展 | $\mathcal{W}_0^+,c$ | 随时间演化的 $\mathcal{W}_{1:N}$ | 编码代理（关键帧/约束 + MuJoCo刚体物理） |
| $\mathcal{R}$ 渲染 | $\mathcal{W}_{1:N},\{\mathcal{P}^k\},I_0$ | 视频 $\{V^k\}$ | Blender Cycles路径追踪代理 + Seedance 2.5编辑 |

**公式**

```text
$\mathcal{W}_0=\mathcal{B}(I_0,c),\quad \mathcal{W}_0^+=\mathcal{S}(\mathcal{W}_0,c,\{\mathcal{P}^k\}),\quad \mathcal{W}_{1:N}=\mathcal{T}(\mathcal{W}_0^+,c),\quad \{V^k\}=\mathcal{R}(\mathcal{W}_{1:N},\{\mathcal{P}^k\},I_0)$
```

**白话：**白话解释：先用首帧和提示搭出第0帧的可见3D场景；再沿目标相机轨迹把首帧看不到的区域补全；然后让这个场景按提示或首帧暗示的过程随时间演化；最后沿每条相机轨迹把演化后的4D场景渲染成代理视频并翻译成最终视频。

**从输入到输出的操作步骤**

1. **构建可见场景 $\mathcal{B}$**：编码代理校准虚拟相机对齐 $I_0$，重建可见物体、表面（位置、尺寸、朝向、颜色）和光照；提示 $c$ 指出哪些可见实体需要可动部件，$c$ 与 $I_0$ 冲突时以 $I_0$ 为准。可选从单目深度、相机内外参、支撑面、实例掩码提升的3D框初始化。
2. **空间扩展 $\mathcal{S}$**：沿 $\{\mathcal{P}^k\}$ 补全首帧之外的环境结构、提示中提到的镜头外物体、被截断实体的遮挡部分；要求每条轨迹上的每个视角都看到完整合理环境且相机不与几何碰撞。因为动态常穿越新揭示区域，$\mathcal{S}$ 先于 $\mathcal{T}$。
3. **时间扩展 $\mathcal{T}$**：编写运动程序让场景从 $\mathcal{W}_0^+$ 演化到 $\mathcal{W}_{1:N}$，同时保持 $t=0$ 锚定。有提示则实现提示事件，否则推断首帧暗示的进行中过程。主动运动用关键帧、驱动器和约束编写；被动动力学（下落、滚动、滑动、释放物体）交给物理引擎，脚本主体作为碰撞感知跟随者沿目标路径运动。
4. **独立评审闭环**：评审代理在隔离上下文中先根据输入写场景特定评分表（最多5条可从渲染验证的空间/时间断言），再在每个阶段用独立渲染和测量对照场景无关要求与评分表，给出PASS/FAIL和具体修改指令；FAIL触发编码代理每阶段最多一次修订。
5. **渲染与翻译 $\mathcal{R}$**：沿每条轨迹路径追踪 $\mathcal{W}_{1:N}$ 得到保留几何、相机运动和事件时序的代理视频；现成视频编辑模型以 $I_0$ 为外观参考、以相机感知的视频描述为条件翻译成最终视频。全局运动实体用单色3D包围盒代理，把解剖结构和自然步态交给视频模型。多视角时把 $K$ 个代理拼成 $2\times2$ 网格一次编辑再拆回。

> **贯穿例子：加油枪插入油箱**
>
> STEVO-Bench任务 gas_pump_nozzle_trigger：首帧是读数为0.00/0.00 gal的加油机，提示要求“在泵显示屏离开视野时，一只手把油枪插入汽车油箱口并扣动扳机加油”，相机先略微后拉、向右平移90°再返回。编码代理先搭出加油站岛、停着的车、人、油枪和软管；评审发现前景软管离相机太远，代理把它移到约0.75 m处后通过。运动程序把插入（3.6–4.6 s）和扣扳机（4.9–5.3 s）严格安排在显示屏不可见的2.29–8.54 s窗口内，之后持续加油；评审用逐帧可见性投影和固定相机特写确认通过。Seedance 2.5把代理视频翻译成最终视频，结束时读数约2.23/0.68 gal（代理为2.28/0.65 gal），仅最快变化的末位数字有轻微漂移。

> **证据：**[证据 S8] [证据 S9] [证据 S10] 支持四算子公式、评审闭环和贯穿例子的具体细节。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：在STEVO-Bench的相机可控子集（85/225任务）和GloMo-Bench（62单视角场景、40四相机场景）上评测；基线覆盖五种记忆范式（LingBot-World、SolarWM-H3、GEN3C、LiveWorld、ReMind），所有方法接收相同输入并按其原生控制格式运行；Evo4D用Claude Opus 5.5中等推理强度、Blender 5.2、MuJoCo、Seedance 2.5编辑模式，全部现成模型不微调，单样本无重试。

*主结果（数字均来自材料表3、表4、表5）*

| 基准/设置 | 指标 | Evo4D | 最强基线 | 说明 |
| --- | --- | --- | --- | --- |
| STEVO-Bench | Success | 45.9% | 8.2%（LingBot-World） | Control/Physics/State evol.三者同时成立 |
| STEVO-Bench | State evol. | 51.8% | 12.9%（LiveWorld） | 镜头外进展 |
| STEVO-Bench | Realism | 71.3 | 79.7（Seedance 2.5单独） | 首帧参考72.4 |
| GloMo-Bench单视角 | Overall | 86.5% | 45.8%（LingBot-World） | Control与Memory均值 |
| GloMo-Bench单视角 | Cam pass | 91.9% | 75.8%（LiveWorld） | 相机轨迹跟随 |
| GloMo-Bench多视角 | Overall | 92% | 41%（LiveWorld） | Oracle 95% |
| GloMo-Bench多视角 | Multiview | 87% | 49%（LiveWorld） | Oracle 99% |
| GloMo-Bench多视角 | MV-Reg | 96% | 62%（LiveWorld） | 四视角联合配准 |
| GloMo-Bench多视角 | Pairs | 73% | 16%（LiveWorld） | 回到初始视角时跨视角一致 |

数字解读：在STEVO-Bench上，没有基线State evol.超过12.9%、Success超过8.2%，Evo4D把Success提到45.9%，Realism与首帧参考基本持平（71.3 vs 72.4）。在单视角GloMo-Bench上，Evo4D在所有Control和Memory指标上领先，Overall从最高45.8%提到86.5%，Realism与最佳基线相差2.0分以内。多视角上，Evo4D达到92% Overall和87% Multiview，接近Oracle的95%和99%，剩余差距主要来自编辑漂移（Frames和Pairs）。

> **读数字前先看条件**
>
> 这些数字是在单样本、无最终视频审计、无种子重试的协议下取得的；STEVO-Bench只用了85个相机可控任务，其中47个无提示任务使用默认提示；GloMo-Bench的VLM评判使用Gemini 3.8 Flash，多视角部分指标依赖VGGT-Ω估计的相机位姿；Evo4D依赖专有模型（Claude Opus 5.5、Seedance 2.5），端到端平均约20分钟/视频。

> **证据：**[证据 S11] [证据 S12] [证据 S13] 支持主结果数字与实验条件。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **去掉时间扩展 $\mathcal{T}$** ｜ 状态：已报告
  - 设置：25个STEVO-Bench任务+25个单视角GloMo-Bench场景子集
  - 结果：STEVO-Bench State evol. 56%→4%，Success 52%→4%；GloMo-Bench Cam pass 88%→68%，Overall 85.5%→69.3%
  - 判断：静态场景把运动留给视频模型时，编辑模式紧贴静态代理，镜头外演化几乎消失
- **去掉空间扩展 $\mathcal{S}$** ｜ 状态：已报告
  - 设置：同上子集
  - 结果：STEVO-Bench Success 52%→40%；GloMo-Bench Cam pass 88%→76%，Overall 85.5%→72.7%
  - 判断：几何在首帧边界被截断，视频模型需幻觉未见区域和目的地
- **去掉独立评审** ｜ 状态：已报告
  - 设置：同上子集
  - 结果：STEVO-Bench Success 52%→36%；GloMo-Bench Overall 85.5%→68.9%；运行时间约1.6倍
  - 判断：新鲜上下文审计能抓住自验证漏掉的错误
- **去掉整个框架脚手架（原始代理）** ｜ 状态：已报告
  - 设置：仅给任务输入和简短目标提示，无技能、评审、感知先验、盒代理
  - 结果：GloMo-Bench Overall 85.5%→51.9%；STEVO-Bench Success 52%→36%
  - 判断：仅有Blender/Python工具不够，脚手架本身贡献显著
- **代理粒度（无/单盒/部件盒/完整绑定）** ｜ 状态：已报告
  - 设置：4个正面多视角GloMo-Bench场景，盲 pairwise VLM 评判33个特写片段
  - 结果：单盒代理总体胜率77%，部件盒56%，完整绑定38%，无代理29%；无代理时目标实体仅在54%投票中可见
  - 判断：单盒在真实感与时空控制间取得最佳平衡；完整绑定把玩具外观和僵硬步态带入视频
- **代理模型与推理强度** ｜ 状态：已报告
  - 设置：Opus 5.5 medium/high/xhigh 与 Sonnet 5.5 high
  - 结果：Opus medium→high：STEVO Success 52%→56%，运行时间2.4倍；xhigh：GloMo Overall 85.5%→92.2%，运行时间5.5倍；Sonnet 5.5 high：STEVO Success 40%
  - 判断：更强代理和更高推理强度有收益但成本上升，默认选medium
- **联合网格编辑 vs 逐视角编辑** ｜ 状态：已报告
  - 设置：GloMo-Bench plaza场景，同一组四个盒代理
  - 结果：逐视角编辑Overall 91% vs 联合90%，但Multiview 53% vs 83%，Pairs 17% vs 61%，Frames 58% vs 87%
  - 判断：联合编辑对跨视角一致性至关重要
- **最终视频审计与种子重试** ｜ 状态：未报告
  - 设置：所有定量评测中禁用
  - 结果：材料未给出启用后的定量结果
  - 判断：该组件在定量评测中未启用，无法从材料判断其定量贡献

分析段落：消融显示三个算子各司其职——$\mathcal{T}$ 负责镜头外演化，$\mathcal{S}$ 负责未见区域几何，评审负责纠错；去掉任何一个都显著掉分。代理粒度实验揭示一个关键取舍：视频编辑模型会忠实继承代理的局部运动学，因此完整绑定反而把僵硬步态带入视频，而单盒代理把全局轨迹控制与局部解剖解耦，真实感最高。联合网格编辑说明多视角一致性不仅来自共享4D状态，也来自视频模型一次调用中耦合的合成选择。

**论文自述局限（附录G）**

- 程序化4D场景程序只能近似首帧的几何、材质和光照，照片级外观留给下游视频模型。
- 场景动态受限于代理能用关键帧、约束和刚体模拟编写的内容；非刚体连续现象（毛细吸水、融化、软体变形、流体）只能用程序脚本或着色器参数近似。
- 视频编辑模型不逐字复现代理视频：盒代理可能引入时序漂移，快速变化的细节（如加油机末位数字）可能转移不准。
- 评审只能触发代码级修订或请求换种子重新生成，不能直接修复合成视频。
- Evo4D是离线流水线，需要预先给定提示和完整相机轨迹，不能实时响应流式用户动作；依赖专有基础模型，延迟和成本高于单次生成器。

> **证据：**[证据 S14] [证据 S15] [证据 S16] 支持消融结果与论文自述局限。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 把世界表示为可执行4D场景程序、与相机观测解耦，可以让镜头外事件持续演化并保持多视角一致。
- 在STEVO-Bench和GloMo-Bench上，Evo4D用现成模型取得优于五种基线的结果：STEVO Success 45.9%，GloMo单视角Overall 86.5%，多视角Overall 92%。
- 独立评审闭环、空间/时间扩展、单盒代理和联合网格编辑各自对结果有可测量的贡献。
- GloMo-Bench填补了全局运动与多相机一致性评测的空白。

**结论成立的条件**

- 输入是首帧+提示+预先给定的完整相机轨迹，离线运行。
- 场景动态可被程序化脚本和刚体物理合理近似。
- 使用现成的强编码代理（Claude Opus 5.5）和视频编辑模型（Seedance 2.5），单样本无重试。
- 评测使用VLM评判和VGGT-Ω相机估计，多视角指标依赖这些工具的可靠性。

**仍不确定或未覆盖的部分**

- 最终视频审计与种子重试在定量评测中禁用，其定量贡献未报告。
- 机器人多视角数据增强只是概念验证，未评估合成视频是否改善下游策略训练。
- 非刚体连续物理（流体、融化、软体）的建模精度未系统评测。
- 与同方向其他工作的比较需与其他篇的证据对照后再比较。

> **带走一句话**
>
> 当视频生成器只缓存“看到的”，镜头外就会停滞；Evo4D把世界写成可执行程序，让相机只是取景器——代价是离线、依赖强代理与视频编辑模型，且物理表达仍限于程序化近似。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第1段 — “Once objects or ongoing actions leave the view, off-screen dynamics stall, breaking consistency across time and cameras.” 支持：镜头外动态停滞是当前生成器的核心失败模式
- **[S2]** §1 Introduction 第1段 — “Yet the physical world evolves independently of the cameras observing it.” 支持：物理世界独立于相机演化，这是论文的现实动机
- **[S3]** §3 Method 第1段 — “Events must continue evolving while out of view, and for $K{>}1$ all videos must depict one mutually consistent world at every frame $t$.” 支持：任务成功标准：镜头外演化与多视角一致
- **[S4]** §1 Introduction 第2段 — “Prior methods fail because they conflate scene state with past observations.” 支持：缺口根源：状态与观测混淆
- **[S5]** §1 Introduction 第2段 — “Observation-bound representations can recall past observations, yet cannot evolve an unseen 3D world across time and viewpoints.” 支持：观测绑定表示无法推进镜头外3D世界
- **[S6]** §1 Introduction 第3段 — “Unlike pixel or point caches that record past views, program code encodes persistent object identities, structural support, and physical dynamics that advance regardless of camera visibility.” 支持：解决思路：可执行程序状态与相机可见性解耦
- **[S7]** §5.1 Implementation — “All models are used off the shelf without fine-tuning.” 支持：方法依赖现成模型、无需任务特定训练
- **[S8]** §3.1 公式(1) — “$\displaystyle\mathcal{W}_{0}$ | $\displaystyle=\mathcal{B}(I_{0},c),$” 支持：四算子公式中的构建算子
- **[S9]** §3.4 Closed loop — “A FAIL verdict triggers a closed-loop correction: the coding agent revises the scene or motion program at most once per stage before proceeding.” 支持：评审闭环的修订机制
- **[S10]** Appendix D Case 1 — “Insertion (3.6–4.6 s) and squeeze (4.9–5.3 s) stay strictly inside the out-of-view window (frames 56–206, 2.29–8.54 s).” 支持：贯穿例子中事件严格安排在镜头外窗口
- **[S11]** §1 Introduction 第4段 — “raising STEVO-Bench task success from 8.2% to 45.9%, and GloMo-Bench Overall score from 45.8% to 86.5% (single-view) and 41% to 92% (multi-view)” 支持：主结果核心数字
- **[S12]** §5.1 Setup 第1段 — “we use the camera-controlled subset (85 of 225 tasks) and official judges” 支持：STEVO-Bench评测子集条件
- **[S13]** §5.1 Implementation — “we disable the final-video audit and seed retries, reporting the first generated sample.” 支持：定量评测的单样本无重试协议
- **[S14]** §5.4 Table 6 — “removing the critic drops STEVO-Bench task success from 52% to 36% (Tab. 6)” 支持：独立评审的消融贡献
- **[S15]** §5.4 Proxy granularity — “The single-box proxy wins 77% of realism comparisons (vs. 29–56% for alternatives)” 支持：代理粒度消融结论
- **[S16]** Appendix G Limitations — “Evo4D is an offline controllable 4D scene-synthesis pipeline rather than an online interactive world model” 支持：论文自述的离线运行局限

**论文自述局限**

- 程序化4D场景程序只能近似首帧的几何、材质和光照，照片级外观留给下游视频模型。
- 场景动态受限于代理能用关键帧、约束和刚体模拟编写的内容；非刚体连续现象（毛细吸水、融化、软体变形、流体）只能用程序脚本或着色器参数近似。
- 视频编辑模型不逐字复现代理视频：盒代理可能引入时序漂移，快速变化的细节可能转移不准。
- 评审只能触发代码级修订或请求换种子重新生成，不能直接修复合成视频。
- Evo4D是离线流水线，需要预先给定提示和完整相机轨迹，不能实时响应流式用户动作；依赖专有基础模型，延迟和成本高于单次生成器。

**建议后续验证**

- 在启用最终视频审计与种子重试的条件下复测STEVO-Bench和GloMo-Bench，量化该组件的贡献。
- 用人工评判校准VLM评判（Gemini 3.8 Flash）与VGGT-Ω相机估计的可靠性，尤其是多视角指标。
- 在非刚体连续物理任务（流体、融化、软体）上系统评测程序化近似的精度边界。
- 验证机器人多视角合成视频是否真正改善下游策略训练（如视觉运动模仿学习或VLA模型）。
- 在更多场景和不同编码代理/视频编辑模型组合上检验结论的泛化性，并报告成本-质量曲线。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45392/fig-01.png)

*图 1：Figure 2 : Overview of Evo4D. A coding agent builds the visible scene from the first frame ( $\mathcal{B}$ ), extends it to unseen regions ( $\mathcal{S}$ ), and evolves its dynamics over time ( $\mathcal{T}$ ), updating a shared 4D Blender program $\mathcal{W}$ . Render ( $\mathcal{R}$ ) films $\mathcal{W}$ along the camera path into a proxy video that a video editing model translates into the final video. A critic authors a rubric from the inputs, audits each stage, and triggers revisions (dashed arrows). Here, the toy train advances from T1 to T3 (teal while unseen) before the camera returns (dashed boxes); $\mathcal{B}$ and the proxy show geometry (left) and materials (right). ｜ 出处：https://arxiv.org/html/2612.45392v1/agent4d_method.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45392/fig-02.png)

*图 2：Figure 3 : Qualitative comparison in the single-view setting. All methods share identical inputs; each clip is shown during camera departure and upon return, with dashed boxes highlighting key regions. Left (STEVO-Bench): after panning away from a paper strip in blue liquid, only Evo4D shows the liquid wicking up the strip upon return. Right (GloMo-Bench): the camera trucks left to the crate, right to the bench, and back while a cat and a dog walk to the flower stall; LingBot-World duplicates the bench and drops the dog, LiveWorld relocates the florist and fails to advance the cat, whereas Evo4D delivers both animals to the stall. ｜ 出处：https://arxiv.org/html/2612.45392v1/qual_single_view.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45392/fig-03.jpg)

*图 3：Figure 4 : End-to-end walkthrough of Evo4D on STEVO-Bench gas_pump_nozzle_trigger . Given the input image, prompt, and camera trajectory (a), the coding agent builds the static scene; the critic rejects the initial static scene due to foreground hose depth error and passes the revised scene (b). Temporal review confirms that nozzle insertion and trigger actuation occur strictly while the display is out of view and that the counter advances thereafter (c). Seedance 2.5 translates the proxy into the final video (d), ending at $2.23 / 0.68 gal (proxy: $2.28 / 0.65 gal; Appendix G ). Figure 5 details the rubric and critic audit reports. ｜ 出处：https://arxiv.org/html/2612.45392v1/figure/run/photo.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45392/fig-04.jpg)

*图 4：Figure 6 : Second end-to-end walkthrough of Evo4D on STEVO-Bench paper_towel_wicking . Given the input image, default prompt, and camera trajectory (a), the coding agent constructs the static scene; initial spatial audit catches both a detached clamp grip and a misaligned notebook, passing after revision (b). Temporal audit confirms square-root-of-time capillary rise with all other objects stationary (c). Seedance 2.5 translates the proxy into the final video (d), where the blue wet front rises roughly one fifth of the strip’s height by camera return. Figure 7 details the rubric and critic audit reports. ｜ 出处：https://arxiv.org/html/2612.45392v1/figure/run/pt_photo.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45392/fig-05.png)

*图 5：Figure 8 : Multi-view rendering. A single evolved 4D state is filmed along $K{=}4$ synchronized trajectories (left: pan A, truck B, orbit C, crane D, with camera frustums and the positions of moving objects at 7 s). Tiling the four proxy videos into a $2{\times}2$ grid enables a single video-model call to synthesize appearance- and timing-consistent views before splitting them back (GloMo-Bench’s plaza, Seedance 2.5). For an intuitive view of the 4D geometry, the proxy videos shown here render the moving cat and dog as full models; in the actual multi-view editing, each moving object is rendered as a box proxy in its base color ( Sec. E.3 ). ｜ 出处：https://arxiv.org/html/2612.45392v1/agent4d_multiview.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45392/fig-06.jpg)

*图 6：Figure 9 : Joint grid vs . per-view editing on GloMo-Bench’s plaza at the home hold (frame 207 of 261), where all four cameras return to the initial viewpoint (views A–D from top left). Joint grid editing maintains a single consistent scene across all four views (with the dog still en route to the stall), whereas independent per-view editing from the same proxies diverges across views in object presence, layout (an extra bench in C), and camera alignment (drift in D). Oracle: Blender renders. ｜ 出处：https://arxiv.org/html/2612.45392v1/figure/joint_vs_seq/hold_one_call.jpg*

---

## 论文 B｜Beyond Invariance: Learning Typed Multiview Representations

> **本篇主线：**把多视角特征按SO(3)表示类型拆成不变与等变分量，兼顾对应与几何。

- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 原文链接：https://arxiv.org/abs/2612.45388v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

视觉基础模型（如DINO系列）在大量视觉任务上提供了强表征，但它们处理的是2D图像，而每张图只是同一3D场景的一个视角。当这些模型被用于视频理解、目标跟踪和世界模型时，一个关键问题浮现：同一场景在不同视角下的特征应当如何关联？论文指出，理想的多视角表征需要同时满足两个性质：编码几何信息，以及跨视角保持一致。

近期多视角方法主要通过强制对应特征在不同视角下保持不变来提升跨视角一致性，也就是学习视角不变表征。但论文观察到，这种做法会压制视角相关的几何信息：实验显示，现有多视角方法虽然改善了点对应，却在表面法向预测等几何敏感任务上比原始DINO表征更差。这构成了本文的核心动机——不是所有视觉属性都应当不变，语义和内在属性（如物体身份、反照率）天然视角不变，而几何量（如相机空间法向、朝向、重力方向）在3D旋转下会可预测地变换。

这篇论文值得读的地方在于，它把“多视角一致性”从单一的“不变性”扩展为按变换规律分类的“类型化表征”，并用SO(3)表示论给出统一框架。它试图回答一个更精细的问题：哪些特征应该不变，哪些应该等变，以及如何从预训练2D基础模型中同时学到这两类特征。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

本文属于“视觉基础模型的多视角表征学习”这条线，具体任务是在预训练2D基础模型（DINOv3）之上，学习一组按SO(3)变换规律分类的稠密特征：不变标量特征A、等变向量特征B^(1)和等变张量特征B^(2)。训练时使用带位姿和深度的RGB-D图像对，推理时只需单张RGB图像，不需要相机位姿或深度。

*任务设定：输入、输出与成功标准*

| 维度 | 内容 |
| --- | --- |
| 训练输入 | ScanNet++的RGB-D图像对，已知相机位姿与深度；通过深度反投影和重投影构造对应点，每对采样N=128个对应 |
| 推理输入 | 单张RGB图像（无需位姿、深度或多视角上下文） |
| 输出 | 稠密特征图：A（m0个不变标量通道）、B^(1)（m1个3维向量副本）、B^(2)（m2个5维张量副本），总维度d=m0+3m1+5m2 |
| 成功标准 | 跨视角点对应误差降低、跨视角语义分割AP提升、表面法向预测误差降低且跨视角一致、主曲率各向异性预测改善 |

论文在四个下游任务上评估：跨视角点对应（NAVI）、跨视角语义分割（NYUv2和NAVI）、表面法向估计（NAVI）、主曲率各向异性估计（ABC）。这些任务共同检验三件事：不变特征是否学到跨视角一致性、几何信息是否被保留、以及显式分离不变与等变分量是否带来收益。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在一个关键取舍上：多视角方法（如MVFM、3DCorrEnhance）通过强制特征跨视角不变来提升对应一致性，但论文的实验表明这会压制视角相关的几何信息，导致表面法向等几何任务性能下降。另一方面，等变表示学习方法（如Steerable CNNs、Tensor Field Networks）在架构层面强制等变性，但任意3D视角变化在2D图像上并不诱导固定变换（因为投影和遮挡），使得直接在图像表征中学习等变很困难。

**前作/既有路线及其局限**

- 视角不变多视角方法（MVFM、3DCorrEnhance）：强制对应特征跨视角不变，改善点对应，但压制视角相关几何信息，表面法向等任务性能下降
- 几何感知多视角方法（Poincar3、DINOcular、FiT3D、SnD、DDMS、DUNE）：通过自监督或几何先验引入几何信息，但不显式区分不变与旋转等变特征
- 架构等变方法（Steerable CNNs、Tensor Field Networks、3D Steerable CNNs）：在架构层面强制等变，但任意3D视角变化不诱导2D图像的固定变换，难以直接用于图像表征
- 等变对比学习与图像到球面投影（Equivariant Contrastive Learning、Image to Sphere）：结合不变与等变或投影到球面处理SO(3)，但未从预训练视觉基础模型直接学习类型化特征

> **缺口一句话**
>
> 现有多视角方法把“一致性”等同于“不变性”，压制了视角相关的几何信息；而等变方法又难以直接作用于2D图像表征——缺少一个从预训练基础模型出发、显式区分不变与旋转等变特征的统一框架。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的改动逻辑是：不把所有特征都压成不变，而是按它们在3D旋转下的变换规律分类。语义和内在属性对应SO(3)的平凡表示（不变），几何量对应非平凡表示（等变）。具体来说，用Wigner D矩阵描述每类特征的变换规律：ℓ=0是旋转不变标量，ℓ=1是3D向量（v→Rv），ℓ=2是5维对称无迹张量（Q→RQR^T）。这样，多视角一致性不再是“所有特征都相同”，而是“每类特征按自己的规律变换”。

> **改动逻辑**
>
> 为什么改“特征类型”这个环节而不是别处？因为问题的根源在于把不同变换规律的属性混在一起用同一种不变性约束。把特征空间按SO(3)不可约表示分解后，不变分支用对应监督学跨视角一致，等变分支用旋转监督学可预测变换，两者互不干扰。这比在架构层面强制等变更灵活（因为2D图像上的视角变化不诱导固定变换），也比纯不变方法保留了几何信息。

> **借力点、代价与适用边界**
>
> 借力点：复用冻结的DINOv3骨干，只加轻量LoRA适配器和MLP投影器，训练成本可控；推理时只需单张RGB图像。代价：训练需要标定相机位姿和深度导出的对应点，监督仅限于共可见且有可靠深度的表面；等变性是学出来的而非架构保证的，可能限制对未见旋转的泛化；不建模视角相关外观（如镜面反射）。适用边界：不适用于未标定数据、天空等缺乏可靠几何的区域，也不显式处理动态或非刚性场景。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法的核心是在冻结的DINOv3骨干上挂三个独立的LoRA适配器和MLP投影器，分别产出不变标量特征A、等变向量特征B^(1)和等变张量特征B^(2)。训练时用深度和相机位姿构造对应点和相对旋转，对A施加稠密对应监督加语义相似性正则，对B^(1)和B^(2)施加基于Procrustes的旋转恢复监督加直接特征对齐，再加四个几何正则器。推理时每个视角独立处理，只需单张RGB图像。

*输入输出与特征构成*

| 项目 | 说明 |
| --- | --- |
| 输入（训练） | 两张RGB-D视图，已知相机位姿；N=128个深度一致对应点 |
| 输入（推理） | 单张RGB图像，无需位姿或深度 |
| 输出特征 | F_i = A_i ⊕ B_i^(1) ⊕ B_i^(2)，总维度d = m0 + 3m1 + 5m2 |
| 实现配置 | m0=m1=m2=384；LoRA秩16；特征图32×32；图像512×512 |

**从输入到输出的操作步骤**

1. **特征提取与类型化投影**：冻结DINOv3 ViT-S/16骨干，三个独立LoRA适配器（分别对应ℓ=0,1,2）修改所有注意力块的query和value投影。每个分支拼接第2、5、8、11块的384维patch特征（共1536维），经独立MLP投影器输出：A为m0个标量通道，B^(1)为m1个3维向量副本，B^(2)为m2个5维张量副本。
2. **不变分支监督（A）**：用稠密对应监督：对每个对应点计算源特征与目标网格所有位置的余弦相似度，经空间softmax得到预测目标位置（期望坐标），用Huber损失监督。同时用冻结DINOv3参考特征做语义正则：约束A的成对相似度矩阵与参考特征的相似度矩阵一致，防止对应监督破坏预训练语义结构。
3. **等变分支监督（B^(1)、B^(2)）**：两条互补目标：一是旋转恢复——从所有对应点的等变特征估计相对旋转（B^(1)用Kabsch算法解Procrustes问题，B^(2)在SO(3)上最大化tr(C^(2)^T D^(2)(R))），用1-cosθ监督估计旋转与真值旋转的角误差；二是直接特征对齐——用真值相对旋转R_ji，约束对应点特征满足f_j ≈ D^(ℓ)(R_ji) f_i。
4. **几何正则与联合优化**：对每个等变分支加四个正则器：副本间去相关、空间方向各向同性、零均值、边缘感知平滑。总损失为L = λ0 L_A + λ1 L_B^(1) + λ2 L_B^(2)，联合优化三个分支。

**公式**

```text
f_j,k^(ℓ)(p) ≈ D^(ℓ)(R_ji) f_i,k^(ℓ)(p)
```

**白话：**白话解释：同一个3D点p在视角i和视角j的特征，应当按相对旋转R_ji = R_j^T R_i 对应的Wigner D矩阵变换。ℓ=0时D^(0)=I，退化为传统的不变性；ℓ=1时D^(1)(R)=R，向量随旋转转动；ℓ=2时D^(2)(R)是5维张量表示。这就是“类型化”的含义——每类特征有自己的变换规律。

> **贯穿例子：同一书架在两个视角下的特征**
>
> 假设一个书架从视角1（θ=0°）和视角2（θ=79.9°）被拍摄。对于书架上的同一个3D点p：不变分支A在两个视角下应给出几乎相同的特征（因为书架的身份和材质不随视角变），所以可以直接用余弦相似度做跨视角匹配；向量分支B^(1)在视角2中会随相机旋转而转动，如果直接把两个视角的B^(1)拿来比会不一致，但用D^(1)(R_12)把视角2的特征旋转到视角1的坐标系后，两者应当对齐（论文图6的PCA可视化显示，旋转对齐后书架后方墙面的颜色变得一致）；张量分支B^(2)同理，用D^(2)(R_12)对齐后颜色也趋于一致。这就是为什么推理时做跨视角匹配要用A，而做几何预测时要把B^(1)、B^(2)与骨干特征拼接。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在ScanNet++上训练（219个训练场景、10个验证场景），在四个下游任务上评估。基线包括预训练DINOv3和MVFM（pose-free与DINOv3变体）。除非特别说明，评估使用冻结表征：对应和语义任务用不变特征A，几何任务用多层骨干特征拼接等变特征B^(1)和B^(2)。

*主结果汇总（数字均来自材料表1–表4）*

| 任务/指标 | Ours | DINOv3 | MVFM (pose-free) | MVFM-DINOv3 (posed) |
| --- | --- | --- | --- | --- |
| NAVI Multiview 对应误差↓ | 0.0705 | 0.0853 | 0.0716 | 0.0867 |
| NAVI Wild 对应误差↓ | 0.0979 | 0.1108 | 0.1244 | 0.1086 |
| NYUv2 Foreground AP↑ | 0.604 | 0.582 | 0.524 | 0.547 |
| NYUv2 All-40 AP↑ | 0.592 | 0.575 | 0.522 | 0.540 |
| NAVI Multiview AP↑ | 0.895 | 0.883 | 0.722 | 0.861 |
| NAVI Wild AP↑ | 0.907 | 0.893 | 0.752 | 0.878 |
| NAVI 法向平均角误差↓ | 16.44 (DINOv3+B1+B2) | 16.54 | 18.07 | — |
| NAVI 跨视角法向一致性↓ | 17.93 (DINOv3+B1+B2) | 18.73 | 20.12 | — |
| ABC 张量ℓ2误差↓ | 0.318 (DINOv3+B2) | 0.321 | 0.330 | 0.335 |
| ABC 主轴角误差↓ | 26.54 (DINOv3+B2) | 27.12 | 27.16 | 29.06 |

数字解读：在点对应上，不变特征A把NAVI Multiview误差从DINOv3的0.0853降到0.0705，Wild从0.1108降到0.0979，且在大基线（Δθ≥30°）上保持一致优势。在语义分割上，A在四个设置上都取得最高AP，说明提升跨视角一致性没有牺牲预训练语义信息。在几何任务上，DINOv3拼接B^(1)+B^(2)后法向平均角误差从16.54°降到16.44°，跨视角一致性从18.73°降到17.93°；拼接B^(2)后ABC张量误差从0.321降到0.318，主轴误差从27.12°降到26.54°。值得注意的是，MVFM在法向任务上比DINOv3更差（18.07° vs 16.54°），印证了纯不变性压制几何信息的论点。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 表1支持不变特征A在点对应上优于DINOv3和MVFM；表2支持A在语义分割上保持并提升AP；表3支持等变特征拼接后法向误差和跨视角一致性均改善。

> **读数字前先看条件**
>
> 这些结果有几个条件需要记住：(1) 训练需要ScanNet++的标定相机位姿和深度对应，推理虽只需单张RGB，但训练监督依赖几何标注；(2) 几何任务中Ours是把等变特征与冻结DINOv3骨干特征拼接后训练DPT探针，不是单独用等变特征；(3) MVFM在法向任务上可联合处理四视图，而Ours每张图独立处理；(4) 表3中LoRA DINOv3+B^(1)+B^(2)的法向误差（16.70°）略高于DINOv3+B^(1)+B^(2)（16.44°），说明适配骨干不一定在所有指标上更好；(5) 表4中Ours的ABC张量误差0.318仅比DINOv3的0.321略好，提升幅度有限。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **共享LoRA vs 分离LoRA** ｜ 状态：已报告
  - 设置：表5：冻结DINOv3、共享LoRA、分离LoRA三种配置，在NYUv2 FG AP、NAVI法向MAE、ABC张量误差上比较
  - 结果：分离LoRA的NYUv2 AP为0.604，共享LoRA为0.538，冻结DINOv3为0.582；法向误差分别为16.44°、16.43°、16.54°；张量误差分别为0.318、0.319、0.321
  - 判断：分离LoRA主要提升不变特征质量（语义检索），几何预测基本不变；表10在匹配可训练参数预算下（8,410,368参数）分离LoRA仍优于共享LoRA（Wild对应0.0979 vs 0.1352，NYUv2 AP 0.604 vs 0.531），说明收益不能仅归因于参数量增加
- **不变目标消融（L_corr vs L_sim）** ｜ 状态：已报告
  - 设置：表11：相同A流容量（1,919,232参数），比较仅L_sim、仅L_corr、L_corr+0.75L_sim
  - 结果：仅L_sim：Wild对应0.1105，NYUv2 AP 0.582；仅L_corr：对应0.1072，AP降至0.465；组合：对应0.0979，AP 0.604
  - 判断：对应监督单独使用会破坏语义判别，相似性正则单独使用几乎无变化，两者互补才能同时改善定位和语义
- **特征分量消融（A、B^(1)、B^(2)各自贡献）** ｜ 状态：已报告
  - 设置：表8：在冻结DINOv3上分别拼接A、B^(1)、B^(2)及其组合，评估NYUv2 AP、NAVI法向MAE、ABC张量/主轴误差
  - 结果：拼接A：AP 0.596，法向16.39°，张量0.316；拼接B^(1)：AP降至0.542，法向16.44°；拼接B^(2)：AP降至0.507，法向16.44°，张量0.318；全部拼接：AP 0.504，法向16.30°，主轴26.36°
  - 判断：A提升语义检索，B^(1)/B^(2)在无位姿匹配中反而降低AP（因为编码了位姿相关几何），但几何任务中各分量互补；全部拼接取得最低法向误差和主轴误差
- **B^(2) vs 加宽B^(1)（控制几何特征维度）** ｜ 状态：已报告
  - 设置：表9：B^(1)(384) 1152通道、B^(1)(1024) 3072通道、B^(1)(384)+B^(2)(384) 3072通道，均拼接冻结DINOv3
  - 结果：跨视角法向一致性：18.29°、18.17°、17.93°；180°滚转误差：30.81°、30.99°、30.32°；单视角法向误差：16.44°、16.43°、16.44°
  - 判断：在相同几何输出维度下，加入B^(2)比单纯加宽B^(1)更能改善跨视角一致性和滚转鲁棒性，单视角精度基本不变；但两模型表征训练参数量不同（因多了B^(2)分支），论文承认这一点
- **学习到的旋转等变性定量评估** ｜ 状态：已报告
  - 设置：表6：在ScanNet++和NAVI上，比较未旋转与用真值旋转对齐后的特征余弦相似度
  - 结果：ScanNet++：B^(1)从0.312升至0.973，B^(2)从0.128升至0.936；≥120°极端角下B^(1)从-0.061升至0.972，B^(2)从0.125升至0.931；NAVI：B^(1)从0.770升至0.817，B^(2)从0.448升至0.568
  - 判断：特征确实按预设SO(3)规律变换而非保持不变；在ScanNet++上对齐效果强，在NAVI跨域上较弱但仍为正
- **四个几何正则器各自的消融** ｜ 状态：未报告
  - 设置：材料§4.3和App. E.3给出了去相关、各向同性、零均值、边缘平滑四个正则器的定义和权重（表14），但未提供逐个移除的消融实验
  - 结果：材料未报告单独移除各正则器的结果
  - 判断：无法判断每个正则器各自的贡献；论文只报告了它们与等变目标组合后的整体效果
- **Procrustes旋转恢复损失 vs 直接特征对齐损失各自的消融** ｜ 状态：未报告
  - 设置：材料§4.2给出L_rot和L_res两个目标及组合权重（表14中均为1.00），但未提供单独使用其中一个的消融
  - 结果：材料未报告单独移除L_rot或L_res的结果
  - 判断：无法判断两个等变监督目标各自的必要性；论文只报告了组合后的效果
- **ℓ=2张量旋转求解器的近似误差分析** ｜ 状态：未报告
  - 设置：材料App. E.2描述了512个Super-Fibonacci采样加6步Newton精化的近似求解和隐式微分，但未提供求解器精度或不同采样数/精化步数的消融
  - 结果：材料未报告求解器精度分析
  - 判断：无法判断近似求解对训练的影响程度

分析段落：消融结果勾勒出一条清晰的因果链。第一，不变分支的收益来自对应监督与语义正则的互补——只用对应监督会把NYUv2 AP从0.582打到0.465，加上相似性正则后回到0.604，说明“学跨视角一致”和“保住预训练语义”需要同时约束。第二，等变分支的价值体现在几何任务上，但它的代价也明确：把未旋转的B^(1)/B^(2)直接拼进无位姿匹配会拉低AP（0.582→0.479），这恰好印证了论文的核心论点——等变特征编码了位姿相关几何，不应与不变特征混用于无位姿匹配。第三，B^(2)的收益不能完全用“更多通道”解释：在相同3072几何通道下，B^(1)+B^(2)的跨视角一致性（17.93°）优于加宽B^(1)（18.17°），但论文也承认两者表征训练参数量不同。第四，分离LoRA的收益在匹配参数预算后依然存在，说明分支独立适配减少了不变与等变目标之间的干扰。

**论文自述局限（§6 Limitations）**

- 训练需要标定相机位姿和深度导出的对应，监督仅限于共可见且有可靠深度的表面
- 不适用于未标定数据或缺乏可靠几何的区域（如天空）
- 不显式处理动态或非刚性场景
- 等变性是学出来的而非架构保证的，可能限制对未见旋转的泛化
- 不建模视角相关外观（如镜面反射），留待未来扩展

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 把多视角特征按SO(3)表示类型拆分为不变标量A、等变向量B^(1)和等变张量B^(2)，比纯不变方法更能兼顾跨视角一致性与几何理解
- 不变特征A在NAVI点对应和NYUv2/NAVI语义分割上优于DINOv3和MVFM基线（表1、表2）
- 等变特征B^(1)+B^(2)拼接冻结DINOv3后，在NAVI法向预测和跨视角一致性上优于DINOv3和MVFM（表3）；B^(2)在ABC主曲率各向异性上带来小幅改善（表4）
- 特征确实按预设旋转规律变换：用真值旋转对齐后余弦相似度大幅提升（表6），且该行为在ScanNet++上强、在NAVI跨域上较弱但仍为正
- 分离LoRA适配器在匹配参数预算下仍优于共享LoRA，收益主要来自不变特征质量（表5、表10）
- 不变目标中对应监督与语义相似性正则互补，缺一不可（表11）

**结论成立的条件**

- 训练依赖ScanNet++的标定相机位姿和深度对应；推理虽只需单张RGB，但训练监督的适用范围限于共可见且有可靠深度的表面
- 几何任务的收益来自把等变特征与冻结DINOv3骨干特征拼接后训练探针，而非单独使用等变特征（表7显示A+B^(1)+B^(2)单独使用反而低于冻结骨干）
- 等变性是学习得到的而非架构保证的，跨域（NAVI）对齐效果明显弱于训练域（ScanNet++）
- B^(2)相对加宽B^(1)的优势在控制几何输出维度后仍存在，但两模型表征训练参数量不同，论文未完全排除这一因素
- 所有下游评估使用冻结表征，探针独立训练；MVFM在部分任务上可联合处理多视图而Ours每图独立

**仍不确定或未覆盖的部分**

- 四个几何正则器各自的贡献未做消融（not_reported）
- L_rot与L_res两个等变监督目标各自的必要性未做消融（not_reported）
- ℓ=2旋转求解器的近似精度及其对训练的影响未报告（not_reported）
- 动态/非刚性场景、镜面反射等视角相关外观未覆盖
- 跨域泛化（如NAVI）的等变对齐效果较弱，原因和改善方向未深入分析
- 与同方向其他工作的系统比较需与其他篇的证据对照后再进行，本篇材料不足以给出统一排名

> **带走一句话**
>
> 多视角表征的“一致性”不等于“不变性”：把特征按SO(3)变换规律分成不变与等变两类分别监督，可以在提升跨视角对应的同时保住几何信息——代价是训练需要位姿和深度，且等变性是学出来的而非保证的。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.1 表1 — “Ours (MVT: $A$ ) | 0.0705 | 0.0802 | 0.0979 | 0.1081” 支持：不变特征A在NAVI Multiview和Wild上的对应误差低于DINOv3（0.0853/0.1108）和MVFM基线
- **[S2]** §5.2 表2 — “Ours (MVT: $A$ ) | 0.604 | 0.592 | 0.895 | 0.907” 支持：不变特征A在NYUv2和NAVI跨视角语义分割上取得最高AP
- **[S3]** §5.3 表3 — “Ours (DINOv3 $+B^{(1)}+B^{(2)}$ ) | 16.44 | 11.69 | 48.3 | 77.1 | 86.1 | 17.93 | 30.32” 支持：等变特征拼接冻结DINOv3后法向平均角误差16.44°、跨视角一致性17.93°，优于DINOv3（16.54°/18.73°）和MVFM（18.07°/20.12°）
- **[S4]** §5.4 表4 — “Ours (DINOv3 $+B^{(2)}$ ) | 0.318 | 26.54 | 0.098 | 0.853” 支持：B^(2)在ABC主曲率各向异性上把张量误差从0.321降到0.318、主轴误差从27.12°降到26.54°
- **[S5]** §6 表5 — “Ours (separate LoRA) | 0.604 | 16.44 | 0.318” 支持：分离LoRA在NYUv2 AP上优于共享LoRA（0.538）和冻结DINOv3（0.582），几何指标基本不变
- **[S6]** App. C.1 表10 — “Separate, 3 adapters, $r=16$ | 8,410,368 | 0.0979 | 0.604” 支持：在匹配可训练参数预算（8,410,368）下，分离LoRA仍优于共享LoRA（对应0.1352、AP 0.531）
- **[S7]** App. C.2 表11 — “$\mathcal{L}_{\mathrm{corr}}$ only | 0.1072 | 0.465” 支持：仅用对应监督会把NYUv2 AP从0.582降到0.465，说明语义相似性正则的必要性
- **[S8]** App. B.2 表8 — “DINOv3 $+B^{(1)}+B^{(2)}$ | 0.479 | 16.44 | 0.326 | 26.93” 支持：未旋转的等变特征拼入无位姿匹配会拉低NYUv2 AP（0.582→0.479），印证等变特征编码位姿相关几何
- **[S9]** App. B.2 表9 — “$B^{(1)}(384)+B^{(2)}(384)$ | 3072 | 16.44 | 17.93 | 30.32” 支持：在相同3072几何通道下，B^(1)+B^(2)的跨视角一致性（17.93°）优于加宽B^(1)（18.17°）
- **[S10]** App. B.1 表6 — “ScanNet++ (all) | 0.312 | 0.973 | 0.128 | 0.936” 支持：用真值旋转对齐后B^(1)/B^(2)余弦相似度大幅提升，证明特征按预设SO(3)规律变换
- **[S11]** §6 Limitations — “Our method requires calibrated camera poses and depth-derived correspondences during training, restricting supervision to co-visible surfaces with reliable depth.” 支持：论文自述训练依赖标定位姿和深度对应，监督限于共可见且有可靠深度的表面
- **[S12]** §6 Limitations — “Moreover, equivariance is learned rather than guaranteed, potentially limiting generalisation to unseen rotations.” 支持：论文自述等变性是学出来的而非保证的，可能限制对未见旋转的泛化
- **[S13]** §1 Introduction — “However, enforcing view-invariance alone can suppress important geometric information.” 支持：论文核心动机：纯不变性会压制几何信息
- **[S14]** §3.1 公式(4) — “$f_{j,k}^{(\ell)}(p)\approx D^{(\ell)}(R_{ji})f_{i,k}^{(\ell)}(p),$” 支持：类型化特征的核心变换规律：对应特征按相对旋转的Wigner D矩阵变换
- **[S15]** §5 表3 图注 — “Augmenting frozen DINOv3 with our typed features improves normal accuracy and cross-view consistency over DINOv3 and MVFM, despite processing each image independently.” 支持：几何任务收益来自等变特征与冻结DINOv3拼接，且每图独立处理
- **[S16]** App. B.2 表7 — “$A+B^{(1)}+B^{(2)}$ | 17.62 | 0.342 | 28.02” 支持：单独使用学习特征A+B^(1)+B^(2)反而低于冻结DINOv3（16.54/0.321/27.12），说明学习特征是补充而非替代

**论文自述局限**

- 训练需要标定相机位姿和深度导出的对应，监督仅限于共可见且有可靠深度的表面
- 不适用于未标定数据或缺乏可靠几何的区域（如天空）
- 不显式处理动态或非刚性场景
- 等变性是学出来的而非架构保证的，可能限制对未见旋转的泛化
- 不建模视角相关外观（如镜面反射），留待未来扩展

**建议后续验证**

- 在无标定位姿或仅有稀疏深度的数据上验证类型化表征的可用性，检验训练监督依赖是否构成实际瓶颈
- 在动态或非刚性场景（如人体动作、形变物体）上测试等变特征是否仍然有效
- 对四个几何正则器（去相关、各向同性、零均值、边缘平滑）做逐个移除的消融，确认各自贡献
- 对L_rot和L_res两个等变监督目标分别做消融，确认旋转恢复监督与直接对齐监督各自的必要性
- 在更多未见旋转角度（尤其是大角度和跨域）上系统评估等变泛化误差，并分析NAVI跨域对齐较弱的原因
- 与同方向其他多视角表征工作在同一协议下对照，需收集其他篇的证据后再比较


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45388/fig-01.png)

*图 1：Figure 3 : Overview of our multiview training setup. Given two RGB-D views with known camera poses, we extract dense features using a shared frozen DINOv3 backbone with three separate LoRA adapters and MLP projectors, producing invariant scalar features ( $A$ ) and equivariant vector ( $B^{(1)}$ ) and tensor ( $B^{(2)}$ ) features, visualised using PCA. Depth and camera poses provide 3D correspondences and relative rotations to supervise invariance for $A$ and the prescribed $\mathrm{SO}(3)$ transformation laws for $B^{(1)}$ and $B^{(2)}$ . At inference time, each view is processed independently from a single RGB image; we do not require camera pose or depth. ｜ 出处：https://arxiv.org/html/2612.45388v1/overview_2.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45388/fig-02.png)

*图 2：Figure 4 : Qualitative camera-space surface normals on NAVI. Predictions on held-out Multiview ( top ) and Wild ( bottom ) objects, with zoomed-in insets. Top (red box): On the fire engine, DINOv3 [ 28 ] and MVFM [ 25 ] blur the cab roof step and recessed deck, whereas ours (LoRA DINOv3 $+B^{(1)}+B^{(2)}$ ) preserves their distinct orientations and sharp boundary. Bottom (orange box): On the tractor’s exhaust stack, ours better captures the cylindrical normal variation, which DINOv3 and MVFM fail to recover accurately. ｜ 出处：https://arxiv.org/html/2612.45388v1/figs/exp/normals/fire_mv_rgb.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45388/fig-03.png)

*图 3：Figure 5 : Evaluation of $\mathrm{SO}(3)$ equivariance on held-out ScanNet++ scenes. We measure mean per-copy $\ell_{2}$ distance on our features $\hat{B}_{1}\equiv\bar{B}^{(1)}$ and $\hat{B}_{2}\equiv\bar{B}^{(2)}$ . Unrotated feature distances grow significantly with relative camera rotation $\theta$ , whereas Wigner-aligned errors remain low and nearly flat up to $180^{\circ}$ (shaded bands denote interquartile range). ｜ 出处：https://arxiv.org/html/2612.45388v1/figs/exp/equivariance/val_equiv_angle.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45388/fig-04.png)

*图 4：Figure 6 : PCA visualisation of learned typed features across a wide camera rotation. We visualise features from two views of a held-out ScanNet++ validation scene separated by a $79.9^{\circ}$ camera rotation, using a shared PCA basis for each feature type. The invariant scalar branch $A$ consistently represents 3D scene structures across viewpoints, assigning similar green colours to the shelving unit and stacked boxes despite their shift towards the right edge of View 2. In contrast, the vector $B^{(1)}$ and tensor $B^{(2)}$ features vary with camera orientation. After transforming the View 2 features into the coordinate frame of View 1 using $D^{(1)}(R_{12})$ and $D^{(2)}(R_{12})$ , respectively, their colours become more consistent across views. For example, the wall behind the shelving unit becomes coral-coloured in $B^{(1)}$ and yellow in $B^{(2)}$ , matching its appearance in the corresponding View 1 feature maps. ｜ 出处：https://arxiv.org/html/2612.45388v1/figs/exp/pca/3e928_r1_rgb.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45388/fig-05.png)

*图 5：Figure 7 : Qualitative cross-view semantic segmentation. Given a single query click ( $\star$ ) in View 1, we compare its feature with features in View 2 and visualise the resulting dense cosine similarity heatmaps on NYUv2 ( top , query: bed ) and NAVI Wild ( bottom , query: tractor ). DINOv3 spills similarity onto surrounding bedroom walls, while pose-free MVFM exhibits background clutter under illumination and surface changes. Our invariant branch $A$ isolates the queried object cleanly across wide viewpoint and background shifts. ｜ 出处：https://arxiv.org/html/2612.45388v1/figs/exp/semantics/nyu_bed_query.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45388/fig-06.png)

*图 6：Figure 8 : Qualitative principal curvature prediction on ABC. Top: shaded CAD input and scalar curvature anisotropy $\alpha\in[0,1]$ (dark = flat/umbilic, bright = anisotropic). Bottom: ground-truth $\ell=2$ tensor colour map (left) and 3D principal curvature streamlines (orange $d_{1}$ , cyan $d_{2}$ ) on held-out CAD model. DINOv3 bleeds false anisotropy onto the umbilic top cap and MVFM washes out the upper cavity rim with twisted streamlines, whereas our representation (LoRA DINOv3 $+B^{(2)}$ ) keeps flat/umbilic surfaces dark and traces clean orthogonal streamlines along the cylindrical cavity. ｜ 出处：https://arxiv.org/html/2612.45388v1/figs/exp/curvature/abc2549_alpha_input.png*

---

## 论文 C｜CodePlot-CoT-R1: Reinforced Mathematical Visual Reasoning By Thinking with Code-Driven Images

> **本篇主线：**用可执行绘图代码做视觉思维，并以解耦GRPO教模型何时画、怎么画。

- 方向：VLM / LLM 基础
- 任务：VLM · arXiv cs.CV
- 原文链接：https://arxiv.org/abs/2612.45386v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

数学解题经常需要“画出来”：几何题添辅助线、函数题画图像、多情形题分别构造图形。论文指出，当前视觉语言模型（VLM）在数学上主要依赖纯文本推理链，无法直接检查这些视觉构造；而直接在像素空间生成图像又难以精确控制几何关系。这导致模型在需要视觉辅助的题目上给出冗长、低效甚至错误的文本解法。

论文值得读的地方在于，它没有把“视觉思维”等同于“生成像素图”，而是把视觉构造改写为可执行的绘图代码，并让模型在继续推导前先观察渲染出的图。围绕这一范式，论文同时给出了数据与基准（Math-VR）、图像到代码转换器（MatplotCode）、监督微调流程，以及针对“推理文本+绘图代码”交错轨迹的强化学习算法 D-GRPO。

从问题签名看，这篇工作瞄准的是一个具体缺口：数学推理中的视觉构造需要精确的结构信息（长度、形状、角度、空间位置），而不是纹理细节。论文据此论证，结构化代码比原始像素更适合作为数学视觉思维的载体。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于“VLM 数学视觉推理 / thinking with images”这条线，具体任务是：给定一道数学题（纯文本或带图），模型在推理过程中按需生成可执行的 Python 绘图代码，外部解释器渲染成图后回灌给模型，模型观察图像再继续推导，最终输出答案。

*任务设定：输入、输出与成功标准*

| 维度 | 设定 |
| --- | --- |
| 输入 | 数学题 q，可为纯文本或带数学图（Math-VR 中 29% 纯文本、71% 多模态） |
| 中间输出 | 交错的自然语言推理与可执行绘图代码；代码经外部渲染为图像并回灌 |
| 最终输出 | 最终答案（开放题为主，基准中已过滤证明题与多数选择题） |
| 成功标准 | Answer Correctness（AC，严格二值）与 Process Score（PS，按评分点加权给分） |
| 评测基准 | Math-VR 基准 2,500 道英文题（1,000 纯文本 + 1,500 多模态） |

论文强调，Math-VR 与以往多模态数学基准的区别在于：无论输入是文本还是图像，解题过程都要求主动生成和操作多模态推理内容（如添辅助线、画函数图），而不是只解析给定图像。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法大致卡在三处。第一，多数多模态数学模型只“理解给定图像”，推理过程仍是纯文本，不会主动画图。第二，尝试“thinking with image”的方法直接在像素空间生成或编辑图像，但数学图需要严格几何精度，像素生成难以控制。第三，基于智能体加代码工具的方法虽然能保证执行精确，但高度依赖规划器能力，且往往需要额外输入（例如 Visual Sketchpad 需要原图的 matplotlib 代码才能加辅助线）。

**既有路线及其局限**

- 纯文本 CoT 的 VLM：只能读图，不能在解题中构造新图；论文称这类模型在 Math-VR 上 AC 普遍偏低。
- 像素级 Visual CoT / 统一生成模型：直接生成或编辑图像，几何关系不可控；论文在 Bagel 上的对照显示直接图像生成提升有限。
- 智能体+代码工具：执行精确但依赖零样本规划器，常需额外信息（如原图代码），限制复杂场景应用。
- 现有 RL 方法（GRPO 及其变体）：对推理文本与绘图代码一视同仁地做统一 token 监督，论文指出这会造成优化错配。

> **缺口一句话**
>
> 数学视觉推理缺少一个既精确可控、又能让模型自主决定“何时画、怎么画”的范式与训练方法：像素生成不够准，纯文本不会画，统一 GRPO 又会把推理和代码混在一起优化。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“视觉思维的表示形式”这个环节：不生成像素，而是生成可执行绘图代码。理由是数学图的核心信息是结构（形状、坐标、角度），代码能显式定义这些参数，且代码是文本，天然适配大语言模型，绕开了像素空间的分布建模。模型输出代码后由外部解释器渲染，再把图回灌，形成“提出—可视化—验证”的闭环。

> **改动逻辑**
>
> 把“生成一张精确数学图”这个难问题，翻译成“写一段结构化代码”这个语言建模问题，借用模型已有的编码能力；同时用渲染回灌保证模型看到的是可验证的视觉证据，而不是想象出来的图。

但仅有监督微调不够：论文观察到监督模型会机械模仿训练样例的绘图习惯，即使题目不需要画图也照画，且静态模仿限制探索。因此第二阶段引入 D-GRPO，把推理文本和绘图代码的梯度权重、KL 约束和奖励监督解耦：推理侧鼓励探索，代码侧用更强 KL 保持可执行性，并用图质量奖励单独监督代码。

> **借力点、代价与适用边界**
>
> 借力点：代码的结构化与可执行性，以及本地 Python 渲染的低开销（论文称每图不到一秒）。代价：需要构建图像到代码的训练数据（MatplotCode），且代码 token 占比高，需要专门的重加权与 KL 设计。适用边界：论文自述 MatplotCode 在复杂图上可能复现不准，模型直接指定点坐标，可能不严格满足共线、等距等几何约束。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分两阶段：Stage I 用 MatplotCode 生成代码驱动 CoT 数据并做监督微调，得到 CodePlot-CoT；Stage II 用 D-GRPO 做强化学习，得到 CodePlot-CoT-R1。基座为 Qwen-2.5-VL-32B。

*输入输出与关键组件*

| 组件 | 作用 |
| --- | --- |
| Math-VR | 双语数据集与基准：89,075 道唯一题，86,575 训练 / 2,500 评测（每语言） |
| MatplotCode | 图像到代码转换器，用于批量生成监督微调所需的代码-图像对 |
| CodePlot-CoT | 监督微调后的模型，能交错生成推理与绘图代码 |
| D-GRPO | 解耦组相对策略优化，分别处理推理 token 与代码 token |
| 图质量奖励 | 用 Qwen-2.5-VL-32B 作为 VLM 裁判，按一致性、完整性、可读性三项二值标准打分 |

**从输入到输出的操作步骤**

1. **步骤 1：数据构建**：从 90 万道中学数学题中筛选解答含数学图的题目，用 Qwen-2.5-VL-72B 过滤无关图像、GPT-4.1 过滤逻辑残缺题，翻译得到 89,075 道唯一题（178,150 双语实例）。
2. **步骤 2：图像到代码转换**：在 ImgCode-8.6M 过滤后的高质量子集上训练 MatplotCode（基于 Qwen-2.5-VL-32B-Instruct），为每张图生成多个候选 Python 代码，再用 GPT-4.1 选出最准确的代码。
3. **步骤 3：监督微调**：先做图像到代码训练（1 epoch 仅更新 ViT 与 projector，再 2 epoch 全参微调，学习率 2e-5，batch 512），再在 Math-VR 上微调 5,000 步（学习率 3e-5，batch 256），损失只算在推理文本和代码上，不算渲染图像。
4. **步骤 4：D-GRPO 强化学习**：从 CodePlot-CoT 初始化，在 12,035 道去重题上训练 1,000 步；每题采样 G=8 条轨迹，温度 1.2，最多 2 张渲染图；推理与代码分别计算奖励和组归一化优势，代码侧用更强 KL。
5. **步骤 5：推理与评测**：评测时贪心解码；模型按需输出代码，外部渲染后回灌，继续推导，最终答案由 GPT-4.1 按 AC 与 PS 评分。

**公式**

```text
$\tilde{A}_{i,t}=\begin{cases}\min\!\left(w_{\max},\;\dfrac{w_{\mathrm{reas}}}{f_{i}^{\mathrm{reas}}}\right)\hat{A}_{i}^{\mathrm{reas}},&t\in\mathcal{T}_{i}^{\mathrm{reas}},\\[8.0pt]\min\!\left(w_{\max},\;\dfrac{1-w_{\mathrm{reas}}}{f_{i}^{\mathrm{code}}}\right)\hat{A}_{i}^{\mathrm{code}},&t\in\mathcal{T}_{i}^{\mathrm{code}},\end{cases}$
```

**白话：**白话解释：$f_i^{\mathrm{reas}}$ 和 $f_i^{\mathrm{code}}$ 是第 i 条轨迹中推理 token 与代码 token 各自占的比例；$w_{\mathrm{reas}}$ 是给推理的目标权重预算（论文用 0.8），$1-w_{\mathrm{reas}}$ 给代码；$w_{\max}$ 是单 token 乘子上限（论文用 3.0）。整体意思是：按目标预算重新分配两类 token 的优势，避免代码 token 多就主导更新。

**公式**

```text
$R_{\mathrm{code}}(q,y_{i})=(1-\alpha_{\mathrm{fig}})\,R_{\mathrm{reas}}(q,y_{i})+\alpha_{\mathrm{fig}}\,\bar{r}_{\mathrm{fig}}(q,\mathcal{I}_{i}),$
```

**白话：**白话解释：代码侧奖励由数学结果奖励 $R_{\mathrm{reas}}$ 和平均图质量 $\bar{r}_{\mathrm{fig}}$ 加权组成，$\alpha_{\mathrm{fig}}$ 控制图质量权重（论文用 0.3）。图质量奖励只路由给代码 token，不干扰推理 token。

> **贯穿例子：等腰三角形多情形题**
>
> 论文图 1 给出一个等腰三角形例子，要求考虑三种不同几何情形。纯文本推理和直接图像生成都失败；CodePlot-CoT 用代码构造图形并找到正确面积。在 Math-VR 的另一个例子中，CodePlot-CoT-R1 先在文本里规划多情形几何配置，再分别构造锐角和钝角图以避免漏解，并用更短的绘图代码和更深的推理完成解答。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

主实验在 Math-VR 基准的 2,500 道英文题上进行，报告 Answer Correctness（AC）与 Process Score（PS）。表 III 汇总了闭源模型、百亿以上开源模型和百亿以下开源模型的成绩。

*Math-VR 主结果（节选，数字来自表 III）*

| 模型 | Text AC | Multimodal AC | Overall AC | Overall PS |
| --- | --- | --- | --- | --- |
| Qwen-2.5-VL-32B（基座） | 10.6 | 9.6 | 10.0 | 33.7 |
| CodePlot-CoT（SFT） | 31.6 | 15.8 | 22.1 | 47.0 |
| CodePlot-CoT-R1（D-GRPO） | 36.4 | 19.6 | 26.3 | 50.8 |
| GPT-4.1 | 26.6 | 25.6 | 26.0 | 53.9 |
| Gemini-2.5-Pro | 58.7 | 68.7 | 64.7 | 80.8 |

数字解读：CodePlot-CoT-R1 相对 32B 基座，整体 AC 从 10.0 升到 26.3（+16.3），纯文本子集 AC 从 10.6 升到 36.4（+25.8 个百分点，与摘要一致）。相对监督模型 CodePlot-CoT，整体 AC 从 22.1 升到 26.3，说明 D-GRPO 在监督之上还有增益。论文还指出 CodePlot-CoT-R1 整体 AC 超过 GPT-4.1（26.3 vs 26.0），但 Gemini-2.5-Pro 仍以 64.7 领先。

> **证据：**[证据 S1] [证据 S2] 支持主结果数字：整体 AC 22.1→26.3，纯文本子集相对基座 +25.8 个百分点。

> **读数字前先看条件**
>
> 这些数字是在 Math-VR 英文 2,500 题、贪心解码、GPT-4.1 自动评分下得到的；AC 是严格二值匹配，PS 依赖评分点权重。论文也报告了自动评分与人工的相关性（AC 的 Cohen’s κ=0.75，PS 的 Pearson r=0.72），但不同基准、不同解码设置下的数字不能直接横比。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **Uniform GRPO 基线** ｜ 状态：已报告
  - 设置：在 CodePlot-CoT 上应用 Eq.(2) 的统一 GRPO，推理与代码共享优势与 KL
  - 结果：AC 18.9，PS 43.8，渲染失败率 4.0%（SFT 为 22.1 / 47.0 / 0.2%）
  - 判断：统一优化会显著抬高代码执行失败率并降低准确率，说明解耦是必要的
- **去掉梯度重加权（w/o Gradient Reweighting）** ｜ 状态：已报告
  - 设置：保留解耦 KL，去掉推理/代码的 token 权重重分配
  - 结果：AC 24.1，PS 48.9，渲染失败率 0.3%
  - 判断：重加权主要贡献推理侧准确率，去掉后 AC 从 26.3 降到 24.1
- **去掉解耦 KL（w/o Decoupled KL）** ｜ 状态：已报告
  - 设置：用单一统一 KL 权重替代 $\beta_{\mathrm{code}}\gg\beta_{\mathrm{reas}}$
  - 结果：AC 24.7，PS 49.4，渲染失败率 1.2%
  - 判断：解耦 KL 主要保障代码可执行性，去掉后执行失败率从 0.1% 升到 1.2%
- **去掉图质量奖励（$\alpha_{\mathrm{fig}}=0$）** ｜ 状态：已报告
  - 设置：代码侧奖励只保留数学结果，不给图质量分
  - 结果：AC 23.8，PS 48.5，渲染失败率 0.2%
  - 判断：图质量监督能提升下游推理准确率，去掉后 AC 从 26.3 降到 23.8
- **去掉方差下限（$\sigma_{\min}=0$）** ｜ 状态：已报告
  - 设置：组归一化时不设标准差下限
  - 结果：AC 24.8，PS 49.3，渲染失败率 0.3%
  - 判断：方差下限稳定了全错多子题组的信用分配，去掉后 AC 下降
- **纯文本微调对照（Qwen-2.5-VL-32B-Text-Tune）** ｜ 状态：已报告
  - 设置：去掉训练解答中的中间图像与代码，只做文本推理微调
  - 结果：整体 AC 18.8，PS 43.4；CodePlot-CoT 为 22.1 / 47.0
  - 判断：代码驱动的视觉思维本身带来增益，不只是微调效应
- **直接图像生成对照（Bagel-Thinking-with-image vs CodePlot-CoT-Bagel）** ｜ 状态：已报告
  - 设置：同一 Bagel 模型上比较像素级交错生成与代码生成范式
  - 结果：直接图像生成整体 AC 9.0，代码范式 10.9；Bagel 基座 7.6
  - 判断：程序化绘图在几何精度上优于直接图像合成
- **MatplotCode 转换器对比** ｜ 状态：已报告
  - 设置：1,000 张图，比较执行成功率与 GPT-4.1 判定的重建保真度
  - 结果：MatplotCode 与 FigCodifier-8B 执行成功率 100%，GPT-o3 79.6%，Gemini-2.5-Pro 86.2%；保真度 MatplotCode 554/1000 最佳
  - 判断：专用数学图像到代码转换器是构建可靠监督数据的必要条件

分析段落：消融显示 D-GRPO 的两个优化机制互补——梯度重加权主要影响推理准确率，解耦 KL 主要影响代码执行可靠性；图质量奖励和方差下限各自贡献约 1.5 和 1.5 个百分点的 AC。行为分析还显示，RL 后模型在 GSM8K 上绘图率从 76.3% 降到 47.0%、准确率升 9.7 个百分点；在 MathVision-mini 上绘图率从 89.1% 降到 69.1%、准确率从 23.4% 升到 31.6%；而在 Math-VR 上仍保持 92.7% 的绘图率。

**论文自述局限**

- 受训练数据规模与模型容量限制，MatplotCode 可能难以准确复现复杂图。
- 模型在 Python 中直接指定点坐标，生成的图可能不严格满足共线、等距等几何约束（图 9 中中点 H 略偏离线段 AD）。
- 论文提出未来可引入符号几何求解器来强制严格关联关系。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 用可执行绘图代码作为数学视觉思维的载体，比纯文本推理和像素级图像生成更精确可控。
- Math-VR 提供了 89,075 道双语视觉推理题及 2,500 题基准。
- D-GRPO 通过解耦推理与代码的梯度权重、KL 和奖励，在 Math-VR 上把整体 AC 从监督模型的 22.1% 提升到 26.3%。
- RL 后模型学会选择性绘图：GSM8K 绘图率 76.3%→47.0%，MathVision-mini 89.1%→69.1%，同时准确率提升。

**结论成立的条件**

- 结果基于 Qwen-2.5-VL-32B 基座、Math-VR 英文 2,500 题、贪心解码和 GPT-4.1 自动评分。
- D-GRPO 的增益依赖在线 VLM 裁判（Qwen-2.5-VL-32B）的可靠性；论文报告其与人工在 AC 上 96.0% 一致、图质量三项 82.5%–99.5% 一致。
- 代码执行依赖外部 Python 渲染环境，每图渲染不到一秒。
- 基准已过滤证明题与多数选择题，结论不直接覆盖这些题型。

**仍不确定或未覆盖的部分**

- 复杂函数图与高精度几何约束下的图像到代码保真度，论文自述仍是局限。
- 与同方向其他工作的相对位置，需与其他篇的证据对照后再比较。
- 符号几何求解器能否进一步提升严格几何关系，论文仅作为未来方向提出，未做实验。
- 更大规模或不同基座模型上的可迁移性，材料未报告。

> **带走一句话**
>
> 把数学视觉思维写成可执行代码，再用解耦的强化学习分别管推理和代码，模型就能既画得准、又知道什么时候不该画。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 5 句 — “On Math-VR, overall answer accuracy rises from 22.1% for the supervised model to 26.3% for CodePlot-CoT-R1.” 支持：主结果：整体 AC 从监督模型 22.1% 提升到 26.3%。
- **[S2]** 摘要第 6 句 — “On the text-only subset, CodePlot-CoT-R1 outperforms the base model by 25.8 percentage points.” 支持：纯文本子集相对基座提升 25.8 个百分点。
- **[S3]** §V-A 第 3 段 — “Under token-level loss normalization, lengthy plotting scripts account for a disproportionate fraction of the loss terms, potentially dominating policy updates despite their relatively rigid structure.” 支持：统一 GRPO 的优化错配：代码 token 占比高会主导更新。
- **[S4]** §VI-F 表 VI 下方第 1 段 — “Applying the Uniform GRPO baseline in Eq. (2) to CodePlot-CoT increases the render failure rate to $4.0\%$ and reduces AC to $18.9\%$ .” 支持：Uniform GRPO 基线导致渲染失败率升至 4.0%、AC 降至 18.9%。
- **[S5]** §VI-G 表 VII 下方第 1 段 — “on GSM8K, the plotting rate drops from $76.3\%$ to $47.0\%$ , average output length shrinks by roughly $28\%$ , and accuracy rises by $9.7\%$ to $91.0\%$” 支持：RL 后模型学会选择性绘图，GSM8K 绘图率下降且准确率提升。
- **[S6]** §VI-H Limitations 第 1 段 — “the model correctly identifies $EFGH$ as a rhombus but places midpoint $H$ slightly off segment $AD$ in the rendered plot.” 支持：论文自述局限：直接指定坐标可能不严格满足几何约束。
- **[S7]** §VI-D 第 2 段 — “MatplotCode is selected as the best match in 554 out of 1,000 test cases, outperforming Gemini-2.5-Pro (207), FigCodifier-8B (190), and GPT-o3 (49) by a wide margin.” 支持：MatplotCode 在重建保真度上大幅领先对比方法。
- **[S8]** §VI-A 第 2 段 — “On mathematical verification, Qwen-2.5-VL-32B achieves $96.0\%$ agreement on Answer Correctness and $84.9\%$ point-wise agreement across all $1,027$ step-rubric milestones.” 支持：在线 VLM 裁判与人工在数学验证上的一致性。

**论文自述局限**

- 受训练数据规模与模型容量限制，MatplotCode 可能难以准确复现复杂图。
- 模型在 Python 中直接指定点坐标，生成的图可能不严格满足共线、等距等几何约束（图 9 中中点 H 略偏离线段 AD）。
- 论文提出未来可引入符号几何求解器来强制严格关联关系，但未在本文实现。

**建议后续验证**

- 在更多基座模型（不同规模、不同家族）上复现 D-GRPO 的增益，检验可迁移性。
- 引入符号几何求解器或约束求解后，检验严格几何关系（共线、等距）的满足率与下游准确率。
- 在证明题与选择题子集上补充评测，检验当前基准过滤掉的题型上的表现。
- 对复杂函数图与高精度几何图单独构建测试集，量化 MatplotCode 的保真度上限。
- 与同方向其他代码驱动或像素生成方法在统一设置下对照后再比较。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45386/fig-01.jpg)

*图 1：Fig. 2: Visualization of a multimodal question sample from the Math-VR dataset. ｜ 出处：https://arxiv.org/html/2612.45386v1/Appendix/images/question.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45386/fig-02.jpg)

*图 2：Fig. 3: Visualization of a text-only question sample from the Math-VR dataset. ｜ 出处：https://arxiv.org/html/2612.45386v1/Appendix/images/c3443a1ce5e04c70ab5a37e15128b458.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45386/fig-03.png)

*图 3：Fig. 4: Distribution of Knowledge Types in Math-VR Benchmark. Geometry constitutes the majority of problems (77%), with Algebra and Calculus comprising 13%. ｜ 出处：https://arxiv.org/html/2612.45386v1/benchmark_category.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45386/fig-04.png)

*图 4：Fig. 5: The Math-VR Automated Evaluation Pipeline. This diagram outlines our VLM-driven grading pipeline designed to benchmark multimodal mathematical reasoning capabilities. Model performance is evaluated through two metrics: Answer Correctness (AC), which serves as a strict binary judgment of the final answer, and Process Score (PS), which provides a fine-grained assessment on intermediate problem-solving steps. ｜ 出处：https://arxiv.org/html/2612.45386v1/benchmark.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45386/fig-05.png)

*图 5：Fig. 6: Overview of the CodePlot-CoT paradigm for mathematical visual reasoning. Our framework interleaves natural language reasoning with code-driven visual reasoning. Whenever a problem-solving step requires visual aid, the model outputs executable Python code. These codes are externally rendered into precise diagrams and immediately input back into the model. This closed-loop process enables the system to condition its subsequent logical steps on verifiable, self-generated visual aids, significantly improving the accuracy of the final answer. Notably, the paradigm supports multi-step reasoning with interleaved text and multi-image sequences. ｜ 出处：https://arxiv.org/html/2612.45386v1/main_figure.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45386/fig-06.png)

*图 6：Fig. 9: Limitation example of our model. The model selects the correct answer on this Math-VR problem but places $H$ slightly off segment $AD$ . ｜ 出处：https://arxiv.org/html/2612.45386v1/Appendix/images/limit.png*

---

## 论文 D｜PodeRUA: Pointing and Coding Turn Small VLMs into Robot-Use Agents

> **本篇主线：**用代码统一动作、数据与推理：2B VLM 在无检测器 harness 中写 Python 单元完成机器人操作。

- 方向：VLM / VLA
- 任务：VLM · arXiv cs.RO
- 原文链接：https://arxiv.org/abs/2612.45377v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

机器人长时程操作需要把高层视觉-语言推理和低层控制接起来。论文把现有做法归为三条路线：端到端策略（VLA/WAM）把相机图像和语言指令直接映射为连续动作，但把 3D 几何与逆运动学隐式压进网络权重，在 LIBERO-PRO 这类空间扰动下退化；前沿模型智能体在测试时或数据合成时调用 Claude Opus、GPT-6 等模型，API 成本与延迟高，且常把 3D 感知外包给 SAM 3 检测器或基准自带物体网格；紧凑 VLM 智能体虽可本地部署，但要么依赖外部 SAM 3 检测器加抓取规划器/辅助 VLA，要么把动作离散成粗粒度方向步 token，牺牲控制精度。

这篇论文值得读的地方在于它把“代码”同时用作三件事：智能体的动作表达、训练数据的生成器、推理加速的抓手。它不追求更大的模型，而是让一个 2B VLM 在每轮写一个 Python 单元，只预测相机图像中的 2D 位置和 3D 偏移，把 3D 几何、相机切换、运动学交给一个只有 9 个原语的确定性 harness。这样做的直接后果是：测试时不需要外部检测器、辅助 VLA 或前沿模型；训练数据由每个任务簇一个代码引擎从离线仿真 rollout 自动写出；推理时利用代码模板做投机解码。

论文用一张六属性对比表（Table 1）说明前作没有同时具备“代码输出、任务无关控制、无前沿模型数据、失败恢复、无前沿模型推理、无额外模块”这六项。PodeRUA 声称六项全占。这个定位决定了它的实验重点不只是 LIBERO 原始成功率，还包括 LIBERO-PRO 扰动保持率、双臂 RoboDojo 的五个维度，以及真实 Franka 机械臂上的三个任务。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于“视觉-语言-动作/机器人使用智能体”这条线，具体任务设定是：给定任务指令 T、当前多视角 RGB 帧、深度图、状态反馈历史和代码历史，模型每轮输出一个可执行的 Python 单元，单元里写明 2D 位置 (u,v) 和 3D 偏移 δ，并调用 harness 原语；harness 执行后返回新的状态反馈，进入下一轮，直到调用 robo.done() 或任务完成。

*任务输入、输出与成功标准（据材料 §3.2、§6.1 整理）*

| 项目 | 内容 |
| --- | --- |
| 输入 | 多视角 RGB 帧 I_t、深度图 D_t、状态反馈 s_{1:t}、代码历史 c_{0:t-1}、任务指令 T |
| 输出 | 每轮一个 Python 单元 c̃_t，含 2D 位置 (ũ,ṽ) 与 3D 偏移 δ̃，调用 harness 原语 |
| 执行 | harness 用深度反投影 2D 位置到 3D 表面点，加偏移得接触点，IK 驱动机械臂与夹爪 |
| 成功标准 | LIBERO/LIBERO-PRO 用成功率 SR；RoboDojo 用 SR 与进度分 Score（0–100）；真实机械臂用每任务 30 次试验的成功率 |
| 控制粒度 | 每轮一个代码单元，不是连续动作块；成功 LIBERO 回合约 3 轮模型调用 |

与端到端策略的关键区别是：模型不直接输出关节或末端动作，而是输出“指哪里、偏多少”，几何计算由 harness 的确定性数学完成。与前沿模型智能体的区别是：测试时没有前沿模型调用，也没有 SAM 3 检测器、抓取规划器、辅助 VLA 或物体网格。与 Show-Harness 这类紧凑 VLM 智能体的区别是：它输出带坐标和偏移的代码，而不是方向步 token，因此保留了可解析的 3D 几何和程序分支。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

论文的缺口论证围绕三个维度展开：智能体、训练数据、推理。智能体维度上，端到端策略不输出代码，3D 几何和 IK 被压进权重，遇到 LIBERO-PRO 的位置/任务扰动时容易继续执行记忆中的动作序列；前沿模型智能体虽然输出代码，但测试时调用前沿模型，且常依赖外部检测器或物体网格；紧凑 VLM 智能体要么依赖 SAM 3 加抓取规划器/辅助 VLA，要么把动作离散成方向步 token，丢掉解析几何和程序分支。数据维度上，依赖前沿模型生成轨迹、技能或程序会带来高 API 成本，难以扩展到大规模任务集；只训练正常演示的策略无法从抓空等执行错误中恢复。推理维度上，测试时调用前沿模型增加成本和延迟；依赖外部检测器、抓取规划器、辅助 VLA 或物体网格会增加部署时的 GPU 内存和工程负担。

**前作路线及其局限（据材料 §1、§2、Table 1）**

- 端到端策略（OpenVLA、π0、π0.5、Fast-WAM、ResWAM 等）：不输出代码，不训练失败恢复；3D 几何与 IK 隐式压在权重里，LIBERO-PRO 扰动下退化。
- 前沿模型智能体（CaP-X、OpenRUA、uni-robot-agent 等）：测试时调用前沿模型，API 成本与延迟高；部分依赖 SAM 3 检测器或基准物体网格。
- 离线程序合成（ASPIRE、RHO、RAX、ETM 等）：为每个任务写单独程序，需在线探索或自改进循环，API 成本高，且不训练跨任务共享模型。
- 紧凑 VLM 智能体（Guava、PyRUA-Lean、Show-Harness）：Guava 依赖 SAM 3 加抓取规划器且需大量前沿模型 rollout；PyRUA-Lean 依赖 SAM 3 加辅助 π0.5 VLA；Show-Harness 输出方向步 token，放弃解析 3D 几何与程序分支。

> **缺口一句话**
>
> 现有路线无法同时做到：小模型本地运行、无外部检测器/辅助策略、无前沿模型调用、输出可解析的 3D 几何代码、并从失败中恢复——PodeRUA 声称用“代码贯穿动作、数据、推理”补上这个缺口。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“动作表达”这个环节，而不是去放大模型或堆外部模块。推演如下：端到端策略的困难在于网络要同时学视觉定位、3D 几何和运动学，扰动一来权重里的隐式几何就不稳；前沿模型智能体的困难在于测试时调用大模型和外部检测器，成本和延迟下不来；紧凑 VLM 智能体的困难在于要么借外部检测器，要么把动作压成粗 token。PodeRUA 的做法是把 3D 几何和运动学从模型权重里拿出来，交给一个确定性的、只有 9 个原语的 harness；模型只负责它最擅长的视觉-语言部分——在图像里指出 2D 位置，并预测一个 3D 偏移来补“可见表面点”到“接触点”的差。

> **改动逻辑**
>
> 把“指哪里”和“怎么到那里”拆开：VLM 输出 2D 位置和 3D 偏移，harness 用深度反投影和 IK 算出 3D 接触点并驱动机械臂。这样模型不必在权重里记相机几何和逆运动学，扰动下每轮重新在当前图像里定位目标，动作随场景和指令变化。

> **借力点与代价**
>
> 借力点是代码的可预测性：训练数据由代码引擎从仿真 rollout 自动写出，推理时用代码模板和 n-gram 表做投机解码。代价是 harness 需要相机内参、深度图和正运动学外参，且依赖仿真器提供真值表面点/接触点来合成训练数据；真实机器人上深度由立体匹配在 GPU 服务器计算，腕部相机没有深度，只作额外视角。适用边界是固定工作空间、有深度感知的桌面操作；论文未报告在无深度或移动操作上的结果。

> **关键取舍**
>
> 模型只预测 2D 位置和 3D 偏移，不预测完整 3D 位姿或关节角；抓取朝向由两个 2D 点算出的偏航角给出，夹爪平行对称所以偏航角折到 [-π/2, π/2)。这意味着方法假设目标在图像中可见、深度图可用、且接触点相对可见表面点的偏移可由训练数据学到；对透明、反光或深度缺失的物体，材料没有提供证据。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分三块：检测器无关的 harness（状态管理器、3D 视觉求解器、运动控制器，共 9 个原语）、作为代码策略的 2B VLM（每轮写一个 Python 单元）、以及代码引擎生成训练数据和代码模板加速推理。下面按一轮执行的顺序讲。

*一轮的输入与输出（据材料 §3.2、Table 3）*

| 阶段 | 内容 |
| --- | --- |
| 输入 | 多视角 RGB 帧 I_t、深度图 D_t、状态反馈 s_{1:t}、代码历史 c_{0:t-1}、任务指令 T |
| 模型输出 | Python 单元 c̃_t，含 2D 位置 (ũ,ṽ) 与 3D 偏移 δ̃，调用 robo.* 原语 |
| harness 执行 | depth_at 读深度 → deproject 反投影到表面点 p̃_s → 加 δ̃ 得接触点 p̃_c → move_ee 用 IK 移动 |
| 状态反馈 | s_t = (p_tcp, w_grip, b_hold, b_done)，其中 b_hold 表示夹爪闭合时是否夹住物体 |
| 终止 | 调用 robo.done() 或任务完成 |

**一轮执行步骤**

1. **状态管理器整理输入**：读取当前多视角 RGB 帧 I_t、深度图 D_t、状态反馈 s_{1:t}（TCP 位置、夹爪宽度、holding 标志、done 标志）和代码历史 c_{0:t-1}，连同任务指令 T 一起提示 PodeRUA-2B。代码历史里定义的 Python 变量（如容器位置 dst_0、遮挡前保存的物体位置 pos_0）跨轮保留，形成记忆。
2. **VLM 写 Python 单元**：PodeRUA-2B 输出一个 Python 单元 c̃_t，里面写明它从图像中定位到的 2D 位置 (ũ,ṽ) 和预测的 3D 偏移 δ̃，并调用 harness 原语。它还可以写条件控制流，例如在 robo.set_gripper(close=True) 后用 if robo.gripper_state()['holding']: 检查是否夹住。
3. **3D 视觉求解器反投影**：执行 robo.depth_at(ũ,ṽ) 读取深度：在 (ũ,ṽ) 周围 9×9 窗口内，若深度第 20 与第 80 百分位差超过 1.5 cm，返回较近的前景深度（第 20 百分位），否则返回窗口中位数。然后 robo.deproject 用针孔模型和当前关节角的正运动学外参把 (ũ,ṽ,d̃) 反投影为世界坐标表面点 p̃_s。
4. **加偏移得接触点并运动**：模型预测的 3D 偏移 δ̃ 加到表面点 p̃_s 上得到接触点 p̃_c = p̃_s + δ̃，传给 robo.move_ee，由 IK 在关节限位内求解关节角并移动 TCP。需要抓取朝向时，模型指两个 2D 点，反投影后算偏航角 ψ̃ = atan2(y_b - y_a, x_b - x_a)，折到 [-π/2, π/2)，把 ψ̃ - π/2 作为夹爪偏航角传入。
5. **状态反馈与下一轮**：harness 返回新的状态反馈 s_t。若 b_hold 为 False（抓空），下一轮模型重新在当前图像里定位物体并重抓；若任务完成，调用 robo.done()。整个循环不需要外部检测器或前沿模型。

**公式**

```text
p̃_c = p̃_s + δ̃，其中 p̃_s = (T_{world←cam}(q_t) K̃^{-1} [ũ d̃, ṽ d̃, d̃, 1]^T)_{1:3}
```

**白话：**白话解释：p̃_s 是把图像上的 2D 点 (ũ,ṽ) 和该点深度 d̃ 用相机内参逆矩阵 K^{-1} 和当前关节角 q_t 算出的相机到世界变换 T 反投影到世界坐标得到的表面点；δ̃ 是模型预测的从可见表面点到夹爪接触点的 3D 偏移；两者相加得到夹爪要去的接触点 p̃_c。

**公式**

```text
q* = argmin_{q∈[q_min,q_max]} ||FK(q) - p̃_c||_2^2
```

**白话：**白话解释：运动控制器在关节限位内找一组关节角 q*，使正运动学 FK(q) 算出的 TCP 位置尽量接近目标接触点 p̃_c；这是 robo.move_ee 内部的 IK 求解。

> **贯穿例子：把杯子从桌面抓起**
>
> 假设任务指令是“拿起杯子”。第 0 轮，PodeRUA-2B 在全局相机图像里指出杯子可见顶面的 2D 位置 (ũ,ṽ)，并预测 3D 偏移 δ̃ = (0.0, 0.0, -3.5) cm——因为接触点在杯子内部、可见顶面下方 3.5 cm（材料 Fig. 2(a) 的例子）。harness 用 depth_at 读该点深度，deproject 得到顶面表面点 p̃_s，加上 δ̃ 得到杯内接触点 p̃_c，move_ee 用 IK 把夹爪移到那里并闭合。若夹爪闭合后 b_hold 为 False（抓空），下一轮模型重新在当前图像里定位杯子并重抓；若 b_hold 为 True，则继续下一步。另一个例子是传送带上的玩具：腕部相机看到玩具当前位置，模型预测 δ̃ = (+4.4, 0.0, -0.8) cm，把接触点放在夹爪到达时玩具将到的位置（材料 Fig. 2(b)）。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：PodeRUA-2B 基于 RynnBrain1.1-2B 作为 VLM 骨干，每个基准训练一个 LoRA（r=64, α=128, dropout 0.05, BF16），20 个 epoch，全局 batch size 32，学习率 3×10^-4，余弦调度加 5% warmup。评估遵循各基准官方协议：LIBERO 四个套件各 10 个任务，LIBERO-PRO 评估位置和任务扰动，RoboDojo 42 个双臂任务，真实 Franka Research 3 机械臂三个任务各 30 次试验。推理贪心解码，在单个 RTX A6000、batch size 1 上测速。

*LIBERO 与 LIBERO-PRO 成功率（%，据材料 Table 5 摘录）*

| 方法 | 模型 | LIBERO 原始 | LIBERO-PRO 四套件平均 |
| --- | --- | --- | --- |
| OpenVLA | 7B VLA | 76.5 | 0.0 |
| π0 | 3.3B VLA | 94.2 | 0.0 |
| π0.5 | 3.4B VLA | 96.9 | 10.8 |
| X-VLA | 0.9B VLA | 98.1 | 3.8 |
| π0.5 (RLinf) | 3.4B VLA | 95.3 | 50.0 |
| VPP2 | 14B WAM | 98.8 | 45.0 |
| CaP-X | Gemini 3 Pro | – | 14.6 |
| RoboDuo | GPT-6 Astra | – | 43.0 |
| PEAR | 27B VLM | 74.4 | – |
| PodeRUA-2B | 2B VLM | 90.2 | 58.7 |

读数字：在 LIBERO 原始套件上，PodeRUA-2B 的 90.2% 低于 π0.5 的 96.9%、X-VLA 的 98.1% 和 VPP2 的 98.8%，说明它不以原始分布上的绝对成功率为卖点。但在 LIBERO-PRO 扰动下，它保持 58.7%（四套件平均），高于所有对比的端到端策略（最高 π0.5 RLinf 的 50.0%），也高于前沿模型智能体和紧凑 VLM 智能体。论文的解释是：端到端策略依赖从训练场景记忆的动作序列，物体位置或指令一变仍继续执行；PodeRUA-2B 每轮在当前图像里找指令指定的目标，代码从该目标算运动，所以动作随场景和指令变化。

*RoboDojo 与真实机械臂结果（据材料 Table 6、Table 7 摘录）*

| 基准/任务 | PodeRUA-2B | 最强对比方法 |
| --- | --- | --- |
| RoboDojo 平均 SR / Score | 30.08% / 35.81 | uni-robot-agent 24.03% / 30.22（前沿模型智能体）；π0.5 6.91% / 11.41（端到端） |
| RoboDojo Memory 维度 SR | 52.67% | ResWAM 9.00%（同规模 WAM） |
| 真实 Franka 三任务平均 | 84.4% | π0.5 70.0% |
| 真实 Stack 任务 | 63.3% | π0.5 43.3% |

推理效率方面，材料报告：每轮延迟从 16-bit 权重的 1.17 s 降到 0.22 s（5.4×），LIBERO-PRO 成功率在 58.3%–58.6% 之间几乎不变；一个成功 LIBERO 回合只需约 3 轮 PodeRUA-2B 调用，模型时间 0.6 s，而 π0.5、OpenVLA-OFT、Fast-WAM 需要 2.1–4.1 s，Guava 需要 12.7 s。论文强调端到端策略每次调用约 0.15 s 但成功回合需要 14–27 次调用，PodeRUA-2B 每次调用更慢但调用次数少。

> **读数字前先看条件**
>
> LIBERO-PRO 的 58.7% 是位置和任务扰动下四个套件的平均，其中 Long 套件只有 29.5%，不含 Long 的三套件平均是 68.4%；RoboDojo 的 30.08% 是五个维度平均，Memory 维度 52.67% 但 Precision 只有 14.50%。真实机械臂结果来自固定工作空间盒、速度上限 8 cm/s、人工监督下的三个任务各 30 次试验，不能直接外推到开放环境。推理时间是在单个 RTX A6000、batch size 1、贪心解码下测得。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持 LIBERO-PRO 扰动保持率高于端到端策略；S2 支持 RoboDojo 平均成功率与 Memory 维度表现；S3 支持真实机械臂三任务平均成功率。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **w/o 3D offset** ｜ 状态：已报告
  - 设置：每个训练单元把 3D 偏移设为 δ* = 0，夹爪直接移到表面点
  - 结果：RoboDojo 平均 SR 从 30.08% 降到 11.58%
  - 判断：3D 偏移是贡献最大的组件：反投影只给可见表面点，不是物体内部或未来位置的接触点，去掉后抓取和放置落在错误高度或位置
- **w/o recovery** ｜ 状态：已报告
  - 设置：用正常轨迹替换失败恢复轨迹，轨迹数量不变
  - 结果：RoboDojo 平均 SR 降到 23.83%
  - 判断：失败恢复轨迹有效：只训练正常演示的策略在抓空后不会重定位重抓
- **w/o code history** ｜ 状态：已报告
  - 设置：训练和测试时从模型上下文移除之前轮次的代码单元，但保留每轮状态反馈
  - 结果：RoboDojo 平均 SR 降到 16.83%，Memory 维度从 52.67% 降到 23.33%
  - 判断：代码历史及其定义的 Python 变量是跨轮记忆的载体，去掉后记忆能力大幅下降
- **推理加速消融（小词表、8-bit 权重、代码模板投机解码）** ｜ 状态：已报告
  - 设置：在单个 RTX A6000、batch size 1、贪心解码下逐项叠加，测每轮时间和 LIBERO-PRO 成功率
  - 结果：16-bit 1.17 s / 58.5%；加小词表 0.96 s / 58.6%；加 8-bit 0.66 s / 58.4%；加投机解码 0.22 s / 58.3%
  - 判断：三项加速叠加到 5.4×，成功率几乎不变；投机解码只保留与模型贪心选择一致的前缀，不改变模型输出
- **harness 原语数量或模块消融** ｜ 状态：未报告
  - 设置：材料未提供对 9 个原语逐个移除或替换的实验
  - 结果：材料未报告
  - 判断：无法判断每个原语的必要性；论文只报告了 harness 整体设计
- **任务聚类数 K 的敏感性** ｜ 状态：未报告
  - 设置：材料只说明按交互类型把 n 个任务聚成 K 个簇（K≪n），未给出 K 的取值或变化实验
  - 结果：材料未报告
  - 判断：无法判断聚类粒度对数据质量和成功率的影响
- **真实机械臂上的组件消融** ｜ 状态：未报告
  - 设置：材料未提供真实 Franka 上移除 3D 偏移、恢复轨迹或代码历史的实验
  - 结果：材料未报告
  - 判断：仿真消融结论能否迁移到真实机械臂，材料没有直接证据

分析：三个仿真消融都指向同一个设计逻辑——模型只负责视觉定位和偏移预测，几何与记忆由代码和 harness 承担。去掉 3D 偏移损失最大（30.08%→11.58%），说明“可见表面点”和“接触点”之间的差是方法的核心；去掉代码历史损失次之（30.08%→16.83%），且 Memory 维度掉得最狠（52.67%→23.33%），说明跨轮变量是记忆的物理载体；去掉恢复轨迹损失到 23.83%，说明失败恢复数据确实教会了模型在 b_hold=False 后重定位重抓。推理加速消融显示三项加速叠加到 5.4× 而 LIBERO-PRO 成功率在 58.3%–58.6% 之间，说明代码模板投机解码在贪心解码下不改变输出。

**论文自述局限（据材料 §7、Impact Statement）**

- 未来工作可把 PodeRUA 扩展到更多真实世界任务，以及可变形物体和移动操作——暗示当前未覆盖这些场景。
- 真实世界实验在固定工作空间盒、速度上限和人工监督下进行，更广泛的真实使用需要进一步安全检查（如碰撞检查）。
- 机器人操作策略若基于错误预测行动可能损坏物体或伤人，论文未报告碰撞检查等安全机制。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 一个 2B VLM 在无外部检测器、无辅助 VLA、无前沿模型调用的 harness 中，通过每轮写 Python 单元预测 2D 位置和 3D 偏移，可以完成 LIBERO、LIBERO-PRO、RoboDojo 共 82 个任务，每个基准一个模型。
- 在 LIBERO-PRO 位置和任务扰动下保持 58.7% 成功率，高于所对比的端到端策略（最高 50.0%）。
- 在双臂 RoboDojo 上平均 30.08% SR / 35.81 Score，高于所对比的端到端策略和前沿模型智能体；Memory 维度 52.67%。
- 在真实 Franka Research 3 机械臂三个任务上平均 84.4% 成功率，高于 π0.5 的 70.0%。
- 代码引擎从离线仿真 rollout 生成训练数据，不需要前沿模型调用；代码模板投机解码把每轮延迟从 1.17 s 降到 0.22 s，LIBERO-PRO 成功率几乎不变。

**结论成立的条件**

- 任务在固定工作空间内、目标在相机图像中可见、深度图可用；真实机械臂上腕部相机没有深度，只作额外视角。
- 训练数据来自仿真器提供的真值表面点和接触点，或真实遥操作演示中记录的 TCP 位置；没有这些真值，3D-to-2D 接触接地无法自动合成。
- 推理加速数字在单个 RTX A6000、batch size 1、贪心解码下测得；投机解码依赖代码模板和训练数据 n-gram 表的可预测性。
- 真实机械臂结果在速度上限 8 cm/s、固定工作空间盒和人工监督下取得，三个任务各 30 次试验。
- LIBERO-PRO 的 58.7% 是四套件平均，Long 套件只有 29.5%；RoboDojo 的 30.08% 是五维度平均，Precision 维度只有 14.50%。

**仍不确定或未覆盖的部分**

- 材料未报告 harness 原语逐个移除的消融，无法判断 9 个原语各自的必要性。
- 材料未报告任务聚类数 K 的取值或敏感性分析。
- 材料未报告真实机械臂上的组件消融（3D 偏移、恢复轨迹、代码历史）。
- 材料未报告可变形物体、移动操作、无深度或透明/反光物体的结果。
- 材料未报告碰撞检查等安全机制；真实实验依赖人工监督。
- 与其他同方向工作的比较需与其他篇的证据对照后再比较，本篇材料不足以给出统一排名。

> **带走一句话**
>
> PodeRUA 的启示不是“2B 模型能打”，而是把 3D 几何和运动学从模型权重里拿出来交给确定性 harness，让 VLM 只做它擅长的 2D 定位和偏移预测，再用代码统一数据生成与推理加速——代价是依赖深度和真值接触点，收益是扰动下的鲁棒性和本地部署的低成本。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 1 段 — “Across 82 tasks, PodeRUA-2B reaches $90.2\%$ success on LIBERO and retains $58.7\%$ on the perturbed LIBERO-PRO suites, where the compared end-to-end policies retain at most $50.0\%$ .” 支持：LIBERO-PRO 扰动保持率高于所对比的端到端策略
- **[S2]** §6.2 表 6 下方段落 — “On RoboDojo, PodeRUA-2B reaches $30.08\%$ SR ( $35.81$ Score) on average.” 支持：RoboDojo 平均成功率与进度分
- **[S3]** §6.2 表 7 上方段落 — “Averaged over the three tasks, PodeRUA-2B succeeds in $84.4\%$ of trials, $14.4$ points above $\pi_{0.5}$ , the strongest end-to-end policy, and it is the best on every task.” 支持：真实 Franka 机械臂三任务平均成功率
- **[S4]** §6.3 消融段落 — “Without the 3D offset, RoboDojo SR falls from $30.08\%$ to $11.58\%$ , because deprojection gives a point on the object’s surface rather than the contact point inside it, so grasps and placements end at the wrong height or position.” 支持：3D 偏移消融结果与解释
- **[S5]** §6.3 消融段落 — “Without recovery trajectories, SR falls to $23.83\%$ .” 支持：失败恢复轨迹消融结果
- **[S6]** §6.3 消融段落 — “Without the code history, RoboDojo SR drops from $30.08\%$ to $16.83\%$ , most on Memory ( $52.67\%\to 23.33\%$ ): The earlier cells and the variables they define are how PodeRUA-2B remembers what it has seen, such as block colors and slot positions.” 支持：代码历史消融结果与记忆机制解释
- **[S7]** §5 表 4 — “16-bit weights 1.17 $1.0\times$ 58.5 + Smaller vocabulary 0.96 $1.2\times$ 58.6 + 8-bit weights 0.66 $1.8\times$ 58.4 + Speculative decoding through code templates 0.22 $\mathbf{5.4\times}$ 58.3” 支持：推理加速逐项叠加的时间与成功率
- **[S8]** §3.1 3D vision solver 段落 — “When the window straddles an object boundary (the spread between the 20th and 80th depth percentiles exceeds $1.5$ cm), it returns the closer foreground depth (the 20th percentile) rather than the background depth; otherwise it returns the window median.” 支持：depth_at 的边界处理规则
- **[S9]** §3.2 3D offset prediction 段落 — “In Fig. 2(a), $\tilde{\mathbf{p}}_{s}$ is a point on the visible top of a cup, and the contact point $\tilde{\mathbf{p}}_{c}$ is $3.5$ cm below it, inside the cup ( $\tilde{\bm{\delta}}=(0.0,0.0,-3.5)$ cm).” 支持：贯穿例子中杯子 3D 偏移的具体数值
- **[S10]** §4.3 Missed-grasp injection 段落 — “The shift has length $\|\bm{\epsilon}\|_{2}\sim\mathcal{U}(3.5,5.5)\,\mathrm{cm}$ and points across the gripper’s closing axis ( $\pm 30^{\circ}$ ), so the fingers close beside the object ( $b_{\mathrm{hold}}=\mathrm{False}$ ).” 支持：失败恢复合成中抓空注入的设置
- **[S11]** §6.1 Experimental setup 段落 — “We train one LoRA model per benchmark ( $r=64$ , $\alpha=128$ , dropout $0.05$ , BF16) for $20$ epochs with global batch size $32$ ( $\mathrm{lr}=3\times 10^{-4}$ , cosine schedule with $5\%$ warmup).” 支持：训练设置
- **[S12]** §7 Conclusion 段落 — “Future work can extend PodeRUA to more real-world tasks and to deformable and mobile manipulation.” 支持：论文自述局限与未来工作
- **[S13]** Impact Statement 段落 — “our real-world experiments ran inside a fixed workspace box with a speed limit and under human supervision, and broader real-world use would require further safety checks such as collision checking.” 支持：真实实验条件与安全局限
- **[S14]** §1 Introduction 第 2 段 — “End-to-end Policies (NVIDIA et al., 2025; Black et al., 2025a; Black et al., 2025b; Brohan et al., 2023; Fan et al., 2026a; Fan et al., 2026b; Ghosh et al., 2024; Guo et al., 2026; Kim et al., 2025a; Kim et al., 2025b; Kim et al., 2026; Miao et al., 2026; Wang et al., 2026b; Wang et al., 2026c; Yuan et al., 2026b), i.e., vision-language-action models (VLAs) and world-action models (WAMs), map camera images and language instructions directly to continuous robot actions, forcing network weights to implicitly memorize camera geometry and robot inverse kinematics (IK); they degrade out of distribution on LIBERO-PRO (Zhou et al., 2025).” 支持：端到端策略的缺口：几何与 IK 隐式压在权重里，扰动下退化
- **[S15]** §1 Introduction 第 2 段 — “Compact VLM Agents (Chen et al., 2026c; Liu et al., 2026; Si et al., 2026) fine-tune small vision-language models (VLMs) for local deployment. However, they either rely on external SAM 3 (Carion et al., 2025) detectors for test-time 3D localization, coupled with a grasp planner (e.g., Guava-4B (Liu et al., 2026), distilled from thousands of GPT-5.4 trajectories) or an auxiliary $\pi_{0.5}$ (Black et al., 2025a) VLA policy (e.g., PyRUA-Lean Coder-4B (Si et al., 2026)), or sacrifice control precision by discretizing actions into directional step tokens (e.g., Show-Harness (Chen et al., 2026c)).” 支持：紧凑 VLM 智能体的缺口：依赖外部检测器/辅助 VLA 或离散方向步 token
- **[S16]** §3.1 Detector-free harness 段落 — “It has 9 primitives (about 230 lines of Python) in three modules (state manager, 3D vision solver, and motion controller in Table 2), uses only deterministic math, and keeps the same primitives for all 82 tasks:” 支持：harness 的规模与任务无关性
- **[S17]** §3.2 Object yaw from two points 段落 — “The cell then computes the yaw of the line through them, $\tilde{\psi}=\operatorname{atan2}(\tilde{y}_{b}-\tilde{y}_{a},\,\tilde{x}_{b}-\tilde{x}_{a})$ , wrapped to $[-\pi/2,\pi/2)$ because a parallel gripper looks the same after a half turn, and passes the gripper yaw $\tilde{\psi}-\pi/2$ to robo.move_ee(..., yaw=...), so the gripper turns to match the object before it closes.” 支持：抓取朝向由两个 2D 点计算
- **[S18]** §5 Success rate and time per episode 段落 — “Over a successful episode, PodeRUA-2B therefore spends $0.6$ s on the model, against $2.1$ – $4.1$ s for $\pi_{0.5}$ , OpenVLA-OFT, and Fast-WAM and $12.7$ s for Guava.” 支持：成功回合的模型时间对比
- **[S19]** §6.2 Results on LIBERO and LIBERO-PRO 段落 — “Under the LIBERO-PRO perturbations, it keeps $68.4\%$ without Long and $58.7\%$ with it, above the end-to-end policies (at most $56.2\%$ and $50.0\%$ ) and the frontier-model and compact VLM agents.” 支持：LIBERO-PRO 不含 Long 与含 Long 的平均成功率
- **[S20]** §6.2 Results on bimanual RoboDojo 段落 — “Memory is its strongest dimension ( $52.67\%$ , against $9.00\%$ for ResWAM, a WAM of similar size), because its code history keeps what it has seen, such as block colors and slot positions, in Python variables; the ablation in Sec. 6.3 confirms this.” 支持：RoboDojo Memory 维度表现与代码历史解释

**论文自述局限**

- 论文自述未来工作可把 PodeRUA 扩展到更多真实世界任务，以及可变形物体和移动操作，暗示当前未覆盖这些场景（§7）。
- 真实世界实验在固定工作空间盒、速度上限和人工监督下进行，更广泛的真实使用需要进一步安全检查如碰撞检查（Impact Statement）。
- 机器人操作策略若基于错误预测行动可能损坏物体或伤人，论文未报告碰撞检查等安全机制（Impact Statement）。

**建议后续验证**

- 在真实机械臂上复现 3D 偏移、失败恢复轨迹和代码历史的消融，验证仿真消融结论能否迁移。
- 报告任务聚类数 K 的取值与敏感性分析，验证聚类粒度对数据质量和成功率的影响。
- 在无深度或深度缺失（透明、反光物体）场景下测试，验证方法对深度图的依赖边界。
- 在可变形物体和移动操作任务上测试，验证论文自述未来工作方向的可行性。
- 在开放工作空间、无人工监督条件下测试，并加入碰撞检查，验证安全性与泛化性。
- 与其他同方向工作在同一基准和同一硬件条件下对照，需与其他篇的证据对照后再比较。


#### 论文图表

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

## 论文 E｜Inferring Purpose from Visual Gaze

> **本篇主线：**用209人2430次3D主动视觉实验，从凝视序列反推人类视空间任务的算法目的。

- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 原文链接：https://arxiv.org/abs/2612.45369v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

这篇论文追问一个看似朴素的问题：当人欣赏画作、找一支放错的笔、或找匹配的修理零件时，眼睛到底在看什么？1967年Yarbus通过记录人看画时的眼动提出“眼动反映思维过程”，但没有刻画这种思维过程的性质。本文把这一断言推进到三维物理世界中的主动观察者场景：受试者可以自由走动、转头、动手，任务是真实的3D视空间问题。

为什么值得读：论文汇总了作者团队此前三个实验的数据——同异判断（SD）、视觉搜索（VS）、积木复制（BC），共209名受试者、2,430次试验，记录了86,271、65,373、167,336次注视以及头、手运动。作者从这些数据中推断出多类“凝视行为”，并给出一个整合这些行为的控制网络草图。它不训练新模型，而是试图回答“人类如何用凝视序列完成视空间计算”，这对VLM和主动视觉系统如何建模观察过程有直接参考价值。

论文的立场很明确：Marr式“输入图像→输出表征”的静态模块化视觉观，忽略了“如何以及为何选择图像”这一过程。作者强调人类视觉是可塑的、动态调制的、非模块化的、知识引导的、情境特定的、注意调制的、动作依赖的，且存在于动态三维物理世界中。本文的数据和推断都围绕这一立场展开。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于“主动视觉/凝视行为理解”这条线，而不是训练一个端到端VLM。具体任务设定是：在真实3D环境中记录主动观察者的眼、头、手运动，然后从短凝视序列中推断其背后的算法目的（如解决对齐退化、计算运动恢复结构），并尝试把这些行为整合进一个控制网络。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 三个3D物理任务（SD/VS/BC）中受试者的眼动、头部6自由度位姿、手部运动、反应时、第一/第三人称视频；受试者无训练、无时间限制、可自由移动 |
| 输出 | 对凝视序列的“算法目的”推断（4大类、28种行为特征）；一个整合这些行为的控制网络草图（图11） |
| 成功标准 | 不是预测准确率，而是：行为实例在数据中大量出现、能排除随机/单一策略等替代解释、能给出可检验的机制假设 |

三个任务分别是：SD——判断两个随机3D姿态的未知物体是否相同（扩展Shepard & Metzler心理旋转）；VS——在含遮挡笼子的3D空间中找已知目标（扩展Treisman & Gelade视觉搜索）；BC——从资源堆中选积木复制中央模型（扩展Hayhoe-Ballard实验室的积木复制）。三者覆盖了比较、搜索、装配三类日常视空间问题。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在几个地方。第一，经典眼动研究多在2D图像或静态场景中进行，Yarbus本人也只记录了看画时的扫描路径，没有刻画“为什么这样看”的算法性质。第二，计算视觉的主动感知传统（Barrow & Popplestone、Bajcsy、Aloimonos、Ballard）提出了“目的性观察”的概念，但缺少大规模、三维、全身主动观察者的实测数据来支撑细粒度行为分类。第三，现有凝视预测模型——显著性图、下一注视点预测、Transformer注意力、贝叶斯理想观察者、just-in-time策略——大多基于单张2D图像或单一策略假设，难以解释三维视角变化、记忆引导抓取、并行行为等现象。

**前作/既有路线及其局限**

- Yarbus (1967)：提出眼动反映思维，但未刻画其性质；扫描路径为2D，且个体间不重复。
- Marr (1982) 静态模块化视觉：输入图像、输出表征，弱化了“如何选择图像”的过程。
- 主动视觉传统（Bajcsy 1988; Aloimonos 1990; Ballard 1991; Tsotsos 1992）：提出目的性观察与复杂度优势，但缺少3D主动观察者的大规模行为数据。
- 显著性/单策略模型（Itti等; 经典saliency）：基于单张2D图像，难以指导3D视角变化；论文指出其无法解释VS中需绕行遮挡的现象。
- Transformer注意力/下一token预测：论文认为self-attention计算的是成对token相似性，属于Gestalt相似性分组，而非任务调制的主动选择。
- just-in-time策略（Land et al. 1999; Hayhoe & Ballard 2005）：认为凝视只为即时动作取信息、不建记忆；论文用记忆引导抓取和跨试次效率提升反驳其完全性。
- 贝叶斯理想观察者（Najemnik & Geisler 2005）：假设完美跨注视整合，但每次注视的3D场景范围和几何投影都在变，静态2D假设不成立。

> **缺口一句话**
>
> 已有工作要么只有2D扫描路径、要么只有概念性主动视觉主张，缺少在真实3D主动观察者数据上对“凝视序列的算法目的”做细粒度、可实例化、可排除替代解释的刻画。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

作者的改动逻辑是：不去改进某个凝视预测模型的精度，而是先回答“凝视序列里到底在算什么”。因为如果连人类凝视序列的组成单元（哪些短序列对应哪个子计算）都不清楚，任何预测模型都只能拟合表面统计。于是他们选择从已有的大规模3D主动观察数据出发，人工观察+假设驱动地挖掘反复出现的短凝视模式，再为每个模式提出算法解释，最后用一个控制网络草图说明这些模式如何共存。

> **改动逻辑**
>
> 把问题从“预测下一个注视点”改成“解码凝视序列的算法目的”。关键假设是：眼、头、体运动设置视角，视角服务于一个底层算法的进展，而算法进展又依赖这些注视获取的数据——存在因果连接。因此短序列（2–8次注视）可以对应可命名的子计算，如解决对齐退化、计算运动恢复结构、清除遮挡。

> **借力点、代价与适用边界**
>
> 借力点：三个实验的数据已公开且规模空前（209人、2,430次试验），且任务设计刻意覆盖比较、搜索、装配三类问题；作者还借用了边界所有权模型（Mehrani & Tsotsos 2021）作为“退化检测”的机制解释。代价：推断过程“不是形式化的”，主要靠人工观察和事后写代码搜索实例；无法证明这些算法目的，只能排除十种替代解释。适用边界：结论限于这三个3D物理任务和这套记录设备；作者明确说数据远未覆盖可能的视角空间，且许多注视可能只是纯探索而无法标注。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法不是训练一个模型，而是一条“数据采集→行为挖掘→机制解释→网络整合”的分析流水线。输入是三个实验中记录的多模态行为数据，输出是对凝视序列的算法目的分类和一个控制网络草图。下面按步骤说明。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 数据采集 | 受试者在4.3m×3.4m光照控制空间内完成SD/VS/BC任务 | 眼动（Tobii Pro Glasses 2或Pupil Neon）、头部6DOF位姿（6相机120Hz OptiTrack）、手部运动、反应时、第一/第三人称视频 |
| 行为挖掘 | 全部注视序列（SD 86,271；VS 65,373；BC 167,336） | 4大类凝视行为：Gaze-for-Locomotion、Gaze Adjustment、Goal-Directed、Cumulative Gaze；共28种特征 |
| 机制解释 | 典型短序列（如连续两次注视同一点但视角不同） | 算法目的假设，如Resolving Alignment Degeneracy、Computing Structure from Motion |
| 网络整合 | 上述行为清单+既有生物/计算/机器人控制模型 | 图11的控制网络草图：多层级、多回路、竞争选择 |

**操作步骤**

1. **步骤1：采集3D主动观察数据**：受试者佩戴眼动仪和头部追踪装置，在真实房间内完成SD（判断两物体同异）、VS（找目标）、BC（复制积木）任务。无训练、无时间限制、可自由移动。注视定义为速度<30°/s的原始凝视点集合（SD/VS）或1°直径区域内持续≥100ms（BC）。
2. **步骤2：统计全局行为特征**：汇总每任务的注视数、反应时、头/手移动距离，并比较跨试次趋势（表2）。发现准确率始终高、注视数下降但反应时不变（因注视时长增加）、环境注视数不随试次变化。
3. **步骤3：人工观察短凝视序列并提出假设**：作者先人工查看大量2、3、4次连续注视，注意到反复出现的“巧合”模式（如连续两次注视同一点但视角不同、在物体间来回切换），将其与已知计算机视觉算法（边界所有权、运动恢复结构、遮挡清除）联系起来，形成假设。
4. **步骤4：写代码搜索实例并分类**：一旦假设形成，就写代码在全部注视中搜索满足条件的实例，统计出现次数和试次分布。最终把行为归入4类：GLB（移动辅助）、GAB（视角调整）、GGB（目标导向）、CGB（累积特征）。
5. **步骤5：用控制网络整合行为**：提出图11的功能网络：多层级感官表征（早期→中间→晚期→顶点）各自可向感觉整合节点输出，经注意调制后竞争，由动作选择节点决定眼/头/手动作；不同回路长度对应不同注视潜伏期。

**公式**

```text
视觉凝视向量 $\vec{E} = (x_h, y_h, z_h, x_l, y_l, z_l, x_r, y_r, z_r, f_h, q_h, y_h, f_r, y_r, f_l, y_l, q_r, q_l, \alpha, \beta, \gamma)$
```

**白话：**白话解释：一次“看”由21个变量定义——头部位置3个、左右眼中心位置各3个、头部俯仰/滚转/偏航3个、左右眼光轴各2个角度、左右眼扭转各1个、颈部3个角度。当前注视点是 $(x_f, y_f, z_f)$。作者用这个高维空间说明：随机选择下一个视角的可能性超过 $3.4 \times 10^{10}$ 种，而实际观察到的视角变化是局部且有序的，因此不可能是随机。

> **贯穿例子：解决对齐退化（GAB-1）**
>
> 在SD任务中，受试者连续两次注视同一物体的同一点，但第二次换了视角。作者发现这些注视点常落在平面边界（遮挡边界）附近。解释是：第一次注视时，两个表面在图像中偶然对齐，导致边界所有权信号弱（图-底分离失败）；受试者通过改变视角（保持注视点不变）来打破退化。数据中SD任务846次试验里找到86个这样的实例。机制上，新视角被选为减小当前视线与注视点表面法线夹角的方向——这可以是纯数据驱动的、早期的、无需意识 deliberation 的调整。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：三个任务共209名受试者、2,430次试验。SD：47人、846次试验（每人18次）；VS：72人、864次试验（每人12次）；BC：90人、720次试验（每人8次）。所有任务无训练、无反馈、无时间限制，受试者可自由移动。记录设备：SD/VS用Tobii Pro Glasses 2（50Hz，误差≤1.1°），BC用Pupil Neon（200Hz，误差约1.45°）。作者声明设备差异不影响结论，因为不做跨实验的精确数值比较。

*表1：三个实验的全局统计（数字来自材料）*

| 指标 | SD | VS | BC |
| --- | --- | --- | --- |
| 受试者数 | 47 | 72 | 90 |
| 试验数 | 846（18/人） | 864（12/人） | 720（8/人） |
| 总注视数 | 86,271 | 65,373 | 167,336 |
| 每试验注视数（平均） | 103（范围6–800） | 77.3（范围4–411；TP 50.5，TA 102.8） | 231（范围8–650） |
| 每试验反应时（秒，平均） | 48（范围4–298） | 36.6（范围3.6–181.4；TP 24.6，TA 47.5） | 87（范围6–250） |
| 头部移动（每试验平均，米） | 16.62（范围0.58–96） | 14.35（范围0.91–69.86；TP 9.3，TA 19.4） | 16.9（范围3.3–246.4） |
| 手部移动（每试验平均，米） | N/A | N/A | 26.2（范围5.2–238.4） |

数字解读：三个任务的注视数、反应时、头动模式差异很大，支持“不同任务对应不同凝视策略”。VS中目标缺失（TA）试验的注视数（102.8）约为目标存在（TP，50.5）的两倍，反应时也约两倍（47.5 vs 24.6秒），符合搜索未果需更彻底扫描的直觉。BC的注视数最多（平均231），因为涉及装配和手眼协调。跨试次趋势（表2）显示：准确率在所有任务中始终高且不变；SD反应时下降；所有任务注视数下降，但VS和BC的反应时不变——作者解释为注视时长增加抵消了注视数减少。

行为发现：作者报告了4大类、28种凝视行为特征。例如：VS中71%（615/864）的试验以至少1次环境注视开始，54%以至少2次开始（早期空间gist）；VS中41%的环境注视指向地板（高度<50cm）；VS中90%的look-at注视序列停留在同一桌组；BC中5,814次抓取动作里有2,367次抓取时并未同时注视被抓积木（记忆引导抓取），且每个受试者都表现出这一特征；BC中42,480/150,579次标注注视落在“其他桌面”上（中位数28.21%），所有受试者都有。

> **读数字前先看条件**
>
> 这些数字是描述性统计，不是模型性能对比。作者明确说：三个实验的难度设置不同（SD/BC有易中难，VS有4种集合大小，BC有4种转台速度），因此表1的累积结果“只给出数据的抽象图景”。设备不同（Tobii vs Pupil）导致注视定义不同，作者只做定性聚合比较，不做跨实验精确数值对比。此外，所有行为推断都是“可能的算法目的”，作者无法证明。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持数据规模（209人、2,430次试验）；S2支持表1的注视数统计；S3支持记忆引导抓取这一关键行为发现。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **替代解释排除（10种）** ｜ 状态：已报告
  - 设置：作者逐一考虑10种可能的替代解释：随机、单一策略、固定覆盖模式、纯信息累积、任务内学习、显著性图、Transformer注意力/下一token预测、记忆编码而非处理需求、just-in-time策略、贝叶斯理想观察者。
  - 结果：作者认为全部不充分：随机被组合爆炸和有序统计否定；单一策略被个体间/试次间差异否定；固定覆盖被“从未完全覆盖”否定；纯信息累积不能解释全部行为；任务内学习不能解释首试即高准确率；显著性图无法指导3D视角变化；Transformer注意力被归为相似性分组而非任务调制选择；just-in-time被记忆引导抓取和效率提升反驳；贝叶斯理想观察者被VS中与观察不符否定。
  - 判断：作者主张这些替代解释均不足以单独解释数据，但明确说“无法证明”自己的推断，只能提供充分（非必要）解释。
- **跨试次学习效应分析（表2）** ｜ 状态：已报告
  - 设置：比较SD（18试次）、VS（12试次）、BC（8试次）中准确率、反应时、注视数、头动距离随试次的变化；SD/BC用重复测量ANOVA，VS用GLMM和线性混合模型。
  - 结果：准确率在所有任务中均无显著变化（=）；SD反应时下降（↓），VS和BC反应时不变（=）；所有任务注视数下降（↓）；头动距离在SD和VS下降（↓），BC不变（=）。
  - 判断：受试者首试即高准确率，不依赖任务内学习；随经验提升的是效率（更少注视/头动），而非准确率。作者据此认为学习是次要的，策略来自已有知识库的部署与剪枝。
- **注视时长与潜伏期分布分析（图4）** ｜ 状态：已报告
  - 设置：比较三个任务的注视时长（Seeing）和注视潜伏期（Looking）分布。
  - 结果：三个任务的时长和潜伏期分布差异显著；BC潜伏期窄，SD潜伏期宽；SD时长分布最宽，>150ms比例最高，VS次之，BC最小。
  - 判断：作者推断SD需要更多“思考”和注意审视（>150ms对应前馈扫描后的注意调制），BC因积木仅靠颜色区分而更简单。这是解释性推断，非因果证明。
- **控制网络（图11）的消融/验证** ｜ 状态：未报告
  - 设置：论文提出整合凝视行为的控制网络草图，但未实现为可运行系统，也未做组件移除实验。
  - 结果：材料未报告任何网络组件的定量消融或性能评估。
  - 判断：该网络是概念性脚手架，其各组件（多层级表征、竞争选择、注意调制、传出副本）的必要性未被实验验证。
- **凝视行为分类器的自动检测性能** ｜ 状态：未报告
  - 设置：作者用人工观察提出假设后写代码搜索实例，但未报告检测器的精确率/召回率或与人工标注的一致性。
  - 结果：材料只给出各类行为的实例计数（如GAB-1在SD中86例），未报告自动检测的验证指标。
  - 判断：行为实例计数是描述性的，检测方法的可靠性未被量化评估。
- **跨任务行为迁移/共享性分析** ｜ 状态：未报告
  - 设置：作者提到“有些行为出现在多个问题中，但大多数跨任务重叠尚未检查”。
  - 结果：材料未提供跨任务行为共现的定量分析。
  - 判断：4大类行为是否共享同一底层机制，论文未做系统检验。

分析段落：论文的“消融”不是模型组件消融，而是对替代解释的排除和对行为统计的交叉检验。最有信息量的是表2的跨试次趋势：准确率不变而注视数下降，说明受试者不是靠学习任务来达标，而是靠剪枝已有策略提升效率——这直接反驳了“任务内学习是主要解释”。图4的时长/潜伏期差异支持“不同任务调用不同计算量”的推断，但作者自己承认这是解释而非证明。控制网络和行为检测器都没有定量消融，这是材料明确未报告的部分。

**论文自述局限**

- 无法证明任何推断的算法目的；只能提供充分（非必要）解释并排除10种替代解释。
- 数据量相对于可能的视角空间“小了许多数量级”，无法知道是否充分采样。
- 推断过程不是形式化的，主要靠人工观察，没有自动或机制化的推断方法。
- 许多注视可能只是纯探索，如何标注和排除尚不确定。
- 注视模式在个体间和试次间不重复，基于模型预测的实验验证可能难以得到确定性结果。
- 眼扭转运动未被记录。
- 三个实验的设备不同（Tobii vs Pupil），只做定性聚合比较。
- 控制网络只是概念草图，未实现为可运行系统。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在三个3D主动视空间任务中，人类凝视序列呈现大量可重复的短模式，可归入4大类（GLB、GAB、GGB、CGB），共报告28种行为特征。
- 受试者首试即高准确率，不依赖任务内学习；随试次提升的是效率（注视数、头动下降），而非准确率。
- 存在记忆引导抓取（BC中2,367/5,814次抓取未同时注视被抓积木）和并行行为，反驳纯just-in-time策略。
- 作者认为10种替代解释均不足以单独解释数据，但明确无法证明自己的算法目的推断。
- 提出一个多层级、多回路、竞争选择的控制网络草图，作为整合这些行为的脚手架。

**结论成立的条件**

- 限于三个特定3D物理任务（SD/VS/BC）和这套记录设备；跨任务精确数值比较被作者主动避免。
- 行为分类和算法目的解释是“可能的”而非“已证明的”；作者只主张充分性，不主张必要性。
- 数据规模虽大（209人、2,430次试验），但作者承认远未覆盖可能的视角空间。
- 控制网络是概念性的，其组件必要性和可运行性未被验证。
- 所有结论基于行为数据，未记录神经信号。

**仍不确定或未覆盖的部分**

- 凝视行为分类器的自动检测性能（精确率/召回率）未报告。
- 跨任务行为共享性未做定量分析。
- 控制网络各组件的消融实验未做。
- 纯探索性注视如何标注和排除尚不确定。
- 眼扭转未被记录，相关行为（如GAB-3）的机制解释缺少直接数据。
- 与VLM/Transformer等现代模型的定量对比未在本文报告（作者只在讨论中提出概念性质疑）。

> **带走一句话**
>
> 这篇论文的价值不在给出一个可运行的凝视预测模型，而在于用空前规模的3D主动观察数据，把“凝视序列有算法目的”从Yarbus的直觉推进到可实例化、可分类、可排除替代解释的行为清单——但作者自己承认，这些目的仍未被证明。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第1段 — “using 209 subjects performing 2,430 experimental trials” 支持：数据规模：209名受试者、2,430次试验。
- **[S2]** §2.1 表1 — “# Total Fixations 86,271 65,373 167,336” 支持：三个实验的总注视数分别为86,271、65,373、167,336。
- **[S3]** §2.3 第4段 — “Among these, 2,367 did not include concurrent fixation on the grasped block.” 支持：记忆引导抓取：5,814次抓取中2,367次未同时注视被抓积木。
- **[S4]** §2.2 表2 — “accuracy = = = =” 支持：准确率在所有任务和试次中无显著变化。
- **[S5]** §4.2 第5段 — “we found 311 sets of two successive fixations out of the full set of 14,747 fixations shown in Figure 3.” 支持：对齐退化分析的实例搜索：311组连续两次注视同一点但视角不同。
- **[S6]** §4.1.2 GAB-1 — “in SD, 86 instances across 846 trials were found” 支持：GAB-1（解决对齐退化）在SD中86个实例。
- **[S7]** §5 第2段 — “we are unable to present a proof for any of the inferences made in Section 4” 支持：作者明确承认无法证明任何算法目的推断。
- **[S8]** §5 第2段 — “our analysis was accomplished qualitatively by human observation” 支持：推断过程是定性的、人工观察的，非形式化。
- **[S9]** §5 第2段 — “we have no way of knowing if our data sufficiently samples this s pace” 支持：作者承认数据可能远未充分采样视角空间。
- **[S10]** §4.1.3 GGB-7 — “42,480 were classified as "Other Tabletop" fixations (median 28.21%, range 18.89%–36.24%)” 支持：BC中大量注视落在其他桌面，所有受试者都有此模式。
- **[S11]** §4.1.1 GLB-1 — “71% (615/864) of trials start with ≥ 1 environment fixation” 支持：VS中71%的试验以至少1次环境注视开始。
- **[S12]** §4.1.1 GLB-5 — “in VS, 41% of environment fixations are directed towards the floor” 支持：VS中41%的环境注视指向地板。
- **[S13]** §4.1.3 GGB-6 — “in VS, 90% of look-at fixation sequences are spent looking at the same table group” 支持：VS中90%的look-at注视序列停留在同一桌组。
- **[S14]** §3.3 第5段 — “The number of possible views a subject can execute is over 3.4 x 10” 支持：可能视角数超过3.4×10^10，用于反驳随机选择。
- **[S15]** §4.3 第4段 — “out of a total 49,963 non-environment fixations, there were 21,100 with latency < 80ms” 支持：VS中注视潜伏期分布：49,963次非环境注视中21,100次潜伏期<80ms。
- **[S16]** §2.1 第2段 — “This difference in recording instruments does not impact our conclusions.” 支持：作者声明设备差异不影响结论，因为不做跨实验精确数值比较。
- **[S17]** §4.1.3 GGB-8 — “3,537 sequences (23.38% of fixations); 87.5% of trials, range 0–21/trial, median 4.0; all subjects.” 支持：BC中交替注视（比较验证）占23.38%的标注注视，87.5%的试验出现。
- **[S18]** §4.2 第5段 — “we found that the second fixation exhibited changes of viewpoi nt in 115 instances, 11 changes of distance in 11, and both viewpoint and distance change in 18 cases” 支持：对齐退化解决中，第二次注视的视角/距离变化实例数。
- **[S19]** §5 第3段 — “we examine ten alternate (italicized) possibilities.” 支持：作者考虑并排除了10种替代解释。
- **[S20]** §4.1 第2段 — “In all, 28 different human visual and motor problem-solving characteristics are reported across the three problem domains.” 支持：共报告28种人类视觉与运动问题解决特征。

**论文自述局限**

- 无法证明任何推断的算法目的；只能提供充分（非必要）解释并排除10种替代解释。
- 数据量相对于可能的视角空间小了许多数量级，无法知道是否充分采样。
- 推断过程不是形式化的，主要靠人工观察，没有自动或机制化的推断方法。
- 许多注视可能只是纯探索，如何标注和排除尚不确定。
- 注视模式在个体间和试次间不重复，基于模型预测的实验验证可能难以得到确定性结果。
- 眼扭转运动未被记录。
- 三个实验的设备不同（Tobii vs Pupil），只做定性聚合比较。
- 控制网络只是概念草图，未实现为可运行系统。

**建议后续验证**

- 设计受控实验检验“对齐退化由表面法线与视线夹角驱动”的假设：操纵退化程度和表面法线方向，记录下一次视角，检验表面法线、当前视线与后续视线之间的相关性。
- 为凝视行为分类器建立人工标注基准，报告自动检测的精确率/召回率，验证实例计数的可靠性。
- 实现图11控制网络的最小可运行版本，做组件消融（移除多层级表征、竞争选择、注意调制、传出副本），检验各组件对复现观察行为是否必要。
- 在更多3D视空间任务（如装配、导航、工具使用）中重复行为分类，检验4大类28种特征的跨任务共享性和泛化性。
- 记录眼扭转运动，直接检验GAB-3（恢复双眼融合区域）的机制解释。
- 将本文的行为清单与VLM/Transformer的凝视预测在相同3D任务上做定量对比，检验“相似性分组≠任务调制选择”的论断。

---

## 综合判断

五篇工作共享一个表征层面的判断：当任务要求跨视角、跨时间或跨动作步骤保持一致时，把关键结构完全压进隐式特征或权重会带来可观测的失败。Evo4D 把世界状态从视频生成器中拿出，做成可执行的 4D 场景程序，使画外动态由程序推进而非由观测缓存决定；Beyond Invariance 把多视图特征按 SO(3) 表示类型拆成不变与等变分量，避免“跨视角一致”以抹平视角相关几何为代价；CodePlot-CoT-R1 把数学视觉构造写成可执行绘图代码，用外部渲染回灌形成“提出—可视化—验证”闭环；PodeRUA 把 3D 几何和运动学从 2B VLM 权重中拿出，交给 9 个确定性 harness 原语；Inferring Purpose from Visual Gaze 则从大规模 3D 主动观察数据中把凝视序列解码为有算法目的的行为单元。它们的共同点不是某个统一架构，而是都试图把“该显式交给结构或代码的部分”从隐式表征中分离出来。

关键差异在机制、约束和代价。Evo4D 和 PodeRUA 都借力代码与确定性执行，但前者面向离线视频生成、需要完整相机轨迹且每段视频平均约 20 分钟，后者面向机器人闭环控制、需要深度与标定并按任务簇编写代码引擎；Beyond Invariance 的显式性体现在特征变换律上，代价是训练需要标定位姿与可靠深度，且等变性是学出来的而非架构保证；CodePlot-CoT-R1 的显式性体现在绘图代码上，代价是代码直接指定坐标、不保证严格几何约束，且依赖在线 VLM 奖励评判；Inferring Purpose from Visual Gaze 的显式性体现在对凝视序列的事后目的推断上，代价是推断非形式化、无法证明，控制网络未经组件消融。从并列中能读出的判断是：显式结构或代码能缓解隐式表征的特定失败模式，但每种方案都引入了新的依赖条件（轨迹、标定、深度、任务簇、人工编码），没有一种方案在所有条件下都成立。

另一个可读出的判断是“显式化”的粒度需要与任务匹配。Evo4D 的消融显示去掉时间扩展后 STEVO-Bench State evol. 从 56% 降到 4%，说明画外演化必须有显式运动程序承载；PodeRUA 去掉 3D 偏移后 RoboDojo SR 从 30.08% 降到 11.58%，说明反投影表面点本身不足以定位接触点；Beyond Invariance 的消融显示等变分量单独拼接会降低无位姿检索 AP，说明不变与等变分量应各司其职而非混用；CodePlot-CoT-R1 的消融显示统一 GRPO 的渲染失败率为 4.0%、AC 为 18.9%，说明推理与代码需要分开监督。这些结果共同提示：显式化的收益来自把不同性质的信息交给不同的承载机制，而不是简单增加显式模块的数量。

### 按约束选择，而不是按名次选择

- 若目标是相机可控视频生成且画外动态需要持续演化、多视角需要一致，可参考 Evo4D 的 4D 场景程序路线；但需接受离线运行、完整相机轨迹输入、平均约 20 分钟每段视频以及程序化表达力对非刚性现象的限制。
- 若目标是提升预训练视觉基础模型的跨视角对应与语义一致性，同时不牺牲表面法向等几何敏感任务，可参考 Beyond Invariance 的类型化多视图特征；前提是训练时有标定相机位姿和可靠深度，且接受等变性是学出来的、跨域泛化有限。
- 若目标是数学视觉推理且需要可控的几何构造，可参考 CodePlot-CoT-R1 的代码驱动视觉思维与 D-GRPO；需接受代码直接指定坐标不保证严格几何约束、依赖在线 VLM 图形质量奖励，且当前结论限于 32B 规模与 Math-VR 协议。
- 若目标是让紧凑 VLM 在无外部检测器、无前沿模型调用的条件下完成机器人操作，可参考 PodeRUA 的代码化动作与 harness 原语；前提是能提供深度图和相机标定、按任务簇编写代码引擎，并接受真机验证目前限于固定工作空间盒、限速和人工监督。
- 若目标是理解人类在 3D 主动观察中的凝视行为、为注视建模提供实证约束，可参考 Inferring Purpose from Visual Gaze 的凝视序列目的推断；需注意其结论是定性解释而非证明，控制网络是概念性脚手架，不能直接作为可部署模型使用。

### 仍待回答的问题

- Evo4D 的最终视频审计与种子重试在定量评估中被禁用，其实际收益与代价仍未被报告；程序化 4D 场景能否扩展到非刚性连续现象的第一性原理模拟也待验证。
- Beyond Invariance 的等变性是学出来的而非架构保证，跨域到 NAVI 时 B^(2) 对齐余弦仅 0.568；等变性对未见旋转的泛化边界、以及四个几何正则项各自的独立贡献尚未系统刻画。
- CodePlot-CoT-R1 的代码直接指定坐标，无法保证共线、等距等严格几何约束；引入符号几何求解器能否在不牺牲推理效率的前提下解决这一问题，以及 D-GRPO 在更大模型规模或非数学图领域的效果，仍待回答。
- PodeRUA 对深度噪声、相机标定误差和像素定位误差的敏感性边界未报告；9 个 harness 原语的边际贡献、任务聚类粒度的影响，以及在可变形物体和移动操作上的表现仍待验证。
- Inferring Purpose from Visual Gaze 的凝视目的推断缺乏形式化验证和自动挖掘方法；控制网络各环路的必要性未经组件消融，凝视行为如何组合完成完整任务也未解决。
- 五篇工作分别在不同任务与协议下验证显式结构或代码的收益，但“显式化到什么粒度、在什么条件下收益大于代价”仍缺少跨任务的统一刻画；不同显式化方案之间是否存在可组合的接口，材料中亦无证据。

---

> 本文由「研究方向雷达」同方向串讲模式生成：每篇保留完整主线，比较只基于同一问题结构，不画无证据的继承箭头，不排统一榜。
