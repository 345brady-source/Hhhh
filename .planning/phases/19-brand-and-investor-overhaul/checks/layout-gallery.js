// gate: browser
// last "LAYOUT GALLERY: PASS (parts run: 3)"
// LAYOUT GALLERY (plan 19-39; 19-26 Layout rules L4-L9; BR-02, BR-03, BR-04, BR-11, BR-18, BR-24, BR-25, BR-01): the Gallery
// layout's own signature, from mockup o (MOCK/o.html, o.css), on top of LAYOUTS19. Every screen is opened by layoutlib19.open
// with layout 'gallery' (diy.html in the sandboxed frame, Kestrel Bay as Davis Family Trust, clock 2026-12-07).
// Parts:
//   home     photos 'mock', 1280 and 390: the investments track (role region, named "Investments, scroll sideways",
//            tabindex 0) scrolls sideways (scrollWidth > clientWidth) with scroll-snap-type x; each card min(72%, 40rem) at
//            1280 and about 86% at 390, so the next card shows; ArrowRight on the focused track moves it sideways; under
//            reduced motion its scroll-behavior is auto; each card's photo is 2:1 (within 1%); each counter reads "NN of NN"
//            (§14 "{i} of {n}", two digits); the account title and the total in the display face at the same size, side by
//            side at 1280 (the total right-aligned) and stacked at 390; the four figures in four columns under a 1px rule at
//            1280 and 2x2 at 390; the card figures 3 columns at 1280 and 2 at 390; the page has no sideways scroll; shots
//            home-desktop.png and home-phone.png beside the mockup's (MOCK/shots/o-desk.png, o-phone.png)
//   pages    photos 'mock': every L9 screen at 1280, 1024 and 390, light and dark: body lay lay-gallery and --lay-key gallery;
//            the page on the gallery ground (light #FAFAFA, dark #09090B); the mast unfilled (no header surface: transparent or
//            the page's ground) over a 1px rule; the page title (the first h1 shown) in the layout's display face (Bodoni
//            Moda); lib19.floors empty; every text node >= 4.5:1 (3:1 at 24px and larger) on its ground; no sideways scroll;
//            a new subscriber's Home (an investor of the sample with no positions; NOTE and skip when there is none) drawn by
//            the layout with P.newSubscriber
//   nophoto  photos 'none' and 'broken', 1280 and 390: no [data-slot] in main; layoutlib19.emptyBlocks empty; every card is
//            its label alone (counter, name, figures) at the width of a card with a photo, carrying ip-nopic
//   NODE_PATH=$(npm root -g) node layout-gallery.js [--only home,pages,nophoto] [--screens s1,s2] (pages only)
// The last line is "LAYOUT GALLERY: PASS (parts run: N)" or "LAYOUT GALLERY: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const Z = require('./layoutlib19.js');

const Y = Z.Y;
const X = Z.X;
const L = X.L;
const KEY = 'gallery';
const NAME = 'Investments, scroll sideways';
const DISPLAY = 'Bodoni Moda';
const GROUND = { light: 'rgb(250, 250, 250)', dark: 'rgb(9, 9, 11)' };
const FRAME_SCREENS = ['home', 'investments', 'investment', 'subscribe', 'distributions', 'documents', 'updates', 'messages', 'account', 'custom-page'];
const FLOW_SCREENS = ['signin', 'signin-code', 'reset', 'accept', 'invite', 'coinvestor', 'activation', 'join', 'esign', 'dataroom', 'taxdoc'];
const L9 = FRAME_SCREENS.concat(FLOW_SCREENS);
const argv = process.argv.slice(2);
const arg = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] || '' : '');
const list = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const SCREENS = list(arg('--screens')).length ? list(arg('--screens')) : L9;
const OUT = () => {
  const d = path.join(L.OUT, 'layout-gallery');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([[/^.*\.png$/, 'The Gallery layout (plan 19-39): the name says screen, width and appearance; home-desktop.png and home-phone.png sit beside the mockup o (MOCK/shots/o-desk.png, o-phone.png)']]);
const badS = SCREENS.filter((s) => L9.indexOf(s) < 0);
if (badS.length) {
  console.log(`FAIL unknown screen: ${badS.join(', ')} (L9: ${L9.join(', ')})`);
  console.log('LAYOUT GALLERY: FAIL (parts run: 0) - arguments');
  process.exit(1);
}
console.log('NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner\'s iPhone check covers Safari');

const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const close = (A) => A.context.close().catch(() => {});
const errs = (A) => A.errors.slice(0, 3);
const W = (size) => (size === 'desktop' ? 1280 : size === 'tablet' ? 1024 : 390);
const registered = (fr) => ev(fr, (k) => !!(window.CVPortal.layout && window.CVPortal.layout.impl && window.CVPortal.layout.impl(k)), KEY);

/* ---------- Home's measured signature ---------- */
const homeShape = (fr) =>
  ev(fr, (NAME) => {
    const home = document.querySelector('.ip-home');
    const px = (v) => parseFloat(v) || 0;
    const fam = (el) => (el ? getComputedStyle(el).fontFamily.split(',')[0].replace(/['"]/g, '').trim() : '');
    const box = (el) => (el ? el.getBoundingClientRect() : null);
    const track = document.querySelector('.ip-home [role="region"][tabindex="0"]');
    const cards = track ? Array.from(track.querySelectorAll('[data-part="investment"]')) : [];
    const h1 = document.querySelector('.ip-home h1');
    const total = document.querySelector('.ip-home .g-total, .ip-home [data-part="total"] strong');
    const figs = document.querySelector('.ip-home [data-part="figures"] dl') || document.querySelector('.ip-home [data-part="figures"]');
    const cols = (el) => (el ? getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length : 0);
    const cardFigs = cards[0] ? cards[0].querySelector('.ip-inv-figs') : null;
    const figRow = figs ? Array.from(figs.querySelectorAll(':scope > div')).map((d) => Math.round(d.getBoundingClientRect().top)) : [];
    const ts = track ? getComputedStyle(track) : null;
    return {
      layout: home ? home.getAttribute('data-layout') : '',
      track: track
        ? { label: track.getAttribute('aria-label') || '', sw: track.scrollWidth, cw: track.clientWidth, snap: ts.scrollSnapType, behavior: ts.scrollBehavior }
        : null,
      cards: cards.map((c) => {
        const im = c.querySelector('[data-slot] img');
        const r = im ? im.getBoundingClientRect() : null;
        const n = c.querySelector('.ip-inv-n');
        return { w: c.getBoundingClientRect().width, ratio: r && r.height ? r.width / r.height : 0, n: n ? n.textContent.trim() : '' };
      }),
      trackW: track ? track.clientWidth : 0,
      h1: h1 ? { fam: fam(h1), size: px(getComputedStyle(h1).fontSize), box: box(h1) } : null,
      total: total ? { fam: fam(total), size: px(getComputedStyle(total).fontSize), box: box(total), align: getComputedStyle(total.closest('p') || total).textAlign } : null,
      figs: figs ? { cols: cols(figs), rule: px(getComputedStyle(figs).borderTopWidth) || px(getComputedStyle(figs.closest('section') || figs).borderTopWidth), rows: new Set(figRow).size } : null,
      cardCols: cols(cardFigs)
    };
  }, NAME);

/* ---------- text on its ground (every text node not over a photo) ---------- */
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
      return cx.getImageData(0, 0, 1, 1).data;
    };
    const ground = (el) => {
      for (let e = el; e; e = e.parentElement) {
        const s = getComputedStyle(e);
        if (s.backgroundImage && s.backgroundImage !== 'none' && !/gradient/.test(s.backgroundImage)) return null;
        const d = rgba(s.backgroundColor);
        if (d[3] > 242) return `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
      }
      const d = rgba(getComputedStyle(document.documentElement).backgroundColor);
      return d[3] > 242 ? `rgb(${d[0]}, ${d[1]}, ${d[2]})` : 'rgb(255, 255, 255)';
    };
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
      if (pics.some((p) => over(r, p))) continue;
      const g = ground(el);
      if (!g) continue;
      const c = rgba(s.color);
      const size = parseFloat(s.fontSize);
      const bold = parseInt(s.fontWeight, 10) >= 700;
      out.push({ text: n.nodeValue.trim().slice(0, 40), color: `rgb(${c[0]}, ${c[1]}, ${c[2]})`, ground: g, need: size >= 24 || (bold && size >= 18.66) ? 3 : 4.5 });
    }
    return out;
  });
const ratio = (a, b) => {
  try {
    return Math.round(X.contrast(a, b) * 100) / 100;
  } catch (e) {
    return 0;
  }
};

/* ---------- the page's ground, mast and title ---------- */
const pageLook = (fr) =>
  ev(fr, () => {
    const shown = (el) => {
      if (!el) return false;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 1 && r.height > 1;
    };
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    const rgba = (v) => {
      cx.clearRect(0, 0, 1, 1);
      cx.fillStyle = 'rgba(0, 0, 0, 0)';
      cx.fillStyle = v;
      cx.fillRect(0, 0, 1, 1);
      const d = cx.getImageData(0, 0, 1, 1).data;
      return d[3] < 8 ? 'transparent' : `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
    };
    const bs = getComputedStyle(document.body);
    const head = ['header.ip-head', '.ip-si > .pt-head', '.ip-fl-head', '.pt-auth header', 'header'].map((s) => Array.from(document.querySelectorAll(s)).find(shown)).find(Boolean) || null;
    const hs = head ? getComputedStyle(head) : null;
    const h1 = Array.from(document.querySelectorAll('main h1, h1')).find(shown) || null;
    return {
      key: bs.getPropertyValue('--lay-key').trim().replace(/['"]/g, ''),
      body: document.body.className,
      ground: rgba(bs.backgroundColor),
      head: head ? { cls: String(head.className).split(/\s+/)[0], bg: rgba(hs.backgroundColor), rule: parseFloat(hs.borderBottomWidth) || 0 } : null,
      h1: h1 ? { text: h1.textContent.trim().slice(0, 40), fam: getComputedStyle(h1).fontFamily.split(',')[0].replace(/['"]/g, '').trim() } : null
    };
  });

/* ---------- parts ---------- */
const parts = {
  async home({ check, S }) {
    for (const size of ['desktop', 'phone']) {
      const w = W(size);
      const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, photos: 'mock' });
      try {
        await Y.shot(A.page, OUT(), `home-${size}`).catch(() => A.page.screenshot({ path: path.join(OUT(), `home-${size}.png`) }));
        const reg = await registered(fr);
        check(`${w}: NS.layout.impl('gallery') is registered and draws Home (${reg})`, reg, reg);
        const h = await homeShape(fr);
        check(`${w}: Home drawn by the gallery layout (data-layout ${h.layout || 'none'})`, h.layout === KEY, h.layout);
        const t = h.track;
        check(`${w}: the investments track is a focusable region named "${NAME}" (${t ? `"${t.label}"` : 'no track'})`, !!t && t.label === NAME, t);
        check(`${w}: the track scrolls sideways (scrollWidth ${t ? t.sw : '-'} > clientWidth ${t ? t.cw : '-'}) with scroll-snap-type x (${t ? t.snap : '-'})`, !!t && t.sw > t.cw && /^x\b/.test(t.snap), t);
        const n = h.cards.length;
        check(`${w}: one card per investment in the track (${n})`, n >= 2, n);
        const want = size === 'desktop' ? Math.min(0.72 * h.trackW, 640) : 0.86 * h.trackW;
        const widths = h.cards.map((c) => Math.round(c.w));
        check(`${w}: each card ${size === 'desktop' ? 'min(72%, 40rem)' : 'about 86%'} of the track wide (${widths.join(', ')} vs ${Math.round(want)})`, n > 0 && h.cards.every((c) => Math.abs(c.w - want) <= 2), widths);
        const ratios = h.cards.map((c) => Math.round(c.ratio * 1000) / 1000);
        check(`${w}: each card's photo is 2:1 within 1% (${ratios.join(', ')})`, n > 0 && h.cards.every((c) => Math.abs(c.ratio - 2) <= 0.02), ratios);
        const two = (i) => String(i).padStart(2, '0');
        const counters = h.cards.map((c) => c.n);
        check(`${w}: each counter reads "{i} of {n}" with two digits (${counters.join(', ')})`, n > 0 && counters.every((c, i) => c === `${two(i + 1)} of ${two(n)}`), counters);
        const hd = h.h1;
        const tt = h.total;
        check(`${w}: the account title and the total in the display face (${hd ? hd.fam : '-'}, ${tt ? tt.fam : '-'}) at the same size (${hd ? hd.size : '-'} / ${tt ? tt.size : '-'}px)`, !!hd && !!tt && hd.fam === DISPLAY && tt.fam === DISPLAY && Math.abs(hd.size - tt.size) < 0.5 && hd.size >= 40, { hd, tt });
        if (size === 'desktop') {
          check(`1280: the title on the left and the total right-aligned on the same row`, !!hd && !!tt && tt.box.left > hd.box.right && tt.align === 'right' && Math.abs(tt.box.bottom - hd.box.bottom) < 48, { hd, tt });
        } else {
          check(`390: the title and the total stacked`, !!hd && !!tt && tt.box.top >= hd.box.bottom - 1, { hd, tt });
        }
        const f = h.figs;
        check(`${w}: the four figures ${size === 'desktop' ? 'in four columns under a 1px rule' : '2x2'} (${f ? `${f.cols} columns, ${f.rows} rows, rule ${f.rule}px` : 'none'})`, !!f && (size === 'desktop' ? f.cols === 4 && f.rows === 1 && f.rule >= 1 : f.cols === 2 && f.rows === 2), f);
        check(`${w}: the card figures in ${size === 'desktop' ? 3 : 2} columns (${h.cardCols})`, h.cardCols === (size === 'desktop' ? 3 : 2), h.cardCols);
        const o = await Z.overflow(fr);
        check(`${w}: the page has no sideways scroll (${o})`, o <= 0, o);
        if (size === 'desktop' && t) {
          const moved = await ev(fr, async () => {
            const tr = document.querySelector('.ip-home [role="region"][tabindex="0"]');
            tr.scrollLeft = 0;
            tr.focus();
            return document.activeElement === tr;
          });
          await A.page.keyboard.press('ArrowRight');
          await A.page.keyboard.press('ArrowRight');
          await fr.waitForTimeout(700);
          const left = await ev(fr, () => document.querySelector('.ip-home [role="region"][tabindex="0"]').scrollLeft);
          check(`1280: Arrow keys on the focused track move it sideways (focused ${moved}, scrollLeft ${Math.round(left)})`, moved && left > 0, { moved, left });
          await A.page.emulateMedia({ reducedMotion: 'reduce' });
          const beh = await ev(fr, () => getComputedStyle(document.querySelector('.ip-home [role="region"][tabindex="0"]')).scrollBehavior);
          await A.page.emulateMedia({ reducedMotion: null });
          check(`1280: under reduced motion the track's scroll-behavior is auto (${beh})`, beh === 'auto', beh);
        }
        check(`${w}: no script error`, A.errors.length === 0, errs(A));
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
          const label = `${screen} ${W(size)} ${appearance}`;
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
            const p = await pageLook(fr);
            check(`${label}: body lay lay-gallery and --lay-key gallery (${p.key || 'unset'})`, p.key === KEY && p.body.split(/\s+/).indexOf('lay') >= 0 && p.body.split(/\s+/).indexOf('lay-gallery') >= 0, p.body);
            check(`${label}: the page on the gallery ground (${p.ground}, wanted ${GROUND[appearance]})`, p.ground === GROUND[appearance], p.ground);
            if (p.head) check(`${label}: the mast unfilled over a 1px rule (${p.head.cls}: ${p.head.bg}, rule ${p.head.rule}px)`, (p.head.bg === 'transparent' || p.head.bg === p.ground) && p.head.rule >= 1, p.head);
            else console.log(`NOTE ${label}: no header drawn on this screen`);
            if (p.h1) check(`${label}: the page title "${p.h1.text}" in the display face (${p.h1.fam})`, p.h1.fam === DISPLAY, p.h1);
            else console.log(`NOTE ${label}: no page title (h1) shown on this screen`);
            const f = await Y.floors(fr, { current: frame, focus: size !== 'tablet', motion: size === 'desktop' });
            check(`${label}: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
            const tg = await textGrounds(fr);
            const low = tg.map((x) => Object.assign(x, { ratio: ratio(x.color, x.ground) })).filter((x) => x.ratio < x.need);
            check(`${label}: every text node >= 4.5:1 on its ground (${tg.length} measured, ${low.length} under: ${low.slice(0, 2).map((x) => `"${x.text}" ${x.ratio}:1`).join(', ') || 'none'})`, low.length === 0, low.slice(0, 5));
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
    for (const size of ['desktop', 'phone']) {
      const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size });
      try {
        const who = await ev(fr, () => {
          const NS = window.CVPortal;
          const inv = NS.state.ws.investors.find((i) => !(i.positions || []).length);
          if (!inv) return '';
          NS.state.viewer = inv.id;
          NS.app.render();
          return inv.title;
        });
        if (!who) {
          console.log(`NOTE new subscriber ${W(size)}: the sample has no investor without positions; skipped`);
          continue;
        }
        await fr.waitForTimeout(600);
        const r = await ev(fr, () => {
          const home = document.querySelector('.ip-home');
          return { layout: home ? home.getAttribute('data-layout') : '', part: !!document.querySelector('.ip-home [data-part="newSubscriber"]'), h1: !!document.querySelector('.ip-home h1') };
        });
        const reg = await registered(fr);
        await A.page.screenshot({ path: path.join(OUT(), `home-new-subscriber-${size}.png`) });
        check(`new subscriber ${W(size)} (${who}): Home drawn by the gallery layout with P.newSubscriber and the heading (${JSON.stringify(r)})`, reg && r.layout === KEY && r.part && r.h1, r);
        const f = await Y.floors(fr, { current: true, focus: false, motion: false });
        check(`new subscriber ${W(size)}: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
        const o = await Z.overflow(fr);
        check(`new subscriber ${W(size)}: no sideways scroll (${o})`, o <= 0, o);
        check(`new subscriber ${W(size)}: no script error`, A.errors.length === 0, errs(A));
      } finally {
        await close(A);
      }
    }
  },

  async nophoto({ check, S }) {
    for (const photos of ['none', 'broken']) {
      for (const size of ['desktop', 'phone']) {
        const label = `${photos} ${W(size)}`;
        const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, photos });
        try {
          await fr.waitForTimeout(600);
          await A.page.screenshot({ path: path.join(OUT(), `home-${photos}-${size}.png`) });
          const reg = await registered(fr);
          const r = await ev(fr, () => {
            const main = document.querySelector('main');
            const track = document.querySelector('.ip-home [role="region"][tabindex="0"]');
            const cards = track ? Array.from(track.querySelectorAll('[data-part="investment"]')) : [];
            return {
              slots: main ? main.querySelectorAll('[data-slot]').length : -1,
              track: !!track,
              trackW: track ? track.clientWidth : 0,
              cards: cards.map((c) => ({
                nopic: c.classList.contains('ip-nopic'),
                w: c.getBoundingClientRect().width,
                n: !!c.querySelector('.ip-inv-n'),
                name: !!c.querySelector('.ip-inv-name'),
                figs: !!c.querySelector('.ip-inv-figs'),
                fig: !!c.querySelector('figure, [data-slot]')
              }))
            };
          });
          const empty = await Z.emptyBlocks(fr);
          check(`${label}: the gallery layout draws Home (${reg})`, reg && r.track, { reg, track: r.track });
          check(`${label}: no [data-slot] in main (${r.slots})`, r.slots === 0, r.slots);
          check(`${label}: no empty block (${empty.length ? empty.slice(0, 3).join(', ') : 'none'})`, empty.length === 0, empty);
          const want = size === 'desktop' ? Math.min(0.72 * r.trackW, 640) : 0.86 * r.trackW;
          check(`${label}: every card is its label alone (counter, name, figures; no frame) with ip-nopic, at a card's width (${r.cards.map((c) => Math.round(c.w)).join(', ') || 'no cards'} vs ${Math.round(want)})`, r.cards.length >= 2 && r.cards.every((c) => c.nopic && c.n && c.name && c.figs && !c.fig && Math.abs(c.w - want) <= 2), r.cards);
          const o = await Z.overflow(fr);
          check(`${label}: no sideways scroll (${o})`, o <= 0, o);
          check(`${label}: no script error`, A.errors.length === 0, errs(A));
        } finally {
          await close(A);
        }
      }
    }
  }
};

L.runParts(parts, { name: 'LAYOUT GALLERY', unit: 'parts', flag: '--only', browser: true });
