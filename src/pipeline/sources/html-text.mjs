/**
 * HTML 正文提取（零依赖）。
 *
 * 主要服务于 arXiv 的 LaTeXML HTML（https://arxiv.org/html/<id>）：
 * 优先只取 <article> 正文，跳过站点导航、脚本与样式；
 * <math alttext="..."> 用 TeX 源码替换，保留公式可读性；
 * 标题、段落、列表、表格、图注转换为纯文本行。
 * 对任意 HTML 也做通用降级提取，不保证版面还原。
 */

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ensp: ' ',
  emsp: ' ',
  thinsp: ' ',
  shy: '',
  zwj: '',
  zwnj: '',
  ndash: '\u2013',
  mdash: '\u2014',
  hellip: '\u2026',
  lsquo: '\u2018',
  rsquo: '\u2019',
  sbquo: '\u201A',
  ldquo: '\u201C',
  rdquo: '\u201D',
  bdquo: '\u201E',
  laquo: '\u00AB',
  raquo: '\u00BB',
  lsaquo: '\u2039',
  rsaquo: '\u203A',
  times: '\u00D7',
  divide: '\u00F7',
  middot: '\u00B7',
  bull: '\u2022',
  copy: '\u00A9',
  reg: '\u00AE',
  trade: '\u2122',
  deg: '\u00B0',
  plusmn: '\u00B1',
  minus: '\u2212',
  le: '\u2264',
  ge: '\u2265',
  ne: '\u2260',
  asymp: '\u2248',
  sim: '\u223C',
  equiv: '\u2261',
  prop: '\u221D',
  rarr: '\u2192',
  larr: '\u2190',
  uarr: '\u2191',
  darr: '\u2193',
  harr: '\u2194',
  rArr: '\u21D2',
  lArr: '\u21D0',
  hArr: '\u21D4',
  sum: '\u2211',
  prod: '\u220F',
  int: '\u222B',
  infin: '\u221E',
  part: '\u2202',
  nabla: '\u2207',
  radic: '\u221A',
  forall: '\u2200',
  exists: '\u2203',
  empty: '\u2205',
  isin: '\u2208',
  notin: '\u2209',
  subset: '\u2282',
  supset: '\u2283',
  and: '\u2227',
  or: '\u2228',
  alpha: '\u03B1',
  beta: '\u03B2',
  gamma: '\u03B3',
  delta: '\u03B4',
  epsilon: '\u03B5',
  zeta: '\u03B6',
  eta: '\u03B7',
  theta: '\u03B8',
  iota: '\u03B9',
  kappa: '\u03BA',
  lambda: '\u03BB',
  mu: '\u03BC',
  nu: '\u03BD',
  xi: '\u03BE',
  pi: '\u03C0',
  rho: '\u03C1',
  sigma: '\u03C3',
  tau: '\u03C4',
  upsilon: '\u03C5',
  phi: '\u03C6',
  chi: '\u03C7',
  psi: '\u03C8',
  omega: '\u03C9',
  Gamma: '\u0393',
  Delta: '\u0394',
  Theta: '\u0398',
  Lambda: '\u039B',
  Xi: '\u039E',
  Pi: '\u03A0',
  Sigma: '\u03A3',
  Phi: '\u03A6',
  Psi: '\u03A8',
  Omega: '\u03A9',
  sect: '\u00A7',
  para: '\u00B6',
  dagger: '\u2020',
  Dagger: '\u2021',
  permil: '\u2030',
  prime: '\u2032',
  Prime: '\u2033',
  frasl: '/',
  euro: '\u20AC',
  pound: '\u00A3',
  yen: '\u00A5',
  cent: '\u00A2',
  frac12: '\u00BD',
  frac14: '\u00BC',
  frac34: '\u00BE',
  sup1: '\u00B9',
  sup2: '\u00B2',
  sup3: '\u00B3',
  micro: '\u00B5',
  szlig: '\u00DF',
  aacute: '\u00E1',
  eacute: '\u00E9',
  iacute: '\u00ED',
  oacute: '\u00F3',
  uacute: '\u00FA',
  agrave: '\u00E0',
  egrave: '\u00E8',
  auml: '\u00E4',
  ouml: '\u00F6',
  uuml: '\u00FC',
  ccedil: '\u00E7',
  ntilde: '\u00F1',
  aelig: '\u00E6',
  oslash: '\u00F8',
  aring: '\u00E5',
};

export function decodeEntities(text) {
  if (!text || !text.includes('&')) return text || '';
  return text.replace(/&(#[xX][0-9A-Fa-f]+|#\d+|[A-Za-z][A-Za-z0-9]*);/g, (match, body) => {
    if (body[0] === '#') {
      const code = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return match;
      try {
        return String.fromCodePoint(code);
      } catch {
        return match;
      }
    }
    return Object.hasOwn(NAMED_ENTITIES, body) ? NAMED_ENTITIES[body] : match;
  });
}

function normalizeSpaces(text) {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/\u00A0/g, ' ')
    .replace(/[ \t\f\v]+/g, ' ');
}

function cleanLines(text) {
  const lines = normalizeSpaces(text)
    .split('\n')
    .map((line) => line.replace(/ +$/g, '').replace(/^ +/g, ''));
  const out = [];
  for (const raw of lines) {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (!line) {
      if (out.length && out[out.length - 1] !== '') out.push('');
      continue;
    }
    out.push(line);
  }
  while (out.length && out[0] === '') out.shift();
  while (out.length && out[out.length - 1] === '') out.pop();
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}

function stripChrome(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|template|svg|dialog|nav|header|footer|form|button|select|textarea)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<(script|style|link|meta|input|img|iframe|br|hr)\b[^>]*\/?>/gi, (tag) => (/^<br/i.test(tag) ? '\n' : ' '))
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, ' ');
}

function pickMainHtml(html) {
  const articleOpen = /<article\b/i.exec(html);
  if (articleOpen) {
    const rest = html.slice(articleOpen.index);
    const closeIdx = rest.search(/<\/article>/i);
    if (closeIdx !== -1) {
      const body = rest.slice(0, closeIdx);
      // 去掉正文开头的站点提示与导航残留（LaTeXML 的 ltx_page_navbar 等）
      return body.replace(/<nav\b[\s\S]*?<\/nav>/gi, ' ');
    }
    return rest;
  }
  const bodyOpen = /<body\b[^>]*>/i.exec(html);
  if (bodyOpen) {
    const rest = html.slice(bodyOpen.index);
    const closeIdx = rest.search(/<\/body>/i);
    return closeIdx === -1 ? rest : rest.slice(0, closeIdx);
  }
  return html;
}

function replaceMath(html) {
  return html.replace(/<math\b([^>]*)>([\s\S]*?)<\/math>/gi, (match, attrs, inner) => {
    const attrMatch = /\balttext\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs);
    if (attrMatch) {
      const tex = decodeEntities(attrMatch[2] !== undefined ? attrMatch[2] : attrMatch[3]).trim();
      // 数学式里的 < / > 再插入 HTML 前先转义成实体，否则后续去标签会把 < 当成标签起点吞掉后文
      // （2026-12-31：$|\mathcal{S}^{\prime}|<|\mathcal{S}|$ 导致 49125 正文缺句）；末尾 decodeEntities 会还原
      if (tex) return ` $${escapeMathForHtml(tex)}$ `;
    }
    const annotation = /<annotation[^>]*encoding\s*=\s*["']application\/x-tex["'][^>]*>([\s\S]*?)<\/annotation>/i.exec(inner);
    if (annotation) {
      const tex = decodeEntities(annotation[1]).trim();
      if (tex) return ` $${escapeMathForHtml(tex)}$ `;
    }
    return ' ';
  });
}

function escapeMathForHtml(tex) {
  return tex.replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function htmlToText(html, { maxChars = 0 } = {}) {
  if (typeof html !== 'string' || !html.trim()) return '';
  let source = html;
  const articleOpen = /<article\b/i.exec(source);
  if (articleOpen) source = pickMainHtml(source);
  else {
    const bodyOpen = /<body\b[^>]*>/i.exec(source);
    if (bodyOpen) source = pickMainHtml(source);
  }
  source = stripChrome(source);
  source = replaceMath(source);
  // HTML 源码里的换行/缩进只是排版空白，先折叠成空格，换行只由结构标签产生
  source = source.replace(/[\r\n\t]+/g, ' ').replace(/ {2,}/g, ' ');

  // 结构化标签转换
  source = source
    .replace(/<h([1-6])\b[^>]*>/gi, (m, level) => `\n\n${'#'.repeat(Number(level))} `)
    .replace(/<\/h[1-6]>/gi, '\n\n')
    .replace(/<br\b[^>]*\/?>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '\n- ')
    .replace(/<\/li>/gi, '\n')
    .replace(/<figcaption\b[^>]*>/gi, '\n图注：')
    .replace(/<caption\b[^>]*>/gi, '\n表注：')
    .replace(/<\/(p|div|section|article|figure|figcaption|caption|blockquote|table|thead|tbody|tfoot|tr|ul|ol|dl|dt|dd|pre|main)>/gi, '\n')
    .replace(/<(p|div|section|figure|figcaption|blockquote|table|thead|tbody|tfoot|tr|ul|ol|pre|main)\b[^>]*>/gi, '\n')
    .replace(/<(td|th)\b[^>]*>/gi, ' ')
    .replace(/<\/(td|th)>/gi, ' | ');

  // 去掉剩余标签（截断的 HTML 可能留下未闭合的半个标签）
  source = source.replace(/<[A-Za-z!/][^<>]*$/, '');
  let text = source.replace(/<[^>]+>/g, '');
  text = decodeEntities(text);
  // LaTeXML 有时会把字体声明当作正文段落输出，如 [ BoldFont=x.otf, ItalicFont=y.otf ]，删掉
  text = text.replace(/\[[^\[\]\n]{0,300}?Font\s*=[^\[\]\n]{0,300}?\]/g, '');
  // 表格行清理：去掉过长的分隔与重复竖线
  text = text
    .split('\n')
    .map((line) =>
      line
        .replace(/(\s*\|\s*)+$/g, '')
        .replace(/(\s*\|\s*){2,}/g, ' | ')
        .trim(),
    )
    .join('\n');
  text = cleanLines(text);
  if (maxChars > 0 && text.length > maxChars) {
    text = `${text.slice(0, maxChars)}\n…（正文过长，已截断，仅保留前 ${maxChars} 字符）`;
  }
  return text;
}
