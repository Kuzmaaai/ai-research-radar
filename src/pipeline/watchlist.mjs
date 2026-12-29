import { normalizeForMatch } from './sources/arxiv.mjs';

/**
 * 模型与机构动态独立词表（config.watchlist）。
 * 与方向关键词（classification.rules）分开维护：这里只做实体/事件标注，不参与方向打分，
 * 避免机构名、模型产品名稀释方向词表的信噪比。
 */

export function resolveWatchlistGroups(config) {
  const raw = config?.watchlist?.groups;
  if (!Array.isArray(raw)) return [];
  const groups = [];
  for (const [index, group] of raw.entries()) {
    if (!group || typeof group !== 'object') continue;
    const terms = (Array.isArray(group.terms) ? group.terms : [])
      .map((term) => String(term || '').trim())
      .filter(Boolean);
    if (terms.length === 0) continue;
    groups.push({
      id: String(group.id || `group-${index + 1}`),
      label: String(group.label || group.id || `分组 ${index + 1}`),
      terms,
    });
  }
  return groups;
}

function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * 把一个词条转成「词边界」正则：拉丁字母/数字开头结尾才加边界，CJK 词条按子串匹配；
 * 结尾允许直接跟数字（让 DeepSeek-V 能命中 DeepSeek-V4.1-Flash）。
 */
function buildTermPattern(normalizedTerm) {
  const escaped = escapeRegExp(normalizedTerm);
  const body = escaped.replace(/ /g, ' +');
  const prefix = /^[a-z0-9]/.test(normalizedTerm) ? '(?<![a-z0-9])' : '';
  const suffix = /[a-z0-9]$/.test(normalizedTerm) ? '(?![a-z])' : '';
  return new RegExp(`${prefix}${body}${suffix}`, 'g');
}

/**
 * 在给定文本中匹配 watchlist 词表。
 * 返回 [{ id, label, terms }]（只返回有命中的分组，terms 保留配置里的原始写法、按配置顺序去重）。
 */
export function matchWatchlist({ text = '', config } = {}) {
  const groups = resolveWatchlistGroups(config);
  if (groups.length === 0) return [];
  const normalizedText = normalizeForMatch(text);
  if (!normalizedText) return [];
  const matchedGroups = [];
  for (const group of groups) {
    const seen = new Set();
    const terms = [];
    for (const term of group.terms) {
      const normalizedTerm = normalizeForMatch(term);
      if (!normalizedTerm || seen.has(normalizedTerm)) continue;
      seen.add(normalizedTerm);
      const pattern = buildTermPattern(normalizedTerm);
      pattern.lastIndex = 0;
      if (pattern.test(normalizedText)) terms.push(term);
    }
    if (terms.length > 0) matchedGroups.push({ id: group.id, label: group.label, terms });
  }
  return matchedGroups;
}

/**
 * 合并两组 watchlist 命中（用于跨来源合并同一条情报时保留双方的实体标注）。
 */
export function mergeWatchlistGroups(a = [], b = []) {
  const merged = [];
  const byId = new Map();
  for (const group of [...(a || []), ...(b || [])]) {
    if (!group || !Array.isArray(group.terms) || group.terms.length === 0) continue;
    const id = String(group.id || group.label || '');
    if (!byId.has(id)) {
      const entry = { id, label: String(group.label || id), terms: [...group.terms] };
      byId.set(id, entry);
      merged.push(entry);
    } else {
      const entry = byId.get(id);
      for (const term of group.terms) {
        if (!entry.terms.includes(term)) entry.terms.push(term);
      }
    }
  }
  return merged;
}
