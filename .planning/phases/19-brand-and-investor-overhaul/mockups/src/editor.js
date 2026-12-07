// The page creator (Brand Studio, Pages): a block library, the canvas with the investor page as blocks around its
// required areas, the selected block's settings, undo and redo, device widths, Preview as an investor, save and
// publish. Every drag has a button alternative (Move up, Move down, Add after the selected block; WCAG 2.5.7).
// Direction A shows the canvas at desktop width; direction B shows the phone width inside the same editor.
const { icon, mark, ph } = require('./common');
const S = require('./studio');

const stamp = (v) => `/* Hallmark · shape: app screen · genre: modern-minimal · theme: custom · copy: verbatim
 * idea: "the sponsor arranges its own investor page from blocks around the required areas it can move but never remove, and sees it exactly as investors will" · vibe: "a private bank's back office, exact, calm"
 * paper: #F3F5F8 (the console's phase 18 page) · accent: navy frame, the sponsor's colour inside the canvas only · display: Brygada 1918 · body: Ysabeau Office · canvas faces: direction ${v.toUpperCase()}'s
 * nav: an editor top bar (back, page, device, undo, redo, preview, save, publish); library left, canvas centre, settings right (phone: canvas, a block toolbar and a settings sheet) · signature: required areas shown locked in place among the sponsor's own blocks · states: default, hover, focus, active, disabled, selected, dragging, drop target, required, warning
 * axes: light/old-style-serif/cool · posture: restrained · surface: absolute · data: sample · contrast: pass · v2.0.0 */
/* Hallmark · pre-emit critique: P4 H4 E4 S5 R4 V4 · weakest: V, an editor is a known three-pane shape; the required areas, locked among the sponsor's blocks, are what this one is about */
/* Hallmark · waive 7b · white panels on the console's cool-white page · the console keeps phase 18's owner-approved panels (D-13, D-15) */${v === 'b' ? `
/* Hallmark · waive 37 · four families: the console's Brygada and Ysabeau, the canvas's Bona Nova and Hanken · the canvas must show direction B's investor faces exactly as investors see them */` : ''}
/* Hallmark · answered F18 · the labelled stand-ins are the sponsor's own photographs to come, chosen from its picture library in the block settings */
/* Hallmark · answered F4 · the dark pressed segments mark the chosen option in each settings group; Publish is the one primary action */
/* Hallmark · answered F7 · the shared outline is the console's one control frame from phase 18; library blocks, tabs and chips differ by icon, size and state */`;

const ED_CSS = `
:root { --shadow-canvas: 0 1px 2px rgb(15 27 42 / 0.1); --shadow-float: 0 4px 12px rgb(15 27 42 / 0.2); --shadow-sheet: 0 -8px 24px rgb(15 27 42 / 0.16); --color-on-steel-hover: rgb(255 255 255 / 0.14); --color-on-steel-active: rgb(255 255 255 / 0.24); }
.ed { display: grid; grid-template-columns: 272px minmax(0, 1fr) 336px; grid-template-rows: auto minmax(0, 1fr); height: 100dvh; }
.etop { grid-column: 1 / -1; display: flex; align-items: center; gap: var(--space-3); min-height: 64px; padding: var(--space-2) var(--space-4); background: var(--color-night); color: var(--color-on-night); }
.etop :focus-visible { outline-color: var(--color-sky); }
.etop .back { display: inline-flex; align-items: center; gap: var(--space-2); min-height: 44px; padding: 0 var(--space-2); color: var(--color-on-night-2); text-decoration: none; white-space: nowrap; }
.etop .back:hover { color: var(--color-on-night); }
.etop select { flex: 0 1 260px; min-width: 0; min-height: 44px; border-color: var(--color-night-rule); background: var(--color-night-2); color: var(--color-on-night); }
.etop .sp { flex: 1; }
.etop .status { font-size: var(--text-s); color: var(--color-on-night-2); white-space: nowrap; }
.etop .seg { flex-shrink: 0; border-color: var(--color-night-rule); }
.etop .seg button { background: var(--color-night); color: var(--color-on-night-2); min-height: 44px; display: inline-flex; align-items: center; gap: var(--space-1); }
.etop .seg button + button { border-left-color: var(--color-night-rule); }
.etop .seg button:hover { background: var(--color-night-2); }
.etop .seg button[aria-pressed="true"] { background: var(--color-on-night); color: var(--color-night); }
.etop .iconbtn:disabled { opacity: 0.55; cursor: not-allowed; }
.etop .btn { min-height: 44px; border-color: var(--color-on-night-2); color: var(--color-on-night); }
.etop .btn:hover { background: var(--color-night-2); }
.etop .btn-primary { background: var(--color-on-night); border-color: var(--color-on-night); color: var(--color-night); }
.etop .btn-primary:hover { background: var(--color-band-2); }
.lib { overflow-y: auto; padding: var(--space-4); border-right: 1px solid var(--color-rule); background: var(--color-panel); display: grid; gap: var(--space-4); align-content: start; }
.lib h2 { font-family: var(--font-body); font-size: var(--text-s); font-weight: 600; color: var(--color-ink-2); }
.lib .hint { margin-top: calc(var(--space-2) * -1); }
.lib ul { display: grid; gap: var(--space-1); }
.lb { display: grid; grid-template-columns: 20px minmax(0, 1fr) 20px; gap: var(--space-2); align-items: center; width: 100%; min-height: 44px; padding: var(--space-1) var(--space-2); border: 1px solid var(--color-rule); border-radius: var(--radius-inner); background: var(--color-panel); color: var(--color-ink); text-align: left; font-size: var(--text-s); cursor: grab; transition: border-color var(--dur-micro) var(--ease-out), background-color var(--dur-micro) var(--ease-out); }
.lb:hover { border-color: var(--color-edge); background: var(--color-band); }
.lb:active { cursor: grabbing; background: var(--color-band-2); }
.lb .i { color: var(--color-ink-3); }
.lb[aria-grabbed="true"] { border-style: dashed; border-color: var(--color-night); color: var(--color-ink-3); }
.req li { display: flex; align-items: center; gap: var(--space-2); min-height: 32px; font-size: var(--text-s); color: var(--color-ink-2); }
.req .i { width: 16px; height: 16px; color: var(--color-ink-3); }
.cv { overflow-y: auto; padding: var(--space-6); background: var(--color-band); }
.cv-page { margin-inline: auto; background: var(--pv-paper); color: var(--pv-ink); font-family: var(--pv-body); box-shadow: var(--shadow-canvas); container-type: inline-size; }
.cv-page.w-phone { width: 390px; }
.cv-page h3 { font-family: var(--pv-display); font-weight: 400; line-height: 1.15; }
.blk { position: relative; outline: 1px solid transparent; outline-offset: -1px; }
.blk:hover { outline-color: var(--color-edge); }
.blk .btag { position: absolute; top: 0; left: 0; z-index: 1; padding: 0 var(--space-2); background: var(--color-ink-2); color: var(--color-panel); font-family: var(--font-body); font-size: var(--text-xs); opacity: 0; transition: opacity var(--dur-micro) var(--ease-out); }
.blk:hover .btag { opacity: 1; }
.blk.sel { outline: 2px solid var(--color-steel); outline-offset: -2px; }
.blk.sel .btag { display: none; }
.blk.fixed { outline: 1px dashed var(--color-edge); }
.blk.fixed .btag { opacity: 1; display: inline-flex; align-items: center; gap: var(--space-1); background: var(--color-band-2); color: var(--color-ink); }
.blk.fixed .btag .i { width: 12px; height: 12px; }
.bar2 { position: absolute; top: -54px; right: 0; z-index: 2; display: flex; align-items: center; gap: 2px; padding: 2px; border-radius: var(--radius-inner); background: var(--color-steel); color: var(--color-on-night); box-shadow: var(--shadow-float); }
.bar2 button { display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 8px; background: none; color: inherit; cursor: pointer; transition: background-color var(--dur-micro) var(--ease-out); }
.bar2 button:hover { background: var(--color-on-steel-hover); }
.bar2 button:active { background: var(--color-on-steel-active); }
.bar2 button:disabled { opacity: 0.55; cursor: not-allowed; }
.bar2 .grip { cursor: grab; }
.bar2 .nm { padding: 0 var(--space-2); font-size: var(--text-s); font-weight: 600; white-space: nowrap; }
.drop-at { display: flex; align-items: center; gap: var(--space-2); margin: 0 var(--space-4); padding: var(--space-2) 0; color: var(--color-steel); font-family: var(--font-body); font-size: var(--text-s); font-weight: 600; }
.drop-at::before, .drop-at::after { content: ""; flex: 1; height: 3px; border-radius: 2px; background: var(--color-steel); }
.cpad { padding: var(--space-6) var(--space-8); }
.c-hero .ph { aspect-ratio: 21 / 9; border-radius: 0; }
.c-acct { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: end; gap: var(--space-2) var(--space-4); }
.c-acct h3 { font-size: 2rem; }
.c-meta { color: var(--pv-muted); font-size: var(--text-s); }
.c-note { display: flex; justify-content: space-between; gap: var(--space-4); margin-top: var(--space-4); padding: var(--space-2) 0; border-block: 1px solid var(--pv-rule); font-size: var(--text-s); }
.c-sec { display: flex; justify-content: space-between; align-items: baseline; padding-bottom: var(--space-2); margin-bottom: var(--space-4); border-bottom: 1px solid var(--pv-ink); }
.c-sec h3 { font-size: var(--text-l); }
.c-sec h3.fill { font-size: var(--text-s); }
.c-figs { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-4); }
.c-figs b { display: block; font-family: var(--pv-display); font-weight: 400; font-size: 1.5rem; font-variant-numeric: tabular-nums lining-nums; white-space: nowrap; }
.c-figs span { font-size: var(--text-s); color: var(--pv-muted); }
.c-gal { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: var(--space-2); }
.c-gal .ph { aspect-ratio: 3 / 2; border-radius: 0; font-size: var(--text-xs); }
.c-gal .ph:first-child { grid-row: span 2; aspect-ratio: auto; }
.c-gal .ph.warn { outline: 2px solid var(--color-warn); outline-offset: -2px; }
.c-inv li { display: grid; grid-template-columns: 96px minmax(0, 1fr) auto; gap: var(--space-4); align-items: center; padding: var(--space-3) 0; border-top: 1px solid var(--pv-rule); font-size: var(--text-s); }
.c-inv li:first-child { border-top: 0; }
.c-inv .ph { aspect-ratio: 3 / 2; padding: 0; border-radius: 0; }
.c-inv .ph .i, .c-inv .ph b, .c-inv .ph span { display: none; }
.c-inv b { font-family: var(--pv-display); font-weight: 400; font-size: 1.125rem; }
.c-inv .num { font-weight: 600; }
.c-facts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-4); background: var(--pv-rail); }
.c-facts b { display: block; font-family: var(--pv-display); font-weight: 400; font-size: 2rem; font-variant-numeric: tabular-nums lining-nums; }
.c-facts span { font-size: var(--text-s); color: var(--pv-muted); }
.c-band { background: var(--pv-band); color: var(--pv-on-band); }
.c-band .c-meta, .c-band span { color: var(--pv-on-band-2); }
.c-band .big { display: block; font-family: var(--pv-display); font-size: 2.5rem; line-height: 1; font-variant-numeric: tabular-nums lining-nums; }
.c-band .ph { background: var(--pv-band-ph); color: var(--pv-on-band); }
.c-band .ph b { color: var(--pv-on-band); }
.c-slides { display: grid; gap: var(--space-2); }
.c-slides .ph { aspect-ratio: 4 / 3; border-radius: 0; }
.c-dots { display: flex; justify-content: space-between; font-size: var(--text-s); color: var(--pv-muted); }
@container (max-width: 480px) {
  .bar2 .nm { display: none; }
  .c-gal .ph:not(:first-child) b, .c-gal .ph:not(:first-child) span { display: none; }
  .cpad { padding: var(--space-4); }
  .c-hero .ph { aspect-ratio: 4 / 3; }
  .c-figs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .c-figs b { font-size: 1.25rem; }
  .c-facts { grid-template-columns: minmax(0, 1fr); }
  .c-inv li { grid-template-columns: 64px minmax(0, 1fr); }
  .c-inv li .num { grid-column: 2; }
  .c-acct h3 { font-size: 1.75rem; }
}
.set { overflow-y: auto; padding: var(--space-4); border-left: 1px solid var(--color-rule); background: var(--color-panel); display: grid; gap: var(--space-4); align-content: start; }
.set-h { display: flex; justify-content: space-between; align-items: baseline; gap: var(--space-2); padding-bottom: var(--space-2); border-bottom: 1px solid var(--color-rule); }
.set-h h2 { font-size: var(--text-l); }
.set .seg { display: flex; }
.set .seg button { flex: 1; min-height: 44px; padding-inline: var(--space-2); }
.picks { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-2); }
.picks li { display: grid; gap: 2px; font-size: var(--text-xs); color: var(--color-ink-3); }
.picks .ph { aspect-ratio: 3 / 2; padding: 0; }
.picks .ph .i, .picks .ph b, .picks .ph span { display: none; }
.picks .warn { color: var(--color-warn); font-weight: 600; }
.vis { display: flex; gap: var(--space-4); }
.sheet-h, .ebot, .sheet-acts { display: none; }
@media (max-width: 56.25rem) {
  html { scroll-padding-top: 140px; }
  .ed { display: block; height: auto; }
  .etop { position: sticky; top: 0; z-index: var(--z-sticky-nav); flex-wrap: wrap; gap: var(--space-2); padding: var(--space-1) var(--space-2); }
  .etop .back span, .etop .status, .etop .hide-phone { display: none; }
  .etop select { flex: 1; min-width: 0; }
  .lib { display: none; }
  .cv { padding: var(--space-12) 0 calc(var(--space-12) * 7); }
  .cv-page, .cv-page.w-phone { width: 100%; box-shadow: none; }
  .bar2 .nm { display: none; }
  .c-gal .ph:not(:first-child) b, .c-gal .ph:not(:first-child) span { display: none; }
  .set { position: fixed; left: 0; right: 0; bottom: calc(65px + env(safe-area-inset-bottom)); z-index: calc(var(--z-sticky-nav) + 1); max-height: 42dvh; border: 0; border-radius: var(--radius-panel) var(--radius-panel) 0 0; box-shadow: var(--shadow-sheet); }
  .sheet-acts { display: grid; grid-template-columns: 1fr 1fr auto auto; gap: var(--space-2); }
  .sheet-acts .btn { min-height: 44px; padding-inline: var(--space-3); }
  .sheet-h { display: block; justify-self: center; width: 40px; height: 4px; border-radius: 2px; background: var(--color-edge); }
  .ebot { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-2); position: fixed; left: 0; right: 0; bottom: 0; z-index: calc(var(--z-sticky-nav) + 2); padding: var(--space-2) var(--space-3) calc(var(--space-2) + env(safe-area-inset-bottom)); background: var(--color-panel); border-top: 1px solid var(--color-rule); }
  .ebot .btn { min-height: 48px; }
}`;

const LIB = [
  ['Pictures', [['image', 'Hero'], ['grid', 'Picture gallery'], ['image', 'Single picture with caption'], ['split', 'Picture and text'], ['pin', 'Property map picture'], ['logos', 'Logo strip']]],
  ['Text', [['text', 'Text section'], ['quote', 'Quote from the sponsor'], ['facts', 'Key facts strip']]],
  ['People', [['people', 'Team grid with photos']]],
  ['Layout', [['rule', 'Divider'], ['space', 'Spacer']]],
  ['Actions', [['cta', 'Call to action']]]
];

const library = () => `<aside class="lib" aria-labelledby="h-lib">
  <h2 id="h-lib">Add a block</h2>
  <p class="hint">Drag a block onto the page, or choose it to add it after the selected block.</p>
  ${LIB.map(([g, items]) => `<div><h2>${g}</h2><ul>${items.map(([ic, n]) => `<li><button class="lb" type="button"${n === 'Team grid with photos' ? ' aria-grabbed="true"' : ''}>${icon(ic)}<span>${n}</span>${icon('drag')}</button></li>`).join('')}</ul></div>`).join('')}
  <div><h2>Required on this page</h2><p class="hint">Move them and restyle them; they cannot be removed or changed.</p>
    <ul class="req">${['Account and notices', 'Portfolio', 'Investments', 'Latest updates', 'Recent documents'].map((n) => `<li>${icon('lock')}${n}</li>`).join('')}</ul></div>
</aside>`;

const tbar = (name, first) => `<div class="bar2" role="toolbar" aria-label="${name} block"><button class="grip" type="button" aria-label="Drag ${name} to move it; or use Move up and Move down">${icon('drag')}</button><span class="nm">${name}</span><button type="button" aria-label="Move ${name} up"${first ? ' disabled' : ''}>${icon('up')}</button><button type="button" aria-label="Move ${name} down">${icon('down')}</button><button type="button" aria-label="Duplicate ${name}">${icon('copy')}</button><button type="button" aria-label="Delete ${name}">${icon('trash')}</button></div>`;
const tag = (n, fixed) => `<span class="btag">${fixed ? icon('lock') : ''}${n}${fixed ? ' (required)' : ''}</span>`;

function canvasA() {
  return `<div class="cv-page" aria-label="Home, as investors will see it, desktop width">
    <div class="blk c-hero">${tag('Hero')}${ph('Sponsor photo 21:9', 'Home cover picture')}</div>
    <div class="blk cpad">${tag('Text section')}<span class="fill">Welcome message, in the sponsor’s words (optional)</span></div>
    <div class="blk fixed cpad">${tag('Account and notices', true)}<div class="c-acct"><div><h3>Davis Family Trust</h3><span class="c-meta">Account ARR-1001</span></div><span class="c-meta">As of December 7, 2026</span></div>
      <div class="c-note"><span>New documents are available in your Investor Portal</span><span class="c-meta">Nov 3, 2026</span></div></div>
    <div class="blk fixed cpad">${tag('Portfolio', true)}<div class="c-sec"><h3>Portfolio</h3></div>
      <div class="c-figs"><div><b>$425,000</b><span>Contributed</span></div><div><b>$425,000</b><span>Commitment</span></div><div><b>$206,750</b><span>Distributed</span></div><div><b>$358,495</b><span>Current value</span></div></div></div>
    <div class="blk sel cpad" id="sel" style="margin-top:var(--space-16)">${tag('Picture gallery')}${tbar('Picture gallery')}<div class="c-sec"><h3 class="fill">Heading, in the sponsor’s words (optional)</h3></div>
      <div class="c-gal">${ph('Sponsor photo 3:2', 'Gallery picture 1')}${ph('3:2', 'Picture 2')}${ph('3:2', 'Picture 3', { cls: 'warn' })}${ph('3:2', 'Picture 4')}${ph('3:2', 'Picture 5')}</div></div>
    <p class="drop-at" role="status">Team grid with photos: release to place it here</p>
    <div class="blk fixed cpad">${tag('Investments', true)}<div class="c-sec"><h3>Investments</h3></div>
      <ul class="c-inv"><li>${ph('', '')}<b>The Residences at Cedar Row</b><span class="num">$107,403.67</span></li><li>${ph('', '')}<b>Ashwell Ridge Medical Office DST</b><span class="num">$251,091.66</span></li></ul></div>
    <div class="blk c-facts cpad">${tag('Key facts strip')}<div><b>$410M</b><span>Property acquired</span></div><div><b>2,150</b><span>Apartment units</span></div><div><b>2011</b><span>Founded</span></div></div>
  </div>`;
}

function canvasB() {
  return `<div class="cv-page w-phone" aria-label="Home, as investors will see it, phone width">
    <div class="blk fixed c-band cpad">${tag('Account and notices', true)}<h3 style="font-size:1.5rem">Davis Family Trust</h3><span class="c-meta">Account ARR-1001</span>
      <p style="margin-top:var(--space-4)"><span>Total value</span><span class="big">$565,245</span></p></div>
    <div class="blk c-band c-hero">${tag('Hero')}${ph('Sponsor photo 4:3', 'Home cover picture')}</div>
    <div class="blk sel cpad" id="sel" style="margin-top:var(--space-16)">${tag('Picture gallery')}${tbar('Picture gallery')}
      <div class="c-slides">${ph('Sponsor photo 4:3', 'Gallery picture 1 of 5, slideshow')}<div class="c-dots"><span class="fill">Caption, in the sponsor’s words</span><span class="num">1 of 5</span></div></div></div>
    <div class="blk fixed cpad">${tag('Portfolio', true)}<div class="c-sec"><h3>Portfolio</h3></div>
      <div class="c-figs"><div><b>$425,000</b><span>Contributed</span></div><div><b>$425,000</b><span>Commitment</span></div><div><b>$206,750</b><span>Distributed</span></div><div><b>$358,495</b><span>Current value</span></div></div></div>
    <p class="drop-at" role="status">Team grid with photos: release to place it here</p>
    <div class="blk fixed cpad">${tag('Investments', true)}<div class="c-sec"><h3>Investments</h3></div>
      <ul class="c-inv"><li>${ph('', '')}<b>The Residences at Cedar Row</b><span class="num">$107,403.67</span></li><li>${ph('', '')}<b>Ashwell Ridge Medical Office DST</b><span class="num">$251,091.66</span></li></ul></div>
  </div>`;
}

const settings = (v) => `<aside class="set" aria-labelledby="h-set">
  <span class="sheet-h" aria-hidden="true"></span>
  <div class="set-h"><h2 id="h-set">Picture gallery</h2><span class="hint">Block 5 of 9</span></div>
  <div class="sheet-acts" role="group" aria-label="Move or remove this block"><button class="btn" type="button">${icon('up')}Move up</button><button class="btn" type="button">${icon('down')}Move down</button><button class="btn" type="button" aria-label="Duplicate Picture gallery">${icon('copy')}</button><button class="btn btn-bad" type="button" aria-label="Delete Picture gallery">${icon('trash')}</button></div>
  <fieldset><legend>Layout</legend><div class="seg" role="group"><button type="button" aria-pressed="${v === 'a'}">Grid</button><button type="button" aria-pressed="${v === 'b'}">Slideshow</button><button type="button" aria-pressed="false">Masonry</button></div></fieldset>
  <fieldset><legend>Pictures, 5 of 12</legend><ul class="picks">${[1, 2, 3, 4, 5].map((n) => `<li>${ph('', '')}<span class="${n === 3 ? 'warn' : ''}">${n === 3 ? 'Lower resolution' : 'Picture ' + n}</span></li>`).join('')}</ul>
    <div class="row"><button class="btn" type="button">${icon('image')}Choose from your pictures</button><button class="btn" type="button">Focal point and description</button></div></fieldset>
  <div class="field"><label for="gh">Heading (optional)</label><input id="gh" type="text" maxlength="80"></div>
  <fieldset><legend>Background</legend><div class="seg" role="group"><button type="button" aria-pressed="true">None</button><button type="button" aria-pressed="false">Color</button><button type="button" aria-pressed="false">Picture</button><button type="button" aria-pressed="false">Tint</button></div></fieldset>
  <fieldset><legend>Spacing</legend><div class="seg" role="group"><button type="button" aria-pressed="false">Compact</button><button type="button" aria-pressed="true">Standard</button><button type="button" aria-pressed="false">Generous</button></div></fieldset>
  <fieldset><legend>Width</legend><div class="seg" role="group"><button type="button" aria-pressed="true">Page</button><button type="button" aria-pressed="false">Wide</button><button type="button" aria-pressed="false">Full</button></div></fieldset>
  <fieldset><legend>Alignment</legend><div class="seg" role="group"><button type="button" aria-pressed="true">Left</button><button type="button" aria-pressed="false">Center</button></div></fieldset>
  <fieldset><legend>Show on</legend><div class="vis"><label class="check"><input type="checkbox" checked><span>Phones</span></label><label class="check"><input type="checkbox" checked><span>Desktops</span></label></div></fieldset>
  <ul class="report"><li><span>Text on this background</span><span class="num">${v === 'a' ? '17.1:1' : '16.0:1'}</span><span class="ok">Pass</span></li></ul>
  <div class="row"><button class="btn" type="button">${icon('copy')}Duplicate</button><button class="btn btn-bad" type="button">${icon('trash')}Delete block</button></div>
</aside>`;

function editor(v) {
  const body = `<div class="ed">
  <header class="etop">
    <a class="back" href="#brand-pages">${icon('back')}<span>Brand Studio</span></a>
    <label class="vh-lab" for="pg">Page</label>
    <select id="pg"><option>Home</option><option>The Residences at Cedar Row</option><option>Ashwell Ridge Medical Office DST</option><option>Documents</option><option>Distributions</option><option>Messages</option><option>Account</option><option>Sign-in page</option><option>About us (custom page)</option><option>Add a page</option></select>
    <div class="seg hide-phone" role="group" aria-label="Width"><button type="button" aria-pressed="${v === 'a'}">${icon('desktop')}Desktop</button><button type="button" aria-pressed="${v === 'b'}">${icon('phone')}Phone</button></div>
    <button class="iconbtn" type="button" aria-label="Undo">${icon('undo')}</button>
    <button class="iconbtn" type="button" aria-label="Redo" disabled>${icon('redo')}</button>
    <span class="sp"></span>
    <span class="status" role="status">Draft saved. 4 changes not published.</span>
    <button class="btn hide-phone" type="button">${icon('eye')}Preview as an investor</button>
    <button class="btn hide-phone" type="button">Save draft</button>
    <button class="btn btn-primary hide-phone" type="button">Publish</button>
  </header>
  ${library()}
  <main class="cv" id="main">${v === 'a' ? canvasA() : canvasB()}</main>
  ${settings(v)}
  <nav class="ebot" aria-label="Page creator"><button class="btn" type="button">${icon('plus')}Add block</button><button class="btn" type="button">${icon('eye')}Preview</button><button class="btn btn-primary" type="button">Publish</button></nav>
</div>`;
  return S.page(v, `Direction ${v.toUpperCase()}: the page creator, Home`, `Phase 19 mockup: the Brand Studio page creator for the investor Home, ${v === 'a' ? 'desktop width' : 'phone width'} canvas, with the block library, the selected block's toolbar and settings, and the required areas.`, body)
    .replace(/<style>\n\/\* Hallmark · shape[\s\S]*?\*\/(?:\n\/\* Hallmark[^\n]*)*/, '<style>\n' + stamp(v))
    .replace('  .rail { position: sticky; top: 0;', '  .rail { position: static;')
    .replace('</style>', ED_CSS + '\n.fill { display: inline-block; padding: var(--space-1) var(--space-2); border: 1px dashed var(--color-edge); border-radius: var(--space-1); color: var(--pv-muted); font-family: var(--font-body); font-size: var(--text-s); }\n</style>');
}

module.exports = { 'x_direction-a__editor': () => editor('a'), 'x_direction-b__editor': () => editor('b') };
