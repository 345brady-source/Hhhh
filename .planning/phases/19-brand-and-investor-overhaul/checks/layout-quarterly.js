// gate: browser
// last "LAYOUT QUARTERLY: PASS (parts run: 3)"
// LAYOUT QUARTERLY (plan 19-35; 19-26 Layout rules L4-L9): the Quarterly layout's signature, measured. Mockup k (approved
// 2026-12-08): $P19/mockups/layouts/k.html and k.css. Every screen is opened by layoutlib19.open with layout 'quarterly'
// (diy.html in the sandboxed frame that refuses every connection, Kestrel Bay as Davis Family Trust, clock 2026-12-07).
// Parts:
//   home     photos 'mock', 1280 and 390 (the sample's own phone navigation). At 1280: the nameplate's rule is a 3px double border and the lockup is centred
//            within 2px; the lead spread has three columns, the cover at 4:5 (within 1%); the account title 60px and the total
//            76px in the display face, the four figures down the column at 30px; the contents numbers each investment 01, 02 ...
//            (a counter with decimal-leading-zero on each entry's ::before: 48px, display face, --lay-accent) and shows its value, invested, distributions and time to exit; the about
//            text's first letter is a drop cap (float) in the display face and --lay-accent; Latest updates in three columns
//            with each photo 3:2. At 390: the lockup and the header's control (Menu, else Ask me anything) on one row, the double rule under them; every
//            spread one column; the cover 4:3 above the account; figures 2x2; contents numbers 44px wide (the first column); update stories one
//            column. Shots home-desktop.png and home-phone.png saved beside the mockup's k-desk.png and k-phone.png.
//   pages    photos 'mock': every L9 screen at 1280, 1024 and 390, light and dark: body lay-quarterly; the mast's 3px double
//            rule (investor frame and sign-in screens: the lockup centred within 2px at 1280 and 1024); the page title (first
//            h1) in the layout's display family; lib19.floors empty; text contrast 4.5:1 (3:1 at 24px and larger) on its
//            computed ground; no sideways scroll. A new subscriber's Home (an investor of the sample with no positions; NOTE
//            and skip when the sample has none) draws P.newSubscriber in the layout's spread.
//   nophoto  photos 'none' and 'broken', 1280 and 390: no [data-slot] in main, layoutlib19.emptyBlocks empty, .ip-home
//            ip-nocover; at 1280 the lead spread two columns 7fr/5fr (within 2%) and no photo column; an update story without
//            a photo is its text alone (no figure); at 390 one column.
//   NODE_PATH=$(npm root -g) node layout-quarterly.js [--only home,pages,nophoto] [--screens s1,s2] (pages only)
// Chromium with the iPhone 13 profile stands in for WebKit on the phone.
// The last line is "LAYOUT QUARTERLY: PASS (parts run: N)" or "LAYOUT QUARTERLY: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const Z = require('./layoutlib19.js');

const Y = Z.Y;
const X = Z.X;
const L = X.L;
const KEY = 'quarterly';
const argv = process.argv.slice(2);
const arg = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] || '' : '');
const list = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const FRAME_SCREENS = ['home', 'investments', 'investment', 'subscribe', 'distributions', 'documents', 'updates', 'messages', 'account', 'custom-page'];
const SIGNIN_SCREENS = ['signin', 'signin-code', 'reset', 'accept'];
const FLOW_SCREENS = ['invite', 'coinvestor', 'activation', 'join', 'esign', 'dataroom', 'taxdoc'];
const L9 = FRAME_SCREENS.concat(SIGNIN_SCREENS, FLOW_SCREENS);
const SCREENS = list(arg('--screens')).length ? list(arg('--screens')) : L9;
const OUT = () => {
  const d = path.join(L.OUT, 'layout-quarterly');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([[/^.*\.png$/, 'The Quarterly layout (plan 19-35 LAYOUT QUARTERLY): Home beside mockup k, and every investor screen (this tree)']]);
console.log("NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner's iPhone check covers Safari");

const badS = SCREENS.filter((s) => L9.indexOf(s) < 0);
if (badS.length) {
  console.log(`FAIL unknown screen: ${badS.join(', ')} (L9: ${L9.join(', ')})`);
  console.log('LAYOUT QUARTERLY: FAIL (parts run: 0) - arguments');
  process.exit(1);
}

const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const close = (A) => A.context.close().catch(() => {});
const errs = (A) => A.errors.slice(0, 3);
const near = (a, b, tol) => Math.abs(a - b) <= tol;

/** What the open page draws, measured in the page (every colour as rgb() through a canvas). */
const measure = (fr) =>
  ev(fr, () => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 1;
    const cx = cv.getContext('2d', { willReadFrequently: true });
    const rgb = (v) => {
      if (!v) return '';
      cx.clearRect(0, 0, 1, 1);
      cx.fillStyle = '#000';
      cx.fillStyle = v;
      cx.fillRect(0, 0, 1, 1);
      const d = cx.getImageData(0, 0, 1, 1).data;
      return `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
    };
    const fam = (s) => String(s || '').split(',')[0].replace(/["']/g, '').trim().toLowerCase();
    const shown = (el) => {
      if (!el) return false;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    };
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height };
    };
    const cols = (el) => {
      if (!el) return 0;
      const s = getComputedStyle(el);
      if (s.display.indexOf('grid') < 0) return 1;
      return s.gridTemplateColumns.split(' ').filter(Boolean).length;
    };
    const px = (el, prop) => (el ? parseFloat(getComputedStyle(el)[prop]) : 0);
    const bs = getComputedStyle(document.body);
    const display = fam(bs.getPropertyValue('--font-display'));
    const accent = rgb(bs.getPropertyValue('--lay-accent').trim());
    const head = document.querySelector('header.ip-head');
    const doubles = head ? [head].concat(Array.from(head.querySelectorAll('*'))).filter((e) => {
      const s = getComputedStyle(e);
      return s.borderBottomStyle === 'double' && parseFloat(s.borderBottomWidth) === 3 && e.getBoundingClientRect().width > 200;
    }) : [];
    const logo = document.querySelector('.ip-logo');
    // the nameplate's other control on a phone: Menu where the phone navigation is the Menu button, else Ask me anything
    const menu = Array.from(document.querySelectorAll('header.ip-head .ip-menu, header.ip-head .pt-menu')).filter(shown)[0] || Array.from(document.querySelectorAll('header.ip-head .help-entry')).filter(shown)[0] || null;
    const home = document.querySelector('.ip-home');
    const cover = home ? home.querySelector('[data-part="cover"]') : null;
    const coverImg = cover ? cover.querySelector('img') : null;
    const lead = home ? home.querySelector('.qy-lead') : null;
    const h1 = home ? home.querySelector('h1') : null;
    // the total: the lead figure (.qy-total), its sentence (P.total) the caption under it
    const totalEl = home ? home.querySelector('.qy-lead-total .qy-total') : null;
    const figs = home ? home.querySelector('[data-part="figures"] .kpis') : null;
    const figCells = figs ? Array.from(figs.children).filter(shown) : [];
    const figDd = figs ? figs.querySelector('dd') : null;
    // the contents: each investment numbered 01, 02 ... by the stylesheet's counter (decimal-leading-zero) in its ::before
    // (drawn, not text, so the page's words stay today's): its face, size, colour, and the first column's width
    const invs = home ? Array.from(home.querySelectorAll('[data-part="investments"] .ip-inv')) : [];
    const lis = home ? Array.from(home.querySelectorAll('[data-part="investments"] .ip-invs > li')) : [];
    const items = invs.map((li, i) => {
      const n = getComputedStyle(li, '::before');
      const name = li.querySelector('.ip-inv-name');
      const figsOf = {};
      Array.from(li.querySelectorAll('.ip-inv-figs > div')).forEach((d) => {
        const dt = d.querySelector('dt');
        const dd = d.querySelector('dd');
        if (dt && dd) figsOf[dt.textContent.trim()] = shown(dd) && shown(dt) ? dd.textContent.trim() : '';
      });
      const counted = /counter\(\s*([\w-]+)\s*,\s*decimal-leading-zero\s*\)/.exec(n.content || '');
      const liS = lis[i] ? getComputedStyle(lis[i]) : null;
      const olS = li.closest('ol') ? getComputedStyle(li.closest('ol')) : null;
      const inc = liS && counted ? new RegExp(`(^|\\s)${counted[1]}(\\s+1)?(\\s|$)`).test(liS.counterIncrement) : false;
      const reset = olS && counted ? olS.counterReset.indexOf(counted[1]) >= 0 : false;
      return {
        n: counted && inc && reset ? String(i + 1).padStart(2, '0') : `(${n.content})`,
        nShown: n.display !== 'none' && !!counted,
        nColour: rgb(n.color),
        nFam: fam(n.fontFamily),
        nSize: parseFloat(n.fontSize) || 0,
        nWidth: parseFloat(getComputedStyle(li).gridTemplateColumns.split(' ')[0]) || 0,
        nameSize: px(name, 'fontSize'),
        nameFam: name ? fam(getComputedStyle(name).fontFamily) : '',
        figs: figsOf
      };
    });
    const about = home ? home.querySelector('[data-part="firm"] .ov-text') : null;
    const fl = about ? getComputedStyle(about, '::first-letter') : null;
    // Latest updates: today's list (P.updates), each story a link, its investment's photo inside it
    const posts = home ? home.querySelector('[data-part="updates"] .list') : null;
    const stories = posts ? Array.from(posts.children) : [];
    const postPics = stories.map((a) => a.querySelector('[data-slot] img')).filter((im) => im && shown(im)).map((im) => im.getBoundingClientRect().width / im.getBoundingClientRect().height);
    const postsNoPic = stories.filter((a) => !a.querySelector('figure, img')).length;
    const postsAll = stories.length;
    const leadCols = lead ? getComputedStyle(lead).gridTemplateColumns.split(' ').filter(Boolean).map(parseFloat) : [];
    return {
      display,
      accent,
      doubles: doubles.length,
      doubleUnderLogo: !!(doubles[0] && logo && doubles[0].getBoundingClientRect().bottom >= logo.getBoundingClientRect().bottom - 1),
      head: box(head),
      logo: box(logo),
      menu: box(menu),
      home: !!home,
      nocover: !!home && home.classList.contains('ip-nocover'),
      lead: !!lead,
      leadCols,
      coverInLead: !!(cover && lead && lead.contains(cover)),
      cover: coverImg && shown(coverImg) ? box(coverImg) : null,
      coverTop: cover ? cover.getBoundingClientRect().top : null,
      h1Top: h1 ? h1.getBoundingClientRect().top : null,
      h1Size: px(h1, 'fontSize'),
      h1Fam: h1 ? fam(getComputedStyle(h1).fontFamily) : '',
      totalSize: px(totalEl, 'fontSize'),
      totalFam: totalEl ? fam(getComputedStyle(totalEl).fontFamily) : '',
      figCols: cols(figs),
      figLefts: figCells.map((c) => Math.round(c.getBoundingClientRect().left)),
      figTops: figCells.map((c) => Math.round(c.getBoundingClientRect().top)),
      figSize: px(figDd, 'fontSize'),
      figFam: figDd ? fam(getComputedStyle(figDd).fontFamily) : '',
      items,
      dropFloat: fl ? fl.float : '',
      dropFam: fl ? fam(fl.fontFamily) : '',
      dropColour: fl ? rgb(fl.color) : '',
      dropSize: fl ? parseFloat(fl.fontSize) : 0,
      aboutSize: px(about, 'fontSize'),
      postCols: cols(posts),
      postPics,
      postsNoPic,
      postsAll,
      slots: document.querySelectorAll('main [data-slot]').length
    };
  });

/** The mast and title of any L9 screen. */
const mastOf = (fr, frame) =>
  ev(fr, (frame) => {
    const fam = (s) => String(s || '').split(',')[0].replace(/["']/g, '').trim().toLowerCase();
    const shown = (el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    };
    const head = frame ? document.querySelector('header.ip-head') : Array.from(document.querySelectorAll('.pt header.pt-head, header.pt-head')).filter(shown)[0] || null;
    const doubles = head ? [head].concat(Array.from(head.querySelectorAll('*'))).filter((e) => {
      const s = getComputedStyle(e);
      return s.borderBottomStyle === 'double' && parseFloat(s.borderBottomWidth) === 3 && e.getBoundingClientRect().width > 200;
    }) : [];
    const logo = head ? head.querySelector('.ip-logo, .pt-logo') : null;
    const hr = head ? head.getBoundingClientRect() : null;
    const lr = logo && shown(logo) ? logo.getBoundingClientRect() : null;
    const h1 = Array.from(document.querySelectorAll('main h1, h1')).filter(shown)[0] || null;
    return {
      head: !!head,
      doubles: doubles.length,
      centre: hr && lr ? Math.round(((lr.left + lr.right) / 2 - (hr.left + hr.right) / 2) * 10) / 10 : null,
      display: fam(getComputedStyle(document.body).getPropertyValue('--font-display')),
      h1: h1 ? h1.textContent.trim().slice(0, 40) : '',
      h1Fam: h1 ? fam(getComputedStyle(h1).fontFamily) : ''
    };
  }, frame);

/** Every text node not over a photo: its colour against its effective ground (the nearest opaque background). */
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

const parts = {
  async home({ check, S }) {
    const mock = path.join(Z.MOCK, 'shots');
    ['k-desk.png', 'k-phone.png'].forEach((f) => {
      if (fs.existsSync(path.join(mock, f))) fs.copyFileSync(path.join(mock, f), path.join(OUT(), `mockup-${f}`));
    });
    // 1280
    {
      const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size: 'desktop', photos: 'mock' });
      try {
        await fr.waitForTimeout(500);
        await A.page.screenshot({ path: path.join(OUT(), 'home-desktop.png') });
        await A.page.screenshot({ path: path.join(OUT(), 'home-desktop-full.png'), fullPage: true }).catch(() => {});
        const m = await measure(fr);
        const centre = m.head && m.logo ? (m.logo.l + m.logo.r) / 2 - (m.head.l + m.head.r) / 2 : null;
        check(`1280: the nameplate's rule is a 3px double border under the lockup (${m.doubles} found)`, m.doubles >= 1 && m.doubleUnderLogo, m.doubles);
        check(`1280: the lockup centred within 2px (${centre === null ? 'none' : centre.toFixed(1)}px off)`, centre !== null && Math.abs(centre) <= 2, { head: m.head, logo: m.logo });
        check(`1280: the lead spread has three columns with the cover in it (${m.leadCols.length}: ${m.leadCols.map((x) => Math.round(x)).join('/')})`, m.lead && m.leadCols.length === 3 && m.coverInLead, m.leadCols);
        const cr = m.cover ? m.cover.w / m.cover.h : 0;
        check(`1280: the cover at 4:5 within 1% (${cr.toFixed(3)})`, near(cr, 0.8, 0.008), m.cover);
        check(`1280: the account title 60px and the total 76px in the display face (${m.h1Size}px ${m.h1Fam}, ${m.totalSize}px ${m.totalFam}; display ${m.display})`, near(m.h1Size, 60, 0.5) && near(m.totalSize, 76, 0.5) && m.h1Fam === m.display && m.totalFam === m.display, m);
        const down = m.figLefts.length === 4 && m.figLefts.every((x) => x === m.figLefts[0]);
        check(`1280: the four figures down the column at 30px in the display face (${m.figLefts.length} at lefts ${m.figLefts.join('/')}; ${m.figSize}px ${m.figFam})`, down && near(m.figSize, 30, 0.5) && m.figFam === m.display, { lefts: m.figLefts, size: m.figSize });
        const nOk = m.items.length > 0 && m.items.every((it, i) => it.n === String(i + 1).padStart(2, '0') && it.nShown && it.nColour === m.accent && it.nFam === m.display && near(it.nSize, 48, 0.5) && near(it.nameSize, 24, 0.5) && it.nameFam === m.display);
        check(`1280: the contents number each investment 01, 02 ... at 48px in the display face and --lay-accent ${m.accent}, names 24px (${m.items.map((it) => `${it.n} ${it.nColour} ${it.nSize}px/${it.nameSize}px`).join('; ') || 'none'})`, nOk, m.items);
        const want = ['Value', 'Invested', 'Distributions', 'Time to exit'];
        const figsOk = m.items.length > 0 && m.items.every((it) => want.every((k) => (it.figs[k] || '').length > 0));
        check(`1280: every investment in the contents shows its value, invested, distributions and time to exit (${m.items.map((it) => want.filter((k) => !(it.figs[k] || '')).join('+') || 'all').join('; ') || 'none'})`, figsOk, m.items.map((it) => it.figs));
        check(`1280: the about text opens with a drop cap: float ${m.dropFloat || '(none)'}, ${m.dropFam} (display ${m.display}), ${m.dropColour} (--lay-accent ${m.accent}), ${m.dropSize}px over ${m.aboutSize}px`, m.dropFloat === 'left' && m.dropFam === m.display && m.dropColour === m.accent && m.dropSize >= 2 * m.aboutSize, m);
        const picsOk = m.postPics.length > 0 && m.postPics.every((r) => near(r, 1.5, 0.015));
        check(`1280: Latest updates in three columns, each story's photo 3:2 (${m.postCols} columns; ${m.postPics.map((r) => r.toFixed(2)).join('/') || 'no photo'})`, m.postCols === 3 && picsOk, m);
        check('1280: no script error', A.errors.length === 0, errs(A));
      } finally {
        await close(A);
      }
    }
    // 390
    {
      const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size: 'phone', photos: 'mock' });
      try {
        await fr.waitForTimeout(500);
        await A.page.screenshot({ path: path.join(OUT(), 'home-phone.png') });
        await A.page.screenshot({ path: path.join(OUT(), 'home-phone-full.png'), fullPage: true }).catch(() => {});
        const m = await measure(fr);
        const row = m.logo && m.menu && Math.abs((m.logo.t + m.logo.b) / 2 - (m.menu.t + m.menu.b) / 2) <= 8;
        check(`390: the nameplate in two columns, the lockup and the navigation (Menu, else Ask me anything) on one row, the double rule under them (${m.doubles})`, !!row && m.doubles >= 1 && m.doubleUnderLogo, { logo: m.logo, menu: m.menu });
        check(`390: the lead spread one column (${m.leadCols.length})`, m.lead && m.leadCols.length === 1, m.leadCols);
        const cr = m.cover ? m.cover.w / m.cover.h : 0;
        check(`390: the cover 4:3 within 1% (${cr.toFixed(3)}), above the account title`, near(cr, 4 / 3, 0.0134) && m.coverTop !== null && m.h1Top !== null && m.coverTop < m.h1Top, m.cover);
        const twoByTwo = m.figTops.length === 4 && m.figTops[0] === m.figTops[1] && m.figTops[2] === m.figTops[3] && m.figTops[2] > m.figTops[0];
        check(`390: the figures 2x2 (tops ${m.figTops.join('/')})`, twoByTwo, m.figTops);
        const w44 = m.items.length > 0 && m.items.every((it) => near(it.nWidth, 44, 0.5));
        check(`390: the contents numbers 44px wide (${m.items.map((it) => it.nWidth.toFixed(1)).join('/') || 'none'})`, w44, m.items);
        check(`390: update stories in one column (${m.postCols})`, m.postCols === 1, m.postCols);
        check('390: no script error', A.errors.length === 0, errs(A));
      } finally {
        await close(A);
      }
    }
  },

  async pages({ check, S }) {
    for (const screen of SCREENS) {
      const frame = FRAME_SCREENS.indexOf(screen) >= 0;
      const nameplate = frame || SIGNIN_SCREENS.indexOf(screen) >= 0;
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
            const body = await ev(fr, () => document.body.className);
            check(`${label}: body lay lay-quarterly`, body.split(/\s+/).indexOf('lay-quarterly') >= 0 && body.split(/\s+/).indexOf('lay') >= 0, body);
            const mt = await mastOf(fr, frame);
            check(`${label}: the mast's 3px double rule (${mt.head ? mt.doubles : 'no header'})`, mt.head && mt.doubles >= 1, mt);
            if (nameplate && size !== 'phone') check(`${label}: the lockup centred within 2px (${mt.centre === null ? 'none' : mt.centre + 'px off'})`, mt.centre !== null && Math.abs(mt.centre) <= 2, mt);
            if (mt.h1) check(`${label}: the page title "${mt.h1}" in the display family (${mt.h1Fam}; display ${mt.display})`, mt.h1Fam === mt.display, mt);
            else console.log(`NOTE ${label}: no h1 drawn; the title face not measured`);
            const f = await Y.floors(fr, { current: frame, focus: size !== 'tablet', motion: size === 'desktop' });
            check(`${label}: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
            const tg = await textGrounds(fr);
            const low = tg.map((t) => Object.assign(t, { ratio: ratio(t.color, t.ground) })).filter((t) => t.ratio < t.need);
            check(`${label}: text contrast 4.5:1 (3:1 at 24px) on its ground (${low.length ? low.slice(0, 3).map((t) => `"${t.text}" ${t.ratio.toFixed(2)}:1 ${t.color} on ${t.ground}`).join(' | ') : `${tg.length} texts`})`, low.length === 0, low.slice(0, 5));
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
    if (SCREENS.indexOf('home') < 0) return;
    const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size: 'desktop', photos: 'mock' });
    try {
      const who = await ev(fr, () => {
        const NS = window.CVPortal;
        const w = NS.state.ws;
        const inv = w.investors.find((i) => !i.positions.length && i.onboarding && i.onboarding.status === 'complete') || w.investors.find((i) => !i.positions.length);
        if (!inv) return '';
        NS.state.viewer = inv.id;
        location.hash = 'overview';
        NS.app.render();
        return inv.title;
      });
      if (!who) {
        console.log('NOTE the sample has no investor without positions: the new subscriber\'s Home not drawn');
        return;
      }
      await fr.waitForTimeout(700);
      const got = await ev(fr, () => {
        const home = document.querySelector('.ip-home');
        return {
          layout: home ? home.getAttribute('data-layout') : '',
          spread: !!(home && home.querySelector('.qy-spread [data-part="heading"]')),
          parts: home ? Array.from(home.querySelectorAll('[data-part]')).map((e) => e.getAttribute('data-part')) : []
        };
      });
      await A.page.screenshot({ path: path.join(OUT(), 'home-newsubscriber-desktop.png') });
      check(`new subscriber (${who}): Home in the layout's spread with P.newSubscriber (${got.layout}; ${got.parts.join(', ') || 'no part'})`, got.layout === KEY && got.spread && got.parts.indexOf('newSubscriber') >= 0, got);
      check('new subscriber: no script error', A.errors.length === 0, errs(A));
    } finally {
      await close(A);
    }
  },

  async nophoto({ check, S }) {
    for (const p of ['none', 'broken']) {
      for (const size of ['desktop', 'phone']) {
        const w = size === 'desktop' ? 1280 : 390;
        const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, photos: p });
        try {
          await fr.waitForTimeout(700);
          await A.page.screenshot({ path: path.join(OUT(), `home-nophoto-${p}-${size}.png`), fullPage: true }).catch(() => {});
          const m = await measure(fr);
          const empty = await Z.emptyBlocks(fr);
          check(`${p} ${w}: no [data-slot] in main (${m.slots})`, m.slots === 0, m.slots);
          check(`${p} ${w}: no empty block (${empty.length ? empty.slice(0, 3).join(', ') : 'none'})`, empty.length === 0, empty);
          check(`${p} ${w}: .ip-home carries ip-nocover`, m.nocover, m.nocover);
          if (size === 'desktop') {
            const c = m.leadCols;
            const r = c.length === 2 ? c[0] / c[1] : 0;
            check(`${p} 1280: the lead spread two columns 7fr/5fr within 2% (${c.map((x) => Math.round(x)).join('/')}: ${r.toFixed(3)}) and no photo column`, m.lead && c.length === 2 && near(r, 7 / 5, 0.028) && !m.cover, c);
          } else check(`${p} 390: the lead spread one column (${m.leadCols.length})`, m.lead && m.leadCols.length === 1, m.leadCols);
          check(`${p} ${w}: every update story without a photo is its text alone (${m.postsNoPic} of ${m.postsAll} without a figure)`, m.postsAll > 0 && m.postsNoPic === m.postsAll, m);
          check(`${p} ${w}: no script error`, A.errors.length === 0, errs(A));
        } finally {
          await close(A);
        }
      }
    }
  }
};

L.runParts(parts, { name: 'LAYOUT QUARTERLY', unit: 'parts', flag: '--only', browser: true });
