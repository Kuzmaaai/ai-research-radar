import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../src/lib/config.mjs';
import {
  auditTermConfig,
  analyzeTermUsage,
  collectDirectionTerms,
  formatCalibrationReport,
  loadRecentIssues,
} from '../src/pipeline/calibrate.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

test('词表体检：仓库实际 config 无错误、无警告（重复/冲突/非法方向）', async () => {
  const config = await loadConfig(ROOT);
  const audit = auditTermConfig(config);
  assert.deepEqual(audit.errors, []);
  assert.deepEqual(audit.warnings, []);
  assert.ok(audit.stats.directionKeywords > 300, '方向关键词应已补全');
  assert.equal(audit.stats.watchlistGroups, (config.watchlist?.groups || []).length);
  assert.ok(audit.stats.watchlistTerms > 0);
  const { byDirection } = collectDirectionTerms(config);
  for (const direction of config.directions) {
    if (byDirection.has(direction.id)) assert.ok(byDirection.get(direction.id).length > 0, `方向 ${direction.id} 关键词为空`);
  }
});

test('词表体检：能发现重复词、跨方向冲突、非法方向与空组', () => {
  const config = {
    directions: [{ id: 'a' }, { id: 'b' }],
    sources: [
      {
        id: 'arxiv',
        classification: {
          genericKeywords: ['generic'],
          rules: [
            { direction: 'a', keywords: ['Alpha', 'alpha', 'shared', 'generic'] },
            { direction: 'b', keywords: ['shared', 'beta'] },
            { direction: 'nope', keywords: ['x'] },
          ],
        },
      },
    ],
    watchlist: {
      groups: [
        { id: 'inst', label: '机构', terms: ['Qwen', 'qwen'] },
        { id: 'inst', label: '', terms: [] },
      ],
    },
  };
  const audit = auditTermConfig(config);
  assert.ok(audit.errors.some((e) => e.includes('关键词重复：alpha')));
  assert.ok(audit.errors.some((e) => e.includes('未定义的方向：nope')));
  assert.ok(audit.errors.some((e) => e.includes('分组 id 重复：inst')));
  assert.ok(audit.errors.some((e) => e.includes('词条重复：qwen')));
  assert.ok(audit.warnings.some((w) => w.includes('同时属于多个方向') && w.includes('shared')));
  assert.ok(audit.infos.some((i) => i.includes('generic')));
});

test('词表校准：按窗口统计关键词与 watchlist 命中，并标记零命中与兜底情报', () => {
  const config = {
    directions: [{ id: 'a' }, { id: 'b' }],
    sources: [{ id: 'arxiv', classification: { rules: [{ direction: 'a', keywords: ['alpha', 'unused'] }] } }],
    watchlist: {
      groups: [
        { id: 'institution', label: '机构', terms: ['OpenAI', 'NobodyAI'] },
        { id: 'event', label: '事件', terms: ['model release'] },
      ],
    },
  };
  const issues = [
    {
      date: '2026-12-29',
      issue: {
        intel: [
          { primaryDirection: 'a', classification: { method: 'keyword-rules', matchedKeywords: ['alpha'] }, watchlist: { groups: [{ id: 'institution', terms: ['OpenAI'] }] } },
          { primaryDirection: 'llm-foundations', classification: { method: 'fallback', matchedKeywords: [] }, watchlist: { groups: [] } },
        ],
      },
      papers: [
        { id: 'p1', primaryDirection: 'a', classification: { method: 'keyword-rules', matchedKeywords: ['alpha', 'alpha'] } },
        { id: 'p2', primaryDirection: 'b', classification: { method: 'fallback', matchedKeywords: [] } },
      ],
    },
    {
      date: '2026-12-28',
      issue: { intel: [] },
      papers: [{ id: 'p3', primaryDirection: 'a', classification: { method: 'keyword-rules', matchedKeywords: ['alpha'] } }],
    },
  ];
  const analysis = analyzeTermUsage({ config, issues, windowIssues: 14 });
  assert.equal(analysis.stats.windowIssues, 2);
  assert.equal(analysis.stats.papers, 3);
  assert.equal(analysis.stats.intel, 2);
  assert.equal(analysis.stats.intelNoDirectionMatch, 1);
  assert.equal(analysis.stats.intelWithoutWatchlist, 1);
  const a = analysis.directions.find((d) => d.id === 'a');
  assert.equal(a.keywords, 2);
  assert.equal(a.hitRate, 0.5);
  assert.deepEqual(a.zeroHit, ['unused']);
  assert.equal(a.top[0].term, 'alpha');
  assert.equal(a.top[0].hits, 3);
  const inst = analysis.watchlist.find((g) => g.id === 'institution');
  assert.equal(inst.hits, 1);
  assert.deepEqual(inst.zeroHit, ['NobodyAI']);
  const event = analysis.watchlist.find((g) => g.id === 'event');
  assert.equal(event.hits, 0);
  const text = formatCalibrationReport(analysis, auditTermConfig(config));
  assert.match(text, /校准窗口：2026-12-28 ~ 2026-12-29（2 期）/);
  assert.match(text, /watchlist 命中/);
});

test('词表校准：加载最近期号（按日期倒序、含引用论文）', () => {
  const issues = loadRecentIssues(ROOT, 14);
  assert.ok(issues.length >= 1, '至少应有 1 期内容');
  for (let i = 1; i < issues.length; i += 1) assert.ok(issues[i - 1].date > issues[i].date, '应按日期倒序');
  assert.ok(Array.isArray(issues[0].papers));
  assert.ok(Array.isArray(issues[0].issue.intel));
  const limited = loadRecentIssues(ROOT, 1);
  assert.equal(limited.length, 1);
  assert.deepEqual(loadRecentIssues(path.join(ROOT, 'no-such-dir'), 3), []);
});
