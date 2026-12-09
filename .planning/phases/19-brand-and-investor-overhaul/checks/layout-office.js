// gate: browser
// last "LAYOUT PRIVATE OFFICE: PASS (parts run: 3)"
// LAYOUT PRIVATE OFFICE (plan 19-32; 19-26 Layout rules L4-L9; BR-02, BR-03, BR-04, BR-11, BR-18, BR-24, BR-25, BR-01): the
// Private Office layout (key office, mockup h) measured against its approved mockup. Every screen is opened by
// layoutlib19.open with layout 'office': diy.html in the sandboxed frame that refuses every connection, Kestrel Bay as Davis
// Family Trust, clock 2026-12-07.
// Parts:
//   home     photos 'mock', 1280 and 390. At 1280: the side rail (.ip-bar) 248-264px wide, position sticky, as tall as the
//            viewport, at the left edge, its background the layout's dark ground (--lay-dark) under the sample's Header color;
//            the lockup inside the rail, the dark variant (.ip carries ip-lock-dark) and legible on it (4.5:1); the tabs a
//            vertical list inside the rail, the current tab marked in --lay-accent-on-dark; Ask me anything and the investor
//            in the top bar right of the rail; the total in the display face at 56px; the four figures in two columns and
//            two rows, beside the total (right of it); the allocation bar role=img with a label naming every investment and
//            its value; each holding row its photo 88px wide on the left of the name and its three figures right-aligned in
//            columns of equal width. At 390: no rail drawn, no element wider than the viewport, each photo 72px wide, the three
//            figures in three equal columns under the name. A shot pair (home-desktop.png, home-phone.png) saved beside the
//            mockup's own (mock-desktop.png, mock-phone.png).
//   pages    photos 'mock': every L9 screen (layouts19's list) at 1280, 1024 and 390, light and dark: body lay lay-office; the
//            mast (investor-frame screens and any page drawn in the frame (esign): the rail at 1280 and none at 1024 and 390, the header at the document's top there; the
//            sign-in screens and the flows: their head across the top in the rail's colour); the page title in the layout's
//            display family; on phones every ledger row (table.tbl-stack) at most two lines (the name, then the figures); lib19.floors empty; every text node 4.5:1 on its ground (3:1 at 24px and larger); no sideways
//            scroll; no script error. A new subscriber's Home (an investor of the sample with no positions; NOTE and skip when
//            the sample has none) draws P.newSubscriber inside the layout.
//   nophoto  photos 'none' and 'broken', 1280 and 390: no [data-slot] in main; layoutlib19.emptyBlocks empty; every holding row
//            carries ip-nopic, draws no picture, its name at the row's left edge and its three figures still drawn.
//   NODE_PATH=$(npm root -g) node layout-office.js [--only home,pages,nophoto] [--screens s1,s2]   (pages part only)
// Chromium with the iPhone 13 profile stands in for WebKit on the phone.
// The last line is "LAYOUT PRIVATE OFFICE: PASS (parts run: N)" or "LAYOUT PRIVATE OFFICE: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const Z = require('./layoutlib19.js');

const Y = Z.Y;
const X = Z.X;
const L = X.L;
const KEY = 'office';

const argv = process.argv.slice(2);
const arg = (k) => (argv.indexOf(k) >= 0 ? argv[argv.indexOf(k) + 1] || '' : '');
const list = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const FRAME_SCREENS = ['home', 'investments', 'investment', 'subscribe', 'distributions', 'documents', 'updates', 'messages', 'account', 'custom-page'];
const FLOW_SCREENS = ['signin', 'signin-code', 'reset', 'accept', 'invite', 'coinvestor', 'activation', 'join', 'esign', 'dataroom', 'taxdoc'];
const L9 = FRAME_SCREENS.concat(FLOW_SCREENS);
const SCREENS = list(arg('--screens')).length ? list(arg('--screens')) : L9;
const OUT = () => {
  const d = path.join(L.OUT, 'layout-office');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([[/^.*\.png$/, 'Private Office (plan 19-32): the name says screen, width and appearance; mock-* are the approved mockup h']]);

const badS = SCREENS.filter((s) => L9.indexOf(s) < 0);
if (badS.length) {
  console.log(`FAIL unknown screen: ${badS.join(', ')} (L9: ${L9.join(', ')})`);
  console.log('LAYOUT PRIVATE OFFICE: FAIL (parts run: 0) - arguments');
  process.exit(1);
}
console.log('NOTE WebKit not run: Chromium with the iPhone profile stands in; the owner\'s iPhone check covers Safari');

const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const close = (A) => A.context.close().catch(() => {});
const errs = (A) => A.errors.slice(0, 3);
const W = { desktop: 1280, tablet: 1024, phone: 390 };
function ratio(a, b) {
  try {
    return X.contrast(a, b);
  } catch (e) {
    return 0;
  }
}

/* ---------- in the page ---------- */
// colours as rgb() through a canvas (computed colours can be oklch() or color()); a var() through a probe element
const COLOUR_KIT = () => {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgb = (v) => {
    cx.clearRect(0, 0, 1, 1);
    cx.fillStyle = 'rgba(0, 0, 0, 0)';
    cx.fillStyle = v;
    cx.fillRect(0, 0, 1, 1);
    const d = cx.getImageData(0, 0, 1, 1).data;
    return d[3] < 243 ? '' : `rgb(${d[0]}, ${d[1]}, ${d[2]})`;
  };
  const token = (name, host) => {
    // an unset token reads '' (a sentinel fallback, never the inherited text colour)
    const p = document.createElement('span');
    p.style.color = `var(${name}, rgb(1, 2, 3))`;
    (host || document.body).appendChild(p);
    const c = rgb(getComputedStyle(p).color);
    p.remove();
    return c === 'rgb(1, 2, 3)' ? '' : c;
  };
  return { rgb, token };
};

/** The desktop Home's measures (1280). */
const deskHome = (fr) =>
  ev(fr, (kit) => {
    const K = new Function(`return (${kit})()`)();
    const q = (s) => document.querySelector(s);
    const R = (el) => (el ? el.getBoundingClientRect() : null);
    const out = {};
    const bar = q('.ip-bar');
    const br = R(bar);
    const bs = bar ? getComputedStyle(bar) : null;
    out.rail = bar ? { w: br.width, h: br.height, left: br.left, right: br.right, position: bs.position, bg: K.rgb(bs.backgroundColor), dark: K.token('--lay-dark', bar), vh: innerHeight } : null;
    const ip = q('.ip');
    const logo = q('.ip-logo');
    const name = q('.ip-logo .wm-name') || q('.ip-logo .logo-img') || logo;
    const lr = R(logo);
    out.lockup = logo ? { lockDark: !!ip && ip.classList.contains('ip-lock-dark'), inRail: !!br && lr.left >= br.left - 1 && lr.right <= br.right + 1 && lr.width > 0, color: name ? K.rgb(getComputedStyle(name).color) : '' } : null;
    const tabs = Array.from(document.querySelectorAll('#pt-nav a:not(.pt-nav-out)')).filter((a) => R(a).width > 0);
    const cur = q('#pt-nav a[aria-current="page"]');
    out.tabs = { n: tabs.length, lefts: tabs.map((a) => Math.round(R(a).left)), tops: tabs.map((a) => Math.round(R(a).top)), inRail: !!br && tabs.every((a) => R(a).left >= br.left - 1 && R(a).right <= br.right + 1) };
    out.marker = cur ? { left: K.rgb(getComputedStyle(cur).borderLeftColor), want: K.token('--lay-accent-on-dark', cur) } : null;
    const ask = q('.ip .help-entry');
    const who = q('.ip-who');
    out.top = { ask: ask ? { left: R(ask).left, top: R(ask).top } : null, who: who ? { left: R(who).left, top: R(who).top } : null, railRight: br ? br.right : 0 };
    const tv = q('.ipo-tv');
    out.total = tv ? { size: parseFloat(getComputedStyle(tv).fontSize), face: getComputedStyle(tv).fontFamily.split(',')[0].replace(/['"]/g, '').trim(), want: getComputedStyle(document.body).getPropertyValue('--font-display').split(',')[0].replace(/['"]/g, '').trim(), right: R(q('.ipo-total') || tv).right } : null;
    const figs = Array.from(document.querySelectorAll('main section[data-part="figures"] dl > div'));
    out.figs = figs.map((d) => ({ left: Math.round(R(d).left), top: Math.round(R(d).top) }));
    const bar2 = q('main section[data-part="allocationBar"] [role="img"]');
    out.alloc = bar2 ? bar2.getAttribute('aria-label') || '' : null;
    out.rows = Array.from(document.querySelectorAll('main section.ip-inv')).map((s) => {
      const im = s.querySelector('figure.ip-inv-pic img');
      const nm = s.querySelector('.ip-inv-name');
      const cells = Array.from(s.querySelectorAll('.ip-inv-figs > div')).slice(0, 3);
      return {
        pic: im ? { w: R(im).width, h: R(im).height, left: R(im).left } : null,
        name: nm ? { left: R(nm).left } : null,
        figs: cells.map((c) => ({ w: Math.round(R(c).width * 10) / 10, align: getComputedStyle(c.querySelector('dd') || c).textAlign }))
      };
    });
    return out;
  }, COLOUR_KIT.toString());

/** The phone Home's measures (390). */
const phoneHome = (fr) =>
  ev(fr, () => {
    const R = (el) => el.getBoundingClientRect();
    const bar = document.querySelector('.ip-bar');
    const shown = (el) => {
      const s = getComputedStyle(el);
      const r = R(el);
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 1 && r.height > 1;
    };
    const railDrawn = !!bar && shown(bar) && R(bar).height >= innerHeight - 1 && R(bar).width >= 200;
    const wide = Array.from(document.querySelectorAll('body *'))
      .filter((el) => shown(el) && !el.closest('#demo, dialog:not([open])'))
      .filter((el) => R(el).right > innerWidth + 1 || R(el).left < -1)
      // inside a box that scrolls sideways on its own and itself fits (the phone tab strip): not wider than the page
      .filter((el) => {
        for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
          const ox = getComputedStyle(e).overflowX;
          if ((ox === 'auto' || ox === 'scroll' || ox === 'hidden' || ox === 'clip') && R(e).right <= innerWidth + 1 && R(e).left >= -1) return false;
        }
        return true;
      })
      .filter((el) => getComputedStyle(el).position !== 'fixed' || R(el).width > 0)
      .slice(0, 5)
      .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).trim().split(/\s+/).join('.')} ${Math.round(R(el).left)}..${Math.round(R(el).right)}`);
    const rows = Array.from(document.querySelectorAll('main section.ip-inv')).map((s) => {
      const im = s.querySelector('figure.ip-inv-pic img');
      const nm = s.querySelector('.ip-inv-name');
      const cells = Array.from(s.querySelectorAll('.ip-inv-figs > div')).slice(0, 3);
      return { pic: im ? R(im).width : 0, nameBottom: nm ? R(nm).bottom : 0, figs: cells.map((c) => ({ w: Math.round(R(c).width), top: Math.round(R(c).top), left: Math.round(R(c).left) })) };
    });
    return { railDrawn, wide, rows };
  });

/** Every text node not over a photo: its colour against its effective ground (the nearest opaque background). */
const textGrounds = (fr) =>
  ev(fr, (kit) => {
    const K = new Function(`return (${kit})()`)();
    const out = [];
    const pics = Array.from(document.querySelectorAll('[data-slot] img, .auth-art img, .auth-art')).map((i) => i.getBoundingClientRect());
    const over = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    const ground = (el) => {
      let e = el;
      while (e) {
        const s = getComputedStyle(e);
        if (s.backgroundImage && s.backgroundImage !== 'none' && !/gradient/.test(s.backgroundImage)) return null;
        const c = K.rgb(s.backgroundColor);
        if (c) return c;
        e = e.parentElement;
      }
      return K.rgb(getComputedStyle(document.documentElement).backgroundColor) || 'rgb(255, 255, 255)';
    };
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      const el = n.parentElement;
      if (!el || el.closest('script, style, #demo, .sr-only, .vh, [aria-hidden="true"], dialog:not([open])')) continue;
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.right < 0) continue;
      if (s.clipPath && /inset\(50%\)/.test(s.clipPath)) continue;
      if (pics.some((p) => over(r, p))) continue;
      const g = ground(el);
      if (!g) continue;
      const size = parseFloat(s.fontSize);
      const bold = parseInt(s.fontWeight, 10) >= 700;
      out.push({ text: n.nodeValue.trim().slice(0, 40), color: K.rgb(s.color), ground: g, need: size >= 24 || (bold && size >= 18.66) ? 3 : 4.5 });
    }
    return out;
  }, COLOUR_KIT.toString());

/** The mast of a screen: { frame: rail and header boxes } or { flow: its head across the top, its colour and the rail's }. */
const mastOf = (fr, frame) =>
  ev(fr, ({ frame, kit }) => {
    const K = new Function(`return (${kit})()`)();
    const R = (el) => el.getBoundingClientRect();
    const shown = (el) => {
      if (!el) return false;
      const s = getComputedStyle(el);
      const r = R(el);
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 1 && r.height > 1;
    };
    if (frame) {
      const bar = document.querySelector('.ip-bar');
      const head = document.querySelector('.ip-head');
      const ask = document.querySelector('.ip .help-entry');
      const rail = shown(bar) && R(bar).width >= 200 && R(bar).height >= innerHeight - 1 ? { w: R(bar).width, left: R(bar).left, position: getComputedStyle(bar).position } : null;
      // measured with the page at its top (a sticky header reads where it stands, not where it is stuck), then put back
      const y = scrollY;
      window.scrollTo(0, 0);
      const top = ask && shown(ask) ? Math.round(R(ask).top) : -1;
      const headTop = head ? Math.round(R(head).top) : -1;
      window.scrollTo(0, y);
      return { rail, headTop, askTop: top, width: innerWidth };
    }
    const heads = Array.from(document.querySelectorAll('.pt-auth .pt-head, .pt-auth .ip-fl-head, .ip-si > .pt-head, .es-doc-sign .pt-head, .pt-head')).filter(shown);
    const h = heads[0] || null;
    if (!h) return { head: null };
    const r = R(h);
    // the rail's colour as the layout draws it (the side rail's token for the Header color in force)
    const p = document.createElement('div');
    p.className = 'ip-bar';
    const host = document.createElement('div');
    host.className = 'ip pt';
    host.style.cssText = 'position:absolute;left:-9999px;top:0;width:10px;height:10px;overflow:hidden';
    host.appendChild(p);
    document.body.appendChild(host);
    const want = K.token('--ipo-rail', p);
    host.remove();
    let e = h;
    let bg = '';
    while (e && !bg) {
      bg = K.rgb(getComputedStyle(e).backgroundColor);
      e = e.parentElement;
    }
    return { head: { top: Math.round(r.top + scrollY), w: Math.round(r.width), bg }, want, width: innerWidth };
  }, { frame, kit: COLOUR_KIT.toString() });

/**
 * Every ledger (a stacked table, .tbl-stack) in main: each body row's shown cells grouped into lines (cells whose vertical
 * extents overlap share a line); a row drawn on more than two lines is listed.
 */
const ledgerLines = (fr) =>
  ev(fr, () => {
    const shown = (el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0;
    };
    const tables = Array.from(document.querySelectorAll('main table.tbl-stack')).filter(shown);
    const bad = [];
    let rows = 0;
    tables.forEach((t, ti) => {
      Array.from(t.querySelectorAll('tbody tr')).filter(shown).forEach((tr, ri) => {
        rows++;
        // a line: cells whose vertical extents overlap (a centred button beside its figures is on their line)
        const boxes = Array.from(tr.children).filter(shown).map((c) => c.getBoundingClientRect()).sort((a, b) => a.top - b.top);
        let lines = 0;
        let bottom = -1e9;
        boxes.forEach((r) => {
          if (r.top >= bottom - 1) {
            lines++;
            bottom = r.bottom;
          } else bottom = Math.max(bottom, r.bottom);
        });
        if (lines > 2) bad.push(`table ${ti + 1} row ${ri + 1} "${(tr.children[0] || tr).textContent.trim().slice(0, 24)}": ${lines} lines`);
      });
    });
    return { tables: tables.length, rows, bad };
  });

const titleFace = (fr) =>
  ev(fr, () => {
    const shown = (el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 1 && r.height > 1;
    };
    const h = Array.from(document.querySelectorAll('main h1, .pt-auth h1, h1, .pt-title')).filter(shown)[0];
    const want = getComputedStyle(document.body).getPropertyValue('--font-display').split(',')[0].replace(/['"]/g, '').trim();
    if (!h) return { none: true, want };
    return { text: h.textContent.trim().slice(0, 40), face: getComputedStyle(h).fontFamily.split(',')[0].replace(/['"]/g, '').trim(), want };
  });

/* ---------- the parts ---------- */
const parts = {
  async home({ check, S }) {
    // desktop
    {
      const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size: 'desktop', photos: 'mock' });
      try {
        await A.page.screenshot({ path: path.join(OUT(), 'home-desktop.png') });
        await A.page.screenshot({ path: path.join(OUT(), 'home-desktop-full.png'), fullPage: true });
        const m = await deskHome(fr);
        const r = m.rail;
        check(`1280: the side rail is 248-264px wide, position sticky, as tall as the viewport, at the left edge (${r ? `${r.w}x${r.h}, ${r.position}, left ${r.left}, viewport ${r.vh}` : 'no .ip-bar'})`, !!r && r.w >= 248 && r.w <= 264 && r.position === 'sticky' && Math.abs(r.h - r.vh) <= 1 && Math.abs(r.left) <= 1, r);
        check(`1280: the rail's background is the layout's dark ground --lay-dark (${r ? `${r.bg} vs ${r.dark}` : '-'})`, !!r && !!r.bg && r.bg === r.dark, r);
        const lk = m.lockup;
        const lr = lk && r ? Math.round(ratio(lk.color, r.bg) * 100) / 100 : 0;
        check(`1280: the lockup sits in the rail, the dark variant (ip-lock-dark), legible on the rail (${lk ? `${lk.inRail}, ${lk.lockDark}, ${lr}:1` : 'no lockup'})`, !!lk && lk.inRail && lk.lockDark && lr >= 4.5, lk);
        const t = m.tabs;
        const vertical = t.n >= 5 && new Set(t.lefts).size === 1 && t.tops.every((y, i) => i === 0 || y > t.tops[i - 1]);
        check(`1280: the tabs are a vertical list inside the rail (${t.n} tabs, lefts ${Array.from(new Set(t.lefts)).join('/')}, in rail ${t.inRail})`, vertical && t.inRail, t);
        check(`1280: the current tab is marked in --lay-accent-on-dark (${m.marker ? `${m.marker.left} vs ${m.marker.want}` : 'no current tab'})`, !!m.marker && !!m.marker.want && m.marker.left === m.marker.want, m.marker);
        const tp = m.top;
        check(`1280: Ask me anything and the investor sit in the top bar right of the rail (${tp.ask ? Math.round(tp.ask.left) : '-'} / ${tp.who ? Math.round(tp.who.left) : '-'} >= ${Math.round(tp.railRight)}, tops ${tp.ask ? Math.round(tp.ask.top) : '-'} / ${tp.who ? Math.round(tp.who.top) : '-'})`, !!tp.ask && !!tp.who && tp.ask.left >= tp.railRight && tp.who.left >= tp.railRight && tp.ask.top < 80 && tp.who.top < 80, tp);
        check(`1280: the total in the display face at 56px (${m.total ? `${m.total.face} ${m.total.size}px, display ${m.total.want}` : 'no total'})`, !!m.total && Math.abs(m.total.size - 56) <= 0.5 && m.total.face === m.total.want, m.total);
        const xs = new Set(m.figs.map((f) => f.left));
        const ys = new Set(m.figs.map((f) => f.top));
        check(`1280: the four figures in two columns and two rows beside the total (${m.figs.length} figures, ${xs.size} columns, ${ys.size} rows, all right of ${m.total ? Math.round(m.total.right) : '-'})`, m.figs.length === 4 && xs.size === 2 && ys.size === 2 && !!m.total && m.figs.every((f) => f.left >= m.total.right - 1), m.figs);
        const want = await ev(fr, () => {
          const NS = window.CVPortal;
          const K = NS.portalKit.homeParts;
          const mm = NS.layout.model(K.vm(), K.viewer());
          const dec = (s) => {
            const t = document.createElement('textarea');
            t.innerHTML = String(s == null ? '' : s);
            return t.value;
          };
          return mm.investments.map((i) => [dec(i.name), dec(i.value)]);
        });
        const miss = want.filter(([n, v]) => m.alloc === null || m.alloc.indexOf(n) < 0 || m.alloc.indexOf(v) < 0);
        check(`1280: the allocation bar is role=img, its label naming every investment and its value (${m.alloc === null ? 'no bar' : miss.length ? `missing ${miss.map((x) => x[0]).join(', ')}` : `${want.length} named`})`, m.alloc !== null && want.length > 0 && miss.length === 0, { label: m.alloc, want });
        const rowFails = [];
        m.rows.forEach((row, i) => {
          if (!row.pic) return rowFails.push(`row ${i + 1}: no photo`);
          if (Math.abs(row.pic.w - 88) > 1) rowFails.push(`row ${i + 1}: photo ${row.pic.w}px wide`);
          if (!row.name || row.pic.left >= row.name.left) rowFails.push(`row ${i + 1}: photo not left of the name`);
          if (row.figs.length !== 3) return rowFails.push(`row ${i + 1}: ${row.figs.length} figures`);
          if (row.figs.some((f) => f.align !== 'right' && f.align !== 'end')) rowFails.push(`row ${i + 1}: figures not right-aligned (${row.figs.map((f) => f.align).join('/')})`);
          if (Math.max(...row.figs.map((f) => f.w)) - Math.min(...row.figs.map((f) => f.w)) > 1) rowFails.push(`row ${i + 1}: figure columns ${row.figs.map((f) => f.w).join('/')}px`);
        });
        check(`1280: each holding row: its photo 88px wide left of the name, three figures right-aligned in equal columns (${m.rows.length} rows; ${rowFails.slice(0, 3).join(' | ') || 'all hold'})`, m.rows.length >= 3 && rowFails.length === 0, rowFails);
        check('1280: no script error', A.errors.length === 0, errs(A));
      } finally {
        await close(A);
      }
    }
    // phone
    {
      const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size: 'phone', photos: 'mock' });
      try {
        await A.page.screenshot({ path: path.join(OUT(), 'home-phone.png') });
        await A.page.screenshot({ path: path.join(OUT(), 'home-phone-full.png'), fullPage: true });
        const m = await phoneHome(fr);
        check(`390: no rail drawn (${m.railDrawn ? 'drawn' : 'none'})`, !m.railDrawn, m.railDrawn);
        check(`390: no element wider than the viewport (${m.wide.length ? m.wide.join(' | ') : 'none'})`, m.wide.length === 0, m.wide);
        const rowFails = [];
        m.rows.forEach((row, i) => {
          if (Math.abs(row.pic - 72) > 1) rowFails.push(`row ${i + 1}: photo ${row.pic}px wide`);
          if (row.figs.length !== 3) return rowFails.push(`row ${i + 1}: ${row.figs.length} figures`);
          if (new Set(row.figs.map((f) => f.top)).size !== 1 || new Set(row.figs.map((f) => f.left)).size !== 3) rowFails.push(`row ${i + 1}: figures not in one row of three`);
          if (Math.max(...row.figs.map((f) => f.w)) - Math.min(...row.figs.map((f) => f.w)) > 1) rowFails.push(`row ${i + 1}: columns ${row.figs.map((f) => f.w).join('/')}px`);
          if (row.figs.some((f) => f.top < row.nameBottom - 1)) rowFails.push(`row ${i + 1}: figures not under the name`);
        });
        check(`390: each holding row: its photo 72px wide, the three figures in three equal columns under the name (${m.rows.length} rows; ${rowFails.slice(0, 3).join(' | ') || 'all hold'})`, m.rows.length >= 3 && rowFails.length === 0, rowFails);
        check('390: no script error', A.errors.length === 0, errs(A));
      } finally {
        await close(A);
      }
    }
    // the mockup's own pictures beside the shots
    const MS = path.join(Z.MOCK, 'shots');
    [['h-desk.png', 'mock-desktop.png'], ['h-desk-full.png', 'mock-desktop-full.png'], ['h-phone.png', 'mock-phone.png'], ['h-phone-full.png', 'mock-phone-full.png']].forEach(([a, b]) => {
      if (fs.existsSync(path.join(MS, a))) fs.copyFileSync(path.join(MS, a), path.join(OUT(), b));
    });
    check(`the shot pair saved beside the mockup's (${OUT()})`, ['home-desktop.png', 'home-phone.png', 'mock-desktop.png', 'mock-phone.png'].every((f) => fs.existsSync(path.join(OUT(), f))), OUT());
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
            const msg = String(e && e.message).split('\n')[0];
            if (/^NOTE|not here|no open offering/i.test(msg)) console.log(`NOTE ${label}: ${msg}`);
            else check(`${label}: opened`, false, msg);
            continue;
          }
          try {
            await A.page.screenshot({ path: path.join(OUT(), `${screen}-${size}-${appearance}.png`) });
            const body = await ev(fr, () => document.body.className.split(/\s+/));
            check(`${label}: body lay lay-office`, body.indexOf('lay') >= 0 && body.indexOf('lay-office') >= 0, body.join(' '));
            // the signer's view (esign) is drawn inside the investor frame: a page holding .ip takes the frame's mast
            const inFrame = frame || (await ev(fr, () => !!document.querySelector('.ip')));
            const mast = await mastOf(fr, inFrame);
            if (inFrame) {
              const ok = size === 'desktop' ? !!mast.rail && mast.rail.position === 'sticky' && mast.rail.w >= 248 && mast.rail.w <= 264 && Math.abs(mast.rail.left) <= 1 : !mast.rail && mast.headTop <= 1;
              check(`${label}: the mast (${size === 'desktop' ? 'the side rail' : 'no rail, the header across the top'}: ${mast.rail ? `rail ${mast.rail.w}px ${mast.rail.position}` : `no rail, header at ${mast.headTop}`})`, ok, mast);
            } else {
              const h = mast.head;
              const ok = !!h && h.top <= 1 && h.w >= mast.width - 2 && !!mast.want && h.bg === mast.want;
              check(`${label}: the head across the top in the rail's colour (${h ? `top ${h.top}, ${h.w}px of ${mast.width}, ${h.bg} vs ${mast.want || 'unset'}` : 'no head'})`, ok, mast);
            }
            const tf = await titleFace(fr);
            if (tf.none) console.log(`NOTE ${label}: no page title (h1) drawn`);
            else check(`${label}: the page title "${tf.text}" in the display family (${tf.face} vs ${tf.want})`, !!tf.want && tf.face === tf.want, tf);
            const f = await Y.floors(fr, { current: frame, focus: size !== 'tablet', motion: size === 'desktop' });
            check(`${label}: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
            const tg = await textGrounds(fr);
            const low = tg.map((x) => Object.assign(x, { ratio: Math.round(ratio(x.color, x.ground) * 100) / 100 })).filter((x) => x.ratio < x.need);
            check(`${label}: every text node meets 4.5:1 on its ground (${tg.length} measured, ${low.length} under: ${low.slice(0, 2).map((x) => `"${x.text}" ${x.ratio}:1`).join(', ') || 'none'})`, low.length === 0, low.slice(0, 5));
            const o = await Z.overflow(fr);
            check(`${label}: no sideways scroll (${o})`, o <= 0, o);
            if (size === 'phone') {
              const lg = await ledgerLines(fr);
              if (lg.rows) {
                const long = lg.bad;
                check(`${label}: every ledger row on the phone is at most two lines, the name then the figures (${lg.rows} rows in ${lg.tables} ledgers; ${long.length} longer${long.length ? ': ' + long.slice(0, 2).join(' | ') : ''})`, long.length === 0, long.slice(0, 5));
              }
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
        const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size });
        try {
          const who = await ev(fr, async () => {
            const NS = window.CVPortal;
            const inv = NS.state.ws.investors.find((i) => !i.positions || !i.positions.length);
            if (!inv) return '';
            NS.state.viewer = inv.id;
            location.hash = 'overview';
            NS.app.render();
            await new Promise((r) => setTimeout(r, 700));
            return inv.title || inv.id;
          });
          if (!who) {
            console.log(`NOTE new subscriber ${W[size]}: the sample has no investor without positions; skipped`);
            continue;
          }
          await A.page.screenshot({ path: path.join(OUT(), `home-newsub-${size}.png`), fullPage: true });
          const r = await ev(fr, () => {
            const home = document.querySelector('.ip-home[data-layout="office"]');
            return { home: !!home, part: !!(home && home.querySelector('[data-part="newSubscriber"]')), office: !!(home && home.querySelector('.ipo-grid')) };
          });
          check(`new subscriber ${W[size]} (${who}): Home draws P.newSubscriber inside the layout (${JSON.stringify(r)})`, r.home && r.part && r.office, r);
          const f = await Y.floors(fr, { current: true, focus: false, motion: false });
          check(`new subscriber ${W[size]}: floors (${f.length ? f.slice(0, 3).join(' | ') : 'none failed'})`, f.length === 0, f);
          const o = await Z.overflow(fr);
          check(`new subscriber ${W[size]}: no sideways scroll (${o})`, o <= 0, o);
          check(`new subscriber ${W[size]}: no script error`, A.errors.length === 0, errs(A));
        } finally {
          await close(A);
        }
      }
    }
  },

  async nophoto({ check, S }) {
    for (const photos of ['none', 'broken']) {
      for (const size of ['desktop', 'phone']) {
        const label = `${photos} ${W[size]}`;
        const { A, fr } = await Z.open(S, { layout: KEY, screen: 'home', size, photos });
        try {
          await fr.waitForTimeout(600);
          await A.page.screenshot({ path: path.join(OUT(), `home-nophoto-${photos}-${size}.png`), fullPage: true });
          const g = await ev(fr, () => {
            const main = document.querySelector('main');
            const R = (el) => el.getBoundingClientRect();
            const rows = Array.from(document.querySelectorAll('main section.ip-inv')).map((s) => {
              const nm = s.querySelector('.ip-inv-name');
              const pad = parseFloat(getComputedStyle(s).paddingLeft) || 0;
              return {
                nopic: s.classList.contains('ip-nopic'),
                pic: !!s.querySelector('figure, img'),
                nameAtEdge: !!nm && R(nm).left - (R(s).left + pad) <= 1,
                figs: Array.from(s.querySelectorAll('.ip-inv-figs dd.ip-num')).filter((d) => R(d).width > 0 && d.textContent.trim()).length
              };
            });
            return { slots: main ? main.querySelectorAll('[data-slot]').length : -1, rows };
          });
          const empty = await Z.emptyBlocks(fr);
          check(`${label}: no [data-slot] in main (${g.slots})`, g.slots === 0, g.slots);
          check(`${label}: no empty block (${empty.length ? empty.slice(0, 3).join(', ') : 'none'})`, empty.length === 0, empty);
          const bad = g.rows.map((r, i) => (!r.nopic || r.pic || !r.nameAtEdge || r.figs < 3 ? `row ${i + 1}: ${JSON.stringify(r)}` : '')).filter(Boolean);
          check(`${label}: every holding row carries ip-nopic, draws no picture, its name at the row's edge and its three figures (${g.rows.length} rows; ${bad.slice(0, 2).join(' | ') || 'all hold'})`, g.rows.length >= 3 && bad.length === 0, bad);
          check(`${label}: no script error`, A.errors.length === 0, errs(A));
        } finally {
          await close(A);
        }
      }
    }
  }
};

L.runParts(parts, { name: 'LAYOUT PRIVATE OFFICE', unit: 'parts', flag: '--only', browser: true });
