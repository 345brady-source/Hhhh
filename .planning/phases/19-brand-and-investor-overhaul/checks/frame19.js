// gate: browser
// last "FRAME19: PASS (parts run: 7)"
// Plan 19-09 (BR-02, BR-04, BR-15, BR-24, BR-25, BR-27, BR-01): the self-serve investor frame in both directions, every
// header (rail, band, top, centered), every phone navigation (tabs, strip, menu), the footer options, the navigation
// labels and the dark appearance, measured in the portal itself: diy.html in the sandboxed frame that refuses every
// connection (lib18.framedAt), the sample firm (lib19 FIRM: Ashwell Ridge, else Kestrel Bay) and its first activated
// investor, clock 2026-12-07, the stored theme set before the page's own scripts run (lib19.look).
// Chromium with the iPhone 13 profile stands in for WebKit on the phone (the NOTE line says so).
// Every screen measured runs lib19.floors (19-UI-SPEC §15) and noVendor over the investor text, counts exactly one
// .help-entry, and finds the kept hooks: one #pt-nav (class pt-nav), .pt-nav-out (Sign out), .pt-foot, and .pt-menu
// exactly where a Menu exists. The demo's own bar (#demo, the sample firm and role pickers) is hidden before measuring: it
// is the demo page's chrome and no published portal has it.
// Parts:
//   rail         A at 1280 and 1440 on Home and Documents: body look-a hdr-rail; the rail (header.ip-head) 264px wide at the
//                left, top to bottom the lockup, Ask me anything, the tabs (#pt-nav) and the investor block (.ip-who: name,
//                account, Sign out) at its foot; the current tab aria-current="page"; the content (main) right of the rail
//   band         B at 1280 and 1440 on Home and Documents: body look-b hdr-band; the band row (.ip-bar) 76px tall holding the
//                lockup, Ask me anything (at most 280px wide) and the investor with Sign out; the tab row (.ip-tabs) under
//                it; after scrolling to the end the tab row's top is 0 (sticky); the header's 1px bottom rule in --band-rule
//   top          theme.header 'top' (B and A): body hdr-top; the lockup, the tabs and Ask me anything in one row (vertical
//                centres within 12px); every tab inside the window
//   centered     theme.header 'centered' (B and A): body hdr-centered; the lockup centred (within 2px of the header's
//                centre), the tabs in a row below it; every tab inside the window
//   phone-tabs   A on the phone (390x844 and 375x667): body pnav-tabs; the top bar (.ip-bar) 64px tall with the lockup and
//                Ask me anything as a 44x44 icon; the bottom tab bar (nav.ip-tabbar, labelled) fixed at the bottom with 5
//                cells (Home, Investments, Distributions, Documents, Menu) each at least 56px tall; html's
//                scroll-padding-bottom at least the bar's height; Menu (.pt-menu, aria-expanded) opens #pt-nav with every
//                tab and Sign out (.pt-nav-out)
//   phone-strip  B on the phone (390): body pnav-strip; the tab strip (#pt-nav) 48px tall, scrolling sideways inside its own
//                box (overflow-x auto, scrollWidth > clientWidth), the page no wider than 390, its last link Sign out
//                (.pt-nav-out, #sign-in); no nav-toggle and no .pt-menu anywhere
//   phone-menu   theme.phoneNav 'menu' (B and A, 390): body pnav-menu; one bar with the lockup, Ask me anything and the Menu
//                button (.pt-menu, data-action nav-toggle, aria-controls pt-nav); the tabs hidden until Menu opens them,
//                then every tab and Sign out; no bottom tab bar
//   footer       theme.footer { layout 'columns' | 'single', links }: body foot-columns / foot-single; the footer holds the
//                support line, the disclosure, the legal line (© year, legal name) and Security (#security); an https link
//                is drawn with its label as text, in the same tab (no target), no rel; an http:// and a javascript: link are
//                not drawn; no 'Powered by' (1280 and 390, both directions)
//   nav          theme.navItems: Distributions renamed 'Payments' shows 'Payments' at #distributions; a hidden Updates is not
//                drawn; Home stored hidden is still drawn and first; the stored order is kept; a label over 24 characters
//                shows its first 24; a label with markup is text; a published custom page About us draws #p-about-us after
//                Account (in the tab strip on B phones, in Menu on A phones); NS.frame.navItems(t) returns the same list
//   dark         A under prefers-color-scheme dark (no Appearance stored): ink on paper >= 16:1, muted >= 8.3:1, the
//                sponsor's dark step (--brand-text) >= 4.5:1, the page ground is the dark paper; B with Appearance Dark
//                (data-theme dark): on-band on the band >= 15:1, ink on paper >= 15:1, --brand-on-band >= 4.5:1; B with
//                Appearance Light under a dark device: the light tokens
//   theme        on Home and Documents in both directions (BR-04): density compact / standard / generous sets list-row
//                padding 8 / 12 / 16 (a list's second row, else the table's second row) and (B) plate padding 16 / 24 / 32 with every phone target still 44px; buttons filled /
//                outlined changes the primary's background and border (outlined: border >= 3:1 on paper, text >= 4.5:1;
//                a probe .btn-primary is put in main when the page has none); corners Square / Rounded / Round change
//                --radius-panel and the buttons' radius; each self-serve type pair sets the computed font-family of
//                headings and body (a row's meta line, else a table cell, else a paragraph) to its pair, every font served from the page's own origin; appearance light / dark
//                switches the page ground; the hooks in every header variant x phone navigation at 1280 and 390
// Carried from INVESTOR FRAME (18-09) when it moved to index.html (19-09; each old -> new in 19-09-SUMMARY.md): every
// screen: the footer holds no help-open control; Ask me anything is a button (type button, an aria-hidden svg, the words
// Ask me anything), legible on its ground (>= 4.5:1), shows its words and is over 100px wide on desktop headers (a 44x44
// icon button with a 1px border, its words visually hidden, no aria-label, on phones and in the top bar), in A in the
// display face, italic; rail and band at 1280: the keyboard (Tab through the header in its order on screen, the 2px ring
// in the header's focus colour offset 2px at once, Enter / Space open Help, Escape returns focus); rail and band at 1024:
// nothing in the header overlaps; phone-tabs also at 768; Menu open keeps one .help-entry; part footer also walks the
// invitation pages (a new invitation, its message page, join raising and not raising, sign-in, the bank update and
// activation branches, the co-investor message page) at 1280 and 390.
//   NODE_PATH=$(npm root -g) node frame19.js [--only phone-tabs,phone-strip,phone-menu,footer,nav,dark,theme]
// Phase 19 (19-31) re-base: looks A and B are retired; the ten layouts replace them (body lay lay-<key>; a stored direction
// 'a' opens quarterly, 'b' office). Each removed or changed assertion, old -> new (and what covers it now):
//   rail, band, top, centered  (A/B header shapes at 1280 and 1440: the 264px rail, the 76px band row and sticky tab row, the
//             top bar, the centred lockup) -> parts removed; covered by each layout's own check (home and pages parts: its
//             mast) and LAYOUTS19 'screens' (header floors, nothing overlapping)
//   the A-italic Ask me anything (display face, italic) -> removed; covered by each layout's own check (its mast type)
//   keyboard (rail and band at 1280: Tab through the header in screen order, the 2px ring in the header's focus colour offset
//             2px at once, Enter / Space open Help, Escape returns focus) -> LAYOUTS19 'screens' (keyboard(): order, ring,
//             Enter and Space open Help, Escape returns focus; the ring's 2px solid, focus colour, 2px offset and no outline
//             transition added there by 19-31), for every layout at 1280
//   rail and band at 1024 (nothing in the header overlaps, every tab inside the window) -> LAYOUTS19 'screens' at 1024x768
//             (navigation reachable, nothing overlapping in the header, no overflow)
//   phone-tabs   A (direction 'a') -> layouts office and cinematic with theme.phoneNav 'tabs' stored; body classes look-a
//             pnav-tabs -> lay lay-<key> pnav-tabs; "the top bar 64px tall" -> "the header's top row (.ip-bar, else the
//             header) holds the lockup and Ask me anything as a 44x44 icon" (the height is the layout's mast); the rest
//             unchanged (also at 375 and 768)
//   phone-strip  B -> layouts office and cinematic with theme.phoneNav 'strip' stored; look-b -> lay lay-<key>; the rest unchanged
//   phone-menu   B and A -> layouts office and cinematic; look-<d> -> lay lay-<key>; "one bar with the lockup, Ask me anything
//             and Menu" -> "one row (.ip-bar, else the header's first row): the three left to right, each inside the
//             header, their vertical centres within 12px"; the rest unchanged
//   footer       A and B -> layouts office and cinematic; look-<d> -> lay lay-<key>; the rest (and the invitation pages walk)
//             unchanged
//   nav          A/B at 1280 and 390 -> office and cinematic at 1280 and 390 (cinematic at 390 with phoneNav 'tabs' stored,
//             as A's phone was: every tab reached in Menu); the assertions unchanged
//   dark      "A under a dark device" -> office and nightdesk under a dark device (Appearance follows the device); "B with
//             Appearance Dark" -> office and nightdesk with Appearance Dark (1280, 390); "B with Appearance Light under a
//             dark device" -> office and nightdesk (Night Desk's light variant) with Appearance Light under a dark device.
//             The thresholds are not changed (ink on paper >= 16:1 under a dark device, >= 15:1 under Appearance Dark; muted
//             >= 8.3:1; --brand-text >= 4.5:1; on-band on the band >= 15:1; --brand-on-band >= 4.5:1); the grounds read are
//             the layout's tokens --lay-bg, --lay-ink, --lay-muted (the frame's --ip-paper, --ip-ink, --ip-muted map onto
//             them); look-<d> -> lay lay-<key>. Every other layout: LAYOUTS19 'contrast' and 'honours' (appearance)
//   theme     A and B -> layouts office and quarterly (the two legacy maps); look-<d> -> lay lay-<key>; density: the list-row
//             padding 8 / 12 / 16 unchanged for both; "(B) plate padding 16 / 24 / 32" removed with B's plates (covered by
//             LAYOUTS19 'honours' density for every layout); buttons, corners, type pairs, appearance and the phone targets
//             unchanged; the hooks "in every header variant x phone navigation" -> "in layouts office and quarterly x phone
//             navigation" (the hdr-<header> clause removed with the header shapes; pnav-<phoneNav> and lay-<key> asserted)
// The carried INVESTOR FRAME assertions (19-09 table) stay, each still run, except those named above.
// Screenshots: P6_OUT/frame19.
// The last line is "FRAME19: PASS (parts run: N)" or "FRAME19: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const Y = require('./lib19.js');

const X = Y.X;
const L = X.L;
const T = X.T;
const DAY = '2026-12-07';
const OUT = () => {
  const d = path.join(L.OUT, 'frame19');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([[/^.*\.png$/, 'The self-serve investor frame (plan 19-09): the name says layout (19-31), phone navigation, page and width (this tree)']]);

/* ---------- opening the portal ---------- */
const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
async function go(fr, h, wait) {
  await fr.evaluate((h) => (location.hash = h), h);
  await fr.waitForTimeout(wait || 700);
  await fr.evaluate(() => document.fonts.ready);
}
/** lib10.sample with the sample firm (lib19 FIRM): the firm opened, the demo role investor, its first activated investor. */
async function sample(fr) {
  const firm = Y.FIRM;
  const open = () => ev(fr, (id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), firm);
  if (!(await open())) {
    await ev(fr, (id) => window.CVPortal.app.setClient(id, 'console'), firm);
    await fr.waitForFunction((id) => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id), firm, { timeout: 20000 });
  }
  if (!(await fr.locator('#demo-role').count())) await go(fr, 'console', 700);
  await ev(fr, () => {
    const NS = window.CVPortal;
    const inv = NS.state.ws.investors.find((i) => i.onboarding.status === 'complete' && i.positions.length);
    if (!inv) throw new Error('no activated investor with an investment in the sample');
    NS.state.viewer = inv.id;
  });
  await fr.waitForSelector('#demo-role', { state: 'attached', timeout: 20000 });
  await ev(fr, () => {
    const el = document.getElementById('demo-role');
    el.value = 'investor';
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await fr.waitForFunction(() => window.CVPortal.state.role === 'investor');
  await fr.waitForTimeout(300);
}
const VP = { 1280: null, 1440: { width: 1440, height: 900 }, 1024: { width: 1024, height: 800 }, 768: { width: 768, height: 1024 }, 390: null, 375: { width: 375, height: 667 } };
/**
 * The sample investor at width w (1280, 1440, 390, 375) on route (default overview), with o.layout (19-31), o.direction and o.tenant stored
 * before the page's scripts run; o.scheme 'dark' emulates a dark device. Resolves to { A, fr }.
 */
async function openAt(S, w, o) {
  o = o || {};
  const size = w >= 900 ? 'desktop' : 'phone';
  const { A } = await X.framedAt(S, size, { page: 'diy.html', freeze: DAY });
  if (VP[w]) await A.page.setViewportSize(VP[w]);
  if (o.scheme) await A.page.emulateMedia({ colorScheme: o.scheme });
  await Y.look(A.context, { direction: o.direction, layout: o.layout, tenant: o.tenant || null });
  const fr = await A.reload();
  await sample(fr);
  await go(fr, o.route || 'overview');
  await fr.waitForFunction(() => !document.querySelector('#toasts .toast'), null, { timeout: 8000 }).catch(() => {});
  // the demo's own bar (#demo: sample firm and role pickers) is the demo page's chrome, not part of any published portal
  await ev(fr, () => {
    const d = document.getElementById('demo');
    if (d) d.style.display = 'none';
  });
  if (size === 'desktop') await A.page.mouse.move(5, (VP[w] || { height: 800 }).height - 5);
  return { A, fr };
}
async function shot(A, name) {
  await A.page.screenshot({ path: path.join(OUT(), `${name}.png`) });
}

/* ---------- what every screen must show ---------- */
/** The frame as it stands: body classes, the hooks, the help entries, the frame root. */
const hooksOf = (fr) =>
  ev(fr, () => {
    const q = (s) => document.querySelectorAll(s);
    const vis = (el) => {
      if (!el) return false;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 1 && r.height > 1;
    };
    const nav = document.getElementById('pt-nav');
    return {
      body: document.body.className,
      ip: q('div.ip').length,
      main: q('main#main.ip-main').length,
      ptNav: q('#pt-nav').length,
      ptNavClass: !!nav && nav.classList.contains('pt-nav') && nav.tagName === 'NAV' && !!nav.getAttribute('aria-label'),
      out: q('#pt-nav a.pt-nav-out[href="#sign-in"]').length,
      foot: q('footer.pt-foot').length,
      menu: q('.pt-menu').length,
      menuToggle: q('.pt-menu[data-action="nav-toggle"][aria-controls="pt-nav"]').length,
      toggles: q('[data-action="nav-toggle"]').length,
      help: q('.help-entry').length,
      helpVisible: Array.from(q('.help-entry')).filter(vis).length,
      helpOk: Array.from(q('.help-entry')).every((b) => b.tagName === 'BUTTON' && b.type === 'button' && b.getAttribute('data-action') === 'help-open' && b.getAttribute('aria-haspopup') === 'dialog' && b.textContent.trim() === 'Ask me anything' && !!b.querySelector(':scope > svg[aria-hidden="true"]')),
      footHelp: q('footer.pt-foot [data-action="help-open"]').length,
      ask: (() => {
        const b = document.querySelector('.help-entry');
        if (!b) return null;
        const sp = b.querySelector(':scope > span');
        const s = getComputedStyle(b);
        const r = b.getBoundingClientRect();
        const sr = sp ? sp.getBoundingClientRect() : null;
        // the ground under the entry: its own background, else the nearest ancestor's
        let g = b;
        let bg = s.backgroundColor;
        while (g && /rgba\(0, 0, 0, 0\)|transparent/.test(bg)) {
          g = g.parentElement;
          bg = g ? getComputedStyle(g).backgroundColor : 'rgb(255, 255, 255)';
        }
        return { w: r.width, h: r.height, border: s.borderTopWidth + ' ' + s.borderTopStyle, label: b.getAttribute('aria-label'), spanW: sr ? sr.width : 0, spanH: sr ? sr.height : 0, spanStyle: sp ? getComputedStyle(sp).fontStyle : '', spanFamily: sp ? getComputedStyle(sp).fontFamily : '', display: getComputedStyle(document.body).getPropertyValue('--font-display'), color: s.color, bg };
      })()
    };
  });
/**
 * Floors, noVendor, one .help-entry, the hooks; menu: whether a Menu (.pt-menu) must exist. Reports through check().
 */
async function common(check, A, fr, label, o) {
  o = o || {};
  const h = await hooksOf(fr);
  check(`${label}: the frame root div.ip and main#main.ip-main (${h.ip}, ${h.main})`, h.ip === 1 && h.main === 1, h);
  check(`${label}: exactly one .help-entry, shown, opening Help (${h.help}, shown ${h.helpVisible})`, h.help === 1 && h.helpVisible === 1 && h.helpOk, h);
  check(`${label}: kept hooks: one #pt-nav nav.pt-nav labelled, .pt-nav-out Sign out, footer.pt-foot (${h.ptNav}, ${h.out}, ${h.foot})`, h.ptNav === 1 && h.ptNavClass && h.out === 1 && h.foot === 1, h);
  check(`${label}: the footer holds no help-open control (${h.footHelp})`, h.footHelp === 0, h.footHelp);
  if (h.ask) {
    const k = h.ask;
    const phone = (await ev(fr, () => innerWidth)) < 900;
    const c = await colours(fr, [`computed:.help-entry|color`]);
    const g = await ev(fr, (bg) => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 1;
      const x = cv.getContext('2d');
      x.fillStyle = bg;
      x.fillRect(0, 0, 1, 1);
      const d = x.getImageData(0, 0, 1, 1).data;
      return '#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('');
    }, k.bg);
    const r = ratio(c['computed:.help-entry|color'], g);
    check(`${label}: Ask me anything legible on its ground (${r}:1 >= 4.5)`, r >= 4.5, { colour: c, ground: g });
    if (phone)
      check(`${label}: Ask me anything a 44x44 icon button with a 1px border, its words visually hidden, its accessible name Ask me anything (${px(k.w)}x${px(k.h)}, ${k.border}, words ${px(k.spanW)}x${px(k.spanH)})`, Math.abs(k.w - 44) <= 0.5 && Math.abs(k.h - 44) <= 0.5 && k.border === '1px solid' && k.spanW <= 1 && k.spanH <= 1 && !k.label, k);
    else check(`${label}: Ask me anything shows its words, more than 100px wide (${px(k.w)})`, k.w > 100 && k.spanW > 1 && k.border === '1px solid', k);
  }
  if (o.menu !== undefined) check(`${label}: .pt-menu ${o.menu ? 'present with nav-toggle' : 'absent, no nav-toggle'} (${h.menu}, toggles ${h.toggles})`, o.menu ? h.menu === 1 && h.menuToggle === 1 : h.menu === 0 && h.toggles === 0, h);
  if (o.classes) check(`${label}: body classes ${o.classes.join(' ')}`, o.classes.every((c) => h.body.split(/\s+/).indexOf(c) >= 0), h.body);
  const f = await Y.floors(fr, { current: o.current !== false });
  check(`${label}: 19-UI-SPEC §15 floors (${f.length ? f.join(' | ') : 'none failed'})`, f.length === 0, f);
  const nv = X.noVendor(await Y.investorText(fr));
  check(`${label}: no vendor, model or library name on the screen`, nv.ok, nv.hits && nv.hits.slice(0, 3));
  const outside = A.p10.outside.concat(A.net ? A.net.external : []);
  check(`${label}: no request outside the page's origin`, outside.length === 0, outside.slice(0, 3));
  check(`${label}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
  return h;
}

/** Boxes of the frame's parts (null when absent or not shown). */
const boxes = (fr) =>
  ev(fr, () => {
    const box = (el) => {
      if (!el) return null;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (s.display === 'none' || s.visibility === 'hidden' || r.width <= 1 || r.height <= 1) return null;
      return { l: r.left, t: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom };
    };
    const one = (s) => box(document.querySelector(s));
    const tabs = Array.from(document.querySelectorAll('#pt-nav a:not(.pt-nav-out)')).map((a) => ({ text: a.textContent.trim(), href: a.getAttribute('href'), cur: a.getAttribute('aria-current'), box: box(a) }));
    return {
      vw: innerWidth,
      vh: innerHeight,
      head: one('header.ip-head'),
      bar: one('.ip-bar'),
      logo: one('.ip-logo'),
      ask: one('.help-entry'),
      nav: one('#pt-nav'),
      tabsRow: one('.ip-tabs'),
      who: one('.ip-who'),
      whoOut: one('.ip-who a[href="#sign-in"]'),
      main: one('main#main'),
      tabbar: one('nav.ip-tabbar'),
      menuBtn: one('.pt-menu'),
      out: one('#pt-nav .pt-nav-out'),
      tabs
    };
  });

/* ---------- colours: every token resolved to sRGB by a canvas ---------- */
/** The colours of CSS custom properties (or 'computed:<selector>|<prop>') as #rrggbb, read inside .ip (or the body). */
const colours = (fr, names) =>
  ev(fr, (names) => {
    const host = document.querySelector('.ip') || document.body;
    const p = document.createElement('i');
    host.appendChild(p);
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const g = cv.getContext('2d', { willReadFrequently: true });
    const hex = (css) => {
      g.clearRect(0, 0, 1, 1);
      g.fillStyle = '#000';
      g.fillStyle = css;
      g.fillRect(0, 0, 1, 1);
      const d = g.getImageData(0, 0, 1, 1).data;
      return '#' + [d[0], d[1], d[2]].map((x) => x.toString(16).padStart(2, '0')).join('');
    };
    const o = {};
    names.forEach((n) => {
      if (n.indexOf('computed:') === 0) {
        const [sel, prop] = n.slice(9).split('|');
        const el = document.querySelector(sel);
        o[n] = el ? hex(getComputedStyle(el).getPropertyValue(prop)) : null;
        return;
      }
      p.style.color = '';
      p.style.color = `var(${n})`;
      const c = getComputedStyle(p).color;
      o[n] = getComputedStyle(p).getPropertyValue('color') && getComputedStyle(host).getPropertyValue(n).trim() ? hex(c) : null;
    });
    p.remove();
    return o;
  }, names);
const ratio = (a, b) => (a && b ? Math.round(X.contrast(a, b) * 100) / 100 : 0);
const px = (v) => Math.round(v * 10) / 10;

const ROUTES = ['overview', 'documents'];

// keys() and mid() (the header keyboard; nothing overlapping at 1024) moved to LAYOUTS19 'screens' (19-31)

/* ---------- the invitation, sign-up, sign-in, activation and bank pages (carried from INVESTOR FRAME invitation) ---------- */
// These pages draw their own header (.pt-head) and, where they draw one, the frame's footer: one .help-entry in the header
// exactly when the footer is drawn, at the header's right, none in the footer. Kestrel Bay (lib10 sample), clock 2026-11-27.
const ASK = 'Ask me anything';
const near = (a, b, d) => Math.abs(a - b) <= (d === undefined ? 0.5 : d);
async function invitationAt(S, w) {
  const { A, fr } = await X.framedAt(S, w >= 900 ? 'desktop' : 'phone', { page: 'diy.html', freeze: '2026-11-27' });
  await T.sample(fr, { role: 'admin' });
  await go(fr, 'console');
  return { A, fr };
}
async function invitationPages(check, S) {
    const head = (fr) =>
      fr.evaluate(() => {
        const box = (el) => {
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height };
        };
        const hd = document.querySelector('.pt-head');
        const inn = hd && hd.querySelector('.pt-head-in');
        const help = Array.from(document.querySelectorAll('.help-entry'));
        const note = hd && hd.querySelector('.ob-note');
        const foot = document.querySelector('.pt-foot');
        const cs = inn ? getComputedStyle(inn) : null;
        return {
          head: !!hd,
          lockup: !!(hd && hd.querySelector('.pt-logo .lockup')),
          note: note ? { text: note.textContent, box: box(note) } : null,
          count: help.length,
          inHead: help.length === 1 && !!hd && hd.contains(help[0]),
          help: help[0] ? { box: box(help[0]), text: help[0].textContent.trim(), action: help[0].getAttribute('data-action'), popup: help[0].getAttribute('aria-haspopup'), border: getComputedStyle(help[0]).borderTopWidth } : null,
          edge: inn ? box(inn).r - parseFloat(cs.paddingRight) : null,
          foot: !!foot,
          footHelp: foot ? foot.querySelectorAll('[data-action="help-open"]').length : 0,
          helpClasses: document.querySelectorAll('[class^="help-"], [class*=" help-"]').length,
          sw: document.documentElement.scrollWidth,
          w: innerWidth
        };
      });
    const pageAt = async (fr, A, w, name, note) => {
      await fr.evaluate(() => window.scrollTo(0, 0));
      await fr.evaluate(() => document.fonts.ready);
      await fr.waitForTimeout(300);
      const p = await head(fr);
      await shot(A, `inv-${name}-${w}`);
      const where = w < 900 ? 'a 44x44 icon button' : 'the engraved field';
      const ok = p.head && p.lockup && p.count === 1 && p.inHead && !!p.help && p.help.text === ASK && p.help.action === 'help-open' && p.help.popup === 'dialog' && p.edge !== null && near(p.help.box.r, p.edge, 2) && (note ? !!p.note && p.note.text === note && p.note.box.r <= p.help.box.l : true) && (w < 900 ? near(p.help.box.w, 44) && near(p.help.box.h, 44) && p.help.border === '1px' : p.help.box.w > 100) && p.foot && p.footHelp === 0 && p.sw === p.w;
      check(`invitation pages ${w} ${name}: the header holds the lockup${note ? `, "${note}"` : ''} and one .help-entry at its right (${where}); the footer has no help-open control`, ok, p);
      return p;
    };
    for (const w of [1280, 390]) {
      const { A, fr } = await invitationAt(S, w);
      try {
        // a new invitation's first step
        const off = await T.ws(fr, (ws) => {
          const o = ws.offerings.find((x) => x.status === 'Raising') || ws.offerings[0];
          o.status = 'Raising';
          return o.id;
        });
        const inv = await L.createInvitation(fr, { name: w === 390 ? 'Ottoline Varga-Mbeki' : 'Leopold Asante-Ferreira', email: w === 390 ? 'ottoline.varga@example.com' : 'leopold.asante@example.com', type: 'individual', offeringId: off });
        await go(fr, 'invite-' + inv.token);
        await fr.waitForSelector('.ivf-form', { timeout: 20000 });
        await pageAt(fr, A, w, 'invite', 'Account setup');
        // the invitation's message page (a link that is not on file): it draws the footer, so it has the entry
        await go(fr, 'invite-p18NoSuchInvitationToken');
        await pageAt(fr, A, w, 'invite-message', '');
        // join-<id> for an open offering, then for one that is not raising (no footer today: no entry, W5)
        await go(fr, 'join-' + off);
        await fr.waitForSelector('form[data-form="join"]', { timeout: 15000 });
        await pageAt(fr, A, w, 'join', 'Investor sign-up');
        await T.ws(fr, (ws, id) => (ws.offerings.find((x) => x.id === id).status = 'Closed'), off);
        await go(fr, 'join-' + off);
        const closed = await head(fr);
        check(`invitation pages join not raising: ${closed.count} help entries (${w}; no footer: ${!closed.foot})`, closed.count === 0 && !closed.foot && closed.head, closed);
        await T.ws(fr, (ws, id) => (ws.offerings.find((x) => x.id === id).status = 'Raising'), off);
        // the sign-in page (it draws the footer)
        await go(fr, 'console');
        await T.sample(fr, { role: 'investor' });
        await go(fr, 'sign-in');
        await pageAt(fr, A, w, 'sign-in', '');
        // the bank update page and the onboarding view's other branches: an entry exactly when the footer is drawn
        await go(fr, 'account');
        await fr.locator('[data-action="update-bank"]').first().click();
        await fr.waitForTimeout(700);
        const branch = async (label, fn) => {
          await fr.evaluate(fn);
          await fr.waitForTimeout(400);
          await fr.evaluate(() => window.scrollTo(0, 0));
          const p = await head(fr);
          check(`invitation pages ${w} ${label}: ${p.count} help entr${p.count === 1 ? 'y' : 'ies'}, footer ${p.foot ? 'drawn' : 'not drawn'} (one entry exactly when the footer is drawn)`, p.head && p.count === (p.foot ? 1 : 0) && p.footHelp === 0 && (!p.count || p.inHead), p);
          return p;
        };
        // its step page draws no footer (no Help today): no entry (W5); its done page draws the footer: the entry
        const b1 = await branch('bank update, its step', () => window.CVPortal.app.render());
        await shot(A, `inv-bank-${w}`);
        const b2 = await branch('bank update, done', () => {
          window.CVPortal.state.ui.ob.done = true;
          window.CVPortal.app.render();
        });
        await pageAt(fr, A, w, 'bank-done', 'Update bank account');
        const b3 = await branch('activation (Account activation), its step', () => {
          Object.assign(window.CVPortal.state.ui.ob, { mode: 'full', done: false, step: 0 });
          window.CVPortal.app.render();
        });
        await shot(A, `inv-activation-${w}`);
        const b4 = await branch('activation (Account activation), done', () => {
          window.CVPortal.state.ui.ob.done = true;
          window.CVPortal.app.render();
        });
        await pageAt(fr, A, w, 'activation-done', 'Account activation');
        const b5 = await branch('activation with no account to activate', () => {
          window.CVPortal.state.ui.ob = null;
          window.CVPortal.app.render();
        });
        check(`invitation pages ${w}: the branches drawn: the done pages with the footer, the step pages and the page with no account without it`, !b1.foot && b2.foot && !b3.foot && b4.foot && !b5.foot && !!b1.note && b1.note.text === 'Update bank account' && !!b3.note && b3.note.text === 'Account activation', { b1: b1.foot, b2: b2.foot, b3: b3.foot, b4: b4.foot, b5: b5.foot });
        // the co-investor link's message page (a link that is not on file): it draws the footer
        await go(fr, 'co-p18NoSuchCoInvestorToken', 1200);
        await pageAt(fr, A, w, 'co-message', '');
        check(`invitation pages ${w}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
      } finally {
        await A.context.close();
      }
    }
}

/* ---------- parts ---------- */
const parts = {
  async 'phone-tabs'({ check, S }) {
    for (const lay of ['office', 'cinematic']) for (const w of [390, 375, 768]) {
      const { A, fr } = await openAt(S, w, { layout: lay, tenant: { theme: { phoneNav: 'tabs' } } });
      try {
        const label = `${lay} phone tabs ${w}`;
        await common(check, A, fr, label, { classes: ['lay', 'lay-' + lay, 'pnav-tabs'], menu: true });
        const b = await boxes(fr);
        const row = b.bar || b.head;
        const inRow = (x) => !!x && !!row && x.t >= row.t - 0.5 && x.b <= row.b + 0.5;
        check(`${label}: the header's top row (${row && px(row.h)}px, the layout's mast) holds the lockup and Ask me anything as a 44x44 icon`, !!row && inRow(b.logo) && inRow(b.ask) && Math.abs(b.ask.w - 44) <= 0.5 && Math.abs(b.ask.h - 44) <= 0.5, { row, logo: b.logo, ask: b.ask });
        const bar = await ev(fr, () => {
          const n = document.querySelector('nav.ip-tabbar');
          if (!n) return null;
          const cells = Array.from(n.querySelectorAll(':scope > a, :scope > button')).map((c) => {
            const r = c.getBoundingClientRect();
            return { text: c.textContent.trim(), h: r.height, w: r.width, cur: c.getAttribute('aria-current'), menu: c.classList.contains('pt-menu') };
          });
          return { label: n.getAttribute('aria-label') || '', pos: getComputedStyle(n).position, cells, pad: getComputedStyle(document.documentElement).scrollPaddingBottom };
        });
        check(`${label}: the bottom tab bar, labelled, fixed at the bottom`, !!bar && !!bar.label && bar.pos === 'fixed' && !!b.tabbar && Math.abs(b.tabbar.b - b.vh) <= 1, { bar: bar && { label: bar.label, pos: bar.pos }, box: b.tabbar });
        check(`${label}: 5 cells Home, Investments, Distributions, Documents, Menu (${bar && bar.cells.map((c) => c.text).join(', ')})`, !!bar && JSON.stringify(bar.cells.map((c) => c.text)) === JSON.stringify(['Home', 'Investments', 'Distributions', 'Documents', 'Menu']) && bar.cells[4].menu, bar && bar.cells);
        check(`${label}: every cell at least 56px tall`, !!bar && bar.cells.every((c) => c.h >= 55.5 && c.w >= 44), bar && bar.cells.map((c) => px(c.h)));
        check(`${label}: Home is the current cell`, !!bar && bar.cells[0].cur === 'page', bar && bar.cells.map((c) => c.cur));
        check(`${label}: scroll-padding-bottom (${bar && bar.pad}) at least the bar's height (${b.tabbar && px(b.tabbar.h)})`, !!bar && !!b.tabbar && parseFloat(bar.pad) >= b.tabbar.h - 0.5, { pad: bar && bar.pad });
        check(`${label}: the tabs hidden until Menu opens them`, !b.nav, b.nav);
        await shot(A, `${lay}-phone-tabs-${w}`);
        await fr.click('nav.ip-tabbar .pt-menu');
        await fr.waitForTimeout(500);
        const m = await boxes(fr);
        const exp = await ev(fr, () => (document.querySelector('.pt-menu') || {}).getAttribute && document.querySelector('.pt-menu').getAttribute('aria-expanded'));
        const names = m.tabs.filter((x) => x.box).map((x) => x.text);
        check(`${label}: Menu opens every tab and Sign out (${names.join(', ')}; Sign out ${m.out ? 'shown' : 'hidden'}; aria-expanded ${exp})`, !!m.nav && names.length === m.tabs.length && names.length >= 6 && !!m.out && exp === 'true', names);
        const f = await Y.floors(fr, { current: true, focus: false, motion: false });
        check(`${label}, Menu open: floors (${f.length ? f.join(' | ') : 'none failed'})`, f.length === 0, f);
        const mh = await hooksOf(fr);
        check(`${label}, Menu open: still one .help-entry, the page as wide as the window`, mh.help === 1 && (await ev(fr, () => document.documentElement.scrollWidth)) <= w, mh.help);
        await shot(A, `${lay}-phone-tabs-menu-${w}`);
      } finally {
        await A.context.close();
      }
    }
  },
  async 'phone-strip'({ check, S }) {
    for (const lay of ['office', 'cinematic']) for (const route of ROUTES) {
      const { A, fr } = await openAt(S, 390, { layout: lay, route, tenant: { theme: { phoneNav: 'strip' } } });
      try {
        const label = `${lay} phone strip ${route} 390`;
        await common(check, A, fr, label, { classes: ['lay', 'lay-' + lay, 'pnav-strip'], menu: false });
        const st = await ev(fr, () => {
          const n = document.getElementById('pt-nav');
          if (!n) return null;
          const s = getComputedStyle(n);
          const r = n.getBoundingClientRect();
          const links = Array.from(n.querySelectorAll('a'));
          const last = links[links.length - 1];
          return { h: r.height, ox: s.overflowX, sw: n.scrollWidth, cw: n.clientWidth, doc: document.documentElement.scrollWidth, last: last ? { text: last.textContent.trim(), href: last.getAttribute('href'), out: last.classList.contains('pt-nav-out') } : null, n: links.length };
        });
        check(`${label}: the tab strip 48px tall (${st && px(st.h)})`, !!st && Math.abs(st.h - 48) <= 0.5, st);
        check(`${label}: it scrolls sideways inside its own box (overflow-x ${st && st.ox}, ${st && st.sw} > ${st && st.cw})`, !!st && /auto|scroll/.test(st.ox) && st.sw > st.cw, st);
        check(`${label}: the page no wider than 390 (${st && st.doc})`, !!st && st.doc <= 390, st);
        check(`${label}: the strip ends with Sign out (.pt-nav-out, #sign-in)`, !!st && !!st.last && st.last.text === 'Sign out' && st.last.href === '#sign-in' && st.last.out, st && st.last);
        await ev(fr, () => (document.getElementById('pt-nav').scrollLeft = 10000));
        await fr.waitForTimeout(200);
        const seen = await ev(fr, () => {
          const r = document.querySelector('#pt-nav .pt-nav-out').getBoundingClientRect();
          return { l: r.left, r: r.right };
        });
        check(`${label}: scrolled to its end, Sign out is inside the window`, seen.l >= 0 && seen.r <= 390.5, seen);
        await ev(fr, () => (document.getElementById('pt-nav').scrollLeft = 0));
        await shot(A, `${lay}-phone-strip-${route}-390`);
      } finally {
        await A.context.close();
      }
    }
  },
  async 'phone-menu'({ check, S }) {
    for (const direction of ['office', 'cinematic']) {
      const { A, fr } = await openAt(S, 390, { layout: direction, tenant: { theme: { phoneNav: 'menu' } } });
      try {
        const label = `${direction} phone menu 390`;
        // Menu closed: no tab is shown, so no current tab is asked for (Menu open is measured below with it)
        await common(check, A, fr, label, { classes: ['lay', 'lay-' + direction, 'pnav-menu'], menu: true, current: false });
        const b = await boxes(fr);
        const row = b.bar || b.head;
        const mid = (x) => x.t + x.h / 2;
        check(`${label}: one row with the lockup, Ask me anything and Menu, left to right`, !!row && !!b.logo && !!b.ask && !!b.menuBtn && b.logo.r <= b.ask.l + 0.5 && b.ask.r <= b.menuBtn.l + 0.5 && [b.logo, b.ask, b.menuBtn].every((x) => x.t >= row.t - 0.5 && x.b <= row.b + 0.5 && Math.abs(mid(x) - mid(b.ask)) <= 12), { row, logo: b.logo, ask: b.ask, menu: b.menuBtn });
        check(`${label}: no bottom tab bar; the tabs hidden until Menu opens them`, !b.tabbar && !b.nav, { tabbar: b.tabbar, nav: b.nav });
        await shot(A, `${direction}-phone-menu-390`);
        await fr.click('.pt-menu');
        await fr.waitForTimeout(500);
        const m = await boxes(fr);
        const exp = await ev(fr, () => document.querySelector('.pt-menu').getAttribute('aria-expanded'));
        const names = m.tabs.filter((x) => x.box).map((x) => x.text);
        check(`${label}: Menu opens every tab and Sign out (${names.join(', ')}; aria-expanded ${exp})`, !!m.nav && names.length === m.tabs.length && names.length >= 6 && !!m.out && exp === 'true', names);
        const f = await Y.floors(fr, { current: true, focus: false, motion: false });
        check(`${label}, Menu open: floors (${f.length ? f.join(' | ') : 'none failed'})`, f.length === 0, f);
        const mh = await hooksOf(fr);
        check(`${label}, Menu open: still one .help-entry, the page as wide as the window`, mh.help === 1 && (await ev(fr, () => document.documentElement.scrollWidth)) <= 390, mh.help);
        await shot(A, `${direction}-phone-menu-open-390`);
      } finally {
        await A.context.close();
      }
    }
  },
  async footer({ check, S }) {
    await invitationPages(check, S);
    const links = [
      { label: 'Investor letters', url: 'https://ashwell.example/letters' },
      { label: 'Old site', url: 'http://ashwell.example/old' },
      { label: 'Script', url: 'javascript:alert(1)' },
      { label: 'Tax <b>center</b>', url: 'https://ashwell.example/tax' }
    ];
    for (const layout of ['columns', 'single']) {
      for (const direction of ['office', 'cinematic']) {
        for (const w of [1280, 390]) {
          const { A, fr } = await openAt(S, w, { layout: direction, tenant: { theme: { footer: { layout, links } } } });
          try {
            const label = `${direction} footer ${layout} ${w}`;
            await common(check, A, fr, label, { classes: ['lay', 'lay-' + direction, 'foot-' + layout] });
            const f = await ev(fr, () => {
              const NS = window.CVPortal;
              const t = NS.state.ws.tenant;
              const el = document.querySelector('footer.pt-foot');
              const txt = el ? el.innerText : '';
              const as = el ? Array.from(el.querySelectorAll('a')).map((a) => ({ href: a.getAttribute('href'), text: a.textContent.trim(), target: a.getAttribute('target'), rel: a.getAttribute('rel'), html: a.innerHTML })) : [];
              return { txt, as, support: [t.support.team, t.support.phone, t.support.email, t.support.hours].filter(Boolean), disc: t.disclaimer || '', legal: t.legalName, year: new Date().getFullYear() };
            });
            check(`${label}: the support line, the disclosure and the legal line (© ${f.year} ${f.legal})`, f.support.every((s) => f.txt.indexOf(s) >= 0) && (!f.disc || f.txt.indexOf(f.disc) >= 0) && f.txt.indexOf(`© ${f.year} ${f.legal}`) >= 0, f.txt.slice(0, 300));
            check(`${label}: Security (#security) shown`, f.as.some((a) => a.href === '#security' && a.text === 'Security'), f.as);
            check(`${label}: no 'Powered by'`, !/Powered by/i.test(f.txt), f.txt.slice(-200));
            const https = f.as.filter((a) => /^https:/.test(a.href || ''));
            check(`${label}: the two https links drawn, labels as text, same tab, no rel (${https.map((a) => a.text).join(' | ')})`, https.length === 2 && https[0].text === 'Investor letters' && https[0].href === 'https://ashwell.example/letters' && https[1].text === 'Tax <b>center</b>' && !/<b>/.test(https[1].html) && https.every((a) => a.target === null && a.rel === null), https);
            check(`${label}: the http:// and javascript: links not drawn`, !f.as.some((a) => /^(http:|javascript:)/i.test(a.href || '')) && f.txt.indexOf('Old site') < 0 && f.txt.indexOf('Script') < 0, f.as);
            await shot(A, `${direction}-footer-${layout}-${w}`);
          } finally {
            await A.context.close();
          }
        }
      }
    }
  },
  async nav({ check, S }) {
    const long = 'Statements and tax forms archive';
    const tenant = {
      theme: {
        navItems: [
          { route: 'documents', label: long, shown: true },
          { route: 'overview', label: 'Home', shown: false },
          { route: 'distributions', label: 'Payments', shown: true },
          { route: 'updates', label: 'Updates', shown: false },
          { route: 'investments', label: 'Holdings <i>x</i>', shown: true }
        ]
      },
      pages: { custom: [{ slug: 'about-us', name: 'About us' }], published: { 'custom:about-us': { version: 1, page: 'custom:about-us', blocks: [] } } }
    };
    for (const [direction, w] of [['cinematic', 1280], ['office', 1280], ['office', 390], ['cinematic', 390]]) {
      // cinematic at 390 with the bottom tabs stored (as A's phone was): every tab reached in Menu
      const tabs = w === 390 && direction === 'cinematic';
      const { A, fr } = await openAt(S, w, { layout: direction, tenant: tabs ? Object.assign({}, tenant, { theme: Object.assign({}, tenant.theme, { phoneNav: 'tabs' }) }) : tenant });
      try {
        const label = `${direction} nav ${w}`;
        await common(check, A, fr, label, { classes: ['lay', 'lay-' + direction] });
        if (tabs) {
          await fr.click('nav.ip-tabbar .pt-menu');
          await fr.waitForTimeout(500);
        }
        const n = await ev(fr, () => {
          const NS = window.CVPortal;
          const links = Array.from(document.querySelectorAll('#pt-nav a:not(.pt-nav-out)')).map((a) => ({ href: a.getAttribute('href'), text: a.textContent.trim(), html: a.innerHTML }));
          const shown = Array.from(document.querySelectorAll('#pt-nav a:not(.pt-nav-out)')).map((a) => a.getBoundingClientRect().width > 1);
          const api = NS.frame && NS.frame.navItems ? NS.frame.navItems(NS.state.ws.tenant).map((x) => ({ route: x.route, label: x.label })) : null;
          return { links, shown, api };
        });
        const hrefs = n.links.map((x) => x.href);
        const text = (h) => (n.links.find((x) => x.href === h) || {}).text;
        check(`${label}: Home drawn and first although stored hidden (${hrefs.join(' ')})`, hrefs[0] === '#overview' && text('#overview') === 'Home', hrefs);
        check(`${label}: Distributions renamed: 'Payments' at #distributions`, text('#distributions') === 'Payments', n.links);
        check(`${label}: a hidden Updates is not drawn`, hrefs.indexOf('#updates') < 0, hrefs);
        const ord = ['#overview', '#documents', '#distributions', '#investments'].map((h) => hrefs.indexOf(h));
        check(`${label}: the stored order kept (Home, Documents, Payments, Investments: ${ord.join(',')})`, ord.every((x, i) => x >= 0 && (i === 0 || x > ord[i - 1])), hrefs);
        check(`${label}: a label over 24 characters shows its first 24 ('${text('#documents')}')`, text('#documents') === long.slice(0, 24), text('#documents'));
        const inv = n.links.find((x) => x.href === '#investments') || {};
        check(`${label}: a label with markup is text ('${inv.text}')`, inv.text === 'Holdings <i>x</i>' && !/<i>/.test(inv.html), inv);
        const ia = hrefs.indexOf('#account');
        check(`${label}: the published custom page About us at #p-about-us right after Account`, ia >= 0 && hrefs[ia + 1] === '#p-about-us' && text('#p-about-us') === 'About us', hrefs);
        if (w === 390) check(`${label}: every tab reachable on the phone (${tabs ? 'in Menu' : 'in the strip'})`, n.shown.every(Boolean), n.shown);
        check(`${label}: NS.frame.navItems(t) gives the same list`, !!n.api && JSON.stringify(n.api.map((x) => '#' + x.route)) === JSON.stringify(hrefs), n.api);
        await shot(A, `${direction}-nav-${w}`);
      } finally {
        await A.context.close();
      }
    }
  },
  async dark({ check, S }) {
    // 19-31: office (the default) and Night Desk (its own scheme dark) in place of directions A and B; the grounds are the
    // layout's tokens (--lay-bg, --lay-ink, --lay-muted); the thresholds unchanged
    for (const lay of ['office', 'nightdesk']) {
      {
        const { A, fr } = await openAt(S, 1280, { layout: lay, scheme: 'dark', tenant: { appearance: 'auto' } });
        try {
          const label = `${lay} dark device 1280`;
          await common(check, A, fr, label, { classes: ['lay', 'lay-' + lay] });
          const c = await colours(fr, ['--lay-bg', '--lay-ink', '--lay-muted', '--brand-text', 'computed:body|background-color', 'computed:main#main|color']);
          const th = await ev(fr, () => document.documentElement.getAttribute('data-theme'));
          check(`${label}: the device's dark appearance applies (data-theme ${th}; ground ${c['computed:body|background-color']} = --lay-bg ${c['--lay-bg']})`, th !== 'light' && !!c['--lay-bg'] && c['computed:body|background-color'] === c['--lay-bg'] && ratio('#000000', c['--lay-bg']) < 2, c);
          check(`${label}: ink on paper ${ratio(c['--lay-ink'], c['--lay-bg'])}:1 (>= 16)`, ratio(c['--lay-ink'], c['--lay-bg']) >= 16, c);
          check(`${label}: muted on paper ${ratio(c['--lay-muted'], c['--lay-bg'])}:1 (>= 8.3)`, ratio(c['--lay-muted'], c['--lay-bg']) >= 8.3, c);
          check(`${label}: the sponsor's dark step ${ratio(c['--brand-text'], c['--lay-bg'])}:1 (>= 4.5)`, ratio(c['--brand-text'], c['--lay-bg']) >= 4.5, c);
          await shot(A, `${lay}-dark-device-1280`);
        } finally {
          await A.context.close();
        }
      }
      for (const w of [1280, 390]) {
        const { A, fr } = await openAt(S, w, { layout: lay, tenant: { appearance: 'dark' } });
        try {
          const label = `${lay} Appearance Dark ${w}`;
          await common(check, A, fr, label, { classes: ['lay', 'lay-' + lay] });
          const c = await colours(fr, ['--lay-bg', '--lay-ink', '--band', '--on-band', '--brand-on-band', '--brand-text', 'computed:body|background-color']);
          const th = await ev(fr, () => document.documentElement.getAttribute('data-theme'));
          check(`${label}: data-theme dark and the dark paper (${c['computed:body|background-color']})`, th === 'dark' && c['computed:body|background-color'] === c['--lay-bg'] && ratio('#000000', c['--lay-bg']) < 2, { th, c });
          check(`${label}: on-band on the band ${ratio(c['--on-band'], c['--band'])}:1 (>= 15)`, ratio(c['--on-band'], c['--band']) >= 15, c);
          check(`${label}: ink on paper ${ratio(c['--lay-ink'], c['--lay-bg'])}:1 (>= 15)`, ratio(c['--lay-ink'], c['--lay-bg']) >= 15, c);
          check(`${label}: the sponsor's step on the band ${ratio(c['--brand-on-band'], c['--band'])}:1 and on paper ${ratio(c['--brand-text'], c['--lay-bg'])}:1 (>= 4.5)`, ratio(c['--brand-on-band'], c['--band']) >= 4.5 && ratio(c['--brand-text'], c['--lay-bg']) >= 4.5, c);
          await shot(A, `${lay}-dark-${w}`);
        } finally {
          await A.context.close();
        }
      }
      {
        const { A, fr } = await openAt(S, 1280, { layout: lay, scheme: 'dark', tenant: { appearance: 'light' } });
        try {
          const label = `${lay} Appearance Light on a dark device 1280`;
          await common(check, A, fr, label, { classes: ['lay', 'lay-' + lay] });
          const c = await colours(fr, ['--lay-bg', '--lay-ink', 'computed:body|background-color']);
          check(`${label}: the light paper (${c['computed:body|background-color']}), ink on paper ${ratio(c['--lay-ink'], c['--lay-bg'])}:1 (>= 15)`, c['computed:body|background-color'] === c['--lay-bg'] && ratio('#ffffff', c['--lay-bg']) < 1.2 && ratio(c['--lay-ink'], c['--lay-bg']) >= 15, c);
        } finally {
          await A.context.close();
        }
      }
    }
  },
  async theme({ check, S }) {
    const measure = (fr) =>
      ev(fr, () => {
        const pad = (sel) => {
          const el = document.querySelector(sel);
          return el ? parseFloat(getComputedStyle(el).paddingTop) : null;
        };
        // the second row (a list's first row has no top padding by design)
        const row = pad('main#main .list > :nth-child(2)');
        return { row: row != null ? row : pad('main#main .tbl tbody tr:nth-child(2) td'), plate: pad('main#main .sec') };
      });
    const set = async (fr, fn, arg) => {
      await fr.evaluate(
        ({ src, arg }) => {
          const NS = window.CVPortal;
          new Function('return (' + src + ')')()(NS.state.ws.tenant, arg);
          NS.app.applyTenant();
          NS.app.render();
        },
        { src: fn.toString(), arg: arg === undefined ? null : arg }
      );
      await fr.waitForTimeout(250);
    };
    const STEP = { compact: [8, 16], standard: [12, 24], generous: [16, 32] };
    // 19-31: layouts office and quarterly (the two legacy maps) in place of directions B and A
    for (const direction of ['quarterly', 'office']) {
      const D = direction;
      for (const route of ROUTES) {
        // density, desktop
        const { A, fr } = await openAt(S, 1280, { layout: direction, route });
        try {
          await common(check, A, fr, `${D} theme ${route} 1280`, { classes: ['lay', 'lay-' + direction, 'dens-standard', 'btn-filled'] });
          for (const d of ['compact', 'standard', 'generous']) {
            await set(fr, (t, d) => (t.theme = Object.assign({}, t.theme, { density: d })), d);
            await go(fr, route, 400);
            const m = await measure(fr);
            const cls = await ev(fr, () => document.body.className);
            const want = STEP[d];
            // 19-31: B's plate padding removed with B's plates (LAYOUTS19 honours density covers every layout)
            check(`${D} ${route} density ${d}: list rows ${m.row}px (want ${want[0]})`, cls.indexOf('dens-' + d) >= 0 && m.row === want[0], m);
          }
          await set(fr, (t) => (t.theme = Object.assign({}, t.theme, { density: 'standard' })));
          // buttons
          const probe = async () => {
            await go(fr, route, 400);
            await ev(fr, () => {
              if (!document.querySelector('main#main .btn-primary')) {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'btn btn-primary frame19-probe';
                b.textContent = 'Probe';
                document.querySelector('main#main').appendChild(b);
              }
            });
            return colours(fr, ['computed:main#main .btn-primary|background-color', 'computed:main#main .btn-primary|border-top-color', 'computed:main#main .btn-primary|color', '--ip-paper', '--brand-fill']);
          };
          await set(fr, (t) => (t.theme = Object.assign({}, t.theme, { buttons: 'filled' })));
          const f = await probe();
          await set(fr, (t) => (t.theme = Object.assign({}, t.theme, { buttons: 'outlined' })));
          const o = await probe();
          const ocls = await ev(fr, () => document.body.className);
          const bg = 'computed:main#main .btn-primary|background-color';
          const bd = 'computed:main#main .btn-primary|border-top-color';
          const tx = 'computed:main#main .btn-primary|color';
          check(`${D} ${route} buttons filled: the primary filled in --brand-fill (${f[bg]} vs ${f['--brand-fill']})`, f[bg] === f['--brand-fill'], f);
          check(`${D} ${route} buttons outlined: btn-outlined, background the paper, border ${ratio(o[bd], o['--ip-paper'])}:1 (>= 3), text ${ratio(o[tx], o['--ip-paper'])}:1 (>= 4.5)`, ocls.indexOf('btn-outlined') >= 0 && o[bg] !== f[bg] && ratio(o[bd], o['--ip-paper']) >= 3 && ratio(o[tx], o['--ip-paper']) >= 4.5, o);
          await set(fr, (t) => (t.theme = Object.assign({}, t.theme, { buttons: 'filled' })));
          // corners
          const radii = {};
          for (const r of ['sharp', 'soft', 'round']) {
            await set(fr, (t, r) => (t.radius = r), r);
            await go(fr, route, 400);
            await probe();
            radii[r] = await ev(fr, () => ({ panel: getComputedStyle(document.querySelector('.ip')).getPropertyValue('--radius-panel').trim(), btn: getComputedStyle(document.querySelector('main#main .btn-primary')).borderTopLeftRadius }));
          }
          check(`${D} ${route} corners Square / Rounded / Round: --radius-panel ${radii.sharp.panel} / ${radii.soft.panel} / ${radii.round.panel}, buttons ${radii.sharp.btn} / ${radii.soft.btn} / ${radii.round.btn}`, radii.sharp.panel !== radii.soft.panel && radii.sharp.btn !== radii.soft.btn && radii.soft.btn !== radii.round.btn && parseFloat(radii.sharp.btn) < parseFloat(radii.soft.btn), radii);
          // type pairs
          const fonts = await ev(fr, () => Object.keys(window.CVPortal.brand.FONTS));
          const bad = [];
          for (const k of fonts) {
            await set(fr, (t, k) => (t.font = k), k);
            await go(fr, route, 500);
            const got = await ev(fr, (k) => {
              const F = window.CVPortal.brand.FONTS[k];
              const first = (s) => String(s).split(',')[0].replace(/['"]/g, '').trim();
              const h = document.querySelector('main#main h1, main#main h2');
              const p = document.querySelector('main#main .list-meta, main#main .td-meta') || document.querySelector('main#main td') || document.querySelector('main#main p');
              return { k, wantD: first(F.display), wantB: first(F.body), gotD: h ? first(getComputedStyle(h).fontFamily) : '', gotB: p ? first(getComputedStyle(p).fontFamily) : '' };
            }, k);
            if (got.wantD !== got.gotD || got.wantB !== got.gotB) bad.push(got);
          }
          const outside = A.p10.outside.slice();
          check(`${D} ${route} each of the ${fonts.length} type pairs sets headings and body to its pair, served from the page's own origin`, fonts.length === 8 && !bad.length && !outside.length, { bad, outside: outside.slice(0, 3) });
          // appearance
          const ground = {};
          for (const ap of ['light', 'dark']) {
            await set(fr, (t, ap) => (t.appearance = ap), ap);
            await ev(fr, () => window.CVPortal.app.applyAppearance());
            await go(fr, route, 400);
            ground[ap] = (await colours(fr, ['computed:body|background-color', '--ip-paper']));
          }
          check(`${D} ${route} appearance light / dark switches the tokens (${ground.light['computed:body|background-color']} / ${ground.dark['computed:body|background-color']})`, ground.light['--ip-paper'] !== ground.dark['--ip-paper'] && ground.dark['computed:body|background-color'] === ground.dark['--ip-paper'] && ground.light['computed:body|background-color'] === ground.light['--ip-paper'], ground);
          check(`${D} ${route}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
        } finally {
          await A.context.close();
        }
      }
      // density on the phone: every target 44px at every density
      for (const d of ['compact', 'generous']) {
        const { A, fr } = await openAt(S, 390, { layout: direction, route: 'documents', tenant: { theme: { density: d } } });
        try {
          await common(check, A, fr, `${D} density ${d} documents 390`, { classes: ['dens-' + d] });
        } finally {
          await A.context.close();
        }
      }
    }
    // the hooks in layouts office and quarterly x every phone navigation (19-31: the header shapes are retired)
    for (const header of ['office', 'quarterly']) {
      for (const phoneNav of ['tabs', 'strip', 'menu']) {
        for (const w of [1280, 390]) {
          const { A, fr } = await openAt(S, w, { layout: header, tenant: { theme: { phoneNav } } });
          try {
            const h = await hooksOf(fr);
            const menu = phoneNav !== 'strip';
            check(`hooks ${header} x ${phoneNav} ${w}: #pt-nav, .pt-nav, .pt-nav-out, .pt-foot, ${menu ? 'one .pt-menu' : 'no .pt-menu'}; one .help-entry`, h.ip === 1 && h.ptNav === 1 && h.ptNavClass && h.out === 1 && h.foot === 1 && h.help === 1 && h.helpVisible === 1 && (menu ? h.menu === 1 : h.menu === 0 && h.toggles === 0) && h.body.split(/\s+/).indexOf('lay-' + header) >= 0 && h.body.split(/\s+/).indexOf('pnav-' + phoneNav) >= 0, h);
            if (w === 390) {
              const f = await Y.floors(fr, { current: phoneNav !== 'menu', focus: false, motion: false });
              check(`hooks ${header} x ${phoneNav} 390: floors (${f.length ? f.join(' | ') : 'none failed'})`, f.length === 0, f);
            }
            check(`hooks ${header} x ${phoneNav} ${w}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
          } finally {
            await A.context.close();
          }
        }
      }
    }
  }
};

L.runParts(parts, { name: 'FRAME19', unit: 'parts', flag: '--only', browser: true });
