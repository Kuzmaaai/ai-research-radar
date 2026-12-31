# Keep What You Know, Fix As You Go: Evolving Vision-Language-Action Models Beyond Demonstrations

> 单篇精读 · SINGLE

**核心主张：**SOLVER用分歧切分、能力门控速度锚定与极锥双QP，让VLA仅凭二元结果递归自改进而不遗忘。

- 作者：Mingxi Jiang、Zikang Chen、Xinran Yu、Yasutaka Narazaki、Ziying Song
- 机构：未注明
- 发布时间：2026-12-29
- 来源：arXiv preprint · cs.RO
- 方向：VLA / VLM
- 任务：VLA · arXiv cs.RO
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.46774v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

这篇论文回答一个很实际的问题：通用视觉-语言-动作（VLA）策略在部署后，能不能只靠“任务成功/失败”这种二元结果，自己收集数据、自己更新权重、一轮轮变强，而不是每轮都请人标注、请VLM当裁判或加测试时检索？论文指出，把大语言模型上成功的“可验证结果奖励自训练”直接搬到VLA的递归自改进（RSI）上，常常出现性能退化与技能遗忘。

为什么值得读：论文先给出一个可检验的失败诊断——二元结果把“有效前缀”和“分歧后的错误”混为一谈，导致共享前缀被侵蚀；同时自收集的成功样本偏向简单任务，在单个Action Expert里把共享速度场掰弯。然后它提出SOLVER，在1.0×推理延迟下只更新一个Action-Expert LoRA，并在3.0B GR00T、3.3B π0.5、450M SmolVLA三种规模、7/12/14-DoF三种本体上做多代递归实验。

材料给出的现实压力是：尽管有大规模机器人语料和通用VLA，预训练策略仍在35%–80%的多阶段、OOD和双臂任务上失败。论文的立场是：与其加外部裁判或测试时检索，不如把“失败信用分配”和“多任务速度场漂移”这两个环节在训练时修好。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于VLA后训练/持续学习这条线，具体是“具身递归自改进（Embodied RSI）”：从预训练策略θ0出发，每一代r用1-shot练习rollout收集成功/失败轨迹，只根据二元结果R(τ)∈{0,1}更新权重，得到θr，再在未见种子上评估。

*任务设定：输入、输出与成功标准*

| 要素 | 材料中的设定 |
| --- | --- |
| 输入 | 状态s_t=(图像I_t^(1:V), 本体感受q_t, 指令ℓ_g)与噪声ξ；练习池S_g^prac；上一代权重θ_{r-1}与归档A_{r-1,g} |
| 输出 | 更新后的Action-Expert LoRA权重θ_r；部署时输出H步动作块A_t∈R^{H×d_max} |
| 奖励 | 仅二元结果R(τ)∈{0,1}，在时间上限T_max内判定 |
| 成功标准 | 未见种子上的成功率SR；配对技能遗忘Fgt_base=Pr[θ_r失败\|θ_0成功]与Fgt_{1→2} |
| 推理开销 | 1.0×基础VLA延迟，无测试时VLM或检索 |

关键约束是“scale-free”：同一套默认超参（Table 4）跨|G|>4的探索型套件使用，不按参数量或基准名切换；同时所有对比方法共享相同的FP32 Action-Expert LoRA位置、活跃自由度掩码、1-shot预算B_r和SHA-256锁定的CRN评估种子。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在两个耦合层面。轨迹层面：二元结果把统一信用广播到整条rollout——成功轨迹里的犹豫也被强化，失败轨迹里的有效前缀被一起压低；在带裁剪的结果广播RL里，正优势一旦在r_θ>1+ε处被裁剪，负优势仍未裁剪，于是共享前缀的拟合被“封顶”，而每代重置参考策略θ_ref←θ_{k-1}又把每轮侵蚀锁成单向棘轮（Propositions 3.1–3.2）。参数层面：自收集的成功偏向简单任务，稀疏的前沿成功又带来方差，在单个Action Expert里把共享速度场v_θ掰弯，递归深度R=4、任务数K=10或容量450M时更明显。

**既有路线及其局限（按材料归纳）**

- 正样本自训练（ReST、ReST+PCGrad、ConSFT）：只用成功归档做CFM模仿；材料显示在GR00T-3B四代上Gen 1后回退，在450M SmolVLA上全部跌到6.67%–15.00%。
- 结果广播RL（SimpleVLA-RL、FPO、Diffusion-DPO）：把整条轨迹的二元优势广播；材料显示未裁剪的Diffusion-DPO在Gen 1就侵蚀共享前缀，裁剪版在Gen 2出现崩塌。
- 外部监督/裁判（人工干预、VLM裁判、过程奖励、视频世界模型、检索）：需要额外模型、记忆或测试时开销，与1.0×推理目标冲突。
- 梯度手术与权重先验（PCGrad、L2-SP、ConSFT、桥先验）：权重空间惩罚不直接约束积分后的ODE动作块漂移；成对或正损失投影在η_null=0时留下O(α_k^2)的二阶速度场漂移。

> **缺口一句话**
>
> 在只有二元结果、1.0×推理的设定下，缺少一种同时解决“失败信用该落在哪一段”和“多任务更新如何不掰弯已掌握速度场”的闭环权重演化方法。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改这个环节而不是别处：论文没有去改VLM编码器、没有加测试时裁判、也没有换动作解码器，而是把改动集中在“Action-Expert LoRA的更新信号”上。理由是诊断显示崩塌发生在两个可定位的环节：失败轨迹的信用被广播到整条轨迹（轨迹层面），以及多任务梯度在共享速度场里互相干扰（参数层面）。因此SOLVER用三个算子分别对应：Operator 1把失败轨迹在分歧点切开，只惩罚分歧后的窗口；Operator 2用能力门控的速度信赖域把更新限制在参考速度场附近；Operator 3用多锚点极锥双QP把前沿任务的更新投影到不干扰已掌握锚点的方向。

> **改动逻辑**
>
> 借力点是“本体感受就能定位分歧”：不需要外部裁判，只用标准化后的关节轨迹与归档成功轨迹比较，找到第一次连续三步偏离的位置t_div。代价是这套定位依赖归档里有非零基础支持（p̄0>0），且对镜像对称任务干扰无效。适用边界是：探索型套件（p̄0≤1/2）启用分歧后排斥；多数已解套件（如GR00T-3B，p̄0=0.607）走纯CFM巩固，不启用排斥。

> **借力点、代价与适用边界**
>
> 借力点：Flow-ODE的Grönwall界（Proposition 4.1）把“速度场漂移”与“积分后的动作块漂移”连起来，所以约束速度场就能约束动作输出；极锥投影（Proposition 4.2）保证前沿更新与锚点速度漂移梯度内积非负，并用Lyapunov屏障η_null·ḡ_null抵消二阶漂移。代价：离线训练比ReST慢1.4–2.3×（材料报告3-task π0.5为36.0–39.6 min/gen vs 23.8–27.6 min/gen），但部署保持1.0×。边界：450M SmolVLA上只能防崩塌、两轮内未超过θ0；镜像对称任务（libero_90:64）仍回退。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

SOLVER是一个三代闭环框架（Figure 2、Algorithm 1）：Stage-1对成功轨迹做夹爪因果守卫并更新单调归档，对失败轨迹做无量纲分歧切分；Stage-2在能力门控下做C_p可容许的速度锚定，得到EMA锚点θ_r^anc；Stage-3从θ_r^anc出发解M×M对偶QP，把前沿更新投影到多锚点极锥并加Lyapunov恢复步，得到最终LoRA θ_r。整个流程只更新一个Action-Expert LoRA，推理时无额外模块。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| Stage-1 | θ_{r-1}、练习池S_g^prac、归档A_{r-1,g}、1-shot rollout | 成功归档A_{r,g}；失败轨迹切分为前缀D^{-,pre}、分歧窗口D^{-,fail}、切除尾部；任务分为Core/Frontier |
| Stage-2 | EB统计p̂_g、I_exp、w_rep、速度信赖域R_vel | EMA锚点θ_r^anc |
| Stage-3 | θ_r^anc、g_pos、M个锚点速度漂移梯度G_anc | 最终LoRA θ_r（1.0×推理） |

**操作步骤**

1. **收集与守卫成功**：用θ_{r-1}做1-shot练习rollout，按R(τ)分成功/失败。对成功轨迹检测犹豫t_commit并施加夹爪因果守卫：前缀中≥6帧闭合或出现抓取-释放循环则标记为有效Subgoal 1抓取（ω_t≡1，I_det=0）；只有空手犹豫（I_det=1）才衰减。已解种子进入单调Pareto最短归档A_{r,g}并从失败池退役。
2. **失败轨迹分歧切分**：用归档成功轨迹的逐通道标准差σ+标准化关节轨迹q̃=q/max(σ+,10^-3)，在t∈[0.08,0.55]L_ref内找第一次连续三步满足d_t>max(1.15ρ̄_t, median(ρ̄), 0.35)的位置t_div。失败轨迹切成共享前缀[0,c_pre)、分歧窗口[t_div,t_end)、切除尾部[t_end,L^-)，其中c_pre=max(t_div,⌊0.45L_ref⌋)，t_end=min(L^-,⌈1.60L_ref⌉)。
3. **经验贝叶斯分区与能力门控**：由(S_g,E_g)、归档计数N_g^+、绕行比例f_det(g)和代数r计算p̂_g=(S_g+1)/(E_g+2)、u_g、s_epi、γ_r；按Eq.(7)把任务分为Core锚点集G_anc与前沿集G_front。由第一代练习能力p̄0=|G|^-1 Σ p̂_{0,g}定义I_exp=I[p̄0≤1/2]：I_exp=1启用比例探索与分歧后排斥，I_exp=0走纯CFM巩固。
4. **Phase I：速度信赖域更新**：最小化L_g^P1=L_imp^+ + L_rep + λ_TR^+ R_vel^+ + λ_TR^- R_vel^-，其中R_vel是掩码速度漂移的均方（Eq.10），锚定在A_{r,g}∪D_{r,g}^{-,pre}上；|G|≤4用Gram PCGrad，|G|>4用支持度加权。得到EMA锚点θ_r^anc。
5. **Phase II：极锥双QP巩固**：从θ_r^anc出发，形成加权梯度g_pos与M个锚点速度漂移梯度G_anc，解M×M对偶QP（Eq.12，50–150次CCD扫描，ε=10^-12）得g_pos^⊥=g_pos+G_anc λ*，步长取-g̃_step=-(g_pos^⊥+η_null ḡ_null)，用AdamW更新LoRA得到θ_r。

**公式**

```text
r_θ(s,A) ≜ exp(clip((ℓ_CFM(θ_ref)−ℓ_CFM(θ))/τ_r, −2, 2))
```

**白话：**白话解释：这是结果广播RL里替代对数概率的“损失下降比”。ℓ_CFM是流匹配损失，θ_ref是冻结参考策略，τ_r是温度。r_θ>1表示当前策略比参考策略在该(s,A)上拟合得更好。论文用它说明：当r_θ进入(1+ε,e^2)时，正优势被裁剪而负优势未裁剪，共享前缀的拟合被限制在1+ε。

**公式**

```text
‖Â_θ(s,ξ)−Â_{θ_ref}(s,ξ)‖_2 ≤ C_p e^{L_v} (E_{u∼p}[‖Δv_θ(x_u^ref,u|s)‖_2^2])^{1/2}
```

**白话：**白话解释：这是Proposition 4.1的Flow-ODE Grönwall界。左边是同一状态s、同一噪声ξ下，更新后策略与参考策略积分出的H步动作块之差；右边是速度场漂移Δv_θ的加权均方根乘以常数C_p e^{L_v}。C_p=(∫_0^1 p(u)^{-1}du)^{1/2}，L_v是速度场局部Lipschitz常数。它说明：只要在参考轨迹上约束速度场漂移，就能约束最终动作块漂移，所以速度信赖域R_vel是有效的代理。

> **贯穿例子：一条失败的双阶段抓取轨迹**
>
> 假设任务是把两个摩卡壶放到炉子上（libero_10:08）。策略先接近并抓住第一个壶（前段有效），在t=95附近抓取失败。旧做法把整条轨迹标为失败并广播负优势，于是“接近+抓取”这段有效前缀也被压低。SOLVER先用归档成功轨迹标准化关节轨迹，在t=95检测到连续三步偏离，于是把[0,c_pre)作为共享前缀锚定（不惩罚），只对[t_div,t_end)的分歧窗口施加排斥（w_rep>0），尾部直接切除。同时夹爪守卫看到t∈[110,200)有闭合帧，判定Subgoal 1抓取有效，ω_t=1，避免把精确放置时的停顿误判为犹豫而截断。这样下一轮更新只修正“抓取失败”这一段，保留已经学会的接近与抓取。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：三个流匹配VLA——3.0B GR00T-N1.5-3B（7-DoF Franka，MuJoCo，LIBERO-10四代）、3.3B π0.5（7-DoF Franka的3-task/10-task LIBERO，以及14-DoF双臂RoboTwin 2.0）、450M SmolVLA（12-DoF RoboCasa365六个未见厨房）；外加24任务零样本LIBERO-PRO。对比七个基线（ReST、ReST+L2-SP、ReST+PCGrad、ConSFT、Diffusion-DPO、FPO、SimpleVLA-RL）、Archive-Only和算子消融，全部共享相同LoRA位置、1-shot预算、SHA-256 CRN未见种子和1.0×推理。

*主结果摘录（数字均来自材料Table 1–3）*

| 套件/设置 | 基线表现 | SOLVER表现 | 关键条件 |
| --- | --- | --- | --- |
| GR00T-3B 4-Gen LIBERO-10 Target-4（N=80/seed，Base 61.25%） | ReST Gen4 44.58±8.13；ReST+PCGrad 52.50±10.90；ConSFT 51.25；SimpleVLA-RL 63.75；FPO 41.25；Diffusion-DPO 21.25 | 69.17±4.73 → 70.83±3.15 → 71.25±1.25 → 73.33±3.82（唯一单调） | 3-seed；p̄0=0.607⇒I_exp=0，纯CFM巩固 |
| GR00T-3B Full 10-Task（N=200，Base 82.50%） | 基线57.50–77.00，遗忘12.93–33.62 | 88.00（+5.50 pp，p1=0.035），Mastered-6遗忘5.17 | S1 G4审计 |
| π0.5 3-Task LIBERO（N=80/seed，Base 21.25%） | ReST 41.67±2.60；ConSFT 56.25±8.75；SimpleVLA-RL 31.67±11.81；Diffusion-DPO 0.00 | 63.75±5.45 Micro；60.00±5.07 Macro；Base Fgt 25.5 | 3-seed；I_exp=1 |
| π0.5 10-Task LIBERO（N=220/seed，Base 25.91%） | ReST+PCGrad 41.67±2.58；SimpleVLA-RL 43.79±6.53；Task38 31.7±27.4 | 46.21±2.05 Micro；Task38 69.2±3.8 | 3-seed；5 LIBERO-90+4 Goal-OOD+1 Spatial-OOD |
| 450M SmolVLA RoboCasa365（N=120/seed，Base 23.33%） | 全部基线6.67–15.00，遗忘57.1–75.0 | 19.72±1.92，遗忘27.38±7.43；w_neg=0 S1 23.33 | 3-seed；6未见厨房 |
| 3.3B π0.5-RT RoboTwin 2.0（N=70/seed，Base 27.14%） | SimpleVLA-RL S1 38.57；ReST 32.86；PCGrad 30.00 | S1 40.00；3-seed 36.67±2.97（+9.52 pp，p=0.0029） | 14-DoF双臂；5任务 |
| 零样本LIBERO-PRO（N=144，Base 40.97%） | ReST 42.36；w_neg=0 43.06 | 10-task SOLVER 45.83（+4.86 pp，p=0.039，ret 98.31） | 24任务反事实；3-task训练下SOLVER 42.36落后 |

数字解读：最核心的观察是“单调性”。在GR00T-3B四代上，SOLVER是唯一从61.25%一路升到73.33%的方法，而所有正样本基线在Gen 1后回退，未锚定RL震荡或崩塌。在π0.5 3-task上，未切分的负向推动基线在Gen 2崩塌（SimpleVLA-RL 68.6%遗忘），SOLVER以63.75%领先。在10-task上，SimpleVLA-RL把Core Task 38从71.7%打到31.7%±27.4%（Seed-2为0.0%），SOLVER保持在69.2%±3.8%。在450M SmolVLA上，所有基线跌到6.67–15.00%，SOLVER以19.72%±1.92%排第一，但注意它仍低于Base 23.33%——论文自述这是“防崩塌但两轮内未超过θ0”。零样本LIBERO-PRO上，10-task训练时SOLVER 45.83%领先，但3-task训练时SOLVER 42.36%反而落后于w_neg=0的45.83%和Pos.-Only Vel. TR的46.53%，说明排斥要借助多任务多样性才利于OOD迁移。

> **读数字前先看条件**
>
> 这些数字不是同一条件下的横向排名：GR00T-3B的Target-4是3-seed（N=80/seed），Full 10-Task是S1（N=200）；π0.5 3-task和10-task是3-seed，RoboTwin 2.0的40.00%是S1而36.67%是3-seed；SmolVLA的Seed 1用了较早的core修订（两个锚点），Seeds 2–3用冻结的Table 4 core。此外I_exp门控意味着GR00T-3B走纯CFM巩固、π0.5/SmolVLA/RoboTwin走探索+排斥，两者不是同一套运行配置。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持GR00T-3B四代单调上升；S2支持π0.5 3-task的3-seed领先；S3支持450M SmolVLA上SOLVER排第一但未超过Base。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **w/o Failure Repulsion（w_neg=0）** ｜ 状态：已报告
  - 设置：在π0.5 3-task/10-task和RoboTwin 2.0上关闭分歧后排斥
  - 结果：3-task -11.67 pp（p=0.0056）；10-task -7.12 pp；RoboTwin S1 -8.57 pp
  - 判断：在探索型套件（p̄0≤0.50）上，分歧后排斥是主要增益来源
- **w/ Forced Repulsion（w_neg=0.48，强制I_exp=1）** ｜ 状态：已报告
  - 设置：在GR00T-3B（p̄0=0.607）上强制启用排斥
  - 结果：Gen-1 SR -12.50 pp（S1 71.25%→58.75%）
  - 判断：能力门控是必要的：多数已解套件上排斥有害
- **w/o Gripper Guard** ｜ 状态：已报告
  - 设置：去掉夹爪因果守卫
  - 结果：GR00T-3B Gen1→2 -5.00 pp；libero_10:09从70%→40%（守卫版75%）
  - 判断：夹爪守卫防止Subgoal 1误截断
- **w/o Polar-Cone Projection** ｜ 状态：已报告
  - 设置：去掉Phase II极锥双QP
  - 结果：相对匹配S1 w_neg=0（55.00%）Macro -5.00 pp，Base遗忘+11.8 pp
  - 判断：极锥投影保护已掌握锚点
- **w/o Causal Prefix Guard** ｜ 状态：已报告
  - 设置：去掉因果前缀守卫
  - 结果：Macro SR -3.33 pp
  - 判断：前缀守卫有贡献
- **w/o Competence Gating** ｜ 状态：已报告
  - 设置：去掉能力门控
  - 结果：Macro SR -1.67 pp
  - 判断：门控有贡献但幅度较小
- **Archive-Only Control** ｜ 状态：已报告
  - 设置：只做归档模仿，不加SOLVER算子
  - 结果：3-seed落后SOLVER -20.00 pp（S1 -22.50 pp）
  - 判断：仅归档不足以支撑递归增益
- **Pos.-Only Vel. TR** ｜ 状态：已报告
  - 设置：只在成功归档上做速度信赖域，不用失败前缀与QP
  - 结果：RoboTwin Gen2 28.57%（回退）；LIBERO-PRO 3-task 46.53%
  - 判断：正样本速度锚定在部分设置下不足，且OOD上可优于完整SOLVER
- **LoRA秩敏感性（r_eff=8 vs r=32）** ｜ 状态：已报告
  - 设置：10-task π0.5，w_neg=0巩固探针，SVD投影降秩
  - 结果：r_eff=8 Gen2 44.09% vs r=32 39.55%（+4.55 pp）
  - 判断：低秩正则与速度锚定互补
- **4代小任务边界（π0.5 3-task）** ｜ 状态：已报告
  - 设置：N=80，S1，B_r=111
  - 结果：ReST/PCGrad到Gen4升至51.25%/63.75%；w_neg=0停在53.75–55.00%
  - 判断：小任务高练习量下累积归档可让基线爬升，SOLVER优势缩小
- **镜像对称任务干扰（libero_90:64）** ｜ 状态：已报告
  - 设置：10-task LIBERO逐任务分解
  - 结果：SOLVER从65.0%回退到40.0%（S1），3-seed 48.3%
  - 判断：论文自述的剩余失效模式，非消融项
- **近零基础支持任务（place_container_plate）** ｜ 状态：已报告
  - 设置：RoboTwin 2.0，Base 1/14=7.1%
  - 结果：所有方法Gen2均为0/14
  - 判断：分歧定位需要非零基础支持
- **450M容量上限** ｜ 状态：已报告
  - 设置：SmolVLA两轮1-shot
  - 结果：SOLVER 19.72%±1.92% vs Base 23.33%，w_neg=0 S1 23.33%
  - 判断：防崩塌但未超过θ0
- **更长递归轮次（>4代）与真实硬件部署** ｜ 状态：材料缺失
  - 设置：材料未提供
  - 结果：论文自述为未来工作
  - 判断：现有材料不足以判断

分析：消融呈现清晰的“条件依赖”结构。分歧后排斥在探索型套件（π0.5、RoboTwin）上贡献最大（-7到-12 pp），但在多数已解的GR00T-3B上强制启用反而-12.50 pp，所以能力门控I_exp不是装饰而是开关。极锥投影主要保护锚点（去掉后Base遗忘+11.8 pp），夹爪守卫防止把精确放置误判为犹豫。Archive-Only落后20 pp说明“只归档不修信用”不够。值得注意的是，w_neg=0在SmolVLA S1上达到23.33%（与Base持平），在LIBERO-PRO 3-task上45.83%优于完整SOLVER的42.36%，说明排斥并非在所有设置下都占优，论文也据此指出多任务多样性是排斥帮助OOD迁移的前提。

**论文自述局限（§6 Limitations and Future Work）**

- 450M SmolVLA上，自动认知收缩防止了基线崩塌，但两轮1-shot内未超过θ0，需要容量感知的课程预热。
- 分歧定位需要非零基础支持（p̄0>0），且尚不能解决镜像对称任务干扰（Appendix G）。
- 主要递进用3-seed CRN池，次要消融用1-seed CRN审计、2–4个模拟轮次；扩展到更长时域和力安全物理部署仍是未来工作（Appendix H）。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在只有二元结果、1.0×推理的设定下，SOLVER在GR00T-3B四代上保持单调增益（61.25%→73.33%±3.82%），是唯一单调的方法。
- 在π0.5 3-task/10-task、RoboTwin 2.0和450M SmolVLA上，SOLVER在3-seed或S1条件下领先七个基线，并降低配对技能遗忘。
- 分歧切分+能力门控排斥+速度锚定+极锥双QP的组合，在消融中每一项都有可测贡献，且I_exp门控在多数已解套件上避免排斥伤害。
- 部署保持1.0×基础VLA延迟，无测试时VLM或检索。

**结论成立的条件**

- 只更新一个Action-Expert LoRA，冻结VLM/视觉编码器，FP32 LoRA，共享1-shot预算与CRN评估。
- 分歧定位依赖归档中有非零基础支持（p̄0>0）；探索型套件（p̄0≤1/2）启用排斥，多数已解套件走纯CFM巩固。
- 主要递进结论基于3-seed CRN池；部分S1审计（如GR00T Full 10-Task、RoboTwin 40.00%）是单种子。
- 所有实验在MuJoCo和SAPIEN 3.0模拟器中进行，未做真实硬件部署。

**仍不确定或未覆盖的部分**

- 450M SmolVLA上两轮内未超过θ0，更长轮次或容量感知课程是否能带来净增益，材料未报告。
- 镜像对称任务（libero_90:64）回退，论文自述尚未解决。
- 近零基础支持任务（place_container_plate）所有方法均为0/14，分歧定位失效。
- 超过4代的递归、真实机器人部署、力安全约束，材料未提供。
- 3-task训练下SOLVER在LIBERO-PRO上落后于w_neg=0和Pos.-Only Vel. TR，排斥的适用边界仍需更细的条件刻画。

> **带走一句话**
>
> SOLVER的贡献不是“又一个RL配方”，而是把VLA递归自改进的崩塌拆成可定位的信用分配与速度场漂移两个环节，并用分歧切分、能力门控锚定和极锥投影分别修好——但它的增益有明确条件：需要非零基础支持、探索型套件、以及足够的多任务多样性。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.2 第1段 / Table 1A — “SOLVER is the sole monotonic method, rising from $61.25\%$ to $\mathbf{73.33\%\pm 3.82\%}$” 支持：GR00T-3B四代上SOLVER是唯一单调上升的方法
- **[S2]** §5.2 第2段 / Table 2A — “Three-seed SOLVER ( $240$ eps) leads both rounds at $\mathbf{63.75\%\pm 5.45\%}$ Micro” 支持：π0.5 3-task上3-seed SOLVER领先
- **[S3]** §5.3 第1段 / Table 1B — “Epistemic shrinkage $s_{\mathrm{epi}}$ keeps $3$ -seed SOLVER ( $360$ eps) #1 at $\mathbf{19.72\%\pm 1.92\%}$” 支持：450M SmolVLA上SOLVER排第一但低于Base 23.33%
- **[S4]** §5.4 第1段 — “disabling repulsion ( $w_{\mathrm{neg}}=0$ ) on $3.3$ B under-solved suites ( $\bar{p}_{0}\leq 0.50$ ) drops $-11.67$ pp” 支持：探索型套件上关闭排斥导致显著下降
- **[S5]** §5.4 第1段 — “forcing ungated repulsion ( $w_{\mathrm{neg}}=0.48$ , S1) on GR00T-3B ( $\bar{p}_{0}=0.607$ ) cuts Gen- $1$ SR by $-12.50$ pp” 支持：多数已解套件上强制排斥有害，能力门控必要
- **[S6]** §6 Limitations and Future Work — “Divergence localization requires non-zero base support ( $\bar{p}_{0}>0$ ) and does not yet resolve mirror-symmetric task interference” 支持：论文自述分歧定位的适用边界与镜像对称失效
- **[S7]** §5.2 第2段 / Table 3 — “under narrow $3$ -task training, repulsion ( $42.36\%$ ) trails $w_{\mathrm{neg}}=0$ ( $45.83\%$ ) and Pos.-Only Vel. TR ( $46.53\%$ )” 支持：3-task训练下SOLVER在零样本LIBERO-PRO上落后，排斥需多任务多样性
- **[S8]** §4.1 第1段 — “we localize where failure $\tau^{-}=\{q_{t}^{-}\}_{t=0}^{L^{-}-1}$ departs from archived successes” 支持：分歧定位只用本体感受与归档成功轨迹，无需外部裁判

**论文自述局限**

- 450M SmolVLA上自动认知收缩防止了基线崩塌，但两轮1-shot内未超过θ0，需要容量感知的课程预热。
- 分歧定位需要非零基础支持（p̄0>0），且尚不能解决镜像对称任务干扰（Appendix G）。
- 主要递进用3-seed CRN池，次要消融用1-seed CRN审计、2–4个模拟轮次；扩展到更长时域和力安全物理部署仍是未来工作（Appendix H）。

**建议后续验证**

- 在超过4代的递归轮次上验证SOLVER的单调性与遗忘曲线，尤其是450M SmolVLA是否能在容量感知课程后超过θ0。
- 在真实机器人硬件上验证1.0×推理与离线训练开销，并加入工作空间安全边界、关节速度/力矩限制和急停监督。
- 针对镜像对称任务（如libero_90:64）设计专门的干扰检测或任务分组机制，验证能否消除回退。
- 在近零基础支持任务（如place_container_plate）上验证分歧定位的替代方案或课程预热。
- 在更多任务多样性与更窄任务集之间系统扫描，刻画排斥（w_neg）对零样本OOD迁移的适用边界。


## 论文图表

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

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
