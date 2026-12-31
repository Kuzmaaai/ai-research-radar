# RestoreJev: Learning Agentic Image Restoration with System One Decisions

> 单篇精读 · SINGLE

**核心主张：**把修复智能体的工具选择与停止压成一次前向的System One决策，用离线轨迹做目标条件监督。

- 作者：Song Fei、Tian Ye、Sicheng Yang、Wenxue Li、Lei Zhu
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49100v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

真实照片里的退化往往不是单一的：噪声、雾、模糊、JPEG 伪影会同时出现并相互影响。论文开篇给出的例子是：一张有噪声又有雾的图，先去雾可能放大噪声，让后续去噪器更难保住细纹理。因此修复质量不仅取决于“用了哪些工具”，还取决于“按什么顺序用、什么时候停”。

现有两条路线各有短板。一条是 all-in-one 模型（AirNet、PromptIR、MiOIR 等），用共享网络适配多种退化，但把各个修正的顺序留成了隐式的；另一条是智能体式修复（AgenticIR、MAIR、4KAgent 等），显式把专用工具串成序列，但通常靠 LLM/VLM 生成文本计划、再逐个试跑候选工具，推理延迟很高。论文在 48 张 MiO100 图像上的计时显示，4KAgent 平均每张 123.45 秒，AgenticIR 30.96 秒（模型预加载），且 4KAgent 丢弃了 81.6% 的工具输出。

这篇论文值得读的地方在于它同时改了两件事：决策接口（从“生成文本再解析”改成“一次前向直接输出 23 个工具加 Stop 的概率分布”）和监督信号（从“看单步效果”改成“看这条分支后续能达到的最好结果”）。前者针对延迟，后者针对“工具价值依赖后续操作和修复目标”这一结构性难题。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于“智能体式图像修复 + 视觉语言模型决策”这条线，具体是把 Jev 提出的 System One 范式（一次前向在预定义选项上输出概率分布，不生成也不解析文本）用到修复工具选择上。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 当前图像 $x_t$ 与修复目标 $g$（fidelity / balanced / perceptual 三种目标短语） |
| 输出 | 在 23 个工具（覆盖八类退化）加 Stop 共 24 个选项上的概率分布，取 argmax 作为下一步动作 |
| 执行方式 | 每步只执行被选中的那一个工具，把更新后的图像与同一目标再次送入模型；最多 6 次决策，选到 Stop 即返回当前图像 |
| 成功标准 | 在 MiO100 的 A/B/C 三组退化上，balanced 模式 LPIPS 最低、perceptual 模式三个无参考指标最高；同时端到端延迟显著低于文本规划型智能体 |

注意这里的目标 $g$ 是决策输入的一部分：同一张图在不同目标下可以选出不同的工具、不同的顺序和不同的停止点。论文把“目标条件化”当作任务定义的一部分，而不是事后调参。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法的核心卡点有两个层面。接口层面：文本规划型智能体需要 LLM/VLM 生成计划、解析工具名、再试跑候选工具并用 DepictQA 或 IQA 指标评估，每一步都带来额外延迟；论文计时中 4KAgent 每张图调用 10.54 次工具却只保留 1.94 次编辑。监督层面：即使改成直接选动作，如果只用“这一步之后立刻变好多少”来监督，就会低估那些“当下收益小、但为后续操作铺路”的工具——论文的图 4a 例子中，去雨单步收益最大，但最高分的平衡轨迹却以提亮开头。

**既有路线及其局限**

- All-in-one 模型（AirNet、PromptIR、MiOIR、DA-CLIP、InstructIR、AutoDIR）：共享网络适配多退化，但修正顺序是隐式的，无法显式控制“先做什么后做什么”。
- 文本规划型智能体（AgenticIR、MAIR、4KAgent、SEAR、TIR-Agent）：显式组合专用工具，但计划生成与解析、候选试跑、IQA 评估带来高延迟；4KAgent 丢弃 81.6% 的工具输出。
- 直接选动作的智能体（RestoreAgent、TIR-Agent、RL-Restore）：能直接输出动作，但监督通常基于单步反馈或偏好排序，没有把“后续操作的影响”写进每个决策的目标分布。
- 测试时搜索（SEAR）：把树搜索留在推理阶段并配记忆库，推理成本仍在，且需要不断增长的记忆。

> **缺口一句话**
>
> 现有修复智能体要么把顺序留成隐式、要么在推理时反复试跑；缺的是一个“一次前向直接给出下一步动作分布”的决策器，并且它的训练目标要能预见后续操作与修复目标的影响。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“决策接口 + 监督信号”这两个环节，而不是改工具本身或改网络结构。理由很直接：工具是冻结的现成专家（23 个来自 4KAgent 工具箱），网络是现成的 Qwen3.5-9B 加 LoRA；真正拖慢系统的是“生成文本—解析—试跑—评估”的循环，真正让决策变差的是“只看单步收益”的监督。把这两处换掉，就能在不新增工具、不训练修复网络的前提下同时改善延迟和顺序选择。

> **改动逻辑**
>
> 把“规划”从推理时搬到训练时：离线用搜索树把每条分支后续能达到的最好分数算出来，作为每个状态上“下一步该选谁”的目标分布；推理时模型只需一次前向读出 24 个选项的 logits 并取 argmax。这样，搜索的成本只付一次（离线），推理时不再试跑候选工具。

> **借力点、代价与适用边界**
>
> 借力点：Jev 的 System One 接口（一次前向在固定选项上出分布）已被 Weng 等人在开源模型上用 LoRA 复现，EditJev 也把它用于图像编辑路由；修复场景的新问题是“每次编辑后都要重新决策，包括是否还能继续”。代价：训练需要成对图像和离线搜索树（约 10,000 张 LSDIR 图、最多 6 步、每节点评估 23 个工具），且搜索是在合成退化上做的有限序列集合；增加新工具需要重新评估它与现有工具的交互。适用边界：工具集固定为 23 个、退化来自 AgenticIR 的八类家族、目标限定为三种预设短语。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

RestoreJev 的核心是把“智能体修复”写成目标条件下的序列决策：状态是 $(x_t, g)$，动作空间是 23 个工具加 Stop，策略是一次前向输出的概率分布。训练时，离线搜索树为每个保留状态提供目标分布；推理时，每步只执行 argmax 选中的工具，把新图像和同一目标再送进模型，直到选到 Stop 或达到 6 次编辑。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 单步决策 | 当前图像 $x_t$、目标短语 $g$、23 个工具名加 Stop 的选项列表 | 24 个选项上的概率分布 $p_\theta(\cdot\mid x_t,g)$，取 argmax 得 $a_t$ |
| 执行 | $a_t$ 与 $x_t$ | 若 $a_t$ 是工具则输出 $a_t(x_t)$；若是 Stop 则返回 $x_t$ |
| 整条轨迹 | 初始图像与目标 | 最多 6 次编辑后的图像 |

**从离线轨迹到一次前向决策**

1. **1. 离线搜索建树**：对每张训练图，用 23 个工具在最多 6 步内展开搜索树；每个节点评估所有有效工具，只扩展“有改进且互不相同”的分支。三种目标共享同一棵树，但分别用各自的评分函数打分。
2. **2. 给每个工具算“分支最好净收益”**：对节点 $n$ 和目标 $g$，工具 $a$ 的收益是：从 $n$ 出发、第一步用 $a$ 的所有已探索路径中，终点分数减去每步操作成本 $c=0.01$ 后的最大值，再减去当前节点分数。这样“当下收益小但后续收益大”的工具也能得到高收益。
3. **3. 构造分组目标分布**：先按八个退化类别加 Stop 分组，用每组内最好工具的收益做 softmax 得到组概率 $q_P$，再在组内按各工具收益分配 $r(a\mid P)$，两者相乘得到目标 $p^\star(a\mid n,g)$。分组是为了防止工具多的类别仅因数量多而占优。
4. **4. 训练单模型**：用 Qwen3.5-9B 加 LoRA（rank 256，可训练参数 820M），在提示中给出图像、目标短语和 24 个选项，读出各选项 token 的 logit 并加槽位偏置，做一次 softmax；用交叉熵拟合目标分布。三种目标共用一个模型，训练时打乱选项顺序。
5. **5. 推理时逐步决策**：每步一次前向得到分布，取 argmax；执行该工具或停止；把更新后的图像与同一目标再次送入，最多 6 次。不生成文本、不试跑候选工具。

**公式**

```text
$G_{g}(n,a)=\max_{\pi\in\Pi(n,a)}\big[S_{g}(x_{n,\pi})-c|\pi|\big]-S_{g}(x_{n})$
```

**白话：**工具 $a$ 在节点 $n$ 的价值，不是它这一步让分数涨了多少，而是“以 $a$ 开头、之后继续用有效工具”的所有已探索路径里，终点分数减去操作成本后的最高值，再减去当前分数。$S_g$ 是目标 $g$ 下的综合分，$c$ 是每次操作的成本，$|\pi|$ 是路径长度。

**公式**

```text
$p^{\star}(a\mid n,g)=q_{P}\,r(a\mid P),\qquad a\in P$
```

**白话：**目标概率分两步算。$q_P$ 是“类别 $P$ 该不该被选”的概率，由该类别里最好工具的收益做 softmax 得到；$r(a\mid P)$ 是“在类别 $P$ 里选哪个工具”的条件概率，由组内各工具收益做 softmax 得到。两者相乘就是工具 $a$ 的目标概率。这样复制一个同类工具不会改变组概率。

> **贯穿例子：一张暗且下雨的图**
>
> 论文图 4a 的例子：当前平衡分 $S_{\mathrm{bal}}(x_0)=0.70$。单步看，去雨把分数提到 1.52，而 Gamma 提亮只到 1.02，似乎该先去雨。但搜索树显示，以 Gamma 开头的分支在去雨后到 2.23，四步后到 2.31。按公式算：Gamma 的收益 $=2.31-0.70-0.04=1.57$，高于两个去雨器的 1.56 和 1.54。于是目标分布把提亮排在第一位。到了 $x_2$ 这个状态，最好的继续操作净收益低于平衡停止阈值 $\delta_{\mathrm{bal}}=0.08$，Stop 排第一；但 $x_2$ 本身被部分扩展过滤器排除在损失之外，只用于给祖先节点贡献收益。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：在 MiO100 的 1,440 张图上评测（A 组 640 张、B 组 400 张、C 组 400 张，分别含两种或三种退化），与六个 all-in-one 模型和五个智能体比较。RestoreJev 用同一个 Qwen3.5-9B 模型服务三种目标，最多 6 次决策，只改目标短语。全参考指标为 PSNR、SSIM、LPIPS；无参考指标为 MANIQA、CLIP-IQA、MUSIQ，且这三个指标不参与训练目标构造。基线分数取自各自论文，AgenticIR 和 4KAgent 在本地运行用于计时和图像对比。

*MiO100 上的关键结果（数字取自论文表 4 与表 5）*

| 方法/模式 | A 组 LPIPS ↓ | B 组 LPIPS ↓ | C 组 LPIPS ↓ | A 组 MUSIQ ↑ | B 组 MUSIQ ↑ | C 组 MUSIQ ↑ | 每图耗时 (s) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TIR-Agent | 0.287 | 0.273 | 0.412 | 63.69 | 65.24 | 56.93 | 未计时 |
| 4KAgent | 0.302 | 0.302 | 0.427 | 63.19 | 62.69 | 55.56 | 123.45 |
| AgenticIR | 0.315 | 0.307 | 0.449 | 56.88 | 57.57 | 48.68 | 30.96 |
| RestoreJev balanced | 0.247 | 0.229 | 0.318 | 69.17 | 70.11 | 69.41 | 2.06 |
| RestoreJev perceptual | 0.260 | 0.242 | 0.328 | 69.95 | 70.30 | 69.54 | 1.67 |
| RestoreJev fidelity | 0.307 | 0.308 | 0.440 | 56.20 | 55.72 | 45.81 | 2.93 |

数字解读：balanced 模式在三组上 LPIPS 都是最低（0.247/0.229/0.318），perceptual 模式在三组上 MANIQA、CLIP-IQA、MUSIQ 都是最高。fidelity 模式在六个 all-in-one 模型报告的所有指标上都更好，并在每组取得最高的 Y 通道 PSNR 和 SSIM；但 RGB PSNR 在 A、B 组仍低于 TIR-Agent（22.07 和 22.80），只在 C 组领先（19.94 对 19.53）。速度方面，预加载模型下 balanced 模式每图 2.06 秒，约为 AgenticIR（30.96 秒）的 15 倍、4KAgent（123.45 秒）的 60 倍；balanced 每图调用 1.75 次工具且全部保留，而 AgenticIR 和 4KAgent 分别从 4.67 和 10.54 次调用中只保留 1.94 次。

> **读数字前先看条件**
>
> 第一，基线分数来自各自论文，不是同一环境重跑；只有计时和部分图像对比是本地跑的。第二，PSNR/SSIM 的通道约定不统一（RGB/YIQ 或 YCbCr Y），论文对 RestoreJev 两种约定都报了分，跨方法比较时要对齐列。第三，速度数字是“模型预加载”且用 gpt-5.6-sol 替代已退役的 GPT-4 规划器；默认逐次加载时 AgenticIR 是 604.2 秒、4KAgent 是 2,111.7 秒。第四，4KAgent 结果用的是 GenMIR_P 配置。第五，计时只在 48 张图上做，不是全部 1,440 张。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“balanced 模式三组 LPIPS 最低、perceptual 模式三个无参考指标最高”的主结论；S2 支持速度对比数字；S3 支持“每步一次前向、只执行选中工具”的机制描述。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **多步监督 vs 单步监督** ｜ 状态：已报告
  - 设置：同一 23 工具、同一停止规则，比较预训练模型、单步分组目标、多步分组目标在 fidelity 目标下的 RGB PSNR
  - 结果：预训练 18.97 dB → 单步分组 20.92 dB → 多步分组 21.42 dB（表 6）
  - 判断：多步监督带来约 0.5 dB 的额外提升，且论文报告在全部九个目标-组比较中多步监督都优于单步监督
- **分组目标 vs 平坦目标** ｜ 状态：已报告
  - 设置：多步监督下比较分组目标与平坦 softmax 目标
  - 结果：联合训练 fidelity PSNR 21.42 vs 21.06 dB；仅 fidelity 训练 21.48 vs 21.15 dB（表 14a）
  - 判断：分组目标在全参考指标上更好；但在仅 fidelity 训练时，平坦目标在三个无参考指标上更高（表 14b）
- **前瞻改变首选动作的比例** ｜ 状态：已报告
  - 设置：在 21,797 个保留的根-目标对上比较单步收益与多步收益的首选动作
  - 结果：41.1% 的对上首选动作改变；单退化 22.8%、双退化 45.8%、三退化 43.4%（表 8）
  - 判断：退化越多，单步判断越容易与多步最优不一致
- **停止阈值敏感性** ｜ 状态：已报告
  - 设置：在 1,440 条 fidelity 轨迹上回放，改变停止边际 $\eta$
  - 结果：$\eta=0.07$ 时平均 RGB PSNR 从 21.42 升到 21.57 dB，低于输入 PSNR 的输出比例从 12.8% 降到 7.6%（表 13）
  - 判断：默认 argmax 停止规则不是最优，存在可调的边际；但论文主结果仍用默认规则
- **动作概率与编辑有效性** ｜ 状态：已报告
  - 设置：按所选工具的概率分组统计“该编辑提升 PSNR”的比例
  - 结果：概率低于 0.2 的工具中 62% 提升 PSNR，概率不低于 0.4 的工具中 95% 提升 PSNR（图 7a）
  - 判断：模型输出的概率与动作质量正相关，可作为置信度信号
- **同工具箱对比（23 工具）** ｜ 状态：已报告
  - 设置：把预加载 4KAgent 限制到 RestoreJev 的 23 个工具，在 48 张图上比较
  - 结果：balanced RestoreJev RGB PSNR 21.63 vs 21.19 dB，LPIPS 0.239 vs 0.276，MUSIQ 73.45 vs 68.21；耗时 66.06 秒 vs 2.06 秒（附录 D）
  - 判断：速度优势不只来自工具集缩小，决策接口本身也贡献了大部分
- **温度校准的消融** ｜ 状态：材料缺失
  - 设置：论文报告在 1,293 个留出状态-目标对上拟合共享温度 $T=1.829$
  - 结果：材料只给出拟合结果，未给出有/无温度校准的对比实验
  - 判断：温度校准对指标的影响在现有材料中无法判断
- **LoRA 秩、学习率等训练超参的消融** ｜ 状态：未报告
  - 设置：材料给出训练配置（rank 256、学习率 $2.5\times10^{-5}$ 等），但未报告超参扫描
  - 结果：材料未提供
  - 判断：无法判断这些超参选择对结果的敏感度

分析：消融的主线很清楚——多步监督是主要增益来源（fidelity 下从 20.92 到 21.42 dB），分组目标在全参考指标上再补一点（21.06 到 21.42 dB），但分组对无参考指标并非一致有利（仅 fidelity 训练时平坦目标 MUSIQ 高 0.63）。停止阈值分析说明默认 argmax 规则偏保守地“多停”还是“少停”取决于边际：$\eta=0.07$ 能同时提高 PSNR 并减少“修坏”的比例，但论文没有把这一改动并入主结果，且该阈值是在 MiO100 上通过留一组交叉验证选出的，存在对评测集调参的嫌疑。动作概率与编辑有效性的相关性（62% vs 95%）是一个有用的观察，但论文没有把它用于推理时的置信度过滤。

**论文自述局限**

- 训练过程需要成对图像，且只在合成退化上探索了有限序列集合。
- 向当前 23 个工具集中添加新工具，需要重新评估它与现有工具的交互。
- 在停止敏感性分析中，fidelity 模式在 $\eta=0.07$ 时平均仍比 oracle 停止低 0.57 dB。
- 未来工作可引入真实退化合成以缩小与真实输入的差距，并让停止决策条件化于编辑历史。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 把智能体修复写成目标条件下的 System One 序列决策：一次前向在 23 个工具加 Stop 上输出分布，每步只执行选中工具，最多 6 次决策。
- 用离线搜索树的分支最好净收益构造目标分布，并分组防止工具多的类别占优；多步监督在 fidelity 下把 RGB PSNR 从 20.92 提到 21.42 dB。
- 在 MiO100 三组上，balanced 模式 LPIPS 最低，perceptual 模式 MANIQA、CLIP-IQA、MUSIQ 最高；预加载下 balanced 每图 2.06 秒，约为 AgenticIR 的 15 倍、4KAgent 的 60 倍。
- 只改目标短语就能改变工具选择、顺序和停止点：fidelity 与 perceptual 在 97.0% 的图像上走不同序列。

**结论成立的条件**

- 工具集固定为 23 个冻结专家（来自 4KAgent 工具箱，覆盖八类退化），不新增工具。
- 退化来自 AgenticIR 的八类家族，评测在 MiO100 的 1,440 张图上，训练搜索用约 10,000 张 LSDIR 图。
- 目标限定为 fidelity、balanced、perceptual 三种预设短语，且三种目标共用一个模型。
- 速度结论依赖“模型预加载”和用 gpt-5.6-sol 替代 GPT-4 规划器；默认逐次加载时基线耗时高得多。
- 质量对比中基线分数取自各自论文，PSNR/SSIM 的通道约定需对齐。

**仍不确定或未覆盖的部分**

- 真实世界退化（非合成）上的表现：论文自述训练只用合成退化，未来工作才考虑真实退化合成。
- 新增工具后的行为：论文自述需要重新评估新工具与现有工具的交互，未给出方法。
- 停止阈值 $\eta=0.07$ 的泛化性：该值在 MiO100 上通过留一组交叉验证选出，未在独立数据上验证。
- 温度校准、LoRA 秩等训练细节的消融：材料未报告。
- 推理时能否利用动作概率做置信度过滤：论文只观察到概率与编辑有效性相关，未做实验。
- 与 TIR-Agent 等直接选动作方法的同环境重跑对比：材料中 TIR-Agent 分数来自其论文，未本地重跑。

> **带走一句话**
>
> RestoreJev 的启示是：把“试错搜索”从推理时搬到训练时，用分支最好净收益而不是单步收益来监督下一步动作，就能让一次前向的决策器在顺序敏感的修复任务上既快又准——前提是工具集固定、退化分布已知、目标用预设短语表达。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** 摘要第 5 句 — “Across all three MiO100 degradation groups, RestoreJev achieves the lowest LPIPS in balanced mode and the highest scores on all three no-reference metrics in perceptual mode among all compared methods.” 支持：主结果：balanced 模式三组 LPIPS 最低、perceptual 模式三个无参考指标最高。
- **[S2]** 摘要第 6 句 — “With models preloaded, balanced RestoreJev delivers end-to-end speedups of about $60\times$ over 4KAgent and $15\times$ over AgenticIR.” 支持：速度对比：预加载下 balanced 模式相对 4KAgent 约 60 倍、相对 AgenticIR 约 15 倍。
- **[S3]** §3.3 第 3 段 — “At each step, the agent executes only the selected tool and reapplies Eq. 1 to the updated image with the goal held fixed.” 支持：推理机制：每步只执行选中工具，并用同一目标对更新后的图像重新决策。
- **[S4]** §3.2 公式 (3) 后第 1 段 — “We credit each tool with the largest net improvement among the sequences that use it next.” 支持：监督构造：工具价值取以其开头的序列中最大净收益，而非单步收益。
- **[S5]** §4.3 多步增益段 — “Under the fidelity goal, RGB PSNR rises from 18.97 dB before fine-tuning to 20.92 dB with immediate supervision and 21.42 dB with multi-step supervision (Tab. 6).” 支持：消融：多步监督相对单步监督带来额外 PSNR 提升。
- **[S6]** §4.3 分组目标段 — “With multi-step supervision, grouping improves fidelity PSNR over flat targets in joint training (21.42 vs. 21.06 dB) and fidelity-only training (21.48 vs. 21.15 dB, Tab. 14a).” 支持：消融：分组目标在全参考指标上优于平坦目标。
- **[S7]** §4.3 动作概率与停止段 — “At $\eta=0.07$ , mean RGB PSNR rises from 21.42 to 21.57 dB and the share of outputs below input PSNR falls from 12.8% to 7.6% (Fig. 7b, Sec. E.2).” 支持：停止阈值敏感性：非默认边际可同时提高 PSNR 并减少修坏比例。
- **[S8]** §5 Limitations and future work — “Our training procedure requires paired images and explores a finite set of sequences on synthetic degradations.” 支持：论文自述局限：需要成对图像、合成退化、有限序列集合。
- **[S9]** §4.2 推理成本段 — “Balanced RestoreJev makes 1.75 calls per image, keeps every result, and runs about $15\times$ faster than AgenticIR (30.96 s) and $60\times$ faster than 4KAgent (123.45 s).” 支持：推理成本：balanced 每图 1.75 次调用且全部保留，速度对比数字。
- **[S10]** §4.2 修复目标影响段 — “Fidelity and perceptual modes follow different sequences on 97.0% of images, including 84.1% of the 270 images where neither uses diffusion.” 支持：目标条件化：只改目标短语就会改变工具序列。

**论文自述局限**

- 训练过程需要成对图像，且只在合成退化上探索了有限序列集合。
- 向当前 23 个工具集中添加新工具，需要重新评估它与现有工具的交互。
- 在停止敏感性分析中，fidelity 模式在 $\eta=0.07$ 时平均仍比 oracle 停止低 0.57 dB。
- 未来工作可引入真实退化合成以缩小与真实输入的差距，并让停止决策条件化于编辑历史。

**建议后续验证**

- 在真实世界退化图像（非合成）上评测 RestoreJev，检验合成退化训练出的策略是否迁移。
- 在独立于 MiO100 的数据集上重新选择停止边际 $\eta$，检验 $\eta=0.07$ 是否过拟合评测集。
- 在同一环境、同一评分器下重跑 TIR-Agent、AgenticIR、4KAgent 与 RestoreJev，消除“基线分数取自各自论文”的偏差。
- 向工具集中加入新工具（如新的去噪器或超分器），检验论文所说的“需要重新评估交互”具体需要多少额外搜索成本。
- 做温度校准与 LoRA 秩的消融，确认这些训练细节对指标的影响。
- 测试推理时用动作概率做置信度过滤（例如低概率时直接停止）能否进一步减少修坏比例。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49100/fig-01.jpg)

*图 1：Figure 2 : Tool selection at inference. (a) Agents such as 4KAgent plan in text, evaluate candidate outputs, and can roll back failed edits. (b) Trained on offline trajectories, RestoreJev predicts a distribution over 23 tools and Stop in one forward pass. It executes only the selected tool (3a) or halts with $x_{t}$ unchanged (3b), with at most six decisions per image. The tool choices, probabilities, and thumbnails are illustrative. Bottom. With models preloaded on one H200, the light blue segment spans all three goals ( $11\text{--}74\times$ faster across goals and baselines, Tabs. 5 and 11 ). ｜ 出处：https://arxiv.org/html/2612.49100v1/fig/img/m_root.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49100/fig-02.jpg)

*图 2：Figure 4 : From restoration trajectories to Jev training examples. (a) We value each tool by the best net gain on its branch. On this dark, rainy image, deraining leads after one step, but brightening first gives the best final balanced score. Green markers denote the retained nodes $n_{0}$ and $n_{1}^{\prime}$ with images $x_{0}$ and $x_{1}^{\prime}$ , respectively. Open gray markers ( $x_{1},x_{2}$ ) denote partially expanded states filtered from the loss ( Eq. 8 ) and used only to compute earlier gains. Scores are rounded and heights are schematic. (b) Grouping prevents similar derainers from outweighing brightening ( Eq. 4 ). (c) Each retained image–goal pair defines a training example with a target distribution over 23 tools and Stop . Only offline scoring uses the clean reference. ｜ 出处：https://arxiv.org/html/2612.49100v1/fig/img/t_y.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49100/fig-03.jpg)

*图 3：Figure 5 : Restored images and tool sequences on MiO100. Each column shows a common image region and a magnified crop. RGB PSNR (dB) is computed on the full image. Steps list retained edits in order. Fidelity and balanced modes stop after the same edit (top) and diverge at the third decision (bottom). ∗ Bicubic upsampling. ｜ 出处：https://arxiv.org/html/2612.49100v1/fig/img/c0_lq_full.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49100/fig-04.jpg)

*图 4：Figure 8 : Balanced targets along two branches of the tree in Fig. 4 . The root (a) and the state after deraining first (b) both teach brightening. At $x_{2}$ (c), Stop ranks first. The partial-expansion filter ( Eq. 8 ) excludes this state from the loss while preserving its contribution to earlier gains. ｜ 出处：https://arxiv.org/html/2612.49100v1/fig/img/t_x0.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49100/fig-05.jpg)

*图 5：Figure 9 : A fidelity trajectory. Each step shows RGB PSNR and the three most probable actions. The top choice shifts from deraining to dehazing and then to Stop . ｜ 出处：https://arxiv.org/html/2612.49100v1/fig/img/t0_s0.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49100/fig-06.jpg)

*图 6：Figure 10 : How the goal changes tool selection. Balanced and perceptual modes reverse the order of RIDCP and OSEDiff (top) or choose different tools before OSEDiff (bottom). Arrows show retained edits. Values give RGB PSNR. Rest. = Restormer, X-Rest. = X-Restormer, DehazeF. = DehazeFormer. ∗ Bicubic upsampling. ｜ 出处：https://arxiv.org/html/2612.49100v1/fig/img/c1_lq_full.jpg*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
