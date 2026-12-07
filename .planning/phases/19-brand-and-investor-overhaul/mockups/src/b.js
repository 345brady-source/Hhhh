// Direction B, "The Private Bank": a graphite band carries the sponsor and the account's total value; framed plates
// below, each investment a plate led by its photograph; a slideshow gallery.
const { icon, mark, lockup, ph, FIRM, NAV, footer } = require('./common');

const STAMP = `/* Hallmark · shape: app screen · genre: modern-minimal · theme: custom · copy: verbatim
 * idea: "a private bank's client app: a quiet graphite band holds the sponsor and the account's worth; every holding below is a framed plate led by its photograph" · vibe: "private bank, evening, framed, composed"
 * paper: oklch(96.4% 0.006 80) · accent: the sponsor's own colour, sample #7A2E3A · display: Bona Nova · body: Hanken Grotesk
 * nav: a graphite band with the tabs in it (phone: the band and a tab strip that scrolls in its own box) · signature: the total value set large on the band beside the sponsor's photograph · states: default, hover, focus, active, disabled, current, picture not set
 * axes: light/old-style-serif/chromatic-red · posture: committed (the graphite band is a declared surface) · imagery: sponsor photographs (labelled stand-ins until uploaded) · data: sample · contrast: pass · v2.0.0 */
/* Hallmark · pre-emit critique: P4 H5 E4 S4 R4 V5 · weakest: S, a dark band over plates is a known banking shape; the sponsor's photograph beside its investor's own total and the plates led by the sponsor's own buildings make it this sponsor's */
/* Hallmark · dismissed 3 · the three company figures under Company overview are text figures in a ruled row with labels, not icon tiles */
/* Hallmark · answered F18 · the labelled stand-ins are deliberate: the sponsor uploads its own photographs in the Brand Studio, so the portal carries no slot script */`;

const FONTS = `
@font-face { font-family: "Bona Nova"; font-style: normal; font-weight: 400; font-display: swap; src: url(../fonts/bona-nova-latin-400-normal.woff2) format("woff2"); }
@font-face { font-family: "Bona Nova"; font-style: italic; font-weight: 400; font-display: swap; src: url(../fonts/bona-nova-latin-400-italic.woff2) format("woff2"); }
@font-face { font-family: "Hanken Grotesk"; font-style: normal; font-weight: 400; font-display: swap; src: url(../fonts/hanken-grotesk-latin-400-normal.woff2) format("woff2"); }
@font-face { font-family: "Hanken Grotesk"; font-style: normal; font-weight: 600; font-display: swap; src: url(../fonts/hanken-grotesk-latin-600-normal.woff2) format("woff2"); }`;

const TOKENS = `
:root {
  color-scheme: light;
  --color-paper: oklch(96.4% 0.006 80); --color-plate: oklch(99.3% 0.003 80); --color-paper-3: oklch(90.5% 0.008 80);
  --color-ink: oklch(21% 0.012 60); --color-ink-2: oklch(36% 0.012 60); --color-muted: oklch(46% 0.012 60);
  --color-rule: oklch(87% 0.008 80); --color-edge: oklch(57% 0.012 70); --color-photo-line: oklch(21% 0.012 60 / 0.08);
  /* the band (the frame): graphite; with the "Brand colour" header style it takes the sponsor's hue deepened (L 0.25, C up to 0.07) */
  --color-band: oklch(23% 0.01 60); --color-band-2: oklch(30% 0.01 60); --color-band-rule: oklch(36% 0.01 60);
  --color-on-band: oklch(96% 0.006 80); --color-on-band-2: oklch(83% 0.01 80); --color-band-photo: oklch(34% 0.01 60);
  --color-good: oklch(46% 0.1 155); --color-warn: oklch(49% 0.11 70); --color-bad: oklch(48% 0.17 27);
  /* the sponsor's brand (sample: Ashwell Ridge) as brand.js derives it; on the band the mark and markers use the dark-mode step */
  --color-brand: #7A2E3A; --color-brand-ink: oklch(99.3% 0.004 80); --color-brand-2: #B38B59; --color-brand-on-band: #C48A90; --color-brand-tint: oklch(92% 0.03 15);
  --color-focus: #7A2E3A; --color-focus-band: #C48A90;
  --mark-p: #7A2E3A; --mark-a: #B38B59; --mark-ink: oklch(99.3% 0.004 80);
  --font-display: "Bona Nova", Georgia, serif;
  --font-body: "Hanken Grotesk", "Segoe UI", system-ui, sans-serif;
  --text-xs: 0.75rem; --text-s: 0.875rem; --text-m: 1rem; --text-l: 1.5rem; --text-xl: 3.5rem; --text-xl-phone: 2.5rem;
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-6: 24px; --space-8: 32px; --space-12: 48px; --space-16: 64px; --space-24: 96px;
  --radius-panel: 6px; --radius-control: 6px; --radius-photo: 4px;
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1); --dur-micro: 120ms;
  --z-sticky-nav: 300;
}
@media (prefers-color-scheme: dark) {
  :root {
    color-scheme: dark;
    --color-paper: oklch(17% 0.008 60); --color-plate: oklch(21% 0.008 60); --color-paper-3: oklch(27% 0.008 60);
    --color-ink: oklch(94% 0.006 80); --color-ink-2: oklch(84% 0.008 80); --color-muted: oklch(74% 0.01 80);
    --color-rule: oklch(32% 0.01 60); --color-edge: oklch(60% 0.012 70); --color-photo-line: oklch(94% 0.006 80 / 0.1);
    --color-band: oklch(13% 0.008 60); --color-band-2: oklch(20% 0.008 60);
    --color-brand: #AF7379; --color-brand-ink: oklch(13% 0.008 60); --color-focus: #AF7379; --mark-p: #AF7379; --color-brand-tint: oklch(32% 0.04 15);
  }
}`;

const BASE = `
*, *::before, *::after { box-sizing: border-box; }
html, body { overflow-x: clip; }
html { scroll-padding-top: var(--space-16); scrollbar-color: var(--color-edge) var(--color-paper); }
body { margin: 0; background: var(--color-paper); color: var(--color-ink); font-family: var(--font-body); font-size: var(--text-m); line-height: 1.5; caret-color: var(--color-brand); -webkit-font-smoothing: antialiased; }
::selection { background: var(--color-brand-tint); color: var(--color-ink); }
:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 2px; }
h1, h2, h3 { margin: 0; font-family: var(--font-display); font-weight: 400; font-synthesis: none; line-height: 1.15; overflow-wrap: break-word; min-width: 0; text-wrap: balance; }
p { margin: 0; text-wrap: pretty; }
ul, dl { margin: 0; padding: 0; list-style: none; }
dd { margin: 0; }
a { color: inherit; text-decoration-thickness: 1px; text-underline-offset: 0.18em; }
a:hover { color: var(--color-brand); }
button { font: inherit; }
svg { display: block; }
.i { width: 20px; height: 20px; flex-shrink: 0; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
.num { font-variant-numeric: tabular-nums lining-nums; white-space: nowrap; }
.muted { color: var(--color-muted); }
.small { font-size: var(--text-s); }
.mark { width: 40px; height: 40px; flex-shrink: 0; }
.lockup { display: flex; align-items: center; gap: var(--space-3); min-height: 44px; text-decoration: none; color: var(--color-ink); }
.wm { display: grid; line-height: 1.1; }
.wm b { font-family: var(--font-display); font-weight: 400; font-size: var(--text-l); }
.wm span { font-size: var(--text-s); color: var(--color-muted); }
.ph { position: relative; overflow: hidden; display: grid; place-content: center; justify-items: center; gap: var(--space-1); padding: var(--space-4); background: var(--color-paper-3); color: var(--color-ink-2); border-radius: var(--radius-photo); outline: 1px solid var(--color-photo-line); outline-offset: -1px; text-align: center; font-size: var(--text-s); line-height: 1.35; }
.ph .i { width: 24px; height: 24px; }
.ph b { color: var(--color-ink); font-weight: 600; }
.container { width: 100%; max-width: 1160px; margin-inline: auto; padding-inline: var(--space-8); }
.plate { background: var(--color-plate); border: 1px solid var(--color-rule); border-radius: var(--radius-panel); padding: var(--space-6); }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: var(--space-2); min-height: 44px; padding: var(--space-2) var(--space-6); border-radius: var(--radius-control); border: 1px solid var(--color-ink); background: transparent; color: var(--color-ink); font-weight: 600; white-space: nowrap; text-decoration: none; cursor: pointer; transition: background-color var(--dur-micro) var(--ease-out), color var(--dur-micro) var(--ease-out); }
.btn:hover { background: var(--color-paper); }
.btn:active { background: var(--color-paper-3); }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-primary { background: var(--color-brand); border-color: var(--color-brand); color: var(--color-brand-ink); }
.btn-primary:hover { background: var(--color-ink); border-color: var(--color-ink); color: var(--color-plate); }
.btn-primary:active { background: var(--color-ink-2); }
.linkbtn { display: inline-flex; align-items: center; min-height: 44px; padding: var(--space-1) var(--space-2); border: 0; background: none; color: var(--color-brand); text-decoration: underline; text-underline-offset: 0.18em; cursor: pointer; white-space: nowrap; transition: color var(--dur-micro) var(--ease-out); }
.linkbtn:hover { color: var(--color-ink); }
.linkbtn:active { color: var(--color-ink-2); }
.linkbtn:disabled { opacity: 0.55; cursor: not-allowed; }
.fill { display: inline-block; padding: var(--space-1) var(--space-2); border: 1px dashed var(--color-edge); border-radius: var(--radius-control); color: var(--color-muted); font-size: var(--text-s); }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; } }`;

const SHELL = `
.band { background: var(--color-band); color: var(--color-on-band); --mark-p: var(--color-brand-on-band); --mark-a: var(--color-brand-2); }
.band :focus-visible { outline-color: var(--color-focus-band); }
.band .lockup { color: var(--color-on-band); }
.band .wm span { color: var(--color-on-band-2); }
.band-top { display: flex; align-items: center; gap: var(--space-6); min-height: 76px; }
.band-top .lockup { margin-right: auto; }
.help-entry { display: flex; align-items: center; gap: var(--space-2); width: 280px; min-height: 44px; padding: var(--space-2) var(--space-3); border: 1px solid var(--color-band-rule); border-radius: var(--radius-control); background: var(--color-band-2); color: var(--color-on-band-2); text-align: left; cursor: pointer; transition: color var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out); }
.help-entry:hover { color: var(--color-on-band); border-color: var(--color-on-band-2); }
.help-entry:active { background: var(--color-band); }
.who { display: flex; align-items: center; gap: var(--space-4); font-size: var(--text-s); }
.who span { display: grid; line-height: 1.3; }
.who b { color: var(--color-on-band); }
.who em { font-style: normal; color: var(--color-on-band-2); }
.who a { color: var(--color-on-band); min-height: 44px; display: inline-flex; align-items: center; }
.who a:hover { color: var(--color-on-band-2); }
.tabs { position: sticky; top: 0; z-index: var(--z-sticky-nav); background: var(--color-band); border-bottom: 1px solid var(--color-brand-2); }
.tabs ul { display: flex; gap: var(--space-6); overflow-x: auto; scrollbar-width: none; }
.tabs a { display: flex; align-items: center; min-height: 48px; color: var(--color-on-band-2); text-decoration: none; white-space: nowrap; border-bottom: 2px solid transparent; transition: color var(--dur-micro) var(--ease-out); }
.tabs a:hover { color: var(--color-on-band); }
.tabs a:active { color: var(--color-on-band-2); }
.tabs a[aria-current="page"] { color: var(--color-on-band); font-weight: 600; border-bottom-color: var(--color-brand-on-band); }
.tabs .out { display: none; }
.foot { display: grid; gap: var(--space-3); padding-block: var(--space-8) var(--space-12); font-size: var(--text-s); color: var(--color-ink-2); }
.foot-row { display: flex; flex-wrap: wrap; gap: var(--space-1) var(--space-6); }
.foot-disc { max-width: 72ch; }
.foot-legal { color: var(--color-muted); }
.foot-wrap { margin-top: var(--space-16); border-top: 1px solid var(--color-rule); }
@media (max-width: 56.25rem) {
  .container { padding-inline: var(--space-4); }
  .band-top { min-height: 60px; gap: var(--space-2); }
  .band-top .mark { width: 32px; height: 32px; }
  .band-top .wm span, .band-top .who { display: none; }
  .help-entry { width: 44px; justify-content: center; padding: 0; }
  .help-entry span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .tabs ul { gap: var(--space-4); mask-image: linear-gradient(90deg, var(--color-band) 85%, transparent); padding-right: var(--space-8); }
  .tabs .out { display: flex; }
}`;

const shell = (active, hero, inner, nav) => { nav = nav || NAV; return `<header class="band">
  <div class="container band-top">
    ${lockup()}
    <button class="help-entry" type="button" aria-haspopup="dialog">${icon('search')}<span>Ask me anything</span></button>
    <div class="who"><span><b>Jordan Davis</b><em>Davis Family Trust</em></span><a href="#sign-in">Sign out</a></div>
  </div>
</header>
<nav class="tabs" aria-label="Investor Portal"><ul class="container">${nav.map(([k, l]) => `<li><a href="#${k}"${k === active ? ' aria-current="page"' : ''}>${l}</a></li>`).join('')}<li class="out"><a href="#sign-in">Sign out</a></li></ul></nav>
${hero}
<main id="main">${inner}
<div class="foot-wrap"><div class="container">${footer('foot')}</div></div></main>`; };

const HOME_CSS = `
.hero { background: var(--color-band); color: var(--color-on-band); padding-block: var(--space-12) var(--space-16); }
.hero-in { display: grid; grid-template-columns: minmax(0, 6fr) minmax(0, 5fr); gap: var(--space-12); align-items: center; }
.hero h1 { font-size: var(--text-l); }
.meta { display: flex; flex-wrap: wrap; gap: var(--space-1) var(--space-3); margin-top: var(--space-1); color: var(--color-muted); font-size: var(--text-s); }
.meta li + li { padding-left: var(--space-3); border-left: 1px solid var(--color-rule); }
.hero .meta { color: var(--color-on-band-2); }
.hero .meta li + li { border-left-color: var(--color-band-rule); }
.worth { margin-top: var(--space-12); display: grid; gap: var(--space-1); }
.worth .lab { color: var(--color-on-band-2); }
.worth .big { font-family: var(--font-display); font-size: var(--text-xl); line-height: 1; font-variant-numeric: tabular-nums lining-nums; }
.worth .rest { color: var(--color-on-band-2); }
.worth .rest b { color: var(--color-on-band); font-weight: 600; }
.asof { margin-top: var(--space-6); color: var(--color-on-band-2); font-size: var(--text-s); }
.hero .ph { aspect-ratio: 4 / 3; background: var(--color-band-photo); color: var(--color-on-band-2); }
.hero .ph b { color: var(--color-on-band); }
.fill-band { display: inline-block; margin-top: var(--space-6); padding: var(--space-1) var(--space-2); border: 1px dashed var(--color-on-band-2); border-radius: var(--radius-control); color: var(--color-on-band-2); font-size: var(--text-s); }
.body { display: grid; gap: var(--space-12); padding-top: var(--space-12); }
.notice { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: var(--space-2) var(--space-6); padding: var(--space-4) var(--space-6); }
.notice time { display: block; font-size: var(--text-s); color: var(--color-muted); }
.notice strong { font-weight: 600; }
.acts { display: flex; flex-wrap: wrap; gap: var(--space-2); }
.sec-h { display: flex; justify-content: space-between; align-items: baseline; gap: var(--space-4); margin-bottom: var(--space-4); }
.sec-h h2 { font-size: var(--text-l); }
.sec-h a { font-size: var(--text-s); color: var(--color-brand); white-space: nowrap; }
.figs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); container-type: inline-size; --fig-cqi: 3.2cqi; }
.figs > div { display: flex; flex-direction: column; gap: var(--space-1); padding: 0 var(--space-6); border-left: 1px solid var(--color-rule); }
.figs > div:first-child { padding-left: 0; border-left: 0; }
.figs > div:last-child { padding-right: 0; }
.figs .fig { order: -1; font-family: var(--font-display); font-size: min(2.25rem, var(--fig-cqi)); font-variant-numeric: tabular-nums lining-nums; white-space: nowrap; }
.figs dt { font-size: var(--text-s); color: var(--color-ink-2); font-weight: 600; }
.figs .note { font-size: var(--text-s); color: var(--color-muted); }
.ladder { display: grid; gap: var(--space-4); margin-top: var(--space-6); padding-top: var(--space-6); border-top: 1px solid var(--color-rule); }
.lad-lab { display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--space-1) var(--space-4); margin-bottom: var(--space-2); font-size: var(--text-s); color: var(--color-ink-2); }
.lad-lab span { display: inline-flex; align-items: center; gap: var(--space-2); }
.sw { width: 12px; height: 12px; flex-shrink: 0; background: var(--color-brand); }
.sw.two { background: var(--color-brand-2); }
.sw.three { background: repeating-linear-gradient(135deg, var(--color-brand) 0 2px, transparent 2px 5px); outline: 1px solid var(--color-brand); outline-offset: -1px; }
.track { position: relative; height: 12px; outline: 1px solid var(--color-ink); outline-offset: -1px; }
.track i { position: absolute; top: 0; bottom: 0; background: var(--color-brand); }
.track i.two { background: var(--color-brand-2); }
.track i.three { background: repeating-linear-gradient(135deg, var(--color-brand) 0 2px, transparent 2px 5px); }
.track b { position: absolute; top: -4px; bottom: -4px; width: 3px; background: var(--color-ink); }
.holdings { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-6); }
.holding { display: grid; grid-template-rows: auto 1fr; padding: 0; overflow: hidden; }
.holding .ph { aspect-ratio: 3 / 2; border-radius: 0; }
.holding-b { display: grid; gap: var(--space-4); padding: var(--space-6); align-content: start; }
.holding h3 { font-size: var(--text-l); }
.holding h3 a { text-decoration: none; }
.holding h3 a:hover { text-decoration: underline; }
.trio { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-4); padding-top: var(--space-4); border-top: 1px solid var(--color-rule); }
.trio div { display: flex; flex-direction: column; }
.trio dt { font-size: var(--text-s); color: var(--color-muted); }
.trio dd { order: 1; font-variant-numeric: tabular-nums lining-nums; white-space: nowrap; font-weight: 600; }
.exit { display: grid; gap: var(--space-2); font-size: var(--text-s); color: var(--color-ink-2); }
.hold { position: relative; height: 4px; background: var(--color-paper-3); }
.hold i { position: absolute; left: 0; top: 0; bottom: 0; background: var(--color-brand); }
.hold b { position: absolute; top: -3px; bottom: -3px; width: 2px; background: var(--color-ink); }
.cols { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: var(--space-6); align-items: start; }
.side { display: grid; gap: var(--space-6); }
.list > li { padding: var(--space-3) 0; border-top: 1px solid var(--color-rule); }
.list > li:first-child { border-top: 0; padding-top: 0; }
.list a.t { display: inline-flex; align-items: center; min-height: 24px; font-weight: 600; }
.sec-h a, .contact a, .foot a { display: inline-flex; align-items: center; min-height: 24px; }
.post { display: grid; grid-template-columns: 136px minmax(0, 1fr); gap: var(--space-4); align-items: start; }
.post .ph { aspect-ratio: 16 / 9; padding: var(--space-2); font-size: var(--text-xs); }
.ov p { color: var(--color-ink-2); max-width: 65ch; }
.ov dl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-4); margin: var(--space-4) 0; padding: var(--space-4) 0; border-block: 1px solid var(--color-rule); }
.ov dl div { display: flex; flex-direction: column; }
.ov dd { order: -1; font-family: var(--font-display); font-size: var(--text-l); font-variant-numeric: tabular-nums lining-nums; }
.ov dt { font-size: var(--text-s); color: var(--color-muted); }
.contact { display: grid; gap: var(--space-1); font-size: var(--text-s); }
.more { display: inline-flex; align-items: center; gap: var(--space-1); min-height: 44px; margin-top: var(--space-2); color: var(--color-brand); font-weight: 600; }
@media (max-width: 56.25rem) {
  .hero { padding-block: var(--space-6) var(--space-8); }
  .hero-in { grid-template-columns: minmax(0, 1fr); gap: var(--space-6); }
  .hero .ph { order: -1; aspect-ratio: 16 / 10; }
  .worth { margin-top: var(--space-6); }
  .worth .big { font-size: var(--text-xl-phone); }
  .body { gap: var(--space-8); padding-top: var(--space-8); }
  .figs { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: var(--space-6); }
  .figs > div { padding: 0 var(--space-4); }
  .figs > div:nth-child(odd) { padding-left: 0; border-left: 0; }
  .figs > div:nth-child(even) { padding-right: 0; }
  .figs { --fig-cqi: 7cqi; }
  .sec-h a, .contact a, .foot a, .list a.t { min-height: 44px; }
  .plate { padding: var(--space-4); }
  .holdings, .cols { grid-template-columns: minmax(0, 1fr); }
  .holding { padding: 0; }
  .holding-b { padding: var(--space-4); }
  .holding h3 a { display: inline-flex; align-items: center; min-height: 44px; }
  .trio { grid-template-columns: minmax(0, 1fr); gap: 0; }
  .trio div { flex-direction: row; justify-content: space-between; gap: var(--space-4); padding: var(--space-2) 0; border-bottom: 1px dotted var(--color-rule); }
  .trio dd { order: 0; }
  .post { grid-template-columns: 104px minmax(0, 1fr); }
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
  const hero = `<section class="hero" aria-labelledby="h-acct"><div class="container hero-in">
    <div>
      <h1 id="h-acct">Davis Family Trust</h1>
      <ul class="meta"><li>Account ARR-1001</li><li>Trust</li></ul>
      <p class="worth"><span class="lab">Total value</span><span class="big">$565,245</span><span class="rest"><b class="num">1.33x</b> the amount contributed.</span></p>
      <p class="asof">As of December 7, 2026</p>
      <span class="fill-band">Welcome message, in the sponsor’s words (optional)</span>
    </div>
    ${ph('Sponsor photo 4:3', 'Home cover picture, cropped around its focal point', { slot: 'home-cover' })}
  </div></section>`;
  const inner = `<div class="container body">
  <div class="plate notice"><div><time datetime="2026-11-03">Nov 3, 2026</time><strong>New documents are available in your Investor Portal</strong></div><div class="acts"><button class="linkbtn" type="button">View documents</button><button class="linkbtn" type="button">Dismiss</button></div></div>
  <section aria-labelledby="h-pf">
    <div class="sec-h"><h2 id="h-pf">Portfolio</h2><a href="#investments">View investments</a></div>
    <div class="plate">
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
    </div>
  </section>
  <section aria-labelledby="h-inv">
    <div class="sec-h"><h2 id="h-inv">Investments</h2><a href="#investments">All investments</a></div>
    <ul class="holdings">
      <li class="plate holding">${ph('Sponsor photo 3:2', 'Offering cover picture', { slot: 'cover-cedar-row' })}
        <div class="holding-b"><div><h3><a href="#investment-ar-cedar-row">The Residences at Cedar Row</a></h3><p class="muted small">Real estate syndication</p></div>
          <dl class="trio"><div><dt>Invested</dt><dd>$100,000</dd></div><div><dt>Distributions</dt><dd>$25,500.00</dd></div><div><dt>Value</dt><dd>$107,403.67</dd></div></dl>
          <div class="exit"><span class="muted">Time to exit</span><div class="hold" role="img" aria-label="Holding period 90% elapsed"><i style="width:90%"></i><b style="left:83%"></b></div><span>Exit window opens in 6 months</span></div></div></li>
      <li class="plate holding">${ph('Sponsor photo 3:2', 'Offering cover picture', { slot: 'cover-mob-dst' })}
        <div class="holding-b"><div><h3><a href="#investment-ar-mob-dst">Ashwell Ridge Medical Office DST</a></h3><p class="muted small">Delaware Statutory Trust</p></div>
          <dl class="trio"><div><dt>Invested</dt><dd>$250,000</dd></div><div><dt>Distributions</dt><dd>$48,125.00</dd></div><div><dt>Value</dt><dd>$251,091.66</dd></div></dl>
          <div class="exit"><span class="muted">Time to exit</span><div class="hold" role="img" aria-label="Holding period 52% elapsed"><i style="width:52%"></i><b style="left:70%"></b></div><span>Exit window opens in 3 years, 2 months</span></div></div></li>
    </ul>
  </section>
  <div class="cols">
    <section class="plate" aria-labelledby="h-up">
      <div class="sec-h"><h2 id="h-up">Latest updates</h2><a href="#updates">All updates</a></div>
      <ul class="list">
        <li><a class="t" href="#updates">New documents are available in your Investor Portal</a><ul class="meta"><li>Nov 3, 2026</li><li>Documents</li></ul></li>
        <li class="post">${ph('Photo 16:9', 'Update picture', { slot: 'update-cedar-row' })}<div><a class="t" href="#updates">The Residences at Cedar Row</a><ul class="meta"><li>Investment update</li></ul></div></li>
        <li><a class="t" href="#updates">Ashwell Ridge Medical Office DST</a><ul class="meta"><li>Investment update</li></ul></li>
        <li><a class="t" href="#updates">Larch Commons Apartments, LLC</a><ul class="meta"><li>Investment update</li></ul></li>
      </ul>
    </section>
    <div class="side">
      <section class="plate ov" aria-labelledby="h-ov">
        <div class="sec-h"><h2 id="h-ov">Company overview</h2></div>
        <p>${FIRM.about}</p>
        <dl>${FIRM.metrics.map(([v, l]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <div class="contact"><b>${FIRM.support[0]}</b><span>${FIRM.support[1]}</span><a href="#">${FIRM.support[2]}</a><span>${FIRM.support[3]}</span></div>
        <a class="more" href="#about">About Ashwell Ridge${icon('chev')}</a>
      </section>
      <section class="plate" aria-labelledby="h-docs">
        <div class="sec-h"><h2 id="h-docs">Recent documents</h2><a href="#documents">All documents</a></div>
        <ul class="list">
          <li><a class="t" href="#documents">Q3 2026 Investor Update</a><ul class="meta"><li>Nov 3, 2026</li><li>Reports</li><li>The Residences at Cedar Row</li></ul></li>
          <li><a class="t" href="#documents">Capital Account Statement, Q3 2026</a><ul class="meta"><li>Oct 15, 2026</li><li>Statements</li><li>All investments</li></ul></li>
        </ul>
      </section>
    </div>
  </div>
</div>`;
  return page('Direction B, the Private Bank: investor Home', 'Phase 19 mockup, direction B: the investor Home for the sample sponsor Ashwell Ridge, sample data only.', SHELL + HOME_CSS, shell('overview', hero, inner));
}

const INV_CSS = `
.crumb { display: inline-flex; align-items: center; gap: var(--space-1); min-height: 44px; color: var(--color-on-band-2); }
.crumb:hover { color: var(--color-on-band); }
.crumb .i { width: 16px; height: 16px; }
.ihero { background: var(--color-band); color: var(--color-on-band); padding-block: var(--space-6) var(--space-8); }
.ihero h1 { font-size: var(--text-xl); line-height: 1.05; }
.ihero .meta { color: var(--color-on-band-2); }
.ihero .meta li + li { border-left-color: var(--color-band-rule); }
.slides { display: grid; gap: var(--space-3); margin-top: var(--space-8); }
.slide-main { aspect-ratio: 16 / 9; }
.slides .ph { background: var(--color-band-photo); color: var(--color-on-band-2); }
.slides .ph b { color: var(--color-on-band); }
.slide-bar { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: var(--space-3); align-items: center; }
.thumbs { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: var(--space-2); }
.thumbs button { padding: 0; border: 0; background: none; border-radius: var(--radius-photo); cursor: pointer; transition: opacity var(--dur-micro) var(--ease-out); }
.thumbs button:hover { opacity: 0.85; }
.thumbs button:active { opacity: 0.7; }
.thumbs button[aria-current="true"] { outline: 2px solid var(--color-on-band); outline-offset: 2px; }
.thumbs .ph { aspect-ratio: 3 / 2; padding: var(--space-1); font-size: var(--text-xs); }
.thumbs .ph .i { width: 16px; height: 16px; }
.thumbs .ph span { display: none; }
.round { display: grid; place-items: center; width: 44px; height: 44px; border: 1px solid var(--color-band-rule); border-radius: var(--radius-control); background: var(--color-band-2); color: var(--color-on-band); cursor: pointer; transition: border-color var(--dur-micro) var(--ease-out); }
.round:hover { border-color: var(--color-on-band-2); }
.round:active { background: var(--color-band); }
.round:disabled { opacity: 0.55; cursor: not-allowed; }
.cap { display: flex; justify-content: space-between; gap: var(--space-4); font-size: var(--text-s); color: var(--color-on-band-2); }
.timeline { display: grid; gap: var(--space-2); margin-top: var(--space-6); padding-top: var(--space-6); border-top: 1px solid var(--color-rule); font-size: var(--text-s); color: var(--color-ink-2); }
.timeline .ends { display: flex; justify-content: space-between; gap: var(--space-4); }
.timeline p { font-size: var(--text-m); color: var(--color-ink); }
.ledger { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums lining-nums; }
.ledger th, .ledger td { padding: var(--space-2) 0; border-bottom: 1px solid var(--color-rule); text-align: left; font-weight: 400; }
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
.team { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-6); }
.team li { display: grid; gap: var(--space-2); align-content: start; }
.team .ph { aspect-ratio: 4 / 5; }
.dist { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums lining-nums; }
.dist th, .dist td { padding: var(--space-3) var(--space-4) var(--space-3) 0; border-bottom: 1px solid var(--color-rule); text-align: left; }
.dist thead th { font-weight: 600; font-size: var(--text-s); color: var(--color-ink-2); }
.dist .r { text-align: right; padding-right: 0; }
.ok { color: var(--color-good); font-weight: 600; }
@media (max-width: 56.25rem) {
  .ihero h1 { font-size: var(--text-xl-phone); }
  .slide-main { aspect-ratio: 4 / 3; }
  .slide-bar { grid-template-columns: minmax(0, 1fr); }
  .slide-bar .round { display: none; }
  .thumbs { grid-template-columns: repeat(6, 64px); overflow-x: auto; scrollbar-width: none; }
  .capfigs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .team { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); }
  .dist thead { display: none; }
  .dist tr { display: grid; grid-template-columns: minmax(0, 1fr) auto; padding: var(--space-2) 0; border-bottom: 1px solid var(--color-rule); }
  .dist td, .dist th { padding: 0; border: 0; }
}`;

function investment() {
  const hero = `<section class="ihero" aria-labelledby="h-off"><div class="container">
    <a class="crumb" href="#investments">${icon('back')}Investments</a>
    <h1 id="h-off">The Residences at Cedar Row</h1>
    <ul class="meta"><li>Real estate syndication</li><li>288-unit multifamily community, Raleigh, NC</li></ul>
    <div class="slides" aria-roledescription="slideshow" aria-label="Pictures of The Residences at Cedar Row">
      ${ph('Sponsor photo 16:9', 'Offering cover picture, picture 1 of 9', { cls: 'slide-main', slot: 'cedar-1' })}
      <div class="cap"><span>Caption, in the sponsor’s words</span><span class="num">1 of 9</span></div>
      <div class="slide-bar">
        <button class="round" type="button" aria-label="Previous picture" disabled>${icon('chevl')}</button>
        <div class="thumbs">${[1, 2, 3, 4, 5, 6].map((n) => `<button type="button" aria-label="Picture ${n}"${n === 1 ? ' aria-current="true"' : ''}>${ph('3:2', 'Picture ' + n, { slot: 'cedar-t' + n })}</button>`).join('')}</div>
        <button class="round" type="button" aria-label="Next picture">${icon('chev')}</button>
      </div>
    </div>
  </div></section>`;
  const inner = `<div class="container body">
  <section aria-labelledby="h-you">
    <div class="sec-h"><h2 id="h-you">Your investment</h2></div>
    <div class="plate">
      <dl class="figs">
        <div><dt>Your investment</dt><dd class="fig">$100,000</dd><dd class="note">Funded Jun 15, 2022</dd></div>
        <div><dt>Distributions received</dt><dd class="fig">$25,500.00</dd><dd class="note">51 payments</dd></div>
        <div><dt>Distributions</dt><dd class="fig">Monthly</dd><dd class="note">Next Dec 15, 2026</dd><dd class="note">6.0% annualized</dd></div>
        <div><dt>Projected exit</dt><dd class="fig">2027–2029</dd><dd class="note">Year 5 since closing</dd></div>
      </dl>
      <div class="timeline"><span class="muted">Time to exit</span>
        <div class="hold" role="img" aria-label="Holding period 90% elapsed"><i style="width:90%"></i><b style="left:83%"></b></div>
        <div class="ends"><span>Closed Jun 15, 2022</span><span>Exit window Jun 2027 – Jun 2029</span></div>
        <p>Exit window opens in 6 months. Five-to-seven-year business plan. Timing depends on market conditions.</p></div>
    </div>
  </section>
  <div class="cols">
    <section class="plate" aria-labelledby="h-cap">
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
    </section>
    <div class="side">
      <section class="plate" aria-labelledby="h-terms"><div class="sec-h"><h2 id="h-terms">Key terms</h2></div>
        <dl class="terms"><div><dt>Property</dt><dd>288 units, built 2004</dd></div><div><dt>Location</dt><dd>Raleigh, North Carolina</dd></div><div><dt>Preferred return</dt><dd>7.0% cumulative</dd></div><div><dt>Target hold</dt><dd>5–7 years</dd></div></dl></section>
      <section class="plate" aria-labelledby="h-upd"><div class="sec-h"><h2 id="h-upd">Latest update</h2></div>
        <p>Renovations are complete on 212 of 288 units. Occupancy was 95.1% at the end of September.</p><p class="muted small">Ashwell Ridge</p></section>
    </div>
  </div>
  <section class="plate" aria-labelledby="h-team">
    <div class="sec-h"><h2 id="h-team">Team</h2><a href="#about">About Ashwell Ridge</a></div>
    <ul class="team">${[1, 2, 3, 4].map((n) => `<li>${ph('Portrait 4:5', 'Team photo ' + n, { slot: 'team-' + n })}<span class="fill">Name and title, as the sponsor enters them</span></li>`).join('')}</ul>
  </section>
  <section class="plate" aria-labelledby="h-dist">
    <div class="sec-h"><h2 id="h-dist">Distributions from this investment</h2><a href="#distributions">Show all 51</a></div>
    <table class="dist"><thead><tr><th scope="col">Payment date</th><th scope="col">Type</th><th scope="col" class="r">Amount</th><th scope="col" class="r">Status</th></tr></thead><tbody>
      ${['Nov 16, 2026', 'Oct 15, 2026', 'Sep 15, 2026', 'Aug 17, 2026'].map((d) => `<tr><th scope="row">${d}</th><td>Income</td><td class="r">$500.00</td><td class="r"><span class="ok">Paid</span></td></tr>`).join('')}
    </tbody></table>
  </section>
</div>`;
  return page('Direction B, the Private Bank: The Residences at Cedar Row', 'Phase 19 mockup, direction B: one investment with its slideshow gallery and team, sample data only.', SHELL + HOME_CSS + INV_CSS, shell('investments', hero, inner));
}

const SIGN_CSS = `
.si { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); min-height: 100dvh; }
.si-pic { min-height: 100dvh; border-radius: 0; }
.si-side { display: flex; flex-direction: column; gap: var(--space-8); padding: var(--space-12); background: var(--color-band); color: var(--color-on-band); --mark-p: var(--color-brand-on-band); --mark-a: var(--color-brand-2); }
.si-side :focus-visible { outline-color: var(--color-focus-band); }
.si-side .lockup { color: var(--color-on-band); }
.si-side .wm span { color: var(--color-on-band-2); }
.si-side h1 { font-size: var(--text-xl); line-height: 1.05; }
.si-side .lead { margin-top: var(--space-3); color: var(--color-on-band-2); }
.si-form { display: grid; gap: var(--space-4); max-width: 420px; color: var(--color-ink); }
.demo { font-size: var(--text-s); color: var(--color-muted); }
.field { display: grid; gap: var(--space-1); }
.field label { font-weight: 600; font-size: var(--text-s); color: var(--color-ink-2); }
.field input { min-height: 44px; padding: var(--space-2) var(--space-3); border: 1px solid var(--color-edge); border-radius: var(--radius-control); background: var(--color-plate); color: var(--color-ink); font: inherit; }
.field input:hover { border-color: var(--color-ink-2); }
.field input:focus-visible { outline: 2px solid var(--color-focus); outline-offset: -2px; }
.field input:disabled { opacity: 0.55; cursor: not-allowed; }
.si-form .btn-primary { width: 100%; min-height: 48px; }
.si-form :focus-visible { outline-color: var(--color-focus); }
.si-links { display: grid; }
.si-links a { min-height: 44px; display: inline-flex; align-items: center; justify-self: start; color: var(--color-brand); }
.help { display: grid; gap: var(--space-1); font-size: var(--text-s); color: var(--color-on-band-2); }
.help h2 { font-family: var(--font-body); font-size: var(--text-m); font-weight: 600; color: var(--color-on-band); }
.help a { display: inline-flex; align-items: center; min-height: 44px; justify-self: start; color: var(--color-on-band); }
.si-foot { margin-top: auto; display: grid; gap: var(--space-2); font-size: var(--text-xs); color: var(--color-on-band-2); max-width: 480px; }
@media (max-width: 56.25rem) {
  .si { grid-template-columns: minmax(0, 1fr); }
  .si-pic { min-height: 0; aspect-ratio: 4 / 3; order: 2; }
  .si-side { display: contents; }
  .si-head { order: 1; padding: var(--space-4); background: var(--color-band); color: var(--color-on-band); }
  .si-head h1 { font-size: var(--text-xl-phone); margin-top: var(--space-4); }
  .si-body { order: 3; display: grid; gap: var(--space-6); padding: var(--space-4) var(--space-4) var(--space-12); background: var(--color-band); }
  .si-form { padding: var(--space-4); }
}`;

function signin() {
  const body = `<div class="si">
  ${ph('Sponsor photo 3:2', 'Sign-in picture, cropped around its focal point (phones: 4:3)', { cls: 'si-pic', slot: 'signin' })}
  <main class="si-side" id="main">
    <div class="si-head">${lockup()}<h1>${FIRM.signin[0]}</h1><p class="lead">${FIRM.signin[1]}</p></div>
    <div class="si-body">
      <form class="si-form plate" action="#" onsubmit="return false">
        <p class="demo">Demo: sample investors sign in with any password here; a live portal checks it on its server.</p>
        <div class="field"><label for="em">Email</label><input id="em" name="email" type="email" autocomplete="username"></div>
        <div class="field"><label for="pw">Password</label><input id="pw" name="password" type="password" autocomplete="current-password"></div>
        <button class="btn btn-primary" type="submit">Sign in</button>
        <div class="si-links"><a href="#reset">Forgot your password?</a><a href="#activate">First time here? Activate your account</a></div>
      </form>
      <section class="help" aria-labelledby="h-help"><h2 id="h-help">Need help signing in?</h2>${FIRM.support.map((s, i) => (i === 2 ? `<a href="#">${s}</a>` : `<span>${s}</span>`)).join('')}</section>
      <div class="si-foot"><p>${FIRM.disclaimer}</p><p>© 2026 ${FIRM.legal}</p></div>
    </div>
  </main>
</div>`;
  return page('Direction B, the Private Bank: sign-in', 'Phase 19 mockup, direction B: the investor sign-in page with the sponsor’s sign-in picture.', SIGN_CSS, body);
}

module.exports = { home, investment, signin, STAMP_B: STAMP, FONTS_B: FONTS, TOKENS, BASE, SHELL, HOME_CSS, INV_CSS, page, shell };
