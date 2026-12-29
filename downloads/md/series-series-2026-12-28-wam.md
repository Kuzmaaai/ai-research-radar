# 自回归世界模型的可编辑记忆与多模态控制特征

> 同方向串讲 · SERIES

**共同问题：**两篇工作都围绕预训练视频/世界模型在交互或控制场景中的适配问题：A 面对自回归世界模型在探索过程中无法持久修订已生成内容，需要免训练地把编辑写入模型记忆；B 面对多模态未来预测通常需要扩骨干加分支的高成本，需要在不增加模态专用分支的前提下把运动与深度监督变成控制特征。共同点是都试图在不重训或最小化结构改动的前提下，让预训练世界模型服务于新的交互或控制目标。

**包含论文（2 篇）：**

1. **论文 A：WorldShop: Training-Free Scene Editing for Interactive World Models** — WAM · arXiv cs.CV
2. **论文 B：Motion World Models for Robot Control** — WAM · arXiv cs.RO

---

## 比较速览

| 比较维度 | 论文 A｜WorldShop: Training-Free Scene Editing for Interactive World Models | 论文 B｜Motion World Models for Robot Control |
| --- | --- | --- |
| 任务与设定 | 在冻结的自回归世界模型上进行 in-rollout 场景编辑：输入初始参考图、相机动作序列和文本/参考图编辑指令，输出更新后的潜在记忆与继续生成的可探索视频；支持物体替换、插入、删除和全局重风格化，成功标准是编辑在 After、Away（仅全局）、Back 窗口可见且关键细节正确。 | 语言条件机器人控制：输入当前 RGB 观测（可多相机）、语言指令和机器人本体状态，视觉条件仅 RGB；Motion Dreamer 训练时联合预测未来 RGB、稠密像素运动和相对深度，推理时 Action Expert 读取 DiT 最后一层特征一次前向输出动作块，不解码未来图像。 |
| 关键改动与机制 | 把模型上下文记忆当作编辑接口：用 SIFT 估计旋转并加权融合重叠记忆观测为统一全景，在全景上调用冻结图像编辑模型（Qwen-Image-2.1）和检测器（Grounding DINO）生成编辑与软掩码，再重投影并以潜在差分 Δz=Enc(F′)−Enc(F) 写回受影响的记忆切片，复用模型原有位姿检索机制传播编辑。 | 用视图平铺把每个相机-模态对排进固定网格的独立瓦片，使一个预训练视频 DiT（Wan2.2-TI2V-5B）通过 LoRA 同时预测 RGB、运动（RAFT 估计的 HSV 编码图）和深度（记录值或 Video Depth Anything 估计），无需模态专用分支或分支间交叉注意力；动作专家与 LoRA 联合训练，基础 DiT、VAE、文本编码器冻结。 |
| 实验协议与证据 | 在 WorldPlay 1.5 上评估 100 个局部和 100 个全局编辑，固定相机轨迹（68 latent、269 帧、11.2 秒、24 fps）、编辑点 latent 16、seed 1；编辑成功由 Qwen3-VL-235B-A22B-Instruct 按 WBench 问题判定，并用两个额外裁判复核排序稳定性（Kendall τ 0.89–1.00 与 0.93–1.00）；局部背景保持用 Back 窗口编辑区域外 LPIPS 衡量；另迁移到 Matrix-Game 3.5。 | CALVIN ABC→D 语言条件操作（每种子 1000 条最多 5 任务指令链，预测 17 动作执行 12 步后重规划，两阶段均只用 CALVIN ABC），三个真实机器人任务（xArm7 水果打包与对齐、Galaxea A1X 二臂锅放炉灶），以及 Motion Dreamer 预测质量；消融基于 3 个随机种子、20,000 步训练；推理延迟与显存在 RTX 5090 上测量。 |
| 成立条件与局限 | 全景拼接假设共享相机中心，主要面向旋转轨迹，平移轨迹只有定性补充视频、无定量指标；编辑质量受外部图像编辑器上限约束，编辑器错误会被忠实写入并保持一致；全局编辑持续性更依赖骨干（Matrix-Game 3.5 上全局 Back 为 82.0，低于 WorldPlay 1.5 的 97.0）；每次编辑增加约 10 秒（约 rollout 时间的 5%）；继承冻结世界模型的失败模式与偏差。 | 网格布局固定，单格分辨率随相机数和模态数下降（CALVIN 中每格 128×128）；高精度二臂操作仍是挑战（二臂任务成功率 3/10）；与 π0.5 比较时 π0.5 在大规模跨本体机器人数据上预训练而 MWMs 无额外机器人预训练，对齐任务平均误差 π0.5 更低（3.87 对 4.74 cm）；真实任务样本量小（打包 10 回合、对齐 10 固定布局、二臂 10 次）；MWMs-Plus 各组件单独消融在补充材料中，现有材料无法核对。 |
| 不能说明什么 | 不能说明平移轨迹下的定量编辑成功率、不同编辑时机或更长 rollout 下的成功率变化、编辑后长时间连续探索的记忆累积误差或漂移、物理合理性错误的自动检测或修正、多用户并发编辑或编辑冲突处理；也不能说明低 LPIPS 等于编辑成功（未改场景也能有低 LPIPS）。 | 不能说明视图平铺能否容纳更多图像模态（如触觉图）的验证结果、网格规模或分辨率的系统性消融、与大规模机器人预训练模型在同数据条件下的公平比较、执行步数 12 的结论能否外推到其他机器人频率；也不能说明 MWMs-Plus 各组件（LoRA 秩、傅里叶状态编码、噪声重采样、图像增强一致性损失）的单独贡献。 |

## 证据边界

两篇工作是同一 WAM 方向下的并行方案，没有证据表明存在继承或引用关系。A 的评估基于固定相机轨迹、固定编辑点、固定种子和 VLM 裁判，B 的评估基于 CALVIN ABC→D、真实机器人任务和特定训练步数，协议、数据集与指标不同，不排统一榜，也不做跨协议数字比较。文中所有数字均来自对应论文的材料或单篇阅读稿，仅用于说明各自机制与成立条件。

- 继承箭头：不绘制（没有证据支持继承/引用关系）
- 排名政策：不排统一榜；不同协议、数据集与预算下的数字不直接横向比较。

---

## 论文 A｜WorldShop: Training-Free Scene Editing for Interactive World Models

> **本篇主线：**把世界模型的上下文记忆当编辑界面，免训练实现可持久化的场景编辑。

- 方向：WAM
- 任务：WAM · arXiv cs.CV
- 原文链接：https://arxiv.org/abs/2612.41455v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

自回归世界模型能把一张参考图变成可探索的环境：用户移动相机，模型逐块生成未见内容，并在回访时保持场景一致。但“能探索”不等于“能修改”。当用户已经看到一间木屋、想把它换成石屋，或想加一盏路灯、删掉一棵树时，这些修改针对的是模型已经生成并存入记忆的内容，而不是下一步该生成什么。

论文指出，只改当前画面不够：模型存储的观测里仍保留原物体，相机转开再回来时，原物体可能重新出现。传统视频编辑方法作用于已渲染的序列，而不是驱动持续生成的内部状态。因此需要一种在 rollout 进行中、无需训练、且修改能跨视角持久的编辑方式。

这篇论文值得读的地方在于它把编辑对象从“帧”换成了“记忆”：不改模型参数、不改架构，而是直接改写自回归世界模型用于条件生成的潜在历史。它回答的是一个很实际的问题——交互式世界模型能否像“Photoshop 一张图”那样被持续修改，同时不打断探索。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于交互式世界模型（interactive world models）与视频编辑交叉的一条线：世界模型负责按相机动作自回归生成可探索环境，编辑方法负责在生成过程中修改已生成内容。论文把任务称为 in-rollout world editing，即在一次持续 rollout 中编辑已生成内容。

*任务设定：输入、输出与成功标准*

| 要素 | 材料中的设定 |
| --- | --- |
| 输入 | 一张参考图、相机动作序列、编辑指令 e（文本和/或参考图） |
| 输出 | 更新后的潜在记忆 z′，以及继续生成时反映编辑的后续视频块 |
| 编辑类型 | 物体替换、插入、删除、全局重风格化；文本或参考图引导 |
| 成功标准 | 编辑在 After、Away、Back 时间窗内可见且关键细节正确；局部编辑还需保持无关区域（LPIPS）；用户研究评估编辑保真与视觉质量 |
| 约束 | 无需额外训练、无需架构修改、不打断交互式生成 |

关键设定是“持久性”：编辑不仅要出现在当前视角，还要在相机转开（Away）和转回（Back）时保持。论文用三个预定义时间窗评估：After 是编辑后立即，Away 是相机转到离编辑视角最远处，Back 是相机返回编辑视角时。局部编辑评 After 和 Back，全局编辑评三个窗口。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，自回归世界模型依赖存储的观测维持一致性，只改当前视角会与记忆中的旧内容矛盾。第二，同一场景元素可能出现在多个视角的观测里，编辑需要跨这些观测一致传播，同时保留无关内容。第三，编辑必须兼容交互式生成，不能要求重训练或昂贵的逐次优化。

**前作/既有路线及其局限**

- 提示词编辑（prompt-only）：只改文本提示，存储观测不变，已生成内容几乎不改；材料中 WorldPlay 1.5 prompt-only 的局部 After 成功率为 1.0%。
- 离线视频编辑（如 TokenFlow、AnyV2V、Video-P2P 等）：作用于已完成的渲染序列，不能修改正在进行的可导航 rollout，也不能把修改写回模型记忆。
- EditWorld：支持流式世界修改，但需要专门的注意力机制和模型特定的监督训练，不是免训练方案。
- 交互式世界模型（WorldPlay 1.5、Matrix-Game、Zing-0.5、Hy-Nomas 等）：控制下一步生成什么，但不修订已经生成的内容。
- 长时记忆方法（外部记忆库、surfel 索引、3D patch 记忆、姿态检索等）：设计目标是保留已生成内容，而不是修订它；LongLive 可让新提示在生成中途生效，但只影响未来内容。

> **缺口一句话**
>
> 现有方法要么改不了已生成内容，要么需要训练或离线处理；缺的是一个免训练、能在 rollout 中直接改写模型记忆、并让修改跨视角持久的编辑接口。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“记忆”而不是改“帧”或“提示词”。原因在于：自回归世界模型在回访时通过姿态检索从潜在历史中取回旧观测作为条件。如果只改当前帧，检索到的旧记忆仍会把原物体带回来；如果只改提示词，模型对已生成内容几乎没有响应。把编辑写进潜在记忆，后续生成就会通过模型已有的检索机制自然继承修改。

> **改动逻辑**
>
> 把模型的上下文记忆当作编辑界面：先把重叠的记忆观测投影成统一全景，在全景上做一次编辑，再把变化重投影回各记忆帧，并以潜在空间差值写回。这样一次编辑只做一次图像模型调用，且所有记忆切片对同一物体达成一致。

> **借力点、代价与适用边界**
>
> 借力点：复用冻结的 VAE、冻结的图像编辑模型（Qwen-Image-2.1）和世界模型原有的姿态检索机制，不改参数与架构。代价：编辑质量受外部图像编辑器上限约束；全景构建假设共享相机中心，主要适用于以旋转为主的轨迹；局部编辑依赖 Grounding DINO 检测目标区域。适用边界：材料显示在相机平移轨迹上也能用，但共享中心假设被违反时依赖高指数权重让最中心视角主导。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

WorldShop 建立在 WorldPlay 1.5 这类动作可控自回归世界模型上。模型参数固定，按块生成视频，每块以姿态检索到的过去潜在观测和最近时间上下文为条件。编辑发生在某个块边界：先把存储的去噪潜在历史 z 解码成 N 帧有序图像 F，在全景上编辑，再把变化写回潜在记忆 z′，然后让模型从下一个未生成块继续。

*输入输出与关键组件*

| 组件 | 作用 |
| --- | --- |
| 潜在历史 z | 模型存储的去噪潜在切片，供姿态检索条件生成 |
| 解码帧 F = Dec(z) | 把潜在历史暴露给图像编辑模型 |
| 全景 P | 由重叠记忆帧按估计相机旋转加权拼接的统一视觉空间 |
| 编辑模型 | 冻结的图像编辑模型，把 P 变成 P′ |
| 软掩码 M | 控制哪些变化写回记忆；全局编辑覆盖整个观测区域，局部编辑由 Grounding DINO 定位 |
| 写回 | 重投影 P′ 和 M 到各记忆帧，计算 VAE 编码差值并加到受影响的潜在切片 |

**操作步骤**

1. **构建统一全景**：用 SIFT 对应估计相邻解码帧之间的单应性，恢复相对相机旋转并组合到第一帧，只保留 yaw 分量并假设共享相机中心。对每个观测方向，按羽化权重加权平均对应像素，得到全景 P。权重 wi(ω) = (ϕi(ω) + 10−3)^64，高指数让最中心视角主导，减少轻微错位造成的鬼影。
2. **在全景上执行编辑**：裁剪全景的观测区域，用冻结的图像编辑模型按指令 e 生成 P′，再映射回原位置。仅用于准备模型输入的填充像素保持“未观测”标记。用软掩码 M 控制写回范围：全局编辑覆盖整个观测区域；局部编辑用 Grounding DINO 在编辑后全景定位插入目标、在原全景定位删除目标、在两者中定位替换目标，并用像素差识别变化区域。
3. **重投影并写回潜在记忆**：用构建全景时的同一相机旋转和内参，把 P′ 和 M 重投影到每个记忆帧，按 F′i = (1 − αi) ⊙ Fi + αi ⊙ F̂i 混合。然后对原帧和编辑帧分别做 VAE 编码，取差值 Δz = Enc(F′) − Enc(F)，只加到受影响的潜在切片上：若某切片关联的任一帧有掩码值超过阈值 ε，则 z′j = zj + Δzj，否则保持不变。
4. **恢复 rollout 与连续编辑**：模型从下一个未生成块继续，用原有姿态检索规则从更新后的潜在历史取条件。若编辑影响第一帧，则重新计算第一帧的视觉特征和图像编码。连续编辑时，在每个请求的块边界重复上述流程；每次指令作用于当前记忆（包含之前的编辑和后续生成）。全景处理、图像模型推理和两次 VAE 编码只在请求编辑时运行。

**公式**

```text
P(ω) = ∑_{i∈V(ω)} wi(ω) Fi(ui(ω)) / ∑_{i∈V(ω)} wi(ω),  wi(ω) = (ϕi(ω) + 10−3)^64
```

**白话：**白话解释：对每个观测方向 ω，把所有能看到这个方向的记忆帧 i 的像素按权重加权平均。权重 wi 由羽化函数 ϕi 决定：帧中心为 1、边缘为 0，加 10−3 防止零权重，再取 64 次方让最中心的视角几乎独占该方向，从而减少拼接鬼影。Fi(ui(ω)) 是帧 i 在对应像素位置的双线性采样值。

**公式**

```text
F′i = (1 − αi) ⊙ Fi + αi ⊙ F̂i,  Δz = Enc(F′) − Enc(F),  z′j = zj + Δzj (j ∈ T), 否则 zj
```

**白话：**白话解释：αi 是重投影到帧 i 的软掩码，αi=0 的像素保持原帧不变，αi=1 的像素完全采用编辑后全景的重投影 F̂i。写回时不直接用 Enc(F′) 替换记忆，而是把“编辑帧编码减原帧编码”的差值加到原潜在上，这样保留原记忆与对应帧编码之间已有的差异，只引入编辑带来的变化。T 是被掩码触及的潜在切片集合，未触及的切片不动。

> **贯穿例子：一次 rollout 中的五次连续编辑**
>
> 从一张雪景初始图开始，用户在一次 rollout 中依次发出五条指令：(1) “Make it a stone cottage.” 把木屋换成石屋；(2) “Add a street lamp.” 加一盏路灯；(3) “Remove the tree.” 删掉路灯后的松树；(4) “Make it nighttime.” 改成夜晚；(5) “Add string lights to the roof.” 在屋檐加串灯。每次编辑都在当前记忆的全景上执行并写回潜在历史。相机先向右平移（1–3），再向左返回（4–5）。返回时，石屋和路灯仍在，树保持被删除，夜晚和串灯叠加在之前编辑之上。这说明编辑不是只改当前画面，而是写进了模型后续检索的记忆。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在 WorldPlay 1.5 上进行，使用 100 个局部编辑和 100 个全局编辑案例，沿固定相机轨迹：先平移建立记忆，在目标可见时发出编辑，然后转开再返回。轨迹跨 68 个潜在切片（269 帧，24 fps 下 11.2 秒），编辑在潜在位置 16 发出。所有方法使用相同输入图、caption、路线、编辑点和编辑文本，seed 为 1。编辑成功由 Qwen3-VL-235B-A22B-Instruct 按 WBench 事件遵循问题判定：请求的变化可见且关键细节正确才算成功。

*主结果（表 1，节选关键列；数字来自材料）*

| 方法 | 局部 After↑ | 局部 Back↑ | 局部 LPIPS↓ | 全局 After↑ | 全局 Away↑ | 全局 Back↑ |
| --- | --- | --- | --- | --- | --- | --- |
| No edit (WorldPlay 1.5, same seed) | 0.0 | 0.0 | – | 3.0 | 3.0 | 4.0 |
| WorldPlay 1.5, prompt only | 1.0 | 4.0 | 0.098 | 3.0 | 4.0 | 3.0 |
| EditWorld | 80.0 | 86.0 | 0.413 | 38.0 | 74.0 | 75.0 |
| WorldPlay2-Fast | 18.0 | 25.0 | 0.377 | 4.0 | 6.0 | 4.0 |
| Zing-0.5 (same duration) | 6.0 | 5.0 | 0.200 | 3.0 | 4.0 | 3.0 |
| Zing-0.5 (same angles) | 4.0 | 34.0 | 0.468 | 1.0 | 3.0 | 3.0 |
| Hy-Nomas | 47.0 | 39.0 | 0.354 | 17.0 | 30.0 | 10.0 |
| WorldShop + WorldPlay 1.5 | 97.0 | 95.0 | 0.174 | 99.0 | 96.0 | 97.0 |
| WorldShop + Matrix-Game 3.5 | 97.0 | 94.0 | 0.199 | 95.0 | 75.0 | 82.0 |

数字解读：在 WorldPlay 1.5 上，WorldShop 局部 After 97.0%、Back 95.0%，全局 After 99.0%、Away 96.0%、Back 97.0%。最强基线 EditWorld 对应为局部 80.0%/86.0%，全局 38.0%/74.0%/75.0%。prompt-only 几乎无效（局部 After 1.0%），说明只改提示词不能修订已生成内容。局部 LPIPS 0.174 高于 prompt-only 的 0.098，但论文明确提醒：低差异可能只是没做编辑，必须与编辑成功一起看。用户研究中 WorldShop 在编辑和视觉质量两项的 Top-1 分别为 47.7% 和 35.9%，Top-2 为 71.9% 和 59.5%，均领先。

> **读数字前先看条件**
>
> 这些成功率是在固定相机轨迹、固定编辑点、seed 1、11.2 秒 rollout 下测得的；After/Away/Back 是独立窗口成功率，Back 不是条件保持率。Zing-0.5 因转向更慢，另设 same angles 的 31.9 秒路线单独评估。全局编辑的视觉质量分数会因刻意改变场景而下降，不能与局部编辑直接比。跨骨干结果中，Matrix-Game 3.5 的全局 Back 为 82.0%，低于 WorldPlay 1.5 的 97.0%，论文自述“持续全局变化更依赖骨干”。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持主结果数字；S2 支持用户研究结论；S3 支持跨骨干泛化及其条件性。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **更新范围：仅当前视角（Current view only）** ｜ 状态：已报告
  - 设置：只更新最新生成的块，保留原始第一帧条件；复用标准配置的 200 个案例、编辑后全景、掩码、seed 和续写噪声
  - 结果：局部 After 92.0 / Back 74.0；全局 After 85.0 / Away 39.0 / Back 44.0；局部 LPIPS 0.145
  - 判断：只改当前视角能提升 After，但 Away/Back 大幅下降，说明不更新早期记忆会导致编辑在转开和返回时丢失
- **更新范围：仅近期记忆（Recent memory only）** ｜ 状态：已报告
  - 设置：更新除第一块之外的所有存储块，保留原始第一帧条件
  - 结果：局部 After 92.0 / Back 75.0；全局 After 89.0 / Away 53.0 / Back 49.0；局部 LPIPS 0.133
  - 判断：比仅当前视角略好，但仍远低于全量更新，说明早期记忆和第一帧条件对持久性重要
- **更新范围：全部记忆 + 第一帧（完整方法）** ｜ 状态：已报告
  - 设置：更新记忆中所有受影响的观测，并在受影响时刷新第一帧条件
  - 结果：局部 After 97.0 / Back 95.0；全局 After 99.0 / Away 96.0 / Back 97.0；局部 LPIPS 0.174
  - 判断：全量更新加第一帧刷新在 Back 和全局 Away 上明显最好，支持“修订早期记忆与第一帧条件一起做”
- **处理编辑前记忆：保留并追加编辑副本（Keep）** ｜ 状态：已报告
  - 设置：保留原始记忆并追加编辑后的观测副本，同时保留原始第一帧条件
  - 结果：局部 After 91.0 / Back 71.0；全局 After 89.0 / Away 50.0 / Back 50.0；局部 LPIPS 0.200
  - 判断：保留旧记忆会让检索到旧内容，Back 成功率和场景保持都差于原地替换
- **处理编辑前记忆：原地替换（Replace，完整方法）** ｜ 状态：已报告
  - 设置：原地更新受影响的观测
  - 结果：局部 After 97.0 / Back 95.0；全局 After 99.0 / Away 96.0 / Back 97.0；局部 LPIPS 0.174
  - 判断：原地替换在 Back 成功率和局部背景 LPIPS 上均优于 Keep 和 Drop
- **处理编辑前记忆：丢弃历史并从编辑视角重启（Drop）** ｜ 状态：已报告
  - 设置：丢弃历史，从最后一个编辑后的记忆帧重启
  - 结果：局部 After 97.0 / Back 94.0；全局 After 98.0 / Away 95.0 / Back 96.0；局部 LPIPS 0.381
  - 判断：Back 成功率接近完整方法，但轨迹回到保留的编辑视角，未测试该视角之外早期区域的保持；局部背景 LPIPS 明显更差
- **图像编辑器替换（Qwen-Image-2.1 vs FLUX.1 Kontext）** ｜ 状态：已报告
  - 设置：在 50 个局部和 50 个全局编辑上替换编辑器，相同记忆和 seed，用 Gemma 4 31B-it 评判
  - 结果：局部 Back 98.0 vs 94.0；全局各窗口 94–98；LPIPS 0.082 vs 0.086
  - 判断：写回机制不绑定单一编辑器，两个编辑器结果相近
- **VLM 评判器替换（Qwen3-VL-235B vs Qwen3-VL-8B vs Gemma 4 31B）** ｜ 状态：已报告
  - 设置：用两个其他评判器重判相同视频，相同 WBench 问题、窗口和帧
  - 结果：方法排序 Kendall τ 0.89–1.00（Qwen3-VL-8B）和 0.93–1.00（Gemma 4）；两个成功问题答案一致率 94–95%，Cohen’s κ 0.88–0.91
  - 判断：结论不依赖单一评判器；未编辑视频最多被判成功 7%
- **全景编辑 vs 逐潜在切片编辑** ｜ 状态：已报告
  - 设置：对四个局部编辑，用相同指令、编辑器和相机路径，比较共享全景编辑与每帧独立编辑
  - 结果：逐帧编辑产生不一致物体（植物变色、卫星天线变形、天鹅移动、气球位置和图案变化）；全景编辑一次调用，逐潜在编辑需 42 次调用，约 40 倍编辑时间
  - 判断：共享全景给所有潜在切片一个一致物体，且便宜得多
- **相机平移轨迹上的泛化** ｜ 状态：已报告
  - 设置：在相机先平移再转向的轨迹上不加修改地应用 WorldShop，相机中心仍视为重合
  - 结果：补充视频显示编辑写入记忆正确位置，转回时重新生成编辑内容而非原场景
  - 判断：高指数权重让最中心视角主导，使共享中心假设被违反时仍可用；但这是定性补充，未给定量成功率

消融的核心结论是：编辑必须写进“足够早、足够全”的记忆，并且要原地替换而不是保留旧副本。只改当前视角或近期记忆，After 尚可但 Away/Back 崩塌；保留旧记忆会让模型检索到旧内容；丢弃历史虽然 Back 成功率接近，但轨迹回到保留的编辑视角，没有真正测试早期区域保持，且背景 LPIPS 更差。全景编辑相对逐帧编辑的优势在于一致性和成本：一次调用 vs 42 次调用。

**论文自述局限**

- 免训练意味着继承冻结骨干的失败模式和偏差，可能对某些场景、文化或风格表征不足。
- 编辑质量受外部图像编辑器上限约束：编辑后全景不协调会导致整合不佳。
- 失败案例显示编辑器错误会被忠实保留：如把鹿放在屋顶、把灯塔插进小屋中间；编辑也可能扩散到目标之外（如相邻屋顶也变绿）。
- 局部编辑依赖 Grounding DINO 检测目标区域，掩码和编辑器鲁棒性在补充材料中仅做定性测试。
- 共享相机中心假设主要适用于旋转轨迹；平移轨迹仅做定性补充。
- 更广泛影响：可能被滥用来制造逼真但虚构的视频，需明确标注为合成内容。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- WorldShop 是免训练、免架构修改的 in-rollout 世界编辑框架，把模型上下文记忆作为编辑界面。
- 在 WorldPlay 1.5 上，局部编辑 After 97.0%、Back 95.0%，全局编辑 After 99.0%、Away 96.0%、Back 97.0%，优于材料中所有基线。
- 支持物体替换、插入、删除和全局重风格化，可由文本或参考图引导。
- 在 Matrix-Game 3.5 上局部编辑表现接近（After 97.0%、Back 94.0%），全局 Back 为 82.0%，仍高于基线但低于 WorldPlay 1.5。
- 用户研究中 WorldShop 在编辑和视觉质量两项均获最高 Top-1 和 Top-2 票率。
- 消融表明全量更新记忆并原地替换、刷新第一帧条件对持久性关键；全景编辑比逐帧编辑一致且约便宜 40 倍。

**结论成立的条件**

- 主结果在固定相机轨迹（以旋转为主）、固定编辑点、seed 1、11.2 秒 rollout 下测得；After/Away/Back 是独立窗口成功率。
- 编辑成功由 VLM 评判器按 WBench 问题判定；换用两个其他评判器排序基本不变，但仍是自动评判。
- 局部编辑的场景保持用 LPIPS 衡量，需与编辑成功一起解读；全局编辑的视觉质量分数会因刻意改场景而下降。
- 全景构建假设共享相机中心；平移轨迹仅定性验证。
- 编辑质量受外部图像编辑器（Qwen-Image-2.1 或 FLUX.1 Kontext）和 Grounding DINO 检测能力约束。

**仍不确定或未覆盖的部分**

- 材料未报告在更长 rollout、更多连续编辑或更复杂相机运动下的定量成功率。
- 平移轨迹的泛化只有补充视频的定性展示，没有定量指标。
- 掩码和编辑器鲁棒性（小物体、多实例、歧义术语）只有定性示例，没有系统成功率。
- 失败案例显示编辑器错误会被保留，但材料未给出失败率统计。
- 与其他同方向工作的系统比较需与其他篇的证据对照后再比较；本篇材料只提供其自身基线对比。

> **带走一句话**
>
> 在自回归世界模型里，想让编辑持久，别只改当前画面或提示词——把修改写进模型检索的记忆，并让所有重叠观测对同一个编辑达成一致。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.3 表 1 — “WorldShop + WorldPlay 1.5 [33] 97.0 95.0 0.174 99.0 96.0 97.0” 支持：主结果中 WorldShop 在 WorldPlay 1.5 上的局部和全局编辑成功率
- **[S2]** §4.3 表 2 — “WorldShop (ours) 47.7 71.9 35.9 59.5” 支持：用户研究中 WorldShop 在编辑和视觉质量两项的 Top-1/Top-2 票率最高
- **[S3]** §4.3 表 1 — “WorldShop + Matrix-Game 3.5 [29] 97.0 94.0 0.199 95.0 75.0 82.0” 支持：跨骨干泛化结果：局部接近，全局 Back 较低
- **[S4]** §3.2 公式 (1) — “wi(ω) = (ϕi(ω) + 10−3)64” 支持：全景拼接的羽化权重公式，高指数让最中心视角主导
- **[S5]** §3.3 公式 (4) — “∆z = Enc(F′) − Enc(F)” 支持：写回时用 VAE 编码差值而非直接替换记忆
- **[S6]** §4.4 表 3 — “Current view only 92.0 74.0 0.145 85.0 39.0 44.0 0.695 0.697” 支持：消融：只更新当前视角导致 Away/Back 大幅下降
- **[S7]** §4.4 表 3 — “Replace in place (ours) 97.0 95.0 0.174 99.0 96.0 97.0 0.688 0.692” 支持：消融：原地替换优于保留旧记忆和丢弃历史
- **[S8]** §4.1 实现细节 — “On a single NVIDIA H100, generating a 269-frame rollout takes about 205 s, and each edit adds about 10s” 支持：编辑开销约为 rollout 时间的 5%
- **[S9]** §5 Limitations — “Because it operates on a frozen world model, it inherits the backbone’s failure modes and biases” 支持：论文自述局限：继承骨干失败模式和偏差
- **[S10]** §5 Limitations — “Edit quality is likewise bounded by the external image editor” 支持：论文自述局限：编辑质量受外部图像编辑器上限约束
- **[S11]** 补充材料 §4.3 — “the panorama is edited with a single editor call, whereas per-latent editing needs one call per memory latent (42 here), about 40× the editing time.” 支持：全景编辑相对逐潜在编辑的成本优势
- **[S12]** 补充材料 §4.2 — “the ranking of methods is nearly unchanged (Kendall τ of 0.89–1.00 for Qwen3-VL-8B and 0.93–1.00 for Gemma 4 over the five columns)” 支持：评判器替换后方法排序基本不变
- **[S13]** §1 Introduction — “WorldShop achieves 97.0% and 99.0% edit success on local and global edits, respectively, compared with 80.0% and 38.0% for the strongest baseline.” 支持：摘要与引言中的主结果对比
- **[S14]** §3.1 Memory and Editing Objective — “Editing the displayed frame alone leaves the history available to retrieval unchanged.” 支持：问题缺口：只改当前帧不改记忆会导致旧内容被检索回来

**论文自述局限**

- 免训练意味着继承冻结骨干的失败模式和偏差，可能对某些场景、文化或风格表征不足。
- 编辑质量受外部图像编辑器上限约束：编辑后全景不协调会导致整合不佳。
- 失败案例显示编辑器错误会被忠实保留（如鹿放在屋顶、灯塔插进小屋中间），编辑也可能扩散到目标之外。
- 局部编辑依赖 Grounding DINO 检测目标区域，掩码和编辑器鲁棒性仅做定性测试。
- 共享相机中心假设主要适用于旋转轨迹；平移轨迹仅做定性补充。
- 可能被滥用来制造逼真但虚构的视频，需明确标注为合成内容。

**建议后续验证**

- 在更长 rollout、更多连续编辑和更复杂相机运动（含显著平移）下定量评估编辑持久性。
- 系统统计掩码和编辑器在失败案例中的失败率，而非仅定性展示。
- 在更多世界模型骨干上验证跨骨干泛化，尤其是全局编辑的持久性。
- 用人工评估或更细粒度指标检验 VLM 评判器未覆盖的编辑质量维度（如物理合理性、时序一致性）。
- 测试不同图像编辑器与检测器组合对局部编辑成功率和场景保持的影响。

---

## 论文 B｜Motion World Models for Robot Control

> **本篇主线：**用视图平铺让一个预训练视频扩散模型同时预测RGB、运动与深度，再以内部特征驱动离散动作块。

- 方向：WAM
- 任务：WAM · arXiv cs.RO
- 原文链接：https://arxiv.org/abs/2612.41448v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

机器人学习里，视觉世界模型（visual world models）试图预测未来画面或潜在表示，用来支撑规划、策略评估和基于模型的强化学习。近年的视觉-语言-动作（VLA）研究进一步把“预测未来视觉”与“指令条件下的行为克隆”连起来，形成世界-动作模型（WAM）这条线。论文指出，这类策略底下的视觉世界模型往往受益于视频预训练，因为大规模通用视频数据提供了外观与时间先验。

但只预测 RGB 有一个现实问题：场景变化（物体怎么动、手往哪走）和空间结构（谁近谁远）都只能从外观里间接学。于是近期工作把预测目标扩展到点轨迹、稠密像素运动、深度等。论文的出发点是：这些额外目标对控制有用，但怎么把它们塞进一个预训练视频骨干，同时不把参数和数据开销撑爆，是一个尚未解决好的工程与建模问题。

这篇论文值得读的地方在于它给了一个“极简复用”的答案：不新增模态分支、不新增跨模态注意力，而是把相机视角和三种模态图像平铺进同一张图像网格，让一个预训练视频扩散 Transformer 一起处理；控制端则只读一次前向的内部特征，不解码未来视频。它同时报告了仿真（CALVIN）和真实单臂/双臂机器人上的结果，以及一组较系统的消融。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于“视觉世界模型 + 行为克隆”这条线，具体落在世界-动作模型（WAM）的范畴：用一个预测未来的视觉模型提供特征，再由一个动作头输出机器人动作。论文把它命名为 Motion World Models（MWMs）。

任务设定是语言条件视觉运动策略：给定当前 RGB 观测（可多相机）、机器人本体状态和一条语言指令，策略输出一个长度为 H 的连续动作块，并用演示数据做行为克隆。成功标准在仿真里是 CALVIN ABC→D 的平均任务链长度（最多 5 个任务），在真实机器人上是任务完成率、放置误差等。

*任务输入输出与成功标准（据材料 §3.1、§4.1、§4.2）*

| 项目 | 设定 |
| --- | --- |
| 输入 | 当前 RGB 图像（多视角）、语言指令、机器人本体状态 |
| 输出 | H 步动作块（CALVIN 为 17 步×7 维，执行前 12 步后重规划） |
| 训练信号 | 演示动作的行为克隆（离散 bin 交叉熵） |
| 仿真成功标准 | CALVIN ABC→D 平均序列长度（1000 条链，每条最多 5 任务） |
| 真实成功标准 | 水果装篮数量、对齐误差与 2cm 内数量、锅放灶台成功率 |

需要强调一个约束：论文的视觉条件始终只有 RGB。运动与深度是“预测目标/监督信号”，不是推理时的输入；真实机器人上相机虽然能测深度，但策略不读深度。这一点决定了它和 RGB-D 输入类方法的可比性边界。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法大致分两路。一路是 RGB-only 世界模型：只预测外观，场景变化和几何结构要靠网络从像素里自己悟。另一路是多模态预测：把运动、深度等作为额外目标，但为了处理不同模态，往往要扩展骨干——加模态专用分支、加分支间交叉注意力。论文点名 RynnWorld-4D 作为后者的代表：它复制预训练 Transformer 组件、引入十个跨模态注意力模块，其发布的训练配置在原始 5B 视频骨干上增加了约 9.82B 参数，并在 254.4M 帧上训练，且报告没有这种大规模预训练时预测会明显变差；它在策略学习阶段冻结世界模型，策略只用单个头相机视角，深度分支需要直接提供或在线从 RGB 估计。

另一类相关工作是“用内部特征控制、不解码未来视频”，例如 Fast-WAM 在推理时省略未来预测、DiT4DiT 用中间去噪特征条件化动作。论文承认自己的训练框架与这些 WAM 架构正交，可以接入它们的训练管线。

**既有路线与局限**

- RGB-only 世界模型：只预测外观，运动与几何只能间接学；论文消融显示其控制分数低于多模态版本。
- 多模态分支式世界模型（如 RynnWorld-4D 风格）：需要复制骨干组件和跨模态注意力，参数与数据开销大；论文的复现式消融中，双分支版本在两种检查点规则下都低于共享骨干版本。
- 单模态运动预测（DAWN 风格）：只预测稠密像素运动，论文消融中其控制分数低于 RGB+运动+深度三模态。
- 冻结世界模型做策略：论文的适配消融显示，冻结第一阶段适配器明显低于继续联合训练。

> **缺口一句话**
>
> 多模态未来预测对控制有用，但现有做法要么只给 RGB，要么为多模态付出分支与跨模态注意力的参数/数据代价；缺一个“不扩骨干、只用 RGB 条件、还能把运动与深度监督塞进同一个预训练视频模型”的方案。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“多模态怎么进骨干”这个环节，而不是改动作头结构或换更强的视觉编码器。核心观察是：预训练视频扩散模型本身就是一个处理“图像序列”的模型，而 RGB、运动图、深度图都可以表示成三通道图像。既然如此，就不必为每种模态开分支，而是把它们当成同一张图像网格里的不同瓦片（tile），让同一个 VAE 和 DiT 一起处理。

> **改动逻辑**
>
> 把“模态”问题转化为“空间布局”问题：每个相机-模态对占一个固定瓦片，行是相机、列是模态（或反之），整段视频的布局固定。这样预训练骨干的权重、VAE、文本编码器全部原样复用，只训练 LoRA 适配器；不需要模态专用分支，也不需要分支间交叉注意力。

控制端的第二个取舍是“只读特征、不解码”。Action Expert 取 DiT 最后一个块的单次前向特征，与语言 token、机器人状态 token、可学习动作查询拼接，一次前向输出动作块。推理时不解码未来 RGB/运动/深度图像，因此省掉了迭代去噪和 VAE 解码的开销。

> **借力点、代价与适用边界**
>
> 借力点：预训练视频模型的外观与时间先验，以及“图像即模态”的表示统一。代价：所有模态共享同一套注意力与容量，瓦片分辨率受限（CALVIN 每瓦片 128×128），且需要预先定义固定的网格布局；运动图由 RAFT 在固定时间偏移上估计并编码为 HSV 图，深度在无记录时由 Video Depth Anything 估计，这些目标本身有估计误差。适用边界：视觉条件只有 RGB；论文的消融都在 CALVIN 与三个真实任务上，未报告其他机器人平台或更大规模数据下的表现。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

MWMs 由两部分组成：Motion Dreamer（把预训练视频扩散模型改造成多模态未来预测器）和 Action Expert（把内部特征映射成动作块）。训练分两阶段：第一阶段用 LoRA 微调 DiT 做多模态未来预测；第二阶段在动作监督下联合更新 Action Expert 和第一阶段的 LoRA，基础 DiT、VAE、文本编码器始终冻结。

*输入输出与关键组件（据材料 §3.3–§3.5）*

| 组件 | 输入 | 输出/作用 |
| --- | --- | --- |
| Motion Dreamer | 当前 RGB 瓦片 + 语言指令 | 未来 RGB、稠密像素运动、相对深度的平铺视频 |
| Action Expert | DiT 末块特征、语言 token、状态 token、动作查询 | H 步动作的 256-bin 分布 |
| 视图平铺 | 多相机 × 三模态 | 固定网格的平铺帧/平铺片段 |
| 训练 | 演示数据 | 阶段1：潜空间流匹配；阶段2：动作 bin 交叉熵 |

**从输入到输出的操作步骤**

1. **构造多模态目标**：用 RAFT 在固定时间偏移上估计帧间稠密像素运动，编码为 HSV 派生的 RGB 图（色相表方向，饱和度与明度表逐帧归一化幅值）；深度用记录的深度，否则用 Video Depth Anything 估计，逐帧归一化后复制到三个通道。三者都成为三通道图像。
2. **视图平铺**：把每个相机-模态对放进固定、不重叠的瓦片，组成一张图像网格；每个数据集的行列布局固定。未使用的相机槽位补零且不计入预测损失。条件帧只填 RGB 瓦片，运动与深度瓦片为黑；未来帧填全部模态瓦片。
3. **第一阶段：多模态视频适配**：用 LoRA 微调 Wan2.2-TI2V-5B 的 DiT，在平铺片段上做潜空间流匹配，联合预测未来 RGB、运动、深度。基础 DiT、VAE、文本编码器冻结。
4. **第二阶段：联合策略训练**：Action Expert 取 DiT 最后一个块的单次前向特征，与池化投影后的语言 token、状态 token、H 个可学习动作查询拼接；每个查询输出该步各动作维度的 256-bin 分布，用演示动作 bin 的交叉熵训练，同时继续更新第一阶段 LoRA。
5. **推理**：给定当前 RGB、指令和状态，一次 DiT 前向取特征，Action Expert 一次前向输出动作块；执行前若干步后重规划。不解码未来视频，也不做迭代去噪。

**公式**

```text
$\mathcal{L}_{\mathrm{Plus}}=\tfrac{1}{2}\bigl(\mathcal{L}_{\mathrm{CE}}^{(1)}+\mathcal{L}_{\mathrm{CE}}^{(2)}\bigr)+\lambda\mathcal{L}_{\mathrm{cons}}$
```

**白话：**白话解释：MWMs-Plus 对同一观测做两次独立的小幅图像平移，分别算动作 bin 的交叉熵，再对两次预测分布加一个对称 KL 一致性项；λ 控制一致性权重。论文消融里 λ=1、平移 4 像素（夹爪 2 像素）最好。

> **贯穿例子：CALVIN 上的一个重规划点**
>
> 假设当前是 CALVIN 的静态相机与夹爪相机两路 RGB，指令是“旋转方块”。视图平铺把两路相机作为行、RGB/运动/深度作为列，组成 2×3 网格，每瓦片 128×128。条件帧只填两路 RGB，运动与深度瓦片为黑。Motion Dreamer 预测未来 16 帧的平铺视频：RGB 瓦片给出外观变化，运动瓦片用色相表示像素往哪走，深度瓦片给出相对远近。Action Expert 不读这些解码图像，而是读 DiT 末块特征，一次前向输出 17 步动作的 256-bin 分布，执行前 12 步后重规划。论文图 3 展示了这个任务在第二个重规划点的预测与后续仿真观测的对照。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

仿真主实验是 CALVIN ABC→D：在场景 A、B、C 上训练，在 D 上测试；每个种子评估 1000 条最多 5 个任务的指令链，指标是平均完成长度。策略观察两路 RGB、指令和机器人状态，预测 17 步动作，执行 12 步后重规划。两个训练阶段都只用 CALVIN ABC，没有额外数据集。

*CALVIN ABC→D 主结果（据材料表 1，仅列无额外数据行）*

| 方法 | 额外数据 | 平均长度 |
| --- | --- | --- |
| DAWN | × | 4.00 |
| Seer-Large | × | 4.28 |
| VLA-Adapter-Pro‡ | × | 4.40 |
| FLOWER | × | 4.44 |
| SLIM | × | 4.56 |
| GeomVLA (RGB-D)‡ | × | 4.58 |
| MAST-VLA (RGB-D) | × | 4.65 |
| MWMs (Ours) | × | 4.63 |
| MWMs-Plus (Ours) | × | 4.74 |

读数字：在“无额外数据”这一组里，MWMs 的 4.63 和 MWMs-Plus 的 4.74 处于前列；MWMs-Plus 的 4.74 高于同组所有无额外数据基线，包括使用 RGB-D 观测的 MAST-VLA（4.65）。但表 1 中带额外数据的方法（如 MMaDA-VLA 4.78、Xiaomi-Robotics-0 4.75）分数更高，论文用“Extra data”列明确区分，不能直接混比。

真实机器人上，论文报告三个任务：单臂 xArm7 水果装篮、单臂水果对齐、双臂 Galaxea A1X 锅放灶台。与同演示数据训练的 RGB 世界模型相比，MWMs 在装篮中平均装 3.30 个水果对 1.70 个（总数 33/50 对 17/50，全装完 4/10 对 0/10）；对齐平均误差 4.74cm 对 5.19cm，2cm 内 32/50 对 28/50；双臂任务成功率 3/10 对 0/10。与预训练过的 π0.5 相比，对齐误差 π0.5 更低（3.87cm 对 4.74cm），但 MWMs 在 2cm 内总数更多（32/50 对 29/50），双臂任务 MWMs 3/10 对 π0.5 1/10。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持 CALVIN 主结果与无额外数据条件；S2 支持真实装篮结果；S3 支持双臂任务结果。

> **读数字前先看条件**
>
> 第一，CALVIN 表 1 混有“额外数据”和“本地复测‡”两类行，论文用列标记区分；MWMs 的 4.74 是种子 31337 第 16000 步的检查点，三种子均值是 4.692±0.059（表 2 行 11），不是 4.74。第二，真实任务样本量小（装篮 10 集、对齐 10 个固定布局、双臂 10 次），标准差大。第三，真实机器人上 MWMs 与 RGB 世界模型共享同一 Action Expert 和 LoRA 训练配方，差异主要来自预测目标。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **预测目标：RGB-only vs 运动 vs 深度 vs 三模态** ｜ 状态：已报告
  - 设置：CALVIN，同一 Action Expert，三随机种子，20,000 步；比较 RGB、运动、RGB+深度、RGB+运动、RGB+运动+深度
  - 结果：Head+LoRA 下 min val.：RGB 4.353，运动 4.077，RGB+深度 4.414，RGB+运动 4.271，三模态 4.528；last：三模态 4.512
  - 判断：三模态联合预测在两种检查点规则下均值最高；单模态运动低于 RGB-only
- **共享骨干 vs 双分支（RynnWorld-4D 风格）** ｜ 状态：已报告
  - 设置：RGB+运动，双分支用分支间双向交叉注意力、共享冻结 Wan 权重、各自 LoRA；与共享骨干的 RGB+运动变体同网格同动作解码器
  - 结果：Head+LoRA 下双分支 min val. 3.742、last 3.784；共享骨干 RGB+运动 min val. 4.271、last 4.505
  - 判断：共享骨干在两种训练方式和两种检查点规则下都优于双分支
- **第二阶段是否继续训练 LoRA** ｜ 状态：已报告
  - 设置：Head only（冻结骨干 LoRA）vs Head+LoRA（联合更新）
  - 结果：所有有完整结果的变体在 Head+LoRA 下都更高，例如三模态 min val. 3.517→4.528
  - 判断：动作监督下继续适配骨干 LoRA 是关键
- **动作解码器：L1 / 动作扩散 / 离散分类** ｜ 状态：已报告
  - 设置：同一 Motion Dreamer 初始化与 Head+LoRA 训练，三随机种子
  - 结果：min val.：L1 3.705，扩散 4.199，离散 4.528；last：3.991 / 4.201 / 4.512
  - 判断：离散 bin 分类在两种检查点规则下最好
- **额外视觉特征（DINOv3）** ｜ 状态：已报告
  - 设置：在完整 MWMs 上加入冻结 DINOv3-B/16 特征
  - 结果：Head+LoRA min val. 4.442 vs 4.528，last 4.491 vs 4.512；论文称跨种子无一致增益
  - 判断：Motion Dreamer 特征已足够，额外视觉编码器无稳定收益
- **执行步数（重规划间隔）** ｜ 状态：已报告
  - 设置：两个固定检查点，预测 17 步动作，改变执行步数
  - 结果：MWMs-Plus 在 12 步最高 4.743；8–17 步相近；6–7 步下降。MWMs (Linear) 在 12 步最高 4.598
  - 判断：默认执行 12 步在该设置下合理；更频繁重规划不提升
- **MWMs-Plus 正则化：平移+一致性、Fourier 状态编码、未来潜变量噪声重采样** ｜ 状态：已报告
  - 设置：以 MWMs (Linear) 继续 rank-32 适配器为参照，三随机种子
  - 结果：平移 4px+λ=1 一致性 min val. 4.577、last 4.643（参照 4.432/4.543）；平移 16px 降到 4.215；Fourier 状态特征 last 4.610；重采样噪声 min val. 4.339
  - 判断：小幅平移加一致性有效，过大平移有害；Fourier 状态与噪声重采样有小幅或混合收益
- **多模态预测对 RGB 生成质量的影响** ｜ 状态：已报告
  - 设置：CALVIN ABC 与 DROID 子集上训练第一阶段检查点，预测 16 帧，DreamSim 越低越好；运动/深度用 PSNR
  - 结果：各去噪步数下三模态 DreamSim 最低；4 步去噪的完整模型已优于 16 步的 RGB-only；直接预测运动/深度 PSNR 高于从 RGB 预测中提取
  - 判断：运动与深度监督不仅帮控制，也提升 RGB 预测本身
- **推理延迟与显存** ｜ 状态：已报告
  - 设置：RTX 5090，合成 CALVIN 输入，缓存文本嵌入与每步编码文本两种设置
  - 结果：缓存文本时 MWMs-Plus 97.0 ms/plan、8.1 ms/action、10.85 GiB；每步编码文本时 136.5 ms/plan、11.4 ms/action、21.43 GiB
  - 判断：缓存指令嵌入时延迟与 VPP 相当且每动作更低；每步编码文本时显存翻倍
- **真实机器人上的组件消融（如去掉运动或深度）** ｜ 状态：未报告
  - 设置：材料只报告了 MWMs 与 RGB 世界模型的对比，未报告真实任务上的逐模态消融
  - 结果：材料未提供
  - 判断：真实任务上各模态的独立贡献未在材料中报告
- **跨机器人平台/更大规模数据的泛化消融** ｜ 状态：材料缺失
  - 设置：材料只覆盖 CALVIN 与三个真实任务
  - 结果：材料未提供
  - 判断：无法从现有材料判断其他平台上的表现

把这些消融串起来看，论文的主张有三条支撑：第一，多模态联合预测（RGB+运动+深度）比 RGB-only 和任何两模态组合都好，且单模态运动预测反而低于 RGB-only，说明“加模态”不是越多越好，而是要看组合；第二，共享骨干的视图平铺优于双分支跨注意力，这是它相对 RynnWorld-4D 风格设计的核心取舍；第三，动作监督下继续训练 LoRA 比冻结骨干明显更好，说明第一阶段的多模态适配不是终点，第二阶段还在重塑特征。动作解码器方面，离散 bin 分类优于 L1 和动作扩散。

需要区分“观察”和“推测”：以上分数是论文在 CALVIN 三随机种子上的实测；至于为什么三模态最好、为什么双分支差，论文没有给出机制层面的因果解释，只能从结果推断共享骨干更充分地复用了预训练先验。真实机器人上只对比了 MWMs 与 RGB 世界模型，没有逐模态消融，因此“运动与深度各自贡献多少”在真实任务上仍是未报告项。

**论文自述局限（据材料）**

- 材料未明确列出独立的“局限”章节；结论部分只总结方法与结果，未自述局限。
- 从材料可读出的边界：视觉条件仅 RGB；运动图依赖 RAFT 在固定偏移上的估计，深度在无记录时依赖 Video Depth Anything 估计。
- 真实任务样本量小（10 集/10 次），双臂任务成功率 3/10，论文称高精度双臂操作对各类策略仍是挑战。
- CALVIN 结果依赖特定检查点选择（种子 31337 第 16000 步），三种子均值低于单检查点分数。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 用视图平铺把多相机与 RGB/运动/深度放进同一图像网格，可在不新增模态分支和跨模态注意力的前提下，让一个预训练视频 DiT 联合预测三种目标。
- 在 CALVIN ABC→D 上，仅用 CALVIN ABC 训练时，MWMs 与 MWMs-Plus 分别达到 4.63 和 4.74 的平均序列长度（单检查点），三模态联合预测在消融中优于 RGB-only 与两模态组合。
- 动作监督下继续训练骨干 LoRA 优于冻结；离散 bin 动作解码优于 L1 与动作扩散。
- 在三个真实机器人任务上，MWMs 优于同演示数据训练的 RGB 世界模型；与 π0.5 相比各有胜负。
- 运动与深度监督也提升 RGB 预测质量（DreamSim 更低，直接预测运动/深度 PSNR 更高）。

**结论成立的条件**

- 视觉条件只有 RGB；运动与深度是监督目标，不是推理输入。
- 预训练骨干为 Wan2.2-TI2V-5B，适配用 LoRA；基础 DiT、VAE、文本编码器冻结。
- CALVIN 结果在 1000 条链、执行 12 步后重规划、两路 RGB 输入的协议下测得；单检查点分数与三种子均值不同。
- 真实任务结果基于 10 集/10 次的小样本，且 MWMs 与 RGB 世界模型共享同一动作头与训练配方。
- 视图平铺布局按数据集固定，瓦片分辨率受限（CALVIN 128×128，真实任务 128×160）。

**仍不确定或未覆盖的部分**

- 真实机器人上没有逐模态消融，运动与深度各自的贡献未报告。
- 材料未报告其他机器人平台、更大规模数据或更长任务链上的表现。
- 运动图由 RAFT 固定偏移估计、深度由 Video Depth Anything 估计，这些估计误差对控制的影响未单独分析。
- 与同方向其他工作的系统比较需与其他篇的证据对照后再比较；本篇材料不足以给出统一排名。
- 论文未明确自述局限，上述边界是从实验设置与结果条件中读出的。

> **带走一句话**
>
> MWMs 的贡献不是“多预测两个模态”，而是用视图平铺把多模态塞进同一个预训练视频骨干，并用“只读特征、不解码”的动作头把预测能力转成控制；它的收益在 CALVIN 与三个小样本真实任务上成立，跨平台与逐模态贡献仍需验证。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.1 表 1 及正文 — “Using only CALVIN ABC for both training stages, the best evaluated MWMs and MWMs-Plus checkpoints reach 4.625 and 4.743, respectively.” 支持：CALVIN 主结果：仅用 CALVIN ABC 训练时 MWMs 与 MWMs-Plus 的单检查点分数。
- **[S2]** §4.2 表 6 及正文 — “In fruit packing, MWMs pack nearly twice as many fruits as RGB world models (33 vs. 17) and pack all five in 4 of 10 episodes (Tab. 6).” 支持：真实单臂装篮任务上 MWMs 优于 RGB 世界模型。
- **[S3]** §4.2 表 8 及正文 — “In the bimanual task, MWMs achieve the highest success rate (3 of 10 trials), whereas RGB world models complete no transfers (Tab. 8).” 支持：真实双臂任务上 MWMs 成功率高于 RGB 世界模型。
- **[S4]** §2.2 对 RynnWorld-4D 的描述 — “Its released training configuration adds approximately 9.82B parameters to the original 5B video backbone.” 支持：多模态分支式做法参数开销大，是论文选择共享骨干的动机。
- **[S5]** §3.3 视图平铺 — “View tiling arranges all camera views and modality images into fixed, non-overlapping tiles of one image grid.” 支持：方法核心：用视图平铺把多相机与多模态放进同一图像网格。
- **[S6]** §3.4 Action Expert — “Following VPP [20], we extract the last DiT block’s features in one pass per observation, bypassing iterative video denoising and VAE decoding.” 支持：控制端只读单次前向特征、不解码未来视频。
- **[S7]** §4.1.1 表 2 行 9 与行 8 — “Our shared-backbone variant outperforms the dual-branch variant under both head-only training and joint adaptation across both checkpoint rules.” 支持：共享骨干优于双分支跨注意力设计。
- **[S8]** §4.1.1 表 2 行 9 与行 3 — “With joint adaptation, it outperforms RGB-only prediction and its padded-feature control (rows 2–2), motion-only prediction (row 2), and both two-modality variants (rows 2–2).” 支持：三模态联合预测在消融中优于 RGB-only、单模态运动与两模态组合。
- **[S9]** §4.1.2 表 3 — “Discrete classification achieves the highest mean under both checkpoint rules in Tab. 3, outperforming L1 regression and action diffusion.” 支持：离散 bin 动作解码优于 L1 与动作扩散。
- **[S10]** §4.3 表 9 及正文 — “Adding motion and depth targets lowers RGB DreamSim at every denoising budget on both datasets (Fig. 8).” 支持：运动与深度监督提升 RGB 预测质量。
- **[S11]** §4.1.4 表 4 — “With cached instruction embeddings, MWMs-Plus match VPP in latency per plan and achieve lower latency per executed action (8.1 ms), fitting within 10.85 GiB of GPU memory.” 支持：推理延迟与显存条件：缓存文本嵌入时 8.1 ms/action、10.85 GiB。
- **[S12]** §4.1.1 表 2 行 11 — “With the same prediction targets, the complete MWMs-Plus recipe reaches $4.692{\color[rgb]{0.5016,0.5252,0.6197}\scriptstyle\,\pm\,0.059}$ at step 16,000 and $4.658{\color[rgb]{0.5016,0.5252,0.6197}\scriptstyle\,\pm\,0.044}$ at step 20,000 (row 2).” 支持：MWMs-Plus 三随机种子均值与单检查点 4.743 的区别。
- **[S13]** §4.2 表 7 及正文 — “In fruit alignment, MWMs reach lower mean error and place more fruits within 2 cm (Tab. 7).” 支持：真实对齐任务上 MWMs 优于 RGB 世界模型。
- **[S14]** §4.2 与 π0.5 对比段 — “In fruit alignment, $\pi_{0.5}$ reaches lower mean error and 2 of 10 all-five episodes, whereas MWMs—adapted from Wan2.2-TI2V-5B without extra robot pretraining—place more fruits overall within the 2 cm tolerance (32/50 vs. 29/50).” 支持：与 π0.5 对比各有胜负，需带条件解读。
- **[S15]** §3.5 MWMs training — “In stage 2, joint training updates the Action Expert parameters $\theta$ together with the stage-1 LoRA $\phi$, using only a cross-entropy loss $\mathcal{L}_{\mathrm{CE}}$ on demonstrated action bins.” 支持：第二阶段联合训练 Action Expert 与第一阶段 LoRA。
- **[S16]** §3.6 MWMs-Plus 公式 (1) — “$\displaystyle\mathcal{L}_{\mathrm{Plus}}$ | $\displaystyle=\tfrac{1}{2}\bigl(\mathcal{L}_{\mathrm{CE}}^{(1)}+\mathcal{L}_{\mathrm{CE}}^{(2)}\bigr)+\lambda\mathcal{L}_{\mathrm{cons}},$” 支持：MWMs-Plus 的一致性正则目标。

**论文自述局限**

- 材料未明确列出论文自述局限；结论部分只总结方法与结果，未自述局限。
- 从材料可读出的边界：视觉条件仅 RGB；运动图依赖 RAFT 在固定偏移上的估计，深度在无记录时依赖 Video Depth Anything 估计。
- 真实任务样本量小（装篮 10 集、对齐 10 个固定布局、双臂 10 次），双臂任务成功率 3/10，论文称高精度双臂操作对各类策略仍是挑战。
- CALVIN 主表分数依赖特定检查点选择（种子 31337 第 16000 步），三随机种子均值低于单检查点分数。

**建议后续验证**

- 在真实机器人上补做逐模态消融（RGB-only、RGB+运动、RGB+深度、三模态），确认运动与深度各自的贡献。
- 在更多机器人平台、更大规模演示数据和更长任务链上验证视图平铺与共享骨干的泛化性。
- 单独分析 RAFT 运动估计与 Video Depth Anything 深度估计的误差对控制性能的影响。
- 与同方向其他工作在同一协议、同一数据条件下做对照后再比较排名。
- 验证视图平铺布局变化（行列安排、瓦片分辨率）对控制与预测质量的影响。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41448/fig-01.png)

*图 1：Figure 1 : Conceptual comparison: MWMs predict RGB, motion, and depth with one shared backbone. (a) RGB world models predict appearance only. (b) RynnWorld-4D [ 62 ] adds modality-specific branches and cross attention between modality branches. (c) MWMs use view tiling to combine camera views and modality images in one image grid. One pretrained video DiT with LoRA jointly predicts future RGB, dense pixel motion, and relative depth with RGB-only visual conditioning, without extra modality branches or cross attention between them. ｜ 出处：https://arxiv.org/html/2612.41448v1/teaser.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41448/fig-02.png)

*图 2：Figure 2 : Overview of MWMs. Stage 1 trains the Motion Dreamer’s LoRA $\phi$ for joint RGB, dense pixel motion, and relative-depth prediction. Stage 2 jointly trains $\phi$ and the Action Expert parameters $\theta$ using a cross-entropy loss on demonstrated action bins. The Action Expert predicts action chunks from single-pass DiT features, language, and robot state. The DROID [ 23 ] panel shows recorded future RGB with motion and relative-depth targets derived from the recorded clip. Solid arrows show forward computation, and dotted arrows show gradient flow during training. Badges mark the stages in which each component is trainable, and locks mark frozen weights. ｜ 出处：https://arxiv.org/html/2612.41448v1/method_overview.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41448/fig-03.png)

*图 3：Figure 3 : Motion Dreamer predictions during block rotation on CALVIN. Left: the current RGB conditioning frame, with black motion and depth tiles. Top right: stage 1 predictions of RGB, dense pixel motion, and relative depth at five future steps. Middle right: directions recovered from the predicted motion tiles, shown on faded predicted RGB with arrow lengths normalized per tile. Bottom right: actual static and gripper RGB observations after the same numbers of executed actions. Predictions are decoded with sixteen denoising steps for visualization; the policy uses single-pass DiT features and decodes no video. More examples appear in Fig. S5 . ｜ 出处：https://arxiv.org/html/2612.41448v1/motion_dreamer_calvin.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41448/fig-04.jpg)

*图 4：Figure 5 : Real-world robots. Left: single-arm xArm7 with a static and a wrist camera, used for fruit packing and alignment. Right: bimanual Galaxea A1X with a static camera and two wrist cameras, used to move a pot onto the left stove burner. ｜ 出处：https://arxiv.org/html/2612.41448v1/figures/xarm7_realworld.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41448/fig-05.png)

*图 5：Figure 6 : Camera views and rollout snapshots. Top row (xArm7 fruit alignment): (a) static RealSense D435 view and (b) wrist RealSense D405 view during grasping, with static views of (c) a randomized initial layout and (d) the aligned final layout produced by MWMs (mean error 0.90 cm). Bottom row (Galaxea A1X pot on stove): (e) left wrist D405, (f) static ZED 2, and (g) right wrist D405 views during bimanual grasping and transfer, with (h) the final placement on the left burner produced by MWMs (error 1.72 cm). ｜ 出处：https://arxiv.org/html/2612.41448v1/realworld_camera_views.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.41448/fig-06.png)

*图 6：Figure 7 : Motion Dreamer predictions during real-world rollouts. (a) xArm7 fruit alignment with a $2\times 3$ image grid (static and wrist rows; RGB, dense pixel motion, and relative depth columns). (b) Galaxea A1X pot on stove with a $3\times 3$ image grid (RGB, dense pixel motion, and relative depth rows; left-wrist, static, and right-wrist columns). Left: the current RGB conditioning frame, with black motion and depth tiles. Top right: stage 1 predictions at five future steps; brighter depth denotes closer. Middle right: directions recovered from the predicted motion tiles, shown on faded predicted RGB. Bottom right: recorded RGB views after the same numbers of executed actions. Predictions are decoded with sixteen denoising steps for visualization; the policy uses single-pass DiT features and decodes no video. More examples appear in Figs. S1 and S2 . ｜ 出处：https://arxiv.org/html/2612.41448v1/motion_dreamer_realworld_main.png*

---

## 综合判断

两篇工作都把“预训练世界模型如何低成本适配新目标”作为核心设计问题，但适配的环节不同：A 改的是模型检索的记忆内容，通过统一全景和潜在差分写回，让编辑在回访时持久，不训练、不改架构；B 改的是多模态目标进入共享骨干的方式，通过视图平铺把运动与深度变成同一帧里的空间瓦片，只训练 LoRA 和动作专家。共同点是都避免为新增能力复制或扩展骨干：A 复用冻结世界模型已有的位姿检索机制，B 复用预训练视频 DiT 的时空先验。

关键差异在约束与代价：A 的成立依赖共享相机中心假设和外部图像编辑器质量，编辑质量上限由编辑器决定，全局编辑持续性更依赖骨干（Matrix-Game 3.5 上全局 Back 为 82.0，低于 WorldPlay 1.5 的 97.0）；B 的成立依赖固定网格布局和单格分辨率（CALVIN 中每格 128×128），网格格子数随相机数和模态数增长，且高精度二臂操作仍是挑战（3/10）。从并列中能读出的判断是：免训练写回记忆适合交互式场景的持久修订，而共享骨干的多模态监督适合把预测目标转化为控制特征；两者解决的是同一大方向下不同环节的问题，没有证据表明存在继承或引用关系。

### 按约束选择，而不是按名次选择

- 若约束是“不训练、不改架构、在探索进行中修订已生成内容并跨回访持久”，且轨迹以旋转为主、可接受外部图像编辑器质量上限，可参考 A 的记忆写回路线。
- 若约束是“用有限机器人数据适配预训练视频模型、希望运动与深度监督提升控制而不扩骨干”，且可接受固定网格布局和单格分辨率下降，可参考 B 的视图平铺与动作专家路线。
- 若需要平移轨迹下的定量编辑保证或更长 rollout 的漂移评估，A 的材料未覆盖，需另行验证；若需要高精度二臂操作或更多模态（如触觉）的验证，B 的材料未覆盖，需另行验证。
- 两篇的评估协议、数据集和指标不同（A 用 VLM 裁判的编辑成功率与 LPIPS，B 用 CALVIN 平均序列长度与真实任务成功率），不应跨协议直接比较数字。

### 仍待回答的问题

- A 的平移轨迹定量编辑成功率、不同编辑时机与更长 rollout 下的成功率变化、编辑后长时间连续探索的记忆累积误差或漂移，材料均未报告。
- A 的物理合理性错误自动检测或修正机制、多用户并发编辑或编辑冲突处理，材料未报告。
- B 的视图平铺能否容纳更多图像模态（如触觉图）、网格规模或分辨率的系统性消融，材料未报告验证。
- B 的 MWMs-Plus 各组件（LoRA 秩、傅里叶状态编码、噪声重采样、图像增强一致性损失）单独贡献在补充材料中，现有材料无法核对。
- 两篇工作都未提供跨骨干、跨硬件或跨数据条件的统一成本对比，A 只给出单张 H100 上约 205 秒 rollout、每次编辑约 10 秒，B 只给出 RTX 5090 上的延迟与显存测量。

---

> 本文由「研究方向雷达」同方向串讲模式生成：每篇保留完整主线，比较只基于同一问题结构，不画无证据的继承箭头，不排统一榜。
