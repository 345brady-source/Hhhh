// gate: browser
// last "CONSOLE PAGES LOOK: PASS (parts run: 5)"
// Phase 19 (19-11) re-base, old -> new (19-11-PLAN.md Task 3; no other part changes):
//   'studio'  diy.html as admin (EDITIONS[0]), the old preview #tb-preview, words equal to the base tree's diy.html
//             -> index.html as Carrow & Vale staff (EDITIONS[1]): the managed Portal and brand, which is the start commit's
//             (console.js untouched); every assertion as written (masthead, lockup centred, tab row under it on a 3px double
//             ink rule, complete panel, 4px hold rule, labels, options, report rows, control count and headings equal to the
//             base tree's index.html, 390px on the phone, no script error, zero outside requests); shot
//             managed-portal-and-brand-<size>, saveDom managed-brand-studio-<390|1280>.
//             The diy.html assertions it no longer makes moved to STUDIO19 'layout' (19-11), checked against 19-UI-SPEC §14
//             through lib19.copy, never against the base tree: h1 and section headings -> 'layout' (h1 Portal and brand, the
//             §14 title line, the four section tabs, Brand assets' Identity/Logo/Color/Pictures, Configuration last);
//             390px on the phone -> 'layout' (the document 390px wide); no script error and zero outside requests ->
//             'layout' (T.quiet); diy-brand-studio-<390|1280>.html under LOOK18_DOM -> 'layout' (same file names).
//             The diy studio's labels, options and control count no longer equal the base tree's (the studio adds §14 controls
//             and splits the page into four sections); its words are STUDIO19's to check.
//   'forms'   Portal and brand measured on diy.html and index.html as before: on diy.html the studio's open section (Brand
//             assets: Identity, Logo, Color, Pictures, the draft bar's buttons, Configuration) carries the same field, label,
//             checkbox and button assertions; on index.html nothing changed.
// Plan 18-10 (UI-01, UI-07, UI-09, UI-10, UI-11; D-02, D-06, D-09, D-15; 18-UI-SPEC §7.1-§7.7, §7.10, §11 console rows):
// every console page in the regal look, measured in the portal itself, in the sandboxed frame that refuses every connection
// (lib18.framedAt), Kestrel Bay as the sample (lib10 sample: diy.html as its admin, index.html as Carrow & Vale staff),
// clock 2026-11-27 with the seeded random numbers (lib18.freeze). Chromium with the iPhone 13 profile stands in for WebKit
// on the phone (the NOTE line says so). The base tree (P18_BASE, else P18_BASE_COMMIT) gives the words the restyle keeps.
// Parts (each at 1280x800 and on the iPhone profile, diy.html admin and index.html staff unless named):
//   overview the console Overview: h1 40px Brygada 1918 500 (32px on the phone), its sub-line italic Brygada 16px; the Setup
//            agenda (open steps: the number in Brygada 24px with oldstyle-nums; done steps: the check icon in --color-good;
//            rows on 1px dotted --color-rule-dot rules, the last without); the figures one complete panel of four cells
//            divided by 1px --color-rule hairlines (2x2 on the phone), each figure Brygada 1918 between 20 and 40px on one
//            line, their text boxes pairwise disjoint, labels Ysabeau SC 14px; the Funds ledger (heads Ysabeau SC on a 1px
//            --color-ink rule, row names Brygada 500 with italic sub-lines, figures right-aligned, tabular, nowrap, totals
//            600 over a 3px double --color-ink rule); Needs attention rows on dotted rules, the last without. Phone: the
//            Funds and Recent distributions tables statement blocks (each labelled cell's ::before equal to its data-label,
//            every body and total cell labelled, no cell cut), the document 390 wide
//   ledgers  Investors, Offerings, Distributions, Requests, Documents and Capital calls: every visible .cs-tbl in the
//            ledger look (desktop); on the phone every .cs-stack table (the Offerings table among them) statement blocks
//            with their row actions 44px tall; every other table scrolls in its own box (wrapper scrollWidth over
//            clientWidth) with its first column sticky and a right-edge fade; W4: each stacked table's label and value
//            pairs equal the base tree's header and cell texts row by row ("PASS ledgers <page> <size> stacked cells equal
//            the base: <n>")
//   forms    One offering and Portal and brand: labels 14px 600 --color-ink-2, text fields 40px (44px on the phone), 16px
//            text, 1px --color-edge border, --radius-inner; New client's required name left empty shows its error under
//            it in --color-bad with the alert icon and aria-invalid true; checkboxes accent --color-night; no panel inside
//            a panel; primary buttons --color-night, secondary a 1px ink border, small ones a 44px hit area; every
//            .cs-badge and .cs-flag its word with a 1px border and a tint; a keyboard-focused control a 2px outline offset 2px
//   pages    every menu page in both editions: no .cs-panel inside another draws a border or shadow; every top-level panel
//            passes lib18.panelOk; the document as wide as the window; on the phone the Tax documents and Accounting
//            sticky bars stop under the pinned menu (their top equals --cs-nav-pin)
//   studio   index.html Portal and brand (the managed console, as staff): the preview shows the firm's lockup centred over a
//            tab row with a 3px double ink bottom border, a panel and the 4px hold rule; every option, label and contrast
//            report row equals the base's (19-11 re-base: the self-serve studio is STUDIO19's)
// LOOK18_DOM=<folder>: each part saves page.content() of every screen it measures there, at its size (sloplint18 reads it).
// Screenshots: P6_OUT/look-console-pages (and the owner's set, P6_SHOTS).
// Without P18_BASE or P18_BASE_COMMIT the base commit is read from base-commit.txt in the folder above P6_OUT.
//   P18_BASE_COMMIT=<commit> NODE_PATH=$(npm root -g) node look-console-pages.js [--only overview,ledgers,forms,pages,studio]
// The last line is "CONSOLE PAGES LOOK: PASS (parts run: N)" or "CONSOLE PAGES LOOK: FAIL (parts run: N) - <parts>".
const fs = require('fs');
const path = require('path');
const X = require('./lib18.js');

const L = X.L;
const T = X.T;
const DAY = '2026-11-27';
const SIZES = ['desktop', 'phone'];
const EDITIONS = [
  { page: 'diy.html', role: 'admin', name: 'diy' },
  { page: 'index.html', role: 'staff', name: 'managed' }
];
const OUT = () => {
  const d = path.join(L.OUT, 'look-console-pages');
  fs.mkdirSync(d, { recursive: true });
  return d;
};

L.describeShots([
  [/^(diy|managed)-[a-z0-9-]+-(desktop|phone)\.png$/, 'A console page in the regal look (this tree); desktop 1280x800, phone 390x844 (the top of the page)'],
  [/^(diy|managed)-[a-z0-9-]+-(desktop|phone)-full\.png$/, 'A console page in the regal look, the whole length (this tree); desktop 1280 wide, phone 390 wide']
]);

/* ---------- trees ---------- */
let baseP = null;
const made = [];
/** The base commit: P18_BASE or P18_BASE_COMMIT, else the plan's own record of it (base-commit.txt beside P6_OUT). */
function baseEnv() {
  if (process.env.P18_BASE || process.env.P18_BASE_COMMIT) return;
  const f = path.join(path.dirname(L.OUT), 'base-commit.txt');
  if (fs.existsSync(f)) {
    process.env.P18_BASE_COMMIT = fs.readFileSync(f, 'utf8').trim();
    console.log(`NOTE base tree: ${process.env.P18_BASE_COMMIT.slice(0, 8)} read from ${f}`);
  }
}
function base() {
  baseEnv();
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
/** The sample signed in on the console of `ed` in `tree`, at `size`. */
async function openAs(S, size, ed, tree) {
  tree = tree || here(S);
  const { A, fr } = await X.framedAt(S, size, { page: ed.page, root: tree.dir, origin: tree.origin, freeze: DAY });
  await T.sample(fr, { role: ed.role });
  return { A, fr };
}
/** Opens `route` and waits for the console frame and the fonts. */
async function go(fr, route) {
  await fr.evaluate((r) => window.CVPortal.app.go(r), route);
  await fr.waitForFunction((r) => (window.CVPortal.state.route === r || location.hash === '#' + r) && !!document.querySelector('.cs > .cs-nav nav a'), route, { timeout: 15000 });
  await fr.evaluate(() => document.fonts.ready);
  await fr.evaluate(() => window.scrollTo(0, 0));
  await fr.waitForTimeout(400);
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
  await A.page.screenshot({ path: path.join(OUT(), `${name}-full.png`) });
  await A.page.setViewportSize(vp);
  await fr.waitForTimeout(300);
}
async function saveDom(fr, name) {
  const dir = process.env.LOOK18_DOM;
  if (!dir) return;
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `console-${name}.html`);
  fs.writeFileSync(file, await fr.content());
}
const ROUTE_NAME = (r) => (/^console-offering-/.test(r) ? 'offering' : r.replace(/^console-?/, '').replace(/-[a-z0-9]{6,}$/i, '')) || 'overview';

/* ---------- measures ---------- */
/** Computed colours of tokens inside .cs-main, plus the inner radius. */
const tokens = (fr, names) =>
  fr.evaluate((names) => {
    const host = document.querySelector('.cs-main') || document.body;
    const p = document.createElement('i');
    host.appendChild(p);
    const out = {};
    for (const n of names) {
      p.style.color = '';
      p.style.color = `var(${n})`;
      out[n] = getComputedStyle(p).color;
    }
    p.style.borderRadius = 'var(--radius-inner)';
    out.radiusInner = getComputedStyle(p).borderTopLeftRadius;
    p.remove();
    return out;
  }, names);
const COLORS = ['--color-ink', '--color-ink-2', '--color-ink-3', '--color-rule', '--color-rule-dot', '--color-panel', '--color-band', '--color-edge', '--color-good', '--color-warn', '--color-bad', '--color-night', '--color-on-night', '--color-steel', '--color-focus'];
const SERIF = /^"?Brygada 1918"?(,|$)/;
const SC = /^"?Ysabeau SC"?(,|$)/;

/** The page head: h1 and its sub-line. */
function measureHead() {
  const h1 = document.querySelector('.cs-main .cs-head h1');
  const p = document.querySelector('.cs-main .cs-head h1 + p');
  const s = h1 ? getComputedStyle(h1) : null;
  const ps = p ? getComputedStyle(p) : null;
  return {
    h1: s ? { family: s.fontFamily, size: s.fontSize, weight: s.fontWeight, text: h1.textContent } : null,
    sub: ps ? { family: ps.fontFamily, size: ps.fontSize, style: ps.fontStyle } : null
  };
}

/**
 * A table's measures (arg.sel: a selector for its panel or the table, arg.all: every visible .cs-tbl in #main). Each
 * cell: its tag, label, ::before content and family, borders, alignment, numerals, white-space, whether cut.
 */
function measureTables(arg) {
  const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const squash = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const edge = (s, k) => `${s.getPropertyValue(`border-${k}-width`)} ${s.getPropertyValue(`border-${k}-style`)} ${s.getPropertyValue(`border-${k}-color`)}`;
  let tables;
  if (arg.panel) {
    const sec = Array.from(document.querySelectorAll('#main .cs-panel')).find((p) => squash((p.querySelector('.cs-panel-head h2') || {}).textContent).indexOf(arg.panel) === 0);
    tables = sec ? Array.from(sec.querySelectorAll('table.cs-tbl')) : [];
  } else tables = Array.from(document.querySelectorAll('#main table.cs-tbl'));
  tables = tables.filter(vis);
  const cell = (c) => {
    const s = getComputedStyle(c);
    const bs = getComputedStyle(c, '::before');
    const as = getComputedStyle(c, '::after');
    const kids = Array.from(c.childNodes).filter((k) => (k.nodeType === 1 && vis(k)) || (k.nodeType === 3 && k.data.trim()));
    let right = null;
    let lines = 0;
    if (kids.length) {
      const rg = document.createRange();
      rg.setStartBefore(kids[0]);
      rg.setEndAfter(kids[kids.length - 1]);
      right = rg.getBoundingClientRect().right;
    }
    const cr = c.getBoundingClientRect();
    const sub = c.querySelector('.sub');
    const ss = sub ? getComputedStyle(sub) : null;
    return {
      tag: c.tagName,
      num: c.classList.contains('num'),
      label: c.getAttribute('data-label'),
      before: bs.content,
      beforeFamily: bs.fontFamily,
      leader: `${as.borderBottomWidth} ${as.borderBottomStyle} ${as.borderBottomColor}`,
      display: s.display,
      flush: right === null ? null : Math.round((cr.right - parseFloat(s.borderRightWidth) - parseFloat(s.paddingRight) - right) * 10) / 10,
      family: s.fontFamily,
      weight: s.fontWeight,
      top: edge(s, 'top'),
      bottom: edge(s, 'bottom'),
      align: s.textAlign,
      nums: s.fontVariantNumeric,
      white: s.whiteSpace,
      sub: ss ? { family: ss.fontFamily, style: ss.fontStyle } : null,
      cut: c.scrollWidth > c.clientWidth + 1,
      empty: !squash(c.textContent) && !c.querySelector('button, a, input, select, svg'),
      text: squash(c.textContent).slice(0, 60),
      lines
    };
  };
  return {
    sw: document.documentElement.scrollWidth,
    w: innerWidth,
    tables: tables.map((t, ti) => {
      const wrap = t.parentElement && t.parentElement.classList.contains('tbl-scroll') ? t.parentElement : null;
      const ws = wrap ? getComputedStyle(wrap) : null;
      const first = t.querySelector('tbody tr > :first-child');
      const heads = Array.from(t.querySelectorAll('thead th')).map((th) => ({ text: squash(th.textContent), shown: vis(th), family: getComputedStyle(th).fontFamily, bottom: edge(getComputedStyle(th), 'bottom') }));
      const rows = Array.from(t.querySelectorAll('tbody tr')).filter(vis);
      return {
        id: `table ${ti + 1} (${squash((t.querySelector('thead') || {}).textContent).slice(0, 40)})`,
        stack: t.classList.contains('cs-stack'),
        heads,
        rows: rows.map((tr, ri) => {
          const trs = getComputedStyle(tr);
          return {
            last: ri === rows.length - 1,
            display: trs.display,
            bottom: edge(trs, 'bottom'),
            cells: Array.from(tr.children).filter(vis).map(cell),
            actions: Array.from(tr.querySelectorAll('button, a.cs-btn')).filter(vis).map((b) => {
              const r = b.getBoundingClientRect();
              const af = getComputedStyle(b, '::after');
              const extra = af.content !== 'none' && af.position === 'absolute' ? -(parseFloat(af.top) || 0) - (parseFloat(af.bottom) || 0) : 0;
              return { text: squash(b.textContent), h: Math.round(r.height * 10) / 10, hit: Math.round((r.height + Math.max(0, extra)) * 10) / 10 };
            })
          };
        }),
        foot: Array.from(t.querySelectorAll('tfoot tr')).filter(vis).map((tr) => ({ bottom: edge(getComputedStyle(tr), 'bottom'), top: edge(getComputedStyle(tr), 'top'), cells: Array.from(tr.children).filter(vis).map(cell) })),
        footAll: Array.from(t.querySelectorAll('tfoot td')).map((c) => ({ label: c.getAttribute('data-label'), text: squash(c.textContent) })),
        texts: rows.map((tr) => Array.from(tr.children).map((c) => ({ label: c.getAttribute('data-label'), text: squash(c.textContent) }))),
        headTexts: Array.from(t.querySelectorAll('thead th')).map((th) => squash(th.textContent)),
        bodyAll: rows.flatMap((tr) => Array.from(tr.children).filter((c) => c.tagName === 'TD').map((c) => ({ label: c.getAttribute('data-label'), text: squash(c.textContent), act: !!c.querySelector('button, a.cs-btn') }))),
        sw: t.scrollWidth,
        cw: t.clientWidth,
        wrap: wrap ? { sw: wrap.scrollWidth, cw: wrap.clientWidth, overflow: ws.overflowX, bg: ws.backgroundImage, attach: ws.backgroundAttachment } : null,
        firstSticky: first ? getComputedStyle(first).position : ''
      };
    })
  };
}

/** The Setup agenda, the figures panel and the Needs attention list. */
function measureOverview() {
  const vis = (el) => el.getClientRects().length > 0;
  const edge = (s, k) => `${s.getPropertyValue(`border-${k}-width`)} ${s.getPropertyValue(`border-${k}-style`)} ${s.getPropertyValue(`border-${k}-color`)}`;
  const box = (r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height });
  const steps = Array.from(document.querySelectorAll('#main .cs-steps > li')).map((li, i, all) => {
    const n = li.querySelector('.cs-step-n');
    const ns = n ? getComputedStyle(n) : null;
    const svg = n ? n.querySelector('svg') : null;
    return {
      done: li.classList.contains('is-done'),
      last: i === all.length - 1,
      n: ns ? { family: ns.fontFamily, size: ns.fontSize, nums: ns.fontVariantNumeric, color: ns.color, text: n.textContent.trim() } : null,
      icon: svg ? getComputedStyle(svg).color : null,
      bottom: edge(getComputedStyle(li), 'bottom')
    };
  });
  const figs = document.querySelector('#main .cs-figs');
  const cells = figs
    ? Array.from(figs.children).map((d) => {
        const dd = d.querySelector('dd');
        const dt = d.querySelector('dt');
        const ds = getComputedStyle(dd);
        const ts = getComputedStyle(dt);
        const rg = document.createRange();
        rg.selectNodeContents(dd);
        const rects = Array.from(rg.getClientRects());
        const lineH = parseFloat(ds.lineHeight) || parseFloat(ds.fontSize) * 1.2;
        return {
          box: box(d.getBoundingClientRect()),
          left: edge(getComputedStyle(d), 'left'),
          top: edge(getComputedStyle(d), 'top'),
          dd: { family: ds.fontFamily, size: parseFloat(ds.fontSize), white: ds.whiteSpace, text: dd.textContent, box: box(rg.getBoundingClientRect()), oneLine: dd.getBoundingClientRect().height < lineH * 1.5 && rects.length >= 1 && rects.every((r) => Math.abs(r.top - rects[0].top) < 2), cut: dd.scrollWidth > dd.clientWidth + 1 },
          dt: { family: ts.fontFamily, size: ts.fontSize }
        };
      })
    : [];
  const attn = Array.from(document.querySelectorAll('#main .cs-list > li')).filter(vis).map((li, i, all) => ({ last: i === all.length - 1, bottom: edge(getComputedStyle(li), 'bottom') }));
  return { steps, figs: figs ? cells : null, figsBox: figs ? box(figs.getBoundingClientRect()) : null, attn };
}

const isNone = (b) => /^0px /.test(b) || / none /.test(b);

/** The ledger look of one table at 1280 (§7.4). */
function deskLedger(check, at, t, want, o) {
  o = o || {};
  const ink1 = `1px solid ${want['--color-ink']}`;
  const dot = `1px dotted ${want['--color-rule-dot']}`;
  const hs = t.heads.filter((x) => x.shown && x.text);
  check(`${at} ${t.id}: heads in Ysabeau SC on a 1px --color-ink rule`, hs.length >= 2 && hs.every((x) => SC.test(x.family) && x.bottom === ink1), hs.filter((x) => !(SC.test(x.family) && x.bottom === ink1)).slice(0, 3));
  // a cell laid out as a row of buttons (display flex) is not a table cell: its row draws the rule for it
  const cells = t.rows.flatMap((r) => r.cells.map((c) => Object.assign({ last: r.last }, c, c.display === 'table-cell' ? {} : { bottom: r.bottom })));
  const badRule = cells.filter((c) => (c.last ? !isNone(c.bottom) : c.bottom !== dot));
  check(`${at} ${t.id}: row cells on 1px dotted --color-rule-dot rules, the last row without`, cells.length >= 1 && badRule.length === 0, badRule.slice(0, 3).map((c) => ({ text: c.text, bottom: c.bottom, last: c.last })));
  const names = cells.filter((c) => c.tag === 'TH');
  if (names.length) {
    const badName = names.filter((c) => !(SERIF.test(c.family) && c.weight === '500' && (!c.sub || (SERIF.test(c.sub.family) && c.sub.style === 'italic'))));
    check(`${at} ${t.id}: row names Brygada 500 with italic Brygada sub-lines`, badName.length === 0, badName.slice(0, 3));
  }
  const nums = cells.filter((c) => c.num && c.text);
  const badNum = nums.filter((c) => !(c.align === 'right' && /tabular-nums/.test(c.nums) && c.white === 'nowrap'));
  check(`${at} ${t.id}: figures (${nums.length}) right-aligned, tabular, never wrapping`, badNum.length === 0 && (!o.needNums || nums.length > 0), badNum.slice(0, 3));
  if (t.foot.length) {
    const fc = t.foot.flatMap((r) => r.cells);
    const tds = fc.filter((c) => c.tag === 'TD');
    const badFoot = fc.filter((c) => !(c.top === ink1 && c.bottom === `3px double ${want['--color-ink']}`));
    check(`${at} ${t.id}: totals in 600 under a 1px ink rule and over a 3px double ink rule ("Total" in Ysabeau SC)`, tds.every((c) => c.weight === '600') && badFoot.length === 0 && fc.filter((c) => c.tag === 'TH').every((c) => SC.test(c.family)), fc.slice(0, 3));
  }
}
/** The statement blocks of one stacked table on the phone (§7.4). */
function phoneStack(check, at, t, want) {
  const dot = `1px dotted ${want['--color-rule-dot']}`;
  const notBlock = t.rows.filter((r) => r.display !== 'block' && r.display !== 'grid' && r.display !== 'flex');
  check(`${at} ${t.id}: each row is a statement block`, t.rows.length >= 1 && notBlock.length === 0, notBlock.map((r) => r.display));
  const cells = t.rows.flatMap((r) => r.cells).concat(t.foot.flatMap((r) => r.cells));
  const labelled = cells.filter((c) => c.label);
  const badLab = labelled.filter((c) => c.before !== JSON.stringify(c.label) || !SC.test(c.beforeFamily));
  check(`${at} ${t.id}: each labelled cell (${labelled.length}) shows its data-label before it, in Ysabeau SC`, labelled.length >= 1 && badLab.length === 0, badLab.slice(0, 3).map((c) => ({ label: c.label, before: c.before, family: c.beforeFamily })));
  const lead = labelled.filter((c) => !c.actOnly);
  const badLead = lead.filter((c) => !(/^(flex|grid)$/.test(c.display) && c.leader === dot && c.flush !== null && Math.abs(c.flush) <= 1.5));
  check(`${at} ${t.id}: each labelled cell is one line: label, a dotted leader, then its content at the right`, badLead.length === 0, badLead.slice(0, 3).map((c) => ({ label: c.label, display: c.display, leader: c.leader, flush: c.flush })));
  const cut = cells.filter((c) => c.cut);
  check(`${at} ${t.id}: no cell is cut`, cut.length === 0 && t.sw <= t.cw + 1, cut.slice(0, 3).map((c) => c.text));
  const acts = t.rows.flatMap((r) => r.actions);
  const small = acts.filter((a) => a.h < 44 - 0.05);
  check(`${at} ${t.id}: every row action (${acts.length}) is 44px tall`, small.length === 0, small.slice(0, 4));
}

/* ---------- overview (Task 1) ---------- */
async function overviewPart(check, S, size, ed) {
  const tag = `overview ${ed.name} ${size}`;
  const { A, fr } = await openAs(S, size, ed);
  try {
    // two open steps at least: the sample's Setup shows done and open steps (the team step is opened by leaving one member)
    await T.ws(fr, (w) => {
      w.team = (w.team || []).slice(0, 1);
    });
    await go(fr, 'console');
    const want = await tokens(fr, COLORS);
    await shots(A, fr, `${ed.name}-overview-${size}`);
    await saveDom(fr, `${ed.name}-overview-${size === 'phone' ? '390' : '1280'}`);
    const hd = await fr.evaluate(measureHead);
    const px = size === 'phone' ? '32px' : '40px';
    check(`${tag}: the title is ${px} Brygada 1918 500 ("${hd.h1 && hd.h1.text}")`, !!hd.h1 && SERIF.test(hd.h1.family) && hd.h1.size === px && hd.h1.weight === '500', hd.h1);
    check(`${tag}: its sub-line is italic Brygada 1918 16px`, !!hd.sub && SERIF.test(hd.sub.family) && hd.sub.style === 'italic' && hd.sub.size === '16px', hd.sub);
    const m = await fr.evaluate(measureOverview);
    const dot = `1px dotted ${want['--color-rule-dot']}`;
    const open = m.steps.filter((s) => !s.done);
    const done = m.steps.filter((s) => s.done);
    // the managed sample's Client setup is complete (no agenda is drawn); the agenda is measured where it is shown
    if (ed.name === 'diy' || m.steps.length) {
    check(`${tag}: the Setup agenda shows open (${open.length}) and done (${done.length}) steps`, open.length >= 1 && done.length >= 1, m.steps.length);
    const badOpen = open.filter((s) => !(s.n && SERIF.test(s.n.family) && s.n.size === '24px' && /oldstyle-nums/.test(s.n.nums) && /^\d+$/.test(s.n.text)));
    check(`${tag}: open steps show their number in Brygada 24px with old-style figures`, open.length >= 1 && badOpen.length === 0, badOpen.slice(0, 2));
    const badDone = done.filter((s) => s.icon !== want['--color-good'] || (s.n && s.n.text !== ''));
    check(`${tag}: done steps show the check icon in --color-good (no number)`, done.length >= 1 && badDone.length === 0, badDone.slice(0, 2));
    const badStep = m.steps.filter((s) => (s.last ? !isNone(s.bottom) : s.bottom !== dot));
    check(`${tag}: agenda rows on 1px dotted --color-rule-dot rules, the last without`, m.steps.length >= 2 && badStep.length === 0, badStep.slice(0, 2));
    } else check(`${tag}: no agenda: Client setup complete is shown`, await fr.evaluate(() => !!document.querySelector('#main .cs-setup-done')), '');
    const F = m.figs || [];
    check(`${tag}: the figures panel has four cells`, F.length === 4, F.length);
    const pk = await X.panelOk(fr, '#main .cs-figs');
    check(`${tag}: the figures are one complete panel`, pk.ok, pk);
    const rule = `1px solid ${want['--color-rule']}`;
    if (F.length === 4) {
      if (size === 'desktop') {
        const row = F.every((c) => Math.abs(c.box.t - F[0].box.t) < 1);
        check(`${tag}: four cells in one row, divided by 1px --color-rule hairlines`, row && F.slice(1).every((c) => c.left === rule) && isNone(F[0].left), F.map((c) => ({ t: c.box.t, left: c.left })));
      } else {
        const r1 = [F[0], F[1]];
        const r2 = [F[2], F[3]];
        const grid = Math.abs(F[0].box.t - F[1].box.t) < 1 && Math.abs(F[2].box.t - F[3].box.t) < 1 && F[2].box.t >= F[0].box.b - 1 && Math.abs(F[0].box.l - F[2].box.l) < 1;
        check(`${tag}: 2x2 cells divided by 1px --color-rule hairlines`, grid && F[1].left === rule && F[3].left === rule && isNone(F[2].left) && r2.every((c) => c.top === rule) && r1.every((c) => isNone(c.top)), F.map((c) => ({ box: c.box, left: c.left, top: c.top })));
      }
      const badFig = F.filter((c) => !(SERIF.test(c.dd.family) && c.dd.size >= 20 && c.dd.size <= 40 && c.dd.white === 'nowrap' && c.dd.oneLine && !c.dd.cut));
      check(`${tag}: each figure Brygada 1918, 20-40px, on one line, whole (${F.map((c) => c.dd.size).join(', ')})`, badFig.length === 0, badFig.map((c) => c.dd));
      const hit = [];
      for (let i = 0; i < F.length; i++)
        for (let j = i + 1; j < F.length; j++) {
          const a = F[i].dd.box;
          const b = F[j].dd.box;
          if (a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b) hit.push([i, j]);
        }
      check(`${tag}: the figures' text boxes are pairwise disjoint`, hit.length === 0, hit);
      check(`${tag}: figure labels Ysabeau SC 14px`, F.every((c) => SC.test(c.dt.family) && c.dt.size === '14px'), F.map((c) => c.dt));
    }
    const at = m.attn;
    check(`${tag}: Needs attention rows (${at.length}) on 1px dotted rules, the last without`, at.length >= 1 && at.every((r) => (r.last ? isNone(r.bottom) : r.bottom === dot)), at.slice(0, 3));
    for (const panel of ['Funds', 'Recent distributions']) {
      const mt = await fr.evaluate(measureTables, { panel });
      check(`${tag} ${panel}: the panel holds its table`, mt.tables.length === 1, mt.tables.length);
      if (!mt.tables.length) continue;
      const t = mt.tables[0];
      if (size === 'desktop') {
        if (panel === 'Funds') deskLedger(check, `${tag} ${panel}`, t, want, { needNums: true });
        if (panel === 'Funds') check(`${tag} Funds: the totals row is there`, t.foot.length === 1, t.foot.length);
      } else {
        check(`${tag} ${panel}: the table is stacked (cs-stack)`, t.stack, t.stack);
        const unl = t.bodyAll.filter((c) => !c.label && !c.act).concat(t.footAll.filter((c) => !c.label));
        check(`${tag} ${panel}: every body and total cell carries its data-label`, unl.length === 0, unl.slice(0, 3));
        phoneStack(check, `${tag} ${panel}`, t, want);
      }
    }
    if (size === 'phone') {
      const sw = await fr.evaluate(() => document.documentElement.scrollWidth);
      check(`${tag}: the document is 390px wide`, sw === 390, sw);
    }
    check(`${tag}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
    check(`${tag}: zero requests left the origin`, A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 4));
  } finally {
    await A.context.close();
  }
}

/* ---------- ledgers (Task 2) ---------- */
const LEDGER_ROUTES = ['console-investors', 'console-offerings', 'console-distributions', 'console-requests', 'console-docs', 'console-calls'];
/** One pending request so the Requests ledger has a row on both trees. */
const withRequest = (fr) =>
  T.ws(fr, (w) => {
    w.requests = w.requests || [];
    if (!w.requests.some((r) => r.status === 'pending')) {
      const i = w.investors[0];
      const p = i.positions[0] || {};
      w.requests.push({ id: 'req-look-check', investorId: i.id, offeringId: p.offeringId, type: 'redemption', kind: 'redemption', status: 'pending', submitted: '2026-11-20', at: '2026-11-20T12:00:00Z', cents: 1000000, signedBy: i.contact });
    }
  });
async function tablesAt(S, size, ed, tree) {
  const { A, fr } = await openAs(S, size, ed, tree);
  const out = {};
  try {
    await withRequest(fr);
    for (const r of LEDGER_ROUTES) {
      await go(fr, r);
      out[r] = await fr.evaluate(measureTables, {});
    }
  } finally {
    await A.context.close();
  }
  return out;
}
async function ledgersPart(check, S, size, ed) {
  const tag = `ledgers ${ed.name} ${size}`;
  const baseT = size === 'phone' ? await tablesAt(S, 'desktop', ed, await base()) : null;
  const { A, fr } = await openAs(S, size, ed);
  try {
    await withRequest(fr);
    const want = await tokens(fr, COLORS);
    let stacked = 0;
    for (const r of LEDGER_ROUTES) {
      await go(fr, r);
      const nm = ROUTE_NAME(r);
      if (ed.name === 'diy' && ['investors', 'distributions'].indexOf(nm) >= 0) await shots(A, fr, `${ed.name}-${nm}-${size}`);
      await saveDom(fr, `${ed.name}-${nm}-${size === 'phone' ? '390' : '1280'}`);
      const m = await fr.evaluate(measureTables, {});
      const at = `${tag} ${nm}`;
      if (['console-investors', 'console-offerings', 'console-distributions'].indexOf(r) >= 0) check(`${at}: the page holds its ledger (${m.tables.length})`, m.tables.length >= 1, m.tables.length);
      for (const t of m.tables) {
        if (size === 'desktop') {
          deskLedger(check, at, t, want);
          continue;
        }
        if (t.stack) {
          phoneStack(check, at, t, want);
          // W4: the stacked values equal the base's cells, row by row
          const bt = (baseT[r].tables || []).find((b) => b.headTexts.join('|') === t.headTexts.join('|'));
          let n = 0;
          const bad = [];
          if (!bt) bad.push('no base table with these heads');
          else
            t.texts.forEach((row, ri) => {
              const brow = bt.texts[ri] || [];
              row.forEach((c, ci) => {
                const b = brow[ci];
                if (!b || b.text !== c.text || (c.label && c.label !== bt.headTexts[ci])) bad.push({ row: ri, col: ci, label: c.label, now: X.mask(c.text), base: b ? X.mask(b.text) : null, head: bt.headTexts[ci] });
                else n++;
              });
            });
          stacked += n;
          // printed through check() so a kept part replays it: "PASS ledgers <page> <size> stacked cells equal the base: <n>"
          if (!bad.length && n > 0) check(`${nm} ${ed.name}-${size} stacked cells equal the base: ${n}`, true);
          else check(`${at} ${t.id}: stacked cells equal the base`, false, bad.slice(0, 4));
        } else {
          const w = t.wrap;
          check(`${at} ${t.id}: a wide table scrolls in its own box (overflow ${w && w.overflow}; ${w && w.sw} over ${w && w.cw})`, !!w && /auto|scroll/.test(w.overflow) && (t.sw <= w.cw + 1 || w.sw > w.cw), w);
          check(`${at} ${t.id}: its first column is sticky`, t.firstSticky === 'sticky', t.firstSticky);
          check(`${at} ${t.id}: a right-edge fade cue (a local cover over a scrolling shade)`, !!w && /linear-gradient/.test(w.bg) && /local/.test(w.attach) && /scroll/.test(w.attach), w);
        }
      }
      if (size === 'phone') check(`${at}: the document is 390px wide`, m.sw === 390, m.sw);
    }
    if (size === 'phone') check(`${tag}: stacked cells compared with the base (${stacked})`, stacked > 0, stacked);
    check(`${tag}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
    check(`${tag}: zero requests left the origin`, A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 4));
  } finally {
    await A.context.close();
  }
}

/* ---------- forms (Task 2) ---------- */
function measureForms() {
  const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const squash = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const edge = (s, k) => `${s.getPropertyValue(`border-${k}-width`)} ${s.getPropertyValue(`border-${k}-style`)} ${s.getPropertyValue(`border-${k}-color`)}`;
  const id = (el) => el.id || el.getAttribute('name') || el.tagName + '.' + String(el.className).split(' ')[0];
  const labels = Array.from(document.querySelectorAll('#main .cs-field > span:first-child, #main .cs-field > legend')).filter(vis).map((l) => {
    const s = getComputedStyle(l);
    return { text: squash(l.textContent).slice(0, 30), size: s.fontSize, weight: s.fontWeight, color: s.color };
  });
  const TEXT = 'input[type="text"], input[type="email"], input[type="tel"], input[type="number"], input[type="date"], input[type="url"], input:not([type]), select';
  const fields = Array.from(document.querySelectorAll('#main .cs-field')).flatMap((f) => Array.from(f.querySelectorAll(TEXT))).filter(vis).map((el) => {
    const s = getComputedStyle(el);
    return { id: id(el), h: Math.round(el.getBoundingClientRect().height * 10) / 10, size: s.fontSize, border: ['top', 'right', 'bottom', 'left'].map((k) => edge(s, k)), radius: s.borderTopLeftRadius };
  });
  const checks = Array.from(document.querySelectorAll('#main .cs-check input')).filter(vis).map((el) => ({ id: id(el), accent: getComputedStyle(el).accentColor }));
  const nested = Array.from(document.querySelectorAll('#main .cs-panel .cs-panel')).filter(vis).map((el) => {
    const s = getComputedStyle(el);
    return { id: id(el), border: ['top', 'right', 'bottom', 'left'].filter((k) => k !== 'top').map((k) => edge(s, k)), shadow: s.boxShadow };
  });
  const btns = Array.from(document.querySelectorAll('#main .cs-btn')).filter(vis).map((b) => {
    const s = getComputedStyle(b);
    const r = b.getBoundingClientRect();
    const af = getComputedStyle(b, '::after');
    const ext = af.content !== 'none' && af.position === 'absolute' ? -(parseFloat(af.top) || 0) - (parseFloat(af.bottom) || 0) : 0;
    return { text: squash(b.textContent).slice(0, 30), primary: b.classList.contains('cs-btn-primary'), danger: b.classList.contains('cs-btn-danger'), small: b.classList.contains('cs-btn-small'), bg: s.backgroundColor, border: edge(s, 'top'), hit: Math.round((r.height + Math.max(0, ext)) * 10) / 10, transition: s.transitionProperty };
  });
  const badges = Array.from(document.querySelectorAll('#main .cs-badge, #main .cs-flag')).filter(vis).map((b) => {
    const s = getComputedStyle(b);
    return { text: squash(b.textContent), border: edge(s, 'top'), bg: s.backgroundColor, color: s.color };
  });
  return { labels, fields, checks, nested, btns, badges, sw: document.documentElement.scrollWidth };
}
async function formsPart(check, S, size, ed) {
  const tag = `forms ${ed.name} ${size}`;
  const { A, fr } = await openAs(S, size, ed);
  try {
    const want = await tokens(fr, COLORS);
    const off = await fr.evaluate(() => window.CVPortal.state.ws.offerings[0].id);
    let badgesSeen = 0;
    for (const r of [`console-offering-${off}`, 'console-brand', 'console-investors']) {
      await go(fr, r);
      const nm = ROUTE_NAME(r);
      if (nm !== 'investors') await shots(A, fr, `${ed.name}-${nm === 'offering' ? 'one-offering' : nm}-${size}`);
      await saveDom(fr, `${ed.name}-${nm}-${size === 'phone' ? '390' : '1280'}`);
      const m = await fr.evaluate(measureForms);
      const at = `${tag} ${nm}`;
      badgesSeen += m.badges.length;
      if (nm !== 'investors') {
        const badL = m.labels.filter((l) => !(l.size === '14px' && l.weight === '600' && l.color === want['--color-ink-2']));
        check(`${at}: field labels (${m.labels.length}) 14px 600 --color-ink-2`, m.labels.length >= 1 && badL.length === 0, badL.slice(0, 3));
        const hh = size === 'phone' ? 44 : 40;
        const edge1 = `1px solid ${want['--color-edge']}`;
        const badF = m.fields.filter((f) => !(Math.abs(f.h - hh) < 0.6 && f.size === '16px' && f.border.every((b) => b === edge1) && f.radius === want.radiusInner));
        check(`${at}: text fields (${m.fields.length}) ${hh}px tall, 16px text, 1px --color-edge border, --radius-inner`, m.fields.length >= 1 && badF.length === 0, badF.slice(0, 3));
        const badC = m.checks.filter((c) => c.accent !== want['--color-night']);
        check(`${at}: checkboxes and radios (${m.checks.length}) accent --color-night`, badC.length === 0, badC.slice(0, 3));
      }
      const badN = m.nested.filter((n) => !(n.border.every(isNone) && n.shadow === 'none'));
      check(`${at}: no panel inside a panel draws a box`, badN.length === 0, badN.slice(0, 3));
      const prim = m.btns.filter((b) => b.primary);
      check(`${at}: primary buttons (${prim.length}) fill --color-night`, prim.every((b) => b.bg === want['--color-night']), prim.filter((b) => b.bg !== want['--color-night']).slice(0, 3));
      const sec = m.btns.filter((b) => !b.primary && !b.danger);
      const ink1 = `1px solid ${want['--color-ink']}`;
      check(`${at}: secondary buttons (${sec.length}) have a 1px ink border`, sec.every((b) => b.border === ink1), sec.filter((b) => b.border !== ink1).slice(0, 3));
      const small = m.btns.filter((b) => b.small && b.hit < 44 - 0.05);
      check(`${at}: small buttons have a 44px hit area`, small.length === 0, small.slice(0, 3));
      const tr = m.btns.filter((b) => /\ball\b|transform/.test(b.transition));
      check(`${at}: buttons move colour and background only`, tr.length === 0, tr.slice(0, 2));
      const badB = m.badges.filter((b) => !(b.text && /^1px solid /.test(b.border) && b.bg !== 'rgba(0, 0, 0, 0)' && b.bg !== b.color));
      check(`${at}: badges and flags (${m.badges.length}) show their word with a 1px border and a tint`, badB.length === 0, badB.slice(0, 3));
      if (size === 'phone') check(`${at}: the document is 390px wide`, m.sw === 390, m.sw);
    }
    check(`${tag}: badges or flags were measured (${badgesSeen})`, badgesSeen > 0, badgesSeen);
    // a required field left empty: the invitation form on Investors (self-serve) shows its error under the field
    if (ed.name === 'diy') {
      await go(fr, 'console-investors');
      await fr.evaluate(() => document.querySelector('[data-action="invite-toggle"]').click());
      await fr.waitForSelector('form[data-form="invite-one"]', { timeout: 5000 });
      await fr.evaluate(() => document.querySelector('form[data-form="invite-one"]').requestSubmit());
      await fr.waitForTimeout(400);
      const e = await fr.evaluate(() => {
        const inp = document.getElementById('iv-last');
        const er = document.getElementById('iv-err-name');
        if (!inp || !er) return null;
        const s = getComputedStyle(er);
        const b = getComputedStyle(er, '::before');
        return { invalid: inp.getAttribute('aria-invalid'), border: getComputedStyle(inp).borderTopColor, color: s.color, under: er.getBoundingClientRect().top >= inp.getBoundingClientRect().bottom - 0.5, icon: (b.content !== 'none' && /url\(/.test(b.maskImage || b.webkitMaskImage || '')) || !!er.querySelector('svg'), text: er.textContent };
      });
      check(`${tag}: a required field left empty shows its error under it in --color-bad with the alert icon, aria-invalid true ("${e && e.text}")`, !!e && e.invalid === 'true' && e.color === want['--color-bad'] && e.border === want['--color-bad'] && e.under && e.icon, e);
      // keyboard focus: Tab from the start of the form reaches a control with a 2px outline offset 2px
      await fr.evaluate(() => {
        const sp = document.createElement('span');
        sp.id = 'look-start';
        sp.tabIndex = -1;
        document.querySelector('form[data-form="invite-one"]').prepend(sp);
        sp.focus();
      });
      await A.page.keyboard.press('Tab');
      await fr.waitForTimeout(100);
      const ring = await fr.evaluate(() => {
        const s = getComputedStyle(document.activeElement);
        return { el: document.activeElement.id, style: s.outlineStyle, width: s.outlineWidth, offset: s.outlineOffset };
      });
      check(`${tag}: a keyboard-focused control shows a 2px outline offset 2px (${ring.el})`, ring.style === 'solid' && ring.width === '2px' && ring.offset === '2px', ring);
    }
    check(`${tag}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
    check(`${tag}: zero requests left the origin`, A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 4));
  } finally {
    await A.context.close();
  }
}

/* ---------- pages (Task 3) ---------- */
function measurePage() {
  const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const SEL = '.cs-panel, .panel, .sec, .sheet';
  const all = Array.from(document.querySelectorAll('#main :is(' + SEL + ')')).filter(vis);
  const name = (el) => el.tagName.toLowerCase() + '.' + String(el.className).split(/\s+/).join('.') + ' "' + String((el.querySelector('h2, h3') || {}).textContent || '').trim().slice(0, 30) + '"';
  const nested = [];
  const top = [];
  all.forEach((el) => (el.parentElement.closest(SEL) && el.parentElement.closest('#main') ? nested : top).push(el));
  const sides = (s) => ['top', 'right', 'bottom', 'left'].map((k) => ({ k, w: s.getPropertyValue(`border-${k}-width`), st: s.getPropertyValue(`border-${k}-style`) }));
  const badNested = nested
    .map((el) => {
      const s = getComputedStyle(el);
      const sd = sides(s).filter((x) => x.k !== 'top' && x.st !== 'none' && x.w !== '0px');
      return sd.length || (s.boxShadow && s.boxShadow !== 'none') ? { el: name(el), sides: sd, shadow: s.boxShadow } : null;
    })
    .filter(Boolean);
  const badTop = top
    .map((el) => {
      const s = getComputedStyle(el);
      const ok = sides(s).every((x) => x.w === '1px' && x.st !== 'none') && parseFloat(s.borderTopLeftRadius) > 0 && s.boxShadow && s.boxShadow !== 'none';
      return ok ? null : { el: name(el), sides: sides(s), radius: s.borderTopLeftRadius, shadow: s.boxShadow };
    })
    .filter(Boolean);
  const pin = getComputedStyle(document.documentElement).getPropertyValue('--cs-nav-pin').trim();
  const bars = Array.from(document.querySelectorAll('#main .tx-bar, #main .fl-bar, #main .bk-bar')).filter(vis).map((b) => ({ cls: b.className, pos: getComputedStyle(b).position, top: getComputedStyle(b).top }));
  return { top: top.length, nested: nested.length, badNested, badTop, sw: document.documentElement.scrollWidth, w: innerWidth, pin, bars };
}
const SHOT_PAGES = { books: 'accounting', taxdocs: 'tax-documents', filings: 'filings' };
async function pagesPart(check, S, size, ed) {
  const tag = `pages ${ed.name} ${size}`;
  const { A, fr } = await openAs(S, size, ed);
  try {
    await go(fr, 'console');
    const menu = await fr.evaluate(() => Array.from(document.querySelectorAll('.cs > .cs-nav nav a')).map((a) => a.getAttribute('href').slice(1)));
    const off = await fr.evaluate(() => window.CVPortal.state.ws.offerings[0].id);
    const routes = menu.concat([`console-offering-${off}`]).concat(ed.name === 'managed' ? ['console-new-client'] : []);
    check(`${tag}: the menu lists its pages (${menu.length})`, menu.length >= 10, menu);
    let barsSeen = 0;
    for (const r of routes) {
      await go(fr, r);
      const nm = ROUTE_NAME(r);
      if (ed.name === 'diy' && SHOT_PAGES[nm]) await shots(A, fr, `${ed.name}-${SHOT_PAGES[nm]}-${size}`);
      await saveDom(fr, `${ed.name}-${nm}-${size === 'phone' ? '390' : '1280'}`);
      const views = [{ at: `${tag} ${nm}`, m: await fr.evaluate(measurePage) }];
      if (r === 'console-taxdocs') {
        const sub = await fr.evaluate(() => (document.querySelector('#main a[href^="#console-taxdocs-"]') || { getAttribute: () => '' }).getAttribute('href').slice(1));
        if (sub) {
          await go(fr, sub);
          views.push({ at: `${tag} ${nm} (a tax document view)`, m: await fr.evaluate(measurePage) });
        }
      }
      for (const { at, m } of views) {
        check(`${at}: no panel inside a panel draws a box (${m.nested} nested)`, m.badNested.length === 0, m.badNested.slice(0, 3));
        check(`${at}: every top-level panel (${m.top}) is complete (four 1px borders, radius, shadow)`, m.badTop.length === 0, m.badTop.slice(0, 3));
        check(`${at}: the document is no wider than the window (${m.sw} of ${m.w})`, m.sw <= m.w, m.sw);
        if (size === 'phone')
          for (const b of m.bars) {
            barsSeen++;
            check(`${at}: the page's sticky bar (${b.cls}) stops under the pinned menu (top ${b.top}, --cs-nav-pin ${m.pin})`, b.pos === 'sticky' && Math.abs(parseFloat(b.top) - parseFloat(m.pin)) < 0.6 && parseFloat(m.pin) > 0, b);
          }
      }
    }
    if (size === 'phone' && ed.name === 'diy') check(`${tag}: sticky page bars were measured (${barsSeen})`, barsSeen >= 1, barsSeen);
    check(`${tag}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
    check(`${tag}: zero requests left the origin`, A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 4));
  } finally {
    await A.context.close();
  }
}

/* ---------- studio (Task 3) ---------- */
function measureStudio() {
  const squash = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const box = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height };
  };
  const pv = document.querySelector('#tb-preview .pv');
  const head = pv && pv.querySelector('.pv-head');
  const logo = head && head.querySelector('.pt-logo');
  const nav = head && head.querySelector('.pv-nav');
  const card = pv && pv.querySelector('.pv-card');
  const hold = pv && pv.querySelector('.hold-bar');
  const ns = nav ? getComputedStyle(nav) : null;
  const cs = card ? getComputedStyle(card) : null;
  const words = {
    labels: Array.from(document.querySelectorAll('#main .cs-field > span:first-child, #main .cs-field > legend, #main label')).map((l) => squash(l.textContent)),
    options: Array.from(document.querySelectorAll('#main option')).map((o) => squash(o.textContent)),
    report: Array.from(document.querySelectorAll('#tb-report li')).map((l) => squash(l.textContent)),
    controls: Array.from(document.querySelectorAll('#main button, #main input, #main select, #main textarea, #main a[href]')).length,
    heads: Array.from(document.querySelectorAll('#main h1, #main h2, #main h3')).map((x) => squash(x.textContent))
  };
  return {
    head: box(head),
    logo: box(logo),
    nav: box(nav),
    navBottom: ns ? `${ns.borderBottomWidth} ${ns.borderBottomStyle} ${ns.borderBottomColor}` : '',
    card: cs ? { sides: ['top', 'right', 'bottom', 'left'].map((k) => `${cs.getPropertyValue(`border-${k}-width`)} ${cs.getPropertyValue(`border-${k}-style`)}`), radius: cs.borderTopLeftRadius, shadow: cs.boxShadow } : null,
    hold: hold ? Math.round(hold.getBoundingClientRect().height * 10) / 10 : null,
    words,
    sw: document.documentElement.scrollWidth
  };
}
async function studioPart(check, S, size) {
  const ed = EDITIONS[1];
  const tag = `studio ${size}`;
  let baseWords = null;
  {
    const { A, fr } = await openAs(S, size, ed, await base());
    try {
      await go(fr, 'console-brand');
      baseWords = (await fr.evaluate(measureStudio)).words;
    } finally {
      await A.context.close();
    }
  }
  const { A, fr } = await openAs(S, size, ed);
  try {
    await go(fr, 'console-brand');
    const want = await tokens(fr, COLORS);
    const m = await fr.evaluate(measureStudio);
    await shots(A, fr, `managed-portal-and-brand-${size}`);
    await saveDom(fr, `managed-brand-studio-${size === 'phone' ? '390' : '1280'}`);
    check(`${tag}: the preview has its masthead, lockup, tab row, panel and hold rule`, !!(m.head && m.logo && m.nav && m.card && m.hold !== null), m);
    if (m.head && m.logo && m.nav) {
      const mid = (b) => b.l + b.w / 2;
      check(`${tag}: the firm's lockup is centred in the masthead (${Math.round(mid(m.logo))} vs ${Math.round(mid(m.head))})`, Math.abs(mid(m.logo) - mid(m.head)) < 2, { logo: m.logo, head: m.head });
      check(`${tag}: the tab row is under the lockup`, m.nav.t >= m.logo.b - 0.5, { logo: m.logo, nav: m.nav });
      check(`${tag}: the tab row closes on a 3px double ink rule (${m.navBottom})`, m.navBottom === `3px double ${want['--color-ink']}`, m.navBottom);
    }
    if (m.card) check(`${tag}: the preview's panel is complete (1px borders, radius, shadow)`, m.card.sides.every((x) => /^1px (solid|dotted)/.test(x)) && parseFloat(m.card.radius) > 0 && m.card.shadow !== 'none', m.card);
    check(`${tag}: the hold rule is 4px (${m.hold})`, m.hold !== null && Math.abs(m.hold - 4) < 0.05, m.hold);
    for (const k of Object.keys(m.words)) check(`${tag}: ${k} equal the base tree's`, JSON.stringify(m.words[k]) === JSON.stringify(baseWords[k]), { now: JSON.stringify(m.words[k]).slice(0, 300), base: JSON.stringify(baseWords[k]).slice(0, 300) });
    if (size === 'phone') check(`${tag}: the document is 390px wide`, m.sw === 390, m.sw);
    check(`${tag}: no script error`, A.errors.length === 0, A.errors.slice(0, 3));
    check(`${tag}: zero requests left the origin`, A.p10.outside.length === 0 && A.net.external.length === 0, A.p10.outside.concat(A.net.external).slice(0, 4));
  } finally {
    await A.context.close();
  }
}

const parts = {
  async overview({ check, S }) {
    for (const ed of EDITIONS) for (const size of SIZES) await overviewPart(check, S, size, ed);
  },
  async ledgers({ check, S }) {
    for (const ed of EDITIONS) for (const size of SIZES) await ledgersPart(check, S, size, ed);
  },
  async forms({ check, S }) {
    for (const ed of EDITIONS) for (const size of SIZES) await formsPart(check, S, size, ed);
  },
  async pages({ check, S }) {
    for (const ed of EDITIONS) for (const size of SIZES) await pagesPart(check, S, size, ed);
  },
  async studio({ check, S }) {
    for (const size of SIZES) await studioPart(check, S, size);
  }
};

process.on('exit', () => made.forEach((t) => X.removeTree(t)));
X.notePhone();
L.runParts(parts, { name: 'CONSOLE PAGES LOOK', unit: 'parts', flag: '--only', browser: true });
