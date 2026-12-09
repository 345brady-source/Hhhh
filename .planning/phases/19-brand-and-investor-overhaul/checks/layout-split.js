// gate: browser
// last "LAYOUT SPLIT SCREEN: PASS (parts run: 3)"
// LAYOUT SPLIT SCREEN (plan 19-36; 19-26 Layout rules L2, L4, L6, L8, L9; BR-02, BR-03, BR-04, BR-11, BR-18, BR-24, BR-25, BR-01):
// the signature of the Split Screen layout (mockup l, approved 2026-12-08) measured on the built portal. Every screen is
// opened by layoutlib19.open with layout 'split': diy.html in the sandboxed frame that refuses every connection, Kestrel Bay
// as Davis Family Trust, clock 2026-12-07.
// Parts:
//   home     photos 'mock', 1280x800 and 390x844. At 1280: the cover ([data-slot="home-cover"]) is a column 40-44% of the
//            window wide, from the window's top to its bottom, at its left edge, and after scrolling the page 1500px it has not
//            moved (the page did scroll); the account heading sits right of it; the total (the model's total value) is set in
//            the layout's display family at 80px or more. At 390: the cover is a band 40-48% of the window high, as wide as the
//            window, above the account heading; the total at 56px or more. A shot pair is saved beside the mockup's:
//            <OUT>/layout-split/home-desktop.png (compare MOCK/shots/l-desk.png) and home-phone.png (MOCK/shots/l-phone.png),
//            each with its -full picture.
//   pages    photos 'mock': every L9 screen at 1280, 1024 and 390, light and dark: body carries lay lay-split; the mast (the
//            investor frame's header.ip-head, the sign-in and flow pages' .pt-head) is there with no filled surface of its own
//            (its ground is the page's) and a rule under it; the page title (main's first h1, else its first h2) is set in the
//            layout's display family; lib19.floors empty; every text node 4.5:1 on its ground (3:1 at 24px and larger), photos
//            aside; no sideways scroll. On the investor frame screens other than Home: one centred column at most 48rem wide
//            (the content's box centred in the window, 2px), no [data-slot="home-cover"] and no column left for a photo. On the
//            sign-in screens with a sign-in picture: the picture in the left 38-52% of the window, from top to bottom at 1280
//            and 1024, a band 40-48% of the window high above the form at 390; without one the form is centred. A new
//            subscriber's Home (an investor of the sample with no positions; NOTE and skipped when the sample has none) is
//            drawn by the layout (.ip-home[data-layout="split"]) with P.newSubscriber in it, in one centred column.
//   nophoto  photos 'none' and 'broken', 1280 and 390: Home is one centred column at most 48rem wide (no empty half), with no
//            [data-slot] in main, layoutlib19.emptyBlocks empty and ip-nocover on .ip-home.
//   NODE_PATH=$(npm root -g) node layout-split.js [--only home,pages,nophoto] [--screens s1,s2] [--sizes desktop,tablet,phone]
//     [--appearances light,dark]   (the last three narrow the pages part, for debugging; a narrowed run is never a full proof)
// Chromium with the iPhone 13 profile stands in for WebKit on the phone.
// The last line is "LAYOUT SPLIT SCREEN: PASS (parts run: N)" or "LAYOUT SPLIT SCREEN: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const Z = require('./layoutlib19.js');

const Y = Z.Y;
const X = Z.X;
const L = X.L;
const KEY = 'split';

const argv = process.argv.slice(2);
const arg = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] || '' : '');
const list = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const FRAME_SCREENS = ['home', 'investments', 'investment', 'subscribe', 'distributions', 'documents', 'updates', 'messages', 'account', 'custom-page'];
const SIGNIN_SCREENS = ['signin', 'signin-code', 'reset', 'accept'];
const FLOW_SCREENS = ['invite', 'coinvestor', 'activation', 'join', 'esign', 'dataroom', 'taxdoc'];
const L9 = FRAME_SCREENS.concat(SIGNIN_SCREENS, FLOW_SCREENS);
const SCREENS = list(arg('--screens')).length ? list(arg('--screens')) : L9;
const SIZES = list(arg('--sizes')).length ? list(arg('--sizes')) : ['desktop', 'tablet', 'phone'];
const APPEARANCES = list(arg('--appearances')).length ? list(arg('--appearances')) : ['light', 'dark'];
const WIDTH = { desktop: 1280, tablet: 1024, phone: 390 };
const COLUMN = 48 * 16; // 48rem
const OUT = () => {
  const d = path.join(L.OUT, 'layout-split');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([[/^.*\.png$/, 'Split Screen (plan 19-36 LAYOUT SPLIT SCREEN): the name says screen, width and appearance (this tree)']]);

if (Z.KEYS.indexOf(KEY) < 0) {
  console.log(`FAIL no layout ${KEY} on this tree (LAYOUTS: ${Z.KEYS.join(', ') || 'none'})`);
  console.log('LAYOUT SPLIT SCREEN: FAIL (parts run: 0) - arguments');
  process.exit(1);
}
const badS = SCREENS.filter((s) => L9.indexOf(s) < 0);
if (badS.length) {
  console.log(`FAIL unknown screen: ${badS.join(', ')} (L9: ${L9.join(', ')})`);
  console.log('LAYOUT SPLIT SCREEN: FAIL (parts run: 0) - arguments');
  process.exit(1);
}
console.log('NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner\'s iPhone check covers Safari');
if (SCREENS.length < L9.length || SIZES.length < 3 || APPEARANCES.length < 2) console.log('NOTE the pages part is narrowed by --screens, --sizes or --appearances: not a full proof');

const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const close = (A) => A.context.close().catch(() => {});
const errs = (A) => A.errors.slice(0, 3);
const r1 = (n) => Math.round(n * 10) / 10;

/* ---------- measures in the page ---------- */
/** The display family's first name, as brand.js applies it (--font-display on the body), lower case without quotes. */
const firstFamily = (s) => String(s || '').split(',')[0].replace(/['"]/g, '').trim().toLowerCase();
const displayFamily = (fr) => ev(fr, () => getComputedStyle(document.body).getPropertyValue('--font-display'));

/** The cover's box, the window, the scroll position and the account heading's box. */
const coverBox = (fr) =>
  ev(fr, () => {
    const c = document.querySelector('main [data-slot="home-cover"]');
    const box = (e) => {
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    };
    const h1 = document.querySelector('.ip-home h1');
    return { cover: box(c), h1: box(h1), W: innerWidth, H: innerHeight, y: scrollY };
  });

/** The element showing the model's total value (the innermost element whose text is exactly it), with its type. */
const totalType = (fr) =>
  ev(fr, () => {
    const NS = window.CVPortal;
    const K = NS.portalKit && NS.portalKit.homeParts;
    if (!NS.layout || !K) return { error: 'no NS.layout or NS.portalKit.homeParts' };
    const m = NS.layout.model(K.vm(), K.viewer());
    if (!m.total) return { error: 'the model has no total' };
    const t = document.createElement('textarea');
    t.innerHTML = m.total.value;
    const want = t.value.replace(/\s+/g, ' ').trim();
    const shown = (el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    };
    const all = Array.from(document.querySelectorAll('main *')).filter((el) => shown(el) && (el.textContent || '').replace(/\s+/g, ' ').trim() === want);
    const inner = all.filter((el) => !all.some((o) => o !== el && el.contains(o)));
    if (!inner.length) return { error: `no element shows the total ${want} alone`, want };
    const best = inner.map((el) => ({ size: parseFloat(getComputedStyle(el).fontSize), family: getComputedStyle(el).fontFamily })).sort((a, b) => b.size - a.size)[0];
    return { want, size: best.size, family: best.family };
  });

/** The content column: Home's .ip-home, else the frame's .ip-wrap; its box against the window. */
const columnBox = (fr) =>
  ev(fr, () => {
    const el = document.querySelector('main .ip-home') || document.querySelector('main .ip-wrap') || document.querySelector('main');
    if (!el) return null;
    const r = el.getBoundingClientRect();
    // the content's own box: the union of its visible children (a wrapper's padding is not content)
    const kids = Array.from(el.children).map((c) => c.getBoundingClientRect()).filter((b) => b.width > 0 && b.height > 0);
    const left = kids.length ? Math.min(...kids.map((b) => b.left)) : r.left;
    const right = kids.length ? Math.max(...kids.map((b) => b.right)) : r.right;
    return { left, right, width: right - left, W: innerWidth, el: el.className };
  });
const centred = (c) => !!c && Math.abs(c.left - (c.W - c.right)) <= 2;

/** The mast: the frame's header.ip-head, else the sign-in or flow page's .pt-head; its ground against the page's, and its rule. */
const mastOf = (fr) =>
  ev(fr, () => {
    const head = document.querySelector('header.ip-head') || document.querySelector('.pt-head');
    if (!head) return null;
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const x = cv.getContext('2d', { willReadFrequently: true });
    const px = (v) => {
      x.clearRect(0, 0, 1, 1);
      x.fillStyle = 'rgba(0, 0, 0, 0)';
      x.fillStyle = v;
      x.fillRect(0, 0, 1, 1);
      return Array.from(x.getImageData(0, 0, 1, 1).data);
    };
    const s = getComputedStyle(head);
    const own = px(s.backgroundColor);
    // the page ground under the mast: the nearest opaque ground of its parents
    let e = head.parentElement;
    let ground = null;
    while (e && !ground) {
      const g = px(getComputedStyle(e).backgroundColor);
      if (g[3] > 242) ground = g;
      e = e.parentElement;
    }
    ground = ground || px(getComputedStyle(document.body).backgroundColor);
    const filled = own[3] > 12 && (Math.abs(own[0] - ground[0]) > 3 || Math.abs(own[1] - ground[1]) > 3 || Math.abs(own[2] - ground[2]) > 3);
    // a rule under it: its own bottom border, or the first row's
    const ruled = (el) => {
      const c = getComputedStyle(el);
      return parseFloat(c.borderBottomWidth) >= 1 && c.borderBottomStyle !== 'none';
    };
    return { cls: head.className, filled, own: own.join(','), ground: ground.join(','), rule: ruled(head) || Array.from(head.children).some(ruled) };
  });

/** The page title: main's first visible h1, else its first visible h2 (the flows' and sign-in's main when they have one). */
const titleOf = (fr) =>
  ev(fr, () => {
    const root = document.querySelector('main') || document.querySelector('.pt-auth') || document.body;
    const shown = (el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0 && !el.closest('.sr-only, .vh, dialog:not([open])');
    };
    const el = Array.from(root.querySelectorAll('h1')).find(shown) || Array.from(root.querySelectorAll('h2')).find(shown);
    if (!el) return null;
    return { tag: el.tagName.toLowerCase(), text: el.textContent.trim().slice(0, 40), family: getComputedStyle(el).fontFamily };
  });

/** Every text node not over a photo: its colour against its effective ground (the nearest opaque background). */
const lowContrast = (fr) =>
  ev(fr, () => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    const px = (v, base) => {
      cx.clearRect(0, 0, 1, 1);
      cx.fillStyle = base || 'rgba(0, 0, 0, 0)';
      cx.fillStyle = v;
      cx.fillRect(0, 0, 1, 1);
      return Array.from(cx.getImageData(0, 0, 1, 1).data);
    };
    const pics = Array.from(document.querySelectorAll('[data-slot] img, .auth-art, .auth-art img')).map((i) => i.getBoundingClientRect());
    const over = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const ground = (el) => {
      let e = el;
      while (e) {
        const s = getComputedStyle(e);
        if (s.backgroundImage && s.backgroundImage !== 'none' && !/gradient/.test(s.backgroundImage)) return null;
        const g = px(s.backgroundColor);
        if (g[3] > 242) return g;
        e = e.parentElement;
      }
      return px(getComputedStyle(document.documentElement).backgroundColor, '#fff');
    };
    const lin = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
    const out = [];
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement;
      if (!el || el.closest('script, style, #demo, .sr-only, .vh, [aria-hidden="true"], [hidden]')) continue;
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      if (s.clipPath && s.clipPath !== 'none') continue;
      if (pics.some((p) => over(r, p))) continue;
      const g = ground(el);
      if (!g) continue;
      const c = px(s.color);
      // a translucent text colour lies over its ground
      const a = c[3] / 255;
      const mix = [0, 1, 2].map((i) => c[i] * a + g[i] * (1 - a));
      const L1 = lum(mix);
      const L2 = lum(g);
      const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      const size = parseFloat(s.fontSize);
      const bold = parseInt(s.fontWeight, 10) >= 700;
      const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
      if (ratio + 1e-6 < need) out.push(`"${n.nodeValue.trim().slice(0, 30)}" ${Math.round(ratio * 100) / 100}:1 (rgb ${mix.map(Math.round).join(',')} on ${g.slice(0, 3).join(',')})`);
    }
    return out.filter((x, i, a) => a.indexOf(x) === i);
  });

/** The sign-in picture (.auth-art) and the form's box. */
const signinBoxes = (fr) =>
  ev(fr, () => {
    const box = (e) => {
      if (!e) return null;
      const s = getComputedStyle(e);
      if (s.display === 'none' || s.visibility === 'hidden') return null;
      const r = e.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return null;
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
    };
    const art = document.querySelector('.pt-auth .auth-art');
    const form = document.querySelector('.pt-auth form') || document.querySelector('.pt-auth .auth-card');
    return { art: box(art), form: box(form), W: innerWidth, H: innerHeight };
  });

/* ---------- parts ---------- */
const parts = {
  async home({ check, S }) {
    for (const size of ['desktop', 'phone']) {
      const w = WIDTH[size];
      const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, photos: 'mock' });
      try {
        const impl = await ev(fr, () => {
          const NS = window.CVPortal;
          const r = NS.layout && NS.layout.impl ? NS.layout.impl('split') : null;
          return !!(r && typeof r.home === 'function') && !!document.querySelector('.ip-home[data-layout="split"]');
        });
        check(`${w}: Home is drawn by the Split Screen layout (NS.layout.impl('split').home, .ip-home[data-layout="split"])`, impl, impl);
        await Y.shot(A.page, OUT(), `home-${size}`);
        console.log(`NOTE shot ${path.join(OUT(), `home-${size}.png`)} beside the mockup's ${path.join(Z.MOCK, 'shots', size === 'desktop' ? 'l-desk.png' : 'l-phone.png')}`);
        await ev(fr, () => window.scrollTo(0, 0));
        await fr.waitForTimeout(150);
        const b = await coverBox(fr);
        if (!b.cover) {
          check(`${w}: the cover is drawn`, false, 'no [data-slot="home-cover"] in main');
        } else if (size === 'desktop') {
          const share = b.cover.width / b.W;
          check(`${w}: the cover is a column 40-44% of the window wide (${r1(share * 100)}%)`, share >= 0.4 && share <= 0.44, b.cover);
          check(`${w}: the cover runs the window's full height from its top, at its left edge (top ${r1(b.cover.top)}, height ${r1(b.cover.height)} of ${b.H}, left ${r1(b.cover.left)})`, Math.abs(b.cover.top) <= 1 && Math.abs(b.cover.height - b.H) <= 2 && Math.abs(b.cover.left) <= 1, b.cover);
          check(`${w}: the account heading sits right of the cover (${b.h1 ? r1(b.h1.left) : 'no h1'} >= ${r1(b.cover.right)})`, !!b.h1 && b.h1.left >= b.cover.right - 0.5, b.h1);
          await ev(fr, () => window.scrollTo(0, 1500));
          await fr.waitForTimeout(250);
          const a = await coverBox(fr);
          check(`${w}: after scrolling 1500px the cover has not moved (scrolled ${r1(a.y)}px; top ${a.cover ? r1(a.cover.top) : '-'}, height ${a.cover ? r1(a.cover.height) : '-'})`, a.y >= 300 && !!a.cover && Math.abs(a.cover.top - b.cover.top) <= 1 && Math.abs(a.cover.height - b.cover.height) <= 1, { before: b.cover, after: a.cover, y: a.y });
          await ev(fr, () => window.scrollTo(0, 0));
        } else {
          const share = b.cover.height / b.H;
          check(`${w}: the cover is a band 40-48% of the window high (${r1(share * 100)}%)`, share >= 0.4 && share <= 0.48, b.cover);
          check(`${w}: the band runs the window's width (${r1(b.cover.width)} of ${b.W})`, Math.abs(b.cover.width - b.W) <= 1 && Math.abs(b.cover.left) <= 1, b.cover);
          check(`${w}: the band sits above the account heading (${r1(b.cover.bottom)} <= ${b.h1 ? r1(b.h1.top) : 'no h1'})`, !!b.h1 && b.cover.bottom <= b.h1.top + 0.5, b.h1);
        }
        const fam = firstFamily(await displayFamily(fr));
        const t = await totalType(fr);
        const min = size === 'desktop' ? 80 : 56;
        if (t.error) check(`${w}: the total is drawn`, false, t.error);
        else check(`${w}: the total ${t.want} in the display family ${fam || '(none)'} at ${min}px or more (${firstFamily(t.family)}, ${r1(t.size)}px)`, !!fam && firstFamily(t.family) === fam && t.size >= min, t);
        check(`${w}: no script error`, A.errors.length === 0, errs(A));
      } finally {
        await close(A);
      }
    }
  },

  async pages({ check, S }) {
    for (const screen of SCREENS) {
      const frame = FRAME_SCREENS.indexOf(screen) >= 0;
      const signin = SIGNIN_SCREENS.indexOf(screen) >= 0;
      for (const size of SIZES) {
        for (const appearance of APPEARANCES) {
          const label = `${screen} ${WIDTH[size]} ${appearance}`;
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
            const body = (await ev(fr, () => document.body.className)).split(/\s+/);
            check(`${label}: body lay lay-split`, body.indexOf('lay') >= 0 && body.indexOf('lay-split') >= 0, body.join(' '));
            const mast = await mastOf(fr);
            check(`${label}: the mast is there, unfilled on the page ground, with a rule under it (${mast ? `${mast.filled ? `filled ${mast.own} on ${mast.ground}` : 'unfilled'}, ${mast.rule ? 'ruled' : 'no rule'}` : 'no mast'})`, !!mast && !mast.filled && mast.rule, mast);
            const fam = firstFamily(await displayFamily(fr));
            const title = await titleOf(fr);
            check(`${label}: the page title in the display family ${fam || '(none)'} (${title ? `${title.tag} "${title.text}" ${firstFamily(title.family)}` : 'no title'})`, !!title && !!fam && firstFamily(title.family) === fam, title);
            const f = await Y.floors(fr, { current: frame, focus: size !== 'tablet', motion: size === 'desktop' });
            check(`${label}: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
            const lc = await lowContrast(fr);
            check(`${label}: every text 4.5:1 on its ground, 3:1 at 24px and larger (${lc.length ? lc.slice(0, 3).join(' | ') : 'all'})`, lc.length === 0, lc.slice(0, 6));
            const o = await Z.overflow(fr);
            check(`${label}: no sideways scroll (${o})`, o <= 0, o);
            if (frame && screen !== 'home') {
              const c = await columnBox(fr);
              const cover = await ev(fr, () => !!document.querySelector('main [data-slot="home-cover"]'));
              const pad = await ev(fr, () => {
                const ip = document.querySelector('.ip');
                return ip ? parseFloat(getComputedStyle(ip).paddingLeft) : 0;
              });
              check(`${label}: one centred column at most 48rem, no cover and no photo column (${c ? `${r1(c.width)}px wide, ${r1(c.left)} | ${r1(c.W - c.right)}` : 'no column'}${cover ? ', a cover' : ''}${pad > 1 ? `, ${pad}px left for a photo` : ''})`, !!c && c.width <= COLUMN + 1 && centred(c) && !cover && pad <= 1, c);
            }
            if (signin) {
              const sb = await signinBoxes(fr);
              if (sb.art) {
                if (size !== 'phone') {
                  const share = sb.art.width / sb.W;
                  check(`${label}: the sign-in picture holds the left ${r1(share * 100)}% (38-52%) from top to bottom (top ${r1(sb.art.top)}, height ${r1(sb.art.height)} of ${sb.H})`, share >= 0.38 && share <= 0.52 && Math.abs(sb.art.left) <= 1 && sb.art.top <= 1 && sb.art.height >= sb.H - 2, sb);
                  check(`${label}: the form sits right of the picture`, !!sb.form && sb.form.left >= sb.art.right - 0.5, sb.form);
                } else {
                  const share = sb.art.height / sb.H;
                  check(`${label}: the sign-in picture is a band ${r1(share * 100)}% (40-48%) of the window high above the form`, share >= 0.4 && share <= 0.48 && !!sb.form && sb.art.bottom <= sb.form.top + 0.5, sb);
                }
              } else {
                check(`${label}: without a sign-in picture the form is centred`, !!sb.form && Math.abs(sb.form.left - (sb.W - sb.form.right)) <= 2, sb.form);
              }
            }
            check(`${label}: no script error`, A.errors.length === 0, errs(A));
          } finally {
            await close(A);
          }
        }
      }
    }
    // a new subscriber's Home (an investor of the sample with no positions)
    for (const size of ['desktop', 'phone']) {
      const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, photos: 'mock' });
      try {
        const who = await ev(fr, () => {
          const NS = window.CVPortal;
          const w = NS.state.ws;
          const inv = w.investors.find((i) => !i.positions || !i.positions.length);
          if (!inv) return null;
          NS.state.viewer = inv.id;
          NS.app.render();
          return inv.title;
        });
        if (!who) {
          console.log('NOTE the sample has no investor without positions: the new subscriber\'s Home is not checked');
          continue;
        }
        await fr.waitForTimeout(600);
        await Z.settle(fr, A, size);
        await A.page.screenshot({ path: path.join(OUT(), `home-new-subscriber-${size}.png`) });
        const got = await ev(fr, () => ({ layout: !!document.querySelector('.ip-home[data-layout="split"]'), part: !!document.querySelector('.ip-home [data-part="newSubscriber"]') }));
        check(`new subscriber ${who} ${WIDTH[size]}: Home drawn by the layout with P.newSubscriber in it`, got.layout && got.part, got);
        const c = await columnBox(fr);
        check(`new subscriber ${WIDTH[size]}: one centred column at most 48rem (${c ? `${r1(c.width)}px, ${r1(c.left)} | ${r1(c.W - c.right)}` : 'none'})`, !!c && c.width <= COLUMN + 1 && centred(c), c);
        const f = await Y.floors(fr, { current: true, focus: false, motion: false });
        check(`new subscriber ${WIDTH[size]}: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
        check(`new subscriber ${WIDTH[size]}: no script error`, A.errors.length === 0, errs(A));
      } finally {
        await close(A);
      }
    }
  },

  async nophoto({ check, S }) {
    for (const photos of ['none', 'broken']) {
      for (const size of ['desktop', 'phone']) {
        const label = `${photos} ${WIDTH[size]}`;
        const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, photos });
        try {
          await A.page.screenshot({ path: path.join(OUT(), `home-${photos}-${size}.png`) });
          const impl = await ev(fr, () => !!document.querySelector('.ip-home[data-layout="split"]'));
          check(`${label}: Home is drawn by the Split Screen layout`, impl, impl);
          const slots = await ev(fr, () => Array.from(document.querySelectorAll('main [data-slot]')).map((s) => s.getAttribute('data-slot')));
          check(`${label}: no [data-slot] in main (${slots.join(', ') || 'none'})`, slots.length === 0, slots);
          const eb = await Z.emptyBlocks(fr);
          check(`${label}: no empty block (${eb.slice(0, 3).join(', ') || 'none'})`, eb.length === 0, eb);
          const nc = await ev(fr, () => !!document.querySelector('.ip-home.ip-nocover'));
          check(`${label}: .ip-home carries ip-nocover`, nc, nc);
          const c = await columnBox(fr);
          const pad = await ev(fr, () => {
            const ip = document.querySelector('.ip');
            return ip ? parseFloat(getComputedStyle(ip).paddingLeft) : 0;
          });
          check(`${label}: one centred column at most 48rem with no empty half (${c ? `${r1(c.width)}px, ${r1(c.left)} | ${r1(c.W - c.right)}` : 'none'}${pad > 1 ? `, ${pad}px left for a photo` : ''})`, !!c && c.width <= COLUMN + 1 && centred(c) && pad <= 1, c);
          check(`${label}: no script error`, A.errors.length === 0, errs(A));
        } finally {
          await close(A);
        }
      }
    }
  }
};

L.runParts(parts, { name: 'LAYOUT SPLIT SCREEN', unit: 'parts', flag: '--only', browser: true });
