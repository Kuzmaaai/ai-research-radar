/**
 * 词表与 watchlist 校准器。
 *
 * 两个职责：
 * 1) auditTermConfig(config)：对配置里的方向关键词表（source.classification.rules / genericKeywords）
 *    与 watchlist.groups 做静态体检（重复、冲突、非法方向、空组等），保证人工补词时不会把词表写坏。
 * 2) analyzeTermUsage({config, issues, windowIssues})：统计最近若干期里每个关键词 / watchlist 词条的实际命中，
 *    输出「零命中词条」「未归入任何方向的情报」等信号，供定期人工校准（补词 / 删词 / 改词）。
 *
 * 纯只读、零依赖；只读取 config 与内容 JSON，不改写任何内容文件。
 */
import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_CALIBRATE_WINDOW = 14;

function normalizeTerm(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/** 汇总所有来源方向规则里的关键词（按 direction 归并）与 genericKeywords 并集。 */
export function collectDirectionTerms(config) {
  const byDirection = new Map();
  const generic = new Set();
  const directionIds = new Set((config?.directions || []).map((d) => d.id));
  for (const source of config?.sources || []) {
    const classification = source?.classification;
    if (!classification) continue;
    for (const kw of classification.genericKeywords || []) {
      const term = normalizeTerm(kw);
      if (term) generic.add(term);
    }
    for (const rule of classification.rules || []) {
      const direction = String(rule?.direction || '');
      if (!byDirection.has(direction)) byDirection.set(direction, []);
      byDirection.get(direction).push(...(rule.keywords || []).map((kw) => String(kw)));
    }
  }
  return { byDirection, generic, directionIds };
}

/** 静态体检：词表结构是否自洽。errors 视为必须修复，warnings 为可疑，infos 为提示。 */
export function auditTermConfig(config) {
  const errors = [];
  const warnings = [];
  const infos = [];
  const { directionIds } = collectDirectionTerms(config);
  const { byDirection, generic } = collectDirectionTerms(config);
  const genericOverlap = [];

  // —— 方向关键词表 ——
  const seenGlobal = new Map(); // normalized keyword -> Set(direction)
  for (const source of config?.sources || []) {
    const classification = source?.classification;
    if (!classification) continue;
    const rules = classification.rules || [];
    if (!Array.isArray(rules) || rules.length === 0) {
      warnings.push(`来源 ${source.id} 有 classification 但没有 rules`);
      continue;
    }
    for (const rule of rules) {
      const direction = String(rule?.direction || '');
      if (!directionIds.has(direction)) {
        errors.push(`来源 ${source.id} 的规则引用了未定义的方向：${direction || '(空)'}`);
      }
      if (!Array.isArray(rule?.keywords) || rule.keywords.length === 0) {
        errors.push(`来源 ${source.id} 方向 ${direction} 的 keywords 为空`);
        continue;
      }
      const local = new Set();
      for (const kw of rule.keywords) {
        const term = normalizeTerm(kw);
        if (!term) {
          errors.push(`来源 ${source.id} 方向 ${direction} 存在空关键词`);
          continue;
        }
        if (local.has(term)) errors.push(`方向 ${direction} 关键词重复：${kw}`);
        local.add(term);
        if (!seenGlobal.has(term)) seenGlobal.set(term, new Set());
        seenGlobal.get(term).add(direction);
      }
    }
    // genericKeywords 自身重复 / 与具体方向词冲突
    const genericLocal = new Set();
    for (const kw of classification.genericKeywords || []) {
      const term = normalizeTerm(kw);
      if (!term) {
        errors.push(`来源 ${source.id} 的 genericKeywords 存在空词`);
        continue;
      }
      if (genericLocal.has(term)) warnings.push(`genericKeywords 重复：${kw}`);
      genericLocal.add(term);
    }
    for (const term of genericLocal) {
      if (seenGlobal.has(term)) {
        const dirs = [...seenGlobal.get(term)].join('/');
        genericOverlap.push(`${term}（${dirs}）`);
      }
    }
  }

  for (const [term, dirs] of seenGlobal) {
    if (dirs.size > 1) {
      warnings.push(`关键词「${term}」同时属于多个方向：${[...dirs].join('、')}（命中时各方向都会加分）`);
    }
  }
  if (genericOverlap.length) {
    infos.push(
      `通用词同时作为方向关键词（按设计降权：标题计 1 次 / 摘要计 2 次）：${genericOverlap.length} 个，如 ${genericOverlap.slice(0, 6).join('、')}${genericOverlap.length > 6 ? ' 等' : ''}`,
    );
  }

  // 方向是否有规则覆盖
  for (const id of directionIds) {
    if (!byDirection.has(id)) {
      infos.push(`方向 ${id} 没有 arxiv 关键词规则（由情报来源默认方向/分类兜底）`);
    }
  }

  // —— watchlist ——
  const groups = config?.watchlist?.groups || [];
  if (!Array.isArray(groups) || groups.length === 0) {
    warnings.push('config.watchlist.groups 为空');
  }
  const groupIds = new Set();
  const termGroups = new Map();
  const stats = { directionRules: 0, directionKeywords: 0, genericKeywords: generic.size, watchlistGroups: groups.length, watchlistTerms: 0 };
  for (const id of directionIds) stats.directionRules += 1;
  for (const [, list] of byDirection) stats.directionKeywords += list.length;

  for (const group of groups) {
    const id = String(group?.id || '');
    const label = String(group?.label || '');
    if (!id) errors.push('watchlist 分组缺少 id');
    if (!label) errors.push(`watchlist 分组 ${id || '(空)'} 缺少 label`);
    if (id && groupIds.has(id)) errors.push(`watchlist 分组 id 重复：${id}`);
    groupIds.add(id);
    const terms = group?.terms;
    if (!Array.isArray(terms) || terms.length === 0) {
      errors.push(`watchlist 分组 ${id} 的 terms 为空`);
      continue;
    }
    const local = new Set();
    for (const term of terms) {
      const norm = normalizeTerm(term);
      if (!norm) {
        errors.push(`watchlist 分组 ${id} 存在空词条`);
        continue;
      }
      if (local.has(norm)) errors.push(`watchlist 分组 ${id} 词条重复：${term}`);
      local.add(norm);
      stats.watchlistTerms += 1;
      if (!termGroups.has(norm)) termGroups.set(norm, new Set());
      termGroups.get(norm).add(id);
      // 与方向关键词重名仅提示：watchlist 独立于方向归类
      if (seenGlobal.has(norm)) {
        infos.push(`watchlist 词条「${term}」与方向关键词同名（独立维护，通常无害）`);
      }
    }
  }
  for (const [term, ids] of termGroups) {
    if (ids.size > 1) {
      infos.push(`watchlist 词条「${term}」同时归属多个分组：${[...ids].join('、')}`);
    }
  }

  return { errors, warnings, infos, stats };
}

function readJsonSafe(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

/** 按日期倒序读取最近 windowIssues 期的期号 JSON（含其引用的论文）。 */
export function loadRecentIssues(root, windowIssues = DEFAULT_CALIBRATE_WINDOW) {
  const issuesDir = path.join(root, 'content', 'issues');
  let names = [];
  try {
    names = fs.readdirSync(issuesDir).filter((name) => /^\d{4}-\d{2}-\d{2}\.json$/.test(name)).sort().reverse();
  } catch {
    return [];
  }
  const picked = names.slice(0, Math.max(0, windowIssues));
  const papersDir = path.join(root, 'content', 'papers');
  const paperCache = new Map();
  return picked.map((name) => {
    const issue = readJsonSafe(path.join(issuesDir, name)) || {};
    const papers = [];
    for (const id of issue.paperIds || []) {
      if (!paperCache.has(id)) paperCache.set(id, readJsonSafe(path.join(papersDir, `${id}.json`)));
      const paper = paperCache.get(id);
      if (paper) papers.push(paper);
    }
    return { date: issue.date || name.replace(/\.json$/, ''), issue, papers };
  });
}

/**
 * 统计窗口内词表实际命中，给出可校准信号。
 * @param {{config: object, issues: Array<{date: string, issue: object, papers: object[]}>, windowIssues?: number}} params
 */
export function analyzeTermUsage({ config, issues = [], windowIssues = DEFAULT_CALIBRATE_WINDOW }) {
  const windowData = issues.slice(0, Math.max(0, windowIssues));
  const { byDirection } = collectDirectionTerms(config);
  const directionIds = (config?.directions || []).map((d) => d.id);

  const kwHits = new Map(); // normalized term -> hits（跨方向合计；按方向另算）
  const dirKwHits = new Map(); // `${dir}::${term}` -> hits
  const watchHits = new Map(); // normalized term -> hits
  const watchGroupHits = new Map();
  const stats = {
    windowIssues: windowData.length,
    from: windowData.length ? windowData[windowData.length - 1].date : '',
    to: windowData.length ? windowData[0].date : '',
    papers: 0,
    intel: 0,
    paperMethods: {},
    intelMethods: {},
    papersByDirection: {},
    intelByDirection: {},
    intelNoDirectionMatch: 0,
    intelWithoutWatchlist: 0,
  };
  const bump = (map, key) => map.set(key, (map.get(key) || 0) + 1);

  for (const entry of windowData) {
    for (const paper of entry.papers || []) {
      stats.papers += 1;
      const method = paper.classification?.method || 'unknown';
      stats.paperMethods[method] = (stats.paperMethods[method] || 0) + 1;
      const dir = paper.primaryDirection || 'unknown';
      stats.papersByDirection[dir] = (stats.papersByDirection[dir] || 0) + 1;
      for (const kw of paper.classification?.matchedKeywords || []) {
        const term = normalizeTerm(kw);
        bump(kwHits, term);
        bump(dirKwHits, `${dir}::${term}`);
      }
    }
    for (const item of entry.issue?.intel || []) {
      stats.intel += 1;
      const method = item.classification?.method || 'unknown';
      stats.intelMethods[method] = (stats.intelMethods[method] || 0) + 1;
      const dir = item.primaryDirection || 'unknown';
      stats.intelByDirection[dir] = (stats.intelByDirection[dir] || 0) + 1;
      if (method !== 'keyword-rules') stats.intelNoDirectionMatch += 1;
      const matched = item.classification?.matchedKeywords || [];
      for (const kw of matched) bump(kwHits, normalizeTerm(kw));
      const groups = item.watchlist?.groups || [];
      if (groups.length === 0) stats.intelWithoutWatchlist += 1;
      for (const group of groups) {
        bump(watchGroupHits, group.id);
        for (const term of group.terms || []) bump(watchHits, normalizeTerm(term));
      }
    }
  }

  const directions = directionIds
    .filter((id) => byDirection.has(id))
    .map((id) => {
      const keywords = [...new Map((byDirection.get(id) || []).map((kw) => [normalizeTerm(kw), String(kw)])).entries()];
      const zero = [];
      const top = [];
      for (const [norm, raw] of keywords) {
        const hits = dirKwHits.get(`${id}::${norm}`) || 0;
        if (hits === 0) zero.push(raw);
        else top.push({ term: raw, hits });
      }
      top.sort((a, b) => b.hits - a.hits);
      return {
        id,
        keywords: keywords.length,
        hitRate: keywords.length ? Number(((keywords.length - zero.length) / keywords.length).toFixed(3)) : 0,
        papers: stats.papersByDirection[id] || 0,
        intel: stats.intelByDirection[id] || 0,
        top: top.slice(0, 8),
        zeroHit: zero,
      };
    });

  const groups = (config?.watchlist?.groups || []).map((group) => {
    const terms = (group.terms || []).map((t) => ({ raw: String(t), norm: normalizeTerm(t) }));
    const zero = terms.filter((t) => !(watchHits.get(t.norm) > 0)).map((t) => t.raw);
    const hit = terms
      .map((t) => ({ term: t.raw, hits: watchHits.get(t.norm) || 0 }))
      .filter((t) => t.hits > 0)
      .sort((a, b) => b.hits - a.hits);
    return { id: group.id, label: group.label, terms: terms.length, hits: watchGroupHits.get(group.id) || 0, hit, zeroHit: zero };
  });

  return { stats, directions, watchlist: groups, windowIssues };
}

/** 把 analyzeTermUsage 结果渲染成文本（CLI 默认输出）。 */
export function formatCalibrationReport(analysis, audit) {
  const lines = [];
  const s = analysis.stats;
  lines.push(`校准窗口：${s.from || '-'} ~ ${s.to || '-'}（${s.windowIssues} 期）· 论文 ${s.papers} 篇 · 情报 ${s.intel} 条`);
  if (audit) {
    lines.push('');
    lines.push(`词表体检：${audit.stats.directionKeywords} 个方向关键词 / ${audit.stats.genericKeywords} 个通用词 / ${audit.stats.watchlistGroups} 组 watchlist（${audit.stats.watchlistTerms} 词条）`);
    lines.push(`  错误 ${audit.errors.length} · 警告 ${audit.warnings.length} · 提示 ${audit.infos.length}`);
    for (const e of audit.errors) lines.push(`  [错误] ${e}`);
    for (const w of audit.warnings) lines.push(`  [警告] ${w}`);
    for (const i of audit.infos) lines.push(`  [提示] ${i}`);
  }
  lines.push('');
  lines.push('方向关键词命中：');
  for (const d of analysis.directions) {
    lines.push(`  ${d.id.padEnd(16)} 词条 ${String(d.keywords).padStart(3)} · 窗口命中率 ${(d.hitRate * 100).toFixed(1)}% · 论文 ${d.papers} · 情报 ${d.intel}`);
    if (d.top.length) lines.push(`      命中最多：${d.top.slice(0, 5).map((t) => `${t.term}(${t.hits})`).join(', ')}`);
    if (d.zeroHit.length) lines.push(`      窗口内零命中 ${d.zeroHit.length} 个：${d.zeroHit.slice(0, 12).join(', ')}${d.zeroHit.length > 12 ? ' …' : ''}`);
  }
  lines.push('');
  lines.push('watchlist 命中：');
  for (const g of analysis.watchlist) {
    lines.push(`  ${g.id.padEnd(14)} ${String(g.label || '').padEnd(6)} 词条 ${String(g.terms).padStart(2)} · 情报命中 ${g.hits} · 零命中 ${g.zeroHit.length}`);
    if (g.hit.length) lines.push(`      命中最多：${g.hit.slice(0, 6).map((t) => `${t.term}(${t.hits})`).join(', ')}`);
  }
  lines.push('');
  lines.push(`情报方向命中方式：${Object.entries(s.intelMethods).map(([k, v]) => `${k}=${v}`).join(', ') || '-'}`);
  lines.push(`情报未命中任何方向词（走兜底方向）：${s.intelNoDirectionMatch}/${s.intel} · 未命中任何 watchlist 词条：${s.intelWithoutWatchlist}/${s.intel}`);
  return lines.join('\n');
}
