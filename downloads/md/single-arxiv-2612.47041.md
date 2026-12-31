# ZeroLattice: Running a 95B Language Model at 2M Context on a Single 32 GB RTX 5090

> 单篇精读 · SINGLE

**核心主张：**用C++20/CUDA引擎把95B MoE模型完整装进32GB消费级显卡，实现2M上下文与320+ tok/s解码。

- 作者：Chafik Moucharaf、Ashish Gupta、Prayush Adhikari
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.NE
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.NE
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47041v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

这篇论文回答一个非常具体的工程问题：一个95.2B参数的开放权重语言模型（Mistral 5 Nano，NemoChonk-Nano-95B-A7B-Preview），在原生MXFP4精度下权重占58.1 GB，而消费级RTX 5090只有32 GB显存。把溢出的层放到系统内存走PCIe，解码速度会掉到3.28 tok/s，对交互式编码或智能体来说完全不可用。论文要证明的是：不靠主机内存卸载权重，也能把整个模型放进单张32 GB显卡，并且保持可用的速度与长上下文能力。

为什么值得读：它没有只盯着“压缩MoE专家”这一条常见路线。论文的流量剖析显示，每token读取的字节里只有12.3%来自10个激活的MoE专家，其余87.7%在稠密混合器、共享专家、稠密FFN和806 MB的输出头上。也就是说，只压路由专家会很快碰到收益递减。ZeroLattice把权重压缩、CUDA内核、运行时调度、KV缓存压缩、投机解码和Linux内存分层当成一个协同设计的系统来处理，并给出了公开基准、吞吐对比和25分钟压力测试。

论文还强调测试纪律：凡是受控测试里失败的思路就放弃，例如精确零码字槽$0^{8}$在相同几何下输给$1^{8}$，于是不再作为主张。所有头条数字都在出厂420 W功耗锁下测得，使用Ubuntu 26.04.1 LTS、nvidia-open 620.70.10、CUDA 13.5.79。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于LLM基础方向下的推理系统与模型压缩交叉线：目标不是提出新的模型结构，而是让一个已有的95B混合架构模型在单张消费级GPU上以可接受的速度和上下文长度运行。具体任务设定是：输入为文本或代码提示（支持OpenAI Chat、Responses、Tekken v15工具调用和MCP 2.x），输出为生成文本或代码编辑；成功标准包括显存驻留（零主机权重卸载）、解码/预填充吞吐、长上下文驻留与检索、公开基准准确率，以及多用户并发下的稳定性。

*任务设定一览*

| 维度 | 设定 |
| --- | --- |
| 模型 | Mistral 5 Nano：95.2B参数，32层GDP线性递归+8层DSA稀疏注意力+512个捷径潜变量MoE专家（6.7B激活） |
| 硬件 | 单张32 GB RTX 5090（sm_120a），出厂420 W功耗锁 |
| 输入 | 文本/代码提示，支持工具调用与结构化输出 |
| 输出 | 生成文本、代码编辑、JSON等结构化结果 |
| 成功标准 | 零主机权重卸载；解码320–333 tok/s；预填充约10k tok/s；2M token单卡驻留；公开基准与稳定性 |

需要区分：论文的“任务”是推理引擎的工程目标，不是训练新模型。它使用已有的Mistral 5 Nano权重，通过量化、内核和系统优化来达成目标；跨架构迁移实验（Qwen3-30B-A3B）只是验证量化配方可迁移，不是主任务。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三道依次出现的墙。第一道是卸载悬崖：把溢出的层放到系统内存走PCIe，解码速度掉到3.28 tok/s，交互式场景不可用。第二道是87.7%非MoE墙：只压缩路由专家收益递减，因为每token读取的字节里10个激活专家只占12.3%，其余在稠密混合器（28.9%）、共享专家与路由器（23.8%）、FP8输出头（20.8%）、稠密FFN（7.8%）和DSA注意力（6.3%）。第三道是运行时、内存与回滚开销：Python和PyTorch占用超过1.3 GiB显存，粗粒度KV页桶让长批次扫描空填充，朴素的缓存准入让并发请求停顿，而拒绝一个投机token会破坏原地递归状态。

**前作/既有路线及其局限**

- 主机内存卸载（如原生MXFP4两级卸载）：权重放系统RAM，PCIe传输把解码压到3.28 tok/s。
- 只压缩路由MoE专家：论文流量剖析显示非MoE字节占87.7%，收益很快饱和。
- llama.cpp UD-IQ2_XXS：100% GPU驻留，24.90 GiB权重，但解码202.98 tok/s、预填充4,952.9/4,525.0 tok/s，且-c 131072时只剩4.9 GiB余量。
- Python/PyTorch推理路径：占用超过1.3 GiB显存，启动约22 s，粗KV页桶和缓存准入造成调度停顿。
- 朴素投机解码：拒绝token会破坏GDP原地递归状态，需要精确回滚机制。
- 低秩或朴素2–3 bit压缩输出头：论文报告高秩结构使这些方法失效（G028）。

> **缺口一句话**
>
> 单卡32 GB跑95B模型的瓶颈不是单一环节，而是“非MoE字节占87.7% + 运行时显存与调度开销 + 递归状态回滚”三者叠加；只改其中一个环节无法同时满足驻留、速度和长上下文。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的解决思路是协同设计：既然87.7%的字节在非MoE部分，就不能只压路由专家；既然Python/PyTorch白占1.3 GiB显存，就把运行时换成独立的C++20/CUDA引擎；既然KV缓存随上下文线性增长，就用2-bit稀疏KV压缩加Linux大页和NVMe分层；既然投机解码会破坏递归状态，就用非变异暂存缓冲区做精确回滚。为什么改这些环节而不是别的：论文用流量剖析和单因素消融来定位瓶颈，例如2-stream重叠单独带来+15.2%（B=1）和+18.0%（B=8），词表筛选单独带来+5.0%，而PDL被实测为-1.5%后放弃。

> **改动逻辑**
>
> 核心借力点是Mistral 5 Nano的Shortcut Latent MoE结构：路由专家读取与注意力/递归混合器相同的预混合残差状态，直到shared_w1之后才合并。这给每个MoE块一个免费的并行窗口，让路由专家与混合器/共享专家在两个CUDA流上并发，且输出逐位一致（max|Δ|=0.0）。另一个借力点是输出头的高秩结构：用4-bit代理做Cauchy-Schwarz上界筛选，剪掉99.9%以上词表后再精确FP8重打分。

> **代价与适用边界**
>
> 代价包括：2-bit KV会削弱逐字复制（MRCR 15/20 vs. 18/20 FP8），所以默认≤128k用无损FP8，超长上下文才切ZL2；投机解码在1M以上关闭draft+shortlist后解码反而跳到244–256 tok/s；词表筛选在幸存者超过8,192时回退全量FP8；引擎只支持170-SM sm_120a GPU，v1.0.0覆盖文本和代码，30层Pixtral视觉塔留到v1.1。适用边界是单卡消费级Blackwell、文本/代码负载、可接受双配置策略的场景。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

ZeroLattice是一个独立的C++20和CUDA引擎，把整个95B模型放进32 GB显存，零主机权重卸载。它由六个协同部分组成：混合精度压缩权重、双流并行执行、快速词表筛选、2-bit稀疏KV压缩加Linux大页/NVMe分层、压缩投机草稿器加精确递归回滚，以及无PyTorch运行时。下面按输入到输出走一遍。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 加载 | zerolattice_m5.zlbin（26.52 GiB基础+0.422 GiB短名单+0.495 GiB MTP-3=27.44 GiB） | 单个对齐GPU分配，断言零主机内存回退 |
| 预填充 | 提示token序列 | KV缓存（FP8默认≤128k，ZL2超长）与首token |
| 解码 | 当前token与KV缓存 | 下一token；投机时验证候选分支 |
| 长上下文 | 超过128k的提示 | ZL2 2-bit稀疏KV，配合HugeTLB/NVMe分层 |

**操作步骤**

1. **步骤1：加载与驻留**：启动时从zerolattice_m5.zlbin流式加载1,704个打包张量到单个对齐GPU分配，显式断言零主机内存回退。去掉Python/PyTorch后释放+1.3 GiB显存，主机RAM降到422 MiB，启动从22 s降到约3.5 s。
2. **步骤2：双流并行解码**：每个MoE块先由384线程融合norm内核准备两个输入状态并发出ev_fork_；s_moe流跑路由、激活专家和FP8上投影，s_main流并行跑32个GDP（或8个DSA）混合器、o_proj、FFN norm和shared_w1；汇合后把路由输出融合进shared_w2的残差写。两流访问不相交的权重和缓冲区，输出逐位一致。
3. **步骤3：词表筛选**：输出头[262,144,3,072]占806 MB、20.8%基础解码流量。先用453.5 MB的4-bit代理Ŵ给全词表打分并找到精确FP8参考logit L_best，再用Cauchy-Schwarz上界U_i筛选能通过min_p的行，幸存者由持久340-CTA内核精确FP8重打分；幸存者超过8,192时回退全量FP8。头延迟从0.475降到0.259 ms。
4. **步骤4：长上下文KV压缩**：每个token在8个DSA层存640个值（256 K+256 V+128 K_idx），FP8下5,280 B/tok。ZL2编解码器做RHT-128旋转、8D向量用2 KB码本gaussvq8z_256编码、附FP16尺度和64-token页的[k_min,k_max]边界框，并保留4页FP8热窗口。最终1,424 B/tok，比FP8小3.71倍，2M token占2.78125 GiB（不含固定缓冲区）。
5. **步骤5：投机解码与精确回滚**：1.75 GiB原生MTP-3草稿器压缩3.54倍到0.495 GiB，配合HotSAM后缀自动机（0.28 μs）和RepoSuffixStore（0.02 μs）。每个候选分支在非变异暂存缓冲区中验证（slot0_mutation=0.0），只重放被接受的前缀，耗时23–112 μs；错误分支对照会发散13.78。
6. **步骤6：内存分层与CPU协处理器**：GPU服务器钉在CCD0，CPU助手隔离到CCD1。Tier-2是28 GiB HugeTLB RAM池，FP8下19.72 GB/s（3.41倍）、ZL2下14.67 GB/s（2.79倍）；Tier-3是10 GiB io_uring O_DIRECT NVMe slab，冷500k上下文重载114.28 ms（6.49 GB/s）。哈希、沙箱、语法检查等都在0 MiB GPU显存下运行。

**公式**

```text
$U_{i}=\hat{w}_{i}^{\top}x+\|E_{i}\|_{2}\|x\|_{2}\geq L_{\text{best}}+\mathbb{I}(T{>}0)\,T\ln(\text{min\_p})-\epsilon(T)$
```

**白话：**白话解释：U_i是第i个词表行的logit上界，由4-bit代理权重ŵ_i与输入x的内积，加上该行量化误差范数||E_i||_2与||x||_2的乘积构成；L_best是精确FP8参考logit；T是温度，min_p是采样阈值，ε(T)=2×10^-3 max(1,T)是保守余量。只有上界不低于阈值加余量的行才进入精确FP8重打分，其余被剪掉。

> **贯穿例子：一次2M上下文代码编辑请求**
>
> 假设用户提交一个2,097,152 token的代码库提示，要求做一处精确编辑。引擎加载27.44 GiB打包权重到32 GB显存；预填充以5,756.0 tok/s跑完，峰值31,421 MiB，ssm_rms=0.0539保持有限。因为超过128k，KV切到ZL2（1,424 B/tok），2M token的KV占2.78125 GiB。解码时draft+shortlist关闭，速度244.22 tok/s；单针检索在2.0M通过（155t）。如果请求是短代码编辑，则走FP8默认路径，投机解码可达1,830.00 tok/s逐位精确编辑。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：所有头条数字在出厂420.00 W功耗锁下测得，Ubuntu 26.04.1 LTS、nvidia-open 620.70.10、CUDA 13.5.79，不使用-lmc。对比基线是100% GPU驻留的Linux CUDA llama.cpp（8899c49，UD-IQ2_XXS，24.90 GiB权重，F16 KV）。ZeroLattice FP8默认配置占27.44 GiB（26.52 GiB基础+0.422 GiB短名单+0.495 GiB MTP-3），零主机权重卸载。

*主结果：吞吐与困惑度（出厂420 W）*

| 系统/模式 | GiB | 原始B=1解码 | 预填充2k/32k | 批处理/投机 | WT-2 PPL |
| --- | --- | --- | --- | --- | --- |
| 原生MXFP4（两级卸载） | 54.11 | 3.28 | –/–（8k:232） | – | 5.5228（16,384t） |
| llama.cpp UD-IQ2_XXS | 24.90 | 202.98±5.42 | 4,952.9/4,525.0 | -c 131072（F16 KV，4.9 GiB空闲） | 6.1252*（8,184t） |
| ZeroLattice（FP8默认） | 27.44 | 320.43（332.90） | 10,069.7/8,669.2 | B=8同提示:1,745.58；编辑:1,830.00 | 6.4512（16,384t） |
| ZeroLattice（ZL2 KV） | 27.44 | 313.82 | –/8,441.7 | 100k B=8实时:867.58（图1,512.05） | – |

数字解读：ZeroLattice在引擎套件里320.43 tok/s，比llama.cpp的202.98快1.58倍；图重放332.90 tok/s，快1.64倍。预填充在2k和32k分别是2.03倍和1.92倍。长上下文方面，2,097,152 token占31,421 MiB，是Mistral广告1M窗口的两倍，ssm_rms=0.0539保持有限，2.0M单针检索通过（155t）。公开基准：AIME 2025 avg@16为93.33%（448/480），LCB v6为89.33%（469/525），OpenAI-MRCR 19/20（95.0%），BFCL v3 278/300（92.7%），MATH-500 L5 52/54（96.3%）。SWE-bench Verified 50题首轮39/50（78.0%），加两次重试41/50（82.0%），llama.cpp为42/50（84.0%），但ZeroLattice生成墙钟快1.54倍/1.28倍。25分钟压力测试完成3,382个请求，零错误、零KV页泄漏、0.0 MiB显存漂移、峰值65.42°C。

> **读数字前先看条件**
>
> 第一，困惑度不可直接比较：llama-perplexity每个2,048-token块用BOS覆盖位置0，只评热后半段（8,184个预测），而ZeroLattice评16,384个冷启动token，且用的是不同检查点（26.79 GiB vs. 发布的26.52 GiB m05基础）。第二，llama-bench喂随机token并每步主机同步，不是背靠背CUDA图；ZeroLattice的B=8同提示测试比多样实时流量激活更少专家。第三，SWE-bench n=50，两次重试不对称，时间不含Docker评分；Terminal-Bench 2.0的6个llama独赢全是ZeroLattice容器超时，且llama混用并发1和3。第四，1M/1.5M单次检索未命中，3×500k未分区只过1/3。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持吞吐对比数字；S2支持2M驻留与检索结果；S3支持公开基准与SWE-bench对比。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **2-stream vs. 1-stream（B=1）** ｜ 状态：已报告
  - 设置：其余固定，仅切换双流/单流
  - 结果：278.06 → 320.43 tok/s，+15.2%，max|Δ|=0.0
  - 判断：双流重叠是逐位精确的有效加速
- **2-stream vs. 1-stream（B=8图）** ｜ 状态：已报告
  - 设置：其余固定，B=8 CUDA图
  - 结果：1,479.04 → 1,745.58 agg tok/s，+18.0%
  - 判断：批处理下收益更大
- **lm_head短名单（M05，B=1）** ｜ 状态：已报告
  - 设置：其余固定，开关词表筛选
  - 结果：241.48 → 253.43 tok/s，+5.0%；内核0.475→0.259 ms（1.83倍）
  - 判断：词表筛选有效且延迟减半
- **GDP vsplits=auto vs. 1（B=1）** ｜ 状态：已报告
  - 设置：其余固定
  - 结果：316.34 → 320.43 tok/s，+1.3%
  - 判断：小幅正收益
- **L2 pin + stream_l2** ｜ 状态：已报告
  - 设置：B=1/B=8
  - 结果：317.50/1,739.9 → 320.43/1,745.58，+0.9%/+0.3%
  - 判断：稳态小收益
- **PDL/griddepcontrol（B=1）** ｜ 状态：已报告
  - 设置：其余固定
  - 结果：320.43 → 315.79 tok/s，-1.5%；B=8为-0.4%
  - 判断：负收益，已放弃（G048）
- **384线程norm融合（B=1图）** ｜ 状态：已报告
  - 设置：其余固定
  - 结果：314.97 → 332.90 tok/s，+5.7%，每步少28次启动
  - 判断：内核融合有效
- **细粒度PAGE_CAP_BUCKETS（B=4 16k）** ｜ 状态：已报告
  - 设置：其余固定
  - 结果：799.56 → 882.01 agg tok/s，+10.3%
  - 判断：减少约30k空填充token，调度修复有效
- **fast_tail_队列（100k B=8实时）** ｜ 状态：已报告
  - 设置：其余固定
  - 结果：478.80 → 867.58 agg tok/s，+81.2%
  - 判断：移除414 ms准入停顿，实时并发收益最大
- **T=2048预填充（1s_nt2→nt4→2s）** ｜ 状态：已报告
  - 设置：热修复后
  - 结果：8,121.5 → 9,067.5/9,904.8 tok/s，+11.7%/+9.2%；2s_nt4达10,069.7
  - 判断：预填充内核调优有效
- **量化配方阶梯（A0–A4+）** ｜ 状态：已报告
  - 设置：32提示固定评估套件
  - 结果：A0均匀2.0 bpw RTN无旋转：lastKL 4.8423、Top-1 0.00%；A1b RHT+gaussvq8z_256（0^8→1^8）：lastKL 0.7131、Top-1 46.88%；A2b w1 LDLQ+w2 3-gain RTN：lastKL 0.6219、Top-1 40.62%；A4+ U4_plus8vip16（26.79 GiB）：lastKL 0.2218、Top-1 75.00%
  - 判断：旋转和码本设计关键；w2 3-gain RTN避免池化Hessian尖峰；最终配方最优
- **跨架构迁移（Qwen3-30B-A3B）** ｜ 状态：已报告
  - 设置：同一量化配方迁移到稠密注意力模型
  - 结果：Sub9（8.6 GB，2.06 bpw）lastKL=0.1751、Top-1 90.6%；Flagship（10.7 GB，2.63 bpw）lastKL=0.1794、Top-1 87.5%；llama.cpp UD-IQ1_S lastKL=0.7055、Top-1 62.5%；内部82题回归Sub9/Flagship 65/82、68/82 vs. UD-IQ1_S 60/82、BF16 70/82
  - 判断：量化配方可迁移，但内部套件有16/82开发重叠，不计入头条
- **2-bit KV对逐字复制的影响** ｜ 状态：已报告
  - 设置：配对M08检查
  - 结果：MRCR 15/20（ZL2）vs. 18/20（FP8）
  - 判断：2-bit量化削弱逐字复制，因此默认≤128k用FP8，超长才切ZL2
- **投机解码在超长上下文的开关** ｜ 状态：已报告
  - 设置：1M以上关闭draft+shortlist
  - 结果：解码从41.88–47.97跳到244.22–256.53 tok/s
  - 判断：超长上下文下投机开销大于收益，关闭后更快
- **词表筛选的精确性验证** ｜ 状态：已报告
  - 设置：min_p=0.005
  - 结果：KL_FP64=3.25×10^-12，B=1 16/16、B=2 32/32贪心匹配
  - 判断：经验上可忽略差异，但形式化IEEE-754边界证明留待未来
- **失败路线清单（GRAVEYARD）** ｜ 状态：已报告
  - 设置：受控测试
  - 结果：池化w2 Block-LDLQ（G002）、低秩/INT2/INT3输出头（G028）、NVFP4 shared_w2（G031）、MoE自投机（半速，G014）、数据中心tcgen05/TMEM（G001）、OUTER_VEC_32F（G045）、PDL（G048）、MQA_SPLIT_K=64（G050）、3宽预取（G051）、B=1 WARPS=4（G052）、128线程预填充索引器（G053）
  - 判断：这些路线被实测否定或不可用
- **完整图DRAM计数器捕获** ｜ 状态：未报告
  - 设置：论文称全图DRAM计数器捕获留待未来工作
  - 结果：材料未提供
  - 判断：现有流量数字是分析性字节量估计，不是全图硬件计数器
- **RULER多针生存曲线超过1M** ｜ 状态：未报告
  - 设置：论文称这是最尖锐的下一步
  - 结果：材料未提供
  - 判断：超长检索的逐阶段生存日志尚未做
- **冻结的留出跨文件编辑基准** ｜ 状态：未报告
  - 设置：论文列为后续工作
  - 结果：材料未提供
  - 判断：现有代码编辑数字是提示局部或精确续写，不是留出跨文件
- **更大n的对称重试智能体评估** ｜ 状态：未报告
  - 设置：论文列为后续工作
  - 结果：材料未提供
  - 判断：SWE-bench n=50且重试不对称，非劣性主张证据不足
- **视觉塔（Pixtral 30层）** ｜ 状态：不适用
  - 设置：v1.0.0不支持，留到v1.1
  - 结果：材料未提供
  - 判断：当前发布只覆盖文本和代码，视觉组件不适用

分析：消融显示收益最大的不是单个内核微调，而是系统级修复。fast_tail_队列在100k实时并发下带来+81.2%，细粒度页桶+10.3%，双流重叠+15.2%/+18.0%，norm融合+5.7%，词表筛选+5.0%。相反，PDL是-1.5%被放弃，说明并非所有“现代”内核特性都有效。量化阶梯说明旋转（RHT）是防止崩溃的关键：无旋转的均匀2.0 bpw RTN直接Top-1 0.00%；$0^{8}$码字槽在相同几何下输给$1^{8}$（lastKL -0.0225，+3.13 pp），所以论文撤回了精确零槽假设。2-bit KV有明确代价：MRCR 15/20 vs. 18/20，这直接催生了Dual-Profile策略。超长上下文关闭投机后解码更快，说明投机收益随上下文长度反转。

**论文自述局限**

- 全图DRAM计数器捕获留待未来工作；现有流量数字是分析性字节量估计。
- 词表筛选的拒绝尾部logit仍是代理值，形式化IEEE-754舍入边界证明留待未来。
- 2-bit KV削弱逐字复制（MRCR 15/20 vs. 18/20 FP8），因此默认≤128k用FP8。
- 1M/1.5M单次检索未命中，3×500k未分区只过1/3；默认粗筛选只保留512页（2M提示的1.56%）。
- SWE-bench n=50对非劣性主张偏小，时间不含Docker评分，两次重试不对称。
- Terminal-Bench 2.0中llama.cpp混用并发1和3（3次重试），原始墙钟不可直接比较。
- v1.0.0只支持文本和代码，30层Pixtral视觉塔留到v1.1。
- 跨架构迁移的内部82题回归套件有16/82开发重叠，不计入头条。
- 与其他RTX 5090常驻引擎的匹配轨迹对比尚未做。
- RTX PRO 6000的投影是未测试的分析性外推。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- ZeroLattice把95.2B Mistral 5 Nano完整放进32 GB RTX 5090，零主机权重卸载，420 W锁下解码320–333 tok/s（比llama.cpp快1.58–1.64倍），预填充约10k tok/s。
- 2M token单卡驻留（31,421 MiB），ssm_rms=0.0539保持有限，2.0M单针检索通过。
- 公开基准：AIME 2025 93.33%、LCB v6 89.33%、OpenAI-MRCR 19/20、BFCL v3 278/300、MATH-500 L5 52/54。
- SWE-bench Verified首轮39/50、重试后41/50，生成墙钟比llama.cpp快1.54倍/1.28倍。
- 25分钟压力测试3,382请求零错误、零KV页泄漏、0.0 MiB显存漂移。
- 双流重叠、词表筛选、2-bit KV、精确回滚、无PyTorch运行时和内存分层各自有受控消融支持。

**结论成立的条件**

- 硬件是170-SM sm_120a消费级Blackwell（RTX 5090），出厂420 W功耗锁，Ubuntu 26.04.1 LTS、nvidia-open 620.70.10、CUDA 13.5.79，不用-lmc。
- 模型是Mistral 5 Nano（32 GDP+8 DSA+512 MoE专家），v1.0.0只覆盖文本和代码。
- 吞吐对比基线是llama.cpp 8899c49 UD-IQ2_XXS、F16 KV、-c 131072；llama-bench喂随机token并每步主机同步。
- 困惑度数字不可直接比较：不同检查点、不同评分token数（8,184 vs. 16,384）。
- SWE-bench和Terminal-Bench的n=50、重试不对称、超时归因等条件限制了非劣性结论。
- 2-bit KV只在超长上下文和大并发时启用；≤128k默认无损FP8。

**仍不确定或未覆盖的部分**

- 全图DRAM计数器捕获未做，流量数字是分析性估计。
- 词表筛选的形式化IEEE-754边界证明未做。
- 1M/1.5M检索未命中，RULER多针生存曲线超过1M未做。
- 冻结的留出跨文件编辑基准未做。
- 更大n、对称重试的智能体评估未做。
- 与其他RTX 5090常驻引擎的匹配轨迹对比未做。
- 视觉塔（Pixtral 30层）未在v1.0.0支持。
- RTX PRO 6000投影未测试。
- 跨架构迁移的内部82题套件有16/82开发重叠。

> **带走一句话**
>
> 在单张32 GB消费级显卡上跑95B模型，关键不是只压MoE专家，而是同时处理87.7%的非MoE字节、运行时显存与调度开销、以及递归状态回滚；ZeroLattice用协同设计证明了这条路可行，但它的准确率对比和超长检索仍有明确的条件与未覆盖项。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.1 表2 — “ZeroLattice runs 1.58 $\times$ faster in the engine suite (320.43 tok/s) and 1.64 $\times$ faster in graph replay (332.90 tok/s) vs. 202.98 tok/s in llama-bench” 支持：主结果中解码吞吐对比数字
- **[S2]** §3.1 表1 — “2,097,152 tokens—double Mistral’s advertised 1M window—fit inside 31,421 MiB of a single 32 GB card with stable FP32 recurrences (ssm_rms=0.0539) and verbatim recall on the 2.0M prompt.” 支持：2M token单卡驻留与检索结果
- **[S3]** §4.3 表3 — “It resolved 39/50 on the initial 50-step pass (1.54 $\times$ faster generation wall-clock than llama.cpp’s 42/50; two truncated tasks hit step limits vs. zero for llama.cpp).” 支持：SWE-bench对比与条件
- **[S4]** §1 Introduction — “Exact traffic profiling shows the 10 active experts account for only 12.3% of bytes read per token; the remaining 87.7% sits in dense mixers, shared experts, dense FFNs, and an 806 MB output head.” 支持：问题缺口：非MoE字节占87.7%
- **[S5]** §2.2 — “Under a strict single-factor switch (Table 4), 2-stream overlap alone lifts $B{=}1$ decode by +15.2% (278.06 $\rightarrow$ 320.43 tok/s) and $B{=}8$ by +18.0% (1,479.04 $\rightarrow$ 1,745.58 agg tok/s).” 支持：双流重叠的消融结果
- **[S6]** §2.4 — “Head latency drops from 0.475 to 0.259 ms (1.83 $\times$ ), lifting $B{=}1$ by +5.0%” 支持：词表筛选的消融结果
- **[S7]** §3.1 — “Because 2-bit quantization softens verbatim copying (MRCR 15/20 vs. 18/20 FP8 in paired M08 checks), ZeroLattice uses a Dual-Profile policy: lossless FP8 is the default up to 128k tokens, and ZL2 switches on for ultra-long contexts and large swarms.” 支持：2-bit KV的代价与双配置策略
- **[S8]** §5 表4 Part A — “A0: Uniform 2.0 bpw RTN (no RHT) | 4.8423 | 4.9483 | 0.00% | Catastrophic collapse without rotation” 支持：量化消融：无旋转崩溃
- **[S9]** §5 表4 Part B — “fast_tail_ queue (100k $B{=}8$ live) | 478.80 | 867.58 | +81.2% | Removes 414 ms admission stall” 支持：调度修复的消融结果
- **[S10]** §4.2 — “llama-perplexity overwrites position 0 of every chunk with BOS and scores only the warm second half (8,184 predictions), while ZeroLattice scored all 16,384 cold-start tokens on a different checkpoint from the shipped 26.52 GiB m05 base.” 支持：困惑度不可直接比较的条件
- **[S11]** §4.4 — “ZeroLattice passed 10/10 hard gates with zero errors, zero leaked KV pages, 0.0 MiB steady VRAM drift, and a cool 65.42 ∘C peak.” 支持：25分钟压力测试稳定性
- **[S12]** §7 Scope & Next Steps — “Key follow-on work includes matched-trace comparisons against other resident RTX 5090 engines, calibrated perplexity masks plus full-graph ncu DRAM counters, RULER multi-needle survival curves past 1M tokens, frozen held-out cross-file editing benchmarks, larger-$n$ agentic evaluations with symmetric retry rules, per-problem AIME logging, and formal IEEE-754 rounding proofs for the shortlist.” 支持：论文自述局限与后续工作

**论文自述局限**

- 全图DRAM计数器捕获留待未来工作；现有流量数字是分析性字节量估计。
- 词表筛选的拒绝尾部logit仍是代理值，形式化IEEE-754舍入边界证明留待未来。
- 2-bit KV削弱逐字复制（MRCR 15/20 vs. 18/20 FP8），因此默认≤128k用FP8。
- 1M/1.5M单次检索未命中，3×500k未分区只过1/3；默认粗筛选只保留512页（2M提示的1.56%）。
- SWE-bench n=50对非劣性主张偏小，时间不含Docker评分，两次重试不对称。
- Terminal-Bench 2.0中llama.cpp混用并发1和3（3次重试），原始墙钟不可直接比较。
- v1.0.0只支持文本和代码，30层Pixtral视觉塔留到v1.1。
- 跨架构迁移的内部82题回归套件有16/82开发重叠，不计入头条。
- 与其他RTX 5090常驻引擎的匹配轨迹对比尚未做。
- RTX PRO 6000的投影是未测试的分析性外推。

**建议后续验证**

- 在相同token轨迹上与其他RTX 5090常驻引擎做匹配对比，消除llama-bench随机token和主机同步差异。
- 用校准后的困惑度掩码和全图ncu DRAM计数器复核流量与吞吐分析。
- 在1M以上做RULER多针生存曲线，并加入逐阶段筛选生存日志。
- 冻结预编辑快照，在留出跨文件编辑基准上端到端评分。
- 用更大n和对称重试规则重跑SWE-bench与Terminal-Bench，并记录每题AIME轨迹。
- 为词表筛选补充形式化IEEE-754舍入边界证明或更严格的数值验证。
- 在RTX PRO 6000上重跑内核测试与占用率扫描，验证附录D的投影。
- 在无开发重叠的留出集上复核Qwen3-30B-A3B迁移结果。


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
