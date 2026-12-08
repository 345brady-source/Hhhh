// gate: browser
// last "SURFACES19: PASS (parts run: 7)"
// Plan 19-20 (BR-17, BR-02, BR-04, BR-11, BR-24, BR-25, BR-27, BR-01): the remaining investor-facing screens in the sponsor's
// theme: the e-sign signer view (field geometry untouched), the data room, the co-investor page (co-<token>) and the tax
// document link page (taxdoc-<token>). Measured in the portal itself: diy.html in the sandboxed frame that refuses every
// connection (lib18.framedAt), the sample firm (lib19 FIRM: Ashwell Ridge, else Kestrel Bay), clock 2026-12-07, each screen
// opened by SHOTS19's own opener (shots19.js OPEN: the e-sign view through phase 4's subscription agreement, P6/P4 libs).
// Looks A and B are retired (19-31): every "direction A / B" of the plan reads "layouts quarterly and office" (the legacy
// maps, 19-26 amendment), stored as tenant.theme.layout (lib19.look); no dir-a/dir-b or look-* class is asserted.
// The firm is given a logo for dark grounds (tenant.logo.darkImage, a 1x1 PNG data URL) so the dark variant is visible.
// "Dark ground" below: the relative luminance of the header row's computed background is under 0.2.
// Chromium with the iPhone 13 profile stands in for WebKit on the phone (the NOTE line says so).
// Parts:
//   signer     the investor's signing view (sign-<envelope>, drawn inside the investor frame, NS.frame.shell) under office
//              at 1280: Graphite and Brand color draw the dark lockup (the logo for dark grounds); White in light draws the
//              full logo, White with the dark appearance (data-theme dark) and with prefers-color-scheme dark and no
//              data-theme (tenant.appearance 'auto') draws the dark lockup; the signing bar's primary (Start/Next/Finish)
//              fills with --brand-fill and takes the theme's corners (the radius every other .btn of the page computes);
//              the page heading in --font-display; Preview › Across the portal: the "E-sign signer view" tile, the draft
//              Header color Graphite over a published White, draws the header on a dark ground (lay-hc-graphite)
//   geometry   look-esign.js's walk (ESIGN LOOK --only signer, run as a child with this process's P18_BASE_COMMIT): every
//              "BOXES <view> <size> <n>" count above 0 and every box within 0.5px of the start commit on the W-9, agreement
//              and countersign views at 1280 and the phone profile; its last line PASS
//   dataroom   the data room as a prospect sees it (#room) under office: each Header color draws its header row
//              (.pt-head.ip-fl-head) on the ground the layout resolves (--ip-h-bg: dark for Graphite and Brand color, not
//              for White), the dark lockup exactly on a dark ground; White with the dark appearance: dark ground, dark
//              lockup; the NDA's consent text, the documents list, the legend and the questions form present with the start
//              commit's words; the heading in --font-display; Preview › Across the portal: the "Data room" tile with the
//              draft Graphite draws its header row on a dark ground
//   coinvestor the co-investor's link (co-<token>) under office, each Header color as dataroom (header row, lockup); its
//              words equal the start commit's
//   taxdoc     the tax document link (taxdoc-<token>) in the browser preview (no server: its message page) under office,
//              each Header color as dataroom, except that this page names no firm (no server, no ?tenant=), so its header
//              shows no logo, as on the start commit (the workspace open here may not be the link's firm); served behind the test server (P6 lib serverPortal; the firm's workspace
//              stored on that server with layout bento, Brand color and the dark logo: neither is the default, office and Graphite): a K-1 delivered to the server, its
//              emailed link opened on a fresh device with no portal data: the page names the firm (?tenant=), reads the
//              firm's look from GET /v1/workspace/brand (body lay-bento lay-hc-brand), draws the header row on a dark
//              ground with the dark lockup and the heading in --font-display; the four-digit field and its words as before;
//              no request to another origin
//   words      the visible words of #view main on the four screens (signer view, data room, co-investor, tax link in the
//              preview) on this tree and on the start commit (P19_BASE_COMMIT): equal, ID-like values masked
//   floors     lib19.floors (19-UI-SPEC §15) on the four screens under quarterly and office at 375, 390, 1280 and 1440, and
//              office with Appearance Dark at 1280 (checkboxes and radio buttons as 24px boxes in 44px rows, except the e-sign
//              document's own fields, data-fid, which pass only by their 44px .sf-hit tap area, the 19-floors rule); lib18.noVendor
//              over the investor text of each
//   NODE_PATH=$(npm root -g) node surfaces19.js [--only signer,geometry,dataroom,coinvestor,taxdoc,words,floors]
// Screenshots: P6_OUT/surfaces19 (<part>-<layout>-<header colour>-<screen>-<width>[-dark].png).
// The last line is "SURFACES19: PASS (parts run: N)" or "SURFACES19: FAIL (parts run: N) - <failed parts>".
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const Y = require('./lib19.js');
const SH = require('./shots19.js');

const X = Y.X;
const L = X.L;
const DAY = SH.DAY;
const DARK_LOGO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
const NAVS = ['light', 'brand', 'graphite'];
const OUT = () => {
  const d = path.join(L.OUT, 'surfaces19');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
L.describeShots([[/^.*\.png$/, 'The signer view, data room, co-investor and tax link pages (plan 19-20): the name says the part, layout, Header color, screen and width (this tree)']]);
X.notePhone(); // the one NOTE line (lib18 prints it once)

const ev = (fr, fn, a) => fr.evaluate(fn, a === undefined ? null : a);
const shot = (A, name) => A.page.screenshot({ path: path.join(OUT(), `${name}.png`) }).catch(() => {});
const VP = { 1280: null, 1440: { width: 1440, height: 900 }, 390: null, 375: { width: 375, height: 667 } };

/**
 * diy.html at width w, o.layout and o.tenant stored before the page's scripts (lib19.look), the logo for dark grounds
 * added; o.scheme 'dark': prefers-color-scheme dark; o.root / o.origin: another tree. Resolves to { A, fr }.
 */
async function openAt(S, w, o) {
  o = o || {};
  const size = w >= 900 ? 'desktop' : 'phone';
  const { A } = await X.framedAt(S, size, Object.assign({ page: 'diy.html', freeze: DAY }, o.root ? { root: o.root, origin: o.origin } : {}));
  if (VP[w]) await A.page.setViewportSize(VP[w]);
  if (o.scheme) await A.page.emulateMedia({ colorScheme: o.scheme });
  const tenant = Object.assign({ logo: { darkImage: DARK_LOGO } }, o.tenant || {});
  await Y.look(A.context, { layout: o.layout, tenant });
  const fr = await A.reload();
  return { A, fr };
}
/** SHOTS19's opener of the screen, then pictures and fonts settled, the demo bar hidden, the top of the page. */
async function screen(A, fr, name) {
  await SH.OPEN[name](fr, A);
  await fr.waitForFunction(() => !document.querySelector('#view [aria-busy="true"]'), null, { timeout: 15000 }).catch(() => {});
  await fr.waitForTimeout(500);
  await ev(fr, () => {
    const d = document.getElementById('demo');
    if (d) d.style.display = 'none';
  });
  await ev(fr, () => (document.fonts ? document.fonts.ready : null)).catch(() => {});
  await ev(fr, () => window.scrollTo(0, 0));
  await fr.waitForTimeout(200);
}

/** The header row of the screen open now (a standalone page's .pt-auth > .pt-head, else the investor frame's .ip-head), measured. */
function headIn() {
  const lum = (c) => {
    const m = String(c).match(/[\d.]+/g) || [];
    if (m.length >= 4 && Number(m[3]) === 0) return null;
    const ch = m.slice(0, 3).map((v) => {
      const s = Number(v) / 255;
      return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const head = document.querySelector('#view .pt-auth > .pt-head') || document.querySelector('#view .ip-head');
  if (!head) return null;
  const tok = (n, prop) => {
    const i = document.createElement('i');
    head.appendChild(i);
    i.style.setProperty(prop || 'color', `var(${n})`);
    const v = getComputedStyle(i).getPropertyValue(prop || 'color');
    i.remove();
    return v;
  };
  const lock = head.querySelector('.lockup');
  const img = lock && lock.querySelector('img');
  const bg = getComputedStyle(head).backgroundColor;
  const h1 = document.querySelector('#view main h1');
  const disp = (() => {
    const i = document.createElement('i');
    document.body.appendChild(i);
    i.style.fontFamily = 'var(--font-display)';
    const v = getComputedStyle(i).fontFamily;
    i.remove();
    return v;
  })();
  return {
    cls: head.className,
    bg,
    hbg: tok('--ip-h-bg'),
    lum: lum(bg),
    lumH: lum(tok('--ip-h-bg')),
    lock: lock ? { dark: lock.classList.contains('lockup-dark'), src: img ? (img.getAttribute('src') || '').slice(0, 40) : '' } : null,
    logoText: ((head.querySelector('.pt-logo') || {}).textContent || '').trim(),
    body: document.body.className,
    theme: document.documentElement.getAttribute('data-theme') || '',
    h1: h1 ? { text: h1.textContent.trim().slice(0, 60), font: getComputedStyle(h1).fontFamily } : null,
    display: disp
  };
}
const darkGround = (m) => (m.lum === null ? m.lumH : m.lum) !== null && (m.lum === null ? m.lumH : m.lum) < 0.2;

/** The standalone header row (data room, co-investor, tax link): the class, the ground, the lockup, the heading face. */
function standaloneHead(check, tag, m, want) {
  if (!m) return check(`${tag}: the header row is drawn`, false, 'no .pt-auth > .pt-head');
  check(`${tag}: the header row takes the theme's header tokens (.ip-fl-head; ${m.bg} = --ip-h-bg ${m.hbg})`, /(^| )ip-fl-head( |$)/.test(m.cls) && m.bg === m.hbg, { cls: m.cls, bg: m.bg, hbg: m.hbg });
  const dark = darkGround(m);
  check(`${tag}: the header row on ${want.dark ? 'a dark' : 'a light'} ground (luminance ${m.lum === null ? 'n/a' : m.lum.toFixed(3)})`, dark === want.dark, { bg: m.bg, lum: m.lum, body: m.body });
  if (want.noLogo) check(`${tag}: the page names no firm (no server, no ?tenant=): no logo in the header, as on the start commit`, !m.lock && !m.logoText, { lock: m.lock, text: m.logoText });
  else check(`${tag}: the ${want.dark ? 'dark lockup (the logo for dark grounds)' : 'full logo (not the dark variant)'}`, !!m.lock && m.lock.dark === want.dark && (!want.dark || m.lock.src === DARK_LOGO.slice(0, 40)), m.lock);
  if (m.h1) check(`${tag}: the heading "${m.h1.text}" in the theme's display face (${m.display})`, m.h1.font === m.display, m.h1);
}

/* ---------- the Preview tiles (19-15's Preview › Across the portal) ---------- */
/** The studio with the published White header under office, the draft Graphite; resolves to the tile's header measure. */
async function tileHead(S, name, prep) {
  const { A, fr } = await openAt(S, 1280, { layout: 'office', tenant: { theme: { nav: 'light' } } });
  try {
    await SH.sample(fr, 'admin');
    if (prep) await prep(fr, A);
    await ev(fr, () => (location.hash = 'console-brand'));
    await fr.waitForSelector('#view .st-tabs', { timeout: 10000 });
    await ev(fr, () => {
      const NS = window.CVPortal;
      NS.studio.draft.set('theme.nav', 'graphite');
      NS.app.render();
    });
    await fr.click('#view [data-action="studio-tab"][data-section="preview"]');
    await fr.waitForTimeout(400);
    const i = await ev(fr, (name) => Array.from(document.querySelectorAll('#view .pv19-tile')).findIndex((t) => (t.querySelector('.pv19-name') || { textContent: '' }).textContent.trim() === name), name);
    if (i < 0) return { missing: true, names: await ev(fr, () => Array.from(document.querySelectorAll('#view .pv19-name')).map((x) => x.textContent.trim())) };
    await ev(fr, (i) => document.querySelectorAll('#view .pv19-tile')[i].scrollIntoView({ block: 'center' }), i);
    const h = await fr.waitForSelector(`#view .pv19-tile:nth-of-type(${i + 1}) iframe`);
    const inner = await h.contentFrame();
    await inner.waitForFunction(() => !!(document.querySelector('#view .pt-auth > .pt-head') || document.querySelector('#view .ip-head')), null, { timeout: 20000 });
    await inner.waitForTimeout(600);
    return await inner.evaluate(headIn);
  } finally {
    await A.context.close().catch(() => {});
  }
}

/* ---------- the start commit ---------- */
let baseP = null;
const made = [];
function base() {
  if (!baseP)
    baseP = (async () => {
      const commit = process.env.P19_BASE_COMMIT || process.env.P18_BASE_COMMIT;
      if (!commit) throw new Error('no start commit: set P19_BASE_COMMIT (or P18_BASE_COMMIT)');
      const t = X.archiveTree(commit, 'p19-20-base-');
      made.push(t);
      const srv = await X.serveDir(t.dir);
      return { dir: t.dir, origin: srv.origin };
    })();
  return baseP;
}
process.on('exit', () => made.forEach((t) => X.removeTree(t)));
/** The words of #view main, ID-like values masked. */
const mainWords = (fr) =>
  ev(fr, () => {
    const m = document.querySelector('#view main') || document.querySelector('#view');
    return m ? m.innerText.replace(/\s+/g, ' ').trim() : '';
  }).then((s) => X.mask(s).replace(/\b(env|doc|inv|room|pr|txd|txl)[-_][A-Za-z0-9_-]+/g, '$1-#'));

/* ---------- the served tax link ---------- */
const P10 = path.join(X.ROOT, '.planning/phases/10-investor-tax-documents-and-withholding/checks');
const LINK_RE = /(https?:\/\/[^\s"<>]+#taxdoc-[A-Za-z0-9_-]{43})/;
async function servedTax(check, S) {
  const T10 = require(path.join(P10, 'lib10.js'));
  const K = require(path.join(P10, 'k1-build.js'));
  const Lib = T10.Lib;
  const srv = await Lib.serverPortal(S);
  const closers = [];
  try {
    const A = await Lib.open(S, { allow: [srv.base], init: srv.init, context: T10.VIEW.desktop });
    closers.push(() => A.context.close());
    const page = A.page;
    await page.goto(S.base);
    await page.waitForFunction(() => !!(window.CVPortal && window.CVPortal.app && window.CVPortal.state));
    await T10.sample(page, { role: 'admin' });
    // the firm's look: layout bento, Header color Brand color (neither the default), the logo for dark grounds
    await page.evaluate((dark) => {
      const NS = window.CVPortal;
      const t = NS.state.ws.tenant;
      // the Header color as the brand endpoint carries it (the top-level nav, as SIGNIN19 stores it: GET /v1/workspace/brand
      // gives theme.layout but not theme.nav, so a Studio-set theme.nav does not reach a served page; reported in 19-20-SUMMARY)
      t.theme = Object.assign({}, t.theme, { layout: 'bento' });
      delete t.theme.nav;
      t.nav = 'brand';
      t.logo = Object.assign({}, t.logo, { darkImage: dark });
      NS.app.save(true);
    }, DARK_LOGO);
    check('served: the console uses the integration server', (await srv.configure(page)) === true);
    await page.waitForFunction(() => !!(window.CVPortal.taxUI && window.CVPortal.taxUI.link), null, { timeout: 15000 }).catch(() => {});
    // the firm's workspace stored on the server (what GET /v1/workspace/brand reads)
    const ws = await page.evaluate(() => JSON.parse(JSON.stringify(window.CVPortal.state.ws)));
    const wid = ws.tenant.id;
    srv.server.store.put('workspaces', { id: wid });
    const cur = srv.server.workspaces.get(wid);
    srv.server.workspaces.put(wid, ws, cur ? cur.version : 0, null);
    // one K-1 for one investor (taxlink-flow's seatK1), delivered
    const L1 = require(K.libs().write);
    const pdf = await L1.PDFDocument.create();
    const font = await pdf.embedFont(L1.StandardFonts.Helvetica);
    ['Schedule K-1 (Form 1065) 2025', 'Part III'].forEach((t, k) => pdf.addPage([612, 792]).drawText(`${t} page ${k + 1}`, { x: 60, y: 720, size: 14, font }));
    const b64 = Buffer.from(await pdf.save()).toString('base64');
    const k = await page.evaluate(
      async ({ b64 }) => {
        const NS = window.CVPortal;
        const ws = NS.state.ws;
        const TD = NS.taxdocs;
        const off = ws.offerings[0];
        const inv = ws.investors.filter((i) => i.onboarding && i.onboarding.status === 'complete' && i.positions.some((p) => p.offeringId === off.id))[0];
        ['taxCert', 'taxW8', 'taxForm', 'taxDelivery'].forEach((x) => delete inv[x]);
        inv.tinLast4 = '6789';
        inv.email = 'partner1@example.com';
        TD.setContact(ws, { name: 'Investor Relations', address: '1 Market Street, Wilmington, DE 19801', phone: '(212) 555-0148', email: 'tax@example.invalid' });
        TD.consent(ws, inv.id, { where: 'portal' });
        const bin = atob(b64);
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        const b = TD.addBatch(ws, { kind: 'k1-1065', year: '2025', offeringId: off.id, fileName: 'k1-2025.pdf', pages: 2, by: 'Check admin', split: { packages: [], loose: [1, 2], scan: false } });
        const p = TD.addPackage(ws, b.id, { first: 1, last: 2, by: 'Check admin' });
        TD.confirm(ws, b.id, p.id, { investorId: inv.id, by: 'Check admin' });
        const doc = TD.toDocument(ws, b.id, p.id, { id: 'txlsurfaces', title: 'Schedule K-1 (Form 1065) 2025', fileName: `k1-1065-2025-${inv.id}.pdf`, size: u8.length, sha256: NS.audit.sha256(u8), by: 'Check admin' });
        await NS.ops.files.put(doc.id, new Blob([u8], { type: 'application/pdf' }));
        NS.app.save(true);
        return { docId: doc.id, batchId: b.id };
      },
      { b64 }
    );
    await page.evaluate((r) => (location.hash = '#' + r), `console-taxdocs-batch-${k.batchId}`);
    await page.waitForSelector('.tx', { timeout: 20000 });
    await page.waitForTimeout(400);
    await T10.press(page, '[data-action=tx-deliver]');
    await page.waitForTimeout(400);
    await T10.press(page, '[data-action=tx-deliver-go]');
    await page.waitForFunction((id) => {
      const d = window.CVPortal.state.ws.docs.find((x) => x.id === id);
      return !!(d && d.tax && d.tax.link && d.tax.link.linkId);
    }, k.docId, { timeout: 20000 }).catch(() => {});
    const r = await srv.call('GET', `/v1/outbox?workspace=${encodeURIComponent(wid)}`);
    const msgs = (r.body && r.body.messages) || [];
    const link = (String((msgs[0] && msgs[0].text) || '').match(LINK_RE) || [])[1] || '';
    check(`served: the server emailed the tax link, naming the firm (?tenant=${wid})`, !!link && new URL(link).searchParams.get('tenant') === wid, link ? link.replace(/#taxdoc-.*/, '#taxdoc-…') : msgs.length);
    // the investor's device: no portal data
    const B = await Lib.open(S, { allow: [srv.base], init: srv.init, context: T10.VIEW.desktop });
    closers.push(() => B.context.close());
    await B.page.goto(link || `${S.base}#taxdoc-none`);
    await B.page.waitForSelector('#txl-last4', { timeout: 30000 }).catch(() => {});
    await B.page.waitForFunction(() => /(^| )lay-bento( |$)/.test(document.body.className), null, { timeout: 10000 }).catch(() => {});
    await B.page.evaluate(() => document.fonts.ready);
    await B.page.waitForTimeout(500);
    await B.page.screenshot({ path: path.join(OUT(), 'taxdoc-served-bento-brand-1280.png') }).catch(() => {});
    const m = await B.page.evaluate(headIn);
    const text = await B.page.evaluate(() => (document.querySelector('#view main') || document.body).innerText);
    check('served taxdoc: the device holds no workspace', await B.page.evaluate(() => !window.CVPortal.state.ws));
    check(`served taxdoc: the firm's layout and Header color from its brand (body ${m && m.body})`, !!m && /(^| )lay-bento( |$)/.test(m.body) && /(^| )lay-hc-brand( |$)/.test(m.body), m && m.body);
    standaloneHead(check, 'served taxdoc', m, { dark: true });
    check('served taxdoc: the four-digit field and the document\'s title, as before', /Schedule K-1 \(Form 1065\) 2025/.test(text) && /Last four digits of the tax number you gave/.test(text), text.slice(0, 300));
    check('served taxdoc: no request to another origin', B.net.external.length === 0, B.net.external.slice(0, 5));
    check('served taxdoc: no page error', B.errors.length === 0, B.errors);
  } finally {
    for (const c of closers.reverse()) await c().catch(() => {});
    await srv.close();
  }
}

/** One standalone screen under office in each Header color, then White in the dark appearance (shared by three parts). */
async function standaloneParts(check, S, name) {
  for (const nav of NAVS) {
    const { A, fr } = await openAt(S, 1280, { layout: 'office', tenant: { theme: { nav } } });
    try {
      await screen(A, fr, name);
      await shot(A, `${name}-office-${nav}-1280`);
      const m = await ev(fr, headIn);
      standaloneHead(check, `${name} office ${nav} 1280`, m, { dark: nav !== 'light', noLogo: name === 'taxdoc' });
      check(`${name} office ${nav}: no page error`, A.errors.length === 0, A.errors);
    } finally {
      await A.context.close().catch(() => {});
    }
  }
  for (const v of [{ tenant: { appearance: 'dark' } }, { tenant: { appearance: 'auto' }, scheme: 'dark' }]) {
    const how = v.scheme ? 'prefers-color-scheme dark' : 'data-theme dark';
    const { A, fr } = await openAt(S, 1280, { layout: 'office', tenant: Object.assign({ theme: { nav: 'light' } }, v.tenant), scheme: v.scheme });
    try {
      await screen(A, fr, name);
      await shot(A, `${name}-office-light-1280-dark${v.scheme ? '-os' : ''}`);
      const m = await ev(fr, headIn);
      check(`${name} office light ${how}: the dark appearance is on (data-theme "${m && m.theme}")`, !!m && (v.scheme ? m.theme !== 'light' : m.theme === 'dark'), m && m.theme);
      standaloneHead(check, `${name} office light ${how}`, m, { dark: true, noLogo: name === 'taxdoc' });
    } finally {
      await A.context.close().catch(() => {});
    }
  }
}

/* ---------- parts ---------- */
const parts = {
  async signer({ check, S }) {
    const cases = NAVS.map((nav) => ({ nav, tenant: { theme: { nav } }, dark: nav !== 'light', how: '' })).concat([
      { nav: 'light', tenant: { theme: { nav: 'light' }, appearance: 'dark' }, dark: true, how: 'data-theme dark' },
      { nav: 'light', tenant: { theme: { nav: 'light' }, appearance: 'auto' }, scheme: 'dark', dark: true, how: 'prefers-color-scheme dark' }
    ]);
    for (const c of cases) {
      const tag = `signer office ${c.nav}${c.how ? ' ' + c.how : ''} 1280`;
      const { A, fr } = await openAt(S, 1280, { layout: 'office', tenant: c.tenant, scheme: c.scheme });
      try {
        await screen(A, fr, 'esign');
        await shot(A, `signer-office-${c.nav}-1280${c.how ? (c.scheme ? '-dark-os' : '-dark') : ''}`);
        const m = await ev(fr, headIn);
        check(`${tag}: the signing view inside the investor frame's header row`, !!m && /(^| )ip-head( |$)/.test(m.cls), m && m.cls);
        check(`${tag}: the ${c.dark ? 'dark lockup' : 'full logo'}`, !!m && !!m.lock && m.lock.dark === c.dark && (!c.dark || m.lock.src === DARK_LOGO.slice(0, 40)), m && m.lock);
        if (m && m.h1) check(`${tag}: the heading "${m.h1.text}" in the theme's display face (${m.display})`, m.h1.font === m.display, m.h1);
        if (!c.how) {
          const bar = await ev(fr, () => {
            const tok = (n) => {
              const i = document.createElement('i');
              document.body.appendChild(i);
              i.style.color = `var(${n})`;
              const v = getComputedStyle(i).color;
              i.remove();
              return v;
            };
            const prim = Array.from(document.querySelectorAll('.sf-bar .btn-primary')).filter((b) => b.getClientRects().length > 0 && !b.hidden);
            const others = Array.from(document.querySelectorAll('#view main .btn')).filter((b) => b.getClientRects().length > 0 && !b.closest('.sf-bar'));
            return { fill: tok('--brand-fill'), prim: prim.map((b) => ({ text: b.innerText.trim(), bg: getComputedStyle(b).backgroundColor, r: getComputedStyle(b).borderTopLeftRadius })), others: others.map((b) => getComputedStyle(b).borderTopLeftRadius) };
          });
          const rs = Array.from(new Set(bar.others));
          check(`${tag}: the signing bar's primary (${bar.prim.map((p) => p.text).join(', ')}) fills with --brand-fill (${bar.fill}) and takes the theme's corners (${rs.join(', ')})`, bar.prim.length >= 1 && bar.prim.every((p) => p.bg === bar.fill) && rs.length === 1 && bar.prim.every((p) => p.r === rs[0]), bar);
        }
        check(`${tag}: no page error`, A.errors.length === 0, A.errors);
      } finally {
        await A.context.close().catch(() => {});
      }
    }
    // Preview › Across the portal: the E-sign signer view tile (a signature waiting for the first activated investor)
    const t = await tileHead(S, 'E-sign signer view', async (fr, A) => {
      await SH.OPEN.esign(fr, A).catch(() => {});
      await SH.sample(fr, 'admin');
    });
    check('signer Preview tile "E-sign signer view": present', !!t && !t.missing, t);
    if (t && !t.missing) check(`signer Preview tile: the draft Graphite header (body lay-hc-graphite; header ground --ip-h-bg ${t.hbg}, dark)`, /(^| )lay-hc-graphite( |$)/.test(t.body) && t.lumH !== null && t.lumH < 0.2 && !!t.lock && t.lock.dark, t);
  },

  async geometry({ check }) {
    const commit = process.env.P18_BASE_COMMIT || process.env.P19_BASE_COMMIT;
    if (!commit) return check('geometry: a start commit (P18_BASE_COMMIT or P19_BASE_COMMIT)', false, 'unset');
    const file = path.join(X.ROOT, '.planning/phases/18-ui-overhaul/checks/look-esign.js');
    const r = cp.spawnSync(process.execPath, [file, '--only', 'signer'], { cwd: X.ROOT, env: Object.assign({}, process.env, { P18_BASE_COMMIT: commit }), encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    const out = String(r.stdout || '') + String(r.stderr || '');
    const boxes = out.split('\n').filter((l) => /^BOXES /.test(l));
    const views = ['w9', 'agreement', 'countersign'];
    for (const size of ['desktop', 'phone']) {
      for (const v of views) {
        const line = boxes.find((l) => l.startsWith(`BOXES ${v} ${size} `));
        const n = line ? Number(line.split(' ')[3]) : 0;
        check(`geometry ${v} ${size}: ${line || 'no BOXES line'} (above 0)`, n > 0, line);
        const fails = out.split('\n').filter((l) => /^FAIL /.test(l) && l.indexOf(`${size}: `) >= 0 && (v === 'w9' ? /W-9/.test(l) : v === 'agreement' ? /agreement signing view/.test(l) : /countersign view/.test(l)));
        check(`geometry ${v} ${size}: every box within 0.5px of the start commit ${commit.slice(0, 8)}`, !!line && fails.length === 0, fails.slice(0, 3));
      }
    }
    const last = out.trim().split('\n').pop();
    check(`geometry: ESIGN LOOK --only signer: ${last}`, last === 'ESIGN LOOK: PASS (parts run: 1)', out.split('\n').filter((l) => /^FAIL /.test(l)).slice(0, 5));
  },

  async dataroom({ check, S }) {
    await standaloneParts(check, S, 'dataroom');
    // the room's own parts, as the prospect sees them (words compared with the start commit in part words)
    const { A, fr } = await openAt(S, 1280, { layout: 'office', tenant: { theme: { nav: 'graphite' } } });
    try {
      await screen(A, fr, 'dataroom');
      const p = await ev(fr, () => ({
        legend: !!document.querySelector('#view .dr-legend'),
        docs: !!document.querySelector('#view .dr-sec h2') && /Documents/.test(document.querySelector('#view main').innerText),
        ask: !!document.querySelector('#view #dr-q-body')
      }));
      check('dataroom: the legend, the documents list and the questions form present', p.legend && p.docs && p.ask, p);
    } finally {
      await A.context.close().catch(() => {});
    }
    const t = await tileHead(S, 'Data room');
    check('dataroom Preview tile "Data room": present', !!t && !t.missing, t);
    if (t && !t.missing) check(`dataroom Preview tile: the draft Graphite header row on a dark ground (${t.bg}), the dark lockup`, /(^| )ip-fl-head( |$)/.test(t.cls) && darkGround(t) && !!t.lock && t.lock.dark, t);
  },

  async coinvestor({ check, S }) {
    await standaloneParts(check, S, 'coinvestor');
  },

  async taxdoc({ check, S }) {
    await standaloneParts(check, S, 'taxdoc');
    await servedTax(check, S);
  },

  async words({ check, S }) {
    const B = await base();
    for (const name of ['esign', 'dataroom', 'coinvestor', 'taxdoc']) {
      const read = async (tree) => {
        const { A, fr } = await openAt(S, 1280, Object.assign({ layout: 'office', tenant: { theme: { nav: 'graphite' } } }, tree ? { root: tree.dir, origin: tree.origin } : {}));
        try {
          await screen(A, fr, name);
          return { text: await mainWords(fr), errors: A.errors.slice() };
        } finally {
          await A.context.close().catch(() => {});
        }
      };
      const here = await read(null);
      const was = await read(B);
      const diff = (() => {
        let i = 0;
        while (i < here.text.length && here.text[i] === was.text[i]) i++;
        return { at: i, here: here.text.slice(Math.max(0, i - 40), i + 80), base: was.text.slice(Math.max(0, i - 40), i + 80) };
      })();
      check(`words ${name}: the visible words of the page (${here.text.length} characters) equal the start commit's`, here.text.length > 20 && here.text === was.text, diff);
      check(`words ${name}: no page error on either tree`, here.errors.length === 0 && was.errors.length === 0, { here: here.errors, base: was.errors });
    }
  },

  async floors({ check, S }) {
    const runs = [];
    for (const layout of ['quarterly', 'office']) for (const w of [375, 390, 1280, 1440]) runs.push({ layout, w });
    runs.push({ layout: 'office', w: 1280, dark: true });
    for (const r of runs) {
      for (const name of ['esign', 'dataroom', 'coinvestor', 'taxdoc']) {
        const tag = `floors ${r.layout} ${r.w}${r.dark ? ' dark' : ''} ${name}`;
        const { A, fr } = await openAt(S, r.w, { layout: r.layout, tenant: r.dark ? { appearance: 'dark' } : null });
        try {
          await screen(A, fr, name);
          await shot(A, `floors-${r.layout}-${name}-${r.w}${r.dark ? '-dark' : ''}`);
          // the e-sign document's own fields (data-fid) are not allowed the 24px row: they pass only through the 19-floors
          // rule, a 44px .sf-hit holding the field's centre and topmost there (lib19 hitPasses)
          const f = await Y.floors(fr, { allow24: ['input[type="checkbox"]:not([data-fid])', 'input[type="radio"]:not([data-fid])'] });
          check(`${tag}: §15 floors (${f.length ? f.join(' | ') : 'none failed'})`, f.length === 0, f);
          const nv = X.noVendor(await Y.investorText(fr));
          check(`${tag}: no vendor, model or library name`, nv.ok, nv.hits && nv.hits.slice(0, 3));
          if (r.dark) {
            const th = await ev(fr, () => document.documentElement.getAttribute('data-theme'));
            check(`${tag}: the dark appearance is on (data-theme ${th})`, th === 'dark', th);
          }
          check(`${tag}: no page error`, A.errors.length === 0, A.errors);
        } finally {
          await A.context.close().catch(() => {});
        }
      }
    }
  }
};

L.runParts(parts, { name: 'SURFACES19', unit: 'parts', flag: '--only', browser: true });
