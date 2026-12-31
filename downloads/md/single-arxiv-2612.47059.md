# Bifocal: Decoupled Near-Private and Far-Shared KV Drafting for Long-Context Speculative Decoding

> 单篇精读 · SINGLE

**核心主张：**Bifocal用O(1)私有近环加零拷贝远读目标KV，解耦长上下文投机解码的显存与上下文矛盾。

- 作者：Jikai Wang、Mingliang Zhang、Haolin Chu、Zixv Jiang、Tianyu Liu、Jiacheng Li、Jianchao Tan、Fengcun Li、Jiaqi Zhang、Kefeng Zhang、Yuchen Xie、Xunliang Cai
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.CL
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.CL
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47059v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

投机解码（speculative decoding）通过一个轻量草稿模型（drafter）先提出多个候选 token，再由目标模型并行验证，从而在不改变输出分布的前提下加速自回归生成。问题在于：长上下文场景下，草稿模型要提出高接受率的候选，必须看到远处的上下文证据；但草稿模型自己的 KV cache 会随序列长度线性增长，挤占并发请求的显存，或者被迫卸载到主机内存。论文把这一矛盾称为 memory–context trade-off。

这个矛盾在数字上很具体：材料指出，对 Qwen3-8B 目标模型，一个五层 BF16 GQA 草稿模型在 128K 请求上要存 2.50 GiB 私有 KV，相当于目标模型自身 18.0 GiB KV 的 13.9%。当目标模型本身用 MLA 或混合线性层压缩 KV 时（如 LongCat-Flash-Lite 在 128K 只有 3.94 GiB 目标 KV），全历史草稿缓存占比更大，甚至可能超过目标模型自己的状态。论文还指出，在高度压缩的混合架构上，全历史草稿缓存会在 prefill 后引入线性增长的草稿 KV 初始化延迟。

因此这篇论文值得读的地方在于：它不是简单地在“窗口大小”和“接受率”之间做折中，而是把草稿模型的注意力上下文拆成近场私有环和远场共享目标 KV 两部分，试图同时拿到 O(1) 私有显存和远距离检索能力。论文还进一步区分了 MLA 目标和 GQA 目标，指出朴素混合在 GQA 上会让最后一层远场注意力“饿死”，并给出对齐方案。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 LLM 基础中的推理效率方向，具体是长上下文投机解码的草稿模型设计。它不改变目标模型的验证流程，也不改变投机解码的无损性质，而是重新设计草稿模型如何组织自己的 KV 缓存和注意力上下文。

*任务设定：输入、输出与成功标准*

| 维度 | 内容 |
| --- | --- |
| 输入 | 已提交前缀 [0, t) 的目标模型 KV 缓存；一个待定锚点位置 t 和 γ−1 个掩码槽组成的草稿块 B_draft；目标模型若干层的隐藏状态特征。 |
| 输出 | 草稿模型每轮提出 γ 个候选 token（可选经轻量 Markov 头精修），交给目标模型并行验证。 |
| 成功标准 | 在私有草稿 KV 保持 O(1) 的前提下，长上下文基准上的平均接受长度 τ 尽量高，同时并发服务吞吐尽量高、不依赖主机卸载。 |
| 评估基准 | 5-Bench（RULER、MRCR、AgentLongBench、MemoryAgentBench、BFCL-v3）与 3-Long（LongBench v2、RepoBench-P、GovReport），以及 64K–128K 并发服务吞吐。 |

论文覆盖两类目标架构：MLA 目标（LongCat-Flash-Lite，68.5B-A3B）和 GQA 目标（Qwen3-4B/8B）。对 MLA 目标，草稿模型直接共享目标的压缩潜在布局；对 GQA 目标，论文提出 BIFOCAL-ANCHOR，用目标 KV 基上的可学习局部残差对齐近场和远场子空间。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有草稿模型在“有界显存”和“远距离检索”之间留下了一个缺口。滑动窗口注意力和 attention sinks 把私有显存固定在 O(1)，但会丢弃中间证据；目标 KV 复用方法要么对完整前缀做交叉注意力（O(L) 注意力宽度），要么像 DFly2 那样完全放弃私有局部 KV、只依赖冻结的目标状态，连最近 token 也不维护私有表示。HiDraft 则在自己的完整 O(L) 草稿历史上做免训练检索：放 GPU 会挤占并发请求，放主机 DRAM 会带来 pinned memory 开销和每轮主机到设备的传输。

**既有路线及其局限**

- 滑动窗口 / attention sinks（如 DFlash 的 SWA 草稿）：私有 KV 固定 O(1)，但丢弃中间证据，长距离检索接受率受限。
- 全历史私有草稿（DFlash 全历史、HiDraft GPU 版）：保留完整历史，但私有 KV 为 O(L)，128K 下 2.50 GiB/请求，挤占并发容量。
- 主机卸载式检索（HiDraft Host 版）：把 O(L) 草稿 KV 放主机 DRAM，恢复并发但引入 pinned memory 开销和每轮 H2D 传输。
- 目标 KV 复用（GLIDE、LongSpec、DFly2）：避免复制远距离历史，但 GLIDE/LongSpec 对完整前缀做交叉注意力，DFly2 放弃私有局部 KV，连近场也依赖冻结目标状态。
- 压缩私有记忆（MASW、DSPARSE）：压缩私有记忆，但仍保留 O(L) GPU 私有 KV 或索引键。

> **缺口一句话**
>
> 现有草稿模型无法同时做到：私有 KV 严格 O(1)、不卸载主机、又能按需读取远距离目标 KV；而且在 GQA 目标上，把独立私有近场 KV 与冻结目标远场 KV 混进同一个 softmax 会让最后一层远场注意力几乎归零。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“草稿模型的注意力上下文组织方式”这个环节，而不是改验证流程、改草稿块大小或改调度策略。理由是：接受率取决于草稿模型能否看到远处证据，而显存瓶颈来自草稿模型自己复制了一份 O(L) 的 KV。如果远距离 KV 不复制、直接从目标模型的 GPU KV 池按需读取，那么私有存储就只剩近场环，显存问题从根上消失；同时远场证据仍然可用，接受率不必牺牲。

> **改动逻辑**
>
> 把草稿模型的注意力上下文拆成三组互不相交的集合：近场私有环（16 个 sink + 512 个最近 token，O(1)）、远场共享槽（最多 496 个，从目标 KV 零拷贝读取）、以及草稿块本身。三组在同一个紧凑的 Re-RoPE softmax 里归一化。远场槽由目标模型的一个指定层（信号层）按注意力质量选出，草稿模型不存私有副本。

> **借力点、代价与适用边界**
>
> 借力点是目标模型已经算好的 KV 缓存和某一层的注意力质量，草稿模型只需读、不需存。代价是：在稠密目标上，选远场槽需要扫描前缀，论文用缓存选中索引、每 s 轮刷新一次来摊销（s=4 时选择器延迟从 0.20 ms 降到 0.05 ms）；在 GQA 目标上，朴素混合会让最后一层远场注意力饿死，必须加 BIFOCAL-ANCHOR 的对齐残差。适用边界：MLA 目标可直接共享压缩布局；GQA 目标需要对齐；论文还指出 MLA 草稿在大 batch 下可能增加 compute-bound 开销。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法的核心是把草稿模型每轮看到的上下文 C_t 分成三组：近场私有环 S_sink ∪ W_local（最多 N_near = 528 个槽）、远场共享槽 R_far（最多 N_far = 496 个，从目标 KV 零拷贝读取）、以及草稿块 B_draft（γ 个槽）。三组在同一个 softmax 里归一化，并用紧凑的 Re-RoPE 重新编码位置。下面先给输入输出，再给步骤、公式和贯穿例子。

*BIFOCAL 的输入与输出*

| 项 | 内容 |
| --- | --- |
| 输入 | 目标模型已提交前缀的 KV 缓存；待定锚点位置 t；γ−1 个掩码槽；目标模型若干层的隐藏状态特征；信号层 ℓ_sig 的注意力质量。 |
| 输出 | γ 个候选 token（可选经 rank-r Markov 头精修），交给目标模型并行验证。 |
| 私有存储 | MLA 目标 1.74 MiB/请求；GQA 目标 10.31 MiB/请求（均为 128K，BF16）。 |
| 关键超参 | N_sink=16，N_loc=512，N_near=528，N_far=496；默认刷新步长 s=1；LongCat-Flash-Lite 用 γ=8、P=64 页、q=8 查询；Qwen3 用 γ=16、rank-256 Markov 头。 |

**从输入到输出的操作步骤**

1. **维护 O(1) 近场私有环**：前 N_sink 个已提交位置固定在 S_sink；之后每个位置 p ≥ N_sink 原地覆盖槽 N_sink + ((p − N_sink) mod N_loc)。验证接受 k 个候选后，把待定锚点加 k 个接受 token（最多 γ 行）追加进环，目标模型的修正或奖励 token 成为下一个待定锚点。
2. **用目标信号层选远场槽**：当 t > N_near 时，候选远场位置是 [N_sink, t − N_loc)。指定目标层 ℓ_sig 对最多 q 个最近已提交查询的因果注意力质量按头求和，对远距离历史打分；按目标 KV 布局选择固定大小页（P 个 token）或单个 token，取前 N_far 个，按时间顺序排列。草稿模型直接从目标 GPU KV 池读取，不存私有副本。
3. **增量检索信号环与索引缓存**：稀疏注意力目标上，每个请求维护 q 槽环形缓冲，存最近已提交查询选中的键索引和头求和注意力权重（O(qK_idx) 内存），每轮只计算新提交 token 的条目。稠密目标上，缓存选中的远场索引列表 R_far，每 s 轮刷新一次，把平均打分成本从 Θ(qL) 降到 Θ(qL/s)。
4. **紧凑 Re-RoPE 与统一 softmax**：对 [S_sink, R_far, W_local, B_draft] 做连续 Re-RoPE，得到最多 N_near + N_far + γ 个槽的紧凑窗口，在同一个 softmax 里归一化。
5. **GQA 目标上的 BIFOCAL-ANCHOR 对齐**：对 GQA 目标，草稿层 ℓ 与冻结目标层 m_ℓ 配对：对目标键做逆 RoPE 后经每头适配器 W_K 投影，值经 W_V 投影，得到共享基 K_sh、V_sh；近场位置存 K_near = K_sh + α_K ⊙ ΔK_priv、V_near = V_sh + α_V ⊙ ΔV_priv，其中 α_K、α_V 零初始化。融合 Triton 核在寄存器里完成远场键变换、延迟值投影和在线 log-sum-exp 合并。

**公式**

```text
C_t = S_sink ∪ W_local ∪ R_far ∪ B_draft，其中 |S_sink ∪ W_local| ≤ N_near = N_sink + N_loc，与 L 无关
```

**白话：**白话解释：草稿模型每轮看到的上下文由四部分组成——固定的 sink 位置、最近 N_loc 个 token 的滑动窗口、从目标 KV 选出的远场槽、以及当前草稿块。前三者中的近场部分大小固定，不随序列长度 L 增长。

**公式**

```text
K_sh^(ℓ) = RoPE^{-1}(K_T^(m_ℓ)) W_K^(ℓ)，V_sh^(ℓ) = V_T^(m_ℓ) W_V^(ℓ)；K_near,j^(ℓ) = K_sh,j^(ℓ) + α_K^(ℓ) ⊙ ΔK_priv,j^(ℓ)，V_near,j^(ℓ) = V_sh,j^(ℓ) + α_V^(ℓ) ⊙ ΔV_priv,j^(ℓ)
```

**白话：**白话解释：先把目标层的键逆旋转回无位置编码的基，再用每头适配器投影到草稿层的共享基；近场位置在这个共享基上再加一个零初始化的局部残差。α 为零时，近场和远场落在同一个目标对齐的坐标系里，这是 GQA 上远场注意力不被饿死的关键。

**公式**

```text
O = e^{Λ_n − Z} O_n + e^{Λ_f − Z} O_f，Z = logaddexp(Λ_n, Λ_f)
```

**白话：**白话解释：近场加草稿块的注意力输出 O_n 和远场输出 O_f 各自带自己的对数归一化因子 Λ_n、Λ_f，用 log-sum-exp 合并成一个联合 softmax 的输出。当 R_far 为空时直接返回 O_n。

> **贯穿例子：128K 请求上的一轮草稿**
>
> 假设目标模型是 Qwen3-8B（GQA），已提交前缀长 t = 131,072，草稿块 γ = 16。近场环固定存 16 个 sink 和最近 512 个 token（共 528 槽，10.31 MiB）。远场候选是 [16, 131,072 − 512) 区间；目标第 17 层作为信号层，对最近 32 个查询的头求和注意力质量打分，选出最多 496 个远场 token，按时间顺序从目标 GPU KV 池零拷贝读取。草稿层 ℓ 与目标层 m_ℓ ∈ {1, 9, 17, 25, 33} 配对，近场 KV 用目标基加零初始化残差表示。三组槽经紧凑 Re-RoPE 后在同一个 softmax 里归一化，输出 16 个候选 token，再经 rank-256 Markov 头精修，交给目标模型并行验证。整个过程草稿模型私有 KV 始终是 10.31 MiB，不随 t 增长。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：LongCat-Flash-Lite（68.5B-A3B，MLA 加稀疏注意力）在八张 GPU 上用 DP8 注意力和 EP8 服务；Qwen3-4B/8B（GQA）用五层草稿模型、γ=16、rank-256 Markov 头。所有草稿模型从随机初始化训练，数据是过滤后的 PerfectBlend 轨迹加重新生成的 LongAlign-10k 文档（8K–64K token，占训练 token 的 32.4%）。评估用贪心解码（T=0），单请求在 EOS 或 512 token 停止，不含 prefill 和 setup。

*LongCat-Flash-Lite 主结果（表 1，DP8 注意力 + EP8）*

| 方法 | 注意力 | 5-Bench 平均接受长度 | 5-Bench-64 tok/s (×AR) | PublicLong-64 tok/s (×AR) | 草稿 KV |
| --- | --- | --- | --- | --- | --- |
| Target AR | — | 1.00 | 4,419.62 (1.00×) | 7,670.30 (1.00×) | — |
| DFlash | GQA(SWA) | 3.77 | 7,224.73 (1.63×) | 10,651.81 (1.39×) | 20.31 MiB |
| DFly2 | MLA(Sh.) | 5.40 | 8,029.94 (1.82×) | 11,712.95 (1.53×) | — |
| BIFOCAL | MLA(Hyb.) | 5.64 | 8,578.04 (1.94×) | 12,281.01 (1.60×) | 1.74 MiB |
| HiDraft (DFlash, GPU) | GQA(Retr.) | 5.51 | 8,371.55 (1.89×) | 11,062.64 (1.44×) | 2.50 GiB |
| HiDraft (DFlash, Host) | GQA(Retr.) | 5.51 | 7,576.29 (1.71×) | 11,090.30 (1.45×) | 2.50 GiB‡ |

*Qwen3-4B/8B 主结果（表 2，s=1，平均接受长度 τ）*

| 目标/方法 | 5-Bench Avg | 3-Long Avg | 草稿 KV |
| --- | --- | --- | --- |
| Qwen3-4B DSpark | 2.28 | 2.36 | 20.31 MiB |
| Qwen3-4B DFly2 | 2.44 | 2.30 | — |
| Qwen3-4B BIFOCAL-ANCHOR | 2.61 | 2.49 | 10.31 MiB |
| Qwen3-4B DFlash | 2.47 | 2.38 | 2.50 GiB |
| Qwen3-4B HiDraft (DSpark) | 2.56 | 2.53 | 2.50 GiB |
| Qwen3-8B DSpark | 2.32 | 2.27 | 20.31 MiB |
| Qwen3-8B DFly2 | 2.46 | 2.16 | — |
| Qwen3-8B BIFOCAL-ANCHOR | 2.65 | 2.42 | 10.31 MiB |
| Qwen3-8B DFlash | 2.37 | 2.24 | 2.50 GiB |
| Qwen3-8B HiDraft (DSpark) | 2.59 | 2.39 | 2.50 GiB |

数字解读：在 LongCat-Flash-Lite 上，BIFOCAL 的 5-Bench 平均接受长度 5.64 是所有方法中最高的，超过全历史 HiDraft 的 5.51 和 DFly2 的 5.40，而私有草稿 KV 只有 1.74 MiB，论文称相对全历史基线减少 99.9%。在匹配并发（B=48）的 5-Bench-64 上，BIFOCAL 达到 1.94× Target AR 吞吐，超过 GPU 版 HiDraft 的 1.89× 和主机版 HiDraft 的 1.71×。在 PublicLong-64 上，BIFOCAL 能维持 B=96 并发（1.60×），而 GPU HiDraft 受显存限制只能到 B=72（1.44×）；主机版 HiDraft 虽能到 B=96，但需要 177.4 GiB 集群 pinned 主机内存，且吞吐仍低于 BIFOCAL。在 Qwen3 上，BIFOCAL-ANCHOR 在 4B 和 8B 的 5-Bench 平均接受长度分别为 2.61 和 2.65，都是有界 KV 方法中最高的，私有 KV 10.31 MiB，相对全历史基线减少 99.6%。

> **读数字前先看条件**
>
> 这些数字有明确条件：LongCat-Flash-Lite 用 DP8 注意力 + EP8，5-Bench-64 是匹配并发 B=48，PublicLong-64 是各方法最大可持续 batch（GPU HiDraft 为 B=72，其余为 B=96），pool fraction 0.50，零撤回；Qwen3 结果是贪心解码 T=0、s=1、单请求平均接受长度，草稿 KV 是 128K 请求的逻辑私有存储。表 3 的 MLA 消融用 TP8，与表 1 的 DP8+EP8 在 τ 上略有差异。换并发、换 pool fraction、换采样温度，数字会变（附录 B/D 有部分对照）。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持 LongCat-Flash-Lite 上 BIFOCAL 接受长度最高且私有 KV 仅 1.74 MiB；S2 支持 Qwen3 上 BIFOCAL-ANCHOR 在有界 KV 方法中接受长度最高且私有 KV 10.31 MiB；S3 支持 128K 下私有草稿 KV 减少 99.6%–99.9% 且不卸载主机。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **MLA：去掉紧凑 Re-RoPE（w/o Re-RoPE）** ｜ 状态：已报告
  - 设置：固定 LongCat-Flash-Lite BIFOCAL 检查点和 528+496 槽预算，推理时去掉远场目标键的位置重编码，保留局部旋转（表 3，TP8，s=1）。
  - 结果：5-Bench 从 5.69 降到 3.47，3-Long 从 2.77 降到 2.51，5-Bench 吞吐从 556.61 降到 335.68 tok/s。
  - 判断：紧凑 Re-RoPE 对远场检索至关重要，去掉后两个套件都大幅退化。
- **MLA：用原始索引器 logits 替代注意力质量选页（w/ Raw1K）** ｜ 状态：已报告
  - 设置：同一检查点，把第 14 层注意力质量页选择换成目标原生稀疏注意力索引器 logits（表 3）。
  - 结果：5-Bench 从 5.69 降到 5.53，3-Long 保持 2.77，5-Bench 吞吐从 556.61 降到 522.94 tok/s（论文称降低 6.0%）。
  - 判断：注意力质量选择优于原始索引器 logits，主要影响吞吐和 5-Bench 接受率。
- **GQA：随机远场选择（w/ Random Far）** ｜ 状态：已报告
  - 设置：固定表 2 的 BIFOCAL-ANCHOR 检查点，把第 17 层 top-N_far 选择换成均匀随机远场槽（表 4）。
  - 结果：4B 5-Bench 从 2.61 降到 2.03，3-Long 从 2.49 降到 2.27；8B 5-Bench 从 2.65 降到 2.17，3-Long 从 2.42 降到 2.24。
  - 判断：目标层选择远场槽是有效的，随机选择显著降低接受率。
- **GQA：去掉近场残差（w/o Near Residual）** ｜ 状态：已报告
  - 设置：同一检查点，推理时把 α_K、α_V 置零，近场槽只依赖共享目标基（表 4）。
  - 结果：4B 5-Bench 从 2.61 降到 2.17，3-Long 从 2.49 降到 2.02；8B 5-Bench 从 2.65 降到 2.05，3-Long 从 2.42 降到 1.87。
  - 判断：共享基对齐和私有局部残差是联合必要的，去掉残差退化严重。
- **GQA：去掉 Markov 头（w/o Markov Head）** ｜ 状态：已报告
  - 设置：同一检查点，读出处禁用 rank-256 Markov 精修头，注意力不变（表 4）。
  - 结果：4B 5-Bench 从 2.61 降到 2.07，3-Long 从 2.49 降到 2.04；8B 5-Bench 从 2.65 降到 2.15，3-Long 从 2.42 降到 1.99。
  - 判断：Markov 头对接受率有实质贡献，但这是 DSpark 的组件，不是 BIFOCAL 独有设计。
- **GQA：重训朴素 SepGate 与朴素 JointLSE** ｜ 状态：已报告
  - 设置：从随机初始化按匹配训练计划重训两个未对齐融合基线：SepGate 用分离 softmax 加 tanh 门，JointLSE 用单一联合 softmax 但近场 KV 未锚定（表 4）。
  - 结果：4B 上 SepGate 5-Bench 2.41、3-Long 2.43，JointLSE 5-Bench 2.20、3-Long 2.33；8B 上 SepGate 5-Bench 2.38、3-Long 2.28，JointLSE 5-Bench 2.32、3-Long 2.27；均低于 BIFOCAL-ANCHOR 的 2.61/2.49（4B）和 2.65/2.42（8B）。
  - 判断：未对齐的朴素融合在 GQA 上不如 BIFOCAL-ANCHOR，JointLSE 甚至不如滑动窗口。
- **MLA 目标上的 GQA 对齐残差消融** ｜ 状态：不适用
  - 设置：MLA 目标共享压缩潜在布局，不存在 GQA 子空间不对齐问题。
  - 结果：材料未报告 MLA 目标上的近场残差消融。
  - 判断：该组件在 MLA 设定下不存在，谈不上消融。
- **刷新步长 s 的消融（s=1 vs s=4）** ｜ 状态：已报告
  - 设置：LongCat-Flash-Lite 上比较 s=1 与 s=4（表 11，DP8+EP8，pool fraction 0.50）。
  - 结果：5-Bench 接受长度从 5.64 降到 5.53，5-Bench-64 吞吐从 8,578.04 升到 8,718.77 tok/s（1.94× 到 1.97×），PublicLong-64 从 12,281.01 降到 12,255.64 tok/s。
  - 判断：s=4 保留 98.0% 的 s=1 接受率，在部分并发设定下吞吐略高，是接受率与选择开销的折中。

分析：消融结果支持论文的核心论证。第一，远场选择不是摆设：随机远场选择在 4B/8B 上分别让 5-Bench 接受长度下降 0.58 和 0.48（表 4 数值相减），说明目标层注意力质量选出的远场槽确实携带了有用证据。第二，GQA 上的对齐是关键：去掉近场残差后退化比随机远场选择更严重（4B 5-Bench 降 0.44，8B 降 0.60），而朴素 JointLSE 的最后一层远场注意力质量只有 1.23%（4B）和 4.19%（8B），BIFOCAL-ANCHOR 则保持在 24.03% 和 29.08%。第三，MLA 上紧凑 Re-RoPE 是必需的，去掉后 5-Bench 从 5.69 掉到 3.47。第四，Markov 头贡献明显，但它是继承自 DSpark 的组件，不是 BIFOCAL 的独有设计。第五，刷新步长 s=4 用少量接受率换选择开销，在部分并发设定下吞吐略高。

**论文自述局限**

- MLA 草稿在大 batch 下可能增加 compute-bound 开销（摘要与 §3.2 明确指出）。
- 未对齐的近远场 KV 混合只在 MLA 目标上有效；GQA 目标必须用 BIFOCAL-ANCHOR 对齐，否则最后一层远场注意力饿死（摘要与 §3.2）。
- 稠密目标上选远场槽需要扫描前缀，成本 Θ(qL)，论文用缓存索引和刷新步长 s 摊销，但 s 增大时接受率会下降（§3.1、表 11）。
- 论文未明确列出其他自述局限；材料中未见对训练成本、草稿模型层数选择或极端长度（超过 128K）的系统性讨论。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- BIFOCAL 把草稿模型上下文拆成 O(1) 私有近场环和零拷贝远场目标 KV，在 128K 下把私有草稿 KV 减少 99.6%–99.9%，且不卸载主机。
- 在 LongCat-Flash-Lite（MLA）上，BIFOCAL 在五个长上下文检索与 agent 基准上取得最高接受长度（5-Bench 5.64），并在 96 并发 64K–128K 请求上比主机卸载版 HiDraft 更快。
- 在 Qwen3-4B/8B（GQA）上，BIFOCAL-ANCHOR 在八个基准上取得有界 KV 方法中最高的接受长度（5-Bench 2.61/2.65），并提高 128K 并发推理效率。
- GQA 上朴素混合会让最后一层远场注意力饿死（JointLSE 仅 1.23%/4.19%），BIFOCAL-ANCHOR 用零初始化局部残差对齐后恢复到 24.03%/29.08%。
- 有界私有状态把 128K 草稿 KV 初始化延迟从 75.17 ms（HiDraft）降到 2.38 ms（31.6–35.8× 更快）。

**结论成立的条件**

- 目标模型是 MLA 或 GQA 架构；GQA 目标必须使用 BIFOCAL-ANCHOR 对齐，MLA 目标可直接共享压缩布局。
- 草稿模型从随机初始化按匹配计划训练；LongCat-Flash-Lite 用 DP8 注意力 + EP8，Qwen3 用五层草稿、γ=16、rank-256 Markov 头。
- 评估在贪心解码 T=0、s=1、单请求 512 token 停止、不含 prefill 的条件下进行；并发吞吐数字对应特定 pool fraction（0.50 为主）和 batch 设定。
- 私有 KV 数字是 128K 请求的逻辑私有存储；MLA 目标 1.74 MiB，GQA 目标 10.31 MiB。

**仍不确定或未覆盖的部分**

- MLA 草稿在大 batch 下的 compute-bound 开销具体有多大，材料只定性提及，未给出系统的大 batch 扫描。
- 超过 128K 的更长上下文（如 256K）只在 Qwen3.6-27B 的并发准入分析中出现，未给出接受率结果。
- 训练成本、草稿层数选择、信号层选择的敏感性，材料未系统报告。
- 采样温度下的结果只在附录 B 部分给出（T=0.6、1.0），且并非所有基准都有对照。
- 刷新步长 s 的最优值依赖并发设定：s=4 在 5-Bench-64 吞吐更高，但接受率下降，论文未给出自适应 s 的方案。

> **带走一句话**
>
> Bifocal 的贡献不是又一个草稿模型，而是把“草稿模型要不要自己存远距离 KV”这个问题拆开：近场自己存 O(1)，远场从目标 KV 零拷贝读，GQA 上再用零初始化残差把两个子空间对齐——这样显存和上下文就不再是二选一。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 表 1 — “On LongCat-Flash-Lite under DP8 attention and EP8 (Table 1), BIFOCAL achieves the highest 5-Bench acceptance among all evaluated methods, with the largest gain over HiDraft on 128K multi-round retrieval, while reducing p” 支持：LongCat-Flash-Lite 上 BIFOCAL 接受长度最高且私有 KV 减少 99.9%。
- **[S2]** §4.3 表 2 — “BIFOCAL-ANCHOR achieves the highest acceptance among bounded-KV drafters across all five 5-Bench tasks, LongBench v2, GovReport, and both suite averages” 支持：Qwen3 上 BIFOCAL-ANCHOR 在有界 KV 方法中接受长度最高。
- **[S3]** 摘要 — “At 128K tokens, both designs cut private draft KV by over 99.6% without host offload.” 支持：128K 下私有草稿 KV 减少超过 99.6% 且不卸载主机。
- **[S4]** §3.1 公式 (1) — “Ct = Ssink ∪ Wlocal” 支持：上下文被拆成近场私有环、远场共享槽和草稿块三组。
- **[S5]** §3.3 公式 (2) — “K
(ℓ)
sh = RoPE
−1
(K
(mℓ)
T )W
(ℓ)
K , V
(ℓ)
sh = V
(mℓ)
T W
(ℓ)
V . (2)” 支持：BIFOCAL-ANCHOR 用逆 RoPE 加每头适配器把目标 KV 投影到共享基。
- **[S6]** §3.3 公式 (5) — “O = e
Λn−Z
On + e
Λf −Z
Of,
Z = logaddexp(Λn, Λf),” 支持：近场与远场输出用 log-sum-exp 合并成联合 softmax。
- **[S7]** §4.4 表 3 — “w/o Re-RoPE 3.47 2.51 335.68” 支持：去掉紧凑 Re-RoPE 后 MLA 接受长度和吞吐大幅下降。
- **[S8]** §4.4 表 4 — “w/o Near Residual 2.47 2.04 2.63 1.97 1.81 2.17 2.00 2.22 1.90 2.02” 支持：去掉近场残差后 Qwen3-4B 接受长度显著下降。
- **[S9]** §5.1 — “JointLSE assigns minimal attention mass to distant keys in the final draft layer, falling to 1.23% on 4B (remaining below 1.3% across all three epochs) and 4.19% on 8B” 支持：朴素 JointLSE 在 GQA 上最后一层远场注意力质量极低。
- **[S10]** §5.2 表 5 — “keeping initialization nearly constant at 2.38 ms (31.6–35.8× faster)” 支持：有界私有状态把 128K 草稿 KV 初始化延迟降到 2.38 ms。
- **[S11]** §4.2 — “BIFOCAL preserves 51.8% more target KV slots per rank than GPU HiDraft, enabling B = 96 concurrent requests on PublicLong-64 without retractions whereas GPU HiDraft is memory-limited to B = 72” 支持：BIFOCAL 在 PublicLong-64 上维持 B=96 并发，GPU HiDraft 受限于 B=72。
- **[S12]** §4.4 表 4 — “Naive JointLSE fails to improve over a sliding window on either target, while Naive SepGate yields smaller gains and remains well below BIFOCAL-ANCHOR across 5-Bench and 3-Long on both model scales.” 支持：未对齐的朴素融合基线在 GQA 上不如 BIFOCAL-ANCHOR。
- **[S13]** §5.3 — “Caching selected far indices across s = 4 verification rounds reduces Qwen3-8B layer-17 selector latency nearly fourfold (0.20 ms to 0.05 ms per round; see Appendix C).” 支持：刷新步长 s=4 把选择器延迟降低近四倍。
- **[S14]** §3.2 — “MLA drafting can increase compute-bound overhead at large batch sizes” 支持：论文自述 MLA 草稿在大 batch 下可能增加 compute-bound 开销。

**论文自述局限**

- MLA 草稿在大 batch 下可能增加 compute-bound 开销（摘要与 §3.2 明确指出）。
- 未对齐的近远场 KV 混合只在 MLA 目标上有效；GQA 目标必须用 BIFOCAL-ANCHOR 对齐，否则最后一层远场注意力饿死（摘要与 §3.2）。
- 稠密目标上选远场槽需要扫描前缀，成本 Θ(qL)，论文用缓存索引和刷新步长 s 摊销，但 s 增大时接受率会下降（§3.1、表 11）。
- 材料未明确列出其他自述局限；未见对训练成本、草稿层数选择或超过 128K 长度的系统性讨论。

**建议后续验证**

- 在更大 batch（如 B=128 以上）下测量 MLA 草稿的 compute-bound 开销，验证论文的定性判断。
- 在 256K 及以上长度上评估 BIFOCAL 与 BIFOCAL-ANCHOR 的接受长度和并发吞吐，材料只在 Qwen3.6-27B 的准入分析中涉及 256K。
- 对刷新步长 s 做自适应策略验证（如按接受率或负载动态调整），材料只比较了 s=1 与 s=4。
- 在更多 GQA 目标架构（如不同层数、不同 KV 头数）上复现 BIFOCAL-ANCHOR 的对齐效果，材料只覆盖 Qwen3-4B/8B。
- 在采样温度 T>0 的完整基准矩阵上验证接受率优势，材料附录 B 只给出部分对照。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
