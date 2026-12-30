# Local Conflict-Based Trajectory Repair for Coordinating Fleets of Car-Like Unmanned Ground Vehicles

> 单篇精读 · SINGLE

**核心主张：**在CL-CBS约束树内只重规划冲突附近的有界时间窗，保留前后缀，不可行时回退全时域重规划。

- 作者：Batbaina Guikoura、Daniel Bonilla Licea、Giuseppe Silano
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.RO
- 方向：VLA
- 任务：VLA · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47115v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

车式无人地面车辆（UGV）车队正在农业、物流和工业场地部署：一个中心协调器通过V2I链路把车辆分配到兴趣点（POI），并下发无碰撞轨迹。与经典MAPF常假设的全向智能体不同，Ackermann转向车辆有不可忽略的矩形足迹和非完整转向约束，规划时必须显式考虑；在受限空间里，避碰还要与运动学约束协调，难度进一步上升。

CBS用两层架构处理多智能体协调：高层搜索通过引入约束解决智能体间冲突，低层规划器重规划被约束的智能体。面向车式机器人的CL-CBS进一步引入体冲突树（BCT）和时空混合状态A⋆（SHA⋆）低层规划器。问题在于：每引入一条新冲突约束，CL-CBS就对被约束车辆的整条轨迹做一次SHA⋆查询，查询代价随轨迹长度增长——即使冲突只影响轨迹中一个时间上很局部的片段。

这篇论文值得读的地方在于它把“局部性”放到了正确的位置：不是换高层搜索、不是换低层规划器、也不是换任务分配，而是只限制低层重规划查询的时间范围，并保留全时域重规划作为回退。论文还做了同冲突配对比较和求解器级聚合分析，明确回答了“局部修复什么时候真正省时间、什么时候省不下来”。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于多智能体路径规划（MAPF）与车式机器人协调这条线，具体是CBS家族规划器中的冲突解决机制改进，并嵌入一个“先分配、后规划”的顺序式车队协调流水线。

*任务设定：输入、输出与成功标准*

| 要素 | 材料中的设定 |
| --- | --- |
| 输入 | $M$ 辆Ackermann转向机器人、$Q$ 个POI（一对一情形 $M=Q$）、有界工作空间 $\Omega$ 与静态障碍 $\mathcal{O}$；每辆车有初始构型 $\mathbf{x}_i^0$，每个POI定义无碰撞目标构型 |
| 输出 | 协调解 $\mathcal{S}=(A,\Gamma,\mathbf{u},T)$：分配矩阵、各车轨迹、控制与到达时间；轨迹需满足分配、到达目标、Ackermann可行性、避障与车间避碰 |
| 目标 | 最小化路径长度之和 $\operatorname{SoC}(\Gamma)=\sum_i L(\Gamma_i)$，但论文明确不追求全局最优，而是顺序分解得到可行、一般次优的解 |
| 成功标准 | 在Stage 3求解器超时（180 s/实例）内得到无冲突轨迹；可靠性以与CL-CBS的求解成功率对比衡量 |

需要强调任务边界：论文考虑的是静态、已知环境，且冲突解决期间一对一分配固定不变；车辆模型是运动学自行车模型，不约束纵向或角加速度，碰撞检查只在采样时刻进行。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有CBS类车式规划器在每次引入新约束时都保留全时域低层重规划。CL-CBS用BCT和SHA⋆处理体冲突，K-CBS用采样低层处理连续运动学动力学，HCBS用机器人专属低层处理异构团队，ICL-CBS把任务分配与SHA⋆结合——但它们都没有限制重规划查询的时间范围。另一方面，局部性在多智能体规划中早已被利用，但用法不同：窗口化分层协作A⋆限制的是每个智能体的前瞻窗口且不在约束树上操作；MAPF-LNS/LNS2的局部性作用在智能体集合上而非单条轨迹上；X⋆/WAMPF在局部子空间窗口内修复碰撞；K-ARC逐段增量构造解。

**既有路线及其局限**

- CL-CBS / K-CBS / HCBS / ICL-CBS：保留全时域低层重规划，冲突约束一引入就重算整条轨迹，代价随规划时域增长，即使冲突在时间上局部。
- 窗口化分层协作A⋆：把协作搜索限制在固定前瞻窗口，以完备性换可扩展性，但不在约束树上操作，也不修复已有轨迹。
- MAPF-LNS / MAPF-LNS2：大邻域搜索迭代销毁并修复一部分智能体的路径，局部性跨智能体而非沿单条轨迹。
- X⋆/WAMPF：在有界局部子空间窗口内修复碰撞并复用搜索信息，但不是CBS约束树内的单智能体轨迹修复。
- K-ARC：逐段增量构造运动学动力学多机器人解，把协调努力集中在冲突处，但同样不是对已有轨迹做冲突触发的有界时间修复。

> **缺口一句话**
>
> 据作者所知，此前没有方法在CBS家族规划器的约束树内，对单个车式智能体的已有轨迹做冲突触发、时间上有界的修复——这正是LCBR要填的缺口。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改低层重规划的时间范围，而不是改高层搜索、冲突模型或任务分配？因为论文的观察是：冲突在时间上局部，但CL-CBS每次约束都触发全时域SHA⋆查询，代价随轨迹长度增长。高层BCT的冲突检测与分支机制、SHA⋆规划器本身、以及顺序式分配流水线都可以原样保留；唯一需要改的是“查询多长一段轨迹”。这样改动面最小，且不破坏原有约束满足性——重建后的轨迹仍要对照累积约束 $\mathcal{K}_i^{N'}$ 验证。

> **改动逻辑**
>
> 把“整条轨迹重规划”换成“冲突附近有界时间窗重规划 + 前后缀保留 + 不可行时回退全时域”。局部修复成功时，前缀原样保留、后缀按修复时长差 $\Delta T$ 平移，轨迹仍在采样网格上；局部修复失败、重建后不满足约束、或冲突发生在车辆到达目标之后（$t\geq T_i^N$）时，回退到原CL-CBS全时域查询。

> **借力点、代价与适用边界**
>
> 借力点：复用CL-CBS的BCT、体冲突分支和SHA⋆，只加一个参数——修复边距 $\delta_w$。代价：局部修复固定前后缀，修复后的轨迹在其约束下可能不是代价最优，因此节点代价 $\operatorname{Cost}(N)$ 不再等于该节点最优约束解代价；论文实测配对查询中位路径长度增加仅0.31%。适用边界：收益随“轨迹长度/修复窗大小”之比增长——在 $50\times50$ 地图上窗口常覆盖大部分轨迹，局部与全时域查询接近；在 $300\times300$ 地图上几乎全部窗口严格短于轨迹，低层搜索量大幅下降。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分三阶段顺序执行：阶段1为每个机器人–POI对用SHA⋆生成名义轨迹；阶段2用匈牙利算法做不考虑碰撞的一对一分配；阶段3用LCBR修改已分配轨迹以消除车间冲突。LCBR保留CL-CBS的BCT、体冲突分支和SHA⋆规划器，只把低层重规划限制在冲突附近的有界时间窗，并保留全时域回退。

*LCBR的输入与输出*

| 项 | 内容 |
| --- | --- |
| 输入 | 名义轨迹集合 $\Gamma^R$、修复边距 $\delta_w$（默认 $10T_s$）、冲突 $K$ 及其时间 $t$、累积约束 $\mathcal{K}_i^{N'}$ |
| 输出 | 无冲突轨迹 $\Gamma^\star$ 或Failure；单次局部修复输出修复后的轨迹或Failure |
| 关键参数 | 修复边距 $\delta_w\in T_s\mathbb{N}$，要求 $\delta_w\geq\delta_T+T_s$ 以在分支约束区间两侧各留至少一个采样步；时间安全边距 $\delta_T=2T_s$ |

**LCBR在CL-CBS中的操作步骤**

1. **冲突检测与分支**：在BCT节点 $N$ 上检测体冲突 $K=\langle R_i,R_n,B_t^i,B_t^n,t\rangle$，其中 $B_t^i=S_i(\Gamma_i^N(t))$、$B_t^n=S_n(\Gamma_n^N(t))$ 且 $B_t^i\cap B_t^n\neq\varnothing$。生成两条分支约束 $c_i=\langle R_i,B_t^n,I_K\rangle$ 与 $c_n=\langle R_n,B_t^i,I_K\rangle$，其中 $I_K=[t-\delta_T,t+\delta_T]\cap[0,\infty)$。
2. **提取修复窗口**：对冲突 $K$ 和被约束轨迹 $\Gamma_i^N$（时长 $T_i^N$），计算 $t^-=\max(0,t-\delta_w)$、$t^+=\min(T_i^N,t+\delta_w)$，窗口 $W=[t^-,t^+]$、$T_w=t^+-t^-$，边界构型 $\mathbf{x}_s=\Gamma_i^N(t^-)$、$\mathbf{x}_g=\Gamma_i^N(t^+)$。允许窗口被截断，重建后仍要对照 $\mathcal{K}_i^{N'}$ 验证。
3. **局部重规划**：调用与CL-CBS相同的SHA⋆，但只在窗口边界之间查询，并从窗口绝对时间 $t^-$ 开始，使 $\mathcal{K}_i^{N'}$ 在正确时刻被检查：$(\tilde{\Gamma}_i,\tilde{T})=\operatorname{SHA^\star}(\mathbf{x}_s,t^-,\mathbf{x}_g,\mathcal{K}_i^{N'})$。规划器、运动基元和搜索代价不变，只限制查询时域及其时间偏移。
4. **轨迹拼接与验证**：修复段替换原窗口，前缀与后缀保留，后缀按 $\Delta T=\tilde{T}-T_w$ 平移，得到 $T_i^{N'}=T_i^N+\Delta T$；因 $\Delta T\in T_s\mathbb{Z}$，轨迹仍在时间网格上。随后在完整重建轨迹上重算代价 $g(\Gamma_i^{N'})$ 并对照 $\mathcal{K}_i^{N'}$ 验证，后续车间冲突照常由BCT处理。
5. **回退**：若局部修复不可行、重建后不满足约束、或因 $t\geq T_i^N$ 而不适用，则回退到原CL-CBS的全时域查询：从 $\mathbf{x}_i^0$ 到分配目标、在 $\mathcal{K}_i^{N'}$ 下做SHA⋆。

**公式**

```text
$\Gamma_i^{N'}(t)=\begin{cases}\Gamma_i^N(t),&t<t^-\\ \tilde{\Gamma}_i(t),&t^-\leq t\leq t^-+\tilde{T}\\ \Gamma_i^N(t-\Delta T),&t>t^-+\tilde{T}\end{cases}$
```

**白话：**白话解释：修复后的轨迹由三段拼成——窗口之前原样保留前缀；窗口内用SHA⋆新算出的修复段 $\tilde{\Gamma}_i$ 替换；窗口之后把原后缀整体平移 $\Delta T=\tilde{T}-T_w$ 接上。$\Delta T$ 是修复段时长与原窗口时长之差，可正可负，但总是采样周期的整数倍。

> **贯穿例子：一次局部修复的完整走位**
>
> 设某车 $R_i$ 的当前轨迹 $\Gamma_i^N$ 时长为 $T_i^N=60T_s$，在 $t=30T_s$ 与另一车发生体冲突，默认 $\delta_w=10T_s$、$\delta_T=2T_s$。窗口为 $W=[20T_s,40T_s]$，$T_w=20T_s$，边界构型取 $\mathbf{x}_s=\Gamma_i^N(20T_s)$、$\mathbf{x}_g=\Gamma_i^N(40T_s)$。SHA⋆从绝对时间 $20T_s$ 出发，在累积约束 $\mathcal{K}_i^{N'}$（含新分支约束 $I_K=[28T_s,32T_s]$）下搜索，假设找到时长 $\tilde{T}=22T_s$ 的修复段，则 $\Delta T=+2T_s$：前缀 $[0,20T_s)$ 不动，修复段占 $[20T_s,42T_s]$，原后缀从 $40T_s$ 起整体后移 $2T_s$，总时长变为 $62T_s$。若冲突发生在 $t=60T_s$（即 $t\geq T_i^N$），局部修复不适用，直接回退全时域SHA⋆。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：从公开CL-CBS数据集选550个实例（$50\times50$ 配 $M\in\{5,10,15,20\}$，$100\times100$ 配 $M\in\{5,10,20,30\}$，$300\times300$ 配 $M\in\{10,20,30\}$），排除无可行分配的实例后剩500个进入Stage 3。车辆为 $2\times 3$ m 矩形足迹、最小转弯半径 $r_{\min}=3$ m、速度界 $\bar{v}_i^b=-2$ m/s 与 $\bar{v}_i^f=2$ m/s；SHA⋆用六个前后运动基元加等待动作，角离散 $\Delta\vartheta=0.706$ rad；$T_s=1$ 规划步，$\delta_T=2T_s$，Stage 3超时180 s/实例，默认 $\delta_w=10T_s$。CL-CBS与LCBR使用相同分配、名义轨迹、运动与碰撞模型、SHA⋆和BCT设置，仅低层重规划不同。

*同冲突配对比较（Local/Full SHA⋆，实例级中位比值）*

| 地图 | 窗口严格短于轨迹的查询占比 | 扩展比值 | 查询运行时间比值 | 论文报告的降幅 |
| --- | --- | --- | --- | --- |
| $50\times50$ | 35.45% | 1.000 | 1.012 | 无显著收益 |
| $100\times100$ | 62.91% | 0.820 | 0.843 | 扩展降约18%，运行时间降约16% |
| $300\times300$ | 99.72% | 0.252 | 0.236 | 扩展降74.81%，低层查询运行时间降76.42%，配对查询中位路径长度增0.31% |

数字解读：同冲突探针共得到18,581条可用配对查询，分布在248个配对活跃实例上。在 $300\times300$ 地图上，几乎全部修复窗口严格短于当前轨迹（99.72%），因此局部查询的搜索扩展和运行时间都降到全时域查询的约四分之一；$100\times100$ 上窗口常覆盖轨迹的大部分，收益明显缩小；$50\times50$ 上窗口常覆盖大部分轨迹，局部与全时域查询基本可比（比值约1）。扩展与运行时间的降幅在 $100\times100$ 和 $300\times300$ 上统计显著（Wilcoxon符号秩检验）。可靠性方面：500个进入冲突解决的实例中，CL-CBS与LCBR都解出496个，1个仅LCBR解出，3个两者都超时，没有仅CL-CBS解出的实例；可用局部修复尝试中LCBR成功99.66%，全部修复决策中全时域回退占20.31%，在 $300\times300$ 上降到6.25%。

> **证据：**[证据 S1] [证据 S2] 支持“同冲突查询级收益大、路径长度代价小”的结论：$300\times300$ 上扩展降74.81%、低层查询运行时间降76.42%、中位路径长度仅增0.31%。

> **读数字前先看条件**
>
> 76.42%是“同冲突配对查询”层面的低层SHA⋆运行时间降幅，不是端到端求解时间降幅。聚合到完整实例后：在41个冲突活跃的 $300\times300$ 实例上，中位配对累计低层运行时间降3.47%、Stage 3运行时间降3.27%；在全部146个共同解出实例上，中位运行时间降幅只有0.46%，因为105个实例在BCT根节点就终止、没有触发任何冲突解决。此外，$50\times50$ 与更大规模实验在不同硬件上运行，绝对运行时间不跨环境比较，所有运行时间比较都是同一环境内配对运行的比值。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **修复边距 $\delta_w$ 敏感性** ｜ 状态：已报告
  - 设置：在129个配对活跃实例（88个 $100\times100$、41个 $300\times300$）上比较 $\delta_w\in\{5,10,20\}T_s$，超时保留为结果
  - 结果：中位Local/Full扩展比值分别为0.146、0.601、1.006（对应降85.37%、降39.86%、增0.63%）；查询运行时间降83.32%、降38.87%、增3.15%；$\delta_w=5T_s$ 有0.72%中位路径长度增加和1次超时（128/129成功），$10T_s$ 与 $20T_s$ 全部129个解出且无中位路径长度代价
  - 判断：存在局部性–鲁棒性权衡：窗口越小低层节省越大但鲁棒性与路径长度略受损，窗口越大越接近全时域重规划；$10T_s$ 是中间工作点
- **同冲突局部 vs 全时域配对查询** ｜ 状态：已报告
  - 设置：对每个可局部修复的尝试，额外运行同机器人、同BCT子节点、同约束 $\mathcal{K}_i^{N'}$ 的全时域SHA⋆作为反事实探针，不改变BCT，其运行时间不计入求解器时间
  - 结果：18,581条可用配对查询、248个配对活跃实例；$300\times300$ 上扩展比值0.252、运行时间比值0.236、路径长度中位增0.31%
  - 判断：局部修复在长轨迹上显著降低单次查询搜索量，代价很小
- **求解器级聚合分析（冲突活跃子集与全部共同解出实例）** ｜ 状态：已报告
  - 设置：在41个冲突活跃的 $300\times300$ 实例和146个共同解出实例上比较Stage 3与端到端运行时间
  - 结果：冲突活跃子集：中位配对累计低层运行时间降3.47%、Stage 3降3.27%，两方法中位BCT节点数均为2，低层调用中位数CL-CBS为2、LCBR为3；全部146实例：中位运行时间降0.46%，105个在BCT根节点终止；最难四分位37个实例中LCBR在32个上更快，中位降2.90%
  - 判断：查询级收益在求解器级大幅衰减，主因是回退查询（71/1645次低层调用占4.32%却消耗63.90%低层运行时间）和多数实例无需冲突解决；Stage 1占端到端运行时间96.86%–99.60%
- **高层搜索/冲突模型/低层规划器组件消融** ｜ 状态：未报告
  - 设置：论文未做替换BCT、体冲突模型或SHA⋆的组件消融；LCBR按设计保留这些组件不变
  - 结果：材料未报告此类实验
  - 判断：论文的贡献定位是限制低层查询时域，而非替换高层或低层组件，因此未报告组件级消融
- **任务分配阶段与LCBR的耦合消融** ｜ 状态：未报告
  - 设置：论文采用顺序式“先分配、后规划”，未比较不同分配策略与LCBR组合的效果
  - 结果：材料未报告
  - 判断：论文明确其贡献在冲突解决机制而非分配耦合，未做该消融
- **动态环境与在线任务变化下的表现** ｜ 状态：不适用
  - 设置：论文假设静态已知环境与固定一对一分配
  - 结果：材料未报告相关实验
  - 判断：该设定下不存在相应组件，论文将其列为未来工作

分析：三组分析共同刻画了LCBR的收益边界。第一，收益随“轨迹长度/修复窗大小”之比增长：$50\times50$ 上窗口常覆盖大部分轨迹，局部与全时域查询可比；$300\times300$ 上几乎全部窗口严格短于轨迹，低层搜索量大幅下降。第二，$\delta_w$ 研究暴露局部性–鲁棒性权衡：$5T_s$ 窗口节省最大但出现1次超时和0.72%路径长度代价，$20T_s$ 窗口几乎退化为全时域重规划，$10T_s$ 是折中。第三，查询级收益在求解器级大幅衰减：回退查询只占低层调用的4.32%却消耗63.90%的低层运行时间，主要触发原因是冲突发生在被约束车辆到达目标之后（$t\geq T_i^N$），此时局部修复不适用；而端到端运行时间由Stage 1主导（各规模中位占比96.86%–99.60%），Stage 3即使在冲突活跃实例上也低于5.1%。此外，局部修复固定前后缀，修复轨迹在其约束下可能非最优，节点代价不再等于最优约束解代价，但实测配对查询中位路径长度仅增0.31%。

**论文自述局限**

- 局部修复固定前缀与后缀，修复后的轨迹在其约束下可能不是代价最优，因此 $\operatorname{Cost}(N)$ 不再等于节点 $N$ 的最优约束解代价；实测惩罚较小（配对重规划查询中位路径长度增0.31%）。
- 回退机制保持了与CL-CBS可比的可靠性，但当局部修复不适用时（主要是冲突发生在车辆到达目标之后）限制了求解器级收益。
- 评估基于仿真，假设静态、已知环境，且冲突解决期间一对一分配固定不变。
- 在集中式V2I设定下，只修改下发轨迹的有界部分可能减小发给车辆的更新量，但该效应未在本文评估。
- Gazebo/ROS 2执行仅作为定性可行性检查，没有针对运动学模型的定量保真度指标。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- LCBR在CL-CBS约束树内把冲突触发的低层重规划限制在有界时间窗，保留未受影响的前缀与后缀，并在局部修复不可行或不适用时回退全时域SHA⋆。
- 在 $300\times300$ 地图的同冲突配对比较中，LCBR使SHA⋆扩展中位降74.81%、低层查询运行时间中位降76.42%，配对查询中位路径长度仅增0.31%，求解器可靠性与CL-CBS可比（500实例中两者都解出496个，1个仅LCBR解出，3个都超时）。
- 求解器级收益显著衰减：41个冲突活跃的 $300\times300$ 实例上Stage 3运行时间中位降3.27%，全部146个共同解出实例上仅降0.46%，因为多数实例在BCT根节点终止且回退查询消耗大部分低层运行时间。
- 局部修复在修复窗相对被重规划轨迹较短时最有益；$\delta_w=10T_s$ 是节省与鲁棒性之间的中间工作点。

**结论成立的条件**

- 静态、已知环境，一对一分配在冲突解决期间固定不变。
- 车式机器人运动学自行车模型、矩形足迹、采样时刻碰撞检查，且与CL-CBS共享相同的分配、名义轨迹、运动与碰撞模型、SHA⋆和BCT设置。
- 运行时间比较仅在同一硬件环境内的配对运行之间成立；$50\times50$ 与更大规模实验在不同硬件上运行。
- 收益大小取决于轨迹长度与修复窗大小之比：$50\times50$ 地图上窗口常覆盖大部分轨迹，收益接近零；$300\times300$ 上几乎全部窗口严格短于轨迹。

**仍不确定或未覆盖的部分**

- 冲突发生在车辆到达目标之后（$t\geq T_i^N$）时局部修复不适用，论文将其列为未来工作。
- 自适应窗口选择未研究，论文只做了 $\delta_w\in\{5,10,20\}T_s$ 的固定值敏感性分析。
- 动态环境与在线任务变化未覆盖。
- 集中式V2I下减小轨迹更新量的潜在收益未评估。
- Gazebo/ROS 2执行没有定量保真度指标；运动学模型不约束纵向或角加速度，碰撞检查只在采样时刻进行，采样间穿透未被形式化排除。

> **带走一句话**
>
> LCBR把CBS低层重规划从“整条轨迹”缩到“冲突附近的有界时间窗”，在长轨迹上能把单次查询搜索量降到约四分之一且路径长度代价仅0.31%，但端到端收益受回退查询和Stage 1主导所限——它最适用于冲突局部、轨迹相对修复窗较长的场景。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第3句 — “same-conflict comparisons show that LCBR reduces median search expansions by 75% and low-level query runtime by 76% on the largest maps, with only a 0.3% median path-length increase and solver reliability comparable to CL-CBS.” 支持：同冲突查询级收益大、路径长度代价小、可靠性可比
- **[S2]** §V-A “Local vs. full-horizon replanning”第1段 — “Hence, on $300\times300$ maps, LCBR reduced expansions by 74.81% and low-level query runtime by 76.42%, with a median per query path-length increase only a 0.31%.” 支持：$300\times300$ 上扩展降74.81%、低层查询运行时间降76.42%、中位路径长度增0.31%
- **[S3]** 摘要第4句 — “A solver-level analysis further shows that these per-query gains attenuate substantially once aggregated over complete problem instances (median runtime reduction of 0.46%), primarily because most instances terminate without triggering any conflict resolution” 支持：求解器级收益衰减至0.46%，主因是多数实例无需冲突解决
- **[S4]** §V-A “Solver reliability and local repair”第1段 — “Among the 500 instances that reached conflict resolution, CL-CBS and LCBR both solved 496; one was solved only by LCBR, and three timed out with both methods.” 支持：求解器可靠性与CL-CBS可比
- **[S5]** §V-A “Repair-window sensitivity”第1段 — “median Local/Full expansion ratios were 0.146, 0.601, and 1.006, corresponding to reductions of 85.37% and 39.86% for $\delta_{w}=5T_{s}$ and $10T_{s}$, respectively, and a 0.63% increase for $\delta_{w}=20T_{s}$.” 支持：修复边距敏感性：窗口越小节省越大，$20T_s$ 接近全时域
- **[S6]** §V-B Discussion第2段 — “The attenuation stems from full-horizon fallback queries, which are only 71 of 1645 low-level calls (4.32%) but consume 63.90% of low-level runtime.” 支持：回退查询占低层调用4.32%却消耗63.90%低层运行时间
- **[S7]** §V-B Discussion第2段 — “Across all 146 commonly solved instances, the reduction falls to 0.46%, as 105 terminate at the BCT root without conflict-triggered replanning.” 支持：全部共同解出实例上降幅仅0.46%，105个在BCT根节点终止
- **[S8]** §V-B Discussion第2段 — “the median per-instance runtime shares for CL-CBS/LCBR over commonly solved instances are 96.86%/96.56%, 98.46%/98.59%, and 99.59%/99.60% for Stage 1” 支持：端到端运行时间由Stage 1主导
- **[S9]** §V-B Discussion第3段 — “since local repair fixes the prefix and suffix, a repaired trajectory may not be cost-optimal under its constraints, so $\mathrm{Cost}(N)$ no longer equals the cost of the best constrained solution at node $N$” 支持：局部修复的代价最优性局限
- **[S10]** §V-B Discussion第3段 — “Finally, the evaluation is simulation-based and assumes static, known environments and fixed one-to-one assignments during conflict resolution.” 支持：论文自述评估局限：仿真、静态已知环境、固定分配
- **[S11]** §IV-B2 修复窗口提取 — “To contain the branch-constraint interval $I_{K}$ with at least one sampling step on each side, we require $\delta_{w}\geq\delta_{T}+T_{s}$.” 支持：修复边距需满足 $\delta_w\geq\delta_T+T_s$
- **[S12]** §IV-B4 轨迹拼接与回退 — “If local repair is infeasible, invalid after reconstruction, or inapplicable because $t\geq T_{i}^{N}$, LCBR falls back to the original full-horizon CL-CBS query” 支持：回退触发条件：不可行、重建后无效、或 $t\geq T_i^N$
- **[S13]** §V-A “Repair-window sensitivity”第1段 — “However, $\delta_{w}=5T_{s}$ incurred a 0.72% median path-length increase and one timeout (128/129 successes), whereas $\delta_{w}=10T_{s}$ and $20T_{s}$ solved all 129 instances with no median path-length penalty.” 支持：局部性–鲁棒性权衡：$5T_s$ 有超时与路径长度代价，$10T_s$ 与 $20T_s$ 全部解出
- **[S14]** §V-A “Local vs. full-horizon replanning”第1段 — “The fraction of queries with a repair window strictly smaller than the current trajectory increased from 35.45% on $50\times50$ maps to 62.91% on $100\times100$ and 99.72% on $300\times300$.” 支持：收益随轨迹长度/修复窗大小之比增长
- **[S15]** §V-B Discussion第2段 — “They are mainly triggered by conflicts occurring after the constrained robot has reached its goal ( $t\geq T_{i}^{N}$ ), where local repair is inapplicable.” 支持：回退主要由到达目标后的冲突触发

**论文自述局限**

- 局部修复固定前缀与后缀，修复后的轨迹在其约束下可能不是代价最优，因此 $\operatorname{Cost}(N)$ 不再等于节点 $N$ 的最优约束解代价；实测配对重规划查询中位路径长度增0.31%。
- 回退机制保持了与CL-CBS可比的可靠性，但当局部修复不适用时（主要是冲突发生在车辆到达目标之后）限制了求解器级收益。
- 评估基于仿真，假设静态、已知环境，且冲突解决期间一对一分配固定不变。
- 在集中式V2I设定下，只修改下发轨迹的有界部分可能减小发给车辆的更新量，但该效应未在本文评估。
- Gazebo/ROS 2执行仅作为定性可行性检查，没有针对运动学模型的定量保真度指标。

**建议后续验证**

- 在动态环境和在线任务变化下验证LCBR，检验局部修复在分配变化或障碍变化时的适用性与回退频率。
- 研究自适应窗口选择（如按轨迹长度或冲突位置调整 $\delta_w$），验证能否在保持鲁棒性的同时接近 $5T_s$ 窗口的节省。
- 把局部修复扩展到到达目标后的冲突（$t\geq T_i^N$），验证能否降低回退查询占比及其63.90%的低层运行时间消耗。
- 在集中式V2I设定下量化只更新轨迹有界部分对通信量的影响。
- 在真实车辆或带加速度约束的模型中验证，并检查采样间碰撞穿透是否构成实际风险。
- 在同一硬件上对全部地图规模做配对运行时间比较，消除跨硬件环境带来的不确定性。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47115/fig-01.png)

*图 1：Fig. 2: Gazebo simulation: (a) initial configuration of six UGV and targets, (b) trajectory execution toward the assigned targets, and (c) final configuration. ｜ 出处：https://arxiv.org/html/2612.47115v1/Figures/gazebo_initial.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
