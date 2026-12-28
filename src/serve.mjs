import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

export function startStaticServer({ root, port = 4321, host = '127.0.0.1' }) {
  const base = path.resolve(root);
  const server = http.createServer(async (request, response) => {
    try {
      if (!['GET', 'HEAD'].includes(request.method)) {
        response.writeHead(405, { Allow: 'GET, HEAD' });
        response.end('Method Not Allowed');
        return;
      }
      const url = new URL(request.url, 'http://localhost');
      let pathname;
      try {
        pathname = decodeURIComponent(url.pathname);
      } catch {
        response.writeHead(400);
        response.end('Bad Request');
        return;
      }
      const relative = pathname.replace(/^\/+/, '');
      let target = path.resolve(base, relative || 'index.html');
      if (target !== base && !target.startsWith(base + path.sep)) {
        response.writeHead(403);
        response.end('Forbidden');
        return;
      }
      let stat = null;
      try {
        stat = await fs.stat(target);
      } catch {
        stat = null;
      }
      if (stat?.isDirectory()) {
        target = path.join(target, 'index.html');
        try {
          stat = await fs.stat(target);
        } catch {
          stat = null;
        }
      }
      if (!stat?.isFile()) {
        const notFound = path.join(base, '404.html');
        response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        if (request.method === 'HEAD') response.end();
        else response.end(`<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><title>404</title><body><h1>404</h1><p>页面不存在。返回 <a href="/">首页</a>。</p></body></html>`);
        void notFound;
        return;
      }
      const type = MIME[path.extname(target).toLowerCase()] || 'application/octet-stream';
      response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
      if (request.method === 'HEAD') {
        response.end();
        return;
      }
      const content = await fs.readFile(target);
      response.end(content);
    } catch (error) {
      response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end(`Server Error: ${error.message}`);
    }
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolve(server));
  });
}
