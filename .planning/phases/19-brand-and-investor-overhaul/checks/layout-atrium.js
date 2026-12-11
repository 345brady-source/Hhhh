// gate: browser
// last "LAYOUT ATRIUM: PASS (parts run: 3)"
// LAYOUT ATRIUM (plan 19-38; 19-26 Layout rules L4-L9; mockup n.html, approved 2026-12-08): the Atrium layout's own
// signature, every part opened by layoutlib19.open with tenant.theme.layout 'atrium' (diy.html in the sandboxed frame,
// Kestrel Bay as Davis Family Trust, clock 2026-12-07).
// Parts:
//   home     photos 'mock', 1280 and 390: every photo slot ([data-slot] in main) has fully rounded top corners
//            (border-top-left and -right radius at least half its width) and square bottom corners; the hero text (the
//            heading and the total) and the four figures are centre-aligned; the investments are three equal columns at
//            1280 and one column at 390; the display family (the account title) is Cinzel; every figure (.ip-num) is set
//            in Cormorant Garamond with lining and tabular numerals, a face FONTS19 records as Atrium's tabular figures
//            face, and the face is loaded; a shot pair home-desktop.png and home-phone.png saved beside copies of the
//            mockup's (n-desk.png, n-phone.png)
//   pages    photos 'mock': every L9 screen at 1280, 1024 and 390, light and dark: body.lay-atrium; the mast as the layout
//            draws it (frame screens: at 1280 the lockup centred in the top bar, the tabs centred under it; at 390 the
//            lockup at the left); on sign-in the picture in an arch at most 24rem wide (18rem at 390) beside the form (above it
//            at 390), its image inside it; the page title (the first h1 shown, else the first h2 of main) in the layout's display family; lib19.floors empty;
//            every text node >= 4.5:1 (3:1 at 24px and larger) on its computed ground; no sideways scroll. A new
//            subscriber's Home (an investor of the sample with no positions; NOTE and skip when the sample has none) draws
//            the new subscriber's part (data-part="newSubscriber") inside the layout's Home
//   nophoto  photos 'none' and 'broken', 1280 and 390: no [data-slot] in main; layoutlib19.emptyBlocks empty; without a cover
//            the hero is the centred text alone (.ip-home.ip-nocover, the heading centred in main); each investment
//            without a photo carries ip-nopic and a 1px rule above its text
//   NODE_PATH=$(npm root -g) node layout-atrium.js [--only home,pages,nophoto] [--screens s1,s2] (pages only)
// Chromium with the iPhone 13 profile stands in for WebKit on the phone.
// The last line is "LAYOUT ATRIUM: PASS (parts run: N)" or "LAYOUT ATRIUM: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const Z = require('./layoutlib19.js');

const Y = Z.Y;
const X = Z.X;
const L = X.L;
const KEY = 'atrium';

const argv = process.argv.slice(2);
const arg = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] || '' : '');
const list = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const FRAME_SCREENS = ['home', 'investments', 'investment', 'subscribe', 'distributions', 'documents', 'updates', 'messages', 'account', 'custom-page'];
const FLOW_SCREENS = ['signin', 'signin-code', 'reset', 'accept', 'invite', 'coinvestor', 'activation', 'join', 'esign', 'dataroom', 'taxdoc'];
const L9 = FRAME_SCREENS.concat(FLOW_SCREENS);
const SCREENS = list(arg('--screens')).length ? list(arg('--screens')) : L9;
const OUT = () => {
  const d = path.join(L.OUT, 'layout-atrium');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([[/^.*\.png$/, 'The Atrium layout (plan 19-38 LAYOUT ATRIUM): home-desktop / home-phone beside the mockup n-desk / n-phone, and each screen by width and appearance']]);

const badS = SCREENS.filter((s) => L9.indexOf(s) < 0);
if (badS.length) {
  console.log(`FAIL unknown screen: ${badS.join(', ')} (L9: ${L9.join(', ')})`);
  console.log('LAYOUT ATRIUM: FAIL (parts run: 0) - arguments');
  process.exit(1);
}
console.log("NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari");

const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const close = (A) => A.context.close().catch(() => {});
const errs = (A) => A.errors.slice(0, 3);
const W = { desktop: 1280, tablet: 1024, phone: 390 };

/** The face FONTS19 records as Atrium's tabular figures face ('' when it records none). */
function fontsFigures() {
  const src = fs.readFileSync(path.join(Y.P19, 'checks/fonts19.js'), 'utf8');
  const m = /key: 'atrium'[^}]*figures: '([^']+)'/.exec(src);
  return m ? m[1] : '';
}

/** Home's measures: slots' corners, alignment, investment columns, faces. */
const homeMeasures = (fr) =>
  ev(fr, async () => {
    const main = document.querySelector('main');
    const home = document.querySelector('.ip-home');
    const shown = (el) => {
      if (!el) return false;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    };
    const fam = (el) => (el ? getComputedStyle(el).fontFamily.split(',')[0].replace(/['"]/g, '').trim() : '');
    const slots = Array.from(main.querySelectorAll('[data-slot]')).filter(shown).map((s) => {
      const c = getComputedStyle(s);
      const r = s.getBoundingClientRect();
      return { slot: s.getAttribute('data-slot'), w: Math.round(r.width), tl: parseFloat(c.borderTopLeftRadius), tr: parseFloat(c.borderTopRightRadius), bl: parseFloat(c.borderBottomLeftRadius), br: parseFloat(c.borderBottomRightRadius) };
    });
    const align = (sel) => {
      const el = home && home.querySelector(sel);
      return el && shown(el) ? getComputedStyle(el).textAlign : '(none)';
    };
    const figCells = home ? Array.from(home.querySelectorAll('[data-part="figures"] .kpis > div')).filter(shown).map((d) => getComputedStyle(d).textAlign) : [];
    const invs = home ? Array.from(home.querySelectorAll('[data-part="investment"]')).filter(shown).map((x) => x.getBoundingClientRect()) : [];
    const lefts = Array.from(new Set(invs.map((r) => Math.round(r.left))));
    const widths = invs.map((r) => Math.round(r.width));
    const h1 = home ? home.querySelector('[data-part="heading"] h1') : null;
    const nums = home ? Array.from(home.querySelectorAll('.ip-num')).filter(shown) : [];
    const numFaces = Array.from(new Set(nums.map(fam)));
    const numVariant = nums.filter((n) => !/tabular-nums/.test(getComputedStyle(n).fontVariantNumeric) || !/lining-nums/.test(getComputedStyle(n).fontVariantNumeric)).map((n) => n.textContent.trim().slice(0, 20));
    let loaded = false;
    try {
      await document.fonts.ready;
      loaded = Array.from(document.fonts).some((f) => f.family.replace(/['"]/g, '') === 'Cormorant Garamond' && f.status === 'loaded');
    } catch (e) {
      loaded = false;
    }
    return { slots, heading: align('[data-part="heading"]'), total: align('[data-part="total"]'), figCells, invCount: invs.length, lefts, widths, display: fam(h1), numFaces, numCount: nums.length, numVariant, loaded };
  });

/** Every text node not over a photo against its effective ground (the nearest opaque background). */
const textGrounds = (fr) =>
  ev(fr, () => {
    const out = [];
    const pics = Array.from(document.querySelectorAll('[data-slot] img, .auth-art img')).map((i) => i.getBoundingClientRect());
    const over = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    const rgba = (v) => {
      cx.clearRect(0, 0, 1, 1);
      cx.fillStyle = 'rgba(0, 0, 0, 0)';
      cx.fillStyle = v;
      cx.fillRect(0, 0, 1, 1);
      return Array.from(cx.getImageData(0, 0, 1, 1).data);
    };
    const ground = (el) => {
      for (let e = el; e; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (s.backgroundImage && s.backgroundImage !== 'none' && !/gradient/.test(s.backgroundImage)) return null;
        const d = rgba(s.backgroundColor);
        if (d[3] > 242) return d;
      }
      return rgba(getComputedStyle(document.documentElement).backgroundColor || '#fff');
    };
    const lin = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    const lum = (d) => 0.2126 * lin(d[0]) + 0.7152 * lin(d[1]) + 0.0722 * lin(d[2]);
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement;
      if (!el || el.closest('script, style, #demo, .sr-only, .vh, [aria-hidden="true"], option')) continue;
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      if (s.clipPath === 'inset(50%)' || (r.width <= 1 && r.height <= 1)) continue;
      if (pics.some((p) => over(r, p))) continue;
      const g = ground(el);
      if (!g) continue;
      const c = rgba(s.color);
      // a colour with transparency laid over its ground
      const a = c[3] / 255;
      const mixed = [0, 1, 2].map((i) => Math.round(c[i] * a + g[i] * (1 - a)));
      const l1 = lum(mixed);
      const l2 = lum(g);
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      const size = parseFloat(s.fontSize);
      const bold = parseInt(s.fontWeight, 10) >= 700;
      const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
      if (ratio < need) out.push(`"${n.nodeValue.trim().slice(0, 30)}" ${Math.round(ratio * 100) / 100}:1 (${need})`);
    }
    return out;
  });

/** The mast at this width: where the lockup and the tabs sit (frame screens). */
const mastOf = (fr) =>
  ev(fr, () => {
    const shown = (el) => {
      if (!el) return false;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 1 && r.height > 1;
    };
    const logo = document.querySelector('.ip-head .ip-logo');
    const tabs = Array.from(document.querySelectorAll('.ip-head #pt-nav a')).filter(shown);
    const lr = logo ? logo.getBoundingClientRect() : null;
    const tl = tabs.length ? Math.min(...tabs.map((a) => a.getBoundingClientRect().left)) : 0;
    const trr = tabs.length ? Math.max(...tabs.map((a) => a.getBoundingClientRect().right)) : 0;
    return { vw: document.documentElement.clientWidth, logo: lr ? { l: Math.round(lr.left), r: Math.round(lr.right), mid: Math.round((lr.left + lr.right) / 2) } : null, tabsMid: tabs.length ? Math.round((tl + trr) / 2) : null, tabs: tabs.length };
  });
const titleFace = (fr) =>
  ev(fr, () => {
    // the first h1 shown; a page whose h1 is only for screen readers (a custom page) shows its title as the first h2
    const h = Array.from(document.querySelectorAll('h1')).concat(Array.from(document.querySelectorAll('main h2'))).find((e) => {
      const s = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 1 && r.height > 1 && s.clipPath !== 'inset(50%)';
    });
    return h ? { text: h.textContent.trim().slice(0, 40), face: getComputedStyle(h).fontFamily.split(',')[0].replace(/['"]/g, '').trim() } : null;
  });

const parts = {
  async home({ check, S }) {
    const want = fontsFigures();
    check(`FONTS19 records Atrium's figures face (${want || 'none'})`, want === 'Cormorant Garamond', want);
    for (const size of ['desktop', 'phone']) {
      const w = W[size];
      const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, photos: 'mock' });
      try {
        const reg = await ev(fr, () => !!(window.CVPortal.layout && window.CVPortal.layout.impl('atrium')));
        check(`home ${w}: NS.layout.impl('atrium') registered`, reg, reg);
        await fr.waitForTimeout(400);
        const m = await homeMeasures(fr);
        check(`home ${w}: the cover and each investment photo drawn (${m.slots.length} slots)`, m.slots.some((s) => s.slot === 'home-cover') && m.slots.filter((s) => s.slot === 'investment').length >= 3, m.slots);
        const badArch = m.slots.filter((s) => !(s.tl >= s.w / 2 - 0.5 && s.tr >= s.w / 2 - 0.5 && s.bl === 0 && s.br === 0));
        check(`home ${w}: every photo slot an arch: top corners fully round, bottom square (${badArch.length} not)`, m.slots.length > 0 && badArch.length === 0, badArch);
        check(`home ${w}: the hero text centred (heading ${m.heading}, total ${m.total})`, m.heading === 'center' && m.total === 'center', m);
        check(`home ${w}: the four figures centred (${m.figCells.join(', ') || 'none'})`, m.figCells.length === 4 && m.figCells.every((a) => a === 'center'), m.figCells);
        const cols = size === 'desktop' ? 3 : 1;
        const equal = m.widths.length > 0 && Math.max(...m.widths) - Math.min(...m.widths) <= 1;
        check(`home ${w}: the investments in ${cols} equal column${cols > 1 ? 's' : ''} (${m.lefts.length} columns, widths ${m.widths.join('/')})`, m.invCount >= 3 && m.lefts.length === cols && equal, m);
        check(`home ${w}: the display family is Cinzel (${m.display})`, m.display === 'Cinzel', m.display);
        check(`home ${w}: every figure in ${want || 'Cormorant Garamond'} (${m.numCount} figures: ${m.numFaces.join(', ') || 'none'}), lining and tabular (${m.numVariant.length} not), the face loaded (${m.loaded})`, m.numCount > 0 && m.numFaces.length === 1 && m.numFaces[0] === (want || 'Cormorant Garamond') && !m.numVariant.length && m.loaded, m);
        const tg = await textGrounds(fr);
        check(`home ${w}: every text node meets 4.5:1 on its ground (${tg.length} under: ${tg.slice(0, 2).join(', ') || 'none'})`, tg.length === 0, tg.slice(0, 5));
        const o = await Z.overflow(fr);
        check(`home ${w}: no sideways scroll (${o})`, o <= 0, o);
        const name = size === 'desktop' ? 'home-desktop.png' : 'home-phone.png';
        await A.page.screenshot({ path: path.join(OUT(), name) });
        await A.page.screenshot({ path: path.join(OUT(), name.replace('.png', '-full.png')), fullPage: true });
        const mock = path.join(Z.MOCK, 'shots', size === 'desktop' ? 'n-desk.png' : 'n-phone.png');
        if (fs.existsSync(mock)) fs.copyFileSync(mock, path.join(OUT(), path.basename(mock)));
        check(`home ${w}: no script error`, A.errors.length === 0, errs(A));
      } finally {
        await close(A);
      }
    }
  },

  async pages({ check, S }) {
    for (const screen of SCREENS) {
      const frame = FRAME_SCREENS.indexOf(screen) >= 0;
      for (const size of ['desktop', 'tablet', 'phone']) {
        for (const appearance of ['light', 'dark']) {
          const label = `${screen} ${W[size]} ${appearance}`;
          let A;
          let fr;
          try {
            ({ A, fr } = await Z.open(S, { layout: KEY, screen, size, appearance, photos: 'mock' }));
          } catch (e) {
            check(`${label}: opened`, false, String(e && e.message).split('\n')[0]);
            continue;
          }
          try {
            await A.page.screenshot({ path: path.join(OUT(), `${screen}-${size}-${appearance}.png`) });
            const body = await ev(fr, () => document.body.className);
            check(`${label}: body lay lay-atrium`, body.split(/\s+/).indexOf('lay-atrium') >= 0 && body.split(/\s+/).indexOf('lay') >= 0, body);
            if (frame) {
              const mt = await mastOf(fr);
              if (size === 'desktop') check(`${label}: the lockup centred in the top bar (mid ${mt.logo && mt.logo.mid} of ${mt.vw}) and the tabs centred under it (mid ${mt.tabsMid})`, !!mt.logo && Math.abs(mt.logo.mid - mt.vw / 2) <= 4 && mt.tabs > 0 && Math.abs(mt.tabsMid - mt.vw / 2) <= 4, mt);
              if (size === 'phone') check(`${label}: the lockup at the left (${mt.logo && mt.logo.l}px)`, !!mt.logo && mt.logo.l <= 24, mt);
            }
            if (screen === 'signin') {
              // the sign-in picture: an arch beside the form (1280, 1024) or above it (390), never wider than the page's column
              const si = await ev(fr, () => {
                const art = document.querySelector('.auth-art');
                const im = art && art.querySelector('img');
                const h1 = document.querySelector('.auth-form h1');
                if (!im) return { img: false };
                const a = art.getBoundingClientRect();
                const r = im.getBoundingClientRect();
                const c = getComputedStyle(art);
                const hr = h1 ? h1.getBoundingClientRect() : null;
                return { img: true, inside: r.left >= a.left - 1 && r.right <= a.right + 1 && r.top >= a.top - 1 && r.bottom <= a.bottom + 1, w: Math.round(a.width), tl: parseFloat(c.borderTopLeftRadius), bl: parseFloat(c.borderBottomLeftRadius), beside: hr ? hr.left >= a.right - 1 || hr.right <= a.left + 1 : false, below: hr ? hr.top >= a.bottom - 1 : false };
              });
              const wide = size === 'phone' ? 18 * 16 : 24 * 16;
              check(`${label}: the sign-in picture in an arch (${JSON.stringify(si)}) ${size === 'phone' ? 'above' : 'beside'} the form, at most ${wide}px wide, its image inside it`, si.img && si.inside && si.w <= wide + 1 && si.tl >= si.w / 2 - 0.5 && si.bl === 0 && (size === 'phone' ? si.below : si.beside), si);
            }
            const t = await titleFace(fr);
            check(`${label}: the page title in the display face Cinzel (${t ? `"${t.text}" ${t.face}` : 'no h1'})`, !!t && t.face === 'Cinzel', t);
            const f = await Y.floors(fr, { current: frame, focus: size !== 'tablet', motion: size === 'desktop' });
            check(`${label}: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
            const tg = await textGrounds(fr);
            check(`${label}: every text node meets 4.5:1 on its ground (${tg.length} under: ${tg.slice(0, 2).join(', ') || 'none'})`, tg.length === 0, tg.slice(0, 5));
            const o = await Z.overflow(fr);
            check(`${label}: no sideways scroll (${o})`, o <= 0, o);
            check(`${label}: no script error`, A.errors.length === 0, errs(A));
          } finally {
            await close(A);
          }
        }
      }
    }
    // a new subscriber's Home: an investor of the sample with no positions
    if (SCREENS.indexOf('home') >= 0) {
      for (const size of ['desktop', 'phone']) {
        const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, photos: 'mock' });
        try {
          const who = await ev(fr, () => {
            const NS = window.CVPortal;
            const w = NS.state.ws;
            const inv = w.investors.find((i) => !i.positions || !i.positions.length);
            if (!inv) return '';
            NS.state.viewer = inv.id;
            NS.app.render();
            return inv.title;
          });
          if (!who) {
            console.log(`NOTE new subscriber ${W[size]}: the sample has no investor without positions; not checked`);
            continue;
          }
          await fr.waitForTimeout(600);
          const r = await ev(fr, () => {
            const home = document.querySelector('.ip-home');
            return { layout: home ? home.getAttribute('data-layout') : '', part: !!(home && home.querySelector('[data-part="newSubscriber"]')), heading: !!(home && home.querySelector('[data-part="heading"]')) };
          });
          check(`new subscriber ${W[size]} (${who}): the layout's Home draws the heading and the new subscriber's part (${JSON.stringify(r)})`, r.layout === KEY && r.part && r.heading, r);
          const f = await Y.floors(fr, { current: true, focus: false, motion: false });
          check(`new subscriber ${W[size]}: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
          await A.page.screenshot({ path: path.join(OUT(), `home-newsubscriber-${size}.png`) });
          check(`new subscriber ${W[size]}: no script error`, A.errors.length === 0, errs(A));
        } finally {
          await close(A);
        }
      }
    }
  },

  async nophoto({ check, S }) {
    for (const size of ['desktop', 'phone']) {
      for (const p of ['none', 'broken']) {
        const label = `${p} ${W[size]}`;
        const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, photos: p });
        try {
          await fr.waitForTimeout(600);
          const g = await ev(fr, () => {
            const main = document.querySelector('main');
            const home = document.querySelector('.ip-home');
            const head = home ? home.querySelector('[data-part="heading"]') : null;
            const mr = main.getBoundingClientRect();
            const hr = head ? head.getBoundingClientRect() : null;
            const invs = home ? Array.from(home.querySelectorAll('[data-part="investment"]')) : [];
            return {
              layout: home ? home.getAttribute('data-layout') : '',
              slots: main.querySelectorAll('[data-slot]').length,
              nocover: !!home && home.classList.contains('ip-nocover'),
              headMid: hr ? Math.round((hr.left + hr.right) / 2) : null,
              mainMid: Math.round((mr.left + mr.right) / 2),
              headAlign: head ? getComputedStyle(head).textAlign : '',
              invs: invs.map((x) => ({ nopic: x.classList.contains('ip-nopic'), rule: parseFloat(getComputedStyle(x).borderTopWidth), align: getComputedStyle(x).textAlign }))
            };
          });
          const empty = await Z.emptyBlocks(fr);
          check(`${label}: the layout draws Home (${g.layout})`, g.layout === KEY, g.layout);
          check(`${label}: no [data-slot] in main (${g.slots})`, g.slots === 0, g);
          check(`${label}: no empty block (${empty.length ? empty.slice(0, 3).join(', ') : 'none'})`, empty.length === 0, empty);
          check(`${label}: without a cover the hero is the centred text alone (ip-nocover ${g.nocover}, heading mid ${g.headMid} of main ${g.mainMid}, ${g.headAlign})`, g.nocover && g.headMid !== null && Math.abs(g.headMid - g.mainMid) <= 4 && g.headAlign === 'center', g);
          const bad = g.invs.filter((x) => !x.nopic || x.rule !== 1 || x.align !== 'center');
          check(`${label}: each investment without a photo is its centred text under a 1px rule (${g.invs.length} investments, ${bad.length} not)`, g.invs.length >= 3 && bad.length === 0, g.invs);
          await A.page.screenshot({ path: path.join(OUT(), `home-${p}-${size}.png`) });
          check(`${label}: no script error`, A.errors.length === 0, errs(A));
        } finally {
          await close(A);
        }
      }
    }
  }
};

L.runParts(parts, { name: 'LAYOUT ATRIUM', unit: 'parts', flag: '--only', browser: true });
