import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import {
  buildMimeMessage,
  describeMissingMailEnv,
  dotStuff,
  encodeHeader,
  isMailConfigured,
  resolveMailConfig,
  sendMail,
} from '../src/notify/mail.mjs';
import { evaluateWatchdog, listIssueDates } from '../src/notify/watchdog.mjs';
import { buildTarHeader, createBackup, resolveBackupDir } from '../src/backup.mjs';
import { stageDist, syncStagedToRepo, findEncryptedFiles } from '../src/deploy.mjs';
import { fileUrlFor, findBrowsers } from '../src/notify/pdf.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function tmpDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function decodeEncodedWords(text) {
  return text.replace(/=\?UTF-8\?B\?([^?]+)\?=/g, (_, b64) => Buffer.from(b64, 'base64').toString('utf8'));
}

/** 最小假 SMTP 服务器：支持 EHLO / AUTH LOGIN / MAIL / RCPT / DATA / QUIT，记录会话与原始邮件 */
async function startFakeSmtp() {
  const sessions = [];
  const server = net.createServer((socket) => {
    const session = { commands: [], message: '', auth: null };
    sessions.push(session);
    let buffer = '';
    let inData = false;
    socket.write('220 fake-smtp.local ESMTP ready\r\n');
    let authStep = 0;
    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      if (inData) {
        const end = buffer.indexOf('\r\n.\r\n');
        if (end === -1) return;
        session.message = buffer.slice(0, end);
        buffer = buffer.slice(end + 5);
        inData = false;
        socket.write('250 2.0.0 queued\r\n');
      }
      while (buffer.includes('\r\n')) {
        const lineEnd = buffer.indexOf('\r\n');
        const line = buffer.slice(0, lineEnd);
        buffer = buffer.slice(lineEnd + 2);
        if (authStep === 1) {
          session.auth = { user: Buffer.from(line, 'base64').toString('utf8') };
          authStep = 2;
          socket.write('334 UGFzc3dvcmQ6\r\n');
          continue;
        }
        if (authStep === 2) {
          session.auth.pass = Buffer.from(line, 'base64').toString('utf8');
          authStep = 0;
          socket.write('235 2.7.0 authenticated\r\n');
          continue;
        }
        session.commands.push(line);
        if (/^EHLO /i.test(line)) {
          socket.write('250-fake-smtp.local\r\n250-PIPELINING\r\n250 AUTH LOGIN PLAIN\r\n');
        } else if (/^AUTH LOGIN$/i.test(line)) {
          authStep = 1;
          socket.write('334 VXNlcm5hbWU6\r\n');
        } else if (/^AUTH PLAIN /i.test(line)) {
          const token = line.slice('AUTH PLAIN '.length);
          const [, user, pass] = Buffer.from(token, 'base64').toString('utf8').split('\u0000');
          session.auth = { user, pass };
          socket.write('235 2.7.0 authenticated\r\n');
        } else if (/^MAIL FROM:/i.test(line)) {
          socket.write('250 2.1.0 ok\r\n');
        } else if (/^RCPT TO:/i.test(line)) {
          socket.write('250 2.1.5 ok\r\n');
        } else if (/^DATA$/i.test(line)) {
          inData = true;
          socket.write('354 end with <CRLF>.<CRLF>\r\n');
        } else if (/^QUIT$/i.test(line)) {
          socket.write('221 bye\r\n');
          socket.end();
        } else {
          socket.write('250 ok\r\n');
        }
      }
    });
    socket.on('error', () => {});
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return { server, port, sessions };
}

test('resolveMailConfig / isMailConfigured：环境变量解析与缺项识别', () => {
  const empty = resolveMailConfig({});
  assert.equal(isMailConfigured(empty), false);
  assert.deepEqual(describeMissingMailEnv(empty), ['SMTP_HOST', 'MAIL_FROM（或 SMTP_USER）', 'MAIL_TO']);

  const cfg = resolveMailConfig({
    SMTP_HOST: 'smtp.example.com',
    SMTP_PORT: '465',
    SMTP_USER: 'sender@example.com',
    SMTP_PASS: 'auth-code',
    MAIL_TO: 'a@example.com, b@example.com',
  });
  assert.equal(cfg.secure, true);
  assert.equal(cfg.from, 'sender@example.com');
  assert.deepEqual(cfg.to, ['a@example.com', 'b@example.com']);
  assert.equal(isMailConfigured(cfg), true);

  const starttls = resolveMailConfig({ SMTP_HOST: 'smtp.example.com', SMTP_PORT: '587', SMTP_USER: 'u', SMTP_PASS: 'p', MAIL_TO: 'a@example.com' });
  assert.equal(starttls.secure, false);
  assert.equal(isMailConfigured(starttls), true);

  const missingPass = resolveMailConfig({ SMTP_HOST: 'smtp.example.com', SMTP_USER: 'u', MAIL_TO: 'a@example.com' });
  assert.equal(isMailConfigured(missingPass), false);
  assert.deepEqual(describeMissingMailEnv(missingPass), ['SMTP_PASS']);
});

test('MIME 构造：中文主题/文件名编码、base64 折叠、附件与点号转义', () => {
  assert.equal(encodeHeader('plain ascii subject'), 'plain ascii subject');
  const encoded = encodeHeader('【研究方向雷达】2026-12-29 已更新：12 篇论文 · 3 组串讲 · 23 条动态');
  assert.match(encoded, /^=\?UTF-8\?B\?/);
  assert.equal(decodeEncodedWords(encoded.replace(/\r\n /g, '')).includes('【研究方向雷达】2026-12-29 已更新'), true);

  const message = buildMimeMessage({
    from: 'radar@example.com',
    fromName: '研究方向雷达',
    to: ['user@example.com'],
    subject: '【研究方向雷达】2026-12-29 已更新',
    text: '第一行\n.\n最后一行',
    attachments: [{ filename: 'radar-2026-12-29.pdf', contentType: 'application/pdf', content: Buffer.from('%PDF-1.7 fake') }],
    date: new Date('2026-12-29T00:30:00Z'),
    messageId: '<fixed@example.com>',
  });
  assert.match(message, /Subject: =\?UTF-8\?B\?/);
  assert.match(message, /Content-Type: multipart\/mixed; boundary="/);
  assert.match(message, /filename="radar-2026-12-29\.pdf"; filename\*=UTF-8''radar-2026-12-29\.pdf/);
  assert.match(message, /Content-Transfer-Encoding: base64/);
  const pdfPart = message.slice(message.indexOf('application/pdf'));
  const b64 = pdfPart.slice(pdfPart.indexOf('\r\n\r\n') + 4).split('\r\n--')[0].replace(/\r\n/g, '');
  assert.equal(Buffer.from(b64, 'base64').toString('utf8'), '%PDF-1.7 fake');
  // 每行不超过 78 字符（76 + CRLF）
  for (const line of message.split('\r\n')) {
    assert.ok(line.length <= 998, 'MIME 行不应超过 RFC 5322 限制');
    if (/^[A-Za-z0-9+/=]+$/.test(line)) assert.ok(line.length <= 78, `base64 行应折叠：${line.length}`);
  }
  assert.equal(dotStuff('a\r\n.\r\n..b'), 'a\r\n..\r\n...b');
});

test('sendMail：对假 SMTP 服务器完成 AUTH LOGIN + DATA 投递（含中文主题与 PDF 附件）', async () => {
  const server = await startFakeSmtp();
  try {
    const mail = resolveMailConfig({
      SMTP_HOST: '127.0.0.1',
      SMTP_PORT: String(server.port),
      SMTP_SECURE: 'false',
      SMTP_USER: 'sender@example.com',
      SMTP_PASS: 'secret-auth-code',
      MAIL_TO: 'one@example.com,two@example.com',
    });
    const result = await sendMail({
      mail,
      subject: '【研究方向雷达】2026-12-29 已更新：12 篇论文',
      text: '正文第一行\n.点开头的行',
      html: '<p>正文 <strong>HTML</strong></p>',
      attachments: [{ filename: 'radar-2026-12-29.pdf', contentType: 'application/pdf', content: Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.alloc(2000, 1)]) }],
    });
    assert.deepEqual(result.accepted, ['one@example.com', 'two@example.com']);
    const session = server.sessions[0];
    assert.deepEqual(session.auth, { user: 'sender@example.com', pass: 'secret-auth-code' });
    assert.ok(session.commands.includes('MAIL FROM:<sender@example.com>'));
    assert.ok(session.commands.includes('RCPT TO:<one@example.com>'));
    assert.ok(session.commands.includes('RCPT TO:<two@example.com>'));
    const message = session.message;
    assert.match(decodeEncodedWords(message.split('\r\n')[0] + message), /研究方向雷达/);
    // 正文为 base64 编码，解码后应保留原文（含以点开头的行）；DATA 中不会出现未转义的 "\r\n." 行
    const textPart = message.slice(message.indexOf('Content-Type: text/plain'));
    const textB64 = textPart.slice(textPart.indexOf('\r\n\r\n') + 4).split('\r\n--')[0].replace(/\r\n/g, '');
    assert.equal(Buffer.from(textB64, 'base64').toString('utf8'), '正文第一行\r\n.点开头的行');
    assert.doesNotMatch(message, /\r\n\.点开头的行/);
    assert.match(message, /Content-Type: application\/pdf/);
    assert.match(message, /radar-2026-12-29\.pdf/);
  } finally {
    server.server.close();
  }
});

test('sendMail：配置不完整时抛出 MAIL_NOT_CONFIGURED', async () => {
  await assert.rejects(
    () => sendMail({ mail: resolveMailConfig({}), subject: 'x', text: 'y' }),
    (error) => error.code === 'MAIL_NOT_CONFIGURED',
  );
});

test('evaluateWatchdog：今天已有期号不告警；缺今天期号且过宽限才告警', () => {
  const dir = tmpDir('radar-watchdog-');
  try {
    fs.mkdirSync(path.join(dir, 'content', 'issues'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'content', 'issues', '2026-12-28.json'), '{}');
    fs.writeFileSync(path.join(dir, 'content', 'issues', '2026-12-29.json'), '{}');
    assert.deepEqual(listIssueDates(dir), ['2026-12-29', '2026-12-28']);

    // 北京时间 2026-12-29 09:40 → 今天已有期号
    const ok = evaluateWatchdog({ root: dir, now: new Date('2026-12-29T01:40:00Z') });
    assert.equal(ok.hasToday, true);
    assert.equal(ok.shouldAlert, false);

    // 北京时间 2026-12-30 09:00（未到 09:30 宽限）→ 缺今天但不告警
    const early = evaluateWatchdog({ root: dir, now: new Date('2026-12-30T01:00:00Z') });
    assert.equal(early.stale, true);
    assert.equal(early.afterGrace, false);
    assert.equal(early.shouldAlert, false);

    // 北京时间 2026-12-30 09:40 → 告警
    const alert = evaluateWatchdog({ root: dir, now: new Date('2026-12-30T01:40:00Z') });
    assert.equal(alert.today, '2026-12-30');
    assert.equal(alert.lastIssueDate, '2026-12-29');
    assert.equal(alert.shouldAlert, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('backup：零依赖 tar.gz 可被系统 tar 读取、排除缓存目录并执行保留策略', async () => {
  const root = tmpDir('radar-backup-src-');
  const outDir = tmpDir('radar-backup-out-');
  try {
    fs.mkdirSync(path.join(root, 'config'), { recursive: true });
    fs.mkdirSync(path.join(root, 'content', 'issues'), { recursive: true });
    fs.mkdirSync(path.join(root, 'content', 'fulltext'), { recursive: true });
    fs.mkdirSync(path.join(root, 'content', 'figures', 'arxiv-1'), { recursive: true });
    fs.writeFileSync(path.join(root, 'config', 'config.json'), '{"ok":true}\n');
    fs.writeFileSync(path.join(root, 'content', 'issues', '2026-12-29.json'), '{"date":"2026-12-29"}\n');
    fs.writeFileSync(path.join(root, 'content', 'fulltext', 'huge.txt'), 'should-be-excluded');
    fs.writeFileSync(path.join(root, 'content', 'figures', 'arxiv-1', 'fig.png'), Buffer.alloc(128, 2));

    assert.equal(resolveBackupDir(root, {}).endsWith('.radar-backups'), true);
    assert.equal(resolveBackupDir(root, { RADAR_BACKUP_DIR: 'custom-backups' }), path.join(root, 'custom-backups'));

    const header = buildTarHeader({ name: 'a.txt', size: 5, mtime: new Date('2026-12-29T00:00:00Z') });
    assert.equal(header.length, 512);
    assert.equal(header.subarray(257, 263).toString('ascii'), 'ustar\0');
    assert.equal(header.subarray(124, 136).toString('ascii').startsWith('00000000005'), true);

    let first;
    for (let i = 0; i < 5; i += 1) {
      first = first || null;
      const result = await createBackup({ root, outDir, keep: 3, now: new Date(Date.UTC(2026, 11, 29, 0, 0, i)) });
      assert.ok(result.files >= 2);
      assert.match(result.file, /radar-backup-20261229-08000\d\.tar\.gz$/);
      const gz = fs.readFileSync(result.file);
      assert.equal(gz.subarray(0, 2).toString('hex'), '1f8b');
      const tar = zlib.gunzipSync(gz);
      assert.equal(tar.length % 512, 0);
      const names = [];
      for (let offset = 0; offset + 512 <= tar.length; offset += 512) {
        const block = tar.subarray(offset, offset + 512);
        if (block.every((byte) => byte === 0)) break;
        names.push(block.subarray(0, 100).toString('utf8').replace(/\0.*$/, ''));
        const size = parseInt(block.subarray(124, 136).toString('ascii').replace(/\0.*$/, '').trim() || '0', 8);
        offset += Math.ceil(size / 512) * 512;
      }
      assert.ok(names.includes('_backup-manifest.json'));
      assert.ok(names.includes('content/issues/2026-12-29.json'));
      assert.ok(!names.some((name) => name.includes('fulltext')), '默认应排除 fulltext 缓存');
      assert.ok(!names.some((name) => name.includes('figures')), '默认应排除 figures 缓存');
    }
    const kept = fs.readdirSync(outDir);
    assert.equal(kept.length, 3, '保留策略应只保留最近 3 份');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(outDir, { recursive: true, force: true });
  }
});

test('deploy 增量同步：只写变化文件、删除下线文件、不触碰 .git', () => {
  const base = tmpDir('radar-deploy-');
  try {
    const stage = path.join(base, 'stage');
    const repo = path.join(base, 'repo');
    fs.mkdirSync(path.join(base, 'dist', 'radar', '2026-12-29'), { recursive: true });
    fs.mkdirSync(path.join(base, 'dist', 'old'), { recursive: true });
    fs.writeFileSync(path.join(base, 'dist', 'index.html'), 'hello v1');
    fs.writeFileSync(path.join(base, 'dist', 'radar', '2026-12-29', 'index.html'), 'radar');
    fs.writeFileSync(path.join(base, 'dist', 'old', 'page.html'), 'old');
    // .css 是会被本机透明加密改写的扩展名（node 写盘变密文、node 读回仍是明文）：
    // 暂存后必须已被子进程重写成明文，否则 git 会把密文推上 gh-pages
    fs.writeFileSync(path.join(base, 'dist', 'site.css'), ':root{--a:1}');
    stageDist(path.join(base, 'dist'), stage);
    const stageEncrypted = findEncryptedFiles(stage);
    if (stageEncrypted !== null) assert.deepEqual(stageEncrypted, [], '暂存目录不应残留密文文件');

    fs.mkdirSync(path.join(repo, '.git'), { recursive: true });
    fs.writeFileSync(path.join(repo, '.git', 'HEAD'), 'ref: refs/heads/gh-pages\n');
    fs.writeFileSync(path.join(repo, 'stale.html'), 'stale');
    fs.mkdirSync(path.join(repo, 'old'), { recursive: true });
    fs.writeFileSync(path.join(repo, 'old', 'page.html'), 'old');
    fs.writeFileSync(path.join(repo, 'index.html'), 'hello v1');

    const first = syncStagedToRepo(stage, repo);
    assert.equal(first.deleted, 1);
    assert.deepEqual(first.deletedFiles, ['stale.html']);
    assert.equal(first.writtenFiles.includes('index.html'), false, '内容未变的文件不应重写');
    assert.equal(first.writtenFiles.includes('.nojekyll'), true);
    assert.equal(fs.existsSync(path.join(repo, 'stale.html')), false);
    assert.equal(fs.readFileSync(path.join(repo, '.git', 'HEAD'), 'utf8'), 'ref: refs/heads/gh-pages\n');
    const repoEncrypted = findEncryptedFiles(repo);
    if (repoEncrypted !== null) assert.deepEqual(repoEncrypted, [], '同步后的仓库工作树不应残留密文文件');
    assert.equal(fs.existsSync(path.join(repo, 'site.css')), true);

    // 第二轮：完全无变化
    const second = syncStagedToRepo(stage, repo);
    assert.equal(second.written, 0);
    assert.equal(second.deleted, 0);

    // 修改 dist 再暂存：只有变化的文件被写入
    fs.writeFileSync(path.join(base, 'dist', 'index.html'), 'hello v2');
    const stage2 = path.join(base, 'stage2');
    stageDist(path.join(base, 'dist'), stage2);
    const third = syncStagedToRepo(stage2, repo);
    assert.deepEqual(third.writtenFiles, ['index.html']);
    assert.equal(fs.readFileSync(path.join(repo, 'index.html'), 'utf8'), 'hello v2');
  } finally {
    try {
      fs.rmSync(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {
      // Windows 上子进程刚退出时工作目录偶尔仍被占用，清理失败不影响断言
    }
  }
});

test('pdf 工具函数：本地文件 URL 编码与浏览器探测', () => {
  assert.match(fileUrlFor(path.join(ROOT, 'dist', 'index.html')), /^file:\/\/\/.*dist\/index\.html$/);
  assert.equal(fileUrlFor('a b/c.html').includes('a%20b/c.html'), true);
  assert.deepEqual(findBrowsers({ env: {}, candidates: [] }), []);
  assert.deepEqual(findBrowsers({ env: { RADAR_BROWSER: path.join(ROOT, 'package.json') }, candidates: [] }).length, 1);
  assert.equal(findBrowsers({ env: {}, candidates: [path.join(ROOT, 'definitely-missing-browser')] }).length, 0);
});

test('成功邮件：主题与正文都带论文/动态的核心一句话（不只是标题）', async () => {
  const { composeSuccessMail, paperOneLiner, intelOneLiner } = await import('../src/notify/report.mjs');
  // 辅助函数：去掉模板前缀、按句读截断
  assert.equal(paperOneLiner({ id: 'p', title: 'T', task: '任务描述' }, { deck: '核心主张：先选证据再写答案，再给结论。' }), '先选证据再写答案，再给结论。');
  assert.equal(intelOneLiner({ title: 'H', whatHappened: '某团队发布了新框架，显著降低推理成本。第二句不应出现。' }, 80), '某团队发布了新框架，显著降低推理成本');
  assert.equal(paperOneLiner({ id: 'p', title: 'T', task: '只靠任务字段也能总结' }, null), '只靠任务字段也能总结');

  const view = {
    papers: [
      { id: 'paper-a', title: 'Paper A Title', directionIds: ['dir-a'], task: '论文任务兜底' },
      { id: 'paper-b', title: 'Paper B Title', directionIds: ['dir-b'], task: '另一篇论文任务' },
    ],
    series: [],
    intel: [
      { id: 'intel-a', title: 'Event Headline', kind: 'update', importance: 'high', whatHappened: '某公司上线新模型并开放 API 访问。后续细节。' },
      { id: 'intel-b', title: 'Progress Headline', kind: 'progress', importance: 'medium', whatHappened: '某研究团队提出更低成本的训练方案。' },
    ],
    topPicks: ['paper-a'],
    manifest: {},
    sourceSummary: { success: 2, failed: 0, unconfigured: 0 },
    validation: { warnings: [] },
    readings: {
      single: { 'paper-a': { deck: '核心主张：表格基础模型按查询选上下文的增益多来自固定规则。' } },
      radar: { 'paper-b': { deck: '这项工作改了什么：用双通道优势修复组合优化求解。' } },
    },
  };
  const config = {
    site: { baseUrl: 'https://example.test/radar/' },
    directionById: new Map([
      ['dir-a', { name: 'LLM 基础' }],
      ['dir-b', { name: 'Agentic' }],
    ]),
  };
  const mail = composeSuccessMail({ view, config, date: '2026-12-29', pdf: null });
  // 主题：包含精选论文与动态的核心一句话 + 数量汇总
  assert.match(mail.subject, /^【研究方向雷达】2026-12-29：/);
  assert.equal(mail.subject.includes('表格基础模型按查询选上下文的增益多来自固定规则'), true);
  assert.equal(mail.subject.includes('某公司上线新模型并开放 API 访问'), true);
  assert.equal(mail.subject.includes('2 篇论文 · 0 组串讲 · 2 条动态'), true);
  // 纯文本：每篇论文、每条动态都跟一句核心摘要
  assert.equal(mail.text.includes('核心：表格基础模型按查询选上下文的增益多来自固定规则。'), true);
  assert.equal(mail.text.includes('核心：用双通道优势修复组合优化求解'), true);
  assert.equal(mail.text.includes('[动态] Event Headline'), true);
  assert.equal(mail.text.includes('核心：某公司上线新模型并开放 API 访问'), true);
  assert.equal(mail.text.includes('核心：某研究团队提出更低成本的训练方案'), true);
  // HTML：标题 + 摘要，且对动态内容做转义
  assert.equal(mail.html.includes('本期动态与事件'), true);
  assert.equal(mail.html.includes('表格基础模型按查询选上下文的增益多来自固定规则'), true);
  assert.equal(mail.html.includes('某研究团队提出更低成本的训练方案'), true);
});
