// The Brand Studio (console route console-brand) in the console's phase 18 frame, with the phase 19 picture and brand
// controls. Variant 'a' opens Pictures (the Home cover picture's editor) and Home page; variant 'b' opens Offering
// pictures (the gallery manager) and Logo and colour. The preview column shows that direction's investor look.
const { icon, mark, ph } = require('./common');

const stamp = (v) => `/* Hallmark · shape: app screen · genre: modern-minimal · theme: custom · copy: verbatim
 * idea: "the sponsor's Brand Studio, a customization workspace: bring in the brand, set the theme, arrange every investor page, and see it across the portal before publishing" · vibe: "a private bank's back office, exact, calm"
 * paper: #F3F5F8 (the console's phase 18 page) · accent: navy frame, sky on the frame only · display: Brygada 1918 · body: Ysabeau Office · preview faces: direction ${v.toUpperCase()}'s
 * nav: the console's navy top bar and rail (phase 18, unchanged), the studio's sections listed under Portal and brand · signature: the picture editor with its focal point and its three crops · states: default, hover, focus, active, disabled, current, warning, not set
 * axes: light/old-style-serif/cool · posture: restrained · surface: absolute · data: sample · contrast: pass · v2.0.0 */
/* Hallmark · pre-emit critique: P4 H4 E4 S5 R4 V4 · weakest: V, the console frame is phase 18's, kept on purpose; the new work is the studio inside it */
/* Hallmark · waive 7b · white panels on the console's cool-white page · the console keeps phase 18's owner-approved panels (D-13, D-15) */${v === 'b' ? `
/* Hallmark · waive 37 · four families: the console's Brygada and Ysabeau beside the Bona Nova and Hanken type choice · the studio shows each typeface choice in its own face so the sponsor sees what investors will read */` : ''}
/* Hallmark · answered F18 · the labelled stand-ins are the sponsor's own photographs to come, uploaded in Brand assets and placed in Pages */
/* Hallmark · answered F4 · the dark pressed segment marks the chosen option in a group; it is a selection state, and Publish changes is the one primary action */
/* Hallmark · answered F7 · the shared outline is the console's one control frame from phase 18; options, tabs and chips differ by size, content and the pressed state */`;

const FONTS = (v) => `
@font-face { font-family: "Brygada 1918"; font-style: normal; font-weight: 400 700; font-display: swap; src: url(../fonts/brygada-1918-latin-wght-normal.woff2) format("woff2-variations"); }
@font-face { font-family: "Ysabeau Office"; font-style: normal; font-weight: 1 1000; font-display: swap; src: url(../fonts/ysabeau-office-latin-wght-normal.woff2) format("woff2-variations"); }${v === 'b' ? `
@font-face { font-family: "Bona Nova"; font-style: normal; font-weight: 400; font-display: swap; src: url(../fonts/bona-nova-latin-400-normal.woff2) format("woff2"); }
@font-face { font-family: "Hanken Grotesk"; font-style: normal; font-weight: 400; font-display: swap; src: url(../fonts/hanken-grotesk-latin-400-normal.woff2) format("woff2"); }
@font-face { font-family: "Hanken Grotesk"; font-style: normal; font-weight: 600; font-display: swap; src: url(../fonts/hanken-grotesk-latin-600-normal.woff2) format("woff2"); }` : ''}`;

const TOKENS = (v) => `
:root {
  color-scheme: light;
  --color-paper: #F3F5F8; --color-panel: #FFFFFF; --color-band: #EEF2F7; --color-band-2: #E3EAF3;
  --color-ink: #0F1B2A; --color-ink-2: #3B4A5E; --color-ink-3: #5B6B80;
  --color-rule: #D8DEE7; --color-edge: #8A94A6;
  --color-night: #0D1B2A; --color-night-2: #1B2D45; --color-night-rule: #22344E; --color-on-night: #F5F8FC; --color-on-night-2: #C9D4E3; --color-sky: #8FB3D9;
  --color-steel: #3D5A80; --color-focus: #3D5A80; --color-good: #1F6B4A; --color-warn: #8A5A00; --color-warn-tint: #FBF3E2; --color-bad: #A12A2A;
  --color-ph: #DDE3EB; --color-ph-line: rgb(15 27 42 / 0.08); --color-scrim: rgb(13 27 42 / 0.55);
  /* the sponsor (sample Ashwell Ridge) */
  --color-brand: #7A2E3A; --color-brand-ink: #FFFFFF; --color-brand-2: #B38B59; --color-brand-dark: #AF7379;
  --mark-p: #7A2E3A; --mark-a: #B38B59; --mark-ink: #FFFFFF;
  /* the direction's investor look, used only inside the preview */
  ${v === 'a' ? '--pv-paper: oklch(98.8% 0.002 250); --pv-rail: oklch(95.6% 0.005 250); --pv-ph: oklch(91.5% 0.007 250); --pv-ink: oklch(21% 0.015 255); --pv-muted: oklch(46% 0.014 255); --pv-rule: oklch(88% 0.006 250); --pv-band: oklch(98.8% 0.002 250); --pv-on-band: oklch(21% 0.015 255);' : '--pv-paper: oklch(96.4% 0.006 80); --pv-rail: oklch(99.3% 0.003 80); --pv-ph: oklch(90.5% 0.008 80); --pv-ink: oklch(21% 0.012 60); --pv-muted: oklch(46% 0.012 60); --pv-rule: oklch(87% 0.008 80); --pv-band: oklch(23% 0.01 60); --pv-on-band: oklch(96% 0.006 80); --pv-on-band-2: oklch(83% 0.01 80); --pv-band-ph: oklch(34% 0.01 60);'}
  --font-display: "Brygada 1918", Georgia, serif;
  --font-body: "Ysabeau Office", "Segoe UI", system-ui, sans-serif;
  --pv-display: ${v === 'a' ? '"Brygada 1918", Georgia, serif' : '"Bona Nova", Georgia, serif'};
  --pv-body: ${v === 'a' ? '"Ysabeau Office", system-ui, sans-serif' : '"Hanken Grotesk", system-ui, sans-serif'};
  --text-xs: 0.75rem; --text-s: 0.875rem; --text-m: 1rem; --text-l: 1.5rem; --text-xl: 2.5rem;
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-6: 24px; --space-8: 32px; --space-12: 48px; --space-14: 56px; --space-16: 64px;
  --radius-panel: 22px; --radius-inner: 10px;
  --shadow-panel: 18px 28px 48px -26px color-mix(in oklab, var(--color-steel) 38%, transparent), 2px 3px 6px -2px color-mix(in oklab, var(--color-night) 12%, transparent);
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1); --dur-micro: 120ms;
  --z-sticky-nav: 300;
}`;

const CSS = `
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
html { scrollbar-color: var(--color-edge) var(--color-paper); }
body { margin: 0; background: var(--color-paper); color: var(--color-ink); font-family: var(--font-body); font-size: var(--text-m); line-height: 1.5; caret-color: var(--color-steel); -webkit-font-smoothing: antialiased; }
::selection { background: var(--color-band-2); color: var(--color-ink); }
:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
h1, h2, h3 { margin: 0; font-family: var(--font-display); font-weight: 500; font-synthesis: none; line-height: 1.2; overflow-wrap: break-word; min-width: 0; text-wrap: balance; }
p { margin: 0; text-wrap: pretty; }
ul, ol, dl { margin: 0; padding: 0; list-style: none; }
button, input, select, textarea { font: inherit; }
svg { display: block; }
a { color: var(--color-steel); text-underline-offset: 0.18em; }
.i { width: 20px; height: 20px; flex-shrink: 0; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.num { font-variant-numeric: tabular-nums lining-nums; white-space: nowrap; }
.hint { font-size: var(--text-s); color: var(--color-ink-3); }
.mark { width: 36px; height: 36px; flex-shrink: 0; }
.cs { display: grid; grid-template-columns: 248px minmax(0, 1fr); grid-template-rows: auto 1fr; min-height: 100dvh; }
.bar { grid-column: 1 / -1; display: flex; align-items: center; gap: var(--space-6); min-height: 68px; padding: var(--space-2) var(--space-6); background: var(--color-night); color: var(--color-on-night); --mark-p: var(--color-brand-dark); }
.bar :focus-visible { outline-color: var(--color-sky); }
.firm { display: flex; align-items: center; gap: var(--space-3); margin-right: auto; }
.firm b { font-family: var(--font-display); font-weight: 500; font-size: var(--text-l); line-height: 1; }
.firm span { display: block; font-size: var(--text-s); color: var(--color-on-night-2); }
.ask { display: flex; align-items: center; gap: var(--space-2); width: 280px; min-height: 44px; padding: var(--space-2) var(--space-1); border: 0; border-bottom: 1px solid var(--color-on-night-2); background: none; color: var(--color-on-night-2); cursor: pointer; text-align: left; transition: color var(--dur-micro) var(--ease-out); }
.ask span { font-family: var(--font-display); font-style: italic; }
.ask:hover { color: var(--color-on-night); }
.ask:active { color: var(--color-on-night-2); }
.iconbtn { display: grid; place-items: center; width: 44px; height: 44px; border: 1px solid var(--color-night-rule); border-radius: var(--radius-inner); background: none; color: var(--color-on-night); cursor: pointer; transition: background-color var(--dur-micro) var(--ease-out); }
.iconbtn:hover { background: var(--color-night-2); }
.iconbtn:active { background: var(--color-night); }
.rail { background: var(--color-night); color: var(--color-on-night-2); padding: var(--space-4) var(--space-3) var(--space-12); }
.rail h2 { margin: var(--space-4) var(--space-3) var(--space-1); font-family: var(--font-body); font-size: var(--text-s); font-weight: 600; color: var(--color-sky); }
.rail a { display: flex; align-items: center; min-height: 36px; padding: var(--space-1) var(--space-3); border-radius: var(--radius-inner); color: var(--color-on-night-2); text-decoration: none; transition: background-color var(--dur-micro) var(--ease-out), color var(--dur-micro) var(--ease-out); }
.rail a:hover { background: var(--color-night-2); color: var(--color-on-night); }
.rail a:active { background: var(--color-night); }
.rail a[aria-current="page"] { background: var(--color-night-2); color: var(--color-on-night); font-weight: 600; box-shadow: inset 3px 0 0 var(--color-sky); }
.rail .sub { margin: var(--space-1) 0 var(--space-2) var(--space-4); padding-left: var(--space-3); border-left: 1px solid var(--color-night-rule); }
.rail .sub a { min-height: 32px; font-size: var(--text-s); }
.rail .sub a[aria-current="true"] { color: var(--color-on-night); font-weight: 600; background: var(--color-night-2); }
.main { min-width: 0; padding: var(--space-8) var(--space-8) var(--space-12); }
.head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: var(--space-4); margin-bottom: var(--space-6); }
.head h1 { font-size: var(--text-xl); }
.head p { font-family: var(--font-display); font-style: italic; color: var(--color-ink-2); }
.draft { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); padding: var(--space-3) var(--space-4); margin-bottom: var(--space-6); border: 1px solid var(--color-rule); border-radius: var(--radius-inner); background: var(--color-band); }
.draft p { margin-right: auto; font-size: var(--text-s); }
.draft b { font-weight: 600; }
.studio { display: grid; grid-template-columns: minmax(0, 1fr) 336px; gap: var(--space-8); align-items: start; }
.secs { display: none; }
.panel { background: var(--color-panel); border: 1px solid var(--color-rule); border-radius: var(--radius-panel); box-shadow: var(--shadow-panel); padding: var(--space-6); display: grid; gap: var(--space-6); }
.panel + .panel { margin-top: var(--space-8); }
.panel-h { display: flex; justify-content: space-between; align-items: baseline; gap: var(--space-4); padding-bottom: var(--space-3); border-bottom: 1px solid var(--color-rule); }
.panel-h h2 { font-size: var(--text-l); }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: var(--space-2); min-height: 40px; padding: var(--space-2) var(--space-4); border: 1px solid var(--color-ink); border-radius: var(--radius-inner); background: transparent; color: var(--color-ink); font-weight: 600; font-size: var(--text-s); white-space: nowrap; cursor: pointer; transition: background-color var(--dur-micro) var(--ease-out); }
.btn:hover { background: var(--color-band); }
.btn:active { background: var(--color-band-2); }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-primary { background: var(--color-night); border-color: var(--color-night); color: var(--color-on-night); }
.btn-primary:hover { background: var(--color-night-2); }
.btn-primary:active { background: var(--color-night); }
.btn-bad { border-color: var(--color-bad); color: var(--color-bad); }
.btn-bad:hover { background: var(--color-band); }
.field { display: grid; gap: var(--space-1); }
.field label, .field .lab, fieldset legend { font-weight: 600; font-size: var(--text-s); color: var(--color-ink-2); padding: 0; }
fieldset { margin: 0; padding: 0; border: 0; display: grid; gap: var(--space-2); }
input[type="text"], select, textarea { min-height: 40px; padding: var(--space-2) var(--space-3); border: 1px solid var(--color-edge); border-radius: var(--radius-inner); background: var(--color-panel); color: var(--color-ink); font-size: var(--text-m); }
input[type="text"]:hover, select:hover, textarea:hover { border-color: var(--color-ink-2); }
input:focus-visible, select:focus-visible, textarea:focus-visible { outline: 2px solid var(--color-focus); outline-offset: -2px; }
input:disabled, select:disabled, textarea:disabled { opacity: 0.55; cursor: not-allowed; }
textarea { resize: vertical; min-height: 80px; }
.count { justify-self: end; font-size: var(--text-xs); color: var(--color-ink-3); }
.check { display: flex; align-items: flex-start; gap: var(--space-2); min-height: 44px; padding-top: var(--space-2); }
.check input { width: 24px; height: 24px; margin: 0; accent-color: var(--color-night); flex-shrink: 0; }
.seg { display: inline-flex; border: 1px solid var(--color-edge); border-radius: var(--radius-inner); overflow: hidden; justify-self: start; }
.seg button { min-height: 40px; padding: var(--space-2) var(--space-4); border: 0; background: var(--color-panel); color: var(--color-ink-2); cursor: pointer; white-space: nowrap; transition: background-color var(--dur-micro) var(--ease-out); }
.seg button + button { border-left: 1px solid var(--color-edge); }
.seg button:hover { background: var(--color-band); }
.seg button:active { background: var(--color-band-2); }
.seg button[aria-pressed="true"] { background: var(--color-night); color: var(--color-on-night); font-weight: 600; }
.ph { position: relative; overflow: hidden; display: grid; place-content: center; justify-items: center; gap: var(--space-1); padding: var(--space-2); background: var(--color-ph); color: var(--color-ink-2); border-radius: var(--space-1); outline: 1px solid var(--color-ph-line); outline-offset: -1px; text-align: center; font-size: var(--text-xs); line-height: 1.3; }
.ph b { color: var(--color-ink); font-weight: 600; }
.ph .i { width: 20px; height: 20px; }
/* the picture slots table */
.slots li { display: grid; grid-template-columns: 72px minmax(0, 1fr) auto; gap: var(--space-4); align-items: center; padding: var(--space-3) 0; border-top: 1px solid var(--color-rule); }
.slots li:first-child { border-top: 0; padding-top: 0; }
.slots li[aria-current="true"] { background: var(--color-band); margin-inline: calc(var(--space-3) * -1); padding-inline: var(--space-3); border-radius: var(--radius-inner); }
.slots .ph { aspect-ratio: 3 / 2; padding: 0; }
.slots .ph span, .slots .ph b { display: none; }
.slots .empty { aspect-ratio: 3 / 2; display: grid; place-items: center; border: 1px dashed var(--color-edge); border-radius: var(--space-1); color: var(--color-ink-3); }
.slots .nm { font-weight: 600; }
.slots .st { font-size: var(--text-s); color: var(--color-ink-3); }
.slots .st.warn { color: var(--color-warn); }
/* the picture editor */
.editor { display: grid; gap: var(--space-4); }
.stage { position: relative; aspect-ratio: 16 / 9; }
.stage .ph { position: absolute; inset: 0; font-size: var(--text-s); }
.crop { position: absolute; border: 2px solid var(--color-panel); outline: 1px solid var(--color-night); pointer-events: none; }
.focal { position: absolute; width: 44px; height: 44px; margin: calc(var(--space-6) * -1 + 2px) 0 0 calc(var(--space-6) * -1 + 2px); border-radius: 50%; border: 2px solid var(--color-panel); background: var(--color-scrim); color: var(--color-on-night); display: grid; place-items: center; cursor: grab; box-shadow: 0 0 0 1px var(--color-night); }
.focal:active { cursor: grabbing; }
.focal:hover { background: var(--color-night); }
.focal::after { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--color-on-night); }
.crops { display: grid; grid-template-columns: minmax(0, 21fr) minmax(0, 8fr) minmax(0, 9fr); gap: var(--space-3); align-items: end; }
.crops figure { margin: 0; display: grid; gap: var(--space-1); }
.crops figcaption { font-size: var(--text-xs); color: var(--color-ink-3); }
.warnbox { display: flex; gap: var(--space-3); padding: var(--space-3) var(--space-4); border: 1px solid var(--color-warn); border-radius: var(--radius-inner); background: var(--color-warn-tint); color: var(--color-ink); font-size: var(--text-s); }
.warnbox .i { color: var(--color-warn); }
.warnbox b { color: var(--color-warn); }
.row { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); }
/* home page sections, gallery manager */
.order li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto; gap: var(--space-3); align-items: center; min-height: 52px; padding: var(--space-1) 0; border-top: 1px solid var(--color-rule); }
.order li:first-child { border-top: 0; }
.order .off { color: var(--color-ink-3); }
.mini { display: grid; place-items: center; width: 40px; height: 40px; border: 1px solid var(--color-rule); border-radius: var(--radius-inner); background: var(--color-panel); color: var(--color-ink-2); cursor: pointer; transition: background-color var(--dur-micro) var(--ease-out); }
.mini:hover { background: var(--color-band); }
.mini:active { background: var(--color-band-2); }
.mini:disabled { opacity: 0.55; cursor: not-allowed; }
.mini .i { width: 16px; height: 16px; }
.switch { display: inline-flex; align-items: center; gap: var(--space-2); min-height: 44px; font-size: var(--text-s); }
.switch input { width: 24px; height: 24px; margin: 0; accent-color: var(--color-night); }
.gal { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-3); }
.gal li { display: grid; gap: var(--space-2); padding: var(--space-2); border: 1px solid var(--color-rule); border-radius: var(--radius-inner); }
.gal li[aria-current="true"] { border-color: var(--color-night); box-shadow: inset 0 0 0 1px var(--color-night); }
.gal .ph { aspect-ratio: 3 / 2; }
.gal .ph span { display: none; }
.gal .tools { display: flex; align-items: center; justify-content: space-between; gap: var(--space-1); font-size: var(--text-xs); color: var(--color-ink-3); }
.tag { display: inline-flex; align-items: center; padding: 0 var(--space-2); border: 1px solid var(--color-good); border-radius: var(--radius-inner); color: var(--color-good); font-size: var(--text-xs); font-weight: 600; }
.drop { display: grid; place-items: center; gap: var(--space-1); min-height: 96px; border: 1px dashed var(--color-edge); border-radius: var(--radius-inner); color: var(--color-ink-2); text-align: center; font-size: var(--text-s); }
.logos { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-4); }
.logos figure { margin: 0; display: grid; gap: var(--space-2); }
.tile { display: grid; place-items: center; min-height: 96px; border: 1px solid var(--color-rule); border-radius: var(--radius-inner); }
.tile.dark { background: var(--color-night); border-color: var(--color-night); color: var(--color-on-night); --mark-p: var(--color-brand-dark); }
.tile .lk { display: flex; align-items: center; gap: var(--space-2); font-family: var(--font-display); font-size: var(--text-m); }
.tile .fav { display: flex; align-items: end; gap: var(--space-3); }
.tile .fav .mark:first-child { width: 16px; height: 16px; }
.tile .fav .mark:last-child { width: 44px; height: 44px; }
.colors { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); }
.swatch { display: flex; align-items: center; gap: var(--space-2); }
.swatch i { width: 40px; height: 40px; border-radius: var(--radius-inner); border: 1px solid var(--color-rule); flex-shrink: 0; }
.swatch input { flex: 1; min-width: 0; }
.report li { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; gap: var(--space-3); align-items: center; padding: var(--space-2) 0; border-top: 1px solid var(--color-rule); font-size: var(--text-s); }
.report li:first-child { border-top: 0; }
.ok, .adj { padding: 0 var(--space-2); border: 1px solid currentColor; border-radius: var(--radius-inner); font-size: var(--text-xs); font-weight: 600; }
.ok { color: var(--color-good); }
.adj { color: var(--color-steel); }
/* the preview */
.preview { position: sticky; top: var(--space-4); display: grid; gap: var(--space-3); }
.preview h2 { font-size: var(--text-l); }
.device { border: 1px solid var(--color-edge); border-radius: var(--radius-inner); overflow: hidden; background: var(--pv-paper); color: var(--pv-ink); font-family: var(--pv-body); font-size: var(--text-xs); aspect-ratio: 390 / 760; display: grid; grid-template-rows: auto 1fr auto; }
.device h3 { font-family: var(--pv-display); font-weight: 400; }
.pv-top { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); padding: var(--space-2) var(--space-3); background: var(--pv-band); color: var(--pv-on-band); border-bottom: 1px solid var(--pv-rule); }
.pv-top .lk { display: flex; align-items: center; gap: var(--space-1); font-family: var(--pv-display); font-size: var(--text-s); }
.pv-top .mark { width: 22px; height: 22px; }
.pv-top .i { width: 16px; height: 16px; }
.pv-body { display: grid; gap: var(--space-3); align-content: start; overflow: hidden; }
.pv-body .ph { background: var(--pv-ph); color: var(--pv-ink); border-radius: 0; }
.pv-in { display: grid; gap: var(--space-2); padding: 0 var(--space-3); }
.pv-in h3 { font-size: var(--text-l); line-height: 1.1; }
.pv-meta { color: var(--pv-muted); }
.pv-figs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-2); padding-top: var(--space-2); border-top: 1px solid var(--pv-rule); }
.pv-figs b { display: block; font-family: var(--pv-display); font-weight: 400; font-size: var(--text-m); font-variant-numeric: tabular-nums; }
.pv-figs span { color: var(--pv-muted); }
.pv-row { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: var(--space-2); align-items: center; padding-top: var(--space-2); border-top: 1px solid var(--pv-rule); }
.pv-row .ph { aspect-ratio: 1; padding: 0; }
.pv-row .ph span, .pv-row .ph b, .pv-row .ph .i { display: none; }
.pv-tabs { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); padding: var(--space-1) 0; border-top: 1px solid var(--pv-rule); background: var(--pv-paper); color: var(--pv-muted); text-align: center; }
.pv-tabs span:first-child { color: var(--pv-ink); font-weight: 600; }
.pv-hero { background: var(--pv-band); color: var(--pv-on-band); padding: var(--space-3); display: grid; gap: var(--space-2); }
.pv-hero .ph { background: var(--pv-band-ph); color: var(--pv-on-band); aspect-ratio: 16 / 9; }
.pv-hero .ph b { color: var(--pv-on-band); }
.pv-hero .lab { color: var(--pv-on-band-2); }
.pv-hero .big { font-family: var(--pv-display); font-size: var(--text-l); line-height: 1; }
.pv-strip { display: flex; gap: var(--space-3); padding: var(--space-2) var(--space-3); background: var(--pv-band); color: var(--pv-on-band-2); border-top: 1px solid var(--pv-rule); white-space: nowrap; overflow: hidden; }
.pv-strip span:first-child { color: var(--pv-on-band); font-weight: 600; }
@media (max-width: 56.25rem) {
  .cs { grid-template-columns: minmax(0, 1fr); }
  .bar { flex-wrap: wrap; gap: var(--space-2); padding: var(--space-2) var(--space-4); }
  .bar .ask { order: 3; width: 100%; }
  .rail { position: sticky; top: 0; z-index: var(--z-sticky-nav); display: flex; gap: var(--space-2); padding: var(--space-1) var(--space-4); overflow-x: auto; scrollbar-width: none; white-space: nowrap; }
  .rail h2, .rail .sub, .rail .hide-phone { display: none; }
  .rail a[aria-current="page"] { box-shadow: inset 0 -2px 0 var(--color-sky); }
  .main { padding: var(--space-6) var(--space-4) var(--space-12); }
  .head h1 { font-size: var(--text-l); }
  .studio { grid-template-columns: minmax(0, 1fr); }
  .secs { display: flex; gap: var(--space-2); overflow-x: auto; scrollbar-width: none; margin-bottom: var(--space-4); }
  .secs a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 var(--space-3); border: 1px solid var(--color-rule); border-radius: var(--radius-inner); background: var(--color-panel); color: var(--color-ink-2); white-space: nowrap; text-decoration: none; }
  .secs a[aria-current="true"] { border-color: var(--color-night); color: var(--color-ink); font-weight: 600; }
  .panel { padding: var(--space-4); }
  .grid2, .logos, .colors { grid-template-columns: minmax(0, 1fr); }
  .gal { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .crops { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  .crops figure:first-child { grid-column: 1 / -1; }
  .preview { position: static; }
  .device { max-width: 300px; }
  .slots li { grid-template-columns: 56px minmax(0, 1fr); }
  .slots li .btn { grid-column: 2; justify-self: start; }
}
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition-duration: 0.01ms !important; } }`;


// The Brand Studio is arranged as a customization workspace in four sections. Today's panels keep their names and
// sit inside them: Identity, Logo and Color in Brand assets; Type and layout in Theme; Investor home page, Investor
// onboarding and Support and disclosures in Pages. Configuration (the JSON backup) stays, below the four sections.
const STUDIO = [
  ['Brand assets', ['Identity', 'Logo', 'Color', 'Pictures']],
  ['Theme', ['Type and layout', 'Header and navigation', 'Footer and links', 'Buttons, corners and density']],
  ['Pages', ['Investor home page', 'Offering pages', 'Every investor page', 'Custom pages', 'Sign-in and invitations', 'Investor onboarding', 'E-sign signer view', 'Emails', 'Support and disclosures']],
  ['Preview', ['Across the portal']]
];
const slug = (s) => s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, '');

const CSS2 = `
.title-line { font-family: var(--font-display); font-style: italic; font-size: 1.25rem; color: var(--color-ink); max-width: 60ch; }
.head .today { margin-top: var(--space-1); font-family: var(--font-body); font-style: normal; font-size: var(--text-s); color: var(--color-ink-3); }
.tabs4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-2); margin-bottom: var(--space-6); }
.tabs4 a { display: grid; gap: 2px; min-height: 64px; padding: var(--space-2) var(--space-4); border: 1px solid var(--color-rule); border-radius: var(--radius-inner); background: var(--color-panel); color: var(--color-ink-2); text-decoration: none; transition: border-color var(--dur-micro) var(--ease-out), background-color var(--dur-micro) var(--ease-out); }
.tabs4 a:hover { border-color: var(--color-edge); }
.tabs4 a:active { background: var(--color-band); }
.tabs4 a b { font-weight: 600; color: var(--color-ink); }
.tabs4 a span { font-size: var(--text-xs); color: var(--color-ink-3); }
.tabs4 a[aria-current="page"] { border-color: var(--color-night); box-shadow: inset 0 -3px 0 var(--color-night); background: var(--color-panel); }
.rail .grp { margin: var(--space-2) 0 0 var(--space-4); padding-left: var(--space-3); border-left: 1px solid var(--color-night-rule); }
.rail .grp > a { min-height: 32px; font-weight: 600; color: var(--color-on-night); }
.rail .grp .sub { margin: 0 0 var(--space-1) var(--space-2); border-left: 0; padding-left: var(--space-2); }
.rail .cfg { margin-left: var(--space-4); padding-left: var(--space-3); border-left: 1px solid var(--color-night-rule); }
.rail .cfg a { min-height: 32px; font-size: var(--text-s); }
.lands { display: grid; gap: var(--space-2); padding: var(--space-3) var(--space-4); border-radius: var(--radius-inner); background: var(--color-band); font-size: var(--text-s); }
.lands b { font-weight: 600; }
.lands ul { display: flex; flex-wrap: wrap; gap: var(--space-1) var(--space-2); }
.lands li { padding: 0 var(--space-2); border: 1px solid var(--color-rule); border-radius: var(--radius-inner); background: var(--color-panel); color: var(--color-ink-2); white-space: nowrap; }
.lands .row a { display: inline-flex; align-items: center; min-height: 44px; font-weight: 600; }
.files { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-3); }
.files figure { margin: 0; display: grid; gap: var(--space-2); align-content: start; }
.files figcaption { font-size: var(--text-s); }
.files .tile .lk { gap: var(--space-1); font-size: var(--text-s); white-space: nowrap; }
.files .tile .lk .mark { width: 28px; height: 28px; }
.files figcaption span { display: block; color: var(--color-ink-3); font-size: var(--text-xs); }
.marks { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.marks button { display: grid; justify-items: center; gap: 2px; width: 72px; padding: var(--space-2) var(--space-1); border: 1px solid var(--color-rule); border-radius: var(--radius-inner); background: var(--color-panel); color: var(--color-ink-2); font-size: var(--text-xs); cursor: pointer; transition: border-color var(--dur-micro) var(--ease-out); }
.marks button:hover { border-color: var(--color-edge); }
.marks button:active { background: var(--color-band); }
.marks button[aria-pressed="true"] { border-color: var(--color-night); box-shadow: inset 0 0 0 1px var(--color-night); color: var(--color-ink); font-weight: 600; }
.marks .mark { width: 32px; height: 32px; }
.opts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-3); }
.opt { position: relative; display: grid; gap: var(--space-2); padding: var(--space-3); border: 1px solid var(--color-rule); border-radius: var(--radius-inner); background: var(--color-panel); cursor: pointer; transition: border-color var(--dur-micro) var(--ease-out); }
.opt:hover { border-color: var(--color-edge); }
.opt:has(input:checked) { border-color: var(--color-night); box-shadow: inset 0 0 0 1px var(--color-night); }
.opt:has(input:focus-visible) { outline: 2px solid var(--color-focus); outline-offset: 2px; }
.opt input { position: absolute; opacity: 0; inset: 0; margin: 0; cursor: pointer; }
.opt b { font-size: var(--text-s); font-weight: 600; }
.opt span { font-size: var(--text-xs); color: var(--color-ink-3); }
.dia { height: 64px; border: 1px solid var(--color-rule); border-radius: var(--space-1); background: var(--color-paper); display: grid; overflow: hidden; }
.dia i { display: block; background: var(--color-ink-3); }
.dia.rail2 { grid-template-columns: 22% 1fr; } .dia.rail2 i:first-child { background: var(--color-band-2); border-right: 1px solid var(--color-rule); }
.dia.band2 { grid-template-rows: 30% 1fr; } .dia.band2 i:first-child { background: var(--color-night); color: var(--color-on-night); }
.dia.top2 { grid-template-rows: 18% 1fr; } .dia.top2 i:first-child { background: var(--color-panel); border-bottom: 1px solid var(--color-ink-3); }
.dia.ctr2 { grid-template-rows: 26% 10% 1fr; } .dia.ctr2 i:first-child { background: var(--color-panel); margin-inline: 35%; border-bottom: 2px solid var(--color-ink-3); } .dia.ctr2 i:nth-child(2) { background: var(--color-band-2); }
.dia i:last-child { background: transparent; }
.types { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-2); }
.types .opt { grid-template-columns: auto minmax(0, 1fr); align-items: center; }
.types .aa { font-size: 1.75rem; line-height: 1; color: var(--color-ink); }
.pv2 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-4); }
.pv2 figure { margin: 0; display: grid; gap: var(--space-1); }
.pv2 figcaption { display: flex; justify-content: space-between; gap: var(--space-2); font-size: var(--text-s); }
.pv2 figcaption a { display: inline-flex; align-items: center; min-height: 44px; }
.thumb { aspect-ratio: 4 / 3; border: 1px solid var(--color-edge); border-radius: var(--space-1); overflow: hidden; background: var(--pv-paper); display: grid; grid-template-rows: auto 1fr; }
.thumb .tb { display: flex; align-items: center; gap: var(--space-1); padding: var(--space-1) var(--space-2); background: var(--pv-band); color: var(--pv-on-band); font-family: var(--pv-display); font-size: var(--text-xs); --mark-p: var(--color-brand-dark); }
.thumb .tb .mark { width: 14px; height: 14px; }
.thumb .tbody { display: grid; gap: var(--space-1); padding: var(--space-2); align-content: start; }
.thumb .ph { padding: 0; min-height: 0; background: var(--pv-ph); border-radius: 0; }
.thumb .ph .i, .thumb .ph b, .thumb .ph span { display: none; }
.thumb .ln { height: 6px; border-radius: 1px; background: var(--pv-rule); }
.thumb .ln.s { width: 55%; } .thumb .ln.m { width: 80%; }
.thumb .btn-s { justify-self: start; width: 40%; height: 10px; border-radius: 2px; background: var(--color-brand); }
.thumb .figs-s { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-1); }
.thumb .figs-s i { height: 10px; background: var(--pv-ink); opacity: 0.75; }
.thumb.mail { background: var(--color-panel); }
.thumb.mail .tb { justify-content: center; background: var(--color-panel); color: var(--color-ink); border-bottom: 3px solid var(--color-brand); }
.studio.wide { grid-template-columns: minmax(0, 1fr); }
.foot-cfg { margin-top: var(--space-8); padding-top: var(--space-4); border-top: 1px solid var(--color-rule); font-size: var(--text-s); color: var(--color-ink-3); }
.foot-cfg a { display: inline-flex; align-items: center; min-height: 44px; }
@media (max-width: 56.25rem) {
  .tabs4 { display: flex; overflow-x: auto; scrollbar-width: none; gap: var(--space-2); }
  .tabs4 a { min-height: 48px; white-space: nowrap; }
  .tabs4 a span { display: none; }
  .files { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .opts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .types { grid-template-columns: minmax(0, 1fr); }
  .pv2 { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-3); }
}`;

const lands = (where, extra) => `<div class="lands"><b>Shows on</b><ul>${where.map((w) => `<li>${w}</li>`).join('')}</ul>${extra || ''}</div>`;
const SEE = `<div class="row"><a href="#brand-across-the-portal">See it across the portal</a></div>`;

const frame = (v, section, sub, inner, aside) => `<div class="cs">
  <header class="bar">
    <div class="firm">${mark()}<div><b>Ashwell Ridge</b><span>portal.ashwellridge.com</span></div></div>
    <button class="ask" type="button" aria-haspopup="dialog">${icon('search')}<span>Ask me anything</span></button>
    <button class="iconbtn" type="button" aria-label="Notifications">${icon('bell')}</button>
  </header>
  <nav class="rail" aria-label="Console">
    <a href="#console" class="hide-phone">Overview</a>
    <h2>Raise</h2><a href="#console-offerings">Offerings</a><a href="#console-investors">Investors</a><a href="#console-esign" class="hide-phone">E-sign</a><a href="#console-dataroom" class="hide-phone">Data room</a>
    <h2>Operate</h2><a href="#console-distributions">Distributions</a><a href="#console-docs" class="hide-phone">Documents</a>
    <h2>Settings</h2><a href="#console-brand" aria-current="page">Portal and brand</a>
    ${STUDIO.map(([g, subs]) => `<div class="grp"><a href="#brand-${slug(g)}"${g === section ? ' aria-current="true"' : ''}>${g}</a>${g === section ? `<div class="sub">${subs.map((s) => `<a href="#brand-${slug(s)}"${s === sub ? ' aria-current="true"' : ''}>${s}</a>`).join('')}</div>` : ''}</div>`).join('')}
    <div class="cfg"><a href="#brand-configuration">Configuration</a></div>
    <a href="#console-emails">Emails</a><a href="#console-team" class="hide-phone">Team</a>
  </nav>
  <main class="main" id="main">
    <div class="head"><div><h1>Portal and brand</h1><p class="title-line">Your Brand Studio: customize every investor-facing page of your portal with your own logo, colors, type and photos.</p><p class="today">How your portal looks to investors, and what onboarding asks of them.</p></div></div>
    <div class="draft" role="status"><p><b>3 changes not yet published.</b> Investors see the published portal until you publish.</p>
      <div class="field"><label class="vh-lab" for="pv-as">Preview as</label><select id="pv-as"><option>Preview as Davis Family Trust</option><option>Preview as a new investor, before sign-in</option></select></div>
      <button class="btn" type="button">Discard changes</button><button class="btn btn-primary" type="button">Publish changes</button></div>
    <nav class="tabs4" aria-label="Brand Studio sections">${[['Brand assets', 'Logo files, colors, photos'], ['Theme', 'Type, header, footer, corners'], ['Pages', 'Arrange every investor page'], ['Preview', 'See it across the portal']].map(([g, d]) => `<a href="#brand-${slug(g)}"${g === section ? ' aria-current="page"' : ''}><b>${g}</b><span>${d}</span></a>`).join('')}</nav>
    <div class="studio${aside ? '' : ' wide'}">
      <div>${inner}</div>
      ${aside || ''}
    </div>
    <p class="foot-cfg">Back up or move your portal’s settings: <a href="#brand-configuration">Configuration</a></p>
  </main>
</div>`;

function surfacePreview(v) {
  const device = v === 'a'
    ? `<div class="device" role="img" aria-label="Preview of the investor sign-in page on a phone, direction A">
        <div class="pv-body">${ph('Sponsor photo 3:2', 'Sign-in picture', { style: 'aspect-ratio:3/2' })}
          <div class="pv-in"><div class="pv-top" style="padding:0;border:0;background:none;color:inherit"><span class="lk">${mark()}Ashwell Ridge</span></div><h3>Investor Portal</h3><span class="pv-meta">Sign in to view your properties, distributions and tax documents.</span>
            <div class="pv-figs" style="grid-template-columns:1fr"><span>Email</span><span>Password</span></div>
            <span style="display:block;padding:6px;background:var(--color-brand);color:var(--color-brand-ink);text-align:center;font-weight:600">Sign in</span></div></div>
        <div></div><div></div>
      </div>`
    : '';
  return `<aside class="preview" aria-labelledby="h-pv">
    <h2 id="h-pv">Preview</h2>
    <div class="field"><label for="pv-surface">Page</label><select id="pv-surface"><option>Sign-in</option><option>Home</option><option>The Residences at Cedar Row</option><option>Documents</option><option>Invitation email</option><option>E-sign signer view</option></select></div>
    <div class="seg" role="group" aria-label="Preview size"><button type="button" aria-pressed="true">Phone</button><button type="button" aria-pressed="false">Desktop</button></div>
    ${device}
    <p class="hint">Shows your unpublished changes, as the chosen investor sees them.</p>
  </aside>`;
}

function studioA() {
  const marks = ['Crest', 'Seal', 'Keystone', 'Portico', 'Laurel', 'Sunburst', 'Rosette', 'Banner'];
  const inner = `<section class="panel" id="brand-logo" aria-labelledby="h-logo">
    <div class="panel-h"><h2 id="h-logo">Logo</h2><span class="hint">Bring in your logo files</span></div>
    <div class="files">
      <figure><div class="tile"><span class="lk">${mark()}Ashwell Ridge</span></div><figcaption><b>Full logo</b><span>SVG, or PNG 480 pixels wide or more</span></figcaption></figure>
      <figure><div class="tile">${mark()}</div><figcaption><b>Mark only</b><span>Used where the full logo does not fit</span></figcaption></figure>
      <figure><div class="tile dark"><span class="lk">${mark()}Ashwell Ridge</span></div><figcaption><b>Logo for dark backgrounds</b><span>Not set. Made from your mark until you upload one.</span></figcaption></figure>
      <figure><div class="tile"><span class="fav">${mark()}${mark()}</span></div><figcaption><b>Browser tab icon</b><span>Square, 512 pixels or more</span></figcaption></figure>
    </div>
    <div class="row"><button class="btn" type="button">${icon('image')}Upload image</button><button class="btn" type="button">Upload dark logo</button><button class="btn" type="button">Upload icon</button></div>
    <label class="check"><input type="checkbox"><span>Place the logo on a white tile</span></label>
    <fieldset><legend>No logo file yet? Use a mark</legend><div class="marks">${marks.map((m) => `<button type="button" aria-pressed="${m === 'Sunburst'}">${mark()}<span>${m}</span></button>`).join('')}</div></fieldset>
    ${lands(['Sign-in', 'Every page header', 'Emails', 'Invitations and activation', 'E-sign signer view', 'Data room', 'Browser tab'], SEE)}
  </section>
  <section class="panel" id="brand-color" aria-labelledby="h-col">
    <div class="panel-h"><h2 id="h-col">Color</h2><span class="hint">Checked for contrast as you type</span></div>
    <div class="colors">
      <div class="field"><label for="c1">Primary</label><span class="swatch"><i style="background:var(--color-brand)"></i><input id="c1" type="text" value="#7A2E3A" maxlength="7"></span></div>
      <div class="field"><label for="c2">Accent</label><span class="swatch"><i style="background:var(--color-brand-2)"></i><input id="c2" type="text" value="#B38B59" maxlength="7"></span></div>
    </div>
    <button class="btn" type="button" style="justify-self:start">Suggest colors from my logo</button>
    <ul class="report">
      <li><span>Button text on primary</span><span class="num">9.0:1</span><span class="ok">Pass</span></li>
      <li><span>Primary as text on white</span><span class="num">9.1:1</span><span class="ok">Pass</span></li>
      <li><span>Accent as text on white</span><span class="num">4.6:1</span><span class="adj">Adjusted</span></li>
      <li><span>Header text</span><span class="num">10.7:1</span><span class="ok">Pass</span></li>
      <li><span>Primary in dark mode</span><span class="num">5.1:1</span><span class="adj">Adjusted</span></li>
    </ul>
    ${lands(['Buttons', 'Links', 'Current page in the navigation', 'Charts', 'Email accent', 'E-sign signer view', 'Focus rings'], SEE)}
  </section>
  <section class="panel" id="brand-pictures" aria-labelledby="h-ed">
    <div class="panel-h"><h2 id="h-ed">Pictures</h2><span class="hint">Your own photos, placed by you in Pages</span></div>
    <div class="stage">${ph('Sponsor photo, the whole picture', 'Home cover picture: drag the point onto what must stay in view')}
      <span class="crop" style="left:0;right:0;top:11%;bottom:22%" aria-hidden="true"></span>
      <button class="focal" type="button" style="left:62%;top:40%" aria-label="Focal point, 62% across and 40% down. Arrow keys move it."></button></div>
    <div class="crops">
      <figure>${ph('21:9', 'Desktop', { style: 'aspect-ratio:21/9' })}<figcaption>Desktop, 21:9</figcaption></figure>
      <figure>${ph('4:3', 'Phone', { style: 'aspect-ratio:4/3' })}<figcaption>Phone, 4:3</figcaption></figure>
      <figure>${ph('3:2', 'Preview', { style: 'aspect-ratio:3/2' })}<figcaption>Brand preview, 3:2</figcaption></figure>
    </div>
    <div class="warnbox" role="status">${icon('alert')}<p><b>Lower resolution.</b> This picture is 1,600 pixels wide, so it may look soft on large screens. A picture 2,400 pixels wide or more looks sharp everywhere.</p></div>
    <div class="field"><label for="alt">Describe this picture</label><textarea id="alt" rows="2" maxlength="150"></textarea><span class="hint">Read aloud to investors who use a screen reader. Say what it shows, such as the building and its city.</span><span class="count num">0 of 150</span></div>
    <label class="check"><input type="checkbox"><span>Decorative picture: there is nothing to describe</span></label>
    ${lands(['Home (cover block)', 'Sign-in, until a sign-in picture is set', 'Brand preview'], `<div class="row"><a href="#brand-investor-home-page">Place it in Pages</a></div>`)}
  </section>`;
  return frame('a', 'Brand assets', 'Logo', inner, surfacePreview('a'));
}

function studioB() {
  const pairs = [['Brygada & Ysabeau', 'Classic, institutional', '"Brygada 1918", serif', false], ['Bona Nova & Hanken', 'Engraved, private bank', '"Bona Nova", serif', true], ['Funnel', 'Light, calm', 'inherit', false], ['Hanken Grotesk', 'Clean, neutral', '"Hanken Grotesk", sans-serif', false], ['Source Serif & Sans', 'Traditional, institutional', 'Georgia, serif', false], ['IBM Plex Sans', 'Technical, precise', 'inherit', false], ['Public Sans', 'Sturdy, official', 'inherit', false], ['Manrope', 'Modern, geometric', 'inherit', false]];
  const opt = (name, value, label, note, dia, checked) => `<label class="opt"><input type="radio" name="${name}" value="${value}"${checked ? ' checked' : ''}><span class="dia ${dia}" aria-hidden="true"><i></i><i></i>${dia === 'ctr2' ? '<i></i>' : ''}</span><b>${label}</b><span>${note}</span></label>`;
  const thumbs = [
    ['Sign-in', `${ph('', '', { style: 'aspect-ratio:3/1' })}<i class="ln s"></i><i class="ln m"></i><i class="btn-s"></i>`],
    ['Home', `<span class="figs-s"><i></i><i></i><i></i><i></i></span>${ph('', '', { style: 'aspect-ratio:3/1' })}<i class="ln m"></i>`],
    ['The Residences at Cedar Row', `${ph('', '', { style: 'aspect-ratio:16/6' })}<span class="figs-s"><i></i><i></i><i></i><i></i></span>`],
    ['Documents', `<i class="ln s"></i><i class="ln m"></i><i class="ln m"></i><i class="ln m"></i><i class="ln m"></i>`],
    ['Distributions', `<span class="figs-s"><i></i><i></i><i></i></span><i class="ln m"></i><i class="ln m"></i>`],
    ['Messages', `<i class="ln m"></i><i class="ln s"></i><i class="ln m"></i>`],
    ['Account and security', `<i class="ln s"></i><i class="ln m"></i><i class="ln s"></i><i class="btn-s"></i>`],
    ['Invitation email', `<i class="ln s"></i><i class="ln m"></i><i class="btn-s"></i>`, 'mail'],
    ['E-sign signer view', `<i class="ln m"></i><i class="ln m"></i><i class="ln s"></i><i class="btn-s"></i>`]
  ];
  const inner = `<section class="panel" id="brand-header-and-navigation" aria-labelledby="h-hdr">
    <div class="panel-h"><h2 id="h-hdr">Header and navigation</h2><span class="hint">One choice for every investor page</span></div>
    <fieldset><legend>Header</legend><div class="opts">
      ${opt('hdr', 'rail', 'Side rail', 'Navigation down the left', 'rail2', false)}
      ${opt('hdr', 'band', 'Band with tabs', 'Your color or graphite band', 'band2', true)}
      ${opt('hdr', 'top', 'Top bar', 'Logo and links in one line', 'top2', false)}
      ${opt('hdr', 'center', 'Centered logo', 'Logo above the links', 'ctr2', false)}
    </div></fieldset>
    <div class="grid2">
      <fieldset><legend>Header color</legend><div class="seg" role="group"><button type="button" aria-pressed="false">White</button><button type="button" aria-pressed="false">Brand color</button><button type="button" aria-pressed="true">Graphite</button></div></fieldset>
      <fieldset><legend>Navigation on phones</legend><div class="seg" role="group"><button type="button" aria-pressed="false">Bottom tabs</button><button type="button" aria-pressed="true">Tab strip</button><button type="button" aria-pressed="false">Menu button</button></div></fieldset>
    </div>
    ${lands(['Every investor page', 'Sign-in', 'Data room', 'E-sign signer view'], SEE)}
  </section>
  <section class="panel" id="brand-type-and-layout" aria-labelledby="h-type">
    <div class="panel-h"><h2 id="h-type">Type and layout</h2><span class="hint">Served from your portal, never from an outside font service</span></div>
    <fieldset><legend>Typeface</legend><div class="types">${pairs.map(([l, n, f, c]) => `<label class="opt"><input type="radio" name="font" value="${l}"${c ? ' checked' : ''}><span class="aa" style="font-family:${f}" aria-hidden="true">Aa</span><span><b>${l}</b><br><span>${n}</span></span></label>`).join('')}</div></fieldset>
    <div class="grid2">
      <fieldset><legend>Corners</legend><div class="seg" role="group"><button type="button" aria-pressed="false">Square</button><button type="button" aria-pressed="true">Rounded</button><button type="button" aria-pressed="false">Round</button></div></fieldset>
      <fieldset><legend>Density</legend><div class="seg" role="group"><button type="button" aria-pressed="false">Compact</button><button type="button" aria-pressed="true">Standard</button><button type="button" aria-pressed="false">Generous</button></div></fieldset>
      <fieldset><legend>Buttons</legend><div class="seg" role="group"><button type="button" aria-pressed="true">Filled</button><button type="button" aria-pressed="false">Outlined</button></div></fieldset>
      <fieldset><legend>Appearance</legend><div class="seg" role="group"><button type="button" aria-pressed="true">Follow device</button><button type="button" aria-pressed="false">Light</button><button type="button" aria-pressed="false">Dark</button></div></fieldset>
    </div>
    ${lands(['Every investor page', 'Sign-in, invitation and activation', 'E-sign signer view', 'Data room'], SEE)}
  </section>
  <section class="panel" id="brand-across-the-portal" aria-labelledby="h-across">
    <div class="panel-h"><h2 id="h-across">See it across the portal</h2><span class="hint">Your unpublished theme on every investor-facing page</span></div>
    <div class="pv2">${thumbs.map(([n, body, cls]) => `<figure><div class="thumb${cls ? ' ' + cls : ''}" role="img" aria-label="${n}, with the unpublished theme"><span class="tb">${mark()}Ashwell Ridge</span><span class="tbody">${body}</span></div><figcaption><span>${n}</span><a href="#preview">Open</a></figcaption></figure>`).join('')}</div>
  </section>`;
  return frame('b', 'Theme', 'Header and navigation', inner, '');
}
const page = (v, title, desc, body) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<style>
${stamp(v)}
${FONTS(v)}
${TOKENS(v)}
${CSS}
${CSS2}
.vh-lab { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
</style>
</head>
<body>
${body}
</body>
</html>
`;

module.exports = {
  studioA: () => page('a', 'Direction A: the Brand Studio, Brand assets', 'Phase 19 mockup: the Brand Studio as a customization workspace in four sections; Brand assets open (logo files, marks, color, pictures), each showing where it lands, with direction A’s preview.', studioA()),
  studioB: () => page('b', 'Direction B: the Brand Studio, Theme and the preview across the portal', 'Phase 19 mockup: the Brand Studio’s Theme section (header, type, corners, density, buttons) and the preview of every investor-facing page, in direction B.', studioB()),
  stamp, FONTS, TOKENS, CSS, CSS2, page
};
