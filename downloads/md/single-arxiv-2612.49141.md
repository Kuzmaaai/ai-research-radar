# Evaluating Compression Techniques for 3D Gaussian Splatting-based Immersive Scene Streaming over 5G/B5G Networks

> 单篇精读 · SINGLE

**核心主张：**在free5GC 5G/B5G平台上端到端评测3DGS/4DGS压缩与交付格式对沉浸式场景流传输的影响。

- 作者：Jhojan Asdrubal Orozco Mompotes、Andres Felipe Muñoz Prado、Daniela Andrea Diaz Medina、Carlos Hernan Tobar Arteaga
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.AI
- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.AI
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49141v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

沉浸式3D场景流（XR、全息通信、交互式体积可视化）被预期成为5G/B5G网络中最苛刻的服务类别之一。与常规视频不同，它需要传输空间丰富、时间一致的3D场景表示，并支持自由视角导航、远程协作等交互。这类服务对带宽、时延、传输稳定性和并发可扩展性都有严格要求，因此高效交付不仅取决于网络容量，也取决于3D内容的表示、压缩、传输、重建与渲染机制。

3D Gaussian Splatting（3DGS）把场景建模为带几何与外观属性的各向异性高斯基元集合，支持实时可视化并保留细节；其动态扩展4DGS进一步引入时间形变分量，用规范高斯模型加时空参数表示随时间变化的场景。这种表示对沉浸式流传输很有吸引力，但高保真3DGS/4DGS会产生大量几何、外观与时间数据，推高存储与传输需求。在动态场景中，同一场景既可以作为紧凑训练表示传输，也可以展开为重建场景状态的时间序列传输，两者在传输数据量、文件数、客户端重建成本、启动时延和播放就绪度上形成不同权衡。

这篇论文值得读的地方在于：它没有把压缩只当作存储优化，而是把压缩策略、交付格式和5G用户面传输行为放在同一条端到端链路里评测。论文在free5GC-based 5G/B5G用户面平台上，通过Data Network–UPF–gNB/RAN–UE路径做应用层HTTP交付，比较紧凑模型级交付与展开序列交付，并考察压缩级别、交付格式、用户面转发、GTP隧道、带宽可用性和并发访问对流传输性能的影响。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于“沉浸式媒体交付 + 3DGS压缩 + 5G/B5G网络评测”的交叉线，任务类型是端到端实验评测，而不是提出新的压缩算法或新的网络协议。它要回答的核心问题是：在5G/B5G用户面路径上，压缩级别和交付格式如何共同影响沉浸式场景流传输的端到端表现。

*任务设定：输入、输出与成功标准*

| 维度 | 内容 |
| --- | --- |
| 输入 | 从多视角捕获的沉浸式场景（coffee_martini，1352×1014，18相机，每相机300帧），经COLMAP初始化后训练3DGS/4DGS模型；压缩阶段输入为训练后的紧凑4DGS表示（41.64 MB） |
| 处理 | 训练后压缩（剪枝、SH降阶、量化、HexPlane压缩、熵编码）→ 选择交付格式（Native 4DGS、Original PLY sequence、Compressed artifact、Compressed-derived sequence）→ 经free5GC 5G/B5G用户面HTTP传输 |
| 输出 | 压缩指标（编码大小、压缩比、存储节省、压缩/解压时间、分块数）、客观质量（PSNR/SSIM/LPIPS/VMAF）、网络与可扩展性指标（下载时间、启动时延、吞吐、goodput）、主观QoE评分 |
| 成功标准 | 在可接受的重建/渲染质量下降低传输开销，并改善下载时间、启动时延与并发可扩展性；论文用“紧凑模型级交付与压缩格式减少传输开销、下载时间和播放中断，而展开重建序列即使在高带宽下仍可扩展性较差”来概括成功判据 |

需要明确：论文的“成功标准”不是单一数值阈值，而是多指标权衡。压缩配置的选择要同时看大小缩减、重建质量、导出时间和目标网络场景；网络评测则看下载时间、启动时延、吞吐、goodput以及并发下的退化程度。论文没有给出一个统一的综合评分公式来判定“最优配置”，而是按场景给出适用建议。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有3DGS压缩研究已经提出多种降低模型复杂度与数据量的手段，但它们大多把压缩当作存储或模型层面的优化，较少把压缩策略、交付格式和5G用户面传输行为放在同一条端到端链路里联合评测。论文指出，压缩不仅改变传输数据量，还会影响接收端重建复杂度、渲染性能和交付可扩展性；量化可能降低属性精度，剪枝可能移除相关几何或外观信息，SH降阶可能影响视角相关渲染质量。因此，只看压缩比或只看网络带宽都不足以判断沉浸式流传输是否可行。

**前作/既有路线及其局限**

- 3DGS/4DGS表示本身：提供高视觉质量与实时渲染，但高保真模型数据量大，动态场景还带来时间参数与重建复杂度，直接部署到移动网络受存储与传输约束。
- 模型级压缩（剪枝、SH降阶、属性量化、熵编码、结构优化）：能降低模型大小，但各自引入质量或渲染权衡；论文引用工作指出量化可能降低属性精度、剪枝可能移除相关信息、SH降阶可能影响视角相关质量。
- 动态高斯时空编码：可减少时间冗余，但论文材料没有给出其在5G用户面端到端交付中的系统评测。
- 其他3D场景压缩路线（K-Planes vs V-PCC、显著性引导压缩、分层神经表示、轻量重建管线）：论文在相关工作里列出，但材料没有提供这些路线在本文5G/B5G平台上的实测对比。
- 展开序列交付（把动态场景重建为多个PLY文件再传输）：可把重建负担从接收端卸下、简化播放，但会显著增加传输数据量和文件传输次数，可能影响传输效率与流可扩展性。

> **缺口一句话**
>
> 现有工作多把压缩当作存储优化或模型级问题，缺少在真实5G/B5G用户面路径上把“压缩级别 × 交付格式 × 并发/带宽条件”联合起来看的端到端评测；论文要补的正是这个联合视角。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“交付环节的组织方式与评测方式”，而不是只改压缩算法本身。理由在于：同一动态场景既可以传紧凑训练表示，也可以传展开的300个PLY文件；两者在数据量、文件数、客户端重建成本、启动时延和播放就绪度上差异巨大。如果只比较压缩比，就看不出“传什么形态”对端到端流传输的影响；如果只比较网络带宽，也解释不了为什么展开序列在高带宽下仍然慢。因此，论文把压缩配置和交付格式作为两个可独立变化的因素，放到同一条free5GC用户面路径上做对照。

> **改动逻辑**
>
> 论文的借力点是：3DGS/4DGS的紧凑模型表示天然适合“少量文件、模型级交付”，而展开PLY序列天然适合“直接播放、但大量文件”。把这两种交付形态并排放在5G用户面上测，就能把“表示大小”和“内容组织/文件数”对端到端性能的贡献分开看。代价是：评测范围被限制在应用层HTTP交付和用户面路径，不覆盖无线物理层损伤、自适应调制编码、HARQ重传、载波聚合、切换和用户移动性。

> **适用边界**
>
> 这套评测适用于：在可控的free5GC-based 5G/B5G用户面平台上，比较不同压缩配置与交付格式对HTTP文件传输性能的影响。它不适用于：直接推断真实无线接入网在移动性、丢包、抖动下的绝对性能；也不适用于把论文的压缩配置当作通用最优配置——论文明确说压缩配置应按目标部署场景选择。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法部分是一条端到端处理链：多视角捕获与训练 → 训练后压缩 → 选择交付格式 → 经free5GC 5G/B5G用户面HTTP传输 → 接收端解码/重建/播放与指标评测。论文把压缩定义为训练后过程，作用于场景重建后得到的高斯表示；对动态场景，训练模型被视为紧凑表示，因为它用规范高斯参数描述空间结构与外观，用时间形变参数表示场景演化。压缩同时作用于空间与时间分量，然后再决定是传紧凑模型还是传展开序列。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 训练 | coffee_martini多视角数据（1352×1014，18相机，每相机300帧，17训练视角+1留出评估视角），COLMAP点云初始化 | 3DGS（10,000迭代）与4DGS（14,000迭代）模型；紧凑4DGS表示41.64 MB；导出PLY序列9,060 MB |
| 压缩 | 训练后的紧凑4DGS表示（41.64 MB） | 不同配置的压缩产物：Balanced 10.70 MB、Aggressive 5.47 MB、EntropyGS-inspired 13.88 MB、SH-only 30.93 MB |
| 交付 | Native 4DGS、Original PLY sequence（300个.ply）、Compressed artifact（.4dgs或分块.4dgsc）、Compressed-derived sequence（300个.ply） | 经Data Network–UPF–gNB/RAN–UE路径的HTTP传输；记录下载数据量、总传输时间、下载时间、启动时延、吞吐、goodput |
| 评测 | 传输记录与重建结果 | 压缩指标、PSNR/SSIM/LPIPS/VMAF、网络与可扩展性指标、15名参与者的主观QoE评分 |

**操作步骤**

1. **步骤1：场景捕获与高斯重建**：从多视角捕获coffee_martini场景，用COLMAP估计相机参数并生成几何初始化；静态基线用3DGS训练10,000迭代，动态模型用4DGS训练14,000迭代。得到紧凑4DGS表示（41.64 MB）和导出的300-PLY序列（9,060 MB）。
2. **步骤2：训练后压缩**：对紧凑4DGS表示施加可配置压缩：高斯剪枝按激活不透明度$\alpha_{i}=\sigma(o_{i})$与阈值$\tau_{\alpha}$移除低贡献基元；SH降阶减少视角相关外观系数；参数量化降低属性数值精度；HexPlane压缩对时间形变分量$\Theta$的平面做精度降低或低秩近似；最后用熵编码把序列化表示映射为紧凑比特流。按表I组合成Balanced、Aggressive、EntropyGS-inspired、SH-only四种配置。
3. **步骤3：选择交付格式**：在四种格式中选：Native 4DGS（紧凑表示，含规范高斯模型与时间形变参数）、Original PLY sequence（从原始4DGS导出的300个.ply）、Compressed artifact（压缩后的.4dgs或分块.4dgsc）、Compressed-derived sequence（从压缩模型重建的300个.ply）。紧凑模型级交付只需少量文件；展开序列交付把重建负担从接收端卸下，但增加数据量与文件数。
4. **步骤4：经free5GC用户面HTTP传输**：在free5GC-based平台上，VM1托管5G核心组件、UPF和Data Network内容服务器，VM2托管UE与RAN/gNB。客户端通过HTTP请求紧凑模型文件或300个PLY文件；记录下载数据量与总传输时间，计算下载时间、启动时延、吞吐和goodput。Iperf3只用于表征用户面路径可达吞吐，不用于请求或传输场景文件。
5. **步骤5：多条件评测与主观QoE**：网络条件取1 Gbps、10 Gbps、100 Gbps三种带宽配置，并发取1、3、6个同时客户端。客观质量用PSNR、SSIM、LPIPS、VMAF；主观QoE由15名参与者对Original 4DGS、Aggressive、Balanced、SH-only四种表示做1–5分评分（视觉质量、细节、稳定性、总体满意度）和成对偏好比较。

**公式**

```text
$\mathcal{C}_{k}^{*}=\arg\min_{\mathcal{C}_{k}}\lambda_{s}S(\widetilde{M}_{k})+\lambda_{t}T_{dec}(\widetilde{M}_{k})+\lambda_{e}E_{rec}(\widetilde{M}_{k})\quad\text{s.t. }Q(\hat{I}_{k},I)\geq Q_{\min}$
```

**白话：**白话解释：$\mathcal{C}_{k}$是第k种压缩操作或配置，$\widetilde{M}_{k}$是压缩后的模型；$S$是压缩模型大小，$T_{dec}$是解码时间，$E_{rec}$是重建失真，$\lambda_{s},\lambda_{t},\lambda_{e}$是权重；$Q(\hat{I}_{k},I)$是重建图像$\hat{I}_{k}$与参考图像$I$之间的视觉质量指标，$Q_{\min}$是最低可接受质量。整体在说：在质量不低于下限的前提下，选一个让“大小+解码时间+重建失真”加权和最小的压缩配置。

**公式**

```text
$P\approx U_{r}\Sigma_{r}V_{r}^{\top},\qquad r\ll\min(H_{P},W_{P})$
```

**白话：**白话解释：对HexPlane中一个学习到的平面$P\in\mathbb{R}^{H_{P}\times W_{P}}$做低秩近似，用秩$r$远小于平面行列数的最小值的$U_{r}\Sigma_{r}V_{r}^{\top}$来近似原平面。它降低时间形变表示的存储需求，但可能影响时间保真度与运动一致性。

> **贯穿例子：coffee_martini场景从训练到传输**
>
> 输入是coffee_martini多视角数据（1352×1014，18相机，每相机300帧）。训练后得到紧凑4DGS表示41.64 MB；如果展开成300个PLY文件，则是9,060 MB。压缩阶段：Balanced把41.64 MB压到10.70 MB（压缩比3.89，存储节省74.30%），PSNR从27.62 dB降到24.76 dB；Aggressive压到5.47 MB（压缩比7.62，节省86.90%），PSNR降到21.95 dB；SH-only只降到30.93 MB（节省25.31%），PSNR 25.15 dB。交付阶段：如果传Native 4DGS或Compressed artifact，客户端只收少量文件；如果传Original PLY sequence或Compressed-derived sequence，客户端要收300个文件。论文报告，紧凑模型级交付在所有带宽配置下下载时间最低，展开序列即使带宽从1 Gbps升到100 Gbps也只有很小变化；并发从1增到6时，展开序列的下载时间与启动时延仍显著高于紧凑格式。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：场景为DyNeRF基准的coffee_martini，分辨率1352×1014，18相机，每相机300帧，17个训练视角、1个留出评估视角；静态3DGS训练10,000迭代，动态4DGS训练14,000迭代，COLMAP点云初始化。硬件为Intel Core i9-14900、NVIDIA RTX 2000 Ada Generation 16 GB、32 GB RAM；训练在WSL2 Ubuntu 24.04.1 LTS下用Python 3.10.18、CUDA 11.8、PyTorch 2.7.0+cu118、COLMAP 3.13.0；网络实验在Ubuntu Server虚拟机（Linux 5.15.0-171-generic）上运行。网络条件为1/10/100 Gbps带宽与1/3/6并发客户端。

*压缩配置的压缩、客观质量与导出时间（表VI）*

| 配置 | 大小(MB) | 压缩比 | 存储节省(%) | PSNR(dB) | SSIM | LPIPS | VMAF | 导出时间(s) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Original compact 4DGS | 41.64 | 1.00 | – | 27.62 | 0.8980 | 0.1790 | 60.9150 | 292.00 |
| Balanced | 10.70 | 3.89 | 74.30 | 24.76 | 0.8544 | 0.2296 | 44.4373 | 86.22 |
| Aggressive | 5.47 | 7.62 | 86.90 | 21.95 | 0.8119 | 0.2539 | 51.9347 | 48.97 |
| EntropyGS-inspired | 13.88 | 3.00 | 66.70 | 23.75 | 0.8126 | 0.2780 | 31.8471 | 141.77 |
| SH-only | 30.93 | 1.35 | 25.31 | 25.15 | 0.8637 | 0.2194 | 46.8700 | 137.40 |

*主观QoE平均评分（1–5分，表VII）*

| 配置 | 视觉质量 | 细节 | 稳定性 | 总体满意度 | 均值 |
| --- | --- | --- | --- | --- | --- |
| Original 4DGS | 3.93 | 3.73 | 3.80 | 4.07 | 3.88 |
| Aggressive | 3.13 | 3.13 | 3.27 | 3.47 | 3.25 |
| Balanced | 3.53 | 3.67 | 3.73 | 3.87 | 3.70 |
| SH-only | 3.93 | 3.93 | 3.73 | 4.00 | 3.90 |

数字解读：压缩方面，Aggressive取得最高压缩比7.62和86.90%存储节省，编码大小5.47 MB，导出时间从292 s降到48.97 s，但PSNR从27.62 dB降到21.95 dB、SSIM从0.8980降到0.8119、LPIPS从0.1790升到0.2539，主观均值3.25为最低。Balanced取得74.30%存储节省、10.70 MB，PSNR 24.76 dB、SSIM 0.8544、主观均值3.70，是论文推荐的折中点。SH-only质量最高（PSNR 25.15 dB、主观均值3.90），但压缩比只有1.35、节省25.31%，对受限网络实用性有限。EntropyGS-inspired压缩比3.00、节省66.70%，但PSNR 23.75 dB、LPIPS 0.2780、VMAF 31.8471，论文明确说它是受EntropyGS启发的探索性近似，不是直接复现。网络方面，论文报告紧凑模型级交付在所有带宽配置下下载时间最低，Aggressive最短、Balanced次之；展开格式下载时间显著更长，展开4DGS序列最高；带宽从1 Gbps升到100 Gbps对多数格式只有很小变化，尤其展开表示；并发从1增到6时，紧凑格式保持较低下载时间与启动时延，展开序列即使压缩后仍显著更高。论文还报告展开格式可能因传输数据量大而观察到更高吞吐，但这不代表更好的流传输性能，因为下载时间和启动时延也更长。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持“交付格式是端到端行为的主导因素”这一主结论；S2支持Aggressive压缩比最高但质量下降的权衡；S3支持Balanced作为折中工作点的判断。

> **读数字前先看条件**
>
> 这些结果是在free5GC-based 5G/B5G用户面平台上、应用层HTTP文件传输、可控带宽（1/10/100 Gbps）与并发（1/3/6客户端）条件下得到的；论文明确把物理层无线损伤、自适应调制编码、HARQ重传、载波聚合、切换和用户移动性排除在范围之外。因此不能把这里的下载时间、启动时延、吞吐和goodput直接当作完整无线接入网的绝对性能；论文也强调结果应被解读为应用层与用户面交付性能。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **SH-only配置（仅SH降阶）** ｜ 状态：已报告
  - 设置：表I：Pruning为“–”，SH degree为“Reduced only”，Quantization为“–”，HexPlane为“–”，Entropy coding为“–”；目的是隔离SH降阶的影响。
  - 结果：表VI：大小30.93 MB，压缩比1.35，存储节省25.31%，PSNR 25.15 dB，SSIM 0.8637，LPIPS 0.2194，VMAF 46.8700，导出时间137.40 s；表VII主观均值3.90，为四者最高。
  - 判断：仅降SH能在压缩替代方案中保留最高视觉质量，但压缩比有限，对网络受限流传输的实用性降低；论文据此把它主要用于压缩导向比较与消融分析。
- **EntropyGS-inspired配置（熵感知统计编码消融）** ｜ 状态：已报告
  - 设置：表I：剪枝$\tau_{\alpha}=0.005$、max. 150k，SH degree 2，Attribute-adaptive量化，HexPlane仅高斯属性，PMF-rank packing + zstd/zlib；论文明确说这是受EntropyGS启发的探索性近似，不含G-PCC编码、剪枝后优化或真正算术编码器。
  - 结果：表VI：大小13.88 MB，压缩比3.00，存储节省66.70%，PSNR 23.75 dB，SSIM 0.8126，LPIPS 0.2780，VMAF 31.8471，导出时间141.77 s。
  - 判断：该配置在压缩与质量之间表现不如Balanced，且论文自己限定它不是EntropyGS直接复现，因此只能作为熵感知统计编码的消融参考，不能据此评价EntropyGS原方法。
- **Balanced vs Aggressive压缩级别对比** ｜ 状态：已报告
  - 设置：表I：Balanced为$\tau_{\alpha}=0.005$、max. 150k、SH degree 1、float16、Quantization-based HexPlane、zlib level 6；Aggressive为$\tau_{\alpha}=0.01$、max. 80k、SH degree 0、float16、SVD rank 4、zlib level 9。
  - 结果：表VI：Balanced 10.70 MB/74.30%节省/PSNR 24.76 dB/SSIM 0.8544/主观均值3.70；Aggressive 5.47 MB/86.90%节省/PSNR 21.95 dB/SSIM 0.8119/主观均值3.25。
  - 判断：更强压缩带来更小体积和更短导出时间，但质量与主观满意度下降；论文把Balanced作为兼顾网络性能与感知质量的实用工作点，把Aggressive留给高度受限传输场景。
- **交付格式对比（紧凑模型级 vs 展开PLY序列）** ｜ 状态：已报告
  - 设置：表II：Native 4DGS、Original PLY sequence（300个.ply）、Compressed artifact（.4dgs或分块.4dgsc）、Compressed-derived sequence（300个.ply）；在1/10/100 Gbps与1/3/6并发下经free5GC用户面HTTP传输。
  - 结果：论文报告：紧凑模型级交付在所有带宽配置下下载时间最低，Aggressive最短、Balanced次之；展开格式下载时间显著更长，展开4DGS序列最高；带宽从1 Gbps升到100 Gbps对多数格式只有很小变化；并发增加时展开序列的下载时间与启动时延仍显著高于紧凑格式。
  - 判断：交付格式是端到端行为的主导因素；可扩展性不仅由表示大小决定，还由内容组织、对象级传输开销和每客户端请求的独立文件数决定。
- **压缩对展开序列交付的单独贡献** ｜ 状态：材料缺失
  - 设置：材料比较Original PLY sequence与Compressed-derived sequence，但未提供把“压缩级别”与“展开序列”完全解耦的逐项消融表。
  - 结果：论文只给出定性结论：压缩降低展开序列大小，但其时延值仍显著高于紧凑格式；材料没有提供展开序列在不同压缩配置下的逐项数值表。
  - 判断：现有材料不足以量化“压缩对展开序列交付”的独立贡献，不能把它写成已报告的逐项消融。
- **剪枝、量化、HexPlane压缩的逐项独立消融** ｜ 状态：未报告
  - 设置：表I只给出组合配置（Balanced、Aggressive、EntropyGS-inspired、SH-only），没有为剪枝、量化、HexPlane压缩分别设置“只开这一项”的独立配置。
  - 结果：材料没有提供这些组件各自的单独消融结果。
  - 判断：论文没有报告剪枝、量化、HexPlane压缩的逐项独立消融；只能从组合配置的差异间接观察，不能归因到单个组件。
- **无线物理层/移动性条件下的压缩与交付消融** ｜ 状态：不适用
  - 设置：论文明确把物理层无线损伤、自适应调制编码、HARQ重传、载波聚合、切换和用户移动性排除在范围之外。
  - 结果：材料没有提供这些条件下的实验。
  - 判断：在该设定下这些因素不存在于实验平台中，谈不上对应消融；论文把它们列为未来工作。

分析段落：从已报告的结果看，压缩配置的取舍不是“压缩比越高越好”。Aggressive压缩比最高、导出时间最短，但PSNR、SSIM、LPIPS和主观评分都明显变差；SH-only质量最好但压缩比只有1.35，对受限网络帮助有限；Balanced在74.30%存储节省下保持PSNR 24.76 dB和主观均值3.70，是论文推荐的折中。EntropyGS-inspired的PSNR 23.75 dB、LPIPS 0.2780、VMAF 31.8471，且论文明确它不是EntropyGS直接复现，因此不能用来评价EntropyGS原方法。网络侧，交付格式的影响大于带宽从1 Gbps到100 Gbps的变化；展开序列即使压缩后仍因300个文件的对象级开销而在并发下表现较差。论文还报告展开格式可能观察到更高吞吐，但这与更长下载时间和启动时延并存，说明吞吐本身不足以表征高效沉浸式交付。

**论文自述局限**

- 评测范围限制在可控的应用层沉浸式内容交付与5G用户面路径；物理层无线损伤、自适应调制编码、HARQ级重传、载波聚合、切换过程和用户移动性不在范围内。
- 结果应被解读为在可复现free5GC-based 5G/B5G平台上获得的应用层与用户面交付性能，而不是完整的无线接入网性能评估。
- EntropyGS-inspired配置是受EntropyGS启发的探索性近似，不是直接复现；它不含G-PCC编码、剪枝后优化或真正算术编码器。
- 论文把无线感知评测（真实信道条件、自适应调制编码、移动模式、丢包模型）和自适应压缩/交付机制列为未来工作，说明当前材料未覆盖这些内容。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在free5GC-based 5G/B5G用户面平台上，交付格式是端到端行为的主导因素：紧凑模型级表示与压缩场景格式降低传输开销、下载时间和播放中断，而展开重建序列即使在高带宽条件下仍可扩展性较差。
- 压缩配置需要按目标场景选择：Balanced在74.30%存储节省下保持PSNR 24.76 dB与主观均值3.70，是兼顾网络性能与感知质量的折中；Aggressive压缩比7.62、节省86.90%，但PSNR降到21.95 dB、主观均值3.25；SH-only质量最高但压缩比仅1.35。
- 可扩展性不仅由表示大小决定，还由内容组织、对象级传输开销和每客户端请求的独立文件数决定；展开序列需要传输和协调数百个文件，因此在并发下更敏感。
- 高效沉浸式场景流传输需要压缩感知的交付机制，联合考虑表示大小、内容组织和用户面传输行为。

**结论成立的条件**

- 实验在free5GC-based 5G/B5G用户面平台上进行，应用层HTTP文件传输，路径为Data Network–UPF–gNB/RAN–UE；带宽配置为1/10/100 Gbps，并发为1/3/6客户端。
- 场景为DyNeRF基准的coffee_martini，1352×1014，18相机，每相机300帧，17训练视角+1留出评估视角；3DGS训练10,000迭代，4DGS训练14,000迭代。
- 物理层无线损伤、自适应调制编码、HARQ重传、载波聚合、切换和用户移动性被排除在范围之外；结果应解读为应用层与用户面交付性能。
- EntropyGS-inspired是探索性近似而非EntropyGS直接复现；主观QoE基于15名参与者、1–5分评分与成对偏好比较。

**仍不确定或未覆盖的部分**

- 真实无线信道、移动性、丢包、抖动、切换等条件下的绝对性能未覆盖；论文只预期紧凑模型级交付因减少载荷与传输操作而更具韧性，但这是预期而非实测。
- 剪枝、量化、HexPlane压缩的逐项独立消融未报告；材料只给出组合配置，无法把差异归因到单个组件。
- 压缩对展开序列交付的独立贡献缺少逐项数值表；材料只有定性结论。
- 自适应压缩与交付机制（按网络条件与业务需求动态调整表示）被列为未来工作，当前材料未提供实测。
- 论文没有给出统一的综合评分公式来判定“最优配置”，配置选择依赖目标部署场景。

> **带走一句话**
>
> 在5G/B5G用户面上，沉浸式3DGS流传输的瓶颈往往不在带宽本身，而在“传什么形态”：紧凑模型级交付加适度压缩（如Balanced）比把场景展开成数百个PLY文件更可扩展；但这一结论只在论文的应用层/用户面可控实验条件下成立，无线物理层与移动性仍需后续验证。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 1 段 — “The results show that delivery format is a dominant factor in end-to-end behavior:compact model-level representations and compressed scene formats reduce transmission overhead, download time, and playback interruptions, whereas expanded reconstructed sequences remain less scalable even under high-bandwidth conditions.” 支持：交付格式是端到端行为的主导因素，紧凑模型级表示与压缩格式降低传输开销、下载时间和播放中断，展开序列在高带宽下仍可扩展性较差。
- **[S2]** §IV-B 表VI 第3行 — “Aggressive | 5.47 | 7.62 | 86.90 | 21.95 | 0.8119 | 0.2539 | 51.9347 | 48.97” 支持：Aggressive配置压缩比最高（7.62）、存储节省86.90%、编码大小5.47 MB、导出时间48.97 s，但PSNR降到21.95 dB、SSIM 0.8119、LPIPS 0.2539，体现压缩与质量的权衡。
- **[S3]** §IV-B 表VI 第2行 — “Balanced | 10.70 | 3.89 | 74.30 | 24.76 | 0.8544 | 0.2296 | 44.4373 | 86.22” 支持：Balanced配置在74.30%存储节省下保持PSNR 24.76 dB、SSIM 0.8544，是论文推荐的折中工作点。
- **[S4]** §IV-A 表V 第8行 — “Compact trained representation | – | 41.64 MB” 支持：训练后的紧凑4DGS表示大小为41.64 MB，是压缩阶段的输入。
- **[S5]** §IV-A 表V 第9行 — “Exported PLY representation | 1,861.60 MB | 9,060 MB” 支持：导出的300-PLY序列达到9,060 MB，与41.64 MB紧凑表示形成鲜明对比，说明展开交付的数据量代价。
- **[S6]** §III-C 第4段 — “The scope of this evaluation is intentionally restricted to controlled application-layer immersive content delivery over the 5G user plane. Physical-layer radio impairments, adaptive modulation and coding, HARQ-level retransmissions, carrier aggregation, handover procedures, and user mobility are outside the scope of this work.” 支持：论文自述评测范围限制在应用层与用户面，物理层无线损伤、自适应调制编码、HARQ重传、载波聚合、切换和移动性不在范围内。
- **[S7]** §III-B1 第6段 — “In this work, entropy coding is implemented as an exploratory module inspired by the entropy-oriented principles of EntropyGS [12], rather than as a direct reproduction of the original method.” 支持：EntropyGS-inspired是受EntropyGS启发的探索性模块，不是原方法的直接复现。
- **[S8]** §IV-C 表VII 第4行 — “SH-only | 3.93 | 3.93 | 3.73 | 4.00 | 3.90” 支持：SH-only主观QoE均值3.90为四者最高，支持“仅降SH能保留较高感知质量”的判断。
- **[S9]** §IV-D 第2段 — “The effect of bandwidth on both download time and startup delay is limited compared with the influence of the delivery strategy. Increasing the available bandwidth from 1 Gbps to 100 Gbps produces only minor variations for most formats, particularly for expanded representations.” 支持：带宽从1 Gbps升到100 Gbps对多数格式只有很小变化，尤其展开表示；交付策略的影响大于带宽。
- **[S10]** §IV-D 第5段 — “In contrast, delivery based on expanded formats is more sensitive to concurrent access because both the original and compression-derived 300-PLY sequences require hundreds of file transfers per client.” 支持：展开格式对并发访问更敏感，因为原始与压缩派生的300-PLY序列每客户端需要数百次文件传输。
- **[S11]** §IV-D 第4段 — “The results indicate that expanded-format delivery can achieve higher observed throughput because the larger amount of transferred data keeps the transport path active for longer periods. However, this behavior does not imply better immersive streaming performance, since the expanded formats also produce the longest download times and higher startup delays.” 支持：展开格式可能观察到更高吞吐，但这不代表更好的流传输性能，因为下载时间和启动时延也更长。
- **[S12]** §IV-B 第3段 — “The Aggressive configuration achieves the highest compression ratio, reducing the encoded representation to 5.47 MB and providing 86.90% storage savings. It also yields the shortest PLY export time, decreasing the reconstruction process from 292 s to 48.97 s.” 支持：Aggressive取得最高压缩比、86.90%存储节省和最短PLY导出时间（292 s降到48.97 s）。
- **[S13]** §IV-B 第4段 — “The Balanced configuration provides a more favorable operating point for the evaluated streaming pipeline. It achieves 74.30% storage savings and reduces the encoded representation to 10.70 MB, while maintaining higher PSNR and SSIM values than the Aggressive configuration.” 支持：Balanced在74.30%存储节省、10.70 MB下保持比Aggressive更高的PSNR和SSIM，是更有利的工作点。
- **[S14]** §IV-C 第3段 — “In contrast, the Aggressive configuration received the lowest subjective ratings. This result indicates that stronger compression, while effective in reducing representation size and transmission overhead, can introduce perceptible degradation in visual detail and overall satisfaction.” 支持：Aggressive主观评分最低，强压缩虽降低大小与传输开销，但引入可感知的细节与满意度退化。
- **[S15]** §IV-F 第1段 — “Consequently, the presented results characterize the interaction between Gaussian-based scene representations, compression strategies, and the 5G user-plane architecture rather than the detailed behavior of the radio interface.” 支持：结果刻画的是高斯场景表示、压缩策略与5G用户面架构的交互，而非无线接口的详细行为。
- **[S16]** §V 第1段 — “The evaluation also shows that delivery strategy strongly affects end-to-end performance, since compact model-level delivery and compressed scene representations improve download time and scalability, while expanded PLY-based sequences introduce higher transfer delays and reduced scalability even under high-bandwidth conditions.” 支持：交付策略强烈影响端到端性能：紧凑模型级交付与压缩表示改善下载时间与可扩展性，展开PLY序列即使在高带宽下也带来更高传输时延和更低可扩展性。
- **[S17]** §III-B1 表I 第3行 — “EntropyGS-inspired | $\tau_{\alpha}=0.005$ , max. 150k | 2 | Attribute-adaptive | Gaussian attributes only | PMF-rank packing + zstd/zlib | Entropy-aware ablation inspired by EntropyGS; not a direct implementation.” 支持：EntropyGS-inspired配置的组成与“受EntropyGS启发、非直接实现”的定位。
- **[S18]** §III-B1 表I 第4行 — “SH-only | – | Reduced only | – | – | – | Ablation setting to isolate the impact of SH reduction.” 支持：SH-only是用于隔离SH降阶影响的消融设置。

**论文自述局限**

- 评测范围限制在可控的应用层沉浸式内容交付与5G用户面路径；物理层无线损伤、自适应调制编码、HARQ级重传、载波聚合、切换过程和用户移动性不在范围内。
- 结果应被解读为在可复现free5GC-based 5G/B5G平台上获得的应用层与用户面交付性能，而不是完整的无线接入网性能评估。
- EntropyGS-inspired配置是受EntropyGS启发的探索性近似，不是直接复现；它不含G-PCC编码、剪枝后优化或真正算术编码器。
- 无线感知评测（真实信道条件、自适应调制编码、移动模式、丢包模型）和自适应压缩/交付机制被列为未来工作，当前材料未覆盖。

**建议后续验证**

- 在真实或高保真无线信道条件下（含移动性、丢包、抖动、切换、自适应调制编码与HARQ重传）复现紧凑模型级与展开序列交付的对比，验证论文关于紧凑交付更具韧性的预期。
- 为剪枝、SH降阶、量化、HexPlane压缩分别设置“只开这一项”的独立消融配置，量化各组件对大小、质量、导出时间与网络性能的单独贡献。
- 在展开序列交付下按压缩配置逐项报告下载时间、启动时延、吞吐与goodput，补足“压缩对展开序列交付的独立贡献”的数值证据。
- 在更多场景与数据集（不同动态复杂度、不同相机数/帧数）上重复评测，检验Balanced/Aggressive/SH-only的适用边界是否随内容变化。
- 实现并评测按网络条件与业务需求动态调整压缩级别与交付格式的自适应机制，验证论文未来工作方向的实际收益。
- 对EntropyGS-inspired与EntropyGS原方法（含G-PCC编码、剪枝后优化、算术编码器）做直接对照，区分“探索性近似”与“原方法”的性能差异。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49141/fig-01.png)

*图 1：Fig. 1: Architecture of the proposed Gaussian-based immersive scene streaming framework over 5G/B5G networks. ｜ 出处：https://arxiv.org/html/2612.49141v1/figures/parapaper2.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49141/fig-02.png)

*图 2：Fig. 2: free5GC-based 5G/B5G experimental platform for Gaussian-based immersive content delivery. ｜ 出处：https://arxiv.org/html/2612.49141v1/figures/free5gc_network.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49141/fig-03.png)

*图 3：Fig. 3: Compression–quality trade-off for the evaluated compression configurations. ｜ 出处：https://arxiv.org/html/2612.49141v1/figures/quality_comparison.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49141/fig-04.png)

*图 4：Fig. 10: CPU usage heatmap for the free5GC-based delivery experiments. ｜ 出处：https://arxiv.org/html/2612.49141v1/cpu-heatmap.png*

![（Uncaptioned image）](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49141/fig-05.jpg)

*图 5（原文未提供图注） ｜ 出处：https://arxiv.org/html/2612.49141v1/figures/Jhojan_Asdrubal_Orozco.jpg*

![（Uncaptioned image）](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49141/fig-06.jpg)

*图 6（原文未提供图注） ｜ 出处：https://arxiv.org/html/2612.49141v1/figures/andres.jpeg*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
