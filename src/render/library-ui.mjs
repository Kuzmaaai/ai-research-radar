/**
 * 学习资料库（library）专用样式：三栏阅读布局、资料库首页卡片 / 筛选、Markdown 正文排版、
 * 可信度透镜、已读标记、专注阅读、图片灯箱、参考站组件静态版（谱系图 / 基准榜 / 学习路线图）。
 * 与 BASE_CSS 同样只使用本站 CSS 变量，亮 / 暗主题自动适配。
 */
export const LIBRARY_UI_CSS = `
/* ---------- 资料库布局 ---------- */
.lib-layout { grid-template-columns: 264px minmax(0, 1fr) 220px; gap: 28px; max-width: 1760px; padding-top: 24px; }
.lib-side { gap: 10px; }
.dir-item.is-active { background: var(--accent-soft); border-color: transparent; }
.dir-item.is-active .dir-title { color: var(--accent-strong); }
.lib-nav { gap: 0; }
.lib-nav-group { margin: 1px 0; }
.lib-nav-group > summary { list-style: none; cursor: pointer; display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 6px 8px; border-radius: 9px; font-size: 12.5px; font-weight: 700; color: var(--muted); }
.lib-nav-group > summary::-webkit-details-marker { display: none; }
.lib-nav-group > summary::before { content: "▸"; font-size: 10px; color: var(--faint); margin-right: 4px; }
.lib-nav-group[open] > summary::before { content: "▾"; }
.lib-nav-group > summary:hover { background: var(--paper); color: var(--ink); }
.lib-nav-group > summary > span:first-of-type { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lib-nav-count { font-family: var(--mono); font-size: 10px; color: var(--faint); }
.lib-nav-group-body { display: flex; flex-direction: column; gap: 1px; margin: 2px 0 6px; }
.lib-nav-item { display: block; font-size: 12.5px; color: var(--muted); text-decoration: none; padding: 4px 9px 4px 14px; border-left: 2px solid transparent; border-radius: 0 8px 8px 0; line-height: 1.5; }
.lib-nav-item:hover { color: var(--ink); background: var(--paper); }
.lib-nav-item.is-current { color: var(--accent-strong); font-weight: 700; border-left-color: var(--accent); background: var(--accent-soft); }
.lib-nav-item.is-read::after { content: " ✓"; color: var(--accent); font-weight: 700; }
.lib-toc-col { position: sticky; top: 84px; align-self: start; max-height: calc(100vh - 104px); overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
.lib-toc-col .toc { position: static; max-height: none; overflow: visible; }
.lib-toc-l3 { padding-left: 12px !important; font-size: 12px !important; opacity: 0.88; }
.lib-back-top-inline { align-self: flex-start; border: 1px solid var(--line); background: var(--paper); color: var(--muted); border-radius: 999px; padding: 4px 11px; font: inherit; font-size: 11.5px; cursor: pointer; }
.lib-back-top-inline:hover { border-color: var(--accent); color: var(--accent); }
body.focus-mode .lib-side, body.focus-mode .lib-toc-col { display: none; }
body.focus-mode .lib-layout { grid-template-columns: minmax(0, 1fr); max-width: 1080px; }

.lib-crumbs { font-size: 12px; color: var(--faint); margin: 0 0 12px; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.lib-crumbs a { color: var(--muted); text-decoration: none; }
.lib-crumbs a:hover { color: var(--accent); }
.lib-crumb-sep { color: var(--line-strong); }

/* ---------- 文档页 ---------- */
.lib-doc { background: var(--paper); border: 1px solid var(--line); border-radius: 18px; padding: 26px 34px 30px; box-shadow: var(--shadow-sm); }
.lib-doc-head { padding-bottom: 6px; }
.lib-doc-head--embedded { border-bottom: 1px solid var(--line); margin-bottom: 14px; padding-bottom: 14px; }
.lib-doc-title { font-family: var(--display); font-size: clamp(25px, 3.4vw, 34px); line-height: 1.28; margin: 0 0 10px; letter-spacing: -0.02em; font-weight: 800; }
.lib-doc-desc { font-size: 14.5px; color: var(--muted); line-height: 1.75; margin: 0 0 12px; }
.lib-doc-meta { display: flex; flex-wrap: wrap; gap: 6px 8px; align-items: center; }
.lib-doc-meta-text { font-size: 12px; color: var(--faint); }
.lib-doc-meta-text a { color: var(--muted); }
.lib-tools { display: flex; flex-wrap: wrap; gap: 10px 18px; align-items: center; justify-content: space-between; margin-top: 14px; padding-top: 12px; border-top: 1px dashed var(--line); }
.lib-lens, .lib-tool-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.lib-tool-label { font-size: 12px; font-weight: 700; color: var(--muted); }
.lib-lens button, .lib-tool-actions button { border: 1px solid var(--line); background: var(--paper-2); color: var(--muted); border-radius: 999px; padding: 4px 11px; font: inherit; font-size: 12px; font-weight: 600; cursor: pointer; }
.lib-lens button:hover, .lib-tool-actions button:hover { border-color: var(--accent); color: var(--accent); }
.lib-lens button[aria-pressed="true"], .lib-tool-actions button[aria-pressed="true"] { background: var(--accent); color: var(--on-accent); border-color: transparent; }
.lib-lens-stat { font-size: 11.5px; color: var(--faint); margin-left: 4px; }
.lib-doc-foot { margin-top: 30px; padding-top: 16px; border-top: 1px solid var(--line); display: flex; flex-direction: column; gap: 12px; }
.lib-pager { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.lib-pager-link { display: flex; flex-direction: column; gap: 2px; text-decoration: none; color: var(--ink); border: 1px solid var(--line); border-radius: 12px; padding: 9px 13px; max-width: 48%; background: var(--paper-2); }
.lib-pager-link:hover { border-color: var(--accent); }
.lib-pager-next { text-align: right; margin-left: auto; }
.lib-pager-label { font-size: 11px; color: var(--faint); }
.lib-pager-link strong { font-size: 13px; }
.lib-source-note { font-size: 12px; line-height: 1.75; color: var(--muted); background: var(--paper-2); border: 1px solid var(--line); border-radius: 12px; padding: 11px 14px; }
.lib-source-note a { color: var(--accent); }
.lib-source-note code { font-family: var(--mono); font-size: 11px; }
.lib-doc-links { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; font-size: 12px; color: var(--faint); }
.lib-doc-links a { color: var(--accent); text-decoration: none; }
.lib-doc-links a:hover { text-decoration: underline; text-underline-offset: 3px; }

/* ---------- Markdown 正文排版 ---------- */
.md-body { font-size: 15px; line-height: 1.88; color: var(--ink); word-break: break-word; }
.md-body > :first-child { margin-top: 0; }
.md-body h1, .md-body h2, .md-body h3, .md-body h4, .md-body h5 { font-family: var(--display); letter-spacing: -0.01em; line-height: 1.35; scroll-margin-top: 88px; }
.md-body h2 { font-size: 22px; margin: 34px 0 12px; padding-bottom: 8px; border-bottom: 1px solid var(--line); font-weight: 800; }
.md-body h3 { font-size: 18px; margin: 26px 0 10px; font-weight: 800; }
.md-body h4 { font-size: 15.5px; margin: 20px 0 8px; font-weight: 700; }
.md-body p { margin: 0 0 14px; }
.md-body a { color: var(--accent); text-decoration: underline; text-underline-offset: 3px; text-decoration-thickness: 1px; }
.md-body a:hover { color: var(--accent-strong); }
.md-body a.md-link-ext::after { content: " ↗"; font-size: 0.85em; opacity: 0.7; }
.md-body strong { font-weight: 800; }
.md-body ul, .md-body ol { margin: 0 0 14px; padding-left: 22px; }
.md-body li { margin: 5px 0; }
.md-body li > ul, .md-body li > ol { margin: 4px 0 4px; }
.md-body code { font-family: var(--mono); font-size: 0.88em; background: var(--surface-soft); padding: 1px 5px; border-radius: 6px; }
.md-body pre { font-family: var(--mono); font-size: 12.5px; line-height: 1.65; background: var(--paper-2); border: 1px solid var(--line); border-radius: 12px; padding: 13px 15px; overflow-x: auto; margin: 14px 0; }
.md-body pre code { background: transparent; padding: 0; font-size: inherit; white-space: pre; }
.md-body pre[data-lang]::before { content: attr(data-lang); display: block; font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--faint); margin-bottom: 6px; }
.md-body .md-quote { border-left: 3px solid var(--accent); background: var(--paper-2); border-radius: 0 12px 12px 0; padding: 12px 16px; margin: 14px 0; color: var(--muted); }
.md-body .md-quote p:last-child { margin-bottom: 0; }
.md-body .md-quote strong { color: var(--ink); }
.md-body .md-hr { border: 0; border-top: 1px solid var(--line); margin: 24px 0; }
.md-body .md-img { max-width: 100%; height: auto; display: block; margin: 12px 0; border-radius: 12px; border: 1px solid var(--line); background: var(--paper); cursor: zoom-in; }
.md-body .md-table-wrap { margin: 14px 0 18px; }
.md-body .md-table { width: 100%; border-collapse: collapse; font-size: 13.5px; line-height: 1.65; min-width: 560px; }
.md-body .md-table th { text-align: left; background: var(--paper-2); color: var(--ink); font-weight: 700; padding: 9px 12px; border-bottom: 1px solid var(--line); white-space: nowrap; font-size: 12.5px; }
.md-body .md-table td { padding: 9px 12px; border-bottom: 1px solid var(--line); vertical-align: top; }
.md-body .md-table tr:last-child td { border-bottom: 0; }
.md-body .md-table tr[data-cred="check"] td { transition: opacity 140ms ease; }
.md-body .md-container { border: 1px solid var(--line); border-radius: 12px; padding: 14px 18px; margin: 16px 0; background: var(--paper-2); }
.md-body .md-container-title { font-weight: 800; margin: 0 0 8px; font-size: 14.5px; }
.md-body .md-warning { background: var(--gold-soft); border-color: transparent; }
.md-body .md-warning .md-container-title { color: var(--gold); }
.md-body .md-tip, .md-body .md-info { background: var(--accent-soft); border-color: transparent; }
.md-body .md-tip .md-container-title, .md-body .md-info .md-container-title { color: var(--accent-strong); }
.md-body .md-details { background: var(--paper-2); }
.md-body .md-details > summary { cursor: pointer; font-weight: 700; }
.md-body .md-details[open] > summary { margin-bottom: 8px; }
.md-body .md-mermaid-wrap { margin: 16px 0; }
.md-body .md-mermaid-label { font-size: 11.5px; color: var(--faint); margin: 0 0 6px; }
.md-body .md-mermaid { background: var(--paper-2); }
.md-body .md-math { margin: 14px 0; }
.md-body .md-math pre { background: var(--accent-soft); border-color: transparent; }
.md-body .md-comp-fallback { border: 1px dashed var(--line-strong); border-radius: 12px; padding: 12px 15px; margin: 14px 0; font-size: 13px; color: var(--muted); background: var(--paper-2); }
.md-body input[type="checkbox"] { margin: 0 6px 0 0; vertical-align: -1px; }
.md-body .lib-comp { margin: 16px 0; }
.md-body .lib-comp-h3 { font-family: var(--display); font-size: 16px; margin: 20px 0 8px; }
.md-body .lib-comp .table-wrap { margin: 10px 0 16px; }
.md-body .lib-chart-title { font-size: 12.5px; color: var(--muted); margin: 0 0 12px; line-height: 1.7; }
.md-body .lib-table-note { font-size: 11px; color: var(--faint); margin-top: 3px; }

/* 参考站组件静态版：谱系图 / 学习路线图 */
.lib-chart { border: 1px solid var(--line); background: var(--paper); border-radius: 14px; padding: 16px 18px; margin: 18px 0; }
.lib-line-row { display: grid; grid-template-columns: 148px minmax(0, 1fr); gap: 10px; align-items: start; padding: 8px 0; border-top: 1px dashed var(--line); }
.lib-line-row:first-of-type { border-top: 0; }
.lib-line-route { font-size: 12px; font-weight: 700; color: var(--accent-strong); background: var(--accent-soft); border-radius: 8px; padding: 4px 8px; text-align: center; line-height: 1.4; }
.lib-line-track { display: flex; flex-wrap: wrap; gap: 6px; }
.lib-line-node { display: inline-flex; flex-direction: column; gap: 1px; border: 1px solid var(--line); border-radius: 10px; padding: 4px 9px; background: var(--paper-2); text-decoration: none; color: var(--ink); min-width: 84px; }
.lib-line-node:hover { border-color: var(--accent); background: var(--paper); }
.lib-line-date { font-family: var(--mono); font-size: 9.5px; color: var(--faint); }
.lib-line-name { font-size: 12px; font-weight: 700; }
.lib-road-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 10px; margin: 8px 0 18px; }
.lib-road-node { display: flex; flex-direction: column; gap: 4px; border: 1px solid var(--line); border-left: 4px solid var(--line-strong); border-radius: 12px; padding: 10px 12px; background: var(--paper); text-decoration: none; color: var(--ink); }
.lib-road-node:hover { border-color: var(--accent); }
.lib-road-stage { font-family: var(--mono); font-size: 9.5px; letter-spacing: 0.06em; color: var(--faint); }
.lib-road-desc { font-size: 12px; color: var(--muted); line-height: 1.55; }
.lib-road-prereq { font-size: 11px; color: var(--faint); }
.lib-road-track--vla { border-left-color: #2563eb; }
.lib-road-track--wam { border-left-color: #7c3aed; }
.lib-road-track--data { border-left-color: #0f766e; }
.lib-road-track--eval { border-left-color: #b45309; }
.lib-road-track--eng { border-left-color: #be185d; }
.lib-road-track--general { border-left-color: #64748b; }

/* ---------- 可信度标记与透镜 ---------- */
.cred { font-style: normal; }
.cred-self { color: var(--gold); }
.cred-ok { color: var(--accent); }
.cred-pending { color: var(--red); font-weight: 600; }
[data-cred-lens="dim"] [data-cred="check"] { opacity: 0.3; }
[data-cred-lens="verified"] [data-cred="check"] { display: none; }
[data-cred-lens="verified"] tr[data-cred="check"] { display: table-row; opacity: 0.16; }

/* ---------- 资料库首页 ---------- */
.lib-home { padding-top: 26px; }
.lib-home .lib-hero { margin-bottom: 16px; }
.lib-source-banner { background: var(--gold-soft); color: var(--ink); border-radius: 12px; padding: 11px 15px; font-size: 12.5px; line-height: 1.75; margin: 0 0 18px; }
.lib-source-banner a { color: var(--accent-strong); }
.lib-source-banner code { font-family: var(--mono); font-size: 11px; }
.lib-filter-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 12px 0 6px; }
.lib-filter-status { margin-left: auto; font-size: 12px; color: var(--muted); }
.lib-shortcuts { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; margin: 12px 0 26px; }
.lib-shortcut { display: grid; grid-template-columns: auto 1fr; grid-template-areas: "icon title" "icon desc"; gap: 2px 10px; align-items: center; padding: 13px 15px; text-decoration: none; color: var(--ink); transition: border-color 140ms ease, transform 140ms ease; }
.lib-shortcut:hover { border-color: var(--accent); transform: translateY(-1px); }
.lib-shortcut-icon { grid-area: icon; font-size: 20px; }
.lib-shortcut-title { grid-area: title; font-weight: 800; font-size: 14px; }
.lib-shortcut-desc { grid-area: desc; font-size: 11.5px; color: var(--muted); line-height: 1.5; }
.lib-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(270px, 1fr)); gap: 14px; margin: 10px 0 26px; }
.lib-card { display: flex; flex-direction: column; gap: 6px; padding: 16px 17px; text-decoration: none; color: var(--ink); transition: border-color 140ms ease, transform 140ms ease; }
.lib-card:hover { border-color: var(--accent); transform: translateY(-1px); }
.lib-card h3 { font-family: var(--display); font-size: 15.5px; margin: 0; line-height: 1.45; }
.lib-card p { font-size: 12.5px; color: var(--muted); margin: 0; line-height: 1.7; }
.lib-card .meta-row { font-size: 11.5px; margin-top: auto; }
.lib-card[hidden] { display: none; }
.lib-group-title { font-family: var(--display); font-size: 15px; margin: 20px 0 8px; display: flex; align-items: center; gap: 8px; }
.lib-group-title span { font-family: var(--mono); font-size: 10.5px; color: var(--muted); background: var(--paper-2); border: 1px solid var(--line); border-radius: 999px; padding: 1px 7px; }
.lib-read-badge { display: none; margin-left: auto; font-size: 10.5px; padding: 1px 7px; border-radius: 999px; background: var(--accent-soft); color: var(--accent-strong); font-weight: 700; }
.is-read .lib-read-badge { display: inline-flex; }
.lib-about ul { margin: 0; }
.lib-track-section .section-heading a { color: var(--accent); }

/* ---------- 图片灯箱 / 回到顶部 ---------- */
.md-lightbox { position: fixed; inset: 0; z-index: 120; background: rgba(6, 14, 26, 0.84); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 24px; }
.md-lightbox[hidden] { display: none; }
.md-lightbox img { max-width: min(94vw, 1500px); max-height: 82vh; border-radius: 10px; box-shadow: 0 20px 60px rgba(0, 0, 0, 0.42); background: var(--paper); }
.md-lightbox-close { position: absolute; top: 18px; right: 20px; border: 1px solid rgba(255, 255, 255, 0.35); background: rgba(10, 20, 35, 0.55); color: #fff; border-radius: 999px; padding: 6px 14px; font: inherit; font-size: 13px; cursor: pointer; }
.md-lightbox-caption { color: #dbe6f2; font-size: 12.5px; margin: 0; max-width: 760px; text-align: center; line-height: 1.6; }
.to-top { position: fixed; right: 22px; bottom: 24px; z-index: 60; width: 40px; height: 40px; border-radius: 50%; border: 1px solid var(--line); background: var(--paper); color: var(--muted); font: inherit; font-size: 16px; cursor: pointer; box-shadow: var(--shadow-sm); }
.to-top[hidden] { display: none; }
.to-top:hover { border-color: var(--accent); color: var(--accent); }

@media (max-width: 1280px) {
  .lib-layout { grid-template-columns: 250px minmax(0, 1fr); }
  .lib-toc-col { display: none; }
}
@media (max-width: 1020px) {
  .lib-layout { grid-template-columns: 1fr; gap: 16px; padding-top: 18px; }
  .lib-side { position: static; max-height: none; overflow: visible; }
  .lib-nav-group, .lib-side .sidebar-note, .lib-side .directory-heading { display: none; }
  .lib-doc { padding: 20px 18px 24px; }
  .lib-line-row { grid-template-columns: 1fr; }
}
@media (max-width: 600px) {
  .lib-doc { border-radius: 14px; padding: 16px 14px 20px; }
  .lib-doc-title { font-size: 22px; }
  .md-body { font-size: 14.5px; }
  .md-body h2 { font-size: 19px; }
  .lib-cards, .lib-shortcuts { grid-template-columns: 1fr; }
  .lib-pager-link { max-width: 100%; }
  .lib-tools { gap: 8px; }
}
@media print {
  .lib-side, .lib-toc-col, .lib-tools, .lib-pager, .to-top, .md-lightbox { display: none !important; }
  .lib-doc { border: 0; box-shadow: none; padding: 0; }
  .lib-layout { display: block; }
}

/* ---------- 资料库内容嵌入站点研究方向（单篇精读索引 / 雷达方向文件夹 / 首页方向筛选条） ---------- */
.lib-embed { margin-top: 26px; }
.lib-embed[hidden], .lib-embed-block[hidden] { display: none; }
.lib-embed-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 14px; margin: 0 0 12px; }
.lib-embed-head h3 { margin: 0; font-family: var(--display); font-size: 18px; font-weight: 800; }
.lib-embed-head small { color: var(--faint); font-size: 12.5px; font-weight: 500; }
.lib-embed-head .lib-embed-more { margin-left: auto; font-size: 12.5px; font-weight: 600; color: var(--accent); text-decoration: none; }
.lib-embed-head .lib-embed-more:hover { text-decoration: underline; }
.lib-embed-card { color: inherit; text-decoration: none; }
.lib-embed-card[hidden] { display: none; }
.lib-embed-card .card-topline { flex-wrap: wrap; }
.lib-embed-card h3 { color: var(--ink); }
.lib-embed-card[hidden] h3 { color: var(--ink); }
.lib-embed-note { margin: 10px 0 0; font-size: 12.5px; color: var(--faint); }
.dir-folder-lib { margin-top: 13px; padding-top: 11px; border-top: 1px dashed var(--line); display: flex; flex-wrap: wrap; align-items: center; gap: 7px 8px; }
.dir-folder-lib-label { font-size: 11.5px; font-weight: 700; letter-spacing: .04em; color: var(--faint); text-transform: uppercase; }
.dir-folder-lib a { font-size: 12px; }
.folder-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; margin-left: auto; flex: none; align-self: center; }
.folder-head .folder-actions .btn { margin-left: 0; }
@media (max-width: 600px) { .folder-actions { margin-left: 0; justify-content: flex-start; width: 100%; } }

/* ---------- Mermaid 图示（资料库文档，运行期由 mermaid-runtime.js 布局为分层图 + SVG 连线） ---------- */
.md-body .mmd { margin: 18px 0; border: 1px solid var(--line); border-radius: 16px; background: var(--paper); overflow: hidden; box-shadow: var(--shadow-sm); }
.md-body .mmd-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 9px 14px; border-bottom: 1px solid var(--line); background: linear-gradient(180deg, var(--paper-2), var(--paper)); }
.md-body .mmd-title { font-size: 12px; font-weight: 700; letter-spacing: .02em; color: var(--muted); }
.md-body .mmd-hint { padding: 2px 8px; border-radius: 999px; background: var(--accent-soft); color: var(--accent-strong); font-size: 11px; font-weight: 600; }
.md-body .mmd-hint[hidden] { display: none; }
.md-body .mmd-tools { margin-left: auto; display: inline-flex; align-items: center; gap: 4px; }
.md-body .mmd-zoom { border: 1px solid var(--line); background: var(--paper); color: var(--muted); font: inherit; font-size: 11.5px; line-height: 1; padding: 5px 8px; border-radius: 7px; min-width: 26px; cursor: pointer; }
.md-body .mmd-zoom:hover { border-color: var(--accent); color: var(--accent); }
.md-body .mmd-viewport { overflow: auto; padding: 0; background-color: var(--paper-2); background-image: radial-gradient(var(--line) 1px, transparent 1px); background-size: 16px 16px; }
.md-body .mmd-sizer { position: relative; margin: 16px auto; }
.md-body .mmd-stage { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 14px; padding: 16px; }
.md-body .mmd-group { display: flex; flex-direction: column; gap: 8px; border: 1.5px solid var(--mmd-stroke, var(--line-strong)); border-radius: 14px; padding: 8px 10px 12px; background: var(--paper-2); background: color-mix(in srgb, var(--mmd-fill, var(--paper-2)) 42%, var(--paper)); min-width: 100px; }
.md-body .mmd-group-title { padding: 2px 4px 0; font-size: 11.5px; font-weight: 800; line-height: 1.45; color: var(--mmd-color, var(--muted)); }
.md-body .mmd-group-title span { display: inline-block; }
.md-body .mmd-group-body { display: flex; flex-wrap: wrap; gap: 10px; }
.md-body .mmd-node { display: flex; flex-direction: column; justify-content: center; gap: 2px; max-width: 210px; padding: 7px 11px; border: var(--mmd-stroke-w, 1px) solid var(--mmd-stroke, var(--line-strong)); border-radius: 10px; background: var(--mmd-fill, var(--paper)); color: var(--mmd-color, var(--ink)); font-size: 12.5px; line-height: 1.5; text-align: center; text-decoration: none; overflow-wrap: anywhere; box-shadow: 0 1px 2px rgba(14, 29, 48, .07); }
.md-body a.mmd-node { cursor: pointer; transition: box-shadow 120ms ease, border-color 120ms ease; }
.md-body a.mmd-node:hover { box-shadow: 0 0 0 3px var(--accent-soft), 0 2px 6px rgba(14, 29, 48, .12); }
.md-body .mmd-line { display: block; }
.md-body .mmd-shape-diamond { padding-left: 18px; padding-right: 18px; border-radius: 0; clip-path: polygon(11px 0, calc(100% - 11px) 0, 100% 50%, calc(100% - 11px) 100%, 11px 100%, 0 50%); }
.md-body .mmd-shape-round { padding-left: 16px; padding-right: 16px; border-radius: 999px; }
.md-body .mmd-shape-cyl { padding-left: 18px; padding-right: 18px; border-radius: 50% / 18px; box-shadow: inset 0 7px 0 -3px rgba(14, 29, 48, .10), 0 1px 2px rgba(14, 29, 48, .07); }
.md-body .mmd[data-mmd-static="1"] .mmd-stage { display: block; position: relative; padding: 0; }
.md-body .mmd[data-mmd-static="1"] .mmd-group { display: block; position: absolute; z-index: 1; padding: 0; gap: 0; min-width: 0; margin: 0; }
.md-body .mmd[data-mmd-static="1"] .mmd-group-title { position: absolute; left: 10px; right: 10px; top: 7px; padding: 0; overflow: hidden; max-height: 30px; line-height: 1.35; color: var(--ink); }
.md-body .mmd[data-mmd-static="1"] .mmd-group-body { position: static; display: block; }
.md-body .mmd[data-mmd-static="1"] .mmd-node { position: absolute; z-index: 2; margin: 0; }
.md-body .mmd-edges { position: absolute; left: 0; top: 0; z-index: 0; overflow: visible; pointer-events: none; }
.md-body .mmd-edges .mmd-mk-fill { fill: var(--muted); }
.md-body .mmd-edges .mmd-mk-stroke { stroke: var(--muted); fill: none; }
.md-body .mmd-edge { fill: none; stroke: var(--muted); stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; opacity: .85; }
.md-body .mmd-edge.is-dotted { stroke-dasharray: 5 4; }
.md-body .mmd-edge.is-thick { stroke-width: 2.6; }
.md-body .mmd-edge-label { position: absolute; z-index: 3; transform: translate(-50%, -50%); max-width: 190px; padding: 1px 7px; border: 1px solid var(--line); border-radius: 7px; background: var(--paper); color: var(--muted); font-size: 11px; line-height: 1.5; text-align: center; white-space: pre-line; box-shadow: var(--shadow-sm); pointer-events: none; }
.md-body .mmd-src { border-top: 1px solid var(--line); }
/* 深色主题：分组底色改为更淡的混色，避免 classDef 的浅色填充把分组染成亮块；节点与文字保持主题对比度 */
:root[data-theme="dark"] .md-body .mmd-group { background: color-mix(in srgb, var(--mmd-fill, var(--paper-2)) 16%, var(--paper)); border-color: color-mix(in srgb, var(--mmd-stroke, var(--line-strong)) 45%, var(--line-strong)); }
:root[data-theme="dark"] .md-body .mmd-node { box-shadow: 0 1px 2px rgba(0, 0, 0, .35); }
:root[data-theme="dark"] .md-body .mmd-viewport { background-color: var(--paper-2); background-image: radial-gradient(var(--line-strong) 1px, transparent 1px); }
.md-body .mmd-src > summary { list-style: none; cursor: pointer; padding: 8px 14px; font-size: 11.5px; color: var(--faint); }
.md-body .mmd-src > summary::-webkit-details-marker { display: none; }
.md-body .mmd-src > summary::before { content: "▸ "; }
.md-body .mmd-src[open] > summary::before { content: "▾ "; }
.md-body .mmd-src > summary:hover { color: var(--accent); }
.md-body .mmd-src pre { margin: 0 14px 12px; }
/* 时序图（sequenceDiagram）静态步骤视图 */
.md-body .mmd-seq { display: grid; gap: 14px; padding: 16px; background: var(--paper-2); }
.md-body .mmd-seq-parts { display: flex; flex-wrap: wrap; gap: 8px; }
.md-body .mmd-seq-part { display: flex; flex-direction: column; gap: 2px; max-width: 240px; padding: 6px 11px; border: 1px solid var(--line-strong); border-radius: 10px; background: var(--paper); font-size: 12px; line-height: 1.45; }
.md-body .mmd-seq-part-id { font-family: var(--mono); font-size: 10px; color: var(--faint); }
.md-body .mmd-seq-part-label { font-weight: 700; }
.md-body .mmd-seq-steps { list-style: none; margin: 0 0 0 8px; padding: 2px 0 2px 20px; display: flex; flex-direction: column; gap: 9px; border-left: 2px solid var(--line-strong); }
.md-body .mmd-seq-step { position: relative; padding: 8px 12px; border: 1px solid var(--line); border-radius: 10px; background: var(--paper); }
.md-body .mmd-seq-step::before { content: ""; position: absolute; left: -27px; top: 14px; width: 10px; height: 10px; border-radius: 50%; background: var(--paper); border: 2px solid var(--accent); }
.md-body .mmd-seq-note { background: var(--gold-soft); border-color: transparent; }
.md-body .mmd-seq-note::before { border-color: var(--gold); }
.md-body .mmd-seq-arrow { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-bottom: 4px; font-size: 11.5px; color: var(--muted); }
.md-body .mmd-seq-from, .md-body .mmd-seq-to { padding: 1px 6px; border: 1px solid var(--line); border-radius: 6px; background: var(--paper-2); }
.md-body .mmd-seq-glyph { color: var(--accent); font-weight: 800; }
.md-body .mmd-seq-badge { display: inline-block; margin-bottom: 3px; font-size: 10.5px; font-weight: 700; color: var(--gold); }
.md-body .mmd-seq-text { font-size: 12.5px; line-height: 1.65; }

/* ---------- 学习路线图（RoadmapGraph 静态版）：阶段泳道 + 轨道着色 + 箭头连接 ---------- */
.lib-comp-roadmap { container-type: inline-size; }
.lib-road-legend { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 14px; }
.lib-road-legend-item { display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border: 1px solid var(--line); border-radius: 999px; background: var(--paper); color: var(--muted); font-size: 11px; font-weight: 700; }
.lib-road-legend-item::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--track-color, var(--line-strong)); }
.lib-road-board { display: grid; grid-template-columns: 1fr; gap: 24px; align-items: start; margin: 4px 0 8px; }
.lib-road-col { position: relative; padding: 0 10px 12px; border: 1px solid var(--line); border-radius: 14px; background: var(--paper-2); }
.lib-road-col:not(:last-child)::after { content: "↓"; position: absolute; left: 50%; bottom: -21px; transform: translateX(-50%); width: 20px; height: 20px; line-height: 20px; text-align: center; border-radius: 50%; background: var(--paper); border: 1px solid var(--line); color: var(--accent); font-size: 12px; font-weight: 800; box-shadow: var(--shadow-sm); }
.lib-road-col-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; margin-bottom: 10px; padding: 10px 4px 9px; border-bottom: 1px dashed var(--line-strong); }
.lib-road-col-step { padding: 2px 7px; border-radius: 999px; background: var(--accent-soft); color: var(--accent-strong); font-family: var(--mono); font-size: 9.5px; letter-spacing: .08em; }
.lib-road-col-title { margin: 0; font-family: var(--display); font-size: 15px; }
.lib-road-col-count { margin-left: auto; font-size: 11px; color: var(--faint); }
.lib-road-col-body { display: grid; grid-template-columns: repeat(auto-fill, minmax(215px, 1fr)); gap: 9px; }
@container (min-width: 940px) {
  .lib-road-board { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px; }
  .lib-road-col:not(:last-child)::after { content: "→"; left: auto; bottom: auto; top: 12px; right: -19px; transform: none; }
  .lib-road-col-body { grid-template-columns: 1fr; }
}
.lib-road-node { --track-color: var(--line-strong); display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border: 1px solid var(--line); border-left: 4px solid var(--track-color); border-radius: 12px; background: var(--paper); text-decoration: none; color: var(--ink); transition: border-color 120ms ease, transform 120ms ease, box-shadow 120ms ease; }
.lib-road-node:hover { border-color: var(--accent); border-left-color: var(--track-color); transform: translateY(-1px); box-shadow: var(--shadow-sm); }
.lib-road-node-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.lib-road-ext { font-size: 10px; color: var(--faint); }
.lib-road-stage { font-family: var(--mono); font-size: 9.5px; font-weight: 700; letter-spacing: .06em; color: var(--track-color); }
.lib-road-track--vla { --track-color: #2563eb; border-left-color: #2563eb; }
.lib-road-track--wam { --track-color: #7c3aed; border-left-color: #7c3aed; }
.lib-road-track--data { --track-color: #0f766e; border-left-color: #0f766e; }
.lib-road-track--eval { --track-color: #b45309; border-left-color: #b45309; }
.lib-road-track--eng { --track-color: #be185d; border-left-color: #be185d; }
.lib-road-track--general { --track-color: #64748b; border-left-color: #64748b; }
/* 谱系图（LineageMap）：路线行 + 时间线导轨 */
.lib-line-track { position: relative; padding: 4px 0; }
.lib-line-track::before { content: ""; position: absolute; left: 4px; right: 4px; top: 50%; height: 2px; border-radius: 2px; background: linear-gradient(90deg, var(--line), var(--line-strong)); opacity: .7; }
.lib-line-node { position: relative; z-index: 1; box-shadow: 0 1px 2px rgba(14, 29, 48, .06); }
@media (max-width: 600px) {
  .md-body .mmd-toolbar { padding: 8px 10px; }
  .md-body .mmd-seq { padding: 12px; }
  .md-body .mmd-seq-part { max-width: 100%; }
}
`;

export default LIBRARY_UI_CSS;
