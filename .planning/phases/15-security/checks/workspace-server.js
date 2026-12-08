// gate: browser
// last "WORKSPACE SERVER: PASS (parts run: 7)"
// Plan 15-17 (SE-07, SE-11, SE-13; W-03): the console on a page the integration server serves (SERVE_PORTAL=1, the
// configuration injected with signInServer) works from the server's sealed workspace. Each part starts its own server
// (lib15.js servedPortal) with a DATA_KEY made here; people are signed up and signed in through the server's own routes
// and the session cookie is given to the browser context. Nothing opened from the store is printed.
// Parts:
//   load-save      the Owner at 1280 x 800: the console opens from GET /v1/workspace, a change on a console page is saved
//                  with PUT and its version (the server's version goes up), a reload shows it, and browser storage holds
//                  no workspace ('ws:' key), no client list, no role and no token; the Integrations page shows the one
//                  line instead of the server address and token fields, and its calls carry no Authorization header
//   files          a document published on the console's Documents page is read back from the server's file store (the
//                  same bytes, also through the console's own file store) and IndexedDB holds no 'cvp-documents' file
//   refused        Staff (the server's 'team' role) changes an offering through the console's save: the toast shows the
//                  server's sentence (REFUSALS.configure) and the page shows the stored name again
//   conflict       two contexts for the Owner: the second save gets the 409 sentence with a Reload button, and Reload
//                  loads the newer version
//   fresh          the Admin (sign-in older than 10 minutes) changes an investor's bank account: 'Enter your password
//                  again' appears and fits or scrolls at 390 x 844; Cancel leaves the stored account and the screen as
//                  they were; the right password saves the change
//   minimization   an investor invited from the console in server mode (its own form) and onboarded with SSN
//                  000-12-3456 through phase 6's walk, then imported by the console: the stored workspace (opened with
//                  this check's DATA_KEY) and every browser storage area of both devices hold no full taxpayer number
//   preview-same   the no-server preview and the managed edition behave as the base tree does: diy.html in a sandboxed
//                  frame whose policy refuses every connection (as phase 6's no-network.js): a sign-up makes no request,
//                  and the storage keys after it equal the base tree's for the same steps; index.html (managed) at 1280 x
//                  800 loads no session.js and its storage keys after opening the console equal the base tree's. The base
//                  tree is P15_BASE (the gate's) or, run alone, diy.html, index.html and assets/ of O/base-commit.txt
//                  extracted into a temporary folder (removed after).
//   --plant served   this tree's diy.html is given a sign-in server inside the frame (the proof that the part fails)
//   NODE_PATH=$(npm root -g) node workspace-server.js [--part load-save,files,refused,conflict,fresh,minimization,preview-same] [--plant served]
// The last line is "WORKSPACE SERVER: PASS (parts run: N)" or "WORKSPACE SERVER: FAIL (parts run: N) - <failed parts>".
process.env.GATE_FRESH = '1'; // every part runs each time
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFileSync } = require('child_process');
const Lib = require('../../06-onboarding-forms-w-9-and-w-8-collected-in-the-investor-onboa/checks/lib.js');
const { servedPortal, letters, ROOT } = require('./lib15.js');
const { REFUSALS } = require(path.join(ROOT, 'assets/js/roles.js'));

const FIRM = 'Harbor Ridge Capital';
const OWNER = 'pat@harborridge.example';
const PHONE_NEW = '(212) 555-0147';
const PHONE_OTHER = '(212) 555-0199';
const ONE_LINE = 'This portal signs you in on its own server; no access token is needed.';
const CONFLICT = 'Someone else saved changes. Reload to see them.';
const ROUTING = '500000005';
const ACCOUNT = '000123456789';
const ACCOUNT_NEW = '000123450001';
const SSN = '000-12-3456';
const PHONE_PROFILE = { width: 390, height: 844 };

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

    // 19-11 re-base (BR-14): the support fields are in the Brand Studio's Pages section and are saved as a draft until Publish
    await page.evaluate(() => (location.hash = 'console-brand'));
    await until(page, () => !!document.querySelector('#view [data-action="studio-tab"][data-section="pages"]'), null, 10000);
    await page.locator('#view [data-action="studio-tab"][data-section="pages"]').click().catch(() => {});
    const brand = await until(page, () => !!document.querySelector('#tb-support-phone'), null, 10000);
    check('the Portal and brand page shows the support phone field', brand);
    if (brand) {
      const before = await page.evaluate(() => window.CVPortal.state.ws.tenant.support.phone);
      await page.fill('#tb-support-phone', PHONE_NEW);
      await page.locator('#tb-support-phone').dispatchEvent('change');
      const drafted = await page.evaluate(() => {
        const t = window.CVPortal.state.ws.tenant;
        return { live: t.support.phone, draft: ((t.draft && t.draft.fields) || {})['support.phone'] };
      });
      check('before Publish the live tenant is unchanged and the draft holds the new phone (19-11, BR-14)', drafted.live === before && drafted.draft === PHONE_NEW, drafted);
      await page.locator('#view [data-action="studio-publish"]').click();
      const live = await until(page, (p) => window.CVPortal.state.ws.tenant.support.phone === p && !window.CVPortal.state.ws.tenant.draft, PHONE_NEW, 10000);
      check('Publish changes puts it in the live tenant and clears the draft', live);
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
    await until(page, () => !!document.querySelector('#view [data-action="studio-tab"][data-section="pages"]'), null, 10000);
    await page.locator('#view [data-action="studio-tab"][data-section="pages"]').click().catch(() => {});
    await until(page, () => !!document.querySelector('#tb-support-phone'), null, 10000);
    const shown = await page.evaluate(() => (document.querySelector('#tb-support-phone') || {}).value || '');
    check('a reload shows the saved change', shown === PHONE_NEW, shown);

    const kept = await storageOf(page);
    const bad = kept.filter(([k, v]) => /(^|:)ws:/.test(k) || /(^|:)(clients|role)$/.test(k) || String(v).includes(cookieValue) || /"token"\s*:\s*"[^"]/.test(String(v)));
    check('browser storage holds no workspace, client list, role or token', bad.length === 0, bad.map(([k]) => k));

    // W-03: the Integrations page asks for no address or token, and the portal's calls to its server carry the cookie only.
    const calls = [];
    page.on('request', (r) => r.url().startsWith(srv.base + '/') && /\/(v1|health)/.test(r.url()) && calls.push({ url: r.url().replace(srv.base, ''), auth: r.headers().authorization || '' }));
    await page.evaluate(() => (location.hash = 'console-integrations'));
    await until(page, () => !!document.querySelector('[data-action=iv-check]'), null, 10000);
    const iv = await page.evaluate(() => ({ text: document.querySelector('#view').innerText, token: !!document.querySelector('#iv-token'), address: !!document.querySelector('#iv-server') }));
    check('the Integrations page shows the one line and no address or token field', iv.text.includes(ONE_LINE) && !iv.token && !iv.address, { line: iv.text.includes(ONE_LINE), token: iv.token, address: iv.address });
    if (await page.locator('[data-action=iv-check]').count()) await page.click('[data-action=iv-check]');
    await page.waitForTimeout(1500);
    const viaIv = calls.filter((c) => /^\/(health|v1\/connectors)/.test(c.url));
    check('the Integrations page’s calls go to this server with no Authorization header', viaIv.length > 0 && calls.every((c) => !c.auth), calls.slice(0, 6));
    check('no page error', !A.errors.length, A.errors.slice(0, 5));
    check('no request left this machine', !A.net.external.length, A.net.external.slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    await srv.close();
  }
}

/** A Playwright check of every storage area of a page: localStorage, sessionStorage, IndexedDB (every store) and cookies. */
const everyStorage = (page) =>
  page.evaluate(async () => {
    const out = [];
    for (const s of [localStorage, sessionStorage]) for (let i = 0; i < s.length; i++) out.push(s.key(i) + '=' + s.getItem(s.key(i)));
    out.push('cookie=' + document.cookie);
    const dbs = indexedDB.databases ? await indexedDB.databases() : [];
    for (const d of dbs) {
      const db = await new Promise((ok, no) => {
        const r = indexedDB.open(d.name);
        r.onsuccess = () => ok(r.result);
        r.onerror = () => no(r.error);
      });
      for (const name of Array.from(db.objectStoreNames)) {
        const all = await new Promise((ok) => {
          const q = db.transaction(name, 'readonly').objectStore(name).getAll();
          q.onsuccess = () => ok(q.result);
          q.onerror = () => ok([]);
        });
        for (const v of all) {
          if (v && v.bytes instanceof ArrayBuffer) out.push(d.name + '/' + name + '=' + new TextDecoder('latin1').decode(v.bytes));
          else if (v instanceof Blob) out.push(d.name + '/' + name + '=' + (await v.text()));
          else out.push(d.name + '/' + name + '=' + JSON.stringify(v));
        }
      }
      db.close();
    }
    return out.join('\n');
  });
/** The 'cvp-documents' files kept in this browser's IndexedDB (0 when the store was never made). */
const idbFiles = (page) =>
  page.evaluate(async () => {
    const dbs = indexedDB.databases ? await indexedDB.databases() : [];
    if (!dbs.some((d) => d.name === 'cvp-documents')) return 0;
    return new Promise((ok) => {
      const r = indexedDB.open('cvp-documents');
      r.onsuccess = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains('files')) return ok(0);
        const q = db.transaction('files', 'readonly').objectStore('files').count();
        q.onsuccess = () => ok(q.result);
        q.onerror = () => ok(-1);
      };
      r.onerror = () => ok(-1);
    });
  });
/** A change made through the console's own save path (what a person's edit on a page does): fn(ws) in the page, then save. */
const consoleChange = (page, fn, arg) => page.evaluate(({ src, arg }) => {
  const NS = window.CVPortal;
  // eslint-disable-next-line no-new-func
  new Function('ws', 'arg', src)(NS.state.ws, arg);
  NS.app.save();
  NS.app.render();
}, { src: fn, arg });
const toastsOf = (page) => page.evaluate(() => Array.from(document.querySelectorAll('#toasts .toast')).map((n) => n.innerText.trim()));
/** The Owner's workspace with the Kestrel Bay sample's offerings and one investor with a bank account, saved by the console. */
async function seedFirm(page, bank) {
  await page.evaluate(({ routing, account, bank }) => {
    const NS = window.CVPortal;
    const seed = NS.seedWorkspace(NS.TENANTS.find((t) => t.id === 'kestrel-bay'));
    const ws = NS.state.ws;
    ws.offerings = JSON.parse(JSON.stringify(seed.offerings));
    ws.tenant.postalAddress = '1 Harbor Way, Boston, MA 02110';
    // One of the sample's investors (a complete record), with the check's bank account.
    const inv = JSON.parse(JSON.stringify(seed.investors[0]));
    if (bank) inv.payment = { method: 'ach', bank: { holder: inv.title, routing, account, type: 'checking' } };
    ws.investors.push(inv);
    NS.app.save(true);
  }, { routing: ROUTING, account: ACCOUNT, bank: bank !== false });
}
/** Wait until the server's stored workspace satisfies fn (polled), or give up. */
async function stored(srv, wid, fn, ms) {
  const until = Date.now() + (ms || 8000);
  for (;;) {
    const got = srv.opened(wid);
    if (got && fn(got.ws, got.version)) return got;
    if (Date.now() > until) return got;
    await new Promise((r) => setTimeout(r, 200));
  }
}

async function filesPart({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  try {
    const o = await ownerConsole(S, srv);
    A = o.A;
    const page = A.page;
    check('the console opens from the server', o.open);
    const bytes = Buffer.from('%PDF-1.4\n% Harbor Ridge quarterly letter, files check\n%%EOF\n');
    await page.evaluate(() => (location.hash = 'console-docs'));
    await until(page, () => !!document.querySelector('#dup-files'), null, 10000);
    await page.setInputFiles('#dup-files', { name: 'Q4-letter.pdf', mimeType: 'application/pdf', buffer: bytes });
    await page.waitForTimeout(300);
    await page.click('[data-action=docs-publish]');
    const published = await until(page, () => (window.CVPortal.state.ws.docs || []).some((d) => d.fileName === 'Q4-letter.pdf'), null, 15000);
    check('the document is published on the Documents page', published);
    const id = await page.evaluate(() => ((window.CVPortal.state.ws.docs || []).find((d) => d.fileName === 'Q4-letter.pdf') || {}).id || '');
    const r = await fetch(srv.base + '/v1/workspace/files/' + encodeURIComponent(id), { headers: { Cookie: o.cookie, Origin: srv.base } });
    const back = Buffer.from(await r.arrayBuffer());
    check('the server’s file store holds the document (the same bytes)', r.status === 200 && back.equals(bytes), { status: r.status, size: back.length });
    const viaConsole = await page.evaluate(async (fid) => {
      const b = await window.CVPortal.ops.files.get(fid);
      return b ? await b.text() : null;
    }, id);
    check('the console reads the document back from the server', viaConsole === bytes.toString('latin1'), viaConsole && viaConsole.slice(0, 40));
    const v = await stored(srv, o.up.workspace, (ws) => (ws.docs || []).some((d) => d.id === id));
    check('the stored workspace lists the document', !!v && (v.ws.docs || []).some((d) => d.id === id));
    const n = await idbFiles(page);
    check('IndexedDB holds no cvp-documents file', n === 0, n);
    check('no page error', !A.errors.length, A.errors.slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    await srv.close();
  }
}

async function refusedPart({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  let B = null;
  try {
    const o = await ownerConsole(S, srv);
    A = o.A;
    await seedFirm(A.page);
    const seeded = await stored(srv, o.up.workspace, (ws) => (ws.offerings || []).length > 0);
    check('the Owner’s offerings are stored', !!seeded && seeded.ws.offerings.length > 0);
    await A.context.close();
    A = null;
    const staff = await srv.person(o.up.workspace, 'team');
    const cookie = await srv.fullSession(staff.cookie);
    B = await srv.open(S, cookie);
    const page = B.page;
    await page.goto(srv.base + '/#console-offerings');
    const open = await consoleOpen(page, o.up.workspace);
    const name = seeded ? seeded.ws.offerings[0].name : '';
    check('Staff’s console opens from the server', open, await page.evaluate(() => window.CVPortal.state.role));
    const before = srv.opened(o.up.workspace);
    await consoleChange(page, 'ws.offerings[0].name = arg;', 'Renamed By Staff Fund');
    const shown = await until(page, (want) => Array.from(document.querySelectorAll('#toasts .toast')).some((n) => n.innerText.includes(want)), REFUSALS.configure, 8000);
    check('the toast shows the server’s sentence (REFUSALS.configure)', shown, await toastsOf(page));
    const back = await until(page, (nm) => window.CVPortal.state.ws.offerings[0].name === nm, name, 8000);
    const text = await page.evaluate(() => document.querySelector('#view').innerText);
    check('the page shows the stored name again', back && text.includes(name) && !text.includes('Renamed By Staff Fund'), { back, has: text.includes(name) });
    const after = srv.opened(o.up.workspace);
    check('nothing was stored', after.version === before.version && after.ws.offerings[0].name === name, { before: before.version, after: after.version });
    check('no page error', !B.errors.length, B.errors.slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    if (B) await B.context.close().catch(() => {});
    await srv.close();
  }
}

async function conflictPart({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  let B = null;
  try {
    const o = await ownerConsole(S, srv);
    A = o.A;
    await stored(srv, o.up.workspace, (ws, v) => v >= 1);
    B = await srv.open(S, o.cookie);
    await B.page.goto(srv.base + '/#console-brand');
    check('two contexts open the Owner’s console', o.open && (await consoleOpen(B.page, o.up.workspace)));
    await A.page.evaluate(() => (location.hash = 'console-brand'));
    // 19-11 re-base (BR-14): the support fields are in the Brand Studio's Pages section; a change is a draft until Publish
    const pagesTab = async (page) => {
      await until(page, () => !!document.querySelector('#view [data-action="studio-tab"][data-section="pages"]'), null, 10000);
      await page.locator('#view [data-action="studio-tab"][data-section="pages"]').click().catch(() => {});
      await until(page, () => !!document.querySelector('#tb-support-phone'), null, 10000);
    };
    await pagesTab(A.page);
    await pagesTab(B.page);
    await A.page.fill('#tb-support-phone', PHONE_NEW);
    await A.page.locator('#tb-support-phone').dispatchEvent('change');
    await A.page.locator('#view [data-action="studio-publish"]').click();
    const first = await stored(srv, o.up.workspace, (ws) => ws.tenant.support.phone === PHONE_NEW);
    check('the first context’s change is saved', !!first && first.ws.tenant.support.phone === PHONE_NEW);
    await B.page.fill('#tb-support-phone', PHONE_OTHER); // the draft's save is B's second save
    await B.page.locator('#tb-support-phone').dispatchEvent('change');
    const said = await until(B.page, (want) => Array.from(document.querySelectorAll('#toasts .toast')).some((n) => n.innerText.includes(want) && n.querySelector('[data-action=session-reload]')), CONFLICT, 8000);
    check('the second save gets the 409 sentence with a Reload button', said, await toastsOf(B.page));
    const kept = srv.opened(o.up.workspace);
    check('the second save stored nothing', kept.ws.tenant.support.phone === PHONE_NEW && kept.version === first.version, kept.version);
    if (said) await B.page.click('[data-action=session-reload]');
    await until(B.page, (want) => window.CVPortal.state.ws.tenant.support.phone === want, PHONE_NEW, 8000);
    await pagesTab(B.page);
    const shown = await B.page.evaluate(() => (document.querySelector('#tb-support-phone') || {}).value || '');
    check('Reload loads the newer version', shown === PHONE_NEW, shown);
    check('no page error', !A.errors.length && !B.errors.length, A.errors.concat(B.errors).slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    if (B) await B.context.close().catch(() => {});
    await srv.close();
  }
}

async function freshPart({ check, S }) {
  const srv = await servedPortal();
  let A = null;
  let B = null;
  try {
    const o = await ownerConsole(S, srv);
    A = o.A;
    await seedFirm(A.page);
    const seeded = await stored(srv, o.up.workspace, (ws) => (ws.investors || []).some((i) => i.payment && i.payment.bank && i.payment.bank.account === ACCOUNT));
    check('an investor with a bank account is stored', !!seeded && seeded.ws.investors.some((i) => i.payment && i.payment.bank.account === ACCOUNT));
    await A.context.close();
    A = null;
    const admin = await srv.person(o.up.workspace, 'admin');
    const cookie = await srv.fullSession(admin.cookie);
    srv.stale(cookie);
    B = await srv.open(S, cookie, { context: { viewport: PHONE_PROFILE, isMobile: true, hasTouch: true } });
    const page = B.page;
    await page.goto(srv.base + '/#console');
    check('the Admin’s console opens from the server at 390 x 844', await consoleOpen(page, o.up.workspace));
    const change = 'const i = ws.investors.find((x) => x.payment && x.payment.bank); i.payment.bank.account = arg;';
    await consoleChange(page, change, ACCOUNT_NEW);
    const asked = await until(page, () => {
      const d = document.getElementById('dlg');
      return !!(d && d.open && /Enter your password again/.test(d.innerText) && d.querySelector('input[type=password]'));
    }, null, 8000);
    check('the password dialog appears', asked);
    const fit = await page.evaluate(() => {
      const d = document.getElementById('dlg');
      const r = d.getBoundingClientRect();
      const st = getComputedStyle(d);
      const buttons = Array.from(d.querySelectorAll('button')).map((b) => b.innerText.trim());
      return { top: r.top, bottom: r.bottom, h: innerHeight, w: r.width, vw: innerWidth, overflow: st.overflowY, scroll: d.scrollHeight > d.clientHeight, buttons };
    });
    const scrolls = fit.overflow === 'auto' || fit.overflow === 'scroll';
    check('at 390 x 844 it fits the screen or scrolls, with Continue and Cancel', (fit.top >= 0 && fit.bottom <= fit.h + 1 && fit.w <= fit.vw) || scrolls ? fit.buttons.includes('Continue') && fit.buttons.includes('Cancel') : false, fit);
    if (asked) await page.click('#dlg button:has-text("Cancel")');
    const restored = await until(page, (acc) => window.CVPortal.state.ws.investors.some((x) => x.payment && x.payment.bank && x.payment.bank.account === acc), ACCOUNT, 8000);
    const after = srv.opened(o.up.workspace);
    check('Cancel leaves the stored account and the screen as they were', restored && after.ws.investors.some((x) => x.payment && x.payment.bank.account === ACCOUNT) && after.version === seeded.version, { restored, version: after.version });
    await consoleChange(page, change, ACCOUNT_NEW);
    const again = await until(page, () => {
      const d = document.getElementById('dlg');
      return !!(d && d.open && d.querySelector('input[type=password]'));
    }, null, 8000);
    if (again) {
      await page.fill('#dlg input[type=password]', admin.password);
      await page.click('#dlg button:has-text("Continue")');
    }
    const saved = await stored(srv, o.up.workspace, (ws) => ws.investors.some((x) => x.payment && x.payment.bank && x.payment.bank.account === ACCOUNT_NEW));
    check('the right password saves the change', again && !!saved && saved.ws.investors.some((x) => x.payment && x.payment.bank.account === ACCOUNT_NEW));
    check('no page error', !B.errors.length, B.errors.slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    if (B) await B.context.close().catch(() => {});
    await srv.close();
  }
}

async function minimizationPart({ check, S }) {
  if (!process.env.SIGN_OUT) process.env.SIGN_OUT = path.join(Lib.OUT, 'p4');
  const P4 = require(path.join(ROOT, '.planning/phases/04-signing-inside-onboarding/checks/lib.js'));
  const srv = await servedPortal();
  let A = null;
  let B = null;
  try {
    const o = await ownerConsole(S, srv, { acceptDownloads: true });
    A = o.A;
    const cp = A.page;
    check('the console opens from the server', o.open);
    srv.confirmEmail(o.up.workspace); // C-16: invitations go out once the firm's address is confirmed
    await seedFirm(cp, false); // no bank fixture here: its account number holds the taxpayer number's digits
    // The raising offering with its agreement and fields (as phase 6's setupPortal makes it), in the firm's own workspace.
    const offName = await cp.evaluate(() => {
      const ws = window.CVPortal.state.ws;
      return (ws.offerings.find((x) => x.status === 'Raising') || ws.offerings[0]).name;
    });
    const b64 = await P4.agreementPdf(A.context, offName);
    const off = await cp.evaluate(
      async ({ b64, fields }) => {
        const NS = window.CVPortal;
        const ws = NS.state.ws;
        let of = ws.offerings.find((x) => x.status === 'Raising');
        if (!of) {
          of = ws.offerings[0];
          of.status = 'Raising';
        }
        of.structure = Object.assign({}, of.structure, { exemption: 'Rule 506(b)' });
        of.minimum = 50000;
        NS.integrations.ensure(ws).configured = true;
        const bin = atob(b64);
        const u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        await NS.ops.files.put('tpl-doc-test', new Blob([u8], { type: 'application/pdf' }));
        const size = { w: 612, h: 792 };
        ws.esignTemplates = (ws.esignTemplates || []).filter((t) => t.offeringId !== of.id);
        ws.esignTemplates.push({ id: 'tpl-sub-test', title: 'Subscription Agreement', fileName: 'Subscription_Agreement.pdf', docId: 'tpl-doc-test', pages: 3, pageSizes: [size, size, size], sha256: NS.audit.sha256(u8), roles: ['Investor', 'Sponsor'], message: 'Please sign your subscription agreement.', subscription: true, offeringId: of.id, createdAt: new Date().toISOString(), fields });
        NS.app.save(true);
        return { offeringId: of.id, ready: NS.esign.templateReady(ws, of.id), serverOn: NS.invitations.serverOn(ws) };
      },
      { b64, fields: P4.TEMPLATE_FIELDS }
    );
    check('the offering’s agreement is ready and the console sends invitations to its own server', off.ready && off.serverOn, off);
    const who = { first: 'Dana', last: 'Whitfield', email: 'dana.whitfield@investor.example' };
    const inv = await Lib.inviteFromConsole(cp, { first: who.first, last: who.last, email: who.email, offeringId: off.offeringId });
    check('the invitation is held by the server (no local token)', /^ivt_/.test(inv.serverId) && inv.token === '' && inv.link.indexOf(srv.base) === 0, { serverId: inv.serverId, token: !!inv.token, link: inv.link.slice(0, srv.base.length) === srv.base, emailStatus: inv.emailStatus, emailError: inv.emailError });

    if (!inv.link) return;
    // The investor's device: no cookie, the invitation link as emailed.
    B = await srv.open(S, '', {});
    const ip = B.page;
    const DBG = [];
    ip.on('console', (m) => DBG.push('console ' + m.type() + ': ' + m.text().slice(0, 200)));
    ip.on('requestfailed', (r) => DBG.push('failed ' + r.url().slice(0, 120)));
    ip.on('response', (r) => r.status() >= 400 && DBG.push('status ' + r.status() + ' ' + r.url().slice(0, 120)));
    await ip.goto(inv.link);
    let w = null;
    try {
      w = await Lib.walk(ip, { acc: 'no', exp: 'Six years of private fund commitments', edu: 'Architect', rep: 'no', amount: 60000, tin: SSN, name: 'Dana Whitfield' });
    } catch (e) {
      const seen = await ip.evaluate(() => (document.querySelector('.ivf-form') || document.body).innerText.slice(0, 600)).catch(() => '');
      check('the investor’s onboarding runs to the agreement', false, { error: String(e.message).split('\n')[0], screen: seen, errors: B.errors.slice(0, 5), external: B.net.external.slice(0, 5), dbg: DBG.slice(-15) });
      return;
    }
    check('the investor reaches the agreement with no field error', w.reached && w.errors.length === 0, { seen: w.seen.slice(-4), errors: w.errors });
    await Lib.finishAgreement(ip);
    let row = null;
    for (let i = 0; i < 100 && !(row && row.status === 'completed' && row.hasSubmission); i++) {
      const r = await srv.call('GET', '/v1/invitations?workspace=' + encodeURIComponent(o.up.workspace), { cookie: o.cookie });
      const list = Array.isArray(r.body) ? r.body : (r.body && r.body.invitations) || [];
      row = list.find((x) => x.id === inv.serverId) || null;
      if (!(row && row.status === 'completed' && row.hasSubmission)) await new Promise((ok) => setTimeout(ok, 300));
    }
    check('the server holds the completed onboarding', !!row && row.status === 'completed', row && row.status);
    await Lib.importFromConsole(cp, inv.id);
    const imported = await stored(srv, o.up.workspace, (ws) => (ws.invitations || []).some((x) => x.id === inv.id && x.importedAt), 10000);
    check('the console imported it and the server stored the import', !!imported && imported.ws.invitations.some((x) => x.id === inv.id && x.importedAt));
    const text = JSON.stringify(srv.opened(o.up.workspace).ws);
    const full = (t) => t.includes('000123456') || t.includes(SSN);
    check('the stored workspace (opened) holds no full taxpayer number', !full(text));
    const devices = [await everyStorage(cp), await everyStorage(ip)];
    check('no storage area of either device holds a full taxpayer number', !devices.some(full), devices.map((d) => full(d)));
    check('no page error', !A.errors.length && !B.errors.length, A.errors.concat(B.errors).slice(0, 5));
  } finally {
    if (A) await A.context.close().catch(() => {});
    if (B) await B.context.close().catch(() => {});
    await srv.close();
  }
}

const PLANT = process.argv.indexOf('--plant') >= 0 ? String(process.argv[process.argv.indexOf('--plant') + 1] || '') : '';
if (PLANT && PLANT !== 'served') {
  console.log(`FAIL unknown --plant ${PLANT} (known: served)`);
  console.log('WORKSPACE SERVER: FAIL (parts run: 0) - plant');
  process.exit(1);
}
if (PLANT) console.log('NOTE planted: this tree’s diy.html gets a sign-in server inside the frame; preview-same must fail');
const SANDBOX = 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads';
const CSP = "connect-src 'none'; script-src 'self' 'unsafe-inline' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; img-src 'self' data: blob:";
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.pdf': 'application/pdf', '.wasm': 'application/wasm', '.txt': 'text/plain' };

/** The base tree: P15_BASE (the gate's), or the pages and assets of O/base-commit.txt extracted into a temporary folder. */
function baseTree() {
  if (process.env.P15_BASE) return { dir: process.env.P15_BASE, done: () => {} };
  const file = path.join(Lib.SCRATCH, 'exec-15-17', 'base-commit.txt');
  const commit = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim() : '';
  if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error('no base tree: set P15_BASE or write the base commit to ' + file);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'p15-17-base-'));
  const tar = execFileSync('git', ['-C', ROOT, 'archive', commit, 'diy.html', 'index.html', 'assets'], { maxBuffer: 512 * 1024 * 1024 });
  execFileSync('tar', ['-x', '-C', dir], { input: tar, maxBuffer: 512 * 1024 * 1024 });
  return { dir, done: () => fs.rmSync(dir, { recursive: true, force: true }) };
}
/**
 * A context whose page is served from root (every file of the static origin); diy.html under the frame's policy. The
 * fetch and XHR requests and the refused connections of every frame are kept.
 */
async function treeContext(S, root, plant) {
  const A = await Lib.open(S, { context: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } });
  const seen = [];
  A.page.on('request', (r) => ['fetch', 'xhr', 'eventsource', 'websocket'].indexOf(r.resourceType()) >= 0 && seen.push(`${r.method()} ${r.url().replace(/[?#].*$/, '')}`));
  const scripts = [];
  A.page.on('request', (r) => r.resourceType() === 'script' && scripts.push(r.url().replace(/[?#].*$/, '').replace(S.origin, '')));
  await A.context.addInitScript(() => {
    window.__cspv = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__cspv.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  await A.context.route(
    (u) => u.origin === S.origin,
    (route) => {
      const u = new URL(route.request().url());
      if (u.pathname === '/__frame-host.html')
        return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: `<!doctype html><html><head><meta charset="utf-8"><title>host</title></head><body style="margin:0"><iframe id="art" sandbox="${SANDBOX}" src="${S.origin}/diy.html" style="border:0;width:100vw;height:100vh;display:block"></iframe></body></html>` });
      const file = path.join(root, decodeURIComponent(u.pathname));
      if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({ status: 404, body: '' });
      let body = fs.readFileSync(file);
      const headers = { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' };
      if (u.pathname === '/diy.html') {
        headers['content-security-policy'] = CSP;
        if (plant) body = Buffer.from(body.toString('utf8').replace('<script src="assets/js/edition.js">', '<script>window.CVPortalConfig = { signInServer: true };</script><script src="assets/js/edition.js">'));
      }
      return route.fulfill({ status: 200, headers, body });
    }
  );
  return { A, seen, scripts };
}
/** The storage keys of a frame: localStorage and sessionStorage keys, IndexedDB database names; sorted. */
const keysOf = (fr) =>
  fr.evaluate(async () => {
    const out = [];
    for (let i = 0; i < localStorage.length; i++) out.push('local ' + localStorage.key(i));
    for (let i = 0; i < sessionStorage.length; i++) out.push('session ' + sessionStorage.key(i));
    const dbs = indexedDB.databases ? await indexedDB.databases() : [];
    dbs.forEach((d) => out.push('indexeddb ' + d.name));
    return out.sort();
  });
/** The same sign-up in the preview frame: the firm, the first admin, the email and a password; resolves to what was kept. */
async function previewSignUp(S, root, plant) {
  const T = await treeContext(S, root, plant);
  try {
    await T.A.page.goto(`${S.origin}/__frame-host.html`);
    const fr = await (await T.A.page.waitForSelector('#art')).contentFrame();
    let signedUp = '';
    try {
      await fr.waitForSelector('#sd-firm', { timeout: 15000 });
      await fr.fill('#sd-firm', FIRM);
      await fr.fill('#sd-name', 'Pat');
      await fr.fill('#sd-last', 'Owner');
      await fr.fill('#sd-email', OWNER);
      await fr.fill('#sd-password', 'preview-pass-1234');
      await fr.click('form[data-form=diy-signup] button[type=submit]');
      // Plan 15-16: this tree's preview sign-up leads into the demo two-step set-up (the base tree's into the console).
      await fr.waitForFunction(() => !!(window.CVPortal.state.ws && window.CVPortal.state.ws.tenant && /console|signin-setup/.test(location.hash)), null, { timeout: 15000 });
    } catch (e) {
      signedUp = String(e.message).split('\n')[0];
    }
    await fr.waitForTimeout(1200);
    return { signedUp, keys: await keysOf(fr), requests: T.seen.slice(), refused: (await fr.evaluate(() => window.__cspv.slice())).filter((v) => /^connect-src/.test(v)), session: await fr.evaluate(() => (window.CVPortal.session ? String(window.CVPortal.session.on) : 'absent')), errors: T.A.errors.slice() };
  } finally {
    await T.A.context.close().catch(() => {});
  }
}
/** The managed edition's console (index.html) at 1280 x 800; resolves to its storage keys and the scripts it loaded. */
async function managedConsole(S, root) {
  const T = await treeContext(S, root, false);
  try {
    await T.A.page.goto(`${S.origin}/index.html#console`);
    await T.A.page.waitForFunction(() => !!(window.CVPortal && window.CVPortal.state.ws && document.querySelector('#view h1, #view h2')), null, { timeout: 20000 });
    await T.A.page.waitForTimeout(1200);
    return { keys: await keysOf(T.A.page.mainFrame()), scripts: T.scripts.slice(), requests: T.seen.slice(), errors: T.A.errors.slice() };
  } finally {
    await T.A.context.close().catch(() => {});
  }
}

async function previewSame({ check, S }) {
  const tree = baseTree();
  try {
    const base = await previewSignUp(S, tree.dir, false);
    const now = await previewSignUp(S, ROOT, PLANT === 'served');
    check('the sign-up opens the console in the base tree and in this one', !base.signedUp && !now.signedUp, { base: base.signedUp, now: now.signedUp });
    check('the preview frame’s sign-up makes no request in this tree', now.requests.length === 0 && now.refused.length === 0, { requests: now.requests.slice(0, 5), refused: now.refused.slice(0, 5) });
    check('the preview keeps session.js off', now.session === 'false', now.session);
    check('the preview’s storage keys after the sign-up equal the base tree’s', JSON.stringify(now.keys) === JSON.stringify(base.keys) && base.keys.length > 0, { base: base.keys, now: now.keys });
    check('no page error in the preview', !now.errors.length, now.errors.slice(0, 5));
    const mBase = await managedConsole(S, tree.dir);
    const mNow = await managedConsole(S, ROOT);
    check('the managed edition loads no session.js', !mNow.scripts.some((x) => /session\.js$/.test(x)) && mNow.scripts.length > 10, mNow.scripts.filter((x) => /session/.test(x)));
    check('the managed console’s storage keys equal the base tree’s', JSON.stringify(mNow.keys) === JSON.stringify(mBase.keys), { base: mBase.keys, now: mNow.keys });
    check('the managed console makes the same requests as the base tree', JSON.stringify(mNow.requests) === JSON.stringify(mBase.requests), { base: mBase.requests.slice(0, 5), now: mNow.requests.slice(0, 5) });
    check('no page error in the managed console', !mNow.errors.length, mNow.errors.slice(0, 5));
  } finally {
    tree.done();
  }
}

Lib.runParts({ 'load-save': loadSave, files: filesPart, refused: refusedPart, conflict: conflictPart, fresh: freshPart, minimization: minimizationPart, 'preview-same': previewSame }, { name: 'WORKSPACE SERVER', unit: 'parts', flag: '--part', browser: true });
