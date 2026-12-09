// gate: browser
// last "LAYOUT NIGHT DESK: PASS (parts run: 3)"
// LAYOUT NIGHT DESK (plan 19-40; 19-26 Layout rules L4-L9; BR-02, BR-03, BR-04, BR-11, BR-18, BR-24, BR-25, BR-01): the Night
// Desk layout (mockup p, MOCK/p.html and MOCK/p.css) on every investor screen. Every screen is opened by layoutlib19.open
// with layout 'nightdesk' (diy.html in the sandboxed frame, Kestrel Bay as Davis Family Trust, clock 2026-12-07).
// Parts:
//   home     photos 'mock', 1280 and 390, appearance dark (the layout's own scheme) and light (its light variant):
//            the body ground is the layout's own (--lay-key nightdesk; --lay-bg the LAYOUTS ground #020617 in dark, the alt
//            ground in light; luminance under 0.05 in dark, over 0.5 in light); the mast bar dark in both (the dark lockup
//            legible: its ground's luminance under 0.06); every text node >= 4.5:1 on its ground (3:1 at 24px or 18.66px bold);
//            the value ring: role=img, its label NS.layout.model's allocation label (each investment's name and value in it),
//            its conic gradient's segments one per investment with a value, each segment plus one gap within 1 degree of its
//            share x 360, gaps in the panel's ground; the inner disc reads "Current value" and the model's current value; the
//            top panel holds the ring, the account title, the account line and the total (56px at 1280); the ledger's figure
//            cells right-aligned with tabular figures and each row keyed by its segment's colour; at 1280 the right rail
//            336-368px wide, to the right of the main column; at 390 one column (the rail under the main column, the figures
//            2x2, the ring above the account, centred); shots home-desktop.png and home-phone.png beside the mockup's
//            p-desk.png and p-phone.png (copied into the same folder)
//   pages    every L9 screen at 1280, 1024 and 390, appearance light and dark, photos 'mock': body.lay-nightdesk, --lay-bg the
//            layout's ground for that appearance, the mast bar dark, the page title (the first h1 in main, else in the page)
//            in the layout's display face (NS.brand.fontOf(tenant).display), lib19.floors empty, every text node >= 4.5:1
//            on its ground, no sideways scroll; and a new subscriber's Home (an investor of the sample without positions;
//            NOTE and skipped when there is none) drawn by the layout with P.newSubscriber
//   nophoto  photos 'none' and 'broken', 1280 and 390: the layout's Home is drawn (.nd-desk), no [data-slot] in main, no photo
//            holder left in the rail, layoutlib19.emptyBlocks empty, .ip-home carries ip-nocover
// On the 19-29 stub every part fails (no ring, no --lay-key, the stub's grounds).
//   NODE_PATH=$(npm root -g) node layout-nightdesk.js [--only home,pages,nophoto] [--screens s1,s2]
// The last line is "LAYOUT NIGHT DESK: PASS (parts run: N)" or "LAYOUT NIGHT DESK: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const Z = require('./layoutlib19.js');

const Y = Z.Y;
const X = Z.X;
const L = X.L;
const KEY = 'nightdesk';
const argv = process.argv.slice(2);
const arg = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] || '' : '');
const list = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const FRAME_SCREENS = ['home', 'investments', 'investment', 'subscribe', 'distributions', 'documents', 'updates', 'messages', 'account', 'custom-page'];
const FLOW_SCREENS = ['signin', 'signin-code', 'reset', 'accept', 'invite', 'coinvestor', 'activation', 'join', 'esign', 'dataroom', 'taxdoc'];
const L9 = FRAME_SCREENS.concat(FLOW_SCREENS);
const SCREENS = list(arg('--screens')).length ? list(arg('--screens')) : L9;
const OUT = () => {
  const d = path.join(L.OUT, 'layout-nightdesk');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([[/^.*\.png$/, 'The Night Desk layout (plan 19-40): screen, width and appearance in the name; p-desk.png / p-phone.png are the approved mockup']]);

if (Z.KEYS.indexOf(KEY) < 0) {
  console.log(`FAIL this tree's LAYOUTS has no ${KEY}`);
  console.log('LAYOUT NIGHT DESK: FAIL (parts run: 0) - arguments');
  process.exit(1);
}
const badS = SCREENS.filter((s) => L9.indexOf(s) < 0);
if (badS.length) {
  console.log(`FAIL unknown screen: ${badS.join(', ')} (L9: ${L9.join(', ')})`);
  console.log('LAYOUT NIGHT DESK: FAIL (parts run: 0) - arguments');
  process.exit(1);
}
console.log("NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari");

const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const close = (A) => A.context.close().catch(() => {});
const errs = (A) => A.errors.slice(0, 3);
const W = (size) => (size === 'desktop' ? 1280 : size === 'tablet' ? 1024 : 390);

/* ---------- measures (in the page) ---------- */
/** The layout's grounds, read from this tree's NS.brand.LAYOUTS, and the body's tokens and ground as rgb(). */
const grounds = (fr) =>
  ev(fr, () => {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    const x = c.getContext('2d', { willReadFrequently: true });
    const rgb = (v) => {
      if (!v) return '';
      x.clearRect(0, 0, 1, 1);
      x.fillStyle = '#000';
      x.fillStyle = v;
      x.fillRect(0, 0, 1, 1);
      const d = x.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2]];
    };
    const lin = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    const lum = (a) => (a ? 0.2126 * lin(a[0]) + 0.7152 * lin(a[1]) + 0.0722 * lin(a[2]) : -1);
    const LY = window.CVPortal.brand.LAYOUTS.nightdesk;
    const s = getComputedStyle(document.body);
    const v = (n) => s.getPropertyValue(n).trim();
    const head = document.querySelector('header.ip-head') || document.querySelector('.pt-head') || document.querySelector('header');
    // the mast's ground: the first opaque background from the header up
    let mast = null;
    for (let e = head; e && !mast; e = e.parentElement) {
      const b = rgb(getComputedStyle(e).backgroundColor);
      x.clearRect(0, 0, 1, 1);
      x.fillStyle = 'rgba(0,0,0,0)';
      x.fillStyle = getComputedStyle(e).backgroundColor;
      x.fillRect(0, 0, 1, 1);
      if (x.getImageData(0, 0, 1, 1).data[3] > 242) mast = b;
    }
    return {
      key: v('--lay-key').replace(/['"]/g, ''),
      bg: v('--lay-bg'),
      bgRgb: rgb(v('--lay-bg')),
      own: rgb(LY.ground),
      alt: rgb(LY.alt.ground),
      body: rgb(s.backgroundColor),
      bodyLum: lum(rgb(s.backgroundColor)),
      mast: mast ? mast.join(',') : '(none)',
      mastLum: mast ? lum(mast) : -1,
      hasHead: !!head
    };
  });
/** Every text node not over a photo: its colour against its effective ground (LAYOUTS19 contrast's measure). */
const textGrounds = (fr) =>
  ev(fr, () => {
    const out = [];
    const pics = Array.from(document.querySelectorAll('[data-slot] img, .auth-art img, .auth-art')).map((i) => i.getBoundingClientRect());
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
      if (!el || el.closest('script, style, #demo, .sr-only, [aria-hidden="true"], dialog:not([open])')) continue;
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
const ratio = (a, b) => {
  try {
    return X.contrast(a, b);
  } catch (e) {
    return 0;
  }
};
const lowText = async (fr) => {
  const tg = await textGrounds(fr);
  const low = tg.map((x) => Object.assign(x, { ratio: Math.round(ratio(x.color, x.ground) * 100) / 100 })).filter((x) => x.ratio < x.need);
  return { n: tg.length, low };
};
const groundOk = (g, appearance) => {
  const want = appearance === 'dark' ? g.own : g.alt;
  const same = !!g.bgRgb && !!want && g.bgRgb.join(',') === want.join(',');
  const lumOk = appearance === 'dark' ? g.bodyLum >= 0 && g.bodyLum < 0.05 : g.bodyLum > 0.5;
  return { ok: g.key === KEY && same && lumOk, want: want ? want.join(',') : '' };
};

/** Home's signature: the ring, the panels, the rail, the ledger (in the page). */
const homeSig = (fr) =>
  ev(fr, () => {
    const NS = window.CVPortal;
    const K = NS.portalKit && NS.portalKit.homeParts;
    const dec = (s) => {
      const t = document.createElement('textarea');
      t.innerHTML = String(s == null ? '' : s);
      return t.value.replace(/\s+/g, ' ').trim();
    };
    const m = K && NS.layout ? NS.layout.model(K.vm(), K.viewer()) : null;
    const box = (e) => (e ? e.getBoundingClientRect() : null);
    const home = document.querySelector('.ip-home');
    const desk = document.querySelector('.ip-home .nd-desk');
    const mainCol = document.querySelector('.ip-home .nd-main');
    const rail = document.querySelector('.ip-home .nd-rail');
    const top = document.querySelector('.ip-home .nd-top');
    const ring = document.querySelector('.ip-home .nd-ring');
    const out = { model: !!m, desk: !!desk, layout: home ? home.getAttribute('data-layout') : '' };
    if (!m || !ring) return Object.assign(out, { ring: false });
    // the ring
    const label = ring.getAttribute('aria-label') || '';
    out.ring = true;
    out.role = ring.getAttribute('role');
    out.label = label;
    out.wantLabel = dec(m.allocation.label);
    out.labelHas = m.investments.every((i) => label.indexOf(dec(i.name)) >= 0 && label.indexOf(dec(i.value)) >= 0);
    const valueFig = m.figures.find((f) => f.key === 'value');
    out.disc = (ring.innerText || '').replace(/\s+/g, ' ').trim();
    out.wantDisc = `Current value ${valueFig ? dec(valueFig.value) : ''}`.trim();
    out.shares = m.allocation.items.map((x) => x.share);
    const cs = getComputedStyle(ring);
    out.bgImage = cs.backgroundImage;
    // the gap colour: the panel's ground (--lay-surface)
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    const rgb = (v) => {
      cx.clearRect(0, 0, 1, 1);
      cx.fillStyle = '#000';
      cx.fillStyle = v;
      cx.fillRect(0, 0, 1, 1);
      const d = cx.getImageData(0, 0, 1, 1).data;
      return `${d[0]},${d[1]},${d[2]}`;
    };
    out.gap = rgb(getComputedStyle(document.body).getPropertyValue('--lay-surface').trim());
    const stops = [];
    const re = /(rgba?\([^)]*\)|oklch\([^)]*\)|color\([^)]*\)|#[0-9a-f]{3,8})\s+(-?[\d.]+)(deg|turn|%)(?:\s+(-?[\d.]+)(deg|turn|%))?/gi;
    let mm;
    const deg = (v, u) => (u === 'turn' ? v * 360 : u === '%' ? v * 3.6 : v);
    while ((mm = re.exec(out.bgImage))) {
      const c = rgb(mm[1]);
      stops.push({ c, a: deg(parseFloat(mm[2]), mm[3]) });
      if (mm[4] !== undefined) stops.push({ c, a: deg(parseFloat(mm[4]), mm[5]) });
    }
    // segments: runs of a colour other than the gap's, each [start, end]
    const segs = [];
    stops.forEach((s) => {
      if (s.c === out.gap) return;
      const last = segs[segs.length - 1];
      if (last && last.c === s.c && Math.abs(last.end - s.a) < 0.001) last.end = s.a;
      else if (last && last.c === s.c && last.open) last.end = s.a;
      else segs.push({ c: s.c, start: s.a, end: s.a, open: true });
    });
    segs.forEach((s) => delete s.open);
    out.segs = segs;
    const g = segs.length > 1 ? segs[0].start * 2 : 0;
    out.gapDeg = g;
    out.colours = segs.map((s) => s.c);
    // the ledger's keys: each row's key colour (th::before) equals its segment's colour
    const rows = Array.from(document.querySelectorAll('.ip-home [data-part="table"] tbody tr'));
    out.keys = rows.map((tr) => {
      const th = tr.querySelector('th[scope="row"]');
      return th ? rgb(getComputedStyle(th, '::before').backgroundColor) : '';
    });
    // the ledger's figures
    const nums = Array.from(document.querySelectorAll('.ip-home [data-part="table"] td.num')).filter((td) => td.getBoundingClientRect().width > 0);
    out.numsRight = nums.filter((td) => !/right|end/.test(getComputedStyle(td).textAlign)).map((td) => td.textContent.trim());
    out.numsTab = nums.filter((td) => getComputedStyle(td).fontVariantNumeric.indexOf('tabular-nums') < 0).map((td) => td.textContent.trim());
    out.nNums = nums.length;
    // the top panel and the rail
    const tb = box(top);
    const rb = box(ring);
    const h1 = top ? top.querySelector('h1') : null;
    const acct = top ? top.querySelector('.hm-head p') : null;
    const total = top ? top.querySelector('.nd-total, .pf-foot strong') : null;
    out.top = !!top;
    out.topHas = { h1: !!h1, account: !!acct, total: !!total };
    out.totalPx = total ? parseFloat(getComputedStyle(total).fontSize) : 0;
    out.ringBox = rb ? { x: rb.left, y: rb.top, w: rb.width, h: rb.height } : null;
    out.h1Box = h1 ? (({ left, top: t, width, height }) => ({ x: left, y: t, w: width, h: height }))(box(h1)) : null;
    out.ringInTop = !!(tb && rb && rb.left >= tb.left - 1 && rb.right <= tb.right + 1 && rb.top >= tb.top - 1 && rb.bottom <= tb.bottom + 1);
    const mb = box(mainCol);
    const rl = box(rail);
    out.main = mb ? { x: mb.left, r: mb.right, y: mb.top, w: mb.width } : null;
    out.rail = rl ? { x: rl.left, r: rl.right, y: rl.top, w: rl.width } : null;
    const figs = Array.from(document.querySelectorAll('.ip-home [data-part="figures"] .kpis > div')).map((d) => d.getBoundingClientRect());
    out.figRows = new Set(figs.map((r) => Math.round(r.top))).size;
    out.figCols = new Set(figs.map((r) => Math.round(r.left))).size;
    out.cover = document.querySelectorAll('main [data-slot="home-cover"]').length;
    out.coverInRail = !!(rail && rail.querySelector('[data-slot="home-cover"]'));
    return out;
  });

/** The ring's segments against the model's shares: [{ i, want, got }] where |got - want| > 1 degree, and the count check. */
function ringFails(s) {
  const fails = [];
  const shares = s.shares.filter((x) => x > 0);
  if (s.segs.length !== shares.length) fails.push(`${s.segs.length} segments for ${shares.length} investments with a value`);
  else
    shares.forEach((sh, i) => {
      const want = sh * 360;
      const got = s.segs[i].end - s.segs[i].start + s.gapDeg;
      if (Math.abs(got - want) > 1) fails.push(`segment ${i + 1}: ${got.toFixed(2)} deg, share ${want.toFixed(2)} deg`);
    });
  if (shares.length > 1 && !(s.gapDeg > 0)) fails.push('no gap in the ground colour between segments');
  return fails;
}

/* ---------- parts ---------- */
const parts = {
  async home({ check, S }) {
    const dir = OUT();
    for (const f of ['p-desk.png', 'p-phone.png']) {
      const src = path.join(Z.MOCK, 'shots', f);
      if (fs.existsSync(src)) fs.copyFileSync(src, path.join(dir, f));
    }
    for (const size of ['desktop', 'phone']) {
      for (const appearance of ['dark', 'light']) {
        const label = `home ${W(size)} ${appearance}`;
        const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, appearance, photos: 'mock' });
        try {
          if (appearance === 'dark') await Y.shot(A.page, dir, `home-${size}`);
          else await Y.shot(A.page, dir, `home-${size}-light`);
          const g = await grounds(fr);
          const go = groundOk(g, appearance);
          check(`${label}: the layout's ground (--lay-key ${g.key || 'unset'}, --lay-bg ${g.bgRgb ? g.bgRgb.join(',') : '?'} wanted ${go.want}, body luminance ${g.bodyLum.toFixed(3)})`, go.ok, g);
          check(`${label}: the mast bar dark (${g.mast}, luminance ${g.mastLum.toFixed(3)} < 0.06)`, g.mastLum >= 0 && g.mastLum < 0.06, g);
          const t = await lowText(fr);
          check(`${label}: every text node >= 4.5:1 on its ground (${t.n} measured, ${t.low.length} under: ${t.low.slice(0, 2).map((x) => `"${x.text}" ${x.ratio}:1`).join(', ') || 'none'})`, t.n > 0 && t.low.length === 0, t.low.slice(0, 5));
          const s = await homeSig(fr);
          check(`${label}: Home drawn by the layout (data-layout ${s.layout || '?'}, .nd-desk ${s.desk})`, s.layout === KEY && s.desk, { layout: s.layout, desk: s.desk });
          check(`${label}: the value ring is role=img with the model's allocation label (${s.ring ? `"${String(s.label).slice(0, 70)}..."` : 'no ring'})`, !!s.ring && s.role === 'img' && s.label === s.wantLabel && s.labelHas, s.ring ? { label: s.label, want: s.wantLabel } : s);
          if (s.ring) {
            const rf = ringFails(s);
            check(`${label}: the ring's segments match the investments' shares within 1 degree, gaps in the panel's ground (${rf.length ? rf.join('; ') : `${s.segs.length} segments, gap ${s.gapDeg.toFixed(2)} deg`})`, rf.length === 0, { segs: s.segs, shares: s.shares, gap: s.gap, bg: s.bgImage.slice(0, 300) });
            check(`${label}: the ring's disc reads "${s.wantDisc}" (${s.disc})`, s.disc === s.wantDisc, s.disc);
            const keyed = s.keys.length > 0 && s.keys.every((k, i) => k && s.colours[i] && k === s.colours[i]);
            check(`${label}: each ledger row keyed by its segment's colour (${s.keys.join(' | ')})`, keyed, { keys: s.keys, colours: s.colours });
            check(`${label}: the top panel holds the ring, the account title, the account line and the total (${JSON.stringify(s.topHas)}, ring inside ${s.ringInTop})`, s.top && s.topHas.h1 && s.topHas.account && s.topHas.total && s.ringInTop, s.topHas);
            check(`${label}: the ledger's ${s.nNums} figure cells right-aligned with tabular figures (${s.numsRight.length} not right, ${s.numsTab.length} not tabular)`, s.nNums > 0 && !s.numsRight.length && !s.numsTab.length, { right: s.numsRight.slice(0, 3), tab: s.numsTab.slice(0, 3) });
            check(`${label}: the cover photo in the rail (${s.cover} drawn, in the rail ${s.coverInRail})`, s.cover === 1 && s.coverInRail, s);
            if (size === 'desktop') {
              check(`${label}: the total at 56px (${s.totalPx}px)`, Math.abs(s.totalPx - 56) <= 1, s.totalPx);
              check(`${label}: the ring beside the account (ring ${s.ringBox ? Math.round(s.ringBox.w) : 0}px wide, left of the title)`, !!s.ringBox && !!s.h1Box && s.ringBox.x + s.ringBox.w <= s.h1Box.x + 1 && Math.abs(s.ringBox.w - 240) <= 2, { ring: s.ringBox, h1: s.h1Box });
              check(`${label}: the rail 336-368px wide to the right of the main column (${s.rail ? Math.round(s.rail.w) : 0}px)`, !!s.rail && !!s.main && s.rail.w >= 336 && s.rail.w <= 368 && s.rail.x >= s.main.r - 1 && Math.abs(s.rail.y - s.main.y) <= 2, { rail: s.rail, main: s.main });
              check(`${label}: the four figures in one row (${s.figCols} columns, ${s.figRows} rows)`, s.figCols === 4 && s.figRows === 1, s);
            } else {
              check(`${label}: one column: the rail under the main column (${s.rail ? Math.round(s.rail.y) : '?'} below ${s.main ? Math.round(s.main.y) : '?'})`, !!s.rail && !!s.main && s.rail.y > s.main.y && Math.abs(s.rail.x - s.main.x) <= 2, { rail: s.rail, main: s.main });
              check(`${label}: the ring above the account title, centred (ring ${s.ringBox ? Math.round(s.ringBox.y) : '?'}, title ${s.h1Box ? Math.round(s.h1Box.y) : '?'})`, !!s.ringBox && !!s.h1Box && s.ringBox.y + s.ringBox.h <= s.h1Box.y + 1 && Math.abs(s.ringBox.x + s.ringBox.w / 2 - (s.main.x + s.main.w / 2)) <= 4, { ring: s.ringBox, h1: s.h1Box, main: s.main });
              check(`${label}: the figures 2x2 (${s.figCols} columns, ${s.figRows} rows)`, s.figCols === 2 && s.figRows === 2, s);
            }
          }
          const tb = await Z.tabular(fr);
          check(`${label}: tabular figures on every .ip-num and td.num (${tb.length} without)`, tb.length === 0, tb.slice(0, 3));
          const o = await Z.overflow(fr);
          check(`${label}: no sideways scroll (${o})`, o <= 0, o);
          check(`${label}: no script error`, A.errors.length === 0, errs(A));
        } finally {
          await close(A);
        }
      }
    }
    console.log(`NOTE owner pictures: ${dir} (home-desktop.png and home-phone.png beside the mockup's p-desk.png and p-phone.png)`);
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
            const body = await ev(fr, () => document.body.className);
            check(`${label}: body lay lay-${KEY}`, body.split(/\s+/).indexOf(`lay-${KEY}`) >= 0 && body.split(/\s+/).indexOf('lay') >= 0, body);
            const g = await grounds(fr);
            const go = groundOk(g, appearance);
            check(`${label}: the layout's ground (--lay-key ${g.key || 'unset'}, --lay-bg ${g.bgRgb ? g.bgRgb.join(',') : '?'} wanted ${go.want})`, go.ok, g);
            check(`${label}: the mast bar dark (${g.mast}, luminance ${g.mastLum.toFixed(3)})`, g.hasHead && g.mastLum >= 0 && g.mastLum < 0.06, g);
            const face = await ev(fr, () => {
              const NS = window.CVPortal;
              const t = (NS.state && NS.state.ws && NS.state.ws.tenant) || {};
              const want = NS.brand.fontOf(t).display.split(',')[0].replace(/['"]/g, '').trim();
              const h = document.querySelector('main h1') || document.querySelector('h1');
              const got = h ? getComputedStyle(h).fontFamily.split(',')[0].replace(/['"]/g, '').trim() : '(no h1)';
              return { want, got, text: h ? h.textContent.trim().slice(0, 40) : '' };
            });
            check(`${label}: the page title "${face.text}" in the layout's display face ${face.want} (${face.got})`, face.got === face.want, face);
            const f = await Y.floors(fr, { current: frame, focus: size !== 'tablet', motion: size === 'desktop' });
            check(`${label}: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
            const t = await lowText(fr);
            check(`${label}: every text node >= 4.5:1 on its ground (${t.n} measured, ${t.low.length} under: ${t.low.slice(0, 2).map((x) => `"${x.text}" ${x.ratio}:1`).join(', ') || 'none'})`, t.low.length === 0, t.low.slice(0, 5));
            const o = await Z.overflow(fr);
            check(`${label}: no sideways scroll (${o})`, o <= 0, o);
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
        const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, appearance: 'dark' });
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
            console.log("NOTE the sample has no investor without positions: the new subscriber's Home is not checked");
            continue;
          }
          await fr.waitForTimeout(600);
          const r = await ev(fr, () => {
            const home = document.querySelector('.ip-home');
            return { layout: home ? home.getAttribute('data-layout') : '', desk: !!document.querySelector('.ip-home .nd-desk'), sub: !!document.querySelector('.ip-home [data-part="newSubscriber"]'), h1: (document.querySelector('.ip-home h1') || {}).textContent || '' };
          });
          check(`new subscriber's Home ${W(size)} (${who}): drawn by the layout with P.newSubscriber (${JSON.stringify(r)})`, r.layout === KEY && r.desk && r.sub, r);
          const t = await lowText(fr);
          check(`new subscriber's Home ${W(size)}: every text node >= 4.5:1 (${t.low.length} under: ${t.low.slice(0, 2).map((x) => `"${x.text}" ${x.ratio}:1`).join(', ') || 'none'})`, t.low.length === 0, t.low.slice(0, 5));
          const o = await Z.overflow(fr);
          check(`new subscriber's Home ${W(size)}: no sideways scroll (${o})`, o <= 0, o);
          check(`new subscriber's Home ${W(size)}: no script error`, A.errors.length === 0, errs(A));
        } finally {
          await close(A);
        }
      }
    }
  },

  async nophoto({ check, S }) {
    const dir = OUT();
    for (const p of ['none', 'broken']) {
      for (const size of ['desktop', 'phone']) {
        const label = `home ${W(size)} photos ${p}`;
        const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, appearance: 'dark', photos: p });
        try {
          await fr.waitForTimeout(600);
          if (p === 'none') await Y.shot(A.page, dir, `home-${size}-nophoto`);
          const r = await ev(fr, () => {
            const main = document.querySelector('main');
            const home = document.querySelector('.ip-home');
            const rail = document.querySelector('.ip-home .nd-rail');
            return {
              layout: home ? home.getAttribute('data-layout') : '',
              desk: !!document.querySelector('.ip-home .nd-desk'),
              rail: !!rail,
              railPic: rail ? rail.querySelectorAll('figure, .nd-pic, [data-slot], img').length : -1,
              slots: main ? main.querySelectorAll('[data-slot]').length : -1,
              nocover: !!home && home.classList.contains('ip-nocover')
            };
          });
          check(`${label}: Home drawn by the layout with its rail (${r.layout || '?'}, .nd-desk ${r.desk}, .nd-rail ${r.rail})`, r.layout === KEY && r.desk && r.rail, r);
          check(`${label}: no [data-slot] in main (${r.slots}) and no photo holder in the rail (${r.railPic})`, r.slots === 0 && r.railPic === 0, r);
          check(`${label}: .ip-home carries ip-nocover (${r.nocover})`, r.nocover, r);
          const empty = await Z.emptyBlocks(fr);
          check(`${label}: no empty block (${empty.length ? empty.slice(0, 3).join(', ') : 'none'})`, empty.length === 0, empty);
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

L.runParts(parts, { name: 'LAYOUT NIGHT DESK', unit: 'parts', flag: '--only', browser: true });
