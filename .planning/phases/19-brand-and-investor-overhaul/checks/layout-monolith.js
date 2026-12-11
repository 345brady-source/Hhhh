// gate: browser
// last "LAYOUT MONOLITH: PASS (parts run: 3)"
// LAYOUT MONOLITH (plan 19-37; 19-26 Layout rules L4-L9; BR-02, BR-03, BR-04, BR-11, BR-18, BR-24, BR-25, BR-01): the Monolith
// layout (mockup m.html, approved 2026-12-08) as its signature measures. Every screen is opened by layoutlib19.open with
// layout 'monolith': diy.html in the sandboxed frame that refuses every connection, Kestrel Bay as Davis Family Trust, clock
// 2026-12-07. Measures come from mockups/layouts/m.css (19-37 interfaces block).
// Parts:
//   home     photos 'mock', 1280x800 and 390x844: the total (.ip-home .ip-total) set in weight 800 or more, at 1280 its text at
//            least 70% of the Home's content width; the figures under a 2px rule, four columns at 1280 and two at 390; each
//            investment's name and value set at least 28px at 1280; the cover image greyscale and 4:5 (within 1%); a shot pair
//            saved beside the mockup's pictures (<out>/layout-monolith/home-desktop.png, home-phone.png, and the mockup's
//            m-desk.png, m-phone.png copied beside them as mock-desktop.png, mock-phone.png); no script error
//   pages    photos 'mock': every L9 screen at 1280, 1024 and 390, light and dark: body carries lay-monolith; the mast as the
//            layout draws it (no header surface: the header's ground is the page's or transparent; a 2px rule under it); the
//            page title (the first h1 shown) in the layout's display family (--font-display); lib19.floors empty; every
//            text node 4.5:1 on its ground (3:1 at 24px, or 18.66px bold); no sideways scroll; no script error. Then a new
//            subscriber's Home (an investor of the sample with no positions; NOTE and skip when the sample has none) draws
//            P.newSubscriber inside the layout's .ip-home
//   nophoto  photos 'none' and 'broken', 1280 and 390: .ip-home carries ip-nocover; no [data-slot] in main; layoutlib19.emptyBlocks
//            empty; Recent documents at the Home's full width (no grey block where the cover was)
//   NODE_PATH=$(npm root -g) node layout-monolith.js [--only home,pages,nophoto] [--screens s1,s2]   (--screens: the pages part)
// Chromium with the iPhone 13 profile stands in for WebKit on the phone.
// The last line is "LAYOUT MONOLITH: PASS (parts run: N)" or "LAYOUT MONOLITH: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const Z = require('./layoutlib19.js');

const Y = Z.Y;
const X = Z.X;
const L = X.L;
const KEY = 'monolith';

const argv = process.argv.slice(2);
const arg = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] || '' : '');
const list = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const FRAME_SCREENS = ['home', 'investments', 'investment', 'subscribe', 'distributions', 'documents', 'updates', 'messages', 'account', 'custom-page'];
const FLOW_SCREENS = ['signin', 'signin-code', 'reset', 'accept', 'invite', 'coinvestor', 'activation', 'join', 'esign', 'dataroom', 'taxdoc'];
const L9 = FRAME_SCREENS.concat(FLOW_SCREENS);
const SCREENS = list(arg('--screens')).length ? list(arg('--screens')) : L9;
const OUT = () => {
  const d = path.join(L.OUT, 'layout-monolith');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([[/^.*\.png$/, 'The Monolith layout (plan 19-37 LAYOUT MONOLITH): Home beside the mockup m.html, and every investor screen (this tree)']]);

const badS = SCREENS.filter((s) => L9.indexOf(s) < 0);
if (badS.length) {
  console.log(`FAIL unknown screen: ${badS.join(', ')} (L9: ${L9.join(', ')})`);
  console.log('LAYOUT MONOLITH: FAIL (parts run: 0) - arguments');
  process.exit(1);
}
if (Z.KEYS.indexOf(KEY) < 0) {
  console.log(`FAIL this tree's LAYOUTS has no ${KEY} (${Z.KEYS.join(', ') || 'none'})`);
  console.log('LAYOUT MONOLITH: FAIL (parts run: 0) - arguments');
  process.exit(1);
}
console.log('NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner\'s iPhone check covers Safari');

const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const close = (A) => A.context.close().catch(() => {});
const errs = (A) => A.errors.slice(0, 3);
const W = (size) => (size === 'desktop' ? 1280 : size === 'tablet' ? 1024 : 390);

/* ---------- Home's signature, measured in the page ---------- */
const homeMeasures = (fr) =>
  ev(fr, async () => {
    const home = document.querySelector('.ip-home');
    if (!home) return { error: 'no .ip-home' };
    const cs = getComputedStyle(home);
    const content = home.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const out = { layout: home.getAttribute('data-layout'), content };
    // the total
    const t = home.querySelector('.ip-total');
    if (t) {
      const rg = document.createRange();
      rg.selectNodeContents(t);
      const ts = getComputedStyle(t);
      out.total = { text: t.textContent.trim(), width: rg.getBoundingClientRect().width, weight: parseInt(ts.fontWeight, 10), size: parseFloat(ts.fontSize) };
    }
    // the figures: the rule above them and the cells in the first row
    const fig = home.querySelector('[data-part="figures"]');
    if (fig) {
      const dl = fig.querySelector('dl') || fig;
      const cells = Array.from(dl.children).filter((c) => c.getBoundingClientRect().height > 0);
      const top0 = cells.length ? Math.round(cells[0].getBoundingClientRect().top) : 0;
      const rule = (el) => {
        const s = getComputedStyle(el);
        return s.borderTopStyle === 'solid' && parseFloat(s.borderTopWidth) >= 2 ? parseFloat(s.borderTopWidth) : 0;
      };
      // the rule: on the figures part, its list, or the section around it inside Home (a section head may sit under the rule)
      let ruled = rule(dl) || rule(fig);
      for (let e = fig.parentElement; !ruled && e && e !== home; e = e.parentElement) ruled = rule(e);
      out.figures = { cells: cells.length, firstRow: cells.filter((c) => Math.abs(Math.round(c.getBoundingClientRect().top) - top0) <= 2).length, rule: ruled };
    }
    // the investments: each one's name and value
    out.investments = Array.from(home.querySelectorAll('.ip-inv')).map((el) => {
      const name = el.querySelector('.ip-inv-name');
      const dd = Array.from(el.querySelectorAll('dt')).filter((dt) => dt.textContent.trim() === 'Value').map((dt) => dt.nextElementSibling)[0] || null;
      return { name: name ? name.textContent.trim() : '', nameSize: name ? parseFloat(getComputedStyle(name).fontSize) : 0, valueSize: dd ? parseFloat(getComputedStyle(dd).fontSize) : 0 };
    });
    // the cover
    const im = home.querySelector('[data-slot="home-cover"] img');
    if (im) {
      if (!im.complete) await new Promise((r) => ((im.onload = r), (im.onerror = r), setTimeout(r, 3000)));
      const r = im.getBoundingClientRect();
      out.cover = { filter: getComputedStyle(im).filter, ratio: r.height > 0 ? r.width / r.height : 0, loaded: im.naturalWidth > 0, w: r.width, h: r.height };
    }
    return out;
  });

/* ---------- the mast and the title ---------- */
const mastAndTitle = (fr) =>
  ev(fr, () => {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    const x = c.getContext('2d', { willReadFrequently: true });
    const rgba = (v) => {
      x.clearRect(0, 0, 1, 1);
      x.fillStyle = 'rgba(0, 0, 0, 0)';
      x.fillStyle = v;
      x.fillRect(0, 0, 1, 1);
      return Array.from(x.getImageData(0, 0, 1, 1).data).join(',');
    };
    const shown = (el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    };
    const head = Array.from(document.querySelectorAll('header.ip-head, .ip-si > .pt-head, .ip-fl-head, .pt-auth header, header.pt-head')).filter(shown)[0] || null;
    const bs = getComputedStyle(document.body);
    const page = rgba(bs.getPropertyValue('--lay-bg').trim() || bs.backgroundColor);
    let mast = null;
    if (head) {
      const s = getComputedStyle(head);
      const bg = rgba(s.backgroundColor);
      mast = { cls: String(head.className), bg, transparent: bg.split(',')[3] === '0', samePage: bg === page, rule: s.borderBottomStyle === 'solid' ? parseFloat(s.borderBottomWidth) : 0 };
    }
    const h1 = Array.from(document.querySelectorAll('h1')).filter(shown)[0] || null;
    const fam = (v) => String(v || '').split(',')[0].replace(/['"]/g, '').trim();
    return { mast, page, title: h1 ? { text: h1.textContent.trim().slice(0, 40), face: fam(getComputedStyle(h1).fontFamily), weight: parseInt(getComputedStyle(h1).fontWeight, 10) } : null, display: fam(bs.getPropertyValue('--font-display')) };
  });

/* ---------- every text node on its ground ---------- */
const textGrounds = (fr) =>
  ev(fr, () => {
    const out = [];
    const pics = Array.from(document.querySelectorAll('[data-slot] img, img')).map((i) => i.getBoundingClientRect());
    const over = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    const px = (v) => {
      cx.clearRect(0, 0, 1, 1);
      cx.fillStyle = 'rgba(0, 0, 0, 0)';
      cx.fillStyle = v;
      cx.fillRect(0, 0, 1, 1);
      return Array.from(cx.getImageData(0, 0, 1, 1).data);
    };
    const ground = (el) => {
      let e = el;
      while (e) {
        const s = getComputedStyle(e);
        if (s.backgroundImage && s.backgroundImage !== 'none' && !/gradient/.test(s.backgroundImage)) return null;
        const d = px(s.backgroundColor);
        if (d[3] > 242) return d;
        e = e.parentElement;
      }
      return px(getComputedStyle(document.documentElement).backgroundColor || '#fff');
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
      if (!el || el.closest('script, style, #demo, .sr-only, .vh, [aria-hidden="true"], [hidden]')) continue;
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) continue;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      const rs = Array.from(rg.getClientRects()).filter((r) => r.width > 1 && r.height > 1);
      if (!rs.length) continue;
      if (rs.some((r) => pics.some((p) => over(r, p)))) continue;
      if (rs.every((r) => r.right < 0 || r.left > innerWidth)) continue;
      const g = ground(el);
      if (!g) continue;
      const c = px(s.color);
      // text colour blended over its ground when it is not opaque
      const a = c[3] / 255;
      const fg = [0, 1, 2].map((i) => c[i] * a + g[i] * (1 - a));
      const l1 = lum(fg);
      const l2 = lum(g);
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      const size = parseFloat(s.fontSize);
      const bold = parseInt(s.fontWeight, 10) >= 700;
      const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
      if (ratio < need) out.push(`"${n.nodeValue.trim().slice(0, 30)}" ${Math.round(ratio * 100) / 100}:1 (${need})`);
    }
    return out;
  });

/* ---------- parts ---------- */
const parts = {
  async home({ check, S }) {
    const dir = OUT();
    [['m-desk.png', 'mock-desktop.png'], ['m-phone.png', 'mock-phone.png']].forEach(([a, b]) => {
      const src = path.join(Z.MOCK, 'shots', a);
      if (fs.existsSync(src)) fs.copyFileSync(src, path.join(dir, b));
    });
    for (const size of ['desktop', 'phone']) {
      const w = W(size);
      const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, photos: 'mock' });
      try {
        await A.page.screenshot({ path: path.join(dir, `home-${size}.png`) });
        await A.page.screenshot({ path: path.join(dir, `home-${size}-full.png`), fullPage: true });
        const m = await homeMeasures(fr);
        if (m.error) {
          check(`home ${w}: the layout draws Home (${m.error})`, false, m);
          continue;
        }
        check(`home ${w}: Home drawn by the layout (data-layout ${m.layout})`, m.layout === KEY, m.layout);
        const t = m.total;
        check(`home ${w}: the total drawn (.ip-total ${t ? `"${t.text}", weight ${t.weight}, ${t.size}px` : 'missing'}) in weight 800 or more`, !!t && t.weight >= 800 && /\d/.test(t.text), t);
        if (size === 'desktop') {
          const share = t ? t.width / m.content : 0;
          check(`home ${w}: the total's text fills at least 70% of the content width (${Math.round(share * 1000) / 10}% of ${Math.round(m.content)}px)`, share >= 0.7, { t, content: m.content });
        }
        const f = m.figures;
        const cols = size === 'desktop' ? 4 : 2;
        check(`home ${w}: the figures under a 2px rule (${f ? f.rule : 'no figures'}px) in ${cols} columns (${f ? `${f.firstRow} in the first row of ${f.cells}` : 'none'})`, !!f && f.rule >= 2 && f.firstRow === cols && f.cells >= 4, f);
        if (size === 'desktop') {
          const small = m.investments.filter((i) => i.nameSize < 28 || i.valueSize < 28);
          check(`home ${w}: each investment's name and value set at least 28px (${m.investments.length} investments; ${small.length ? small.map((i) => `${i.name} ${i.nameSize}/${i.valueSize}px`).join(', ') : 'all'})`, m.investments.length > 0 && small.length === 0, m.investments);
        }
        const c = m.cover;
        check(`home ${w}: the cover drawn, loaded, greyscale and 4:5 within 1% (${c ? `${c.filter}, ${Math.round(c.ratio * 1000) / 1000}` : 'no cover'})`, !!c && c.loaded && /grayscale\(1\)|grayscale\(100%\)/.test(c.filter) && Math.abs(c.ratio - 0.8) <= 0.008, c);
        check(`home ${w}: no script error`, A.errors.length === 0, errs(A));
      } finally {
        await close(A);
      }
    }
    console.log(`NOTE shot pair: ${path.join(dir, 'home-desktop.png')} and home-phone.png, beside mock-desktop.png and mock-phone.png`);
  },

  async pages({ check, S }) {
    for (const screen of SCREENS) {
      const frame = FRAME_SCREENS.indexOf(screen) >= 0;
      for (const size of ['desktop', 'tablet', 'phone']) {
        for (const appearance of ['light', 'dark']) {
          const label = `pages ${screen} ${W(size)} ${appearance}`;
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
            check(`${label}: body lay lay-${KEY}`, body.split(/\s+/).indexOf(`lay-${KEY}`) >= 0, body);
            const mt = await mastAndTitle(fr);
            check(`${label}: the mast on the page ground with a 2px rule under it (${mt.mast ? `${mt.mast.cls.split(' ')[0]} ${mt.mast.transparent ? 'transparent' : mt.mast.samePage ? 'page ground' : mt.mast.bg}, ${mt.mast.rule}px` : 'no mast'})`, !!mt.mast && (mt.mast.transparent || mt.mast.samePage) && mt.mast.rule >= 2, mt.mast);
            check(`${label}: the page title in the display family ${mt.display} (${mt.title ? `"${mt.title.text}" ${mt.title.face}` : 'no h1'})`, !!mt.title && !!mt.display && mt.title.face === mt.display, mt.title);
            const f = await Y.floors(fr, { current: frame, focus: size !== 'tablet', motion: size === 'desktop' });
            check(`${label}: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
            const low = await textGrounds(fr);
            check(`${label}: every text 4.5:1 on its ground (${low.length ? low.slice(0, 2).join(', ') : 'all'})`, low.length === 0, low.slice(0, 5));
            const o = await Z.overflow(fr);
            check(`${label}: no sideways scroll (${o})`, o <= 0, o);
            check(`${label}: no script error`, A.errors.length === 0, errs(A));
          } finally {
            await close(A);
          }
        }
      }
    }
    // a new subscriber's Home in the layout
    if (SCREENS.indexOf('home') >= 0) {
      const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size: 'desktop' });
      try {
        const who = await ev(fr, () => {
          const NS = window.CVPortal;
          const inv = NS.state.ws.investors.find((i) => !i.positions || !i.positions.length);
          if (!inv) return null;
          NS.state.viewer = inv.id;
          NS.app.render();
          return inv.title;
        });
        if (!who) console.log('NOTE the sample has no investor without positions: the new subscriber\'s Home not checked');
        else {
          await fr.waitForTimeout(600);
          const r = await ev(fr, () => {
            const home = document.querySelector('.ip-home');
            return { layout: home ? home.getAttribute('data-layout') : '', ns: !!(home && home.querySelector('[data-part="newSubscriber"]')), text: home ? home.innerText.trim().length : 0 };
          });
          await A.page.screenshot({ path: path.join(OUT(), 'home-new-subscriber-desktop.png'), fullPage: true });
          check(`pages new subscriber (${who}): Home drawn in the layout with P.newSubscriber (data-layout ${r.layout}, part ${r.ns})`, r.layout === KEY && r.ns && r.text > 0, r);
          const f = await Y.floors(fr, { current: true, focus: false, motion: false });
          check(`pages new subscriber: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
          check('pages new subscriber: no script error', A.errors.length === 0, errs(A));
        }
      } finally {
        await close(A);
      }
    }
  },

  async nophoto({ check, S }) {
    for (const size of ['desktop', 'phone']) {
      for (const p of ['none', 'broken']) {
        const label = `nophoto ${p} ${W(size)}`;
        const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, photos: p });
        try {
          await fr.waitForTimeout(600);
          await A.page.screenshot({ path: path.join(OUT(), `home-nophoto-${p}-${size}.png`), fullPage: true });
          const r = await ev(fr, () => {
            const main = document.querySelector('main');
            const home = document.querySelector('.ip-home');
            const docs = home ? home.querySelector('[data-part="docs"]') : null;
            const cs = home ? getComputedStyle(home) : null;
            const content = home ? home.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) : 0;
            return { layout: home ? home.getAttribute('data-layout') : '', nocover: !!home && home.classList.contains('ip-nocover'), slots: main ? main.querySelectorAll('[data-slot]').length : -1, docs: docs ? docs.getBoundingClientRect().width : 0, content };
          });
          const empty = await Z.emptyBlocks(fr);
          check(`${label}: Home drawn by the layout with ip-nocover (${r.layout}, ${r.nocover})`, r.layout === KEY && r.nocover, r);
          check(`${label}: no [data-slot] in main (${r.slots})`, r.slots === 0, r.slots);
          check(`${label}: no empty block (${empty.length ? empty.slice(0, 3).join(', ') : 'none'})`, empty.length === 0, empty);
          check(`${label}: Recent documents at the full width (${Math.round(r.docs)} of ${Math.round(r.content)}px)`, r.docs > 0 && r.docs >= r.content * 0.98, r);
          check(`${label}: no script error`, A.errors.length === 0, errs(A));
        } finally {
          await close(A);
        }
      }
    }
  }
};

L.runParts(parts, { name: 'LAYOUT MONOLITH', unit: 'parts', flag: '--only', browser: true });
