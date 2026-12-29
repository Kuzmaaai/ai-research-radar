// 每日邮件通知：成功（附整期雷达页 PDF）／失败告警／漏跑告警。
// 只看环境变量里的邮件配置（SMTP_HOST 等），未配置时安静跳过（返回 skipped），不阻塞主流程。
import fs from 'node:fs';
import path from 'node:path';
import { loadSiteData, applyRetention, buildIssueView } from '../pipeline/store.mjs';
import { escapeHtml, todayInTimeZone } from '../lib/util.mjs';
import { loadConfig } from '../lib/config.mjs';
import { listIssueDates } from './watchdog.mjs';
import { describeMissingMailEnv, isMailConfigured, resolveMailConfig, sendMail } from './mail.mjs';
import { htmlToPdf } from './pdf.mjs';

const CJK = 'Asia/Shanghai';

function formatBeijing(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      timeZone: CJK,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

function latestIssueDate(data) {
  return data.issues[0]?.date || todayInTimeZone(CJK);
}

function siteBase(config) {
  return String(config?.site?.baseUrl || '').replace(/\/+$/, '');
}

const LEAD_LABEL_RE = /^\s*(?:核心主张|核心结论|一句话总结|一句话主旨|这项工作改了什么|这项工作做了什么|这篇论文做了什么|论文摘要|摘要|结论|主旨|要点)\s*[：:]\s*/;

/** 去掉阅读稿 deck 的模板前缀（如「核心主张：」「这项工作改了什么：」），得到纯一句话主旨。 */
export function stripLeadLabel(text) {
  return String(text ?? '').replace(LEAD_LABEL_RE, '').replace(/\s+/g, ' ').trim();
}

/** 截断到 maxLen 左右，优先在句/逗号边界断开，避免把一句话拦腰截断。 */
export function clipOneLiner(text, maxLen = 60) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!s) return '';
  if (s.length <= maxLen) return s;
  const slice = s.slice(0, maxLen);
  const stops = ['。', '；', '！', '？', '，', '、', ';', ',', ' '];
  let cut = -1;
  for (const stop of stops) cut = Math.max(cut, slice.lastIndexOf(stop));
  const base = cut >= Math.floor(maxLen * 0.55) ? slice.slice(0, cut) : slice;
  return `${base.replace(/[，、；,;\s]+$/, '')}…`;
}

/** 论文核心一句话：优先阅读稿 deck，其次论文 task / 摘要首句。 */
export function paperOneLiner(paper, reading, maxLen = 60) {
  const deck = reading?.deck || reading?.summary || '';
  const raw = stripLeadLabel(deck) || String(paper?.task || '').trim() || String(paper?.abstract || '').match(/^[^.!?。！？]+[.!?。！？]?/)?.[0] || '';
  return clipOneLiner(raw, maxLen);
}

/** 动态/事件核心一句话：优先 keyPoints 首条（最具体的事实），其次 whatHappened 首句、whyItMatters 或标题。 */
export function intelOneLiner(item, maxLen = 56) {
  const keyPoint = String((item?.keyPoints || [])[0] || '').trim();
  const happened = String(item?.whatHappened || '').trim();
  const sentence = happened.match(/^[^。！？!?]+[。！？!?]?/)?.[0] || happened;
  const raw = keyPoint || sentence || String(item?.whyItMatters || '').trim() || String(item?.title || '').trim();
  return clipOneLiner(raw.replace(/[。！？!?]+$/, ''), maxLen);
}

const INTEL_KIND_LABEL = { update: '动态', progress: '进展', event: '事件', paper: '论文' };

function leadIntel(intel) {
  const rank = { high: 0, medium: 1, low: 2 };
  return [...(intel || [])].sort((a, b) => (rank[a.importance] ?? 1) - (rank[b.importance] ?? 1))[0] || null;
}

export function composeSuccessMail({ view, config, date, pdf, pdfNote = '', runUrl = '' }) {
  const base = siteBase(config);
  const papers = view.papers || [];
  const series = view.series || [];
  const intel = view.intel || [];
  const candidatesIn = view.manifest?.candidatesIn ?? papers.length;
  const unresolved = view.unresolvedCandidates?.length ?? 0;
  const sourceSummary = view.sourceSummary || {};
  const cache = view.manifest?.readingCache;
  const warnings = view.validation?.warnings || [];
  const dirName = (id) => config.directionById?.get?.(id)?.name || id;

  const readings = view.readings || {};
  const readingFor = (paper) => readings.single?.[paper.id] || readings.radar?.[paper.id] || null;

  const paperLines = papers.map((paper, index) => {
    const letter = String.fromCharCode(65 + index);
    const dirs = (paper.directionIds || []).map(dirName).join(' / ');
    const oneLiner = paperOneLiner(paper, readingFor(paper), 72);
    return `  ${letter}. ${paper.title}${dirs ? `（${dirs}）` : ''}${oneLiner ? `\n     核心：${oneLiner}` : ''}`;
  });
  const seriesLines = series.map((item) => `  - ${item.title}（${item.paperIds.length} 篇）`);
  const intelLines = intel.map((item) => {
    const kind = INTEL_KIND_LABEL[item.kind] || item.kind || '动态';
    const oneLiner = intelOneLiner(item, 72);
    return `  - [${kind}] ${item.title}${oneLiner ? `\n     核心：${oneLiner}` : ''}`;
  });

  // 主题：先给当日最值得看的 1 篇论文与 1 条动态的“核心一句话”，再给数量汇总
  const topIds = new Set(view.topPicks || []);
  const topPapers = papers.filter((paper) => topIds.has(paper.id));
  const subjectPapers = (topPapers.length ? topPapers : papers.slice(0, 1)).slice(0, 1);
  const leads = [];
  for (const paper of subjectPapers) {
    const line = paperOneLiner(paper, readingFor(paper), 48).replace(/[。！？!?；;，,\s]+$/, '');
    if (line) leads.push(line);
  }
  const topIntel = leadIntel(intel);
  if (topIntel) {
    const line = intelOneLiner(topIntel, 44).replace(/[。！？!?；;，,\s]+$/, '');
    if (line) leads.push(line);
  }
  const subjectHead = leads.length ? `${date}：${leads.join('；')}` : `${date} 已更新`;
  const subject = `【研究方向雷达】${subjectHead}（${papers.length} 篇论文 · ${series.length} 组串讲 · ${intel.length} 条动态）`;

  const attachmentLine = pdf
    ? `附件：radar-${date}.pdf（整期雷达页完整 PDF，约 ${(pdf.bytes / 1024 / 1024).toFixed(1)} MB）`
    : `附件：无${pdfNote ? `（${pdfNote}）` : ''}`;

  const text = [
    `研究方向雷达 ${date} 期已生成并上线。`,
    '',
    `站点：${base}/`,
    `本期雷达：${base}/radar/${date}/`,
    '',
    '数据概览',
    `- 候选 ${candidatesIn} 篇 → 正式解读 ${papers.length} 篇；保留未完成 ${unresolved} 篇`,
    `- 同方向串讲 ${series.length} 组`,
    `- 进展、动态与重大事件 ${intel.length} 条`,
    `- 来源：成功 ${sourceSummary.success ?? 0} / 失败 ${sourceSummary.failed ?? 0} / 未配置 ${sourceSummary.unconfigured ?? 0}`,
    cache ? `- 阅读稿缓存：复用 ${cache.hits} 篇，新生成 ${cache.generated} 篇` : '',
    warnings.length ? `- 校验告警 ${warnings.length} 条：${warnings.join('；')}` : '- 内容校验：通过，无告警',
    '',
    '本期论文（标题 · 核心一句话）',
    ...(paperLines.length ? paperLines : ['  （本期没有正式解读论文）']),
    '',
    '同方向串讲',
    ...(seriesLines.length ? seriesLines : ['  （本期没有达到成组条件的串讲）']),
    '',
    '本期动态与事件（标题 · 核心一句话）',
    ...(intelLines.length ? intelLines : ['  （本期没有动态条目）']),
    '',
    attachmentLine,
    ...(runUrl ? ['', `本次运行：${runUrl}`] : []),
    '',
    '—— 本邮件由研究方向雷达每日任务自动发送；内容均标注来源与证据边界，不替代原文。',
  ]
    .filter((line) => line !== null)
    .join('\n');

  const htmlParts = [
    `<p>研究方向雷达 <strong>${escapeHtml(date)}</strong> 期已生成并上线。</p>`,
    `<p>站点：<a href="${escapeHtml(`${base}/`)}">${escapeHtml(`${base}/`)}</a><br>本期雷达：<a href="${escapeHtml(`${base}/radar/${date}/`)}">${escapeHtml(`${base}/radar/${date}/`)}</a></p>`,
    '<h3>数据概览</h3><ul>',
    `<li>候选 ${candidatesIn} 篇 → 正式解读 ${papers.length} 篇；保留未完成 ${unresolved} 篇</li>`,
    `<li>同方向串讲 ${series.length} 组；进展、动态与重大事件 ${intel.length} 条</li>`,
    `<li>来源：成功 ${sourceSummary.success ?? 0} / 失败 ${sourceSummary.failed ?? 0} / 未配置 ${sourceSummary.unconfigured ?? 0}</li>`,
    cache ? `<li>阅读稿缓存：复用 ${cache.hits} 篇，新生成 ${cache.generated} 篇</li>` : '',
    warnings.length ? `<li>校验告警：${escapeHtml(warnings.join('；'))}</li>` : '<li>内容校验：通过，无告警</li>',
    '</ul>',
    papers.length
      ? `<h3>本期论文</h3><ol>${papers
          .map((paper) => {
            const dirs = (paper.directionIds || []).map(dirName).join(' / ');
            const oneLiner = paperOneLiner(paper, readingFor(paper), 90);
            return `<li><strong>${escapeHtml(paper.title)}</strong>${dirs ? `（${escapeHtml(dirs)}）` : ''}${oneLiner ? `<br><span style="color:#555">${escapeHtml(oneLiner)}</span>` : ''}</li>`;
          })
          .join('')}</ol>`
      : '',
    series.length ? `<h3>同方向串讲</h3><ul>${series.map((item) => `<li>${escapeHtml(item.title)}（${item.paperIds.length} 篇）</li>`).join('')}</ul>` : '',
    intel.length
      ? `<h3>本期动态与事件</h3><ul>${intel
          .map((item) => {
            const kind = INTEL_KIND_LABEL[item.kind] || item.kind || '动态';
            const oneLiner = intelOneLiner(item, 90);
            return `<li><strong>[${escapeHtml(kind)}] ${escapeHtml(item.title)}</strong>${oneLiner ? `<br><span style="color:#555">${escapeHtml(oneLiner)}</span>` : ''}</li>`;
          })
          .join('')}</ul>`
      : '',
    `<p>${escapeHtml(attachmentLine)}</p>`,
    runUrl ? `<p>本次运行：<a href="${escapeHtml(runUrl)}">${escapeHtml(runUrl)}</a></p>` : '',
    '<p style="color:#666;font-size:12px">本邮件由研究方向雷达每日任务自动发送；内容均标注来源与证据边界，不替代原文。</p>',
  ].join('\n');

  const attachments = pdf
    ? [{ filename: `radar-${date}.pdf`, contentType: 'application/pdf', content: fs.readFileSync(pdf.path) }]
    : [];
  return { subject, text, html: htmlParts, attachments };
}

export function composeFailureMail({ date, step = '', reason = '', runUrl = '', eventName = '', lastIssueDate = '', config }) {
  const base = siteBase(config || {});
  const stepLabel = step || reason || '未知步骤';
  const subject = `【研究方向雷达】${date} 运行失败：${stepLabel}`;
  const lines = [
    `研究方向雷达每日任务在 ${formatBeijing()}（北京时间）运行失败。`,
    '',
    `日期：${date}`,
    `失败步骤/原因：${stepLabel}`,
    reason && reason !== stepLabel ? `补充说明：${reason}` : '',
    `触发方式：${eventName || '未知'}`,
    runUrl ? `运行日志：${runUrl}` : '',
    lastIssueDate ? `当前最新已上线期号：${lastIssueDate}` : '',
    '',
    base ? `站点：${base}/` : '',
    '',
    '排查建议',
    '1. 打开上面的运行日志，查看失败步骤的最后几十行输出；',
    '2. 常见原因：本机 runner 离线 / 代理 7890 不通 / LLM 网关无响应 / arXiv 或 feed 超时 / 仓库 Secret 失效；',
    '3. 修复后可在 Actions 页面手动触发 workflow_dispatch 重跑（同一天重跑会复用本地阅读缓存）。',
    '',
    '—— 本邮件由研究方向雷达每日任务在失败时自动发送。',
  ].filter((line) => line !== null && line !== undefined);

  const html = `<p>研究方向雷达每日任务在 <strong>${escapeHtml(formatBeijing())}</strong>（北京时间）运行失败。</p>
<ul>
<li>日期：${escapeHtml(date)}</li>
<li>失败步骤/原因：${escapeHtml(stepLabel)}</li>
${reason && reason !== stepLabel ? `<li>补充说明：${escapeHtml(reason)}</li>` : ''}
<li>触发方式：${escapeHtml(eventName || '未知')}</li>
${runUrl ? `<li>运行日志：<a href="${escapeHtml(runUrl)}">${escapeHtml(runUrl)}</a></li>` : ''}
${lastIssueDate ? `<li>当前最新已上线期号：${escapeHtml(lastIssueDate)}</li>` : ''}
</ul>
<p>排查建议：打开运行日志查看失败步骤输出；常见原因为本机 runner 离线、代理 7890 不通、LLM 网关无响应、来源超时或 Secret 失效。修复后可在 Actions 页面手动重跑。</p>`;

  return { subject, text: lines.join('\n'), html, attachments: [] };
}

export function composeWatchdogMail({ today, lastIssueDate, runUrl = '', config, now = new Date() }) {
  const base = siteBase(config || {});
  const subject = `【研究方向雷达】漏跑告警：${today} 期尚未生成（最新期号 ${lastIssueDate || '无'}）`;
  const text = [
    `研究方向雷达漏跑检测：截至 ${formatBeijing(now)}（北京时间），content/issues/ 中仍没有 ${today} 期的数据。`,
    '',
    `今天：${today}`,
    `最新已生成期号：${lastIssueDate || '无'}`,
    base ? `站点：${base}/` : '',
    '',
    '可能原因',
    '1. 本机自托管 runner 离线或电脑休眠，GitHub Actions 的每日定时任务（08:17 北京时间）未能执行；',
    '2. 工作流在排队、运行中，或刚失败（失败时通常已有单独的失败告警邮件）；',
    '3. GitHub Actions 定时任务延迟（整点高负载时偶发延迟数分钟到数十分钟）。',
    '',
    '处理建议：唤醒本机、确认 runner 在线（仓库 Settings → Actions → Runners），再在 Actions 页面手动触发 Daily Research Radar。',
    runUrl ? `\n工作流页面：${runUrl}` : '',
    '',
    '—— 本邮件由研究方向雷达漏跑检测（watchdog）自动发送。',
  ]
    .filter(Boolean)
    .join('\n');
  const html = `<p>研究方向雷达漏跑检测：截至 <strong>${escapeHtml(formatBeijing(now))}</strong>（北京时间），仍没有 <strong>${escapeHtml(today)}</strong> 期的数据。</p>
<ul><li>最新已生成期号：${escapeHtml(lastIssueDate || '无')}</li>${base ? `<li>站点：<a href="${escapeHtml(`${base}/`)}">${escapeHtml(`${base}/`)}</a></li>` : ''}</ul>
<p>可能原因：本机自托管 runner 离线或电脑休眠导致 08:17 的定时任务未执行；或工作流失败/仍在运行/被 GitHub 延迟。处理建议：唤醒本机、确认 runner 在线后，在 Actions 页面手动触发 Daily Research Radar。</p>
${runUrl ? `<p>工作流页面：<a href="${escapeHtml(runUrl)}">${escapeHtml(runUrl)}</a></p>` : ''}`;
  return { subject, text, html, attachments: [] };
}

/** 读取当前落盘数据，返回最新一期视图（供报告与 PDF 使用） */
export async function loadNotifyView(root) {
  const raw = await loadSiteData(root);
  const data = applyRetention(raw, raw.config);
  const issue = data.issues[0];
  if (!issue) throw new Error('content/issues 下没有任何一期数据');
  return { data, view: buildIssueView(data, issue), config: data.config };
}

/** 解析布尔环境变量；未设置或无法识别时返回 undefined（交给调用方回落配置）。 */
function envBool(value) {
  if (value === undefined || value === null || value === '') return undefined;
  const text = String(value).trim().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(text)) return true;
  if (['0', 'false', 'no', 'off'].includes(text)) return false;
  return undefined;
}

/**
 * 生成整期雷达页 PDF（默认在 .cache/notify/ 下）。
 * 返回 { path, bytes } 或抛出错误，由调用方决定是否降级为「无附件邮件」。
 * 图片开关优先级：显式参数 includeImages > 环境变量 RADAR_PDF_IMAGES > config.notify.pdf.includeImages。
 */
export async function buildRadarPdf({ root, date, distDir = 'dist', config, includeImages, maxAttachmentBytes, outDir = null, browserPath = null }) {
  const notifyCfg = config?.notify?.pdf || {};
  const htmlPath = path.join(root, distDir, 'radar', date, 'index.html');
  const targetDir = outDir || path.join(root, '.cache', 'notify');
  const outPath = path.join(targetDir, `radar-${date}.pdf`);
  const limit = maxAttachmentBytes ?? notifyCfg.maxAttachmentBytes ?? 15 * 1024 * 1024;
  const resolvedImages = includeImages ?? envBool(process.env.RADAR_PDF_IMAGES) ?? Boolean(notifyCfg.includeImages);
  const result = await htmlToPdf({
    htmlPath,
    outPath,
    includeImages: resolvedImages,
    browserPath,
  });
  if (result.bytes > limit) {
    const error = new Error(`PDF 体积 ${(result.bytes / 1024 / 1024).toFixed(1)} MB 超过附件上限 ${(limit / 1024 / 1024).toFixed(1)} MB`);
    error.code = 'PDF_TOO_LARGE';
    error.pdfPath = result.path;
    error.bytes = result.bytes;
    throw error;
  }
  return result;
}

/**
 * 邮件通知主入口。
 * kind: 'success' | 'failure' | 'watchdog'
 */
export async function sendNotification({
  root,
  kind = 'success',
  date = null,
  reason = '',
  step = '',
  runUrl = '',
  eventName = '',
  dryRun = false,
  withPdf = true,
  includeImages = undefined,
  env = process.env,
  logger = console.log,
  transport = sendMail,
}) {
  const mail = resolveMailConfig(env);
  if (!isMailConfigured(mail) && !dryRun) {
    return { ok: false, skipped: true, reason: `邮件未配置，跳过发送（缺少 ${describeMissingMailEnv(mail).join('、') || '邮件配置'}）` };
  }

  let view = null;
  let config = null;
  let lastIssueDate = '';
  try {
    const loaded = await loadNotifyView(root);
    view = loaded.view;
    config = loaded.config;
    lastIssueDate = latestIssueDate(loaded.data);
  } catch (error) {
    // 失败告警可能发生在 checkout 之前（工作区还没有 content/），此时仍要尽量把邮件发出去
    if (kind === 'success') throw error;
    logger(`[notify] 读取落盘数据失败（${error.message}），改用最小信息发送告警`);
    try {
      config = await loadConfig(root);
    } catch {
      config = null;
    }
    lastIssueDate = listIssueDates(root)[0] || '';
  }
  const targetDate = date || view?.issue.date || todayInTimeZone(config?.runtime?.timezone || 'Asia/Shanghai');
  let mailContent;
  let pdf = null;

  if (kind === 'failure') {
    mailContent = composeFailureMail({ date: targetDate, step, reason, runUrl, eventName, lastIssueDate, config });
  } else if (kind === 'watchdog') {
    mailContent = composeWatchdogMail({ today: targetDate, lastIssueDate, runUrl, config });
  } else {
    let pdfNote = '';
    if (withPdf) {
      try {
        pdf = await buildRadarPdf({ root, date: targetDate, config, includeImages });
        logger(`[notify] PDF 已生成：${pdf.path}（${(pdf.bytes / 1024 / 1024).toFixed(1)} MB，浏览器 ${pdf.browser}）`);
      } catch (error) {
        pdfNote = error.message;
        logger(`[notify] PDF 生成失败，将发送不带附件的邮件：${error.message}`);
      }
    } else {
      pdfNote = '按参数跳过 PDF 生成';
    }
    mailContent = composeSuccessMail({ view, config, date: targetDate, pdf, pdfNote: pdf ? '' : pdfNote, runUrl });
  }

  const attachmentSummary = mailContent.attachments.map((item) => `${item.filename}（${(item.content.length / 1024 / 1024).toFixed(1)} MB）`).join('、');
  if (dryRun) {
    logger(`[notify] dry-run：${mailContent.subject}`);
    logger(`[notify] 收件人：${mail.to.join(', ') || '（未配置 MAIL_TO）'}`);
    logger(`[notify] 附件：${attachmentSummary || '无'}`);
    logger(`[notify] 正文预览：\n${mailContent.text.slice(0, 1200)}`);
    return { ok: true, dryRun: true, subject: mailContent.subject, text: mailContent.text, attachments: attachmentSummary, pdf };
  }

  const result = await transport({
    mail,
    subject: mailContent.subject,
    text: mailContent.text,
    html: mailContent.html,
    attachments: mailContent.attachments,
    logger,
  });
  logger(`[notify] 已发送邮件「${mailContent.subject}」→ ${result.accepted.join(', ')}（${(result.bytes / 1024).toFixed(0)} KB${attachmentSummary ? `，附件 ${attachmentSummary}` : ''}）`);
  return { ok: true, subject: mailContent.subject, accepted: result.accepted, messageId: result.messageId, pdf };
}
