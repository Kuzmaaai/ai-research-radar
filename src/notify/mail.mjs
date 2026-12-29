// 零依赖 SMTP 发信客户端（node:net / node:tls）。
// 支持：
//   - 465 端口隐式 TLS（secure: true）与 587/25 端口 STARTTLS 升级；
//   - AUTH LOGIN / AUTH PLAIN（按服务器 EHLO 能力选择）；
//   - 无认证中继（仅本地测试或可信内网，配置不填 user/pass 时跳过 AUTH）；
//   - multipart/mixed（纯文本 + 可选 HTML + base64 附件），中文主题与文件名按 RFC 2047 / RFC 2231 编码；
//   - 正文与附件 76 列 base64 折叠、DATA 阶段点号透明处理。
import net from 'node:net';
import tls from 'node:tls';
import os from 'node:os';
import crypto from 'node:crypto';

function parseBool(value) {
  return ['1', 'true', 'yes', 'on'].includes(String(value ?? '').trim().toLowerCase());
}

/**
 * 解析邮件配置：全部来自环境变量（GitHub Secrets / 本机 .env），不写进仓库。
 *   SMTP_HOST / SMTP_PORT / SMTP_SECURE / SMTP_USER / SMTP_PASS / MAIL_FROM / MAIL_TO
 * MAIL_TO 可用逗号或分号分隔多个收件人；MAIL_FROM 缺省时用 SMTP_USER。
 */
export function resolveMailConfig(env = process.env) {
  const host = String(env.SMTP_HOST || '').trim();
  const port = Number(env.SMTP_PORT || 0) || 465;
  const secure = env.SMTP_SECURE === undefined || env.SMTP_SECURE === '' ? port === 465 : parseBool(env.SMTP_SECURE);
  const user = String(env.SMTP_USER || '').trim();
  const pass = String(env.SMTP_PASS || '');
  const from = String(env.MAIL_FROM || user || '').trim();
  const to = String(env.MAIL_TO || '')
    .split(/[,;]/)
    .map((item) => item.trim())
    .filter(Boolean);
  return {
    host,
    port,
    secure,
    user,
    pass,
    from,
    to,
    timeoutMs: Number(env.SMTP_TIMEOUT_MS || 0) || 45000,
    tlsRejectUnauthorized: parseBool(env.SMTP_TLS_REJECT_UNAUTHORIZED ?? 'true'),
  };
}

export function isMailConfigured(mail) {
  if (!mail || !mail.host || !mail.from || !mail.to?.length) return false;
  if ((mail.user && !mail.pass) || (!mail.user && mail.pass)) return false;
  return true;
}

export function describeMissingMailEnv(mail) {
  const missing = [];
  if (!mail?.host) missing.push('SMTP_HOST');
  if (!mail?.from) missing.push('MAIL_FROM（或 SMTP_USER）');
  if (!mail?.to?.length) missing.push('MAIL_TO');
  if (mail?.user && !mail?.pass) missing.push('SMTP_PASS');
  if (!mail?.user && mail?.pass) missing.push('SMTP_USER');
  return missing;
}

/* ---------------------------- MIME 构造 ---------------------------- */

function wrapBase64(buffer) {
  const text = Buffer.from(buffer).toString('base64');
  return text.match(/.{1,76}/g)?.join('\r\n') ?? '';
}

/** 按字符边界编码 RFC 2047 encoded-word，避免截断多字节 UTF-8；纯 ASCII 原样返回 */
export function encodeHeader(value, { maxBytesPerWord = 30 } = {}) {
  const text = String(value ?? '');
  if (/^[\x20-\x7E\t]*$/.test(text)) return text;
  const words = [];
  let current = '';
  let currentBytes = 0;
  for (const char of text) {
    const size = Buffer.byteLength(char, 'utf8');
    if (currentBytes + size > maxBytesPerWord && current) {
      words.push(current);
      current = '';
      currentBytes = 0;
    }
    current += char;
    currentBytes += size;
  }
  if (current) words.push(current);
  return words.map((word) => `=?UTF-8?B?${Buffer.from(word, 'utf8').toString('base64')}?=`).join('\r\n ');
}

function encodeParamFilename(filename) {
  const ascii = String(filename).replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_');
  const encoded = encodeURIComponent(String(filename)).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return { ascii, extended: `UTF-8''${encoded}` };
}

function normalizeNewlines(text) {
  return String(text ?? '').replace(/\r?\n/g, '\r\n');
}

function textPart(text, subtype = 'plain') {
  return [
    `Content-Type: text/${subtype}; charset=UTF-8`,
    'Content-Transfer-Encoding: base64',
    '',
    wrapBase64(Buffer.from(normalizeNewlines(text), 'utf8')),
  ].join('\r\n');
}

function attachmentPart({ filename, contentType = 'application/octet-stream', content, contentId }) {
  const buffer = Buffer.isBuffer(content) ? content : Buffer.from(String(content), 'utf8');
  const { ascii, extended } = encodeParamFilename(filename);
  const headers = [
    `Content-Type: ${contentType}; name="${ascii}"`,
    'Content-Transfer-Encoding: base64',
    `Content-Disposition: attachment; filename="${ascii}"; filename*=${extended}`,
  ];
  if (contentId) headers.push(`Content-ID: <${contentId}>`, 'Content-Location: inline');
  return [...headers, '', wrapBase64(buffer)].join('\r\n');
}

/**
 * 生成 RFC 5322 邮件原文（CRLF 行尾，未做 SMTP 点号转义）。
 */
export function buildMimeMessage({
  from,
  fromName = '',
  to,
  subject,
  text = '',
  html = '',
  attachments = [],
  date = new Date(),
  messageId,
  replyTo = '',
}) {
  const recipients = Array.isArray(to) ? to : String(to || '').split(/[,;]/).map((s) => s.trim()).filter(Boolean);
  const domain = String(from).split('@')[1] || 'localhost';
  const id = messageId || `<${crypto.randomUUID()}@${domain}>`;
  const headers = [];
  headers.push(`From: ${fromName ? `${encodeHeader(fromName)} <${from}>` : `<${from}>`}`);
  headers.push(`To: ${recipients.map((address) => `<${address}>`).join(', ')}`);
  if (replyTo) headers.push(`Reply-To: <${replyTo}>`);
  headers.push(`Subject: ${encodeHeader(subject)}`);
  headers.push(`Date: ${date.toUTCString().replace('GMT', '+0000')}`);
  headers.push(`Message-ID: ${id}`);
  if (attachments.length && !html) headers.push('Auto-Submitted: auto-generated');

  let body;
  if (attachments.length) {
    const boundary = `----radar-${crypto.randomBytes(12).toString('hex')}`;
    headers.push('MIME-Version: 1.0');
    headers.push(`Content-Type: multipart/mixed; boundary="${boundary}"`);
    const parts = [];
    if (html) {
      const altBoundary = `----radar-alt-${crypto.randomBytes(8).toString('hex')}`;
      parts.push(
        [
          `--${boundary}`,
          `Content-Type: multipart/alternative; boundary="${altBoundary}"`,
          '',
          `--${altBoundary}`,
          textPart(text, 'plain'),
          `--${altBoundary}`,
          textPart(html, 'html'),
          `--${altBoundary}--`,
        ].join('\r\n'),
      );
    } else {
      parts.push([`--${boundary}`, textPart(text, 'plain')].join('\r\n'));
    }
    for (const attachment of attachments) {
      parts.push([`--${boundary}`, attachmentPart(attachment)].join('\r\n'));
    }
    parts.push(`--${boundary}--`);
    body = parts.join('\r\n');
  } else if (html) {
    const boundary = `----radar-alt-${crypto.randomBytes(10).toString('hex')}`;
    headers.push('MIME-Version: 1.0');
    headers.push(`Content-Type: multipart/alternative; boundary="${boundary}"`);
    body = [`--${boundary}`, textPart(text, 'plain'), `--${boundary}`, textPart(html, 'html'), `--${boundary}--`].join('\r\n');
  } else {
    headers.push('MIME-Version: 1.0');
    body = textPart(text, 'plain');
  }
  return `${headers.join('\r\n')}\r\n\r\n${body}\r\n`;
}

/** SMTP DATA 阶段的点号透明处理（行首 "." 双写） */
export function dotStuff(raw) {
  return raw.replace(/(^|\r\n)\./g, '$1..');
}

/* ---------------------------- SMTP 会话 ---------------------------- */

class SmtpConnection {
  constructor(socket, timeoutMs) {
    this.socket = socket;
    this.timeoutMs = timeoutMs;
    this.buffer = '';
    this.waiters = [];
    this.closed = false;
    this.error = null;
    this.attach(socket);
  }

  attach(socket) {
    this.socket = socket;
    socket.setTimeout(this.timeoutMs);
    socket.on('data', (chunk) => {
      this.buffer += chunk.toString('utf8');
      this.flush();
    });
    socket.on('error', (error) => this.fail(error));
    socket.on('timeout', () => this.fail(new Error(`SMTP 连接超时（${this.timeoutMs}ms）`)));
    socket.on('close', () => {
      if (this.waiters.length) this.fail(new Error('SMTP 连接被服务器关闭'));
    });
  }

  fail(error) {
    this.error = error;
    while (this.waiters.length) this.waiters.shift().reject(error);
  }

  flush() {
    while (this.waiters.length) {
      const lines = [];
      let consumed = 0;
      let complete = false;
      const rawLines = this.buffer.split('\r\n');
      for (let i = 0; i < rawLines.length - 1; i += 1) {
        const line = rawLines[i];
        lines.push(line);
        consumed += line.length + 2;
        if (/^\d{3} /.test(line)) {
          complete = true;
          break;
        }
      }
      if (!complete) return;
      this.buffer = this.buffer.slice(consumed);
      const last = lines[lines.length - 1];
      const code = Number(last.slice(0, 3));
      const text = lines.map((line) => line.slice(4)).join('\n');
      const waiter = this.waiters.shift();
      if (code >= 400) {
        const error = new Error(`SMTP ${code}: ${text}`);
        error.code = code;
        error.response = text;
        waiter.reject(error);
      } else {
        waiter.resolve({ code, lines, text });
      }
    }
  }

  readResponse() {
    if (this.error) return Promise.reject(this.error);
    return new Promise((resolve, reject) => this.waiters.push({ resolve, reject }));
  }

  async command(line, expectCodes = [250]) {
    if (line !== null) this.socket.write(`${line}\r\n`);
    const response = await this.readResponse();
    if (!expectCodes.includes(response.code)) {
      const error = new Error(`SMTP 命令失败（期望 ${expectCodes.join('/')}）：${line ? line.split(' ')[0] : '握手'} → ${response.code} ${response.text}`);
      error.code = response.code;
      error.response = response.text;
      throw error;
    }
    return response;
  }

  writeRaw(data) {
    return new Promise((resolve, reject) => {
      this.socket.write(data, 'utf8', (error) => (error ? reject(error) : resolve()));
    });
  }
}

function connectSocket({ host, port, secure, timeoutMs, tlsRejectUnauthorized, servername }) {
  return new Promise((resolve, reject) => {
    const options = { host, port, servername: servername || host };
    if (secure) {
      options.rejectUnauthorized = tlsRejectUnauthorized;
      const socket = tls.connect(options, () => resolve(socket));
      socket.setTimeout(timeoutMs);
      socket.once('timeout', () => socket.destroy(new Error(`SMTP 连接超时（${timeoutMs}ms）`)));
      socket.once('error', reject);
    } else {
      const socket = net.connect(options, () => resolve(socket));
      socket.setTimeout(timeoutMs);
      socket.once('timeout', () => socket.destroy(new Error(`SMTP 连接超时（${timeoutMs}ms）`)));
      socket.once('error', reject);
    }
  });
}

function upgradeToTls(socket, { host, tlsRejectUnauthorized }) {
  return new Promise((resolve, reject) => {
    socket.removeAllListeners('data');
    socket.removeAllListeners('error');
    socket.removeAllListeners('timeout');
    const options = { socket, servername: host, rejectUnauthorized: tlsRejectUnauthorized };
    const secureSocket = tls.connect(options, () => resolve(secureSocket));
    secureSocket.once('error', reject);
  });
}

function parseEhloCapabilities(response) {
  const lines = response.lines.slice(1).map((line) => line.slice(4).trim().toUpperCase());
  return {
    raw: lines,
    starttls: lines.some((line) => line === 'STARTTLS'),
    authLogin: lines.some((line) => line.startsWith('AUTH') && /\bLOGIN\b/.test(line)),
    authPlain: lines.some((line) => line.startsWith('AUTH') && /\bPLAIN\b/.test(line)),
  };
}

/**
 * 发送一封邮件。返回 { accepted, response, messageId }。
 * options: { mail: resolveMailConfig() 的结果, subject, text, html, attachments, logger }
 */
export async function sendMail({ mail, subject, text = '', html = '', attachments = [], logger = () => {}, now = new Date() }) {
  if (!isMailConfigured(mail)) {
    const error = new Error(`邮件配置不完整，缺少：${describeMissingMailEnv(mail).join('、')}`);
    error.code = 'MAIL_NOT_CONFIGURED';
    throw error;
  }
  const hostname = String(os.hostname() || 'localhost').replace(/[^A-Za-z0-9.-]/g, '') || 'localhost';
  const messageId = `<${crypto.randomUUID()}@${mail.from.split('@')[1] || 'localhost'}>`;
  const raw = buildMimeMessage({
    from: mail.from,
    fromName: mail.fromName || '',
    to: mail.to,
    subject,
    text,
    html,
    attachments,
    date: now,
    messageId,
  });
  const data = `${dotStuff(raw)}\r\n.\r\n`;

  logger(`[mail] 连接 ${mail.host}:${mail.port}（${mail.secure ? 'TLS' : '明文/STARTTLS'}）`);
  const socket = await connectSocket(mail);
  let conn = new SmtpConnection(socket, mail.timeoutMs);
  try {
    const greeting = await conn.readResponse();
    if (greeting.code !== 220) throw new Error(`SMTP 握手失败：${greeting.code} ${greeting.text}`);

    let ehlo = await conn.command(`EHLO ${hostname}`, [250]);
    let caps = parseEhloCapabilities(ehlo);
    if (!mail.secure && caps.starttls) {
      await conn.command('STARTTLS', [220]);
      const plainSocket = conn.socket;
      const secureSocket = await upgradeToTls(plainSocket, mail);
      conn.attach(secureSocket);
      ehlo = await conn.command(`EHLO ${hostname}`, [250]);
      caps = parseEhloCapabilities(ehlo);
      logger('[mail] 已通过 STARTTLS 升级为加密连接');
    } else if (!mail.secure) {
      logger('[mail] 服务器未提供 STARTTLS，继续明文会话');
    }

    if (mail.user) {
      if (caps.authPlain && !caps.authLogin) {
        const token = Buffer.from(`\u0000${mail.user}\u0000${mail.pass}`, 'utf8').toString('base64');
        await conn.command(`AUTH PLAIN ${token}`, [235]);
      } else {
        await conn.command('AUTH LOGIN', [334]);
        await conn.command(Buffer.from(mail.user, 'utf8').toString('base64'), [334]);
        await conn.command(Buffer.from(mail.pass, 'utf8').toString('base64'), [235]);
      }
      logger(`[mail] 已认证（${mail.user}）`);
    }

    await conn.command(`MAIL FROM:<${mail.from}>`, [250]);
    for (const recipient of mail.to) {
      await conn.command(`RCPT TO:<${recipient}>`, [250, 251]);
    }
    await conn.command('DATA', [354]);
    await conn.writeRaw(data);
    const accepted = await conn.command(null, [250]);
    try {
      await conn.command('QUIT', [221]);
    } catch {
      // 服务器在 QUIT 阶段断开不影响已接受的结果
    }
    return { accepted: mail.to, response: accepted.text, messageId, bytes: Buffer.byteLength(raw) };
  } finally {
    try {
      conn.socket.end();
      conn.socket.destroy();
    } catch {
      // ignore
    }
  }
}
