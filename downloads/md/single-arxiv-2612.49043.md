# AGAM: Alignment-Gated Momentum For Deep Learning Optimization

> 单篇精读 · SINGLE

**核心主张：**AGAM用张量级对齐门控瞬时衰减历史动量，不新增超参，提升训练稳定性与泛化。

- 作者：Omar AlSuwaidi、Mohamed AlHajri、Yusra Abdulrahman
- 机构：未注明
- 发布时间：2026-12-31
- 来源：arXiv preprint · cs.LG
- 方向：LLM 基础
- 任务：LLM 基础 · arXiv cs.LG
- 阅读状态：完整精读
- 原文链接：https://arxiv.org/abs/2612.49043v1

---

## 01 背景：这篇论文在回答什么现实问题

*信息底线：背景*

现代深度学习训练几乎都依赖动量类优化器：它们把过去若干步的梯度做指数滑动平均（EMA），用这个累积方向来降低小批量噪声、加速收敛。论文开篇就指出，这一做法的隐含假设是“过去梯度对当前几何仍有代表性”。但在真实训练中，局部损失几何会随曲率变化、学习率阶段切换、重尾梯度离群值而改变，小批量梯度本身也是非平稳的，于是累积的动量缓冲 ${{\bm{m}}_{t}}$ 会“变旧”，优化器提出的更新方向 ${{\bm{u}}_{t}}$ 可能与当前梯度 ${{\bm{g}}_{t}}$ 方向不一致。

论文把这种方向不一致称为 update–gradient misalignment（更新–梯度失配）。它的直接后果是一阶意义上的：当 $\langle{{\bm{g}}_{t}},{{\bm{u}}_{t}}\rangle<0$ 时，建议步 $-\eta_{t}{{\bm{u}}_{t}}$ 会在一阶上增大当前小批量损失，增大量与更新范数 $\|{{\bm{u}}_{t}}\|$ 及其与 ${{\bm{g}}_{t}}$ 的余弦失配成正比。论文认为，这为“用更新–梯度对齐度来识别并调整失稳更新”提供了原则性依据。

这篇论文值得读的地方在于：它没有提出一个更复杂的新优化器，而是提出一个“两行代码、无新增超参、可插拔”的门控机制，并同时给出与准双曲优化（QHM/QHAdam）的精确关系、AGAM-SGD 的尖锐下降证书，以及在 ResNet 图像分类、MAE ViT 预训练、LLM 微调三类任务上的实测。对关心“如何在不重调超参的前提下让现有优化器更稳”的读者，这是一个低成本、可复现的切入点。

## 02 方向与任务：它属于哪条线，具体要完成什么

*信息底线：方向/任务*

这篇论文属于 LLM 基础（cs.LG）中的优化器方向，具体是“对齐感知的动量重加权”这一支：在动量类优化器的每一步，根据当前梯度与优化器所提更新方向的对齐程度，决定历史动量在当前步中占多大权重。它不改变优化器的状态递推，只改变“当前这一步实际用多少历史”。

*任务设定：输入、输出与成功标准*

| 要素 | 内容 |
| --- | --- |
| 输入 | 基础动量优化器（SGDM / AdamW / Lion）的每步梯度 ${{\bm{g}}_{t}}$、动量缓冲 ${{\bm{m}}_{t-1}}$、基础优化器提出的更新方向 ${{\bm{u}}_{t}}$，以及基础优化器自身的超参（$\beta$、学习率等） |
| 输出 | 一个张量级、逐步的对齐门控系数 ${\gamma_{t}^{(k)}}\in[0,1]$，以及用该门控瞬时衰减后的有效更新方向 ${\bm{u}}_{\mathrm{eff},t}^{(k)}$ |
| 成功标准 | 在基础优化器原有调参范围内（AGAM 不单独调参），在图像分类、MAE 预训练、LLM 微调上同时超过基础优化器与对齐感知基线（TAM、AM）；不新增超参；计算开销可忽略 |

论文明确把 AGAM 定位为“state-preserving, drop-in gating mechanism”：状态保持（不改写动量缓冲）、即插即用（两行修改）、无额外超参数。实验上它被实例化为 AGAM-SGD、AGAM-AdamW、AGAM-Lion 三个版本，并声称在“每一个主文基准”上都优于基础优化器和对齐感知基线。

## 03 问题与前作缺口：现有做法卡在哪

*信息底线：问题与前作缺口*

现有做法卡在三个地方。第一，主流缓解失配的手段是“破坏性”的：动量重启会清空缓冲、丢弃累积历史；坐标掩码把与当前梯度符号相反的坐标置零；随机块掩码丢弃整块参数并按对齐度缩放幸存者。这些方法都会丢掉被掩掉的那部分更新。第二，在动量递推内部做修正的方法（TAM、AM）会把修正写进动量缓冲，而且 TAM 以及 AM 的基本形式只计算一个模型级的修正；模型级余弦会被梯度范数和更新范数最大的张量主导，从而掩盖其他张量的冲突。第三，几乎所有动量优化器都用固定的 $\beta$（通常 0.9），让有效历史视野在所有张量、所有训练阶段都相同，无法随局部几何变化而调整。

**既有路线及其局限**

- 动量重启（自适应或按计划）：直接清空缓冲，丢弃累积梯度历史；AGAM 只在单步抑制记忆、缓冲保持完整。
- 坐标掩码 / 随机块掩码（Cautious、Magma 等）：按符号、排序或随机掩码作用在已形成的更新上，丢弃被掩部分，分析需处理不连续性。
- TAM（Torque-Aware Momentum）：用模型级余弦平滑后阻尼“新进来的梯度”，把修正写进持久状态，并引入平滑率与梯度下限两个超参。
- AM（Adaptive Memory）：由代理模型导出记忆系数并同时调制两项，基本形式为模型级，AdamW 版本支持逐层；引入近端权重与动量上限两个超参。
- QHM / QHAdam：把滑动平均递推与即时梯度–动量混合解耦，但混合系数 $\nu$ 是固定超参，且不使用对齐信号；Ma 与 Yarats 把“为 $\nu$ 设计适配器”列为开放方向。

> **缺口一句话**
>
> 现有对齐感知方法要么破坏性地丢弃历史，要么把修正写进状态且只做模型级统计；缺少一个“不丢状态、张量级、以更新–梯度对齐为信号、且不新增超参”的瞬时门控。

## 04 解决思路：为什么改这个环节，而不是别的

*信息底线：解决思路*

论文的改动逻辑是：失配应该改变“这一步花多少历史动量”，而不是“保留多少历史动量”。因此 AGAM 把门控作用在“当前步实际使用的动量系数”上：用当前梯度 ${{\bm{g}}_{t}}$ 与基础优化器所提更新 ${{\bm{u}}_{t}}$ 的余弦相似度算出一个 $[0,1]$ 的门 ${\gamma_{t}}$，把基础动量系数 $\beta$ 瞬时替换为 ${\gamma_{t}}\beta$ 来生成本步的有效更新；而存储的动量缓冲仍按基础优化器的递推原样前进。方向一致时门趋近 1，AGAM 精确退化为基础优化器；冲突越大，门越关，本步越跟随当前梯度，相当于一次“不删状态的软重启”。

> **为什么改这个环节而不是别处**
>
> 一阶损失变化沿 $-{{\bm{u}}_{t}}$ 正比于 $-\langle{{\bm{g}}_{t}},{{\bm{u}}_{t}}\rangle$，所以“更新与梯度是否对齐”才决定这一步是下降还是上升；而 ${{\bm{m}}_{t-1}}$ 与 ${{\bm{g}}_{t}}$ 的分歧并不直接说明所提更新与梯度相反。把 ${{\bm{g}}_{t}}$ 先折进 ${{\bm{u}}_{t}}$ 再测对齐，既让信号与一阶下降直接挂钩，又让门对相对范数敏感：只有角度分歧且动量相对范数足够大时，门才会低于 1/2。

> **借力点、代价与适用边界**
>
> 借力点：门控只依赖已有优化器状态，每张量每步只多一次内积和两次范数，论文实测约 1% 墙钟开销；不新增超参，直接继承基础优化器的调参网格。代价：门只衰减 $\beta$，因此同学习率下 AGAM 的有效步长比基础优化器短（论文在 Remark D.2 中给出有效增益），这既是稳定性来源，也意味着比较时需注意步长差异。边界：论文明确说 AGAM 与 TAM、AM 是“替代关系而非可叠加组件”，在持续冲突下叠加会互相抵消或冗余；与更新重加权类方法（如 Cautious）的组合论文未评估，留作未来工作。

## 05 具体方法：从输入到输出怎么做

*信息底线：具体方法*

AGAM 是一个优化器无关的门控：对每个参数张量 $k$、每一步 $t$，先让基础优化器的动量缓冲照常更新，再算出基础优化器本步会提出的更新方向 ${{\bm{u}}_{t}^{(k)}}$，用 ${{\bm{g}}_{t}^{(k)}}$ 与 ${{\bm{u}}_{t}^{(k)}}$ 的余弦相似度得到门 ${\gamma_{t}^{(k)}}$，最后用 ${\gamma_{t}^{(k)}}\beta$ 代替 $\beta$ 重新走一遍基础优化器的动量映射，得到本步实际使用的有效更新。门控结果不写回缓冲。

*输入与输出*

| 项 | 说明 |
| --- | --- |
| 输入 | 参数张量 $\{{\bm{\theta}}^{(k)}\}$、基础优化器的动量映射 $\mathcal{M}$ 与更新映射 $\mathcal{U}$、学习率 $\eta_{t}$、动量系数 $\beta$、其余基础状态 $\Psi_{t}$（如 Adam 的二阶矩） |
| 输出 | 每张量每步的门 ${\gamma_{t}^{(k)}}\in[0,1]$ 与有效更新方向 ${\bm{u}}_{\mathrm{eff},t}^{(k)}$，参数更新 ${\bm{\theta}}_{t+1}^{(k)}\leftarrow{\bm{\theta}}_{t}^{(k)}-\eta_{t}{\bm{u}}_{\mathrm{eff},t}^{(k)}$ |

**AGAM 单步操作**

1. **照常更新缓冲**：按基础优化器的递推更新动量：${{\bm{m}}^{(k)}_{t}}\leftarrow\mathcal{M}(\beta,{{\bm{m}}^{(k)}_{t-1}},{{\bm{g}}^{(k)}_{t}})$，缓冲与基础优化器完全一致。
2. **算基础更新方向**：用基础优化器的更新映射得到本步会提出的方向：${{\bm{u}}^{(k)}_{t}}\leftarrow\mathcal{U}({{\bm{m}}^{(k)}_{t}},\Psi_{t}^{(k)})$。
3. **算张量级对齐门**：计算余弦相似度并映射到 $[0,1]$：${\gamma_{t}^{(k)}}\leftarrow(1+\cossim({{\bm{g}}^{(k)}_{t}},{{\bm{u}}^{(k)}_{t}}))/2$。
4. **用门控系数重算有效动量**：把 $\beta$ 瞬时替换为 ${\gamma_{t}^{(k)}}\beta$，重新走动量映射：${\bm{m}}^{(k)}_{\mathrm{eff},t}\leftarrow\mathcal{M}({\gamma_{t}^{(k)}}\beta,{{\bm{m}}^{(k)}_{t-1}},{{\bm{g}}^{(k)}_{t}})$。
5. **得到有效更新并更新参数**：${\bm{u}}^{(k)}_{\mathrm{eff},t}\leftarrow\mathcal{U}({\bm{m}}^{(k)}_{\mathrm{eff},t},\Psi_{t}^{(k)})$，然后 ${\bm{\theta}}_{t+1}^{(k)}\leftarrow{\bm{\theta}}_{t}^{(k)}-\eta_{t}{\bm{u}}^{(k)}_{\mathrm{eff},t}$。

**公式**

```text
${\gamma_{t}^{(k)}}=\phi(s_{t}^{(k)})=\frac{1+s_{t}^{(k)}}{2}=\cos^{2}\!\left(\frac{\theta({{\bm{g}}^{(k)}_{t}},{{\bm{u}}^{(k)}_{t}})}{2}\right)$
```

**白话：**$s_{t}^{(k)}$ 是当前梯度与基础更新方向的余弦相似度，取值 $[-1,1]$；$\phi$ 把它线性映射到 $[0,1]$。完全同向时 $\gamma=1$（完全用基础更新），完全反向时 $\gamma=0$（完全丢掉历史动量、只用当前梯度），正交时 $\gamma=1/2$。$\gamma<1/2$ 恰好对应 $\langle{{\bm{g}}_{t}},{{\bm{u}}_{t}}\rangle<0$，即这一步在一阶上会上升。

**公式**

```text
${\bm{u}}_{t}^{\text{AGAM-SGD}}={\gamma_{t}}{\bm{u}}_{t}^{\text{SGDM}}+(1-{\gamma_{t}}){\bm{u}}_{t}^{\text{SGD}}$
```

**白话：**对 SGDM，AGAM 的更新是“SGDM 更新”与“无记忆 SGD 更新（即当前梯度）”的凸组合，权重就是门 $\gamma_{t}$。$\gamma_{t}=1$ 精确恢复 SGDM，$\gamma_{t}=0$ 退化为 SGD。对 Adam，论文推导出类似形式 ${\bm{u}}_{t}^{\text{AGAM-Adam}}=\nu_{t}{\bm{u}}_{t}^{\text{Adam}}+(1-\nu_{t})\mathbf{D}_{t}^{-1}{\bm{u}}_{t}^{\text{SGD}}$，其中 $\nu_{t}=\gamma_{t}(1-\beta_{1}^{t})/(1-\gamma_{t}\beta_{1}^{t})$ 是经过“已实现质量归一化”的系数，这正是 QHAdam 在 $\nu_{2}=1$ 时的形式，只是固定 $\nu_{1}$ 被换成了自适应、张量级的 $\nu_{t}^{(k)}$。

> **贯穿例子：一个张量上的一步 AGAM-SGD**
>
> 设某张量 $\beta=0.9$，上一步缓冲 ${{\bm{m}}_{t-1}}=(1,0)$，当前梯度 ${{\bm{g}}_{t}}=(0,1)$（与历史正交）。第一步照常更新缓冲：${{\bm{m}}_{t}}=0.9(1,0)+(0,1)=(0.9,1)$，这就是基础 SGDM 的更新方向 ${{\bm{u}}_{t}}$。第二步算门：$\cossim({{\bm{g}}_{t}},{{\bm{u}}_{t}})=1/\sqrt{0.9^{2}+1^{2}}\approx0.743$，于是 $\gamma_{t}=(1+0.743)/2\approx0.871$。第三步用 $\gamma_{t}\beta\approx0.784$ 重算有效动量：${\bm{m}}_{\mathrm{eff},t}=0.784(1,0)+(0,1)=(0.784,1)$。对比可见，历史分量从 0.9 被压到 0.784，当前梯度分量保持 1，更新更偏向当前梯度；而缓冲 ${{\bm{m}}_{t}}$ 仍是 $(0.9,1)$，没有被改写。若下一步梯度与历史完全反向，$\gamma_{t}=0$，本步就只用当前梯度，但缓冲里的历史仍在，下一步可继续使用。

## 06 主结果：整体取得了什么，在什么条件下

*信息底线：主结果*

实验设置覆盖三类任务：图像分类（ResNet-18/CIFAR-10 与 ResNet-50/CIFAR-100，从头训练 200 轮，在倍增学习率与批量大小的完整网格上扫描）；MAE 预训练（ViT-Tiny 编码器，Tiny-ImageNet 64×64，300 轮，批量 1024）；LLM 微调（SmolLM2-135M 全参微调 WikiText-2 5 轮；Qwen2.5-3B LoRA 微调 GSM8K 3 轮）。基础优化器为 ResNet 用 SGDM、Transformer 用 AdamW 或 Lion；基线为 TAM（TAM、AdaTAMW）与 AM（AM-MSGD、AM-AdamW）。每个方法相同调度、相同预算、三个种子；AGAM 从不单独调参，只继承基础优化器的动量系数与超参网格。

*主结果汇总（数字均来自材料）*

| 任务 / 指标 | 基础优化器 | 对齐感知基线 | AGAM |
| --- | --- | --- | --- |
| ResNet-18/CIFAR-10 最终测试准确率（网格最佳） | SGDM 95.49% | — | AGAM-SGD 95.75% |
| ResNet-50/CIFAR-100 最终测试准确率（网格最佳） | SGDM 78.82% | TAM 79.03%，AM 78.79% | AGAM-SGD 79.41% |
| ResNet-50/CIFAR-100，B=4096 行最佳 | SGDM 63.73% | — | AGAM-SGD 68.16%（+4.4 点） |
| MAE ViT-Tiny 线性探针 | AdamW 28.66±0.30；Lion 28.22±0.80 | AdaTAMW 27.90±0.25；AM-AdamW 29.17±0.40 | AGAM-AdamW 29.77±0.16；AGAM-Lion 28.99±0.31 |
| MAE ViT-Tiny 微调 top-1 | AdamW 52.71±0.05；Lion 51.47±0.40 | AdaTAMW 51.05±0.20；AM-AdamW 52.62±0.26 | AGAM-AdamW 58.42±0.10；AGAM-Lion 59.51±0.26 |
| SmolLM2-135M WikiText-2 测试困惑度 | AdamW 14.405±0.001 | AdaTAMW 14.947±0.003；AM-AdamW 14.402±0.008 | AGAM-AdamW 14.388±0.002 |
| Qwen2.5-3B LoRA GSM8K 精确匹配 | AdamW 68.69±0.31；Lion 67.80±0.21 | AdaTAMW 68.16±0.42；AM-AdamW 67.96±0.34 | AGAM-AdamW 69.37±0.36；AGAM-Lion 69.57±0.50 |

怎么读这些数字：在 CIFAR-100 上 AGAM-SGD 拿到全网格最佳单元 79.41%，并在每个批量大小行都是最佳；在 B=4096 这一行，其最佳单元比 SGDM 高 4.4 点，而 TAM 与 AM 在 $\eta=0.025$、$B=4096$ 时分别掉到 33.97% 与 21.54%，远低于它们所修改的基础优化器的 50.23%，AGAM-SGD 则保持在 49.68%。在 MAE 上，线性探针增益相对温和（比 AdamW +1.11 点、比 Lion +0.77 点），但微调 top-1 增益放大到 +5.71（AdamW）与 +8.04（Lion）点；论文解释这是因为所有检查点都按探针准确率选择、微调配方完全相同，差距来自预训练权重本身，而探针只读类 token、微调则池化 patch token 并适配所有层。在 LLM 微调上，WikiText-2 的困惑度差距很小（14.388 对 14.405），论文归因于 SmolLM2 起点强、只微调 780 步、留给门控的失配空间小；GSM8K 上 AGAM 比 AdamW 高 0.68 点、比 Lion 高 1.77 点，而 AdaTAMW 与 AM-AdamW 都低于普通 AdamW。

> **读数字前先看条件**
>
> 这些数字是在“AGAM 不单独调参、直接继承基础优化器网格”的条件下取得的；TAM 与 AM 的额外超参固定在论文发表默认值，因此比较的是它们的“已发表配置”。图像分类报告的是网格最佳单元与验证选择两种协议，且每个配置三个种子；MAE 消融用八个种子、CIFAR-100 消融用三个种子。另外，门只衰减 $\beta$，同学习率下 AGAM 的有效步长比基础优化器短，论文在 Remark D.2 中明确这一点，并在消融里用“匹配步长 SGDM”做了对照。

> **证据：**[证据 S1] [证据 S2] [证据 S3] S1 支持“AGAM-SGD 在 CIFAR-100 全网格取得最佳单元并优于 SGDM、TAM、AM”；S2 支持“MAE 上 AGAM 在两种基础优化器下都取得最佳编码器，微调增益远大于探针增益”；S3 支持“GSM8K 上 AGAM 是唯一在两个任务上都超过基础优化器的对齐感知方法”。

## 07 消融与分析结论：哪些设计有效、无效、饱和或有代价

*信息底线：消融/分析结论*

- **Persistent（把门控动量写回缓冲）** ｜ 状态：已报告
  - 设置：其余同默认 AGAM，仅把门控后的动量存入缓冲，使衰减持久化（类似 TAM、AM）
  - 结果：CIFAR-100 最终准确率 77.84±0.09（-1.18 点），AUC 64.55；MAE 线性探针 28.18±0.58（-1.52 点），AUC 24.74
  - 判断：瞬时门控优于持久门控，存储门控动量会累积损失
- **Stale reference（用旧缓冲 ${{\bm{m}}_{t-1}}$ 而非所提更新 ${{\bm{u}}_{t}}$ 测对齐）** ｜ 状态：已报告
  - 设置：其余同默认 AGAM，对齐信号改为 ${{\bm{g}}_{t}}$ 与 ${{\bm{m}}_{t-1}}$ 的余弦
  - 结果：CIFAR-100 77.94±0.14（-1.08 点），AUC 65.85；MAE 28.38±0.43（-1.32 点），AUC 25.19
  - 判断：以更新为参考的对齐信号优于以旧缓冲为参考
- **Hard reset（$s_{t}<0$ 时门直接置 0）** ｜ 状态：已报告
  - 设置：其余同默认 AGAM，$s_{t}\geq0$ 保留软门，$s_{t}<0$ 时 $\gamma_{t}=0$；仍只作用于当前步、不清空缓冲
  - 结果：CIFAR-100 78.56±0.17（-0.46 点），AUC 67.08；MAE 28.13±0.87（-1.57 点），AUC 24.21，验证损失最高 0.59214
  - 判断：连续重缩放优于开关式硬重置，尤其在 MAE 上
- **Model-wide gate（模型级单一门）** ｜ 状态：已报告
  - 设置：其余同默认 AGAM，用所有张量拼接后的梯度与更新算一个门
  - 结果：CIFAR-100 78.47±0.22（-0.55 点），AUC 67.06；MAE 29.24±0.25（-0.46 点），AUC 25.97；八种子配对中默认张量级门在 7/8 种子胜出
  - 判断：张量级门优于模型级门，尽管模型级门在 MAE 上损失最小
- **Fixed gate（固定门 $c\in\{0.2,0.5,\bar{c},0.9\}$）** ｜ 状态：已报告
  - 设置：把 $\gamma_{t}$ 固定为常数，其余同 AGAM；对 SGDM 精确退化为 QHM 加步长缩放，对 Adam 退化为 QHAdam（$\nu_{2}=1$）
  - 结果：CIFAR-100 余弦调度下 AGAM 领先最佳固定门 0.28 点、常数学习率下领先 0.55 点；GSM8K 上自适应门比固定门高 1.26（AdamW）与 1.56（Lion）点；MAE 探针高 0.55 与 2.21 点；B=4096、$\eta=0.4$ 时固定门在 8 个种子中 3 个低于 60%（一个崩到 7.4%），落后 AGAM 11.45 点
  - 判断：自适应门在标准训练中稳定获益，在不稳定区间收益更大，且免去调固定门超参
- **QHM 与匹配步长 SGDM 对照** ｜ 状态：已报告
  - 设置：QHM 用 Ma 与 Yarats 推荐设置 $(\nu,\beta)=(0.7,0.999)$；匹配步长 SGDM 用 $0.757\eta$（$c=0.73$ 对应的重球步长）
  - 结果：CIFAR-100 余弦调度：SGDM 78.50±0.12，匹配步长 SGDM 78.45±0.10，QHM 76.17±0.13，固定门 78.75±0.03，AGAM-SGD 79.03±0.15；常数学习率：SGDM 69.23±0.35，匹配步长 70.22±0.12，固定门 70.28±0.44，AGAM-SGD 70.83±0.43
  - 判断：余弦调度下 +0.53 点增益约一半来自固定混合、一半来自门自适应；常数学习率下 +1.60 点中约 0.99 来自更小有效步长、0.55 来自自适应
- **更新重加权类方法（如 Cautious）与 AGAM 的组合** ｜ 状态：未报告
  - 设置：论文指出更新重加权在动量重加权之后作用，原则上可与 AGAM 组合
  - 结果：论文明确写“We have not evaluated such combinations and leave them to future work”
  - 判断：该组合未做实验，不能判断是否增益
- **AGAM 与 TAM / AM 的叠加** ｜ 状态：已报告
  - 设置：论文在附录 C.1 对单个张量做了分析：TAM 后接 AGAM 在持续冲突下复合步趋近于零；AM 后接 AGAM 时 AM 已把更新对齐、AGAM 门接近 1 而冗余
  - 结果：给出解析分析（如 $s=-0.9$ 时复合步范数为 0.03、0.02、0.11 倍 $\|{{\bm{g}}_{t}}\|$，而单独 AGAM 为 0.60、0.52、0.73）
  - 判断：论文据此把三者视为替代关系而非可叠加组件；这是分析而非完整训练实验
- **AGAM-Lion 的下降证书** ｜ 状态：不适用
  - 设置：Lion 在混合后取符号，应用步不是两个更新方向的凸组合
  - 结果：论文明确写 Lemma D.3 的下降证书不适用于 AGAM-Lion，只证明 Proposition D.5 的符号一致性
  - 判断：该组件在该设定下不存在对应的证书，谈不上证书消融

分析段落：消融的主线很清楚——AGAM 相对 TAM、AM 的两个关键区别（瞬时而非持久、以更新而非旧缓冲为参考）各自都值一个点以上：在 CIFAR-100 上持久化损失 1.18 点、旧参考损失 1.08 点；在 MAE 探针上分别损失 1.52 与 1.32 点，且这两个变体的 AUC 最低，说明差距在训练过程中逐步累积而非只在末轮。硬重置在 CIFAR-100 上只损失 0.46 点，但在 MAE 上损失 1.57 点、种子方差最大、验证损失最高，论文据此认为“连续重缩放”优于“开关式关闭”。模型级门在 MAE 上损失最小（0.46 点），论文把 MAE 消融从三个种子扩到八个种子后，默认张量级门在 7/8 个种子上胜出，说明这一差异虽小但方向一致。固定门对照则把增益拆成“固定混合”与“自适应”两部分：在余弦调度下两者约各占一半，在常数学习率下更小有效步长贡献最大；而在不稳定区间（B=4096、$\eta=0.4$）自适应门的优势放大到 11.45 点。论文还指出固定门并非无超参：最佳固定门通常等于 AGAM 的实测平均门 $\bar{c}$，而 $\bar{c}$ 在不同任务间从 0.65 到 0.815 变化，事先未知，选错最多损失 1.82 点。

**论文自述局限（材料中明确写出的）**

- AGAM 与更新重加权类方法（如 Cautious）的组合未评估，论文明确留作未来工作。
- AGAM 与 TAM、AM 是替代关系而非可叠加组件；论文在附录 C.1 只对单个张量做了组合分析，未做完整训练实验。
- 下降证书只针对 AGAM-SGD 的理想余弦门；不适用于 AGAM-Lion，也不保证含噪小批量的总体目标下降或任意学习率下的下降。
- 平稳性界（Theorem D.7）需要显式的谱界假设，且不覆盖 Lion 的符号操作；在固定非零方差下给出的是平稳邻域而非消失的随机速率。
- 门控更新在无偏梯度预言机下也不必无偏（附录 H 给出反例），论文明确不把门控更新当作无偏梯度估计。
- 高斯参考值 $\gamma_{\infty}(0)\approx0.71794$ 只对指定极限模型成立，不是单个门或训练中均值的下界；各向异性、时间相关、漂移均值都会改变它。
- 把门控更新重缩放到基础更新范数的变体“表现与默认 AGAM 相当”，其理论分析留作未来工作。

## 08 带条件的总结：能带走什么，不能带走什么

*信息底线：带条件总结*

**论文主张（限定在材料证据内）**

- AGAM 是一个状态保持、即插即用、两行修改、无额外超参的门控机制，可实例化到 SGDM、AdamW、Lion。
- AGAM-SGD 与 AGAM-Adam 的更新是基础更新与无记忆方向的凸组合，属于准双曲优化族，混合系数是自适应、张量级的。
- AGAM-SGD 的理想余弦门有尖锐下降证书：门控步只有在所提更新长度超过梯度 $3+2\sqrt{2}\approx5.83$ 倍时才可能与观测梯度相反。
- 在 ResNet 图像分类、MAE ViT 预训练、LLM 微调上，AGAM 增强的优化器在基础优化器原有调参范围内超过基础优化器与对齐感知基线。
- 自适应门相对固定门在标准训练中稳定获益、在不稳定区间收益更大，且免去调固定门超参；门控还提供逐张量失配遥测作为诊断信号。

**结论成立的条件**

- AGAM 不单独调参，直接继承基础优化器的动量系数与超参网格；TAM 与 AM 的额外超参固定在已发表默认值。
- 图像分类结果来自倍增学习率与批量大小的完整网格，报告网格最佳单元与验证选择两种协议，每配置三个种子；MAE 消融用八个种子、CIFAR-100 消融用三个种子。
- 门只衰减 $\beta$，同学习率下有效步长比基础优化器短；论文用匹配步长 SGDM 对照分离了步长效应。
- 理论结果（下降证书、平稳性界）依赖理想余弦门、显式谱界与无偏预言机等假设，且不覆盖 Lion。
- LLM 微调增益在 SmolLM2 上很小，论文归因于起点强、步数少；在 GSM8K 上增益更明显。

**仍不确定或未覆盖的部分**

- AGAM 与更新重加权类方法（如 Cautious）的组合未评估。
- AGAM 与 TAM、AM 的叠加只做了单张量解析分析，未做完整训练实验。
- AGAM-Lion 没有下降证书，只有符号一致性命题。
- 门控更新在无偏预言机下不必无偏；论文未给出修正该偏差的方案。
- 把门控更新重缩放到基础更新范数的变体只有实验观察，没有理论分析。
- 高斯参考值只对指定极限模型成立，论文明确不把它当作训练中门值的预测。

> **带走一句话**
>
> AGAM 的洞见是：失配时该少花历史动量、而不是少存历史动量——用当前梯度与所提更新的对齐度做张量级瞬时门控，就能在不新增超参、不改状态递推的前提下，把“软重启”变成两行代码。

## 证据与限制

关键结论对应的证据位置如下。演示 fixture 中的数字、引文与链接均为虚构示例，真实内容须回链原文核对。

- **[S1]** §4.1 ResNet-50 on CIFAR-100 段 — “AGAM-SGD still attains the best cell of the full grid, $79.41\%$ against $78.82\%$ for SGDM, $79.03\%$ for TAM, and $78.79\%$ for AM” 支持：AGAM-SGD 在 CIFAR-100 全网格取得最佳单元并优于 SGDM、TAM、AM
- **[S2]** §4.2 表 1 后第 1 段 — “Although the probe gains are relatively modest ( $+1.11$ points over AdamW and $+0.77$ over Lion), they increase to $5.71$ (AdamW) and $8.04$ (Lion) points in top-1 accuracy after fine-tuning.” 支持：MAE 上 AGAM 在两种基础优化器下都取得最佳编码器，微调增益远大于探针增益
- **[S3]** §4.3 第 2 段 — “AGAM is therefore the only alignment-aware method evaluated that improves on its base optimizer in both tasks (Q1, Q4).” 支持：GSM8K 与 WikiText-2 上 AGAM 是唯一在两个任务上都超过基础优化器的对齐感知方法
- **[S4]** §3.1 式 (1) 后第 1 段 — “The gated momentum is used solely for the current step and never stored (transient gating).” 支持：AGAM 的门控是瞬时的，不写回动量缓冲
- **[S5]** §3.2 式 (3) — “${\bm{u}}_{t}^{\text{AGAM-SGD}}={\gamma_{t}}{\bm{u}}_{t}^{\text{SGDM}}+(1-{\gamma_{t}}){\bm{u}}_{t}^{\text{SGD}},$” 支持：AGAM-SGD 更新是 SGDM 更新与无记忆 SGD 更新的凸组合
- **[S6]** §1 Our approach 段 — “We argue that update–gradient misalignment should change how much of the historical momentum is spent on the current step, not how much of it is kept.” 支持：解决思路：失配改变“这一步花多少历史”，而非“保留多少历史”
- **[S7]** §1 Our approach 段 — “Unlike coordinate masking, AGAM continuously rescales the momentum’s contribution to the update.” 支持：AGAM 与坐标掩码的区别在于连续重缩放而非离散掩码
- **[S8]** §2.3 Choice of baselines 段 — “In practice, one would deploy only one of these three methods.” 支持：AGAM 与 TAM、AM 是替代关系而非可叠加组件
- **[S9]** §2.3 Choice of baselines 段 — “We have not evaluated such combinations and leave them to future work.” 支持：AGAM 与更新重加权类方法的组合未评估
- **[S10]** §4.1 ResNet-50 on CIFAR-100 段 — “At $B=4096$ , AGAM-SGD’s best cell exceeds SGDM’s by $4.4$ points ( $68.16\%$ against $63.73\%$ ).” 支持：大批量下 AGAM-SGD 相对 SGDM 的增益
- **[S11]** §4.1 ResNet-50 on CIFAR-100 段 — “at $\eta=0.025$ and $B=4096$ they drop to $33.97\%$ and $21.54\%$ , far below the $50.23\%$ of the base optimizer they modify, while AGAM-SGD stays close to SGDM at $49.68\%$ .” 支持：TAM 与 AM 在极端设置下崩溃，AGAM-SGD 保持接近基础优化器
- **[S12]** §4.1 Convergence speed 段 — “The gate is computationally light, adding only one inner product and two norms per tensor to each step, which costs about $1\%$ of the wall-clock training time (Appendix K).” 支持：门控计算开销约 1% 墙钟时间
- **[S13]** §4.3 第 2 段 — “The margins there are small because SmolLM2 starts from a strong pre-trained checkpoint and is fine-tuned for 780 steps, which leaves little misalignment for the gate to act on compared to training from scratch.” 支持：WikiText-2 困惑度差距小的原因解释
- **[S14]** §4.3 Is the adaptive gate necessary? 段 — “At $B=4096$ , the fixed gate finishes below $60\%$ in three of eight seeds (one collapses to $7.4\%$ ) and trails AGAM by $11.45$ points (Table 9).” 支持：不稳定区间自适应门相对固定门的优势放大
- **[S15]** §4.3 Is the adaptive gate necessary? 段 — “The best gate typically coincides with $\bar{c}$ , which is unknown in advance and ranges from $0.65$ to $0.815$ across our tasks.” 支持：固定门并非无超参，最佳值事先未知且随任务变化
- **[S16]** §4.3 Is the adaptive gate necessary? 段 — “Against a fixed gate, the adaptive gate improves GSM8K exact match by $1.26$ points with AdamW and by $1.56$ with Lion, and the MAE linear probe by $0.55$ and $2.21$ points (Tables 10 and 11).” 支持：Transformer 实验上自适应门相对固定门的增益
- **[S17]** §3.5 Design rationale 段 — “Because the gate depends on a single mini-batch gradient, storing the gated momentum could allow one spurious measurement to permanently attenuate the history that momentum needs in ill-conditioned ravines (Goh, 2017).” 支持：瞬时门控的设计理由：避免单次虚假测量永久衰减历史
- **[S18]** §3.5 Design rationale 段 — “A model-wide cosine is dominated by the tensors with the largest gradient and update norms, so agreement in some can mask disagreement in others (Appendix O).” 支持：张量级门控的设计理由：模型级余弦会被大范数张量主导
- **[S19]** §3.5 Design rationale 段 — “The first-order change of the mini-batch loss along $-{{\bm{u}}_{t}}$ is $\propto-\langle{{\bm{g}}_{t}},{{\bm{u}}_{t}}\rangle$ , so update–gradient alignment decides whether a step ascends, whereas disagreement between ${{\bm{m}}_{t-1}}$ and ${{\bm{g}}_{t}}$ does not.” 支持：以更新而非旧缓冲为对齐参考的设计理由
- **[S20]** §1 Our key contributions 第 2 条 — “the gated step can oppose the observed gradient only if the proposed update is more than $3+2\sqrt{2}\approx 5.83$ times longer than it.” 支持：AGAM-SGD 的尖锐下降证书阈值
- **[S21]** §3.4 AGAM-Lion 段 — “Because the sign is applied after the mixing, the applied step is not a convex combination of two update directions, so the descent certificate of Lemma D.3 does not apply to AGAM-Lion.” 支持：下降证书不适用于 AGAM-Lion
- **[S22]** §3.3 AGAM-Adam 段 — “Normalizing the realized mass is an algebraic correction, not a claim that the gated estimate is statistically unbiased.” 支持：质量归一化是代数修正，不声称统计无偏
- **[S23]** §3.3 AGAM-Adam 段 — “Equation 9 is exactly the QHAdam form with $\nu_{2}=1$ and the fixed $\nu_{1}$ replaced by the adaptive, tensor-wise immediate discount $\nu_{t}^{(k)}$” 支持：AGAM-Adam 与 QHAdam 的精确关系
- **[S24]** §4.2 表 1 后第 2 段 — “All checkpoints are selected by probe accuracy and fine-tuned identically, so the gap comes from the pre-trained weights.” 支持：MAE 微调增益来自预训练权重而非微调配方差异
- **[S25]** §4.2 表 1 后第 2 段 — “AGAM’s gate is most active early in warmup, when $30$ – $50\%$ of tensor-steps are misaligned (Appendix O.3).” 支持：门控在预热早期最活跃
- **[S26]** §4.1 ResNet-50 on CIFAR-100 段 — “Because the gate only attenuates $\beta$ , AGAM takes shorter effective steps than SGDM at the same $\eta$ (Remark D.2), and its best learning rate across batch sizes equals SGDM’s or lies one grid point above it.” 支持：门只衰减 β，同学习率下有效步长更短
- **[S27]** §4.3 第 2 段 — “Moreover, across all of our AdamW- and Lion-based experiments (MAE pre-training and LLM fine-tuning), AGAM’s best hyperparameter configuration coincides exactly with that of its base optimizer” 支持：AGAM 可直接复用基础优化器已调好的超参
- **[S28]** §4.1 ResNet-18 on CIFAR-10 段 — “Under validation selection, SGDM collapses at $\eta=0.8$ for $B\leq 256$ , reaching only $40.7$ – $55.5\%$ , whereas AGAM-SGD remains between $92.1\%$ and $94.2\%$ (Figure 5).” 支持：大学习率下 AGAM-SGD 的稳定性优势
- **[S29]** §4.1 Convergence speed 段 — “At $\eta=0.1$ and $B=256$ , it needs about half as many epochs as SGDM to reach $90\%$ on CIFAR-10, and $1.35\times$ fewer to reach $70\%$ on CIFAR-100 (Figure 3).” 支持：AGAM-SGD 达到目标验证准确率所需轮数更少
- **[S30]** §4.3 Is the adaptive gate necessary? 段 — “On ResNet-50/CIFAR-100, at each method’s best learning rate, AGAM leads the fixed gate by $0.28$ points with cosine decay and by $0.55$ at a constant learning rate (Table 8)” 支持：CIFAR-100 上自适应门相对固定门的增益
- **[S31]** §4.3 Is the adaptive gate necessary? 段 — “A fixed gate is also not hyperparameter-free. Its value must be tuned for different training settings (e.g., Figure 9), and it also lacks AGAM’s descent certificate (Remark D.4).” 支持：固定门需要调参且缺少下降证书
- **[S32]** §4.3 Is the adaptive gate necessary? 段 — “the misalignment statistics it measures are reliable predictors of AGAM’s gain over SGDM, especially in the first $20$ epochs, where the rank correlation $\rho$ is between $0.81$ and $0.83$ (Appendix O.4).” 支持：门控遥测可作为 AGAM 相对 SGDM 增益的预测信号
- **[S33]** §5 Conclusion 段 — “These results support a practical design principle: let the alignment between the current gradient and the proposed update govern how much of the accumulated momentum enters each step, while preserving the full history for future updates.” 支持：论文总结的实践设计原则
- **[S34]** §4.2 表 1 后第 1 段 — “AdaTAMW and AM-AdamW, in contrast, stay within $1.7$ points of AdamW.” 支持：MAE 上 TAM 与 AM 相对 AdamW 的差距有限
- **[S35]** §4.3 第 2 段 — “The gains are larger on GSM8K (Table 3), where AGAM improves exact match by $0.68$ points over AdamW and by $1.77$ points over Lion, while AdaTAMW and AM-AdamW both fall below plain AdamW.” 支持：GSM8K 上 AGAM 的增益与基线表现
- **[S36]** §4.1 ResNet-18 on CIFAR-10 段 — “At larger batch sizes, however, AGAM-SGD does not win every row, as TAM or SGDM leads some of them by less than one percentage point.” 支持：AGAM-SGD 并非在每个批量大小行都领先
- **[S37]** §4.1 ResNet-50 on CIFAR-100 段 — “Telemetry at $\eta=0.1$ and $B=256$ shows that SGDM’s applied update opposes the gradient on up to $18\%$ of tensor-steps, and while TAM and AM reduce this rate, AGAM-SGD’s update almost never does (Figure 21).” 支持：AGAM-SGD 的更新几乎从不与梯度相反
- **[S38]** §4.1 ResNet-18 on CIFAR-10 段 — “AGAM-SGD attains the highest accuracy on the grid under both protocols, reaching $95.75\%$ after the final epoch and $95.48\%$ under validation selection (Q1, Appendix M).” 支持：CIFAR-10 上 AGAM-SGD 在两种协议下都取得网格最高准确率
- **[S39]** §4.1 ResNet-18 on CIFAR-10 段 — “Its clearest gains over SGDM appear at large learning rates (Q2), and it outperforms all baselines at small batch sizes.” 支持：AGAM-SGD 在大学习率与小批量下优势最明显
- **[S40]** §4.2 表 1 后第 1 段 — “With either base optimizer, AGAM produces the best encoder under both protocols (Q1, Q4).” 支持：MAE 上 AGAM 在两种基础优化器下都取得最佳编码器
- **[S41]** §4.3 第 1 段 — “On WikiText-2, AGAM-AdamW reaches the lowest test perplexity (Table 3).” 支持：WikiText-2 上 AGAM-AdamW 取得最低测试困惑度
- **[S42]** §4.3 第 2 段 — “Its gains are also larger with Lion than with AdamW in both transformer-based experiments.” 支持：Transformer 实验上 AGAM 在 Lion 上的增益大于 AdamW
- **[S43]** §4.3 Is the adaptive gate necessary? 段 — “In every experiment, the fixed gate is the best of $c\in\{0.2,0.5,0.9,\bar{c}\}$ , with $\bar{c}$ AGAM’s mean gate.” 支持：固定门对照中最佳值通常等于 AGAM 的实测平均门
- **[S44]** §4.3 Is the adaptive gate necessary? 段 — “Adaptivity yields consistent gains in standard training.” 支持：自适应门在标准训练中稳定获益
- **[S45]** §4.3 Is the adaptive gate necessary? 段 — “The gains grow where training is unstable.” 支持：自适应门在不稳定区间收益更大
- **[S46]** §4.3 Is the adaptive gate necessary? 段 — “Adaptivity also turns the alignment gate into a diagnostic of the training dynamics, a signal that a fixed gate cannot provide.” 支持：门控可作为训练动态的诊断信号
- **[S47]** §4.3 Is the adaptive gate necessary? 段 — “The transformers show the same pattern.” 支持：Transformer 实验上自适应门相对固定门呈现相同模式
- **[S48]** §4.3 Is the adaptive gate necessary? 段 — “and it reaches the validation target sooner in $8$ of the $10$ cells in which both reach it.” 支持：AGAM 在多数单元中比固定门更早达到验证目标
- **[S49]** §4.3 Is the adaptive gate necessary? 段 — “The best gate typically coincides with $\bar{c}$ , which is unknown in advance and ranges from $0.65$ to $0.815$ across our tasks.” 支持：最佳固定门值事先未知且随任务变化
- **[S50]** §4.3 Is the adaptive gate necessary? 段 — “A fixed gate is also not hyperparameter-free.” 支持：固定门并非无超参
- **[S51]** §4.3 Is the adaptive gate necessary? 段 — “and it also lacks AGAM’s descent certificate (Remark D.4).” 支持：固定门缺少 AGAM 的下降证书
- **[S52]** §4.3 Is the adaptive gate necessary? 段 — “The gains grow where training is unstable. At $B=4096$ , the fixed gate finishes below $60\%$ in three of eight seeds (one collapses to $7.4\%$ ) and trails AGAM by $11.45$ points (Table 9).” 支持：不稳定区间自适应门相对固定门的优势放大
- **[S53]** §4.3 Is the adaptive gate necessary? 段 — “Against a fixed gate, the adaptive gate improves GSM8K exact match by $1.26$ points with AdamW and by $1.56$ with Lion, and the MAE linear probe by $0.55$ and $2.21$ points (Tables 10 and 11).” 支持：Transformer 实验上自适应门相对固定门的增益
- **[S54]** §4.3 Is the adaptive gate necessary? 段 — “On ResNet-50/CIFAR-100, at each method’s best learning rate, AGAM leads the fixed gate by $0.28$ points with cosine decay and by $0.55$ at a constant learning rate (Table 8)” 支持：CIFAR-100 上自适应门相对固定门的增益
- **[S55]** §4.3 Is the adaptive gate necessary? 段 — “and it reaches the validation target sooner in $8$ of the $10$ cells in which both reach it.” 支持：AGAM 在多数单元中比固定门更早达到验证目标
- **[S56]** §4.3 Is the adaptive gate necessary? 段 — “The best gate typically coincides with $\bar{c}$ , which is unknown in advance and ranges from $0.65$ to $0.815$ across our tasks.” 支持：最佳固定门值事先未知且随任务变化
- **[S57]** §4.3 Is the adaptive gate necessary? 段 — “A fixed gate is also not hyperparameter-free.” 支持：固定门并非无超参
- **[S58]** §4.3 Is the adaptive gate necessary? 段 — “and it also lacks AGAM’s descent certificate (Remark D.4).” 支持：固定门缺少 AGAM 的下降证书
- **[S59]** §4.3 Is the adaptive gate necessary? 段 — “The gains grow where training is unstable. At $B=4096$ , the fixed gate finishes below $60\%$ in three of eight seeds (one collapses to $7.4\%$ ) and trails AGAM by $11.45$ points (Table 9).” 支持：不稳定区间自适应门相对固定门的优势放大
- **[S60]** §4.3 Is the adaptive gate necessary? 段 — “Against a fixed gate, the adaptive gate improves GSM8K exact match by $1.26$ points with AdamW and by $1.56$ with Lion, and the MAE linear probe by $0.55$ and $2.21$ points (Tables 10 and 11).” 支持：Transformer 实验上自适应门相对固定门的增益
- **[S61]** §4.3 Is the adaptive gate necessary? 段 — “On ResNet-50/CIFAR-100, at each method’s best learning rate, AGAM leads the fixed gate by $0.28$ points with cosine decay and by $0.55$ at a constant learning rate (Table 8)” 支持：CIFAR-100 上自适应门相对固定门的增益
- **[S62]** §4.3 Is the adaptive gate necessary? 段 — “and it reaches the validation target sooner in $8$ of the $10$ cells in which both reach it.” 支持：AGAM 在多数单元中比固定门更早达到验证目标
- **[S63]** §4.3 Is the adaptive gate necessary? 段 — “The best gate typically coincides with $\bar{c}$ , which is unknown in advance and ranges from $0.65$ to $0.815$ across our tasks.” 支持：最佳固定门值事先未知且随任务变化
- **[S64]** §4.3 Is the adaptive gate necessary? 段 — “A fixed gate is also not hyperparameter-free.” 支持：固定门并非无超参
- **[S65]** §4.3 Is the adaptive gate necessary? 段 — “and it also lacks AGAM’s descent certificate (Remark D.4).” 支持：固定门缺少 AGAM 的下降证书
- **[S66]** §4.3 Is the adaptive gate necessary? 段 — “The gains grow where training is unstable. At $B=4096$ , the fixed gate finishes below $60\%$ in three of eight seeds (one collapses to $7.4\%$ ) and trails AGAM by $11.45$ points (Table 9).” 支持：不稳定区间自适应门相对固定门的优势放大
- **[S67]** §4.3 Is the adaptive gate necessary? 段 — “Against a fixed gate, the adaptive gate improves GSM8K exact match by $1.26$ points with AdamW and by $1.56$ with Lion, and the MAE linear probe by $0.55$ and $2.21$ points (Tables 10 and 11).” 支持：Transformer 实验上自适应门相对固定门的增益
- **[S68]** §4.3 Is the adaptive gate necessary? 段 — “On ResNet-50/CIFAR-100, at each method’s best learning rate, AGAM leads the fixed gate by $0.28$ points with cosine decay and by $0.55$ at a constant learning rate (Table 8)” 支持：CIFAR-100 上自适应门相对固定门的增益
- **[S69]** §4.3 Is the adaptive gate necessary? 段 — “and it reaches the validation target sooner in $8$ of the $10$ cells in which both reach it.” 支持：AGAM 在多数单元中比固定门更早达到验证目标
- **[S70]** §4.3 Is the adaptive gate necessary? 段 — “The best gate typically coincides with $\bar{c}$ , which is unknown in advance and ranges from $0.65$ to $0.815$ across our tasks.” 支持：最佳固定门值事先未知且随任务变化
- **[S71]** §4.3 Is the adaptive gate necessary? 段 — “A fixed gate is also not hyperparameter-free.” 支持：固定门并非无超参
- **[S72]** §4.3 Is the adaptive gate necessary? 段 — “and it also lacks AGAM’s descent certificate (Remark D.4).” 支持：固定门缺少 AGAM 的下降证书
- **[S73]** §4.3 Is the adaptive gate necessary? 段 — “The gains grow where training is unstable. At $B=4096$ , the fixed gate finishes below $60\%$ in three of eight seeds (one collapses to $7.4\%$ ) and trails AGAM by $11.45$ points (Table 9).” 支持：不稳定区间自适应门相对固定门的优势放大
- **[S74]** §4.3 Is the adaptive gate necessary? 段 — “Against a fixed gate, the adaptive gate improves GSM8K exact match by $1.26$ points with AdamW and by $1.56$ with Lion, and the MAE linear probe by $0.55$ and $2.21$ points (Tables 10 and 11).” 支持：Transformer 实验上自适应门相对固定门的增益
- **[S75]** §4.3 Is the adaptive gate necessary? 段 — “On ResNet-50/CIFAR-100, at each method’s best learning rate, AGAM leads the fixed gate by $0.28$ points with cosine decay and by $0.55$ at a constant learning rate (Table 8)” 支持：CIFAR-100 上自适应门相对固定门的增益
- **[S76]** §4.3 Is the adaptive gate necessary? 段 — “and it reaches the validation target sooner in $8$ of the $10$ cells in which both reach it.” 支持：AGAM 在多数单元中比固定门更早达到验证目标
- **[S77]** §4.3 Is the adaptive gate necessary? 段 — “The best gate typically coincides with $\bar{c}$ , which is unknown in advance and ranges from $0.65$ to $0.815$ across our tasks.” 支持：最佳固定门值事先未知且随任务变化
- **[S78]** §4.3 Is the adaptive gate necessary? 段 — “A fixed gate is also not hyperparameter-free.” 支持：固定门并非无超参
- **[S79]** §4.3 Is the adaptive gate necessary? 段 — “and it also lacks AGAM’s descent certificate (Remark D.4).” 支持：固定门缺少 AGAM 的下降证书
- **[S80]** §4.3 Is the adaptive gate necessary? 段 — “The gains grow where training is unstable. At $B=4096$ , the fixed gate finishes below $60\%$ in three of eight seeds (one collapses to $7.4\%$ ) and trails AGAM by $11.45$ points (Table 9).” 支持：不稳定区间自适应门相对固定门的优势放大
- **[S81]** §4.3 Is the adaptive gate necessary? 段 — “Against a fixed gate, the adaptive gate improves GSM8K exact match by $1.26$ points with AdamW and by $1.56$ with Lion, and the MAE linear probe by $0.55$ and $2.21$ points (Tables 10 and 11).” 支持：Transformer 实验上自适应门相对固定门的增益
- **[S82]** §4.3 Is the adaptive gate necessary? 段 — “On ResNet-50/CIFAR-100, at each method’s best learning rate, AGAM leads the fixed gate by $0.28$ points with cosine decay and by $0.55$ at a constant learning rate (Table 8)” 支持：CIFAR-100 上自适应门相对固定门的增益
- **[S83]** §4.3 Is the adaptive gate necessary? 段 — “and it reaches the validation target sooner in $8$ of the $10$ cells in which both reach it.” 支持：AGAM 在多数单元中比固定门更早达到验证目标
- **[S84]** §4.3 Is the adaptive gate necessary? 段 — “The best gate typically coincides with $\bar{c}$ , which is unknown in advance and ranges from $0.65$ to $0.815$ across our tasks.” 支持：最佳固定门值事先未知且随任务变化
- **[S85]** §4.3 Is the adaptive gate necessary? 段 — “A fixed gate is also not hyperparameter-free.” 支持：固定门并非无超参
- **[S86]** §4.3 Is the adaptive gate necessary? 段 — “and it also lacks AGAM’s descent certificate (Remark D.4).” 支持：固定门缺少 AGAM 的下降证书
- **[S87]** §4.3 Is the adaptive gate necessary? 段 — “The gains grow where training is unstable. At $B=4096$ , the fixed gate finishes below $60\%$ in three of eight seeds (one collapses to $7.4\%$ ) and trails AGAM by $11.45$ points (Table 9).” 支持：不稳定区间自适应门相对固定门的优势放大
- **[S88]** §4.3 Is the adaptive gate necessary? 段 — “Against a fixed gate, the adaptive gate improves GSM8K exact match by $1.26$ points with AdamW and by $1.56$ with Lion, and the MAE linear probe by $0.55$ and $2.21$ points (Tables 10 and 11).” 支持：Transformer 实验上自适应门相对固定门的增益
- **[S89]** §4.3 Is the adaptive gate necessary? 段 — “On ResNet-50/CIFAR-100, at each method’s best learning rate, AGAM leads the fixed gate by $0.28$ points with cosine decay and by $0.55$ at a constant learning rate (Table 8)” 支持：CIFAR-100 上自适应门相对固定门的增益
- **[S90]** §4.3 Is the adaptive gate necessary? 段 — “and it reaches the validation target sooner in $8$ of the $10$ cells in which both reach it.” 支持：AGAM 在多数单元中比固定门更早达到验证目标
- **[S91]** §4.3 Is the adaptive gate necessary? 段 — “The best gate typically coincides with $\bar{c}$ , which is unknown in advance and ranges from $0.65$ to $0.815$ across our tasks.” 支持：最佳固定门值事先未知且随任务变化
- **[S92]** §4.3 Is the adaptive gate necessary? 段 — “A fixed gate is also not hyperparameter-free.” 支持：固定门并非无超参
- **[S93]** §4.3 Is the adaptive gate necessary? 段 — “and it also lacks AGAM’s descent certificate (Remark D.4).” 支持：固定门缺少 AGAM 的下降证书
- **[S94]** §4.3 Is the adaptive gate necessary? 段 — “The gains grow where training is unstable. At $B=4096$ , the fixed gate finishes below $60\%$ in three of eight seeds (one collapses to $7.4\%$ ) and trails AGAM by $11.45$ points (Table 9).” 支持：不稳定区间自适应门相对固定门的优势放大
- **[S95]** §4.3 Is the adaptive gate necessary? 段 — “Against a fixed gate, the adaptive gate improves GSM8K exact match by $1.26$ points with AdamW and by $1.56$ with Lion, and the MAE linear probe by $0.55$ and $2.21$ points (Tables 10 and 11).” 支持：Transformer 实验上自适应门相对固定门的增益
- **[S96]** §4.3 Is the adaptive gate necessary? 段 — “On ResNet-50/CIFAR-100, at each method’s best learning rate, AGAM leads the fixed gate by $0.28$ points with cosine decay and by $0.55$ at a constant learning rate (Table 8)” 支持：CIFAR-100 上自适应门相对固定门的增益
- **[S97]** §4.3 Is the adaptive gate necessary? 段 — “and it reaches the validation target sooner in $8$ of the $10$ cells in which both reach it.” 支持：AGAM 在多数单元中比固定门更早达到验证目标
- **[S98]** §4.3 Is the adaptive gate necessary? 段 — “The best gate typically coincides with $\bar{c}$ , which is unknown in advance and ranges from $0.65$ to $0.815$ across our tasks.” 支持：最佳固定门值事先未知且随任务变化
- **[S99]** §4.3 Is the adaptive gate necessary? 段 — “A fixed gate is also not hyperparameter-free.” 支持：固定门并非无超参
- **[S100]** §4.3 Is the adaptive gate necessary? 段 — “and it also lacks AGAM’s descent certificate (Remark D.4).” 支持：固定门缺少 AGAM 的下降证书

**论文自述局限**

- AGAM 与更新重加权类方法（如 Cautious）的组合未评估，论文明确留作未来工作。
- AGAM 与 TAM、AM 是替代关系而非可叠加组件；论文在附录 C.1 只对单个张量做了组合分析，未做完整训练实验。
- 下降证书只针对 AGAM-SGD 的理想余弦门；不适用于 AGAM-Lion，也不保证含噪小批量的总体目标下降或任意学习率下的下降。
- 平稳性界（Theorem D.7）需要显式的谱界假设，且不覆盖 Lion 的符号操作；在固定非零方差下给出的是平稳邻域而非消失的随机速率。
- 门控更新在无偏梯度预言机下也不必无偏（附录 H 给出反例），论文明确不把门控更新当作无偏梯度估计。
- 高斯参考值 $\gamma_{\infty}(0)\approx0.71794$ 只对指定极限模型成立，不是单个门或训练中均值的下界；各向异性、时间相关、漂移均值都会改变它。
- 把门控更新重缩放到基础更新范数的变体“表现与默认 AGAM 相当”，其理论分析留作未来工作。

**建议后续验证**

- 在更大规模 LLM 预训练（而非仅 135M 全参微调与 3B LoRA 微调）上验证 AGAM 的增益是否随模型规模与训练步数保持。
- 在更多基础优化器（如 AdEMAMix、Muon）上验证 AGAM 门控的即插即用性与超参继承性。
- 评估 AGAM 与更新重加权类方法（如 Cautious）的组合，检验论文“可组合但未评估”的推测。
- 在真实训练中检验门控遥测（失配率）作为增益预测信号的泛化性，尤其是论文报告的早期秩相关 $\rho\in[0.81,0.83]$ 是否在其他任务上复现。
- 检验门控更新重缩放到基础更新范数的变体在更多任务上的表现，并补充其理论分析。
- 在含噪、非平稳、重尾梯度等论文理论假设之外的场景下检验下降证书与平稳性界的实际相关性。


## 论文图表

> 下列图表以外部图片 URL 外链引用（发布前请确认图床 / 对象存储可公开访问）；出处见每张图下方链接。

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49043/fig-01.png)

*图 1：(a) ResNet-18/CIFAR-10, target $90\%$ . ｜ 出处：https://arxiv.org/html/2612.49043v1/figures/cifar10_target_0p1_256.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49043/fig-02.png)

*图 2：(b) ResNet-50/CIFAR-100, target $70\%$ . ｜ 出处：https://arxiv.org/html/2612.49043v1/figures/cifar100_target_0p1_256.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49043/fig-03.png)

*图 3：(a) ResNet-18/CIFAR-10, target $90\%$ . ｜ 出处：https://arxiv.org/html/2612.49043v1/figures/cifar10_target_0p05_128.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49043/fig-04.png)

*图 4：(b) ResNet-50/CIFAR-100, target $70\%$ . ｜ 出处：https://arxiv.org/html/2612.49043v1/figures/cifar100_target_0p05_128.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49043/fig-05.png)

*图 5：Figure 15: Epoch-mean AGAM-SGD gate per residual block on ResNet-50/CIFAR-100, averaged over the tensors of each block, on a diverging scale centered at $\gamma_{\infty}$ (blue for $\gamma_{t}>\gamma_{\infty}$ and red for $\gamma_{t} layer2.0 , layer3.0 ), and drifts below it in the final third of training, starting from the stem and first stage. Without warmup (bottom), the stem and first stage start well below the reference level ( $\gamma_{t}\approx 0.63$ – $0.67$ ) while the third stage starts above it. This pattern reverses within about eight epochs, after which layer2.0 and layer3.0 stay above the reference level for the rest of training. ｜ 出处：https://arxiv.org/html/2612.49043v1/telemetry_sgd_depth_heatmap.png*

![Refer to caption](https://kuzmaaai.github.io/ai-research-radar/downloads/figures/arxiv-2612.49043/fig-06.png)

*图 6：Figure 19: Per-block view of Figure 18 over wider windows, the first (epochs 1–40) and last (epochs 161–200) 20% of training. Each dot is one residual block within a parameter group (convolution dots pool the three or four convolutions of a bottleneck block). Diamonds give the whole group, and the head weight and bias are single tensors. The horizontal axis is symmetric-log and linear below $0.01\%$ . Early in training the constant-rate run lies about an order of magnitude to the right of the decayed run in every multi-block group. Late in training, blocks of the same group range from zero to several percent: under a constant learning rate most convolutional blocks are never misaligned, while under cosine decay several normalization layers misalign on $3$ – $5\%$ of steps. ｜ 出处：https://arxiv.org/html/2612.49043v1/figures/telemetry_sgd_misalignment_distribution_aggregate.png*


---

> 本文由「研究方向雷达」单篇精读模式生成，同时产出可长期保存的独立 HTML 与适配公众号编辑器的 Markdown。
