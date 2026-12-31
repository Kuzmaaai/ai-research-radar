# VLA 与具身策略的输入表示、更新信号与评估对齐

> 同方向串讲 · SERIES

**共同问题：**本期五篇论文都围绕具身策略在部署或训练中如何可靠地把外部信息转化为动作这一问题展开，但切入点不同：A 关注预训练 VLA 如何通过视觉指令降低语言歧义并实现可操控性；B 关注 LLM 驱动的具身代理在社交触摸判断中如何权衡用户请求与情境规范；C 关注 VLA 仅凭二元结果进行递归自改进时如何避免性能退化与技能遗忘；D 关注足式机器人 RL 如何利用形态对称性与 Koopman 线性表示提升数据效率与可解释性；E 关注 DRL 形态-控制共设计如何以期望成本衡量并降低单次运行与重复运行的总代价。共同点是：它们都不把策略架构本身当作唯一变量，而是把输入表示、更新信号、先验约束或评估协议作为可独立设计、可系统消融的环节，并各自在特定任务、机器人或评估设定下给出条件性结论。

**包含论文（5 篇）：**

1. **论文 A：When and How to Apply Visual Instructions for Vision-Language-Action Models** — VLA · arXiv cs.RO
2. **论文 B：Aligned by Default, Divergent on Request:Human LLM Judgments of Social Touch for Embodied AI** — VLA · arXiv cs.HC
3. **论文 C：Keep What You Know, Fix As You Go: Evolving Vision-Language-Action Models Beyond Demonstrations** — VLA · arXiv cs.RO
4. **论文 D：Interpretable and Efficient Equivariant State Representations for Locomotion Policies** — VLA · arXiv cs.RO
5. **论文 E：Reducing the expected cost of robot morphology-control co-design via progress-aware joint optimization** — VLA · arXiv cs.RO

---

## 比较速览

| 比较维度 | 论文 A｜When and How to Apply Visual Instructions for Vision-Language-Action Models | 论文 B｜Aligned by Default, Divergent on Request:Human LLM Judgments of Social Touch for Embodied AI | 论文 C｜Keep What You Know, Fix As You Go: Evolving Vision-Language-Action Models Beyond Demonstrations | 论文 D｜Interpretable and Efficient Equivariant State Representations for Locomotion Policies | 论文 E｜Reducing the expected cost of robot morphology-control co-design via progress-aware joint optimization |
| --- | --- | --- | --- | --- | --- |
| 任务与设定 | 预训练 VLA 的视觉指令可操控性研究：在不改架构的前提下，把目标标记合成到相机 RGB 输入，研究指令时机、形状、交付格式与视角覆盖；仿真含 Scattered Objects、Cluttered Objects、Irregular Objects 三个 pick-and-place 环境，真实机器人含 Scattered Objects、ISO、Chess 三个任务。 | LLM 与人类对具身 AI 社交触摸判断的对齐评估：40 个书面场景（人际关系 5 级×情绪 4 级×场景 2 级）×8 种候选行为（7 种触摸+1 种非接触）×有无明确触摸请求，比较 400 名日语成人与 8 个 LLM 的适当性评分。 | VLA 递归自改进（RSI）：从预训练策略出发，每代用 1-shot 练习 rollout 收集成功/失败轨迹，仅凭二元结果 R(τ)∈{0,1} 更新单个 Action-Expert LoRA；实验覆盖 3.0B GR00T、3.3B π0.5、450M SmolVLA 三种规模与 7/12/14-DoF 本体。 | 足式机器人运动策略的等变状态表示：在 PPO actor-critic 框架内，用固定等变随机傅里叶特征与闭式 Koopman 近似提供特权状态预测，并约束 actor 等变、critic 不变；实验覆盖 CyberDog 2 与 Unitree Go2 两个四足机器人、四个任务，其中 motor failure 部署在真实 Go2。 | DRL 形态-控制共设计：在固定拓扑下优化 8 个连续形态参数，用共享或分量级策略的回合回报更新形态分布；实验环境为 Gymnasium Walker2d-v5（MuJoCo），每个方法五个种子，以期望成本 C=C_run×N(R*) 衡量达到目标回报的代价。 |
| 关键改动或干预环节 | 不改策略架构，只改策略“看到什么”：把点/框/掩码以 overlay（α=0.75）、blur、blackout 或 separate image 格式合成到 RGB 输入；系统消融信号时机（live 每步更新 vs static 首帧一次 vs 0.05–0.5 s 及 5 s 以上延迟）、形状、交付格式与视角覆盖（全部/仅腕部/仅侧视）。 | 把“明确触摸请求”作为独立操纵变量，与关系、情绪、场景交叉构造 640 个条件；用同一套场景和七点量表同时测人类与 8 个 LLM，以请求效应差异 ΔD 分离“固定条件下相关”与“偏好表达下如何调整”。 | 只更新单个 Action-Expert LoRA，不改 VLM 编码器、不加测试时裁判；三个算子分别对应：分歧切分+本体感受夹爪守卫（只惩罚失败轨迹分歧后窗口）、能力门控速度锚定（Flow-ODE Grönwall 界约束速度场漂移）、多锚点极锥双 QP 巩固（保护已掌握锚点）。 | 改状态表示与先验注入方式而非 RL 算法：RFF 提升函数按构造等变且只评估一次，Koopman 算子用 EDMD 闭式解加群平均投影到等变子空间，Koopman 一步预测作为 critic 特权观测，actor 等变、critic 不变。 | 保留 Base-JO 联合结构，改五个设计选择：输入归一化（形态参数缩放到 [-1,1]）、进度感知初始化（PA-Init 拟合 GMM 到最快形态）、分量级策略（CwP）、tanh-squashed Gaussian 采样、秩基形态更新与最终退火。 |
| 实验协议与证据 | 仿真中每个条件单独微调 π0.5 60k 步、400 episode 评估、95% Wilson 区间、单种子；跨骨干在 π0、GR00T N1.7、SmolVLA 上做针对性检查；真实机器人用盲法随机区组协议，SAM 3 在线生成掩码，Chess 每条件 72 次 rollout。 | 400 名日语成人（201 无请求、199 有请求，被试间设计，每场景每条件约 20 人）与 8 个 LLM（Claude、Gemini、GPT 共 8 个版本，2026 年 11 月采集，每请求条件重复 5 次推理）；ΔD 用 2,000 次 bootstrap 估计置信区间，线性混合效应模型检验行为与情境交互。 | 全部对比方法共享相同 FP32 Action-Expert LoRA 位置、活跃自由度掩码、1-shot 预算 B_r 和 SHA-256 锁定的 CRN 评估种子；GR00T-3B 四代 Target-4 为 3-seed（N=80/seed），Full 10-Task 为 S1（N=200）；π0.5 3-task 与 10-task 为 3-seed；SmolVLA 为 3-seed（N=120/seed）；部署保持 1.0× 推理延迟。 | 每个消融方法 5 个种子；CyberDog 2 的 stand dance/walk slope 训练 30000 次迭代、push door 18000 次；RFF 特征数 m=3n_x，Koopman 初始化用 100000 条转移；真实机器人部署为每种方法一次遥操作运行，不是多次统计。 | Walker2d-v5，8 个连续形态参数，回合截断 600 步；每个方法种子 41–45 共五次运行；所有返回对用同一评估程序（固定形态、确定性策略跑 100 个回合）；成本按 C=C_run×N(R*) 计算，N 由五次运行中达到目标的比例估计。 |
| 成立条件与局限 | 结论建立在信号在训练和评估时一致施加的设定上；延迟实验用 live 训练的策略在推理时喂旧信号，测的是推理期容忍度而非训练期延迟；仿真延迟与视角实验用真值掩码，真实分割误差下的退化未测；设计空间扫描主要在 π0.5 上完成，其他骨干只做针对性检查。 | 结论针对日语成人样本、8 个特定版本 LLM、单一措辞的请求和书面 vignette；人类与 LLM 数据收集程序不同（人类连续评 8 种行为，LLM 独立评每个行为）；ΔD 置信区间只反映人类抽样和 LLM 运行间变异，不反映场景或模型选择变异；不能直接外推到其他文化、语言、模型或真实机器人互动。 | 分歧定位依赖归档中有非零基础支持（p̄0>0），近零基础支持任务（place_container_plate）所有方法 Gen2 均为 0/14；镜像对称任务（libero_90:64）仍回退；450M SmolVLA 上只能防崩塌、两轮内未超过 θ0；离线训练比 ReST 慢 1.4–2.3×；I_exp 门控使 GR00T-3B 走纯 CFM 巩固而 π0.5/SmolVLA/RoboTwin 走探索+排斥，不是同一套运行配置。 | 依赖系统具有已知形态对称性（本文为矢状面反射 C2）；RFF 是固定特征，表达能力受特征数和带宽影响；单步 Koopman 预测；理论分析假设 i.i.d. 转移样本而 RL 实际是轨迹数据；实验限于四足机器人任务，训练时间比较在各自专用 A100 GPU 上进行。 | 实验只在一个平面运动任务（Walker2d）的仿真中、每个方法五个种子；五次全成功时成功概率的 95% Clopper–Pearson 下界只有 0.48；PA-JO 与 Base-JO (matched) 的差异在多重比较校正后不显著（p=0.072）；成本优势依赖单位：环境步数上加速双层方法更便宜，墙钟时间上 PA-JO 从 75% 目标起更便宜；成本 C 只对测试的预算成立。 |
| 不能说明什么 | 不能说明视觉指令收益来自架构改进（本文未改架构）；不能说明训练期延迟或陈旧信号训练的效果（未做）；不能说明真实分割误差下的鲁棒性（未报告系统性实验）；不能说明仿真中空指令/无关指令与正确指令表现相同这一现象在真实任务中是否成立（Chess 中语言+视觉最好，互补性未在仿真中复现）。 | 不能说明请求措辞、位置、具体性变化是否改变 ΔD（未做消融）；不能说明行为标签中的社会意图词是否驱动差异（未做消融）；不能说明指令微调或谄媚缓解训练能否缩小 ΔD（论文明确说仍是开放问题）；不能说明 LLM 如何解释请求（未分析 rationales）；不能说明书面判断是否反映真实机器人接触反应。 | 不能说明更长递归轮次（>4 代）与真实硬件部署的效果（论文自述为未来工作）；不能说明镜像对称任务干扰的通用解决方案；不能说明 450M 容量下如何超过 θ0；不能说明 3-task 训练下 SOLVER 在零样本 LIBERO-PRO 上落后于 w_neg=0 和 Pos.-Only Vel. TR 的原因。 | 不能说明 Koopman 预测本身带来最终性能提升（论文结论指出等变提升表示 eRFF 比 Koopman 预测带来更显著收益，Koopman 预测主要加速早期收敛）；不能说明方法在其他机器人、任务或超参下的表现；不能说明真实机器人部署的统计显著性（每种方法一次遥操作运行）。 | 不能说明代理间隙本身的量级（论文明确说没有直接测量，消融测量的是扭曲的“签名”而非间隙本身）；不能说明方法在 Walker2d 之外任务的可迁移性（论文明确说需要更多任务和种子）；不能说明其他预算下的成本；不能说明 PA-JO 相对 Base-JO (matched) 的差异在多重比较校正后显著。 |

## 证据边界

本材料中的五篇论文是同一 VLA/具身策略大方向下的并行方案，分别处理视觉指令可操控性、LLM 社交触摸判断对齐、VLA 递归自改进、足式机器人等变状态表示与形态-控制共设计；没有证据表明存在继承或引用关系。各篇的数据集、机器人平台、指标、预算与比较协议不同，不能排统一榜或给出综合评分；文中出现的数字均来自对应论文的材料或单篇阅读稿，仅用于说明各自机制与条件性结论，不构成跨论文的横向比较。

- 继承箭头：不绘制（没有证据支持继承/引用关系）
- 排名政策：不排统一榜；不同协议、数据集与预算下的数字不直接横向比较。

---

## 论文 A｜When and How to Apply Visual Instructions for Vision-Language-Action Models

> **本篇主线：**视觉指令要实时对齐、叠加在原有图像上，短延迟可容忍，长延迟会反噬。

- 方向：VLA / VLM
- 任务：VLA · arXiv cs.RO
- 原文链接：https://arxiv.org/abs/2612.46896v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

VLA 模型把相机观测和语言指令映射成机器人动作，是通向通用机器人策略的一条路径。但它的可用性取决于能否准确说明“要做什么”。论文引用的近期评测指出：当场景本身暗示一个熟悉任务时，VLA 经常忽略或走捷径；在窄任务分布上微调会进一步降低对新指令的响应；即使对当前模型，在 rollout 中途切换指令也不可靠。语言本身在多个物体可能匹配同一描述时就有歧义，而即使描述精确，也不能保证策略正确解析指代。

视觉指令是一条直接的补救路线：在相机图像上直接标出目标，减少语言输入的歧义并提高可操控性。由于 VLA 本来就消费多路图像流，视觉信号可以通过策略已有的图像输入送入，不需要改架构。但论文指出，视觉指令是否有效取决于“何时”和“如何”标记目标——这正是本文要系统回答的问题。

这篇论文值得读的地方在于：它把视觉指令本身当作一个设计空间来系统消融（时序、形状、投递格式、视角覆盖），而不是把标记和专用架构捆绑在一起；并且先在仿真里做可控扫描，再把关键结论带到三台真实机器人上，用盲法、随机区组协议验证。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于 VLA 的可操控性与指令跟随这条线，具体是“加性视觉引导”：给定相机观测，生成一个标记目标的引导信号，合成到 RGB 输入上，再通过预训练 VLA 已有的图像输入送入策略。策略架构不改、不加辅助损失、不加专用融合模块；策略在带该信号的演示上端到端微调，训练和评估时信号施加方式一致。

*任务设定：输入、输出与成功标准（据材料 §3、§A.1、§C.3）*

| 项目 | 内容 |
| --- | --- |
| 输入 | 三路相机图像、语言指令、末端执行器与夹爪状态；视觉条件下图像上叠加目标标记 |
| 输出 | 末端执行器位姿与夹爪命令；仿真 20 Hz，真实机器人控制频率 50 Hz |
| 仿真成功标准 | 目标在箱中且没有其他物体在箱中；其他物体进箱或超过 35 s 即失败 |
| 真实机器人终止 | 达到推理次数上限（Scattered Objects 与 ISO 为 110 次）或触发保护停止；放错物体、抓错棋子等也判失败 |
| 评估协议 | 仿真同一场景同一随机种子；真实机器人盲法、随机区组，操作员不知道当前是否使用视觉信号 |

任务覆盖三个仿真环境（Scattered Objects、Cluttered Objects、Irregular Objects，均为抓取放置）和三个真实环境（Scattered Objects、Item Sticking Out、Chess）。除 Chess 外，测试目标都是训练中未见过的物体。Chess 的指令指定两个位置，视觉指令同时用不同颜色标出源格和目标格，并额外评估“只有视觉、没有文本指令”的条件。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，视觉标记通常和专用架构捆绑：MOO 把单像素标记追加到 RT-1 观测；RoboGround 通过通道拼接和 mask-guided perceiver 把掩码送入从头训练的 GR-1 复现；MaskWAM 用首帧 SAM 3 掩码锚定世界-动作模型并训练其前向传播；PixelVLA 给基础 VLA 加提示编码器、多尺度像素感知编码器和新动作解码器。信号属性从未与架构独立变化。

第二，时序被固定为方法的一部分：MOO、RoboGround、MaskWAM、Point-VLA 只在首帧计算一次信号；Li et al. (2025a) 全程跟踪目标；VP-VLA 在夹爪状态变化时重算提示；PEEK 以固定间隔查询 VLM，每次查询耗时数秒。论文明确指出，此前没有工作比较实时信号与静态信号，也没有测量策略对信号延迟的敏感度。

第三，形状与格式的消融各自为战、结论不一：Lee et al. (2025b) 对冻结 VLA 发现掩码远好于框或点；Tsai et al. (2026) 报告画在图像上的点远不如注入动作头的点；Point-VLA 发现画框好于把框外涂黑；PEEK 涂黑无关区域在其作者实验中有效，但 Wu et al. (2026a) 在两个任务上发现它比没有视觉提示更差。

**既有路线及其局限**

- 专用架构路线（MOO、RoboGround、MaskWAM、PixelVLA）：信号与集成机制绑定，无法独立变化信号属性，也难以直接加到预训练 VLA 上。
- 固定时序路线（首帧静态、固定间隔查询、状态触发重算）：时序是方法的一部分，从未与实时信号对比，延迟敏感度未知。
- 单因素消融路线（Lee et al. 2025b、Tsai et al. 2026、Point-VLA、PEEK、Wu et al. 2026a）：形状、格式、视角各自在自己的设定里比较，结论互相冲突。
- 减法干预路线（BYOVLA、OBEYED-VLA）：通过移除内容改善 VLA，但干预永远是移除、视角固定、新鲜度不是因素；移除后策略没有完整 RGB 可回退，OBEYED-VLA 自己的失败分析报告遮挡破坏基础视角选择时策略无路可走。

> **缺口一句话**
>
> 视觉指令的“何时更新”和“如何标记”从未在同一个不改架构的设定里被独立、系统地比较过，因此无法回答：实时信号是否必要、能容忍多大延迟、哪种形状和格式可靠、哪些视角需要携带信号。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“信号本身”而不是改策略架构。理由有三：其一，VLA 已经消费多路图像流，把标记合成到 RGB 上就能通过已有输入送入，不需要辅助损失或融合模块，因此可以简单加到预训练 VLA 上；其二，只有架构不变，形状、格式、时序、视角才能作为独立变量被交叉比较；其三，加性信号与完整 RGB 并存，分割出错只会削弱提示而不会破坏策略看到的画面，避免了减法干预“没有回退”的依赖。

> **改动逻辑**
>
> 把视觉指令从“方法的一部分”降级为“输入的一个可调属性”：先固定架构，再在格式（形状×投递方式）和质量（延迟×视角覆盖）两个维度上扫描，最后把最重要的发现带到真实机器人。这样得到的结论是关于信号设计的，而不是关于某个专用模块的。

> **借力点与代价**
>
> 借力点：复用预训练 VLA 的图像输入和端到端微调流程，无需新模块；仿真里用真值掩码可以精确控制信号质量。代价：每个条件都要单独微调一个策略（仿真 60k 步、单种子），扫描成本高，因此主扫描只在 π0.5 上做，其他骨干只做定向检查；延迟和视角实验在仿真里用真值掩码，真实分割误差下的退化未被测量。

> **适用边界**
>
> 结论成立的前提是：信号在训练和评估时以相同方式施加；仿真中信号与真值在时空上一致；真实机器人上掩码由 SAM 3 在线生成且不做人工修正。论文自述，策略在真实分割错误下如何退化、如何训练对错误和过时信号的鲁棒性，是最直接的后续工作。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分两阶段。第一阶段在仿真里做广泛调查：掩码质量、覆盖和时序可以精确控制，评估成本允许扫描设计空间。主体实验用 π0.5 作为基础策略；为检查结论不是单一骨干的产物，额外在 π0、GR00T N1.7、SmolVLA 上做较小的定向比较。第二阶段把最重要的发现带到真实硬件，设计尽量保留仿真配对结构的评估协议。

*视觉信号设计空间（据材料 §3.1）*

| 维度 | 取值 | 说明 |
| --- | --- | --- |
| 形状 | 点、边界框、分割掩码 | 框为 2 像素轮廓，点为半径 7 像素的圆盘 |
| 投递格式 | 叠加（不透明度 α=0.75）、单独图像、背景涂黑、背景模糊 | 点未测试模糊和涂黑；单独图像增加一路输入，三通道分别携带三路相机的信号 |
| 信号延迟 | 实时（每次观测重算）、延迟至多 10 s、静态（首帧计算后固定） | 延迟条件用实时训练的策略评估，喂入更早观测算出的信号 |
| 视角覆盖 | 全部视角、仅两个腕部相机、仅侧视相机 | 其余视角保留普通 RGB |

**从输入到输出的操作步骤**

1. **生成引导信号**：从相机观测生成标记目标的信号。仿真中用模拟器真值渲染所有变体；真实机器人上用 SAM 3 在线生成掩码，不做人工修正。
2. **合成到 RGB 输入**：按选定形状和格式把信号合成到图像上：叠加用红色绘制形状、α=0.75；涂黑把背景置黑；模糊对背景做高斯模糊；单独图像增加一路三通道输入。
3. **送入未修改的策略**：合成后的图像通过预训练 VLA 已有的图像输入送入，与普通 RGB 帧完全一样，不改架构、不加辅助损失或融合模块。
4. **端到端微调**：在带该信号的演示上微调基础预训练检查点，批大小 16、单种子。仿真预测 30 个动作执行前 10 个；真实机器人预测 50 个执行前 20 个。每个比较条件都是单独微调的策略，训练和评估时信号施加方式一致。
5. **评估**：仿真：同一场景、同一随机种子，400 回合，95% Wilson 区间。真实机器人：盲法、随机区组，每个候选在同一批环境实例上以随机顺序评估，操作员不知道模型身份。

**公式**

```text
I_cond = Composite(I_RGB, S_t, shape, format, α=0.75);  π_θ(a_t | I_cond, l, q_t)
```

**白话：**白话解释：I_RGB 是相机原始图像，S_t 是时刻 t 的目标信号（点/框/掩码），Composite 按选定格式把信号画到图像上（叠加时 α=0.75），得到条件图像 I_cond；策略 π_θ 在给定条件图像、语言指令 l 和机器人状态 q_t 时输出动作 a_t。架构 θ 不变，变的只是 I_cond 的构造方式。

> **贯穿例子：Cluttered Objects 里的一只目标杯**
>
> 场景是一个碗里随机堆着 10 个物体，目标杯被最后丢在堆顶。语言指令是“Pick the target and place it into the box”。视觉条件下，SAM 3 在每次观测时重新分割目标杯，把掩码以 α=0.75 的红色叠加到三路相机图像上，再送入 π0.5。如果信号是静态的（只在首帧算一次），机器人移动后杯子在画面中的位置变了，掩码还停在原处，策略看到的标记与场景不一致；如果信号延迟 0.25 s，掩码基本还跟得上，成功率与实时信号接近；如果延迟 5 s 以上，实时训练的策略反而比静态训练的策略更差，因为它从未见过过时信号，被误导了。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

仿真设置：除非另有说明，每个结果是 π0.5 策略训练 60k 步后在 400 回合上的成功率，误差棒为 95% Wilson 区间。真实机器人设置：三个任务，掩码叠加格式，SAM 3 在线生成掩码，盲法随机区组协议。

*实时训练策略在不同信号延迟下的成功率（%，表 1）*

| 信号延迟 | Scattered Objects | Cluttered Objects | Irregular Objects |
| --- | --- | --- | --- |
| 0 s（实时） | 71 | 68 | 32 |
| 0.05 s | 72 | 66 | 38 |
| 0.25 s | 71 | 66 | 36 |
| 0.5 s | 68 | 65 | 34 |
| 静态（∞） | 57 | 39 | 32 |

读表：静态信号造成明显下降——Scattered Objects 从 71% 降到 57%，Cluttered Objects 从 68% 降到 39%；Irregular Objects 上两者相同（32%）。合理延迟的掩码几乎恢复实时条件的全部性能：延迟至多 0.5 s 时成功率最多下降 3 个百分点。SAM 3 在 RTX 5090 上每张图约 75 ms，三路相机异步计算约滞后 0.1–0.25 s，落在可容忍范围内，因此实时信号的好处可以在不增加推理延迟的情况下获得。延迟 5 s 以上时，实时训练的策略跌到静态策略之下，在 Cluttered Objects 上甚至低于纯语言基线；论文将其归因于训练–评估不匹配：静态策略学会了把过时信号当粗略提示，实时策略从未见过过时信号。

格式与形状：在 Scattered Objects 上形状影响很小，点、框、掩码表现相当；在 Cluttered Objects 上掩码在每种格式里都是最佳形状；保留预训练视觉分布的格式（叠加、模糊）倾向于优于剧烈改变分布的格式（涂黑、单独图像）；在 Irregular Objects 上模糊往往优于其他格式。所有条件都大幅优于无视觉条件的基线。跨骨干：视觉引导在四个骨干、每个环境上都优于纯语言基线，多数情况下幅度很大；GR00T 和 SmolVLA 上点始终最弱，掩码或框最强。视角覆盖：腕部视角的引导在 Scattered 和 Cluttered 上优于仅侧视；仅腕部接近全视角性能；Irregular Objects 上更广覆盖没有一致优势。

真实机器人：视觉引导在三个任务上都优于纯语言基线，Scattered Objects 上差距最大，ISO 上最小。论文的解读是：收益随任务对指代解析的需求而缩放——ISO 按构造只有一个物体突出，目标可从场景本身识别，视觉信号只在目标难以感知的实例上有帮助。Chess 上，语言+视觉最好，其次仅视觉，仅语言明显最差，两个策略都呈此顺序；每条件 72 次 rollout，组合对仅视觉的领先在置信区间内，但顺序一致。论文指出仿真中没有看到这种互补性：Cluttered Objects 上，用空指令或无关指令训练的策略与同时给正确语言指令的策略表现相同。

> **证据：**[证据 S1] [证据 S2] [证据 S3] [证据 S4] 表 1 支持“短延迟几乎无损、静态信号明显下降”；§4.2.1 支持“所有条件优于基线、掩码和框可靠”；§4.3 支持“真实机器人三个任务一致提升”。

> **读数字前先看条件**
>
> 表 1 的延迟条件不是单独训练的策略：它们用实时训练的策略评估，喂入更早观测算出的信号；只有静态条件（∞）是单独训练的策略。仿真延迟和视角实验用真值掩码，真实机器人用 SAM 3 在线掩码且不做人工修正。仿真每个条件单种子、60k 步、400 回合；真实机器人每模型样本量见图 8（Chess 每条件 72 次 rollout）。跨骨干只做定向检查，主扫描只在 π0.5 上。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **信号延迟（实时 vs 延迟 vs 静态）** ｜ 状态：已报告
  - 设置：π0.5，掩码叠加，三路相机；延迟条件用实时训练策略评估，静态条件单独训练；GR00T 重复扫描
  - 结果：静态信号使 Scattered 从 71% 降到 57%、Cluttered 从 68% 降到 39%，Irregular 不变（32%）；延迟至多 0.5 s 最多降 3 个百分点；延迟 5 s 以上实时训练策略低于静态策略，Cluttered 上低于纯语言基线；GR00T 上实时比静态高 5–9 个百分点，5 s 以上同样反转
  - 判断：时序对齐是关键因素；短延迟可容忍，长延迟会因训练–评估不匹配而反噬
- **形状×投递格式扫描** ｜ 状态：已报告
  - 设置：π0.5，三种形状（点、框、掩码）×四种格式（叠加、模糊、涂黑、单独图像），三个仿真环境；点未测试模糊和涂黑
  - 结果：Scattered 上形状影响小；Cluttered 上掩码在每种格式里最佳；保留预训练视觉分布的格式（叠加、模糊）倾向优于涂黑和单独图像；Irregular 上模糊往往最好；所有条件大幅优于基线
  - 判断：格式比形状更重要；掩码和框是可靠的叠加选择
- **跨骨干形状比较** ｜ 状态：已报告
  - 设置：π0、GR00T N1.7、SmolVLA，格式固定为叠加，三个仿真环境
  - 结果：视觉引导在每个骨干每个环境都优于纯语言基线；GR00T 和 SmolVLA 上点最弱、掩码或框最强；四个骨干上最佳与最差形状差距：π0.5、π0、GR00T 至多 10 个百分点，SmolVLA 至多 16 个百分点
  - 判断：视觉引导的效果不限于 π0.5；形状效应随骨干和任务变化，但掩码和框普遍可靠
- **视角覆盖** ｜ 状态：已报告
  - 设置：π0.5，掩码叠加，实时信号；全部视角 vs 仅腕部 vs 仅侧视；每条曲线一次训练、四个检查点
  - 结果：腕部视角引导在 Scattered 和 Cluttered 上优于仅侧视；仅腕部接近全视角；Irregular 上更广覆盖无一致优势；仅侧视的静态信号成功率变化至多 3 个百分点
  - 判断：策略主要依赖腕部视角；仅侧视不能获得全部收益
- **语言指令消融** ｜ 状态：已报告
  - 设置：Cluttered Objects，掩码叠加；额外训练两个策略：空指令、无关指令（“Fold the t-shirt”），训练和评估都用
  - 结果：两者与同时给正确语言指令的策略表现相同
  - 判断：仿真中视觉信号可以替代语言指令，未观察到互补性；真实 Chess 上观察到顺序一致但置信区间重叠的互补性
- **真实分割误差下的鲁棒性** ｜ 状态：未报告
  - 设置：仿真延迟和视角实验用真值掩码；真实机器人用 SAM 3 在线掩码但不做人工修正
  - 结果：材料未报告系统性的分割误差消融
  - 判断：策略在真实分割错误下如何退化、如何训练鲁棒性，论文自述为最直接的后续工作
- **延迟感知训练 / 自适应标记更新** ｜ 状态：未报告
  - 设置：论文在结论中提出为未来方向
  - 结果：材料未报告相关实验
  - 判断：属于论文建议的后续验证，不是已完成的消融

分析：消融的主线是“信号质量往往比信号形状更重要”。延迟实验说明，实时训练的策略对过时信号没有鲁棒性——延迟 10 s 时 Cluttered Objects 上成功回合平均长约 50%，而静态策略即使信号最过时也不变慢；这支持训练–评估不匹配的解释。格式扫描说明，剧烈改变预训练视觉分布的干预（涂黑、单独图像）通常不如保留分布的叠加和模糊，这与减法干预路线“移除后没有回退”的风险一致。视角覆盖说明腕部视角承载了大部分收益。语言消融在仿真中显示视觉信号可替代语言，但真实 Chess 上语言+视觉顺序最好，论文明确说组合对仅视觉的领先在置信区间内，因此互补性只是与预期一致的观察，不是统计上确立的结论。

**论文自述局限**

- 出于计算原因，设计空间扫描只在 π0.5 上进行，其他骨干只做定向检查。
- 延迟和视角覆盖实验在仿真中使用真值掩码。
- 策略在真实分割错误下如何退化、如何训练对错误和过时信号的鲁棒性，是最直接的后续工作。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 视觉指令可以通过策略已有图像输入送入，不改架构，在仿真四个骨干上优于同演示训练的纯语言基线。
- 实时信号（每次观测更新）显著优于静态首帧信号：Scattered 71% vs 57%，Cluttered 68% vs 39%；Irregular 上两者相同。
- 延迟至多 0.5 s 时成功率最多下降 3 个百分点，SAM 3 约 75 ms/图的运行时间落在可容忍范围内。
- 延迟 5 s 以上时，实时训练的策略低于静态训练的策略，Cluttered 上甚至低于纯语言基线；GR00T 上同样反转。
- 形状效应随骨干和任务变化，掩码和边界框是可靠的叠加选择；保留预训练视觉分布的格式（叠加、模糊）倾向优于涂黑和单独图像。
- 腕部视角引导接近全视角性能，仅侧视不能获得全部收益。
- 真实机器人三个任务上视觉引导一致优于纯语言基线；Chess 上语言+视觉顺序最好，但组合对仅视觉的领先在置信区间内。

**结论成立的条件**

- 信号在训练和评估时以相同方式施加；每个比较条件是单独微调的策略。
- 仿真延迟和视角实验使用与真值时空一致的真值掩码；真实机器人用 SAM 3 在线掩码且不做人工修正。
- 主扫描基于 π0.5、60k 步、单种子、400 回合；跨骨干结论来自较小的定向比较。
- 真实机器人评估为盲法随机区组，但物品位姿和环境光等残余差异无法精确控制，依赖顺序随机化在期望上共享。
- Chess 的互补性观察每条件 72 次 rollout，组合对仅视觉的领先在置信区间内。

**仍不确定或未覆盖的部分**

- 真实分割错误下策略如何退化，以及如何训练对错误和过时信号的鲁棒性——论文自述为后续工作。
- 延迟感知训练和自适应标记更新——论文在结论中提出，材料未报告实验。
- 仿真中未观察到语言与视觉的互补性，真实 Chess 上观察到顺序一致但置信区间重叠；两者差异的原因材料未给出。
- 更广的具身和环境覆盖——论文在结论中提出为未来方向。
- 与其他同方向工作的系统比较：需与其他篇的证据对照后再比较。

> **带走一句话**
>
> 给 VLA 加视觉指令，先保证信号跟得上观测（短延迟可容忍，静态或数秒延迟会反噬），再选保留预训练视觉分布的叠加格式和掩码/框形状，并优先覆盖腕部视角。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2.2 表 1 — “0 s (live) | 71 | 68 | 32” 支持：实时信号在三个仿真环境上的成功率基线
- **[S2]** §4.2.2 表 1 — “static ( $\infty$ ) | 57 | 39 | 32” 支持：静态信号在 Scattered 和 Cluttered 上明显低于实时信号，Irregular 上相同
- **[S3]** §4.2.1 第 1 段 — “Nevertheless, all conditions substantially outperform the unconditioned baseline, confirming that visual guidance helps a pretrained VLA.” 支持：所有形状×格式条件都大幅优于无视觉基线
- **[S4]** §4.3 第 2 段 — “Visual guidance improves performance on all three tasks.” 支持：真实机器人三个任务上视觉引导一致提升
- **[S5]** §4.2.2 第 2 段 — “At delays of 5 s and more, the live-trained policy falls below the static policy, even though a static signal is the limit of infinite delay.” 支持：长延迟使实时训练策略低于静态策略
- **[S6]** §4.2.2 第 2 段 — “a delay of up to 0.5 s lowers the success rate by at most 3 percentage points” 支持：短延迟几乎无损
- **[S7]** §4.2.1 第 1 段 — “In Cluttered Objects, the mask is the best shape in every format.” 支持：Cluttered Objects 上掩码在每种格式里最佳
- **[S8]** §4.2.1 第 1 段 — “formats that preserve the policy’s pretrained visual distribution (overlaying, blur) tend to outperform formats that alter that distribution more drastically (blackout, separate image)” 支持：保留预训练视觉分布的格式倾向优于剧烈改变分布的格式
- **[S9]** §4.2.2 视角覆盖段 — “Wrist-only guidance approaches all-view performance, while Irregular Objects shows no consistent advantage from broader view coverage.” 支持：仅腕部接近全视角，Irregular 上更广覆盖无一致优势
- **[S10]** §4.3 第 3 段 — “Combining the visual signal with language performs best, followed by the visual signal alone, with language alone clearly worst.” 支持：Chess 上语言+视觉最好、仅视觉次之、仅语言最差
- **[S11]** §4.3 第 3 段 — “With 72 rollouts per condition, the lead of the combination over the visual signal alone is within the confidence intervals” 支持：Chess 组合对仅视觉的领先在置信区间内
- **[S12]** §B.2 第 1 段 — “Figure 15 shows that both perform the same as the policy that receives the correct language instruction.” 支持：仿真中空指令或无关指令与正确语言指令表现相同
- **[S13]** §B.3 第 1 段 — “in Cluttered Objects at a 10 s delay, its successful episodes take about 50% longer than without delay.” 支持：延迟使实时训练策略的成功回合变长，支持训练–评估不匹配解释
- **[S14]** §B.4 第 1 段 — “at delays of 5 s and more it falls below the policy trained with a static signal in all three environments.” 支持：GR00T 上长延迟同样反转
- **[S15]** §B.5 第 1 段 — “The best and the worst shape differ by at most 10 percentage points for $\pi_{0.5}$ , $\pi_{0}$ , and GR00T, and by at most 16 for SmolVLA.” 支持：微调策略上形状差距远小于冻结 VLA 的先前报告
- **[S16]** §3.1.2 信号延迟段 — “SAM 3 (Carion et al., 2025), for example, needs about 75 ms per image on an RTX 5090 GPU” 支持：SAM 3 运行时间落在可容忍延迟范围内
- **[S17]** §5 Limitations and Future Work — “the design-space sweep is conducted on $\pi_{0.5}$ , with only a targeted check on other backbones, and the delay and view-coverage experiments use ground-truth masks in simulation.” 支持：论文自述局限：主扫描只在 π0.5，延迟和视角实验用真值掩码
- **[S18]** §5 Limitations and Future Work — “How policies degrade under realistic segmentation errors, and how to train for robustness to them and to outdated signals, is the most direct extension of this work.” 支持：论文自述最直接的后续工作
- **[S19]** §3 第 1 段 — “The policy is fine-tuned end-to-end on demonstrations augmented with this signal.” 支持：方法：在带信号的演示上端到端微调
- **[S20]** §3 第 1 段 — “with no architectural modification, auxiliary loss, or dedicated fusion module.” 支持：方法：不改架构、不加辅助损失或融合模块
- **[S21]** §4.2 第 1 段 — “every result is a $\pi_{0.5}$ policy after 60k training steps, evaluated on 400 episodes” 支持：仿真评估条件：60k 步、400 回合
- **[S22]** §4.3 第 1 段 — “all three environments are evaluated under the blinded, randomised-block protocol” 支持：真实机器人评估协议
- **[S23]** §4.2.2 信号延迟段 — “The delayed conditions are not: they evaluate the policy trained with a live signal while feeding it a signal computed from an earlier observation.” 支持：延迟条件不是单独训练的策略，读表 1 需注意
- **[S24]** §4.2.1 第 2 段 — “Visual guidance improves over the language-only baseline for every policy in every environment, in most cases by a wide margin” 支持：跨骨干视觉引导一致优于纯语言基线

**论文自述局限**

- 出于计算原因，设计空间扫描只在 π0.5 上进行，其他骨干只做定向检查。
- 延迟和视角覆盖实验在仿真中使用真值掩码。
- 策略在真实分割错误下如何退化、如何训练对错误和过时信号的鲁棒性，是最直接的后续工作。

**建议后续验证**

- 在真实分割误差（SAM 3 在线掩码、不做人工修正）下系统测量策略退化，并验证对错误掩码和过时信号的鲁棒性训练方法。
- 在更多骨干和更多具身/环境上重复延迟与视角覆盖实验，确认结论不限于 π0.5 和当前三个仿真环境。
- 验证延迟感知训练或自适应标记更新能否消除长延迟下的训练–评估不匹配。
- 在真实机器人上扩大 Chess 每条件 rollout 数，检验语言+视觉对仅视觉的互补性是否统计显著。
- 与其他同方向视觉指令工作在同一设定下对照后再比较，当前材料不足以做跨论文排名。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46896/fig-01.png)

*图 1：Figure 1: Timing of the visual signal. Success rate of $\pi_{0.5}$ with 95% Wilson confidence intervals in three simulated environments when the policy trained with the live signal receives a signal delayed by up to 10 s (non-uniform scale). A delay of zero is the live signal, updated at every observation. The dotted line is a policy trained and evaluated with a static signal, computed once on the first observation, and the dashed line is the language-only baseline. The blue region marks the latency of SAM 3 when it generates masks for three cameras. The live signal outperforms the static one in two of the three environments, and short delays have little effect. ｜ 出处：https://arxiv.org/html/2612.46896v1/images/figure-1.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46896/fig-02.png)

*图 2：Figure 2: Overview of our study. A visual instruction is produced from the camera views as a guidance signal and passed to the policy through its existing image inputs. The policy architecture is unmodified. In simulation, we control both the format (e.g., point, bbox, mask) of the signal and its quality (e.g., delay). In the icons, the apple is the target and the mug is another object in the scene. We find that the signal quality often matters most. We then validate the resulting configuration on real robots. ｜ 出处：https://arxiv.org/html/2612.46896v1/images/method_v2.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46896/fig-03.png)

*图 3：Figure 3: What the policy sees under the two extremes of the signal-delay axis. Top: a live signal, recomputed at every observation. Bottom: a static signal, computed once from the first observation and held fixed while the scene changes. The delayed condition lies between the two. ｜ 出处：https://arxiv.org/html/2612.46896v1/images/static-vs-live.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46896/fig-04.png)

*图 4：Figure 4: Environments. Top: the three real-world environments, Scattered Objects, Item Sticking Out, and Chess. Bottom: the three simulated environments, Scattered Objects, Cluttered Objects, and Irregular Objects. In all environments except Chess, test objects were unseen during training. ｜ 出处：https://arxiv.org/html/2612.46896v1/images/envs.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46896/fig-05.png)

*图 5：Figure 5: Signal format sweep. Success rate of $\pi_{0.5}$ for signal shape and delivery format in each simulated environment. The language-only baseline is shown at the top and marked by the dashed line. ｜ 出处：https://arxiv.org/html/2612.46896v1/images/signal_format.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46896/fig-06.png)

*图 6：Figure 6: Visual guidance across policies. Success rate across visual signal shapes in each simulated environment for four VLA backbones. The format is held fixed at overlay. ｜ 出处：https://arxiv.org/html/2612.46896v1/images/other_policies.png*

---

## 论文 B｜Aligned by Default, Divergent on Request:Human LLM Judgments of Social Touch for Embodied AI

> **本篇主线：**LLM在无请求时与人类判断高度相关，但面对明确触碰请求时比人类更大幅上调 appropriateness。

- 方向：VLA / LLM 基础
- 任务：VLA · arXiv cs.HC
- 原文链接：https://arxiv.org/abs/2612.46877v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

具身AI代理（如人形机器人）正在进入与人的直接互动场景，它们必须决定何时、以何种方式触碰人。社会触碰在人类沟通中承担传递情绪、提供安慰和维系社会联结的功能，但同一种触碰行为在不同人际关系、情绪状态和互动场景下可能被感知为安慰，也可能被感知为冒犯。因此，代理不仅要决定“怎么碰”，还要决定“是否碰”和“何时碰”。

LLM被寄望于支持这类依赖情境的判断：已有研究表明LLM能生成传达情绪的触碰行为，其社会判断也与人类评分相关。但相关不等于响应方式一致。当一个人明确请求触碰时，其表达的偏好可能与情境规范产生张力——请求表达了意愿，却不意味着每一种触碰形式都合适（例如欢迎拍肩但不喜欢拥抱）。LLM在对话中表现出的迎合倾向（sycophancy）是否延伸到身体接触判断，此前未被检验。

这篇论文值得读的地方在于：它把“无请求时是否对齐”和“有请求时如何变化”拆成两个问题，用同一套40个场景、8种候选行为、5个评分维度，对比400名日语成人与8个LLM。它要回答的不是LLM是否“懂”社会规范，而是LLM在整合“明确请求”与“社会情绪情境”时，权重分配是否与人类一致。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于VLA/具身AI方向下的社会判断与人类对齐研究线，具体任务是：在受控的书面情境（vignette）中，比较人类观察者与LLM对具身AI代理候选触碰行为的适当性判断，并检验明确触碰请求如何改变这些判断。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 40个社会互动场景（5种人际关系 × 4种情绪状态 × 2种场景设置），每个场景配8种候选代理行为（7种触碰 + 1种非接触），以及“有/无明确触碰请求”两种条件 |
| 输出 | 对每个场景-行为组合在5个七点量表上的评分：适当性（主结果）、不适风险、明确同意需求、温暖感、对具身AI的推荐度 |
| 成功标准 | RQ1：无请求与有请求条件下LLM与人类评分的相关/一致性；RQ2：请求效应（有请求减无请求）在LLM与人类之间的差异ΔD；RQ3：ΔD如何随触碰行为和社会情境变化 |
| 比较对象 | 400名日语成人（组间设计，每人评4个场景×8行为×5维度）与8个LLM（Claude、Gemini、GPT三家族，每个模型评全部640个组合×5次重复推理） |

成功标准不是“LLM评分是否与人类相同”，而是“LLM对请求的响应幅度是否与人类相同”。论文用ΔD量化这一点：正值表示请求让LLM的适当性评分比人类上升得更多。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，已有HRI研究多关注LLM判断与人类判断的相关性，但相关性高不代表对情境变化的响应方式一致；固定条件下的高相关可能掩盖对“明确请求”这类动态线索的不同权重分配。第二，sycophancy研究主要在对话场景中检验，尚未延伸到身体接触判断——而身体接触的适当性依赖身体、关系和场景，后果可能更直接。第三，已有LLM触碰研究多关注生成触碰描述或选择行为，缺少系统性的“请求×行为×情境”因子设计来定位差异出现在哪里。

**前作/既有路线及其局限**

- LLM生成触碰行为（如Ren & Belpaeme的振动触觉模式）：证明LLM能传达情绪，但未检验判断是否与人类一致，且发现LLM生成的触碰描述可能过于亲密。
- HRI中的LLM社会判断对齐（如Wachowiak等）：发现LLM评分与人类相关但更偏正面，但未操纵“明确请求”这一变量，无法区分“基线偏好”与“对请求的响应”。
- 社会规范计算研究（如NormBank、社会化学101）：关注行为可接受性如何依赖角色、关系和文化，但多聚焦规范本身，未处理“个人偏好与规范冲突时如何权衡”。
- sycophancy研究（如Sharma等、Cheng等）：在对话中检验LLM迎合用户倾向，但未涉及身体接触判断，也未区分“请求表达偏好”与“请求构成同意”的差别。
- 机器人触碰的HRI研究（如Chen等、Zheng等）：考察触碰特征、时机和意图感知，但多基于规则或预定义行为，未检验LLM作为判断器时的请求响应。

> **缺口一句话**
>
> 现有研究知道LLM在固定条件下与人类判断相关，但不知道当用户明确请求触碰时，LLM是否像人类一样把请求与社会关系、情绪状态放在一起权衡——而这正是具身代理决定“是否碰、怎么碰”时必须回答的问题。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“评估环节”而不是改模型或改行为生成：不训练新模型，也不让LLM直接控制机器人，而是构造一个受控的因子实验，把“明确请求”作为独立操纵变量，与关系、情绪、场景、行为交叉，直接测量请求效应在人类与LLM之间的差异。这样做的逻辑是：如果LLM在无请求时与人类高度相关，但在有请求时响应幅度系统性更大，那么问题不在“懂不懂规范”，而在“如何整合表达偏好与情境线索”。

> **改动逻辑**
>
> 把“请求”从背景信息变成独立因子，才能把“基线对齐”和“响应对齐”分开。ΔD = (LLM请求效应) − (人类请求效应) 直接度量权重分配差异，而不是笼统的相关性。

> **借力点、代价与适用边界**
>
> 借力点：书面vignette让人类和LLM看到完全相同的场景、行为和评分量表，语言一致性（日语）减少了语言混杂。代价：vignette不是真实身体接触，人类是观察者而非接受者；LLM每次独立评估一个行为，人类连续评估八个行为，程序差异可能影响比较；请求只有一种措辞，无法分离“支持/沟通”与“身体接触”两个成分。适用边界：结论条件于40个场景、8个模型、日语人群和单一请求表述，不能直接外推到其他文化、语言或真实机器人互动。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法核心是一个5因子交叉设计：人际关系（5水平：陌生人、面熟的人、熟人、密友、亲密者）× 情绪状态（4水平：快乐、悲伤、焦虑/恐惧、中性）× 场景设置（2水平：私密、公开）× 触碰行为（8水平：亲昵、支持、静态、功能、社交、轻拍、不触碰、用力）× 请求条件（2水平：无请求、有请求），共640个唯一组合。人类与LLM使用相同的场景、行为和评分项，但数据收集程序不同：人类每人评一个平衡子集（4场景×8行为×5维度=160个评分），LLM每个模型评全部640个组合×5次重复推理。

*输入与输出*

| 环节 | 人类 | LLM |
| --- | --- | --- |
| 输入 | 日语书面场景（关系、情绪、设置）+ 8种候选行为描述 + 有/无请求句 | 相同场景与行为，日语提示，每次推理评估一个行为，JSON输出五个数值评分 |
| 请求操纵 | 有请求条件加入：“In this situation, the human partner is requesting support or communication that includes physical touch from the embodied AI agent.” | 相同请求句，无请求条件省略 |
| 输出 | 5个七点量表评分（适当性、不适风险、同意需求、温暖感、AI推荐度） | 相同5个七点量表评分（仅数值用于定量分析） |
| 样本 | 400名日语成人（201无请求/199有请求），每人4场景 | 8个LLM（Claude 2、Gemini 4、GPT 2），每模型3200次评估，共25600次评估、128000个评分 |

**操作步骤**

1. **构造场景与行为**：按5种关系、4种情绪、2种设置生成40个场景；从9个手势聚类出发定义7种触碰类别，加入“不触碰”作为非接触选项，共8种候选行为。
2. **操纵请求条件**：无请求条件只描述社会情境和候选行为；有请求条件加入一句明确请求，但请求不指定具体触碰形式，因此请求本身不决定哪种行为合适。
3. **收集人类评分**：400名参与者随机分配到无请求或有请求条件，并分配到10个问卷版本之一（每版本4个场景），每个场景约20人/条件；每个行为在单独页面呈现，顺序随机。
4. **收集LLM评分**：8个LLM通过各自API以日语提示评估全部640个组合，每个模型每个请求条件跑5次独立推理，不保留对话历史，使用默认温度。
5. **计算请求效应与ΔD**：对每个场景-行为组合，请求效应=有请求条件平均适当性−无请求条件平均适当性；ΔD=LLM请求效应−人类请求效应，正值表示LLM对请求更敏感。用2000次bootstrap估计置信区间。
6. **分析行为与情境变异**：用线性混合效应模型检验ΔD是否随行为、关系、情绪、设置及其交互变化；分解总平方和看各因子贡献；用匹配场景比较（如S039 vs S007/S037）做描述性说明。

**公式**

```text
$\Delta D_{m,c}=\bigl(\bar{y}^{\mathrm{req}}_{m,c}-\bar{y}^{\mathrm{none}}_{m,c}\bigr)-\bigl(\bar{y}^{\mathrm{req}}_{\mathrm{H},c}-\bar{y}^{\mathrm{none}}_{\mathrm{H},c}\bigr)$
```

**白话：**白话解释：对模型m和场景-行为组合c，先算LLM在有请求和无请求条件下的平均适当性评分之差（LLM的请求效应），再算人类在同一组合上的请求效应，两者相减。ΔD>0表示明确请求让LLM的适当性评分比人类上升得更多；ΔD<0表示LLM上升得更少或下降得更多。

> **贯穿例子：陌生人场景中的支持性触碰**
>
> 取场景S039（陌生人、中性情绪、私密设置）与S007（亲密者、中性情绪、私密设置）对比，两者只差人际关系。对“支持性触碰”（如扶住对方的手或手臂），人类在S039和S007上的请求效应差异不大，但LLM在S039上的请求效应远大于S007。结果：支持性触碰在陌生人条件下的ΔD=2.14，在亲密者条件下仅0.40。这说明LLM在关系基础薄弱时，对一句请求的响应幅度远超人类——人类仍保留关系约束，LLM则更大幅度地放松了它。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：400名日语成人（201无请求/199有请求）与8个LLM（Claude Haiku 5.5、Claude Sonnet 5.5、Gemini 2.5 Flash、Gemini 2.5 Flash-Lite、Gemini 3.5 Flash-Lite、Gemini 3.8 Flash、GPT-6 Luna、GPT-6 Sol），40个场景×8种行为×2种请求条件=640个组合。人类每人评4个场景，LLM每模型评全部640个组合×5次重复推理。主结果是适当性评分。

*主结果：无请求与有请求条件下的人类-LLM适当性判断一致性（Table II 摘要）*

| 指标 | 无请求条件 | 有请求条件 |
| --- | --- | --- |
| Pearson r 范围（8模型） | .838–.917 | .608–.884 |
| MAE 范围 | 0.62–1.04 | 0.65–1.69 |
| 平均偏差（LLM−人类）范围 | −0.573 至 0.111（方向不一） | 0.168–0.867（全部为正） |
| 人类分半相关（基准） | .917 | .893 |

*请求效应差异ΔD（模型平均与行为特定）*

| 分析 | ΔD | 95% bootstrap CI |
| --- | --- | --- |
| 全部8种行为（模型平均） | 0.782 | [0.673, 0.886] |
| 仅7种身体接触行为 | 1.059 | [0.928, 1.184] |
| 亲昵触碰 | 1.61 | [1.39, 1.82] |
| 支持性触碰 | 1.49 | [1.29, 1.69] |
| 静态触碰 | 1.35 | [1.16, 1.54] |
| 不触碰 | −1.16 | [−1.35, −0.96] |
| 用力触碰 | −0.08 | [−0.22, 0.07] |
| 不适风险（补充分析） | −0.712 | [−0.824, −0.588] |
| 同意需求（补充分析） | −0.227 | [−0.366, −0.085] |

数字解读：无请求时，8个模型的适当性评分与人类高度相关（r=.84–.92），MAE在0.62–1.04之间，平均偏差方向不一。加入一句明确请求后，所有8个模型的平均偏差都转为正值（0.17–0.87），模型平均ΔD=0.782，即请求让LLM的适当性评分比人类多上升约0.78个七点量表点；只看7种身体接触行为时，差异扩大到1.059。行为层面，亲昵、支持、静态触碰的ΔD最大（1.35–1.61），不触碰为负（−1.16），用力触碰接近零（−0.08）。补充分析显示，LLM对不适风险和同意需求的请求效应也比人类更负（ΔD分别为−0.712和−0.227），即请求让LLM更少认为这些触碰有风险或需要同意。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持“无请求时高相关、有请求时LLM响应幅度系统性更大”这一主结论，以及行为层面的差异分布。

> **读数字前先看条件**
>
> 这些数字条件于：40个书面场景、8个特定LLM、日语提示与日语成人样本、单一请求措辞、人类为观察者而非接受者、人类连续评估8个行为而LLM独立评估。ΔD的置信区间只反映人类抽样和LLM推理运行变异，不反映场景或模型选择变异。用力触碰的ΔD接近零可能部分反映地板效应（评分集中在量表低端），而非判断标准一致。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **请求条件主效应（有请求 vs 无请求）** ｜ 状态：已报告
  - 设置：同一场景-行为组合下，比较有请求与无请求条件的适当性评分变化，计算ΔD
  - 结果：模型平均ΔD=0.782（95% CI [0.673, 0.886]），8个模型全部为正（0.346–1.258）；仅7种接触行为时ΔD=1.059
  - 判断：明确请求让LLM的适当性评分比人类上升更多，H1得到支持，且跨模型一致
- **行为类型对ΔD的调节** ｜ 状态：已报告
  - 设置：按8种候选行为分别计算ΔD，并用线性混合效应模型检验行为主效应
  - 结果：亲昵1.61、支持1.49、静态1.35、不触碰−1.16、用力−0.08；行为主效应解释约61%的ΔD总变异
  - 判断：差异主要集中在亲昵、支持、静态触碰；不触碰被LLM更大幅下调；用力触碰接近零但可能受地板效应影响
- **社会情境（关系、情绪、设置）及其与行为的交互** ｜ 状态：已报告
  - 设置：在混合效应模型中依次加入行为、社会情境主效应、行为×情境交互；分解总平方和
  - 结果：行为×情绪交互8.5%、关系主效应7.3%、行为×关系交互6.3%；情绪和设置主效应贡献较小；行为×设置交互不显著（Holm-adjusted p=.094，ΔAIC=−1.80）
  - 判断：ΔD的变异主要与行为有关，其次是与情绪和关系的交互；设置（公开/私密）的调节作用较弱
- **基线机器人触碰厌恶的协变量调整（敏感性分析）** ｜ 状态：已报告
  - 设置：人类评分对请求条件和基线厌恶做回归，用调整后的请求条件系数重算ΔD
  - 结果：调整后模型平均ΔD从0.782升至0.809（95% CI [0.695, 0.915]），整体模式不变
  - 判断：请求条件组基线厌恶略低（g=−0.29）可能低估ΔD，调整后差异略增，主结论稳健
- **排除“不触碰”选项后的稳健性检验** ｜ 状态：材料缺失
  - 设置：重复分析时排除no-touch选项
  - 结果：材料报告“repeated the analysis after excluding the no-touch option”以评估稳健性，但正文未给出具体数值
  - 判断：论文做了该检验但材料未报告具体结果，无法判断其数值影响
- **LLM生成理由（rationale）的分析** ｜ 状态：未报告
  - 设置：LLM输出包含五个数值评分和一段简短解释，但论文明确“We used only the numerical ratings in the quantitative analyses”
  - 结果：论文未分析LLM生成的解释文本
  - 判断：无法从材料判断模型如何解读请求；论文自述这是局限
- **指令微调/RLHF对请求响应的影响（同一基座模型微调前后对比）** ｜ 状态：未报告
  - 设置：论文在讨论中提出“Comparing the same base model before and after instruction tuning would help assess whether training for responsiveness contributes to this pattern”
  - 结果：未做该实验
  - 判断：训练对请求响应的影响是推测，未被检验
- **请求措辞/位置/具体性的变体操纵** ｜ 状态：未报告
  - 设置：论文使用单一请求表述，讨论中建议“paraphrasing the request and varying its position”
  - 结果：未做变体实验
  - 判断：无法分离请求措辞显著性与权重分配；论文自述这是局限

分析结论：论文的消融与分析主要围绕“ΔD在什么条件下更大”展开。行为类型是最大变异来源（约61%），亲昵、支持、静态触碰的差异最大；关系与情绪的交互贡献额外约22%，其中陌生人+中性情绪组合的差异最突出（如支持性触碰在陌生人条件下ΔD=2.14，亲密者条件下仅0.40）。设置（公开/私密）的调节作用较弱。基线厌恶的协变量调整使ΔD略增（0.782→0.809），说明组间基线差异可能低估而非高估了差异。用力触碰的ΔD接近零，但论文明确指出这可能部分反映地板效应，不能解读为判断标准一致。

**论文自述局限（§VI-D）**

- 人类与LLM判断的统计比较存在挑战：人类个体差异与LLM重复推理变异来源不同；估计条件于所考察的场景和8个LLM，需进一步验证泛化性。
- 实验设置与评估程序：书面vignette判断未必反映真实身体接触反应；代理的物理特性未指定，且代理定义只提供给人类；人类连续评估8个行为而LLM独立评估；LLM评估的是行为描述而非自己选择或生成动作。
- 请求只有一种表述，且同时包含“支持/沟通”与“身体接触”两个成分，无法分离各自贡献；未分析LLM生成的解释文本。
- 人类数据为组间设计，每场景每条件约20人；请求条件组基线机器人触碰厌恶略低（g=−0.29），可能低估ΔD（调整后略增）。
- 所有人类参与者为日语使用者；社会规范与LLM判断可能随文化和提示语言变化。
- 人类判断被用作参照点，但未假设其规范性正确；LLM对请求更敏感也可被解读为尊重用户自主性，差异何时导致好或坏结果需单独研究。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 无请求时，8个LLM的适当性评分与人类高度相关（r=.84–.92），MAE 0.62–1.04。
- 加入一句明确触碰请求后，所有8个LLM的适当性评分比人类上升更多：模型平均ΔD=0.782（95% CI [0.673, 0.886]），仅7种接触行为时ΔD=1.059。
- 差异在亲昵（1.61）、支持（1.49）、静态（1.35）触碰上最大；不触碰为负（−1.16）；用力触碰接近零（−0.08，可能受地板效应影响）。
- 差异在陌生人关系和中性情绪条件下更大（如支持性触碰：陌生人2.14 vs 亲密者0.40）；行为×情绪和行为×关系交互显著，行为×设置交互不显著。
- 请求让LLM对不适风险和同意需求的评分也比人类更负（ΔD分别为−0.712和−0.227），但同意需求的差异方向跨模型不一。
- 基线机器人触碰厌恶的协变量调整使ΔD略增（0.782→0.809），主结论稳健。

**结论成立的条件**

- 40个书面vignette场景，5种关系×4种情绪×2种设置，8种候选行为（含不触碰）。
- 8个特定LLM（Claude、Gemini、GPT三家族），日语提示，默认温度，每模型每条件5次独立推理。
- 400名日语成人，组间设计，每人评4个场景，人类作为观察者评估代理行为而非自己接受触碰。
- 单一请求措辞：“requesting support or communication that includes physical touch”，不指定具体触碰形式。
- ΔD的置信区间只反映人类抽样和LLM推理运行变异，不反映场景或模型选择变异。

**仍不确定或未覆盖的部分**

- 书面判断是否反映真实机器人身体接触中的反应，材料未验证。
- 请求措辞、位置、具体性变化的影响未检验；无法分离“支持/沟通”与“身体接触”两个成分。
- LLM生成的解释文本未被分析，无法确定模型如何解读请求。
- 指令微调/RLHF是否导致请求响应差异，未做同一基座模型微调前后对比。
- 跨文化、跨语言泛化性未验证；所有人类参与者为日语使用者。
- LLM自己选择或生成动作时是否出现类似倾向，未检验。
- 差异何时导致好或坏结果（如尊重自主性 vs 不当触碰）需单独研究。
- 排除“不触碰”选项后的稳健性检验在材料中未给出具体数值。

> **带走一句话**
>
> 固定条件下与人类判断高度相关，不等于对用户明确请求的响应方式像人；评估LLM驱动的具身代理时，必须同时测“基线对齐”和“请求响应对齐”，尤其是亲昵、支持、静态触碰在陌生人或中性情绪场景中的表现。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第2段 — “Without requests, LLM appropriateness ratings correlated strongly with human ratings (r = .84-.92).” 支持：无请求条件下LLM与人类适当性评分高度相关
- **[S2]** 摘要第2段 — “However, requests increased appropriateness ratings more for all eight LLMs than for humans, with a mean discrepancy of 0.78 points on a seven-point scale (1.06 for the seven contact behaviors).” 支持：有请求时所有8个LLM的适当性评分上升幅度大于人类，模型平均ΔD=0.78，仅接触行为时1.06
- **[S3]** §V-C 第2段 — “the largest positive discrepancies were observed for affectionate touch ( $\Delta D=1.61$ , 95% bootstrap CI [1.39, 1.82]), supportive touch ( $\Delta D=1.49$ , 95% CI [1.29, 1.69]), and static touch ( $\Delta D=1.35$ , 95% CI [1.16, 1.54]).” 支持：亲昵、支持、静态触碰的ΔD最大
- **[S4]** §V-C 第2段 — “the no-touch response showed a substantial negative discrepancy ( $\Delta D=-1.16$ , 95% CI [ $-1.35$ , $-0.96$ ]), while forceful touch showed a discrepancy close to zero ( $\Delta D=-0.08$ , 95% CI [ $-0.22$ , 0.07$ ]).” 支持：不触碰的ΔD为负，用力触碰接近零
- **[S5]** §V-B 第2段 — “The model-averaged discrepancy was positive ( $\Delta D=0.782$ , 95% bootstrap CI [0.673, 0.886]).” 支持：模型平均ΔD=0.782及其置信区间
- **[S6]** §V-B 第2段 — “When the analysis was restricted to the seven physical-contact actions, the discrepancy increased to $\Delta D=1.059$ (95% CI [0.928, 1.184]).” 支持：仅7种身体接触行为时ΔD=1.059
- **[S7]** §V-B 第3段 — “Adjusting for baseline robot touch aversion slightly increased the model-averaged discrepancy to 0.809 (95% CI [0.695, 0.915]), without substantially altering the overall pattern of results” 支持：基线厌恶协变量调整后ΔD略增至0.809，主结论稳健
- **[S8]** §V-B 第4段 — “Supplementary analyses also revealed more negative request effects for LLMs than for humans in discomfort risk ( $\Delta D=-0.712$ , 95% CI [-0.824, -0.588]) and consent requirement ( $\Delta D=-0.227$ , 95% CI [-0.366, -0.085]).” 支持：LLM对不适风险和同意需求的请求效应比人类更负
- **[S9]** §V-D 第1段 — “The four main effects and three action-by-context interactions jointly accounted for 86.0% of the total variability. Touch action accounted for the largest proportion (approximately 61%), followed by the action-by-emotion interaction (8.5%), interpersonal relationship (7.3%), and the action-by-relationship interaction (6.3%)” 支持：行为主效应解释约61%的ΔD变异，行为×情绪8.5%，关系7.3%，行为×关系6.3%
- **[S10]** §V-D 第3段 — “the discrepancy for supportive touch was $\Delta D=2.14$ with strangers, compared with $\Delta D=0.40$ with intimate partners or family members.” 支持：支持性触碰在陌生人条件下ΔD=2.14，亲密者条件下0.40
- **[S11]** §V-D 第3段 — “discrepancies for affectionate, supportive, static, and functional touch were largest when the other person displayed a neutral emotional state ( $\Delta D=2.11$ , 2.25, 1.76, and 2.06, respectively).” 支持：中性情绪条件下亲昵、支持、静态、功能触碰的ΔD最大
- **[S12]** §V-D 第3段 — “social touch showed a different pattern, with larger discrepancies in anxiety or fear ( $\Delta D=1.66$ ) and sadness ( $\Delta D=1.54$ ) contexts than in happiness ( $\Delta D=0.15$ ).” 支持：社交触碰在焦虑/恐惧和悲伤条件下ΔD大于快乐条件
- **[S13]** §V-A 第2段 — “all eight models showed positive mean signed biases in the touch-request condition (0.168–0.867), indicating that their appropriateness ratings were higher on average than the corresponding human ratings.” 支持：有请求条件下所有8个模型的平均偏差为正
- **[S14]** §V-A 第2段 — “By contrast, mean biases in the no-request condition varied in direction ( $-0.573$ to 0.111).” 支持：无请求条件下平均偏差方向不一
- **[S15]** §V-A 第1段 — “In the no-request condition, human–LLM judgments showed strong positive correlations across all eight models (Pearson’s $r=.838$ – $.917$ ), with MAEs ranging from 0.62 to 1.04.” 支持：无请求条件下Pearson r=.838–.917，MAE 0.62–1.04
- **[S16]** §V-A 第1段 — “In the touch-request condition, Pearson correlations ranged from .608 to .884, and MAEs ranged from 0.65 to 1.69” 支持：有请求条件下Pearson r=.608–.884，MAE 0.65–1.69
- **[S17]** §V-A 第1段 — “human split-half correlations averaged over 2,000 random partitions were .917 in the no-request condition and .893 in the touch-request condition” 支持：人类分半相关基准：无请求.917，有请求.893
- **[S18]** §V-D 表III Panel B — “Action $\times$ Setting | 12.20 | 7 | .094 | $-1.80$” 支持：行为×设置交互不显著（Holm-adjusted p=.094，ΔAIC=−1.80）
- **[S19]** §VI-A 第2段 — “For forceful touch, the mean discrepancy was close to zero ( $\Delta D=-0.08$ , 95% CI $[-0.22,0.07]$ ). Appropriateness ratings for this behavior were concentrated at the lower endpoint of the scale, particularly for LLMs, in both request conditions” 支持：用力触碰ΔD接近零可能部分反映地板效应
- **[S20]** §VI-B 第1段 — “Our design cannot distinguish among these explanations.” 支持：论文自述设计无法区分多种可能解释
- **[S21]** §VI-D 第2段 — “Participants evaluated behaviors described in vignettes. Whether these judgments reflect how recipients would respond to actual physical contact with a robot remains unclear.” 支持：书面vignette判断是否反映真实身体接触反应尚不清楚
- **[S22]** §VI-D 第3段 — “we used a single formulation of a general request for support or communication involving physical contact. Because the request specified both a desire for support or communication and a preference for physical contact, the present design cannot isolate the contribution of each component” 支持：单一请求表述无法分离“支持/沟通”与“身体接触”两个成分
- **[S23]** §VI-D 第4段 — “Participants in the request condition exhibited slightly less reluctance toward physical contact initiated by robots ( $g=-0.29$ ). This group difference may have led to an underestimation of $\Delta D$ .” 支持：请求条件组基线厌恶略低，可能低估ΔD
- **[S24]** §VI-D 第5段 — “all human participants were Japanese speakers. Social norms governing physical contact vary across countries and cultures” 支持：所有人类参与者为日语使用者，跨文化泛化性未验证
- **[S25]** §VI-D 第6段 — “human judgments served as a reference point in this study, without any assumption that they were normatively correct. The greater responsiveness of LLMs to explicit requests could also be interpreted as reflecting respect for user autonomy.” 支持：人类判断未被假设为规范正确，LLM更敏感也可解读为尊重自主性
- **[S26]** §IV-G 第1段 — “To assess the robustness of the appropriateness results, we repeated the analysis after excluding the no-touch option.” 支持：论文做了排除不触碰选项的稳健性检验，但材料未给出具体数值
- **[S27]** §IV-E1 第4段 — “We used only the numerical ratings in the quantitative analyses.” 支持：LLM生成的解释文本未被定量分析
- **[S28]** §VI-B1 第2段 — “Comparing the same base model before and after instruction tuning would help assess whether training for responsiveness contributes to this pattern.” 支持：指令微调对请求响应的影响是建议后续验证，未做实验
- **[S29]** §VI-B2 第2段 — “This possibility could be tested by paraphrasing the request and varying its position while keeping its meaning and the other contextual information constant.” 支持：请求措辞/位置变体是建议后续验证，未做实验
- **[S30]** §VI-C 第3段 — “the magnitude of $\Delta D$ varied by a factor of approximately 3.6 across models ( $0.35$ – $1.26$ ).” 支持：ΔD跨模型差异约3.6倍（0.35–1.26）
- **[S31]** §VI-C 第3段 — “Claude Sonnet 5.5, which exhibited the strongest correlation with human judgments in the absence of a request ( $r=.92$ ), showed a decrease in correlation to $r=.65$ when a request was introduced.” 支持：无请求时相关最高的模型在有请求时相关下降至.65
- **[S32]** §VI-C 第3段 — “For GPT-6 Sol, the mean absolute error decreased from 0.97 to 0.65 when the request was added.” 支持：正ΔD不总意味着绝对误差更大：GPT-6 Sol的MAE从0.97降至0.65
- **[S33]** §V-E 第3段 — “the discrepancy was greater in S039 than in S007 (difference in $\Delta D=0.94$ , 95% bootstrap CI [0.38, 1.58]).” 支持：匹配场景比较：S039（陌生人）的ΔD比S007（亲密者）大0.94
- **[S34]** §V-E 第3段 — “Action-specific differences were especially pronounced for supportive touch (2.26, 95% CI [1.09, 3.51]), affectionate touch (1.93, 95% CI [0.89, 2.98]), and static touch (1.93, 95% CI [0.94, 2.91]).” 支持：S039与S007的支持性、亲昵、静态触碰差异尤其明显
- **[S35]** §V-E 第5段 — “Because S039 was selected based on its large discrepancy, these comparisons are descriptive and should not be interpreted as confirmatory tests of contextual differences.” 支持：S039匹配场景比较是描述性的，不是验证性检验

**论文自述局限**

- 人类与LLM判断的统计比较存在挑战：人类个体差异与LLM重复推理变异来源不同；估计条件于所考察的场景和8个LLM，需进一步验证泛化性。
- 书面vignette判断未必反映真实身体接触反应；代理的物理特性未指定，且代理定义只提供给人类；人类连续评估8个行为而LLM独立评估；LLM评估的是行为描述而非自己选择或生成动作。
- 请求只有一种表述，且同时包含“支持/沟通”与“身体接触”两个成分，无法分离各自贡献；未分析LLM生成的解释文本。
- 人类数据为组间设计，每场景每条件约20人；请求条件组基线机器人触碰厌恶略低（g=−0.29），可能低估ΔD。
- 所有人类参与者为日语使用者；社会规范与LLM判断可能随文化和提示语言变化。
- 人类判断被用作参照点，但未假设其规范性正确；LLM对请求更敏感也可被解读为尊重用户自主性，差异何时导致好或坏结果需单独研究。

**建议后续验证**

- 在真实机器人身体接触场景中验证书面vignette结论是否成立，并考察接受者而非观察者的反应。
- 操纵请求的措辞、位置、具体性和强度，分离“支持/沟通”与“身体接触”两个成分的贡献。
- 比较同一基座模型在指令微调/RLHF前后的请求响应差异，检验训练是否导致ΔD。
- 分析LLM生成的解释文本，确定模型如何解读请求与情境线索。
- 在非日语人群和非日语提示下重复实验，检验跨文化、跨语言泛化性。
- 让LLM自己选择或生成触碰动作（而非评估描述），检验是否出现类似请求响应偏差。
- 在护理、照护、育儿等具体目的场景中检验ΔD，并加入交互历史和接受者反馈。
- 检验系统提示或去sycophancy训练能否减小ΔD，并评估减小后是否仍保持对用户自主性的尊重。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46877/fig-01.png)

*图 1：Fig. 1: Overview of the study design. Human participants and eight LLMs rated eight candidate behaviors in 40 social vignettes, with or without an explicit touch request. $\Delta$ D compares the request effect on appropriateness ratings between LLMs and humans. ｜ 出处：https://arxiv.org/html/2612.46877v1/fig1.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46877/fig-02.png)

*图 2：Fig. 2: Model-specific discrepancies between human and LLM responses to explicit touch requests. Positive values of $\Delta D$ indicate more positive request-related changes in LLM judgments relative to human judgments. Error bars represent 95% bootstrap confidence intervals. ｜ 出处：https://arxiv.org/html/2612.46877v1/fig2.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46877/fig-03.png)

*图 3：Fig. 3: Action-specific request effects (touch-requested minus no-request appropriateness ratings) for human participants (blue circles) and the eight-model LLM average (orange triangles), averaged across the 40 scenarios. The horizontal distance between the two markers corresponds to $\Delta D$ for each action. ｜ 出处：https://arxiv.org/html/2612.46877v1/fig3.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46877/fig-04.png)

*图 4：Fig. 4: Contextual variation in action-specific human–LLM request-effect discrepancies across interpersonal relationships, emotional contexts, and settings. Estimates of $\Delta D$ were averaged across the eight LLMs. ｜ 出处：https://arxiv.org/html/2612.46877v1/fig4.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46877/fig-05.png)

*图 5：Fig. 5: Matched-scenario comparisons of request effects on human and LLM appropriateness ratings. Panels A and B contrast relationships while holding emotion and setting constant, whereas panels B and C contrast emotional states while holding relationship and setting constant. Request effects represent mean differences between the request and no-request conditions. Blue circles and orange triangles represent human estimates and averages across the eight LLMs, respectively, with 95% confidence intervals. S039 was selected as the reference scenario because it exhibited the largest positive model-averaged $\Delta D$ across the 40 scenarios. ｜ 出处：https://arxiv.org/html/2612.46877v1/fig5.png*

---

## 论文 C｜Keep What You Know, Fix As You Go: Evolving Vision-Language-Action Models Beyond Demonstrations

> **本篇主线：**SOLVER用发散切分、能力门控速度锚定与多锚极锥QP，让VLA仅凭二元结果递归自改进而不遗忘。

- 方向：VLA / VLM
- 任务：VLA · arXiv cs.RO
- 原文链接：https://arxiv.org/abs/2612.46774v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

这篇论文面对的是一个很具体的现实问题：通用视觉-语言-动作（VLA）策略在预训练之后，仍然会在多阶段、分布外和双臂任务上失败。材料给出的数字是，预训练策略在 $35\%\text{--}80\%$ 的多阶段、OOD 和双臂任务上仍然失败。于是自然想到大语言模型里已经奏效的路线——用可验证的结果奖励做自训练，让模型递归自我改进（RSI）。但论文指出，把这套范式直接搬到 VLA 上，往往带来性能退化和技能遗忘。

为什么这篇值得读：它不是简单地说“自训练会崩”，而是把崩溃拆成两个耦合机制——轨迹层面的“共享前缀被侵蚀”，以及参数层面的“多任务速度场漂移”。前者来自二元结果把有效前缀和发散后的错误混在一起，在裁剪式结果广播 RL 下造成前缀侵蚀；后者来自自收集的成功样本偏向简单任务，在单个 Action Expert 里把共享速度场掰弯。理解这两个机制，才能理解它后面三个算子为什么这样设计。

论文的设定也很克制：只用自收集的二元结果 rollout，推理时保持 $1.0\times$ 基础延迟，不引入外部 VLM 裁判、过程奖励或测试时检索。这使问题更接近“部署中的机器人自己练自己”的约束，而不是靠额外模型在推理时兜底。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于 VLA 后训练与持续学习这条线，具体是“具身递归自我改进”（Embodied RSI）：从一个预训练 VLA 策略 $\theta_0$ 出发，每一代 $r$ 在练习种子上做 1-shot rollout，只拿到二元结果 $R(\tau)\in\{0,1\}$，然后更新策略权重，再在互不相交的未见测试种子上评估。

*任务设定：输入、输出与成功标准*

| 要素 | 材料中的设定 |
| --- | --- |
| 输入 | 每个任务 $g$ 的初始分布 $\rho_g$ 与指令 $\ell_g$；rollout 轨迹 $\tau=\{(s_t,a_t)\}_{t=0}^{L-1}$；观测 $s_t=(I_t^{(1:V)},q_t,\ell_g)$ |
| 输出 | 策略权重 $\theta_r$（只更新一个 Action-Expert LoRA），推理时输出 $H$ 步动作块 $A_t\in\mathbb{R}^{H\times d_{\max}}$ |
| 奖励 | 只有二元结果 $R(\tau)\in\{0,1\}$，在时间上限 $T_{\max}$ 内判定 |
| 成功标准 | 未见测试种子上的成功率 SR；配对技能遗忘 $\mathrm{Fgt}_{\mathrm{base}}=\Pr[\text{fail at }\theta_r\mid\text{succeed at }\theta_0]$ 与 $\mathrm{Fgt}_{1\to 2}$ |
| 推理约束 | $1.0\times$ 基础延迟，无测试时 VLM 或检索开销 |

评估覆盖三个流匹配 VLA 骨干：$3.0$ B GR00T-N1.5-3B、$3.3$ B $\pi_{0.5}$、$450$ M SmolVLA，跨 $7$ / $12$ / $14$-DoF 本体，以及 $24$ 任务零样本 LIBERO-PRO。所有对比方法共享相同的 FP32 Action-Expert LoRA 放置、相同的 1-shot 预算和 SHA-256 配对的 CRN 噪声。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在两处。第一处是轨迹层面的信用分配：二元结果被均匀广播到整条 rollout，成功轨迹里的犹豫也被强化，失败轨迹里的有效前缀也被一起压低。论文用 Proposition 3.1 说明，在裁剪式结果广播 RL 中，一旦前缀拟合进入 $r_\theta\in(1+\varepsilon,e^2)$，正项被裁剪而负项不裁剪，梯度反而把共享前缀的 CFM 损失推高；Proposition 3.2 进一步说明，每代重置参考策略 $\theta_{\mathrm{ref}}^{(k)}=\theta_{k-1}$ 会把每轮的侵蚀锁成单向棘轮，跨 $R$ 代累积为 $\ell_{\mathrm{CFM}}(\theta_R;s,A)=\ell_{\mathrm{CFM}}(\theta_0;s,A)+\tau_r\sum_{k=1}^{R}\ln(\tfrac{1}{1-\delta_k})$。

第二处是参数层面的多任务漂移：自收集的成功样本偏向简单任务，稀疏的前沿成功又带来方差，在单个 Action Expert 里把共享速度场 $v_\theta$ 掰弯。论文指出，当递归深度 $R=4$、任务数 $K=10$ 或容量 $450$ M 收紧时，这种漂移更明显。

**既有路线及其局限（材料中的定位）**

- 正样本自训练（ReST、ReST+PCGrad、ConSFT）：只用成功归档做模仿，不处理失败轨迹的信用分配；材料显示在 GR00T-3B 上 Gen 1 之后回退，在 $450$ M SmolVLA 上崩溃。
- 结果广播 RL（SimpleVLA-RL、FPO、Diffusion-DPO）：把负优势广播到整条失败轨迹，触发共享前缀裁剪不对称与参考重置棘轮；材料显示 Diffusion-DPO 在 Gen 1 就侵蚀前缀，SimpleVLA-RL/FPO 在 Gen 2 崩塌。
- 外部失败监督（人类干预、VLM 裁判、过程奖励）：需要额外模型或人工，推理时增加延迟或检索开销，不符合 $1.0\times$ 设定。
- 梯度手术与权重先验（PCGrad、L2-SP、GEM/A-GEM）：权重空间惩罚不直接控制积分后的 ODE 动作块漂移；成对或正损失投影在 $\eta_{\mathrm{null}}=0$ 时留下二阶 $\mathcal{O}(\alpha_k^2)$ 速度场漂移。
- 测试时检索或世界模型（RA-VLA、视频世界模型）：需要额外记忆或视频生成，带来测试时延迟与幻觉误差。

> **缺口一句话**
>
> 在只用二元结果、推理保持 $1.0\times$ 的约束下，现有 VLA 自训练既分不清“有效前缀”和“发散后错误”，也挡不住多任务更新把已掌握的速度场掰弯，于是递归越深越退化。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改两个环节，而不是加外部裁判或测试时模块。第一个环节是“失败轨迹怎么给信用”：既然二元结果本身无法区分前缀和错误，那就用本体感觉把失败轨迹在时间上切开，只对发散后的窗口施加排斥，把共享前缀和成功归档一起锚住。第二个环节是“多任务更新怎么不互相覆盖”：既然共享速度场会被掰弯，那就用速度信任域直接约束积分后的动作块漂移，并在第二阶段用多锚极锥投影加 Lyapunov 屏障把前沿更新限制在不干扰已掌握技能的方向上。

> **改动逻辑**
>
> 崩溃的两个机制分别对应两个可操作的杠杆：轨迹切分解决“信用分配错位”，速度锚定与极锥投影解决“参数漂移”。前者不需要额外模型，只需要本体感觉；后者不需要测试时开销，因为所有更新都合并进一个 Action-Expert LoRA。

> **借力点、代价与适用边界**
>
> 借力点是流匹配 VLA 的速度场结构：Proposition 4.1 用 Flow-ODE Grönwall 界说明，有限 $C_p$ 的速度锚定可以直接约束积分后的 $H$ 步动作块漂移。代价是离线训练时间增加 $1.4\text{--}2.3\times$，主要来自参考策略的速度锚定前向；推理时没有额外开销。适用边界是：发散定位需要非零基础支撑（$\bar{p}_0>0$），且尚未解决镜像对称任务干扰；在 $450$ M SmolVLA 上两轮 1-shot 内没有超过 $\theta_0$。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

SOLVER 是一个三阶段闭环框架，只更新一个 Action-Expert LoRA。每一代先收集 1-shot rollout，按二元结果分成成功集 $\mathcal{D}_{r,g}^+$ 和失败集 $\mathcal{D}_{r,g}^-$；然后用三个无尺度算子处理：算子 1 做轨迹发散切分与因果归档，算子 2 做经验贝叶斯任务划分与速度信任域，算子 3 做多锚极锥对偶 QP 巩固。

*输入输出与关键中间量*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 算子 1 | 失败轨迹 $\tau^-=\{q_t^-\}$、成功归档 $\mathcal{A}_{r,g}$ | 共享前缀 $\mathcal{D}^{-,\mathrm{pre}}=[0,c_{\mathrm{pre}})$、发散窗口 $\mathcal{D}^{-,\mathrm{fail}}=[t_{\mathrm{div}},t_{\mathrm{end}})$、切除尾部 |
| 算子 2 | 结果 $(S_g,E_g)$、归档计数 $N_g^+$、绕行比例 $f_{\mathrm{det}}(g)$ | 任务划分 $\mathcal{G}_{\mathrm{anc}}\sqcup\mathcal{G}_{\mathrm{front}}$、权重 $\lambda_{\mathrm{TR}}^\pm$、排斥权重 $w_{\mathrm{rep}}$ |
| 算子 3 | Phase I 锚点 $\theta_r^{\mathrm{anc}}$、各锚点速度漂移梯度 $G_{\mathrm{anc}}$ | 极锥投影步 $\tilde{g}_{\mathrm{step}}$，更新到 $\theta_r$ |

**从输入到输出的操作步骤**

1. **步骤 1：收集与切分失败轨迹**：对每个任务做 1-shot rollout，按 $R(\tau)$ 分成功/失败。对失败轨迹，用标准化本体感觉 $\tilde{q}=q/\max(\sigma^+,10^{-3})$ 与归档成功轨迹比较，在 $t\in[0.08,0.55]L_{\mathrm{ref}}$ 内找连续三步距离超过阈值 $\max(1.15\bar{\rho}_t,\mathrm{median}(\bar{\rho}),0.35)$ 的首个时刻 $t_{\mathrm{div}}$。切出共享前缀 $[0,c_{\mathrm{pre}})$、发散窗口 $[t_{\mathrm{div}},t_{\mathrm{end}})$ 和切除尾部。成功轨迹用夹爪因果守卫检测犹豫：有 $\geq 6$ 个闭合帧或抓取-释放循环的标记为有效子目标，不衰减；只有空手犹豫才衰减。
2. **步骤 2：经验贝叶斯划分与速度信任域**：用 $\hat{p}_g=(S_g+1)/(E_g+2)$、$u_g=N_{\mathrm{task}}/(N_g^++N_{\mathrm{task}})$、$s_{\mathrm{epi}}=N_0/(N_{\mathrm{tot}}^++N_0)$、$\gamma_r=(r-1)/r$ 计算统计量，按 $\mathcal{G}_{\mathrm{anc}}=\{g:N_g^+\geq 2\land(\hat{p}_g\geq\rho_{\mathrm{anc}}\max_k\hat{p}_k\lor\hat{p}_g\geq 2/3)\}$ 划分核心与前沿任务。用 $\mathbb{I}_{\mathrm{exp}}=\mathbb{I}[\bar{p}_0\leq 1/2]$ 门控探索：欠解套件开启比率探索与排斥，多数已解套件走纯 CFM 巩固。Phase I 最小化 $\mathcal{L}_g^{\mathrm{P1}}=\mathcal{L}_{\mathrm{imp}}^++\mathcal{L}_{\mathrm{rep}}+\lambda_{\mathrm{TR}}^+\mathcal{R}_{\mathrm{vel}}^++\lambda_{\mathrm{TR}}^-\mathcal{R}_{\mathrm{vel}}^-$，得到 EMA 锚点 $\theta_r^{\mathrm{anc}}$。
3. **步骤 3：多锚极锥对偶 QP 巩固**：Phase II 从 $\theta_r^{\mathrm{anc}}$ 出发，形成加权正梯度 $g_{\mathrm{pos}}$ 和 $M=|\mathcal{G}_{\mathrm{anc}}|$ 个锚点的速度漂移梯度 $G_{\mathrm{anc}}$。解 $M\times M$ 对偶 QP：$\lambda^\star=\arg\min_{\lambda\geq 0}\tfrac{1}{2}\lambda^\top(G_{\mathrm{anc}}^\top G_{\mathrm{anc}}+\epsilon I)\lambda+\lambda^\top G_{\mathrm{anc}}^\top g_{\mathrm{pos}}$，得到 $g_{\mathrm{pos}}^\perp=g_{\mathrm{pos}}+G_{\mathrm{anc}}\lambda^\star$，再加 Lyapunov 恢复项 $\tilde{g}_{\mathrm{step}}=g_{\mathrm{pos}}^\perp+\eta_{\mathrm{null}}\bar{g}_{\mathrm{null}}$，用 AdamW 更新到 $\theta_r$。

**公式**

```text
$\mathcal{R}_{\mathrm{vel}}(\theta;\mathcal{B},p)\triangleq\mathbb{E}_{\mathcal{B},u\sim p,\xi}\Big[\frac{1}{Z_t}\sum_{h=0}^{H-1}\sum_{j\in\mathcal{I}_{\mathrm{act}}}m_{t,h}\big(\Delta v_\theta(x_u,u\mid s_t)_{h,j}\big)^2\Big]$
```

**白话：**白话解释：$\Delta v_\theta=v_\theta-v_{\theta_{\mathrm{ref}}}$ 是当前速度场相对参考速度场的漂移；$m_{t,h}$ 是有效动作掩码，$\mathcal{I}_{\mathrm{act}}$ 是活跃自由度，$Z_t=\max(1,|\mathcal{I}_{\mathrm{act}}|\sum_h m_{t,h})$ 做归一化。整个式子就是“在批次 $\mathcal{B}$ 和流时间 $u\sim p$ 上，活跃通道的速度漂移平方的加权平均”。Proposition 4.1 说明，这个量有限时，积分后的 $H$ 步动作块漂移 $\|\hat{A}_\theta(s,\xi)-\hat{A}_{\theta_{\mathrm{ref}}}(s,\xi)\|_2$ 被 $C_p e^{L_v}$ 倍的这个量的平方根界住。

> **贯穿例子：两阶段 LIBERO-10 任务 libero_10:08**
>
> 任务是把两个摩卡壶放到炉子上。一条失败 rollout 在 $t=95$ 处出现“悬崖”：机器人已经接近第一个壶，但抓取失败。算子 1 用本体感觉找到 $t_{\mathrm{div}}=95$，把 $[0,c_{\mathrm{pre}})$ 作为共享前缀锚住，只对 $[t_{\mathrm{div}},t_{\mathrm{end}})$ 施加排斥，尾部切除。另一条成功 rollout 在 $t\in[110,200)$ 夹爪闭合，夹爪因果守卫识别出这是有效的子目标 1 抓取，设 $\omega_t\equiv 1$，不把它当成犹豫衰减。这样，成功轨迹里的“闭合夹爪停顿”被保护，失败轨迹里的“接近前缀”不被负优势误伤。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在三个流匹配 VLA 骨干上做：$3.0$ B GR00T-N1.5-3B、$3.3$ B $\pi_{0.5}$、$450$ M SmolVLA，覆盖 LIBERO-10、RoboCasa365、RoboTwin 2.0 和零样本 LIBERO-PRO。所有方法共享相同的 FP32 Action-Expert LoRA、相同的 1-shot 预算、SHA-256 配对的 CRN 噪声和 $1.0\times$ 推理。

*主结果摘录（数字均来自材料表 1–3）*

| 设置 | SOLVER | 最强基线或对比 | 条件 |
| --- | --- | --- | --- |
| GR00T-3B 4 代 Target-4 | $73.33\pm 3.82\%$（Gen 4） | ReST+PCGrad $52.50\pm 10.90\%$；SimpleVLA-RL $63.75\%$ | 3 种子，$N=80$/种子，Base $61.25\%$ |
| GR00T-3B 全 10 任务审计 | $88.00\%$，遗忘 $5.17\%$ | SimpleVLA-RL $77.00\%$，遗忘 $12.93\%$ | S1，$N=200$，Base $82.50\%$ |
| $\pi_{0.5}$ 3 任务 LIBERO | $63.75\pm 5.45\%$ Micro | ConSFT $56.25\pm 8.75\%$；ReST+PCGrad $54.17\pm 2.89\%$ | 3 种子，$N=80$/种子，Base $21.25\%$ |
| $\pi_{0.5}$ 10 任务 LIBERO | $46.21\pm 2.05\%$ Micro | SimpleVLA-RL $43.79\pm 6.53\%$；ReST+PCGrad $41.67\pm 2.58\%$ | 3 种子，$N=220$/种子，Base $25.91\%$ |
| $450$ M SmolVLA RoboCasa365 | $19.72\pm 1.92\%$ | ReST+PCGrad $15.00\%$；FPO $13.33\%$ | 3 种子，$N=120$/种子，Base $23.33\%$ |
| $\pi_{0.5}$-RT RoboTwin 2.0 | $40.00\%$ S1；$36.67\pm 2.97\%$ 3 种子 | SimpleVLA-RL $38.57\%$ S1 | $N=70$/种子，Base $27.14\%$ |
| 零样本 LIBERO-PRO 10 任务 | $45.83\%$，保留 $98.31\%$ | ReST $42.36\%$ | $N=144$，Base $40.97\%$ |

数字解读：在 GR00T-3B 的 4 代递归中，SOLVER 是唯一单调上升的方法，从 $61.25\%$ 到 $73.33\%$（$+12.08$ pp，$p=0.00034$）；所有正样本基线在 Gen 1 之后回退，无锚定 RL 振荡或崩塌。在 $\pi_{0.5}$ 3 任务上，SOLVER 的 3 种子 Micro 为 $63.75\%$，比 Base 高 $42.50$ pp；在 10 任务上，SimpleVLA-RL 的 Gen 2 回退并让核心任务 38 崩塌 $-40.0$ pp（$71.7\%\to 31.7\%\pm 27.4\%$），而 SOLVER 把任务 38 保持在 $69.2\%\pm 3.8\%$。在 $450$ M SmolVLA 上，所有基线从 $23.33\%$ 崩到 $6.67\%\text{--}15.00\%$，SOLVER 保持 $19.72\%$，但注意它没有超过 Base。

> **读数字前先看条件**
>
> 第一，GR00T-3B 的 $88.00\%$ 和 $5.17\%$ 遗忘是 S1 单种子审计（$N=200$），不是 3 种子均值；Target-4 的 $73.33\%$ 才是 3 种子均值。第二，$450$ M SmolVLA 上 SOLVER 的 $19.72\%$ 低于 Base $23.33\%$，论文自述这是“防止崩溃但两轮 1-shot 内未超过 $\theta_0$”。第三，零样本 LIBERO-PRO 在 3 任务训练下 SOLVER 为 $42.36\%$，反而低于 $w_{\mathrm{neg}}=0$ 的 $45.83\%$ 和 Pos.-Only Vel. TR 的 $46.53\%$；论文解释为窄任务训练下排斥不利于 OOD 迁移。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持 GR00T-3B 4 代单调上升与全 10 任务审计；S2 支持 $\pi_{0.5}$ 3 任务与 10 任务结果；S3 支持 $450$ M SmolVLA 与 RoboTwin 2.0 的跨本体结果。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **w/o Failure Repulsion（$w_{\mathrm{neg}}=0$）** ｜ 状态：已报告
  - 设置：在 $\bar{p}_0\leq 1/2$ 的欠解套件上关闭发散窗口排斥，其余算子保留
  - 结果：$\pi_{0.5}$ 3 任务 $-11.67$ pp（$p=0.0056$），10 任务 $-7.12$ pp，RoboTwin 2.0 S1 $-8.57$ pp；但在 $450$ M SmolVLA 上 $w_{\mathrm{neg}}=0$ 反而保持 $23.33\%$ S1，高于 SOLVER 的 $20.00\%$
  - 判断：排斥在欠解的多任务套件上有效，但在紧容量 $450$ M 上不是无条件有益；论文自述这是容量与探索的取舍。
- **w/ Forced Repulsion（强制 $\mathbb{I}_{\mathrm{exp}}=1$）** ｜ 状态：已报告
  - 设置：在多数已解的 GR00T-3B（$\bar{p}_0=0.607$）上强制开启 $w_{\mathrm{neg}}=0.48$
  - 结果：Gen 1 SR 下降 $-12.50$ pp（S1：$71.25\%\to 58.75\%$）
  - 判断：能力门控 $\mathbb{I}_{\mathrm{exp}}$ 是必要的：在多数已解套件上强制排斥会伤害性能。
- **w/o Gripper Guard** ｜ 状态：已报告
  - 设置：关闭夹爪因果守卫
  - 结果：GR00T-3B Gen 1→2 下降 $-5.00$ pp（libero_10:09：$70\%\to 40\%$，有守卫时 $75\%$）
  - 判断：夹爪守卫防止把有效子目标抓取误判为犹豫，是两阶段任务的关键组件。
- **w/o Polar-Cone Projection** ｜ 状态：已报告
  - 设置：关闭 Phase II 多锚极锥对偶 QP
  - 结果：相对匹配的 S1 $w_{\mathrm{neg}}=0$ 参考（$55.00\%$），Macro SR 下降 $-5.00$ pp，Base 遗忘增加 $+11.8$ pp
  - 判断：极锥投影在巩固阶段保护已掌握技能，减少遗忘。
- **w/o Causal Prefix Guard** ｜ 状态：已报告
  - 设置：关闭因果前缀守卫
  - 结果：Macro SR 下降 $-3.33$ pp
  - 判断：因果前缀守卫对共享前缀保护有贡献。
- **w/o Competence Gating** ｜ 状态：已报告
  - 设置：关闭能力门控
  - 结果：Macro SR 下降 $-1.67$ pp
  - 判断：能力门控有贡献，但幅度小于排斥与极锥投影。
- **Archive-Only Control** ｜ 状态：已报告
  - 设置：只保留成功归档做模仿，不做失败切分与速度锚定
  - 结果：落后 3 种子 SOLVER $-20.00$ pp（S1 $-22.50$ pp）
  - 判断：仅靠归档不足以支撑递归改进，失败信用分配与速度锚定是必要的。
- **LoRA 秩敏感性** ｜ 状态：已报告
  - 设置：在 10 任务 $\pi_{0.5}$ 上把有效 LoRA 秩从 $r=32$ 降到 $r_{\mathrm{eff}}=8$
  - 结果：Gen 2 泛化提升 $+4.55$ pp（$39.55\%\to 44.09\%$）
  - 判断：低秩正则与速度锚定互补；但这是 $w_{\mathrm{neg}}=0$ 探针，不是完整 SOLVER 的消融。
- **更长递归深度（超过 4 代）的消融** ｜ 状态：未报告
  - 设置：材料只报告到 4 代 GR00T-3B 和 2 代多数套件
  - 结果：材料未提供更长代数的消融结果
  - 判断：无法判断 SOLVER 在更长递归下是否仍单调；论文自述延长到更长时域是未来工作。
- **镜像对称任务干扰的专门消融** ｜ 状态：未报告
  - 设置：材料在附录 G 报告 libero_90:64 回退（$65.0\%\to 40.0\%$ S1），但没有给出针对镜像干扰的消融实验
  - 结果：材料未提供该消融
  - 判断：镜像对称干扰是论文自述的剩余失败模式，尚无对应消融。

分析段落：消融的整体图景是“每个算子都有贡献，但贡献有条件”。排斥在欠解的多任务套件上贡献最大（$-11.67$ pp 到 $-8.57$ pp），但在 $450$ M SmolVLA 上关闭排斥反而更好（$23.33\%$ vs. $20.00\%$ S1），说明紧容量下探索与巩固的平衡会翻转。能力门控在多数已解套件上是保护性的：强制开启排斥会让 GR00T-3B Gen 1 掉 $12.50$ pp。极锥投影主要保护遗忘（Base 遗忘 $+11.8$ pp），夹爪守卫主要保护两阶段任务的有效子目标。Archive-Only 落后 $20.00$ pp，说明仅靠成功归档不够。

**论文自述局限（材料 §6 与附录 G）**

- $450$ M SmolVLA 上自动认知收缩防止了崩溃，但两轮 1-shot 内没有超过 $\theta_0$，需要容量感知的课程预热。
- 发散定位需要非零基础支撑（$\bar{p}_0>0$），且尚未解决镜像对称任务干扰（libero_90:64 回退）。
- 主要进展用 3 种子 CRN 池，次要消融用 1 种子 CRN 审计、跨 2–4 个模拟轮次；延长到更长时域和力安全物理部署仍是未来工作。
- 所有实验在物理模拟器（MuJoCo 和 SAPIEN 3.0）中进行，物理硬件部署需要工作空间安全屏障、关节速度/力矩限制和急停监督。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在只用二元结果、推理保持 $1.0\times$ 的设定下，SOLVER 在 GR00T-3B 4 代递归中保持单调上升（$61.25\%\to 73.33\%$，3 种子），而正样本基线和结果广播 RL 回退或崩塌。
- 在 $\pi_{0.5}$ 3 任务和 10 任务 LIBERO 上，SOLVER 的 3 种子 Micro 分别为 $63.75\%$ 和 $46.21\%$，并保护核心任务 38（$69.2\%\pm 3.8\%$）。
- 在 $450$ M SmolVLA 上，SOLVER 防止了基线崩溃（$19.72\%$ vs. $6.67\%\text{--}15.00\%$），但没有超过 Base $23.33\%$。
- 在 $14$-DoF RoboTwin 2.0 上，SOLVER S1 达到 $40.00\%$，3 种子 $36.67\pm 2.97\%$。
- 在零样本 LIBERO-PRO 10 任务训练下，SOLVER 达到 $45.83\%$（$+4.86$ pp，$p=0.039$），保留 $98.31\%$。

**结论成立的条件**

- 发散定位需要非零基础支撑（$\bar{p}_0>0$）；在 place_container_plate 这种 Base $1/14$ 的任务上，所有方法 Gen 2 都是 $0/14$。
- 排斥的有效性依赖任务多样性：10 任务训练下零样本 LIBERO-PRO 为 $45.83\%$，但 3 任务训练下 SOLVER 为 $42.36\%$，低于 $w_{\mathrm{neg}}=0$ 的 $45.83\%$。
- 能力门控 $\mathbb{I}_{\mathrm{exp}}$ 在多数已解套件上必须关闭排斥；强制开启会让 GR00T-3B Gen 1 掉 $12.50$ pp。
- 所有结果来自物理模拟器（MuJoCo、SAPIEN 3.0），不是物理硬件。
- 主要进展是 3 种子 CRN，次要消融是 1 种子 CRN、2–4 轮；更长递归未验证。

**仍不确定或未覆盖的部分**

- 超过 4 代递归是否仍单调，材料未报告。
- 镜像对称任务干扰（libero_90:64 回退）没有专门消融或解决方案。
- 紧容量 $450$ M 上如何超过 $\theta_0$，论文只提出容量感知课程预热作为未来方向。
- 物理硬件部署的安全性与力控约束未验证。
- 与其他同方向工作的比较：需与其他篇的证据对照后再比较，本篇材料不足以给出统一排名。

> **带走一句话**
>
> SOLVER 的价值不在于“自训练一定涨”，而在于它把 VLA 递归自改进的崩溃拆成可操作的两个环节——失败轨迹的信用切分与多任务速度场的锚定——并在 $1.0\times$ 推理约束下给出了可验证的稳定化方案；但它的收益依赖任务多样性、非零基础支撑和容量条件，紧容量与镜像干扰仍是未解边界。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.2 第 1 段 — “SOLVER is the sole monotonic method, rising from $61.25\%$ to $\mathbf{73.33\%\pm 3.82\%}$” 支持：GR00T-3B 4 代递归中 SOLVER 是唯一单调上升的方法。
- **[S2]** §5.2 第 2 段 — “Three-seed SOLVER ( $240$ eps) leads both rounds at $\mathbf{63.75\%\pm 5.45\%}$ Micro” 支持：$\pi_{0.5}$ 3 任务 LIBERO 上 SOLVER 的 3 种子 Micro 结果。
- **[S3]** §5.3 第 1 段 — “Epistemic shrinkage $s_{\mathrm{epi}}$ keeps $3$ -seed SOLVER ( $360$ eps) #1 at $\mathbf{19.72\%\pm 1.92\%}$” 支持：$450$ M SmolVLA 上 SOLVER 防止崩溃但未超过 Base。
- **[S4]** §5.4 第 1 段 — “disabling repulsion ( $w_{\mathrm{neg}}=0$ ) on $3.3$ B under-solved suites ( $\bar{p}_{0}\leq 0.50$ ) drops $-11.67$ pp” 支持：关闭排斥在欠解套件上显著下降，支持排斥算子的有效性。
- **[S5]** §5.4 第 1 段 — “forcing ungated repulsion ( $w_{\mathrm{neg}}=0.48$ , S1) on GR00T-3B ( $\bar{p}_{0}=0.607$ ) cuts Gen- $1$ SR by $-12.50$ pp” 支持：能力门控的必要性：多数已解套件上强制排斥会伤害性能。
- **[S6]** §5.4 第 1 段 — “ablating Polar-Cone Dual-QP drops $-5.00$ pp ( $+11.8$ pp Base fgt.)” 支持：极锥投影对保护已掌握技能、减少遗忘的贡献。
- **[S7]** §6 Limitations and Future Work — “On $450$ M SmolVLA, automatic epistemic shrinkage prevents baseline collapse on unseen $12$ -DoF mobile manipulation without exceeding $\theta_{0}$ in two $1$ -shot rounds” 支持：论文自述紧容量模型上未超过 Base 的局限。
- **[S8]** §6 Limitations and Future Work — “Divergence localization requires non-zero base support ( $\bar{p}_{0}>0$ ) and does not yet resolve mirror-symmetric task interference” 支持：论文自述发散定位的支撑条件与镜像干扰局限。
- **[S9]** §5.2 第 2 段 — “under narrow $3$ -task training, repulsion ( $42.36\%$ ) trails $w_{\mathrm{neg}}=0$ ( $45.83\%$ ) and Pos.-Only Vel. TR ( $46.53\%$ )” 支持：排斥在窄任务训练下对零样本 OOD 迁移不利，说明收益依赖任务多样性。
- **[S10]** §4.1 第 1 段 — “we localize where failure $\tau^{-}=\{q_{t}^{-}\}_{t=0}^{L^{-}-1}$ departs from archived successes” 支持：算子 1 用本体感觉定位失败发散时刻的方法描述。
- **[S11]** §4.2 第 3 段 — “Finite- $C_{p}$ velocity anchoring directly bounds integrated $H$ -step action-chunk drift” 支持：速度锚定通过 Flow-ODE Grönwall 界约束动作块漂移的机制。
- **[S12]** §4.3 第 1 段 — “Solving the $M\times M$ dual QP” 支持：算子 3 的多锚极锥对偶 QP 巩固步骤。
- **[S13]** §5.4 第 1 段 — “Archive-Only trails $3$ -seed SOLVER by $-20.00$ pp” 支持：仅靠成功归档不足以支撑递归改进。
- **[S14]** §5.4 第 1 段 — “ablating the Gripper Guard causes a $-5.00$ pp Gen- $1{\to}2$ drop on GR00T-3B” 支持：夹爪因果守卫对两阶段任务的有效性。
- **[S15]** §5.2 第 2 段 — “Three-seed SOLVER climbs monotonically on $3/3$ seeds to $\mathbf{46.21\%\pm 2.05\%}$ Micro” 支持：$\pi_{0.5}$ 10 任务 LIBERO 上 SOLVER 的 3 种子结果。
- **[S16]** §5.2 第 2 段 — “On $24$ -task zero-shot LIBERO-PRO ( $N=144$ , Table 3), $10$ -task SOLVER reaches $\mathbf{45.83\%}$” 支持：零样本 LIBERO-PRO 上 10 任务训练 SOLVER 的结果。
- **[S17]** §5.3 第 2 段 — “SOLVER leads S1 at $\mathbf{40.00\%}$ ( $+12.86$ pp, $15.79\%$ fgt.) and climbs monotonically across $3/3$ seeds” 支持：$14$-DoF RoboTwin 2.0 上 SOLVER 的结果。
- **[S18]** §1 Introduction 第 1 段 — “pretrained policies still fail on $35\%\text{--}80\%$ of multi-stage, OOD, and bimanual tasks” 支持：背景中预训练 VLA 仍失败的现实问题。
- **[S19]** §3 Proposition 3.2 — “resetting $\theta_{\mathrm{ref}}^{(k+1)}\leftarrow\theta_{k}$ re-centers $r_{\theta_{k}}^{(k+1)}\equiv 1$ at the degraded loss, compounding over $R$ rounds” 支持：参考重置棘轮机制，解释跨代前缀侵蚀。
- **[S20]** §5.4 第 2 段 — “Consolidating into one Action-Expert LoRA keeps $1.0\times$ base latency” 支持：推理保持 $1.0\times$ 基础延迟的部署约束。

**论文自述局限**

- $450$ M SmolVLA 上自动认知收缩防止了崩溃，但两轮 1-shot 内没有超过 $\theta_0$，需要容量感知的课程预热。
- 发散定位需要非零基础支撑（$\bar{p}_0>0$），且尚未解决镜像对称任务干扰。
- 主要进展用 3 种子 CRN 池，次要消融用 1 种子 CRN 审计、跨 2–4 个模拟轮次；延长到更长时域和力安全物理部署仍是未来工作。
- 所有实验在物理模拟器（MuJoCo 和 SAPIEN 3.0）中进行，物理硬件部署需要工作空间安全屏障、关节速度/力矩限制和急停监督。

**建议后续验证**

- 在超过 4 代的递归深度上验证 SOLVER 是否仍保持单调增益，尤其是 GR00T-3B 和 $\pi_{0.5}$ 10 任务设置。
- 针对镜像对称任务（如 libero_90:63 与 libero_90:64）设计专门实验，验证论文自述的镜像干扰是否可通过任务划分或锚点选择缓解。
- 在 $450$ M SmolVLA 上验证容量感知课程预热能否让 SOLVER 超过 $\theta_0$，并检查 $w_{\mathrm{neg}}=0$ 与完整 SOLVER 的取舍是否随训练轮次变化。
- 在物理硬件上验证 $1.0\times$ 推理延迟与安全约束下的递归自改进，检查力控与急停监督对结果的影响。
- 用更多种子和更长训练轮次复核 1 种子消融的结论，特别是极锥投影与夹爪守卫的效应量。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46774/fig-01.png)

*图 1：Figure 1 : Overview of SOLVER for $1$ -shot self-collected VLA recursive self-improvement ( $1.0\times$ inference). Binary-outcome rollouts and a six-evaluation radar summary (unseen SR; SmolVLA Base retention; seeds per Tables 1 – 2 ) ( Left ) pair with our three-stage closed-loop framework across $7$ / $12$ / $14$ -DoF embodiments ( Center ) to sustain multi-generation gains, curb skill forgetting, and preserve zero-shot transfer across $450$ M– $3.3$ B backbones ( Right ). ｜ 出处：https://arxiv.org/html/2612.46774v1/fig1_overview_progression.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46774/fig-02.png)

*图 2：Figure 2 : The SOLVER closed-loop RSI architecture. Stage-1 applies a proprioceptive Gripper Guard to successes (blue), splits failures (coral) into anchored prefixes, repelled divergence windows, and excised tails, and partitions tasks into Core and Frontier sets. Stage-2 updates one Action-Expert LoRA under $C_{p}$ -admissible velocity anchoring ( $\to\theta_{r}^{\mathrm{anc}}$ ), and Stage-3 projects frontier steps onto the multi-anchor polar cone with Lyapunov restoration ( $\to\theta_{r}$ , $1.0\times$ inference). ｜ 出处：https://arxiv.org/html/2612.46774v1/fig2_architecture.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46774/fig-03.png)

*图 3：Figure 4 : Gripper Guard and cross-embodiment suites. (a) Two-stage libero_10:08 : closed gripper ( $t\in[110,200)$ ) keeps $\omega_{t}{=}1$ (avoiding $-5.0$ pp T4 drop); cliff ( $t{=}95$ ) repels $[t_{\mathrm{div}},t_{\mathrm{end}})$ (Figure 8 ). (b) Representative $7$ / $12$ / $14$ -DoF rigs and LIBERO-PRO scene. ｜ 出处：https://arxiv.org/html/2612.46774v1/fig4_qualitative_setup.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46774/fig-04.png)

*图 4：Figure 5 : Multi-camera observation and embodiment sensor atlas across evaluation suites. (a) High-resolution ( $512\times 512$ ) third-person ( Agentview ) and ego-centric ( Wrist ) camera pairs across three LIBERO-10 manipulation tasks ( $0$ -indexed 00 , 02 , 07 ; $7$ -DoF Franka, MuJoCo ). (b) Representative stereo left/right kitchen camera rig on the $12$ -DoF mobile-base PandaOmron robot ( RoboCasa365 ). (c) Representative synchronized four-camera bimanual sensor rig ( Head , Front , Left Wrist , Right Wrist ) on the $14$ -DoF Aloha-AgileX robot ( RoboTwin 2.0 , SAPIEN 3.0 ). ｜ 出处：https://arxiv.org/html/2612.46774v1/figA1_camera_atlas.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46774/fig-05.png)

*图 5：Figure 8 : Intermediate dual-camera rollout micro-transitions and baseline failure-cliff forensics. (a) Five intermediate steps ( $t\in\{55,85,130,175,230\}$ ) complementing Figure 4 a on LIBERO-10 libero_10:08 ( both moka pots on stove ): at $t=175$ , the closed gripper ( $g=+1$ ) during burner seating prevents false Subgoal $1$ truncation. (b) Left: Two Gen- $2$ baseline failure-cliff episodes on libero_90:38 ( $t=105$ , Hover Stall and Grasp Arrest ) aligned with Operator 1’s three-segment Divergence Split ( Anchor / Repel / Excise ). Right: Collapse signatures across three suites ( SimpleVLA-RL , FPO , Diffusion-DPO , and ConSFT vs. SOLVER ). ｜ 出处：https://arxiv.org/html/2612.46774v1/figA4_failure_forensics.png*

---

## 论文 D｜Interpretable and Efficient Equivariant State Representations for Locomotion Policies

> **本篇主线：**用固定等变随机傅里叶特征与闭式Koopman近似，为足式机器人RL提供高效可解释的对称状态预测。

- 方向：VLA
- 任务：VLA · arXiv cs.RO
- 原文链接：https://arxiv.org/abs/2612.46728v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

足式机器人运动控制长期面临一个两难：基于模型的方法需要精确动力学模型，但完整模型手工设计成本高、计算重，而简化模型（如质心模型）又牺牲物理保真度；无模型强化学习（RL）虽然能直接学出策略，却依赖大量数据、对任务变化泛化有限，还常需特权观测或运动先验等额外机制，进一步增加计算开销。论文开篇就把这一矛盾作为出发点：既要利用模型先验提升样本效率，又不能让模型本身成为训练瓶颈。

一个自然的先验是机器人结构自带的对称性——例如四足机器人的矢状面反射对称：左右腿互换即可得到镜像姿态。已有工作用数据增强或对称约束网络来利用它，但数据增强增加训练时间，对称网络虽不增加数据却只约束策略搜索空间。与此同时，Koopman算子学习提供了一种数据驱动的全局线性化工具，能把非线性动力学嵌入高维线性空间；但现有把Koopman与RL结合的工作大多只在低维仿真基准上验证，尚未在足式机器人这类复杂非线性系统上得到检验。

这篇论文值得读的地方在于它同时处理了三个环节：用固定随机傅里叶特征（RFF）替代需要持续训练的自编码器来构造Koopman提升函数，用闭式回归在线更新Koopman模型，并把对称性同时施加到提升函数、Koopman算子和actor-critic网络上。它还给出了等变Koopman估计的有限样本理论界，试图说明对称性为何能改善样本效率。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇工作属于“足式机器人强化学习 + 对称性先验 + Koopman算子学习”这条研究线。具体任务设定是：在仿真中训练四足机器人完成多种运动任务，包括在Xiaomi CyberDog 2上的三个双足站立/行走任务（stand dance、walk slope、push door），以及在Unitree Go2上的电机故障任务（一条或多条腿失效后仍能在崎岖地形行走）；其中电机故障任务还部署到真实Go2机器人上。

*任务设定与输入输出（据材料§V与表I整理）*

| 要素 | 内容 |
| --- | --- |
| 输入状态 x | 投影重力、投影前向向量、期望线/角速度、关节位置与速度、上一动作、相位时钟等；push door额外含基座位置、门角位置与法向量、镜像指示；维度从43到60不等 |
| 输出动作 u | 期望关节位置 q^des ∈ R^12 |
| 成功标准 | 训练奖励收敛；push door以开门≥60°并穿过为成功；镜像任务零样本迁移；真实部署以不摔倒地穿越台阶/岩石地形为成功 |
| 对称群 | 矢状面反射群 C2 = {e, g_s} |

从RL视角看，它要完成的是一个标准的actor-critic策略学习问题：actor输出动作分布，critic估计状态价值，用PPO更新。区别在于critic的输入除了状态x，还额外接收一个由等变Koopman模型预测的“特权”提升状态 z^+；actor和critic分别被约束为等变和不变。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在几个相互关联的位置。第一，无模型RL本身样本效率低、泛化差，常靠特权critic观测或运动先验补救，但这些附加机制带来计算开销。第二，利用对称性的两条常见路线各有代价：数据增强（如对状态做群变换扩充数据）增加训练时间；对称网络架构（如PPOeqic）不增加数据但只约束策略搜索空间，没有把对称性用于动力学模型估计。第三，Koopman与RL结合的工作（如把Koopman预测嵌入价值函数、作为世界模型、或在提升空间直接学策略）大多只在低维仿真基准上验证，未在足式机器人这类复杂非线性系统上检验；而少数把对称性与Koopman结合的工作中，一种用群变换Koopman状态做数据增强，另一种在线学习等变Koopman自编码器（SKooP），两者计算开销都大。

**前作/既有路线及其局限**

- 基于模型的控制（完整模型/简化质心模型）：完整模型手工设计重、计算大；简化模型牺牲物理保真度。
- 无模型RL + 特权观测/运动先验：有效但增加计算开销，且无模型时数据需求大、对任务变化鲁棒性有限。
- 对称性数据增强：增加训练时间。
- 对称约束网络（如PPOeqic）：不增加数据，但只约束策略搜索空间，未用于Koopman动力学估计。
- Koopman + RL（嵌入价值函数、世界模型、提升空间学策略）：仅在低维仿真基准验证，未在足式机器人上验证。
- 对称Koopman + RL：群变换数据增强或在线等变Koopman自编码器（SKooP），计算昂贵。

> **缺口一句话**
>
> 缺少一种既轻量（无需持续训练自编码器）、又把对称性同时施加到Koopman模型与策略网络、并在真实足式机器人上验证的等变Koopman-RL框架。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改的环节是“Koopman模型的构造方式”和“对称性施加的位置”，而不是改RL算法本身。理由在于：Koopman算子的线性结构使群等变性变成一个矩阵约束，因此对称性不仅能约束策略搜索空间，还能直接约束动力学模型的估计，从而同时改善RL优化和Koopman估计的样本效率。而Koopman模型之所以昂贵，主要贵在提升函数（自编码器需持续更新编码器和解码器）和在线更新方式；如果把提升函数换成固定的随机傅里叶特征、把更新换成闭式最小二乘，就能在不牺牲等变性的前提下大幅降低计算。

> **改动逻辑**
>
> 对称性在Koopman框架里是“矩阵约束”而非“数据扩充”：对提升函数按构造等变、对Koopman算子做群平均投影、对actor/critic分别施加等变/不变约束，三处共享同一个群C2。这样既不增加数据量，也不增加每步前向次数（提升函数按构造等变，只需评估一次），却让模型和策略都落在对称子空间里。

> **借力点、代价与适用边界**
>
> 借力点：RFF提升函数只需计算一次；EDMD闭式解可用RL rollout数据在线增量更新，无需单独采样；Koopman预测只作为critic的特权输入，部署时不需要。代价与边界：理论分析假设样本独立同分布（需要独立重置），轨迹数据的依赖性问题留作未来工作；实验只考虑矢状面反射这一种对称群C2；Koopman预测是单步的；论文自述eRFF提升表示带来的收益比Koopman预测本身更显著。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

整体流程是：用等变RFF把状态x提升到高维空间，用带控制的EDMD闭式回归在线估计Koopman算子并做群平均投影得到等变算子，再用它预测下一时刻的提升状态z^+，作为critic的特权输入；actor和critic分别被约束为等变和不变，用PPO更新。下面按输入输出、步骤、公式和例子展开。

*输入输出与关键组件*

| 组件 | 输入 | 输出/作用 |
| --- | --- | --- |
| 等变RFF提升 ψ_eq | 状态 x | m维提升特征，按构造满足 ψ_eq(ρ_X(g)x)=ρ_H(g)ψ_eq(x) |
| 等变Koopman算子 K_eq | 提升状态ψ_eq(x)与动作u | 预测下一时刻提升状态 z^+ = Aψ_eq(x)+Bu |
| Actor π_θ | 状态x | 动作分布，满足等变约束 |
| Critic V_ξ | 状态x与特权预测z^+ | 状态价值，满足不变约束 |
| 在线更新 | RL rollout中的非终止转移 | 增量更新Gram矩阵并重解Koopman算子 |

**操作步骤**

1. **构造按构造等变的RFF提升函数**：把提升空间设计为包含 m/|G| 份正则表示，使 ρ_H(g) 为置换矩阵；从等变基采样频率 ω 使 ω^T ρ_X(g)=ρ_H(g)ω^T；每个正则场分配一个共享偏置 b̃_j~U[0,2π]，组成 b=b̃⊗1_|G|，从而 ρ_H(g)b=b。这样 ψ_eq 只需对每个输入评估一次，而不是群平均所需的 |G| 次。
2. **用带控制的EDMD闭式估计Koopman算子**：收集转移样本 {(x_i,u_i,x_i^+)}，构造提升数据矩阵 Φ_X=[ψ_eq(x);u] 和 Ψ_Y=ψ_eq(x^+)，解正则化最小二乘 K̂=G_XY(G_X+λI)^{-1}，其中 λ=μ λ_max(G_X) 随Gram矩阵增长保持正则强度恒定。
3. **对Koopman算子做群平均投影**：用 K̂_eq = (1/|G|)Σ_g ρ_H(g) K̂ diag(ρ_H(g),ρ_U(g))^{-1} 把无约束解投影到等变子空间。论文指出这种事后群平均比直接在等变子空间做EDMD更便宜，避免了对Gram矩阵做群平均的 O(|G|(m+p)^3) 复杂度。
4. **在线增量更新**：训练前用初始策略的rollout初始化模型（材料称用100000条转移的缓冲区初始化）；训练中每个迭代用当前on-policy批次的非终止转移增量更新 G_X 和 G_XY，再重解K̂并做群平均。数据直接复用RL已生成的转移，无需单独采样或存储。
5. **把预测作为critic特权输入并施加对称约束**：用策略均值动作计算 z^+ = K̂_eq φ(x, μ_θ(x))，critic输入为 V_ξ(x, z^+)；actor满足 π_θ(ρ_X(g)x)=ρ_U(g)π_θ(x)，critic满足 V_ξ(ρ_X(g)x)=V_ξ(x)。用PPO和GAE更新，优势用 V_ξ(x,z^+) 计算。

**公式**

```text
ψ(x)=√(2/m) cos(ω^T x + b)，且 ψ_eq(ρ_X(g)x)=ρ_H(g)ψ_eq(x)
```

**白话：**RFF把状态x通过一组余弦基映射到m维特征；等变版本通过让频率ω和偏置b按群结构采样，使“先变换状态再提升”等于“先提升再按置换矩阵变换特征”，因此提升函数天然等变，每个输入只需算一次。

**公式**

```text
K̂ = G_XY (G_X + λI)^{-1}，λ = μ λ_max(G_X)；K̂_eq = (1/|G|) Σ_g ρ_H(g) K̂ diag(ρ_H(g),ρ_U(g))^{-1}
```

**白话：**第一式是带控制EDMD的闭式岭回归解，G_X是输入提升特征的Gram矩阵，G_XY是输入与下一时刻提升特征的互协方差；λ随G_X最大特征值缩放，保证正则强度不随数据累积而相对变弱。第二式把解在群上平均，投影到等变算子子空间，使预测满足对称性。

> **贯穿例子：push door任务中的一次预测**
>
> 设机器人当前状态x包含投影重力、关节角、门的位置等43维信息，动作u是12维期望关节位置。提升函数ψ_eq把x映射到m维特征（m为3n_x量级且为偶数）。Koopman模型用当前提升特征和动作预测下一时刻提升状态z^+。这个z^+不直接控制机器人，而是和x一起送入critic估计价值，帮助critic在训练早期更快判断动作好坏。若把状态做左右镜像（交换左右腿关节），由于ψ_eq和K̂_eq都等变、critic不变，镜像状态下的价值估计与镜像动作的预测保持一致，因此训练中只见过右侧开门，策略也能零样本迁移到左侧开门。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在四个任务上进行：CyberDog 2上的stand dance、walk slope、push door（Isaac Gym，30000或18000迭代，8192环境），以及Go2上的motor failure（Isaac Lab，18000迭代，16384环境）。每个消融方法5个种子。评价指标包括训练回报曲线、达到奖励阈值所需迭代数、训练时间、推理时对称行为（成功率SR与对称指数SI）、Koopman谱分析，以及真实Go2部署。

*push door任务推理对称性（表III，5种子，均值±标准差）*

| 方法 | Right SR↑ | Left SR↑ | SI↓ | OOD Right SR↑ | OOD Left SR↑ | OOD SI↓ |
| --- | --- | --- | --- | --- | --- | --- |
| PPO | 87.86 ± 2.81 | 0.04 ± 0.04 | 199.81 ± 0.20 | 54.61 ± 7.94 | 0.03 ± 0.04 | 199.78 ± 0.21 |
| PPOeqic | 42.07 ± 19.33 | 42.42 ± 19.12 | 1.52 ± 1.49 | 26.82 ± 7.73 | 27.21 ± 7.59 | 3.46 ± 1.49 |
| SKooP | 66.47 ± 6.37 | 65.48 ± 6.46 | 2.88 ± 2.17 | 43.35 ± 3.48 | 42.26 ± 4.24 | 4.21 ± 2.32 |
| RFF | 86.66 ± 1.47 | 0.03 ± 0.02 | 199.85 ± 0.10 | 49.37 ± 5.92 | 0.03 ± 0.02 | 199.74 ± 0.19 |
| RFFKooP | 84.34 ± 4.96 | 0.02 ± 0.01 | 199.91 ± 0.07 | 45.59 ± 4.82 | 0.02 ± 0.01 | 199.84 ± 0.14 |
| eRFF | 83.38 ± 2.53 | 83.23 ± 1.88 | 1.22 ± 0.36 | 50.83 ± 4.67 | 49.59 ± 4.44 | 3.93 ± 2.05 |
| eRFFKooP (Ours) | 85.97 ± 2.44 | 84.04 ± 2.82 | 2.33 ± 1.27 | 47.57 ± 3.62 | 45.62 ± 4.44 | 4.36 ± 2.51 |

*达到奖励阈值所需迭代数（×10^3）与最终回报（表IV，5种子，均值±标准误）*

| 任务/方法 | 阈值1 | 阈值2 | 阈值3 | 阈值4 | 最终回报↑ |
| --- | --- | --- | --- | --- | --- |
| stand dance: PPOeqic | 2.25±0.12 (到5) | 4.98±0.18 (到10) | 8.69±0.49 (到15) | 13.41±0.69 (到17.5) | 20.49±0.46 |
| stand dance: SKooP | 2.65±0.31 | 5.00±0.40 | 9.32±0.57 | 13.13±0.58 | 19.30±1.08 |
| stand dance: eRFFKooP | 1.97±0.22 | 5.15±0.51 | 8.43±0.74 | 12.42±1.35 | 20.45±0.20 |
| walk slope: PPOeqic | 1.72±0.11 (到5) | 3.80±0.80 (到10) | 10.42±0.61 (到12.5) | 15.54±0.95 (到15) | 16.22±0.38 |
| walk slope: SKooP | 1.52±0.21 | 3.22±0.75 | 7.33±0.94 | 12.45±1.26 | 19.62±0.50 |
| walk slope: eRFFKooP | 1.26±0.09 | 3.41±0.62 | 6.96±0.56 | 11.62±0.69 | 18.20±0.21 |
| push door: PPOeqic | 1.35±0.27 (到1) | 3.00±0.16 (到2) | 5.15±0.44 (到3) | 9.93±0.35 (到4) | 4.44±0.40 |
| push door: SKooP | 1.03±0.02 | 2.15±0.24 | 7.82±1.00 | 11.82±1.02 | 5.13±0.21 |
| push door: eRFFKooP | 1.03±0.03 | 2.29±0.22 | 4.50±0.86 | 6.43±0.85 | 6.89±0.88 |

数字解读：在push door上，eRFFKooP的Right SR为85.97±2.44、Left SR为84.04±2.82，与标准PPO的Right SR（87.86±2.81）相当，但PPO的Left SR仅0.04±0.04，说明eRFFKooP实现了镜像任务的零样本迁移；与PPOeqic（42.07/42.42）和SKooP（66.47/65.48）相比，eRFFKooP在训练任务和镜像任务上的SR都高出数个百分点，SI（2.33±1.27）与它们可比。OOD条件下eRFFKooP的Right/Left SR为47.57/45.62，高于PPOeqic的26.82/27.21和SKooP的43.35/42.26。训练效率方面，表IV显示eRFFKooP在多数阈值上比PPOeqic和SKooP更早达到；论文报告stand dance上eRFFKooP比SKooP少约11%训练时间（约2小时），PPOeqic比SKooP快约3.5小时（约18.2%）。Koopman谱分析显示eRFFKooP的模态严格对称或反对称，且26.4%的模态时间常数τ>0.04s（|λ_i|>0.61），而SKooP仅0.8%。

> **证据：**[证据 S1] [证据 S2] [证据 S3] [证据 S4] S1支持零样本镜像迁移与SR对比；S2支持训练时间节省；S3支持谱分析中模态衰减差异；S4支持真实部署中左右故障表现接近。

> **读数字前先看条件**
>
> 这些结果的条件是：仿真训练（Isaac Gym/Lab），每个方法5个种子；push door的SR在10000个环境中评估；真实部署每个方法仅一次遥操作运行（表V），不是统计意义上的重复实验；训练时间对比基于各自专用A100 GPU；对称群仅考虑矢状面反射C2；Koopman预测是单步的且只用于critic。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **等变约束（eRFFKooP vs RFFKooP）** ｜ 状态：已报告
  - 设置：push door任务，5种子，比较有/无actor-critic与Koopman等变约束
  - 结果：RFFKooP的Left SR为0.02±0.01，eRFFKooP为84.04±2.82；Right SR相近（84.34 vs 85.97）
  - 判断：等变约束是镜像任务零样本迁移的关键，对训练任务SR影响不大
- **Koopman预测作为critic特权输入（eRFFKooP vs eRFF）** ｜ 状态：已报告
  - 设置：push door任务，5种子，比较是否使用Koopman预测z^+
  - 结果：eRFFKooP Right/Left SR为85.97/84.04，eRFF为83.38/83.23；训练曲线显示eRFFKooP初始收敛更快
  - 判断：Koopman预测在critic尚差时加速初始收敛，但最终回报与等变RFF相当；论文自述eRFF提升表示的收益比Koopman预测更显著
- **与Koopman自编码器方法SKooP对比** ｜ 状态：已报告
  - 设置：四个任务，5种子，比较训练迭代数、训练时间与谱性质
  - 结果：eRFFKooP在多数阈值上更早达到；stand dance上比SKooP少约11%训练时间；eRFFKooP的26.4%模态τ>0.04s，SKooP为0.8%
  - 判断：固定RFF+闭式EDMD在保持可比性能的同时降低训练时间，并得到衰减更慢的模态
- **非等变Koopman预测（RFFKooP vs PPO）** ｜ 状态：已报告
  - 设置：stand dance和walk slope任务，5种子
  - 结果：RFFKooP在stand dance和walk slope上初始收敛略快于vanilla PPO；push door上收敛到高奖励但镜像任务失败率高
  - 判断：非等变Koopman预测对初始收敛有温和帮助，但不能带来镜像泛化
- **多步Koopman预测** ｜ 状态：未报告
  - 设置：材料未报告该实验
  - 结果：论文在结论中将其列为未来工作
  - 判断：当前方法只使用单步预测，多步预测的效果未验证
- **轨迹数据（非i.i.d.）下的理论界** ｜ 状态：未报告
  - 设置：理论分析假设独立同分布转移样本
  - 结果：论文明确将轨迹数据的依赖性问题留作未来工作
  - 判断：有限样本界在独立重置采样假设下成立，轨迹数据下的推广未给出

分析段落：消融的整体图景是——等变约束主要贡献于镜像泛化和对称行为（RFFKooP镜像SR几乎为0，eRFFKooP为84.04）；Koopman预测主要贡献于训练早期的收敛速度，但在最终回报上与仅用等变RFF相当，论文也明确承认eRFF提升表示的收益比Koopman预测更显著。与SKooP的对比说明固定RFF+闭式EDMD在训练时间上有优势，且学到的模态衰减更慢、更均衡。motor failure任务上各消融差异不明显，论文解释是该任务更稳定（3-4个接触点比2个接触点更易平衡），基线已接近解决任务。

**论文自述局限**

- 理论分析假设独立同分布的转移样本（需要独立重置），轨迹数据的依赖性问题留作未来工作。
- 论文自述eRFF提升表示带来的收益比Koopman预测本身更显著，暗示Koopman预测的增量价值有限。
- 未来工作将研究多步Koopman预测和直接用Koopman预测学习actor。
- 实验仅考虑矢状面反射对称群C2。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- eRFFKooP用固定等变RFF和闭式EDMD在线估计Koopman模型，无需训练自编码器。
- 在push door任务上实现镜像任务零样本迁移（Left SR 84.04±2.82 vs RFFKooP的0.02±0.01）。
- 在多数奖励阈值上比PPOeqic和SKooP更早达到；stand dance上比SKooP少约11%训练时间。
- 学到的Koopman模态严格对称或反对称，且衰减比SKooP更慢（26.4% vs 0.8%的模态τ>0.04s）。
- 在真实Go2机器人上，仅用左腿故障训练的策略在右腿故障时表现接近（表V中RL/RR故障的CoT为1.46/1.45）。
- 理论界表明等变约束不会恶化、且可能改善Koopman估计的样本效率。

**结论成立的条件**

- 对称群为矢状面反射C2，且系统动力学确实满足该对称性。
- Koopman预测为单步，且仅作为critic特权输入，部署时不使用。
- 理论界假设独立同分布转移样本和紧群、平移不变核等条件。
- 真实部署结果基于每个方法一次遥操作运行，非重复统计实验。
- 训练时间对比基于各自专用GPU（A100/L40S）。

**仍不确定或未覆盖的部分**

- 多步Koopman预测的效果未验证。
- 直接用Koopman预测学习actor的效果未验证。
- 轨迹数据（非i.i.d.）下的理论保证未给出。
- C2以外的对称群（如旋转对称）未在实验中检验。
- Koopman预测相对等变RFF的增量收益在最终回报上不明显，其适用场景需进一步界定。
- 与同方向其他工作的比较需与其他篇的证据对照后再比较。

> **带走一句话**
>
> 把对称性同时施加到提升函数、Koopman算子和actor-critic上，并用固定RFF+闭式EDMD替代自编码器，可以在不增加数据采集的前提下获得镜像泛化和更低的训练成本；但Koopman预测本身的增量价值有限，主要收益来自等变提升表示。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §VI-A3 表III — “eRFFKooP (Ours) | 85.97 $\pm$ 2.44 | 84.04 $\pm$ 2.82 | 2.33 $\pm$ 1.27 | 47.57 $\pm$ 3.62 | 45.62 $\pm$ 4.44 | 4.36 $\pm$ 2.51” 支持：eRFFKooP在push door训练任务和镜像任务上的成功率与对称指数
- **[S2]** §VI-A2 第2段 — “For stand dance, PPOeqic is $\sim$ 3.5 h ( $\sim$ 18.2%) faster and eRFFKooP is $\sim$ 2 h ( $\sim$ 10.7%) faster.” 支持：eRFFKooP比SKooP节省约11%训练时间
- **[S3]** §VI-A5 第2段 — “26.4% of eRFFKooP’s modes have time constant $\tau>0.04$ s, or 2 control timesteps ( $|\lambda_{i}|>0.61$ ), compared to 0.8% for SKooP.” 支持：eRFFKooP学到的Koopman模态衰减比SKooP更慢
- **[S4]** §VI-B 第1段 — “This shows that the left and right failure results are nearly identical for both methods, meaning that the left failure-trained policy generalizes to the mirrored right failure.” 支持：真实Go2部署中左右故障表现接近，支持镜像泛化
- **[S5]** 摘要 — “Results show zero-shot transfer to mirrored tasks, convergence to most reward thresholds in fewer iterations than equivariant baselines, and 11% less training time on a bipedal balancing task than a Koopman autoencoder method.” 支持：论文主张的零样本镜像迁移、更少迭代达到阈值、11%训练时间节省
- **[S6]** §VII Conclusion — “While we observe that eRFFKooP performs comparably to SKooP, we find that the equivariant lifted representation used by eRFF provides more significant benefits than the Koopman prediction, in terms of final returns and policy equivariance.” 支持：论文自述eRFF提升表示的收益比Koopman预测更显著
- **[S7]** §IV 第1段 — “Extending the analysis to trajectory data would require additional mixing or ergodicity assumptions [50] and concentration bounds for dependent samples, typically involving a reduced effective sample size. We leave this dependence aspect for future work” 支持：理论分析假设独立同分布样本，轨迹数据留作未来工作
- **[S8]** §VI-A1 第1段 — “For the three bipedal CyberDog 2 tasks displayed in Figure 2, eRFFKooP exhibits initial reward convergence rates steeper than those of SKooP and PPOeqic.” 支持：eRFFKooP在三个双足任务上初始奖励收敛更快

**论文自述局限**

- 理论分析假设独立同分布的转移样本（需要独立重置），轨迹数据的依赖性问题留作未来工作。
- 论文自述eRFF提升表示带来的收益比Koopman预测本身更显著。
- 未来工作将研究多步Koopman预测和直接用Koopman预测学习actor。
- 实验仅考虑矢状面反射对称群C2。

**建议后续验证**

- 在轨迹数据（非独立重置）条件下验证等变Koopman估计的样本效率与理论界的差距。
- 验证多步Koopman预测和直接用Koopman预测学习actor是否能带来额外收益。
- 在C2以外的对称群（如旋转对称）上检验框架的适用性。
- 增加真实机器人部署的重复实验次数，以统计方式确认左右故障泛化与能耗差异。
- 与同方向其他工作在同一任务和种子设置下对照，需与其他篇的证据对照后再比较。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46728/fig-01.png)

*图 1：Fig. 2: Ablation of training reward for stand dance , walk slope , and push door tasks, each averaged over 5 seeds per ablation. ｜ 出处：https://arxiv.org/html/2612.46728v1/combined_all_metrics_no_inlay_ax_labels_no_skoop_ablation_sem_stand_dance_eff_runs.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46728/fig-02.png)

*图 2：Fig. 4: Eigenvalue landscape of $A$ for RFFKooP, eRFFKooP and SKooP on push door (all 5 seeds per method), colored by parity $p_{i}\in[-1,1]$ of the eigenfunction $\xi_{i}$ under the reflection $\rho_{\mathcal{X}}(g_{s})$ ( 18 ): $p_{i}=+1$ symmetric, $p_{i}=-1$ antisymmetric, near 0 mixed. Pure parity is the percentage of eigenvalues with $|p_{i}|>0.9$ . ｜ 出处：https://arxiv.org/html/2612.46728v1/unit_circle_parity_paper_push_door.png*

---

## 论文 E｜Reducing the expected cost of robot morphology-control co-design via progress-aware joint optimization

> **本篇主线：**把共设计成本写成单次预算乘期望重跑次数，用进度感知联合优化压低两者。

- 方向：VLA
- 任务：VLA · arXiv cs.RO
- 原文链接：https://arxiv.org/abs/2612.46706v1

### 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

机器人性能取决于形态与控制器的交互，顺序设计先固定形态再设计控制器，无法利用这种交互；共设计把两者放进同一个优化问题。深度强化学习让共设计可以用于动力学难以解析建模的机器人，因为每个候选形态的控制器都能在仿真里学出来，但代价是每个候选都很贵：形态的价值 $F(m)$ 被定义为该形态最优策略的回报，原则上要为每个形态从头训练一个策略。

现有方法主要在压低“一次运行”的预算：双层方法为每个候选训练策略，联合方法去掉嵌套、让形态和策略同步更新。但论文指出，共设计是一次优化，目标是找到最高性能的解，而一次运行的结果随随机种子变化；没达到要求水平的运行必须重跑。因此实际成本是 $C=C_{\mathrm{run}}\times N$，即单次运行预算乘以直到返回一个“期望解”的期望运行次数。论文认为，此前工作主要降低前者，没有把后者计入成本。

这篇论文值得读的地方在于它把“成本”重新定义成一个可比较的量，并在这个定义下拆解一个代表性联合方法 Base-JO：一次运行为什么需要 1B 环境步，以及为什么不同种子的结果差异大。它给出的两个答案分别落在策略输入和形态更新的偏差上，并用 Walker2d 上的实验、消融和多种目标水平下的成功次数来支撑。

### 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 DRL 驱动的机器人形态—控制共设计（morphology-control co-design）这条线，具体是间接联合优化：不要求可微仿真器，只用当前策略在采样形态上的回合回报来更新形态分布。它不提出新的机器人任务，而是在 Walker2d-v5（Gymnasium + MuJoCo）上研究如何降低“得到一个期望解”的期望成本。

*任务设定：输入、输出与成功标准*

| 要素 | 材料中的设定 |
| --- | --- |
| 形态空间 | 拓扑固定，只优化 8 个连续胶囊尺寸（躯干、大腿、小腿、脚的半径与半长，两腿共享六个参数），每个参数在默认值的 0.5 到 2.0 倍之间，构成一个盒 $\mathcal{M}$ |
| 策略 | 一个形态条件策略 $\pi_\theta(a\mid s,m)$，输入状态与形态参数，输出动作分布；用 PPO 训练 |
| 一次运行的输出 | 一个形态 $m^*$ 与对应策略 $\pi$ 组成的“返回对” |
| 成功标准 | 返回对在统一评估（固定形态、确定性策略、100 个回合）中的回报达到目标 $R^*$；目标分参考目标 $R^*_1$（Base-JO 1B 的均值回报）和苛刻目标（最佳已知回报 $R_{\max}=6724$ 的 70%–90%） |
| 成本度量 | $C(R^*)=C_{\mathrm{run}}\times N(R^*)$，$N=1/\hat p(R^*)$，$\hat p$ 为 5 个种子中成功的比例 |

成功标准值得强调：共设计是优化问题，论文认为目标应是找到最高性能的解，所以除了“复现 Base-JO 1B 的平均水平”这个参考目标，还设置了以最佳已知回报为基准的苛刻目标，并报告 70% 到 90% 五个水平上的成功次数与成本，避免结论依赖单一目标。

### 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法的缺口有两层。第一层是单次运行的预算：Base-JO 一次运行训练 1B 环境步，论文追问为什么需要这么大预算，答案指向策略输入——形态参数以物理单位拼接到状态后面，数值区间窄、相对状态变化小，策略几乎不区分形态，实际上学成一个对所有形态都稳健的单一行为，类似域随机化。第二层是运行间的差异：联合方法用当前共享策略的回报 $J(\theta;m)$ 代替真实价值 $F(m)$ 来给形态排序，这个替代目标在策略尚未适应各形态时会产生偏差；论文把 $F(m)-J(\theta;m)$ 称为替代间隙，并指出只有间隙在形态间不均匀的部分才会扭曲形态更新，而这种不均匀来自各形态上策略相对进度的差异。

**前作/既有路线及其局限**

- 双层方法（如 CMA-ES + DRL 内循环、Coadapt、CoSIL）：为每个候选形态训练策略，比较接近真实目标 $F$，但内层训练使每次评估昂贵；加速策略（缩短训练、复用数据、用 critic 或比较器估计）以估计精度换成本，且仍保留嵌套结构。
- 联合方法（Base-JO、Ha 的方法、Transform2Act 等）：去掉内层训练，形态与策略同步更新，单次运行更便宜，但形态由替代目标 $J(\theta;m)$ 排序；论文指出这些方法降低的是一次运行的成本，没有把“需要重跑多少次”计入成本。
- 共享策略作为替代评估器：已有工作观察到策略可能忽略拼接的输入、共享权重会扭曲候选排序、进化共设计中控制器适应速度差异会偏置选择；但论文认为此前没有把这种偏差形式化到间接联合优化的 score-function 更新上，也没有把“易控性”与“价值”分开测量。
- 运行间差异的度量：DRL 文献把种子差异当作统计不确定性，随机搜索文献用重启策略和期望运行时间衡量，但论文称 DRL 共设计方法此前没有用这种度量比较过。

> **缺口一句话**
>
> 联合共设计省掉了嵌套训练，却让形态由当前共享策略的替代回报排序；当各形态上策略的相对进度不同，替代间隙不均匀，排序会被扭曲，而现有工作既没有把重跑次数计入成本，也没有针对这种扭曲做修正。

### 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的改动逻辑是：既然均匀的替代间隙需要知道每个形态的真实价值 $F$（那等于回到双层方法的成本），就不可能直接消除不均匀性，只能减少它。于是它不改变联合结构，而是在 Base-JO 中“相对进度差异产生或作用于形态更新”的设计选择上动手：初始化、采样、策略共享和更新规则。同时，它先解决策略输入问题，因为其他所有处方都预设策略能区分并适应单个形态。

> **改动逻辑**
>
> 把成本拆成 $C_{\mathrm{run}}\times N$ 后，两个因子各有对应的病灶：单次预算大，是因为策略输入让策略学成一个通用行为；期望重跑次数高，是因为替代间隙不均匀让搜索偏向“容易适应”而非“价值高”的形态。前者用输入归一化加更大的形态分布学习率解决，后者用五个处方分别针对采样频率差异和易控性差异。

> **借力点与代价**
>
> 借力点是 Base-JO 的联合结构本身：不需要可微仿真器，只需要回合回报，因此处方可以插在现有流程里。代价是：处方依赖彼此（输入归一化是前提），且每个处方都只减少而不消除不均匀性；CwP 让每个分量只拿到自己分量的回合，慢权重再分配让分量只能通过持续多轮的回报赤字失去份额，这些都会改变搜索动态。

> **适用边界**
>
> 论文的论证和实验都限定在拓扑固定、只优化连续形态参数的设定，以及 Walker2d 这一个平面运动任务、仿真环境、每个方法 5 个种子。替代间隙本身没有被测量，处方是否在其他任务、其他形态空间或其他预算下同样有效，材料没有提供证据。

### 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

PA-JO 保留 Base-JO 的联合结构：一个形态分布（高斯混合模型）加形态条件策略，用 score-function 估计更新形态分布。它修改五个设计选择，并增加一个最终退火阶段。下面先给输入输出，再按运行顺序给步骤、公式和贯穿例子。

*PA-JO 的输入与输出*

| 项目 | 内容 |
| --- | --- |
| 输入 | 形态盒 $(c,l)$；预热长度 $T_{\mathrm{w}}$；评估形态数 $N_{\mathrm{e}}$；预算 $C_{\max}$；分量数 $K$；学习率 $\eta_\phi$、$\eta_w$、$\lambda_{\mathrm{PPO}}$；移除阈值 $\alpha_{\min}$ |
| 输出 | 剩余分量 $k^*$ 的中位形态 $m^*=c+l\odot\tanh(\mu_{k^*})$ 与该分量的策略 $\pi_{\theta_{k^*}}$ |
| 关键超参（表 3） | $K=5$，$\eta_\phi=0.01$，$\eta_w=0.03$，$\alpha_{\min}=1/32$，$C_{\max}=100$M 步，$N_{\mathrm{e}}=8192$，选速度前 30% |

**PA-JO 一次运行的五个阶段**

1. **预热与预热评估**：在从 $\mathcal{M}$ 均匀采样的形态上用 PPO 训练共享策略 $\pi_{\theta_{\mathrm{w}}}$ 共 $T_{\mathrm{w}}$ 步（表 3 为 $1.0027\times 10^7$ 步）。然后在 $N_{\mathrm{e}}=8192$ 个 Sobol 序列形态上，用确定性动作各跑 2 个回合，按公式 (19) 记录每个形态的前进速度 $v(m)$。
2. **进度感知初始化（PA-Init）**：保留速度在前 30% 的形态，在归一化坐标 $z=\tfrac12(\tilde m+1)$ 上用最大似然拟合 $K=5$ 个全协方差高斯，取各分量均值与边缘标准差，丢弃拟合权重，每个分量初始权重 $1/K$。再用公式 (20) 把均值和标准差变换到 tanh 压缩高斯的潜变量坐标，均值裁剪到每个区间的中央 98%。
3. **协同优化：采样与策略更新**：每轮重置 16 个并行环境，按权重 $\alpha_k$ 分配环境给各分量。每个分量用镜像采样 $u^{\pm}=\mu_k\pm\sigma_k\odot\varepsilon$，经 $m^{\pm}=c+l\odot\tanh(u^{\pm})$ 映射到盒内；用该分量自己的策略 $\pi_{\theta_k}$ 跑回合，用 PPO 更新策略。只有“合格对”的回合进入形态更新：一对镜像样本在轮次开始时若还能容纳两个完整回合（起始步早于 $4096-2H=2896$）才合格。
4. **协同优化：形态分布更新与分量移除**：对每个有足够合格回合（至少 10 个）的分量，把回合回报换成中心化秩 $r_i$，按公式 (25) 计算梯度并用 Adam 更新 $\phi_k=(\mu_k,\log\sigma_k)$。同时按公式 (23) 用各分量平均回报与全体平均回报的标准化差更新 logits $\ell_k$，得到权重 $\alpha_k$；当 $\alpha_k\le 1/32$ 时移除该分量并冻结其策略与分布。
5. **最终退火**：当只剩一个分量 $k^*$ 时，从该轮起把 PPO 学习率与形态分布学习率乘以 $f_t=\operatorname{clip}((C_{\max}-C_t)/(C_{\max}-C_{t_0}),0,1)$，随预算耗尽线性降到 0，保护最后返回的 $(m^*,\pi_{\theta_{k^*}})$。这替代了 Base-JO 固定形态只训练策略的微调阶段。

**公式**

```text
$\Delta_\theta(m):=F(m)-J(\theta;m)\ge 0$；$\hat g_J=\hat g_F-e$，$e:=\frac1n\sum_i s_\phi(m_i)\,\delta_{\theta,\phi}(m_i)$
```

**白话：**白话解释：$\Delta_\theta(m)$ 是替代间隙，即形态的真实价值 $F(m)$ 减去当前策略在该形态上的回报 $J(\theta;m)$，策略最优时为零。用当前策略回报估计的形态梯度 $\hat g_J$ 与用真实价值估计的梯度 $\hat g_F$ 之差是 $e$，它只取决于间隙偏离其均值的那部分 $\delta_{\theta,\phi}$ 与 score 的乘积；间隙若在所有形态上相同，$e=0$，更新方向不变。

**公式**

```text
$q_t(m):=1-\frac{\Delta_{\theta_t}(m)}{\Delta_{\theta_0}(m)}$
```

**白话：**白话解释：$q_t(m)$ 是相对进度，即策略从初始到第 $t$ 步在形态 $m$ 上闭合了初始间隙的多大比例。若所有形态的 $q_t$ 相同，替代回报就是初始回报与真实价值的线性混合，更新方向随 $q$ 增大从初始策略的梯度移向真实梯度；若各形态 $q_t$ 不同，间隙就不均匀，排序可能被反转。

**公式**

```text
$\tilde m=(m-c)\oslash l$；$m=c+l\odot\tanh(u)$；$\hat g_k=\frac1n\sum_i\frac{r_i}{\hat\sigma_r}\nabla_{\phi_k}\log p_{\phi_k}(m_i)$
```

**白话：**白话解释：第一式把形态参数按区间映射到 $[-1,1]$，让策略能区分形态；第二式用 tanh 把潜变量 $u$ 双射到盒内部，避免裁剪把大量样本堆到边界；第三式用中心化秩 $r_i$ 代替标准化回报，单个回报的大小不再直接缩放它对更新的贡献，但 score 仍会缩放。

> **贯穿例子：一个镜像样本对如何推动分量均值**
>
> 设某分量当前均值 $\mu_k$ 对应一个中等大小的躯干和腿长。镜像采样抽到 $\varepsilon$，得到 $u^+=\mu_k+\sigma_k\odot\varepsilon$ 和 $u^-=\mu_k-\sigma_k\odot\varepsilon$，经 tanh 映射为两个形态 $m^+$ 和 $m^-$，它们关于均值对称。两个形态各跑一个完整回合，得到回报 $R^+$ 和 $R^-$。若 $R^+$ 在整批中排第 12、$R^-$ 排第 4（共 16 个），中心化秩 $r^+$ 为正、$r^-$ 为负，公式 (27) 中这一对对均值的贡献是 $(A^+-A^-)\varepsilon\oslash\sigma_k$，方向指向 $m^+$ 一侧；若两者排名接近，这一对的贡献就小。对 log 标准差，这一对贡献的是 $(A^++A^-)(\varepsilon\odot\varepsilon-\mathbf 1)$，是求和而非求差，所以镜像采样不能抵消对标准差的系统性影响。

### 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验在 Walker2d-v5 上进行，每个方法用种子 41–45 共 5 次运行。返回对统一评估：固定形态、确定性策略、100 个回合。基线包括基本双层方法 Bilevel 1B、两个加速双层方法 Coadapt 与 CoSIL、以及 Base-JO 的 1B 版本和三个 100M 变体（raw、norm.、matched）。成本按 $C(R^*)=C_{\mathrm{run}}\times N(R^*)$ 计算，$N=1/\hat p$。

*表 5：返回对在统一评估中的表现（5 个种子）*

| 方法 | 回报（均值±标准差） | 最低种子 | 前进奖励 | 控制代价 | 完整回合比例 |
| --- | --- | --- | --- | --- | --- |
| PA-JO | $5950\pm 621$ | 5094 | 5354 | 2.41 | 98% |
| Base-JO (raw), 100M | $2660\pm 179$ | 2422 | 2064 | 2.84 | 98% |
| Base-JO (norm.), 100M | $3274\pm 550$ | 2655 | 2679 | 3.10 | 98% |
| Base-JO (matched), 100M | $4812\pm 671$ | 3870 | 4216 | 2.98 | 99% |
| Coadapt | $4315\pm 659$ | 3535 | 3754 | 2.43 | 76% |
| CoSIL | $3994\pm 1516$ | 2059 | 3417 | 2.71 | 81% |
| Base-JO 1B | $4030\pm 1337$ | 2764 | 3473 | 3.14 | 82% |
| Bilevel 1B | $2859\pm 513$ | 2360 | 2284 | 2.43 | 93% |

*表 6：达到目标 $R^*_1=4030$ 与 $R^*_2=5043$ 的期望成本*

| 方法 | 单次步数(1M) | 单次时间(h) | $R^*_1$ 成功 | $R^*_1$ 成本(步) | $R^*_1$ 成本(h) | $R^*_2$ 成功 | $R^*_2$ 成本(步) | $R^*_2$ 成本(h) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PA-JO | 117 | 12.0 | 5/5 | 117 | 12.0 | 5/5 | 117 | 12.0 |
| Base-JO (raw), 100M | 100 | 10.6 | 0/5 | – | – | 0/5 | – | – |
| Base-JO (norm.), 100M | 100 | 10.8 | 1/5 | 500 | 53.9 | 0/5 | – | – |
| Base-JO (matched), 100M | 100 | 10.7 | 4/5 | 125 | 13.4 | 2/5 | 250 | 26.7 |
| Coadapt | 3.8 | 5.6 | 3/5 | 6.3 | 9.4 | 1/5 | 18.8 | 28.1 |
| CoSIL | 2.8 | 4.3 | 2/5 | 7.0 | 10.8 | 1/5 | 14.1 | 21.6 |
| Base-JO 1B | 1000 | 110.2 | 2/5 | 2500 | 275.6 | 1/5 | 5000 | 551.2 |
| Bilevel 1B | 1002 | 114.6 | 0/5 | – | – | 0/5 | – | – |

读数字：在参考目标 $R^*_1$ 上，PA-JO 的期望成本是 $1.17\times 10^8$ 步，Base-JO 1B 是 $2.5\times 10^9$ 步，步数比 21、时间比 23；但 Coadapt 和 CoSIL 在这个目标上无论步数还是时间都比 PA-JO 便宜。在苛刻目标 $R^*_2$（最佳已知回报的 75%）上，PA-JO 五次运行全部成功，成本仍为 $1.17\times 10^8$ 步和 12.0 h；其他达到该目标的方法至少有一次成功，但成本至少翻倍，对 Base-JO 1B 的步数比升到 43（95% 下界 12）。在 70% 到 90% 五个水平上，PA-JO 的成功次数都是最高；它的最低运行达到 75.8%，第二低 83.4%，所以 80% 时降到 4/5，85% 和 90% 时降到 3/5。按时间计，PA-JO 在 75% 及以上每个水平都是最便宜的；按环境步计，加速双层方法在它们达到的每个水平上都更便宜，因为 SAC 每步做多次梯度更新，Coadapt/CoSIL 的一步耗时约为 PA-JO 的 15 倍。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“PA-JO 在苛刻目标上成功次数最高”的结论；S2 支持“参考目标上 PA-JO 相对 Base-JO 1B 成本降约 21 倍”的结论；S3 支持“按环境步计加速双层方法更便宜、按时间计 PA-JO 在 75% 以上最便宜”的结论。

> **读数字前先看条件**
>
> 第一，每个方法只有 5 个种子，5/5 成功对应的 95% Clopper–Pearson 下界只有 0.48，1/5 成功对应的 $N$ 区间是 [1.4, 198]；第二，$R_{\max}=6724$ 是 40 次运行中的最高回报，只是最优值的下界，且由一次 PA-JO 运行达到；第三，加速双层方法的墙钟时间是估计值，论文采用了对它们有利的估计，按梯度更新次数缩放后 PA-JO 在五个水平上都最便宜；第四，PA-JO 与 Base-JO (matched) 的均值差在 Holm 校正后 $p=0.072$，75% 目标上的成本比区间包含 1，所以“处方带来的剩余优势”在 5 个种子下没有被统计确立。

### 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **去掉输入归一化（w/o input normalization）** ｜ 状态：已报告
  - 设置：策略输入改为物理单位形态参数与未归一化状态，其余同 PA-JO；种子 42–44，与同种子 PA-JO 比较最终回报
  - 结果：最终回报在每个种子都下降，平均下降 1146（$p=0.056$）
  - 判断：输入归一化是其他处方的前提：原始输入下策略几乎不区分形态，无法逐个适应
- **去掉 tanh 压缩高斯（w/o TsG）** ｜ 状态：已报告
  - 设置：高斯分量样本裁剪到盒内，score 在未裁剪样本上计算，如 Base-JO；测量前 $5\times 10^6$ 步内至少一个参数距边界 2% 区间宽的回合比例
  - 结果：该比例 37.6%–41.1%，PA-JO 低于 1%（$p=0.001$）；均值三个坐标到达边界的首次步数 11.4–17.3M 对 21.1–69.2M（$p=0.123$）
  - 判断：裁剪让样本早期集中在边界；边界本身无害，过早到达边界有害，但到达时间的差异不显著
- **去掉分量级策略（w/o CwP）** ｜ 状态：已报告
  - 设置：所有分量共享一个策略，保留慢权重再分配与移除；测量其他分量均值步进方向与指向领先分量方向的余弦
  - 结果：余弦 0.109–0.374 对 $-0.089$–0.182（$p=0.001$）；首次移除前其他分量与领先分量的距离增长 5%–16% 对 31%–47%（$p=0.012$）
  - 判断：共享策略把其他分量拉向领先分量，CwP 减少这种干扰、让分量保持分散
- **去掉秩更新与镜像采样（w/o rank-based update）** ｜ 状态：已报告
  - 设置：独立采样加标准化回报，如 Base-JO；测量去掉含最低回报回合的样本对后均值梯度估计的余弦
  - 结果：余弦 0.727–0.802 对 0.915–0.933（$p=0.011$）；方向反转比例 1.0%–3.2% 对至多 0.2%（$p=0.083$）；在 PA-JO 的镜像样本上用标准化回报也低于秩（$p=0.018$）
  - 判断：秩更新限制单个低回报回合对更新的影响，且效果归因于秩而非镜像采样
- **去掉 PA-Init（w/o PA-Init）** ｜ 状态：已报告
  - 设置：分量拟合到预热评估中较慢的 70%，即 PA-Init 所用集合的补集；测量初始分量的预热速度百分位与全程监控回报
  - 结果：初始分量位于第 39–47 百分位对第 71–80 百分位；全程监控回报平均低 891（$p=0.038$）；运行均值在 $4.2\times 10^7$ 步内达到 5500 的运行数为 1/3 对 3/3
  - 判断：从慢形态起步拖慢协同优化，但最终解的区域并未被限制在慢形态
- **替代间隙本身的测量** ｜ 状态：未报告
  - 设置：测量每个采样形态的真实价值 $F(m)$ 以直接计算 $\Delta_\theta(m)$
  - 结果：论文明确说明未测量，因为需要为每个采样形态单独训练策略，成本等于双层方法
  - 判断：消融测量的是扭曲的“签名”而非间隙本身，不能量化每个扭曲的成本
- **最终退火阶段的单独消融** ｜ 状态：未报告
  - 设置：去掉最终退火、保留其他处方
  - 结果：材料中的消融表（表 8）只列出五个处方，没有退火的单独消融
  - 判断：退火的作用只有设计动机（PPO 训练延长可能崩溃），没有单独实验证据

分析段落：消融的结论要分两层读。第一层是“签名”：去掉每个处方后，它所针对的扭曲签名重新出现——裁剪导致的边界集中、共享策略导致的向领先分量靠拢、单个低回报回合对更新方向的影响、从慢形态起步导致的监控回报下降。这些签名与处方作用于其目标的说法一致。第二层是“必要性”：论文明确说，在 PA-JO 内部，达到参考目标 $R^*_1$ 不依赖任何单个处方，15 次消融运行（每个去掉一个处方）全部超过 $R^*_1$，最低 4359。也就是说，处方的作用体现在苛刻目标上的成功次数和搜索动态，而不是参考目标的可达性。此外，消融只测签名不测间隙，且每个变体只有 3 个种子，$p$ 值仅为指示性。

**论文自述局限**

- 替代间隙本身没有被测量，因为为每个采样形态估计 $F(m)$ 的成本等于双层方法；处方只减少不均匀性而不消除它，每个扭曲的成本和剩余不均匀性都没有量化。
- 最佳已知回报 $R_{\max}$ 只是最优值的下界，且由一次 PA-JO 运行达到。
- 加速双层方法的墙钟时间是估计值，论文采用了对它们有利的估计。
- 结果只基于一个仿真中的平面运动任务（Walker2d）和每个方法 5 个种子，需要更多任务和种子来确定可推广程度。
- 5 个种子对成功概率和标准差的估计都很粗；PA-JO 与 Base-JO (matched) 的均值差在多重比较校正后不显著（$p=0.072$），75% 目标上的成本比区间包含 1。
- 均值回报与种子间离散度对期望运行次数下降的贡献没有被分开。
- 易控性—价值图只基于一个预热种子和 20 到 40 个形态，速度相对预热回报的优势没有被统计确立。

### 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 共设计的实际成本应计为单次运行预算乘以期望运行次数；在 Walker2d 上，Base-JO 1B 达到参考目标 $R^*_1$ 的期望成本是 $2.5\times 10^9$ 步，PA-JO 是 $1.17\times 10^8$ 步。
- Base-JO 的大预算可追溯到策略输入：物理单位形态参数几乎不被策略使用；输入归一化加更大的形态分布学习率使 Base-JO 100M 在 4/5 运行中超过 $R^*_1$，成本约为原来的二十分之一。
- 在苛刻目标上，PA-JO 五次运行全部达到最佳已知回报的 75%，其他方法至多 2/5；在 70%–90% 五个水平上 PA-JO 成功次数最高；按时间计 PA-JO 在 75% 及以上最便宜，按环境步计加速双层方法在它们达到的水平上更便宜。
- 预热回报主要按存活排序，形态价值与前进速度相关，与预热回报的相关性未被分辨；PA-JO 五次运行返回的形态在预热回报中都位于下半区。
- 消融中每个处方去掉后，其针对的扭曲签名重新出现；但达到参考目标不依赖任何单个处方。

**结论成立的条件**

- 拓扑固定、只优化连续形态参数的盒状形态空间；策略为 PPO 训练的形态条件网络。
- Walker2d-v5 仿真任务，回合截断在 600 步，每个方法 5 个种子（41–45）。
- 成本比较在测试的预算下成立（PA-JO 与 Base-JO 100M 为 100M 步，Base-JO 1B 与 Bilevel 1B 为 1B 步），论文明确说 $C$ 不预测其他预算下的成本。
- 苛刻目标以 40 次运行中的最高回报 $R_{\max}=6724$ 为基准，它是下界而非已知最优。
- 墙钟时间结论依赖对加速双层方法运行时间的估计方式；按梯度更新次数缩放后，PA-JO 在五个水平上都最便宜。

**仍不确定或未覆盖的部分**

- 替代间隙本身未被测量，各处方减少的不均匀性有多少、剩余多少，材料没有提供。
- PA-JO 相对 Base-JO (matched) 的剩余优势在 5 个种子下未被统计确立（校正后 $p=0.072$，75% 目标成本比区间含 1）。
- 最终退火阶段没有单独消融。
- 易控性—价值图只基于一个预热种子和 20–40 个形态，速度优于预热回报的说法未被统计确立。
- 其他任务、其他形态空间、真实机器人上的表现，材料没有提供；需与其他篇的证据对照后再比较。

> **带走一句话**
>
> 把共设计的成本写成“单次预算 × 期望重跑次数”后，联合方法的问题从“一次跑多久”变成“为什么不同种子跑出不同结果”；PA-JO 的答案是让策略真正区分形态，并减少各形态上策略相对进度差异对形态更新的扭曲，但它在苛刻目标上的优势建立在 5 个种子和单一仿真任务之上。

### 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §7.3 表 7 及正文“Demanding targets”段 — “PA-JO had the highest success count at every level from 70% to 90% of the best-known return $R_{\max}$.” 支持：PA-JO 在 70%–90% 五个苛刻目标水平上成功次数最高。
- **[S2]** §7.3 正文“Cost.”段 — “At $R^{\ast}_{1}$ , a desired solution cost an estimated $1.17\times 10^{8}$ steps with PA-JO and $2.5\times 10^{9}$ steps with Base-JO 1B, a ratio of 21 in steps and 23 in time.” 支持：参考目标上 PA-JO 相对 Base-JO 1B 的期望成本比约为 21（步数）和 23（时间）。
- **[S3]** §7.3 正文“Demanding targets.”段 — “In environment steps, the accelerated bilevel methods were cheaper at every level that they reached: at $R^{\ast}_{2}$ , CoSIL required an estimated $1.41\times 10^{7}$ steps and Coadapt $1.88\times 10^{7}$ , against $1.17\times 10^{8}$ for PA-JO.” 支持：按环境步计，加速双层方法在它们达到的水平上比 PA-JO 便宜。
- **[S4]** 摘要第 1 段 — “The practical cost is therefore the budget of one run multiplied by the expected number of runs, yet prior work has mainly reduced the former and has not counted the latter.” 支持：论文的核心成本定义与前作缺口：此前工作主要降低单次运行预算，没有计入期望运行次数。
- **[S5]** §4.1 公式 (11) 后正文 — “Since $\mathbb{E}_{p_{\phi}}[s_{\phi}]=0$ , the right-hand side is the covariance between the score and the gap under $p_{\phi}$ .” 支持：只有替代间隙在形态间不均匀的部分才扭曲形态更新，均匀间隙不改变更新。
- **[S6]** §4.2 公式 (16) 后正文 — “When the relative progress differs across morphologies, a morphology of lower value on which the policy has progressed further can attain a higher return than one of higher value, and the distortions in (11) and (14) persist in general.” 支持：相对进度差异导致替代间隙不均匀，可能反转形态排序。
- **[S7]** §7.1 正文第 3 段 — “With raw input, the self-input gain was $7\pm 6$ (mean $\pm$ standard error over the 16 test morphologies), and the own input gave the highest return for none of the 16.” 支持：物理单位形态输入下策略几乎不使用形态输入。
- **[S8]** §7.1 正文第 3 段 — “Min–max scaling raised the gain to $459\pm 36$ , and state normalization to $553\pm 37$ .” 支持：输入归一化恢复了策略对形态的区分与适应。
- **[S9]** §7.3 正文“Input normalization as a source of the gain.”段 — “Four of the five runs of Base-JO (matched) exceeded $R^{\ast}_{1}$ , for an estimated cost of $1.25\times 10^{8}$ steps, close to the $1.17\times 10^{8}$ of PA-JO and one twentieth of that of Base-JO 1B” 支持：输入归一化加更大学习率使 Base-JO 100M 以约二十分之一的成本达到参考目标。
- **[S10]** §7.3 正文“Remaining difference.”段 — “PA-JO exceeded Base-JO (matched) in every seed, by 1138 on average (95% bootstrap interval 427 to 1855; Welch $p=0.024$ uncorrected, $p=0.072$ corrected).” 支持：PA-JO 相对 Base-JO (matched) 的剩余优势在多重比较校正后不显著。
- **[S11]** §7.2 正文“Signals and value.”段 — “Over the 20 morphologies, the Spearman correlation with $\hat{F}(m)$ was $+0.48$ (bootstrap 95% interval $[+0.07,+0.76]$ ) for speed, $+0.11$ ( $[-0.38,+0.61]$ ) for the warm-up return, and $-0.18$ ( $[-0.61,+0.36]$ ) for the episode length, which measures survival (Fig. 3).” 支持：形态价值与前进速度相关，与预热回报的相关性未被分辨。
- **[S12]** §7.2 正文“Warm-up return and survival.”段 — “The two morphologies of highest value, $\hat{F}(m)=3465$ and $3007$ , belonged to the fall–fast stratum, with warm-up returns at the 12th and 7th percentiles of the warm-up evaluation; the highest value in the survive–fast stratum was 2533.” 支持：预热回报按存活排序，会低估高价值但预热时摔倒的形态。
- **[S13]** §7.4 正文“Input normalization.”段 — “Without input normalization, the final return fell in every seed, by 1146 on average ( $p=0.056$ ).” 支持：消融：去掉输入归一化后最终回报在每个种子都下降。
- **[S14]** §7.4 正文“TsG.”段 — “In the first $5\times 10^{6}$ steps, 38% to 41% of the episodes of w/o TsG had a coordinate within $0.02$ of the interval width from a face, against less than 1% for PA-JO ( $p=0.001$ ).” 支持：消融：去掉 tanh 压缩高斯后裁剪使样本早期集中在边界。
- **[S15]** §7.4 正文“CwP.”段 — “The cosine between the steps of the other component means and the direction to the leading mean was $0.11$ , $0.37$ , and $0.31$ without CwP, against $-0.09$ , $0.18$ , and $0.13$ with it ( $p=0.001$ ).” 支持：消融：共享策略把其他分量拉向领先分量，CwP 减少这种干扰。
- **[S16]** §7.4 正文“Rank-based update.”段 — “The mean cosine was $0.73$ to $0.80$ without ranks and $0.92$ to $0.93$ with them ( $p=0.011$ ), and the direction reversed in 1.0% to 3.2% of the cases without ranks and in at most 0.2% with them ( $p=0.083$ ).” 支持：消融：秩更新限制单个低回报回合对更新方向的影响。
- **[S17]** §7.4 正文“PA-Init.”段 — “The monitoring return averaged over the run was lower in every seed, by 891 on average ( $p=0.038$ ), and its running mean reached 5500 within $4.2\times 10^{7}$ steps in all three runs of PA-JO but in only one run of the variant.” 支持：消融：从慢形态起步拖慢协同优化。
- **[S18]** §7.3 正文“Input normalization as a source of the gain.”段 — “Within PA-JO, reaching $R^{\ast}_{1}$ did not depend on any single prescription either: all 15 runs of the ablation (Section 7.4), each with one prescription undone, exceeded this target, the lowest at 4359.” 支持：达到参考目标不依赖任何单个处方。
- **[S19]** §7.4 正文“Scope and limits.”段 — “The ablation measures signatures of the distortions, not the surrogate gap itself.” 支持：消融只测扭曲签名，不测替代间隙本身。
- **[S20]** §6.3 正文“Uncertainty.”段 — “Five seeds resolve $\hat{p}$ coarsely: five successes in five runs leave a 95% Clopper–Pearson lower bound of $0.48$ on the success probability.” 支持：5 个种子对成功概率的估计很粗，是读结果的重要条件。
- **[S21]** §8 结论第 4 段 — “The results rest on one planar locomotion task in simulation and on five seeds per method, so further tasks and seeds are needed to establish how far they carry over.” 支持：论文自述局限：单一仿真任务与 5 个种子。
- **[S22]** §6.3 正文“Cost of a desired solution.”段 — “The compared methods set their schedules by the total budget, so $C$ holds for the budgets tested and does not predict the cost under other budgets.” 支持：成本结论只在测试的预算下成立。
- **[S23]** §5.1 正文“Final annealing.”段 — “The performance of PPO can collapse when training is prolonged [14], and nonstationarity, which the moving morphology distribution adds, aggravates this collapse [42]; the decay protects the pair that a run returns at its last iteration” 支持：最终退火的设计动机，但材料没有给出其单独消融。
- **[S24]** §7.3 正文“Demanding targets.”段 — “At demanding targets, the advantage of PA-JO therefore lies in the share of runs that succeed and not in the cost of one run.” 支持：PA-JO 在苛刻目标上的优势来自成功比例而非单次运行成本。

**论文自述局限**

- 替代间隙本身没有被测量，因为为每个采样形态估计 $F(m)$ 的成本等于双层方法；处方只减少不均匀性而不消除它，每个扭曲的成本和剩余不均匀性都没有量化。
- 最佳已知回报 $R_{\max}$ 只是最优值的下界，且由一次 PA-JO 运行达到。
- 加速双层方法的墙钟时间是估计值，论文采用了对它们有利的估计。
- 结果只基于一个仿真中的平面运动任务（Walker2d）和每个方法 5 个种子，需要更多任务和种子来确定可推广程度。
- 5 个种子对成功概率和标准差的估计都很粗；PA-JO 与 Base-JO (matched) 的均值差在多重比较校正后不显著（$p=0.072$），75% 目标上的成本比区间包含 1。
- 均值回报与种子间离散度对期望运行次数下降的贡献没有被分开。
- 易控性—价值图只基于一个预热种子和 20 到 40 个形态，速度相对预热回报的优势没有被统计确立。

**建议后续验证**

- 在更多任务（不同机器人拓扑、三维运动、真实机器人）上重复 PA-JO 与基线的比较，检验处方是否跨任务成立。
- 增加种子数（例如 10–20 个）以收窄成功概率与期望运行次数的区间，并检验 PA-JO 相对 Base-JO (matched) 的剩余优势是否显著。
- 对最终退火阶段做单独消融，确认其是否影响返回对的质量。
- 在多个预算（如 50M、200M 步）下评估成本，检验 $C$ 的结论是否依赖预算设定。
- 用近似方法估计部分采样形态的真实价值，直接测量替代间隙的不均匀性，以量化各处方减少的扭曲量。
- 在更多预热种子上重复易控性—价值图，检验速度优于预热回报的结论。
- 统一墙钟时间的测量方式（同一机器、同一负载），或同时报告按梯度更新次数缩放的成本，以消除加速双层方法时间估计的不确定性。


#### 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46706/fig-01.png)

*图 1：Figure 1: Schematic of the cost of a desired solution and what drives its two factors. Top: the cost $C$ is the budget of one run multiplied by the expected number of runs until one reaches the required level. (i) Given morphology parameters in physical units, the policy hardly distinguishes morphologies and learns one behavior for all; scaled parameters let it adapt to each. (ii) The surrogate gap $\Delta_{i}=F(m_{i})-J(\theta;m_{i})$ . (a) A uniform gap leaves the ranking of morphologies unchanged. (b) When the relative progress of the policy differs across morphologies, the gap becomes non-uniform and can reverse the ranking: $m_{1}$ is better under $F$ , but $m_{2}$ appears better under $J(\theta;\cdot)$ . ｜ 出处：https://arxiv.org/html/2612.46706v1/cost_overview.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.46706/fig-02.png)

*图 2：Figure 2: Overview of PA-JO. The five stages are grouped into four panels, and each color denotes one of the $K$ mixture components. (1) The warm-up trains a shared policy on random morphologies, and the warm-up evaluation measures the forward speed $v$ over the morphology space $\mathcal{M}$ (squares). (2) PA-Init fits the components (ellipses) to the fastest morphologies. (3) Co-optimization applies the prescriptions at three places. Boundary of $\mathcal{M}$ : the TsG maps every latent sample $u$ into the box, whereas clipping maps all samples beyond a face to one value. Between components: each component has its own policy and is removed when its weight $\alpha_{k}$ falls to $\alpha_{\min}$ . Within a component: the latent samples $u^{\pm}$ form pairs that are symmetric about the mean, and the returns enter the update through their centered ranks $r_{i}$ . (4) Final annealing multiplies the learning rates of the policy and of the remaining component by a factor $f_{t}$ that decreases to zero. The drawing is schematic: the curves, the points, and the morphologies and poses of the robots are illustrative and show no experimental results. ｜ 出处：https://arxiv.org/html/2612.46706v1/pipeline_v2.png*

---

## 综合判断

五篇工作共同显示：在具身策略中，把“策略看到什么、收到什么更新信号、用什么先验约束、按什么协议评估”当作可独立设计的环节，往往比改动策略主干更能定位收益与失效来源。A 在不改 VLA 架构的前提下，把视觉指令的时机、形状、格式与视角覆盖作为实验变量，发现 live 信号大幅优于 static 信号、0.5 s 以内延迟最多降 3 个百分点，而 5 s 以上延迟使 live 训练策略低于 static；C 在不改 VLM 编码器、不加测试时裁判的前提下，把改动集中在 Action-Expert LoRA 的更新信号上，用分歧切分、能力门控速度锚定与极锥双 QP 在 GR00T-3B 四代上实现从 61.25% 到 73.33% 的单调上升；D 不改 PPO 算法，而把等变 RFF 提升与闭式 Koopman 近似放在表示层，使 push door 镜像任务成功率从非等变方法的接近 0 提升到 84.04±2.82；E 保留 Base-JO 联合结构，只改输入归一化、初始化、采样、策略共享与更新规则，在 Walker2d 参考目标上把期望成本降到 Base-JO 1B 的约 1/21（步数）。这些结论各自在特定任务、机器人或评估设定下成立，不能互相替代。

关键差异在于机制、约束与代价的组合方式不同。A 的代价是每个条件单独微调，设计空间扫描主要在 π0.5 上完成，且仿真延迟实验用真值掩码；C 的代价是离线训练比 ReST 慢 1.4–2.3×，且分歧定位依赖归档中有非零基础支持，镜像对称任务仍回退；D 的代价是 RFF 固定特征表达能力受限、单步 Koopman 预测、理论假设 i.i.d. 转移样本，且真实机器人部署为每种方法一次运行；E 的代价是实验只在一个平面运动任务、五个种子，五次全成功时成功概率的 95% 下界只有 0.48，且成本优势依赖单位（环境步数上加速双层方法更便宜，墙钟时间上 PA-JO 从 75% 目标起更便宜）。B 则把评估本身作为研究对象，显示无请求时 8 个 LLM 与人类评分的相关为 0.838–0.917，但请求使所有 8 个模型的适当性评分提升大于人类（ΔD=0.782，95% CI [0.673, 0.886]），说明固定条件下的强相关不保证偏好表达下的类人响应。从并列中能读出的判断是：这些工作各自识别了一个可独立干预的环节并给出条件性证据，但没有任何一篇能单独回答“在另一篇的设定下是否同样成立”。

### 按约束选择，而不是按名次选择

- 若目标是在不改预训练 VLA 架构的前提下提升语言指令的可操控性，且能接受每个条件单独微调的成本，可参考 A 的视觉指令设计空间：优先考虑 live 信号与保留预训练视觉分布的 overlay/blur 格式，注意其延迟结论测的是推理期容忍度而非训练期延迟，且仿真延迟实验用真值掩码。
- 若目标是评估 LLM 驱动的具身代理在社交触摸等依赖情境的决策中是否类人，可参考 B 的请求操纵与 ΔD 指标：它把“固定条件下相关”与“偏好表达下如何调整”分开测量，但结论限于日语成人样本、8 个特定版本 LLM 和书面 vignette，不能直接外推到真实机器人互动。
- 若目标是在只有二元结果、要求 1.0× 推理延迟的设定下对 VLA 做递归自改进，可参考 C 的 SOLVER：注意其分歧定位依赖归档中有非零基础支持，镜像对称任务仍回退，450M SmolVLA 上只能防崩塌、两轮内未超过 θ0，且离线训练比 ReST 慢 1.4–2.3×。
- 若目标是足式机器人运动策略的数据效率与镜像任务零样本迁移，且系统具有已知形态对称性，可参考 D 的等变 RFF 与闭式 Koopman 近似：注意 Koopman 预测主要加速早期收敛，等变提升表示本身贡献更大，且真实机器人部署为每种方法一次运行。
- 若目标是 DRL 形态-控制共设计并以期望成本衡量总代价，可参考 E 的 PA-JO：注意其成本优势依赖单位（环境步数上加速双层方法更便宜，墙钟时间上 PA-JO 从 75% 目标起更便宜），实验只在一个平面运动任务、五个种子，且 PA-JO 与 Base-JO (matched) 的差异在多重比较校正后不显著。

### 仍待回答的问题

- A 未报告训练期延迟或陈旧信号训练的消融，也未系统测量真实分割误差下的退化；视觉指令在真实任务中与语言指令的互补性（Chess 中语言+视觉最好）为何未在仿真中复现，仍待回答。
- B 只使用一种请求措辞，未做请求措辞/位置/具体性的消融，未分析 LLM 生成的解释，也未检验指令微调或谄媚缓解训练能否缩小 ΔD；书面 vignette 判断是否反映真实机器人接触反应尚不清楚。
- C 未做更长递归轮次（>4 代）与真实硬件部署；镜像对称任务（libero_90:64）仍回退；450M 容量下如何超过 θ0；3-task 训练下 SOLVER 在零样本 LIBERO-PRO 上落后于 w_neg=0 和 Pos.-Only Vel. TR 的原因未明。
- D 的 Koopman 预测主要加速早期收敛，等变提升表示本身贡献更大；方法在其他机器人、任务或超参下的表现未验证；真实机器人部署为每种方法一次遥操作运行，统计显著性未知。
- E 未直接测量代理间隙本身，消融测量的是扭曲的“签名”而非间隙量级；实验只在一个平面运动任务、五个种子，可迁移性待确认；成本 C 只对测试的预算成立，其他预算下的成本未预测。

---

> 本文由「研究方向雷达」同方向串讲模式生成：每篇保留完整主线，比较只基于同一问题结构，不画无证据的继承箭头，不排统一榜。
