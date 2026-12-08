// Direction A, "The Prospectus": the sponsor's photographs set large on an open, ruled page; a stone side rail.
const { icon, mark, lockup, ph, FIRM, NAV, footer } = require('./common');

const STAMP = `/* Hallmark · shape: app screen · genre: editorial · theme: custom · copy: verbatim
 * idea: "the investor's portal reads like the sponsor's own printed prospectus: its photographs large, its figures set like a statement on hairlines" · vibe: "printed prospectus, quiet, photographic, exact"
 * paper: oklch(98.8% 0.002 250) · accent: the sponsor's own colour, sample #7A2E3A · display: Brygada 1918 · body: Ysabeau Office
 * nav: a stone side rail (phone: a top bar and a bottom tab bar) · signature: the sponsor's photograph over a statement figure row · states: default, hover, focus, active, disabled, current, picture not set
 * axes: light/old-style-serif/chromatic-red · posture: restrained · imagery: sponsor photographs (labelled stand-ins until uploaded) · data: sample · contrast: pass · v2.0.0 */
/* Hallmark · pre-emit critique: P4 H4 E4 S4 R4 V5 · weakest: S, a prospectus page could carry any sponsor; the sponsor's own pictures, figures and words are what make it theirs, and every stand-in is labelled for the upload that replaces it */
/* Hallmark · dismissed 3 · the three company figures under Company overview are text figures in a ruled row with labels, not icon tiles */
/* Hallmark · answered F18 · the labelled stand-ins are deliberate: the sponsor uploads its own photographs in the Brand Studio, so the portal carries no slot script */`;

const FONTS = `
@font-face { font-family: "Brygada 1918"; font-style: normal; font-weight: 400 700; font-display: swap; src: url(../fonts/brygada-1918-latin-wght-normal.woff2) format("woff2-variations"); }
@font-face { font-family: "Brygada 1918"; font-style: italic; font-weight: 400 700; font-display: swap; src: url(../fonts/brygada-1918-latin-wght-italic.woff2) format("woff2-variations"); }
@font-face { font-family: "Ysabeau Office"; font-style: normal; font-weight: 1 1000; font-display: swap; src: url(../fonts/ysabeau-office-latin-wght-normal.woff2) format("woff2-variations"); }`;

const TOKENS = `
:root {
  color-scheme: light;
  --color-paper: oklch(98.8% 0.002 250); --color-paper-2: oklch(95.6% 0.005 250); --color-paper-3: oklch(91.5% 0.007 250);
  --color-ink: oklch(21% 0.015 255); --color-ink-2: oklch(37% 0.015 255); --color-muted: oklch(46% 0.014 255);
  --color-rule: oklch(88% 0.006 250); --color-edge: oklch(57% 0.012 250); --color-photo-line: oklch(21% 0.015 255 / 0.08);
  --color-good: oklch(46% 0.1 155); --color-warn: oklch(49% 0.11 70); --color-bad: oklch(48% 0.17 27);
  /* the sponsor's brand (sample: Ashwell Ridge), as brand.js derives it: --brand-fill, --brand-fill-ink, the accent */
  --color-brand: #7A2E3A; --color-brand-ink: oklch(99.3% 0.004 250); --color-brand-2: #B38B59; --color-brand-tint: oklch(92% 0.03 15);
  --color-focus: #7A2E3A; --mark-p: #7A2E3A; --mark-a: #B38B59; --mark-ink: oklch(99.3% 0.004 250);
  --font-display: "Brygada 1918", Georgia, serif;
  --font-body: "Ysabeau Office", "Segoe UI", system-ui, sans-serif;
  --text-xs: 0.75rem; --text-s: 0.875rem; --text-m: 1rem; --text-l: 1.5rem; --text-xl: 2.75rem; --text-xl-phone: 2rem;
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-6: 24px; --space-8: 32px; --space-12: 48px; --space-16: 64px; --space-24: 96px;
  --radius-photo: 4px; --radius-control: 8px;
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1); --dur-micro: 120ms;
  --z-sticky-nav: 300;
}
@media (prefers-color-scheme: dark) {
  :root {
    color-scheme: dark;
    --color-paper: oklch(17% 0.012 255); --color-paper-2: oklch(21% 0.012 255); --color-paper-3: oklch(26% 0.012 255);
    --color-ink: oklch(94% 0.006 250); --color-ink-2: oklch(84% 0.008 250); --color-muted: oklch(74% 0.01 250);
    --color-rule: oklch(32% 0.012 255); --color-edge: oklch(60% 0.012 250); --color-photo-line: oklch(94% 0.006 250 / 0.1);
    --color-brand: #AF7379; --color-brand-ink: oklch(17% 0.012 255); --color-focus: #AF7379; --mark-p: #AF7379; --color-brand-tint: oklch(32% 0.04 15);
  }
}`;

const BASE = `
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
html { scroll-padding-top: var(--space-16); scrollbar-color: var(--color-edge) var(--color-paper); }
body { margin: 0; background: var(--color-paper); color: var(--color-ink); font-family: var(--font-body); font-size: var(--text-m); line-height: 1.5; caret-color: var(--color-brand); -webkit-font-smoothing: antialiased; }
::selection { background: var(--color-brand-tint); color: var(--color-ink); }
:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
h1, h2, h3 { margin: 0; font-family: var(--font-display); font-weight: 500; font-synthesis: none; line-height: 1.15; overflow-wrap: break-word; min-width: 0; text-wrap: balance; }
p { margin: 0; text-wrap: pretty; }
ul, dl { margin: 0; padding: 0; list-style: none; }
dd { margin: 0; }
a { color: inherit; text-decoration-thickness: 1px; text-underline-offset: 0.18em; }
a:hover { color: var(--color-brand); }
button { font: inherit; }
svg { display: block; }
.i { width: 20px; height: 20px; flex-shrink: 0; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.num { font-variant-numeric: tabular-nums lining-nums; white-space: nowrap; }
.vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.muted { color: var(--color-muted); }
.small { font-size: var(--text-s); }
.mark { width: 40px; height: 40px; flex-shrink: 0; }
.lockup { display: flex; align-items: center; gap: var(--space-3); text-decoration: none; color: var(--color-ink); min-height: 44px; }
.lockup:hover { color: var(--color-ink); }
.wm { display: grid; line-height: 1.1; }
.wm b { font-family: var(--font-display); font-weight: 500; font-size: var(--text-l); }
.wm span { font-size: var(--text-s); color: var(--color-muted); }
/* the sponsor's photographs: labelled stand-ins until the sponsor uploads its own */
.ph { position: relative; overflow: hidden; display: grid; place-content: center; justify-items: center; gap: var(--space-1); padding: var(--space-4); background: var(--color-paper-3); color: var(--color-ink-2); border-radius: var(--radius-photo); outline: 1px solid var(--color-photo-line); outline-offset: -1px; text-align: center; font-size: var(--text-s); line-height: 1.35; }
.ph .i { width: 24px; height: 24px; }
.ph b { color: var(--color-ink); font-weight: 600; }
/* controls: eight states */
.btn { display: inline-flex; align-items: center; justify-content: center; gap: var(--space-2); min-height: 44px; padding: var(--space-2) var(--space-6); border-radius: var(--radius-control); border: 1px solid var(--color-ink); background: transparent; color: var(--color-ink); font-weight: 600; white-space: nowrap; text-decoration: none; cursor: pointer; transition: background-color var(--dur-micro) var(--ease-out), color var(--dur-micro) var(--ease-out); }
.btn:hover { background: var(--color-paper-2); color: var(--color-ink); }
.btn:active { background: var(--color-paper-3); }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-primary { background: var(--color-brand); border-color: var(--color-brand); color: var(--color-brand-ink); }
.btn-primary:hover { background: var(--color-ink); border-color: var(--color-ink); color: var(--color-paper); }
.btn-primary:active { background: var(--color-ink-2); }
.linkbtn { display: inline-flex; align-items: center; min-height: 44px; padding: var(--space-1) var(--space-2); border: 0; background: none; color: var(--color-brand); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 0.18em; cursor: pointer; white-space: nowrap; transition: color var(--dur-micro) var(--ease-out); }
.linkbtn:hover { color: var(--color-ink); }
.linkbtn:active { color: var(--color-ink-2); }
.linkbtn:disabled { opacity: 0.55; cursor: not-allowed; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; } }`;

const SHELL = `
/* the frame: a stone rail on desktop; on phones the same element is the top bar */
.app { display: grid; grid-template-columns: 264px minmax(0, 1fr); min-height: 100dvh; }
.frame { position: sticky; top: 0; z-index: var(--z-sticky-nav); height: 100dvh; display: flex; flex-direction: column; gap: var(--space-6); padding: var(--space-8) var(--space-6); background: var(--color-paper-2); border-right: 1px solid var(--color-rule); }
.help-entry { display: flex; align-items: center; gap: var(--space-2); width: 100%; min-height: 44px; padding: var(--space-2) var(--space-3); border: 1px solid var(--color-edge); border-radius: var(--radius-control); background: var(--color-paper); color: var(--color-muted); text-align: left; cursor: pointer; transition: color var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out); }
.help-entry span { font-family: var(--font-display); font-style: italic; }
.help-entry:hover { color: var(--color-ink); border-color: var(--color-ink-2); }
.help-entry:active { background: var(--color-paper-2); }
.nav { display: grid; gap: var(--space-1); }
.nav a { display: flex; align-items: center; min-height: 44px; padding: var(--space-2) var(--space-3); border-radius: var(--radius-control); color: var(--color-ink-2); text-decoration: none; transition: background-color var(--dur-micro) var(--ease-out), color var(--dur-micro) var(--ease-out); }
.nav a:hover { background: var(--color-paper); color: var(--color-ink); }
.nav a:active { background: var(--color-paper-3); }
.nav a[aria-current="page"] { background: var(--color-paper); color: var(--color-ink); font-weight: 600; }
.nav a[aria-current="page"] span { text-decoration: underline; text-decoration-color: var(--color-brand); text-decoration-thickness: 2px; text-underline-offset: 0.25em; }
.who { margin-top: auto; display: grid; gap: var(--space-1); padding-top: var(--space-4); border-top: 1px solid var(--color-rule); font-size: var(--text-s); }
.who b { font-size: var(--text-m); }
.who a { justify-self: start; min-height: 44px; display: inline-flex; align-items: center; }
.main { min-width: 0; padding: var(--space-12) var(--space-16) var(--space-24); }
.wrap { max-width: 1040px; margin-inline: auto; display: grid; gap: var(--space-16); }
.tabbar { display: none; }
.foot { display: grid; gap: var(--space-3); padding-top: var(--space-8); border-top: 1px solid var(--color-rule); font-size: var(--text-s); color: var(--color-ink-2); }
.foot-row { display: flex; flex-wrap: wrap; gap: var(--space-1) var(--space-6); }
.foot-disc { max-width: 72ch; }
.foot-legal { color: var(--color-muted); }
@media (max-width: 56.25rem) {
  .app { grid-template-columns: minmax(0, 1fr); }
  .frame { height: auto; flex-direction: row; align-items: center; justify-content: space-between; gap: var(--space-2); padding: var(--space-2) var(--space-4); border-right: 0; border-bottom: 1px solid var(--color-rule); background: var(--color-paper); }
  .frame .nav, .frame .who { display: none; }
  .frame .wm span { display: none; }
  .frame .mark { width: 32px; height: 32px; }
  .frame .help-entry { width: 44px; justify-content: center; padding: 0; border-color: var(--color-rule); }
  .frame .help-entry span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .main { padding: 0 0 calc(var(--space-24) + env(safe-area-inset-bottom)); }
  .wrap { gap: var(--space-12); }
  html { scroll-padding-bottom: calc(80px + env(safe-area-inset-bottom)); }
  .pad { padding-inline: var(--space-4); }
  .tabbar { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); position: fixed; left: 0; right: 0; bottom: 0; z-index: var(--z-sticky-nav); padding: var(--space-1) var(--space-2) calc(var(--space-1) + env(safe-area-inset-bottom)); background: var(--color-paper); border-top: 1px solid var(--color-rule); }
  .tabbar a, .tabbar button { display: grid; justify-items: center; align-content: center; gap: var(--space-1); min-height: 56px; padding: var(--space-1) 0; border: 0; background: none; color: var(--color-muted); font-size: var(--text-xs); text-decoration: none; cursor: pointer; transition: color var(--dur-micro) var(--ease-out); }
  .tabbar a:hover, .tabbar button:hover { color: var(--color-ink); }
  .tabbar a:active, .tabbar button:active { color: var(--color-ink-2); }
  .tabbar [aria-current="page"] { color: var(--color-ink); font-weight: 600; }
  .tabbar [aria-current="page"] .i { color: var(--color-brand); }
}`;

const shell = (active, inner, nav) => { nav = nav || NAV; return `<div class="app">
  <header class="frame">
    ${lockup()}
    <button class="help-entry" type="button" aria-haspopup="dialog">${icon('search')}<span>Ask me anything</span></button>
    <nav class="nav" aria-label="Investor Portal">${nav.map(([k, l]) => `<a href="#${k}"${k === active ? ' aria-current="page"' : ''}><span>${l}</span></a>`).join('')}</nav>
    <div class="who"><b>Jordan Davis</b><span class="muted">Davis Family Trust</span><a href="#sign-in">Sign out</a></div>
  </header>
  <main class="main" id="main">${inner}</main>
  <nav class="tabbar" aria-label="Investor Portal">${NAV.slice(0, 4).map(([k, l, ic]) => `<a href="#${k}"${k === active ? ' aria-current="page"' : ''}>${icon(ic)}<span>${l}</span></a>`).join('')}<button type="button" aria-expanded="false">${icon('menu')}<span>Menu</span></button></nav>
</div>`; };

const HOME_CSS = `
.cover { aspect-ratio: 21 / 9; }
.welcome { display: grid; gap: var(--space-2); margin-top: var(--space-4); }
.fill { justify-self: start; padding: var(--space-1) var(--space-2); border: 1px dashed var(--color-edge); border-radius: var(--radius-control); color: var(--color-muted); font-size: var(--text-s); }
.acct { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: var(--space-4) var(--space-6); }
.acct h1 { font-size: var(--text-xl); }
.meta { display: flex; flex-wrap: wrap; gap: var(--space-1) var(--space-3); margin-top: var(--space-2); color: var(--color-muted); font-size: var(--text-s); }
.meta li + li { padding-left: var(--space-3); border-left: 1px solid var(--color-rule); }
.asof { font-family: var(--font-display); font-style: italic; color: var(--color-ink-2); }
.notice { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: var(--space-2) var(--space-6); padding-block: var(--space-3); border-block: 1px solid var(--color-rule); }
.notice time { display: block; font-size: var(--text-s); color: var(--color-muted); }
.notice strong { font-family: var(--font-display); font-weight: 500; }
.acts { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.sec-h { display: flex; justify-content: space-between; align-items: baseline; gap: var(--space-4); padding-bottom: var(--space-3); margin-bottom: var(--space-6); border-bottom: 1px solid var(--color-ink); }
.sec-h h2 { font-size: var(--text-l); }
.sec-h a { font-size: var(--text-s); color: var(--color-brand); white-space: nowrap; }
.figs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); container-type: inline-size; --fig-cqi: 4.2cqi; }
.figs > div { display: flex; flex-direction: column; gap: var(--space-1); padding: 0 var(--space-6); border-left: 1px solid var(--color-rule); }
.figs > div:first-child { padding-left: 0; border-left: 0; }
.figs > div:last-child { padding-right: 0; }
.figs .fig { order: -1; font-family: var(--font-display); font-size: min(var(--text-xl), var(--fig-cqi)); line-height: 1.1; font-variant-numeric: tabular-nums lining-nums; white-space: nowrap; }
.figs dt { font-weight: 600; font-size: var(--text-s); }
.figs .note { font-size: var(--text-s); color: var(--color-muted); }
.ladder { display: grid; gap: var(--space-4); margin-top: var(--space-8); }
.lad-lab { display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--space-1) var(--space-4); margin-bottom: var(--space-2); font-size: var(--text-s); color: var(--color-ink-2); }
.lad-lab span { display: inline-flex; align-items: center; gap: var(--space-2); }
.sw { width: 12px; height: 12px; flex-shrink: 0; background: var(--color-brand); }
.sw.two { background: var(--color-brand-2); }
.sw.three { background: repeating-linear-gradient(135deg, var(--color-brand) 0 2px, transparent 2px 5px); outline: 1px solid var(--color-brand); outline-offset: -1px; }
.track { position: relative; height: 8px; background: var(--color-paper-2); }
.track i { position: absolute; top: 0; bottom: 0; background: var(--color-brand); }
.track i.two { background: var(--color-brand-2); }
.track i.three { background: repeating-linear-gradient(135deg, var(--color-brand) 0 2px, transparent 2px 5px); }
.track b { position: absolute; top: -4px; bottom: -4px; width: 3px; background: var(--color-ink); }
.total { margin-top: var(--space-6); font-family: var(--font-display); font-style: italic; color: var(--color-ink-2); }
.total strong { font-style: normal; color: var(--color-ink); font-weight: 600; }
.inv li { display: grid; grid-template-columns: 184px minmax(0, 1fr) 208px; gap: var(--space-6); padding: var(--space-6) 0; border-top: 1px solid var(--color-rule); align-items: start; }
.inv li:first-child { padding-top: 0; border-top: 0; }
.inv .ph { aspect-ratio: 3 / 2; padding: var(--space-2); font-size: var(--text-xs); }
.inv h3 { font-size: var(--text-l); }
.inv h3 a { text-decoration: none; }
.inv h3 a:hover { text-decoration: underline; }
.trio { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-4); margin-top: var(--space-4); }
.trio div { display: flex; flex-direction: column; }
.trio dt { font-size: var(--text-s); color: var(--color-muted); }
.trio dd { order: 1; font-variant-numeric: tabular-nums lining-nums; white-space: nowrap; font-weight: 600; }
.exit { display: grid; gap: var(--space-2); font-size: var(--text-s); color: var(--color-ink-2); }
.exit .lab { color: var(--color-muted); }
.hold { position: relative; height: 4px; background: var(--color-paper-3); }
.hold i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--color-brand); }
.hold b { position: absolute; top: -3px; bottom: -3px; width: 2px; background: var(--color-ink); }
.two-col { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: var(--space-12); align-items: start; }
.stack { display: grid; gap: var(--space-12); }
.list > li { padding: var(--space-4) 0; border-top: 1px solid var(--color-rule); }
.list > li:first-child { padding-top: 0; border-top: 0; }
.list a.t { display: inline-flex; align-items: center; min-height: 24px; font-family: var(--font-display); font-weight: 500; }
.sec-h a, .contact a, .foot a { display: inline-flex; align-items: center; min-height: 24px; }
.list .meta { margin-top: var(--space-1); }
.post { display: grid; grid-template-columns: 160px minmax(0, 1fr); gap: var(--space-4); align-items: start; }
.post .ph { aspect-ratio: 16 / 9; padding: var(--space-2); font-size: var(--text-xs); }
.ov p { color: var(--color-ink-2); max-width: 65ch; }
.ov dl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-4); margin: var(--space-6) 0; padding: var(--space-4) 0; border-block: 1px solid var(--color-rule); }
.ov dl div { display: flex; flex-direction: column; }
.ov dd { order: -1; font-family: var(--font-display); font-size: var(--text-l); font-variant-numeric: tabular-nums lining-nums; }
.ov dt { font-size: var(--text-s); color: var(--color-muted); }
.contact { display: grid; gap: var(--space-1); font-size: var(--text-s); }
.contact b { font-size: var(--text-m); }
.more { display: inline-flex; align-items: center; gap: var(--space-1); min-height: 44px; margin-top: var(--space-2); color: var(--color-brand); font-weight: 600; }
@media (max-width: 56.25rem) {
  .cover { aspect-ratio: 4 / 3; border-radius: 0; }
  .acct h1 { font-size: var(--text-xl-phone); }
  .figs { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: var(--space-6); }
  .figs > div { padding: 0 var(--space-4); }
  .figs > div:nth-child(odd) { padding-left: 0; border-left: 0; }
  .figs > div:nth-child(even) { padding-right: 0; }
  .figs { --fig-cqi: 7.4cqi; }
  .sec-h a, .contact a, .foot a, .list a.t { min-height: 44px; }
  .inv li { grid-template-columns: 88px minmax(0, 1fr); gap: var(--space-4); }
  .inv .ph { aspect-ratio: 1; }
  .inv .ph span { display: none; }
  .inv h3 { font-size: var(--text-m); font-weight: 600; }
  .inv h3 a { display: inline-flex; align-items: center; min-height: 44px; }
  .trio, .exit { grid-column: 1 / -1; }
  .trio { grid-template-columns: minmax(0, 1fr); gap: 0; margin-top: 0; }
  .trio div { flex-direction: row; justify-content: space-between; gap: var(--space-4); padding: var(--space-2) 0; border-bottom: 1px dotted var(--color-rule); }
  .trio dd { order: 0; }
  .two-col { grid-template-columns: minmax(0, 1fr); }
  .post { grid-template-columns: 112px minmax(0, 1fr); }
}`;

const page = (title, desc, css, body) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${desc}">
<style>
${STAMP}
${FONTS}
${TOKENS}
${BASE}
${css}
</style>
</head>
<body>
${body}
</body>
</html>
`;

function home() {
  const inner = `<div class="wrap">
  <div>
    ${ph('Sponsor photo 21:9', 'Home cover picture, cropped around its focal point', { cls: 'cover', slot: 'home-cover', alt: 'The sponsor’s home cover picture' })}
    <div class="welcome pad"><span class="fill">Welcome message, in the sponsor’s words (optional)</span></div>
  </div>
  <div class="pad">
    <div class="acct">
      <div><h1>Davis Family Trust</h1><ul class="meta"><li>Account ARR-1001</li><li>Trust</li></ul></div>
      <p class="asof">As of December 7, 2026</p>
    </div>
  </div>
  <div class="notice pad"><div><time datetime="2026-11-03">Nov 3, 2026</time><strong>New documents are available in your Investor Portal</strong></div><div class="acts"><button class="linkbtn" type="button">View documents</button><button class="linkbtn" type="button">Dismiss</button></div></div>
  <section class="pad" aria-labelledby="h-pf">
    <div class="sec-h"><h2 id="h-pf">Portfolio</h2><a href="#investments">View investments</a></div>
    <dl class="figs">
      <div><dt>Contributed</dt><dd class="fig">$425,000</dd><dd class="note">100% of commitment</dd></div>
      <div><dt>Commitment</dt><dd class="fig">$425,000</dd><dd class="note">2 active investments</dd></div>
      <div><dt>Distributed</dt><dd class="fig">$206,750</dd><dd class="note">$17,531.25 in 2026</dd></div>
      <div><dt>Current value</dt><dd class="fig">$358,495</dd><dd class="note">Unaudited, Nov 30, 2026</dd></div>
    </dl>
    <div class="ladder" role="img" aria-label="$425,000 contributed of $425,000 committed. $206,750 distributed, and holdings valued at $358,495.">
      <div><div class="lad-lab"><span><i class="sw"></i>Contributed <b class="num">$425,000</b></span><span>Commitment <b class="num">$425,000</b></span></div>
        <div class="track"><i style="left:0;width:75.2%"></i><b style="left:75.2%"></b></div></div>
      <div><div class="lad-lab"><span><i class="sw two"></i>Distributed <b class="num">$206,750</b></span><span><i class="sw three"></i>Current value <b class="num">$358,495</b></span></div>
        <div class="track"><i class="two" style="left:0;width:36.6%"></i><i class="three" style="left:36.6%;width:63.4%"></i><b style="left:75.2%"></b></div></div>
    </div>
    <p class="total">Total value <strong class="num">$565,245</strong>, <strong class="num">1.33x</strong> the amount contributed.</p>
  </section>
  <section class="pad" aria-labelledby="h-inv">
    <div class="sec-h"><h2 id="h-inv">Investments</h2><a href="#investments">All investments</a></div>
    <ul class="inv">
      <li>${ph('Sponsor photo 3:2', 'Offering cover picture', { slot: 'cover-cedar-row', alt: 'The Residences at Cedar Row' })}
        <div><h3><a href="#investment-ar-cedar-row">The Residences at Cedar Row</a></h3><p class="muted small">Real estate syndication</p>
          <dl class="trio"><div><dt>Invested</dt><dd>$100,000</dd></div><div><dt>Distributions</dt><dd>$25,500.00</dd></div><div><dt>Value</dt><dd>$107,403.67</dd></div></dl></div>
        <div class="exit"><span class="lab">Time to exit</span><div class="hold" role="img" aria-label="Holding period 90% elapsed"><i style="width:90%"></i><b style="left:83%"></b></div><span>Exit window opens in 6 months</span></div></li>
      <li>${ph('Sponsor photo 3:2', 'Offering cover picture', { slot: 'cover-mob-dst', alt: 'Ashwell Ridge Medical Office DST' })}
        <div><h3><a href="#investment-ar-mob-dst">Ashwell Ridge Medical Office DST</a></h3><p class="muted small">Delaware Statutory Trust</p>
          <dl class="trio"><div><dt>Invested</dt><dd>$250,000</dd></div><div><dt>Distributions</dt><dd>$48,125.00</dd></div><div><dt>Value</dt><dd>$251,091.66</dd></div></dl></div>
        <div class="exit"><span class="lab">Time to exit</span><div class="hold" role="img" aria-label="Holding period 52% elapsed"><i style="width:52%"></i><b style="left:70%"></b></div><span>Exit window opens in 3 years, 2 months</span></div></li>
    </ul>
  </section>
  <div class="two-col pad">
    <section aria-labelledby="h-up">
      <div class="sec-h"><h2 id="h-up">Latest updates</h2><a href="#updates">All updates</a></div>
      <ul class="list">
        <li><a class="t" href="#updates">New documents are available in your Investor Portal</a><ul class="meta"><li>Nov 3, 2026</li><li>Documents</li></ul></li>
        <li class="post">${ph('Photo 16:9', 'Update picture', { slot: 'update-cedar-row', alt: 'Picture on the Cedar Row update' })}<div><a class="t" href="#updates">The Residences at Cedar Row</a><ul class="meta"><li>Investment update</li></ul></div></li>
        <li><a class="t" href="#updates">Ashwell Ridge Medical Office DST</a><ul class="meta"><li>Investment update</li></ul></li>
        <li><a class="t" href="#updates">Larch Commons Apartments, LLC</a><ul class="meta"><li>Investment update</li></ul></li>
      </ul>
    </section>
    <div class="stack">
      <section class="ov" aria-labelledby="h-ov">
        <div class="sec-h"><h2 id="h-ov">Company overview</h2></div>
        <p>${FIRM.about}</p>
        <dl>${FIRM.metrics.map(([v, l]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <div class="contact"><b>${FIRM.support[0]}</b><span>${FIRM.support[1]}</span><a href="#">${FIRM.support[2]}</a><span>${FIRM.support[3]}</span></div>
        <a class="more" href="#about">About Ashwell Ridge${icon('chev')}</a>
      </section>
      <section aria-labelledby="h-docs">
        <div class="sec-h"><h2 id="h-docs">Recent documents</h2><a href="#documents">All documents</a></div>
        <ul class="list">
          <li><a class="t" href="#documents">Q3 2026 Investor Update</a><ul class="meta"><li>Nov 3, 2026</li><li>Reports</li><li>The Residences at Cedar Row</li></ul></li>
          <li><a class="t" href="#documents">Q3 2026 Investor Update</a><ul class="meta"><li>Nov 3, 2026</li><li>Reports</li><li>Ashwell Ridge Medical Office DST</li></ul></li>
          <li><a class="t" href="#documents">Capital Account Statement, Q3 2026</a><ul class="meta"><li>Oct 15, 2026</li><li>Statements</li><li>All investments</li></ul></li>
        </ul>
      </section>
    </div>
  </div>
  <div class="pad">${footer('foot')}</div>
</div>`;
  return page('Direction A, the Prospectus: investor Home', 'Phase 19 mockup, direction A: the investor Home for the sample sponsor Ashwell Ridge, sample data only.', SHELL + HOME_CSS, shell('overview', inner));
}

const INV_CSS = `
.crumb { display: inline-flex; align-items: center; gap: var(--space-1); min-height: 44px; color: var(--color-ink-2); }
.crumb .i { width: 16px; height: 16px; }
.head h1 { font-size: var(--text-xl); }
.gallery { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); grid-template-rows: repeat(2, minmax(0, 1fr)); gap: var(--space-2); aspect-ratio: 2 / 1; }
.gallery .ph:first-child { grid-row: 1 / 3; }
.gal-foot { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: var(--space-2) var(--space-6); margin-top: var(--space-3); }
.gal-foot p { font-size: var(--text-s); color: var(--color-muted); }
.strip { display: none; }
.timeline { display: grid; gap: var(--space-2); margin-top: var(--space-8); font-size: var(--text-s); color: var(--color-ink-2); }
.timeline .ends { display: flex; justify-content: space-between; gap: var(--space-4); }
.timeline p { font-size: var(--text-m); color: var(--color-ink); }
.ledger { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums lining-nums; }
.ledger th, .ledger td { padding: var(--space-2) 0; border-bottom: 1px dotted var(--color-rule); text-align: left; font-weight: 400; }
.ledger td { text-align: right; white-space: nowrap; }
.ledger tr.sum th, .ledger tr.sum td { font-weight: 600; border-top: 1px solid var(--color-ink); border-bottom: 3px double var(--color-ink); }
.capfigs { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-4); margin-bottom: var(--space-6); }
.capfigs div { display: flex; flex-direction: column; }
.capfigs dd.v { order: -1; font-family: var(--font-display); font-size: var(--text-l); font-variant-numeric: tabular-nums lining-nums; }
.capfigs dt { font-weight: 600; font-size: var(--text-s); }
.capfigs dd.n { font-size: var(--text-s); color: var(--color-muted); }
.terms div { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); gap: var(--space-4); padding: var(--space-3) 0; border-top: 1px solid var(--color-rule); }
.terms div:first-child { border-top: 0; padding-top: 0; }
.terms dt { color: var(--color-muted); }
.update p { margin-top: var(--space-4); }
.team { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-6); }
.team .ph { aspect-ratio: 4 / 5; }
.team li { display: grid; gap: var(--space-2); }
.team .fill { font-size: var(--text-s); }
.dist { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums lining-nums; }
.dist th, .dist td { padding: var(--space-3) var(--space-4) var(--space-3) 0; border-bottom: 1px dotted var(--color-rule); text-align: left; }
.dist thead th { font-weight: 600; font-size: var(--text-s); border-bottom: 1px solid var(--color-ink); }
.dist .r { text-align: right; padding-right: 0; }
.ok { color: var(--color-good); font-weight: 600; }
@media (max-width: 56.25rem) {
  .head h1 { font-size: var(--text-xl-phone); }
  .gallery { display: none; }
  .strip { display: grid; grid-auto-flow: column; grid-auto-columns: 86%; gap: var(--space-2); overflow-x: auto; scroll-snap-type: x mandatory; padding-inline: var(--space-4); scrollbar-width: none; }
  .strip .ph { aspect-ratio: 4 / 3; scroll-snap-align: center; }
  .gal-foot { padding-inline: var(--space-4); }
  .capfigs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .team { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); }
  .dist thead { display: none; }
  .dist tr { display: grid; grid-template-columns: minmax(0, 1fr) auto; padding: var(--space-2) 0; border-bottom: 1px dotted var(--color-rule); }
  .dist td, .dist th { padding: 0; border: 0; }
}`;

function investment() {
  const inner = `<div class="wrap">
  <div class="head pad">
    <a class="crumb" href="#investments">${icon('back')}Investments</a>
    <h1>The Residences at Cedar Row</h1>
    <ul class="meta"><li>Real estate syndication</li><li>288-unit multifamily community, Raleigh, NC</li></ul>
  </div>
  <section aria-label="Pictures of The Residences at Cedar Row">
    <div class="gallery">
      ${ph('Sponsor photo 16:9', 'Offering cover picture', { slot: 'cedar-1' })}
      ${ph('Sponsor photo 3:2', 'Gallery picture 2', { slot: 'cedar-2' })}
      ${ph('Sponsor photo 3:2', 'Gallery picture 3', { slot: 'cedar-3' })}
    </div>
    <div class="strip" tabindex="0" aria-label="Pictures, swipe for more">
      ${ph('Sponsor photo 4:3', 'Offering cover picture', { slot: 'cedar-1m' })}
      ${ph('Sponsor photo 4:3', 'Gallery picture 2', { slot: 'cedar-2m' })}
      ${ph('Sponsor photo 4:3', 'Gallery picture 3', { slot: 'cedar-3m' })}
    </div>
    <div class="gal-foot"><p>Caption, in the sponsor’s words</p><button class="btn" type="button">${icon('image')}View all 9 photos</button></div>
  </section>
  <section class="pad" aria-labelledby="h-you">
    <div class="sec-h"><h2 id="h-you">Your investment</h2></div>
    <dl class="figs" style="--fig-cqi: 3.6cqi">
      <div><dt>Your investment</dt><dd class="fig">$100,000</dd><dd class="note">Funded Jun 15, 2022</dd></div>
      <div><dt>Distributions received</dt><dd class="fig">$25,500.00</dd><dd class="note">51 payments</dd></div>
      <div><dt>Distributions</dt><dd class="fig">Monthly</dd><dd class="note">Next Dec 15, 2026</dd><dd class="note">6.0% annualized</dd></div>
      <div><dt>Projected exit</dt><dd class="fig">2027–2029</dd><dd class="note">Year 5 since closing</dd></div>
    </dl>
    <div class="timeline"><span class="lab">Time to exit</span>
      <div class="hold" role="img" aria-label="Holding period 90% elapsed"><i style="width:90%"></i><b style="left:83%"></b></div>
      <div class="ends"><span>Closed Jun 15, 2022</span><span>Exit window Jun 2027 – Jun 2029</span></div>
      <p>Exit window opens in 6 months. Five-to-seven-year business plan. Timing depends on market conditions.</p></div>
  </section>
  <div class="two-col pad">
    <section aria-labelledby="h-cap">
      <div class="sec-h"><h2 id="h-cap">Your capital account</h2><span class="muted small">As of Nov 30, 2026</span></div>
      <dl class="capfigs">
        <div><dt>Capital account</dt><dd class="v">$107,403.67</dd><dd class="n">Your share of the fund’s net assets</dd></div>
        <div><dt>Net IRR</dt><dd class="v">7.3%</dd><dd class="n">Since you invested, after fees and carry</dd></div>
        <div><dt>Total value</dt><dd class="v">$132,903.67</dd><dd class="n">1.33x your contributions</dd></div>
      </dl>
      <table class="ledger"><tbody>
        <tr><th scope="row">Contributions</th><td>$100,000.00</td></tr>
        <tr><th scope="row">Distributions</th><td>−$25,500.00</td></tr>
        <tr><th scope="row">Investment income</th><td>$28,979.13</td></tr>
        <tr><th scope="row">Realized and unrealized gains (losses)</th><td>$11,342.08</td></tr>
        <tr><th scope="row">Management fees</th><td>−$6,750.00</td></tr>
        <tr><th scope="row">Carried interest</th><td>−$667.54</td></tr>
        <tr class="sum"><th scope="row">Capital account</th><td>$107,403.67</td></tr>
      </tbody></table>
      <p class="muted small" style="margin-top:var(--space-3)">Values are unaudited estimates based on the latest valuation. Your quarterly capital account statement is in Documents.</p>
    </section>
    <div class="stack">
      <section aria-labelledby="h-terms"><div class="sec-h"><h2 id="h-terms">Key terms</h2></div>
        <dl class="terms"><div><dt>Property</dt><dd>288 units, built 2004</dd></div><div><dt>Location</dt><dd>Raleigh, North Carolina</dd></div><div><dt>Preferred return</dt><dd>7.0% cumulative</dd></div><div><dt>Target hold</dt><dd>5–7 years</dd></div></dl></section>
      <section class="update" aria-labelledby="h-upd"><div class="sec-h"><h2 id="h-upd">Latest update</h2></div>
        ${ph('Photo 16:9', 'Update picture (optional)', { slot: 'update-pic', style: 'aspect-ratio:16/9' })}
        <p>Renovations are complete on 212 of 288 units. Occupancy was 95.1% at the end of September.</p><p class="muted small">Ashwell Ridge</p></section>
    </div>
  </div>
  <section class="pad" aria-labelledby="h-team">
    <div class="sec-h"><h2 id="h-team">Team</h2><a href="#about">About Ashwell Ridge</a></div>
    <ul class="team">${[1, 2, 3, 4].map((n) => `<li>${ph('Portrait 4:5', 'Team photo ' + n, { slot: 'team-' + n })}<span class="fill">Name and title, as the sponsor enters them</span></li>`).join('')}</ul>
  </section>
  <section class="pad" aria-labelledby="h-dist">
    <div class="sec-h"><h2 id="h-dist">Distributions from this investment</h2><a href="#distributions">Show all 51</a></div>
    <table class="dist"><thead><tr><th scope="col">Payment date</th><th scope="col">Type</th><th scope="col" class="r">Amount</th><th scope="col" class="r">Status</th></tr></thead><tbody>
      ${['Nov 16, 2026', 'Oct 15, 2026', 'Sep 15, 2026', 'Aug 17, 2026'].map((d) => `<tr><th scope="row">${d}</th><td>Income</td><td class="r">$500.00</td><td class="r"><span class="ok">Paid</span></td></tr>`).join('')}
    </tbody></table>
  </section>
  <div class="pad">${footer('foot')}</div>
</div>`;
  return page('Direction A, the Prospectus: The Residences at Cedar Row', 'Phase 19 mockup, direction A: one investment with its gallery and team, sample data only.', SHELL + HOME_CSS + INV_CSS, shell('investments', inner));
}

const SIGN_CSS = `
.si { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); min-height: 100dvh; }
.si-pic { min-height: 100dvh; border-radius: 0; position: sticky; top: 0; }
.si-side { display: flex; flex-direction: column; gap: var(--space-8); padding: var(--space-12) var(--space-16); }
.si-form { display: grid; gap: var(--space-6); max-width: 400px; }
.si-form h1 { font-size: var(--text-xl); }
.si-form .lead { color: var(--color-ink-2); }
.demo { font-size: var(--text-s); color: var(--color-muted); }
.field { display: grid; gap: var(--space-1); }
.field label { font-weight: 600; font-size: var(--text-s); color: var(--color-ink-2); }
.field input { min-height: 44px; padding: var(--space-2) var(--space-3); border: 1px solid var(--color-edge); border-radius: var(--radius-control); background: var(--color-paper); color: var(--color-ink); font: inherit; font-size: var(--text-m); }
.field input:hover { border-color: var(--color-ink-2); }
.field input:focus-visible { outline: 2px solid var(--color-focus); outline-offset: -2px; }
.field input:disabled { opacity: 0.55; cursor: not-allowed; }
.si-form .btn-primary { width: 100%; min-height: 48px; }
.si-links { display: grid; gap: var(--space-1); }
.si-links a { min-height: 44px; display: inline-flex; align-items: center; justify-self: start; }
.help { display: grid; gap: var(--space-1); padding-top: var(--space-6); border-top: 1px solid var(--color-rule); font-size: var(--text-s); max-width: 400px; }
.help a { display: inline-flex; align-items: center; min-height: 44px; justify-self: start; }
.help h2 { font-size: var(--text-m); font-family: var(--font-body); font-weight: 600; }
.si-foot { margin-top: auto; font-size: var(--text-xs); color: var(--color-muted); display: grid; gap: var(--space-2); max-width: 480px; }
@media (max-width: 56.25rem) {
  .si { grid-template-columns: minmax(0, 1fr); }
  .si-pic { min-height: 0; aspect-ratio: 3 / 2; position: static; }
  .si-side { padding: var(--space-6) var(--space-4) var(--space-12); gap: var(--space-6); }
  .si-form h1 { font-size: var(--text-xl-phone); }
}`;

function signin() {
  const body = `<div class="si">
  ${ph('Sponsor photo 4:5', 'Sign-in picture, cropped around its focal point (phones: 3:2)', { cls: 'si-pic', slot: 'signin', alt: 'The sponsor’s sign-in picture' })}
  <main class="si-side" id="main">
    ${lockup()}
    <form class="si-form" action="#" onsubmit="return false">
      <div><h1>${FIRM.signin[0]}</h1><p class="lead">${FIRM.signin[1]}</p></div>
      <p class="demo">Demo: sample investors sign in with any password here; a live portal checks it on its server.</p>
      <div class="field"><label for="em">Email</label><input id="em" name="email" type="email" autocomplete="username"></div>
      <div class="field"><label for="pw">Password</label><input id="pw" name="password" type="password" autocomplete="current-password"></div>
      <button class="btn btn-primary" type="submit">Sign in</button>
      <div class="si-links"><a href="#reset">Forgot your password?</a><a href="#activate">First time here? Activate your account</a></div>
    </form>
    <section class="help" aria-labelledby="h-help"><h2 id="h-help">Need help signing in?</h2>${FIRM.support.map((s, i) => (i === 2 ? `<a href="#">${s}</a>` : `<span>${s}</span>`)).join('')}</section>
    <div class="si-foot"><p>${FIRM.disclaimer}</p><p>© 2026 ${FIRM.legal}</p></div>
  </main>
</div>`;
  return page('Direction A, the Prospectus: sign-in', 'Phase 19 mockup, direction A: the investor sign-in page with the sponsor’s sign-in picture.', SIGN_CSS + `.lockup .mark { width: 48px; height: 48px; }`, body);
}

module.exports = { home, investment, signin, STAMP_A: STAMP, FONTS_A: FONTS, TOKENS, BASE, SHELL, HOME_CSS, INV_CSS, page, shell };
