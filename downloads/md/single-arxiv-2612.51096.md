# Scaffolding Compression, Not Latent Composition: Controlled GRPO Token Squeezing on a Variable-Loop Transformer

> 单篇精读 · SINGLE

**核心主张：**GRPO压缩变环Transformer的CoT靠脚手架压缩而非隐式多跳组合，省token但慢于L=1。

- 作者：Shivesh Rane
- 机构：未注明
- 发布时间：2027-01-01
- 来源：arXiv preprint · cs.CL
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.CL
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.51096v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

推理语言模型通常靠“横向”扩展测试时计算：把思维链（CoT）写得更长。代价是解码延迟和KV缓存随输出长度线性增长。变环Transformer（looped transformer）提供了一条“纵向”轴：把同一组中间层重复执行L次，每个token多花计算但不一定多写token。Thinking Machines Lab在2026年11月发布了TML-d24-varloop-research，一个26.4B MoE模型，中间12层可以跑任意遍数L，并明确把“跨遍数匹配的RL”留给未来工作。

于是有一个很自然的问题：当可验证RL压缩可见CoT预算时，多出来的环（L>1）会不会把顺序推理步骤“吸收”进隐藏的循环遍数里？如果会，那变环模型就能用更短的文本完成同样的多跳推理，这是很有吸引力的效率故事；如果不会，那多环带来的收益就只是别的东西。这篇论文值得读，是因为它没有停留在行为层面，而是把行为、硬件延迟和内部探针放在同一个受控实验里，直接检验“隐式多跳组合”这个假设。

论文的结论方向是：多环确实让CoT压缩得更紧（比L=1少30–37%的token），但机制不是把未来跳数藏进隐藏状态，而是“脚手架压缩”——更可靠地检索起点节点、更简洁地书写每一跳。这个区分很重要：它同时解释了为什么L=3在token和KV缓存上占优，却在A100墙钟延迟上仍输给压缩后的L=1。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于LLM基础研究中的“测试时计算与推理效率”线，具体是变环/循环深度Transformer与可验证强化学习（GRPO）交叉的机制分析。它不是提出新模型，而是在一个已发布的开源变环模型上做受控对照实验，回答“长度惩罚RL把推理搬到哪里去了”。

*任务设定：输入、输出与成功标准*

| 要素 | 设定 |
| --- | --- |
| 输入 | 程序生成的d跳有向指针追踪题：2字符节点ID（A1–Z9，234个状态），出度≤1，无环目标路径s0→s1→…→sd，边表打乱，含4–8条干扰边 |
| 输出 | 以\boxed{}包裹的最终节点sd，以及中间的CoT文本 |
| 成功标准 | 最终节点正确；同时记录输出token数、A100墙钟延迟、KV缓存占用 |
| 训练深度 | d∈{6,8,10,12}（seed=42） |
| 测试深度 | d∈{2,4,6,8,12,16}，每深度n=24，d=16严格OOD |
| 探针集 | seed=5000，400条未见d=6提示，记录s0…s6 |

成功标准是双重的：行为上要在320 token生成上限内保持高准确率并尽量少用token；机制上要判断压缩后的推理步骤是否真的进入了隐藏循环。论文用转录文本和双层逐环线性探针来回答后者。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有工作各自只覆盖了这个问题的一部分。非循环LLM上，渐进式token预算GRPO能压缩口头推理痕迹，但没有循环轴可谈。预训练循环模型上，SelfLoop-RL在固定环深上做分阶段长度塑形GRPO，观察到输出变短，但作者明确回避了“被省略的步骤是否移入隐藏状态”这个问题。小规模从零训练的循环模型上有机制探针研究，冻结的TML-d24-varloop-research权重上也有上下文查找评测，还有工作论证冻结预训练循环模型很少在隐藏遍数内组合多跳。

**前作路线与局限**

- 非循环LLM的渐进token预算GRPO：能压缩文本痕迹，但没有纵向循环轴，无法回答“步骤是否搬进隐藏遍数”。
- SelfLoop-RL（固定环深、分阶段长度塑形GRPO）：观察到输出变短，但明确不检验省略步骤是否进入隐藏状态。
- 小规模从零训练循环模型的机制探针：任务和模型规模与26.4B MoE变环模型不同，结论能否迁移未知。
- 冻结TML-d24-varloop-research的上下文查找评测：只评测冻结权重，没有做跨环数的匹配RL训练。
- “深度而无组合”的论证：指出冻结预训练循环模型很少在隐藏遍数内组合多跳，但没有在RL压缩CoT的条件下检验。

> **缺口一句话**
>
> 没有人把“跨环数匹配的GRPO压缩”与“隐藏状态是否真的组合了多跳”放在同一个受控实验里同时检验——行为、硬件和内部机制三者的因果链是断的。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改这个环节而不是别的？如果直接比较不同环数的模型，权重、提示、LoRA、随机种子都会混进来，无法判断差异来自环数还是训练噪声。论文的做法是把所有变量钉死：同一份TML-d24-varloop-research基础权重、同一提示流、同一LoRA布局、同一种子，只变两个因素——环数（L=1 vs L=3）和是否做token压缩（λ=0 vs 渐进课程）。这样得到三个匹配运行：R0（L=3，不压缩）、R1（L=1，压缩）、R2（L=3，压缩）。R2与R1的差就是“多环”的净效应，R2与R0的差就是“压缩”的净效应。

> **改动逻辑**
>
> 要回答“压缩是否把步骤搬进隐藏环”，必须同时控制环数和压缩，否则两个因素纠缠。三臂设计让“多环×压缩”的交互项可识别：如果R2比R1省token且准确率不降，说明多环确实帮了压缩；再用测试时改L和内部探针判断帮的是“隐式组合”还是“脚手架压缩”。

> **借力点、代价与适用边界**
>
> 借力点：已发布的变环模型支持运行时改num_passes，且基础模型在d∈{4,6,8}上准确率已超93%，无需SFT预热；QLoRA只训练0.03%参数，单张A100-40GB可跑完三臂。代价：L=3每token解码成本约2.45倍，且只测一个合成线性状态追踪任务、单种子、每深度n=24。适用边界：结论针对“可验证、线性、逐跳可写”的任务；分支搜索或数学推理是否同样成立，论文明确留作未来工作。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法分三层：训练层用带防坍缩奖励的GRPO课程压缩CoT；评测层在留出深度和测试时环数扫描下测准确率、token和延迟；机制层用转录文本和逐环线性探针判断推理步骤去了哪里。下面按输入到输出走一遍。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 训练 | d跳指针追踪提示（d∈{6,8,10,12}），GRPO采样G=4 | LoRA适配器（8.75M可训练参数，0.03%） |
| 评测 | 留出提示（d∈{2,4,6,8,12,16}，n=24/深度），320 token上限 | 准确率、Boxed%、平均token、A100墙钟延迟 |
| 环数扫描 | 训练好的R2适配器，测试时L∈{1,3,5,7} | 各L下的准确率、token、ms/tok、延迟 |
| 探针 | 400条未见d=6提示，L=3预填充 | 每环每层对s0…s6的线性可解码性 |

**操作步骤**

1. **固定基础与适配器**：加载TML-d24-varloop-research（26.4B MoE，24层，d_model=2304，中间12层core_start=6、core_end=18循环L=num_passes次），4-bit QLoRA，注意力q/k/v/o投影上挂LoRA（r=16，α=32，dropout 0，8.75M可训练参数，0.03%）。用前向钩子计数、logit差异和L∈{1,3,5}的延迟单调性验证num_passes确实改变执行。
2. **构造任务与划分**：确定性生成器造出度≤1、无环目标路径、边表打乱、含4–8条干扰边的指针追踪题，答案放\boxed{}。训练seed=42，固定验证5条，留出测试seed=2000（每深度24条），探针seed=5000（400条d=6）。
3. **跑三臂GRPO课程**：GRPO（G=4，有效批4提示/步，lr=4e-5余弦+5%预热，β=0.01，温度0.8）。压缩臂R1/R2用90步三阶段课程收紧预算B、斜率λ和生成上限C；R0不压缩跑30步。奖励只在答案正确时施加长度惩罚，防止零token坍缩。
4. **留出评测与环数扫描**：贪心解码、批大小8、320 token上限，记录准确率、Boxed%、token和A100墙钟延迟。再把训练好的R2适配器原样在L∈{1,3,5,7}上评测d=12和d=16。
5. **转录与逐环探针**：检查第90步转录看token省在哪。在400条d=6提示上，用预填充钩子抓每环结束后最终提示token的残差状态h^(ℓ)∈R^2304，在核心出口（Layer 17）和核心中点（Layer 11）各取一份，按75/25划分做标准化、薄SVD旋转到正交行空间，再用闭式RidgeClassifierCV分别解码Digit（1–9，随机11.1%）和Letter（A–Z，随机3.8%）。

**公式**

```text
$R(y,y^{\star};B_{t},\lambda_{t})=\begin{cases}0.0&\text{no valid {\textbackslash boxed\lx@text@lbrace\lx@text@rbrace},}\\ 0.1&\hat{y}\neq y^{\star},\\ 1.0-\min\!\bigl(0.5,\;\lambda_{t}\max(0,\,\text{tok}(y)-B_{t})\bigr)&\hat{y}=y^{\star},\end{cases}$
```

**白话：**白话解释：答案没有合法\boxed{}得0分；答案错得0.1分；答案对时从1.0分里扣长度超预算的部分，扣分上限0.5，所以任何正确答案至少0.5分，严格高于任何错误答案（≤0.1）。tok(y)是精确tokenizer长度，B_t是当前目标预算，λ_t是惩罚斜率。这样设计是为了防止模型为了省token而输出空答案或乱答。

> **贯穿例子：一条d=6指针追踪题在R2里怎么走**
>
> 假设提示给出一条6跳路径s0→s1→…→s6，边表打乱并混有干扰边。R0（L=3不压缩）会先写约150 token的前言，再逐条抄边（如“V1->A7 (2)”），总长常超320 token被截断。R2（L=3压缩）删掉前言，把边抄写压成裸目标列表（如“2 A7”），每跳约5 token而非约9 token，最终仍把每一跳都写出来，答案放\boxed{}。测试时把R2的L从3降到1，它立刻回退到冗余边语法，d=12上token从93.9涨到153.1（+63.0%）。探针显示，R2在Loop 2对起点s0的Letter可解码性从R0的35%升到56%（+21 pp），但s1…s6在所有环都停在随机水平——说明多环帮的是“更稳地抓住起点、更省地写每跳”，不是“在隐藏状态里把6跳算完”。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：三臂匹配GRPO（R0：L=3不压缩30步；R1：L=1压缩90步；R2：L=3压缩90步），同一基础权重、提示流、LoRA布局和种子。留出贪心评测每深度n=24，批大小8，320 token上限，A100-40GB。d=16是训练最大深度d=12之外的严格OOD。

*留出贪心评测（n=24/深度，320 token上限；数字取自材料Table 1）*

| 深度d | R0 Acc / Tok / Lat | R1 Acc / Tok / Lat | R2 Acc / Tok / Lat |
| --- | --- | --- | --- |
| 2 | 100% / 127.7 / 9.24s | 100% / 60.1 / 1.93s | 100% / 49.5 / 3.82s |
| 4 | 100% / 159.1 / 11.93s | 100% / 75.3 / 2.39s | 100% / 64.1 / 5.24s |
| 6 | 95.8% / 202.2 / 18.26s | 100% / 97.0 / 3.30s | 95.8% / 66.6 / 4.57s |
| 8 | 95.8% / 250.1 / 20.30s | 100% / 111.0 / 3.63s | 100% / 76.0 / 5.24s |
| 12 | 12.5% / 319.5 / 21.12s | 100% / 148.5 / 4.35s | 95.8% / 93.9 / 6.73s |
| 16* | 0.0% / 320.0 / 21.11s | 100% / 185.5 / 5.53s | 95.8% / 129.8 / 13.79s |

数字解读：第一，R0在d=12和d=16的失败是固定预算截断而非能力不足——材料报告Base和R0的Boxed%等于贪心准确率（如R0在d=12为12.5% boxed和12.5%正确，d=16为0.0% boxed），说明凡是在320 token内写完的都答对了。第二，R1和R2在所有深度都远低于上限（d=16还剩135–226 token），R1达100.0%（144/144），R2保持95.8–100.0%。第三，R2比R1少用31.3%、31.5%、36.8%、30.0%的token（对应d=6,8,12,16），约5.0 vs 9.0 token/跳（d≤12）。第四，延迟上R1在每个深度都最快（d=12：4.35s vs 6.73s；d=16：5.53s vs 13.79s），因为L=3每token解码成本约2.45倍（68.6–77.1 vs 29.3–34.0 ms/tok），省30–37%的token不足以抵消。第五，R2相对R0在d=12上有3.14倍加速（21.12s→6.73s）并把固定预算准确率从12.5%提到95.8%。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持R2比R1省30–37% token且保持95.8–100%准确率；S2支持R0的下降是截断而非能力不足；S3支持L=3每token成本约2.45倍、R1墙钟最快而R2在token和KV缓存上占优。

> **读数字前先看条件**
>
> 所有准确率都在320 token生成上限下测得，且是贪心解码、每深度仅24条、单种子。R0和Base的“低准确率”是截断造成的，不能读成模型不会做。延迟是A100-40GB、批大小8的墙钟时间，换硬件或批大小排序可能变化。d=16是OOD但只有24条，95.8%就是23/24，一条之差就是4.2个百分点。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **测试时环数消融（R2从L=3降到L=1）** ｜ 状态：已报告
  - 设置：训练好的R2适配器原样在L=1评测d=12和d=16
  - 结果：准确率保持（d=12 100.0%，d=16 95.8%），但CoT重新膨胀：d=12从93.9到153.1 token（+63.0%），d=16从129.8到172.6（+33.0%）
  - 判断：多环对压缩是因果性的：去掉环，压缩收益立刻消失，说明R2确实在用额外环来省token
- **测试时环数外推（L=5,7）** ｜ 状态：已报告
  - 设置：同一R2适配器在L=5和L=7评测d=12和d=16
  - 结果：d=12保持95.8%（93.0–93.5 token）；d=16从未见95.8%升到100.0%（164–184 token）；ms/tok线性增长（d=12：38→72→105→149）
  - 判断：向上外推不坍缩，且能提升OOD准确率，但token和延迟代价上升
- **压缩开关消融（R0 vs R2，同为L=3）** ｜ 状态：已报告
  - 设置：R0不压缩（λ=0，C=320，30步）对比R2压缩（90步课程）
  - 结果：d=12固定预算准确率12.5%→95.8%，延迟21.12s→6.73s（3.14倍）
  - 判断：压缩本身在L=3上带来大幅效率与固定预算准确率提升
- **环数×压缩交互（R1 vs R2，同为压缩）** ｜ 状态：已报告
  - 设置：R1（L=1压缩）对比R2（L=3压缩），同课程同种子
  - 结果：R2比R1少30–37% token，准确率95.8–100% vs 100%；但R1墙钟更快
  - 判断：多环在token效率上有净增益，在墙钟延迟上是净代价
- **逐环线性探针（s0 vs s1…s6）** ｜ 状态：已报告
  - 设置：400条未见d=6提示，L=3，Layer 17和Layer 11，每环抓最终提示token残差状态，75/25划分，RidgeClassifierCV
  - 结果：压缩提升s0可解码性（Loop 2 Letter 35%→56%，+21 pp；Digit +16 pp），s1…s6在所有环两层都停在随机水平（Digit 10.7–13.5% vs 11.1%，Letter 3.0–5.2% vs 3.8%）
  - 判断：多环增强的是起点检索而非隐式多跳组合
- **解码阶段token的探针** ｜ 状态：未报告
  - 设置：论文只探了预填充最后一个提示token
  - 结果：材料未报告解码中间token的探针结果
  - 判断：无法判断解码过程中隐藏状态是否短暂编码了未来跳数
- **多任务/多随机种子消融** ｜ 状态：未报告
  - 设置：论文只测一个合成线性状态追踪任务、单种子
  - 结果：材料未报告分支搜索、数学推理或多随机种子的对照
  - 判断：结论的跨任务和跨种子稳健性未验证
- **非循环基线（L=1）的“环消融”** ｜ 状态：不适用
  - 设置：L=1模型没有循环轴
  - 结果：不适用
  - 判断：对L=1谈不上环数消融，只能作为对照臂

分析：这些消融拼出一条因果链。R2→L=1时CoT膨胀+63.0%，说明多环确实被用来省token；但探针显示s1…s6在所有环都停在随机水平，说明省下来的不是“把未来跳算进隐藏状态”，而是“更稳地抓住起点s0、更简洁地写每跳”。转录文本佐证：R2仍把每一跳写出来，只是删掉约150 token前言、把“V1->A7 (2)”压成“2 A7”，约5 vs 9 token/跳。因为脚手架压缩只是把CoT乘一个常数因子（约0.63倍token/跳）而仍保持O(d)输出token，2.45倍的每token成本无法在墙钟上被抵消——这解释了“token和KV缓存占优但延迟输给R1”的悖论。论文据此推测，要在延迟上赢过L=1，需要亚线性的跳数跳过（o(d) token）或自适应每token早退；这是推测，不是实测。

**论文自述局限**

- 只测一个合成线性状态追踪任务，分支搜索或GSM8K数学对比留作未来工作。
- 只探最终预填充token，不探生成过程中的解码token。
- 通过4-bit仅注意力QLoRA只适配0.03%参数，90步GRPO，单种子，每深度n=24。
- 论文同时指出主要效应（30–37% token缩减、+63%消融再膨胀、3.14倍加速、+21 pp s0探针偏移）大且跨深度一致。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 在受控GRPO下，L=3比L=1能多压30–37%的CoT token，同时在320 token上限内保持95.8–100%准确率并泛化到未见d=16。
- 多环的压缩收益是因果性的：测试时把R2从L=3降到L=1，CoT立即再膨胀+63.0%（d=12）。
- 机制是脚手架压缩而非隐式多跳组合：s0可解码性提升（Loop 2 Letter +21 pp），s1…s6在所有环停在随机水平，文本仍逐跳写出。
- 因此L=3在token和KV缓存上占优，但在A100墙钟延迟上仍输给压缩后的L=1（d=12：6.73s vs 4.35s）。

**结论成立的条件**

- 任务是可验证、线性、逐跳可写的指针追踪；分支搜索或数学推理未测。
- 评测在320 token生成上限、贪心解码、每深度n=24、单种子下进行。
- 模型是TML-d24-varloop-research，4-bit仅注意力QLoRA（0.03%参数），90步GRPO。
- 延迟结论绑定A100-40GB、批大小8；探针结论绑定预填充最后一个提示token、Layer 11和17。

**仍不确定或未覆盖的部分**

- 解码中间token的隐藏状态是否短暂编码未来跳数——论文未探。
- 多随机种子、多任务（分支搜索、GSM8K）下效应是否稳健——论文未报告。
- 向上外推L=5,7提升OOD准确率的机制——论文只报告现象，未做探针解释。
- 亚线性跳数跳过或自适应早退能否让L=3在墙钟上赢过L=1——论文只是推测，未实测。

> **带走一句话**
>
> 变环模型在RL压缩下省的是“写脚手架的token”，不是“算推理的步骤”；它让CoT更紧，但没让推理更隐式，所以token和KV缓存赢了，墙钟延迟还没赢。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第1段 — “R2 uses 30-37% fewer tokens than R1 across depths (93.9 vs. 148.5 at d=12; 129.8 vs. 185.5 at unseen d=16) while holding 95.8-100% accuracy under a 320-token cap” 支持：R2比R1省30–37% token且保持95.8–100%准确率
- **[S2]** §3.1 第1段 — “Whenever those models finished within 320 tokens, they were right; their drop at $d=12,16$ is strictly fixed-budget truncation rather than inability under an unbounded budget.” 支持：R0和Base在d=12,16的低准确率是截断而非能力不足
- **[S3]** §3.2 第1段 — “running the 12-layer core three times costs $\sim 2.45\times$ more per token (68.6-77.1 ms/tok vs. 29.3-34.0 ms/tok for R1), so saving 30-37% of tokens is not enough to beat $L=1$ in wall-clock time.” 支持：L=3每token成本约2.45倍，R1墙钟最快而R2在token和KV缓存上占优
- **[S4]** §3.2 第2段 — “Dropping loops ( $L=3\to 1$ ) preserves accuracy (100.0% on $d=12$ , 95.8% on $d=16$ ) but immediately forces R2 to re-expand CoT by +63.0% on $d=12$ ( $93.9\to 153.1$ tokens, matching R1’s 148.5)” 支持：测试时去掉环导致CoT再膨胀+63.0%，证明多环对压缩是因果性的
- **[S5]** §3.3 第1段 — “Even under a 25-token target, R2 doesn’t skip the intermediate hops in text. Instead, it deletes $\sim 150$ tokens of preamble and shortens explicit edge copies (V1->A7 (2)) into bare destination listings (2 A7).” 支持：R2仍逐跳写出，省的是前言和边抄写语法，即脚手架压缩
- **[S6]** §3.3 第1段 — “Across all six future hops $s_{1}\dots s_{6}$ , however, probe accuracy stays flat at chance in both R0 and R2, at both Layer 11 and Layer 17” 支持：未来跳s1…s6在所有环两层都停在随机水平，排除隐式多跳组合
- **[S7]** §3.3 第1段 — “Letter jumps from $14\%\to 30\%$ ( $+16$ pp) in Loop 1, $35\%\to\textbf{56\%}$ ( $+21$ pp) in Loop 2, and $40\%\to\textbf{54\%}$ ( $+14$ pp) in Loop 3” 支持：压缩提升起点s0的可解码性，Loop 2 Letter +21 pp
- **[S8]** §4 Limitations — “This study tests one synthetic linear state-tracking task (contrasting branching search or GSM8K math is left to future work), probes only the final prefill token (not mid-generation decode tokens), and adapts 0.03% of parameters via 4-bit attention-only QLoRA over 90 GRPO steps on a single seed ( $n=24$ /depth).” 支持：论文自述局限：单任务、只探预填充token、单种子、每深度n=24
- **[S9]** §2 Anti-Collapse GRPO Curriculum 公式(1) — “1.0-\min\!\bigl(0.5,\;\lambda_{t}\max(0,\,\text{tok}(y)-B_{t})\bigr)&\hat{y}=y^{\star},” 支持：奖励只在答案正确时施加长度惩罚，扣分上限0.5，防止零token坍缩
- **[S10]** §3.2 第2段 — “Extrapolating upward ( $L=5,7$ ) causes zero collapse on $d=12$ (95.8%, 93.0-93.5 tokens) and raises unseen $d=16$ from 95.8% to 100.0%” 支持：向上外推L=5,7不坍缩且提升OOD d=16准确率到100%

**论文自述局限**

- 只测一个合成线性状态追踪任务，分支搜索或GSM8K数学对比留作未来工作。
- 只探最终预填充token，不探生成过程中的解码token。
- 通过4-bit仅注意力QLoRA只适配0.03%参数，90步GRPO，单种子，每深度n=24。

**建议后续验证**

- 在分支搜索或GSM8K等非线性的多步推理任务上重复三臂匹配GRPO，检验脚手架压缩结论是否迁移。
- 在解码中间token上做逐环探针，确认隐藏状态是否在生成过程中短暂编码未来跳数。
- 用多个随机种子和更大的每深度样本量（n>24）复现30–37% token缩减与+63%消融再膨胀的效应量。
- 在不同GPU和批大小下重测墙钟延迟，确认R1快于R2的排序是否稳健。
- 实测亚线性跳数跳过或自适应每token早退，检验论文关于“如何在延迟上赢过L=1”的推测。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51096/fig-01.png)

*图 1：Figure 1: GRPO training dynamics ( $d\in\{6,8,10,12\}$ ). Dotted lines mark Phase B (step 25, $B=80$ ) and Phase C (step 60, $B=25$ ). R0 stays verbose ( $\sim 290$ tok), while R2 ( $L=3$ ) reaches 100% accuracy and compresses 27–30 tokens further than R1 ( $L=1$ ). ｜ 出处：https://arxiv.org/html/2612.51096v1/figures/fig1_training_curves.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51096/fig-02.png)

*图 2：Figure 2: Held-out evaluation across hop depths $d\in\{2,4,6,8,12,16\}$ . Base and R0 truncate at the 320-token cap; R1 and R2 hold 95.8–100% through OOD $d=16$ , with R2 using 30–37% fewer tokens than R1 at every depth $d\geq 6$ . ｜ 出处：https://arxiv.org/html/2612.51096v1/figures/fig2_depth_vs_accuracy.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51096/fig-03.png)

*图 3：Figure 3: Systems latency paradox on A100-40GB. Squeezing speeds up $L=3$ by $3.14\times$ ( R0 $\to$ R2 on $d=12$ ), yet R1 ( $L=1$ ) stays fastest in raw wall-clock seconds while R2 leads on output tokens (Figure 2 b). ｜ 出处：https://arxiv.org/html/2612.51096v1/figures/fig3_systems_pareto.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51096/fig-04.png)

*图 4：Figure 4: Zeroshot loop ablation and extrapolation of R2 (trained at $L=3$ ). Removing loops ( $L=3\to 1$ ) inflates CoT by $+63\%$ on $d=12$ and $+33\%$ on $d=16$ ; $L=5,7$ keeps $d=12$ steady and lifts OOD $d=16$ to 100%. ｜ 出处：https://arxiv.org/html/2612.51096v1/figures/fig4_loop_extrapolation.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.51096/fig-05.png)

*图 5：Figure 5: Factored linear probe accuracy at core exit (Block 3, Layer 17; $N=400$ unseen $d=6$ prompts). Top: Digit (chance 11.1%). Bottom: Letter (chance 3.8%). Right column ( $\Delta=\texttt{R2}-\texttt{R0}$ , pp) shows strong start-node $s_{0}$ amplification ( $+21$ pp letter, $+16$ pp digit in Loop 2), while future hops $s_{1}\dots s_{6}$ stay at chance. ｜ 出处：https://arxiv.org/html/2612.51096v1/figures/fig5_probe_heatmaps.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
