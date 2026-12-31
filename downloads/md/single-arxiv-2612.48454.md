# When the Robot's Eye is Captured: Diagnosing and Suppressing Object-Anchored Visual Shortcuts in Deployed Robot Foundation Models

> 单篇精读 · SINGLE

**核心主张：**免训练注意力校准器COPC诊断并抑制机器人基础模型的对象锚定视觉捷径。

- 作者：Xiyue Xu、Xuanhan Wang、Taotao Lu、Duo Peng、Pengpeng Zeng、Ying Cheng、Peng-Fei Zhang、Yinjie Lei、Jingkuan Song
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.RO
- 方向：WAM / VLA / VLM
- 任务：WAM · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.48454v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

机器人基础模型（RFM）在通用操作上进展显著，但论文的实证分析指出一个部署时的现实问题：模型会学到“对象锚定的视觉捷径”——训练数据中可操作性强（affordance-rich）的物体常与接触密集型动作共现，模型因此把注意力锚定在这类物体上。在开放世界场景里，这类物体往往只是与任务无关的干扰物，却会捕获注意力并让操作性能急剧下降。

论文用注意力可视化展示了这一失败模式：以 LingBot-VLA2.0 为例，比较有/无干扰物的两种设置，注意力会从指令所指物体转移到干扰物上，而这种转移正是把机器人引向任务无关物体的原因。作者强调这种偏置是“学来的而非设计的”，因为可操作物体与接触动作在训练数据中频繁共现。

这篇论文值得读的地方在于：它没有提出新的训练范式，而是追问一个部署侧问题——能否在不重训已部署 RFM 的前提下识别并重定向这种捷径注意力。论文给出的答案是 COPC（Contact-Object Preference Calibrator），一个免训练、即插即用的校准器，并在仿真与真实机器人上做了验证。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

从方向看，这篇论文属于机器人基础模型（RFM）的鲁棒性与可解释性交叉线，覆盖 VLA（视觉-语言-动作模型）与 WAM（世界-动作模型）两类策略，任务标签为 WAM · arXiv cs.RO。它不训练新策略，而是在推理时对已有策略的语言到视觉注意力做校准。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 多视角观测 $\mathcal{I}_{t}=\{I_{t}^{c}\}_{c=1}^{N_{c}}$、机器人状态 $s_{t}$、任务指令 $\ell_{t}$，以及一组辅助提示 $\mathcal{P}=\{p_{n}\}_{n=1}^{N}$ |
| 输出 | 机器人动作或动作序列 $\mathbf{A}_{t}$（由冻结策略 $\pi_{\theta}$ 在重加权后的注意力下生成） |
| 成功标准 | 仿真：任务成功率（SR）；真实世界：正确完成指令操作并到达目标状态，持续停滞或错误动作计为失败，同时报告时间成本 |
| 评估对象 | LingBot-VLA 2.0、$\pi_{0.5}$、LingBot-VA、WSA 四个 RFM，均在 RoboTwin 2.0 官方 Clean 演示上后训练 |

需要区分的是：论文的“任务”是操作任务本身（如 handover_block、pick_dual_bottles 等），而 COPC 要完成的子任务是“在推理时诊断并抑制捷径注意力”。前者是评估载体，后者是方法目标。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在几个位置。第一，最直接的补救是在开放世界数据上做对比学习微调，但论文指出部署时额外训练会带来可观的计算成本。第二，已有去偏方法各有侧重：BYOVLA 编辑任务无关视觉区域，PCD 对比动作分布以减少对虚假视觉相关的依赖，IGAR 在推理时通过注意力重校准恢复语言指令的影响。论文认为这些工作没有专门针对“任务无关但可操作性强”的物体所诱导的对象锚定视觉捷径，也没有同时做到候选显著性识别、任务相关区域保护与质量守恒的注意力重加权。

**既有路线及其局限（据论文 §2 与 §1）**

- 对比学习微调：需要部署时额外训练，计算成本高（论文 §1 明确指出）
- BYOVLA：编辑任务无关视觉区域以降低干扰，但论文将其归为不同侧重点，未针对可操作性强物体的捷径
- PCD：对比动作分布减少虚假视觉相关依赖，同样未专门处理对象锚定捷径
- IGAR：推理时注意力重校准恢复语言影响，但论文强调 COPC 额外引入候选显著性识别与任务区域保护
- LIBERO-Plus / VEA：前者是鲁棒性评测基准，后者揭示视觉注意力与有效证据利用的差距，均非去偏方法

> **缺口一句话**
>
> 已有方法要么需要重训、要么没有同时解决“识别哪些区域是捷径候选”“保护哪些区域是任务相关”“如何在不改变视觉注意力总量的前提下重分配”这三个问题，而对象锚定视觉捷径恰恰需要三者协同。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改注意力这个环节而不是别处？论文的观察是：失败模式表现为注意力从指令所指物体转移到干扰物，且这种转移“正是把机器人引向任务无关物体的原因”。既然偏置体现在语言到视觉的注意力分配上，那么在推理时直接重加权这一分配，就比改动作头、改视觉编码器或重训策略更贴近病灶，也避免了部署时训练的成本。

> **改动逻辑**
>
> COPC 的核心假设是：如果一个视觉区域在语义互不一致的多条指令下都保持高激活，那么没有任何单条指令能解释这种激活，它更可能是模型学到的捷径候选。再用原始指令做语义定位，得到“任务真正需要什么”的反证。两者联合决定每个视觉 token 的衰减权重，并在保持视觉注意力总量不变的前提下重分配。

> **借力点、代价与适用边界**
>
> 借力点：利用 RFM 自身已有的语言到视觉注意力接口，无需访问梯度或更新参数；用 SAM 3 做指令条件分割提供任务区域保护。代价：每次策略调用都要跑多条辅助提示的注意力提取和一次分割，带来额外执行时间（论文在真实世界报告了时间成本）。适用边界：方法依赖模型存在可提取的语言到视觉注意力；论文在四个 RFM 上验证，但未来工作才计划扩展到更多机器人架构和更复杂真实场景。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

COPC 是一个免训练、即插即用的注意力重校准框架。它不更新策略参数，而是在每次策略调用时构造两张图：候选显著性图 $M$（哪些区域可能是捷径）和任务区域覆盖图 $R$（哪些区域是任务相关的），再用它们计算衰减权重并对语言到视觉注意力做质量守恒的重加权。

*COPC 的输入与输出*

| 类别 | 内容 |
| --- | --- |
| 输入 | 冻结策略 $\pi_{\theta}$；观测 $\mathcal{I}_{t}$；状态 $s_{t}$；指令 $\ell_{t}$；辅助提示集 $\mathcal{P}=\{p_{n}\}_{n=1}^{N}$；选定视觉头 $\mathcal{H}_{v}$ |
| 中间量 | 候选显著性图 $M$；任务区域覆盖图 $R$；衰减因子 $g_{k}$；重加权后的注意力 $\widetilde{A}^{L\to V}$ |
| 输出 | 机器人动作 $\mathbf{A}_{t}$ |

**COPC 推理流程（据 Algorithm 1 与 §3.2）**

1. **多提示显著性聚合**：对每条辅助提示 $p_{n}$，在选定的视觉头和层上提取语言到视觉注意力 $A^{L\to V}$，得到视觉响应图 $F_{n}$；做 min-max 归一化后，在每个视角内做 Top-$\rho$ 选择得到稀疏显著性图 $S_{n}$；对 $N$ 条提示取平均得到候选显著性图 $M$。
2. **指令条件区域保护**：从原始任务指令中抽取物体短语作为概念提示，用 SAM 3 在每个视角分割任务相关区域并合并为掩码 $U_{t}^{c}$；根据视觉 token 与图像区域的空间映射，计算每个 token 对应区域与任务掩码的重叠比例，得到覆盖图 $R_{k}\in[0,1]$。
3. **质量守恒注意力重加权**：用 $g_{k}=\exp[-M_{k}(1-R_{k})]$ 计算衰减因子：高显著性且低任务覆盖的 token 衰减更强，任务相关区域按覆盖度受保护。再按 Eq. 7 对选定语言查询到视觉 token 的注意力做归一化重加权，保持每个被干预查询的视觉注意力总量不变。
4. **原生动作生成**：策略在重校准后的注意力下继续其原生动作生成流程，输出动作 $\mathbf{A}_{t}$；所有预训练参数保持冻结。

**公式**

```text
$g_{k}=\exp\left[-M_{k}(1-R_{k})\right]$
```

**白话：**白话解释：$M_{k}$ 是 token $k$ 的候选显著性（越大越像捷径），$R_{k}$ 是它被任务区域覆盖的比例（越大越是任务相关）。当 $M_{k}$ 高且 $R_{k}$ 低时，指数项接近 $-M_{k}$，$g_{k}$ 变小，注意力被衰减；当 $R_{k}$ 接近 1 时，$1-R_{k}$ 接近 0，$g_{k}$ 接近 1，任务区域几乎不受影响。

**公式**

```text
$A_{q,k}^{\prime\,\ell,h}=\frac{\displaystyle\sum_{j\in\mathcal{V}_{t}}A_{q,j}^{\ell,h}}{\displaystyle\sum_{j\in\mathcal{V}_{t}}A_{q,j}^{\ell,h}g_{j}}A_{q,k}^{\ell,h}g_{k}$
```

**白话：**白话解释：分子是重加权前该查询分给所有视觉 token 的注意力总量，分母是加权后的总量，两者之比作为归一化系数。这样乘上 $g_{k}$ 后，视觉注意力总量保持不变，只是相对分配从捷径候选转向任务相关区域。

> **贯穿例子：桌面上的鼠标干扰物**
>
> 假设任务指令是“把杯子放到架子上”，场景里有一个与任务无关但可操作性强（affordance-rich）的鼠标。COPC 先用三条语义不一致的辅助提示探测模型，发现鼠标区域在所有提示下都保持高激活，于是 $M$ 在鼠标处较高；同时用 SAM 3 按指令分割出杯子和架子，鼠标区域的覆盖度 $R$ 接近 0，而杯子区域 $R$ 接近 1。于是鼠标 token 的 $g_{k}$ 明显小于 1，杯子 token 的 $g_{k}$ 接近 1。重加权后，语言查询分给鼠标的注意力被压低，分给杯子的相对注意力上升，但视觉注意力总量不变；策略随后按原生流程生成抓取杯子的动作。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：在 RoboTwin 2.0（50 个双臂操作任务的仿真基准）上评估四个 RFM：LingBot-VLA 2.0、$\pi_{0.5}$、LingBot-VA、WSA，均从官方 Clean 演示后训练的公开检查点初始化。构造配对的 Clean 与 Bias 场景：任务、初始机器人状态和其他条件相同，仅 Bias 场景额外加入干扰物。干扰物从 120 个物体类别中按出现频率筛选（46 类出现于至少 50 个 episode），经场景生成可行性过滤剩 37 类，再按 10 个代表性任务上的成功率下降筛选出 24 类（平均下降至少 9 个百分点），分为 Irregular、Elongated、Bulky、Upright 四组，风险等级 L4 到 L1。

*表 2（Clean 背景，单干扰物）与表 3（Random 背景，单干扰物）的平均成功率 $\overline{\mathrm{SR}}$*

| 模型 | Clean 无干扰 | Clean 有干扰 $\overline{\mathrm{SR}}$ | Random 无干扰 | Random 有干扰 $\overline{\mathrm{SR}}$ |
| --- | --- | --- | --- | --- |
| LingBot-VLA 2.0 | 76.5 | 65.0 | 44.5 | 34.0 |
| LingBot-VLA 2.0 + COPC | 82.5 | 71.0 | 51.0 | 40.8 |
| $\pi_{0.5}$ | 66.5 | 62.8 | 25.5 | 28.9 |
| $\pi_{0.5}$ + COPC | 72.0 | 65.5 | 37.0 | 38.1 |
| WSA | 88.5 | 80.8 | 73.5 | 70.3 |
| WSA + COPC | 88.7 | 85.0 | 78.0 | 77.8 |
| LingBot-VA | 76.5 | 73.3 | 32.0 | 24.6 |
| LingBot-VA + COPC | 85.0 | 78.9 | 37.5 | 34.1 |

数字解读：在 Clean 背景单干扰物下，四个基线都出现性能下降，COPC 在四组干扰物上均取得正向平均增益（例如 LingBot-VLA 2.0 从 65.0 到 71.0，WSA 从 80.8 到 85.0）。论文还观察到 COPC 在无干扰的 Clean 场景也提升表现（如 LingBot-VLA 2.0 从 76.5 到 82.5），作者解释为 COPC 抑制了即使没有额外干扰物时仍存在的冗余背景线索。在 Random 场景有干扰物时，论文报告 COPC 平均提升 8.3，而 Clean 场景为 4.6。

*表 4（混合风险等级）与表 5（干扰物数量）的平均成功率 $\overline{\mathrm{SR}}$*

| 模型 | 表4 High | 表4 Med. | 表4 Low | 表4 $\overline{\mathrm{SR}}$ | 表5 $\overline{\mathrm{SR}}$ |
| --- | --- | --- | --- | --- | --- |
| LingBot-VLA 2.0 | 59.5 | 59.0 | 64.0 | 60.8 | 58.3 |
| LingBot-VLA 2.0 + COPC | 66.0 | 66.5 | 65.0 | 65.8 | 64.3 |
| $\pi_{0.5}$ | 52.0 | 55.0 | 51.5 | 52.8 | 54.1 |
| $\pi_{0.5}$ + COPC | 62.0 | 62.5 | 63.0 | 62.5 | 62.3 |
| WSA | 78.0 | 76.5 | 78.5 | 77.7 | 77.9 |
| WSA + COPC | 80.0 | 83.0 | 83.0 | 82.0 | 83.0 |
| LingBot-VA | 65.6 | 62.8 | 64.4 | 64.3 | 65.9 |
| LingBot-VA + COPC | 68.8 | 71.2 | 64.4 | 68.1 | 71.5 |

表 4 显示混合风险场景下基线进一步退化，COPC 在所有混合风险设置上均有提升，且整体增幅大于单干扰物实验。表 5 显示随干扰物数量从 N1 到 N3 增加，基线成功率稳步下降，COPC 在各数量级上均有改善；论文特别指出 WSA 在强基线下仍获得额外提升，说明 COPC 不只对弱基线有效。真实世界方面，论文在 Chemistry Lab、Fruit Sorting、Writing Desk 三个场景用 WSA 做基线，每个设置 12 次试验，干扰物 4 到 7 个：Chemistry Lab 有干扰物时 Clean 背景 $\overline{\mathrm{SR}}$ 从 56.7 到 75.0、Random 背景从 48.3 到 68.3；Fruit Sorting 从 72.2 到 88.9、从 66.7 到 86.1；Writing Desk 从 63.9 到 83.3、从 55.6 到 77.8。

> **读数字前先看条件**
>
> 这些数字都是在特定条件下取得的：仿真基于 RoboTwin 2.0 的配对 Clean/Bias 场景，干扰物是经频率和性能筛选出的 24 类；真实世界只评估了 WSA 一个基线，每个设置 12 次试验，干扰物 4 到 7 个。表 2/3 的“无干扰”列与“有干扰”列是不同场景，不能直接跨列比较；表 4/5 的 High/Medium/Low 是不同干扰物组合，也不是同一分布的重复测量。

> **证据：**[证据 S1] [证据 S2] 支持“COPC 在 Clean 与 Random 背景单干扰物下均提升平均成功率”这一主结果判断。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **完整 COPC** ｜ 状态：已报告
  - 设置：RoboTwin 2.0 Clean+Irregular，LingBot-VLA 2.0 与 WSA
  - 结果：VLA 从 60.0 到 67.0，WSA 从 80.0 到 88.0
  - 判断：完整方法在两个模型上分别提升 7.0 和 8.0 个百分点
- **去掉区域保护（w/o Protection）** ｜ 状态：已报告
  - 设置：保留头选择与软重加权，去掉任务区域保护
  - 结果：VLA 64.0（$\downarrow$ 3.0），WSA 85.5（$\downarrow$ 2.5）
  - 判断：区域保护有贡献，去掉后性能部分下降
- **使用全部头（All Heads）** ｜ 状态：已报告
  - 设置：保留区域保护与软重加权，不做头选择
  - 结果：VLA 65.5（$\downarrow$ 1.5），WSA 80.5（$\downarrow$ 7.5）
  - 判断：头选择有贡献，对 WSA 影响更大
- **硬置零（Hard Zeroing）** ｜ 状态：已报告
  - 设置：保留区域保护与头选择，把显著但任务无关区域的注意力直接置零
  - 结果：VLA 53.5（$\downarrow$ 13.5），WSA 68.0（$\downarrow$ 20.0）
  - 判断：软重加权是关键，硬置零导致最大性能下降
- **候选选择比例 $\rho$ 的敏感性** ｜ 状态：已报告
  - 设置：Clean+Irregular，扫描 $\rho$
  - 结果：WSA 在 $\rho=0.6$ 达最高 93.3，LingBot-VLA 2.0 在 $\rho=0.3$ 达最高 67.3；随 $\rho$ 增大先升后降
  - 判断：过小漏掉偏置区域，过大纳入低显著性区域降低选择性
- **辅助提示数量 $N$ 的敏感性** ｜ 状态：已报告
  - 设置：Clean+Irregular，扫描 $N$
  - 结果：所选策略成功率随 $N$ 增加并在 $N=3$ 达最高，继续增大后下降
  - 判断：适当数量提供更全面注意力响应，过多使聚合显著性弥散
- **层选择与视觉头校准的消融** ｜ 状态：未报告
  - 设置：附录 A.1 给出各模型的层范围与头选择规则，但未报告去掉该选择的对照实验
  - 结果：材料未提供该对照实验的结果
  - 判断：无法判断层/头选择规则本身的独立贡献
- **SAM 3 分割质量的影响** ｜ 状态：未报告
  - 设置：方法依赖 SAM 3 做指令条件分割，但材料未报告分割错误或替换分割器的对照
  - 结果：材料未提供
  - 判断：分割质量对 COPC 的影响未被量化

分析：表 6 的组件消融显示三个组件都有贡献，其中软重加权最关键——硬置零导致最大下降（VLA $\downarrow$ 13.5，WSA $\downarrow$ 20.0），说明“保持视觉注意力总量并相对重分配”比“直接抹掉”更安全。头选择对 WSA 的影响（$\downarrow$ 7.5）明显大于对 VLA 的影响（$\downarrow$ 1.5），提示不同架构对注意力头选择的敏感度不同。超参分析显示 $\rho$ 和 $N$ 都存在先升后降的拐点，且最优 $\rho$ 因模型而异（WSA 0.6，VLA 0.3），说明这些超参需要按模型校准而非全局固定。

**论文自述局限（据 §5 与材料）**

- 未来工作才计划将 COPC 扩展到更多机器人架构和更复杂真实世界场景，说明当前验证范围有限
- 真实世界实验只采用 WSA 作为基线策略，未在真实世界验证其他 RFM
- COPC 带来额外执行时间成本（论文在真实世界报告了时间开销），是在可靠性与时延之间的权衡
- 方法依赖模型存在可提取的语言到视觉注意力接口，材料未讨论无此接口的架构

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 现有 RFM 会学到对象锚定的视觉捷径，任务无关但可操作性强（affordance-rich）的物体会捕获注意力并导致操作性能下降
- COPC 是免训练、即插即用的注意力重校准器，通过多提示显著性聚合、指令条件区域保护和质量守恒重加权抑制捷径
- 在 RoboTwin 2.0 的 Clean 与 Random 背景、单干扰物、混合风险与不同干扰物数量设置下，COPC 对四个 RFM 均提升成功率
- 真实世界三个场景中，WSA+COPC 在标准与未见视觉条件下均提升成功率，代价是额外执行时间

**结论成立的条件**

- 策略需暴露可提取的语言到视觉注意力接口，且层与头选择需按模型预先校准
- 干扰物属于论文筛选出的 24 类可操作性强物体，场景为 RoboTwin 2.0 配对 Clean/Bias 设置
- 真实世界结论仅基于 WSA 基线、每设置 12 次试验、4 到 7 个干扰物
- 超参 $\rho$ 与 $N$ 需按模型调整（论文中 WSA 最优 $\rho=0.6$，VLA 最优 $\rho=0.3$，$N=3$）

**仍不确定或未覆盖的部分**

- 层选择与视觉头校准规则的独立贡献未做消融
- SAM 3 分割错误或替换分割器对方法的影响未量化
- 真实世界未验证 WSA 之外的 RFM，也未报告更大规模试验的统计显著性
- 时间成本的具体数值只在图 4 中给出部分（如 Writing Desk 额外 4.84 s 和 5.85 s），材料未提供完整时延表
- 对无语言到视觉注意力接口的架构是否适用，材料未讨论

> **带走一句话**
>
> COPC 的价值在于把“模型被干扰物吸走注意力”这一失败模式变成可诊断、可干预的推理时操作：用语义不一致的多提示找出捷径候选，用指令分割保护任务区域，再用质量守恒重加权把注意力拉回来——免训练，但需要按模型校准且付出额外时延。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 表 2 — “LingBot-VLA 2.0 [27] + COPC | 82.5 | 67.0 | 71.0 | 71.5 | 74.5 | 71.0” 支持：COPC 在 Clean 背景单干扰物下提升 LingBot-VLA 2.0 的平均成功率（65.0 到 71.0），且在无干扰 Clean 场景也提升（76.5 到 82.5）
- **[S2]** §4.2 表 3 — “WSA [13] + COPC | 78.0 | 76.5 | 76.0 | 79.5 | 79.0 | 77.8” 支持：COPC 在 Random 背景单干扰物下提升 WSA 的平均成功率（70.3 到 77.8）
- **[S3]** §4.3 表 6 — “Hard Zeroing | $\checkmark$ | $\checkmark$ | $\times$ | 53.5( $\downarrow$ 13.5) | 68.0( $\downarrow$ 20.0)” 支持：硬置零导致最大性能下降，说明软重加权是关键组件
- **[S4]** §3.2 公式 (6) — “$g_{k}=\exp\left[-M_{k}(1-R_{k})\right].$” 支持：衰减因子由候选显著性与任务区域覆盖联合决定
- **[S5]** §3.2 公式 (7) — “$A_{q,k}^{\prime\,\ell,h}=\frac{\displaystyle\sum_{j\in\mathcal{V}_{t}}A_{q,j}^{\ell,h}}{\displaystyle\sum_{j\in\mathcal{V}_{t}}A_{q,j}^{\ell,h}g_{j}}A_{q,k}^{\ell,h}g_{k}.$” 支持：质量守恒的注意力重加权公式
- **[S6]** §4.2 正文 — “COPC achieves an average improvement of 8.3 in Random scenes with distractors, compared with 4.6 in Clean scenes” 支持：Random 场景有干扰物时 COPC 平均提升 8.3，Clean 场景为 4.6
- **[S7]** §4.4 表 7 — “$\boldsymbol{\overline{SR}}$ | 78.3 | 56.7 | 75.0 | 66.7 | 48.3 | 68.3” 支持：真实世界 Chemistry Lab 中 WSA+COPC 在 Clean 与 Random 背景有干扰物时均提升平均成功率
- **[S8]** §4.3 正文 — “WSA achieves its highest success rate of 93.3 at $\rho=0.6$ , whereas LingBot-VLA 2.0 reaches its best result of 67.3 at $\rho=0.3$” 支持：候选选择比例 $\rho$ 的最优值因模型而异
- **[S9]** §5 Conclusion — “Future work will extend COPC to more robot architectures and complex real-world scenarios.” 支持：论文自述局限：当前验证范围有限，未来才扩展到更多架构和复杂场景
- **[S10]** §1 Introduction — “A straightforward remedy would be to finetune the RFM with contrastive learning on open-world data covering diverse objects, yet additional training at deployment time incurs substantial computational cost.” 支持：现有对比学习微调路线在部署时计算成本高，这是 COPC 选择免训练路线的动机

**论文自述局限**

- 论文 §5 自述：未来工作才计划将 COPC 扩展到更多机器人架构和更复杂真实世界场景，说明当前验证范围有限。
- 真实世界实验只采用 WSA 作为基线策略，未在真实世界验证其他 RFM（§4.4 明确说明）。
- COPC 带来额外执行时间成本，论文在真实世界报告了时间开销，是在可靠性与时延之间的权衡（§4.4 与图 4）。
- 方法依赖模型存在可提取的语言到视觉注意力接口，材料未讨论无此接口的架构。

**建议后续验证**

- 在真实世界对 WSA 之外的 RFM（如 LingBot-VLA 2.0、$\pi_{0.5}$、LingBot-VA）重复 COPC 评估，检验跨架构泛化。
- 补充层选择与视觉头校准规则的消融实验，量化其独立贡献。
- 量化 SAM 3 分割错误或替换分割器对 COPC 效果的影响。
- 报告完整的时间成本表与统计显著性（如置信区间），并评估不同 $\rho$、$N$ 在真实世界的敏感性。
- 在无语言到视觉注意力接口的架构上测试 COPC 的适用性，或明确其适用边界。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48454/fig-01.png)

*图 1：Figure 1 : Overview: Affordance-rich objects that no instruction refers to easily capture the RFM’s attention and break an otherwise working policy, significantly degrading manipulation performance. The proposed Contact-Object Preference Calibrator (COPC) suppresses this shortcut response and redirects the RFM’s attention to task-relevant objects, recovering performance to nearly its original level. Extensive experiments in simulation with clean and randomized backgrounds, and on a real-world robot, demonstrate the effectiveness of COPC. ｜ 出处：https://arxiv.org/html/2612.48454v1/intro-arxiv.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48454/fig-02.png)

*图 2：Figure 2 : Overview of our proposed COPC approach. COPC aggregates language-to-visual attention responses under multiple auxiliary prompts to identify potentially biased regions, while using SAM 3 with the task instruction to segment task-relevant objects and construct a task-region coverage map. It then combines the candidate saliency and task-region coverage maps to compute attenuation weights and performs mass-preserving visual-attention reweighting during policy inference. ｜ 出处：https://arxiv.org/html/2612.48454v1/method-arxiv.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48454/fig-03.png)

*图 3：Figure 4 : Real-world experimental scenarios and time costs of WSA and WSA+COPC under standard and unseen visual conditions. ｜ 出处：https://arxiv.org/html/2612.48454v1/chemistry_timingv3.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48454/fig-04.png)

*图 4：(b) Fruit Sorting. ｜ 出处：https://arxiv.org/html/2612.48454v1/fruit_timingv3.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48454/fig-05.png)

*图 5：(c) Writing Desk. ｜ 出处：https://arxiv.org/html/2612.48454v1/desktop_timingv3.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.48454/fig-06.png)

*图 6：Figure 5 : Detailed inference pipeline of COPC. Attention cues from auxiliary prompts and task-conditioned region information jointly guide visual-attention recalibration, after which the policy proceeds with its native action-generation process. ｜ 出处：https://arxiv.org/html/2612.48454v1/x1.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
