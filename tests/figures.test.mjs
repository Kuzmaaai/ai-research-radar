import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  acquireFigures,
  extractHtmlFigures,
  figureMetaRelPath,
  loadCachedFigures,
  resolveFigureSettings,
  resolveFigureUrl,
  sanitizeFigurePaperId,
  summarizeFigureExtraction,
} from '../src/pipeline/sources/figures.mjs';

const TEST_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=',
  'base64',
);
const PAGE_URL = 'http://127.0.0.1:4567/html/2612.50001v1';
const SETTINGS = {
  enabled: true,
  dir: 'content/figures',
  maxFigures: 6,
  maxBytes: 1024 * 1024,
  timeoutMs: 5000,
  cache: true,
};

const HTML = `<!DOCTYPE html><html><body><article class="ltx_document">
<figure class="ltx_figure" id="S1.F1">
  <img src="x1.png" alt="ISAC harness overview" class="ltx_graphics" width="640" height="360">
  <figcaption>Figure 1: Overview of the pipeline with <math alttext="\\alpha">alpha</math> aggregation.</figcaption>
</figure>
<figure class="ltx_figure" id="S1.F2">
  <img src="https://cdn.example.org/fig2.jpg" alt="Qualitative results">
</figure>
<figure class="ltx_figure"><img src="data:image/png;base64,AAAA" alt="inline"></figure>
<figure class="ltx_figure"><img src="javascript:alert(1)" alt="bad"></figure>
<figure class="ltx_figure"><img src="x1.png" alt="duplicate"></figure>
<figure class="ltx_figure"><img src="x3.png" alt="third"></figure>
<figure class="ltx_figure"><img src="x4.png" alt="fourth"></figure>
<figure class="ltx_figure"><figcaption>Figure without image</figcaption></figure>
</article></body></html>`;

test('图表提取：解析 figure 图片与图注、补全相对地址、拒绝非 http(s) 与去重、遵循上限', () => {
  assert.equal(sanitizeFigurePaperId('arxiv-2612.50001'), 'arxiv-2612.50001');
  assert.equal(sanitizeFigurePaperId('../evil id'), 'evil-id');
  assert.equal(resolveFigureUrl('x1.png', PAGE_URL), 'http://127.0.0.1:4567/html/2612.50001v1/x1.png');
  assert.equal(resolveFigureUrl('fig/x.png', 'https://arxiv.org/html/2612.50001v1/index.html'), 'https://arxiv.org/html/2612.50001v1/fig/x.png');
  // 真实 arXiv LaTeXML HTML 的图片 src 会带冗余的论文目录前缀，应折叠掉重复段
  assert.equal(
    resolveFigureUrl('2612.50001v1/teaser.png', 'https://arxiv.org/html/2612.50001v1'),
    'https://arxiv.org/html/2612.50001v1/teaser.png',
  );
  assert.equal(
    resolveFigureUrl('2612.50001v1/figures/x.jpg', 'https://arxiv.org/html/2612.50001v1/'),
    'https://arxiv.org/html/2612.50001v1/figures/x.jpg',
  );
  assert.equal(
    resolveFigureUrl('other-dir/x.png', 'https://arxiv.org/html/2612.50001v1'),
    'https://arxiv.org/html/2612.50001v1/other-dir/x.png',
  );
  assert.equal(resolveFigureUrl('//cdn.example.org/a.png', PAGE_URL), 'http://cdn.example.org/a.png');
  assert.equal(resolveFigureUrl('data:image/png;base64,AA', PAGE_URL), null);
  assert.equal(resolveFigureUrl('javascript:alert(1)', PAGE_URL), null);
  assert.equal(resolveFigureUrl('file:///etc/passwd', PAGE_URL), null);
  assert.equal(resolveFigureUrl('', PAGE_URL), null);

  const figures = extractHtmlFigures(HTML, PAGE_URL, { maxFigures: 6 });
  assert.equal(figures.length, 4, '应跳过 data:/javascript:/重复项与无图片的 figure');
  assert.deepEqual(
    figures.map((fig) => fig.id),
    ['fig-01', 'fig-02', 'fig-03', 'fig-04'],
  );
  const first = figures[0];
  assert.equal(first.label, '图 1');
  assert.equal(first.sourceUrl, 'http://127.0.0.1:4567/html/2612.50001v1/x1.png');
  assert.equal(first.pageUrl, PAGE_URL);
  assert.equal(first.width, 640);
  assert.equal(first.height, 360);
  assert.ok(first.caption.includes('Figure 1: Overview of the pipeline with $\\alpha$ aggregation.'));
  assert.equal(first.alt, 'ISAC harness overview');
  const second = figures[1];
  assert.equal(second.sourceUrl, 'https://cdn.example.org/fig2.jpg');
  assert.equal(second.caption, '', '没有 figcaption 时图注为空（不编造）');
  assert.equal(second.alt, 'Qualitative results');
  assert.equal(second.width, null);

  const limited = extractHtmlFigures(HTML, PAGE_URL, { maxFigures: 2 });
  assert.equal(limited.length, 2);
  assert.deepEqual(extractHtmlFigures('', PAGE_URL), []);
  assert.deepEqual(extractHtmlFigures('<p>no figures</p>', PAGE_URL), []);
});

test('图表下载与缓存：保存位图与元数据、逐张失败留痕、SVG 安全拦截、命中缓存不重复请求', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'research-radar-figures-'));
  try {
    const requested = [];
    const http = {
      async request(url) {
        requested.push(url);
        if (url.endsWith('/x1.png')) return { contentType: 'image/png', body: TEST_PNG };
        if (url.endsWith('/x3.png')) return { contentType: 'image/svg+xml', body: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>') };
        if (url.endsWith('/x4.png')) return { contentType: 'text/html', body: Buffer.from('<html>not an image</html>') };
        throw new Error('HTTP 500');
      },
    };
    const paper = { id: 'arxiv-2612.50001', title: 'Demo paper' };

    // 第一次：x1 成功；x2 是 https 外链但假服务抛错；x3 是含脚本的 SVG；x4 不是图片
    const html = HTML.replace('https://cdn.example.org/fig2.jpg', 'https://cdn.example.org/fig2.jpg');
    const first = await acquireFigures({ paper, html, htmlUrl: PAGE_URL, root, http, settings: SETTINGS });
    assert.equal(first.status, 'saved');
    assert.equal(first.savedCount, 1);
    assert.equal(first.failedCount, 3);
    assert.equal(first.cached, false);
    assert.deepEqual(requested, [
      `${PAGE_URL}/x1.png`,
      'https://cdn.example.org/fig2.jpg',
      `${PAGE_URL}/x3.png`,
      `${PAGE_URL}/x4.png`,
    ]);
    const saved = first.figures.find((fig) => fig.status === 'saved');
    assert.equal(saved.id, 'fig-01');
    assert.equal(saved.savedPath, 'content/figures/arxiv-2612.50001/fig-01.png');
    assert.equal(saved.contentType, 'image/png');
    assert.equal(saved.ext, 'png');
    assert.equal(saved.bytes, TEST_PNG.length);
    assert.match(saved.sha256, /^[0-9a-f]{64}$/);
    assert.equal(saved.sourceUrl, `${PAGE_URL}/x1.png`);
    assert.ok(saved.fetchedAt);
    const failedSvg = first.figures.find((fig) => fig.sourceUrl.endsWith('/x3.png'));
    assert.equal(failedSvg.status, 'failed');
    assert.match(failedSvg.error, /SVG 含脚本/);
    const failedType = first.figures.find((fig) => fig.sourceUrl.endsWith('/x4.png'));
    assert.match(failedType.error, /不是受支持的图片/);
    const failedNet = first.figures.find((fig) => fig.sourceUrl === 'https://cdn.example.org/fig2.jpg');
    assert.match(failedNet.error, /图表下载失败：HTTP 500/);

    const savedPath = path.join(root, saved.savedPath);
    assert.deepEqual(await fs.readFile(savedPath), TEST_PNG);
    const metaPath = path.join(root, figureMetaRelPath('content/figures', paper.id));
    const meta = JSON.parse(await fs.readFile(metaPath, 'utf8'));
    assert.equal(meta.schemaVersion, 1);
    assert.equal(meta.paperId, 'arxiv-2612.50001');
    assert.equal(meta.pageUrl, PAGE_URL);
    assert.ok(meta.fetchedAt);
    assert.equal(meta.figures.length, 4);
    assert.equal(meta.figures.filter((fig) => fig.status === 'saved').length, 1);

    // 第二次：命中 figures.meta.json，不再发请求，原始 fetchedAt 保留，另加 cached/cachedAt
    requested.length = 0;
    const second = await acquireFigures({ paper, html, htmlUrl: PAGE_URL, root, http, settings: SETTINGS });
    assert.equal(second.status, 'cached');
    assert.equal(second.cached, true);
    assert.equal(requested.length, 0, '命中缓存不应重新下载图片');
    const cachedSaved = second.figures.find((fig) => fig.status === 'saved');
    assert.equal(cachedSaved.cached, true);
    assert.ok(cachedSaved.cachedAt);
    assert.equal(cachedSaved.fetchedAt, saved.fetchedAt);
    assert.equal(cachedSaved.sourceUrl, saved.sourceUrl);
    assert.equal(cachedSaved.caption, saved.caption);

    // force=true：忽略缓存重新下载（只有 saved 的图会重新请求；失败的候选会再次尝试）
    const forced = await acquireFigures({ paper, html, htmlUrl: PAGE_URL, root, http, settings: SETTINGS, force: true });
    assert.equal(forced.cached, false);
    assert.equal(forced.status, 'saved');
    assert.equal(requested.length, 4);

    // 本地文件缺失时如实标记失败
    await fs.rm(savedPath);
    const broken = await loadCachedFigures({ root, paperId: paper.id, settings: SETTINGS });
    assert.equal(broken.status, 'failed');
    assert.match(broken.figures.find((fig) => fig.id === 'fig-01').error, /本地图表文件缺失/);

    // 未启用 / 没有元数据 / 没有图片
    const disabled = await acquireFigures({ paper, html, htmlUrl: PAGE_URL, root, http, settings: { ...SETTINGS, enabled: false } });
    assert.equal(disabled.status, 'disabled');
    assert.equal((await loadCachedFigures({ root, paperId: 'no-figures-paper', settings: SETTINGS })).status, 'none');
    const noImg = await acquireFigures({ paper: { id: 'p-empty' }, html: '<figure></figure>', htmlUrl: PAGE_URL, root, http, settings: SETTINGS });
    assert.equal(noImg.status, 'none');
    assert.equal(noImg.savedCount, 0);
    assert.match(noImg.note, /未找到带图片/);
    assert.equal(summarizeFigureExtraction(noImg).status, 'none');
    const summary = summarizeFigureExtraction(first);
    assert.deepEqual(summary, {
      status: 'saved',
      saved: 1,
      failed: 3,
      dir: 'content/figures',
      metaPath: 'content/figures/arxiv-2612.50001/figures.meta.json',
    });
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});

test('图表配置：环境变量覆盖、上限与目录规范化、默认关闭布尔解析', () => {
  const defaults = resolveFigureSettings({ fulltext: {} }, {});
  assert.equal(defaults.enabled, true);
  assert.equal(defaults.dir, 'content/figures');
  assert.equal(defaults.maxFigures, 6);
  assert.equal(defaults.maxBytes, 2 * 1024 * 1024);
  assert.equal(defaults.cache, true);

  const fromEnv = resolveFigureSettings(
    { fulltext: { figures: { enabled: true, dir: 'custom/figs/', maxFigures: 3, maxBytes: 4096 } } },
    { TRACKER_FIGURES: 'off', TRACKER_FIGURES_MAX: '99', TRACKER_FIGURES_MAX_BYTES: '1024', TRACKER_FIGURES_DIR: 'env\\figs\\' },
  );
  assert.equal(fromEnv.enabled, false);
  assert.equal(fromEnv.dir, 'env/figs');
  assert.equal(fromEnv.maxFigures, 12, '上限 clamp 到 12');
  assert.equal(fromEnv.maxBytes, 16 * 1024, '最小 16KB');
  const fromCfg = resolveFigureSettings({ fulltext: { figures: { enabled: 'no', maxFigures: 2 } } }, {});
  assert.equal(fromCfg.enabled, false);
  assert.equal(fromCfg.maxFigures, 2);
});
