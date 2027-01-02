# Cross-solver multibody modelling and verification with language-model agents

> 单篇精读 · SINGLE

**核心主张：**用只读语义目录与四阶段闭环，让语言模型代理跨五种求解器建模、转换并验证多体模型。

- 作者：Zhilu Qi、Zhiwen Xiao、Gexue Ren
- 机构：未注明
- 发布时间：2027-01-01
- 来源：arXiv preprint · cs.RO
- 方向：WAM
- 任务：WAM · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.51172v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

多体系统动力学模型很少只待在一个软件里。工程实践中，同一个机构可能要在最大坐标微分代数方程引擎（如 MSC Adams、自研 DAE 求解器、Exudyn、MBDyn）、最小坐标递归引擎（如 MuJoCo）和符号网络工具（如 Simscape Multibody、Modelica）之间来回转换，用于跨团队复用，也用于在不同数学表述下做独立的验证与确认。问题在于，每个求解器都有自己的惯性约定、姿态表示、闭环规则和求解器选项，转换既繁琐又容易出错。

语言模型代理直接凭记忆写求解器输入时，常出现语法错误、约定不匹配和未经核验的动力学。论文指出，一个漏掉的负号就能在解析器不报错的情况下破坏三维运动；当目标求解器没有某个机械元件的精确等价物时，未声明的近似（如正则化切割关节或小角度衬套）会悄悄改变仿真物理。现有中性格式既不提供机器可检查的近似假设，也不给代理提供查找指引，而近期的多体语言模型研究又集中在单求解器代码生成。

这篇论文值得读的地方在于，它没有去改求解器算法，也没有让模型硬背语法，而是把建模意图与目标语法解耦：代理先查只读语义目录，再写一个求解器无关的刚体模型并做初始运动学闭合检查，然后按显式实现契约和拒绝边界向前投影，最后在 SO(3) 上交叉验证质心位置和空间姿态。它同时给出了确定性转换层的数值验证和语言模型代理的多层级评测，能看清哪些环节已经可靠、哪些仍是瓶颈。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于“语言模型代理 + 多体系统动力学”这条线，具体任务是把单求解器脚本生成推进到跨求解器建模、文件转换与验证。论文把这项工作组织成一个领域技能（multibody-backends），在标准工具调用循环里以确定性命令行算子的形式暴露求解器能力、约定变换、实现契约和姿态验证。

*任务设定：输入、输出与成功标准*

| 环节 | 内容 |
| --- | --- |
| 输入 | 建模或转换提示；只读语义目录查询；规范中间表示 mbd.text/1 的 JSON 模型 |
| 输出 | 各求解器原生输入文件 + 逐元件实现契约记录；或显式 not_convertible 拒绝；SO(3) 交叉验证结论 |
| 成功标准（转换层） | 位置与姿态利用率 u≤1，即 e_pos≤10^-4 m 且 e_rot≤10^-3 rad；IFToMM 基准满足官方判据 |
| 成功标准（代理层） | 自动检查命令执行、规范文件与契约、数值一致性三方面全部通过才算严格完成 |

评测覆盖五个异构后端：MSC Adams 2020、MuJoCo 3.3.3、Simscape R2023b、一个未出现在语言模型预训练中的自研 DAE 求解器，以及开源 Exudyn 1.14.6（与 MuJoCo 组成免许可证的 Python 交叉验证路径）。代理评测按难度分 L0 目录查找、L1 单后端运行、L2 多求解器综合、L3 运动学装配探针、L4 工业装配体五级。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，符号、顺序和坐标系约定散落在厂商手册里，单个漏掉的负号不会触发解析器错误，却会污染三维运动。第二，目标求解器缺少精确等价元件时，未声明的近似会改变仿真物理而不报警。第三，现有工作流缺少自动化的流形一致验证闭环，无法把清晰的数值诊断返回给代理。

**前作与既有路线及其局限**

- 中性交换格式（MechXML、MbsML/MbsLab、本体/SysML 表示）：能清晰分离刚体、坐标系、关节和力元，但没有机器可检查的实现契约、显式拒绝边界和面向代理的查找流程。
- Modelica MultiBody：非因果方程语言，只在单一方程编译器族内工作。
- FMI 2.0/3.0 + SSP：在端口层耦合编译好的黑盒 FMU，不翻译求解器原生的机械拓扑。
- 成对导入器（如 Chrono 的 Adams 解析器）：只桥接一种方言，没有契约类型。
- 单求解器多体语言模型研究（Exudyn/SciPy、PyChrono、Pasimodo RAG）：只针对单一求解器，没有跨求解器转换和验证。
- 模块化 CAE 代理技能：每个技能只对应单一工具（CAD、CFD、FEM、连杆综合），没有实现契约。

> **缺口一句话**
>
> 现有中性格式和单求解器语言模型工作都缺少“机器可检查的实现契约 + 显式拒绝边界 + 面向代理的查找与验证闭环”，因此无法可靠地跨异构求解器转换并核验多体模型。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“代理的输出物”和“转换的中间层”，而不是改求解器算法或让模型背语法。代理的主要输出从求解器原生脚本变成经过闭合检查的规范中间表示，背后有可查询的语义目录、显式实现契约和 SO(3) 姿态交叉验证。这样，机械建模意图与目标语法被解耦，约定变换和近似声明由确定性投影器负责，代理只负责建模意图和调用流程。

> **改动逻辑**
>
> 把易错的环节从语言模型手里拿走：惯性张量符号与排序、姿态图、闭环代数与生成树、初始速度驱动相位绑定、单边压缩耦合、世界/体固定载荷帧、求解器选项优先级、统一 SI 质心输出，全部由投影器自动完成；代理只需在规范模型上表达机构，并在 S4 读取契约和数值诊断。

> **借力点、代价与适用边界**
>
> 借力点是只读语义目录（377 个概念、1,822 条有向选项映射链接，分 exact/same_limit/calibrated/qualitative 四档）和六类运行时实现契约，让近似可被机器读取。代价是目录需要人工对照求解器文档整理并冻结，且可执行剖面目前只覆盖 60 个刚体概念。适用边界：当前只做刚体正向投影，不支持从旧原生文件反向导入；柔性体、摩擦接触和联合仿真接口只在目录中索引，不在可执行投影器内，会被显式拒绝而不是近似。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法的核心是一个四阶段闭环：S1 查询只读语义目录，S2 编写规范 mbd.text/1 JSON 模型直到初始运动学闭合通过，S3 调用带类型的正向投影器并记录契约或显式拒绝，S4 在不同求解器表述之间交叉验证质心位置和 SO(3) 姿态。下面按输入到输出展开。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| S1 目录查找 | 建模/转换提示 | 概念、选项映射与等价档位 |
| S2 规范建模 | 机构描述 | 通过初始闭合检查的 mbd.text/1 JSON |
| S3 正向投影 | 规范模型 | 原生输入文件 + 逐元件实现契约，或 not_convertible 拒绝 |
| S4 交叉验证 | 各求解器输出轨迹 | 质心位置与 SO(3) 姿态差异及通过/失败判定 |

**操作步骤**

1. **S1 查询语义目录**：代理查询只读语义联合目录，获取目标后端的概念、参数选项和等价档位（exact、same_limit、calibrated、qualitative），避免凭记忆猜语法。
2. **S2 编写规范模型并做闭合检查**：代理编写 mbd.text/1 JSON 刚体模型，预求解可接受性检查分别验证平移约束行和关节轴角偏差行，以及速度级闭合；任何违反阈值的模型在投影前被拒绝，并返回逐关节残差诊断。
3. **S3 带契约的正向投影**：对通过检查的模型，投影器生成原生求解器输入并附逐元件实现契约记录，或对不支持的构造以 not_convertible 中止并指明构造。拒绝区分求解器数学极限 [S] 与投影器当前范围 [P]。
4. **S4 SO(3) 交叉验证**：把各求解器输出映射到统一网格上的世界系质心轨迹和姿态，用三次 Hermite 插值和 atan2 测地角计算最坏情况位置与姿态差异，按固定工程容差归一化为利用率 u，u≤1 为通过。

**公式**

```text
||Φ_pos(q0,0)||_∞ ≤ ε_pos L0,  ||Φ_rot(q0,0)||_∞ ≤ ε_rot,  ||(Av0+Φ_t)_pos||_∞ ≤ ε_vel V0,  ||(Av0+Φ_t)_rot||_∞ ≤ ε_ω
```

**白话：**白话解释：在写任何原生文件之前，先检查初始位形下平移约束残差不超过 ε_pos 乘以尺度 L0，关节轴角偏差不超过 ε_rot，速度级平移闭合残差不超过 ε_vel 乘以速度尺度 V0，速度级角闭合残差不超过 ε_ω。论文取 ε_pos=ε_vel=10^-6，ε_rot=10^-6 rad，ε_ω=10^-6 rad/s。

**公式**

```text
u = max(e_pos / L_ref, e_rot / Θ_ref),  L_ref = 10^-4 m,  Θ_ref = 10^-3 rad
```

**白话：**白话解释：e_pos 是所有运动体在所有网格点上的最坏质心位置差，e_rot 是最坏 SO(3) 测地角差；分别除以固定工程容差后取较大者得到利用率 u，u≤1 即通过。论文说明这些固定绝对阈值针对 0.1–10 m 的工程机构尺度，亚毫米微机构或十米级结构需要重新缩放 L_ref。

> **贯穿例子：单边压缩缓冲器与 Bricard 闭环转动关节**
>
> 规范模型里有两个代表元件：单边压缩缓冲器 sd_bumper（spring_damper，stiffness 80，damping 2，free_length 1，branch compression_only）和 Bricard 闭环转动关节 joint_P5（ideal_joint，revolute）。投影到 MuJoCo 时，sd_bumper 得到 class=exact、target 为 spatial tendon dead-band；joint_P5 作为闭环弦边得到 class=soft、target 为 2x connect。投影到 Simscape 时，sd_bumper 得到 class=composite、target 为 Sensor+Fcn+InternalForce；joint_P5 得到 class=exact。同一个规范元件在不同后端得到不同契约，这些契约在 S4 中保持机器可读；而像 I=0 这样的不支持构造投影到 MuJoCo 会立即以 not_convertible 拒绝。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验分两层：先独立验证确定性转换层，再评测语言模型代理。转换层在 34 个基本定律、19 个组合特征运行、6 个多体装配体和 7 个 IFToMM 基准上，从每个机构一份规范文件投影到五个求解器。代理层用 DeepSeek-Flash 作为前沿参照，17 个开源权重检查点本地运行，另有 16 模型扫描和组件移除消融。

*主要结果（数字均来自材料）*

| 项目 | 结果 |
| --- | --- |
| 34 个基本定律精确契约中位质心位置差（相对 Adams） | 自研 DAE 1.51×10^-7 m（n=22）；MuJoCo 2.08×10^-9 m（n=9）；Simscape 1.87×10^-9 m（n=21） |
| Exudyn 对 Adams | 27/27 可接受定律通过，中位 2.08×10^-7 m |
| 免许可证 Exudyn–MuJoCo 路径 | 默认步长 26/27；收紧到 Δt=2×10^-5 s 后 27/27，中位 9.85×10^-8 m，最大 4.75×10^-5 m / 3.47×10^-4 rad |
| 19 个组合运行 | 16 个可接受案例在 4.2×10^-5 m 内一致；3 个运行记录 4 次预期拒绝 |
| 6 个多体装配体 | 全部 18 次跨求解器比较通过位置和姿态容差 |
| 7 个 IFToMM 基准 | 每个可接受求解器运行都满足对应官方判据 |
| DeepSeek-Flash 全技能 | L0–L2 17/17，L3 3/3，L4 3/3 |
| qwen4:35b-a3b 全技能 | L0–L2 检查率 92.4%（208/225），严格通过 5/15 共同任务；L3 0/3 |
| 16 模型扫描 | Common-49 从 41.6% 到 47.1%；预算匹配 L0–L2 Common-36 从 51.4% 到 59.0%；严格通过 6/64（+Skill）对 0/64（Bare） |

读这些数字时要注意：转换层的“通过”是在固定绝对容差 L_ref=10^-4 m、Θ_ref=10^-3 rad 下定义的，针对 0.1–10 m 工程机构尺度；IFToMM 基准的通过是满足各基准官方判据，不是所有求解器数值完全相同。代理层每个评测单元是单次运行（n=1），论文明确把 ±6 pp 以内的小差异视为解码噪声，结论只建立在大而一致的对比上。L4 的 3/3 是在允许 Python 数值辅助、55 轮上限下取得的；没有 Python 辅助时，两个多环装配体在 12–13 轮就因逐轮输出长度耗尽而终止。

> **读数字前先看条件**
>
> 转换层结果依赖求解器选项配置：双四杆和 55 体多四杆在默认设置下会失败或超时，需要逐案例的奇异穿越调参 [T] 才能完成 10 s 轨迹。代理层结果依赖轮数、每轮 token 上限和墙钟限制；+Skill 在 L3 的轮数和 token 上限略高，但预算匹配的 L0–L2 对比仍显示增益。

> **证据：**[证据 S1] [证据 S2] [证据 S3] 支持转换层在精确契约基本定律上达到亚微米中位一致性，以及免许可证 Exudyn–MuJoCo 路径在收紧步长后 27/27 通过。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **DeepSeek-Flash 移除目录（no_catalog）** ｜ 状态：已报告
  - 设置：5 个任务，40 轮上限，隐藏 377 概念目录但保留技能、文档和 CLI
  - 结果：78/81 检查；2/5 严格通过；Q15、Q17 物理轨迹正确但漏掉交叉验证命令检查；Q02 用外部 xfrc_applied 循环替代阶段同步回调而失败
  - 判断：目录对查找类任务和回调语义选择有实质作用，对建模任务的物理正确性影响较小但影响严格合规
- **DeepSeek-Flash 移除技能与目录（no_skill）** ｜ 状态：已报告
  - 设置：5 个任务，40 轮上限，隐藏工作流和目录但保留文档与 CLI
  - 结果：77/77 检查；5/5 严格通过；三个建模任务平均 29.3 轮，对比全技能的 15.3 轮
  - 判断：强工具训练模型可借文档和 CLI 迭代恢复，但轮数约翻倍
- **DeepSeek-Flash 仅 CLI（no_skill_no_docs）** ｜ 状态：已报告
  - 设置：5 个任务，40 轮上限，只留 CLI --help 和运行时错误信息
  - 结果：73/77 检查；4/5 严格通过；Q15 在 40 轮上限失败，Q17 在第 40 轮通过
  - 判断：文档和技能共同提供效率与稳定性，纯 CLI 在部分任务上触及轮数上限
- **qwen4:35b-a3b 移除目录（Q02 查找）** ｜ 状态：已报告
  - 设置：35 轮上限，匹配预算
  - 结果：9/10（90.0%）降到 3/9（33.3%，触及上限），同分母下降 66.7 pp
  - 判断：中等规模开源模型对目录的依赖远强于前沿模型
- **qwen4:35b-a3b 仅 CLI（Q12、Q15）** ｜ 状态：已报告
  - 设置：35 轮上限，匹配预算
  - 结果：Q12 从 78.6% 降到 23.1%（同分母 -53.8 pp）；Q15 从 94.1% 降到 68.8%（同分母 -25.0 pp）；均触及轮数上限
  - 判断：结构化指导对中等规模开源模型的建模任务同样关键
- **16 模型扫描中技能增益的阈值效应** ｜ 状态：已报告
  - 设置：16 个 4B–117B 开源模型，L0–L3 每级一个代表任务，Bare 对 +Skill
  - 结果：Common-49 从 41.6% 到 47.1%；预算匹配 L0–L2 Common-36 从 51.4% 到 59.0%；6/64 严格通过全部出现在 +Skill，Bare 为 0/64；未加载技能的两个模型单次运行波动 2–6 pp
  - 判断：技能增益呈阈值效应而非均匀提升，弱模型可能因读指令消耗轮数而在 L1 略降
- **参数规模与准确率的相关性分析** ｜ 状态：已报告
  - 设置：16 模型全样本线性总参数相关；10 个近期技能合规检查点的 log10 参数探索性分析
  - 结果：全样本 r_tot=-0.01（p=0.96）；合规子组 r_tot=0.028（p=0.94），r_act=0.762（p=0.010，Spearman ρ=0.578，p=0.080 不显著），r_act,solver=0.808（p=0.005）
  - 判断：总参数无信息量，活跃参数与端到端求解执行正相关，但子组分析是探索性的且非参数检验不显著
- **技能触发路由检查** ｜ 状态：已报告
  - 设置：与六个兄弟工程技能共装，18 个提示，三种路由器层级
  - 结果：初始 16 提示中词法路由 16/16，轻量和完整 LLM 路由 15/16；锐化负触发边界后 18/18
  - 判断：技能元数据中的负触发边界对避免误路由有效
- **L3 闭环装配的确定性非线性装配求解器** ｜ 状态：未报告
  - 设置：论文在讨论中建议把阻尼 Newton–Raphson 投影嵌入 S2，但未实现也未评测
  - 结果：材料未报告该实验
  - 判断：这是论文提出的未来工作，不是已验证的消融项
- **柔性体、摩擦接触与联合仿真投影器的消融** ｜ 状态：不适用
  - 设置：这些领域只在 377 概念目录中索引，不在当前可执行投影器内
  - 结果：材料未报告相关投影器实验
  - 判断：当前设定下这些组件不存在于可执行剖面，谈不上组件消融

分析段落：消融结果呈现清晰的分层。对前沿模型 DeepSeek-Flash，目录主要影响查找类任务的语义选择和严格合规，技能与文档主要影响轮数效率；即使全部隐藏，它仍能靠 CLI 迭代完成大部分任务。对中等规模开源模型 qwen4:35b-a3b，移除目录或文档导致 25–67 pp 的下降并触及轮数上限，说明结构化指导是刚需。16 模型扫描进一步显示技能增益有阈值：只有跨过多轮工具使用门槛的模型才能把技能转化为完整任务通过，且活跃参数比总参数更能预测端到端求解执行。L3 闭环装配是结构性障碍：16 个开源模型在闭环曲柄滑块探针上 0/16 通过，即使最强稠密检查点也耗尽墙钟、推理 token 或交互轮数。

**论文自述局限**

- 每个评测单元是单次运行（n=1），未加载技能的模型有 2–6 pp 解码波动，16 模型扫描的 49 个领域检查聚集在四个任务上而非 49 次独立试验。
- DeepSeek-Flash 只作为 L0–L4 的可解性见证，不是跨厂商排名。
- 所有第 5 节消融都在规范 IR CLI 内执行，不是针对零样本原生求解器语法生成。
- 可执行 mbd.text/1 剖面目前只覆盖 60 个刚体概念，不支持从旧原生文件反向导入。
- 柔性体、摩擦接触和联合仿真接口只在目录中索引，不在当前可执行投影器内，会被显式拒绝。
- 固定绝对容差 L_ref=10^-4 m、Θ_ref=10^-3 rad 针对 0.1–10 m 工程机构尺度，其他尺度需要重新缩放。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 跨求解器多体领域技能把建模、转换和验证组织成四阶段闭环，代理输出规范中间表示而非求解器原生脚本。
- 确定性转换层在精确契约基本定律上达到亚微米中位一致性，在 6 个多体装配体和 7 个 IFToMM 基准上满足位置、姿态和能量判据。
- 免许可证 Exudyn–MuJoCo 路径在收紧软切割关节尺度后 27/27 通过。
- DeepSeek-Flash 在完整技能下端到端解决 L0–L4 全部层级。
- 16 模型扫描中技能增益呈阈值效应，全部 6/64 严格通过出现在 +Skill，预算匹配 L0–L2 准确率从 51.4% 升到 59.0%。
- 中等规模开源模型在 L0–L2 已有较高物理可靠性，但 L3 闭环装配 0/16 通过。

**结论成立的条件**

- 转换层结论依赖求解器选项配置，奇异穿越基准需要逐案例调参 [T]。
- 代理层结论依赖轮数、每轮 token 上限和墙钟限制；L4 的 3/3 需要 Python 数值辅助。
- 容差结论针对 0.1–10 m 工程机构尺度。
- 消融结论在规范 IR CLI 内成立，不直接外推到零样本原生语法生成。
- 单次运行设计下，只有大而一致的对比（0/64 对 6/64、约两倍检查率差、25–57 pp 消融差）被论文作为结论依据。

**仍不确定或未覆盖的部分**

- 多随机种子、预算匹配的代理基准尚未进行。
- 把确定性非线性运动学装配求解器嵌入 S2 只是未来工作，未实现未评测。
- 柔性体、摩擦接触和联合仿真接口的带类型投影器尚未实现。
- 从旧原生文件反向导入到规范 IR 不支持。
- 活跃参数与准确率的相关性来自 10 个检查点的探索性子组分析，非参数检验不显著。
- 自研 DAE 求解器有 72 条未解析选项记录被隔离，其未文档化选项组合的行为未被覆盖。

> **带走一句话**
>
> 把易错的约定变换和近似声明交给确定性投影器与只读目录，语言模型代理就能在五种异构求解器间可靠建模和验证；但闭环空间装配仍是开源模型的结构性瓶颈，需要把运动学装配求解也下沉到确定性阶段。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.1 第 2 段 — “pairs where both solvers hold an exact contract achieve sub-micrometre median COM position parity relative to Adams” 支持：转换层在精确契约基本定律上达到亚微米中位质心位置一致性。
- **[S2]** §4.1 第 3 段 — “bringing the licence-free Exudyn–MuJoCo path to 27/27 (median $9.85\times 10^{-8}$ m, max $4.75\times 10^{-5}$ m / $3.47\times 10^{-4}$ rad)” 支持：免许可证 Exudyn–MuJoCo 路径在收紧步长后 27/27 通过。
- **[S3]** §4.1 第 4 段 — “Across all six multibody assemblies spanning 2 to 8 bodies (Fig. 3(d)), all 18 cross-solver comparisons against Adams pass both position and orientation tolerances.” 支持：6 个多体装配体的 18 次跨求解器比较全部通过位置和姿态容差。
- **[S4]** §4.1 第 5 段 — “Every admissible run satisfies the official IFToMM criterion across all five backends.” 支持：7 个 IFToMM 基准上每个可接受求解器运行都满足官方判据。
- **[S5]** §5.2 第 1 段 — “Equipped with the full skill, DeepSeek-Flash solves every tier end to end: 17/17 on L0–L2 (mean $15.6$ turns per task), 3/3 on L3 kinematic assembly probes, and 3/3 on L4 multi-loop industrial assemblies” 支持：DeepSeek-Flash 在完整技能下端到端解决 L0–L4 全部层级。
- **[S6]** §5.2 第 2 段 — “granting Python numeric assistance enabled DeepSeek-Flash to close both spatial loops and pass multi-solver $SO(3)$ verification in 43–45 turns (under the 55-turn cap)” 支持：L4 多环装配体的通过依赖 Python 数值辅助和 55 轮上限。
- **[S7]** §5.2 第 4 段 — “it averaged $15.3$ turns with both resources available and $29.3$ with both hidden” 支持：隐藏工作流和目录使 DeepSeek-Flash 建模任务平均轮数约翻倍。
- **[S8]** §5.2 第 5 段 — “Withholding the catalogue drops Q02 accuracy by 56.7 percentage points (pp) (losing both solref and callback semantics)” 支持：中等规模开源模型对目录的依赖远强于前沿模型。
- **[S9]** §5.3 第 1 段 — “equipping the skill lifts aggregate accuracy from $41.6\%$ to $47.1\%$ ( $+5.5$ pp); on the strictly budget-matched L0–L2 subset, Common-36 accuracy rises from $51.4\%$ to $59.0\%$” 支持：16 模型扫描中技能带来阈值依赖的增益，预算匹配子集增益更大。
- **[S10]** §5.3 第 1 段 — “all 6/64 strict task passes occur under +Skill (versus $0/64$ in Bare)” 支持：严格任务通过全部出现在 +Skill 臂，Bare 臂为零。
- **[S11]** §5.3 第 2 段 — “linear total parameter count shows no correlation with task accuracy ( $r_{\text{tot}}=-0.01$ , $p=0.96$ )” 支持：总参数规模与任务准确率无相关。
- **[S12]** §5.3 第 2 段 — “whereas $\log_{10}$ active parameter count correlates positively with both L0–L2 accuracy ( $r_{\text{act}}=0.762$ , $p=0.010$ ; nonparametric Spearman $\rho=0.578$ , $p=0.080$ , non-significant at $\alpha=0.05$ )” 支持：活跃参数与准确率正相关，但非参数检验不显著，属于探索性子组分析。
- **[S13]** §5.4 第 3 段 — “The same barrier holds across all 16 open-weight models on the closed-loop crank-slider probe (0/16 passes)” 支持：L3 闭环装配是开源模型的结构性障碍。
- **[S14]** §6.2 第 1 段 — “Each evaluation cell represents a single run ( $n=1$ ), with non-loading models showing $2$ – $6$ pp decoding variation” 支持：代理评测为单次运行设计，小差异应视为噪声。
- **[S15]** §6.2 第 2 段 — “the executable mbd.text/1 profile currently covers 60 rigid-body concepts under forward projection and does not support reverse import from legacy native decks” 支持：可执行剖面只覆盖 60 个刚体概念，不支持反向导入。
- **[S16]** §3.2 第 1 段 — “The catalogue indexes 377 concepts, 1,033 parametric options, 1,565 structural relations, and 1,822 directed option-mapping links stratified into four equivalence tiers” 支持：只读语义目录的规模与四档等价分层。
- **[S17]** §3.3 第 3 段 — “Each translated element receives one of six runtime realization contracts matching the support classes in Fig. 2(b).” 支持：每个翻译元件获得六类运行时实现契约之一。
- **[S18]** §4.2 第 1 段 — “Pre-solve closure (Eq. (3)) intercepts seeded $10^{-5}$ -scale initial-state errors before any native input is written” 支持：预求解闭合检查在写原生输入前拦截初始状态误差。
- **[S19]** §5.1 第 4 段 — “Strict task completion requires passing every check across all three aspects; runs that produce accurate physics can therefore still fail strict grading on a single command-format check” 支持：严格完成要求三方面全部通过，物理正确但命令格式错误仍算失败。
- **[S20]** §5.4 第 2 段 — “eight of its 11 misses ( $72.7\%$ ) pass every non-CLI check” 支持：中等规模开源模型的严格失败多为命令格式问题而非物理错误。

**论文自述局限**

- 每个评测单元是单次运行（n=1），未加载技能的模型有 2–6 pp 解码波动，16 模型扫描的 49 个领域检查聚集在四个任务上而非 49 次独立试验。
- DeepSeek-Flash 只作为 L0–L4 的可解性见证，不是跨厂商排名。
- 所有第 5 节消融都在规范 IR CLI 内执行，不是针对零样本原生求解器语法生成。
- 可执行 mbd.text/1 剖面目前只覆盖 60 个刚体概念，不支持从旧原生文件反向导入。
- 柔性体、摩擦接触和联合仿真接口只在目录中索引，不在当前可执行投影器内，会被显式拒绝。
- 固定绝对容差 L_ref=10^-4 m、Θ_ref=10^-3 rad 针对 0.1–10 m 工程机构尺度，其他尺度需要重新缩放。

**建议后续验证**

- 进行多随机种子、预算匹配的代理基准，以确认单次运行下的大对比结论是否稳定。
- 实现并评测把阻尼 Newton–Raphson 非线性运动学装配求解器嵌入 S2 的方案，检验能否打破 L3 闭环装配 0/16 的瓶颈。
- 为柔性体、摩擦接触和联合仿真接口实现带类型的投影器，并验证实现契约在扩展域上的可检查性。
- 在亚毫米微机构和十米级结构上重新缩放 L_ref 与 Θ_ref，检验固定绝对容差结论的尺度外推性。
- 在更多检查点上重复活跃参数与准确率的相关性分析，并做非参数检验以确认探索性子组结论。
- 对自研 DAE 求解器的 72 条未解析选项记录做补充文档与行为测试，检验隔离策略是否足够。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51172/fig-01.png)

*图 1：Figure 2: Read-only cross-solver semantic union catalogue across the four indexed backends (377 concepts in 17 families). (a) Per-family native share ( native / total ); cell labels give native / writable ( $\texttt{writable}=\texttt{total}-\texttt{None}$ ) and row parentheses list (catalogued, executable mbd.text/1 ) concepts. (b) Catalogue support classes across 377 concepts, corresponding one-to-one with the six runtime contract classes in Section 3.3 ( Approx. $\leftrightarrow$ first_order , External $\leftrightarrow$ callback ). (c) Equivalence-tier distribution across 1,822 directed option-mapping links. (d) Executable profile scope (60 implemented, 187 planned, 130 out of scope) and 114 isolated open option–target records. ｜ 出处：https://arxiv.org/html/2612.51172v1/fig02_catalog_matrix.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
