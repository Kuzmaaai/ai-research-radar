# Grounding Video Understanding in 4D Motion Evidence

> 单篇精读 · SINGLE

**核心主张：**冻结4D感知模型提供查询锚定的运动证据，免训练提升VLM运动理解

- 作者：Xuejun Zhang、Jiateng Liu、Jeonghwan Kim、Cheng Qian、Jiarui Yao、Hui Ren、Heng Ji
- 机构：未注明
- 发布时间：2026-12-30
- 来源：arXiv preprint · cs.CV
- 方向：VLM
- 任务：VLM · arXiv cs.CV
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.47136v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

视频理解里最容易被忽略、却最影响决策的一类问题是运动：物体往哪走、在加速还是减速、有没有旋转、离镜头更近还是更远、镜头本身怎么动。论文开篇就指出，尽管VLM在视频描述和问答上进展明显，理解与推理运动仍然困难，限制了它们解释动态场景的能力。这不是一个抽象缺陷：材料附录B举了机器人/具身智能体要判断物体接近还是远离、驾驶或交通监控要区分加速与刹车、体育与技能分析依赖方向/旋转/节奏、辅助视频描述与视频搜索要正确说出什么在动以及镜头怎么动。

论文用具体数字说明这个缺口有多实在：在TOMATO上，五个近期VLM的Baseline准确率落在25.61%到37.60%之间；在ChaChaBench的十二选一镜头运动题上，落在18.67%到35.67%之间。论文图1给了一个贯穿全文的例子：同一个视频里，Baseline把加速的轮子判断成匀速运动；而只要把轮子锚定、跟踪并给出测得的位移作为证据，同一个冻结VLM就能答对。

这篇论文值得读的地方在于它把“运动理解”拆成了一个可操作的工程问题：不是再训一个更大的模型，而是问“几何测量要怎样组织成语言，冻结VLM才用得上”。它给出的答案是免训练框架——用冻结的4D感知模型（L4P）提供点轨迹、深度和相机射线，再由VLM自己做查询锚定，把测量写成显式语句。这个思路对资源有限、需要快速迁移到不同backbone的场景有直接参考价值。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于“视频问答中的运动理解与推理”这条线，具体是给VLM在推理时补充运动证据的免训练方法。它不训练VLM，也不改VLM权重，而是在回答前构造一段结构化的运动证据文本，和原视频、原问题一起交给VLM。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 视频V（32帧采样）、问题q（不含选项）、冻结4D感知模型L4P的预测（点轨迹、深度、相机射线） |
| 中间产物 | 查询锚定的运动证据E_q：每条语句写明对象、时间段、方向与量级 |
| 输出 | VLM对问题的答案（多选题选项或CameraBench的mAP/二分类准确率） |
| 成功标准 | 五个基准上的选项准确率，以及CameraBench的macro AP与pooled binary accuracy |
| 约束 | 免训练；每个backbone自己做查询/对象/时间锚定；所有方法都用32帧 |

任务覆盖三类运动：物体动力学（TOMATO、VLM4D测方向、平移、旋转、速度与频率变化、轨迹模式、透视感知）、事件的时间结构（TVBench测动作计数、时间排序、动作定位）、镜头运动（ChaChaBench、CameraBench测相机自身怎么动）。论文明确说它研究的是视频问答基准上的这一能力，而不是某个独立任务。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

论文把现有做法归成几条路线，并指出它们各自卡在哪。第一条是训练VLM：用运动中心或几何感知的监督去微调。问题是它改变模型、每个backbone都要重训，而且需要额外训练数据。第二条是推理时的视觉提示：在输入帧上画运动线索。问题是它把运动画成轨迹标记，VLM要从图上“读”运动，而不是拿到可推理的测量。第三条是工具式方法：调用外部专家模型做空间推理。第四条是时空锚定：定位查询指的对象或时刻，但不把它们和几何测量关联起来。

**前作路线与局限**

- 训练式方法（运动/几何监督微调，如4DP-QA、MASS）：改模型权重、需训练数据、每个backbone重复训练；论文的SFT基线用约15K样本仍只在TOMATO上到37.40%（Qwen3-VL-8B），低于免训练的40.09%。
- 视觉提示（MaP、MotionSight等）：在帧上叠加点轨迹或运动模糊；MaP在TOMATO上Qwen3-VL-8B为32.61%，且推理更慢（11.24s/题）。
- 工具式方法（调用外部模块）：把空间推理外包给专家模型，但材料未给出与本文框架的直接数值对比。
- 时空锚定（TranSTR、GroundMoRe、Motion-o）：定位查询指的对象或时刻，但不把定位结果与几何测量关联，因此缺少“测了什么、在哪个时间段、方向与量级”的显式依据。
- LLoVi式字幕推理：用分段字幕回答；在TOMATO上Qwen3-VL-8B仅22.71%，且推理超过16s/题。

> **缺口一句话**
>
> 现有方法要么改模型、要么画线索、要么只定位不测量；缺的是把几何测量锚定到查询所指的对象及其时间变化上，并写成VLM能直接推理的显式证据。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文选择改“证据的组织方式”这个环节，而不是改VLM本身或改感知模型。理由在材料里是分层的：第一，运动判断需要跨帧比较（比如判断轮子加速要比较连续时间间隔内走了多远），单帧外观读不出来；第二，几何测量本身有歧义——同一个位移既包含物体运动也包含镜头运动，所以必须保留参考系并分别给出物体运动与相机运动；第三，测量只有绑定到查询所指的对象和时间段才有意义，否则就是场景里一堆无关数字。

> **改动逻辑**
>
> 不改VLM权重、不改4D感知模型，只改“测量→语言”的接口：用VLM自己的查询锚定决定测谁、测哪段、测什么属性，再把测量写成“对象+时间段+方向词+量级”的显式语句。这样冻结VLM拿到的是可推理的依据，而不是要自己从像素里估的量。

> **借力点、代价与适用边界**
>
> 借力点：冻结L4P提供点轨迹/深度/相机射线，VLM自己做查询、对象、时间锚定，无需训练数据和微调，可原样迁移到五个不同backbone。代价：每题推理时间从约0.5s升到2.91–8.17s（Qwen3-VL-8B，单GPU），且依赖VLM的定位框和感知模型预测质量。适用边界：论文实测覆盖五个运动/时间基准和五个VLM；材料明确说证据与视频一起给而非替代视频，且测量不满足可见性/点数/覆盖率/拟合阈值时会被省略。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

方法是一个免训练的三段流水线：先用VLM把查询锚定到对象、时间段和运动属性；再用冻结的4D感知模型跟踪对象上的点并测量物体与相机运动；最后把与查询相关的测量写成显式语句，和原视频、原问题一起交给VLM回答。下面按输入到输出展开。

*输入与输出*

| 阶段 | 输入 | 输出 |
| --- | --- | --- |
| 查询锚定 | 问题q（不含选项）、视频V | 对象名、时间段、运动属性（如轮子、开头、旋转） |
| 对象与时间锚定 | VLM、视频帧 | 对象框（首次定位帧+等间隔后续帧）、时间段起止 |
| 点初始化与跟踪 | 对象框、冻结L4P | 每点每帧的归一化图像位置、相机相对深度、可见性 |
| 运动测量 | 跟踪点、相机射线与深度 | 位移、路径长度、速度、深度比、平面内旋转、相机平移/旋转 |
| 证据构造与回答 | 测量、查询 | 证据E_q；VLM(V,q,E_q)的答案 |

**操作步骤**

1. **查询锚定**：VLM只读问题文本（不含选项），识别查询指的对象、时间指代和所问的运动属性。例如图2中提取出“轮子”“开头”“旋转”。若查询问的是相机本身，则不锚定对象，直接用相机测量。
2. **对象与时间锚定**：VLM在对象可见的一帧预测边界框作为跟踪起点，再在等间隔的后续帧重新定位同一对象；时间指代（如“开头”或描述的事件）解析为时间段，无时间指代则用整段视频。
3. **点初始化与对应**：在每个对象框内按固定内部分数初始化四个空间分离的点，由冻结L4P跨帧跟踪，得到每点的归一化图像位置、相机相对深度和可见性；两帧间共同可见且坐标有限的点构成对应集合C_i(s,t)。
4. **物体与相机运动测量**：用对应点坐标中位数算位移，用相邻帧路径长度除以覆盖时长算速度，用深度比中位数算相对深度变化，用相似变换拟合算平面内旋转与角速度；相机侧由射线和深度恢复相对旋转与平移，按clip保留各自参考系。
5. **证据构造与回答**：按查询的运动属性选择相关测量，写成“对象+时间段+方向词+量级”的语句列表E_q，与视频V、问题q一起交给VLM得到答案。

**公式**

```text
$p_{i}(\alpha,\beta)=\begin{bmatrix}x_{i}+\alpha w_{i}\\ y_{i}+\beta h_{i}\end{bmatrix}$，$\alpha,\beta\in\{0.35,0.65\}$
```

**白话：**对象i的框左上角是(x_i,y_i)，宽高是w_i,h_i（都按图像尺寸归一化）；在框内取0.35和0.65两个内部分数，组合出四个固定内部位置作为跟踪点。四个点的位移描述整体移动，点之间排列的变化支持旋转估计。

**公式**

```text
$d_{i}(s,t)=\operatorname*{median}_{j\in\mathcal{C}_{i}(s,t)}(p_{ij,t}-p_{ij,s})$，$L_{i}(I)=\sum_{t\in\mathcal{T}_{i}(I)}\|d_{i}(t,t+1)\|_{2}$，$v_{i}(I)=\frac{L_{i}(I)}{\sum_{t\in\mathcal{T}_{i}(I)}(\tau_{t+1}-\tau_{t})}$
```

**白话：**d是两帧间各共同可见点位移的逐坐标中位数，水平/垂直分量表示左右/上下；L是相邻帧位移长度之和（路径长度），所以回到原点的物体位移为零但速度非零；v是路径长度除以同一批帧对覆盖的时长，单位是归一化图像坐标每秒。

**公式**

```text
$(\lambda^{*},R^{*},\mathbf{t}^{*})=\argmin_{\lambda,R,\mathbf{t}}\sum_{j\in\mathcal{C}_{i}(s,t)}\|\bar{p}_{ij,t}-\lambda R\bar{p}_{ij,s}-\mathbf{t}\|_{2}^{2}$
```

**白话：**先把归一化坐标做纵横比校正（乘diag(1,H/W)），再拟合一个相似变换：尺度λ、二维旋转R、平移t，使s帧的点变换后尽量接近t帧的点。拟合出的R给出平面内旋转角atan2(R*_21,R*_11)，正角表示顺时针（因为图像坐标向右向下增大）；λ*报告为点间距变化。至少需要三个对应点。

**公式**

```text
$\widetilde{c}_{t}=(R_{t_{0}}^{c})^{\top}(c_{t}-c_{t_{0}})/\bar{D}$，$\widetilde{R}_{t}^{c}=(R_{t_{0}}^{c})^{\top}R_{t}^{c}$
```

**白话：**每个clip以首帧t0为参考，把相机中心位移旋转到首帧坐标系并除以该clip的中位预测深度D̄，得到以场景深度为单位的平移；相对旋转给出相对首帧视角的pan/tilt/roll。每个clip保留自己的参考系和时间戳，不拼成全局轨迹。

**公式**

```text
$E_{q}=[\operatorname{Text}(m)\mid m\in\mathcal{M}_{q}]$，$\hat{a}=\operatorname{VLM}(V,q,E_{q})$
```

**白话：**E_q是查询q所选测量集合M_q中每条测量m的文本语句的有序列表；最终答案由VLM在原始视频V、问题q和证据E_q三者共同输入下给出。

> **贯穿例子：篮球速度模式（材料附录C.2实录）**
>
> 问题问篮球的速度模式。Qwen3-VL-8B的查询锚定提取出对象“篮球”和运动属性“速度模式”。证据写成：Target #1: basketball; anchor sampled frame 0。整段0.00-5.97s：屏幕位移向右66.1%图像宽、向上4.1%高，采样屏幕路径速度11.18%图像/秒；四个局部区间分别为0.00-1.53s速度27.52、1.53-3.07s速度12.07、3.07-4.62s速度3.35、4.62-5.97s速度0.61（单位均为%图像/秒）。Baseline答“速度恒定”；同一个VLM看到这段证据后答“减速”，与参考答案一致。这个例子同时展示了位移与速度、整段与局部区间、方向词与量级如何配合。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置：五个回答backbone（Qwen2.5-VL-7B、Qwen3-VL-4B/8B、InternVL3-14B、MiniCPM-V4.5-8B），冻结L4P做4D感知；每个backbone自己做查询、对象、时间锚定和证据引导回答。五个基准：TOMATO、VLM4D、TVBench、ChaChaBench、CameraBench。所有方法都用32帧。基线：Baseline（直接答）、MaP（自适应选帧+CoTracker3点轨迹叠加）、LLoVi（同backbone做分段字幕再答）、SFT（约15K运动问答与描述样本微调，评估视频排除）。报告多选题选项准确率，CameraBench报告macro AP和pooled binary accuracy。

*主结果（Table 1，Qwen3-VL-8B，百分比）*

| 方法 | ChaCha Acc. | ChaCha mAP | CameraBench Acc. | TOMATO Acc. | TVBench Acc. | VLM4D Acc. |
| --- | --- | --- | --- | --- | --- | --- |
| Baseline | 35.67 | 36.10 | 81.60 | 31.40 | 52.52 | 55.95 |
| MaP | 32.67 | 35.51 | 79.12 | 32.61 | 50.11 | 57.05 |
| LLoVi | 29.33 | 27.39 | 82.05 | 22.71 | 44.08 | 46.81 |
| SFT | 37.17 | 39.03 | 75.58 | 37.40 | 53.11 | 57.65 |
| Ours | 70.00 | 60.99 | 82.75 | 40.09 | 56.05 | 59.91 |

*跨模型平均（摘要报告）*

| 指标 | Baseline | Ours |
| --- | --- | --- |
| TOMATO 准确率（五模型平均） | 31.27% | 40.15% |
| CameraBench macro AP（五模型平均） | 33.70% | 60.21% |

数字解读：在Qwen3-VL-8B上，Ours相对Baseline在TOMATO从31.40%到40.09%、TVBench从52.52%到56.05%、VLM4D从55.95%到59.91%、ChaChaBench从35.67%到70.00%，CameraBench macro AP从36.10%到60.99%。提升最大的是镜头运动（ChaChaBench）和CameraBench mAP，这与证据里显式给出相机平移/旋转方向与量级一致。跨模型看，InternVL3-14B在TOMATO从37.60%到48.65%，MiniCPM-V4.5-8B在VLM4D从49.50%到54.68%。与基线比：Qwen3-VL-8B在TOMATO上MaP为32.61%、LLoVi为22.71%，Ours为40.09%；SFT用了额外训练数据到37.40%（TOMATO）和57.65%（VLM4D），Ours免训练到40.09%和59.91%。论文称Ours在五个backbone、五个基准上均优于Baseline。

> **读数字前先看条件**
>
> 这些数字是在32帧采样、每个backbone自己做锚定、冻结L4P、单GPU条件下得到的；SFT用了约15K额外训练样本并更新参数，而Ours免训练；推理时间Ours为2.91–8.17s/题，Baseline约0.5s，MaP在TOMATO/TVBench为11.24/16.57s，LLoVi超过16s。CameraBench报告的是macro AP与pooled binary accuracy，与多选题准确率不可直接横比。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1支持“Ours在五个backbone、五个基准上均优于Baseline”的总体结论；S2支持跨模型平均的TOMATO与CameraBench提升；S3支持免训练框架在TOMATO/VLM4D上超过使用额外训练数据的SFT。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **证据来源：仅锚定 vs 完整证据** ｜ 状态：已报告
  - 设置：Qwen3-VL-8B，TOMATO全部1,484题；Grounding only保留锚定结果、去掉测量
  - 结果：Grounding only 35.18%，Baseline 31.40%，完整证据40.09%
  - 判断：增益来自测量本身，而非锚定附带的上下文
- **用VLM自写运动描述替代测量** ｜ 状态：已报告
  - 设置：Qwen3-VL-8B，TOMATO；用同一VLM写的运动描述替代测量；另测测量+自写描述
  - 结果：自写描述34.84%，测量+自写描述39.35%，完整证据40.09%
  - 判断：测量提供了VLM从锚定或自描述中得不到的信息
- **去掉量级（No magnitude）** ｜ 状态：已报告
  - 设置：五个backbone，TOMATO全部题；隐藏位移、速度、旋转的量级，保留方向
  - 结果：Qwen3-VL-8B从40.09%降到37.80%；Table 3显示五个backbone均下降
  - 判断：量级是有效成分，方向词单独不够
- **去掉局部区间（No local intervals）** ｜ 状态：已报告
  - 设置：五个backbone，TOMATO全部1,484题；只保留每个对象最长跨度的测量
  - 结果：Qwen3-VL-8B从40.09%降到36.93%；Table 5显示五个backbone同序下降
  - 判断：测量运动在视频内如何变化比标注测量时间更重要
- **去掉时间标签（No time labels）** ｜ 状态：已报告
  - 设置：五个backbone，TOMATO；去掉每条语句的时间标签但保留局部区间
  - 结果：Qwen3-VL-8B从40.09%降到38.48%；去掉两者为36.39%
  - 判断：时间标签有贡献但小于局部区间；两者都去掉接近只去局部区间
- **对象定位扰动（框平移25%/50%）** ｜ 状态：已报告
  - 设置：350道使用对象轨迹测量的TOMATO题；跟踪前把预测框平移25%或50%宽高
  - 结果：从47.14%降到45.71%和43.71%
  - 判断：证据能容忍中等定位误差
- **用固定场景网格点替代对象点** ｜ 状态：已报告
  - 设置：350道对象轨迹题；用固定图像位置的场景网格点替代对象内点
  - 结果：从47.14%降到33.71%；Table 3显示五个backbone均下降
  - 判断：测量必须来自查询所指对象，否则反映的是场景和相机而非对象
- **只在首帧定位对象（Once vs Over time）** ｜ 状态：已报告
  - 设置：Qwen3-VL-8B，TOMATO/TVBench/VLM4D全量；只在首帧定位、后续帧不再定位
  - 结果：TOMATO 40.09→36.52，TVBench 56.05→52.15，VLM4D 59.91→55.45
  - 判断：对象需要随时间持续定位
- **证据表达方式（有符号数值 vs 方向词+量级）** ｜ 状态：已报告
  - 设置：五个backbone，ChaChaBench；相机测量固定，只改写法
  - 结果：Qwen3-VL-8B：有符号数值49.33%，仅方向词32.17%，方向词+量级70.00%；五个backbone同序
  - 判断：方向用词、量级保留时VLM用得最好
- **按题型分解（速度/频率、轨迹形状/趋势、旋转）** ｜ 状态：已报告
  - 设置：Qwen3-VL-8B，TOMATO按题型；分别去掉量级或局部区间
  - 结果：速度/频率题38.10%→24.76%（无量级）/23.33%（无局部区间）；轨迹形状/趋势41.70%→37.22%（无局部区间）/40.36%（无量级）；旋转题变化1–2点
  - 判断：不同证据成分服务不同题型：速度/频率需要量级+局部区间，轨迹形状主要依赖局部区间
- **感知模型替换（L4P换其他4D模型）** ｜ 状态：未报告
  - 设置：材料未报告替换L4P的消融
  - 结果：材料未提供
  - 判断：无法判断对感知模型选择的敏感性
- **锚定模块替换（用外部更强模型做锚定）** ｜ 状态：未报告
  - 设置：材料明确每个VLM自己做锚定、无更强外部模型协助，但未报告替换锚定器的消融
  - 结果：材料未提供
  - 判断：无法判断锚定质量上限对结果的影响

分析段落：消融把“增益从哪来”拆得很清楚。第一层是测量本身：只给锚定结果35.18%、让VLM自己写运动描述34.84%，都远低于完整证据40.09%，说明VLM不是缺上下文而是缺可推理的测量。第二层是测量必须锚定到查询对象：固定场景网格点把350道对象题从47.14%打到33.71%，而框平移25%/50%只降到45.71%/43.71%，说明中等定位误差可容忍、但测错对象是致命的。第三层是时间：持续定位对象（Once→Over time）在三个基准上都掉3–4个点；局部区间比时间标签更重要（36.93% vs 38.48%），且去掉两者接近只去局部区间。第四层是表达：同样的相机测量，方向词+量级70.00%，有符号数值49.33%，仅方向词32.17%，说明“怎么写”和“测什么”同样关键。题型分解进一步显示速度/频率题同时依赖量级与局部区间（38.10%→24.76%/23.33%），轨迹形状题主要依赖局部区间（41.70%→37.22%），旋转题变化较小。

**论文自述局限（材料明确写出的）**

- 证据依赖VLM预测的框和感知模型的预测；论文用三条性质限制其影响：不满足可见性/点数/覆盖率/拟合阈值的测量被省略；中等定位误差可容忍；证据与视频一起给而非替代视频。
- 论文明确把“同一原则扩展到场景布局、物体交互等其他感知输出”留作未来工作，未在本文验证。
- 论文明确其评估范围是视频问答基准上的运动理解，未覆盖机器人/驾驶等下游决策场景的实测。
- 材料未明确列出其他自述局限（如感知模型替换、锚定器替换的敏感性）。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- 免训练框架：用冻结4D感知模型（L4P）提供点轨迹、深度、相机射线，VLM自己做查询/对象/时间锚定，把测量写成显式运动证据。
- 在五个基准、五个VLM上均优于Baseline；跨模型平均TOMATO从31.27%到40.15%，CameraBench macro AP从33.70%到60.21%。
- 在Qwen3-VL-8B上，免训练框架在TOMATO（40.09% vs 37.40%）和VLM4D（59.91% vs 57.65%）上超过使用约15K额外训练数据的SFT。
- 增益依赖测量来源（必须来自查询对象）、时间跟踪（持续定位、局部区间）、以及表达方式（方向词+量级优于有符号数值）。
- 推理时间2.91–8.17s/题，慢于Baseline约0.5s，但在多数基准上快于MaP和LLoVi。

**结论成立的条件**

- 所有方法使用32帧采样；VLM与4D感知模型使用同一批采样帧。
- 每个backbone自己做锚定，无更强外部模型协助；感知模型固定为冻结L4P。
- 证据与原始视频一起输入，而非替代视频；不满足阈值的测量被省略。
- SFT基线使用约15K训练样本并更新参数，Ours免训练；比较在同一backbone内进行。
- 评估限于五个运动/时间基准的视频问答设定。

**仍不确定或未覆盖的部分**

- 材料未报告替换L4P为其他4D感知模型的消融，无法判断对感知模型选择的敏感性。
- 材料未报告替换锚定器（如用更强模型做锚定）的消融。
- 材料给出一个失败案例：证据正确（巴士每段都向右、总位移25.4%图像宽）但VLM仍答“left”，说明证据不保证被采纳；材料未报告失败率统计。
- 论文把扩展到场景布局、物体交互等留作未来工作，未验证。
- 未在机器人、驾驶等下游决策场景实测。

> **带走一句话**
>
> 冻结VLM不是不会运动推理，而是缺一份锚定到查询对象、带方向与量级、覆盖局部时间段的显式测量；把几何测量写成这样的证据，比再训一个模型更轻、更可迁移。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.2 主结果第1段 — “Our framework improves over Baseline for all five backbones on all benchmarks.” 支持：Ours在五个backbone、五个基准上均优于Baseline的总体结论
- **[S2]** 摘要 — “Averaged over these models, accuracy increases from 31.27% to 40.15% on TOMATO, and macro AP on CameraBench increases from 33.70% to 60.21%.” 支持：跨模型平均的TOMATO与CameraBench提升数字
- **[S3]** §4.2 主结果第2段 — “SFT uses additional training data and reaches 37.40% on TOMATO and 57.65% on VLM4D, while our training-free framework reaches 40.09% and 59.91%.” 支持：免训练框架在TOMATO/VLM4D上超过使用额外训练数据的SFT
- **[S4]** §4.3 证据来源第1段 — “Providing only the grounding results without measurements reaches 35.18%, and replacing the measurements with a motion description written by the same VLM reaches 34.84%, compared with 31.40% for Baseline and 40.09% for the full evidence.” 支持：增益来自测量本身而非锚定上下文或VLM自描述
- **[S5]** §4.3 对象定位第1段 — “Shifting the predicted box by 25% or 50% of its width and height before tracking lowers accuracy from 47.14% to 45.71% and 43.71%.” 支持：证据能容忍中等定位误差
- **[S6]** §4.3 对象定位第1段 — “Replacing the object points with points on a fixed scene grid lowers it to 33.71%.” 支持：测量必须来自查询对象，固定场景网格点会大幅掉点
- **[S7]** §4.3 对象定位第2段 — “when it is localized only once and not again at later frames, accuracy on the full TOMATO, TVBench, and VLM4D benchmarks falls from 40.09%, 56.05%, and 59.91% to 36.52%, 52.15%, and 55.45%.” 支持：对象需要随时间持续定位
- **[S8]** §4.3 量级与局部区间第1段 — “hiding the magnitudes of displacement, speed, and rotation while keeping their directions lowers accuracy from 40.09% to 37.80%, and keeping only the longest-span measurement of each object lowers it to 36.93%.” 支持：量级与局部区间都是有效成分
- **[S9]** §4.3 量级与局部区间第2段 — “For Qwen3-VL-8B, removing the local intervals lowers accuracy from 40.09% to 36.93%, whereas removing only the time labels lowers it to 38.48%, and removing both is close to removing the local intervals alone.” 支持：局部区间比时间标签更重要
- **[S10]** §4.3 各证据成分作用第1段 — “Their accuracy falls from 38.10% to 24.76% without magnitudes and to 23.33% without local intervals.” 支持：速度/频率题同时依赖量级与局部区间
- **[S11]** §4.3 证据表达第1段 — “Writing them as signed values with a stated sign convention, instead of direction words with magnitudes, lowers accuracy for every backbone, from 70.00% to 49.33% for Qwen3-VL-8B.” 支持：方向词+量级的表达优于有符号数值
- **[S12]** §4.2 推理成本第1段 — “Our framework takes 4.89 s on TOMATO, 2.91 s on TVBench, and 8.17 s on VLM4D, compared with about 0.5 s for Baseline.” 支持：推理时间代价与Baseline的对比
- **[S13]** 附录C.2 失败案例 — “The evidence supports option A. It states that the bus moves to the right in every interval, by 25.4% of the image width in total. The VLM nevertheless answers C, the same answer that it gives without the evidence.” 支持：证据正确但VLM仍可能不采纳，存在失败案例
- **[S14]** §5 结论 — “Beyond motion, the same principle may extend to other outputs of perception models, such as scene layout and object interactions, which we leave for future work.” 支持：论文自述的扩展方向与未覆盖部分

**论文自述局限**

- 证据依赖VLM预测的框和感知模型的预测；论文用三条性质限制其影响：不满足可见性/点数/覆盖率/拟合阈值的测量被省略；中等定位误差可容忍；证据与视频一起给而非替代视频。
- 论文明确把同一原则扩展到场景布局、物体交互等其他感知输出留作未来工作，未在本文验证。
- 论文明确评估范围是视频问答基准上的运动理解，未覆盖机器人/驾驶等下游决策场景的实测。
- 材料未明确列出其他自述局限（如感知模型替换、锚定器替换的敏感性）。

**建议后续验证**

- 替换冻结L4P为其他4D感知模型（如不同点跟踪器或几何模型），检验框架对感知模型选择的敏感性。
- 替换锚定器（如用更强外部模型做查询/对象/时间锚定），检验锚定质量上限对结果的影响。
- 统计证据正确但VLM未采纳的失败率，并分析失败与题型、证据长度、视觉印象强度的关系。
- 在机器人、驾驶等下游决策场景做端到端验证，检验运动证据是否改变实际决策。
- 验证扩展到场景布局、物体交互等其他感知输出时，同样的“锚定+显式语句”原则是否成立。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47136/fig-01.png)

*图 1：Figure 1: Motion evidence for video understanding. From the same video, the Baseline answers that the wheel moves at constant speed. Our method grounds the queried wheel, tracks it with a frozen 4D perception model, and supplies the measured displacement as motion evidence. With this evidence, the same frozen VLM answers correctly. ｜ 出处：https://arxiv.org/html/2612.47136v1/motion_evidence_teaser.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47136/fig-02.png)

*图 2：Figure 2: Overview of our training-free motion-evidence framework. Query grounding identifies the requested motion property, relevant object, and time span. A pretrained 4D perception model provides camera rays, depth maps, and point tracks. Separate branches measure camera translation and rotation, and object displacement, speed, rotation, and camera-relative depth. Motion evidence construction aligns these measurements with the grounded query, preserving object, time, and reference-frame context while making direction and magnitude explicit. The VLM uses the resulting evidence together with the original video and query. ｜ 出处：https://arxiv.org/html/2612.47136v1/motion_evidence_main.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.47136/fig-03.png)

*图 3：Figure 3: Examples of motion evidence. Each example shows the query, the answer of the Baseline, the motion evidence, and the answer of our framework, using the same VLM. The evidence is abbreviated from the actual input. Frames are ordered from top to bottom, and the points and lines drawn on them visualize the tracked points. ｜ 出处：https://arxiv.org/html/2612.47136v1/motion_evidence_examples_compact.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
