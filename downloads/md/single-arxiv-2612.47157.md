# Federated Multimodal Learning for Multilabel Thoracic Disease Classification with LLaVA-Med

> 单篇精读 · SINGLE

**核心主张：**冻结LLaVA-Med编码器+联邦训练轻量分类头，在MIMIC上做14类胸病多标签分类，联合视觉语言表征全面优于单模态基线。

- 作者：Deepti Gupta、Lulu Xie、Akshay Mhatre、Noujoud Nader、Lavanya Elluria、Jia Zou
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.LG
- 方向：VLM
- 任务：VLM · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47157v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

胸片（CXR）是全球最常做的诊断影像检查，但读片耗时、读者间差异大，临床工作量持续增长。自动化的多标签胸病分类因此有明确的临床价值：一次读片同时判断肺炎、胸腔积液、心脏扩大、肺不张等多种共现病变。论文开篇引用 Gartner 预测，到 2029 年医疗机构在互联医疗技术上的支出将达 540 亿美元，说明这类数据驱动临床决策的投入正在扩大。

但真实部署卡在两件事上。第一是数据本身是多模态的：临床决策很少只看影像，还依赖自由文本放射报告、结构化人口学信息和入院上下文；把视觉、文本、结构化三类异构数据融合成统一表征，是做出有临床意义分类器的前提。第二是隐私：胸片和关联病历是最敏感的个人健康信息之一，现实中分散在不同医院，集中训练会触碰 HIPAA 等法规与机构间数据共享协议的现实障碍。论文把这两件事合起来问：能不能在不搬动原始数据的前提下，把多模态临床数据用好？

这篇论文值得读的地方在于它把两个常被分开讨论的问题放进同一个受控实验：一边是联邦学习（FL）的聚合策略选择，一边是多模态表征的选择（独立单模态编码器 vs 医学视觉语言模型）。它没有提出新的聚合算法，而是做了一次系统基准，把“换表征”和“换聚合”的贡献拆开来看。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于“医学多模态 + 联邦学习 + 视觉语言模型”这条交叉线：用医学视觉语言模型（LLaVA-Med）做联合图像-文本编码，用联邦学习做隐私保护的跨机构训练，任务落在胸片多标签疾病分类上。

*任务设定：输入、输出与成功标准*

| 维度 | 设定 |
| --- | --- |
| 输入 | 胸片图像（MIMIC-CXR-JPG）+ 自由文本放射报告（MIMIC-CXR）+ 结构化患者元数据（MIMIC-IV：年龄、性别、种族、婚姻状况、保险类型等） |
| 输出 | 14 个胸病条件的二值多标签向量（Atelectasis、Cardiomegaly、Consolidation、Edema、Enlarged Cardiomediastinum、Fracture、Lung Lesion、Lung Opacity、Pleural Effusion、Pneumonia、Pneumothorax、Pleural Other、Support Devices、No Finding） |
| 成功标准 | micro F1、macro F1、AUROC 三项指标；在 subject-wise 非 IID 客户端划分下，联邦结果尽量接近集中式训练，并比较两种表征管线与七种聚合策略 |
| 隐私约束 | 原始图像与报告不离开本地站点，只上传分类头参数更新 |

需要特别注意的是，这是一个“报告知情（report-informed）”的设定：两条管线都同时拿到图像和报告，标签本身也由 NegBio 与 CheXpert 两个自动标注器从同一批报告导出。因此它对应的是回顾性编码、审计、队列构建这类“报告已经存在”的工作流，而不是纯影像诊断。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

论文在 §2.3 明确列出三个缺口。第一，现有多模态联邦学习框架没有系统评估“嵌入策略”的影响——也就是联合训练的视觉语言模型是否比独立训练的单模态编码器在特征融合后更好，这一点没有被受控地比较过。第二，多数前作聚焦单病种或二分类，而真实胸片阅片需要同时预测多个共现病变。第三，把结构化患者元数据与影像、文本一起放进联邦多标签设定，仍然研究不足。

**既有路线及其局限**

- 传统单模态编码器路线（DenseNet-121 做影像 + BioBERT 做文本）：各自有效，但不捕捉跨模态交互，对需要图像-语言联合推理的病变可能受限。
- 通用多模态联邦学习（如 Xiong 等的 co-attention 框架、Zhao 等的自编码器半监督框架）：证明了多模态 FL 可行，但没有系统比较嵌入策略，也没有落在多标签胸病分类上。
- FedMLLM（Xu 等）：同样把多模态 LLM 与联邦学习结合用于医疗，但面向通用医疗 LLM，而非 14 类胸病的明确定义任务，也没有做 LLaVA-Med 与强单模态基线的受控对比。
- 多模态 FL 基准（FedMultimodal）：提供了端到端评测管线，但未涉及视觉语言模型嵌入。
- 统计异质性（non-IID）与模态异质性被 MMFL 综述列为两大开放挑战，标准 FedAvg 在非 IID 下会退化。

> **缺口一句话**
>
> 在隐私约束下的多标签胸病分类里，没有人把“联合视觉语言表征 vs 独立单模态表征”和“七种联邦聚合策略”放在同一个受控框架里系统比较过——这篇论文补的正是这个受控基准。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的改动逻辑是：把“可训练的部分”和“不可训练的部分”切开。LLaVA-Med 这类医学视觉语言模型有数十亿参数，在每个医院微调在典型临床硬件上不可行；于是把基础编码器冻结，每个站点只跑一次推理，把每份研究压成固定长度嵌入表，之后所有联邦计算都在这张表上进行，只训练一个轻量两层分类头。这样模型容量与每站训练开销解耦，也让“换编码器”成为唯一变量。

> **为什么改这个环节而不是别的**
>
> 论文没有去改聚合算法本身，也没有去改融合结构或分类头。它把融合策略和分类头架构在两条管线间保持完全一致，只替换嵌入方法（LLaVA-Med 联合编码 vs DenseNet-121+BioBERT 独立编码），从而直接隔离“嵌入策略”对下游性能的影响。同时，因为只训练分类头，每轮通信只交换头参数（约 4P 字节，SCAFFOLD 下约 8P 字节），与编码器规模无关。

> **借力点、代价与适用边界**
>
> 借力点：LLaVA-Med 在生物医学图像-文本对上预训练，把图像和报告投影到共享医学语义空间，天然适合“胸片+报告”这对经典图像-语言输入；冻结编码器让多亿参数模型能在医院数据中心做一次性推理。代价：编码器不更新，表征质量完全取决于预训练；标签由报告文本导出而 LLaVA-Med 也接收报告，绝对分数是“报告知情”设定的上界，不代表纯影像诊断能力。适用边界：报告已存在的工作流（回顾性编码、审计、队列构建）；高置信标签（双标注器一致）的研究；单次运行、无逐方法调参的受控比较。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

MLLM-Fed-Health 分三个阶段：本地多模态特征提取（冻结编码器一次性推理）、联邦训练轻量分类头、服务器端聚合。设 K 个医院节点，每个客户端 k 持有本地数据集 D_k = {(x_img, x_txt, x_demo, y)}，其中 y 是 14 维二值多标签向量。两条并行特征管线：LLaVA-Med 管线把配对的胸片与报告送入冻结的 LLaVA-Med，得到共享 d 维联合语义嵌入；基线管线用 DenseNet-121 提图像特征、BioBERT 提文本特征，再与人口学特征拼接。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| Phase 1 本地特征提取 | 本地胸片、报告、人口学元数据 | 固定长度嵌入表 Z_i（LLaVA-Med 管线）或 Z_i^base（基线管线）+ 标签向量 |
| Phase 2 联邦头训练 | 全局分类头 W_global、本地嵌入表 | 本地更新 ΔW_k、样本数 N_k、步数 τ_k（SCAFFOLD 下还有 Δc_k） |
| Phase 3 服务器聚合 | 各客户端更新 | 新的全局头 W_global^(t+1) 及规则状态（动量/二阶矩/全局控制变量） |

**从输入到输出的操作步骤**

1. **步骤 1：本地一次性特征提取**：每个客户端拿到公开预训练权重（LLaVA-Med 或 DenseNet-121+BioBERT），在推理模式下对自己的研究跑一遍，得到多模态表示 Z_i 或 Z_i^base。人口学属性由辅助 MLP 在本地编码后拼接。原始图像和报告不离开站点，编码器从不更新。
2. **步骤 2：本地训练分类头**：服务器广播全局头 W_global^(t)；每个客户端从它初始化本地头，在嵌入表上跑 E 个本地 epoch 的小批量 SGD，损失是 14 类二分类交叉熵。FedProx 在本地损失加近端项；SCAFFOLD 用控制变量修正每步梯度方向。轮末返回 ΔW_k = W_k - W_global、N_k、τ_k，SCAFFOLD 下还返回 Δc_k。
3. **步骤 3：服务器聚合**：服务器用七种规则之一合并更新：FedAvg 做样本加权平均；FedProx 保留平均但改本地目标；FedNova 按步数归一化；SCAFFOLD 用控制变量做方差修正；FedAdam/FedYogi/FedAdagrad 把负聚合更新当伪梯度，做服务器端动量与自适应二阶矩缩放。所有规则共享同一划分、轮数、本地 epoch、批大小和本地学习率。
4. **步骤 4：评估**：T 轮后，全局头在每个客户端的留出测试集上评估，报告客户端平均的 micro F1、macro F1、AUROC。

**公式**

```text
$Z_{i}=\left[z_{\text{VL}}\,\|\,z_{\text{demo}}\right]$
```

**白话：**白话解释：LLaVA-Med 把胸片和报告一起编码成联合语义向量 z_VL，人口学特征经 MLP 编码成 z_demo，两者直接拼接成最终的多模态表示 Z_i。基线管线则是 [z_img ‖ z_txt ‖ z_demo] 三段拼接。

**公式**

```text
$\mathcal{L}_{\text{BCE}}(W_{k})=-\frac{1}{N_{k}}\sum_{i=1}^{N_{k}}\sum_{c=1}^{C}\left[y_{i,c}\log\hat{y}_{i,c}+(1-y_{i,c})\log(1-\hat{y}_{i,c})\right]$
```

**白话：**白话解释：对本地 N_k 个样本、14 个标签分别算二分类交叉熵再求和取平均。每个标签独立判断“有/无”，所以是多标签而不是多分类。

> **贯穿例子：一份胸片研究走完整个流程**
>
> 假设医院 A 有一份研究：胸片图像 + 报告文本“右侧胸腔积液，心影增大” + 患者元数据（65 岁、男、急诊入院）。Phase 1：LLaVA-Med 冻结推理，把图像和报告编码成联合向量 z_VL，MLP 把元数据编码成 z_demo，拼接成 Z_i；标签向量 y 在 14 个条件上标出 Pleural Effusion 和 Cardiomegaly 为 1。Phase 2：医院 A 从全局头初始化，在本地嵌入表上跑 E 个 epoch 的 SGD，最小化 14 类 BCE，得到更新 ΔW_A。Phase 3：服务器把五家医院的 ΔW 按样本数加权平均（FedAvg），得到新全局头。重复 T 轮后，在留出测试集上算 micro/macro F1 和 AUROC。整个过程里，那张胸片和报告文本从未离开医院 A。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：数据来自 MIMIC 家族（MIMIC-CXR-JPG 图像与标签、MIMIC-CXR 报告、MIMIC-IV 元数据），经 NegBio–CheXpert 标注器一致性过滤后，最终 224,355 训练样本、3,269 测试样本。数据按 subject-ID 划分到 5 个客户端，防止同一患者跨客户端泄漏，形成非 IID 设定。比较七种聚合策略 × 两条特征管线，所有策略共享同一划分、轮数、本地 epoch、批大小和本地学习率，每种方法用单一标准配置、不做逐方法调参。

*客户端平均联邦性能（%），数字来自材料 Table 5*

| 方法 | Baseline Micro F1 | Baseline Macro F1 | Baseline AUROC | LLaVA-Med Micro F1 | LLaVA-Med Macro F1 | LLaVA-Med AUROC |
| --- | --- | --- | --- | --- | --- | --- |
| Centralized | 94.8258 | 91.7414 | 86.9276 | 99.5770 | 99.5670 | 99.8748 |
| FedAvg | 94.0329 | 90.1122 | 89.2545 | 98.5307 | 97.6306 | 98.6827 |
| FedProx | – | – | – | 98.0811 | 97.1809 | 98.2320 |
| FedNova | – | – | – | 98.0303 | 97.1303 | 98.1835 |
| SCAFFOLD | 94.1528 | 90.2021 | 89.2607 | 98.4234 | 97.5125 | 98.6718 |
| FedAdam | – | – | – | 89.6581 | 82.6337 | 67.1370 |
| FedYogi | – | – | – | 98.3785 | 97.3590 | 98.3922 |
| FedAdagrad | – | – | – | 96.2166 | 93.8507 | 93.0628 |

数字解读：第一，表征的影响远大于聚合策略。在 FedAvg 下，LLaVA-Med 相对基线把 micro F1 从 94.03% 提到 98.53%，macro F1 从 90.11% 提到 97.63%，AUROC 从 89.25% 提到 98.68%；macro F1 增益最大，说明联合视觉语言表征对类别不平衡更敏感。第二，联邦训练保留了集中式的大部分性能但没完全追平：LLaVA-Med 最佳（FedAvg）比集中式低 1.05（micro F1）、1.94（macro F1）、1.19（AUROC）个百分点，macro F1 差距更大，提示 subject-wise 划分对稀有标签影响更大。第三，聚合策略上 FedAvg 在 LLaVA-Med 上最好，SCAFFOLD 在基线上最好（94.15% vs 94.03% micro F1），说明此设定下客户端漂移没有严重到击败简单加权平均。第四，FedAdam 最差（89.66% micro F1、67.14% AUROC），论文解释为服务器学习率或自适应缩放与此设定不匹配，而非 FedOpt 方法本身的局限。

> **读数字前先看条件**
>
> 这些绝对分数是在“报告知情”设定下得到的：两条管线都同时接收图像和报告，标签也由同一批报告经 NegBio/CheXpert 导出，因此标签在很大程度上可从报告恢复，分数是图像中心诊断的上界。此外样本经过双标注器一致性过滤（高置信标签），结果只代表标签无歧义的研究；所有方法单次运行、无逐方法调参，论文自己说应关注数个百分点而非零点几个百分点的差异。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“LLaVA-Med 在 FedAvg 下取得最佳联邦结果”这一主结论；S2 支持“SCAFFOLD 是基线最佳”；S3 支持“联合视觉语言表征在所有可用比较中优于单模态基线”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **嵌入策略对比（LLaVA-Med vs DenseNet-121+BioBERT）** ｜ 状态：已报告
  - 设置：同一联邦框架、同一融合与分类头、同一划分与聚合规则，只换编码器
  - 结果：FedAvg 下 micro F1 94.03%→98.53%，macro F1 90.11%→97.63%，AUROC 89.25%→98.68%；集中式、FedAvg、SCAFFOLD 三处比较 LLaVA-Med 均胜出
  - 判断：联合视觉语言表征是主要增益来源，且 macro F1 增益最大
- **七种聚合策略对比** ｜ 状态：已报告
  - 设置：相同划分、轮数、本地 epoch、批大小、本地学习率，每种方法单一标准配置、无逐方法调参
  - 结果：LLaVA-Med 上 FedAvg 最佳（98.53% micro F1），FedYogi 次之（98.38%），FedProx/FedNova 约 98.0–98.1%，FedAdagrad 96.22%，FedAdam 89.66%；基线上 SCAFFOLD 最佳（94.15%）
  - 判断：此设定下更复杂的聚合没有可靠地击败 FedAvg；FedAdam 对配置敏感
- **逐类 F1 分析（14 类）** ｜ 状态：已报告
  - 设置：Figures 2–5 给出两条管线在各标签上的 F1
  - 结果：LLaVA-Med 所有标签接近 1.0；基线最低为 Pneumothorax（约 0.57），其次 Pneumonia（约 0.84），Enlarged Cardiomediastinum、Consolidation、Edema 约 0.87–0.91
  - 判断：基线的 macro F1 差距主要来自这些弱标签
- **图像单模态 / 文本单模态消融** ｜ 状态：未报告
  - 设置：论文 §6.3 明确说 image-only 和 text-only 消融是“下一步计划”
  - 结果：材料未给出结果
  - 判断：无法从本文判断各模态的独立贡献
- **多种子重复实验** ｜ 状态：未报告
  - 设置：论文 §6.3 与 §7 均提到结果来自单次运行，多种子留待后续
  - 结果：材料未给出多种子方差
  - 判断：零点几个百分点的差异无法判定显著性
- **缺失模态处理** ｜ 状态：未报告
  - 设置：论文 §7 将 handling of missing modalities 列为未来工作
  - 结果：材料未给出实验
  - 判断：跨站点模态组合不一致的场景未被评估
- **参数高效微调（如 LoRA）** ｜ 状态：未报告
  - 设置：论文 §7 将 LoRA 等参数高效微调列为未来工作
  - 结果：材料未给出实验
  - 判断：冻结编码器是否是最优选择未被验证
- **更新压缩与鲁棒聚合** ｜ 状态：未报告
  - 设置：论文 §2.4 明确说压缩更新与抗故障/对抗客户端聚合不在本研究范围
  - 结果：材料未给出实验
  - 判断：通信压缩与安全聚合未被评估

分析：消融的核心结论是“换表征比换聚合更值钱”。在两条管线上，聚合策略之间的差异（LLaVA-Med 上 FedAvg 98.53% vs FedProx 98.08%，约 0.45 个百分点）远小于表征之间的差异（FedAvg 下 94.03% vs 98.53%，约 4.5 个百分点）。FedAdam 的崩塌（67.14% AUROC）是一个配置敏感性信号，论文明确把它归因于服务器学习率或自适应缩放不匹配，而不是方法本身无效。逐类分析进一步指出，基线的短板集中在 Pneumothorax 等稀有或难判标签，而 LLaVA-Med 在所有标签上接近 1.0——这与“报告知情”设定一致：报告文本里往往直接写了这些发现。

**论文自述局限**

- 报告知情设定：两条管线都接收报告，标签也由同一批报告导出，绝对分数是图像中心诊断的上界；图像单模态/文本单模态消融留待后续。
- 高置信标签：只保留双标注器一致的研究，结果只代表标签无歧义的情况；扩展到歧义病例和放射科医生核验标签是下一步。
- 受控比较：所有策略单次运行、无逐方法调参，应关注数个百分点而非零点几个百分点的差异，多种子留待后续。
- 缺失模态处理与参数高效微调（如 LoRA）列为未来工作。
- 更新压缩与抗故障/对抗客户端聚合不在本研究范围。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在 subject-wise 非 IID 划分下，LLaVA-Med 联合视觉语言嵌入在所有可用比较（集中式、FedAvg、SCAFFOLD）中优于 DenseNet-121+BioBERT 单模态基线，macro F1 增益最大。
- FedAvg 在 LLaVA-Med 上取得最佳联邦结果（98.53% micro F1、97.63% macro F1、98.68% AUROC），距集中式约 1–2 个百分点；SCAFFOLD 在基线上最佳（94.15%、90.20%、89.26%）。
- 更复杂的聚合策略没有可靠地击败 FedAvg；FedAdam 在本文配置下不稳定。
- 冻结编码器 + 只训练轻量分类头的联邦框架，可以在不共享原始患者记录的前提下接近集中式性能。

**结论成立的条件**

- 报告已存在的工作流（回顾性编码、审计、队列构建），两条管线输入匹配。
- 标签由 NegBio 与 CheXpert 一致过滤后的高置信研究。
- 5 个客户端、subject-wise 非 IID 划分、单次运行、无逐方法调参的受控设定。
- 14 类胸病多标签任务、MIMIC 数据家族。

**仍不确定或未覆盖的部分**

- 图像单模态与文本单模态的各自贡献（论文明确列为下一步）。
- 多种子重复下的方差与显著性。
- 缺失模态（不同医院模态组合不一致）的处理。
- 参数高效微调（如 LoRA）能否进一步提升或改变结论。
- 更新压缩、抗故障/对抗客户端聚合的安全性。
- 歧义标签与放射科医生核验标签下的表现。

> **带走一句话**
>
> 在报告知情的联邦多标签胸病分类里，换一个医学视觉语言编码器带来的增益远大于换聚合算法；但绝对分数是上界，因为标签本身来自模型也读到的报告。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** Abstract 第 1 段 — “FedAvg achieves the best performance with LLaVA-Med (98.53% micro F1, 97.63% macro F1, and 98.68% AUROC)” 支持：LLaVA-Med 在 FedAvg 下取得最佳联邦结果这一主结论
- **[S2]** Abstract 第 1 段 — “SCAFFOLD achieves the best baseline performance (94.15% micro F1, 90.20% macro F1, and 89.26% AUROC)” 支持：SCAFFOLD 是基线管线的最佳聚合策略
- **[S3]** Abstract 第 1 段 — “joint vision-language representations consistently outperform independent unimodal features across federated settings” 支持：联合视觉语言表征在所有联邦设定中优于独立单模态特征
- **[S4]** §6.2 表 5 — “FedAdam | – | – | – | 89.6581 | 82.6337 | 67.1370” 支持：FedAdam 在 LLaVA-Med 上表现最差，是配置敏感性的信号
- **[S5]** §6.3 Scope of the Findings 第 1 段 — “Because the labels are largely recoverable from the report, the absolute scores describe this setting and represent an upper bound for image-centered diagnosis” 支持：绝对分数是报告知情设定的上界，不能当作纯影像诊断能力
- **[S6]** §6.3 Scope of the Findings 第 3 段 — “each was run with a single standard configuration and no per-method tuning” 支持：所有聚合策略单次运行、无逐方法调参，应关注数个百分点而非零点几个百分点的差异
- **[S7]** §6.2 Federated versus centralized 第 1 段 — “For LLaVA-Med, the best result (FedAvg) was 1.05, 1.94, and 1.19 points below centralized micro F1, macro F1, and AUROC, respectively.” 支持：联邦训练保留大部分集中式性能但未完全追平，macro F1 差距更大
- **[S8]** §6.2 Effect of the representation 第 1 段 — “Under FedAvg, micro F1 rose from 94.03% to 98.53%, macro F1 from 90.11% to 97.63%, and AUROC from 89.25% to 98.68%.” 支持：FedAvg 下 LLaVA-Med 相对基线的具体增益
- **[S9]** §6.2 Per-class behavior 第 1 段 — “the lowest F1 is on Pneumothorax (approximately 0.57), followed by Pneumonia (approximately 0.84)” 支持：基线弱标签集中在 Pneumothorax 等，解释 macro F1 差距
- **[S10]** §2.3 Research Gap and Problem Statement 第 1 段 — “existing multimodal FL frameworks in healthcare have not systematically evaluated the impact of embedding strategy” 支持：前作缺口：没有系统评估嵌入策略的影响
- **[S11]** §3.1.3 Local Head Training — “each client $k$ freezes the feature extractors and optimizes only the parameters $W_{k}$ of a lightweight two-layer binary cross-entropy (BCE) classification head” 支持：方法核心：冻结编码器、只训练轻量分类头
- **[S12]** §4.2 Phase 2 第 1 段 — “Because only the head is trained, each upload consists of the $P$ head parameters and two scalars, about $4P$ bytes in single precision” 支持：通信代价与编码器规模解耦
- **[S13]** §5 Dataset 第 1 段 — “After applying the agreement-based filtering, the final dataset comprises 224,355 training samples and 3,269 test samples.” 支持：数据集规模与一致性过滤后的样本数
- **[S14]** §6.2 Aggregation methods 第 1 段 — “FedAvg gave the best LLaVA-Med result, indicating that client drift was not severe enough to defeat simple weighted averaging.” 支持：此设定下客户端漂移不严重，简单加权平均已足够
- **[S15]** §6.3 Scope of the Findings 第 1 段 — “image-only and text-only ablations, which we plan next, will quantify each modality’s contribution” 支持：图像单模态/文本单模态消融未做，列为下一步
- **[S16]** §7 Conclusion 第 1 段 — “Because the labels derive from report text that LLaVA-Med also receives, samples were filtered for labeler agreement, and results come from a single run, the absolute numbers should be interpreted cautiously.” 支持：论文自述局限：报告知情、一致性过滤、单次运行

**论文自述局限**

- 报告知情设定：两条管线都接收放射报告，标签也由同一批报告经 NegBio/CheXpert 导出，绝对分数是图像中心诊断的上界；图像单模态与文本单模态消融留待后续。
- 高置信标签：只保留双标注器一致的研究，结果只代表标签无歧义的情况；扩展到歧义病例和放射科医生核验标签是下一步。
- 受控比较：所有聚合策略单次运行、无逐方法调参，应关注数个百分点而非零点几个百分点的差异，多种子留待后续。
- 缺失模态处理与参数高效微调（如 LoRA）列为未来工作。
- 更新压缩与抗故障/对抗客户端聚合不在本研究范围。

**建议后续验证**

- 补充图像单模态与文本单模态消融，量化各模态对 14 类胸病分类的独立贡献。
- 多种子重复实验，报告方差与置信区间，判断聚合策略间零点几个百分点差异是否显著。
- 在歧义标签与放射科医生核验标签上复现，检验结论是否依赖双标注器一致性过滤。
- 模拟跨站点模态组合不一致（部分站点缺报告或缺元数据），评估缺失模态处理策略。
- 尝试 LoRA 等参数高效微调替代完全冻结编码器，检验表征增益是否可进一步提升。
- 在更多客户端数量与不同非 IID 程度（如 Dirichlet 标签偏斜）下复现七种聚合策略的比较。
- 评估更新压缩与抗对抗客户端聚合对隐私与性能的影响。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47157/fig-01.png)

*图 1：Figure 1 : MLLM-Fed-Health. Frozen foundation encoders run once at each hospital to produce multimodal embeddings; each hospital trains a lightweight classification head on its embeddings; the federated server aggregates the head updates $\Delta W_{k}$ with one of the rules of Section 4.4 , moving the global head toward the clients’ heads: $W^{(t+1)}=W^{(t)}+\sum_{k}\frac{N_{k}}{N}\Delta W_{k}$ for FedAvg, and a descent step at rate $\eta_{s}$ on the pseudo-gradient $-\sum_{k}\frac{N_{k}}{N}\Delta W_{k}$ for the FedOpt family. ｜ 出处：https://arxiv.org/html/2612.47157v1/MMFL-3.1.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47157/fig-02.png)

*图 2：Figure 2 : Per-class F1 score comparison using LLaVA-Med embeddings. ｜ 出处：https://arxiv.org/html/2612.47157v1/elsarticle/Figures/llava-med_per_class_f1.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47157/fig-03.png)

*图 3：Figure 3 : Per-class F1 score comparison using baseline embeddings. ｜ 出处：https://arxiv.org/html/2612.47157v1/elsarticle/Figures/baseline_per_class_f1.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
