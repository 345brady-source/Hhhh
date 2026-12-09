// gate: browser
// last "LAYOUTS19: PASS (parts run: 6)"
// LAYOUTS19 (plan 19-29; 19-26 Layout rules L4, L6, L8, L9; BR-02, BR-04, BR-11, BR-18, BR-24, BR-25, BR-01, BR-27): the check
// each of the ten layout plans (19-32 .. 19-41) turns green for its layout. Every screen is opened by layoutlib19.open:
// diy.html in the sandboxed frame that refuses every connection, Kestrel Bay as Davis Family Trust, clock 2026-12-07,
// tenant.theme.layout set before the page's scripts run.
// Parts:
//   own       for each layout: its stylesheet assets/css/layout-<key>.css sets --lay-key to its key on body.lay-<key>; every L6
//             token is set in both appearance blocks (the own-scheme block (a); the other-scheme block (b) written twice, under
//             the :root data-theme selector and inside the prefers-color-scheme media query); NS.layout.impl(key).home is a
//             function; the CSS passes the L6 scoping lint (every selector prefixed body.edition-diy.lay-<key>, optionally
//             after the :root data-theme prefix, and aimed inside .ip or .pt-auth; the token blocks only as (a) / (b), plus one :root palette of --<p>-l-*/--<p>-d-* literals; no
//             @import, @font-face, url() or colour literal outside them) and assets/js/layout-<key>.js the L6 script lint
//             (it registers '<key>'; no NS.state, tenant, ws, document, innerHTML, fetch, eval, Function, setTimeout)
//   screens   every L9 screen at 1280, 1024 and 390, light and dark, photos 'mock': lib19.floors empty, overflow 0, tabular
//             empty, one main, noVendor, no request outside the page's origin; on investor-frame screens aria-current on the
//             current tab; no layout label of L2 drawn (a label counts only when it is in this tree's visible text of the
//             screen and not in the base tree's: layoutlib19.baseText); on investor-frame screens at 1280 the header keyboard
//             order (Tab from the top: the skip link when there is one, the lockup, each tab in navigation order, Ask me
//             anything, then the investor's menu or Sign out, each with a visible focus ring) and Help (Ask me anything opens
//             the help panel with focus inside it; Escape closes it and returns focus to Ask me anything); 19-31 (moved from
//             FRAME19): Ask me anything focused by Tab shows a 2px solid ring in the header's focus colour (--ip-h-focus),
//             offset 2px, with no transition on the outline, and Space opens Help as Enter does; at 1024 the
//             navigation is reachable and nothing overlaps in the header
//   photos    'mock': every photo slot the layout's mockup has (layoutlib19.mockSlots; a layout not built yet draws the
//             default composition: the cover when placed, and the investment rows) is drawn, loaded (naturalWidth > 0) and at
//             least 56px on its short side, and no slot the mockup lacks is drawn; 'none' and 'broken': no [data-slot] in
//             main, emptyBlocks empty, ip-nocover on .ip-home and ip-nopic present (1280 and 390)
//   facts     Home holds every figure value of NS.layout.model, every investment name and every action (each investment's
//             link, each recent document's open-doc control) once or more; with a published Home document holding a Text block
//             after 'portfolio' and a Quote block after 'investments', each block is drawn once, as a direct child between
//             sections, right after the last section whose data-area is the area it follows (that section's outermost box of
//             the same area, climbing through wrappers without an area such as a list's li and ol; one assertion per
//             layout); fix-inv-area: the Quote block after 'investments' has no ancestor of that area (nor an li, ol or ul)
//             and its top is at or below the foot of every box of that area, at 1280 and at 390, and with Home's Investments
//             drawn as each of rows, plates and cards (19-48) at 1280 and 390;
//             19-44 (ruling B4): on Investments, one investment, Distributions, Documents, Updates, Messages and Account a
//             published document with a Text block after the page's first area draws it once, right after the last section
//             of that area, between sections; with the document removed the block is gone and the page's text is the text
//             with no document; an 'investment:<id>' document shows on that investment and not on the second one
//   honours   the layout's LAYOUTS honours list (L4): type (tenant.font 'franklin' -> the body face Public Sans), color
//             (#7A2E3A / #B38B59 change --lay-accent and the current tab marker or a link underline takes it), buttons
//             (Outlined draws outlined), density (compact vs generous changes .ip-num row padding), phoneNav (tabs, strip and
//             menu each draw their navigation at 390), footer (two links show), logo (the logo image shows in the mast),
//             appearance (light, dark and system with the device emulated both ways switch --lay-bg between the layout's
//             two blocks; in dark, Dark and Follow device on a dark device, --lay-bg equals the layout's own dark value as its
//             stylesheet declares it, var() resolved through its :root palette: the default dark never stands in), corners
//             (Square vs Round changes a button's radius; for bento the first Home section that draws a
//             surface changes its radius too, never to 0, and a tile held at one radius is caught),
//             headerColor (White / Brand color / Graphite change --lay-mast-bg where LAYOUTS mastSurface is true, and
//             nothing where it is false)
//   contrast  photos 'white' and 'black', light and dark: every text box over a photo >= 4.5:1 (3:1 at 24px and larger)
//             measured on the screenshot's pixels, and every other text node >= 4.5:1 on its computed ground; office in
//             dark appearance and Night Desk in both schemes also FRAME19's floors (ink on paper >= 16:1 under a dark device,
//             >= 15:1 under Appearance Dark; muted >= 8.3:1; --brand-text >= 4.5:1)
//   NODE_PATH=$(npm root -g) node layouts19.js [--only own,screens,photos,facts,honours,contrast] [--layouts k1,k2]
//     [--screens s1,s2]   (screens part only; default every L9 screen)
// Chromium with the iPhone 13 profile stands in for WebKit on the phone.
// The last line is "LAYOUTS19: PASS (parts run: N)" or "LAYOUTS19: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const Z = require('./layoutlib19.js');

const Y = Z.Y;
const X = Z.X;
const L = X.L;
const ROOT = X.ROOT;

const argv = process.argv.slice(2);
const arg = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] || '' : '');
const list = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const KEYS = list(arg('--layouts')).length ? list(arg('--layouts')) : Z.KEYS.slice();
const FRAME_SCREENS = ['home', 'investments', 'investment', 'subscribe', 'distributions', 'documents', 'updates', 'messages', 'account', 'custom-page'];
const FLOW_SCREENS = ['signin', 'signin-code', 'reset', 'accept', 'invite', 'coinvestor', 'activation', 'join', 'esign', 'dataroom', 'taxdoc'];
const L9 = FRAME_SCREENS.concat(FLOW_SCREENS);
const SCREENS = list(arg('--screens')).length ? list(arg('--screens')) : L9;
const TOKENS = ['--lay-key', '--lay-bg', '--lay-surface', '--lay-surface-2', '--lay-ink', '--lay-ink-2', '--lay-muted', '--lay-line', '--lay-rule', '--lay-dark', '--lay-on-dark', '--lay-on-dark-2', '--lay-panel-radius', '--lay-shadow', '--lay-mast-bg'];
const OUT = () => {
  const d = path.join(L.OUT, 'layouts19');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([[/^.*\.png$/, 'The ten investor layouts (plan 19-29 LAYOUTS19): the name says layout, screen, width and appearance (this tree)']]);

const bad = KEYS.filter((k) => Z.KEYS.indexOf(k) < 0);
if (bad.length) {
  console.log(`FAIL unknown layout: ${bad.join(', ')} (this tree's LAYOUTS: ${Z.KEYS.join(', ') || 'none'})`);
  console.log('LAYOUTS19: FAIL (parts run: 0) - arguments');
  process.exit(1);
}
const badS = SCREENS.filter((s) => L9.indexOf(s) < 0);
if (badS.length) {
  console.log(`FAIL unknown screen: ${badS.join(', ')} (L9: ${L9.join(', ')})`);
  console.log('LAYOUTS19: FAIL (parts run: 0) - arguments');
  process.exit(1);
}
console.log('NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner\'s iPhone check covers Safari');

const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const close = (A) => A.context.close().catch(() => {});
const errs = (A) => A.errors.slice(0, 3);
const hasLayout = (fr) => ev(fr, () => !!(window.CVPortal && window.CVPortal.layout && typeof window.CVPortal.layout.renderHome === 'function'));
const implOf = (fr, k) => ev(fr, (k) => {
  const NS = window.CVPortal;
  const r = NS.layout && NS.layout.impl ? NS.layout.impl(k) : null;
  return { registry: !!(NS.layout && NS.layout.impl), home: !!(r && typeof r.home === 'function') };
}, k);
async function go(fr, h, wait) {
  await fr.evaluate((h) => (location.hash = h), h);
  await fr.waitForTimeout(wait || 600);
  await fr.evaluate(() => (document.fonts ? document.fonts.ready : null)).catch(() => {});
}
/** Re-reads the workspace's tenant after a change made in the page, then draws the page again. */
const setTenant = (fr, fn, a) =>
  fr.evaluate(
    ({ src, a }) => {
      const NS = window.CVPortal;
      const f = new Function('t', 'a', `return (${src})(t, a);`);
      f(NS.state.ws.tenant, a);
      NS.app.save(true);
      if (NS.app.applyAppearance) NS.app.applyAppearance();
      NS.app.render();
    },
    { src: fn.toString(), a: a === undefined ? null : a }
  );

/* ---------- own: the static lints ---------- */
function stripComments(s) {
  return String(s).replace(/\/\*[\s\S]*?\*\//g, ' ');
}
/** [{ media, selector, body }] of a stylesheet (one level of @media). */
function rules(css) {
  const out = [];
  const src = stripComments(css);
  let i = 0;
  const block = (from) => {
    let d = 0;
    for (let j = from; j < src.length; j++) {
      if (src[j] === '{') d++;
      else if (src[j] === '}') {
        d--;
        if (d === 0) return j;
      }
    }
    return src.length;
  };
  while (i < src.length) {
    const open = src.indexOf('{', i);
    if (open < 0) break;
    const head = src.slice(i, open).trim();
    const end = block(open);
    if (/^@media/.test(head)) {
      const inner = src.slice(open + 1, end);
      rules(inner).forEach((r) => out.push({ media: head, selector: r.selector, body: r.body, at: r.at }));
    } else out.push({ media: '', selector: head, body: src.slice(open + 1, end), at: head.startsWith('@') ? head : '' });
    i = end + 1;
  }
  return out;
}
const COLOUR = /#[0-9a-f]{3,8}\b|\b(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color)\(/i;
function cssLint(key, css) {
  const fails = [];
  const scheme = key === 'nightdesk' ? 'dark' : 'light';
  const other = scheme === 'dark' ? 'light' : 'dark';
  const base = `body.edition-diy.lay-${key}:not(.mode-console)`;
  const A = base;
  const B1 = `:root[data-theme="${other}"] ${base}`;
  const B2 = `:root:not([data-theme="${scheme}"]) ${base}`;
  const MEDIA = `@media (prefers-color-scheme: ${other})`;
  const norm = (s) => s.replace(/\s+/g, ' ').replace(/'/g, '"').trim();
  const R = rules(css);
  if (/@import|@font-face/i.test(stripComments(css))) fails.push('an @import or @font-face');
  if (/url\(/i.test(stripComments(css))) fails.push('a url()');
  const decl = (body) => {
    const o = {};
    body.split(';').forEach((d) => {
      const m = /^\s*(--[a-z0-9-]+)\s*:\s*([\s\S]+?)\s*$/i.exec(d);
      if (m) o[m[1]] = m[2];
    });
    return o;
  };
  const blockA = R.filter((r) => !r.media && norm(r.selector) === A);
  const blockB1 = R.filter((r) => !r.media && norm(r.selector) === B1);
  const blockB2 = R.filter((r) => norm(r.media) === MEDIA && norm(r.selector) === B2);
  const need = (name, bl) => {
    if (bl.length !== 1) return fails.push(`token block ${name}: ${bl.length} found (exactly one wanted)`);
    const d = decl(bl[0].body);
    const miss = TOKENS.filter((t) => !(t in d));
    if (miss.length) fails.push(`token block ${name} lacks ${miss.join(', ')}`);
    return d;
  };
  const dA = need('(a)', blockA);
  const dB1 = need('(b) under :root[data-theme]', blockB1);
  const dB2 = need('(b) inside prefers-color-scheme', blockB2);
  if (dA && typeof dA === 'object' && (dA['--lay-key'] || '').replace(/['"]/g, '') !== key) fails.push(`--lay-key in (a) is ${dA['--lay-key'] || '(none)'}, not ${key}`);
  if (dB1 && dB2 && typeof dB1 === 'object' && typeof dB2 === 'object' && JSON.stringify(dB1) !== JSON.stringify(dB2)) fails.push('the two (b) blocks differ');
  // orchestrator (Dec 8; SLOPLINT19 vs L6): Hallmark takes colour literals only in an html/:root token rule, so a layout
  // may also hold ONE palette rule: selector exactly :root, outside any @media, every declaration a custom property named
  // --<p>-l-* (light) or --<p>-d-* (dark), all with one prefix <p> that is not lay. Its values are the literals the token
  // blocks (a)/(b) then read with var(). Old: literals only in (a)/(b). New: also in this palette rule.
  const PAL_NAME = /^--([a-z]+)-[ld]-[a-z0-9-]+$/;
  const palette = R.filter((r) => !r.media && !r.at && norm(r.selector) === ':root');
  if (palette.length > 1) fails.push(`palette rule :root: ${palette.length} found (one at most)`);
  palette.forEach((r) => {
    const names = r.body.split(';').map((d) => d.trim()).filter(Boolean).map((d) => (/^(--[a-z0-9-]+)\s*:/i.exec(d) || [])[1] || d.slice(0, 30));
    const bad = names.filter((n) => !PAL_NAME.test(n));
    if (bad.length) fails.push(`palette rule :root holds more than --<p>-l-*/--<p>-d-* properties: ${bad.slice(0, 3).join(', ')}`);
    const pre = new Set(names.filter((n) => PAL_NAME.test(n)).map((n) => PAL_NAME.exec(n)[1]));
    if (pre.size > 1 || pre.has('lay')) fails.push(`palette rule :root: one prefix wanted, not lay (${Array.from(pre).join(', ')})`);
  });
  const tokenRule = (r) => blockA.indexOf(r) >= 0 || blockB1.indexOf(r) >= 0 || blockB2.indexOf(r) >= 0 || palette.indexOf(r) >= 0;
  const PREFIX = new RegExp(`^(?:(?::root\\[data-theme="(?:light|dark)"\\]|:root:not\\(\\[data-theme="(?:light|dark)"\\]\\)) )?body\\.edition-diy\\.lay-${key}(?::not\\(\\.mode-console\\))? (.+)$`);
  R.forEach((r) => {
    if (tokenRule(r)) return;
    if (r.at) return fails.push(`an at-rule other than @media: ${r.at.slice(0, 60)}`);
    if (r.media && !/^@media\b/.test(r.media)) return fails.push(`an at-rule: ${r.media.slice(0, 60)}`);
    r.selector.split(',').forEach((sel) => {
      const s = norm(sel);
      const m = PREFIX.exec(s);
      if (!m) return fails.push(`selector not prefixed body.edition-diy.lay-${key}: ${s.slice(0, 90)}`);
      if (!/(^|[\s>+~(])\.(?:ip|pt-auth|pt)(?![\w-])/.test(m[1]) && !/\.pt-auth(?![\w-])/.test(m[1])) fails.push(`selector not aimed inside .ip or .pt-auth: ${s.slice(0, 90)}`);
    });
    if (COLOUR.test(r.body)) fails.push(`a colour literal outside the token blocks: ${norm(r.selector).slice(0, 60)} { ${(COLOUR.exec(r.body) || [''])[0]} }`);
    if (/--lay-[a-z0-9-]+\s*:/.test(r.body)) fails.push(`a token set outside the token blocks: ${norm(r.selector).slice(0, 60)}`);
  });
  return fails;
}
const FORBID = [['NS.state', /\bNS\s*\.\s*state\b/], ['tenant', /\btenant\b/], ['ws', /\bws\b/], ['document', /\bdocument\b/], ['innerHTML', /\binnerHTML\b/], ['fetch', /\bfetch\b/], ['eval', /\beval\b/], ['Function', /\bFunction\b/], ['setTimeout', /\bsetTimeout\b/], ['setInterval', /\bsetInterval\b/], ['window.', /\bwindow\s*\.\s*(?!CVPortal\b)/]];
function jsLint(key, js) {
  const fails = [];
  const src = stripComments(js).replace(/\/\/[^\n]*/g, ' ');
  if (!new RegExp(`NS\\.layout\\.register\\(\\s*'${key}'`).test(src)) fails.push(`no NS.layout.register('${key}', ...)`);
  FORBID.forEach(([name, re]) => {
    if (re.test(src)) fails.push(`uses ${name}`);
  });
  return fails;
}

/* ---------- facts: what Home must hold ---------- */
const factsOf = (fr) =>
  ev(fr, () => {
    const NS = window.CVPortal;
    const K = NS.portalKit && NS.portalKit.homeParts;
    if (!NS.layout || !K) return { error: 'no NS.layout or NS.portalKit.homeParts' };
    const v = K.vm();
    const inv = K.viewer();
    const m = NS.layout.model(v, inv);
    const dec = (s) => {
      const t = document.createElement('textarea');
      t.innerHTML = String(s == null ? '' : s);
      return t.value.replace(/\s+/g, ' ').trim();
    };
    const main = document.querySelector('main');
    const text = (main ? main.innerText : '').replace(/\s+/g, ' ');
    const figs = [];
    if (m.total) figs.push(m.total.value, m.total.multiple);
    m.figures.forEach((f) => figs.push(f.value));
    m.investments.forEach((i) => figs.push(i.invested, i.distributions, i.value));
    const want = figs.map(dec).filter(Boolean);
    const missingFigs = want.filter((f) => text.indexOf(f) < 0);
    const missingNames = m.investments.map((i) => dec(i.name)).filter((n) => text.indexOf(n) < 0);
    const acts = m.investments.map((i) => `a[href="#investment-${i.id}"]`).concat(m.docList.slice(0, 4).map((d) => `[data-action="open-doc"][data-id="${d.id}"]`));
    const missingActs = acts.filter((s) => !main || !main.querySelector(s));
    return { figures: want.length, names: m.investments.length, actions: acts.length, missingFigs, missingNames, missingActs };
  });
const BLOCK_DOC = (areas, invVariant) => {
  const blocks = [];
  areas.forEach((a) => {
    blocks.push(Object.assign({ id: `f-${a}`, type: 'fixed', area: a }, a === 'investments' && invVariant ? { variant: invVariant } : {}));
    if (a === 'portfolio') blocks.push({ id: 'b-p19-text', type: 'text', variant: 'one-column', heading: 'A note from the firm', text: 'We report to every investor each quarter.' });
    if (a === 'investments') blocks.push({ id: 'b-p19-quote', type: 'quote', variant: 'rule', quote: 'Steady income from real businesses.', who: 'The investment team', pictures: [] });
  });
  return { version: 1, page: 'home', blocks };
};
const blockPlaces = (fr) =>
  ev(fr, () => {
    const home = document.querySelector('.ip-home');
    if (!home) return { error: 'no .ip-home' };
    const one = (id, area) => {
      const els = Array.from(home.querySelectorAll(`[data-id="${id}"]`)).filter((x) => x.classList.contains('ip-block'));
      if (els.length !== 1) return { id, count: els.length, ok: false };
      const b = els[0];
      const secs = Array.from(home.querySelectorAll(`section[data-area="${area}"]`)).filter((s) => !s.closest('.ip-block'));
      let last = secs[secs.length - 1] || null;
      // fix-inv-area: the area's outermost box holding that section, climbing through wrappers without an area (a list
      // row's li and its ol), never through one of another area. Until fix-inv-area this climbed only through parents of
      // the same area, so a block drawn inside the last investment row's li passed.
      for (let e = last && last.parentElement; e && e !== home && home.contains(e); e = e.parentElement) {
        if (!e.hasAttribute('data-area')) continue;
        if (e.getAttribute('data-area') !== area) break;
        last = e;
      }
      const prev = b.previousElementSibling;
      const parentHasSections = Array.from(b.parentElement.children).some((c) => c.tagName === 'SECTION' && c.hasAttribute('data-area'));
      // drawn outside the area: no box of the area holds the block
      let inside = '';
      for (let e = b.parentElement; e && e !== home && !inside; e = e.parentElement) if (e.getAttribute('data-area') === area || /^(LI|OL|UL)$/.test(e.tagName)) inside = `${e.tagName.toLowerCase()}${e.className ? '.' + String(e.className).trim().split(/\s+/).join('.') : ''}`;
      // and below it on the screen: the block's top at or below the bottom of every box of the area
      const boxes = Array.from(home.querySelectorAll(`[data-area="${area}"]`)).filter((x) => !x.closest('.ip-block') && x.getClientRects().length);
      const foot = Math.max(...boxes.map((x) => x.getBoundingClientRect().bottom), -Infinity);
      const top = b.getBoundingClientRect().top;
      const below = top >= foot - 1;
      return { id, count: 1, ok: !!last && prev === last && parentHasSections && !inside && below, inside: inside || 'no', top: Math.round(top), foot: Math.round(foot), prev: prev ? `${prev.tagName.toLowerCase()}[data-area=${prev.getAttribute('data-area')}]` : '(none)' };
    };
    return { text: one('b-p19-text', 'portfolio'), quote: one('b-p19-quote', 'investments') };
  });

/* ---------- facts on every other investor-frame page (plan 19-44, ruling B4) ---------- */
const PAGE_KEYS = ['investments', 'investment', 'distributions', 'documents', 'updates', 'messages', 'account'];
const PAGE_TEXT = 'Our quarterly letter is out.';
/** A published document for pageKey: every fixed area in order, a Text block right after the first. */
const PAGE_DOC = (pageKey, areas) => {
  const blocks = [];
  areas.forEach((a, i) => {
    blocks.push({ id: `f-${a}`, type: 'fixed', area: a });
    if (i === 0) blocks.push({ id: 'b-p19-page', type: 'text', variant: 'one-column', heading: '', text: PAGE_TEXT });
  });
  return { version: 1, page: pageKey, blocks };
};
const publish = (fr, key, doc) =>
  setTenant(fr, (t, a) => {
    t.pages = Object.assign({}, t.pages);
    t.pages.published = Object.assign({}, t.pages.published);
    if (a.doc) t.pages.published[a.key] = a.doc;
    else delete t.pages.published[a.key];
  }, { key, doc: doc || null });
const mainText = (fr) => ev(fr, () => ((document.querySelector('main') || {}).innerText || '').replace(/\s+/g, ' ').trim());
/** Where the page's Text block is: count, and whether it sits right after the last section of `area` among sections. */
const pagePlace = (fr, area) =>
  ev(fr, (area) => {
    const main = document.querySelector('main');
    if (!main) return { error: 'no main' };
    const els = Array.from(main.querySelectorAll('[data-id="b-p19-page"]')).filter((x) => x.classList.contains('ip-block'));
    if (els.length !== 1) return { count: els.length, ok: false, prev: '(none)', next: '(none)' };
    const b = els[0];
    const secs = Array.from(main.querySelectorAll(`section[data-area="${area}"]`)).filter((s) => !s.closest('.ip-block'));
    let last = secs[secs.length - 1] || null;
    while (last && last.parentElement && main.contains(last.parentElement) && last.parentElement.getAttribute('data-area') === area) last = last.parentElement;
    const prev = b.previousElementSibling;
    const next = b.nextElementSibling;
    const isSec = (e) => !!e && e.tagName === 'SECTION' && e.hasAttribute('data-area');
    const laterAreas = next ? isSec(next) || next.classList.contains('ip-block') : true;
    const desc = (e) => (e ? `${e.tagName.toLowerCase()}[data-area=${e.getAttribute('data-area')}]` : '(none)');
    return { count: 1, ok: !!last && prev === last && isSec(prev) && laterAreas, prev: desc(prev), next: desc(next) };
  }, area);

/* ---------- colours ---------- */
const varsOf = (fr, names) =>
  ev(fr, (names) => {
    const s = getComputedStyle(document.body);
    const o = {};
    names.forEach((n) => (o[n] = s.getPropertyValue(n).trim()));
    return o;
  }, names);
/** A CSS colour (any syntax the browser knows) as rgb(), read through a probe element. */
const rgbOf = (fr, list) =>
  ev(fr, (list) => {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    const x = c.getContext('2d', { willReadFrequently: true });
    return list.map((v) => {
      if (!v) return '';
      x.clearRect(0, 0, 1, 1);
      x.fillStyle = '#000';
      x.fillStyle = v;
      x.fillRect(0, 0, 1, 1);
      const d = x.getImageData(0, 0, 1, 1).data;
      return `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
    });
  }, list);
/** Every text node not over a photo: its colour against its effective ground (the nearest opaque background). */
const textGrounds = (fr) =>
  ev(fr, () => {
    const out = [];
    const pics = Array.from(document.querySelectorAll('[data-slot] img')).map((i) => i.getBoundingClientRect());
    const over = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const cv0 = document.createElement('canvas');
    cv0.width = cv0.height = 1;
    const cx = cv0.getContext('2d', { willReadFrequently: true });
    const ground = (el) => {
      let e = el;
      while (e) {
        const s = getComputedStyle(e);
        if (s.backgroundImage && s.backgroundImage !== 'none' && !/gradient/.test(s.backgroundImage)) return null;
        cx.clearRect(0, 0, 1, 1);
        cx.fillStyle = 'rgba(0, 0, 0, 0)';
        cx.fillStyle = s.backgroundColor;
        cx.fillRect(0, 0, 1, 1);
        if (cx.getImageData(0, 0, 1, 1).data[3] > 242) return s.backgroundColor;
        e = e.parentElement;
      }
      return getComputedStyle(document.documentElement).backgroundColor || 'rgb(255, 255, 255)';
    };
    // every colour as rgb() through a canvas (computed colours can be oklch() or color())
    const rgb = (v) => {
      cx.clearRect(0, 0, 1, 1);
      cx.fillStyle = '#000';
      cx.fillStyle = v;
      cx.fillRect(0, 0, 1, 1);
      const d = cx.getImageData(0, 0, 1, 1).data;
      return `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
    };
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement;
      if (!el || el.closest('script, style, #demo, .sr-only, [aria-hidden="true"]')) continue;
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.right < 0) continue;
      if (pics.some((p) => over(r, p))) continue;
      const g = ground(el);
      if (!g) continue;
      const size = parseFloat(s.fontSize);
      const bold = parseInt(s.fontWeight, 10) >= 700;
      out.push({ text: n.nodeValue.trim().slice(0, 40), color: rgb(s.color), ground: rgb(g), need: size >= 24 || (bold && size >= 18.66) ? 3 : 4.5 });
    }
    return out;
  });
function ratio(a, b) {
  try {
    return X.contrast(a, b);
  } catch (e) {
    return 0;
  }
}

/* ---------- the layout's own dark ground, as its stylesheet declares it ---------- */
/**
 * { value, why }: the --lay-bg of the layout's dark token block (the light layouts' (b) block under :root[data-theme="dark"];
 * Night Desk's own-scheme block (a)), with var(--x) resolved through the stylesheet's own `:root` palette rule; value ''
 * (and why) when the stylesheet has no such block (a layout not built yet).
 */
function ownDarkBg(key) {
  const file = path.join(ROOT, `assets/css/layout-${key}.css`);
  if (!fs.existsSync(file)) return { value: '', why: 'no stylesheet' };
  const R = rules(fs.readFileSync(file, 'utf8'));
  const norm = (s) => s.replace(/\s+/g, ' ').replace(/'/g, '"').trim();
  const base = `body.edition-diy.lay-${key}:not(.mode-console)`;
  const sel = key === 'nightdesk' ? base : `:root[data-theme="dark"] ${base}`;
  const decl = (body, name) => {
    const m = new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+?)\\s*(?:;|$)`).exec(body);
    return m ? m[1] : '';
  };
  const block = R.find((r) => !r.media && norm(r.selector) === sel);
  if (!block) return { value: '', why: 'no dark token block' };
  let v = decl(block.body, '--lay-bg');
  if (!v) return { value: '', why: 'its dark block sets no --lay-bg' };
  const palette = R.filter((r) => !r.media && norm(r.selector) === ':root');
  for (let i = 0; i < 4; i++) {
    const m = /^var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)$/.exec(v);
    if (!m) break;
    const hit = palette.map((r) => decl(r.body, m[1])).find(Boolean);
    if (!hit) break;
    v = hit;
  }
  return { value: v, why: '' };
}
/** A value that may still be var(--x) (a token another stylesheet defines) resolved on the page's :root; else as given. */
const resolveVar = (fr, v) =>
  ev(fr, (v) => {
    const m = /^var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)$/.exec(v);
    return m ? getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim() || v : v;
  }, v);

/* ---------- the header keyboard and Help (from FRAME19, moved here per 19-31) ---------- */
async function keyboard(fr, A) {
  const fails = [];
  const want = await ev(fr, () => {
    const q = (s) => Array.from(document.querySelectorAll(s));
    const shown = (el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    };
    const skip = q('a.skip, .skip-link, a[href="#main"]').filter(shown)[0] || q('a.skip, .skip-link, a[href="#main"]')[0] || null;
    const seq = [];
    if (skip) seq.push({ what: 'the skip link', sel: skip });
    const logo = document.querySelector('.ip-logo');
    if (logo) seq.push({ what: 'the lockup', sel: logo });
    q('#pt-nav a:not(.pt-nav-out)').filter(shown).forEach((a) => seq.push({ what: `the tab ${a.textContent.trim()}`, sel: a }));
    const ask = document.querySelector('.help-entry');
    if (ask) seq.push({ what: 'Ask me anything', sel: ask });
    const menu = q('.ip-who a, .ip-who button, .pt-nav-out').filter(shown)[0];
    if (menu) seq.push({ what: "the investor's menu or Sign out", sel: menu });
    seq.forEach((x, i) => x.sel.setAttribute('data-p19-kb', String(i)));
    return seq.map((x) => x.what);
  });
  // the sequential focus starting point: a probe placed first in the body, focused, then taken out after the first Tab
  await fr.evaluate(() => {
    window.scrollTo(0, 0);
    const p = document.createElement('span');
    p.id = 'p19-kb-start';
    p.tabIndex = -1;
    document.body.insertBefore(p, document.body.firstChild);
    p.focus();
  });
  let at = 0;
  for (let i = 0; i < 40 && at < want.length; i++) {
    await A.page.keyboard.press('Tab');
    if (i === 0) await ev(fr, () => document.getElementById('p19-kb-start') && document.getElementById('p19-kb-start').remove());
    const f = await ev(fr, () => {
      const el = document.activeElement;
      if (!el) return null;
      const s = getComputedStyle(el);
      const ring = (parseFloat(s.outlineWidth) >= 2 && s.outlineStyle !== 'none') || /\d/.test(s.boxShadow);
      return { kb: el.getAttribute('data-p19-kb'), ring, tag: el.tagName.toLowerCase(), text: (el.textContent || '').trim().slice(0, 30) };
    });
    if (!f || f.kb === null) continue;
    if (Number(f.kb) !== at) {
      fails.push(`keyboard: ${want[Number(f.kb)]} came before ${want[at]}`);
      break;
    }
    if (!f.ring) fails.push(`keyboard: ${want[at]} has no visible focus ring`);
    at++;
  }
  if (at < want.length && !fails.length) fails.push(`keyboard: ${want[at]} was not reached by Tab`);
  // 19-31 (moved from FRAME19 keys): Ask me anything reached by Tab shows the 2px solid ring in the header's focus colour,
  // offset 2px, at once (no transition on the outline)
  await fr.evaluate(() => {
    const p = document.createElement('span');
    p.id = 'p19-kb-start';
    p.tabIndex = -1;
    const logo = document.querySelector('.ip-logo');
    if (logo) logo.parentNode.insertBefore(p, logo);
    p.focus();
  });
  for (let i = 0; i < 20; i++) {
    await A.page.keyboard.press('Tab');
    if (i === 0) await ev(fr, () => document.getElementById('p19-kb-start') && document.getElementById('p19-kb-start').remove());
    if (await ev(fr, () => !!document.activeElement && document.activeElement.classList.contains('help-entry'))) break;
  }
  const ring = await ev(fr, () => {
    const el = document.activeElement;
    if (!el || !el.classList.contains('help-entry')) return null;
    const s = getComputedStyle(el);
    const p = document.createElement('i');
    el.parentNode.appendChild(p);
    p.style.color = 'var(--ip-h-focus)';
    const focus = getComputedStyle(p).color;
    p.remove();
    return { visible: el.matches(':focus-visible'), style: s.outlineStyle, width: s.outlineWidth, offset: s.outlineOffset, color: s.outlineColor, focus, transition: s.transitionProperty };
  });
  if (!ring) fails.push('keyboard: Tab did not reach Ask me anything for the ring');
  else if (!(ring.visible && ring.style === 'solid' && ring.width === '2px' && ring.offset === '2px' && ring.color === ring.focus && !/outline|\ball\b/.test(ring.transition)))
    fails.push(`keyboard: Ask me anything's ring is not the 2px solid ring in the header's focus colour offset 2px at once (${JSON.stringify(ring)})`);
  // Help: Enter and Space (19-31: Space moved from FRAME19)
  for (const key of ['Enter', 'Space']) {
    await fr.evaluate(() => {
      const b = document.querySelector('.help-entry');
      if (b) b.focus();
    });
    await A.page.keyboard.press(key);
    await fr.waitForTimeout(500);
    const opened = await ev(fr, () => {
      const d = document.querySelector('[role="dialog"]:not([hidden]), dialog[open], .help-panel:not([hidden])');
      return { open: !!d, inside: !!d && d.contains(document.activeElement) };
    });
    if (!opened.open || !opened.inside) fails.push(`Help: ${key} on Ask me anything did not open the help panel with focus inside it (${JSON.stringify(opened)})`);
    await A.page.keyboard.press('Escape');
    await fr.waitForTimeout(400);
    const back = await ev(fr, () => !!document.activeElement && document.activeElement.classList.contains('help-entry'));
    if (!back) fails.push(`Help: opened by ${key}, Escape did not return focus to Ask me anything`);
  }
  await ev(fr, () => document.querySelectorAll('[data-p19-kb]').forEach((e) => e.removeAttribute('data-p19-kb')));
  return fails;
}
const headerAt1024 = (fr) =>
  ev(fr, () => {
    const fails = [];
    const head = document.querySelector('header.ip-head');
    if (!head) return ['no header.ip-head'];
    const shown = (el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 1 && r.height > 1;
    };
    const tabs = Array.from(document.querySelectorAll('#pt-nav a')).filter(shown);
    const menu = Array.from(document.querySelectorAll('.pt-menu')).filter(shown);
    if (!tabs.length && !menu.length) fails.push('the navigation is not reachable at 1024 (no tab shown and no Menu)');
    tabs.forEach((a) => {
      const r = a.getBoundingClientRect();
      if (r.right > innerWidth + 0.5 || r.left < -0.5) fails.push(`the tab ${a.textContent.trim()} is outside the window at 1024`);
    });
    const parts = ['.ip-logo', '.help-entry', '.pt-menu', '.ip-who'].map((s) => document.querySelector(s)).filter((e) => e && shown(e)).concat(tabs);
    const box = (e) => e.getBoundingClientRect();
    for (let i = 0; i < parts.length; i++)
      for (let j = i + 1; j < parts.length; j++) {
        if (parts[i].contains(parts[j]) || parts[j].contains(parts[i])) continue;
        const a = box(parts[i]);
        const b = box(parts[j]);
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 1 && oy > 1) fails.push(`the header's ${parts[i].className || parts[i].tagName} and ${parts[j].className || parts[j].tagName} overlap at 1024`);
      }
    return fails;
  });

/* ---------- parts ---------- */
const parts = {
  async own({ check, S }) {
    for (const k of KEYS) {
      const cssFile = path.join(ROOT, `assets/css/layout-${k}.css`);
      const jsFile = path.join(ROOT, `assets/js/layout-${k}.js`);
      const css = fs.existsSync(cssFile) ? fs.readFileSync(cssFile, 'utf8') : null;
      const js = fs.existsSync(jsFile) ? fs.readFileSync(jsFile, 'utf8') : null;
      check(`${k}: assets/css/layout-${k}.css and assets/js/layout-${k}.js exist`, css !== null && js !== null, { css: css !== null, js: js !== null });
      if (css !== null) {
        const f = cssLint(k, css);
        check(`${k}: the stylesheet's token blocks (a) and (b) set every L6 token, and the L6 scoping lint passes (${f.length ? f.slice(0, 3).join(' | ') : 'clean'})`, f.length === 0, f);
      }
      if (js !== null) {
        const f = jsLint(k, js);
        check(`${k}: the script's L6 lint passes (${f.length ? f.join(' | ') : 'clean'})`, f.length === 0, f);
      }
      const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size: 'desktop' });
      try {
        const key = (await varsOf(fr, ['--lay-key']))['--lay-key'].replace(/['"]/g, '');
        const body = await ev(fr, () => document.body.className);
        check(`${k}: body carries lay lay-${k} and its stylesheet sets --lay-key to ${k} (${key || 'unset'})`, key === k && /(^| )lay( |$)/.test(body) && body.split(/\s+/).indexOf(`lay-${k}`) >= 0, { key, body });
        const im = await implOf(fr, k);
        check(`${k}: NS.layout.impl('${k}').home is a function`, im.registry && im.home, im);
        check(`${k}: no script error`, A.errors.length === 0, errs(A));
      } finally {
        await close(A);
      }
    }
  },

  async screens({ check, S }) {
    const labels = KEYS.length ? Object.keys(Z.LAYOUTS).map((k) => Z.LAYOUTS[k].label) : [];
    for (const k of KEYS) {
      for (const screen of SCREENS) {
        const frame = FRAME_SCREENS.indexOf(screen) >= 0;
        for (const size of ['desktop', 'tablet', 'phone']) {
          for (const appearance of ['light', 'dark']) {
            const label = `${k} ${screen} ${size === 'desktop' ? 1280 : size === 'tablet' ? 1024 : 390} ${appearance}`;
            let A;
            let fr;
            try {
              ({ A, fr } = await Z.open(S, { layout: k, screen, size, appearance, photos: 'mock' }));
            } catch (e) {
              check(`${label}: opened`, false, String(e && e.message).split('\n')[0]);
              continue;
            }
            try {
              await A.page.screenshot({ path: path.join(OUT(), `${k}-${screen}-${size}-${appearance}.png`) });
              const body = await ev(fr, () => document.body.className);
              check(`${label}: body lay lay-${k}`, body.split(/\s+/).indexOf(`lay-${k}`) >= 0 && body.split(/\s+/).indexOf('lay') >= 0, body);
              const f = await Y.floors(fr, { current: frame, focus: size !== 'tablet', motion: size === 'desktop' });
              check(`${label}: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
              const o = await Z.overflow(fr);
              check(`${label}: no sideways scroll (${o})`, o <= 0, o);
              const tb = await Z.tabular(fr);
              check(`${label}: tabular figures on every .ip-num and td.num (${tb.length} without)`, tb.length === 0, tb.slice(0, 3));
              const mains = await ev(fr, () => document.querySelectorAll('main, [role="main"]').length);
              check(`${label}: one main (${mains})`, mains === 1, mains);
              const nv = X.noVendor(await Y.investorText(fr));
              check(`${label}: no vendor, model or library name`, nv.ok, nv.hits && nv.hits.slice(0, 3));
              const outside = A.p10.outside.concat(A.net ? A.net.external : []);
              check(`${label}: no request outside the page's origin`, outside.length === 0, outside.slice(0, 3));
              const text = await Z.visibleText(fr);
              const drawn = labels.filter((l) => text.indexOf(l) >= 0);
              let shown = [];
              if (drawn.length) {
                const baseT = await Z.baseText(S, screen, size);
                shown = drawn.filter((l) => baseT.indexOf(l) < 0);
              }
              check(`${label}: no layout name drawn (${shown.length ? shown.join(', ') : 'none'})`, shown.length === 0, shown);
              if (frame && size === 'desktop' && appearance === 'light') {
                const kb = await keyboard(fr, A);
                check(`${label}: header keyboard order and Help (${kb.length ? kb.join(' | ') : 'in order, rings shown, Help opens and returns focus'})`, kb.length === 0, kb);
              }
              if (frame && size === 'tablet') {
                const h = await headerAt1024(fr);
                check(`${label}: navigation reachable and nothing overlaps in the header (${h.length ? h.slice(0, 2).join(' | ') : 'clean'})`, h.length === 0, h);
              }
              check(`${label}: no script error`, A.errors.length === 0, errs(A));
            } finally {
              await close(A);
            }
          }
        }
      }
    }
  },

  async photos({ check, S }) {
    for (const k of KEYS) {
      for (const size of ['desktop', 'phone']) {
        const w = size === 'desktop' ? 1280 : 390;
        // with the mockup's photos
        {
          const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size, photos: 'mock' });
          try {
            if (!(await hasLayout(fr))) {
              check(`${k} ${w} mock: NS.layout draws Home`, false, 'no NS.layout');
              continue;
            }
            const stub = !(await implOf(fr, k)).home;
            const want = Z.mockSlots(k, stub);
            const placed = Z.mockPhotos(k);
            await A.page.screenshot({ path: path.join(OUT(), `${k}-home-${size}-photos.png`) });
            const got = await ev(fr, async () => {
              const main = document.querySelector('main');
              const slots = Array.from(main.querySelectorAll('[data-slot]'));
              const imgs = slots.map((s) => (s.tagName === 'IMG' ? s : s.querySelector('img'))).filter(Boolean);
              await Promise.all(imgs.map((im) => (im.complete ? null : new Promise((r) => ((im.onload = r), (im.onerror = r), setTimeout(r, 3000))))));
              return slots.map((s) => {
                const im = s.tagName === 'IMG' ? s : s.querySelector('img');
                const r = (im || s).getBoundingClientRect();
                return { slot: s.getAttribute('data-slot'), loaded: !!im && im.naturalWidth > 0, w: r.width, h: r.height };
              });
            });
            const covers = got.filter((g) => g.slot === 'home-cover');
            const invs = got.filter((g) => g.slot === 'investment');
            const others = got.filter((g) => ['home-cover', 'investment'].indexOf(g.slot) < 0);
            const nInv = Math.min(placed.investments.length, (await ev(fr, () => window.CVPortal.portalKit.homeParts.vm().active.length)) || 0);
            check(`${k} ${w} mock${stub ? ' (default composition)' : ''}: the cover ${want.cover ? 'drawn once' : 'not drawn'} (${covers.length})`, want.cover ? covers.length === 1 : covers.length === 0, covers);
            check(`${k} ${w} mock: investment photos ${want.investment ? `drawn for each of the ${nInv} placed` : 'not drawn'} (${invs.length})`, want.investment ? invs.length >= nInv && nInv > 0 : invs.length === 0, invs);
            check(`${k} ${w} mock: no other slot (${others.map((o) => o.slot).join(', ') || 'none'})`, others.length === 0, others);
            const weak = got.filter((g) => !g.loaded || Math.min(g.w, g.h) < 56);
            check(`${k} ${w} mock: every slot drawn is loaded and at least 56px on its short side (${weak.length} not)`, weak.length === 0, weak);
            check(`${k} ${w} mock: no script error`, A.errors.length === 0, errs(A));
          } finally {
            await close(A);
          }
        }
        for (const p of ['none', 'broken']) {
          const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size, photos: p });
          try {
            await fr.waitForTimeout(600);
            const got = await ev(fr, () => {
              const main = document.querySelector('main');
              const home = document.querySelector('.ip-home');
              return { slots: main ? main.querySelectorAll('[data-slot]').length : -1, nocover: !!home && home.classList.contains('ip-nocover'), nopic: document.querySelectorAll('main .ip-nopic').length, active: window.CVPortal.portalKit && window.CVPortal.portalKit.homeParts ? window.CVPortal.portalKit.homeParts.vm().active.length : 0 };
            });
            const empty = await Z.emptyBlocks(fr);
            check(`${k} ${w} ${p}: no [data-slot] in main (${got.slots})`, got.slots === 0, got);
            check(`${k} ${w} ${p}: no empty block (${empty.length ? empty.slice(0, 3).join(', ') : 'none'})`, empty.length === 0, empty);
            check(`${k} ${w} ${p}: .ip-home carries ip-nocover and the investments ip-nopic (${got.nocover}, ${got.nopic})`, got.nocover && (got.active === 0 || got.nopic > 0), got);
            check(`${k} ${w} ${p}: no script error`, A.errors.length === 0, errs(A));
          } finally {
            await close(A);
          }
        }
      }
    }
  },

  async facts({ check, S }) {
    for (const k of KEYS) {
      const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size: 'desktop' });
      try {
        const f = await factsOf(fr);
        check(`${k}: Home holds every figure (${f.figures}), investment name (${f.names}) and action (${f.actions}) of the model (missing: ${f.error || [].concat(f.missingFigs || [], f.missingNames || [], f.missingActs || []).slice(0, 4).join(', ') || 'none'})`, !f.error && !f.missingFigs.length && !f.missingNames.length && !f.missingActs.length && f.figures > 0, f);
        const areas = await ev(fr, () => (window.CVPortal.pageSchema ? window.CVPortal.pageSchema.PAGES.home.areas.slice() : []));
        await setTenant(fr, (t, doc) => {
          t.pages = Object.assign({}, t.pages);
          t.pages.published = Object.assign({}, t.pages.published, { home: doc });
        }, BLOCK_DOC(areas));
        await go(fr, 'overview', 700);
        const p = await blockPlaces(fr);
        check(`${k}: the published Text block drawn once, a direct child between sections, right after the last 'portfolio' section; the Quote block after the last 'investments' section (${p.error || `${p.text.count}/${p.text.prev}, ${p.quote.count}/${p.quote.prev}`})`, !p.error && p.text.ok && p.quote.ok, p);
        // fix-inv-area: a block placed after Investments is drawn after the investments list, outside it, at 1280 and 390
        check(`${k} 1280: the Quote block placed after Investments is drawn after the investments list, outside it (inside: ${p.error || p.quote.inside}; top ${p.quote.top}, Investments' foot ${p.quote.foot})`, !p.error && p.quote.ok, p.quote);
        check(`${k}: no script error`, A.errors.length === 0, errs(A));
      } finally {
        await close(A);
      }
      // fix-inv-area: the same at 390, and at 1280 and 390 with the Investments area drawn as each of 19-48's variants
      for (const size of ['desktop', 'phone']) {
        const w = size === 'phone' ? '390' : '1280';
        const { A: A3, fr: f3 } = await Z.open(S, { layout: k, screen: 'home', size });
        try {
          const areas = await ev(f3, () => (window.CVPortal.pageSchema ? window.CVPortal.pageSchema.PAGES.home.areas.slice() : []));
          const vars = await ev(f3, () => ((window.CVPortal.pageSchema && window.CVPortal.pageSchema.FIXED_VARIANTS && window.CVPortal.pageSchema.FIXED_VARIANTS.home && window.CVPortal.pageSchema.FIXED_VARIANTS.home.investments) || []).slice());
          if (size === 'desktop') check(`${k}: Home's Investments area offers rows, plates and cards (${vars.join(', ')})`, ['rows', 'plates', 'cards'].every((v) => vars.indexOf(v) >= 0), vars);
          for (const v of (size === 'phone' ? [''] : []).concat(['rows', 'plates', 'cards'])) {
            await setTenant(f3, (t, doc) => {
              t.pages = Object.assign({}, t.pages);
              t.pages.published = Object.assign({}, t.pages.published, { home: doc });
            }, BLOCK_DOC(areas, v));
            await go(f3, 'investments', 300);
            await go(f3, 'overview', 700);
            const drawn = v ? await ev(f3, (v) => !!document.querySelector(`.ip-home section[data-area="investments"][data-variant="${v}"]`), v) : true;
            const p = await blockPlaces(f3);
            check(`${k} ${w}${v ? ` ${v}` : ''}: the Quote block placed after Investments is drawn after the investments list, outside it (${v ? `variant drawn: ${drawn}; ` : ''}inside: ${p.error || p.quote.inside}; top ${p.quote.top}, Investments' foot ${p.quote.foot})`, drawn && !p.error && p.quote.ok, Object.assign({ drawn }, p.quote));
          }
          check(`${k} ${w} variants: no script error`, A3.errors.length === 0, errs(A3));
        } finally {
          await close(A3);
        }
      }
      // 19-44 (ruling B4): every other investor-frame page takes the sponsor's blocks between its sections
      const { A: A2, fr: f2 } = await Z.open(S, { layout: k, screen: 'investments', size: 'desktop' });
      try {
        const ids = await ev(f2, () => Array.from(document.querySelectorAll('main a[href^="#investment-"]')).map((a) => a.getAttribute('href').slice(12)).filter((v, i, all) => all.indexOf(v) === i));
        check(`${k}: the sample has two investments to open (${ids.length})`, ids.length >= 2, ids);
        const PAGES = await ev(f2, () => window.CVPortal.pageSchema.PAGES);
        for (const pg of PAGE_KEYS) {
          const hash = pg === 'investment' ? `investment-${ids[0]}` : pg;
          const areas = (PAGES[pg] && PAGES[pg].areas) || [];
          await go(f2, 'overview', 300);
          await go(f2, hash, 900);
          const before = await mainText(f2);
          await publish(f2, pg, PAGE_DOC(pg, areas));
          await go(f2, 'overview', 300);
          await go(f2, hash, 900);
          const p = await pagePlace(f2, areas[0]);
          check(`${k} ${pg}: the published Text block drawn once, right after the last '${areas[0]}' section, between sections (${p.error || `${p.count}/${p.prev}/${p.next}`})`, !p.error && p.ok, p);
          await publish(f2, pg, null);
          await go(f2, 'overview', 300);
          await go(f2, hash, 900);
          const gone = await pagePlace(f2, areas[0]);
          const afterText = await mainText(f2);
          check(`${k} ${pg}: with the document removed the block is gone and the page's text equals the page with no document`, gone.count === 0 && afterText === before && before.length > 0, { count: gone.count, same: afterText === before });
        }
        // one investment's own document: its block on that investment only
        const key = `investment:${ids[0]}`;
        const areas = PAGES.investment.areas;
        await publish(f2, key, PAGE_DOC(key, areas));
        await go(f2, 'overview', 300);
        await go(f2, `investment-${ids[0]}`, 900);
        const one = await pagePlace(f2, areas[0]);
        await go(f2, `investment-${ids[1] || 'none'}`, 900);
        const two = await pagePlace(f2, areas[0]);
        check(`${k} ${key}: its block on that investment's page (${one.count}/${one.prev}) and not on the second investment's (${two.count})`, one.ok && two.count === 0, { one, two });
        await publish(f2, key, null);
        check(`${k}: no script error on the other pages`, A2.errors.length === 0, errs(A2));
      } finally {
        await close(A2);
      }
    }
  },

  async honours({ check, S }) {
    for (const k of KEYS) {
      const meta = { honours: [], mastSurface: false };
      // type
      {
        const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size: 'desktop', tenant: { font: 'franklin' } });
        try {
          Object.assign(meta, await ev(fr, (k) => {
            const L = window.CVPortal.brand.LAYOUTS[k];
            return { honours: L.honours.slice(), mastSurface: !!L.mastSurface };
          }, k));
          const face = await ev(fr, () => getComputedStyle(document.querySelector('main') || document.body).fontFamily.split(',')[0].replace(/['"]/g, '').trim());
          check(`${k} type: tenant.font franklin sets the body face Public Sans (${face})`, face === 'Public Sans', face);
        } finally {
          await close(A);
        }
      }
      const H = (n) => meta.honours.indexOf(n) >= 0;
      // color
      if (H('color')) {
        const read = async (tenant) => {
          const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size: 'desktop', tenant });
          try {
            const v = (await varsOf(fr, ['--lay-accent']))['--lay-accent'];
            const used = await ev(fr, () => {
              const cur = document.querySelector('#pt-nav a[aria-current="page"]');
              const out = [];
              if (cur) {
                const s = getComputedStyle(cur);
                const a = getComputedStyle(cur, '::after');
                const b = getComputedStyle(cur, '::before');
                out.push(s.borderBottomColor, s.borderLeftColor, s.boxShadow, a.backgroundColor, a.borderColor, b.backgroundColor, b.borderColor, s.backgroundColor);
              }
              const link = document.querySelector('main a[href]');
              if (link) out.push(getComputedStyle(link).textDecorationColor);
              return out;
            });
            return { v, used, A };
          } finally {
            await close(A);
          }
        };
        const a = await read(null);
        const b = await read({ colors: { primary: '#7A2E3A', accent: '#B38B59' } });
        check(`${k} color: changing the colours changes --lay-accent (${a.v} -> ${b.v})`, !!a.v && !!b.v && a.v !== b.v, { a: a.v, b: b.v });
        const [acc] = await (async () => {
          const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size: 'desktop' });
          try {
            return await rgbOf(fr, [b.v]);
          } finally {
            await close(A);
          }
        })();
        check(`${k} color: the current tab marker or a link underline takes --lay-accent (${acc})`, b.used.some((u) => String(u).indexOf(acc) >= 0), b.used);
      }
      // buttons
      if (H('buttons')) {
        const btn = async (buttons) => {
          const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size: 'desktop', tenant: { theme: { buttons } } });
          try {
            return await ev(fr, () => {
              let b = document.querySelector('main .btn-primary');
              if (!b) {
                b = document.createElement('a');
                b.className = 'btn btn-primary';
                b.href = '#documents';
                b.textContent = 'Probe';
                document.querySelector('main').appendChild(b);
              }
              const s = getComputedStyle(b);
              return { bg: s.backgroundColor, border: s.borderTopWidth + ' ' + s.borderTopStyle + ' ' + s.borderTopColor };
            });
          } finally {
            await close(A);
          }
        };
        const fl = await btn('filled');
        const ol = await btn('outlined');
        check(`${k} buttons: Outlined draws outlined (${ol.bg}, ${ol.border}) unlike Filled (${fl.bg})`, ol.bg !== fl.bg && /solid/.test(ol.border) && parseFloat(ol.border) >= 1, { fl, ol });
      }
      // density
      if (H('density')) {
        const pad = async (density) => {
          const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size: 'desktop', tenant: { theme: { density } } });
          try {
            return await ev(fr, () => {
              const n = document.querySelector('main .ip-num, main td.num');
              let e = n;
              while (e && e !== document.body) {
                const s = getComputedStyle(e);
                const p = parseFloat(s.paddingTop) + parseFloat(s.paddingBottom);
                if (p > 0) return p;
                e = e.parentElement;
              }
              return 0;
            });
          } finally {
            await close(A);
          }
        };
        const c = await pad('compact');
        const g = await pad('generous');
        check(`${k} density: compact vs generous changes the figures' row padding (${c} vs ${g})`, g > c, { c, g });
      }
      // phone navigation
      if (H('phoneNav')) {
        for (const phoneNav of ['tabs', 'strip', 'menu']) {
          const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size: 'phone', tenant: { theme: { phoneNav } } });
          try {
            const r = await ev(fr, async (pn) => {
              const shown = (el) => {
                const s = getComputedStyle(el);
                const r = el.getBoundingClientRect();
                return !!el && s.display !== 'none' && s.visibility !== 'hidden' && r.width > 1 && r.height > 1;
              };
              if (pn === 'tabs') return { ok: !!document.querySelector('nav.ip-tabbar') && shown(document.querySelector('nav.ip-tabbar')) };
              if (pn === 'strip') {
                const n = document.getElementById('pt-nav');
                return { ok: !!n && shown(n) && Array.from(n.querySelectorAll('a')).some(shown) };
              }
              const m = document.querySelector('.pt-menu');
              if (!m || !shown(m)) return { ok: false, why: 'no Menu' };
              m.click();
              await new Promise((r) => setTimeout(r, 400));
              const n = document.getElementById('pt-nav');
              return { ok: !!n && Array.from(n.querySelectorAll('a')).some(shown) };
            }, phoneNav);
            check(`${k} phoneNav ${phoneNav}: the navigation is drawn at 390`, r.ok, r);
          } finally {
            await close(A);
          }
        }
      }
      // footer
      if (H('footer')) {
        const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size: 'desktop', tenant: { theme: { footer: { layout: 'columns', links: [{ url: 'https://example.com/a', label: 'Our team' }, { url: 'https://example.com/b', label: 'Our track record' }] } } } });
        try {
          const n = await ev(fr, () => Array.from(document.querySelectorAll('footer a[href^="https://example.com/"]')).filter((a) => a.getBoundingClientRect().width > 0).length);
          check(`${k} footer: two footer links show (${n})`, n === 2, n);
        } finally {
          await close(A);
        }
      }
      // logo
      if (H('logo')) {
        const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMgAAAAyCAIAAACWMwO2AAAAWklEQVR42u3BMQEAAADCoPVPbQ0PoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD4NqN8AAGmzW8vAAAAAElFTkSuQmCC';
        const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size: 'desktop', tenant: { logo: { type: 'image', image: png, darkImage: png } } });
        try {
          const n = await ev(fr, () => Array.from(document.querySelectorAll('header .logo-img, .ip-head .logo-img')).filter((i) => i.getBoundingClientRect().width > 0).length);
          check(`${k} logo: the logo image shows in the mast (${n})`, n >= 1, n);
        } finally {
          await close(A);
        }
      }
      // appearance
      if (H('appearance')) {
        // the layout's own dark --lay-bg as its stylesheet declares it (ownDarkBg), drawn in the same page as rgb() for the comparison
        const own = ownDarkBg(k);
        const bg = async (appearance, scheme) => {
          const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size: 'desktop', appearance, scheme });
          try {
            const v = (await varsOf(fr, ['--lay-bg']))['--lay-bg'];
            const [rgb, want] = await rgbOf(fr, [v, own.value ? await resolveVar(fr, own.value) : '']);
            return { v, rgb, want };
          } finally {
            await close(A);
          }
        };
        const L1 = await bg('light', 'dark');
        const D1 = await bg('dark', 'light');
        const L2 = await bg('system', 'light');
        const D2 = await bg('system', 'dark');
        const [li, dk, sl, sd] = [L1.v, D1.v, L2.v, D2.v];
        check(`${k} appearance: light, dark and system (device light / dark) switch --lay-bg between the layout's two blocks (${li} / ${dk} / ${sl} / ${sd})`, !!li && !!dk && li !== dk && sl === li && sd === dk, { li, dk, sl, sd });
        // the layout's own dark block applies (not the default dark of investor19.css): Appearance Dark and Follow device on a dark device
        if (!own.value) console.log(`NOTE ${k} appearance: ${own.why}; its own dark block not checked`);
        else
          check(`${k} appearance: in dark (Dark; Follow device, device dark) --lay-bg is the layout's own dark value ${own.value} = ${D1.want} (${D1.rgb} / ${D2.rgb})`, !!D1.want && D1.rgb === D1.want && D2.rgb === D2.want, { own, D1, D2 });
      }
      // corners
      if (H('corners')) {
        // 19-34 (orchestrator ruling, Dec 8): the tile probe reads the first Home section that draws a surface.
        // Old: the first of 'main .ip-home > section, main .ip-home section' (in Bento the greeting, drawn on the ground with no
        // corner, so the line read 0px vs 0px). New: the first of those sections, direct children first, whose background is
        // not transparent or whose border is wider than 0; '' (and the line FAILs) when no section draws one.
        // fixed: a stylesheet laid over the page (the negative case: every surfaced section held at one radius).
        const rad = async (radius, fixed) => {
          const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size: 'desktop', tenant: { radius } });
          try {
            return await ev(fr, (fixed) => {
              if (fixed) {
                const st = document.createElement('style');
                st.textContent = fixed;
                document.head.appendChild(st);
              }
              let b = document.querySelector('main .btn, header .help-entry');
              const cands = Array.from(document.querySelectorAll('main .ip-home > section')).concat(Array.from(document.querySelectorAll('main .ip-home section')));
              const surfaced = (el) => {
                const s = getComputedStyle(el);
                const r = el.getBoundingClientRect();
                const bg = s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent';
                const edge = ['Top', 'Right', 'Bottom', 'Left'].some((d) => parseFloat(s[`border${d}Width`]) > 0 && s[`border${d}Style`] !== 'none');
                return r.width > 0 && r.height > 0 && (bg || edge);
              };
              const tile = cands.find(surfaced) || null;
              const what = tile ? `${tile.tagName.toLowerCase()}${tile.getAttribute('data-part') ? '[data-part=' + tile.getAttribute('data-part') + ']' : ''}` : '';
              return { btn: b ? getComputedStyle(b).borderTopLeftRadius : '', tile: tile ? getComputedStyle(tile).borderTopLeftRadius : '', what };
            }, fixed || '');
          } finally {
            await close(A);
          }
        };
        const tileOk = (sq, ro) => !!sq.tile && !!ro.tile && sq.tile !== ro.tile && parseFloat(sq.tile) > 0;
        const sq = await rad('sharp');
        const ro = await rad('round');
        check(`${k} corners: Square vs Round changes a button's radius (${sq.btn} vs ${ro.btn})`, sq.btn !== ro.btn, { sq, ro });
        if (k === 'bento') {
          check(`${k} corners: a surfaced tile's radius changes and is never 0 (${sq.what || 'no surfaced section'}: ${sq.tile || '-'} vs ${ro.tile || '-'})`, tileOk(sq, ro), { sq, ro });
          // negative case: a layout whose surfaced tile keeps one radius under both settings must FAIL the line above
          const hold = 'main .ip-home section { border-radius: 24px !important; }';
          const nsq = await rad('sharp', hold);
          const nro = await rad('round', hold);
          check(`${k} corners (negative case): a surfaced tile held at one radius under both settings is caught (${nsq.tile || '-'} vs ${nro.tile || '-'}: ${tileOk(nsq, nro) ? 'passed, wrongly' : 'fails, as it must'})`, !tileOk(nsq, nro) && !!nsq.what, { nsq, nro });
        }
      }
      // header colour
      {
        const mast = async (nav) => {
          const { A, fr } = await Z.open(S, { layout: k, screen: 'documents', size: 'desktop', tenant: { theme: { nav } } });
          try {
            return (await varsOf(fr, ['--lay-mast-bg']))['--lay-mast-bg'];
          } finally {
            await close(A);
          }
        };
        const w = await mast('light');
        const b = await mast('brand');
        const g = await mast('graphite');
        if (meta.mastSurface) check(`${k} headerColor: White / Brand color / Graphite change --lay-mast-bg (${w} / ${b} / ${g})`, !!w && new Set([w, b, g]).size === 3, { w, b, g });
        else check(`${k} headerColor: no header surface, so the control changes nothing (${w} / ${b} / ${g})`, w === b && b === g, { w, b, g });
      }
    }
  },

  async contrast({ check, S }) {
    for (const k of KEYS) {
      for (const photos of ['white', 'black']) {
        for (const appearance of ['light', 'dark']) {
          const label = `${k} ${photos} photos ${appearance}`;
          const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size: 'desktop', photos, appearance });
          try {
            const over = await Z.textOverPhoto(fr, A);
            const weak = over.filter((x) => x.ratio < x.need);
            check(`${label}: every text box over a photo meets its floor (${over.length} measured, ${weak.length} under: ${weak.slice(0, 2).map((x) => `"${x.text}" ${x.ratio}:1`).join(', ') || 'none'})`, weak.length === 0, weak.slice(0, 5));
            const tg = await textGrounds(fr);
            const low = tg.map((x) => Object.assign(x, { ratio: Math.round(ratio(x.color, x.ground) * 100) / 100 })).filter((x) => x.ratio < x.need);
            check(`${label}: every other text node >= 4.5:1 on its ground (${tg.length} measured, ${low.length} under: ${low.slice(0, 2).map((x) => `"${x.text}" ${x.ratio}:1`).join(', ') || 'none'})`, low.length === 0, low.slice(0, 5));
          } finally {
            await close(A);
          }
        }
      }
      // FRAME19's floors: office in dark appearance, Night Desk in both of its schemes
      const runs = k === 'office' ? [['dark', 'light', 15], ['system', 'dark', 16]] : k === 'nightdesk' ? [['dark', 'light', 15], ['system', 'dark', 16], ['light', 'dark', 15]] : [];
      for (const [appearance, scheme, inkFloor] of runs) {
        const { A, fr } = await Z.open(S, { layout: k, screen: 'home', size: 'desktop', appearance, scheme });
        try {
          const v = await varsOf(fr, ['--lay-ink', '--lay-muted', '--lay-bg', '--brand-text']);
          const [ink, muted, bg, bt] = await rgbOf(fr, [v['--lay-ink'], v['--lay-muted'], v['--lay-bg'], v['--brand-text']]);
          const r1 = ratio(ink, bg);
          const r2 = ratio(muted, bg);
          const r3 = ratio(bt, bg);
          check(`${k} ${appearance}${appearance === 'system' ? ' (device ' + scheme + ')' : ''}: FRAME19's floors: ink on paper ${r1.toFixed(2)}:1 >= ${inkFloor}, muted ${r2.toFixed(2)}:1 >= 8.3, --brand-text ${r3.toFixed(2)}:1 >= 4.5`, r1 >= inkFloor && r2 >= 8.3 && r3 >= 4.5, { v, ink, muted, bg, bt });
        } finally {
          await close(A);
        }
      }
    }
  }
};

L.runParts(parts, { name: 'LAYOUTS19', unit: 'parts', flag: '--only', browser: true });
