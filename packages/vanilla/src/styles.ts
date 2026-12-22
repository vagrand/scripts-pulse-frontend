/**
 * All colours, sizes and fonts are CSS custom properties, so a page can restyle
 * the components from outside the shadow DOM, e.g.
 *   pulse-processes-page { --pulse-color-accent: #7c3aed; --pulse-radius: 2px; }
 */
export const baseCss = `
:host {
  --pulse-font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --pulse-font-size: 14px;
  --pulse-color-bg: transparent;
  --pulse-color-surface: #ffffff;
  --pulse-color-border: #dfe3ea;
  --pulse-color-text: #1c2430;
  --pulse-color-text-muted: #667085;
  --pulse-color-hover: #f3f5f9;
  --pulse-color-accent: #2563eb;
  --pulse-color-accent-text: #ffffff;
  --pulse-color-track: #e6eaf1;
  --pulse-color-chip-bg: #eef1f6;
  --pulse-color-chip-text: #344054;
  --pulse-color-chip-active-bg: #dbe7ff;
  --pulse-color-chip-active-text: #1d4ed8;
  --pulse-color-header-bg: #f7f8fb;
  --pulse-color-pending: #98a2b3;
  --pulse-color-progress: #2563eb;
  --pulse-color-done: #16a34a;
  --pulse-color-error: #dc2626;
  --pulse-color-child-error: #f59e0b;
  --pulse-color-auto: #0d9488;
  --pulse-color-alert-bg: #fef2f2;
  --pulse-color-alert-text: #b42318;
  --pulse-radius: 8px;
  --pulse-radius-sm: 4px;
  --pulse-gap: 8px;
  --pulse-padding: 12px;
  --pulse-bar-height: 8px;
  --pulse-shadow: none;
  display: block;
  font-family: var(--pulse-font-family);
  font-size: var(--pulse-font-size);
  color: var(--pulse-color-text);
  background: var(--pulse-color-bg);
  box-sizing: border-box;
}
:host([theme='dark']) { ${darkVars()} }
@media (prefers-color-scheme: dark) { :host([theme='auto']) { ${darkVars()} } }
:host([hidden]) { display: none; }
*, *::before, *::after { box-sizing: border-box; }
button { font: inherit; color: inherit; cursor: pointer; }
.page { display: flex; flex-direction: column; gap: var(--pulse-gap); }
.title { margin: 0; font-size: 1.35em; font-weight: 600; }
.tabs { display: inline-flex; border: 1px solid var(--pulse-color-border); border-radius: var(--pulse-radius); overflow: hidden; align-self: flex-start; }
.tab { border: 0; background: var(--pulse-color-surface); padding: 6px 14px; }
.tab + .tab { border-left: 1px solid var(--pulse-color-border); }
.tab:hover { background: var(--pulse-color-hover); }
.tab[aria-selected='true'] { background: var(--pulse-color-accent); color: var(--pulse-color-accent-text); }
.toolbar { display: flex; flex-wrap: wrap; gap: var(--pulse-gap); align-items: center; }
.toolbar label { display: inline-flex; gap: 6px; align-items: center; color: var(--pulse-color-text-muted); }
.input { font: inherit; color: var(--pulse-color-text); background: var(--pulse-color-surface); border: 1px solid var(--pulse-color-border); border-radius: var(--pulse-radius-sm); padding: 5px 8px; }
.input:focus { outline: 2px solid var(--pulse-color-accent); outline-offset: -1px; }
.search { position: relative; }
.suggestions { position: absolute; z-index: 5; top: 100%; left: 0; min-width: 100%; margin-top: 2px; background: var(--pulse-color-surface); border: 1px solid var(--pulse-color-border); border-radius: var(--pulse-radius-sm); box-shadow: 0 6px 18px rgba(0,0,0,.15); max-height: 240px; overflow: auto; }
.suggestions[hidden] { display: none; }
.suggestion { display: block; width: 100%; text-align: left; border: 0; background: none; padding: 6px 10px; }
.suggestion:hover { background: var(--pulse-color-hover); }
.chips, .labels { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; }
.chip { display: inline-flex; align-items: center; gap: 4px; border: 0; border-radius: 999px; padding: 1px 9px; font-size: .85em; background: var(--pulse-color-chip-bg); color: var(--pulse-color-chip-text); }
.chip:hover { filter: brightness(.96); }
.chip[aria-pressed='true'], .chip.selected { background: var(--pulse-color-chip-active-bg); color: var(--pulse-color-chip-active-text); }
.alert { padding: 10px 12px; border-radius: var(--pulse-radius); background: var(--pulse-color-alert-bg); color: var(--pulse-color-alert-text); }
.empty { padding: 24px; text-align: center; color: var(--pulse-color-text-muted); }
.card { background: var(--pulse-color-surface); border: 1px solid var(--pulse-color-border); border-radius: var(--pulse-radius); padding: var(--pulse-padding); box-shadow: var(--pulse-shadow); }
.cards { display: flex; flex-direction: column; gap: var(--pulse-gap); }
.node { display: flex; flex-direction: column; gap: 4px; }
.node-head { display: flex; align-items: center; gap: var(--pulse-gap); min-width: 0; }
.node-title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
.action { color: var(--pulse-color-text-muted); margin-left: 32px; }
.node-meta { display: flex; justify-content: space-between; gap: var(--pulse-gap); align-items: center; margin-left: 32px; }
.percent { color: var(--pulse-color-text-muted); font-variant-numeric: tabular-nums; }
.children { margin-left: 18px; padding-left: 12px; border-left: 2px solid var(--pulse-color-track); display: flex; flex-direction: column; gap: var(--pulse-gap); margin-top: 4px; }
.toggle { width: 24px; height: 24px; flex: none; border: 0; background: none; border-radius: var(--pulse-radius-sm); }
.toggle:hover { background: var(--pulse-color-hover); }
.spacer { width: 24px; flex: none; }
.badge { flex: none; border-radius: 999px; padding: 1px 9px; font-size: .8em; color: #fff; background: var(--_tone, var(--pulse-color-progress)); }
.bar { margin-left: 32px; height: var(--pulse-bar-height); border-radius: 999px; background: var(--pulse-color-track); overflow: hidden; }
.bar.flat { margin-left: 0; }
.bar-fill { height: 100%; width: var(--_value, 0%); border-radius: inherit; background: var(--_tone, var(--pulse-color-progress)); transition: width .3s ease; }
.tone-progress { --_tone: var(--pulse-color-progress); }
.tone-done { --_tone: var(--pulse-color-done); }
.tone-error { --_tone: var(--pulse-color-error); }
.tone-child-error { --_tone: var(--pulse-color-child-error); }
.tone-auto { --_tone: var(--pulse-color-auto); }
.tone-pending { --_tone: var(--pulse-color-pending); }
.table { background: var(--pulse-color-surface); border: 1px solid var(--pulse-color-border); border-radius: var(--pulse-radius); overflow: hidden; }
.row { display: grid; grid-template-columns: 160px 160px minmax(160px, 1fr) 150px minmax(120px, 1.2fr); gap: var(--pulse-gap); padding: 8px var(--pulse-padding); align-items: center; border-top: 1px solid var(--pulse-color-border); }
.row.head { background: var(--pulse-color-header-bg); border-top: 0; color: var(--pulse-color-text-muted); font-weight: 600; }
.sort { border: 0; background: none; padding: 0; font-weight: inherit; color: inherit; text-align: left; }
.sort:hover { color: var(--pulse-color-text); }
.cell-title { display: flex; align-items: center; gap: var(--pulse-gap); min-width: 0; }
.sub { padding: 0 var(--pulse-padding) 8px calc(var(--pulse-padding) + 24px); }
.sub .sub { padding: 0 0 0 20px; }
.sub-item { display: flex; flex-direction: column; gap: 4px; padding: 6px 0; border-top: 1px dashed var(--pulse-color-border); }
.sub-head { display: flex; align-items: center; gap: var(--pulse-gap); }
.loading { color: var(--pulse-color-text-muted); }
.single { display: flex; flex-direction: column; gap: 6px; }
.single .bar { margin-left: 0; }
.single .node-meta { margin-left: 0; }
@media (max-width: 720px) { .row { grid-template-columns: 1fr; } .row.head { display: none; } }
`;

function darkVars(): string {
  return `
  --pulse-color-surface: #161b22;
  --pulse-color-border: #2d3643;
  --pulse-color-text: #e6e9ef;
  --pulse-color-text-muted: #93a0b4;
  --pulse-color-hover: #1f2631;
  --pulse-color-accent: #5b8cff;
  --pulse-color-accent-text: #0b1020;
  --pulse-color-track: #2a3240;
  --pulse-color-chip-bg: #232b38;
  --pulse-color-chip-text: #cbd3e1;
  --pulse-color-chip-active-bg: #263a63;
  --pulse-color-chip-active-text: #bcd0ff;
  --pulse-color-header-bg: #1a212b;
  --pulse-color-progress: #5b8cff;
  --pulse-color-done: #34d399;
  --pulse-color-error: #f87171;
  --pulse-color-child-error: #fbbf24;
  --pulse-color-auto: #2dd4bf;
  --pulse-color-alert-bg: #3a1618;
  --pulse-color-alert-text: #fca5a5;`;
}
