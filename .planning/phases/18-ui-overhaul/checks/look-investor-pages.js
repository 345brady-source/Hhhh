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
//            the figure row's four figures in Brygada 1918, 20-40px, single-line, their text boxes pairwise disjoint, on a
//            1px --color-rule top hairline; the Total value line and "As of" in italic serif; the notice panel with a 4px
//            --brand-fill left border; desktop: the side column right of the main column; phone: figures 2x2, the side
//            column below the main column
//   ledgers  (filled in by Task 2)
//   chart    (filled in by Task 2)
//   pages    (filled in by Task 3)
//   garish   (filled in by Task 2)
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
  [/^base-home-(desktop|phone)-full\.png$/, 'Investor Home, full length, on the start commit (before this plan)']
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
    const badF = figs.filter((f) => !(/^"?Brygada 1918"?/.test(f.family) && f.size >= 20 - 0.01 && f.size <= 40 + 0.01 && f.white === 'nowrap' && f.lines === 1 && !f.cut));
    check(`${tag}: the figure row's four figures are Brygada 1918, 20-40px, on one line, never cut`, figs.length === 4 && badF.length === 0, figs.map((f) => ({ text: f.text, family: f.family, size: f.size, lines: f.lines, white: f.white, cut: f.cut })));
    const overlap = [];
    for (let i = 0; i < figs.length; i++)
      for (let j = i + 1; j < figs.length; j++) {
        const a = figs[i].text_box;
        const b = figs[j].text_box;
        if (!(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top)) overlap.push(`${figs[i].text} / ${figs[j].text}`);
      }
    check(`${tag}: the four figures' text boxes are pairwise disjoint (never touching)`, figs.length === 4 && overlap.length === 0, overlap);
    check(`${tag}: the figure row sits on a 1px --color-rule top hairline`, m.hair === `1px solid ${want['--color-rule']}`, m.hair);
    check(`${tag}: the Total value line is in italic serif (Brygada)`, !!m.foot && m.foot.style === 'italic' && /^"?Brygada 1918"?/.test(m.foot.family), m.foot);
    check(`${tag}: the head's "As of" line is in italic serif (Brygada)`, !!m.asof && m.asof.style === 'italic' && /^"?Brygada 1918"?/.test(m.asof.family), m.asof);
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

const todo = (name) => async ({ check }) => check(`${name}: written by a later task of plan 18-07`, false, 'not written yet');

const parts = {
  async home({ check, S }) {
    for (const size of SIZES) await homePart(check, S, size);
  },
  ledgers: todo('ledgers'),
  chart: todo('chart'),
  pages: todo('pages'),
  garish: todo('garish')
};

process.on('exit', () => made.forEach((t) => X.removeTree(t)));
// the phone parts' NOTE, printed on every run (a part kept from an earlier run on this tree replays its lines only)
X.notePhone();
L.runParts(parts, { name: 'INVESTOR PAGES LOOK', unit: 'parts', flag: '--only', browser: true });
