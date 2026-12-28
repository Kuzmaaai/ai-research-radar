/**
 * 学习资料库（library）路径与链接解析：把「具身星图 Embodied AI Atlas」原始文档里的
 * VitePress 风格链接 / 图片引用，映射到本站 `library/<track>/<slug>/` 结构。
 * 导入脚本与构建渲染共用同一套规则，避免两边漂移。
 */

export const REF_SITE_BASE = 'https://zhuyun97.github.io/embodied-ai-learning';

/** 把相对/绝对图片引用折算为参考仓库 docs/ 下的源文件 key */
export function imageSourceKey(ref, origDir) {
  const clean = String(ref).split(/[?#]/)[0].trim();
  if (!clean || /^(https?:|data:)/i.test(clean)) return null;
  if (clean.startsWith('/')) return `public/${clean.slice(1)}`;
  return normalizePosix(`${origDir}/${clean}`);
}

/** 源文件 key -> 本站 library 下的资源相对路径（如 assets/figures/x.jpg） */
export function assetRelFromSourceKey(key) {
  if (!key) return null;
  if (key.startsWith('public/')) return `assets/${key.slice('public/'.length)}`;
  if (key.startsWith('vla/papers/images/')) return `assets/images/${key.slice('vla/papers/images/'.length)}`;
  if (key.startsWith('wam/papers/images/')) return `assets/images/${key.slice('wam/papers/images/'.length)}`;
  const name = key.split('/').pop();
  return `assets/misc/${name}`;
}

export function normalizePosix(p) {
  const parts = [];
  for (const seg of String(p).replaceAll('\\', '/').split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (parts.length) parts.pop();
      continue;
    }
    parts.push(seg);
  }
  return parts.join('/');
}

/** 计算从某个页面地址到目标地址的相对链接（fromPageUrl 以 / 结尾视作目录页） */
export function relativeUrl(fromPageUrl, toUrl) {
  const fromRaw = String(fromPageUrl || '');
  const from = fromRaw.replace(/^\/+/, '').split('/').filter(Boolean);
  const to = String(toUrl || '').replace(/^\/+/, '').split('/').filter(Boolean);
  const toIsDir = String(toUrl).endsWith('/');
  const fromDir = fromRaw.endsWith('/') ? from : from.slice(0, -1);
  let common = 0;
  while (common < fromDir.length && common < to.length && fromDir[common] === to[common]) common += 1;
  const up = '../'.repeat(fromDir.length - common);
  const rest = to.slice(common);
  if (rest.length === 0) return up || './';
  return `${up}${rest.join('/')}${toIsDir ? '/' : ''}`;
}

/**
 * 把原始文档里的链接解析成目标。
 * @returns {{kind:'anchor', anchor:string}|{kind:'doc', key:string, anchor:string}|{kind:'track', track:string, anchor:string}|{kind:'home', anchor:string}|{kind:'external', url:string}|null}
 */
export function resolveRefTarget(rawHref, { origDir, origPathMap, docKeys, trackIds }) {
  const href = String(rawHref || '').trim();
  if (!href) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//')) {
    return { kind: 'external', url: href };
  }
  const hashIndex = href.indexOf('#');
  const anchor = hashIndex >= 0 ? href.slice(hashIndex) : '';
  let pathPart = (hashIndex >= 0 ? href.slice(0, hashIndex) : href).split('?')[0].trim();
  if (!pathPart) return { kind: 'anchor', anchor };
  let query = '';
  const qIndex = href.indexOf('?');
  if (qIndex >= 0) {
    const rest = href.slice(qIndex + 1);
    query = `?${rest.split('#')[0]}`;
  }

  const finish = (target) => {
    if (!target) return null;
    if (target.kind === 'external') return target;
    return { ...target, anchor: target.anchor ?? anchor, query };
  };

  const trackOf = (id) => (trackIds.includes(id) ? id : null);

  // 绝对站内路径（参考站点布局）
  if (pathPart.startsWith('/')) {
    const p = normalizePosix(pathPart.slice(1)).replace(/\/+$/, '');
    const parts = p.split('/').filter(Boolean);
    const [first, second, third] = parts;
    if (first === 'vla' || first === 'wam') {
      if (second === 'papers' && third) {
        const slug = third.replace(/\.md$/, '');
        const key = `${first}/${slug}`;
        if (docKeys.has(key)) return finish({ kind: 'doc', key });
        return finish({ kind: 'external', url: `${REF_SITE_BASE}/${p}` });
      }
      if (second === 'guide') {
        const key = `${first}/guide`;
        if (docKeys.has(key)) return finish({ kind: 'doc', key });
        return finish({ kind: 'external', url: `${REF_SITE_BASE}/${p}` });
      }
      if (!second || second === 'index.md' || second === 'index') {
        return finish({ kind: 'track', track: trackOf(first) });
      }
      return finish({ kind: 'external', url: `${REF_SITE_BASE}/${p}${query}` });
    }
    if (!parts.length) return finish({ kind: 'home' });
    return finish({ kind: 'external', url: `${REF_SITE_BASE}/${p}${query}` });
  }

  // 相对路径：先按原始文档位置解析
  const resolved = normalizePosix(`${origDir}/${pathPart}`);
  const ss = resolved.endsWith('.md') ? resolved : `${resolved}.md`;
  if (origPathMap.has(resolved)) {
    const hit = origPathMap.get(resolved);
    return finish(hit);
  }
  if (origPathMap.has(ss)) {
    const hit = origPathMap.get(ss);
    return finish(hit);
  }
  const base = resolved.split('/').pop();
  if (docKeys.has(`${trackOf(origDir.split('/')[0])}/${base.replace(/\.md$/, '')}`)) {
    return finish({ kind: 'doc', key: `${trackOf(origDir.split('/')[0])}/${base.replace(/\.md$/, '')}` });
  }
  return finish({ kind: 'external', url: `${REF_SITE_BASE}/${resolved}${query}` });
}

/** 估算阅读时长（中文字符 + 英文词） */
export function estimateReadMinutes(text) {
  const src = String(text || '');
  const cjk = (src.match(/[\u3400-\u9fff]/g) || []).length;
  const latin = (src.replace(/[\u3400-\u9fff]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
  const minutes = (cjk + latin * 1.4) / 420;
  return Math.max(1, Math.round(minutes));
}

/** 中英混排的标题 slugify，尽量贴近 VitePress 的锚点行为 */
export function slugifyHeading(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[`*_~]/g, '')
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
}
