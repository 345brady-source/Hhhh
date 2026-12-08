// gate: browser
// last "LAYOUT TIMELINE: PASS (parts run: 3)"
// LAYOUT TIMELINE (plan 19-41; 19-26 Layout rules L4-L9; BR-02, BR-03, BR-04, BR-11, BR-18, BR-24, BR-25, BR-01): the Timeline
// layout's own signature, measured from the approved mockup q (MOCK/q.html, q.css). Every screen is opened by layoutlib19.open
// with layout 'timeline': diy.html in the sandboxed frame that refuses every connection, Kestrel Bay as Davis Family Trust,
// clock 2026-12-07.
// Parts:
//   home     photos 'mock', 1280x800 and 390x844: at 1280 the summary column (.tl-sum) is 320-352px wide (21rem) and, with the
//            window at 1280x900 (over 1024 wide and 896 high), position sticky; the activity entries (.tl-feed .ip-act) are in
//            date order, newest first (an entry without a date counts as the oldest), each body (.tl-item) behind a 2px left
//            rule in --lay-accent; an update entry about an investment with a photo shows it at 2:1 (within 1%); at 390 the
//            summary comes before the feed in one column; every investment in the summary shows its name, value, invested,
//            distributions and time to exit (NS.layout.model's own strings); home-desktop.png and home-phone.png saved beside
//            the mockup's q-desk.png and q-phone.png
//   pages    photos 'mock': every L9 screen at 1280, 1024 and 390, light and dark: body lay lay-timeline; the mast as the layout
//            draws it (no header surface: the header's ground is the page's ground or transparent, a 1px rule under it in
//            --lay-rule); the page title (the first h1 shown) in the layout's display family (Source Serif 4, or the
//            sponsor's display face when the tenant sets one); lib19.floors empty; every text node >= 4.5:1 on its ground
//            (3:1 at 24px and larger); no sideways scroll; a new subscriber's Home (an activated investor of the sample with
//            no positions) draws in the layout's two columns (NOTE and skipped when the sample has none)
//   nophoto  photos 'none' and 'broken', 1280 and 390: .ip-home carries ip-nocover and the summary starts with the account
//            title (its first child the heading part); no update entry draws a figure, each still shows its text and its
//            action; layoutlib19.emptyBlocks empty; no [data-slot] in main
//   NODE_PATH=$(npm root -g) node layout-timeline.js [--only home,pages,nophoto] [--screens s1,s2] (pages only)
// Chromium with the iPhone 13 profile stands in for WebKit on the phone.
// The last line is "LAYOUT TIMELINE: PASS (parts run: N)" or "LAYOUT TIMELINE: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const Z = require('./layoutlib19.js');

const Y = Z.Y;
const X = Z.X;
const L = X.L;
const KEY = 'timeline';
const argv = process.argv.slice(2);
const arg = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] || '' : '');
const list = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const FRAME_SCREENS = ['home', 'investments', 'investment', 'subscribe', 'distributions', 'documents', 'updates', 'messages', 'account', 'custom-page'];
const FLOW_SCREENS = ['signin', 'signin-code', 'reset', 'accept', 'invite', 'coinvestor', 'activation', 'join', 'esign', 'dataroom', 'taxdoc'];
const L9 = FRAME_SCREENS.concat(FLOW_SCREENS);
const SCREENS = list(arg('--screens')).length ? list(arg('--screens')) : L9;
const OUT = () => {
  const d = path.join(L.OUT, 'layout-timeline');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([[/^home-(desktop|phone)\.png$/, 'Timeline Home (this tree) beside the mockup q-desk.png / q-phone.png'], [/^q-.*\.png$/, 'The approved mockup q (MOCK/shots)'], [/^.*\.png$/, 'Timeline layout screens (plan 19-41)']]);
const badS = SCREENS.filter((s) => L9.indexOf(s) < 0);
if (badS.length) {
  console.log(`FAIL unknown screen: ${badS.join(', ')} (L9: ${L9.join(', ')})`);
  console.log('LAYOUT TIMELINE: FAIL (parts run: 0) - arguments');
  process.exit(1);
}
console.log('NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner\'s iPhone check covers Safari');

const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const close = (A) => A.context.close().catch(() => {});
const errs = (A) => A.errors.slice(0, 3);
const ratio = (a, b) => {
  try {
    return X.contrast(a, b);
  } catch (e) {
    return 0;
  }
};

/** A CSS colour (any syntax) as rgb(), read through a canvas in the page. */
const RGB = `(v) => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d', { willReadFrequently: true }); x.clearRect(0, 0, 1, 1); x.fillStyle = 'rgba(0, 0, 0, 0)'; x.fillStyle = v; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return d[3] < 8 ? 'transparent' : 'rgb(' + d[0] + ', ' + d[1] + ', ' + d[2] + ')'; }`;

/* ---------- Home ---------- */
const homeShape = (fr) =>
  ev(fr, (RGBsrc) => {
    const rgb = new Function(`return (${RGBsrc});`)();
    const NS = window.CVPortal;
    const sum = document.querySelector('.ip-home .tl-sum');
    const feed = document.querySelector('.ip-home .tl-feed');
    const box = (e) => {
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return { x: r.left, y: r.top + scrollY, w: r.width, h: r.height, b: r.bottom + scrollY, r: r.right };
    };
    const accent = rgb(getComputedStyle(document.body).getPropertyValue('--lay-accent').trim());
    const entries = Array.from(document.querySelectorAll('.ip-home .tl-feed .ip-act')).map((li) => {
      const t = li.querySelector('time');
      const item = li.querySelector('.tl-item');
      const s = item ? getComputedStyle(item) : null;
      const fig = li.querySelector('figure[data-slot] img');
      const fr = fig ? fig.getBoundingClientRect() : null;
      return {
        kind: (Array.from(li.classList).find((c) => /^ip-act-/.test(c)) || '').slice(7),
        iso: t ? t.getAttribute('datetime') || '' : '',
        rule: s ? `${s.borderLeftWidth} ${s.borderLeftStyle} ${rgb(s.borderLeftColor)}` : '(no .tl-item)',
        ruleOk: !!s && parseFloat(s.borderLeftWidth) === 2 && s.borderLeftStyle === 'solid' && rgb(s.borderLeftColor) === accent,
        pic: fr ? { w: fr.width, h: fr.height, loaded: fig.naturalWidth > 0 } : null,
        text: (li.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 60)
      };
    });
    const K = NS.portalKit && NS.portalKit.homeParts;
    const m = K && NS.layout ? NS.layout.model(K.vm(), K.viewer()) : null;
    const dec = (s) => {
      const t = document.createElement('textarea');
      t.innerHTML = String(s == null ? '' : s);
      return t.value.replace(/\s+/g, ' ').trim();
    };
    const invs = (m ? m.investments : []).map((i) => {
      const a = sum ? sum.querySelector(`a[href="${dec(i.href)}"]`) : null;
      const holder = a ? a.closest('.ip-inv, li') : null;
      const txt = holder ? holder.innerText.replace(/\s+/g, ' ') : '';
      const want = { name: dec(i.name), value: dec(i.value), invested: dec(i.invested), distributions: dec(i.distributions), 'time to exit': dec(i.exit.text) };
      const missing = Object.keys(want).filter((k) => want[k] && txt.indexOf(want[k]) < 0);
      if (txt.indexOf('Time to exit') < 0) missing.push('the label Time to exit');
      return { name: want.name, found: !!a, missing };
    });
    return { sum: box(sum), feed: box(feed), sticky: sum ? getComputedStyle(sum).position : '', accent, entries, invs, vw: innerWidth, vh: innerHeight };
  }, RGB);

/* ---------- the pages: mast, title face, contrast ---------- */
const mastAndTitle = (fr) =>
  ev(fr, (RGBsrc) => {
    const rgb = new Function(`return (${RGBsrc});`)();
    const shown = (el) => {
      if (!el) return false;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    };
    const bs = getComputedStyle(document.body);
    const bg = rgb(bs.getPropertyValue('--lay-bg').trim());
    const rule = rgb(bs.getPropertyValue('--lay-rule').trim());
    const head = ['header.ip-head', '.ip-si > .pt-head', '.ip-fl-head', 'header.pt-head', '.pt-head', 'header'].map((s) => Array.from(document.querySelectorAll(s)).find(shown)).find(Boolean);
    let mast = { found: false };
    if (head) {
      const s = getComputedStyle(head);
      const g = rgb(s.backgroundColor);
      mast = { found: true, cls: String(head.className).slice(0, 60), ground: g, ok: g === 'transparent' || g === bg, border: `${s.borderBottomWidth} ${s.borderBottomStyle} ${rgb(s.borderBottomColor)}`, borderOk: parseFloat(s.borderBottomWidth) === 1 && s.borderBottomStyle === 'solid' && rgb(s.borderBottomColor) === rule };
    }
    const first = (v) => String(v || '').split(',')[0].replace(/["']/g, '').trim().toLowerCase();
    const display = first(bs.getPropertyValue('--font-display'));
    const h1 = Array.from(document.querySelectorAll('h1')).find(shown);
    const title = h1 ? { text: h1.textContent.trim().slice(0, 40), face: first(getComputedStyle(h1).fontFamily) } : null;
    return { mast, bg, rule, display, title };
  }, RGB);
/** Every text node not over a photo: its colour against its effective ground (as LAYOUTS19 'contrast'). */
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

/* ---------- parts ---------- */
const parts = {
  async home({ check, S }) {
    // the mockup's pictures beside this tree's
    ['q-desk.png', 'q-phone.png', 'q-desk-full.png', 'q-phone-full.png'].forEach((f) => {
      const src = path.join(Z.MOCK, 'shots', f);
      if (fs.existsSync(src)) fs.copyFileSync(src, path.join(OUT(), f));
    });
    for (const size of ['desktop', 'phone']) {
      const w = size === 'desktop' ? 1280 : 390;
      const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, photos: 'mock' });
      try {
        await fr.waitForTimeout(500);
        await Y.shot(A.page, OUT(), `home-${size}`);
        const h = await homeShape(fr);
        check(`${w}: the summary column and the feed are drawn (.tl-sum ${h.sum ? 'yes' : 'no'}, .tl-feed ${h.feed ? 'yes' : 'no'})`, !!h.sum && !!h.feed, h);
        if (!h.sum || !h.feed) continue;
        if (size === 'desktop') {
          check(`1280: the summary column is 320-352px wide (${Math.round(h.sum.w)})`, h.sum.w >= 320 && h.sum.w <= 352, h.sum);
          check(`1280: the summary sits left of the feed (${Math.round(h.sum.r)} <= ${Math.round(h.feed.x)})`, h.sum.r <= h.feed.x, { sum: h.sum, feed: h.feed });
          await A.page.setViewportSize({ width: 1280, height: 900 });
          await fr.waitForTimeout(300);
          const h9 = await homeShape(fr);
          check(`1280x900: the summary is sticky (${h9.sticky})`, h9.sticky === 'sticky', h9.sticky);
          await A.page.setViewportSize({ width: 1280, height: 800 });
          await fr.waitForTimeout(300);
        } else {
          check(`390: the summary comes before the feed in one column (summary ends ${Math.round(h.sum.b)}, feed starts ${Math.round(h.feed.y)}; lefts ${Math.round(h.sum.x)} / ${Math.round(h.feed.x)})`, h.sum.b <= h.feed.y + 0.5 && Math.abs(h.sum.x - h.feed.x) <= 1, { sum: h.sum, feed: h.feed });
        }
        const e = h.entries;
        check(`${w}: the activity feed has entries (${e.length})`, e.length > 0, e.length);
        const key = (x) => x.iso || '0000';
        const order = e.findIndex((x, i) => i > 0 && key(x) > key(e[i - 1]));
        check(`${w}: the entries are in date order, newest first (${order < 0 ? 'in order' : `entry ${order + 1} (${e[order].iso}) after ${e[order - 1].iso || 'no date'}`})`, order < 0, e.map((x) => x.iso));
        const badRule = e.filter((x) => !x.ruleOk);
        check(`${w}: every entry's body is behind a 2px left rule in --lay-accent ${h.accent} (${badRule.length} not: ${badRule.slice(0, 2).map((x) => x.rule).join(', ') || 'none'})`, badRule.length === 0, badRule.slice(0, 3));
        const ups = e.filter((x) => x.kind === 'update' && x.pic);
        const offRatio = ups.filter((x) => !x.pic.loaded || Math.abs(x.pic.w / x.pic.h - 2) / 2 > 0.01);
        check(`${w}: update entries with a photo show it at 2:1 within 1% (${ups.length} with a photo: ${ups.map((x) => (x.pic.w / x.pic.h).toFixed(3)).join(', ') || 'none'})`, ups.length > 0 && offRatio.length === 0, ups.map((x) => x.pic));
        const miss = h.invs.filter((i) => !i.found || i.missing.length);
        check(`${w}: every investment in the summary shows its name, value, invested, distributions and time to exit (${h.invs.length} investments, ${miss.length ? miss.map((i) => `${i.name}: ${i.found ? i.missing.join(', ') : 'not in the summary'}`).join(' | ') : 'all shown'})`, h.invs.length > 0 && miss.length === 0, miss);
        const o = await Z.overflow(fr);
        check(`${w}: no sideways scroll (${o})`, o <= 0, o);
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
          const label = `${screen} ${size === 'desktop' ? 1280 : size === 'tablet' ? 1024 : 390} ${appearance}`;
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
            const cls = body.split(/\s+/);
            check(`${label}: body lay lay-${KEY}`, cls.indexOf('lay') >= 0 && cls.indexOf(`lay-${KEY}`) >= 0, body);
            const mt = await mastAndTitle(fr);
            check(`${label}: the mast has no header surface (ground ${mt.mast.ground || 'none'} on page ${mt.bg}) and a 1px rule in --lay-rule under it (${mt.mast.border || 'no header'})`, mt.mast.found && mt.mast.ok && mt.mast.borderOk, mt.mast);
            check(`${label}: the page title in the display face ${mt.display} (${mt.title ? `"${mt.title.text}" in ${mt.title.face}` : 'no h1 shown'})`, !!mt.title && !!mt.display && mt.title.face === mt.display, mt.title);
            const f = await Y.floors(fr, { current: frame, focus: size !== 'tablet', motion: size === 'desktop' });
            check(`${label}: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
            const tg = await textGrounds(fr);
            const low = tg.map((x) => Object.assign(x, { ratio: Math.round(ratio(x.color, x.ground) * 100) / 100 })).filter((x) => x.ratio < x.need);
            check(`${label}: every text node meets its contrast floor (${tg.length} measured, ${low.length} under: ${low.slice(0, 2).map((x) => `"${x.text}" ${x.ratio}:1`).join(', ') || 'none'})`, low.length === 0, low.slice(0, 5));
            const o = await Z.overflow(fr);
            check(`${label}: no sideways scroll (${o})`, o <= 0, o);
            check(`${label}: no script error`, A.errors.length === 0, errs(A));
          } finally {
            await close(A);
          }
        }
      }
    }
    // a new subscriber's Home: an activated investor of the sample with no positions
    if (SCREENS.indexOf('home') < 0) return;
    const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size: 'desktop' });
    try {
      const id = await ev(fr, () => (window.CVPortal.state.ws.investors.find((i) => i.onboarding && i.onboarding.status === 'complete' && !i.positions.length) || {}).id || '');
      if (!id) {
        console.log('NOTE the sample has no activated investor without investments: the new subscriber\'s Home is not drawn here');
        return;
      }
      await ev(fr, (id) => {
        window.CVPortal.state.viewer = id;
        window.CVPortal.app.render();
      }, id);
      await fr.waitForTimeout(600);
      const got = await ev(fr, () => {
        const home = document.querySelector('.ip-home');
        return { layout: home ? home.getAttribute('data-layout') : '', sum: !!document.querySelector('.ip-home .tl-sum'), feed: !!document.querySelector('.ip-home .tl-feed'), heading: !!document.querySelector('.ip-home [data-part="heading"]') };
      });
      check(`new subscriber's Home: drawn in the layout's two columns with its heading (${JSON.stringify(got)})`, got.layout === KEY && got.sum && got.feed && got.heading, got);
      check('new subscriber\'s Home: no script error', A.errors.length === 0, errs(A));
    } finally {
      await close(A);
    }
  },

  async nophoto({ check, S }) {
    for (const photos of ['none', 'broken']) {
      for (const size of ['desktop', 'phone']) {
        const label = `${photos} ${size === 'desktop' ? 1280 : 390}`;
        const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, photos });
        try {
          await fr.waitForTimeout(600);
          if (photos === 'none') await Y.shot(A.page, OUT(), `home-nophoto-${size}`);
          const got = await ev(fr, () => {
            const main = document.querySelector('main');
            const home = document.querySelector('.ip-home');
            const sum = document.querySelector('.ip-home .tl-sum');
            const first = sum ? sum.firstElementChild : null;
            const ups = Array.from(document.querySelectorAll('.ip-home .tl-feed .ip-act-update'));
            return {
              nocover: !!home && home.classList.contains('ip-nocover'),
              first: first ? `${first.tagName.toLowerCase()}[data-part=${first.getAttribute('data-part') || ''}]` : '(none)',
              firstHeading: !!first && first.getAttribute('data-part') === 'heading' && !!first.querySelector('h1'),
              slots: main ? main.querySelectorAll('[data-slot]').length : -1,
              updates: ups.length,
              figures: ups.filter((li) => li.querySelector('figure, img')).length,
              bare: ups.filter((li) => !(li.querySelector('.tl-text') || { innerText: '' }).innerText.trim() || !li.querySelector('.tl-do a, .tl-do button')).length
            };
          });
          check(`${label}: .ip-home carries ip-nocover and the summary starts with the account title (${got.first})`, got.nocover && got.firstHeading, got);
          check(`${label}: no [data-slot] in main (${got.slots})`, got.slots === 0, got.slots);
          check(`${label}: every update entry is its text and its action, no figure (${got.updates} entries, ${got.figures} with a figure, ${got.bare} without text or action)`, got.updates > 0 && got.figures === 0 && got.bare === 0, got);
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

L.runParts(parts, { name: 'LAYOUT TIMELINE', unit: 'parts', flag: '--only', browser: true });
