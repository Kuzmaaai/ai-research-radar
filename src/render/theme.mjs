export const BASE_CSS = `
:root {
  --bg: #f5f2ea;
  --paper: #fffdf8;
  --paper-2: #faf7ee;
  --ink: #1c211d;
  --muted: #5f675f;
  --faint: #858b82;
  --line: #ded7c8;
  --line-strong: #c8bfad;
  --accent: #0e5a4a;
  --accent-strong: #093f34;
  --accent-soft: #e3efe9;
  --gold: #9a6212;
  --gold-soft: #f8edd8;
  --red: #a13a2a;
  --red-soft: #f8e4df;
  --blue: #2b5478;
  --blue-soft: #e6eef5;
  --shadow: 0 14px 38px rgba(34, 39, 34, 0.07);
  --radius: 16px;
  --sans: "Noto Sans SC", "Source Han Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --serif: "Noto Serif SC", "Source Han Serif SC", "Songti SC", "SimSun", Georgia, serif;
  --mono: ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace;
}
*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  color: var(--ink);
  background:
    radial-gradient(1100px 520px at 88% -8%, rgba(14, 90, 74, 0.10), transparent 60%),
    radial-gradient(900px 480px at -10% 18%, rgba(154, 98, 18, 0.08), transparent 55%),
    var(--bg);
  font-family: var(--sans);
  font-size: 16px;
  line-height: 1.78;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
[hidden] { display: none !important; }
a { color: var(--accent); text-decoration-thickness: 1px; text-underline-offset: 3px; }
a:hover { color: var(--accent-strong); }
img { max-width: 100%; height: auto; }
button { font: inherit; }
code { font-family: var(--mono); font-size: 0.9em; background: rgba(28, 33, 29, 0.06); padding: 0.12em 0.38em; border-radius: 5px; }
strong { font-weight: 700; }
:focus-visible { outline: 3px solid rgba(14, 90, 74, 0.35); outline-offset: 2px; }

#reading-progress { position: fixed; top: 0; left: 0; height: 3px; width: 0; background: linear-gradient(90deg, var(--accent), #c08a35); z-index: 100; transition: width 80ms linear; }
.site-header { border-bottom: 1px solid var(--line); background: rgba(255, 253, 248, 0.88); backdrop-filter: blur(10px); position: sticky; top: 0; z-index: 50; }
.header-inner { max-width: 1140px; margin: 0 auto; padding: 14px 24px; display: flex; align-items: center; justify-content: space-between; gap: 18px; flex-wrap: wrap; }
.brand { display: inline-flex; align-items: center; gap: 10px; color: var(--ink); text-decoration: none; font-weight: 800; letter-spacing: 0.02em; font-size: 17px; }
.brand:hover { color: var(--ink); }
.brand-mark { width: 30px; height: 30px; display: inline-grid; place-items: center; border-radius: 9px; background: var(--accent); color: #f8f3e6; font-family: var(--serif); font-size: 16px; font-weight: 800; box-shadow: inset 0 0 0 1px rgba(255,255,255,0.18); }
.brand small { display: block; color: var(--faint); font-weight: 500; font-size: 11px; letter-spacing: 0.08em; line-height: 1.2; }
.nav { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
.nav-link { color: var(--muted); text-decoration: none; padding: 8px 13px; border-radius: 999px; font-size: 14px; font-weight: 600; }
.nav-link:hover { background: var(--paper); color: var(--ink); }
.nav-link.active { background: var(--accent); color: #fffdf6; }
.container { max-width: 1140px; margin: 0 auto; padding: 0 24px; }
.narrow { max-width: 860px; }
.page-main { padding: 34px 0 70px; }
.kicker { color: var(--accent); font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase; font-weight: 800; margin: 0 0 8px; }
.page-title { font-family: var(--serif); font-size: clamp(30px, 4.2vw, 46px); line-height: 1.24; margin: 0 0 12px; letter-spacing: -0.01em; font-weight: 800; }
.page-lead { color: var(--muted); font-size: 17px; max-width: 760px; margin: 0 0 22px; }
.section-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; margin: 42px 0 16px; flex-wrap: wrap; }
.section-heading h2 { font-family: var(--serif); font-size: clamp(22px, 2.6vw, 28px); margin: 0; line-height: 1.3; }
.section-heading p { margin: 0; color: var(--muted); font-size: 14px; }
.fixture-banner { margin: 0 0 24px; padding: 12px 16px; border: 1px dashed var(--gold); background: var(--gold-soft); color: #5d3b09; border-radius: 12px; font-size: 14px; line-height: 1.65; }
.fixture-banner strong { color: #4c2f06; }

.hero { padding: 36px 0 10px; }
.hero-grid { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(260px, 0.85fr); gap: 26px; align-items: start; }
.hero-copy { padding: 8px 0; }
.hero-copy .page-lead { font-size: 18px; }
.hero-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin: 20px 0 0; padding: 0; list-style: none; }
.hero-stats li { background: var(--paper); border: 1px solid var(--line); border-radius: 12px; padding: 8px 11px; font-size: 12.5px; color: var(--muted); line-height: 1.55; }
.hero-stats strong { color: var(--ink); font-size: 16px; margin-right: 4px; }
.hero-note { background: var(--paper); border: 1px solid var(--line); border-radius: var(--radius); padding: 20px 22px; box-shadow: var(--shadow); }
.hero-note h2 { font-family: var(--serif); margin: 0 0 8px; font-size: 20px; }
.hero-note p { margin: 0 0 10px; color: var(--muted); font-size: 14px; }
.hero-note p:last-child { margin-bottom: 0; }
.hero-note .rule-list { margin: 10px 0 0; padding-left: 18px; color: var(--ink); font-size: 14px; }
.hero-note .rule-list li { margin: 4px 0; }

.mode-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin: 18px 0 0; }
.mode-card { display: flex; flex-direction: column; gap: 8px; background: var(--paper); border: 1px solid var(--line); border-radius: var(--radius); padding: 20px; text-decoration: none; color: var(--ink); box-shadow: 0 4px 18px rgba(34,39,34,0.03); transition: transform 140ms ease, box-shadow 140ms ease, border-color 140ms ease; }
.mode-card:hover { transform: translateY(-2px); box-shadow: var(--shadow); border-color: var(--accent); color: var(--ink); }
.mode-eyebrow { font-size: 11px; letter-spacing: 0.15em; color: var(--accent); font-weight: 800; }
.mode-card h3 { font-family: var(--serif); font-size: 22px; margin: 0; line-height: 1.3; }
.mode-card p { margin: 0; color: var(--muted); font-size: 14px; flex: 1; }
.mode-card .mode-foot { display: flex; justify-content: space-between; align-items: center; color: var(--accent); font-size: 13px; font-weight: 700; margin-top: 4px; }

.card { background: var(--paper); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: 0 4px 18px rgba(34,39,34,0.03); }
.card-pad { padding: 20px 22px; }
.paper-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.paper-card { padding: 20px 22px; display: flex; flex-direction: column; gap: 9px; }
.paper-card h3 { margin: 0; font-family: var(--serif); font-size: 20px; line-height: 1.4; }
.paper-card h3 a { color: var(--ink); text-decoration: none; }
.paper-card h3 a:hover { color: var(--accent); }
.paper-card p { margin: 0; color: var(--muted); font-size: 14px; }
.card-topline { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.meta-row { display: flex; flex-wrap: wrap; gap: 6px 12px; color: var(--faint); font-size: 12.5px; align-items: center; }
.card-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; }

.badge { display: inline-flex; align-items: center; gap: 4px; border-radius: 999px; padding: 2px 9px; font-size: 12px; font-weight: 700; line-height: 1.65; border: 1px solid transparent; white-space: nowrap; }
.badge-ok { background: var(--accent-soft); color: var(--accent-strong); border-color: rgba(14,90,74,0.18); }
.badge-warn { background: var(--gold-soft); color: #6c450c; border-color: rgba(154,98,18,0.22); }
.badge-danger { background: var(--red-soft); color: var(--red); border-color: rgba(161,58,42,0.2); }
.badge-neutral { background: #efece4; color: #5a5f57; border-color: #d9d3c6; }
.badge-missing { background: #f9ead8; color: #8a4a08; border-color: #e7c9a1; }
.badge-teal { background: var(--accent-soft); color: var(--accent-strong); }
.badge-blue { background: var(--blue-soft); color: var(--blue); }
.badge-red { background: var(--red-soft); color: var(--red); }
.badge-fixture { background: transparent; color: var(--faint); border-color: var(--line-strong); border-style: dashed; font-weight: 600; }

.btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 38px; padding: 7px 14px; border-radius: 10px; border: 1px solid var(--line-strong); background: var(--paper); color: var(--ink); font-size: 13.5px; font-weight: 700; text-decoration: none; cursor: pointer; }
.btn:hover { border-color: var(--accent); color: var(--accent); }
.btn-primary { background: var(--accent); border-color: var(--accent); color: #fffdf6; }
.btn-primary:hover { background: var(--accent-strong); border-color: var(--accent-strong); color: #fffdf6; }
.btn-row { display: flex; flex-wrap: wrap; gap: 8px; margin: 16px 0 0; }

.filter-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 0 18px; }
.search-input { flex: 1 1 240px; min-width: 180px; padding: 9px 12px; border-radius: 10px; border: 1px solid var(--line-strong); background: var(--paper); color: var(--ink); font: inherit; font-size: 14px; }
.search-input:focus { border-color: var(--accent); outline: 2px solid rgba(14,90,74,0.16); }
.filter-chip { border: 1px solid var(--line-strong); background: transparent; color: var(--muted); padding: 6px 12px; border-radius: 999px; font-size: 13px; font-weight: 600; cursor: pointer; }
.filter-chip:hover { color: var(--ink); border-color: var(--accent); }
.filter-chip.is-active { background: var(--ink); border-color: var(--ink); color: #fffdf8; }
.filter-count { color: var(--faint); font-size: 13px; margin-left: auto; }
.empty-state { padding: 26px; text-align: center; color: var(--muted); border: 1px dashed var(--line-strong); border-radius: 12px; }

.source-strip { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0 0; }
.source-chip { display: inline-flex; align-items: center; gap: 7px; background: var(--paper); border: 1px solid var(--line); border-radius: 10px; padding: 6px 10px; font-size: 12.5px; color: var(--muted); }
.source-chip strong { color: var(--ink); font-weight: 600; }
.status-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--faint); flex: none; }
.status-dot.ok { background: #2d8a6b; }
.status-dot.danger { background: #c0503a; }
.status-dot.neutral { background: #a8a497; }
.status-dot.warn { background: #c08a2e; }

.issue-summary { padding: 20px 22px; margin: 14px 0 0; }
.issue-summary p { margin: 0 0 8px; color: var(--muted); font-size: 14.5px; }
.issue-summary p:last-child { margin-bottom: 0; }
.top-picks { display: flex; flex-wrap: wrap; gap: 10px; margin: 14px 0 0; padding: 0; list-style: none; }
.top-picks li { display: flex; align-items: center; gap: 8px; background: var(--paper); border: 1px solid var(--line); border-radius: 12px; padding: 7px 12px; font-size: 13.5px; }
.top-picks .rank { display: inline-grid; place-items: center; width: 22px; height: 22px; border-radius: 50%; background: var(--ink); color: #fffdf6; font-size: 11.5px; font-weight: 800; }
.top-picks a { color: var(--ink); text-decoration: none; font-weight: 600; }
.top-picks a:hover { color: var(--accent); }
.note-line { color: var(--faint); font-size: 13px; margin: 8px 0 0; }

.site-footer { border-top: 1px solid var(--line); margin-top: 30px; padding: 22px 0 34px; color: var(--faint); font-size: 13px; }
.footer-inner { max-width: 1140px; margin: 0 auto; padding: 0 24px; display: flex; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
.site-footer a { color: var(--muted); }

/* 阅读页（自包含页面内联同一套样式） */
.article-shell { max-width: 1100px; margin: 0 auto; padding: 30px 24px 72px; }
.article-hero { max-width: 900px; margin: 0 auto 22px; }
.article-hero h1 { font-family: var(--serif); font-size: clamp(30px, 4.4vw, 46px); line-height: 1.26; margin: 0 0 12px; letter-spacing: -0.01em; }
.article-hero .deck { font-size: 17.5px; color: var(--muted); margin: 0 0 14px; max-width: 800px; }
.article-meta { display: flex; flex-wrap: wrap; gap: 6px 12px; align-items: center; color: var(--muted); font-size: 13.5px; margin: 0 0 6px; }
.article-hero .btn-row { margin-top: 14px; }
.reading-layout { display: grid; grid-template-columns: 210px minmax(0, 1fr); gap: 34px; align-items: start; max-width: 1060px; margin: 0 auto; }
.toc { position: sticky; top: 82px; align-self: start; max-height: calc(100vh - 104px); overflow-y: auto; border-left: 2px solid var(--line); padding: 2px 4px 2px 14px; }
.toc-title { font-size: 11px; letter-spacing: 0.14em; color: var(--faint); font-weight: 800; margin: 0 0 8px; text-transform: uppercase; }
.toc a { display: block; color: var(--muted); text-decoration: none; font-size: 13px; line-height: 1.5; padding: 4px 0; }
.toc a:hover { color: var(--accent); }
.toc a .toc-num { display: inline-block; width: 22px; color: var(--faint); font-family: var(--mono); font-size: 11px; }
.toc-extra { margin-top: 10px; padding-top: 8px; border-top: 1px dashed var(--line); }
.reading-body { min-width: 0; }
.reading-section { background: var(--paper); border: 1px solid var(--line); border-radius: var(--radius); padding: 26px 30px 24px; margin: 0 0 18px; box-shadow: 0 4px 18px rgba(34,39,34,0.03); scroll-margin-top: 86px; }
.reading-section > h2 { font-family: var(--serif); font-size: clamp(22px, 2.7vw, 28px); line-height: 1.35; margin: 0 0 15px; display: flex; gap: 10px; align-items: baseline; }
.sec-num { font-family: var(--mono); font-size: 13px; color: var(--accent); flex: none; font-weight: 700; letter-spacing: 0.04em; }
.sec-floor { display: flex; flex-wrap: wrap; gap: 5px; margin: -4px 0 14px; }
.reading-section p { margin: 0 0 12px; }
.reading-section p:last-child { margin-bottom: 0; }
.callout { border-radius: 12px; padding: 13px 16px; margin: 14px 0; border: 1px solid var(--line); background: var(--paper-2); }
.callout-title { font-weight: 800; font-size: 13px; letter-spacing: 0.02em; margin: 0 0 4px; }
.callout-text { margin: 0; font-size: 15px; }
.callout.insight { background: var(--accent-soft); border-color: rgba(14,90,74,0.22); }
.callout.insight .callout-title { color: var(--accent-strong); }
.callout.note { background: var(--blue-soft); border-color: rgba(43,84,120,0.18); }
.callout.note .callout-title { color: var(--blue); }
.callout.warn { background: var(--gold-soft); border-color: rgba(154,98,18,0.22); }
.callout.warn .callout-title { color: #6d450a; }
.callout.example { background: #f1ece0; border-color: #dfd5bf; }
.callout.example .callout-title { color: #57431f; }
.block-title { font-weight: 800; font-size: 15px; margin: 16px 0 6px; }
.steps { margin: 14px 0; padding: 0; list-style: none; counter-reset: step; }
.steps li { position: relative; padding: 0 0 14px 40px; counter-increment: step; }
.steps li::before { content: counter(step); position: absolute; left: 0; top: 1px; width: 26px; height: 26px; display: grid; place-items: center; border-radius: 8px; background: var(--accent); color: #fffdf6; font-family: var(--mono); font-size: 12px; font-weight: 700; }
.steps li:last-child { padding-bottom: 0; }
.steps .step-title { display: block; font-weight: 800; margin-bottom: 2px; }
.steps .step-text { color: #343a34; }
.formula { margin: 14px 0; border: 1px solid var(--line); border-radius: 12px; overflow: hidden; background: var(--paper-2); }
.formula-expr { padding: 12px 16px; font-family: var(--mono); font-size: 14px; overflow-x: auto; background: #1f2a25; color: #f4edda; white-space: pre-wrap; word-break: break-word; }
.formula-plain { padding: 11px 16px; font-size: 14.5px; color: #3d443d; }
.formula-plain strong { color: var(--ink); }
.table-wrap { margin: 14px 0; overflow-x: auto; border: 1px solid var(--line); border-radius: 12px; background: var(--paper); }
.data-table { width: 100%; border-collapse: collapse; font-size: 14px; line-height: 1.6; min-width: 460px; }
.data-table caption { caption-side: top; text-align: left; padding: 10px 14px 8px; color: var(--faint); font-size: 12.5px; }
.data-table th { text-align: left; background: var(--paper-2); color: var(--ink); font-weight: 800; padding: 10px 13px; border-bottom: 1px solid var(--line); white-space: nowrap; }
.data-table td { padding: 10px 13px; border-bottom: 1px solid #ece6d9; vertical-align: top; }
.data-table tr:last-child td { border-bottom: 0; }
.data-table tr:last-child td:first-child { font-weight: 700; }
.evidence-ref { display: flex; align-items: flex-start; gap: 10px; margin: 13px 0; padding: 10px 13px; border-left: 3px solid var(--accent); background: var(--accent-soft); border-radius: 0 10px 10px 0; font-size: 13.5px; color: #33463e; }
.evidence-ref a { display: inline-block; font-family: var(--mono); font-size: 12px; font-weight: 800; background: var(--accent); color: #fffdf6; border-radius: 6px; padding: 2px 7px; text-decoration: none; margin-right: 4px; white-space: nowrap; }
.ablation-list { display: grid; gap: 10px; margin: 14px 0; }
.ablation-item { border: 1px solid var(--line); border-radius: 12px; padding: 13px 15px; background: var(--paper-2); }
.ablation-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 5px; }
.ablation-name { font-weight: 800; }
.ablation-row { font-size: 14px; color: #3d443d; margin: 3px 0; }
.ablation-row b { color: var(--ink); }
.evidence-panel { background: var(--paper); border: 1px solid var(--line); border-radius: var(--radius); padding: 26px 30px; margin-top: 26px; scroll-margin-top: 86px; }
.evidence-panel h2 { font-family: var(--serif); font-size: 25px; margin: 0 0 6px; }
.evidence-panel > p { color: var(--muted); font-size: 14px; }
.evidence-item { border-top: 1px solid var(--line); padding: 14px 0 4px; scroll-margin-top: 90px; }
.evidence-item:first-of-type { border-top: 0; }
.evidence-id { display: inline-block; font-family: var(--mono); font-size: 12px; font-weight: 800; background: var(--accent); color: #fffdf6; border-radius: 6px; padding: 2px 7px; margin-right: 7px; }
.evidence-locator { font-weight: 700; font-size: 14px; }
.evidence-quote { margin: 7px 0; padding: 9px 13px; border-left: 3px solid var(--line-strong); color: #3d443d; font-size: 14px; background: var(--paper-2); border-radius: 0 8px 8px 0; }
.evidence-supports { margin: 5px 0 0; color: var(--muted); font-size: 14px; }
.limit-list { margin: 8px 0 0; padding-left: 20px; color: #3d443d; }
.limit-list li { margin: 5px 0; }
.paper-block { margin: 34px 0 0; scroll-margin-top: 84px; }
.paper-block-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 0 12px; }
.paper-block-head h2 { font-family: var(--serif); font-size: clamp(24px, 3vw, 31px); margin: 0; line-height: 1.3; flex: 1 1 320px; }
.paper-block-head .paper-index { font-family: var(--mono); color: var(--accent); font-weight: 800; font-size: 13px; }
.paper-block-lead { color: var(--muted); margin: -4px 0 14px; }
.subnav { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0 0; }
.pill-link { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--line); background: var(--paper); padding: 5px 11px; border-radius: 999px; color: var(--muted); font-size: 12.5px; text-decoration: none; }
.pill-link:hover { border-color: var(--accent); color: var(--accent); }

.intel-list { display: grid; gap: 14px; }
.intel-card { padding: 20px 22px; }
.intel-card h3 { font-family: var(--serif); font-size: 21px; margin: 6px 0 8px; line-height: 1.4; }
.intel-card p { margin: 0 0 8px; font-size: 14.5px; }
.intel-card .intel-label { font-weight: 800; color: var(--ink); }
.intel-sources { margin: 8px 0 0; padding: 0; list-style: none; display: grid; gap: 5px; font-size: 13.5px; }
.intel-sources li { display: flex; flex-wrap: wrap; gap: 5px 10px; }
.intel-sources .source-kind { color: var(--faint); font-family: var(--mono); font-size: 11.5px; }
.unresolved-card { border: 1px dashed var(--gold); background: var(--gold-soft); border-radius: 12px; padding: 14px 16px; margin: 10px 0; }
.unresolved-card h3 { margin: 0 0 4px; font-size: 16px; }
.unresolved-card p { margin: 0 0 4px; font-size: 14px; color: #5f4319; }
.comparison-block { overflow-x: auto; margin: 16px 0; }
.comparison-table { min-width: 700px; }
.comparison-table td:first-child, .comparison-table th:first-child { min-width: 130px; }
.evidence-boundary { border-left: 4px solid var(--gold); background: var(--gold-soft); padding: 13px 16px; border-radius: 0 12px 12px 0; margin: 14px 0; }
.evidence-boundary strong { display: block; margin-bottom: 3px; }
.run-table code { font-size: 12px; background: transparent; padding: 0; }
.kv-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin: 16px 0; }
.kv { background: var(--paper); border: 1px solid var(--line); border-radius: 12px; padding: 13px 15px; }
.kv .kv-num { display: block; font-family: var(--serif); font-size: 28px; line-height: 1.2; font-weight: 800; }
.kv .kv-label { color: var(--muted); font-size: 13px; }
.run-meta { margin: 10px 0 0; padding: 0; list-style: none; display: grid; gap: 4px; color: var(--muted); font-size: 13.5px; }
.run-meta code { word-break: break-all; }

.download-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.download-card { padding: 18px 20px; }
.download-card h3 { margin: 0 0 5px; font-family: var(--serif); font-size: 19px; }
.download-card p { margin: 0 0 10px; color: var(--muted); font-size: 14px; }

.paper-figure { margin: 18px 0; padding: 12px 14px; border: 1px solid var(--line); border-radius: 12px; background: var(--paper); }
.paper-figure img { display: block; max-width: 100%; height: auto; margin: 0 auto 8px; border-radius: 6px; }
.paper-figure figcaption { font-size: 13.5px; color: var(--muted); line-height: 1.65; }
.paper-figure figcaption strong { color: var(--ink); }
.figure-source { display: block; margin-top: 4px; font-size: 12.5px; color: var(--faint); word-break: break-all; }
.figures-note { font-size: 13px; color: var(--muted); margin: 0 0 8px; }

@media (max-width: 920px) {
  .hero-grid { grid-template-columns: 1fr; }
  .mode-grid { grid-template-columns: 1fr; }
  .paper-grid { grid-template-columns: 1fr; }
  .download-grid { grid-template-columns: 1fr; }
  .reading-layout { grid-template-columns: 1fr; gap: 16px; }
  .toc { position: static; max-height: none; overflow: visible; display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 12px; border-left: 0; border: 1px solid var(--line); border-radius: 12px; background: var(--paper); padding: 12px 14px; }
  .toc-title { flex-basis: 100%; margin: 0 0 2px; }
  .toc a { display: inline-block; margin-right: 0; }
  .toc-extra { display: flex; flex-wrap: wrap; gap: 2px 12px; margin: 0; padding: 0; border-top: 0; }
  .reading-section, .evidence-panel { padding: 20px 18px; }
  .kv-grid { grid-template-columns: 1fr; }
}
@media (max-width: 560px) {
  .container, .article-shell { padding-left: 16px; padding-right: 16px; }
  .header-inner { padding: 10px 16px; gap: 8px; }
  .hero-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .brand small { display: none; }
  .nav-link { padding: 7px 10px; font-size: 13px; }
  .reading-section > h2 { font-size: 22px; }
  .article-hero h1 { font-size: 30px; }
  .hero { padding-top: 22px; }
  .page-main { padding-top: 24px; }
}
@media print {
  body { background: #fff; font-size: 11.5pt; }
  .site-header, .site-footer, .toc, .btn-row, #reading-progress, .fixture-banner .no-print { display: none !important; }
  .article-shell { max-width: none; padding: 0; }
  .reading-layout { display: block; }
  .reading-section, .evidence-panel { border: 0; box-shadow: none; padding: 0 0 18px; break-inside: avoid; }
  .reading-section { border-top: 1px solid #ccc; padding-top: 16px; margin-bottom: 14px; border-radius: 0; }
  a { color: inherit; text-decoration: none; }
}
`;

export const SITE_JS = `
(function () {
  var bar = document.getElementById('reading-progress');
  if (bar) {
    var update = function () {
      var root = document.documentElement;
      var max = root.scrollHeight - root.clientHeight;
      var pct = max > 0 ? Math.min(100, Math.max(0, (root.scrollTop / max) * 100)) : 0;
      bar.style.width = pct + '%';
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  var scopes = document.querySelectorAll('[data-filter-scope]');
  scopes.forEach(function (scope) {
    var input = scope.querySelector('[data-filter-input]');
    var cards = Array.prototype.slice.call(scope.querySelectorAll('[data-filter-card]'));
    var chips = Array.prototype.slice.call(scope.querySelectorAll('[data-filter-chip]'));
    var countEl = scope.querySelector('[data-filter-count]');
    var emptyEl = scope.querySelector('[data-empty]');
    var active = 'all';

    var apply = function () {
      var q = input ? input.value.trim().toLowerCase() : '';
      var shown = 0;
      cards.forEach(function (card) {
        var dirs = (card.getAttribute('data-directions') || '').split(/\\s+/).filter(Boolean);
        var text = (card.getAttribute('data-search') || card.textContent || '').toLowerCase();
        var okQuery = !q || text.indexOf(q) !== -1;
        var okDir = active === 'all' || dirs.indexOf(active) !== -1;
        var visible = okQuery && okDir;
        card.hidden = !visible;
        if (visible) shown += 1;
      });
      if (countEl) countEl.textContent = String(shown);
      if (emptyEl) emptyEl.hidden = shown > 0;
    };

    if (input) input.addEventListener('input', apply);
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        active = chip.getAttribute('data-filter-chip') || 'all';
        chips.forEach(function (other) {
          var on = other === chip;
          other.classList.toggle('is-active', on);
          other.setAttribute('aria-pressed', String(on));
        });
        apply();
      });
    });
    apply();
  });
})();
`;
