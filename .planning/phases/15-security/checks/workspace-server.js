// gate: browser
// last "WORKSPACE SERVER: PASS (parts run: 7)"
// Plan 15-17 (SE-07, SE-11, SE-13; W-03): the console on a page the integration server serves (SERVE_PORTAL=1, the
// configuration injected with signInServer) works from the server's sealed workspace. Each part starts its own server
// (lib15.js servedPortal) with a DATA_KEY made here; people are signed up and signed in through the server's own routes
// and the session cookie is given to the browser context. Nothing opened from the store is printed.
// Parts:
//   load-save      the Owner at 1280 x 800: the console opens from GET /v1/workspace, a change on a console page is saved
//                  with PUT and its version (the server's version goes up), a reload shows it, and browser storage holds
//                  no workspace ('ws:' key), no client list, no role and no token
//   NODE_PATH=$(npm root -g) node workspace-server.js [--part load-save]
// The last line is "WORKSPACE SERVER: PASS (parts run: N)" or "WORKSPACE SERVER: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1'; // every part runs each time
const Lib = require('../../06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js');
const { servedPortal, letters } = require('./lib15.js');

const FIRM = 'Harbor Ridge Capital';
const OWNER = 'pat@harborridge.example';
const PHONE_NEW = '(212) 555-0147';

/** Wait for a condition in the page; false (not a throw) when it does not come. */
async function until(page, fn, arg, ms) {
  try {
    await page.waitForFunction(fn, arg, { timeout: ms || 15000 });
    return true;
  } catch (e) {
    return false;
  }
}
/** The console of the session's workspace is on screen (the server's workspace id is the portal's). */
const consoleOpen = (page, wid) => until(page, (id) => !!(window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id === id && document.querySelector('#view .cs-panel-head h2, #view h1, #view h2')), wid);
/** Every key and value of the page's browser storage (localStorage and sessionStorage), as text. */
const storageOf = (page) =>
  page.evaluate(() => {
    const out = [];
    for (const s of [localStorage, sessionStorage]) for (let i = 0; i < s.length; i++) out.push([s.key(i), s.getItem(s.key(i))]);
    return out;
  });

/** The Owner of a new firm with a full session, the console open in a 1280 x 800 context. */
async function ownerConsole(S, srv, ctx) {
  const up = await srv.signUp(FIRM, OWNER, letters(16));
  const cookie = await srv.fullSession(up.cookie);
  const A = await srv.open(S, cookie, { context: ctx });
  await A.page.goto(srv.base + '/#console');
  const open = await consoleOpen(A.page, up.workspace);
  return { up, cookie, A, open };
}

async function loadSave({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  try {
    const o = await ownerConsole(S, srv);
    A = o.A;
    const page = A.page;
    const cookieValue = o.cookie.split('=')[1];
    check('the console opens from the server (the session’s workspace on screen)', o.open, await page.evaluate(() => ({ route: location.hash, id: window.CVPortal && window.CVPortal.state.ws && window.CVPortal.state.ws.tenant.id, role: window.CVPortal && window.CVPortal.state.role })));
    const v1 = srv.opened(o.up.workspace);
    check('the firm’s first workspace is stored on the server (version 1)', !!v1 && v1.version >= 1, v1 ? v1.version : 0);

    await page.evaluate(() => (location.hash = 'console-brand'));
    const brand = await until(page, () => !!document.querySelector('#tb-support-phone'), null, 10000);
    check('the Portal and brand page shows the support phone field', brand);
    if (brand) {
      await page.fill('#tb-support-phone', PHONE_NEW);
      await page.locator('#tb-support-phone').dispatchEvent('change');
    }
    let v2 = null;
    for (let i = 0; i < 30; i++) {
      v2 = srv.opened(o.up.workspace);
      if (v2 && v1 && v2.version > v1.version && v2.ws.tenant && v2.ws.tenant.support && v2.ws.tenant.support.phone === PHONE_NEW) break;
      await page.waitForTimeout(200);
    }
    check('the change is saved on the server and its version went up', !!v2 && !!v1 && v2.version > v1.version && v2.ws.tenant.support.phone === PHONE_NEW, { before: v1 ? v1.version : 0, after: v2 ? v2.version : 0 });

    await page.reload();
    await consoleOpen(page, o.up.workspace);
    await page.evaluate(() => (location.hash = 'console-brand'));
    await until(page, () => !!document.querySelector('#tb-support-phone'), null, 10000);
    const shown = await page.evaluate(() => (document.querySelector('#tb-support-phone') || {}).value || '');
    check('a reload shows the saved change', shown === PHONE_NEW, shown);

    const kept = await storageOf(page);
    const bad = kept.filter(([k, v]) => /(^|:)ws:/.test(k) || /(^|:)(clients|role)$/.test(k) || String(v).includes(cookieValue) || /"token"\s*:\s*"[^"]/.test(String(v)));
    check('browser storage holds no workspace, client list, role or token', bad.length === 0, bad.map(([k]) => k));
    check('no page error', !A.errors.length, A.errors.slice(0, 5));
    check('no request left this machine', !A.net.external.length, A.net.external.slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    await srv.close();
  }
}

Lib.runParts({ 'load-save': loadSave }, { name: 'WORKSPACE SERVER', unit: 'parts', flag: '--part', browser: true });
