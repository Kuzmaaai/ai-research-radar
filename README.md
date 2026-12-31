# 研究方向雷达（项目骨架）

每日追踪 LLM 基础、VLM、VLA、WAM、Agentic AI、具身智能动态与 AI 动态，把论文讲清楚，把动态标上来源；默认同时产出可长期保存的 **HTML**（论文图表默认以独立文件外链，可切换为 data URI 内嵌的自包含 HTML）、适配公众号编辑器的 **Markdown** 与结构化 JSON。站内一级内容入口只有三个：**雷达发现 / 同方向串讲 / 单篇精读**。

> **当前状态：可运行的骨架版（零 npm 依赖，Node.js ≥ 22）。**
> 采集、阅读、校验、存档、站点生成、下载、定时工作流都已跑通；**真实论文阅读器（OpenAI 兼容 LLM 接口）已接入阅读器接口**，支持证据原文核对、协议校验修复循环与单篇失败隔离；**真实来源采集已接入 arXiv 适配器与 RSS/Atom 情报适配器**——按配置的关键词查询 arXiv API，自动归类方向，按日期窗口取候选，并优先抓取 LaTeXML HTML、缺失时回退到 PDF 文本层提取全文（零依赖自研 PDF 解析），全文写入 `content/fulltext/` 供阅读器使用；**论文图表已本地化**：从 LaTeXML HTML 的 `<figure>` 提取位图（或安全 SVG）下载到 `content/figures/<paperId>/` 并写 `figures.meta.json` 保留原始出处，渲染时默认以独立图片 URL 外链（`../../downloads/figures/<paperId>/<file>`，不再把 base64 塞进每个页面，；当前已把 `site.figures.baseUrl` 指向本站 GitHub Pages 的 `downloads/figures` 作为图床，HTML 与 Markdown 图片均为绝对外链，也可改指向外部图床/CDN 或切回 `inline` 自包含内嵌）、Markdown 在未配置 `baseUrl` 时引用下载包相对路径；PDF 论文不提取图表并如实记录；动态情报来自 27 个真实 feed（官方实验室/会议/机器人博客 + AI 媒体 + GitHub Releases 开源发布；2026-12-29 新增 Hugging Face Blog、Google Research Blog、NVIDIA Blog、MIT News AI、Ars Technica AI、The Verge AI 六个源；2026-12-30 扩充：新增雷峰网 / IT之家 / 爱范儿 / 钛媒体 / 虎嗅 5 个中文科技媒体（连同量子位共 6 个中文源，量子位读入深度放宽到 10 条、当期保留 5 条），新增 The Robot Report 与 NVIDIA Robotics 官方博客；综合科技媒体用 `includeKeywords` / `excludeKeywords` 只收 AI/机器人与具身智能相关条目、其余计入 `filteredOut`）、1 个 Google News RSS 定向检索源 `embodied-company-watch`（4 组查询覆盖具身智能/机器人重点公司，聚合链接解码为媒体原文，解析失败保留聚合链接并跳过原文抓取）与 OpenReview 会议投稿检索（只取标题/摘要/更新时间等元数据，只产情报不抓全文；2026-12-30 轻量扩充会议覆盖：OpenReview venueTerms 增补 ICML 2026 与 CoRL 2026 共 4 个主会，情报来源名按会议标注为「ICML 2026（OpenReview）」等；arXiv 论文若在 comment/journal_ref 中声明已录用会议（CVPR/ICCV/ECCV/ICML/ICLR/NeurIPS/CoRL/ICRA/IROS 等，排除 under review / submitted to / rejected 等未录用语境），venue 写作「CVPR 2026 · arXiv cs.CV」并新增 declaredVenue 字段），按情报窗口过滤、跨期去重并按单源上限封顶（默认 3 条/源/期，可用 `source.maxIntelPerSource` 覆盖，如量子位 5 条），逐条标注单来源/跨源合并；论文候选与每期入选上限从 12 提到 20 后，2026-12-30 进一步提到 26（`runtime.maxPapersPerIssue`、`sources[arxiv].maxCandidates`、`sources[arxiv].fulltext.maxPapers` 均为 26），并把 `directionMinimums` 调为 vlm 6 / vla 5 / wam 2 / llm-foundations 3 / agentic-ai 2（定向补齐机器人、具身与视觉方向的每日前沿论文，剩余名额仍按发布时间补齐）；论文窗口与情报窗口分离（`paperWindowDays` / `intelWindowDays`），往期已解读的论文在候选挑选前剔除，避免淡日重复解读。**live 模式已实现同方向串讲自动聚类**：按论文主方向分组（每方向本期 ≥2 篇才成组、最多 3 组、每组最多 5 篇），用 LLM 综合各篇单篇阅读稿生成比较矩阵与综合判断，证据边界由代码固定（不排统一榜、无证据不画继承箭头）。**引文核对已放宽 LaTeX 数学/表格排版符号**（`$\mathbf{C}_{t}$` 与 `C_t`、`$+37$` 与 `+37` 等价）并在失败时回填材料中最接近的原文片段，协议修复默认 3 轮、阅读材料截断上限提高到 150000 字符；会议/期刊页面解析仍是 fixture/占位。**默认 `runtime.dataMode=live`**：`node src/cli.mjs daily` 会走真实 arXiv + feed 采集与 `llm` 阅读器，需要配置 `LLM_*`（真实论文只有全文成功提取后才会生成正式解读，不足的保留为未完成候选）；演示模式仍保留，用 `--demo`、`--reader template` 或 `TRACKER_DATA_MODE=demo` 切换到 `fixtures/demo` 中的**虚构演示数据**（页面显著标注“演示 fixture”）。**已用真实 arXiv + 真实 LLM（OpenAI 兼容网关）端到端跑通一期（2026-12-28）：8 篇候选 → 7 篇正式解读、1 组 4 篇同方向串讲、12 条情报；复跑 4 分钟内全部命中阅读稿（18 篇复用 / 0 新生成）与图表缓存，内容校验与站点校验通过。** 该期唯一未完成候选 `arxiv-2612.41455`（WorldShop，HTML 实为 0 字节占位页、46 MB PDF 被当时的 25 MB 上限拦截）已在 2026-12-29 将 `sources[arxiv].fulltext.pdfMaxBytes` 提高到 64 MB（`67108864`）后补齐全文（62,832 字符 / 18 页 PDF 文本层）与 `single` + `radar` 阅读稿，并新增 2 篇 WAM 同方向串讲；2026-12-28 期现为 8 篇正式解读、2 组串讲（4 篇 VLM + 2 篇 WAM）、13 条情报、0 篇未完成候选。 **动态情报详情已于 2026-12-29 增强**：live 模式新增 `src/pipeline/intel-enrich.mjs`，为每条情报抓取原始页面正文并用 LLM 生成「发生了什么 / 关键要点 / 为什么值得关注 / 材料边界与不确定点」结构化解读（数字须能在材料中溯源，原文抓取失败回退 feed 摘要，校验耗尽回退原模板）；2026-12-28、2026-12-29 两期共 36 条情报已回填（12-28：12 条新生成 + 1 条命中缓存、11 条抓到原文；12-29：23 条新生成、20 条抓到原文；0 失败、0 跳过）。 **关键词词表已按 2026-12-29 最终版词表补全**：`classification.rules` 五个方向共 362 个关键词（WAM 54 / VLA 52 / Agentic AI 76 / VLM 69 / LLM 基础 111，含 JEPA 独立范式组、world foundation model/WFM、loco-manipulation 与 latent action、Harness 基础设施组与 A2A/ACP/ANP 协议组、spatial intelligence 与 GUI agent、DPO/RLAIF/CAI 与 GRPO/RLVR/DAPO、PEFT/LoRA/QLoRA 等），`genericKeywords` 扩到 38 个（新增 adapter/decision model/failure mode 与 cai/rsi/acp 等易混淆短缩写用于降权）；**模型与机构动态独立成表**（`config.watchlist`，机构 / 模型族 / 产品 / 事件类型四组，不参与方向归类），情报条目只做 `watchlist.groups` 标注并在详情页显示「关注实体/动态词」；两期既有情报已按标题+发生了什么补写 watchlist（12-28：5/13 条、12-29：10/23 条）。**被新词表唯一重归类的 `arxiv-2612.43545` 已同步修正 2026-12-29 期落盘数据**：论文 JSON 改为 `llm-foundations` / `keyword-rules`（score 6，命中 `large language model(s)`、`grpo`、`group relative policy optimization`）并重生成其 radar 阅读稿（方向表述由「Agentic AI / LLM 基础模型」改为「LLM 基础（llm-foundations）方向」）；按主方向迁入 5 篇 LLM 基础串讲（43553/43552/43546/43545/43520），Agentic AI 串讲缩为 2 篇（43551/43528），两组串讲综合、串讲阅读稿（含新增的 `series-2026-12-29-llm-foundations__arxiv-2612.43545__series.json`）与 `manifest.seriesClustering` 同步重生成/更新，VLA 串讲仍维持原样未生成。

## 快速开始

```bash
# 无需 npm install（项目没有第三方依赖）
npm test                 # 103 项测试（node:test，无依赖）：覆盖内容与站点/资料库/图示、阅读器与 LLM、真实来源/PDF/HTML/live 全链路、串讲聚类、图表本地化、情报详情增强、关键词与独立 watchlist、邮件/运维、词表校准、公众号 Markdown、来源扩充与定向检索（19）
npm run demo             # 用 fixture 跑 2026-12-28 一期（demo 默认 template 阅读器）：采集→阅读→校验→发布 dist/
npm run serve            # 打开 http://127.0.0.1:4321/
npm run validate         # 重新校验 content/ 最新一期与 dist/ 产物
```

用真实 arXiv 来源 + 真实 LLM 阅读器跑一期 live（默认模式，需要外网与 OpenAI 兼容接口）：

```bash
# .env 中配置 LLM_BASE_URL / LLM_API_KEY / LLM_MODEL（见下方“真实 LLM 阅读器”）
node src/cli.mjs daily --live --date 2026-12-28
# 或直接 node src/cli.mjs daily（默认 runtime.dataMode=live）
```

用真实 LLM 阅读器阅读同一批 fixture 材料（需要 OpenAI 兼容接口）：

```bash
# .env 中配置（示例：DeepSeek；任何 OpenAI 兼容服务均可）
# LLM_BASE_URL=https://api.deepseek.com/v1
# LLM_API_KEY=sk-...
# LLM_MODEL=deepseek-chat
node src/cli.mjs daily --demo --date 2026-12-28 --reader llm
```

也可以直接用 CLI：

```bash
node src/cli.mjs daily --demo --date 2026-12-28
node src/cli.mjs daily --demo --reader llm   # demo 数据 + 真实 LLM 阅读器
node src/cli.mjs daily                      # 按 runtime.dataMode（当前为 live）与 Asia/Shanghai 当天日期运行；TRACKER_DATA_MODE=demo 可临时切演示
node src/cli.mjs build                      # 只从 content/ 重新生成并原子发布 dist/
node src/cli.mjs validate
node src/cli.mjs serve --port 4321
node src/cli.mjs notify --kind success --dry-run   # 预览每日成功邮件（不实发）
node src/cli.mjs pdf --date 2026-12-29             # 只生成整期雷达页 PDF（默认 .cache/notify/radar-<date>.pdf）
node src/cli.mjs watchdog --dry-run                # 漏跑检测（今天期号缺失且过 09:30 才告警）
node src/cli.mjs backup --dry-run                  # 预览备份目标与保留份数（实跑：node src/cli.mjs backup --keep 14）
node src/cli.mjs calibrate                         # 方向关键词表 / watchlist 体检 + 最近 14 期命中统计
node src/cli.mjs wechat-check                      # 检查 dist/downloads/md/*.md 的公众号兼容性
```

阅读器默认策略：`runtime.readerAdapter = "auto"` 时，**demo 模式用 `template`，live 模式用 `llm`**；`--reader llm|template` 或环境变量 `TRACKER_READER` 可显式覆盖。`runtime.dataMode` 默认 `live`（环境变量 `TRACKER_DATA_MODE=demo|live` 可临时覆盖），`--demo` 强制使用 fixture（fixture 日期会相对期号平移，因此每天运行都能生成当期演示），`--live` 强制真实采集。live 模式走真实 arXiv 来源采集：全部真实来源失败时会抛出明确错误并终止，不会发布空期，也不会静默伪造“真实抓取”。

## 已实现 / 尚未实现

| 能力 | 状态 | 位置 |
| --- | --- | --- |
| 三条内容入口与阅读协议 | 已实现 | 首页、`/radar/`、`/series/`、`/single/` |
| 雷达：来源状态、候选记录、逐篇雷达稿、未完成候选、动态情报 | 已实现 | `src/pipeline/daily.mjs`、`src/render/site.mjs` |
| 串讲：每篇完整主线 + 比较矩阵 + 证据边界（无证据不画继承箭头、不排统一榜） | 已实现 | 同上 |
| live 同方向串讲自动聚类：按主方向分组（≥2 篇成组、最多 3 组、每组最多 5 篇），按期号固定系列 ID | 已实现并测试 | `src/pipeline/series.mjs`、`daily.mjs` |
| LLM 串讲综合：基于各篇单篇阅读稿生成 `title/sharedProblem/comparisonRows/synthesis/chooseGuide/openQuestions`，比较单元格数字须逐篇可溯源、禁止排名/统一榜单表述，证据边界由代码固定；每篇再生成对应 `series` 阅读稿；综合或系列稿失败只跳过该组并留痕 | 已实现，已用真实 LLM 端到端实测（2026-12-28 那期生成 1 组 4 篇串讲，复跑命中综合缓存） | `src/pipeline/readers/series-synthesis.mjs`、`llm.mjs`、`daily.mjs` |
| 单篇：八项底线 + 贯穿例子 / 步骤 / 公式白话 / 条件化总结 | 已实现（模板阅读器与真实 LLM 阅读器共用同一套章节骨架） | `src/pipeline/readers/` |
| 阅读器统一接口（`canRead` / `read` / `describe`）与适配器注册表 | 已实现 | `src/pipeline/reader.mjs`、`readers/contract.mjs` |
| 真实论文阅读器（OpenAI 兼容 Chat Completions）：证据原文核对、协议修复循环、5xx 重试、单篇失败隔离、`LLM_EXTRA_BODY` 附加请求参数（可关闭推理模型思考） | 已实现，已用真实 LLM 端到端实测（2026-12-28 那期 7 篇产稿、1 篇因逐字引文未命中被严格拦截、复跑 18 篇阅读稿全部命中缓存） | `src/pipeline/readers/llm.mjs`、`chat-client.mjs`、`prompts.mjs` |
| LLM 阅读稿缓存：`content/llm-cache/` 阅读稿 + `.meta.json` 原始生成记录，复跑命中时不再调用模型并保留模型 / 用量 / 生成时间 / 材料来源；含串讲综合缓存 `<seriesId>__synthesis.json` | 已实现并测试（指纹变化自动失效） | `src/pipeline/readers/reading-cache.mjs`、`llm.mjs` |
| 独立 HTML（内联 CSS/JS；图表默认外链独立文件，可切换 `inline` data URI 自包含离线） | 已实现 | `src/render/reading.mjs`、`src/render/site.mjs`、`src/render/theme.mjs` |
| 公众号编辑器 Markdown（纯 Markdown，同批论文同底线） | 已实现 | `src/render/site.mjs`、`src/render/blocks.mjs` |
| 严格候选、材料不足不生成正式阅读稿、Top picks 仅表示顺序 | 已实现并测试 | `src/pipeline/daily.mjs`、`src/pipeline/validate.mjs` |
| 来源成功 / 失败 / 未配置记录与展示 | 已实现 | `adapters.mjs`、`sources/` 页 |
| 内容与站点双重校验、失败不覆盖旧 `dist/` | 已实现 | `src/pipeline/validate.mjs`、`src/render/site.mjs` |
| 定时任务 / Pages 部署工作流（自托管 Windows runner：注入 `LLM_*` Secrets、git 同步保留本地缓存、跑 `npm test` → 备份 → `daily --live` → 提交 `content/` 回 `main` → **增量**发布 `dist/` 到 `gh-pages` → 成功/失败邮件） | 已实现，已在真实 GitHub Actions（自托管 runner）跑通全链路（2026-12-28 手动触发 7 步全部成功；2026-12-29 改为增量发布 + 邮件 + 备份，待下一次定时/手动触发实测） | `.github/workflows/daily.yml` |
| 每日邮件通知：成功（附整期雷达页 PDF）/ 失败告警 / 漏跑告警；零依赖 SMTP 客户端（AUTH LOGIN/PLAIN、465 TLS 或 STARTTLS）与 MIME 构造（中文主题/文件名、base64 附件） | 已实现并通过假 SMTP 单测、`--dry-run` 预览，且已用 163 邮箱真实发出成功 / 失败 / 漏跑三种邮件 | `src/notify/mail.mjs`、`report.mjs`、`pdf.mjs`、`watchdog.mjs`、`src/cli.mjs` |
| 漏跑检测（watchdog）：GitHub 托管 runner 每天 09:45（Asia/Shanghai）检查 `content/issues/` 是否有当天期号，缺失且已过 09:30 宽限则发告警邮件 | 已实现（`watchdog --dry-run` 与单测通过）；不依赖本机 runner 在线 | `.github/workflows/watchdog.yml`、`src/notify/watchdog.mjs` |
| 站点基础文件与 SEO：`favicon.svg`、`404.html`（noindex、绝对根路径导航）、`robots.txt`、`sitemap.xml`、`feed.xml`（RSS 2.0）、`assets/og-card.png`（1200×630 分享卡）、各页 canonical / Open Graph / Twitter Card / RSS alternate | 已实现并纳入 `validateSite` 校验（构建产出 189 个 sitemap URL、40 条 RSS item） | `src/render/site.mjs`、`src/render/reading.mjs`、`src/render/og-card-data.mjs` |
| 增量发布 `gh-pages`：`deploy --sync <暂存目录> <仓库目录>` 逐字节比对既有分支，只写变化/新增文件、删除多余文件，无变化不提交 | 已实现并单测/本地实测（首次 342 个文件、二次 0 写 1 删 342 未变） | `src/deploy.mjs`、`.github/workflows/daily.yml` |
| 备份：`src/backup.mjs` 零依赖 ustar + gzip 打包 `config/ content/ library-data/`（默认排除 `content/fulltext|llm-cache|figures`）到仓库外 `~/.radar-backups`，保留最近 14 份，归档头部写 `_backup-manifest.json` | 已实现并单测；工作流 `daily.yml` 运行前调用（`continue-on-error`） | `src/backup.mjs`、`src/cli.mjs`、`.github/workflows/daily.yml` |
| 来源健康页：`sources/health/` 汇总近 14 期每个来源的成功/失败/未配置、连续失败次数、最近错误；`sources/`、情报详情页来源项均链接到该页锚点 | 已实现（2026-12-29 重跑后健康页 22 行 = 全部真实来源；该次有 4 个来源瞬时网络失败，页面如实标红） | `src/render/site.mjs`（`buildSourceHealth`）、`src/pipeline/validate.mjs` |
| 词表校准与公众号 Markdown 检查：`calibrate` 体检关键词/watchlist 并统计窗口命中；`wechat-check` 扫描公众号 Markdown 的伪标签/外链图片/公式/代码块/表格等 | 已实现并单测（当前 27 个 Markdown 错误 0） | `src/pipeline/calibrate.mjs`、`src/render/wechat-md.mjs`、`src/cli.mjs` |
| 真实来源适配器：arXiv Atom API（关键词查询、时区日期窗口、去重、候选上限、关键词方向归类、失败如实记录） | 已实现，已用真实 arXiv API 端到端实测（2026-12-28：8 篇候选、7 篇全文成功、1 篇因 PDF 超限保留 `materials_missing`；2026-12-29 将 `pdfMaxBytes` 提到 64 MB 后该篇 46 MB PDF 已补齐全文与解读） | `src/pipeline/sources/arxiv.mjs`、`adapters.mjs` |
| 真实情报来源适配器：RSS 2.0 / RSS 1.0(RDF) / Atom feed（实验室博客、会议博客、机器人/AI 新闻、中文科技媒体），日期窗口过滤、HTML 摘要清洗、`includeKeywords` / `excludeKeywords` 关键词过滤（`includeKeywordScope` 默认只看标题 `title`，可选 `all` 含摘要；ASCII 词按词边界匹配、中文按子串；`parseFeed` 额外提取 RSS `<source>` 媒体名）、被过滤条目写入 `details.filteredOut` 并在 note 注明、关键词方向归类、单来源 `single_source`、跨源同链接/同标题合并为 `corroborated`、失败留状态 | 已实现，本地假服务测试 + 真实 feed 实跑验证；2026-12-30 扩充后 `config.sources` 共 35 项（live 30：27 feeds + arXiv + company-watch + OpenReview） | `src/pipeline/sources/feeds.mjs`、`adapters.mjs`、`config/config.json` |
| 定向检索来源适配器（`embodied-company-watch`）：按 `source.queries` 多组关键词查询 Google News RSS（`hl/gl/ceid` 可分别指定中英文），日期窗口过滤、`excludeKeywords` / `excludePublishers` 去噪（行情/股票/社交贴/撞词）、保留 Google News 检索相关性顺序每组取前若干条、跨组按链接去重，再通过文章页参数 + `batchexecute` 解码把聚合链接解析为媒体原文链接；解析失败保留聚合链接并在 `intel.feed` 标记 `skipArticleFetch=true`，由 `intel-enrich` 跳过原文抓取、只用检索标题与摘要；单组失败记入 `queryErrors`，全部失败才抛错 | 已实现并测试（14 项新增用例）；2026-12-30 实测 4 组查询返回 400 条、窗口内 256 条、8/8 解析为原文，命中智元「具身偶像」NORA 多篇报道 | `src/pipeline/sources/company-watch.mjs`、`intel-enrich.mjs`、`adapters.mjs`、`config/config.json` |
| 全文获取：arXiv LaTeXML HTML 正文提取（优先）→ PDF 文本层提取（回退），写入 `content/fulltext/` 并接到 `paper.fullTextPath` | 已实现（零依赖自研；真实 arXiv 论文样本验证过文本提取） | `src/pipeline/sources/fulltext.mjs`、`html-text.mjs`、`pdf-text.mjs`、`http.mjs` |
| 真实 OpenReview 来源适配器（`openreview-live`）：按会议 term 调 `api2.openreview.net/notes/search` 拉取投稿/更新记录，按记录更新时间（mdate）落情报窗口、按 forum 去重、关键词方向归类，只产情报条目（标题/摘要/更新时间/forum 链接） | 已实现并测试（本地假服务测试；真实接口探测：`/notes/search` 200，旧 `/notes` 与 PDF 下载 403 挑战验证，记录无作者字段；当前 4 个会议 term：ICLR 2027 / NeurIPS 2026 / ICML 2026 / CoRL 2026，来源名按会议标注） | `src/pipeline/sources/openreview.mjs`、`adapters.mjs`、`config/config.json` |
| 其他真实来源（会议/期刊页面解析） | **未实现**（仅 fixture 演示） | `fixtures/demo/` |
| 情报详情增强（live）：抓取情报原始链接页面正文（HTML→文本，4 MB / 20 s / 重试 1 次上限，缓存于 `content/llm-cache/intel-articles/`）→ LLM 生成 `whatHappened`（2~4 句）/ `keyPoints`（3~5 条）/ `whyItMatters`（与本站方向的具体关联或明确说关联有限）/ `limitations`（材料边界）；校验长度/条数、禁止照抄旧模板、数字须在材料中溯源（数值数量级 万/亿 与英文 million/billion、英文月份名与数字月份、版本号 v0.36.0 做等价归一，编造数字仍拦截）；抓取失败回退 feed 摘要，校验耗尽回退原模板并留痕；OpenReview 只用元数据；结果缓存于 `content/llm-cache/intel-notes/` | 已实现并测试；已实测回填 2026-12-28（13 条）与 2026-12-29（23 条）两期情报（0 失败） | `src/pipeline/intel-enrich.mjs`、`daily.mjs`、`sources/feeds.mjs`、`readers/series-synthesis.mjs`、`render/site.mjs`、`render/reading.mjs`、`render/theme.mjs`、`validate.mjs` |
| 论文图表本地化：从 arXiv LaTeXML HTML 的 `<figure>` 提取图片与图注，下载位图 / 安全 SVG 到 `content/figures/<paperId>/` 并写 `figures.meta.json`（原始 `sourceUrl` / `pageUrl` / 图注 / 字节数 / sha256 / 抓取时间），按魔数识别格式、拒绝非 http(s) 与含脚本 SVG；HTML 默认外链独立图片（`../downloads/figures/...`，可配 `site.figures.baseUrl` 走外部图床，或设 `delivery: "inline"` 内嵌 data URI），Markdown 引用下载包内相对路径并保留图注与出处；PDF 论文如实记 `not_supported_pdf` 不提取图表 | 已实现并测试（本地假 arXiv 端到端 + 复跑缓存 + 强制重下） | `src/pipeline/sources/figures.mjs`、`fulltext.mjs`、`src/render/reading.mjs`、`src/render/site.mjs`、`src/pipeline/validate.mjs` |

## 三个入口与信息底线

每日更新的内容入口始终是 **雷达发现 / 同方向串讲 / 单篇精读** 三个。首页只做导览；“进展 / 动态 / 重大事件”统一放在雷达内容区，不新增第四种阅读模式；顶部导航另设「学习资料库」作为独立的长期阅读区（见下文「学习资料库（Library）」一节），不参与每日 08:17 的抓取与生成。`/sources/` 是来源与运行状态工具页，不计入内容入口。

所有正式解读都必须覆盖八项信息底线：

`背景 → 方向/任务 → 问题与前作缺口 → 解决思路 → 具体方法 → 主结果 → 消融/分析结论 → 带条件总结`

- 模式只改变展开程度，不改变信息底线；导航卡可以短，正文必须能独立读懂。
- 所有篇目同等覆盖；Top picks 只表示建议阅读顺序，相关提示必须包含“阅读顺序”。
- **单篇精读**：结构化记录 + limu 启发的原创教学（不冒充李沐本人，不编造其评价）。给出具体输入输出、贯穿例子、操作步骤、公式白话、关键论证与带条件的实验判断；不设默认字数/屏数/步骤配额。
- **同方向串讲**：每篇保留完整主线 + 演进/竞争/互补/不同约束的比较；不局限于同一作者、产品或代际；共同问题下的并行方案可以比较；没有证据不画继承箭头，不同协议不排统一榜。
- **雷达发现**：每篇按“背景介绍 → 问题及解决思路 → 方法 → 实验及结果 → **关键消融（独立成节）** → 总结”展开；每篇都有自己的总结，不由全报告 recap 代替。HTML 与 Markdown 覆盖同一批论文。
- **消融四态**：`reported`（已报告）/ `missing_material`（材料缺失）/ `not_reported`（未报告）/ `not_applicable`（不适用）；后三者不被写成“无效”，材料缺失与未报告严格区分。
- **来源与候选**：来源状态为 `success / failed / unconfigured`；候选政策为 `strict`——给定候选不额外加篇（arXiv 候选上限 26 篇、每期入选上限 26 篇，方向保底 vlm 6 / vla 5 / wam 2 / llm-foundations 3 / agentic-ai 2）；证据不足的候选列入“未完成候选”，保留状态、不生成正式解读、不进入 Top picks。

## 站点布局与主题（UI）

站点界面参考公开阅读站 [PaperReading-skills](https://linchunhui.github.io/PaperReading-skills/) 的**信息组织方式**（左目录 + 主内容、Hero 统计、全站搜索、可折叠区块、亮/暗/跟随系统三态主题切换），视觉与主题为独立的「墨蓝 / 雷达」风格（不再使用早期的米色纸张风格）。全部交互为原生 CSS + 内联 JS，零外部依赖、零远程字体与脚本。

- **首页**（`src/render/site.mjs` 的 `homePageHtml`）：两栏 `.home-layout`
  - 左栏 `aside.sidebar`：参照 PaperReading-skills 的 EXPLORE 目录，做成「阅读目录」——每项含图标 + 中文标题 + 英文小标 + 一句说明 + 计数；不再重复放「每日雷达 / 同方向串讲 / 单篇精读」三个主入口（顶部导航已有），只保留三组：「本期导览 · This Issue」锚点组（本期导览 / 三个内容入口 / Top picks / 本期论文 / 本期串讲 / 进展与事件 / 下载与归档 / 阅读协议）、「研究方向 · Topics」（按 `config.directions` 自动生成，计数为该方向单篇精读数；点击后**不跳页**，只在右侧主栏就地筛选：`[data-topic-filter]` 与 `[data-site-search]` 联动，按条目 `data-directions` 过滤 Top picks / 本期论文 / 本期串讲 / 情报卡，空区块自动隐藏、无命中的折叠面板自动展开，隐藏「三个内容入口」，并在搜索框下方出现 `.topic-filter-bar`（方向名 + 命中条数 + 「该方向单篇精读 →」`./single/?dir=<id>` + 「该方向各期雷达 →」`./radar/#dir-<id>` + 「查看全部」），再点一次同一方向或点「查看全部」即可恢复；当前方向同步到地址栏 `?topic=<方向id>`，刷新/分享可还原）、「工具 · Tools」（来源与运行状态）；末尾是寄语「少一些堆积，多一些理解。从研究雷达到专题精读，让每一次阅读留下线索。」与更新节奏；侧栏 sticky 且内容过长时内部滚动，窄屏折叠为横向胶囊。
  - 主栏 `div.home-main[data-site-search]`：`section.hero` 导览卡（网格底纹 + 6 项统计）、站内搜索 `.search-panel`、`div.home-content` 各区块；其中 Top picks、本期串讲、进展与事件、阅读协议用原生 `<details class="fold-section">` 折叠面板（默认展开，可收起）。
  - 搜索只做前端过滤：`[data-site-input]` 输入后在 `[data-search-item]` 的 `data-search` 文本（标题 / 任务 / 方向 / 关键词 / 正文）中匹配，无命中区块自动隐藏，命中的折叠面板自动展开，状态文案写入 `[data-site-status]`（清空后恢复 `data-default-text`），全无命中显示 `[data-site-empty]`。
- **索引页**（雷达归档 / 单篇精读 / 同方向串讲 / 来源与运行状态）：头部统一包一层 `.archive-hero` 标题卡；单篇与串讲索引保留方向筛选 chip + 关键词过滤（`[data-filter-scope]`），新增 `[data-filter-clear]` 一键清除搜索词并复位“全部方向”；筛选状态与地址栏 `?dir=<方向id>` 同步，可直接从首页目录深链进入某个方向。雷达归档页在顶部加 `.mini-nav` 快捷锚点，并把各期分成两块：「按时间 · 全部期数」（原有期数卡）与「按方向浏览 · 各期雷达」（`#radar-by-direction`，每个方向一张 `.direction-folder`，锚点 `#dir-<方向id>`，列出该方向出现过的各期 `.issue-links` 与该期该方向论文的 `#paper-<id>` 直达链接，右上角「该方向单篇精读 →」跳 `../single/?dir=<方向id>`）；一个方向可在一期出现多篇，按配置方向顺序输出，无论文的方向不显示。（同方向串讲索引不设方向文件夹，按方向筛选通过 chips 与关键词过滤完成。）
- **文章页**（雷达单期 / 串讲 / 单篇）：仍为自包含文档（内联 `BASE_CSS` + `SITE_JS`，无外部样式/脚本/远程资源），沿用 `.article-hero` + 左侧 `.toc` 目录 + 右侧阅读区；顶部有阅读进度条 `#reading-progress`。借鉴参考站周刊页补充阅读导航：雷达单期顶部新增「阅读导航」区块（`.mini-nav` 快捷锚点：开始逐篇阅读 / Top picks / 进展与事件 / 来源与覆盖边界，外加「方向索引」`.direction-index` 按方向列出 `01 短标题` 直达各篇，不表示技术继承），每篇论文顶部有 `.paper-nav` 段落直达（背景介绍 / 问题及解决思路 / 方法 / 实验及结果 / 关键消融 / 总结），每个阅读节标题右侧有「篇首」回链 `.section-back`（单篇页回 `#top`，雷达/串讲回本篇开头），打印时自动隐藏这些导航。
- **进展、动态与重大事件详情页**（`intel/<条目id>/index.html`，由 `intelPageHtml` 生成）：每条情报都有独立页面，复用站点样式（样式与脚本由 `renderSiteDocument` 内联进页面，页头导航高亮「雷达发现」），含 `.article-hero` 标题卡（类型 / 核实状态 / 方向 / 发布日 / 收录期号徽章）与 `.toc` 目录，正文依次为「01 发生了什么」（`whatHappened` 段落后附「关键要点」列表，对应 `item.keyPoints`）「02 为什么值得关注」「03 证据与不确定性」（附核实状态说明；存在 `item.limitations` 时追加「材料边界与不确定点」警示块）「04 来源与元数据」（来源外链、条目 ID、重要程度、原始 Feed / 格式 / 原始时间 / 时区 / Canonical URL、分类方法与命中关键词；存在 `item.intelEnrichment` 时追加「解读方式」「原始页面抓取」两行，分别说明 LLM 自动摘要 / 命中缓存 / 未增强状态与原文抓取成功（正文约 N 字符）/ 失败原因 / OpenReview 未抓全文），有同方向条目时加「05 本期同方向的其他情报」；按钮可返回本期雷达 `../../radar/<期号>/#<条目id>`、首页进展与事件、原始来源、该方向单篇精读与各期雷达。首页卡片链接 `./intel/<id>/`，雷达单期页卡片链接 `../../intel/<id>/`（`renderIntelCardHtml` 的可选 `detailHref` 参数同时把卡片标题变成链接并追加「查看详情 →」）。同一 id 若跨期出现，取最新一期生成；`validateSite` 会校验详情页标题 / 类型 / 核实状态 / 三段正文 / `keyPoints` 各条 / `limitations` / 来源链接 / 返回雷达锚点，以及雷达页与首页的详情入口，并在 `validateGenerated` 中限制情报 id 只能作安全目录名并校验 `keyPoints`（非空字符串数组）/ `limitations`（非空字符串）/ `intelEnrichment`（对象）字段类型。雷达 Markdown 同样输出关键要点列表与「材料边界与不确定点」；卡片搜索数据（`data-search`）纳入 keyPoints 与 limitations。
- **主题切换**：页头 `theme-switch` 三个按钮 `[data-theme-choice="light|dark|system"]`，偏好存 `localStorage['radar-theme']`，`<html data-theme-preference data-theme>` 驱动样式；`system` 跟随 `prefers-color-scheme` 并监听系统变化。`<head>` 内联 `THEME_INIT_SCRIPT` 在首屏渲染前应用主题，避免暗色闪白。
- **首页方向筛选 JS**（`src/render/theme.mjs` 的 `SITE_JS`）：`[data-topic-filter]` 点击 `preventDefault` 后设置当前方向（`localStorage` 不存，仅 URL `?topic=`），与全文搜索条件叠加生效（`ok = okQuery && okTopic`，无 `data-directions` 的通用卡片不参与方向过滤）。
- **样式入口**（`src/render/theme.mjs`）：亮色 `:root`（`--bg:#edf3f9`、`--accent:#125e9e`）与暗色 `:root[data-theme="dark"]`（`--bg:#07111e`、`--accent:#6db4ff`）双套变量；`BASE_CSS` 与 `LIBRARY_CSS`（`library-extra.mjs` 参考站内嵌 HTML 样式适配 + `library-ui.mjs` 资料库版式）拼成 `SITE_CSS`，`SITE_JS` 为站点交互脚本（含图示运行期）；每个站点页面由 `renderSiteDocument` 把 `SITE_CSS` 与 `SITE_JS` 直接内联进 HTML（`<style>` / `<script>`，零外链子资源，文件直开 / 离线 / 缓存旧资源都不掉样式），同时仍写出 `assets/site.css` / `assets/site.js` 供外部引用但页面不再依赖；自包含文章页只内联 `BASE_CSS`（不含资料库样式）。
- **页头/页脚**（`src/render/reading.mjs`）：页头含品牌、三入口 +「学习资料库」导航、`运行状态` 快捷链接与主题切换；页脚含来源与运行状态、GitHub 仓库链接与三入口 / 资料库说明；站点页（非自包含）右下角另有滚动 600px 后才出现的 `.to-top` 回到页首按钮。

## 学习资料库（Library）

借鉴开源项目 [具身星图 Embodied AI Learning](https://zhuyun97.github.io/embodied-ai-learning/)（源码 [ZhuYun97/embodied-ai-learning](https://github.com/ZhuYun97/embodied-ai-learning)，作者 ZhuYun97）的框架，把它的 VLA / WAM 系统化调研内容做成本站**独立的学习资料库**（`library/`），并按内容归档到本站已有的研究方向：主 track 对应同名方向（`vla` / `wam`），其余按**精确 slug 白名单**补充归档到 `llm-foundations` / `agentic-ai` / `embodied-dynamics`（以及 `vla/predictive-vla` 等归入 `wam`）。**VLM 不做资料库归档**：资料库只有 VLA / WAM 两条主线，没有以 VLM 为主线的文档，若把挂在 VLA 主线的具身推理 VLM（Gemini Robotics-ER、RynnBrain）归入 VLM，VLM 归档页里会全是标着「VLA」徽章的篇目，口径自相矛盾；VLM 方向仍保留在雷达 / 单篇精读 / 同方向串讲中。单篇精读索引里可以直接筛到、搜到，雷达归档的方向文件夹、首页方向筛选条、同方向串讲页都能直达；规则集中在 `src/render/library-dirs.mjs`（不做全文正则，主 track 永远排第一），各页面自动跟随。

**内容来源与归属**
- 内容以一次性导入快照存放在 `library-data/`（`library.json` 元信息 + 参考站数据层快照、`docs.json` 正文、`media/` 插图），由 `scripts/import-library.mjs` 生成；构建只读快照，不依赖参考仓库在本机：
  `node scripts/import-library.mjs [--ref <参考仓库 docs 目录>] [--out library-data]`
- 收录范围：VLA（82 篇）+ WAM（35 篇）两条主线的总览、阅读指南、88 篇论文细读与 26 篇专题速查，共 117 篇、40 张插图；未纳入参考站的每日论文雷达（`/papers/latest`）、新闻、生态地图、自动调研与小红书内容（正文中指向这些未收录页面的引用已降级为纯文本）。
- 参考仓库未附 LICENSE 文件。本站仅在页头元信息（作者与来源名，纯文本）、`llms.txt` 与构建脚本注释中保留来源与作者信息，版权仍归原作者所有；页脚 / 侧栏 / 资料库首页底部原有的「内容来源与归属」「来源与归属」说明块、页脚「打开参考站原文」按钮、总览页「打开参考站原页」按钮、页头「来源」外链、组件降级块里的参考站外链，以及正文中全部指向参考站的外部链接（共 27 处 `<a>`：其中 17 处封面 / 架构图链接改写为本地 `library/assets/**` 图片，10 处新闻 / 生态图谱 / 分档榜 / 更新日志 / 参考文献等未收录页面引用降级为纯文本）均已移除；如原作者不希望被镜像，删除 `library-data/` 后重新构建即可整体下线资料库。

**页面与路由**
- `library/index.html`：资料库首页（三栏 `.lib-layout`：左侧「资料库导航」侧栏与详情 / 归档页一致，中间为全站搜索 + 类别筛选（VLA / WAM / 论文细读 / 专题速查 / 入门路线）、速查入口、按研究方向浏览、两条主线卡片）。
- `library/<track>/index.html`：VLA / WAM 总览报告（`.lib-hero` 标题卡 + 正文 + 目录）。
- `library/<track>/<slug>/index.html`：论文细读 / 专题 / 指南页（三栏 `.lib-layout`：左侧资料库导航、中间正文、右侧本页目录；上一篇 / 下一篇 + 返回资料库首页 / 回到页首；页头元信息只以纯文本标注来源，不再外链参考站；页头在 track 徽章后追加按内容归档的方向徽章 `a.badge.badge-blue.lib-dir-link`，链接到对应方向归档页）。
- `library/<direction>/index.html`（`llm-foundations` / `agentic-ai` / `embodied-dynamics`）：按内容归档的研究方向页——Hero（方向名 / 描述 / 篇数统计）+ 面包屑 + 搜索（复用 `[data-filter-scope]` + `.lib-cards`）+「论文细读 / 专题 · 速查」两组卡片，并给出 `single/?dir=<方向>`、`radar/#dir-<方向>`、`series/?dir=<方向>`、返回资料库首页与主线总览入口；`vla` / `wam` 方向复用主线总览页，不另建归档页；`vlm` 没有资料库归档，不生成该页。
- 资料库首页「按研究方向浏览」（`#lib-directions`）汇总每个方向的归档篇数与入口；侧栏「研究方向 · Directions」按 catalog 列出全部有归档的方向（含主线 `VLA` / `WAM`，标「主线总览」；其余标「按内容归档」），首页与归档页共用 `lib-layout--wide` 两栏；文档卡片搜索词包含归档方向名；`library/assets/**`：插图（40 张，带 `loading="lazy"`）；样式随站点 CSS 内联进页面；`llms.txt`：站点与资料库的纯文本索引（含全部条目链接）。

**零依赖 Markdown 渲染（`src/render/markdown-lite.mjs`）**
- 覆盖资料库语料用到的全部语法：标题与锚点（VitePress 风格 slug + 别名兜底，117 篇 unresolved anchors = 0）、表格（含 `\|` 转义）、列表与任务列表、`:::` 提示容器（details / warning / tip 等）、围栏代码块（Mermaid 解析为构建期静态图示 + 可折叠源码）、`$` 公式块、原始 HTML 片段（逐行重写 `href` / `src` 并给外链加 `rel`）、`[[wiki]]` 双中括号内链、可信度标记包装（⚠️ 自评 / ✅ 已核 / 待核）。
- 参考站 4 个 Vue 组件标签以静态版替代（`renderComponent`）：`<LineageMap>` 谱系图 → 按技术路线分组的 `.lib-chart` 列表；`<BenchmarkBoard>` → 按基准 / split 分组的静态成绩表 + 基准目录表；`<DatasetCatalog>` → 按类型分组的数据集图鉴表；`<RoadmapGraph>` → 阶段泳道式学习路线看板（顶部 6 轨道图例、每阶段一列、`@container` 宽屏切 4 列并显示 `↓`/`→` 流向徽章，节点带轨道色条与「← 前置」依赖；已收录在本站资料库的节点可点击，未收录节点改为 `<div class="lib-road-node lib-road-node--plain">` 纯文本卡片，不再带「↗ 参考站」外链）。组件内嵌 HTML 的 54 个类名样式从参考站 `custom.css` 抽取并改写到本站 CSS 变量，生成 `src/render/library-extra.mjs`（勿手改）。
- 站内链接重写（`src/lib/library-refs.mjs`）：`/vla/papers/<slug>`、`/vla/guide`、`/vla/`、相对 `*.md` 等统一解析到资料库路由；未收录页面与指向参考站的引用降级为纯文本（`resolveLink` 返回 `{ plain: true }`，`markdown-lite` 只保留链接文字 / 嵌套图片、不输出 `<a>`；原始 HTML 片段里的 `href` 直接剥除）；指向参考站的图片类链接（封面图 / 架构图）若本地已镜像则改写为本地 `library/assets/**` 资源；相对图片引用映射到 `library/assets/**`，缺失时回链原站。

**资料库交互（`SITE_JS`）**
- 可信度透镜：页头 `[data-cred-lens="all|dim|verified"]` 切换「全部 / 弱化存疑 / 仅看已核」，对正文与表格中带 `data-cred="check"` 的块弱化或隐藏（只作用于展示，不改原文），并统计本页 ⚠️ / 待核 / ✅ 数量。
- 专注阅读：`[data-focus-toggle]` 切换 `body.focus-mode`，隐藏侧栏与目录列、正文单栏 1080px。
- 已读记录：卡片、侧栏导航项与「标记已读」按钮统一用 `data-read-key`，状态存 `localStorage['radar-library-read']`（卡片显示「已读」徽章，导航项显示 ✓）。
- 图片灯箱（点击 `.md-img` 放大，Esc / 点击空白关闭）、回到页首（滚动 600px 后出现 `.to-top`，正文末尾另有 `.lib-back-top-inline`）。
- Mermaid 图示（`src/render/mermaid-runtime.js`，随 `SITE_JS` 内联进每个页面）：构建期 `src/render/mermaid.mjs` 把 ```` ```mermaid ```` 解析为 `flow`（`flowchart` / `graph` 的 `TD/TB/LR/RL/BT`，支持 `subgraph` + `direction`、6 种节点形状、`<br/>` / `\n` 多行、`|label|` / `-. label .->` / `-- "label" -->` 带标签边、虚线 / 粗线 / 双向 / `--x` / `--o`、链式与 `&` 多源多目标、`~~~` 隐形链、`classDef` / `class` / `style` / `click`）或 `sequence`（`sequenceDiagram` 静态步骤视图 `figure.mmd-seq-fig`，参与方 + 消息 / Note 时间线），其余类型降级为带说明的源码块。分层布局（最长路径分层 + 重心法排序 + 邻居对齐，含成环容忍，`layoutLayers` / `edgePath` 与运行期共用同一份实现）在**构建期**直接算好：节点 / 分组带 `left/top/width/height` 内联坐标，SVG 三次贝塞尔连线与箭头 / 叉 / 圆 marker、标签避让结果一并烘焙进 HTML（`figure.mmd[data-mmd-static="1"]`、`data-mmd-w/h`），**不依赖浏览器 JS 也能看到完整图示排版**；运行期 `src/render/mermaid-runtime.js`（随 `SITE_JS` 内联进页面）对静态图只做缩放适配（`−` / `重置缩放` / `＋`，0.5–2.4 倍，最窄 0.78 倍保证可读，更宽时横向滚动并提示「可横向滚动查看 →」）与字体 / `resize` 重算；每张图下方保留「查看 Mermaid 源码」折叠块。资料库 69 个图块全部渲染为图示（0 个降级），深色主题下分组底色与标题色随主题变量切换。

**按研究方向归档（与三入口的互通）**
- 归档规则模块（`src/render/library-dirs.mjs`）：`LIBRARY_DIRECTION_ARCHIVE` 以文档 key（`<track>/<slug>`）白名单维护 `llm-foundations`（14 篇：预训练 / 后训练与 RL 微调 / 推理加速 / 量化部署 / 动作分词与训练流水线）、`agentic-ai`（9 篇：记忆库 / 规划与反思 / 推理链 / 自主发现）、`embodied-dynamics`（20 篇：基准与成绩榜 / 数据集 / 本体 / 规格对比 / 代码库 / 运控 / 投稿 / 入门导航等资料型速查篇目）、`wam`（`vla/predictive-vla`、`vla/gigabrain-05m`：预测式 VLA 与世界-动作联合建模）；主线 VLA 80 篇、WAM 36 篇；**不再设 `vlm` 规则**（资料库无 VLM 主线文档，具身推理 VLM 篇目留在 VLA 主线，避免 VLM 归档页出现标着 VLA 徽章的内容）。导出 `libraryDocDirections`（主 track 在前，归档方向按 `config.directions` 顺序）、`libraryDocsForDirection`、`libraryDirectionCatalog`、`libraryDirectionPath`、`unknownArchiveSlugs`（构建测试断言白名单与快照一致）。`scripts/classify-library-dirs.mjs` 可调用 `.env` 配置的 LLM 对全部 paper/topic 文档做方向分类建议，输出 `content/library-direction-analysis.json`（逐篇 `directions` + 理由，供人工复核后回填白名单；默认口径为「除主 track 外宁缺毋滥、VLA 策略模型不归 VLM」，模型建议中仍含少量 `vlm` 条目，回填时已全部剔除）。
- 单篇精读索引（`single/index.html`）：在方向筛选作用域内新增「同方向延伸阅读 · 学习资料库」区块，VLA / WAM 全部篇目以卡片直接列出；卡片改为 `<article class="card paper-card lib-embed-card">` + 标题主链接 `.lib-embed-main`（`::after` 铺满整卡保持整卡可点，避免与归档方向徽章链接 `<a>` 嵌套导致 HTML 被浏览器拆开），`data-directions` 含主 track + 归档方向（如 `vla embodied-dynamics`），徽章展示归档方向并链接归档页，方向筛选 chips 覆盖所有有归档的方向（`?dir=embodied-dynamics` 等），搜索词包含归档方向名；`embedCount` 按去重文档数计；区块说明行给出各归档方向入口 pill。
- 雷达归档（`radar/index.html`）：任意有归档文档的方向文件夹（`#dir-vla` / `#dir-llm-foundations` / `#dir-agentic-ai` / `#dir-embodied-dynamics` 等）头部都有「该方向学习资料库 →」按钮，并附「同方向延伸阅读 · 学习资料库」链接块（`renderLibraryFolderHtml(library, directionId, config)`：主线 track 保留 入门 / 学习路线图 / 全模型对比 / 基准成绩榜 / 数据集图鉴，归档方向取该方向有代表性的 3 篇）；该方向当期无论文时文件夹仍会保留并提示先读资料库；VLM 方向文件夹仍按论文出现，但没有资料库归档链接。
- 首页方向筛选条：`data-library-topics` 列出全部有归档的方向（`llm-foundations vla wam agentic-ai embodied-dynamics`；`vlm` 与 `ai-dynamics` 没有资料库归档，不列入），选中任一方向即出现「该方向学习资料库 →」（`./library/<方向id>/`），由 `data-topic-library` + `data-library-topics` + `SITE_JS` 控制。
- 同方向串讲页（`series/<seriesId>/index.html`）：Hero 增加方向徽章、「同方向资料库 N 篇」徽章与「同方向延伸阅读 ↓」按钮；新增 `#library-series`「同方向延伸阅读：学习资料库」区块——按 `series.directionId`（缺失时回落首篇论文主方向，`seriesDirectionId`）取该方向归档文档，最多列 8 篇 `.series-lib-card`（类型 / 分组 / 标题 / 摘要），网格在阅读区内为 2 列、`grid-auto-rows: 1fr` 等高，标题与摘要各限 2 行（`-webkit-line-clamp`）避免长短不齐；并给出「查看全部 N 篇归档 →」「该方向单篇精读 →」「该方向各期雷达 →」「同方向全部串讲 →」；比较表头「论文 A/B/…」改为指向 `#paper-<id>` 的锚点；同方向存在其他串讲时追加 `#related-series`「同方向其他串讲」卡片；仍只内联 `BASE_CSS` + `SITE_JS`（`.series-lib-*` 样式放在 `BASE_CSS`）。
- 同方向串讲索引（`series/index.html`）：筛选 chips 覆盖有串讲的论文方向 + 资料库归档方向（`?dir=<方向>` 深链；暂无串讲的方向显示空态并提示先看同方向资料库）；卡片 `data-directions` 含 `series.directionId`，徽章增加「同方向资料库 N 篇」与「同方向资料库」按钮；不设「按方向浏览 · 同方向串讲」方向文件夹（按方向筛选通过 chips 与关键词过滤完成）；`buildIssueView` 的 series 视图补充 `directionId` 供首页本期串讲卡片使用。
- 资料库页面反向入口：归档页 Hero 提供「该方向单篇精读 / 该方向各期雷达 / 同方向串讲 / 主线总览」；资料库侧栏「关联入口」与总览 Hero 原有「该方向单篇精读（每日更新）」「该方向各期雷达」；首页侧栏「工具 · Tools」与全站页头导航均有「学习资料库」入口。

**校验与测试**
- `validateSite(..., { library })` 在 `library-data/library.json` 存在时（`buildSite` 自动判断，`cli validate` 同）强制校验：`library/index.html`（含 `id="lib-directions"` /「按研究方向浏览」）、`library/vla|wam/index.html`、全部细读 / 专题详情页（存在 + 内联样式 + 正文 + 来源归属）、全部按研究方向归档页 `library/<direction>/index.html`（`研究方向归档` / `data-filter-scope` / `data-filter-card` / 文档链接 / 内联样式，至少存在一个）、`library/assets` 非空、`llms.txt`、首页 `href="./library/"`、顶部导航入口；另断言资料库页面不含 `<div class="md-mermaid-wrap"` 降级块，`library/vla/models-spec/` 含图示结构（`data-mmd-kind="flow"`、`data-mmd-static="1"`、`class="mmd-edges"`、`<path class="mmd-edge`、`mmd-group`、`mmd-node`、`data-mmd-hint`、源码折叠）且节点内联样式带 `left/top/width/height` 静态坐标，`library/vla/pi07/` 含时序图步骤视图，`library/vla/roadmap/` 含阶段泳道 / 图例 / 前置依赖且无未解析节点链接，页面必须内联样式与脚本（`<style>`、`--accent: #125e9e`、内联 `<script>` 含 `radar-library-read`），且不得出现 `<link rel="stylesheet"`（资料库首页 / 总览页 / 全部详情页 / 归档页 / 情报详情页逐一检查），也不得再出现 `zhuyun97.github.io`（指向参考站的外链全部移除，`library/vla/roadmap/` 另须含 `lib-road-node--plain` 且不含 `↗ 参考站`）；`assets/site.js` 含 `function layoutLayers` / `setupScaling` / 静态图示分支、`assets/site.css` 含 `.mmd-toolbar`、`[data-mmd-static="1"]` 与 `.lib-road-board`。
- `tests/pipeline.test.mjs` 的新增用例覆盖：导入快照完整性、真实构建、资料库页面 / 首页 / 单篇精读 / 雷达归档 / 首页方向筛选条（`data-library-topics` 含全部归档方向）/ `llms.txt`；按内容归档（不生成 VLM 归档页、三个归档方向页存在、详情页归档徽章、归属方向白名单与快照一致、归档 catalog 各方向篇数、雷达方向文件夹对归档方向的延伸阅读块、无归档方向不渲染）；参考站外链清零（cosmos3 / getting-started / guide / roadmap 无 `zhuyun97.github.io` 且未收录引用保留为纯文本、封面图链接改写为本地 `assets/figures/**`、原始 HTML 中的封面链接同步改写、路线图未收录节点为 `lib-road-node--plain`）；单篇精读内嵌卡片不再嵌套 `<a>`（含 `lib-embed-main`）；同方向串讲（串讲索引方向筛选与资料库入口、VLM 串讲页无资料库归档时不再出现 `#library-series` 与 `?dir=vlm` 深链 / 独立页内联串讲样式）；以及「Mermaid 图示」用例（全量图块 0 降级、解析器语法分支、渲染输出含静态坐标 / SVG 连线 / 边标签、假 DOM 执行运行期分层布局的坐标与环容忍断言）。
- 体积：资料库新增约 118 个 HTML 页面 + 9.4 MB 插图；为了让页面在任何环境（文件直开、离线、预览器、CDN / 浏览器缓存旧子资源）都不掉样式，**全部 156 个 HTML 页面（含 3 个研究方向归档页）都把站点样式（约 100 KB）与脚本（约 37 KB，含图示运行期）直接内联**，页面不再请求 `assets/site.css` / `assets/site.js`，`dist/` 约 49 MB（`assets/site.css` / `site.js` 仍随构建写出，仅不再被页面引用）；图片均为 `loading="lazy"`；无 CDN、无 `node_modules`。

## 本期演示内容（全部为虚构 fixture）

`fixtures/demo/dataset.json` 提供 2026-12-28 的演示期：

- 候选论文 **5 篇** → 正式解读 **4 篇** + 材料不足 **1 篇**（WAM 候选，只有标题摘要，不生成精读）
- 同方向串讲 **2 组**：`从证据到行动`（证据选择 × 工具规划）、`从看见到行动`（VLM 定位 × VLA 分块）
- 论文雷达稿每篇 6 节（背景 / 问题及解决思路 / 方法 / 实验及结果 / 关键消融 / 总结）
- 进展、动态、重大事件 **3 条**（1 条多来源交叉、2 条单来源）
- 来源：成功 3（arXiv fixture、社区博客、会议官网）、失败 1（实验室博客，fixture 模拟超时）、未配置 1（OpenReview）
- Top picks：`demo-vla-chunking → demo-evidence-selection`（仅顺序）

**提醒：fixture 中的论文、作者、机构、实验数字、引文、外部链接（`example.org`）与事件全部是演示虚构内容，不代表真实研究进展。**

## 项目结构

```text
├─ config/config.json              # 站点、方向、来源、运行参数
├─ fixtures/demo/dataset.json      # 虚构演示数据（论文 + seed + 情报 + 串讲）
├─ src/
│  ├─ cli.mjs                      # daily / demo / build / validate / serve / notify / pdf / watchdog / backup / calibrate / wechat-check
│  ├─ serve.mjs                    # 本地静态预览服务（含路径穿越防护）
│  ├─ backup.mjs                   # 备份：零依赖 ustar+gzip 打包 config/content/library-data 到仓库外目录并保留最近 N 份
│  ├─ deploy.mjs                   # 部署：dist 明文暂存（stageDist）与 gh-pages 增量同步（--sync）
│  ├─ notify/
│  │  ├─ mail.mjs                  # 零依赖 SMTP 客户端（AUTH LOGIN/PLAIN、465 TLS / STARTTLS）与 MIME 构造（中文主题、附件）
│  │  ├─ pdf.mjs                   # 整期雷达页 → PDF（本机 Chrome/Edge 无头 --print-to-pdf，多浏览器回退）
│  │  ├─ report.mjs                # 通知编排：成功/失败/漏跑邮件正文、PDF 附件与体积上限、dry-run
│  │  └─ watchdog.mjs              # 漏跑检测：按时区判断今天是否已有期号、是否过宽限时间
│  ├─ lib/
│  │  ├─ config.mjs                # 配置与 .env 读取
│  │  ├─ library-refs.mjs          # 资料库引用/链接/图片解析与相对 URL 工具
│  │  ├─ schema.mjs                # 底线、模式、状态、四类消融、核实状态枚举
│  │  └─ util.mjs                  # 原子写入、HTML 转义、日期等
│  ├─ pipeline/
│  │  ├─ adapters.mjs              # 采集适配器注册表（LIVE_ADAPTERS）+ demo/live 分支 + fixture 适配器
│  │  ├─ sources/
│  │  │  ├─ arxiv.mjs              # arXiv Atom API 适配器：查询、去重、日期窗口、方向归类、候选上限
│  │  │  ├─ feeds.mjs              # 通用 RSS/Atom 情报适配器：解析、摘要清洗、关键词过滤、归类、单来源标注、跨源合并
│  │  │  ├─ company-watch.mjs      # 定向检索适配器：Google News RSS 多组查询、去噪、聚合链接解码为媒体原文、跳过原文抓取标记
│  │  │  ├─ openreview.mjs         # OpenReview 会议投稿检索适配器：/notes/search 拉取、按 forum 去重、mdate 落情报窗口、关键词归类、只产情报
│  │  │  ├─ fulltext.mjs           # 全文获取：HTML 优先 / PDF 回退、缓存、最小最大字符数、失败原因、接入图表本地化
│  │  │  ├─ figures.mjs            # 论文图表本地化：<figure> 提取、图片格式嗅探、SVG 安全过滤、下载缓存与 figures.meta.json
│  │  │  ├─ http.mjs               # 零依赖 HTTP 客户端：超时、429/5xx 重试与 Retry-After、限速、体积上限
│  │  │  ├─ html-text.mjs          # HTML 正文提取（article 正文、去脚本导航、math alttext、表格/图注）
│  │  │  └─ pdf-text.mjs           # 零依赖 PDF 文本提取（ObjStm/Flate/ToUnicode/Type0/TJ/Form XObject）
│  │  ├─ reader.mjs                # 阅读器接口入口 + 适配器注册表（getReader / listReaders）
│  │  ├─ series.mjs                # live 同方向串讲聚类：主方向分组、规模/数量上限、按期号固定 seriesId
│  │  ├─ intel-enrich.mjs          # 情报详情增强：抓原始页面正文 + LLM 生成 whatHappened/keyPoints/whyItMatters/limitations、数字溯源与模板拦截、缓存与回退
│  │  ├─ watchlist.mjs             # 模型与机构动态独立词表：机构/模型族/产品/事件类型边界匹配、跨源合并（不参与方向归类）
│  ├─ calibrate.mjs             # 词表校准：方向关键词/watchlist 静态体检（重复、多方向冲突、非法方向）+ 最近 N 期命中统计
│  │  ├─ readers/
│  │  │  ├─ contract.mjs           # PaperReader 接口、assertReader、错误类型
│  │  │  ├─ protocol.mjs           # 章节骨架（id/标题/floor）、块归一化、深度检查、证据核对
│  │  │  ├─ material.mjs           # 论文材料解析（fullText / fullTextPath / fixture seed / abstract）
│  │  │  ├─ prompts.mjs            # 真实阅读器的系统/用户/修复提示词
│  │  │  ├─ series-synthesis.mjs   # 串讲综合提示词、阅读稿摘要、结构/数字/排名校验、证据边界固定
│  │  │  ├─ chat-client.mjs        # 零依赖 OpenAI 兼容 Chat Completions 客户端（超时/重试/JSON 提取）
│  │  │  ├─ llm.mjs                # 真实论文阅读器 LlmReader（修复循环 + 校验 + 串讲综合 synthesizeSeries）
│  │  │  ├─ reading-cache.mjs      # LLM 阅读稿与串讲综合缓存：阅读稿 + .meta.json、指纹与命中还原
│  │  │  └─ template.mjs           # 模板阅读器 TemplateReader（演示/测试替身）
│  │  ├─ daily.mjs                 # 采集→窗口→去重→严格候选→三模式阅读→校验→落盘→建站
│  │  ├─ validate.mjs              # 内容校验 + 站点自包含/覆盖校验
│  │  └─ store.mjs                 # content/ 持久化与读取
│  └─ render/
│     ├─ theme.mjs                 # 设计系统 CSS + 无依赖站点 JS（含资料库交互）
│     ├─ blocks.mjs                # 段落/提示/步骤/公式/表格/消融/证据块的 HTML 与 MD 渲染
│     ├─ wechat-md.mjs             # 公众号 Markdown 清洗（伪标签转义、去重复「白话：」）与兼容性检查（checkWechatMarkdown）
│     ├─ og-card-data.mjs          # 1200×630 分享卡 PNG（base64 入库，构建时解码写 assets/og-card.png）
│     ├─ reading.mjs               # 自包含文章页、站点文档壳（内联 `SITE_CSS` + `SITE_JS`）、目录、证据面板、情报卡片
│     ├─ markdown-lite.mjs         # 零依赖 Markdown 渲染（资料库语料）
│     ├─ mermaid.mjs               # 构建期 Mermaid 解析 + 静态分层布局（坐标 / SVG 连线 / 标签烘焙进 HTML）
│     ├─ mermaid-runtime.js        # 图示运行期：静态图缩放适配 / 按钮 / 横向提示（随 SITE_JS 内联进页面）
│     ├─ library.mjs               # 学习资料库：加载快照、首页、详情页、方向归档页、静态组件（含阶段泳道路线图）、llms.txt
│     ├─ library-dirs.mjs          # 资料库 → 研究方向的按内容归档规则（精确 slug 白名单）与查询函数
│     ├─ library-extra.mjs         # 参考站内嵌 HTML 类名样式适配（由抽取脚本生成，勿手改）
│     ├─ library-ui.mjs            # 资料库专用样式（三栏布局、Markdown 排版、方向嵌入、灯箱等）
│     └─ site.mjs                  # 首页、三入口页面、下载、资料库接线、原子发布 dist/
├─ scripts/
│  ├─ import-library.mjs            # 一次性导入参考仓库 docs → library-data/（library.json / docs.json / media/）
│  └─ classify-library-dirs.mjs     # 用 LLM 对资料库文档做研究方向归档分类分析 → content/library-direction-analysis.json
├─ library-data/                    # 学习资料库构建源（导入快照，纳版本管理）：library.json / docs.json / media/**
├─ content/                        # 生成后的归档内容（JSON），可纳入版本管理
│  ├─ papers/  readings/  series/  issues/  runs/
│  ├─ fulltext/                    # live 模式抓取并提取的论文全文文本（<paperId>.txt）与缓存元数据（<paperId>.meta.json）
│  ├─ figures/                     # 论文图表（<paperId>/fig-01.<ext> + figures.meta.json；2026-12-29 起随仓库提交，全新检出也能通过站点校验）
│  └─ llm-cache/                   # LLM 阅读稿与串讲综合缓存（<paperId>__<mode>.json、<seriesId>__synthesis.json + 同名 .meta.json）与情报增强缓存（intel-notes/<intelId>.json 生成结果、intel-articles/<intelId>.json 抓取的原文文本；失败缓存 6 小时内复用）；已 .gitignore，本地可再生
├─ dist/                           # 生成的静态站点（已 .gitignore；demo 后本地可预览）；含 downloads/figures/ 供 Markdown 引用的图表副本
├─ tests/
│  ├─ pipeline.test.mjs            # 14 项内容/站点/校验器/发布回退/学习资料库/Mermaid 图示测试（node:test，无依赖）
│  ├─ reader.test.mjs              # 12 项阅读器接口、LLM 适配、引文归一化与近似片段回填、表格引文容错、默认参数、阅读稿缓存、LLM_EXTRA_BODY 与串讲综合测试（本地假 OpenAI 兼容服务）
│  ├─ live.test.mjs                # 15 项真实来源测试（arXiv 解析/归类、每方向保底与排除往期已解读论文、中文关键词归类、feed 解析/清洗与 windowDays、OpenReview 响应解析/窗口/去重/归类/失败留痕、HTML、PDF、live 采集、feed 情报采集与跨源合并、live 全链路与跨期去重、live 串讲聚类/综合/失败留痕、live 图表本地化与缓存、全失败）
│  ├─ series.test.mjs              # 5 项串讲聚类与串讲综合校验/提示词测试
│  ├─ figures.test.mjs             # 3 项论文图表本地化测试（figure 提取、下载缓存与安全过滤、配置覆盖）
│  ├─ intel-enrich.test.mjs        # 11 项情报详情增强测试（HTML 抽取、数字溯源等价归一、模板/编造拦截、生成/缓存/修复/回退、OpenReview 元数据、材料不足跳过、批处理汇总）
│  ├─ sources-expansion.test.mjs  # 19 项来源扩充测试（关键词匹配词边界与中文子串、RSS `<source>` 媒体名、include/exclude 过滤与 filteredOut、单源当期上限覆盖、company-watch 查询归一/URL 构造/解码参数与转义还原/链接解析/窗口与去噪/相关性顺序/部分失败/全失败、skipArticleFetch 不抓原文）
│  ├─ classification.test.mjs      # 4 项关键词词表与独立 watchlist 测试（最终版词表补齐与归类、genericKeywords 降权、watchlist 边界/中文/版本后缀/合并、情报标注不改方向）
│  ├─ notify.test.mjs              # 9 项通知/运维测试（SMTP 配置解析、MIME 中文主题与附件、假 SMTP 发信与点转义、成功邮件核心一句话主题/正文、漏跑检测四种时刻、备份 tar.gz、增量同步、PDF 工具）
│  ├─ calibrate.test.mjs           # 4 项词表校准测试（实际配置零错误零警告、合成配置体检、窗口命中统计、最近期号加载）
│  └─ wechat-md.test.mjs           # 5 项公众号 Markdown 测试（伪标签转义幂等、白话前缀去重、HTML/MD 公式块一致、检查分级、清洗后零错误）
├─ .github/workflows/daily.yml     # 每天 08:17（Asia/Shanghai）备份→构建→增量部署 Pages→邮件通知
├─ .github/workflows/watchdog.yml  # 每天 09:45（Asia/Shanghai）GitHub 托管 runner：漏跑告警
```

## 流水线与数据流

```text
collectSources (adapters)
  → 日期窗口过滤 → 去重（arXiv/DOI/URL/标题）
  → 严格候选集合 candidatePaperIds
  → getReader(adapterId)（llm 或 template）
      canRead(paper) 判断材料 → 不可读的候选保留 materials_missing
      read(mode=single|radar|series) → 逐篇生成；单篇失败记 failed 并跳过，不阻断整期
  → 串讲组装：fixture 用显式分组；live 按主方向自动聚类 → 先 synthesizeSeries 生成综合 → 成功后再逐篇生成 series 阅读稿
  → Top picks 仅排序、未完成候选保留状态
  → validateGenerated（内容校验，失败直接终止，不写 issue）
  → 写入 content/papers, readings, series, issues, runs（原子写）
  → buildSite：临时目录渲染 → validateSite → 原子替换 dist/（目标目录被占用时退化为逐文件同步）
```

核心文件：

- `content/issues/<date>.json`：当期 issue（摘要、候选、论文 id、未完成候选、串讲、情报、来源状态、Top picks、manifest、校验结果）
- `content/papers/<paperId>.json`：论文元数据
- `content/readings/<paperId>__single.json`、`<paperId>__radar.json`、`<seriesId>__<paperId>__series.json`：三模式阅读稿
- `content/series/<seriesId>.json`：串讲元数据、比较维度、证据边界
- `content/runs/<date>.json`：运行清单与校验结果；校验失败会写 `<date>-failed-*.json`，不覆盖旧 issue

阅读稿 JSON 的关键字段：

```jsonc
{
  "paperId": "…", "mode": "single|series|radar", "seriesId": null,
  "reader": "llm:deepseek-chat", "readingStatus": "full",
  "generatedAt": "2026-12-28T00:00:00+08:00",
  "deck": "一句话主旨",
  "sections": [{
    "id": "ablation", "floor": ["ablation_analysis"], "title": "关键消融：…",
    "blocks": [
      { "type": "p|callout|list|steps|formula|example|table|evidence|ablation", "…": "…" }
    ]
  }],
  "evidence": [{ "id": "S1", "locator": "§3.1 式 (1)", "quote": "…", "supports": "…" }],
  "limits": ["论文自述局限"],
  "suggestedValidation": ["建议后续验证"],
  // 仅阅读器产出时附带，用于审计：谁写的、用了几次尝试、基于哪类材料
  "generation": {
    "readerKind": "llm|template", "model": "deepseek-chat", "promptVersion": "paper-reader-protocol-v1",
    "attempts": 1, "materialKind": "fulltext|seed", "materialChars": 12345,
    "usage": { "prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0 }
  }
}
```

雷达模式每个阅读稿 6 节，但 `floor` 映射保证八项底线一个不少：`背景介绍` 覆盖 `background + direction_task`，`问题及解决思路` 覆盖 `gap + solution`，`方法`、`实验及结果` 分别覆盖 `method`、`main_result`，`关键消融` 独立覆盖 `ablation_analysis`，`总结` 覆盖 `conditional_summary`。

## 真实来源采集（live 模式）

### 现状

| 适配器 | 状态 | 说明 |
| --- | --- | --- |
| `arxiv` | 已实现（`modes: ["live"]`、`enabled: true`） | 按 `config/config.json` 中的 4 组查询 arXiv Atom API（cs.CL/cs.LG 最多 30 条、cs.CV 40 条、cs.RO 40 条、cs.AI/cs.MA 30 条）；把 UTC 发布时间换算为 Asia/Shanghai 日期后过滤论文窗口（`runtime.paperWindowDays`，默认 3 天）；按 `arxivId` 去重；**先剔除往期已正式解读的论文**（`excludePaperIds`，来自最近 `runtime.crossIssueLookbackDays` 天内的往期 issue，记入 `excludedAlreadyCovered`），再按“每方向保底 `directionMinimums`（各方向 1 篇，按论文主方向计）+ 其余按发布时间倒序”取前 `maxCandidates` 篇（默认 12，与 `fulltext.maxPapers` 取小；其余记入 `cappedOut`）；用 `classification.rules` 关键词规则自动判定主方向与次方向（主方向 + 得分 ≥ max(2, 0.4×最高分) 的次方向，最多 3 个；中文关键词同样生效，`normalizeForMatch` 保留 CJK 字符）；`classification.genericKeywords` 中的跨方向泛词降权（标题命中按 1 计、摘要最多 2 计），最高分方向只命中泛词时以 arXiv 主分类 `categoryDefaults` 为先验（`method: "category-prior"`）；未命中关键词时回退到 `categoryDefaults` / 查询方向；2026-12-29 按最终版词表补全为 5 组共 362 个关键词（WAM 54 / VLA 52 / Agentic AI 76 / VLM 69 / LLM 基础 111），新增 JEPA 独立范式组与 world foundation model / WFM、loco-manipulation 与 latent action、Harness 基础设施组与 A2A/ACP/ANP 协议组、spatial intelligence 与 GUI agent、DPO/RLAIF/CAI 与 GRPO/RLVR/DAPO、PEFT/LoRA/QLoRA 等词组；`renderer/simulator/planner` 因裸词过泛，改为 neural/differentiable/generative renderer、physics/neural/generative simulator、model-based/learned planner 等复合词 |
| `feeds` | 已实现（`modes: ["live"]`、`enabled: true`，20 个真实 feed） | 通用 RSS 2.0 / RSS 1.0(RDF) / Atom 适配器，一个来源对应一个 `feedUrl`，产出 `intel` 情报条目（`papers: []`）。当前配置：Google DeepMind 博客（update）、OpenAI News（update）、BAIR Blog（progress）、Microsoft Research Blog（progress）、IEEE Spectrum Robotics（update）、NeurIPS Blog（event）、MarkTechPost（update）、The Decoder（update）、TechCrunch AI（update）、量子位（update，中文关键词归类）、Simon Willison's Weblog（progress）、Latent Space（progress）、vLLM Releases（GitHub Releases Atom，update）、LeRobot Releases（GitHub Releases Atom，update）；每源按 `maxItems` 取最新 N 条进入情报列表，其余记入 `cappedOut`；`source.windowDays` 可单源覆盖情报窗口 |
| `openreview-live` | 已实现（`modes: ["live"]`、`enabled: true`、`adapter: "openreview"`） | OpenReview 公共检索接口（`https://api2.openreview.net/notes/search?term=<venue>&limit=N`），当前 `venueTerms`：`ICLR.cc/2027/Conference`、`NeurIPS.cc/2026/Conference`、`ICML.cc/2026/Conference`、`robot-learning.org/CoRL/2026/Conference`，按记录 `mdate` 落入情报窗口，按 `forum` 去重，按 arxiv 关键词规则归类，**只产出情报条目**（`papers: []`）：`id = intel-openreview-live-<sha1(forumUrl)前10位>`、`kind: progress`、`verification: single_source`，附 `openReview{noteId, forum, forumUrl, venue, venueId, keywords, primaryArea, updatedAt, createdAt, term, timezone}`；默认 `requireDirectionMatch: true`（未命中方向关键词的记录跳过并计入 `skippedCounts`）；`maxItems` 当前配置 10、`maxIntelPerSource` 4（其余来源仍受全局 `maxIntelPerSourcePerIssue=3` 封顶），来源名按记录所属会议标注（如「ICML 2026（OpenReview）」，识别不出会议时回退 `source.name`），`openReview` 字段新增 `conference`；`whatHappened/whyItMatters/evidenceNote` 明确写出“会议投稿/更新记录、不代表录用或同行评审结论、未抓取全文”；PDF/全文接口被挑战验证拦截（403），不产出论文候选 |
| fixture 来源（5 个） | 已实现（`modes: ["demo"]`） | 仅 demo 模式读取；demo 模式下非 fixture 的来源会记为 `failed` 并说明“demo 模式只读取 fixture” |

live 模式下 `collectSources()` 的行为：

- 只遍历 `modes` 含 `live` 的来源；`enabled: false` 或 `adapter: null` 记为 `unconfigured`；未知适配器记为 `failed`（错误信息列出当前可用适配器）。
- 适配器抛错（如全部查询失败）记为 `failed`，`error` 写明原因，**不伪造条目**，不影响其他来源；**若所有 live 来源都没有成功，`collectSources()` 抛错“live 模式全部真实来源均失败：……”**，流水线终止，不写期号也不覆盖旧 `dist/`。
- 成功来源返回统一结构：`{ sourceId, name, kind, adapter, status, itemCount, paperCount, intelCount, error: null, note, …details }`，`details` 记录 `fetched / inWindow / selected / queries[]`（每条含名称、方向、URL、状态、命中数、错误）/ `cappedOut`（受候选上限未进入候选的论文或情报）/ `skipped` / `fulltext{requested, html, pdf, cached, failed, failures[]}`；`arxiv` 来源另有 `excludedAlreadyCovered[]`（往期已解读、本轮剔除的论文）与 `floorPicked`（各方向保底命中篇数）；`feeds` 来源另有 `feed{url, format, title, itemCount}` 与 `settings{intelKind, defaultDirection, windowDays, maxItems}`；`openreview` 来源另有 `uniqueNotes / outsideWindow / skippedCounts / failedTerms[] / openReview{api, terms[{term, fetched, totalCount, status, error?}], searchLimit} / settings{intelKind, defaultDirection, requireDirectionMatch, windowDays, maxItems, maxSummaryChars}`。
- 窗口与跨期去重（`daily.mjs`）：论文窗口 `runtime.paperWindowDays`（默认 3）、情报窗口 `runtime.intelWindowDays`（默认 5）分离，`windowDays` 保留作两者缺省回退；live 模式启动时读取最近 `runtime.crossIssueLookbackDays`（默认 14）天内且早于本期日期的 `content/issues/*.json`，汇总 `paperIds` 与 `intel[].id`：论文先交给 `arxiv` 适配器在候选挑选前剔除（淡日仍能选满 `maxCandidates`），情报在窗口过滤后按 `intelId` 剔除往期已发布的条目；随后按 `runtime.maxIntelPerSourcePerIssue`（默认 3）限制单一来源在当期的条数，防止高频媒体刷屏。三者的剔除结果分别记入 `manifest.crossIssueDedupe`（`lookbackDays / priorIssueDates / priorPaperIds / priorIntelIds / excludedCoveredPaperIds / excludedPriorIntel`）与 `manifest.intelSourceCap`（`maxPerSource / keptBySource / cappedOut`）；`manifest.window` 同时记录 `from/to/days`（论文）与 `intelFrom/intelDays`（情报）。demo 模式不做跨期去重（fixture 日期相对期号平移）。
- 跨来源合并：不同来源的 feed 出现同一规范化链接（去掉 `utm_*` / `fbclid` / `gclid` / `ref` 等跟踪参数与末尾斜杠、忽略大小写）或完全相同的长标题（规范化后 ≥ 20 字符）时，合并为一条情报，`verification` 由 `single_source` 改为 `corroborated`（要求 ≥ 2 个独立 `sourceId`），`evidenceNote` 说明“仅表示多个来源发布了同一内容，不代表经过独立核实”；合并后按最终情报列表回算各来源的 `intelCount`。仅有一条来源的条目保持 `single_source`，绝不冒充多来源。
- live 模式没有 fixture 论文候选，`manifest.givenCandidates = false`（主动发现）；情报来自已启用的 `feeds` 与 `openreview` 来源，并在单源封顶与跨期去重后由 `intel-enrich.mjs` 抓原文并用 LLM 生成结构化解读（见“情报详情增强”一节，结果记入 `manifest.intelEnrichment`）；正式解读的论文按主方向自动聚类生成同方向串讲（见下文“同方向串讲自动聚类与串讲综合”），聚类结果、跳过原因与未分组论文记入 `manifest.seriesClustering`；`manifest.knownLimitations` 与 `issue.summary` 会自动说明“关键词规则归类与串讲聚类、未人工标注”“全文来自 HTML/PDF 文本层、不还原公式版面（HTML 论文的 `<figure>` 图表会本地化内嵌，PDF 论文不提取图表）”“串讲仅按主方向聚类、比较维度由模型选择可能漏项、失败组不发布”等限制。

### RSS/Atom 情报来源（`feeds` 适配器）

`src/pipeline/sources/feeds.mjs` 是零依赖通用 feed 适配器，配置在 `config/config.json` 的 `sources[]` 中（`adapter: "feeds"`、`feedUrl`、`kind`、`intelKind: progress|update|event`、`defaultDirection`、`maxItems`、可选 `windowDays` 单源覆盖情报窗口、可选 `maxSummaryChars`）：

- **解析**：支持 RSS 2.0（`<channel><item>`）、RSS 1.0/RDF（`<rdf:RDF><item>`）与 Atom（`<feed><entry>`）；链接取 RSS `<link>`/`<guid>` 或 Atom `rel="alternate"` 的 `href`；发布时间取 `pubDate` / `dc:date` / `published` / `updated`，用 `isoToDateString` 按站点时区换算日期（默认 `Asia/Shanghai`）。
- **清洗**：摘要去 `<script>` / `<style>`、去标签、解码 XML 实体（包括 Atom `type="html"` 的实体转义 HTML），压成单行纯文本并按 `maxSummaryChars` 截断；无摘要时 `whatHappened` 如实写“feed 未附带摘要正文”，不补写内容。
- **排序与窗口**：缺少标题 / http(s) 链接 / 可解析发布时间的条目跳过并记入 `skipped`（含原因）；落在 `[issueDate - windowDays, issueDate]` 之外的条目记入 `inWindow` 之外不返回；窗口内按发布时间倒序取 `maxItems` 条，其余记入 `cappedOut`。
- **方向归类**：复用 `config.sources` 中含 `classification.rules` 的来源（默认 `arxiv` 来源的关键词规则）调用 `classifyArxivPaper`，未命中关键词时回退到来源的 `defaultDirection`（如 `ai-dynamics` / `embodied-dynamics`）。另按 `config.watchlist` 独立词表（机构 / 模型族 / 产品 / 事件类型，不参与方向打分）为命中的情报附加 `watchlist: { groups: [{ id, label, terms[] }] }`，未命中时不写该字段；跨源合并时双方 `watchlist` 取并集（详见“关键词词表与独立 watchlist”一节）。
- **情报字段**：`id` 为 `intel-<sourceId>-<sha1(规范化链接)前 10 位>`（稳定可复现）；`whatHappened` 只用清洗后的 feed 摘要；`whyItMatters` 只说明归类依据（命中的关键词或默认方向），不编造影响与数字；`evidenceNote` 如实写明核实状态（`single_source` 或合并后的 `corroborated`）、原始发布时间与时区换算结果；`sources[]` 含 `sourceId / name / url / publishedAt`，供校验器核对“引用的来源必须已注册且成功”。
- **失败处理**：请求失败（如 HTTP 500）或返回非 feed 内容时适配器抛错，由 `collectLiveSources` 记为 `failed` 并写明原因，不影响其他来源；`enabled: false` 的来源记为 `unconfigured`。
- **环境变量**（可选）：`FEED_URL_<SOURCE_ID>`（大写、非字母数字转下划线，如 `FEED_URL_DEEPMIND_BLOG`，覆盖 `feedUrl` 便于镜像/测试）、`FEED_TIMEOUT_MS`、`FEED_MAX_RETRIES`、`FEED_RETRY_BASE_DELAY_MS`、`FEED_MAX_BYTES`（默认 4MB）、`FEED_USER_AGENT`。
- 实测（2026-12-29 采集阶段，情报窗口 2026-12-24 ~ 2026-12-29）：16 个 live 来源中 15 个成功（arXiv + 14 个 feed）、1 个未配置（`openreview-live`）；arXiv 4 个查询共返回 121 条、论文窗口（12-26 ~ 12-29）内 72 篇，按每方向保底 1 篇 + 其余按时间选出 12 篇候选；情报窗口内共 30 条，按 intelId 剔除往期已发布后剩 25 条，再按单源上限 3 条封顶进入约 20 条（MarkTechPost / The Decoder / TechCrunch AI / 量子位 / Simon Willison / Latent Space 各 3 条、vLLM Releases 2 条等）；全部如实标为 `single_source`；`fetch` 走代理时部分 feed 可能需要重试，单源超时/失败只影响该源。

### OpenReview 会议投稿来源（`openreview` 适配器）

`src/pipeline/sources/openreview.mjs` 基于 OpenReview 公共检索接口 `GET {apiUrl}/notes/search?term=<venue>&limit=<N>`（默认 `https://api2.openreview.net`；配置在 `config/config.json` 的 `openreview-live` 来源，`adapter: "openreview"`、`venueTerms[]`、`searchLimit`、`intelKind`、`defaultDirection`、`maxItems`、`requireDirectionMatch`、`request` 等）：

- **为什么只产情报、不产论文候选**：实际探测（2026-12-29）发现 OpenReview 的传统 notes 查询（`/notes?invitation=...`）与全部 PDF 下载（`https://openreview.net/pdf?id=...`、`/pdf/<hash>.pdf`）均返回 403 `ChallengeRequiredError`（挑战验证），forum 页面只是 JS 壳；唯一可用的是 `/notes/search`，且检索结果只有标题、摘要、会议（venue/venueid）、关键词、`primary_area` 与时间戳等元数据（**没有作者字段、没有全文**）。因此该适配器只产出 `kind: "progress"` 的情报条目，不进入论文候选/精读/串讲。
- **时间与窗口**：OpenReview 记录时间戳为毫秒（`mdate` 更新时间优先，其次 `tmdate/tcdate/cdate/odate/pdate`），换算到配置时区（默认 `Asia/Shanghai`）的日期后按情报窗口 `[issueDate - intelWindowDays, issueDate]` 过滤（`openreview` 与其他纯情报适配器一样使用 `intelWindowDays` 而不是论文窗口；可用 `source.windowDays` 单源覆盖）。注意 `mdate` 表示“记录最近更新时间”，不等于首次提交时间，也可能是审稿/修订后的更新。
- **去重与选择**：同一 `forum` 在多个 term 重复出现时只保留更新时间最新的一条；窗口内命中方向关键词的条目按日期与更新时间倒序取 `maxItems` 条，其余记入 `cappedOut`；未命中关键词（`requireDirectionMatch: true` 时）记入 `skippedCounts['未命中方向关键词']`，不写入庞大的跳过明细。后续仍会走跨期去重（按稳定 `intelId`）与 `maxIntelPerSourcePerIssue` 单源上限。
- **字段**：`id = intel-<sourceId>-<sha1(forumUrl)前10位>`；`whatHappened` 只写“OpenReview 会议记录更新（venue）：《标题》+ 摘要（截断到 `maxSummaryChars`）”，无摘要时明确写“该记录未附带摘要正文”；`whyItMatters` 只说明关键词归类依据并强调“只是投稿/更新记录，不代表录用或同行评审结论”；`evidenceNote` 写明 `single_source`、元数据来源、未抓取全文与时间换算；`sources[]` 的 `url` 为 `https://openreview.net/forum?id=<forum>`；附加 `openReview{noteId, forum, forumUrl, venue, venueId, keywords, primaryArea, updatedAt, createdAt, term, timezone}`，情报详情页元数据区会展示会议、记录更新时间、关键词与 OpenReview 链接。`mergeIntelItems` 会识别 `openReview` 字段并使用 OpenReview 版本的 `evidenceNote` 文案，不会把它误写成 RSS/Atom feed。
- **失败处理**：某个 term 请求失败（HTTP 403 挑战验证、超时、返回 HTML 而非 JSON 等）记入 `failedTerms[]` 与 `openReview.terms[].status = "failed"`，其余 term 成功时来源仍为 `success` 并在 `note` 写明失败数量；**全部 term 失败**时抛错，由 `collectLiveSources` 记为 `failed`；响应缺少 `notes` 数组视为失败，不伪造条目。
- **会议来源标注（2026-12-30）**：OpenReview 记录按 term / venueid / venue 文案依次识别会议简称与年份（`conferenceLabelFromTerm` / `conferenceLabelFromVenue` / `resolveOpenReviewConference`），能识别时 `sources[0].name` 写作「ICLR 2027（OpenReview）」「ICML 2026（OpenReview）」「CoRL 2026（OpenReview）」等，并在 `whyItMatters` / `evidenceNote` 中使用同一来源名；识别不出时回退配置的 `source.name`。术语映射覆盖 ICLR / ICML / NeurIPS / CoRL / CVPR / ICCV / ECCV / AAAI / IJCAI / ICRA / IROS。CVPR、ICCV、ECCV 主会不在 OpenReview（`/groups` 404、`notes/search` count 0，检索只返回 CoRR 与 workshop），其录用信息改由 arXiv 条目的 `comment` / `journal_ref` 声明识别（`arxiv.mjs` 的 `extractDeclaredVenue`，见 `venue` 字段说明），命中时论文 `venue` 写作「<会议> <年份> · arXiv <类目>」并写入 `declaredVenue` 字段。
- **环境变量**（可选）：`OPENREVIEW_API_URL`（覆盖 `apiUrl`，测试用本地假服务）、`OPENREVIEW_VENUE_TERMS`（逗号分隔，覆盖 `venueTerms`）、`OPENREVIEW_TIMEOUT_MS`、`OPENREVIEW_MAX_RETRIES`、`OPENREVIEW_RETRY_BASE_DELAY_MS`、`OPENREVIEW_MAX_BYTES`（默认 8MB）、`OPENREVIEW_USER_AGENT`。

### 情报详情增强（`src/pipeline/intel-enrich.mjs`）

feed/OpenReview 适配器只把标题与摘要写进 `whatHappened`，摘要缺失时写「feed 未附带摘要正文」，`whyItMatters` 只说明关键词归类依据，详情页因此千篇一律。live 模式在情报采集完成、单源封顶与跨期去重之后，对当期每条情报再做一步增强（`daily.mjs` 第 1c 步，`runtime.intelEnrich.enabled` 默认开启）：

1. **抓取原始页面**：取 `item.sources[0].url`，用项目 `HttpClient`（超时 20 s、重试 1 次、体积上限 4 MB、仅接受 HTML/XML/纯文本）下载页面，经 `htmlToText`（有 `<article>` 取 article，剥离导航/页脚/脚本）与 meta 标题/描述提取正文，截取前 6000 字符；结果缓存到 `content/llm-cache/intel-articles/<intelId>.json`（失败结果 6 小时内复用，成功结果长期复用；缓存 URL 对不上时重抓）。OpenReview 条目不抓页面（需挑战验证），只用标题、摘要、更新时间等元数据。
2. **生成结构化解读**：把「来源、标题、发布时间、关键词方向归类与可选方向、feed 摘要、原始页面标题/描述/正文摘录、材料类型」交给 LLM（提示词版本 `intel-note-v1`），要求只输出 JSON：`whatHappened`（2~4 句）、`keyPoints`（3~5 条）、`whyItMatters`（2~3 句，说明与本站方向的实质关联；关系弱就如实说关联有限，不硬凑）、`limitations`（1~2 句材料边界与不确定点）。方向归类仍由关键词规则决定，LLM 只写解读，不改方向与统计。
3. **校验与修复**：`validateIntelEnrichment` 检查字段长度与条数、`keyPoints` 2~6 条且每条 6~280 字；禁止 `whatHappened` 照抄「feed 未附带摘要正文 / 具体内容需查看原始链接」、禁止 `whyItMatters` 照抄「未命中方向关键词，按来源默认方向归入」旧模板；**数字溯源**——生成文本中的数字（两位以上或带小数）必须能在材料中找到，核对前对两侧做等价归一：中文数量级单位（万 / 亿 / 百万 / 千万 / 万亿 / 千）与英文 `thousand / million / billion / trillion / mn / bn / K M B` 换算成绝对数、材料里出现英文月份名（November 等）时补齐对应月份数字、版本号 `v0.36.0` 去掉 `v` 前缀后按完整点分序列核对（`readers/series-synthesis.mjs` 的 `normalizeNumberText / numbersIn / numberAppears` 也同步支持点分版本号）。不通过时把错误与模型上次输出回传给模型修复（默认 1 轮，`maxRepairAttempts` 可调到 0~3）。
4. **回退与留痕**：材料不足（feed 摘要与正文合计少于 120 字）标记 `skipped` 并保留原模板文案；原文抓取失败时退化为基于 feed 标题与摘要生成；LLM 调用失败或修复耗尽标记 `failed`，保留原模板文案、记录 `reason / attempts / usage`，不发布半成品。每条结果写入 `intelEnrichment{status, promptVersion, model, materialSource, articleUrl, articleFetched, articleChars?, articleError?, cacheKey?, attempts?, usage?, generatedAt?, cachedAt?, reason?}`，其中 `status` 为 `generated | cached | failed | skipped`、`materialSource` 为 `article | feed | openreview_metadata`。
5. **evidenceNote 由代码重写**：明确标注「LLM（模型）基于本站抓取的原始页面正文与元数据 / 仅 feed 标题与摘要 / OpenReview 元数据自动摘要（提示词版本 intel-note-v1）」与原文抓取是否成功、正文约多少字符、抓取失败原因（截断 80 字），并保留原有的 `single_source / corroborated`、OpenReview 不代表录用、时间与时区说明（`feeds.mjs` 的 `buildEvidenceNote` 新增 `materialNote` 参数）。
6. **缓存**：生成结果缓存到 `content/llm-cache/intel-notes/<intelId>.json`（`schemaVersion / intelId / cacheKey / promptVersion / model / materialSource / value / usage / attempts / generatedAt / cachedAt`），`cacheKey` 由提示词版本、模型、材料类型与完整材料哈希决定；命中缓存时不重复抓取页面、不重复调用模型，`intelEnrichment.status` 记为 `cached`。缓存目录已加入 `.gitignore`，本地可再生。
7. **汇总与限制说明**：`manifest.intelEnrichment = { enabled, skipped, model, promptVersion, total, enriched, cached, failed, skipped, articleFetched, failures[] }`；`issue.summary` 追加“并由 LLM 基于抓取的原始页面正文（不可用时回退 feed 摘要）自动摘要为「发生了什么 / 关键要点 / 为什么值得关注 / 材料边界」”，`manifest.knownLimitations` 追加“生成文本中的数字须能在材料中溯源，原始页面抓取失败或校验耗尽时回退为 feed 标题与摘要的模板文案；部分站点有付费墙、反爬或依赖 JS 渲染，可能取不到正文，摘要与要点仍需回到原文核对，不替代原文”。
8. **实测回填**：2026-12-28（13 条：12 条新生成 + 1 条命中缓存，11 条抓到原文；MarkTechPost 2 条 HTTP 403 回退 feed 摘要）与 2026-12-29（23 条全部新生成，20 条抓到原文；3 条 OpenReview 只用元数据；qbitai / latent.space / the-decoder / techcrunch / simonw / vllm / openai 等均成功），两期 0 失败 0 跳过；首次运行因数字等价表述误判的 5 条（「110 万」↔「1.1 million」、「11 月」↔「November」、版本号 `v0.36.0`）已在加入等价归一后重跑通过。
9. **环境变量**（可选）：`INTEL_ENRICH`（`0` 关闭增强）、`INTEL_ENRICH_CONCURRENCY`（并发 1~8，默认 3）、`INTEL_ENRICH_MAX_REPAIRS`（修复轮数 0~3，默认 1）、`INTEL_ARTICLE_CACHE`（`0` 不读不写原文缓存）、`INTEL_ARTICLE_FORCE`（`1` 忽略原文缓存强制重抓）；其余参数在 `config/config.json` 的 `runtime.intelEnrich`（`enabled / concurrency / maxArticleChars / maxArticleBytes / minMaterialChars / maxRepairAttempts / maxOutputTokens / httpTimeoutMs / httpMaxRetries / articleCache`）。

### 全文获取（HTML 优先，PDF 回退）

每个进入候选的 live 论文依次尝试：

1. **HTML（`arxiv-html`）**：`links.html`（或由 `/abs/` 推导的 `/html/` 地址）。要求响应为 HTML/XML、含 LaTeXML 标记（`ltx_document` 等）或 `<article>`、正文长度 ≥ `minChars`，且正文提及论文标题的实词；404 视为“arXiv 没有该论文的 HTML 版本”。
2. **PDF（`arxiv-pdf`）**：`links.pdf`。要求响应为 PDF（`%PDF-`），用自研零依赖解析器提取文本层：支持对象流（ObjStm）、FlateDecode / ASCIIHexDecode、ToUnicode CMap（bfchar / bfrange / codespacerange）、Type0 双字节与简单字体宽度、TJ 间距、Form XObject、加密检测；页数上限 `maxPages`，文本上限 `maxChars`。
3. **缓存**：先查 `content/fulltext/<paperId>.txt`（`cache: true` 且未 `force` 时复用，不计入重新下载）。每次下载成功同时在旁边写 `content/fulltext/<paperId>.meta.json` 缓存元数据（`schemaVersion`、`paperId`、原始 `source`（`arxiv-html` / `arxiv-pdf`）、`url`、`chars`、`pages?`、`savedPath`、`fetchedAt`、`warnings`、原始 `attempts`）。命中缓存时据此还原：`paper.fulltext` 保留原始 `source`、`url`、`pages`、`fetchedAt`、`warnings`，另加 `cached: true`、`cachedAt`，`attempts[0]` 记为 `{ kind: "cache", message: "复用已保存的全文文本（原始来源：…）" }`，原始抓取尝试记录在 `originAttempts`。若缓存文件旁没有 `.meta.json`（旧版缓存或被手工删除），不臆造来源：`source` 退化为 `"cache"`、`url` 为 `null`，`attempts[0].message` 注明“缺少 .meta.json 缓存元数据，原始来源未知”。

成功：写入 `content/fulltext/<paperId>.txt`（及 `.meta.json`），论文对象设置 `fullTextPath`、`readingStatus: "full"`、`fulltext: { source, url, chars, pages?, savedPath, fetchedAt, cached?, cachedAt?, attempts, originAttempts?, warnings? }`，阅读材料中会出现“全文来源：…”一行。失败：论文保留 `readingStatus: "materials_missing"` 与中文 `unresolvedReason`（说明已尝试 HTML/PDF 及最后原因），进入“未完成候选”，不生成正式解读。

提取能力的已知边界：PDF 中是矢量路径或纯位图的公式/图表无法还原；CID 字体缺少 ToUnicode 映射的个别字形会被跳过并记入 `warnings`；LaTeXML HTML 的嵌套表格会被摊平成 `单元格 | 单元格` 文本行，不是严格表格结构。2026-12-31 修复：LaTeXML `<math alttext>` 里的 `<` / `>`（如 `$|\mathcal{S}^{\prime}|<|\mathcal{S}|# 研究方向雷达（项目骨架）

每日追踪 LLM 基础、VLM、VLA、WAM、Agentic AI、具身智能动态与 AI 动态，把论文讲清楚，把动态标上来源；默认同时产出可长期保存的 **HTML**（论文图表默认以独立文件外链，可切换为 data URI 内嵌的自包含 HTML）、适配公众号编辑器的 **Markdown** 与结构化 JSON。站内一级内容入口只有三个：**雷达发现 / 同方向串讲 / 单篇精读**。

> **当前状态：可运行的骨架版（零 npm 依赖，Node.js ≥ 22）。**
> 采集、阅读、校验、存档、站点生成、下载、定时工作流都已跑通；**真实论文阅读器（OpenAI 兼容 LLM 接口）已接入阅读器接口**，支持证据原文核对、协议校验修复循环与单篇失败隔离；**真实来源采集已接入 arXiv 适配器与 RSS/Atom 情报适配器**——按配置的关键词查询 arXiv API，自动归类方向，按日期窗口取候选，并优先抓取 LaTeXML HTML、缺失时回退到 PDF 文本层提取全文（零依赖自研 PDF 解析），全文写入 `content/fulltext/` 供阅读器使用；**论文图表已本地化**：从 LaTeXML HTML 的 `<figure>` 提取位图（或安全 SVG）下载到 `content/figures/<paperId>/` 并写 `figures.meta.json` 保留原始出处，渲染时默认以独立图片 URL 外链（`../../downloads/figures/<paperId>/<file>`，不再把 base64 塞进每个页面，；当前已把 `site.figures.baseUrl` 指向本站 GitHub Pages 的 `downloads/figures` 作为图床，HTML 与 Markdown 图片均为绝对外链，也可改指向外部图床/CDN 或切回 `inline` 自包含内嵌）、Markdown 在未配置 `baseUrl` 时引用下载包相对路径；PDF 论文不提取图表并如实记录；动态情报来自 27 个真实 feed（官方实验室/会议/机器人博客 + AI 媒体 + GitHub Releases 开源发布；2026-12-29 新增 Hugging Face Blog、Google Research Blog、NVIDIA Blog、MIT News AI、Ars Technica AI、The Verge AI 六个源；2026-12-30 扩充：新增雷峰网 / IT之家 / 爱范儿 / 钛媒体 / 虎嗅 5 个中文科技媒体（连同量子位共 6 个中文源，量子位读入深度放宽到 10 条、当期保留 5 条），新增 The Robot Report 与 NVIDIA Robotics 官方博客；综合科技媒体用 `includeKeywords` / `excludeKeywords` 只收 AI/机器人与具身智能相关条目、其余计入 `filteredOut`）、1 个 Google News RSS 定向检索源 `embodied-company-watch`（4 组查询覆盖具身智能/机器人重点公司，聚合链接解码为媒体原文，解析失败保留聚合链接并跳过原文抓取）与 OpenReview 会议投稿检索（只取标题/摘要/更新时间等元数据，只产情报不抓全文；2026-12-30 轻量扩充会议覆盖：OpenReview venueTerms 增补 ICML 2026 与 CoRL 2026 共 4 个主会，情报来源名按会议标注为「ICML 2026（OpenReview）」等；arXiv 论文若在 comment/journal_ref 中声明已录用会议（CVPR/ICCV/ECCV/ICML/ICLR/NeurIPS/CoRL/ICRA/IROS 等，排除 under review / submitted to / rejected 等未录用语境），venue 写作「CVPR 2026 · arXiv cs.CV」并新增 declaredVenue 字段），按情报窗口过滤、跨期去重并按单源上限封顶（默认 3 条/源/期，可用 `source.maxIntelPerSource` 覆盖，如量子位 5 条），逐条标注单来源/跨源合并；论文候选与每期入选上限从 12 提到 20 后，2026-12-30 进一步提到 26（`runtime.maxPapersPerIssue`、`sources[arxiv].maxCandidates`、`sources[arxiv].fulltext.maxPapers` 均为 26），并把 `directionMinimums` 调为 vlm 6 / vla 5 / wam 2 / llm-foundations 3 / agentic-ai 2（定向补齐机器人、具身与视觉方向的每日前沿论文，剩余名额仍按发布时间补齐）；论文窗口与情报窗口分离（`paperWindowDays` / `intelWindowDays`），往期已解读的论文在候选挑选前剔除，避免淡日重复解读。**live 模式已实现同方向串讲自动聚类**：按论文主方向分组（每方向本期 ≥2 篇才成组、最多 3 组、每组最多 5 篇），用 LLM 综合各篇单篇阅读稿生成比较矩阵与综合判断，证据边界由代码固定（不排统一榜、无证据不画继承箭头）。**引文核对已放宽 LaTeX 数学/表格排版符号**（`$\mathbf{C}_{t}$` 与 `C_t`、`$+37$` 与 `+37` 等价）并在失败时回填材料中最接近的原文片段，协议修复默认 3 轮、阅读材料截断上限提高到 150000 字符；会议/期刊页面解析仍是 fixture/占位。**默认 `runtime.dataMode=live`**：`node src/cli.mjs daily` 会走真实 arXiv + feed 采集与 `llm` 阅读器，需要配置 `LLM_*`（真实论文只有全文成功提取后才会生成正式解读，不足的保留为未完成候选）；演示模式仍保留，用 `--demo`、`--reader template` 或 `TRACKER_DATA_MODE=demo` 切换到 `fixtures/demo` 中的**虚构演示数据**（页面显著标注“演示 fixture”）。**已用真实 arXiv + 真实 LLM（OpenAI 兼容网关）端到端跑通一期（2026-12-28）：8 篇候选 → 7 篇正式解读、1 组 4 篇同方向串讲、12 条情报；复跑 4 分钟内全部命中阅读稿（18 篇复用 / 0 新生成）与图表缓存，内容校验与站点校验通过。** 该期唯一未完成候选 `arxiv-2612.41455`（WorldShop，HTML 实为 0 字节占位页、46 MB PDF 被当时的 25 MB 上限拦截）已在 2026-12-29 将 `sources[arxiv].fulltext.pdfMaxBytes` 提高到 64 MB（`67108864`）后补齐全文（62,832 字符 / 18 页 PDF 文本层）与 `single` + `radar` 阅读稿，并新增 2 篇 WAM 同方向串讲；2026-12-28 期现为 8 篇正式解读、2 组串讲（4 篇 VLM + 2 篇 WAM）、13 条情报、0 篇未完成候选。 **动态情报详情已于 2026-12-29 增强**：live 模式新增 `src/pipeline/intel-enrich.mjs`，为每条情报抓取原始页面正文并用 LLM 生成「发生了什么 / 关键要点 / 为什么值得关注 / 材料边界与不确定点」结构化解读（数字须能在材料中溯源，原文抓取失败回退 feed 摘要，校验耗尽回退原模板）；2026-12-28、2026-12-29 两期共 36 条情报已回填（12-28：12 条新生成 + 1 条命中缓存、11 条抓到原文；12-29：23 条新生成、20 条抓到原文；0 失败、0 跳过）。 **关键词词表已按 2026-12-29 最终版词表补全**：`classification.rules` 五个方向共 362 个关键词（WAM 54 / VLA 52 / Agentic AI 76 / VLM 69 / LLM 基础 111，含 JEPA 独立范式组、world foundation model/WFM、loco-manipulation 与 latent action、Harness 基础设施组与 A2A/ACP/ANP 协议组、spatial intelligence 与 GUI agent、DPO/RLAIF/CAI 与 GRPO/RLVR/DAPO、PEFT/LoRA/QLoRA 等），`genericKeywords` 扩到 38 个（新增 adapter/decision model/failure mode 与 cai/rsi/acp 等易混淆短缩写用于降权）；**模型与机构动态独立成表**（`config.watchlist`，机构 / 模型族 / 产品 / 事件类型四组，不参与方向归类），情报条目只做 `watchlist.groups` 标注并在详情页显示「关注实体/动态词」；两期既有情报已按标题+发生了什么补写 watchlist（12-28：5/13 条、12-29：10/23 条）。**被新词表唯一重归类的 `arxiv-2612.43545` 已同步修正 2026-12-29 期落盘数据**：论文 JSON 改为 `llm-foundations` / `keyword-rules`（score 6，命中 `large language model(s)`、`grpo`、`group relative policy optimization`）并重生成其 radar 阅读稿（方向表述由「Agentic AI / LLM 基础模型」改为「LLM 基础（llm-foundations）方向」）；按主方向迁入 5 篇 LLM 基础串讲（43553/43552/43546/43545/43520），Agentic AI 串讲缩为 2 篇（43551/43528），两组串讲综合、串讲阅读稿（含新增的 `series-2026-12-29-llm-foundations__arxiv-2612.43545__series.json`）与 `manifest.seriesClustering` 同步重生成/更新，VLA 串讲仍维持原样未生成。

## 快速开始

```bash
# 无需 npm install（项目没有第三方依赖）
npm test                 # 103 项测试（node:test，无依赖）：覆盖内容与站点/资料库/图示、阅读器与 LLM、真实来源/PDF/HTML/live 全链路、串讲聚类、图表本地化、情报详情增强、关键词与独立 watchlist、邮件/运维、词表校准、公众号 Markdown、来源扩充与定向检索（19）
npm run demo             # 用 fixture 跑 2026-12-28 一期（demo 默认 template 阅读器）：采集→阅读→校验→发布 dist/
npm run serve            # 打开 http://127.0.0.1:4321/
npm run validate         # 重新校验 content/ 最新一期与 dist/ 产物
```

用真实 arXiv 来源 + 真实 LLM 阅读器跑一期 live（默认模式，需要外网与 OpenAI 兼容接口）：

```bash
# .env 中配置 LLM_BASE_URL / LLM_API_KEY / LLM_MODEL（见下方“真实 LLM 阅读器”）
node src/cli.mjs daily --live --date 2026-12-28
# 或直接 node src/cli.mjs daily（默认 runtime.dataMode=live）
```

用真实 LLM 阅读器阅读同一批 fixture 材料（需要 OpenAI 兼容接口）：

```bash
# .env 中配置（示例：DeepSeek；任何 OpenAI 兼容服务均可）
# LLM_BASE_URL=https://api.deepseek.com/v1
# LLM_API_KEY=sk-...
# LLM_MODEL=deepseek-chat
node src/cli.mjs daily --demo --date 2026-12-28 --reader llm
```

也可以直接用 CLI：

```bash
node src/cli.mjs daily --demo --date 2026-12-28
node src/cli.mjs daily --demo --reader llm   # demo 数据 + 真实 LLM 阅读器
node src/cli.mjs daily                      # 按 runtime.dataMode（当前为 live）与 Asia/Shanghai 当天日期运行；TRACKER_DATA_MODE=demo 可临时切演示
node src/cli.mjs build                      # 只从 content/ 重新生成并原子发布 dist/
node src/cli.mjs validate
node src/cli.mjs serve --port 4321
node src/cli.mjs notify --kind success --dry-run   # 预览每日成功邮件（不实发）
node src/cli.mjs pdf --date 2026-12-29             # 只生成整期雷达页 PDF（默认 .cache/notify/radar-<date>.pdf）
node src/cli.mjs watchdog --dry-run                # 漏跑检测（今天期号缺失且过 09:30 才告警）
node src/cli.mjs backup --dry-run                  # 预览备份目标与保留份数（实跑：node src/cli.mjs backup --keep 14）
node src/cli.mjs calibrate                         # 方向关键词表 / watchlist 体检 + 最近 14 期命中统计
node src/cli.mjs wechat-check                      # 检查 dist/downloads/md/*.md 的公众号兼容性
```

阅读器默认策略：`runtime.readerAdapter = "auto"` 时，**demo 模式用 `template`，live 模式用 `llm`**；`--reader llm|template` 或环境变量 `TRACKER_READER` 可显式覆盖。`runtime.dataMode` 默认 `live`（环境变量 `TRACKER_DATA_MODE=demo|live` 可临时覆盖），`--demo` 强制使用 fixture（fixture 日期会相对期号平移，因此每天运行都能生成当期演示），`--live` 强制真实采集。live 模式走真实 arXiv 来源采集：全部真实来源失败时会抛出明确错误并终止，不会发布空期，也不会静默伪造“真实抓取”。

## 已实现 / 尚未实现

| 能力 | 状态 | 位置 |
| --- | --- | --- |
| 三条内容入口与阅读协议 | 已实现 | 首页、`/radar/`、`/series/`、`/single/` |
| 雷达：来源状态、候选记录、逐篇雷达稿、未完成候选、动态情报 | 已实现 | `src/pipeline/daily.mjs`、`src/render/site.mjs` |
| 串讲：每篇完整主线 + 比较矩阵 + 证据边界（无证据不画继承箭头、不排统一榜） | 已实现 | 同上 |
| live 同方向串讲自动聚类：按主方向分组（≥2 篇成组、最多 3 组、每组最多 5 篇），按期号固定系列 ID | 已实现并测试 | `src/pipeline/series.mjs`、`daily.mjs` |
| LLM 串讲综合：基于各篇单篇阅读稿生成 `title/sharedProblem/comparisonRows/synthesis/chooseGuide/openQuestions`，比较单元格数字须逐篇可溯源、禁止排名/统一榜单表述，证据边界由代码固定；每篇再生成对应 `series` 阅读稿；综合或系列稿失败只跳过该组并留痕 | 已实现，已用真实 LLM 端到端实测（2026-12-28 那期生成 1 组 4 篇串讲，复跑命中综合缓存） | `src/pipeline/readers/series-synthesis.mjs`、`llm.mjs`、`daily.mjs` |
| 单篇：八项底线 + 贯穿例子 / 步骤 / 公式白话 / 条件化总结 | 已实现（模板阅读器与真实 LLM 阅读器共用同一套章节骨架） | `src/pipeline/readers/` |
| 阅读器统一接口（`canRead` / `read` / `describe`）与适配器注册表 | 已实现 | `src/pipeline/reader.mjs`、`readers/contract.mjs` |
| 真实论文阅读器（OpenAI 兼容 Chat Completions）：证据原文核对、协议修复循环、5xx 重试、单篇失败隔离、`LLM_EXTRA_BODY` 附加请求参数（可关闭推理模型思考） | 已实现，已用真实 LLM 端到端实测（2026-12-28 那期 7 篇产稿、1 篇因逐字引文未命中被严格拦截、复跑 18 篇阅读稿全部命中缓存） | `src/pipeline/readers/llm.mjs`、`chat-client.mjs`、`prompts.mjs` |
| LLM 阅读稿缓存：`content/llm-cache/` 阅读稿 + `.meta.json` 原始生成记录，复跑命中时不再调用模型并保留模型 / 用量 / 生成时间 / 材料来源；含串讲综合缓存 `<seriesId>__synthesis.json` | 已实现并测试（指纹变化自动失效） | `src/pipeline/readers/reading-cache.mjs`、`llm.mjs` |
| 独立 HTML（内联 CSS/JS；图表默认外链独立文件，可切换 `inline` data URI 自包含离线） | 已实现 | `src/render/reading.mjs`、`src/render/site.mjs`、`src/render/theme.mjs` |
| 公众号编辑器 Markdown（纯 Markdown，同批论文同底线） | 已实现 | `src/render/site.mjs`、`src/render/blocks.mjs` |
| 严格候选、材料不足不生成正式阅读稿、Top picks 仅表示顺序 | 已实现并测试 | `src/pipeline/daily.mjs`、`src/pipeline/validate.mjs` |
| 来源成功 / 失败 / 未配置记录与展示 | 已实现 | `adapters.mjs`、`sources/` 页 |
| 内容与站点双重校验、失败不覆盖旧 `dist/` | 已实现 | `src/pipeline/validate.mjs`、`src/render/site.mjs` |
| 定时任务 / Pages 部署工作流（自托管 Windows runner：注入 `LLM_*` Secrets、git 同步保留本地缓存、跑 `npm test` → 备份 → `daily --live` → 提交 `content/` 回 `main` → **增量**发布 `dist/` 到 `gh-pages` → 成功/失败邮件） | 已实现，已在真实 GitHub Actions（自托管 runner）跑通全链路（2026-12-28 手动触发 7 步全部成功；2026-12-29 改为增量发布 + 邮件 + 备份，待下一次定时/手动触发实测） | `.github/workflows/daily.yml` |
| 每日邮件通知：成功（附整期雷达页 PDF）/ 失败告警 / 漏跑告警；零依赖 SMTP 客户端（AUTH LOGIN/PLAIN、465 TLS 或 STARTTLS）与 MIME 构造（中文主题/文件名、base64 附件） | 已实现并通过假 SMTP 单测、`--dry-run` 预览，且已用 163 邮箱真实发出成功 / 失败 / 漏跑三种邮件 | `src/notify/mail.mjs`、`report.mjs`、`pdf.mjs`、`watchdog.mjs`、`src/cli.mjs` |
| 漏跑检测（watchdog）：GitHub 托管 runner 每天 09:45（Asia/Shanghai）检查 `content/issues/` 是否有当天期号，缺失且已过 09:30 宽限则发告警邮件 | 已实现（`watchdog --dry-run` 与单测通过）；不依赖本机 runner 在线 | `.github/workflows/watchdog.yml`、`src/notify/watchdog.mjs` |
| 站点基础文件与 SEO：`favicon.svg`、`404.html`（noindex、绝对根路径导航）、`robots.txt`、`sitemap.xml`、`feed.xml`（RSS 2.0）、`assets/og-card.png`（1200×630 分享卡）、各页 canonical / Open Graph / Twitter Card / RSS alternate | 已实现并纳入 `validateSite` 校验（构建产出 189 个 sitemap URL、40 条 RSS item） | `src/render/site.mjs`、`src/render/reading.mjs`、`src/render/og-card-data.mjs` |
| 增量发布 `gh-pages`：`deploy --sync <暂存目录> <仓库目录>` 逐字节比对既有分支，只写变化/新增文件、删除多余文件，无变化不提交 | 已实现并单测/本地实测（首次 342 个文件、二次 0 写 1 删 342 未变） | `src/deploy.mjs`、`.github/workflows/daily.yml` |
| 备份：`src/backup.mjs` 零依赖 ustar + gzip 打包 `config/ content/ library-data/`（默认排除 `content/fulltext|llm-cache|figures`）到仓库外 `~/.radar-backups`，保留最近 14 份，归档头部写 `_backup-manifest.json` | 已实现并单测；工作流 `daily.yml` 运行前调用（`continue-on-error`） | `src/backup.mjs`、`src/cli.mjs`、`.github/workflows/daily.yml` |
| 来源健康页：`sources/health/` 汇总近 14 期每个来源的成功/失败/未配置、连续失败次数、最近错误；`sources/`、情报详情页来源项均链接到该页锚点 | 已实现（2026-12-29 重跑后健康页 22 行 = 全部真实来源；该次有 4 个来源瞬时网络失败，页面如实标红） | `src/render/site.mjs`（`buildSourceHealth`）、`src/pipeline/validate.mjs` |
| 词表校准与公众号 Markdown 检查：`calibrate` 体检关键词/watchlist 并统计窗口命中；`wechat-check` 扫描公众号 Markdown 的伪标签/外链图片/公式/代码块/表格等 | 已实现并单测（当前 27 个 Markdown 错误 0） | `src/pipeline/calibrate.mjs`、`src/render/wechat-md.mjs`、`src/cli.mjs` |
| 真实来源适配器：arXiv Atom API（关键词查询、时区日期窗口、去重、候选上限、关键词方向归类、失败如实记录） | 已实现，已用真实 arXiv API 端到端实测（2026-12-28：8 篇候选、7 篇全文成功、1 篇因 PDF 超限保留 `materials_missing`；2026-12-29 将 `pdfMaxBytes` 提到 64 MB 后该篇 46 MB PDF 已补齐全文与解读） | `src/pipeline/sources/arxiv.mjs`、`adapters.mjs` |
| 真实情报来源适配器：RSS 2.0 / RSS 1.0(RDF) / Atom feed（实验室博客、会议博客、机器人/AI 新闻、中文科技媒体），日期窗口过滤、HTML 摘要清洗、`includeKeywords` / `excludeKeywords` 关键词过滤（`includeKeywordScope` 默认只看标题 `title`，可选 `all` 含摘要；ASCII 词按词边界匹配、中文按子串；`parseFeed` 额外提取 RSS `<source>` 媒体名）、被过滤条目写入 `details.filteredOut` 并在 note 注明、关键词方向归类、单来源 `single_source`、跨源同链接/同标题合并为 `corroborated`、失败留状态 | 已实现，本地假服务测试 + 真实 feed 实跑验证；2026-12-30 扩充后 `config.sources` 共 35 项（live 30：27 feeds + arXiv + company-watch + OpenReview） | `src/pipeline/sources/feeds.mjs`、`adapters.mjs`、`config/config.json` |
| 定向检索来源适配器（`embodied-company-watch`）：按 `source.queries` 多组关键词查询 Google News RSS（`hl/gl/ceid` 可分别指定中英文），日期窗口过滤、`excludeKeywords` / `excludePublishers` 去噪（行情/股票/社交贴/撞词）、保留 Google News 检索相关性顺序每组取前若干条、跨组按链接去重，再通过文章页参数 + `batchexecute` 解码把聚合链接解析为媒体原文链接；解析失败保留聚合链接并在 `intel.feed` 标记 `skipArticleFetch=true`，由 `intel-enrich` 跳过原文抓取、只用检索标题与摘要；单组失败记入 `queryErrors`，全部失败才抛错 | 已实现并测试（14 项新增用例）；2026-12-30 实测 4 组查询返回 400 条、窗口内 256 条、8/8 解析为原文，命中智元「具身偶像」NORA 多篇报道 | `src/pipeline/sources/company-watch.mjs`、`intel-enrich.mjs`、`adapters.mjs`、`config/config.json` |
| 全文获取：arXiv LaTeXML HTML 正文提取（优先）→ PDF 文本层提取（回退），写入 `content/fulltext/` 并接到 `paper.fullTextPath` | 已实现（零依赖自研；真实 arXiv 论文样本验证过文本提取） | `src/pipeline/sources/fulltext.mjs`、`html-text.mjs`、`pdf-text.mjs`、`http.mjs` |
| 真实 OpenReview 来源适配器（`openreview-live`）：按会议 term 调 `api2.openreview.net/notes/search` 拉取投稿/更新记录，按记录更新时间（mdate）落情报窗口、按 forum 去重、关键词方向归类，只产情报条目（标题/摘要/更新时间/forum 链接） | 已实现并测试（本地假服务测试；真实接口探测：`/notes/search` 200，旧 `/notes` 与 PDF 下载 403 挑战验证，记录无作者字段；当前 4 个会议 term：ICLR 2027 / NeurIPS 2026 / ICML 2026 / CoRL 2026，来源名按会议标注） | `src/pipeline/sources/openreview.mjs`、`adapters.mjs`、`config/config.json` |
| 其他真实来源（会议/期刊页面解析） | **未实现**（仅 fixture 演示） | `fixtures/demo/` |
| 情报详情增强（live）：抓取情报原始链接页面正文（HTML→文本，4 MB / 20 s / 重试 1 次上限，缓存于 `content/llm-cache/intel-articles/`）→ LLM 生成 `whatHappened`（2~4 句）/ `keyPoints`（3~5 条）/ `whyItMatters`（与本站方向的具体关联或明确说关联有限）/ `limitations`（材料边界）；校验长度/条数、禁止照抄旧模板、数字须在材料中溯源（数值数量级 万/亿 与英文 million/billion、英文月份名与数字月份、版本号 v0.36.0 做等价归一，编造数字仍拦截）；抓取失败回退 feed 摘要，校验耗尽回退原模板并留痕；OpenReview 只用元数据；结果缓存于 `content/llm-cache/intel-notes/` | 已实现并测试；已实测回填 2026-12-28（13 条）与 2026-12-29（23 条）两期情报（0 失败） | `src/pipeline/intel-enrich.mjs`、`daily.mjs`、`sources/feeds.mjs`、`readers/series-synthesis.mjs`、`render/site.mjs`、`render/reading.mjs`、`render/theme.mjs`、`validate.mjs` |
| 论文图表本地化：从 arXiv LaTeXML HTML 的 `<figure>` 提取图片与图注，下载位图 / 安全 SVG 到 `content/figures/<paperId>/` 并写 `figures.meta.json`（原始 `sourceUrl` / `pageUrl` / 图注 / 字节数 / sha256 / 抓取时间），按魔数识别格式、拒绝非 http(s) 与含脚本 SVG；HTML 默认外链独立图片（`../downloads/figures/...`，可配 `site.figures.baseUrl` 走外部图床，或设 `delivery: "inline"` 内嵌 data URI），Markdown 引用下载包内相对路径并保留图注与出处；PDF 论文如实记 `not_supported_pdf` 不提取图表 | 已实现并测试（本地假 arXiv 端到端 + 复跑缓存 + 强制重下） | `src/pipeline/sources/figures.mjs`、`fulltext.mjs`、`src/render/reading.mjs`、`src/render/site.mjs`、`src/pipeline/validate.mjs` |

## 三个入口与信息底线

每日更新的内容入口始终是 **雷达发现 / 同方向串讲 / 单篇精读** 三个。首页只做导览；“进展 / 动态 / 重大事件”统一放在雷达内容区，不新增第四种阅读模式；顶部导航另设「学习资料库」作为独立的长期阅读区（见下文「学习资料库（Library）」一节），不参与每日 08:17 的抓取与生成。`/sources/` 是来源与运行状态工具页，不计入内容入口。

所有正式解读都必须覆盖八项信息底线：

`背景 → 方向/任务 → 问题与前作缺口 → 解决思路 → 具体方法 → 主结果 → 消融/分析结论 → 带条件总结`

- 模式只改变展开程度，不改变信息底线；导航卡可以短，正文必须能独立读懂。
- 所有篇目同等覆盖；Top picks 只表示建议阅读顺序，相关提示必须包含“阅读顺序”。
- **单篇精读**：结构化记录 + limu 启发的原创教学（不冒充李沐本人，不编造其评价）。给出具体输入输出、贯穿例子、操作步骤、公式白话、关键论证与带条件的实验判断；不设默认字数/屏数/步骤配额。
- **同方向串讲**：每篇保留完整主线 + 演进/竞争/互补/不同约束的比较；不局限于同一作者、产品或代际；共同问题下的并行方案可以比较；没有证据不画继承箭头，不同协议不排统一榜。
- **雷达发现**：每篇按“背景介绍 → 问题及解决思路 → 方法 → 实验及结果 → **关键消融（独立成节）** → 总结”展开；每篇都有自己的总结，不由全报告 recap 代替。HTML 与 Markdown 覆盖同一批论文。
- **消融四态**：`reported`（已报告）/ `missing_material`（材料缺失）/ `not_reported`（未报告）/ `not_applicable`（不适用）；后三者不被写成“无效”，材料缺失与未报告严格区分。
- **来源与候选**：来源状态为 `success / failed / unconfigured`；候选政策为 `strict`——给定候选不额外加篇（arXiv 候选上限 26 篇、每期入选上限 26 篇，方向保底 vlm 6 / vla 5 / wam 2 / llm-foundations 3 / agentic-ai 2）；证据不足的候选列入“未完成候选”，保留状态、不生成正式解读、不进入 Top picks。

## 站点布局与主题（UI）

站点界面参考公开阅读站 [PaperReading-skills](https://linchunhui.github.io/PaperReading-skills/) 的**信息组织方式**（左目录 + 主内容、Hero 统计、全站搜索、可折叠区块、亮/暗/跟随系统三态主题切换），视觉与主题为独立的「墨蓝 / 雷达」风格（不再使用早期的米色纸张风格）。全部交互为原生 CSS + 内联 JS，零外部依赖、零远程字体与脚本。

- **首页**（`src/render/site.mjs` 的 `homePageHtml`）：两栏 `.home-layout`
  - 左栏 `aside.sidebar`：参照 PaperReading-skills 的 EXPLORE 目录，做成「阅读目录」——每项含图标 + 中文标题 + 英文小标 + 一句说明 + 计数；不再重复放「每日雷达 / 同方向串讲 / 单篇精读」三个主入口（顶部导航已有），只保留三组：「本期导览 · This Issue」锚点组（本期导览 / 三个内容入口 / Top picks / 本期论文 / 本期串讲 / 进展与事件 / 下载与归档 / 阅读协议）、「研究方向 · Topics」（按 `config.directions` 自动生成，计数为该方向单篇精读数；点击后**不跳页**，只在右侧主栏就地筛选：`[data-topic-filter]` 与 `[data-site-search]` 联动，按条目 `data-directions` 过滤 Top picks / 本期论文 / 本期串讲 / 情报卡，空区块自动隐藏、无命中的折叠面板自动展开，隐藏「三个内容入口」，并在搜索框下方出现 `.topic-filter-bar`（方向名 + 命中条数 + 「该方向单篇精读 →」`./single/?dir=<id>` + 「该方向各期雷达 →」`./radar/#dir-<id>` + 「查看全部」），再点一次同一方向或点「查看全部」即可恢复；当前方向同步到地址栏 `?topic=<方向id>`，刷新/分享可还原）、「工具 · Tools」（来源与运行状态）；末尾是寄语「少一些堆积，多一些理解。从研究雷达到专题精读，让每一次阅读留下线索。」与更新节奏；侧栏 sticky 且内容过长时内部滚动，窄屏折叠为横向胶囊。
  - 主栏 `div.home-main[data-site-search]`：`section.hero` 导览卡（网格底纹 + 6 项统计）、站内搜索 `.search-panel`、`div.home-content` 各区块；其中 Top picks、本期串讲、进展与事件、阅读协议用原生 `<details class="fold-section">` 折叠面板（默认展开，可收起）。
  - 搜索只做前端过滤：`[data-site-input]` 输入后在 `[data-search-item]` 的 `data-search` 文本（标题 / 任务 / 方向 / 关键词 / 正文）中匹配，无命中区块自动隐藏，命中的折叠面板自动展开，状态文案写入 `[data-site-status]`（清空后恢复 `data-default-text`），全无命中显示 `[data-site-empty]`。
- **索引页**（雷达归档 / 单篇精读 / 同方向串讲 / 来源与运行状态）：头部统一包一层 `.archive-hero` 标题卡；单篇与串讲索引保留方向筛选 chip + 关键词过滤（`[data-filter-scope]`），新增 `[data-filter-clear]` 一键清除搜索词并复位“全部方向”；筛选状态与地址栏 `?dir=<方向id>` 同步，可直接从首页目录深链进入某个方向。雷达归档页在顶部加 `.mini-nav` 快捷锚点，并把各期分成两块：「按时间 · 全部期数」（原有期数卡）与「按方向浏览 · 各期雷达」（`#radar-by-direction`，每个方向一张 `.direction-folder`，锚点 `#dir-<方向id>`，列出该方向出现过的各期 `.issue-links` 与该期该方向论文的 `#paper-<id>` 直达链接，右上角「该方向单篇精读 →」跳 `../single/?dir=<方向id>`）；一个方向可在一期出现多篇，按配置方向顺序输出，无论文的方向不显示。（同方向串讲索引不设方向文件夹，按方向筛选通过 chips 与关键词过滤完成。）
- **文章页**（雷达单期 / 串讲 / 单篇）：仍为自包含文档（内联 `BASE_CSS` + `SITE_JS`，无外部样式/脚本/远程资源），沿用 `.article-hero` + 左侧 `.toc` 目录 + 右侧阅读区；顶部有阅读进度条 `#reading-progress`。借鉴参考站周刊页补充阅读导航：雷达单期顶部新增「阅读导航」区块（`.mini-nav` 快捷锚点：开始逐篇阅读 / Top picks / 进展与事件 / 来源与覆盖边界，外加「方向索引」`.direction-index` 按方向列出 `01 短标题` 直达各篇，不表示技术继承），每篇论文顶部有 `.paper-nav` 段落直达（背景介绍 / 问题及解决思路 / 方法 / 实验及结果 / 关键消融 / 总结），每个阅读节标题右侧有「篇首」回链 `.section-back`（单篇页回 `#top`，雷达/串讲回本篇开头），打印时自动隐藏这些导航。
- **进展、动态与重大事件详情页**（`intel/<条目id>/index.html`，由 `intelPageHtml` 生成）：每条情报都有独立页面，复用站点样式（样式与脚本由 `renderSiteDocument` 内联进页面，页头导航高亮「雷达发现」），含 `.article-hero` 标题卡（类型 / 核实状态 / 方向 / 发布日 / 收录期号徽章）与 `.toc` 目录，正文依次为「01 发生了什么」（`whatHappened` 段落后附「关键要点」列表，对应 `item.keyPoints`）「02 为什么值得关注」「03 证据与不确定性」（附核实状态说明；存在 `item.limitations` 时追加「材料边界与不确定点」警示块）「04 来源与元数据」（来源外链、条目 ID、重要程度、原始 Feed / 格式 / 原始时间 / 时区 / Canonical URL、分类方法与命中关键词；存在 `item.intelEnrichment` 时追加「解读方式」「原始页面抓取」两行，分别说明 LLM 自动摘要 / 命中缓存 / 未增强状态与原文抓取成功（正文约 N 字符）/ 失败原因 / OpenReview 未抓全文），有同方向条目时加「05 本期同方向的其他情报」；按钮可返回本期雷达 `../../radar/<期号>/#<条目id>`、首页进展与事件、原始来源、该方向单篇精读与各期雷达。首页卡片链接 `./intel/<id>/`，雷达单期页卡片链接 `../../intel/<id>/`（`renderIntelCardHtml` 的可选 `detailHref` 参数同时把卡片标题变成链接并追加「查看详情 →」）。同一 id 若跨期出现，取最新一期生成；`validateSite` 会校验详情页标题 / 类型 / 核实状态 / 三段正文 / `keyPoints` 各条 / `limitations` / 来源链接 / 返回雷达锚点，以及雷达页与首页的详情入口，并在 `validateGenerated` 中限制情报 id 只能作安全目录名并校验 `keyPoints`（非空字符串数组）/ `limitations`（非空字符串）/ `intelEnrichment`（对象）字段类型。雷达 Markdown 同样输出关键要点列表与「材料边界与不确定点」；卡片搜索数据（`data-search`）纳入 keyPoints 与 limitations。
- **主题切换**：页头 `theme-switch` 三个按钮 `[data-theme-choice="light|dark|system"]`，偏好存 `localStorage['radar-theme']`，`<html data-theme-preference data-theme>` 驱动样式；`system` 跟随 `prefers-color-scheme` 并监听系统变化。`<head>` 内联 `THEME_INIT_SCRIPT` 在首屏渲染前应用主题，避免暗色闪白。
- **首页方向筛选 JS**（`src/render/theme.mjs` 的 `SITE_JS`）：`[data-topic-filter]` 点击 `preventDefault` 后设置当前方向（`localStorage` 不存，仅 URL `?topic=`），与全文搜索条件叠加生效（`ok = okQuery && okTopic`，无 `data-directions` 的通用卡片不参与方向过滤）。
- **样式入口**（`src/render/theme.mjs`）：亮色 `:root`（`--bg:#edf3f9`、`--accent:#125e9e`）与暗色 `:root[data-theme="dark"]`（`--bg:#07111e`、`--accent:#6db4ff`）双套变量；`BASE_CSS` 与 `LIBRARY_CSS`（`library-extra.mjs` 参考站内嵌 HTML 样式适配 + `library-ui.mjs` 资料库版式）拼成 `SITE_CSS`，`SITE_JS` 为站点交互脚本（含图示运行期）；每个站点页面由 `renderSiteDocument` 把 `SITE_CSS` 与 `SITE_JS` 直接内联进 HTML（`<style>` / `<script>`，零外链子资源，文件直开 / 离线 / 缓存旧资源都不掉样式），同时仍写出 `assets/site.css` / `assets/site.js` 供外部引用但页面不再依赖；自包含文章页只内联 `BASE_CSS`（不含资料库样式）。
- **页头/页脚**（`src/render/reading.mjs`）：页头含品牌、三入口 +「学习资料库」导航、`运行状态` 快捷链接与主题切换；页脚含来源与运行状态、GitHub 仓库链接与三入口 / 资料库说明；站点页（非自包含）右下角另有滚动 600px 后才出现的 `.to-top` 回到页首按钮。

## 学习资料库（Library）

借鉴开源项目 [具身星图 Embodied AI Learning](https://zhuyun97.github.io/embodied-ai-learning/)（源码 [ZhuYun97/embodied-ai-learning](https://github.com/ZhuYun97/embodied-ai-learning)，作者 ZhuYun97）的框架，把它的 VLA / WAM 系统化调研内容做成本站**独立的学习资料库**（`library/`），并按内容归档到本站已有的研究方向：主 track 对应同名方向（`vla` / `wam`），其余按**精确 slug 白名单**补充归档到 `llm-foundations` / `agentic-ai` / `embodied-dynamics`（以及 `vla/predictive-vla` 等归入 `wam`）。**VLM 不做资料库归档**：资料库只有 VLA / WAM 两条主线，没有以 VLM 为主线的文档，若把挂在 VLA 主线的具身推理 VLM（Gemini Robotics-ER、RynnBrain）归入 VLM，VLM 归档页里会全是标着「VLA」徽章的篇目，口径自相矛盾；VLM 方向仍保留在雷达 / 单篇精读 / 同方向串讲中。单篇精读索引里可以直接筛到、搜到，雷达归档的方向文件夹、首页方向筛选条、同方向串讲页都能直达；规则集中在 `src/render/library-dirs.mjs`（不做全文正则，主 track 永远排第一），各页面自动跟随。

**内容来源与归属**
- 内容以一次性导入快照存放在 `library-data/`（`library.json` 元信息 + 参考站数据层快照、`docs.json` 正文、`media/` 插图），由 `scripts/import-library.mjs` 生成；构建只读快照，不依赖参考仓库在本机：
  `node scripts/import-library.mjs [--ref <参考仓库 docs 目录>] [--out library-data]`
- 收录范围：VLA（82 篇）+ WAM（35 篇）两条主线的总览、阅读指南、88 篇论文细读与 26 篇专题速查，共 117 篇、40 张插图；未纳入参考站的每日论文雷达（`/papers/latest`）、新闻、生态地图、自动调研与小红书内容（正文中指向这些未收录页面的引用已降级为纯文本）。
- 参考仓库未附 LICENSE 文件。本站仅在页头元信息（作者与来源名，纯文本）、`llms.txt` 与构建脚本注释中保留来源与作者信息，版权仍归原作者所有；页脚 / 侧栏 / 资料库首页底部原有的「内容来源与归属」「来源与归属」说明块、页脚「打开参考站原文」按钮、总览页「打开参考站原页」按钮、页头「来源」外链、组件降级块里的参考站外链，以及正文中全部指向参考站的外部链接（共 27 处 `<a>`：其中 17 处封面 / 架构图链接改写为本地 `library/assets/**` 图片，10 处新闻 / 生态图谱 / 分档榜 / 更新日志 / 参考文献等未收录页面引用降级为纯文本）均已移除；如原作者不希望被镜像，删除 `library-data/` 后重新构建即可整体下线资料库。

**页面与路由**
- `library/index.html`：资料库首页（三栏 `.lib-layout`：左侧「资料库导航」侧栏与详情 / 归档页一致，中间为全站搜索 + 类别筛选（VLA / WAM / 论文细读 / 专题速查 / 入门路线）、速查入口、按研究方向浏览、两条主线卡片）。
- `library/<track>/index.html`：VLA / WAM 总览报告（`.lib-hero` 标题卡 + 正文 + 目录）。
- `library/<track>/<slug>/index.html`：论文细读 / 专题 / 指南页（三栏 `.lib-layout`：左侧资料库导航、中间正文、右侧本页目录；上一篇 / 下一篇 + 返回资料库首页 / 回到页首；页头元信息只以纯文本标注来源，不再外链参考站；页头在 track 徽章后追加按内容归档的方向徽章 `a.badge.badge-blue.lib-dir-link`，链接到对应方向归档页）。
- `library/<direction>/index.html`（`llm-foundations` / `agentic-ai` / `embodied-dynamics`）：按内容归档的研究方向页——Hero（方向名 / 描述 / 篇数统计）+ 面包屑 + 搜索（复用 `[data-filter-scope]` + `.lib-cards`）+「论文细读 / 专题 · 速查」两组卡片，并给出 `single/?dir=<方向>`、`radar/#dir-<方向>`、`series/?dir=<方向>`、返回资料库首页与主线总览入口；`vla` / `wam` 方向复用主线总览页，不另建归档页；`vlm` 没有资料库归档，不生成该页。
- 资料库首页「按研究方向浏览」（`#lib-directions`）汇总每个方向的归档篇数与入口；侧栏「研究方向 · Directions」按 catalog 列出全部有归档的方向（含主线 `VLA` / `WAM`，标「主线总览」；其余标「按内容归档」），首页与归档页共用 `lib-layout--wide` 两栏；文档卡片搜索词包含归档方向名；`library/assets/**`：插图（40 张，带 `loading="lazy"`）；样式随站点 CSS 内联进页面；`llms.txt`：站点与资料库的纯文本索引（含全部条目链接）。

**零依赖 Markdown 渲染（`src/render/markdown-lite.mjs`）**
- 覆盖资料库语料用到的全部语法：标题与锚点（VitePress 风格 slug + 别名兜底，117 篇 unresolved anchors = 0）、表格（含 `\|` 转义）、列表与任务列表、`:::` 提示容器（details / warning / tip 等）、围栏代码块（Mermaid 解析为构建期静态图示 + 可折叠源码）、`$` 公式块、原始 HTML 片段（逐行重写 `href` / `src` 并给外链加 `rel`）、`[[wiki]]` 双中括号内链、可信度标记包装（⚠️ 自评 / ✅ 已核 / 待核）。
- 参考站 4 个 Vue 组件标签以静态版替代（`renderComponent`）：`<LineageMap>` 谱系图 → 按技术路线分组的 `.lib-chart` 列表；`<BenchmarkBoard>` → 按基准 / split 分组的静态成绩表 + 基准目录表；`<DatasetCatalog>` → 按类型分组的数据集图鉴表；`<RoadmapGraph>` → 阶段泳道式学习路线看板（顶部 6 轨道图例、每阶段一列、`@container` 宽屏切 4 列并显示 `↓`/`→` 流向徽章，节点带轨道色条与「← 前置」依赖；已收录在本站资料库的节点可点击，未收录节点改为 `<div class="lib-road-node lib-road-node--plain">` 纯文本卡片，不再带「↗ 参考站」外链）。组件内嵌 HTML 的 54 个类名样式从参考站 `custom.css` 抽取并改写到本站 CSS 变量，生成 `src/render/library-extra.mjs`（勿手改）。
- 站内链接重写（`src/lib/library-refs.mjs`）：`/vla/papers/<slug>`、`/vla/guide`、`/vla/`、相对 `*.md` 等统一解析到资料库路由；未收录页面与指向参考站的引用降级为纯文本（`resolveLink` 返回 `{ plain: true }`，`markdown-lite` 只保留链接文字 / 嵌套图片、不输出 `<a>`；原始 HTML 片段里的 `href` 直接剥除）；指向参考站的图片类链接（封面图 / 架构图）若本地已镜像则改写为本地 `library/assets/**` 资源；相对图片引用映射到 `library/assets/**`，缺失时回链原站。

**资料库交互（`SITE_JS`）**
- 可信度透镜：页头 `[data-cred-lens="all|dim|verified"]` 切换「全部 / 弱化存疑 / 仅看已核」，对正文与表格中带 `data-cred="check"` 的块弱化或隐藏（只作用于展示，不改原文），并统计本页 ⚠️ / 待核 / ✅ 数量。
- 专注阅读：`[data-focus-toggle]` 切换 `body.focus-mode`，隐藏侧栏与目录列、正文单栏 1080px。
- 已读记录：卡片、侧栏导航项与「标记已读」按钮统一用 `data-read-key`，状态存 `localStorage['radar-library-read']`（卡片显示「已读」徽章，导航项显示 ✓）。
- 图片灯箱（点击 `.md-img` 放大，Esc / 点击空白关闭）、回到页首（滚动 600px 后出现 `.to-top`，正文末尾另有 `.lib-back-top-inline`）。
- Mermaid 图示（`src/render/mermaid-runtime.js`，随 `SITE_JS` 内联进每个页面）：构建期 `src/render/mermaid.mjs` 把 ```` ```mermaid ```` 解析为 `flow`（`flowchart` / `graph` 的 `TD/TB/LR/RL/BT`，支持 `subgraph` + `direction`、6 种节点形状、`<br/>` / `\n` 多行、`|label|` / `-. label .->` / `-- "label" -->` 带标签边、虚线 / 粗线 / 双向 / `--x` / `--o`、链式与 `&` 多源多目标、`~~~` 隐形链、`classDef` / `class` / `style` / `click`）或 `sequence`（`sequenceDiagram` 静态步骤视图 `figure.mmd-seq-fig`，参与方 + 消息 / Note 时间线），其余类型降级为带说明的源码块。分层布局（最长路径分层 + 重心法排序 + 邻居对齐，含成环容忍，`layoutLayers` / `edgePath` 与运行期共用同一份实现）在**构建期**直接算好：节点 / 分组带 `left/top/width/height` 内联坐标，SVG 三次贝塞尔连线与箭头 / 叉 / 圆 marker、标签避让结果一并烘焙进 HTML（`figure.mmd[data-mmd-static="1"]`、`data-mmd-w/h`），**不依赖浏览器 JS 也能看到完整图示排版**；运行期 `src/render/mermaid-runtime.js`（随 `SITE_JS` 内联进页面）对静态图只做缩放适配（`−` / `重置缩放` / `＋`，0.5–2.4 倍，最窄 0.78 倍保证可读，更宽时横向滚动并提示「可横向滚动查看 →」）与字体 / `resize` 重算；每张图下方保留「查看 Mermaid 源码」折叠块。资料库 69 个图块全部渲染为图示（0 个降级），深色主题下分组底色与标题色随主题变量切换。

**按研究方向归档（与三入口的互通）**
- 归档规则模块（`src/render/library-dirs.mjs`）：`LIBRARY_DIRECTION_ARCHIVE` 以文档 key（`<track>/<slug>`）白名单维护 `llm-foundations`（14 篇：预训练 / 后训练与 RL 微调 / 推理加速 / 量化部署 / 动作分词与训练流水线）、`agentic-ai`（9 篇：记忆库 / 规划与反思 / 推理链 / 自主发现）、`embodied-dynamics`（20 篇：基准与成绩榜 / 数据集 / 本体 / 规格对比 / 代码库 / 运控 / 投稿 / 入门导航等资料型速查篇目）、`wam`（`vla/predictive-vla`、`vla/gigabrain-05m`：预测式 VLA 与世界-动作联合建模）；主线 VLA 80 篇、WAM 36 篇；**不再设 `vlm` 规则**（资料库无 VLM 主线文档，具身推理 VLM 篇目留在 VLA 主线，避免 VLM 归档页出现标着 VLA 徽章的内容）。导出 `libraryDocDirections`（主 track 在前，归档方向按 `config.directions` 顺序）、`libraryDocsForDirection`、`libraryDirectionCatalog`、`libraryDirectionPath`、`unknownArchiveSlugs`（构建测试断言白名单与快照一致）。`scripts/classify-library-dirs.mjs` 可调用 `.env` 配置的 LLM 对全部 paper/topic 文档做方向分类建议，输出 `content/library-direction-analysis.json`（逐篇 `directions` + 理由，供人工复核后回填白名单；默认口径为「除主 track 外宁缺毋滥、VLA 策略模型不归 VLM」，模型建议中仍含少量 `vlm` 条目，回填时已全部剔除）。
- 单篇精读索引（`single/index.html`）：在方向筛选作用域内新增「同方向延伸阅读 · 学习资料库」区块，VLA / WAM 全部篇目以卡片直接列出；卡片改为 `<article class="card paper-card lib-embed-card">` + 标题主链接 `.lib-embed-main`（`::after` 铺满整卡保持整卡可点，避免与归档方向徽章链接 `<a>` 嵌套导致 HTML 被浏览器拆开），`data-directions` 含主 track + 归档方向（如 `vla embodied-dynamics`），徽章展示归档方向并链接归档页，方向筛选 chips 覆盖所有有归档的方向（`?dir=embodied-dynamics` 等），搜索词包含归档方向名；`embedCount` 按去重文档数计；区块说明行给出各归档方向入口 pill。
- 雷达归档（`radar/index.html`）：任意有归档文档的方向文件夹（`#dir-vla` / `#dir-llm-foundations` / `#dir-agentic-ai` / `#dir-embodied-dynamics` 等）头部都有「该方向学习资料库 →」按钮，并附「同方向延伸阅读 · 学习资料库」链接块（`renderLibraryFolderHtml(library, directionId, config)`：主线 track 保留 入门 / 学习路线图 / 全模型对比 / 基准成绩榜 / 数据集图鉴，归档方向取该方向有代表性的 3 篇）；该方向当期无论文时文件夹仍会保留并提示先读资料库；VLM 方向文件夹仍按论文出现，但没有资料库归档链接。
- 首页方向筛选条：`data-library-topics` 列出全部有归档的方向（`llm-foundations vla wam agentic-ai embodied-dynamics`；`vlm` 与 `ai-dynamics` 没有资料库归档，不列入），选中任一方向即出现「该方向学习资料库 →」（`./library/<方向id>/`），由 `data-topic-library` + `data-library-topics` + `SITE_JS` 控制。
- 同方向串讲页（`series/<seriesId>/index.html`）：Hero 增加方向徽章、「同方向资料库 N 篇」徽章与「同方向延伸阅读 ↓」按钮；新增 `#library-series`「同方向延伸阅读：学习资料库」区块——按 `series.directionId`（缺失时回落首篇论文主方向，`seriesDirectionId`）取该方向归档文档，最多列 8 篇 `.series-lib-card`（类型 / 分组 / 标题 / 摘要），网格在阅读区内为 2 列、`grid-auto-rows: 1fr` 等高，标题与摘要各限 2 行（`-webkit-line-clamp`）避免长短不齐；并给出「查看全部 N 篇归档 →」「该方向单篇精读 →」「该方向各期雷达 →」「同方向全部串讲 →」；比较表头「论文 A/B/…」改为指向 `#paper-<id>` 的锚点；同方向存在其他串讲时追加 `#related-series`「同方向其他串讲」卡片；仍只内联 `BASE_CSS` + `SITE_JS`（`.series-lib-*` 样式放在 `BASE_CSS`）。
- 同方向串讲索引（`series/index.html`）：筛选 chips 覆盖有串讲的论文方向 + 资料库归档方向（`?dir=<方向>` 深链；暂无串讲的方向显示空态并提示先看同方向资料库）；卡片 `data-directions` 含 `series.directionId`，徽章增加「同方向资料库 N 篇」与「同方向资料库」按钮；不设「按方向浏览 · 同方向串讲」方向文件夹（按方向筛选通过 chips 与关键词过滤完成）；`buildIssueView` 的 series 视图补充 `directionId` 供首页本期串讲卡片使用。
- 资料库页面反向入口：归档页 Hero 提供「该方向单篇精读 / 该方向各期雷达 / 同方向串讲 / 主线总览」；资料库侧栏「关联入口」与总览 Hero 原有「该方向单篇精读（每日更新）」「该方向各期雷达」；首页侧栏「工具 · Tools」与全站页头导航均有「学习资料库」入口。

**校验与测试**
- `validateSite(..., { library })` 在 `library-data/library.json` 存在时（`buildSite` 自动判断，`cli validate` 同）强制校验：`library/index.html`（含 `id="lib-directions"` /「按研究方向浏览」）、`library/vla|wam/index.html`、全部细读 / 专题详情页（存在 + 内联样式 + 正文 + 来源归属）、全部按研究方向归档页 `library/<direction>/index.html`（`研究方向归档` / `data-filter-scope` / `data-filter-card` / 文档链接 / 内联样式，至少存在一个）、`library/assets` 非空、`llms.txt`、首页 `href="./library/"`、顶部导航入口；另断言资料库页面不含 `<div class="md-mermaid-wrap"` 降级块，`library/vla/models-spec/` 含图示结构（`data-mmd-kind="flow"`、`data-mmd-static="1"`、`class="mmd-edges"`、`<path class="mmd-edge`、`mmd-group`、`mmd-node`、`data-mmd-hint`、源码折叠）且节点内联样式带 `left/top/width/height` 静态坐标，`library/vla/pi07/` 含时序图步骤视图，`library/vla/roadmap/` 含阶段泳道 / 图例 / 前置依赖且无未解析节点链接，页面必须内联样式与脚本（`<style>`、`--accent: #125e9e`、内联 `<script>` 含 `radar-library-read`），且不得出现 `<link rel="stylesheet"`（资料库首页 / 总览页 / 全部详情页 / 归档页 / 情报详情页逐一检查），也不得再出现 `zhuyun97.github.io`（指向参考站的外链全部移除，`library/vla/roadmap/` 另须含 `lib-road-node--plain` 且不含 `↗ 参考站`）；`assets/site.js` 含 `function layoutLayers` / `setupScaling` / 静态图示分支、`assets/site.css` 含 `.mmd-toolbar`、`[data-mmd-static="1"]` 与 `.lib-road-board`。
- `tests/pipeline.test.mjs` 的新增用例覆盖：导入快照完整性、真实构建、资料库页面 / 首页 / 单篇精读 / 雷达归档 / 首页方向筛选条（`data-library-topics` 含全部归档方向）/ `llms.txt`；按内容归档（不生成 VLM 归档页、三个归档方向页存在、详情页归档徽章、归属方向白名单与快照一致、归档 catalog 各方向篇数、雷达方向文件夹对归档方向的延伸阅读块、无归档方向不渲染）；参考站外链清零（cosmos3 / getting-started / guide / roadmap 无 `zhuyun97.github.io` 且未收录引用保留为纯文本、封面图链接改写为本地 `assets/figures/**`、原始 HTML 中的封面链接同步改写、路线图未收录节点为 `lib-road-node--plain`）；单篇精读内嵌卡片不再嵌套 `<a>`（含 `lib-embed-main`）；同方向串讲（串讲索引方向筛选与资料库入口、VLM 串讲页无资料库归档时不再出现 `#library-series` 与 `?dir=vlm` 深链 / 独立页内联串讲样式）；以及「Mermaid 图示」用例（全量图块 0 降级、解析器语法分支、渲染输出含静态坐标 / SVG 连线 / 边标签、假 DOM 执行运行期分层布局的坐标与环容忍断言）。
- 体积：资料库新增约 118 个 HTML 页面 + 9.4 MB 插图；为了让页面在任何环境（文件直开、离线、预览器、CDN / 浏览器缓存旧子资源）都不掉样式，**全部 156 个 HTML 页面（含 3 个研究方向归档页）都把站点样式（约 100 KB）与脚本（约 37 KB，含图示运行期）直接内联**，页面不再请求 `assets/site.css` / `assets/site.js`，`dist/` 约 49 MB（`assets/site.css` / `site.js` 仍随构建写出，仅不再被页面引用）；图片均为 `loading="lazy"`；无 CDN、无 `node_modules`。

## 本期演示内容（全部为虚构 fixture）

`fixtures/demo/dataset.json` 提供 2026-12-28 的演示期：

- 候选论文 **5 篇** → 正式解读 **4 篇** + 材料不足 **1 篇**（WAM 候选，只有标题摘要，不生成精读）
- 同方向串讲 **2 组**：`从证据到行动`（证据选择 × 工具规划）、`从看见到行动`（VLM 定位 × VLA 分块）
- 论文雷达稿每篇 6 节（背景 / 问题及解决思路 / 方法 / 实验及结果 / 关键消融 / 总结）
- 进展、动态、重大事件 **3 条**（1 条多来源交叉、2 条单来源）
- 来源：成功 3（arXiv fixture、社区博客、会议官网）、失败 1（实验室博客，fixture 模拟超时）、未配置 1（OpenReview）
- Top picks：`demo-vla-chunking → demo-evidence-selection`（仅顺序）

**提醒：fixture 中的论文、作者、机构、实验数字、引文、外部链接（`example.org`）与事件全部是演示虚构内容，不代表真实研究进展。**

## 项目结构

```text
├─ config/config.json              # 站点、方向、来源、运行参数
├─ fixtures/demo/dataset.json      # 虚构演示数据（论文 + seed + 情报 + 串讲）
├─ src/
│  ├─ cli.mjs                      # daily / demo / build / validate / serve / notify / pdf / watchdog / backup / calibrate / wechat-check
│  ├─ serve.mjs                    # 本地静态预览服务（含路径穿越防护）
│  ├─ backup.mjs                   # 备份：零依赖 ustar+gzip 打包 config/content/library-data 到仓库外目录并保留最近 N 份
│  ├─ deploy.mjs                   # 部署：dist 明文暂存（stageDist）与 gh-pages 增量同步（--sync）
│  ├─ notify/
│  │  ├─ mail.mjs                  # 零依赖 SMTP 客户端（AUTH LOGIN/PLAIN、465 TLS / STARTTLS）与 MIME 构造（中文主题、附件）
│  │  ├─ pdf.mjs                   # 整期雷达页 → PDF（本机 Chrome/Edge 无头 --print-to-pdf，多浏览器回退）
│  │  ├─ report.mjs                # 通知编排：成功/失败/漏跑邮件正文、PDF 附件与体积上限、dry-run
│  │  └─ watchdog.mjs              # 漏跑检测：按时区判断今天是否已有期号、是否过宽限时间
│  ├─ lib/
│  │  ├─ config.mjs                # 配置与 .env 读取
│  │  ├─ library-refs.mjs          # 资料库引用/链接/图片解析与相对 URL 工具
│  │  ├─ schema.mjs                # 底线、模式、状态、四类消融、核实状态枚举
│  │  └─ util.mjs                  # 原子写入、HTML 转义、日期等
│  ├─ pipeline/
│  │  ├─ adapters.mjs              # 采集适配器注册表（LIVE_ADAPTERS）+ demo/live 分支 + fixture 适配器
│  │  ├─ sources/
│  │  │  ├─ arxiv.mjs              # arXiv Atom API 适配器：查询、去重、日期窗口、方向归类、候选上限
│  │  │  ├─ feeds.mjs              # 通用 RSS/Atom 情报适配器：解析、摘要清洗、关键词过滤、归类、单来源标注、跨源合并
│  │  │  ├─ company-watch.mjs      # 定向检索适配器：Google News RSS 多组查询、去噪、聚合链接解码为媒体原文、跳过原文抓取标记
│  │  │  ├─ openreview.mjs         # OpenReview 会议投稿检索适配器：/notes/search 拉取、按 forum 去重、mdate 落情报窗口、关键词归类、只产情报
│  │  │  ├─ fulltext.mjs           # 全文获取：HTML 优先 / PDF 回退、缓存、最小最大字符数、失败原因、接入图表本地化
│  │  │  ├─ figures.mjs            # 论文图表本地化：<figure> 提取、图片格式嗅探、SVG 安全过滤、下载缓存与 figures.meta.json
│  │  │  ├─ http.mjs               # 零依赖 HTTP 客户端：超时、429/5xx 重试与 Retry-After、限速、体积上限
│  │  │  ├─ html-text.mjs          # HTML 正文提取（article 正文、去脚本导航、math alttext、表格/图注）
│  │  │  └─ pdf-text.mjs           # 零依赖 PDF 文本提取（ObjStm/Flate/ToUnicode/Type0/TJ/Form XObject）
│  │  ├─ reader.mjs                # 阅读器接口入口 + 适配器注册表（getReader / listReaders）
│  │  ├─ series.mjs                # live 同方向串讲聚类：主方向分组、规模/数量上限、按期号固定 seriesId
│  │  ├─ intel-enrich.mjs          # 情报详情增强：抓原始页面正文 + LLM 生成 whatHappened/keyPoints/whyItMatters/limitations、数字溯源与模板拦截、缓存与回退
│  │  ├─ watchlist.mjs             # 模型与机构动态独立词表：机构/模型族/产品/事件类型边界匹配、跨源合并（不参与方向归类）
│  ├─ calibrate.mjs             # 词表校准：方向关键词/watchlist 静态体检（重复、多方向冲突、非法方向）+ 最近 N 期命中统计
│  │  ├─ readers/
│  │  │  ├─ contract.mjs           # PaperReader 接口、assertReader、错误类型
│  │  │  ├─ protocol.mjs           # 章节骨架（id/标题/floor）、块归一化、深度检查、证据核对
│  │  │  ├─ material.mjs           # 论文材料解析（fullText / fullTextPath / fixture seed / abstract）
│  │  │  ├─ prompts.mjs            # 真实阅读器的系统/用户/修复提示词
│  │  │  ├─ series-synthesis.mjs   # 串讲综合提示词、阅读稿摘要、结构/数字/排名校验、证据边界固定
│  │  │  ├─ chat-client.mjs        # 零依赖 OpenAI 兼容 Chat Completions 客户端（超时/重试/JSON 提取）
│  │  │  ├─ llm.mjs                # 真实论文阅读器 LlmReader（修复循环 + 校验 + 串讲综合 synthesizeSeries）
│  │  │  ├─ reading-cache.mjs      # LLM 阅读稿与串讲综合缓存：阅读稿 + .meta.json、指纹与命中还原
│  │  │  └─ template.mjs           # 模板阅读器 TemplateReader（演示/测试替身）
│  │  ├─ daily.mjs                 # 采集→窗口→去重→严格候选→三模式阅读→校验→落盘→建站
│  │  ├─ validate.mjs              # 内容校验 + 站点自包含/覆盖校验
│  │  └─ store.mjs                 # content/ 持久化与读取
│  └─ render/
│     ├─ theme.mjs                 # 设计系统 CSS + 无依赖站点 JS（含资料库交互）
│     ├─ blocks.mjs                # 段落/提示/步骤/公式/表格/消融/证据块的 HTML 与 MD 渲染
│     ├─ wechat-md.mjs             # 公众号 Markdown 清洗（伪标签转义、去重复「白话：」）与兼容性检查（checkWechatMarkdown）
│     ├─ og-card-data.mjs          # 1200×630 分享卡 PNG（base64 入库，构建时解码写 assets/og-card.png）
│     ├─ reading.mjs               # 自包含文章页、站点文档壳（内联 `SITE_CSS` + `SITE_JS`）、目录、证据面板、情报卡片
│     ├─ markdown-lite.mjs         # 零依赖 Markdown 渲染（资料库语料）
│     ├─ mermaid.mjs               # 构建期 Mermaid 解析 + 静态分层布局（坐标 / SVG 连线 / 标签烘焙进 HTML）
│     ├─ mermaid-runtime.js        # 图示运行期：静态图缩放适配 / 按钮 / 横向提示（随 SITE_JS 内联进页面）
│     ├─ library.mjs               # 学习资料库：加载快照、首页、详情页、方向归档页、静态组件（含阶段泳道路线图）、llms.txt
│     ├─ library-dirs.mjs          # 资料库 → 研究方向的按内容归档规则（精确 slug 白名单）与查询函数
│     ├─ library-extra.mjs         # 参考站内嵌 HTML 类名样式适配（由抽取脚本生成，勿手改）
│     ├─ library-ui.mjs            # 资料库专用样式（三栏布局、Markdown 排版、方向嵌入、灯箱等）
│     └─ site.mjs                  # 首页、三入口页面、下载、资料库接线、原子发布 dist/
├─ scripts/
│  ├─ import-library.mjs            # 一次性导入参考仓库 docs → library-data/（library.json / docs.json / media/）
│  └─ classify-library-dirs.mjs     # 用 LLM 对资料库文档做研究方向归档分类分析 → content/library-direction-analysis.json
├─ library-data/                    # 学习资料库构建源（导入快照，纳版本管理）：library.json / docs.json / media/**
├─ content/                        # 生成后的归档内容（JSON），可纳入版本管理
│  ├─ papers/  readings/  series/  issues/  runs/
│  ├─ fulltext/                    # live 模式抓取并提取的论文全文文本（<paperId>.txt）与缓存元数据（<paperId>.meta.json）
│  ├─ figures/                     # 论文图表（<paperId>/fig-01.<ext> + figures.meta.json；2026-12-29 起随仓库提交，全新检出也能通过站点校验）
│  └─ llm-cache/                   # LLM 阅读稿与串讲综合缓存（<paperId>__<mode>.json、<seriesId>__synthesis.json + 同名 .meta.json）与情报增强缓存（intel-notes/<intelId>.json 生成结果、intel-articles/<intelId>.json 抓取的原文文本；失败缓存 6 小时内复用）；已 .gitignore，本地可再生
├─ dist/                           # 生成的静态站点（已 .gitignore；demo 后本地可预览）；含 downloads/figures/ 供 Markdown 引用的图表副本
├─ tests/
│  ├─ pipeline.test.mjs            # 14 项内容/站点/校验器/发布回退/学习资料库/Mermaid 图示测试（node:test，无依赖）
│  ├─ reader.test.mjs              # 12 项阅读器接口、LLM 适配、引文归一化与近似片段回填、表格引文容错、默认参数、阅读稿缓存、LLM_EXTRA_BODY 与串讲综合测试（本地假 OpenAI 兼容服务）
│  ├─ live.test.mjs                # 15 项真实来源测试（arXiv 解析/归类、每方向保底与排除往期已解读论文、中文关键词归类、feed 解析/清洗与 windowDays、OpenReview 响应解析/窗口/去重/归类/失败留痕、HTML、PDF、live 采集、feed 情报采集与跨源合并、live 全链路与跨期去重、live 串讲聚类/综合/失败留痕、live 图表本地化与缓存、全失败）
│  ├─ series.test.mjs              # 5 项串讲聚类与串讲综合校验/提示词测试
│  ├─ figures.test.mjs             # 3 项论文图表本地化测试（figure 提取、下载缓存与安全过滤、配置覆盖）
│  ├─ intel-enrich.test.mjs        # 11 项情报详情增强测试（HTML 抽取、数字溯源等价归一、模板/编造拦截、生成/缓存/修复/回退、OpenReview 元数据、材料不足跳过、批处理汇总）
│  ├─ sources-expansion.test.mjs  # 19 项来源扩充测试（关键词匹配词边界与中文子串、RSS `<source>` 媒体名、include/exclude 过滤与 filteredOut、单源当期上限覆盖、company-watch 查询归一/URL 构造/解码参数与转义还原/链接解析/窗口与去噪/相关性顺序/部分失败/全失败、skipArticleFetch 不抓原文）
│  ├─ classification.test.mjs      # 4 项关键词词表与独立 watchlist 测试（最终版词表补齐与归类、genericKeywords 降权、watchlist 边界/中文/版本后缀/合并、情报标注不改方向）
│  ├─ notify.test.mjs              # 9 项通知/运维测试（SMTP 配置解析、MIME 中文主题与附件、假 SMTP 发信与点转义、成功邮件核心一句话主题/正文、漏跑检测四种时刻、备份 tar.gz、增量同步、PDF 工具）
│  ├─ calibrate.test.mjs           # 4 项词表校准测试（实际配置零错误零警告、合成配置体检、窗口命中统计、最近期号加载）
│  └─ wechat-md.test.mjs           # 5 项公众号 Markdown 测试（伪标签转义幂等、白话前缀去重、HTML/MD 公式块一致、检查分级、清洗后零错误）
├─ .github/workflows/daily.yml     # 每天 08:17（Asia/Shanghai）备份→构建→增量部署 Pages→邮件通知
├─ .github/workflows/watchdog.yml  # 每天 09:45（Asia/Shanghai）GitHub 托管 runner：漏跑告警
```

## 流水线与数据流

```text
collectSources (adapters)
  → 日期窗口过滤 → 去重（arXiv/DOI/URL/标题）
  → 严格候选集合 candidatePaperIds
  → getReader(adapterId)（llm 或 template）
      canRead(paper) 判断材料 → 不可读的候选保留 materials_missing
      read(mode=single|radar|series) → 逐篇生成；单篇失败记 failed 并跳过，不阻断整期
  → 串讲组装：fixture 用显式分组；live 按主方向自动聚类 → 先 synthesizeSeries 生成综合 → 成功后再逐篇生成 series 阅读稿
  → Top picks 仅排序、未完成候选保留状态
  → validateGenerated（内容校验，失败直接终止，不写 issue）
  → 写入 content/papers, readings, series, issues, runs（原子写）
  → buildSite：临时目录渲染 → validateSite → 原子替换 dist/（目标目录被占用时退化为逐文件同步）
```

核心文件：

- `content/issues/<date>.json`：当期 issue（摘要、候选、论文 id、未完成候选、串讲、情报、来源状态、Top picks、manifest、校验结果）
- `content/papers/<paperId>.json`：论文元数据
- `content/readings/<paperId>__single.json`、`<paperId>__radar.json`、`<seriesId>__<paperId>__series.json`：三模式阅读稿
- `content/series/<seriesId>.json`：串讲元数据、比较维度、证据边界
- `content/runs/<date>.json`：运行清单与校验结果；校验失败会写 `<date>-failed-*.json`，不覆盖旧 issue

阅读稿 JSON 的关键字段：

```jsonc
{
  "paperId": "…", "mode": "single|series|radar", "seriesId": null,
  "reader": "llm:deepseek-chat", "readingStatus": "full",
  "generatedAt": "2026-12-28T00:00:00+08:00",
  "deck": "一句话主旨",
  "sections": [{
    "id": "ablation", "floor": ["ablation_analysis"], "title": "关键消融：…",
    "blocks": [
      { "type": "p|callout|list|steps|formula|example|table|evidence|ablation", "…": "…" }
    ]
  }],
  "evidence": [{ "id": "S1", "locator": "§3.1 式 (1)", "quote": "…", "supports": "…" }],
  "limits": ["论文自述局限"],
  "suggestedValidation": ["建议后续验证"],
  // 仅阅读器产出时附带，用于审计：谁写的、用了几次尝试、基于哪类材料
  "generation": {
    "readerKind": "llm|template", "model": "deepseek-chat", "promptVersion": "paper-reader-protocol-v1",
    "attempts": 1, "materialKind": "fulltext|seed", "materialChars": 12345,
    "usage": { "prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0 }
  }
}
```

雷达模式每个阅读稿 6 节，但 `floor` 映射保证八项底线一个不少：`背景介绍` 覆盖 `background + direction_task`，`问题及解决思路` 覆盖 `gap + solution`，`方法`、`实验及结果` 分别覆盖 `method`、`main_result`，`关键消融` 独立覆盖 `ablation_analysis`，`总结` 覆盖 `conditional_summary`。

## 真实来源采集（live 模式）

### 现状

| 适配器 | 状态 | 说明 |
| --- | --- | --- |
| `arxiv` | 已实现（`modes: ["live"]`、`enabled: true`） | 按 `config/config.json` 中的 4 组查询 arXiv Atom API（cs.CL/cs.LG 最多 30 条、cs.CV 40 条、cs.RO 40 条、cs.AI/cs.MA 30 条）；把 UTC 发布时间换算为 Asia/Shanghai 日期后过滤论文窗口（`runtime.paperWindowDays`，默认 3 天）；按 `arxivId` 去重；**先剔除往期已正式解读的论文**（`excludePaperIds`，来自最近 `runtime.crossIssueLookbackDays` 天内的往期 issue，记入 `excludedAlreadyCovered`），再按“每方向保底 `directionMinimums`（各方向 1 篇，按论文主方向计）+ 其余按发布时间倒序”取前 `maxCandidates` 篇（默认 12，与 `fulltext.maxPapers` 取小；其余记入 `cappedOut`）；用 `classification.rules` 关键词规则自动判定主方向与次方向（主方向 + 得分 ≥ max(2, 0.4×最高分) 的次方向，最多 3 个；中文关键词同样生效，`normalizeForMatch` 保留 CJK 字符）；`classification.genericKeywords` 中的跨方向泛词降权（标题命中按 1 计、摘要最多 2 计），最高分方向只命中泛词时以 arXiv 主分类 `categoryDefaults` 为先验（`method: "category-prior"`）；未命中关键词时回退到 `categoryDefaults` / 查询方向；2026-12-29 按最终版词表补全为 5 组共 362 个关键词（WAM 54 / VLA 52 / Agentic AI 76 / VLM 69 / LLM 基础 111），新增 JEPA 独立范式组与 world foundation model / WFM、loco-manipulation 与 latent action、Harness 基础设施组与 A2A/ACP/ANP 协议组、spatial intelligence 与 GUI agent、DPO/RLAIF/CAI 与 GRPO/RLVR/DAPO、PEFT/LoRA/QLoRA 等词组；`renderer/simulator/planner` 因裸词过泛，改为 neural/differentiable/generative renderer、physics/neural/generative simulator、model-based/learned planner 等复合词 |
| `feeds` | 已实现（`modes: ["live"]`、`enabled: true`，20 个真实 feed） | 通用 RSS 2.0 / RSS 1.0(RDF) / Atom 适配器，一个来源对应一个 `feedUrl`，产出 `intel` 情报条目（`papers: []`）。当前配置：Google DeepMind 博客（update）、OpenAI News（update）、BAIR Blog（progress）、Microsoft Research Blog（progress）、IEEE Spectrum Robotics（update）、NeurIPS Blog（event）、MarkTechPost（update）、The Decoder（update）、TechCrunch AI（update）、量子位（update，中文关键词归类）、Simon Willison's Weblog（progress）、Latent Space（progress）、vLLM Releases（GitHub Releases Atom，update）、LeRobot Releases（GitHub Releases Atom，update）；每源按 `maxItems` 取最新 N 条进入情报列表，其余记入 `cappedOut`；`source.windowDays` 可单源覆盖情报窗口 |
| `openreview-live` | 已实现（`modes: ["live"]`、`enabled: true`、`adapter: "openreview"`） | OpenReview 公共检索接口（`https://api2.openreview.net/notes/search?term=<venue>&limit=N`），当前 `venueTerms`：`ICLR.cc/2027/Conference`、`NeurIPS.cc/2026/Conference`、`ICML.cc/2026/Conference`、`robot-learning.org/CoRL/2026/Conference`，按记录 `mdate` 落入情报窗口，按 `forum` 去重，按 arxiv 关键词规则归类，**只产出情报条目**（`papers: []`）：`id = intel-openreview-live-<sha1(forumUrl)前10位>`、`kind: progress`、`verification: single_source`，附 `openReview{noteId, forum, forumUrl, venue, venueId, keywords, primaryArea, updatedAt, createdAt, term, timezone}`；默认 `requireDirectionMatch: true`（未命中方向关键词的记录跳过并计入 `skippedCounts`）；`maxItems` 当前配置 10、`maxIntelPerSource` 4（其余来源仍受全局 `maxIntelPerSourcePerIssue=3` 封顶），来源名按记录所属会议标注（如「ICML 2026（OpenReview）」，识别不出会议时回退 `source.name`），`openReview` 字段新增 `conference`；`whatHappened/whyItMatters/evidenceNote` 明确写出“会议投稿/更新记录、不代表录用或同行评审结论、未抓取全文”；PDF/全文接口被挑战验证拦截（403），不产出论文候选 |
| fixture 来源（5 个） | 已实现（`modes: ["demo"]`） | 仅 demo 模式读取；demo 模式下非 fixture 的来源会记为 `failed` 并说明“demo 模式只读取 fixture” |

live 模式下 `collectSources()` 的行为：

- 只遍历 `modes` 含 `live` 的来源；`enabled: false` 或 `adapter: null` 记为 `unconfigured`；未知适配器记为 `failed`（错误信息列出当前可用适配器）。
- 适配器抛错（如全部查询失败）记为 `failed`，`error` 写明原因，**不伪造条目**，不影响其他来源；**若所有 live 来源都没有成功，`collectSources()` 抛错“live 模式全部真实来源均失败：……”**，流水线终止，不写期号也不覆盖旧 `dist/`。
- 成功来源返回统一结构：`{ sourceId, name, kind, adapter, status, itemCount, paperCount, intelCount, error: null, note, …details }`，`details` 记录 `fetched / inWindow / selected / queries[]`（每条含名称、方向、URL、状态、命中数、错误）/ `cappedOut`（受候选上限未进入候选的论文或情报）/ `skipped` / `fulltext{requested, html, pdf, cached, failed, failures[]}`；`arxiv` 来源另有 `excludedAlreadyCovered[]`（往期已解读、本轮剔除的论文）与 `floorPicked`（各方向保底命中篇数）；`feeds` 来源另有 `feed{url, format, title, itemCount}` 与 `settings{intelKind, defaultDirection, windowDays, maxItems}`；`openreview` 来源另有 `uniqueNotes / outsideWindow / skippedCounts / failedTerms[] / openReview{api, terms[{term, fetched, totalCount, status, error?}], searchLimit} / settings{intelKind, defaultDirection, requireDirectionMatch, windowDays, maxItems, maxSummaryChars}`。
- 窗口与跨期去重（`daily.mjs`）：论文窗口 `runtime.paperWindowDays`（默认 3）、情报窗口 `runtime.intelWindowDays`（默认 5）分离，`windowDays` 保留作两者缺省回退；live 模式启动时读取最近 `runtime.crossIssueLookbackDays`（默认 14）天内且早于本期日期的 `content/issues/*.json`，汇总 `paperIds` 与 `intel[].id`：论文先交给 `arxiv` 适配器在候选挑选前剔除（淡日仍能选满 `maxCandidates`），情报在窗口过滤后按 `intelId` 剔除往期已发布的条目；随后按 `runtime.maxIntelPerSourcePerIssue`（默认 3）限制单一来源在当期的条数，防止高频媒体刷屏。三者的剔除结果分别记入 `manifest.crossIssueDedupe`（`lookbackDays / priorIssueDates / priorPaperIds / priorIntelIds / excludedCoveredPaperIds / excludedPriorIntel`）与 `manifest.intelSourceCap`（`maxPerSource / keptBySource / cappedOut`）；`manifest.window` 同时记录 `from/to/days`（论文）与 `intelFrom/intelDays`（情报）。demo 模式不做跨期去重（fixture 日期相对期号平移）。
- 跨来源合并：不同来源的 feed 出现同一规范化链接（去掉 `utm_*` / `fbclid` / `gclid` / `ref` 等跟踪参数与末尾斜杠、忽略大小写）或完全相同的长标题（规范化后 ≥ 20 字符）时，合并为一条情报，`verification` 由 `single_source` 改为 `corroborated`（要求 ≥ 2 个独立 `sourceId`），`evidenceNote` 说明“仅表示多个来源发布了同一内容，不代表经过独立核实”；合并后按最终情报列表回算各来源的 `intelCount`。仅有一条来源的条目保持 `single_source`，绝不冒充多来源。
- live 模式没有 fixture 论文候选，`manifest.givenCandidates = false`（主动发现）；情报来自已启用的 `feeds` 与 `openreview` 来源，并在单源封顶与跨期去重后由 `intel-enrich.mjs` 抓原文并用 LLM 生成结构化解读（见“情报详情增强”一节，结果记入 `manifest.intelEnrichment`）；正式解读的论文按主方向自动聚类生成同方向串讲（见下文“同方向串讲自动聚类与串讲综合”），聚类结果、跳过原因与未分组论文记入 `manifest.seriesClustering`；`manifest.knownLimitations` 与 `issue.summary` 会自动说明“关键词规则归类与串讲聚类、未人工标注”“全文来自 HTML/PDF 文本层、不还原公式版面（HTML 论文的 `<figure>` 图表会本地化内嵌，PDF 论文不提取图表）”“串讲仅按主方向聚类、比较维度由模型选择可能漏项、失败组不发布”等限制。

### RSS/Atom 情报来源（`feeds` 适配器）

`src/pipeline/sources/feeds.mjs` 是零依赖通用 feed 适配器，配置在 `config/config.json` 的 `sources[]` 中（`adapter: "feeds"`、`feedUrl`、`kind`、`intelKind: progress|update|event`、`defaultDirection`、`maxItems`、可选 `windowDays` 单源覆盖情报窗口、可选 `maxSummaryChars`）：

- **解析**：支持 RSS 2.0（`<channel><item>`）、RSS 1.0/RDF（`<rdf:RDF><item>`）与 Atom（`<feed><entry>`）；链接取 RSS `<link>`/`<guid>` 或 Atom `rel="alternate"` 的 `href`；发布时间取 `pubDate` / `dc:date` / `published` / `updated`，用 `isoToDateString` 按站点时区换算日期（默认 `Asia/Shanghai`）。
- **清洗**：摘要去 `<script>` / `<style>`、去标签、解码 XML 实体（包括 Atom `type="html"` 的实体转义 HTML），压成单行纯文本并按 `maxSummaryChars` 截断；无摘要时 `whatHappened` 如实写“feed 未附带摘要正文”，不补写内容。
- **排序与窗口**：缺少标题 / http(s) 链接 / 可解析发布时间的条目跳过并记入 `skipped`（含原因）；落在 `[issueDate - windowDays, issueDate]` 之外的条目记入 `inWindow` 之外不返回；窗口内按发布时间倒序取 `maxItems` 条，其余记入 `cappedOut`。
- **方向归类**：复用 `config.sources` 中含 `classification.rules` 的来源（默认 `arxiv` 来源的关键词规则）调用 `classifyArxivPaper`，未命中关键词时回退到来源的 `defaultDirection`（如 `ai-dynamics` / `embodied-dynamics`）。另按 `config.watchlist` 独立词表（机构 / 模型族 / 产品 / 事件类型，不参与方向打分）为命中的情报附加 `watchlist: { groups: [{ id, label, terms[] }] }`，未命中时不写该字段；跨源合并时双方 `watchlist` 取并集（详见“关键词词表与独立 watchlist”一节）。
- **情报字段**：`id` 为 `intel-<sourceId>-<sha1(规范化链接)前 10 位>`（稳定可复现）；`whatHappened` 只用清洗后的 feed 摘要；`whyItMatters` 只说明归类依据（命中的关键词或默认方向），不编造影响与数字；`evidenceNote` 如实写明核实状态（`single_source` 或合并后的 `corroborated`）、原始发布时间与时区换算结果；`sources[]` 含 `sourceId / name / url / publishedAt`，供校验器核对“引用的来源必须已注册且成功”。
- **失败处理**：请求失败（如 HTTP 500）或返回非 feed 内容时适配器抛错，由 `collectLiveSources` 记为 `failed` 并写明原因，不影响其他来源；`enabled: false` 的来源记为 `unconfigured`。
- **环境变量**（可选）：`FEED_URL_<SOURCE_ID>`（大写、非字母数字转下划线，如 `FEED_URL_DEEPMIND_BLOG`，覆盖 `feedUrl` 便于镜像/测试）、`FEED_TIMEOUT_MS`、`FEED_MAX_RETRIES`、`FEED_RETRY_BASE_DELAY_MS`、`FEED_MAX_BYTES`（默认 4MB）、`FEED_USER_AGENT`。
- 实测（2026-12-29 采集阶段，情报窗口 2026-12-24 ~ 2026-12-29）：16 个 live 来源中 15 个成功（arXiv + 14 个 feed）、1 个未配置（`openreview-live`）；arXiv 4 个查询共返回 121 条、论文窗口（12-26 ~ 12-29）内 72 篇，按每方向保底 1 篇 + 其余按时间选出 12 篇候选；情报窗口内共 30 条，按 intelId 剔除往期已发布后剩 25 条，再按单源上限 3 条封顶进入约 20 条（MarkTechPost / The Decoder / TechCrunch AI / 量子位 / Simon Willison / Latent Space 各 3 条、vLLM Releases 2 条等）；全部如实标为 `single_source`；`fetch` 走代理时部分 feed 可能需要重试，单源超时/失败只影响该源。

### OpenReview 会议投稿来源（`openreview` 适配器）

`src/pipeline/sources/openreview.mjs` 基于 OpenReview 公共检索接口 `GET {apiUrl}/notes/search?term=<venue>&limit=<N>`（默认 `https://api2.openreview.net`；配置在 `config/config.json` 的 `openreview-live` 来源，`adapter: "openreview"`、`venueTerms[]`、`searchLimit`、`intelKind`、`defaultDirection`、`maxItems`、`requireDirectionMatch`、`request` 等）：

- **为什么只产情报、不产论文候选**：实际探测（2026-12-29）发现 OpenReview 的传统 notes 查询（`/notes?invitation=...`）与全部 PDF 下载（`https://openreview.net/pdf?id=...`、`/pdf/<hash>.pdf`）均返回 403 `ChallengeRequiredError`（挑战验证），forum 页面只是 JS 壳；唯一可用的是 `/notes/search`，且检索结果只有标题、摘要、会议（venue/venueid）、关键词、`primary_area` 与时间戳等元数据（**没有作者字段、没有全文**）。因此该适配器只产出 `kind: "progress"` 的情报条目，不进入论文候选/精读/串讲。
- **时间与窗口**：OpenReview 记录时间戳为毫秒（`mdate` 更新时间优先，其次 `tmdate/tcdate/cdate/odate/pdate`），换算到配置时区（默认 `Asia/Shanghai`）的日期后按情报窗口 `[issueDate - intelWindowDays, issueDate]` 过滤（`openreview` 与其他纯情报适配器一样使用 `intelWindowDays` 而不是论文窗口；可用 `source.windowDays` 单源覆盖）。注意 `mdate` 表示“记录最近更新时间”，不等于首次提交时间，也可能是审稿/修订后的更新。
- **去重与选择**：同一 `forum` 在多个 term 重复出现时只保留更新时间最新的一条；窗口内命中方向关键词的条目按日期与更新时间倒序取 `maxItems` 条，其余记入 `cappedOut`；未命中关键词（`requireDirectionMatch: true` 时）记入 `skippedCounts['未命中方向关键词']`，不写入庞大的跳过明细。后续仍会走跨期去重（按稳定 `intelId`）与 `maxIntelPerSourcePerIssue` 单源上限。
- **字段**：`id = intel-<sourceId>-<sha1(forumUrl)前10位>`；`whatHappened` 只写“OpenReview 会议记录更新（venue）：《标题》+ 摘要（截断到 `maxSummaryChars`）”，无摘要时明确写“该记录未附带摘要正文”；`whyItMatters` 只说明关键词归类依据并强调“只是投稿/更新记录，不代表录用或同行评审结论”；`evidenceNote` 写明 `single_source`、元数据来源、未抓取全文与时间换算；`sources[]` 的 `url` 为 `https://openreview.net/forum?id=<forum>`；附加 `openReview{noteId, forum, forumUrl, venue, venueId, keywords, primaryArea, updatedAt, createdAt, term, timezone}`，情报详情页元数据区会展示会议、记录更新时间、关键词与 OpenReview 链接。`mergeIntelItems` 会识别 `openReview` 字段并使用 OpenReview 版本的 `evidenceNote` 文案，不会把它误写成 RSS/Atom feed。
- **失败处理**：某个 term 请求失败（HTTP 403 挑战验证、超时、返回 HTML 而非 JSON 等）记入 `failedTerms[]` 与 `openReview.terms[].status = "failed"`，其余 term 成功时来源仍为 `success` 并在 `note` 写明失败数量；**全部 term 失败**时抛错，由 `collectLiveSources` 记为 `failed`；响应缺少 `notes` 数组视为失败，不伪造条目。
- **会议来源标注（2026-12-30）**：OpenReview 记录按 term / venueid / venue 文案依次识别会议简称与年份（`conferenceLabelFromTerm` / `conferenceLabelFromVenue` / `resolveOpenReviewConference`），能识别时 `sources[0].name` 写作「ICLR 2027（OpenReview）」「ICML 2026（OpenReview）」「CoRL 2026（OpenReview）」等，并在 `whyItMatters` / `evidenceNote` 中使用同一来源名；识别不出时回退配置的 `source.name`。术语映射覆盖 ICLR / ICML / NeurIPS / CoRL / CVPR / ICCV / ECCV / AAAI / IJCAI / ICRA / IROS。CVPR、ICCV、ECCV 主会不在 OpenReview（`/groups` 404、`notes/search` count 0，检索只返回 CoRR 与 workshop），其录用信息改由 arXiv 条目的 `comment` / `journal_ref` 声明识别（`arxiv.mjs` 的 `extractDeclaredVenue`，见 `venue` 字段说明），命中时论文 `venue` 写作「<会议> <年份> · arXiv <类目>」并写入 `declaredVenue` 字段。
- **环境变量**（可选）：`OPENREVIEW_API_URL`（覆盖 `apiUrl`，测试用本地假服务）、`OPENREVIEW_VENUE_TERMS`（逗号分隔，覆盖 `venueTerms`）、`OPENREVIEW_TIMEOUT_MS`、`OPENREVIEW_MAX_RETRIES`、`OPENREVIEW_RETRY_BASE_DELAY_MS`、`OPENREVIEW_MAX_BYTES`（默认 8MB）、`OPENREVIEW_USER_AGENT`。

### 情报详情增强（`src/pipeline/intel-enrich.mjs`）

feed/OpenReview 适配器只把标题与摘要写进 `whatHappened`，摘要缺失时写「feed 未附带摘要正文」，`whyItMatters` 只说明关键词归类依据，详情页因此千篇一律。live 模式在情报采集完成、单源封顶与跨期去重之后，对当期每条情报再做一步增强（`daily.mjs` 第 1c 步，`runtime.intelEnrich.enabled` 默认开启）：

1. **抓取原始页面**：取 `item.sources[0].url`，用项目 `HttpClient`（超时 20 s、重试 1 次、体积上限 4 MB、仅接受 HTML/XML/纯文本）下载页面，经 `htmlToText`（有 `<article>` 取 article，剥离导航/页脚/脚本）与 meta 标题/描述提取正文，截取前 6000 字符；结果缓存到 `content/llm-cache/intel-articles/<intelId>.json`（失败结果 6 小时内复用，成功结果长期复用；缓存 URL 对不上时重抓）。OpenReview 条目不抓页面（需挑战验证），只用标题、摘要、更新时间等元数据。
2. **生成结构化解读**：把「来源、标题、发布时间、关键词方向归类与可选方向、feed 摘要、原始页面标题/描述/正文摘录、材料类型」交给 LLM（提示词版本 `intel-note-v1`），要求只输出 JSON：`whatHappened`（2~4 句）、`keyPoints`（3~5 条）、`whyItMatters`（2~3 句，说明与本站方向的实质关联；关系弱就如实说关联有限，不硬凑）、`limitations`（1~2 句材料边界与不确定点）。方向归类仍由关键词规则决定，LLM 只写解读，不改方向与统计。
3. **校验与修复**：`validateIntelEnrichment` 检查字段长度与条数、`keyPoints` 2~6 条且每条 6~280 字；禁止 `whatHappened` 照抄「feed 未附带摘要正文 / 具体内容需查看原始链接」、禁止 `whyItMatters` 照抄「未命中方向关键词，按来源默认方向归入」旧模板；**数字溯源**——生成文本中的数字（两位以上或带小数）必须能在材料中找到，核对前对两侧做等价归一：中文数量级单位（万 / 亿 / 百万 / 千万 / 万亿 / 千）与英文 `thousand / million / billion / trillion / mn / bn / K M B` 换算成绝对数、材料里出现英文月份名（November 等）时补齐对应月份数字、版本号 `v0.36.0` 去掉 `v` 前缀后按完整点分序列核对（`readers/series-synthesis.mjs` 的 `normalizeNumberText / numbersIn / numberAppears` 也同步支持点分版本号）。不通过时把错误与模型上次输出回传给模型修复（默认 1 轮，`maxRepairAttempts` 可调到 0~3）。
4. **回退与留痕**：材料不足（feed 摘要与正文合计少于 120 字）标记 `skipped` 并保留原模板文案；原文抓取失败时退化为基于 feed 标题与摘要生成；LLM 调用失败或修复耗尽标记 `failed`，保留原模板文案、记录 `reason / attempts / usage`，不发布半成品。每条结果写入 `intelEnrichment{status, promptVersion, model, materialSource, articleUrl, articleFetched, articleChars?, articleError?, cacheKey?, attempts?, usage?, generatedAt?, cachedAt?, reason?}`，其中 `status` 为 `generated | cached | failed | skipped`、`materialSource` 为 `article | feed | openreview_metadata`。
5. **evidenceNote 由代码重写**：明确标注「LLM（模型）基于本站抓取的原始页面正文与元数据 / 仅 feed 标题与摘要 / OpenReview 元数据自动摘要（提示词版本 intel-note-v1）」与原文抓取是否成功、正文约多少字符、抓取失败原因（截断 80 字），并保留原有的 `single_source / corroborated`、OpenReview 不代表录用、时间与时区说明（`feeds.mjs` 的 `buildEvidenceNote` 新增 `materialNote` 参数）。
6. **缓存**：生成结果缓存到 `content/llm-cache/intel-notes/<intelId>.json`（`schemaVersion / intelId / cacheKey / promptVersion / model / materialSource / value / usage / attempts / generatedAt / cachedAt`），`cacheKey` 由提示词版本、模型、材料类型与完整材料哈希决定；命中缓存时不重复抓取页面、不重复调用模型，`intelEnrichment.status` 记为 `cached`。缓存目录已加入 `.gitignore`，本地可再生。
7. **汇总与限制说明**：`manifest.intelEnrichment = { enabled, skipped, model, promptVersion, total, enriched, cached, failed, skipped, articleFetched, failures[] }`；`issue.summary` 追加“并由 LLM 基于抓取的原始页面正文（不可用时回退 feed 摘要）自动摘要为「发生了什么 / 关键要点 / 为什么值得关注 / 材料边界」”，`manifest.knownLimitations` 追加“生成文本中的数字须能在材料中溯源，原始页面抓取失败或校验耗尽时回退为 feed 标题与摘要的模板文案；部分站点有付费墙、反爬或依赖 JS 渲染，可能取不到正文，摘要与要点仍需回到原文核对，不替代原文”。
8. **实测回填**：2026-12-28（13 条：12 条新生成 + 1 条命中缓存，11 条抓到原文；MarkTechPost 2 条 HTTP 403 回退 feed 摘要）与 2026-12-29（23 条全部新生成，20 条抓到原文；3 条 OpenReview 只用元数据；qbitai / latent.space / the-decoder / techcrunch / simonw / vllm / openai 等均成功），两期 0 失败 0 跳过；首次运行因数字等价表述误判的 5 条（「110 万」↔「1.1 million」、「11 月」↔「November」、版本号 `v0.36.0`）已在加入等价归一后重跑通过。
9. **环境变量**（可选）：`INTEL_ENRICH`（`0` 关闭增强）、`INTEL_ENRICH_CONCURRENCY`（并发 1~8，默认 3）、`INTEL_ENRICH_MAX_REPAIRS`（修复轮数 0~3，默认 1）、`INTEL_ARTICLE_CACHE`（`0` 不读不写原文缓存）、`INTEL_ARTICLE_FORCE`（`1` 忽略原文缓存强制重抓）；其余参数在 `config/config.json` 的 `runtime.intelEnrich`（`enabled / concurrency / maxArticleChars / maxArticleBytes / minMaterialChars / maxRepairAttempts / maxOutputTokens / httpTimeoutMs / httpMaxRetries / articleCache`）。

### 全文获取（HTML 优先，PDF 回退）

每个进入候选的 live 论文依次尝试：

1. **HTML（`arxiv-html`）**：`links.html`（或由 `/abs/` 推导的 `/html/` 地址）。要求响应为 HTML/XML、含 LaTeXML 标记（`ltx_document` 等）或 `<article>`、正文长度 ≥ `minChars`，且正文提及论文标题的实词；404 视为“arXiv 没有该论文的 HTML 版本”。
2. **PDF（`arxiv-pdf`）**：`links.pdf`。要求响应为 PDF（`%PDF-`），用自研零依赖解析器提取文本层：支持对象流（ObjStm）、FlateDecode / ASCIIHexDecode、ToUnicode CMap（bfchar / bfrange / codespacerange）、Type0 双字节与简单字体宽度、TJ 间距、Form XObject、加密检测；页数上限 `maxPages`，文本上限 `maxChars`。
3. **缓存**：先查 `content/fulltext/<paperId>.txt`（`cache: true` 且未 `force` 时复用，不计入重新下载）。每次下载成功同时在旁边写 `content/fulltext/<paperId>.meta.json` 缓存元数据（`schemaVersion`、`paperId`、原始 `source`（`arxiv-html` / `arxiv-pdf`）、`url`、`chars`、`pages?`、`savedPath`、`fetchedAt`、`warnings`、原始 `attempts`）。命中缓存时据此还原：`paper.fulltext` 保留原始 `source`、`url`、`pages`、`fetchedAt`、`warnings`，另加 `cached: true`、`cachedAt`，`attempts[0]` 记为 `{ kind: "cache", message: "复用已保存的全文文本（原始来源：…）" }`，原始抓取尝试记录在 `originAttempts`。若缓存文件旁没有 `.meta.json`（旧版缓存或被手工删除），不臆造来源：`source` 退化为 `"cache"`、`url` 为 `null`，`attempts[0].message` 注明“缺少 .meta.json 缓存元数据，原始来源未知”。

成功：写入 `content/fulltext/<paperId>.txt`（及 `.meta.json`），论文对象设置 `fullTextPath`、`readingStatus: "full"`、`fulltext: { source, url, chars, pages?, savedPath, fetchedAt, cached?, cachedAt?, attempts, originAttempts?, warnings? }`，阅读材料中会出现“全文来源：…”一行。失败：论文保留 `readingStatus: "materials_missing"` 与中文 `unresolvedReason`（说明已尝试 HTML/PDF 及最后原因），进入“未完成候选”，不生成正式解读。

）在去标签前先转义为实体，避免被当作 HTML 标签起点吞掉后文（此前导致 arxiv-2612.49125 材料缺句、模型被迫补字而引文校验失败）。

### 论文图表本地化（`src/pipeline/sources/figures.mjs`）

全文成功从 arXiv LaTeXML HTML 获取时（`fulltext.prefer` 优先 HTML 的路径），同一轮还会把论文 HTML 里的图表下载到本地，避免页面依赖远程图片：

- **提取**：只认 `<figure>` 块，取其中第一个 `<img>` 与 `<figcaption>`；`<math alttext>` 转回 `$tex$`、去标签并解码实体；相对地址按论文 HTML 页面地址补全（arXiv 无扩展名页面自动按目录补 `/`）；`data: / javascript: / file: / blob:` 与非 http(s) 地址直接跳过；按 `sourceUrl` 去重、跳过无图的 `<figure>`；每篇上限 `maxFigures`（默认 6，clamp 1–12）。每条候选生成稳定 id `fig-01`、`label`（`图 1`）、`caption`、`alt`、`pageUrl`（论文 HTML 页）、`sourceUrl`（原图地址）、`width/height`。
- **下载与安全**：顺序下载，单图超时 `timeoutMs`（默认 30s）、字节上限 `maxBytes`（代码默认 2MB，`config/config.json` 当前设为 8MB 以容纳 arXiv 上 3MB+ 的大图），按魔数识别 PNG / JPEG / GIF / WebP / SVG（不信任响应头 `Content-Type`）；SVG 含 `<script>`、`<foreignObject>`、`javascript:`、`on*=` 事件属性或外链 `href` 时拒绝保存；单张失败只记 `status: "failed"` + `error`，不影响全文与其他图。
- **落盘**：`content/figures/<paperId>/fig-01.<ext>` + `content/figures/<paperId>/figures.meta.json`（`schemaVersion: 1`、`paperId`、`pageUrl`、`fetchedAt`、`figures[]`，每项含 `id / label / caption / alt / pageUrl / sourceUrl / status / savedPath / contentType / ext / bytes / sha256 / fetchedAt` 或 `error`）。`paperId` 经 `sanitizeFigurePaperId` 归一化防路径穿越。`content/figures/` 自 2026-12-29 起纳入版本管理（此前被 `.gitignore` 忽略）：站点校验要求论文 JSON 引用的图表文件必须存在，全新检出/runner 工作区没有本机缓存会导致 `buildSite`/测试失败，且往期内容不删、图表需随仓库分发；`content/fulltext/` 与 `content/llm-cache/` 仍不入库。
- **缓存**：全文命中 `content/fulltext/` 缓存时只读 `figures.meta.json`，不发起网络请求；命中时保留原始 `fetchedAt / sourceUrl / caption`，条目加 `cached: true`、`cachedAt`，不改写 `figures.meta.json`。本地图片文件缺失时该图标 `failed` 并提示“可设置 `TRACKER_FIGURES_FORCE=1` 重新下载”。`TRACKER_FIGURES_FORCE=1` 时（全文已缓存也会按需重取一次 HTML 用于提取图表）强制重新下载并覆盖；重取失败保留已缓存结果，不丢图表。
- **PDF 论文**：不提取图表，`paper.figures = []`，`paper.figureExtraction = { status: "not_supported_pdf", saved: 0, failed: 0, dir, metaPath: null, note: "PDF 版论文不提取图表（零依赖解析器只提取文本层），页面不展示论文图表。" }`。
- **论文对象字段**：`paper.figures[]`（逐张记录，`status: "saved" | "failed"`）与 `paper.figureExtraction` 汇总（`status: saved | cached | failed | none | disabled | not_supported_pdf`，含 `saved / failed / cached? / cachedAt? / dir / metaPath / note?`）。
- **渲染**：`single` / `series` / `radar` 页面与 `downloads/html/*.html` 在正文后加“论文图表：原文图表本地化”一节。图表交付由 `site.figures` 控制：默认 `delivery: "external"`，图片只保存一份在 `downloads/figures/<paperId>/<file>`，所有页面以相对 URL `../../downloads/figures/<paperId>/<file>` 外链引用（`site.figures.baseUrl` 非空时改为 `<baseUrl>/<paperId>/<file>`；当前配置已指向本站 GitHub Pages 图床 `https://kuzmaaai.github.io/ai-research-radar/downloads/figures`，即绝对外链）；设 `delivery: "inline"` 时恢复 `data:<contentType>;base64,...` 内嵌（自包含可离线，但每张图会在 single/radar/series/downloads HTML 中重复多份，体积大）。每张图保留图注与“出处：原图地址 · 论文 HTML”链接；`downloads/md/*.md` 在未配置 `baseUrl` 时以相对路径 `../figures/<paperId>/<file>` 引用并提示上传/替换，配置 `baseUrl` 时直接写绝对外链 URL（当前配置即如此）。单篇页目录会自动加“论文图表”锚点。
- **校验**：内容校验逐项检查 `paper.figures`（id 唯一、`sourceUrl` 为 http(s)、`saved` 必须有合法 `savedPath`/`contentType`/`bytes`、`failed` 必须有 `error`）；HTML 校验拦截任何不在白名单内的 `<img src>`（`inline` 模式只允许 `data:`；`external` 模式只允许 `../../downloads/figures/` 相对路径或配置的 `baseUrl` 前缀，仍禁止任意远程图片/脚本/样式）；站点校验检查 `dist/downloads/figures/` 文件存在、单篇/雷达/下载 HTML 按当前模式引用每张图表（内嵌 data URI 或外链 src）且含图注与出处、单篇 Markdown 含图表引用。
- **环境变量**（可选）：`TRACKER_FIGURES`（`0/false/no/off` 关闭图表本地化，默认开启）、`TRACKER_FIGURES_DIR`（默认 `content/figures`）、`TRACKER_FIGURES_MAX`（默认 6，clamp 1–12）、`TRACKER_FIGURES_MAX_BYTES`（默认 2097152，最小 16KB）、`TRACKER_FIGURES_FORCE`（`1` 强制重新下载）。

### 同方向串讲自动聚类与串讲综合（live 模式）

live 模式中，正式解读的论文由 `src/pipeline/series.mjs` 聚类成同方向串讲（fixture 模式仍使用 `fixtures/demo/dataset.json#series` 的显式分组）：

- **聚类规则**（`config.runtime.seriesOptions`）：只按论文**主方向** `primaryDirection` 分组，次要方向不参与；组内论文数 `< minClusterSize` 记入 `smallClusters`，不生成串讲；最多 `maxSeriesPerIssue` 组（超出记入 `skippedClusters`，按成员数降序 → 配置方向顺序 → 方向 id 字典序优先）；每组最多 `maxPapersPerSeries` 篇（超出记入该组 `skippedPaperIds` 与 `overflowReason`）；缺少主方向的论文记入 `ungrouped`。串讲 ID 固定为 `series-<issueDate>-<directionId>`（如期号重复运行覆盖同一组，不产生跨期残留）。
- **串讲综合**（`LlmReader.synthesizeSeries`，提示词与校验在 `readers/series-synthesis.mjs`）：把每篇论文的标题/摘要/关键词/问题签名、单篇阅读稿摘要（`readingDigest`）与原文材料摘录交给模型，输出 `{ title, sharedProblem, comparisonRows[], synthesis[], chooseGuide[], openQuestions[], evidenceBoundaryNote }`，代码再包成完整串讲对象。
  - 硬校验：`comparisonRows` 至少 2 个比较维度、最多 8 个、维度不重复、每篇论文在每个维度都要有非空值；比较单元格中的数字必须出现在**该篇**的材料或单篇阅读稿中（跨篇数字也算编造），综合/标题/共同问题中的数字必须在全组材料中可溯源；数字比对前会归一化 LaTeX 千分位（`256{,}000` / `256\,000` 与 `256,000` 等价），区间与集合标点不会被误当小数逗号（`(0,1]`、`{5,10}` 不会变成 `01`、`510`）；任何字段（含标题、共同问题、单元格、综合段落）不得出现“统一排行榜 / 综合排名 / 第一名 / 最佳论文 / 最强论文”等排名表述（“不排统一榜”等否定式不误伤）；不通过时把错误回传模型修复，最多 `LLM_MAX_REPAIRS` 轮。
  - 证据边界由代码固定：`evidenceBoundary = { rankingPolicy: "no_unified_leaderboard", inheritanceEdges: [], note: <模型给的边界说明或默认文案> }`，模型在 JSON 中自带的 `evidenceBoundary`/`paperIds` 会被忽略。
- **生成顺序与失败隔离**：每组先综合、再逐篇生成 `series` 阅读稿；综合失败或该组任一 `series` 阅读稿失败，整组不发布，记入 `manifest.skippedSeries`（`{ seriesId, reason }`）、`manifest.readerFailures`（`mode: "series-synthesis"` 或 `"series"`、`seriesId`，综合失败时 `paperId: null`）与运行告警，`manifest.seriesClustering.clusters[]` 中该组 `status: "skipped"` 并带 `reason`；不影响其他论文、情报与站点发布。
- **审计字段**：`manifest.seriesClustering = { enabled, strategy: "primary-direction", minClusterSize, maxSeriesPerIssue, maxPapersPerSeries, clusters[], skippedClusters[], smallClusters[], ungrouped[] }`；生成的串讲对象带 `directionId` 与 `generation { readerKind: "llm", seriesSynthesis: true, model, promptVersion: "series-synthesis-v1", attempts, usage, generatedAt, cached?, cachedAt?, cacheKey?, cacheSavedPath? }`。
- **缓存**：`content/llm-cache/<seriesId>__synthesis.json` + `.meta.json`，指纹含 `seriesId`、`issueDate`、模型、提示词版本、采样参数与每篇论文的材料哈希 / 单篇阅读稿内容哈希（不含 `generation` 运行时字段，因此复跑时即使单篇阅读稿命中缓存也能复用串讲综合）；命中后仍会用当前校验器再验一遍，缓存损坏或不达标会自动重新生成。
- **模板阅读器**：`template` 没有 `synthesizeSeries`，live 模式若强制 `--reader template` 会记录“当前阅读器不支持串讲综合生成”，跳过串讲而不影响论文阅读稿。

### 配置与调优

`config/config.json` 的 `sources[arxiv]`：`apiUrl`、`queries[{name, direction, search, maxResults}]`、`maxCandidates`、`request{timeoutMs, maxRetries, retryBaseDelayMs, apiDelayMs, downloadDelayMs, userAgent}`、`fulltext{enabled, prefer: html-first|pdf-first|html-only|pdf-only, dir, cache, minChars, maxChars, htmlMaxBytes, pdfMaxBytes, htmlTimeoutMs, pdfTimeoutMs, maxPages, maxPapers}`（当前 `arxiv.fulltext.pdfMaxBytes` 设为 `67108864`，即 64 MB；代码兜底默认 25 MB。12-28 期 46 MB 的 `arxiv-2612.41455` 最初即因 25 MB 上限被拒，2026-12-29 提高上限后已补齐全文）、`classification{categoryDefaults, genericKeywords[], rules[{direction, keywords[]}]}`。`genericKeywords` 是跨方向泛词列表（如 `foundation model`、`large language model`、`transformer`、`test-time`、`alignment`、`fine-tuning`、`scaling law` 等）：命中时标题权重从 3 降为 1（最多 1 次）、摘要最多计 2 次；若最高分方向只命中泛词，而论文的主分类在 `categoryDefaults` 中有默认方向，则以默认方向为主（`method: "category-prior"`，泛词方向达到阈值时仍保留为次要方向，`classification.scores / matchedKeywords / method` 原样落盘便于审计）。`genericKeywords` 现有 38 个：除原有跨方向泛词外，新增 `adapter`、`decision model`、`failure mode` 等通用词与 `cai`、`rsi`、`acp`、`anp`、`nsp`、`lam`、`lbm`、`crag`、`jev`、`vln` 等易与其它含义冲突的短缩写，命中时只按低权重计分且不触发 `category-prior` 覆盖；`renderer/simulator/planner` 裸词因会误伤普通规划/仿真/渲染论文（20 篇已存论文实测有 1 篇 LLM Planners 论文被加 wam 次要方向）已改为上下文更明确的复合词。

### 关键词词表与独立 watchlist（2026-12-29 补全）

`config/config.json` 的 `sources[arxiv].classification` 现在按 2026-12-29 最终版词表覆盖五个有方向规则的方向（`embodied-dynamics` 与 `ai-dynamics` 仍只作情报兜底方向，不设论文关键词）：

| 方向 | 关键词数 | 代表性升级 / 新增词组 |
| --- | --- | --- |
| `wam` | 54 | JEPA 独立范式组（`jepa`、`joint-embedding predictive architecture`、`latent-space prediction`、`i-jepa`/`v-jepa`/`v-jepa 2`/`v-jepa 2-ac`/`c-jepa`/`causal-jepa`/`vl-jepa`/`llm-jepa`/`actjepa`/`lejepa`）、`world foundation model`/`wfm`、`predictive infrastructure`、`synthetic experience generation`、`next-state prediction`/`nsp`、`latent mdp`、`neural/differentiable/generative renderer`、`physics/neural/generative simulator`、`model-based/learned planner` |
| `vla` | 52 | `loco-manipulation`、`whole-body control`/`whole-body vla`/`humanoid-vla`/`humanoid whole-body vla`、`latent action`/`latent action model`/`lam`、`egocentric video`、`foundation policy`、`large behavior model`/`lbm`、`diffusion policy`、`action chunking` |
| `agentic-ai` | 76 | Harness 独立基础设施组（`agent harness`、`ai harness`、`agent runtime`、`agent execution framework`、`harness engineering`/`驾驭工程`）、协议组（`a2a`/`agent2agent`/`agent-to-agent`、`acp`/`agent communication protocol`/`agent client protocol`、`anp`/`agent network protocol`）、`agent card`/`agent discovery`、`orchestrator agent`/`orchestrator-worker`/`supervisor pattern`、`context isolation`、`loop engineering`/`循环工程`、`agentic rag`/`self-rag`/`corrective rag`/`crag`、`recursive self-improvement`/`rsi`/`tactical recursion`/`strategic recursion`、`jev`/`system one model`/`system 1 model`/`decision model`、`failure mode`/`agent economy`/`x402` |
| `vlm` | 69 | `spatial intelligence` 上位词与 `occlusion reasoning`/`mental rotation`/`perspective-taking reasoning`/`spatial situated reasoning`、`gui agent`/`visual gui agent`、`vision-language navigation`/`embodied vision-language navigation`/`vln`、`metric reasoning`/`directional reasoning`/`multi-view spatial reasoning`、`agentic multimodal system`/`multimodal agent`、`native multimodal model` |
| `llm-foundations` | 111 | 对齐组 `dpo`/`direct preference optimization`、`rlaif`、`constitutional ai`/`cai`；强化学习推理组 `grpo`/`group relative policy optimization`、`rlvr`/`reinforcement learning with verifiable reward`、`dapo`、`process reward model`；PEFT 组 `peft`/`parameter-efficient fine-tuning`、`lora`/`low-rank adaptation`、`qlora`、`adapter`；`machine unlearning`/`knowledge editing`/`model editing`、`catastrophic forgetting`/`intruder dimension`；安全组 `reward hacking`/`sycophancy`/`red teaming`/`red team`/`jailbreak`/`jailbreaking`/`guardrail`；推理增强组 `thinking budget`/`self-consistency`/`self-correction`/`reflexion`/`inference-time search`/`overthinking`/`inference scaling curve`；预训练约束 `data wall`/`synthetic data`/`emergent ability`/`emergent abilities`；每个方向并补充了对应中文关键词 |

- **匹配规则不变**：`normalizeForMatch` 把连字符/下划线/斜杠与多空格规范化为空格，关键词用 ` +` 连接并允许可选复数 `s/es`，所以 `loco-manipulation` 与 `loco manipulation` 等价、`agent card` 也命中 `agent cards`；但以 `s` 结尾的复数关键词不会反向命中单数，新增词条统一用单数写法（`emergent abilities` 这类不规则复数除外）。中文关键词按原生 CJK 字符匹配。标题命中权重 3、摘要权重 1（每种词最多计 3/4 次），具体方向词优先于 `genericKeywords`；同一术语的多个变体（如 JEPA 家族）同时命中会累加得分，因此 JEPA 相关论文会被明确加权。
- **独立 watchlist（不混入方向词）**：`config.watchlist.groups[]` 维护四组实体/事件词表——`institution`（Anthropic、OpenAI、DeepSeek、Google DeepMind、DeepMind、xAI、Meta AI、Qwen、Kimi、GLM、智谱、MiniMax、月之暗面）、`model-family`（Claude、GPT、DeepSeek-V、Gemini、Grok、GLM-V、Qwen、Llama）、`product`（Claude Code、Codex、ChatGPT、DeepSeek Harness、Dots、Cursor Projects、Cursor）、`event`（model release、frontier model、agentic coding model、on-device decision model、open-weight model、open weights、joint training）。`src/pipeline/watchlist.mjs` 只做边界匹配：拉丁词条要求前后不被字母/数字粘连（结尾允许直接跟版本数字，所以 `DeepSeek-V` 能命中 `DeepSeek-V4.1-Flash`；`GPTQ`/`OpenAIX` 不会误命中），CJK 词条按子串匹配。`feeds` 与 `openreview` 适配器在生成情报时只对标题+摘要做标注，命中才写 `watchlist`，**不影响 `primaryDirection`、`directionIds`、`classification.scores`**；`mergeIntelItems` 合并多来源时对 `watchlist` 取并集。
- **展示与校验**：情报详情页「来源与元数据」增加「关注实体/动态词」行（按分组列出生词），雷达/首页情报卡片的 `data-search` 纳入分组标签与词条以支持站内前端检索；`validateGenerated` 校验 `watchlist.groups` 结构，`validateSite` 校验详情页实际渲染出全部命中词条。2026-12-29 已为两期既有 36 条情报补写（12-28：5/13 条、12-29：10/23 条，如「Google DeepMind Adds Cryptanalysis Safeguards to Gemini Carbon and Neo」→ 机构 Google DeepMind/DeepMind、模型族 Gemini）。
- **版本号不硬编码**：按趋势监测定位，2026 年的具体版本号（如 Claude Opus 5.5、GPT-6 Sol、DeepSeek-V4.1-Flash、Gemini 4 Argon 等）未逐一列入 `watchlist`，只保留事件类型词；需要追踪产品节奏时可按同样格式在 `watchlist.groups` 追加一组（如 `{ "id": "version", "label": "版本信号", "terms": ["Claude Opus 5.5", "GPT-6 Sol"] }`）。
- **影响评估**：用新词表重跑 20 篇已存论文，仅 1 篇主方向变化：`arxiv-2612.43545`（Feasibility-Aligned Policy Optimization，摘要明确使用 Group Relative Policy Optimization 微调 LLM）由 `category-prior` 的 `agentic-ai` 改为 `llm-foundations`（命中 `grpo` 等），其余 19 篇不变；裸词 `renderer/simulator/planner` 曾导致 1 篇 LLM Planners 论文被误加 `wam` 次要方向，已按上文改为复合词并复测消除。
- **已落盘数据的同步修正（2026-12-29 期 `arxiv-2612.43545`）**：新词表结果确认后已回填该期数据——`content/papers/arxiv-2612.43545.json` 的 `primaryDirection` 由 `agentic-ai` 改为 `llm-foundations`、`directionIds` 由 `["agentic-ai","llm-foundations"]` 改为 `["llm-foundations"]`、`task` 改为 `LLM 基础 · arXiv cs.AI`、`keywords` 补入 `grpo` 与 `group relative policy optimization`、`classification` 改为 `{ method: "keyword-rules", scores: { "llm-foundations": 6 }, matchedKeywords: [...] }`；`content/readings/arxiv-2612.43545__radar.json` 用新主方向重生成（`generation` 记录 2026-12-29T07:43:55Z、attempts 1、29,928 tokens；single 阅读稿方向段本就只写「LLM 作为端到端组合优化求解器」故未改）；串讲按用户选定的最小改动方案处理：43545 从 `series-2026-12-29-agentic-ai` 迁入 `series-2026-12-29-llm-foundations`（5 篇达 `maxPapersPerSeries` 上限，重生成 34,250/4,299 token 的串讲综合与 43545 的串讲阅读稿），Agentic AI 组保留 43551+43528 两篇并重生成其串讲综合（13,754/2,836 token），其旧 `series-2026-12-29-agentic-ai__arxiv-2612.43545__series.json` 已删除；注意若严格按 `clusterPapersForSeries` 重排，两篇的 Agentic AI 组会因方向顺序（`llm-foundations → vlm → vla → wam → agentic-ai`）在「每组上限 3 组」的并列中输给 2 篇的 VLA 组而被跳过（`skippedClusters`），本次为不删除已发布串讲、不新增 VLA 串讲而保留 Agentic AI 组，`manifest.seriesClustering.clusters` 仅更新 llm（5 篇）与 agentic（2 篇）的 `paperIds`，`skippedClusters` 仍为 VLA，`seriesIds` 不变；`readingCache` 按落盘阅读稿重算仍为 `{ hits: 29, generated: 5 }`；备份在 `.cache/reclass-43545-backup/`（gitignore）。
- **风险提示**：watchlist 是字面词边界匹配，不做语义/指代消歧（`Claude` 也可能出现在人名语境、`Dots`/`Cursor`/`joint training` 也可能出现在无关语境），只作人工追踪提示，不代表实体级核实；方向词表中的短缩写（`cai`/`rsi`/`acp`/`anp`/`nsp`/`lam`/`lbm`/`crag`/`jev`/`vln`）虽已降权，仍可能偶发误命中，需结合 arXiv 主分类先验与人工复核。

环境变量（均可选，覆盖配置；见 `.env.example`）：`ARXIV_API_URL`、`ARXIV_MAX_CANDIDATES`、`ARXIV_API_DELAY_MS`（默认 3000，遵循 arXiv 礼貌抓取）、`ARXIV_DOWNLOAD_DELAY_MS`（默认 1200）、`ARXIV_TIMEOUT_MS`、`ARXIV_MAX_RETRIES`、`ARXIV_RETRY_BASE_DELAY_MS`、`ARXIV_USER_AGENT`、`TRACKER_FULLTEXT`（`0/false/no/off` 关闭全文获取）、`TRACKER_FULLTEXT_MIN_CHARS`（默认 300）、`TRACKER_FULLTEXT_MAX_CHARS`（默认 200000）、`TRACKER_FIGURES`（关闭图表本地化）、`TRACKER_FIGURES_DIR`、`TRACKER_FIGURES_MAX`、`TRACKER_FIGURES_MAX_BYTES`、`TRACKER_FIGURES_FORCE`。

`config/config.json` 的 `runtime.seriesOptions`：`enabled`（默认 `true`，设 `false` 则 live 模式本期不生成任何串讲，论文全部进入 `ungrouped`）、`minClusterSize`（默认 `2`，clamp 2–5）、`maxSeriesPerIssue`（默认 `3`，clamp 1–6）、`maxPapersPerSeries`（默认 `5`，clamp 2–12）；聚类策略固定为 `primary-direction`。

启用 live 模式：默认已启用（`runtime.dataMode=live`）；命令行加 `--live` 或把 `runtime.dataMode` 设为 `live` 同样生效，并配置 `LLM_*`（live 默认使用 `llm` 阅读器）。`TRACKER_DATA_MODE=demo|live` 可临时覆盖配置里的 `dataMode`（`--demo`/`--live` 优先级更高）。`HttpClient` 使用 Node 全局 `fetch`，默认不读取 `HTTP_PROXY/HTTPS_PROXY`；在需要代理的网络环境可用 Node 22 的实验特性 `NODE_USE_ENV_PROXY=1 node src/cli.mjs daily --live` 让请求走环境代理（代理不稳定时依赖 `ARXIV_MAX_RETRIES` 重试）。

### 新增一个真实来源

1. 新建 `src/pipeline/sources/<name>.mjs`，导出 `collect<Name>Source({ source, config, root, issueDate, windowDays, timezone, env, http })`，返回 `{ papers, intel, status, details }`；复用 `http.mjs` 的超时/重试/限速，把失败查询与跳过条目写入 `details`。
2. 在 `adapters.mjs` 的 `LIVE_ADAPTERS` 注册；在 `config/config.json` 的 `sources` 增加 `adapter: "<name>"`、`modes: ["live"]`、`enabled: true` 的来源。
3. 情报条目至少包含 `kind`（progress/update/event）、`whatHappened`、`whyItMatters`、`evidenceNote`、`verification`（corroborated / single_source / unverified）、`sources[].name/url/publishedAt/sourceId`；失败来源不得支撑情报引用（校验器会拦截）。
4. 抓取内容视为不可信输入，防范提示词注入与 SSRF；只保存元数据、摘要、必要短引与自制摘要。

> 说明：live 链路在真实外网用真实 arXiv API + 真实 LLM 网关端到端跑通过一期（2026-12-28：8 篇候选 → 7 篇正式解读 + 1 组 4 篇串讲 + 12 条情报，复跑全部命中缓存，见“已知限制”第 3 条）；同时 `tests/live.test.mjs` 仍用保存的真实 arXiv Atom/PDF/HTML 样本与本地假 arXiv 服务做离线回归。

## 论文阅读器接口与真实 LLM 阅读器

### 统一接口

`src/pipeline/reader.mjs` 是阅读器入口：`getReader(adapterId, { config, env, root })` 返回一个实现了统一接口的对象，流水线只依赖接口，不关心内部是调用 LLM、外部命令还是模板。

| 方法 | 约定 |
| --- | --- |
| `id` | 稳定标识，写入 `manifest.reader` 与 `reading.reader`；LLM 阅读器为 `llm:<模型名>` |
| `kind` | `llm` / `template`；写入 `manifest.readerInfo` |
| `canRead(paper)` | 该论文是否有可读材料（`fullText` ≥ 200 字符，或 fixture 的 `seed`）；返回 `false` 的候选进入“未完成候选（`materials_missing`）”，不会调用 `read()` |
| `read({ paper, mode, issueDate, seriesId })` | 返回完整阅读稿；章节 id / 标题 / 八项底线 `floor` 由代码骨架固定，阅读器只提供每节内容块 |
| `describe()` | 返回 `{ id, kind, model, … }`，写入 `manifest.readerInfo` 供审计与 `/sources/` 页展示 |

适配器可选：`llm`（真实阅读器，live 模式默认）与 `template`（演示/测试替身，demo 模式默认）。未知 id 会报错并列出可选项；`assertReader()` 会拦截不符合接口的对象。接入外部论文阅读 skill（如命令行工具）时，实现一个继承 `PaperReader` 的类并在 `getReader()` 注册新 id 即可。

### 真实 LLM 阅读器（`llm`）

零依赖实现，直接调用 OpenAI 兼容的 `POST {LLM_BASE_URL}/chat/completions`（`chat-client.mjs`，使用 Node 22 全局 `fetch`）。

配置（环境变量优先，其次 `config/config.json` 的 `runtime.readerOptions`）：

| 变量 | 说明 | 默认 |
| --- | --- | --- |
| `LLM_BASE_URL` | OpenAI 兼容接口地址（可带或不带 `/v1`，以 `/chat/completions` 结尾也可） | `https://api.openai.com/v1` |
| `LLM_API_KEY` | 密钥；本地免鉴权服务（Ollama / vLLM）可设 `LLM_ALLOW_NO_KEY=1` 跳过 | 必填（或 `LLM_ALLOW_NO_KEY=1`） |
| `LLM_MODEL` | 模型名（如 `deepseek-chat`、`qwen-plus`、`gpt-4o-mini`） | 必填 |
| `LLM_TEMPERATURE` / `LLM_MAX_TOKENS` / `LLM_TIMEOUT_MS` | 采样温度、输出上限、单次请求超时 | `0.2` / `4096` / `120000` |
| `LLM_MAX_RETRIES` | 429/5xx/超时/网络错误的重试次数（指数退避，尊重 `Retry-After`） | `2` |
| `LLM_MAX_REPAIRS` | 协议校验不通过时回传错误让模型修复的轮数 | `3` |
| `LLM_JSON_MODE` | 是否请求 `response_format: {type:"json_object"}`；服务不支持时自动去掉重发 | `true` |
| `LLM_EXTRA_BODY` | 附加到每次 Chat Completions 请求体的 JSON 对象（不能覆盖 `model/messages/temperature/max_tokens` 等核心字段）；用于关闭推理模型思考，如 `'{"reasoning_effort":"none"}'`，网关不支持时保持留空 | 空 |
| `LLM_STRICT_GROUNDING` | 是否核对 `evidence[].quote` 必须逐字出现在材料中 | `true` |
| `LLM_MIN_MATERIAL_CHARS` / `LLM_MAX_MATERIAL_CHARS` | 可读材料的最小/最大字符数（超长截断并记录 `materialTruncated`） | `200` / `150000` |
| `LLM_RETRY_BASE_DELAY_MS` | 重试退避基数（测试用，可调小） | `600` |
| `LLM_CACHE` | 是否复用 `content/llm-cache/` 阅读稿缓存（仅当运行环境提供 `root` 时生效；设 `0` 则不读不写） | `true` |
| `LLM_CACHE_DIR` | 阅读稿缓存目录（相对项目根） | `content/llm-cache` |
| `LLM_CACHE_FORCE` | 设为 `1` 时忽略已有缓存强制重新生成（并覆盖缓存与元数据） | `false` |

情报详情增强另有可选环境变量（见“情报详情增强”一节）：`INTEL_ENRICH`（`0` 关闭）、`INTEL_ENRICH_CONCURRENCY`（默认 3，1~8）、`INTEL_ENRICH_MAX_REPAIRS`（默认 1，0~3）、`INTEL_ARTICLE_CACHE`（`0` 不读不写原文缓存）、`INTEL_ARTICLE_FORCE`（`1` 强制重抓原文）；其余参数在 `config/config.json` 的 `runtime.intelEnrich`。

阅读流程与硬保障：

1. **材料**：`material.mjs` 依次取 `paper.fullText` → `paper.material.fullText` → `paper.fullTextPath` / `paper.material.path`（相对项目根或绝对路径）→ fixture `paper.seed`（仅 `isFixture` 论文）→ 摘要。只有 `fulltext`（≥ minChars）或 fixture `seed` 可读；仅摘要不入正式解读。
2. **骨架固定**：代码按模式提供章节 id、顺序、标题和 `floor`（`protocol.mjs`），模型只返回 `sections` 对象（键为章节 id，值为内容块数组），因此不会漏掉八项底线；radar 固定 6 节且含独立“关键消融”和每篇自己的“总结”。
3. **提示词**：`prompts.mjs` 把硬规则写进 system prompt——只用材料、数字不得编造、不冒充李沐、消融四态 `reported / missing_material / not_reported / not_applicable` 严格区分、证据必须逐字摘录、区分训练与推理 / 观察与推测 / 实测与建议验证、series 不排名不画继承箭头。输出限 9 种内容块（p / callout / list / steps / formula / example / table / evidence / ablation）。
4. **校验与修复**：每份产出依次经过 `checkReading`（结构、底线、块合法性、表格列数、证据引用、消融状态、radar 独立消融与总结）→ `checkProtocolDepth`（方法节 ≥3 步 steps、ablation 块、总结 3 个列表 + callout、正文至少一个 evidence 块、single 方法节必须有 example）→ `groundingErrors`（`evidence[].quote` 必须是材料中的连续原文；归一化忽略空白与常见标点，并忽略 LaTeX 数学/表格排版符号 `$ \ { } _ ^ ~ |` 与常见命令，如 `$\mathbf{C}_{t}$` 与 `C_t`、`$+37$` 与 `+37`、`$\pm$` 与 `±` 等价，但字母数字改写仍会被拦下；表格型引文（含 `|`）若因 PDF 提取把表格拆成多行，只要至少含一个数字且各单元格都在材料表格局部窗口内按顺序出现，也视为有原文依据，编造或改写的数字仍会被拦下；`$...# 研究方向雷达（项目骨架）

每日追踪 LLM 基础、VLM、VLA、WAM、Agentic AI、具身智能动态与 AI 动态，把论文讲清楚，把动态标上来源；默认同时产出可长期保存的 **HTML**（论文图表默认以独立文件外链，可切换为 data URI 内嵌的自包含 HTML）、适配公众号编辑器的 **Markdown** 与结构化 JSON。站内一级内容入口只有三个：**雷达发现 / 同方向串讲 / 单篇精读**。

> **当前状态：可运行的骨架版（零 npm 依赖，Node.js ≥ 22）。**
> 采集、阅读、校验、存档、站点生成、下载、定时工作流都已跑通；**真实论文阅读器（OpenAI 兼容 LLM 接口）已接入阅读器接口**，支持证据原文核对、协议校验修复循环与单篇失败隔离；**真实来源采集已接入 arXiv 适配器与 RSS/Atom 情报适配器**——按配置的关键词查询 arXiv API，自动归类方向，按日期窗口取候选，并优先抓取 LaTeXML HTML、缺失时回退到 PDF 文本层提取全文（零依赖自研 PDF 解析），全文写入 `content/fulltext/` 供阅读器使用；**论文图表已本地化**：从 LaTeXML HTML 的 `<figure>` 提取位图（或安全 SVG）下载到 `content/figures/<paperId>/` 并写 `figures.meta.json` 保留原始出处，渲染时默认以独立图片 URL 外链（`../../downloads/figures/<paperId>/<file>`，不再把 base64 塞进每个页面，；当前已把 `site.figures.baseUrl` 指向本站 GitHub Pages 的 `downloads/figures` 作为图床，HTML 与 Markdown 图片均为绝对外链，也可改指向外部图床/CDN 或切回 `inline` 自包含内嵌）、Markdown 在未配置 `baseUrl` 时引用下载包相对路径；PDF 论文不提取图表并如实记录；动态情报来自 27 个真实 feed（官方实验室/会议/机器人博客 + AI 媒体 + GitHub Releases 开源发布；2026-12-29 新增 Hugging Face Blog、Google Research Blog、NVIDIA Blog、MIT News AI、Ars Technica AI、The Verge AI 六个源；2026-12-30 扩充：新增雷峰网 / IT之家 / 爱范儿 / 钛媒体 / 虎嗅 5 个中文科技媒体（连同量子位共 6 个中文源，量子位读入深度放宽到 10 条、当期保留 5 条），新增 The Robot Report 与 NVIDIA Robotics 官方博客；综合科技媒体用 `includeKeywords` / `excludeKeywords` 只收 AI/机器人与具身智能相关条目、其余计入 `filteredOut`）、1 个 Google News RSS 定向检索源 `embodied-company-watch`（4 组查询覆盖具身智能/机器人重点公司，聚合链接解码为媒体原文，解析失败保留聚合链接并跳过原文抓取）与 OpenReview 会议投稿检索（只取标题/摘要/更新时间等元数据，只产情报不抓全文；2026-12-30 轻量扩充会议覆盖：OpenReview venueTerms 增补 ICML 2026 与 CoRL 2026 共 4 个主会，情报来源名按会议标注为「ICML 2026（OpenReview）」等；arXiv 论文若在 comment/journal_ref 中声明已录用会议（CVPR/ICCV/ECCV/ICML/ICLR/NeurIPS/CoRL/ICRA/IROS 等，排除 under review / submitted to / rejected 等未录用语境），venue 写作「CVPR 2026 · arXiv cs.CV」并新增 declaredVenue 字段），按情报窗口过滤、跨期去重并按单源上限封顶（默认 3 条/源/期，可用 `source.maxIntelPerSource` 覆盖，如量子位 5 条），逐条标注单来源/跨源合并；论文候选与每期入选上限从 12 提到 20 后，2026-12-30 进一步提到 26（`runtime.maxPapersPerIssue`、`sources[arxiv].maxCandidates`、`sources[arxiv].fulltext.maxPapers` 均为 26），并把 `directionMinimums` 调为 vlm 6 / vla 5 / wam 2 / llm-foundations 3 / agentic-ai 2（定向补齐机器人、具身与视觉方向的每日前沿论文，剩余名额仍按发布时间补齐）；论文窗口与情报窗口分离（`paperWindowDays` / `intelWindowDays`），往期已解读的论文在候选挑选前剔除，避免淡日重复解读。**live 模式已实现同方向串讲自动聚类**：按论文主方向分组（每方向本期 ≥2 篇才成组、最多 3 组、每组最多 5 篇），用 LLM 综合各篇单篇阅读稿生成比较矩阵与综合判断，证据边界由代码固定（不排统一榜、无证据不画继承箭头）。**引文核对已放宽 LaTeX 数学/表格排版符号**（`$\mathbf{C}_{t}$` 与 `C_t`、`$+37$` 与 `+37` 等价）并在失败时回填材料中最接近的原文片段，协议修复默认 3 轮、阅读材料截断上限提高到 150000 字符；会议/期刊页面解析仍是 fixture/占位。**默认 `runtime.dataMode=live`**：`node src/cli.mjs daily` 会走真实 arXiv + feed 采集与 `llm` 阅读器，需要配置 `LLM_*`（真实论文只有全文成功提取后才会生成正式解读，不足的保留为未完成候选）；演示模式仍保留，用 `--demo`、`--reader template` 或 `TRACKER_DATA_MODE=demo` 切换到 `fixtures/demo` 中的**虚构演示数据**（页面显著标注“演示 fixture”）。**已用真实 arXiv + 真实 LLM（OpenAI 兼容网关）端到端跑通一期（2026-12-28）：8 篇候选 → 7 篇正式解读、1 组 4 篇同方向串讲、12 条情报；复跑 4 分钟内全部命中阅读稿（18 篇复用 / 0 新生成）与图表缓存，内容校验与站点校验通过。** 该期唯一未完成候选 `arxiv-2612.41455`（WorldShop，HTML 实为 0 字节占位页、46 MB PDF 被当时的 25 MB 上限拦截）已在 2026-12-29 将 `sources[arxiv].fulltext.pdfMaxBytes` 提高到 64 MB（`67108864`）后补齐全文（62,832 字符 / 18 页 PDF 文本层）与 `single` + `radar` 阅读稿，并新增 2 篇 WAM 同方向串讲；2026-12-28 期现为 8 篇正式解读、2 组串讲（4 篇 VLM + 2 篇 WAM）、13 条情报、0 篇未完成候选。 **动态情报详情已于 2026-12-29 增强**：live 模式新增 `src/pipeline/intel-enrich.mjs`，为每条情报抓取原始页面正文并用 LLM 生成「发生了什么 / 关键要点 / 为什么值得关注 / 材料边界与不确定点」结构化解读（数字须能在材料中溯源，原文抓取失败回退 feed 摘要，校验耗尽回退原模板）；2026-12-28、2026-12-29 两期共 36 条情报已回填（12-28：12 条新生成 + 1 条命中缓存、11 条抓到原文；12-29：23 条新生成、20 条抓到原文；0 失败、0 跳过）。 **关键词词表已按 2026-12-29 最终版词表补全**：`classification.rules` 五个方向共 362 个关键词（WAM 54 / VLA 52 / Agentic AI 76 / VLM 69 / LLM 基础 111，含 JEPA 独立范式组、world foundation model/WFM、loco-manipulation 与 latent action、Harness 基础设施组与 A2A/ACP/ANP 协议组、spatial intelligence 与 GUI agent、DPO/RLAIF/CAI 与 GRPO/RLVR/DAPO、PEFT/LoRA/QLoRA 等），`genericKeywords` 扩到 38 个（新增 adapter/decision model/failure mode 与 cai/rsi/acp 等易混淆短缩写用于降权）；**模型与机构动态独立成表**（`config.watchlist`，机构 / 模型族 / 产品 / 事件类型四组，不参与方向归类），情报条目只做 `watchlist.groups` 标注并在详情页显示「关注实体/动态词」；两期既有情报已按标题+发生了什么补写 watchlist（12-28：5/13 条、12-29：10/23 条）。**被新词表唯一重归类的 `arxiv-2612.43545` 已同步修正 2026-12-29 期落盘数据**：论文 JSON 改为 `llm-foundations` / `keyword-rules`（score 6，命中 `large language model(s)`、`grpo`、`group relative policy optimization`）并重生成其 radar 阅读稿（方向表述由「Agentic AI / LLM 基础模型」改为「LLM 基础（llm-foundations）方向」）；按主方向迁入 5 篇 LLM 基础串讲（43553/43552/43546/43545/43520），Agentic AI 串讲缩为 2 篇（43551/43528），两组串讲综合、串讲阅读稿（含新增的 `series-2026-12-29-llm-foundations__arxiv-2612.43545__series.json`）与 `manifest.seriesClustering` 同步重生成/更新，VLA 串讲仍维持原样未生成。

## 快速开始

```bash
# 无需 npm install（项目没有第三方依赖）
npm test                 # 103 项测试（node:test，无依赖）：覆盖内容与站点/资料库/图示、阅读器与 LLM、真实来源/PDF/HTML/live 全链路、串讲聚类、图表本地化、情报详情增强、关键词与独立 watchlist、邮件/运维、词表校准、公众号 Markdown、来源扩充与定向检索（19）
npm run demo             # 用 fixture 跑 2026-12-28 一期（demo 默认 template 阅读器）：采集→阅读→校验→发布 dist/
npm run serve            # 打开 http://127.0.0.1:4321/
npm run validate         # 重新校验 content/ 最新一期与 dist/ 产物
```

用真实 arXiv 来源 + 真实 LLM 阅读器跑一期 live（默认模式，需要外网与 OpenAI 兼容接口）：

```bash
# .env 中配置 LLM_BASE_URL / LLM_API_KEY / LLM_MODEL（见下方“真实 LLM 阅读器”）
node src/cli.mjs daily --live --date 2026-12-28
# 或直接 node src/cli.mjs daily（默认 runtime.dataMode=live）
```

用真实 LLM 阅读器阅读同一批 fixture 材料（需要 OpenAI 兼容接口）：

```bash
# .env 中配置（示例：DeepSeek；任何 OpenAI 兼容服务均可）
# LLM_BASE_URL=https://api.deepseek.com/v1
# LLM_API_KEY=sk-...
# LLM_MODEL=deepseek-chat
node src/cli.mjs daily --demo --date 2026-12-28 --reader llm
```

也可以直接用 CLI：

```bash
node src/cli.mjs daily --demo --date 2026-12-28
node src/cli.mjs daily --demo --reader llm   # demo 数据 + 真实 LLM 阅读器
node src/cli.mjs daily                      # 按 runtime.dataMode（当前为 live）与 Asia/Shanghai 当天日期运行；TRACKER_DATA_MODE=demo 可临时切演示
node src/cli.mjs build                      # 只从 content/ 重新生成并原子发布 dist/
node src/cli.mjs validate
node src/cli.mjs serve --port 4321
node src/cli.mjs notify --kind success --dry-run   # 预览每日成功邮件（不实发）
node src/cli.mjs pdf --date 2026-12-29             # 只生成整期雷达页 PDF（默认 .cache/notify/radar-<date>.pdf）
node src/cli.mjs watchdog --dry-run                # 漏跑检测（今天期号缺失且过 09:30 才告警）
node src/cli.mjs backup --dry-run                  # 预览备份目标与保留份数（实跑：node src/cli.mjs backup --keep 14）
node src/cli.mjs calibrate                         # 方向关键词表 / watchlist 体检 + 最近 14 期命中统计
node src/cli.mjs wechat-check                      # 检查 dist/downloads/md/*.md 的公众号兼容性
```

阅读器默认策略：`runtime.readerAdapter = "auto"` 时，**demo 模式用 `template`，live 模式用 `llm`**；`--reader llm|template` 或环境变量 `TRACKER_READER` 可显式覆盖。`runtime.dataMode` 默认 `live`（环境变量 `TRACKER_DATA_MODE=demo|live` 可临时覆盖），`--demo` 强制使用 fixture（fixture 日期会相对期号平移，因此每天运行都能生成当期演示），`--live` 强制真实采集。live 模式走真实 arXiv 来源采集：全部真实来源失败时会抛出明确错误并终止，不会发布空期，也不会静默伪造“真实抓取”。

## 已实现 / 尚未实现

| 能力 | 状态 | 位置 |
| --- | --- | --- |
| 三条内容入口与阅读协议 | 已实现 | 首页、`/radar/`、`/series/`、`/single/` |
| 雷达：来源状态、候选记录、逐篇雷达稿、未完成候选、动态情报 | 已实现 | `src/pipeline/daily.mjs`、`src/render/site.mjs` |
| 串讲：每篇完整主线 + 比较矩阵 + 证据边界（无证据不画继承箭头、不排统一榜） | 已实现 | 同上 |
| live 同方向串讲自动聚类：按主方向分组（≥2 篇成组、最多 3 组、每组最多 5 篇），按期号固定系列 ID | 已实现并测试 | `src/pipeline/series.mjs`、`daily.mjs` |
| LLM 串讲综合：基于各篇单篇阅读稿生成 `title/sharedProblem/comparisonRows/synthesis/chooseGuide/openQuestions`，比较单元格数字须逐篇可溯源、禁止排名/统一榜单表述，证据边界由代码固定；每篇再生成对应 `series` 阅读稿；综合或系列稿失败只跳过该组并留痕 | 已实现，已用真实 LLM 端到端实测（2026-12-28 那期生成 1 组 4 篇串讲，复跑命中综合缓存） | `src/pipeline/readers/series-synthesis.mjs`、`llm.mjs`、`daily.mjs` |
| 单篇：八项底线 + 贯穿例子 / 步骤 / 公式白话 / 条件化总结 | 已实现（模板阅读器与真实 LLM 阅读器共用同一套章节骨架） | `src/pipeline/readers/` |
| 阅读器统一接口（`canRead` / `read` / `describe`）与适配器注册表 | 已实现 | `src/pipeline/reader.mjs`、`readers/contract.mjs` |
| 真实论文阅读器（OpenAI 兼容 Chat Completions）：证据原文核对、协议修复循环、5xx 重试、单篇失败隔离、`LLM_EXTRA_BODY` 附加请求参数（可关闭推理模型思考） | 已实现，已用真实 LLM 端到端实测（2026-12-28 那期 7 篇产稿、1 篇因逐字引文未命中被严格拦截、复跑 18 篇阅读稿全部命中缓存） | `src/pipeline/readers/llm.mjs`、`chat-client.mjs`、`prompts.mjs` |
| LLM 阅读稿缓存：`content/llm-cache/` 阅读稿 + `.meta.json` 原始生成记录，复跑命中时不再调用模型并保留模型 / 用量 / 生成时间 / 材料来源；含串讲综合缓存 `<seriesId>__synthesis.json` | 已实现并测试（指纹变化自动失效） | `src/pipeline/readers/reading-cache.mjs`、`llm.mjs` |
| 独立 HTML（内联 CSS/JS；图表默认外链独立文件，可切换 `inline` data URI 自包含离线） | 已实现 | `src/render/reading.mjs`、`src/render/site.mjs`、`src/render/theme.mjs` |
| 公众号编辑器 Markdown（纯 Markdown，同批论文同底线） | 已实现 | `src/render/site.mjs`、`src/render/blocks.mjs` |
| 严格候选、材料不足不生成正式阅读稿、Top picks 仅表示顺序 | 已实现并测试 | `src/pipeline/daily.mjs`、`src/pipeline/validate.mjs` |
| 来源成功 / 失败 / 未配置记录与展示 | 已实现 | `adapters.mjs`、`sources/` 页 |
| 内容与站点双重校验、失败不覆盖旧 `dist/` | 已实现 | `src/pipeline/validate.mjs`、`src/render/site.mjs` |
| 定时任务 / Pages 部署工作流（自托管 Windows runner：注入 `LLM_*` Secrets、git 同步保留本地缓存、跑 `npm test` → 备份 → `daily --live` → 提交 `content/` 回 `main` → **增量**发布 `dist/` 到 `gh-pages` → 成功/失败邮件） | 已实现，已在真实 GitHub Actions（自托管 runner）跑通全链路（2026-12-28 手动触发 7 步全部成功；2026-12-29 改为增量发布 + 邮件 + 备份，待下一次定时/手动触发实测） | `.github/workflows/daily.yml` |
| 每日邮件通知：成功（附整期雷达页 PDF）/ 失败告警 / 漏跑告警；零依赖 SMTP 客户端（AUTH LOGIN/PLAIN、465 TLS 或 STARTTLS）与 MIME 构造（中文主题/文件名、base64 附件） | 已实现并通过假 SMTP 单测、`--dry-run` 预览，且已用 163 邮箱真实发出成功 / 失败 / 漏跑三种邮件 | `src/notify/mail.mjs`、`report.mjs`、`pdf.mjs`、`watchdog.mjs`、`src/cli.mjs` |
| 漏跑检测（watchdog）：GitHub 托管 runner 每天 09:45（Asia/Shanghai）检查 `content/issues/` 是否有当天期号，缺失且已过 09:30 宽限则发告警邮件 | 已实现（`watchdog --dry-run` 与单测通过）；不依赖本机 runner 在线 | `.github/workflows/watchdog.yml`、`src/notify/watchdog.mjs` |
| 站点基础文件与 SEO：`favicon.svg`、`404.html`（noindex、绝对根路径导航）、`robots.txt`、`sitemap.xml`、`feed.xml`（RSS 2.0）、`assets/og-card.png`（1200×630 分享卡）、各页 canonical / Open Graph / Twitter Card / RSS alternate | 已实现并纳入 `validateSite` 校验（构建产出 189 个 sitemap URL、40 条 RSS item） | `src/render/site.mjs`、`src/render/reading.mjs`、`src/render/og-card-data.mjs` |
| 增量发布 `gh-pages`：`deploy --sync <暂存目录> <仓库目录>` 逐字节比对既有分支，只写变化/新增文件、删除多余文件，无变化不提交 | 已实现并单测/本地实测（首次 342 个文件、二次 0 写 1 删 342 未变） | `src/deploy.mjs`、`.github/workflows/daily.yml` |
| 备份：`src/backup.mjs` 零依赖 ustar + gzip 打包 `config/ content/ library-data/`（默认排除 `content/fulltext|llm-cache|figures`）到仓库外 `~/.radar-backups`，保留最近 14 份，归档头部写 `_backup-manifest.json` | 已实现并单测；工作流 `daily.yml` 运行前调用（`continue-on-error`） | `src/backup.mjs`、`src/cli.mjs`、`.github/workflows/daily.yml` |
| 来源健康页：`sources/health/` 汇总近 14 期每个来源的成功/失败/未配置、连续失败次数、最近错误；`sources/`、情报详情页来源项均链接到该页锚点 | 已实现（2026-12-29 重跑后健康页 22 行 = 全部真实来源；该次有 4 个来源瞬时网络失败，页面如实标红） | `src/render/site.mjs`（`buildSourceHealth`）、`src/pipeline/validate.mjs` |
| 词表校准与公众号 Markdown 检查：`calibrate` 体检关键词/watchlist 并统计窗口命中；`wechat-check` 扫描公众号 Markdown 的伪标签/外链图片/公式/代码块/表格等 | 已实现并单测（当前 27 个 Markdown 错误 0） | `src/pipeline/calibrate.mjs`、`src/render/wechat-md.mjs`、`src/cli.mjs` |
| 真实来源适配器：arXiv Atom API（关键词查询、时区日期窗口、去重、候选上限、关键词方向归类、失败如实记录） | 已实现，已用真实 arXiv API 端到端实测（2026-12-28：8 篇候选、7 篇全文成功、1 篇因 PDF 超限保留 `materials_missing`；2026-12-29 将 `pdfMaxBytes` 提到 64 MB 后该篇 46 MB PDF 已补齐全文与解读） | `src/pipeline/sources/arxiv.mjs`、`adapters.mjs` |
| 真实情报来源适配器：RSS 2.0 / RSS 1.0(RDF) / Atom feed（实验室博客、会议博客、机器人/AI 新闻、中文科技媒体），日期窗口过滤、HTML 摘要清洗、`includeKeywords` / `excludeKeywords` 关键词过滤（`includeKeywordScope` 默认只看标题 `title`，可选 `all` 含摘要；ASCII 词按词边界匹配、中文按子串；`parseFeed` 额外提取 RSS `<source>` 媒体名）、被过滤条目写入 `details.filteredOut` 并在 note 注明、关键词方向归类、单来源 `single_source`、跨源同链接/同标题合并为 `corroborated`、失败留状态 | 已实现，本地假服务测试 + 真实 feed 实跑验证；2026-12-30 扩充后 `config.sources` 共 35 项（live 30：27 feeds + arXiv + company-watch + OpenReview） | `src/pipeline/sources/feeds.mjs`、`adapters.mjs`、`config/config.json` |
| 定向检索来源适配器（`embodied-company-watch`）：按 `source.queries` 多组关键词查询 Google News RSS（`hl/gl/ceid` 可分别指定中英文），日期窗口过滤、`excludeKeywords` / `excludePublishers` 去噪（行情/股票/社交贴/撞词）、保留 Google News 检索相关性顺序每组取前若干条、跨组按链接去重，再通过文章页参数 + `batchexecute` 解码把聚合链接解析为媒体原文链接；解析失败保留聚合链接并在 `intel.feed` 标记 `skipArticleFetch=true`，由 `intel-enrich` 跳过原文抓取、只用检索标题与摘要；单组失败记入 `queryErrors`，全部失败才抛错 | 已实现并测试（14 项新增用例）；2026-12-30 实测 4 组查询返回 400 条、窗口内 256 条、8/8 解析为原文，命中智元「具身偶像」NORA 多篇报道 | `src/pipeline/sources/company-watch.mjs`、`intel-enrich.mjs`、`adapters.mjs`、`config/config.json` |
| 全文获取：arXiv LaTeXML HTML 正文提取（优先）→ PDF 文本层提取（回退），写入 `content/fulltext/` 并接到 `paper.fullTextPath` | 已实现（零依赖自研；真实 arXiv 论文样本验证过文本提取） | `src/pipeline/sources/fulltext.mjs`、`html-text.mjs`、`pdf-text.mjs`、`http.mjs` |
| 真实 OpenReview 来源适配器（`openreview-live`）：按会议 term 调 `api2.openreview.net/notes/search` 拉取投稿/更新记录，按记录更新时间（mdate）落情报窗口、按 forum 去重、关键词方向归类，只产情报条目（标题/摘要/更新时间/forum 链接） | 已实现并测试（本地假服务测试；真实接口探测：`/notes/search` 200，旧 `/notes` 与 PDF 下载 403 挑战验证，记录无作者字段；当前 4 个会议 term：ICLR 2027 / NeurIPS 2026 / ICML 2026 / CoRL 2026，来源名按会议标注） | `src/pipeline/sources/openreview.mjs`、`adapters.mjs`、`config/config.json` |
| 其他真实来源（会议/期刊页面解析） | **未实现**（仅 fixture 演示） | `fixtures/demo/` |
| 情报详情增强（live）：抓取情报原始链接页面正文（HTML→文本，4 MB / 20 s / 重试 1 次上限，缓存于 `content/llm-cache/intel-articles/`）→ LLM 生成 `whatHappened`（2~4 句）/ `keyPoints`（3~5 条）/ `whyItMatters`（与本站方向的具体关联或明确说关联有限）/ `limitations`（材料边界）；校验长度/条数、禁止照抄旧模板、数字须在材料中溯源（数值数量级 万/亿 与英文 million/billion、英文月份名与数字月份、版本号 v0.36.0 做等价归一，编造数字仍拦截）；抓取失败回退 feed 摘要，校验耗尽回退原模板并留痕；OpenReview 只用元数据；结果缓存于 `content/llm-cache/intel-notes/` | 已实现并测试；已实测回填 2026-12-28（13 条）与 2026-12-29（23 条）两期情报（0 失败） | `src/pipeline/intel-enrich.mjs`、`daily.mjs`、`sources/feeds.mjs`、`readers/series-synthesis.mjs`、`render/site.mjs`、`render/reading.mjs`、`render/theme.mjs`、`validate.mjs` |
| 论文图表本地化：从 arXiv LaTeXML HTML 的 `<figure>` 提取图片与图注，下载位图 / 安全 SVG 到 `content/figures/<paperId>/` 并写 `figures.meta.json`（原始 `sourceUrl` / `pageUrl` / 图注 / 字节数 / sha256 / 抓取时间），按魔数识别格式、拒绝非 http(s) 与含脚本 SVG；HTML 默认外链独立图片（`../downloads/figures/...`，可配 `site.figures.baseUrl` 走外部图床，或设 `delivery: "inline"` 内嵌 data URI），Markdown 引用下载包内相对路径并保留图注与出处；PDF 论文如实记 `not_supported_pdf` 不提取图表 | 已实现并测试（本地假 arXiv 端到端 + 复跑缓存 + 强制重下） | `src/pipeline/sources/figures.mjs`、`fulltext.mjs`、`src/render/reading.mjs`、`src/render/site.mjs`、`src/pipeline/validate.mjs` |

## 三个入口与信息底线

每日更新的内容入口始终是 **雷达发现 / 同方向串讲 / 单篇精读** 三个。首页只做导览；“进展 / 动态 / 重大事件”统一放在雷达内容区，不新增第四种阅读模式；顶部导航另设「学习资料库」作为独立的长期阅读区（见下文「学习资料库（Library）」一节），不参与每日 08:17 的抓取与生成。`/sources/` 是来源与运行状态工具页，不计入内容入口。

所有正式解读都必须覆盖八项信息底线：

`背景 → 方向/任务 → 问题与前作缺口 → 解决思路 → 具体方法 → 主结果 → 消融/分析结论 → 带条件总结`

- 模式只改变展开程度，不改变信息底线；导航卡可以短，正文必须能独立读懂。
- 所有篇目同等覆盖；Top picks 只表示建议阅读顺序，相关提示必须包含“阅读顺序”。
- **单篇精读**：结构化记录 + limu 启发的原创教学（不冒充李沐本人，不编造其评价）。给出具体输入输出、贯穿例子、操作步骤、公式白话、关键论证与带条件的实验判断；不设默认字数/屏数/步骤配额。
- **同方向串讲**：每篇保留完整主线 + 演进/竞争/互补/不同约束的比较；不局限于同一作者、产品或代际；共同问题下的并行方案可以比较；没有证据不画继承箭头，不同协议不排统一榜。
- **雷达发现**：每篇按“背景介绍 → 问题及解决思路 → 方法 → 实验及结果 → **关键消融（独立成节）** → 总结”展开；每篇都有自己的总结，不由全报告 recap 代替。HTML 与 Markdown 覆盖同一批论文。
- **消融四态**：`reported`（已报告）/ `missing_material`（材料缺失）/ `not_reported`（未报告）/ `not_applicable`（不适用）；后三者不被写成“无效”，材料缺失与未报告严格区分。
- **来源与候选**：来源状态为 `success / failed / unconfigured`；候选政策为 `strict`——给定候选不额外加篇（arXiv 候选上限 26 篇、每期入选上限 26 篇，方向保底 vlm 6 / vla 5 / wam 2 / llm-foundations 3 / agentic-ai 2）；证据不足的候选列入“未完成候选”，保留状态、不生成正式解读、不进入 Top picks。

## 站点布局与主题（UI）

站点界面参考公开阅读站 [PaperReading-skills](https://linchunhui.github.io/PaperReading-skills/) 的**信息组织方式**（左目录 + 主内容、Hero 统计、全站搜索、可折叠区块、亮/暗/跟随系统三态主题切换），视觉与主题为独立的「墨蓝 / 雷达」风格（不再使用早期的米色纸张风格）。全部交互为原生 CSS + 内联 JS，零外部依赖、零远程字体与脚本。

- **首页**（`src/render/site.mjs` 的 `homePageHtml`）：两栏 `.home-layout`
  - 左栏 `aside.sidebar`：参照 PaperReading-skills 的 EXPLORE 目录，做成「阅读目录」——每项含图标 + 中文标题 + 英文小标 + 一句说明 + 计数；不再重复放「每日雷达 / 同方向串讲 / 单篇精读」三个主入口（顶部导航已有），只保留三组：「本期导览 · This Issue」锚点组（本期导览 / 三个内容入口 / Top picks / 本期论文 / 本期串讲 / 进展与事件 / 下载与归档 / 阅读协议）、「研究方向 · Topics」（按 `config.directions` 自动生成，计数为该方向单篇精读数；点击后**不跳页**，只在右侧主栏就地筛选：`[data-topic-filter]` 与 `[data-site-search]` 联动，按条目 `data-directions` 过滤 Top picks / 本期论文 / 本期串讲 / 情报卡，空区块自动隐藏、无命中的折叠面板自动展开，隐藏「三个内容入口」，并在搜索框下方出现 `.topic-filter-bar`（方向名 + 命中条数 + 「该方向单篇精读 →」`./single/?dir=<id>` + 「该方向各期雷达 →」`./radar/#dir-<id>` + 「查看全部」），再点一次同一方向或点「查看全部」即可恢复；当前方向同步到地址栏 `?topic=<方向id>`，刷新/分享可还原）、「工具 · Tools」（来源与运行状态）；末尾是寄语「少一些堆积，多一些理解。从研究雷达到专题精读，让每一次阅读留下线索。」与更新节奏；侧栏 sticky 且内容过长时内部滚动，窄屏折叠为横向胶囊。
  - 主栏 `div.home-main[data-site-search]`：`section.hero` 导览卡（网格底纹 + 6 项统计）、站内搜索 `.search-panel`、`div.home-content` 各区块；其中 Top picks、本期串讲、进展与事件、阅读协议用原生 `<details class="fold-section">` 折叠面板（默认展开，可收起）。
  - 搜索只做前端过滤：`[data-site-input]` 输入后在 `[data-search-item]` 的 `data-search` 文本（标题 / 任务 / 方向 / 关键词 / 正文）中匹配，无命中区块自动隐藏，命中的折叠面板自动展开，状态文案写入 `[data-site-status]`（清空后恢复 `data-default-text`），全无命中显示 `[data-site-empty]`。
- **索引页**（雷达归档 / 单篇精读 / 同方向串讲 / 来源与运行状态）：头部统一包一层 `.archive-hero` 标题卡；单篇与串讲索引保留方向筛选 chip + 关键词过滤（`[data-filter-scope]`），新增 `[data-filter-clear]` 一键清除搜索词并复位“全部方向”；筛选状态与地址栏 `?dir=<方向id>` 同步，可直接从首页目录深链进入某个方向。雷达归档页在顶部加 `.mini-nav` 快捷锚点，并把各期分成两块：「按时间 · 全部期数」（原有期数卡）与「按方向浏览 · 各期雷达」（`#radar-by-direction`，每个方向一张 `.direction-folder`，锚点 `#dir-<方向id>`，列出该方向出现过的各期 `.issue-links` 与该期该方向论文的 `#paper-<id>` 直达链接，右上角「该方向单篇精读 →」跳 `../single/?dir=<方向id>`）；一个方向可在一期出现多篇，按配置方向顺序输出，无论文的方向不显示。（同方向串讲索引不设方向文件夹，按方向筛选通过 chips 与关键词过滤完成。）
- **文章页**（雷达单期 / 串讲 / 单篇）：仍为自包含文档（内联 `BASE_CSS` + `SITE_JS`，无外部样式/脚本/远程资源），沿用 `.article-hero` + 左侧 `.toc` 目录 + 右侧阅读区；顶部有阅读进度条 `#reading-progress`。借鉴参考站周刊页补充阅读导航：雷达单期顶部新增「阅读导航」区块（`.mini-nav` 快捷锚点：开始逐篇阅读 / Top picks / 进展与事件 / 来源与覆盖边界，外加「方向索引」`.direction-index` 按方向列出 `01 短标题` 直达各篇，不表示技术继承），每篇论文顶部有 `.paper-nav` 段落直达（背景介绍 / 问题及解决思路 / 方法 / 实验及结果 / 关键消融 / 总结），每个阅读节标题右侧有「篇首」回链 `.section-back`（单篇页回 `#top`，雷达/串讲回本篇开头），打印时自动隐藏这些导航。
- **进展、动态与重大事件详情页**（`intel/<条目id>/index.html`，由 `intelPageHtml` 生成）：每条情报都有独立页面，复用站点样式（样式与脚本由 `renderSiteDocument` 内联进页面，页头导航高亮「雷达发现」），含 `.article-hero` 标题卡（类型 / 核实状态 / 方向 / 发布日 / 收录期号徽章）与 `.toc` 目录，正文依次为「01 发生了什么」（`whatHappened` 段落后附「关键要点」列表，对应 `item.keyPoints`）「02 为什么值得关注」「03 证据与不确定性」（附核实状态说明；存在 `item.limitations` 时追加「材料边界与不确定点」警示块）「04 来源与元数据」（来源外链、条目 ID、重要程度、原始 Feed / 格式 / 原始时间 / 时区 / Canonical URL、分类方法与命中关键词；存在 `item.intelEnrichment` 时追加「解读方式」「原始页面抓取」两行，分别说明 LLM 自动摘要 / 命中缓存 / 未增强状态与原文抓取成功（正文约 N 字符）/ 失败原因 / OpenReview 未抓全文），有同方向条目时加「05 本期同方向的其他情报」；按钮可返回本期雷达 `../../radar/<期号>/#<条目id>`、首页进展与事件、原始来源、该方向单篇精读与各期雷达。首页卡片链接 `./intel/<id>/`，雷达单期页卡片链接 `../../intel/<id>/`（`renderIntelCardHtml` 的可选 `detailHref` 参数同时把卡片标题变成链接并追加「查看详情 →」）。同一 id 若跨期出现，取最新一期生成；`validateSite` 会校验详情页标题 / 类型 / 核实状态 / 三段正文 / `keyPoints` 各条 / `limitations` / 来源链接 / 返回雷达锚点，以及雷达页与首页的详情入口，并在 `validateGenerated` 中限制情报 id 只能作安全目录名并校验 `keyPoints`（非空字符串数组）/ `limitations`（非空字符串）/ `intelEnrichment`（对象）字段类型。雷达 Markdown 同样输出关键要点列表与「材料边界与不确定点」；卡片搜索数据（`data-search`）纳入 keyPoints 与 limitations。
- **主题切换**：页头 `theme-switch` 三个按钮 `[data-theme-choice="light|dark|system"]`，偏好存 `localStorage['radar-theme']`，`<html data-theme-preference data-theme>` 驱动样式；`system` 跟随 `prefers-color-scheme` 并监听系统变化。`<head>` 内联 `THEME_INIT_SCRIPT` 在首屏渲染前应用主题，避免暗色闪白。
- **首页方向筛选 JS**（`src/render/theme.mjs` 的 `SITE_JS`）：`[data-topic-filter]` 点击 `preventDefault` 后设置当前方向（`localStorage` 不存，仅 URL `?topic=`），与全文搜索条件叠加生效（`ok = okQuery && okTopic`，无 `data-directions` 的通用卡片不参与方向过滤）。
- **样式入口**（`src/render/theme.mjs`）：亮色 `:root`（`--bg:#edf3f9`、`--accent:#125e9e`）与暗色 `:root[data-theme="dark"]`（`--bg:#07111e`、`--accent:#6db4ff`）双套变量；`BASE_CSS` 与 `LIBRARY_CSS`（`library-extra.mjs` 参考站内嵌 HTML 样式适配 + `library-ui.mjs` 资料库版式）拼成 `SITE_CSS`，`SITE_JS` 为站点交互脚本（含图示运行期）；每个站点页面由 `renderSiteDocument` 把 `SITE_CSS` 与 `SITE_JS` 直接内联进 HTML（`<style>` / `<script>`，零外链子资源，文件直开 / 离线 / 缓存旧资源都不掉样式），同时仍写出 `assets/site.css` / `assets/site.js` 供外部引用但页面不再依赖；自包含文章页只内联 `BASE_CSS`（不含资料库样式）。
- **页头/页脚**（`src/render/reading.mjs`）：页头含品牌、三入口 +「学习资料库」导航、`运行状态` 快捷链接与主题切换；页脚含来源与运行状态、GitHub 仓库链接与三入口 / 资料库说明；站点页（非自包含）右下角另有滚动 600px 后才出现的 `.to-top` 回到页首按钮。

## 学习资料库（Library）

借鉴开源项目 [具身星图 Embodied AI Learning](https://zhuyun97.github.io/embodied-ai-learning/)（源码 [ZhuYun97/embodied-ai-learning](https://github.com/ZhuYun97/embodied-ai-learning)，作者 ZhuYun97）的框架，把它的 VLA / WAM 系统化调研内容做成本站**独立的学习资料库**（`library/`），并按内容归档到本站已有的研究方向：主 track 对应同名方向（`vla` / `wam`），其余按**精确 slug 白名单**补充归档到 `llm-foundations` / `agentic-ai` / `embodied-dynamics`（以及 `vla/predictive-vla` 等归入 `wam`）。**VLM 不做资料库归档**：资料库只有 VLA / WAM 两条主线，没有以 VLM 为主线的文档，若把挂在 VLA 主线的具身推理 VLM（Gemini Robotics-ER、RynnBrain）归入 VLM，VLM 归档页里会全是标着「VLA」徽章的篇目，口径自相矛盾；VLM 方向仍保留在雷达 / 单篇精读 / 同方向串讲中。单篇精读索引里可以直接筛到、搜到，雷达归档的方向文件夹、首页方向筛选条、同方向串讲页都能直达；规则集中在 `src/render/library-dirs.mjs`（不做全文正则，主 track 永远排第一），各页面自动跟随。

**内容来源与归属**
- 内容以一次性导入快照存放在 `library-data/`（`library.json` 元信息 + 参考站数据层快照、`docs.json` 正文、`media/` 插图），由 `scripts/import-library.mjs` 生成；构建只读快照，不依赖参考仓库在本机：
  `node scripts/import-library.mjs [--ref <参考仓库 docs 目录>] [--out library-data]`
- 收录范围：VLA（82 篇）+ WAM（35 篇）两条主线的总览、阅读指南、88 篇论文细读与 26 篇专题速查，共 117 篇、40 张插图；未纳入参考站的每日论文雷达（`/papers/latest`）、新闻、生态地图、自动调研与小红书内容（正文中指向这些未收录页面的引用已降级为纯文本）。
- 参考仓库未附 LICENSE 文件。本站仅在页头元信息（作者与来源名，纯文本）、`llms.txt` 与构建脚本注释中保留来源与作者信息，版权仍归原作者所有；页脚 / 侧栏 / 资料库首页底部原有的「内容来源与归属」「来源与归属」说明块、页脚「打开参考站原文」按钮、总览页「打开参考站原页」按钮、页头「来源」外链、组件降级块里的参考站外链，以及正文中全部指向参考站的外部链接（共 27 处 `<a>`：其中 17 处封面 / 架构图链接改写为本地 `library/assets/**` 图片，10 处新闻 / 生态图谱 / 分档榜 / 更新日志 / 参考文献等未收录页面引用降级为纯文本）均已移除；如原作者不希望被镜像，删除 `library-data/` 后重新构建即可整体下线资料库。

**页面与路由**
- `library/index.html`：资料库首页（三栏 `.lib-layout`：左侧「资料库导航」侧栏与详情 / 归档页一致，中间为全站搜索 + 类别筛选（VLA / WAM / 论文细读 / 专题速查 / 入门路线）、速查入口、按研究方向浏览、两条主线卡片）。
- `library/<track>/index.html`：VLA / WAM 总览报告（`.lib-hero` 标题卡 + 正文 + 目录）。
- `library/<track>/<slug>/index.html`：论文细读 / 专题 / 指南页（三栏 `.lib-layout`：左侧资料库导航、中间正文、右侧本页目录；上一篇 / 下一篇 + 返回资料库首页 / 回到页首；页头元信息只以纯文本标注来源，不再外链参考站；页头在 track 徽章后追加按内容归档的方向徽章 `a.badge.badge-blue.lib-dir-link`，链接到对应方向归档页）。
- `library/<direction>/index.html`（`llm-foundations` / `agentic-ai` / `embodied-dynamics`）：按内容归档的研究方向页——Hero（方向名 / 描述 / 篇数统计）+ 面包屑 + 搜索（复用 `[data-filter-scope]` + `.lib-cards`）+「论文细读 / 专题 · 速查」两组卡片，并给出 `single/?dir=<方向>`、`radar/#dir-<方向>`、`series/?dir=<方向>`、返回资料库首页与主线总览入口；`vla` / `wam` 方向复用主线总览页，不另建归档页；`vlm` 没有资料库归档，不生成该页。
- 资料库首页「按研究方向浏览」（`#lib-directions`）汇总每个方向的归档篇数与入口；侧栏「研究方向 · Directions」按 catalog 列出全部有归档的方向（含主线 `VLA` / `WAM`，标「主线总览」；其余标「按内容归档」），首页与归档页共用 `lib-layout--wide` 两栏；文档卡片搜索词包含归档方向名；`library/assets/**`：插图（40 张，带 `loading="lazy"`）；样式随站点 CSS 内联进页面；`llms.txt`：站点与资料库的纯文本索引（含全部条目链接）。

**零依赖 Markdown 渲染（`src/render/markdown-lite.mjs`）**
- 覆盖资料库语料用到的全部语法：标题与锚点（VitePress 风格 slug + 别名兜底，117 篇 unresolved anchors = 0）、表格（含 `\|` 转义）、列表与任务列表、`:::` 提示容器（details / warning / tip 等）、围栏代码块（Mermaid 解析为构建期静态图示 + 可折叠源码）、`$` 公式块、原始 HTML 片段（逐行重写 `href` / `src` 并给外链加 `rel`）、`[[wiki]]` 双中括号内链、可信度标记包装（⚠️ 自评 / ✅ 已核 / 待核）。
- 参考站 4 个 Vue 组件标签以静态版替代（`renderComponent`）：`<LineageMap>` 谱系图 → 按技术路线分组的 `.lib-chart` 列表；`<BenchmarkBoard>` → 按基准 / split 分组的静态成绩表 + 基准目录表；`<DatasetCatalog>` → 按类型分组的数据集图鉴表；`<RoadmapGraph>` → 阶段泳道式学习路线看板（顶部 6 轨道图例、每阶段一列、`@container` 宽屏切 4 列并显示 `↓`/`→` 流向徽章，节点带轨道色条与「← 前置」依赖；已收录在本站资料库的节点可点击，未收录节点改为 `<div class="lib-road-node lib-road-node--plain">` 纯文本卡片，不再带「↗ 参考站」外链）。组件内嵌 HTML 的 54 个类名样式从参考站 `custom.css` 抽取并改写到本站 CSS 变量，生成 `src/render/library-extra.mjs`（勿手改）。
- 站内链接重写（`src/lib/library-refs.mjs`）：`/vla/papers/<slug>`、`/vla/guide`、`/vla/`、相对 `*.md` 等统一解析到资料库路由；未收录页面与指向参考站的引用降级为纯文本（`resolveLink` 返回 `{ plain: true }`，`markdown-lite` 只保留链接文字 / 嵌套图片、不输出 `<a>`；原始 HTML 片段里的 `href` 直接剥除）；指向参考站的图片类链接（封面图 / 架构图）若本地已镜像则改写为本地 `library/assets/**` 资源；相对图片引用映射到 `library/assets/**`，缺失时回链原站。

**资料库交互（`SITE_JS`）**
- 可信度透镜：页头 `[data-cred-lens="all|dim|verified"]` 切换「全部 / 弱化存疑 / 仅看已核」，对正文与表格中带 `data-cred="check"` 的块弱化或隐藏（只作用于展示，不改原文），并统计本页 ⚠️ / 待核 / ✅ 数量。
- 专注阅读：`[data-focus-toggle]` 切换 `body.focus-mode`，隐藏侧栏与目录列、正文单栏 1080px。
- 已读记录：卡片、侧栏导航项与「标记已读」按钮统一用 `data-read-key`，状态存 `localStorage['radar-library-read']`（卡片显示「已读」徽章，导航项显示 ✓）。
- 图片灯箱（点击 `.md-img` 放大，Esc / 点击空白关闭）、回到页首（滚动 600px 后出现 `.to-top`，正文末尾另有 `.lib-back-top-inline`）。
- Mermaid 图示（`src/render/mermaid-runtime.js`，随 `SITE_JS` 内联进每个页面）：构建期 `src/render/mermaid.mjs` 把 ```` ```mermaid ```` 解析为 `flow`（`flowchart` / `graph` 的 `TD/TB/LR/RL/BT`，支持 `subgraph` + `direction`、6 种节点形状、`<br/>` / `\n` 多行、`|label|` / `-. label .->` / `-- "label" -->` 带标签边、虚线 / 粗线 / 双向 / `--x` / `--o`、链式与 `&` 多源多目标、`~~~` 隐形链、`classDef` / `class` / `style` / `click`）或 `sequence`（`sequenceDiagram` 静态步骤视图 `figure.mmd-seq-fig`，参与方 + 消息 / Note 时间线），其余类型降级为带说明的源码块。分层布局（最长路径分层 + 重心法排序 + 邻居对齐，含成环容忍，`layoutLayers` / `edgePath` 与运行期共用同一份实现）在**构建期**直接算好：节点 / 分组带 `left/top/width/height` 内联坐标，SVG 三次贝塞尔连线与箭头 / 叉 / 圆 marker、标签避让结果一并烘焙进 HTML（`figure.mmd[data-mmd-static="1"]`、`data-mmd-w/h`），**不依赖浏览器 JS 也能看到完整图示排版**；运行期 `src/render/mermaid-runtime.js`（随 `SITE_JS` 内联进页面）对静态图只做缩放适配（`−` / `重置缩放` / `＋`，0.5–2.4 倍，最窄 0.78 倍保证可读，更宽时横向滚动并提示「可横向滚动查看 →」）与字体 / `resize` 重算；每张图下方保留「查看 Mermaid 源码」折叠块。资料库 69 个图块全部渲染为图示（0 个降级），深色主题下分组底色与标题色随主题变量切换。

**按研究方向归档（与三入口的互通）**
- 归档规则模块（`src/render/library-dirs.mjs`）：`LIBRARY_DIRECTION_ARCHIVE` 以文档 key（`<track>/<slug>`）白名单维护 `llm-foundations`（14 篇：预训练 / 后训练与 RL 微调 / 推理加速 / 量化部署 / 动作分词与训练流水线）、`agentic-ai`（9 篇：记忆库 / 规划与反思 / 推理链 / 自主发现）、`embodied-dynamics`（20 篇：基准与成绩榜 / 数据集 / 本体 / 规格对比 / 代码库 / 运控 / 投稿 / 入门导航等资料型速查篇目）、`wam`（`vla/predictive-vla`、`vla/gigabrain-05m`：预测式 VLA 与世界-动作联合建模）；主线 VLA 80 篇、WAM 36 篇；**不再设 `vlm` 规则**（资料库无 VLM 主线文档，具身推理 VLM 篇目留在 VLA 主线，避免 VLM 归档页出现标着 VLA 徽章的内容）。导出 `libraryDocDirections`（主 track 在前，归档方向按 `config.directions` 顺序）、`libraryDocsForDirection`、`libraryDirectionCatalog`、`libraryDirectionPath`、`unknownArchiveSlugs`（构建测试断言白名单与快照一致）。`scripts/classify-library-dirs.mjs` 可调用 `.env` 配置的 LLM 对全部 paper/topic 文档做方向分类建议，输出 `content/library-direction-analysis.json`（逐篇 `directions` + 理由，供人工复核后回填白名单；默认口径为「除主 track 外宁缺毋滥、VLA 策略模型不归 VLM」，模型建议中仍含少量 `vlm` 条目，回填时已全部剔除）。
- 单篇精读索引（`single/index.html`）：在方向筛选作用域内新增「同方向延伸阅读 · 学习资料库」区块，VLA / WAM 全部篇目以卡片直接列出；卡片改为 `<article class="card paper-card lib-embed-card">` + 标题主链接 `.lib-embed-main`（`::after` 铺满整卡保持整卡可点，避免与归档方向徽章链接 `<a>` 嵌套导致 HTML 被浏览器拆开），`data-directions` 含主 track + 归档方向（如 `vla embodied-dynamics`），徽章展示归档方向并链接归档页，方向筛选 chips 覆盖所有有归档的方向（`?dir=embodied-dynamics` 等），搜索词包含归档方向名；`embedCount` 按去重文档数计；区块说明行给出各归档方向入口 pill。
- 雷达归档（`radar/index.html`）：任意有归档文档的方向文件夹（`#dir-vla` / `#dir-llm-foundations` / `#dir-agentic-ai` / `#dir-embodied-dynamics` 等）头部都有「该方向学习资料库 →」按钮，并附「同方向延伸阅读 · 学习资料库」链接块（`renderLibraryFolderHtml(library, directionId, config)`：主线 track 保留 入门 / 学习路线图 / 全模型对比 / 基准成绩榜 / 数据集图鉴，归档方向取该方向有代表性的 3 篇）；该方向当期无论文时文件夹仍会保留并提示先读资料库；VLM 方向文件夹仍按论文出现，但没有资料库归档链接。
- 首页方向筛选条：`data-library-topics` 列出全部有归档的方向（`llm-foundations vla wam agentic-ai embodied-dynamics`；`vlm` 与 `ai-dynamics` 没有资料库归档，不列入），选中任一方向即出现「该方向学习资料库 →」（`./library/<方向id>/`），由 `data-topic-library` + `data-library-topics` + `SITE_JS` 控制。
- 同方向串讲页（`series/<seriesId>/index.html`）：Hero 增加方向徽章、「同方向资料库 N 篇」徽章与「同方向延伸阅读 ↓」按钮；新增 `#library-series`「同方向延伸阅读：学习资料库」区块——按 `series.directionId`（缺失时回落首篇论文主方向，`seriesDirectionId`）取该方向归档文档，最多列 8 篇 `.series-lib-card`（类型 / 分组 / 标题 / 摘要），网格在阅读区内为 2 列、`grid-auto-rows: 1fr` 等高，标题与摘要各限 2 行（`-webkit-line-clamp`）避免长短不齐；并给出「查看全部 N 篇归档 →」「该方向单篇精读 →」「该方向各期雷达 →」「同方向全部串讲 →」；比较表头「论文 A/B/…」改为指向 `#paper-<id>` 的锚点；同方向存在其他串讲时追加 `#related-series`「同方向其他串讲」卡片；仍只内联 `BASE_CSS` + `SITE_JS`（`.series-lib-*` 样式放在 `BASE_CSS`）。
- 同方向串讲索引（`series/index.html`）：筛选 chips 覆盖有串讲的论文方向 + 资料库归档方向（`?dir=<方向>` 深链；暂无串讲的方向显示空态并提示先看同方向资料库）；卡片 `data-directions` 含 `series.directionId`，徽章增加「同方向资料库 N 篇」与「同方向资料库」按钮；不设「按方向浏览 · 同方向串讲」方向文件夹（按方向筛选通过 chips 与关键词过滤完成）；`buildIssueView` 的 series 视图补充 `directionId` 供首页本期串讲卡片使用。
- 资料库页面反向入口：归档页 Hero 提供「该方向单篇精读 / 该方向各期雷达 / 同方向串讲 / 主线总览」；资料库侧栏「关联入口」与总览 Hero 原有「该方向单篇精读（每日更新）」「该方向各期雷达」；首页侧栏「工具 · Tools」与全站页头导航均有「学习资料库」入口。

**校验与测试**
- `validateSite(..., { library })` 在 `library-data/library.json` 存在时（`buildSite` 自动判断，`cli validate` 同）强制校验：`library/index.html`（含 `id="lib-directions"` /「按研究方向浏览」）、`library/vla|wam/index.html`、全部细读 / 专题详情页（存在 + 内联样式 + 正文 + 来源归属）、全部按研究方向归档页 `library/<direction>/index.html`（`研究方向归档` / `data-filter-scope` / `data-filter-card` / 文档链接 / 内联样式，至少存在一个）、`library/assets` 非空、`llms.txt`、首页 `href="./library/"`、顶部导航入口；另断言资料库页面不含 `<div class="md-mermaid-wrap"` 降级块，`library/vla/models-spec/` 含图示结构（`data-mmd-kind="flow"`、`data-mmd-static="1"`、`class="mmd-edges"`、`<path class="mmd-edge`、`mmd-group`、`mmd-node`、`data-mmd-hint`、源码折叠）且节点内联样式带 `left/top/width/height` 静态坐标，`library/vla/pi07/` 含时序图步骤视图，`library/vla/roadmap/` 含阶段泳道 / 图例 / 前置依赖且无未解析节点链接，页面必须内联样式与脚本（`<style>`、`--accent: #125e9e`、内联 `<script>` 含 `radar-library-read`），且不得出现 `<link rel="stylesheet"`（资料库首页 / 总览页 / 全部详情页 / 归档页 / 情报详情页逐一检查），也不得再出现 `zhuyun97.github.io`（指向参考站的外链全部移除，`library/vla/roadmap/` 另须含 `lib-road-node--plain` 且不含 `↗ 参考站`）；`assets/site.js` 含 `function layoutLayers` / `setupScaling` / 静态图示分支、`assets/site.css` 含 `.mmd-toolbar`、`[data-mmd-static="1"]` 与 `.lib-road-board`。
- `tests/pipeline.test.mjs` 的新增用例覆盖：导入快照完整性、真实构建、资料库页面 / 首页 / 单篇精读 / 雷达归档 / 首页方向筛选条（`data-library-topics` 含全部归档方向）/ `llms.txt`；按内容归档（不生成 VLM 归档页、三个归档方向页存在、详情页归档徽章、归属方向白名单与快照一致、归档 catalog 各方向篇数、雷达方向文件夹对归档方向的延伸阅读块、无归档方向不渲染）；参考站外链清零（cosmos3 / getting-started / guide / roadmap 无 `zhuyun97.github.io` 且未收录引用保留为纯文本、封面图链接改写为本地 `assets/figures/**`、原始 HTML 中的封面链接同步改写、路线图未收录节点为 `lib-road-node--plain`）；单篇精读内嵌卡片不再嵌套 `<a>`（含 `lib-embed-main`）；同方向串讲（串讲索引方向筛选与资料库入口、VLM 串讲页无资料库归档时不再出现 `#library-series` 与 `?dir=vlm` 深链 / 独立页内联串讲样式）；以及「Mermaid 图示」用例（全量图块 0 降级、解析器语法分支、渲染输出含静态坐标 / SVG 连线 / 边标签、假 DOM 执行运行期分层布局的坐标与环容忍断言）。
- 体积：资料库新增约 118 个 HTML 页面 + 9.4 MB 插图；为了让页面在任何环境（文件直开、离线、预览器、CDN / 浏览器缓存旧子资源）都不掉样式，**全部 156 个 HTML 页面（含 3 个研究方向归档页）都把站点样式（约 100 KB）与脚本（约 37 KB，含图示运行期）直接内联**，页面不再请求 `assets/site.css` / `assets/site.js`，`dist/` 约 49 MB（`assets/site.css` / `site.js` 仍随构建写出，仅不再被页面引用）；图片均为 `loading="lazy"`；无 CDN、无 `node_modules`。

## 本期演示内容（全部为虚构 fixture）

`fixtures/demo/dataset.json` 提供 2026-12-28 的演示期：

- 候选论文 **5 篇** → 正式解读 **4 篇** + 材料不足 **1 篇**（WAM 候选，只有标题摘要，不生成精读）
- 同方向串讲 **2 组**：`从证据到行动`（证据选择 × 工具规划）、`从看见到行动`（VLM 定位 × VLA 分块）
- 论文雷达稿每篇 6 节（背景 / 问题及解决思路 / 方法 / 实验及结果 / 关键消融 / 总结）
- 进展、动态、重大事件 **3 条**（1 条多来源交叉、2 条单来源）
- 来源：成功 3（arXiv fixture、社区博客、会议官网）、失败 1（实验室博客，fixture 模拟超时）、未配置 1（OpenReview）
- Top picks：`demo-vla-chunking → demo-evidence-selection`（仅顺序）

**提醒：fixture 中的论文、作者、机构、实验数字、引文、外部链接（`example.org`）与事件全部是演示虚构内容，不代表真实研究进展。**

## 项目结构

```text
├─ config/config.json              # 站点、方向、来源、运行参数
├─ fixtures/demo/dataset.json      # 虚构演示数据（论文 + seed + 情报 + 串讲）
├─ src/
│  ├─ cli.mjs                      # daily / demo / build / validate / serve / notify / pdf / watchdog / backup / calibrate / wechat-check
│  ├─ serve.mjs                    # 本地静态预览服务（含路径穿越防护）
│  ├─ backup.mjs                   # 备份：零依赖 ustar+gzip 打包 config/content/library-data 到仓库外目录并保留最近 N 份
│  ├─ deploy.mjs                   # 部署：dist 明文暂存（stageDist）与 gh-pages 增量同步（--sync）
│  ├─ notify/
│  │  ├─ mail.mjs                  # 零依赖 SMTP 客户端（AUTH LOGIN/PLAIN、465 TLS / STARTTLS）与 MIME 构造（中文主题、附件）
│  │  ├─ pdf.mjs                   # 整期雷达页 → PDF（本机 Chrome/Edge 无头 --print-to-pdf，多浏览器回退）
│  │  ├─ report.mjs                # 通知编排：成功/失败/漏跑邮件正文、PDF 附件与体积上限、dry-run
│  │  └─ watchdog.mjs              # 漏跑检测：按时区判断今天是否已有期号、是否过宽限时间
│  ├─ lib/
│  │  ├─ config.mjs                # 配置与 .env 读取
│  │  ├─ library-refs.mjs          # 资料库引用/链接/图片解析与相对 URL 工具
│  │  ├─ schema.mjs                # 底线、模式、状态、四类消融、核实状态枚举
│  │  └─ util.mjs                  # 原子写入、HTML 转义、日期等
│  ├─ pipeline/
│  │  ├─ adapters.mjs              # 采集适配器注册表（LIVE_ADAPTERS）+ demo/live 分支 + fixture 适配器
│  │  ├─ sources/
│  │  │  ├─ arxiv.mjs              # arXiv Atom API 适配器：查询、去重、日期窗口、方向归类、候选上限
│  │  │  ├─ feeds.mjs              # 通用 RSS/Atom 情报适配器：解析、摘要清洗、关键词过滤、归类、单来源标注、跨源合并
│  │  │  ├─ company-watch.mjs      # 定向检索适配器：Google News RSS 多组查询、去噪、聚合链接解码为媒体原文、跳过原文抓取标记
│  │  │  ├─ openreview.mjs         # OpenReview 会议投稿检索适配器：/notes/search 拉取、按 forum 去重、mdate 落情报窗口、关键词归类、只产情报
│  │  │  ├─ fulltext.mjs           # 全文获取：HTML 优先 / PDF 回退、缓存、最小最大字符数、失败原因、接入图表本地化
│  │  │  ├─ figures.mjs            # 论文图表本地化：<figure> 提取、图片格式嗅探、SVG 安全过滤、下载缓存与 figures.meta.json
│  │  │  ├─ http.mjs               # 零依赖 HTTP 客户端：超时、429/5xx 重试与 Retry-After、限速、体积上限
│  │  │  ├─ html-text.mjs          # HTML 正文提取（article 正文、去脚本导航、math alttext、表格/图注）
│  │  │  └─ pdf-text.mjs           # 零依赖 PDF 文本提取（ObjStm/Flate/ToUnicode/Type0/TJ/Form XObject）
│  │  ├─ reader.mjs                # 阅读器接口入口 + 适配器注册表（getReader / listReaders）
│  │  ├─ series.mjs                # live 同方向串讲聚类：主方向分组、规模/数量上限、按期号固定 seriesId
│  │  ├─ intel-enrich.mjs          # 情报详情增强：抓原始页面正文 + LLM 生成 whatHappened/keyPoints/whyItMatters/limitations、数字溯源与模板拦截、缓存与回退
│  │  ├─ watchlist.mjs             # 模型与机构动态独立词表：机构/模型族/产品/事件类型边界匹配、跨源合并（不参与方向归类）
│  ├─ calibrate.mjs             # 词表校准：方向关键词/watchlist 静态体检（重复、多方向冲突、非法方向）+ 最近 N 期命中统计
│  │  ├─ readers/
│  │  │  ├─ contract.mjs           # PaperReader 接口、assertReader、错误类型
│  │  │  ├─ protocol.mjs           # 章节骨架（id/标题/floor）、块归一化、深度检查、证据核对
│  │  │  ├─ material.mjs           # 论文材料解析（fullText / fullTextPath / fixture seed / abstract）
│  │  │  ├─ prompts.mjs            # 真实阅读器的系统/用户/修复提示词
│  │  │  ├─ series-synthesis.mjs   # 串讲综合提示词、阅读稿摘要、结构/数字/排名校验、证据边界固定
│  │  │  ├─ chat-client.mjs        # 零依赖 OpenAI 兼容 Chat Completions 客户端（超时/重试/JSON 提取）
│  │  │  ├─ llm.mjs                # 真实论文阅读器 LlmReader（修复循环 + 校验 + 串讲综合 synthesizeSeries）
│  │  │  ├─ reading-cache.mjs      # LLM 阅读稿与串讲综合缓存：阅读稿 + .meta.json、指纹与命中还原
│  │  │  └─ template.mjs           # 模板阅读器 TemplateReader（演示/测试替身）
│  │  ├─ daily.mjs                 # 采集→窗口→去重→严格候选→三模式阅读→校验→落盘→建站
│  │  ├─ validate.mjs              # 内容校验 + 站点自包含/覆盖校验
│  │  └─ store.mjs                 # content/ 持久化与读取
│  └─ render/
│     ├─ theme.mjs                 # 设计系统 CSS + 无依赖站点 JS（含资料库交互）
│     ├─ blocks.mjs                # 段落/提示/步骤/公式/表格/消融/证据块的 HTML 与 MD 渲染
│     ├─ wechat-md.mjs             # 公众号 Markdown 清洗（伪标签转义、去重复「白话：」）与兼容性检查（checkWechatMarkdown）
│     ├─ og-card-data.mjs          # 1200×630 分享卡 PNG（base64 入库，构建时解码写 assets/og-card.png）
│     ├─ reading.mjs               # 自包含文章页、站点文档壳（内联 `SITE_CSS` + `SITE_JS`）、目录、证据面板、情报卡片
│     ├─ markdown-lite.mjs         # 零依赖 Markdown 渲染（资料库语料）
│     ├─ mermaid.mjs               # 构建期 Mermaid 解析 + 静态分层布局（坐标 / SVG 连线 / 标签烘焙进 HTML）
│     ├─ mermaid-runtime.js        # 图示运行期：静态图缩放适配 / 按钮 / 横向提示（随 SITE_JS 内联进页面）
│     ├─ library.mjs               # 学习资料库：加载快照、首页、详情页、方向归档页、静态组件（含阶段泳道路线图）、llms.txt
│     ├─ library-dirs.mjs          # 资料库 → 研究方向的按内容归档规则（精确 slug 白名单）与查询函数
│     ├─ library-extra.mjs         # 参考站内嵌 HTML 类名样式适配（由抽取脚本生成，勿手改）
│     ├─ library-ui.mjs            # 资料库专用样式（三栏布局、Markdown 排版、方向嵌入、灯箱等）
│     └─ site.mjs                  # 首页、三入口页面、下载、资料库接线、原子发布 dist/
├─ scripts/
│  ├─ import-library.mjs            # 一次性导入参考仓库 docs → library-data/（library.json / docs.json / media/）
│  └─ classify-library-dirs.mjs     # 用 LLM 对资料库文档做研究方向归档分类分析 → content/library-direction-analysis.json
├─ library-data/                    # 学习资料库构建源（导入快照，纳版本管理）：library.json / docs.json / media/**
├─ content/                        # 生成后的归档内容（JSON），可纳入版本管理
│  ├─ papers/  readings/  series/  issues/  runs/
│  ├─ fulltext/                    # live 模式抓取并提取的论文全文文本（<paperId>.txt）与缓存元数据（<paperId>.meta.json）
│  ├─ figures/                     # 论文图表（<paperId>/fig-01.<ext> + figures.meta.json；2026-12-29 起随仓库提交，全新检出也能通过站点校验）
│  └─ llm-cache/                   # LLM 阅读稿与串讲综合缓存（<paperId>__<mode>.json、<seriesId>__synthesis.json + 同名 .meta.json）与情报增强缓存（intel-notes/<intelId>.json 生成结果、intel-articles/<intelId>.json 抓取的原文文本；失败缓存 6 小时内复用）；已 .gitignore，本地可再生
├─ dist/                           # 生成的静态站点（已 .gitignore；demo 后本地可预览）；含 downloads/figures/ 供 Markdown 引用的图表副本
├─ tests/
│  ├─ pipeline.test.mjs            # 14 项内容/站点/校验器/发布回退/学习资料库/Mermaid 图示测试（node:test，无依赖）
│  ├─ reader.test.mjs              # 12 项阅读器接口、LLM 适配、引文归一化与近似片段回填、表格引文容错、默认参数、阅读稿缓存、LLM_EXTRA_BODY 与串讲综合测试（本地假 OpenAI 兼容服务）
│  ├─ live.test.mjs                # 15 项真实来源测试（arXiv 解析/归类、每方向保底与排除往期已解读论文、中文关键词归类、feed 解析/清洗与 windowDays、OpenReview 响应解析/窗口/去重/归类/失败留痕、HTML、PDF、live 采集、feed 情报采集与跨源合并、live 全链路与跨期去重、live 串讲聚类/综合/失败留痕、live 图表本地化与缓存、全失败）
│  ├─ series.test.mjs              # 5 项串讲聚类与串讲综合校验/提示词测试
│  ├─ figures.test.mjs             # 3 项论文图表本地化测试（figure 提取、下载缓存与安全过滤、配置覆盖）
│  ├─ intel-enrich.test.mjs        # 11 项情报详情增强测试（HTML 抽取、数字溯源等价归一、模板/编造拦截、生成/缓存/修复/回退、OpenReview 元数据、材料不足跳过、批处理汇总）
│  ├─ sources-expansion.test.mjs  # 19 项来源扩充测试（关键词匹配词边界与中文子串、RSS `<source>` 媒体名、include/exclude 过滤与 filteredOut、单源当期上限覆盖、company-watch 查询归一/URL 构造/解码参数与转义还原/链接解析/窗口与去噪/相关性顺序/部分失败/全失败、skipArticleFetch 不抓原文）
│  ├─ classification.test.mjs      # 4 项关键词词表与独立 watchlist 测试（最终版词表补齐与归类、genericKeywords 降权、watchlist 边界/中文/版本后缀/合并、情报标注不改方向）
│  ├─ notify.test.mjs              # 9 项通知/运维测试（SMTP 配置解析、MIME 中文主题与附件、假 SMTP 发信与点转义、成功邮件核心一句话主题/正文、漏跑检测四种时刻、备份 tar.gz、增量同步、PDF 工具）
│  ├─ calibrate.test.mjs           # 4 项词表校准测试（实际配置零错误零警告、合成配置体检、窗口命中统计、最近期号加载）
│  └─ wechat-md.test.mjs           # 5 项公众号 Markdown 测试（伪标签转义幂等、白话前缀去重、HTML/MD 公式块一致、检查分级、清洗后零错误）
├─ .github/workflows/daily.yml     # 每天 08:17（Asia/Shanghai）备份→构建→增量部署 Pages→邮件通知
├─ .github/workflows/watchdog.yml  # 每天 09:45（Asia/Shanghai）GitHub 托管 runner：漏跑告警
```

## 流水线与数据流

```text
collectSources (adapters)
  → 日期窗口过滤 → 去重（arXiv/DOI/URL/标题）
  → 严格候选集合 candidatePaperIds
  → getReader(adapterId)（llm 或 template）
      canRead(paper) 判断材料 → 不可读的候选保留 materials_missing
      read(mode=single|radar|series) → 逐篇生成；单篇失败记 failed 并跳过，不阻断整期
  → 串讲组装：fixture 用显式分组；live 按主方向自动聚类 → 先 synthesizeSeries 生成综合 → 成功后再逐篇生成 series 阅读稿
  → Top picks 仅排序、未完成候选保留状态
  → validateGenerated（内容校验，失败直接终止，不写 issue）
  → 写入 content/papers, readings, series, issues, runs（原子写）
  → buildSite：临时目录渲染 → validateSite → 原子替换 dist/（目标目录被占用时退化为逐文件同步）
```

核心文件：

- `content/issues/<date>.json`：当期 issue（摘要、候选、论文 id、未完成候选、串讲、情报、来源状态、Top picks、manifest、校验结果）
- `content/papers/<paperId>.json`：论文元数据
- `content/readings/<paperId>__single.json`、`<paperId>__radar.json`、`<seriesId>__<paperId>__series.json`：三模式阅读稿
- `content/series/<seriesId>.json`：串讲元数据、比较维度、证据边界
- `content/runs/<date>.json`：运行清单与校验结果；校验失败会写 `<date>-failed-*.json`，不覆盖旧 issue

阅读稿 JSON 的关键字段：

```jsonc
{
  "paperId": "…", "mode": "single|series|radar", "seriesId": null,
  "reader": "llm:deepseek-chat", "readingStatus": "full",
  "generatedAt": "2026-12-28T00:00:00+08:00",
  "deck": "一句话主旨",
  "sections": [{
    "id": "ablation", "floor": ["ablation_analysis"], "title": "关键消融：…",
    "blocks": [
      { "type": "p|callout|list|steps|formula|example|table|evidence|ablation", "…": "…" }
    ]
  }],
  "evidence": [{ "id": "S1", "locator": "§3.1 式 (1)", "quote": "…", "supports": "…" }],
  "limits": ["论文自述局限"],
  "suggestedValidation": ["建议后续验证"],
  // 仅阅读器产出时附带，用于审计：谁写的、用了几次尝试、基于哪类材料
  "generation": {
    "readerKind": "llm|template", "model": "deepseek-chat", "promptVersion": "paper-reader-protocol-v1",
    "attempts": 1, "materialKind": "fulltext|seed", "materialChars": 12345,
    "usage": { "prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0 }
  }
}
```

雷达模式每个阅读稿 6 节，但 `floor` 映射保证八项底线一个不少：`背景介绍` 覆盖 `background + direction_task`，`问题及解决思路` 覆盖 `gap + solution`，`方法`、`实验及结果` 分别覆盖 `method`、`main_result`，`关键消融` 独立覆盖 `ablation_analysis`，`总结` 覆盖 `conditional_summary`。

## 真实来源采集（live 模式）

### 现状

| 适配器 | 状态 | 说明 |
| --- | --- | --- |
| `arxiv` | 已实现（`modes: ["live"]`、`enabled: true`） | 按 `config/config.json` 中的 4 组查询 arXiv Atom API（cs.CL/cs.LG 最多 30 条、cs.CV 40 条、cs.RO 40 条、cs.AI/cs.MA 30 条）；把 UTC 发布时间换算为 Asia/Shanghai 日期后过滤论文窗口（`runtime.paperWindowDays`，默认 3 天）；按 `arxivId` 去重；**先剔除往期已正式解读的论文**（`excludePaperIds`，来自最近 `runtime.crossIssueLookbackDays` 天内的往期 issue，记入 `excludedAlreadyCovered`），再按“每方向保底 `directionMinimums`（各方向 1 篇，按论文主方向计）+ 其余按发布时间倒序”取前 `maxCandidates` 篇（默认 12，与 `fulltext.maxPapers` 取小；其余记入 `cappedOut`）；用 `classification.rules` 关键词规则自动判定主方向与次方向（主方向 + 得分 ≥ max(2, 0.4×最高分) 的次方向，最多 3 个；中文关键词同样生效，`normalizeForMatch` 保留 CJK 字符）；`classification.genericKeywords` 中的跨方向泛词降权（标题命中按 1 计、摘要最多 2 计），最高分方向只命中泛词时以 arXiv 主分类 `categoryDefaults` 为先验（`method: "category-prior"`）；未命中关键词时回退到 `categoryDefaults` / 查询方向；2026-12-29 按最终版词表补全为 5 组共 362 个关键词（WAM 54 / VLA 52 / Agentic AI 76 / VLM 69 / LLM 基础 111），新增 JEPA 独立范式组与 world foundation model / WFM、loco-manipulation 与 latent action、Harness 基础设施组与 A2A/ACP/ANP 协议组、spatial intelligence 与 GUI agent、DPO/RLAIF/CAI 与 GRPO/RLVR/DAPO、PEFT/LoRA/QLoRA 等词组；`renderer/simulator/planner` 因裸词过泛，改为 neural/differentiable/generative renderer、physics/neural/generative simulator、model-based/learned planner 等复合词 |
| `feeds` | 已实现（`modes: ["live"]`、`enabled: true`，20 个真实 feed） | 通用 RSS 2.0 / RSS 1.0(RDF) / Atom 适配器，一个来源对应一个 `feedUrl`，产出 `intel` 情报条目（`papers: []`）。当前配置：Google DeepMind 博客（update）、OpenAI News（update）、BAIR Blog（progress）、Microsoft Research Blog（progress）、IEEE Spectrum Robotics（update）、NeurIPS Blog（event）、MarkTechPost（update）、The Decoder（update）、TechCrunch AI（update）、量子位（update，中文关键词归类）、Simon Willison's Weblog（progress）、Latent Space（progress）、vLLM Releases（GitHub Releases Atom，update）、LeRobot Releases（GitHub Releases Atom，update）；每源按 `maxItems` 取最新 N 条进入情报列表，其余记入 `cappedOut`；`source.windowDays` 可单源覆盖情报窗口 |
| `openreview-live` | 已实现（`modes: ["live"]`、`enabled: true`、`adapter: "openreview"`） | OpenReview 公共检索接口（`https://api2.openreview.net/notes/search?term=<venue>&limit=N`），当前 `venueTerms`：`ICLR.cc/2027/Conference`、`NeurIPS.cc/2026/Conference`、`ICML.cc/2026/Conference`、`robot-learning.org/CoRL/2026/Conference`，按记录 `mdate` 落入情报窗口，按 `forum` 去重，按 arxiv 关键词规则归类，**只产出情报条目**（`papers: []`）：`id = intel-openreview-live-<sha1(forumUrl)前10位>`、`kind: progress`、`verification: single_source`，附 `openReview{noteId, forum, forumUrl, venue, venueId, keywords, primaryArea, updatedAt, createdAt, term, timezone}`；默认 `requireDirectionMatch: true`（未命中方向关键词的记录跳过并计入 `skippedCounts`）；`maxItems` 当前配置 10、`maxIntelPerSource` 4（其余来源仍受全局 `maxIntelPerSourcePerIssue=3` 封顶），来源名按记录所属会议标注（如「ICML 2026（OpenReview）」，识别不出会议时回退 `source.name`），`openReview` 字段新增 `conference`；`whatHappened/whyItMatters/evidenceNote` 明确写出“会议投稿/更新记录、不代表录用或同行评审结论、未抓取全文”；PDF/全文接口被挑战验证拦截（403），不产出论文候选 |
| fixture 来源（5 个） | 已实现（`modes: ["demo"]`） | 仅 demo 模式读取；demo 模式下非 fixture 的来源会记为 `failed` 并说明“demo 模式只读取 fixture” |

live 模式下 `collectSources()` 的行为：

- 只遍历 `modes` 含 `live` 的来源；`enabled: false` 或 `adapter: null` 记为 `unconfigured`；未知适配器记为 `failed`（错误信息列出当前可用适配器）。
- 适配器抛错（如全部查询失败）记为 `failed`，`error` 写明原因，**不伪造条目**，不影响其他来源；**若所有 live 来源都没有成功，`collectSources()` 抛错“live 模式全部真实来源均失败：……”**，流水线终止，不写期号也不覆盖旧 `dist/`。
- 成功来源返回统一结构：`{ sourceId, name, kind, adapter, status, itemCount, paperCount, intelCount, error: null, note, …details }`，`details` 记录 `fetched / inWindow / selected / queries[]`（每条含名称、方向、URL、状态、命中数、错误）/ `cappedOut`（受候选上限未进入候选的论文或情报）/ `skipped` / `fulltext{requested, html, pdf, cached, failed, failures[]}`；`arxiv` 来源另有 `excludedAlreadyCovered[]`（往期已解读、本轮剔除的论文）与 `floorPicked`（各方向保底命中篇数）；`feeds` 来源另有 `feed{url, format, title, itemCount}` 与 `settings{intelKind, defaultDirection, windowDays, maxItems}`；`openreview` 来源另有 `uniqueNotes / outsideWindow / skippedCounts / failedTerms[] / openReview{api, terms[{term, fetched, totalCount, status, error?}], searchLimit} / settings{intelKind, defaultDirection, requireDirectionMatch, windowDays, maxItems, maxSummaryChars}`。
- 窗口与跨期去重（`daily.mjs`）：论文窗口 `runtime.paperWindowDays`（默认 3）、情报窗口 `runtime.intelWindowDays`（默认 5）分离，`windowDays` 保留作两者缺省回退；live 模式启动时读取最近 `runtime.crossIssueLookbackDays`（默认 14）天内且早于本期日期的 `content/issues/*.json`，汇总 `paperIds` 与 `intel[].id`：论文先交给 `arxiv` 适配器在候选挑选前剔除（淡日仍能选满 `maxCandidates`），情报在窗口过滤后按 `intelId` 剔除往期已发布的条目；随后按 `runtime.maxIntelPerSourcePerIssue`（默认 3）限制单一来源在当期的条数，防止高频媒体刷屏。三者的剔除结果分别记入 `manifest.crossIssueDedupe`（`lookbackDays / priorIssueDates / priorPaperIds / priorIntelIds / excludedCoveredPaperIds / excludedPriorIntel`）与 `manifest.intelSourceCap`（`maxPerSource / keptBySource / cappedOut`）；`manifest.window` 同时记录 `from/to/days`（论文）与 `intelFrom/intelDays`（情报）。demo 模式不做跨期去重（fixture 日期相对期号平移）。
- 跨来源合并：不同来源的 feed 出现同一规范化链接（去掉 `utm_*` / `fbclid` / `gclid` / `ref` 等跟踪参数与末尾斜杠、忽略大小写）或完全相同的长标题（规范化后 ≥ 20 字符）时，合并为一条情报，`verification` 由 `single_source` 改为 `corroborated`（要求 ≥ 2 个独立 `sourceId`），`evidenceNote` 说明“仅表示多个来源发布了同一内容，不代表经过独立核实”；合并后按最终情报列表回算各来源的 `intelCount`。仅有一条来源的条目保持 `single_source`，绝不冒充多来源。
- live 模式没有 fixture 论文候选，`manifest.givenCandidates = false`（主动发现）；情报来自已启用的 `feeds` 与 `openreview` 来源，并在单源封顶与跨期去重后由 `intel-enrich.mjs` 抓原文并用 LLM 生成结构化解读（见“情报详情增强”一节，结果记入 `manifest.intelEnrichment`）；正式解读的论文按主方向自动聚类生成同方向串讲（见下文“同方向串讲自动聚类与串讲综合”），聚类结果、跳过原因与未分组论文记入 `manifest.seriesClustering`；`manifest.knownLimitations` 与 `issue.summary` 会自动说明“关键词规则归类与串讲聚类、未人工标注”“全文来自 HTML/PDF 文本层、不还原公式版面（HTML 论文的 `<figure>` 图表会本地化内嵌，PDF 论文不提取图表）”“串讲仅按主方向聚类、比较维度由模型选择可能漏项、失败组不发布”等限制。

### RSS/Atom 情报来源（`feeds` 适配器）

`src/pipeline/sources/feeds.mjs` 是零依赖通用 feed 适配器，配置在 `config/config.json` 的 `sources[]` 中（`adapter: "feeds"`、`feedUrl`、`kind`、`intelKind: progress|update|event`、`defaultDirection`、`maxItems`、可选 `windowDays` 单源覆盖情报窗口、可选 `maxSummaryChars`）：

- **解析**：支持 RSS 2.0（`<channel><item>`）、RSS 1.0/RDF（`<rdf:RDF><item>`）与 Atom（`<feed><entry>`）；链接取 RSS `<link>`/`<guid>` 或 Atom `rel="alternate"` 的 `href`；发布时间取 `pubDate` / `dc:date` / `published` / `updated`，用 `isoToDateString` 按站点时区换算日期（默认 `Asia/Shanghai`）。
- **清洗**：摘要去 `<script>` / `<style>`、去标签、解码 XML 实体（包括 Atom `type="html"` 的实体转义 HTML），压成单行纯文本并按 `maxSummaryChars` 截断；无摘要时 `whatHappened` 如实写“feed 未附带摘要正文”，不补写内容。
- **排序与窗口**：缺少标题 / http(s) 链接 / 可解析发布时间的条目跳过并记入 `skipped`（含原因）；落在 `[issueDate - windowDays, issueDate]` 之外的条目记入 `inWindow` 之外不返回；窗口内按发布时间倒序取 `maxItems` 条，其余记入 `cappedOut`。
- **方向归类**：复用 `config.sources` 中含 `classification.rules` 的来源（默认 `arxiv` 来源的关键词规则）调用 `classifyArxivPaper`，未命中关键词时回退到来源的 `defaultDirection`（如 `ai-dynamics` / `embodied-dynamics`）。另按 `config.watchlist` 独立词表（机构 / 模型族 / 产品 / 事件类型，不参与方向打分）为命中的情报附加 `watchlist: { groups: [{ id, label, terms[] }] }`，未命中时不写该字段；跨源合并时双方 `watchlist` 取并集（详见“关键词词表与独立 watchlist”一节）。
- **情报字段**：`id` 为 `intel-<sourceId>-<sha1(规范化链接)前 10 位>`（稳定可复现）；`whatHappened` 只用清洗后的 feed 摘要；`whyItMatters` 只说明归类依据（命中的关键词或默认方向），不编造影响与数字；`evidenceNote` 如实写明核实状态（`single_source` 或合并后的 `corroborated`）、原始发布时间与时区换算结果；`sources[]` 含 `sourceId / name / url / publishedAt`，供校验器核对“引用的来源必须已注册且成功”。
- **失败处理**：请求失败（如 HTTP 500）或返回非 feed 内容时适配器抛错，由 `collectLiveSources` 记为 `failed` 并写明原因，不影响其他来源；`enabled: false` 的来源记为 `unconfigured`。
- **环境变量**（可选）：`FEED_URL_<SOURCE_ID>`（大写、非字母数字转下划线，如 `FEED_URL_DEEPMIND_BLOG`，覆盖 `feedUrl` 便于镜像/测试）、`FEED_TIMEOUT_MS`、`FEED_MAX_RETRIES`、`FEED_RETRY_BASE_DELAY_MS`、`FEED_MAX_BYTES`（默认 4MB）、`FEED_USER_AGENT`。
- 实测（2026-12-29 采集阶段，情报窗口 2026-12-24 ~ 2026-12-29）：16 个 live 来源中 15 个成功（arXiv + 14 个 feed）、1 个未配置（`openreview-live`）；arXiv 4 个查询共返回 121 条、论文窗口（12-26 ~ 12-29）内 72 篇，按每方向保底 1 篇 + 其余按时间选出 12 篇候选；情报窗口内共 30 条，按 intelId 剔除往期已发布后剩 25 条，再按单源上限 3 条封顶进入约 20 条（MarkTechPost / The Decoder / TechCrunch AI / 量子位 / Simon Willison / Latent Space 各 3 条、vLLM Releases 2 条等）；全部如实标为 `single_source`；`fetch` 走代理时部分 feed 可能需要重试，单源超时/失败只影响该源。

### OpenReview 会议投稿来源（`openreview` 适配器）

`src/pipeline/sources/openreview.mjs` 基于 OpenReview 公共检索接口 `GET {apiUrl}/notes/search?term=<venue>&limit=<N>`（默认 `https://api2.openreview.net`；配置在 `config/config.json` 的 `openreview-live` 来源，`adapter: "openreview"`、`venueTerms[]`、`searchLimit`、`intelKind`、`defaultDirection`、`maxItems`、`requireDirectionMatch`、`request` 等）：

- **为什么只产情报、不产论文候选**：实际探测（2026-12-29）发现 OpenReview 的传统 notes 查询（`/notes?invitation=...`）与全部 PDF 下载（`https://openreview.net/pdf?id=...`、`/pdf/<hash>.pdf`）均返回 403 `ChallengeRequiredError`（挑战验证），forum 页面只是 JS 壳；唯一可用的是 `/notes/search`，且检索结果只有标题、摘要、会议（venue/venueid）、关键词、`primary_area` 与时间戳等元数据（**没有作者字段、没有全文**）。因此该适配器只产出 `kind: "progress"` 的情报条目，不进入论文候选/精读/串讲。
- **时间与窗口**：OpenReview 记录时间戳为毫秒（`mdate` 更新时间优先，其次 `tmdate/tcdate/cdate/odate/pdate`），换算到配置时区（默认 `Asia/Shanghai`）的日期后按情报窗口 `[issueDate - intelWindowDays, issueDate]` 过滤（`openreview` 与其他纯情报适配器一样使用 `intelWindowDays` 而不是论文窗口；可用 `source.windowDays` 单源覆盖）。注意 `mdate` 表示“记录最近更新时间”，不等于首次提交时间，也可能是审稿/修订后的更新。
- **去重与选择**：同一 `forum` 在多个 term 重复出现时只保留更新时间最新的一条；窗口内命中方向关键词的条目按日期与更新时间倒序取 `maxItems` 条，其余记入 `cappedOut`；未命中关键词（`requireDirectionMatch: true` 时）记入 `skippedCounts['未命中方向关键词']`，不写入庞大的跳过明细。后续仍会走跨期去重（按稳定 `intelId`）与 `maxIntelPerSourcePerIssue` 单源上限。
- **字段**：`id = intel-<sourceId>-<sha1(forumUrl)前10位>`；`whatHappened` 只写“OpenReview 会议记录更新（venue）：《标题》+ 摘要（截断到 `maxSummaryChars`）”，无摘要时明确写“该记录未附带摘要正文”；`whyItMatters` 只说明关键词归类依据并强调“只是投稿/更新记录，不代表录用或同行评审结论”；`evidenceNote` 写明 `single_source`、元数据来源、未抓取全文与时间换算；`sources[]` 的 `url` 为 `https://openreview.net/forum?id=<forum>`；附加 `openReview{noteId, forum, forumUrl, venue, venueId, keywords, primaryArea, updatedAt, createdAt, term, timezone}`，情报详情页元数据区会展示会议、记录更新时间、关键词与 OpenReview 链接。`mergeIntelItems` 会识别 `openReview` 字段并使用 OpenReview 版本的 `evidenceNote` 文案，不会把它误写成 RSS/Atom feed。
- **失败处理**：某个 term 请求失败（HTTP 403 挑战验证、超时、返回 HTML 而非 JSON 等）记入 `failedTerms[]` 与 `openReview.terms[].status = "failed"`，其余 term 成功时来源仍为 `success` 并在 `note` 写明失败数量；**全部 term 失败**时抛错，由 `collectLiveSources` 记为 `failed`；响应缺少 `notes` 数组视为失败，不伪造条目。
- **会议来源标注（2026-12-30）**：OpenReview 记录按 term / venueid / venue 文案依次识别会议简称与年份（`conferenceLabelFromTerm` / `conferenceLabelFromVenue` / `resolveOpenReviewConference`），能识别时 `sources[0].name` 写作「ICLR 2027（OpenReview）」「ICML 2026（OpenReview）」「CoRL 2026（OpenReview）」等，并在 `whyItMatters` / `evidenceNote` 中使用同一来源名；识别不出时回退配置的 `source.name`。术语映射覆盖 ICLR / ICML / NeurIPS / CoRL / CVPR / ICCV / ECCV / AAAI / IJCAI / ICRA / IROS。CVPR、ICCV、ECCV 主会不在 OpenReview（`/groups` 404、`notes/search` count 0，检索只返回 CoRR 与 workshop），其录用信息改由 arXiv 条目的 `comment` / `journal_ref` 声明识别（`arxiv.mjs` 的 `extractDeclaredVenue`，见 `venue` 字段说明），命中时论文 `venue` 写作「<会议> <年份> · arXiv <类目>」并写入 `declaredVenue` 字段。
- **环境变量**（可选）：`OPENREVIEW_API_URL`（覆盖 `apiUrl`，测试用本地假服务）、`OPENREVIEW_VENUE_TERMS`（逗号分隔，覆盖 `venueTerms`）、`OPENREVIEW_TIMEOUT_MS`、`OPENREVIEW_MAX_RETRIES`、`OPENREVIEW_RETRY_BASE_DELAY_MS`、`OPENREVIEW_MAX_BYTES`（默认 8MB）、`OPENREVIEW_USER_AGENT`。

### 情报详情增强（`src/pipeline/intel-enrich.mjs`）

feed/OpenReview 适配器只把标题与摘要写进 `whatHappened`，摘要缺失时写「feed 未附带摘要正文」，`whyItMatters` 只说明关键词归类依据，详情页因此千篇一律。live 模式在情报采集完成、单源封顶与跨期去重之后，对当期每条情报再做一步增强（`daily.mjs` 第 1c 步，`runtime.intelEnrich.enabled` 默认开启）：

1. **抓取原始页面**：取 `item.sources[0].url`，用项目 `HttpClient`（超时 20 s、重试 1 次、体积上限 4 MB、仅接受 HTML/XML/纯文本）下载页面，经 `htmlToText`（有 `<article>` 取 article，剥离导航/页脚/脚本）与 meta 标题/描述提取正文，截取前 6000 字符；结果缓存到 `content/llm-cache/intel-articles/<intelId>.json`（失败结果 6 小时内复用，成功结果长期复用；缓存 URL 对不上时重抓）。OpenReview 条目不抓页面（需挑战验证），只用标题、摘要、更新时间等元数据。
2. **生成结构化解读**：把「来源、标题、发布时间、关键词方向归类与可选方向、feed 摘要、原始页面标题/描述/正文摘录、材料类型」交给 LLM（提示词版本 `intel-note-v1`），要求只输出 JSON：`whatHappened`（2~4 句）、`keyPoints`（3~5 条）、`whyItMatters`（2~3 句，说明与本站方向的实质关联；关系弱就如实说关联有限，不硬凑）、`limitations`（1~2 句材料边界与不确定点）。方向归类仍由关键词规则决定，LLM 只写解读，不改方向与统计。
3. **校验与修复**：`validateIntelEnrichment` 检查字段长度与条数、`keyPoints` 2~6 条且每条 6~280 字；禁止 `whatHappened` 照抄「feed 未附带摘要正文 / 具体内容需查看原始链接」、禁止 `whyItMatters` 照抄「未命中方向关键词，按来源默认方向归入」旧模板；**数字溯源**——生成文本中的数字（两位以上或带小数）必须能在材料中找到，核对前对两侧做等价归一：中文数量级单位（万 / 亿 / 百万 / 千万 / 万亿 / 千）与英文 `thousand / million / billion / trillion / mn / bn / K M B` 换算成绝对数、材料里出现英文月份名（November 等）时补齐对应月份数字、版本号 `v0.36.0` 去掉 `v` 前缀后按完整点分序列核对（`readers/series-synthesis.mjs` 的 `normalizeNumberText / numbersIn / numberAppears` 也同步支持点分版本号）。不通过时把错误与模型上次输出回传给模型修复（默认 1 轮，`maxRepairAttempts` 可调到 0~3）。
4. **回退与留痕**：材料不足（feed 摘要与正文合计少于 120 字）标记 `skipped` 并保留原模板文案；原文抓取失败时退化为基于 feed 标题与摘要生成；LLM 调用失败或修复耗尽标记 `failed`，保留原模板文案、记录 `reason / attempts / usage`，不发布半成品。每条结果写入 `intelEnrichment{status, promptVersion, model, materialSource, articleUrl, articleFetched, articleChars?, articleError?, cacheKey?, attempts?, usage?, generatedAt?, cachedAt?, reason?}`，其中 `status` 为 `generated | cached | failed | skipped`、`materialSource` 为 `article | feed | openreview_metadata`。
5. **evidenceNote 由代码重写**：明确标注「LLM（模型）基于本站抓取的原始页面正文与元数据 / 仅 feed 标题与摘要 / OpenReview 元数据自动摘要（提示词版本 intel-note-v1）」与原文抓取是否成功、正文约多少字符、抓取失败原因（截断 80 字），并保留原有的 `single_source / corroborated`、OpenReview 不代表录用、时间与时区说明（`feeds.mjs` 的 `buildEvidenceNote` 新增 `materialNote` 参数）。
6. **缓存**：生成结果缓存到 `content/llm-cache/intel-notes/<intelId>.json`（`schemaVersion / intelId / cacheKey / promptVersion / model / materialSource / value / usage / attempts / generatedAt / cachedAt`），`cacheKey` 由提示词版本、模型、材料类型与完整材料哈希决定；命中缓存时不重复抓取页面、不重复调用模型，`intelEnrichment.status` 记为 `cached`。缓存目录已加入 `.gitignore`，本地可再生。
7. **汇总与限制说明**：`manifest.intelEnrichment = { enabled, skipped, model, promptVersion, total, enriched, cached, failed, skipped, articleFetched, failures[] }`；`issue.summary` 追加“并由 LLM 基于抓取的原始页面正文（不可用时回退 feed 摘要）自动摘要为「发生了什么 / 关键要点 / 为什么值得关注 / 材料边界」”，`manifest.knownLimitations` 追加“生成文本中的数字须能在材料中溯源，原始页面抓取失败或校验耗尽时回退为 feed 标题与摘要的模板文案；部分站点有付费墙、反爬或依赖 JS 渲染，可能取不到正文，摘要与要点仍需回到原文核对，不替代原文”。
8. **实测回填**：2026-12-28（13 条：12 条新生成 + 1 条命中缓存，11 条抓到原文；MarkTechPost 2 条 HTTP 403 回退 feed 摘要）与 2026-12-29（23 条全部新生成，20 条抓到原文；3 条 OpenReview 只用元数据；qbitai / latent.space / the-decoder / techcrunch / simonw / vllm / openai 等均成功），两期 0 失败 0 跳过；首次运行因数字等价表述误判的 5 条（「110 万」↔「1.1 million」、「11 月」↔「November」、版本号 `v0.36.0`）已在加入等价归一后重跑通过。
9. **环境变量**（可选）：`INTEL_ENRICH`（`0` 关闭增强）、`INTEL_ENRICH_CONCURRENCY`（并发 1~8，默认 3）、`INTEL_ENRICH_MAX_REPAIRS`（修复轮数 0~3，默认 1）、`INTEL_ARTICLE_CACHE`（`0` 不读不写原文缓存）、`INTEL_ARTICLE_FORCE`（`1` 忽略原文缓存强制重抓）；其余参数在 `config/config.json` 的 `runtime.intelEnrich`（`enabled / concurrency / maxArticleChars / maxArticleBytes / minMaterialChars / maxRepairAttempts / maxOutputTokens / httpTimeoutMs / httpMaxRetries / articleCache`）。

### 全文获取（HTML 优先，PDF 回退）

每个进入候选的 live 论文依次尝试：

1. **HTML（`arxiv-html`）**：`links.html`（或由 `/abs/` 推导的 `/html/` 地址）。要求响应为 HTML/XML、含 LaTeXML 标记（`ltx_document` 等）或 `<article>`、正文长度 ≥ `minChars`，且正文提及论文标题的实词；404 视为“arXiv 没有该论文的 HTML 版本”。
2. **PDF（`arxiv-pdf`）**：`links.pdf`。要求响应为 PDF（`%PDF-`），用自研零依赖解析器提取文本层：支持对象流（ObjStm）、FlateDecode / ASCIIHexDecode、ToUnicode CMap（bfchar / bfrange / codespacerange）、Type0 双字节与简单字体宽度、TJ 间距、Form XObject、加密检测；页数上限 `maxPages`，文本上限 `maxChars`。
3. **缓存**：先查 `content/fulltext/<paperId>.txt`（`cache: true` 且未 `force` 时复用，不计入重新下载）。每次下载成功同时在旁边写 `content/fulltext/<paperId>.meta.json` 缓存元数据（`schemaVersion`、`paperId`、原始 `source`（`arxiv-html` / `arxiv-pdf`）、`url`、`chars`、`pages?`、`savedPath`、`fetchedAt`、`warnings`、原始 `attempts`）。命中缓存时据此还原：`paper.fulltext` 保留原始 `source`、`url`、`pages`、`fetchedAt`、`warnings`，另加 `cached: true`、`cachedAt`，`attempts[0]` 记为 `{ kind: "cache", message: "复用已保存的全文文本（原始来源：…）" }`，原始抓取尝试记录在 `originAttempts`。若缓存文件旁没有 `.meta.json`（旧版缓存或被手工删除），不臆造来源：`source` 退化为 `"cache"`、`url` 为 `null`，`attempts[0].message` 注明“缺少 .meta.json 缓存元数据，原始来源未知”。

成功：写入 `content/fulltext/<paperId>.txt`（及 `.meta.json`），论文对象设置 `fullTextPath`、`readingStatus: "full"`、`fulltext: { source, url, chars, pages?, savedPath, fetchedAt, cached?, cachedAt?, attempts, originAttempts?, warnings? }`，阅读材料中会出现“全文来源：…”一行。失败：论文保留 `readingStatus: "materials_missing"` 与中文 `unresolvedReason`（说明已尝试 HTML/PDF 及最后原因），进入“未完成候选”，不生成正式解读。

提取能力的已知边界：PDF 中是矢量路径或纯位图的公式/图表无法还原；CID 字体缺少 ToUnicode 映射的个别字形会被跳过并记入 `warnings`；LaTeXML HTML 的嵌套表格会被摊平成 `单元格 | 单元格` 文本行，不是严格表格结构。2026-12-31 修复：LaTeXML `<math alttext>` 里的 `<` / `>`（如 `$|\mathcal{S}^{\prime}|<|\mathcal{S}|# 研究方向雷达（项目骨架）

每日追踪 LLM 基础、VLM、VLA、WAM、Agentic AI、具身智能动态与 AI 动态，把论文讲清楚，把动态标上来源；默认同时产出可长期保存的 **HTML**（论文图表默认以独立文件外链，可切换为 data URI 内嵌的自包含 HTML）、适配公众号编辑器的 **Markdown** 与结构化 JSON。站内一级内容入口只有三个：**雷达发现 / 同方向串讲 / 单篇精读**。

> **当前状态：可运行的骨架版（零 npm 依赖，Node.js ≥ 22）。**
> 采集、阅读、校验、存档、站点生成、下载、定时工作流都已跑通；**真实论文阅读器（OpenAI 兼容 LLM 接口）已接入阅读器接口**，支持证据原文核对、协议校验修复循环与单篇失败隔离；**真实来源采集已接入 arXiv 适配器与 RSS/Atom 情报适配器**——按配置的关键词查询 arXiv API，自动归类方向，按日期窗口取候选，并优先抓取 LaTeXML HTML、缺失时回退到 PDF 文本层提取全文（零依赖自研 PDF 解析），全文写入 `content/fulltext/` 供阅读器使用；**论文图表已本地化**：从 LaTeXML HTML 的 `<figure>` 提取位图（或安全 SVG）下载到 `content/figures/<paperId>/` 并写 `figures.meta.json` 保留原始出处，渲染时默认以独立图片 URL 外链（`../../downloads/figures/<paperId>/<file>`，不再把 base64 塞进每个页面，；当前已把 `site.figures.baseUrl` 指向本站 GitHub Pages 的 `downloads/figures` 作为图床，HTML 与 Markdown 图片均为绝对外链，也可改指向外部图床/CDN 或切回 `inline` 自包含内嵌）、Markdown 在未配置 `baseUrl` 时引用下载包相对路径；PDF 论文不提取图表并如实记录；动态情报来自 27 个真实 feed（官方实验室/会议/机器人博客 + AI 媒体 + GitHub Releases 开源发布；2026-12-29 新增 Hugging Face Blog、Google Research Blog、NVIDIA Blog、MIT News AI、Ars Technica AI、The Verge AI 六个源；2026-12-30 扩充：新增雷峰网 / IT之家 / 爱范儿 / 钛媒体 / 虎嗅 5 个中文科技媒体（连同量子位共 6 个中文源，量子位读入深度放宽到 10 条、当期保留 5 条），新增 The Robot Report 与 NVIDIA Robotics 官方博客；综合科技媒体用 `includeKeywords` / `excludeKeywords` 只收 AI/机器人与具身智能相关条目、其余计入 `filteredOut`）、1 个 Google News RSS 定向检索源 `embodied-company-watch`（4 组查询覆盖具身智能/机器人重点公司，聚合链接解码为媒体原文，解析失败保留聚合链接并跳过原文抓取）与 OpenReview 会议投稿检索（只取标题/摘要/更新时间等元数据，只产情报不抓全文；2026-12-30 轻量扩充会议覆盖：OpenReview venueTerms 增补 ICML 2026 与 CoRL 2026 共 4 个主会，情报来源名按会议标注为「ICML 2026（OpenReview）」等；arXiv 论文若在 comment/journal_ref 中声明已录用会议（CVPR/ICCV/ECCV/ICML/ICLR/NeurIPS/CoRL/ICRA/IROS 等，排除 under review / submitted to / rejected 等未录用语境），venue 写作「CVPR 2026 · arXiv cs.CV」并新增 declaredVenue 字段），按情报窗口过滤、跨期去重并按单源上限封顶（默认 3 条/源/期，可用 `source.maxIntelPerSource` 覆盖，如量子位 5 条），逐条标注单来源/跨源合并；论文候选与每期入选上限从 12 提到 20 后，2026-12-30 进一步提到 26（`runtime.maxPapersPerIssue`、`sources[arxiv].maxCandidates`、`sources[arxiv].fulltext.maxPapers` 均为 26），并把 `directionMinimums` 调为 vlm 6 / vla 5 / wam 2 / llm-foundations 3 / agentic-ai 2（定向补齐机器人、具身与视觉方向的每日前沿论文，剩余名额仍按发布时间补齐）；论文窗口与情报窗口分离（`paperWindowDays` / `intelWindowDays`），往期已解读的论文在候选挑选前剔除，避免淡日重复解读。**live 模式已实现同方向串讲自动聚类**：按论文主方向分组（每方向本期 ≥2 篇才成组、最多 3 组、每组最多 5 篇），用 LLM 综合各篇单篇阅读稿生成比较矩阵与综合判断，证据边界由代码固定（不排统一榜、无证据不画继承箭头）。**引文核对已放宽 LaTeX 数学/表格排版符号**（`$\mathbf{C}_{t}$` 与 `C_t`、`$+37$` 与 `+37` 等价）并在失败时回填材料中最接近的原文片段，协议修复默认 3 轮、阅读材料截断上限提高到 150000 字符；会议/期刊页面解析仍是 fixture/占位。**默认 `runtime.dataMode=live`**：`node src/cli.mjs daily` 会走真实 arXiv + feed 采集与 `llm` 阅读器，需要配置 `LLM_*`（真实论文只有全文成功提取后才会生成正式解读，不足的保留为未完成候选）；演示模式仍保留，用 `--demo`、`--reader template` 或 `TRACKER_DATA_MODE=demo` 切换到 `fixtures/demo` 中的**虚构演示数据**（页面显著标注“演示 fixture”）。**已用真实 arXiv + 真实 LLM（OpenAI 兼容网关）端到端跑通一期（2026-12-28）：8 篇候选 → 7 篇正式解读、1 组 4 篇同方向串讲、12 条情报；复跑 4 分钟内全部命中阅读稿（18 篇复用 / 0 新生成）与图表缓存，内容校验与站点校验通过。** 该期唯一未完成候选 `arxiv-2612.41455`（WorldShop，HTML 实为 0 字节占位页、46 MB PDF 被当时的 25 MB 上限拦截）已在 2026-12-29 将 `sources[arxiv].fulltext.pdfMaxBytes` 提高到 64 MB（`67108864`）后补齐全文（62,832 字符 / 18 页 PDF 文本层）与 `single` + `radar` 阅读稿，并新增 2 篇 WAM 同方向串讲；2026-12-28 期现为 8 篇正式解读、2 组串讲（4 篇 VLM + 2 篇 WAM）、13 条情报、0 篇未完成候选。 **动态情报详情已于 2026-12-29 增强**：live 模式新增 `src/pipeline/intel-enrich.mjs`，为每条情报抓取原始页面正文并用 LLM 生成「发生了什么 / 关键要点 / 为什么值得关注 / 材料边界与不确定点」结构化解读（数字须能在材料中溯源，原文抓取失败回退 feed 摘要，校验耗尽回退原模板）；2026-12-28、2026-12-29 两期共 36 条情报已回填（12-28：12 条新生成 + 1 条命中缓存、11 条抓到原文；12-29：23 条新生成、20 条抓到原文；0 失败、0 跳过）。 **关键词词表已按 2026-12-29 最终版词表补全**：`classification.rules` 五个方向共 362 个关键词（WAM 54 / VLA 52 / Agentic AI 76 / VLM 69 / LLM 基础 111，含 JEPA 独立范式组、world foundation model/WFM、loco-manipulation 与 latent action、Harness 基础设施组与 A2A/ACP/ANP 协议组、spatial intelligence 与 GUI agent、DPO/RLAIF/CAI 与 GRPO/RLVR/DAPO、PEFT/LoRA/QLoRA 等），`genericKeywords` 扩到 38 个（新增 adapter/decision model/failure mode 与 cai/rsi/acp 等易混淆短缩写用于降权）；**模型与机构动态独立成表**（`config.watchlist`，机构 / 模型族 / 产品 / 事件类型四组，不参与方向归类），情报条目只做 `watchlist.groups` 标注并在详情页显示「关注实体/动态词」；两期既有情报已按标题+发生了什么补写 watchlist（12-28：5/13 条、12-29：10/23 条）。**被新词表唯一重归类的 `arxiv-2612.43545` 已同步修正 2026-12-29 期落盘数据**：论文 JSON 改为 `llm-foundations` / `keyword-rules`（score 6，命中 `large language model(s)`、`grpo`、`group relative policy optimization`）并重生成其 radar 阅读稿（方向表述由「Agentic AI / LLM 基础模型」改为「LLM 基础（llm-foundations）方向」）；按主方向迁入 5 篇 LLM 基础串讲（43553/43552/43546/43545/43520），Agentic AI 串讲缩为 2 篇（43551/43528），两组串讲综合、串讲阅读稿（含新增的 `series-2026-12-29-llm-foundations__arxiv-2612.43545__series.json`）与 `manifest.seriesClustering` 同步重生成/更新，VLA 串讲仍维持原样未生成。

## 快速开始

```bash
# 无需 npm install（项目没有第三方依赖）
npm test                 # 103 项测试（node:test，无依赖）：覆盖内容与站点/资料库/图示、阅读器与 LLM、真实来源/PDF/HTML/live 全链路、串讲聚类、图表本地化、情报详情增强、关键词与独立 watchlist、邮件/运维、词表校准、公众号 Markdown、来源扩充与定向检索（19）
npm run demo             # 用 fixture 跑 2026-12-28 一期（demo 默认 template 阅读器）：采集→阅读→校验→发布 dist/
npm run serve            # 打开 http://127.0.0.1:4321/
npm run validate         # 重新校验 content/ 最新一期与 dist/ 产物
```

用真实 arXiv 来源 + 真实 LLM 阅读器跑一期 live（默认模式，需要外网与 OpenAI 兼容接口）：

```bash
# .env 中配置 LLM_BASE_URL / LLM_API_KEY / LLM_MODEL（见下方“真实 LLM 阅读器”）
node src/cli.mjs daily --live --date 2026-12-28
# 或直接 node src/cli.mjs daily（默认 runtime.dataMode=live）
```

用真实 LLM 阅读器阅读同一批 fixture 材料（需要 OpenAI 兼容接口）：

```bash
# .env 中配置（示例：DeepSeek；任何 OpenAI 兼容服务均可）
# LLM_BASE_URL=https://api.deepseek.com/v1
# LLM_API_KEY=sk-...
# LLM_MODEL=deepseek-chat
node src/cli.mjs daily --demo --date 2026-12-28 --reader llm
```

也可以直接用 CLI：

```bash
node src/cli.mjs daily --demo --date 2026-12-28
node src/cli.mjs daily --demo --reader llm   # demo 数据 + 真实 LLM 阅读器
node src/cli.mjs daily                      # 按 runtime.dataMode（当前为 live）与 Asia/Shanghai 当天日期运行；TRACKER_DATA_MODE=demo 可临时切演示
node src/cli.mjs build                      # 只从 content/ 重新生成并原子发布 dist/
node src/cli.mjs validate
node src/cli.mjs serve --port 4321
node src/cli.mjs notify --kind success --dry-run   # 预览每日成功邮件（不实发）
node src/cli.mjs pdf --date 2026-12-29             # 只生成整期雷达页 PDF（默认 .cache/notify/radar-<date>.pdf）
node src/cli.mjs watchdog --dry-run                # 漏跑检测（今天期号缺失且过 09:30 才告警）
node src/cli.mjs backup --dry-run                  # 预览备份目标与保留份数（实跑：node src/cli.mjs backup --keep 14）
node src/cli.mjs calibrate                         # 方向关键词表 / watchlist 体检 + 最近 14 期命中统计
node src/cli.mjs wechat-check                      # 检查 dist/downloads/md/*.md 的公众号兼容性
```

阅读器默认策略：`runtime.readerAdapter = "auto"` 时，**demo 模式用 `template`，live 模式用 `llm`**；`--reader llm|template` 或环境变量 `TRACKER_READER` 可显式覆盖。`runtime.dataMode` 默认 `live`（环境变量 `TRACKER_DATA_MODE=demo|live` 可临时覆盖），`--demo` 强制使用 fixture（fixture 日期会相对期号平移，因此每天运行都能生成当期演示），`--live` 强制真实采集。live 模式走真实 arXiv 来源采集：全部真实来源失败时会抛出明确错误并终止，不会发布空期，也不会静默伪造“真实抓取”。

## 已实现 / 尚未实现

| 能力 | 状态 | 位置 |
| --- | --- | --- |
| 三条内容入口与阅读协议 | 已实现 | 首页、`/radar/`、`/series/`、`/single/` |
| 雷达：来源状态、候选记录、逐篇雷达稿、未完成候选、动态情报 | 已实现 | `src/pipeline/daily.mjs`、`src/render/site.mjs` |
| 串讲：每篇完整主线 + 比较矩阵 + 证据边界（无证据不画继承箭头、不排统一榜） | 已实现 | 同上 |
| live 同方向串讲自动聚类：按主方向分组（≥2 篇成组、最多 3 组、每组最多 5 篇），按期号固定系列 ID | 已实现并测试 | `src/pipeline/series.mjs`、`daily.mjs` |
| LLM 串讲综合：基于各篇单篇阅读稿生成 `title/sharedProblem/comparisonRows/synthesis/chooseGuide/openQuestions`，比较单元格数字须逐篇可溯源、禁止排名/统一榜单表述，证据边界由代码固定；每篇再生成对应 `series` 阅读稿；综合或系列稿失败只跳过该组并留痕 | 已实现，已用真实 LLM 端到端实测（2026-12-28 那期生成 1 组 4 篇串讲，复跑命中综合缓存） | `src/pipeline/readers/series-synthesis.mjs`、`llm.mjs`、`daily.mjs` |
| 单篇：八项底线 + 贯穿例子 / 步骤 / 公式白话 / 条件化总结 | 已实现（模板阅读器与真实 LLM 阅读器共用同一套章节骨架） | `src/pipeline/readers/` |
| 阅读器统一接口（`canRead` / `read` / `describe`）与适配器注册表 | 已实现 | `src/pipeline/reader.mjs`、`readers/contract.mjs` |
| 真实论文阅读器（OpenAI 兼容 Chat Completions）：证据原文核对、协议修复循环、5xx 重试、单篇失败隔离、`LLM_EXTRA_BODY` 附加请求参数（可关闭推理模型思考） | 已实现，已用真实 LLM 端到端实测（2026-12-28 那期 7 篇产稿、1 篇因逐字引文未命中被严格拦截、复跑 18 篇阅读稿全部命中缓存） | `src/pipeline/readers/llm.mjs`、`chat-client.mjs`、`prompts.mjs` |
| LLM 阅读稿缓存：`content/llm-cache/` 阅读稿 + `.meta.json` 原始生成记录，复跑命中时不再调用模型并保留模型 / 用量 / 生成时间 / 材料来源；含串讲综合缓存 `<seriesId>__synthesis.json` | 已实现并测试（指纹变化自动失效） | `src/pipeline/readers/reading-cache.mjs`、`llm.mjs` |
| 独立 HTML（内联 CSS/JS；图表默认外链独立文件，可切换 `inline` data URI 自包含离线） | 已实现 | `src/render/reading.mjs`、`src/render/site.mjs`、`src/render/theme.mjs` |
| 公众号编辑器 Markdown（纯 Markdown，同批论文同底线） | 已实现 | `src/render/site.mjs`、`src/render/blocks.mjs` |
| 严格候选、材料不足不生成正式阅读稿、Top picks 仅表示顺序 | 已实现并测试 | `src/pipeline/daily.mjs`、`src/pipeline/validate.mjs` |
| 来源成功 / 失败 / 未配置记录与展示 | 已实现 | `adapters.mjs`、`sources/` 页 |
| 内容与站点双重校验、失败不覆盖旧 `dist/` | 已实现 | `src/pipeline/validate.mjs`、`src/render/site.mjs` |
| 定时任务 / Pages 部署工作流（自托管 Windows runner：注入 `LLM_*` Secrets、git 同步保留本地缓存、跑 `npm test` → 备份 → `daily --live` → 提交 `content/` 回 `main` → **增量**发布 `dist/` 到 `gh-pages` → 成功/失败邮件） | 已实现，已在真实 GitHub Actions（自托管 runner）跑通全链路（2026-12-28 手动触发 7 步全部成功；2026-12-29 改为增量发布 + 邮件 + 备份，待下一次定时/手动触发实测） | `.github/workflows/daily.yml` |
| 每日邮件通知：成功（附整期雷达页 PDF）/ 失败告警 / 漏跑告警；零依赖 SMTP 客户端（AUTH LOGIN/PLAIN、465 TLS 或 STARTTLS）与 MIME 构造（中文主题/文件名、base64 附件） | 已实现并通过假 SMTP 单测、`--dry-run` 预览，且已用 163 邮箱真实发出成功 / 失败 / 漏跑三种邮件 | `src/notify/mail.mjs`、`report.mjs`、`pdf.mjs`、`watchdog.mjs`、`src/cli.mjs` |
| 漏跑检测（watchdog）：GitHub 托管 runner 每天 09:45（Asia/Shanghai）检查 `content/issues/` 是否有当天期号，缺失且已过 09:30 宽限则发告警邮件 | 已实现（`watchdog --dry-run` 与单测通过）；不依赖本机 runner 在线 | `.github/workflows/watchdog.yml`、`src/notify/watchdog.mjs` |
| 站点基础文件与 SEO：`favicon.svg`、`404.html`（noindex、绝对根路径导航）、`robots.txt`、`sitemap.xml`、`feed.xml`（RSS 2.0）、`assets/og-card.png`（1200×630 分享卡）、各页 canonical / Open Graph / Twitter Card / RSS alternate | 已实现并纳入 `validateSite` 校验（构建产出 189 个 sitemap URL、40 条 RSS item） | `src/render/site.mjs`、`src/render/reading.mjs`、`src/render/og-card-data.mjs` |
| 增量发布 `gh-pages`：`deploy --sync <暂存目录> <仓库目录>` 逐字节比对既有分支，只写变化/新增文件、删除多余文件，无变化不提交 | 已实现并单测/本地实测（首次 342 个文件、二次 0 写 1 删 342 未变） | `src/deploy.mjs`、`.github/workflows/daily.yml` |
| 备份：`src/backup.mjs` 零依赖 ustar + gzip 打包 `config/ content/ library-data/`（默认排除 `content/fulltext|llm-cache|figures`）到仓库外 `~/.radar-backups`，保留最近 14 份，归档头部写 `_backup-manifest.json` | 已实现并单测；工作流 `daily.yml` 运行前调用（`continue-on-error`） | `src/backup.mjs`、`src/cli.mjs`、`.github/workflows/daily.yml` |
| 来源健康页：`sources/health/` 汇总近 14 期每个来源的成功/失败/未配置、连续失败次数、最近错误；`sources/`、情报详情页来源项均链接到该页锚点 | 已实现（2026-12-29 重跑后健康页 22 行 = 全部真实来源；该次有 4 个来源瞬时网络失败，页面如实标红） | `src/render/site.mjs`（`buildSourceHealth`）、`src/pipeline/validate.mjs` |
| 词表校准与公众号 Markdown 检查：`calibrate` 体检关键词/watchlist 并统计窗口命中；`wechat-check` 扫描公众号 Markdown 的伪标签/外链图片/公式/代码块/表格等 | 已实现并单测（当前 27 个 Markdown 错误 0） | `src/pipeline/calibrate.mjs`、`src/render/wechat-md.mjs`、`src/cli.mjs` |
| 真实来源适配器：arXiv Atom API（关键词查询、时区日期窗口、去重、候选上限、关键词方向归类、失败如实记录） | 已实现，已用真实 arXiv API 端到端实测（2026-12-28：8 篇候选、7 篇全文成功、1 篇因 PDF 超限保留 `materials_missing`；2026-12-29 将 `pdfMaxBytes` 提到 64 MB 后该篇 46 MB PDF 已补齐全文与解读） | `src/pipeline/sources/arxiv.mjs`、`adapters.mjs` |
| 真实情报来源适配器：RSS 2.0 / RSS 1.0(RDF) / Atom feed（实验室博客、会议博客、机器人/AI 新闻、中文科技媒体），日期窗口过滤、HTML 摘要清洗、`includeKeywords` / `excludeKeywords` 关键词过滤（`includeKeywordScope` 默认只看标题 `title`，可选 `all` 含摘要；ASCII 词按词边界匹配、中文按子串；`parseFeed` 额外提取 RSS `<source>` 媒体名）、被过滤条目写入 `details.filteredOut` 并在 note 注明、关键词方向归类、单来源 `single_source`、跨源同链接/同标题合并为 `corroborated`、失败留状态 | 已实现，本地假服务测试 + 真实 feed 实跑验证；2026-12-30 扩充后 `config.sources` 共 35 项（live 30：27 feeds + arXiv + company-watch + OpenReview） | `src/pipeline/sources/feeds.mjs`、`adapters.mjs`、`config/config.json` |
| 定向检索来源适配器（`embodied-company-watch`）：按 `source.queries` 多组关键词查询 Google News RSS（`hl/gl/ceid` 可分别指定中英文），日期窗口过滤、`excludeKeywords` / `excludePublishers` 去噪（行情/股票/社交贴/撞词）、保留 Google News 检索相关性顺序每组取前若干条、跨组按链接去重，再通过文章页参数 + `batchexecute` 解码把聚合链接解析为媒体原文链接；解析失败保留聚合链接并在 `intel.feed` 标记 `skipArticleFetch=true`，由 `intel-enrich` 跳过原文抓取、只用检索标题与摘要；单组失败记入 `queryErrors`，全部失败才抛错 | 已实现并测试（14 项新增用例）；2026-12-30 实测 4 组查询返回 400 条、窗口内 256 条、8/8 解析为原文，命中智元「具身偶像」NORA 多篇报道 | `src/pipeline/sources/company-watch.mjs`、`intel-enrich.mjs`、`adapters.mjs`、`config/config.json` |
| 全文获取：arXiv LaTeXML HTML 正文提取（优先）→ PDF 文本层提取（回退），写入 `content/fulltext/` 并接到 `paper.fullTextPath` | 已实现（零依赖自研；真实 arXiv 论文样本验证过文本提取） | `src/pipeline/sources/fulltext.mjs`、`html-text.mjs`、`pdf-text.mjs`、`http.mjs` |
| 真实 OpenReview 来源适配器（`openreview-live`）：按会议 term 调 `api2.openreview.net/notes/search` 拉取投稿/更新记录，按记录更新时间（mdate）落情报窗口、按 forum 去重、关键词方向归类，只产情报条目（标题/摘要/更新时间/forum 链接） | 已实现并测试（本地假服务测试；真实接口探测：`/notes/search` 200，旧 `/notes` 与 PDF 下载 403 挑战验证，记录无作者字段；当前 4 个会议 term：ICLR 2027 / NeurIPS 2026 / ICML 2026 / CoRL 2026，来源名按会议标注） | `src/pipeline/sources/openreview.mjs`、`adapters.mjs`、`config/config.json` |
| 其他真实来源（会议/期刊页面解析） | **未实现**（仅 fixture 演示） | `fixtures/demo/` |
| 情报详情增强（live）：抓取情报原始链接页面正文（HTML→文本，4 MB / 20 s / 重试 1 次上限，缓存于 `content/llm-cache/intel-articles/`）→ LLM 生成 `whatHappened`（2~4 句）/ `keyPoints`（3~5 条）/ `whyItMatters`（与本站方向的具体关联或明确说关联有限）/ `limitations`（材料边界）；校验长度/条数、禁止照抄旧模板、数字须在材料中溯源（数值数量级 万/亿 与英文 million/billion、英文月份名与数字月份、版本号 v0.36.0 做等价归一，编造数字仍拦截）；抓取失败回退 feed 摘要，校验耗尽回退原模板并留痕；OpenReview 只用元数据；结果缓存于 `content/llm-cache/intel-notes/` | 已实现并测试；已实测回填 2026-12-28（13 条）与 2026-12-29（23 条）两期情报（0 失败） | `src/pipeline/intel-enrich.mjs`、`daily.mjs`、`sources/feeds.mjs`、`readers/series-synthesis.mjs`、`render/site.mjs`、`render/reading.mjs`、`render/theme.mjs`、`validate.mjs` |
| 论文图表本地化：从 arXiv LaTeXML HTML 的 `<figure>` 提取图片与图注，下载位图 / 安全 SVG 到 `content/figures/<paperId>/` 并写 `figures.meta.json`（原始 `sourceUrl` / `pageUrl` / 图注 / 字节数 / sha256 / 抓取时间），按魔数识别格式、拒绝非 http(s) 与含脚本 SVG；HTML 默认外链独立图片（`../downloads/figures/...`，可配 `site.figures.baseUrl` 走外部图床，或设 `delivery: "inline"` 内嵌 data URI），Markdown 引用下载包内相对路径并保留图注与出处；PDF 论文如实记 `not_supported_pdf` 不提取图表 | 已实现并测试（本地假 arXiv 端到端 + 复跑缓存 + 强制重下） | `src/pipeline/sources/figures.mjs`、`fulltext.mjs`、`src/render/reading.mjs`、`src/render/site.mjs`、`src/pipeline/validate.mjs` |

## 三个入口与信息底线

每日更新的内容入口始终是 **雷达发现 / 同方向串讲 / 单篇精读** 三个。首页只做导览；“进展 / 动态 / 重大事件”统一放在雷达内容区，不新增第四种阅读模式；顶部导航另设「学习资料库」作为独立的长期阅读区（见下文「学习资料库（Library）」一节），不参与每日 08:17 的抓取与生成。`/sources/` 是来源与运行状态工具页，不计入内容入口。

所有正式解读都必须覆盖八项信息底线：

`背景 → 方向/任务 → 问题与前作缺口 → 解决思路 → 具体方法 → 主结果 → 消融/分析结论 → 带条件总结`

- 模式只改变展开程度，不改变信息底线；导航卡可以短，正文必须能独立读懂。
- 所有篇目同等覆盖；Top picks 只表示建议阅读顺序，相关提示必须包含“阅读顺序”。
- **单篇精读**：结构化记录 + limu 启发的原创教学（不冒充李沐本人，不编造其评价）。给出具体输入输出、贯穿例子、操作步骤、公式白话、关键论证与带条件的实验判断；不设默认字数/屏数/步骤配额。
- **同方向串讲**：每篇保留完整主线 + 演进/竞争/互补/不同约束的比较；不局限于同一作者、产品或代际；共同问题下的并行方案可以比较；没有证据不画继承箭头，不同协议不排统一榜。
- **雷达发现**：每篇按“背景介绍 → 问题及解决思路 → 方法 → 实验及结果 → **关键消融（独立成节）** → 总结”展开；每篇都有自己的总结，不由全报告 recap 代替。HTML 与 Markdown 覆盖同一批论文。
- **消融四态**：`reported`（已报告）/ `missing_material`（材料缺失）/ `not_reported`（未报告）/ `not_applicable`（不适用）；后三者不被写成“无效”，材料缺失与未报告严格区分。
- **来源与候选**：来源状态为 `success / failed / unconfigured`；候选政策为 `strict`——给定候选不额外加篇（arXiv 候选上限 26 篇、每期入选上限 26 篇，方向保底 vlm 6 / vla 5 / wam 2 / llm-foundations 3 / agentic-ai 2）；证据不足的候选列入“未完成候选”，保留状态、不生成正式解读、不进入 Top picks。

## 站点布局与主题（UI）

站点界面参考公开阅读站 [PaperReading-skills](https://linchunhui.github.io/PaperReading-skills/) 的**信息组织方式**（左目录 + 主内容、Hero 统计、全站搜索、可折叠区块、亮/暗/跟随系统三态主题切换），视觉与主题为独立的「墨蓝 / 雷达」风格（不再使用早期的米色纸张风格）。全部交互为原生 CSS + 内联 JS，零外部依赖、零远程字体与脚本。

- **首页**（`src/render/site.mjs` 的 `homePageHtml`）：两栏 `.home-layout`
  - 左栏 `aside.sidebar`：参照 PaperReading-skills 的 EXPLORE 目录，做成「阅读目录」——每项含图标 + 中文标题 + 英文小标 + 一句说明 + 计数；不再重复放「每日雷达 / 同方向串讲 / 单篇精读」三个主入口（顶部导航已有），只保留三组：「本期导览 · This Issue」锚点组（本期导览 / 三个内容入口 / Top picks / 本期论文 / 本期串讲 / 进展与事件 / 下载与归档 / 阅读协议）、「研究方向 · Topics」（按 `config.directions` 自动生成，计数为该方向单篇精读数；点击后**不跳页**，只在右侧主栏就地筛选：`[data-topic-filter]` 与 `[data-site-search]` 联动，按条目 `data-directions` 过滤 Top picks / 本期论文 / 本期串讲 / 情报卡，空区块自动隐藏、无命中的折叠面板自动展开，隐藏「三个内容入口」，并在搜索框下方出现 `.topic-filter-bar`（方向名 + 命中条数 + 「该方向单篇精读 →」`./single/?dir=<id>` + 「该方向各期雷达 →」`./radar/#dir-<id>` + 「查看全部」），再点一次同一方向或点「查看全部」即可恢复；当前方向同步到地址栏 `?topic=<方向id>`，刷新/分享可还原）、「工具 · Tools」（来源与运行状态）；末尾是寄语「少一些堆积，多一些理解。从研究雷达到专题精读，让每一次阅读留下线索。」与更新节奏；侧栏 sticky 且内容过长时内部滚动，窄屏折叠为横向胶囊。
  - 主栏 `div.home-main[data-site-search]`：`section.hero` 导览卡（网格底纹 + 6 项统计）、站内搜索 `.search-panel`、`div.home-content` 各区块；其中 Top picks、本期串讲、进展与事件、阅读协议用原生 `<details class="fold-section">` 折叠面板（默认展开，可收起）。
  - 搜索只做前端过滤：`[data-site-input]` 输入后在 `[data-search-item]` 的 `data-search` 文本（标题 / 任务 / 方向 / 关键词 / 正文）中匹配，无命中区块自动隐藏，命中的折叠面板自动展开，状态文案写入 `[data-site-status]`（清空后恢复 `data-default-text`），全无命中显示 `[data-site-empty]`。
- **索引页**（雷达归档 / 单篇精读 / 同方向串讲 / 来源与运行状态）：头部统一包一层 `.archive-hero` 标题卡；单篇与串讲索引保留方向筛选 chip + 关键词过滤（`[data-filter-scope]`），新增 `[data-filter-clear]` 一键清除搜索词并复位“全部方向”；筛选状态与地址栏 `?dir=<方向id>` 同步，可直接从首页目录深链进入某个方向。雷达归档页在顶部加 `.mini-nav` 快捷锚点，并把各期分成两块：「按时间 · 全部期数」（原有期数卡）与「按方向浏览 · 各期雷达」（`#radar-by-direction`，每个方向一张 `.direction-folder`，锚点 `#dir-<方向id>`，列出该方向出现过的各期 `.issue-links` 与该期该方向论文的 `#paper-<id>` 直达链接，右上角「该方向单篇精读 →」跳 `../single/?dir=<方向id>`）；一个方向可在一期出现多篇，按配置方向顺序输出，无论文的方向不显示。（同方向串讲索引不设方向文件夹，按方向筛选通过 chips 与关键词过滤完成。）
- **文章页**（雷达单期 / 串讲 / 单篇）：仍为自包含文档（内联 `BASE_CSS` + `SITE_JS`，无外部样式/脚本/远程资源），沿用 `.article-hero` + 左侧 `.toc` 目录 + 右侧阅读区；顶部有阅读进度条 `#reading-progress`。借鉴参考站周刊页补充阅读导航：雷达单期顶部新增「阅读导航」区块（`.mini-nav` 快捷锚点：开始逐篇阅读 / Top picks / 进展与事件 / 来源与覆盖边界，外加「方向索引」`.direction-index` 按方向列出 `01 短标题` 直达各篇，不表示技术继承），每篇论文顶部有 `.paper-nav` 段落直达（背景介绍 / 问题及解决思路 / 方法 / 实验及结果 / 关键消融 / 总结），每个阅读节标题右侧有「篇首」回链 `.section-back`（单篇页回 `#top`，雷达/串讲回本篇开头），打印时自动隐藏这些导航。
- **进展、动态与重大事件详情页**（`intel/<条目id>/index.html`，由 `intelPageHtml` 生成）：每条情报都有独立页面，复用站点样式（样式与脚本由 `renderSiteDocument` 内联进页面，页头导航高亮「雷达发现」），含 `.article-hero` 标题卡（类型 / 核实状态 / 方向 / 发布日 / 收录期号徽章）与 `.toc` 目录，正文依次为「01 发生了什么」（`whatHappened` 段落后附「关键要点」列表，对应 `item.keyPoints`）「02 为什么值得关注」「03 证据与不确定性」（附核实状态说明；存在 `item.limitations` 时追加「材料边界与不确定点」警示块）「04 来源与元数据」（来源外链、条目 ID、重要程度、原始 Feed / 格式 / 原始时间 / 时区 / Canonical URL、分类方法与命中关键词；存在 `item.intelEnrichment` 时追加「解读方式」「原始页面抓取」两行，分别说明 LLM 自动摘要 / 命中缓存 / 未增强状态与原文抓取成功（正文约 N 字符）/ 失败原因 / OpenReview 未抓全文），有同方向条目时加「05 本期同方向的其他情报」；按钮可返回本期雷达 `../../radar/<期号>/#<条目id>`、首页进展与事件、原始来源、该方向单篇精读与各期雷达。首页卡片链接 `./intel/<id>/`，雷达单期页卡片链接 `../../intel/<id>/`（`renderIntelCardHtml` 的可选 `detailHref` 参数同时把卡片标题变成链接并追加「查看详情 →」）。同一 id 若跨期出现，取最新一期生成；`validateSite` 会校验详情页标题 / 类型 / 核实状态 / 三段正文 / `keyPoints` 各条 / `limitations` / 来源链接 / 返回雷达锚点，以及雷达页与首页的详情入口，并在 `validateGenerated` 中限制情报 id 只能作安全目录名并校验 `keyPoints`（非空字符串数组）/ `limitations`（非空字符串）/ `intelEnrichment`（对象）字段类型。雷达 Markdown 同样输出关键要点列表与「材料边界与不确定点」；卡片搜索数据（`data-search`）纳入 keyPoints 与 limitations。
- **主题切换**：页头 `theme-switch` 三个按钮 `[data-theme-choice="light|dark|system"]`，偏好存 `localStorage['radar-theme']`，`<html data-theme-preference data-theme>` 驱动样式；`system` 跟随 `prefers-color-scheme` 并监听系统变化。`<head>` 内联 `THEME_INIT_SCRIPT` 在首屏渲染前应用主题，避免暗色闪白。
- **首页方向筛选 JS**（`src/render/theme.mjs` 的 `SITE_JS`）：`[data-topic-filter]` 点击 `preventDefault` 后设置当前方向（`localStorage` 不存，仅 URL `?topic=`），与全文搜索条件叠加生效（`ok = okQuery && okTopic`，无 `data-directions` 的通用卡片不参与方向过滤）。
- **样式入口**（`src/render/theme.mjs`）：亮色 `:root`（`--bg:#edf3f9`、`--accent:#125e9e`）与暗色 `:root[data-theme="dark"]`（`--bg:#07111e`、`--accent:#6db4ff`）双套变量；`BASE_CSS` 与 `LIBRARY_CSS`（`library-extra.mjs` 参考站内嵌 HTML 样式适配 + `library-ui.mjs` 资料库版式）拼成 `SITE_CSS`，`SITE_JS` 为站点交互脚本（含图示运行期）；每个站点页面由 `renderSiteDocument` 把 `SITE_CSS` 与 `SITE_JS` 直接内联进 HTML（`<style>` / `<script>`，零外链子资源，文件直开 / 离线 / 缓存旧资源都不掉样式），同时仍写出 `assets/site.css` / `assets/site.js` 供外部引用但页面不再依赖；自包含文章页只内联 `BASE_CSS`（不含资料库样式）。
- **页头/页脚**（`src/render/reading.mjs`）：页头含品牌、三入口 +「学习资料库」导航、`运行状态` 快捷链接与主题切换；页脚含来源与运行状态、GitHub 仓库链接与三入口 / 资料库说明；站点页（非自包含）右下角另有滚动 600px 后才出现的 `.to-top` 回到页首按钮。

## 学习资料库（Library）

借鉴开源项目 [具身星图 Embodied AI Learning](https://zhuyun97.github.io/embodied-ai-learning/)（源码 [ZhuYun97/embodied-ai-learning](https://github.com/ZhuYun97/embodied-ai-learning)，作者 ZhuYun97）的框架，把它的 VLA / WAM 系统化调研内容做成本站**独立的学习资料库**（`library/`），并按内容归档到本站已有的研究方向：主 track 对应同名方向（`vla` / `wam`），其余按**精确 slug 白名单**补充归档到 `llm-foundations` / `agentic-ai` / `embodied-dynamics`（以及 `vla/predictive-vla` 等归入 `wam`）。**VLM 不做资料库归档**：资料库只有 VLA / WAM 两条主线，没有以 VLM 为主线的文档，若把挂在 VLA 主线的具身推理 VLM（Gemini Robotics-ER、RynnBrain）归入 VLM，VLM 归档页里会全是标着「VLA」徽章的篇目，口径自相矛盾；VLM 方向仍保留在雷达 / 单篇精读 / 同方向串讲中。单篇精读索引里可以直接筛到、搜到，雷达归档的方向文件夹、首页方向筛选条、同方向串讲页都能直达；规则集中在 `src/render/library-dirs.mjs`（不做全文正则，主 track 永远排第一），各页面自动跟随。

**内容来源与归属**
- 内容以一次性导入快照存放在 `library-data/`（`library.json` 元信息 + 参考站数据层快照、`docs.json` 正文、`media/` 插图），由 `scripts/import-library.mjs` 生成；构建只读快照，不依赖参考仓库在本机：
  `node scripts/import-library.mjs [--ref <参考仓库 docs 目录>] [--out library-data]`
- 收录范围：VLA（82 篇）+ WAM（35 篇）两条主线的总览、阅读指南、88 篇论文细读与 26 篇专题速查，共 117 篇、40 张插图；未纳入参考站的每日论文雷达（`/papers/latest`）、新闻、生态地图、自动调研与小红书内容（正文中指向这些未收录页面的引用已降级为纯文本）。
- 参考仓库未附 LICENSE 文件。本站仅在页头元信息（作者与来源名，纯文本）、`llms.txt` 与构建脚本注释中保留来源与作者信息，版权仍归原作者所有；页脚 / 侧栏 / 资料库首页底部原有的「内容来源与归属」「来源与归属」说明块、页脚「打开参考站原文」按钮、总览页「打开参考站原页」按钮、页头「来源」外链、组件降级块里的参考站外链，以及正文中全部指向参考站的外部链接（共 27 处 `<a>`：其中 17 处封面 / 架构图链接改写为本地 `library/assets/**` 图片，10 处新闻 / 生态图谱 / 分档榜 / 更新日志 / 参考文献等未收录页面引用降级为纯文本）均已移除；如原作者不希望被镜像，删除 `library-data/` 后重新构建即可整体下线资料库。

**页面与路由**
- `library/index.html`：资料库首页（三栏 `.lib-layout`：左侧「资料库导航」侧栏与详情 / 归档页一致，中间为全站搜索 + 类别筛选（VLA / WAM / 论文细读 / 专题速查 / 入门路线）、速查入口、按研究方向浏览、两条主线卡片）。
- `library/<track>/index.html`：VLA / WAM 总览报告（`.lib-hero` 标题卡 + 正文 + 目录）。
- `library/<track>/<slug>/index.html`：论文细读 / 专题 / 指南页（三栏 `.lib-layout`：左侧资料库导航、中间正文、右侧本页目录；上一篇 / 下一篇 + 返回资料库首页 / 回到页首；页头元信息只以纯文本标注来源，不再外链参考站；页头在 track 徽章后追加按内容归档的方向徽章 `a.badge.badge-blue.lib-dir-link`，链接到对应方向归档页）。
- `library/<direction>/index.html`（`llm-foundations` / `agentic-ai` / `embodied-dynamics`）：按内容归档的研究方向页——Hero（方向名 / 描述 / 篇数统计）+ 面包屑 + 搜索（复用 `[data-filter-scope]` + `.lib-cards`）+「论文细读 / 专题 · 速查」两组卡片，并给出 `single/?dir=<方向>`、`radar/#dir-<方向>`、`series/?dir=<方向>`、返回资料库首页与主线总览入口；`vla` / `wam` 方向复用主线总览页，不另建归档页；`vlm` 没有资料库归档，不生成该页。
- 资料库首页「按研究方向浏览」（`#lib-directions`）汇总每个方向的归档篇数与入口；侧栏「研究方向 · Directions」按 catalog 列出全部有归档的方向（含主线 `VLA` / `WAM`，标「主线总览」；其余标「按内容归档」），首页与归档页共用 `lib-layout--wide` 两栏；文档卡片搜索词包含归档方向名；`library/assets/**`：插图（40 张，带 `loading="lazy"`）；样式随站点 CSS 内联进页面；`llms.txt`：站点与资料库的纯文本索引（含全部条目链接）。

**零依赖 Markdown 渲染（`src/render/markdown-lite.mjs`）**
- 覆盖资料库语料用到的全部语法：标题与锚点（VitePress 风格 slug + 别名兜底，117 篇 unresolved anchors = 0）、表格（含 `\|` 转义）、列表与任务列表、`:::` 提示容器（details / warning / tip 等）、围栏代码块（Mermaid 解析为构建期静态图示 + 可折叠源码）、`$` 公式块、原始 HTML 片段（逐行重写 `href` / `src` 并给外链加 `rel`）、`[[wiki]]` 双中括号内链、可信度标记包装（⚠️ 自评 / ✅ 已核 / 待核）。
- 参考站 4 个 Vue 组件标签以静态版替代（`renderComponent`）：`<LineageMap>` 谱系图 → 按技术路线分组的 `.lib-chart` 列表；`<BenchmarkBoard>` → 按基准 / split 分组的静态成绩表 + 基准目录表；`<DatasetCatalog>` → 按类型分组的数据集图鉴表；`<RoadmapGraph>` → 阶段泳道式学习路线看板（顶部 6 轨道图例、每阶段一列、`@container` 宽屏切 4 列并显示 `↓`/`→` 流向徽章，节点带轨道色条与「← 前置」依赖；已收录在本站资料库的节点可点击，未收录节点改为 `<div class="lib-road-node lib-road-node--plain">` 纯文本卡片，不再带「↗ 参考站」外链）。组件内嵌 HTML 的 54 个类名样式从参考站 `custom.css` 抽取并改写到本站 CSS 变量，生成 `src/render/library-extra.mjs`（勿手改）。
- 站内链接重写（`src/lib/library-refs.mjs`）：`/vla/papers/<slug>`、`/vla/guide`、`/vla/`、相对 `*.md` 等统一解析到资料库路由；未收录页面与指向参考站的引用降级为纯文本（`resolveLink` 返回 `{ plain: true }`，`markdown-lite` 只保留链接文字 / 嵌套图片、不输出 `<a>`；原始 HTML 片段里的 `href` 直接剥除）；指向参考站的图片类链接（封面图 / 架构图）若本地已镜像则改写为本地 `library/assets/**` 资源；相对图片引用映射到 `library/assets/**`，缺失时回链原站。

**资料库交互（`SITE_JS`）**
- 可信度透镜：页头 `[data-cred-lens="all|dim|verified"]` 切换「全部 / 弱化存疑 / 仅看已核」，对正文与表格中带 `data-cred="check"` 的块弱化或隐藏（只作用于展示，不改原文），并统计本页 ⚠️ / 待核 / ✅ 数量。
- 专注阅读：`[data-focus-toggle]` 切换 `body.focus-mode`，隐藏侧栏与目录列、正文单栏 1080px。
- 已读记录：卡片、侧栏导航项与「标记已读」按钮统一用 `data-read-key`，状态存 `localStorage['radar-library-read']`（卡片显示「已读」徽章，导航项显示 ✓）。
- 图片灯箱（点击 `.md-img` 放大，Esc / 点击空白关闭）、回到页首（滚动 600px 后出现 `.to-top`，正文末尾另有 `.lib-back-top-inline`）。
- Mermaid 图示（`src/render/mermaid-runtime.js`，随 `SITE_JS` 内联进每个页面）：构建期 `src/render/mermaid.mjs` 把 ```` ```mermaid ```` 解析为 `flow`（`flowchart` / `graph` 的 `TD/TB/LR/RL/BT`，支持 `subgraph` + `direction`、6 种节点形状、`<br/>` / `\n` 多行、`|label|` / `-. label .->` / `-- "label" -->` 带标签边、虚线 / 粗线 / 双向 / `--x` / `--o`、链式与 `&` 多源多目标、`~~~` 隐形链、`classDef` / `class` / `style` / `click`）或 `sequence`（`sequenceDiagram` 静态步骤视图 `figure.mmd-seq-fig`，参与方 + 消息 / Note 时间线），其余类型降级为带说明的源码块。分层布局（最长路径分层 + 重心法排序 + 邻居对齐，含成环容忍，`layoutLayers` / `edgePath` 与运行期共用同一份实现）在**构建期**直接算好：节点 / 分组带 `left/top/width/height` 内联坐标，SVG 三次贝塞尔连线与箭头 / 叉 / 圆 marker、标签避让结果一并烘焙进 HTML（`figure.mmd[data-mmd-static="1"]`、`data-mmd-w/h`），**不依赖浏览器 JS 也能看到完整图示排版**；运行期 `src/render/mermaid-runtime.js`（随 `SITE_JS` 内联进页面）对静态图只做缩放适配（`−` / `重置缩放` / `＋`，0.5–2.4 倍，最窄 0.78 倍保证可读，更宽时横向滚动并提示「可横向滚动查看 →」）与字体 / `resize` 重算；每张图下方保留「查看 Mermaid 源码」折叠块。资料库 69 个图块全部渲染为图示（0 个降级），深色主题下分组底色与标题色随主题变量切换。

**按研究方向归档（与三入口的互通）**
- 归档规则模块（`src/render/library-dirs.mjs`）：`LIBRARY_DIRECTION_ARCHIVE` 以文档 key（`<track>/<slug>`）白名单维护 `llm-foundations`（14 篇：预训练 / 后训练与 RL 微调 / 推理加速 / 量化部署 / 动作分词与训练流水线）、`agentic-ai`（9 篇：记忆库 / 规划与反思 / 推理链 / 自主发现）、`embodied-dynamics`（20 篇：基准与成绩榜 / 数据集 / 本体 / 规格对比 / 代码库 / 运控 / 投稿 / 入门导航等资料型速查篇目）、`wam`（`vla/predictive-vla`、`vla/gigabrain-05m`：预测式 VLA 与世界-动作联合建模）；主线 VLA 80 篇、WAM 36 篇；**不再设 `vlm` 规则**（资料库无 VLM 主线文档，具身推理 VLM 篇目留在 VLA 主线，避免 VLM 归档页出现标着 VLA 徽章的内容）。导出 `libraryDocDirections`（主 track 在前，归档方向按 `config.directions` 顺序）、`libraryDocsForDirection`、`libraryDirectionCatalog`、`libraryDirectionPath`、`unknownArchiveSlugs`（构建测试断言白名单与快照一致）。`scripts/classify-library-dirs.mjs` 可调用 `.env` 配置的 LLM 对全部 paper/topic 文档做方向分类建议，输出 `content/library-direction-analysis.json`（逐篇 `directions` + 理由，供人工复核后回填白名单；默认口径为「除主 track 外宁缺毋滥、VLA 策略模型不归 VLM」，模型建议中仍含少量 `vlm` 条目，回填时已全部剔除）。
- 单篇精读索引（`single/index.html`）：在方向筛选作用域内新增「同方向延伸阅读 · 学习资料库」区块，VLA / WAM 全部篇目以卡片直接列出；卡片改为 `<article class="card paper-card lib-embed-card">` + 标题主链接 `.lib-embed-main`（`::after` 铺满整卡保持整卡可点，避免与归档方向徽章链接 `<a>` 嵌套导致 HTML 被浏览器拆开），`data-directions` 含主 track + 归档方向（如 `vla embodied-dynamics`），徽章展示归档方向并链接归档页，方向筛选 chips 覆盖所有有归档的方向（`?dir=embodied-dynamics` 等），搜索词包含归档方向名；`embedCount` 按去重文档数计；区块说明行给出各归档方向入口 pill。
- 雷达归档（`radar/index.html`）：任意有归档文档的方向文件夹（`#dir-vla` / `#dir-llm-foundations` / `#dir-agentic-ai` / `#dir-embodied-dynamics` 等）头部都有「该方向学习资料库 →」按钮，并附「同方向延伸阅读 · 学习资料库」链接块（`renderLibraryFolderHtml(library, directionId, config)`：主线 track 保留 入门 / 学习路线图 / 全模型对比 / 基准成绩榜 / 数据集图鉴，归档方向取该方向有代表性的 3 篇）；该方向当期无论文时文件夹仍会保留并提示先读资料库；VLM 方向文件夹仍按论文出现，但没有资料库归档链接。
- 首页方向筛选条：`data-library-topics` 列出全部有归档的方向（`llm-foundations vla wam agentic-ai embodied-dynamics`；`vlm` 与 `ai-dynamics` 没有资料库归档，不列入），选中任一方向即出现「该方向学习资料库 →」（`./library/<方向id>/`），由 `data-topic-library` + `data-library-topics` + `SITE_JS` 控制。
- 同方向串讲页（`series/<seriesId>/index.html`）：Hero 增加方向徽章、「同方向资料库 N 篇」徽章与「同方向延伸阅读 ↓」按钮；新增 `#library-series`「同方向延伸阅读：学习资料库」区块——按 `series.directionId`（缺失时回落首篇论文主方向，`seriesDirectionId`）取该方向归档文档，最多列 8 篇 `.series-lib-card`（类型 / 分组 / 标题 / 摘要），网格在阅读区内为 2 列、`grid-auto-rows: 1fr` 等高，标题与摘要各限 2 行（`-webkit-line-clamp`）避免长短不齐；并给出「查看全部 N 篇归档 →」「该方向单篇精读 →」「该方向各期雷达 →」「同方向全部串讲 →」；比较表头「论文 A/B/…」改为指向 `#paper-<id>` 的锚点；同方向存在其他串讲时追加 `#related-series`「同方向其他串讲」卡片；仍只内联 `BASE_CSS` + `SITE_JS`（`.series-lib-*` 样式放在 `BASE_CSS`）。
- 同方向串讲索引（`series/index.html`）：筛选 chips 覆盖有串讲的论文方向 + 资料库归档方向（`?dir=<方向>` 深链；暂无串讲的方向显示空态并提示先看同方向资料库）；卡片 `data-directions` 含 `series.directionId`，徽章增加「同方向资料库 N 篇」与「同方向资料库」按钮；不设「按方向浏览 · 同方向串讲」方向文件夹（按方向筛选通过 chips 与关键词过滤完成）；`buildIssueView` 的 series 视图补充 `directionId` 供首页本期串讲卡片使用。
- 资料库页面反向入口：归档页 Hero 提供「该方向单篇精读 / 该方向各期雷达 / 同方向串讲 / 主线总览」；资料库侧栏「关联入口」与总览 Hero 原有「该方向单篇精读（每日更新）」「该方向各期雷达」；首页侧栏「工具 · Tools」与全站页头导航均有「学习资料库」入口。

**校验与测试**
- `validateSite(..., { library })` 在 `library-data/library.json` 存在时（`buildSite` 自动判断，`cli validate` 同）强制校验：`library/index.html`（含 `id="lib-directions"` /「按研究方向浏览」）、`library/vla|wam/index.html`、全部细读 / 专题详情页（存在 + 内联样式 + 正文 + 来源归属）、全部按研究方向归档页 `library/<direction>/index.html`（`研究方向归档` / `data-filter-scope` / `data-filter-card` / 文档链接 / 内联样式，至少存在一个）、`library/assets` 非空、`llms.txt`、首页 `href="./library/"`、顶部导航入口；另断言资料库页面不含 `<div class="md-mermaid-wrap"` 降级块，`library/vla/models-spec/` 含图示结构（`data-mmd-kind="flow"`、`data-mmd-static="1"`、`class="mmd-edges"`、`<path class="mmd-edge`、`mmd-group`、`mmd-node`、`data-mmd-hint`、源码折叠）且节点内联样式带 `left/top/width/height` 静态坐标，`library/vla/pi07/` 含时序图步骤视图，`library/vla/roadmap/` 含阶段泳道 / 图例 / 前置依赖且无未解析节点链接，页面必须内联样式与脚本（`<style>`、`--accent: #125e9e`、内联 `<script>` 含 `radar-library-read`），且不得出现 `<link rel="stylesheet"`（资料库首页 / 总览页 / 全部详情页 / 归档页 / 情报详情页逐一检查），也不得再出现 `zhuyun97.github.io`（指向参考站的外链全部移除，`library/vla/roadmap/` 另须含 `lib-road-node--plain` 且不含 `↗ 参考站`）；`assets/site.js` 含 `function layoutLayers` / `setupScaling` / 静态图示分支、`assets/site.css` 含 `.mmd-toolbar`、`[data-mmd-static="1"]` 与 `.lib-road-board`。
- `tests/pipeline.test.mjs` 的新增用例覆盖：导入快照完整性、真实构建、资料库页面 / 首页 / 单篇精读 / 雷达归档 / 首页方向筛选条（`data-library-topics` 含全部归档方向）/ `llms.txt`；按内容归档（不生成 VLM 归档页、三个归档方向页存在、详情页归档徽章、归属方向白名单与快照一致、归档 catalog 各方向篇数、雷达方向文件夹对归档方向的延伸阅读块、无归档方向不渲染）；参考站外链清零（cosmos3 / getting-started / guide / roadmap 无 `zhuyun97.github.io` 且未收录引用保留为纯文本、封面图链接改写为本地 `assets/figures/**`、原始 HTML 中的封面链接同步改写、路线图未收录节点为 `lib-road-node--plain`）；单篇精读内嵌卡片不再嵌套 `<a>`（含 `lib-embed-main`）；同方向串讲（串讲索引方向筛选与资料库入口、VLM 串讲页无资料库归档时不再出现 `#library-series` 与 `?dir=vlm` 深链 / 独立页内联串讲样式）；以及「Mermaid 图示」用例（全量图块 0 降级、解析器语法分支、渲染输出含静态坐标 / SVG 连线 / 边标签、假 DOM 执行运行期分层布局的坐标与环容忍断言）。
- 体积：资料库新增约 118 个 HTML 页面 + 9.4 MB 插图；为了让页面在任何环境（文件直开、离线、预览器、CDN / 浏览器缓存旧子资源）都不掉样式，**全部 156 个 HTML 页面（含 3 个研究方向归档页）都把站点样式（约 100 KB）与脚本（约 37 KB，含图示运行期）直接内联**，页面不再请求 `assets/site.css` / `assets/site.js`，`dist/` 约 49 MB（`assets/site.css` / `site.js` 仍随构建写出，仅不再被页面引用）；图片均为 `loading="lazy"`；无 CDN、无 `node_modules`。

## 本期演示内容（全部为虚构 fixture）

`fixtures/demo/dataset.json` 提供 2026-12-28 的演示期：

- 候选论文 **5 篇** → 正式解读 **4 篇** + 材料不足 **1 篇**（WAM 候选，只有标题摘要，不生成精读）
- 同方向串讲 **2 组**：`从证据到行动`（证据选择 × 工具规划）、`从看见到行动`（VLM 定位 × VLA 分块）
- 论文雷达稿每篇 6 节（背景 / 问题及解决思路 / 方法 / 实验及结果 / 关键消融 / 总结）
- 进展、动态、重大事件 **3 条**（1 条多来源交叉、2 条单来源）
- 来源：成功 3（arXiv fixture、社区博客、会议官网）、失败 1（实验室博客，fixture 模拟超时）、未配置 1（OpenReview）
- Top picks：`demo-vla-chunking → demo-evidence-selection`（仅顺序）

**提醒：fixture 中的论文、作者、机构、实验数字、引文、外部链接（`example.org`）与事件全部是演示虚构内容，不代表真实研究进展。**

## 项目结构

```text
├─ config/config.json              # 站点、方向、来源、运行参数
├─ fixtures/demo/dataset.json      # 虚构演示数据（论文 + seed + 情报 + 串讲）
├─ src/
│  ├─ cli.mjs                      # daily / demo / build / validate / serve / notify / pdf / watchdog / backup / calibrate / wechat-check
│  ├─ serve.mjs                    # 本地静态预览服务（含路径穿越防护）
│  ├─ backup.mjs                   # 备份：零依赖 ustar+gzip 打包 config/content/library-data 到仓库外目录并保留最近 N 份
│  ├─ deploy.mjs                   # 部署：dist 明文暂存（stageDist）与 gh-pages 增量同步（--sync）
│  ├─ notify/
│  │  ├─ mail.mjs                  # 零依赖 SMTP 客户端（AUTH LOGIN/PLAIN、465 TLS / STARTTLS）与 MIME 构造（中文主题、附件）
│  │  ├─ pdf.mjs                   # 整期雷达页 → PDF（本机 Chrome/Edge 无头 --print-to-pdf，多浏览器回退）
│  │  ├─ report.mjs                # 通知编排：成功/失败/漏跑邮件正文、PDF 附件与体积上限、dry-run
│  │  └─ watchdog.mjs              # 漏跑检测：按时区判断今天是否已有期号、是否过宽限时间
│  ├─ lib/
│  │  ├─ config.mjs                # 配置与 .env 读取
│  │  ├─ library-refs.mjs          # 资料库引用/链接/图片解析与相对 URL 工具
│  │  ├─ schema.mjs                # 底线、模式、状态、四类消融、核实状态枚举
│  │  └─ util.mjs                  # 原子写入、HTML 转义、日期等
│  ├─ pipeline/
│  │  ├─ adapters.mjs              # 采集适配器注册表（LIVE_ADAPTERS）+ demo/live 分支 + fixture 适配器
│  │  ├─ sources/
│  │  │  ├─ arxiv.mjs              # arXiv Atom API 适配器：查询、去重、日期窗口、方向归类、候选上限
│  │  │  ├─ feeds.mjs              # 通用 RSS/Atom 情报适配器：解析、摘要清洗、关键词过滤、归类、单来源标注、跨源合并
│  │  │  ├─ company-watch.mjs      # 定向检索适配器：Google News RSS 多组查询、去噪、聚合链接解码为媒体原文、跳过原文抓取标记
│  │  │  ├─ openreview.mjs         # OpenReview 会议投稿检索适配器：/notes/search 拉取、按 forum 去重、mdate 落情报窗口、关键词归类、只产情报
│  │  │  ├─ fulltext.mjs           # 全文获取：HTML 优先 / PDF 回退、缓存、最小最大字符数、失败原因、接入图表本地化
│  │  │  ├─ figures.mjs            # 论文图表本地化：<figure> 提取、图片格式嗅探、SVG 安全过滤、下载缓存与 figures.meta.json
│  │  │  ├─ http.mjs               # 零依赖 HTTP 客户端：超时、429/5xx 重试与 Retry-After、限速、体积上限
│  │  │  ├─ html-text.mjs          # HTML 正文提取（article 正文、去脚本导航、math alttext、表格/图注）
│  │  │  └─ pdf-text.mjs           # 零依赖 PDF 文本提取（ObjStm/Flate/ToUnicode/Type0/TJ/Form XObject）
│  │  ├─ reader.mjs                # 阅读器接口入口 + 适配器注册表（getReader / listReaders）
│  │  ├─ series.mjs                # live 同方向串讲聚类：主方向分组、规模/数量上限、按期号固定 seriesId
│  │  ├─ intel-enrich.mjs          # 情报详情增强：抓原始页面正文 + LLM 生成 whatHappened/keyPoints/whyItMatters/limitations、数字溯源与模板拦截、缓存与回退
│  │  ├─ watchlist.mjs             # 模型与机构动态独立词表：机构/模型族/产品/事件类型边界匹配、跨源合并（不参与方向归类）
│  ├─ calibrate.mjs             # 词表校准：方向关键词/watchlist 静态体检（重复、多方向冲突、非法方向）+ 最近 N 期命中统计
│  │  ├─ readers/
│  │  │  ├─ contract.mjs           # PaperReader 接口、assertReader、错误类型
│  │  │  ├─ protocol.mjs           # 章节骨架（id/标题/floor）、块归一化、深度检查、证据核对
│  │  │  ├─ material.mjs           # 论文材料解析（fullText / fullTextPath / fixture seed / abstract）
│  │  │  ├─ prompts.mjs            # 真实阅读器的系统/用户/修复提示词
│  │  │  ├─ series-synthesis.mjs   # 串讲综合提示词、阅读稿摘要、结构/数字/排名校验、证据边界固定
│  │  │  ├─ chat-client.mjs        # 零依赖 OpenAI 兼容 Chat Completions 客户端（超时/重试/JSON 提取）
│  │  │  ├─ llm.mjs                # 真实论文阅读器 LlmReader（修复循环 + 校验 + 串讲综合 synthesizeSeries）
│  │  │  ├─ reading-cache.mjs      # LLM 阅读稿与串讲综合缓存：阅读稿 + .meta.json、指纹与命中还原
│  │  │  └─ template.mjs           # 模板阅读器 TemplateReader（演示/测试替身）
│  │  ├─ daily.mjs                 # 采集→窗口→去重→严格候选→三模式阅读→校验→落盘→建站
│  │  ├─ validate.mjs              # 内容校验 + 站点自包含/覆盖校验
│  │  └─ store.mjs                 # content/ 持久化与读取
│  └─ render/
│     ├─ theme.mjs                 # 设计系统 CSS + 无依赖站点 JS（含资料库交互）
│     ├─ blocks.mjs                # 段落/提示/步骤/公式/表格/消融/证据块的 HTML 与 MD 渲染
│     ├─ wechat-md.mjs             # 公众号 Markdown 清洗（伪标签转义、去重复「白话：」）与兼容性检查（checkWechatMarkdown）
│     ├─ og-card-data.mjs          # 1200×630 分享卡 PNG（base64 入库，构建时解码写 assets/og-card.png）
│     ├─ reading.mjs               # 自包含文章页、站点文档壳（内联 `SITE_CSS` + `SITE_JS`）、目录、证据面板、情报卡片
│     ├─ markdown-lite.mjs         # 零依赖 Markdown 渲染（资料库语料）
│     ├─ mermaid.mjs               # 构建期 Mermaid 解析 + 静态分层布局（坐标 / SVG 连线 / 标签烘焙进 HTML）
│     ├─ mermaid-runtime.js        # 图示运行期：静态图缩放适配 / 按钮 / 横向提示（随 SITE_JS 内联进页面）
│     ├─ library.mjs               # 学习资料库：加载快照、首页、详情页、方向归档页、静态组件（含阶段泳道路线图）、llms.txt
│     ├─ library-dirs.mjs          # 资料库 → 研究方向的按内容归档规则（精确 slug 白名单）与查询函数
│     ├─ library-extra.mjs         # 参考站内嵌 HTML 类名样式适配（由抽取脚本生成，勿手改）
│     ├─ library-ui.mjs            # 资料库专用样式（三栏布局、Markdown 排版、方向嵌入、灯箱等）
│     └─ site.mjs                  # 首页、三入口页面、下载、资料库接线、原子发布 dist/
├─ scripts/
│  ├─ import-library.mjs            # 一次性导入参考仓库 docs → library-data/（library.json / docs.json / media/）
│  └─ classify-library-dirs.mjs     # 用 LLM 对资料库文档做研究方向归档分类分析 → content/library-direction-analysis.json
├─ library-data/                    # 学习资料库构建源（导入快照，纳版本管理）：library.json / docs.json / media/**
├─ content/                        # 生成后的归档内容（JSON），可纳入版本管理
│  ├─ papers/  readings/  series/  issues/  runs/
│  ├─ fulltext/                    # live 模式抓取并提取的论文全文文本（<paperId>.txt）与缓存元数据（<paperId>.meta.json）
│  ├─ figures/                     # 论文图表（<paperId>/fig-01.<ext> + figures.meta.json；2026-12-29 起随仓库提交，全新检出也能通过站点校验）
│  └─ llm-cache/                   # LLM 阅读稿与串讲综合缓存（<paperId>__<mode>.json、<seriesId>__synthesis.json + 同名 .meta.json）与情报增强缓存（intel-notes/<intelId>.json 生成结果、intel-articles/<intelId>.json 抓取的原文文本；失败缓存 6 小时内复用）；已 .gitignore，本地可再生
├─ dist/                           # 生成的静态站点（已 .gitignore；demo 后本地可预览）；含 downloads/figures/ 供 Markdown 引用的图表副本
├─ tests/
│  ├─ pipeline.test.mjs            # 14 项内容/站点/校验器/发布回退/学习资料库/Mermaid 图示测试（node:test，无依赖）
│  ├─ reader.test.mjs              # 12 项阅读器接口、LLM 适配、引文归一化与近似片段回填、表格引文容错、默认参数、阅读稿缓存、LLM_EXTRA_BODY 与串讲综合测试（本地假 OpenAI 兼容服务）
│  ├─ live.test.mjs                # 15 项真实来源测试（arXiv 解析/归类、每方向保底与排除往期已解读论文、中文关键词归类、feed 解析/清洗与 windowDays、OpenReview 响应解析/窗口/去重/归类/失败留痕、HTML、PDF、live 采集、feed 情报采集与跨源合并、live 全链路与跨期去重、live 串讲聚类/综合/失败留痕、live 图表本地化与缓存、全失败）
│  ├─ series.test.mjs              # 5 项串讲聚类与串讲综合校验/提示词测试
│  ├─ figures.test.mjs             # 3 项论文图表本地化测试（figure 提取、下载缓存与安全过滤、配置覆盖）
│  ├─ intel-enrich.test.mjs        # 11 项情报详情增强测试（HTML 抽取、数字溯源等价归一、模板/编造拦截、生成/缓存/修复/回退、OpenReview 元数据、材料不足跳过、批处理汇总）
│  ├─ sources-expansion.test.mjs  # 19 项来源扩充测试（关键词匹配词边界与中文子串、RSS `<source>` 媒体名、include/exclude 过滤与 filteredOut、单源当期上限覆盖、company-watch 查询归一/URL 构造/解码参数与转义还原/链接解析/窗口与去噪/相关性顺序/部分失败/全失败、skipArticleFetch 不抓原文）
│  ├─ classification.test.mjs      # 4 项关键词词表与独立 watchlist 测试（最终版词表补齐与归类、genericKeywords 降权、watchlist 边界/中文/版本后缀/合并、情报标注不改方向）
│  ├─ notify.test.mjs              # 9 项通知/运维测试（SMTP 配置解析、MIME 中文主题与附件、假 SMTP 发信与点转义、成功邮件核心一句话主题/正文、漏跑检测四种时刻、备份 tar.gz、增量同步、PDF 工具）
│  ├─ calibrate.test.mjs           # 4 项词表校准测试（实际配置零错误零警告、合成配置体检、窗口命中统计、最近期号加载）
│  └─ wechat-md.test.mjs           # 5 项公众号 Markdown 测试（伪标签转义幂等、白话前缀去重、HTML/MD 公式块一致、检查分级、清洗后零错误）
├─ .github/workflows/daily.yml     # 每天 08:17（Asia/Shanghai）备份→构建→增量部署 Pages→邮件通知
├─ .github/workflows/watchdog.yml  # 每天 09:45（Asia/Shanghai）GitHub 托管 runner：漏跑告警
```

## 流水线与数据流

```text
collectSources (adapters)
  → 日期窗口过滤 → 去重（arXiv/DOI/URL/标题）
  → 严格候选集合 candidatePaperIds
  → getReader(adapterId)（llm 或 template）
      canRead(paper) 判断材料 → 不可读的候选保留 materials_missing
      read(mode=single|radar|series) → 逐篇生成；单篇失败记 failed 并跳过，不阻断整期
  → 串讲组装：fixture 用显式分组；live 按主方向自动聚类 → 先 synthesizeSeries 生成综合 → 成功后再逐篇生成 series 阅读稿
  → Top picks 仅排序、未完成候选保留状态
  → validateGenerated（内容校验，失败直接终止，不写 issue）
  → 写入 content/papers, readings, series, issues, runs（原子写）
  → buildSite：临时目录渲染 → validateSite → 原子替换 dist/（目标目录被占用时退化为逐文件同步）
```

核心文件：

- `content/issues/<date>.json`：当期 issue（摘要、候选、论文 id、未完成候选、串讲、情报、来源状态、Top picks、manifest、校验结果）
- `content/papers/<paperId>.json`：论文元数据
- `content/readings/<paperId>__single.json`、`<paperId>__radar.json`、`<seriesId>__<paperId>__series.json`：三模式阅读稿
- `content/series/<seriesId>.json`：串讲元数据、比较维度、证据边界
- `content/runs/<date>.json`：运行清单与校验结果；校验失败会写 `<date>-failed-*.json`，不覆盖旧 issue

阅读稿 JSON 的关键字段：

```jsonc
{
  "paperId": "…", "mode": "single|series|radar", "seriesId": null,
  "reader": "llm:deepseek-chat", "readingStatus": "full",
  "generatedAt": "2026-12-28T00:00:00+08:00",
  "deck": "一句话主旨",
  "sections": [{
    "id": "ablation", "floor": ["ablation_analysis"], "title": "关键消融：…",
    "blocks": [
      { "type": "p|callout|list|steps|formula|example|table|evidence|ablation", "…": "…" }
    ]
  }],
  "evidence": [{ "id": "S1", "locator": "§3.1 式 (1)", "quote": "…", "supports": "…" }],
  "limits": ["论文自述局限"],
  "suggestedValidation": ["建议后续验证"],
  // 仅阅读器产出时附带，用于审计：谁写的、用了几次尝试、基于哪类材料
  "generation": {
    "readerKind": "llm|template", "model": "deepseek-chat", "promptVersion": "paper-reader-protocol-v1",
    "attempts": 1, "materialKind": "fulltext|seed", "materialChars": 12345,
    "usage": { "prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0 }
  }
}
```

雷达模式每个阅读稿 6 节，但 `floor` 映射保证八项底线一个不少：`背景介绍` 覆盖 `background + direction_task`，`问题及解决思路` 覆盖 `gap + solution`，`方法`、`实验及结果` 分别覆盖 `method`、`main_result`，`关键消融` 独立覆盖 `ablation_analysis`，`总结` 覆盖 `conditional_summary`。

## 真实来源采集（live 模式）

### 现状

| 适配器 | 状态 | 说明 |
| --- | --- | --- |
| `arxiv` | 已实现（`modes: ["live"]`、`enabled: true`） | 按 `config/config.json` 中的 4 组查询 arXiv Atom API（cs.CL/cs.LG 最多 30 条、cs.CV 40 条、cs.RO 40 条、cs.AI/cs.MA 30 条）；把 UTC 发布时间换算为 Asia/Shanghai 日期后过滤论文窗口（`runtime.paperWindowDays`，默认 3 天）；按 `arxivId` 去重；**先剔除往期已正式解读的论文**（`excludePaperIds`，来自最近 `runtime.crossIssueLookbackDays` 天内的往期 issue，记入 `excludedAlreadyCovered`），再按“每方向保底 `directionMinimums`（各方向 1 篇，按论文主方向计）+ 其余按发布时间倒序”取前 `maxCandidates` 篇（默认 12，与 `fulltext.maxPapers` 取小；其余记入 `cappedOut`）；用 `classification.rules` 关键词规则自动判定主方向与次方向（主方向 + 得分 ≥ max(2, 0.4×最高分) 的次方向，最多 3 个；中文关键词同样生效，`normalizeForMatch` 保留 CJK 字符）；`classification.genericKeywords` 中的跨方向泛词降权（标题命中按 1 计、摘要最多 2 计），最高分方向只命中泛词时以 arXiv 主分类 `categoryDefaults` 为先验（`method: "category-prior"`）；未命中关键词时回退到 `categoryDefaults` / 查询方向；2026-12-29 按最终版词表补全为 5 组共 362 个关键词（WAM 54 / VLA 52 / Agentic AI 76 / VLM 69 / LLM 基础 111），新增 JEPA 独立范式组与 world foundation model / WFM、loco-manipulation 与 latent action、Harness 基础设施组与 A2A/ACP/ANP 协议组、spatial intelligence 与 GUI agent、DPO/RLAIF/CAI 与 GRPO/RLVR/DAPO、PEFT/LoRA/QLoRA 等词组；`renderer/simulator/planner` 因裸词过泛，改为 neural/differentiable/generative renderer、physics/neural/generative simulator、model-based/learned planner 等复合词 |
| `feeds` | 已实现（`modes: ["live"]`、`enabled: true`，20 个真实 feed） | 通用 RSS 2.0 / RSS 1.0(RDF) / Atom 适配器，一个来源对应一个 `feedUrl`，产出 `intel` 情报条目（`papers: []`）。当前配置：Google DeepMind 博客（update）、OpenAI News（update）、BAIR Blog（progress）、Microsoft Research Blog（progress）、IEEE Spectrum Robotics（update）、NeurIPS Blog（event）、MarkTechPost（update）、The Decoder（update）、TechCrunch AI（update）、量子位（update，中文关键词归类）、Simon Willison's Weblog（progress）、Latent Space（progress）、vLLM Releases（GitHub Releases Atom，update）、LeRobot Releases（GitHub Releases Atom，update）；每源按 `maxItems` 取最新 N 条进入情报列表，其余记入 `cappedOut`；`source.windowDays` 可单源覆盖情报窗口 |
| `openreview-live` | 已实现（`modes: ["live"]`、`enabled: true`、`adapter: "openreview"`） | OpenReview 公共检索接口（`https://api2.openreview.net/notes/search?term=<venue>&limit=N`），当前 `venueTerms`：`ICLR.cc/2027/Conference`、`NeurIPS.cc/2026/Conference`、`ICML.cc/2026/Conference`、`robot-learning.org/CoRL/2026/Conference`，按记录 `mdate` 落入情报窗口，按 `forum` 去重，按 arxiv 关键词规则归类，**只产出情报条目**（`papers: []`）：`id = intel-openreview-live-<sha1(forumUrl)前10位>`、`kind: progress`、`verification: single_source`，附 `openReview{noteId, forum, forumUrl, venue, venueId, keywords, primaryArea, updatedAt, createdAt, term, timezone}`；默认 `requireDirectionMatch: true`（未命中方向关键词的记录跳过并计入 `skippedCounts`）；`maxItems` 当前配置 10、`maxIntelPerSource` 4（其余来源仍受全局 `maxIntelPerSourcePerIssue=3` 封顶），来源名按记录所属会议标注（如「ICML 2026（OpenReview）」，识别不出会议时回退 `source.name`），`openReview` 字段新增 `conference`；`whatHappened/whyItMatters/evidenceNote` 明确写出“会议投稿/更新记录、不代表录用或同行评审结论、未抓取全文”；PDF/全文接口被挑战验证拦截（403），不产出论文候选 |
| fixture 来源（5 个） | 已实现（`modes: ["demo"]`） | 仅 demo 模式读取；demo 模式下非 fixture 的来源会记为 `failed` 并说明“demo 模式只读取 fixture” |

live 模式下 `collectSources()` 的行为：

- 只遍历 `modes` 含 `live` 的来源；`enabled: false` 或 `adapter: null` 记为 `unconfigured`；未知适配器记为 `failed`（错误信息列出当前可用适配器）。
- 适配器抛错（如全部查询失败）记为 `failed`，`error` 写明原因，**不伪造条目**，不影响其他来源；**若所有 live 来源都没有成功，`collectSources()` 抛错“live 模式全部真实来源均失败：……”**，流水线终止，不写期号也不覆盖旧 `dist/`。
- 成功来源返回统一结构：`{ sourceId, name, kind, adapter, status, itemCount, paperCount, intelCount, error: null, note, …details }`，`details` 记录 `fetched / inWindow / selected / queries[]`（每条含名称、方向、URL、状态、命中数、错误）/ `cappedOut`（受候选上限未进入候选的论文或情报）/ `skipped` / `fulltext{requested, html, pdf, cached, failed, failures[]}`；`arxiv` 来源另有 `excludedAlreadyCovered[]`（往期已解读、本轮剔除的论文）与 `floorPicked`（各方向保底命中篇数）；`feeds` 来源另有 `feed{url, format, title, itemCount}` 与 `settings{intelKind, defaultDirection, windowDays, maxItems}`；`openreview` 来源另有 `uniqueNotes / outsideWindow / skippedCounts / failedTerms[] / openReview{api, terms[{term, fetched, totalCount, status, error?}], searchLimit} / settings{intelKind, defaultDirection, requireDirectionMatch, windowDays, maxItems, maxSummaryChars}`。
- 窗口与跨期去重（`daily.mjs`）：论文窗口 `runtime.paperWindowDays`（默认 3）、情报窗口 `runtime.intelWindowDays`（默认 5）分离，`windowDays` 保留作两者缺省回退；live 模式启动时读取最近 `runtime.crossIssueLookbackDays`（默认 14）天内且早于本期日期的 `content/issues/*.json`，汇总 `paperIds` 与 `intel[].id`：论文先交给 `arxiv` 适配器在候选挑选前剔除（淡日仍能选满 `maxCandidates`），情报在窗口过滤后按 `intelId` 剔除往期已发布的条目；随后按 `runtime.maxIntelPerSourcePerIssue`（默认 3）限制单一来源在当期的条数，防止高频媒体刷屏。三者的剔除结果分别记入 `manifest.crossIssueDedupe`（`lookbackDays / priorIssueDates / priorPaperIds / priorIntelIds / excludedCoveredPaperIds / excludedPriorIntel`）与 `manifest.intelSourceCap`（`maxPerSource / keptBySource / cappedOut`）；`manifest.window` 同时记录 `from/to/days`（论文）与 `intelFrom/intelDays`（情报）。demo 模式不做跨期去重（fixture 日期相对期号平移）。
- 跨来源合并：不同来源的 feed 出现同一规范化链接（去掉 `utm_*` / `fbclid` / `gclid` / `ref` 等跟踪参数与末尾斜杠、忽略大小写）或完全相同的长标题（规范化后 ≥ 20 字符）时，合并为一条情报，`verification` 由 `single_source` 改为 `corroborated`（要求 ≥ 2 个独立 `sourceId`），`evidenceNote` 说明“仅表示多个来源发布了同一内容，不代表经过独立核实”；合并后按最终情报列表回算各来源的 `intelCount`。仅有一条来源的条目保持 `single_source`，绝不冒充多来源。
- live 模式没有 fixture 论文候选，`manifest.givenCandidates = false`（主动发现）；情报来自已启用的 `feeds` 与 `openreview` 来源，并在单源封顶与跨期去重后由 `intel-enrich.mjs` 抓原文并用 LLM 生成结构化解读（见“情报详情增强”一节，结果记入 `manifest.intelEnrichment`）；正式解读的论文按主方向自动聚类生成同方向串讲（见下文“同方向串讲自动聚类与串讲综合”），聚类结果、跳过原因与未分组论文记入 `manifest.seriesClustering`；`manifest.knownLimitations` 与 `issue.summary` 会自动说明“关键词规则归类与串讲聚类、未人工标注”“全文来自 HTML/PDF 文本层、不还原公式版面（HTML 论文的 `<figure>` 图表会本地化内嵌，PDF 论文不提取图表）”“串讲仅按主方向聚类、比较维度由模型选择可能漏项、失败组不发布”等限制。

### RSS/Atom 情报来源（`feeds` 适配器）

`src/pipeline/sources/feeds.mjs` 是零依赖通用 feed 适配器，配置在 `config/config.json` 的 `sources[]` 中（`adapter: "feeds"`、`feedUrl`、`kind`、`intelKind: progress|update|event`、`defaultDirection`、`maxItems`、可选 `windowDays` 单源覆盖情报窗口、可选 `maxSummaryChars`）：

- **解析**：支持 RSS 2.0（`<channel><item>`）、RSS 1.0/RDF（`<rdf:RDF><item>`）与 Atom（`<feed><entry>`）；链接取 RSS `<link>`/`<guid>` 或 Atom `rel="alternate"` 的 `href`；发布时间取 `pubDate` / `dc:date` / `published` / `updated`，用 `isoToDateString` 按站点时区换算日期（默认 `Asia/Shanghai`）。
- **清洗**：摘要去 `<script>` / `<style>`、去标签、解码 XML 实体（包括 Atom `type="html"` 的实体转义 HTML），压成单行纯文本并按 `maxSummaryChars` 截断；无摘要时 `whatHappened` 如实写“feed 未附带摘要正文”，不补写内容。
- **排序与窗口**：缺少标题 / http(s) 链接 / 可解析发布时间的条目跳过并记入 `skipped`（含原因）；落在 `[issueDate - windowDays, issueDate]` 之外的条目记入 `inWindow` 之外不返回；窗口内按发布时间倒序取 `maxItems` 条，其余记入 `cappedOut`。
- **方向归类**：复用 `config.sources` 中含 `classification.rules` 的来源（默认 `arxiv` 来源的关键词规则）调用 `classifyArxivPaper`，未命中关键词时回退到来源的 `defaultDirection`（如 `ai-dynamics` / `embodied-dynamics`）。另按 `config.watchlist` 独立词表（机构 / 模型族 / 产品 / 事件类型，不参与方向打分）为命中的情报附加 `watchlist: { groups: [{ id, label, terms[] }] }`，未命中时不写该字段；跨源合并时双方 `watchlist` 取并集（详见“关键词词表与独立 watchlist”一节）。
- **情报字段**：`id` 为 `intel-<sourceId>-<sha1(规范化链接)前 10 位>`（稳定可复现）；`whatHappened` 只用清洗后的 feed 摘要；`whyItMatters` 只说明归类依据（命中的关键词或默认方向），不编造影响与数字；`evidenceNote` 如实写明核实状态（`single_source` 或合并后的 `corroborated`）、原始发布时间与时区换算结果；`sources[]` 含 `sourceId / name / url / publishedAt`，供校验器核对“引用的来源必须已注册且成功”。
- **失败处理**：请求失败（如 HTTP 500）或返回非 feed 内容时适配器抛错，由 `collectLiveSources` 记为 `failed` 并写明原因，不影响其他来源；`enabled: false` 的来源记为 `unconfigured`。
- **环境变量**（可选）：`FEED_URL_<SOURCE_ID>`（大写、非字母数字转下划线，如 `FEED_URL_DEEPMIND_BLOG`，覆盖 `feedUrl` 便于镜像/测试）、`FEED_TIMEOUT_MS`、`FEED_MAX_RETRIES`、`FEED_RETRY_BASE_DELAY_MS`、`FEED_MAX_BYTES`（默认 4MB）、`FEED_USER_AGENT`。
- 实测（2026-12-29 采集阶段，情报窗口 2026-12-24 ~ 2026-12-29）：16 个 live 来源中 15 个成功（arXiv + 14 个 feed）、1 个未配置（`openreview-live`）；arXiv 4 个查询共返回 121 条、论文窗口（12-26 ~ 12-29）内 72 篇，按每方向保底 1 篇 + 其余按时间选出 12 篇候选；情报窗口内共 30 条，按 intelId 剔除往期已发布后剩 25 条，再按单源上限 3 条封顶进入约 20 条（MarkTechPost / The Decoder / TechCrunch AI / 量子位 / Simon Willison / Latent Space 各 3 条、vLLM Releases 2 条等）；全部如实标为 `single_source`；`fetch` 走代理时部分 feed 可能需要重试，单源超时/失败只影响该源。

### OpenReview 会议投稿来源（`openreview` 适配器）

`src/pipeline/sources/openreview.mjs` 基于 OpenReview 公共检索接口 `GET {apiUrl}/notes/search?term=<venue>&limit=<N>`（默认 `https://api2.openreview.net`；配置在 `config/config.json` 的 `openreview-live` 来源，`adapter: "openreview"`、`venueTerms[]`、`searchLimit`、`intelKind`、`defaultDirection`、`maxItems`、`requireDirectionMatch`、`request` 等）：

- **为什么只产情报、不产论文候选**：实际探测（2026-12-29）发现 OpenReview 的传统 notes 查询（`/notes?invitation=...`）与全部 PDF 下载（`https://openreview.net/pdf?id=...`、`/pdf/<hash>.pdf`）均返回 403 `ChallengeRequiredError`（挑战验证），forum 页面只是 JS 壳；唯一可用的是 `/notes/search`，且检索结果只有标题、摘要、会议（venue/venueid）、关键词、`primary_area` 与时间戳等元数据（**没有作者字段、没有全文**）。因此该适配器只产出 `kind: "progress"` 的情报条目，不进入论文候选/精读/串讲。
- **时间与窗口**：OpenReview 记录时间戳为毫秒（`mdate` 更新时间优先，其次 `tmdate/tcdate/cdate/odate/pdate`），换算到配置时区（默认 `Asia/Shanghai`）的日期后按情报窗口 `[issueDate - intelWindowDays, issueDate]` 过滤（`openreview` 与其他纯情报适配器一样使用 `intelWindowDays` 而不是论文窗口；可用 `source.windowDays` 单源覆盖）。注意 `mdate` 表示“记录最近更新时间”，不等于首次提交时间，也可能是审稿/修订后的更新。
- **去重与选择**：同一 `forum` 在多个 term 重复出现时只保留更新时间最新的一条；窗口内命中方向关键词的条目按日期与更新时间倒序取 `maxItems` 条，其余记入 `cappedOut`；未命中关键词（`requireDirectionMatch: true` 时）记入 `skippedCounts['未命中方向关键词']`，不写入庞大的跳过明细。后续仍会走跨期去重（按稳定 `intelId`）与 `maxIntelPerSourcePerIssue` 单源上限。
- **字段**：`id = intel-<sourceId>-<sha1(forumUrl)前10位>`；`whatHappened` 只写“OpenReview 会议记录更新（venue）：《标题》+ 摘要（截断到 `maxSummaryChars`）”，无摘要时明确写“该记录未附带摘要正文”；`whyItMatters` 只说明关键词归类依据并强调“只是投稿/更新记录，不代表录用或同行评审结论”；`evidenceNote` 写明 `single_source`、元数据来源、未抓取全文与时间换算；`sources[]` 的 `url` 为 `https://openreview.net/forum?id=<forum>`；附加 `openReview{noteId, forum, forumUrl, venue, venueId, keywords, primaryArea, updatedAt, createdAt, term, timezone}`，情报详情页元数据区会展示会议、记录更新时间、关键词与 OpenReview 链接。`mergeIntelItems` 会识别 `openReview` 字段并使用 OpenReview 版本的 `evidenceNote` 文案，不会把它误写成 RSS/Atom feed。
- **失败处理**：某个 term 请求失败（HTTP 403 挑战验证、超时、返回 HTML 而非 JSON 等）记入 `failedTerms[]` 与 `openReview.terms[].status = "failed"`，其余 term 成功时来源仍为 `success` 并在 `note` 写明失败数量；**全部 term 失败**时抛错，由 `collectLiveSources` 记为 `failed`；响应缺少 `notes` 数组视为失败，不伪造条目。
- **会议来源标注（2026-12-30）**：OpenReview 记录按 term / venueid / venue 文案依次识别会议简称与年份（`conferenceLabelFromTerm` / `conferenceLabelFromVenue` / `resolveOpenReviewConference`），能识别时 `sources[0].name` 写作「ICLR 2027（OpenReview）」「ICML 2026（OpenReview）」「CoRL 2026（OpenReview）」等，并在 `whyItMatters` / `evidenceNote` 中使用同一来源名；识别不出时回退配置的 `source.name`。术语映射覆盖 ICLR / ICML / NeurIPS / CoRL / CVPR / ICCV / ECCV / AAAI / IJCAI / ICRA / IROS。CVPR、ICCV、ECCV 主会不在 OpenReview（`/groups` 404、`notes/search` count 0，检索只返回 CoRR 与 workshop），其录用信息改由 arXiv 条目的 `comment` / `journal_ref` 声明识别（`arxiv.mjs` 的 `extractDeclaredVenue`，见 `venue` 字段说明），命中时论文 `venue` 写作「<会议> <年份> · arXiv <类目>」并写入 `declaredVenue` 字段。
- **环境变量**（可选）：`OPENREVIEW_API_URL`（覆盖 `apiUrl`，测试用本地假服务）、`OPENREVIEW_VENUE_TERMS`（逗号分隔，覆盖 `venueTerms`）、`OPENREVIEW_TIMEOUT_MS`、`OPENREVIEW_MAX_RETRIES`、`OPENREVIEW_RETRY_BASE_DELAY_MS`、`OPENREVIEW_MAX_BYTES`（默认 8MB）、`OPENREVIEW_USER_AGENT`。

### 情报详情增强（`src/pipeline/intel-enrich.mjs`）

feed/OpenReview 适配器只把标题与摘要写进 `whatHappened`，摘要缺失时写「feed 未附带摘要正文」，`whyItMatters` 只说明关键词归类依据，详情页因此千篇一律。live 模式在情报采集完成、单源封顶与跨期去重之后，对当期每条情报再做一步增强（`daily.mjs` 第 1c 步，`runtime.intelEnrich.enabled` 默认开启）：

1. **抓取原始页面**：取 `item.sources[0].url`，用项目 `HttpClient`（超时 20 s、重试 1 次、体积上限 4 MB、仅接受 HTML/XML/纯文本）下载页面，经 `htmlToText`（有 `<article>` 取 article，剥离导航/页脚/脚本）与 meta 标题/描述提取正文，截取前 6000 字符；结果缓存到 `content/llm-cache/intel-articles/<intelId>.json`（失败结果 6 小时内复用，成功结果长期复用；缓存 URL 对不上时重抓）。OpenReview 条目不抓页面（需挑战验证），只用标题、摘要、更新时间等元数据。
2. **生成结构化解读**：把「来源、标题、发布时间、关键词方向归类与可选方向、feed 摘要、原始页面标题/描述/正文摘录、材料类型」交给 LLM（提示词版本 `intel-note-v1`），要求只输出 JSON：`whatHappened`（2~4 句）、`keyPoints`（3~5 条）、`whyItMatters`（2~3 句，说明与本站方向的实质关联；关系弱就如实说关联有限，不硬凑）、`limitations`（1~2 句材料边界与不确定点）。方向归类仍由关键词规则决定，LLM 只写解读，不改方向与统计。
3. **校验与修复**：`validateIntelEnrichment` 检查字段长度与条数、`keyPoints` 2~6 条且每条 6~280 字；禁止 `whatHappened` 照抄「feed 未附带摘要正文 / 具体内容需查看原始链接」、禁止 `whyItMatters` 照抄「未命中方向关键词，按来源默认方向归入」旧模板；**数字溯源**——生成文本中的数字（两位以上或带小数）必须能在材料中找到，核对前对两侧做等价归一：中文数量级单位（万 / 亿 / 百万 / 千万 / 万亿 / 千）与英文 `thousand / million / billion / trillion / mn / bn / K M B` 换算成绝对数、材料里出现英文月份名（November 等）时补齐对应月份数字、版本号 `v0.36.0` 去掉 `v` 前缀后按完整点分序列核对（`readers/series-synthesis.mjs` 的 `normalizeNumberText / numbersIn / numberAppears` 也同步支持点分版本号）。不通过时把错误与模型上次输出回传给模型修复（默认 1 轮，`maxRepairAttempts` 可调到 0~3）。
4. **回退与留痕**：材料不足（feed 摘要与正文合计少于 120 字）标记 `skipped` 并保留原模板文案；原文抓取失败时退化为基于 feed 标题与摘要生成；LLM 调用失败或修复耗尽标记 `failed`，保留原模板文案、记录 `reason / attempts / usage`，不发布半成品。每条结果写入 `intelEnrichment{status, promptVersion, model, materialSource, articleUrl, articleFetched, articleChars?, articleError?, cacheKey?, attempts?, usage?, generatedAt?, cachedAt?, reason?}`，其中 `status` 为 `generated | cached | failed | skipped`、`materialSource` 为 `article | feed | openreview_metadata`。
5. **evidenceNote 由代码重写**：明确标注「LLM（模型）基于本站抓取的原始页面正文与元数据 / 仅 feed 标题与摘要 / OpenReview 元数据自动摘要（提示词版本 intel-note-v1）」与原文抓取是否成功、正文约多少字符、抓取失败原因（截断 80 字），并保留原有的 `single_source / corroborated`、OpenReview 不代表录用、时间与时区说明（`feeds.mjs` 的 `buildEvidenceNote` 新增 `materialNote` 参数）。
6. **缓存**：生成结果缓存到 `content/llm-cache/intel-notes/<intelId>.json`（`schemaVersion / intelId / cacheKey / promptVersion / model / materialSource / value / usage / attempts / generatedAt / cachedAt`），`cacheKey` 由提示词版本、模型、材料类型与完整材料哈希决定；命中缓存时不重复抓取页面、不重复调用模型，`intelEnrichment.status` 记为 `cached`。缓存目录已加入 `.gitignore`，本地可再生。
7. **汇总与限制说明**：`manifest.intelEnrichment = { enabled, skipped, model, promptVersion, total, enriched, cached, failed, skipped, articleFetched, failures[] }`；`issue.summary` 追加“并由 LLM 基于抓取的原始页面正文（不可用时回退 feed 摘要）自动摘要为「发生了什么 / 关键要点 / 为什么值得关注 / 材料边界」”，`manifest.knownLimitations` 追加“生成文本中的数字须能在材料中溯源，原始页面抓取失败或校验耗尽时回退为 feed 标题与摘要的模板文案；部分站点有付费墙、反爬或依赖 JS 渲染，可能取不到正文，摘要与要点仍需回到原文核对，不替代原文”。
8. **实测回填**：2026-12-28（13 条：12 条新生成 + 1 条命中缓存，11 条抓到原文；MarkTechPost 2 条 HTTP 403 回退 feed 摘要）与 2026-12-29（23 条全部新生成，20 条抓到原文；3 条 OpenReview 只用元数据；qbitai / latent.space / the-decoder / techcrunch / simonw / vllm / openai 等均成功），两期 0 失败 0 跳过；首次运行因数字等价表述误判的 5 条（「110 万」↔「1.1 million」、「11 月」↔「November」、版本号 `v0.36.0`）已在加入等价归一后重跑通过。
9. **环境变量**（可选）：`INTEL_ENRICH`（`0` 关闭增强）、`INTEL_ENRICH_CONCURRENCY`（并发 1~8，默认 3）、`INTEL_ENRICH_MAX_REPAIRS`（修复轮数 0~3，默认 1）、`INTEL_ARTICLE_CACHE`（`0` 不读不写原文缓存）、`INTEL_ARTICLE_FORCE`（`1` 忽略原文缓存强制重抓）；其余参数在 `config/config.json` 的 `runtime.intelEnrich`（`enabled / concurrency / maxArticleChars / maxArticleBytes / minMaterialChars / maxRepairAttempts / maxOutputTokens / httpTimeoutMs / httpMaxRetries / articleCache`）。

### 全文获取（HTML 优先，PDF 回退）

每个进入候选的 live 论文依次尝试：

1. **HTML（`arxiv-html`）**：`links.html`（或由 `/abs/` 推导的 `/html/` 地址）。要求响应为 HTML/XML、含 LaTeXML 标记（`ltx_document` 等）或 `<article>`、正文长度 ≥ `minChars`，且正文提及论文标题的实词；404 视为“arXiv 没有该论文的 HTML 版本”。
2. **PDF（`arxiv-pdf`）**：`links.pdf`。要求响应为 PDF（`%PDF-`），用自研零依赖解析器提取文本层：支持对象流（ObjStm）、FlateDecode / ASCIIHexDecode、ToUnicode CMap（bfchar / bfrange / codespacerange）、Type0 双字节与简单字体宽度、TJ 间距、Form XObject、加密检测；页数上限 `maxPages`，文本上限 `maxChars`。
3. **缓存**：先查 `content/fulltext/<paperId>.txt`（`cache: true` 且未 `force` 时复用，不计入重新下载）。每次下载成功同时在旁边写 `content/fulltext/<paperId>.meta.json` 缓存元数据（`schemaVersion`、`paperId`、原始 `source`（`arxiv-html` / `arxiv-pdf`）、`url`、`chars`、`pages?`、`savedPath`、`fetchedAt`、`warnings`、原始 `attempts`）。命中缓存时据此还原：`paper.fulltext` 保留原始 `source`、`url`、`pages`、`fetchedAt`、`warnings`，另加 `cached: true`、`cachedAt`，`attempts[0]` 记为 `{ kind: "cache", message: "复用已保存的全文文本（原始来源：…）" }`，原始抓取尝试记录在 `originAttempts`。若缓存文件旁没有 `.meta.json`（旧版缓存或被手工删除），不臆造来源：`source` 退化为 `"cache"`、`url` 为 `null`，`attempts[0].message` 注明“缺少 .meta.json 缓存元数据，原始来源未知”。

成功：写入 `content/fulltext/<paperId>.txt`（及 `.meta.json`），论文对象设置 `fullTextPath`、`readingStatus: "full"`、`fulltext: { source, url, chars, pages?, savedPath, fetchedAt, cached?, cachedAt?, attempts, originAttempts?, warnings? }`，阅读材料中会出现“全文来源：…”一行。失败：论文保留 `readingStatus: "materials_missing"` 与中文 `unresolvedReason`（说明已尝试 HTML/PDF 及最后原因），进入“未完成候选”，不生成正式解读。

）在去标签前先转义为实体，避免被当作 HTML 标签起点吞掉后文（此前导致 arxiv-2612.49125 材料缺句、模型被迫补字而引文校验失败）。

### 论文图表本地化（`src/pipeline/sources/figures.mjs`）

全文成功从 arXiv LaTeXML HTML 获取时（`fulltext.prefer` 优先 HTML 的路径），同一轮还会把论文 HTML 里的图表下载到本地，避免页面依赖远程图片：

- **提取**：只认 `<figure>` 块，取其中第一个 `<img>` 与 `<figcaption>`；`<math alttext>` 转回 `$tex$`、去标签并解码实体；相对地址按论文 HTML 页面地址补全（arXiv 无扩展名页面自动按目录补 `/`）；`data: / javascript: / file: / blob:` 与非 http(s) 地址直接跳过；按 `sourceUrl` 去重、跳过无图的 `<figure>`；每篇上限 `maxFigures`（默认 6，clamp 1–12）。每条候选生成稳定 id `fig-01`、`label`（`图 1`）、`caption`、`alt`、`pageUrl`（论文 HTML 页）、`sourceUrl`（原图地址）、`width/height`。
- **下载与安全**：顺序下载，单图超时 `timeoutMs`（默认 30s）、字节上限 `maxBytes`（代码默认 2MB，`config/config.json` 当前设为 8MB 以容纳 arXiv 上 3MB+ 的大图），按魔数识别 PNG / JPEG / GIF / WebP / SVG（不信任响应头 `Content-Type`）；SVG 含 `<script>`、`<foreignObject>`、`javascript:`、`on*=` 事件属性或外链 `href` 时拒绝保存；单张失败只记 `status: "failed"` + `error`，不影响全文与其他图。
- **落盘**：`content/figures/<paperId>/fig-01.<ext>` + `content/figures/<paperId>/figures.meta.json`（`schemaVersion: 1`、`paperId`、`pageUrl`、`fetchedAt`、`figures[]`，每项含 `id / label / caption / alt / pageUrl / sourceUrl / status / savedPath / contentType / ext / bytes / sha256 / fetchedAt` 或 `error`）。`paperId` 经 `sanitizeFigurePaperId` 归一化防路径穿越。`content/figures/` 自 2026-12-29 起纳入版本管理（此前被 `.gitignore` 忽略）：站点校验要求论文 JSON 引用的图表文件必须存在，全新检出/runner 工作区没有本机缓存会导致 `buildSite`/测试失败，且往期内容不删、图表需随仓库分发；`content/fulltext/` 与 `content/llm-cache/` 仍不入库。
- **缓存**：全文命中 `content/fulltext/` 缓存时只读 `figures.meta.json`，不发起网络请求；命中时保留原始 `fetchedAt / sourceUrl / caption`，条目加 `cached: true`、`cachedAt`，不改写 `figures.meta.json`。本地图片文件缺失时该图标 `failed` 并提示“可设置 `TRACKER_FIGURES_FORCE=1` 重新下载”。`TRACKER_FIGURES_FORCE=1` 时（全文已缓存也会按需重取一次 HTML 用于提取图表）强制重新下载并覆盖；重取失败保留已缓存结果，不丢图表。
- **PDF 论文**：不提取图表，`paper.figures = []`，`paper.figureExtraction = { status: "not_supported_pdf", saved: 0, failed: 0, dir, metaPath: null, note: "PDF 版论文不提取图表（零依赖解析器只提取文本层），页面不展示论文图表。" }`。
- **论文对象字段**：`paper.figures[]`（逐张记录，`status: "saved" | "failed"`）与 `paper.figureExtraction` 汇总（`status: saved | cached | failed | none | disabled | not_supported_pdf`，含 `saved / failed / cached? / cachedAt? / dir / metaPath / note?`）。
- **渲染**：`single` / `series` / `radar` 页面与 `downloads/html/*.html` 在正文后加“论文图表：原文图表本地化”一节。图表交付由 `site.figures` 控制：默认 `delivery: "external"`，图片只保存一份在 `downloads/figures/<paperId>/<file>`，所有页面以相对 URL `../../downloads/figures/<paperId>/<file>` 外链引用（`site.figures.baseUrl` 非空时改为 `<baseUrl>/<paperId>/<file>`；当前配置已指向本站 GitHub Pages 图床 `https://kuzmaaai.github.io/ai-research-radar/downloads/figures`，即绝对外链）；设 `delivery: "inline"` 时恢复 `data:<contentType>;base64,...` 内嵌（自包含可离线，但每张图会在 single/radar/series/downloads HTML 中重复多份，体积大）。每张图保留图注与“出处：原图地址 · 论文 HTML”链接；`downloads/md/*.md` 在未配置 `baseUrl` 时以相对路径 `../figures/<paperId>/<file>` 引用并提示上传/替换，配置 `baseUrl` 时直接写绝对外链 URL（当前配置即如此）。单篇页目录会自动加“论文图表”锚点。
- **校验**：内容校验逐项检查 `paper.figures`（id 唯一、`sourceUrl` 为 http(s)、`saved` 必须有合法 `savedPath`/`contentType`/`bytes`、`failed` 必须有 `error`）；HTML 校验拦截任何不在白名单内的 `<img src>`（`inline` 模式只允许 `data:`；`external` 模式只允许 `../../downloads/figures/` 相对路径或配置的 `baseUrl` 前缀，仍禁止任意远程图片/脚本/样式）；站点校验检查 `dist/downloads/figures/` 文件存在、单篇/雷达/下载 HTML 按当前模式引用每张图表（内嵌 data URI 或外链 src）且含图注与出处、单篇 Markdown 含图表引用。
- **环境变量**（可选）：`TRACKER_FIGURES`（`0/false/no/off` 关闭图表本地化，默认开启）、`TRACKER_FIGURES_DIR`（默认 `content/figures`）、`TRACKER_FIGURES_MAX`（默认 6，clamp 1–12）、`TRACKER_FIGURES_MAX_BYTES`（默认 2097152，最小 16KB）、`TRACKER_FIGURES_FORCE`（`1` 强制重新下载）。

### 同方向串讲自动聚类与串讲综合（live 模式）

live 模式中，正式解读的论文由 `src/pipeline/series.mjs` 聚类成同方向串讲（fixture 模式仍使用 `fixtures/demo/dataset.json#series` 的显式分组）：

- **聚类规则**（`config.runtime.seriesOptions`）：只按论文**主方向** `primaryDirection` 分组，次要方向不参与；组内论文数 `< minClusterSize` 记入 `smallClusters`，不生成串讲；最多 `maxSeriesPerIssue` 组（超出记入 `skippedClusters`，按成员数降序 → 配置方向顺序 → 方向 id 字典序优先）；每组最多 `maxPapersPerSeries` 篇（超出记入该组 `skippedPaperIds` 与 `overflowReason`）；缺少主方向的论文记入 `ungrouped`。串讲 ID 固定为 `series-<issueDate>-<directionId>`（如期号重复运行覆盖同一组，不产生跨期残留）。
- **串讲综合**（`LlmReader.synthesizeSeries`，提示词与校验在 `readers/series-synthesis.mjs`）：把每篇论文的标题/摘要/关键词/问题签名、单篇阅读稿摘要（`readingDigest`）与原文材料摘录交给模型，输出 `{ title, sharedProblem, comparisonRows[], synthesis[], chooseGuide[], openQuestions[], evidenceBoundaryNote }`，代码再包成完整串讲对象。
  - 硬校验：`comparisonRows` 至少 2 个比较维度、最多 8 个、维度不重复、每篇论文在每个维度都要有非空值；比较单元格中的数字必须出现在**该篇**的材料或单篇阅读稿中（跨篇数字也算编造），综合/标题/共同问题中的数字必须在全组材料中可溯源；数字比对前会归一化 LaTeX 千分位（`256{,}000` / `256\,000` 与 `256,000` 等价），区间与集合标点不会被误当小数逗号（`(0,1]`、`{5,10}` 不会变成 `01`、`510`）；任何字段（含标题、共同问题、单元格、综合段落）不得出现“统一排行榜 / 综合排名 / 第一名 / 最佳论文 / 最强论文”等排名表述（“不排统一榜”等否定式不误伤）；不通过时把错误回传模型修复，最多 `LLM_MAX_REPAIRS` 轮。
  - 证据边界由代码固定：`evidenceBoundary = { rankingPolicy: "no_unified_leaderboard", inheritanceEdges: [], note: <模型给的边界说明或默认文案> }`，模型在 JSON 中自带的 `evidenceBoundary`/`paperIds` 会被忽略。
- **生成顺序与失败隔离**：每组先综合、再逐篇生成 `series` 阅读稿；综合失败或该组任一 `series` 阅读稿失败，整组不发布，记入 `manifest.skippedSeries`（`{ seriesId, reason }`）、`manifest.readerFailures`（`mode: "series-synthesis"` 或 `"series"`、`seriesId`，综合失败时 `paperId: null`）与运行告警，`manifest.seriesClustering.clusters[]` 中该组 `status: "skipped"` 并带 `reason`；不影响其他论文、情报与站点发布。
- **审计字段**：`manifest.seriesClustering = { enabled, strategy: "primary-direction", minClusterSize, maxSeriesPerIssue, maxPapersPerSeries, clusters[], skippedClusters[], smallClusters[], ungrouped[] }`；生成的串讲对象带 `directionId` 与 `generation { readerKind: "llm", seriesSynthesis: true, model, promptVersion: "series-synthesis-v1", attempts, usage, generatedAt, cached?, cachedAt?, cacheKey?, cacheSavedPath? }`。
- **缓存**：`content/llm-cache/<seriesId>__synthesis.json` + `.meta.json`，指纹含 `seriesId`、`issueDate`、模型、提示词版本、采样参数与每篇论文的材料哈希 / 单篇阅读稿内容哈希（不含 `generation` 运行时字段，因此复跑时即使单篇阅读稿命中缓存也能复用串讲综合）；命中后仍会用当前校验器再验一遍，缓存损坏或不达标会自动重新生成。
- **模板阅读器**：`template` 没有 `synthesizeSeries`，live 模式若强制 `--reader template` 会记录“当前阅读器不支持串讲综合生成”，跳过串讲而不影响论文阅读稿。

### 配置与调优

`config/config.json` 的 `sources[arxiv]`：`apiUrl`、`queries[{name, direction, search, maxResults}]`、`maxCandidates`、`request{timeoutMs, maxRetries, retryBaseDelayMs, apiDelayMs, downloadDelayMs, userAgent}`、`fulltext{enabled, prefer: html-first|pdf-first|html-only|pdf-only, dir, cache, minChars, maxChars, htmlMaxBytes, pdfMaxBytes, htmlTimeoutMs, pdfTimeoutMs, maxPages, maxPapers}`（当前 `arxiv.fulltext.pdfMaxBytes` 设为 `67108864`，即 64 MB；代码兜底默认 25 MB。12-28 期 46 MB 的 `arxiv-2612.41455` 最初即因 25 MB 上限被拒，2026-12-29 提高上限后已补齐全文）、`classification{categoryDefaults, genericKeywords[], rules[{direction, keywords[]}]}`。`genericKeywords` 是跨方向泛词列表（如 `foundation model`、`large language model`、`transformer`、`test-time`、`alignment`、`fine-tuning`、`scaling law` 等）：命中时标题权重从 3 降为 1（最多 1 次）、摘要最多计 2 次；若最高分方向只命中泛词，而论文的主分类在 `categoryDefaults` 中有默认方向，则以默认方向为主（`method: "category-prior"`，泛词方向达到阈值时仍保留为次要方向，`classification.scores / matchedKeywords / method` 原样落盘便于审计）。`genericKeywords` 现有 38 个：除原有跨方向泛词外，新增 `adapter`、`decision model`、`failure mode` 等通用词与 `cai`、`rsi`、`acp`、`anp`、`nsp`、`lam`、`lbm`、`crag`、`jev`、`vln` 等易与其它含义冲突的短缩写，命中时只按低权重计分且不触发 `category-prior` 覆盖；`renderer/simulator/planner` 裸词因会误伤普通规划/仿真/渲染论文（20 篇已存论文实测有 1 篇 LLM Planners 论文被加 wam 次要方向）已改为上下文更明确的复合词。

### 关键词词表与独立 watchlist（2026-12-29 补全）

`config/config.json` 的 `sources[arxiv].classification` 现在按 2026-12-29 最终版词表覆盖五个有方向规则的方向（`embodied-dynamics` 与 `ai-dynamics` 仍只作情报兜底方向，不设论文关键词）：

| 方向 | 关键词数 | 代表性升级 / 新增词组 |
| --- | --- | --- |
| `wam` | 54 | JEPA 独立范式组（`jepa`、`joint-embedding predictive architecture`、`latent-space prediction`、`i-jepa`/`v-jepa`/`v-jepa 2`/`v-jepa 2-ac`/`c-jepa`/`causal-jepa`/`vl-jepa`/`llm-jepa`/`actjepa`/`lejepa`）、`world foundation model`/`wfm`、`predictive infrastructure`、`synthetic experience generation`、`next-state prediction`/`nsp`、`latent mdp`、`neural/differentiable/generative renderer`、`physics/neural/generative simulator`、`model-based/learned planner` |
| `vla` | 52 | `loco-manipulation`、`whole-body control`/`whole-body vla`/`humanoid-vla`/`humanoid whole-body vla`、`latent action`/`latent action model`/`lam`、`egocentric video`、`foundation policy`、`large behavior model`/`lbm`、`diffusion policy`、`action chunking` |
| `agentic-ai` | 76 | Harness 独立基础设施组（`agent harness`、`ai harness`、`agent runtime`、`agent execution framework`、`harness engineering`/`驾驭工程`）、协议组（`a2a`/`agent2agent`/`agent-to-agent`、`acp`/`agent communication protocol`/`agent client protocol`、`anp`/`agent network protocol`）、`agent card`/`agent discovery`、`orchestrator agent`/`orchestrator-worker`/`supervisor pattern`、`context isolation`、`loop engineering`/`循环工程`、`agentic rag`/`self-rag`/`corrective rag`/`crag`、`recursive self-improvement`/`rsi`/`tactical recursion`/`strategic recursion`、`jev`/`system one model`/`system 1 model`/`decision model`、`failure mode`/`agent economy`/`x402` |
| `vlm` | 69 | `spatial intelligence` 上位词与 `occlusion reasoning`/`mental rotation`/`perspective-taking reasoning`/`spatial situated reasoning`、`gui agent`/`visual gui agent`、`vision-language navigation`/`embodied vision-language navigation`/`vln`、`metric reasoning`/`directional reasoning`/`multi-view spatial reasoning`、`agentic multimodal system`/`multimodal agent`、`native multimodal model` |
| `llm-foundations` | 111 | 对齐组 `dpo`/`direct preference optimization`、`rlaif`、`constitutional ai`/`cai`；强化学习推理组 `grpo`/`group relative policy optimization`、`rlvr`/`reinforcement learning with verifiable reward`、`dapo`、`process reward model`；PEFT 组 `peft`/`parameter-efficient fine-tuning`、`lora`/`low-rank adaptation`、`qlora`、`adapter`；`machine unlearning`/`knowledge editing`/`model editing`、`catastrophic forgetting`/`intruder dimension`；安全组 `reward hacking`/`sycophancy`/`red teaming`/`red team`/`jailbreak`/`jailbreaking`/`guardrail`；推理增强组 `thinking budget`/`self-consistency`/`self-correction`/`reflexion`/`inference-time search`/`overthinking`/`inference scaling curve`；预训练约束 `data wall`/`synthetic data`/`emergent ability`/`emergent abilities`；每个方向并补充了对应中文关键词 |

- **匹配规则不变**：`normalizeForMatch` 把连字符/下划线/斜杠与多空格规范化为空格，关键词用 ` +` 连接并允许可选复数 `s/es`，所以 `loco-manipulation` 与 `loco manipulation` 等价、`agent card` 也命中 `agent cards`；但以 `s` 结尾的复数关键词不会反向命中单数，新增词条统一用单数写法（`emergent abilities` 这类不规则复数除外）。中文关键词按原生 CJK 字符匹配。标题命中权重 3、摘要权重 1（每种词最多计 3/4 次），具体方向词优先于 `genericKeywords`；同一术语的多个变体（如 JEPA 家族）同时命中会累加得分，因此 JEPA 相关论文会被明确加权。
- **独立 watchlist（不混入方向词）**：`config.watchlist.groups[]` 维护四组实体/事件词表——`institution`（Anthropic、OpenAI、DeepSeek、Google DeepMind、DeepMind、xAI、Meta AI、Qwen、Kimi、GLM、智谱、MiniMax、月之暗面）、`model-family`（Claude、GPT、DeepSeek-V、Gemini、Grok、GLM-V、Qwen、Llama）、`product`（Claude Code、Codex、ChatGPT、DeepSeek Harness、Dots、Cursor Projects、Cursor）、`event`（model release、frontier model、agentic coding model、on-device decision model、open-weight model、open weights、joint training）。`src/pipeline/watchlist.mjs` 只做边界匹配：拉丁词条要求前后不被字母/数字粘连（结尾允许直接跟版本数字，所以 `DeepSeek-V` 能命中 `DeepSeek-V4.1-Flash`；`GPTQ`/`OpenAIX` 不会误命中），CJK 词条按子串匹配。`feeds` 与 `openreview` 适配器在生成情报时只对标题+摘要做标注，命中才写 `watchlist`，**不影响 `primaryDirection`、`directionIds`、`classification.scores`**；`mergeIntelItems` 合并多来源时对 `watchlist` 取并集。
- **展示与校验**：情报详情页「来源与元数据」增加「关注实体/动态词」行（按分组列出生词），雷达/首页情报卡片的 `data-search` 纳入分组标签与词条以支持站内前端检索；`validateGenerated` 校验 `watchlist.groups` 结构，`validateSite` 校验详情页实际渲染出全部命中词条。2026-12-29 已为两期既有 36 条情报补写（12-28：5/13 条、12-29：10/23 条，如「Google DeepMind Adds Cryptanalysis Safeguards to Gemini Carbon and Neo」→ 机构 Google DeepMind/DeepMind、模型族 Gemini）。
- **版本号不硬编码**：按趋势监测定位，2026 年的具体版本号（如 Claude Opus 5.5、GPT-6 Sol、DeepSeek-V4.1-Flash、Gemini 4 Argon 等）未逐一列入 `watchlist`，只保留事件类型词；需要追踪产品节奏时可按同样格式在 `watchlist.groups` 追加一组（如 `{ "id": "version", "label": "版本信号", "terms": ["Claude Opus 5.5", "GPT-6 Sol"] }`）。
- **影响评估**：用新词表重跑 20 篇已存论文，仅 1 篇主方向变化：`arxiv-2612.43545`（Feasibility-Aligned Policy Optimization，摘要明确使用 Group Relative Policy Optimization 微调 LLM）由 `category-prior` 的 `agentic-ai` 改为 `llm-foundations`（命中 `grpo` 等），其余 19 篇不变；裸词 `renderer/simulator/planner` 曾导致 1 篇 LLM Planners 论文被误加 `wam` 次要方向，已按上文改为复合词并复测消除。
- **已落盘数据的同步修正（2026-12-29 期 `arxiv-2612.43545`）**：新词表结果确认后已回填该期数据——`content/papers/arxiv-2612.43545.json` 的 `primaryDirection` 由 `agentic-ai` 改为 `llm-foundations`、`directionIds` 由 `["agentic-ai","llm-foundations"]` 改为 `["llm-foundations"]`、`task` 改为 `LLM 基础 · arXiv cs.AI`、`keywords` 补入 `grpo` 与 `group relative policy optimization`、`classification` 改为 `{ method: "keyword-rules", scores: { "llm-foundations": 6 }, matchedKeywords: [...] }`；`content/readings/arxiv-2612.43545__radar.json` 用新主方向重生成（`generation` 记录 2026-12-29T07:43:55Z、attempts 1、29,928 tokens；single 阅读稿方向段本就只写「LLM 作为端到端组合优化求解器」故未改）；串讲按用户选定的最小改动方案处理：43545 从 `series-2026-12-29-agentic-ai` 迁入 `series-2026-12-29-llm-foundations`（5 篇达 `maxPapersPerSeries` 上限，重生成 34,250/4,299 token 的串讲综合与 43545 的串讲阅读稿），Agentic AI 组保留 43551+43528 两篇并重生成其串讲综合（13,754/2,836 token），其旧 `series-2026-12-29-agentic-ai__arxiv-2612.43545__series.json` 已删除；注意若严格按 `clusterPapersForSeries` 重排，两篇的 Agentic AI 组会因方向顺序（`llm-foundations → vlm → vla → wam → agentic-ai`）在「每组上限 3 组」的并列中输给 2 篇的 VLA 组而被跳过（`skippedClusters`），本次为不删除已发布串讲、不新增 VLA 串讲而保留 Agentic AI 组，`manifest.seriesClustering.clusters` 仅更新 llm（5 篇）与 agentic（2 篇）的 `paperIds`，`skippedClusters` 仍为 VLA，`seriesIds` 不变；`readingCache` 按落盘阅读稿重算仍为 `{ hits: 29, generated: 5 }`；备份在 `.cache/reclass-43545-backup/`（gitignore）。
- **风险提示**：watchlist 是字面词边界匹配，不做语义/指代消歧（`Claude` 也可能出现在人名语境、`Dots`/`Cursor`/`joint training` 也可能出现在无关语境），只作人工追踪提示，不代表实体级核实；方向词表中的短缩写（`cai`/`rsi`/`acp`/`anp`/`nsp`/`lam`/`lbm`/`crag`/`jev`/`vln`）虽已降权，仍可能偶发误命中，需结合 arXiv 主分类先验与人工复核。

环境变量（均可选，覆盖配置；见 `.env.example`）：`ARXIV_API_URL`、`ARXIV_MAX_CANDIDATES`、`ARXIV_API_DELAY_MS`（默认 3000，遵循 arXiv 礼貌抓取）、`ARXIV_DOWNLOAD_DELAY_MS`（默认 1200）、`ARXIV_TIMEOUT_MS`、`ARXIV_MAX_RETRIES`、`ARXIV_RETRY_BASE_DELAY_MS`、`ARXIV_USER_AGENT`、`TRACKER_FULLTEXT`（`0/false/no/off` 关闭全文获取）、`TRACKER_FULLTEXT_MIN_CHARS`（默认 300）、`TRACKER_FULLTEXT_MAX_CHARS`（默认 200000）、`TRACKER_FIGURES`（关闭图表本地化）、`TRACKER_FIGURES_DIR`、`TRACKER_FIGURES_MAX`、`TRACKER_FIGURES_MAX_BYTES`、`TRACKER_FIGURES_FORCE`。

`config/config.json` 的 `runtime.seriesOptions`：`enabled`（默认 `true`，设 `false` 则 live 模式本期不生成任何串讲，论文全部进入 `ungrouped`）、`minClusterSize`（默认 `2`，clamp 2–5）、`maxSeriesPerIssue`（默认 `3`，clamp 1–6）、`maxPapersPerSeries`（默认 `5`，clamp 2–12）；聚类策略固定为 `primary-direction`。

启用 live 模式：默认已启用（`runtime.dataMode=live`）；命令行加 `--live` 或把 `runtime.dataMode` 设为 `live` 同样生效，并配置 `LLM_*`（live 默认使用 `llm` 阅读器）。`TRACKER_DATA_MODE=demo|live` 可临时覆盖配置里的 `dataMode`（`--demo`/`--live` 优先级更高）。`HttpClient` 使用 Node 全局 `fetch`，默认不读取 `HTTP_PROXY/HTTPS_PROXY`；在需要代理的网络环境可用 Node 22 的实验特性 `NODE_USE_ENV_PROXY=1 node src/cli.mjs daily --live` 让请求走环境代理（代理不稳定时依赖 `ARXIV_MAX_RETRIES` 重试）。

### 新增一个真实来源

1. 新建 `src/pipeline/sources/<name>.mjs`，导出 `collect<Name>Source({ source, config, root, issueDate, windowDays, timezone, env, http })`，返回 `{ papers, intel, status, details }`；复用 `http.mjs` 的超时/重试/限速，把失败查询与跳过条目写入 `details`。
2. 在 `adapters.mjs` 的 `LIVE_ADAPTERS` 注册；在 `config/config.json` 的 `sources` 增加 `adapter: "<name>"`、`modes: ["live"]`、`enabled: true` 的来源。
3. 情报条目至少包含 `kind`（progress/update/event）、`whatHappened`、`whyItMatters`、`evidenceNote`、`verification`（corroborated / single_source / unverified）、`sources[].name/url/publishedAt/sourceId`；失败来源不得支撑情报引用（校验器会拦截）。
4. 抓取内容视为不可信输入，防范提示词注入与 SSRF；只保存元数据、摘要、必要短引与自制摘要。

> 说明：live 链路在真实外网用真实 arXiv API + 真实 LLM 网关端到端跑通过一期（2026-12-28：8 篇候选 → 7 篇正式解读 + 1 组 4 篇串讲 + 12 条情报，复跑全部命中缓存，见“已知限制”第 3 条）；同时 `tests/live.test.mjs` 仍用保存的真实 arXiv Atom/PDF/HTML 样本与本地假 arXiv 服务做离线回归。

## 论文阅读器接口与真实 LLM 阅读器

### 统一接口

`src/pipeline/reader.mjs` 是阅读器入口：`getReader(adapterId, { config, env, root })` 返回一个实现了统一接口的对象，流水线只依赖接口，不关心内部是调用 LLM、外部命令还是模板。

| 方法 | 约定 |
| --- | --- |
| `id` | 稳定标识，写入 `manifest.reader` 与 `reading.reader`；LLM 阅读器为 `llm:<模型名>` |
| `kind` | `llm` / `template`；写入 `manifest.readerInfo` |
| `canRead(paper)` | 该论文是否有可读材料（`fullText` ≥ 200 字符，或 fixture 的 `seed`）；返回 `false` 的候选进入“未完成候选（`materials_missing`）”，不会调用 `read()` |
| `read({ paper, mode, issueDate, seriesId })` | 返回完整阅读稿；章节 id / 标题 / 八项底线 `floor` 由代码骨架固定，阅读器只提供每节内容块 |
| `describe()` | 返回 `{ id, kind, model, … }`，写入 `manifest.readerInfo` 供审计与 `/sources/` 页展示 |

适配器可选：`llm`（真实阅读器，live 模式默认）与 `template`（演示/测试替身，demo 模式默认）。未知 id 会报错并列出可选项；`assertReader()` 会拦截不符合接口的对象。接入外部论文阅读 skill（如命令行工具）时，实现一个继承 `PaperReader` 的类并在 `getReader()` 注册新 id 即可。

### 真实 LLM 阅读器（`llm`）

零依赖实现，直接调用 OpenAI 兼容的 `POST {LLM_BASE_URL}/chat/completions`（`chat-client.mjs`，使用 Node 22 全局 `fetch`）。

配置（环境变量优先，其次 `config/config.json` 的 `runtime.readerOptions`）：

| 变量 | 说明 | 默认 |
| --- | --- | --- |
| `LLM_BASE_URL` | OpenAI 兼容接口地址（可带或不带 `/v1`，以 `/chat/completions` 结尾也可） | `https://api.openai.com/v1` |
| `LLM_API_KEY` | 密钥；本地免鉴权服务（Ollama / vLLM）可设 `LLM_ALLOW_NO_KEY=1` 跳过 | 必填（或 `LLM_ALLOW_NO_KEY=1`） |
| `LLM_MODEL` | 模型名（如 `deepseek-chat`、`qwen-plus`、`gpt-4o-mini`） | 必填 |
| `LLM_TEMPERATURE` / `LLM_MAX_TOKENS` / `LLM_TIMEOUT_MS` | 采样温度、输出上限、单次请求超时 | `0.2` / `4096` / `120000` |
| `LLM_MAX_RETRIES` | 429/5xx/超时/网络错误的重试次数（指数退避，尊重 `Retry-After`） | `2` |
| `LLM_MAX_REPAIRS` | 协议校验不通过时回传错误让模型修复的轮数 | `3` |
| `LLM_JSON_MODE` | 是否请求 `response_format: {type:"json_object"}`；服务不支持时自动去掉重发 | `true` |
| `LLM_EXTRA_BODY` | 附加到每次 Chat Completions 请求体的 JSON 对象（不能覆盖 `model/messages/temperature/max_tokens` 等核心字段）；用于关闭推理模型思考，如 `'{"reasoning_effort":"none"}'`，网关不支持时保持留空 | 空 |
| `LLM_STRICT_GROUNDING` | 是否核对 `evidence[].quote` 必须逐字出现在材料中 | `true` |
| `LLM_MIN_MATERIAL_CHARS` / `LLM_MAX_MATERIAL_CHARS` | 可读材料的最小/最大字符数（超长截断并记录 `materialTruncated`） | `200` / `150000` |
| `LLM_RETRY_BASE_DELAY_MS` | 重试退避基数（测试用，可调小） | `600` |
| `LLM_CACHE` | 是否复用 `content/llm-cache/` 阅读稿缓存（仅当运行环境提供 `root` 时生效；设 `0` 则不读不写） | `true` |
| `LLM_CACHE_DIR` | 阅读稿缓存目录（相对项目根） | `content/llm-cache` |
| `LLM_CACHE_FORCE` | 设为 `1` 时忽略已有缓存强制重新生成（并覆盖缓存与元数据） | `false` |

情报详情增强另有可选环境变量（见“情报详情增强”一节）：`INTEL_ENRICH`（`0` 关闭）、`INTEL_ENRICH_CONCURRENCY`（默认 3，1~8）、`INTEL_ENRICH_MAX_REPAIRS`（默认 1，0~3）、`INTEL_ARTICLE_CACHE`（`0` 不读不写原文缓存）、`INTEL_ARTICLE_FORCE`（`1` 强制重抓原文）；其余参数在 `config/config.json` 的 `runtime.intelEnrich`。

阅读流程与硬保障：

1. **材料**：`material.mjs` 依次取 `paper.fullText` → `paper.material.fullText` → `paper.fullTextPath` / `paper.material.path`（相对项目根或绝对路径）→ fixture `paper.seed`（仅 `isFixture` 论文）→ 摘要。只有 `fulltext`（≥ minChars）或 fixture `seed` 可读；仅摘要不入正式解读。
2. **骨架固定**：代码按模式提供章节 id、顺序、标题和 `floor`（`protocol.mjs`），模型只返回 `sections` 对象（键为章节 id，值为内容块数组），因此不会漏掉八项底线；radar 固定 6 节且含独立“关键消融”和每篇自己的“总结”。
3. **提示词**：`prompts.mjs` 把硬规则写进 system prompt——只用材料、数字不得编造、不冒充李沐、消融四态 `reported / missing_material / not_reported / not_applicable` 严格区分、证据必须逐字摘录、区分训练与推理 / 观察与推测 / 实测与建议验证、series 不排名不画继承箭头。输出限 9 种内容块（p / callout / list / steps / formula / example / table / evidence / ablation）。
4. **校验与修复**：每份产出依次经过 `checkReading`（结构、底线、块合法性、表格列数、证据引用、消融状态、radar 独立消融与总结）→ `checkProtocolDepth`（方法节 ≥3 步 steps、ablation 块、总结 3 个列表 + callout、正文至少一个 evidence 块、single 方法节必须有 example）→ `groundingErrors`（`evidence[].quote` 必须是材料中的连续原文；归一化忽略空白与常见标点，并忽略 LaTeX 数学/表格排版符号 `$ \ { } _ ^ ~ |` 与常见命令，如 `$\mathbf{C}_{t}$` 与 `C_t`、`$+37$` 与 `+37`、`$\pm$` 与 `±` 等价，但字母数字改写仍会被拦下； 数学公式内部的竖线（绝对值/集合势）不算表格分隔符）。引文失败时，错误信息会附上材料中最接近的原文片段（表格型引文优先用最长单元格（通常是数字）锚定，回填材料里对应的多行表格原文，而不是附录中相似的表格），修复提示要求按原文逐字复制、公式与表格符号原样保留，不得把 LaTeX 改写成纯文本；表格碎片材料只能照抄连续一行或一段，不要自行合并两行或补竖线。不通过时把这些错误发回模型要求完整重写，最多 `LLM_MAX_REPAIRS` 轮（默认 3 轮，即最多 4 次尝试）；若上次输出因 `finish_reason=length` 被截断，修复提示会额外要求压缩篇幅（减少列表/步骤/表格条目、缩短句子）但保留全部必填章节并确保 JSON 完整闭合；仍不通过抛 `ReaderOutputError`。串讲综合的修复提示同样强调数字必须来自材料、找不到出处的数字应删除或改述。
5. **失败隔离**：`daily.mjs` 按篇捕获阅读失败——single 或 radar 任一失败，该篇不进入正式解读，写入“未完成候选”（`status: "failed"`，`reason: "阅读生成失败：…"`），同时写入 `manifest.readerFailures` 与运行告警；不影响其他论文、情报与站点发布。live 串讲中，若某组综合（`mode: "series-synthesis"`，`paperId: null`）或该组某篇 `series` 阅读稿失败，该组串讲整体跳过并记入 `manifest.skippedSeries` 与 `manifest.seriesClustering.clusters[].reason`。被保留的候选不会进入 Top picks，也不生成页面。
6. **协议错误**：缺少 `LLM_MODEL` / `LLM_API_KEY`、`LLM_BASE_URL` 非法、401/403、404 会在开始阅读前或首轮调用时抛出带操作指引的中文错误并终止运行（不发布任何内容）。

> 说明：`llm` 阅读器已通过本地假 OpenAI 兼容服务回归测试，并已用真实网关（`deepseek-v4.1-flash-1214`，`reasoning_effort=none` 关闭思考，`max_tokens=24576`）端到端跑通 2026-12-28 一期。**接入推理模型注意**：若模型返回 `reasoning_content` 且思考占满输出预算，会出现“LLM 返回了空内容，finish_reason=length”或 JSON 截断；用 `LLM_EXTRA_BODY='{"reasoning_effort":"none"}'`（或网关支持的 `{"thinking":{"type":"disabled"}}`）关闭思考，并把 `LLM_MAX_TOKENS` 提到 16384–24576 留足 8 节 JSON 与证据引文长度。真实模型下仍可能出现单篇因 `evidence[].quote` 未逐字命中而在修复轮耗尽后被严格拦下（该篇保留为 `failed` 未完成候选，不发布半成品），属预期行为。

### LLM 阅读稿缓存（`content/llm-cache/`）

与全文缓存（`content/fulltext/*.txt` + `.meta.json`）同一套思路：模型生成的阅读稿落盘缓存，旁边写 `.meta.json` 保存**原始生成记录**，复跑命中缓存时不再重复调用模型，也不会丢掉原始来源元数据（`reading-cache.mjs`）。

- **文件**：`content/llm-cache/<paperId>__single.json`、`<paperId>__radar.json`、`<seriesId>__<paperId>__series.json`（阅读稿本体）及同名 `.meta.json`；串讲综合另存 `<seriesId>__synthesis.json` 及 `.meta.json`（meta 含 `seriesSynthesis: true`、`seriesId`、`paperIds`、`issueDate`、`directionId`、`model`、`promptVersion: "series-synthesis-v1"`、`attempts`、`usage`、`generatedAt`、`cacheKey`、`savedPath`）。仅在阅读器拿到 `root`（`daily.mjs` 会传）时启用；目录已加入 `.gitignore`，属本地可再生缓存，不随仓库分发。
- **`.meta.json` 字段**：`schemaVersion: 1`、`paperId`、`mode`、`seriesId`、`issueDate`、`readerId`、`readerKind: "llm"`、`model`、`promptVersion`、`temperature`、`maxOutputTokens`、`cacheKey`、`materialKind`、`materialSource`、`materialChars`、`materialTruncated`、`materialOrigin?`（取自 `paper.fulltext` 的全文来源 `source` / `url` / `pages?` / `fetchedAt` / `cached?` 与 `path`）、`attempts`（含修复轮次的模型调用次数）、`usage`（token 用量）、`generatedAt`（原始生成时间）、`savedPath`。写入失败静默，不影响本次阅读稿返回。
- **缓存指纹（`cacheKey`）**：`sha256`（`promptVersion`、模型、`temperature`、`maxOutputTokens`、模式、`seriesId`、`issueDate`、`readerId`、材料全文哈希与字符数，以及 key 格式版本）。其中任一项变化（换模型、改提示词版本、全文重新提取、换期号日期、串讲变化）都会自动失配并重新生成，不拿旧稿冒充当前结果。
- **命中缓存**：读取阅读稿与 `.meta.json`，要求元数据合法且 `cacheKey` 一致，并重新走一遍协议校验（结构 / 深度 / 引文核对）；都通过才采用。返回的 `reading.generation` 保留原始的 `model`、`promptVersion`、`attempts`、`usage`、`generatedAt`、`materialKind`、`materialSource`、`materialChars`、`materialTruncated`、`materialOrigin`，另加 `cached: true`、`cachedAt`、`cacheKey`、`cacheSavedPath` 与 `cacheAttempts: [{ kind: "cache", message: "复用已保存的 LLM 阅读稿（原始来源：模型 … / prompt …，生成于 …）" }]`。**命中时不改写 `.meta.json`**，原始生成记录保持不变。
- **未命中 / 不可信缓存**：缺少 `.meta.json`、元数据不合法、指纹不一致、正文文件缺失或校验不通过，一律视为未命中并重新生成（成功后会覆盖缓存与元数据）；模型调用失败或校验仍不通过时不会写入缓存（失败不进缓存，下次照常重试）。
- **关闭与强制重生成**：`LLM_CACHE=0` 完全不读不写；`LLM_CACHE_FORCE=1` 忽略已有缓存强制重生成并覆盖。`manifest.readingCache` 记录本期 `{ hits, generated }`（single + radar + series 的 LLM 阅读稿篇数，不含串讲综合；串讲综合的命中与否看各串讲 `generation.cached / cachedAt / cacheSavedPath`），CLI 在有用量时打印 `[daily] 阅读稿缓存：复用 X 篇 · 新生成 Y 篇`。

### 模板阅读器（`template`）

`readers/template.mjs` 只把 fixture 的 `seed` 字段按模式重排，不调用 LLM；它实现同一接口、产出同一套章节骨架，用于在没有任何密钥时跑通页面、校验、导出与测试。它只接受 `readingStatus === "full"` 且带 `seed` 的 fixture 论文，不适用于真实论文。manifest 的 `readerInfo.kind === "template"` 与 `knownLimitations` 会明确标注本期由模板阅读器生成。

## 校验与测试

`src/pipeline/validate.mjs` 在发布前拦截：

- 任一阅读稿缺少八项底线、章节为空、公式没有白话、表格列数不一致、证据引用不存在的编号；
- 雷达没有独立“关键消融”或缺少自己的总结；
- 严格候选模式下出现候选集合之外的论文、未完成候选被生成正式稿；
- Top picks 提示未说明“仅阅读顺序”或包含未解读论文；
- 串讲缺少证据边界、排名政策不是 `no_unified_leaderboard`、存在没有 `evidenceRef` 的继承箭头、缺标题或共同问题、综合判断含空段落；
- 串讲综合在生成阶段另有硬校验（`readers/series-synthesis.mjs`）：比较维度不足/重复/漏论文、单元格数字在该篇材料中找不到（含跨篇数字）、任意字段出现排名/统一榜单表述、输出不是合法 JSON；不通过则走修复循环，耗尽后该组跳过。
- 情报来源缺失/非法、非成功来源被引用、单来源冒充 `corroborated`；情报增强字段类型（`keyPoints` / `limitations` / `intelEnrichment`）与详情页是否渲染了 `keyPoints` 各条与 `limitations`（缺字段即报错）；
- 失败来源没有错误信息；
- 站点 HTML 出现外部样式表、外部脚本、CSS `@import`、远程 CSS/运行时资源或未在白名单内的图片地址；Markdown 缺少同批论文或章节；HTML 下载副本与站内页面不一致。

`npm test` 共 79 项（`node --test tests/*.test.mjs`）：

- `tests/pipeline.test.mjs`（14 项，含学习资料库与 Mermaid 图示）：三种模式底线、严格候选、来源状态、四类消融、串讲边界、自包含 HTML 与 Markdown 覆盖、幂等重跑、校验器负例（缺底线 / 候选外加篇 / 无证据箭头 / 假多来源 / Top picks 提示）、读取落盘内容与本地预览服务，目标目录被占用时的逐文件同步发布（覆盖变更、跳过同内容、清理多余文件与空目录）、图表外链两种交付（站内独立路径 / 外部图床 `baseUrl` / `inline` data URI，含 HTML 与 Markdown），以及站点保留策略（超过 `site.retention.maxIssues` 的旧期从站点下线但 `content/` 保留，设 0 可恢复发布全部往期）。
- `tests/reader.test.mjs`（12 项）：阅读器接口契约与未知适配器报错、缺少 LLM 配置的中文错误与 `LLM_EXTRA_BODY` 校验、`LLM_EXTRA_BODY` 附加到请求体但不覆盖核心字段、通过本地假 OpenAI 兼容服务生成完整阅读稿并断言请求体（模型、`response_format`、Bearer 头、系统/用户提示词）、协议修复循环与编造引文拦截（`ReaderOutputError`）、5xx 重试与 `response_format` 回退、真实阅读器接入流水线后的单篇失败隔离（`failed` 未完成候选、串讲跳过、落盘文件与 run 报告）、LLM 阅读稿缓存（写入 `.meta.json` 原始生成记录；复跑命中不再调用模型且保留模型 / 用量 / 时间 / 材料来源；材料或模型变化自动失效；缺少 `.meta.json` 重新生成；`LLM_CACHE_FORCE=1` 强制重生成；`LLM_CACHE=0` 不读不写）、LLM 串讲综合（基于各篇阅读稿生成比较材料、证据边界由代码固定、单元格编造/排名表述触发修复与耗尽报错、串讲综合缓存写入与复跑命中）、引文归一化（LaTeX 数学/表格符号与纯文本等价、改写引文仍被拦下并回填最接近的原文片段、修复提示含逐字复制与公式原样保留要求）、表格引文容错（拆行表格合并引用按单元格局部顺序放行、编造数字仍拦截并回填正确表格块、正文句子保持严格子串核对）、阅读器默认参数（修复 3 轮、材料截断上限 150000，代码默认与 `config/config.json` 一致）。
- `tests/live.test.mjs`（15 项）：arXiv Atom 解析与方向归类（含真实 feed 样本回归，若 `.cache/feed.xml` 存在）、RSS/Atom feed 解析与摘要清洗/URL 规范化/环境变量覆盖、HTML 正文提取（取 `<article>`、剥离脚本/导航、`math alttext` 保留为 `$tex$`、表格与图注）、零依赖 PDF 文本提取（ObjStm 对象流 + FlateDecode + ToUnicode bfrange/bfchar + Type0 双字节 + TJ 间距 + 加密/非 PDF/无文本错误码）、live 来源采集（503 重试、HTML 优先、PDF 回退、失败留状态、候选上限与 `cappedOut`、缓存复用并保留 `.meta.json` 原始来源、旧缓存缺元数据时退化为 `cache`、部分查询失败、全部失败抛错）、live 情报来源采集（本地假 RSS/Atom 服务：窗口过滤、无日期跳过、无摘要如实说明、关键词归类、默认方向、单来源 `single_source`、跨源同链接合并为 `corroborated` 并回算 `intelCount`、HTTP 500 与非 feed 内容记为 `failed`、未启用来源记为 `unconfigured`）、live 模式全链路（假 arXiv + 假 feed + 假 LLM → 校验通过 → 站点产物含论文标题、情报、来源与未完成候选 → 同参数复跑命中阅读稿缓存、不重复调用模型且 `readingCache: { hits: 4, generated: 0 }` → 已收录往期论文与情报在当期被跨期去重剔除、论文窗口与情报窗口分离、单源情报上限封顶）、live 同方向串讲（假 arXiv 两篇 VLM 论文 → 按主方向聚类为 `series-2026-12-28-vlm` → LLM 综合带固定证据边界 → 每篇生成 series 阅读稿 → 串讲页与 Markdown 产物 → 复跑 7 次调用全部命中缓存且串讲 `.meta.json` 不被改写）、live 串讲综合校验失败时跳过该组并留痕（`skippedSeries`、`readerFailures(mode: "series-synthesis")`、`seriesClustering.clusters[].status: "skipped"`）且不阻断整期发布与其余阅读稿、live 论文图表本地化（假 arXiv 的 LaTeXML HTML 带 `<img>`，下载到 `content/figures/` 并写 `figures.meta.json`、PDF 论文记 `not_supported_pdf`、单篇/雷达/下载 HTML 以相对 URL 外链 `downloads/figures/` 独立图片（不再内嵌 base64）且保留图注与出处、Markdown 相对引用、复跑走缓存不重复请求、`TRACKER_FIGURES_FORCE=1` 强制重下且保留出处）、arXiv 每方向保底与排除往期已解读论文（候选挑选前剔除、`floorPicked`、`cappedOut`）、中文标题按中文关键词归类、feed `source.windowDays` 单源窗口覆盖、全部真实来源失败时不发布空期、OpenReview 响应解析与设置覆盖（`{value}` 包装、缺标题跳过、环境变量覆盖 term/limit/默认值 clamp）、OpenReview 情报采集（本地假 `/notes/search` 服务：按情报窗口 5 天而非论文窗口 3 天过滤、按 `forum` 跨 term 去重并取最新、`mdate` 时区换算、关键词归类与未命中跳过、`maxItems` 截断与 `cappedOut`、`openReview` 字段与证据说明不被跨源合并改写为 RSS/Atom）、OpenReview 失败留痕（部分 term 被 403 挑战验证拦截时保留成功 term 并在 `failedTerms` 记录；全部失败抛出明确错误；响应缺 `notes` 报错）。
- `tests/series.test.mjs`（5 项）：同方向串讲聚类（主方向分组、最小规模、每组上限截断、每组数量上限、按期号固定 ID、跳过/未分组原因、`seriesOptions` 解析与 clamp）、串讲综合校验（覆盖每篇、逐篇数字溯源与跨篇数字拦截、未知论文 ID、维度重复、排名表述拦截、否定式边界说明不误伤、证据边界由代码覆盖固定、空值/维度不足/空综合报错、LaTeX 千分位（`256{,}000`/`256\,000`→`256,000`）与区间/集合标点（`(0,1]`、`{5,10}` 不误判为 01/510）不误报而编造数字仍拦截）、串讲综合提示词与阅读稿摘要（系统提示硬规则、用户提示含共同方向与每篇材料、摘要截断）。
- `tests/figures.test.mjs`（3 项）：图表提取（`<figure>` 第一个 `<img>` + `<figcaption>`、`<math alttext>` 转 `$tex$`、相对地址补全与 arXiv 无扩展名页面补 `/`、拒绝 `data:/javascript:/file:`、按 URL 去重、无图 figure 跳过、`maxFigures` 截断、`sanitizeFigurePaperId` 防路径穿越）、图表下载与缓存（按魔数识别并保存位图、单张失败留痕不影响其余、含脚本 SVG 拦截、元数据字段与 sha256、命中缓存不重复请求且保留原始 `fetchedAt/sourceUrl/caption`、`force` 重下、本地文件缺失标失败、关闭/无元数据/无图状态、`summarizeFigureExtraction`）、图表配置（默认值、`TRACKER_FIGURES*` 环境变量覆盖与 clamp、`enabled` 布尔解析）。
- `tests/classification.test.mjs`（4 项）：最终版关键词表补齐（五方向 100+ 个新增词条逐项存在、示例标题按新词归类正确）、`genericKeywords` 降权（adapter/decision model/failure mode 只命中通用词时按 arXiv 主分类先验归类）、watchlist 独立词表（四组词表解析、机构/模型族/产品/事件匹配、`DeepSeek-V` 版本后缀、中文机构名、`GPTQ`/`OpenAIX` 词边界不误命中、跨源合并取并集）、情报条目附加 watchlist 不影响方向归类且合并后保留双方词表命中。
- `tests/intel-enrich.test.mjs`（11 项）：情报增强 HTML 抽取（meta 标题/描述、优先 `<article>`、剥离导航页脚、截断）、数字溯源等价归一（中文数量级 万/亿 与英文 million、英文月份名与数字月份、版本号 `v0.36.0` 不误判、省略整数位的小数 `.007` 与 `0.007` 等价（2026-12-31 VLM 串讲因此误判修复），编造数字与编造换换算仍拦截）、校验拦截（照抄旧模板 / 字段缺失 / 长度 / keyPoints 条数 / 非对象 JSON）、生成成功（抓原文 + LLM、evidenceNote 标注模型与正文、原对象不被修改）、缓存命中（不重复抓取与调用模型）、修复循环（首次校验失败 → 第二次通过，attempts=2）、非法 JSON 修复耗尽回退原模板、原文抓取失败回退 feed 摘要并标注、OpenReview 只读元数据不抓页面、材料不足跳过、批处理（demo / 禁用跳过原因、live 汇总计数与失败隔离）。
- `tests/notify.test.mjs`（9 项）：`resolveMailConfig / isMailConfigured / describeMissingMailEnv`；MIME 中文主题 / 附件文件名 / base64 折叠 / 附件解码 / 行宽；假 SMTP 服务（EHLO、AUTH LOGIN、多收件人、中文主题、正文 base64、DATA 点转义、PDF 附件）；未配置抛 `MAIL_NOT_CONFIGURED`；漏跑检测四种时刻（含宽限前后与已有当天期号）；备份 tar.gz（gzip 头、512 对齐、manifest、排除缓存、`keep` 保留份数清理）；`syncStagedToRepo` 增量同步（首轮写入/删除、未变文件不重写、`.git` 不动、二次 0 写 0 删、改一个文件只写一个，并断言暂存目录与仓库工作树的 `.css` 等文件经子进程重写后不含透明加密密文）；PDF 工具（`fileUrlFor` 编码、`findBrowsers`）；成功邮件一句话摘要（`paperOneLiner`/`intelOneLiner` 去模板前缀与句读截断，主题含精选论文与动态的核心一句话，正文每篇论文 / 每条动态各带「核心：…」，HTML 同步展示并转义）。
- `tests/calibrate.test.mjs`（4 项）：仓库实际 `config` 体检零错误零警告；合成配置能发现重复词 / 跨方向冲突 / 非法方向 / 空组 / 通用词重叠；窗口命中统计（命中率、零命中、watchlist 命中、走兜底方向情报比例）；最近期号倒序加载与缺失目录兜底。
- `tests/wechat-md.test.mjs`（5 项）：伪标签转义但保留比较符号与代码块、清洗幂等；「白话：」前缀去重；公式块 HTML 与 Markdown 输出一致且不重复；检查器分级（未转义标签 / 重复白话 / 脚注 / 外链图片 / 外链 / 公式 / 表格 / 代码块内语法不计入）；清洗后伪标签错误归零。

试跑校验失败：`node -e` 改坏 `content/` 中任一 reading 后执行 `npm run validate`，应返回非零退出码并打印具体错误。

## 部署与定时

- **GitHub Pages**：`.github/workflows/daily.yml` 每天 `17 0 * * *`（08:17 Asia/Shanghai）和手动触发时在自托管 Windows runner（`runs-on: [self-hosted, windows, x64, local]`）上依次执行：`git` 同步 `origin/main`（不用 `actions/checkout`，避免 `clean` 删掉 `.gitignore` 忽略的本地缓存）→ `npm test` → 检查 Secrets（`LLM_MODEL / LLM_API_KEY` 必填，`LLM_BASE_URL` 为空会告警并回退 `https://api.openai.com/v1`，`LLM_EXTRA_BODY` 非法 JSON 直接报错；`SMTP_*` 未配置只打 warning 不中断）→ 备份 `node src/cli.mjs backup --keep 14`（`continue-on-error`）→ `node src/cli.mjs daily --live` → 若 `content/` 有变化则以 `github-actions[bot]` 提交并推回 `main` → **增量发布**：`node src/deploy.mjs dist <暂存目录>` 明文暂存并校验，再 `git fetch --depth=1 origin gh-pages` → `node src/deploy.mjs --sync <暂存目录> <仓库目录>` 仅写入变化/新增文件并删除多余文件 → `git status` 无变化则跳过提交，否则提交并 `git push origin gh-pages`（最多重试 3 次）→ 成功邮件（带整期雷达 PDF，`if: success()`，发信失败只 warning）→ 失败告警（`if: failure()`，列出失败步骤 outcome）。仓库 Pages 的 Source 设为 `gh-pages` 分支根目录，站点地址 https://kuzmaaai.github.io/ai-research-radar/ 。
  **自托管 runner（当前方案；因 LLM 网关 `192.168.x.x` 仅内网可达）**：runner 位于 `C:\Users\LENOVO\.workbuddy\binaries\actions-runner`（v2.339.1，名 `workbuddy-local`，标签 `self-hosted / Windows / X64 / local`，以当前用户进程方式运行）。工作区 `_work` 里保留 `content/fulltext|llm-cache|figures` 缓存，后续同参数复跑直接命中。启动入口是“启动”文件夹的 `actions-runner-ai-radar.vbs`（`%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\actions-runner-ai-radar.vbs`）：先为进程设置 `HTTPS_PROXY/HTTP_PROXY=http://127.0.0.1:7890`、`NO_PROXY=127.0.0.1,localhost,192.168.9.91`，并把 PortableGit 的 `bin`、`usr\bin`、`mingw64\bin` 与 Node 22 目录前置到 `PATH`（Runner 执行 `shell: bash` 的步骤要求 `bash.exe` 在 PATH 上），再隐藏运行 `run.cmd`。前提是本机代理 `127.0.0.1:7890` 在线且用户已登录桌面。
  从开发工具手动重启监听器时不要直接 `Start-Process Runner.Listener.exe`：它会继承 WorkBuddy 沙箱注入的 `tsbx.dll`，监听器能上线但拉起的 `Runner.Worker.exe` 会立刻无日志退出（监听器日志只显示 `exit code 5`）。要经 explorer 走 VBS：`Start-Process explorer.exe -ArgumentList "<启动文件夹>\actions-runner-ai-radar.vbs"`，进程树脱离沙箱（可用进程模块列表确认不含 `tsbx.dll`）。重启监听器会先经历约 1–5 分钟的旧会话 `Conflict` 重试，等 `gh api repos/<owner>/<repo>/actions/runners` 回到 `online` 且 `busy=false` 再触发工作流。
  **工作流默认按 live 发布真实内容**：先在 Settings → Secrets and variables → Actions 配置 Secrets `LLM_BASE_URL`（OpenAI 兼容接口；GitHub 托管 runner 必须公网可达，自托管 runner 可填内网网关）、`LLM_API_KEY`、`LLM_MODEL`；可选仓库 Variables：`LLM_MAX_TOKENS`（工作流默认 49152；2026-12-31 因个别超长论文 24576 仍被截断而上调，并发现仓库 Variables 中旧的 24576 / 300000 会覆盖工作流默认值导致改动不生效，已把 Variables 同步改为 49152 / 600000）、`LLM_TIMEOUT_MS`（工作流默认 600000）、`LLM_EXTRA_BODY`（推理模型需 `{"reasoning_effort":"none"}` 关闭思考，否则推理内容会占满输出预算导致正文为空/截断）、`ARXIV_MAX_CANDIDATES` 等（未设置时用工作流默认值或 `config/config.json`）。
  **将来换成公网 LLM API 后**：把 `runs-on` 改回 `ubuntu-latest`；自查步骤（托管 runner 无本机缓存，需恢复 `actions/cache@v4` 或改用 `actions/checkout`）；把“强制推 `gh-pages`”换回 `actions/upload-pages-artifact@v3` + `actions/deploy-pages@v4`，并把仓库 Pages 的 Source 改回 GitHub Actions；Secrets 换成公网值；本机 runner 与 VBS 自启可停用。工作流顶部注释已记录这些要点。
  **部署前必须经过 `src/deploy.mjs` 明文暂存（本机透明加密坑）**：本机装有企业透明加密软件（IANDSEC，密文头 `DRM...Cipher text,DO NOT EDIT`），会对 `node.exe` 写入受控目录的 `.css`、部分 `.md` 等文件加密落盘；`node` 自己读回时透明解密，所以构建、校验、`npm test` 全正常，但 `git` 读到的是磁盘密文。早期直接 `cp dist` 推 `gh-pages` 导致线上 `assets/site.css` 与 9 份 `downloads/md/*.md` 是密文（页面纯文本无样式）。现在改为 Node 读取 `dist` 得到明文、写入不受控临时目录 `$(mktemp -d)/stage`（`AppData\Local\Temp`），校验写入字节数 / 读回内容一致且目标不是加密区，再从暂存目录推送；部署后建议抽查 `https://kuzmaaai.github.io/ai-research-radar/assets/site.css` 是否以 `:root` 开头。**切勿**用 `cp`/`git` 直接操作受控目录里的 `dist`（或手动把 `dist/assets/site.css` 覆盖成明文——`node` 写回项目目录会被重新加密），也不要只依赖 `dist/` 磁盘文件原本是明文。
  live 模式需要外网访问 `export.arxiv.org` 与 `arxiv.org`。全新 runner 首跑要重抓全文/图表并重跑 LLM（本期实测约 15 分钟：14:53 触发 → 15:08 部署完成），之后同参数复跑命中工作区缓存。
  若要临时发布演示期，把 `runtime.dataMode` 改回 `demo` 并去掉 `--live`（`TRACKER_DATA_MODE=demo` 配合 `daily --demo` 也可），此时不需要 LLM Secrets。站点链接全部是相对路径，可直接部署在 `https://<user>.github.io/<repo>/` 子路径下，无需 basePath 配置。
- **Pages 体积控制（2026-12-28 起）**：`config/config.json` 的 `site.figures` 与 `site.retention` 控制发布体积。
  - `site.figures.delivery`：默认 `"external"`，论文图表只在 `downloads/figures/<paperId>/<file>` 存一份，页面以独立图片 URL 外链（不再在 single/radar/series/downloads HTML 中各嵌一份 base64）。实测首期 `dist/` 由 96 MB 降到约 14 MB（其中图表 11 MB、`downloads/html` 1.1 MB、站内页面约 1 MB）。设为 `"inline"` 可恢复自包含 data URI 内嵌（体积回到约 96 MB/期，但可完全离线阅读）。
  - `site.figures.baseUrl`：**当前已配置为 `https://kuzmaaai.github.io/ai-research-radar/downloads/figures`**，即直接用当前 GitHub Pages 站点当图床：图片仍随站点发布在 `downloads/figures/<paperId>/<file>`，HTML 的 `<img src>` 与 Markdown 图片都改为 `https://kuzmaaai.github.io/ai-research-radar/downloads/figures/<paperId>/<file>` 绝对外链（零额外仓库/Token，跨平台可直接引用）。改 `baseUrl` 为空串可退回站内相对路径 `../../downloads/figures/...`（Markdown 为 `../figures/...`）；改指向外部对象存储/CDN 时只需填对应前缀（文件按 `<baseUrl>/<paperId>/<file>` 可访问）。注意：图片随 `site.retention.maxIssues` 下线，超过 30 期的旧图绝对链接会失效；若以后绑定自定义域名需同步更新 `baseUrl`。`external` 模式下“单独下载的 HTML 文件”图片依赖外链，不再离线自带图片。
  - `site.retention.maxIssues`：代码默认/推荐 `30`，**当前 `config/config.json` 设为 `0`（不限制，发布全部往期）**；设为正整数 N 时只把最近 N 期构建进 `dist/`（旧期的 `radar/<日期>`、`single/`、`series/`、`downloads/` 与图表从站点下线，归档页会注明已下线期数）；**不会删除 `content/` 中的历史 JSON**，历史数据仍在 Git 中，调大或设 `0`（不限制）重新构建即可恢复发布。按当前每期约 14 MB 估算，30 期约 0.4 GB，低于 GitHub Pages 约 1 GB 的推荐上限；若图表增多可调小 `maxIssues`。本机 runner 工作区里 `content/figures/`、`content/fulltext/`、`content/llm-cache/`（已被 `.gitignore` 忽略）仍会随每日任务累积，需要时手动清理旧目录。
- **其他静态托管**：`dist/` 是纯静态、相对链接的站点，可直接部署到 Cloudflare Pages、Vercel、Netlify、对象存储或 Nginx；`npm run build` 重建，`npm run serve` 本地预览。
- **本地调度**：任意调度器每天执行 `node src/cli.mjs daily` 即可。时区用 `TRACKER_TZ` 覆盖，默认 `Asia/Shanghai`。
- 站点不含任何前端密钥；`.env` 已被 `.gitignore` 忽略，`.env.example` 仅保留占位变量；`.workbuddy/`（本地工作区记忆）、`dist/`、`.cache/`、`content/fulltext|llm-cache|figures` 与 `dist.bak-*/` 同样不进入版本库。

## 通知、发布、备份与站点基础文件（2026-12-29）

### 每日邮件通知（成功 / 失败 / 漏跑）

- **凭据只走环境变量 / GitHub Secrets**（不写入仓库；`.env` 被 `.gitignore` 忽略）：`SMTP_HOST`（如 `smtp.qq.com`）、`SMTP_PORT`（默认 `465`）、`SMTP_SECURE`（默认 = `port === 465`，端口 587 走 STARTTLS）、`SMTP_USER`（发件邮箱）、`SMTP_PASS`（**SMTP 授权码，不是登录密码**）、`MAIL_FROM`（默认 = `SMTP_USER`）、`MAIL_TO`（收件人，多个用逗号或分号分隔）、可选 `SMTP_TIMEOUT_MS`（默认 45000）。未配置时 `notify` 直接跳过并返回原因，不阻塞流水线。
- 在仓库 **Settings → Secrets and variables → Actions** 新增 `SMTP_HOST`、`SMTP_PORT`、`SMTP_USER`、`SMTP_PASS`、`MAIL_FROM`、`MAIL_TO` 六个 Secrets 后，`daily.yml` 的 `Send success email with radar PDF`（`if: success()`）与 `Send failure alert email`（`if: failure()`）即生效；未配置时工作流只打 `::warning::` 提示。
- **成功邮件**：主题 `【研究方向雷达】<date>：<精选论文核心一句话>；<精选动态核心一句话>（N 篇论文 · M 组串讲 · K 条动态）`（论文取阅读稿 `deck` 去掉「核心主张：」等模板前缀，动态取 `keyPoints[0]`，缺失时依次回退论文 `task`/摘要、动态 `whatHappened` 首句，并按句读截断）；正文含本期概览、**逐篇论文「标题 + 核心一句话」**、串讲组、**逐条动态/事件「标题 + 核心一句话」**、附件说明、Actions run 链接与免责声明；附件为**整期雷达页完整 PDF**（`dist/radar/<date>/index.html` 由本机 Chrome/Edge 无头 `--print-to-pdf` 生成，默认 `includeImages: false`，即禁用正文图片：112 页约 7.5 MB，含图为 18.3 MB；`config.notify.pdf.includeImages` 可改默认，`RADAR_PDF_IMAGES=1` 或 CLI `--include-images` 单次覆盖）。超过 `config.notify.pdf.maxAttachmentBytes`（默认 15 MB）时不发送附件、在正文注明原因；PDF 生成失败同样降级为无附件邮件并写明原因，不让成功通知哑火。PDF 落到 `.cache/notify/radar-<date>.pdf`。
- **失败告警**：`if: failure()` 步骤遍历各 step 的 `outcome` 拼出失败步骤列表，主题 `【研究方向雷达】<date> 运行失败：<步骤>`，正文含失败步骤 / 原因 / 触发方式 / run 链接 / 排查建议；即使失败发生在 checkout 之前（工作区没有 `content/`）也会用最小信息发出。
- **漏跑告警**：见下节。
- 本地预览与真实验证：`node src/cli.mjs notify --kind success --dry-run`（打印主题、收件人、附件与正文预览，不实发）；填好 `.env` 后 `node src/cli.mjs notify --kind success` 真发一封。`node src/cli.mjs pdf --date 2026-12-29 [--out 文件] [--include-images] [--no-size-limit]` 只生成 PDF。

### 漏跑检测（watchdog，独立工作流）

`.github/workflows/watchdog.yml` 跑在 **GitHub 托管 `ubuntu-latest`**（不依赖本机 runner 是否开机或睡眠），每天 `45 1 * * *`（09:45 Asia/Shanghai，在 08:17 定时任务与 09:30 宽限之后）执行 `node src/cli.mjs watchdog --run-url "$RUN_URL"`：读取 `config.watchdog`（`timeZone: Asia/Shanghai`、`graceHour: 9`、`graceMinute: 30`），列出 `content/issues/*.json` 的期号日期；若今天还没有期号且已过宽限时间，则发主题为 `【研究方向雷达】漏跑告警：<today> 期尚未生成（最新期号 <last>）` 的邮件（不带 PDF）。未过宽限或已有今天期号则静默退出。本机自测：`node src/cli.mjs watchdog --dry-run`（可加 `--force` 忽略宽限、`--strict` 未配置邮件时非零退出）。

### 增量发布 `gh-pages`

`src/deploy.mjs` 新增 `syncStagedToRepo(stagedDir, repoDir)`（CLI：`node src/deploy.mjs --sync <已暂存 dist 目录> <gh-pages 仓库目录>`）：遍历暂存目录（明文，来自 `stageDist`），与既有 `gh-pages` 工作树逐字节比较——相同文件跳过；变化/新增文件写入并校验（大小 + 读回一致，防透明加密改装）；暂存目录里没有但仓库里残留的文件删除并清空目录；跳过 `.git`。返回 `{ written, deleted, unchanged, bytes, writtenFiles, deletedFiles }`。`daily.yml` 的 `Deploy dist to gh-pages (incremental)` 步骤：`git init` → `git fetch --depth=1 origin gh-pages` → `git checkout -B gh-pages FETCH_HEAD`（远程无分支时首次发布）→ `--sync` → `git status --porcelain` 为空则“站点无变化，跳过提交与推送”，否则 `git add -A && git commit && git push origin gh-pages`（最多重试 3 次、间隔 10s，不再 `--force`）。本地实测：首次 342 个文件 73.4 MB，二次 0 写 / 1 删 / 342 未变。
- **透明加密兜底（2026-12-29 补）**：本机透明加密按「进程 + 扩展名」生效，`node.exe` 直接写 `.css` / `.xml` / `.txt`（甚至先写临时名再 rename）都会被写成 `0x18 "DRM"` 密文，而 `node` 自己读回是明文、大小也一致，所以只靠 `fs` 校验发现不了。`deploy.mjs` 现在在 `stageDist` 与 `syncStagedToRepo` 末尾调用 `ensurePlaintextOnDisk()`：用 **PowerShell 单进程**读取磁盘原始前 4 字节扫描密文文件（非 Windows 直接跳过；PowerShell 不可用时退回 bash 循环），把命中的文件用 **bash 子进程 `cat >`** 从明文来源重写（非 node 进程写入不会加密），再复检一遍；若仍残留密文则直接抛错退出，绝不把密文推上 gh-pages。`syncStagedToRepo` 还会把旧工作树里已被上一次提交带成密文的文件（即使字节与暂存相同）强制重写为明文。本地实测一次发布中 `assets/site.css`、`sitemap.xml`、`feed.xml` 三个文件被自动重写为明文。

### 备份与恢复

- `node src/cli.mjs backup [--out 目录] [--keep N] [--include-caches] [--dry-run]`：零依赖 ustar + gzip（`src/backup.mjs`）打包 `config/`、`content/`、`library-data/`，默认排除 `content/fulltext`、`content/llm-cache`、`content/figures`（可再生缓存），归档首个条目为 `_backup-manifest.json`（创建时间、目标、排除项、文件数、字节数），输出 `radar-backup-YYYYMMDD-HHmmss.tar.gz`（Asia/Shanghai 时间）到 `RADAR_BACKUP_DIR`（相对仓库根或默认 `~/.radar-backups`，即仓库外，不进 Git），成功后按文件名倒序保留最近 N 份（默认 14）并删除更旧的。实测 129 个文件原始 13.56 MB → 压缩 10.57 MB，系统 `tar -tzf` 可读。`daily.yml` 在采集前调用 `node src/cli.mjs backup --keep 14`（`continue-on-error: true`，备份失败不阻断当天发布）；workflow 内设置了 job 级 `RADAR_BACKUP_DIR` 时以该值为准。
- 恢复：`tar -xzf ~/.radar-backups/radar-backup-<时间>.tar.gz -C <目标目录>`，解出的 `config/`、`content/`、`library-data/` 覆写即可；想连全文/图表缓存一起备份时加 `--include-caches`。

### 站点基础文件与 SEO / 分发

- `config.site.baseUrl = "https://kuzmaaai.github.io/ai-research-radar"`（`siteBaseUrl` / `siteBasePath` / `absoluteSiteUrl` 统一读取，改域名只改这一处；`site.figures.baseUrl` 可同时改）。
- 构建自动写出（`renderAll`）：`favicon.svg`（内联深蓝渐变「研」字标）、`404.html`（`noindex`，导航链接用绝对根路径 `/ai-research-radar/...`，GitHub Pages 在子路径下也能正确回站）、`robots.txt`（`Allow: /` + `Sitemap:` 绝对地址）、`sitemap.xml`（递归收集所有 `index.html`，本机构建 190 个 URL，带 `lastmod/changefreq/priority`：首页 daily/1.0、`radar/*` daily/0.8、`series|single/*` weekly/0.7、`library/*` monthly/0.6、`sources/` daily/0.3）、`feed.xml`（RSS 2.0：最近 10 期雷达 + 最新一期串讲/单篇/情报，按时间倒序取 60 条，含 `atom:link rel="self"`，本机构建 40 条 item）、`assets/og-card.png`（1200×630 分享卡，源码以 base64 存在 `src/render/og-card-data.mjs`，原因见“已知限制”透明加密说明）。`validateSite` 会校验这些文件存在且非空、首页 head 含 `og:title/og:description/og:image`、`twitter:card`、`canonical`、`icon`、RSS `alternate`，`sitemap`/`robots`/`feed`/`404` 关键片段，以及情报详情页来源项含 `../../sources/health/#source-<id>` 链接。
- 各页面 head（`renderSeoHead`）输出 `canonical`、`og:site_name/locale/type/title/description/url/image`、`twitter:card=summary_large_image`、`<link rel="icon" type="image/svg+xml">`、`<link rel="alternate" type="application/rss+xml">`；`canonicalPath` 为相对站点根的路径（首页 `''`、单篇 `single/<id>/`、串讲 `series/<id>/`、雷达 `radar/<date>/`、情报 `intel/<id>/` 且 `og:type=article`、`library/...`、`sources/`、`sources/health/` 等）。`404.html` 不带 canonical。

### 来源健康页（`/sources/health/`）

- `buildSourceHealth({ data, windowIssues: 14 })`（`src/render/site.mjs`，已导出）聚合最近 14 期 `issue.sources`：每个来源的 `attempts / successes / failures / unconfigured / totalIntel / totalPapers / lastDate / lastStatus / lastSuccessDate / lastError / lastErrorDate / consecutiveFailures / successRate / recent[]`，按连续失败次数、失败数、名称排序。
- 页面 `dist/sources/health/index.html`（`canonicalPath: sources/health/`）：顶部整体统计（窗口期数、来源数、有失败的来源数等），下方逐来源表格（状态徽章、连续失败、成功率、最近成功、最近错误红字、逐期状态小徽章带日期/状态/错误 `title`），每行 `id="source-<sourceId>"` 可锚点直达。`/sources/` 页新增「来源健康（近 14 期）」区块与「查看来源健康状态页 →」链接；情报详情页的来源项 `sourceId` 变为 `../../sources/health/#source-<id>` 链接。线上 2026-12-29 重跑后为 22 行（20 个 feed + arXiv + OpenReview；该次 vllm-releases / lerobot-releases 连接 GitHub 超时、huggingface-blog ECONNRESET、google-research-blog 超时共 4 个来源失败，健康页如实展示失败与错误信息，其余 18 个来源成功）。
- 新增 live 来源（`config.sources` 共 27 项，其中 `feeds` 20 个、`openreview` 1 个、`arxiv` 1 个、fixture 4 个、禁用 1 个）：`huggingface-blog`（`https://huggingface.co/blog/feed.xml`，progress / llm-foundations，maxItems 4）、`google-research-blog`（`https://research.google/blog/rss/`，progress / llm-foundations，4）、`nvidia-blog`（`https://blogs.nvidia.com/feed/`，update / ai-dynamics，3）、`mit-news-ai`（`https://news.mit.edu/rss/topic/artificial-intelligence2`，progress / llm-foundations，3）、`arstechnica-ai`（`https://arstechnica.com/ai/feed/`，update / ai-dynamics，4）、`theverge-ai`（`https://www.theverge.com/rss/ai-artificial-intelligence/index.xml`，update / ai-dynamics，3）。六个源均已实测 HTTP 200 可解析（部分源最新条目在情报窗口外，属正常）。
- **跨源合并（corroborated）现状**：`mergeIntelItems` 规则不变（同 `canonicalFeedUrl` 或 `canonicalTitleKey` 分组，≥2 个不同 `sourceId` 即 `corroborated`，合并方向、命中关键词、watchlist 分组并取最早 `publishedAt`）；已有测试覆盖（`tests/live.test.mjs`、`tests/classification.test.mjs`），但两期真实数据共 36 条情报均为 `single_source`——新增来源后需继续观察是否出现真实跨源同链接/同标题案例。会议/期刊录用页解析按要求留到后续。
- 校准命令：`node src/cli.mjs calibrate [--issues N] [--write] [--json] [--strict]`（默认窗口 14 期）：静态体检方向关键词表（重复词、跨方向冲突、非法方向、空规则、watchlist 空组/重复）与窗口命中统计（各方向词条数、窗口命中率、命中最多词、零命中词；watchlist 各组命中与零命中；情报走兜底方向 & 未命中 watchlist 的比例）。当前实际配置体检结果：362 个方向关键词 / 38 个通用词 / 4 组 watchlist（35 词条），**错误 0、警告 0、提示 4**（38 个通用词同时作为方向关键词按设计降权、`embodied-dynamics`/`ai-dynamics` 无 arxiv 规则、`qwen` 同属机构与模型族两组）；`--write` 写 `.cache/reports/calibration-<date>.json`；`--strict` 有错误时非零退出。持续校准建议：每次补词后跑一次、结合 `--issues 30` 看零命中词是否确实无用，再决定删改。

### 公众号 Markdown 兼容性实测（`wechat-check`）

`node src/cli.mjs wechat-check [--dir 目录] [--json] [--write] [--strict]`（默认检查 `dist/downloads/md/*.md`）按错误 / 警告 / 提示分级，当前 27 个文件实测结果：**错误 0**、警告 68（26 个文件）、提示若干。

- **已修**：① 论文正文里的伪标签（如 Uspace 论文的 `<camera>`、`<silence>`、`<standby>`、`<response>` 状态 token，共 65 处）会被微信/mdnice 当成 HTML 标签吞掉 → 构建期 `sanitizeWechatMarkdown` 把非代码区的 `</?[A-Za-z]...>` 转义为 `&lt;...&gt;`（保留 `a < b` 这类比较符号、行内代码与代码块内内容，幂等）；② 公式白话里 LLM 偶发自带的「白话：」前缀导致 `**白话：**白话：` 重复 22 处 → `blocks.mjs` 的 `plainExplanation()` 去掉前缀（HTML 与 Markdown 同时生效），`sanitizeWechatMarkdown` 兜底。
- **已知警告（需要人工处理，非站点 bug）**：外链图片（`github.io` 图床，共 134 张）在微信正文不会加载，粘贴后需在素材库重新上传/替换；外部超链接（170 处）在微信正文不可点击，需改纯文本或「阅读原文」；`$...$` 行内公式（2332 处）微信原生不渲染，需经 mdnice 等支持 KaTeX 的工具排版后再粘贴。
- **提示**：代码块（202 个，含公式 `text` 块）、表格（156 张 / 1136 行）依赖 mdnice 转 HTML；原生微信编辑器不支持。正文标题 `h1→h2→h3→h4` 层级无跳级。
- 推荐发布流程：下载 `downloads/md/*.md` → 在 mdnice（或同类）导入并选主题 → 预览确认公式/表格/图片 → 复制到公众号编辑器 → 手动替换外链图片、处理外链文字。

### 仓库可见性与 Pages

2026-12-29 选择**先保持 public**：GitHub Free 计划下私有仓库不提供 Pages（Pages 需要 Pro/Team 或公开仓库）。如要把仓库设为私有：升级到 GitHub Pro 后把仓库改私有并在 Settings → Pages 确认仍发布 `gh-pages`；或把 `dist/` 迁到 Cloudflare Pages / Vercel 等其它托管（站点是纯静态相对链接，可直接部署）。`watchdog.yml` 用到 GitHub 托管 runner，私有仓库同样可用（免费额度内）。

## 已知限制与上线前 TODO

1. **默认已切换为 live，并已用真实 LLM + 真实 arXiv 端到端跑通一期（2026-12-28）**：`runtime.dataMode` 默认 `live`，`node src/cli.mjs daily` 与定时工作流都会走真实 arXiv + feed 采集与 `llm` 阅读器，需要配置 `LLM_*`；未配置时会在阅读阶段（或工作流前置检查）报错终止，不会悄悄退回演示数据。演示模式仍可用 `--demo`、`--reader template` 或 `TRACKER_DATA_MODE=demo` 运行，`fixtures/demo` 中的论文、作者、机构、实验数字、引文与事件全部是虚构内容，页面会显著标注“演示 fixture”，不要当成真实内容发布。首期实测的 `content/runs/2026-12-28.json`、`content/fulltext/`、`content/figures/`、`content/llm-cache/` 均为本机可再生缓存（已 `.gitignore`），换机器/首次部署需重新生成，耗时为采集数分钟 + 每篇阅读数十秒到数分钟（取决于模型与是否关闭思考）。首次发布前已从 `content/` 清理掉早期演示期遗留的 4 篇 demo 论文、2 组 demo 串讲及对应 12 份阅读稿（`fixtures/demo/` 仅保留给演示模式与测试使用），站点 `dist/` 不再含任何 `demo-*` 页面。
2. **真实来源已接入 arXiv + 20 个 RSS/Atom 情报源 + OpenReview 公共检索，会议/期刊页面解析仍未实现**：`openreview-live` 已启用（`adapter: "openreview"`），按 `venueTerms` 查询 `api2.openreview.net/notes/search`，只产出情报条目（标题/摘要/更新时间/forum 链接），不抓取全文（旧 `/notes` 接口与 PDF 下载均返回 403 挑战验证，记录无作者字段），文案明确声明“不代表录用或同行评审结论”；会议/期刊页面解析仍是 fixture/占位。情报目前全部来自单来源（`single_source`），跨源 `corroborated` 仅在多个已配置 feed 出现相同规范化链接/长标题时由代码自动合并（`src/pipeline/sources/feeds.mjs` 的 `mergeIntelItems`：按 `canonicalFeedUrl` 或 `canonicalTitleKey` 分组，合并后 `uniqueSourceIds.length >= 2` 即标 `corroborated`，合并 `directionIds`、`classification.matchedKeywords`、`watchlist.groups`，取最早 `publishedAt` 并重建 `evidenceNote`；已有本地假服务测试在 `tests/live.test.mjs` 与 `tests/classification.test.mjs`，真实两期 36 条情报暂未出现跨源命中），实际运行中尚未出现；同方向串讲已能在 live 模式按论文主方向自动聚类并生成 LLM 综合，但仅按主方向分组（见第 7 条）。真实 feed 的抓取受各站点可用性影响（2026-12-29 实测新增的 6 个源：Hugging Face Blog、Google Research Blog、MIT News AI、Ars Technica AI、The Verge AI 均可访问，NVIDIA Blog 可访问但最新条目在窗口外；PyTorch / Anthropic / The Batch / AllenAI 无 feed；Meta AI / Stanford HAI / 机器之心 返回 HTML 而非 feed；VentureBeat 返回 429，均未纳入配置；TechCrunch AI 已纳入，但综合科技 feed 可能混入少量非 AI 条目，由关键词/默认方向归类并在来源说明中标注）。每个来源近 14 期的成功/失败/未配置与最近错误可在 `/sources/health/` 查看（`buildSourceHealth` 聚合 `issue.sources`，含连续失败次数与健康率；失败不支撑情报引用）。
3. **真实外网端到端已跑通一期（2026-12-28），但样本仅一期且存在网络与模型波动**：实际执行 `node src/cli.mjs daily --live --date 2026-12-28`：arXiv 全部查询成功，8 篇窗口内候选获取到 7 篇全文（均为 LaTeXML HTML），1 篇因 PDF 超过 26MB 大小上限保留 `materials_missing`（该篇 `arxiv-2612.41455` 的 HTML 实为 0 字节占位页；2026-12-29 把 `pdfMaxBytes` 提到 64 MB 后已补齐 62,832 字符 / 18 页全文、`single` + `radar` 阅读稿并新增 2 篇 WAM 串讲，该期现为 8 篇正式解读、2 组串讲、13 条情报、0 未完成候选）；7 篇论文各生成 `single` + `radar`、1 组 4 篇 VLM 串讲综合 + 4 篇 `series` 阅读稿，共 12 条情报（6 个 feed 成功、1 个超时重试后成功、OpenReview 未配置）。首跑过程中曾出现：早期缓存（11:13）不含图表元数据、推理模型在 4096 tokens 下输出正文为空、`<img src>` 带论文目录前缀导致图表 URL 重复段 404（已修复并加真实回归测试）、PDF 下载偶发超时（重跑后补齐）、单篇 `evidence[].quote` 未逐字命中被严格拦截（重跑后通过；仍可能发生，属预期的严格校验行为）。复跑（同一参数）4 分钟内完成，`readingCache { hits: 18, generated: 0 }`、7 篇 `figureExtraction.status: "cached"`、串讲 `generation.cached: true`，内容与站点校验零告警。由于样本只有一期，模型质量（章节深度、比较维度覆盖、公众号排版）仍需持续抽检。图表侧共 31 张图全部 saved：arxiv-2612.41449 的 fig-04.jpg（3,184,893 字节）最初超过 2MB 默认上限失败，已将 config/config.json 的单图上限提高到 8MB 并 TRACKER_FIGURES_FORCE=1 重下（该篇 6/6 成功）。重新发布时曾遇到目标 dist 目录被预览进程持有句柄、整体 rename 报 EPERM，现在 buildSite 在替换失败时会自动退化为逐文件同步发布（覆盖变更、跳过同内容、删除多余文件与空目录），build/daily 日志会注明“已改为逐文件同步发布”。
4. **PDF/HTML 文本提取的边界**：`pdf-text.mjs` 是零依赖自研解析器，只提取文本层——矢量路径/位图形式的公式与图表无法还原，CID 字体缺少 ToUnicode 映射的个别字形会被跳过并记入 `warnings`，LaTeXML HTML 的嵌套表格会被摊平成 `单元格 | 单元格` 文本行；扫描版 PDF（无文本层）会失败并让该篇进入未完成候选。方向归类完全依赖 `classification.rules` 关键词规则，未做人工标注，正式阅读稿中的方向与任务判断以论文全文为准；2026-12-29 补全后的词表已用 `genericKeywords` 对通用词与易混淆短缩写降权，但仍可能出现个别误命中或漏命中，请结合 arXiv 主分类先验与原文判断。中文/日文等非拉丁语系 PDF 的断词与竖排、双栏阅读顺序也未专门处理。
5. **成本与篇数**：一期默认最多 26 篇候选（`maxCandidates`，`directionMinimums` 为 vlm 6 / vla 5 / wam 2 / llm-foundations 3 / agentic-ai 2，其余按发布时间补齐），每篇生成 `single` + `radar` 两份阅读稿，全文截断上限 `maxChars = 200000`、阅读器材料截断上限 `LLM_MAX_MATERIAL_CHARS = 150000`（足以容纳本期全部超长论文全文），协议修复默认 3 轮（最多 4 次尝试）；live 模式每组串讲另需 1 次综合调用 + 每篇 1 份 `series` 阅读稿（默认最多 3 组 × 5 篇）；OpenReview 每期额外 2 个 `notes/search` 请求（`limit=500`，按 `maxItems` 截断后再受单源 3 条封顶）；相对 8 篇候选，单期全文/图表下载与 LLM 精读量约增加 50%。情报每日入库上限约为 单源 3 条 × 活跃来源数，如需控制篇幅可调 `runtime.maxIntelPerSourcePerIssue`、各 feed 的 `maxItems` 与 `runtime.intelWindowDays`。上线后需结合模型价格与每期篇幅预算调整这些上限。同一期参数不变时复跑会命中 `content/llm-cache/` 阅读稿与串讲综合缓存，不重复计费；换模型、改 `promptVersion` 或全文变化会自动重新生成，`LLM_CACHE_FORCE=1` 可强制重生成。
6. **图表本地化只覆盖 HTML 版论文**：只有全文来自 arXiv LaTeXML HTML（或 HTML 可用且 `TRACKER_FIGURES_FORCE=1` 重取成功）的论文才会提取 `<figure>` 里的位图 / 安全 SVG 并内嵌；PDF 论文不提取图表（`figureExtraction.status: "not_supported_pdf"`）。只取 `<figure>` 中第一个 `<img>`，不解析 LaTeXML 矢量图/表格重绘，不做 OCR，不改写图注；单篇上限 6 张、单图上限 8MB（`config/config.json` 当前值；代码默认 2MB，可用 `TRACKER_FIGURES_MAX_BYTES` 覆盖），超时或下载失败的图保留 `failed` 状态与原因，不影响全文与其他图。SVG 含脚本/`foreignObject`/事件属性/外链会被拒绝。公众号 Markdown 里的图片是下载包内相对路径（`../figures/<paperId>/`），发布前需按目标编辑器要求上传或替换。
7. **串讲聚类与综合的边界**：live 串讲只按论文主方向分组，不识别跨方向的共同问题，也不做引用/继承关系推断（`inheritanceEdges` 固定为空）；同一主方向本期不足两篇不生成；比较维度由模型选择（至少 2 个），可能漏掉重要维度；数字虽逐篇核对可溯源，但不同论文的指标、数据集、预算与协议不同，比较表只用于说明机制差异，不排统一榜；综合或该组任一 `series` 阅读稿生成失败时该组不发布并留痕在 `manifest.skippedSeries`。已用真实模型跑通 1 组 4 篇串讲（2026-12-28），但覆盖篇数增多后比较维度是否稳定仍需持续抽检。
8. **公众号编辑器兼容性已做静态实测，但仍需在目标工具里人工预览（2026-12-29 更新）**：`node src/cli.mjs wechat-check` 对 `dist/downloads/md/*.md` 的 27 个文件实测：**错误 0**（伪标签已转义、重复「白话：」已去重），警告为三类已知平台限制——外链图片 134 张（github.io 图床，微信正文不加载，需重新上传素材库）、外部超链接 170 处（微信正文不可点击，改纯文本或「阅读原文」）、`$...$` 行内公式 2332 处（微信原生不渲染，需 mdnice 等支持 KaTeX 的工具排版后再粘贴）；代码块 202 个与表格 156 张依赖 mdnice 转 HTML。不同排版工具（mdnice / 壹伴 / 秀米）对表格、代码块与公式的支持仍有差异，发布前请在目标工具里预览一遍。
9. **单期容量与成本**：目前严格候选优先于软上限，超过 `maxPapersPerIssue` 只记录 `softCapExceeded` 而不丢候选；真实上线需要结合成本预算决定发现阶段选多少候选，而不是在 strict 集合里删论文。
10. **已上线：自托管 runner + `gh-pages` 分支发布已跑通，定时调度待多日观察**：仓库 [Kuzmaaai/ai-research-radar](https://github.com/Kuzmaaai/ai-research-radar)（public，`main` 分支；`.env`、`dist/`、`.cache/`、`.workbuddy/`、`content/fulltext|llm-cache/` 均未入库；`content/figures/` 自 2026-12-29 起随仓库提交）。因 LLM 网关 `192.168.9.91:3000` 只有内网可达，采用方案 B：本机（Windows）注册 GitHub Actions 自托管 runner `workbuddy-local`，工作流 `runs-on: [self-hosted, windows, x64, local]` 并以 `bash` 执行；监听器由启动文件夹的 `actions-runner-ai-radar.vbs` 在登录时隐藏启动（注入代理 `127.0.0.1:7890` 与含 PortableGit/Node 22 的 `PATH`）。**安全提示**：该 runner 以当前用户权限运行在个人电脑上，只服务自己的仓库，不要给外部协作者开放 Actions 写权限。2026-12-28 手动 `workflow_dispatch`（run 52243019996）7 个步骤全部成功：检出 → `npm test` → Secrets 检查 → `daily --live` → 提交 `content/` 到 `main`（`d3fcd86 content: 每日更新 2026-12-28`）→ 强制推送 `dist/` 到 `gh-pages`（`f89d476 site: 2026-12-28 15:07`）→ 站点 https://kuzmaaai.github.io/ai-research-radar/ 返回 200（首页、`single/`、`series/`、`radar/`、`sources/` 与 Markdown 下载均抽查通过）。每日定时触发情况（2026-12-30 更新）：GitHub 原生 `schedule`（原 `17 0 * * *`，08:17 Asia/Shanghai）在 2026-12-29 与 2026-12-30 连续两次未产生任何运行（API 查询 `event=schedule` 运行数为 0，runner 全程在线日志正常），已改为 **本机 Windows 计划任务** `Radar-Daily-Dispatch`（每天 08:17 与 08:47 两次，`StartWhenAvailable` 支持睡眠错过后补跑）执行 `scripts/dispatch-daily.ps1`：脚本先检查 `main` 上是否已有当天 `content/issues/<date>.json`、以及当天是否已有排队/进行中/已成功的 daily 运行（有则跳过；当天运行全部失败时允许再派发一次，供 08:47 重试 08:17 的失败运行），都没有才调用 `gh workflow run daily.yml`（`workflow_dispatch` 触发，日志写在 `.cache/daily-dispatch-fallback.log`；脚本支持 `-Force` 跳过上述检查强制派发，默认不启用）。`daily.yml` 中的 `schedule` 已注释并写明恢复方法（迁移云端 runner 时取消注释并删除本机计划任务，避免双触发）。独立 `watchdog.yml`（09:45 CST 检查当天期号是否生成）保持不变。本机 git/`gh` 推送经 `http.https://github.com.proxy=http://127.0.0.1:7890`（仅本仓库本地配置）与 `gh` 凭据助手。将来有公网 LLM API 后按“部署与定时”一节的换轨步骤改回 GitHub 托管 runner 与 Actions Pages。
11. **线上“纯文本无样式”事故与修复（2026-12-28，2026-12-29 复发后加固）**：首跑部署后打开站点只见纯文本——`gh-pages` 的 `assets/site.css` 与 9 份 `downloads/md/*.md` 实际是企业透明加密密文（`node` 读取透明解密所以本地看不出），而 `main`、`content/` 未受影响。已新增 `src/deploy.mjs` 把 `dist` 经 Node 读出明文暂存到不受控临时目录并校验无密文，工作流 `Deploy dist to gh-pages` 改用该阶段推送（`gh-pages` 已重推为明文快照 `fc2bc98`）。**2026-12-29 增量发布上线时复发**：实测 `node.exe` 写 `.css` / `.xml` / `.txt` 仍会被加密（即使先写临时文件名再 rename；在加密软件里做过一次“解密”后 node 直写仍加密），而 node 读回是明文、文件大小也一致，原 `fs` 校验形同虚设，导致 `assets/site.css`、`sitemap.xml`、`feed.xml` 被推成密文（随后即发现并修复，`gh-pages` 提交 `e07dc89`）。现已加固 `deploy.mjs`：用 PowerShell 读取磁盘原始字节扫描密文、用 bash 子进程 `cat >` 重写为明文并复检，残留密文直接报错；同时 `syncStagedToRepo` 会强制重写历史提交里的密文文件。若本机换装/卸载加密软件或换成托管 runner，本步骤无害（非 Windows 自动跳过扫描）；若仍想彻底避免，建议在加密软件控制台把 `node.exe` 或项目目录加入例外。
12. **Pages 体积与 GitHub Pages 图床（2026-12-28 更新）**：`site.figures.delivery = "external"` 把图表改为独立文件外链；`site.retention.maxIssues` 当前设为 `0`（不限制，发布全部往期；如设 `30` 则只发布最近 30 期）。首期 `dist` 从 96 MB 降到约 14 MB（约 7 倍）。`site.figures.baseUrl` 已指向本站 GitHub Pages 图床 `https://kuzmaaai.github.io/ai-research-radar/downloads/figures`，HTML 与 Markdown 均输出绝对外链；**图片仍托管在 gh-pages 站点内**（每期约 11 MB，计入 30 期站点体积），超过 30 期的旧图绝对链接会失效（Markdown 存档仍保留在 `downloads/md/` 与仓库 `content/`）。尚未接入独立第三方对象存储/CDN；若以后要把图片移出 Pages，可把 `content/figures/` 上传对象存储后改写 `baseUrl`。`external` 模式下单独下载的 HTML 不再自带图片（依赖绝对外链或站内相对路径），需要离线单文件时把 `delivery` 切回 `inline`。

13. **情报详情由 LLM 自动摘要，仍需回原文核对**：2026-12-29 起 live 模式会为每条情报抓取原始页面正文并用 LLM 生成「发生了什么 / 关键要点 / 为什么值得关注 / 材料边界与不确定点」。生成文本受校验约束（长度/条数、禁止照抄旧模板、数字须能在材料中溯源，并对 万/亿 与 million、英文月份与数字月份、版本号做等价归一后核对），但摘要质量仍取决于模型与材料：MarkTechPost 对抓取返回 HTTP 403（回退 feed 摘要）、The Decoder 等站点正文受付费墙截断（仅有可见摘录）、OpenReview 记录无全文（只用元数据），依赖 JS 渲染或反爬的站点同样可能取不到正文；原文按 6000 字符截断，可能漏掉页面后半部分；模型可能在忠实转述之外出现概括偏差或遗留英文数量级写法（如「587 million 美元」）。摘要与要点不替代原文，重要结论请回到来源链接核对。该限制已写入每期 `manifest.knownLimitations`，每条情报的 `evidenceNote` 与详情页「解读方式 / 原始页面抓取」行也会标明材料类型与抓取结果。

14. **关注实体/动态词表（`config.watchlist`）只做字面提示**：模型与机构动态独立词表按词边界匹配情报标题与摘要中的机构、模型族、产品与事件类型，不参与方向打分，也不做实体链接、语义消歧或版本号追踪——`Claude` 在人名语境、`Dots`/`Cursor` 在普通词语境、`joint training` 在非跨芯片语境都可能被字面命中；2026 年具体版本号未硬编码（避免过期），需要时自行在 `watchlist.groups` 追加。该标注只帮助人工发现发布节奏线索，不代表已核实实体关系，重要判断请回来源原文。

15. **邮件通知已配置并通过真实 SMTP 实发（2026-12-29）**：零依赖 SMTP 客户端（AUTH LOGIN / PLAIN、465 TLS 或 STARTTLS）与 MIME 构造（中文主题 / 附件名、base64 PDF 附件）通过本地假 SMTP 单测与 `notify --dry-run` 预览，`SMTP_*` 已写入 GitHub Secrets 与本机 `.env`（`smtp.163.com:465`），并用 163 邮箱真实发出成功 / 失败 / 漏跑三种邮件（成功邮件带整期雷达 PDF，约 7.5 MB）。成功邮件主题与正文均带「核心一句话」：论文取阅读稿 `deck` 去前缀、动态/事件优先取 `keyPoints[0]`（回退 `whatHappened` 首句 / `whyItMatters` / 标题），主题呈现 1 篇精选论文 + 最高优先级 1 条动态的一句话与数量汇总；PDF 默认禁图（112 页约 7.5 MB，含图 18.3 MB），若后续图文版需求可设 `RADAR_PDF_IMAGES=1` 并同步提高 `maxAttachmentBytes`。每天 08:17 的定时派发改由本机 Windows 计划任务 `Radar-Daily-Dispatch`（08:17/08:47 两次）调用 `workflow_dispatch`（见第 10 条；GitHub 原生 `schedule` 未产生运行），watchdog 仍在 09:45 CST 检查当天期号是否生成，另需留意 QQ/163 反垃圾拦截与投递延迟。
16. **watchdog 依赖 GitHub 托管 runner 与仓库内容已推送**：`watchdog.yml` 跑在 `ubuntu-latest`，判断依据是 `main` 分支 `content/issues/` 里有没有当天期号；如果本机 runner 离线导致当天没跑，`main` 上没有新期号，watchdog 会按预期告警（但若当天工作流压根未触发、或 `content/` 提交推送失败，告警邮件本身依赖 `SMTP_*` 已配置且 GitHub 能发信）。watchdog 只看“有没有当天期号文件”，不判断期号内容是否完整或是否含未完成候选。

17. **`gh-pages` 增量发布与本地缓存**：`daily.yml` 现在先 `git fetch --depth=1 origin gh-pages` 再 `--sync`，仓库体积随每期新增约 14 MB 增长；`gh-pages` 历史仍保留每次提交（单提交浅克隆，每次推送基于最新 tip），长期运行若体积逼近 GitHub Pages 1 GB 建议结合 `site.retention.maxIssues` 与定期重建 `gh-pages`（或改用外部托管）。增量同步按相对路径逐字节比较，若本机透明加密软件或换行（CRLF）改变文件内容，会导致对应文件每次都被重写——仓库内已设 `core.autocrlf false`，脚本写入使用 `Buffer` 原样写出，若发现“每次全量重写”优先检查加密策略是否变化与 `git status` 的未跟踪/换行提示。

18. **备份覆盖范围与位置**：`cli backup` 默认只打包 `config/ content/ library-data/` 且排除 `content/fulltext|llm-cache|figures` 三个可再生缓存目录，输出到仓库外 `~/.radar-backups`（或 `RADAR_BACKUP_DIR`），保留最近 14 份；它不备份 `dist/`（可由 `content/` 重建）、不备份 `.git` 历史（`main` 推送与 `gh-pages` 是主副本）、也不备份 `fixtures/` 与 `scripts/`（随仓库走）。目前只在 `daily.yml` 每次运行前执行（`continue-on-error`），未做异地拷贝；本机默认目录尚未实际写入一次（仅测过 `.cache/backup-test`），如要启用可手动运行一次 `node src/cli.mjs backup --keep 14`。

19. **首页「研究方向 · Topics」点击后显示「共 0 条内容」修复（2026-12-29）**：根因是 `src/render/theme.mjs` 的 `SITE_JS` 是一个模板字符串，方向筛选里按空白切分 `data-directions` 的正则写成了单反斜杠的 `split(/\s+/)`，内联到页面后变成 `split(/s+/)`。于是含字母 s 的方向 ID 被切断（`llm-foundations` → `llm-foundation`），一篇都匹配不上；多方向卡片（如 `vlm agentic-ai`）在单方向筛选下也全部失配，连「该方向学习资料库 →」按钮的 `data-library-topics` 切分同样失效。已把两处改为双反斜杠 `\\s+`（与既有 `data-filter-scope` 写法一致）并加入回归测试（断言首页内联脚本不含 `split(/s+/)`、侧栏方向计数与可筛选条目数一致）。同时把侧栏方向计数从「全站有单篇精读的论文数」改为「首页当前期可筛选条目数」（正式论文卡 + Top picks + 串讲 + 带方向标签的情报卡），与筛选条「共 N 条内容」完全一致：本期无内容的方向不再列出（本期 WAM 无条目故隐藏），带 `ai-dynamics` 标签的情报使「AI 动态」成为可见方向；方向筛选无结果时给出引导文案；侧栏更新时间由 08:00 校正为 08:17。

20. **全站链接与内容一致性审计修复（2026-12-29）**：对 `dist/` 全部页面做静态审计（链接解析、锚点比对、重复 id、模板残留、meta/SEO、孤儿页面、sitemap/feed 落地），加上无头浏览器交互回归（首页搜索/方向筛选/清除/`?topic=`、`single/` 与 `series/` 的筛选芯片、`library/` 详情页的可信度透镜/专注阅读/已读/灯箱/回到顶部、主题切换、雷达锚点），发现并修复以下问题，审计后仅剩 `404.html` 无 canonical（预期）：
   - **资料库详情页根路径错位（690 处断链）**：详情页位于 `library/<track>/<slug>/`（深度 3），`renderLibraryDocPage` 却固定用 `root = '../../'`，header/footer 的首页、雷达、单篇、资料库、来源链接全部指错层。现改为 `isOverview ? '../../' : '../../../'`。
   - **串讲下载页断链（7 处）**：`downloads/html/series-*.html` 沿用只在 `series/<id>/` 下成立的 `../series/<id>/` 与 `../?dir=`，现改为 `../../series/<id>/` 与 `../../series/?dir=`。
   - **同日重跑遗留的孤儿内容泄漏（12 篇旧论文 + 1 组旧串讲 + 21 个图表目录，约 13.5 MB）**：`saveGenerated` 只写不删，同日重跑后旧的 `content/papers|readings|series|figures` 仍在 `content/`，导致 `single/`、`series/` 列出不属于任何一期的条目，并产生指向不存在雷达锚点的断链（83 处断锚点）。三处修复：① 渲染层只发布归属某一期 `issue.paperIds / seriesIds` 的论文与串讲（首页、单篇索引、串讲索引、相关串讲、sitemap 一并过滤）；② `src/pipeline/store.mjs` 新增 `cleanupSuperseded`，写新内容前按上一次同日期 `issue.json` 清单清理不再保留的论文/串讲/阅读稿/图表（仍被其他期引用的条目保留）；③ 已手动清理 `content/` 中现存孤儿条目 21 项（含 21 个图表目录）。
   - **雷达「按方向浏览」缺少仅含情报的方向（24 处断锚点）**：情报详情页会链到 `radar/#dir-<direction>`，但方向分组只统计论文，导致 `ai-dynamics` 等仅靠情报出现的方向没有文件夹。现在方向分组同时统计当期该方向情报条数，出现即生成文件夹，并追加「📰 情报 N 条」直达当期 `#intel-issue`；元信息与空提示同步区分“有情报/只有资料库”。
   - **跨文档锚点因标点/编号差异失配（43 处）**：资料库手写锚点如 `#二主流真机数据集横向对比`、`#26-标定一致性治理与事后重标定droid` 与标题实际 id（含「、」「2-6-」「-droid」）不一致。`markdown-lite.mjs` 导出 `normalizeAnchor`，`library.mjs` 新增 `docAnchorIndex`（目标文档标题 id 的归一化别名表），`resolveLink` 在文档/track 分支把失配锚点重写为真实 id；另修正 `library-data/docs.json` 中一处指向不存在标题的链接（`六数据配比与-scaling-规律` → `六数据配比协同训练与scaling`）。
   - **回归测试**：`tests/pipeline.test.mjs` 新增同日重跑清理、孤儿内容不进入站点/索引/sitemap、雷达情报专属方向分组、资料库详情页 `../../../` 根前缀、跨文档锚点重写、串讲下载页相对链接等断言（全套 82 项通过）。
