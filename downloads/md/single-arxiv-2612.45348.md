# CodeWorld-Bench: Evaluating Code-to-Video Pipelines from Scene Construction to Video Synthesis

> 单篇精读 · SINGLE

**核心主张：**CodeWorld-Bench 用可编辑场景程序与事件级回放，追踪代码到视频全流程的成败。

- 作者：Yunqiao Yang、Yuhao Liu、Jiale Yuan、Rongjin Guo、Dong Liang、Yanghao Wang、Ka Chun Leung、Yiling Kuang、Hongrui Wang、Rui Liu、Hongsheng Li
- 机构：未注明
- 发布时间：2026-12-29
- 来源：arXiv preprint · cs.CL
- 方向：Agentic AI
- 任务：Agentic AI · arXiv cs.CL
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.45348v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

视频生成器已经能从短提示和参考图合成细节丰富的镜头，但“导演”一个镜头——规定动作何时发生、主体如何交互、相机拍到什么——仍然困难。几个词可以说明哪些动作必须同时发生、什么应触发一次移动，但规划每个主体和相机如何运动以满足这些约束要难得多。

代码到视频（code-to-video）把这项规划交给编码智能体：给定请求和开场图，智能体写一个协调动作与相机的场景程序，渲染器把它变成简化动画（guide），再由视频生成器跟随。问题在于，提供参考动画确实能测试生成器“跟随计划”的能力，但“制定计划”本身就是任务的一部分。如果只给参考动画，就绕过了智能体规划这一环；如果只看最终视频，又分不清错误出在程序、渲染还是合成。

这篇论文值得读的地方在于，它把同一个请求事件沿“程序执行→渲染→视频合成”三段追踪，并允许在参考程序里只改一个事件、保持请求和相机路径不变，从而把“计划错误”和“合成丢失”分开。它回答的不是“哪个视频模型更好看”，而是“整条代码到视频流水线到底在哪一环丢掉了用户要的动作”。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

它属于 agentic AI 与视频生成评测的交叉线：编码智能体作为“世界规划器”，视频生成器作为“渲染执行器”，评测对象是整条流水线而非单一模型。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 自然语言请求 + 开场图像；编码智能体另收 Three.js 场景实现说明（可寻址时钟、注册实体、可查询相机） |
| 中间输出 | 可编辑场景程序；独立回放产生无纹理 guide 与带纹理 guide |
| 最终输出 | 5–15 秒连续镜头视频 |
| 成功标准 | Task（视频对请求的满足度）与 Fidelity（视频对给定 guide 的保真度）分开评估；程序侧另有执行分 W 与投影分 P |
| 规模 | 49 个设定、48 个场景、六个任务族；12 个编码智能体配置、10 个视频生成器 |

成功标准被刻意拆成两层：Task 问“视频是否满足请求”，Fidelity 问“视频是否忠实于供给它的 guide”。这样当 guide 本身有错时，高 Fidelity 反而可能意味着生成器忠实复制了错误——这正是论文后面用单事件编辑去检验的现象。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有评测卡在“跨阶段不可追踪”。视频基准评视觉质量、提示遵循、运动与物理合理性；相机控制与遮挡连续性测试看状态如何随时间演化；TOMATO 发现模型能在单帧识别事件却误解序列。但这些大多只看最终视频，无法回答“如果落地顺序不清楚，是程序写反了、相机角度让两次接触看起来同时，还是生成器丢了 guide 里可见的区别”。

**既有路线及其局限**

- 纯视频基准（VBench、T2V-CompBench 等）：评质量、提示遵循、运动与物理合理性，但不追踪程序执行，无法定位错误阶段。
- 可编程控制（CameraCtrl、MotionCtrl、SceneCraft 等）：用相机路径和物体轨迹直接指定运动，但评测的是控制接口，不是“智能体规划+生成”的端到端流水线。
- 跨阶段评测（VibePrevisBench、PROWBench、ProxyGenBench、PrevisWorld）：分别检查 Blender 场景属性、时间戳引擎事件、guide 结构保持、预览构建与保真；但材料表 1 显示它们缺少“同一事件从状态到 guide 到视频”的显式跨阶段链接，或缺少 Direct 基线，或缺少单事件编辑。
- 并发工作 PrevisWorld 同时评智能体预览与其引导的视频，但材料指出：若接触顺序在 guide 本身就不清楚，评估智能体计划需要来自运行中程序的证据。

> **缺口一句话**
>
> 现有评测要么只看最终视频、要么只看预览，缺少把同一请求事件沿“程序执行→渲染→合成”逐段追踪、并用单事件编辑检验“guide 错误是否被生成器复制”的评测协议。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

为什么改“评测环节”而不是改生成模型？因为论文要回答的是诊断性问题：整条流水线的增益有多少来自规划、多少来自合成，错误在哪一环被引入或被放大。如果只改模型或只改提示，无法把“程序写错”“相机遮挡”“生成器丢细节”分开。把参考程序做成可编辑、可回放的公共计划，就能在同一镜头上比较不同生成器，也能只改一个事件而保持请求和相机路径不变。

> **改动逻辑**
>
> 程序在这里有两个用途：回放提交的程序，得到场景坐标下的接触与运动记录，即使相机遮挡也能判断；编辑参考程序，只改一个事件而保留相机路径，再检验这个改动是否传导到视频。前者把“执行错误”和“可见性不足”分开，后者把“guide 保真”和“任务满足”的冲突显式化。

> **借力点、代价与适用边界**
>
> 借力点是：参考录制+可执行参考程序+统一渲染 guide，让不同生成器在同一计划上可比；事件级 rubric 把“参与者、观察窗口、容差”写清楚。代价是：需要人工构建参考程序与私有检查，评测依赖自动评判器（GPT-6.2/6.3 Astra）且部分判断为 unresolved；单事件编辑只有十个参考程序、四个生成器。适用边界：论文自述聚焦短连续镜头与可观察事件依赖，更长序列和多视角未覆盖。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法可以理解为“一条事件在三段流水线上的追踪协议”。输入是请求和开场图；编码智能体写场景程序，独立回放产生无纹理与带纹理 guide；视频生成器以 guide 为条件合成视频。评测分三处取样：程序回放给执行分 W 与投影分 P，视频对请求给 Task，视频对 guide 给 Fidelity。

*输入与输出一览*

| 阶段 | 输入 | 输出/度量 |
| --- | --- | --- |
| 场景构建 | 请求、开场图、Three.js 实现说明 | 场景程序；回放得 W（状态/几何/运动）与 P（相机在采样时刻看到什么） |
| 固定 guide 生成 | 作者参考程序渲染的 guide | 视频；Task 与 Fidelity（内容/时序） |
| 端到端生成 | 请求+开场图（Direct）或智能体程序渲染的 guide（Agent-guided） | 视频；Task 增益 |
| 单事件编辑 | 改一个事件的参考程序，请求与相机路径不变 | 视频是否复制指定违规 |

**操作步骤**

1. **构建参考程序与录制**：为每个请求写可执行参考程序，渲染带纹理与无纹理 guide；录制展示预期镜头。程序可回放、可编辑单个事件。
2. **定义可观察事件**：每个事件指定参与者、观察窗口与可接受变化；例如门只能在绿灯后打开，分别检查卡片轨迹、信号、门响应与最终状态。
3. **回放程序判执行与投影**：回放提交程序，读取物体与相机变换随时间变化；W 测状态、几何关系与运动，P 按各准则的采样规则看相机在采样时刻显示什么。
4. **评估视频任务与保真**：Task 用请求、开场图与 48 帧等间隔时间戳帧评视频；Fidelity 分内容（对象/关系/顺序/方向）与时序（允许 1/12 秒偏移）。
5. **单事件编辑检验传导**：在十个参考程序里各改一个事件，保持请求、开场图与相机路径不变；用中性问题让评判器判断视频是否出现指定违规。

**公式**

```text
$S_{s}=\frac{\sum_{i\in I_{s}}w_{i}v_{i}}{\sum_{i\in I_{s}}w_{i}}$
```

**白话：**一个设定 s 的得分是适用检查项的加权平均。通过记 v_i=100，失败记 0，无法判定记 50；每项权重为 1，只有视频 Task 里的开场项权重为 1/2。

**公式**

```text
$\mathrm{Overall}_{\rm scene}=0.50\,W+0.30\,P_{\rm task}+0.20\,P_{\rm look}$；$\mathrm{Overall}_{\rm video}=0.70\,\mathrm{Task}+0.20\,F+0.10\,Q$
```

**白话：**场景构建总分把执行分 W 占 50%、投影分 P_task 占 30%、guide 外观分 P_look 占 20%；视频总分把任务分 Task 占 70%、保真度 F 占 20%、视觉质量 Q 占 10%。视频总分只用固定无纹理参考 guide 计算。

> **贯穿例子：门禁请求**
>
> 请求是“刷卡后门才开”。程序回放检查卡片轨迹（2.7–6.7 秒内先靠近、撤回、再更近地靠近）、信号（第一次待机、第二次绿灯）、门响应（绿灯后才开始开）与最终状态（绿灯与开门保持）。若视频里信号在 guide 中 5.71 秒出现、在视频中 6.47 秒出现，0.76 秒延迟超过 1/12 秒容差，时序保真扣分。材料给出的该例：W=100（6/6），P≈83.33（5/6，四项通过两项未决），Task≈81.82（4.5/5.5，相机路径失败且开场半权重）。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：49 个设定、48 个场景、六个任务族；12 个编码智能体配置在 49 设定上构建场景（588 个程序）；9 个智能体的 421 个程序用于端到端合成；6 个生成器支持 Direct，10 个生成器接受视觉 guide。主比较是 Kling v4、Seedance 2.5、Wan 3.0、MiniMax H3 四个生成器，扩展比较加入 LynnReal-Omni 与 Cosmos 3 Super。

*端到端 Task 增益（49 设定，同一批 421 个程序）*

| 生成器 | Direct | 无纹理 Agent guide | 带纹理 Agent guide | 增益 [95% CI] |
| --- | --- | --- | --- | --- |
| Kling v4 | 50.99 | 81.81 | 84.60 | +30.83 [24.45,37.08] |
| Seedance 2.5 | 51.10 | 81.02 | 79.17 | +29.93 [23.88,36.37] |
| Wan 3.0 | 55.00 | 77.17 | 77.84 | +22.17 [16.42,27.83] |
| MiniMax H3 | 47.55 | 66.83 | 67.27 | +19.28 [13.57,25.25] |
| LynnReal-Omni | 46.16 | 69.52 | 67.45 | +23.36 [17.37,29.31] |
| Cosmos 3 Super | 28.93 | 54.39 | 57.09 | +25.45 [17.65,32.62] |
| 主比较四生成器 | 51.16 | 76.71 | 77.22 | +25.55 [21.55,29.60] |
| 全部六生成器 | 46.62 | 71.79 | 72.24 | +25.17 [21.46,28.80] |

数字解读：六个支持 Direct 的生成器平均 Task 从 46.62 升到 71.79，增益 25.17 分，约为无纹理参考 guide 增益（83.6−46.62）的 68%。主比较四生成器在全部 49 设定上增益 +25.55，在 138 个非开场主事件上增益 +30.23。事件完成率（所有主事件都通过）从 7.41% 升到 32.55%，参考 guide 为 45.37%，智能体 guide 的增益约为参考增益的 66%。每个生成器在每个任务族都优于 Direct。

> **读数字前先看条件**
>
> 这些增益是“同一批 421 个智能体程序”下的配对比较，权重按设定等权而非按程序数；95% 区间是整场景配对 bootstrap，条件于已观察到的程序、视频与判断。Task 由 GPT-6.2 Astra 自动评，材料报告与人类在 588 个视频上的增益差为 −0.2 分 [−3.5,3.1]，但自动评判仍有 unresolved 项（记 50 分）。带纹理与无纹理的差仅 0.45 分 [−0.78,1.69]，不能据此说纹理有用。

> **证据：**[证据 S1] [证据 S2] S1 支持“智能体 guide 恢复约三分之二参考增益”的总体结论；S2 支持主比较四生成器在全部设定与非开场事件上的配对增益。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **纹理有无** ｜ 状态：已报告
  - 设置：同一批智能体程序，比较无纹理与带纹理 guide 的 Task
  - 结果：六生成器平均变化 +0.45 分 [−0.78,1.69]；Kling +2.79，Seedance −1.85
  - 判断：纹理对平均 Task 影响很小且方向不一致，不能作为主要增益来源
- **场景动态 vs 相机运动** ｜ 状态：已报告
  - 设置：固定相机路径，比较 Static、Camera-only、Full 三种 guide
  - 结果：恢复场景动态使 LynnReal-Omni +34.95 [23.60,46.53]、MiniMax H3 +26.34 [16.57,35.95]；仅相机运动分别 +1.25 与 +6.90
  - 判断：在相机路径固定时，场景动态是主要增益来源；相机运动单独贡献小
- **几何细节（Coarse/Medium/Fine）** ｜ 状态：已报告
  - 设置：36 个程序、12 设定，固定运动/相机/光照/材质，替换物体盒数
  - 结果：Medium 与 Coarse 各五生成器更高，十个配对区间都含零；Fine 比 Medium 对四个商业生成器 +5.04 [0.87,9.33]
  - 判断：中等几何细节无稳定收益；Fine 的探索性比较混合了几何与外观变化
- **guide 来源（参考 vs 智能体）** ｜ 状态：已报告
  - 设置：39 个匹配场景，九智能体、十生成器
  - 结果：每个生成器参考 guide 平均更高，差距 8.93（LynnReal-Omni）到 27.88（Cosmos 3 Super）
  - 判断：智能体计划与参考计划仍有稳定差距，且生成器对智能体排序高度一致（Kendall 0.920）
- **程序选择（合成前筛选）** ｜ 状态：已报告
  - 设置：四生成器、无纹理 guide，按执行分或组合分选程序
  - 结果：按执行分从 76.71 升到 83.73；仅开场与相机检查 83.11；组合执行/投影/外观 85.52；按其他场景平均 Task 选智能体 86.95
  - 判断：合成前筛选程序能提升 Task，但这是回顾性分析且使用私有检查
- **单事件编辑传导** ｜ 状态：已报告
  - 设置：十个参考程序各改一个事件，请求与相机路径不变，四生成器
  - 结果：编辑 guide 视频中 31/40 检出指定违规，对照 0/40；+77.5 个百分点 [57.5,92.5]
  - 判断：生成器会复制 guide 中的错误，且错误可跨事件类型传导
- **匹配种子复现（LynnReal-Omni）** ｜ 状态：已报告
  - 设置：三个匹配种子，每设定
  - 结果：编辑 guide 22/30 检出违规，对照 5/30；+56.67 个百分点 [26.67,83.33]
  - 判断：单事件编辑效应在匹配种子下复现
- **人类评估一致性** ｜ 状态：已报告
  - 设置：七名外部评估者回答与自动评判相同的四选一问题；五名评估者评 588 个视频
  - 结果：违规票比例从对照 6.8% 升到编辑 71.4%；人类多数在 29/40 编辑视频与 1/40 对照中识别违规；端到端增益人类 +25.4 vs 自动 +25.6
  - 判断：关键发现与人类判断方向一致，但单事件编辑的人类多数检出率低于自动评判的 31/40
- **更长序列与多视角** ｜ 状态：未报告
  - 设置：论文自述未覆盖
  - 结果：材料未报告
  - 判断：适用边界之外，不能推断
- **组件消融（如去掉回放或去掉编辑）** ｜ 状态：不适用
  - 设置：该基准是评测协议，不是可拆组件的模型
  - 结果：不适用
  - 判断：谈不上组件消融；相关分析以 guide 属性与编辑实验替代

分析段落：这些结果把“增益来自哪里”拆得比较清楚。第一，端到端增益主要不是纹理带来的（+0.45 分），而是在相机路径固定时恢复场景动态带来的（+26 到 +35 分）；第二，智能体计划仍比参考计划差 9 到 28 分，说明规划环节还有空间；第三，生成器会忠实复制 guide 的错误（31/40），所以“高保真”不等于“任务正确”，评测必须同时看 Task 与 Fidelity；第四，程序选择能提升 Task，但材料明确这是回顾性分析且用了私有检查，不能直接当作可部署方法。

**论文自述局限**

- 聚焦短连续镜头与可观察事件依赖；更长序列和多视角未覆盖，无法测试物体状态是否跨镜头保持。
- 十个干预只隔离参考程序中的特定错误；智能体程序中的错误可能相互作用，例如错误运动同时把主体移出视野。
- 材料另报告：自动评判存在 unresolved 项；部分分析（guide 属性、错误传导、程序选择）被标为探索性或回顾性。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- CodeWorld-Bench 把同一请求事件沿程序执行、渲染、视频合成三段追踪，并用可编辑参考程序做单事件编辑。
- 六个支持 Direct 的生成器上，无纹理智能体 guide 把平均 Task 提高 25.17 分，约为参考 guide 增益的 68%；事件完成率增益约为 66%。
- 生成器会复制 guide 中的错误：十个单事件编辑中，编辑 guide 视频 31/40 检出指定违规，对照 0/40。
- 在相机路径固定时，恢复场景动态比仅相机运动带来大得多的主事件分提升。

**结论成立的条件**

- 结论基于 49 个设定、48 个场景、六个任务族的短连续镜头，Task 由 GPT-6.2 Astra 自动评，部分项 unresolved 记 50 分。
- 端到端增益是同一批 421 个智能体程序下的配对比较，按设定等权，区间条件于已观察到的程序、视频与判断。
- 单事件编辑结论基于十个参考程序、四个生成器；匹配种子复现只在 LynnReal-Omni 上做了三个种子。
- 纹理与几何细节的结论是探索性的，且 Fine 比较混合了几何与外观变化。

**仍不确定或未覆盖的部分**

- 更长序列、多视角、跨镜头状态保持未测试。
- 智能体程序中的错误相互作用未被单事件编辑覆盖。
- 程序选择提升 Task 是回顾性分析且使用私有检查，未验证为可部署方法。
- 自动评判与人类在单事件违规检出上存在差距（自动 31/40，人类多数 29/40），且部分判断为 unresolved。
- 材料未报告组件级消融（该基准不是可拆组件模型）。

> **带走一句话**
>
> 代码到视频的瓶颈不只在生成器：智能体计划恢复了约三分之二参考增益，而生成器会忠实复制计划里的错误——所以评测必须把程序回放、guide 保真和任务满足分开看。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §6.1 第 1 段 — “Across six generators, mean Task is 46.62 for Direct, 71.79 with untextured agent guides, and 83.6 with untextured reference guides” 支持：智能体 guide 把平均 Task 从 46.62 提到 71.79，参考 guide 为 83.6，支持“恢复约三分之二参考增益”的总体结论。
- **[S2]** §6.1 表 7 — “All 49 settings | 421 | 51.16 | 76.71 | 77.22 | $+25.55\ [21.55,29.60]$ | $+26.06\ [22.31,29.87]$” 支持：主比较四生成器在全部 49 设定上的配对增益 +25.55，带纹理 +26.06。
- **[S3]** §7.2 第 1 段 — “The event evaluator detects the specified violation in 31 of 40 videos generated from edited guides and in none of the 40 controls” 支持：单事件编辑中生成器复制 guide 错误：编辑 guide 31/40 检出违规，对照 0/40。
- **[S4]** §6.2 第 1 段 — “Restoring scene dynamics increases mean primary-event scores by 34.95 points $[23.60,46.53]$ for LynnReal-Omni and 26.34 points $[16.57,35.95]$ for MiniMax H3” 支持：相机路径固定时，恢复场景动态带来 26–35 分的主事件分提升。
- **[S5]** §6.2 第 2 段 — “Adding texture changes mean Task by only 0.45 points across six generators (95% CI $[-0.78,1.69]$ , Table 8).” 支持：纹理对平均 Task 影响很小且区间跨零，不能作为主要增益来源。
- **[S6]** §6.3 第 1 段 — “The mean Task gap ranges from 8.93 points for LynnReal-Omni to 27.88 for Cosmos 3 Super (Table 10).” 支持：智能体 guide 与参考 guide 仍有 8.93–27.88 分的稳定差距。
- **[S7]** §6.4 第 1 段 — “selecting programs by execution score raises mean Task from 76.71 under uniform sampling to 83.73 (Table 52).” 支持：合成前按执行分筛选程序可提升 Task，但材料标明为回顾性分析。
- **[S8]** §7.4 第 2 段 — “With untextured guides from these programs, human evaluators measured a mean Task gain of 25.4 points over Direct. On the same videos, GPT-6.2 Astra measured a gain of 25.6 points (Table 13).” 支持：人类与自动评判在端到端增益上接近（25.4 vs 25.6），支持自动 Task 增益的可信度。
- **[S9]** §8 Limitations — “CodeWorld-Bench focuses on short, continuous shots with observable event dependencies. Longer sequences and multiple viewpoints would allow us to test whether object states persist across shots.” 支持：论文自述局限：聚焦短连续镜头，更长序列与多视角未覆盖。
- **[S10]** §8 Limitations — “The ten interventions isolate specific errors in reference programs. Errors in agent-built programs can interact, as when an incorrect movement also takes the subject out of view.” 支持：论文自述局限：单事件编辑只隔离参考程序错误，智能体程序错误可能相互作用。
- **[S11]** §5.1 第 1 段 — “Of these, 211 (48.8%) satisfy every event. At least one event fails in 104 programs (24.1%), while 117 have unresolved events without a confirmed failure” 支持：场景构建阶段：432 个程序中 48.8% 满足全部事件，24.1% 至少一个事件失败，其余有未决事件。
- **[S12]** §6.1 第 2 段 — “the mean all-event pass rate rises from 7.41% to 32.55% with untextured agent guides and to 45.37% with untextured reference guides” 支持：事件完成率从 7.41% 升到 32.55%，参考 guide 为 45.37%，智能体 guide 增益约为参考的 66%。

**论文自述局限**

- 论文自述：CodeWorld-Bench 聚焦短连续镜头与可观察事件依赖；更长序列和多视角未覆盖，无法测试物体状态是否跨镜头保持。
- 论文自述：十个干预只隔离参考程序中的特定错误；智能体程序中的错误可能相互作用，例如错误运动同时把主体移出视野。
- 材料另报告：自动评判存在 unresolved 项（记 50 分）；guide 属性、错误传导与程序选择等分析被标为探索性或回顾性。

**建议后续验证**

- 在更长序列与多视角设定上复现事件级追踪协议，检验物体状态跨镜头保持与错误定位是否仍成立。
- 用更多参考程序与更多生成器扩展单事件编辑，检验“生成器复制 guide 错误”的传导率是否稳定，并覆盖智能体程序中的交互错误。
- 将程序选择（执行分/组合分/跨场景智能体排序）从回顾性分析转为前瞻性实验，验证在不使用私有检查时是否仍能提升 Task。
- 在更多生成器与更多种子上复现匹配种子实验，并报告自动评判与人类在单事件违规检出上的差距来源。
- 检验自适应细节层次（LOD）是否在保持事件完成与 guide 保真的同时降低编码时间与 token 消耗（论文仅作为未来方向提出）。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45348/fig-01.jpg)

*图 1：Figure 2 : Holding a pose as the camera moves. With only the request and opening image (Direct), Kling v4 misses the midair hold. Given an animation from our reference program (Ref. guide), the same generator preserves the hold (Guided). The order in which the athlete’s feet touch down remains unclear in the generated video. ｜ 出处：https://arxiv.org/html/2612.45348v1/cw075-klingdirect-032.jpg*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45348/fig-02.png)

*图 2：Figure 4 : Event-level evaluation of an access request. The dashed path denotes Direct generation. The card trajectory satisfies execution, projection, and video Task criteria but differs from the guide supplied to Wan. At 6 s the signal is green only in the guide. The four displayed events illustrate how content and timing can diverge. With the opening and camera path included, $W=100$ (6/6), $P\approx 83.33$ (5/6 from four passes and two unresolved), and Task $\approx 81.82$ (4.5/5.5, with a failed camera path and half weight for the opening). ｜ 出处：https://arxiv.org/html/2612.45348v1/cw057-pipeline-paper.png*

![（Uncaptioned image）](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45348/fig-03.png)

*图 3：Table 4 : Scene construction by coding agent. The overall score $C$ combines execution (50%), projection (30%), and mean guide appearance (20%). Bold and underline mark the two highest distinct scores per metric. ｜ 出处：https://arxiv.org/html/2612.45348v1/cw035-gpt.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45348/fig-04.png)

*图 4：Figure 5 : Scene construction across all 12 coding agents. Each panel pairs the supplied opening image with the first textured frame rendered from each program. Agents appear in the order of Table 4 , read from left to right across the two rows. ｜ 出处：https://arxiv.org/html/2612.45348v1/cw061-agents2-main.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45348/fig-05.png)

*图 5：Figure 6 : Selective edits under common guidance. Each panel shows the opening image, an untextured guide from a human-authored program and the outputs of ten video generators. The guide and outputs are aligned to the indicated time. ｜ 出处：https://arxiv.org/html/2612.45348v1/cw067-video1-main.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.45348/fig-06.png)

*图 6：Figure 8: Synchronized lighting under a shared power failure. At 8 s, the left (1) and rear (2) buildings must lose power together while the front building (3) remains lit. The three generators receive the same untextured reference guide. The frames illustrate the second outage within the full 2.5–9 s assessment window (frames 188, 192, and 196 at 24 Hz, or 235, 240, and 245 at 30 Hz for Wan). ｜ 出处：https://arxiv.org/html/2612.45348v1/cw020-guide-188.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
