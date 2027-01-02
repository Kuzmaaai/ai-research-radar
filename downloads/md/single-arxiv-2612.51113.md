# Sign-Symmetric Perturbation Credit for RLVR: Reward-Free Neutrality and Conflict Reasoning Without CoT Grading

> 单篇精读 · SINGLE

**核心主张：**用冻结参考模型对无标签前提扰动做符号对称信用分配，免CoT打分提升RLVR冲突推理。

- 作者：Ziyang Xu、Haitian Zhong、Hao Zhou、Hao Qin、Chenhan Jin、Shengze Xu、Tieyong Zeng
- 机构：未注明
- 发布时间：2027-01-01
- 来源：arXiv preprint · cs.LG
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.51113v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

可验证奖励强化学习（RLVR）用确定性验证器给最终答案打分，不需要价值网络就能提升推理能力，GRPO 与 Dr.GRPO 是代表做法。但论文指出，当提示前提被扰动或反参数化时（例如把骑士与无赖规则反转），把同一个标量优势广播到所有 token 的“均匀信用”会同时暴露两个耦合故障：一是模型口头复述规则却执行错误，二是对失败轨迹所有 token 施加负更新会侵蚀开放词表的模式 token，造成熵爆炸与 KL 膨胀。

论文给出的诊断数字很直观：Llama-3.1-8B-Instruct 在规则反转的骑士与无赖题上，63.4% 的轨迹口头说出了覆盖规则，却只解出 6.9%（Pass@8 为 42.0%）；Qwen3-8B 在标准规则下解出 81.5%，规则反转后跌到 31.8%（Pass@8 85.5%），而口头复述率高达 98.8%。这说明问题不在“没看见规则”，而在信用分配没有把梯度集中到真正与前提耦合的步骤上。

另一条看似直接的出路是给思维链（CoT）文本打分，用过程奖励模型或 LLM 裁判替代均匀信用。但论文强调，对 CoT 施加优化压力会诱发混淆与可监控性下降。于是论文要回答两个问题：什么对称性可以阻止无奖励信号下的 Goodhart 漂移？能否在不给 CoT 打分的前提下，用冻结参考对比把信用定位到前提分叉处？

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 LLM 基础中的 RLVR 信用分配与推理忠实性方向，具体任务是：在只有最终答案 0/1 验证器、不检查 CoT 文本的设定下，改进 token 级优势加权，使模型在前提被扰动（规则反转、符号数学编辑）时仍能正确执行前提，同时不破坏标准任务与指令遵循能力。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 训练输入 | 提示 x 及其无标签最小前提编辑 x̃（答案不同，但从不访问 x̃ 的标签 ỹ*） |
| 模型输出 | π_θ(y\|x) 生成 CoT 与最终答案 a(y) |
| 奖励信号 | 确定性 L0 验证器 V(x,y)∈{0,1}，只看最终答案，零 CoT 检查 |
| 成功标准 | 冲突类拆分（KK-Conflict、GSM-P1/P2）Pass@1 提升，同时长度、截断、Pass@8、IFEval-OOD 与忠实性诊断不退化 |

评测套件是 SHA-256 冻结的零泄漏多域集合：960 条训练、1,570 条留出，覆盖算术（GSM-Symbolic 模板拆分、GSM8K-Std）、SAT 验证的骑士与无赖（标准规则、规则反转、5 人 OOD）以及 250 条零样本 IFEval。所有奖励与指标都由纯 Python 确定性验证器给出，没有 LLM 裁判。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有 RLVR 做法卡在“信用粒度”上。GRPO 与 Dr.GRPO 把组内相对优势 A_i 广播到轨迹的每个 token：正优势强化整条轨迹（包括捷径与模板化套话），负优势惩罚整条轨迹（包括本应保留的开放词表模式 token）。在前提冲突场景下，真正需要被强化的“前提分叉”步骤与大量样板脚手架被同等对待，于是出现口头复述与执行脱节，以及负样本熵爆炸。

**既有路线及其局限**

- 均匀 token 信用（GRPO / Dr.GRPO）：实现简单、无需 critic，但把提示耦合步骤与样板混为一谈，负更新侵蚀模式 token，导致 KL 膨胀与截断。
- CoT 打分（PRM / LLM 裁判）：能细粒度定位步骤，但对 CoT 施加优化压力会诱发混淆、损害可监控性，且引入额外模型与成本。
- 推理期对比引导（Contrastive Decoding、CFG、CAD）：在推理时对比提示，不改变训练信用分配，无法解决训练期的负样本熵爆炸。
- 高熵掩码（High-Entropy 80/20）：按熵选 token，但论文的控制实验显示其冲突增益低于局部扰动信用。
- 特权数据增强（DataAug）：需要扰动标签 ỹ*，且把冲突暴露量减半（4+4 而非 8 条原提示）。

> **缺口一句话**
>
> 均匀信用在前提冲突下既定位不了该强化的步骤，又用负更新侵蚀模式 token；而给 CoT 打分又会带来混淆风险——缺的是一种不给 CoT 打分、不引入额外权重、还能保持无奖励中性（零期望噪声梯度）的 token 级信用定位方法。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“token 级优势加权”这个环节，而不是改验证器、改采样或加裁判。理由有三：第一，验证器只看最终答案已经是零 CoT 检查，问题出在优势如何分配到 token；第二，训练时已经有一次冻结参考模型的 KL 前向，可以“顺路”复用，不增加权重或 rollout；第三，只要权重对正负优势对称，就能在无奖励信号下保持期望梯度为零，避免 Goodhart 漂移。

> **改动逻辑**
>
> 对每条训练提示 x 配一个无标签最小编辑 x̃（答案不同但不给标签）。用冻结参考模型 π_ref 在 x̃ 上做一次无梯度 prefill，得到每个 token 的前提提升 Δ_ref = log π_ref(y_t|x) − log π_ref(y_t|x̃)。|Δ_ref| 大的 token 是提示耦合步骤或前提分叉，≈0 的是样板脚手架。用对称的 log(1+|Δ_ref|) 做显著性，再归一化成均值 1 的权重 w，乘到优势上。因为 w 只依赖 |Δ_ref| 而不依赖优势正负，正负分支乘子相同，定理 1 保证无奖励条件下期望优势为零、期望 on-policy 梯度为零。

> **借力点、代价与适用边界**
>
> 借力点：复用 KL 前向中已有的 log π_ref(y|x)，只需对 x̃ 多一次无梯度前向；冻结参考权重通过关闭 LoRA 适配器获得，零额外权重。代价：每步多一次 teacher-forced 前向（Llama 243.3 vs. 226.4 分钟，Qwen3-8B 310.5 vs. 291.2 分钟）。边界：需要训练时可构造无标签局部扰动 x̃（符号数学、形式逻辑、代码测试、检索上下文较自然）；定理 1 的精确中性只对单 epoch 全批 on-policy 成立，多 epoch off-policy PPO 裁剪会破坏中性；实验只覆盖 4B–8B 稠密模型、rank-32 LoRA、100 步。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

Premise-Lift 的流程可以概括为：采样一组 rollout 并用 L0 验证器打分得到组内优势；在冻结参考模型上对原提示与编辑提示各做一次前向，得到逐 token 前提提升；把提升转成对称、对数压缩、均值 1 的权重；用加权优势做裁剪 PPO 更新，同时保留 k2 KL 惩罚。整个过程不检查 CoT 文本，不增加 rollout，不增加模型权重。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 采样与打分 | 提示 x，策略 π_θ_old | G 条 rollout {y_i}，最终答案奖励 r_i∈{0,1} |
| 组内优势 | 奖励 r_i | A_i = r_i − r̄（Dr.GRPO）或 (r_i − r̄)/(σ+ε)（GRPO）；σ<1e-6 的组 A_i=0 |
| 冻结参考提升 | x, x̃, y_i, 冻结 π_ref | Δ_ref_{i,t} = (log π_ref(y_t\|x) − log π_ref(y_t\|x̃))·m |
| 对称权重 | Δ_ref | w_{i,t}，每条轨迹均值 1 |
| 策略更新 | 加权优势 Ã=A·w，裁剪 PPO，k2 KL | 更新后的 LoRA 参数 |

**操作步骤**

1. **采样与验证**：对每条提示 x 采样 G=8 条 rollout，用确定性 L0 验证器只看最终答案给出 r_i∈{0,1}，计算组内优势 A_i；组内标准差小于 1e-6 的非活跃组令 A_i=0。
2. **冻结参考双前向**：在关闭 LoRA 适配器的冻结 π_ref 上，对原提示 x 与无标签编辑 x̃ 各做一次无梯度前向，得到逐 token 对数概率差 Δ_ref_{i,t}（式 1）。
3. **对称显著性加权**：计算 s=log(1+|Δ_ref|)，按轨迹均值归一化并裁剪到 [0, w_max]，做 floor 混合 q=α+(1−α)·s̃，再除以轨迹均值得到均值 1 的权重 w（式 3）。
4. **加权 PPO 更新**：用 Ã_{i,t}=A_i·w_{i,t} 计算裁剪 PPO 代理损失，加上 k2 KL 惩罚（式 4），在 float32 LoRA 上做一步更新，梯度裁剪 1.0。

**公式**

```text
Δ_ref_{i,t} = (log π_ref(y_{i,t} | x_i, y_{i,<t}) − log π_ref(y_{i,t} | x̃_i, y_{i,<t})) · m_{i,t}
```

**白话：**同一个已生成 token，在冻结参考模型下“原提示给它的概率”比“编辑提示给它的概率”高多少。差得越大，说明这个 token 越依赖原提示的前提；差接近 0，说明它是两种提示下都一样的样板。m 是有效 token 掩码。

**公式**

```text
s_{i,t}=log(1+|Δ_ref_{i,t}|)·m_{i,t}，q_{i,t}=(α+(1−α)·s̃_{i,t})·m_{i,t}，w_{i,t}=(q_{i,t}/q̄_i)·m_{i,t}，Ã_{i,t}=A_i·w_{i,t}
```

**白话：**先对提升取绝对值再取 log(1+·)，既保留小提升的敏感度，又把 M nat 的提示回声压缩到 O(log M / M)；s̃ 是按轨迹均值归一化并裁剪后的显著性；q 用 α 做下限混合，保证中性 token 也有非零权重；最后除以轨迹均值，使每条轨迹权重平均为 1，从而保持 GRPO 的均值与 Dr.GRPO 的 token 和不变。

> **贯穿例子：3 人规则反转骑士与无赖题 inv_21**
>
> 提示 x 声明“本岛规则反转：骑士总说谎，无赖总说真话”，三人 Scarlett、Aiden、Chloe 各说一句话；编辑 x̃ 只把规则句改回标准规则，Aiden 的正确答案从无赖翻成骑士。训练时模型对 x 采样 8 条 rollout，其中 3 条答对、5 条答错，组内优势 A_i 为正或负。冻结 π_ref 对 x 与 x̃ 各前向一次：规则句和“Aiden is a knave”这类前提耦合 token 的 |Δ_ref| 大，得到较高权重；而“Let me think step by step”这类样板 token 的 Δ_ref≈0，权重被压到 α/q̄<1。于是正优势更集中在前提分叉步骤，负优势对样板的惩罚被削弱。论文报告在 Qwen3-8B 三个种子上，Premise-Lift 解出 18/24 条 rollout，Dr.GRPO 为 11/24，Base 为 1/8。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：四个开源模型（Qwen3-8B、Qwen3-4B、Llama-3.1-8B-Instruct、Qwen2.5-7B-Instruct），共 44 次运行（4 次 Base + 40 次训练），统一 P=16、G=8、100 步、L_max=1536、PPO ε=0.2、k2 KL、float32 LoRA（r=32, α=64）、Premise-Lift (α, w_max)=(0.4, 2.5)，在 1,570 条留出项上以 K=8 评估。基线包括匹配学习率与稳定学习率的 GRPO/Dr.GRPO，以及 DataAug、Empty-CFG、High-Entropy 80/20、Non-Semantic Edit 等控制。

*主结果摘录（Table 2，seed 2027；Composite Conflict 为 3 种子均值±SD）*

| 模型/方法 | KK-Conflict P@1/P@8 | KK-5p P@1/P@8 | Comp. Conf. P@1 | Len/RL |
| --- | --- | --- | --- | --- |
| Qwen3-8B Base | 31.8/85.5 | 18.6/68.0 | 62.1 | 0.98× |
| Qwen3-8B GRPO | 51.8/98.5 | 30.8/84.5 | 71.3 | 1.00× |
| Qwen3-8B Dr.GRPO | 47.8/95.0 | 29.6/84.5 | 69.6±1.6 | 0.98× |
| Qwen3-8B Premise-Lift (Dr.GRPO) | 57.1/99.5 | 36.1/91.5 | 72.8±1.8** | 0.99× |
| Qwen3-4B Dr.GRPO | 28.6/83.5 | 15.8/57.5 | 57.0 | 1.00× |
| Qwen3-4B Premise-Lift (Dr.GRPO) | 41.9/93.0 | 25.2/77.0 | 63.2 | 1.01× |
| Llama-3.1-8B Dr.GRPO | 8.4/45.5 | 3.4/24.0 | 39.9±1.1 | 1.00× |
| Llama-3.1-8B Premise-Lift (Dr.GRPO) | 10.1/51.0 | 3.2/23.5 | 40.4±0.6 | 1.07× |
| Qwen2.5-7B Dr.GRPO | 4.9/26.0 | 1.2/9.0 | 44.9 | 1.00× |
| Qwen2.5-7B Premise-Lift (Dr.GRPO) | 5.9/27.0 | 1.2/8.5 | 45.2 | 1.02× |

> **读数字前先看条件**
>
> 表 2 的逐拆分列是 seed 2027 单种子，Composite Conflict 才是 3 种子均值±SD；** 表示相对最强稳定基线 p<0.01。Qwen3-8B 的 +6.4 pp 是 KK-Conflict 的 3 种子均值差（+6.4±2.5 pp，p≤0.002），Composite 的 +3.2±1.1 pp 是 3 种子均值；Qwen3-4B 的 +13.4 pp 是 KK-Conflict 相对 Dr.GRPO 的差，相对 GRPO 只有方向性的 +0.6 pp（p=0.473）。Llama 与 Qwen2.5 的增益是“温和”的，且 Llama 的 Len/RL 1.07× 超过了 ≤1.05× 的门槛（因为 GRPO/Dr.GRPO 长度缩到 0.86×）。

数字解读：在 Qwen3-8B 上，Premise-Lift 在 3/3 种子上击败 Dr.GRPO，Composite 提升 +3.2±1.1 pp（p≤0.005），KK-Conflict 提升 +6.4±2.5 pp（p≤0.002），5p OOD 提升 +5.9±1.4 pp；在 seed 2027 上还击败 GRPO 7/7 个拆分。在 Qwen3-4B 上相对 Dr.GRPO 提升 +6.2 pp Composite、+13.4/+9.5 pp Conf./5p（p<0.001），相对 GRPO 只是方向性 +0.6 pp。Llama 在稳定学习率下 3 种子均值 40.4±0.6% vs. 39.9±1.1%，SD 低 1.8×，KL 低 2–12×；Qwen2.5 相对 Base +3.7 pp（p<0.001），相对 Dr.GRPO +0.2 pp（p=0.730）。控制实验显示，即使语义保持的 Non-Semantic Edit 也能拿到 KK-Conflict +7.4 pp（55.2%，p<0.001），说明局部冻结参考扰动贡献了大部分增益，语义翻转与冻结锚定只加方向性增量（+1.5 pp Composite，p=0.068）。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持 Qwen3-8B 的 3 种子复现与相对 Dr.GRPO 的增益；S2 支持 Qwen3-4B 相对 Dr.GRPO 的强增益与相对 GRPO 的方向性；S3 支持 Non-Semantic Edit 已捕获大部分增益、语义翻转只加方向性增量。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **符号对称 vs. 非对称（Premise-Lift (Asym.)）** ｜ 状态：已报告
  - 设置：用 ReLU(±Δ_ref) 按优势正负分别加权，其余同 Premise-Lift
  - 结果：Qwen3-8B KK-Conflict 81.8% vs. 57.1%，但 KL 1.9e-2 vs. 9.2e-4，长度 1.05×/1.02×，截断 39.0%；Llama 上 KL 3.2e-2 vs. 3.0e-3，长度 1.08×/1.25×
  - 判断：非对称加权能靠偏置换取冲突分数，但破坏无奖励中性，KL 与长度代价显著；对称性把 KL 压低 11–20×
- **冻结参考 vs. 漂移参考（Premise-Lift (Drifting, Sym.)）** ｜ 状态：已报告
  - 设置：用 π_θ_old 而非冻结 π_ref 计算 Δ，其余对称
  - 结果：Qwen3-8B KK-Conflict 55.8% vs. 57.1%，5p 31.2% vs. 36.1%，Composite 72.8% vs. 72.8%；冻结参考在 5p 上 +4.9 pp（p<0.001），Composite +1.2 pp
  - 判断：冻结参考带来方向性增量，但主要增益来自局部扰动本身
- **语义翻转 vs. 语义保持编辑（Non-Semantic Edit）** ｜ 状态：已报告
  - 设置：长度匹配、保持语义的局部改写作为 x̃
  - 结果：Qwen3-8B KK-Conflict 55.2%（+7.4 pp vs. Dr.GRPO，p<0.001），Composite +2.9 pp；Premise-Lift 相对它 Composite +1.5 pp（p=0.068）
  - 判断：局部扰动捕获大部分增益；语义翻转的增量是单种子、温和的
- **随机奖励噪声阶梯（Bernoulli(0.5)）** ｜ 状态：已报告
  - 设置：奖励与轨迹独立，检验定理 1 的中性预测
  - 结果：Premise-Lift 保持中性（Llama KL 4.6e-4，+0.4 pp，p=0.596；Qwen3 KL 3.6e-4，+0.5 pp，p=0.500）；Asym. 版本 KL 膨胀 158×/150×，Llama 长度 1.16×/截断 16.7%，Qwen3 Std −18.0 pp
  - 判断：符号对称是零期望噪声梯度的必要条件；非对称版本在噪声下产生漂移与崩溃
- **高熵掩码（High-Entropy 80/20）与 Empty-CFG** ｜ 状态：已报告
  - 设置：Qwen3-8B 控制实验，匹配 rollout 预算
  - 结果：Premise-Lift 相对 High-Entropy 80/20 Composite +4.3 pp、Conf./5p +8.7/+8.0 pp（p<0.001）；相对 Empty-CFG Composite +3.8 pp（p<0.001）
  - 判断：局部冻结参考扰动优于按熵选 token 与空提示对比
- **特权数据增强（DataAug）** ｜ 状态：已报告
  - 设置：用 x 与 x̃ 各 4 条 rollout 并访问 ỹ*
  - 结果：Qwen3-8B Composite 68.0% vs. Premise-Lift 72.8%；Premise-Lift 相对 DataAug +6.1 pp（p<0.001）；Llama 上 41.3% vs. 40.4%（p=0.425）
  - 判断：无标签扰动在 Qwen3-8B 上超过特权增强，在 Llama 上打平
- **多 epoch off-policy PPO 裁剪下的中性** ｜ 状态：未报告
  - 设置：定理 1 只对单 epoch 全批 on-policy（ν≡1）证明精确中性；多 epoch 时 ν≠1
  - 结果：论文在定理 1(iii) 中给出反例：ν>1+ε 时正优势被裁剪为零梯度而负优势未裁剪，即使均匀 GRPO 也破坏中性
  - 判断：精确中性不适用于多 epoch off-policy 设定；论文未做多 epoch 实验
- **70B+ 全参数规模与更长训练步数** ｜ 状态：未报告
  - 设置：论文只覆盖 4B–8B 稠密模型、rank-32 LoRA、100 步
  - 结果：材料未提供该规模与步数下的实验
  - 判断：规模与训练时长的外推性未知
- **语义归因的多随机种子与跨家族复现** ｜ 状态：材料缺失
  - 设置：语义翻转相对 Non-Semantic Edit 的 +1.5 pp Composite 是单种子
  - 结果：论文自述该增量是单种子且温和，多随机种子与跨家族复现留作未来工作
  - 判断：语义翻转的独立贡献尚未被稳健确认

分析：消融把增益拆成两层。第一层是“局部冻结参考扰动”本身：即使编辑保持语义（Non-Semantic Edit），也能在 Qwen3-8B 上拿到 KK-Conflict +7.4 pp，说明主要收益来自把样板 token 的权重压低、把提示耦合 token 的权重抬高，而不是来自语义翻转。第二层是“语义翻转 + 冻结锚定”：相对 Non-Semantic Edit 只加 +1.5 pp Composite（p=0.068，单种子），相对漂移参考在 5p 上 +4.9 pp。符号对称性则不是增益来源，而是稳定性来源：非对称版本在真实任务上分数更高，但在随机奖励噪声下 KL 膨胀 150×/158×、长度与截断失控，在 Llama 上甚至把口头复述推到 98.2%–99.6% 而执行崩溃。定理 1 的噪声阶梯实验正是用这种“无奖励信号下是否漂移”来检验中性。

**论文自述局限（Limitations 五条）**

- 训练时需要无标签局部扰动 x̃；语义反事实难以构造时可用语义保持改写，但语义增量的多随机种子与跨域复现仍是未来工作。
- 每步多一次无梯度 teacher-forced 前向：Llama 243.3 vs. 226.4 分钟，Qwen3-8B 310.5 vs. 291.2 分钟。
- 只覆盖四个 4B–8B 稠密模型、rank-32 LoRA、100 步在线 RLVR（12,800 条 rollout）；70B+ 全参数与更长训练未验证。
- CoT 可监控性诊断（Δ_LB、规则复述）是代理指标，不能保证对抗压力下没有隐蔽编码。
- 定理 1 的精确中性只对单 epoch 全批 on-policy 成立，多 epoch off-policy PPO 裁剪会破坏；语义归因是单种子；骨干依赖（Qwen3-4B vs. GRPO）与低余量场景（Llama、Qwen2.5）仍需研究。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在奖励与轨迹独立的条件下，符号对称是条件优势中性与零期望 on-policy 梯度的充要条件；非对称加权在 Bernoulli(0.5) 噪声下造成 150×/158× 的 KL 膨胀。
- Premise-Lift 用一次冻结参考 prefill 实现无 CoT 打分、无额外 rollout、无额外权重的 token 级信用定位。
- Qwen3-8B 上 3 种子复现：相对 Dr.GRPO Composite +3.2±1.1 pp、KK-Conflict +6.4±2.5 pp；Qwen3-4B 相对 Dr.GRPO +13.4 pp（相对 GRPO 方向性 +0.6 pp）。
- 局部扰动捕获大部分增益：语义保持编辑已得 KK-Conflict +7.4 pp；语义翻转与冻结锚定只加方向性增量。
- Llama 与 Qwen2.5 上增益温和，但 KL/熵更低、SD 更小。

**结论成立的条件**

- 训练时可构造无标签局部扰动 x̃，且不访问其标签。
- 单 epoch 全批 on-policy 更新（ν≡1），PPO 裁剪不活跃；多 epoch off-policy 会破坏精确中性。
- 使用冻结参考 π_ref（关闭适配器）与 float32 LoRA + k2 KL，避免 bfloat16 + k3 的数值失稳。
- 模型规模 4B–8B、rank-32 LoRA、100 步训练；冲突类拆分基础通过率低于 0.5 时混合组才活跃。
- 奖励由确定性 L0 验证器给出，只看最终答案。

**仍不确定或未覆盖的部分**

- 70B+ 全参数规模与更长训练步数下的行为。
- 多 epoch off-policy PPO 裁剪下的中性是否可恢复。
- 语义翻转相对语义保持编辑的独立增量（单种子、p=0.068）能否跨家族复现。
- 骨干依赖：Qwen3-4B 相对 GRPO 只有方向性增益的原因。
- 低余量场景（Llama、Qwen2.5）增益温和的机制与提升空间。
- CoT 可监控性代理指标在对抗压力下的充分性。

> **带走一句话**
>
> 在 RLVR 里，把优势按“冻结参考模型对无标签前提编辑的敏感度”做符号对称加权，就能在不给 CoT 打分的前提下把信用集中到前提分叉处，同时用对称性守住无奖励中性——增益主要来自局部扰动本身，语义翻转只是锦上添花。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §5.2 第 1 段（Three-seed replication and backbone transfer） — “Premise-Lift beats Dr.GRPO on 3/3 seeds (2027–2029) by +3.2 $\pm$ 1.1 pp Comp. ( $p\leq 0.005$ ), +6.4 $\pm$ 2.5 pp KK-Conflict ( $p\leq 0.002$ ), and +5.9 $\pm$ 1.4 pp 5p” 支持：Qwen3-8B 上 3 种子复现的 Composite、KK-Conflict、5p 增益数字。
- **[S2]** §5.3 第 1 段（Qwen3-4B (cross-scale)） — “Premise-Lift hits 63.2%, beating Dr.GRPO by +6.2 pp Comp., +13.4/+9.5 pp Conf./5p ( $p<0.001$ ), and +1.4 pp IFEval ( $p=0.037$ ; 1.01 $\times$ len), vs. a modest directional +0.6 pp over GRPO ( $p=0.473$ ; +1.3/+1.1/+0.9 pp; backbone-dependent).” 支持：Qwen3-4B 相对 Dr.GRPO 的强增益与相对 GRPO 的方向性增益。
- **[S3]** §5.2 第 2 段（Firewalls and two-part decomposition） — “even meaning-preserving Non-Semantic Edit lifts KK-Conflict +7.4 pp (55.2%, $p<0.001$ ) and Comp. +2.9 pp by shielding boilerplate” 支持：语义保持编辑已捕获大部分增益，局部扰动是主要来源。
- **[S4]** §3.2 Theorem 1 第 (i) 条 — “so $\mathbb{E}_{r\mid Y}[\tilde{A}_{i,t}]=0$ $\forall(Y,i,t)$ iff $m_{i,t}^{+}\equiv m_{i,t}^{-}$” 支持：符号对称是条件优势中性的充要条件。
- **[S5]** §6.3 第 2 段（Two-family random-reward ladder） — “Premise-Lift stays neutral (KL $4.6\times 10^{-4}$ , +0.4 pp, $p=0.596$ ); (2) Premise-Lift (Asym.) inflates KL 158 $\times$ ( $7.3\times 10^{-2}$ )” 支持：随机奖励噪声下对称版本保持中性、非对称版本 KL 膨胀 158×。
- **[S6]** §6.3 第 2 段（Two-family random-reward ladder） — “On Qwen3-8B, noise Premise-Lift stays neutral (KL $3.6\times 10^{-4}$ , +0.5 pp, $p=0.500$ , Std 84.8%; real beats it +11.4/+23.9 pp, $p<0.001$ ), while noise Premise-Lift (Asym.) inflates KL 150 $\times$ ( $5.4\times 10^{-2}$ ), crashes Std -18.0 pp ( $p<0.001$ )” 支持：Qwen3-8B 上对称版本中性、非对称版本 KL 膨胀 150× 且 Std 崩溃。
- **[S7]** §5.3 第 2 段（Llama-3.1-8B (3-seed) and Qwen2.5-7B） — “At stable LR (3 seeds, 2027–2029), Premise-Lift yields a modest +0.5 pp lift (40.4 $\pm$ 0.6% vs. 39.9 $\pm$ 1.1%) with 1.8 $\times$ lower SD (2/3 wins, 3/3 lower KL 2–12 $\times$ /entropy; 5/6 across Llama+Qwen3; 2027 +2.0 pp, $p=0.002$ ).” 支持：Llama 上增益温和但 SD 与 KL 更低。
- **[S8]** §5.3 第 2 段（Llama-3.1-8B (3-seed) and Qwen2.5-7B） — “On Qwen2.5-7B, Premise-Lift beats Base (+3.7 pp, $p<0.001$ ), adds +0.2 pp vs. Dr.GRPO ( $p=0.730$ ; +1.0/+1.2 pp Conf.), and tops Dr.GRPO on $\Delta_{\mathrm{LB}}$ (6/6).” 支持：Qwen2.5 上相对 Base 显著、相对 Dr.GRPO 温和。
- **[S9]** §5.2 第 2 段（Firewalls and two-part decomposition） — “premise flips and frozen $\pi_{\mathrm{ref}}$ add a modest single-seed lift over Non-Semantic Edit on all conflict splits (+1.5 pp Comp., $p=0.068$ ; +1.9/+1.3/+1.1 pp; KL $9.2\times 10^{-4}$ vs. $1.2\times 10^{-3}$ ), while freezing $\pi_{\mathrm{ref}}$ over Premise-Lift (Drifting, Sym.) adds +4.9 pp 5p ( $p<0.001$ ) and +1.2 pp Comp.” 支持：语义翻转与冻结锚定只加方向性增量。
- **[S10]** §3.2 Theorem 1 第 (iii) 条 — “PPO clipping ( $\nu_{i,t}>1+\epsilon$ zeros $A_{i}>0$ while keeping $A_{i}<0$ active, and vice versa for $\nu_{i,t}<1-\epsilon$ ) breaks exact clipped neutrality even under uniform GRPO ( $w_{i,t}\equiv 1$ ).” 支持：多 epoch off-policy PPO 裁剪破坏精确中性。
- **[S11]** Limitations 第 2 条 — “the single gradient-free counterfactual prefill under adapter-disabled $\pi_{\mathrm{ref}}$ adds one teacher-forced forward pass per step (243.3 vs. 226.4 min end-to-end on Llama-3.1-8B-Instruct; 310.5 vs. 291.2 min on Qwen3-8B; Appendix C).” 支持：每步多一次前向的计算开销。
- **[S12]** §5.2 第 2 段（Firewalls and two-part decomposition） — “Premise-Lift beats DataAug (+6.1 pp, $p<0.001$ ; $4{+}4$ halves conflict exposure), Empty-CFG (+3.8 pp, $p<0.001$ ), and High-Entropy 80/20 (Wang et al., 2025) (+4.3 pp Comp., +8.7/+8.0 pp Conf./5p, $p<0.001$ ).” 支持：相对 DataAug、Empty-CFG、High-Entropy 80/20 的控制实验优势。
- **[S13]** §6.1 第 1 段（Dual-Regime Entropy and Stability） — “Premise-Lift delays $2.0$ nats 5 steps (step 50) yet aborts step 60 (idealized local contraction, not high-LR immunity)” 支持：匹配学习率下 Premise-Lift 只延迟熵爆炸 5 步，不是高学习率免疫。
- **[S14]** §6.2 第 1 段（Faithfulness and Anti-Cheating Audit） — “It narrows Qwen3’s gap (66.9 $\to$ 42.1 pp; P@8 99.8%), keeps Llama verb. natural (67.6% vs. 63.4%; 98.2%–99.6% under asymmetry), keeps $\rho_{\mathrm{prem}}$ stationary (0.62/0.65), and raises $\Delta_{\mathrm{LB}}$ over Dr.GRPO (6/6 splits on Qwen3/Qwen2.5) and Base (Llama;” 支持：忠实性与反作弊审计：差距收窄、复述自然、Δ_LB 提升。
- **[S15]** §3.1 第 1 段（Formulation of Premise-Lift RLVR） — “Each training prompt $x$ pairs with an unlabelled minimal premise edit $\tilde{x}$ whose answer differs (we never access $\tilde{y}^{*}$ ).” 支持：训练时使用无标签最小前提编辑，不访问编辑标签。
- **[S16]** §3.1 第 3 段（Reward-free-neutral credit） — “Large $|\Delta_{i,t}^{\mathrm{ref}}|$ marks prompt-coupled tokens and premise forks ( $\Delta_{i,t}^{\mathrm{ref}}\approx 0$ marks boilerplate scaffolding).” 支持：Δ_ref 的语义解释：大值标记提示耦合 token，零值标记样板。
- **[S17]** §3.2 Proposition 2 第 1 段 — “preserving GRPO’s mean, Dr.GRPO’s token sum, and group zero-sum ( $\sum_{i\in\mathcal{G}}\frac{1}{T_{i}}\sum_{t}\tilde{A}_{i,t}=0$ ).” 支持：均值 1 归一化保持 GRPO 均值、Dr.GRPO token 和与组零和。
- **[S18]** §5.1 第 1 段（Base Diagnosis and Active Groups） — “all four conflict splits lie on $\bar{p}<0.5$ (4.4%–31.8%), with strong Dr.GRPO gains on Qwen3-4B (+13.4 pp) and Qwen3-8B (+6.4 pp) vs. saturated GSM-Main (89.5%, Figure 2b), not a causal scaling law.” 支持：冲突拆分基础通过率低于 0.5 时混合组活跃，增益集中在这些拆分。
- **[S19]** §6.3 第 1 段（Firewalls on Llama） — “Premise-Lift ties DataAug (41.3%, $p=0.425$ ; Table 6) and beats Empty-CFG (+1.6 pp, $p=0.016$ ; +4.1 pp Std).” 支持：Llama 上相对 DataAug 打平、相对 Empty-CFG 显著。
- **[S20]** §6.3 第 3 段（Bias–grounding frontier） — “Symmetry (vs. Premise-Lift (Asym.)) cuts KL 11–20 $\times$ , len/trunc. (1.08 $\times$ /6.1%; 39.0% 5p), and Std loss.” 支持：对称性相对非对称版本把 KL 压低 11–20×，并减少长度/截断与 Std 损失。

**论文自述局限**

- 训练时需要无标签局部扰动 x̃；语义反事实难以构造时可用语义保持改写，但语义增量的多随机种子与跨域复现仍是未来工作。
- 每步多一次无梯度 teacher-forced 前向：Llama 243.3 vs. 226.4 分钟，Qwen3-8B 310.5 vs. 291.2 分钟。
- 只覆盖四个 4B–8B 稠密模型、rank-32 LoRA、100 步在线 RLVR（12,800 条 rollout）；70B+ 全参数与更长训练未验证。
- CoT 可监控性诊断（Δ_LB、规则复述）是代理指标，不能保证对抗压力下没有隐蔽编码。
- 定理 1 的精确中性只对单 epoch 全批 on-policy 成立，多 epoch off-policy PPO 裁剪会破坏；语义归因是单种子；骨干依赖（Qwen3-4B vs. GRPO）与低余量场景（Llama、Qwen2.5）仍需研究。

**建议后续验证**

- 在 70B+ 全参数模型与更长训练步数下复现 Premise-Lift 的增益与熵稳定性。
- 在多 epoch off-policy PPO 设定下检验符号对称加权是否仍能抑制漂移，或需要何种修正。
- 用多随机种子与跨模型家族复现语义翻转相对语义保持编辑的独立增量（当前 +1.5 pp Composite，p=0.068，单种子）。
- 在代码测试、检索增强与智能体等非符号域构造无标签局部扰动，验证方法的可迁移性。
- 用更直接的 token 级测量检验 Proposition 3 的协方差条件 Cov_t(w, ψ)<0 是否在真实训练中成立。
- 在对抗性提示注入场景下评估前提绑定强化学习与指令层级边界的交互风险。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
