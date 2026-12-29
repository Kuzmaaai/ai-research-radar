import { readFileSync } from 'node:fs';
import { LIBRARY_EXTRA_CSS } from './library-extra.mjs';
import { LIBRARY_UI_CSS } from './library-ui.mjs';

// Mermaid 图示运行期（分层布局 + SVG 连线 + 缩放），作为独立源文件维护后拼入 SITE_JS
const MERMAID_RUNTIME_JS = readFileSync(new URL('./mermaid-runtime.js', import.meta.url), 'utf8');

export const THEME_INIT_SCRIPT = `(function(){try{var k='radar-theme';var p=localStorage.getItem(k)||'system';if(['light','dark','system'].indexOf(p)<0)p='system';var d=p==='system'?(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):p;var e=document.documentElement;e.dataset.themePreference=p;e.dataset.theme=d;}catch(e){}})();`;

export const BASE_CSS = `
:root {
  color-scheme: light;
  --bg: #edf3f9;
  --paper: #ffffff;
  --paper-2: #f4f8fc;
  --surface-soft: #e3ecf6;
  --ink: #0e1d30;
  --muted: #52657b;
  --faint: #7c8da1;
  --line: #d5e0ec;
  --line-strong: #b6c6d8;
  --accent: #125e9e;
  --accent-strong: #0b3f6e;
  --accent-soft: #e2effc;
  --on-accent: #ffffff;
  --gold: #a55a08;
  --gold-soft: #fdf1de;
  --red: #b1291d;
  --red-soft: #fdeae7;
  --blue: #0b6a83;
  --blue-soft: #e0f3f8;
  --grid-line: rgba(18, 94, 158, 0.075);
  --header-bg: rgba(255, 255, 255, 0.86);
  --shadow: 0 16px 40px rgba(14, 40, 72, 0.09);
  --shadow-sm: 0 4px 14px rgba(14, 40, 72, 0.06);
  --radius: 16px;
  --sans: "Noto Sans SC", "Source Han Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, -apple-system, "Segoe UI", sans-serif;
  --display: var(--sans);
  --serif: "Noto Serif SC", "Source Han Serif SC", "Songti SC", Georgia, serif;
  --mono: ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", monospace;
}
:root[data-theme="dark"] {
  color-scheme: dark;
  --bg: #07111e;
  --paper: #0f1f33;
  --paper-2: #0c1929;
  --surface-soft: #162b43;
  --ink: #e8f0fa;
  --muted: #a7b9ce;
  --faint: #7d92aa;
  --line: #1e3650;
  --line-strong: #304d6e;
  --accent: #6db4ff;
  --accent-strong: #a3d0ff;
  --accent-soft: #132d49;
  --on-accent: #071a2e;
  --gold: #efb25c;
  --gold-soft: #2e2410;
  --red: #ff9388;
  --red-soft: #3a1714;
  --blue: #63c7da;
  --blue-soft: #0d2c36;
  --grid-line: rgba(109, 180, 255, 0.09);
  --header-bg: rgba(15, 31, 51, 0.86);
  --shadow: 0 16px 40px rgba(0, 0, 0, 0.42);
  --shadow-sm: 0 4px 14px rgba(0, 0, 0, 0.28);
}
*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; scroll-padding-top: 88px; }
body {
  margin: 0;
  color: var(--ink);
  background: var(--bg);
  font-family: var(--sans);
  font-size: 15.5px;
  line-height: 1.75;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
[hidden] { display: none !important; }
a { color: var(--accent); text-decoration-thickness: 1px; text-underline-offset: 3px; }
a:hover { color: var(--accent-strong); }
img { max-width: 100%; height: auto; }
button { font: inherit; }
code { font-family: var(--mono); font-size: 0.88em; background: var(--surface-soft); color: var(--accent-strong); padding: 0.12em 0.4em; border-radius: 5px; }
strong { font-weight: 700; }
:focus-visible { outline: 3px solid var(--accent-soft); outline-offset: 2px; }
::selection { background: var(--accent-soft); color: var(--ink); }

#reading-progress { position: fixed; top: 0; left: 0; height: 3px; width: 0; background: linear-gradient(90deg, var(--accent), var(--blue)); z-index: 100; transition: width 80ms linear; }

/* ---------- Header & footer ---------- */
.site-header { position: sticky; top: 0; z-index: 60; background: var(--header-bg); backdrop-filter: blur(12px); border-bottom: 1px solid var(--line); }
.header-inner { max-width: 1720px; margin: 0 auto; padding: 12px clamp(20px, 2.4vw, 44px); display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.brand { display: inline-flex; align-items: center; gap: 10px; color: var(--ink); text-decoration: none; font-weight: 800; letter-spacing: -0.01em; font-size: 17px; line-height: 1.2; }
.brand:hover { color: var(--ink); }
.brand-mark { width: 32px; height: 32px; display: inline-grid; place-items: center; border-radius: 10px; background: linear-gradient(135deg, var(--accent), var(--blue)); color: var(--on-accent); font-size: 16px; font-weight: 800; flex: none; }
.brand small { display: block; color: var(--faint); font-weight: 500; font-size: 10px; letter-spacing: 0.12em; line-height: 1.3; margin-top: 2px; }
.nav { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; margin-left: 10px; }
.nav-link { color: var(--muted); text-decoration: none; padding: 7px 12px; border-radius: 9px; font-size: 14px; font-weight: 600; transition: background 120ms ease, color 120ms ease; }
.nav-link:hover { background: var(--surface-soft); color: var(--ink); }
.nav-link.active { background: var(--accent-soft); color: var(--accent-strong); }
.header-tools { display: flex; align-items: center; gap: 12px; margin-left: auto; flex-wrap: wrap; }
.header-link { color: var(--muted); text-decoration: none; font-size: 12.5px; font-weight: 600; }
.header-link:hover { color: var(--accent); }
.theme-switch { display: inline-flex; gap: 2px; padding: 3px; background: var(--surface-soft); border: 1px solid var(--line); border-radius: 10px; }
.theme-switch button { border: 0; background: transparent; color: var(--muted); font-size: 12px; font-weight: 600; padding: 5px 9px; border-radius: 7px; cursor: pointer; line-height: 1.3; }
.theme-switch button:hover { color: var(--ink); }
.theme-switch button[aria-pressed="true"] { background: var(--paper); color: var(--ink); box-shadow: var(--shadow-sm); }

.site-footer { border-top: 1px solid var(--line); margin-top: 44px; padding: 24px clamp(20px, 2.4vw, 44px) 34px; color: var(--faint); font-size: 12.5px; }
.footer-inner { max-width: 1720px; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.site-footer a { color: var(--muted); text-decoration: none; }
.site-footer a:hover { color: var(--accent); text-decoration: underline; }

/* ---------- Generic layout & typography ---------- */
.container { max-width: 1600px; margin: 0 auto; padding: 0 clamp(20px, 2.4vw, 44px); }
.narrow { max-width: 880px; }
.page-main { padding: 30px 0 64px; }
.kicker { display: inline-flex; align-items: center; gap: 8px; color: var(--accent); font-family: var(--mono); font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; font-weight: 700; margin: 0 0 12px; }
.kicker::before { content: ""; width: 18px; height: 1.5px; background: var(--accent); display: inline-block; }
.page-title { font-family: var(--display); font-size: clamp(30px, 4.2vw, 46px); line-height: 1.2; margin: 0 0 12px; letter-spacing: -0.025em; font-weight: 800; }
.page-lead { color: var(--muted); font-size: 16px; max-width: 760px; margin: 0 0 18px; line-height: 1.75; }
.section-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 14px; margin: 0 0 14px; flex-wrap: wrap; }
.section-heading h2 { font-family: var(--display); font-size: clamp(19px, 2.2vw, 23px); margin: 0; line-height: 1.35; font-weight: 800; letter-spacing: -0.01em; }
.section-heading p { margin: 0; color: var(--muted); font-size: 13px; }
.fixture-banner { margin: 0 0 22px; padding: 11px 15px; border: 1px dashed var(--gold); background: var(--gold-soft); color: var(--gold); border-radius: 12px; font-size: 13.5px; line-height: 1.65; }
.fixture-banner strong { color: inherit; }
.note-line { color: var(--faint); font-size: 12.5px; margin: 8px 0 0; }
.empty-state { padding: 26px; text-align: center; color: var(--muted); border: 1px dashed var(--line-strong); border-radius: 12px; background: var(--paper); }

/* ---------- Home page: sidebar + main ---------- */
.home-layout { max-width: 1720px; margin: 0 auto; padding: 28px clamp(20px, 2.4vw, 44px) 0; display: grid; grid-template-columns: 284px minmax(0, 1fr); gap: 44px; align-items: start; }
.sidebar { position: sticky; top: 84px; display: flex; flex-direction: column; gap: 12px; max-height: calc(100vh - 104px); overflow-y: auto; padding-right: 2px; scrollbar-width: thin; }
.directory-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; border-bottom: 1px solid var(--line); padding: 0 8px 9px; flex: none; }
.directory-heading h2 { margin: 0; font-size: 13.5px; font-weight: 800; letter-spacing: 0.02em; }
.directory-heading span { font-family: var(--mono); font-size: 9.5px; letter-spacing: 0.16em; color: var(--faint); }
.directory-links { display: flex; flex-direction: column; gap: 1px; }
.directory-links p { margin: 0; }
.dir-item { display: flex; align-items: flex-start; gap: 10px; padding: 7px 9px; border-radius: 11px; color: var(--ink); text-decoration: none; border: 1px solid transparent; transition: background 120ms ease, border-color 120ms ease; }
.dir-item:hover { background: var(--paper); border-color: var(--line); color: var(--ink); }
.dir-icon { width: 27px; height: 27px; display: inline-grid; place-items: center; border-radius: 9px; background: var(--surface-soft); font-size: 14px; line-height: 1; flex: none; margin-top: 1px; }
.dir-body { flex: 1 1 auto; min-width: 0; }
.dir-title { display: block; font-size: 13.5px; font-weight: 700; line-height: 1.35; letter-spacing: -0.005em; }
.dir-title small { display: inline-block; margin-left: 6px; font-family: var(--mono); font-weight: 500; font-size: 9.5px; letter-spacing: 0.05em; color: var(--faint); text-transform: uppercase; vertical-align: 1px; }
.dir-desc { display: block; margin-top: 1px; font-size: 11.5px; line-height: 1.45; color: var(--faint); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dir-item:hover .dir-desc { color: var(--muted); }
.dir-count { flex: none; margin-top: 2px; min-width: 22px; text-align: center; font-family: var(--mono); font-size: 10.5px; font-weight: 600; color: var(--muted); background: var(--paper-2); border: 1px solid var(--line); border-radius: 999px; padding: 1px 6px; line-height: 1.6; }
.directory-divider { margin: 11px 0 3px; padding: 0 9px; font-family: var(--mono); font-size: 9.5px; letter-spacing: 0.14em; color: var(--faint); text-transform: uppercase; }
.sidebar-note { background: var(--paper); border: 1px solid var(--line); border-radius: 12px; padding: 13px 14px; font-size: 12.5px; color: var(--muted); line-height: 1.75; }
.sidebar-note b { color: var(--ink); }
.sidebar-note p { margin: 6px 0 0; font-size: 11.5px; color: var(--faint); }
.home-main { min-width: 0; }

/* ---------- Hero & search ---------- */
.hero { position: relative; overflow: hidden; background: var(--paper); border: 1px solid var(--line); border-radius: 20px; padding: 38px 44px 30px; box-shadow: var(--shadow); margin-bottom: 22px; }
.hero::before { content: ""; position: absolute; inset: 0; background-image: linear-gradient(var(--grid-line) 1px, transparent 1px), linear-gradient(90deg, var(--grid-line) 1px, transparent 1px); background-size: 26px 26px; -webkit-mask-image: linear-gradient(115deg, transparent 18%, #000 100%); mask-image: linear-gradient(115deg, transparent 18%, #000 100%); pointer-events: none; }
.hero > * { position: relative; }
.hero .page-title { font-size: clamp(32px, 5vw, 52px); margin-bottom: 12px; }
.hero .page-lead { font-size: 16.5px; margin-bottom: 18px; }
.hero-stats { display: flex; flex-wrap: wrap; gap: 20px 34px; margin: 24px 0 0; padding: 18px 0 0; border-top: 1px solid var(--line); list-style: none; }
.hero-stats li { display: flex; flex-direction: column-reverse; gap: 2px; font-size: 12px; color: var(--muted); line-height: 1.4; }
.hero-stats strong { font-family: var(--display); font-size: 25px; font-weight: 800; color: var(--ink); letter-spacing: -0.02em; line-height: 1.15; }
.hero-note { background: var(--paper); border: 1px solid var(--line); border-radius: var(--radius); padding: 20px 22px; box-shadow: var(--shadow-sm); }
.hero-note h2 { font-family: var(--display); margin: 0 0 8px; font-size: 18px; }
.hero-note p { margin: 0 0 10px; color: var(--muted); font-size: 13.5px; }
.hero-note p:last-child { margin-bottom: 0; }
.rule-list { margin: 10px 0 0; padding-left: 18px; color: var(--ink); font-size: 13.5px; }
.rule-list li { margin: 4px 0; }

.search-panel { margin: 0 0 20px; }
.search-box { display: flex; align-items: center; gap: 10px; background: var(--paper); border: 1px solid var(--line-strong); border-radius: 14px; padding: 11px 15px; box-shadow: var(--shadow-sm); }
.search-box:focus-within { border-color: var(--accent); box-shadow: 0 0 0 4px var(--accent-soft); }
.search-box svg { width: 18px; height: 18px; color: var(--faint); flex: none; }
.search-box input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--ink); font: inherit; font-size: 14.5px; }
.search-box input::placeholder { color: var(--faint); }
.clear-search { border: 1px solid var(--line); background: var(--paper-2); color: var(--muted); border-radius: 8px; padding: 4px 10px; font-size: 12px; font-weight: 600; cursor: pointer; }
.clear-search:hover { color: var(--ink); border-color: var(--line-strong); }
.search-meta { margin: 8px 2px 0; font-size: 12.5px; color: var(--faint); }
.search-empty { margin-top: 4px; }

/* ---------- Content sections & fold panels ---------- */
.home-content { display: grid; gap: 30px; }
.content-section { scroll-margin-top: 88px; }
.fold-section { background: var(--paper); border: 1px solid var(--line); border-radius: var(--radius); overflow: clip; scroll-margin-top: 88px; box-shadow: var(--shadow-sm); }
.fold-section > summary { list-style: none; cursor: pointer; display: flex; align-items: center; gap: 10px 14px; flex-wrap: wrap; padding: 15px 20px; border-bottom: 1px solid var(--line); }
.fold-section:not([open]) > summary { border-bottom: 0; }
.fold-section > summary::-webkit-details-marker { display: none; }
.fold-heading { display: inline-flex; align-items: center; gap: 9px; margin: 0; font-family: var(--display); font-size: 19px; font-weight: 800; letter-spacing: -0.01em; }
.fold-heading::before { content: ""; width: 8px; height: 8px; border-radius: 2px; transform: rotate(45deg); background: var(--accent); flex: none; }
.fold-sub { color: var(--muted); font-size: 12.5px; flex: 1 1 200px; }
.fold-chevron { width: 9px; height: 9px; border-right: 1.8px solid var(--faint); border-bottom: 1.8px solid var(--faint); transform: rotate(45deg); margin-left: auto; transition: transform 140ms ease; flex: none; }
.fold-section[open] > summary .fold-chevron { transform: rotate(-135deg); }
.fold-body { padding: 18px 20px 20px; }
.protocol-card .fold-body p { margin: 0 0 8px; color: var(--muted); font-size: 13.5px; }
.protocol-card .fold-body p:last-child { margin-bottom: 0; }

/* ---------- Buttons & badges ---------- */
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 36px; padding: 6px 14px; border-radius: 10px; border: 1px solid var(--line-strong); background: var(--paper); color: var(--ink); font-size: 13px; font-weight: 600; text-decoration: none; cursor: pointer; transition: border-color 120ms ease, color 120ms ease, background 120ms ease; }
.btn:hover { border-color: var(--accent); color: var(--accent); }
.btn-primary { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
.btn-primary:hover { background: var(--accent-strong); border-color: var(--accent-strong); color: var(--on-accent); }
.btn-row { display: flex; flex-wrap: wrap; gap: 8px; margin: 14px 0 0; }
.badge { display: inline-flex; align-items: center; gap: 4px; border-radius: 999px; padding: 2px 9px; font-size: 11.5px; font-weight: 600; line-height: 1.7; border: 1px solid var(--line); background: var(--paper-2); color: var(--muted); white-space: nowrap; }
.badge-ok, .badge-teal { background: var(--accent-soft); color: var(--accent-strong); border-color: transparent; }
.badge-warn, .badge-missing { background: var(--gold-soft); color: var(--gold); border-color: transparent; }
.badge-danger, .badge-red { background: var(--red-soft); color: var(--red); border-color: transparent; }
.badge-blue { background: var(--blue-soft); color: var(--blue); border-color: transparent; }
.badge-neutral { background: var(--surface-soft); color: var(--muted); border-color: transparent; }
.badge-fixture { background: transparent; color: var(--faint); border-color: var(--line-strong); border-style: dashed; font-weight: 500; }

/* ---------- Cards & grids ---------- */
.card { background: var(--paper); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow-sm); }
.card-pad { padding: 20px 22px; }
.card-topline { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.meta-row { display: flex; flex-wrap: wrap; gap: 4px 12px; color: var(--faint); font-size: 12px; align-items: center; }
.card-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 2px; }

.mode-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
.mode-card { display: flex; flex-direction: column; gap: 7px; background: var(--paper); border: 1px solid var(--line); border-radius: 14px; padding: 18px 19px; text-decoration: none; color: var(--ink); box-shadow: var(--shadow-sm); transition: transform 140ms ease, box-shadow 140ms ease, border-color 140ms ease; }
.mode-card:hover { transform: translateY(-2px); box-shadow: var(--shadow); border-color: var(--accent); color: var(--ink); }
.mode-eyebrow { font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.1em; color: var(--accent); font-weight: 700; }
.mode-card h3 { font-family: var(--display); font-size: 18px; margin: 0; line-height: 1.35; letter-spacing: -0.01em; }
.mode-card p { margin: 0; color: var(--muted); font-size: 13px; line-height: 1.7; flex: 1; }
.mode-card .mode-foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; color: var(--accent); font-size: 12.5px; font-weight: 600; margin-top: 4px; }

.paper-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 18px; }
.paper-card { padding: 20px 24px; display: flex; flex-direction: column; gap: 8px; box-shadow: none; transition: border-color 130ms ease, box-shadow 130ms ease, transform 130ms ease; }
.paper-card:hover { border-color: var(--line-strong); box-shadow: var(--shadow-sm); transform: translateY(-1px); }
.paper-card h3 { margin: 0; font-family: var(--display); font-size: 17px; line-height: 1.45; letter-spacing: -0.005em; }
.paper-card h3 a { color: var(--ink); text-decoration: none; }
.paper-card h3 a:hover { color: var(--accent); }
.paper-card p { margin: 0; color: var(--muted); font-size: 13.5px; line-height: 1.7; }

.top-picks { display: flex; flex-wrap: wrap; gap: 9px; margin: 12px 0 0; padding: 0; list-style: none; }
.top-picks li { display: flex; align-items: center; gap: 8px; background: var(--paper); border: 1px solid var(--line); border-radius: 11px; padding: 6px 12px; font-size: 13px; }
.top-picks .rank { display: inline-grid; place-items: center; width: 21px; height: 21px; border-radius: 6px; background: var(--accent); color: var(--on-accent); font-family: var(--mono); font-size: 10.5px; font-weight: 700; }
.top-picks a { color: var(--ink); text-decoration: none; font-weight: 600; }
.top-picks a:hover { color: var(--accent); }

.download-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 18px; }
.download-card { padding: 18px 20px; }
.download-card h3 { margin: 0 0 5px; font-family: var(--display); font-size: 17px; }
.download-card p { margin: 0 0 10px; color: var(--muted); font-size: 13.5px; }

/* ---------- Filters & pills ---------- */
.filter-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 0 18px; padding: 12px 14px; background: var(--paper); border: 1px solid var(--line); border-radius: 14px; box-shadow: var(--shadow-sm); }
.search-input { flex: 1 1 240px; min-width: 180px; padding: 8px 12px; border-radius: 9px; border: 1px solid var(--line-strong); background: var(--paper-2); color: var(--ink); font: inherit; font-size: 13.5px; }
.search-input:focus { border-color: var(--accent); outline: 3px solid var(--accent-soft); }
.filter-chip { border: 1px solid var(--line); background: transparent; color: var(--muted); padding: 5px 11px; border-radius: 999px; font-size: 12.5px; font-weight: 600; cursor: pointer; }
.filter-chip:hover { color: var(--ink); border-color: var(--line-strong); }
.filter-chip.is-active { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }
.filter-count { color: var(--faint); font-size: 12.5px; margin-left: auto; font-family: var(--mono); }
.subnav { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0 0; }
.pill-link { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--line); background: var(--paper-2); padding: 4px 11px; border-radius: 999px; color: var(--muted); font-size: 12px; text-decoration: none; font-weight: 500; }
.pill-link:hover { border-color: var(--accent); color: var(--accent); }

/* ---------- Source chips & status ---------- */
.source-strip { display: flex; flex-wrap: wrap; gap: 8px; margin: 10px 0 0; }
.source-chip { display: inline-flex; align-items: center; gap: 7px; background: var(--paper-2); border: 1px solid var(--line); border-radius: 9px; padding: 5px 10px; font-size: 12px; color: var(--muted); }
.source-chip strong { color: var(--ink); font-weight: 600; }
.status-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--faint); flex: none; }
.status-dot.ok { background: #1f9d75; }
.status-dot.danger { background: var(--red); }
.status-dot.neutral { background: var(--faint); }
.status-dot.warn { background: var(--gold); }

/* ---------- Archive pages ---------- */
.archive-hero { position: relative; overflow: hidden; background: var(--paper); border: 1px solid var(--line); border-radius: 18px; padding: 26px 30px; margin-bottom: 20px; box-shadow: var(--shadow-sm); }
.archive-hero::before { content: ""; position: absolute; inset: 0; background-image: linear-gradient(var(--grid-line) 1px, transparent 1px), linear-gradient(90deg, var(--grid-line) 1px, transparent 1px); background-size: 26px 26px; -webkit-mask-image: linear-gradient(110deg, transparent 25%, #000 100%); mask-image: linear-gradient(110deg, transparent 25%, #000 100%); pointer-events: none; }
.archive-hero > * { position: relative; }
.archive-hero .page-title { font-size: clamp(26px, 3.4vw, 36px); }
.archive-hero .page-lead { margin-bottom: 0; font-size: 14.5px; }

/* ---------- Sources / status page ---------- */
.kv-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin: 16px 0; }
.kv { background: var(--paper); border: 1px solid var(--line); border-radius: 12px; padding: 13px 15px; }
.kv .kv-num { display: block; font-family: var(--display); font-size: 26px; line-height: 1.25; font-weight: 800; letter-spacing: -0.02em; }
.kv .kv-label { color: var(--muted); font-size: 12.5px; }
.run-meta { margin: 10px 0 0; padding: 0; list-style: none; display: grid; gap: 4px; color: var(--muted); font-size: 13px; }
.run-meta code { word-break: break-all; }
.run-table code { font-size: 12px; background: transparent; padding: 0; }

/* ---------- Reading pages ---------- */
.article-shell { max-width: 1360px; margin: 0 auto; padding: 26px clamp(20px, 2.4vw, 44px) 70px; }
.article-hero { background: var(--paper); border: 1px solid var(--line); border-radius: 18px; padding: 28px 36px; margin: 0 auto 22px; box-shadow: var(--shadow-sm); }
.article-hero h1 { font-family: var(--display); font-size: clamp(28px, 4.2vw, 42px); line-height: 1.24; margin: 0 0 12px; letter-spacing: -0.02em; font-weight: 800; }
.article-hero .deck { font-size: 16px; color: var(--muted); margin: 0 0 14px; max-width: 820px; line-height: 1.75; }
.article-meta { display: flex; flex-wrap: wrap; gap: 6px 10px; align-items: center; color: var(--muted); font-size: 12.5px; margin: 0 0 6px; }
.article-hero .btn-row { margin-top: 14px; }
.reading-layout { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 40px; align-items: start; max-width: 1300px; margin: 0 auto; }
.toc { position: sticky; top: 84px; align-self: start; max-height: calc(100vh - 104px); overflow-y: auto; border-left: 2px solid var(--line); padding: 2px 4px 2px 14px; }
.toc-title { font-family: var(--mono); font-size: 10px; letter-spacing: 0.14em; color: var(--faint); font-weight: 700; margin: 0 0 8px; text-transform: uppercase; }
.toc a { display: block; color: var(--muted); text-decoration: none; font-size: 12.5px; line-height: 1.55; padding: 4px 0; }
.toc a:hover { color: var(--accent); }
.toc a .toc-num { display: inline-block; width: 22px; color: var(--faint); font-family: var(--mono); font-size: 10.5px; }
.toc-extra { margin-top: 10px; padding-top: 8px; border-top: 1px dashed var(--line); }
.reading-body { min-width: 0; }
.reading-section { background: var(--paper); border: 1px solid var(--line); border-radius: var(--radius); padding: 26px 32px 24px; margin: 0 0 16px; box-shadow: var(--shadow-sm); scroll-margin-top: 88px; }
.reading-section > h2 { font-family: var(--display); font-size: clamp(20px, 2.5vw, 25px); line-height: 1.35; margin: 0 0 14px; display: flex; gap: 10px; align-items: baseline; font-weight: 800; letter-spacing: -0.012em; }
.sec-num { font-family: var(--mono); font-size: 11.5px; color: var(--accent); flex: none; font-weight: 700; letter-spacing: 0.04em; }
.sec-floor { display: flex; flex-wrap: wrap; gap: 5px; margin: -4px 0 14px; }
.reading-section p { margin: 0 0 12px; }
.reading-section p:last-child { margin-bottom: 0; }
.callout { border-radius: 12px; padding: 12px 15px; margin: 14px 0; border: 1px solid var(--line); background: var(--paper-2); }
.callout-title { font-weight: 700; font-size: 12.5px; letter-spacing: 0.01em; margin: 0 0 4px; }
.callout-text { margin: 0; font-size: 14px; }
.callout.insight { background: var(--accent-soft); border-color: transparent; }
.callout.insight .callout-title { color: var(--accent-strong); }
.callout.note { background: var(--blue-soft); border-color: transparent; }
.callout.note .callout-title { color: var(--blue); }
.callout.warn { background: var(--gold-soft); border-color: transparent; }
.callout.warn .callout-title { color: var(--gold); }
.callout.example { background: var(--paper-2); border-color: var(--line); }
.callout.example .callout-title { color: var(--muted); }
.block-title { font-weight: 700; font-size: 14px; margin: 16px 0 6px; }
.steps { margin: 14px 0; padding: 0; list-style: none; counter-reset: step; }
.steps li { position: relative; padding: 0 0 14px 38px; counter-increment: step; }
.steps li::before { content: counter(step); position: absolute; left: 0; top: 1px; width: 25px; height: 25px; display: grid; place-items: center; border-radius: 8px; background: var(--accent); color: var(--on-accent); font-family: var(--mono); font-size: 11.5px; font-weight: 700; }
.steps li:last-child { padding-bottom: 0; }
.steps .step-title { display: block; font-weight: 700; margin-bottom: 2px; }
.steps .step-text { color: var(--muted); }
.formula { margin: 14px 0; border: 1px solid var(--line); border-radius: 12px; overflow: hidden; background: var(--paper-2); }
.formula-expr { padding: 12px 15px; font-family: var(--mono); font-size: 13.5px; overflow-x: auto; background: #0b1829; color: #dce9f8; white-space: pre-wrap; word-break: break-word; }
.formula-plain { padding: 11px 15px; font-size: 14px; color: var(--muted); }
.formula-plain strong { color: var(--ink); }
.table-wrap { margin: 14px 0; overflow-x: auto; border: 1px solid var(--line); border-radius: 12px; background: var(--paper); }
.data-table { width: 100%; border-collapse: collapse; font-size: 13.5px; line-height: 1.65; min-width: 460px; }
.data-table caption { caption-side: top; text-align: left; padding: 10px 14px 8px; color: var(--faint); font-size: 12px; }
.data-table th { text-align: left; background: var(--paper-2); color: var(--ink); font-weight: 700; padding: 9px 12px; border-bottom: 1px solid var(--line); white-space: nowrap; font-size: 12.5px; }
.data-table td { padding: 9px 12px; border-bottom: 1px solid var(--line); vertical-align: top; }
.data-table tr:last-child td { border-bottom: 0; }
.data-table tr:last-child td:first-child { font-weight: 600; }
.evidence-ref { display: flex; align-items: flex-start; gap: 9px; margin: 12px 0; padding: 9px 12px; border-left: 3px solid var(--accent); background: var(--accent-soft); border-radius: 0 10px 10px 0; font-size: 13px; color: var(--muted); }
.evidence-ref a { display: inline-block; font-family: var(--mono); font-size: 11.5px; font-weight: 700; background: var(--accent); color: var(--on-accent); border-radius: 5px; padding: 1px 7px; text-decoration: none; margin-right: 4px; white-space: nowrap; }
.ablation-list { display: grid; gap: 10px; margin: 14px 0; }
.ablation-item { border: 1px solid var(--line); border-radius: 12px; padding: 12px 14px; background: var(--paper-2); }
.ablation-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-bottom: 5px; }
.ablation-name { font-weight: 700; }
.ablation-row { font-size: 13.5px; color: var(--muted); margin: 3px 0; }
.ablation-row b { color: var(--ink); }
.evidence-panel { background: var(--paper); border: 1px solid var(--line); border-radius: var(--radius); padding: 26px 32px; margin-top: 22px; scroll-margin-top: 88px; box-shadow: var(--shadow-sm); }
.evidence-panel h2 { font-family: var(--display); font-size: 23px; margin: 0 0 6px; font-weight: 800; }
.evidence-panel > p { color: var(--muted); font-size: 13.5px; }
.evidence-item { border-top: 1px solid var(--line); padding: 14px 0 4px; scroll-margin-top: 92px; }
.evidence-item:first-of-type { border-top: 0; }
.evidence-id { display: inline-block; font-family: var(--mono); font-size: 11.5px; font-weight: 700; background: var(--accent); color: var(--on-accent); border-radius: 5px; padding: 1px 7px; margin-right: 7px; }
.evidence-locator { font-weight: 600; font-size: 13.5px; }
.evidence-quote { margin: 7px 0; padding: 9px 12px; border-left: 3px solid var(--line-strong); color: var(--muted); font-size: 13.5px; background: var(--paper-2); border-radius: 0 8px 8px 0; }
.evidence-supports { margin: 5px 0 0; color: var(--muted); font-size: 13.5px; }
.limit-list { margin: 8px 0 0; padding-left: 20px; color: var(--muted); }
.limit-list li { margin: 5px 0; }
.paper-block { margin: 30px 0 0; scroll-margin-top: 88px; }
.paper-block-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 0 12px; }
.paper-block-head h2 { font-family: var(--display); font-size: clamp(21px, 2.7vw, 27px); margin: 0; line-height: 1.32; flex: 1 1 320px; font-weight: 800; letter-spacing: -0.012em; }
.paper-block-head .paper-index { font-family: var(--mono); color: var(--accent); font-weight: 700; font-size: 11.5px; letter-spacing: 0.06em; }
.paper-block-lead { color: var(--muted); margin: -4px 0 14px; }
.intel-list { display: grid; gap: 14px; }
.intel-card { padding: 20px 24px; border-left: 3px solid var(--blue); }
.intel-card h3 { font-family: var(--display); font-size: 18px; margin: 6px 0 8px; line-height: 1.42; font-weight: 800; }
.intel-card p { margin: 0 0 8px; font-size: 13.5px; }
.intel-card .intel-label { font-weight: 700; color: var(--ink); }
.intel-sources { margin: 8px 0 0; padding: 0; list-style: none; display: grid; gap: 5px; font-size: 12.5px; }
.intel-sources li { display: flex; flex-wrap: wrap; gap: 5px 10px; }
.intel-sources .source-kind { color: var(--faint); font-family: var(--mono); font-size: 11px; }
.intel-card h3 a { color: inherit; text-decoration: none; }
.intel-card h3 a:hover { color: var(--accent); text-decoration: underline; text-underline-offset: 3px; }
.intel-actions { margin-top: 12px; }
.intel-detail-link { display: inline-flex; align-items: center; gap: 4px; font-size: 12.5px; font-weight: 700; color: var(--accent); text-decoration: none; }
.intel-detail-link:hover { color: var(--accent-strong); text-decoration: underline; text-underline-offset: 3px; }
.intel-detail .article-hero h1 { font-size: clamp(24px, 3.2vw, 34px); }
.intel-detail-body p { font-size: 15px; line-height: 1.85; margin: 0 0 12px; }
.intel-keypoints { margin: 14px 0 4px; }
.intel-keypoints-title { font-weight: 700; color: var(--ink); font-size: 14.5px !important; margin: 0 0 8px !important; }
.intel-points { margin: 0; padding-left: 22px; display: grid; gap: 7px; font-size: 14.5px; line-height: 1.75; color: var(--ink); }
.intel-points li { padding-left: 2px; }
.intel-points li::marker { color: var(--accent); }
.intel-meta-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 14px 24px; margin: 16px 0 0; padding: 0; }
.intel-meta-grid > div { border-top: 1px solid var(--line); padding-top: 9px; min-width: 0; }
.intel-meta-grid dt { font-size: 11.5px; letter-spacing: 0.04em; color: var(--faint); margin: 0 0 4px; }
.intel-meta-grid dd { margin: 0; font-size: 13px; color: var(--ink); word-break: break-word; line-height: 1.6; }
.intel-meta-grid dd code { font-family: var(--mono); font-size: 11.5px; }
.intel-related-list { list-style: none; margin: 14px 0 0; padding: 0; display: grid; gap: 10px; }
.intel-related-list li { border: 1px solid var(--line); border-radius: 12px; padding: 12px 16px; background: var(--paper); display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 10px; }
.intel-related-list a { font-weight: 700; color: var(--ink); text-decoration: none; }
.intel-related-list a:hover { color: var(--accent); text-decoration: underline; text-underline-offset: 3px; }
.intel-related-list .intel-related-meta { color: var(--faint); font-size: 12px; }
.unresolved-card { border: 1px dashed var(--gold); background: var(--gold-soft); border-radius: 12px; padding: 13px 15px; margin: 10px 0; }
.unresolved-card h3 { margin: 0 0 4px; font-size: 15.5px; }
.unresolved-card p { margin: 0 0 4px; font-size: 13.5px; color: var(--muted); }
.comparison-block { overflow-x: auto; margin: 16px 0; }
.comparison-table { min-width: 700px; }
.comparison-table td:first-child, .comparison-table th:first-child { min-width: 130px; }
.evidence-boundary { border-left: 4px solid var(--gold); background: var(--gold-soft); padding: 12px 15px; border-radius: 0 12px 12px 0; margin: 14px 0; }
.evidence-boundary strong { display: block; margin-bottom: 3px; }
.paper-figure { margin: 18px 0; padding: 12px 14px; border: 1px solid var(--line); border-radius: 12px; background: var(--paper-2); }
.paper-figure img { display: block; max-width: 100%; height: auto; margin: 0 auto 8px; border-radius: 6px; }
.paper-figure figcaption { font-size: 13px; color: var(--muted); line-height: 1.65; }
.paper-figure figcaption strong { color: var(--ink); }
.figure-source { display: block; margin-top: 4px; font-size: 12px; color: var(--faint); word-break: break-all; }
.figures-note { font-size: 12.5px; color: var(--muted); margin: 0 0 8px; }

/* ---------- Home: in-page topic filter ---------- */
.topic-filter-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin: 0 0 18px; padding: 11px 15px; border: 1px solid var(--accent); background: var(--accent-soft); border-radius: 13px; font-size: 13px; color: var(--accent-strong); }
.topic-filter-label { font-family: var(--mono); font-size: 10.5px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--accent); font-weight: 700; }
.topic-filter-bar strong { font-family: var(--display); font-size: 16.5px; font-weight: 800; letter-spacing: -0.01em; }
.topic-filter-count { color: var(--muted); font-size: 12.5px; }
.topic-filter-bar .btn { min-height: 30px; padding: 3px 10px; font-size: 12px; background: var(--paper); }
.topic-filter-bar .clear-search { margin-left: auto; }
.dir-item.is-active { background: var(--paper); border-color: var(--line-strong); color: var(--ink); }
.dir-item.is-active .dir-icon { background: var(--accent); color: var(--on-accent); }
.dir-item.is-active .dir-count { background: var(--accent); border-color: var(--accent); color: var(--on-accent); }

/* ---------- Radar archive: grouped by direction ---------- */
.direction-folders { display: grid; grid-template-columns: repeat(auto-fill, minmax(420px, 1fr)); gap: 18px; margin-top: 14px; }
.direction-folder { padding: 18px 20px; scroll-margin-top: 92px; }
.folder-head { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 11px; margin-bottom: 12px; }
.folder-head .dir-icon { width: 32px; height: 32px; font-size: 16px; border-radius: 10px; }
.folder-head > div { flex: 1 1 200px; min-width: 0; }
.folder-head h3 { margin: 0; font-family: var(--display); font-size: 17px; font-weight: 800; line-height: 1.35; letter-spacing: -0.01em; }
.folder-head h3 small { margin-left: 7px; font-family: var(--mono); font-size: 10.5px; font-weight: 500; color: var(--faint); letter-spacing: 0.02em; }
.folder-head p { margin: 3px 0 0; font-size: 12.5px; line-height: 1.55; color: var(--muted); }
.folder-head .btn { flex: none; font-size: 12px; min-height: 32px; padding: 4px 11px; }
.issue-links { list-style: none; margin: 0; padding: 0; display: grid; gap: 9px; }
.issue-links li { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; padding-top: 9px; border-top: 1px dashed var(--line); }
.issue-links li:first-child { border-top: 0; padding-top: 0; }
.issue-date { font-family: var(--mono); font-size: 12px; font-weight: 700; color: var(--ink); text-decoration: none; white-space: nowrap; }
.issue-date:hover { color: var(--accent); }
.issue-paper-links { display: flex; flex-wrap: wrap; gap: 4px 6px; }
.issue-paper-links a { font-family: var(--mono); font-size: 11px; color: var(--accent); text-decoration: none; padding: 1px 7px; border-radius: 6px; background: var(--paper-2); border: 1px solid var(--line); }
.issue-paper-links a:hover { border-color: var(--accent); }

/* ---------- Reading navigation (issue / paper) ---------- */
.mini-nav { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 10px; padding: 0; list-style: none; }
.mini-nav a { display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 999px; border: 1px solid var(--line); background: var(--paper-2); color: var(--muted); font-size: 12.5px; font-weight: 600; text-decoration: none; }
.mini-nav a:hover { border-color: var(--accent); color: var(--accent); }
.direction-index { display: grid; gap: 8px; margin: 14px 0 6px; }
.direction-index > div { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 8px; padding: 9px 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--paper-2); font-size: 13px; }
.direction-index strong { font-size: 12.5px; color: var(--ink); margin-right: 4px; }
.direction-index a { font-family: var(--mono); font-size: 11.5px; color: var(--accent); text-decoration: none; padding: 1px 7px; border-radius: 6px; background: var(--paper); border: 1px solid var(--line); }
.direction-index a:hover { border-color: var(--accent); }
.paper-nav { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; margin: 10px 0 2px; font-size: 12px; color: var(--faint); }
.paper-nav a { color: var(--muted); text-decoration: none; padding: 2px 8px; border-radius: 7px; background: var(--paper-2); border: 1px solid var(--line); font-size: 12px; }
.paper-nav a:hover { color: var(--accent); border-color: var(--accent); }
.section-back { margin-left: auto; flex: none; font-family: var(--sans); font-size: 11px; font-weight: 600; letter-spacing: 0; color: var(--faint); text-decoration: none; border: 1px solid var(--line); border-radius: 999px; padding: 1px 8px; line-height: 1.7; }
.section-back:hover { color: var(--accent); border-color: var(--accent); }

/* ---------- Series: same-direction library & related series ---------- */
.series-lib-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 380px), 1fr)); grid-auto-rows: 1fr; gap: 12px; margin: 14px 0 0; }
.series-lib-card { display: flex; flex-direction: column; gap: 6px; padding: 14px 16px; color: inherit; text-decoration: none; }
a.series-lib-card { transition: border-color 140ms ease, box-shadow 140ms ease, transform 140ms ease; }
a.series-lib-card:hover { border-color: var(--line-strong); box-shadow: var(--shadow-sm); transform: translateY(-1px); }
.series-lib-card h3 { margin: 0; font-family: var(--display); font-size: 15px; line-height: 1.45; color: var(--ink); letter-spacing: -0.005em; }
a.series-lib-card h3 { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; }
.series-lib-card h3 a { color: inherit; text-decoration: none; }
.series-lib-card p { margin: 0; color: var(--muted); font-size: 12.5px; line-height: 1.65; }
a.series-lib-card p { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; }
.series-lib-actions { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0 0; }
.series-lib-more { display: inline-block; margin-top: 12px; font-size: 13px; font-weight: 600; }
.comparison-table a.badge { text-decoration: none; }

/* ---------- Responsive ---------- */
@media (max-width: 1020px) {
  .home-layout { grid-template-columns: 1fr; gap: 18px; padding-top: 20px; }
  .sidebar { position: static; gap: 10px; max-height: none; overflow: visible; padding-right: 0; }
  .directory-links { flex-direction: row; flex-wrap: wrap; gap: 6px; }
  .dir-item { align-items: center; gap: 6px; border: 1px solid var(--line); border-radius: 999px; padding: 5px 10px; background: var(--paper); }
  .dir-item:hover { border-color: var(--accent); }
  .dir-icon, .dir-desc, .dir-title small { display: none; }
  .dir-count { margin-top: 0; background: transparent; border: 0; padding: 0 0 0 2px; }
  .directory-divider, .sidebar-note { display: none; }
  .reading-layout { grid-template-columns: 1fr; gap: 16px; }
  .toc { position: static; max-height: none; overflow: visible; display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 12px; border-left: 0; border: 1px solid var(--line); border-radius: 12px; background: var(--paper); padding: 12px 14px; }
  .toc-title { flex-basis: 100%; margin: 0 0 2px; }
  .toc a { display: inline-block; }
  .toc-extra { display: flex; flex-wrap: wrap; gap: 2px 12px; margin: 0; padding: 0; border-top: 0; }
}
@media (max-width: 860px) {
  .mode-grid { grid-template-columns: 1fr; }
  .paper-grid { grid-template-columns: 1fr; }
  .download-grid { grid-template-columns: 1fr; }
  .kv-grid { grid-template-columns: 1fr; }
}
@media (max-width: 600px) {
  .container, .article-shell, .home-layout { padding-left: 16px; padding-right: 16px; }
  .direction-folders { grid-template-columns: 1fr; }
  .folder-head { flex-wrap: wrap; }
  .folder-head .folder-actions, .folder-head > .btn { margin-left: 43px; }
  .header-inner { padding: 10px 16px; gap: 8px; }
  .nav { margin-left: 0; order: 3; width: 100%; }
  .header-tools { margin-left: 0; }
  .header-link { display: none; }
  .brand small { display: none; }
  .nav-link { padding: 6px 10px; font-size: 13px; }
  .hero, .archive-hero, .article-hero { padding: 20px 18px; border-radius: 16px; }
  .hero-stats { gap: 14px 22px; }
  .hero-stats strong { font-size: 21px; }
  .reading-section, .evidence-panel { padding: 18px 16px; }
  .reading-section > h2 { font-size: 20px; }
  .fold-section > summary { padding: 13px 15px; }
  .fold-body { padding: 14px 15px 16px; }
  .page-main { padding-top: 20px; }
}
@media print {
  body { background: #fff; font-size: 11.5pt; }
  .site-header, .site-footer, .toc, .btn-row, #reading-progress, .section-back, .paper-nav, .mini-nav, .fixture-banner .no-print { display: none !important; }
  .article-shell { max-width: none; padding: 0; }
  .reading-layout { display: block; }
  .article-hero { border: 0; box-shadow: none; padding: 0 0 14px; }
  .reading-section, .evidence-panel { border: 0; box-shadow: none; padding: 0 0 18px; break-inside: avoid; border-radius: 0; background: transparent; }
  .reading-section { border-top: 1px solid #ccc; padding-top: 16px; margin-bottom: 14px; }
  a { color: inherit; text-decoration: none; }
}
`;

/** 学习资料库专用样式（参考站内嵌 HTML 适配 + 资料库版式），只进外链 assets/site.css，不内联进自包含页 */
export const LIBRARY_CSS = `${LIBRARY_EXTRA_CSS}\n${LIBRARY_UI_CSS}`;

/** assets/site.css 的完整内容：基础样式 + 资料库样式 */
export const SITE_CSS = `${BASE_CSS}\n${LIBRARY_CSS}`;

export const SITE_JS = `
(function () {
  var KEY = 'radar-theme';
  var root = document.documentElement;
  var choices = Array.prototype.slice.call(document.querySelectorAll('[data-theme-choice]'));
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var readPref = function () {
    try {
      var v = localStorage.getItem(KEY);
      return ['light', 'dark', 'system'].indexOf(v) >= 0 ? v : 'system';
    } catch (e) { return 'system'; }
  };
  var resolve = function (p) { return p === 'system' ? (mq && mq.matches ? 'dark' : 'light') : p; };
  var applyTheme = function (p, persist) {
    if (['light', 'dark', 'system'].indexOf(p) < 0) p = 'system';
    root.dataset.themePreference = p;
    root.dataset.theme = resolve(p);
    if (persist) { try { localStorage.setItem(KEY, p); } catch (e) {} }
    choices.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-theme-choice') === p));
    });
  };
  choices.forEach(function (b) {
    b.addEventListener('click', function () { applyTheme(b.getAttribute('data-theme-choice'), true); });
  });
  if (mq) {
    var onSystemChange = function () { if (readPref() === 'system') applyTheme('system', false); };
    if (mq.addEventListener) mq.addEventListener('change', onSystemChange);
    else if (mq.addListener) mq.addListener(onSystemChange);
  }
  applyTheme(readPref(), false);

  var bar = document.getElementById('reading-progress');
  if (bar) {
    var update = function () {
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
    var clearEl = scope.querySelector('[data-filter-clear]');
    var embedBlocks = Array.prototype.slice.call(scope.querySelectorAll('[data-embed-block]'));
    var embedSection = scope.querySelector('[data-embed-section]');
    var active = 'all';
    var syncUrl = function () {
      try {
        if (!window.history || !history.replaceState) return;
        var url = new URL(location.href);
        if (active === 'all') url.searchParams.delete('dir');
        else url.searchParams.set('dir', active);
        history.replaceState(null, '', url.toString());
      } catch (e) {}
    };
    var setChips = function (value) {
      chips.forEach(function (other) {
        var on = (other.getAttribute('data-filter-chip') || 'all') === value;
        other.classList.toggle('is-active', on);
        other.setAttribute('aria-pressed', String(on));
      });
    };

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
      embedBlocks.forEach(function (block) {
        var own = block.querySelectorAll('[data-filter-card]');
        var any = false;
        for (var i = 0; i < own.length; i++) {
          if (!own[i].hidden) { any = true; break; }
        }
        block.hidden = !any;
      });
      if (embedSection && embedBlocks.length) embedSection.hidden = !embedBlocks.some(function (block) { return !block.hidden; });
      if (countEl) countEl.textContent = String(shown);
      if (emptyEl) emptyEl.hidden = shown > 0;
      if (clearEl) clearEl.hidden = !q;
    };

    if (input) input.addEventListener('input', apply);
    if (clearEl) clearEl.addEventListener('click', function () {
      if (input) { input.value = ''; input.focus(); }
      active = 'all';
      setChips('all');
      syncUrl();
      apply();
    });
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        active = chip.getAttribute('data-filter-chip') || 'all';
        setChips(active);
        syncUrl();
        apply();
      });
    });
    try {
      var initialDir = new URLSearchParams(location.search).get('dir');
      if (initialDir && chips.some(function (c) { return (c.getAttribute('data-filter-chip') || '') === initialDir; })) {
        active = initialDir;
        setChips(initialDir);
      }
    } catch (e) {}
    apply();
  });

  var topicLinks = Array.prototype.slice.call(document.querySelectorAll('[data-topic-filter]'));
  var topicBar = document.querySelector('[data-topic-bar]');
  var topicNameEl = topicBar ? topicBar.querySelector('[data-topic-name]') : null;
  var topicCountEl = topicBar ? topicBar.querySelector('[data-topic-count]') : null;
  var topicSingle = topicBar ? topicBar.querySelector('[data-topic-single]') : null;
  var topicRadar = topicBar ? topicBar.querySelector('[data-topic-radar]') : null;
  var topicLibrary = topicBar ? topicBar.querySelector('[data-topic-library]') : null;
  var topicClear = topicBar ? topicBar.querySelector('[data-topic-clear]') : null;

  var siteScopes = document.querySelectorAll('[data-site-search]');
  siteScopes.forEach(function (scope) {
    var input = scope.querySelector('[data-site-input]');
    var clear = scope.querySelector('[data-site-clear]');
    var items = Array.prototype.slice.call(scope.querySelectorAll('[data-search-item]'));
    var sections = Array.prototype.slice.call(scope.querySelectorAll('[data-search-section]'));
    var topicSections = Array.prototype.slice.call(scope.querySelectorAll('[data-topic-hide]'));
    var status = scope.querySelector('[data-site-status]');
    var empty = scope.querySelector('[data-site-empty]');
    var baseStatus = status ? (status.getAttribute('data-default-text') || status.textContent) : '';
    var activeTopic = '';

    var apply = function () {
      var raw = input ? input.value.trim() : '';
      var q = raw.toLowerCase();
      var shown = 0;
      var topicMatched = 0;
      items.forEach(function (item) {
        var text = (item.getAttribute('data-search') || item.textContent || '').toLowerCase();
        var dirs = (item.getAttribute('data-directions') || '').split(/\\s+/).filter(Boolean);
        var okQuery = !q || text.indexOf(q) !== -1;
        var okTopic = !activeTopic || dirs.length === 0 || dirs.indexOf(activeTopic) !== -1;
        var ok = okQuery && okTopic;
        item.hidden = !ok;
        if (ok) {
          shown += 1;
          if (dirs.length > 0) topicMatched += 1;
        }
      });
      sections.forEach(function (section) {
        var own = Array.prototype.slice.call(section.querySelectorAll('[data-search-item]'));
        var any = own.length === 0;
        for (var i = 0; i < own.length; i++) {
          if (!own[i].hidden) { any = true; break; }
        }
        section.hidden = !any;
        if (any && (q || activeTopic) && section.tagName === 'DETAILS') section.open = true;
      });
      topicSections.forEach(function (section) {
        if (activeTopic) section.hidden = true;
      });
      if (clear) clear.hidden = !q;
      var noTopicMatch = Boolean(activeTopic) && topicMatched === 0;
      if (empty) {
        empty.hidden = !(noTopicMatch || (!activeTopic && q && shown === 0));
        if (!empty.hidden) {
          if (activeTopic && !q) empty.textContent = '本期首页还没有归入该方向的内容；可以点击上方「该方向各期雷达」或「该方向单篇精读」查看往期整理。';
          else if (activeTopic) empty.textContent = '当前方向内没有找到与“' + raw + '”相关的内容，试试更短的关键词，或点击“查看全部”恢复全部方向。';
          else empty.textContent = '没有找到相关内容，试试更短的关键词，或点击搜索框右侧的“清除”恢复全部内容。';
        }
      }
      if (topicCountEl) {
        topicCountEl.textContent = activeTopic
          ? (q ? '命中 ' + topicMatched + ' 条' : '共 ' + topicMatched + ' 条内容')
          : '';
      }
      if (status) {
        if (activeTopic) {
          status.textContent = q
            ? (topicMatched > 0 ? '在当前方向内找到 ' + topicMatched + ' 条与“' + raw + '”相关的内容' : '当前方向内没有找到相关内容。')
            : baseStatus;
        } else {
          status.textContent = q
            ? (shown > 0 ? '找到 ' + shown + ' 条与“' + raw + '”相关的内容' : '没有找到相关内容，试试更短的关键词。')
            : baseStatus;
        }
      }
    };

    var setTopic = function (id, opts) {
      var valid = false;
      topicLinks.forEach(function (link) {
        var on = Boolean(id) && link.getAttribute('data-topic-filter') === id;
        link.classList.toggle('is-active', on);
        if (on) {
          valid = true;
          if (topicNameEl) topicNameEl.textContent = link.getAttribute('data-topic-name') || '';
        }
      });
      activeTopic = valid ? id : '';
      if (topicNameEl && !activeTopic) topicNameEl.textContent = '';
      if (topicBar) topicBar.hidden = !activeTopic;
      if (activeTopic) {
        if (topicSingle) topicSingle.href = './single/?dir=' + encodeURIComponent(activeTopic);
        if (topicRadar) topicRadar.href = './radar/#dir-' + encodeURIComponent(activeTopic);
      }
      if (topicLibrary) {
        var libTopics = (topicLibrary.getAttribute('data-library-topics') || '').split(/\\s+/).filter(Boolean);
        var hasLib = Boolean(activeTopic) && libTopics.indexOf(activeTopic) !== -1;
        topicLibrary.hidden = !hasLib;
        if (hasLib) topicLibrary.href = './library/' + encodeURIComponent(activeTopic) + '/';
      }
      try {
        var url = new URL(location.href);
        if (activeTopic) url.searchParams.set('topic', activeTopic);
        else url.searchParams.delete('topic');
        if (history.replaceState) history.replaceState(null, '', url.toString());
      } catch (e) {}
      apply();
      if (activeTopic && opts && opts.scroll && topicBar) {
        var y = topicBar.getBoundingClientRect().top + (window.pageYOffset || 0) - 84;
        window.scrollTo({ top: y > 0 ? y : 0, behavior: 'smooth' });
      }
    };

    topicLinks.forEach(function (link) {
      link.addEventListener('click', function (event) {
        event.preventDefault();
        var id = link.getAttribute('data-topic-filter');
        setTopic(activeTopic === id ? '' : id, { scroll: activeTopic !== id });
      });
    });
    if (topicClear) {
      topicClear.addEventListener('click', function () { setTopic('', { scroll: false }); });
    }
    if (input) input.addEventListener('input', apply);
    if (clear) clear.addEventListener('click', function () {
      if (input) { input.value = ''; input.focus(); }
      apply();
    });
    try {
      var initialTopic = new URLSearchParams(location.search).get('topic');
      if (initialTopic) setTopic(initialTopic, { scroll: false });
    } catch (e) {}
    apply();
  });

  /* ---------- 学习资料库：可信度透镜 / 专注阅读 / 已读 / 灯箱 / 回到顶部 ---------- */
  var toArray = function (list) { return Array.prototype.slice.call(list || []); };

  // 可信度透镜：只切换展示，不改原文
  toArray(document.querySelectorAll('[data-cred-scope]')).forEach(function (scope) {
    var buttons = toArray(scope.querySelectorAll('button[data-cred-lens]'));
    var applyLens = function (lens) {
      if (['all', 'dim', 'verified'].indexOf(lens) < 0) lens = 'all';
      scope.setAttribute('data-cred-lens', lens);
      buttons.forEach(function (btn) {
        btn.setAttribute('aria-pressed', btn.getAttribute('data-cred-lens') === lens ? 'true' : 'false');
      });
    };
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () { applyLens(btn.getAttribute('data-cred-lens')); });
    });
    applyLens(scope.getAttribute('data-cred-lens') || 'all');
  });

  // 专注阅读：隐藏侧栏与目录列
  var focusBtns = toArray(document.querySelectorAll('[data-focus-toggle]'));
  var setFocus = function (on) {
    document.body.classList.toggle('focus-mode', !!on);
    focusBtns.forEach(function (btn) { btn.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  };
  focusBtns.forEach(function (btn) {
    btn.addEventListener('click', function () { setFocus(!document.body.classList.contains('focus-mode')); });
  });

  // 已读记录：localStorage 持久化，作用于卡片、侧栏导航项与「标记已读」按钮
  var READ_KEY = 'radar-library-read';
  var readMap = {};
  try { readMap = JSON.parse(localStorage.getItem(READ_KEY) || '{}') || {}; } catch (e) { readMap = {}; }
  var saveRead = function () { try { localStorage.setItem(READ_KEY, JSON.stringify(readMap)); } catch (e) {} };
  var paintRead = function () {
    toArray(document.querySelectorAll('[data-read-key]')).forEach(function (node) {
      var key = node.getAttribute('data-read-key');
      var isRead = !!readMap[key];
      node.classList.toggle('is-read', isRead);
      if (node.hasAttribute('data-read-toggle')) {
        node.setAttribute('aria-pressed', isRead ? 'true' : 'false');
        node.textContent = isRead ? '已读 ✓（点击取消）' : '标记已读';
      }
    });
  };
  toArray(document.querySelectorAll('[data-read-toggle][data-read-key]')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-read-key');
      if (readMap[key]) delete readMap[key];
      else readMap[key] = Date.now();
      saveRead();
      paintRead();
    });
  });
  paintRead();

  // 图片灯箱
  var lightbox = document.querySelector('[data-lightbox]');
  if (lightbox) {
    var lbImg = lightbox.querySelector('img');
    var lbCap = lightbox.querySelector('.md-lightbox-caption');
    var closeLightbox = function () {
      lightbox.hidden = true;
      if (lbImg) lbImg.removeAttribute('src');
    };
    document.addEventListener('click', function (event) {
      var target = event.target;
      if (!target || !target.closest) return;
      var img = target.closest('.md-img');
      if (img) {
        if (lbImg) {
          lbImg.src = img.currentSrc || img.src;
          lbImg.alt = img.alt || '';
        }
        if (lbCap) lbCap.textContent = img.alt || '';
        lightbox.hidden = false;
        return;
      }
      if (target.closest('[data-lightbox-close]') || target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', function (event) {
      if ((event.key === 'Escape' || event.key === 'Esc') && !lightbox.hidden) closeLightbox();
    });
  }

  // 回到页首
  var backTops = toArray(document.querySelectorAll('[data-back-top]'));
  if (backTops.length) {
    var topBtn = document.querySelector('.to-top[data-back-top]');
    var onScrollTop = function () {
      if (!topBtn) return;
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      topBtn.hidden = y < 600;
    };
    window.addEventListener('scroll', onScrollTop, { passive: true });
    onScrollTop();
    backTops.forEach(function (btn) {
      btn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    });
  }
})();
${MERMAID_RUNTIME_JS}
`;
