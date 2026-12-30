# WoRV-0: Native Robot Control with Memory and Reasoning from Simulated Demonstrations

> 单篇精读 · SINGLE

**核心主张：**9B VLM在仿真中学会记忆、推理与自适应关键位姿控制，单检查点跨三域。

- 作者：Suhwan Choi、Jaeyoon Jung、Seonghu Jeon、Woojin Cheong、MinSeo Kim、Tongmin Kim、Jin Hyeon Kim、Junsu Kim、Kyochul Jang、Junhyeok Choi、Hyunkoo Lee、Seungryong Kim、Youngjae Yu、Sunghwan Hong、Yunsung Lee
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.RO
- 方向：VLM
- 任务：VLM · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47164v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

机器人操作中有一类任务，物理动作本身并不复杂，但决策依赖于“之前发生过什么”：机器人需要记住已经移开的遮挡物下面藏着什么、数清成功放置了几次、或者通过试按按钮来推断规则。前沿视觉语言模型（VLM）已经展示了通过原生文本接口控制机器人的能力，在RoboMME上GPT-6 Astra零样本成功率达到92.1%。但开源的小型机器人控制VLM在同一基准上只有2.6–18.5%的成功率，差距巨大。

这篇论文值得读的原因在于它同时回答了两个问题：第一，一个紧凑的9B开源模型能否通过仿真监督学会“记住、推理、行动”三种能力；第二，能否用一个检查点同时覆盖记忆任务、推理任务和标准操作任务，而不是为每个基准单独训练专家模型。论文报告的结果是：401 H200 GPU小时的监督训练后，单检查点在RoboMME达到93.1%，在LIBERO-PRO达到71.5%，在Mind2Act World Clean验证集得分33.8。

从更广的背景看，现有机器人控制VLM（如PEAR、PEAR-Go）在标准操作任务上表现不错，但在需要跨时间追踪信息或主动探索的任务上表现很差。论文的出发点正是：操作技能的成功迁移并不自动带来记忆和推理能力，需要专门的数据监督和动作表示来教会模型这些能力。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于“原生机器人控制”（native robot control）这条研究线：VLM不通过额外的动作头或离散动作token，而是直接用语言解码器生成可执行的文本运动命令，机器人执行后返回新观测，形成多轮对话。论文在此基础上增加了两个关键要素：显式的记忆与推理文本，以及一种新的文本动作表示Adaptive Keypose。

*任务设定：输入、输出与成功标准*

| 维度 | 内容 |
| --- | --- |
| 输入 | 任务指令、固定相机标定、每轮新增的相机图像、夹爪位姿与开合度、上一条命令的执行反馈 |
| 输出 | 单条文本响应，包含记忆更新、推理、计划以及Adaptive Keypose格式的运动命令（含路径、到达时间、下次观测截止步数） |
| 执行方式 | 执行器将文本命令翻译为关节运动；模型通过文本接口直接控制单臂或双臂 |
| 成功标准 | RoboMME和LIBERO-PRO按任务成功率；Mind2Act World按0–100部分得分（Mind占25%、Act占25%、M2A占50%） |

具体要完成的任务覆盖三个仿真域：LIBERO/LIBERO-PRO考察物体操作和场景/指令变化下的泛化；RoboMME考察四种记忆形式（计数、永久性、参考、模仿）；Mind2Act World考察交互式规则发现、运动预测和协调操作。论文的核心主张是：一个9B检查点可以同时在这三类任务上工作，而不需要为每个域单独训练。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在几个环节。第一，开源机器人控制VLM在需要记忆的任务上几乎失效：PEAR在RoboMME上仅18.5%，PEAR-Go 8.9%，SPAR-9B-CoSFT 2.6%，而GPT-6 Astra零样本就有92.1%。第二，即使模型在标准操作任务上表现好（如PEAR-Go在LIBERO-PRO上63.3%），也不代表它能追踪自己的进度——三个模型在Counting套件上最高只有5%。第三，现有记忆增强方法（如LTM-π、GPS-VLA、PonderPounce）要么需要额外的控制器或动作头，要么在推理与执行的结合上仍有明显短板。

**前作/既有路线及其局限**

- PEAR / PEAR-Go（机器人控制VLM）：在标准操作任务上表现较好，但在RoboMME上零样本仅18.5%/8.9%，Counting套件最高5%，说明操作技能不自动带来记忆能力。
- SPAR-9B-CoSFT：9B多 embodiment 模型，RoboMME零样本仅2.6%，在记忆任务上几乎无迁移。
- LTM-π / GPS-VLA / PonderPounce / SimpleMemVLA（记忆增强VLA）：需要额外的记忆模块或动作头，且LTM-π在10倍数据下RoboMME为87.5%，仍低于WoRV-0的93.1%；PonderPounce在Imitation上仅48.0%。
- GPT-6 Astra（前沿通用VLM）：零样本RoboMME 92.1%，但依赖API、推理成本高（LIBERO-PRO每回合223.0秒），且不是开源可部署的紧凑模型。
- 标准VLA（π0.5、OpenVLA等）：在LIBERO上接近饱和（π0.5 97.7%），但在LIBERO-PRO的位置/任务扰动下大幅下降（π0.5位置扰动27.6%、任务扰动26.7%），泛化能力有限。

> **缺口一句话**
>
> 现有开源机器人控制VLM在需要跨时间记忆和主动推理的任务上几乎失效，而前沿通用VLM虽强但成本高、不可控；缺少一个紧凑、开源、单检查点就能同时覆盖记忆、推理和操作的方法。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改两个环节，而不是去改模型架构或加动作头。第一个环节是数据监督：传统示范只记录“做了什么动作”，不记录“专家在什么时候看到了什么、记住了什么、为什么这样决定”。WoRV-0的数据引擎在仿真中用反应式专家（行为树）生成示范，并在每个决策点记录专家的记忆更新、推理和计划，且只使用截至该时刻可用的证据。这样模型学到的不仅是动作，还有“如何基于历史证据做决策”。第二个环节是动作表示：逐位姿输出文本需要每个路点调用一次模型，长运动描述昂贵。Adaptive Keypose把一串带时间的关键位姿和“下次观测截止步数”打包进一次响应，让模型可以一次规划抓取+抬起，然后在手指闭合后请求反馈再决定是否继续。

> **改动逻辑**
>
> 为什么改数据监督和动作表示，而不是改模型架构？因为论文的观察是：前沿VLM已经证明记忆和推理能力可以存在于单一模型中，缺的是教给紧凑模型这些能力的监督信号和高效的动作接口。数据引擎解决“教什么”，Adaptive Keypose解决“怎么高效地教和用”。两者都不需要改变Qwen3.5-9B的解码器结构，因此可以直接复用vLLM推理引擎和前缀缓存。

> **借力点、代价与适用边界**
>
> 借力点：复用Qwen3.5-9B的多模态对话能力，用文本接口直接输出命令，无需动作头；用行为树专家在仿真中自动生成带记忆/推理标签的示范，避免人工标注；用Adaptive Keypose减少模型调用次数。代价：依赖仿真专家和仿真器状态查询来生成标签，标签设计需要保证策略能从图像、标定和机器人反馈中推断出来；长序列训练需要特殊的分批和序列并行处理（Mind2Act占66.7%训练token但仅5.7%示范）。适用边界：所有评估都在三个仿真域内，且这三个域都在训练数据中；论文明确指出向物理机器人迁移时，仿真在模型生成响应时会暂停，而物理环境不会，实时性挑战未解决。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

WoRV-0的方法可以概括为：把机器人控制建模为多轮对话，模型在每轮中输出记忆更新、推理、计划和Adaptive Keypose命令；训练数据由仿真中的反应式专家生成，每个决策点记录专家在“当时可用证据”下的记忆、推理和动作；训练分两阶段——先在视觉推理数据上训练WoRV-0-Base，再在26K仿真示范上联合微调。下面按输入到输出展开。

*输入与输出接口*

| 环节 | 内容 |
| --- | --- |
| 对话起始 | 任务指令 + 固定相机标定（系统提示中） |
| 每轮新增 | 相机图像、夹爪位姿（厘米+旋转矩阵前两列）、夹爪开合度（0闭–1开）、上条命令反馈（如close blocked） |
| 模型输出 | 记忆条目、推理文本、计划、Adaptive Keypose命令（act: &lt;arm&gt;; &lt;arm&gt;; next &lt;n&gt;） |
| 执行器 | 将文本命令翻译为关节运动；在等待结束、关键位姿耗尽或目标不可达时提前请求决策 |

**从输入到输出的操作步骤**

1. **步骤1：构建多轮对话上下文**：系统提示放入任务指令和固定相机标定；每轮追加新图像、夹爪状态和上条命令反馈。模型使用Qwen3.5-9B解码器，无独立动作头。
2. **步骤2：模型生成记忆、推理与计划**：模型根据对话历史写出记忆条目（如“遮挡物A在位置X”）、推理（如“根据记录应抓取遮挡物A”）、计划（如“抬起遮挡物A”），并决定是否需要更新记忆。
3. **步骤3：生成Adaptive Keypose命令**：模型输出一串关键位姿（绝对位姿，含pass/stop/touch/free模式、@auto或@n到达时间、夹爪开合、wait条件），以及next &lt;n&gt;指定下次观测截止步数。执行器将pass路点和stop路点连成连续运动。
4. **步骤4：执行与反馈**：执行器按命令运动；若等待结束、关键位姿耗尽或目标不可达，提前请求模型决策。模型在下一轮根据新观测决定continue（保留剩余运动）、hold或发新位姿。
5. **步骤5：训练数据生成（离线）**：在仿真中用行为树专家生成示范：每个决策点记录专家在截至该时刻可用证据下的记忆更新、推理、计划和Adaptive Keypose命令。通过“移除决策后的观测并重新生成标签”来检查标签是否依赖未来证据。

**公式**

```text
$d=R\begin{bmatrix}(x-c_{x})/f_{x}\\ (y-c_{y})/f_{y}\\ 1\end{bmatrix},\hskip 18.49988ptp=C+\frac{h-C_{z}}{d_{z}}\,d.$
```

**白话：**白话解释：模型在图像上预测一个像素(x,y)，给定目标高度h，用相机内参(fx,fy,cx,cy)和相机到机器人基座的旋转R、光心C，算出相机射线方向d，再求射线与高度h平面的交点p。p就是机器人基座坐标系下的三维目标点（厘米），模型把它写进act字段。

> **贯穿例子：RoboMME中的遮挡物追踪**
>
> 任务：找出藏在遮挡物下的方块并抓取。训练示范中，两个相同遮挡物交换位置，专家在每次交换后把“藏方块的遮挡物新位置”写入记忆条目。到9秒时，专家用最后记录的位置选择遮挡物（推理），设定“抬起该遮挡物”的计划，并输出Adaptive Keypose：先pass到遮挡物上方，再stop到抓取位姿，next 20（1秒后请求观测）。执行器运动到抓取位姿并闭合手指；在手指闭合后（步18，早于截止步20）执行器请求决策。模型检查腕部图像和手指间隙：若夹住则continue完成抬起；若滑脱则发新位姿重新接近。整个过程中，模型只使用当时可见的图像和之前写下的记忆条目。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：WoRV-0基于Qwen3.5-9B，先在1.1B token的视觉推理数据上训练WoRV-0-Base（8个ER基准平均从66.5%升至74.9%），再在26K仿真示范（LIBERO 8,963、RoboMME 15,939、Mind2Act 1,492，共84个任务）上联合微调，训练4.23B token、5,698次更新，耗时401 H200 GPU小时。评估覆盖RoboMME（800测试回合）、LIBERO（2,000回合）、LIBERO-PRO（8,000回合）和Mind2Act World Clean验证集（900布局）。

*主结果汇总（数字来自材料）*

| 基准 | WoRV-0 | 最强对比 | 备注 |
| --- | --- | --- | --- |
| RoboMME（800回合） | 93.1% | GPT-6 Astra 92.1%（零样本） | WoRV-0用10×示范；PEAR 18.5%、PEAR-Go 8.9%、SPAR 2.6% |
| LIBERO（2,000回合） | 89.8% | PEAR-Go 76.5%、PEAR 73.4% | LIBERO-Long 83.0% vs PEAR-Go 52.0% |
| LIBERO-PRO（8,000回合） | 71.5% | PEAR 62.1%、PEAR-Go 63.3%、GPT-6 Astra 73.1% | SPAR-9B报告80.25%（fast mode） |
| Mind2Act World Clean验证（900布局） | 33.8 | WAX 16.8 | Mind 56.7 vs 15.0；Act 43.0 vs 35.6；M2A 17.7 vs 8.3 |
| 训练成本 | 401 H200 GPU小时 | PEAR 33K H100小时（约82×） | PEAR-Go 3K B200小时 |
| 推理时间（LIBERO-PRO 60回合） | 6.78秒/回合 | PEAR 568.1秒（约84×）、PEAR-Go 143.5秒（约21×） | WoRV-0用1张H100；PEAR-Go用2张H100 |

数字解读：在RoboMME上，WoRV-0的93.1%略高于GPT-6 Astra的92.1%，但要注意WoRV-0使用了约10倍于原始1,600示范的训练数据（16K RoboMME示范），而GPT-6 Astra是零样本。在四个记忆套件上WoRV-0均达到89%以上，其中Counting 97.0%、Imitation 90.0%，说明它确实学到了跨时间追踪和模仿能力。与同数据量级的LTM-π（10×数据，87.5%）相比，WoRV-0在Reference上领先20.5个百分点（96.5% vs 76.0%），但在Imitation上落后5个百分点（90.0% vs 95.0%），说明“记住早期线索指认的物体”和“复现他人操作方式”仍是不同挑战。在LIBERO-PRO上，WoRV-0的71.5%领先PEAR 9.4个百分点、PEAR-Go 8.2个百分点，但低于GPT-6 Astra的73.1%和SPAR-9B报告的80.25%。在Mind2Act World上，WoRV-0的33.8分是验证集结果，而表中其他模型是测试集结果，不能直接比较；论文在表4中明确标注了验证/测试划分。

> **读数字前先看条件**
>
> 几个关键条件：第一，RoboMME上WoRV-0用了约10倍于原始1,600示范的训练数据（16K），而GPT-6 Astra是零样本，PEAR/PEAR-Go/SPAR也是零样本；第二，Mind2Act World的33.8是Clean验证集（900布局）结果，而GPT-6 Astra的31.8、HWM-0的22.1是测试集结果，验证/测试划分不同；第三，LIBERO-PRO上GPT-6 Astra的73.1%来自Si et al.的独立评估（200 LIBERO + 800 PRO），SPAR-9B的80.25%是并发工作报告的fast mode结果，评估条件不完全一致；第四，训练成本对比中PEAR的33K H100小时是强化学习成本，WoRV-0的401 H200小时是监督训练成本，加速器类型不同。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持RoboMME主结果93.1%及与零样本基线的对比；S2支持LIBERO-PRO 71.5%及领先PEAR/PEAR-Go的幅度；S3支持训练与推理效率的对比数字。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **Adaptive Keypose消融** ｜ 状态：材料缺失
  - 设置：论文在作者贡献中提及Seonghu Jeon“conducted ablation studies on Adaptive Keypose”，Woojin Cheong“conducted ablations on their integration with Adaptive Keypose in Mind2Act World”
  - 结果：材料正文未给出具体消融数字或表格
  - 判断：论文确实做了Adaptive Keypose相关消融，但现有材料未包含结果细节，无法判断其具体贡献幅度
- **记忆与推理标签的消融** ｜ 状态：材料缺失
  - 设置：论文在作者贡献中提及Woojin Cheong“conducted ablations on their integration with Adaptive Keypose in Mind2Act World”
  - 结果：材料正文未给出具体消融数字
  - 判断：论文做了记忆/推理与Adaptive Keypose整合的消融，但结果未在现有材料中呈现
- **WoRV-0-Base vs WoRV-0（联合训练对视觉推理能力的影响）** ｜ 状态：已报告
  - 设置：表2对比WoRV-0-Base（74.9%）与WoRV-0（70.7%）在8个ER基准上的平均准确率
  - 结果：联合机器人训练后ER平均从74.9%降至70.7%，下降4.2个百分点
  - 判断：机器人联合训练会部分牺牲视觉推理能力，论文通过交错8% ER token来缓解但未完全消除
- **批大小对损失权重的影响（离线模拟）** ｜ 状态：已报告
  - 设置：固定序列数/更新时，Mind2Act占44.8%监督token但仅获17.3%损失权重；改为目标46K监督token/更新后恢复44.8%份额
  - 结果：离线模拟显示固定批大小导致Mind2Act损失权重被低估；目标46K token后各域损失权重与标签份额误差在0.01个百分点内
  - 判断：批大小调整对平衡多域监督是必要的，但这是离线模拟结果，未报告在线训练消融
- **前缀缓存对推理效率的贡献** ｜ 状态：已报告
  - 设置：60次计时试验中856次调用，统计前缀缓存命中率
  - 结果：前缀缓存命中93.8%的输入token
  - 判断：多轮对话结构使前缀缓存高效，是推理速度优势的重要来源
- **数据引擎的“未来证据泄漏”检查** ｜ 状态：材料缺失
  - 设置：移除决策后的观测并重新生成标签，检查标签是否变化
  - 结果：论文描述了该检查流程，但未报告具体通过率或变化比例
  - 判断：论文有检查机制但未量化报告结果

分析：从现有材料能确认的消融/分析结论有三条。第一，联合机器人训练会降低视觉推理基准表现（74.9%→70.7%），论文通过交错ER数据缓解但未完全避免，说明多任务联合训练存在能力权衡。第二，多域监督的损失权重需要显式平衡：Mind2Act占66.7%训练token但仅5.7%示范，固定批大小会让其损失权重被低估到17.3%，目标46K监督token/更新可恢复其份额。第三，前缀缓存命中93.8%输入token，是多轮对话推理效率的关键。至于Adaptive Keypose本身、记忆/推理标签的独立贡献，论文在作者贡献中明确提到做了消融，但现有材料未包含结果表格或数字，因此无法判断这些组件的具体贡献幅度。

**论文自述局限**

- 推理与执行结合仍是挑战：Mind2Act World上Mind 56.7、Act 43.0，但组合套件M2A仅17.7，说明协调推理和执行在长交互中会累积误差。
- 迁移范围有限：评估覆盖三个仿真域，且三个域都在训练数据中；LIBERO-PRO只测试物体布局和任务目标变化，机器人和控制接口固定。
- 向物理机器人迁移未验证：仿真在模型生成响应时会暂停，而物理环境不会，实时性约束下的表现未知。
- 跨机器人 embodiment 的泛化未评估。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 一个9B VLM通过仿真监督可以同时学会记忆、推理和操作：单检查点在RoboMME达93.1%、LIBERO-PRO达71.5%、Mind2Act World Clean验证集33.8分。
- 数据引擎通过记录专家在“当时可用证据”下的记忆更新、推理和决策，为三种能力提供监督；26K示范覆盖84个任务。
- Adaptive Keypose将路径、到达时间和下次观测截止步数打包进一次文本响应，减少模型调用次数，使模型可以一次规划多步运动并在中途请求反馈。
- 训练和推理效率显著：401 H200 GPU小时联合训练，LIBERO-PRO每回合6.78秒模型时间，约为PEAR报告值的1/82和1/84。

**结论成立的条件**

- 所有结果均在三个仿真域内取得，且这三个域都在训练数据中；跨域零样本迁移未验证。
- RoboMME结果使用了约10倍于原始1,600示范的训练数据（16K），与零样本基线不是同数据条件。
- Mind2Act World的33.8是验证集结果，与其他模型的测试集结果不可直接比较。
- 效率对比中PEAR的33K H100小时是强化学习成本，WoRV-0的401 H200小时是监督训练成本，加速器类型不同。
- LIBERO-PRO上GPT-6 Astra和SPAR-9B的数字来自不同评估条件，不能直接与WoRV-0的71.5%做严格排名。

**仍不确定或未覆盖的部分**

- Adaptive Keypose和记忆/推理标签的独立消融结果未在现有材料中呈现，无法量化各组件贡献。
- 物理机器人部署和实时性约束下的表现未评估。
- 跨机器人 embodiment 的泛化未评估。
- 推理与执行结合（M2A套件17.7分）的具体失败模式和改进方向未给出定量分析。
- 数据引擎“未来证据泄漏”检查的具体通过率未报告。

> **带走一句话**
>
> WoRV-0证明了一个9B开源VLM可以通过“记录专家何时知道什么”的仿真监督和Adaptive Keypose动作表示，在单一检查点内同时获得记忆、推理和操作能力，但这一结论目前只在三个训练域覆盖的仿真环境中成立，向物理机器人和跨 embodiment 的迁移仍是开放问题。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.3 表3 RoboMME test success — “WoRV-0 10 $\times$ 97.0 89.0 96.5 90.0 93.1” 支持：WoRV-0在RoboMME上达到93.1%成功率，四个套件均不低于89%
- **[S2]** §5.4 表5 LIBERO and LIBERO-PRO success rates — “WoRV-0 89.8 70.0 67.3 87.0 61.9 71.5” 支持：WoRV-0在LIBERO-PRO上达到71.5%，领先PEAR和PEAR-Go
- **[S3]** §5.5 Training and Inference Efficiency — “Joint supervised training from WoRV-0-Base across all three domains takes 401 H200 GPU-hours.” 支持：联合训练成本为401 H200 GPU小时
- **[S4]** §5.5 Model time — “WoRV-0 averages 6.78 seconds of model time per episode on one H100” 支持：WoRV-0推理时间为每回合6.78秒
- **[S5]** §5.3 表3 RoboMME test success — “PEAR, 27B 0 5.0 16.0 46.0 7.0 18.5” 支持：PEAR零样本在RoboMME上仅18.5%，说明现有机器人控制VLM在记忆任务上失效
- **[S6]** §5.4 表4 Mind2Act World Clean scores — “WoRV-0 Val. 56.7 43.0 17.7 33.8” 支持：WoRV-0在Mind2Act World Clean验证集上Mind 56.7、Act 43.0、M2A 17.7、总分33.8
- **[S7]** §4.3 Training WoRV-0 — “With thinking disabled, average accuracy on eight ER benchmarks rises from 66.5% to 74.9%.” 支持：WoRV-0-Base在8个ER基准上从66.5%提升到74.9%
- **[S8]** §4.3 Training WoRV-0 — “To maintain spatial skills, we interleave ER examples, which account for 8% of all tokens and a quarter of supervised tokens.” 支持：联合训练时交错8% ER token以维持空间技能
- **[S9]** §4.4 Efficient Long-Context Training — “Mind2Act accounts for only 5.7% of demonstrations but 66.7% of training tokens” 支持：Mind2Act占5.7%示范但66.7%训练token，说明长序列训练的不平衡
- **[S10]** §4.4 Efficient Long-Context Training — “In an offline simulation with a fixed number of sequences per update, Mind2Act contributes 44.8% of supervised tokens but receives only 17.3% of the loss weight.” 支持：固定批大小导致Mind2Act损失权重被低估到17.3%
- **[S11]** §5.5 Token usage and prefix caching — “prefix caching hits 93.8% of input tokens” 支持：前缀缓存命中93.8%输入token，是多轮对话推理效率的关键
- **[S12]** Discussion and Limitations — “its performance drops considerably when both capabilities are required” 支持：推理与执行结合时性能显著下降，是论文自述局限
- **[S13]** Discussion and Limitations — “The evaluation of WoRV-0 spans three simulation domains, all of which are represented in the training data.” 支持：评估范围限于三个训练域覆盖的仿真环境
- **[S14]** Discussion and Limitations — “In Mind2Act World, the simulator pauses while the model generates a response, whereas in physical environments, the scene continues to evolve during inference.” 支持：仿真与物理环境的实时性差异是未验证的迁移挑战
- **[S15]** §5.2 Do Manipulation Skills Transfer to Memory Tasks? — “All three models score at most 5%, while GPT-6 Astra achieves 87.5% without training on RoboMME” 支持：现有机器人控制VLM在Counting套件上最高5%，说明操作技能不自动带来记忆能力
- **[S16]** §5.3 Comparison at a similar data scale — “On Imitation the ordering reverses (90.0% vs. 95.0%).” 支持：WoRV-0在Imitation上落后LTM-π 5个百分点，说明不同记忆形式仍有差异
- **[S17]** §5.4 Changing the scene or the instruction — “Across 8,000 LIBERO-PRO trials [54], WoRV-0 scores 71.5%, ahead of PEAR by 9.4 points and PEAR-Go by 8.2.” 支持：LIBERO-PRO上WoRV-0领先PEAR 9.4分、PEAR-Go 8.2分
- **[S18]** §5.5 Robot training — “For reinforcement learning on LIBERO alone, PEAR uses 33K H100-hours (about $82\times$ as many GPU-hours)” 支持：PEAR的33K H100小时是强化学习成本，与WoRV-0的监督训练成本类型不同
- **[S19]** §5.4 Familiar tasks — “The same checkpoint solves 89.8% of 2,000 standard LIBERO trials [28], compared with 73.4% for PEAR and 76.5% for PEAR-Go” 支持：WoRV-0在标准LIBERO上89.8%，领先PEAR和PEAR-Go
- **[S20]** §5.4 Mind2Act World Clean scores 表4 — “GPT-6 Astra Test 55.9 44.6 13.3 31.8” 支持：GPT-6 Astra在Mind2Act World测试集上总分31.8，与WoRV-0验证集33.8不可直接比较

**论文自述局限**

- 推理与执行结合仍是挑战：Mind2Act World上Mind 56.7、Act 43.0，但组合套件M2A仅17.7，说明协调推理和执行在长交互中会累积误差。
- 迁移范围有限：评估覆盖三个仿真域，且三个域都在训练数据中；LIBERO-PRO只测试物体布局和任务目标变化，机器人和控制接口固定。
- 向物理机器人迁移未验证：仿真在模型生成响应时会暂停，而物理环境不会，实时性约束下的表现未知。
- 跨机器人 embodiment 的泛化未评估。

**建议后续验证**

- 在物理机器人上部署WoRV-0，验证实时性约束下（模型推理期间场景持续变化）的记忆与推理能力是否保持。
- 在训练域之外的仿真基准上做零样本迁移测试，验证数据引擎和Adaptive Keypose的泛化性。
- 补充Adaptive Keypose与记忆/推理标签的独立消融实验，量化各组件对RoboMME和Mind2Act World分数的贡献。
- 在相同数据量（如1×示范）和相同评估条件下，与GPT-6 Astra、SPAR-9B做严格对比，消除数据量和验证/测试划分的混淆。
- 测试跨机器人 embodiment 的迁移，验证文本接口和Adaptive Keypose是否与具体机器人形态解耦。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47164/fig-01.png)

*图 1：Figure 2 : WoRV-0 in Mind2Act World. The model recalls symbol values to compute a keypad code (a), learns a control rule by probing buttons (b) and predicts where to place a macaron as the cake rotates (c). ｜ 出处：https://arxiv.org/html/2612.47164v1/rollouts.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47164/fig-02.png)

*图 2：Figure 3 : From memory to motion. In this RoboMME training example, the expert tracks the cover hiding a cube (a), uses its last recorded position to select a grasp (b) and checks the finger gap before continuing the lift (c). ｜ 出处：https://arxiv.org/html/2612.47164v1/episode.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47164/fig-03.png)

*图 3：Figure 5 : Training WoRV-0. Token shares for Base (a) and joint training (b). Both use embodied reasoning (ER) examples (c). ｜ 出处：https://arxiv.org/html/2612.47164v1/base.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47164/fig-04.png)

*图 4：Figure 6 : Batching and parallel execution. Panel (c) shows one of eight batches from the same length bucket. Each strip is a Mind2Act sequence, with ticks at response ends. Panel (b) shows G and (d) distributes A–H across four GPU groups. ｜ 出处：https://arxiv.org/html/2612.47164v1/length_grouping.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47164/fig-05.png)

*图 5：Figure 7 : LIBERO layouts. Initial views from four training demonstrations per task and layout source. ｜ 出处：https://arxiv.org/html/2612.47164v1/layout_examples.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
