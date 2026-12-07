// gate: browser
// last "CSP PAGES: PASS (parts run: 4)"
// Plan 15-18 (SE-09, W-07): the pages the integration server serves (SERVE_PORTAL=1, lib15.js servedPortal) run under the
// content security policy of server/lib/pages.mjs (15-13) with no violation. Every page of each part listens for
// 'securitypolicyviolation' from the first script on (an init script records each event's violatedDirective and
// blockedURI and the page's route) and for page errors. Requests to outside hosts are aborted by phase 6's harness
// (Lib.open, as its other checks do) and are not counted: the browser applies the policy before a request reaches the
// harness, so an aborted request is never the policy's doing. They are printed on a NOTE line.
// Parts:
//   console-chromium  the Owner of a new firm (signed up and two-step set through the server's own routes) with the
//                     Kestrel Bay sample's offerings, investors, runs and notices saved to the server: every console menu
//                     page (the links of .cs-nav) at 1280 x 800, then one document (a PDF written with the portal's own
//                     writer and kept in the server's file store) opened in the in-page viewer (NS.esign.viewPdf)
//   portal-chromium   that firm's investor (KBC-1001) invited through POST /v1/invitations and signed in through 15-04's
//                     POST /v1/invite/login: every investor page (the links of #pt-nav) at 390 x 844 with touch, and the
//                     document opened from the Documents page
//   console-webkit    console-chromium in WebKit
//   portal-webkit     portal-chromium in WebKit
//   --policy <file>   every served page gets the policy in <file> instead of its own (the response header is replaced in
//                     the browser's route; pages.mjs is not touched): with a stand-in such as "script-src 'self'" the
//                     check is seen to fail on the pages' inline scripts and fonts
//   NODE_PATH=$(npm root -g) node csp-pages.js [--part console-chromium,portal-chromium,console-webkit,portal-webkit] [--policy <file>]
// The last line is "CSP PAGES: PASS (parts run: N)" or "CSP PAGES: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1'; // every part runs each time (a stand-in policy run must never be kept as a pass)
const fs = require('fs');
const Lib = require('../../06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js');
const { servedPortal, letters } = require('./lib15.js');

const argv = process.argv.slice(2);
const POLICY_FILE = argv.indexOf('--policy') >= 0 ? String(argv[argv.indexOf('--policy') + 1] || '') : '';
const STANDIN = POLICY_FILE ? fs.readFileSync(POLICY_FILE, 'utf8').trim() : '';
const FIRM = 'Harbor Ridge Capital';
const OWNER = 'pat@harborridge.example';
const INVESTOR = 'KBC-1001';
const DOC_TITLE = 'Quarterly Report Q3 2026';
const DESKTOP = { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true };

/** Runs before every page's own scripts: each policy violation, with the route it happened on. */
function watch() {
  window.__cspv = [];
  document.addEventListener('securitypolicyviolation', (e) => window.__cspv.push({ directive: e.violatedDirective || e.effectiveDirective, blocked: e.blockedURI, at: location.pathname + location.hash, source: `${e.sourceFile || ''}:${e.lineNumber || 0}` }));
}

async function until(page, fn, arg, ms) {
  try {
    await page.waitForFunction(fn, arg, { timeout: ms || 15000 });
    return true;
  } catch (e) {
    return false;
  }
}

/** The browser of a part: Chromium is the harness's; WebKit is launched here (a FAIL line when it cannot start). */
async function engine(S, name, check) {
  if (name === 'chromium') return { S, done: async () => {} };
  let wk = null;
  try {
    wk = await require('playwright').webkit.launch();
  } catch (e) {
    check('WebKit starts on this machine', false, String(e && e.message).split('\n')[0]);
    return null;
  }
  return { S: Object.assign({}, S, { browser: wk }), done: () => wk.close().catch(() => {}) };
}

/** A context on the served portal: the harness's route, the violation watch, the stand-in policy when asked. */
async function openOn(E, srv, cookie, ctx) {
  const A = await srv.open(E.S, cookie, { context: ctx });
  await A.context.addInitScript(watch);
  if (STANDIN) {
    await A.context.route(
      (u) => String(u).startsWith(srv.base + '/'),
      async (route) => {
        if (route.request().resourceType() !== 'document') return route.fallback();
        const resp = await route.fetch();
        const headers = Object.assign({}, resp.headers());
        for (const k of Object.keys(headers)) if (k.toLowerCase() === 'content-security-policy') delete headers[k];
        headers['content-security-policy'] = STANDIN;
        return route.fulfill({ response: resp, headers });
      }
    );
  }
  return A;
}

/** A firm with the sample's records and one PDF document in the server's file store; the Owner's console open. */
async function firm(E, srv) {
  const up = await srv.signUp(FIRM, OWNER, letters(16));
  const cookie = await srv.fullSession(up.cookie);
  srv.confirmEmail(up.workspace);
  const A = await openOn(E, srv, cookie, DESKTOP);
  const page = A.page;
  await page.goto(srv.base + '/#console');
  const open = await until(page, (id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id && document.querySelector('.cs-nav nav a')), up.workspace, 30000);
  let doc = null;
  if (open)
    doc = await page.evaluate(
      async ({ investor, title }) => {
        const NS = window.CVPortal;
        const seed = NS.seedWorkspace(NS.TENANTS.find((t) => t.id === 'kestrel-bay'));
        const ws = NS.state.ws;
        for (const k of Object.keys(seed)) if (k !== 'tenant' && k !== 'v') ws[k] = JSON.parse(JSON.stringify(seed[k]));
        const PDFLib = await NS.esignKit.writer();
        const pdf = await PDFLib.PDFDocument.create();
        const pg = pdf.addPage([612, 792]);
        pg.drawText(title, { x: 60, y: 700, size: 24, font: await pdf.embedFont(PDFLib.StandardFonts.HelveticaBold) });
        const bytes = await pdf.save();
        const id = 'doc-csp-check';
        await NS.ops.files.put(id, new Blob([bytes], { type: 'application/pdf' }), { name: 'Quarterly_Report_Q3_2026.pdf', type: 'application/pdf' });
        ws.docs = (ws.docs || []).filter((d) => d.id !== id);
        ws.docs.push({ id, title, fileName: 'Quarterly_Report_Q3_2026.pdf', type: 'application/pdf', size: bytes.length, sha256: NS.audit.sha256(bytes), cat: 'Report', offeringId: null, audience: 'investors', investors: [investor], date: '2026-11-03', taxYear: '', publishedAt: new Date().toISOString(), publishedBy: 'Pat Owner' });
        NS.app.save(true);
        return { id, investors: ws.investors.length };
      },
      { investor: INVESTOR, title: DOC_TITLE }
    );
  // The save reaches the server (the investor's part is read from it).
  for (let i = 0; i < 50; i++) {
    const got = srv.opened(up.workspace);
    if (got && (got.ws.docs || []).some((d) => d.id === 'doc-csp-check') && (got.ws.investors || []).length) break;
    await page.waitForTimeout(200);
  }
  return { up, cookie, A, open, doc };
}

/** Each link's route opened in turn; resolves to the routes that did not render. */
async function visit(page, routes, ready) {
  const missed = [];
  for (const r of routes) {
    await page.evaluate((hash) => {
      const v = document.querySelector('#view');
      if (v) v.insertAdjacentHTML('beforeend', '<i data-csp-old hidden></i>'); // gone once the route renders
      if (location.hash === '#' + hash) window.CVPortal.app.render(); // the page already on screen: drawn again
      else location.hash = hash;
    }, r.replace(/^#/, ''));
    const ok = await until(page, ready, r, 15000);
    await page.waitForTimeout(500);
    if (!ok) missed.push(r);
  }
  return missed;
}

async function report(check, A, what) {
  await A.page.waitForTimeout(400);
  const v = await A.page.evaluate(() => (window.__cspv || []).slice()).catch((e) => [{ directive: 'unread', blocked: String(e.message).slice(0, 120) }]);
  const pageErrors = A.errors.filter((x) => /^pageerror:/.test(x));
  check(`${what}: 0 securitypolicyviolation events`, v.length === 0, v.slice(0, 12));
  check(`${what}: no page error`, pageErrors.length === 0, pageErrors.slice(0, 5));
  if (A.net.external.length) console.log(`NOTE ${what}: outside requests aborted by the harness (not counted): ${A.net.external.slice(0, 5).join(' ')}`);
}

async function consolePart(check, S, name) {
  const E = await engine(S, name, check);
  if (!E) return;
  const srv = await servedPortal();
  let A = null;
  try {
    const f = await firm(E, srv);
    A = f.A;
    const page = A.page;
    check('the Owner’s console opens from the served page', f.open);
    check('the sample’s records and one PDF document are saved to the server', !!f.doc && f.doc.investors > 0, f.doc);
    if (!f.open) return await report(check, A, `console (${name}, 1280 x 800)`);
    const routes = await page.evaluate(() => [...new Set([...document.querySelectorAll('.cs-nav nav a[href^="#"]')].map((a) => a.getAttribute('href')))]);
    check('the console menu lists its pages', routes.length >= 10, routes);
    const missed = await visit(page, routes, (hash) => location.hash === hash && !document.querySelector('#view [data-csp-old]') && !!document.querySelector('#view .cs-panel-head h2, #view h1, #view h2'));
    check(`every console menu page renders (${routes.length})`, missed.length === 0, missed);
    // One document in the in-page viewer: the file read back from the server's store and drawn by the e-sign page view.
    const shown = await page.evaluate(async (title) => {
      const NS = window.CVPortal;
      const blob = await NS.ops.files.get('doc-csp-check');
      if (!blob) return { pages: 0, why: 'no file' };
      const body = document.createElement('div');
      body.id = 'csp-check-viewer';
      document.body.appendChild(body);
      await NS.esign.viewPdf(body, blob, title, true);
      const img = body.querySelector('img.doc-page, canvas');
      if (img && img.tagName === 'IMG') await new Promise((ok) => (img.complete ? ok() : img.addEventListener('load', ok)));
      return { pages: body.querySelectorAll('img.doc-page, canvas').length, text: body.innerText.slice(0, 120) };
    }, DOC_TITLE);
    check('one document opens in the in-page viewer', shown.pages >= 1, shown);
    await report(check, A, `console (${name}, 1280 x 800)`);
  } finally {
    if (A) await A.context.close().catch(() => {});
    await srv.close();
    await E.done();
  }
}

async function portalPart(check, S, name) {
  const E = await engine(S, name, check);
  if (!E) return;
  const srv = await servedPortal();
  let O = null;
  let B = null;
  try {
    const f = await firm(E, srv);
    O = f.A;
    check('the firm’s console opens and its records are saved', f.open && !!f.doc, f.doc);
    const made = await srv.call('POST', '/v1/invitations', {
      cookie: f.cookie,
      body: { workspace: f.up.workspace, sendEmail: false, portalUrl: `${srv.base}/portal.html`, firm: { name: FIRM, supportEmail: 'ir@harborridge.example' }, investor: { id: INVESTOR, contact: 'Jordan Davis', title: 'Davis Family Trust', type: 'trust', email: 'jordan.davis@example.com' }, offering: null, invitation: { cents: 0 } }
    });
    check('the investor’s invitation is made by the server', made.status === 200 && !!(made.body && made.body.token), { status: made.status, text: String(made.text).slice(0, 200) });
    if (!(made.body && made.body.token)) return;
    const res = await fetch(srv.base + '/v1/invite/login', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: srv.base, 'X-Invite-Token': made.body.token }, body: JSON.stringify({ password: letters(16) }) });
    const set = res.headers.getSetCookie();
    const cookie = set.length ? set[0].split(';')[0] : '';
    check('the investor signs in through POST /v1/invite/login', res.status === 201 && !!cookie, res.status);
    if (!cookie) return;
    await O.context.close().catch(() => {});
    O = null;
    B = await openOn(E, srv, cookie, PHONE);
    const page = B.page;
    await page.goto(srv.base + '/portal.html#overview');
    const open = await until(page, () => !!(window.CVPortal && window.CVPortal.state.ws && document.querySelector('#pt-nav a')), null, 30000);
    check('the investor’s portal opens from the served page', open, await page.evaluate(() => ({ hash: location.hash, text: (document.querySelector('#view') || document.body).innerText.slice(0, 200) })).catch(() => ''));
    if (!open) return await report(check, B, `investor pages (${name}, 390 x 844, touch)`);
    const routes = await page.evaluate(() => [...new Set([...document.querySelectorAll('#pt-nav a[href^="#"]:not(.pt-nav-out)')].map((a) => a.getAttribute('href')))]);
    check('the investor menu lists its pages', routes.length >= 4, routes);
    const missed = await visit(page, routes, (hash) => location.hash === hash && !document.querySelector('#view [data-csp-old]') && !!document.querySelector('#view h1, #view h2'));
    check(`every investor page renders (${routes.length})`, missed.length === 0, missed);
    // The document from the Documents page, in the in-page viewer.
    await page.evaluate(() => (location.hash = 'documents'));
    const listed = await until(page, () => !!document.querySelector('[data-action=open-doc][data-id="doc-csp-check"]'), null, 15000);
    check('the Documents page lists the document', listed);
    if (listed) {
      await page.locator('[data-action=open-doc][data-id="doc-csp-check"]').first().click();
      const drawn = await until(page, () => !!document.querySelector('#dlg img.doc-page, #dlg canvas'), null, 20000);
      check('the document opens in the in-page viewer', drawn, await page.evaluate(() => (document.querySelector('#dlg') || document.body).innerText.slice(0, 200)));
    }
    await report(check, B, `investor pages (${name}, 390 x 844, touch)`);
  } finally {
    if (O) await O.context.close().catch(() => {});
    if (B) await B.context.close().catch(() => {});
    await srv.close();
    await E.done();
  }
}

if (STANDIN) console.log(`NOTE the served pages get the stand-in policy of ${POLICY_FILE}: ${STANDIN}`);
Lib.runParts(
  {
    'console-chromium': ({ check, S }) => consolePart(check, S, 'chromium'),
    'portal-chromium': ({ check, S }) => portalPart(check, S, 'chromium'),
    'console-webkit': ({ check, S }) => consolePart(check, S, 'webkit'),
    'portal-webkit': ({ check, S }) => portalPart(check, S, 'webkit')
  },
  { name: 'CSP PAGES', unit: 'parts', flag: '--part', browser: true }
);
