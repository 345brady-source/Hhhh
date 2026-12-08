// gate: browser
// last "LAYOUT BENTO: PASS (parts run: 3)"
// LAYOUT BENTO (plan 19-34; 19-26 Layout rules L4-L9; BR-02, BR-03, BR-04, BR-11, BR-18, BR-24, BR-25): the Bento layout's
// signature, measured from mockups/layouts/j.html and j.css. Every screen is opened by layoutlib19.open with layout 'bento':
// diy.html in the sandboxed frame that refuses every connection, Kestrel Bay as Davis Family Trust, clock 2026-12-07.
// Parts:
//   home     photos 'mock', 1280 and 390. At 1280: every Home tile (the cover, the total, the figures tile, the notices, each
//            investment, Recent documents, Latest updates, open offerings, the firm) has a 24px corner radius and a box-shadow
//            other than none, on a ground equal to --lay-bg; the total tile is on --lay-dark with its total 72px in the display
//            face; the total tile and the cover tile are the two largest tiles by area; the first investment tile spans two of
//            the grid's four columns and each other one column (16px gaps); the first investment's photo 16:9, the others 4:3.
//            The mast (Header color White): a bar on --lay-mast-bg; the current tab a pill filled in --lay-ink with its text
//            --lay-surface; Ask me anything a pill. At 390: every tile one column wide (the grid's width), 20px radius, 12px
//            gaps, in the order cover, total, figures, notices, investments, documents, updates, offerings, firm; investment
//            photos 16:9; each investment's three figures on one line. Shots home-desktop.png and home-phone.png beside the
//            mockup's (mockups/layouts/shots/j-desk.png, j-phone.png). Corners: Square gives every tile 4px (never 0), Round 24px.
//   pages    photos 'mock': every L9 screen at 1280, 1024 and 390, light and dark: body.lay-bento; the page title (the first
//            h1 shown; on a custom page, which has none, its first heading in main) in the layout's display family (body --font-display); lib19.floors empty; no sideways scroll; every
//            text node 4.5:1 on its ground (3:1 at 24px and larger); on the investor-frame screens the mast as above at 1280
//            and 1024 (the bar on --lay-mast-bg, the current tab a pill), the page on --lay-bg and each section shown
//            (main .ip-sec, .sec, .ip-home tiles) a tile on --lay-surface or --lay-dark with a 24px radius (20px at 390) and a
//            shadow, every table inside a tile, and at 390 every stacked table row two lines (its name, then its cells on one
//            line). A new subscriber's Home (an investor of the sample with onboarding complete and no positions; NOTE and
//            skip when the sample has none) draws P.newSubscriber in the layout's tiles.
//   nophoto  photos 'none' and 'broken', 1280 and 390: no [data-slot] in main, layoutlib19.emptyBlocks empty, the total tile
//            spanning the whole grid (no cover tile, no empty tile), every investment tile ip-nopic with no figure.
//   NODE_PATH=$(npm root -g) node layout-bento.js [--only home,pages,nophoto] [--screens s1,s2] (pages only)
// Chromium with the iPhone 13 profile stands in for WebKit on the phone.
// The last line is "LAYOUT BENTO: PASS (parts run: 3)" or "LAYOUT BENTO: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const Z = require('./layoutlib19.js');

const Y = Z.Y;
const X = Z.X;
const L = X.L;
const KEY = 'bento';

const argv = process.argv.slice(2);
const arg = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] || '' : '');
const list = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const FRAME_SCREENS = ['home', 'investments', 'investment', 'subscribe', 'distributions', 'documents', 'updates', 'messages', 'account', 'custom-page'];
const FLOW_SCREENS = ['signin', 'signin-code', 'reset', 'accept', 'invite', 'coinvestor', 'activation', 'join', 'esign', 'dataroom', 'taxdoc'];
const L9 = FRAME_SCREENS.concat(FLOW_SCREENS);
const SCREENS = list(arg('--screens')).length ? list(arg('--screens')) : L9;
const OUT = () => {
  const d = path.join(L.OUT, 'layout-bento');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([
  ['home-desktop.png', 'Bento Home at 1280x800 with the mockup photos (compare mockups/layouts/shots/j-desk.png)'],
  ['home-phone.png', 'Bento Home at 390x844 with the mockup photos (compare mockups/layouts/shots/j-phone.png)'],
  [/^.*\.png$/, 'The Bento layout (plan 19-34 LAYOUT BENTO): the name says screen, width and appearance']
]);
const badS = SCREENS.filter((s) => L9.indexOf(s) < 0);
if (badS.length) {
  console.log(`FAIL unknown screen: ${badS.join(', ')} (L9: ${L9.join(', ')})`);
  console.log('LAYOUT BENTO: FAIL (parts run: 0) - arguments');
  process.exit(1);
}
if (Z.KEYS.indexOf(KEY) < 0) {
  console.log(`FAIL this tree's LAYOUTS has no ${KEY}`);
  console.log('LAYOUT BENTO: FAIL (parts run: 0) - arguments');
  process.exit(1);
}
console.log('NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner\'s iPhone check covers Safari');

const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const close = (A) => A.context.close().catch(() => {});
const errs = (A) => A.errors.slice(0, 3);
const px = (n) => Math.round(n * 10) / 10;
const near = (a, b, tol) => Math.abs(a - b) <= (tol === undefined ? 1.5 : tol);

/** A token's value on body as rgb() (through a canvas, so oklch() and color() read right); '' when unset. */
const tokenRgb = (fr, names) =>
  ev(fr, (names) => {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    const x = c.getContext('2d', { willReadFrequently: true });
    const s = getComputedStyle(document.body);
    const o = {};
    names.forEach((n) => {
      const v = s.getPropertyValue(n).trim();
      if (!v) return (o[n] = '');
      x.clearRect(0, 0, 1, 1);
      x.fillStyle = '#000';
      x.fillStyle = v;
      x.fillRect(0, 0, 1, 1);
      const d = x.getImageData(0, 0, 1, 1).data;
      o[n] = d[3] < 250 ? `rgba(${d[0]}, ${d[1]}, ${d[2]}, ${Math.round((d[3] / 255) * 100) / 100})` : `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
    });
    return o;
  }, names);

/** The Home grid and its tiles, measured (the grid: the parent of the total tile). */
const homeTiles = (fr) =>
  ev(fr, () => {
    const px = (n) => Math.round(n * 10) / 10;
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    const rgb = (v) => {
      cx.clearRect(0, 0, 1, 1);
      cx.fillStyle = 'rgba(0, 0, 0, 0)';
      cx.fillStyle = v;
      cx.fillRect(0, 0, 1, 1);
      const d = cx.getImageData(0, 0, 1, 1).data;
      return d[3] < 250 ? `rgba(${d[0]}, ${d[1]}, ${d[2]}, ${Math.round((d[3] / 255) * 100) / 100})` : `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
    };
    const shown = (el) => {
      if (!el) return false;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 1 && r.height > 1;
    };
    const home = document.querySelector('.ip-home');
    const total = home && home.querySelector('[data-part="total"]');
    if (!home || !total) return { error: `no ${home ? '[data-part=total]' : '.ip-home'}` };
    const grid = total.parentElement;
    const gs = getComputedStyle(grid);
    const kids = Array.from(grid.children).filter((e) => shown(e) && !e.classList.contains('ip-block'));
    const tileOf = (el, name) => ({ name, el });
    const tiles = [];
    kids.forEach((k) => {
      const part = k.getAttribute('data-part') || '';
      if (k.querySelector('[data-part="investment"]') || part === 'investments') {
        Array.from(k.querySelectorAll('[data-part="investment"]')).filter(shown).forEach((e, i) => tiles.push(tileOf(e, `investment-${i + 1}`)));
        return;
      }
      if (part) return tiles.push(tileOf(k, part));
      const inner = k.querySelector('[data-part]');
      tiles.push(tileOf(k, inner ? inner.getAttribute('data-part') : k.className || k.tagName.toLowerCase()));
    });
    const gr = grid.getBoundingClientRect();
    const out = tiles.map(({ name, el }) => {
      const r = el.getBoundingClientRect();
      const s = getComputedStyle(el);
      const fig = el.querySelector('figure[data-slot], [data-slot] img');
      const fr = fig ? (fig.closest('figure') || fig).getBoundingClientRect() : null;
      return { name, x: px(r.left - gr.left), y: px(r.top + scrollY), w: px(r.width), h: px(r.height), radius: s.borderTopLeftRadius, shadow: s.boxShadow, bg: rgb(s.backgroundColor), photo: fr ? Math.round((fr.width / fr.height) * 1000) / 1000 : 0, nopic: el.classList.contains('ip-nopic') };
    });
    // the ground under the tiles: the nearest opaque background above the grid
    let e = grid;
    let ground = '';
    while (e) {
      const c = rgb(getComputedStyle(e).backgroundColor);
      if (/^rgb\(/.test(c)) {
        ground = c;
        break;
      }
      e = e.parentElement;
    }
    const value = total.querySelector('.ip-num, .bt-total-value');
    const vs = value ? getComputedStyle(value) : null;
    const disp = getComputedStyle(document.body).getPropertyValue('--font-display').split(',')[0].replace(/['"]/g, '').trim();
    // the investments' figures (Invested, Distributions, Value): their tops
    const invFigs = Array.from(home.querySelectorAll('[data-part="investment"]')).filter(shown).map((inv) => {
      const ds = Array.from(inv.querySelectorAll('.ip-inv-figs > div')).filter(shown).slice(0, 3);
      return ds.map((d) => Math.round(d.getBoundingClientRect().top));
    });
    return {
      grid: { w: px(gr.width), cols: gs.gridTemplateColumns.split(' ').filter(Boolean).length, colGap: gs.columnGap, rowGap: gs.rowGap },
      tiles: out,
      ground,
      totalValue: vs ? { size: vs.fontSize, face: vs.fontFamily.split(',')[0].replace(/['"]/g, '').trim(), display: disp } : null,
      invFigs
    };
  });

/** The investor frame's mast: its bar colour, the current tab and Ask me anything. */
const mastOf = (fr) =>
  ev(fr, () => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    const rgb = (v) => {
      cx.clearRect(0, 0, 1, 1);
      cx.fillStyle = 'rgba(0, 0, 0, 0)';
      cx.fillStyle = v;
      cx.fillRect(0, 0, 1, 1);
      const d = cx.getImageData(0, 0, 1, 1).data;
      return d[3] < 250 ? `rgba(${d[0]}, ${d[1]}, ${d[2]}, ${Math.round((d[3] / 255) * 100) / 100})` : `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
    };
    const head = document.querySelector('header.ip-head');
    if (!head) return { error: 'no header.ip-head' };
    const cur = document.querySelector('#pt-nav a[aria-current="page"]');
    const ask = document.querySelector('.ip-head .help-entry');
    const pill = (el) => {
      if (!el) return null;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (s.display === 'none' || r.width < 1) return null;
      return { radius: parseFloat(s.borderTopLeftRadius), h: Math.round(r.height), bg: rgb(s.backgroundColor), fg: rgb(s.color) };
    };
    return { bar: rgb(getComputedStyle(head).backgroundColor), cur: pill(cur), ask: pill(ask) };
  });

/** Every text node not over a photo: its colour against its effective ground (the nearest opaque background), as layouts19. */
const textGrounds = (fr) =>
  ev(fr, () => {
    const out = [];
    const pics = Array.from(document.querySelectorAll('[data-slot] img, .auth-art img')).map((i) => i.getBoundingClientRect());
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
      if (!el || el.closest('script, style, #demo, .sr-only, .vh, [aria-hidden="true"], [hidden]')) continue;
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

/** The page title (the first h1 shown) and its face against body --font-display. */
const titleFace = (fr) =>
  ev(fr, () => {
    // the page title: the first h1 shown; a sponsor's custom page has none (it is built of blocks), so its first heading
    const vis = (e) => {
      const s = getComputedStyle(e);
      const r = e.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 1 && r.height > 1 && !e.closest('.sr-only, .vh');
    };
    const h = Array.from(document.querySelectorAll('h1')).find(vis) || Array.from(document.querySelectorAll('main h2')).find(vis);
    const disp = getComputedStyle(document.body).getPropertyValue('--font-display').split(',')[0].replace(/['"]/g, '').trim();
    if (!h) return { none: true, disp };
    return { face: getComputedStyle(h).fontFamily.split(',')[0].replace(/['"]/g, '').trim(), disp, text: h.textContent.trim().slice(0, 40) };
  });

/** Investor-frame pages: the page ground, each shown section a tile, tables inside tiles, stacked rows two lines at 390. */
const pageTiles = (fr, phone) =>
  ev(fr, (phone) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    const rgb = (v) => {
      cx.clearRect(0, 0, 1, 1);
      cx.fillStyle = 'rgba(0, 0, 0, 0)';
      cx.fillStyle = v;
      cx.fillRect(0, 0, 1, 1);
      const d = cx.getImageData(0, 0, 1, 1).data;
      return d[3] < 250 ? `rgba(${d[0]}, ${d[1]}, ${d[2]}, ${Math.round((d[3] / 255) * 100) / 100})` : `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
    };
    const tok = (n) => rgb(getComputedStyle(document.body).getPropertyValue(n).trim());
    const shown = (el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 1 && r.height > 1;
    };
    const fails = [];
    const main = document.querySelector('main');
    if (!main) return ['no main'];
    const ground = rgb(getComputedStyle(document.querySelector('.ip') || document.body).backgroundColor);
    if (ground !== tok('--lay-bg')) fails.push(`the page ground ${ground} is not --lay-bg ${tok('--lay-bg')}`);
    const want = phone ? 20 : 24;
    const okBg = [tok('--lay-surface'), tok('--lay-dark')];
    const isTile = (el) => {
      const s = getComputedStyle(el);
      return Math.abs(parseFloat(s.borderTopLeftRadius) - want) < 0.6 && s.boxShadow !== 'none' && okBg.indexOf(rgb(s.backgroundColor)) >= 0;
    };
    // the sections: each top-level .ip-sec, .sec (not one inside another), or a Home tile
    let secs = Array.from(main.querySelectorAll('.ip-sec, .sec')).filter(shown).filter((el) => !el.parentElement.closest('.ip-sec, .sec, .ip-block'));
    const home = main.querySelector('.ip-home');
    if (home) secs = secs.filter((el) => !home.contains(el));
    secs.forEach((el) => {
      // an .ip-sec that holds its own .sec tiles is a wrapper: its tiles are measured instead
      const inner = Array.from(el.querySelectorAll(':scope > .sec, :scope > * > .sec')).filter(shown);
      if (el.classList.contains('ip-sec') && !isTile(el) && inner.length && inner.every(isTile)) return;
      if (el.classList.contains('ip-sec') && !isTile(el) && !inner.length) {
        const cs = getComputedStyle(el);
        // a section drawing only a heading or a lone control on the ground (the page head, a back link) is not a tile
        if (!el.querySelector('table, dl, ul, ol, form, p, .figs, .list')) return;
        if (cs.backgroundColor === 'rgba(0, 0, 0, 0)' && !el.querySelector('table, dl, .figs, .list, form')) return;
      }
      if (!isTile(el)) {
        const s = getComputedStyle(el);
        fails.push(`a section is not a tile (${el.tagName.toLowerCase()}.${String(el.className).trim().split(/\s+/).join('.')}[data-area=${el.getAttribute('data-area') || ''}] radius ${s.borderTopLeftRadius}, shadow ${s.boxShadow === 'none' ? 'none' : 'set'}, bg ${rgb(s.backgroundColor)})`);
      }
    });
    Array.from(main.querySelectorAll('table')).filter(shown).forEach((t) => {
      let e = t.parentElement;
      let inTile = false;
      while (e && e !== main) {
        if (isTile(e)) {
          inTile = true;
          break;
        }
        e = e.parentElement;
      }
      if (!inTile) fails.push(`a table not inside a tile (${String(t.className)})`);
      if (phone && t.classList.contains('tbl-stack')) {
        Array.from(t.querySelectorAll('tbody tr')).filter(shown).forEach((tr, i) => {
          const cells = Array.from(tr.children).filter(shown);
          const tops = [];
          cells.forEach((c) => {
            const top = Math.round(c.getBoundingClientRect().top);
            if (!tops.some((x) => Math.abs(x - top) <= 3)) tops.push(top);
          });
          if (tops.length > 2) fails.push(`a stacked row of ${String(t.className)} is ${tops.length} lines, not two (row ${i + 1})`);
        });
      }
    });
    return fails;
  }, !!phone);

/* ---------- parts ---------- */
const parts = {
  async home({ check, S }) {
    for (const size of ['desktop', 'phone']) {
      const w = size === 'desktop' ? 1280 : 390;
      const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, photos: 'mock', tenant: { theme: { nav: 'light' } } });
      try {
        await fr.waitForTimeout(500);
        await A.page.screenshot({ path: path.join(OUT(), `home-${size}.png`) });
        await A.page.screenshot({ path: path.join(OUT(), `home-${size}-full.png`), fullPage: true });
        const tok = await tokenRgb(fr, ['--lay-bg', '--lay-dark', '--lay-ink', '--lay-surface', '--lay-mast-bg']);
        const h = await homeTiles(fr);
        if (h.error) {
          check(`${w}: the Home tiles are drawn (${h.error})`, false, h.error);
          continue;
        }
        const tiles = h.tiles;
        const names = tiles.map((t) => t.name);
        const want = size === 'desktop' ? 24 : 20;
        const badR = tiles.filter((t) => Math.abs(parseFloat(t.radius) - want) > 0.5 || t.shadow === 'none');
        check(`${w}: every Home tile has a ${want}px radius and a shadow (${tiles.length} tiles: ${names.join(', ')}; ${badR.length ? 'not: ' + badR.map((t) => `${t.name} ${t.radius} ${t.shadow === 'none' ? 'no shadow' : ''}`).join(', ') : 'all'})`, tiles.length >= 6 && badR.length === 0, badR);
        check(`${w}: the tiles' ground is --lay-bg (${h.ground} vs ${tok['--lay-bg']})`, !!h.ground && h.ground === tok['--lay-bg'], { ground: h.ground, bg: tok['--lay-bg'] });
        const total = tiles.find((t) => t.name === 'total');
        const cover = tiles.find((t) => t.name === 'cover');
        check(`${w}: the total tile on --lay-dark (${total && total.bg} vs ${tok['--lay-dark']})`, !!total && total.bg === tok['--lay-dark'], total);
        if (size === 'desktop') {
          check(`1280: the grid has four columns with 16px gaps (${h.grid.cols}, ${h.grid.colGap}/${h.grid.rowGap})`, h.grid.cols === 4 && h.grid.colGap === '16px' && h.grid.rowGap === '16px', h.grid);
          const byArea = tiles.slice().sort((a, b) => b.w * b.h - a.w * a.h).map((t) => t.name);
          check(`1280: the total tile and the cover tile are the two largest tiles (${byArea.slice(0, 3).join(', ')})`, byArea.slice(0, 2).sort().join() === 'cover,total', byArea);
          check(`1280: the total in the display face at 72px (${h.totalValue ? `${h.totalValue.face} ${h.totalValue.size}, display ${h.totalValue.display}` : 'none'})`, !!h.totalValue && h.totalValue.size === '72px' && h.totalValue.face === h.totalValue.display, h.totalValue);
          const col = (h.grid.w - 48) / 4;
          const invs = tiles.filter((t) => /^investment-/.test(t.name));
          const spans = invs.map((t, i) => (i === 0 ? near(t.w, 2 * col + 16) : near(t.w, col)));
          check(`1280: the first investment tile spans two columns and the others one (${invs.map((t) => t.w).join(', ')} of column ${px(col)})`, invs.length >= 2 && spans.every(Boolean), invs);
          const ratios = invs.map((t, i) => (t.photo ? near(t.photo, i === 0 ? 16 / 9 : 4 / 3, 0.03) : false));
          check(`1280: the first investment's photo 16:9 and the others 4:3 (${invs.map((t) => t.photo).join(', ')})`, invs.length >= 2 && ratios.every(Boolean), invs);
          const m = await mastOf(fr);
          check(`1280: the mast is a bar on --lay-mast-bg (${m.bar} vs ${tok['--lay-mast-bg']})`, !m.error && m.bar === tok['--lay-mast-bg'], m);
          check(`1280: the current tab is a pill filled in --lay-ink, its text --lay-surface (${m.cur ? `${m.cur.radius}px of ${m.cur.h}, ${m.cur.bg}, ${m.cur.fg}` : 'none'})`, !!m.cur && m.cur.radius >= m.cur.h / 2 - 0.5 && m.cur.bg === tok['--lay-ink'] && m.cur.fg === tok['--lay-surface'], { m, tok });
          check(`1280: Ask me anything is a pill (${m.ask ? `${m.ask.radius}px of ${m.ask.h}` : 'none'})`, !!m.ask && m.ask.radius >= m.ask.h / 2 - 0.5, m.ask);
        } else {
          check(`390: the grid has one column with 12px gaps (${h.grid.cols}, ${h.grid.rowGap})`, h.grid.cols === 1 && h.grid.rowGap === '12px', h.grid);
          const wide = tiles.filter((t) => !near(t.w, h.grid.w));
          check(`390: every tile is one column wide (${h.grid.w}px; ${wide.length ? 'not: ' + wide.map((t) => `${t.name} ${t.w}`).join(', ') : 'all'})`, wide.length === 0, wide);
          const ORDER = ['cover', 'total', 'figures', 'notices', 'investment', 'docs', 'updates', 'offerings', 'firm'];
          const seq = tiles.slice().sort((a, b) => a.y - b.y).map((t) => t.name.replace(/-\d+$/, ''));
          const ranks = seq.map((n) => ORDER.indexOf(n));
          const inOrder = ranks.every((r, i) => r >= 0 && (i === 0 || r >= ranks[i - 1]));
          check(`390: the tiles in the order cover, total, figures, notices, investments, documents, updates, offerings, firm (${seq.join(', ')})`, inOrder, seq);
          const invs = tiles.filter((t) => /^investment-/.test(t.name));
          check(`390: investment photos 16:9 (${invs.map((t) => t.photo).join(', ')})`, invs.length >= 1 && invs.every((t) => near(t.photo, 16 / 9, 0.03)), invs);
          const one = h.invFigs.every((tops) => tops.length === 3 && tops.every((t) => Math.abs(t - tops[0]) <= 2));
          check(`390: each investment's three figures in three columns on one line (${JSON.stringify(h.invFigs)})`, h.invFigs.length >= 1 && one, h.invFigs);
        }
        check(`${w}: the cover tile is drawn with the mockup's photo (${cover ? 'yes' : 'no'})`, !!cover, names);
        check(`${w}: no script error`, A.errors.length === 0, errs(A));
      } finally {
        await close(A);
      }
    }
    // Corners (19-26 L4): Square gives the tiles 4px, never 0; Round the mockup's 24px
    for (const radius of ['sharp', 'round']) {
      const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size: 'desktop', photos: 'mock', tenant: { radius } });
      try {
        const h = await homeTiles(fr);
        const want = radius === 'sharp' ? 4 : 24;
        const bad = h.error ? [h.error] : h.tiles.filter((t) => Math.abs(parseFloat(t.radius) - want) > 0.5).map((t) => `${t.name} ${t.radius}`);
        check(`1280 Corners ${radius === 'sharp' ? 'Square' : 'Round'}: every tile's radius ${want}px (${bad.length ? 'not: ' + bad.join(', ') : 'all'})`, bad.length === 0, bad);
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
          const w = size === 'desktop' ? 1280 : size === 'tablet' ? 1024 : 390;
          const label = `${screen} ${w} ${appearance}`;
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
            const body = await ev(fr, () => document.body.className.split(/\s+/));
            check(`${label}: body lay lay-bento`, body.indexOf('lay') >= 0 && body.indexOf('lay-bento') >= 0, body.join(' '));
            const t = await titleFace(fr);
            check(`${label}: the page title in the display face (${t.none ? 'no h1' : `${t.face} vs ${t.disp}`})`, !t.none && !!t.disp && t.face === t.disp, t);
            const f = await Y.floors(fr, { current: frame, focus: size !== 'tablet', motion: size === 'desktop' });
            check(`${label}: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
            const o = await Z.overflow(fr);
            check(`${label}: no sideways scroll (${o})`, o <= 0, o);
            const tg = await textGrounds(fr);
            const low = tg.map((x) => Object.assign(x, { ratio: Math.round(ratio(x.color, x.ground) * 100) / 100 })).filter((x) => x.ratio < x.need);
            check(`${label}: every text node meets its contrast floor (${tg.length} measured, ${low.length} under${low.length ? ': ' + low.slice(0, 2).map((x) => `"${x.text}" ${x.ratio}:1`).join(', ') : ''})`, tg.length > 0 && low.length === 0, low.slice(0, 5));
            if (frame) {
              if (size !== 'phone') {
                const tok = await tokenRgb(fr, ['--lay-mast-bg']);
                const m = await mastOf(fr);
                check(`${label}: the mast a bar on --lay-mast-bg, the current tab a pill (${m.error || `${m.bar} vs ${tok['--lay-mast-bg']}; ${m.cur ? `${m.cur.radius}px of ${m.cur.h}, ${m.cur.bg}` : 'no current tab'}`})`, !m.error && m.bar === tok['--lay-mast-bg'] && !!m.cur && m.cur.radius >= m.cur.h / 2 - 0.5 && !/rgba\(0, 0, 0, 0\)/.test(m.cur.bg), m);
              }
              const pt = await pageTiles(fr, size === 'phone');
              check(`${label}: on --lay-bg, every section a tile, tables inside tiles${size === 'phone' ? ', stacked rows two lines' : ''} (${pt.length ? pt.slice(0, 3).join(' | ') : 'all'})`, pt.length === 0, pt);
            }
            check(`${label}: no script error`, A.errors.length === 0, errs(A));
          } finally {
            await close(A);
          }
        }
      }
    }
    // a new subscriber's Home
    if (SCREENS.indexOf('home') >= 0) {
      for (const size of ['desktop', 'phone']) {
        const w = size === 'desktop' ? 1280 : 390;
        const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size });
        try {
          const id = await ev(fr, () => (window.CVPortal.state.ws.investors.find((i) => i.onboarding && i.onboarding.status === 'complete' && !(i.positions || []).length) || {}).id || '');
          if (!id) {
            console.log(`NOTE new subscriber ${w}: the sample has no investor with onboarding complete and no positions; skipped`);
            continue;
          }
          const sh = require('./shots19.js');
          await sh.sample(fr, 'investor', id);
          await fr.evaluate(() => (location.hash = 'overview'));
          await fr.waitForTimeout(900);
          await Z.settle(fr, A, size);
          await A.page.screenshot({ path: path.join(OUT(), `home-newsubscriber-${size}.png`), fullPage: true });
          const r = await ev(fr, () => {
            const home = document.querySelector('.ip-home');
            const ns = home && home.querySelector('[data-part="newSubscriber"]');
            const shown = (el) => el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().height > 1;
            const tiles = home ? Array.from(home.querySelectorAll('[data-part="newSubscriber"] > *, [data-part="firm"], [data-part="offerings"]')).filter(shown) : [];
            const bad = tiles.filter((el) => {
              const s = getComputedStyle(el);
              return parseFloat(s.borderTopLeftRadius) < 19.5 || s.boxShadow === 'none';
            });
            return { layout: home && home.getAttribute('data-layout'), ns: !!ns, tiles: tiles.length, bad: bad.map((e) => `${e.tagName.toLowerCase()}.${String(e.className).trim().split(/\s+/).join('.')}`) };
          });
          check(`new subscriber ${w}: Home draws P.newSubscriber in the layout's tiles (${r.layout}, ${r.ns}, ${r.tiles} tiles, ${r.bad.length ? 'not tiles: ' + r.bad.join(', ') : 'all tiles'})`, r.layout === KEY && r.ns && r.tiles > 0 && r.bad.length === 0, r);
          const empty = await Z.emptyBlocks(fr);
          check(`new subscriber ${w}: no empty block (${empty.length ? empty.slice(0, 2).join(', ') : 'none'})`, empty.length === 0, empty);
          check(`new subscriber ${w}: no script error`, A.errors.length === 0, errs(A));
        } finally {
          await close(A);
        }
      }
    }
  },

  async nophoto({ check, S }) {
    for (const photos of ['none', 'broken']) {
      for (const size of ['desktop', 'phone']) {
        const w = size === 'desktop' ? 1280 : 390;
        const label = `${photos} ${w}`;
        const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, photos });
        try {
          await fr.waitForTimeout(600);
          await A.page.screenshot({ path: path.join(OUT(), `home-${photos}-${size}.png`), fullPage: true });
          const slots = await ev(fr, () => (document.querySelector('main') ? document.querySelectorAll('main [data-slot]').length : -1));
          check(`${label}: no [data-slot] drawn in main (${slots})`, slots === 0, slots);
          const empty = await Z.emptyBlocks(fr);
          check(`${label}: no empty block (${empty.length ? empty.slice(0, 3).join(', ') : 'none'})`, empty.length === 0, empty);
          const h = await homeTiles(fr);
          if (h.error) {
            check(`${label}: the Home tiles are drawn (${h.error})`, false, h.error);
            continue;
          }
          const total = h.tiles.find((t) => t.name === 'total');
          check(`${label}: no cover tile, and the total tile spans the whole grid (${total ? total.w : 'none'} of ${h.grid.w})`, !h.tiles.some((t) => t.name === 'cover') && !!total && near(total.w, h.grid.w), { total, grid: h.grid });
          const invs = h.tiles.filter((t) => /^investment-/.test(t.name));
          check(`${label}: every investment tile is its body alone (ip-nopic, no figure) (${invs.map((t) => `${t.nopic ? 'nopic' : 'pic?'}${t.photo ? ' figure' : ''}`).join(', ')})`, invs.length >= 1 && invs.every((t) => t.nopic && !t.photo), invs);
          const tok = await tokenRgb(fr, ['--lay-surface', '--lay-dark']);
          const grey = h.tiles.filter((t) => [tok['--lay-surface'], tok['--lay-dark']].indexOf(t.bg) < 0);
          check(`${label}: no grey tile (every tile on --lay-surface or --lay-dark; ${grey.length ? 'not: ' + grey.map((t) => `${t.name} ${t.bg}`).join(', ') : 'all'})`, grey.length === 0, grey);
          check(`${label}: no script error`, A.errors.length === 0, errs(A));
        } finally {
          await close(A);
        }
      }
    }
  }
};

L.runParts(parts, { name: 'LAYOUT BENTO', unit: 'parts', flag: '--only', browser: true });
