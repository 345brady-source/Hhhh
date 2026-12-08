// gate: browser
// last "LAYOUT CINEMATIC: PASS (parts run: 3)"
// LAYOUT CINEMATIC (plan 19-33; 19-26 Layout rules L4-L9; mockup i, approved 2026-12-08): the Cinematic layout's own signature,
// measured on the page. Every screen is opened by layoutlib19.open with layout 'cinematic' (diy.html in the sandboxed frame,
// Kestrel Bay as Davis Family Trust, clock 2026-12-07).
// Parts:
//   home     photos 'mock', 1280 and 390: at 1280 the cover is at least 98% of the viewport high and the mast's lockup sits on it;
//            the total (the first figure of the total part) is at least 96px at 1280 and 56px at 390, in the display family;
//            each investment chapter (.ip-inv with its photo) is the full content width, at least 70% of the viewport high at
//            1280, its onyx panel (the chapter's ::before) no wider than 34rem; the statement's four figures share one row at
//            1280 and two columns at 390; shots home-desktop.png and home-phone.png beside the mockup's i-desk.png, i-phone.png
//   pages    photos 'mock': every L9 screen at 1280, 1024 and 390, light and dark: body.lay-cinematic; the mast: on the investor
//            frame screens other than Home the header is sticky on a filled ground (--lay-mast-bg); the page title (the first
//            h1 in main, or the flow's first heading) in the layout's display family; lib19.floors empty; every text node not
//            over a photo >= 4.5:1 (3:1 at 24px and larger) on its ground; no sideways scroll. A new subscriber's Home (an
//            investor of the sample with no positions; NOTE and skip when there is none) draws the new subscriber's part in the
//            layout (title in the display family, floors empty)
//   nophoto  photos 'none' and 'broken', 1280 and 390: .ip-home.ip-nocover; the opening (the child of .ip-home holding the h1)
//            on the layout's dark ground, holding the investor's name, the account title, the account line and the total, its
//            height set by its content (under 70% of the viewport); every chapter ip-nopic on the dark ground with no
//            min-height and no height beyond its own content (2px at most, padding past 4rem a side counted; 19-33 round 3, replacing 'under 60% of the viewport'); layoutlib19.emptyBlocks empty; no [data-slot] in main
//   NODE_PATH=$(npm root -g) node layout-cinematic.js [--only home,pages,nophoto] [--screens s1,s2] (pages only)
// Chromium with the iPhone 13 profile stands in for WebKit on the phone.
// The last line is "LAYOUT CINEMATIC: PASS (parts run: N)" or "LAYOUT CINEMATIC: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const Z = require('./layoutlib19.js');

const Y = Z.Y;
const X = Z.X;
const L = X.L;
const KEY = 'cinematic';

const argv = process.argv.slice(2);
const arg = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] || '' : '');
const list = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const FRAME_SCREENS = ['home', 'investments', 'investment', 'subscribe', 'distributions', 'documents', 'updates', 'messages', 'account', 'custom-page'];
const FLOW_SCREENS = ['signin', 'signin-code', 'reset', 'accept', 'invite', 'coinvestor', 'activation', 'join', 'esign', 'dataroom', 'taxdoc'];
const L9 = FRAME_SCREENS.concat(FLOW_SCREENS);
const SCREENS = list(arg('--screens')).length ? list(arg('--screens')) : L9;
const OUT = () => {
  const d = path.join(L.OUT, 'layout-cinematic');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([[/^.*\.png$/, 'The Cinematic layout (plan 19-33): screen, width and appearance in the name (this tree)']]);

if (Z.KEYS.indexOf(KEY) < 0) {
  console.log(`FAIL this tree's LAYOUTS has no ${KEY}`);
  console.log('LAYOUT CINEMATIC: FAIL (parts run: 0) - arguments');
  process.exit(1);
}
const badS = SCREENS.filter((s) => L9.indexOf(s) < 0);
if (badS.length) {
  console.log(`FAIL unknown screen: ${badS.join(', ')} (L9: ${L9.join(', ')})`);
  console.log('LAYOUT CINEMATIC: FAIL (parts run: 0) - arguments');
  process.exit(1);
}
console.log('NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner\'s iPhone check covers Safari');

const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const close = (A) => A.context.close().catch(() => {});
const errs = (A) => A.errors.slice(0, 3);
const W = (size) => (size === 'desktop' ? 1280 : size === 'tablet' ? 1024 : 390);

/** The first family of the layout's display face (--font-display on body) and of an element's computed font. */
const faces = (fr, sel) =>
  ev(fr, (sel) => {
    const first = (v) => String(v || '').split(',')[0].replace(/['"]/g, '').trim();
    const el = typeof sel === 'string' ? document.querySelector(sel) : null;
    return { display: first(getComputedStyle(document.body).getPropertyValue('--font-display')), el: el ? first(getComputedStyle(el).fontFamily) : '', found: !!el };
  }, sel);

/** Every text node not over a photo: its colour against its effective ground (as LAYOUTS19 'contrast' measures it). */
const textGrounds = (fr) =>
  ev(fr, () => {
    const out = [];
    const pics = Array.from(document.querySelectorAll('[data-slot] img, .auth-art img, .si-art img')).map((i) => i.getBoundingClientRect());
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
      if (!el || el.closest('script, style, #demo, .sr-only, .vh, [aria-hidden="true"]')) continue;
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.right < 0) continue;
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

/** The Home's measured signature: cover, lockup, total, chapters, statement. */
const homeSig = (fr) =>
  ev(fr, () => {
    const box = (e) => (e ? e.getBoundingClientRect() : null);
    const first = (v) => String(v || '').split(',')[0].replace(/['"]/g, '').trim();
    const home = document.querySelector('.ip-home');
    const cover = document.querySelector('.ip-home [data-slot="home-cover"]');
    const logo = document.querySelector('.ip-head .ip-logo');
    const total = document.querySelector('.ip-home [data-part="total"] strong, .ip-home [data-part="total"] .ip-num');
    const cw = document.documentElement.clientWidth;
    const chapters = Array.from(document.querySelectorAll('.ip-home .ip-inv')).map((c) => {
      const r = box(c);
      const pic = c.querySelector('[data-slot="investment"]');
      const before = getComputedStyle(c, '::before');
      return { w: r.width, h: r.height, left: r.left, pic: !!pic, nopic: c.classList.contains('ip-nopic'), panelW: parseFloat(before.width) || 0, panel: before.content && before.content !== 'none' && before.display !== 'none' };
    });
    const figs = Array.from(document.querySelectorAll('.ip-home [data-part="figures"] .kpis > div')).map((d) => {
      const r = box(d);
      return { top: Math.round(r.top + scrollY), left: Math.round(r.left) };
    });
    const cr = box(cover);
    const lr = box(logo);
    const ts = total ? getComputedStyle(total) : null;
    return {
      home: !!home,
      vh: innerHeight,
      cw,
      cover: cr ? { top: cr.top + scrollY, h: cr.height, w: cr.width, left: cr.left } : null,
      logo: lr ? { top: lr.top + scrollY, bottom: lr.bottom + scrollY, left: lr.left, right: lr.right } : null,
      total: ts ? { size: parseFloat(ts.fontSize), face: first(ts.fontFamily), text: total.textContent.trim() } : null,
      display: first(getComputedStyle(document.body).getPropertyValue('--font-display')),
      chapters,
      figs,
      rem: parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
    };
  });

/* ---------- parts ---------- */
const parts = {
  async home({ check, S }) {
    for (const size of ['desktop', 'phone']) {
      const w = W(size);
      const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, photos: 'mock' });
      try {
        await ev(fr, () => window.scrollTo(0, 0));
        await fr.waitForTimeout(200);
        await A.page.screenshot({ path: path.join(OUT(), `home-${size}.png`) });
        await A.page.screenshot({ path: path.join(OUT(), `home-${size}-full.png`), fullPage: true });
        const g = await homeSig(fr);
        check(`${w}: Home drawn by the layout (.ip-home[data-layout=${KEY}])`, g.home && (await ev(fr, (k) => !!document.querySelector(`.ip-home[data-layout="${k}"]`), KEY)), g.home);
        if (size === 'desktop') {
          check(`${w}: the cover fills the first screen (${g.cover ? Math.round(g.cover.h) : 0}px of ${g.vh}, at least 98%, from the top)`, !!g.cover && g.cover.h >= 0.98 * g.vh && g.cover.top <= 1, g.cover);
          const on = !!g.cover && !!g.logo && g.logo.top >= g.cover.top - 1 && g.logo.bottom <= g.cover.top + g.cover.h;
          check(`${w}: the mast's lockup sits on the cover`, on, { cover: g.cover, logo: g.logo });
        }
        const min = size === 'desktop' ? 96 : 56;
        check(`${w}: the total ${g.total ? g.total.text : '(none)'} is ${g.total ? g.total.size : 0}px (at least ${min}) in the display family ${g.display} (${g.total ? g.total.face : '-'})`, !!g.total && g.total.size >= min && !!g.display && g.total.face === g.display, g.total);
        const withPic = g.chapters.filter((c) => c.pic);
        check(`${w}: every investment drawn as a chapter with its photo (${withPic.length} of ${g.chapters.length})`, g.chapters.length > 0 && withPic.length === g.chapters.length, g.chapters);
        if (size === 'desktop') {
          const bad = withPic.filter((c) => c.w < g.cw - 1 || c.h < 0.7 * g.vh || !c.panel || c.panelW > 34 * g.rem + 0.5);
          check(`${w}: each chapter the full content width (${g.cw}px), at least 70% of the viewport high, its onyx panel at most 34rem (${withPic.map((c) => `${Math.round(c.w)}x${Math.round(c.h)} panel ${Math.round(c.panelW)}`).join(', ')})`, withPic.length > 0 && bad.length === 0, bad);
        } else {
          const bad = withPic.filter((c) => c.w < g.cw - 1);
          check(`${w}: each chapter the full width, its photo above its panel (${withPic.map((c) => `${Math.round(c.w)}x${Math.round(c.h)}`).join(', ')})`, withPic.length > 0 && bad.length === 0, bad);
        }
        const tops = Array.from(new Set(g.figs.map((f) => f.top)));
        const lefts = Array.from(new Set(g.figs.map((f) => f.left)));
        if (size === 'desktop') check(`${w}: the statement's four figures in one row (${g.figs.length} figures, ${tops.length} row)`, g.figs.length === 4 && tops.length === 1, g.figs);
        else check(`${w}: the statement's four figures in two columns (${lefts.length} columns, ${tops.length} rows)`, g.figs.length === 4 && lefts.length === 2 && tops.length === 2, g.figs);
        check(`${w}: no script error`, A.errors.length === 0, errs(A));
      } finally {
        await close(A);
      }
    }
    const mock = path.join(Z.MOCK, 'shots');
    console.log(`NOTE shots: ${path.join(OUT(), 'home-desktop.png')} beside ${path.join(mock, 'i-desk.png')}; ${path.join(OUT(), 'home-phone.png')} beside ${path.join(mock, 'i-phone.png')}`);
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
            const body = await ev(fr, () => document.body.className.split(/\s+/));
            check(`${label}: body lay lay-${KEY}`, body.indexOf(`lay-${KEY}`) >= 0 && body.indexOf('lay') >= 0, body.join(' '));
            if (frame && screen !== 'home') {
              const m = await ev(fr, () => {
                const h = document.querySelector('.ip-head');
                if (!h) return null;
                const s = getComputedStyle(h);
                const probe = document.createElement('i');
                probe.style.color = getComputedStyle(document.body).getPropertyValue('--lay-mast-bg');
                document.body.appendChild(probe);
                const want = getComputedStyle(probe).color;
                probe.remove();
                return { position: s.position, bg: s.backgroundColor, want };
              });
              check(`${label}: the mast sticky on --lay-mast-bg (${m ? `${m.position}, ${m.bg} vs ${m.want}` : 'no header'})`, !!m && m.position === 'sticky' && m.bg === m.want, m);
            }
            const sel = frame ? 'main h1' : 'main h1, .pt-auth h1, .pt-auth h2, main h2';
            const f = await faces(fr, sel);
            check(`${label}: the page title in the display family ${f.display} (${f.found ? f.el : 'no title'})`, f.found && !!f.display && f.el === f.display, f);
            const fl = await Y.floors(fr, { current: frame, focus: size !== 'tablet', motion: size === 'desktop' });
            check(`${label}: floors (${fl.length ? fl.slice(0, 3).join(' | ') : 'none failed'})`, fl.length === 0, fl);
            const tg = await textGrounds(fr);
            const low = tg.map((x) => Object.assign(x, { ratio: Math.round(ratio(x.color, x.ground) * 100) / 100 })).filter((x) => x.ratio < x.need);
            check(`${label}: every text node not over a photo meets its floor (${tg.length} measured, ${low.length} under: ${low.slice(0, 2).map((x) => `"${x.text}" ${x.ratio}:1`).join(', ') || 'none'})`, low.length === 0, low.slice(0, 5));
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
        const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size });
        try {
          const who = await ev(fr, () => {
            const NS = window.CVPortal;
            const inv = NS.state.ws.investors.find((i) => !i.positions || !i.positions.length);
            if (!inv) return '';
            NS.state.viewer = inv.id;
            NS.app.render();
            return inv.title;
          });
          if (!who) {
            console.log('NOTE the sample has no investor without positions: the new subscriber\'s Home not measured');
            break;
          }
          await Z.settle(fr, A, size);
          await A.page.screenshot({ path: path.join(OUT(), `home-new-${size}.png`), fullPage: true });
          const g = await ev(fr, (k) => ({ home: !!document.querySelector(`.ip-home[data-layout="${k}"]`), part: !!document.querySelector('.ip-home [data-part="newSubscriber"], .ip-home [data-part="offerings"]') }), KEY);
          check(`new subscriber ${who} ${W(size)}: Home drawn in the layout with the new subscriber's part`, g.home && g.part, g);
          const f = await faces(fr, 'main h1');
          check(`new subscriber ${W(size)}: the title in the display family (${f.el})`, f.found && f.el === f.display, f);
          const fl = await Y.floors(fr, { current: true, focus: size === 'desktop', motion: false });
          check(`new subscriber ${W(size)}: floors (${fl.length ? fl.slice(0, 3).join(' | ') : 'none failed'})`, fl.length === 0, fl);
          check(`new subscriber ${W(size)}: no sideways scroll`, (await Z.overflow(fr)) <= 0);
          check(`new subscriber ${W(size)}: no script error`, A.errors.length === 0, errs(A));
        } finally {
          await close(A);
        }
      }
    }
  },

  async nophoto({ check, S }) {
    for (const photos of ['none', 'broken']) {
      for (const size of ['desktop', 'phone']) {
        const label = `${photos} ${W(size)}`;
        const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, photos });
        try {
          await A.page.screenshot({ path: path.join(OUT(), `home-nophoto-${photos}-${size}.png`), fullPage: true });
          const g = await ev(fr, () => {
            const home = document.querySelector('.ip-home');
            const h1 = home ? home.querySelector('h1') : null;
            let open = h1;
            while (open && open.parentElement && open.parentElement !== home) open = open.parentElement;
            const probe = document.createElement('i');
            probe.style.color = getComputedStyle(document.body).getPropertyValue('--lay-dark');
            document.body.appendChild(probe);
            const dark = getComputedStyle(probe).color;
            probe.remove();
            const r = open ? open.getBoundingClientRect() : null;
            const t = open ? open.innerText : '';
            const NS = window.CVPortal;
            const K = NS.portalKit.homeParts;
            const m = NS.layout.model(K.vm(), K.viewer());
            const dec = (s) => {
              const x = document.createElement('textarea');
              x.innerHTML = String(s || '').replace(/<[^>]+>/g, '');
              return x.value.trim();
            };
            const want = [m.hello, m.title, m.account, m.total ? m.total.value : ''].map(dec).filter(Boolean);
            // the void: the chapter's height beyond what its own content, padding and border take (a min-height would leave one)
            const chapters = Array.from(document.querySelectorAll('.ip-home .ip-inv')).map((c) => {
              const s = getComputedStyle(c);
              const kids = Array.from(c.children).filter((k) => getComputedStyle(k).position !== 'absolute' && getComputedStyle(k).display !== 'none');
              const top = kids.length ? Math.min(...kids.map((k) => k.getBoundingClientRect().top - parseFloat(getComputedStyle(k).marginTop))) : 0;
              const bottom = kids.length ? Math.max(...kids.map((k) => k.getBoundingClientRect().bottom + parseFloat(getComputedStyle(k).marginBottom))) : 0;
              const box = c.getBoundingClientRect();
              const inner = box.height - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom) - parseFloat(s.borderTopWidth) - parseFloat(s.borderBottomWidth);
              const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
              // padding is the panel's own inset; past 4rem a side it is a void too
              const padVoid = Math.max(0, parseFloat(s.paddingTop) - 4 * rem) + Math.max(0, parseFloat(s.paddingBottom) - 4 * rem);
              return { nopic: c.classList.contains('ip-nopic'), h: box.height, void: Math.round(inner - (bottom - top) + padVoid), minH: s.minHeight, bg: s.backgroundColor };
            });
            return {
              nocover: !!home && home.classList.contains('ip-nocover'),
              bg: open ? getComputedStyle(open).backgroundColor : '',
              dark,
              h: r ? r.height : 0,
              vh: innerHeight,
              missing: want.filter((x) => t.indexOf(x) < 0),
              chapters,
              slots: document.querySelectorAll('main [data-slot]').length
            };
          });
          check(`${label}: .ip-home carries ip-nocover`, g.nocover, g.nocover);
          check(`${label}: the opening on the layout's dark ground (${g.bg} vs ${g.dark})`, !!g.bg && g.bg === g.dark, { bg: g.bg, dark: g.dark });
          check(`${label}: the opening holds the name, the account title, the account line and the total (missing: ${g.missing.join(', ') || 'none'})`, g.missing.length === 0, g.missing);
          check(`${label}: the opening's height set by its content (${Math.round(g.h)}px, under 70% of ${g.vh})`, g.h > 0 && g.h < 0.7 * g.vh, g.h);
          const badC = g.chapters.filter((c) => !c.nopic || c.bg !== g.dark || !/^(0px|auto)$/.test(c.minH) || c.void > 2);
          check(`${label}: every chapter its dark panel, as high as its content (heights ${g.chapters.map((c) => Math.round(c.h)).join(', ')}; void beyond content ${g.chapters.map((c) => c.void).join(', ')}px)`, g.chapters.length > 0 && badC.length === 0, badC);
          const eb = await Z.emptyBlocks(fr);
          check(`${label}: no empty block (${eb.slice(0, 2).join(', ') || 'none'})`, eb.length === 0, eb);
          check(`${label}: no [data-slot] in main (${g.slots})`, g.slots === 0, g.slots);
          check(`${label}: no sideways scroll`, (await Z.overflow(fr)) <= 0);
          check(`${label}: no script error`, A.errors.length === 0, errs(A));
        } finally {
          await close(A);
        }
      }
    }
  }
};

L.runParts(parts, { name: 'LAYOUT CINEMATIC', unit: 'parts', flag: '--only', browser: true });
