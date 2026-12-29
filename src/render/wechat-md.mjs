/**
 * 微信公众号 Markdown 兼容层：清洗 + 实测检查。
 *
 * 背景：站点的 downloads/md/*.md 主要给「公众号编辑器 / mdnice 等 Markdown 排版工具」用。
 * 微信自身不支持 Markdown，需要经第三方排版工具转成内联样式 HTML 再粘贴；这条链路有几个已知坑：
 *   - 正文里的伪标签（如论文里的 <camera>、<silence> 特殊 token）会被当成 HTML 标签吞掉；
 *   - `$...$` 数学公式、``` 代码块、表格、引用依赖排版工具（mdnice 支持，微信原生不支持）；
 *   - 外链图片（github.io 图床）在微信正文中不会加载，需要重新上传到素材库；
 *   - 外部超链接在微信正文不可点击，只能作为纯文本或放「阅读原文」。
 *
 * 本模块只做两件事：
 *   sanitizeWechatMarkdown(md) —— 构建期清洗（转义伪标签、去掉重复的「白话：」前缀），零副作用；
 *   checkWechatMarkdown(md) / checkWechatMarkdownDir(dir) —— 实测检查，按 error/warning/info 分级，
 *   供 CLI `wechat-check` 与测试调用。
 */

/** 转义非代码区里的伪 HTML 标签：`<camera>` → `&lt;camera&gt;`（保留 `a < b` 这类比较符号）。 */
function escapePseudoTags(text) {
  return text.replace(/<(\/?[A-Za-z][A-Za-z0-9_-]*(?:\s[^<>]*)?\/?)>/g, '&lt;$1&gt;');
}

/** 按代码围栏切行，回调只在「非围栏」行上生效（行内代码由调用方自行保护）。 */
function mapOutsideFences(markdown, mapper) {
  const lines = String(markdown ?? '').split('\n');
  const out = [];
  let fenceChar = '';
  for (const line of lines) {
    const fence = line.match(/^\s*(`{3,}|~{3,})/);
    if (fence) {
      if (!fenceChar) fenceChar = fence[1][0];
      else if (line.trim().startsWith(fenceChar.repeat(3))) fenceChar = '';
      out.push(line);
      continue;
    }
    out.push(fenceChar ? line : mapper(line));
  }
  return out.join('\n');
}

/** 行内代码（`...`）之外的片段才做替换。 */
function mapOutsideInlineCode(line, mapper) {
  const parts = line.split(/(`[^`\n]*`)/g);
  return parts.map((part, index) => (index % 2 === 1 ? part : mapper(part))).join('');
}

/**
 * 构建期清洗：让 Markdown 在微信排版工具里不丢内容。
 * @param {string} markdown
 */
export function sanitizeWechatMarkdown(markdown) {
  let text = String(markdown ?? '');
  // 1) 伪标签转义
  text = mapOutsideFences(text, (line) => mapOutsideInlineCode(line, escapePseudoTags));
  // 2) 公式白话里 LLM 偶发自带的「白话：」前缀（模板已带 **白话：**，避免出现「白话：白话：」）
  text = text.replace(/(\*\*白话：\*\*)\s*白话[：:]\s*/g, '$1');
  return text;
}

function stripCode(markdown) {
  // 去掉围栏代码块与行内代码，避免在代码里误报公式/链接/标签
  const withoutFences = String(markdown ?? '').replace(/^\s*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\s*\1\s*$/gm, '');
  return withoutFences.replace(/`[^`\n]*`/g, '');
}

/**
 * 单文件检查。
 * @param {string} markdown
 * @param {{name?: string}} [options]
 */
export function checkWechatMarkdown(markdown, { name = '' } = {}) {
  const text = String(markdown ?? '');
  const body = stripCode(text);
  const errors = [];
  const warnings = [];
  const infos = [];
  const stats = {
    chars: text.length,
    lines: text.split('\n').length,
    headings: (text.match(/^#{1,6}\s/gm) || []).length,
    tables: 0,
    formulas: (body.match(/(?<!\$)\$[^$\n]+\$(?!\$)/g) || []).length,
    codeFences: (text.match(/^\s*(`{3,}|~{3,})/gm) || []).length / 2,
    images: 0,
    externalLinks: 0,
    blockquotes: (text.match(/^>\s?/gm) || []).length,
  };

  // —— 严重问题（会丢内容 / 渲染错乱）——
  const pseudoTags = body.match(/<\/?[A-Za-z][A-Za-z0-9_-]*(?:\s[^<>]*)?\/?>/g) || [];
  if (pseudoTags.length) {
    errors.push(`存在未转义的 HTML/伪标签 ${pseudoTags.length} 处（${[...new Set(pseudoTags)].slice(0, 4).join(' ')}），微信/排版工具会当成标签吞掉`);
  }
  if (/\*\*白话：\*\*\s*白话[：:]/.test(text)) errors.push('出现重复的「白话：白话：」前缀');
  if (/\[\^[^\]]+\]/.test(body)) errors.push('存在脚注语法 [^x]，微信排版工具不支持');
  if (/^\s*<!--/m.test(body)) errors.push('存在 HTML 注释，微信正文会原样显示');
  if (/<\/?(details|summary|iframe|script|style|form|input)\b/i.test(body)) errors.push('存在微信不支持的 HTML 结构标签（details/iframe/form 等）');

  // —— 警告（依赖排版工具 / 需要人工处理）——
  const images = body.match(/!\[[^\]]*\]\(([^)]+)\)/g) || [];
  stats.images = images.length;
  if (images.length) {
    const external = images.filter((m) => /\((https?:)?\/\//.test(m)).length;
    warnings.push(`含 ${images.length} 张图片（其中外链 ${external} 张）：微信正文不会加载站外图片，粘贴后需在素材库重新上传或替换`);
  }
  const links = body.match(/\[[^\]]+\]\((?:https?:)?\/\/[^)]+\)/g) || [];
  stats.externalLinks = links.length;
  if (links.length) warnings.push(`含 ${links.length} 个外部超链接：微信正文不可点击，排版后请确认保留为纯文本或改放「阅读原文」`);
  if (stats.formulas) warnings.push(`含 ${stats.formulas} 处 $...$ 行内公式：微信原生不渲染，需经 mdnice 等支持 KaTeX 的工具排版后再粘贴`);
  if (stats.codeFences) infos.push(`含 ${stats.codeFences} 个代码块（含公式 text 块）：mdnice 可渲染为代码样式，微信原生编辑器不支持`);
  const tableLines = body.split('\n').filter((line) => /^\s*\|.*\|\s*$/.test(line));
  const tableBlocks = (body.match(/^\s*\|.*\|\s*\n\s*\|[\s:|-]+\|\s*$/gm) || []).length;
  stats.tables = tableBlocks;
  if (tableLines.length) infos.push(`含 ${tableLines.length} 行表格（${tableBlocks} 张）：依赖 mdnice 转 HTML 表格，微信原生不支持`);
  const refLinks = (body.match(/\]\[[^\]]*\]/g) || []).length;
  if (refLinks) warnings.push(`含 ${refLinks} 处引用式链接，部分排版工具不支持`);
  // 标题层级跳级（如 # 直接到 ###）
  let prev = 0;
  for (const line of text.split('\n')) {
    const m = line.match(/^(#{1,6})\s/);
    if (!m) continue;
    const level = m[1].length;
    if (prev && level > prev + 1) {
      warnings.push(`标题层级跳级：H${prev} → H${level}（「${line.slice(0, 24)}」）`);
      break;
    }
    prev = level;
  }
  return { name, errors, warnings, infos, stats };
}

/** 检查目录下所有 .md 文件并汇总。 */
export function checkWechatMarkdownDir(dir, { fs }) {
  const files = fs
    .readdirSync(dir)
    .filter((name) => name.endsWith('.md'))
    .sort();
  const results = files.map((name) => checkWechatMarkdown(fs.readFileSync(`${dir}/${name}`, 'utf8'), { name }));
  const totals = {
    files: results.length,
    errors: results.reduce((sum, r) => sum + r.errors.length, 0),
    warnings: results.reduce((sum, r) => sum + r.warnings.length, 0),
    infos: results.reduce((sum, r) => sum + r.infos.length, 0),
  };
  return { dir, results, totals };
}

/** 汇总为文本报告。 */
export function formatWechatCheckReport(report) {
  const lines = [];
  lines.push(`公众号 Markdown 检查：${report.dir}（${report.totals.files} 个文件）`);
  const errorFiles = report.results.filter((r) => r.errors.length);
  const warnFiles = report.results.filter((r) => r.warnings.length);
  lines.push(`  错误 ${report.totals.errors}（${errorFiles.length} 个文件）· 警告 ${report.totals.warnings}（${warnFiles.length} 个文件）· 提示 ${report.totals.infos}`);
  for (const r of errorFiles) {
    for (const e of r.errors) lines.push(`  [错误] ${r.name}：${e}`);
  }
  for (const r of warnFiles.slice(0, 8)) {
    for (const w of r.warnings) lines.push(`  [警告] ${r.name}：${w}`);
  }
  if (warnFiles.length > 8) lines.push(`  [警告] 其余 ${warnFiles.length - 8} 个文件的警告省略（可加 --json 查看完整列表）`);
  const infos = new Map();
  for (const r of report.results) {
    for (const i of r.infos) {
      const key = i.replace(/\d+/g, 'N');
      infos.set(key, (infos.get(key) || 0) + 1);
    }
  }
  for (const [k, v] of infos) lines.push(`  [提示] ${v} 个文件：${k}`);
  return lines.join('\n');
}
