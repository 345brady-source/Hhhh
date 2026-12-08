// gate: browser
// last "INVESTOR PAGES LOOK: PASS (parts run: 5)"
// Plan 18-07 (UI-01, UI-07, UI-09, UI-10, UI-11; D-06, D-07, D-15; 18-UI-SPEC §6.2 Home, §7.2-§7.7, §7.11, §11 investor
// rows): the investor's pages in the regal look, measured in the portal itself, in the sandboxed frame that refuses every
// connection (lib18.framedAt), Kestrel Bay on diy.html as the sample investor (lib10 sample), clock 2026-11-27 with the
// seeded random numbers (lib18.freeze). Chromium with the iPhone 13 profile stands in for WebKit on the phone (the NOTE line
// says so). The base tree (P18_BASE, else P18_BASE_COMMIT) gives the values the restyle must keep: the Portfolio sentence,
// its sums, the chart's label and tooltip texts, the hold bars' words and every word of the pages part.
// Parts (each at 1280x800 and on the iPhone profile):
//   home     Home's Portfolio panel: inside .pf-bars (role=img, aria-label equal to the base tree's) two ladder tracks 16px
//            tall with a 1px --color-ink border; row 1's contributed fill / track = paid / scale, row 2's distributed and
//            current value segments = dist / scale and value / scale (scale = max(commitment, distributed + value), the
//            base's own sums, read from its sentence) within 0.5%; a 2px ink marker at the commitment (row 1) and at the
//            contributed amount (row 2); each visible label in .pf-bars is a figure-row label plus its figure-row amount;
//            the figure row's four figures in the firm's display face, 20-40px, single-line, their text boxes pairwise
//            disjoint, on a 1px --color-rule top hairline; the Total value line and "As of" in italic in the display face
//            (Phase 19 (19-43): the samples' pair is 'layout', so the expected face is the one brand.js fontOf applies; the
//            Brygada stand-in is kept.)
//            (plan 19-03, OQ-5: the display face is the tenant's pair as brand.js apply() resolves it, FONTS[t.font] else
//            Brygada & Ysabeau: Bona Nova for the self-serve standard pair, Brygada 1918 on the managed edition and for
//            firms that chose the Brygada pair; stand-ins: a sans face forced on the figure row and on the Total value
//            line must be refused, and with the firm's pair set to 'brygada' the same lines must read Brygada 1918); the notice panel with a 4px
//            --brand-fill left border; desktop: the side column right of the main column; phone: figures 2x2, the side
//            column below the main column
//   ledgers  the investor ledgers (.tbl-stack) on Home, Investments, one investment, portfolio, Distributions and Documents
//            (its tax document rows, and "Electronic delivery of tax documents" shown by giving the firm's tax contact,
//            W-4): desktop: heads in Ysabeau SC on a 1px --color-ink rule; row cells on 1px dotted --color-rule-dot rules,
//            the last row without; td.num right-aligned, tabular-nums, nowrap; totals 600 under a 1px ink rule and over a
//            3px double ink rule ("Total" in Ysabeau SC). Phone: each row a block, each labelled cell's ::before equal to
//            its data-label in Ysabeau SC and the cell one line (label, dotted leader, content flush right), no cell cut,
//            row actions 44px tall, the document 390px wide. Both: the hold bars 4px rules
//            (--color-band-2 track, --brand-fill fill) with the base tree's words
//   chart    Distributions' column chart: the base tree's aria-label; rect columns 16px in --accent, the latest 20px in
//            --brand-fill; one value above each column (the latest only on the phone), each the label's amount for that
//            column in charts.js compact form; one 1px --color-ink baseline; no gridlines, tick labels or axis box; column
//            labels Ysabeau SC 12px; focus, ArrowLeft, ArrowLeft, ArrowRight move the tooltip with the base tree's texts
//   pages    diy.html: Documents and Updates each a list panel (rows on 1px dotted --color-rule-dot rules, the last
//            without; titles in the firm's display face (as in home) 16px; dates Ysabeau SC 14px --color-ink-3); Account and preferences as sections
//            in panels, heads on a 1px --color-rule line, rows on dotted rules, no panel inside a panel, the appearance
//            setting present, choice rows bordered (--color-edge), 44px or taller, --radius-inner, the selected one ringed
//            in --brand-fill; sign-in: the form in one panel (the only one), the plate at its right on the desktop; the
//            tax document link (#taxdoc-<token>) and the co-investor link (#co-<token>), no server: the message a panel;
//            sign-in, taxdoc and co: words and actions equal the base tree's (lib18.record, screens18.compare with rule
//            C2 only: 18-09 moved the footer Help into the header as Ask me anything; nothing else may differ). index.html: subscribe-<id> (the first offering set to raising, as SAME SCREENS does): terms,
//            documents and the form each a panel; fields 40px (44px on the phone) with 16px text; labels 14px 600.
//            Phone: the document 390px wide. Screenshots also at 768x1024 (Home, Investments, Distributions, Documents,
//            Account, sign-in; not measured)
//   garish   (W-5) the firm's primary set to #39FF14 in the frame (NS.brand.apply), on the desktop and the phone: on
//            Home, Investments and Distributions --brand-fill computes exactly #377B2F; no element filled with it (background,
//            gradient or svg fill; chart columns and hold rules included) is both taller than 48px and wider than 24px;
//            primary buttons filled with it, text >= 4.5:1; panel links compute it
// LOOK18_DOM=<folder>: each part saves page.content() of every screen it measures there, at its size (sloplint18 reads it).
// Screenshots: P6_OUT/look-investor-pages (and the owner's set, P6_SHOTS).
//   P18_BASE_COMMIT=<commit> NODE_PATH=$(npm root -g) node look-investor-pages.js [--only home,ledgers,chart,pages,garish]
// The last line is "INVESTOR PAGES LOOK: PASS (parts run: N)" or "INVESTOR PAGES LOOK: FAIL (parts run: N) - <parts>".
const fs = require('fs');
const path = require('path');
const X = require('./lib18.js');

const L = X.L;
const T = X.T;
const DAY = '2026-11-27';
const SIZES = ['desktop', 'phone'];
const OUT = () => {
  const d = path.join(L.OUT, 'look-investor-pages');
  fs.mkdirSync(d, { recursive: true });
  return d;
};

L.describeShots([
  [/^home-desktop\.png$/, 'Investor Home at 1280x800: head, notice panel, Portfolio panel with the capital ladder and figure row (this tree)'],
  [/^home-desktop-full\.png$/, 'Investor Home at 1280 wide, full length: main column and side column (this tree)'],
  [/^home-phone\.png$/, 'Investor Home on the phone (390x844): the top of the page (this tree)'],
  [/^home-phone-full\.png$/, 'Investor Home on the phone, full length: Portfolio ladder, 2x2 figures, side column below (this tree)'],
  [/^base-home-(desktop|phone)-full\.png$/, 'Investor Home, full length, on the start commit (before this plan)'],
  [/^(investments|one-investment|portfolio|distributions|documents|updates|account|preferences|sign-in|taxdoc|co|subscribe|garish-home|overview)-(desktop|phone|tablet)(-full)?\.png$/, 'An investor page in the regal look (this tree); desktop 1280x800, phone 390x844, tablet 768x1024; -full is the whole length']
]);

/* ---------- trees ---------- */
let baseP = null;
const made = [];
function base() {
  if (!baseP)
    baseP = (async () => {
      const t = X.baseRoot();
      made.push(t);
      const srv = await X.serveDir(t.dir);
      return { name: 'base tree', dir: t.dir, origin: srv.origin, srv };
    })();
  return baseP;
}
const here = (S) => ({ name: 'this tree', dir: X.ROOT, origin: S.origin });

/* ---------- the walk ---------- */
/** The sample investor signed in on `page` of `tree`, at `size`; prep(fr) runs before the first route. */
async function openAs(S, size, tree, o) {
  o = o || {};
  const { A, fr } = await X.framedAt(S, size, { page: o.page || 'diy.html', root: tree.dir, origin: tree.origin, freeze: DAY });
  await T.sample(fr, { role: 'investor' });
  if (o.prep) await o.prep(fr);
  return { A, fr };
}
/** Plan 19-03: the firm's display face as brand.js apply() resolves it, checked against the --font-display the page computes.
 *  Phase 19 (19-43): the samples' pair is 'layout', so the expected face is the one brand.js fontOf applies; the Brygada
 *  stand-in is kept. (Before: FONTS[tenant.font], else FONTS.brygada.) */
async function displayFace(fr) {
  return fr.evaluate(() => {
    const NS = window.CVPortal;
    const B = NS.brand;
    const f = B.fontOf(NS.state.ws.tenant);
    const first = (v) => String(v || '').split(',')[0].trim().replace(/^['"]|['"]$/g, '');
    return { face: first(f.display), applied: first(getComputedStyle(document.documentElement).getPropertyValue('--font-display')), font: NS.state.ws.tenant.font };
  });
}
const faceRe = (face) => new RegExp(`^"?${String(face).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"?(,|$)`);
async function go(fr, h, wait) {
  await fr.evaluate((h) => (location.hash = h), h);
  await fr.waitForTimeout(wait || 700);
}
/** The viewport, then the whole frame's length, as two screenshots. */
async function shots(A, fr, name) {
  await fr.evaluate(() => window.scrollTo(0, 0));
  await fr.waitForTimeout(150);
  await A.page.screenshot({ path: path.join(OUT(), `${name}.png`) });
  const vp = A.page.viewportSize();
  const h = await fr.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));
  await A.page.setViewportSize({ width: vp.width, height: Math.min(Math.max(h, vp.height), 8000) });
  await fr.waitForTimeout(300);
  const file = path.join(OUT(), `${name}-full.png`);
  await A.page.screenshot({ path: file });
  await A.page.setViewportSize(vp);
  await fr.waitForTimeout(300);
}
async function baseShot(A, fr, name) {
  const vp = A.page.viewportSize();
  const h = await fr.evaluate(() => document.documentElement.scrollHeight);
  await A.page.setViewportSize({ width: vp.width, height: Math.min(Math.max(h, vp.height), 8000) });
  await fr.waitForTimeout(300);
  await A.page.screenshot({ path: path.join(OUT(), `base-${name}-full.png`) });
  await A.page.setViewportSize(vp);
}
async function saveDom(fr, name) {
  const dir = process.env.LOOK18_DOM;
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, `investor-${name}.html`), await fr.content());
}

/* ---------- measures ---------- */
/** Computed colours of tokens, read inside .pt (the investor's token scope), plus the two radii. */
const tokens = (fr, names) =>
  fr.evaluate((names) => {
    const host = document.querySelector('#view .pt') || document.body;
    const p = document.createElement('i');
    host.appendChild(p);
    const out = {};
    for (const n of names) {
      p.style.color = '';
      p.style.color = `var(${n})`;
      out[n] = getComputedStyle(p).color;
    }
    p.style.borderRadius = 'var(--radius-panel)';
    out.radiusPanel = getComputedStyle(p).borderTopLeftRadius;
    p.style.borderRadius = 'var(--radius-inner)';
    out.radiusInner = getComputedStyle(p).borderTopLeftRadius;
    p.remove();
    return out;
  }, names);
const COLORS = ['--color-ink', '--color-ink-2', '--color-ink-3', '--color-rule', '--color-rule-dot', '--color-panel', '--color-band-2', '--color-edge', '--brand-fill', '--brand-fill-ink', '--accent', '--color-steel'];

/** The base sentence: "<paid> contributed of <commit> committed. <dist> distributed, and holdings valued at <value>." in cents. */
function sums(label) {
  const m = /^(\S+) contributed of (\S+) committed\. (\S+) distributed, and holdings valued at (\S+)\.$/.exec(String(label || ''));
  if (!m) return null;
  const c = (s) => Math.round(Number(s.replace(/[$,]/g, '')) * 100);
  const x = { paid: c(m[1]), commit: c(m[2]), dist: c(m[3]), value: c(m[4]) };
  x.scale = Math.max(x.commit, x.dist + x.value, 1);
  return x;
}

function measureHome() {
  const q = (s, r) => Array.from((r || document).querySelectorAll(s));
  const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const squash = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
  };
  const bars = document.querySelector('#main .pf-bars');
  const out = { bars: !!bars };
  if (bars) {
    out.role = bars.getAttribute('role');
    out.label = bars.getAttribute('aria-label');
    out.tracks = q('.lad-track', bars).map((t) => {
      const s = getComputedStyle(t);
      const r = t.getBoundingClientRect();
      const inner = { left: r.left + t.clientLeft, width: t.clientWidth };
      const seg = (el) => {
        if (!el) return null;
        const b = el.getBoundingClientRect();
        return { start: (b.left - inner.left) / inner.width, size: b.width / inner.width, bg: getComputedStyle(el).backgroundColor, img: getComputedStyle(el).backgroundImage };
      };
      const marks = q('.lad-mark', t).map((m) => {
        const ms = getComputedStyle(m);
        const b = m.getBoundingClientRect();
        const w = parseFloat(ms.borderLeftWidth) || b.width;
        return { at: (b.left + w / 2 - inner.left) / inner.width, width: w, color: parseFloat(ms.borderLeftWidth) ? ms.borderLeftColor : ms.backgroundColor, height: b.height };
      });
      return {
        height: r.height,
        borders: ['top', 'right', 'bottom', 'left'].map((k) => `${s.getPropertyValue(`border-${k}-width`)} ${s.getPropertyValue(`border-${k}-style`)} ${s.getPropertyValue(`border-${k}-color`)}`),
        innerWidth: inner.width,
        paid: seg(t.querySelector('.lad-paid')),
        dist: seg(t.querySelector('.lad-dist')),
        val: seg(t.querySelector('.lad-val')),
        marks
      };
    });
    out.labels = q('.lad-lab > *', bars).filter(vis).map((el) => squash(el.textContent));
  }
  const kp = q('#main .kpis > div').map((d) => ({ dt: squash((d.querySelector('dt') || {}).textContent), dd: squash((d.querySelector('dd') || {}).textContent) }));
  out.pairs = kp.map((k) => `${k.dt} ${k.dd}`);
  out.figs = q('#main .kpis dd').map((dd) => {
    const s = getComputedStyle(dd);
    const rg = document.createRange();
    rg.selectNodeContents(dd);
    const lines = new Set(Array.from(rg.getClientRects()).filter((r) => r.width > 0).map((r) => Math.round(r.top)));
    const t = rg.getBoundingClientRect();
    return { text: squash(dd.textContent), family: s.fontFamily, size: parseFloat(s.fontSize), white: s.whiteSpace, lines: lines.size, cut: dd.scrollWidth > dd.clientWidth + 1, text_box: { left: t.left, right: t.right, top: t.top, bottom: t.bottom }, cell: box(dd.parentElement) };
  });
  const kpis = document.querySelector('#main .kpis');
  if (kpis) {
    const s = getComputedStyle(kpis);
    out.hair = `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`;
  }
  const foot = document.querySelector('#main .pf-foot');
  out.foot = foot ? { style: getComputedStyle(foot).fontStyle, family: getComputedStyle(foot).fontFamily, text: squash(foot.textContent) } : null;
  const asof = document.querySelector('#main .hm-asof');
  out.asof = asof ? { style: getComputedStyle(asof).fontStyle, family: getComputedStyle(asof).fontFamily } : null;
  const notices = document.querySelector('#main .notices');
  out.notice = notices ? (() => {
    const s = getComputedStyle(notices);
    return { left: `${s.borderLeftWidth} ${s.borderLeftStyle}`, color: s.borderLeftColor, radius: s.borderTopLeftRadius, others: ['top', 'right', 'bottom'].map((k) => s.getPropertyValue(`border-${k}-width`)) };
  })() : null;
  const main = document.querySelector('#main .hm-main');
  const side = document.querySelector('#main .hm-side');
  out.cols = main && side ? { main: box(main), side: box(side) } : null;
  out.sw = document.documentElement.scrollWidth;
  return out;
}

async function homePart(check, S, size) {
  const tag = `home ${size}`;
  const B = await base();
  let was = null;
  {
    const { A, fr } = await openAs(S, size, B);
    try {
      await go(fr, 'overview');
      was = await fr.evaluate(() => {
        const b = document.querySelector('#main .pf-bars');
        return b ? b.getAttribute('aria-label') : '';
      });
      await baseShot(A, fr, `home-${size}`);
    } finally {
      await A.context.close();
    }
  }
  const x = sums(was);
  check(`${tag}: the base tree's Portfolio sentence is read (${was})`, !!x, was);
  if (!x) return;

  const { A, fr } = await openAs(S, size, here(S));
  try {
    await go(fr, 'overview');
    await shots(A, fr, `home-${size}`);
    await saveDom(fr, `home-${size}`);
    const want = await tokens(fr, COLORS);
    const m = await fr.evaluate(measureHome);
    check(`${tag}: .pf-bars keeps role=img and the base tree's sentence as its aria-label`, m.bars && m.role === 'img' && m.label === was, { role: m.role, label: m.label, base: was });
    const tr = m.tracks || [];
    const inkB = `1px solid ${want['--color-ink']}`;
    check(`${tag}: two ladder tracks, each 16px tall with a 1px --color-ink border on four sides`, tr.length === 2 && tr.every((t) => Math.abs(t.height - 16) < 0.5 && t.borders.every((b) => b === inkB)), tr.map((t) => ({ height: t.height, borders: t.borders })));
    if (tr.length !== 2) return;
    const near = (a, b) => a != null && Math.abs(a - b) <= 0.005;
    const r1 = tr[0];
    const r2 = tr[1];
    const e = { paid: x.paid / x.scale, commit: x.commit / x.scale, dist: x.dist / x.scale, value: x.value / x.scale };
    check(`${tag}: row 1's contributed fill is paid / scale (${(e.paid * 100).toFixed(2)}%) within 0.5%, from the track's start, in --brand-fill`, !!r1.paid && near(r1.paid.size, e.paid) && near(r1.paid.start, 0) && r1.paid.bg === want['--brand-fill'], { measured: r1.paid, expected: e.paid, fill: want['--brand-fill'] });
    check(`${tag}: row 2's distributed segment is dist / scale (${(e.dist * 100).toFixed(2)}%) from the start, in the second colour (--accent)`, !!r2.dist && near(r2.dist.size, e.dist) && near(r2.dist.start, 0) && r2.dist.bg === want['--accent'], { measured: r2.dist, expected: e.dist, accent: want['--accent'] });
    check(`${tag}: row 2's current value segment is value / scale (${(e.value * 100).toFixed(2)}%) right after it, hatched in --brand-fill`, !!r2.val && near(r2.val.size, e.value) && near(r2.val.start, e.dist) && /repeating-linear-gradient/.test(r2.val.img) && r2.val.img.indexOf(want['--brand-fill']) >= 0, { measured: r2.val, expected: { start: e.dist, size: e.value } });
    const mark = (t, at) => t.marks.length === 1 && Math.abs(t.marks[0].width - 2) < 0.5 && t.marks[0].color === want['--color-ink'] && Math.abs(t.marks[0].at - at) <= Math.max(0.005, 1 / t.innerWidth);
    check(`${tag}: row 1 has one 2px --color-ink marker at the commitment (${(e.commit * 100).toFixed(2)}%)`, mark(r1, e.commit), r1.marks);
    check(`${tag}: row 2 has one 2px --color-ink marker at the contributed amount (${(e.paid * 100).toFixed(2)}%)`, mark(r2, e.paid), r2.marks);
    const labs = m.labels || [];
    const left = m.pairs.slice();
    const bad = labs.filter((l) => {
      const i = left.indexOf(l);
      if (i < 0) return true;
      left.splice(i, 1);
      return false;
    });
    check(`${tag}: each visible label in .pf-bars (${labs.length}) is a figure-row label plus its figure-row amount, the four of them`, labs.length === 4 && bad.length === 0 && left.length === 0, { labels: labs, figureRow: m.pairs });
    const figs = m.figs || [];
    const D = await displayFace(fr);
    const FACE = faceRe(D.face);
    check(`${tag}: the firm's display face as brand.js resolves it (font '${D.font}') is ${D.face}, the face the page applies (${D.applied})`, !!D.face && D.face === D.applied, D);
    const figOk = (f) => FACE.test(f.family) && f.size >= 20 - 0.01 && f.size <= 40 + 0.01 && f.white === 'nowrap' && f.lines === 1 && !f.cut;
    const badF = figs.filter((f) => !figOk(f));
    check(`${tag}: the figure row's four figures are in the display face (${D.face}), 20-40px, on one line, never cut`, figs.length === 4 && badF.length === 0, figs.map((f) => ({ text: f.text, family: f.family, size: f.size, lines: f.lines, white: f.white, cut: f.cut })));
    const overlap = [];
    for (let i = 0; i < figs.length; i++)
      for (let j = i + 1; j < figs.length; j++) {
        const a = figs[i].text_box;
        const b = figs[j].text_box;
        if (!(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top)) overlap.push(`${figs[i].text} / ${figs[j].text}`);
      }
    check(`${tag}: the four figures' text boxes are pairwise disjoint (never touching)`, figs.length === 4 && overlap.length === 0, overlap);
    check(`${tag}: the figure row sits on a 1px --color-rule top hairline`, m.hair === `1px solid ${want['--color-rule']}`, m.hair);
    const footOk = (x) => !!x && x.style === 'italic' && FACE.test(x.family);
    check(`${tag}: the Total value line is in italic in the display face (${D.face})`, footOk(m.foot), m.foot);
    check(`${tag}: the head's "As of" line is in italic in the display face (${D.face})`, footOk(m.asof), m.asof);
    // stand-ins (plan 19-03): a sans face forced on the figure row and the Total value line must be refused
    const sm = await fr.evaluate((fn) => {
      const st = document.createElement('style');
      st.id = 'p1903-standin';
      st.textContent = "#main .kpis dd, #main .pf-foot { font-family: 'Hanken Grotesk', system-ui, sans-serif !important; }";
      document.head.appendChild(st);
      const out = new Function(`return (${fn})()`)();
      st.remove();
      return out;
    }, measureHome.toString());
    const sf = sm.figs || [];
    check(`${tag}: stand-in, Hanken Grotesk forced on the figure row and the Total value line: both refused (${sf[0] && sf[0].family})`, sf.length === 4 && sf.every((f) => !figOk(f)) && !footOk(sm.foot), { figs: sf.map((f) => f.family), foot: sm.foot });
    // stand-in (plan 19-03): the firm set to the Brygada pair: the same lines must read Brygada 1918
    const bm = await fr.evaluate((fn) => {
      const NS = window.CVPortal;
      const t = NS.state.ws.tenant;
      const was = t.font;
      NS.brand.apply(Object.assign({}, t, { font: 'brygada' }));
      const out = new Function(`return (${fn})()`)();
      NS.brand.apply(Object.assign({}, t, { font: was }));
      return out;
    }, measureHome.toString());
    const BRY1 = faceRe('Brygada 1918');
    check(`${tag}: stand-in, the firm's pair set to 'brygada': the figure row, Total value and "As of" read Brygada 1918`, (bm.figs || []).length === 4 && bm.figs.every((f) => BRY1.test(f.family)) && !!bm.foot && BRY1.test(bm.foot.family) && !!bm.asof && BRY1.test(bm.asof.family), { figs: (bm.figs || []).map((f) => f.family), foot: bm.foot, asof: bm.asof });
    check(`${tag}: the notice panel has a 4px solid --brand-fill (${want['--brand-fill']}) left border, 1px on the other sides`, !!m.notice && m.notice.left === '4px solid' && m.notice.color === want['--brand-fill'] && m.notice.others.every((w) => w === '1px'), m.notice);
    if (size === 'desktop') {
      check(`${tag}: the side column stands right of the main column`, !!m.cols && m.cols.side.left >= m.cols.main.right - 0.5, m.cols);
    } else {
      const tops = new Set(figs.map((f) => Math.round(f.cell.top)));
      const lefts = new Set(figs.map((f) => Math.round(f.cell.left)));
      check(`${tag}: the figure row is 2x2 (two rows, two columns of cells)`, figs.length === 4 && tops.size === 2 && lefts.size === 2, figs.map((f) => f.cell));
      check(`${tag}: the side column sits below the main column`, !!m.cols && m.cols.side.top >= m.cols.main.bottom - 0.5, m.cols);
      check(`${tag}: the document is 390px wide`, m.sw === 390, m.sw);
    }
    check(`${tag}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
    check(`${tag}: zero requests left the origin`, A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 4));
  } finally {
    await A.context.close();
  }
}

/* ---------- ledgers (Task 2) ---------- */
const LEDGER_SCREENS = ['overview', 'investments', 'one investment', 'portfolio', 'distributions', 'documents'];
/** The firm's tax-document contact, so Documents shows "Electronic delivery of tax documents" (taxdocs-investor.js). */
const taxContact = (fr) =>
  T.ws(fr, (w) => {
    w.taxdocs = w.taxdocs || {};
    const c = w.taxdocs.contact || {};
    w.taxdocs.contact = { name: c.name || 'Kestrel Bay Investor Relations', address: c.address || '100 Harbor Street, Boston, MA 02110', phone: c.phone || '(212) 555-0148', email: c.email || 'ir@kestrelbaycap.example' };
  });
async function ledgerRoute(fr, screen) {
  if (screen === 'one investment') {
    await go(fr, 'investments');
    const h = await fr.evaluate(() => (document.querySelector('#main a[href^="#investment-"]') || { getAttribute: () => '' }).getAttribute('href').slice(1));
    await go(fr, h || 'investments');
    return h;
  }
  await go(fr, screen);
  return screen;
}
function measureLedgers(arg) {
  const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const squash = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const edge = (s, k) => `${s.getPropertyValue(`border-${k}-width`)} ${s.getPropertyValue(`border-${k}-style`)} ${s.getPropertyValue(`border-${k}-color`)}`;
  const tables = Array.from(document.querySelectorAll('#main table.tbl-stack')).filter(vis);
  const out = { tables: [], holds: [], txi: null, taxRows: 0 };
  tables.forEach((t, ti) => {
    const id = `table ${ti + 1} (${squash((t.querySelector('thead') || {}).textContent).slice(0, 48)})`;
    const heads = Array.from(t.querySelectorAll('thead th')).map((th) => {
      const s = getComputedStyle(th);
      return { family: s.fontFamily, bottom: edge(s, 'bottom'), shown: vis(th) };
    });
    const rows = Array.from(t.querySelectorAll('tbody tr')).filter(vis);
    const body = rows.map((tr, ri) => ({
      last: ri === rows.length - 1,
      display: getComputedStyle(tr).display,
      cells: Array.from(tr.children).filter(vis).map((c) => {
        const s = getComputedStyle(c);
        const before = getComputedStyle(c, '::before').content;
        const bs = getComputedStyle(c, '::before');
        const as = getComputedStyle(c, '::after');
        const kids = Array.from(c.childNodes).filter((k) => k.nodeType === 1 || (k.nodeType === 3 && k.data.trim()));
        let right = null;
        if (kids.length) {
          const rg = document.createRange();
          rg.setStartBefore(kids[0]);
          rg.setEndAfter(kids[kids.length - 1]);
          right = rg.getBoundingClientRect().right;
        }
        const cr = c.getBoundingClientRect();
        return { display: s.display, beforeFamily: bs.fontFamily, leader: `${as.borderBottomWidth} ${as.borderBottomStyle} ${as.borderBottomColor}`, flush: right === null ? null : Math.round((cr.right - parseFloat(s.borderRightWidth) - parseFloat(s.paddingRight) - right) * 10) / 10, tag: c.tagName, num: c.classList.contains('num'), label: c.getAttribute('data-label'), before, bottom: edge(s, 'bottom'), align: s.textAlign, nums: s.fontVariantNumeric, white: s.whiteSpace, cut: c.scrollWidth > c.clientWidth + 1, text: squash(c.textContent).slice(0, 40) };
      }),
      actions: Array.from(tr.querySelectorAll('button, a.btn')).filter(vis).map((b) => ({ text: squash(b.textContent), h: Math.round(b.getBoundingClientRect().height * 10) / 10 }))
    }));
    const foot = Array.from(t.querySelectorAll('tfoot td, tfoot th')).filter(vis).map((c) => {
      const s = getComputedStyle(c);
      return { tag: c.tagName, weight: s.fontWeight, family: s.fontFamily, top: edge(s, 'top'), bottom: edge(s, 'bottom'), cls: c.className };
    });
    const footRow = t.querySelector('tfoot tr');
    const fr = footRow && vis(footRow) ? getComputedStyle(footRow) : null;
    out.tables.push({ id, docs: t.classList.contains('tbl-docs'), heads, body, foot, footRow: fr ? { top: edge(fr, 'top'), bottom: edge(fr, 'bottom') } : null, sw: t.scrollWidth, cw: t.clientWidth });
    if (t.classList.contains('tbl-docs')) out.taxRows += Array.from(t.querySelectorAll('tbody tr')).filter((tr) => Array.from(tr.children).some((c) => squash(c.textContent) === 'Tax')).length;
  });
  out.holds = Array.from(document.querySelectorAll('#main .hold')).filter(vis).map((hd) => {
    const bar = hd.querySelector('.hold-bar');
    const fill = hd.querySelector('.hold-fill');
    return { h: bar ? Math.round(bar.getBoundingClientRect().height * 10) / 10 : null, track: bar ? getComputedStyle(bar).backgroundColor : '', fill: fill ? getComputedStyle(fill).backgroundColor : '', text: squash((hd.querySelector('.hold-text') || {}).textContent) };
  });
  const txi = document.querySelector('#main [data-txi=block]');
  out.txi = txi ? { prim: Array.from(txi.querySelectorAll('.btn-primary')).filter(vis).map((b) => getComputedStyle(b).backgroundColor) } : null;
  out.sw = document.documentElement.scrollWidth;
  return out;
}
async function holdWords(fr) {
  return fr.evaluate(() => Array.from(document.querySelectorAll('#main .hold-text')).map((x) => x.textContent.replace(/\s+/g, ' ').trim()));
}
async function ledgersPart(check, S, size) {
  const tag = `ledgers ${size}`;
  const B = await base();
  const baseHolds = {};
  {
    const { A, fr } = await openAs(S, size, B, { prep: taxContact });
    try {
      for (const sc of ['overview', 'investments', 'one investment']) {
        await ledgerRoute(fr, sc);
        baseHolds[sc] = await holdWords(fr);
      }
    } finally {
      await A.context.close();
    }
  }
  const { A, fr } = await openAs(S, size, here(S), { prep: taxContact });
  try {
    const want = await tokens(fr, COLORS);
    const ink1 = `1px solid ${want['--color-ink']}`;
    const dot = `1px dotted ${want['--color-rule-dot']}`;
    for (const sc of LEDGER_SCREENS) {
      const h = await ledgerRoute(fr, sc);
      const nm = sc.replace(/\s+/g, '-');
      if (sc !== 'overview') await shots(A, fr, `${nm}-${size}`);
      await saveDom(fr, `${nm}-${size}`);
      const m = await fr.evaluate(measureLedgers, { phone: size === 'phone' });
      const at = `${tag} ${sc}${h && h !== sc ? ` (#${h.replace(/[a-z0-9]{6,}$/i, '<id>')})` : ''}`;
      check(`${at}: the page holds investor ledgers (${m.tables.length})`, m.tables.length >= 1, m.tables.map((t) => t.id));
      if (sc === 'documents') {
        check(`${at}: the tax document rows are in the documents ledger (${m.taxRows})`, m.taxRows >= 1, m.taxRows);
        check(`${at}: "Electronic delivery of tax documents" is on the page, its primary action in --brand-fill`, !!m.txi && m.txi.prim.length >= 1 && m.txi.prim.every((c) => c === want['--brand-fill']), m.txi);
      }
      for (const t of m.tables) {
        const cells = t.body.flatMap((r) => r.cells.map((c) => Object.assign({ last: r.last }, c)));
        if (size === 'desktop') {
          const hs = t.heads.filter((x) => x.shown);
          check(`${at} ${t.id}: heads in Ysabeau SC on a 1px --color-ink rule`, hs.length >= 2 && hs.every((x) => /^"?Ysabeau SC"?/.test(x.family) && x.bottom === ink1), hs);
          const badRule = cells.filter((c) => (c.last ? !/^0px /.test(c.bottom) && !/ none /.test(c.bottom) : c.bottom !== dot));
          check(`${at} ${t.id}: row cells on 1px dotted --color-rule-dot rules, the last row without`, cells.length >= 1 && badRule.length === 0, badRule.slice(0, 3));
          const nums = cells.filter((c) => c.num);
          const badNum = nums.filter((c) => !(c.align === 'right' && /tabular-nums/.test(c.nums) && c.white === 'nowrap'));
          check(`${at} ${t.id}: figures (${nums.length}) right-aligned, tabular, never wrapping`, badNum.length === 0, badNum.slice(0, 3));
          if (t.foot.length) {
            const tds = t.foot.filter((c) => c.tag === 'TD' && !/empty-td/.test(c.cls));
            const badFoot = t.foot.filter((c) => !/empty-td/.test(c.cls)).filter((c) => !(c.top === ink1 && c.bottom === `3px double ${want['--color-ink']}`));
            check(`${at} ${t.id}: totals in 600 under a 1px ink rule and over a 3px double ink rule ("Total" in Ysabeau SC)`, tds.every((c) => c.weight === '600') && badFoot.length === 0 && t.foot.filter((c) => c.tag === 'TH').every((c) => /^"?Ysabeau SC"?/.test(c.family)), t.foot);
          }
        } else {
          const notBlock = t.body.filter((r) => r.display !== 'block');
          check(`${at} ${t.id}: each row is a statement block (display block)`, t.body.length >= 1 && notBlock.length === 0, notBlock.map((r) => r.display));
          const labelled = cells.filter((c) => c.label);
          const badLab = labelled.filter((c) => c.before !== JSON.stringify(c.label) || !/^"?Ysabeau SC"?/.test(c.beforeFamily));
          check(`${at} ${t.id}: each labelled cell (${labelled.length}) shows its data-label before it, in Ysabeau SC`, badLab.length === 0 && (t.docs || labelled.length >= 1), badLab.slice(0, 3).map((c) => ({ label: c.label, before: c.before, family: c.beforeFamily })));
          const badLead = labelled.filter((c) => !(/^(flex|grid)$/.test(c.display) && c.leader === dot && c.flush !== null && Math.abs(c.flush) <= 1));
          check(`${at} ${t.id}: each labelled cell is one line: label, a 1px dotted --color-rule-dot leader, then its content at the right`, badLead.length === 0, badLead.slice(0, 3).map((c) => ({ label: c.label, display: c.display, leader: c.leader, flush: c.flush })));
          const cut = cells.filter((c) => c.cut);
          check(`${at} ${t.id}: no cell's text is cut`, cut.length === 0 && t.sw <= t.cw + 1, cut.slice(0, 3));
          const acts = t.body.flatMap((r) => r.actions);
          const small = acts.filter((a) => a.h < 44 - 0.05);
          check(`${at} ${t.id}: every row action (${acts.length}) is 44px tall or more`, small.length === 0, small.slice(0, 4));
        }
      }
      if (size === 'phone') check(`${at}: the document is 390px wide`, m.sw === 390, m.sw);
      if (baseHolds[sc]) {
        const now = await holdWords(fr);
        const bars = m.holds.filter((x) => x.h !== null);
        check(`${at}: the hold bars (${bars.length}) are 4px rules (--color-band-2 track, --brand-fill fill) with the base tree's words`, JSON.stringify(now) === JSON.stringify(baseHolds[sc]) && bars.every((x) => Math.abs(x.h - 4) < 0.05 && x.track === want['--color-band-2'] && x.fill === want['--brand-fill']) && (sc !== 'overview' || bars.length >= 1), { base: baseHolds[sc], now, bars });
      }
    }
    check(`${tag}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
    check(`${tag}: zero requests left the origin`, A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 4));
  } finally {
    await A.context.close();
  }
}

/* ---------- chart (Task 2) ---------- */
const trim2 = (n) => String(Number(n.toFixed(2)));
const compactOf = (v) => (v >= 1e6 ? '$' + trim2(v / 1e6) + 'M' : v >= 1e3 ? '$' + trim2(v / 1e3) + 'K' : '$' + Math.round(v));
function chartValues(label) {
  const out = [];
  const re = /(\d{4}): \$([\d,]+\.\d\d)/g;
  let m;
  while ((m = re.exec(String(label || '')))) out.push({ year: m[1], v: Number(m[2].replace(/,/g, '')) });
  return out;
}
async function chartKeys(A, fr) {
  const tip = () => fr.evaluate(() => {
    const t = document.querySelector('[data-chart] .c-tip');
    return t && !t.hidden ? t.textContent : '(hidden)';
  });
  await fr.evaluate(() => document.querySelector('[data-chart] svg').focus());
  await fr.waitForTimeout(150);
  const seq = [await tip()];
  for (const k of ['ArrowLeft', 'ArrowLeft', 'ArrowRight']) {
    await A.page.keyboard.press(k);
    await fr.waitForTimeout(120);
    seq.push(await tip());
  }
  return seq;
}
function measureChart() {
  const host = document.querySelector('#main [data-chart]');
  const svg = host && host.querySelector('svg');
  if (!svg) return null;
  const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none';
  const cols = Array.from(svg.querySelectorAll('.c-bar')).map((b) => ({ tag: b.tagName, w: Number(b.getAttribute('width')), x: Number(b.getAttribute('x')), y: Number(b.getAttribute('y')), fill: getComputedStyle(b).fill }));
  const vals = Array.from(svg.querySelectorAll('.c-val')).filter(vis).map((t) => ({ text: t.textContent, x: Number(t.getAttribute('x')), y: Number(t.getAttribute('y')), size: getComputedStyle(t).fontSize }));
  const labs = Array.from(svg.querySelectorAll('.c-lab')).filter(vis).map((t) => ({ text: t.textContent, family: getComputedStyle(t).fontFamily, size: getComputedStyle(t).fontSize }));
  const base = Array.from(svg.querySelectorAll('.c-base')).map((l) => ({ stroke: getComputedStyle(l).stroke, width: getComputedStyle(l).strokeWidth }));
  const lines = svg.querySelectorAll('line').length;
  const grid = svg.querySelectorAll('.c-grid, .c-axis, .c-tick').length;
  const tip = host.querySelector('.c-tip');
  return { label: svg.getAttribute('aria-label'), cols, vals, labs, base, lines, grid, boxed: getComputedStyle(svg).borderTopStyle !== 'none' && getComputedStyle(svg).borderTopWidth !== '0px' };
}
async function chartPart(check, S, size) {
  const tag = `chart ${size}`;
  const B = await base();
  let was = null;
  let wasKeys = null;
  {
    const { A, fr } = await openAs(S, size, B);
    try {
      await go(fr, 'distributions', 1000);
      was = await fr.evaluate(() => {
        const s = document.querySelector('#main [data-chart] svg');
        return s ? s.getAttribute('aria-label') : '';
      });
      wasKeys = await chartKeys(A, fr);
    } finally {
      await A.context.close();
    }
  }
  const vals = chartValues(was);
  check(`${tag}: the base tree's chart label names its columns (${vals.length})`, vals.length >= 2, was);
  const { A, fr } = await openAs(S, size, here(S));
  try {
    await go(fr, 'distributions', 1000);
    await shots(A, fr, `distributions-chart-${size}`);
    const want = await tokens(fr, COLORS);
    const m = await fr.evaluate(measureChart);
    check(`${tag}: the chart is drawn with the base tree's aria-label`, !!m && m.label === was, { base: was, now: m && m.label });
    if (!m) return;
    const n = vals.length;
    const cols = m.cols;
    const okCols = cols.length === n && cols.every((c, i) => c.tag === 'rect' && (i === n - 1 ? c.w === 20 && c.fill === want['--brand-fill'] : c.w === 16 && c.fill === want['--accent']));
    check(`${tag}: ${n} rect columns, 16px wide in the second colour (--accent ${want['--accent']}), the latest 20px in --brand-fill (${want['--brand-fill']})`, okCols, cols);
    const expect = size === 'phone' ? [n - 1] : vals.map((v, i) => i);
    const okVals = m.vals.length === expect.length && expect.every((i, k) => {
      const t = m.vals[k];
      const c = cols[i];
      return !!t && !!c && t.text === compactOf(vals[i].v) && Math.abs(t.x - (c.x + c.w / 2)) < 0.6 && t.y < c.y;
    });
    check(`${tag}: ${size === 'phone' ? 'only the latest value' : 'one value'} set above ${size === 'phone' ? 'its column' : 'each column'}, each the aria-label's amount for that column`, okVals, { vals: m.vals, expected: expect.map((i) => compactOf(vals[i].v)) });
    check(`${tag}: one 1px --color-ink baseline`, m.base.length === 1 && m.base[0].stroke === want['--color-ink'] && m.base[0].width === '1px', m.base);
    check(`${tag}: no gridlines, no axis ticks and no axis box`, m.grid === 0 && m.lines === 1 && !m.boxed, { grid: m.grid, lines: m.lines, boxed: m.boxed });
    check(`${tag}: the column labels are Ysabeau SC 12px`, m.labs.length >= 1 && m.labs.every((l) => /^"?Ysabeau SC"?/.test(l.family) && l.size === '12px'), m.labs);
    const keys = await chartKeys(A, fr);
    check(`${tag}: focus, ArrowLeft, ArrowLeft, ArrowRight move the tooltip as on the base tree, with its texts`, JSON.stringify(keys) === JSON.stringify(wasKeys) && wasKeys[0] !== '(hidden)' && wasKeys[1] !== wasKeys[0], { base: wasKeys, now: keys });
    await saveDom(fr, `distributions-${size}`);
    check(`${tag}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
    check(`${tag}: zero requests left the origin`, A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 4));
  } finally {
    await A.context.close();
  }
}

/* ---------- garish (Task 2, W-5) ---------- */
const GARISH = '#39FF14';
const GARISH_FILL = 'rgb(55, 123, 47)';
const garishPrep = (fr) =>
  T.ws(fr, (w, hex, NS) => {
    w.tenant.colors = Object.assign({}, w.tenant.colors || {}, { primary: hex });
    NS.brand.apply(w.tenant);
  }, GARISH).then(() => taxContact(fr));
function measureGarish(fill) {
  const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const name = (el) => `${el.tagName.toLowerCase()}${typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : el.getAttribute && el.getAttribute('class') ? '.' + el.getAttribute('class').split(/\s+/)[0] : ''}`;
  const filled = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!vis(el)) continue;
    const s = getComputedStyle(el);
    const svg = el instanceof SVGElement && !(el instanceof SVGSVGElement);
    const hit = s.backgroundColor === fill || (s.backgroundImage && s.backgroundImage.indexOf(fill) >= 0) || (svg && s.fill === fill && /^(rect|path|circle|polygon|ellipse)$/.test(el.tagName));
    if (!hit) continue;
    const r = el.getBoundingClientRect();
    filled.push({ el: name(el), w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 });
  }
  const prim = Array.from(document.querySelectorAll('#view .btn-primary')).filter(vis).map((b) => ({ el: name(b), text: b.textContent.trim().slice(0, 30), color: getComputedStyle(b).color, bg: getComputedStyle(b).backgroundColor }));
  const links = Array.from(document.querySelectorAll('#main a.sec-link, #main .sec-link')).filter(vis).map((a) => ({ text: a.textContent.trim(), color: getComputedStyle(a).color }));
  return { filled, prim, links, raw: getComputedStyle(document.documentElement).getPropertyValue('--brand-fill').trim() };
}
async function garishPart(check, S, size) {
  const tag = `garish ${size}`;
  const { A, fr } = await openAs(S, size, here(S), { prep: garishPrep });
  try {
    let prims = 0;
    let fills = 0;
    let links = 0;
    // the area rule on the three pages W-5 names; buttons and links there and on Documents ("Review and consent")
    for (const sc of ['overview', 'investments', 'distributions', 'documents']) {
      await go(fr, sc, 1000);
      if (sc === 'overview') {
        await shots(A, fr, `garish-home-${size}`);
        await saveDom(fr, `garish-home-${size}`);
      }
      const want = await tokens(fr, ['--brand-fill', '--brand-fill-ink']);
      const m = await fr.evaluate(measureGarish, want['--brand-fill']);
      const at = `${tag} ${sc}`;
      check(`${at}: with the primary ${GARISH}, --brand-fill computes exactly #377B2F (${GARISH_FILL}; declared ${m.raw})`, want['--brand-fill'] === GARISH_FILL && /^#377b2f$/i.test(m.raw), { computed: want['--brand-fill'], declared: m.raw });
      if (sc !== 'documents') {
        const big = m.filled.filter((f) => f.h > 48 && f.w > 24);
        fills += m.filled.length;
        check(`${at}: no element filled with the brand colour (${m.filled.length}, chart columns and hold rules included) is both taller than 48px and wider than 24px`, big.length === 0, { big: big.slice(0, 5), filled: m.filled.slice(0, 8) });
      }
      const lowC = m.prim.filter((b) => !(b.bg === want['--brand-fill'] && X.contrast(b.color, b.bg) >= 4.5));
      prims += m.prim.length;
      check(`${at}: every primary button (${m.prim.length}) is filled with --brand-fill and its text meets 4.5:1`, lowC.length === 0, m.prim.map((b) => Object.assign({ ratio: Math.round(X.contrast(b.color, b.bg) * 100) / 100 }, b)));
      const badL = m.links.filter((l) => l.color !== want['--brand-fill']);
      links += m.links.length;
      check(`${at}: the panel links (${m.links.length}) compute --brand-fill`, badL.length === 0, m.links);
    }
    check(`${tag}: brand-filled elements were measured on Home, Investments and Distributions (${fills}), and panel links (${links})`, fills >= 1 && links >= 1, { fills, links });
    check(`${tag}: at least one primary button was measured on the four pages (${prims})`, prims >= 1, prims);
    check(`${tag}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
    check(`${tag}: zero requests left the origin`, A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 4));
  } finally {
    await A.context.close();
  }
}

/* ---------- pages (Task 3) ---------- */
// diy.html: Documents, Updates, Account, preferences, sign-in, a tax document link and a co-investor link (both with no
// server: their message page); index.html: subscribe-<id>, the managed edition's form (the self-serve edition's subscribe
// page is a box with one button). The first offering is set to raising on both trees, as SAME SCREENS does.
const DIY_PAGES = ['documents', 'updates', 'account', 'preferences', 'sign-in', 'taxdoc', 'co'];
const WORDS = ['sign-in', 'taxdoc', 'co'];
const TOKEN = { taxdoc: 'taxdoc-Lk7Qm2Wp9Xr4Tz8N', co: 'co-q7w2e9r4t1y8u3i6' };
const raising = (fr) =>
  T.ws(fr, (w) => {
    const o = w.offerings.find((x) => x.status === 'Raising') || w.offerings[0];
    o.status = 'Raising';
    return o.id;
  });
async function pageRoute(fr, screen) {
  if (TOKEN[screen]) {
    await go(fr, TOKEN[screen], 700);
    // taxlink.js loads after the page (taxdocs-ui.js) and renders its screen once it is in
    await fr.waitForTimeout(screen === 'taxdoc' ? 1500 : 300);
    return;
  }
  await go(fr, screen);
}
/** The screen's words and actions (lib18.record over the view, the frame excluded), compared with the base tree's. */
const recordAt = (fr, key, size) => X.record(fr, { key, size, wait: 300 });
function measurePage(arg) {
  const vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const squash = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const edge = (s, k) => `${s.getPropertyValue(`border-${k}-width`)} ${s.getPropertyValue(`border-${k}-style`)} ${s.getPropertyValue(`border-${k}-color`)}`;
  const rp = parseFloat(arg.radiusPanel);
  const panelish = (el) => {
    const s = getComputedStyle(el);
    const sides = ['top', 'right', 'bottom', 'left'].every((k) => s.getPropertyValue(`border-${k}-width`) === '1px' && s.getPropertyValue(`border-${k}-style`) !== 'none');
    return sides && Math.abs(parseFloat(s.borderTopLeftRadius) - rp) < 0.5 && !!s.boxShadow && s.boxShadow !== 'none';
  };
  const main = document.querySelector('#main') || document.querySelector('#view');
  const inPanel = (el) => {
    for (let a = el; a && a !== document.body; a = a.parentElement) if (panelish(a)) return true;
    return false;
  };
  const font = (el) => {
    if (!el) return null;
    const s = getComputedStyle(el);
    return { family: s.fontFamily, size: s.fontSize, weight: s.fontWeight, color: s.color, text: squash(el.textContent).slice(0, 40) };
  };
  const panels = Array.from(main.querySelectorAll('*')).filter((el) => vis(el) && panelish(el));
  const out = {
    panels: panels.map((p) => `${p.tagName.toLowerCase()}.${String(p.className).trim().replace(/\s+/g, '.')}`),
    nested: panels.filter((p) => {
      for (let a = p.parentElement; a && a !== main.parentElement; a = a.parentElement) if (panelish(a)) return true;
      return false;
    }).map((p) => String(p.className)),
    sw: document.documentElement.scrollWidth
  };
  // a list row's rule: the row's own bottom border when it has one (a stacked row on the phone), else its first cell's
  const ruleOf = (row) => {
    const s = getComputedStyle(row);
    if (parseFloat(s.borderBottomWidth) > 0) return edge(s, 'bottom');
    const c = Array.from(row.children).find(vis);
    return c ? edge(getComputedStyle(c), 'bottom') : edge(s, 'bottom');
  };
  if (arg.kind === 'documents') {
    const sec = main.querySelector('section.sec[aria-label="Documents"]');
    const rows = sec ? Array.from(sec.querySelectorAll('tbody tr')).filter(vis) : [];
    out.list = { panel: !!sec && panelish(sec), rows: rows.map((tr) => ({ rule: ruleOf(tr), title: font(tr.querySelector('.doc-link')), date: font(tr.querySelector('td')) })) };
  }
  if (arg.kind === 'updates') {
    const sec = main.querySelector('.feed');
    const rows = sec ? Array.from(sec.querySelectorAll('.post')).filter(vis) : [];
    out.list = { panel: !!sec && panelish(sec), rows: rows.map((p) => ({ rule: ruleOf(p), title: font(p.querySelector('h2')), date: font(p.querySelector('.post-date')) })) };
  }
  if (arg.kind === 'account' || arg.kind === 'preferences') {
    const secs = Array.from(main.querySelectorAll('.sec')).filter(vis).filter((s) => !s.parentElement.closest('.sec'));
    out.sections = secs.map((s) => {
      const head = s.querySelector('.sec-head');
      const rows = Array.from(s.querySelectorAll('.terms > div')).filter(vis);
      return { name: squash((head || {}).textContent).slice(0, 40), panel: panelish(s), head: head ? edge(getComputedStyle(head), 'bottom') : null, rows: rows.map((r, i) => ({ last: i === rows.length - 1, rule: edge(getComputedStyle(r), 'bottom') })) };
    });
    const ap = Array.from(main.querySelectorAll('input[name="appearance"]'));
    out.appearance = { count: ap.length, inPanel: ap.length > 0 && ap.every(inPanel) };
    out.choices = Array.from(main.querySelectorAll('.choice-row')).filter(vis).map((r) => {
      const s = getComputedStyle(r);
      const inp = r.querySelector('input');
      return { text: squash(r.textContent).slice(0, 30), checked: !!inp && inp.checked, h: Math.round(r.getBoundingClientRect().height * 10) / 10, sides: ['top', 'right', 'bottom', 'left'].map((k) => edge(s, k)), radius: s.borderTopLeftRadius, ring: s.boxShadow };
    });
  }
  if (arg.kind === 'subscribe') {
    const ctl = Array.from(main.querySelectorAll('.field input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]), .field select, .field textarea')).filter(vis);
    out.fields = ctl.map((c) => ({ id: c.id, h: Math.round(c.getBoundingClientRect().height * 10) / 10, size: getComputedStyle(c).fontSize }));
    out.labels = Array.from(main.querySelectorAll('.field > span:first-child')).filter(vis).map(font);
    out.form = main.querySelector('.sub-form') ? panelish(main.querySelector('.sub-form')) : null;
    out.secs = Array.from(main.querySelectorAll('.sec')).filter(vis).map(panelish);
  }
  if (arg.kind === 'sign-in') {
    const card = main.querySelector('.auth-card');
    const art = main.querySelector('.auth-art');
    const r = (el) => (vis(el) ? el.getBoundingClientRect() : null);
    const cr = r(card);
    const ar = r(art);
    out.auth = { card: !!card && panelish(card), form: !!card && !!card.querySelector('form.auth-form'), art: ar ? { left: ar.left, top: ar.top, bottom: ar.bottom } : null, cardBox: cr ? { right: cr.right, top: cr.top, bottom: cr.bottom } : null };
  }
  if (arg.kind === 'taxdoc' || arg.kind === 'co') {
    const box = main.querySelector('.ivf-msg');
    out.msg = { panel: !!box && panelish(box), text: squash((box || {}).textContent).slice(0, 80) };
  }
  return out;
}
async function pagesPart(check, S, size) {
  const tag = `pages ${size}`;
  const B = await base();
  const baseRec = {};
  {
    const { A, fr } = await openAs(S, size, B);
    try {
      for (const sc of WORDS) {
        await pageRoute(fr, sc);
        baseRec[sc] = await recordAt(fr, sc, size);
      }
    } finally {
      await A.context.close();
    }
  }
  const { A, fr } = await openAs(S, size, here(S));
  try {
    const want = await tokens(fr, COLORS);
    const dot = `1px dotted ${want['--color-rule-dot']}`;
    const rule1 = `1px solid ${want['--color-rule']}`;
    const SC = /^"?Ysabeau SC"?/;
    const DF = await displayFace(fr);
    const BRY = faceRe(DF.face);
    const noRule = (r) => /^0px /.test(r) || / none /.test(r);
    for (const sc of DIY_PAGES) {
      await pageRoute(fr, sc);
      const at = `${tag} ${TOKEN[sc] ? `#${sc}-<token>` : sc}`;
      await shots(A, fr, `${sc}-${size}`);
      await saveDom(fr, `${sc}-${size}`);
      const m = await fr.evaluate(measurePage, { kind: sc, radiusPanel: want.radiusPanel });
      check(`${at}: no panel inside a panel`, m.nested.length === 0, m.nested);
      if (m.list) {
        const rows = m.list.rows;
        check(`${at}: a list panel with its rows (${rows.length})`, m.list.panel && rows.length >= 2, { panel: m.list.panel, rows: rows.length });
        const badRule = rows.filter((r, i) => (i === rows.length - 1 ? !noRule(r.rule) : r.rule !== dot));
        check(`${at}: rows on 1px dotted --color-rule-dot rules, the last row without`, badRule.length === 0, badRule.slice(0, 3).map((r) => r.rule));
        const badTitle = rows.filter((r) => !(r.title && BRY.test(r.title.family) && r.title.size === '16px'));
        check(`${at}: titles in the display face (${DF.face}) 16px`, badTitle.length === 0, badTitle.slice(0, 3).map((r) => r.title));
        const badDate = rows.filter((r) => !(r.date && SC.test(r.date.family) && r.date.size === '14px' && r.date.color === want['--color-ink-3']));
        check(`${at}: dates in Ysabeau SC 14px --color-ink-3`, badDate.length === 0, badDate.slice(0, 3).map((r) => r.date));
      }
      if (m.sections) {
        const secs = m.sections;
        check(`${at}: settings sections (${secs.length}) each a panel with its head on a 1px --color-rule line`, secs.length >= (sc === 'account' ? 4 : 1) && secs.every((s) => s.panel && s.head === rule1), secs.map((s) => ({ name: s.name, panel: s.panel, head: s.head })));
        const rows = secs.flatMap((s) => s.rows);
        const badRows = rows.filter((r) => (r.last ? !noRule(r.rule) : r.rule !== dot));
        check(`${at}: the sections' rows (${rows.length}) ruled with 1px dotted --color-rule-dot, the last of each without`, (sc !== 'account' || rows.length >= 4) && badRows.length === 0, badRows.slice(0, 3));
        check(`${at}: the appearance setting is present, in a panel`, m.appearance.count === 3 && m.appearance.inPanel, m.appearance);
        const ch = m.choices;
        const edgeSide = `1px solid ${want['--color-edge']}`;
        const ringSide = `1px solid ${want['--brand-fill']}`;
        const badCh = ch.filter((c) => !(c.h >= 44 - 0.05 && c.radius === want.radiusInner && c.sides.every((x) => x === (c.checked ? ringSide : edgeSide)) && (!c.checked || c.ring.indexOf(want['--brand-fill']) >= 0)));
        check(`${at}: choice rows (${ch.length}) bordered, 44px or taller, --radius-inner, the selected one ringed in --brand-fill`, ch.length >= 3 && ch.some((c) => c.checked) && badCh.length === 0, badCh.slice(0, 3));
      }
      if (m.auth) {
        const a = m.auth;
        check(`${at}: the sign-in form is in one panel (.auth-card), the only panel on the page`, a.card && a.form && m.panels.length === 1, { card: a.card, form: a.form, panels: m.panels });
        if (size === 'desktop') check(`${at}: the plate (or the firm's image) beside the panel, at its right`, !!a.art && !!a.cardBox && a.art.left >= a.cardBox.right && a.art.top < a.cardBox.bottom && a.art.bottom > a.cardBox.top, a);
      }
      if (m.msg) check(`${at}: the message is a panel (.ivf-msg)`, m.msg.panel, m.msg);
      if (WORDS.indexOf(sc) >= 0) {
        const rec = await recordAt(fr, sc, size);
        const res = X.S18.compare(baseRec[sc], rec, { rules: ['C2'] });
        check(`${at}: words and actions equal the base tree's${res.ok ? '' : ` :: ${X.S18.line('pages', sc, res)}`}`, res.ok, res.ok ? null : res.diffs.slice(0, 3));
      }
      if (size === 'phone') check(`${at}: the document is 390px wide`, m.sw === 390, m.sw);
    }
    if (size === 'desktop') {
      // the owner's set at 768 (tablet): screenshots only
      const vp = A.page.viewportSize();
      await A.page.setViewportSize({ width: 768, height: 1024 });
      for (const sc of ['overview', 'investments', 'distributions', 'documents', 'account', 'sign-in']) {
        await pageRoute(fr, sc);
        await shots(A, fr, `${sc}-tablet`);
      }
      await A.page.setViewportSize(vp);
    }
    check(`${tag}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
    check(`${tag}: zero requests left the origin`, A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 4));
  } finally {
    await A.context.close();
  }
  // the managed edition's subscribe form
  {
    const { A, fr } = await openAs(S, size, here(S), { page: 'index.html' });
    try {
      const want = await tokens(fr, COLORS);
      const oid = await raising(fr);
      await go(fr, `subscribe-${oid}`);
      const at = `${tag} subscribe-<id> (index.html)`;
      await shots(A, fr, `subscribe-${size}`);
      await saveDom(fr, `subscribe-${size}`);
      const m = await fr.evaluate(measurePage, { kind: 'subscribe', radiusPanel: want.radiusPanel });
      check(`${at}: the terms, the documents and the form each a panel, none inside another`, m.form === true && m.secs.length >= 2 && m.secs.every(Boolean) && m.nested.length === 0, { form: m.form, secs: m.secs, nested: m.nested });
      const hWant = size === 'phone' ? 44 : 40;
      const badF = m.fields.filter((f) => Math.abs(f.h - hWant) > 0.5 || f.size !== '16px');
      check(`${at}: fields (${m.fields.length}) ${hWant}px tall with 16px text`, m.fields.length >= 2 && badF.length === 0, badF);
      const badL = m.labels.filter((l) => !(l.size === '14px' && l.weight === '600'));
      check(`${at}: field labels (${m.labels.length}) 14px 600`, m.labels.length >= 2 && badL.length === 0, badL.slice(0, 3));
      if (size === 'phone') check(`${at}: the document is 390px wide`, m.sw === 390, m.sw);
      check(`${at}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
      check(`${at}: zero requests left the origin`, A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 4));
    } finally {
      await A.context.close();
    }
  }
}

const parts = {
  async home({ check, S }) {
    for (const size of SIZES) await homePart(check, S, size);
  },
  async ledgers({ check, S }) {
    for (const size of SIZES) await ledgersPart(check, S, size);
  },
  async chart({ check, S }) {
    for (const size of SIZES) await chartPart(check, S, size);
  },
  async pages({ check, S }) {
    for (const size of SIZES) await pagesPart(check, S, size);
  },
  async garish({ check, S }) {
    for (const size of SIZES) await garishPart(check, S, size);
  }
};

process.on('exit', () => made.forEach((t) => X.removeTree(t)));
// the phone parts' NOTE, printed on every run (a part kept from an earlier run on this tree replays its lines only)
X.notePhone();
L.runParts(parts, { name: 'INVESTOR PAGES LOOK', unit: 'parts', flag: '--only', browser: true });
