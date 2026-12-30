# Toner: Improving Muon and AdamW with Input Geometry

> 单篇精读 · SINGLE

**核心主张：**用层输入二阶矩对Muon/AdamW做轻量预条件，大batch下省token。

- 作者：Mohamad Amin Mohamadi、Kaiyue Wen、Tianhao Wang、Zhiyuan Li
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.LG
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47176v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

大模型预训练里，优化器的选择直接决定达到目标验证损失要花多少 token。材料指出，矩阵型优化器 Muon 和 SOAP 在若干预训练基准上比 AdamW 用更少 token 达到目标损失，Muon 变体已被 Kimi K2、Kimi K3、DeepSeek-V4 等前沿模型采用。Muon 的动机是控制每步更新后每层输出的变化：对线性层 y=Wx，在谱范数下做最速下降会得到正交化更新，从而对任意单位范数输入都约束输出变化。

问题在于谱范数是数据无关的，它不关心输入 x 的实际分布。论文观察到 transformer 层输入强烈各向异性：在 Muon 训练的 Marin 130M 的 32 个注意力层上，512 维中单个主导方向中位数占平均平方输入范数的 21%。在精确正交更新下，这一个方向就贡献了平均平方输出变化的 21%。正交更新沿每个输入方向移动同样多，因此单一学习率无法在压住主导方向输出变化的同时不拖慢其余方向。

这篇论文值得读的地方在于：它没有改模型结构、没有改前向计算，而是把“每层输入的二阶矩”作为一个轻量预条件规则插进 Muon 和 AdamW 的更新里，并且在大规模预训练（Marin 到 1.2B、modded-nanoGPT）上给出了实测的 token 节省与训练时间开销。对做预训练基础设施的人来说，这是一个“改优化器更新几何”而非“改架构”的路线。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于 LLM 基础研究中的预训练优化器方向：具体是把层输入统计量（输入二阶矩 C=E[xx^T]）引入 Muon 与 AdamW 的更新规则，形成 MuonT 与 AdamT。任务设定是语言模型预训练：输入是每层的权重 W、梯度 G、以及采样到的层输入 X；输出是每步更新后的权重 W_{t+1}。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 线性层权重 W∈R^{d_out×d_in}、随机梯度 G_t、采样输入 X_t∈R^{k_t×d_in} |
| 输出 | 更新后的权重 W_{t+1}，以及维护的状态（输入二阶矩 C_t、动量 P_t 等） |
| 成功标准 | 在相同 token 预算与 batch size 下，最终 C4/FineWeb 验证损失不高于基线；或达到相同损失所需 token 更少；同时训练时间开销可接受 |
| 评测基准 | Marin（130M–1.2B 非嵌入参数，C4 验证损失）与 modded-nanoGPT（162M，FineWeb） |

成功标准在材料中被具体化为两类指标：一是同 batch size 下的最终验证损失对比（nats/token 或 millinats/token 的差），二是把损失差换算成“估计节省的 token 比例”。后者依赖拟合的损失曲线与外推假设，材料在附录 C 中明确交代了这一点。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在“输入统计量怎么用”这个环节上。Muon 的谱范数约束是数据无关的，不区分输入方向；而 transformer 层输入的各向异性意味着主导方向会吃掉大部分输出变化预算。已有工作开始把激活统计量引入 Muon/AdamW，但材料指出三类缺口：有的只在正交化之前用输入统计量，无法直接沿单个输入方向缩放正交化后的更新；有的在正交化前后用同一个输入因子，两个操作无法独立调节；GO-MUON 还要额外估计输出梯度统计量，带来成本。

**前作/既有路线及其局限**

- Muon（谱最速下降）：约束 ||D||_op≤1 是数据无关的，不区分输入方向；在强各向异性输入下，单一学习率无法兼顾主导方向与其余方向。
- Newton–Muon / DoPr-Muon：在累积动量之前用输入二阶矩的正则化逆对每个梯度做预条件，只在正交化前使用输入统计量，不能直接缩放正交化后的更新。
- Wen (2026) 的激活感知 Muon 与 GO-MUON：在正交化前后用同一个输入因子，两个操作被绑定，无法独立调参；GO-MUON 还需估计输出梯度统计量，增加成本。
- K-FAC / FOOF 等输入预条件：给出 G C^{-1} 类方向，但正交化会破坏这种等价性，不能直接套到 Muon 上。
- Shampoo / SOAP / Mousse：从梯度 Gram 矩阵构造预条件，右侧 Gram 依赖输出梯度 δ，而 Toner 只用层输入估计 C；Mousse 前后共享指数，未解耦。

> **缺口一句话**
>
> 现有激活感知优化器要么只在正交化前用输入统计量、要么前后绑死同一因子，缺少一个“只用层输入、前后指数可独立调节、且能同时服务 Muon 与 AdamW”的轻量预条件规则，也缺少它在大规模预训练上的系统验证。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改这个环节而不是别处？论文的推演是：Muon 的更新方向由极分解 polar(M) 给出，它把每个输入方向上的输出变化都压到同样大小；但输入二阶矩 C 的特征值高度偏斜，于是输出变化的平方按 c_i ||ΔW q_i||^2 分配，主导方向天然占大头。要改的不是模型、不是前向，而是“更新在哪个坐标里构造”。做法是对线性层做坐标变换 y=Wx=W̃(Rx)，其中 R∝C^{-α}，让变换后的输入 Rx 条件数更好，在变换坐标里跑基优化器，再把步长映射回原权重。前向计算完全不变。

> **改动逻辑**
>
> 坐标变换把同一个因子 R 放在正交化的前后：内因子（正交化前）主要改变更新的朝向，外因子（正交化后）直接缩放沿每个输入方向的更新幅度。论文发现这两个角色可以解耦：内指数 a 和外指数 b 分开调，用更强的内预条件配更温和的外缩放，实测明显更好。同时外因子还用来塑造权重衰减，使衰减率沿输入特征方向变化。

> **借力点、代价与适用边界**
>
> 借力点：输入二阶矩 C 可以从前向激活在线估计，不需要输出梯度统计；只对输入维度做单侧预条件，内存和计算比双侧便宜；投影共享输入（Q/K/V 共享一个统计量）可复用。代价：每步要估计 C（O(k_t d_in^2)）、算因子（O(d_in^3)）、应用因子（O(d_out d_in^2)）；材料实测 1.2B/4M batch 下总训练时间 +1.8%、峰值显存 +10.5%。适用边界：只作用于隐藏权重矩阵，嵌入、输出头和归一化参数仍用 AdamW；理论推导假设 C 正定、动量满列秩、精确正交化；收益随 batch size 增大而增大，小 batch 下可能持平。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法节从输入到输出讲清 Toner 怎么运作。核心对象是每层输入的二阶矩 C=E[xx^T] 及其特征分解 C=Q diag(c_1,…,c_{d_in}) Q^T。Toner 用 C 构造两个因子：内因子 R_a∝C^{-a} 在正交化前乘到动量上，外因子 R_b∝C^{-b} 在正交化后乘到更新上，并用外因子塑造权重衰减。对 Muon 得到 MuonT，对 AdamW 得到 AdamT（等指数 1/4,1/4）。

*MuonT 的输入与输出*

| 要素 | 内容 |
| --- | --- |
| 输入 | 权重 W_t、梯度 G_t、采样输入 X_t（k_t 行）、超参 (η_t, λ, μ, ρ, ε, a, b) |
| 状态 | 输入二阶矩 C_{t-1}、动量 P_{t-1} |
| 输出 | W_{t+1} 与更新后的状态 (C_t, P_t) |
| 默认超参 | a=1/2, b=1/8；ε=10^{-3}；ρ=0.938（Marin）/0.95（modded-nanoGPT） |

**MuonT 单步操作**

1. **更新输入二阶矩**：用本步采样的 k_t 个输入向量 X_t 做指数滑动平均：C_t = ρ C_{t-1} + (1-ρ) X_t^T X_t / k_t，从 C_0=0 开始。
2. **构造阻尼因子**：先做尺度归一化与阻尼：A_t = d_in C_t / tr(C_t) + ε I；再取幂 H_{α,t}=A_t^{-α}，并归一化 R_{α,t}=√d_in H_{α,t}/||H_{α,t}||_F，使 tr(R^2)/d_in=1。内因子用 H_{a,t}，外因子用 R_{b,t}。
3. **累积动量并正交化**：在原坐标累积 Nesterov 动量：P_t=μP_{t-1}+G_t，M_t=G_t+μP_t；把当前内因子乘到动量上再正交化：D_t = NS(M_t H_{a,t}) R_{b,t}，其中 NS 是 Newton–Schulz 近似极分解。
4. **带塑造权重衰减的更新**：W_{t+1} = W_t − η_t ( s D_t + λ W_t R_{b,t}^2 )，其中 s=√max(1, d_out/d_in)。外因子 R_b 同时缩放更新和塑造衰减。

**公式**

```text
D_{a,b} = polar(M C^{-a}) C^{-b}
```

**白话：**白话解释：M 是动量矩阵，C 是输入二阶矩。内因子 C^{-a} 在正交化（polar）之前乘到动量上，主要改变更新朝向；外因子 C^{-b} 在正交化之后乘到更新上，直接缩放沿每个输入特征方向的更新幅度。a=b=0 时退化为 Muon。

**公式**

```text
c_i ||D_{a,b} q_i||_2^2 / E[||D_{a,b} x||_2^2] = c_i^{1-2b} / Σ_j c_j^{1-2b}
```

**白话：**白话解释：第 i 个输入特征方向对平均平方输出变化的贡献比例只由外指数 b 决定。b=0 时回到 Muon 的 c_i/tr(C)；b=1/2 时所有方向贡献相等。在 Marin 130M 的输入谱上，b=1/8 把主导方向的中位贡献从 21% 降到 7.9%。

> **贯穿例子：一个 2 维输入层的 MuonT 一步**
>
> 设某线性层输入二阶矩 C=diag(4,1)，即第一个输入方向方差是第二个的 4 倍；取默认 a=1/2, b=1/8。内因子 H_{1/2}=C^{-1/2}=diag(1/2,1)，外因子 R_{1/8}=C^{-1/8}=diag(4^{-1/8},1)≈diag(0.841,1)。假设动量 M 在正交化前经内因子加权后，极分解给出正交矩阵 O。则更新 D=O R_{1/8}：沿第一方向的更新幅度被缩到 0.841 倍，沿第二方向保持 1 倍。按公式，第一方向对输出变化的贡献比例从 b=0 时的 4/(4+1)=80% 降到 4^{1-2/8}/(4^{3/4}+1)=4^{0.75}/(4^{0.75}+1)≈2.828/3.828≈73.9%——注意这里只是 2 维玩具例子，论文在 512 维真实谱上报告的是 21%→7.9%。同时权重衰减项 λ W R_{1/8}^2 沿第一方向的衰减系数被缩小为 0.841^2≈0.707 倍，沿第二方向不变。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：Marin 上比较 MuonT 与 Muon，模型为 130M、300M、520M、1.2B 非嵌入参数，每个模型在约 20 tokens/非嵌入参数的固定预算下（2.68B–24.16B tokens）变化 batch size，评测 held-out C4 的最终交叉熵损失。Muon 先调参，MuonT 用固定规则（指数 (1/2,1/8)，隐藏矩阵学习率取 Muon 的 √2 倍，权重衰减系数不变）不逐设置重调。modded-nanoGPT 上比较 MuonT、AdamT 与 Muon、AdamW、KL-SOAP、Shampoo、Lion 五个基线，batch 从 128K 到 2M tokens。

*Marin 1.2B（24.16B tokens）最终 C4 验证损失（nats/token）与估计 token 节省*

| Batch | Muon | MuonT (1/4,1/4) | MuonT (1/2,1/8) | 估计节省 | Muon 对照来源 |
| --- | --- | --- | --- | --- | --- |
| 1M | 2.8863 | 2.8932 | 2.8868 | −0.6% | Marin, JAX |
| 2M | 2.8986 | 2.8970 | 2.8902 | 7.6% | 迁移学习率 |
| 4M | 2.9090 | 2.9024 | 2.8936 | 13.0% | 两个学习率中较低损失者 |
| 8M | 2.9492 | 2.9207 | 2.9117 | 22.5% | 迁移学习率 |

数字解读：在 1.2B 上，MuonT (1/2,1/8) 在 2M、4M、8M batch 下都低于 Muon，节省从 7.6% 增到 22.5%；1M 时略高 0.0005 nats（−0.6%），即小 batch 下基本持平。等指数 (1/4,1/4) 在 1M 时反而比 Muon 差（2.8932 vs 2.8863），说明解耦指数是关键。跨全部 16 个模型×batch 比较，MuonT (1/2,1/8) 在 14 个中降低最终损失；4M batch 下估计节省 13%–24%。在 modded-nanoGPT 上，MuonT 相对 Muon 的优势从 128K 的 2.8 millinats/token 增到 2M 的 32.4；AdamT 相对 AdamW 从 23.1 增到 80.8 millinats/token。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持 1.2B 各 batch 的损失与节省数字；S2 支持 14/16 比较与 13%–24% 节省范围；S3 支持 modded-nanoGPT 上随 batch 增大的优势幅度。

> **读数字前先看条件**
>
> 这些节省是“估计”而非直接测量：1.2B/8M 的 22.5% 需要把 8M 损失外推到 1M 参考曲线上，材料给出不同建模假设下 20.1%–26.4% 的范围；1.2B 的 2M 和 8M Muon 基线用的是迁移学习率而非逐设置调参；4M 的 Muon 对照取两个候选学习率中损失较低者；大多数大规模比较只用了一个 seed。训练时间 +1.8% 的计时是在不同日期和代码版本上各跑一次得到的。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **内/外指数解耦 (a,b) 扫描** ｜ 状态：已报告
  - 设置：modded-nanoGPT 162M，1.7B tokens，4 个 batch × 3 个学习率，比较不同 (a,b) 对
  - 结果：(1/2,1/8) 在 128K 和 512K 最优，(3/4,1/8) 在 1M 和 2M 最优；(1/2,1/8) 在全部 12 个 batch×学习率组合中优于所有完成的等指数运行；固定 b=1/8 时把 a 从 1/8 增到 1/2 在 12 个设置中都降损失
  - 判断：解耦指数、强内弱外优于等指数；默认 (1/2,1/8) 不逐模型重调
- **Marin 130M 学习率扫描下的指数对比** ｜ 状态：已报告
  - 设置：Marin 130M，69 次运行，对 Muon 和三个 MuonT 变体分别调隐藏矩阵学习率，保持 ηλ 不变
  - 结果：各自最佳学习率下，(1/2,1/8) 比 (1/4,1/4) 低 8–12 millinats/token，并在全部 4 个 batch 上优于 (1/2,1/2)；对 (1/4,1/4) 的优势在 15 个 batch×学习率组合中都成立
  - 判断：解耦优势不是 √2 学习率规则造成的假象
- **外缩放与塑造权重衰减的分离** ｜ 状态：已报告
  - 设置：modded-nanoGPT，a=1/2，独立变化外指数 b 与衰减指数 b_wd，固定学习率和 λ
  - 结果：b=1/8 时 b_wd=b 在全部 4 个 batch 上优于 b_wd=0 或 1/4，相对均匀衰减改善 3.65–5.86 millinats/token；有塑造衰减时 b 从 0 增到 1/8 在 1M/2M 降损失 3.60/4.12 millinats/token，均匀衰减时 1M 反而升 0.54
  - 判断：外因子同时用于更新缩放和塑造衰减是有效设计
- **AdamT 的等指数 (1/4,1/4)** ｜ 状态：已报告
  - 设置：Marin 130M/300M/520M 共 8 个比较，AdamT 用等指数 1/4,1/4，未做指数扫描
  - 结果：AdamT 在全部 8 个 Marin 比较中优于 AdamW；2M batch 下估计节省 130M 为 23.7%、300M 为 15.3%；modded-nanoGPT 四个 batch 都优于 AdamW
  - 判断：Toner 框架可迁移到 AdamW，但 AdamT 的指数未调优
- **数值鲁棒性检查** ｜ 状态：已报告
  - 设置：batch 2M，比较快速根/精确根、BF16 根每 10 步刷新、EMA 窗口 4 vs 16、仅当前 batch 估计 C、不同阻尼
  - 结果：快速根损失差 0.0；BF16 刷新 +0.3；EMA 窗口 4 为 −0.5；仅当前 batch 为 −4.8；阻尼 10^{-6} 为 −0.5、10^{-2} 为 +0.1、10^{-1} 为 −3.1（单位 millinats/token，负值表示比参考差）
  - 判断：EMA 估计 C 是必要的（仅当前 batch 最差），阻尼 10^{-3} 附近稳健，快速根近似无损
- **架构变体（GatedAttention / GatedNorm）** ｜ 状态：已报告
  - 设置：Marin 130M，匹配 (1/4,1/4) MuonT 与 Muon 在原始、GatedAttention、GatedAttention+GatedNorm 三种架构下比较
  - 结果：三种架构下 MuonT 都优于 Muon（1M/1× 为 17.1/11.2/16.3 millinats/token；2M/4× 为 11.4/7.2/10.0）
  - 判断：收益不依赖于特定注意力/归一化架构
- **与 Newton–Muon 两种适配的比较** ｜ 状态：已报告
  - 设置：modded-nanoGPT，seed 0，比较长窗口分块与短窗口全矩阵两种 Newton–Muon 适配 vs MuonT (1/4,1/4)
  - 结果：512K/1M/2M 下 MuonT (1/4,1/4) 分别为 3.27077/3.29053/3.33525，优于两种 Newton–Muon 适配（如 2M 为 3.33606 和 3.34090）
  - 判断：在作者实现的两种适配下，MuonT 等指数版本仍略优
- **MuonT 在 1.2B 上逐 batch 重调学习率** ｜ 状态：未报告
  - 设置：材料未提供 1.2B 上对 MuonT 逐 batch 重调学习率的实验
  - 结果：材料未报告
  - 判断：1.2B 的 MuonT 使用固定 √2 规则，未验证逐设置调参后的差距
- **多 seed 方差分析** ｜ 状态：未报告
  - 设置：材料自述大多数大规模比较只用了一个 seed
  - 结果：材料未报告跨 seed 的方差
  - 判断：无法评估大规模比较的 seed 变异性

分析段落：消融的主线是“解耦指数”和“塑造权重衰减”两个设计。指数扫描显示，理论上 b=1/2 能让各输入方向对输出变化的贡献相等，但实测 (1/2,1/8) 在 Marin 130M 调过学习率后仍优于 (1/2,1/2)，说明“完全均衡”不是最优目标；作者在讨论中明确说“为什么 MuonT 相对 Muon 的优势随 batch size 增大仍是开放问题”。塑造衰减的消融则把外因子的两个作用拆开：没有塑造衰减时，增大外缩放 b 在 1M batch 反而升损失，说明外缩放的有效性依赖衰减也被同一因子塑造。数值检查表明 EMA 估计 C 不可省（仅当前 batch 差 4.8 millinats/token），而快速根近似几乎无损。

**论文自述局限**

- 大多数大规模比较只用一个 seed，无法评估这些设置下的 seed 变异性。
- 1.2B 模型在 2M 和 8M batch 下 Muon 使用迁移学习率，而非逐设置调参。
- token 节省由拟合的损失曲线估计，1.2B/8M 的估计需要外推。
- 评估聚焦预训练损失，可能掩盖下游性能差异。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- Toner 是一个轻量预条件框架：用每层运行输入二阶矩构造更新，并塑造权重衰减，可插入 Muon 和 AdamW。
- MuonT 用解耦指数 (a,b)=(1/2,1/8)，在 Marin 130M–1.2B 的 16 个模型×batch 比较中 14 个降低最终 C4 验证损失，优势随 batch size 增大。
- 1.2B 上 MuonT 在 4M batch 估计节省 13.0% token（训练时间 +1.8%），8M batch 估计节省 22.5%。
- Marin 130M 固定 2.68B token 预算、MuonT 用 1.5 倍 batch 时，以少三分之一的更新（3,413 vs 5,120）达到更低验证损失。
- AdamT 在全部 8 个 Marin 比较和 modded-nanoGPT 四个 batch 上优于 AdamW。
- 塑造权重衰减（b_wd=b）在四个 batch 上都优于均匀衰减，改善 3.65–5.86 millinats/token。

**结论成立的条件**

- 收益在较大 batch size 下更明显；小 batch（如 1.2B/1M）下 MuonT 与 Muon 基本持平甚至略差。
- MuonT 使用固定规则（√2 学习率、不重调权重衰减），结论依赖这一迁移规则；1.2B 的 2M/8M 基线本身也是迁移学习率。
- token 节省是拟合曲线估计，8M 需要外推，不同建模假设下 22.5% 变为 20.1%–26.4%。
- 理论推导假设 C 正定、动量满列秩、精确正交化；实际用 Newton–Schulz 近似和阻尼。
- 只作用于隐藏权重矩阵，嵌入/输出头/归一化仍用 AdamW。

**仍不确定或未覆盖的部分**

- 为什么优势随 batch size 增大，作者明确说仍是开放问题。
- 多 seed 方差未评估；下游任务性能未测。
- AdamT 的指数固定为 (1/4,1/4)，未做扫描，是否最优未知。
- 1.2B 上 MuonT 逐 batch 重调学习率的效果未报告。
- 8M batch 的计时未报告（材料说 8M 运行使用不同 GPU 型号，只报告 4M 计时）。
- 材料未提供超过 1.2B 参数或更长训练（除 130M 8× 外）的验证。

> **带走一句话**
>
> Toner 把“层输入各向异性”变成优化器里的一个可调旋钮：用输入二阶矩在正交化前后分别做内、外预条件并塑造权重衰减，大 batch 预训练下以约 2% 的时间开销换来两位数的 token 节省，但收益大小依赖 batch size 与估计假设。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 附录 C 表 9（Marin 1.2B at 24.16B tokens） — “4M | 2.9090 | 2.9024 | 2.8936 | 13.0% | Best of two rates” 支持：1.2B/4M batch 下 MuonT (1/2,1/8) 损失 2.8936、估计节省 13.0%，且 Muon 对照取两个学习率中较低损失者
- **[S2]** §4.1 Scaling across model and batch sizes 第 1 段 — “MuonT $(1/2,1/8)$ lowers final C4 validation loss in 14 of 16 comparisons and closely matches Muon at the smallest tested batch sizes for the 520M and 1.2B models.” 支持：16 个模型×batch 比较中 14 个降低损失，小 batch 下基本持平
- **[S3]** §4.2 FineWeb Benchmark on Modded-NanoGPT 第 1 段 — “As on Marin, MuonT’s advantage over Muon grows with batch size, from 2.8 millinats per token at 128K to 32.4 at 2M” 支持：modded-nanoGPT 上 MuonT 相对 Muon 的优势随 batch 增大
- **[S4]** §1 Introduction 第 3 段 — “a single leading direction out of 512 accounts for a median of 21% of the average squared input norm” 支持：输入各向异性的量化观察：主导方向占 21%
- **[S5]** §3.2 Decoupling inner and outer exponents 公式 (4) 后 — “lowers the leading direction’s median fraction from 21% at $b=0$ to 7.9% at $b=1/8$” 支持：外指数 b=1/8 把主导方向对输出变化的贡献从 21% 降到 7.9%
- **[S6]** §3.3 Practical Implementation 第 3 段 — “we adopt $(a,b)=(1/2,1/8)$ as our default configuration” 支持：默认指数配置为 (1/2,1/8)
- **[S7]** §4.3 Runtime and Memory Overhead 第 2 段 — “training MuonT on 24.16B tokens takes 17 minutes longer than Muon (a 1.8% increase in total training time) and increases peak allocated GPU memory by 10.5%” 支持：1.2B/4M batch 下训练时间 +1.8%、峰值显存 +10.5%
- **[S8]** §4.1 Training with fewer updates 第 1 段 — “MuonT $(1/2,1/8)$ takes one-third fewer updates (3,413 versus 5,120) and reaches lower final C4 validation loss” 支持：130M 固定 token 预算下 MuonT 用少三分之一更新达到更低损失
- **[S9]** §5.2 Outer Scaling and Shaped Weight Decay 第 2 段 — “The improvement over uniform decay ranges from 3.65 to 5.86 millinats per token.” 支持：塑造权重衰减相对均匀衰减在四个 batch 上的改善幅度
- **[S10]** §5.1 Learning-Rate Sweeps on Marin 第 2 段 — “MuonT $(1/2,1/8)$ achieves lower final C4 validation loss than MuonT $(1/4,1/4)$ by 8–12 millinats per token” 支持：调过学习率后解耦指数仍优于等指数
- **[S11]** §7 Discussion and Conclusion Limitations 段 — “We use one seed for most large-scale comparisons, so we cannot assess variability across seeds in those settings.” 支持：论文自述局限：大多数大规模比较只用单 seed
- **[S12]** §7 Discussion and Conclusion 第 2 段 — “Why MuonT’s advantage over Muon grows with batch size remains open.” 支持：优势随 batch 增大的原因仍是开放问题
- **[S13]** 附录 C 表 10 — “Power law, $g=0.48$ where applicable | 24.2% | 22.5%” 支持：节省估计依赖建模假设，8M 的 22.5% 是外推结果
- **[S14]** 附录 D.3 表 13 — “Current batch only | modded-nanoGPT | $-4.8$” 支持：仅用当前 batch 估计 C 会显著变差，EMA 估计是必要的
- **[S15]** §4.2 FineWeb Benchmark on Modded-NanoGPT 第 1 段 — “AdamT likewise improves on AdamW at all four batch sizes, from 23.1 millinats per token at 128K to 80.8 at 2M” 支持：AdamT 相对 AdamW 在四个 batch 上都改善且幅度随 batch 增大
- **[S16]** §3.2 The MuonT update 公式 (5) — “\Delta\mathbf{W}=-\eta\left(s\,\polar(\mathbf{M}\mathbf{R}_{a})\mathbf{R}_{b}+\lambda\mathbf{W}\mathbf{R}_{b}^{2}\right).” 支持：MuonT 更新公式：解耦内外因子并塑造权重衰减

**论文自述局限**

- 大多数大规模比较只用一个 seed，无法评估这些设置下的 seed 变异性。
- 1.2B 模型在 2M 和 8M batch 下 Muon 使用迁移学习率，而非逐设置调参。
- token 节省由拟合的损失曲线估计，1.2B/8M 的估计需要外推。
- 评估聚焦预训练损失，可能掩盖下游性能差异。

**建议后续验证**

- 在多个 seed 下重复 1.2B 的 4M/8M batch 比较，报告损失差的方差。
- 对 1.2B 的 MuonT 逐 batch 重调学习率与权重衰减，检验固定 √2 规则是否低估或高估收益。
- 在 8M batch 上直接测量训练时间与显存开销（材料只报告了 4M 计时）。
- 在更大模型（>1.2B）和更长训练预算上验证收益是否持续，以及是否随训练长度衰减。
- 测量下游任务性能，检验预训练损失改善是否转化为下游收益。
- 对 AdamT 做指数 (a,b) 扫描，确认 (1/4,1/4) 是否最优。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
