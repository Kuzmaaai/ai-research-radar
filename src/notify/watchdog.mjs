// 漏跑检测（watchdog）：在预期时间之后检查 content/issues/ 是否已有“今天”的一期。
// 由独立工作流在 GitHub 托管 runner 上定时执行（不依赖本机自托管 runner 在线），
// 发现漏跑时通过同一套邮件配置发出告警。
import fs from 'node:fs';
import path from 'node:path';
import { todayInTimeZone } from '../lib/util.mjs';

export function zonedParts(date = new Date(), timeZone = 'Asia/Shanghai') {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const pick = (type) => parts.find((part) => part.type === type)?.value;
  const hour = Number(pick('hour')) % 24;
  return {
    today: `${pick('year')}-${pick('month')}-${pick('day')}`,
    hour,
    minute: Number(pick('minute')),
    label: `${pick('year')}-${pick('month')}-${pick('day')} ${String(hour).padStart(2, '0')}:${pick('minute')}`,
  };
}

export function listIssueDates(root) {
  const dir = path.join(root, 'content', 'issues');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => /^\d{4}-\d{2}-\d{2}\.json$/.test(name))
    .map((name) => name.slice(0, 10))
    .sort()
    .reverse();
}

/**
 * 判断是否漏跑：
 *   - 最新一期日期早于（时区中的）今天；且
 *   - 当前时间已过预期运行时间 + 宽限（默认 09:30，即 08:17 定时后约 73 分钟宽限）。
 */
export function evaluateWatchdog({ root, now = new Date(), timeZone = 'Asia/Shanghai', graceHour = 9, graceMinute = 30 }) {
  const parts = zonedParts(now, timeZone);
  const dates = listIssueDates(root);
  const lastIssueDate = dates[0] || '';
  const today = parts.today;
  const hasToday = dates.includes(today);
  const afterGrace = parts.hour * 60 + parts.minute >= graceHour * 60 + graceMinute;
  const stale = !hasToday;
  return {
    today,
    nowLabel: parts.label,
    lastIssueDate,
    issueCount: dates.length,
    hasToday,
    afterGrace,
    timeZone,
    stale,
    shouldAlert: stale && afterGrace,
  };
}
