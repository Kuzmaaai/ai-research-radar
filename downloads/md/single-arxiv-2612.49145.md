# Loocas: a skillful small looped neural network for global weather forecasting

> 单篇精读 · SINGLE

**核心主张：**用循环复用少量权重，以9.9M参数做出超越IFS的全球天气预报与集合。

- 作者：Zhanxiang Hua、Chengqian Ma
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · physics.ao-ph
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv physics.ao-ph
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49145v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

数值天气预报的核心是反复求解同一组大气方程：ECMWF的IFS把大气向前推进几分钟一步，十天预报需要一千多步，但每一步求解的方程数量并不随预报时长增加。论文开篇用这个类比提出问题：学习型天气模型是否也能像数值求解器一样，靠“重复使用同一个算子”来获得深度，而不是靠堆叠各自带权重的层。

现实压力来自规模。论文指出，与Loocas对比的学习型天气模型参数量在2400万到36亿之间，许多已比最好的物理预报更准，但“预报到底需要多少参数、多少是‘一步之内从不重复使用权重’的代价”并不清楚。同时，预报中心必须跑集合来刻画不确定性，而现有学习型集合要么用扩散模型每步多次调用大网络，要么单次调用但参数量达数亿，成本高。

这篇论文值得读的地方在于它把“循环复用”从语言模型搬到物理预报上，并做了受控实验：固定还是随机循环次数、共享还是不共享权重、循环放在哪个分辨率上，以及一个仅占0.7%参数的小噪声层如何把确定性模型变成集合。它给出的不是“更大更准”的路线，而是“更小、可复现、能在旧GPU上跑集合”的路线。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于“学习型全球天气预报”这条线，具体是确定性预报加集合预报的统一模型，关键词包括physics.ao-ph、cs.LG、transformer。任务设定是：给定当前大气状态和过去一个步长的变化，预测未来12或24小时的归一化变化量，再把结果反馈为下一步输入，链式滚动到十天。

*任务输入与输出（据§3.1与附录A）*

| 项目 | 设定 |
| --- | --- |
| 输入状态 | 69个变量，128×256网格（1.4°）：13个气压层上的温度、位势、湿度、两个风分量，加2m温度、10m风、海平面气压 |
| 额外输入 | 过去12/24小时的变化、太阳光照、地形、海陆掩码 |
| 输出 | 下一12或24小时的归一化变化，加回当前状态得到新状态 |
| 滚动方式 | 前4天用12小时步长，之后用24小时步长，十天共14步 |
| 成功标准 | 在WeatherBench 2的2020年上，确定性RMSE低于IFS-HRES，集合CRPS低于IFS-ENS，同时参数量与推理时间小 |

数据用WeatherBench 2的ERA5：1979–2018训练，2019做所有选择，2020留作最终评估且“no choice was based on it”。评估覆盖19个变量（2m温度、10m风分量、海平面气压，以及500/700/850 hPa的位势、温度、湿度、两个风分量），这些是WeatherBench 2提供官方IFS分数的全部Loocas变量。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有学习型天气模型的主流做法是“深度=层数=参数量”：Pangu-Weather、GraphCast、FuXi、Stormer等确定性模型堆叠各自带权重的层，参数量从数千万到数十亿。论文把问题拆成两个：一是这些参数里有多少是预报真正需要的，多少是“一步之内从不重复使用权重”的代价；二是集合预报的成本，扩散类模型每步多次调用大网络，单次调用类模型参数量又大。

**既有路线及其局限**

- 堆叠式确定性模型（Pangu-Weather、GraphCast、FuXi、Stormer）：精度高但参数量大，论文对比的模型在2400万到36亿之间。
- 扩散/流模型集合（GenCast、ArchesWeatherGen）：每步多次网络调用，论文表13显示GenCast跑50个十天预报需96,343.3秒。
- 单次调用CRPS训练集合（U-Cast等）：每步一次调用，但U-Cast四个网络共36亿参数，是Loocas的360倍。
- 循环Transformer（Universal Transformer、Huginn等）：在语言模型上出现，但论文指出“little is known about how they behave on physical forecasts, how they should be trained, or how many passes they need”。
- 噪声注入方式（FGN、SDL、Hyan）：SDL每格独立噪声且分三层解码器，Hyan的噪声门控占100M模型中的14.3M参数，均未与循环结构结合。

> **缺口一句话**
>
> 学习型天气模型把“深度”等同于“更多独立权重”，既没回答预报到底需要多少参数，也没给出低成本集合的紧凑方案；循环复用能否在物理预报上成立、该怎么训练、循环几次、噪声放哪里，都是空白。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“一步之内权重的使用方式”，而不是改网格、改损失或改数据。理由来自数值求解器的类比：数值模型靠反复应用同一组方程获得时间深度，参数量不随时长增长；学习型模型则每层一套权重，深度直接变成参数。把同一个算子循环K次，就能把“深度”和“参数量”解耦。论文也明确承认类比有边界：循环的一次pass是在细化内部状态，并不推进固定时间。

> **改动逻辑**
>
> 不是让模型更大，而是让同一组块被用多次：两个Transformer块负责全球任意两点间的联系，两个卷积块负责全分辨率细节，每步循环4次。参数只存两套块，计算却按调用次数增长——论文公式(4)明说“Looping thus saves parameters but not computation”。

借力点有三处：一是语言模型里已有的循环训练经验（Huginn随机抽K），论文把它拿来在天气任务上做受控对比；二是Looped ConvNeXt刚证明卷积块也受益于重复，于是把Transformer和卷积放进同一个循环；三是循环天然提供“每pass都作用一次”的位置，让一个很小的噪声层就能生成集合。代价是：循环不省计算，固定K的模型不能灵活改变推理深度，且循环次数存在收益递减。

> **适用边界**
>
> 论文的循环研究是在“attention-only”版本上做的受控实验（约2%的完整训练更新量），最终模型固定K=4；作者自己说K=4是“a balance between cost and skill and not as a proven optimum”。网格1.4°约150km，能报飓风路径但报不了强度，也会漏掉热浪的局地峰值。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

Loocas的一步预报由两条并行的状态流组成：token状态z（8192个token，每个对应2×2格点，448维）做全局注意力，全分辨率状态u（128×256格点，192通道）做卷积细化。循环4次，每次先在全分辨率更新u，再把u上采样并入z，z过两个Transformer块后再下采样回u。入口块复用块A的权重，出口块复用块B的权重，所以一步共调用Transformer块2K+2=10次、ConvNeXt块6K=24次，但只存两套块。

**公式**

```text
$x_{t+\delta}=x_{t}+\mu_{\delta}+\sigma_{\delta}\odot F_{\theta}(x_{t},\;x_{t}-x_{t-\delta},\;\delta,\;\varepsilon)$
```

**白话：**网络不直接预测未来状态，而是预测“归一化后的变化量”。$\mu_{\delta}$和$\sigma_{\delta}$是这类变化量按变量的均值和标准差，$\odot$是逐元素乘，$\varepsilon$是这一步用到的所有随机数。每次抽一组$\varepsilon$得到一个集合成员；不加噪声就是确定性预报。

**公式**

```text
$\text{parameters}=P_{\text{io}}+2\,P_{\text{T}}+2\,P_{\text{C}},\qquad\text{computation}\approx C_{\text{io}}+(2K+2)\,C_{\text{T}}+6K\,C_{\text{C}}$
```

**白话：**参数量只算输入输出层加两套Transformer块加两套卷积块，与循环次数K无关；计算量则随K线性增长。这就是“循环省参数不省计算”的定量表述。

**一步预报的操作流程**

1. **准备输入**：把当前状态和过去一个步长的变化（各69变量）归一化，加上地形、海陆掩码和由日期算出的5个光照通道，共147通道。全分辨率路径用3×3卷积和残差块得到u0（192通道）；token路径把每个2×2格点嵌入成448维token，得到z0。
2. **循环4次**：每次pass先在全分辨率更新u：$u_{r+1}=\operatorname{norm}(\Psi_{r}(u_{r}+P_{\uparrow}z_{r}))$，其中$\Psi_{r}$是两次ConvNeXt块各跑三遍；再把u下采样并入token：$\hat{z}_{r}=z_{r}+P_{\downarrow}u_{r+1}$。然后token过两个Transformer块A、B和一个3×3卷积，并加上带门控的输入特征$g_{r}\odot e$和噪声$\eta_{r}$。
3. **pass专属权重**：每个pass不直接用共享权重W，而是用$W_{r}=W+\frac{1}{\sqrt{\rho}}U(\tau_{r})V(\tau_{r})$，其中$\tau_{r}=1-e^{-(r+1)/6}$随pass增长，U、V由4个中心插值得到，秩$\rho=8$。注意力键值还与第一pass混合：$\tilde{k}_{r}=(1-\beta^{k}_{r})k_{r}+\beta^{k}_{r}k_{0}$，防止漂移。
4. **出口与解码**：循环结束后，一个小的注意力层让输出参考所有pass的token变化，出口块（复用块B权重）和卷积解码器产生预报；解码器还接收最终的全分辨率状态$u_{K}$，并在此处加第二层噪声。
5. **滚动到十天**：把预测的变化加回当前状态作为下一步输入。前4天用12小时步长，之后用24小时步长，十天共14步。

> **贯穿例子：2020年某日00 UTC的一步12小时预报**
>
> 输入是ERA5的69个变量在128×256网格上的状态，以及12小时前到当前的变化。全分辨率路径先得到192通道的u0；token路径把每个2×2格点压成448维token，共8192个。第一次pass：u0经两次ConvNeXt块（各跑三遍）更新，上采样并入z0；z0过Transformer块A、B和3×3卷积，加上门控输入和噪声（确定性预报时噪声为0），得到z1。如此重复4次。出口块把z4与各pass变化量的加权和结合，解码器输出69个变量的12小时变化量，乘$\sigma_{\delta}$加$\mu_{\delta}$后加回当前状态，得到12小时后的预报。若开启集合，每次pass的噪声层用球面相关随机场、成员风格向量、学习强度和状态门控生成$\eta_{r}$，抽50组随机数就得到50个成员。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：按WeatherBench 2协议，2020年每天00和12 UTC起报（732个起报），插值到1.5°网格与ERA5比较；集合50个成员，不做校准；12小时到24小时步长的切换日选在2019年（第4天）。评估19个变量，参考分数用官方IFS文件；Sonny、Stormer、U-Cast用发布权重自行运行。

*2020年主结果（据§6.1、表13、表14、表15）*

| 模型 | 参数量(M) | 50个十天预报时间(A100, s) | 相对IFS的技能 |
| --- | --- | --- | --- |
| Loocas确定性 | 9.9 | 22.5（自研引擎11.9） | RMSE比IFS-HRES好13.0% |
| Loocas集合 | 9.9 | 23.3（自研引擎12.1） | CRPS比IFS-ENS好6.5%（8变量） |
| Pangu-Weather | 64.0 | 381.6 | 确定性+7.4% |
| GraphCast | 36.7 | 813.3 | 确定性+15.2% |
| FuXi | 3,130.0 | 1,393.9 | 确定性+18.6% |
| U-Cast | 3,580.0 | 36.4 | 集合+10.1% |
| GenCast | 57.0 | 96,343.3 | 集合+10.7% |

数字解读：确定性预报在19个变量、1到10天的所有组合上都优于IFS-HRES，最小优势是第1天500 hPa经向风的3.7%；集合在190个变量-天组合中96%优于IFS-ENS，平均优势5.0%，从第1天7.0%降到第10天3.0%。唯一IFS-ENS更好的情况是前两天的500 hPa风、温度和湿度，最多好4.8%。区域上，集合在热带CRPS低8到14%，外热带低1到4%，但欧洲和北极前四天IFS-ENS好最多4%。论文也指出，Loocas在长时效的优势部分可能来自更平滑的场，而RMSE奖励平滑。

> **读数字前先看条件**
>
> 第一，Loocas和其他学习模型都用ERA5训练、对ERA5评分，这给它们相对IFS的优势，论文自己说“largest during the first days”，也可能贡献了热带领先。第二，6.5%的集合优势是图1的8个变量，19变量平均是5.0%，因为8变量里包含Loocas最强的2m温度而只有一个500 hPa层。第三，运行时间依赖软件和精度，论文虽在同一类GPU上计时，但各模型精度按发布代码。第四，消融多为单次训练，零点几个百分点的差异可能是偶然。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持“集合在96%的变量-天组合上优于IFS-ENS、平均低约5%”；S2支持“确定性在所有19变量和1到10天上优于IFS-HRES”；S3支持“Loocas位于规模-速度-技能帕累托前沿，更准的模型都更大更慢”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **固定K vs 随机K（循环训练策略）** ｜ 状态：已报告
  - 设置：attention-only版本，2.7/5.3/9.9/20.1M四种宽度，固定K、均匀2–10、泊松（均值5.8）三种规则，同数据同顺序两epoch
  - 结果：9.9M下固定K=4两次运行平均score 1.215，泊松在4pass时差4.8%、在最佳pass数时仍差4.4%；固定K的优势在各尺寸为2.7–3.7%，超过随机种子间最多0.7%的差异
  - 判断：固定K训练更准，但随机K模型可在3–10任意pass运行；固定K模型多一pass差约45%、少一pass差约70%
- **循环次数K的收益** ｜ 状态：已报告
  - 设置：同上受控实验，测试K=2到10
  - 结果：随机K模型最佳K为4或5，任何K的最低score比K=4最多低0.7%；固定K从2到4降2.5%，从4到8再降0.9%但块调用从10增到18
  - 判断：超过4–5次pass收益很小；作者称K=4是成本与技能的平衡而非已证明的最优
- **共享权重 vs 不共享权重** ｜ 状态：已报告
  - 设置：同样10次块调用，比较共享权重的循环模型与不共享的10块网络（同宽27.9M、同尺寸9.7M）
  - 结果：同尺寸下不共享网络差2.1%；同宽不共享好6.7%但参数27.9M；20.1M循环模型与27.9M不共享只差0.4%
  - 判断：共享权重是花少量参数的好方式，但不能替代参数；宽度比更多pass更有用
- **循环放在全分辨率（卷积加入循环）** ｜ 状态：已报告
  - 设置：表2，K=4、<10M参数，比较attention-only、用卷积替换块B、加全分辨率状态（Loocas）、两者都做
  - 结果：score从1.215分别变为1.184（-2.6%）、1.144（-5.8%）、1.156（-4.9%）；Loocas计算量比同尺寸attention-only多32%
  - 判断：循环作用的位置比循环次数更重要；全分辨率状态单独加入最好
- **噪声层：平滑随机场** ｜ 状态：已报告
  - 设置：表4，attention-only版本，16成员、64个2019年起报，去掉球面相关改为每格独立
  - 结果：CRPS第1–5天+1.1±0.2%，第6–10天+1.5±0.3%；spread/error从1.11降到0.75
  - 判断：保留；平滑噪声最重要
- **噪声层：状态门控** ｜ 状态：已报告
  - 设置：同上，去掉门控使噪声期望大小处处相同
  - 结果：CRPS第1–5天+0.6±0.1%，第6–10天+0.7±0.3%
  - 判断：保留；价值在更长测试中才显现
- **噪声层：跨步记忆** ｜ 状态：已报告
  - 设置：同上，去掉噪声在步间的持续性
  - 结果：CRPS第1–5天-0.1±0.1%，第6–10天+0.2±0.2%
  - 判断：移除；无可测差异
- **噪声层：三种空间尺度** ｜ 状态：已报告
  - 设置：同上，把1740/480/280 km三种尺度统一为480 km
  - 结果：CRPS第1–5天-0.3±0.1%，第6–10天-0.6±0.2%
  - 判断：移除；单一尺度略好
- **pass专属低秩修正与键值混合的单独消融** ｜ 状态：未报告
  - 设置：材料未给出单独去掉式(6)修正或式(7)键值混合的对照实验
  - 结果：材料未报告
  - 判断：无法判断各自贡献；论文只报告了训练后修正幅度（首pass 7–9%、末pass 12–14%）和键值混合比例（键5–14%、值2–3%）
- **自研推理引擎对预报技能的影响** ｜ 状态：已报告
  - 设置：§5.4，比较引擎与普通PyTorch的CRPS/RMSE差异
  - 结果：183个2020年起报上19变量平均差异每天最多0.2%；16位与32位计算差异小于普通16位模型
  - 判断：引擎不改变预报（除舍入），论文分数来自普通模型

分析：循环训练策略的结论是“固定K更准但失去灵活性”，而随机K模型在完整训练后（150,000次更新）可在3到10任意pass运行，5到10之间RMSE变化不超过0.4%；再以K=4继续训练后score从0.983降到0.915，但多一pass误差升74%。作者提醒随机K的证据有保留：模型必须让3pass和10pass给出相同答案，可能只是学会提前结束，只有固定更大K的模型才能区分；8次固定pass比4次好0.9%但块调用是1.8倍。噪声消融的结论是“更简单至少一样好”：平滑场和门控保留，记忆和三尺度移除；作者对记忆无效的解释是预报本身已把扰动带到下一步，对单尺度更好的解释是网络能在循环内构造其他尺度，但明确说“We did not test these explanations separately”。

**论文自述局限（据§7 Discussion与§6.3、§6.4）**

- 复用不让一步预报比同深度同宽度的普通网络更便宜；Loocas的速度也来自粗网格和窄块。
- 1.4°网格约150 km，能报飓风路径但报不了强度，也会漏掉热浪的局地峰值。
- Loocas用ERA5训练并对ERA5评分，与其他学习模型一样相对IFS有优势，前几天的优势最大，也可能贡献热带领先。
- 运行时间依赖软件和数值精度，尽管在同一类GPU上计时。
- 消融多为单次训练，零点几个百分点的差异可能是偶然。
- 受控循环实验很短，约为base阶段更新的2%；更大模型虽在每个尺寸上分数更好，但通常需要更多更新才能达到全部精度。
- 飓风比较中两个弱风暴（Marco和Nana）因Loocas几乎无成员有闭合低压而缺失；Loocas从ERA5起报，其00 UTC分析用了09 UTC的观测，运营预报当时没有；只评位置不评强度。
- 热浪案例中ERA5作为真值，而IFS-ENS即使提前一天也偏冷约1°C；单一事件不能确定哪个系统对热浪普遍更好。
- 集合在50 hPa平流层校准差：位势spread最多小19%、温度小29%、湿度小84–87%，因为训练给平流层很少权重。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 一个9.9M参数的循环模型在2020年WeatherBench 2上，确定性RMSE在19变量、1到10天全部优于IFS-HRES，平均好13.0%。
- 50成员集合的CRPS在190个变量-天组合中96%优于IFS-ENS，19变量平均好5.0%（8变量为6.5%）。
- 固定K训练比随机K好3到5%；同尺寸下共享权重比不共享好约2%；超过4–5次pass收益很小。
- 把循环放到全分辨率（加卷积状态）在同参数下再降误差约6%，比增加pass更有效。
- 一个占0.7%参数（66,796）的噪声层把确定性模型变成集合，平滑随机场和状态门控有效，跨步记忆和三尺度无效。
- 50个十天预报在A100上23.3秒（自研引擎12.1秒），在2017年的V100上引擎63秒。
- 2020年大西洋飓风路径误差在前三天比IFS-ENS小16到32%。

**结论成立的条件**

- 评估限于2020年、19个WeatherBench 2变量、1到10天；集合为50成员、无校准。
- 技能对比以ERA5为真值，学习模型与IFS的对比受此影响，前几天的优势尤其如此。
- 循环策略结论来自attention-only版本的短受控实验（两epoch、3650次更新），最终模型固定K=4。
- 噪声消融在attention-only版本上做，最终模型“takes over the result unchanged”，且每行一次训练。
- 飓风结论只评路径、只覆盖2020年大西洋、主测试仅12个风暴且第4天后只剩4个。
- 热浪案例是单一事件，且ERA5作为真值对IFS-ENS不利。

**仍不确定或未覆盖的部分**

- K=4是否为真正最优未被证明；作者称其为成本与技能的平衡。
- pass专属低秩修正和键值混合各自的贡献没有单独消融。
- 记忆无效和单尺度更好的解释未被单独检验。
- 更大模型在受控实验中是否因训练不足而低估，论文承认它们通常需要更多更新。
- 平流层（50 hPa）校准差，论文未给出改进方案。
- 1.4°网格下的强度预报、局地极值预报能力未覆盖。
- 训练长度未调优，作者说更长日程可能略好。

> **带走一句话**
>
> 在天气预报里，把同一组块循环用四次，比堆更多独立权重更省参数；循环放在全分辨率上比多循环几次更值钱；而一个占0.7%参数的小噪声层，就足以让这个小模型变成能跑在旧GPU上的集合。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第6句 — “the 50-member ensemble has a lower CRPS than the operational IFS-ENS for 96% of the evaluated variables and lead times from day 1 to 10, and its CRPS is about 5% lower on average” 支持：集合在96%的变量-天组合上优于IFS-ENS、平均低约5%
- **[S2]** 摘要第7句 — “The deterministic forecast has a lower RMSE than IFS-HRES for all of these variables and lead times.” 支持：确定性预报在所有评估变量和时效上优于IFS-HRES
- **[S3]** 摘要第10句 — “Loocas lies on the Pareto frontier of size, speed and skill: every model in our comparison that is more accurate is also larger and slower.” 支持：Loocas位于规模-速度-技能帕累托前沿
- **[S4]** §4.1 Fixed or random K 段 — “At 9.9 million parameters, the two runs trained at $K=4$ have a mean score of 1.215 (table 1). Models trained with the Poisson rule are 4.8% worse at four passes and still 4.4% worse at the number of passes that suits them best.” 支持：固定K训练比随机K好3到5%
- **[S5]** §4.1 Shared or separate weights 段 — “At about the same size and with the same ten block calls, the network without shared weights is 2.1% worse than the looped model, because it has to spread its parameters over ten narrow blocks.” 支持：同尺寸下共享权重比不共享好约2%
- **[S6]** §4.2 表2后段落 — “With a score of 1.144 it nearly matches the attention-only model with 20.1 million parameters (1.138), at half the size and with 32% more computation than the attention-only version of equal size.” 支持：全分辨率循环以一半参数接近20.1M模型，但计算多32%
- **[S7]** §5.2 表4 — “Smooth field | nearby cells similar | cells independent† | $+1.1\pm 0.2$ | $+1.5\pm 0.3$ | keep” 支持：平滑随机场是噪声层中最重要的部分
- **[S8]** §5.2 表4 — “Memory | noise persists between steps | new noise at every step | $-0.1\pm 0.1$ | $+0.2\pm 0.2$ | remove” 支持：跨步记忆无可测差异，被移除
- **[S9]** §5.2 表4 — “Three scales | 1,740, 480 and 280 km | 480 km only | $-0.3\pm 0.1$ | $-0.6\pm 0.2$ | remove” 支持：三种空间尺度不如单一尺度，被移除
- **[S10]** §5.4 表6后段落 — “On current data-center GPUs, a 50-member ensemble for 14 days takes 8.8 s on an H100 and 16.1 s on an A100, a little more than three times faster than plain PyTorch.” 支持：自研引擎在H100/A100上比普通PyTorch快三倍多
- **[S11]** §6.1 第3段 — “The deterministic forecast beats IFS-HRES for all of them on every day from 1 to 10. The smallest margin is 3.7%, for the meridional wind at 500 hPa on day 1.” 支持：确定性预报在19变量、1到10天全部优于IFS-HRES，最小优势3.7%
- **[S12]** §6.1 第3段 — “The ensemble beats IFS-ENS for 15 of them at day 1, for 16 at day 2 and for all from day 3, which amounts to 96% of the 190 combinations of variable and day. Its mean margin over all 19 variables is 5.0% and falls from 7.0% at day 1 to 3.0% at day 10.” 支持：集合在96%组合上优于IFS-ENS，19变量平均优势5.0%
- **[S13]** §6.4 第3段 — “In the main test, the track errors of Loocas are 17 to 32% smaller than those of IFS-ENS at lead times of one to five days (tables 7 and 8), although only four storms remain after day 3.” 支持：飓风路径误差在前五天比IFS-ENS小17到32%，但第3天后只剩4个风暴
- **[S14]** §7 Discussion 第2段 — “Loocas is trained on ERA5 and scored against it, as are the other learned models, which gives all of them an advantage over IFS that is largest during the first days.” 支持：用ERA5训练并对ERA5评分给学习模型相对IFS的优势，前几天最大
- **[S15]** §7 Discussion 第2段 — “Our ablations are mostly single training runs, so differences of a few tenths of a percent may be chance.” 支持：消融多为单次训练，零点几个百分点的差异可能是偶然
- **[S16]** §4.1 第4段 — “We regard $K=4$ as a balance between cost and skill and not as a proven optimum.” 支持：K=4是成本与技能的平衡而非已证明的最优
- **[S17]** §7 Discussion 第1段 — “At 1.4∘, a grid cell is about 150 km wide, so the model can predict where a hurricane goes but not how strong it becomes, and it misses the local peak of a heatwave.” 支持：1.4°网格能报飓风路径但报不了强度，会漏掉热浪局地峰值
- **[S18]** 附录D.3 表16前段落 — “The ensemble is well calibrated in the troposphere but not at 50 hPa, where the spread is up to 19% too small for geopotential and 29% for temperature, and 84 to 87% too small for humidity, which hardly varies there.” 支持：50 hPa平流层校准差，spread最多小19%/29%/84–87%
- **[S19]** §5.3 Training length 段 — “A second cycle of 50,000 updates in stage 1 lowered the validation score by a further 0.8% before it became flat, and we left it out.” 支持：训练长度未调优，更长日程可能略好
- **[S20]** §6.3 第3段 — “A single event cannot establish which system is better for heatwaves in general.” 支持：热浪案例是单一事件，不能确定普遍优劣

**论文自述局限**

- 复用不让一步预报比同深度同宽度的普通网络更便宜；Loocas的速度也来自粗网格和窄块。
- 1.4°网格约150 km，能报飓风路径但报不了强度，也会漏掉热浪的局地峰值。
- Loocas用ERA5训练并对ERA5评分，与其他学习模型一样相对IFS有优势，前几天的优势最大，也可能贡献热带领先。
- 运行时间依赖软件和数值精度，尽管在同一类GPU上计时。
- 消融多为单次训练，零点几个百分点的差异可能是偶然。
- 受控循环实验很短，约为base阶段更新的2%；更大模型虽在每个尺寸上分数更好，但通常需要更多更新才能达到全部精度。
- 飓风比较中两个弱风暴（Marco和Nana）因Loocas几乎无成员有闭合低压而缺失；Loocas从ERA5起报，其00 UTC分析用了09 UTC的观测，运营预报当时没有；只评位置不评强度。
- 热浪案例中ERA5作为真值，而IFS-ENS即使提前一天也偏冷约1°C；单一事件不能确定哪个系统对热浪普遍更好。
- 集合在50 hPa平流层校准差：位势spread最多小19%、温度小29%、湿度小84–87%，因为训练给平流层很少权重。

**建议后续验证**

- 在完整训练（而非约2%更新的短受控实验）下，对固定K=4、6、8做多随机种子重复，检验K=4是否仍为成本-技能平衡点。
- 单独消融pass专属低秩修正（式6）和键值混合（式7），确认各自对技能和稳定性的贡献。
- 在更多年份（如2021–2023）和更多极端事件上重复飓风路径与热浪评估，检验结论是否超出2020年。
- 用独立于ERA5的观测或再分析（如不同再分析产品）评估，量化“训练与评分同源”带来的优势。
- 在更细网格（如0.25°）上验证循环全分辨率状态是否仍带来约6%的收益，以及能否改善强度与局地极值预报。
- 对50 hPa平流层增加训练权重后重新评估校准，检验spread不足是否可修复。
- 在更多GPU型号和精度设置下重复计时，区分模型效率与软件/精度带来的速度差异。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49145/fig-01.png)

*图 1：Figure 1: Size, speed and skill of learned global weather models. Color and numbers show the mean skill in 2020 over days 1 to 10 and eight variables (Z500, T850, Q700, U850, V850, T2m, U10, MSLP; FuXi without Q700). (a) Lower RMSE than IFS-HRES. (b) Lower CRPS than IFS-ENS. Time is for 50 ten-day forecasts on one A100 with 80 GB, each model at its fastest batch size. The gray note gives the time of the same Loocas model in our own inference engine ( section 5.4 ). Many of these models have a finer grid than ours. Two ensembles with better CRPS than Loocas are not shown: Sonny-ENS [ 12 ] , whose weights are not public, and NeuralGCM-ENS [ 13 ] , a hybrid of similar size that contains a numerical solver. Table 13 lists all numbers. ｜ 出处：https://arxiv.org/html/2612.49145v1/frontier.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49145/fig-02.png)

*图 2：Figure 2: How Loocas works. (a) The loop refines two states in each of its four passes. Two ConvNeXt blocks work on every grid cell (green), and two Transformer blocks, A and B, work on tokens of $2\times 2$ cells (blue). Blocks A and B are also used once each before and after the loop. The model predicts the change of the weather over one step, which is added to the current state. The new state and its change are the input of the next step. The globes show humidity at 700 hPa and its change (green: more humid, brown: drier). On the left are the state at the start and its change over the past 12 hours, and on the right three ensemble members at day 5 and their change over the last step of 24 hours. (b) The noise added at each pass is the product of a random field on the sphere, random factors for each member (rows: four members, columns: channels), a trained strength (lines: channels sorted by strength, one line per pass) and a gate that depends on the current state. The lower row compares the random field with noise drawn independently in every grid cell, as for example in SDL [ 18 ] . (c) The size of the noise that the trained model adds at each pass. Apart from the cell-by-cell example, all globes and curves come from the trained ensemble model in the forecast started on 25 June 2021, 00 UTC. Panels (b) and (c) show the first member at the first step, with the gate of the second pass. ｜ 出处：https://arxiv.org/html/2612.49145v1/design.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49145/fig-03.png)

*图 3：Figure 5: Change of the error against the operational forecasts in 2020, for 19 variables. (a) RMSE of the deterministic forecast against IFS-HRES. (b) CRPS of the ensemble against IFS-ENS. Blue means that Loocas is better. The numbers after the names are pressure levels in hPa. Note the different color scales. ｜ 出处：https://arxiv.org/html/2612.49145v1/scorecard.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49145/fig-04.png)

*图 4：Figure 7: The heatwave in the Pacific Northwest at its peak, 30 June 2021, 00 UTC. Top: 2 m temperature in ERA5 and in the ensemble means of forecasts started six days earlier, and the errors of both means. Bottom: mean temperature over land in the dashed box, by start of the forecast. Thick bars cover the middle half of the members, thin bars 90%, and white dots mark the median. ｜ 出处：https://arxiv.org/html/2612.49145v1/heatwave.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49145/fig-05.png)

*图 5：Figure 11: Change of the error against the operational forecasts by region, in percent, as a mean over 19 variables. Blue means that Loocas is better. The tropics reach from 20 ∘ S to 20 ∘ N. The regions are those of WeatherBench. ｜ 出处：https://arxiv.org/html/2612.49145v1/regions.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49145/fig-06.png)

*图 6：Figure 16: Deterministic forecast of Loocas at day 5, started on 27 September 2020, 12 UTC, compared with ERA5. ｜ 出处：https://arxiv.org/html/2612.49145v1/maps_single.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
