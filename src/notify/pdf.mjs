// 把整期雷达页（dist/radar/<date>/index.html）打印成 PDF 附件。
// 使用本机已安装的 Chrome / Edge / Chromium 无头模式（--print-to-pdf），不引入 npm 依赖。
// 注意：Edge/Chrome 打印的 PDF 直出到临时目录，随后由 Node 读取并校验 %PDF- 头，避免本机透明加密影响。
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BROWSER_CANDIDATES = {
  win32: [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  ],
  darwin: [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ],
  linux: [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge',
    '/snap/bin/chromium',
  ],
};

/** 按顺序列出可用的无头浏览器：显式环境变量 > 配置项 > 系统常见安装路径（去重） */
export function findBrowsers({ env = process.env, candidates } = {}) {
  const explicit = [env.RADAR_BROWSER, env.CHROME_PATH, env.PUPPETEER_EXECUTABLE_PATH].filter(Boolean);
  const list = [...explicit, ...(candidates || BROWSER_CANDIDATES[process.platform] || [])];
  const seen = new Set();
  const found = [];
  for (const candidate of list) {
    if (!candidate || seen.has(candidate)) continue;
    seen.add(candidate);
    if (fs.existsSync(candidate)) found.push(candidate);
  }
  return found;
}

export function findBrowser(options = {}) {
  return findBrowsers(options)[0] || null;
}

export function fileUrlFor(filePath) {
  const resolved = path.resolve(filePath).replace(/\\/g, '/');
  const prefix = resolved.startsWith('/') ? 'file://' : 'file:///';
  return `${prefix}${resolved.split('/').map((segment) => encodeURIComponent(segment)).join('/')}`;
}

function runProcess(command, args, { timeoutMs = 180000 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
    let stderr = '';
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try {
        child.kill();
      } catch {
        // ignore
      }
      reject(new Error(`PDF 渲染超时（${timeoutMs}ms）`));
    }, timeoutMs);
    child.stderr.on('data', (chunk) => {
      stderr = `${stderr}${chunk.toString('utf8')}`.slice(-4000);
    });
    child.on('error', (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error(`无法启动浏览器：${error.message}`));
    });
    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ code, stderr });
    });
  });
}

/**
 * 将本地 HTML 文件渲染为 PDF。
 * includeImages=false 时禁用图片加载（整期雷达页 100+ 页，含图表时 PDF 可达 18MB；纯文字约 8MB，更适合作为邮件附件）。
 */
export async function htmlToPdf({ htmlPath, outPath, includeImages = false, browserPath = null, timeoutMs = 240000 }) {
  const source = path.resolve(htmlPath);
  if (!fs.existsSync(source)) throw new Error(`htmlToPdf：HTML 文件不存在：${source}`);
  const browsers = browserPath ? [browserPath] : findBrowsers();
  if (browsers.length === 0) throw new Error('未找到可用的 Chrome / Edge / Chromium（可通过环境变量 RADAR_BROWSER 指定路径）');
  const output = path.resolve(outPath);
  fs.mkdirSync(path.dirname(output), { recursive: true });

  const failures = [];
  for (const browser of browsers) {
    fs.rmSync(output, { force: true });
    const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'radar-pdf-'));
    const args = [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-background-networking',
      '--hide-scrollbars',
      '--no-pdf-header-footer',
      `--user-data-dir=${profileDir}`,
      `--print-to-pdf=${output}`,
      fileUrlFor(source),
    ];
    if (!includeImages) args.splice(1, 0, '--blink-settings=imagesEnabled=false');
    try {
      const { code, stderr } = await runProcess(browser, args, { timeoutMs });
      if (!fs.existsSync(output) || fs.statSync(output).size === 0) {
        const detail = stderr.split(/\r?\n/).filter(Boolean).slice(-2).join(' | ');
        failures.push(`${path.basename(browser)} 退出码 ${code}${detail ? `（${detail.slice(0, 200)}）` : ''}`);
        continue;
      }
      const header = Buffer.alloc(5);
      const fd = fs.openSync(output, 'r');
      try {
        fs.readSync(fd, header, 0, 5, 0);
      } finally {
        fs.closeSync(fd);
      }
      if (header.toString('latin1') !== '%PDF-') {
        failures.push(`${path.basename(browser)} 输出的不是合法 PDF`);
        continue;
      }
      return { path: output, bytes: fs.statSync(output).size, browser };
    } catch (error) {
      failures.push(`${path.basename(browser)}：${error.message}`);
    } finally {
      try {
        fs.rmSync(profileDir, { recursive: true, force: true });
      } catch {
        // ignore
      }
    }
  }
  fs.rmSync(output, { force: true });
  throw new Error(`所有浏览器都未能生成 PDF：${failures.join('；')}`);
}
